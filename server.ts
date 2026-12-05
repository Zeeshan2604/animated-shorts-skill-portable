import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import { createServer as createViteServer } from 'vite';
import {
  STUDIO_FILE_KEYS,
  type AttachedFileRef,
  type LightTier,
  type SceneEdits,
  type SceneObjectOverride,
  type StudioFileKey,
} from './src/types/studio';
import { buildEstimatedTimelineTs } from './src/utils/studioParser';
import type { AiProviderId } from './src/utils/aiProviders';
import {
  editSelectedPartWithAI,
  generateOrRefineScript,
  generateProjectCode,
  preflightVideoCreation,
  researchGapsOnline,
  listAiModels,
  runSpecializedAgent,
  testAiConnection,
} from './server/geminiService';
import {
  getServerSettingsStatus,
  saveServerSettings,
} from './server/settingsService';
import {
  buildPortableRenderScript,
  detectToolchain,
  getRenderJob,
  installStudioDependencies,
  listRenderJobs,
  processVoiceoverUpload,
  runProjectGates,
  startRenderJob,
  subscribeRenderJob,
} from './server/mediaService';
import {
  STUDIO_OUT_DIR,
  STUDIO_PUBLIC_DIR,
  addGateWaiver,
  createProject,
  createVersionSnapshot,
  getProjectDetail,
  listProjects,
  restoreVersionSnapshot,
  saveProjectFiles,
  saveSceneEdits,
  writeProjectMeta,
} from './server/projectService';
import {
  ENVIRONMENT_KITS,
  getSkillDocContent,
  listSkillDocs,
  loadCharactersLibrary,
  type AgentRole,
} from './server/skillsLoader';

const app = express();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 40 * 1024 * 1024 },
});

app.use(express.json({ limit: '25mb' }));

function errMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

// ---------- Static media outputs & project voiceover audio ----------
app.use('/api/outputs', express.static(STUDIO_OUT_DIR));
app.use('/api/audio', express.static(STUDIO_PUBLIC_DIR));

// ---------- Toolchain & Skills / Libraries ----------
app.get('/api/toolchain', async (_req, res) => {
  try {
    const info = await detectToolchain();
    res.json(info);
  } catch (err) {
    res.status(500).json({ error: errMessage(err) });
  }
});

app.post('/api/toolchain/install-studio', async (_req, res) => {
  try {
    const logs: string[] = [];
    await installStudioDependencies((l) => logs.push(l));
    const info = await detectToolchain();
    res.json({ ok: true, toolchain: info, logs: logs.slice(-40) });
  } catch (err) {
    res.status(500).json({ error: errMessage(err) });
  }
});

// ---------- Settings & Whisper Local Status ----------
app.get('/api/settings', async (_req, res) => {
  try {
    const status = await getServerSettingsStatus();
    res.json(status);
  } catch (err) {
    res.status(500).json({ error: errMessage(err) });
  }
});

app.put('/api/settings', async (req, res) => {
  try {
    const {
      aiProvider,
      aiKeys,
      aiModels,
      aiBaseUrls,
      geminiModel,
      geminiApiKeyOverride,
      openaiApiKey,
      whisperBin,
      whisperModel,
      useGeminiAudioFallback,
    } = req.body as {
      aiProvider?: AiProviderId;
      aiKeys?: Partial<Record<AiProviderId, string>>;
      aiModels?: Partial<Record<AiProviderId, string>>;
      aiBaseUrls?: Partial<Record<AiProviderId, string>>;
      geminiModel?: string;
      geminiApiKeyOverride?: string;
      openaiApiKey?: string;
      whisperBin?: string;
      whisperModel?: string;
      useGeminiAudioFallback?: boolean;
    };
    saveServerSettings({
      ...(aiProvider !== undefined ? { aiProvider } : {}),
      ...(aiKeys !== undefined ? { aiKeys } : {}),
      ...(aiModels !== undefined ? { aiModels } : {}),
      ...(aiBaseUrls !== undefined ? { aiBaseUrls } : {}),
      ...(geminiModel !== undefined ? { geminiModel } : {}),
      ...(geminiApiKeyOverride !== undefined ? { geminiApiKeyOverride } : {}),
      ...(openaiApiKey !== undefined ? { openaiApiKey } : {}),
      ...(whisperBin !== undefined ? { whisperBin } : {}),
      ...(whisperModel !== undefined ? { whisperModel } : {}),
      ...(useGeminiAudioFallback !== undefined
        ? { useGeminiAudioFallback }
        : {}),
    });
    const status = await getServerSettingsStatus();
    res.json(status);
  } catch (err) {
    res.status(400).json({ error: errMessage(err) });
  }
});

type AiTestBody = {
  provider?: string;
  model?: string;
  apiKey?: string;
  apiKeyOverride?: string;
  baseUrl?: string;
};

function aiOverrideFromBody(body: AiTestBody) {
  return {
    provider: body.provider,
    model: body.model,
    apiKey: body.apiKey ?? body.apiKeyOverride,
    baseUrl: body.baseUrl,
  };
}

app.post('/api/settings/test-ai', async (req, res) => {
  try {
    const result = await testAiConnection(
      aiOverrideFromBody((req.body ?? {}) as AiTestBody),
    );
    res.json(result);
  } catch (err) {
    res.status(500).json({ ok: false, model: '', message: errMessage(err) });
  }
});

app.post('/api/settings/ai-models', async (req, res) => {
  try {
    const result = await listAiModels(
      aiOverrideFromBody((req.body ?? {}) as AiTestBody),
    );
    res.json(result);
  } catch (err) {
    res.status(500).json({ ok: false, models: [], message: errMessage(err) });
  }
});

app.get('/api/skills', (_req, res) => {
  res.json({
    skills: listSkillDocs(false),
    characters: loadCharactersLibrary(),
    kits: ENVIRONMENT_KITS,
  });
});

app.get('/api/skills/:id', (req, res) => {
  const doc = getSkillDocContent(req.params.id);
  if (!doc) {
    res.status(404).json({ error: 'Skill document not found.' });
    return;
  }
  res.json(doc);
});

// ---------- Projects CRUD ----------
app.get('/api/projects', (_req, res) => {
  try {
    res.json({ projects: listProjects() });
  } catch (err) {
    res.status(500).json({ error: errMessage(err) });
  }
});

app.post('/api/projects', (req, res) => {
  try {
    const { id, title, script, lightTier } = req.body as {
      id?: string;
      title?: string;
      script?: string;
      lightTier?: LightTier;
    };
    if (!id || !id.trim()) {
      res.status(400).json({ error: 'Project ID is required.' });
      return;
    }
    const detail = createProject({
      id,
      title: title || id,
      script,
      lightTier: lightTier === 'lite' ? 'lite' : 'full',
    });
    res.status(201).json(detail);
  } catch (err) {
    res.status(400).json({ error: errMessage(err) });
  }
});

app.get('/api/projects/:id', (req, res) => {
  try {
    res.json(getProjectDetail(req.params.id));
  } catch (err) {
    res.status(404).json({ error: errMessage(err) });
  }
});

app.put('/api/projects/:id/meta', (req, res) => {
  try {
    const { title, script, cast, kits, lightTier, sceneEdits } = req.body as {
      title?: string;
      script?: string;
      cast?: string[];
      kits?: string[];
      lightTier?: LightTier;
      sceneEdits?: SceneEdits;
    };
    const meta = writeProjectMeta(req.params.id, {
      ...(title !== undefined ? { title } : {}),
      ...(script !== undefined ? { script } : {}),
      ...(Array.isArray(cast) ? { cast } : {}),
      ...(Array.isArray(kits) ? { kits } : {}),
      ...(lightTier === 'lite' || lightTier === 'full' ? { lightTier } : {}),
      ...(sceneEdits && typeof sceneEdits === 'object' ? { sceneEdits } : {}),
    });
    res.json({ meta });
  } catch (err) {
    res.status(400).json({ error: errMessage(err) });
  }
});

app.put('/api/projects/:id/scene-edits', (req, res) => {
  try {
    const { sceneEdits } = req.body as { sceneEdits?: SceneEdits };
    if (!sceneEdits || typeof sceneEdits.objects !== 'object') {
      res.status(400).json({ error: 'Valid sceneEdits payload is required.' });
      return;
    }
    const project = saveSceneEdits(req.params.id, sceneEdits);
    res.json({ project });
  } catch (err) {
    res.status(400).json({ error: errMessage(err) });
  }
});

app.post('/api/projects/:id/edit-part', async (req, res) => {
  try {
    const {
      targetId,
      targetName,
      targetKind,
      currentOverride,
      prompt,
      shotName,
      attachments,
    } = req.body as {
      targetId?: string;
      targetName?: string;
      targetKind?: 'character' | 'prop' | 'architecture' | 'lighting';
      currentOverride?: SceneObjectOverride;
      prompt?: string;
      shotName?: string;
      attachments?: AttachedFileRef[];
    };
    if (!targetId || !prompt?.trim()) {
      res.status(400).json({ error: 'Selected part ID and edit prompt are required.' });
      return;
    }
    const result = await editSelectedPartWithAI({
      targetId,
      targetName: targetName || targetId,
      targetKind: targetKind || 'prop',
      currentOverride,
      prompt: prompt.trim(),
      shotName,
      attachments,
    });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: errMessage(err) });
  }
});

app.put('/api/projects/:id/files/:filename', (req, res) => {
  try {
    const filename = req.params.filename as StudioFileKey;
    if (!STUDIO_FILE_KEYS.includes(filename)) {
      res.status(400).json({ error: `Unsupported file "${filename}".` });
      return;
    }
    const { content, createSnapshot, note } = req.body as {
      content?: string;
      createSnapshot?: boolean;
      note?: string;
    };
    if (typeof content !== 'string') {
      res.status(400).json({ error: 'File content string is required.' });
      return;
    }
    const detail = saveProjectFiles(
      req.params.id,
      { [filename]: content },
      createSnapshot ? note || `Manual edit to ${filename}` : undefined,
    );
    res.json(detail);
  } catch (err) {
    res.status(400).json({ error: errMessage(err) });
  }
});

// ---------- Versions ----------
app.post('/api/projects/:id/versions', (req, res) => {
  try {
    const { note } = req.body as { note?: string };
    const snap = createVersionSnapshot(
      req.params.id,
      note?.trim() || 'Manual checkpoint',
    );
    res.status(201).json({ snapshot: snap, project: getProjectDetail(req.params.id) });
  } catch (err) {
    res.status(400).json({ error: errMessage(err) });
  }
});

app.post('/api/projects/:id/versions/:versionId/restore', (req, res) => {
  try {
    const project = restoreVersionSnapshot(req.params.id, req.params.versionId);
    res.json(project);
  } catch (err) {
    res.status(400).json({ error: errMessage(err) });
  }
});

// ---------- Voiceover Upload (FFmpeg + Whisper/Gemini + timeline.py) ----------
app.post('/api/projects/:id/voice', upload.single('audio'), async (req, res) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: 'Please upload an audio file (.wav, .mp3, .m4a).' });
      return;
    }
    const projectId = String(req.params.id);
    const scriptText =
      typeof req.body?.script === 'string'
        ? req.body.script
        : getProjectDetail(projectId).meta.script;
    const result = await processVoiceoverUpload({
      projectId,
      originalName: req.file.originalname,
      mimeType: req.file.mimetype || 'audio/wav',
      buffer: req.file.buffer,
      scriptWithShots: scriptText,
    });
    res.json({
      ...result,
      project: getProjectDetail(projectId),
    });
  } catch (err) {
    res.status(500).json({ error: errMessage(err) });
  }
});

app.post('/api/projects/:id/estimate-timeline', (req, res) => {
  try {
    const { script, wps } = req.body as { script?: string; wps?: number };
    const current = getProjectDetail(req.params.id);
    const sourceScript = script?.trim() || current.meta.script;
    const built = buildEstimatedTimelineTs(sourceScript, wps ?? 2.8);
    writeProjectMeta(req.params.id, {
      script: sourceScript,
      voiceEngine: 'estimated',
    });
    const project = saveProjectFiles(
      req.params.id,
      { 'timeline.ts': built.code },
      'Updated estimated timeline from script',
    );
    res.json({ duration: built.duration, wordCount: built.words.length, project });
  } catch (err) {
    res.status(400).json({ error: errMessage(err) });
  }
});

// ---------- Hard Gates & Waivers ----------
app.post('/api/projects/:id/gates', async (req, res) => {
  try {
    const report = await runProjectGates(req.params.id);
    res.json(report);
  } catch (err) {
    res.status(500).json({ error: errMessage(err) });
  }
});

app.post('/api/projects/:id/waivers', (req, res) => {
  try {
    const { key, kind, why } = req.body as {
      key?: string;
      kind?: string;
      why?: string;
    };
    if (!key?.trim() || !kind?.trim() || !why?.trim()) {
      res
        .status(400)
        .json({ error: 'key, kind, and a human-accepted reason (why) are required.' });
      return;
    }
    const project = addGateWaiver(req.params.id, {
      key: key.trim(),
      kind: kind.trim(),
      why: why.trim(),
    });
    res.json(project);
  } catch (err) {
    res.status(400).json({ error: errMessage(err) });
  }
});

// ---------- AI Director & Code Generation (Gemini + AnimatedShortsKit Skills) ----------
app.post('/api/ai/script', async (req, res) => {
  try {
    const {
      projectId,
      topicOrDraft,
      targetSeconds,
      selectedCast,
      selectedKits,
      instructions,
      attachments,
    } = req.body as {
      projectId?: string;
      topicOrDraft?: string;
      targetSeconds?: number;
      selectedCast?: string[];
      selectedKits?: string[];
      instructions?: string;
      attachments?: AttachedFileRef[];
    };
    if (!topicOrDraft?.trim()) {
      res.status(400).json({ error: 'Please provide a story topic or script draft.' });
      return;
    }
    const result = await generateOrRefineScript({
      topicOrDraft,
      targetSeconds,
      selectedCast,
      selectedKits,
      instructions,
      attachments,
    });
    if (projectId) {
      writeProjectMeta(projectId, {
        title: result.title,
        script: result.script,
        cast: result.recommendedCast,
        kits: result.recommendedKits,
      });
    }
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: errMessage(err) });
  }
});

app.post('/api/ai/preflight', async (req, res) => {
  try {
    const { projectId, script, moodPrompt, attachments } = req.body as {
      projectId?: string;
      script?: string;
      moodPrompt?: string;
      attachments?: AttachedFileRef[];
    };
    const detail = projectId ? getProjectDetail(projectId) : null;
    const effectiveScript = script?.trim() || detail?.meta.script || '';
    if (!effectiveScript) {
      res.status(400).json({ error: 'Please write a script before running the library & engine check.' });
      return;
    }
    const audit = await preflightVideoCreation({
      script: effectiveScript,
      moodPrompt,
      selectedCast: detail?.meta.cast,
      selectedKits: detail?.meta.kits,
      attachments,
    });
    res.json(audit);
  } catch (err) {
    res.status(500).json({ error: errMessage(err) });
  }
});

app.post('/api/ai/research-gaps', async (req, res) => {
  try {
    const { script, moodPrompt, queries } = req.body as {
      script?: string;
      moodPrompt?: string;
      queries?: string[];
    };
    if (!script?.trim()) {
      res.status(400).json({ error: 'Script is required for online research.' });
      return;
    }
    const result = await researchGapsOnline({
      script: script.trim(),
      moodPrompt,
      queries: Array.isArray(queries) ? queries : [],
    });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: errMessage(err) });
  }
});

app.post('/api/ai/generate-code', async (req, res) => {
  try {
    const {
      projectId,
      extraPrompt,
      autoEstimateTimeline,
      attachments,
      userAnswers,
      researchContext,
      researchSources,
    } = req.body as {
      projectId?: string;
      extraPrompt?: string;
      autoEstimateTimeline?: boolean;
      attachments?: AttachedFileRef[];
      userAnswers?: Record<string, string>;
      researchContext?: string;
      researchSources?: Array<{ title: string; uri: string }>;
    };
    if (!projectId) {
      res.status(400).json({ error: 'projectId is required.' });
      return;
    }
    let detail = getProjectDetail(projectId);
    if (autoEstimateTimeline && !detail.meta.voiceFile) {
      const built = buildEstimatedTimelineTs(detail.meta.script);
      detail = saveProjectFiles(projectId, { 'timeline.ts': built.code });
    }
    const result = await generateProjectCode({
      projectId,
      title: detail.meta.title,
      script: detail.meta.script,
      cast: detail.meta.cast,
      kits: detail.meta.kits,
      lightTier: detail.meta.lightTier,
      currentFiles: detail.files,
      extraPrompt,
      attachments,
      userAnswers,
      researchContext,
      researchSources,
    });
    const updated = saveProjectFiles(
      projectId,
      result.files,
      `AI generated code: ${result.summary.slice(0, 60)}`,
    );
    res.json({ summary: result.summary, project: updated });
  } catch (err) {
    res.status(500).json({ error: errMessage(err) });
  }
});

app.post('/api/ai/agent', async (req, res) => {
  try {
    const { projectId, role, instruction } = req.body as {
      projectId?: string;
      role?: Exclude<AgentRole, 'scriptwriter'>;
      instruction?: string;
    };
    if (!projectId || !role || !instruction?.trim()) {
      res.status(400).json({ error: 'projectId, role, and instruction are required.' });
      return;
    }
    const detail = getProjectDetail(projectId);
    const result = await runSpecializedAgent({
      role,
      projectId,
      instruction,
      currentFiles: detail.files,
      gateReport: detail.lastGateReport,
    });
    const updated =
      Object.keys(result.files).length > 0
        ? saveProjectFiles(
            projectId,
            result.files,
            `AI ${role}: ${result.summary.slice(0, 60)}`,
          )
        : detail;
    res.json({
      summary: result.summary,
      changedFiles: Object.keys(result.files),
      project: updated,
    });
  } catch (err) {
    res.status(500).json({ error: errMessage(err) });
  }
});

// ---------- Render Jobs (Remotion Full HD 1080x1920, Preview, Still, Contact Sheet) ----------
app.get('/api/projects/:id/render-jobs', (req, res) => {
  res.json({ jobs: listRenderJobs(req.params.id) });
});

app.post('/api/projects/:id/render', (req, res) => {
  try {
    const { composition, lightTier, frame, allowFailedGates } = req.body as {
      composition?: 'Video' | 'Preview' | 'Still' | 'ContactSheet';
      lightTier?: LightTier;
      frame?: number;
      allowFailedGates?: boolean;
    };
    const comp = composition ?? 'Video';
    const detail = getProjectDetail(req.params.id);
    if (
      comp === 'Video' &&
      !allowFailedGates &&
      detail.lastGateReport &&
      detail.lastGateReport.hardCount > 0
    ) {
      res.status(409).json({
        error: `Full HD render blocked: ${detail.lastGateReport.hardCount} unwaived hard gate failure(s). Fix gates or add documented waivers first.`,
      });
      return;
    }
    const job = startRenderJob({
      projectId: req.params.id,
      composition: comp,
      lightTier: lightTier ?? detail.meta.lightTier,
      frame,
    });
    res.status(202).json(job);
  } catch (err) {
    res.status(400).json({ error: errMessage(err) });
  }
});

app.get('/api/render/jobs/:jobId', (req, res) => {
  const job = getRenderJob(req.params.jobId);
  if (!job) {
    res.status(404).json({ error: 'Render job not found.' });
    return;
  }
  res.json(job);
});

app.get('/api/render/jobs/:jobId/stream', (req, res) => {
  const job = getRenderJob(req.params.jobId);
  if (!job) {
    res.status(404).json({ error: 'Render job not found.' });
    return;
  }
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  const send = (j: typeof job) => {
    res.write(`data: ${JSON.stringify(j)}\n\n`);
    if (j.status === 'completed' || j.status === 'failed') {
      res.end();
    }
  };
  send(job);
  if (job.status === 'completed' || job.status === 'failed') return;

  const unsub = subscribeRenderJob(job.id, send);
  req.on('close', unsub);
});

app.get('/api/projects/:id/portable-script', (req, res) => {
  try {
    const platform = req.query.platform === 'mac' ? 'mac' : 'win';
    const detail = getProjectDetail(req.params.id);
    const tier =
      req.query.lightTier === 'lite' || req.query.lightTier === 'full'
        ? req.query.lightTier
        : detail.meta.lightTier;
    const { filename, content } = buildPortableRenderScript(
      req.params.id,
      tier,
      platform,
    );
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(content);
  } catch (err) {
    res.status(400).json({ error: errMessage(err) });
  }
});

// ---------- Health check ----------
app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

// ---------- Start Server + Vite Middleware ----------
function readCliArg(flag: string): string | undefined {
  const idx = process.argv.indexOf(flag);
  if (idx >= 0 && process.argv[idx + 1]) return process.argv[idx + 1];
  const prefix = `${flag}=`;
  const eq = process.argv.find((a) => a.startsWith(prefix));
  return eq ? eq.slice(prefix.length) : undefined;
}

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(process.cwd(), 'dist');

  if (isProd && fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        hmr: false,
        ws: false,
        watch: {
          ignored: [
            '**/studio/**',
            '**/skills/**',
            '**/references/**',
            '**/library/**',
            '**/.playwright-cli/**',
          ],
        },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const PORT = Number(readCliArg('--port') || process.env.PORT || 3000);
  const HOST = readCliArg('--host') || '0.0.0.0';
  app.listen(PORT, HOST, () => {
    console.log(`AnimatedShorts Studio server listening on http://${HOST}:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start AnimatedShorts Studio server:', err);
  process.exit(1);
});

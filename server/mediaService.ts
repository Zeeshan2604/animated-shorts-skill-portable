import { execFile, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import type {
  GateReport,
  LightTier,
  RenderJob,
  ToolchainInfo,
  WordTiming,
} from '../src/types/studio';
import { parseGateOutput } from '../src/utils/studioParser';
import { transcribeAudioWithGemini } from './geminiService';
import { loadServerSettings } from './settingsService';
import {
  STUDIO_OUT_DIR,
  STUDIO_PUBLIC_DIR,
  STUDIO_ROOT,
  WORKSPACE_ROOT,
  createVersionSnapshot,
  getProjectDetail,
  resolveProjectDir,
  saveGateReport,
  saveProjectFiles,
  writeProjectMeta,
} from './projectService';

const execFileAsync = promisify(execFile);

function isUsableLocalBinary(filePath: string): boolean {
  try {
    if (!fs.existsSync(filePath)) return false;
    const st = fs.statSync(filePath);
    // Skip 134-byte Git LFS pointer stubs; real binaries or wrapper scripts are larger or non-.exe
    if (filePath.toLowerCase().endsWith('.exe') && st.size < 4096) return false;
    return st.isFile();
  } catch {
    return false;
  }
}

export function findBinary(candidates: string[]): Promise<string | null> {
  const isWin = process.platform === 'win32';
  const lookupCmd = isWin ? 'where' : 'which';
  return new Promise((resolve) => {
    const checkNext = (idx: number) => {
      if (idx >= candidates.length) {
        resolve(null);
        return;
      }
      const bin = candidates[idx];
      if (!bin) {
        checkNext(idx + 1);
        return;
      }
      if (bin.includes(path.sep) || bin.includes('/')) {
        if (isUsableLocalBinary(bin)) {
          resolve(bin);
          return;
        }
        checkNext(idx + 1);
        return;
      }
      execFile(lookupCmd, [bin], (err, stdout) => {
        const firstLine = (stdout || '').split(/\r?\n/).map((s) => s.trim()).find(Boolean);
        if (!err && firstLine) {
          resolve(firstLine);
        } else {
          checkNext(idx + 1);
        }
      });
    };
    checkNext(0);
  });
}

async function resolvePortableBinaries() {
  const settings = loadServerSettings();
  const isWin = process.platform === 'win32';
  const [nodeBin, pyBin, ffmpegBin, ffprobeBin, whisperBin] = await Promise.all([
    findBinary([
      process.execPath,
      isWin ? 'node.exe' : 'node',
      'node',
    ]),
    findBinary([
      path.join(WORKSPACE_ROOT, 'tools', 'python', isWin ? 'python.exe' : 'python3'),
      path.join(WORKSPACE_ROOT, 'tools', 'python', 'python'),
      'python3',
      'python',
    ]),
    findBinary([
      path.join(WORKSPACE_ROOT, 'tools', 'ffmpeg', isWin ? 'ffmpeg.exe' : 'ffmpeg'),
      'ffmpeg',
    ]),
    findBinary([
      path.join(WORKSPACE_ROOT, 'tools', 'ffmpeg', isWin ? 'ffprobe.exe' : 'ffprobe'),
      'ffprobe',
    ]),
    findBinary(
      [
        settings.whisperBin || '',
        process.env.WHISPER_BIN || '',
        path.join(WORKSPACE_ROOT, 'tools', 'whisper', isWin ? 'whisper-cli.exe' : 'whisper-cli'),
        path.join(WORKSPACE_ROOT, 'tools', 'whisper', 'whisper-cli'),
        'whisper-cli',
        'whisper',
      ].filter(Boolean),
    ),
  ]);
  return { nodeBin, pyBin, ffmpegBin, ffprobeBin, whisperBin };
}

export async function detectToolchain(): Promise<ToolchainInfo> {
  const { nodeBin, pyBin, ffmpegBin, ffprobeBin, whisperBin } =
    await resolvePortableBinaries();

  let nodeVersion: string | null = null;
  if (nodeBin) {
    try {
      const { stdout } = await execFileAsync(nodeBin, ['-v']);
      nodeVersion = stdout.trim();
    } catch {
      nodeVersion = process.version || 'node';
    }
  }

  let pyVersion: string | null = null;
  if (pyBin) {
    try {
      const { stdout } = await execFileAsync(pyBin, ['--version']);
      pyVersion = stdout.trim();
    } catch {
      pyVersion = 'python3';
    }
  }

  const remotionCli = path.join(
    STUDIO_ROOT,
    'node_modules',
    '@remotion',
    'cli',
    'remotion-cli.js',
  );

  return {
    node: nodeVersion,
    python3: pyVersion,
    ffmpeg: Boolean(ffmpegBin),
    ffprobe: Boolean(ffprobeBin),
    whisper: whisperBin,
    remotionReady: fs.existsSync(remotionCli),
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
  };
}

/**
 * Processes an uploaded voiceover:
 * 1. Normalizes audio via FFmpeg (-16 LUFS, 16kHz mono WAV) into studio/public/<id>/voice.wav
 * 2. Probes exact duration via ffprobe
 * 3. Extracts word-level timings via local Whisper (if installed) or Gemini audio transcription
 * 4. Runs studio/src/engine/tools/timeline.py to generate timeline.ts
 * 5. Updates set.tsx AUDIO.voice to '<id>/voice.wav'
 */
export async function processVoiceoverUpload(params: {
  projectId: string;
  originalName: string;
  mimeType: string;
  buffer: Buffer;
  scriptWithShots: string;
}): Promise<{
  voiceUrl: string;
  durationSec: number;
  wordCount: number;
  engineUsed: 'whisper' | 'gemini';
  transcript: string;
}> {
  const projectDir = resolveProjectDir(params.projectId);
  const audioWorkDir = path.join(projectDir, '.audio');
  const publicProjDir = path.join(STUDIO_PUBLIC_DIR, params.projectId);
  fs.mkdirSync(audioWorkDir, { recursive: true });
  fs.mkdirSync(publicProjDir, { recursive: true });

  const ext = path.extname(params.originalName) || '.wav';
  const rawInputPath = path.join(audioWorkDir, `upload${ext}`);
  const normalizedWavPath = path.join(publicProjDir, 'voice.wav');
  const wordsJsonPath = path.join(audioWorkDir, 'words.json');
  const scriptTxtPath = path.join(audioWorkDir, 'script.txt');

  fs.writeFileSync(rawInputPath, params.buffer);

  const bins = await resolvePortableBinaries();
  const ffmpegExec = bins.ffmpegBin || 'ffmpeg';
  const ffprobeExec = bins.ffprobeBin || 'ffprobe';
  const pythonExec = bins.pyBin || (process.platform === 'win32' ? 'python' : 'python3');

  // 1. FFmpeg loudnorm normalization to 16kHz mono WAV (optimal for Whisper & Remotion)
  await execFileAsync(ffmpegExec, [
    '-y',
    '-i',
    rawInputPath,
    '-af',
    'loudnorm=I=-16:TP=-1.5:LRA=11',
    '-ar',
    '16000',
    '-ac',
    '1',
    normalizedWavPath,
  ]);

  // 2. Measure exact duration with ffprobe
  const { stdout: durOut } = await execFileAsync(ffprobeExec, [
    '-v',
    'error',
    '-show_entries',
    'format=duration',
    '-of',
    'csv=p=0',
    normalizedWavPath,
  ]);
  const durationSec = Math.max(0.5, Number.parseFloat(durOut.trim()) || 5.0);

  // 3. Word-level timing via local Whisper if available, else Gemini transcription
  const serverSettings = loadServerSettings();
  const toolchain = await detectToolchain();
  let words: WordTiming[] = [];
  let transcript = '';
  let engineUsed: 'whisper' | 'gemini' = 'gemini';

  if (toolchain.whisper) {
    try {
      const whisperOutBase = path.join(audioWorkDir, 'whisper_out');
      const modelPath =
        serverSettings.whisperModel ||
        process.env.WHISPER_MODEL ||
        path.join(WORKSPACE_ROOT, 'tools', 'whisper', 'ggml-base.en.bin');
      if (toolchain.whisper.includes('whisper-cli') && fs.existsSync(modelPath)) {
        await execFileAsync(toolchain.whisper, [
          '-m',
          modelPath,
          '-f',
          normalizedWavPath,
          '-ojf',
          '-of',
          whisperOutBase,
        ]);
        const jsonOut = JSON.parse(
          fs.readFileSync(`${whisperOutBase}.json`, 'utf8'),
        ) as {
          transcription?: Array<{
            tokens?: Array<{ text: string; offsets?: { from: number; to: number } }>;
          }>;
        };
        for (const seg of jsonOut.transcription ?? []) {
          for (const tok of seg.tokens ?? []) {
            const cleaned = tok.text.trim();
            if (!cleaned || cleaned.startsWith('[')) continue;
            const s = (tok.offsets?.from ?? 0) / 1000;
            const e = (tok.offsets?.to ?? s * 1000 + 200) / 1000;
            words.push([cleaned, Number(s.toFixed(3)), Number(e.toFixed(3))]);
          }
        }
        transcript = words.map((w) => w[0]).join(' ');
        if (words.length > 0) engineUsed = 'whisper';
      }
    } catch {
      words = [];
    }
  }

  if (words.length === 0) {
    if (!serverSettings.useGeminiAudioFallback) {
      throw new Error(
        'Local Whisper binary or model was not found, and Gemini Audio Timestamp Fallback is turned off in Settings.',
      );
    }
    const wavBuffer = fs.readFileSync(normalizedWavPath);
    const tx = await transcribeAudioWithGemini({
      audioBuffer: wavBuffer,
      mimeType: 'audio/wav',
      durationSec,
      referenceScript: params.scriptWithShots,
    });
    words = tx.words;
    transcript = tx.transcript;
    engineUsed = 'gemini';
  }

  fs.writeFileSync(
    wordsJsonPath,
    JSON.stringify(
      words.map(([w, s, e]) => ({ w, s, e })),
      null,
      2,
    ),
    'utf8',
  );

  // Ensure script has at least one [shot] marker for timeline.py
  const finalScript =
    params.scriptWithShots.trim() || `[hook] ${transcript}`;
  fs.writeFileSync(scriptTxtPath, finalScript, 'utf8');

  // 4. Execute user's real studio/src/engine/tools/timeline.py
  const timelinePy = path.join(
    STUDIO_ROOT,
    'src',
    'engine',
    'tools',
    'timeline.py',
  );
  const timelineOut = path.join(projectDir, 'timeline.ts');
  createVersionSnapshot(
    params.projectId,
    `Before ${engineUsed} voiceover alignment`,
  );
  await execFileAsync(pythonExec, [
    timelinePy,
    scriptTxtPath,
    wordsJsonPath,
    normalizedWavPath,
    timelineOut,
  ]);

  // 5. Update set.tsx AUDIO.voice to point to '<id>/voice.wav'
  const detail = getProjectDetail(params.projectId);
  const voiceRel = `${params.projectId}/voice.wav`;
  const updatedSet = detail.files['set.tsx'].replace(
    /voice\s*:\s*(?:null|['"][^'"]*['"])/,
    `voice: '${voiceRel}'`,
  );
  saveProjectFiles(params.projectId, { 'set.tsx': updatedSet });
  writeProjectMeta(params.projectId, {
    script: finalScript,
    voiceFile: voiceRel,
    voiceDuration: durationSec,
    voiceEngine: engineUsed,
  });

  return {
    voiceUrl: `/api/audio/${encodeURIComponent(params.projectId)}/voice.wav`,
    durationSec,
    wordCount: words.length,
    engineUsed,
    transcript,
  };
}

/**
 * Ensures lightweight CJS shims for @react-three/fiber, remotion, and
 * @react-three/postprocessing exist for headless gates.ts execution when
 * studio/node_modules has not been installed yet. Once studio/node_modules is
 * installed, the real packages are used automatically.
 */
function ensureHeadlessGateShims(): string {
  const shimModulesDir = path.join(WORKSPACE_ROOT, '.gate-shims', 'node_modules');
  const writeShim = (pkgName: string, body: string) => {
    const pkgDir = path.join(shimModulesDir, ...pkgName.split('/'));
    const entryPath = path.join(pkgDir, 'index.cjs');
    const pkgJsonPath = path.join(pkgDir, 'package.json');
    if (fs.existsSync(entryPath) && fs.existsSync(pkgJsonPath)) return;
    fs.mkdirSync(pkgDir, { recursive: true });
    fs.writeFileSync(
      pkgJsonPath,
      JSON.stringify({ name: pkgName, version: '0.0.0-shim', main: './index.cjs' }, null, 2),
      'utf8',
    );
    fs.writeFileSync(entryPath, body, 'utf8');
  };

  writeShim(
    '@react-three/fiber',
    `module.exports = {
  useThree: () => ({}),
  useFrame: () => {},
  Canvas: () => null,
};
`,
  );
  writeShim(
    'remotion',
    `module.exports = {
  getInputProps: () => ({}),
  staticFile: (p) => String(p || ''),
  AbsoluteFill: () => null,
  Audio: () => null,
  useCurrentFrame: () => 0,
  useVideoConfig: () => ({ fps: 30, width: 1080, height: 1920, durationInFrames: 150 }),
  delayRender: () => 0,
  continueRender: () => {},
};
`,
  );
  writeShim(
    '@react-three/postprocessing',
    `module.exports = {
  EffectComposer: () => null,
};
`,
  );
  return shimModulesDir;
}

/**
 * Runs real engine hard gates (gates.ts) and optional TypeScript validation on the project.
 */
export async function runProjectGates(projectId: string): Promise<GateReport> {
  resolveProjectDir(projectId);
  const tsconfigRel = path.join('src', 'videos', projectId, 'tsconfig.json');
  const gatesRel = path.join('src', 'engine', 'check', 'gates.ts');

  const tsxBin = path.join(WORKSPACE_ROOT, 'node_modules', '.bin', 'tsx');
  const tscBin = path.join(WORKSPACE_ROOT, 'node_modules', '.bin', 'tsc');
  const studioRemotionExists = fs.existsSync(
    path.join(STUDIO_ROOT, 'node_modules', 'remotion'),
  );
  const studioR3fExists = fs.existsSync(
    path.join(STUDIO_ROOT, 'node_modules', '@react-three', 'fiber'),
  );

  const typecheckErrors: string[] = [];

  // Run full tsc when studio/node_modules is installed
  if (studioRemotionExists && fs.existsSync(tscBin)) {
    try {
      await execFileAsync(tscBin, ['--noEmit', '-p', tsconfigRel], {
        cwd: STUDIO_ROOT,
        timeout: 30000,
      });
    } catch (err: unknown) {
      const e = err as { stdout?: string; stderr?: string };
      const combined = `${e.stdout ?? ''}\n${e.stderr ?? ''}`.trim();
      for (const line of combined.split(/\r?\n/)) {
        if (line.trim()) typecheckErrors.push(line.trim());
      }
    }
  }

  const gateEnv: NodeJS.ProcessEnv = { ...process.env, VIDEO: projectId };
  if (!studioR3fExists || !studioRemotionExists) {
    const shimDir = ensureHeadlessGateShims();
    gateEnv.NODE_PATH = process.env.NODE_PATH
      ? `${shimDir}${path.delimiter}${process.env.NODE_PATH}`
      : shimDir;
  }

  let stdout = '';
  let exitCode = 0;
  try {
    const res = await execFileAsync(
      tsxBin,
      ['--tsconfig', tsconfigRel, gatesRel],
      {
        cwd: STUDIO_ROOT,
        env: gateEnv,
        timeout: 45000,
      },
    );
    stdout = `${res.stdout ?? ''}${res.stderr ? `\n${res.stderr}` : ''}`;
  } catch (err: unknown) {
    const e = err as { stdout?: string; stderr?: string; code?: number };
    stdout = `${e.stdout ?? ''}\n${e.stderr ?? ''}`.trim();
    exitCode = typeof e.code === 'number' ? e.code : 1;
  }

  const report = parseGateOutput(stdout, exitCode, typecheckErrors);
  saveGateReport(projectId, report);
  return report;
}

// ---------- Render Job Manager (Remotion + FFmpeg + SSE) ----------

const renderJobs = new Map<string, RenderJob>();
const jobSubscribers = new Map<string, Set<(job: RenderJob) => void>>();

function notifyJob(job: RenderJob) {
  const subs = jobSubscribers.get(job.id);
  if (!subs) return;
  for (const fn of subs) {
    fn(job);
  }
}

export function getRenderJob(jobId: string): RenderJob | null {
  return renderJobs.get(jobId) ?? null;
}

export function listRenderJobs(projectId?: string): RenderJob[] {
  const all = [...renderJobs.values()];
  return (projectId ? all.filter((j) => j.projectId === projectId) : all).sort(
    (a, b) => b.startedAt.localeCompare(a.startedAt),
  );
}

export function subscribeRenderJob(
  jobId: string,
  cb: (job: RenderJob) => void,
): () => void {
  if (!jobSubscribers.has(jobId)) {
    jobSubscribers.set(jobId, new Set());
  }
  jobSubscribers.get(jobId)!.add(cb);
  return () => {
    jobSubscribers.get(jobId)?.delete(cb);
  };
}

let studioInstallInProgress: Promise<void> | null = null;

export async function installStudioDependencies(
  onLog?: (line: string) => void,
): Promise<void> {
  if (studioInstallInProgress) {
    return studioInstallInProgress;
  }
  studioInstallInProgress = new Promise<void>((resolve, reject) => {
    const child = spawn('npm', ['install', '--no-audit', '--no-fund'], {
      cwd: STUDIO_ROOT,
      env: process.env,
    });
    const emit = (chunk: Buffer) => {
      const text = chunk.toString('utf8');
      for (const line of text.split(/\r?\n/)) {
        if (line.trim()) onLog?.(line.trim());
      }
    };
    child.stdout.on('data', emit);
    child.stderr.on('data', emit);
    child.on('error', (err) => {
      studioInstallInProgress = null;
      reject(err);
    });
    child.on('close', (code) => {
      studioInstallInProgress = null;
      if (code === 0) resolve();
      else reject(new Error(`studio npm install exited with code ${code}`));
    });
  });
  return studioInstallInProgress;
}

export function startRenderJob(params: {
  projectId: string;
  composition: 'Video' | 'Preview' | 'Still' | 'ContactSheet';
  lightTier: LightTier;
  frame?: number;
}): RenderJob {
  resolveProjectDir(params.projectId);
  const id = `job_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const job: RenderJob = {
    id,
    projectId: params.projectId,
    composition: params.composition,
    lightTier: params.lightTier,
    frame: params.frame,
    status: 'queued',
    progress: 0,
    logs: [],
    startedAt: new Date().toISOString(),
  };
  renderJobs.set(id, job);

  void executeRenderJob(job);
  return job;
}

async function executeRenderJob(job: RenderJob): Promise<void> {
  const pushLog = (line: string) => {
    job.logs.push(line);
    if (job.logs.length > 200) job.logs.shift();
    notifyJob(job);
  };

  try {
    job.status = 'running';
    job.progress = 2;
    notifyJob(job);

    const outDir = path.join(STUDIO_OUT_DIR, job.projectId);
    fs.mkdirSync(outDir, { recursive: true });

    const remotionCli = path.join(
      STUDIO_ROOT,
      'node_modules',
      '@remotion',
      'cli',
      'remotion-cli.js',
    );
    if (!fs.existsSync(remotionCli)) {
      pushLog('Installing Remotion + Three.js studio dependencies (one-time setup)...');
      await installStudioDependencies((l) => pushLog(l));
      job.progress = 15;
      notifyJob(job);
    }

    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const tierTag = job.lightTier === 'full' ? 'full' : 'lite';
    const env = {
      ...process.env,
      VIDEO: job.projectId,
      REMOTION_LOOK: job.lightTier,
    };

    let outputFilename = '';
    let args: string[] = [];

    if (job.composition === 'Still') {
      const f = Math.max(0, Math.round(job.frame ?? 0));
      outputFilename = `${job.projectId}_still_f${f}_${tierTag}_${stamp}.png`;
      args = [
        remotionCli,
        'still',
        'src/index.ts',
        'Video',
        path.join(outDir, outputFilename),
        `--frame=${f}`,
      ];
      pushLog(`Rendering 1080x1920 Full HD still (frame ${f}, ${tierTag} light)...`);
    } else if (job.composition === 'ContactSheet') {
      const stillsDir = path.join(outDir, `stills_${stamp}`);
      fs.mkdirSync(stillsDir, { recursive: true });
      outputFilename = `${job.projectId}_sheet_${tierTag}_${stamp}.png`;
      pushLog(`Capturing contact-sheet stills (${tierTag} light)...`);
      const detail = getProjectDetail(job.projectId);
      const totalM = detail.files['timeline.ts'].match(/OLD_TOTAL\s*=\s*(\d+)/);
      const total = totalM ? Number(totalM[1]) : 150;
      const sampleCount = 8;
      const frames: number[] = [];
      for (let i = 0; i < sampleCount; i++) {
        frames.push(Math.min(total - 1, Math.round((i / Math.max(1, sampleCount - 1)) * (total - 1))));
      }
      for (let idx = 0; idx < frames.length; idx++) {
        const fr = frames[idx];
        const stillPath = path.join(stillsDir, `f${String(fr).padStart(4, '0')}.png`);
        pushLog(`Still ${idx + 1}/${frames.length} at frame ${fr}...`);
        await execFileAsync(
          'node',
          [remotionCli, 'still', 'src/index.ts', 'Preview', stillPath, `--frame=${fr}`],
          { cwd: STUDIO_ROOT, env },
        );
        job.progress = Math.round(15 + ((idx + 1) / frames.length) * 75);
        notifyJob(job);
      }
      // Tile into a 4x2 contact sheet using FFmpeg (works without PIL)
      const sheetBins = await resolvePortableBinaries();
      const sheetOut = path.join(outDir, outputFilename);
      await execFileAsync(sheetBins.ffmpegBin || 'ffmpeg', [
        '-y',
        '-pattern_type',
        'glob',
        '-i',
        path.join(stillsDir, '*.png'),
        '-filter_complex',
        'tile=4x2:padding=8:margin=8:color=#0B0F17',
        sheetOut,
      ]);
      job.progress = 100;
      job.status = 'completed';
      job.outputFilename = outputFilename;
      job.outputUrl = `/api/outputs/${encodeURIComponent(job.projectId)}/${encodeURIComponent(outputFilename)}`;
      job.finishedAt = new Date().toISOString();
      pushLog(`Saved contact sheet: ${outputFilename}`);
      notifyJob(job);
      return;
    } else {
      const isHD = job.composition === 'Video';
      outputFilename = `${job.projectId}_${isHD ? 'video_1080p' : 'preview_540p'}_${tierTag}_${stamp}.mp4`;
      args = [
        remotionCli,
        'render',
        'src/index.ts',
        job.composition,
        path.join(outDir, outputFilename),
        '--codec',
        'h264',
        '--crf',
        isHD ? '16' : '22',
        '--concurrency=2',
      ];
      pushLog(
        `Starting Remotion + FFmpeg render (${isHD ? '1080x1920 Full HD' : '540x960 Preview'}, ${tierTag} light)...`,
      );
    }

    await new Promise<void>((resolve, reject) => {
      const child = spawn('node', args, { cwd: STUDIO_ROOT, env });
      const handleLine = (raw: string) => {
        const line = raw.trim();
        if (!line) return;
        const pctMatch = line.match(/(\d{1,3})%/);
        if (pctMatch) {
          const pct = Math.min(99, Math.max(job.progress, Number(pctMatch[1])));
          job.progress = pct;
        }
        pushLog(line);
      };
      child.stdout.on('data', (d: Buffer) => {
        for (const l of d.toString('utf8').split(/\r?\n/)) handleLine(l);
      });
      child.stderr.on('data', (d: Buffer) => {
        for (const l of d.toString('utf8').split(/\r?\n/)) handleLine(l);
      });
      child.on('error', reject);
      child.on('close', (code) => {
        if (code === 0) resolve();
        else reject(new Error(`Remotion exited with code ${code}`));
      });
    });

    job.progress = 100;
    job.status = 'completed';
    job.outputFilename = outputFilename;
    job.outputUrl = `/api/outputs/${encodeURIComponent(job.projectId)}/${encodeURIComponent(outputFilename)}`;
    job.finishedAt = new Date().toISOString();
    pushLog(`Completed: ${outputFilename}`);
    notifyJob(job);
  } catch (err: unknown) {
    job.status = 'failed';
    job.error = err instanceof Error ? err.message : String(err);
    job.finishedAt = new Date().toISOString();
    pushLog(`ERROR: ${job.error}`);
    notifyJob(job);
  }
}

export function buildPortableRenderScript(
  projectId: string,
  lightTier: LightTier,
  platform: 'win' | 'mac',
): { filename: string; content: string } {
  if (platform === 'mac') {
    return {
      filename: `render_${projectId}_${lightTier}.command`,
      content: `#!/bin/bash
set -e
cd "$(dirname "$0")/studio"
export VIDEO="${projectId}"
export REMOTION_LOOK="${lightTier}"
npx tsc --noEmit -p "src/videos/${projectId}/tsconfig.json"
npx tsx --tsconfig "src/videos/${projectId}/tsconfig.json" src/engine/check/gates.ts
mkdir -p "out/${projectId}"
npx remotion render src/index.ts Video "out/${projectId}/${projectId}_1080p_${lightTier}.mp4" --codec h264 --crf 16 --concurrency=4
echo "Rendered Full HD 1080x1920 video to studio/out/${projectId}/${projectId}_1080p_${lightTier}.mp4"
`,
    };
  }
  return {
    filename: `render_${projectId}_${lightTier}.bat`,
    content: `@echo off
setlocal
cd /d "%~dp0studio"
set "VIDEO=${projectId}"
set "REMOTION_LOOK=${lightTier}"
npx tsc --noEmit -p "src\\videos\\${projectId}\\tsconfig.json" || exit /b 1
node node_modules\\tsx\\dist\\cli.mjs --tsconfig "src\\videos\\${projectId}\\tsconfig.json" src\\engine\\check\\gates.ts || exit /b 1
if not exist "out\\${projectId}" mkdir "out\\${projectId}"
node node_modules\\@remotion\\cli\\remotion-cli.js render src/index.ts Video "out\\${projectId}\\${projectId}_1080p_${lightTier}.mp4" --codec h264 --crf 16 --concurrency=4 || exit /b 1
echo Rendered Full HD 1080x1920 video to studio\\out\\${projectId}\\${projectId}_1080p_${lightTier}.mp4
pause
`,
  };
}

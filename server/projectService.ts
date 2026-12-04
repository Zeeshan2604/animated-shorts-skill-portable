import fs from 'node:fs';
import path from 'node:path';
import {
  STUDIO_FILE_KEYS,
  type GateReport,
  type LightTier,
  type ProjectDetail,
  type ProjectMeta,
  type ProjectSummary,
  type RenderOutput,
  type SceneEdits,
  type StudioFileKey,
  type VersionSnapshot,
} from '../src/types/studio';
import {
  parseSetKits,
  parseTimelineSource,
  validateProjectSlug,
} from '../src/utils/studioParser';
import { syncCharacterPosInStageCode } from '../src/utils/sceneEdits';

export function resolveWorkspaceRoot(): string {
  const portableDir =
    process.env.STUDIO_PORTABLE_DIR?.trim() ||
    process.env.PORTABLE_EXECUTABLE_DIR?.trim();
  if (portableDir && fs.existsSync(portableDir)) {
    return path.resolve(portableDir);
  }
  return process.cwd();
}

export const WORKSPACE_ROOT = resolveWorkspaceRoot();
export const STUDIO_ROOT = path.join(WORKSPACE_ROOT, 'studio');
export const VIDEOS_DIR = path.join(STUDIO_ROOT, 'src', 'videos');
export const TEMPLATE_DIR = path.join(VIDEOS_DIR, '_template');
export const STUDIO_OUT_DIR = path.join(STUDIO_ROOT, 'out');
export const STUDIO_PUBLIC_DIR = path.join(STUDIO_ROOT, 'public');

const META_FILENAME = '.studio-meta.json';
const GATE_FILENAME = '.last-gates.json';
const VERSIONS_DIRNAME = '.versions';

export function resolveProjectDir(projectId: string): string {
  const check = validateProjectSlug(projectId);
  if (!check.valid || check.slug !== projectId) {
    throw new Error(`Invalid project ID: "${projectId}"`);
  }
  const full = path.resolve(VIDEOS_DIR, projectId);
  if (!full.startsWith(path.resolve(VIDEOS_DIR) + path.sep)) {
    throw new Error('Project path escapes studio videos directory.');
  }
  return full;
}

function readFiles(projectDir: string): Record<StudioFileKey, string> {
  const files = {} as Record<StudioFileKey, string>;
  for (const key of STUDIO_FILE_KEYS) {
    const p = path.join(projectDir, key);
    files[key] = fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '';
  }
  return files;
}

function deriveDefaultMeta(
  projectId: string,
  files: Record<StudioFileKey, string>,
): ProjectMeta {
  const tl = parseTimelineSource(files['timeline.ts']);
  const setInfo = parseSetKits(files['set.tsx']);

  // Build readable script with [shot] markers from timeline words & shotStart
  const shotAtWord = new Map<number, string>();
  for (const [shotName, startSec] of Object.entries(tl.shotReal)) {
    const idx = tl.words.findIndex((w) => w[1] >= startSec - 0.05);
    shotAtWord.set(idx >= 0 ? idx : 0, shotName);
  }
  const scriptParts: string[] = [];
  tl.words.forEach((w, idx) => {
    const marker = shotAtWord.get(idx);
    if (marker) scriptParts.push(`[${marker}]`);
    scriptParts.push(w[0]);
  });

  // Extract character IDs referenced in stage.ts
  const castSet = new Set<string>();
  for (const m of files['stage.ts'].matchAll(/who\s*:\s*['"]([a-zA-Z0-9_]+)['"]/g)) {
    castSet.add(m[1]);
  }

  return {
    title:
      projectId === '01_example'
        ? '01 Example — Downtown Sidewalk Test'
        : projectId.replace(/[_-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
    script:
      scriptParts.join(' ') ||
      '[intro] This is a test. [wave] Watch him wave.',
    cast: castSet.size > 0 ? [...castSet] : ['youngman', 'grandma'],
    kits: setInfo.kits,
    lightTier: 'full',
    voiceFile: setInfo.voicePath,
    voiceDuration: setInfo.voicePath ? tl.voiceEnd : null,
    voiceEngine: setInfo.voicePath ? 'whisper' : 'estimated',
    updatedAt: new Date().toISOString(),
  };
}

export function readProjectMeta(
  projectId: string,
  files?: Record<StudioFileKey, string>,
): ProjectMeta {
  const dir = resolveProjectDir(projectId);
  const metaPath = path.join(dir, META_FILENAME);
  const f = files ?? readFiles(dir);
  const fallback = deriveDefaultMeta(projectId, f);
  if (!fs.existsSync(metaPath)) {
    return fallback;
  }
  try {
    const saved = JSON.parse(fs.readFileSync(metaPath, 'utf8')) as Partial<ProjectMeta>;
    return { ...fallback, ...saved };
  } catch {
    return fallback;
  }
}

export function writeProjectMeta(
  projectId: string,
  patch: Partial<ProjectMeta>,
): ProjectMeta {
  const dir = resolveProjectDir(projectId);
  const current = readProjectMeta(projectId);
  const next: ProjectMeta = {
    ...current,
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  fs.writeFileSync(
    path.join(dir, META_FILENAME),
    JSON.stringify(next, null, 2),
    'utf8',
  );
  return next;
}

/**
 * Persists interactive 3D set layout edits (transforms, colors, material overrides, character tweaks)
 * in .studio-meta.json AND syncs moved character coordinates back into stage.ts so HD Remotion renders
 * match the saved 3D set layout.
 */
export function saveSceneEdits(
  projectId: string,
  sceneEdits: SceneEdits,
): ProjectDetail {
  const dir = resolveProjectDir(projectId);
  if (!fs.existsSync(dir)) {
    throw new Error(`Project "${projectId}" not found.`);
  }
  const stagePath = path.join(dir, 'stage.ts');
  if (fs.existsSync(stagePath)) {
    const originalStage = fs.readFileSync(stagePath, 'utf8');
    let nextStage = originalStage;
    for (const [id, ov] of Object.entries(sceneEdits.objects ?? {})) {
      if (id.startsWith('char:') && ov.transform?.pos) {
        const who = id.slice(5);
        nextStage = syncCharacterPosInStageCode(nextStage, who, ov.transform.pos);
      }
    }
    if (nextStage !== originalStage) {
      createVersionSnapshot(projectId, 'Saved 3D set layout');
      fs.writeFileSync(stagePath, nextStage, 'utf8');
    }
  }
  writeProjectMeta(projectId, {
    sceneEdits: {
      objects: sceneEdits.objects ?? {},
      updatedAt: new Date().toISOString(),
    },
  });
  return getProjectDetail(projectId);
}

export function readLastGateReport(projectId: string): GateReport | null {
  const dir = resolveProjectDir(projectId);
  const p = path.join(dir, GATE_FILENAME);
  if (!fs.existsSync(p)) return null;
  try {
    return JSON.parse(fs.readFileSync(p, 'utf8')) as GateReport;
  } catch {
    return null;
  }
}

export function saveGateReport(projectId: string, report: GateReport): void {
  const dir = resolveProjectDir(projectId);
  fs.writeFileSync(
    path.join(dir, GATE_FILENAME),
    JSON.stringify(report, null, 2),
    'utf8',
  );
}

export function listVersions(projectId: string): VersionSnapshot[] {
  const dir = resolveProjectDir(projectId);
  const vDir = path.join(dir, VERSIONS_DIRNAME);
  if (!fs.existsSync(vDir)) return [];
  const entries = fs
    .readdirSync(vDir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => {
      const infoPath = path.join(vDir, d.name, 'snapshot.json');
      if (fs.existsSync(infoPath)) {
        try {
          return JSON.parse(fs.readFileSync(infoPath, 'utf8')) as VersionSnapshot;
        } catch {
          // fallback below
        }
      }
      return {
        id: d.name,
        label: d.name,
        createdAt: fs.statSync(path.join(vDir, d.name)).mtime.toISOString(),
        note: 'Archived snapshot',
      };
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return entries;
}

/**
 * Archives an immutable snapshot (v1, v2, ...) before overwriting code.
 * Follows 01_WORKFLOW.md: "Never delete a version".
 */
export function createVersionSnapshot(
  projectId: string,
  note: string,
): VersionSnapshot {
  const dir = resolveProjectDir(projectId);
  const vRoot = path.join(dir, VERSIONS_DIRNAME);
  fs.mkdirSync(vRoot, { recursive: true });
  const existing = listVersions(projectId);
  const nextNum = existing.length + 1;
  const id = `v${nextNum}_${Date.now()}`;
  const label = `v${nextNum}`;
  const snapDir = path.join(vRoot, id);
  fs.mkdirSync(snapDir, { recursive: true });

  for (const key of STUDIO_FILE_KEYS) {
    const src = path.join(dir, key);
    if (fs.existsSync(src)) {
      fs.copyFileSync(src, path.join(snapDir, key));
    }
  }
  const metaSrc = path.join(dir, META_FILENAME);
  if (fs.existsSync(metaSrc)) {
    fs.copyFileSync(metaSrc, path.join(snapDir, META_FILENAME));
  }

  const snapshot: VersionSnapshot = {
    id,
    label,
    createdAt: new Date().toISOString(),
    note,
  };
  fs.writeFileSync(
    path.join(snapDir, 'snapshot.json'),
    JSON.stringify(snapshot, null, 2),
    'utf8',
  );
  return snapshot;
}

export function restoreVersionSnapshot(
  projectId: string,
  versionId: string,
): ProjectDetail {
  const dir = resolveProjectDir(projectId);
  const snapDir = path.resolve(dir, VERSIONS_DIRNAME, versionId);
  if (
    !snapDir.startsWith(path.resolve(dir, VERSIONS_DIRNAME) + path.sep) ||
    !fs.existsSync(snapDir)
  ) {
    throw new Error(`Version snapshot "${versionId}" not found.`);
  }
  // Archive current state first so restoring never loses work
  createVersionSnapshot(projectId, `Auto-backup before restoring ${versionId}`);
  for (const key of STUDIO_FILE_KEYS) {
    const src = path.join(snapDir, key);
    if (fs.existsSync(src)) {
      fs.copyFileSync(src, path.join(dir, key));
    }
  }
  const metaSrc = path.join(snapDir, META_FILENAME);
  if (fs.existsSync(metaSrc)) {
    fs.copyFileSync(metaSrc, path.join(dir, META_FILENAME));
  }
  return getProjectDetail(projectId);
}

export function listProjectOutputs(projectId: string): RenderOutput[] {
  const outDir = path.join(STUDIO_OUT_DIR, projectId);
  if (!fs.existsSync(outDir)) return [];
  const entries = fs
    .readdirSync(outDir, { withFileTypes: true })
    .filter((f) => f.isFile() && /\.(mp4|png|jpg|webp)$/i.test(f.name))
    .map((f) => {
      const full = path.join(outDir, f.name);
      const stat = fs.statSync(full);
      const isFull = f.name.includes('_full');
      const isStill = f.name.endsWith('.png') && !f.name.includes('sheet');
      const isSheet = f.name.includes('sheet');
      const isHD = f.name.includes('1080p') || f.name.includes('_video_');
      return {
        id: f.name,
        filename: f.name,
        url: `/api/outputs/${encodeURIComponent(projectId)}/${encodeURIComponent(f.name)}`,
        composition: isSheet
          ? ('ContactSheet' as const)
          : isStill
            ? ('Still' as const)
            : isHD
              ? ('Video' as const)
              : ('Preview' as const),
        lightTier: (isFull ? 'full' : 'lite') as LightTier,
        width: isHD ? 1080 : 540,
        height: isHD ? 1920 : 960,
        sizeBytes: stat.size,
        createdAt: stat.mtime.toISOString(),
      };
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return entries;
}

export function listProjects(): ProjectSummary[] {
  if (!fs.existsSync(VIDEOS_DIR)) return [];
  const dirs = fs
    .readdirSync(VIDEOS_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !d.name.startsWith('_') && !d.name.startsWith('.'))
    .map((d) => d.name)
    .sort((a, b) => b.localeCompare(a));

  return dirs.map((id) => {
    const full = path.join(VIDEOS_DIR, id);
    const files = readFiles(full);
    const meta = readProjectMeta(id, files);
    const tl = parseTimelineSource(files['timeline.ts']);
    return {
      id,
      title: meta.title,
      lightTier: meta.lightTier,
      versionCount: listVersions(id).length,
      durationSec: tl.endReal,
      shotCount: Math.max(1, tl.shotOrder.length),
      hasVoice: Boolean(meta.voiceFile),
      updatedAt: meta.updatedAt,
    };
  });
}

export function getProjectDetail(projectId: string): ProjectDetail {
  const dir = resolveProjectDir(projectId);
  if (!fs.existsSync(dir)) {
    throw new Error(`Project "${projectId}" does not exist.`);
  }
  const files = readFiles(dir);
  const meta = readProjectMeta(projectId, files);
  return {
    id: projectId,
    meta,
    files,
    versions: listVersions(projectId),
    outputs: listProjectOutputs(projectId),
    lastGateReport: readLastGateReport(projectId),
  };
}

export function createProject(params: {
  id: string;
  title: string;
  script?: string;
  lightTier?: LightTier;
}): ProjectDetail {
  const check = validateProjectSlug(params.id);
  if (!check.valid) {
    throw new Error(check.error || 'Invalid project ID.');
  }
  const slug = check.slug;
  const targetDir = path.resolve(VIDEOS_DIR, slug);
  if (fs.existsSync(targetDir)) {
    throw new Error(`Project "${slug}" already exists.`);
  }
  const sourceTemplate = fs.existsSync(TEMPLATE_DIR)
    ? TEMPLATE_DIR
    : path.join(VIDEOS_DIR, '01_example');
  fs.mkdirSync(targetDir, { recursive: true });
  for (const entry of fs.readdirSync(sourceTemplate)) {
    if (entry.startsWith('.')) continue;
    const src = path.join(sourceTemplate, entry);
    const dst = path.join(targetDir, entry);
    if (fs.statSync(src).isFile()) {
      fs.copyFileSync(src, dst);
    }
  }

  writeProjectMeta(slug, {
    title: params.title.trim() || slug,
    script:
      params.script?.trim() ||
      '[hook] Nobody believed a folding wire basket would change grocery shopping forever. [crowd] Shoppers walked right past it.',
    lightTier: params.lightTier ?? 'full',
    voiceFile: null,
    voiceDuration: null,
    voiceEngine: 'estimated',
  });

  createVersionSnapshot(slug, 'v1 initial project from _template');
  return getProjectDetail(slug);
}

export function saveProjectFiles(
  projectId: string,
  updates: Partial<Record<StudioFileKey, string>>,
  snapshotNote?: string,
): ProjectDetail {
  const dir = resolveProjectDir(projectId);
  if (!fs.existsSync(dir)) {
    throw new Error(`Project "${projectId}" not found.`);
  }
  if (snapshotNote) {
    createVersionSnapshot(projectId, snapshotNote);
  }
  for (const [k, content] of Object.entries(updates)) {
    if (
      STUDIO_FILE_KEYS.includes(k as StudioFileKey) &&
      typeof content === 'string'
    ) {
      fs.writeFileSync(path.join(dir, k), content, 'utf8');
    }
  }
  writeProjectMeta(projectId, {});
  return getProjectDetail(projectId);
}

export function addGateWaiver(
  projectId: string,
  waiver: { key: string; kind: string; why: string },
): ProjectDetail {
  const detail = getProjectDetail(projectId);
  const solids = detail.files['solids.ts'];
  const entry = `{key: ${JSON.stringify(waiver.key)}, kind: ${JSON.stringify(waiver.kind)}, why: ${JSON.stringify(waiver.why)}}`;
  let updated: string;
  if (/export\s+const\s+GATE_WAIVERS[^=]*=\s*\[/.test(solids)) {
    updated = solids.replace(
      /(export\s+const\s+GATE_WAIVERS[^=]*=\s*\[)([\s\S]*?)(\];)/,
      (_, head: string, body: string, tail: string) => {
        const trimmed = body.trim();
        const sep = trimmed.length > 0 && !trimmed.endsWith(',') ? ', ' : '';
        return `${head}${trimmed}${sep}${entry}${tail}`;
      },
    );
  } else {
    updated = `${solids}\nexport const GATE_WAIVERS = [${entry}];\n`;
  }
  return saveProjectFiles(
    projectId,
    { 'solids.ts': updated },
    `Waived ${waiver.kind} on ${waiver.key}`,
  );
}

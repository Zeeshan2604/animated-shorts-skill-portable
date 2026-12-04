export type StudioFileKey =
  | 'timeline.ts'
  | 'stage.ts'
  | 'takes.ts'
  | 'set.tsx'
  | 'look.ts'
  | 'solids.ts';

export const STUDIO_FILE_KEYS: StudioFileKey[] = [
  'timeline.ts',
  'stage.ts',
  'takes.ts',
  'set.tsx',
  'look.ts',
  'solids.ts',
];

export type LightTier = 'lite' | 'full';
export type TodName = 'day' | 'golden' | 'workshop';
export type ShotSize = 'ECU' | 'CU' | 'MCU' | 'MS' | 'FS' | 'WS' | 'EWS';

export interface CharacterDef {
  id: string;
  role: string;
  age: string;
  costume: string;
  shape: string;
  code: string;
}

export interface EnvironmentKitDef {
  id: 'downtown' | 'grocery' | 'suburb' | 'camp' | 'tokyo_alley' | 'pachinko_hall';
  name: string;
  summary: string;
  props: string[];
  importPath: string;
}

export interface SkillDocSummary {
  id: string;
  title: string;
  category: 'skill' | 'reference' | 'library';
  relativePath: string;
  charCount: number;
  excerpt: string;
  content?: string;
}

export type WordTiming = [string, number, number];
export type CaptionGroup = [number, number];

export interface ParsedTimeline {
  fps: number;
  totalFrames: number;
  endReal: number;
  voiceEnd: number;
  words: WordTiming[];
  caps: CaptionGroup[];
  shotStart: Record<string, number>;
  shotReal: Record<string, number>;
  shotOrder: string[];
}

export interface ParsedPerson {
  who: string;
  p: [number, number, number];
  act: string;
  expr: string;
  gaze?: string | [number, number, number];
  ry?: number;
  sit?: boolean;
  basket?: boolean;
  gloves?: boolean;
  watch?: boolean;
  talk?: boolean;
  view?: 'front' | 'side' | 'back' | 'auto';
  dir?: 1 | -1;
  look?: number;
  turn?: number;
  inCar?: boolean;
  sweat?: boolean;
  lantern?: boolean;
  colorOverride?: string;
}

export interface SceneTransform {
  pos: [number, number, number];
  rot: [number, number, number]; // radians
  scale: [number, number, number];
}

export type RcMaterialClass =
  | 'metal'
  | 'steel'
  | 'chrome'
  | 'brass'
  | 'paintMetal'
  | 'plastic'
  | 'wood'
  | 'brick'
  | 'tile'
  | 'concrete'
  | 'asphalt'
  | 'glass'
  | 'wall'
  | 'paint'
  | 'fabric'
  | 'ceramic'
  | 'paper'
  | 'foliage'
  | 'grass';

export interface SceneObjectOverride {
  transform?: SceneTransform;
  color?: string;
  materialClass?: RcMaterialClass;
  visible?: boolean;
  act?: string;
  expr?: string;
  look?: number;
  view?: 'front' | 'side' | 'back' | 'auto';
}

export interface SceneEdits {
  objects: Record<string, SceneObjectOverride>;
  updatedAt?: string;
}

export interface EditableObjectInfo {
  id: string;
  name: string;
  kind: 'character' | 'prop' | 'architecture' | 'lighting';
  materialClass?: RcMaterialClass;
  pos: [number, number, number];
  rot: [number, number, number];
  scale: [number, number, number];
  who?: string;
  act?: string;
  expr?: string;
  look?: number;
  color?: string;
  visible: boolean;
}

export interface ParsedCar {
  p: [number, number, number];
  ry: number;
  col: string;
}

export interface ParsedTakeKey {
  time: number;
  subject: string | string[];
  size: ShotSize;
  az: number;
  el: number;
  fov: number;
  dof: number;
  push?: number;
  move?: string;
}

export interface ParsedTake {
  name: string;
  why: string;
  keys: ParsedTakeKey[];
}

export interface ParsedLook {
  tod: [number, TodName][];
}

export interface GateIssue {
  severity: 'FAIL' | 'WAIVED' | 'warn';
  kind: string;
  key: string;
  count: number;
  startFrame: number;
  endFrame: number;
  msg: string;
}

export interface GateReport {
  status: 'pass' | 'fail' | 'error';
  hardCount: number;
  waivedCount: number;
  warningCount: number;
  typecheckErrors: string[];
  issues: GateIssue[];
  rawOutput: string;
  checkedAt: string;
}

export interface VersionSnapshot {
  id: string;
  label: string;
  createdAt: string;
  note: string;
}

export interface RenderOutput {
  id: string;
  filename: string;
  url: string;
  composition: 'Video' | 'Preview' | 'Still' | 'ContactSheet';
  lightTier: LightTier;
  width: number;
  height: number;
  sizeBytes: number;
  createdAt: string;
}

export interface RenderJob {
  id: string;
  projectId: string;
  composition: 'Video' | 'Preview' | 'Still' | 'ContactSheet';
  lightTier: LightTier;
  frame?: number;
  status: 'queued' | 'running' | 'completed' | 'failed';
  progress: number;
  logs: string[];
  outputUrl?: string;
  outputFilename?: string;
  error?: string;
  startedAt: string;
  finishedAt?: string;
}

export interface ProjectMeta {
  title: string;
  script: string;
  cast: string[];
  kits: string[];
  lightTier: LightTier;
  voiceFile: string | null;
  voiceDuration: number | null;
  voiceEngine?: 'whisper' | 'gemini' | 'estimated' | null;
  sceneEdits?: SceneEdits;
  updatedAt: string;
}

export interface ProjectSummary {
  id: string;
  title: string;
  lightTier: LightTier;
  versionCount: number;
  durationSec: number;
  shotCount: number;
  hasVoice: boolean;
  updatedAt: string;
}

export interface ProjectDetail {
  id: string;
  meta: ProjectMeta;
  files: Record<StudioFileKey, string>;
  versions: VersionSnapshot[];
  outputs: RenderOutput[];
  lastGateReport: GateReport | null;
}

export interface ToolchainInfo {
  node: string | null;
  python3: string | null;
  ffmpeg: boolean;
  ffprobe: boolean;
  whisper: string | null;
  remotionReady: boolean;
  geminiConfigured: boolean;
}

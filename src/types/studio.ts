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
  /** 'stick' (default, chars/) or 'hose' (rubber-hose family, chars_hose/, ids start with 'hose_') */
  family?: 'stick' | 'hose';
  role: string;
  age: string;
  costume: string;
  shape: string;
  code: string;
}

export interface EnvironmentKitDef {
  id: 'downtown' | 'grocery' | 'suburb' | 'camp' | 'tokyo_alley' | 'pachinko_hall' | 'world_room';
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
  bag?: string | boolean;
  bg?: boolean;
  gloves?: boolean;
  watch?: boolean;
  talk?: boolean;
  view?: 'front' | 'side' | 'back' | 'auto';
  dir?: 1 | -1;
  look?: number;
  turn?: number;
  inCar?: boolean;
  sweat?: boolean;
  steam?: boolean;
  flush?: number;
  lantern?: boolean;
  colorOverride?: string;
  lf?: number;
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
  | 'grass'
  | 'emissive';

export interface CustomTextureMaps {
  map?: string; // data URL or local path
  normalMap?: string;
  roughnessMap?: string;
  bumpMap?: string;
}

export interface SceneObjectOverride {
  transform?: SceneTransform;
  color?: string;
  tint?: string;
  materialClass?: RcMaterialClass;
  roughness?: number;
  metalness?: number;
  clearcoat?: number;
  clearcoatRoughness?: number;
  bumpScale?: number;
  normalScale?: number;
  aoIntensity?: number;
  envMapIntensity?: number;
  emissiveColor?: string;
  emissiveIntensity?: number;
  opacity?: number;
  transmission?: number;
  uvRepeat?: [number, number];
  customMaps?: CustomTextureMaps;
  visible?: boolean;
  // Character acting overrides
  act?: string;
  expr?: string;
  look?: number;
  view?: 'front' | 'side' | 'back' | 'auto';
  flush?: number;
  sweat?: boolean;
  steam?: boolean;
}

export interface PracticalLightOverride {
  id: string;
  name: string;
  enabled: boolean;
  pos: [number, number, number];
  color: string;
  intensity: number;
  distance: number;
}

export type SceneLightingPresetId =
  | 'bright_noon'
  | 'standard_day'
  | 'golden_sunset'
  | 'evening_dusk'
  | 'night_dark'
  | 'custom';

export interface SceneLightingConfig {
  presetId: SceneLightingPresetId;
  // Sun / Key Light
  sunAzimuth: number; // 0..360 deg
  sunElevation: number; // 5..85 deg
  sunColor: string;
  sunIntensity: number;
  shadowRadius: number; // 1..16
  shadowBias: number; // -0.002..0.002
  shadowStrength: number; // 0..1
  // Fill & Sky
  skyColor: string;
  groundColor: string;
  hemiIntensity: number;
  ambientIntensity: number;
  fogColor: string;
  fogNear: number;
  fogFar: number;
  envIntensity: number;
  // Post-Processing & Rick's Clips Color Grade
  bloomThreshold: number; // 0.85..1.20 (default >= 0.96)
  bloomStrength: number; // 0..1.5 (default 0.35..0.44)
  bloomRadius: number; // 0..1.2
  vignette: number; // 0..0.6
  saturation: number; // 0.5..1.5
  contrast: number; // 0.7..1.4
  blackLift: number; // 0.04..0.18 (p1 >= 0.05)
  shadowTintRgb: [number, number, number]; // e.g. [0.96, 0.94, 1.04]
  highlightTintRgb: [number, number, number]; // e.g. [1.02, 1.0, 0.98]
  // Scene Practical Lights
  practicals: PracticalLightOverride[];
}

export type ShotTransitionStyle = 'arc' | 'dolly' | 'pan' | 'whip';

export interface ShotCameraOverride {
  transition: ShotTransitionStyle;
  smoothness: number; // 0..1 (maps to filter radius + damping)
  fov?: number;
  dof: number; // 0..100
}

export interface AttachedFileRef {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  kind: 'code' | 'image' | 'video' | 'audio' | 'document';
  textContent?: string;
  dataUrl?: string;
}

export interface SceneEdits {
  objects: Record<string, SceneObjectOverride>;
  lighting?: SceneLightingConfig;
  shotOverrides?: Record<string, ShotCameraOverride>;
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
  flush?: number;
  sweat?: boolean;
  steam?: boolean;
  color?: string;
  tint?: string;
  roughness?: number;
  metalness?: number;
  clearcoat?: number;
  clearcoatRoughness?: number;
  bumpScale?: number;
  normalScale?: number;
  aoIntensity?: number;
  envMapIntensity?: number;
  emissiveColor?: string;
  emissiveIntensity?: number;
  opacity?: number;
  transmission?: number;
  uvRepeat?: [number, number];
  visible: boolean;
}

export interface LightingMeterReading {
  meanLuma: number;
  halo90Pct: number;
  crushedBlackPct: number;
  lumaStatus: 'good' | 'warn';
  haloStatus: 'good' | 'warn';
  blackStatus: 'good' | 'warn';
}

export interface StudioSettings {
  geminiModel: string;
  geminiApiKeyOverride: string;
  openaiApiKey: string;
  whisperBin: string;
  whisperModel: string;
  useGeminiAudioFallback: boolean;
  gridMoveSnap: number;
  gridRotSnapDeg: number;
  exportFps: 24 | 30 | 60;
  exportResolution: '1080x1920' | '720x1280';
  showLightingMeter: boolean;
  showCaptions: boolean;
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
  arc?: number;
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

export type PreflightGapKind =
  | 'environment_kit'
  | 'character'
  | 'prop'
  | 'engine_feature'
  | 'fact_or_reference'
  | 'creative_choice';

export interface PreflightGap {
  id: string;
  kind: PreflightGapKind;
  item: string;
  reason: string;
  suggestedFallback: string;
  recommendedAction: 'ask_user' | 'search_online';
  question: string;
  searchQuery?: string;
}

export interface PreflightAuditResult {
  readyToGenerate: boolean;
  checked: {
    guides: string[];
    charactersCount: number;
    kits: string[];
    engineModules: string[];
  };
  matchedAssets: {
    kits: string[];
    characters: string[];
    rulesApplied: string[];
  };
  gaps: PreflightGap[];
  summary: string;
  source: 'ai' | 'local';
}

export interface OnlineResearchSource {
  title: string;
  uri: string;
}

export interface OnlineResearchResult {
  summary: string;
  findings: string;
  sources: OnlineResearchSource[];
  queriesUsed: string[];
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

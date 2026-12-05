import type {
  AttachedFileRef,
  CharacterDef,
  EnvironmentKitDef,
  GateReport,
  LightTier,
  OnlineResearchResult,
  OnlineResearchSource,
  PreflightAuditResult,
  ProjectDetail,
  ProjectSummary,
  RenderJob,
  SceneEdits,
  SceneObjectOverride,
  SkillDocSummary,
  StudioFileKey,
  ToolchainInfo,
} from '../types/studio';
import type { AiProviderId } from '../utils/aiProviders';

export interface AiProviderStatusDto {
  id: AiProviderId;
  keySet: boolean;
  keySource: 'settings' | 'env' | 'none';
  keyMasked: string;
  model: string;
  baseUrl: string;
}

export interface AiOverridePayload {
  provider?: AiProviderId;
  model?: string;
  apiKey?: string;
  baseUrl?: string;
}

export interface ServerSettingsStatusDto {
  aiProvider: AiProviderId;
  aiProviders: AiProviderStatusDto[];
  geminiModel: string;
  geminiEnvConfigured: boolean;
  geminiOverrideConfigured: boolean;
  geminiOverrideMasked: string;
  openaiConfigured: boolean;
  openaiMasked: string;
  whisperBin: string;
  whisperModel: string;
  whisperBinFound: boolean;
  whisperBinResolved: string | null;
  whisperModelFound: boolean;
  useGeminiAudioFallback: boolean;
}

async function apiFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const studioApi = {
  getToolchain: () => apiFetch<ToolchainInfo>('/api/toolchain'),

  getSettings: () => apiFetch<ServerSettingsStatusDto>('/api/settings'),

  saveSettings: (payload: {
    aiProvider?: AiProviderId;
    /** Per-provider maps. An empty string clears that provider's saved value. */
    aiKeys?: Partial<Record<AiProviderId, string>>;
    aiModels?: Partial<Record<AiProviderId, string>>;
    aiBaseUrls?: Partial<Record<AiProviderId, string>>;
    geminiModel?: string;
    geminiApiKeyOverride?: string;
    openaiApiKey?: string;
    whisperBin?: string;
    whisperModel?: string;
    useGeminiAudioFallback?: boolean;
  }) =>
    apiFetch<ServerSettingsStatusDto>('/api/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  testAiConnection: (payload?: AiOverridePayload) =>
    apiFetch<{ ok: boolean; model: string; message: string }>(
      '/api/settings/test-ai',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload ?? {}),
      },
    ),

  listAiModels: (payload?: AiOverridePayload) =>
    apiFetch<{ ok: boolean; models: string[]; message: string }>(
      '/api/settings/ai-models',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload ?? {}),
      },
    ),

  installStudioEngine: () =>
    apiFetch<{ ok: boolean; toolchain: ToolchainInfo; logs: string[] }>(
      '/api/toolchain/install-studio',
      { method: 'POST' },
    ),

  getSkillsAndLibrary: () =>
    apiFetch<{
      skills: SkillDocSummary[];
      characters: CharacterDef[];
      kits: EnvironmentKitDef[];
    }>('/api/skills'),

  getSkillDoc: (id: string) =>
    apiFetch<SkillDocSummary>(`/api/skills/${encodeURIComponent(id)}`),

  listProjects: () => apiFetch<{ projects: ProjectSummary[] }>('/api/projects'),

  getProject: (id: string) =>
    apiFetch<ProjectDetail>(`/api/projects/${encodeURIComponent(id)}`),

  createProject: (payload: {
    id: string;
    title: string;
    script?: string;
    lightTier?: LightTier;
  }) =>
    apiFetch<ProjectDetail>('/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  updateProjectMeta: (
    id: string,
    payload: {
      title?: string;
      script?: string;
      cast?: string[];
      kits?: string[];
      lightTier?: LightTier;
    },
  ) =>
    apiFetch<{ meta: ProjectDetail['meta'] }>(
      `/api/projects/${encodeURIComponent(id)}/meta`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      },
    ),

  saveSceneEdits: (id: string, sceneEdits: SceneEdits) =>
    apiFetch<{ project: ProjectDetail }>(
      `/api/projects/${encodeURIComponent(id)}/scene-edits`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sceneEdits }),
      },
    ),

  editSelectedPart: (
    id: string,
    payload: {
      targetId: string;
      targetName: string;
      targetKind: 'character' | 'prop' | 'architecture' | 'lighting';
      currentOverride?: SceneObjectOverride;
      prompt: string;
      shotName?: string;
      attachments?: AttachedFileRef[];
    },
  ) =>
    apiFetch<{ summary: string; patch: Partial<SceneObjectOverride> }>(
      `/api/projects/${encodeURIComponent(id)}/edit-part`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      },
    ),

  saveFile: (
    id: string,
    filename: StudioFileKey,
    content: string,
    createSnapshot = false,
    note?: string,
  ) =>
    apiFetch<ProjectDetail>(
      `/api/projects/${encodeURIComponent(id)}/files/${encodeURIComponent(filename)}`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content, createSnapshot, note }),
      },
    ),

  createSnapshot: (id: string, note: string) =>
    apiFetch<{ project: ProjectDetail }>(
      `/api/projects/${encodeURIComponent(id)}/versions`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ note }),
      },
    ),

  restoreSnapshot: (id: string, versionId: string) =>
    apiFetch<ProjectDetail>(
      `/api/projects/${encodeURIComponent(id)}/versions/${encodeURIComponent(versionId)}/restore`,
      { method: 'POST' },
    ),

  uploadVoiceover: async (id: string, file: File, script: string) => {
    const form = new FormData();
    form.append('audio', file);
    form.append('script', script);
    return apiFetch<{
      voiceUrl: string;
      durationSec: number;
      wordCount: number;
      engineUsed: 'whisper' | 'gemini';
      transcript: string;
      project: ProjectDetail;
    }>(`/api/projects/${encodeURIComponent(id)}/voice`, {
      method: 'POST',
      body: form,
    });
  },

  estimateTimeline: (id: string, script: string, wps = 2.8) =>
    apiFetch<{ duration: number; wordCount: number; project: ProjectDetail }>(
      `/api/projects/${encodeURIComponent(id)}/estimate-timeline`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ script, wps }),
      },
    ),

  runGates: (id: string) =>
    apiFetch<GateReport>(`/api/projects/${encodeURIComponent(id)}/gates`, {
      method: 'POST',
    }),

  addWaiver: (
    id: string,
    payload: { key: string; kind: string; why: string },
  ) =>
    apiFetch<ProjectDetail>(
      `/api/projects/${encodeURIComponent(id)}/waivers`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      },
    ),

  generateScript: (payload: {
    projectId: string;
    topicOrDraft: string;
    targetSeconds?: number;
    selectedCast?: string[];
    selectedKits?: string[];
    instructions?: string;
    attachments?: AttachedFileRef[];
  }) =>
    apiFetch<{
      title: string;
      hookSummary: string;
      script: string;
      recommendedCast: string[];
      recommendedKits: string[];
      shotNotes: Array<{
        shot: string;
        visual: string;
        camera: string;
        lighting: string;
      }>;
    }>('/api/ai/script', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  preflightVideo: (payload: {
    projectId: string;
    script: string;
    moodPrompt?: string;
    attachments?: AttachedFileRef[];
  }) =>
    apiFetch<PreflightAuditResult>('/api/ai/preflight', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  researchGaps: (payload: {
    script: string;
    moodPrompt?: string;
    queries: string[];
  }) =>
    apiFetch<OnlineResearchResult>('/api/ai/research-gaps', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  generateCode: (payload: {
    projectId: string;
    extraPrompt?: string;
    autoEstimateTimeline?: boolean;
    attachments?: AttachedFileRef[];
    userAnswers?: Record<string, string>;
    researchContext?: string;
    researchSources?: OnlineResearchSource[];
  }) =>
    apiFetch<{ summary: string; project: ProjectDetail }>(
      '/api/ai/generate-code',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      },
    ),

  runAgent: (payload: {
    projectId: string;
    role: 'builder' | 'director' | 'lighting' | 'gate_fixer';
    instruction: string;
  }) =>
    apiFetch<{
      summary: string;
      changedFiles: string[];
      project: ProjectDetail;
    }>('/api/ai/agent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  listRenderJobs: (id: string) =>
    apiFetch<{ jobs: RenderJob[] }>(
      `/api/projects/${encodeURIComponent(id)}/render-jobs`,
    ),

  startRender: (
    id: string,
    payload: {
      composition: 'Video' | 'Preview' | 'Still' | 'ContactSheet';
      lightTier: LightTier;
      frame?: number;
      allowFailedGates?: boolean;
    },
  ) =>
    apiFetch<RenderJob>(`/api/projects/${encodeURIComponent(id)}/render`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
};

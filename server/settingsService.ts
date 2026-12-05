import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import {
  AI_PROVIDERS,
  DEFAULT_AI_PROVIDER,
  isAiProviderId,
  type AiProviderId,
} from '../src/utils/aiProviders';
import { WORKSPACE_ROOT } from './projectService';

const execFileAsync = promisify(execFile);

type PerProvider = Partial<Record<AiProviderId, string>>;

export interface ServerStoredSettings {
  aiProvider: AiProviderId;
  aiKeys: PerProvider;
  aiModels: PerProvider;
  aiBaseUrls: PerProvider;
  /** Legacy Gemini-only fields, still read as fallbacks for aiKeys.gemini / aiModels.gemini. */
  geminiModel: string;
  geminiApiKeyOverride: string;
  openaiApiKey: string;
  whisperBin: string;
  whisperModel: string;
  useGeminiAudioFallback: boolean;
}

export interface AiProviderStatus {
  id: AiProviderId;
  keySet: boolean;
  keySource: 'settings' | 'env' | 'none';
  keyMasked: string;
  model: string;
  baseUrl: string;
}

export interface ServerSettingsStatus {
  aiProvider: AiProviderId;
  aiProviders: AiProviderStatus[];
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

const SETTINGS_FILE = path.join(WORKSPACE_ROOT, '.studio-settings.json');

/** Environment variable checked for each provider's key when none is saved in Settings. */
export const AI_KEY_ENV: Partial<Record<AiProviderId, string>> = {
  gemini: 'GEMINI_API_KEY',
  openai: 'OPENAI_API_KEY',
  anthropic: 'ANTHROPIC_API_KEY',
  openrouter: 'OPENROUTER_API_KEY',
  groq: 'GROQ_API_KEY',
  deepseek: 'DEEPSEEK_API_KEY',
  mistral: 'MISTRAL_API_KEY',
  xai: 'XAI_API_KEY',
  together: 'TOGETHER_API_KEY',
};

const DEFAULT_SERVER_SETTINGS: ServerStoredSettings = {
  aiProvider: DEFAULT_AI_PROVIDER,
  aiKeys: {},
  aiModels: {},
  aiBaseUrls: {},
  geminiModel: 'gemini-2.5-flash',
  geminiApiKeyOverride: '',
  openaiApiKey: '',
  whisperBin: process.env.WHISPER_BIN || 'whisper-cli',
  whisperModel:
    process.env.WHISPER_MODEL ||
    path.join(WORKSPACE_ROOT, 'tools', 'whisper', 'ggml-base.en.bin'),
  useGeminiAudioFallback: true,
};

function maskKey(val: string): string {
  const s = val.trim();
  if (!s) return '';
  if (s.length <= 8) return '••••';
  return `${s.slice(0, 4)}••••${s.slice(-4)}`;
}

function cleanPerProvider(raw: unknown): PerProvider {
  const out: PerProvider = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (isAiProviderId(k) && typeof v === 'string' && v.trim()) out[k] = v.trim();
  }
  return out;
}

/** Merges a patch map; an empty string clears that provider's entry. */
function mergePerProvider(current: PerProvider, patch: unknown): PerProvider {
  if (!patch || typeof patch !== 'object') return current;
  const next: PerProvider = { ...current };
  for (const [k, v] of Object.entries(patch as Record<string, unknown>)) {
    if (!isAiProviderId(k) || typeof v !== 'string') continue;
    if (v.trim()) next[k] = v.trim();
    else delete next[k];
  }
  return next;
}

export function loadServerSettings(): ServerStoredSettings {
  try {
    if (!fs.existsSync(SETTINGS_FILE)) {
      return { ...DEFAULT_SERVER_SETTINGS };
    }
    const raw = JSON.parse(
      fs.readFileSync(SETTINGS_FILE, 'utf8'),
    ) as Partial<ServerStoredSettings>;
    return {
      aiProvider: isAiProviderId(raw.aiProvider)
        ? raw.aiProvider
        : DEFAULT_SERVER_SETTINGS.aiProvider,
      aiKeys: cleanPerProvider(raw.aiKeys),
      aiModels: cleanPerProvider(raw.aiModels),
      aiBaseUrls: cleanPerProvider(raw.aiBaseUrls),
      geminiModel:
        typeof raw.geminiModel === 'string' && raw.geminiModel.trim()
          ? raw.geminiModel.trim()
          : DEFAULT_SERVER_SETTINGS.geminiModel,
      geminiApiKeyOverride:
        typeof raw.geminiApiKeyOverride === 'string'
          ? raw.geminiApiKeyOverride.trim()
          : '',
      openaiApiKey:
        typeof raw.openaiApiKey === 'string' ? raw.openaiApiKey.trim() : '',
      whisperBin:
        typeof raw.whisperBin === 'string'
          ? raw.whisperBin.trim()
          : DEFAULT_SERVER_SETTINGS.whisperBin,
      whisperModel:
        typeof raw.whisperModel === 'string'
          ? raw.whisperModel.trim()
          : DEFAULT_SERVER_SETTINGS.whisperModel,
      useGeminiAudioFallback:
        typeof raw.useGeminiAudioFallback === 'boolean'
          ? raw.useGeminiAudioFallback
          : true,
    };
  } catch {
    return { ...DEFAULT_SERVER_SETTINGS };
  }
}

export function saveServerSettings(
  patch: Partial<ServerStoredSettings>,
): ServerStoredSettings {
  const current = loadServerSettings();
  const next: ServerStoredSettings = {
    aiProvider: isAiProviderId(patch.aiProvider)
      ? patch.aiProvider
      : current.aiProvider,
    aiKeys: mergePerProvider(current.aiKeys, patch.aiKeys),
    aiModels: mergePerProvider(current.aiModels, patch.aiModels),
    aiBaseUrls: mergePerProvider(current.aiBaseUrls, patch.aiBaseUrls),
    geminiModel:
      typeof patch.geminiModel === 'string' && patch.geminiModel.trim()
        ? patch.geminiModel.trim()
        : current.geminiModel,
    geminiApiKeyOverride:
      patch.geminiApiKeyOverride !== undefined
        ? patch.geminiApiKeyOverride.trim()
        : current.geminiApiKeyOverride,
    openaiApiKey:
      patch.openaiApiKey !== undefined
        ? patch.openaiApiKey.trim()
        : current.openaiApiKey,
    whisperBin:
      patch.whisperBin !== undefined
        ? patch.whisperBin.trim()
        : current.whisperBin,
    whisperModel:
      patch.whisperModel !== undefined
        ? patch.whisperModel.trim()
        : current.whisperModel,
    useGeminiAudioFallback:
      typeof patch.useGeminiAudioFallback === 'boolean'
        ? patch.useGeminiAudioFallback
        : current.useGeminiAudioFallback,
  };
  fs.writeFileSync(SETTINGS_FILE, JSON.stringify(next, null, 2), 'utf8');
  return next;
}

export function resolveProviderKey(
  stored: ServerStoredSettings,
  id: AiProviderId,
): { key: string; source: 'settings' | 'env' | 'none' } {
  const legacy =
    id === 'gemini'
      ? stored.geminiApiKeyOverride
      : id === 'openai'
        ? stored.openaiApiKey
        : '';
  const saved = (stored.aiKeys[id] || legacy || '').trim();
  if (saved) return { key: saved, source: 'settings' };
  const envName = AI_KEY_ENV[id];
  const env = envName ? process.env[envName]?.trim() : '';
  if (env) return { key: env, source: 'env' };
  return { key: '', source: 'none' };
}

export function resolveProviderModel(
  stored: ServerStoredSettings,
  id: AiProviderId,
): string {
  const spec = AI_PROVIDERS.find((p) => p.id === id);
  const legacy = id === 'gemini' ? stored.geminiModel : '';
  return (stored.aiModels[id] || legacy || spec?.defaultModel || '').trim();
}

async function resolveBinaryPath(bin: string): Promise<string | null> {
  const trimmed = bin.trim();
  if (!trimmed) return null;
  const isWin = process.platform === 'win32';
  if (trimmed.includes(path.sep) || trimmed.includes('/')) {
    const abs = path.isAbsolute(trimmed)
      ? trimmed
      : path.resolve(WORKSPACE_ROOT, trimmed);
    return fs.existsSync(abs) ? abs : null;
  }
  const portableCandidate = path.join(
    WORKSPACE_ROOT,
    'tools',
    'whisper',
    isWin && !trimmed.toLowerCase().endsWith('.exe') ? `${trimmed}.exe` : trimmed,
  );
  if (fs.existsSync(portableCandidate)) {
    return portableCandidate;
  }
  try {
    const { stdout } = await execFileAsync(isWin ? 'where' : 'which', [trimmed]);
    const found = stdout
      .split(/\r?\n/)
      .map((line) => line.trim())
      .find(Boolean);
    return found || null;
  } catch {
    return null;
  }
}

const KNOWN_WHISPER_MODEL_NAMES = new Set([
  'tiny',
  'tiny.en',
  'base',
  'base.en',
  'small',
  'small.en',
  'medium',
  'medium.en',
  'large',
  'large-v2',
  'large-v3',
]);

export async function getServerSettingsStatus(): Promise<ServerSettingsStatus> {
  const stored = loadServerSettings();
  const whisperBinResolved = await resolveBinaryPath(stored.whisperBin);
  let whisperModelFound = false;
  const trimmedModel = stored.whisperModel.trim();
  if (trimmedModel) {
    const absModel = path.isAbsolute(trimmedModel)
      ? trimmedModel
      : path.resolve(WORKSPACE_ROOT, trimmedModel);
    if (fs.existsSync(absModel)) {
      whisperModelFound = true;
    } else if (
      whisperBinResolved &&
      KNOWN_WHISPER_MODEL_NAMES.has(trimmedModel.toLowerCase())
    ) {
      whisperModelFound = true;
    }
  }

  return {
    aiProvider: stored.aiProvider,
    aiProviders: AI_PROVIDERS.map((spec) => {
      const { key, source } = resolveProviderKey(stored, spec.id);
      return {
        id: spec.id,
        keySet: Boolean(key),
        keySource: source,
        keyMasked: source === 'settings' ? maskKey(key) : '',
        model: resolveProviderModel(stored, spec.id),
        baseUrl: stored.aiBaseUrls[spec.id] || spec.baseUrl,
      };
    }),
    geminiModel: stored.geminiModel,
    geminiEnvConfigured: Boolean(process.env.GEMINI_API_KEY),
    geminiOverrideConfigured: Boolean(stored.geminiApiKeyOverride),
    geminiOverrideMasked: maskKey(stored.geminiApiKeyOverride),
    openaiConfigured: Boolean(stored.openaiApiKey),
    openaiMasked: maskKey(stored.openaiApiKey),
    whisperBin: stored.whisperBin,
    whisperModel: stored.whisperModel,
    whisperBinFound: Boolean(whisperBinResolved),
    whisperBinResolved,
    whisperModelFound,
    useGeminiAudioFallback: stored.useGeminiAudioFallback,
  };
}

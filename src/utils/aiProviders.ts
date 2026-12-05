/**
 * AI provider catalog shared by the server (server/aiProviders.ts) and the Settings UI.
 * Three wire protocols cover every entry:
 *  - 'gemini'    Google GenAI SDK (supports JSON schema, Google Search grounding, audio).
 *  - 'anthropic' Anthropic Messages API.
 *  - 'openai'    OpenAI-compatible /chat/completions (OpenAI, OpenRouter, Groq, DeepSeek,
 *                Mistral, xAI, Together, Ollama, LM Studio, or any custom base URL).
 */

export type AiProviderId =
  | 'gemini'
  | 'openai'
  | 'anthropic'
  | 'openrouter'
  | 'groq'
  | 'deepseek'
  | 'mistral'
  | 'xai'
  | 'together'
  | 'ollama'
  | 'custom';

export type AiProtocol = 'gemini' | 'openai' | 'anthropic';

export interface AiProviderSpec {
  id: AiProviderId;
  label: string;
  protocol: AiProtocol;
  /** Default API base URL. Empty means the user must type one (custom). */
  baseUrl: string;
  defaultModel: string;
  /** Suggestions only. Any model id the provider accepts can be typed in. */
  suggestedModels: string[];
  needsKey: boolean;
  keyUrl: string;
  /** One-line note shown under the provider picker. */
  note: string;
  /** Model id for cloud word-timing (Whisper API) if the provider offers it. */
  audioModel?: string;
}

export const AI_PROVIDERS: AiProviderSpec[] = [
  {
    id: 'gemini',
    label: 'Google Gemini',
    protocol: 'gemini',
    baseUrl: '',
    defaultModel: 'gemini-2.5-flash',
    suggestedModels: [
      'gemini-2.5-flash',
      'gemini-2.5-pro',
      'gemini-3-flash-preview',
      'gemini-3.1-pro-preview',
      'gemini-4-hydrogen',
    ],
    needsKey: true,
    keyUrl: 'https://aistudio.google.com/apikey',
    note: 'Full support: web search for research, voice timing from audio.',
  },
  {
    id: 'openai',
    label: 'OpenAI (ChatGPT)',
    protocol: 'openai',
    baseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4.1',
    suggestedModels: ['gpt-4.1', 'gpt-4.1-mini', 'gpt-4o', 'gpt-4o-mini', 'o4-mini'],
    needsKey: true,
    keyUrl: 'https://platform.openai.com/api-keys',
    note: 'Scripts and code. Voice timing via Whisper API. No web search.',
    audioModel: 'whisper-1',
  },
  {
    id: 'anthropic',
    label: 'Anthropic Claude',
    protocol: 'anthropic',
    baseUrl: 'https://api.anthropic.com/v1',
    defaultModel: 'claude-sonnet-4-5',
    suggestedModels: ['claude-sonnet-4-5', 'claude-opus-4-1', 'claude-haiku-4-5'],
    needsKey: true,
    keyUrl: 'https://console.anthropic.com/settings/keys',
    note: 'Strong at code. No web search or audio timing.',
  },
  {
    id: 'openrouter',
    label: 'OpenRouter (hundreds of models, one key)',
    protocol: 'openai',
    baseUrl: 'https://openrouter.ai/api/v1',
    defaultModel: 'anthropic/claude-sonnet-4.5',
    suggestedModels: [
      'anthropic/claude-sonnet-4.5',
      'openai/gpt-4.1',
      'google/gemini-2.5-pro',
      'deepseek/deepseek-chat',
      'meta-llama/llama-3.3-70b-instruct',
    ],
    needsKey: true,
    keyUrl: 'https://openrouter.ai/keys',
    note: 'One key for most models. Use "vendor/model" ids.',
  },
  {
    id: 'groq',
    label: 'Groq (very fast)',
    protocol: 'openai',
    baseUrl: 'https://api.groq.com/openai/v1',
    defaultModel: 'llama-3.3-70b-versatile',
    suggestedModels: ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant'],
    needsKey: true,
    keyUrl: 'https://console.groq.com/keys',
    note: 'Fast and cheap. Voice timing via Whisper large-v3.',
    audioModel: 'whisper-large-v3',
  },
  {
    id: 'deepseek',
    label: 'DeepSeek',
    protocol: 'openai',
    baseUrl: 'https://api.deepseek.com/v1',
    defaultModel: 'deepseek-chat',
    suggestedModels: ['deepseek-chat', 'deepseek-reasoner'],
    needsKey: true,
    keyUrl: 'https://platform.deepseek.com/api_keys',
    note: 'Low cost, good at code. Text only (no images).',
  },
  {
    id: 'mistral',
    label: 'Mistral',
    protocol: 'openai',
    baseUrl: 'https://api.mistral.ai/v1',
    defaultModel: 'mistral-large-latest',
    suggestedModels: ['mistral-large-latest', 'mistral-medium-latest', 'codestral-latest'],
    needsKey: true,
    keyUrl: 'https://console.mistral.ai/api-keys',
    note: 'European provider. Codestral is tuned for code.',
  },
  {
    id: 'xai',
    label: 'xAI Grok',
    protocol: 'openai',
    baseUrl: 'https://api.x.ai/v1',
    defaultModel: 'grok-4',
    suggestedModels: ['grok-4', 'grok-3', 'grok-3-mini'],
    needsKey: true,
    keyUrl: 'https://console.x.ai',
    note: 'Grok models through the OpenAI-style API.',
  },
  {
    id: 'together',
    label: 'Together AI',
    protocol: 'openai',
    baseUrl: 'https://api.together.xyz/v1',
    defaultModel: 'meta-llama/Llama-3.3-70B-Instruct-Turbo',
    suggestedModels: [
      'meta-llama/Llama-3.3-70B-Instruct-Turbo',
      'Qwen/Qwen2.5-Coder-32B-Instruct',
      'deepseek-ai/DeepSeek-V3',
    ],
    needsKey: true,
    keyUrl: 'https://api.together.ai/settings/api-keys',
    note: 'Open-source models hosted in the cloud.',
  },
  {
    id: 'ollama',
    label: 'Ollama (free, runs on this PC)',
    protocol: 'openai',
    baseUrl: 'http://localhost:11434/v1',
    defaultModel: 'qwen2.5-coder:14b',
    suggestedModels: ['qwen2.5-coder:14b', 'llama3.1:8b', 'deepseek-coder-v2'],
    needsKey: false,
    keyUrl: 'https://ollama.com/download',
    note: 'No key needed. Install Ollama and pull a model first.',
  },
  {
    id: 'custom',
    label: 'Other (any OpenAI-compatible API)',
    protocol: 'openai',
    baseUrl: '',
    defaultModel: '',
    suggestedModels: [],
    needsKey: false,
    keyUrl: '',
    note: 'Paste the base URL ending in /v1 (LM Studio, vLLM, Azure proxy, etc.).',
  },
];

export const DEFAULT_AI_PROVIDER: AiProviderId = 'gemini';

export function getAiProvider(id: string | undefined | null): AiProviderSpec {
  return AI_PROVIDERS.find((p) => p.id === id) ?? AI_PROVIDERS[0];
}

export function isAiProviderId(id: unknown): id is AiProviderId {
  return typeof id === 'string' && AI_PROVIDERS.some((p) => p.id === id);
}

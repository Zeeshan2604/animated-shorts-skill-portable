import { GoogleGenAI, type Schema } from '@google/genai';
import type { AttachedFileRef } from '../src/types/studio';
import {
  getAiProvider,
  isAiProviderId,
  type AiProviderId,
  type AiProviderSpec,
} from '../src/utils/aiProviders';
import {
  loadServerSettings,
  resolveProviderKey,
  resolveProviderModel,
} from './settingsService';

/** Gemini-style schema (type names upper-case). Sent natively to Gemini, as prompt text elsewhere. */
export interface JsonSchema {
  type: 'OBJECT' | 'ARRAY' | 'STRING' | 'NUMBER' | 'INTEGER' | 'BOOLEAN';
  properties?: Record<string, JsonSchema>;
  items?: JsonSchema;
  required?: string[];
  nullable?: boolean;
}

export interface AiConfig {
  spec: AiProviderSpec;
  provider: AiProviderId;
  model: string;
  apiKey: string;
  baseUrl: string;
}

export interface AiConfigOverride {
  provider?: string;
  model?: string;
  apiKey?: string;
  baseUrl?: string;
}

export interface AiRequest {
  system?: string;
  prompt: string;
  attachments?: AttachedFileRef[];
  label: string;
  /** Upper bound for the reply. Code generation needs a lot. */
  maxTokens?: number;
}

const REQUEST_TIMEOUT_MS = 10 * 60 * 1000;

export function resolveAiConfig(override?: AiConfigOverride): AiConfig {
  const stored = loadServerSettings();
  const provider = isAiProviderId(override?.provider)
    ? override.provider
    : stored.aiProvider;
  const spec = getAiProvider(provider);
  const model =
    override?.model?.trim() || resolveProviderModel(stored, provider);
  const apiKey =
    override?.apiKey?.trim() || resolveProviderKey(stored, provider).key;
  const baseUrl = (
    override?.baseUrl?.trim() ||
    stored.aiBaseUrls[provider] ||
    spec.baseUrl
  ).replace(/\/+$/, '');
  return { spec, provider, model, apiKey, baseUrl };
}

/** Why the active provider cannot be used yet, or null when it is ready. */
export function aiConfigProblem(cfg: AiConfig): string | null {
  if (!cfg.model) return `Pick a model for ${cfg.spec.label} in Settings.`;
  if (cfg.spec.needsKey && !cfg.apiKey) {
    return `No API key for ${cfg.spec.label}. Paste one in Settings > AI Provider.`;
  }
  if (cfg.spec.protocol !== 'gemini' && !cfg.baseUrl) {
    return `Base URL is empty for ${cfg.spec.label}. Add it in Settings.`;
  }
  return null;
}

export function isAiReady(override?: AiConfigOverride): boolean {
  return aiConfigProblem(resolveAiConfig(override)) === null;
}

function requireReady(cfg: AiConfig): void {
  const problem = aiConfigProblem(cfg);
  if (problem) throw new Error(problem);
}

// ---------- Attachments ----------

interface SplitAttachments {
  text: string;
  images: Array<{ mimeType: string; data: string; dataUrl: string }>;
}

function splitAttachments(
  promptText: string,
  attachments?: AttachedFileRef[],
): SplitAttachments {
  if (!attachments || attachments.length === 0) {
    return { text: promptText, images: [] };
  }
  const images: SplitAttachments['images'] = [];
  const blocks: string[] = [];
  for (const att of attachments.slice(0, 8)) {
    if (att.kind === 'image' && att.dataUrl) {
      const match = att.dataUrl.match(/^data:([^;]+);base64,(.+)$/);
      if (match) {
        images.push({
          mimeType: match[1] || att.mimeType || 'image/png',
          data: match[2],
          dataUrl: att.dataUrl,
        });
        blocks.push(
          `[Attached Reference Image: ${att.name} (${Math.round(att.size / 1024)} KB)]`,
        );
        continue;
      }
    }
    if ((att.kind === 'code' || att.kind === 'document') && att.textContent) {
      blocks.push(
        `[Attached ${att.kind.toUpperCase()} File: ${att.name}]\n\`\`\`\n${att.textContent.slice(0, 24000)}\n\`\`\``,
      );
    } else {
      blocks.push(
        `[Attached File: ${att.name} (${att.mimeType || 'unknown'}, ${Math.round(att.size / 1024)} KB)]`,
      );
    }
  }
  const text =
    blocks.length > 0
      ? `${promptText}\n\nAttached Reference Files:\n${blocks.join('\n\n')}`
      : promptText;
  return { text, images };
}

// ---------- Gemini (SDK) ----------

export function geminiClient(apiKey: string): GoogleGenAI {
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

async function geminiCall(
  cfg: AiConfig,
  req: AiRequest,
  schema?: JsonSchema,
): Promise<string> {
  const { text, images } = splitAttachments(req.prompt, req.attachments);
  const contents =
    images.length === 0
      ? text
      : {
          parts: [
            ...images.map((img) => ({
              inlineData: { mimeType: img.mimeType, data: img.data },
            })),
            { text },
          ],
        };
  const res = await geminiClient(cfg.apiKey).models.generateContent({
    model: cfg.model,
    contents,
    config: {
      ...(req.system ? { systemInstruction: req.system } : {}),
      ...(schema
        ? {
            responseMimeType: 'application/json',
            responseSchema: schema as unknown as Schema,
          }
        : {}),
    },
  });
  return (res.text ?? '').trim();
}

// ---------- HTTP helpers ----------

async function postJson(
  url: string,
  headers: Record<string, string>,
  body: unknown,
): Promise<Record<string, unknown>> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  const raw = await res.text();
  let data: Record<string, unknown> = {};
  try {
    data = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
  } catch {
    // Non-JSON error pages fall through to the status message below.
  }
  if (!res.ok) {
    throw new HttpError(res.status, apiErrorMessage(data) || raw.slice(0, 300) || res.statusText);
  }
  return data;
}

class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(`HTTP ${status}: ${message}`);
  }
}

function apiErrorMessage(data: Record<string, unknown>): string {
  const err = data.error;
  if (typeof err === 'string') return err;
  if (err && typeof err === 'object') {
    const msg = (err as { message?: unknown }).message;
    if (typeof msg === 'string') return msg;
  }
  const msg = data.message;
  return typeof msg === 'string' ? msg : '';
}

function authHeaders(cfg: AiConfig): Record<string, string> {
  const h: Record<string, string> = {};
  if (cfg.apiKey) h.Authorization = `Bearer ${cfg.apiKey}`;
  if (cfg.provider === 'openrouter') {
    h['HTTP-Referer'] = 'http://localhost:3000';
    h['X-Title'] = 'AnimatedShorts Studio';
  }
  return h;
}

// ---------- OpenAI-compatible ----------

async function openAiCall(
  cfg: AiConfig,
  req: AiRequest,
  wantJson: boolean,
): Promise<string> {
  const { text, images } = splitAttachments(req.prompt, req.attachments);
  const userContent = (withImages: boolean) =>
    withImages && images.length > 0
      ? [
          ...images.map((img) => ({
            type: 'image_url',
            image_url: { url: img.dataUrl },
          })),
          { type: 'text', text },
        ]
      : text;

  let sendMaxTokens = Boolean(req.maxTokens);
  const send = async (withImages: boolean, jsonMode: boolean): Promise<string> => {
    let data: Record<string, unknown>;
    try {
      data = await postJson(`${cfg.baseUrl}/chat/completions`, authHeaders(cfg), {
        model: cfg.model,
        messages: [
          ...(req.system ? [{ role: 'system', content: req.system }] : []),
          { role: 'user', content: userContent(withImages) },
        ],
        ...(sendMaxTokens ? { max_tokens: req.maxTokens } : {}),
        ...(jsonMode ? { response_format: { type: 'json_object' } } : {}),
      });
    } catch (err) {
      if (sendMaxTokens && err instanceof HttpError && /max_tokens|max_completion_tokens|maximum.*tokens|tokens.*(limit|maximum)/i.test(err.message)) {
        sendMaxTokens = false;
        return send(withImages, jsonMode);
      }
      throw err;
    }
    const choice = (data.choices as Array<{ message?: { content?: unknown } }> | undefined)?.[0];
    const content = choice?.message?.content;
    if (typeof content === 'string') return content.trim();
    if (Array.isArray(content)) {
      return content
        .map((c) => (typeof c?.text === 'string' ? c.text : ''))
        .join('')
        .trim();
    }
    return '';
  };

  // Providers differ on JSON mode, image input and max_tokens limits. Step down on 400s.
  const attempts: Array<[boolean, boolean]> = [[true, wantJson]];
  if (wantJson) attempts.push([true, false]);
  if (images.length > 0) attempts.push([false, false]);
  let lastErr: unknown;
  for (const [withImages, jsonMode] of attempts) {
    try {
      return await send(withImages, jsonMode);
    } catch (err) {
      lastErr = err;
      if (!(err instanceof HttpError) || (err.status !== 400 && err.status !== 422)) throw err;
    }
  }
  throw lastErr;
}

// ---------- Anthropic ----------

async function anthropicCall(cfg: AiConfig, req: AiRequest): Promise<string> {
  const { text, images } = splitAttachments(req.prompt, req.attachments);
  const content = [
    ...images.map((img) => ({
      type: 'image',
      source: { type: 'base64', media_type: img.mimeType, data: img.data },
    })),
    { type: 'text', text },
  ];
  const headers = {
    'x-api-key': cfg.apiKey,
    'anthropic-version': '2023-06-01',
  };
  // Model output caps vary; retry lower when the model rejects the requested max.
  const caps = [req.maxTokens ?? 16000, 8192, 4096].filter(
    (v, i, a) => a.indexOf(v) === i,
  );
  let lastErr: unknown;
  for (const maxTokens of caps) {
    try {
      const data = await postJson(`${cfg.baseUrl}/messages`, headers, {
        model: cfg.model,
        max_tokens: maxTokens,
        ...(req.system ? { system: req.system } : {}),
        messages: [{ role: 'user', content }],
      });
      const blocks = (data.content as Array<{ type?: string; text?: string }> | undefined) ?? [];
      return blocks
        .filter((b) => b.type === 'text' && typeof b.text === 'string')
        .map((b) => b.text)
        .join('')
        .trim();
    } catch (err) {
      lastErr = err;
      if (!(err instanceof HttpError && err.status === 400 && /max_tokens/i.test(err.message))) {
        throw err;
      }
    }
  }
  throw lastErr;
}

// ---------- Public API ----------

async function callProvider(
  cfg: AiConfig,
  req: AiRequest,
  schema?: JsonSchema,
): Promise<string> {
  switch (cfg.spec.protocol) {
    case 'gemini':
      return geminiCall(cfg, req, schema);
    case 'anthropic':
      return anthropicCall(cfg, req);
    default:
      return openAiCall(cfg, req, Boolean(schema));
  }
}

/** Plain text reply from the active provider. */
export async function aiText(
  req: AiRequest,
  override?: AiConfigOverride,
): Promise<string> {
  const cfg = resolveAiConfig(override);
  requireReady(cfg);
  const text = await callProvider(cfg, req);
  if (!text) throw new Error(`${cfg.spec.label} returned an empty response for ${req.label}.`);
  return text;
}

/**
 * Structured reply. Gemini enforces the schema natively; other providers get the
 * schema in the system prompt and one retry if the reply is not valid JSON.
 */
export async function aiJson<T>(
  req: AiRequest,
  schema: JsonSchema,
  override?: AiConfigOverride,
): Promise<T> {
  const cfg = resolveAiConfig(override);
  requireReady(cfg);
  const native = cfg.spec.protocol === 'gemini';
  const jsonReq: AiRequest = native
    ? req
    : { ...req, system: `${req.system ?? ''}\n\n${jsonInstruction(schema)}`.trim() };

  const first = await callProvider(cfg, jsonReq, schema);
  try {
    return parseJsonReply<T>(first, req.label);
  } catch (err) {
    if (native) throw err;
  }
  const retry = await callProvider(
    cfg,
    {
      ...jsonReq,
      prompt: `${jsonReq.prompt}\n\nIMPORTANT: Your previous reply was not valid JSON. Reply again with ONLY the JSON object, no markdown fences and no extra text.`,
    },
    schema,
  );
  return parseJsonReply<T>(retry, req.label);
}

export function parseJsonReply<T>(rawText: string | undefined, label: string): T {
  const text = (rawText ?? '').trim();
  if (!text) throw new Error(`Model returned an empty response for ${label}.`);
  const candidates = [text];
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fenced) candidates.push(fenced[1].trim());
  const first = text.indexOf('{');
  const last = text.lastIndexOf('}');
  if (first >= 0 && last > first) candidates.push(text.slice(first, last + 1));
  for (const c of candidates) {
    try {
      return JSON.parse(c) as T;
    } catch {
      // try the next candidate
    }
  }
  throw new Error(`Could not parse structured JSON returned for ${label}.`);
}

function schemaToJsonSchema(s: JsonSchema): Record<string, unknown> {
  const type = s.type === 'INTEGER' ? 'integer' : s.type.toLowerCase();
  const out: Record<string, unknown> = { type: s.nullable ? [type, 'null'] : type };
  if (s.properties) {
    out.properties = Object.fromEntries(
      Object.entries(s.properties).map(([k, v]) => [k, schemaToJsonSchema(v)]),
    );
  }
  if (s.items) out.items = schemaToJsonSchema(s.items);
  if (s.required?.length) out.required = s.required;
  return out;
}

function jsonInstruction(schema: JsonSchema): string {
  return `OUTPUT FORMAT: Respond with ONLY one valid JSON object (no markdown fences, no commentary before or after). Escape newlines and quotes inside string values. The object must match this JSON Schema:\n${JSON.stringify(schemaToJsonSchema(schema))}`;
}

// ---------- Connection test & model list ----------

export async function testAiConnection(
  override?: AiConfigOverride,
): Promise<{ ok: boolean; model: string; message: string }> {
  const cfg = resolveAiConfig(override);
  const problem = aiConfigProblem(cfg);
  if (problem) return { ok: false, model: cfg.model, message: problem };
  try {
    const reply = await callProvider(cfg, {
      prompt: 'Reply with OK in two letters.',
      label: 'connection test',
      maxTokens: 16,
    });
    return {
      ok: true,
      model: cfg.model,
      message: `Connected to ${cfg.spec.label} (${cfg.model})${reply ? `. Reply: "${reply.slice(0, 20)}"` : ''}.`,
    };
  } catch (err) {
    return {
      ok: false,
      model: cfg.model,
      message: friendlyError(cfg, err),
    };
  }
}

export async function listAiModels(
  override?: AiConfigOverride,
): Promise<{ ok: boolean; models: string[]; message: string }> {
  const cfg = resolveAiConfig(override);
  if (cfg.spec.needsKey && !cfg.apiKey) {
    return { ok: false, models: [], message: `Paste an API key for ${cfg.spec.label} first.` };
  }
  try {
    let models: string[] = [];
    if (cfg.spec.protocol === 'gemini') {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models?pageSize=200&key=${encodeURIComponent(cfg.apiKey)}`,
        { signal: AbortSignal.timeout(30000) },
      );
      const data = (await res.json()) as {
        models?: Array<{ name?: string; supportedGenerationMethods?: string[] }>;
        error?: { message?: string };
      };
      if (!res.ok) throw new Error(data.error?.message || `HTTP ${res.status}`);
      models = (data.models ?? [])
        .filter((m) => m.supportedGenerationMethods?.includes('generateContent'))
        .map((m) => (m.name ?? '').replace(/^models\//, ''));
    } else {
      const headers =
        cfg.spec.protocol === 'anthropic'
          ? { 'x-api-key': cfg.apiKey, 'anthropic-version': '2023-06-01' }
          : authHeaders(cfg);
      const res = await fetch(`${cfg.baseUrl}/models`, {
        headers,
        signal: AbortSignal.timeout(30000),
      });
      const data = (await res.json()) as {
        data?: Array<{ id?: string }>;
        error?: unknown;
      };
      if (!res.ok) throw new Error(apiErrorMessage(data as Record<string, unknown>) || `HTTP ${res.status}`);
      models = (data.data ?? []).map((m) => m.id ?? '');
    }
    models = [...new Set(models.filter(Boolean))].sort();
    return {
      ok: true,
      models,
      message: models.length ? `Found ${models.length} models.` : 'Provider returned no models.',
    };
  } catch (err) {
    return { ok: false, models: [], message: friendlyError(cfg, err) };
  }
}

export function friendlyError(cfg: AiConfig, err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  if (/fetch failed|ECONNREFUSED|ENOTFOUND/i.test(msg)) {
    return cfg.provider === 'ollama'
      ? 'Cannot reach Ollama. Start the Ollama app, then try again.'
      : `Cannot reach ${cfg.baseUrl || cfg.spec.label}. Check the base URL and your internet connection.`;
  }
  if (/401|403|invalid.*key|api key|unauthori[sz]ed/i.test(msg)) {
    return `The API key was rejected by ${cfg.spec.label}. Check that you copied the whole key. (${msg.slice(0, 160)})`;
  }
  if (/404|not.?found|does not exist|model/i.test(msg) && /model/i.test(msg)) {
    return `Model "${cfg.model}" was not found. Use "Load models" to pick a valid one. (${msg.slice(0, 160)})`;
  }
  return msg;
}

export function activeAiSummary(): { provider: AiProviderId; label: string; model: string; ready: boolean } {
  const cfg = resolveAiConfig();
  return {
    provider: cfg.provider,
    label: cfg.spec.label,
    model: cfg.model,
    ready: aiConfigProblem(cfg) === null,
  };
}

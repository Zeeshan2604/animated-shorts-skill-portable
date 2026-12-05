import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  GraduationCap,
  Info,
  KeyRound,
  ListRestart,
  Loader2,
  Save,
  Settings,
  Sliders,
  Sparkles,
  Volume2,
  X,
  XCircle,
} from 'lucide-react';
import {
  studioApi,
  type AiProviderStatusDto,
  type ServerSettingsStatusDto,
} from '../api/studioApi';
import type { StudioSettings } from '../types/studio';
import {
  AI_PROVIDERS,
  DEFAULT_AI_PROVIDER,
  getAiProvider,
  type AiProviderId,
} from '../utils/aiProviders';

interface SettingsModalProps {
  open: boolean;
  settings: StudioSettings;
  onClose: () => void;
  onUpdateSettings: (next: StudioSettings) => void;
  onReplayTutorial: () => void;
}

type PerProvider = Partial<Record<AiProviderId, string>>;

const inputCls =
  'w-full rounded border border-[#232D3F] bg-[#131924] px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-amber-500 focus:outline-none';

/** Small grey helper line under a field. */
const Hint: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p className="text-[10.5px] leading-snug text-slate-500">{children}</p>
);

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  settings,
  onClose,
  onUpdateSettings,
  onReplayTutorial,
}) => {
  const [draft, setDraft] = useState<StudioSettings>(settings);
  const [serverStatus, setServerStatus] =
    useState<ServerSettingsStatusDto | null>(null);
  const [provider, setProvider] = useState<AiProviderId>(DEFAULT_AI_PROVIDER);
  const [keyInputs, setKeyInputs] = useState<PerProvider>({});
  const [models, setModels] = useState<PerProvider>({});
  const [baseUrls, setBaseUrls] = useState<PerProvider>({});
  const [loadedModels, setLoadedModels] = useState<
    Partial<Record<AiProviderId, string[]>>
  >({});
  const [showKey, setShowKey] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testingAi, setTestingAi] = useState(false);
  const [loadingModels, setLoadingModels] = useState(false);
  const [testResult, setTestResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  const applyStatus = (status: ServerSettingsStatusDto) => {
    setServerStatus(status);
    setProvider(status.aiProvider || DEFAULT_AI_PROVIDER);
    const m: PerProvider = {};
    const b: PerProvider = {};
    for (const p of status.aiProviders ?? []) {
      m[p.id] = p.model;
      b[p.id] = p.baseUrl;
    }
    setModels(m);
    setBaseUrls(b);
  };

  useEffect(() => {
    if (!open) return;
    setDraft(settings);
    setKeyInputs({});
    setTestResult(null);
    setSaveMessage(null);
    void studioApi
      .getSettings()
      .then((status) => {
        applyStatus(status);
        setDraft((prev) => ({
          ...prev,
          geminiModel: status.geminiModel || prev.geminiModel,
          whisperBin: status.whisperBin || prev.whisperBin,
          whisperModel: status.whisperModel || prev.whisperModel,
          useGeminiAudioFallback: status.useGeminiAudioFallback,
        }));
      })
      .catch(() => {
        // Keep local settings even if status fetch fails
      });
  }, [open, settings]);

  const spec = getAiProvider(provider);
  const status: AiProviderStatusDto | undefined = serverStatus?.aiProviders?.find(
    (p) => p.id === provider,
  );
  const typedKey = keyInputs[provider]?.trim() ?? '';
  const model = models[provider] ?? spec.defaultModel;
  const baseUrl = baseUrls[provider] ?? spec.baseUrl;
  const hasKey = Boolean(typedKey) || Boolean(status?.keySet);
  const ready = Boolean(model.trim()) && (!spec.needsKey || hasKey) &&
    (spec.protocol === 'gemini' || Boolean(baseUrl.trim()));

  const modelOptions = useMemo(
    () => [...new Set([...(loadedModels[provider] ?? []), ...spec.suggestedModels])],
    [loadedModels, provider, spec.suggestedModels],
  );

  if (!open) return null;

  const override = () => ({
    provider,
    model: model.trim(),
    ...(typedKey ? { apiKey: typedKey } : {}),
    ...(spec.protocol !== 'gemini' ? { baseUrl: baseUrl.trim() } : {}),
  });

  const handleTestConnection = async () => {
    setTestingAi(true);
    setTestResult(null);
    try {
      const res = await studioApi.testAiConnection(override());
      setTestResult({ ok: res.ok, message: res.message });
    } catch (err) {
      setTestResult({
        ok: false,
        message: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setTestingAi(false);
    }
  };

  const handleLoadModels = async () => {
    setLoadingModels(true);
    setTestResult(null);
    try {
      const res = await studioApi.listAiModels(override());
      if (res.ok) {
        setLoadedModels((prev) => ({ ...prev, [provider]: res.models }));
      }
      setTestResult({ ok: res.ok, message: res.message });
    } catch (err) {
      setTestResult({
        ok: false,
        message: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setLoadingModels(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setSaveMessage(null);
    try {
      const keys: PerProvider = {};
      for (const [id, v] of Object.entries(keyInputs)) {
        if (v?.trim()) keys[id as AiProviderId] = v.trim();
      }
      const urls: PerProvider = {};
      for (const p of AI_PROVIDERS) {
        const v = baseUrls[p.id];
        if (v === undefined) continue;
        urls[p.id] = v.trim() === p.baseUrl ? '' : v.trim();
      }
      const geminiModel = models.gemini?.trim() || draft.geminiModel;
      const nextStatus = await studioApi.saveSettings({
        aiProvider: provider,
        aiKeys: keys,
        aiModels: models,
        aiBaseUrls: urls,
        geminiModel,
        whisperBin: draft.whisperBin,
        whisperModel: draft.whisperModel,
        useGeminiAudioFallback: draft.useGeminiAudioFallback,
      });
      applyStatus(nextStatus);
      const nextDraft = { ...draft, geminiModel };
      setDraft(nextDraft);
      onUpdateSettings(nextDraft);
      setKeyInputs({});
      setSaveMessage(`Saved. The studio now uses ${spec.label}.`);
    } catch (err) {
      setSaveMessage(
        err instanceof Error ? err.message : 'Failed to save settings.',
      );
    } finally {
      setSaving(false);
    }
  };

  const clearSavedKey = async () => {
    const nextStatus = await studioApi.saveSettings({
      aiKeys: { [provider]: '' },
      ...(provider === 'gemini' ? { geminiApiKeyOverride: '' } : {}),
      ...(provider === 'openai' ? { openaiApiKey: '' } : {}),
    });
    applyStatus({ ...nextStatus, aiProvider: provider });
    setKeyInputs((prev) => ({ ...prev, [provider]: '' }));
    setSaveMessage(`Removed the saved ${spec.label} key.`);
  };

  const keyPlaceholder = !spec.needsKey
    ? 'Not needed (optional)'
    : status?.keySource === 'settings'
      ? `Saved: ${status.keyMasked} (paste to replace)`
      : status?.keySource === 'env'
        ? 'Using key from server environment'
        : 'Paste your API key here';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Studio Settings"
      data-testid="settings-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-lg border border-[#232D3F] bg-[#131924] text-slate-100 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#232D3F] bg-[#0B0F17] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Settings className="h-4 w-4 text-amber-400" />
            <h2 className="text-sm font-semibold">Settings</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Settings"
            className="rounded p-1 text-slate-400 hover:bg-[#1E2736] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 space-y-3 overflow-y-auto px-5 py-3 text-xs">
          <div className="flex items-start gap-2 rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-100">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
            <span>
              Quick setup: <b>1.</b> pick an AI provider, <b>2.</b> paste its
              API key, <b>3.</b> click Test, <b>4.</b> click Save. That is all
              the studio needs to write scripts and build videos.
            </span>
          </div>

          {/* 1. AI Provider */}
          <section className="space-y-2.5 rounded-md border border-[#232D3F] bg-[#0B0F17] p-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-semibold text-slate-100">
                <Sparkles className="h-4 w-4 text-amber-400" />
                <span>AI Provider</span>
              </div>
              <span
                data-testid="ai-ready-badge"
                className={`rounded-full px-2 py-0.5 text-[10.5px] font-medium ${
                  ready
                    ? 'bg-emerald-500/15 text-emerald-300'
                    : 'bg-amber-500/15 text-amber-300'
                }`}
              >
                {ready ? 'Ready' : spec.needsKey && !hasKey ? 'Needs API key' : 'Needs setup'}
              </span>
            </div>

            <label className="block space-y-1 text-[11px] text-slate-300">
              <span>Which AI should write your scripts and code?</span>
              <select
                aria-label="AI Provider"
                data-testid="ai-provider-select"
                value={provider}
                onChange={(e) => {
                  setProvider(e.target.value as AiProviderId);
                  setTestResult(null);
                  setShowKey(false);
                }}
                className={`${inputCls} py-2`}
              >
                {AI_PROVIDERS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
              <Hint>
                {spec.note}
                {spec.keyUrl && (
                  <>
                    {' '}
                    <a
                      href={spec.keyUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-0.5 text-amber-300 hover:underline"
                    >
                      {spec.needsKey ? 'Get a key' : 'Download'}
                      <ExternalLink className="h-2.5 w-2.5" />
                    </a>
                  </>
                )}
              </Hint>
            </label>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] text-slate-300">
                <span className="flex items-center gap-1">
                  <KeyRound className="h-3 w-3 text-slate-400" />
                  API key {spec.needsKey ? '' : '(optional)'}
                </span>
                {status?.keySource === 'settings' && (
                  <button
                    type="button"
                    onClick={() => void clearSavedKey()}
                    className="text-[10px] text-rose-300 hover:underline"
                  >
                    Remove saved key
                  </button>
                )}
              </div>
              <div className="flex items-center rounded border border-[#232D3F] bg-[#131924] pr-1.5">
                <input
                  type={showKey ? 'text' : 'password'}
                  aria-label="API key"
                  data-testid="ai-key-input"
                  autoComplete="off"
                  value={keyInputs[provider] ?? ''}
                  onChange={(e) =>
                    setKeyInputs((prev) => ({ ...prev, [provider]: e.target.value }))
                  }
                  placeholder={keyPlaceholder}
                  className="w-full bg-transparent px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none"
                />
                <button
                  type="button"
                  aria-label="Show or hide key"
                  onClick={() => setShowKey((s) => !s)}
                  className="p-1 text-slate-400 hover:text-white"
                >
                  {showKey ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </button>
              </div>
              <Hint>
                Each provider keeps its own key, so you can switch back and
                forth without pasting again.
              </Hint>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] text-slate-300">
                <span>Model</span>
                <button
                  type="button"
                  disabled={loadingModels}
                  onClick={() => void handleLoadModels()}
                  className="flex items-center gap-1 text-[10.5px] text-sky-300 hover:underline disabled:opacity-40"
                >
                  {loadingModels ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <ListRestart className="h-3 w-3" />
                  )}
                  Load models from {spec.label.split(' (')[0]}
                </button>
              </div>
              <input
                list={`ai-models-${provider}`}
                aria-label="Model"
                data-testid="ai-model-input"
                value={model}
                onChange={(e) =>
                  setModels((prev) => ({ ...prev, [provider]: e.target.value }))
                }
                placeholder="Type or pick a model id"
                className={`${inputCls} font-mono`}
              />
              <datalist id={`ai-models-${provider}`}>
                {modelOptions.map((m) => (
                  <option key={m} value={m} />
                ))}
              </datalist>
              <Hint>
                Type any model name, or click the box to pick from the list.
                Bigger models write better code but are slower.
              </Hint>
            </div>

            {spec.protocol !== 'gemini' && (
              <div className="space-y-1">
                <span className="block text-[11px] text-slate-300">
                  Base URL {provider === 'custom' ? '(required)' : '(advanced)'}
                </span>
                <input
                  aria-label="Base URL"
                  data-testid="ai-baseurl-input"
                  value={baseUrl}
                  onChange={(e) =>
                    setBaseUrls((prev) => ({ ...prev, [provider]: e.target.value }))
                  }
                  placeholder="https://your-server/v1"
                  className={`${inputCls} font-mono`}
                />
                <Hint>
                  {provider === 'custom'
                    ? 'Any server that speaks the OpenAI chat API. Usually ends in /v1.'
                    : 'Leave as is unless you use a proxy or a self-hosted copy.'}
                </Hint>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                disabled={testingAi}
                onClick={() => void handleTestConnection()}
                data-testid="test-ai-connection-btn"
                className="flex h-[32px] items-center justify-center gap-1.5 rounded border border-amber-500/50 bg-amber-500/15 px-3 text-xs font-medium text-amber-200 hover:bg-amber-500/25 disabled:opacity-40"
              >
                {testingAi ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
                <span>Test connection</span>
              </button>
              <span className="text-[10.5px] text-slate-500">
                Sends one tiny message. Costs almost nothing.
              </span>
            </div>

            {testResult && (
              <div
                data-testid="test-ai-result"
                className={`flex items-start gap-2 rounded border px-3 py-2 text-[11px] ${
                  testResult.ok
                    ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-200'
                    : 'border-rose-500/40 bg-rose-950/30 text-rose-200'
                }`}
              >
                {testResult.ok ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                ) : (
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                )}
                <span className="break-words">{testResult.message}</span>
              </div>
            )}

            <div className="grid gap-1 rounded border border-[#1E2736] bg-[#131924] px-3 py-2 text-[10.5px] text-slate-400">
              <div>
                <b className="text-slate-300">Scripts and video code:</b> every provider.
              </div>
              <div>
                <b className="text-slate-300">Web research (fact check):</b> uses Google
                Search when a Gemini key is saved; other AIs answer from memory.
              </div>
              <div>
                <b className="text-slate-300">Keys stay private:</b> saved only on this
                computer in .studio-settings.json, never inside the app build.
              </div>
            </div>
          </section>

          {/* 2. Voice timing */}
          <section className="space-y-2.5 rounded-md border border-[#232D3F] bg-[#0B0F17] p-3">
            <div className="flex items-center gap-2 font-semibold text-slate-100">
              <Volume2 className="h-4 w-4 text-sky-400" />
              <span>Voice Timing (captions and lip sync)</span>
            </div>

            <Hint>
              When you upload a voiceover, the studio finds when each word is
              spoken. Local Whisper is free and offline. If it is missing, a
              cloud AI can do it instead.
            </Hint>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <label htmlFor="whisper-bin-input" className="text-slate-300">
                    Whisper program
                  </label>
                  <span
                    data-testid="whisper-bin-status"
                    className={`font-medium ${
                      serverStatus?.whisperBinFound
                        ? 'text-emerald-400'
                        : 'text-amber-300'
                    }`}
                  >
                    {serverStatus?.whisperBinFound ? 'Found' : 'Not found'}
                  </span>
                </div>
                <input
                  id="whisper-bin-input"
                  type="text"
                  value={draft.whisperBin}
                  onChange={(e) =>
                    setDraft({ ...draft, whisperBin: e.target.value })
                  }
                  placeholder="whisper-cli or /path/to/whisper-cli"
                  className={`${inputCls} font-mono text-[11px]`}
                />
                <Hint>Name or full path of whisper-cli.</Hint>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <label
                    htmlFor="whisper-model-input"
                    className="text-slate-300"
                  >
                    Whisper model file
                  </label>
                  <span
                    data-testid="whisper-model-status"
                    className={`font-medium ${
                      serverStatus?.whisperModelFound
                        ? 'text-emerald-400'
                        : 'text-amber-300'
                    }`}
                  >
                    {serverStatus?.whisperModelFound ? 'Found' : 'Not found'}
                  </span>
                </div>
                <input
                  id="whisper-model-input"
                  type="text"
                  value={draft.whisperModel}
                  onChange={(e) =>
                    setDraft({ ...draft, whisperModel: e.target.value })
                  }
                  placeholder="tools/whisper/ggml-base.en.bin"
                  className={`${inputCls} font-mono text-[11px]`}
                />
                <Hint>The .bin model, e.g. ggml-base.en.bin.</Hint>
              </div>
            </div>

            <label className="flex cursor-pointer items-center justify-between gap-3 rounded border border-[#232D3F] bg-[#131924] px-3 py-2 text-[11px]">
              <div>
                <div className="font-medium text-slate-200">
                  Cloud voice timing if Whisper is missing
                </div>
                <div className="text-slate-400">
                  Uses your Gemini, OpenAI or Groq key. Claude, DeepSeek and
                  others cannot listen to audio.
                </div>
              </div>
              <input
                type="checkbox"
                checked={draft.useGeminiAudioFallback}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    useGeminiAudioFallback: e.target.checked,
                  })
                }
                data-testid="gemini-fallback-toggle"
                className="h-4 w-4 accent-amber-500"
              />
            </label>
          </section>

          {/* 3. Viewport, Snapping, Export & Tutorial */}
          <section className="space-y-2.5 rounded-md border border-[#232D3F] bg-[#0B0F17] p-3">
            <div className="flex items-center gap-2 font-semibold text-slate-100">
              <Sliders className="h-4 w-4 text-emerald-400" />
              <span>Editor and Export</span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1 text-[11px] text-slate-300">
                <span>Move snap (step when dragging)</span>
                <select
                  value={draft.gridMoveSnap}
                  onChange={(e) =>
                    setDraft({ ...draft, gridMoveSnap: Number(e.target.value) })
                  }
                  className={inputCls}
                >
                  <option value={0.05}>0.05 m (fine)</option>
                  <option value={0.1}>0.10 m (standard)</option>
                  <option value={0.25}>0.25 m (room grid)</option>
                  <option value={0.5}>0.50 m (large blocks)</option>
                </select>
              </label>

              <label className="space-y-1 text-[11px] text-slate-300">
                <span>Rotate snap (step when turning)</span>
                <select
                  value={draft.gridRotSnapDeg}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      gridRotSnapDeg: Number(e.target.value),
                    })
                  }
                  className={inputCls}
                >
                  <option value={5}>5°</option>
                  <option value={15}>15° (standard)</option>
                  <option value={30}>30°</option>
                  <option value={45}>45°</option>
                </select>
              </label>

              <label className="space-y-1 text-[11px] text-slate-300">
                <span>Frames per second</span>
                <select
                  value={draft.exportFps}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      exportFps: Number(e.target.value) as 24 | 30 | 60,
                    })
                  }
                  className={inputCls}
                >
                  <option value={24}>24 fps (film look)</option>
                  <option value={30}>30 fps (Shorts standard)</option>
                  <option value={60}>60 fps (extra smooth, slower render)</option>
                </select>
              </label>

              <label className="space-y-1 text-[11px] text-slate-300">
                <span>Video size</span>
                <select
                  value={draft.exportResolution}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      exportResolution: e.target.value as
                        | '1080x1920'
                        | '720x1280',
                    })
                  }
                  className={inputCls}
                >
                  <option value="1080x1920">1080 × 1920 (final upload)</option>
                  <option value="720x1280">720 × 1280 (quick draft)</option>
                </select>
              </label>
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              <label className="flex cursor-pointer items-center justify-between rounded border border-[#232D3F] bg-[#131924] px-3 py-2 text-[11px] text-slate-200">
                <span>
                  Light meter
                  <span className="block text-[10.5px] text-slate-500">
                    Warns if a shot is too dark or too bright.
                  </span>
                </span>
                <input
                  type="checkbox"
                  checked={draft.showLightingMeter}
                  onChange={(e) =>
                    setDraft({ ...draft, showLightingMeter: e.target.checked })
                  }
                  className="h-4 w-4 accent-amber-500"
                />
              </label>
              <label className="flex cursor-pointer items-center justify-between rounded border border-[#232D3F] bg-[#131924] px-3 py-2 text-[11px] text-slate-200">
                <span>
                  Caption preview
                  <span className="block text-[10.5px] text-slate-500">
                    Shows word-pop captions in the preview.
                  </span>
                </span>
                <input
                  type="checkbox"
                  checked={draft.showCaptions}
                  onChange={(e) =>
                    setDraft({ ...draft, showCaptions: e.target.checked })
                  }
                  className="h-4 w-4 accent-amber-500"
                />
              </label>
            </div>

            <div className="flex items-center justify-between border-t border-[#1E2736] pt-3">
              <div className="text-[11px] text-slate-400">
                New here? Take the 2-minute tour again.
              </div>
              <button
                type="button"
                data-testid="replay-tutorial-btn"
                onClick={() => {
                  onClose();
                  onReplayTutorial();
                }}
                className="flex items-center gap-1.5 rounded border border-[#232D3F] bg-[#131924] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-amber-500/60 hover:text-amber-300"
              >
                <GraduationCap className="h-3.5 w-3.5" />
                <span>Replay tour</span>
              </button>
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-[#232D3F] bg-[#0B0F17] px-5 py-3">
          <span className="text-xs text-slate-400">{saveMessage ?? 'Changes apply after you click Save.'}</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-[#232D3F] px-3.5 py-1.5 text-xs font-medium text-slate-300 hover:text-white"
            >
              Close
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSave()}
              data-testid="save-settings-btn"
              className="flex items-center gap-1.5 rounded-md bg-amber-500 px-4 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-40"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{saving ? 'Saving...' : 'Save'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

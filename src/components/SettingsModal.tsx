import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  HelpCircle,
  Loader2,
  Save,
  Settings,
  Sliders,
  Sparkles,
  Volume2,
  X,
  XCircle,
} from 'lucide-react';
import { studioApi, type ServerSettingsStatusDto } from '../api/studioApi';
import type { StudioSettings } from '../types/studio';

interface SettingsModalProps {
  open: boolean;
  settings: StudioSettings;
  onClose: () => void;
  onUpdateSettings: (next: StudioSettings) => void;
  onReplayTutorial: () => void;
}

const GEMINI_MODELS = [
  { id: 'gemini-4-hydrogen', label: 'Gemini 4 Hydrogen (Recommended)' },
  { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash (Fast & Balanced)' },
  { id: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro (Complex Scripts & Code)' },
  { id: 'gemini-3-flash-preview', label: 'Gemini 3 Flash Preview' },
  { id: 'gemini-3.1-pro-preview', label: 'Gemini 3.1 Pro Preview' },
];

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
  const [geminiKeyInput, setGeminiKeyInput] = useState('');
  const [openaiKeyInput, setOpenaiKeyInput] = useState('');
  const [showGeminiKey, setShowGeminiKey] = useState(false);
  const [showOpenaiKey, setShowOpenaiKey] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testingAi, setTestingAi] = useState(false);
  const [testResult, setTestResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setDraft(settings);
    setGeminiKeyInput('');
    setOpenaiKeyInput('');
    setTestResult(null);
    setSaveMessage(null);
    void studioApi
      .getSettings()
      .then((status) => {
        setServerStatus(status);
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

  if (!open) return null;

  const handleTestConnection = async () => {
    setTestingAi(true);
    setTestResult(null);
    try {
      const res = await studioApi.testAiConnection({
        model: draft.geminiModel,
        ...(geminiKeyInput.trim()
          ? { apiKeyOverride: geminiKeyInput.trim() }
          : {}),
      });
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

  const handleSave = async () => {
    setSaving(true);
    setSaveMessage(null);
    try {
      const status = await studioApi.saveSettings({
        geminiModel: draft.geminiModel,
        whisperBin: draft.whisperBin,
        whisperModel: draft.whisperModel,
        useGeminiAudioFallback: draft.useGeminiAudioFallback,
        ...(geminiKeyInput.trim()
          ? { geminiApiKeyOverride: geminiKeyInput.trim() }
          : {}),
        ...(openaiKeyInput.trim()
          ? { openaiApiKey: openaiKeyInput.trim() }
          : {}),
      });
      setServerStatus(status);
      onUpdateSettings(draft);
      setGeminiKeyInput('');
      setOpenaiKeyInput('');
      setSaveMessage('Settings saved.');
    } catch (err) {
      setSaveMessage(
        err instanceof Error ? err.message : 'Failed to save settings.',
      );
    } finally {
      setSaving(false);
    }
  };

  const clearGeminiOverride = async () => {
    const status = await studioApi.saveSettings({ geminiApiKeyOverride: '' });
    setServerStatus(status);
    setGeminiKeyInput('');
    setSaveMessage('Cleared local Gemini key override (using server key).');
  };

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
            <h2 className="text-sm font-semibold">Studio Settings</h2>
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
          {/* 1. AI Model & Keys */}
          <section className="space-y-2.5 rounded-md border border-[#232D3F] bg-[#0B0F17] p-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-semibold text-slate-100">
                <Sparkles className="h-4 w-4 text-amber-400" />
                <span>AI Model &amp; Connection</span>
              </div>
              <span
                className={`text-[11px] font-medium ${
                  serverStatus?.geminiEnvConfigured ||
                  serverStatus?.geminiOverrideConfigured
                    ? 'text-emerald-400'
                    : 'text-amber-300'
                }`}
              >
                {serverStatus?.geminiOverrideConfigured
                  ? `Local Override (${serverStatus.geminiOverrideMasked})`
                  : serverStatus?.geminiEnvConfigured
                    ? 'Server GEMINI_API_KEY Ready'
                    : 'No Server Key Detected'}
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
              <label className="space-y-1 text-[11px] text-slate-300">
                <span>Gemini Model</span>
                <select
                  aria-label="Gemini Model"
                  value={draft.geminiModel}
                  onChange={(e) =>
                    setDraft({ ...draft, geminiModel: e.target.value })
                  }
                  className="w-full rounded border border-[#232D3F] bg-[#131924] px-2.5 py-2 text-xs text-slate-100 focus:border-amber-500 focus:outline-none"
                >
                  {GEMINI_MODELS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </label>

              <button
                type="button"
                disabled={testingAi}
                onClick={() => void handleTestConnection()}
                data-testid="test-ai-connection-btn"
                className="flex h-[34px] items-center justify-center gap-1.5 rounded border border-amber-500/50 bg-amber-500/15 px-3 text-xs font-medium text-amber-200 hover:bg-amber-500/25 disabled:opacity-40 whitespace-nowrap"
              >
                {testingAi ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
                <span>Test Connection</span>
              </button>
            </div>

            {testResult && (
              <div
                data-testid="test-ai-result"
                className={`flex items-center gap-2 rounded border px-3 py-2 text-[11px] ${
                  testResult.ok
                    ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-200'
                    : 'border-rose-500/40 bg-rose-950/30 text-rose-200'
                }`}
              >
                {testResult.ok ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                ) : (
                  <XCircle className="h-4 w-4 shrink-0 text-rose-400" />
                )}
                <span>{testResult.message}</span>
              </div>
            )}

            {/* Optional Local Runtime Key Overrides */}
            <div className="grid gap-3 border-t border-[#1E2736] pt-3 sm:grid-cols-2">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>Optional Gemini Key Override</span>
                  {serverStatus?.geminiOverrideConfigured && (
                    <button
                      type="button"
                      onClick={() => void clearGeminiOverride()}
                      className="text-[10px] text-rose-300 hover:underline"
                    >
                      Clear
                    </button>
                  )}
                </div>
                <div className="flex items-center rounded border border-[#232D3F] bg-[#131924] pr-1.5">
                  <input
                    type={showGeminiKey ? 'text' : 'password'}
                    value={geminiKeyInput}
                    onChange={(e) => setGeminiKeyInput(e.target.value)}
                    placeholder={
                      serverStatus?.geminiOverrideConfigured
                        ? serverStatus.geminiOverrideMasked
                        : 'Uses server env key by default'
                    }
                    className="w-full bg-transparent px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    aria-label="Toggle Gemini key visibility"
                    onClick={() => setShowGeminiKey((s) => !s)}
                    className="p-1 text-slate-400 hover:text-white"
                  >
                    {showGeminiKey ? (
                      <EyeOff className="h-3.5 w-3.5" />
                    ) : (
                      <Eye className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <span className="block text-[11px] text-slate-400">
                  Optional OpenAI Key (for external tools)
                </span>
                <div className="flex items-center rounded border border-[#232D3F] bg-[#131924] pr-1.5">
                  <input
                    type={showOpenaiKey ? 'text' : 'password'}
                    value={openaiKeyInput}
                    onChange={(e) => setOpenaiKeyInput(e.target.value)}
                    placeholder={
                      serverStatus?.openaiConfigured
                        ? serverStatus.openaiMasked
                        : 'Not set (optional)'
                    }
                    className="w-full bg-transparent px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    aria-label="Toggle OpenAI key visibility"
                    onClick={() => setShowOpenaiKey((s) => !s)}
                    className="p-1 text-slate-400 hover:text-white"
                  >
                    {showOpenaiKey ? (
                      <EyeOff className="h-3.5 w-3.5" />
                    ) : (
                      <Eye className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              </div>
            </div>
            <p className="text-[11px] text-slate-500">
              Runtime overrides are stored locally on this server in a gitignored
              file and never bundled into client builds.
            </p>
          </section>

          {/* 2. Voice & Local Whisper */}
          <section className="space-y-2.5 rounded-md border border-[#232D3F] bg-[#0B0F17] p-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-semibold text-slate-100">
                <Volume2 className="h-4 w-4 text-sky-400" />
                <span>Voice &amp; Local Whisper Timing</span>
              </div>
              <span
                title="Used locally for word-level caption timestamps & lip/beat sync."
                className="flex items-center gap-1 text-[11px] text-slate-400"
              >
                <HelpCircle className="h-3.5 w-3.5" />
                <span>Word-level caption &amp; lip sync</span>
              </span>
            </div>

            <p className="text-[11px] text-slate-400">
              Used locally for word-level caption timestamps &amp; lip/beat sync
              when you upload a voiceover file.
            </p>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <label htmlFor="whisper-bin-input" className="text-slate-300">
                    WHISPER_BIN Path
                  </label>
                  <span
                    data-testid="whisper-bin-status"
                    className={`font-medium ${
                      serverStatus?.whisperBinFound
                        ? 'text-emerald-400'
                        : 'text-amber-300'
                    }`}
                  >
                    {serverStatus?.whisperBinFound
                      ? 'Found'
                      : 'Not found locally'}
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
                  className="w-full rounded border border-[#232D3F] bg-[#131924] px-2.5 py-1.5 font-mono text-[11px] text-slate-100 focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <label
                    htmlFor="whisper-model-input"
                    className="text-slate-300"
                  >
                    WHISPER_MODEL Path
                  </label>
                  <span
                    data-testid="whisper-model-status"
                    className={`font-medium ${
                      serverStatus?.whisperModelFound
                        ? 'text-emerald-400'
                        : 'text-amber-300'
                    }`}
                  >
                    {serverStatus?.whisperModelFound
                      ? 'Found'
                      : 'Not found locally'}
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
                  className="w-full rounded border border-[#232D3F] bg-[#131924] px-2.5 py-1.5 font-mono text-[11px] text-slate-100 focus:border-amber-500 focus:outline-none"
                />
              </div>
            </div>

            <label className="flex cursor-pointer items-center justify-between gap-3 rounded border border-[#232D3F] bg-[#131924] px-3 py-2 text-[11px]">
              <div>
                <div className="font-medium text-slate-200">
                  Use Gemini Audio Timestamp Fallback
                </div>
                <div className="text-slate-400">
                  Automatically align voiceover word timings with Gemini if
                  local Whisper is not installed.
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
              <span>Viewport, Snapping &amp; Export Defaults</span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1 text-[11px] text-slate-300">
                <span>Move Grid Snap (meters)</span>
                <select
                  value={draft.gridMoveSnap}
                  onChange={(e) =>
                    setDraft({ ...draft, gridMoveSnap: Number(e.target.value) })
                  }
                  className="w-full rounded border border-[#232D3F] bg-[#131924] px-2.5 py-1.5 text-xs text-slate-100 focus:border-amber-500 focus:outline-none"
                >
                  <option value={0.05}>0.05 m (fine)</option>
                  <option value={0.1}>0.10 m (standard)</option>
                  <option value={0.25}>0.25 m (room grid)</option>
                  <option value={0.5}>0.50 m (large blocks)</option>
                </select>
              </label>

              <label className="space-y-1 text-[11px] text-slate-300">
                <span>Rotate Angle Snap (degrees)</span>
                <select
                  value={draft.gridRotSnapDeg}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      gridRotSnapDeg: Number(e.target.value),
                    })
                  }
                  className="w-full rounded border border-[#232D3F] bg-[#131924] px-2.5 py-1.5 text-xs text-slate-100 focus:border-amber-500 focus:outline-none"
                >
                  <option value={5}>5°</option>
                  <option value={15}>15° (standard)</option>
                  <option value={30}>30°</option>
                  <option value={45}>45°</option>
                </select>
              </label>

              <label className="space-y-1 text-[11px] text-slate-300">
                <span>Default Export FPS</span>
                <select
                  value={draft.exportFps}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      exportFps: Number(e.target.value) as 24 | 30 | 60,
                    })
                  }
                  className="w-full rounded border border-[#232D3F] bg-[#131924] px-2.5 py-1.5 text-xs text-slate-100 focus:border-amber-500 focus:outline-none"
                >
                  <option value={24}>24 fps (cinematic)</option>
                  <option value={30}>30 fps (Shorts standard)</option>
                  <option value={60}>60 fps (smooth motion)</option>
                </select>
              </label>

              <label className="space-y-1 text-[11px] text-slate-300">
                <span>Default Export Resolution</span>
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
                  className="w-full rounded border border-[#232D3F] bg-[#131924] px-2.5 py-1.5 text-xs text-slate-100 focus:border-amber-500 focus:outline-none"
                >
                  <option value="1080x1920">1080 × 1920 (Full HD 9:16)</option>
                  <option value="720x1280">720 × 1280 (Fast Draft)</option>
                </select>
              </label>
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              <label className="flex cursor-pointer items-center justify-between rounded border border-[#232D3F] bg-[#131924] px-3 py-2 text-[11px] text-slate-200">
                <span>Show Live Lighting Meter HUD</span>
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
                <span>Show Word-Pop Captions Preview</span>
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
                Need a quick refresher on the studio workflow?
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
                <span>Replay Onboarding Tutorial</span>
              </button>
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-[#232D3F] bg-[#0B0F17] px-5 py-3">
          <span className="text-xs text-slate-400">{saveMessage ?? ''}</span>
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
              <span>{saving ? 'Saving...' : 'Save Settings'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

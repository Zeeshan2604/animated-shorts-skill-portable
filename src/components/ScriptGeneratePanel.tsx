import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Globe,
  Loader2,
  Mic,
  Sparkles,
  Upload,
  Wand2,
} from 'lucide-react';
import { studioApi } from '../api/studioApi';
import type {
  AttachedFileRef,
  OnlineResearchResult,
  OnlineResearchSource,
  PreflightAuditResult,
  ProjectDetail,
} from '../types/studio';
import { FileAttachmentBar } from './FileAttachmentBar';

export interface GenerateSceneOptions {
  userAnswers?: Record<string, string>;
  researchContext?: string;
  researchSources?: OnlineResearchSource[];
}

type CastStyle = 'auto' | 'stick' | 'hose';

interface ScriptGeneratePanelProps {
  project: ProjectDetail;
  busyAction: string | null;
  aiReady: boolean;
  onOpenSettings: () => void;
  /** Resolves to the new script text, or null when it failed (the app shows the error). */
  onWriteScript: (
    topic: string,
    targetSeconds: number,
    castStyle: CastStyle,
  ) => Promise<string | null>;
  onSaveScript: (script: string) => Promise<void>;
  onGenerateScene: (
    script: string,
    moodPrompt: string,
    attachments: AttachedFileRef[],
    options?: GenerateSceneOptions,
  ) => Promise<void>;
  onUploadVoice: (file: File) => Promise<void>;
}

export const ScriptGeneratePanel: React.FC<ScriptGeneratePanelProps> = ({
  project,
  busyAction,
  aiReady,
  onOpenSettings,
  onWriteScript,
  onSaveScript,
  onGenerateScene,
  onUploadVoice,
}) => {
  const [script, setScript] = useState(project.meta.script);
  const [writerOpen, setWriterOpen] = useState(!project.meta.script.trim());
  const [topic, setTopic] = useState('');
  const [targetSeconds, setTargetSeconds] = useState(55);
  const [castStyle, setCastStyle] = useState<CastStyle>('auto');
  const [moodPrompt, setMoodPrompt] = useState('');
  const [attachments, setAttachments] = useState<AttachedFileRef[]>([]);
  const [checkingLibrary, setCheckingLibrary] = useState(false);
  const [preflight, setPreflight] = useState<PreflightAuditResult | null>(null);
  const [preflightError, setPreflightError] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [researching, setResearching] = useState(false);
  const [research, setResearch] = useState<OnlineResearchResult | null>(null);
  const [researchError, setResearchError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setScript(project.meta.script);
  }, [project.id, project.meta.script]);

  useEffect(() => {
    setPreflight(null);
    setPreflightError(null);
    setAnswers({});
    setResearch(null);
    setResearchError(null);
  }, [project.id]);

  const wordCount = script
    .replace(/\[[^\]]+\]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  const estSec = Math.max(1, Math.round(wordCount / 2.8));
  const isBusy = Boolean(busyAction) || checkingLibrary || researching;

  const handleWriteScript = async () => {
    if (!topic.trim()) return;
    const next = await onWriteScript(topic.trim(), targetSeconds, castStyle);
    if (next) {
      setScript(next);
      setPreflight(null);
      setWriterOpen(false);
    }
  };

  const runPreflightCheck = async (autoGenerateIfReady: boolean) => {
    if (!script.trim()) return;
    setCheckingLibrary(true);
    setPreflightError(null);
    setResearchError(null);
    try {
      const audit = await studioApi.preflightVideo({
        projectId: project.id,
        script,
        moodPrompt,
        attachments: attachments.length > 0 ? attachments : undefined,
      });
      setPreflight(audit);
      setAnswers({});
      setResearch(null);

      if (autoGenerateIfReady && audit.readyToGenerate && audit.gaps.length === 0) {
        setCheckingLibrary(false);
        await onGenerateScene(script, moodPrompt, attachments);
        return;
      }
    } catch (err) {
      setPreflightError(err instanceof Error ? err.message : String(err));
    } finally {
      setCheckingLibrary(false);
    }
  };

  const handleSearchOnline = async (customQueries?: string[]) => {
    if (!script.trim()) return;
    setResearching(true);
    setResearchError(null);
    try {
      const queries =
        customQueries && customQueries.length > 0
          ? customQueries
          : (preflight?.gaps ?? [])
              .map((g) => g.searchQuery || `${g.item}: ${g.question}`)
              .filter(Boolean);
      const res = await studioApi.researchGaps({
        script,
        moodPrompt,
        queries,
      });
      setResearch(res);
    } catch (err) {
      setResearchError(err instanceof Error ? err.message : String(err));
    } finally {
      setResearching(false);
    }
  };

  const handleProceedWithAnswers = async () => {
    const labeledAnswers: Record<string, string> = {};
    for (const gap of preflight?.gaps ?? []) {
      const val = (answers[gap.id] || '').trim();
      if (val) {
        labeledAnswers[gap.item] = val;
      } else {
        labeledAnswers[gap.item] = `Use fallback: ${gap.suggestedFallback}`;
      }
    }
    await onGenerateScene(script, moodPrompt, attachments, {
      userAnswers: labeledAnswers,
      researchContext: research?.findings,
      researchSources: research?.sources,
    });
  };

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <h2 className="text-sm font-semibold text-slate-100">
          1. Script to 3D Scene
        </h2>
        <p className="text-xs leading-relaxed text-slate-400">
          Turn a story into an animated scene. Each{' '}
          <code className="text-slate-300">[shot]</code> tag starts a new
          camera shot.
        </p>
      </div>

      {/* AI Script Writer */}
      <div
        data-testid="ai-script-writer"
        className="rounded-md border border-[#2A3750] bg-[#0F1522]"
      >
        <button
          type="button"
          onClick={() => setWriterOpen((o) => !o)}
          className="flex w-full items-center justify-between px-3 py-2 text-xs font-medium text-slate-200"
        >
          <span className="flex items-center gap-1.5">
            <Wand2 className="h-3.5 w-3.5 text-amber-400" />
            No script yet? Let AI write it
          </span>
          {writerOpen ? (
            <ChevronUp className="h-3.5 w-3.5 text-slate-400" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
          )}
        </button>
        {writerOpen && (
          <div className="space-y-2 border-t border-[#1E2736] px-3 pt-2 pb-3">
            <textarea
              aria-label="Story topic"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              rows={2}
              placeholder="Topic in one line, e.g. The man who sold the Eiffel Tower twice"
              className="w-full resize-y rounded border border-[#232D3F] bg-[#0B0F17] px-2.5 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-amber-500 focus:outline-none"
            />
            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1 text-[11px] text-slate-400">
                <span>Length</span>
                <select
                  value={targetSeconds}
                  onChange={(e) => setTargetSeconds(Number(e.target.value))}
                  className="w-full rounded border border-[#232D3F] bg-[#0B0F17] px-2 py-1.5 text-xs text-slate-100 focus:border-amber-500 focus:outline-none"
                >
                  <option value={30}>30 s (short)</option>
                  <option value={45}>45 s</option>
                  <option value={55}>55 s (best for Shorts)</option>
                  <option value={75}>75 s</option>
                </select>
              </label>
              <label className="space-y-1 text-[11px] text-slate-400">
                <span>Character style</span>
                <select
                  value={castStyle}
                  onChange={(e) => setCastStyle(e.target.value as CastStyle)}
                  className="w-full rounded border border-[#232D3F] bg-[#0B0F17] px-2 py-1.5 text-xs text-slate-100 focus:border-amber-500 focus:outline-none"
                >
                  <option value="auto">Let AI choose</option>
                  <option value="hose">Hose (rubber-hose cartoon)</option>
                  <option value="stick">Stick (ball heads)</option>
                </select>
              </label>
            </div>
            {aiReady ? (
              <button
                type="button"
                disabled={isBusy || !topic.trim()}
                onClick={() => void handleWriteScript()}
                data-testid="write-script-btn"
                className="flex w-full items-center justify-center gap-1.5 rounded-md border border-amber-500/50 bg-amber-500/15 px-3 py-1.5 text-xs font-medium text-amber-200 hover:bg-amber-500/25 disabled:opacity-40"
              >
                {busyAction === 'write-script' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Wand2 className="h-3.5 w-3.5" />
                )}
                <span>
                  {busyAction === 'write-script' ? 'Writing script...' : 'Write Script'}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenSettings}
                className="w-full rounded-md border border-[#232D3F] bg-[#0B0F17] px-3 py-1.5 text-xs text-amber-300 hover:border-amber-500/60"
              >
                Connect an AI first (Settings)
              </button>
            )}
            <p className="text-[10.5px] text-slate-500">
              Replaces the script below. One character style per video keeps
              the look consistent.
            </p>
          </div>
        )}
      </div>

      <div className="space-y-2" data-tutorial-target="script-editor">
        <div className="flex items-baseline justify-between text-xs">
          <label
            htmlFor="studio-script-input"
            className="font-medium text-slate-200"
          >
            Script
          </label>
          <span className="font-mono text-[11px] text-slate-400 tabular-nums">
            {wordCount} words · ~{estSec}s
          </span>
        </div>
        <textarea
          id="studio-script-input"
          value={script}
          onChange={(e) => {
            setScript(e.target.value);
            if (preflight) setPreflight(null);
          }}
          onBlur={() => {
            if (script !== project.meta.script) {
              void onSaveScript(script);
            }
          }}
          rows={9}
          placeholder="[alley_intro] In Japan, gambling is illegal — unless you find this tiny unmarked window..."
          className="w-full resize-y rounded-md border border-[#232D3F] bg-[#0B0F17] px-3 py-2.5 text-xs leading-relaxed text-slate-100 placeholder:text-slate-500 focus:border-amber-500 focus:outline-none"
        />
        <p className="text-[10.5px] text-slate-500">
          Saves automatically when you click outside the box. About 2.8 words
          = 1 second of video.
          {project.meta.cast?.length ? (
            <>
              {' '}
              Characters:{' '}
              <span className="font-mono text-slate-400">
                {project.meta.cast.join(', ')}
              </span>
            </>
          ) : null}
        </p>
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="studio-mood-input"
          className="block text-xs font-medium text-slate-200"
        >
          Mood and look{' '}
          <span className="font-normal text-slate-500">
            (optional: time of day, colors, feeling)
          </span>
        </label>
        <input
          id="studio-mood-input"
          type="text"
          value={moodPrompt}
          onChange={(e) => setMoodPrompt(e.target.value)}
          placeholder="e.g. Golden sunset Tokyo alley, warm counter glow, clean shadows"
          className="w-full rounded-md border border-[#232D3F] bg-[#0B0F17] px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-amber-500 focus:outline-none"
        />
      </div>

      {/* Universal File Attachments */}
      <FileAttachmentBar
        attachments={attachments}
        onChange={setAttachments}
        tutorialTarget="script-attachments"
        helperText="Attach code, screenshots, storyboards, audio, or notes"
      />

      <div className="space-y-2">
        <button
          type="button"
          disabled={isBusy || !script.trim()}
          onClick={() => void runPreflightCheck(true)}
          data-testid="generate-scene-btn"
          className="flex w-full items-center justify-center gap-2 rounded-md bg-amber-500 px-4 py-2.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-400 disabled:opacity-40"
        >
          {checkingLibrary ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Sparkles className="h-4 w-4" />
          )}
          <span>
            {checkingLibrary
              ? 'Checking Library, Guides & Engine...'
              : busyAction === 'generate-code'
                ? 'Generating 3D Set & Animation...'
                : 'Generate Scene'}
          </span>
        </button>

        <button
          type="button"
          disabled={isBusy || !script.trim()}
          onClick={() => void runPreflightCheck(false)}
          data-testid="check-library-btn"
          className="flex w-full items-center justify-center gap-1.5 rounded-md border border-[#232D3F] bg-[#0B0F17] px-3 py-1.5 text-[11px] font-medium text-slate-300 transition-colors hover:border-slate-500 hover:text-white disabled:opacity-40"
        >
          <BookOpen className="h-3.5 w-3.5 text-slate-400" />
          <span>Only check what is missing (no build)</span>
        </button>
        <p className="text-[10.5px] leading-snug text-slate-500">
          Generate Scene first checks that every set, prop and character in
          your script exists. If something is missing it asks you before
          building. Building takes 1 to 3 minutes.
        </p>
      </div>

      {preflightError && (
        <p className="rounded-md border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-[11px] text-rose-200">
          {preflightError}
        </p>
      )}

      {/* Pre-Flight Library / Rules / Engine Audit Card */}
      {preflight && (
        <div
          data-testid="preflight-audit-panel"
          className="space-y-3 rounded-md border border-[#2A3750] bg-[#0F1522] p-3"
        >
          <div className="flex items-start gap-2">
            {preflight.gaps.length === 0 ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            ) : (
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            )}
            <div className="min-w-0 flex-1 space-y-1">
              <div className="text-xs font-semibold text-slate-100">
                {preflight.gaps.length === 0
                  ? 'All Library Rules & Assets Ready'
                  : `Missing ${preflight.gaps.length} Item(s) in Local Library`}
              </div>
              <p className="text-[11px] leading-relaxed text-slate-300">
                {preflight.summary}
              </p>
              <div className="text-[10px] text-slate-400">
                Checked {preflight.checked.guides.length} guides ·{' '}
                {preflight.checked.charactersCount} characters ·{' '}
                {preflight.checked.kits.length} kits ·{' '}
                {preflight.checked.engineModules.length} engine modules
              </div>
            </div>
          </div>

          {preflight.gaps.length > 0 && (
            <div className="space-y-2.5 border-t border-[#1E2736] pt-2.5">
              {preflight.gaps.map((gap) => (
                <div
                  key={gap.id}
                  className="space-y-1.5 rounded border border-[#232D3F] bg-[#0B0F17] p-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-amber-300">
                      {gap.item}
                    </span>
                    <span className="text-[10px] uppercase tracking-wider text-slate-400">
                      {gap.recommendedAction === 'search_online'
                        ? 'Search Online'
                        : 'Ask User'}
                    </span>
                  </div>
                  <p className="text-[11px] leading-snug text-slate-300">
                    {gap.question}
                  </p>
                  <p className="text-[10px] text-slate-400">
                    Fallback: {gap.suggestedFallback}
                  </p>
                  <div className="flex items-center gap-1.5 pt-0.5">
                    <input
                      type="text"
                      value={answers[gap.id] ?? ''}
                      onChange={(e) =>
                        setAnswers((prev) => ({
                          ...prev,
                          [gap.id]: e.target.value,
                        }))
                      }
                      placeholder="Your preference (or leave blank for fallback)..."
                      aria-label={`Answer for ${gap.item}`}
                      className="min-w-0 flex-1 rounded border border-[#232D3F] bg-[#131924] px-2 py-1 text-[11px] text-slate-100 placeholder:text-slate-500 focus:border-amber-500 focus:outline-none"
                    />
                    {gap.searchQuery && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleSearchOnline([gap.searchQuery!])}
                        title="Search the web for this item"
                        className="flex shrink-0 items-center gap-1 rounded border border-sky-500/40 bg-sky-500/10 px-2 py-1 text-[10px] font-medium text-sky-300 hover:bg-sky-500/20 disabled:opacity-40"
                      >
                        <Globe className="h-3 w-3" />
                        <span>Search</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}

              {/* Online Research Action + Results */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => void handleSearchOnline()}
                  data-testid="search-online-gaps-btn"
                  className="flex items-center gap-1.5 rounded-md border border-sky-500/50 bg-sky-500/10 px-2.5 py-1.5 text-[11px] font-medium text-sky-300 transition-colors hover:bg-sky-500/20 disabled:opacity-40"
                >
                  {researching ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Globe className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {researching ? 'Searching Online...' : 'Search Online'}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => void handleProceedWithAnswers()}
                  data-testid="proceed-generate-btn"
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-md bg-amber-500 px-3 py-1.5 text-[11px] font-semibold text-slate-950 transition-colors hover:bg-amber-400 disabled:opacity-40"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Continue &amp; Generate Scene</span>
                </button>
              </div>
            </div>
          )}

          {researchError && (
            <p className="rounded border border-rose-500/40 bg-rose-500/10 px-2.5 py-1.5 text-[11px] text-rose-200">
              {researchError}
            </p>
          )}

          {research && (
            <div
              data-testid="online-research-results"
              className="space-y-1.5 rounded border border-sky-500/30 bg-sky-950/20 p-2.5"
            >
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-sky-300">
                <Globe className="h-3.5 w-3.5" />
                <span>Online Research Attached</span>
              </div>
              <p className="max-h-28 overflow-y-auto whitespace-pre-wrap text-[11px] leading-relaxed text-slate-200">
                {research.findings}
              </p>
              {research.sources.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {research.sources.slice(0, 4).map((src) => (
                    <a
                      key={src.uri}
                      href={src.uri}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded border border-sky-500/30 bg-[#0B0F17] px-1.5 py-0.5 text-[10px] text-sky-300 hover:text-sky-200"
                    >
                      <ExternalLink className="h-2.5 w-2.5" />
                      <span className="max-w-[140px] truncate">{src.title}</span>
                    </a>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Optional Voiceover Upload for Whisper / Gemini Word Sync */}
      <div
        data-tutorial-target="voiceover-upload"
        className="border-t border-[#1E2736] pt-4"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-200">
              <Mic className="h-3.5 w-3.5 text-slate-400" />
              <span>Voiceover Timing</span>
            </div>
            <p className="mt-0.5 truncate text-[11px] text-slate-400">
              {project.meta.voiceFile
                ? `${project.meta.voiceFile} (${project.meta.voiceDuration?.toFixed(1) ?? '—'}s)`
                : 'Optional: upload narration so captions match each word'}
            </p>
          </div>

          <input
            ref={fileRef}
            type="file"
            accept="audio/*,.wav,.mp3,.m4a"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void onUploadVoice(f);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            disabled={isBusy}
            onClick={() => fileRef.current?.click()}
            className="flex shrink-0 items-center gap-1.5 rounded-md border border-[#232D3F] bg-[#0B0F17] px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-slate-500 hover:text-white disabled:opacity-40 whitespace-nowrap"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>{busyAction === 'voice' ? 'Syncing...' : 'Upload Audio'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};


import React, { useState } from 'react';
import { Sparkles, Wand2, Check, Layers, Users } from 'lucide-react';
import type {
  CharacterDef,
  EnvironmentKitDef,
  ProjectDetail,
} from '../types/studio';

interface ScriptPanelProps {
  project: ProjectDetail;
  characters: CharacterDef[];
  kitsCatalog: EnvironmentKitDef[];
  busyAction: string | null;
  onUpdateMeta: (patch: {
    title?: string;
    script?: string;
    cast?: string[];
    kits?: string[];
  }) => Promise<void>;
  onDraftScript: (params: {
    topicOrDraft: string;
    targetSeconds: number;
    instructions: string;
  }) => Promise<{
    hookSummary: string;
    shotNotes: Array<{
      shot: string;
      visual: string;
      camera: string;
      lighting: string;
    }>;
  } | null>;
  onGenerateCode: (extraPrompt: string) => Promise<void>;
}

export const ScriptPanel: React.FC<ScriptPanelProps> = ({
  project,
  characters,
  kitsCatalog,
  busyAction,
  onUpdateMeta,
  onDraftScript,
  onGenerateCode,
}) => {
  const [title, setTitle] = useState(project.meta.title);
  const [script, setScript] = useState(project.meta.script);
  const [cast, setCast] = useState<string[]>(project.meta.cast);
  const [kits, setKits] = useState<string[]>(project.meta.kits);
  const [targetSeconds, setTargetSeconds] = useState(55);
  const [aiNotes, setAiNotes] = useState('');
  const [shotNotes, setShotNotes] = useState<
    Array<{ shot: string; visual: string; camera: string; lighting: string }>
  >([]);
  const [hookSummary, setHookSummary] = useState('');
  const [dirty, setDirty] = useState(false);

  // Sync when switching active project or after AI updates
  React.useEffect(() => {
    setTitle(project.meta.title);
    setScript(project.meta.script);
    setCast(project.meta.cast);
    setKits(project.meta.kits);
    setDirty(false);
  }, [project.id, project.meta.updatedAt, project.meta.script, project.meta.title]);

  const wordCount = script
    .replace(/\[[a-zA-Z0-9_]+\]/g, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  const estSeconds = Math.round(wordCount / 2.8);
  const shotMarkers = [...script.matchAll(/\[([a-zA-Z0-9_]+)\]/g)].map(
    (m) => m[1],
  );

  const toggleCast = (id: string) => {
    const next = cast.includes(id)
      ? cast.filter((c) => c !== id)
      : [...cast, id];
    setCast(next);
    setDirty(true);
  };

  const toggleKit = (id: string) => {
    const next = kits.includes(id)
      ? kits.filter((k) => k !== id)
      : [...kits, id];
    setKits(next.length > 0 ? next : [id]);
    setDirty(true);
  };

  const handleSaveMeta = async () => {
    await onUpdateMeta({ title, script, cast, kits });
    setDirty(false);
  };

  const handleDraft = async () => {
    if (!script.trim() && !aiNotes.trim()) return;
    await onUpdateMeta({ title, script, cast, kits });
    const res = await onDraftScript({
      topicOrDraft: script.trim() || aiNotes.trim(),
      targetSeconds,
      instructions: aiNotes,
    });
    if (res) {
      setHookSummary(res.hookSummary);
      setShotNotes(res.shotNotes);
    }
  };

  const handleBuildAllCode = async () => {
    if (dirty) {
      await onUpdateMeta({ title, script, cast, kits });
      setDirty(false);
    }
    await onGenerateCode(aiNotes);
  };

  const isBusy = Boolean(busyAction);

  return (
    <div className="space-y-6">
      {/* Title & Primary Narration Script */}
      <section className="space-y-3">
        <div className="flex items-end justify-between gap-4">
          <div className="flex-1">
            <label
              htmlFor="project-title-input"
              className="block text-xs font-medium text-slate-400"
            >
              Story Title
            </label>
            <input
              id="project-title-input"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setDirty(true);
              }}
              className="mt-1 w-full rounded-md border border-[#232D3F] bg-[#0B0F17] px-3 py-2 text-sm text-slate-100 focus:border-amber-500 focus:outline-none"
              placeholder="e.g. The Shopping Cart Nobody Would Touch"
            />
          </div>
          <div className="shrink-0 text-right text-xs text-slate-400 tabular-nums">
            <span>{wordCount} words</span>
            <span className="mx-1.5" aria-hidden="true">
              ·
            </span>
            <span>~{estSeconds}s</span>
            <span className="mx-1.5" aria-hidden="true">
              ·
            </span>
            <span>{shotMarkers.length} shots</span>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label
              htmlFor="script-editor"
              className="text-xs font-medium text-slate-400"
            >
              Narration Script (use <code className="font-mono text-amber-300">[shotname]</code> markers before visual beats)
            </label>
            {dirty && (
              <button
                type="button"
                onClick={handleSaveMeta}
                disabled={isBusy}
                className="text-xs font-medium text-amber-400 hover:text-amber-300"
              >
                Save Script Changes
              </button>
            )}
          </div>
          <textarea
            id="script-editor"
            rows={7}
            value={script}
            onChange={(e) => {
              setScript(e.target.value);
              setDirty(true);
            }}
            placeholder="[hook] Paste your story script or type a topic idea to let the AI draft it using 02_STORY_FORMULA..."
            className="mt-1.5 w-full rounded-md border border-[#232D3F] bg-[#0B0F17] p-3 font-mono text-[13px] leading-relaxed text-slate-100 focus:border-amber-500 focus:outline-none"
          />
        </div>

        {/* AI Direction + Action Row */}
        <div className="flex flex-col gap-2.5 border-t border-[#1E2736] pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              aria-label="Director instructions for AI"
              value={aiNotes}
              onChange={(e) => setAiNotes(e.target.value)}
              placeholder="Optional direction (e.g. golden-hour twist, punchy 50s hook, push-in on reveal)..."
              className="min-w-[220px] flex-1 rounded-md border border-[#232D3F] bg-[#0B0F17] px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-amber-500 focus:outline-none"
            />
            <label className="flex items-center gap-1.5 text-xs text-slate-400">
              <span>Target</span>
              <select
                aria-label="Target video duration in seconds"
                value={targetSeconds}
                onChange={(e) => setTargetSeconds(Number(e.target.value))}
                className="rounded-md border border-[#232D3F] bg-[#0B0F17] px-2 py-1.5 font-mono text-xs text-slate-200 tabular-nums"
              >
                <option value={30}>30s</option>
                <option value={45}>45s</option>
                <option value={55}>55s</option>
                <option value={65}>65s</option>
              </select>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isBusy || (!script.trim() && !aiNotes.trim())}
              onClick={handleDraft}
              className="flex items-center gap-1.5 rounded-md border border-[#232D3F] bg-[#131924] px-3.5 py-2 text-xs font-medium text-slate-100 transition-colors hover:border-slate-500 hover:bg-[#1A2232] disabled:opacity-50 whitespace-nowrap"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-400" />
              <span>
                {busyAction === 'script'
                  ? 'Drafting Script...'
                  : 'Draft / Refine Script'}
              </span>
            </button>

            <button
              type="button"
              disabled={isBusy || !script.trim()}
              onClick={handleBuildAllCode}
              className="flex items-center gap-1.5 rounded-md bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-400 disabled:opacity-50 whitespace-nowrap"
            >
              <Wand2 className="h-3.5 w-3.5" />
              <span>
                {busyAction === 'generate-code'
                  ? 'Writing Three.js & Remotion Code...'
                  : 'Generate 3D & Camera Code'}
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* AI Shot Plan Preview (when generated) */}
      {shotNotes.length > 0 && (
        <section className="space-y-2 border-t border-[#1E2736] pt-4">
          <div className="flex items-baseline justify-between">
            <h3 className="text-xs font-semibold text-slate-200">
              AI Director Shot Breakdown
            </h3>
            {hookSummary && (
              <span className="text-xs text-amber-300">{hookSummary}</span>
            )}
          </div>
          <div className="divide-y divide-[#1E2736] rounded-md border border-[#232D3F] bg-[#0B0F17]">
            {shotNotes.map((n, i) => (
              <div
                key={`${n.shot}-${i}`}
                className="grid grid-cols-[96px_1fr] gap-3 px-3 py-2 text-xs"
              >
                <span className="font-mono font-medium text-amber-400">
                  [{n.shot}]
                </span>
                <div className="space-y-0.5 text-slate-300">
                  <p>{n.visual}</p>
                  <p className="text-[11px] text-slate-400">
                    Camera: {n.camera} · Light: {n.lighting}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Environment Kits Selector */}
      <section className="space-y-2.5 border-t border-[#1E2736] pt-4">
        <div className="flex items-center justify-between">
          <h3 className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
            <Layers className="h-3.5 w-3.5 text-slate-400" />
            <span>Reusable 3D Environment Kits</span>
          </h3>
          <span className="text-xs text-slate-400 tabular-nums">
            {kits.length} selected
          </span>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {kitsCatalog.map((kit) => {
            const active = kits.includes(kit.id);
            return (
              <button
                key={kit.id}
                type="button"
                onClick={() => toggleKit(kit.id)}
                className={`flex flex-col items-start rounded-md border p-3 text-left transition-colors ${
                  active
                    ? 'border-amber-500/70 bg-amber-500/10'
                    : 'border-[#232D3F] bg-[#0B0F17] hover:border-slate-600'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-100">
                    {kit.name}
                  </span>
                  {active && <Check className="h-3.5 w-3.5 text-amber-400" />}
                </div>
                <p className="mt-1 text-[11px] leading-snug text-slate-400">
                  {kit.summary}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Cast Library: two character families */}
      <section className="space-y-2.5 border-t border-[#1E2736] pt-4">
        <div className="flex items-center justify-between">
          <h3 className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
            <Users className="h-3.5 w-3.5 text-slate-400" />
            <span>Cast Library ({characters.length} Ready Characters)</span>
          </h3>
          <span className="text-xs text-slate-400 tabular-nums">
            {cast.length} cast
          </span>
        </div>
        {(['stick', 'hose'] as const).map((family) => (
        <div key={family} className="space-y-1.5">
        <div className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
          {family === 'stick' ? 'Stick family (ball heads, stick limbs)' : 'Hose family (rubber-hose cartoon)'}
        </div>
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
          {characters.filter((ch) => (ch.family ?? 'stick') === family).map((ch) => {
            const active = cast.includes(ch.id);
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => toggleCast(ch.id)}
                title={ch.costume}
                className={`flex items-center justify-between rounded-md border px-2.5 py-2 text-left transition-colors ${
                  active
                    ? 'border-amber-500/70 bg-amber-500/10 text-slate-100'
                    : 'border-[#232D3F] bg-[#0B0F17] text-slate-300 hover:border-slate-600'
                }`}
              >
                <div className="min-w-0">
                  <div className="truncate font-mono text-xs font-medium">
                    {ch.id}
                  </div>
                  <div className="truncate text-[11px] text-slate-400">
                    {ch.role}
                  </div>
                </div>
                {active && (
                  <Check className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                )}
              </button>
            );
          })}
        </div>
        </div>
        ))}
      </section>
    </div>
  );
};

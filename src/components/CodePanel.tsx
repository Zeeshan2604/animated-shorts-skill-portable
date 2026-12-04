import React, { useEffect, useState } from 'react';
import {
  Camera,
  History,
  Save,
  Sun,
  Wrench,
  Sparkles,
} from 'lucide-react';
import {
  STUDIO_FILE_KEYS,
  type ProjectDetail,
  type StudioFileKey,
} from '../types/studio';

interface CodePanelProps {
  project: ProjectDetail;
  busyAction: string | null;
  onSaveFile: (
    filename: StudioFileKey,
    content: string,
    createSnapshot?: boolean,
  ) => Promise<void>;
  onRunAgent: (
    role: 'builder' | 'director' | 'lighting' | 'gate_fixer',
    instruction: string,
  ) => Promise<void>;
}

const FILE_DESCRIPTIONS: Record<StudioFileKey, string> = {
  'timeline.ts': 'Word timings, 1-3 word captions, and shot start frames',
  'stage.ts': 'Character positions, poses, expressions, cars, and props per shot',
  'takes.ts': 'Continuous camera takes, push-ins, and ricks-blur DOF values',
  'set.tsx': 'Active 3D environment kits (downtown, grocery, suburb, camp) and audio',
  'look.ts': 'Time-of-day lighting arc (day / golden / workshop) and mood',
  'solids.ts': 'Collision boxes for hard gates and documented gate waivers',
};

export const CodePanel: React.FC<CodePanelProps> = ({
  project,
  busyAction,
  onSaveFile,
  onRunAgent,
}) => {
  const [activeFile, setActiveFile] = useState<StudioFileKey>('stage.ts');
  const [draft, setDraft] = useState(project.files['stage.ts'] ?? '');
  const [agentPrompt, setAgentPrompt] = useState('');
  const [agentRole, setAgentRole] = useState<
    'director' | 'lighting' | 'builder' | 'gate_fixer'
  >('director');

  const savedContent = project.files[activeFile] ?? '';
  const isDirty = draft !== savedContent;

  useEffect(() => {
    setDraft(project.files[activeFile] ?? '');
  }, [project.id, activeFile, project.files]);

  const handleSave = async (snapshot = false) => {
    await onSaveFile(activeFile, draft, snapshot);
  };

  const handleAgentRun = async () => {
    if (!agentPrompt.trim()) return;
    await onRunAgent(agentRole, agentPrompt.trim());
    setAgentPrompt('');
  };

  const isBusy = Boolean(busyAction);

  return (
    <div className="flex h-full flex-col gap-4">
      {/* File Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2736] pb-2">
        <div className="flex flex-wrap items-center gap-1" role="tablist">
          {STUDIO_FILE_KEYS.map((key) => {
            const active = key === activeFile;
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveFile(key)}
                className={`rounded-md px-2.5 py-1.5 font-mono text-xs transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-amber-500/15 font-medium text-amber-300'
                    : 'text-slate-400 hover:bg-[#131924] hover:text-slate-200'
                }`}
              >
                {key}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={!isDirty || isBusy}
            onClick={() => void handleSave(false)}
            className="flex items-center gap-1.5 rounded-md bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-400 disabled:opacity-40 whitespace-nowrap"
          >
            <Save className="h-3.5 w-3.5" />
            <span>{busyAction === 'save-file' ? 'Saving...' : 'Save File'}</span>
          </button>
          <button
            type="button"
            disabled={isBusy}
            onClick={() => void handleSave(true)}
            title="Save file and archive a new version snapshot"
            className="flex items-center gap-1.5 rounded-md border border-[#232D3F] bg-[#0B0F17] px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:border-slate-500 hover:text-white disabled:opacity-40 whitespace-nowrap"
          >
            <History className="h-3.5 w-3.5" />
            <span>Archive v{project.versions.length + 1}</span>
          </button>
        </div>
      </div>

      {/* File Context Strip */}
      <div className="flex items-center justify-between text-xs text-slate-400">
        <span>{FILE_DESCRIPTIONS[activeFile]}</span>
        <span className="font-mono tabular-nums">
          {draft.split('\n').length} lines {isDirty ? '· Unsaved' : '· Synced'}
        </span>
      </div>

      {/* Source Editor */}
      <textarea
        aria-label={`Code editor for ${activeFile}`}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        spellCheck={false}
        className="min-h-[290px] flex-1 resize-none rounded-md border border-[#232D3F] bg-[#070A10] p-3.5 font-mono text-xs leading-6 text-slate-100 focus:border-amber-500 focus:outline-none"
      />

      {/* Specialized AI Agent Team Bar (05_AGENT_TEAM.md) */}
      <section className="space-y-2.5 rounded-md border border-[#232D3F] bg-[#0B0F17] p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-slate-200">
            AI Agent Team (AnimatedShortsKit Instructions)
          </span>
          <div className="flex flex-wrap items-center gap-1">
            {(
              [
                ['director', 'Camera & Blur', Camera],
                ['lighting', 'Lighting', Sun],
                ['builder', 'Stage & Set', Sparkles],
                ['gate_fixer', 'Gate Fixer', Wrench],
              ] as const
            ).map(([roleId, label, Icon]) => (
              <button
                key={roleId}
                type="button"
                onClick={() => setAgentRole(roleId)}
                className={`flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                  agentRole === roleId
                    ? 'bg-amber-500/20 text-amber-300'
                    : 'bg-[#131924] text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="h-3 w-3" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <input
            type="text"
            aria-label="Instruction for selected AI agent"
            value={agentPrompt}
            onChange={(e) => setAgentPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void handleAgentRun();
              }
            }}
            placeholder={
              agentRole === 'director'
                ? 'e.g. Add a slow arc push-in on goldman with 13px CU blur...'
                : agentRole === 'lighting'
                  ? 'e.g. Shift to golden hour at the twist and warm workshop lamp...'
                  : agentRole === 'gate_fixer'
                    ? 'e.g. Fix any CROP or LOGIC collision errors cleanly...'
                    : 'e.g. Add shopper and kid reacting near the grocery entrance...'
            }
            className="flex-1 rounded-md border border-[#232D3F] bg-[#131924] px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-amber-500 focus:outline-none"
          />
          <button
            type="button"
            disabled={isBusy || !agentPrompt.trim()}
            onClick={() => void handleAgentRun()}
            className="rounded-md bg-amber-500 px-3.5 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-400 disabled:opacity-40 whitespace-nowrap"
          >
            {busyAction === 'agent' ? 'Running Agent...' : 'Apply with AI'}
          </button>
        </div>
      </section>
    </div>
  );
};

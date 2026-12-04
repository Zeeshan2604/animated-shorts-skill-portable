import React, { useEffect, useRef, useState } from 'react';
import { Mic, Sparkles, Upload } from 'lucide-react';
import type { AttachedFileRef, ProjectDetail } from '../types/studio';
import { FileAttachmentBar } from './FileAttachmentBar';

interface ScriptGeneratePanelProps {
  project: ProjectDetail;
  busyAction: string | null;
  onSaveScript: (script: string) => Promise<void>;
  onGenerateScene: (
    script: string,
    moodPrompt: string,
    attachments: AttachedFileRef[],
  ) => Promise<void>;
  onUploadVoice: (file: File) => Promise<void>;
}

export const ScriptGeneratePanel: React.FC<ScriptGeneratePanelProps> = ({
  project,
  busyAction,
  onSaveScript,
  onGenerateScene,
  onUploadVoice,
}) => {
  const [script, setScript] = useState(project.meta.script);
  const [moodPrompt, setMoodPrompt] = useState('');
  const [attachments, setAttachments] = useState<AttachedFileRef[]>([]);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setScript(project.meta.script);
  }, [project.id, project.meta.script]);

  const wordCount = script
    .replace(/\[[^\]]+\]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  const estSec = Math.max(1, Math.round(wordCount / 2.8));
  const isBusy = Boolean(busyAction);

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <h2 className="text-sm font-semibold text-slate-100">
          1. Script to 3D Scene
        </h2>
        <p className="text-xs leading-relaxed text-slate-400">
          Write your story with <code className="text-slate-300">[shot]</code>{' '}
          beat markers. Generate builds the PBR 3D set, 2D cut-out characters,
          camera takes, and timeline.
        </p>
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
          onChange={(e) => setScript(e.target.value)}
          onBlur={() => {
            if (script !== project.meta.script) {
              void onSaveScript(script);
            }
          }}
          rows={9}
          placeholder="[alley_intro] In Japan, gambling is illegal — unless you find this tiny unmarked window..."
          className="w-full resize-y rounded-md border border-[#232D3F] bg-[#0B0F17] px-3 py-2.5 text-xs leading-relaxed text-slate-100 placeholder:text-slate-500 focus:border-amber-500 focus:outline-none"
        />
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="studio-mood-input"
          className="block text-xs font-medium text-slate-200"
        >
          Mood &amp; Look Prompt{' '}
          <span className="font-normal text-slate-500">(optional)</span>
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

      <button
        type="button"
        disabled={isBusy || !script.trim()}
        onClick={() => void onGenerateScene(script, moodPrompt, attachments)}
        data-testid="generate-scene-btn"
        className="flex w-full items-center justify-center gap-2 rounded-md bg-amber-500 px-4 py-2.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-400 disabled:opacity-40"
      >
        <Sparkles className="h-4 w-4" />
        <span>
          {busyAction === 'generate-code'
            ? 'Generating 3D Set & Animation...'
            : 'Generate Scene'}
        </span>
      </button>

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
                : 'Upload .wav or .mp3 for word-level Whisper sync'}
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

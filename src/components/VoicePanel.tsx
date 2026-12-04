import React, { useRef, useState } from 'react';
import { Mic, Upload, Wand2, Volume2 } from 'lucide-react';
import type { ParsedTimeline, ProjectDetail, ToolchainInfo } from '../types/studio';

interface VoicePanelProps {
  project: ProjectDetail;
  timeline: ParsedTimeline;
  toolchain: ToolchainInfo | null;
  busyAction: string | null;
  onUploadVoice: (file: File) => Promise<void>;
  onEstimateTimeline: (wps: number) => Promise<void>;
  onSeekFrame: (frame: number) => void;
}

export const VoicePanel: React.FC<VoicePanelProps> = ({
  project,
  timeline,
  toolchain,
  busyAction,
  onUploadVoice,
  onEstimateTimeline,
  onSeekFrame,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [wps, setWps] = useState(2.8);

  const handleFiles = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    await onUploadVoice(file);
  };

  const voiceUrl = project.meta.voiceFile
    ? `/api/audio/${project.meta.voiceFile}`
    : null;
  const isBusy = Boolean(busyAction);

  return (
    <div className="space-y-6">
      {/* Voiceover Upload Dropzone */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between gap-4">
          <h3 className="text-sm font-semibold text-slate-100">
            Voiceover &amp; Word Timing Pipeline
          </h3>
          <span className="text-xs text-slate-400">
            {toolchain?.whisper
              ? 'Local Whisper CLI ready'
              : 'FFmpeg + Gemini Transcribe + timeline.py'}
          </span>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            void handleFiles(e.dataTransfer.files);
          }}
          className={`flex flex-col items-center justify-center rounded-lg border border-dashed p-6 text-center transition-colors ${
            dragOver
              ? 'border-amber-400 bg-amber-500/10'
              : 'border-[#2D3B52] bg-[#0B0F17]'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*,.wav,.mp3,.m4a,.ogg,.webm"
            className="hidden"
            onChange={(e) => void handleFiles(e.target.files)}
          />
          <Mic className="h-6 w-6 text-amber-400" />
          <p className="mt-2 text-sm font-medium text-slate-100">
            Upload your recorded voiceover (.wav, .mp3, .m4a)
          </p>
          <p className="mt-1 max-w-md text-xs text-slate-400">
            Normalizes to -16 LUFS via FFmpeg, transcribes exact word timestamps,
            and executes <code className="font-mono text-slate-300">timeline.py</code> to
            lock <code className="font-mono text-slate-300">timeline.ts</code> and captions.
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              disabled={isBusy}
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-1.5 rounded-md bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-400 disabled:opacity-50 whitespace-nowrap"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>
                {busyAction === 'voice'
                  ? 'Normalizing & Transcribing...'
                  : 'Upload Voiceover Audio'}
              </span>
            </button>
          </div>
        </div>

        {/* Active Voice Audio Player */}
        {voiceUrl ? (
          <div className="flex flex-col gap-2 rounded-md border border-[#232D3F] bg-[#0B0F17] p-3">
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span className="flex items-center gap-1.5 font-medium">
                <Volume2 className="h-3.5 w-3.5 text-amber-400" />
                <span>Normalized Voice Track ({project.meta.voiceFile})</span>
              </span>
              <span className="font-mono text-slate-400 tabular-nums">
                {project.meta.voiceDuration?.toFixed(2) ?? timeline.voiceEnd.toFixed(2)}s ·{' '}
                {project.meta.voiceEngine ?? 'whisper'}
              </span>
            </div>
            <audio controls src={voiceUrl} className="h-9 w-full" />
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#232D3F] bg-[#0B0F17] px-3.5 py-2.5 text-xs">
            <span className="text-slate-400">
              No voiceover uploaded yet. You can also estimate word timings from
              your script to preview shots immediately.
            </span>
            <div className="flex items-center gap-2">
              <label className="flex items-center gap-1.5 text-slate-400">
                <span>Pace</span>
                <select
                  aria-label="Estimated words per second"
                  value={wps}
                  onChange={(e) => setWps(Number(e.target.value))}
                  className="rounded border border-[#232D3F] bg-[#131924] px-2 py-1 font-mono text-xs text-slate-200 tabular-nums"
                >
                  <option value={2.6}>2.6 w/s (Calm)</option>
                  <option value={2.8}>2.8 w/s (Standard)</option>
                  <option value={3.4}>3.4 w/s (Fast)</option>
                </select>
              </label>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => void onEstimateTimeline(wps)}
                className="flex items-center gap-1.5 rounded-md border border-[#232D3F] bg-[#131924] px-3 py-1.5 font-medium text-slate-100 hover:border-slate-500 disabled:opacity-50 whitespace-nowrap"
              >
                <Wand2 className="h-3.5 w-3.5 text-amber-400" />
                <span>
                  {busyAction === 'estimate'
                    ? 'Estimating...'
                    : 'Estimate from Script'}
                </span>
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Caption Groups (1-3 words, clickable to jump playhead) */}
      <section className="space-y-2 border-t border-[#1E2736] pt-4">
        <div className="flex items-baseline justify-between">
          <h3 className="text-xs font-semibold text-slate-200">
            Caption Groups (Click any beat to scrub 3D stage)
          </h3>
          <span className="font-mono text-xs text-slate-400 tabular-nums">
            {timeline.caps.length} groups · {timeline.words.length} words ·{' '}
            {timeline.totalFrames} frames
          </span>
        </div>

        {timeline.caps.length === 0 ? (
          <p className="rounded-md border border-[#232D3F] bg-[#0B0F17] p-4 text-xs text-slate-400">
            No caption groups in timeline.ts yet. Upload a voiceover or click
            Estimate from Script above.
          </p>
        ) : (
          <div className="max-h-56 divide-y divide-[#1E2736] overflow-y-auto rounded-md border border-[#232D3F] bg-[#0B0F17]">
            {timeline.caps.map(([a, b], idx) => {
              const slice = timeline.words.slice(a, b + 1);
              if (slice.length === 0) return null;
              const startSec = slice[0][1];
              const endSec = slice[slice.length - 1][2];
              const label = slice.map((w) => w[0]).join(' ');
              const startFrame = Math.round(startSec * timeline.fps);
              return (
                <button
                  key={`${a}-${b}-${idx}`}
                  type="button"
                  onClick={() => onSeekFrame(startFrame)}
                  className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-xs transition-colors hover:bg-[#131924]"
                >
                  <span className="font-medium text-slate-100">{label}</span>
                  <span className="shrink-0 font-mono text-[11px] text-slate-400 tabular-nums">
                    {startSec.toFixed(2)}s – {endSec.toFixed(2)}s (f{startFrame})
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};

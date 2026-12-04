import React from 'react';
import { Camera, Download, Film, Package } from 'lucide-react';
import type {
  ProjectDetail,
  RenderJob,
  ToolchainInfo,
} from '../types/studio';

interface RenderVideoPanelProps {
  project: ProjectDetail;
  toolchain: ToolchainInfo | null;
  activeJob: RenderJob | null;
  currentFrame: number;
  hasUnsavedEdits: boolean;
  busyAction: string | null;
  onStartRender: (composition: 'Video' | 'Preview' | 'Still') => Promise<void>;
  onInstallStudioEngine: () => Promise<void>;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const RenderVideoPanel: React.FC<RenderVideoPanelProps> = ({
  project,
  toolchain,
  activeJob,
  currentFrame,
  hasUnsavedEdits,
  busyAction,
  onStartRender,
  onInstallStudioEngine,
}) => {
  const isBusy =
    Boolean(busyAction) ||
    activeJob?.status === 'queued' ||
    activeJob?.status === 'running';

  return (
    <div className="space-y-5">
      <div className="space-y-1">
        <h2 className="text-sm font-semibold text-slate-100">
          5. Render Animation
        </h2>
        <p className="text-xs leading-relaxed text-slate-400">
          Export full 9:16 HD video (1080×1920, 30 fps) with your saved set
          layout, PBR lighting, and 2D cut-out characters.
        </p>
      </div>

      {hasUnsavedEdits && (
        <p className="rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
          Your unsaved set layout edits will be automatically saved before
          rendering.
        </p>
      )}

      {toolchain && !toolchain.remotionReady && (
        <button
          type="button"
          disabled={isBusy}
          onClick={() => void onInstallStudioEngine()}
          className="flex w-full items-center justify-center gap-2 rounded-md border border-amber-500/50 bg-amber-500/10 px-3 py-2 text-xs font-medium text-amber-300 hover:bg-amber-500/20 disabled:opacity-40"
        >
          <Package className="h-4 w-4" />
          <span>
            {busyAction === 'install-studio'
              ? 'Installing Remotion Engine...'
              : 'Install Render Engine (One-Time)'}
          </span>
        </button>
      )}

      {/* Primary Render CTA */}
      <div className="space-y-2">
        <button
          type="button"
          disabled={isBusy}
          onClick={() => void onStartRender('Video')}
          data-testid="render-916-video-btn"
          className="flex w-full items-center justify-center gap-2 rounded-md bg-amber-500 px-4 py-2.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-400 disabled:opacity-40"
        >
          <Film className="h-4 w-4" />
          <span>Render 9:16 Video (1080×1920)</span>
        </button>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={isBusy}
            onClick={() => void onStartRender('Preview')}
            className="flex items-center justify-center gap-1.5 rounded-md border border-[#232D3F] bg-[#0B0F17] px-3 py-2 text-xs font-medium text-slate-200 hover:border-slate-500 disabled:opacity-40"
          >
            <Film className="h-3.5 w-3.5 text-slate-400" />
            <span>Fast 540p</span>
          </button>
          <button
            type="button"
            disabled={isBusy}
            onClick={() => void onStartRender('Still')}
            className="flex items-center justify-center gap-1.5 rounded-md border border-[#232D3F] bg-[#0B0F17] px-3 py-2 text-xs font-medium text-slate-200 hover:border-slate-500 disabled:opacity-40"
          >
            <Camera className="h-3.5 w-3.5 text-slate-400" />
            <span>Still (f{currentFrame})</span>
          </button>
        </div>
      </div>

      {/* Live Progress */}
      {activeJob && (
        <div className="space-y-2 rounded-md border border-[#232D3F] bg-[#0B0F17] p-3">
          <div className="flex items-center justify-between text-xs tabular-nums">
            <span className="font-medium text-slate-100">
              {activeJob.composition} ·{' '}
              <span
                className={
                  activeJob.status === 'completed'
                    ? 'text-emerald-400'
                    : activeJob.status === 'failed'
                      ? 'text-rose-400'
                      : 'text-amber-300'
                }
              >
                {activeJob.status}
              </span>
            </span>
            <span className="font-mono text-slate-300">
              {activeJob.progress}%
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#1E2736]">
            <div
              className={`h-full transition-all duration-200 ${
                activeJob.status === 'failed'
                  ? 'bg-rose-500'
                  : activeJob.status === 'completed'
                    ? 'bg-emerald-500'
                    : 'bg-amber-500'
              }`}
              style={{ width: `${activeJob.progress}%` }}
            />
          </div>
          {activeJob.error && (
            <p className="text-xs text-rose-400">{activeJob.error}</p>
          )}
        </div>
      )}

      {/* Exports List */}
      <div className="space-y-2.5 border-t border-[#1E2736] pt-4">
        <div className="flex items-baseline justify-between text-xs">
          <span className="font-medium text-slate-200">
            Exported Videos ({project.outputs.length})
          </span>
          <span className="text-[11px] text-slate-500">1080×1920 · 30fps</span>
        </div>

        {project.outputs.length === 0 ? (
          <p className="rounded-md border border-[#232D3F] bg-[#0B0F17] p-3.5 text-xs text-slate-400">
            No exports yet. Click <strong>Render 9:16 Video</strong> above to
            export your animation.
          </p>
        ) : (
          <div className="space-y-3">
            {project.outputs.map((out) => (
              <div
                key={out.id}
                className="space-y-2 rounded-md border border-[#232D3F] bg-[#0B0F17] p-3"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="truncate font-mono text-slate-100">
                    {out.filename}
                  </span>
                  <a
                    href={out.url}
                    download={out.filename}
                    className="flex shrink-0 items-center gap-1 font-medium text-amber-400 hover:text-amber-300"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Download</span>
                  </a>
                </div>
                <div className="text-[11px] text-slate-400 tabular-nums">
                  {out.width}×{out.height} · {formatBytes(out.sizeBytes)}
                </div>
                {out.filename.endsWith('.mp4') ? (
                  <video
                    controls
                    src={out.url}
                    className="max-h-56 w-full rounded bg-black"
                  />
                ) : (
                  <img
                    src={out.url}
                    alt={out.filename}
                    referrerPolicy="no-referrer"
                    className="max-h-56 w-auto rounded border border-[#232D3F]"
                  />
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

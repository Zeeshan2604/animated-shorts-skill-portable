import React from 'react';
import {
  Camera,
  Download,
  Film,
  Grid2x2,
  History,
  Package,
  RotateCcw,
} from 'lucide-react';
import type {
  LightTier,
  ProjectDetail,
  RenderJob,
  ToolchainInfo,
} from '../types/studio';

interface RenderPanelProps {
  project: ProjectDetail;
  toolchain: ToolchainInfo | null;
  activeJob: RenderJob | null;
  currentFrame: number;
  lightTier: LightTier;
  busyAction: string | null;
  onChangeLightTier: (tier: LightTier) => void;
  onStartRender: (
    composition: 'Video' | 'Preview' | 'Still' | 'ContactSheet',
  ) => Promise<void>;
  onInstallStudioEngine: () => Promise<void>;
  onRestoreVersion: (versionId: string) => Promise<void>;
  onCreateCheckpoint: () => Promise<void>;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const RenderPanel: React.FC<RenderPanelProps> = ({
  project,
  toolchain,
  activeJob,
  currentFrame,
  lightTier,
  busyAction,
  onChangeLightTier,
  onStartRender,
  onInstallStudioEngine,
  onRestoreVersion,
  onCreateCheckpoint,
}) => {
  const isBusy =
    Boolean(busyAction) ||
    activeJob?.status === 'queued' ||
    activeJob?.status === 'running';
  const hardFails = project.lastGateReport?.hardCount ?? 0;

  return (
    <div className="space-y-6">
      {/* Toolchain Readiness Bar */}
      <section className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-slate-100">
            Full HD Render Pipeline (Remotion + Three.js + FFmpeg)
          </h3>
          {toolchain && !toolchain.remotionReady && (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => void onInstallStudioEngine()}
              className="flex items-center gap-1.5 rounded-md border border-amber-500/60 bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-300 hover:bg-amber-500/20 disabled:opacity-50 whitespace-nowrap"
            >
              <Package className="h-3.5 w-3.5" />
              <span>
                {busyAction === 'install-studio'
                  ? 'Installing Remotion Engine...'
                  : 'Install Studio Remotion Engine'}
              </span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 tabular-nums">
          <span>Node {toolchain?.node ?? '—'}</span>
          <span aria-hidden="true">·</span>
          <span>{toolchain?.python3 ?? 'Python 3'}</span>
          <span aria-hidden="true">·</span>
          <span>FFmpeg: {toolchain?.ffmpeg ? 'Ready' : 'Missing'}</span>
          <span aria-hidden="true">·</span>
          <span>
            Remotion Engine: {toolchain?.remotionReady ? 'Installed' : 'Pending one-time install'}
          </span>
        </div>
      </section>

      {/* Light Tier + Render Actions */}
      <section className="space-y-3 rounded-md border border-[#232D3F] bg-[#0B0F17] p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-slate-100">
              Lighting Tier (08_PREMIUM_LIGHT)
            </div>
            <div className="mt-0.5 text-[11px] text-slate-400">
              Full adds citywide shadows, sun-following face shading, and brush
              ink weight.
            </div>
          </div>
          <div className="flex items-center rounded-md border border-[#232D3F] bg-[#131924] p-0.5">
            <button
              type="button"
              onClick={() => onChangeLightTier('lite')}
              className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                lightTier === 'lite'
                  ? 'bg-[#232D3F] text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Lite Premium
            </button>
            <button
              type="button"
              onClick={() => onChangeLightTier('full')}
              className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                lightTier === 'full'
                  ? 'bg-amber-500 text-slate-950 font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Full Premium
            </button>
          </div>
        </div>

        {hardFails > 0 && (
          <p className="rounded border border-rose-500/40 bg-rose-950/30 px-3 py-2 text-xs text-rose-300">
            Full HD video export is blocked while {hardFails} unwaived hard gate
            failure(s) remain. Resolve or waive them in the Gates tab first.
          </p>
        )}

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <button
            type="button"
            disabled={isBusy || hardFails > 0}
            onClick={() => void onStartRender('Video')}
            className="flex items-center justify-center gap-2 rounded-md bg-amber-500 px-4 py-2.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-400 disabled:opacity-40 whitespace-nowrap"
          >
            <Film className="h-4 w-4" />
            <span>Render Full HD (1080×1920 MP4)</span>
          </button>

          <button
            type="button"
            disabled={isBusy}
            onClick={() => void onStartRender('Preview')}
            className="flex items-center justify-center gap-2 rounded-md border border-[#232D3F] bg-[#131924] px-4 py-2.5 text-xs font-medium text-slate-100 transition-colors hover:border-slate-500 disabled:opacity-40 whitespace-nowrap"
          >
            <Film className="h-4 w-4 text-slate-400" />
            <span>Render Quick Preview (540×960)</span>
          </button>

          <button
            type="button"
            disabled={isBusy}
            onClick={() => void onStartRender('Still')}
            className="flex items-center justify-center gap-2 rounded-md border border-[#232D3F] bg-[#131924] px-3.5 py-2 text-xs font-medium text-slate-200 hover:border-slate-500 disabled:opacity-40 whitespace-nowrap"
          >
            <Camera className="h-3.5 w-3.5 text-slate-400" />
            <span>Capture 1080p Still (Frame {currentFrame})</span>
          </button>

          <button
            type="button"
            disabled={isBusy}
            onClick={() => void onStartRender('ContactSheet')}
            className="flex items-center justify-center gap-2 rounded-md border border-[#232D3F] bg-[#131924] px-3.5 py-2 text-xs font-medium text-slate-200 hover:border-slate-500 disabled:opacity-40 whitespace-nowrap"
          >
            <Grid2x2 className="h-3.5 w-3.5 text-slate-400" />
            <span>Build 8-Frame Contact Sheet</span>
          </button>
        </div>

        {/* Portable PC Local Render Script Export */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1E2736] pt-3 text-xs">
          <span className="text-slate-400">
            Need ultra-fast local GPU rendering on your own PC?
          </span>
          <div className="flex items-center gap-3">
            <a
              href={`/api/projects/${encodeURIComponent(project.id)}/portable-script?platform=win&lightTier=${lightTier}`}
              className="flex items-center gap-1 font-medium text-amber-400 hover:text-amber-300 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Windows .bat</span>
            </a>
            <a
              href={`/api/projects/${encodeURIComponent(project.id)}/portable-script?platform=mac&lightTier=${lightTier}`}
              className="flex items-center gap-1 font-medium text-amber-400 hover:text-amber-300 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              <span>macOS .command</span>
            </a>
          </div>
        </div>
      </section>

      {/* Active Render Job Live Progress */}
      {activeJob && (
        <section className="space-y-2 rounded-md border border-[#232D3F] bg-[#0B0F17] p-3.5">
          <div className="flex items-center justify-between text-xs tabular-nums">
            <span className="font-semibold text-slate-100">
              {activeJob.composition} ({activeJob.lightTier}) —{' '}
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
          <pre className="max-h-32 overflow-y-auto rounded bg-[#070A10] p-2.5 font-mono text-[11px] leading-relaxed text-slate-400">
            {activeJob.logs.slice(-16).join('\n') || 'Waiting for worker...'}
          </pre>
        </section>
      )}

      {/* Rendered Outputs Gallery */}
      <section className="space-y-2.5 border-t border-[#1E2736] pt-4">
        <div className="flex items-baseline justify-between">
          <h3 className="text-xs font-semibold text-slate-200">
            Rendered Outputs ({project.outputs.length})
          </h3>
          <span className="text-[11px] text-slate-400">
            Stored in studio/out/{project.id}/
          </span>
        </div>

        {project.outputs.length === 0 ? (
          <p className="rounded-md border border-[#232D3F] bg-[#0B0F17] p-4 text-xs text-slate-400">
            No videos or stills rendered yet. Start a Full HD render, quick
            preview, or 1080p still above.
          </p>
        ) : (
          <div className="space-y-3">
            {project.outputs.map((out) => (
              <div
                key={out.id}
                className="space-y-2 rounded-md border border-[#232D3F] bg-[#0B0F17] p-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="font-mono font-medium text-slate-100">
                    {out.filename}
                  </div>
                  <div className="flex items-center gap-3 text-slate-400 tabular-nums">
                    <span>
                      {out.width}×{out.height} · {out.lightTier} ·{' '}
                      {formatBytes(out.sizeBytes)}
                    </span>
                    <a
                      href={out.url}
                      download={out.filename}
                      className="flex items-center gap-1 font-medium text-amber-400 hover:text-amber-300"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Download</span>
                    </a>
                  </div>
                </div>
                {out.filename.endsWith('.mp4') ? (
                  <video
                    controls
                    src={out.url}
                    className="max-h-72 w-full rounded bg-black"
                  />
                ) : (
                  <img
                    src={out.url}
                    alt={out.filename}
                    referrerPolicy="no-referrer"
                    className="max-h-72 w-auto rounded border border-[#232D3F]"
                  />
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Immutable Version Archive (01_WORKFLOW.md: never delete a version) */}
      <section className="space-y-2.5 border-t border-[#1E2736] pt-4">
        <div className="flex items-center justify-between">
          <h3 className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
            <History className="h-3.5 w-3.5 text-slate-400" />
            <span>Version Archive ({project.versions.length})</span>
          </h3>
          <button
            type="button"
            disabled={isBusy}
            onClick={() => void onCreateCheckpoint()}
            className="text-xs font-medium text-amber-400 hover:text-amber-300 disabled:opacity-50"
          >
            + Save Snapshot
          </button>
        </div>

        {project.versions.length === 0 ? (
          <p className="text-xs text-slate-400">
            Snapshots are created automatically before AI edits or manual
            checkpoints so you can roll back in one click.
          </p>
        ) : (
          <div className="divide-y divide-[#1E2736] rounded-md border border-[#232D3F] bg-[#0B0F17]">
            {project.versions.map((v) => (
              <div
                key={v.id}
                className="flex items-center justify-between gap-3 px-3 py-2 text-xs"
              >
                <div className="min-w-0">
                  <span className="font-mono font-semibold text-amber-300">
                    {v.label}
                  </span>
                  <span className="mx-2 text-slate-600" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-slate-200">{v.note}</span>
                </div>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => void onRestoreVersion(v.id)}
                  className="flex shrink-0 items-center gap-1 text-slate-400 hover:text-amber-300 disabled:opacity-40 whitespace-nowrap"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Restore</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

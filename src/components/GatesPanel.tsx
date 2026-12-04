import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Play,
  ShieldAlert,
  Wrench,
} from 'lucide-react';
import type { GateIssue, GateReport } from '../types/studio';

interface GatesPanelProps {
  report: GateReport | null;
  busyAction: string | null;
  onRunGates: () => Promise<void>;
  onAutoFixGates: () => Promise<void>;
  onAddWaiver: (waiver: {
    key: string;
    kind: string;
    why: string;
  }) => Promise<void>;
  onSeekFrame: (frame: number) => void;
}

export const GatesPanel: React.FC<GatesPanelProps> = ({
  report,
  busyAction,
  onRunGates,
  onAutoFixGates,
  onAddWaiver,
  onSeekFrame,
}) => {
  const [filter, setFilter] = useState<'all' | 'FAIL' | 'warn' | 'WAIVED'>('all');
  const [waivingIssue, setWaivingIssue] = useState<GateIssue | null>(null);
  const [waiverReason, setWaiverReason] = useState('');

  const isBusy = Boolean(busyAction);

  const filteredIssues = (report?.issues ?? []).filter((item) =>
    filter === 'all' ? true : item.severity === filter,
  );

  const submitWaiver = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!waivingIssue || !waiverReason.trim()) return;
    await onAddWaiver({
      key: waivingIssue.key,
      kind: waivingIssue.kind,
      why: waiverReason.trim(),
    });
    setWaivingIssue(null);
    setWaiverReason('');
  };

  return (
    <div className="space-y-5">
      {/* Header Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-100">
            Logic &amp; Framing Hard Gates
          </h3>
          <p className="mt-0.5 text-xs text-slate-400">
            Validates every frame for LOGIC, FLOOR, CAMIN, CAMFACE, CROP, OCCL,
            and FGBLOCK before Full HD rendering.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={isBusy}
            onClick={() => void onRunGates()}
            className="flex items-center gap-1.5 rounded-md bg-amber-500 px-3.5 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-400 disabled:opacity-50 whitespace-nowrap"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            <span>
              {busyAction === 'gates' ? 'Checking Frames...' : 'Run Hard Gates'}
            </span>
          </button>

          {report && (report.hardCount > 0 || report.typecheckErrors.length > 0) && (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => void onAutoFixGates()}
              className="flex items-center gap-1.5 rounded-md border border-[#232D3F] bg-[#131924] px-3 py-2 text-xs font-medium text-slate-100 hover:border-amber-500/60 disabled:opacity-50 whitespace-nowrap"
            >
              <Wrench className="h-3.5 w-3.5 text-amber-400" />
              <span>
                {busyAction === 'agent' ? 'Fixing...' : 'AI Auto-Fix Gates'}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Empty State */}
      {!report ? (
        <div className="rounded-lg border border-[#232D3F] bg-[#0B0F17] p-6 text-center">
          <ShieldAlert className="mx-auto h-6 w-6 text-slate-500" />
          <p className="mt-2 text-sm font-medium text-slate-200">
            No gate check run on this version yet
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Click Run Hard Gates to execute <code className="font-mono">gates.ts</code> across
            all frames of your active project.
          </p>
        </div>
      ) : (
        <>
          {/* Summary Strip (clean unboxed metrics with semantic icons + text labels) */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-[#232D3F] bg-[#0B0F17] px-4 py-3 text-xs tabular-nums">
            <div className="flex items-center gap-2 font-semibold">
              {report.status === 'pass' ? (
                <>
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  <span className="text-emerald-400">GATES PASS</span>
                </>
              ) : (
                <>
                  <AlertTriangle className="h-4 w-4 text-rose-500" />
                  <span className="text-rose-400">
                    {report.status === 'error' ? 'CHECK ERROR' : 'GATES FAIL'}
                  </span>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3 text-slate-300">
              <span>
                Hard Fails:{' '}
                <strong
                  className={
                    report.hardCount > 0 ? 'text-rose-400' : 'text-emerald-400'
                  }
                >
                  {report.hardCount}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Waived: <strong>{report.waivedCount}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Warnings:{' '}
                <strong className="text-amber-300">{report.warningCount}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                TS Errors:{' '}
                <strong
                  className={
                    report.typecheckErrors.length > 0
                      ? 'text-rose-400'
                      : 'text-slate-200'
                  }
                >
                  {report.typecheckErrors.length}
                </strong>
              </span>
            </div>
          </div>

          {/* TypeScript Errors if any */}
          {report.typecheckErrors.length > 0 && (
            <div className="space-y-1 rounded-md border border-rose-500/40 bg-rose-950/20 p-3">
              <h4 className="text-xs font-semibold text-rose-300">
                TypeScript Compiler Errors
              </h4>
              <pre className="max-h-36 overflow-auto font-mono text-[11px] leading-relaxed text-rose-200">
                {report.typecheckErrors.join('\n')}
              </pre>
            </div>
          )}

          {/* Runtime Gate Execution Error (expanded immediately) */}
          {report.status === 'error' && report.rawOutput && (
            <div className="space-y-1 rounded-md border border-rose-500/40 bg-rose-950/20 p-3">
              <h4 className="text-xs font-semibold text-rose-300">
                Gate Runner Error Output
              </h4>
              <pre className="max-h-48 overflow-auto font-mono text-[11px] leading-relaxed text-rose-200">
                {report.rawOutput}
              </pre>
            </div>
          )}

          {/* Filter Tabs */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1 rounded-md border border-[#232D3F] bg-[#0B0F17] p-0.5">
              {(
                [
                  ['all', `All (${report.issues.length})`],
                  ['FAIL', `Hard Fails (${report.issues.filter((i) => i.severity === 'FAIL').length})`],
                  ['warn', `Warnings (${report.issues.filter((i) => i.severity === 'warn').length})`],
                  ['WAIVED', `Waived (${report.issues.filter((i) => i.severity === 'WAIVED').length})`],
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setFilter(val)}
                  className={`rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    filter === val
                      ? 'bg-[#1A2232] text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Waiver Inline Form */}
          {waivingIssue && (
            <form
              onSubmit={(e) => void submitWaiver(e)}
              className="space-y-2 rounded-md border border-amber-500/50 bg-[#0B0F17] p-3"
            >
              <div className="text-xs font-medium text-amber-300">
                Add Human-Accepted Waiver for {waivingIssue.kind} ({waivingIssue.key})
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  required
                  value={waiverReason}
                  onChange={(e) => setWaiverReason(e.target.value)}
                  placeholder="Written reason (e.g. deliberate extreme close-up or cartoon magic)..."
                  className="flex-1 rounded border border-[#232D3F] bg-[#131924] px-2.5 py-1.5 text-xs text-slate-100 focus:border-amber-500 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={isBusy}
                  className="rounded bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400 whitespace-nowrap"
                >
                  Save Waiver
                </button>
                <button
                  type="button"
                  onClick={() => setWaivingIssue(null)}
                  className="rounded border border-[#232D3F] px-2.5 py-1.5 text-xs text-slate-300 hover:text-white"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {/* Diagnostic Table */}
          {filteredIssues.length === 0 ? (
            <div className="rounded-md border border-[#232D3F] bg-[#0B0F17] p-4 text-xs text-slate-400">
              {report.status === 'pass'
                ? 'All hard gates passed cleanly across every frame. Ready for Full HD 1080×1920 render.'
                : report.status === 'error'
                  ? 'Gate execution failed before frame diagnostics completed. Inspect the error output above.'
                  : 'No issues match the selected filter.'}
            </div>
          ) : (
            <div className="max-h-72 overflow-y-auto rounded-md border border-[#232D3F] bg-[#0B0F17]">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 border-b border-[#232D3F] bg-[#131924] text-[11px] text-slate-400">
                  <tr>
                    <th className="px-3 py-2 font-medium">Severity</th>
                    <th className="px-3 py-2 font-medium">Gate / Shot</th>
                    <th className="px-3 py-2 font-medium">Frames</th>
                    <th className="px-3 py-2 font-medium">Details</th>
                    <th className="px-3 py-2 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1E2736] tabular-nums">
                  {filteredIssues.map((issue, i) => (
                    <tr
                      key={`${issue.kind}-${issue.key}-${i}`}
                      className="hover:bg-[#131924]"
                    >
                      <td className="px-3 py-2 font-mono font-medium">
                        <span
                          className={
                            issue.severity === 'FAIL'
                              ? 'text-rose-400'
                              : issue.severity === 'WAIVED'
                                ? 'text-slate-400'
                                : 'text-amber-300'
                          }
                        >
                          {issue.severity}
                        </span>
                      </td>
                      <td className="px-3 py-2 font-mono text-slate-200">
                        {issue.kind} · {issue.key}
                      </td>
                      <td className="px-3 py-2 font-mono text-slate-400">
                        f{issue.startFrame}–{issue.endFrame} (×{issue.count})
                      </td>
                      <td className="px-3 py-2 text-slate-300">{issue.msg}</td>
                      <td className="px-3 py-2 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onSeekFrame(issue.startFrame)}
                          className="text-amber-400 hover:text-amber-300"
                        >
                          Jump
                        </button>
                        {issue.severity === 'FAIL' && (
                          <button
                            type="button"
                            onClick={() => setWaivingIssue(issue)}
                            className="ml-2.5 text-slate-400 hover:text-slate-200"
                          >
                            Waive
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Raw Engine Output Disclosure */}
          {report.rawOutput && (
            <details className="rounded-md border border-[#232D3F] bg-[#0B0F17] p-3">
              <summary className="cursor-pointer text-xs font-medium text-slate-400 hover:text-slate-200">
                Raw gates.ts Output
              </summary>
              <pre className="mt-2 max-h-40 overflow-auto font-mono text-[11px] leading-relaxed text-slate-300">
                {report.rawOutput}
              </pre>
            </details>
          )}
        </>
      )}
    </div>
  );
};

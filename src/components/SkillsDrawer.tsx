import React, { useEffect, useState } from 'react';
import { BookOpen, X } from 'lucide-react';
import { studioApi } from '../api/studioApi';
import type { SkillDocSummary } from '../types/studio';

interface SkillsDrawerProps {
  open: boolean;
  skills: SkillDocSummary[];
  onClose: () => void;
}

export const SkillsDrawer: React.FC<SkillsDrawerProps> = ({
  open,
  skills,
  onClose,
}) => {
  const [selectedId, setSelectedId] = useState<string>(
    skills[0]?.id ?? 'animated-shorts-kit',
  );
  const [docContent, setDocContent] = useState<string>('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open || !selectedId) return;
    let cancelled = false;
    setLoading(true);
    studioApi
      .getSkillDoc(selectedId)
      .then((d) => {
        if (!cancelled) setDocContent(d.content ?? '');
      })
      .catch((err) => {
        if (!cancelled)
          setDocContent(
            `Unable to load skill document: ${err instanceof Error ? err.message : String(err)}`,
          );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, selectedId]);

  if (!open) return null;

  const activeSkill = skills.find((s) => s.id === selectedId);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Loaded AnimatedShortsKit Skill Instructions"
    >
      <div className="flex h-[82vh] w-full max-w-5xl flex-col overflow-hidden rounded-lg border border-[#232D3F] bg-[#131924]">
        <div className="flex items-center justify-between border-b border-[#232D3F] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-amber-400" />
            <h2 className="text-sm font-semibold text-slate-100">
              Embedded AnimatedShortsKit Skill Instructions ({skills.length} files loaded)
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close skill instructions drawer"
            className="rounded p-1.5 text-slate-400 hover:bg-[#1D2636] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-[270px_1fr]">
          <nav className="overflow-y-auto border-b border-[#232D3F] bg-[#0B0F17] p-2 md:border-r md:border-b-0">
            {skills.map((doc) => {
              const active = doc.id === selectedId;
              return (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => setSelectedId(doc.id)}
                  className={`mb-1 flex w-full flex-col items-start rounded-md px-3 py-2 text-left transition-colors ${
                    active
                      ? 'bg-amber-500/15 text-amber-200'
                      : 'text-slate-300 hover:bg-[#131924]'
                  }`}
                >
                  <span className="text-xs font-medium">{doc.title}</span>
                  <span className="mt-0.5 font-mono text-[10px] text-slate-500">
                    {doc.relativePath}
                  </span>
                </button>
              );
            })}
          </nav>

          <div className="flex min-h-0 flex-col bg-[#070A10]">
            {activeSkill && (
              <div className="flex items-center justify-between border-b border-[#1E2736] px-5 py-2.5 text-xs text-slate-400">
                <span className="font-mono text-slate-200">
                  {activeSkill.relativePath}
                </span>
                <span className="font-mono tabular-nums">
                  {activeSkill.charCount.toLocaleString()} chars injected into AI
                </span>
              </div>
            )}
            <div className="flex-1 overflow-y-auto p-5">
              {loading ? (
                <p className="text-xs text-slate-400">Loading document...</p>
              ) : (
                <pre className="whitespace-pre-wrap font-mono text-xs leading-relaxed text-slate-200">
                  {docContent}
                </pre>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

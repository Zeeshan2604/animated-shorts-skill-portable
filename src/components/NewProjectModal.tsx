import React, { useState } from 'react';
import { X } from 'lucide-react';
import type { LightTier } from '../types/studio';
import { validateProjectSlug } from '../utils/studioParser';

interface NewProjectModalProps {
  open: boolean;
  busy: boolean;
  onClose: () => void;
  onCreate: (payload: {
    id: string;
    title: string;
    script: string;
    lightTier: LightTier;
  }) => Promise<void>;
}

export const NewProjectModal: React.FC<NewProjectModalProps> = ({
  open,
  busy,
  onClose,
  onCreate,
}) => {
  const [rawId, setRawId] = useState('02_my_story');
  const [title, setTitle] = useState('');
  const [script, setScript] = useState('');
  const [lightTier, setLightTier] = useState<LightTier>('full');
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const check = validateProjectSlug(rawId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!check.valid) {
      setError(check.error || 'Please enter a valid project folder ID.');
      return;
    }
    setError(null);
    try {
      await onCreate({
        id: check.slug,
        title: title.trim() || check.slug,
        script: script.trim(),
        lightTier,
      });
      setRawId('03_new_short');
      setTitle('');
      setScript('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Create New Animated Short Project"
    >
      <div className="w-full max-w-lg rounded-lg border border-[#232D3F] bg-[#131924]">
        <div className="flex items-center justify-between border-b border-[#232D3F] px-5 py-3.5">
          <h2 className="text-sm font-semibold text-slate-100">
            New Animated Short Project
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close new project modal"
            className="rounded p-1.5 text-slate-400 hover:bg-[#1D2636] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4 p-5">
          <div>
            <label
              htmlFor="new-project-id"
              className="block text-xs font-medium text-slate-300"
            >
              Project Folder ID (cloned from <code className="font-mono">_template</code>)
            </label>
            <input
              id="new-project-id"
              type="text"
              required
              value={rawId}
              onChange={(e) => setRawId(e.target.value)}
              placeholder="02_parking_meter"
              className="mt-1 w-full rounded-md border border-[#232D3F] bg-[#0B0F17] px-3 py-2 font-mono text-xs text-slate-100 focus:border-amber-500 focus:outline-none"
            />
            {rawId.trim() && check.valid && (
              <p className="mt-1 font-mono text-[11px] text-slate-400">
                Folder: studio/src/videos/{check.slug}/
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="new-project-title"
              className="block text-xs font-medium text-slate-300"
            >
              Story Title
            </label>
            <input
              id="new-project-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. The Parking Meter That Started a Riot"
              className="mt-1 w-full rounded-md border border-[#232D3F] bg-[#0B0F17] px-3 py-2 text-xs text-slate-100 focus:border-amber-500 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="new-project-script"
              className="block text-xs font-medium text-slate-300"
            >
              Initial Script or Topic Idea (optional)
            </label>
            <textarea
              id="new-project-script"
              rows={3}
              value={script}
              onChange={(e) => setScript(e.target.value)}
              placeholder="[hook] Paste your script here or enter a topic to generate one inside the Script tab..."
              className="mt-1 w-full rounded-md border border-[#232D3F] bg-[#0B0F17] p-2.5 font-mono text-xs text-slate-100 focus:border-amber-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-300">
              Default Lighting Tier
            </span>
            <div className="flex items-center rounded-md border border-[#232D3F] bg-[#0B0F17] p-0.5">
              <button
                type="button"
                onClick={() => setLightTier('lite')}
                className={`rounded px-3 py-1 text-xs font-medium ${
                  lightTier === 'lite'
                    ? 'bg-[#232D3F] text-white'
                    : 'text-slate-400'
                }`}
              >
                Lite
              </button>
              <button
                type="button"
                onClick={() => setLightTier('full')}
                className={`rounded px-3 py-1 text-xs font-medium ${
                  lightTier === 'full'
                    ? 'bg-amber-500 text-slate-950 font-semibold'
                    : 'text-slate-400'
                }`}
              >
                Full HD Premium
              </button>
            </div>
          </div>

          {error && <p className="text-xs text-rose-400">{error}</p>}

          <div className="flex items-center justify-end gap-2 border-t border-[#1E2736] pt-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-[#232D3F] px-3.5 py-2 text-xs font-medium text-slate-300 hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="rounded-md bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-50"
            >
              {busy ? 'Creating...' : 'Create Project'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

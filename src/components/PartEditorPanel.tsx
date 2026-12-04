import React, { useState } from 'react';
import { Eye, EyeOff, RotateCcw, Save, Wand2 } from 'lucide-react';
import type {
  EditableObjectInfo,
  RcMaterialClass,
  SceneObjectOverride,
} from '../types/studio';

interface PartEditorPanelProps {
  objects: EditableObjectInfo[];
  selectedObjectId: string | null;
  onSelectObject: (id: string | null) => void;
  currentOverride?: SceneObjectOverride;
  busyAction: string | null;
  hasUnsavedEdits: boolean;
  onApplyPatch: (
    objectId: string,
    patch: Partial<SceneObjectOverride>,
  ) => void;
  onResetPart: (objectId: string) => void;
  onRunPartPrompt: (
    target: EditableObjectInfo,
    prompt: string,
  ) => Promise<void>;
  onSaveSet: () => Promise<void>;
}

const CHARACTER_ACTIONS = [
  'idle',
  'talk',
  'walk',
  'wave',
  'point',
  'shrug',
  'think',
  'present',
  'gasp',
  'crossed',
  'hip',
  'celebrate',
  'sit',
];

const CHARACTER_EXPRESSIONS = [
  'neutral',
  'happy',
  'grin',
  'shock',
  'surprised',
  'angry',
  'sad',
  'worried',
  'skeptic',
  'proud',
  'tired',
];

const MATERIAL_CLASSES: RcMaterialClass[] = [
  'concrete',
  'asphalt',
  'wood',
  'metal',
  'steel',
  'chrome',
  'brass',
  'paintMetal',
  'glass',
  'brick',
  'tile',
  'plastic',
  'fabric',
  'ceramic',
  'paper',
  'foliage',
  'wall',
  'paint',
];

const SWATCHES = [
  '#3e6694',
  '#b84244',
  '#3f805a',
  '#c88836',
  '#6a4d8e',
  '#2d3544',
  '#8c5e3c',
  '#d8d2c4',
];

export const PartEditorPanel: React.FC<PartEditorPanelProps> = ({
  objects,
  selectedObjectId,
  onSelectObject,
  currentOverride,
  busyAction,
  hasUnsavedEdits,
  onApplyPatch,
  onResetPart,
  onRunPartPrompt,
  onSaveSet,
}) => {
  const [prompt, setPrompt] = useState('');
  const selected = objects.find((o) => o.id === selectedObjectId) ?? null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !prompt.trim()) return;
    await onRunPartPrompt(selected, prompt.trim());
    setPrompt('');
  };

  return (
    <div className="flex h-full flex-col justify-between space-y-4">
      <div className="space-y-4">
        <div className="space-y-1">
          <h2 className="text-sm font-semibold text-slate-100">
            4. Edit Selected Part
          </h2>
          <p className="text-xs text-slate-400">
            Modify ONLY the selected character, prop, or architectural surface
            without resetting the rest of your set.
          </p>
        </div>

        {/* Target Selector */}
        <div className="space-y-1.5">
          <label
            htmlFor="part-editor-select"
            className="block text-xs font-medium text-slate-300"
          >
            Selected Element
          </label>
          <select
            id="part-editor-select"
            value={selectedObjectId ?? ''}
            onChange={(e) => onSelectObject(e.target.value || null)}
            className="w-full rounded-md border border-[#232D3F] bg-[#0B0F17] px-2.5 py-2 text-xs text-slate-100 focus:border-amber-500 focus:outline-none"
          >
            <option value="">Select an object (or click in 3D view)...</option>
            {objects.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name} ({o.kind})
              </option>
            ))}
          </select>
        </div>

        {!selected ? (
          <div className="rounded-md border border-dashed border-[#232D3F] bg-[#0B0F17]/60 p-4 text-xs leading-relaxed text-slate-400">
            Click any character, prop, or building directly in the 3D stage (or
            pick one above) to edit its look, material, color, or pose.
          </div>
        ) : (
          <div className="space-y-4" data-testid="part-editor-controls">
            {/* Targeted AI Prompt Box */}
            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-2">
              <label
                htmlFor="edit-selected-part-prompt"
                className="block text-xs font-medium text-slate-200"
              >
                Edit Selected Part Prompt
              </label>
              <textarea
                id="edit-selected-part-prompt"
                rows={3}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder={
                  selected.kind === 'character'
                    ? `e.g. Make ${selected.name} look shocked, wave, and wear a crimson jacket`
                    : `e.g. Change ${selected.name} to brushed brass, slightly larger`
                }
                className="w-full resize-none rounded-md border border-[#232D3F] bg-[#0B0F17] px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-amber-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={busyAction === 'edit-part' || !prompt.trim()}
                data-testid="apply-part-edit-btn"
                className="flex w-full items-center justify-center gap-1.5 rounded-md bg-amber-500 px-3 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-400 disabled:opacity-40"
              >
                <Wand2 className="h-3.5 w-3.5" />
                <span>
                  {busyAction === 'edit-part'
                    ? 'Applying Targeted Edit...'
                    : `Edit ${selected.name}`}
                </span>
              </button>
            </form>

            {/* Quick Direct Controls */}
            <div className="space-y-3 rounded-md border border-[#232D3F] bg-[#0B0F17] p-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-200">
                  Quick Controls
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onApplyPatch(selected.id, { visible: !selected.visible })
                    }
                    className="flex items-center gap-1 text-[11px] text-slate-300 hover:text-white"
                  >
                    {selected.visible ? (
                      <>
                        <Eye className="h-3.5 w-3.5 text-emerald-400" />
                        <span>Visible</span>
                      </>
                    ) : (
                      <>
                        <EyeOff className="h-3.5 w-3.5 text-slate-500" />
                        <span>Hidden</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onResetPart(selected.id)}
                    className="flex items-center gap-1 text-[11px] text-slate-400 hover:text-rose-300"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>Reset</span>
                  </button>
                </div>
              </div>

              {selected.kind === 'character' ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-2">
                    <label className="space-y-1 text-[11px] text-slate-400">
                      <span>Action</span>
                      <select
                        value={currentOverride?.act ?? selected.act ?? 'idle'}
                        onChange={(e) =>
                          onApplyPatch(selected.id, { act: e.target.value })
                        }
                        className="w-full rounded border border-[#232D3F] bg-[#131924] px-2 py-1.5 text-xs text-slate-100 focus:border-amber-500 focus:outline-none"
                      >
                        {CHARACTER_ACTIONS.map((a) => (
                          <option key={a} value={a}>
                            {a}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="space-y-1 text-[11px] text-slate-400">
                      <span>Expression</span>
                      <select
                        value={currentOverride?.expr ?? selected.expr ?? 'neutral'}
                        onChange={(e) =>
                          onApplyPatch(selected.id, { expr: e.target.value })
                        }
                        className="w-full rounded border border-[#232D3F] bg-[#131924] px-2 py-1.5 text-xs text-slate-100 focus:border-amber-500 focus:outline-none"
                      >
                        {CHARACTER_EXPRESSIONS.map((ex) => (
                          <option key={ex} value={ex}>
                            {ex}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <label className="block space-y-1 text-[11px] text-slate-400">
                    <div className="flex justify-between">
                      <span>Look Direction</span>
                      <span className="font-mono text-slate-300 tabular-nums">
                        {(currentOverride?.look ?? selected.look ?? 0).toFixed(1)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-1}
                      max={1}
                      step={0.1}
                      value={currentOverride?.look ?? selected.look ?? 0}
                      onChange={(e) =>
                        onApplyPatch(selected.id, {
                          look: Number(e.target.value),
                        })
                      }
                      className="h-1.5 w-full cursor-pointer accent-amber-500"
                    />
                  </label>
                </div>
              ) : (
                <label className="block space-y-1 text-[11px] text-slate-400">
                  <span>Material Class (PBR)</span>
                  <select
                    value={
                      currentOverride?.materialClass ??
                      selected.materialClass ??
                      'concrete'
                    }
                    onChange={(e) =>
                      onApplyPatch(selected.id, {
                        materialClass: e.target.value as RcMaterialClass,
                      })
                    }
                    className="w-full rounded border border-[#232D3F] bg-[#131924] px-2 py-1.5 text-xs text-slate-100 focus:border-amber-500 focus:outline-none"
                  >
                    {MATERIAL_CLASSES.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              {/* Shared Color Tint / Outfit Color Picker */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>
                    {selected.kind === 'character'
                      ? 'Outfit Color'
                      : 'Color Tint'}
                  </span>
                  <input
                    type="color"
                    aria-label="Custom color picker"
                    value={currentOverride?.color ?? '#3e6694'}
                    onChange={(e) =>
                      onApplyPatch(selected.id, { color: e.target.value })
                    }
                    className="h-5 w-7 cursor-pointer rounded border border-[#232D3F] bg-transparent"
                  />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      aria-label={`Set color ${hex}`}
                      onClick={() => onApplyPatch(selected.id, { color: hex })}
                      className={`h-6 w-6 rounded border transition-transform hover:scale-105 ${
                        currentOverride?.color === hex
                          ? 'border-amber-400 ring-1 ring-amber-400'
                          : 'border-white/20'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Save Set Shortcut */}
      <div className="border-t border-[#1E2736] pt-3">
        <button
          type="button"
          disabled={busyAction === 'save-set'}
          onClick={() => void onSaveSet()}
          className={`flex w-full items-center justify-center gap-2 rounded-md px-4 py-2 text-xs font-semibold transition-colors disabled:opacity-40 ${
            hasUnsavedEdits
              ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
              : 'border border-[#232D3F] bg-[#0B0F17] text-slate-200 hover:border-slate-500 hover:text-white'
          }`}
        >
          <Save className="h-3.5 w-3.5" />
          <span>{hasUnsavedEdits ? 'Save Set Changes' : 'Set Saved'}</span>
        </button>
      </div>
    </div>
  );
};

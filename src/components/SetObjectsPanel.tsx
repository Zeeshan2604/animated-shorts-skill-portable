import React, { useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronRight,
  Magnet,
  Maximize2,
  Move,
  Orbit,
  Redo2,
  RotateCcw,
  RotateCw,
  Save,
  SlidersHorizontal,
  Undo2,
} from 'lucide-react';
import type {
  EditableObjectInfo,
  SceneObjectOverride,
  SceneTransform,
} from '../types/studio';
import type { GizmoMode, ViewportViewMode } from './StageViewport';
import { MaterialSurfaceInspector } from './MaterialSurfaceInspector';

interface SetObjectsPanelProps {
  viewMode: ViewportViewMode;
  onChangeViewMode: (mode: ViewportViewMode) => void;
  objects: EditableObjectInfo[];
  selectedObjectId: string | null;
  onSelectObject: (id: string | null) => void;
  currentOverride?: SceneObjectOverride;
  gizmoMode: GizmoMode;
  onChangeGizmoMode: (mode: GizmoMode) => void;
  snapEnabled: boolean;
  onToggleSnap: () => void;
  gridMoveSnap: number;
  gridRotSnapDeg: number;
  onTransformObject: (id: string, transform: SceneTransform) => void;
  onApplyPatch: (
    objectId: string,
    patch: Partial<SceneObjectOverride>,
  ) => void;
  onResetPart: (objectId: string) => void;
  onOpenPartEditor: () => void;
  hasUnsavedEdits: boolean;
  canUndo: boolean;
  canRedo: boolean;
  busyAction: string | null;
  onUndo: () => void;
  onRedo: () => void;
  onResetSet: () => void;
  onSaveSet: () => Promise<void>;
}

const RAD_TO_DEG = 180 / Math.PI;
const DEG_TO_RAD = Math.PI / 180;

export const SetObjectsPanel: React.FC<SetObjectsPanelProps> = ({
  viewMode,
  onChangeViewMode,
  objects,
  selectedObjectId,
  onSelectObject,
  currentOverride,
  gizmoMode,
  onChangeGizmoMode,
  snapEnabled,
  onToggleSnap,
  gridMoveSnap,
  gridRotSnapDeg,
  onTransformObject,
  onApplyPatch,
  onResetPart,
  onOpenPartEditor,
  hasUnsavedEdits,
  canUndo,
  canRedo,
  busyAction,
  onUndo,
  onRedo,
  onResetSet,
  onSaveSet,
}) => {
  const [transformOpen, setTransformOpen] = useState(true);
  const selected = objects.find((o) => o.id === selectedObjectId) ?? null;

  const characters = objects.filter((o) => o.kind === 'character');
  const props = objects.filter((o) => o.kind === 'prop');
  const architecture = objects.filter(
    (o) => o.kind === 'architecture' || o.kind === 'lighting',
  );

  const updateVec = (
    field: 'pos' | 'rot' | 'scale',
    axis: 0 | 1 | 2,
    rawVal: string,
    isDegrees = false,
  ) => {
    if (!selected) return;
    const parsed = Number(rawVal);
    if (!Number.isFinite(parsed)) return;
    const next: SceneTransform = {
      pos: [...selected.pos] as [number, number, number],
      rot: [...selected.rot] as [number, number, number],
      scale: [...selected.scale] as [number, number, number],
    };
    next[field][axis] = isDegrees ? parsed * DEG_TO_RAD : parsed;
    onTransformObject(selected.id, next);
  };

  const renderGroup = (title: string, items: EditableObjectInfo[]) => {
    if (items.length === 0) return null;
    return (
      <div className="space-y-1">
        <div className="text-[11px] font-medium text-slate-500">{title}</div>
        <div className="space-y-0.5">
          {items.map((item) => {
            const active = item.id === selectedObjectId;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectObject(active ? null : item.id)}
                data-testid={`object-row-${item.id}`}
                className={`flex w-full items-center justify-between rounded px-2.5 py-1.5 text-left text-xs transition-colors ${
                  active
                    ? 'bg-amber-500/15 font-medium text-amber-300'
                    : 'text-slate-300 hover:bg-[#0B0F17] hover:text-white'
                }`}
              >
                <span className="truncate">{item.name}</span>
                <span className="ml-2 shrink-0 font-mono text-[10px] text-slate-500 tabular-nums">
                  {item.visible
                    ? `${item.pos[0].toFixed(1)}, ${item.pos[2].toFixed(1)}`
                    : 'hidden'}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="flex h-full flex-col justify-between space-y-4">
      <div className="space-y-3.5">
        <div className="space-y-1">
          <h2 className="text-sm font-semibold text-slate-100">
            2. Set Overview &amp; Objects
          </h2>
          <p className="text-xs text-slate-400">
            Select any character, prop, or wall to position it or customize its
            material and textures.
          </p>
        </div>

        {/* View Switch */}
        <div
          data-tutorial-target="view-mode-switch"
          className="grid grid-cols-2 gap-1.5 rounded-md border border-[#232D3F] bg-[#0B0F17] p-1"
        >
          <button
            type="button"
            onClick={() => onChangeViewMode('overview')}
            className={`flex items-center justify-center gap-1.5 rounded px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              viewMode === 'overview'
                ? 'bg-amber-500 font-semibold text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Orbit className="h-3.5 w-3.5" />
            <span>Set Overview</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeViewMode('shot')}
            className={`flex items-center justify-center gap-1.5 rounded px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              viewMode === 'shot'
                ? 'bg-amber-500 font-semibold text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Camera className="h-3.5 w-3.5" />
            <span>Shot Cam (9:16)</span>
          </button>
        </div>

        {/* Selected Object Controls */}
        {selected ? (
          <div className="space-y-2.5" data-testid="transform-inspector">
            {/* Selected Header */}
            <div className="flex items-center justify-between gap-2 rounded-md border border-amber-500/35 bg-amber-500/8 px-3 py-2">
              <div className="min-w-0">
                <div className="truncate text-xs font-semibold text-amber-300">
                  {selected.name}
                </div>
                <div className="text-[11px] capitalize text-slate-400">
                  {selected.kind}
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onResetPart(selected.id)}
                  title="Reset only this selected object"
                  className="rounded border border-[#232D3F] bg-[#131924] px-2 py-1 text-[11px] text-slate-300 hover:border-rose-500/50 hover:text-rose-200"
                >
                  Reset
                </button>
                <button
                  type="button"
                  onClick={onOpenPartEditor}
                  className="flex items-center gap-1 rounded border border-[#232D3F] bg-[#131924] px-2 py-1 text-[11px] font-medium text-slate-200 hover:border-amber-500/60 hover:text-amber-300 whitespace-nowrap"
                >
                  <SlidersHorizontal className="h-3 w-3" />
                  <span>
                    {selected.kind === 'character' ? 'Acting' : 'AI Edit'}
                  </span>
                </button>
              </div>
            </div>

            {/* Collapsible Transform Accordion */}
            <div
              data-tutorial-target="gizmo-controls"
              className="rounded-md border border-[#232D3F] bg-[#0B0F17]"
            >
              <button
                type="button"
                onClick={() => setTransformOpen((v) => !v)}
                className="flex w-full items-center justify-between px-3 py-2 text-xs font-medium text-slate-200 hover:text-white"
              >
                <span className="flex items-center gap-1.5">
                  {transformOpen ? (
                    <ChevronDown className="h-3.5 w-3.5 text-amber-400" />
                  ) : (
                    <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                  )}
                  <span>Position, Rotation &amp; Scale</span>
                </span>
                <span className="font-mono text-[10px] text-slate-500">
                  {gizmoMode}
                </span>
              </button>

              {transformOpen && (
                <div className="space-y-3 border-t border-[#1E2736] p-3">
                  {/* Gizmo Mode + Snap */}
                  <div className="grid grid-cols-4 gap-1">
                    {(
                      [
                        { id: 'translate', label: 'Move', Icon: Move },
                        { id: 'rotate', label: 'Rotate', Icon: RotateCw },
                        { id: 'scale', label: 'Scale', Icon: Maximize2 },
                      ] as const
                    ).map(({ id, label, Icon }) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onChangeGizmoMode(id)}
                        className={`flex items-center justify-center gap-1 rounded border px-2 py-1.5 text-[11px] font-medium transition-colors ${
                          gizmoMode === id
                            ? 'border-amber-500/70 bg-amber-500/15 text-amber-300'
                            : 'border-[#232D3F] bg-[#131924] text-slate-300 hover:text-white'
                        }`}
                      >
                        <Icon className="h-3 w-3" />
                        <span>{label}</span>
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={onToggleSnap}
                      title={`Snap movement (${gridMoveSnap}m) and rotation (${gridRotSnapDeg}°)`}
                      className={`flex items-center justify-center gap-1 rounded border px-2 py-1.5 text-[11px] font-medium transition-colors ${
                        snapEnabled
                          ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                          : 'border-[#232D3F] bg-[#131924] text-slate-400 hover:text-white'
                      }`}
                    >
                      <Magnet className="h-3 w-3" />
                      <span>Snap</span>
                    </button>
                  </div>

                  {/* Numeric [X, Y, Z], [Rx, Ry, Rz], Scale */}
                  <div className="space-y-2 text-[11px]">
                    <div className="grid grid-cols-[54px_1fr_1fr_1fr] items-center gap-1.5">
                      <span className="text-slate-400">Pos (m)</span>
                      {(['X', 'Y', 'Z'] as const).map((axis, idx) => (
                        <label
                          key={axis}
                          className="flex items-center gap-1 rounded border border-[#232D3F] bg-[#131924] px-1.5 py-1"
                        >
                          <span className="text-[10px] text-slate-500">
                            {axis}
                          </span>
                          <input
                            type="number"
                            step={snapEnabled ? gridMoveSnap : 0.05}
                            value={Number(selected.pos[idx].toFixed(2))}
                            onChange={(e) =>
                              updateVec('pos', idx as 0 | 1 | 2, e.target.value)
                            }
                            aria-label={`Position ${axis}`}
                            className="w-full bg-transparent font-mono text-[11px] text-slate-100 focus:outline-none tabular-nums"
                          />
                        </label>
                      ))}
                    </div>

                    <div className="grid grid-cols-[54px_1fr_1fr_1fr] items-center gap-1.5">
                      <span className="text-slate-400">Rot (°)</span>
                      {(['Rx', 'Ry', 'Rz'] as const).map((axis, idx) => (
                        <label
                          key={axis}
                          className="flex items-center gap-1 rounded border border-[#232D3F] bg-[#131924] px-1.5 py-1"
                        >
                          <span className="text-[10px] text-slate-500">
                            {axis}
                          </span>
                          <input
                            type="number"
                            step={snapEnabled ? gridRotSnapDeg : 5}
                            value={Math.round(selected.rot[idx] * RAD_TO_DEG)}
                            onChange={(e) =>
                              updateVec(
                                'rot',
                                idx as 0 | 1 | 2,
                                e.target.value,
                                true,
                              )
                            }
                            aria-label={`Rotation ${axis}`}
                            className="w-full bg-transparent font-mono text-[11px] text-slate-100 focus:outline-none tabular-nums"
                          />
                        </label>
                      ))}
                    </div>

                    <div className="grid grid-cols-[54px_1fr_1fr_1fr] items-center gap-1.5">
                      <span className="text-slate-400">Scale</span>
                      {(['Sx', 'Sy', 'Sz'] as const).map((axis, idx) => (
                        <label
                          key={axis}
                          className="flex items-center gap-1 rounded border border-[#232D3F] bg-[#131924] px-1.5 py-1"
                        >
                          <span className="text-[10px] text-slate-500">
                            {axis}
                          </span>
                          <input
                            type="number"
                            step={0.1}
                            min={0.1}
                            max={5}
                            value={Number(selected.scale[idx].toFixed(2))}
                            onChange={(e) =>
                              updateVec(
                                'scale',
                                idx as 0 | 1 | 2,
                                e.target.value,
                              )
                            }
                            aria-label={`Scale ${axis}`}
                            className="w-full bg-transparent font-mono text-[11px] text-slate-100 focus:outline-none tabular-nums"
                          />
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Granular Per-Object Material & Surface Inspector (Props & Architecture) */}
            {selected.kind !== 'character' && (
              <MaterialSurfaceInspector
                selected={selected}
                currentOverride={currentOverride}
                onApplyPatch={onApplyPatch}
                defaultOpen={false}
              />
            )}
          </div>
        ) : (
          <div className="rounded-md border border-dashed border-[#232D3F] bg-[#0B0F17]/60 px-3 py-3 text-xs text-slate-400">
            Click any character, prop, or wall in the 3D stage or choose an
            object below to move it or edit its surface materials.
          </div>
        )}

        {/* Compact Objects List */}
        <div className="space-y-2" data-tutorial-target="objects-list">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-200">
              Objects ({objects.length})
            </span>
            {selected && (
              <button
                type="button"
                onClick={() => onSelectObject(null)}
                className="text-[11px] text-slate-400 hover:text-white"
              >
                Clear selection
              </button>
            )}
          </div>
          <div className="max-h-52 space-y-3 overflow-y-auto rounded-md border border-[#232D3F] bg-[#0B0F17]/80 p-2.5">
            {renderGroup('Characters', characters)}
            {renderGroup('Props', props)}
            {renderGroup('Architecture', architecture)}
            {objects.length === 0 && (
              <p className="py-2 text-center text-xs text-slate-500">
                No selectable objects in this shot yet.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Persistent History & Save Set Footer */}
      <div
        data-tutorial-target="history-controls"
        className="space-y-2 border-t border-[#1E2736] pt-3"
      >
        <div className="flex items-center justify-between text-[11px]">
          <span
            className={
              hasUnsavedEdits ? 'font-medium text-amber-300' : 'text-slate-400'
            }
            data-testid="save-set-status"
          >
            {hasUnsavedEdits ? 'Unsaved changes' : 'All set changes saved'}
          </span>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={!canUndo}
              onClick={onUndo}
              title="Undo (Ctrl+Z)"
              data-testid="undo-btn"
              className="flex items-center gap-1 text-slate-300 hover:text-white disabled:opacity-30"
            >
              <Undo2 className="h-3.5 w-3.5" />
              <span>Undo</span>
            </button>
            <button
              type="button"
              disabled={!canRedo}
              onClick={onRedo}
              title="Redo (Ctrl+Y)"
              data-testid="redo-btn"
              className="flex items-center gap-1 text-slate-300 hover:text-white disabled:opacity-30"
            >
              <Redo2 className="h-3.5 w-3.5" />
              <span>Redo</span>
            </button>
            <button
              type="button"
              onClick={onResetSet}
              title="Reset all object and material overrides"
              className="flex items-center gap-1 text-slate-400 hover:text-rose-300"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Reset All</span>
            </button>
          </div>
        </div>

        <button
          type="button"
          disabled={busyAction === 'save-set'}
          onClick={() => void onSaveSet()}
          data-testid="save-set-btn"
          className={`flex w-full items-center justify-center gap-2 rounded-md px-4 py-2.5 text-xs font-semibold transition-colors disabled:opacity-40 ${
            hasUnsavedEdits
              ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
              : 'border border-[#232D3F] bg-[#0B0F17] text-slate-200 hover:border-slate-500 hover:text-white'
          }`}
        >
          <Save className="h-4 w-4" />
          <span>{busyAction === 'save-set' ? 'Saving Set...' : 'Save Set'}</span>
        </button>
      </div>
    </div>
  );
};

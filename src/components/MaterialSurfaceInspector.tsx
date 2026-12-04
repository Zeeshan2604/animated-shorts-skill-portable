import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Image as ImageIcon,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import type {
  CustomTextureMaps,
  EditableObjectInfo,
  RcMaterialClass,
  SceneObjectOverride,
} from '../types/studio';

interface MaterialSurfaceInspectorProps {
  selected: EditableObjectInfo;
  currentOverride?: SceneObjectOverride;
  onApplyPatch: (
    objectId: string,
    patch: Partial<SceneObjectOverride>,
  ) => void;
  defaultOpen?: boolean;
}

const MATERIAL_CLASSES: Array<{ id: RcMaterialClass; label: string }> = [
  { id: 'concrete', label: 'Concrete (matte mineral)' },
  { id: 'asphalt', label: 'Asphalt (roadway)' },
  { id: 'brick', label: 'Brick & Masonry' },
  { id: 'wall', label: 'Painted Stucco Wall' },
  { id: 'tile', label: 'Ceramic Tile' },
  { id: 'wood', label: 'Wood Grain' },
  { id: 'metal', label: 'Metal (brushed)' },
  { id: 'steel', label: 'Steel (industrial)' },
  { id: 'chrome', label: 'Chrome (mirror)' },
  { id: 'brass', label: 'Brass / Warm Gold' },
  { id: 'paintMetal', label: 'Painted Metal (vending/AC)' },
  { id: 'glass', label: 'Glass (translucent)' },
  { id: 'plastic', label: 'Plastic (smooth)' },
  { id: 'ceramic', label: 'Ceramic / Porcelain' },
  { id: 'fabric', label: 'Fabric / Cloth' },
  { id: 'paper', label: 'Paper / Cardboard' },
  { id: 'paint', label: 'Satin Paint' },
  { id: 'foliage', label: 'Foliage / Leaves' },
  { id: 'grass', label: 'Grass / Turf' },
  { id: 'emissive', label: 'Emissive / Glowing Sign' },
];

const SWATCHES = [
  '#d8d2c4',
  '#8c5e3c',
  '#3e6694',
  '#b84244',
  '#3f805a',
  '#c88836',
  '#505866',
  '#222834',
];

const TEXTURE_SLOTS: Array<{
  key: keyof CustomTextureMaps;
  label: string;
  tip: string;
}> = [
  {
    key: 'map',
    label: 'Color / Diffuse Map',
    tip: 'Replaces surface base color pattern with an uploaded image.',
  },
  {
    key: 'normalMap',
    label: 'Normal Map',
    tip: 'Adds crisp surface angle detail without extra geometry.',
  },
  {
    key: 'roughnessMap',
    label: 'Roughness Map',
    tip: 'Controls where the surface is shiny (dark) vs matte (bright).',
  },
  {
    key: 'bumpMap',
    label: 'Height / Bump Map',
    tip: 'Simulates fine raised/recessed grain depth across the surface.',
  },
];

function SliderRow({
  label,
  tip,
  value,
  min,
  max,
  step,
  suffix = '',
  onChange,
}: {
  label: string;
  tip: string;
  value: number;
  min: number;
  max: number;
  step: number;
  suffix?: string;
  onChange: (v: number) => void;
}) {
  return (
    <label className="block space-y-1 text-[11px]" title={tip}>
      <div className="flex items-center justify-between text-slate-300">
        <span>{label}</span>
        <span className="font-mono text-[10px] text-slate-400 tabular-nums">
          {value.toFixed(step < 0.1 ? 2 : 1)}
          {suffix}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-1.5 w-full cursor-pointer accent-amber-500"
      />
    </label>
  );
}

export const MaterialSurfaceInspector: React.FC<
  MaterialSurfaceInspectorProps
> = ({ selected, currentOverride, onApplyPatch, defaultOpen = true }) => {
  const [open, setOpen] = useState(defaultOpen);
  const [texturesOpen, setTexturesOpen] = useState(false);

  const matClass =
    currentOverride?.materialClass ?? selected.materialClass ?? 'concrete';
  const baseColor = currentOverride?.color ?? selected.color ?? '#c8c4bc';
  const tintColor = currentOverride?.tint ?? selected.tint ?? '#ffffff';
  const roughness = currentOverride?.roughness ?? selected.roughness ?? 0.65;
  const metalness = currentOverride?.metalness ?? selected.metalness ?? 0.08;
  const clearcoat = currentOverride?.clearcoat ?? selected.clearcoat ?? 0;
  const clearcoatRoughness =
    currentOverride?.clearcoatRoughness ??
    selected.clearcoatRoughness ??
    0.25;
  const bumpScale = currentOverride?.bumpScale ?? selected.bumpScale ?? 0.5;
  const normalScale =
    currentOverride?.normalScale ?? selected.normalScale ?? 0.65;
  const aoIntensity =
    currentOverride?.aoIntensity ?? selected.aoIntensity ?? 0.85;
  const envMapIntensity =
    currentOverride?.envMapIntensity ?? selected.envMapIntensity ?? 0.85;
  const emissiveColor =
    currentOverride?.emissiveColor ?? selected.emissiveColor ?? '#ffbe66';
  const emissiveIntensity =
    currentOverride?.emissiveIntensity ?? selected.emissiveIntensity ?? 0;
  const opacity = currentOverride?.opacity ?? selected.opacity ?? 1;
  const transmission =
    currentOverride?.transmission ?? selected.transmission ?? 0;
  const uvRepeat = currentOverride?.uvRepeat ?? selected.uvRepeat ?? [1, 1];
  const customMaps = currentOverride?.customMaps ?? {};

  const handleUploadTexture = (
    slot: keyof CustomTextureMaps,
    file: File | undefined,
  ) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result ?? '');
      if (!dataUrl) return;
      onApplyPatch(selected.id, {
        customMaps: { ...customMaps, [slot]: dataUrl },
      });
    };
    reader.readAsDataURL(file);
  };

  const clearTextureSlot = (slot: keyof CustomTextureMaps) => {
    const next = { ...customMaps };
    delete next[slot];
    onApplyPatch(selected.id, { customMaps: next });
  };

  const resetMaterialOnly = () => {
    onApplyPatch(selected.id, {
      color: undefined,
      tint: undefined,
      materialClass: undefined,
      roughness: undefined,
      metalness: undefined,
      clearcoat: undefined,
      clearcoatRoughness: undefined,
      bumpScale: undefined,
      normalScale: undefined,
      aoIntensity: undefined,
      envMapIntensity: undefined,
      emissiveColor: undefined,
      emissiveIntensity: undefined,
      opacity: undefined,
      transmission: undefined,
      uvRepeat: undefined,
      customMaps: undefined,
    });
  };

  return (
    <div
      data-tutorial-target="material-inspector"
      data-testid="material-surface-inspector"
      className="rounded-md border border-[#232D3F] bg-[#0B0F17]"
    >
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between px-3 py-2 text-left text-xs font-medium text-slate-200 hover:text-white"
      >
        <span className="flex items-center gap-1.5">
          {open ? (
            <ChevronDown className="h-3.5 w-3.5 text-amber-400" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
          )}
          <span>Material &amp; Surface</span>
        </span>
        <span className="font-mono text-[10px] text-slate-500">{matClass}</span>
      </button>

      {open && (
        <div className="space-y-3 border-t border-[#1E2736] px-3 py-3">
          {/* Material Class */}
          <label
            className="block space-y-1 text-[11px] text-slate-300"
            title="Switches procedural PBR surface maps (bump, roughness, reflections) for this object only."
          >
            <span>Surface Type</span>
            <select
              aria-label="Surface Type"
              value={matClass}
              onChange={(e) =>
                onApplyPatch(selected.id, {
                  materialClass: e.target.value as RcMaterialClass,
                })
              }
              className="w-full rounded border border-[#232D3F] bg-[#131924] px-2 py-1.5 text-xs text-slate-100 focus:border-amber-500 focus:outline-none"
            >
              {MATERIAL_CLASSES.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </label>

          {/* Base Color + Tint Multiplier */}
          <div className="space-y-1.5">
            <div className="grid grid-cols-2 gap-2">
              <label
                className="flex items-center justify-between rounded border border-[#232D3F] bg-[#131924] px-2 py-1 text-[11px] text-slate-300"
                title="Main albedo/surface color for this object."
              >
                <span>Color</span>
                <input
                  type="color"
                  aria-label="Surface Color"
                  value={baseColor}
                  onChange={(e) =>
                    onApplyPatch(selected.id, { color: e.target.value })
                  }
                  className="h-5 w-7 cursor-pointer rounded border border-[#232D3F] bg-transparent"
                />
              </label>

              <label
                className="flex items-center justify-between rounded border border-[#232D3F] bg-[#131924] px-2 py-1 text-[11px] text-slate-300"
                title="Color tint multiplied over base color and textures."
              >
                <span>Tint</span>
                <input
                  type="color"
                  aria-label="Color Tint Multiplier"
                  value={tintColor}
                  onChange={(e) =>
                    onApplyPatch(selected.id, { tint: e.target.value })
                  }
                  className="h-5 w-7 cursor-pointer rounded border border-[#232D3F] bg-transparent"
                />
              </label>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {SWATCHES.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  aria-label={`Apply swatch ${hex}`}
                  onClick={() => onApplyPatch(selected.id, { color: hex })}
                  className={`h-5 w-5 rounded border transition-transform hover:scale-105 ${
                    currentOverride?.color === hex
                      ? 'border-amber-400 ring-1 ring-amber-400'
                      : 'border-white/20'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>

          {/* Core PBR Finish Sliders */}
          <div className="space-y-2.5 border-t border-[#1E2736] pt-2.5">
            <SliderRow
              label="Roughness (matte <-> smooth)"
              tip="Lower values create sharper reflections; higher values look dry and matte."
              value={roughness}
              min={0}
              max={1}
              step={0.02}
              onChange={(v) => onApplyPatch(selected.id, { roughness: v })}
            />
            <SliderRow
              label="Metallic"
              tip="0 for stone/wood/plastic; 0.8-1.0 for bare metal, steel, chrome, or brass."
              value={metalness}
              min={0}
              max={1}
              step={0.02}
              onChange={(v) => onApplyPatch(selected.id, { metalness: v })}
            />
            <SliderRow
              label="Gloss / Clearcoat"
              tip="Adds a lacquer or glossy clear top coat (great for ceramic, painted metal, wet surfaces)."
              value={clearcoat}
              min={0}
              max={1}
              step={0.05}
              onChange={(v) => onApplyPatch(selected.id, { clearcoat: v })}
            />
            {clearcoat > 0 && (
              <SliderRow
                label="Clearcoat Roughness"
                tip="Controls how soft or mirror-sharp the clearcoat reflection looks."
                value={clearcoatRoughness}
                min={0}
                max={1}
                step={0.05}
                onChange={(v) =>
                  onApplyPatch(selected.id, { clearcoatRoughness: v })
                }
              />
            )}
          </div>

          {/* Surface Depth & Reflections */}
          <div className="space-y-2.5 border-t border-[#1E2736] pt-2.5">
            <SliderRow
              label="Height / Bump Depth"
              tip="Strength of fine surface height grain."
              value={bumpScale}
              min={0}
              max={2}
              step={0.05}
              onChange={(v) => onApplyPatch(selected.id, { bumpScale: v })}
            />
            <SliderRow
              label="Normal Map Strength"
              tip="Intensity of fine bevel and micro-surface shading."
              value={normalScale}
              min={0}
              max={2}
              step={0.05}
              onChange={(v) => onApplyPatch(selected.id, { normalScale: v })}
            />
            <SliderRow
              label="Crevice Shadow (AO)"
              tip="Ambient occlusion darkening in surface pores and joints."
              value={aoIntensity}
              min={0}
              max={2}
              step={0.05}
              onChange={(v) => onApplyPatch(selected.id, { aoIntensity: v })}
            />
            <SliderRow
              label="Environment Reflections"
              tip="How strongly sky and alley surroundings reflect on this object."
              value={envMapIntensity}
              min={0}
              max={2}
              step={0.05}
              onChange={(v) =>
                onApplyPatch(selected.id, { envMapIntensity: v })
              }
            />
          </div>

          {/* Glow & Glass / Transparency */}
          <div className="space-y-2.5 border-t border-[#1E2736] pt-2.5">
            <div className="flex items-center justify-between text-[11px] text-slate-300">
              <span>Self-Glow Color (Emissive)</span>
              <input
                type="color"
                aria-label="Emissive Glow Color"
                value={emissiveColor}
                onChange={(e) =>
                  onApplyPatch(selected.id, { emissiveColor: e.target.value })
                }
                className="h-5 w-7 cursor-pointer rounded border border-[#232D3F] bg-transparent"
              />
            </div>
            <SliderRow
              label="Glow Strength (Emissive)"
              tip="Makes signs, lamps, or screens emit light without blowing out bloom."
              value={emissiveIntensity}
              min={0}
              max={2.5}
              step={0.05}
              onChange={(v) =>
                onApplyPatch(selected.id, { emissiveIntensity: v })
              }
            />
            <SliderRow
              label="Opacity"
              tip="1.0 is solid; lower values fade the object or create tinted glass."
              value={opacity}
              min={0.05}
              max={1}
              step={0.05}
              onChange={(v) => onApplyPatch(selected.id, { opacity: v })}
            />
            <SliderRow
              label="Glass Transmission"
              tip="Physical light transmission for glass panes, bottles, and windows."
              value={transmission}
              min={0}
              max={1}
              step={0.05}
              onChange={(v) => onApplyPatch(selected.id, { transmission: v })}
            />
          </div>

          {/* UV Tiling & Custom Texture Maps */}
          <div
            data-tutorial-target="texture-maps"
            className="space-y-2 border-t border-[#1E2736] pt-2.5"
          >
            <div className="grid grid-cols-2 gap-2">
              <SliderRow
                label="Texture Tile X"
                tip="Horizontal texture repeat scale."
                value={uvRepeat[0]}
                min={0.25}
                max={6}
                step={0.25}
                suffix="x"
                onChange={(v) =>
                  onApplyPatch(selected.id, { uvRepeat: [v, uvRepeat[1]] })
                }
              />
              <SliderRow
                label="Texture Tile Y"
                tip="Vertical texture repeat scale."
                value={uvRepeat[1]}
                min={0.25}
                max={6}
                step={0.25}
                suffix="x"
                onChange={(v) =>
                  onApplyPatch(selected.id, { uvRepeat: [uvRepeat[0], v] })
                }
              />
            </div>

            <button
              type="button"
              onClick={() => setTexturesOpen((v) => !v)}
              className="flex w-full items-center justify-between rounded border border-[#232D3F] bg-[#131924] px-2.5 py-1.5 text-[11px] font-medium text-slate-300 hover:text-white"
            >
              <span className="flex items-center gap-1.5">
                <ImageIcon className="h-3.5 w-3.5 text-sky-400" />
                <span>Custom Texture Maps</span>
              </span>
              <span className="text-[10px] text-slate-500">
                {Object.keys(customMaps).length} uploaded
              </span>
            </button>

            {texturesOpen && (
              <div className="space-y-2 rounded border border-[#232D3F] bg-[#131924]/70 p-2">
                {TEXTURE_SLOTS.map(({ key, label, tip }) => {
                  const hasMap = Boolean(customMaps[key]);
                  return (
                    <div
                      key={key}
                      title={tip}
                      className="flex items-center justify-between gap-2 text-[11px]"
                    >
                      <span className="truncate text-slate-300">{label}</span>
                      <div className="flex items-center gap-1.5">
                        <label className="cursor-pointer rounded border border-[#232D3F] bg-[#0B0F17] px-2 py-0.5 text-[10px] font-medium text-slate-200 hover:border-amber-500/60 hover:text-amber-300">
                          {hasMap ? 'Replace' : 'Upload'}
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              handleUploadTexture(key, e.target.files?.[0]);
                              e.target.value = '';
                            }}
                          />
                        </label>
                        {hasMap && (
                          <button
                            type="button"
                            aria-label={`Clear ${label}`}
                            onClick={() => clearTextureSlot(key)}
                            className="rounded p-1 text-slate-400 hover:text-rose-300"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <button
              type="button"
              onClick={resetMaterialOnly}
              className="flex w-full items-center justify-center gap-1.5 rounded border border-[#232D3F] bg-[#131924] px-2.5 py-1.5 text-[11px] font-medium text-slate-300 hover:border-rose-500/50 hover:text-rose-200"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Reset Material Defaults</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

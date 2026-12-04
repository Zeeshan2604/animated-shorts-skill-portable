import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  CloudSun,
  Gauge,
  Lightbulb,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Sun,
  Trash2,
} from 'lucide-react';
import type {
  PracticalLightOverride,
  SceneLightingConfig,
  SceneLightingPresetId,
} from '../types/studio';
import {
  RICKS_CLIPS_PRESET_LIST,
  createLightingConfig,
} from '../three/lightingPresets';

interface LightingPanelProps {
  lighting: SceneLightingConfig;
  onChangeLighting: (next: SceneLightingConfig) => void;
  showLightingMeter: boolean;
  onToggleLightingMeter: () => void;
  hasUnsavedEdits: boolean;
  busyAction: string | null;
  onSaveSet: () => Promise<void>;
}

function LightingSlider({
  label,
  tip,
  value,
  min,
  max,
  step,
  unit = '',
  onChange,
}: {
  label: string;
  tip: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit?: string;
  onChange: (v: number) => void;
}) {
  return (
    <label className="block space-y-1 text-[11px]" title={tip}>
      <div className="flex items-center justify-between text-slate-300">
        <span>{label}</span>
        <span className="font-mono text-[10px] text-slate-400 tabular-nums">
          {step < 0.01
            ? value.toFixed(4)
            : step < 0.1
              ? value.toFixed(2)
              : Math.round(value)}
          {unit}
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

export const LightingPanel: React.FC<LightingPanelProps> = ({
  lighting,
  onChangeLighting,
  showLightingMeter,
  onToggleLightingMeter,
  hasUnsavedEdits,
  busyAction,
  onSaveSet,
}) => {
  const [openSection, setOpenSection] = useState<
    'sun' | 'sky' | 'practicals' | 'grade' | null
  >('sun');

  const patch = (partial: Partial<SceneLightingConfig>) => {
    onChangeLighting({
      ...lighting,
      ...partial,
      presetId: partial.presetId ?? 'custom',
    });
  };

  const applyPreset = (presetId: Exclude<SceneLightingPresetId, 'custom'>) => {
    const fresh = createLightingConfig(presetId, lighting.practicals);
    onChangeLighting(fresh);
  };

  const updatePractical = (
    id: string,
    partial: Partial<PracticalLightOverride>,
  ) => {
    patch({
      practicals: lighting.practicals.map((p) =>
        p.id === id ? { ...p, ...partial } : p,
      ),
    });
  };

  const addPractical = () => {
    const idx = lighting.practicals.length + 1;
    const created: PracticalLightOverride = {
      id: `practical_${Date.now().toString(36)}`,
      name: `Scene Lamp ${idx}`,
      enabled: true,
      pos: [0.4, 2.2, 0.8],
      color: '#ffcf8a',
      intensity: 1.6,
      distance: 6.5,
    };
    patch({ practicals: [...lighting.practicals, created] });
  };

  const removePractical = (id: string) => {
    patch({
      practicals: lighting.practicals.filter((p) => p.id !== id),
    });
  };

  const toggleSection = (id: 'sun' | 'sky' | 'practicals' | 'grade') => {
    setOpenSection((cur) => (cur === id ? null : id));
  };

  return (
    <div
      data-tutorial-target="lighting-panel"
      data-testid="lighting-panel"
      className="flex h-full flex-col justify-between space-y-4"
    >
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-slate-100">
              3. Sun, Sky &amp; Color Grade
            </h2>
            <p className="text-xs text-slate-400">
              Start with a calibrated Rick&apos;s Clips time-of-day preset, then
              dial in sun angle, soft shadows, lamps, and bloom.
            </p>
          </div>
          <button
            type="button"
            onClick={onToggleLightingMeter}
            title="Show live exposure, bloom halo, and shadow floor diagnostics on the 3D stage"
            data-testid="toggle-lighting-meter-btn"
            className={`flex shrink-0 items-center gap-1 rounded border px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
              showLightingMeter
                ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                : 'border-[#232D3F] bg-[#0B0F17] text-slate-300 hover:text-white'
            }`}
          >
            <Gauge className="h-3.5 w-3.5" />
            <span>Meter</span>
          </button>
        </div>

        {/* 5 One-Click Calibrated Rick's Clips Presets */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-200">
              Time-of-Day Presets
            </span>
            <button
              type="button"
              onClick={() =>
                applyPreset(
                  lighting.presetId === 'custom'
                    ? 'standard_day'
                    : lighting.presetId,
                )
              }
              className="flex items-center gap-1 text-[11px] text-slate-400 hover:text-amber-300"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Reset Preset</span>
            </button>
          </div>
          <div className="grid grid-cols-1 gap-1.5">
            {RICKS_CLIPS_PRESET_LIST.map((preset) => {
              const active = lighting.presetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  data-testid={`lighting-preset-${preset.id}`}
                  onClick={() => applyPreset(preset.id)}
                  className={`flex items-center justify-between gap-2 rounded-md border px-2.5 py-2 text-left transition-colors ${
                    active
                      ? 'border-amber-500/80 bg-amber-500/12 text-amber-100'
                      : 'border-[#232D3F] bg-[#0B0F17] text-slate-200 hover:border-slate-500'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="truncate text-xs font-medium">
                      {preset.label}{' '}
                      <span className="font-mono text-[10px] text-slate-500">
                        L≈{preset.targetLuma}
                      </span>
                    </div>
                    <div className="truncate text-[10px] text-slate-400">
                      {preset.description}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <span
                      className="h-3.5 w-3.5 rounded-sm border border-white/25"
                      style={{ backgroundColor: preset.swatchKey }}
                      title="Key Sun Color"
                    />
                    <span
                      className="h-3.5 w-3.5 rounded-sm border border-white/25"
                      style={{ backgroundColor: preset.swatchShadow }}
                      title="Shadow Tint Color"
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Collapsible Accordions */}
        <div className="space-y-2">
          {/* 1. Sun & Shadows */}
          <div className="rounded-md border border-[#232D3F] bg-[#0B0F17]">
            <button
              type="button"
              onClick={() => toggleSection('sun')}
              className="flex w-full items-center justify-between px-3 py-2 text-xs font-medium text-slate-200 hover:text-white"
            >
              <span className="flex items-center gap-1.5">
                {openSection === 'sun' ? (
                  <ChevronDown className="h-3.5 w-3.5 text-amber-400" />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                )}
                <Sun className="h-3.5 w-3.5 text-amber-400" />
                <span>Sun &amp; Soft Shadows</span>
              </span>
              <span className="font-mono text-[10px] text-slate-500 tabular-nums">
                {Math.round(lighting.sunAzimuth)}° /{' '}
                {Math.round(lighting.sunElevation)}°
              </span>
            </button>
            {openSection === 'sun' && (
              <div className="space-y-2.5 border-t border-[#1E2736] px-3 py-3">
                <LightingSlider
                  label="Sun Direction (Azimuth)"
                  tip="Rotates where the sun shines from around the set (0° to 360°)."
                  value={lighting.sunAzimuth}
                  min={0}
                  max={360}
                  step={1}
                  unit="°"
                  onChange={(v) => patch({ sunAzimuth: v })}
                />
                <LightingSlider
                  label="Sun Height (Elevation)"
                  tip="Low angle (10°-25°) creates long golden shadows; high angle (55°-80°) is crisp midday."
                  value={lighting.sunElevation}
                  min={5}
                  max={85}
                  step={1}
                  unit="°"
                  onChange={(v) => patch({ sunElevation: v })}
                />
                <div className="flex items-center justify-between text-[11px] text-slate-300">
                  <span>Sun / Key Light Color</span>
                  <input
                    type="color"
                    aria-label="Sun Color"
                    value={lighting.sunColor}
                    onChange={(e) => patch({ sunColor: e.target.value })}
                    className="h-5 w-8 cursor-pointer rounded border border-[#232D3F] bg-transparent"
                  />
                </div>
                <LightingSlider
                  label="Sun Brightness"
                  tip="Main directional key light strength."
                  value={lighting.sunIntensity}
                  min={0}
                  max={4.5}
                  step={0.05}
                  onChange={(v) => patch({ sunIntensity: v })}
                />
                <LightingSlider
                  label="Shadow Softness"
                  tip="Higher radius gives smooth, soft-edged shadows on walls and characters."
                  value={lighting.shadowRadius}
                  min={1}
                  max={16}
                  step={0.5}
                  onChange={(v) => patch({ shadowRadius: v })}
                />
                <LightingSlider
                  label="Shadow Depth / Strength"
                  tip="Controls contrast between sunlit areas and cast shadows."
                  value={lighting.shadowStrength}
                  min={0.1}
                  max={1}
                  step={0.05}
                  onChange={(v) => patch({ shadowStrength: v })}
                />
                <LightingSlider
                  label="Shadow Bias (anti-acne)"
                  tip="Fine offset that prevents striped shadow artifacts on flat walls."
                  value={lighting.shadowBias}
                  min={-0.002}
                  max={0.002}
                  step={0.0001}
                  onChange={(v) => patch({ shadowBias: v })}
                />
              </div>
            )}
          </div>

          {/* 2. Sky, Fill & Fog */}
          <div className="rounded-md border border-[#232D3F] bg-[#0B0F17]">
            <button
              type="button"
              onClick={() => toggleSection('sky')}
              className="flex w-full items-center justify-between px-3 py-2 text-xs font-medium text-slate-200 hover:text-white"
            >
              <span className="flex items-center gap-1.5">
                {openSection === 'sky' ? (
                  <ChevronDown className="h-3.5 w-3.5 text-amber-400" />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                )}
                <CloudSun className="h-3.5 w-3.5 text-sky-400" />
                <span>Sky, Fill &amp; Atmospheric Fog</span>
              </span>
            </button>
            {openSection === 'sky' && (
              <div className="space-y-2.5 border-t border-[#1E2736] px-3 py-3">
                <div className="grid grid-cols-3 gap-1.5 text-[11px]">
                  <label className="flex flex-col items-center gap-1 rounded border border-[#232D3F] bg-[#131924] p-1.5 text-slate-300">
                    <span>Sky</span>
                    <input
                      type="color"
                      aria-label="Sky Fill Color"
                      value={lighting.skyColor}
                      onChange={(e) => patch({ skyColor: e.target.value })}
                      className="h-5 w-full cursor-pointer rounded border border-[#232D3F] bg-transparent"
                    />
                  </label>
                  <label className="flex flex-col items-center gap-1 rounded border border-[#232D3F] bg-[#131924] p-1.5 text-slate-300">
                    <span>Bounce</span>
                    <input
                      type="color"
                      aria-label="Ground Bounce Color"
                      value={lighting.groundColor}
                      onChange={(e) => patch({ groundColor: e.target.value })}
                      className="h-5 w-full cursor-pointer rounded border border-[#232D3F] bg-transparent"
                    />
                  </label>
                  <label className="flex flex-col items-center gap-1 rounded border border-[#232D3F] bg-[#131924] p-1.5 text-slate-300">
                    <span>Fog</span>
                    <input
                      type="color"
                      aria-label="Fog Color"
                      value={lighting.fogColor}
                      onChange={(e) => patch({ fogColor: e.target.value })}
                      className="h-5 w-full cursor-pointer rounded border border-[#232D3F] bg-transparent"
                    />
                  </label>
                </div>
                <LightingSlider
                  label="Sky / Bounce Fill Strength"
                  tip="Hemisphere fill light from sky above and street bounce below."
                  value={lighting.hemiIntensity}
                  min={0}
                  max={2.4}
                  step={0.05}
                  onChange={(v) => patch({ hemiIntensity: v })}
                />
                <LightingSlider
                  label="Ambient Shadow Lift"
                  tip="Keeps dark corners readable with zero crushed pitch-black areas."
                  value={lighting.ambientIntensity}
                  min={0}
                  max={1.2}
                  step={0.02}
                  onChange={(v) => patch({ ambientIntensity: v })}
                />
                <LightingSlider
                  label="Environment Reflection Strength"
                  tip="Controls specular sky/street reflections on glass, metal, and bottles."
                  value={lighting.envIntensity}
                  min={0}
                  max={2}
                  step={0.05}
                  onChange={(v) => patch({ envIntensity: v })}
                />
                <div className="grid grid-cols-2 gap-2">
                  <LightingSlider
                    label="Fog Start"
                    tip="Distance in meters where distant haze begins."
                    value={lighting.fogNear}
                    min={4}
                    max={45}
                    step={1}
                    unit="m"
                    onChange={(v) => patch({ fogNear: v })}
                  />
                  <LightingSlider
                    label="Fog End"
                    tip="Distance in meters where background fully blends into fog."
                    value={lighting.fogFar}
                    min={18}
                    max={140}
                    step={2}
                    unit="m"
                    onChange={(v) => patch({ fogFar: v })}
                  />
                </div>
              </div>
            )}
          </div>

          {/* 3. Practical Lights */}
          <div className="rounded-md border border-[#232D3F] bg-[#0B0F17]">
            <button
              type="button"
              onClick={() => toggleSection('practicals')}
              className="flex w-full items-center justify-between px-3 py-2 text-xs font-medium text-slate-200 hover:text-white"
            >
              <span className="flex items-center gap-1.5">
                {openSection === 'practicals' ? (
                  <ChevronDown className="h-3.5 w-3.5 text-amber-400" />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                )}
                <Lightbulb className="h-3.5 w-3.5 text-amber-300" />
                <span>Practical Lamps &amp; Signs</span>
              </span>
              <span className="font-mono text-[10px] text-slate-500">
                {lighting.practicals.filter((p) => p.enabled).length}/
                {lighting.practicals.length} on
              </span>
            </button>
            {openSection === 'practicals' && (
              <div className="space-y-2.5 border-t border-[#1E2736] px-3 py-3">
                {lighting.practicals.map((lamp) => (
                  <div
                    key={lamp.id}
                    className="space-y-2 rounded border border-[#232D3F] bg-[#131924] p-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <label className="flex items-center gap-2 text-xs font-medium text-slate-200">
                        <input
                          type="checkbox"
                          checked={lamp.enabled}
                          onChange={(e) =>
                            updatePractical(lamp.id, {
                              enabled: e.target.checked,
                            })
                          }
                          className="accent-amber-500"
                        />
                        <span className="truncate">{lamp.name}</span>
                      </label>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="color"
                          aria-label={`${lamp.name} color`}
                          value={lamp.color}
                          onChange={(e) =>
                            updatePractical(lamp.id, { color: e.target.value })
                          }
                          className="h-5 w-6 cursor-pointer rounded border border-[#232D3F] bg-transparent"
                        />
                        <button
                          type="button"
                          aria-label={`Remove ${lamp.name}`}
                          onClick={() => removePractical(lamp.id)}
                          className="rounded p-1 text-slate-400 hover:text-rose-300"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                    <LightingSlider
                      label="Brightness"
                      tip="Keep practical lamps balanced so they never blow out into glowing hotspots."
                      value={lamp.intensity}
                      min={0}
                      max={6}
                      step={0.1}
                      onChange={(v) =>
                        updatePractical(lamp.id, { intensity: v })
                      }
                    />
                    <LightingSlider
                      label="Reach Distance"
                      tip="Falloff radius in meters."
                      value={lamp.distance}
                      min={1.5}
                      max={18}
                      step={0.5}
                      unit="m"
                      onChange={(v) =>
                        updatePractical(lamp.id, { distance: v })
                      }
                    />
                    <div className="grid grid-cols-3 gap-1 text-[10px]">
                      {(['X', 'Y', 'Z'] as const).map((axis, idx) => (
                        <label
                          key={axis}
                          className="flex items-center gap-1 rounded border border-[#232D3F] bg-[#0B0F17] px-1.5 py-0.5 text-slate-400"
                        >
                          <span>{axis}</span>
                          <input
                            type="number"
                            step={0.2}
                            value={Number(lamp.pos[idx].toFixed(1))}
                            onChange={(e) => {
                              const n = Number(e.target.value);
                              if (!Number.isFinite(n)) return;
                              const pos: [number, number, number] = [
                                ...lamp.pos,
                              ];
                              pos[idx] = n;
                              updatePractical(lamp.id, { pos });
                            }}
                            className="w-full bg-transparent font-mono text-slate-100 focus:outline-none tabular-nums"
                          />
                        </label>
                      ))}
                    </div>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={addPractical}
                  className="flex w-full items-center justify-center gap-1.5 rounded border border-dashed border-[#232D3F] bg-[#131924] px-2.5 py-1.5 text-[11px] font-medium text-slate-300 hover:border-amber-500/60 hover:text-amber-300"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Scene Lamp</span>
                </button>
              </div>
            )}
          </div>

          {/* 4. Bloom & Rick's Clips Color Grade */}
          <div className="rounded-md border border-[#232D3F] bg-[#0B0F17]">
            <button
              type="button"
              onClick={() => toggleSection('grade')}
              className="flex w-full items-center justify-between px-3 py-2 text-xs font-medium text-slate-200 hover:text-white"
            >
              <span className="flex items-center gap-1.5">
                {openSection === 'grade' ? (
                  <ChevronDown className="h-3.5 w-3.5 text-amber-400" />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                )}
                <Sparkles className="h-3.5 w-3.5 text-violet-400" />
                <span>Bloom &amp; Film Color Grade</span>
              </span>
            </button>
            {openSection === 'grade' && (
              <div className="space-y-2.5 border-t border-[#1E2736] px-3 py-3">
                <LightingSlider
                  label="Bloom Threshold"
                  tip="Keep >= 0.96 so only true highlights bloom without glowing orange blobs."
                  value={lighting.bloomThreshold}
                  min={0.85}
                  max={1.2}
                  step={0.01}
                  onChange={(v) => patch({ bloomThreshold: v })}
                />
                <LightingSlider
                  label="Bloom Strength"
                  tip="Rick's Clips sweet spot is 0.34 - 0.44 for subtle, crisp halation."
                  value={lighting.bloomStrength}
                  min={0}
                  max={1.2}
                  step={0.02}
                  onChange={(v) => patch({ bloomStrength: v })}
                />
                <LightingSlider
                  label="Bloom Spread Radius"
                  tip="Controls width of soft highlight glow."
                  value={lighting.bloomRadius}
                  min={0}
                  max={1.2}
                  step={0.05}
                  onChange={(v) => patch({ bloomRadius: v })}
                />
                <LightingSlider
                  label="Black Floor Lift (anti-crush)"
                  tip="Keeps deepest shadows >= 0.05 luminance so alley details stay readable."
                  value={lighting.blackLift}
                  min={0.04}
                  max={0.18}
                  step={0.005}
                  onChange={(v) => patch({ blackLift: v })}
                />
                <LightingSlider
                  label="Color Saturation"
                  tip="Richness of set colors and signage."
                  value={lighting.saturation}
                  min={0.5}
                  max={1.4}
                  step={0.02}
                  onChange={(v) => patch({ saturation: v })}
                />
                <LightingSlider
                  label="Contrast"
                  tip="Overall midtone punch."
                  value={lighting.contrast}
                  min={0.75}
                  max={1.35}
                  step={0.02}
                  onChange={(v) => patch({ contrast: v })}
                />
                <LightingSlider
                  label="Edge Vignette"
                  tip="Subtle corner darkening to focus the eye on your characters."
                  value={lighting.vignette}
                  min={0}
                  max={0.55}
                  step={0.02}
                  onChange={(v) => patch({ vignette: v })}
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Save Lighting Footer */}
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
          <span>
            {hasUnsavedEdits ? 'Save Lighting & Set' : 'Lighting Saved'}
          </span>
        </button>
      </div>
    </div>
  );
};

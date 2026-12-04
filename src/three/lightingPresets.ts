// Calibrated Rick's Clips 5 Time-of-Day Lighting Presets (derived from 16,276 reference frames)
// + spherical sun conversion + pure Rick's Clips Lighting Meter evaluator.
import type {
  LightingMeterReading,
  SceneLightingConfig,
  SceneLightingPresetId,
} from '../types/studio';

export interface LightingPresetMeta {
  id: Exclude<SceneLightingPresetId, 'custom'>;
  label: string;
  shortLabel: string;
  description: string;
  targetLuma: string;
  swatchKey: string;
  swatchShadow: string;
  config: Omit<SceneLightingConfig, 'practicals'>;
}

export const RICKS_CLIPS_PRESETS: Record<
  Exclude<SceneLightingPresetId, 'custom'>,
  LightingPresetMeta
> = {
  bright_noon: {
    id: 'bright_noon',
    label: 'Bright Noon',
    shortLabel: 'Noon',
    description: 'Clean neutral-white daylight with cool periwinkle shadows and open visibility.',
    targetLuma: '0.67',
    swatchKey: '#f2f0f0',
    swatchShadow: '#3d4257',
    config: {
      presetId: 'bright_noon',
      sunAzimuth: 38,
      sunElevation: 62,
      sunColor: '#f2f0f0',
      sunIntensity: 1.55,
      shadowRadius: 5,
      shadowBias: -0.0004,
      shadowStrength: 0.72,
      skyColor: '#d9ecff',
      groundColor: '#565d78',
      hemiIntensity: 1.18,
      ambientIntensity: 0.34,
      fogColor: '#c9d7e8',
      fogNear: 32,
      fogFar: 120,
      envIntensity: 0.82,
      bloomThreshold: 1.12,
      bloomStrength: 0.18,
      bloomRadius: 0.32,
      vignette: 0.04,
      saturation: 1.02,
      contrast: 1.03,
      blackLift: 0.06,
      shadowTintRgb: [0.95, 0.97, 1.06],
      highlightTintRgb: [1.01, 1.0, 1.0],
    },
  },
  standard_day: {
    id: 'standard_day',
    label: 'Standard Day / Lit Indoor',
    shortLabel: 'Day / Indoor',
    description: 'Balanced daylight key with muted plum-lilac shadows and soft practical accents.',
    targetLuma: '0.51',
    swatchKey: '#d6d6d9',
    swatchShadow: '#382b42',
    config: {
      presetId: 'standard_day',
      sunAzimuth: 48,
      sunElevation: 44,
      sunColor: '#d6d6d9',
      sunIntensity: 1.32,
      shadowRadius: 6,
      shadowBias: -0.0004,
      shadowStrength: 0.78,
      skyColor: '#c2d8f0',
      groundColor: '#4a3a58',
      hemiIntensity: 0.96,
      ambientIntensity: 0.28,
      fogColor: '#8d92aa',
      fogNear: 28,
      fogFar: 105,
      envIntensity: 0.74,
      bloomThreshold: 1.12,
      bloomStrength: 0.20,
      bloomRadius: 0.34,
      vignette: 0.11,
      saturation: 1.03,
      contrast: 1.04,
      blackLift: 0.06,
      shadowTintRgb: [0.98, 0.93, 1.05],
      highlightTintRgb: [1.02, 1.01, 1.0],
    },
  },
  golden_sunset: {
    id: 'golden_sunset',
    label: 'Golden Sunset / Sunrise',
    shortLabel: 'Sunset',
    description: 'Warm golden-peach directional sun paired with warm mulberry-plum shadows.',
    targetLuma: '0.53',
    swatchKey: '#edd4b0',
    swatchShadow: '#422e33',
    config: {
      presetId: 'golden_sunset',
      sunAzimuth: 64,
      sunElevation: 24,
      sunColor: '#edd4b0',
      sunIntensity: 1.48,
      shadowRadius: 7,
      shadowBias: -0.0004,
      shadowStrength: 0.82,
      skyColor: '#e8b384',
      groundColor: '#543942',
      hemiIntensity: 0.92,
      ambientIntensity: 0.26,
      fogColor: '#987274',
      fogNear: 28,
      fogFar: 105,
      envIntensity: 0.78,
      bloomThreshold: 1.10,
      bloomStrength: 0.22,
      bloomRadius: 0.36,
      vignette: 0.15,
      saturation: 1.08,
      contrast: 1.05,
      blackLift: 0.06,
      shadowTintRgb: [1.03, 0.92, 0.96],
      highlightTintRgb: [1.06, 0.99, 0.91],
    },
  },
  evening_dusk: {
    id: 'evening_dusk',
    label: 'Evening / Cool Dusk',
    shortLabel: 'Cool Dusk',
    description: 'Twilight lavender-blue key with lifted slate-indigo shadows and crisp sign glow.',
    targetLuma: '0.35',
    swatchKey: '#ada8cc',
    swatchShadow: '#1f1f3d',
    config: {
      presetId: 'evening_dusk',
      sunAzimuth: 132,
      sunElevation: 32,
      sunColor: '#ada8cc',
      sunIntensity: 0.98,
      shadowRadius: 8,
      shadowBias: -0.0005,
      shadowStrength: 0.84,
      skyColor: '#485a94',
      groundColor: '#292948',
      hemiIntensity: 0.84,
      ambientIntensity: 0.24,
      fogColor: '#162044',
      fogNear: 28,
      fogFar: 110,
      envIntensity: 0.68,
      bloomThreshold: 1.10,
      bloomStrength: 0.22,
      bloomRadius: 0.36,
      vignette: 0.24,
      saturation: 1.05,
      contrast: 1.06,
      blackLift: 0.065,
      shadowTintRgb: [0.92, 0.93, 1.12],
      highlightTintRgb: [0.99, 0.98, 1.04],
    },
  },
  night_dark: {
    id: 'night_dark',
    label: 'Night / Dark Alley',
    shortLabel: 'Night',
    description: 'Moonlight lavender rim with lifted midnight violet shadows (never crushed black).',
    targetLuma: '0.22',
    swatchKey: '#8c7594',
    swatchShadow: '#14122e',
    config: {
      presetId: 'night_dark',
      sunAzimuth: 148,
      sunElevation: 36,
      sunColor: '#8c7594',
      sunIntensity: 0.78,
      shadowRadius: 9,
      shadowBias: -0.0005,
      shadowStrength: 0.86,
      skyColor: '#2e3866',
      groundColor: '#1f1b38',
      hemiIntensity: 0.68,
      ambientIntensity: 0.22,
      fogColor: '#121836',
      fogNear: 26,
      fogFar: 100,
      envIntensity: 0.62,
      bloomThreshold: 1.08,
      bloomStrength: 0.24,
      bloomRadius: 0.38,
      vignette: 0.32,
      saturation: 1.06,
      contrast: 1.05,
      blackLift: 0.07,
      shadowTintRgb: [0.91, 0.89, 1.16],
      highlightTintRgb: [1.0, 0.95, 1.05],
    },
  },
};

export const RICKS_CLIPS_PRESET_LIST: LightingPresetMeta[] = [
  RICKS_CLIPS_PRESETS.bright_noon,
  RICKS_CLIPS_PRESETS.standard_day,
  RICKS_CLIPS_PRESETS.golden_sunset,
  RICKS_CLIPS_PRESETS.evening_dusk,
  RICKS_CLIPS_PRESETS.night_dark,
];

export function defaultPresetForTod(
  tod: 'day' | 'golden' | 'workshop',
  isTokyoAlley = false,
): Exclude<SceneLightingPresetId, 'custom'> {
  if (isTokyoAlley) return 'evening_dusk';
  if (tod === 'golden') return 'golden_sunset';
  if (tod === 'workshop') return 'standard_day';
  return 'standard_day';
}

const DEFAULT_PRACTICAL_LIGHTS: SceneLightingConfig['practicals'] = [
  {
    id: 'counter_lamp',
    name: 'Exchange Counter Lamp',
    enabled: true,
    pos: [0.0, 2.25, -1.65],
    color: '#ffd08a',
    intensity: 1.55,
    distance: 6.5,
  },
  {
    id: 'alley_sign',
    name: 'Alley Neon Sign',
    enabled: true,
    pos: [2.1, 2.6, -0.4],
    color: '#ff9058',
    intensity: 0.95,
    distance: 5.5,
  },
];

export function createLightingConfig(
  presetId: Exclude<SceneLightingPresetId, 'custom'> = 'standard_day',
  practicals?: SceneLightingConfig['practicals'],
): SceneLightingConfig {
  const base = RICKS_CLIPS_PRESETS[presetId].config;
  const sourcePracticals =
    practicals !== undefined ? practicals : DEFAULT_PRACTICAL_LIGHTS;
  return {
    ...base,
    shadowTintRgb: [...base.shadowTintRgb] as [number, number, number],
    highlightTintRgb: [...base.highlightTintRgb] as [number, number, number],
    practicals: sourcePracticals.map((p) => ({
      ...p,
      pos: [...p.pos] as [number, number, number],
    })),
  };
}

/** Converts Sun Azimuth (0..360 deg) and Elevation (5..85 deg) to Cartesian position on a sphere of given radius. */
export function sunSphericalToCartesian(
  azimuthDeg: number,
  elevationDeg: number,
  radius = 18,
): [number, number, number] {
  const az = (azimuthDeg * Math.PI) / 180;
  const el = (Math.max(5, Math.min(85, elevationDeg)) * Math.PI) / 180;
  const horiz = Math.cos(el) * radius;
  return [
    Math.sin(az) * horiz,
    Math.sin(el) * radius,
    Math.cos(az) * horiz,
  ];
}

/**
 * Pure Rick's Clips Lighting Meter evaluator.
 * Samples an RGBA pixel buffer (0..255) and measures Mean Luminance, Highlight Halo (>0.90) %,
 * and Crushed Black (<0.05) % against Rick's Clips target calibration bounds.
 */
export function evaluateLightingMeter(
  rgba: Uint8Array | Uint8ClampedArray,
  width: number,
  height: number,
): LightingMeterReading {
  const totalPixels = Math.max(1, Math.min(Math.floor(rgba.length / 4), width * height));
  let lumaSum = 0;
  let haloCount = 0;
  let crushedCount = 0;

  for (let i = 0; i < totalPixels; i++) {
    const o = i * 4;
    const r = rgba[o] / 255;
    const g = rgba[o + 1] / 255;
    const b = rgba[o + 2] / 255;
    const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    lumaSum += lum;
    if (lum > 0.9) haloCount++;
    if (lum < 0.05) crushedCount++;
  }

  const meanLuma = lumaSum / totalPixels;
  const halo90Pct = (haloCount / totalPixels) * 100;
  const crushedBlackPct = (crushedCount / totalPixels) * 100;

  return {
    meanLuma: Number(meanLuma.toFixed(3)),
    halo90Pct: Number(halo90Pct.toFixed(2)),
    crushedBlackPct: Number(crushedBlackPct.toFixed(2)),
    lumaStatus: meanLuma >= 0.16 && meanLuma <= 0.76 ? 'good' : 'warn',
    haloStatus: halo90Pct <= 6.5 ? 'good' : 'warn',
    blackStatus: crushedBlackPct <= 4.0 ? 'good' : 'warn',
  };
}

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
    description: 'Grounded neutral-warm indoor / daylight key with clean stone whites, rich wood midtones, and zero yellow tint.',
    targetLuma: '0.62',
    swatchKey: '#faf6ee',
    swatchShadow: '#765c4a',
    config: {
      presetId: 'standard_day',
      sunAzimuth: 42,
      sunElevation: 56,
      sunColor: '#faf6ee',
      sunIntensity: 1.32,
      shadowRadius: 6,
      shadowBias: -0.0004,
      shadowStrength: 0.72,
      skyColor: '#ebe6de',
      groundColor: '#765c4a',
      hemiIntensity: 0.90,
      ambientIntensity: 0.26,
      fogColor: '#d8ceb9',
      fogNear: 34,
      fogFar: 120,
      envIntensity: 0.62,
      bloomThreshold: 1.12,
      bloomStrength: 0.16,
      bloomRadius: 0.32,
      vignette: 0.09,
      saturation: 1.03,
      contrast: 1.04,
      blackLift: 0.05,
      shadowTintRgb: [0.98, 0.95, 0.94],
      highlightTintRgb: [1.01, 1.00, 0.98],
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
    label: 'Evening / Neon Twilight',
    shortLabel: 'Neon Dusk',
    description: 'Cobalt-indigo twilight (#0c2050->#1b3c79), lifted blue shadows (#0e1533) & rich neon chroma.',
    targetLuma: '0.27',
    swatchKey: '#d29da6',
    swatchShadow: '#0e1533',
    config: {
      presetId: 'evening_dusk',
      sunAzimuth: 138,
      sunElevation: 34,
      sunColor: '#c2b6e8',
      sunIntensity: 0.94,
      shadowRadius: 8,
      shadowBias: -0.0005,
      shadowStrength: 0.82,
      skyColor: '#3658a6',
      groundColor: '#261a44',
      hemiIntensity: 0.92,
      ambientIntensity: 0.28,
      fogColor: '#16295c',
      fogNear: 28,
      fogFar: 112,
      envIntensity: 0.82,
      bloomThreshold: 1.06,
      bloomStrength: 0.26,
      bloomRadius: 0.40,
      vignette: 0.18,
      saturation: 1.16,
      contrast: 1.06,
      blackLift: 0.055,
      shadowTintRgb: [0.84, 0.88, 1.18],
      highlightTintRgb: [1.06, 0.96, 1.00],
    },
  },
  night_dark: {
    id: 'night_dark',
    label: 'Night / Dark Alley',
    shortLabel: 'Night',
    description: 'Deep purple-indigo alley (#1d142b) with vibrant magenta/amber practical bounce (Luma ~0.22).',
    targetLuma: '0.22',
    swatchKey: '#8e6488',
    swatchShadow: '#1d142b',
    config: {
      presetId: 'night_dark',
      sunAzimuth: 148,
      sunElevation: 36,
      sunColor: '#a288c4',
      sunIntensity: 0.80,
      shadowRadius: 9,
      shadowBias: -0.0005,
      shadowStrength: 0.84,
      skyColor: '#2a3d7a',
      groundColor: '#281846',
      hemiIntensity: 0.76,
      ambientIntensity: 0.24,
      fogColor: '#121d44',
      fogNear: 26,
      fogFar: 102,
      envIntensity: 0.74,
      bloomThreshold: 1.05,
      bloomStrength: 0.26,
      bloomRadius: 0.40,
      vignette: 0.24,
      saturation: 1.15,
      contrast: 1.05,
      blackLift: 0.06,
      shadowTintRgb: [0.90, 0.84, 1.18],
      highlightTintRgb: [1.04, 0.92, 1.04],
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
  isInteriorShot = false,
): Exclude<SceneLightingPresetId, 'custom'> {
  if (isInteriorShot) return 'standard_day';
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

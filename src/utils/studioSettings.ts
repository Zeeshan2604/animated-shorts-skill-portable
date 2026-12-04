// Client-side Studio Settings persistence & 15-step Onboarding Tutorial state helpers.
import type { StudioSettings } from '../types/studio';

const SETTINGS_STORAGE_KEY = 'animatedshorts.studio.settings.v1';
const TUTORIAL_SEEN_KEY = 'studio.tutorialSeen';

export const DEFAULT_STUDIO_SETTINGS: StudioSettings = {
  geminiModel: 'gemini-2.5-flash',
  geminiApiKeyOverride: '',
  openaiApiKey: '',
  whisperBin: 'whisper',
  whisperModel: 'base.en',
  useGeminiAudioFallback: true,
  gridMoveSnap: 0.1,
  gridRotSnapDeg: 15,
  exportFps: 30,
  exportResolution: '1080x1920',
  showLightingMeter: false,
  showCaptions: true,
};

export function loadStudioSettings(): StudioSettings {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { ...DEFAULT_STUDIO_SETTINGS };
    }
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STUDIO_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<StudioSettings>;
    return {
      ...DEFAULT_STUDIO_SETTINGS,
      ...parsed,
      gridMoveSnap:
        typeof parsed.gridMoveSnap === 'number' && parsed.gridMoveSnap > 0
          ? parsed.gridMoveSnap
          : DEFAULT_STUDIO_SETTINGS.gridMoveSnap,
      gridRotSnapDeg:
        typeof parsed.gridRotSnapDeg === 'number' && parsed.gridRotSnapDeg > 0
          ? parsed.gridRotSnapDeg
          : DEFAULT_STUDIO_SETTINGS.gridRotSnapDeg,
    };
  } catch {
    return { ...DEFAULT_STUDIO_SETTINGS };
  }
}

export function saveStudioSettings(settings: StudioSettings): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    }
  } catch {
    // ignore storage quota errors
  }
}

export function isTutorialSeen(): boolean {
  try {
    if (typeof window === 'undefined') return true;
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') return true;
    return window.localStorage.getItem(TUTORIAL_SEEN_KEY) === 'true';
  } catch {
    return true;
  }
}

export function markTutorialSeen(): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(TUTORIAL_SEEN_KEY, 'true');
    }
  } catch {
    // ignore
  }
}

export function resetTutorialSeen(): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(TUTORIAL_SEEN_KEY);
    }
  } catch {
    // ignore
  }
}

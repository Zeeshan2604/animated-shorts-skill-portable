// MOTION CALIBRATION: one walk, one talk, one sprint, one bounce. Rendered and measured with scripts/motion_stats.py
// against Rick's numbers (references/10_STYLE_CONTRACT.md section 6). Not a story.
export const FPS = 30;
export const OLD_TOTAL = 420;
export const WORDS: [string, number, number][] = [['This', 4.2, 4.5], ['is', 4.5, 4.7], ['how', 4.7, 5.0], ['we', 5.0, 5.2], ['talk', 5.2, 5.7], ['on', 5.7, 5.9], ['camera,', 5.9, 6.6], ['all', 6.8, 7.1], ['day.', 7.1, 7.8]];
export const CAPS: [number, number][] = [[0, 2], [3, 4], [5, 6], [7, 8]];
export const SHOT_START: Record<string, number> = {walk: 0, talk: 120, run: 240, bounce: 330};
export const SHOT_REAL: Record<string, number> = {walk: 0, talk: 4, run: 8, bounce: 11};
export const WORDS_REAL = WORDS;
export const END_REAL = 14.0;
export const VOICE_END = 14.0;
export const WARP: [number, number][] = [[0, 0], [14, 14]];
export const warp = (t: number) => t;

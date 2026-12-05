// WORLD ENGINE demo timeline (placeholder words, no voice yet).
export const FPS = 30;
export const OLD_TOTAL = 180;
export const WORDS: [string, number, number][] = [['Then', 0.2, 0.45], ['you', 0.45, 0.6], ['trade', 0.6, 0.95], ['your', 0.95, 1.1], ['balls', 1.1, 1.5], ['for', 1.5, 1.65], ['prizes.', 1.65, 2.3],
  ['Cookies,', 3.0, 3.5], ['shampoo,', 3.6, 4.2], ['tokens.', 4.4, 5.2]];
export const CAPS: [number, number][] = [[0, 2], [3, 4], [5, 6], [7, 7], [8, 8], [9, 9]];
export const SHOT_START: Record<string, number> = {wide: 0, close: 84};
export const SHOT_REAL: Record<string, number> = {wide: 0, close: 2.8};
export const WORDS_REAL = WORDS;
export const END_REAL = 6.0;
export const VOICE_END = 6.0;
export const WARP: [number, number][] = [[0, 0], [6, 6]];
export const warp = (t: number) => t;

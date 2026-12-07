// Set-verification timeline: 5 shots touring every zone & prop group (voiceover will be added after set approval).
export const FPS = 30;
export const OLD_TOTAL = 450;
export const WORDS: [string, number, number][] = [
  ['RAF', 0.2, 0.7], ['Command', 0.7, 1.3], ['Room.', 1.3, 2.2],
  ['Supertanker', 3.2, 4.0], ['on', 4.0, 4.2], ['the', 4.2, 4.5], ['reef.', 4.5, 5.2],
  ['Snapping', 6.2, 6.9], ['booms', 6.9, 7.5], ['and', 7.5, 7.8], ['sludge.', 7.8, 8.5],
  ['Air', 9.2, 9.7], ['strike', 9.7, 10.3], ['and', 10.3, 10.6], ['fireballs.', 10.6, 11.5],
  ['Active', 12.2, 12.9], ['seabed', 12.9, 13.6], ['minefield.', 13.6, 14.5],
];
export const CAPS: [number, number][] = [[0, 2], [3, 6], [7, 10], [11, 14], [15, 17]];
export const SHOT_START: Record<string, number> = {
  raf_hq: 0,
  coast_spill: 90,
  booms_vacuum: 180,
  airstrike: 270,
  seabed: 360,
};
export const SHOT_REAL: Record<string, number> = {
  raf_hq: 0,
  coast_spill: 3.0,
  booms_vacuum: 6.0,
  airstrike: 9.0,
  seabed: 12.0,
};
export const WORDS_REAL = WORDS;
export const END_REAL = 15.0;
export const VOICE_END = 15.0;
export const WARP: [number, number][] = [[0, 0], [15, 15]];
export const warp = (t: number) => t;


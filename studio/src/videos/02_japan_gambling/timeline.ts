// Reference showcase timeline: The Window That Breaks Japan's Gambling Law (5 iconic scenes, 20.5s @ 30fps)
export const FPS = 30;
export const OLD_TOTAL = 615;
export const WORDS: [string, number, number][] = [
  ['Gambling', 0.15, 0.65],
  ['is', 0.68, 0.86],
  ['illegal', 0.90, 1.42],
  ['in', 1.46, 1.62],
  ['Japan.', 1.66, 2.35],
  ['Yet', 3.65, 3.92],
  ["there's", 3.96, 4.30],
  ['a', 4.34, 4.46],
  ['gambling', 4.50, 5.00],
  ['hall', 5.04, 5.36],
  ['on', 5.40, 5.56],
  ['almost', 5.60, 6.02],
  ['every', 6.06, 6.40],
  ['street.', 6.44, 6.95],
  ['Inside,', 7.45, 7.98],
  ['thousands', 8.05, 8.62],
  ['of', 8.66, 8.80],
  ['machines', 8.84, 9.42],
  ['are', 9.46, 9.64],
  ['flashing', 9.68, 10.24],
  ['and', 10.28, 10.46],
  ['screaming.', 10.50, 11.15],
  ['Pick', 11.50, 11.82],
  ['cookies,', 11.86, 12.36],
  ['shampoo,', 12.46, 13.05],
  ['or', 13.15, 13.34],
  ['tiny', 13.38, 13.76],
  ['plastic', 13.80, 14.32],
  ['tokens.', 14.36, 15.05],
  ['He', 15.70, 15.90],
  ['slides', 15.94, 16.38],
  ['tokens', 16.42, 16.86],
  ['through,', 16.90, 17.34],
  ['gets', 17.45, 17.78],
  ['cash,', 17.82, 18.28],
  ['and', 18.40, 18.60],
  ['nobody', 18.64, 19.16],
  ['gambled.', 19.20, 19.95],
];
export const CAPS: [number, number][] = [
  [0, 1],
  [2, 4],
  [5, 7],
  [8, 9],
  [10, 13],
  [14, 15],
  [16, 18],
  [19, 21],
  [22, 23],
  [24, 24],
  [25, 28],
  [29, 32],
  [33, 34],
  [35, 37],
];
export const SHOT_START: Record<string, number> = {
  alley_intro: 0,
  neon_street: 108,
  parlor_aisle: 222,
  prize_counter: 342,
  secret_window: 468,
};
export const SHOT_REAL: Record<string, number> = {
  alley_intro: 0.0,
  neon_street: 3.6,
  parlor_aisle: 7.4,
  prize_counter: 11.4,
  secret_window: 15.6,
};
export const WORDS_REAL: [string, number, number][] = WORDS;
export const END_REAL = 20.5;
export const VOICE_END = 20.1;
export const WARP: [number, number][] = [[0, 0], [20.5, 20.5]];
export const warp = (t: number) => t;

// Timeline for 05_fake_atm — Scene 1 (`mall_rollin`, 0..8s) + Scene 2 (`garage_reprogram`, `manager_entrance`, 8..18s)
// + Scene 3 (`no_bank_link`, `starter_cash`, `card_line`, 18..34s).
export const FPS = 30;
export const OLD_TOTAL = 1020;
export const WORDS: [string, number, number][] = [
  // Scene 1: mall_rollin (0.0s..8.0s)
  ['Three', 0.15, 0.501],
  ['men', 0.541, 0.752],
  ['wheeled', 0.792, 1.283],
  ['a', 1.323, 1.503],
  ['fake', 1.543, 1.824],
  ['ATM', 1.864, 2.075],
  ['into', 2.115, 2.396],
  ['a', 2.436, 2.616],
  ['crowded', 2.656, 3.147],
  ['shopping', 3.187, 3.748],
  ['mall,', 3.788, 4.139],
  ['and', 4.279, 4.49],
  ['nobody', 4.53, 4.951],
  ['stopped', 4.991, 5.482],
  ['them', 5.522, 5.803],
  ['for', 5.843, 6.054],
  ['sixteen', 6.094, 6.585],
  ['days.', 6.625, 6.976],

  // Scene 2A: garage_reprogram (8.0s..13.5s)
  ['They', 8.15, 8.39],
  ['bought', 8.43, 8.74],
  ['a', 8.77, 8.91],
  ['real', 8.95, 9.24],
  ['cash', 9.28, 9.57],
  ['machine', 9.61, 10.02],
  ['on', 10.06, 10.22],
  ['credit,', 10.26, 10.68],
  ['reprogrammed', 10.82, 11.42],
  ['it', 11.46, 11.61],
  ['themselves,', 11.65, 12.16],
  ['and', 12.26, 12.42],
  ['dressed', 12.46, 12.78],
  ['like', 12.81, 12.99],
  ['bank', 13.02, 13.24],
  ['technicians.', 13.27, 13.48],

  // Scene 2B: manager_entrance (13.5s..18.0s)
  ['Mall', 13.66, 13.94],
  ['managers', 13.98, 14.48],
  ["didn't", 14.52, 14.88],
  ['blink—', 14.92, 15.36],
  ['they', 15.48, 15.72],
  ['pointed', 15.76, 16.18],
  ['straight', 16.22, 16.64],
  ['to', 16.68, 16.84],
  ['the', 16.88, 17.05],
  ['entrance.', 17.09, 17.64],

  // Scene 3A: no_bank_link (18.0s..21.0s)
  ['One', 18.12, 18.38],
  ['problem:', 18.42, 18.92],
  ['it', 19.04, 19.18],
  ["wasn't", 19.22, 19.56],
  ['connected', 19.6, 20.08],
  ['to', 20.12, 20.26],
  ['any', 20.3, 20.52],
  ['bank.', 20.56, 20.9],

  // Scene 3B: starter_cash (21.0s..25.0s)
  ['They', 21.14, 21.38],
  ['loaded', 21.42, 21.78],
  ['a', 21.82, 21.94],
  ['little', 21.98, 22.28],
  ['starter', 22.32, 22.68],
  ['cash', 22.72, 23.04],
  ['to', 23.08, 23.22],
  ['look', 23.26, 23.54],
  ['legit', 23.58, 23.94],
  ['and', 24.04, 24.22],
  ['waited.', 24.26, 24.78],

  // Scene 3C: card_line (25.0s..34.0s)
  ['One', 25.12, 25.34],
  ['shopper', 25.38, 25.78],
  ['slid', 25.82, 26.08],
  ['in', 26.12, 26.26],
  ['a', 26.3, 26.42],
  ['card.', 26.46, 26.82],
  ['Then', 26.98, 27.22],
  ['another.', 27.26, 27.72],
  ['Then', 27.88, 28.12],
  ['dozens', 28.16, 28.56],
  ['more.', 28.6, 29.02],
  ['Every', 29.2, 29.48],
  ['time', 29.52, 29.76],
  ['someone', 29.8, 30.16],
  ['typed', 30.2, 30.48],
  ['their', 30.52, 30.72],
  ['PIN,', 30.76, 31.08],
  ['it', 31.18, 31.3],
  ['spat', 31.34, 31.6],
  ['out', 31.64, 31.82],
  ['a', 31.86, 31.96],
  ['polite', 32.0, 32.34],
  ['slip:', 32.38, 32.64],
  ['"Transaction', 32.74, 33.12],
  ['could', 33.16, 33.36],
  ['not', 33.4, 33.58],
  ['be', 33.62, 33.74],
  ['processed."', 33.78, 33.96],
];
export const CAPS: [number, number][] = [
  // Scene 1
  [0, 2],
  [3, 5],
  [6, 8],
  [9, 10],
  [11, 13],
  [14, 16],
  [17, 17],
  // Scene 2A
  [18, 20],
  [21, 23],
  [24, 25],
  [26, 28],
  [29, 31],
  [32, 33],
  // Scene 2B
  [34, 36],
  [37, 39],
  [40, 43],
  // Scene 3A
  [44, 45],
  [46, 48],
  [49, 51],
  // Scene 3B
  [52, 54],
  [55, 57],
  [58, 60],
  [61, 62],
  // Scene 3C
  [63, 65],
  [66, 68],
  [69, 70],
  [71, 73],
  [74, 76],
  [77, 79],
  [80, 82],
  [83, 85],
  [86, 88],
  [89, 90],
];
export const SHOT_START: Record<string, number> = {
  mall_rollin: 0,
  garage_reprogram: 240,
  manager_entrance: 405,
  no_bank_link: 540,
  starter_cash: 630,
  card_line: 750,
};
export const SHOT_REAL: Record<string, number> = {
  mall_rollin: 0,
  garage_reprogram: 8.0,
  manager_entrance: 13.5,
  no_bank_link: 18.0,
  starter_cash: 21.0,
  card_line: 25.0,
};
export const WORDS_REAL: [string, number, number][] = WORDS;
export const END_REAL = 34.0;
export const VOICE_END = 34.0;
export const WARP: [number, number][] = [
  [0, 0],
  [8.0, 8.0],
  [13.5, 13.5],
  [18.0, 18.0],
  [21.0, 21.0],
  [25.0, 25.0],
  [34.0, 34.0],
];
export const warp = (t: number) => t;

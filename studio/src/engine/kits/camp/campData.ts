// 1810 French Military Field Camp layout (metres, cast scale ~1.34 m).
// Central action clearing around (0, 0, 0.4) with crates, mess table, campfire, tents, wagon, flagpole, and forest/mountain backdrop.
export type V3 = [number, number, number];
export type Box = [number, number, number, number, number, number, string]; // x0 x1 y0 y1 z0 z1 name

export const HERO_CRATE: V3 = [0.0, 0, 0.25];
export const HERO_CAN: V3 = [0.0, 0.56, 0.25];
export const MESS_TABLE: V3 = [-1.75, 0, -0.75];
export const CAMPFIRE: V3 = [1.95, 0, -0.6];
export const STUMP: V3 = [2.85, 0, -1.25];
export const TENT_MARCEL: V3 = [-3.6, 0, -3.1];
export const TENT_SUPPLY: V3 = [4.55, 0, -4.15];
export const WAGON: V3 = [4.75, 0, 0.75];
export const FLAGPOLE: V3 = [-1.4, 0, -4.4];
export const BARREL: V3 = [-2.85, 0, 0.65];
export const STOOL: V3 = [-0.95, 0, -0.55];
export const MUSKETS: V3 = [-4.65, 0, -1.65];

export const CAMP_SOLIDS: Box[] = [
  [-0.38, 0.38, 0, 0.56, -0.1, 0.6, 'hero crate'],
  [-0.95, -0.35, 0, 0.44, -0.35, 0.2, 'side crate L'],
  [0.32, 0.86, 0, 0.38, -0.45, 0.08, 'side crate R'],
  [-2.35, -1.15, 0, 0.85, -1.25, -0.25, 'mess table'],
  [1.35, 2.55, 0, 1.55, -1.2, 0.0, 'campfire cauldron'],
  [2.5, 3.25, 0, 0.75, -1.6, -0.9, 'chopping stump'],
  [-4.7, -2.5, 0, 1.85, -4.5, -1.7, 'marcel tent'],
  [2.9, 6.2, 0, 2.5, -5.75, -2.55, 'supply tent'],
  [3.75, 5.75, 0, 1.75, -0.2, 1.7, 'supply wagon'],
  [-3.15, -2.55, 0, 0.82, 0.35, 0.95, 'rain barrel'],
  [-4.95, -4.35, 0, 1.35, -1.95, -1.35, 'musket rack'],
  [-1.55, -1.25, 0, 4.2, -4.55, -4.25, 'flagpole'],
  [0.7, 1.0, 0, 2.3, -3.05, -2.75, 'lantern post R'],
  [-4.25, -3.95, 0, 2.3, 0.75, 1.05, 'lantern post L'],
];


// Suburb kit layout (metres, cast scale: characters ~1.34 m, doors 1.7 m). House fronts face +z; the street runs along x.
export type V3 = [number, number, number];
export type Box = [number, number, number, number, number, number, string];   // x0 x1 y0 y1 z0 z1 name

export const WALK_N = 8.6, CURB = 10.0, STREET_F = 17.8, WALK_F = 19.4;
export const STREET_Y = -0.1;
/** Gus's house: body x0..x1, front wall at z = 0, back at z = -7; walls 2.5 m; ridge along x */
export const HOUSE = {x0: -5, x1: 4.4, z0: -7, z1: 0, wall: 2.5, ridge: 4.0, eave: 0.35};
export const GARAGE = {x0: 4.4, x1: 8.4, z0: -6, z1: 0.4, wall: 2.3, ridge: 3.2};
export const DOOR = {x: -1.0, w: 0.85, h: 1.7};
export const KNOB: V3 = [DOOR.x + 0.29, 0.86, 0.1];
export const WINDOWS: [number, number, number, number][] = [[-3.3, 1.35, 1.0, 0.85], [1.6, 1.9, 1.05, 0.8]];   // x, w, h, sill
export const SOCKET: V3 = [HOUSE.x0 - 0.01, 0.42, -3.0];

/** vending machine: floor centre + yaw (front = local +z; PI = facing the house) */
export const VM = {p: [1.2, 0, 6.6] as V3, ry: Math.PI, W: 0.92, H: 1.72, D: 0.72};
/** machine-local point -> world */
export const vmW = (x: number, y: number, z: number): V3 => {
  const c = Math.cos(VM.ry), s = Math.sin(VM.ry); return [VM.p[0] + x * c + z * s, y, VM.p[2] - x * s + z * c];
};

/** the orange cord: machine side -> across the lawn -> behind the corner shrub -> along the side wall -> socket */
export const CORD: V3[] = [
  vmW(0.47, 0.13, -0.25), vmW(0.62, 0.025, -0.33), [-0.3, 0.025, 6.65], [-1.5, 0.025, 5.45], [-2.6, 0.025, 4.15], [-3.5, 0.025, 2.95], [-4.4, 0.025, 1.65],
  [-5.15, 0.025, 0.75], [-5.45, 0.025, -0.1], [-5.42, 0.025, -2.5], [-5.25, 0.2, -2.95], [SOCKET[0] - 0.07, SOCKET[1], SOCKET[2]],
];

export const SHRUBS: [number, number, number][] = [[-4.75, 0.8, 0.55], [-3.9, 0.55, 0.42], [-2.3, 0.5, 0.4], [0.3, 0.5, 0.42], [2.8, 0.55, 0.45], [3.8, 0.5, 0.38]];   // x, z, r
export const TREES: [number, number, number][] = [[-8.2, 4.5, 1.0], [11.2, 5.5, 1.15], [-13.5, 24.5, 1.1], [6.5, 24.8, 1.2], [21.5, 25, 1.0], [-25, 6, 1.2]];   // x, z, size
/** neighbour houses: x centre, z front, width, depth, facing (1 = +z, -1 = -z), wall colour, roof colour, door colour */
export const NEIGH: [number, number, number, number, 1 | -1, string, string, string][] = [
  [-17, 0.5, 8.5, 7, 1, '#e8b4a0', '#5a4a5e', '#2f6f73'], [18.5, 0.5, 9, 7, 1, '#a8c8dc', '#6b4a3a', '#c8432a'],
  [-13.5, 27, 8.5, 7, -1, '#d8dcb0', '#4a4a5e', '#c8432a'], [0, 27, 9, 7, -1, '#f2e3c0', '#7a3b22', '#2a5f9a'], [14.5, 27, 8.5, 7, -1, '#c4b0d0', '#4a4a5e', '#f2b234'],
  [-30, 0.5, 8.5, 7, 1, '#bcd4b8', '#5a4a5e', '#b2391f'], [31, 0.5, 8.5, 7, 1, '#f0c890', '#4a4a5e', '#2f6f73'],
];
export const HYDRANT: V3 = [-8.8, 0, 9.65];
export const LAMP: V3 = [9.6, 0, 9.75];
export const MAILBOX: V3 = [4.05, 0, 8.25];

/** opt-in row-house street: houses side by side on both sides (attached = shared walls, detached = 1.6 m gaps).
 *  Near side leaves the cord gap left of Gus's house (x < -6.6) and starts right of the garage (x > 9.4). Same format as NEIGH. */
export type RowKind = 'attached' | 'detached';
type NeighT = (typeof NEIGH)[number];
const ROW_COL: [string, string, string][] = [['#e8b4a0', '#5a4a5e', '#2f6f73'], ['#a8c8dc', '#6b4a3a', '#c8432a'], ['#d8dcb0', '#4a4a5e', '#c8432a'], ['#f2e3c0', '#7a3b22', '#2a5f9a'],
  ['#c4b0d0', '#4a4a5e', '#f2b234'], ['#bcd4b8', '#5a4a5e', '#b2391f'], ['#f0c890', '#4a4a5e', '#2f6f73'], ['#e6c4c4', '#6b4a3a', '#2a5f9a']];
export function rowHouses(kind: RowKind): NeighT[] {
  const w = 7.2, gap = kind === 'attached' ? 0 : 1.6, d = 7, o: NeighT[] = []; let k = 0;
  const put = (x: number, z: number, f: 1 | -1) => { const c = ROW_COL[k++ % ROW_COL.length]; o.push([x, z, w, d, f, c[0], c[1], c[2]]); };
  for (let i = 0; i < 4; i++) put(9.4 + gap + w / 2 + i * (w + gap), 0.5, 1);
  for (let i = 0; i < 4; i++) put(-6.6 - gap - w / 2 - i * (w + gap), 0.5, 1);
  for (let i = -4; i <= 4; i++) put(i * (w + gap), 27, -1);
  return o;
}

export function suburbSolids(row?: RowKind): Box[] {
  const H = HOUSE, G = GARAGE, o: Box[] = [
    [H.x0, H.x1, 0, H.ridge, H.z0, H.z1, 'house'], [G.x0, G.x1, 0, G.ridge, G.z0, G.z1, 'garage'],
    [VM.p[0] - VM.W / 2, VM.p[0] + VM.W / 2, 0, VM.H, VM.p[2] - VM.D / 2, VM.p[2] + VM.D / 2, 'machine'],
    [DOOR.x - 0.6, DOOR.x + 0.6, 0, 0.14, 0, 0.7, 'stoop'],
    [MAILBOX[0] - 0.15, MAILBOX[0] + 0.15, 0, 1.0, MAILBOX[2] - 0.25, MAILBOX[2] + 0.25, 'mailbox'],
    [HYDRANT[0] - 0.18, HYDRANT[0] + 0.18, 0, 0.62, HYDRANT[2] - 0.18, HYDRANT[2] + 0.18, 'hydrant'],
    [LAMP[0] - 0.15, LAMP[0] + 0.15, 0, 3.6, LAMP[2] - 0.15, LAMP[2] + 0.15, 'lamp'],
  ];
  for (const [x, z, r] of SHRUBS) o.push([x - r, x + r, 0, r * 1.5, z - r, z + r, 'shrub']);
  for (const [x, z, s] of TREES) o.push([x - 0.2 * s, x + 0.2 * s, 0, 4.5 * s, z - 0.2 * s, z + 0.2 * s, 'tree']);
  for (const [x, z, w, d, f] of row ? rowHouses(row) : NEIGH) o.push([x - w / 2, x + w / 2, 0, 4.2, f > 0 ? z - d : z, f > 0 ? z : z + d, 'neighbour house']);
  return o;
}

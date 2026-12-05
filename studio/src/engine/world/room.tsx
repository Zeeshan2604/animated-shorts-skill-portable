// ENGINE world/room: a whole interior from one data spec (shell + openings + trim + props + practicals + light preset).
// Replaces 1000-2000 hand-written lines per kit: a new location (pachinko hall, prize counter, office, cabin) is ~60 lines of data,
// and it renders in the real Remotion engine (not only in the app preview).
//   <Room spec={...} f={f} />    coordinates are room-local: x right, z toward the camera, y up, floor at y = 0, centre at spec.at
// Openings cut real holes (doors you can see through, windows with a painted view + light shaft).
import React, {useMemo} from 'react';
import * as THREE from 'three';
import type {V3} from '../core/clock';
import {at, rbox, block, plane, worldUV, tileOf, localUV, type Surf} from './geo';
import {Merged, Props, buildProp, type Part, type PropSpec} from './props';
import {Practicals, RoomLights, ROOM_LOOKS, type Practical, type RoomLook} from './light';

export type Wall = 'back' | 'left' | 'right' | 'front';
export type Opening = {wall: Wall; x: number; w: number; h: number; y?: number; kind?: 'window' | 'door' | 'arch' | 'hole'; view?: 'day' | 'night' | 'neon' | 'dark' | 'golden'; light?: boolean; frame?: Surf};
export type RoomSpec = {
  at?: V3; w: number; d: number; h: number;
  floor: Surf; walls: Surf | Partial<Record<Wall, Surf>>; ceiling?: Surf | null;
  wainscot?: {h: number; surf: Surf};         // lower-wall panelling
  trim?: Surf;                                  // baseboard / crown / opening frames
  beams?: {n: number; surf?: Surf; along?: 'x' | 'z'};
  open?: Wall[];                                // walls left out (default ['front'] so the camera can stand there)
  openings?: Opening[];
  props?: PropSpec[];                           // room-local positions
  lights?: Practical[];                         // room-local positions
  look?: keyof typeof ROOM_LOOKS | RoomLook;    // light preset (rendered by <Room> unless lights={false})
  thick?: number;
};

const T = 0.14;
/** wall rectangle pieces around the openings: wall runs along u in [0, L], height H; returns [u0, u1, y0, y1] pieces */
function cut(L: number, H: number, ops: Opening[]): [number, number, number, number][] {
  const os = ops.map((o) => ({u0: o.x - o.w / 2, u1: o.x + o.w / 2, y0: o.y ?? (o.kind === 'door' || o.kind === 'arch' ? 0 : 0.9), y1: (o.y ?? (o.kind === 'door' || o.kind === 'arch' ? 0 : 0.9)) + o.h})).sort((a, b) => a.u0 - b.u0);
  const out: [number, number, number, number][] = []; let u = 0;
  for (const o of os) { if (o.u0 > u) out.push([u, o.u0, 0, H]); if (o.y0 > 0) out.push([o.u0, o.u1, 0, o.y0]); if (o.y1 < H) out.push([o.u0, o.u1, o.y1, H]); u = Math.max(u, o.u1); }
  if (u < L) out.push([u, L, 0, H]); return out;
}

export function buildRoom(s: RoomSpec): Part[] {
  const {w, d, h} = s, th = s.thick ?? T, open = new Set(s.open ?? ['front']), out: Part[] = [], trim = s.trim ?? '#5a3424';
  const perWall = typeof s.walls === 'object' && ['back', 'left', 'right', 'front'].some((k) => k in (s.walls as object));
  const wallSurf = (k: Wall): Surf => (perWall ? (s.walls as any)[k] ?? (s.walls as any).back : s.walls) as Surf;
  out.push({g: block(w + 2 * th, 0.06, d + 2 * th, [0, -0.06, 0], 0.005), s: s.floor});
  if (s.ceiling) out.push({g: block(w + 2 * th, 0.08, d + 2 * th, [0, h, 0], 0.005), s: s.ceiling});
  const walls: [Wall, number, (u: number, y: number, du: number, dy: number) => [V3, V3, number]][] = [
    ['back', w, (u, y, du, dy) => [[-w / 2 + u + du / 2, y + dy / 2, -d / 2 - th / 2], [du, dy, th], 0]],
    ['front', w, (u, y, du, dy) => [[w / 2 - u - du / 2, y + dy / 2, d / 2 + th / 2], [du, dy, th], Math.PI]],
    ['left', d, (u, y, du, dy) => [[-w / 2 - th / 2, y + dy / 2, d / 2 - u - du / 2], [th, dy, du], Math.PI / 2]],
    ['right', d, (u, y, du, dy) => [[w / 2 + th / 2, y + dy / 2, -d / 2 + u + du / 2], [th, dy, du], -Math.PI / 2]],
  ];
  for (const [k, L, place] of walls) {
    if (open.has(k)) continue;
    const ops = (s.openings ?? []).filter((o) => o.wall === k).map((o) => ({...o, x: o.x + L / 2}));
    const ws = wallSurf(k);
    for (const [u0, u1, y0, y1] of cut(L, h, ops)) {
      if (u1 - u0 < 0.01 || y1 - y0 < 0.01) continue;
      const [p, sz] = place(u0, y0, u1 - u0, y1 - y0);
      out.push({g: at(rbox(sz[0], sz[1], sz[2], 0.004), p), s: ws});
      if (s.wainscot && y0 < s.wainscot.h) { const wh = Math.min(s.wainscot.h, y1) - y0; const [pw, szw] = place(u0, y0, u1 - u0, wh);
        const inward = k === 'back' ? [0, 0, th / 2 + 0.012] : k === 'front' ? [0, 0, -th / 2 - 0.012] : k === 'left' ? [th / 2 + 0.012, 0, 0] : [-th / 2 - 0.012, 0, 0];
        out.push({g: at(rbox(k === 'left' || k === 'right' ? 0.025 : szw[0], szw[1], k === 'left' || k === 'right' ? szw[2] : 0.025, 0.006), [pw[0] + inward[0], pw[1], pw[2] + inward[2]]), s: s.wainscot.surf});
        const [pr, szr] = place(u0, y0 + wh - 0.03, u1 - u0, 0.06);
        out.push({g: at(rbox(k === 'left' || k === 'right' ? 0.06 : szr[0], 0.06, k === 'left' || k === 'right' ? szr[2] : 0.06, 0.012), [pr[0] + inward[0] * 1.6, pr[1], pr[2] + inward[2] * 1.6]), s: trim});
      }
    }
    // baseboard + crown along the whole wall (inside face)
    for (const [y, hh] of [[0, 0.12], [h - 0.1, 0.1]] as [number, number][]) {
      const [p, sz] = place(0, y, L, hh), inw = k === 'back' ? [0, 0, th / 2 + 0.02] : k === 'front' ? [0, 0, -th / 2 - 0.02] : k === 'left' ? [th / 2 + 0.02, 0, 0] : [-th / 2 - 0.02, 0, 0];
      out.push({g: at(rbox(k === 'left' || k === 'right' ? 0.05 : sz[0], hh, k === 'left' || k === 'right' ? sz[2] : 0.05, 0.012), [p[0] + inw[0], p[1], p[2] + inw[2]]), s: trim});
    }
    // opening frames, sills, views, doors
    for (const o of ops) {
      const y0 = o.y ?? (o.kind === 'door' || o.kind === 'arch' ? 0 : 0.9), fr = o.frame ?? trim, f = 0.08;
      const pieces: [number, number, number, number][] = [[o.x - o.w / 2 - f, o.x - o.w / 2, y0, y0 + o.h + f], [o.x + o.w / 2, o.x + o.w / 2 + f, y0, y0 + o.h + f], [o.x - o.w / 2 - f, o.x + o.w / 2 + f, y0 + o.h, y0 + o.h + f]];
      if (o.kind !== 'door' && o.kind !== 'arch') pieces.push([o.x - o.w / 2 - f * 1.5, o.x + o.w / 2 + f * 1.5, y0 - 0.06, y0]);
      for (const [u0, u1, a, b] of pieces) { const [p, sz] = place(u0, a, u1 - u0, b - a); out.push({g: at(rbox(sz[0] + (k === 'left' || k === 'right' ? 0.06 : 0), sz[1], sz[2] + (k === 'back' || k === 'front' ? 0.06 : 0), 0.012), p), s: fr}); }
      const [pv, , ry] = place(o.x - o.w / 2, y0, o.w, o.h);
      if (o.kind === 'window' || o.kind === undefined) {
        const back = k === 'back' ? [0, 0, -th / 2] : k === 'front' ? [0, 0, th / 2] : k === 'left' ? [-th / 2, 0, 0] : [th / 2, 0, 0];
        out.push({g: at(plane(o.w, o.h), [pv[0] + back[0], pv[1], pv[2] + back[2]], [0, ry, 0]), s: {view: o.view ?? 'day', bright: 1.15}, noShadow: true});
        const [pm, szm] = place(o.x - 0.02, y0, 0.04, o.h); out.push({g: at(rbox(Math.max(0.04, szm[0] * (k === 'left' || k === 'right' ? 0.4 : 1)), o.h, Math.max(0.04, szm[2] * (k === 'back' || k === 'front' ? 0.4 : 1)), 0.01), pm), s: fr});
        const [ph, szh] = place(o.x - o.w / 2, y0 + o.h * 0.55, o.w, 0.04); out.push({g: at(rbox(szh[0] * (k === 'left' || k === 'right' ? 0.4 : 1), 0.04, szh[2] * (k === 'back' || k === 'front' ? 0.4 : 1), 0.01), ph), s: fr});
      }
      if (o.kind === 'door') out.push(...buildProp({kind: 'door', p: [pv[0], 0, pv[2]], ry, w: o.w - 0.04, h: o.h - 0.02, window: o.view}));
    }
  }
  if (s.beams) { const n = s.beams.n, along = s.beams.along ?? 'x';
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; out.push({g: along === 'x' ? at(rbox(w + 2 * th, 0.22, 0.18, 0.02), [0, h - 0.11, -d / 2 + t * d]) : at(rbox(0.18, 0.22, d + 2 * th, 0.02), [-w / 2 + t * w, h - 0.11, 0]), s: s.beams.surf ?? {k: 'planks', color: '#6a4028', n: 2, tile: 1, vertical: along === 'z'}}); } }
  return out.map((q) => { if (!localUV(q.s)) worldUV(q.g, tileOf(q.s)); return q; });
}

/** window practicals implied by openings with light: true (room-local) */
const windowLights = (s: RoomSpec): Practical[] => (s.openings ?? []).filter((o) => o.light && (o.kind ?? 'window') === 'window').map((o) => {
  const y0 = o.y ?? 0.9, c = o.view === 'night' ? '#7f9cff' : o.view === 'golden' ? '#ffb46c' : o.view === 'neon' ? '#ff6fb8' : '#dfe8ff';
  const p: V3 = o.wall === 'back' ? [o.x, y0 + o.h * 0.6, -s.d / 2 + 0.05] : o.wall === 'left' ? [-s.w / 2 + 0.05, y0 + o.h * 0.6, -o.x] : o.wall === 'right' ? [s.w / 2 - 0.05, y0 + o.h * 0.6, o.x] : [-o.x, y0 + o.h * 0.6, s.d / 2 - 0.05];
  const tgt: V3 = o.wall === 'back' ? [o.x, 0, -s.d / 2 + 2.6] : o.wall === 'left' ? [-s.w / 2 + 2.6, 0, -o.x] : o.wall === 'right' ? [s.w / 2 - 2.6, 0, o.x] : [-o.x, 0, s.d / 2 - 2.6];
  return {kind: 'window', p, target: tgt, color: c, size: [o.w, o.h]};
});

const shift = (p: V3, c: V3): V3 => [p[0] + c[0], p[1] + c[1], p[2] + c[2]];
/** the whole room: shell + props + practicals (+ the light preset unless lights={false}) */
export const Room: React.FC<{spec: RoomSpec; f: number; lights?: boolean}> = ({spec, f, lights = true}) => {
  const c = spec.at ?? [0, 0, 0];
  // the shell never casts: the preset key is a soft sky/window light from above, and a ceiling that casts puts the whole room
  // (and every face, via faceLight's cast term) in shadow
  const shell = useMemo(() => buildRoom(spec).map((q) => ({...q, g: q.g.translate(c[0], c[1], c[2]), noShadow: true})), [spec]);
  const props = useMemo(() => (spec.props ?? []).map((p) => ({...p, p: shift(p.p, c), a: p.a ? shift(p.a, c) : undefined, b: p.b ? shift(p.b, c) : undefined})), [spec]);
  const prac = useMemo(() => [...(spec.lights ?? []), ...windowLights(spec)].map((l) => ({...l, p: shift(l.p, c), target: l.target ? shift(l.target, c) : undefined})), [spec]);
  return (<>
    <Merged parts={shell} />
    <Props list={props} />
    <Practicals list={prac} f={f} floorY={c[1]} />
    {lights && spec.look && <RoomLights look={spec.look} at={c} extent={Math.max(spec.w, spec.d) * 0.75} />}
  </>);
};

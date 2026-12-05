// ENGINE world/geo: chunky cartoon geometry + world-space UVs + surface materials.
// Shape language of the reference: nothing is a raw sharp box. Edges are rounded (2-4 cm bevel at prop scale), proportions are
// slightly fat, and the ink pass draws the silhouette. Every surface carries a painted texture at real-world scale (geo.worldUV).
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {lookToon} from '../look/look';
import {paint, paintSign, paintLabel, paintView, type PaintKind, type PaintOpts, type SignOpts} from './paint';
import {paintCard, type CardOpts} from './cards';
import type {V3} from '../core/clock';

// ---------------------------------------------------------------- geometry
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3();
const ni = (g: THREE.BufferGeometry) => { const c = g.index ? g.toNonIndexed() : g.clone(); for (const k of Object.keys(c.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') c.deleteAttribute(k); return c; };
/** place a geometry: position, euler rotation, scale (returns a new non-indexed geometry) */
export const at = (g: THREE.BufferGeometry, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0], s: V3 = [1, 1, 1]) => {
  const c = ni(g); _m.compose(_v.set(...p), _q.setFromEuler(_e.set(r[0], r[1], r[2])), _s.set(...s)); c.applyMatrix4(_m); return c;
};
const GC = new Map<string, THREE.BufferGeometry>();
const lazy = (k: string, f: () => THREE.BufferGeometry) => { let g = GC.get(k); if (!g) { g = f(); GC.set(k, g); } return g; };
/** rounded box, centre at origin. r = bevel radius (m) */
export const rbox = (w: number, h: number, d: number, r = 0.025) => {
  r = Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4);
  return lazy(`rb${w.toFixed(3)},${h.toFixed(3)},${d.toFixed(3)},${r.toFixed(3)}`, () => r > 0.002 ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d));
};
/** rounded box standing on y = 0 at (x, z) */
export const block = (w: number, h: number, d: number, p: V3 = [0, 0, 0], r = 0.025, ry = 0) => at(rbox(w, h, d, r), [p[0], p[1] + h / 2, p[2]], [0, ry, 0]);
export const cyl = (rt: number, rb: number, h: number, seg = 18, open = false) => lazy(`cy${rt},${rb},${h},${seg},${open}`, () => new THREE.CylinderGeometry(rt, rb, h, seg, 1, open));
export const ball = (r: number, seg = 16) => lazy(`sp${r},${seg}`, () => new THREE.SphereGeometry(r, seg, Math.max(8, seg * 0.6)));
export const plane = (w: number, h: number) => lazy(`pl${w},${h}`, () => new THREE.PlaneGeometry(w, h));
/** lathe from [radius, y] points (bottles, vases, lamp shades, barrels) */
export const lathe = (pts: [number, number][], seg = 20) => lazy('la' + JSON.stringify(pts) + seg, () => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg));
/** round tube from a to b */
export const tube = (a: V3, b: V3, r: number, seg = 10) => {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length();
  const g = ni(cyl(r, r, len, seg)); _q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  _m.compose(_v.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), _q, _s.set(1, 1, 1)); g.applyMatrix4(_m); return g;
};
export const merge = (gs: THREE.BufferGeometry[]) => mergeGeometries(gs.map(ni))!;

/** world-space box-projected UVs in tile units: the dominant normal axis picks the projection plane, so a painted tile of
 *  `tile` metres keeps its real size on floors, walls and props alike (call AFTER the geometry is in its final place). */
export function worldUV(g: THREE.BufferGeometry, tile: [number, number], off: [number, number] = [0, 0]) {
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)), x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    let u: number, v: number;
    if (ay >= ax && ay >= az) { u = x; v = -z; } else if (ax >= az) { u = n.getX(i) > 0 ? -z : z; v = y; } else { u = n.getZ(i) > 0 ? x : -x; v = y; }
    uv[i * 2] = (u + off[0]) / tile[0]; uv[i * 2 + 1] = (v + off[1]) / tile[1];
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
}

// ---------------------------------------------------------------- surfaces
/** a surface = how a part is painted.
 *  string            '#hex' brushed paint in that colour, or a PaintKind with its default colour ('planks', 'bricks', ...)
 *  {k, ...PaintOpts} painted tile (world UVs)        {sign}  painted sign board (local UVs)      {label} product label (local UVs)
 *  {view}            window view, unlit               {glow}  emissive colour (bulbs, screens, neon; >1 blooms)
 *  gloss: 0 matte, 1 enamel / car paint, 1.5 chrome   side: 'double' for thin sheets */
export type Surf = string | ({k?: PaintKind; gloss?: number; side?: 'double'; tint?: string} & PaintOpts)
  | {sign: SignOpts; gloss?: number} | {label: number; color?: string} | {view: 'day' | 'night' | 'neon' | 'dark' | 'golden'; bright?: number}
  | {glow: string; I?: number} | {glass: string; opacity?: number} | {card: CardOpts; bright?: number};
const KINDS = new Set<string>(['planks', 'bricks', 'stones', 'tiles', 'carpet', 'plaster', 'wallpaper', 'metal', 'shingles', 'cobbles', 'grass', 'concrete', 'fabric', 'paint', 'wainscot', 'corrugated']);
export const norm = (s: Surf): Exclude<Surf, string> => typeof s === 'string' ? (KINDS.has(s) ? {k: s as PaintKind} : {k: 'paint', color: s}) : s;
/** true when the surface uses the part's own 0..1 UVs (signs, labels, views) instead of world UVs */
export const localUV = (s: Surf) => { const o = norm(s) as any; return !!(o.sign || o.label !== undefined || o.view || o.card); };
export const tileOf = (s: Surf): [number, number] => { const o = norm(s) as any; if (!o.k) return [1, 1]; const {k, gloss: _g, side: _sd, tint: _t, ...po} = o; return paint(k, po).tile; };

const MATS = new Map<string, THREE.Material>();
/** cached material for a surface (toon + the look's premium terms; emissive / glass / views unlit) */
export function surfMat(s: Surf): THREE.Material {
  const key = JSON.stringify(s); const hit = MATS.get(key); if (hit) return hit;
  const o = norm(s) as any; let m: THREE.Material;
  if (o.glow) m = new THREE.MeshBasicMaterial({color: new THREE.Color(o.glow).multiplyScalar(o.I ?? 1.6), toneMapped: true});
  else if (o.glass) m = new THREE.MeshToonMaterial({color: o.glass, transparent: true, opacity: o.opacity ?? 0.28, depthWrite: false, side: THREE.DoubleSide});
  else if (o.view) m = new THREE.MeshBasicMaterial({map: paintView(o.view), color: new THREE.Color(1, 1, 1).multiplyScalar(o.bright ?? 1), fog: false});
  else if (o.card) m = new THREE.MeshBasicMaterial({map: paintCard(o.card).tex, alphaTest: 0.5, color: new THREE.Color(1, 1, 1).multiplyScalar(o.bright ?? 0.95)});   // unlit: pure colour like the cast
  else if (o.sign) m = lookToon({map: paintSign(o.sign), emissive: o.sign.glow ? '#ffffff' : '#000000', emissiveMap: o.sign.glow ? paintSign(o.sign) : null, emissiveIntensity: o.sign.glow ? 0.9 : 0} as any, o.gloss ?? 0);
  else if (o.label !== undefined) m = lookToon({map: paintLabel(o.label, o.color)}, 0.6);
  else { const {k, gloss, side, tint, ...po} = o; m = lookToon({map: paint(k, po).tex, color: tint ?? '#ffffff', side: side === 'double' ? THREE.DoubleSide : THREE.FrontSide}, gloss ?? 0); }
  MATS.set(key, m); return m;
}

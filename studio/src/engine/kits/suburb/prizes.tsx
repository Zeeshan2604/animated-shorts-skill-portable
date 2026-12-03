// Full-size prizes that come out of the generous vending machine (TV, front door, sports car, hot tub) and the kitchen-sized hole
// left in the house front. Opt-in: a video renders <Prizes s={...} />; each value 0..1 = pop scale (0 = not there).
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {lookToon} from '../../look/look';
import {rcMat, RC_KITS, type RcKind, type RcMapOpt} from '../../look/rc';
import {Build, BOX, CYL, SPH, type V3} from './ink';
import {DOOR, HOUSE} from './suburbData';

const pb = (k: RcKind, o: THREE.MeshPhysicalMaterialParameters, maps?: RcMapOpt) => RC_KITS.suburb ? rcMat(k, o, maps) : lookToon(o as THREE.MeshToonMaterialParameters);
const glow = (r: number, g: number, b: number) => new THREE.MeshBasicMaterial({vertexColors: true, color: new THREE.Color(r, g, b)});
const RED = '#c8432a', DARKP = '#2b2a33';

/** where each prize stands (world floor point, yaw) */
export const PRIZE_AT: Record<'tv' | 'door' | 'car' | 'tub', [V3, number]> = {
  tv: [[1.85, 0, 5.1], Math.PI + 0.3], door: [[3.1, 0, 5.8], Math.PI - 0.25], car: [[4.6, 0, 3.7], 0], tub: [[7.6, 0, 3.9], 0],
};
/** kitchen hole on the house front: x0 x1 y0 y1 (covers the right window + shutters) */
export const KITCHEN = {x0: 0.3, x1: 3.0, y0: 0.28, y1: 2.3};

function buildTV() { const b = new Build();
  b.box('col', DARKP, [0, 0.62, 0], [1.5, 0.9, 0.07]); b.box('scr', '#ffffff', [0, 0.62, 0.037], [1.4, 0.8, 0.004], undefined, {ink: false});
  b.box('col', '#3a3946', [0, 0.1, 0], [0.12, 0.2, 0.06]); b.box('col', DARKP, [0, 0.012, 0], [0.6, 0.024, 0.3]);
  b.box('col', '#f2b234', [0.6, 0.2, 0.04], [0.06, 0.02, 0.006], undefined, {ink: false});
  return b.meshes({col: pb('plastic', {vertexColors: true}, {k: 'plastic', normal: 0.6}), scr: glow(0.55, 0.9, 1.6)}, ['scr']); }

function buildDoor() { const b = new Build(), w = DOOR.w - 0.04, h = DOOR.h - 0.03;
  b.box('door', RED, [0, h / 2 + 0.02, 0], [w, h, 0.06]); for (const y of [0.45, 1.2]) b.box('door', '#b33a24', [0, y, 0.032], [w - 0.24, 0.5, 0.008], undefined, {ink: false});
  b.add('brass', SPH, '#e0b24a', [0.29, 0.88, 0.06], [0.045, 0.045, 0.045]); b.box('brass', '#e0b24a', [0.29, 0.91, 0.033], [0.06, 0.16, 0.015]);
  b.box('col', '#7a6a58', [0, 0.01, 0], [w + 0.2, 0.02, 0.4]);
  return b.meshes({door: pb('wood', {vertexColors: true}, {k: 'wood', normal: 0.8}), brass: RC_KITS.suburb ? rcMat('brass', {vertexColors: true}) : lookToon({vertexColors: true}), col: pb('paint', {vertexColors: true}, {k: 'paint'})}); }

/** smooth sports coupe: extruded side profiles with bevelled (rounded) edges, arches cut for the wheels; local x = length, front = +x */
function buildCar() { const b = new Build(), RED2 = '#e0352a', WD = 1.62;
  const ext = (s: THREE.Shape, depth: number, bev: number) => { const g = new THREE.ExtrudeGeometry(s, {depth, bevelEnabled: true, bevelThickness: bev, bevelSize: bev * 0.8, bevelSegments: 4, curveSegments: 24}); g.translate(0, 0, -depth / 2); return g; };
  const body = new THREE.Shape(); body.moveTo(-1.72, 0.24); body.lineTo(-1.8, 0.44); body.quadraticCurveTo(-1.84, 0.72, -1.55, 0.78); body.lineTo(-0.75, 0.84); body.lineTo(0.55, 0.83);
  body.quadraticCurveTo(1.45, 0.75, 1.78, 0.58); body.quadraticCurveTo(1.9, 0.42, 1.8, 0.24); body.lineTo(1.6, 0.24); body.lineTo(1.6, 0.33); body.absarc(1.15, 0.33, 0.45, 0, Math.PI, false);
  body.lineTo(0.7, 0.24); body.lineTo(-0.7, 0.24); body.lineTo(-0.7, 0.33); body.absarc(-1.15, 0.33, 0.45, 0, Math.PI, false); body.lineTo(-1.6, 0.24); body.lineTo(-1.72, 0.24);
  b.add('car', ext(body, WD - 0.24, 0.12), RED2, [0, 0, 0], [1, 1, 1], undefined, {uv: 'keep'});
  const cab = (k: number) => { const s = new THREE.Shape(), c = (x: number, y: number): [number, number] => [-0.25 + (x + 0.25) * k, 0.83 + (y - 0.83) * k];
    s.moveTo(...c(-1.3, 0.83)); s.quadraticCurveTo(...c(-0.85, 1.2), ...c(-0.35, 1.24)); s.lineTo(...c(0.05, 1.22)); s.quadraticCurveTo(...c(0.45, 1.1), ...c(0.8, 0.83)); s.lineTo(...c(-1.3, 0.83)); return s; };
  b.add('car', ext(cab(1), WD - 0.5, 0.08), RED2, [0, -0.01, 0], [1, 1, 1], undefined, {uv: 'keep'});
  b.add('win', new THREE.ExtrudeGeometry(cab(0.86), {depth: WD - 0.26, bevelEnabled: false, curveSegments: 24}).translate(0, 0.035, -(WD - 0.26) / 2), '#24324a', [0, 0, 0], [1, 1, 1], undefined, {uv: 'keep', ink: false});
  b.box('car', RED2, [-0.27, 1.02, 0], [0.07, 0.36, WD - 0.24], [0, 0, -0.12]);                                          // B-pillar
  b.box('col', '#7a1a14', [0.15, 0.55, 0], [0.012, 0.44, WD + 0.02], undefined, {ink: false});                         // door gap
  b.box('col', '#7a1a14', [0.12, 0.62, WD / 2 + 0.01], [0.16, 0.025, 0.02], undefined, {ink: false}); b.box('col', '#7a1a14', [0.12, 0.62, -WD / 2 - 0.01], [0.16, 0.025, 0.02], undefined, {ink: false});
  b.box('col', '#1e1b22', [1.86, 0.36, 0], [0.04, 0.12, 0.9], undefined, {ink: false}); b.box('col', '#1e1b22', [-1.83, 0.3, 0], [0.04, 0.1, 1.1], undefined, {ink: false});
  for (const z of [-0.56, 0.56]) { b.add('lite', SPH, '#ffffff', [1.8, 0.56, z], [0.07, 0.06, 0.2], undefined, {ink: false}); b.add('tail', BOX, '#ffffff', [-1.82, 0.62, z], [0.03, 0.07, 0.34], undefined, {ink: false});
    b.box('car', RED2, [0.62, 0.94, z * 1.48], [0.14, 0.08, 0.1]); }                                                        // side mirrors
  b.box('car', RED2, [-1.6, 0.92, 0], [0.22, 0.03, WD - 0.3]); for (const z of [-0.6, 0.6]) b.box('car', RED2, [-1.6, 0.86, z], [0.05, 0.1, 0.05]);   // spoiler
  for (const x of [-1.15, 1.15]) for (const z of [-0.69, 0.69]) { const sz = Math.sign(z);
    b.add('tire', CYL, '#1e1b22', [x, 0.34, z], [0.34, 0.24, 0.34], [Math.PI / 2, 0, 0]);
    b.add('tire', new THREE.TorusGeometry(0.3, 0.05, 10, 32), '#1e1b22', [x, 0.34, z + sz * 0.11], [1, 1, 1], undefined, {uv: 'keep', ink: false});
    b.add('rim', CYL, '#c9ced6', [x, 0.34, z + sz * 0.118], [0.22, 0.02, 0.22], [Math.PI / 2, 0, 0], {ink: false});
    for (let k = 0; k < 5; k++) b.box('rimD', '#8a909a', [x, 0.34, z + sz * 0.13], [0.025, 0.38, 0.012], [0, 0, k / 5 * Math.PI], {ink: false});
    b.add('rim', CYL, '#e8ebef', [x, 0.34, z + sz * 0.135], [0.05, 0.02, 0.05], [Math.PI / 2, 0, 0], {ink: false}); }
  return b.meshes({car: pb('paintMetal', {vertexColors: true}, {k: 'paintMetal'}), win: pb('glass', {vertexColors: true}), col: pb('plastic', {vertexColors: true}, {k: 'plastic'}),
    tire: pb('rubber', {vertexColors: true}), rim: RC_KITS.suburb ? rcMat('metal', {vertexColors: true}) : lookToon({vertexColors: true}), rimD: pb('plastic', {vertexColors: true}),
    lite: glow(1.6, 1.55, 1.4), tail: glow(1.4, 0.15, 0.1)}, ['win', 'lite', 'tail']); }

/** v1 box car (kept) */
export function buildCarBlock() { const b = new Build(), L = 3.5, Wd = 1.62;
  b.box('car', '#e0352a', [0, 0.45, 0], [L, 0.42, Wd]); b.box('car', '#e0352a', [1.15, 0.62, 0], [1.1, 0.12, Wd - 0.06], [0, 0, -0.08]);
  b.box('car', '#e0352a', [-0.25, 0.86, 0], [1.45, 0.38, Wd - 0.24]); b.box('car', '#e0352a', [-1.45, 0.7, 0], [0.5, 0.1, Wd - 0.1]);
  b.box('win', '#2a3a4e', [0.5, 0.86, 0], [0.04, 0.32, Wd - 0.34], [0, 0, 0.55], {ink: false}); b.box('win', '#2a3a4e', [-0.25, 0.88, 0], [1.2, 0.28, Wd - 0.22], undefined, {ink: false});
  b.box('col', '#f2f2f2', [1.76, 0.48, 0.55], [0.02, 0.1, 0.28], undefined, {ink: false}); b.box('col', '#f2f2f2', [1.76, 0.48, -0.55], [0.02, 0.1, 0.28], undefined, {ink: false});
  b.box('col', '#7a1a14', [-1.76, 0.5, 0], [0.02, 0.1, 1.2], undefined, {ink: false}); b.box('col', DARKP, [0, 0.27, 0], [L - 0.1, 0.1, Wd - 0.04]);
  for (const x of [-1.1, 1.15]) for (const z of [-0.74, 0.74]) { b.add('col', CYL, '#1e1b22', [x, 0.33, z], [0.33, 0.22, 0.33], [Math.PI / 2, 0, 0]); b.add('col', CYL, '#c9ced6', [x, 0.33, z * 1.16], [0.17, 0.01, 0.17], [Math.PI / 2, 0, 0], {ink: false}); }
  return b.meshes({car: pb('paintMetal', {vertexColors: true}, {k: 'paintMetal'}), win: pb('glass', {vertexColors: true}), col: pb('plastic', {vertexColors: true}, {k: 'plastic'})}, ['win']); }

function buildTub() { const b = new Build();
  b.add('wood', CYL, '#8a5a36', [0, 0.36, 0], [0.9, 0.72, 0.9]); b.add('col', CYL, '#e9e2d4', [0, 0.73, 0], [0.92, 0.05, 0.92]);
  b.add('water', CYL, '#ffffff', [0, 0.72, 0], [0.82, 0.03, 0.82], undefined, {ink: false});
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; b.add('col', SPH, '#ffffff', [Math.cos(a) * 0.45, 0.745, Math.sin(a) * 0.45], [0.05, 0.012, 0.05], undefined, {ink: false}); }
  b.box('col', '#5e3a22', [0, 0.36, 0.9], [0.5, 0.06, 0.08]);
  return b.meshes({wood: pb('wood', {vertexColors: true}, {k: 'wood', normal: 0.8}), col: pb('plastic', {vertexColors: true}, {k: 'plastic'}), water: glow(0.42, 0.95, 1.15)}, ['water']); }

/** kitchen hole looks: strip = dark void + light floor strip (v1), plain = dark void only, room = the empty room behind (bare wall, floor,
 *  paler patches where the cabinets hung) */
export type HoleLook = 'strip' | 'plain' | 'room' | 'open';   // open = raw edge trim only (the real room is GusHouse open = 2)
function buildHole(look: HoleLook = 'strip') { const b = new Build(), {x0, x1, y0, y1} = KITCHEN, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, z = HOUSE.z1 + 0.1, w = x1 - x0;   // +0.1: in front of the window sill
  if (look === 'open') { const zo = HOUSE.z1 - 0.1;
    b.box('cut', '#d8c08a', [cx, y0 - 0.04, zo + 0.12], [w + 0.16, 0.08, 0.06]); b.box('cut', '#d8c08a', [cx, y1 + 0.04, zo + 0.12], [w + 0.16, 0.08, 0.06]);
    for (const x of [x0 - 0.04, x1 + 0.04]) b.box('cut', '#d8c08a', [x, cy, zo + 0.12], [0.08, y1 - y0 + 0.16, 0.06]);
    return b.meshes({cut: pb('wall', {vertexColors: true}, {k: 'siding'})}); }
  if (look === 'room') {
    b.box('void', '#b9ab90', [cx, cy, z + 0.1], [w, y1 - y0, 0.02], undefined, {ink: false});
    b.box('void', '#7b5638', [cx, y0 + 0.16, z + 0.115], [w, 0.32, 0.02], undefined, {ink: false});
    b.box('void', '#cdbfa2', [cx - 0.35, y0 + 0.75, z + 0.112], [1.5, 0.55, 0.01], undefined, {ink: false});
    b.box('void', '#cdbfa2', [cx - 0.35, y1 - 0.4, z + 0.112], [1.5, 0.45, 0.01], undefined, {ink: false});
    b.box('void', '#c6b89a', [x1 - 0.42, cy - 0.1, z + 0.112], [0.62, 1.55, 0.01], undefined, {ink: false});
    b.box('void', '#6e6a70', [cx - 0.6, y0 + 0.55, z + 0.13], [0.04, 0.14, 0.04], undefined, {ink: false});
    b.box('void', '#5b4e46', [cx, y1 - 0.06, z + 0.116], [w, 0.12, 0.02], undefined, {ink: false});
  } else b.box('void', '#3b3040', [cx, cy, z + 0.1], [w, y1 - y0, 0.02], undefined, {ink: false});
  if (look === 'strip') b.box('void', '#55485a', [cx, y0 + 0.04, z + 0.12], [w, 0.08, 0.02], undefined, {ink: false});
  b.box('cut', '#d8c08a', [cx, y1 + 0.04, z + 0.12], [x1 - x0 + 0.16, 0.08, 0.06]); b.box('cut', '#d8c08a', [cx, y0 - 0.04, z + 0.12], [x1 - x0 + 0.16, 0.08, 0.06]);
  for (const x of [x0 - 0.04, x1 + 0.04]) b.box('cut', '#d8c08a', [x, cy, z + 0.12], [0.08, y1 - y0, 0.06]);
  return b.meshes({void: new THREE.MeshBasicMaterial({vertexColors: true}), cut: pb('wall', {vertexColors: true}, {k: 'siding'})}, ['void']); }

export type PrizeState = {tv?: number; door?: number; car?: number; tub?: number; kitchen?: number; hole?: HoleLook};
const Piece: React.FC<{objs: THREE.Object3D[]; at: [V3, number]; k: number}> = ({objs, at, k}) => k <= 0 ? null : (
  <group position={at[0]} rotation={[0, at[1], 0]} scale={k}>{objs.map((o, i) => <primitive key={i} object={o} />)}</group>);
export const Prizes: React.FC<{s: PrizeState}> = ({s}) => {
  const M = useMemo(() => ({tv: buildTV(), door: buildDoor(), car: buildCar(), tub: buildTub(), hole: buildHole(s.hole)}), [s.hole]);
  return (<group>
    <Piece objs={M.tv} at={PRIZE_AT.tv} k={s.tv ?? 0} /><Piece objs={M.door} at={PRIZE_AT.door} k={s.door ?? 0} />
    <Piece objs={M.car} at={PRIZE_AT.car} k={s.car ?? 0} /><Piece objs={M.tub} at={PRIZE_AT.tub} k={s.tub ?? 0} />
    {(s.kitchen ?? 0) > 0 && <group>{M.hole.map((o, i) => <primitive key={i} object={o} />)}</group>}
  </group>);
};

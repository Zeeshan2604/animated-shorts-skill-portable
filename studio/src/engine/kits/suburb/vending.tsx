// The generous vending machine (hero object: most detailed + brightest), its orange cord, and the soda can.
// Machine local space: floor centre at the origin, front = +z, W 0.92 x H 1.72 x D 0.72 (cast scale).
// Shelves bottom -> top: snacks, sodas, TVs + doors, sports cars + hot tubs, houses (the top row).
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {lookToon} from '../../look/look';
import {rcMat, RC_KITS, type RcKind, type RcMapOpt} from '../../look/rc';
import {drawSign, drawMatcap} from '../../look/draw';
import {Build, BOX, CYL, SPH, INK, cv, tex, inkMesh, hullOf, inkMat, type V3} from './ink';
import {VM, CORD} from './suburbData';

const toon = lookToon;
/** RC2: reference material class (look/rc.tsx) or the original toon ramp; EMI = self-light of the hero body (lower under PBR) */
const pb = (k: RcKind, o: THREE.MeshPhysicalMaterialParameters, maps?: RcMapOpt) => RC_KITS.suburb ? rcMat(k, o, maps) : toon(o as THREE.MeshToonMaterialParameters);
const EMI = RC_KITS.suburb ? 0.1 : 0.28, EMI_COL = RC_KITS.suburb ? 0.35 : 1;
const BODY = '#3aa394', PANEL = '#2f8378', CREAM = '#f4ead6', RED = '#d0532f', CORD_COL = '#f2992a';
export const SHELF_Y = [0.5, 0.695, 0.89, 1.085, 1.28];
export const COLS = [-0.32, -0.12, 0.08];
export const SLOT = {x: -0.12, y0: 0.12, y1: 0.36, w: 0.58};

function glassTex() { const c = cv(128, 256), g = c.getContext('2d')!; g.clearRect(0, 0, 128, 256);
  g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.moveTo(70, 0); g.lineTo(100, 0); g.lineTo(30, 256); g.lineTo(0, 256); g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,255,255,.3)'; g.beginPath(); g.moveTo(112, 0); g.lineTo(122, 0); g.lineTo(52, 256); g.lineTo(42, 256); g.closePath(); g.fill(); return tex(c); }
function sideTex() { const c = cv(256, 512), g = c.getContext('2d')!; g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 512);
  g.fillStyle = 'rgba(255,255,255,1)'; g.fillRect(0, 0, 256, 512); g.lineWidth = 34; g.strokeStyle = '#f4ead6'; g.beginPath(); g.moveTo(-20, 420); g.bezierCurveTo(80, 300, 160, 380, 280, 200); g.stroke();
  g.lineWidth = 14; g.strokeStyle = '#d0532f'; g.beginPath(); g.moveTo(-20, 470); g.bezierCurveTo(80, 350, 160, 430, 280, 250); g.stroke(); return tex(c); }

function rearTex() { const c = cv(256, 400), g = c.getContext('2d')!; g.fillStyle = PANEL; g.fillRect(0, 0, 256, 400);
  g.strokeStyle = 'rgba(36,23,38,.55)'; g.lineWidth = 5; g.strokeRect(10, 10, 236, 380);
  for (let i = 0; i < 9; i++) { g.fillStyle = '#1d4f48'; g.fillRect(48, 40 + i * 16, 160, 8); }
  g.fillStyle = '#f4ead6'; g.fillRect(70, 230, 116, 60); g.strokeStyle = INK; g.lineWidth = 4; g.strokeRect(70, 230, 116, 60);
  g.fillStyle = INK; for (let l = 0; l < 4; l++) g.fillRect(82, 242 + l * 12, 92 - (l % 2) * 30, 5);
  g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(10, 10, 18, 380); return tex(c); }
/** RC2 interior back wall: lit from the strip at the top, falls off to a warm tan (was one flat cream, v4 p95 0.922) */
function backTexRC() { const c = cv(64, 256), g = c.getContext('2d')!, gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#fff3d6'); gr.addColorStop(0.35, '#f1dfbd'); gr.addColorStop(1, '#b9a07e'); g.fillStyle = gr; g.fillRect(0, 0, 64, 256); return tex(c); }
/** mini items for the shelves (local to the slot centre on the shelf top) */
function item(b: Build, kind: string, x: number, y: number, z: number, k: number) {
  const P = (dx: number, dy: number, dz: number): V3 => [x + dx, y + dy, z + dz];
  switch (kind) {
    case 'house': b.box('col', ['#f2e3c0', '#e8b4a0', '#a8c8dc'][k % 3], P(0, 0.035, 0), [0.1, 0.07, 0.07]); b.add('col', BOX, '#7a3b22', P(0, 0.085, 0), [0.11, 0.035, 0.08]); b.box('col', '#c8432a', P(-0.015, 0.02, 0.036), [0.02, 0.04, 0.004], undefined, {ink: false}); break;
    case 'tv': b.box('col', '#2b2a33', P(0, 0.05, 0), [0.13, 0.08, 0.02]); b.box('col', '#5b8fd5', P(0, 0.05, 0.011), [0.115, 0.066, 0.004], undefined, {ink: false}); b.box('col', '#2b2a33', P(0, 0.006, 0), [0.05, 0.012, 0.03]); break;
    case 'door': b.box('col', '#c8432a', P(0, 0.06, 0), [0.055, 0.115, 0.012]); b.add('col', SPH, '#e9bd4a', P(0.017, 0.055, 0.008), [0.005, 0.005, 0.005], undefined, {ink: false}); break;
    case 'car': b.box('col', '#c8432a', P(0, 0.018, 0), [0.14, 0.022, 0.06]); b.box('col', '#c8432a', P(-0.01, 0.036, 0), [0.07, 0.018, 0.05]); b.box('col', '#9fc4e0', P(0.012, 0.036, 0.0), [0.03, 0.015, 0.052], undefined, {ink: false});
      for (const dx of [-0.045, 0.045]) b.add('col', CYL, '#26222a', P(dx, 0.012, 0), [0.012, 0.068, 0.012], [Math.PI / 2, 0, 0]); break;
    case 'tub': b.add('col', CYL, '#2f8fb0', P(0, 0.02, 0), [0.055, 0.04, 0.055]); b.add('col', CYL, '#9fe0ee', P(0, 0.041, 0), [0.046, 0.003, 0.046], undefined, {ink: false}); break;
    case 'soda': b.add('col', CYL, ['#c8432a', '#2a5f9a', '#3f9a5a'][k % 3], P(0, 0.04, 0), [0.024, 0.08, 0.024]); b.add('col', CYL, '#d8dde4', P(0, 0.082, 0), [0.022, 0.004, 0.022], undefined, {ink: false}); break;
    case 'snack': b.box('col', ['#f2b234', '#d0532f', '#8f6aa8'][k % 3], P(0, 0.055, 0), [0.075, 0.105, 0.025]); b.box('col', '#fbf3e0', P(0, 0.06, 0.013), [0.04, 0.03, 0.002], undefined, {ink: false}); break;
  }
}
const ROWS: string[][] = [['snack', 'snack', 'snack'], ['soda', 'soda', 'soda'], ['tv', 'door', 'tv'], ['car', 'tub', 'car'], ['house', 'house', 'house']];

function buildMachine() {
  const b = new Build(), {W, H, D} = VM, hw = W / 2, fz = D / 2;
  b.box('col', '#2b2a33', [0, 0.04, -0.01], [W - 0.04, 0.08, D - 0.04]);
  // body: back core (z -0.33..0) + front shell (z 0..0.30) around the window cavity
  const wx = SLOT.x, wy0 = 0.46, wy1 = 1.48, ww = 0.62, wc = (wy0 + wy1) / 2, FZ0 = 0, FZ1 = 0.3, fd = FZ1 - FZ0, fc = (FZ0 + FZ1) / 2;
  b.box('body', BODY, [0, 0.9, -0.165], [W, 1.64, 0.33]);
  b.box('body', BODY, [-hw + 0.015, 0.9, fc], [0.03, 1.64, fd]); b.box('body', BODY, [(wx + ww / 2 + hw) / 2, 0.9, fc], [hw - wx - ww / 2, 1.64, fd]);
  b.box('body', BODY, [wx, (wy1 + 1.72) / 2, fc], [ww, 1.72 - wy1, fd]); b.box('body', BODY, [wx, (0.08 + wy0) / 2, fc], [ww, wy0 - 0.08, fd]);
  for (const s of [-1, 1]) b.quad('side', [s * (hw + 0.002), 0.95, -0.03], [D - 0.1, 1.4], [0, s * Math.PI / 2, 0]);
  b.quad('rear', [0, 0.95, -0.332], [W - 0.12, 1.4], [0, Math.PI, 0]);
  b.box('col', RED, [0, 1.61, fz - 0.05], [W - 0.02, 0.2, 0.1]); b.quad('free', [0, 1.61, fz + 0.001], [W - 0.1, 0.17]);
  b.box('col', '#2b2a33', [0, 1.73, -0.03], [W + 0.02, 0.03, D - 0.04]);
  // window bezel + interior (shelves with mini items, blank tags, glass)
  // bezel inner faces sit 5 mm proud of the cavity walls (a lip, never coplanar with the wall -> no crawling edge on the inner wall)
  const LIP = 0.005;
  b.box('col', CREAM, [wx, wy1 + 0.02 - LIP, fz - 0.02], [ww + 0.08, 0.04, 0.06]); b.box('col', CREAM, [wx, wy0 - 0.02 + LIP, fz - 0.02], [ww + 0.08, 0.04, 0.06]);
  for (const s of [-1, 1]) b.box('col', CREAM, [wx + s * (ww / 2 + 0.02 - LIP), wc, fz - 0.02], [0.04, wy1 - wy0 + 0.08 - 2 * LIP, 0.06]);
  b.quad('back', [wx, wc, FZ0 + 0.004], [ww, wy1 - wy0]);
  SHELF_Y.forEach((y, r) => { b.box('col', '#c9ced6', [wx, y, 0.15], [ww - 0.01, 0.012, 0.27], undefined, {ink: false});
    COLS.forEach((cx, i) => { b.quad('tag', [cx, y - 0.02, 0.287], [0.07, 0.028]); if (!(r === 1 && i === 1)) item(b, ROWS[r][i], cx, y + 0.006, 0.15, r * 3 + i); }); });
  b.quad('glass', [wx, wc, FZ1 + 0.004], [ww - 0.004, wy1 - wy0 - 0.004]);
  if (RC_KITS.suburb) b.quad('strip', [wx, wy1 - 0.018, 0.02], [ww - 0.02, 0.022]);   // RC2: interior light strip (HDR -> bloom)
  // right panel: display, keypad, NO COINS plate
  const px = 0.31; b.box('col', PANEL, [px, 0.98, fz - 0.03], [0.24, 1.06, 0.06]);
  b.quad('display', [px, 1.12, fz + 0.001], [0.18, 0.08]);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) b.box('col', CREAM, [px - 0.055 + c * 0.055, 0.98 - r * 0.06, fz + 0.005], [0.04, 0.035, 0.016]);
  b.box('col', '#c9ced6', [px, 0.66, fz + 0.002], [0.2, 0.12, 0.012]); b.quad('coins', [px, 0.66, fz + 0.009], [0.18, 0.1]);
  // drop slot: dark recess + cream frame (flap is dynamic)
  const sc = (SLOT.y0 + SLOT.y1) / 2;
  b.box('col', '#1a1620', [SLOT.x, sc, fz - 0.07], [SLOT.w, SLOT.y1 - SLOT.y0, 0.04], undefined, {ink: false});
  b.box('col', CREAM, [SLOT.x, SLOT.y1 + 0.02, fz - 0.02], [SLOT.w + 0.08, 0.04, 0.06]); b.box('col', CREAM, [SLOT.x, SLOT.y0 - 0.02, fz - 0.02], [SLOT.w + 0.08, 0.04, 0.06]);
  for (const s of [-1, 1]) b.box('col', CREAM, [SLOT.x + s * (SLOT.w / 2 + 0.02), sc, fz - 0.02], [0.04, SLOT.y1 - SLOT.y0 + 0.08, 0.06]);
  b.box('col', PANEL, [px, sc, fz - 0.03], [0.24, 0.32, 0.06]);
  // back: cord grommet on the right side (local +x), near the back
  b.add('col', CYL, '#2b2a33', [hw + 0.01, 0.13, -0.25], [0.035, 0.03, 0.035], [0, 0, Math.PI / 2]);
  const sign = (t: string[], o: Parameters<typeof drawSign>[1]) => new THREE.MeshBasicMaterial({map: drawSign(t, o)});
  const tagC = cv(64, 32), tg = tagC.getContext('2d')!; tg.fillStyle = '#fbf8ef'; tg.fillRect(0, 0, 64, 32); tg.strokeStyle = INK; tg.lineWidth = 3; tg.strokeRect(1.5, 1.5, 61, 29);
  const mats: Record<string, THREE.Material> = {
    col: pb('plastic', {vertexColors: true, emissive: new THREE.Color('#262626').multiplyScalar(EMI_COL)}, {k: 'plastic', normal: 0.8}), rear: pb('paintMetal', {map: rearTex(), emissive: new THREE.Color(BODY).multiplyScalar(EMI * 0.64)}, {k: 'paintMetal'}),
    glass: RC_KITS.suburb ? rcMat('glass', {map: glassTex(), transparent: true, opacity: 0.85, depthWrite: false}) : new THREE.MeshBasicMaterial({map: glassTex(), transparent: true, opacity: 0.85, depthWrite: false}),
    body: pb('paintMetal', {vertexColors: true, emissive: new THREE.Color(BODY).multiplyScalar(EMI)}, {k: 'paintMetal'}),
    side: pb('paintMetal', {map: sideTex(), color: BODY, emissive: new THREE.Color(BODY).multiplyScalar(EMI), transparent: false}, {k: 'paintMetal', normal: 0.6}),
    free: sign(['FREE'], {w: 1024, h: 192, bg: RED, fg: '#fff6e0', border: '#fff6e0'}), coins: sign(['NO COINS'], {w: 512, h: 288, bg: '#fbf8ef', fg: '#c8432a'}),
    display: sign(['PICK ONE'], {w: 512, h: 224, bg: '#173a33', fg: '#8cf2c8', border: '#0d1f1b'}),
    back: RC_KITS.suburb ? new THREE.MeshBasicMaterial({map: backTexRC()}) : new THREE.MeshBasicMaterial({color: '#fff6dc'}),
    strip: new THREE.MeshBasicMaterial({color: new THREE.Color(2.4, 2.2, 1.8)}),
    tag: new THREE.MeshBasicMaterial({map: tex(tagC)}),
  };
  return {objs: b.meshes(mats, ['free', 'coins', 'display', 'back', 'tag', 'glass', 'strip']), mats};
}

const DYN = (() => { if (typeof document === 'undefined') return null as any;
  const flapGeo = new THREE.BoxGeometry(SLOT.w - 0.02, SLOT.y1 - SLOT.y0 - 0.02, 0.012); flapGeo.translate(0, -(SLOT.y1 - SLOT.y0 - 0.02) / 2, 0);
  const canGeo = new THREE.CylinderGeometry(0.048, 0.048, 0.15, 24), miniGeo = new THREE.CylinderGeometry(0.024, 0.024, 0.08, 16), rimGeo = new THREE.CylinderGeometry(0.044, 0.046, 0.008, 24);
  const canC = cv(256, 128), g = canC.getContext('2d')!; g.fillStyle = '#c8432a'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#fbf3e0'; g.fillRect(0, 50, 256, 26);
  g.fillStyle = '#c8432a'; g.font = '900 22px "Archivo Black", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const x of [64, 192]) g.fillText('FIZZ', x, 64);
  const flapC = cv(256, 96), f = flapC.getContext('2d')!; f.fillStyle = '#4a4a56'; f.fillRect(0, 0, 256, 96); f.fillStyle = '#d8dde4'; f.font = '900 40px "Archivo Black", Impact, sans-serif'; f.textAlign = 'center'; f.textBaseline = 'middle'; f.fillText('PUSH', 128, 50);
  f.strokeStyle = INK; f.lineWidth = 6; f.strokeRect(3, 3, 250, 90);
  return {flapGeo, canGeo, miniGeo, rimGeo, flap: pb('plastic', {map: tex(flapC)}, {k: 'plastic'}), can: pb('can', {map: tex(canC)}), mini: pb('can', {color: '#c8432a'}),
    rim: RC_KITS.suburb ? rcMat('metal', {color: '#d8dde4'}) : new THREE.MeshMatcapMaterial({matcap: drawMatcap('chrome')}),
    ink: inkMat(), flapInk: hullOf(flapGeo), canInk: hullOf(canGeo), miniInk: hullOf(miniGeo)}; })();

/** soda can (full size for the cast): lying = on its side (axis along local x) */
export const SodaCan: React.FC<{p: V3; ry?: number; lying?: number; spin?: number}> = ({p, ry = 0, lying = 0, spin = 0}) => (
  <group position={p} rotation={[0, ry, 0]}><group rotation={[spin, 0, lying * Math.PI / 2]} position={[0, 0.075 * (1 - lying) + 0.048 * lying, 0]}>
    <mesh geometry={DYN.canGeo} material={DYN.can} castShadow /><mesh geometry={DYN.canInk} material={DYN.ink} />
    <mesh geometry={DYN.rimGeo} material={DYN.rim} position={[0, 0.077, 0]} />
  </group></group>);

/** drop timeline (seconds since the pick): mini can falls inside 0-0.3, flap swings 0.3-0.55, can slides out + drops 0.4-0.75, settles by 1.1 */
export function dropPose(t: number) {
  const sm = (x: number) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
  if (t < 0) return null;
  const fz = VM.D / 2, y0 = SHELF_Y[1] + 0.006, fall = Math.min(1, t / 0.3);
  const mini = t < 0.3 ? {y: y0 - (y0 - 0.14) * fall * fall, z: 0.15 + 0.06 * fall} : null;
  const flap = t < 0.3 ? 0 : t < 0.55 ? 1.05 * sm((t - 0.3) / 0.12) : 1.05 * (1 - sm((t - 0.55) / 0.3));
  let can: {p: V3; lying: number; spin: number} | null = null;
  if (t >= 0.38) { const u = t - 0.38;
    if (u < 0.12) can = {p: [SLOT.x, SLOT.y0 + 0.005, fz - 0.1 + 0.18 * sm(u / 0.12)], lying: 1, spin: 0};
    else { const v = u - 0.12, z = fz + 0.08 + Math.min(0.32, v * 0.9) * (1 - Math.exp(-v * 4)), bounce = Math.max(0, Math.sin(Math.min(1, v / 0.22) * Math.PI)) * 0.05 * Math.exp(-v * 3);
      const y = v < 0.16 ? (SLOT.y0 + 0.005) * (1 - (v / 0.16) ** 2) : bounce; can = {p: [SLOT.x, Math.max(0, y), z], lying: 1, spin: -v * 9 * Math.exp(-v * 2)}; } }
  return {mini, flap, can};
}

export type VMState = {lit?: number; drop?: number};
export const VendingMachine: React.FC<{s?: VMState}> = ({s = {}}) => {
  const M = useMemo(buildMachine, []), lit = s.lit ?? 1;
  const back = M.mats.back as THREE.MeshBasicMaterial; back.color.set(lit > 0.5 ? (RC_KITS.suburb ? '#ffffff' : '#fff6dc') : '#5a6068');
  (M.mats.strip as THREE.MeshBasicMaterial).color.setRGB(2.4 * lit + 0.3, 2.2 * lit + 0.3, 1.8 * lit + 0.3);
  for (const k of ['body', 'side']) (M.mats[k] as THREE.MeshToonMaterial).emissive.set(BODY).multiplyScalar(EMI * lit);
  (M.mats.col as THREE.MeshToonMaterial).emissive.set('#262626').multiplyScalar(EMI_COL * lit);
  const d = dropPose(s.drop ?? -1), fz = VM.D / 2;
  return (<group position={VM.p} rotation={[0, VM.ry, 0]}>
    {M.objs.map((o, i) => <primitive key={i} object={o} />)}
    {/* the picked soda (row 2, middle) waits on its shelf until it drops */}
    {!d && <group position={[COLS[1], SHELF_Y[1] + 0.046, 0.15]}><mesh geometry={DYN.miniGeo} material={DYN.mini} /><mesh geometry={DYN.miniInk} material={DYN.ink} /></group>}
    {d?.mini && <group position={[COLS[1], d.mini.y + 0.04, d.mini.z]}><mesh geometry={DYN.miniGeo} material={DYN.mini} /><mesh geometry={DYN.miniInk} material={DYN.ink} /></group>}
    <group position={[SLOT.x, SLOT.y1 - 0.01, fz - 0.035]} rotation={[-(d?.flap ?? 0), 0, 0]}><mesh geometry={DYN.flapGeo} material={DYN.flap} /><mesh geometry={DYN.flapInk} material={DYN.ink} /></group>
    {d?.can && <SodaCan p={d.can.p} lying={d.can.lying} spin={d.can.spin} />}
  </group>);
};

/** orange cord (tube along CORD, with small natural wiggles) + plug at the socket */
const cordOf = (C: V3[]) => {
  const pts = C.map((p) => new THREE.Vector3(...p)), curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const n = 260, wig: THREE.Vector3[] = [];
  for (let i = 0; i <= n; i++) { const u = i / n, p = curve.getPoint(u), t = curve.getTangent(u), side = new THREE.Vector3(-t.z, 0, t.x).normalize();
    const w = u > 0.04 && u < 0.86 ? 0.06 * Math.sin(u * 61) + 0.03 * Math.sin(u * 143 + 1) : 0; p.addScaledVector(side, w); wig.push(p); }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wig), 600, 0.019, 8, false); };
/** loose = the wall is gone: the last stretch lies on the grass, plug on its side at CORD_LOOSE_END */
export const CORD_LOOSE_END: V3 = [-5.32, 0.035, -2.95];
const CORD_LOOSE: V3[] = [...CORD.slice(0, -2), [CORD_LOOSE_END[0] - 0.03, 0.025, CORD_LOOSE_END[2] + 0.06]];
const cordGeo = (() => { if (typeof document === 'undefined') return null as any; return cordOf(CORD); })();
const cordLooseGeo = (() => { if (typeof document === 'undefined') return null as any; return cordOf(CORD_LOOSE); })();
export const Cord: React.FC<{loose?: boolean}> = ({loose = false}) => {
  const m = useMemo(() => ({tube: pb('rubber', {color: CORD_COL, emissive: new THREE.Color(CORD_COL).multiplyScalar(RC_KITS.suburb ? 0.05 : 0.12)}), plug: pb('plastic', {color: CORD_COL}), ink: inkMesh(cordGeo), inkL: inkMesh(cordLooseGeo)}), []);
  const s = CORD[CORD.length - 1], e = CORD_LOOSE_END;
  return (<group>
    <mesh geometry={loose ? cordLooseGeo : cordGeo} material={m.tube} castShadow /><primitive object={loose ? m.inkL : m.ink} />
    {loose ? <group position={e} rotation={[0, 0.3, 0]}>
      <mesh geometry={BOX} material={m.plug} scale={[0.07, 0.06, 0.09]} castShadow />
      {[-0.018, 0.018].map((x) => <mesh key={x} geometry={BOX} material={DYN.rim} position={[x, 0, -0.065]} scale={[0.008, 0.02, 0.04]} />)}
    </group>
      : <mesh geometry={BOX} material={m.plug} position={[s[0] + 0.02, s[1], s[2]]} scale={[0.07, 0.07, 0.06]} castShadow />}
  </group>);
};

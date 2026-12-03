// Modern suburban street: Gus's house (+ attached garage), lawns, driveway, path, sidewalks, street, neighbour houses,
// trees, shrubs, painted sky. Static pieces are merged per material (built once) and inked with inverted hulls.
// Story state on the house (doorknob, front door, ...) is rendered separately so it can vanish.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {lookToon, LOOK_SKY, LOOK_PREM} from '../../look/look';
import {rcMat, RC_KITS, type RcKind, type RcMapOpt} from '../../look/rc';
import {drawAsphalt, drawSidewalk, drawBrick, drawMatcap} from '../../look/draw';
import {Build, BOX, CYL, SPH, TAPER, FLARE, CONE, INK, dark, cv, tex, R, inkMesh, type V3} from './ink';
import {HOUSE, GARAGE, DOOR, KNOB, WINDOWS, SOCKET, SHRUBS, TREES, NEIGH, rowHouses, type RowKind, HYDRANT, LAMP, MAILBOX, WALK_N, CURB, STREET_F, WALK_F, STREET_Y} from './suburbData';

const toon = lookToon;
/** RC2: reference material class (look/rc.tsx) or the original toon ramp */
const pb = (k: RcKind, o: THREE.MeshPhysicalMaterialParameters, maps?: RcMapOpt) => RC_KITS.suburb ? rcMat(k, o, maps) : toon(o as THREE.MeshToonMaterialParameters);
/** RC3: relief that follows a painted kit texture */
const cvOf = (t: THREE.Texture) => t.image as HTMLCanvasElement;
const glassM = (o: THREE.MeshBasicMaterialParameters) => RC_KITS.suburb ? rcMat('glass', o as THREE.MeshPhysicalMaterialParameters) : new THREE.MeshBasicMaterial(o);
const WALL = '#efd9a0', TRIM = '#fbf6ea', ROOF = '#4a4a5e', SHUTTER = '#2f6f73', FRONT_DOOR = '#c8432a';

// ---------------- painted textures ----------------
function paintLawn() {   // 4 m tile: two mown stripes + blade strokes
  const c = cv(512, 512), g = c.getContext('2d')!, rnd = R(41);
  g.fillStyle = '#86ad4c'; g.fillRect(0, 0, 256, 512); g.fillStyle = '#79a145'; g.fillRect(256, 0, 256, 512);
  for (let k = 0; k < 5200; k++) { const x = rnd() * 512, y = rnd() * 512, l = 4 + rnd() * 7, a = (rnd() - 0.5) * 0.7;
    g.strokeStyle = rnd() < 0.62 ? `rgba(40,72,22,${0.18 + rnd() * 0.22})` : `rgba(206,230,140,${0.18 + rnd() * 0.25})`; g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.sin(a) * l, y - Math.cos(a) * l); g.stroke(); }
  for (let k = 0; k < 26; k++) { g.fillStyle = 'rgba(40,72,22,.10)'; g.beginPath(); g.ellipse(rnd() * 512, rnd() * 512, 20 + rnd() * 40, 10 + rnd() * 20, rnd() * 3, 0, 7); g.fill(); }
  return tex(c, true);
}
function paintSiding() {   // 1 m: 8 lap boards, light grey-white (tinted by vertex colour)
  const c = cv(256, 256), g = c.getContext('2d')!, rnd = R(7); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 8; i++) { const y = i * 32; const gr = g.createLinearGradient(0, y, 0, y + 32); gr.addColorStop(0, 'rgba(36,23,38,.16)'); gr.addColorStop(0.25, 'rgba(36,23,38,0)'); gr.addColorStop(1, 'rgba(255,255,255,.0)');
    g.fillStyle = gr; g.fillRect(0, y, 256, 32); g.fillStyle = 'rgba(36,23,38,.42)'; g.fillRect(0, y, 256, 2.5); g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(0, y + 2.5, 256, 2); }
  for (let k = 0; k < 400; k++) { g.fillStyle = `rgba(36,23,38,${rnd() * 0.05})`; g.fillRect(rnd() * 256, rnd() * 256, 3, 3); }
  return tex(c, true);
}
function paintShingles() {   // 1 m: 5 staggered rows
  const c = cv(256, 256), g = c.getContext('2d')!, rnd = R(13); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 5; r++) for (let i = -1; i < 6; i++) { const x = i * 48 + (r % 2 ? 24 : 0), y = r * 51.2, k = 0.82 + rnd() * 0.18;
    g.fillStyle = `rgb(${255 * k},${255 * k},${255 * k})`; g.fillRect(x + 1, y, 46, 50); g.fillStyle = 'rgba(36,23,38,.35)'; g.fillRect(x, y + 46, 48, 5); g.fillRect(x, y, 2, 50); }
  return tex(c, true);
}
function paintWindow(seed: number, curtain: string) {   // glass with sky reflection, curtains, cross muntins
  const c = cv(256, 256), g = c.getContext('2d')!, rnd = R(seed);
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#9cc4ee'); gr.addColorStop(0.55, '#5a7aa8'); gr.addColorStop(1, '#2e3a58'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  g.fillStyle = 'rgba(255,240,210,.18)'; g.fillRect(40, 60, 176, 196);
  g.fillStyle = curtain; g.beginPath(); g.moveTo(0, 0); g.lineTo(70, 0); g.quadraticCurveTo(40, 120, 52, 256); g.lineTo(0, 256); g.fill(); g.beginPath(); g.moveTo(256, 0); g.lineTo(186, 0); g.quadraticCurveTo(216, 120, 204, 256); g.lineTo(256, 256); g.fill();
  g.fillStyle = 'rgba(36,23,38,.18)'; for (let k = 0; k < 4; k++) { g.fillRect(14 + k * 12, 0, 3, 256); g.fillRect(200 + k * 12, 0, 3, 256); }
  g.fillStyle = 'rgba(255,255,255,.32)'; g.beginPath(); g.moveTo(120 + rnd() * 30, 0); g.lineTo(170 + rnd() * 30, 0); g.lineTo(90, 256); g.lineTo(40, 256); g.closePath(); g.fill();
  g.fillStyle = TRIM; g.fillRect(122, 0, 12, 256); g.fillRect(0, 122, 256, 12); g.strokeStyle = INK; g.lineWidth = 3; g.strokeRect(122, 0, 12, 256); g.strokeRect(0, 122, 256, 12);
  g.lineWidth = 8; g.strokeRect(0, 0, 256, 256);
  return tex(c);
}
function paintGarageDoor() {   // 4 rows of raised panels, top row windows
  const c = cv(512, 320), g = c.getContext('2d')!; g.fillStyle = '#f4efe4'; g.fillRect(0, 0, 512, 320);
  for (let r = 0; r < 4; r++) { const y = r * 80; g.fillStyle = 'rgba(36,23,38,.45)'; g.fillRect(0, y, 512, 4);
    for (let i = 0; i < 4; i++) { const x = 14 + i * 124; if (r === 0) { const gr = g.createLinearGradient(0, y + 16, 0, y + 64); gr.addColorStop(0, '#8fb4dc'); gr.addColorStop(1, '#3a4a68'); g.fillStyle = gr; g.fillRect(x, y + 18, 110, 46); g.strokeStyle = INK; g.lineWidth = 4; g.strokeRect(x, y + 18, 110, 46); continue; }
      g.fillStyle = 'rgba(36,23,38,.14)'; g.fillRect(x, y + 14, 110, 56); g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(x, y + 14, 110, 4); g.fillRect(x, y + 14, 4, 56); g.fillStyle = 'rgba(36,23,38,.3)'; g.fillRect(x, y + 66, 110, 4); g.fillRect(x + 106, y + 14, 4, 56); } }
  g.strokeStyle = INK; g.lineWidth = 8; g.strokeRect(0, 0, 512, 320); return tex(c);
}
function paintDoor() {   // 6 raised panels, grey-white (tinted by the door colour)
  const c = cv(128, 256), g = c.getContext('2d')!; g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 256);
  for (const [x, y, w, h] of [[16, 16, 42, 70], [70, 16, 42, 70], [16, 100, 42, 60], [70, 100, 42, 60], [16, 174, 42, 66], [70, 174, 42, 66]]) {
    g.fillStyle = 'rgba(36,23,38,.16)'; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(255,255,255,.8)'; g.fillRect(x, y, w, 3); g.fillRect(x, y, 3, h); g.fillStyle = 'rgba(36,23,38,.38)'; g.fillRect(x, y + h - 3, w, 3); g.fillRect(x + w - 3, y, 3, h); }
  g.strokeStyle = INK; g.lineWidth = 6; g.strokeRect(0, 0, 128, 256); return tex(c);
}
function paintSky() {
  const SK = LOOK_SKY.day, c = cv(2048, 512), g = c.getContext('2d')!, rnd = R(5), gr = g.createLinearGradient(0, 0, 0, 512);
  SK.stops.forEach(([k, col]) => gr.addColorStop(k, col)); g.fillStyle = gr; g.fillRect(0, 0, 2048, 512);
  for (let i = 0; i < 18; i++) { const x = rnd() * 2048, y = 50 + rnd() * 190, s = 0.6 + rnd() * 1.2; g.fillStyle = SK.cloud;
    for (let k = 0; k < 6; k++) { g.beginPath(); g.ellipse(x + k * 34 * s, y - Math.sin(k / 5 * Math.PI) * 18 * s, 44 * s, 26 * s, 0, 0, 7); g.fill(); } g.fillStyle = SK.cloudShade; g.fillRect(x - 40 * s, y + 8 * s, 240 * s, 10 * s); }
  // hazy distant tree line + roofs
  for (const [top, col] of [[392, 'rgba(150,182,170,.75)'], [418, 'rgba(118,156,128,.85)']] as [number, string][]) { g.fillStyle = col; let x = 0;
    while (x < 2048) { const r = 14 + rnd() * 26; g.beginPath(); g.arc(x, top + 20 - rnd() * 18, r, 0, 7); g.fill(); g.fillRect(x - r, top + 20, 2 * r, 200); x += r * 1.1; } }
  return tex(c, true);
}

// ---------------- geometry helpers ----------------
/** unit gable prism: triangle (base -0.5..0.5, apex height 1) extruded 1 along local z (centred) */
const GABLE = (() => { const s = new THREE.Shape(); s.moveTo(-0.5, 0); s.lineTo(0.5, 0); s.lineTo(0, 1); s.closePath(); const g = new THREE.ExtrudeGeometry(s, {depth: 1, bevelEnabled: false}); g.translate(0, 0, -0.5); return g; })();
/** gable roof over a box: ridge along x (alongX) or z; two shingle planes with eaves + the attic prism */
function gableRoof(b: Build, cx: number, cz: number, lenX: number, depZ: number, wall: number, ridge: number, eave: number, roof: string, wallCol: string, alongX = true) {
  const half = (alongX ? depZ : lenX) / 2, len = alongX ? lenX : depZ, dy = ridge - wall, a = Math.atan2(dy, half);
  b.add('siding', GABLE, wallCol, [cx, wall, cz], alongX ? [depZ, dy, lenX] : [lenX, dy, depZ], alongX ? [0, Math.PI / 2, 0] : [0, 0, 0], {uvs: [1, 1]});
  const L = Math.hypot(half + eave, dy * (1 + eave / half));
  for (const s of [-1, 1]) {
    const mx = s * (half + eave) / 2, my = ridge - dy * (1 + eave / half) / 2 + 0.05;
    if (alongX) b.box('roof', roof, [cx, my, cz + mx], [len + 2 * eave, 0.1, L], [s * a, 0, 0], {uvs: [1, 1]});
    else b.box('roof', roof, [cx + mx, my, cz], [L, 0.1, len + 2 * eave], [0, 0, -s * a], {uvs: [1, 1]});
  }
  if (alongX) b.box('col', dark(roof, 0.8), [cx, ridge + 0.09, cz], [len + 2 * eave + 0.02, 0.1, 0.16]);
  else b.box('col', dark(roof, 0.8), [cx, ridge + 0.09, cz], [0.16, 0.1, len + 2 * eave + 0.02]);
}
function windowAt(b: Build, x: number, w: number, h: number, sill: number, zf: number, shutter?: string) {
  const y = sill + h / 2;
  b.quad('glass', [x, y, zf + 0.012], [w, h]);
  b.box('col', TRIM, [x, sill + h + 0.05, zf + 0.04], [w + 0.18, 0.1, 0.08]); b.box('col', TRIM, [x, sill - 0.04, zf + 0.07], [w + 0.24, 0.07, 0.14]);
  for (const s of [-1, 1]) b.box('col', TRIM, [x + s * (w / 2 + 0.04), y, zf + 0.04], [0.08, h + 0.1, 0.08]);
  if (shutter) for (const s of [-1, 1]) b.box('col', shutter, [x + s * (w / 2 + 0.26), y, zf + 0.03], [0.34, h + 0.06, 0.04]);
}
function tree(b: Build, x: number, z: number, s: number) {
  b.add('col', TAPER, '#6b4a32', [x, 1.2 * s, z], [0.16 * s, 2.4 * s, 0.16 * s]);
  const gs = ['#4d8f5a', '#5a9a4a', '#3f7a4a'];
  for (const [dx, dy, dz, r, k] of [[0, 3.0, 0, 1.25, 0], [-0.8, 2.5, 0.3, 0.95, 1], [0.8, 2.55, -0.2, 0.9, 2], [0.1, 3.8, 0.1, 0.85, 1]] as number[][]) b.add('col', SPH, gs[k], [x + dx * s, dy * s, z + dz * s], [r * s, r * 0.92 * s, r * s]);
}
function shrub(b: Build, x: number, z: number, r: number, k: number) {
  const gs = ['#3f7a4a', '#4d8f5a'];
  b.add('col', SPH, gs[k % 2], [x, r * 0.7, z], [r, r * 0.8, r * 0.9]); b.add('col', SPH, gs[(k + 1) % 2], [x + r * 0.45, r * 0.5, z + r * 0.2], [r * 0.6, r * 0.55, r * 0.6]);
}
/** simple neighbour house in local space (front at z = 0 facing +z) */
function neighbour(b: Build, w: number, d: number, wall: string, roof: string, door: string, seed: number) {
  b.box('siding', wall, [0, 1.25, -d / 2], [w, 2.5, d], undefined, {uvs: [1, 1]});
  b.box('col', '#a89a88', [0, 0.12, -d / 2], [w + 0.04, 0.24, d + 0.04]);
  gableRoof(b, 0, -d / 2, w, d, 2.5, 4.0, 0.35, roof, wall);
  const dx = (seed % 2 ? -1 : 1) * w * 0.18;
  b.box('col', door, [dx, 0.85, 0.03], [0.85, 1.7, 0.06]); b.box('col', TRIM, [dx, 1.75, 0.04], [1.05, 0.1, 0.08]);
  for (const s of [-1, 1]) b.box('col', TRIM, [dx + s * 0.48, 0.85, 0.04], [0.08, 1.75, 0.08]);
  windowAt(b, -dx - w * 0.12, 1.4, 1.0, 0.85, 0); windowAt(b, dx + (dx > 0 ? 1 : -1) * 1.5, 0.9, 0.9, 0.95, 0);
  b.box('col', '#bdb5a8', [dx, 0.06, 0.4], [1.2, 0.12, 0.8]);
}

/** back-yard trees above the roofs + the row behind the far houses (x, z, size) */
export const YARD_TREES: [number, number, number][] = [[-2.5, -12, 1.3], [6.5, -13, 1.2], [-11, -11, 1.1], [16, -12, 1.25], [-22, -12, 1.2]];
export const FAR_TREES: [number, number, number][] = [[-13, 33.5, 1.1], [-5, 33, 1.1], [6, 33.5, 1.1], [12, 34, 1.1], [-20, 34, 1.1]];
/** opt-in per video: false = leave the painted sky / ball trees + shrubs out (nature.tsx Sky3D / Trees3D replace them) */
export type SuburbOpt = {sky?: boolean; trees?: boolean; row?: RowKind};

function buildSuburb(opt: SuburbOpt = {}) {
  const b = new Build();
  const g = (k: string, col: string, x0: number, x1: number, z0: number, z1: number, y: number, h: number, uvs?: [number, number]) =>
    b.box(k, col, [(x0 + x1) / 2, y - h / 2, (z0 + z1) / 2], [x1 - x0, h, z1 - z0], undefined, {uvs, ink: false});
  // ground: lawns (near + far side), sidewalks, curbs, street, driveway, path, flower bed
  g('lawn', '#ffffff', -70, 70, -60, WALK_N, 0, 0.1, [4, 4]); g('lawn', '#ffffff', -70, 70, WALK_F, 90, 0, 0.1, [4, 4]);
  g('walk', '#ffffff', -70, 70, WALK_N, CURB, 0.02, 0.12, [1.4, 1.4]); g('walk', '#ffffff', -70, 70, STREET_F, WALK_F, 0.02, 0.12, [1.4, 1.4]);
  g('col', '#b8b0a2', -70, 70, CURB, CURB + 0.18, 0.02, 0.14); g('col', '#b8b0a2', -70, 70, STREET_F - 0.18, STREET_F, 0.02, 0.14);
  g('street', '#ffffff', -70, 70, CURB + 0.18, STREET_F - 0.18, STREET_Y, 0.06, [3, 3]);
  g('walk', '#e8e2d6', GARAGE.x0 + 0.3, GARAGE.x1 - 0.3, GARAGE.z1, WALK_N, 0.014, 0.05, [3.4, 3.4]);
  g('walk', '#ffffff', DOOR.x - 0.45, DOOR.x + 0.45, 0.7, WALK_N, 0.016, 0.05, [0.9, 0.9]);
  g('col', '#6b4a32', HOUSE.x0 - 0.2, HOUSE.x1, 0, 1.15, 0.01, 0.05); g('col', '#6b4a32', HOUSE.x0 - 1.0, HOUSE.x0, -6.5, 1.15, 0.01, 0.05);
  // neighbours
  (opt.row ? rowHouses(opt.row) : NEIGH).forEach(([x, z, w, d, f, wall, roof, door], i) => { b.base = new THREE.Matrix4().makeTranslation(x, 0, z); if (f < 0) b.base.multiply(new THREE.Matrix4().makeRotationY(Math.PI)); neighbour(b, w, d, wall, roof, door, i);
    b.base = new THREE.Matrix4(); g('walk', '#e8e2d6', x + w / 2 - 3.6, x + w / 2 - 0.4, f > 0 ? z : f < 0 ? STREET_F : z, f > 0 ? WALK_N : z, 0.014, 0.05, [3.4, 3.4]); });
  b.base = new THREE.Matrix4();
  // trees, shrubs, back-yard trees above the roofs
  if (opt.trees !== false) {
    TREES.forEach(([x, z, s]) => tree(b, x, z, s)); for (const [x, z, s] of YARD_TREES) tree(b, x, z, s);
    SHRUBS.forEach(([x, z, r], i) => shrub(b, x, z, r, i));
    for (const [x, z, s] of FAR_TREES) tree(b, x, z, s);
  }
  // private mailbox on a post
  { const [x, , z] = MAILBOX; b.box('col', '#f4efe4', [x, 0.45, z], [0.08, 0.9, 0.08]); b.box('col', '#2b2a33', [x, 0.98, z], [0.2, 0.18, 0.42]); b.add('col', CYL, '#2b2a33', [x, 1.07, z], [0.1, 0.42, 0.1], [Math.PI / 2, 0, 0]);
    b.box('col', '#c8432a', [x + 0.11, 1.08, z - 0.08], [0.02, 0.2, 0.05]); }
  // downtown-kit street furniture (fire hydrant + lamp post) as curb details
  { const [x, , z] = HYDRANT; b.add('col', TAPER, '#c8432a', [x, 0.3, z], [0.14, 0.56, 0.14]); b.add('col', SPH, '#c8432a', [x, 0.58, z], [0.1, 0.11, 0.1]); b.box('col', '#c8432a', [x, 0.36, z], [0.32, 0.07, 0.07]); b.add('col', CYL, '#2e2a33', [x, 0.04, z], [0.15, 0.08, 0.15]); }
  { const [x, , z] = LAMP; b.add('col', TAPER, '#2e2a33', [x, 1.7, z], [0.065, 3.4, 0.065]); b.add('col', FLARE, '#2e2a33', [x, 0.25, z], [0.16, 0.5, 0.16]); b.add('col', CONE, '#2f6f73', [x, 3.5, z], [0.5, 0.25, 0.5], undefined, {ink: false}); b.add('lamp', SPH, '#ffffff', [x, 3.38, z], [0.1, 0.1, 0.1], undefined, {ink: false}); }
  const walkT = drawSidewalk(LOOK_PREM.sidewalk), streetT = drawAsphalt(LOOK_PREM.asphalt);
  const mats: Record<string, THREE.Material> = {
    col: pb('paint', {vertexColors: true}, {k: 'paint', normal: 0.6}), lawn: pb('grass', {map: paintLawn(), vertexColors: true}, {k: 'lawn', diffuse: true, normal: 0.45, ao: 0.55}),
    siding: pb('wall', {map: paintSiding(), vertexColors: true}, {k: 'siding'}), roof: pb('roof', {map: paintShingles(), vertexColors: true}, {k: 'shingles'}),
    walk: pb('concrete', {map: walkT, vertexColors: true}, {k: 'concrete', src: cvOf(walkT)}), street: pb('asphalt', {map: streetT, vertexColors: true}, {k: 'asphalt', src: cvOf(streetT)}),
    glass: glassM({map: paintWindow(3, '#e8dcc0'), color: new THREE.Color(0.92, 0.9, 0.88)}), lamp: new THREE.MeshBasicMaterial({color: new THREE.Color(1.6, 1.4, 1.0)}),
  };
  const out = b.meshes(mats, ['lawn', 'walk', 'street', 'glass', 'lamp']);
  if (opt.sky === false) return out;
  const sky = new THREE.Mesh(new THREE.CylinderGeometry(160, 160, 130, 48, 1, true), new THREE.MeshBasicMaterial({map: paintSky(), side: THREE.BackSide, fog: false, color: RC_KITS.suburb ? new THREE.Color(0.74, 0.8, 0.96) : 0xffffff}));   // RC2: deeper reference-blue sky (v3 p95 0.925)
  (sky.material as THREE.MeshBasicMaterial).map!.repeat.set(2, 1); sky.position.set(0, 50, 10); sky.frustumCulled = false; out.push(sky);
  const cap = new THREE.Mesh(new THREE.CircleGeometry(160, 32), new THREE.MeshBasicMaterial({color: LOOK_SKY.day.cap, side: THREE.DoubleSide, fog: false})); cap.rotation.x = Math.PI / 2; cap.position.set(0, 114, 10); out.push(cap);
  return out;
}

/** opt-in hollow front (HouseState.open): 1 = living room behind the front door, 2 = also the kitchen wall gone (empty kitchen room).
 *  Front rooms x RX0..RX1, depth RD, ceiling RC, floor on the foundation (RF); partition PX between living room and kitchen. */
const RX0 = -2.4, RX1 = 3.4, RD = 3.2, RC = 2.3, RF = 0.27, PX: [number, number] = [0.18, 0.3], FT = 0.12;
function frontRooms(b: Build, kitchenGone: boolean) {
  const H = HOUSE, dl = DOOR.x - DOOR.w / 2, dr = DOOR.x + DOOR.w / 2, S = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) =>
    b.box('siding', WALL, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], [x1 - x0, y1 - y0, z1 - z0], undefined, {uvs: [1, 1]});
  S(H.x0, H.x1, 0, H.wall, H.z0, -RD); S(H.x0, RX0, 0, H.wall, -RD, 0); S(RX1, H.x1, 0, H.wall, -RD, 0); S(RX0, RX1, RC, H.wall, -RD, 0);
  S(RX0, dl, 0, RC, -FT, 0); S(dl, dr, DOOR.h, RC, -FT, 0);
  if (kitchenGone) { const K = {x0: 0.3, x1: 3.0, y0: 0.28}; S(dr, K.x0, 0, RC, -FT, 0); S(K.x0, K.x1, 0, K.y0, -FT, 0); S(K.x1, RX1, 0, RC, -FT, 0); }
  else S(dr, RX1, 0, RC, -FT, 0);
  S(PX[0], PX[1], 0, RC, -RD, -FT);
  const P = (k: string, col: string, p: V3, s: V3) => b.box(k, col, p, s, undefined, {ink: false}), zi = -RD, zm = (-RD - FT) / 2, dz = RD - FT;
  // living room: warm walls, wood floor, ceiling; sofa under a picture, rug, floor lamp, plant
  const lx = (RX0 + PX[0]) / 2, lw = PX[0] - RX0, LW = '#e8cfa8', hy = (RF + RC) / 2, hh = RC - RF;
  P('floor', '#b07a4c', [lx, RF - 0.005, zm], [lw, 0.01, dz]); P('col', '#f3ece0', [lx, RC - 0.01, zm], [lw, 0.02, dz]);
  P('col', LW, [lx, hy, zi + 0.01], [lw, hh, 0.02]); P('col', dark(LW, 0.92), [RX0 + 0.01, hy, zm], [0.02, hh, dz]); P('col', dark(LW, 0.92), [PX[0] - 0.01, hy, zm], [0.02, hh, dz]);
  P('col', '#fbf6ea', [lx, RF + 0.05, zi + 0.025], [lw, 0.1, 0.02]);
  b.box('col', '#5d7fa6', [-1.0, RF + 0.006, -1.95], [1.7, 0.012, 1.25]); b.box('col', '#e8d9b4', [-1.0, RF + 0.008, -1.95], [1.4, 0.012, 0.95]);
  const SO = '#3f6f8f', SC = '#5b8fb4';
  b.box('col', SO, [-1.0, RF + 0.2, -2.78], [1.7, 0.4, 0.75]); b.box('col', SO, [-1.0, RF + 0.62, -3.07], [1.7, 0.52, 0.2]);
  for (const s of [-1, 1]) b.box('col', SO, [-1.0 + s * 0.8, RF + 0.3, -2.78], [0.18, 0.6, 0.78]);
  for (const s of [-1, 1]) b.box('col', SC, [-1.0 + s * 0.36, RF + 0.46, -2.72], [0.68, 0.14, 0.6]);
  b.box('col', '#3b2a20', [-1.0, 1.72, -3.16], [0.92, 0.62, 0.04]); P('col', '#9fd0ec', [-1.0, 1.78, -3.135], [0.8, 0.38, 0.01]); P('col', '#7fb04a', [-1.0, 1.55, -3.134], [0.8, 0.14, 0.01]);
  P('col', '#f2b234', [-0.78, 1.86, -3.132], [0.12, 0.12, 0.01]);
  b.add('col', CYL, '#2b2a33', [-0.08, RF + 0.75, -2.9], [0.04, 1.5, 0.04]); b.add('col', CYL, '#2b2a33', [-0.08, RF + 0.015, -2.9], [0.28, 0.03, 0.28]);
  b.add('col', TAPER, '#f6e7b0', [-0.08, RF + 1.56, -2.9], [0.34, 0.3, 0.34]);
  b.add('col', CYL, '#c0643a', [-2.02, RF + 0.17, -2.85], [0.3, 0.34, 0.3]); b.add('col', SPH, '#5f9a3e', [-2.02, RF + 0.62, -2.85], [0.55, 0.6, 0.55]);
  // kitchen: empty room, pale patches where the cabinets hung / stood, outlet, capped pipe
  const kx = (PX[1] + RX1) / 2, kw = RX1 - PX[1], KW = '#b9c9ad';
  P('floor', '#b8ab94', [kx, RF - 0.005, zm], [kw, 0.01, dz]); P('col', '#f3ece0', [kx, RC - 0.01, zm], [kw, 0.02, dz]);
  P('col', KW, [kx, hy, zi + 0.01], [kw, hh, 0.02]); P('col', dark(KW, 0.92), [PX[1] + 0.01, hy, zm], [0.02, hh, dz]); P('col', dark(KW, 0.92), [RX1 - 0.01, hy, zm], [0.02, hh, dz]);
  P('col', '#d6e2cb', [kx, 1.78, zi + 0.025], [2.5, 0.7, 0.01]); P('col', '#d6e2cb', [kx, RF + 0.32, zi + 0.025], [2.5, 0.62, 0.01]);
  P('col', '#e3dccb', [kx, RF + 0.002, -2.88], [2.5, 0.006, 0.62]);
  b.box('col', '#f4efe4', [kx + 0.7, 1.15, zi + 0.04], [0.11, 0.16, 0.03]); b.add('col', CYL, '#9a9aa0', [kx - 0.4, RF + 0.45, zi + 0.08], [0.06, 0.14, 0.06], [Math.PI / 2, 0, 0]);
}
/** Gus's house: static shell (merged); open = opt-in hollow front rooms (see frontRooms) */
function buildHouse(noGarage = false, open = 0) {
  const b = new Build(), H = HOUSE, G = GARAGE, cx = (H.x0 + H.x1) / 2, w = H.x1 - H.x0, d = H.z1 - H.z0, cz = (H.z0 + H.z1) / 2;
  if (open) frontRooms(b, open === 2); else b.box('siding', WALL, [cx, H.wall / 2, cz], [w, H.wall, d], undefined, {uvs: [1, 1]});
  b.box('col', '#a89a88', [cx, 0.13, cz], [w + 0.05, 0.26, d + 0.05]);
  gableRoof(b, cx, cz, w, d, H.wall, H.ridge, H.eave, ROOF, WALL);
  for (const x of [H.x0, H.x1]) b.box('col', TRIM, [x + (x === H.x0 ? 0.04 : -0.04), H.wall / 2, H.z1 + 0.03], [0.12, H.wall, 0.08]);
  b.box('col', TRIM, [cx, H.wall - 0.06, H.z1 + 0.04], [w, 0.14, 0.1]);
  b.box('brick', '#ffffff', [H.x0 + 1.4, H.ridge - 0.2, -4.6], [0.7, 1.6, 0.7]); b.box('col', '#5a5866', [H.x0 + 1.4, H.ridge + 0.62, -4.6], [0.8, 0.08, 0.8]);
  // front door frame, stoop, porch light
  if (!open) b.box('col', '#2a2024', [DOOR.x, DOOR.h / 2, 0.01], [DOOR.w, DOOR.h, 0.03], undefined, {ink: false});
  b.box('col', TRIM, [DOOR.x, DOOR.h + 0.07, 0.05], [DOOR.w + 0.3, 0.14, 0.1]); for (const s of [-1, 1]) b.box('col', TRIM, [DOOR.x + s * (DOOR.w / 2 + 0.06), DOOR.h / 2, 0.05], [0.12, DOOR.h, 0.1]);
  b.box('col', '#bdb5a8', [DOOR.x, 0.07, 0.35], [1.2, 0.14, 0.7]); b.box('col', '#b0a898', [DOOR.x, 0.035, 0.85], [1.0, 0.07, 0.3]);
  b.box('col', '#2b2a33', [DOOR.x + 0.72, 1.32, 0.08], [0.14, 0.22, 0.1]); b.add('lamp', BOX, '#ffffff', [DOOR.x + 0.72, 1.32, 0.135], [0.09, 0.15, 0.01], undefined, {ink: false});
  // house number
  b.quad('number', [DOOR.x - 0.75, 1.3, 0.012], [0.3, 0.18]);
  // windows
  WINDOWS.forEach(([x, ww, hh, sill], i) => { if (!(open === 2 && i === 1)) windowAt(b, x, ww, hh, sill, 0, SHUTTER); });
  // garage
  const gx = (G.x0 + G.x1) / 2, gw = G.x1 - G.x0, gd = G.z1 - G.z0, gz = (G.z0 + G.z1) / 2;
  if (!noGarage) {
  b.box('siding', WALL, [gx, G.wall / 2, gz], [gw, G.wall, gd], undefined, {uvs: [1, 1]}); b.box('col', '#a89a88', [gx, 0.1, gz], [gw + 0.05, 0.2, gd + 0.05]);
  gableRoof(b, gx, gz, gw, gd, G.wall, G.ridge, 0.3, ROOF, WALL, false);
  b.quad('garage', [gx, 0.99, G.z1 + 0.012], [3.2, 1.95]); b.box('col', TRIM, [gx, 2.02, G.z1 + 0.04], [3.5, 0.12, 0.08]); for (const s of [-1, 1]) b.box('col', TRIM, [gx + s * 1.68, 1.0, G.z1 + 0.04], [0.12, 2.0, 0.08]);
  for (const s of [-1, 1]) b.box('col', TRIM, [gx + s * (gw / 2 - 0.04), G.wall / 2, G.z1 + 0.03], [0.1, G.wall, 0.08]);
  b.box('col', '#2b2a33', [gx + 1.95, 1.5, G.z1 + 0.08], [0.12, 0.2, 0.1]);
  } else b.box('col', '#a89a88', [gx, 0.03, gz], [gw + 0.05, 0.06, gd + 0.05]);   // bare slab where the garage stood
  // side-wall power socket (where the cord is plugged in)
  b.box('col', '#f4efe4', [SOCKET[0] - 0.01, SOCKET[1], SOCKET[2]], [0.03, 0.16, 0.11]);
  const num = (() => { const c = cv(256, 160), q = c.getContext('2d')!; q.fillStyle = '#2b2a33'; q.fillRect(0, 0, 256, 160); q.fillStyle = '#f2b234'; q.font = '900 110px "Archivo Black", Impact, sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('12', 128, 86); return tex(c); })();
  const brickT = drawBrick('#a84a2a', '#cdbb98');
  const mats: Record<string, THREE.Material> = {
    col: pb('paint', {vertexColors: true}, {k: 'paint', normal: 0.6}), siding: pb('wall', {map: paintSiding(), vertexColors: true}, {k: 'siding'}), roof: pb('roof', {map: paintShingles(), vertexColors: true}, {k: 'shingles'}),
    brick: pb('brick', {map: brickT, vertexColors: true}, {k: 'brick', src: cvOf(brickT)}),
    glass: glassM({map: paintWindow(9, '#d0532f'), color: new THREE.Color(0.95, 0.93, 0.9)}), garage: pb('paintMetal', {map: paintGarageDoor()}, {k: 'paintMetal', normal: 0.7}), lamp: new THREE.MeshBasicMaterial({color: new THREE.Color(1.5, 1.35, 1.0)}),
    number: new THREE.MeshBasicMaterial({map: num}),
  };
  if (open) mats.floor = pb('wood', {vertexColors: true}, {k: 'wood', normal: 0.8});
  if (noGarage) delete mats.garage;
  return b.meshes(mats, ['glass', 'lamp', 'number']);
}

const DYN = (() => { if (typeof document === 'undefined') return null as any;
  const doorGeo = new THREE.BoxGeometry(DOOR.w - 0.04, DOOR.h - 0.03, 0.06), knobGeo = new THREE.SphereGeometry(0.045, 16, 12), plateGeo = new THREE.BoxGeometry(0.06, 0.16, 0.015);
  return {doorGeo, knobGeo, plateGeo, door: pb('wood', {map: paintDoor(), color: FRONT_DOOR}, {k: 'wood', normal: 0.8}), knob: RC_KITS.suburb ? rcMat('brass', {color: '#e0b24a'}) : new THREE.MeshMatcapMaterial({matcap: drawMatcap('brass')}),
    doorInk: inkMesh(doorGeo).geometry, knobInk: inkMesh(knobGeo).geometry, plateInk: inkMesh(plateGeo).geometry}; })();

export const Suburb: React.FC<{opt?: SuburbOpt}> = ({opt}) => { const objs = useMemo(() => buildSuburb(opt), [JSON.stringify(opt ?? {})]); return <group>{objs.map((o, i) => <primitive key={i} object={o} />)}</group>; };

/** story state of Gus's house: 1 = there, 0 = vanished (values in between = pop scale). garage: opt-in, 0 = only the bare slab */
export type HouseState = {house?: number; door?: number; knob?: number; garage?: number; open?: 0 | 1 | 2};
export const GusHouse: React.FC<{s?: HouseState}> = ({s = {}}) => {
  const noG = (s.garage ?? 1) <= 0, op = s.open ?? 0;
  const full = useMemo(() => buildHouse(), []), bare = useMemo(() => (noG ? buildHouse(true) : null), [noG]), inkM = useMemo(() => (inkMesh(DYN.doorGeo).material), []);
  const opened = useMemo(() => (op ? buildHouse(noG, op) : null), [noG, op]);
  const objs = opened ?? (noG && bare ? bare : full);
  const hv = s.house ?? 1, dv = s.door ?? 1, kv = s.knob ?? 1;
  if (hv <= 0) return null;
  return (<group scale={[1, hv, 1]}>
    {objs.map((o, i) => <primitive key={i} object={o} />)}
    {op > 0 && <><pointLight position={[-1.0, RC - 0.25, -1.4]} intensity={2.5} distance={6} decay={2} color="#ffe2b8" />
      <pointLight position={[(PX[1] + RX1) / 2, RC - 0.25, -1.4]} intensity={0.8} distance={6} decay={2} color="#fff3e0" /></>}
    {dv > 0 && <group position={[DOOR.x, DOOR.h / 2, 0.04]} scale={dv}>
      <mesh geometry={DYN.doorGeo} material={DYN.door} castShadow receiveShadow /><mesh geometry={DYN.doorInk} material={inkM} />
      {kv > 0 && <group position={[KNOB[0] - DOOR.x, KNOB[1] - DOOR.h / 2, 0.04]} scale={kv}>
        <mesh geometry={DYN.plateGeo} material={DYN.knob} position={[0, 0.03, 0]} /><mesh geometry={DYN.plateInk} material={inkM} position={[0, 0.03, 0]} />
        <mesh geometry={DYN.knobGeo} material={DYN.knob} position={[0, 0, 0.035]} /><mesh geometry={DYN.knobInk} material={inkM} position={[0, 0, 0.035]} />
      </group>}
    </group>}
  </group>);
};
export type {V3};

// Suburb kit, opt-in nature layer: gradient sky dome + 3D cumulus clouds (Sky3D); 3D trees, bushes, a tree belt behind both house
// rows and a hazy far tree ring on extended ground (Trees3D). A video uses it with <Suburb opt={{sky: false, trees: false}} />.
// Leaf clumps are noise-pushed icospheres with per-vertex shade (dark underside -> light top + leaf speckle), inked like the set.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {mergeGeometries, mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {rcMat, RC_KITS, RC_LIGHT} from '../../look/rc';
import {lookToon} from '../../look/look';
import {inkMat, R} from './ink';
import {TREES, SHRUBS, CURB, STREET_F, WALK_N, WALK_F} from './suburbData';
import {YARD_TREES, FAR_TREES} from './suburb';

const C = (h: string) => new THREE.Color(h);
const SUN = new THREE.Vector3(...RC_LIGHT.sunOff).normalize(), UP = new THREE.Vector3(0, 1, 0);
/** centre of the sky dome / far ring (middle of the street block) */
const MID_Z = 15;
/** smooth pseudo-noise, about -1..1 */
const nz = (x: number, y: number, z: number, s: number) => (Math.sin(x * 1.7 + s) * Math.sin(y * 2.3 + s * 1.3) * Math.sin(z * 1.9 + s * 0.7) * 1.6
  + Math.sin(x * 3.9 - z * 2.7 + s * 2.1) * Math.sin(y * 4.3 + x * 1.1 + s) * 0.6) / 1.6;

/** position-only welded copy with smooth normals (indexed), so every part merges and inks the same way */
function weld(g: THREE.BufferGeometry) { const p = new THREE.BufferGeometry(); p.setAttribute('position', g.attributes.position); if (g.index) p.setIndex(g.index); const w = mergeVertices(p, 1e-4); w.computeVertexNormals(); return w; }
const blobs = new Map<string, THREE.BufferGeometry>();
/** lumpy clump: icosphere pushed out by two noise octaves (fine = weight of the second, creasing octave) */
function blob(detail: number, seed: number, amp = 0.16, fine = 0.45) {
  const key = `${detail}:${seed}:${amp}:${fine}`; let g = blobs.get(key); if (g) return g;
  g = weld(new THREE.IcosahedronGeometry(1, detail)); const P = g.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i);
    v.multiplyScalar(1 + amp * nz(v.x * 2.2, v.y * 2.2, v.z * 2.2, seed) + amp * fine * nz(v.x * 5.3, v.y * 5.3, v.z * 5.3, seed + 3.1)); P.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); blobs.set(key, g); return g;
}
const TRUNK = weld(new THREE.CylinderGeometry(0.55, 1, 1, 10, 3, true));   // centred, height 1
const LIMB = (() => { const g = weld(new THREE.CylinderGeometry(0.45, 1, 1, 7, 1, true)); g.translate(0, 0.5, 0); return g; })();   // base at the origin, along +y
const FIR = (() => { const g = weld(new THREE.ConeGeometry(1, 1, 14, 4)), P = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = 1 + 0.14 * nz(x * 3, y * 3, z * 3, 5); P.setXYZ(i, x * k, y, z * k); }
  g.translate(0, 0.5, 0); g.computeVertexNormals(); return g; })();   // base at the origin, height 1

type Tint = (l: THREE.Vector3, w: THREE.Vector3) => THREE.Color;
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _l = new THREE.Vector3(), _w = new THREE.Vector3(), _c = new THREE.Color();
const M = (p: number[], s: number[], r: number[] = [0, 0, 0]) => _m.compose(new THREE.Vector3(p[0], p[1], p[2]), _q.setFromEuler(_e.set(r[0], r[1], r[2])), new THREE.Vector3(s[0], s[1], s[2])).clone();
const INK = inkMat();
/** merged vertex-coloured parts + one merged ink hull */
class Grow {
  parts: THREE.BufferGeometry[] = []; hulls: THREE.BufferGeometry[] = [];
  add(g: THREE.BufferGeometry, m: THREE.Matrix4, tint: Tint, ink = true) {
    const c = g.clone(); c.applyMatrix4(m);
    const L = g.attributes.position as THREE.BufferAttribute, P = c.attributes.position as THREE.BufferAttribute, col = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) { const k = tint(_l.fromBufferAttribute(L, i), _w.fromBufferAttribute(P, i)); col[i * 3] = k.r; col[i * 3 + 1] = k.g; col[i * 3 + 2] = k.b; }
    c.setAttribute('color', new THREE.BufferAttribute(col, 3)); this.parts.push(c);
    if (ink) { const h = new THREE.BufferGeometry(); h.setAttribute('position', c.attributes.position); h.setAttribute('normal', c.attributes.normal); h.setIndex(c.index); this.hulls.push(h); }
  }
  meshes(mat: THREE.Material, shadow: boolean): THREE.Object3D[] {
    if (!this.parts.length) return [];
    const m = new THREE.Mesh(mergeGeometries(this.parts)!, mat); m.castShadow = shadow; m.receiveShadow = true; m.frustumCulled = false;
    if (!this.hulls.length) return [m];
    const h = new THREE.Mesh(mergeGeometries(this.hulls)!, INK); h.frustumCulled = false; return [m, h];
  }
}

// ---------------- plants ----------------
type Pal = [THREE.Color, THREE.Color];
const LEAF: Pal[] = [[C('#2c5a30'), C('#7cb04c')], [C('#3a6128'), C('#a2c24e')], [C('#26503e'), C('#62a060')], [C('#2f5a26'), C('#8cba3e')]];
const FIRP: Pal = [C('#1f4a36'), C('#4f8a56')];
const BARK: Pal = [C('#4a3224'), C('#7a5638')];
/** dark underside -> light top (clump + whole crown) x leaf speckle */
const leafTint = (pal: Pal, cy: number, rad: number): Tint => (l, w) => {
  const t = THREE.MathUtils.clamp(0.42 + 0.38 * l.y + 0.3 * (w.y - cy) / rad, 0, 1), sp = 0.84 + 0.3 * (0.5 + 0.5 * nz(w.x * 2.9, w.y * 2.9, w.z * 2.9, 7));
  return _c.copy(pal[0]).lerp(pal[1], t).multiplyScalar(sp);
};
const barkTint: Tint = (_l2, w) => _c.copy(BARK[0]).lerp(BARK[1], 0.5 + 0.5 * nz(w.x * 9, w.y * 3, w.z * 9, 2));

/** round tree: trunk + 3 limbs + 10 leaf clumps (core, ring of 6, top 3); same size as the kit's ball tree (crown top ~4.6 s) */
function tree3d(G: Grow, x: number, z: number, s: number, seed: number, det: number, ink = true) {
  const rnd = R(seed * 131 + 7), pal = LEAF[seed % LEAF.length], a0 = rnd() * 6.283, lean = (rnd() - 0.5) * 0.08, cy = 3.15 * s;
  G.add(TRUNK, M([x, 1.3 * s, z], [0.17 * s, 2.6 * s, 0.17 * s], [lean, 0, lean]), barkTint, ink);
  for (let i = 0; i < 3; i++) { const a = a0 + i * 2.1, d = new THREE.Vector3(Math.cos(a) * 0.75, 1, Math.sin(a) * 0.75).normalize();
    G.add(LIMB, _m.compose(new THREE.Vector3(x, (1.75 + i * 0.2) * s, z), _q.setFromUnitVectors(UP, d), new THREE.Vector3(0.06 * s, 1.15 * s, 0.06 * s)).clone(), barkTint, ink); }
  const cl: number[][] = [[0, cy, 0, 1.15]];
  for (let i = 0; i < 6; i++) { const a = a0 + i * 1.047 + (rnd() - 0.5) * 0.5; cl.push([Math.cos(a) * 0.95, cy - 0.25 * s + rnd() * 0.5 * s, Math.sin(a) * 0.95, 0.72 + rnd() * 0.22]); }
  for (let i = 0; i < 3; i++) { const a = a0 + 0.5 + i * 2.09; cl.push([Math.cos(a) * 0.45, cy + (0.75 + rnd() * 0.3) * s, Math.sin(a) * 0.45, 0.62 + rnd() * 0.2]); }
  const tint = leafTint(pal, cy, 1.6 * s);
  cl.forEach(([dx, y, dz, r], i) => G.add(blob(det, (seed + i) % 6), M([x + dx * s, y, z + dz * s], [r * s, r * 0.9 * s, r * s], [rnd() * 3, rnd() * 3, 0]), tint, ink));
}
/** fir: short trunk + 4 stacked lumpy cones (top ~3.9 s) */
function fir3d(G: Grow, x: number, z: number, s: number, seed: number, pal: Pal = FIRP, ink = true) {
  const rnd = R(seed * 53 + 1), tint = leafTint(pal, 2.2 * s, 1.8 * s);
  G.add(TRUNK, M([x, 0.6 * s, z], [0.13 * s, 1.2 * s, 0.13 * s]), barkTint, ink);
  for (const [y, r, h] of [[0.8, 1.35, 1.5], [1.6, 1.1, 1.3], [2.3, 0.85, 1.1], [2.9, 0.6, 1.0]]) G.add(FIR, M([x, y * s, z], [r * s, h * s, r * s], [0, rnd() * 6.28, 0]), tint, ink);
}
/** bush: core clump + 4 side clumps (top ~1.5 r, like the kit shrub) */
function bush3d(G: Grow, x: number, z: number, r: number, seed: number, det = 2) {
  const rnd = R(seed * 17 + 5), pal = LEAF[(seed + 2) % LEAF.length], a0 = rnd() * 6.283;
  const tint = leafTint([pal[0].clone().multiplyScalar(0.9), pal[1].clone().multiplyScalar(0.85)], r * 0.6, r);
  G.add(blob(det, seed % 6), M([x, r * 0.6, z], [r * 0.95, r * 0.75, r * 0.9], [0, a0, 0]), tint);
  for (let i = 0; i < 4; i++) { const a = a0 + i * 1.57 + rnd() * 0.6, rr = r * (0.5 + rnd() * 0.2);
    G.add(blob(det, (seed + i + 1) % 6), M([x + Math.cos(a) * r * 0.6, rr * 0.75, z + Math.sin(a) * r * 0.5], [rr, rr * 0.85, rr], [rnd() * 3, rnd() * 3, 0]), tint); }
}

/** background tree belt: 4 rows behind Gus's row, 4 rows behind the far houses, a few at both street ends. x, z, size, fir? */
function belt(): [number, number, number, boolean][] {
  const rnd = R(77), o: [number, number, number, boolean][] = [];
  for (const [z0, st] of [[-16.5, 4.6], [-22, 5], [-28.5, 5.5], [-36, 6], [39, 4.8], [45, 5], [52, 5.5], [60, 6]])
    for (let x = -68 + rnd() * st; x < 68; x += st * (0.75 + rnd() * 0.5)) o.push([x, z0 + (rnd() - 0.5) * 3, 1.0 + rnd() * 0.6, rnd() < 0.3]);
  for (const sx of [-1, 1]) for (let k = 0; k < 14; k++) { const x = sx * (40 + rnd() * 28), z = -12 + rnd() * 50;
    if (z > WALK_N - 1.5 && z < WALK_F + 1.5) continue; o.push([x, z, 1.0 + rnd() * 0.6, rnd() < 0.3]); }
  return o;
}
/** hazy far tree ring (2 rows, radius 112-136 m) mixed toward the horizon haze, unlit, no ink; the street corridor stays open */
function farRing(G: Grow) {
  const rnd = R(303), haze = C('#a8bccf');
  for (const [rad, n] of [[112, 230], [128, 260]]) for (let i = 0; i < n; i++) {
    const a = (i + rnd() * 0.7) / n * 6.283, rr = rad + rnd() * 8, x = Math.cos(a) * rr, z = MID_Z + Math.sin(a) * rr;
    if (Math.abs(z - (CURB + STREET_F) / 2) < 9 && Math.abs(x) > 60) continue;
    const s = 2.0 + rnd() * 1.4, mix = rad > 120 ? 0.62 : 0.5, pal = LEAF[i % LEAF.length], hp: Pal = [pal[0].clone().lerp(haze, mix), pal[1].clone().lerp(haze, mix * 0.85)];
    if (rnd() < 0.3) { fir3d(G, x, z, s, i + 500, [FIRP[0].clone().lerp(haze, mix), FIRP[1].clone().lerp(haze, mix * 0.85)], false); continue; }
    const cy = 2.3 * s, tint = leafTint(hp, cy, 1.6 * s), b = rnd() * 6.283;
    G.add(TRUNK, M([x, 0.8 * s, z], [0.2 * s, 1.6 * s, 0.2 * s]), (_l2, _w2) => _c.copy(BARK[0]).lerp(haze, mix), false);
    for (const [dx, dy, r] of [[0, 0, 1.35], [0.95, -0.35, 0.95], [-0.95, -0.3, 0.9], [0.2, 0.85, 0.85]])
      G.add(blob(1, (i + dx * 3) % 6 | 0), M([x + Math.cos(b) * dx * s, cy + dy * s, z + Math.sin(b) * dx * s], [r * s, r * 0.9 * s, r * s], [0, b, 0]), tint, false);
  }
}
/** ground + street + sidewalks beyond the kit's 140 m lawn so the far ring stands on something */
function farGround(): THREE.Object3D[] {
  const mk = (geo: THREE.BufferGeometry, mat: THREE.Material, p: [number, number, number]) => { const m = new THREE.Mesh(geo, mat); m.rotation.x = -Math.PI / 2; m.position.set(...p); m.frustumCulled = false; return m; };
  const mat = (k: 'grass' | 'asphalt' | 'concrete', col: string) => RC_KITS.suburb ? rcMat(k, {color: col}) : lookToon({color: col});
  const o: THREE.Object3D[] = [mk(new THREE.RingGeometry(60, 240, 72, 1), mat('grass', '#7f9f4c'), [0, -0.22, MID_Z])];
  const street = mat('asphalt', '#5c5e6c'), walk = mat('concrete', '#b9b3a8');
  for (const sx of [-1, 1]) {
    const x = sx * 155;
    o.push(mk(new THREE.PlaneGeometry(170, STREET_F - CURB), street, [x, -0.1, (CURB + STREET_F) / 2]));
    o.push(mk(new THREE.PlaneGeometry(170, CURB - WALK_N), walk, [x, 0.02, (WALK_N + CURB) / 2]), mk(new THREE.PlaneGeometry(170, WALK_F - STREET_F), walk, [x, 0.02, (STREET_F + WALK_F) / 2]));
  }
  return o;
}

export function buildTrees() {
  const near = new Grow(), mid = new Grow(), far = new Grow();
  TREES.forEach(([x, z, s], i) => tree3d(near, x, z, s, i, 3)); YARD_TREES.forEach(([x, z, s], i) => tree3d(near, x, z, s, i + 10, 3));
  FAR_TREES.forEach(([x, z, s], i) => tree3d(near, x, z, s, i + 20, 2)); SHRUBS.forEach(([x, z, r], i) => bush3d(near, x, z, r, i, 3));
  belt().forEach(([x, z, s, fir], i) => { const det = Math.hypot(x, z - 12) < 34 ? 2 : 1; if (fir) fir3d(mid, x, z, s, i); else tree3d(mid, x, z, s, i + 40, det); });
  farRing(far);
  const leaf = RC_KITS.suburb ? rcMat('foliage', {vertexColors: true}) : lookToon({vertexColors: true});
  return [...near.meshes(leaf, true), ...mid.meshes(leaf, false), ...far.meshes(new THREE.MeshBasicMaterial({vertexColors: true, fog: false}), false), ...farGround()];
}
export const Trees3D: React.FC = () => { const objs = useMemo(buildTrees, []); return <group>{objs.map((o, i) => <primitive key={i} object={o} />)}</group>; };

// ---------------- sky ----------------
/** zenith -> mid -> horizon -> warm-lilac haze band; same blues as the painted sky after its RC2 tint */
export const SKY3D = {zen: '#3f7ad4', mid: '#87b0eb', hor: '#d3ddef', haze: '#e9dfe6', lit: '#f3f0f5', shade: '#c4c4e4', drift: 0.02};
/** 20 cumulus clouds around the block, 125-180 m out, 16-36 m wide, flat bottoms */
function cloudGeo() {
  const rnd = R(808), parts: THREE.BufferGeometry[] = [], down = new THREE.Vector3(0, -1, 0), v = new THREE.Vector3(), n = new THREE.Vector3();
  for (let c = 0; c < 20; c++) {
    const az = (c + rnd() * 0.8) / 20 * 6.283, dist = 125 + rnd() * 55, w = 16 + rnd() * 20, base = dist * (0.09 + rnd() * 0.22);
    const place = new THREE.Matrix4().makeTranslation(Math.cos(az) * dist, base, MID_Z + Math.sin(az) * dist).multiply(new THREE.Matrix4().makeRotationY(-az - Math.PI / 2));
    const puffs: number[][] = [], k = 5 + Math.floor(rnd() * 4);
    for (let i = 0; i < k; i++) { const px = -0.5 + i / (k - 1), r = w * (0.1 + 0.1 * Math.max(0, 1 - Math.abs(px) * 1.6) + rnd() * 0.04); puffs.push([px * w, r * 0.35, (rnd() - 0.5) * 0.15 * w, r]); }
    for (let i = 0; i < 2 + Math.floor(rnd() * 2); i++) { const r = w * (0.17 + rnd() * 0.08); puffs.push([(rnd() - 0.5) * 0.5 * w, w * (0.13 + rnd() * 0.06), (rnd() - 0.5) * 0.1 * w, r]); }
    puffs.forEach(([x, y, z, r], i) => {
      const g = blob(4, (c + i) % 6, 0.05, 0).clone(); g.applyMatrix4(place.clone().multiply(M([x, y, z], [r, r * 0.85, r], [0, rnd() * 6, 0])));
      const P = g.attributes.position as THREE.BufferAttribute, N = g.attributes.normal as THREE.BufferAttribute;
      for (let j = 0; j < P.count; j++) { v.fromBufferAttribute(P, j); if (v.y >= base) continue;
        P.setY(j, base - (base - v.y) * 0.08); n.fromBufferAttribute(N, j).lerp(down, 0.8).normalize(); N.setXYZ(j, n.x, n.y, n.z); }
      parts.push(g);
    });
  }
  return mergeGeometries(parts)!;
}
export function buildSky() {
  const S = SKY3D;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(230, 48, 24), new THREE.ShaderMaterial({
    uniforms: {zen: {value: C(S.zen)}, mid: {value: C(S.mid)}, hor: {value: C(S.hor)}, haze: {value: C(S.haze)}},
    vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 zen, mid, hor, haze; varying vec3 vD; void main(){ float h = normalize(vD).y;
      vec3 c = mix(haze, hor, smoothstep(-0.02, 0.07, h)); c = mix(c, mid, smoothstep(0.05, 0.38, h)); c = mix(c, zen, smoothstep(0.32, 0.95, h));
      gl_FragColor = vec4(c, 1.0); }`,
    side: THREE.BackSide, depthWrite: false, fog: false}));
  dome.position.set(0, 0, MID_Z); dome.renderOrder = -1; dome.frustumCulled = false;
  const clouds = new THREE.Mesh(cloudGeo(), new THREE.ShaderMaterial({
    uniforms: {sun: {value: SUN}, lit: {value: C(S.lit)}, shade: {value: C(S.shade)}, hor: {value: C(S.hor)}, ctr: {value: new THREE.Vector3(0, 0, MID_Z)}},
    vertexShader: 'varying vec3 vN; varying vec3 vP; void main(){ vN = normalize(mat3(modelMatrix) * normal); vec4 wp = modelMatrix * vec4(position, 1.0); vP = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }',
    fragmentShader: `uniform vec3 sun, lit, shade, hor, ctr; varying vec3 vN; varying vec3 vP; void main(){ vec3 n = normalize(vN);
      float k = smoothstep(0.15, 0.9, 0.55 * (dot(n, sun) * 0.5 + 0.5) + 0.45 * (n.y * 0.5 + 0.5));
      vec3 c = mix(shade, lit, k);
      float e = normalize(vP - ctr).y; c = mix(hor, c, 0.45 + 0.55 * smoothstep(0.03, 0.2, e));   // low clouds sink into the haze
      gl_FragColor = vec4(c, 1.0); }`,
    fog: false}));
  clouds.frustumCulled = false;
  return {dome, clouds};
}
/** f = frame (clouds drift slowly along +x) */
export const Sky3D: React.FC<{f: number}> = ({f}) => { const S = useMemo(buildSky, []); S.clouds.position.x = f * SKY3D.drift;
  return <><primitive object={S.dome} /><primitive object={S.clouds} /></>; };

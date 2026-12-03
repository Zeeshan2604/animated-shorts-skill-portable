// Suburb kit: merged-geometry builder (flat toon, vertex colours) + inverted-hull ink outlines for set pieces.
// Ink width is constant in screen space up to INK_FAR metres, then thins with distance (far houses stay light).
import * as THREE from 'three';
import {mergeGeometries, mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {lookColor} from '../../look/look';

export const INK = '#241726';
export type V3 = [number, number, number];
export const BOX = new THREE.BoxGeometry(1, 1, 1), CYL = new THREE.CylinderGeometry(1, 1, 1, 20), SPH = new THREE.SphereGeometry(1, 16, 12), PLANE = new THREE.PlaneGeometry(1, 1);
export const TAPER = new THREE.CylinderGeometry(0.55, 1, 1, 14), FLARE = new THREE.CylinderGeometry(0.4, 1, 1, 14), CONE = new THREE.CylinderGeometry(0.3, 1, 1, 14, 1, true);
const INK_W = 0.0021, INK_FAR = 10;
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _c = new THREE.Color();

/** BackSide hull pushed out along smoothed normals (view space, ~6 px @1080 wide) */
export const inkMat = (w = INK_W) => new THREE.ShaderMaterial({
  uniforms: {w: {value: w}, col: {value: new THREE.Color(INK)}},
  vertexShader: `uniform float w; void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vec3 n = normalize(normalMatrix * normal);
    mv.xyz += n * w * min(-mv.z, ${INK_FAR.toFixed(1)}); gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `uniform vec3 col; void main() { gl_FragColor = vec4(col, 1.0); }`,
  side: THREE.BackSide,
});
const INK_MAT = inkMat();
const hulls = new Map<string, THREE.BufferGeometry>();
/** position-only copy with welded vertices and smooth normals (so corners don't crack open) */
export function hullOf(g: THREE.BufferGeometry) {
  let h = hulls.get(g.uuid); if (h) return h;
  const p = new THREE.BufferGeometry(); p.setAttribute('position', g.attributes.position.clone()); if (g.index) p.setIndex(g.index.clone());
  h = mergeVertices(p, 1e-4); h.computeVertexNormals(); hulls.set(g.uuid, h); return h;
}
/** ink hull mesh for a geometry (same transform as its parent mesh) */
export const inkMesh = (g: THREE.BufferGeometry) => { const m = new THREE.Mesh(hullOf(g), INK_MAT); m.frustumCulled = false; return m; };

function fin(g: THREE.BufferGeometry, col: string, mat: THREE.Matrix4, uvMode: 'world' | 'keep', uvs: [number, number] = [1, 1]) {
  const c = g.index ? g.toNonIndexed() : g.clone(); c.applyMatrix4(mat);
  const n = c.attributes.position.count, P = c.attributes.position, N = c.attributes.normal, colA = new Float32Array(n * 3); _c.copy(lookColor(col));
  for (let i = 0; i < n; i++) colA.set([_c.r, _c.g, _c.b], i * 3);
  c.setAttribute('color', new THREE.BufferAttribute(colA, 3));
  const uv = c.attributes.uv as THREE.BufferAttribute;
  if (uvMode === 'world') for (let i = 0; i < n; i++) { const nx = Math.abs(N.getX(i)), ny = Math.abs(N.getY(i)), x = P.getX(i), y = P.getY(i), z = P.getZ(i);
    if (ny > 0.7) uv.setXY(i, x / uvs[0], z / uvs[1]); else if (nx > 0.7) uv.setXY(i, z / uvs[0], y / uvs[1]); else uv.setXY(i, x / uvs[0], y / uvs[1]); }
  if (c.attributes.uv1) c.deleteAttribute('uv1');
  return c;
}
export type AddOpt = {uv?: 'world' | 'keep'; uvs?: [number, number]; ink?: boolean};
export class Build {
  B: Record<string, THREE.BufferGeometry[]> = {}; I: THREE.BufferGeometry[] = []; base = new THREE.Matrix4();
  at(p: V3, s: V3, r: V3 = [0, 0, 0]) { _m.compose(new THREE.Vector3(...p), _q.setFromEuler(_e.set(...r)), new THREE.Vector3(...s)); return this.base.clone().multiply(_m); }
  add(k: string, g: THREE.BufferGeometry, col: string, p: V3, s: V3, r?: V3, o: AddOpt = {}) {
    const c = fin(g, col, this.at(p, s, r), o.uv ?? 'world', o.uvs); (this.B[k] ??= []).push(c); if (o.ink !== false) this.I.push(c); }
  box(k: string, col: string, p: V3, s: V3, r?: V3, o?: AddOpt) { this.add(k, BOX, col, p, s, r, o); }
  /** textured plane (uv kept 0..1), never inked */
  quad(k: string, p: V3, s: [number, number], r?: V3, col = '#ffffff') { this.add(k, PLANE, col, p, [s[0], s[1], 1], r, {uv: 'keep', ink: false}); }
  /** one mesh per material key + one merged ink hull */
  meshes(M: Record<string, THREE.Material>, noShadow: string[] = []): THREE.Object3D[] {
    const out: THREE.Object3D[] = [];
    for (const [k, list] of Object.entries(this.B)) { if (!M[k]) throw new Error('suburb: no material ' + k);
      const m = new THREE.Mesh(mergeGeometries(list)!, M[k]); m.castShadow = !noShadow.includes(k); m.receiveShadow = true; m.frustumCulled = false; out.push(m); }
    // each piece is welded on its own before the merge: welding across pieces averaged normals at shared corners (e.g. the machine's
    // window panels) and tilted long hull triangles through the neighbouring face -> diagonal crawling ink on the inner window wall
    if (this.I.length) { const hs = this.I.map((g) => { const p = new THREE.BufferGeometry(); p.setAttribute('position', g.attributes.position); const w = mergeVertices(p, 1e-4); w.computeVertexNormals(); return w; });
      const m = new THREE.Mesh(mergeGeometries(hs)!, INK_MAT); m.frustumCulled = false; out.push(m); }
    return out;
  }
}
export const dark = (c: string, k = 0.55) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();
export const cv = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export const tex = (c: HTMLCanvasElement, rep = false) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
export const R = (s: number) => () => ((s = (s * 16807 + 11) % 2147483647) / 2147483647);

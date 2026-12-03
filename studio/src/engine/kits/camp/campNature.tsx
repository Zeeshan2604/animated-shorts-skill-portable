// Living 1810 alpine camp environment: sky dome + sun halo + drifting 3D cumulus clouds, normal-mapped layered mountains,
// dense pine & oak perimeter forest with normal-mapped bark, instanced wind-swaying grass + wildflowers, and gliding sky birds.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {mergeGeometries, mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {RC_LIGHT} from '../../look/rc';
import {inkMat, R} from '../suburb/ink';
import {campMat} from './campMaps';

const C = (h: string) => new THREE.Color(h);
const cl = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const SUN = new THREE.Vector3(...RC_LIGHT.sunOff).normalize();
const UP = new THREE.Vector3(0, 1, 0);
const INK = inkMat();

const nz = (x: number, y: number, z: number, s: number) =>
  (Math.sin(x * 1.7 + s) * Math.sin(y * 2.3 + s * 1.3) * Math.sin(z * 1.9 + s * 0.7) * 1.6 +
    Math.sin(x * 3.9 - z * 2.7 + s * 2.1) * Math.sin(y * 4.3 + x * 1.1 + s) * 0.6) /
  1.6;

function weld(g: THREE.BufferGeometry) {
  const p = new THREE.BufferGeometry();
  p.setAttribute('position', g.attributes.position);
  if (g.attributes.uv) p.setAttribute('uv', g.attributes.uv);
  if (g.index) p.setIndex(g.index);
  const w = mergeVertices(p, 1e-4);
  w.computeVertexNormals();
  return w;
}

const blobs = new Map<string, THREE.BufferGeometry>();
function blob(detail: number, seed: number, amp = 0.16, fine = 0.45) {
  const key = `${detail}:${seed}:${amp}:${fine}`;
  let g = blobs.get(key);
  if (g) return g;
  g = weld(new THREE.IcosahedronGeometry(1, detail));
  const P = g.attributes.position as THREE.BufferAttribute,
    v = new THREE.Vector3(),
    uvs = new Float32Array(P.count * 2);
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i);
    const d = v.clone().normalize();
    uvs[i * 2] = Math.atan2(d.z, d.x) / Math.PI + 1;
    uvs[i * 2 + 1] = Math.acos(cl(d.y, -1, 1)) / Math.PI;
    v.multiplyScalar(
      1 + amp * nz(v.x * 2.2, v.y * 2.2, v.z * 2.2, seed) + amp * fine * nz(v.x * 5.3, v.y * 5.3, v.z * 5.3, seed + 3.1),
    );
    P.setXYZ(i, v.x, v.y, v.z);
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  g.computeVertexNormals();
  blobs.set(key, g);
  return g;
}

const _m = new THREE.Matrix4(),
  _q = new THREE.Quaternion(),
  _e = new THREE.Euler(),
  _l = new THREE.Vector3(),
  _w = new THREE.Vector3(),
  _c = new THREE.Color();
const M = (p: number[], s: number[], r: number[] = [0, 0, 0]) =>
  _m.compose(new THREE.Vector3(p[0], p[1], p[2]), _q.setFromEuler(_e.set(r[0], r[1], r[2])), new THREE.Vector3(s[0], s[1], s[2])).clone();

type Tint = (l: THREE.Vector3, w: THREE.Vector3) => THREE.Color;

class Grow {
  parts: THREE.BufferGeometry[] = [];
  hulls: THREE.BufferGeometry[] = [];
  add(g: THREE.BufferGeometry, m: THREE.Matrix4, tint: Tint, ink = true) {
    const c = g.clone();
    c.applyMatrix4(m);
    const L = g.attributes.position as THREE.BufferAttribute,
      P = c.attributes.position as THREE.BufferAttribute,
      col = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) {
      const k = tint(_l.fromBufferAttribute(L, i), _w.fromBufferAttribute(P, i));
      col[i * 3] = k.r;
      col[i * 3 + 1] = k.g;
      col[i * 3 + 2] = k.b;
    }
    c.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.parts.push(c);
    if (ink) {
      const h = new THREE.BufferGeometry();
      h.setAttribute('position', c.attributes.position);
      h.setAttribute('normal', c.attributes.normal);
      h.setIndex(c.index);
      this.hulls.push(h);
    }
  }
  meshes(mat: THREE.Material, shadow: boolean): THREE.Object3D[] {
    if (!this.parts.length) return [];
    const m = new THREE.Mesh(mergeGeometries(this.parts)!, mat);
    m.castShadow = shadow;
    m.receiveShadow = true;
    m.frustumCulled = false;
    if (!this.hulls.length) return [m];
    const h = new THREE.Mesh(mergeGeometries(this.hulls)!, INK);
    h.frustumCulled = false;
    return [m, h];
  }
}

// ---------------- Sky & Living Clouds ----------------
export const CAMP_SKY = {
  zen: '#346bc4',
  mid: '#7ba9ea',
  hor: '#d6e2f2',
  haze: '#f3e3da',
  sunGlow: '#fff4dc',
  lit: '#faf6f8',
  shade: '#bfc4e4',
  drift: 0.025,
};

function cloudGeo() {
  const rnd = R(919),
    parts: THREE.BufferGeometry[] = [],
    down = new THREE.Vector3(0, -1, 0),
    v = new THREE.Vector3(),
    n = new THREE.Vector3();
  // Fluffy volumetric multi-puff cumulus & wispy smoke-like cloud banks (visible behind mountain peaks & across upper sky)
  for (let c = 0; c < 30; c++) {
    const tier = c < 19 ? 0 : 1;
    const az = ((c + rnd() * 0.7) / (tier ? 11 : 19)) * 6.283;
    const dist = (tier ? 135 : 95) + rnd() * 38;
    const w = (tier ? 22 : 14) + rnd() * 16;
    const base = dist * (tier ? 0.22 + rnd() * 0.07 : 0.14 + rnd() * 0.06);
    const place = new THREE.Matrix4()
      .makeTranslation(Math.cos(az) * dist, base, Math.sin(az) * dist)
      .multiply(new THREE.Matrix4().makeRotationY(-az - Math.PI / 2));
    const puffs: number[][] = [],
      k = 8 + Math.floor(rnd() * 5);
    for (let i = 0; i < k; i++) {
      const px = -0.55 + (i / (k - 1)) * 1.1,
        r = w * (0.09 + 0.12 * Math.max(0, 1 - Math.abs(px) * 1.35) + rnd() * 0.05);
      puffs.push([px * w, r * (0.28 + rnd() * 0.2), (rnd() - 0.5) * 0.24 * w, r]);
    }
    for (let i = 0; i < 6 + Math.floor(rnd() * 4); i++) {
      const r = w * (0.11 + rnd() * 0.1);
      puffs.push([(rnd() - 0.5) * 0.72 * w, w * (0.1 + rnd() * 0.12), (rnd() - 0.5) * 0.22 * w, r]);
    }
    puffs.forEach(([x, y, z, r], i) => {
      const g = blob(4, (c + i) % 6, 0.11, 0.22).clone();
      g.applyMatrix4(place.clone().multiply(M([x, y, z], [r * 1.08, r * 0.8, r * 0.95], [0, rnd() * 6, 0])));
      const P = g.attributes.position as THREE.BufferAttribute,
        N = g.attributes.normal as THREE.BufferAttribute;
      for (let j = 0; j < P.count; j++) {
        v.fromBufferAttribute(P, j);
        if (v.y < base) {
          P.setY(j, base - (base - v.y) * 0.08);
          n.fromBufferAttribute(N, j).lerp(down, 0.75).normalize();
          N.setXYZ(j, n.x, n.y, n.z);
        }
      }
      parts.push(g);
    });
  }
  return mergeGeometries(parts)!;
}

function buildCampSky() {
  const S = CAMP_SKY;
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(240, 48, 24),
    new THREE.ShaderMaterial({
      uniforms: {
        zen: {value: C(S.zen)},
        mid: {value: C(S.mid)},
        hor: {value: C(S.hor)},
        haze: {value: C(S.haze)},
        sun: {value: SUN},
        sunGlow: {value: C(S.sunGlow)},
      },
      vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform vec3 zen, mid, hor, haze, sun, sunGlow; varying vec3 vD;
        void main(){
          vec3 d = normalize(vD); float h = d.y;
          vec3 c = mix(haze, hor, smoothstep(-0.02, 0.08, h));
          c = mix(c, mid, smoothstep(0.06, 0.42, h));
          c = mix(c, zen, smoothstep(0.35, 0.96, h));
          float sd = max(0.0, dot(d, sun));
          c += sunGlow * (0.22 * pow(sd, 10.0) + 0.55 * pow(sd, 140.0));
          gl_FragColor = vec4(c, 1.0);
        }`,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    }),
  );
  dome.renderOrder = -2;
  dome.frustumCulled = false;

  const clouds = new THREE.Mesh(
    cloudGeo(),
    new THREE.ShaderMaterial({
      uniforms: {
        sun: {value: SUN},
        lit: {value: C(S.lit)},
        shade: {value: C(S.shade)},
        hor: {value: C(S.hor)},
      },
      vertexShader:
        'varying vec3 vN; varying vec3 vP; varying vec3 vV; void main(){ vN = normalize(mat3(modelMatrix) * normal); vec4 wp = modelMatrix * vec4(position, 1.0); vP = wp.xyz; vV = normalize(cameraPosition - wp.xyz); gl_Position = projectionMatrix * viewMatrix * wp; }',
      fragmentShader: `uniform vec3 sun, lit, shade, hor; varying vec3 vN; varying vec3 vP; varying vec3 vV;
        void main(){
          vec3 n = normalize(vN);
          float wisp = 0.5 + 0.5 * sin(vP.x * 0.28 + sin(vP.z * 0.22) * 2.0) * cos(vP.y * 0.35);
          float k = smoothstep(0.08, 0.92, 0.52 * (dot(n, sun) * 0.5 + 0.5) + 0.38 * (n.y * 0.5 + 0.5) + 0.1 * wisp);
          vec3 c = mix(shade, lit, k);
          float rim = pow(1.0 - max(0.0, dot(n, normalize(vV))), 2.2);
          c = mix(c, vec3(1.0, 0.98, 0.95), rim * 0.28 * max(0.0, dot(n, sun) * 0.5 + 0.5));
          float e = normalize(vP).y;
          c = mix(hor, c, 0.5 + 0.5 * smoothstep(0.02, 0.2, e));
          gl_FragColor = vec4(c, 1.0);
        }`,
      fog: false,
    }),
  );
  clouds.frustumCulled = false;
  return {dome, clouds};
}

// ---------------- Normal-Mapped Layered 3D Mountains ----------------
/** Cylindrical mountain ring with multi-zone ridge/scree/forest/snow materials and high-detail normal map */
function mountainRingGeo(rMin: number, rMax: number, segAz: number, segRad: number, maxH: number, seed: number, snowLine: number) {
  const geo = new THREE.PlaneGeometry(1, 1, segAz, segRad);
  const P = geo.attributes.position as THREE.BufferAttribute;
  const UV = geo.attributes.uv as THREE.BufferAttribute;
  const cols = new Float32Array(P.count * 3);
  const cForest = C('#3f603d'),
    cMeadow = C('#6a864c'),
    cScree = C('#8c7a6c'),
    cRock = C('#686472'),
    cRidge = C('#a8a0ae'),
    cSnow = C('#f4f2f8'),
    cHaze = C('#c7d0e6');

  for (let i = 0; i < P.count; i++) {
    const u = P.getX(i) + 0.5;
    const v = P.getY(i) + 0.5;
    const az = u * Math.PI * 2;
    const rad = rMin + v * (rMax - rMin);
    const envelope = Math.sin(v * Math.PI);
    const rx = Math.cos(az),
      rz = Math.sin(az);
    const ridge1 = 1 - Math.abs(nz(rx * 2.6, 0.5, rz * 2.6, seed));
    const ridge2 = 1 - Math.abs(nz(rx * 6.5, 1.3, rz * 6.5, seed + 13));
    const gully = nz(rx * 14.0, v * 4.0, rz * 14.0, seed + 29);
    const peakShape = Math.pow(cl(0.28 + ridge1 * 0.62 + ridge2 * 0.28 + gully * 0.08), 1.35);
    const y = -0.5 + envelope * maxH * peakShape;
    P.setXYZ(i, rx * rad, y, rz * rad);
    UV.setXY(i, u * 36, v * 6);

    const hn = cl(y / maxH);
    const slopeVar = 0.5 + 0.5 * nz(rx * 10, hn * 6, rz * 10, seed + 7);
    const col = cForest.clone().lerp(cMeadow, slopeVar * 0.45);
    if (hn > 0.16) col.lerp(cScree, cl((hn - 0.16) / 0.18));
    if (hn > 0.3) col.lerp(cRock, cl((hn - 0.3) / 0.22));
    if (hn > 0.54) col.lerp(cRidge, cl((hn - 0.54) / 0.22));
    if (hn > snowLine - slopeVar * 0.08) col.lerp(cSnow, cl((hn - (snowLine - slopeVar * 0.08)) / 0.14));
    const distMix = seed > 50 ? 0.3 : 0.1;
    col.lerp(cHaze, distMix * (1 - hn * 0.38));
    cols[i * 3] = col.r;
    cols[i * 3 + 1] = col.g;
    cols[i * 3 + 2] = col.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  geo.computeVertexNormals();
  return geo;
}

function buildMountains() {
  const matNear = campMat('concrete', {vertexColors: true, roughness: 0.9}, {k: 'mountainRock', normal: 1.85, ao: 0.95, diffuse: true});
  const matFar = campMat('concrete', {vertexColors: true, roughness: 0.92}, {k: 'mountainRock', normal: 1.45, ao: 0.8, diffuse: true});
  const foothill = new THREE.Mesh(mountainRingGeo(42, 76, 180, 18, 15, 17, 0.88), matNear);
  foothill.receiveShadow = true;
  foothill.frustumCulled = false;

  const peaks = new THREE.Mesh(mountainRingGeo(74, 145, 220, 24, 34, 89, 0.62), matFar);
  peaks.frustumCulled = false;
  return [foothill, peaks];
}

// ---------------- Normal-Mapped Trees, Firs, Bushes, Ferns, Boulders ----------------
const TRUNK = weld(new THREE.CylinderGeometry(0.52, 1, 1, 10, 3, true));
const LIMB = (() => {
  const g = weld(new THREE.CylinderGeometry(0.42, 1, 1, 7, 1, true));
  g.translate(0, 0.5, 0);
  return g;
})();
const FIR = (() => {
  const g = weld(new THREE.ConeGeometry(1, 1, 20, 6)),
    P = g.attributes.position as THREE.BufferAttribute,
    UV = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i),
      y = P.getY(i),
      z = P.getZ(i),
      ang = Math.atan2(z, x),
      serrate = 1 + 0.18 * Math.cos(ang * 9 + y * 5) + 0.14 * nz(x * 4, y * 4, z * 4, 5);
    P.setXYZ(i, x * serrate, y, z * serrate);
    UV.setXY(i, (ang / Math.PI + 1) * 1.5, (y + 0.5) * 1.6);
  }
  g.translate(0, 0.5, 0);
  g.computeVertexNormals();
  return g;
})();

/** Leafy sprig diamond card to break up silhouettes on oaks & bushes */
const LEAF_SPRIG = (() => {
  const g = new THREE.PlaneGeometry(0.45, 0.34, 2, 2);
  const P = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i),
      y = P.getY(i);
    P.setZ(i, -0.06 * (x * x * 4 + y * y * 4));
  }
  g.computeVertexNormals();
  return g;
})();

type Pal = [THREE.Color, THREE.Color];
const LEAF: Pal[] = [
  [C('#2a5a2e'), C('#78ad48')],
  [C('#385e26'), C('#98ba4a')],
  [C('#234c3a'), C('#5b9a58')],
  [C('#2f5824'), C('#85b63c')],
];
const FIRP: Pal[] = [
  [C('#1b4230'), C('#447c4c')],
  [C('#204834'), C('#4d8552')],
];
const BARK: Pal = [C('#5e402c'), C('#8c6644')];
const ROCK: Pal = [C('#6a6668'), C('#9c9698')];

const leafTint =
  (pal: Pal, cy: number, rad: number): Tint =>
  (l, w) => {
    const t = THREE.MathUtils.clamp(0.4 + 0.38 * l.y + (0.32 * (w.y - cy)) / rad, 0, 1),
      sp = 0.84 + 0.3 * (0.5 + 0.5 * nz(w.x * 2.9, w.y * 2.9, w.z * 2.9, 7));
    return _c.copy(pal[0]).lerp(pal[1], t).multiplyScalar(sp);
  };
const barkTint: Tint = (_l, w) => _c.copy(BARK[0]).lerp(BARK[1], 0.5 + 0.5 * nz(w.x * 6, w.y * 2.5, w.z * 6, 2));
const rockTint: Tint = (l, w) => _c.copy(ROCK[0]).lerp(ROCK[1], cl(0.45 + 0.4 * l.y + 0.2 * nz(w.x * 3, w.y * 3, w.z * 3, 11)));

function oak3d(leafG: Grow, barkG: Grow, x: number, z: number, s: number, seed: number, det: number, ink = true) {
  const rnd = R(seed * 131 + 7),
    pal = LEAF[seed % LEAF.length],
    a0 = rnd() * 6.283,
    lean = (rnd() - 0.5) * 0.08,
    cy = 3.15 * s;
  barkG.add(TRUNK, M([x, 1.3 * s, z], [0.18 * s, 2.6 * s, 0.18 * s], [lean, 0, lean]), barkTint, ink);
  for (let i = 0; i < 3; i++) {
    const a = a0 + i * 2.1,
      d = new THREE.Vector3(Math.cos(a) * 0.75, 1, Math.sin(a) * 0.75).normalize();
    barkG.add(
      LIMB,
      _m
        .compose(new THREE.Vector3(x, (1.75 + i * 0.2) * s, z), _q.setFromUnitVectors(UP, d), new THREE.Vector3(0.065 * s, 1.15 * s, 0.065 * s))
        .clone(),
      barkTint,
      ink,
    );
  }
  const clm: number[][] = [[0, cy, 0, 1.05]];
  for (let i = 0; i < 8; i++) {
    const a = a0 + i * 0.785 + (rnd() - 0.5) * 0.4;
    clm.push([Math.cos(a) * 0.92, cy - 0.28 * s + rnd() * 0.58 * s, Math.sin(a) * 0.92, 0.58 + rnd() * 0.22]);
  }
  for (let i = 0; i < 6; i++) {
    const a = a0 + 0.4 + i * 1.047 + (rnd() - 0.5) * 0.35;
    clm.push([Math.cos(a) * 0.52, cy + (0.62 + rnd() * 0.38) * s, Math.sin(a) * 0.52, 0.48 + rnd() * 0.18]);
  }
  const tint = leafTint(pal, cy, 1.6 * s);
  clm.forEach(([dx, y, dz, r], i) => {
    leafG.add(blob(det, (seed + i) % 6, 0.22, 0.55), M([x + dx * s, y, z + dz * s], [r * s, r * 0.88 * s, r * s], [rnd() * 3, rnd() * 3, 0]), tint, ink);
    // Add protruding leafy sprig clusters around the crown surface for natural leaf silhouette
    if (det >= 2) {
      const sa = rnd() * 6.28;
      leafG.add(
        LEAF_SPRIG,
        M([x + (dx + Math.cos(sa) * r * 0.85) * s, y + 0.12 * s, z + (dz + Math.sin(sa) * r * 0.85) * s], [s * 0.9, s * 0.9, s * 0.9], [0.4 + rnd() * 0.5, sa, rnd() * 0.6]),
        tint,
        false,
      );
    }
  });
}

function fir3d(leafG: Grow, barkG: Grow, x: number, z: number, s: number, seed: number, ink = true) {
  const rnd = R(seed * 53 + 1),
    pal = FIRP[seed % FIRP.length],
    tint = leafTint(pal, 2.4 * s, 2.0 * s);
  barkG.add(TRUNK, M([x, 0.75 * s, z], [0.15 * s, 1.5 * s, 0.15 * s]), barkTint, ink);
  for (const [y, r, h] of [
    [0.78, 1.48, 1.42],
    [1.48, 1.24, 1.28],
    [2.15, 0.98, 1.15],
    [2.78, 0.72, 1.0],
    [3.32, 0.45, 0.88],
  ]) {
    leafG.add(FIR, M([x, y * s, z], [r * s, h * s, r * s], [0, rnd() * 6.28, 0]), tint, ink);
  }
}

function bush3d(leafG: Grow, x: number, z: number, r: number, seed: number, det = 2) {
  const rnd = R(seed * 17 + 5),
    pal = LEAF[(seed + 2) % LEAF.length],
    a0 = rnd() * 6.283;
  const tint = leafTint([pal[0].clone().multiplyScalar(0.9), pal[1].clone().multiplyScalar(0.88)], r * 0.6, r);
  leafG.add(blob(det, seed % 6, 0.22, 0.55), M([x, r * 0.56, z], [r * 0.9, r * 0.68, r * 0.85], [0, a0, 0]), tint);
  for (let i = 0; i < 7; i++) {
    const a = a0 + i * 0.89 + rnd() * 0.4,
      rr = r * (0.42 + rnd() * 0.22);
    leafG.add(
      blob(det, (seed + i + 1) % 6, 0.22, 0.55),
      M([x + Math.cos(a) * r * 0.58, rr * (0.65 + (i % 2) * 0.25), z + Math.sin(a) * r * 0.52], [rr, rr * 0.82, rr], [rnd() * 3, rnd() * 3, 0]),
      tint,
    );
  }
}

function boulder3d(rockG: Grow, x: number, z: number, r: number, seed: number) {
  const rnd = R(seed * 71 + 3);
  rockG.add(blob(2, seed % 6, 0.22, 0.35), M([x, r * 0.35, z], [r, r * 0.62, r * 0.85], [rnd() * 0.5, rnd() * 6.28, rnd() * 0.5]), rockTint, true);
}

function buildForest() {
  const nearOak = new Grow(),
    nearPine = new Grow(),
    nearBark = new Grow(),
    midOak = new Grow(),
    midPine = new Grow(),
    midBark = new Grow(),
    rockG = new Grow();
  const rnd = R(1812);

  // Foreground / mid-ground hero perimeter trees framing the clearing (kept out of central action plaza & alpine vista gap)
  const heroTrees: [number, number, number, boolean][] = [
    [-7.6, -5.8, 1.2, true],
    [-8.8, -1.2, 1.15, false],
    [-8.4, 3.8, 1.05, true],
    [8.2, -5.6, 1.25, true],
    [9.2, -0.8, 1.1, false],
    [8.8, 4.2, 1.15, true],
    [-5.8, -8.8, 1.25, true],
    [6.0, -8.6, 1.3, true],
    [-11.5, 6.5, 1.2, false],
    [11.2, 6.2, 1.2, true],
  ];
  heroTrees.forEach(([x, z, s, isFir], i) => {
    if (isFir) fir3d(nearPine, nearBark, x, z, s, i + 10, true);
    else oak3d(nearOak, nearBark, x, z, s, i + 10, 3, true);
  });

  // Perimeter shrubs & mossy boulders around the clearing
  const bushes: [number, number, number][] = [
    [-6.2, -4.6, 0.55],
    [-5.8, 1.6, 0.48],
    [6.1, -4.4, 0.52],
    [6.4, 2.2, 0.5],
    [-2.8, -7.2, 0.58],
    [3.1, -7.0, 0.54],
    [-6.6, -1.8, 0.45],
    [5.8, -1.8, 0.42],
  ];
  bushes.forEach(([x, z, r], i) => bush3d(nearOak, x, z, r, i + 5, 2));

  const boulders: [number, number, number][] = [
    [-5.5, -2.5, 0.52],
    [-6.1, 2.8, 0.65],
    [5.6, -3.1, 0.58],
    [6.3, 3.1, 0.48],
    [3.8, 5.2, 0.45],
    [-4.3, 5.4, 0.55],
    [2.7, -6.4, 0.6],
  ];
  boulders.forEach(([x, z, r], i) => boulder3d(rockG, x, z, r, i + 20));

  // Dense surrounding woodland belt (r = 12..42 m) — keep south camera corridor & near vista open, allow distant valley trees
  for (let ring = 0; ring < 3; ring++) {
    const rad0 = 12.5 + ring * 8.5,
      count = 26 + ring * 14;
    for (let i = 0; i < count; i++) {
      const a = ((i + rnd() * 0.7) / count) * 6.283;
      const rad = rad0 + rnd() * 5.5;
      const x = Math.cos(a) * rad,
        z = Math.sin(a) * rad;
      if (z > 3.5 && Math.abs(x) < 9.5) continue;
      if (z < -6.0 && z > -20 && Math.abs(x) < 6.5) continue;
      const s = (z < -18 && Math.abs(x) < 8 ? 0.85 + rnd() * 0.4 : 1.05 + rnd() * 0.7) + ring * 0.16;
      const isFir = rnd() < 0.65;
      const ink = ring < 2;
      if (isFir) fir3d(midPine, midBark, x, z, s, i + ring * 100, ink);
      else oak3d(midOak, midBark, x, z, s, i + ring * 100, ring === 0 ? 2 : 1, ink);
    }
  }

  const oakMat = campMat('foliage', {vertexColors: true, roughness: 0.9, side: THREE.DoubleSide}, {k: 'foliage', normal: 1.45, ao: 0.9, diffuse: true, repeat: [2, 2]});
  const pineMat = campMat('foliage', {vertexColors: true, roughness: 0.92}, {k: 'pineNeedle', normal: 1.5, ao: 0.9, diffuse: true, repeat: [1, 1]});
  const barkMat = campMat('wood', {vertexColors: true, roughness: 0.9}, {k: 'bark', normal: 1.45, ao: 0.9});
  const rockMat = campMat('concrete', {vertexColors: true, roughness: 0.88}, {k: 'stone', normal: 1.3, ao: 0.85});

  return [
    ...nearOak.meshes(oakMat, true),
    ...nearPine.meshes(pineMat, true),
    ...nearBark.meshes(barkMat, true),
    ...midOak.meshes(oakMat, false),
    ...midPine.meshes(pineMat, false),
    ...midBark.meshes(barkMat, false),
    ...rockG.meshes(rockMat, true),
  ];
}

// ---------------- Instanced Grass + Meadow Wildflowers ----------------
function clumpGeo() {
  const pos: number[] = [],
    nrm: number[] = [],
    tip: number[] = [],
    rnd = R(55);
  for (let b = 0; b < 5; b++) {
    const a = b * 1.257 + rnd() * 0.7,
      ox = Math.cos(a) * 0.018,
      oz = Math.sin(a) * 0.018,
      h = 0.035 + rnd() * 0.07,
      w = 0.007 + rnd() * 0.004;
    const lean = 0.25 + rnd() * 0.45,
      dx = Math.cos(a + 0.4),
      dz = Math.sin(a + 0.4),
      px = -dz,
      pz = dx;
    const shade = rnd(),
      dry = rnd() < 0.09 ? 1 : 0;
    const P = (u: number, s: number): [number, number, number] => {
      const bend = lean * h * u * u,
        k = Math.pow(1 - u, 0.8);
      return [ox + dx * bend + px * w * s * k, h * u * (1 - 0.12 * lean * u), oz + dz * bend + pz * w * s * k];
    };
    const rows = [0, 0.4, 0.75, 1];
    for (let i = 0; i < 3; i++) {
      const u0 = rows[i],
        u1 = rows[i + 1],
        a0 = P(u0, -1),
        b0 = P(u0, 1),
        a1 = P(u1, -1),
        b1 = P(u1, 1);
      for (const q of [a0, b0, a1, b0, b1, a1, a0, a1, b0, b0, a1, b1]) pos.push(...q);
      for (let k = 0; k < 12; k++) nrm.push(dx * 0.3, 0.95, dz * 0.3);
      for (const u of [u0, u0, u1, u0, u1, u1, u0, u1, u0, u0, u1, u1]) tip.push(u, shade, dry);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(tip, 3));
  return g;
}

/** Packed-dirt footprints / props where tall grass shouldn't grow */
function clearZone(x: number, z: number): boolean {
  const r = Math.hypot(x, z);
  if (r < 2.2) return true; // central action clearing around crate & characters
  if (Math.hypot(x - 1.85, z + 0.55) < 1.15) return true; // campfire pit
  if (Math.hypot(x + 1.65, z + 0.75) < 0.95) return true; // mess table
  if (Math.hypot(x + 3.6, z + 3.1) < 1.6) return true; // Marcel tent interior
  if (Math.hypot(x - 3.8, z + 3.3) < 1.9) return true; // Supply tent interior
  if (Math.hypot(x - 6.8, z - 1.0) < 1.3) return true; // camp brook channel
  return false;
}

export const CampGrass: React.FC<{f: number; short?: [number, number, number][]}> = ({f, short = []}) => {
  const G = useMemo(() => {
    const geo = clumpGeo(),
      rnd = R(1815),
      Mtx = new THREE.Matrix4(),
      q = new THREE.Quaternion(),
      s = new THREE.Vector3(),
      p = new THREE.Vector3(),
      up = new THREE.Vector3(0, 1, 0);
    const items: [number, number, number, number, number][] = [];
    // Dense ring around the clearing + sparser outer meadow
    const zones: [number, number, number][] = [
      [8.5, 220, 1],
      [22, 95, 1.15],
    ];
    zones.forEach(([rad, dens, scMul], zi) => {
      const n = Math.round(Math.PI * rad * rad * dens * 0.28);
      for (let i = 0; i < n && items.length < 48000; i++) {
        const x = (rnd() * 2 - 1) * rad,
          z = (rnd() * 2 - 1) * rad;
        if (Math.hypot(x, z) > rad) continue;
        if (zi > 0 && Math.hypot(x, z) < zones[0][0]) continue;
        if (clearZone(x, z)) continue;
        let k = 1;
        for (const [sx, sz, sr] of short) {
          const d = Math.hypot(x - sx, z - sz);
          if (d < sr) k *= 0.25 + 0.75 * (d / sr) ** 2;
        }
        items.push([x, z, rnd() * 6.283, (0.75 + rnd() * 0.65) * k * scMul, rnd()]);
      }
    });

    const base = campMat('grass', {vertexColors: true});
    const uT = {value: 0};
    base.onBeforeCompile = (sh) => {
      sh.uniforms.uT = uT;
      sh.vertexShader =
        'uniform float uT;\n' +
        sh.vertexShader
          .replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>
        float tipK = color.r; vec4 wp = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        float sw = sin(uT * 1.9 + wp.x * 0.8 + wp.z * 0.6) * 0.65 + sin(uT * 3.4 + wp.x * 2.1 - wp.z * 1.6) * 0.35;
        transformed.x += sw * 0.015 * tipK * tipK; transformed.z += sw * 0.008 * tipK * tipK;`,
          )
          .replace(
            '#include <color_vertex>',
            `#include <color_vertex>
        vColor = mix(vec3(0.28, 0.46, 0.16), vec3(0.58, 0.76, 0.28), color.r) * (0.82 + 0.36 * color.g);
        vColor = mix(vColor, mix(vec3(0.48, 0.44, 0.22), vec3(0.68, 0.62, 0.32), color.r), color.b);
        #ifdef USE_INSTANCING_COLOR
          vColor *= instanceColor.rgb;
        #endif`,
          );
    };
    const mesh = new THREE.InstancedMesh(geo, base, items.length);
    const col = new THREE.Color();
    items.forEach(([x, z, yaw, sc, tone], i) => {
      q.setFromAxisAngle(up, yaw);
      s.set(sc, sc * (0.85 + tone * 0.35), sc);
      p.set(x, 0, z);
      Mtx.compose(p, q, s);
      mesh.setMatrixAt(i, Mtx);
      col.setRGB(0.86 + 0.18 * tone, 0.94 + 0.1 * (1 - tone), 0.8 + 0.08 * tone);
      mesh.setColorAt(i, col);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.receiveShadow = true;
    mesh.castShadow = false;
    mesh.frustumCulled = false;

    // Tiny meadow wildflowers scattered in the grass perimeter
    const fGeo = new THREE.CircleGeometry(0.025, 6);
    fGeo.rotateX(-Math.PI / 2);
    const fMat = new THREE.MeshBasicMaterial({color: '#ffffff'});
    const fCount = 320;
    const fMesh = new THREE.InstancedMesh(fGeo, fMat, fCount);
    const fc = new THREE.Color();
    const fCols = ['#fff4b8', '#ffffff', '#f5d25a', '#f2a898'];
    let fi = 0;
    for (let k = 0; k < fCount * 2 && fi < fCount; k++) {
      const x = (rnd() * 2 - 1) * 10,
        z = (rnd() * 2 - 1) * 10;
      if (Math.hypot(x, z) < 2.6 || clearZone(x, z)) continue;
      p.set(x, 0.06 + rnd() * 0.03, z);
      q.setFromAxisAngle(up, rnd() * 6.28);
      const fs = 0.7 + rnd() * 0.7;
      s.set(fs, fs, fs);
      Mtx.compose(p, q, s);
      fMesh.setMatrixAt(fi, Mtx);
      fc.set(fCols[fi % fCols.length]);
      fMesh.setColorAt(fi, fc);
      fi++;
    }
    fMesh.count = fi;
    fMesh.instanceMatrix.needsUpdate = true;
    if (fMesh.instanceColor) fMesh.instanceColor.needsUpdate = true;
    fMesh.frustumCulled = false;

    return {mesh, fMesh, uT};
  }, [JSON.stringify(short)]);

  G.uT.value = f / 30;
  return (
    <>
      <primitive object={G.mesh} />
      <primitive object={G.fMesh} />
    </>
  );
};

// ---------------- Distant Gliding Birds (Sky Wildlife) ----------------
const BIRD_GEO = (() => {
  const g = new THREE.BufferGeometry();
  const v = new Float32Array([
    -0.35, 0.08, 0.05, 0, 0, 0.14, 0, 0, -0.08,
    0, 0, 0.14, 0.35, 0.08, 0.05, 0, 0, -0.08,
  ]);
  g.setAttribute('position', new THREE.BufferAttribute(v, 3));
  g.computeVertexNormals();
  return g;
})();
const BIRD_MAT = new THREE.MeshBasicMaterial({color: '#2e2b3e', side: THREE.DoubleSide});

export const CampSky3D: React.FC<{f: number}> = ({f}) => {
  const S = useMemo(buildCampSky, []);
  S.clouds.position.x = f * CAMP_SKY.drift;
  S.clouds.position.z = f * CAMP_SKY.drift * 0.3;
  const birds = useMemo(
    () => [
      {cx: -14, y: 18, cz: -38, r: 12, spd: 0.014, ph: 0.2},
      {cx: -12, y: 19, cz: -36, r: 10, spd: 0.015, ph: 0.55},
      {cx: -16, y: 17.5, cz: -40, r: 14, spd: 0.013, ph: 0.9},
      {cx: 18, y: 21, cz: -46, r: 16, spd: 0.011, ph: 2.1},
      {cx: 20, y: 20, cz: -44, r: 13, spd: 0.012, ph: 2.4},
    ],
    [],
  );
  return (
    <>
      <primitive object={S.dome} />
      <primitive object={S.clouds} />
      {birds.map((b, i) => {
        const a = b.ph + f * b.spd;
        const x = b.cx + Math.cos(a) * b.r,
          z = b.cz + Math.sin(a) * b.r,
          y = b.y + Math.sin(f * 0.08 + i) * 0.35;
        const flap = 0.6 + 0.6 * Math.sin(f * 0.35 + i * 1.4);
        return (
          <mesh
            key={i}
            geometry={BIRD_GEO}
            material={BIRD_MAT}
            position={[x, y, z]}
            rotation={[0, -a, Math.sin(a) * 0.15]}
            scale={[1, flap, 1]}
          />
        );
      })}
    </>
  );
};

export const Mountains3D: React.FC = () => {
  const objs = useMemo(buildMountains, []);
  return (
    <group>
      {objs.map((o, i) => (
        <primitive key={i} object={o} />
      ))}
    </group>
  );
};

export const CampForest3D: React.FC = () => {
  const objs = useMemo(buildForest, []);
  return (
    <group>
      {objs.map((o, i) => (
        <primitive key={i} object={o} />
      ))}
    </group>
  );
};

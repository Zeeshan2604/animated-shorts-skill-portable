// Grass blades on the suburb lawns: instanced 3-blade clumps (tapered, bent, dark base -> light tip), deterministic layout,
// frame-driven wind sway. Dense where the camera works (machine / Gus / cord), sparser elsewhere. No ink (reference grass is painted).
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {R} from './ink';
import {rcMat, RC_KITS} from '../../look/rc';
import {lookToon} from '../../look/look';
import {HOUSE, GARAGE, DOOR, VM, CORD, WALK_N, WALK_F, SHRUBS} from './suburbData';

/** clump of 5 blades, 0.03-0.085 m tall at scale 1, both faces built in with the same up-leaning normal (no dark back faces).
 *  RC3: 3 segments (smooth arc), width tapers to a fine point ((1-u)^0.8), per-blade shade + 1 in 9 dry straw blades.
 *  colour attribute = (0 at the base .. 1 at the tip, blade shade 0..1, dry 0/1) */
function clumpGeo() {
  const pos: number[] = [], nrm: number[] = [], tip: number[] = [], rnd = R(5);
  for (let b = 0; b < 5; b++) {
    const a = b * 1.257 + rnd() * 0.7, ox = Math.cos(a) * 0.016, oz = Math.sin(a) * 0.016, h = 0.03 + rnd() * 0.055, w = 0.006 + rnd() * 0.004;
    const lean = 0.25 + rnd() * 0.45, dx = Math.cos(a + 0.4), dz = Math.sin(a + 0.4), px = -dz, pz = dx;   // lean direction, blade width axis
    const shade = rnd(), dry = rnd() < 0.06 ? 1 : 0;
    const P = (u: number, s: number): [number, number, number] => { const bend = lean * h * u * u, k = Math.pow(1 - u, 0.8); return [ox + dx * bend + px * w * s * k, h * u * (1 - 0.12 * lean * u), oz + dz * bend + pz * w * s * k]; };
    const rows = [0, 0.4, 0.75, 1];
    for (let i = 0; i < 3; i++) {
      const u0 = rows[i], u1 = rows[i + 1], a0 = P(u0, -1), b0 = P(u0, 1), a1 = P(u1, -1), b1 = P(u1, 1);
      for (const q of [a0, b0, a1, b0, b1, a1, a0, a1, b0, b0, a1, b1]) pos.push(...q);
      for (let k = 0; k < 12; k++) nrm.push(dx * 0.3, 0.95, dz * 0.3);
      for (const u of [u0, u0, u1, u0, u1, u1, u0, u1, u0, u0, u1, u1]) tip.push(u, shade, dry);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(tip, 3)); return g;
}

const segDist = (x: number, z: number, a: number[], b: number[]) => {
  const vx = b[0] - a[0], vz = b[2] - a[2], t = Math.max(0, Math.min(1, ((x - a[0]) * vx + (z - a[2]) * vz) / (vx * vx + vz * vz || 1)));
  return Math.hypot(x - a[0] - vx * t, z - a[2] - vz * t);
};
const cordDist = (x: number, z: number) => { let d = 9; for (let i = 0; i + 1 < CORD.length; i++) d = Math.min(d, segDist(x, z, CORD[i], CORD[i + 1])); return d; };
/** lawn test: front lawn z 1.15..WALK_N (+ side yard), far lawn; minus driveway, path, beds, stoop, machine, shrub trunks */
function onLawn(x: number, z: number) {
  if (z > WALK_N - 0.03 && z < WALK_F + 0.03) return false;
  if (z < 1.15 && !(x < HOUSE.x0 - 1.05 && z > -6.5) && !(x > GARAGE.x1 + 0.1 && z > -6)) return false;
  if (x > GARAGE.x0 + 0.25 && x < GARAGE.x1 - 0.25 && z < WALK_N) return false;                       // driveway
  if (Math.abs(x - DOOR.x) < 0.5 && z < WALK_N) return false;                                          // front path
  if (Math.abs(x - VM.p[0]) < VM.W / 2 + 0.03 && Math.abs(z - VM.p[2]) < VM.D / 2 + 0.03) return false; // machine footprint
  for (const [sx, sz, r] of SHRUBS) if (Math.hypot(x - sx, z - sz) < r * 0.7) return false;
  return true;
}
/** [x0, x1, z0, z1, clumps per m2] */
const ZONES: [number, number, number, number, number][] = [
  [-6.5, 4.6, 1.15, WALK_N, 400],            // camera area: machine, Gus, cord
  [-16, 16, -6.5, WALK_N, 80],               // rest of the front lawn + side yards
  [-26, 26, WALK_F, 27, 25],                 // far lawns (behind the street)
];
const N_CAP = 70000;

/** short = [x, z, radius] spots where the grass stays short (character feet stay visible, as in the reference) */
export const Grass: React.FC<{f: number; short?: [number, number, number][]}> = ({f, short = []}) => {
  const G = useMemo(() => {
    const geo = clumpGeo(), rnd = R(91), M = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    const items: [number, number, number, number, number][] = [];   // x, z, yaw, scale, tone
    ZONES.forEach(([x0, x1, z0, z1, dens], zi) => {
      const n = Math.round((x1 - x0) * (z1 - z0) * dens);
      for (let i = 0; i < n && items.length < N_CAP; i++) {
        const x = x0 + rnd() * (x1 - x0), z = z0 + rnd() * (z1 - z0);
        if (zi > 0 && x > ZONES[0][0] && x < ZONES[0][1] && z > ZONES[0][2] && z < ZONES[0][3]) continue;   // dense zone already filled
        if (!onLawn(x, z)) continue;
        const cd = cordDist(x, z), can = Math.hypot(x - VM.p[0] - 0.12, z - (VM.p[2] - 0.75));
        let k = (cd < 0.06 ? 0.3 : cd < 0.14 ? 0.55 : 1) * (can < 0.35 ? 0.45 : 1);                      // short along the cord + where the can lands
        for (const [sx, sz, sr] of short) { const d = Math.hypot(x - sx, z - sz); if (d < sr) k *= 0.3 + 0.7 * (d / sr) ** 2; }
        items.push([x, z, rnd() * 6.283, (0.75 + rnd() * 0.55) * k * (zi === 2 ? 1.3 : 1), rnd()]);
      }
    });
    const base = RC_KITS.suburb ? rcMat('grass', {vertexColors: true}) : lookToon({vertexColors: true});
    const uT = {value: 0};
    base.onBeforeCompile = (sh) => {   // tip colour + wind sway (tips only), blade colour from instanceColor
      sh.uniforms.uT = uT;
      sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        float tipK = color.r; vec4 wp = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        float sw = sin(uT * 1.7 + wp.x * 0.9 + wp.z * 0.6) * 0.6 + sin(uT * 3.1 + wp.x * 2.3 - wp.z * 1.7) * 0.4;
        transformed.x += sw * 0.012 * tipK * tipK; transformed.z += sw * 0.006 * tipK * tipK;`)
        .replace('#include <color_vertex>', `#include <color_vertex>
        vColor = mix(vec3(0.3, 0.5, 0.16), vec3(0.6, 0.8, 0.3), color.r) * (0.82 + 0.36 * color.g);
        vColor = mix(vColor, mix(vec3(0.42, 0.42, 0.2), vec3(0.64, 0.6, 0.3), color.r), color.b);   // dry straw blades
        #ifdef USE_INSTANCING_COLOR
          vColor *= instanceColor.rgb;
        #endif`);
    };
    const mesh = new THREE.InstancedMesh(geo, base, items.length);
    const col = new THREE.Color();
    items.forEach(([x, z, yaw, sc, tone], i) => {
      q.setFromAxisAngle(up, yaw); s.set(sc, sc * (0.85 + tone * 0.35), sc); p.set(x, 0, z); M.compose(p, q, s); mesh.setMatrixAt(i, M);
      col.setRGB(0.86 + 0.18 * tone, 0.94 + 0.1 * (1 - tone), 0.82 + 0.08 * tone); mesh.setColorAt(i, col);
    });
    mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.receiveShadow = true; mesh.castShadow = false; mesh.frustumCulled = false;
    return {mesh, uT, n: items.length};
  }, [JSON.stringify(short)]);
  G.uT.value = f / 30;
  return <primitive object={G.mesh} />;
};

// ENGINE world/light: motivated light for sets. The reference never lights a room evenly: every frame has a visible source
// (lamp, lantern, window, neon, screen) that throws a pool, and the room falls off into cooler shade (world_stats "lvar"
// 0.12 vs ours 0.08). A practical = fixture geometry + a real light + a camera-facing glow + an optional floor pool / shaft.
// Interiors use one of the ROOM_LOOKS presets (fill / key / rim / fog / grade hints) with SET_OPTS.customLights (worldSetOpts).
import React, {useMemo} from 'react';
import * as THREE from 'three';
import type {V3} from '../core/clock';
import {NOINK} from '../look/ink';
import {PREM} from '../look/premium';
import {at, cyl, ball, lathe, tube, rbox, plane, type Surf} from './geo';
import {Merged, type Part} from './props';
import {glowTexture, shaftTexture} from './paint';

export type PracticalKind = 'pendant' | 'bulb' | 'lantern' | 'tube' | 'neon' | 'spot' | 'window' | 'sconce' | 'screen' | 'fire';
export type Practical = {
  kind: PracticalKind; p: V3;
  color?: string;     // light colour
  I?: number;         // light intensity multiplier (1 = preset default for the kind)
  dist?: number;      // light reach (m)
  shadow?: boolean;   // cast shadows (use on 1-2 key practicals per shot)
  glow?: number;      // glow sprite size multiplier (0 = none)
  pool?: number;      // floor light pool strength (0 = none)
  target?: V3;        // spot / window: where the light points (default straight down / into the room)
  size?: [number, number];   // tube length / window size / neon sign size (m)
  ry?: number;        // fixture yaw
  hang?: number;      // pendant cord length up to the ceiling (m)
  flicker?: number;   // 0..1 neon / fire flicker amount
  shaft?: number;     // window: dusty light shaft opacity (0 = none)
};
const KD: Record<PracticalKind, {color: string; I: number; dist: number; glow: number; pool: number}> = {
  pendant: {color: '#ffcf8a', I: 15, dist: 8, glow: 0.8, pool: 1}, bulb: {color: '#ffd59a', I: 6, dist: 6, glow: 0.8, pool: 0.6},
  lantern: {color: '#ffb35e', I: 6, dist: 5, glow: 1.1, pool: 0.7}, tube: {color: '#f2f6ff', I: 3.5, dist: 6, glow: 0.4, pool: 0.5},
  neon: {color: '#ff4fa0', I: 5, dist: 6, glow: 1.2, pool: 0.5}, spot: {color: '#fff0d4', I: 60, dist: 12, glow: 0, pool: 0},
  window: {color: '#cfe0ff', I: 9, dist: 9, glow: 0, pool: 0.9}, sconce: {color: '#ffc27a', I: 5, dist: 5, glow: 0.9, pool: 0.4},
  screen: {color: '#7fd8ff', I: 2.5, dist: 3, glow: 0.6, pool: 0.3}, fire: {color: '#ff9a3a', I: 10, dist: 7, glow: 1.4, pool: 1},
};

const addMat = (c: string, o: number, map: THREE.Texture) => new THREE.MeshBasicMaterial({color: c, map, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false});
const noink = <T extends THREE.Object3D>(o: T) => { o.layers.set(NOINK); return o; };
const hash = (p: V3) => Math.abs(Math.sin(p[0] * 12.9898 + p[1] * 78.233 + p[2] * 37.719) * 43758.5453) % 1;

/** fixture geometry of a practical (static, merged) */
function fixture(L: Practical): Part[] {
  const [x, y, z] = L.p, c = L.color ?? KD[L.kind].color, bulb: Surf = {glow: c, I: 2.4}, metal: Surf = {k: 'metal', color: '#2e3036', n: 1, gloss: 1};
  switch (L.kind) {
    case 'pendant': { const hang = L.hang ?? 0.8;
      return [{g: tube([x, y + 0.2, z], [x, y + 0.2 + hang, z], 0.008), s: '#1e1c22', noShadow: true},
        {g: at(lathe([[0.03, 0.2], [0.06, 0.17], [0.26, 0.0], [0.27, -0.02], [0.25, -0.01], [0.055, 0.15]], 22), [x, y, z]), s: {k: 'paint', color: '#2f6f73', side: 'double', gloss: 0.8}},
        {g: at(ball(0.07, 12), [x, y + 0.02, z]), s: bulb, noShadow: true}]; }
    case 'bulb': { if (L.glow === 0 && (L.hang ?? 0.6) <= 0) return [];   // hidden fill bulb: light only
      const cord: Part[] = (L.hang ?? 0.6) > 0 ? [{g: tube([x, y + 0.08, z], [x, y + 0.08 + (L.hang ?? 0.6), z], 0.006), s: '#1e1c22', noShadow: true}] : [];
      return [...cord, {g: at(ball(0.06, 12), [x, y, z]), s: bulb, noShadow: true}, {g: at(cyl(0.025, 0.025, 0.05, 10), [x, y + 0.07, z]), s: '#b89a50'}]; }
    case 'lantern': return [{g: at(rbox(0.2, 0.03, 0.2, 0.01), [x, y - 0.17, z]), s: metal}, {g: at(rbox(0.22, 0.04, 0.22, 0.01), [x, y + 0.17, z]), s: metal},
      {g: at(lathe([[0.13, 0.19], [0.03, 0.3], [0.001, 0.31]], 4), [x, y, z], [0, Math.PI / 4, 0]), s: metal}, ...[-1, 1].flatMap((sx) => [-1, 1].map((sz) => ({g: tube([x + sx * 0.09, y - 0.16, z + sz * 0.09], [x + sx * 0.09, y + 0.16, z + sz * 0.09], 0.01), s: metal} as Part))),
      {g: at(rbox(0.16, 0.3, 0.16, 0.02), [x, y, z]), s: {glow: c, I: 1.9}, noShadow: true}];
    case 'tube': { const len = L.size?.[0] ?? 1.2; return [{g: at(rbox(len + 0.06, 0.05, 0.16, 0.015), [x, y + 0.04, z], [0, L.ry ?? 0, 0]), s: '#d8dce2'}, {g: at(rbox(len, 0.04, 0.1, 0.018), [x, y, z], [0, L.ry ?? 0, 0]), s: {glow: c, I: 1.5}, noShadow: true}]; }
    case 'sconce': return [{g: at(rbox(0.1, 0.16, 0.04, 0.01), [x, y, z]), s: metal}, {g: at(lathe([[0.02, 0], [0.09, 0.14], [0.1, 0.15]], 16), [x, y + 0.02, z + 0.08]), s: {glow: c, I: 1.7}, noShadow: true}];
    case 'neon': { const [w, h] = L.size ?? [1.2, 0.4]; return [{g: at(rbox(w + 0.1, h + 0.1, 0.04, 0.02), [x, y, z - 0.03], [0, L.ry ?? 0, 0]), s: '#1a1622'}, {g: at(plane(w, h), [x, y, z], [0, L.ry ?? 0, 0]), s: {glow: c, I: 2.6}, noShadow: true}]; }
    case 'screen': { const [w, h] = L.size ?? [0.5, 0.35]; return [{g: at(plane(w, h), [x, y, z], [0, L.ry ?? 0, 0]), s: {view: 'neon', bright: 1.5}, noShadow: true}]; }
    case 'fire': return [{g: at(ball(1, 10), [x, y + 0.15, z], [0, 0, 0], [0.25, 0.32, 0.25]), s: {glow: '#ffb040', I: 2.4}, noShadow: true}];
    default: return [];
  }
}

/** all practicals of a set: fixtures (static), lights, glows, floor pools, shafts. f drives flicker. */
export const Practicals: React.FC<{list: Practical[]; f: number; floorY?: number}> = ({list, f, floorY = 0}) => {
  const parts = useMemo(() => list.flatMap(fixture), [list]);
  const fx = useMemo(() => list.map((L) => {
    const d = KD[L.kind], c = L.color ?? d.color, out: {glow?: THREE.Sprite; pool?: THREE.Mesh; shaft?: THREE.Mesh; tgt: THREE.Object3D} = {tgt: new THREE.Object3D()};
    const t = L.target ?? (L.kind === 'window' ? [L.p[0], floorY, L.p[2] + 2.5] as V3 : [L.p[0], floorY, L.p[2]] as V3); out.tgt.position.set(...t);
    const gs = (L.glow ?? d.glow) * (L.kind === 'tube' ? 1.6 : 1);
    if (gs > 0) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTexture(), color: c, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false}));
      sp.position.set(...L.p); sp.scale.set(0.9 * gs * (L.kind === 'tube' ? 1.8 : 1), 0.9 * gs, 1); out.glow = noink(sp); }
    const ps = L.pool ?? d.pool;
    if (ps > 0) { const r = Math.max(0.8, (L.p[1] - floorY) * 0.9) * (L.kind === 'window' ? 1.4 : 1), m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), addMat(c, 0.22 * ps, glowTexture()));
      m.rotation.x = -Math.PI / 2; m.position.set(t[0], floorY + 0.012, t[2]); m.scale.set(r * 2, r * 2, 1); m.renderOrder = 2; out.pool = noink(m); }
    if (L.kind === 'window' && (L.shaft ?? 0.12) > 0) { const [w, h] = L.size ?? [1.2, 1.4], m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), addMat(c, L.shaft ?? 0.12, shaftTexture()));
      const dx = t[0] - L.p[0], dz = t[2] - L.p[2], len = Math.hypot(dx, L.p[1] - floorY, dz);
      m.position.set((L.p[0] + t[0]) / 2, (L.p[1] + floorY) / 2 + 0.3, (L.p[2] + t[2]) / 2); m.lookAt(L.p[0], (L.p[1] + floorY) / 2 + 0.3, L.p[2] + 10); m.rotateX(-Math.atan2(Math.hypot(dx, dz), L.p[1] - floorY) * 0.6);
      m.scale.set(w * 1.2, len * 1.1, 1); out.shaft = noink(m); }
    return out;
  }), [list, floorY]);
  return (<>
    <Merged parts={parts} />
    {list.map((L, i) => {
      const d = KD[L.kind], c = L.color ?? d.color, fl = L.flicker ? 1 - L.flicker * 0.35 * (0.5 + 0.5 * Math.sin(f * 0.9 + hash(L.p) * 40) * Math.sin(f * 0.37 + 3)) : 1;
      const I = d.I * (L.I ?? 1) * fl, dist = L.dist ?? d.dist, e = fx[i];
      if (e.glow) (e.glow.material as THREE.SpriteMaterial).opacity = 0.55 * fl;
      const below: V3 = [L.p[0], L.p[1] - 0.12, L.p[2]];
      return (<group key={i}>
        <primitive object={e.tgt} />
        {e.glow && <primitive object={e.glow} />}{e.pool && <primitive object={e.pool} />}{e.shaft && <primitive object={e.shaft} />}
        {(L.kind === 'pendant' || L.kind === 'spot' || L.kind === 'window') ? <>
          <spotLight position={L.kind === 'pendant' ? below : L.p} target={e.tgt} angle={L.kind === 'pendant' ? 0.95 : L.kind === 'window' ? 0.7 : 0.45} penumbra={0.85} decay={1.5} distance={dist} intensity={I} color={c}
            castShadow={!!L.shadow} shadow-mapSize={[1024, 1024]} shadow-bias={-0.0005} shadow-radius={5} />
          {L.kind === 'pendant' && <pointLight position={L.p} intensity={I * 0.12} distance={dist * 0.6} decay={1.6} color={c} />}
        </> : <pointLight position={L.p} intensity={I} distance={dist} decay={1.6} color={c} castShadow={!!L.shadow} shadow-mapSize={[512, 512]} shadow-bias={-0.002} />}
      </group>);
    })}
  </>);
};

// ---------------------------------------------------------------- room light presets
/** hemi = [sky, ground, intensity], amb = [colour, intensity], key = soft directional (window / skylight / moon) with shadows,
 *  rim = back light behind the subject, bg / fog = background + depth haze, bloom = SET_OPTS bloom, sun = premium sun direction */
export type RoomLook = {hemi: [string, string, number]; amb: [string, number]; key: {color: string; I: number; dir: V3}; rim: {color: string; I: number; dir: V3};
  bg: string; fog: {color: string; near: number; far: number}; bloom: {intensity: number; threshold: number; radius?: number}};
export const ROOM_LOOKS: Record<'shop' | 'warm' | 'neon' | 'day' | 'night' | 'golden' | 'dim', RoomLook> = {
  /** high-key lit shop / counter / office (the reference default for "inside a business"): bright cream fill, soft key, almost no dark corners */
  shop: {hemi: ['#fff0da', '#c49a74', 1.42], amb: ['#f6e8d4', 0.24], key: {color: '#ffe8c8', I: 2.7, dir: [-3, 8, 6]}, rim: {color: '#ffe6cc', I: 0.6, dir: [3, 4, -6]},
    bg: '#e6d8c0', fog: {color: '#eadfca', near: 12, far: 50}, bloom: {intensity: 0.3, threshold: 0.92}},
  /** shop / home interior at day: warm practicals, cool window fill, soft shadows */
  warm: {hemi: ['#c9c4e0', '#8a5a3a', 0.62], amb: ['#c4bcd8', 0.1], key: {color: '#fff1dc', I: 1.7, dir: [-4, 7, 5]}, rim: {color: '#b8c8ff', I: 0.8, dir: [3, 4, -6]},
    bg: '#2a2030', fog: {color: '#3a2c38', near: 9, far: 34}, bloom: {intensity: 0.35, threshold: 0.9}},
  /** night interior / arcade / pachinko: dark cool room, saturated practicals do the work */
  neon: {hemi: ['#5a5ab0', '#4a1830', 0.55], amb: ['#6a5ab0', 0.12], key: {color: '#c8b8ff', I: 0.9, dir: [-3, 8, 4]}, rim: {color: '#ff5fa8', I: 1.1, dir: [4, 3, -6]},
    bg: '#140f24', fog: {color: '#1e1430', near: 7, far: 28}, bloom: {intensity: 0.75, threshold: 0.8}},
  /** bright daylight interior (office, classroom, station hall) */
  day: {hemi: ['#cfdcf6', '#a88a6a', 1.25], amb: ['#d0d4e8', 0.25], key: {color: '#fff4e2', I: 3.4, dir: [-5, 8, 4]}, rim: {color: '#e4e6f4', I: 0.8, dir: [3, 5, -6]},
    bg: '#c3d6ec', fog: {color: '#d6dcea', near: 14, far: 60}, bloom: {intensity: 0.33, threshold: 0.92}},
  /** moonlit / blue night (exterior or dark interior lit by lanterns) */
  night: {hemi: ['#4a62c8', '#141c40', 0.7], amb: ['#4a62c8', 0.2], key: {color: '#8fa8ff', I: 1.4, dir: [-6, 9, -3]}, rim: {color: '#9fb8ff', I: 1.2, dir: [4, 4, -7]},
    bg: '#101a40', fog: {color: '#16224a', near: 10, far: 45}, bloom: {intensity: 0.6, threshold: 0.82}},
  /** late-afternoon interior: low orange key raking through windows, violet shade */
  golden: {hemi: ['#9a9ccc', '#c89478', 1.0], amb: ['#b8a6cc', 0.16], key: {color: '#ffb46c', I: 3.2, dir: [-7, 4, 3]}, rim: {color: '#ffd6b0', I: 0.8, dir: [4, 3, -6]},
    bg: '#3a2838', fog: {color: '#5a3a4a', near: 10, far: 40}, bloom: {intensity: 0.5, threshold: 0.86}},
  /** cellar / workshop / backroom: one or two practicals in a dark room */
  dim: {hemi: ['#6a6488', '#3a2418', 0.45], amb: ['#6a6488', 0.1], key: {color: '#ffd8a8', I: 0.6, dir: [-3, 8, 4]}, rim: {color: '#8ea0d8', I: 0.7, dir: [4, 4, -6]},
    bg: '#120e16', fog: {color: '#1a141c', near: 6, far: 24}, bloom: {intensity: 0.55, threshold: 0.84}},
};
/** fill / key / rim rig of a room look. `at` = room centre; key casts the room's main soft shadow */
export const RoomLights: React.FC<{look: keyof typeof ROOM_LOOKS | RoomLook; at?: V3; extent?: number}> = ({look, at: c = [0, 0, 0], extent = 9}) => {
  const L = typeof look === 'string' ? ROOM_LOOKS[look] : look, tgt = useMemo(() => new THREE.Object3D(), []);
  tgt.position.set(...c);
  const kp: V3 = [c[0] + L.key.dir[0] * 3, c[1] + L.key.dir[1] * 3, c[2] + L.key.dir[2] * 3];
  PREM.premSunDir.value.set(...L.key.dir).normalize();
  return (<>
    <primitive object={tgt} />
    <hemisphereLight args={[L.hemi[0], L.hemi[1], L.hemi[2]]} />
    <ambientLight color={L.amb[0]} intensity={L.amb[1]} />
    <directionalLight position={kp} target={tgt} intensity={L.key.I} color={L.key.color} castShadow shadow-mapSize={[2048, 2048]}
      shadow-camera-left={-extent} shadow-camera-right={extent} shadow-camera-top={extent} shadow-camera-bottom={-extent} shadow-camera-near={0.5} shadow-camera-far={60} shadow-bias={-0.0004} shadow-normalBias={0.03} shadow-radius={8} />
    <directionalLight position={[c[0] + L.rim.dir[0] * 3, c[1] + L.rim.dir[1] * 3, c[2] + L.rim.dir[2] * 3]} target={tgt} intensity={L.rim.I} color={L.rim.color} />
  </>);
};
/** set ink for world rooms: the reference outlines back-wall props as boldly as the actors (measured ink share ~2.3, wide lines ~50%),
 *  so lines stay wide and barely fade inside a room (the 'indoor' look fades them to half from 9 m).
 *  Painted rooms also take AO 0.3 (full AO greys every shelf back and wall corner) and half the lens blur (the reference keeps
 *  the back wall readable in wides; blur erases the ink because the lens runs after the ink pass). */
export const WORLD_INK = {widthNear: 4.6, widthFar: 4.0, farOpacity: 1.0, fadeNear: 16, fadeFar: 40};
/** grade for world rooms (scripts/color_stats.py vs the matching reference frame): mids/highlights saturation 1.3 / 1.15 (the
 *  'indoor' 1.12 / 0.88 left the centre 14 % under in chroma), lighter vignette (edges were 11 % too dark), and a warm brown
 *  black point: the reference's darkest pixels are (50, 24, 16), ours were violet (27, 11, 26) from the blue-violet LOOK_BLACK */
export const WORLD_GRADE = {sat: [0.82, 1.3, 1.15] as [number, number, number], vig: [0.22, 0.48] as [number, number], black: [26 / 255, 14 / 255, 10 / 255] as [number, number, number]};
/** SET_OPTS for a set that brings its own room lights (spread into the story's SET_OPTS) */
export const worldSetOpts = (look: keyof typeof ROOM_LOOKS | RoomLook, extra: Record<string, any> = {}) => {
  const L = typeof look === 'string' ? ROOM_LOOKS[look] : look;
  return {customLights: true, customFX: true, bgColor: L.bg, fog: L.fog, bloom: L.bloom, sunDir: () => new THREE.Vector3(...L.key.dir).normalize(),
    ink: WORLD_INK, aoStrength: 0.3, dofScale: 0.35, grade: WORLD_GRADE, ...extra};
};

/** contact shadow under every standing character + optional soft halo (customFX sets need this instead of the default FX) */
const blobTex = (() => { if (typeof document === 'undefined') return null as any; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!;
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.5, 'rgba(255,255,255,0.6)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
export const PeopleFX: React.FC<{people: {p: V3; inCar?: boolean; sit?: boolean}[]; floorY?: number; strength?: number}> = ({people, floorY = 0, strength = 1}) => {
  const mat = useMemo(() => new THREE.MeshBasicMaterial({color: '#1e1424', map: blobTex, transparent: true, opacity: 0.32 * strength, depthWrite: false, fog: false}), [strength]);
  const geo = useMemo(() => new THREE.PlaneGeometry(1, 1), []);
  return <>{people.filter((p) => !p.inCar).map((p, i) => <mesh key={i} geometry={geo} material={mat} rotation={[-Math.PI / 2, 0, 0]} position={[p.p[0], (p.p[1] || floorY) + 0.011, p.p[2]]} scale={[0.75, 0.42, 1]} renderOrder={1} layers={NOINK as any} />)}</>;
};

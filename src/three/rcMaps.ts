// Procedural height-derived semantic PBR texture generator, calibrated MeshPhysicalMaterial presets,
// metric world-space UV projection (+ uv1/uv2 copy for aoMap), PMREM sky environment, and RC_GRADE shader.
import * as THREE from 'three';

export type RcMapKind =
  | 'wood'
  | 'brick'
  | 'tile'
  | 'concrete'
  | 'asphalt'
  | 'metal'
  | 'paintMetal'
  | 'wall'
  | 'plastic'
  | 'fabric'
  | 'ceramic'
  | 'paper'
  | 'foliage'
  | 'grass';

export type RcMatKind =
  | 'wall'
  | 'paint'
  | 'wood'
  | 'brick'
  | 'tile'
  | 'concrete'
  | 'asphalt'
  | 'grass'
  | 'metal'
  | 'steel'
  | 'chrome'
  | 'brass'
  | 'paintMetal'
  | 'glass'
  | 'plastic'
  | 'fabric'
  | 'ceramic'
  | 'paper'
  | 'foliage'
  | 'emissive';

export type SkyEnvMode = 'day' | 'golden' | 'night' | 'interior';

export interface RcMapSet {
  map: THREE.DataTexture;
  normalMap: THREE.DataTexture;
  roughnessMap: THREE.DataTexture;
  aoMap: THREE.DataTexture;
  bumpMap: THREE.DataTexture;
  normalScale: THREE.Vector2;
  aoMapIntensity: number;
}

const hash2 = (x: number, y: number, s: number) => {
  const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453;
  return n - Math.floor(n);
};

function vnoise(x: number, y: number, p: number, s: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const M = (k: number) => ((k % p) + p) % p;
  const a = hash2(M(xi), M(yi), s);
  const b = hash2(M(xi + 1), M(yi), s);
  const c = hash2(M(xi), M(yi + 1), s);
  const d = hash2(M(xi + 1), M(yi + 1), s);
  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
}

function fbm(x: number, y: number, p: number, oct: number, s: number): number {
  let v = 0;
  let a = 0.5;
  let f = 1;
  let norm = 0;
  for (let i = 0; i < oct; i++) {
    v += a * vnoise(x * f, y * f, p * f, s + i * 19);
    norm += a;
    a *= 0.5;
    f *= 2;
  }
  return v / norm;
}

const mapCache = new Map<string, RcMapSet>();

function markCached(
  tex: THREE.DataTexture,
  repeat: number,
  aniso: number,
  srgb = false,
) {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.anisotropy = aniso;
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.userData.cachedRcMap = true;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates semantic, height-derived PBR maps (detail albedo, normal, roughness, AO, bump)
 * matched to real physical materials: concrete, asphalt, metal, paintMetal, wood, brick, tile,
 * plastic, fabric, ceramic, paper, foliage, wall, and grass.
 */
export function rcMaps(kind: RcMapKind, repeat = 1, maxAniso = 8): RcMapSet {
  const key = `${kind}:${repeat}`;
  const hit = mapCache.get(key);
  if (hit) return hit;

  const N = 128;
  const H = new Float32Array(N * N);
  const R = new Float32Array(N * N);
  const A = new Float32Array(N * N);
  const C = new Float32Array(N * N);
  const aniso = Math.min(8, Math.max(1, maxAniso));

  let bump = 0.65;
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const u = x / N;
      const v = y / N;
      const i = y * N + x;
      let h = 0.5;
      let r = 0.65;
      let ao = 1;
      let c = 0.94;

      if (kind === 'wood') {
        const w = fbm(u * 4, v * 4, 4, 3, 1);
        const rings = Math.sin((u * 16 + w * 2.4) * Math.PI * 2) * 0.5 + 0.5;
        const fine = vnoise(u * 64, v * 8, 64, 5);
        const plank = Math.floor(u * 4);
        const seam = Math.min((u * 4) % 1, 1 - ((u * 4) % 1));
        const groove = seam < 0.032 ? seam / 0.032 : 1;
        h = (0.35 * rings + 0.25 * fine + 0.4 * w) * groove;
        const pvar = 0.88 + 0.2 * hash2(plank, 0, 9);
        c = (0.82 + 0.18 * rings + 0.06 * fine) * pvar * (0.64 + 0.36 * groove);
        r = 0.48 + 0.22 * (1 - rings) + (1 - groove) * 0.3;
        ao = 0.52 + 0.48 * groove;
        bump = 0.72;
      } else if (kind === 'brick') {
        const rows = 8;
        const cols = 4;
        const ry = v * rows;
        const row = Math.floor(ry);
        const rx = u * cols + (row % 2) * 0.5;
        const col = Math.floor(rx) % cols;
        const fx = rx - Math.floor(rx);
        const fy = ry - row;
        const mx = Math.min(fx, 1 - fx);
        const my = Math.min(fy, 1 - fy);
        const mortar = mx < 0.048 || my < 0.095 ? 0 : 1;
        const n = fbm(u * 12, v * 12, 12, 3, 11);
        const pore = vnoise(u * 48, v * 48, 48, 13);
        const bvar = 0.8 + 0.34 * hash2(col, row, 17);
        h = mortar ? 0.6 + 0.32 * n + 0.08 * pore : 0.1 + 0.12 * n;
        c = mortar ? bvar * (0.86 + 0.16 * n) : 0.64 + 0.08 * n;
        r = mortar ? 0.72 + 0.2 * (1 - n) : 0.95;
        ao = mortar
          ? 0.88 + 0.12 * Math.min(1, Math.min(mx / 0.11, my / 0.2))
          : 0.48;
        bump = 1.25;
      } else if (kind === 'tile') {
        const g4 = 4;
        const fx = (u * g4) % 1;
        const fy = (v * g4) % 1;
        const mx = Math.min(fx, 1 - fx);
        const my = Math.min(fy, 1 - fy);
        const grout = mx < 0.045 || my < 0.045 ? 0 : 1;
        const speck = fbm(u * 16, v * 16, 16, 2, 19);
        const tvar = 0.92 + 0.12 * hash2(Math.floor(u * g4), Math.floor(v * g4), 23);
        h = grout ? 0.82 + 0.08 * speck : 0.18;
        c = grout ? tvar * (0.94 + 0.06 * speck) : 0.62;
        r = grout ? 0.28 + 0.1 * speck : 0.92;
        ao = grout ? 0.92 + 0.08 * Math.min(1, Math.min(mx, my) / 0.1) : 0.52;
        bump = 0.95;
      } else if (kind === 'concrete') {
        // Poured concrete: smooth macro aggregate, warm/cool patches, vertical grime streaks,
        // architectural panel expansion joints & recessed form-tie holes (zero pixel sparkle)
        const agg1 = fbm(u * 5, v * 5, 5, 3, 21);
        const agg2 = fbm(u * 14, v * 14, 14, 2, 27);
        const patch = fbm(u * 3, v * 3, 3, 2, 31);
        const streak = fbm(u * 10, v * 2, 10, 2, 33);
        const jx = Math.min((u * 2) % 1, 1 - ((u * 2) % 1));
        const jy = Math.min((v * 2) % 1, 1 - ((v * 2) % 1));
        const joint = jx < 0.018 || jy < 0.018 ? 0.35 : 1;
        // Form-tie dimples at panel quarter points
        const tu = ((u * 2) % 1) - 0.5;
        const tv = ((v * 2) % 1) - 0.5;
        const tieDist = Math.hypot(Math.abs(tu) - 0.25, Math.abs(tv) - 0.25);
        const tie = tieDist < 0.032 ? tieDist / 0.032 : 1;
        const baseGrime = 0.88 + 0.12 * Math.min(1, v * 2.2 + 0.22 * streak);

        h = (0.55 * agg1 + 0.45 * agg2) * joint * (0.5 + 0.5 * tie);
        c = (0.82 + 0.14 * agg1 + 0.08 * (patch - 0.5)) * baseGrime * (0.72 + 0.28 * joint) * (0.76 + 0.24 * tie);
        r = 0.86 + 0.10 * (1 - agg2) + (1 - joint) * 0.06;
        ao = (0.86 + 0.14 * agg1) * (0.62 + 0.38 * joint) * (0.66 + 0.34 * tie);
        bump = 0.36;
      } else if (kind === 'asphalt') {
        // Smooth macro asphalt aggregate, subtle worn tracks & hairline cracks (anti-aliased, zero glitter)
        const grain = fbm(u * 16, v * 16, 16, 2, 41);
        const wear = fbm(u * 5, v * 5, 5, 3, 45);
        const crackN = Math.abs(fbm(u * 4, v * 4, 4, 3, 47) - 0.5);
        const crack = crackN < 0.016 ? crackN / 0.016 : 1;
        const tireTrack = Math.exp(-Math.pow((u - 0.3) * 7, 2)) + Math.exp(-Math.pow((u - 0.7) * 7, 2));

        h = (0.52 * grain + 0.48 * wear) * (0.55 + 0.45 * crack);
        c = (0.80 + 0.15 * wear + 0.06 * (grain - 0.5)) * (0.78 + 0.22 * crack) * (1 - 0.05 * tireTrack);
        r = 0.84 + 0.10 * grain - 0.10 * tireTrack;
        ao = (0.84 + 0.16 * grain) * (0.68 + 0.32 * crack);
        bump = 0.28;
      } else if (kind === 'metal') {
        // Directional brushed streaks + subtle panel bevel/rivets
        const brush =
          vnoise(u * 4, v * 64, 64, 51) * 0.65 +
          vnoise(u * 8, v * 32, 32, 53) * 0.35;
        const pat = fbm(u * 5, v * 5, 5, 3, 57);
        const seam = Math.min(u, 1 - u, v, 1 - v) < 0.025 ? 0.4 : 1;
        h = (0.45 * brush + 0.55 * pat) * seam;
        c = (0.88 + 0.12 * pat) * (0.82 + 0.18 * seam);
        r = 0.20 + 0.14 * pat + 0.08 * brush;
        ao = (0.88 + 0.12 * pat) * (0.7 + 0.3 * seam);
        bump = 0.42;
      } else if (kind === 'paintMetal') {
        // Painted metal: subtle orange-peel micro-bump + fine edge micro-wear
        const peel = fbm(u * 32, v * 32, 32, 2, 59);
        const wear = fbm(u * 8, v * 8, 8, 3, 60);
        h = 0.6 * peel + 0.4 * wear;
        c = 0.92 + 0.08 * (wear - 0.5);
        r = 0.30 + 0.12 * peel + 0.08 * (1 - wear);
        ao = 0.9 + 0.1 * wear;
        bump = 0.32;
      } else if (kind === 'plastic') {
        const stipple = vnoise(u * 48, v * 48, 48, 63);
        const mold = fbm(u * 6, v * 6, 6, 2, 64);
        h = 0.7 * stipple + 0.3 * mold;
        c = 0.95 + 0.05 * (mold - 0.5);
        r = 0.32 + 0.12 * stipple;
        ao = 0.92 + 0.08 * mold;
        bump = 0.25;
      } else if (kind === 'fabric') {
        // Woven warp/weft crosshatch
        const warp = Math.sin(u * 48 * Math.PI * 2) * 0.5 + 0.5;
        const weft = Math.sin(v * 48 * Math.PI * 2) * 0.5 + 0.5;
        const weave = 0.5 * (warp + weft);
        const fold = fbm(u * 4, v * 4, 4, 3, 66);
        h = 0.55 * weave + 0.45 * fold;
        c = 0.86 + 0.1 * weave + 0.08 * (fold - 0.5);
        r = 0.88 + 0.1 * (1 - weave);
        ao = 0.78 + 0.22 * weave;
        bump = 0.6;
      } else if (kind === 'ceramic') {
        const glaze = fbm(u * 8, v * 8, 8, 2, 68);
        h = 0.85 + 0.15 * glaze;
        c = 0.96 + 0.04 * (glaze - 0.5);
        r = 0.16 + 0.08 * (1 - glaze);
        ao = 0.95 + 0.05 * glaze;
        bump = 0.18;
      } else if (kind === 'paper') {
        const fiber = fbm(u * 24, v * 24, 24, 3, 69);
        const grain = vnoise(u * 64, v * 64, 64, 70);
        h = 0.6 * fiber + 0.4 * grain;
        c = 0.91 + 0.09 * (fiber - 0.5);
        r = 0.90 + 0.08 * grain;
        ao = 0.88 + 0.12 * fiber;
        bump = 0.34;
      } else if (kind === 'foliage' || kind === 'grass') {
        const g1 = fbm(u * 12, v * 12, 12, 4, 61);
        const g2 = vnoise(u * 48, v * 48, 48, 65);
        h = 0.5 * g1 + 0.5 * g2;
        c = 0.78 + 0.26 * g1 + 0.08 * (g2 - 0.5);
        r = kind === 'foliage' ? 0.62 + 0.2 * g2 : 0.84 + 0.12 * g2;
        ao = 0.72 + 0.28 * g1;
        bump = 0.85;
      } else {
        // plaster / painted wall
        const n1 = fbm(u * 5, v * 5, 5, 4, 71);
        const n2 = fbm(u * 18, v * 18, 18, 2, 77);
        h = 0.6 * n1 + 0.4 * n2;
        c = 0.92 + 0.08 * (n1 - 0.5);
        r = 0.72 + 0.18 * (1 - n2);
        ao = 0.88 + 0.12 * n1;
        bump = 0.45;
      }

      H[i] = h;
      R[i] = Math.max(0.06, Math.min(0.98, r));
      A[i] = Math.max(0.42, Math.min(1, ao));
      C[i] = Math.max(0.5, Math.min(1, c));
    }
  }

  const colBuf = new Uint8Array(N * N * 4);
  const normBuf = new Uint8Array(N * N * 4);
  const roughBuf = new Uint8Array(N * N * 4);
  const aoBuf = new Uint8Array(N * N * 4);
  const bumpBuf = new Uint8Array(N * N * 4);

  // 3x3 Gaussian smoothing of heightfield prevents Nyquist normal sparkle under point lights
  const Hsmooth = new Float32Array(N * N);
  const rawAt = (x: number, y: number) => H[((y + N) % N) * N + ((x + N) % N)];
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      Hsmooth[y * N + x] =
        (4 * rawAt(x, y) +
          2 * (rawAt(x - 1, y) + rawAt(x + 1, y) + rawAt(x, y - 1) + rawAt(x, y + 1)) +
          (rawAt(x - 1, y - 1) + rawAt(x + 1, y - 1) + rawAt(x - 1, y + 1) + rawAt(x + 1, y + 1))) /
        16;
    }
  }

  const at = (x: number, y: number) => Hsmooth[((y + N) % N) * N + ((x + N) % N)];
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const i = y * N + x;
      const p = i * 4;
      const dx = (at(x + 1, y) - at(x - 1, y)) * bump * 2.2;
      const dy = (at(x, y + 1) - at(x, y - 1)) * bump * 2.2;
      const l = Math.hypot(dx, dy, 1);

      normBuf[p] = Math.round(((-dx / l) * 0.5 + 0.5) * 255);
      normBuf[p + 1] = Math.round(((-dy / l) * 0.5 + 0.5) * 255);
      normBuf[p + 2] = Math.round(((1 / l) * 0.5 + 0.5) * 255);
      normBuf[p + 3] = 255;

      const rv = Math.round(R[i] * 255);
      roughBuf[p] = rv;
      roughBuf[p + 1] = rv;
      roughBuf[p + 2] = rv;
      roughBuf[p + 3] = 255;

      const av = Math.round(A[i] * 255);
      aoBuf[p] = av;
      aoBuf[p + 1] = av;
      aoBuf[p + 2] = av;
      aoBuf[p + 3] = 255;

      const cv = Math.round(C[i] * 255);
      colBuf[p] = cv;
      colBuf[p + 1] = cv;
      colBuf[p + 2] = cv;
      colBuf[p + 3] = 255;

      const hv = Math.round(Math.max(0, Math.min(1, H[i])) * 255);
      bumpBuf[p] = hv;
      bumpBuf[p + 1] = hv;
      bumpBuf[p + 2] = hv;
      bumpBuf[p + 3] = 255;
    }
  }

  const res: RcMapSet = {
    map: markCached(new THREE.DataTexture(colBuf, N, N), repeat, aniso, true),
    normalMap: markCached(new THREE.DataTexture(normBuf, N, N), repeat, aniso, false),
    roughnessMap: markCached(new THREE.DataTexture(roughBuf, N, N), repeat, aniso, false),
    aoMap: markCached(new THREE.DataTexture(aoBuf, N, N), repeat, aniso, false),
    bumpMap: markCached(new THREE.DataTexture(bumpBuf, N, N), repeat, aniso, false),
    normalScale: new THREE.Vector2(bump, bump),
    aoMapIntensity: 0.62,
  };
  mapCache.set(key, res);
  return res;
}

/** Calibrated physical material table per semantic surface class. */
export const RC_MAT: Record<RcMatKind, THREE.MeshPhysicalMaterialParameters> = {
  wall: { roughness: 0.84, metalness: 0.0, envMapIntensity: 0.32 },
  paint: {
    roughness: 0.56,
    metalness: 0.0,
    clearcoat: 0.15,
    clearcoatRoughness: 0.48,
    envMapIntensity: 0.52,
  },
  wood: {
    roughness: 0.56,
    metalness: 0.0,
    clearcoat: 0.25,
    clearcoatRoughness: 0.38,
    envMapIntensity: 0.62,
  },
  brick: { roughness: 0.90, metalness: 0.0, envMapIntensity: 0.24 },
  tile: {
    roughness: 0.34,
    metalness: 0.0,
    clearcoat: 0.55,
    clearcoatRoughness: 0.22,
    envMapIntensity: 0.85,
  },
  concrete: { roughness: 0.92, metalness: 0.0, envMapIntensity: 0.26 },
  asphalt: { roughness: 0.94, metalness: 0.0, envMapIntensity: 0.38 },
  grass: { roughness: 0.92, metalness: 0.0, envMapIntensity: 0.20 },
  foliage: { roughness: 0.68, metalness: 0.0, sheen: 0.25, envMapIntensity: 0.35 },
  metal: { roughness: 0.28, metalness: 0.94, envMapIntensity: 1.45 },
  steel: { roughness: 0.24, metalness: 0.96, envMapIntensity: 1.50 },
  chrome: { roughness: 0.14, metalness: 1.0, clearcoat: 0.2, envMapIntensity: 1.70 },
  brass: {
    roughness: 0.24,
    metalness: 0.96,
    clearcoat: 0.18,
    envMapIntensity: 1.55,
  },
  paintMetal: {
    roughness: 0.35,
    metalness: 0.08,
    clearcoat: 0.65,
    clearcoatRoughness: 0.18,
    envMapIntensity: 1.05,
  },
  glass: {
    roughness: 0.05,
    metalness: 0.0,
    transparent: true,
    opacity: 0.28,
    ior: 1.5,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 1.35,
    depthWrite: false,
  },
  plastic: {
    roughness: 0.34,
    metalness: 0.0,
    clearcoat: 0.45,
    clearcoatRoughness: 0.24,
    envMapIntensity: 0.80,
  },
  fabric: { roughness: 0.92, metalness: 0.0, sheen: 0.38, envMapIntensity: 0.22 },
  ceramic: {
    roughness: 0.18,
    metalness: 0.0,
    clearcoat: 0.85,
    clearcoatRoughness: 0.12,
    envMapIntensity: 1.05,
  },
  paper: { roughness: 0.94, metalness: 0.0, envMapIntensity: 0.18 },
  emissive: {
    roughness: 0.25,
    metalness: 0.0,
    emissive: new THREE.Color('#ffbe68'),
    emissiveIntensity: 0.9,
    envMapIntensity: 0.4,
  },
};

const MAT_TO_MAP: Partial<Record<RcMatKind, RcMapKind>> = {
  wall: 'wall',
  paint: 'wall',
  wood: 'wood',
  brick: 'brick',
  tile: 'tile',
  concrete: 'concrete',
  asphalt: 'asphalt',
  grass: 'grass',
  foliage: 'foliage',
  metal: 'metal',
  steel: 'metal',
  chrome: 'metal',
  brass: 'metal',
  paintMetal: 'paintMetal',
  plastic: 'plastic',
  fabric: 'fabric',
  ceramic: 'ceramic',
  paper: 'paper',
};

/**
 * Create a calibrated MeshPhysicalMaterial backed by semantic procedural PBR maps
 * (map, normalMap, roughnessMap, aoMap, bumpMap).
 */
export function rcMat(
  kind: RcMatKind,
  opts: THREE.MeshPhysicalMaterialParameters = {},
  repeat = 1,
  maxAniso = 8,
): THREE.MeshPhysicalMaterial {
  const mapKind = MAT_TO_MAP[kind];
  const maps = mapKind ? rcMaps(mapKind, repeat, maxAniso) : null;
  const params: THREE.MeshPhysicalMaterialParameters = {
    ...RC_MAT[kind],
    ...(maps
      ? {
          normalMap: maps.normalMap,
          normalScale: maps.normalScale,
          roughnessMap: maps.roughnessMap,
          aoMap: maps.aoMap,
          aoMapIntensity: maps.aoMapIntensity,
          bumpMap: maps.bumpMap,
          bumpScale: 0.006,
          ...(opts.map ? {} : { map: maps.map }),
        }
      : {}),
    ...opts,
  };
  return new THREE.MeshPhysicalMaterial(params);
}

/**
 * Applies metric world-space UVs onto BoxGeometry / PlaneGeometry / BufferGeometry so brick,
 * concrete, wood, asphalt, and metal grain never stretches, and duplicates uv -> uv1 (uv2) for aoMap.
 */
export function applyMetricWorldUVs(
  geom: THREE.BufferGeometry,
  tileMeters = 1.6,
): THREE.BufferGeometry {
  const pos = geom.attributes.position;
  const norm = geom.attributes.normal;
  const uv = geom.attributes.uv;
  if (!pos || !norm || !uv) return geom;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    const nz = Math.abs(norm.getZ(i));
    let u: number;
    let v: number;
    if (ny >= nx && ny >= nz) {
      u = x / tileMeters;
      v = z / tileMeters;
    } else if (nx >= ny && nx >= nz) {
      u = z / tileMeters;
      v = y / tileMeters;
    } else {
      u = x / tileMeters;
      v = y / tileMeters;
    }
    uv.setXY(i, u, v);
  }
  uv.needsUpdate = true;
  geom.setAttribute('uv1', uv.clone());
  return geom;
}

/**
 * Traverses a built environment group and guarantees every PBR mesh using aoMap has metric uv1
 * (without disturbing custom canvas-mapped signage planes that rely on 0..1 UVs).
 */
export function ensureMetricUVsOnGroup(
  root: THREE.Object3D,
  defaultTileMeters = 1.6,
): void {
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    const geom = obj.geometry;
    if (!geom || !geom.attributes.uv) return;
    const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
    const hasCustomSignMap =
      mat &&
      'map' in mat &&
      mat.map instanceof THREE.CanvasTexture &&
      !mat.map.userData?.cachedRcMap;

    if (!hasCustomSignMap && geom.type === 'BoxGeometry' && !geom.attributes.uv1) {
      applyMetricWorldUVs(geom, defaultTileMeters);
    } else if (!geom.attributes.uv1) {
      geom.setAttribute('uv1', geom.attributes.uv.clone());
    }
  });
}

/**
 * Builds an equirectangular PMREM sky/studio reflection environment for rich PBR metallic & glass reflections.
 */
export function createSkyEnv(
  renderer: THREE.WebGLRenderer,
  mode: SkyEnvMode,
): THREE.Texture {
  const w = 256;
  const h = 128;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;

  const grad = g.createLinearGradient(0, 0, 0, h);
  if (mode === 'night') {
    grad.addColorStop(0.0, '#121c3e');
    grad.addColorStop(0.45, '#243568');
    grad.addColorStop(0.55, '#3b2450');
    grad.addColorStop(1.0, '#14172a');
  } else if (mode === 'interior') {
    grad.addColorStop(0.0, '#fff2d8');
    grad.addColorStop(0.45, '#e8cda4');
    grad.addColorStop(0.58, '#6e322e');
    grad.addColorStop(1.0, '#361a1c');
  } else if (mode === 'golden') {
    grad.addColorStop(0.0, '#5a82c4');
    grad.addColorStop(0.45, '#f2a468');
    grad.addColorStop(0.55, '#d48652');
    grad.addColorStop(1.0, '#46384c');
  } else {
    grad.addColorStop(0.0, '#629ce0');
    grad.addColorStop(0.48, '#d4ecff');
    grad.addColorStop(0.56, '#b8c8d4');
    grad.addColorStop(1.0, '#5a6668');
  }
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);

  if (mode === 'night') {
    const lobes = [
      { x: w * 0.28, y: h * 0.42, r: 30, col: 'rgba(255, 86, 185, 0.78)' },
      { x: w * 0.62, y: h * 0.44, r: 28, col: 'rgba(72, 210, 255, 0.72)' },
      { x: w * 0.48, y: h * 0.46, r: 26, col: 'rgba(255, 190, 88, 0.82)' },
    ];
    for (const l of lobes) {
      const rg = g.createRadialGradient(l.x, l.y, 1, l.x, l.y, l.r);
      rg.addColorStop(0, l.col);
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = rg;
      g.fillRect(l.x - l.r, l.y - l.r, l.r * 2, l.r * 2);
    }
  } else {
    const sx = mode === 'golden' ? w * 0.72 : w * 0.65;
    const sy = mode === 'golden' ? h * 0.42 : h * 0.25;
    const rg = g.createRadialGradient(sx, sy, 2, sx, sy, 34);
    rg.addColorStop(0, 'rgba(255, 250, 234, 0.95)');
    rg.addColorStop(0.4, 'rgba(255, 232, 188, 0.45)');
    rg.addColorStop(1, 'rgba(255, 232, 188, 0)');
    g.fillStyle = rg;
    g.fillRect(sx - 34, sy - 34, 68, 68);
  }

  const equirect = new THREE.CanvasTexture(c);
  equirect.mapping = THREE.EquirectangularReflectionMapping;
  equirect.colorSpace = THREE.SRGBColorSpace;

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envTarget = pmrem.fromEquirectangular(equirect);
  equirect.dispose();
  pmrem.dispose();
  return envTarget.texture;
}

const customTextureCache = new Map<string, THREE.Texture>();

/**
 * Loads and caches a custom uploaded image data URL (Diffuse, Normal, Roughness, or Height map)
 * for per-object PBR overrides.
 */
export function loadCustomTextureFromDataUrl(
  dataUrl: string,
  srgb = true,
  onReady?: () => void,
): THREE.Texture {
  const key = `${srgb ? 'srgb' : 'lin'}:${dataUrl.slice(0, 64)}:${dataUrl.length}`;
  const existing = customTextureCache.get(key);
  if (existing) return existing;

  const tex = new THREE.Texture();
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.userData.cachedRcMap = true;

  const img = new Image();
  img.onload = () => {
    tex.image = img;
    tex.needsUpdate = true;
    onReady?.();
  };
  img.src = dataUrl;

  customTextureCache.set(key, tex);
  return tex;
}

/**
 * Calibrated Rick's Clips RC_GRADE split-tone, saturation, contrast, lifted black floor (p1 >= 0.05),
 * and gentle vignette shader pass — zero whiteout glare and zero crushed blacks.
 */
export const RC_GRADE_SHADER = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    uShadowTint: { value: new THREE.Vector3(0.98, 0.93, 1.05) },
    uWarmHi: { value: new THREE.Vector3(1.02, 1.005, 0.985) },
    uVignette: { value: 0.11 },
    uContrast: { value: 1.04 },
    uSaturation: { value: 1.03 },
    uLift: { value: 0.06 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform vec3 uShadowTint;
    uniform vec3 uWarmHi;
    uniform float uVignette;
    uniform float uContrast;
    uniform float uSaturation;
    uniform float uLift;
    varying vec2 vUv;
    void main() {
      vec4 tex = texture2D(tDiffuse, vUv);
      vec3 col = tex.rgb;
      float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
      // Saturation adjustment
      col = mix(vec3(lum), col, uSaturation);
      // Split-tone shadow (plum/indigo) -> highlight warmth
      col *= mix(uShadowTint, uWarmHi, smoothstep(0.16, 0.84, lum));
      // Contrast around mid-grey
      col = (col - 0.5) * uContrast + 0.5;
      // Soft black-floor lift so shadows never crush below Rick's Clips p1 >= 0.05
      vec3 liftedTint = clamp(uShadowTint * vec3(0.92, 0.88, 1.04), 0.7, 1.2);
      col = mix(vec3(uLift) * liftedTint, vec3(1.0), clamp(col, 0.0, 1.0));
      // Gentle vignette
      vec2 d = vUv - 0.5;
      float vig = 1.0 - dot(d, d) * uVignette * 2.1;
      col *= clamp(vig, 0.56, 1.0);
      gl_FragColor = vec4(clamp(col, 0.0, 1.0), tex.a);
    }
  `,
};

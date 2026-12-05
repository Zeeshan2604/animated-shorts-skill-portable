// Procedural height-derived semantic PBR texture generator, calibrated MeshPhysicalMaterial presets,
// metric world-space UV projection (+ uv1/uv2 copy for aoMap), PMREM sky environment, and RC_GRADE shader.
import * as THREE from 'three';

export type RcMapKind =
  | 'wood'
  | 'brick'
  | 'tile'
  | 'terrazzo'
  | 'concrete'
  | 'asphalt'
  | 'metal'
  | 'brushedSteel'
  | 'paintMetal'
  | 'powderCoat'
  | 'wall'
  | 'plastic'
  | 'fabric'
  | 'ceramic'
  | 'terracotta'
  | 'soil'
  | 'paper'
  | 'foliage'
  | 'grass';

export type RcMatKind =
  | 'wall'
  | 'paint'
  | 'wood'
  | 'brick'
  | 'tile'
  | 'terrazzo'
  | 'concrete'
  | 'asphalt'
  | 'grass'
  | 'metal'
  | 'steel'
  | 'brushedSteel'
  | 'chrome'
  | 'brass'
  | 'paintMetal'
  | 'powderCoat'
  | 'glass'
  | 'plastic'
  | 'fabric'
  | 'ceramic'
  | 'terracotta'
  | 'soil'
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
  bumpScale: number;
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

  const N = 256;
  const H = new Float32Array(N * N);
  const R = new Float32Array(N * N);
  const A = new Float32Array(N * N);
  const C = new Float32Array(N * N);
  const aniso = Math.min(8, Math.max(1, maxAniso));

  let bump = 0.65;
  let bumpScale = 0.012;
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
        r = 0.40 + 0.22 * (1 - rings) + (1 - groove) * 0.34;
        ao = 0.52 + 0.48 * groove;
        bump = 0.88;
        bumpScale = 0.018;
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
        h = mortar ? 0.62 + 0.30 * n + 0.08 * pore : 0.08 + 0.12 * n;
        c = mortar ? bvar * (0.86 + 0.16 * n) : 0.64 + 0.08 * n;
        r = mortar ? 0.76 + 0.18 * (1 - n) : 0.96;
        ao = mortar
          ? 0.88 + 0.12 * Math.min(1, Math.min(mx / 0.11, my / 0.2))
          : 0.44;
        bump = 1.35;
        bumpScale = 0.028;
      } else if (kind === 'terrazzo') {
        // High-polish shopping mall terrazzo / marble floor tiles:
        // Glossy veined stone faces (r = 0.14..0.24) + recessed matte grout lines (r = 0.90)
        const g4 = 4;
        const fx = (u * g4) % 1;
        const fy = (v * g4) % 1;
        const mx = Math.min(fx, 1 - fx);
        const my = Math.min(fy, 1 - fy);
        const bevel = Math.min(1, Math.min(mx, my) / 0.055);
        const grout = mx < 0.028 || my < 0.028 ? 0 : 1;
        const vein = Math.sin((u * 6 + v * 4 + fbm(u * 6, v * 6, 6, 3, 27) * 2.2) * Math.PI) * 0.5 + 0.5;
        const chip = vnoise(u * 42, v * 42, 42, 33);
        const chipHighlight = chip > 0.74 ? 1 : chip < 0.18 ? -1 : 0;
        const tvar = 0.93 + 0.10 * hash2(Math.floor(u * g4), Math.floor(v * g4), 29);
        h = grout ? 0.78 + 0.12 * bevel + 0.05 * vein + chipHighlight * 0.03 : 0.12;
        c = grout
          ? tvar * (0.91 + 0.07 * vein + chipHighlight * 0.045)
          : 0.62;
        // Distinct specular contrast: mirror-like polished stone vs totally matte grout
        r = grout ? 0.15 + 0.08 * (1 - vein) + (chipHighlight > 0 ? -0.04 : 0.04) : 0.92;
        ao = grout ? 0.90 + 0.10 * bevel : 0.48;
        bump = 1.05;
        bumpScale = 0.012;
      } else if (kind === 'tile') {
        const g4 = 4;
        const fx = (u * g4) % 1;
        const fy = (v * g4) % 1;
        const mx = Math.min(fx, 1 - fx);
        const my = Math.min(fy, 1 - fy);
        const grout = mx < 0.042 || my < 0.042 ? 0 : 1;
        const speck = fbm(u * 16, v * 16, 16, 2, 19);
        const tvar = 0.92 + 0.12 * hash2(Math.floor(u * g4), Math.floor(v * g4), 23);
        h = grout ? 0.84 + 0.08 * speck : 0.15;
        c = grout ? tvar * (0.94 + 0.06 * speck) : 0.60;
        r = grout ? 0.22 + 0.10 * speck : 0.92;
        ao = grout ? 0.92 + 0.08 * Math.min(1, Math.min(mx, my) / 0.1) : 0.50;
        bump = 1.05;
        bumpScale = 0.014;
      } else if (kind === 'concrete') {
        const agg1 = fbm(u * 6, v * 6, 6, 3, 21);
        const patch = fbm(u * 2, v * 2, 2, 2, 31);
        const pore = vnoise(u * 48, v * 48, 48, 37);
        const jx = Math.min((u * 2) % 1, 1 - ((u * 2) % 1));
        const jy = Math.min((v * 2) % 1, 1 - ((v * 2) % 1));
        const joint = jx < 0.014 || jy < 0.014 ? 0.55 : 1;
        const baseGrime = 0.92 + 0.08 * Math.min(1, v * 2.0);
        h = (0.58 * agg1 + 0.24 * patch + 0.18 * pore) * joint;
        c = (0.89 + 0.08 * agg1 + 0.05 * (patch - 0.5)) * baseGrime * (0.85 + 0.15 * joint);
        r = 0.82 + 0.10 * (1 - agg1) + (1 - joint) * 0.06;
        ao = (0.90 + 0.10 * agg1) * (0.80 + 0.20 * joint);
        bump = 0.55;
        bumpScale = 0.016;
      } else if (kind === 'asphalt') {
        const grain = fbm(u * 12, v * 12, 12, 3, 41);
        const wear = fbm(u * 4, v * 4, 4, 2, 45);
        const tireTrack = Math.exp(-Math.pow((u - 0.3) * 7, 2)) + Math.exp(-Math.pow((u - 0.7) * 7, 2));
        h = 0.45 * grain + 0.55 * wear;
        c = (0.86 + 0.10 * wear + 0.04 * (grain - 0.5)) * (1 - 0.04 * tireTrack);
        r = 0.74 + 0.12 * grain - 0.16 * tireTrack;
        ao = 0.90 + 0.10 * grain;
        bump = 0.45;
        bumpScale = 0.014;
      } else if (kind === 'brushedSteel') {
        // Directional horizontal fine-grain brushed stainless steel (ATM fascia, keypad deck, bins, railings)
        const streak1 = vnoise(u * 3, v * 96, 96, 52);
        const streak2 = vnoise(u * 6, v * 48, 48, 54);
        const sheenBand = Math.sin(v * Math.PI * 4) * 0.5 + 0.5;
        const seam = Math.min(u, 1 - u, v, 1 - v) < 0.016 ? 0.50 : 1;
        h = (0.52 * streak1 + 0.34 * streak2 + 0.14 * sheenBand) * seam;
        c = (0.91 + 0.08 * streak1 + 0.04 * sheenBand) * (0.86 + 0.14 * seam);
        r = 0.16 + 0.14 * streak1 + 0.06 * (1 - sheenBand);
        ao = (0.92 + 0.08 * streak2) * (0.76 + 0.24 * seam);
        bump = 0.42;
        bumpScale = 0.008;
      } else if (kind === 'metal') {
        const brush =
          vnoise(u * 4, v * 56, 56, 51) * 0.65 +
          vnoise(u * 8, v * 28, 28, 53) * 0.35;
        const pat = fbm(u * 5, v * 5, 5, 2, 57);
        const seam = Math.min(u, 1 - u, v, 1 - v) < 0.02 ? 0.55 : 1;
        h = (0.48 * brush + 0.52 * pat) * seam;
        c = (0.90 + 0.10 * pat) * (0.88 + 0.12 * seam);
        r = 0.20 + 0.14 * pat + 0.07 * brush;
        ao = (0.90 + 0.10 * pat) * (0.78 + 0.22 * seam);
        bump = 0.38;
        bumpScale = 0.009;
      } else if (kind === 'powderCoat') {
        // Textured commercial powder-coated ATM steel housing (micro orange-peel stipple + glossy clearcoat)
        const stipple = vnoise(u * 48, v * 48, 48, 61);
        const orangePeel = fbm(u * 18, v * 18, 18, 2, 62);
        const edgeWear = Math.min(u, 1 - u, v, 1 - v) < 0.025 ? 0.85 : 1;
        h = 0.55 * stipple + 0.45 * orangePeel;
        c = (0.94 + 0.06 * (orangePeel - 0.5)) * (0.92 + 0.08 * edgeWear);
        r = 0.26 + 0.14 * stipple;
        ao = 0.93 + 0.07 * orangePeel;
        bump = 0.34;
        bumpScale = 0.010;
      } else if (kind === 'paintMetal') {
        const peel = fbm(u * 18, v * 18, 18, 2, 59);
        const wear = fbm(u * 6, v * 6, 6, 2, 60);
        h = 0.52 * peel + 0.48 * wear;
        c = 0.95 + 0.05 * (wear - 0.5);
        r = 0.24 + 0.10 * peel + 0.06 * (1 - wear);
        ao = 0.94 + 0.06 * wear;
        bump = 0.26;
        bumpScale = 0.008;
      } else if (kind === 'plastic') {
        const stipple = vnoise(u * 32, v * 32, 32, 63);
        const mold = fbm(u * 5, v * 5, 5, 2, 64);
        h = 0.52 * stipple + 0.48 * mold;
        c = 0.96 + 0.04 * (mold - 0.5);
        r = 0.28 + 0.12 * stipple;
        ao = 0.94 + 0.06 * mold;
        bump = 0.22;
        bumpScale = 0.007;
      } else if (kind === 'fabric') {
        // Woven ribbed entrance carpet / awning fabric — totally matte, high tactile normal
        const warp = Math.sin(u * 56 * Math.PI * 2) * 0.5 + 0.5;
        const weft = Math.sin(v * 56 * Math.PI * 2) * 0.5 + 0.5;
        const weave = 0.5 * (warp + weft);
        const fold = fbm(u * 4, v * 4, 4, 3, 66);
        h = 0.60 * weave + 0.40 * fold;
        c = 0.85 + 0.12 * weave + 0.07 * (fold - 0.5);
        r = 0.90 + 0.09 * (1 - weave);
        ao = 0.74 + 0.26 * weave;
        bump = 0.78;
        bumpScale = 0.022;
      } else if (kind === 'terracotta') {
        // Fluted porous terracotta / stone mall planter — warm matte mineral surface
        const flutes = Math.sin(u * 24 * Math.PI * 2) * 0.5 + 0.5;
        const pores = vnoise(u * 48, v * 48, 48, 73);
        const clay = fbm(u * 6, v * 6, 6, 3, 74);
        h = 0.42 * flutes + 0.34 * clay + 0.24 * pores;
        c = 0.86 + 0.10 * flutes + 0.06 * (clay - 0.5);
        r = 0.82 + 0.12 * pores;
        ao = 0.78 + 0.22 * flutes;
        bump = 0.92;
        bumpScale = 0.018;
      } else if (kind === 'soil') {
        // Coarse dark organic potting soil & bark chips — completely matte, deep bump
        const clods = fbm(u * 14, v * 14, 14, 4, 81);
        const grit = vnoise(u * 64, v * 64, 64, 82);
        h = 0.62 * clods + 0.38 * grit;
        c = 0.74 + 0.24 * clods + 0.08 * (grit - 0.5);
        r = 0.94 + 0.05 * grit;
        ao = 0.58 + 0.42 * clods;
        bump = 1.25;
        bumpScale = 0.026;
      } else if (kind === 'ceramic') {
        const glaze = fbm(u * 8, v * 8, 8, 2, 68);
        h = 0.85 + 0.15 * glaze;
        c = 0.97 + 0.03 * (glaze - 0.5);
        r = 0.12 + 0.08 * (1 - glaze);
        ao = 0.96 + 0.04 * glaze;
        bump = 0.16;
        bumpScale = 0.005;
      } else if (kind === 'paper') {
        const fiber = fbm(u * 20, v * 20, 20, 2, 69);
        const grain = vnoise(u * 48, v * 48, 48, 70);
        h = 0.6 * fiber + 0.4 * grain;
        c = 0.93 + 0.07 * (fiber - 0.5);
        r = 0.88 + 0.08 * grain;
        ao = 0.90 + 0.10 * fiber;
        bump = 0.28;
        bumpScale = 0.009;
      } else if (kind === 'foliage' || kind === 'grass') {
        // Botanical veined leaf normal + subtle waxy cuticle reflection on leaves
        const midrib = Math.exp(-Math.pow((u - 0.5) * 14, 2));
        const veins = Math.sin((Math.abs(u - 0.5) * 18 - v * 14) * Math.PI * 2) * 0.5 + 0.5;
        const g1 = fbm(u * 12, v * 12, 12, 3, 61);
        const g2 = vnoise(u * 48, v * 48, 48, 65);
        h = kind === 'foliage' ? 0.32 * midrib + 0.28 * veins + 0.26 * g1 + 0.14 * g2 : 0.5 * g1 + 0.5 * g2;
        c = 0.80 + 0.20 * g1 + (kind === 'foliage' ? 0.06 * midrib : 0);
        r = kind === 'foliage' ? 0.42 + 0.20 * g2 : 0.86 + 0.10 * g2;
        ao = 0.74 + 0.26 * g1;
        bump = 0.82;
        bumpScale = 0.015;
      } else {
        // Fine trowel architectural plaster / drywall — matte soft diffuse response
        const n1 = fbm(u * 4, v * 4, 4, 3, 71);
        const n2 = fbm(u * 16, v * 16, 16, 2, 77);
        h = 0.62 * n1 + 0.38 * n2;
        c = 0.95 + 0.05 * (n1 - 0.5);
        r = 0.84 + 0.12 * (1 - n2);
        ao = 0.92 + 0.08 * n1;
        bump = 0.32;
        bumpScale = 0.009;
      }

      H[i] = h;
      R[i] = Math.max(0.06, Math.min(0.99, r));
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
    bumpScale,
    aoMapIntensity: 0.68,
  };
  mapCache.set(key, res);
  return res;
}

/**
 * Calibrated physical material table per semantic surface class.
 * Note: Three.js multiplies `roughness * roughnessMap.g`, so mapped materials keep `roughness: 1.0`
 * (or near 1.0) so each surface's per-pixel roughnessMap drives distinct real-world light response!
 */
export const RC_MAT: Record<RcMatKind, THREE.MeshPhysicalMaterialParameters> = {
  wall: { roughness: 1.0, metalness: 0.0, envMapIntensity: 0.22 },
  paint: {
    roughness: 0.78,
    metalness: 0.0,
    clearcoat: 0.12,
    clearcoatRoughness: 0.52,
    envMapIntensity: 0.44,
  },
  wood: {
    roughness: 0.95,
    metalness: 0.0,
    clearcoat: 0.34,
    clearcoatRoughness: 0.32,
    envMapIntensity: 0.72,
  },
  brick: { roughness: 1.0, metalness: 0.0, envMapIntensity: 0.18 },
  tile: {
    roughness: 0.95,
    metalness: 0.0,
    clearcoat: 0.64,
    clearcoatRoughness: 0.18,
    envMapIntensity: 1.05,
  },
  terrazzo: {
    roughness: 0.96,
    metalness: 0.02,
    clearcoat: 0.82,
    clearcoatRoughness: 0.12,
    envMapIntensity: 1.38,
  },
  concrete: { roughness: 1.0, metalness: 0.0, envMapIntensity: 0.22 },
  asphalt: { roughness: 1.0, metalness: 0.0, envMapIntensity: 0.36 },
  grass: { roughness: 1.0, metalness: 0.0, envMapIntensity: 0.16 },
  foliage: { roughness: 0.95, metalness: 0.0, sheen: 0.36, sheenRoughness: 0.55, envMapIntensity: 0.52 },
  metal: { roughness: 0.95, metalness: 0.92, envMapIntensity: 1.50 },
  steel: { roughness: 0.90, metalness: 0.95, anisotropy: 0.55, envMapIntensity: 1.58 },
  brushedSteel: {
    roughness: 0.94,
    metalness: 0.95,
    anisotropy: 0.78,
    anisotropyRotation: 0,
    clearcoat: 0.18,
    clearcoatRoughness: 0.24,
    envMapIntensity: 1.68,
  },
  chrome: { roughness: 0.55, metalness: 1.0, clearcoat: 0.3, envMapIntensity: 1.80 },
  brass: {
    roughness: 0.85,
    metalness: 0.96,
    clearcoat: 0.24,
    envMapIntensity: 1.62,
  },
  paintMetal: {
    roughness: 0.92,
    metalness: 0.14,
    clearcoat: 0.70,
    clearcoatRoughness: 0.16,
    envMapIntensity: 1.15,
  },
  powderCoat: {
    roughness: 0.94,
    metalness: 0.28,
    clearcoat: 0.66,
    clearcoatRoughness: 0.22,
    envMapIntensity: 1.18,
  },
  glass: {
    roughness: 0.05,
    metalness: 0.04,
    transparent: true,
    opacity: 0.28,
    ior: 1.52,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 1.55,
    depthWrite: false,
  },
  plastic: {
    roughness: 0.92,
    metalness: 0.0,
    clearcoat: 0.48,
    clearcoatRoughness: 0.24,
    envMapIntensity: 0.84,
  },
  fabric: { roughness: 1.0, metalness: 0.0, sheen: 0.42, sheenRoughness: 0.82, envMapIntensity: 0.14 },
  ceramic: {
    roughness: 0.92,
    metalness: 0.0,
    clearcoat: 0.88,
    clearcoatRoughness: 0.10,
    envMapIntensity: 1.15,
  },
  terracotta: { roughness: 1.0, metalness: 0.0, envMapIntensity: 0.20 },
  soil: { roughness: 1.0, metalness: 0.0, envMapIntensity: 0.08 },
  paper: { roughness: 1.0, metalness: 0.0, envMapIntensity: 0.14 },
  emissive: {
    roughness: 0.24,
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
  terrazzo: 'terrazzo',
  concrete: 'concrete',
  asphalt: 'asphalt',
  grass: 'grass',
  foliage: 'foliage',
  metal: 'metal',
  steel: 'brushedSteel',
  brushedSteel: 'brushedSteel',
  chrome: 'metal',
  brass: 'metal',
  paintMetal: 'paintMetal',
  powderCoat: 'powderCoat',
  plastic: 'plastic',
  fabric: 'fabric',
  ceramic: 'ceramic',
  terracotta: 'terracotta',
  soil: 'soil',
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
          bumpScale: maps.bumpScale,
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
  const w = 512;
  const h = 256;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;

  const grad = g.createLinearGradient(0, 0, 0, h);
  if (mode === 'night') {
    grad.addColorStop(0.0, '#0c2050');
    grad.addColorStop(0.42, '#1b3c79');
    grad.addColorStop(0.54, '#5a2b78');
    grad.addColorStop(1.0, '#101a37');
  } else if (mode === 'interior') {
    // Clean neutral-warm architectural interior reflection dome (no yellow tint on floor/metal)
    grad.addColorStop(0.0, '#f7f5f0');
    grad.addColorStop(0.26, '#e6e0d6');
    grad.addColorStop(0.48, '#c2b39d');
    grad.addColorStop(0.55, '#6e6054');
    grad.addColorStop(1.0, '#3a322d');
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
      { x: w * 0.28, y: h * 0.42, r: 68, col: 'rgba(221, 49, 131, 0.88)' },
      { x: w * 0.44, y: h * 0.44, r: 60, col: 'rgba(252, 226, 124, 0.82)' },
      { x: w * 0.58, y: h * 0.46, r: 64, col: 'rgba(222, 173, 163, 0.84)' },
      { x: w * 0.76, y: h * 0.44, r: 56, col: 'rgba(201, 48, 29, 0.75)' },
    ];
    for (const l of lobes) {
      const rg = g.createRadialGradient(l.x, l.y, 2, l.x, l.y, l.r);
      rg.addColorStop(0, l.col);
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = rg;
      g.fillRect(l.x - l.r, l.y - l.r, l.r * 2, l.r * 2);
    }
  } else if (mode === 'interior') {
    // Crisp neutral skylight bands + gentle architectural softboxes for clean PBR specular response
    g.fillStyle = 'rgba(248, 246, 242, 0.88)';
    g.fillRect(w * 0.14, h * 0.08, w * 0.22, h * 0.11);
    g.fillRect(w * 0.42, h * 0.08, w * 0.22, h * 0.11);
    g.fillRect(w * 0.70, h * 0.08, w * 0.20, h * 0.11);
    for (const sx of [w * 0.18, w * 0.45, w * 0.72, w * 0.88]) {
      const rg = g.createRadialGradient(sx, h * 0.34, 4, sx, h * 0.34, 52);
      rg.addColorStop(0, 'rgba(242, 236, 226, 0.75)');
      rg.addColorStop(0.5, 'rgba(222, 210, 192, 0.34)');
      rg.addColorStop(1, 'rgba(222, 210, 192, 0)');
      g.fillStyle = rg;
      g.fillRect(sx - 52, h * 0.34 - 52, 104, 104);
    }
  } else {
    const sx = mode === 'golden' ? w * 0.72 : w * 0.65;
    const sy = mode === 'golden' ? h * 0.42 : h * 0.25;
    const rg = g.createRadialGradient(sx, sy, 4, sx, sy, 68);
    rg.addColorStop(0, 'rgba(255, 250, 234, 0.95)');
    rg.addColorStop(0.4, 'rgba(255, 232, 188, 0.45)');
    rg.addColorStop(1, 'rgba(255, 232, 188, 0)');
    g.fillStyle = rg;
    g.fillRect(sx - 68, sy - 68, 136, 136);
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

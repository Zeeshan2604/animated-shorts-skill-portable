// RC3 surface maps: every RC material class gets a tileable HEIGHT field (procedural, or read from the kit's own painted texture so
// the relief lines up with its boards / joints / bricks). From the height we derive:
//   normalMap    - tangent-space normals (OpenGL, +v up), strength = relief per texel
//   aoMap        - cavity occlusion (height below its 6-texel neighbourhood -> darker; affects sky/env light only)
//   roughnessMap - per-texel variation around the class roughness (material roughness is divided by the map mean)
//   map          - optional detail diffuse (near-white grime / wear so vertex colours keep their hue; full colour for the lawn)
// Tiles follow the kit UVs (Build 'world' UVs in metres / uvs): lawn 4 m, siding + shingles + brick 1 m, sidewalk 1.4 m, street 3 m,
// painted metal / plastic / paint 1 m (vending machine body 2 mm per texel).
import * as THREE from 'three';

export type MapKind = 'lawn' | 'siding' | 'shingles' | 'concrete' | 'asphalt' | 'brick' | 'paintMetal' | 'plastic' | 'wood' | 'paint';
export type RcMaps = {normalMap: THREE.Texture; roughnessMap: THREE.Texture; aoMap: THREE.Texture; heightMap: THREE.Texture; map?: THREE.Texture;
  normalScale: number; roughMean: number};

const rng = (s: number) => () => ((s = (s * 16807 + 11) % 2147483647) / 2147483647);
const sm = (t: number) => t * t * (3 - 2 * t);
const cl = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const canvas = (n: number) => { const c = document.createElement('canvas'); c.width = c.height = n; return c; };

/** tileable value noise, cx x cy cells over the n x n tile (anisotropic when cx != cy) */
function vnoise(n: number, cx: number, cy: number, seed: number) {
  const r = rng(seed), g = new Float32Array(cx * cy).map(() => r()), o = new Float32Array(n * n);
  for (let y = 0; y < n; y++) { const fy = (y / n) * cy, iy = Math.floor(fy), ty = sm(fy - iy), y0 = iy % cy, y1 = (iy + 1) % cy;
    for (let x = 0; x < n; x++) { const fx = (x / n) * cx, ix = Math.floor(fx), tx = sm(fx - ix), x0 = ix % cx, x1 = (ix + 1) % cx;
      const a = g[y0 * cx + x0] + (g[y0 * cx + x1] - g[y0 * cx + x0]) * tx, b = g[y1 * cx + x0] + (g[y1 * cx + x1] - g[y1 * cx + x0]) * tx;
      o[y * n + x] = a + (b - a) * ty; } }
  return o;
}
/** fractal sum of octaves (0..1) */
function fbm(n: number, c: number, oct: number, seed: number, aniso = 1) {
  const o = new Float32Array(n * n); let amp = 1, tot = 0;
  for (let k = 0; k < oct; k++) { const v = vnoise(n, Math.max(1, Math.round(c * aniso)) << k, c << k, seed + k * 101); for (let i = 0; i < o.length; i++) o[i] += v[i] * amp; tot += amp; amp *= 0.5; }
  for (let i = 0; i < o.length; i++) o[i] /= tot; return o;
}
/** wrap-around box blur (separable, radius r) */
function blur(h: Float32Array, n: number, r: number) {
  const t = new Float32Array(n * n), o = new Float32Array(n * n), w = 2 * r + 1;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let s = 0; for (let k = -r; k <= r; k++) s += h[y * n + ((x + k + n) % n)]; t[y * n + x] = s / w; }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let s = 0; for (let k = -r; k <= r; k++) s += t[((y + k + n) % n) * n + x]; o[y * n + x] = s / w; }
  return o;
}
/** greyscale height of an existing painted canvas (luma 0..1), resampled to n */
function lumaOf(src: CanvasImageSource & {width: number; height: number}, n: number) {
  const c = canvas(n), g = c.getContext('2d')!; g.drawImage(src, 0, 0, n, n); const d = g.getImageData(0, 0, n, n).data, o = new Float32Array(n * n);
  for (let i = 0; i < n * n; i++) o[i] = (0.2126 * d[i * 4] + 0.7152 * d[i * 4 + 1] + 0.0722 * d[i * 4 + 2]) / 255; return o;
}
function dataTex(c: HTMLCanvasElement, srgb = false) {
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; return t;
}
function greyTex(v: Float32Array, n: number) {
  const c = canvas(n), g = c.getContext('2d')!, im = g.createImageData(n, n);
  for (let i = 0; i < n * n; i++) { const b = Math.round(cl(v[i]) * 255); im.data.set([b, b, b, 255], i * 4); } g.putImageData(im, 0, 0); return dataTex(c);
}
function normalTex(h: Float32Array, n: number, s: number) {
  const c = canvas(n), g = c.getContext('2d')!, im = g.createImageData(n, n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const du = (h[y * n + (x + 1) % n] - h[y * n + (x - 1 + n) % n]) * 0.5 * s, dv = -(h[((y + 1) % n) * n + x] - h[((y - 1 + n) % n) * n + x]) * 0.5 * s;   // image y down = -v
    const l = Math.hypot(du, dv, 1), i = (y * n + x) * 4;
    im.data[i] = Math.round((-du / l * 0.5 + 0.5) * 255); im.data[i + 1] = Math.round((-dv / l * 0.5 + 0.5) * 255); im.data[i + 2] = Math.round((1 / l * 0.5 + 0.5) * 255); im.data[i + 3] = 255; }
  g.putImageData(im, 0, 0); return dataTex(c);
}
/** cavity AO: texels below their neighbourhood darken (k = strength) */
function aoOf(h: Float32Array, n: number, k: number, r = 6) { const b = blur(h, n, r), o = new Float32Array(n * n); for (let i = 0; i < o.length; i++) o[i] = cl(1 - k * Math.max(0, b[i] - h[i]), 0.35, 1); return o; }
const mean = (v: Float32Array) => { let s = 0; for (let i = 0; i < v.length; i++) s += v[i]; return s / v.length; };

/** stroke on a tile, repeated across the wrap edges so the tile stays seamless */
function wrapStroke(gs: CanvasRenderingContext2D[], n: number, draw: (g: CanvasRenderingContext2D, ox: number, oy: number, i: number) => void, x: number, y: number, m: number) {
  for (const ox of [0, x < m ? n : x > n - m ? -n : 0]) for (const oy of [0, y < m ? n : y > n - m ? -n : 0]) gs.forEach((g, i) => draw(g, ox, oy, i));
}

// ---------------- per class ----------------
type Built = {h: Float32Array; n: number; s: number; rough: Float32Array; ao?: Float32Array; diffuse?: HTMLCanvasElement};

/** lawn: 4 m tile at 1024 px (3.9 mm per texel): mown stripes, ~34k blade strokes in 5 greens + dry straw, clover, soil specks.
 *  The same strokes are drawn into the height canvas (light blades stand up, dark gaps sit low). */
function buildLawn(): Built {
  const n = 1024, col = canvas(n), hc = canvas(n), g = col.getContext('2d')!, gh = hc.getContext('2d')!, r = rng(4141);
  g.fillStyle = '#86ad4c'; g.fillRect(0, 0, n / 2, n); g.fillStyle = '#79a145'; g.fillRect(n / 2, 0, n / 2, n);
  gh.fillStyle = 'rgb(105,105,105)'; gh.fillRect(0, 0, n, n);
  for (let k = 0; k < 60; k++) { const x = r() * n, y = r() * n, rx = 30 + r() * 80, ry = 15 + r() * 40, a = r() * 3;   // soft patches (thicker / thinner turf)
    const dark = r() < 0.6; wrapStroke([g, gh], n, (q, ox, oy, i) => { q.fillStyle = i ? (dark ? 'rgba(0,0,0,.10)' : 'rgba(255,255,255,.08)') : (dark ? 'rgba(40,72,22,.10)' : 'rgba(190,220,120,.08)');
      q.beginPath(); q.ellipse(x + ox, y + oy, rx, ry, a, 0, 7); q.fill(); }, x, y, 130); }
  // shares: v1 stills (40 % darkest at alpha 0.35-0.75) read as camouflage blotches in close-ups -> darkest 26 %, alpha 0.25-0.55
  const tones: [string, number, number][] = [['40,72,22', 0.2, 0.26], ['62,104,34', 0.35, 0.26], ['110,150,60', 0.6, 0.22], ['168,204,96', 0.85, 0.18], ['206,230,140', 1.0, 0.05], ['178,170,98', 0.7, 0.03]];
  const pick = () => { let u = r(); for (const t of tones) { if ((u -= t[2]) <= 0) return t; } return tones[0]; };
  for (let k = 0; k < 34000; k++) {
    const x = r() * n, y = r() * n, l = 7 + r() * 13, a = (r() - 0.5) * 0.9, bend = (r() - 0.5) * 6, w = 1.1 + r() * 1.3, [rgb, ht] = pick(), al = 0.25 + r() * 0.3;
    const ex = Math.sin(a) * l, ey = -Math.cos(a) * l;
    wrapStroke([g, gh], n, (q, ox, oy, i) => { q.strokeStyle = i ? `rgba(${Math.round(ht * 255)},${Math.round(ht * 255)},${Math.round(ht * 255)},${al})` : `rgba(${rgb},${al})`;
      q.lineWidth = w; q.lineCap = 'round'; q.beginPath(); q.moveTo(x + ox, y + oy); q.quadraticCurveTo(x + ox + ex * 0.5 + bend, y + oy + ey * 0.5, x + ox + ex, y + oy + ey); q.stroke(); }, x, y, 24);
  }
  for (let k = 0; k < 260; k++) { const x = r() * n, y = r() * n, s = 2.2 + r() * 2;   // clover: three round leaves
    wrapStroke([g, gh], n, (q, ox, oy, i) => { q.fillStyle = i ? 'rgba(220,220,220,.8)' : 'rgba(78,128,52,.85)';
      for (let j = 0; j < 3; j++) { const aa = j * 2.094 + x; q.beginPath(); q.arc(x + ox + Math.cos(aa) * s, y + oy + Math.sin(aa) * s, s, 0, 7); q.fill(); } }, x, y, 10); }
  for (let k = 0; k < 500; k++) { const x = r() * n, y = r() * n, s = 0.8 + r() * 1.4;   // soil specks between blades
    wrapStroke([g, gh], n, (q, ox, oy, i) => { q.fillStyle = i ? 'rgba(20,20,20,.7)' : 'rgba(92,74,44,.55)'; q.fillRect(x + ox, y + oy, s, s); }, x, y, 4); }
  const h = lumaOf(hc, n), rough = new Float32Array(n * n), fine = fbm(n, 64, 2, 77);
  for (let i = 0; i < h.length; i++) { h[i] = h[i] * 0.85 + fine[i] * 0.15; rough[i] = 0.82 + 0.18 * (1 - h[i]); }   // blade tips slightly less rough (waxy)
  return {h, n, s: 2.6, rough, ao: aoOf(h, n, 2.2, 5), diffuse: col};
}
/** lap siding: 8 boards per metre (matches paintSiding): each board thickens toward its lower edge, shadow line under the lip, faint grain */
function buildSiding(): Built {
  const n = 512, h = new Float32Array(n * n), rough = new Float32Array(n * n), grain = fbm(n, 6, 3, 31, 0.08), P = n / 8;
  for (let y = 0; y < n; y++) { const t = (y % P) / P; for (let x = 0; x < n; x++) { const i = y * n + x;
    h[i] = (t < 0.05 ? 0.05 : 0.2 + 0.8 * t) + (grain[i] - 0.5) * 0.08; rough[i] = 0.88 + 0.12 * grain[i]; } }
  return {h, n, s: 3.2, rough, ao: aoOf(h, n, 1.6, 8)};
}
/** shingles: 5 staggered rows per metre (matches paintShingles): tab thickens to the butt edge, keyway gaps, mineral granules */
function buildShingles(): Built {
  const n = 512, h = new Float32Array(n * n), rough = new Float32Array(n * n), gran = fbm(n, 96, 2, 53), RH = n / 5, PW = n * 48 / 256;
  for (let y = 0; y < n; y++) { const r = Math.floor(y / RH), ty = (y - r * RH) / RH; for (let x = 0; x < n; x++) {
    const xo = (x - (r % 2 ? PW / 2 : 0) + n) % PW, i = y * n + x, gap = xo < 3 || ty > 0.9;
    h[i] = gap ? 0.05 : 0.3 + 0.6 * ty + (gran[i] - 0.5) * 0.22; rough[i] = 0.85 + 0.15 * gran[i]; } }
  return {h, n, s: 3.0, rough, ao: aoOf(h, n, 1.8, 6)};
}
/** concrete / asphalt from the painted tile (joints + specks) plus aggregate noise and small pits */
function buildFromPaint(src: HTMLCanvasElement, kind: 'concrete' | 'asphalt'): Built {
  const n = 512, l = lumaOf(src, n), m = mean(l), agg = fbm(n, kind === 'asphalt' ? 128 : 48, 3, kind === 'asphalt' ? 61 : 67), r = rng(kind === 'asphalt' ? 3 : 9);
  const h = new Float32Array(n * n), rough = new Float32Array(n * n);
  for (let i = 0; i < h.length; i++) { h[i] = cl(0.5 + (l[i] - m) * (kind === 'asphalt' ? 1.6 : 2.2), 0, 1) * 0.55 + agg[i] * 0.45; rough[i] = 0.86 + 0.14 * agg[i]; }
  for (let k = 0; k < (kind === 'asphalt' ? 900 : 260); k++) { const cx = Math.floor(r() * n), cy = Math.floor(r() * n), rr = 1 + Math.floor(r() * 2);   // pits
    for (let y = -rr; y <= rr; y++) for (let x = -rr; x <= rr; x++) if (x * x + y * y <= rr * rr) h[((cy + y + n) % n) * n + (cx + x + n) % n] *= 0.45; }
  return {h, n, s: kind === 'asphalt' ? 2.2 : 2.6, rough, ao: aoOf(h, n, 1.5, 4)};
}
/** brick: bricks stand proud of recessed mortar (read from drawBrick), rounded edges, clay pores */
function buildBrick(src: HTMLCanvasElement): Built {
  const n = 512, l = lumaOf(src, n), pores = fbm(n, 80, 2, 71), raw = new Float32Array(n * n);
  for (let i = 0; i < raw.length; i++) raw[i] = cl((0.64 - l[i]) / 0.18);
  const b = blur(raw, n, 2), h = new Float32Array(n * n), rough = new Float32Array(n * n);
  for (let i = 0; i < h.length; i++) { h[i] = b[i] * 0.85 + (pores[i] - 0.5) * 0.12 * b[i]; rough[i] = 0.86 + 0.14 * (1 - b[i]); }
  return {h, n, s: 4.0, rough, ao: aoOf(h, n, 1.8, 6)};
}
/** painted sheet metal (vending body): orange peel, a few hairline scratches and shallow dents; grime / wear diffuse near white */
function buildPaintMetal(): Built {
  const n = 512, peel = fbm(n, 90, 2, 83), low = fbm(n, 4, 3, 89), h = new Float32Array(n * n), rough = new Float32Array(n * n), wear = new Float32Array(n * n), r = rng(17);
  for (let i = 0; i < h.length; i++) { h[i] = 0.5 + (peel[i] - 0.5) * 0.35; rough[i] = 0.8 + 0.2 * low[i]; wear[i] = 0.94 + 0.06 * low[i]; }
  for (let k = 0; k < 6; k++) { const cx = r() * n, cy = r() * n, rr = 14 + r() * 26;   // dents
    for (let y = -rr; y <= rr; y++) for (let x = -rr; x <= rr; x++) { const d = (x * x + y * y) / (rr * rr); if (d < 1) h[((Math.floor(cy + y) % n + n) % n) * n + (Math.floor(cx + x) % n + n) % n] -= 0.25 * (1 - d) ** 2; } }
  for (let k = 0; k < 28; k++) { let x = r() * n, y = r() * n; const a = r() * Math.PI, len = 20 + r() * 90;   // scratches: low, rougher, lighter (primer shows)
    for (let s = 0; s < len; s++) { x += Math.cos(a); y += Math.sin(a) * 0.98; const i = ((Math.floor(y) % n + n) % n) * n + (Math.floor(x) % n + n) % n; h[i] -= 0.18; rough[i] = 1; wear[i] = 1; } }
  const c = canvas(n), g = c.getContext('2d')!, im = g.createImageData(n, n);
  for (let i = 0; i < n * n; i++) { const v = Math.round(cl(wear[i]) * 255); im.data.set([v, v, Math.round(v * 0.99), 255], i * 4); } g.putImageData(im, 0, 0);
  return {h, n, s: 1.6, rough, ao: aoOf(h, n, 1.2, 4), diffuse: c};
}
function buildPlastic(): Built {
  const n = 256, f = fbm(n, 64, 2, 97), h = new Float32Array(n * n), rough = new Float32Array(n * n);
  for (let i = 0; i < h.length; i++) { h[i] = 0.5 + (f[i] - 0.5) * 0.25; rough[i] = 0.88 + 0.12 * f[i]; }
  return {h, n, s: 1.0, rough};
}
/** painted door wood: vertical grain + growth rings showing through the paint */
function buildWood(): Built {
  const n = 512, g1 = fbm(n, 3, 3, 103, 12), h = new Float32Array(n * n), rough = new Float32Array(n * n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, ring = 0.5 + 0.5 * Math.sin((x / n) * 2 * Math.PI * 22 + g1[i] * 9);
    h[i] = 0.5 + (ring - 0.5) * 0.18 + (g1[i] - 0.5) * 0.2; rough[i] = 0.85 + 0.15 * ring; }
  return {h, n, s: 2.0, rough, ao: aoOf(h, n, 0.8, 4)};
}
/** generic paint (trim, posts, mailbox, hydrant, tree / shrub blobs): soft brush texture + light grime */
function buildPaint(): Built {
  const n = 512, f = fbm(n, 40, 3, 113), low = fbm(n, 5, 2, 117), h = new Float32Array(n * n), rough = new Float32Array(n * n), w = new Float32Array(n * n);
  for (let i = 0; i < h.length; i++) { h[i] = 0.5 + (f[i] - 0.5) * 0.4; rough[i] = 0.86 + 0.14 * f[i]; w[i] = 0.95 + 0.05 * low[i]; }
  const c = canvas(n), g = c.getContext('2d')!, im = g.createImageData(n, n);
  for (let i = 0; i < n * n; i++) { const v = Math.round(w[i] * 255); im.data.set([v, v, v, 255], i * 4); } g.putImageData(im, 0, 0);
  return {h, n, s: 1.4, rough, ao: aoOf(h, n, 1.0, 4), diffuse: c};
}

const cache = new Map<string, RcMaps>(), bySrc = new WeakMap<HTMLCanvasElement, Map<string, RcMaps>>();
/** maps for a class; `src` = the kit's painted canvas when the relief must follow it (sidewalk / asphalt / brick) */
export function rcMaps(kind: MapKind, src?: HTMLCanvasElement): RcMaps {
  let C = cache; if (src) { C = bySrc.get(src) ?? new Map(); bySrc.set(src, C); }
  const key = kind, hit = C.get(key); if (hit) return hit;
  const b: Built = kind === 'lawn' ? buildLawn() : kind === 'siding' ? buildSiding() : kind === 'shingles' ? buildShingles()
    : kind === 'concrete' || kind === 'asphalt' ? buildFromPaint(src!, kind) : kind === 'brick' ? buildBrick(src!)
    : kind === 'paintMetal' ? buildPaintMetal() : kind === 'plastic' ? buildPlastic() : kind === 'wood' ? buildWood() : buildPaint();
  const out: RcMaps = {normalMap: normalTex(b.h, b.n, b.s * (b.n / 256)), roughnessMap: greyTex(b.rough, b.n), aoMap: greyTex(b.ao ?? new Float32Array(b.n * b.n).fill(1), b.n),
    heightMap: greyTex(b.h, b.n), map: b.diffuse ? dataTex(b.diffuse, true) : undefined, normalScale: 1, roughMean: mean(b.rough)};
  C.set(key, out); return out;
}

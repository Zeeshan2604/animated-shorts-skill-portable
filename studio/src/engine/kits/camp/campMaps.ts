// Camp kit PBR surface maps (RC3): every material gets a tileable height field -> normalMap, roughnessMap, aoMap, + diffuse.
// Enables every prop, ground, mountain rock, bark, tent canvas, crate wood, and forged iron to react dynamically to sunlight & sky env.
import * as THREE from 'three';
import {RC_MAT, type RcKind} from '../../look/rc';

export type CampMapKind =
  | 'campGround'
  | 'forestFloor'
  | 'tentCanvas'
  | 'crateWood'
  | 'forgedIron'
  | 'castIron'
  | 'stone'
  | 'bark'
  | 'mountainRock'
  | 'foliage'
  | 'pineNeedle'
  | 'parchment'
  | 'leather'
  | 'water';

export type CampMaps = {
  normalMap: THREE.Texture;
  roughnessMap: THREE.Texture;
  aoMap: THREE.Texture;
  map?: THREE.Texture;
  roughMean: number;
};

const rng = (s: number) => () => ((s = (s * 16807 + 11) % 2147483647) / 2147483647);
const sm = (t: number) => t * t * (3 - 2 * t);
const cl = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const canvas = (n: number) => {
  const c = document.createElement('canvas');
  c.width = c.height = n;
  return c;
};

function vnoise(n: number, cx: number, cy: number, seed: number) {
  const r = rng(seed),
    g = new Float32Array(cx * cy).map(() => r()),
    o = new Float32Array(n * n);
  for (let y = 0; y < n; y++) {
    const fy = (y / n) * cy,
      iy = Math.floor(fy),
      ty = sm(fy - iy),
      y0 = iy % cy,
      y1 = (iy + 1) % cy;
    for (let x = 0; x < n; x++) {
      const fx = (x / n) * cx,
        ix = Math.floor(fx),
        tx = sm(fx - ix),
        x0 = ix % cx,
        x1 = (ix + 1) % cx;
      const a = g[y0 * cx + x0] + (g[y0 * cx + x1] - g[y0 * cx + x0]) * tx;
      const b = g[y1 * cx + x0] + (g[y1 * cx + x1] - g[y1 * cx + x0]) * tx;
      o[y * n + x] = a + (b - a) * ty;
    }
  }
  return o;
}

function fbm(n: number, c: number, oct: number, seed: number, aniso = 1) {
  const o = new Float32Array(n * n);
  let amp = 1,
    tot = 0;
  for (let k = 0; k < oct; k++) {
    const v = vnoise(n, Math.max(1, Math.round(c * aniso)) << k, c << k, seed + k * 101);
    for (let i = 0; i < o.length; i++) o[i] += v[i] * amp;
    tot += amp;
    amp *= 0.5;
  }
  for (let i = 0; i < o.length; i++) o[i] /= tot;
  return o;
}

function blur(h: Float32Array, n: number, r: number) {
  const t = new Float32Array(n * n),
    o = new Float32Array(n * n),
    w = 2 * r + 1;
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      let s = 0;
      for (let k = -r; k <= r; k++) s += h[y * n + ((x + k + n) % n)];
      t[y * n + x] = s / w;
    }
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      let s = 0;
      for (let k = -r; k <= r; k++) s += t[((y + k + n) % n) * n + x];
      o[y * n + x] = s / w;
    }
  return o;
}

function dataTex(c: HTMLCanvasElement, srgb = false) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  return t;
}

function greyTex(v: Float32Array, n: number) {
  const c = canvas(n),
    g = c.getContext('2d')!,
    im = g.createImageData(n, n);
  for (let i = 0; i < n * n; i++) {
    const b = Math.round(cl(v[i]) * 255);
    im.data.set([b, b, b, 255], i * 4);
  }
  g.putImageData(im, 0, 0);
  return dataTex(c);
}

function normalTex(h: Float32Array, n: number, s: number) {
  const c = canvas(n),
    g = c.getContext('2d')!,
    im = g.createImageData(n, n);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const du = (h[y * n + ((x + 1) % n)] - h[y * n + ((x - 1 + n) % n)]) * 0.5 * s;
      const dv = -(h[((y + 1) % n) * n + x] - h[((y - 1 + n) % n) * n + x]) * 0.5 * s;
      const l = Math.hypot(du, dv, 1),
        i = (y * n + x) * 4;
      im.data[i] = Math.round(((-du / l) * 0.5 + 0.5) * 255);
      im.data[i + 1] = Math.round(((-dv / l) * 0.5 + 0.5) * 255);
      im.data[i + 2] = Math.round(((1 / l) * 0.5 + 0.5) * 255);
      im.data[i + 3] = 255;
    }
  g.putImageData(im, 0, 0);
  return dataTex(c);
}

function aoOf(h: Float32Array, n: number, k: number, r = 6) {
  const b = blur(h, n, r),
    o = new Float32Array(n * n);
  for (let i = 0; i < o.length; i++) o[i] = cl(1 - k * Math.max(0, b[i] - h[i]), 0.35, 1);
  return o;
}

const mean = (v: Float32Array) => {
  let s = 0;
  for (let i = 0; i < v.length; i++) s += v[i];
  return s / v.length;
};

type Built = {h: Float32Array; n: number; s: number; rough: Float32Array; ao?: Float32Array; diffuse?: HTMLCanvasElement};

function wrapPaint(
  gs: CanvasRenderingContext2D[],
  n: number,
  draw: (g: CanvasRenderingContext2D, ox: number, oy: number, idx: number) => void,
  x: number,
  y: number,
  m: number,
) {
  for (const ox of [0, x < m ? n : x > n - m ? -n : 0])
    for (const oy of [0, y < m ? n : y > n - m ? -n : 0]) gs.forEach((g, idx) => draw(g, ox, oy, idx));
}

function lumaOf(src: HTMLCanvasElement, n: number) {
  const d = src.getContext('2d')!.getImageData(0, 0, n, n).data,
    o = new Float32Array(n * n);
  for (let i = 0; i < n * n; i++) o[i] = (0.2126 * d[i * 4] + 0.7152 * d[i * 4 + 1] + 0.0722 * d[i * 4 + 2]) / 255;
  return o;
}

/** Packed camp earth: trampled loam, warm sandy patches, embedded pebbles, hoof/boot ruts, clover specks */
function buildCampGround(): Built {
  const n = 512,
    col = canvas(n),
    hc = canvas(n),
    g = col.getContext('2d')!,
    gh = hc.getContext('2d')!,
    r = rng(1810);
  const base = fbm(n, 6, 4, 19),
    fine = fbm(n, 48, 3, 29);
  const im = g.createImageData(n, n),
    him = gh.createImageData(n, n);
  for (let i = 0; i < n * n; i++) {
    const t = base[i] * 0.65 + fine[i] * 0.35;
    const R = Math.round(118 + t * 52);
    const G = Math.round(98 + t * 44);
    const B = Math.round(68 + t * 28);
    im.data.set([R, G, B, 255], i * 4);
    const hv = Math.round((0.35 + t * 0.35) * 255);
    him.data.set([hv, hv, hv, 255], i * 4);
  }
  g.putImageData(im, 0, 0);
  gh.putImageData(him, 0, 0);

  // Subtle wagon/boot tracks
  for (let k = 0; k < 4; k++) {
    const y0 = 60 + k * 115;
    g.strokeStyle = 'rgba(72,56,36,0.16)';
    gh.strokeStyle = 'rgba(20,20,20,0.22)';
    g.lineWidth = gh.lineWidth = 14 + r() * 8;
    g.beginPath();
    gh.beginPath();
    g.moveTo(0, y0);
    gh.moveTo(0, y0);
    for (let x = 0; x <= n; x += 32) {
      const yy = y0 + Math.sin((x / n) * Math.PI * 2 + k) * 9;
      g.lineTo(x, yy);
      gh.lineTo(x, yy);
    }
    g.stroke();
    gh.stroke();
  }

  // Subtle organic moss & turf dapple (irregular mottled patches, not crisp ovals)
  for (let k = 0; k < 95; k++) {
    const x = r() * n,
      y = r() * n,
      rx = 6 + r() * 14,
      ry = 5 + r() * 11,
      a = r() * 3.14;
    wrapPaint(
      [g, gh],
      n,
      (q, ox, oy, idx) => {
        q.fillStyle = idx
          ? 'rgba(180,180,180,0.16)'
          : `rgba(${76 + Math.round(r() * 26)},${108 + Math.round(r() * 32)},48,0.18)`;
        q.beginPath();
        q.ellipse(x + ox, y + oy, rx, ry, a, 0, 7);
        q.fill();
      },
      x,
      y,
      20,
    );
  }

  // Natural gravel & angular pebbles (no thick cartoon outline ring on ground stones)
  for (let k = 0; k < 550; k++) {
    const x = r() * n,
      y = r() * n,
      pr = 1.0 + r() * 2.6,
      tone = 112 + Math.round(r() * 58);
    wrapPaint(
      [g, gh],
      n,
      (q, ox, oy, idx) => {
        q.fillStyle = idx ? 'rgba(235,235,235,0.65)' : `rgba(${tone},${tone - 9},${tone - 18},0.72)`;
        q.beginPath();
        q.ellipse(x + ox, y + oy, pr, pr * (0.6 + (k % 3) * 0.15), x, 0, 7);
        q.fill();
      },
      x,
      y,
      6,
    );
  }

  const h = lumaOf(hc, n),
    rough = new Float32Array(n * n);
  for (let i = 0; i < n * n; i++) rough[i] = 0.84 + 0.16 * (1 - h[i]);
  return {h, n, s: 3.4, rough, ao: aoOf(h, n, 2.0, 5), diffuse: col};
}

/** Meadow & forest floor: lush moss, fallen pine needles, dark rich soil */
function buildForestFloor(): Built {
  const n = 512,
    col = canvas(n),
    hc = canvas(n),
    g = col.getContext('2d')!,
    gh = hc.getContext('2d')!,
    r = rng(337);
  const f = fbm(n, 8, 4, 41),
    fine = fbm(n, 48, 2, 51);
  const im = g.createImageData(n, n),
    him = gh.createImageData(n, n);
  for (let i = 0; i < n * n; i++) {
    const t = f[i] * 0.7 + fine[i] * 0.3;
    im.data.set([Math.round(74 + t * 52), Math.round(108 + t * 62), Math.round(44 + t * 28), 255], i * 4);
    const hv = Math.round((0.3 + t * 0.45) * 255);
    him.data.set([hv, hv, hv, 255], i * 4);
  }
  g.putImageData(im, 0, 0);
  gh.putImageData(him, 0, 0);

  // Pine needle & grass litter
  for (let k = 0; k < 4500; k++) {
    const x = r() * n,
      y = r() * n,
      a = r() * 6.28,
      l = 4 + r() * 8;
    const dry = r() < 0.28;
    wrapPaint(
      [g, gh],
      n,
      (q, ox, oy, idx) => {
        q.strokeStyle = idx
          ? 'rgba(220,220,220,0.4)'
          : dry
            ? 'rgba(138,108,64,0.45)'
            : 'rgba(54,96,34,0.42)';
        q.lineWidth = 1.4;
        q.beginPath();
        q.moveTo(x + ox, y + oy);
        q.lineTo(x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l);
        q.stroke();
      },
      x,
      y,
      12,
    );
  }

  const h = lumaOf(hc, n),
    rough = new Float32Array(n * n);
  for (let i = 0; i < n * n; i++) rough[i] = 0.86 + 0.14 * (1 - h[i]);
  return {h, n, s: 2.8, rough, ao: aoOf(h, n, 1.8, 5), diffuse: col};
}

/** 1810 military tent canvas: heavy woven hemp twill + stitched seams + subtle dirt hem */
function buildTentCanvas(): Built {
  const n = 512,
    h = new Float32Array(n * n),
    rough = new Float32Array(n * n),
    wear = fbm(n, 6, 3, 73);
  const col = canvas(n),
    im = col.getContext('2d')!.createImageData(n, n);
  for (let y = 0; y < n; y++) {
    const seamY = y % 128 < 4 || y % 128 > 125;
    for (let x = 0; x < n; x++) {
      const i = y * n + x;
      const wx = Math.sin((x / n) * Math.PI * 2 * 64),
        wy = Math.sin((y / n) * Math.PI * 2 * 64);
      const weave = 0.5 + 0.2 * wx + 0.2 * wy;
      const seamX = x % 256 < 3;
      const seam = seamY || seamX ? 0.25 : 0;
      h[i] = cl(weave * 0.7 + wear[i] * 0.25 + seam);
      rough[i] = 0.88 + 0.12 * (1 - h[i]);
      const shade = 0.91 + 0.09 * wear[i] - (seamY || seamX ? 0.08 : 0);
      im.data.set([Math.round(244 * shade), Math.round(234 * shade), Math.round(210 * shade), 255], i * 4);
    }
  }
  col.getContext('2d')!.putImageData(im, 0, 0);
  return {h, n, s: 2.2, rough, ao: aoOf(h, n, 1.4, 4), diffuse: col};
}

/** Rough-sawn timber & crate planks: deep grain + plank bevel seams + nail dimples */
function buildCrateWood(): Built {
  const n = 512,
    grain = fbm(n, 4, 4, 103, 10),
    h = new Float32Array(n * n),
    rough = new Float32Array(n * n),
    col = canvas(n),
    g = col.getContext('2d')!;
  const im = g.createImageData(n, n);
  const P = n / 4;
  for (let y = 0; y < n; y++) {
    const py = y % P,
      plank = Math.floor(y / P),
      gap = py < 3 || py > P - 3;
    for (let x = 0; x < n; x++) {
      const i = y * n + x,
        ring = 0.5 + 0.5 * Math.sin((y / n) * Math.PI * 2 * 14 + grain[i] * 10 + plank * 1.7);
      const ht = gap ? 0.08 : 0.45 + 0.28 * ring + 0.22 * (grain[i] - 0.5);
      h[i] = cl(ht);
      rough[i] = gap ? 0.98 : 0.8 + 0.2 * (1 - ring);
      const tone = gap ? 0.55 : 0.88 + 0.14 * (ht - 0.5) + (plank % 2 ? 0.03 : -0.02);
      im.data.set([Math.round(240 * tone), Math.round(226 * tone), Math.round(205 * tone), 255], i * 4);
    }
  }
  g.putImageData(im, 0, 0);
  // Subtle nail heads along plank ends
  for (let p = 0; p < 4; p++) {
    for (const nx of [20, n - 20]) {
      const ny = p * P + P * 0.5;
      for (let dy = -4; dy <= 4; dy++)
        for (let dx = -4; dx <= 4; dx++)
          if (dx * dx + dy * dy <= 16) {
            const idx = ((Math.round(ny) + dy + n) % n) * n + ((nx + dx + n) % n);
            h[idx] = 0.92;
            rough[idx] = 0.5;
          }
    }
  }
  return {h, n, s: 3.6, rough, ao: aoOf(h, n, 1.9, 6), diffuse: col};
}

/** Hammered 1810 forged iron (cans, blades, chisel): hammered dimples + lathe turn lines + hairline wear */
function buildForgedIron(): Built {
  const n = 512,
    fine = fbm(n, 48, 3, 211),
    low = fbm(n, 6, 3, 223),
    h = new Float32Array(n * n),
    rough = new Float32Array(n * n),
    r = rng(409);
  for (let y = 0; y < n; y++) {
    const lathe = 0.08 * Math.sin((y / n) * Math.PI * 2 * 44);
    for (let x = 0; x < n; x++) {
      const i = y * n + x;
      h[i] = 0.55 + (fine[i] - 0.5) * 0.22 + (low[i] - 0.5) * 0.15 + lathe;
      rough[i] = 0.72 + 0.28 * low[i];
    }
  }
  // Hammered facets
  for (let k = 0; k < 140; k++) {
    const cx = r() * n,
      cy = r() * n,
      rr = 8 + r() * 14;
    for (let dy = -rr; dy <= rr; dy++)
      for (let dx = -rr; dx <= rr; dx++) {
        const d = (dx * dx + dy * dy) / (rr * rr);
        if (d < 1) {
          const idx = ((Math.floor(cy + dy) % n + n) % n) * n + ((Math.floor(cx + dx) % n + n) % n);
          h[idx] -= 0.14 * (1 - d);
        }
      }
  }
  // Scratches
  for (let k = 0; k < 42; k++) {
    let x = r() * n,
      y = r() * n;
    const a = r() * Math.PI,
      len = 25 + r() * 90;
    for (let s = 0; s < len; s++) {
      x += Math.cos(a);
      y += Math.sin(a);
      const idx = ((Math.floor(y) % n + n) % n) * n + ((Math.floor(x) % n + n) % n);
      h[idx] -= 0.15;
      rough[idx] = 0.45;
    }
  }
  return {h, n, s: 2.6, rough, ao: aoOf(h, n, 1.5, 4)};
}

/** Pebbled cast iron (frying pan, cauldron, cannonballs) */
function buildCastIron(): Built {
  const n = 256,
    peb = fbm(n, 72, 3, 307),
    low = fbm(n, 8, 2, 311),
    h = new Float32Array(n * n),
    rough = new Float32Array(n * n);
  for (let i = 0; i < n * n; i++) {
    h[i] = 0.45 + (peb[i] - 0.5) * 0.55 + (low[i] - 0.5) * 0.2;
    rough[i] = 0.8 + 0.2 * (1 - peb[i]);
  }
  return {h, n, s: 3.0, rough, ao: aoOf(h, n, 1.6, 4)};
}

/** Field stone / hearth cobbles: irregular stone blocks with recessed dark crevices */
function buildStone(): Built {
  const n = 512,
    f = fbm(n, 16, 4, 401),
    cracks = fbm(n, 6, 3, 419),
    h = new Float32Array(n * n),
    rough = new Float32Array(n * n),
    col = canvas(n),
    im = col.getContext('2d')!.createImageData(n, n);
  for (let i = 0; i < n * n; i++) {
    const cr = Math.abs(cracks[i] - 0.5) * 2;
    const seam = cr < 0.08 ? cr / 0.08 : 1;
    h[i] = cl((0.35 + f[i] * 0.55) * seam);
    rough[i] = 0.86 + 0.14 * (1 - seam);
    const v = Math.round(170 + 75 * h[i]);
    im.data.set([v, Math.round(v * 0.98), Math.round(v * 0.95), 255], i * 4);
  }
  col.getContext('2d')!.putImageData(im, 0, 0);
  return {h, n, s: 4.2, rough, ao: aoOf(h, n, 2.2, 6), diffuse: col};
}

/** Furrowed tree bark: deep vertical grooves + lichen patches */
function buildBark(): Built {
  const n = 512,
    g1 = fbm(n, 12, 4, 503, 0.25),
    fine = fbm(n, 48, 2, 509),
    h = new Float32Array(n * n),
    rough = new Float32Array(n * n),
    col = canvas(n),
    im = col.getContext('2d')!.createImageData(n, n);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = y * n + x;
      const ridge = 0.5 + 0.5 * Math.sin((x / n) * Math.PI * 2 * 14 + g1[i] * 8);
      h[i] = cl(ridge * 0.65 + fine[i] * 0.35);
      rough[i] = 0.88 + 0.12 * (1 - ridge);
      const t = 0.72 + 0.32 * h[i];
      im.data.set([Math.round(125 * t), Math.round(92 * t), Math.round(64 * t), 255], i * 4);
    }
  col.getContext('2d')!.putImageData(im, 0, 0);
  return {h, n, s: 4.4, rough, ao: aoOf(h, n, 2.1, 6), diffuse: col};
}

/** Alpine mountain rock: stratified granite cliffs, scree gullies, moss crevices & quartz veins (high-detail diffuse + normal) */
function buildMountainRock(): Built {
  const n = 512,
    f1 = fbm(n, 8, 4, 607),
    f2 = fbm(n, 32, 3, 619),
    strata = fbm(n, 16, 4, 613, 0.32),
    h = new Float32Array(n * n),
    rough = new Float32Array(n * n),
    col = canvas(n),
    im = col.getContext('2d')!.createImageData(n, n);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = y * n + x;
      const crag = 1 - Math.abs(f1[i] * 2 - 1);
      const band = 0.5 + 0.5 * Math.sin((y / n) * Math.PI * 2 * 11 + f1[i] * 7 + strata[i] * 3);
      const gully = Math.abs(f2[i] - 0.5) * 2;
      h[i] = cl(crag * 0.45 + strata[i] * 0.25 + band * 0.18 + gully * 0.12);
      rough[i] = 0.8 + 0.2 * (1 - band);
      // Near-white rock variation (multiplies with vertexColors: sunlit ridge quartz, dark fissure cracks, mossy specks)
      const rockTone = 0.72 + 0.34 * h[i] - (gully < 0.12 ? 0.18 : 0);
      const moss = f1[i] > 0.64 && f2[i] > 0.55 ? 0.1 : 0;
      im.data.set(
        [
          Math.round(cl(rockTone - moss * 0.5) * 255),
          Math.round(cl(rockTone + moss * 0.25) * 255),
          Math.round(cl(rockTone * 0.98 - moss * 0.6) * 255),
          255,
        ],
        i * 4,
      );
    }
  col.getContext('2d')!.putImageData(im, 0, 0);
  return {h, n, s: 5.5, rough, ao: aoOf(h, n, 2.4, 6), diffuse: col};
}

/** Painted oak/bush leaf cluster texture (near-white/cream-green leaf dapple so vertexColors keep tree hue + strong normal relief) */
function buildFoliage(): Built {
  const n = 512,
    col = canvas(n),
    hc = canvas(n),
    g = col.getContext('2d')!,
    gh = hc.getContext('2d')!,
    r = rng(733);
  g.fillStyle = '#a4b292';
  g.fillRect(0, 0, n, n);
  gh.fillStyle = 'rgb(60,60,60)';
  gh.fillRect(0, 0, n, n);

  // Overlapping leaf sprigs & individual almond-shaped leaves
  for (let k = 0; k < 2200; k++) {
    const x = r() * n,
      y = r() * n,
      a = r() * 6.283,
      lw = 7 + r() * 9,
      lh = lw * (0.48 + r() * 0.2);
    const ht = 0.35 + 0.65 * (k / 2200);
    const shade = 0.62 + 0.44 * ht + (r() - 0.5) * 0.12;
    const R = Math.round(cl(shade * 0.94) * 255),
      G = Math.round(cl(shade * 1.04) * 255),
      B = Math.round(cl(shade * 0.88) * 255);
    const hb = Math.round(cl(ht) * 255);
    wrapPaint(
      [g, gh],
      n,
      (q, ox, oy, idx) => {
        q.save();
        q.translate(x + ox, y + oy);
        q.rotate(a);
        q.beginPath();
        q.moveTo(-lw, 0);
        q.quadraticCurveTo(0, -lh, lw, 0);
        q.quadraticCurveTo(0, lh, -lw, 0);
        q.closePath();
        q.fillStyle = idx ? `rgb(${hb},${hb},${hb})` : `rgb(${R},${G},${B})`;
        q.fill();
        if (!idx && r() < 0.55) {
          q.strokeStyle = 'rgba(28,36,24,0.28)';
          q.lineWidth = 1.1;
          q.stroke();
        }
        q.restore();
      },
      x,
      y,
      20,
    );
  }
  const h = lumaOf(hc, n),
    rough = new Float32Array(n * n);
  for (let i = 0; i < n * n; i++) rough[i] = 0.84 + 0.16 * (1 - h[i]);
  return {h, n, s: 4.0, rough, ao: aoOf(h, n, 2.2, 5), diffuse: col};
}

/** Painted evergreen pine needle sprays (directional needle clusters + twig shadows + normal map) */
function buildPineNeedle(): Built {
  const n = 512,
    col = canvas(n),
    hc = canvas(n),
    g = col.getContext('2d')!,
    gh = hc.getContext('2d')!,
    r = rng(829);
  g.fillStyle = '#8fa48d';
  g.fillRect(0, 0, n, n);
  gh.fillStyle = 'rgb(65,65,65)';
  gh.fillRect(0, 0, n, n);

  for (let k = 0; k < 3400; k++) {
    const x = r() * n,
      y = r() * n,
      a = Math.PI * 0.5 + (r() - 0.5) * 1.1,
      len = 9 + r() * 13;
    const ht = 0.3 + 0.7 * (k / 3400);
    const shade = 0.65 + 0.4 * ht + (r() - 0.5) * 0.12;
    const R = Math.round(cl(shade * 0.88) * 255),
      G = Math.round(cl(shade * 1.04) * 255),
      B = Math.round(cl(shade * 0.92) * 255);
    const hb = Math.round(cl(ht) * 255);
    wrapPaint(
      [g, gh],
      n,
      (q, ox, oy, idx) => {
        q.strokeStyle = idx ? `rgb(${hb},${hb},${hb})` : `rgb(${R},${G},${B})`;
        q.lineWidth = 2.0 + r() * 1.2;
        q.lineCap = 'round';
        q.beginPath();
        q.moveTo(x + ox, y + oy);
        q.lineTo(x + ox + Math.cos(a) * len, y + oy + Math.sin(a) * len);
        q.stroke();
      },
      x,
      y,
      24,
    );
  }
  const h = lumaOf(hc, n),
    rough = new Float32Array(n * n);
  for (let i = 0; i < n * n; i++) rough[i] = 0.86 + 0.14 * (1 - h[i]);
  return {h, n, s: 3.8, rough, ao: aoOf(h, n, 2.0, 5), diffuse: col};
}

function buildParchment(): Built {
  const n = 256,
    f = fbm(n, 24, 3, 701),
    h = new Float32Array(n * n),
    rough = new Float32Array(n * n);
  for (let i = 0; i < n * n; i++) {
    h[i] = 0.5 + (f[i] - 0.5) * 0.45;
    rough[i] = 0.9 + 0.1 * f[i];
  }
  return {h, n, s: 1.5, rough, ao: aoOf(h, n, 0.8, 3)};
}

function buildLeather(): Built {
  const n = 256,
    f = fbm(n, 36, 3, 809),
    h = new Float32Array(n * n),
    rough = new Float32Array(n * n);
  for (let i = 0; i < n * n; i++) {
    h[i] = 0.5 + (f[i] - 0.5) * 0.5;
    rough[i] = 0.78 + 0.22 * (1 - f[i]);
  }
  return {h, n, s: 2.0, rough, ao: aoOf(h, n, 1.1, 3)};
}

function buildWater(): Built {
  const n = 256,
    w1 = fbm(n, 10, 3, 907, 1.8),
    h = new Float32Array(n * n),
    rough = new Float32Array(n * n);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = y * n + x;
      const rip = 0.5 + 0.35 * Math.sin((x / n) * Math.PI * 2 * 6 + w1[i] * 4) * Math.cos((y / n) * Math.PI * 2 * 4);
      h[i] = cl(rip * 0.7 + w1[i] * 0.3);
      rough[i] = 0.06 + 0.04 * (1 - h[i]);
    }
  return {h, n, s: 1.4, rough};
}

const CACHE = new Map<string, CampMaps>();

export function campMaps(kind: CampMapKind, repeat: [number, number] = [1, 1]): CampMaps {
  const key = `${kind}:${repeat[0]}:${repeat[1]}`;
  const hit = CACHE.get(key);
  if (hit) return hit;

  const b: Built =
    kind === 'campGround'
      ? buildCampGround()
      : kind === 'forestFloor'
        ? buildForestFloor()
        : kind === 'tentCanvas'
          ? buildTentCanvas()
          : kind === 'crateWood'
            ? buildCrateWood()
            : kind === 'forgedIron'
              ? buildForgedIron()
              : kind === 'castIron'
                ? buildCastIron()
                : kind === 'stone'
                  ? buildStone()
                  : kind === 'bark'
                    ? buildBark()
                    : kind === 'mountainRock'
                      ? buildMountainRock()
                      : kind === 'foliage'
                        ? buildFoliage()
                        : kind === 'pineNeedle'
                          ? buildPineNeedle()
                          : kind === 'parchment'
                        ? buildParchment()
                        : kind === 'leather'
                          ? buildLeather()
                          : buildWater();

  const applyRep = <T extends THREE.Texture | undefined>(t: T): T => {
    if (t && (repeat[0] !== 1 || repeat[1] !== 1)) {
      t.repeat.set(repeat[0], repeat[1]);
    }
    return t;
  };

  const out: CampMaps = {
    normalMap: applyRep(normalTex(b.h, b.n, b.s * (b.n / 256))),
    roughnessMap: applyRep(greyTex(b.rough, b.n)),
    aoMap: applyRep(greyTex(b.ao ?? new Float32Array(b.n * b.n).fill(1), b.n)),
    map: applyRep(b.diffuse ? dataTex(b.diffuse, true) : undefined),
    roughMean: mean(b.rough),
  };
  CACHE.set(key, out);
  return out;
}

export function campMat(
  kind: RcKind,
  o: THREE.MeshPhysicalMaterialParameters = {},
  map?: {k: CampMapKind; normal?: number; ao?: number; diffuse?: boolean; repeat?: [number, number]},
) {
  const k = RC_MAT[kind];
  const m = new THREE.MeshPhysicalMaterial({
    ...o,
    roughness: o.roughness ?? k.r,
    metalness: o.metalness ?? k.m,
    clearcoat: o.clearcoat ?? k.cc ?? 0,
    clearcoatRoughness: o.clearcoatRoughness ?? k.ccr ?? 0,
    envMapIntensity: o.envMapIntensity ?? k.env ?? 0.5,
  });
  if (map) {
    const M = campMaps(map.k, map.repeat);
    const ns = map.normal ?? 1;
    m.normalMap = M.normalMap;
    m.normalScale.set(ns, ns);
    m.roughnessMap = M.roughnessMap;
    m.roughness = Math.min(1, (o.roughness ?? k.r) / M.roughMean);
    m.aoMap = M.aoMap;
    m.aoMapIntensity = map.ao ?? 0.85;
    if (M.map && (map.diffuse || !o.map)) m.map = M.map;
  }
  return m;
}


// ENGINE world/paint: hand-painted, seamless surface textures with the ink baked in (the reference look: every surface is drawn,
// never a flat fill). Measured gap this closes (scripts/world_stats.py, 6 reference shorts vs ours): flat area 48 % vs 64 %,
// painted texture 8.3 vs 5.3, ink pixels 2.0 % vs 0.7 %.
// Rules every painter follows:
//   1. each element (plank, brick, tile, stone) gets its own value/hue jitter, never one colour for the whole surface
//   2. a warm brown-black ink outline (INK) drawn with a slight wobble, ~4 px at 512 px per tile
//   3. light lip on the top edge, shade lip on the bottom edge of every element (reads as relief without normal maps)
//   4. small story-free wear: grain, cracks, chips, specks, at low alpha
// paint(kind, opts) -> {tex, tile} where tile = metres covered by one repeat (world UVs in world/geo.ts divide by it).
import * as THREE from 'three';

export const INK = '#2b1d24';
export type PaintKind = 'planks' | 'bricks' | 'stones' | 'tiles' | 'carpet' | 'plaster' | 'wallpaper' | 'metal' | 'shingles' | 'cobbles' | 'grass' | 'concrete' | 'fabric' | 'paint' | 'wainscot' | 'corrugated';
export type PaintOpts = {
  color?: string; color2?: string; color3?: string;
  n?: number;            // elements per tile (planks, rows, checks)
  tile?: number;         // metres per repeat (overrides the kind default)
  ink?: number;          // ink line width multiplier (1 = ~4 px at 512 px)
  wear?: number;         // 0..2 grime / grain amount
  seed?: number;
  vertical?: boolean;    // planks / stripes run vertically
  motif?: 'diamond' | 'dots' | 'stripes' | 'floral' | 'check' | 'plain';
};
export type Painted = {tex: THREE.CanvasTexture; tile: [number, number]};

const DEF_TILE: Record<PaintKind, [number, number]> = {
  planks: [1.2, 1.2], bricks: [1, 1], stones: [2, 2], tiles: [1, 1], carpet: [1.2, 1.2], plaster: [2.4, 2.4], wallpaper: [1, 1], metal: [1, 1],
  shingles: [1, 1], cobbles: [1.6, 1.6], grass: [2, 2], concrete: [2, 2], fabric: [0.5, 0.5], paint: [1, 1], wainscot: [1.2, 1.2], corrugated: [1, 1],
};
const DEF_COL: Record<PaintKind, string> = {
  planks: '#b07a46', bricks: '#b4553a', stones: '#a9a6b4', tiles: '#e9dfc8', carpet: '#8e2328', plaster: '#e7d8bd', wallpaper: '#d9c69a', metal: '#7d8a96',
  shingles: '#5d4f63', cobbles: '#8f8a92', grass: '#6aa34a', concrete: '#a39e98', fabric: '#3f5f8f', paint: '#c8b8a0', wainscot: '#7a4a2c', corrugated: '#8c96a0',
};

// ---------------------------------------------------------------- helpers
export const rng = (s: number) => () => ((s = (s * 16807 + 11) % 2147483647) / 2147483647);
const cv = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const _c = new THREE.Color(), _h = {h: 0, s: 0, l: 0};
/** jitter a hex colour: dl lightness, ds saturation, dh hue (fractions), returns css */
export const jit = (hex: string, rnd: () => number, dl = 0.07, ds = 0.05, dh = 0.012) => {
  _c.set(hex).getHSL(_h);
  _c.setHSL((_h.h + (rnd() - 0.5) * 2 * dh + 1) % 1, Math.min(1, Math.max(0, _h.s + (rnd() - 0.5) * 2 * ds)), Math.min(0.97, Math.max(0.03, _h.l + (rnd() - 0.5) * 2 * dl)));
  return '#' + _c.getHexString();
};
export const shade = (hex: string, k: number) => { _c.set(hex).getHSL(_h); _c.setHSL(_h.h, _h.s, Math.min(0.97, Math.max(0.02, _h.l * k))); return '#' + _c.getHexString(); };
const rgba = (hex: string, a: number) => { _c.set(hex); return `rgba(${Math.round(_c.r * 255)},${Math.round(_c.g * 255)},${Math.round(_c.b * 255)},${a})`; };

type G = CanvasRenderingContext2D;
/** draw fn at the 9 wrap offsets so anything crossing an edge reappears on the other side (seamless tile).
 *  q = a random stream restarted for every copy, so all 9 copies draw identical details (no seam). */
const wrap = (S: [number, number], fn: (ox: number, oy: number, q: () => number) => void, seed = 1) => { for (const ox of [-S[0], 0, S[0]]) for (const oy of [-S[1], 0, S[1]]) fn(ox, oy, rng(seed)); };
const sd = (rnd: () => number) => 1 + Math.floor(rnd() * 1e8);
/** hand-drawn line: midpoint jitter, round caps */
const wline = (g: G, x1: number, y1: number, x2: number, y2: number, w: number, rnd: () => number, amp = 1.2, col = INK, a = 0.85) => {
  const n = Math.max(2, Math.round(Math.hypot(x2 - x1, y2 - y1) / 24));
  g.strokeStyle = rgba(col, a); g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(x1, y1);
  for (let i = 1; i <= n; i++) { const t = i / n, j = i < n ? (rnd() - 0.5) * 2 * amp : 0; g.lineTo(x1 + (x2 - x1) * t + j * 0.6, y1 + (y2 - y1) * t + j); }
  g.stroke();
};
const rrect = (g: G, x: number, y: number, w: number, h: number, r: number) => { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
/** wobbly closed outline of a rounded rect (ink) */
const wrect = (g: G, x: number, y: number, w: number, h: number, r: number, lw: number, rnd: () => number, a = 0.85) => {
  const j = () => (rnd() - 0.5) * 1.6; g.strokeStyle = rgba(INK, a); g.lineWidth = lw; g.lineJoin = 'round';
  r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r + j(), y + j()); g.lineTo(x + w - r + j(), y + j()); g.quadraticCurveTo(x + w, y, x + w + j(), y + r);
  g.lineTo(x + w + j(), y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h + j()); g.lineTo(x + r + j(), y + h + j()); g.quadraticCurveTo(x, y + h, x + j(), y + h - r);
  g.lineTo(x + j(), y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath(); g.stroke();
};
/** filled element with relief: base, top light lip, bottom shade lip, soft inner gradient */
const element = (g: G, x: number, y: number, w: number, h: number, r: number, col: string, lip = 1) => {
  rrect(g, x, y, w, h, r); g.fillStyle = col; g.fill();
  const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, 'rgba(255,255,255,0.10)'); gr.addColorStop(0.5, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(40,20,30,0.12)');
  g.fillStyle = gr; rrect(g, x, y, w, h, r); g.fill();
  if (lip > 0) {
    g.fillStyle = 'rgba(255,248,235,0.22)'; g.fillRect(x + r, y + 1.5, w - 2 * r, Math.max(1.5, 2.2 * lip));
    g.fillStyle = 'rgba(40,22,32,0.22)'; g.fillRect(x + r, y + h - Math.max(2, 3.5 * lip) - 1, w - 2 * r, Math.max(2, 3.5 * lip));
  }
};
const specks = (g: G, W: number, H: number, n: number, rnd: () => number, col = INK, a = 0.12, s = 2.2) => { for (let i = 0; i < n; i++) { g.fillStyle = rgba(col, rnd() * a); const r = s * (0.4 + rnd()); g.beginPath(); g.arc(rnd() * W, rnd() * H, r, 0, 6.283); g.fill(); } };
/** low-frequency painted unevenness: big soft blotches lighter / darker */
const blotch = (g: G, W: number, H: number, n: number, rnd: () => number, a = 0.07) => {
  for (let i = 0; i < n; i++) {
    const x0 = rnd() * W, y0 = rnd() * H, r = (0.12 + rnd() * 0.3) * Math.min(W, H), dark = i % 2 === 0;
    wrap([W, H], (ox, oy) => {
      const x = x0 + ox, y = y0 + oy; if (x + r < 0 || x - r > W || y + r < 0 || y - r > H) return;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, dark ? `rgba(60,30,40,${a})` : `rgba(255,250,235,${a})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
    });
  }
};
const crack = (g: G, x: number, y: number, len: number, rnd: () => number, lw: number) => {
  g.strokeStyle = rgba(INK, 0.5); g.lineWidth = lw; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); let a = rnd() * 6.28;
  for (let i = 0; i < 5; i++) { a += (rnd() - 0.5) * 1.2; x += Math.cos(a) * len / 5; y += Math.sin(a) * len / 5; g.lineTo(x, y); } g.stroke();
};

// ---------------------------------------------------------------- painters (all draw on an S x S canvas = one tile)
type P = (g: G, S: number, o: Required<Pick<PaintOpts, 'color' | 'n' | 'ink' | 'wear'>> & PaintOpts, rnd: () => number) => void;
const LW = (S: number, ink: number) => 3.2 * (S / 512) * ink;

const planks: P = (g, S, o, rnd) => {
  const n = o.n, ph = S / n, lw = LW(S, o.ink);
  g.save(); if (o.vertical) { g.translate(S, 0); g.rotate(Math.PI / 2); }
  for (let i = 0; i < n; i++) {
    const y = i * ph, seg = 1 + Math.floor(rnd() * 2), off = rnd() * S;
    for (let k = 0; k < seg; k++) {
      const x0 = off + k * S / seg, col = jit(o.color, rnd, 0.09, 0.06, 0.01);
      wrap([S, S], (ox, _oy, q) => {
        element(g, x0 + ox, y, S / seg, ph, 2, col, 1.2);
        g.save(); rrect(g, x0 + ox, y, S / seg, ph, 2); g.clip();
        for (let i2 = 0; i2 < 5 + o.wear * 4; i2++) {   // grain: long thin darker strokes following the plank
          const gy = y + ph * (0.15 + q() * 0.7), gx = x0 + ox + q() * S / seg * 0.6, gl = S / seg * (0.25 + q() * 0.5);
          g.strokeStyle = rgba(shade(col, 0.62), 0.35 + q() * 0.25); g.lineWidth = (1 + q() * 1.4) * S / 512; g.beginPath(); g.moveTo(gx, gy);
          g.bezierCurveTo(gx + gl * 0.33, gy + (q() - 0.5) * ph * 0.25, gx + gl * 0.66, gy + (q() - 0.5) * ph * 0.25, gx + gl, gy + (q() - 0.5) * ph * 0.1); g.stroke();
        }
        if (q() < 0.22 * (0.5 + o.wear)) { const kx = x0 + ox + q() * S / seg, ky = y + ph * (0.3 + q() * 0.4); g.strokeStyle = rgba(shade(col, 0.5), 0.6); g.lineWidth = 1.5 * S / 512; g.beginPath(); g.ellipse(kx, ky, ph * 0.14, ph * 0.08, 0, 0, 6.283); g.stroke(); }
        g.restore();
        wline(g, x0 + ox, y + 2, x0 + ox, y + ph - 2, lw * 0.9, q, 0.6);   // butt joint
        for (const nx of [x0 + ox + ph * 0.25, x0 + ox + S / seg - ph * 0.25]) for (const ny of [y + ph * 0.3, y + ph * 0.7]) { g.fillStyle = rgba(INK, 0.55); g.beginPath(); g.arc(nx, ny, 1.6 * S / 512, 0, 6.283); g.fill(); }
      }, sd(rnd));
    }
    wline(g, -4, y, S + 4, y, lw, rnd, 1.0);   // seam
  }
  g.restore();
};
const bricks: P = (g, S, o, rnd) => {
  const rows = o.n, cols = Math.max(2, Math.round(rows / 2.2)), bh = S / rows, bw = S / cols, m = Math.max(3, S / 110), lw = LW(S, o.ink) * 0.85;
  g.fillStyle = o.color2 ?? '#cdbfa6'; g.fillRect(0, 0, S, S); specks(g, S, S, 400, rnd, INK, 0.1, 1.6);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x = c * bw + (r % 2 ? bw / 2 : 0), y = r * bh, col = jit(o.color, rnd, 0.08, 0.07, 0.015);
    wrap([S, S], (ox, oy, q) => {
      element(g, x + ox + m / 2, y + oy + m / 2, bw - m, bh - m, m * 0.8, col, 1);
      if (q() < 0.3 * o.wear) { g.fillStyle = rgba(shade(col, 0.75), 0.5); g.beginPath(); g.arc(x + ox + bw * q(), y + oy + bh * (0.3 + q() * 0.5), m * (0.6 + q()), 0, 6.283); g.fill(); }
      wrect(g, x + ox + m / 2, y + oy + m / 2, bw - m, bh - m, m * 0.8, lw, q, 0.75);
    }, sd(rnd));
  }
};
const stones: P = (g, S, o, rnd) => {
  const rows = o.n, rh = S / rows, lw = LW(S, o.ink), m = S / 140;
  g.fillStyle = shade(o.color, 0.6); g.fillRect(0, 0, S, S);
  for (let r = 0; r < rows; r++) {
    let x = rnd() * S * 0.3; const end = x + S;
    while (x < end - 1) {
      let w = rh * (1.1 + rnd() * 1.4); if (end - x - w < rh * 0.8) w = end - x;
      const col = jit(o.color, rnd, 0.1, 0.05, 0.02), y = r * rh;
      wrap([S, S], (ox, oy, q) => {
        element(g, x + ox + m, y + oy + m, w - 2 * m, rh - 2 * m, rh * 0.16, col, 1.4);
        if (q() < 0.35 * o.wear) crack(g, x + ox + w * (0.2 + q() * 0.6), y + oy + rh * (0.2 + q() * 0.5), rh * 0.4, q, lw * 0.4);
        if (q() < 0.25) { g.fillStyle = rgba('#6f8f4a', 0.35); g.beginPath(); g.ellipse(x + ox + w * q(), y + oy + rh - m * 3, w * 0.18, rh * 0.08, 0, 0, 6.283); g.fill(); }   // moss
        wrect(g, x + ox + m, y + oy + m, w - 2 * m, rh - 2 * m, rh * 0.16, lw, q);
      }, sd(rnd));
      x += w;
    }
  }
};
const tiles: P = (g, S, o, rnd) => {
  const n = o.n, ts = S / n, gr = Math.max(2, S / 160), lw = LW(S, o.ink) * 0.7;
  g.fillStyle = shade(o.color, 0.72); g.fillRect(0, 0, S, S);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const base = o.color2 && (i + j) % 2 ? o.color2 : o.color, col = jit(base, rnd, 0.04, 0.03, 0.005), x = i * ts, y = j * ts;
    element(g, x + gr, y + gr, ts - 2 * gr, ts - 2 * gr, gr, col, 0.8);
    g.fillStyle = 'rgba(255,255,255,0.10)'; g.beginPath(); g.moveTo(x + ts * 0.15, y + ts * 0.85); g.lineTo(x + ts * 0.35, y + ts * 0.85); g.lineTo(x + ts * 0.85, y + ts * 0.2); g.lineTo(x + ts * 0.7, y + ts * 0.2); g.fill();   // glaze streak
    if (rnd() < 0.15 * o.wear) crack(g, x + ts * rnd(), y + ts * rnd(), ts * 0.3, rnd, lw * 0.5);
    wrect(g, x + gr, y + gr, ts - 2 * gr, ts - 2 * gr, gr, lw, rnd, 0.6);
  }
};
const carpet: P = (g, S, o, rnd) => {
  const c2 = o.color2 ?? '#d9a441', c3 = o.color3 ?? shade(o.color, 0.6), n = o.n;
  g.fillStyle = o.color; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 4000; i++) { g.fillStyle = rgba(rnd() < 0.5 ? '#000000' : '#ffffff', rnd() * 0.035); g.fillRect(rnd() * S, rnd() * S, 2, 2 + rnd() * 3); }   // pile
  const cell = S / n, lw = Math.max(3, S / 120);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const cx = (i + 0.5) * cell, cy = (j + 0.5) * cell;
    if (o.motif === 'dots') { g.fillStyle = c2; g.beginPath(); g.arc(cx, cy, cell * 0.12, 0, 6.283); g.fill(); continue; }
    if (o.motif === 'stripes') { g.fillStyle = (i % 2) ? c2 : c3; g.fillRect(i * cell, 0, cell * 0.18, S); continue; }
    if (o.motif === 'floral') { g.fillStyle = c2; for (let k = 0; k < 6; k++) { const a = k * 1.047; g.beginPath(); g.ellipse(cx + Math.cos(a) * cell * 0.15, cy + Math.sin(a) * cell * 0.15, cell * 0.12, cell * 0.06, a, 0, 6.283); g.fill(); } g.fillStyle = c3; g.beginPath(); g.arc(cx, cy, cell * 0.07, 0, 6.283); g.fill(); continue; }
    // diamond (pachinko / hotel carpet): outlined lozenge + inner square + corner dots
    g.strokeStyle = c2; g.lineWidth = lw; g.beginPath(); g.moveTo(cx, cy - cell * 0.42); g.lineTo(cx + cell * 0.42, cy); g.lineTo(cx, cy + cell * 0.42); g.lineTo(cx - cell * 0.42, cy); g.closePath(); g.stroke();
    g.fillStyle = c3; g.beginPath(); g.moveTo(cx, cy - cell * 0.2); g.lineTo(cx + cell * 0.2, cy); g.lineTo(cx, cy + cell * 0.2); g.lineTo(cx - cell * 0.2, cy); g.closePath(); g.fill();
    g.strokeStyle = c2; g.lineWidth = lw * 0.6; g.strokeRect(cx - cell * 0.07, cy - cell * 0.07, cell * 0.14, cell * 0.14);
    g.fillStyle = c2; g.beginPath(); g.arc(i * cell, j * cell, lw * 1.2, 0, 6.283); g.fill();
  }
  blotch(g, S, S, 8, rnd, 0.06);
};
const plaster: P = (g, S, o, rnd) => {
  g.fillStyle = o.color; g.fillRect(0, 0, S, S); blotch(g, S, S, 14, rnd, 0.06 + 0.03 * o.wear);
  for (let i = 0; i < 260; i++) { const x = rnd() * S, y = rnd() * S, l = S * (0.02 + rnd() * 0.05); g.strokeStyle = rgba(rnd() < 0.5 ? '#ffffff' : '#5a3a40', 0.05 + rnd() * 0.05); g.lineWidth = S / 200 * (1 + rnd() * 2); g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y + (rnd() - 0.5) * l * 0.4); g.stroke(); }   // trowel strokes
  specks(g, S, S, 700, rnd, INK, 0.07, S / 512 * 1.4);
  for (let i = 0; i < 2 + o.wear * 3; i++) crack(g, rnd() * S, rnd() * S, S * (0.04 + rnd() * 0.06), rnd, LW(S, o.ink) * 0.35);
  if (o.wear > 0.6) for (let i = 0; i < 3; i++) { const x = rnd() * S, y = rnd() * S, r = S * (0.03 + rnd() * 0.05), gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(120,90,60,0.12)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }   // stains
};
const wallpaper: P = (g, S, o, rnd) => {
  const c2 = o.color2 ?? shade(o.color, 0.82), n = o.n, sw = S / n;
  g.fillStyle = o.color; g.fillRect(0, 0, S, S);
  for (let i = 0; i < n; i++) { g.fillStyle = c2; g.fillRect(i * sw, 0, sw * 0.42, S); g.fillStyle = rgba(INK, 0.18); g.fillRect(i * sw, 0, S / 400, S); g.fillRect(i * sw + sw * 0.42, 0, S / 400, S); }
  if (o.motif !== 'stripes') for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {   // small damask dots in the light stripe
    const cx = i * sw + sw * 0.71, cy = (j + (i % 2) * 0.5) * S / n; g.fillStyle = rgba(shade(c2, 0.8), 0.7);
    g.beginPath(); g.moveTo(cx, cy - sw * 0.12); g.quadraticCurveTo(cx + sw * 0.1, cy, cx, cy + sw * 0.12); g.quadraticCurveTo(cx - sw * 0.1, cy, cx, cy - sw * 0.12); g.fill();
  }
  blotch(g, S, S, 8, rnd, 0.05 + 0.03 * o.wear); specks(g, S, S, 300, rnd, INK, 0.06, 1.4);
};
const wainscot: P = (g, S, o, rnd) => {   // raised wood panels (lower wall / counter fronts / cabinet doors)
  const n = o.n, pw = S / n, lw = LW(S, o.ink);
  planks(g, S, {...o, n: 8, vertical: true, ink: o.ink * 0.5}, rnd);
  for (let i = 0; i < n; i++) {
    const x = i * pw + pw * 0.14, y = S * 0.14, w = pw * 0.72, h = S * 0.72, col = jit(shade(o.color, 1.08), rnd, 0.04);
    element(g, x, y, w, h, S / 80, col, 2);
    g.strokeStyle = rgba('#fff4e0', 0.25); g.lineWidth = lw * 0.7; g.strokeRect(x + lw * 2, y + lw * 2, w - lw * 4, h - lw * 4);
    wrect(g, x, y, w, h, S / 80, lw, rnd);
  }
};
const metal: P = (g, S, o, rnd) => {
  const n = o.n, pw = S / n, lw = LW(S, o.ink) * 0.8;
  for (let i = 0; i < n; i++) {
    const col = jit(o.color, rnd, 0.05, 0.03, 0.005);
    element(g, i * pw, 0, pw, S, 1, col, 0);
    const gr = g.createLinearGradient(i * pw, 0, i * pw + pw, S); gr.addColorStop(0, 'rgba(255,255,255,0.10)'); gr.addColorStop(0.45, 'rgba(255,255,255,0)'); gr.addColorStop(0.55, 'rgba(255,255,255,0.08)'); gr.addColorStop(1, 'rgba(0,0,0,0.08)'); g.fillStyle = gr; g.fillRect(i * pw, 0, pw, S);
    for (let k = 0; k < 6 * o.wear; k++) { const x = i * pw + rnd() * pw, y = rnd() * S; g.strokeStyle = rgba('#ffffff', 0.18); g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * pw * 0.3, y + rnd() * 20); g.stroke(); }
    for (const y of [S * 0.04, S * 0.5, S * 0.96]) for (const x of [i * pw + pw * 0.08, i * pw + pw * 0.92]) { g.fillStyle = shade(col, 0.6); g.beginPath(); g.arc(x, y, S / 120, 0, 6.283); g.fill(); g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.arc(x - 1, y - 1, S / 300, 0, 6.283); g.fill(); }
    wline(g, i * pw, -4, i * pw, S + 4, lw, rnd, 0.4);
  }
  blotch(g, S, S, 6, rnd, 0.05 * o.wear);
};
const corrugated: P = (g, S, o, rnd) => {
  const n = o.n * 3, w = S / n;
  for (let i = 0; i < n; i++) { const gr = g.createLinearGradient(i * w, 0, i * w + w, 0); gr.addColorStop(0, shade(o.color, 0.72)); gr.addColorStop(0.45, shade(o.color, 1.15)); gr.addColorStop(1, shade(o.color, 0.8)); g.fillStyle = gr; g.fillRect(i * w, 0, w, S); wline(g, i * w, -2, i * w, S + 2, LW(S, o.ink) * 0.45, rnd, 0.3, INK, 0.5); }
  for (let i = 0; i < 6 * o.wear; i++) { const x = rnd() * S, y = rnd() * S, gr = g.createLinearGradient(0, y, 0, y + S * 0.3); gr.addColorStop(0, 'rgba(150,80,40,0.25)'); gr.addColorStop(1, 'rgba(150,80,40,0)'); g.fillStyle = gr; g.fillRect(x, y, S * 0.03, S * 0.3); }   // rust streaks
};
const shingles: P = (g, S, o, rnd) => {
  const rows = o.n, rh = S / rows, cols = 6, cw = S / cols, lw = LW(S, o.ink) * 0.8;
  g.fillStyle = shade(o.color, 0.6); g.fillRect(0, 0, S, S);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x = c * cw + (r % 2 ? cw / 2 : 0), y = r * rh, col = jit(o.color, rnd, 0.1, 0.04, 0.01);
    wrap([S, S], (ox, oy, q) => { element(g, x + ox + 1, y + oy, cw - 2, rh * 1.05, rh * 0.25, col, 1.5); wrect(g, x + ox + 1, y + oy, cw - 2, rh * 1.05, rh * 0.25, lw, q, 0.7); }, sd(rnd));
  }
};
const cobbles: P = (g, S, o, rnd) => {
  const n = o.n, cs = S / n, lw = LW(S, o.ink);
  g.fillStyle = shade(o.color, 0.55); g.fillRect(0, 0, S, S);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const x = (i + (j % 2) * 0.5) * cs + (rnd() - 0.5) * cs * 0.12, y = j * cs + (rnd() - 0.5) * cs * 0.12, col = jit(o.color, rnd, 0.1, 0.04, 0.02), w = cs * (0.78 + rnd() * 0.12), h = cs * (0.74 + rnd() * 0.12);
    wrap([S, S], (ox, oy, q) => { element(g, x + ox, y + oy, w, h, cs * 0.3, col, 1.5); wrect(g, x + ox, y + oy, w, h, cs * 0.3, lw, q); }, sd(rnd));
  }
};
const grass: P = (g, S, o, rnd) => {
  g.fillStyle = o.color; g.fillRect(0, 0, S, S); blotch(g, S, S, 10, rnd, 0.1);
  const cols = [shade(o.color, 0.7), shade(o.color, 0.85), shade(o.color, 1.15), shade(o.color, 1.3), '#c9b46a'];
  for (let i = 0; i < 5200; i++) {
    const x = rnd() * S, y = rnd() * S, h = S * (0.012 + rnd() * 0.02), a = (rnd() - 0.5) * 0.6, c = cols[Math.floor(rnd() * (rnd() < 0.04 ? 5 : 4))];
    wrap([S, S], (ox, oy) => { if (x + ox < -20 || x + ox > S + 20 || y + oy < -20 || y + oy > S + 20) return; g.strokeStyle = c; g.lineWidth = S / 512 * 1.6; g.beginPath(); g.moveTo(x + ox, y + oy); g.quadraticCurveTo(x + ox + a * h * 0.5, y + oy - h * 0.6, x + ox + a * h, y + oy - h); g.stroke(); });
  }
  for (let i = 0; i < 220; i++) { const x = rnd() * S, y = rnd() * S, h = S * 0.025; g.strokeStyle = rgba(INK, 0.45); g.lineWidth = S / 512 * 1.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * h * 0.6, y - h); g.stroke(); }   // inked blades (ref1 lawn)
};
const concrete: P = (g, S, o, rnd) => {
  const n = o.n, ss = S / n, lw = LW(S, o.ink) * 0.7;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) element(g, i * ss, j * ss, ss, ss, 2, jit(o.color, rnd, 0.05, 0.02, 0.005), 0.6);
  blotch(g, S, S, 10, rnd, 0.06); specks(g, S, S, 1600, rnd, INK, 0.1, S / 512 * 1.2); specks(g, S, S, 500, rnd, '#ffffff', 0.12, S / 512 * 1.2);
  for (let i = 0; i <= n; i++) { wline(g, i * ss, -2, i * ss, S + 2, lw, rnd, 0.6, INK, 0.6); wline(g, -2, i * ss, S + 2, i * ss, lw, rnd, 0.6, INK, 0.6); }
  for (let i = 0; i < 2 * o.wear; i++) crack(g, rnd() * S, rnd() * S, ss * 0.5, rnd, lw * 0.5);
};
const fabric: P = (g, S, o, rnd) => {
  g.fillStyle = o.color; g.fillRect(0, 0, S, S); const st = S / 64;
  for (let i = 0; i < 64; i++) { g.fillStyle = rgba(i % 2 ? '#ffffff' : '#000000', 0.05); g.fillRect(i * st, 0, st * 0.5, S); g.fillRect(0, i * st, S, st * 0.5); }
  if (o.motif === 'check' || o.motif === 'stripes') { const c2 = o.color2 ?? shade(o.color, 0.6); for (let i = 0; i < o.n; i++) { g.fillStyle = rgba(c2, 0.5); g.fillRect(i * S / o.n, 0, S / o.n * 0.3, S); if (o.motif === 'check') g.fillRect(0, i * S / o.n, S, S / o.n * 0.3); } }
  blotch(g, S, S, 6, rnd, 0.05);
};
const paintP: P = (g, S, o, rnd) => {   // generic brushed paint for any prop surface: soft value drift + brush strokes + specks
  g.fillStyle = o.color; g.fillRect(0, 0, S, S); blotch(g, S, S, 10, rnd, 0.06 + 0.02 * o.wear);
  for (let i = 0; i < 380 * o.wear; i++) { const x = rnd() * S, y = rnd() * S, l = S * (0.05 + rnd() * 0.12); g.strokeStyle = rgba(rnd() < 0.5 ? '#ffffff' : '#3a2030', 0.035 + rnd() * 0.035); g.lineWidth = S / 128 * (0.6 + rnd()); g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y + (rnd() - 0.5) * l * 0.2); g.stroke(); }
  specks(g, S, S, 160 * (0.5 + o.wear), rnd, INK, 0.12, S / 512 * 1.3);
};

const PAINTERS: Record<PaintKind, P> = {planks, bricks, stones, tiles, carpet, plaster, wallpaper, metal, shingles, cobbles, grass, concrete, fabric, paint: paintP, wainscot, corrugated};
const DEF_N: Record<PaintKind, number> = {planks: 6, bricks: 12, stones: 5, tiles: 2, carpet: 3, plaster: 1, wallpaper: 4, metal: 2, shingles: 6, cobbles: 6, grass: 1, concrete: 2, fabric: 6, paint: 1, wainscot: 2, corrugated: 4};
const SIZE: Partial<Record<PaintKind, number>> = {grass: 1024, carpet: 1024, stones: 1024, plaster: 1024, cobbles: 1024};

const CACHE = new Map<string, Painted>();
/** painted, seamless, sRGB, mip-mapped tile. Same opts -> same texture object (cached). */
export function paint(kind: PaintKind, opts: PaintOpts = {}): Painted {
  const key = kind + JSON.stringify(opts);
  const hit = CACHE.get(key); if (hit) return hit;
  const S = SIZE[kind] ?? 512, c = cv(S, S), g = c.getContext('2d')!;
  const o = {color: DEF_COL[kind], n: DEF_N[kind], ink: 1, wear: kind === 'paint' ? 0.4 : 1, ...opts};   // plain paint reads as a flat fill (style contract: flat/tex)
  PAINTERS[kind](g, S, o, rng(opts.seed ?? 7));
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.anisotropy = 8;
  const t = opts.tile ?? DEF_TILE[kind][0];
  const out: Painted = {tex, tile: [t, t * DEF_TILE[kind][1] / DEF_TILE[kind][0]]};
  CACHE.set(key, out); return out;
}

// ---------------------------------------------------------------- one-off art (local 0..1 UVs)
export type SignOpts = {lines: [string, number, string?][]; w?: number; h?: number; bg?: string; fg?: string; border?: string; inner?: string; font?: string; wear?: number; seed?: number; glow?: boolean};
/** painted sign board: bevelled border, inner pinstripe, inked frame, text lines [text, relative size, colour] */
export function paintSign(o: SignOpts): THREE.CanvasTexture {
  const key = 'sign' + JSON.stringify(o); const hit = CACHE.get(key); if (hit) return hit.tex;
  const W = o.w ?? 1024, H = o.h ?? 320, c = cv(W, H), g = c.getContext('2d')!, rnd = rng(o.seed ?? 3), b = Math.max(10, H * 0.07);
  const bg = o.bg ?? '#f2e6c8', fg = o.fg ?? '#2a2430';
  g.fillStyle = o.border ?? shade(bg, 0.55); g.fillRect(0, 0, W, H);
  element(g, b, b, W - 2 * b, H - 2 * b, b * 0.6, bg, 3);
  if (o.inner) { g.strokeStyle = o.inner; g.lineWidth = Math.max(3, H * 0.018); g.strokeRect(b * 1.8, b * 1.8, W - b * 3.6, H - b * 3.6); }
  const tot = o.lines.reduce((s, l) => s + l[1], 0), avail = H - b * 4.4; let y = b * 2.2;
  for (const [txt, sz, col] of o.lines) {
    const lh = avail * sz / tot; let fs = lh * 0.82; g.font = `${fs}px ${o.font ?? '"Archivo Black", "Anton", Impact, sans-serif'}`;
    const tw = g.measureText(txt).width; if (tw > W - b * 5) { fs *= (W - b * 5) / tw; g.font = `${fs}px ${o.font ?? '"Archivo Black", "Anton", Impact, sans-serif'}`; }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    if (o.glow) { g.shadowColor = col ?? fg; g.shadowBlur = fs * 0.35; }
    g.fillStyle = col ?? fg; g.fillText(txt, W / 2, y + lh / 2); g.shadowBlur = 0; y += lh;
  }
  blotch(g, W, H, 6, rnd, 0.05 * (o.wear ?? 1)); specks(g, W, H, 120 * (o.wear ?? 1), rnd, INK, 0.12, 1.5);
  wrect(g, 2, 2, W - 4, H - 4, b * 0.4, Math.max(4, H * 0.022), rnd, 0.9);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  CACHE.set(key, {tex: t, tile: [1, 1]}); return t;
}
/** product label (boxes, cans, bottles): coloured body, white band with a logo blob and fake text bars, inked edge. 8 variants by seed */
export function paintLabel(seed: number, color?: string): THREE.CanvasTexture {
  const key = 'label' + seed + (color ?? ''); const hit = CACHE.get(key); if (hit) return hit.tex;
  const W = 256, H = 256, c = cv(W, H), g = c.getContext('2d')!, rnd = rng(seed * 31 + 5);
  const PAL = ['#d94a3a', '#2f7fbf', '#e8b23a', '#3f9a5a', '#8a4fb0', '#e07a2e', '#2aa3a8', '#c23a6a'];
  const col = color ?? PAL[seed % PAL.length], c2 = PAL[(seed + 3) % PAL.length];
  g.fillStyle = col; g.fillRect(0, 0, W, H);
  g.fillStyle = '#fbf3e0'; rrect(g, 18, 70, W - 36, 110, 14); g.fill();
  g.fillStyle = c2; g.beginPath(); if (seed % 3 === 0) g.arc(W / 2, 112, 28, 0, 6.283); else if (seed % 3 === 1) { g.moveTo(W / 2, 80); g.lineTo(W / 2 + 32, 140); g.lineTo(W / 2 - 32, 140); } else rrect(g, W / 2 - 34, 88, 68, 48, 10); g.fill();
  g.fillStyle = shade(col, 0.6); g.fillRect(48, 152, W - 96, 10); g.fillRect(70, 196, W - 140, 12);
  g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(0, 0, W, 22); g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(0, H - 26, W, 26);
  specks(g, W, H, 60, rnd, INK, 0.12, 1.4); wrect(g, 3, 3, W - 6, H - 6, 8, 7, rnd, 0.9);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  CACHE.set(key, {tex: t, tile: [1, 1]}); return t;
}
/** what you see through a window: 'day' sky + hazy facades, 'night' deep blue + lit windows, 'neon' night street glow, 'dark' */
export function paintView(kind: 'day' | 'night' | 'neon' | 'dark' | 'golden', seed = 1): THREE.CanvasTexture {
  const key = 'view' + kind + seed; const hit = CACHE.get(key); if (hit) return hit.tex;
  const W = 512, H = 512, c = cv(W, H), g = c.getContext('2d')!, rnd = rng(seed * 13 + 1);
  const sky: Record<string, [string, string]> = {day: ['#5f9be0', '#e9eef0'], night: ['#0e1638', '#2c3a78'], neon: ['#140f30', '#4a2a6a'], dark: ['#15121c', '#2a2430'], golden: ['#5a62b8', '#ffc884']};
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, sky[kind][0]); gr.addColorStop(1, sky[kind][1]); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  if (kind !== 'dark') for (let layer = 0; layer < 2; layer++) {
    let x = -20; while (x < W) {
      const w = 60 + rnd() * 90, h = H * (0.35 + rnd() * 0.35) * (layer ? 0.75 : 1), y = H - h;
      const fac = kind === 'day' ? (layer ? '#b7c4d8' : '#d6b8a0') : kind === 'golden' ? (layer ? '#b48aa0' : '#d48a6a') : (layer ? '#1d2048' : '#2a2050');
      g.fillStyle = fac; g.fillRect(x, y, w, h);
      for (let wy = y + 14; wy < H - 10; wy += 26) for (let wx = x + 10; wx < x + w - 14; wx += 22) {
        const lit = kind === 'day' ? 0 : rnd() < 0.45; g.fillStyle = kind === 'day' ? 'rgba(90,110,150,0.45)' : lit ? (kind === 'neon' && rnd() < 0.3 ? '#ff5fa8' : '#ffd27a') : 'rgba(10,10,30,0.5)'; g.fillRect(wx, wy, 10, 14);
      }
      x += w + 4;
    }
  }
  if (kind === 'neon') for (let i = 0; i < 5; i++) { g.shadowColor = g.fillStyle = ['#ff3d8b', '#3dd6ff', '#ffe23d', '#7dff6a'][i % 4]; g.shadowBlur = 18; g.fillRect(rnd() * W, H * (0.45 + rnd() * 0.3), 50 + rnd() * 60, 10); g.shadowBlur = 0; }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  CACHE.set(key, {tex: t, tile: [1, 1]}); return t;
}
/** soft radial sprite (glows, light pools); alpha falls off with a smooth core */
export function glowTexture(): THREE.CanvasTexture {
  const hit = CACHE.get('glow'); if (hit) return hit.tex;
  const c = cv(128, 128), g = c.getContext('2d')!, r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,0.55)'); r.addColorStop(0.6, 'rgba(255,255,255,0.12)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; CACHE.set('glow', {tex: t, tile: [1, 1]}); return t;
}
/** vertical light shaft gradient (bright top, fading down and to the sides) */
export function shaftTexture(): THREE.CanvasTexture {
  const hit = CACHE.get('shaft'); if (hit) return hit.tex;
  const c = cv(64, 256), g = c.getContext('2d')!, v = g.createLinearGradient(0, 0, 0, 256);
  v.addColorStop(0, 'rgba(255,255,255,0.9)'); v.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = v; g.fillRect(0, 0, 64, 256);
  g.globalCompositeOperation = 'destination-in'; const h = g.createLinearGradient(0, 0, 64, 0); h.addColorStop(0, 'rgba(0,0,0,0)'); h.addColorStop(0.5, 'rgba(0,0,0,1)'); h.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = h; g.fillRect(0, 0, 64, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; CACHE.set('shaft', {tex: t, tile: [1, 1]}); return t;
}

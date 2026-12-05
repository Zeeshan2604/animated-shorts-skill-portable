// ENGINE world/cards: flat 2D dressing, drawn like the characters. In the reference every small item on a shelf, in a case or
// on a counter (chips bags, noodle cups, plush, choco bars, bottles) is a flat illustrated card: one pure fill, a thick
// brown-black outline, one light stripe, a big word. Nothing about it is shaded by the room, which is why the goods read
// brighter and more saturated than the 3D set around them (centre chroma 8.7 in the reference vs 6.6 with shaded 3D goods).
// paintCard(opts) -> {tex, aspect}; aspect = width / height of the card art. Used by world/geo `{card}` surfaces.
import * as THREE from 'three';
import {INK, rng, shade} from './paint';

export type CardKind = 'bag' | 'cup' | 'box' | 'bottle' | 'jar' | 'can' | 'plush' | 'bar' | 'tin';
export type CardOpts = {kind: CardKind; color?: string; color2?: string; word?: string; seed?: number};
export const CARD_KINDS: CardKind[] = ['bag', 'cup', 'box', 'bottle', 'jar', 'can', 'plush', 'bar', 'tin'];

/** width / height of each card, and its real height in metres at goodsScale 1 */
export const CARD_SHAPE: Record<CardKind, {aspect: number; h: number}> = {
  bag: {aspect: 0.62, h: 0.22}, cup: {aspect: 0.95, h: 0.1}, box: {aspect: 0.8, h: 0.17}, bottle: {aspect: 0.36, h: 0.2}, jar: {aspect: 0.82, h: 0.12},
  can: {aspect: 0.6, h: 0.11}, plush: {aspect: 1.1, h: 0.16}, bar: {aspect: 0.95, h: 0.13}, tin: {aspect: 1.5, h: 0.08},
};
const WORD: Partial<Record<CardKind, string[]>> = {
  bag: ['CHIPS'], cup: ['NOODLE'], bar: ['CHOCO'], tin: ['COOKIES'], box: ['SNACK', 'RICE', 'CANDY', 'TEA'], can: ['', 'COLA'], bottle: [''], jar: [''], plush: [''],
};
export const CARD_COL = ['#e8455a', '#2f8fd8', '#f2c232', '#3faa5a', '#8a4fc0', '#f07a2a', '#2ab0b0', '#e85a9a'];
const FONT = '"Archivo Black", "Anton", Impact, sans-serif';

type G = CanvasRenderingContext2D;
const CACHE = new Map<string, {tex: THREE.CanvasTexture; aspect: number}>();

const rr = (x: number, y: number, w: number, h: number, r: number) => {
  const p = new Path2D(); r = Math.min(r, w / 2, h / 2);
  p.moveTo(x + r, y); p.arcTo(x + w, y, x + w, y + h, r); p.arcTo(x + w, y + h, x, y + h, r); p.arcTo(x, y + h, x, y, r); p.arcTo(x, y, x + w, y, r); p.closePath(); return p;
};
const poly = (pts: [number, number][]) => { const p = new Path2D(); pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); return p; };
const circle = (x: number, y: number, r: number) => { const p = new Path2D(); p.arc(x, y, r, 0, Math.PI * 2); return p; };

/** fill a shape, add the light stripe on its left third and a soft shade at the bottom, all clipped to the shape */
function body(g: G, p: Path2D, col: string, W: number, H: number) {
  g.fillStyle = col; g.fill(p);
  g.save(); g.clip(p);
  g.fillStyle = 'rgba(255,255,255,0.28)'; g.fillRect(W * 0.16, 0, W * 0.1, H);
  g.fillStyle = shade(col, 0.82); g.fillRect(0, H * 0.9, W, H * 0.1);
  g.restore();
}
const ink = (g: G, p: Path2D, lw: number) => { g.strokeStyle = INK; g.lineWidth = lw; g.lineJoin = 'round'; g.stroke(p); };
function word(g: G, txt: string, x: number, y: number, maxW: number, size: number, fill = '#ffffff', edge = INK) {
  if (!txt) return;
  let fs = size; g.font = `${fs}px ${FONT}`; const w = g.measureText(txt).width; if (w > maxW) { fs *= maxW / w; g.font = `${fs}px ${FONT}`; }
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.strokeStyle = edge; g.lineWidth = fs * 0.22; g.strokeText(txt, x, y); g.fillStyle = fill; g.fillText(txt, x, y);
}

/** painted card art: transparent outside the item, ink outline baked in (the ink pass skips cut-out cards) */
export function paintCard(o: CardOpts): {tex: THREE.CanvasTexture; aspect: number} {
  const key = JSON.stringify(o); const hit = CACHE.get(key); if (hit) return hit;
  const {aspect} = CARD_SHAPE[o.kind], H = 256, W = Math.round(H * aspect), lw = 12, m = lw;   // ~3 px on screen at shelf distance
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')!;
  const rnd = rng(o.seed ?? 7), col = o.color ?? CARD_COL[Math.floor(rnd() * CARD_COL.length)], c2 = o.color2 ?? '#fbf4e4';
  const txt = o.word ?? (WORD[o.kind] ?? [''])[Math.floor(rnd() * (WORD[o.kind]?.length ?? 1))];
  const w = W - 2 * m, h = H - 2 * m;
  switch (o.kind) {
    case 'bag': {   // chips bag: rounded body, crimped top, word across the middle
      const p = rr(m, m + h * 0.06, w, h * 0.94, w * 0.22); body(g, p, col, W, H);
      g.save(); g.clip(p); g.fillStyle = shade(col, 0.78); for (let x = m; x < W - m; x += w / 7) g.fillRect(x, m, w / 14, h * 0.1); g.restore();
      ink(g, p, lw); word(g, txt, W / 2, H * 0.56, w * 0.86, h * 0.17); break; }
    case 'cup': {   // noodle cup: white tapered body, colour bands, word in the band
      const p = poly([[m, m], [W - m, m], [W - m - w * 0.1, H - m], [m + w * 0.1, H - m]]); body(g, p, c2, W, H);
      g.save(); g.clip(p); g.fillStyle = col; g.fillRect(0, m, W, h * 0.2); g.fillRect(0, H - m - h * 0.16, W, h * 0.16); g.restore();
      ink(g, p, lw); word(g, txt, W / 2, H * 0.52, w * 0.8, h * 0.2, col, c2); break; }
    case 'box': {   // carton: colour body, cream label band with the word
      const p = rr(m, m, w, h, 10); body(g, p, col, W, H);
      const b = rr(m + w * 0.1, m + h * 0.32, w * 0.8, h * 0.34, 8); g.fillStyle = c2; g.fill(b); g.lineWidth = lw * 0.5; g.strokeStyle = INK; g.stroke(b);
      ink(g, p, lw); word(g, txt, W / 2, m + h * 0.49, w * 0.7, h * 0.2, col, c2); break; }
    case 'bottle': {   // bottle silhouette, cap, white label
      const neck = w * 0.34, p = new Path2D();
      p.moveTo(m + w / 2 - neck / 2, m + h * 0.1); p.lineTo(m + w / 2 + neck / 2, m + h * 0.1); p.lineTo(m + w / 2 + neck / 2, m + h * 0.28);
      p.quadraticCurveTo(W - m, m + h * 0.34, W - m, m + h * 0.46); p.lineTo(W - m, H - m - 10); p.quadraticCurveTo(W - m, H - m, W - m - 10, H - m);
      p.lineTo(m + 10, H - m); p.quadraticCurveTo(m, H - m, m, H - m - 10); p.lineTo(m, m + h * 0.46); p.quadraticCurveTo(m, m + h * 0.34, m + w / 2 - neck / 2, m + h * 0.28); p.closePath();
      body(g, p, col, W, H); g.save(); g.clip(p); g.fillStyle = c2; g.fillRect(0, m + h * 0.56, W, h * 0.22); g.fillStyle = col; g.beginPath(); g.arc(W / 2, m + h * 0.67, w * 0.16, 0, 6.283); g.fill(); g.restore();
      ink(g, p, lw); const cap = rr(m + w / 2 - neck * 0.6, m, neck * 1.2, h * 0.12, 4); g.fillStyle = '#f4efe2'; g.fill(cap); ink(g, cap, lw * 0.8); break; }
    case 'jar': {   // jar: pale glass, coloured contents, gold lid
      const p = rr(m, m + h * 0.16, w, h * 0.84, w * 0.18); body(g, p, '#d8eef0', W, H);
      g.save(); g.clip(p); g.fillStyle = col; g.fillRect(0, m + h * 0.42, W, H); g.restore();
      ink(g, p, lw); const lid = rr(m + w * 0.06, m, w * 0.88, h * 0.2, 6); g.fillStyle = '#e0b040'; g.fill(lid); ink(g, lid, lw * 0.8); break; }
    case 'can': {   // can: colour body, white stripe, rims
      const p = rr(m, m, w, h, 12); body(g, p, col, W, H);
      g.save(); g.clip(p); g.fillStyle = c2; g.fillRect(0, m + h * 0.38, W, h * 0.24); g.fillStyle = '#c8ccd4'; g.fillRect(0, m, W, h * 0.07); g.fillRect(0, H - m - h * 0.07, W, h * 0.07); g.restore();
      ink(g, p, lw); word(g, txt, W / 2, m + h * 0.5, w * 0.8, h * 0.18, col, c2); break; }
    case 'plush': {   // plush bear head: round face, ears, eyes, snout
      const yc = '#f6e27a', R = h * 0.4, cx = W / 2, cy = m + h * 0.56, ears = [circle(cx - R * 0.78, cy - R * 0.72, R * 0.32), circle(cx + R * 0.78, cy - R * 0.72, R * 0.32)];
      for (const e of ears) { g.fillStyle = o.color ?? yc; g.fill(e); ink(g, e, lw); }
      const f = circle(cx, cy, R); body(g, f, o.color ?? yc, W, H); ink(g, f, lw);
      g.fillStyle = INK; for (const s of [-1, 1]) { g.beginPath(); g.arc(cx + s * R * 0.36, cy - R * 0.08, R * 0.08, 0, 6.283); g.fill(); }
      const sn = circle(cx, cy + R * 0.3, R * 0.24); g.fillStyle = '#fbf2c8'; g.fill(sn); ink(g, sn, lw * 0.6); break; }
    case 'bar': {   // stacked chocolate bars with the word on each
      const n = 2, bh = h / n;
      for (let i = 0; i < n; i++) { const p = rr(m, m + i * bh + 2, w, bh - 4, 6); body(g, p, col, W, H);
        g.save(); g.clip(p); g.fillStyle = shade(col, 0.55); g.fillRect(m + w * 0.68, 0, w * 0.32, H); g.restore(); ink(g, p, lw * 0.85);
        word(g, txt, m + w * 0.34, m + i * bh + bh / 2, w * 0.56, bh * 0.36); } break; }
    case 'tin': {   // cookie tin: wide body, word on top band, two cookies
      const p = rr(m, m, w, h, 14); body(g, p, col, W, H); ink(g, p, lw);
      word(g, txt, W / 2, m + h * 0.24, w * 0.7, h * 0.22, '#ffffff');
      for (const s of [-1, 1]) { const ck = circle(W / 2 + s * w * 0.16, m + h * 0.64, h * 0.2); g.fillStyle = '#d89a4a'; g.fill(ck); ink(g, ck, lw * 0.6);
        g.fillStyle = '#6a3a20'; for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(W / 2 + s * w * 0.16 + (k - 1) * h * 0.08, m + h * 0.62 + (k % 2) * h * 0.06, h * 0.03, 0, 6.283); g.fill(); } } break; }
  }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const out = {tex, aspect}; CACHE.set(key, out); return out;
}

// HOSE characters: Canvas2D painters. Every part is painted once per (person, variant) into a cached texture and mounted on an
// alpha-tested card by figure.ts. Drawing units are H (person height fraction); the canvas frame is y-DOWN with the origin at
// the part's anchor (head centre, hip centre, neck point, wrist, ankle). Line weights come from the build (B.ink / B.inkThin).
import * as THREE from 'three';
import {PAL} from './design';
import type {SB, V2, HView} from './body';
import type {HoseLook} from './cast';
import type {EyeK, BrowK, MouthK, ExtraK, HoseHand, Vis} from './expr';

type G = CanvasRenderingContext2D;
export type HTex = {key: string; tex: THREE.CanvasTexture; w: number; h: number; ax: number; ay: number};
const cache = new Map<string, HTex>();
const PPM = {head: 2400, face: 2400, body: 1700, hand: 2200, foot: 2000};
function mk(key: string, w: number, h: number, ax: number, ay: number, ppm: number, draw: (g: G) => void): HTex {
  const hit = cache.get(key); if (hit) return hit;
  const c = document.createElement('canvas'); c.width = Math.max(4, Math.ceil(w * ppm)); c.height = Math.max(4, Math.ceil(h * ppm));
  const g = c.getContext('2d')!; g.lineJoin = 'round'; g.lineCap = 'round';
  g.translate(ax * ppm, ay * ppm); g.scale(ppm, ppm); draw(g);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData.sharedAsset = true;
  const p = {key, tex: t, w, h, ax, ay}; cache.set(key, p); return p;
}
/** short stable key for a look (all fields that change pixels) */
const lk = new WeakMap<object, string>();
export function lookKey(L: HoseLook): string {
  let k = lk.get(L); if (k) return k;
  const s = JSON.stringify(L); let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  k = (h >>> 0).toString(36); lk.set(L, k); return k;
}

// ---------- drawing helpers ----------
const ell = (g: G, x: number, y: number, rx: number, ry: number, r = 0) => { g.beginPath(); g.ellipse(x, y, Math.abs(rx), Math.abs(ry), r, 0, Math.PI * 2); };
const ink = (g: G, w: number, col = PAL.ink) => { g.lineWidth = w; g.strokeStyle = col; g.stroke(); };
const fillInk = (g: G, col: string, w: number, line = PAL.ink) => { g.fillStyle = col; g.fill(); ink(g, w, line); };
const mix = (a: string, b: string, k: number) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
const shade = (a: string, k: number) => '#' + new THREE.Color(a).multiplyScalar(k).getHexString();
/** closed Catmull-Rom spline through points */
function spline(g: G, P: V2[], closed = true) {
  const n = P.length, at = (i: number) => P[closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i))];
  g.beginPath(); g.moveTo(P[0][0], P[0][1]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    g.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]);
  }
  if (closed) g.closePath();
}
const line = (g: G, pts: V2[]) => { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) g.lineTo(p[0], p[1]); };
const curl = (g: G, x: number, y: number, r: number, dir: number, w: number, col: string) => {   // the sheets' curly hair wisp
  g.beginPath(); g.moveTo(x, y);
  g.bezierCurveTo(x + dir * r * 0.3, y - r * 1.6, x + dir * r * 2.2, y - r * 1.9, x + dir * r * 2.0, y - r * 0.9);
  g.bezierCurveTo(x + dir * r * 1.85, y - r * 0.3, x + dir * r * 1.2, y - r * 0.5, x + dir * r * 1.35, y - r * 1.0);
  ink(g, w, col);
};

// ---------- head ----------
/** silhouette points (y-down, origin = head centre) from the measured width profile */
export function headPts(B: SB): V2[] {
  const P = B.profile, hw = B.headW / 2, hh = B.headH, top = -hh / 2, n = P.t.length, R: V2[] = [];
  for (let i = 0; i < n; i++) R.push([P.w[i] * hw, top + P.t[i] * hh]);
  const Lf: V2[] = []; for (let i = n - 2; i >= 1; i--) Lf.push([-P.w[i] * hw, top + P.t[i] * hh]);
  return [...R, ...Lf];
}
/** head half width at a face-layout height u (0 = top, 1 = chin) */
export function headHalfW(B: SB, u: number) {
  const P = B.profile; let i = 0; while (i < P.t.length - 2 && P.t[i + 1] < u) i++;
  const k = (u - P.t[i]) / (P.t[i + 1] - P.t[i]); return (P.w[i] + (P.w[i + 1] - P.w[i]) * Math.max(0, Math.min(1, k))) * B.headW / 2;
}
function hairCap(g: G, B: SB, L: HoseLook, view: HView) {
  const hw = B.headW / 2, hh = B.headH, top = -hh / 2, st = L.hair.style, col = L.hair.color;
  if (st === 'bald' || st === 'tuft') return;
  const back = view === 'back';
  const edge = st === 'flat' ? 0.3 : st === 'slick' ? 0.24 : st === 'curly' ? 0.2 : 0.3;      // hairline height at the temples
  g.save(); spline(g, headPts(B)); g.clip();
  g.beginPath();
  if (back) { g.rect(-hw * 1.3, top - 0.05, hw * 2.6, hh * (st === 'bob' ? 0.95 : 0.82)); }
  else {
    g.moveTo(-hw * 1.3, top + hh * (edge + 0.22));
    g.bezierCurveTo(-hw * 0.9, top + hh * (edge + 0.05), -hw * 0.35, top + hh * (edge - 0.02), 0, top + hh * (edge - 0.06));   // centre part
    g.bezierCurveTo(hw * 0.35, top + hh * (edge - 0.02), hw * 0.9, top + hh * (edge + 0.05), hw * 1.3, top + hh * (edge + 0.22));
    g.lineTo(hw * 1.3, top - 0.05); g.lineTo(-hw * 1.3, top - 0.05); g.closePath();
  }
  g.fillStyle = col; g.fill();
  g.strokeStyle = shade(col, 0.72); g.lineWidth = B.inkThin * 0.6;
  for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(i * hw * 0.12, top + hh * 0.02); g.quadraticCurveTo(i * hw * 0.3, top + hh * 0.12, i * hw * 0.42, top + hh * (edge + 0.08)); g.stroke(); }
  if (!back) { g.beginPath(); g.moveTo(-hw * 1.3, top + hh * (edge + 0.22));
    g.bezierCurveTo(-hw * 0.9, top + hh * (edge + 0.05), -hw * 0.35, top + hh * (edge - 0.02), 0, top + hh * (edge - 0.06));
    g.bezierCurveTo(hw * 0.35, top + hh * (edge - 0.02), hw * 0.9, top + hh * (edge + 0.05), hw * 1.3, top + hh * (edge + 0.22)); ink(g, B.inkThin); }
  g.restore();
}
/** hair parts that sit outside / behind the skull (bun, pony, bob sides, curls, tuft, wisps) */
function hairOuter(g: G, B: SB, L: HoseLook, view: HView, behind: boolean) {
  const hw = B.headW / 2, hh = B.headH, top = -hh / 2, st = L.hair.style, col = L.hair.color, w = B.inkThin;
  if (behind) {
    if (st === 'bun') {
      const by = top - 0.055, rx = 0.088, ry = 0.075;
      if (L.pencils) {   // two crossed yellow pencils through the bun (drawn first: the bun overlaps their middles)
        const pencil = (x0: number, y0: number, x1: number, y1: number) => {
          const a = Math.atan2(y1 - y0, x1 - x0), len = Math.hypot(x1 - x0, y1 - y0), t = 0.012;
          g.save(); g.translate(x0, y0); g.rotate(a);
          g.beginPath(); g.moveTo(0, 0); g.lineTo(0.03, -t); g.lineTo(len, -t); g.lineTo(len, t); g.lineTo(0.03, t); g.closePath(); fillInk(g, '#f2c232', w * 0.8);
          g.beginPath(); g.moveTo(0, 0); g.lineTo(0.03, -t); g.lineTo(0.03, t); g.closePath(); fillInk(g, '#f4d8b0', w * 0.8);
          ell(g, 0.004, 0, 0.006, 0.004); g.fillStyle = PAL.ink; g.fill();
          g.beginPath(); g.rect(len - 0.018, -t, 0.018, 2 * t); fillInk(g, '#e8838a', w * 0.8);
          g.restore();
        };
        pencil(-0.16, by + 0.07, 0.06, by - 0.03); pencil(0.04, by + 0.03, 0.15, by - 0.075);
      }
      ell(g, 0, by, rx, ry); fillInk(g, col, B.ink);
      g.strokeStyle = shade(col, 0.7); g.lineWidth = w * 0.8;
      for (const k of [-0.5, 0, 0.5]) { g.beginPath(); g.ellipse(0, by + k * ry * 0.4, rx * (0.95 - Math.abs(k) * 0.3), ry * 0.35, 0, Math.PI * 0.05, Math.PI * 0.95); g.stroke(); }
    }
    if (st === 'pony') { g.beginPath(); g.moveTo(hw * 0.5, top + hh * 0.15); g.bezierCurveTo(hw * 1.4, top + hh * 0.1, hw * 1.6, top + hh * 0.45, hw * 1.3, top + hh * 0.7);
      g.bezierCurveTo(hw * 1.2, top + hh * 0.45, hw * 1.0, top + hh * 0.3, hw * 0.5, top + hh * 0.3); g.closePath(); fillInk(g, col, B.ink); }
    if (st === 'bob') { const P: V2[] = [[-hw * 1.08, top + hh * 0.25], [-hw * 1.18, top + hh * 0.6], [-hw * 1.0, top + hh * 0.8], [-hw * 0.6, top + hh * 0.72], [hw * 0.6, top + hh * 0.72], [hw * 1.0, top + hh * 0.8], [hw * 1.18, top + hh * 0.6], [hw * 1.08, top + hh * 0.25], [0, top - 0.02]];
      spline(g, P); fillInk(g, col, B.ink); }
    if (st === 'curly') { for (let i = -4; i <= 4; i++) { const a = (i / 4) * 1.25; ell(g, Math.sin(a) * hw * 0.92, top + hh * 0.12 - Math.cos(a) * hh * 0.14, hw * 0.24, hw * 0.22); fillInk(g, col, B.inkThin); } }
    return;
  }
  // in front of the skull: tuft, flat top, wisps
  if (st === 'tuft') {
    g.beginPath(); g.moveTo(-hw * 0.32, top + hh * 0.05);
    g.bezierCurveTo(-hw * 0.3, top - hh * 0.06, -hw * 0.05, top - hh * 0.1, hw * 0.05, top - hh * 0.04);
    g.bezierCurveTo(hw * 0.12, top - hh * 0.11, hw * 0.34, top - hh * 0.08, hw * 0.3, top + hh * 0.06);
    g.bezierCurveTo(hw * 0.1, top + hh * 0.02, -hw * 0.1, top + hh * 0.03, -hw * 0.32, top + hh * 0.05); fillInk(g, col, B.inkThin * 1.1);
    g.strokeStyle = shade(col, 0.7); g.lineWidth = w * 0.6; line(g, [[-hw * 0.12, top - hh * 0.02], [-hw * 0.05, top + hh * 0.03]]); g.stroke();
  }
  if (st === 'flat') { g.beginPath(); g.rect(-hw * 0.62, top - hh * 0.06, hw * 1.24, hh * 0.14); fillInk(g, col, B.inkThin); }
  const n = L.hair.wisps, wc = st === 'bald' ? L.hair.color : shade(col, 0.95);
  for (let i = 0; i < n; i++) {
    const s = i % 2 ? 1 : -1, u = 0.06 + 0.07 * Math.floor(i / 2);
    const x = s * headHalfW(B, u) * 0.85, y = top + hh * u;
    curl(g, x, y, 0.018 + 0.004 * (i % 3), s, w * 0.9, st === 'bald' ? wc : PAL.ink);
  }
  if (st === 'bun' && view !== 'back') { curl(g, -hw * 0.55, top + hh * 0.06, 0.018, -1, w * 0.85, PAL.ink); curl(g, hw * 0.55, top + hh * 0.05, 0.016, 1, w * 0.85, PAL.ink); }
}
function ear(g: G, B: SB, L: HoseLook, x: number, y: number, s: number, skin: string) {
  const r = B.face.ear.r * B.headW;
  g.beginPath(); g.ellipse(x, y, r * 0.8, r, 0, 0, Math.PI * 2); fillInk(g, skin, B.inkThin * 1.3);
  g.beginPath(); g.arc(x - s * r * 0.05, y, r * 0.5, s > 0 ? -1.2 : Math.PI - 1.9, s > 0 ? 1.9 : Math.PI + 1.2); ink(g, B.inkThin * 0.8);
  if (L.earrings) {
    const ey = y + r * 0.95;
    if (L.earrings.kind === 'hoop') { g.beginPath(); g.arc(x, ey + 0.022, 0.02, 0, Math.PI * 2); ink(g, 0.012); g.beginPath(); g.arc(x, ey + 0.022, 0.02, 0, Math.PI * 2); ink(g, 0.006, L.earrings.color); }
    else { ell(g, x, ey + 0.004, 0.006, 0.006); fillInk(g, L.earrings.color, B.inkThin * 0.6); }
  }
}
/** head card: hair behind, ears, skull (skin or flushed), hair cap, tuft / wisps, earrings. Anchor = head centre. */
export function headTex(B: SB, view: HView, flush: number, flushCol = PAL.flush): HTex {
  const L = B.look, fb = Math.round(Math.min(1, flush) * 4) / 4;
  const w = B.headW * 1.9, up = B.hairTop - B.chinY - B.headH / 2 + 0.06, h = up + B.headH / 2 + 0.07;
  return mk(`head|${lookKey(L)}|${view}|${fb}|${flushCol}`, w, h, w / 2, up, PPM.head, (g) => {
    const skin = fb > 0 ? mix(L.skin, flushCol, fb * 0.85) : L.skin, F = B.face, hh = B.headH, top = -hh / 2;
    hairOuter(g, B, L, view, true);
    const ey = top + F.ear.y * hh, ex = F.ear.x * B.headW;
    if (view !== 'side') { ear(g, B, L, -ex, ey, -1, skin); ear(g, B, L, ex, ey, 1, skin); }
    spline(g, headPts(B)); g.fillStyle = skin; g.fill();
    // soft cel shade on the lower / back edge (single band, like the world's toon ramp)
    g.save(); spline(g, headPts(B)); g.clip(); g.globalCompositeOperation = 'multiply';
    g.beginPath(); g.ellipse(B.headW * 0.1, top + hh * 0.38, B.headW * 0.52, hh * 0.6, 0, 0, Math.PI * 2); g.rect(-B.headW, -hh, B.headW * 2, hh * 2);
    g.fillStyle = mix('#ffffff', '#e2cfa8', 0.55); g.fill('evenodd'); g.restore();
    spline(g, headPts(B)); ink(g, B.ink);
    hairCap(g, B, L, view);
    if (view === 'side') ear(g, B, L, -B.headW * 0.12, ey, -1, skin);   // profile: one ear just behind the centre, over the skull
    hairOuter(g, B, L, view, false);
  });
}

// ---------- face layers (anchor = head centre; x in screen space, the figure slides / compresses them with the 3/4 turn) ----------
const FW = (B: SB) => B.headW * 1.4, FH = (B: SB) => B.headH * 1.1;
const fy = (B: SB, u: number) => -B.headH / 2 + u * B.headH;
type EyeSpec = {x: number; y: number; rx: number; ry: number};
export function eyeSpecs(B: SB, kind: EyeK, mismatch: number): [EyeSpec, EyeSpec] {
  const F = B.face, avgW = (F.eyeL.rw + F.eyeR.rw) / 2, avgH = (F.eyeL.rh + F.eyeR.rh) / 2, k = Math.max(0, Math.min(1, mismatch));
  const one = (e: typeof F.eyeL): EyeSpec => ({x: e.x * B.headW, y: fy(B, e.y), rx: (avgW + (e.rw - avgW) * k) * B.headW, ry: (avgH + (e.rh - avgH) * k) * B.headH});
  const a = one(F.eyeL), b = one(F.eyeR);
  const sc = (e: EyeSpec, sx: number, sy = sx): EyeSpec => ({...e, rx: e.rx * sx, ry: e.ry * sy});
  if (kind === 'wide') return [sc(a, 1.45), sc(b, 1.15)];
  if (kind === 'squint') return [sc(a, 1, 0.8), sc(b, 1, 0.8)];
  if (kind === 'confused') return [sc(a, 1.25), sc(b, 0.95, 0.75)];
  return [a, b];
}
export const PUPIL_KINDS = new Set<EyeK>(['round', 'wide', 'half', 'squint', 'confused', 'tired', 'side', 'wink']);
/** eye whites + outlines (or closed-eye strokes). Pupils are separate discs (figure.ts) so the gaze moves without repainting. */
export function eyesTex(B: SB, kind: EyeK, mismatch: number): HTex {
  const w = FW(B), h = FH(B);
  return mk(`eyes|${B.look.build}|${kind}|${mismatch}|${B.headW.toFixed(4)}`, w, h, w / 2, h / 2, PPM.face, (g) => {
    const [a, b] = eyeSpecs(B, kind, mismatch), lw = B.inkThin * 1.25;
    const open = (e: EyeSpec, s: number) => {
      ell(g, e.x, e.y, e.rx, e.ry); fillInk(g, PAL.white, lw);
      if (B.face.lashes) for (let i = 0; i < 3; i++) {   // three lashes on the outer-top quarter
        const ang = -Math.PI / 2 + s * (0.55 + i * 0.32), px = e.x + Math.cos(ang) * e.rx, py = e.y + Math.sin(ang) * e.ry;
        line(g, [[px, py], [px + Math.cos(ang) * e.rx * 0.45, py + Math.sin(ang) * e.ry * 0.45]]); ink(g, lw * 0.8);
      }
    };
    const closed = (e: EyeSpec, up: boolean) => { g.beginPath(); g.ellipse(e.x, e.y + (up ? e.ry * 0.25 : -e.ry * 0.1), e.rx, e.ry * 0.55, 0, up ? Math.PI * 1.1 : Math.PI * 0.1, up ? Math.PI * 1.9 : Math.PI * 0.9); ink(g, lw * 1.3); };
    switch (kind) {
      case 'happy': closed(a, true); closed(b, true); break;
      case 'blink': closed(a, false); closed(b, false); break;
      case 'wink': open(a, -1); closed(b, true); break;
      case 'cry': for (const [e, s] of [[a, -1], [b, 1]] as [EyeSpec, number][]) { line(g, [[e.x + s * e.rx, e.y - e.ry * 0.55], [e.x - s * e.rx * 0.6, e.y], [e.x + s * e.rx, e.y + e.ry * 0.5]]); ink(g, lw * 1.4); } break;
      case 'heart': for (const e of [a, b]) { const r = e.rx * 0.95; g.beginPath(); g.moveTo(e.x, e.y + r);
        g.bezierCurveTo(e.x - r * 1.6, e.y - r * 0.2, e.x - r * 0.7, e.y - r * 1.4, e.x, e.y - r * 0.45); g.bezierCurveTo(e.x + r * 0.7, e.y - r * 1.4, e.x + r * 1.6, e.y - r * 0.2, e.x, e.y + r); fillInk(g, '#e0454f', lw); } break;
      default: open(a, -1); open(b, 1);
    }
  });
}
/** eyelids drawn over the pupils (half-closed, squint, tired, confused); null when the eye kind has none */
export function lidsTex(B: SB, kind: EyeK, mismatch: number, skin: string): HTex | null {
  if (!['half', 'squint', 'tired', 'confused'].includes(kind)) return null;
  const w = FW(B), h = FH(B);
  return mk(`lids|${B.look.build}|${kind}|${mismatch}|${skin}|${B.headW.toFixed(4)}`, w, h, w / 2, h / 2, PPM.face, (g) => {
    const [a, b] = eyeSpecs(B, kind, mismatch), lw = B.inkThin * 1.25;
    const lid = (e: EyeSpec, s: number, cover: number, slant: number, bottom = 0) => {
      g.save(); ell(g, e.x, e.y, e.rx * 1.02, e.ry * 1.02); g.clip();
      const yl = e.y - e.ry + 2 * e.ry * cover;
      g.beginPath(); g.moveTo(e.x - e.rx * 1.2, yl + s * slant * e.ry); g.lineTo(e.x + e.rx * 1.2, yl - s * slant * e.ry); g.lineTo(e.x + e.rx * 1.2, e.y - e.ry * 1.3); g.lineTo(e.x - e.rx * 1.2, e.y - e.ry * 1.3); g.closePath();
      g.fillStyle = skin; g.fill();
      line(g, [[e.x - e.rx * 1.2, yl + s * slant * e.ry], [e.x + e.rx * 1.2, yl - s * slant * e.ry]]); ink(g, lw * 1.2);
      if (bottom > 0) { const yb = e.y + e.ry - 2 * e.ry * bottom; g.beginPath(); g.rect(e.x - e.rx * 1.2, yb, e.rx * 2.4, e.ry * 1.3); g.fillStyle = skin; g.fill(); line(g, [[e.x - e.rx * 1.2, yb], [e.x + e.rx * 1.2, yb]]); ink(g, lw); }
      g.restore(); ell(g, e.x, e.y, e.rx, e.ry); ink(g, lw);
    };
    if (kind === 'half') { lid(a, -1, 0.5, 0.05); lid(b, 1, 0.5, 0.05); }
    if (kind === 'squint') { lid(a, -1, 0.38, -0.25, 0.22); lid(b, 1, 0.38, -0.25, 0.22); }
    if (kind === 'tired') { lid(a, -1, 0.6, 0.15); lid(b, 1, 0.6, 0.15);
      for (const e of [a, b]) { g.beginPath(); g.ellipse(e.x, e.y + e.ry * 1.05, e.rx * 0.8, e.ry * 0.3, 0, Math.PI * 0.15, Math.PI * 0.85); ink(g, lw * 0.7); } }
    if (kind === 'confused') lid(b, 1, 0.42, -0.1);
  });
}
export function browsTex(B: SB, kind: BrowK): HTex | null {
  if (kind === 'none') return null;
  const w = FW(B), h = FH(B);
  return mk(`brows|${B.look.build}|${kind}|${B.headW.toFixed(4)}`, w, h, w / 2, h / 2, PPM.face, (g) => {
    const [a, b] = eyeSpecs(B, 'round', 1), up = B.face.browUp * B.headH, lw = B.inkThin * (B.face.lashes ? 1.3 : 1.7);
    // per eye: [outer dy, inner dy, arch] (+dy = down); s = -1 left eye, +1 right eye
    const D: Record<Exclude<BrowK, 'none'>, [[number, number, number], [number, number, number]]> = {
      flat: [[0, 0, 0.25], [0, 0, 0.25]], raised: [[-0.5, -0.6, 0.5], [-0.5, -0.6, 0.5]], worried: [[0.25, -0.45, 0.15], [0.25, -0.45, 0.15]],
      angry: [[-0.35, 0.45, -0.05], [-0.35, 0.45, -0.05]], sly: [[-0.35, 0.05, 0.3], [0.15, 0.25, 0.05]], confused: [[-0.7, -0.5, 0.6], [0.1, 0.3, -0.1]],
      sad: [[0.4, -0.55, 0.1], [0.4, -0.55, 0.1]],
    };
    const d = D[kind];
    for (const [e, s, q] of [[a, -1, d[0]], [b, 1, d[1]]] as [EyeSpec, number, [number, number, number]][]) {
      const y0 = e.y - e.ry - up, ox = e.x + s * e.rx * 1.05, ix = e.x - s * e.rx * 0.8, k = up * 0.9;
      g.beginPath(); g.moveTo(ox, y0 + q[0] * k); g.quadraticCurveTo((ox + ix) / 2, y0 - q[2] * k + (q[0] + q[1]) * k * 0.5, ix, y0 + q[1] * k); ink(g, lw);
    }
  });
}
export function noseTex(B: SB): HTex {
  const L = B.look, w = FW(B), h = FH(B);
  return mk(`nose|${lookKey(L)}`, w, h, w / 2, h / 2, PPM.face, (g) => {
    const n = B.face.nose, x = n.x * B.headW, y = fy(B, n.y), rx = n.rw * B.headW, ry = n.rh * B.headH;
    if (L.mustache) { g.beginPath(); g.moveTo(x - rx * 2.0, y + ry * 1.1); g.bezierCurveTo(x - rx * 1.4, y + ry * 0.2, x - rx * 0.4, y + ry * 0.5, x, y + ry * 0.75);
      g.bezierCurveTo(x + rx * 0.4, y + ry * 0.5, x + rx * 1.4, y + ry * 0.2, x + rx * 2.0, y + ry * 1.1); g.bezierCurveTo(x + rx, y + ry * 1.5, x - rx, y + ry * 1.5, x - rx * 2.0, y + ry * 1.1);
      fillInk(g, L.mustache, B.inkThin); }
    if (n.kind === 'bulb') {
      ell(g, x, y, rx, ry, 0.12); fillInk(g, L.nose, B.inkThin * 1.4);
      ell(g, x - rx * 0.35, y - ry * 0.35, rx * 0.28, ry * 0.18, -0.5); g.fillStyle = PAL.noseHi; g.fill();
      g.beginPath(); g.arc(x + rx * 0.35, y + ry * 0.45, rx * 0.22, Math.PI * 0.1, Math.PI * 0.8); ink(g, B.inkThin * 0.7);
    } else {
      ell(g, x, y, rx, ry); fillInk(g, L.nose, B.inkThin * 1.1);
      ell(g, x - rx * 0.3, y - ry * 0.3, rx * 0.3, ry * 0.22, -0.5); g.fillStyle = PAL.noseHi; g.fill();
    }
  });
}
/** mouth for an expression or a talking viseme; female builds get plum lips on closed mouths */
export function mouthTex(B: SB, kind: MouthK | `v${Vis}`): HTex {
  const L = B.look, w = FW(B), h = FH(B), lips = B.face.lips;
  return mk(`mouth|${L.build}|${kind}|${lips ? L.outfit.band : ''}|${B.headW.toFixed(4)}`, w, h, w / 2, h / 2, PPM.face, (g) => {
    const M = B.face.mouth, x = M.x * B.headW, y = fy(B, M.y), mw = M.w * B.headW / 2, lw = B.inkThin * 1.3, lipC = PAL.lips;
    const openShape = (top: number, bot: number, wid: number, teeth: 'top' | 'gap' | 'grid' | 'none', tongue: boolean, wob = 0) => {
      const P: V2[] = [[x - wid, y + top * 0.3], [x - wid * 0.55, y - top], [x + wid * 0.55, y - top], [x + wid, y + top * 0.3], [x + wid * 0.6, y + bot], [x - wid * 0.6, y + bot]];
      if (wob) { P[4][1] += wob; P[5][1] -= wob * 0.5; }
      spline(g, P); g.fillStyle = PAL.mouth; g.fill();
      g.save(); spline(g, P); g.clip();
      if (tongue) { ell(g, x + wid * 0.1, y + bot, wid * 0.55, (bot + top) * 0.35); g.fillStyle = PAL.tongue; g.fill(); }
      g.fillStyle = PAL.white; g.strokeStyle = PAL.ink; g.lineWidth = lw * 0.6;
      if (teeth === 'top' || teeth === 'gap') { const tw = wid * 0.32; for (const i of teeth === 'gap' ? [-1.1, 0.25] : [-1, 0]) { g.beginPath(); g.rect(x + i * tw, y - top - 0.01, tw * 0.9, top * 0.75 + 0.01); g.fill(); g.stroke(); } }
      if (teeth === 'grid') { g.beginPath(); g.rect(x - wid, y - top, wid * 2, top + bot); g.fill(); for (let i = -2; i <= 2; i++) { line(g, [[x + i * wid * 0.33, y - top], [x + i * wid * 0.33, y + bot]]); g.stroke(); } line(g, [[x - wid, y + (bot - top) * 0.5], [x + wid, y + (bot - top) * 0.5]]); g.stroke(); }
      g.restore(); spline(g, P); ink(g, lw, lips ? lipC : PAL.ink);
    };
    const stroke = (P: V2[], width = lw) => { spline(g, P, false); ink(g, width); };
    const closedLips = (P: V2[], th: number) => {
      if (!lips) { stroke(P); return; }
      const T = P.map(([a, b]) => [a, b - th] as V2), Bt = P.map(([a, b]) => [a, b + th] as V2).reverse();
      spline(g, [...T, ...Bt]); fillInk(g, lipC, lw * 0.6); stroke(P, lw * 0.7);
    };
    const k = mw;
    switch (kind) {
      case 'flat': case 'vM': closedLips([[x - k * 0.75, y + k * 0.06], [x - k * 0.2, y - k * 0.02], [x + k * 0.3, y], [x + k * 0.75, y + k * 0.08]], k * 0.12); break;
      case 'nervous': closedLips([[x - k * 0.75, y + k * 0.05], [x - k * 0.35, y - k * 0.06], [x, y + k * 0.05], [x + k * 0.35, y - k * 0.06], [x + k * 0.75, y + k * 0.05]], k * 0.1); break;
      case 'smile': closedLips([[x - k * 0.95, y - k * 0.2], [x - k * 0.4, y + k * 0.15], [x + k * 0.4, y + k * 0.15], [x + k * 0.95, y - k * 0.2]], k * 0.12); break;
      case 'smirk': closedLips([[x - k * 0.7, y + k * 0.1], [x, y + k * 0.1], [x + k * 0.6, y - k * 0.05], [x + k * 0.95, y - k * 0.3]], k * 0.12); break;
      case 'frown': closedLips([[x - k * 0.8, y + k * 0.22], [x - k * 0.3, y - k * 0.08], [x + k * 0.3, y - k * 0.08], [x + k * 0.8, y + k * 0.22]], k * 0.12); break;
      case 'wavy': stroke([[x - k * 0.8, y], [x - k * 0.45, y - k * 0.14], [x - k * 0.1, y + k * 0.1], [x + k * 0.25, y - k * 0.14], [x + k * 0.55, y + k * 0.1], [x + k * 0.85, y - k * 0.05]]); break;
      case 'o': case 'pucker': ell(g, x, y + k * 0.05, k * (kind === 'o' ? 0.3 : 0.2), k * (kind === 'o' ? 0.38 : 0.22)); fillInk(g, kind === 'o' ? PAL.mouth : (lips ? lipC : PAL.mouth), lw); break;
      case 'grin': openShape(k * 0.12, k * 0.85, k * 1.25, 'gap', true); break;               // sheet: gap-tooth grin
      case 'laugh': openShape(k * 0.2, k * 1.05, k * 1.15, 'top', true); break;
      case 'shockO': openShape(k * 0.55, k * 1.15, k * 0.6, 'top', true); break;              // sheet: tall O with top teeth
      case 'grit': openShape(k * 0.3, k * 0.45, k * 1.0, 'grid', false); break;              // sheet: gritted teeth
      case 'cry': openShape(k * 0.2, k * 0.8, k * 0.9, 'top', true, k * 0.25); break;        // sheet: wobbly open cry
      case 'tongue': stroke([[x - k * 0.8, y], [x - k * 0.3, y - k * 0.1], [x + k * 0.2, y + k * 0.05], [x + k * 0.8, y - k * 0.05]]);
        g.beginPath(); g.moveTo(x - k * 0.05, y - k * 0.02); g.quadraticCurveTo(x + k * 0.1, y + k * 0.75, x + k * 0.4, y); fillInk(g, PAL.tongue, lw * 0.8); break;
      case 'vA': openShape(k * 0.18, k * 0.6, k * 0.6, 'top', true); break;
      case 'vE': openShape(k * 0.12, k * 0.3, k * 0.85, 'top', false); break;
      case 'vO': openShape(k * 0.35, k * 0.55, k * 0.38, 'none', true); break;
    }
  });
}
export function glassesTex(B: SB): HTex | null {
  const L = B.look; if (!L.glasses) return null;
  const w = FW(B), h = FH(B);
  return mk(`glasses|${lookKey(L)}`, w, h, w / 2, h / 2, PPM.face, (g) => {
    const [a, b] = eyeSpecs(B, 'round', 0), col = L.glasses!.color, fw = 0.011, kind = L.glasses!.kind;
    const lens = (e: EyeSpec, s: number) => {
      const rx = Math.max(e.rx * 1.9, B.headW * 0.2), ry = Math.max(e.ry * 1.7, B.headH * 0.095), cx = e.x + s * B.headW * 0.02;
      g.beginPath();
      if (kind === 'cateye') {   // sheet: teal cat-eye frames, outer corners swept up into points
        g.moveTo(cx - s * rx * 0.85, cy(e) - ry * 0.55);
        g.quadraticCurveTo(cx, cy(e) - ry * 1.05, cx + s * rx * 1.25, cy(e) - ry * 1.15);
        g.quadraticCurveTo(cx + s * rx * 1.05, cy(e) + ry * 0.6, cx + s * rx * 0.2, cy(e) + ry * 0.9);
        g.quadraticCurveTo(cx - s * rx * 0.8, cy(e) + ry * 0.9, cx - s * rx * 0.85, cy(e) - ry * 0.55);
      } else if (kind === 'round') g.ellipse(cx, cy(e), rx * 0.85, rx * 0.85, 0, 0, Math.PI * 2);
      else g.roundRect(cx - rx, cy(e) - ry * 0.8, rx * 2, ry * 1.6, ry * 0.35);
      g.closePath(); ink(g, fw + B.inkThin * 1.6); ink(g, fw, col);
      return cx - s * rx * 0.85;
    };
    const cy = (e: EyeSpec) => e.y + B.headH * 0.01;
    const i0 = lens(a, -1), i1 = lens(b, 1), yb = cy(a) - B.headH * 0.03;
    g.beginPath(); g.moveTo(i0, yb); g.quadraticCurveTo((i0 + i1) / 2, yb - B.headH * 0.04, i1, yb); ink(g, fw * 0.7 + B.inkThin * 1.4); ink(g, fw * 0.7, col);
  });
}
/** expression extras (tears, shock lines, anger vein, sweat, blush, stink); variant 0/1 alternates for a little life */
export function extraTex(B: SB, kind: ExtraK, variant: number): HTex {
  const w = B.headW * 2.2, h = B.headH * 1.8;
  return mk(`extra|${B.look.build}|${kind}|${variant}|${B.headW.toFixed(4)}`, w, h, w / 2, h / 2, PPM.face, (g) => {
    const [a, b] = eyeSpecs(B, 'round', 1), hw = B.headW / 2, hh = B.headH, top = -hh / 2, lw = B.inkThin;
    if (kind === 'tears') for (const [e, s] of [[a, -1], [b, 1]] as [EyeSpec, number][]) {   // sheet: streams pouring down the cheeks
      const x0 = e.x + s * e.rx * 0.2, y0 = e.y + e.ry * 0.5, wob = variant ? 0.006 : -0.006, wd = e.rx * 0.55;
      g.beginPath(); g.moveTo(x0 - wd, y0); g.bezierCurveTo(x0 - wd + wob, y0 + hh * 0.2, x0 - wd * 1.3 - wob, y0 + hh * 0.38, x0 - wd * 0.6, y0 + hh * 0.5);
      g.lineTo(x0 + wd * 1.1, y0 + hh * 0.5); g.bezierCurveTo(x0 + wd * 1.4 + wob, y0 + hh * 0.36, x0 + wd - wob, y0 + hh * 0.2, x0 + wd, y0); g.closePath(); fillInk(g, PAL.tear, lw);
      for (let i = 0; i < 2; i++) { const dx = s * (e.rx * 1.6 + i * 0.03 + variant * 0.012), dy = -e.ry * (0.6 + i * 0.5) + variant * 0.01;
        g.beginPath(); g.moveTo(e.x + dx, e.y + dy - 0.012); g.quadraticCurveTo(e.x + dx + 0.009, e.y + dy + 0.004, e.x + dx, e.y + dy + 0.008); g.quadraticCurveTo(e.x + dx - 0.009, e.y + dy + 0.004, e.x + dx, e.y + dy - 0.012); fillInk(g, PAL.tear, lw * 0.7); }
    }
    if (kind === 'shockLines') for (let i = 0; i < 6; i++) {   // sheet: short jagged lines around the head
      const s = i < 3 ? -1 : 1, j = i % 3, ang = -0.25 - j * 0.38 + (variant ? 0.08 : 0), r0 = hw * 1.25, r1 = r0 + 0.04;
      const cx = 0, cy = top + hh * 0.35, px = (r: number) => cx + s * Math.cos(ang) * r, py = (r: number) => cy + Math.sin(ang) * r * 1.2;
      line(g, [[px(r0), py(r0)], [px((r0 + r1) / 2) + 0.006, py((r0 + r1) / 2)], [px(r1), py(r1)]]); ink(g, lw * 1.2);
    }
    if (kind === 'vein') { const x = hw * 0.45, y = top + hh * 0.2, r = 0.022 * (variant ? 1.1 : 1);   // anger vein (cross of four arcs)
      for (let q = 0; q < 4; q++) { const ang = q * Math.PI / 2 + Math.PI / 4; g.beginPath(); g.arc(x + Math.cos(ang) * r * 1.1, y + Math.sin(ang) * r * 1.1, r * 0.7, ang + Math.PI * 0.6, ang + Math.PI * 1.4); ink(g, lw * 1.5, '#a5242c'); } }
    if (kind === 'sweat') { const x = hw * 0.85, y = top + hh * (0.3 + variant * 0.04);
      g.beginPath(); g.moveTo(x, y - 0.02); g.quadraticCurveTo(x + 0.014, y + 0.006, x, y + 0.014); g.quadraticCurveTo(x - 0.014, y + 0.006, x, y - 0.02); fillInk(g, PAL.tear, lw * 0.8); }
    if (kind === 'blush') for (const e of [a, b]) { ell(g, e.x, e.y + e.ry * 2.1, e.rx * 1.2, e.ry * 0.5); g.fillStyle = PAL.blush; g.fill();
      for (let i = -1; i <= 1; i++) { line(g, [[e.x + i * e.rx * 0.5 - 0.004, e.y + e.ry * 2.35], [e.x + i * e.rx * 0.5 + 0.004, e.y + e.ry * 1.85]]); ink(g, lw * 0.6, '#c8604c'); } }
    if (kind === 'stink') for (let i = 0; i < 3; i++) { const x = -hw * 0.6 + i * hw * 0.6, y = top - 0.02 - variant * 0.01;
      g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 0.015, y - 0.02, x - 0.015, y - 0.04, x, y - 0.06); ink(g, lw, '#7a9a4a'); }
  });
}

// ---------- body ----------
/** torso card. Anchor = hip centre; the torso runs from the hip line (y = 0) up to the neck (y = -torsoH). */
export function torsoTex(B: SB, view: HView): HTex {
  const L = B.look, O = L.outfit, th = B.torsoH, sideK = view === 'side' ? 0.8 : 1;
  const [w0, w1, w2] = B.torsoW.map((v) => v * sideK), dressDrop = O.kind === 'dress' ? 0.13 : 0;
  const W = Math.max(w1, w2) * 1.35 + 0.04, up = th + 0.03, down = 0.05 + dressDrop;
  return mk(`torso|${lookKey(L)}|${view}`, W, up + down, W / 2, up, PPM.body, (g) => {
    const flare = B.torsoShape === 'flare' || O.kind === 'dress' || O.kind === 'top';
    const fwd = view === 'side' ? 0.012 : 0;
    const P: V2[] = flare
      ? [[-w0 / 2 + fwd, -th], [w0 / 2 + fwd, -th], [w1 / 2 + fwd * 0.5, -th * 0.5], [w2 / 2, 0.02 + dressDrop], [0, 0.03 + dressDrop], [-w2 / 2, 0.02 + dressDrop], [-w1 / 2 + fwd * 0.5, -th * 0.5]]
      : [[-w0 / 2 + fwd, -th * 0.98], [0 + fwd, -th * 1.02], [w0 / 2 + fwd, -th * 0.98], [w1 / 2 + fwd * 0.6, -th * 0.45], [w2 / 2, -0.005], [w2 * 0.3, 0.025], [-w2 * 0.3, 0.025], [-w2 / 2, -0.005], [-w1 / 2 + fwd * 0.6, -th * 0.45]];
    const path = () => spline(g, P);
    path(); g.fillStyle = O.main; g.fill();
    g.save(); path(); g.clip();
    // cel band on the lower / back side
    g.globalCompositeOperation = 'multiply'; g.beginPath(); g.ellipse(-w1 * 0.55, 0, w1 * 0.5, th * 0.9, 0.3, 0, Math.PI * 2); g.fillStyle = '#e3d5cf'; g.fill();
    g.globalCompositeOperation = 'source-over';
    const front = view !== 'back', bw = B.inkThin;
    if (front && (O.kind === 'vest' || O.kind === 'suit')) {   // white shirt V + buttons / lapels
      const vx = w0 * 0.42, vy = -th * 0.42;
      g.beginPath(); g.moveTo(-vx + fwd, -th - 0.01); g.lineTo(fwd, vy); g.lineTo(vx + fwd, -th - 0.01); g.closePath(); fillInk(g, O.second, bw);
      line(g, [[fwd, vy], [fwd * 0.5, 0]]); ink(g, bw * 0.8);
      for (let i = 0; i < 3; i++) { ell(g, fwd + 0.008, vy + 0.025 + i * (Math.abs(vy) - 0.03) / 3, 0.0055, 0.0055); fillInk(g, shade(O.main, 0.75), bw * 0.5); }
      if (O.kind === 'suit') for (const s of [-1, 1]) { line(g, [[s * vx * 1.05 + fwd, -th], [s * vx * 0.25 + fwd, vy - 0.005], [s * w1 * 0.36 + fwd, -th * 0.55]]); ink(g, bw * 0.9); }
    }
    if (front && (O.kind === 'tee' || O.kind === 'sweater')) { g.beginPath(); g.ellipse(fwd, -th, w0 * 0.3, th * 0.12, 0, 0, Math.PI); fillInk(g, O.kind === 'tee' ? L.skin : shade(O.main, 0.85), bw); }
    if (front && (O.kind === 'top' || O.kind === 'dress')) { line(g, [[fwd, -th], [fwd, -th * 0.55]]); ink(g, bw * 0.7); }
    // waistband / hem band
    const by = O.kind === 'dress' ? -0.015 : (flare ? 0.02 + dressDrop - B.bandH : -B.bandH * 0.7);
    g.beginPath(); g.rect(-W, by, W * 2, O.kind === 'dress' ? B.bandH * 0.8 : B.bandH * 2); g.fillStyle = O.band; g.fill();
    line(g, [[-W, by], [W, by]]); ink(g, bw * 0.9);
    if (O.kind === 'sweater') for (let i = -6; i <= 6; i++) { line(g, [[i * w2 * 0.08, by], [i * w2 * 0.08, by + B.bandH * 2]]); ink(g, bw * 0.4, shade(O.band, 0.7)); }
    if (O.kind === 'dress') { g.strokeStyle = shade(O.main, 0.8); g.lineWidth = bw * 0.6; for (const s of [-0.5, 0, 0.5]) { line(g, [[s * w1 * 0.4, 0.0], [s * w2 * 0.55, 0.02 + dressDrop]]); g.stroke(); } }
    g.restore();
    path(); ink(g, B.ink);
  });
}
/** bow tie / long tie / pointed collar / nothing. Anchor = neck point (top of the torso). */
export function neckTex(B: SB, view: HView): HTex | null {
  const L = B.look, N = L.neck; if (N.kind === 'none' || view === 'back') return null;
  const W = 0.24, up = 0.06, down = N.kind === 'tie' ? B.torsoH * 0.85 : 0.07;
  return mk(`neck|${lookKey(L)}|${view}|${B.torsoH.toFixed(4)}`, W, up + down, W / 2, up, PPM.body, (g) => {
    const lw = B.inkThin * 1.2, fwd = view === 'side' ? 0.02 : 0, sk = view === 'side' ? 0.6 : 1;
    if (N.kind === 'bow') {   // sheet: teal bow tie 0.18 x 0.07 H overlapping the chin
      for (const s of [-1, 1]) {
        g.beginPath(); g.moveTo(fwd, 0); g.bezierCurveTo(fwd + s * 0.03 * sk, -0.04, fwd + s * 0.085 * sk, -0.05, fwd + s * 0.09 * sk, -0.03);
        g.quadraticCurveTo(fwd + s * 0.1 * sk, 0.0, fwd + s * 0.085 * sk, 0.03); g.bezierCurveTo(fwd + s * 0.06 * sk, 0.04, fwd + s * 0.03 * sk, 0.03, fwd, 0); fillInk(g, N.color, lw);
        line(g, [[fwd + s * 0.025 * sk, -0.008], [fwd + s * 0.06 * sk, -0.02]]); ink(g, lw * 0.6); line(g, [[fwd + s * 0.025 * sk, 0.008], [fwd + s * 0.06 * sk, 0.018]]); ink(g, lw * 0.6);
      }
      g.beginPath(); g.roundRect(fwd - 0.018 * sk, -0.02, 0.036 * sk, 0.04, 0.01); fillInk(g, shade(N.color, 0.9), lw);
    }
    if (N.kind === 'tie') {
      g.beginPath(); g.moveTo(fwd - 0.016, -0.005); g.lineTo(fwd + 0.016, -0.005); g.lineTo(fwd + 0.01, 0.022); g.lineTo(fwd - 0.01, 0.022); g.closePath(); fillInk(g, N.color, lw);
      g.beginPath(); g.moveTo(fwd - 0.01, 0.022); g.lineTo(fwd + 0.01, 0.022); g.lineTo(fwd + 0.022, down - 0.03); g.lineTo(fwd, down - 0.01); g.lineTo(fwd - 0.022, down - 0.03); g.closePath(); fillInk(g, N.color, lw);
    }
    if (N.kind === 'collar') {   // sheet: white pointed collar wings
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(fwd, 0.005); g.lineTo(fwd + s * 0.06 * sk, -0.02); g.lineTo(fwd + s * 0.05 * sk, 0.03); g.lineTo(fwd + s * 0.008, 0.045); g.closePath(); fillInk(g, N.color, lw); }
    }
  });
}

// ---------- hands (anchor = wrist; fingers point DOWN, +y in the canvas) ----------
export function handTex(B: SB, kind: HoseHand): HTex {
  const L = B.look, s = B.hand, W = s * 2.2, up = s * 0.35, down = s * 1.25;
  return mk(`hand|${L.skin}|${kind}|${s.toFixed(4)}|${B.inkThin.toFixed(4)}`, W, up + down, W / 2, up, PPM.hand, (g) => {
    const lw = B.inkThin * 1.3, sk = L.skin;
    const finger = (x: number, y: number, ang: number, len: number, wd: number) => {   // capsule finger from (x, y) along ang (0 = down)
      g.save(); g.translate(x, y); g.rotate(-ang); g.beginPath(); g.roundRect(-wd / 2, 0, wd, len, wd / 2); fillInk(g, sk, lw); g.restore();
    };
    const palm = (rx: number, ry: number, cy: number) => { ell(g, 0, cy, rx, ry); fillInk(g, sk, lw); };
    const cuff = () => { g.beginPath(); g.roundRect(-s * 0.2, -s * 0.12, s * 0.4, s * 0.2, s * 0.06); fillInk(g, sk, lw); };
    const fw = s * 0.19, py = s * 0.42;
    switch (kind) {
      case 'open': case 'claw': {   // sheet: big four-finger cartoon hand
        cuff(); finger(-s * 0.3, py, -0.9, s * 0.42, fw);
        const angs = [0.42, 0.14, -0.14, -0.42];
        angs.forEach((a, i) => { const len = s * (i === 1 || i === 2 ? 0.66 : 0.56); if (kind === 'claw') { finger(Math.sin(a) * s * 0.28, py + s * 0.12, a, len * 0.55, fw); finger(Math.sin(a) * s * 0.28 + Math.sin(a) * len * 0.5, py + s * 0.12 + len * 0.48, a - 0.9, len * 0.32, fw * 0.95); } else finger(Math.sin(a) * s * 0.2, py + s * 0.05, a, len, fw); });
        palm(s * 0.36, s * 0.32, py); break;
      }
      case 'relax': case 'tips': {
        cuff(); palm(s * 0.3, s * 0.34, py);
        for (let i = 0; i < 4; i++) finger(-s * 0.2 + i * s * 0.13, py + s * 0.12, kind === 'tips' ? 0.02 : 0.05 - i * 0.03, s * (kind === 'tips' ? 0.55 : 0.42), fw * 0.95);
        finger(-s * 0.3, py - s * 0.05, -0.55, s * 0.35, fw); break;
      }
      case 'fist': case 'point': case 'thumb': case 'gun': {
        cuff();
        if (kind === 'point' || kind === 'gun') finger(s * 0.08, py + s * 0.12, 0, s * 0.7, fw);
        if (kind === 'thumb' || kind === 'gun') finger(-s * 0.22, py - s * 0.02, kind === 'gun' ? -1.9 : -2.6, s * 0.42, fw * 1.05);
        ell(g, 0, py + s * 0.08, s * 0.32, s * 0.3); fillInk(g, sk, lw);
        for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(-s * 0.12 + i * s * 0.12, py + s * 0.3, s * 0.07, 0.2, Math.PI - 0.2); ink(g, lw * 0.7); }
        if (kind === 'fist' || kind === 'point') { g.beginPath(); g.moveTo(-s * 0.3, py); g.quadraticCurveTo(-s * 0.05, py + s * 0.12, s * 0.12, py + s * 0.02); ink(g, lw * 0.8); }
      }
    }
  });
}

// ---------- shoes (anchor = ankle) ----------
export function shoeTex(B: SB, side: boolean): HTex {
  const L = B.look, S = L.shoes, fl = B.footL, fh = B.footH, he = B.heel, W = fl * 1.3, up = fh * 0.6 + 0.02, down = fh * 1.4;
  return mk(`shoe|${lookKey(L)}|${side ? 's' : 'f'}|${fl.toFixed(4)}`, W, up + down, side ? W * 0.35 : W / 2, up, PPM.foot, (g) => {
    const lw = B.inkThin * 1.3, sole = S.kind === 'platform' ? fh * 0.45 : fh * 0.22;
    if (side) {   // profile pointing +x (loafer: long rounded slipper; platform: thick sole + strap)
      const x0 = -he * fl, x1 = (1 - he) * fl, top = S.kind === 'boot' ? -0.05 : -fh * 0.25;
      const P: V2[] = [[x0, fh * 0.75], [x0 - 0.008, fh * 0.2], [x0 + fl * 0.12, top], [x0 + fl * 0.45, -fh * 0.05], [x1 - fl * 0.12, fh * 0.12], [x1, fh * 0.5], [x1 - 0.004, fh * 0.75]];
      spline(g, P); fillInk(g, S.color, lw);
      g.beginPath(); g.rect(x0 - 0.004, fh * 0.75 - sole, x1 - x0 + 0.004, sole); fillInk(g, shade(S.color, 0.78), lw * 0.8);
      if (S.strap) { line(g, [[x0 + fl * 0.32, -fh * 0.02], [x0 + fl * 0.4, fh * 0.45]]); ink(g, lw * 2.4, S.strap); }
      if (S.kind === 'loafer') { g.beginPath(); g.ellipse(x0 + fl * 0.62, fh * 0.15, fl * 0.12, fh * 0.12, 0, Math.PI, Math.PI * 2); ink(g, lw * 0.6); }
    } else {      // front: rounded toe box seen from the front, slightly turned out (mirrored for the left foot)
      const rw = fl * 0.42, cy = fh * 0.38;
      g.beginPath(); g.ellipse(fl * 0.08, cy, rw, fh * 0.5, 0.08, 0, Math.PI * 2); fillInk(g, S.color, lw);
      g.beginPath(); g.rect(fl * 0.08 - rw, cy + fh * 0.5 - sole, rw * 2, sole); fillInk(g, shade(S.color, 0.78), lw * 0.8);
      if (S.strap) { line(g, [[fl * 0.08 - rw * 0.7, cy - fh * 0.1], [fl * 0.08 + rw * 0.7, cy - fh * 0.1]]); ink(g, lw * 2.2, S.strap); }
      g.beginPath(); g.ellipse(fl * 0.02, cy - fh * 0.2, rw * 0.35, fh * 0.12, 0, 0, Math.PI); ink(g, lw * 0.6);
    }
  });
}

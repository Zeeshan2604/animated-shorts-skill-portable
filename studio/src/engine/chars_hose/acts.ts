// HOSE characters: frame-driven animation library. Same act names and joint conventions as the stick rig (chars/rig.tsx) plus the
// emotion acts of the reaction sheets. Deterministic: every pose is a pure function of the frame. Lengths are H units.
// Rubber-hose language: limbs are drawn as one smooth curve through the elbow / knee (figure.ts), so a bent joint reads as a
// curve, never a corner; close-to-body gestures shrink the arm (stL / stR < 1) instead of folding it into a wing.
import * as THREE from 'three';
import {MOTION} from './design';
import {sb, drop, rot, type SB, type HView, type Arm, type Leg, type V3} from './body';
import {HOSE_EXPR, resolveHoseExpr, resolveHand, type HoseExpr, type HoseHand, type Vis} from './expr';
import {hoseLook, isHose, type HoseLook, type HoseWho} from './cast';
import {ACT_ALIAS, type HoseOnlyAct} from './names';
import type {HosePersonP} from './types';

export const STICK_ACTS = ['idle', 'walk', 'talk', 'push', 'heavyPush', 'climb', 'holdLantern', 'checkWatch', 'floorSit', 'point', 'cross', 'flex',
  'shrug', 'slump', 'bounce', 'cheer', 'tired', 'tiredWalk', 'wink', 'lookSide', 'think', 'present', 'proud', 'eureka', 'pull', 'hoist', 'wave',
  'stomp', 'drive', 'shout', 'whistle', 'panicJump', 'sprint'] as const;
export type HoseAct = typeof STICK_ACTS[number] | HoseOnlyAct;

export type HosePose = {
  x: number; y: number; sq: number; lean: number; tilt: number; tsy: number; sh: number;
  hd: number; hy: number; turn: number; look: number; lookY: number; brow: number;
  aL: Arm; aR: Arm; lL: Leg; lR: Leg; stL: number; stR: number; hL: HoseHand; hR: HoseHand;
  expr: HoseExpr; vis: Vis; blink: boolean; sweat: number; swing: number; shake: number;
};
const NUM: (keyof HosePose)[] = ['x', 'y', 'sq', 'lean', 'tilt', 'tsy', 'sh', 'hd', 'hy', 'turn', 'look', 'lookY', 'brow', 'stL', 'stR', 'sweat', 'swing', 'shake'];
const base = (): HosePose => ({x: 0, y: 0, sq: 1, lean: 0, tilt: 0, tsy: 1, sh: 0, hd: 0, hy: 0, turn: 0, look: 0, lookY: 0, brow: 0,
  aL: [0.1, 0.1, 0], aR: [0.1, 0.1, 0], lL: [0.03, 0, 0, 0], lR: [0.03, 0, 0, 0], stL: 1, stR: 1, hL: 'relax', hR: 'relax',
  expr: 'neutral', vis: 'M', blink: false, sweat: 0, swing: 0, shake: 0});

// ---------- math ----------
const TAU = Math.PI * 2;
const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (t: number) => { t = cl(t); return t * t * (3 - 2 * t); };
const backOut = (t: number) => { t = cl(t); const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
const hash = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const pos = (x: number) => Math.max(0, x);
const la = <T extends number[]>(x: T, y: T, k: number) => x.map((v, i) => lerp(v, y[i], k)) as T;
function blend(a: HosePose, b: HosePose, k: number): HosePose {
  const o = {...(k < 0.5 ? a : b)} as HosePose;
  for (const n of NUM) (o as unknown as Record<string, number>)[n] = lerp(a[n] as number, b[n] as number, k);
  o.aL = la(a.aL, b.aL, k); o.aR = la(a.aR, b.aR, k); o.lL = la(a.lL, b.lL, k); o.lR = la(a.lR, b.lR, k);
  return o;
}
/** 2-bone IK in the limb's "+x side" frame (same as the stick rig). bend +1 = elbow outward (front view) */
function ik(tx: number, ty: number, sx: number, sy: number, L1: number, L2: number, bend: 1 | -1): [number, number] {
  const dx = tx - sx, dy = ty - sy, d = cl(Math.hypot(dx, dy), Math.abs(L1 - L2) + 1e-3, L1 + L2 - 1e-3);
  const b0 = Math.atan2(dx, -dy);
  const A = Math.acos(cl((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
  const B = Math.acos(cl((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1));
  return [b0 + bend * A, -bend * (Math.PI - B)];
}

type Ctx = {f: number; t: number; lf: number; s: number; view: HView; pace: number; dir: number; pointUp: boolean; B: SB};

/** wrist to a torso-frame target (relative to the hips, +x = this arm's outward side); st shrinks the hose for close gestures */
export function armTo(B: SB, tx: number, ty: number, bend: 1 | -1 = 1, st = 1, side = false): Arm {
  const [a, b] = ik(tx, ty, side ? 0.012 : B.shoulderX, B.shoulderY, B.ua * st, B.fa * st, bend); return [a, b, 0];
}
/** set the wrist so the hand points along an absolute direction (0 = down, PI/2 = outward / forward, PI = up) */
export const aimHand = (a: Arm, abs: number): Arm => [a[0], a[1], abs - a[0] - a[1]];
/** named body targets (wrist positions) for gestures; computed from the build so every person hits their own face */
export function spots(B: SB) {
  const F = B.face, hh = B.headH, hw = B.headW, hand = B.hand;
  const yOf = (u: number) => B.chinY + (1 - u) * hh;               // face layout y (from the top) -> torso frame
  return {
    hip: [B.torsoW[2] / 2 + 0.03, 0.035] as const,
    cheek: [hw * 0.4, yOf(0.62) - hand * 0.55] as const,           // palms on the cheeks (shock)
    chin: [0.02, B.chinY - hand * 0.25] as const,
    eyes: [hw * 0.1, yOf(F.eyeL.y) - hand * 0.62] as const,        // rubbing eyes / facepalm
    temple: [hw * 0.42, yOf(0.25) - hand * 0.5] as const,          // scratching the head
    mouth: [0.03, yOf(F.mouth.y) - hand * 0.55] as const,
    chest: [0.025, B.shoulderY - 0.06] as const,
    belly: [0.01, 0.07] as const,
    ear: [hw * 0.5, yOf(F.ear.y) - hand * 0.5] as const,
  };
}

const blinkAt = (f: number, s: number) => {
  const per = MOTION.blinkMin + Math.floor(hash(s * 3.1) * MOTION.blinkSpread), off = Math.floor(hash(s + 9) * per);
  const ph = (f + off) % per, cyc = Math.floor((f + off) / per);
  return ph < 3 || (hash(cyc * 1.7 + s) > 0.65 && ph >= 6 && ph < 8);
};
function legSide(ph: number, amp: number, knee = 1): Leg {
  const th = amp * Math.sin(ph), sw = pos(Math.cos(ph));
  return [th, -(0.06 + knee * sw * sw), -0.45 * pos(-Math.sin(ph)) * pos(Math.cos(ph) + 0.2), 0];
}
const legFront = (ph: number, lift = 0.32): Leg => [0.035, 0, 0, lift * Math.pow(pos(Math.cos(ph)), 2)];

function idle(c: Ctx): HosePose {
  const p = base(), t = c.t, s = c.s;
  const br = Math.sin((TAU * t) / MOTION.breath + s), ws = Math.sin((TAU * t) / 6.4 + s * 2.3);
  p.tsy = 1 + 0.016 * br; p.sh = 0.004 * br; p.hy = 0.003 * br;
  p.x = 0.008 * ws; p.tilt = -0.02 * ws; p.hd = 0.03 * Math.sin((TAU * t) / 4.7 + s * 1.7) + 0.02 * ws;
  const lg = Math.sin((TAU * t) / MOTION.breath + s - 0.7);       // arms follow the breath with a lag (overlap)
  p.aL = [0.1 + 0.02 * lg, 0.12 + 0.03 * lg, 0.05]; p.aR = [0.1 + 0.02 * lg, 0.12 + 0.03 * lg, 0.05];
  p.lL = [0.03, 0, 0, 0.03 * pos(ws)]; p.lR = [0.03, 0, 0, 0.03 * pos(-ws)];
  if (c.view === 'side') { p.lL = [0.06, -0.08, 0, 0]; p.lR = [-0.05 + 0.02 * ws, -0.05, 0, 0]; p.aL = [-0.1, 0.2, 0]; p.aR = [0.06 + 0.02 * lg, 0.22, 0]; }
  const g = Math.floor((c.f + s * 40) / 70); p.look = (hash(g + s) - 0.5) * 0.8 * (hash(g * 3 + s) > 0.5 ? 1 : 0);
  p.blink = blinkAt(c.f, s);
  return p;
}
function walk(c: Ctx, amp = 1, pace = c.pace): HosePose {
  const p = idle(c), ph = TAU * pace * c.t + c.s * 2;
  p.look = 0;
  if (c.view === 'side') {
    p.lR = legSide(ph, MOTION.walkSwing * amp); p.lL = legSide(ph + Math.PI, MOTION.walkSwing * amp);
    p.aR = [-0.6 * amp * Math.sin(ph - 0.3), 0.25 + 0.5 * pos(-Math.sin(ph - 0.7)), 0.1];
    p.aL = [0.6 * amp * Math.sin(ph - 0.3), 0.25 + 0.5 * pos(Math.sin(ph - 0.7)), 0.1];
    p.lean = 0.06 * amp; p.hd = -0.04 * Math.sin(2 * ph - 0.9);
    p.y = MOTION.walkBob * amp * (1 + Math.cos(2 * ph));
  } else {
    p.lR = legFront(ph, 0.32 * amp); p.lL = legFront(ph + Math.PI, 0.32 * amp);
    p.x = 0.016 * Math.sin(ph); p.tilt = -0.04 * Math.sin(ph);
    p.aR = [0.14 + 0.09 * Math.sin(ph - 0.3), 0.25 + 0.22 * Math.sin(ph + 0.2), 0.05]; p.aL = [0.14 - 0.09 * Math.sin(ph - 0.3), 0.25 - 0.22 * Math.sin(ph + 0.2), 0.05];
    p.hd = 0.05 * Math.sin(ph - 0.6);
    p.y = MOTION.walkBobFront * amp * (1 + Math.cos(2 * ph));
  }
  p.sq = 1 + 0.02 * amp * Math.cos(2 * ph - 0.4);   // rubber: stretch on the way up, squash on contact
  p.hy = -0.005 * Math.cos(2 * ph - 0.8);           // head lags the body bob (follow-through)
  p.tsy = 1 + 0.02 * Math.cos(2 * ph + 0.4);
  return p;
}
function run(c: Ctx): HosePose {
  const pace = c.pace * MOTION.runPace / MOTION.pace, p = walk(c, 1.3, pace), ph = TAU * pace * c.t + c.s * 2;
  if (c.view === 'side') {
    p.lean = 0.32;
    p.lR = legSide(ph, MOTION.runSwing, 1.5); p.lL = legSide(ph + Math.PI, MOTION.runSwing, 1.5);
    p.aR = [-1.0 * Math.sin(ph), 1.5, 0.2]; p.aL = [1.0 * Math.sin(ph), 1.5, 0.2];
    p.hd = -0.06 - 0.04 * Math.sin(2 * ph);
  } else {
    p.lR = [0.2 * Math.sin(ph), 0, 0, 0.5 * pos(Math.sin(ph))]; p.lL = [0.2 * Math.sin(ph + Math.PI), 0, 0, 0.5 * pos(Math.sin(ph + Math.PI))];
    p.aR = [0.5 + 0.6 * Math.sin(ph), 1.4, 0]; p.aL = [0.5 - 0.6 * Math.sin(ph), 1.4, 0];
    p.tilt = 0.08 * Math.sin(ph);
  }
  p.y = 0.04 * Math.abs(Math.sin(ph)); p.sq = 1 + 0.06 * Math.abs(Math.sin(ph));
  p.hL = p.hR = 'fist'; p.sweat = 1;
  return p;
}
const ACTS: Record<HoseAct, (c: Ctx) => HosePose> = {
  idle,
  walk: (c) => walk(c),
  sprint: run,
  run,
  talk: (c) => {
    const p = idle(c), Bk = 16, q = c.f + c.s * 7, bi = Math.floor(q / Bk), bt = (q % Bk) / Bk;
    const G: [number, number][] = [[0.4, 1.3], [0.7, 1.75], [0.3, 0.85], [0.55, 1.1], [0.85, 2.0], [0.45, 1.55]];
    const g0 = G[Math.floor(hash(bi - 1 + c.s) * G.length)], g1 = G[Math.floor(hash(bi + c.s) * G.length)], e = backOut(bt * 2.4);
    p.aR = [lerp(g0[0], g1[0], e), lerp(g0[1], g1[1], e), 0.3]; p.hR = 'open'; p.stR = 0.85;
    const h2 = Math.sin(q * 0.11), S = spots(c.B);
    if (h2 > 0.3) { p.aL = aimHand(armTo(c.B, S.hip[0], S.hip[1], 1, 0.72), Math.PI * 0.62); p.hL = 'relax'; p.stL = 0.72; }
    else { p.aL = [0.25 + 0.15 * pos(Math.sin(q * 0.17)), 0.6 + 0.6 * pos(Math.sin(q * 0.17)), 0.2]; p.hL = 'open'; }
    p.tilt += 0.02 * Math.sin(q * 0.09);
    return p;
  },
  push: (c) => {
    const p = walk(c, 0.9);
    if (c.view === 'side') { p.aR = [1.45, -0.15, 0.25]; p.aL = [1.4, -0.1, 0.25]; p.lean = 0.14; }
    else { p.aR = armTo(c.B, 0.06, c.B.shoulderY - 0.05, 1, 0.8); p.aL = armTo(c.B, 0.06, c.B.shoulderY - 0.05, 1, 0.8); p.stL = p.stR = 0.8; }
    p.hd *= 0.6; p.hR = p.hL = 'fist'; return p;
  },
  heavyPush: (c) => {
    const p = idle(c), strain = Math.sin(c.t * 14 + c.s), heave = Math.sin(c.t * 4.2 + c.s);
    p.lean = 0.56 + 0.04 * heave; p.tsy = 1 + 0.025 * Math.abs(strain); p.sweat = 1; p.brow = -0.01; p.shake = 0.4;
    if (c.view === 'side') { p.lR = [0.44 + 0.04 * heave, -0.35, -0.11, 0]; p.lL = [-0.46 - 0.04 * heave, 0.42, 0.06, 0]; p.aR = [1.84 + 0.05 * strain, -0.18, 0]; p.aL = [1.74 - 0.05 * strain, -0.12, 0]; p.hd = -0.26 + 0.04 * strain; }
    else { p.lR = [0.16, 0, 0, 0.08]; p.lL = [0.16, 0, 0, 0.08]; p.aR = armTo(c.B, 0.06, c.B.shoulderY + 0.12, 1, 0.85); p.aL = armTo(c.B, 0.06, c.B.shoulderY + 0.12, 1, 0.85); p.stL = p.stR = 0.85; p.tilt = -0.18; p.hd = 0.08; }
    p.hR = p.hL = 'open'; return p;
  },
  climb: (c) => {
    const pace = c.pace * 1.45, p = walk(c, 1.35, pace), ph = TAU * pace * c.t + c.s * 2;
    p.lean = 0.24;
    if (c.view === 'side') { p.lR = legSide(ph, 0.68, 1.3); p.lL = legSide(ph + Math.PI, 0.68, 1.3); p.aR = [-0.85 * Math.sin(ph), 0.8 + 0.35 * pos(-Math.sin(ph)), 0]; p.aL = [0.85 * Math.sin(ph), 0.8 + 0.35 * pos(Math.sin(ph)), 0]; }
    p.y = 0.03 * pos(Math.cos(2 * ph)); return p;
  },
  holdLantern: (c) => {
    const p = idle(c), sw = Math.sin(c.t * 3.1 + c.s); p.swing = 0.14 * sw;
    if (c.view === 'side') { p.aR = [0.78 + 0.04 * sw, 0.6, 0]; p.aL = [-0.12, 0.18, 0]; } else { p.aR = [0.5 + 0.04 * sw, 0.75, 0]; p.aL = [0.1, 0.12, 0]; }
    p.hR = 'fist'; return p;
  },
  checkWatch: (c) => {
    const p = idle(c), sw = Math.sin(c.t * 2.5 + c.s); p.swing = 0.1 * sw;
    if (c.view === 'side') { p.aR = [0.68, 0.5, 0]; p.aL = [0.95, 1.1, 0]; p.hd = -0.18; p.lookY = -0.025; }
    else { p.aR = [0.4, 0.6, 0]; p.aL = armTo(c.B, 0.02, c.B.shoulderY - 0.02, 1, 0.75); p.stL = 0.75; p.hd = 0.12; p.look = -0.45; p.lookY = -0.025; }
    p.hR = p.hL = 'fist'; return p;
  },
  floorSit: (c) => {
    const p = idle(c), pant = Math.sin((TAU * c.t) / 1.35 + c.s);
    p.tsy = 0.94 + 0.02 * pant; p.sh = -0.02 + 0.008 * pant; p.hy = -0.02 + 0.006 * pant; p.sweat = 1;
    if (c.view === 'side') { p.lean = -0.22; p.hd = 0.2 + 0.03 * pant; p.lL = [-1.42, 0.22, 0.16, 0]; p.lR = [-1.34, 0.28, 0.16, 0]; p.aR = [0.22, 0.28, 0]; p.aL = [-0.26, 0.26, 0]; }
    else { p.tilt = -0.08 + 0.02 * Math.sin(c.t * 1.4); p.hd = 0.11; p.lookY = -0.015; p.lL = [1.34, -0.05, 0, 0.35]; p.lR = [1.36, -0.05, 0, 0.35]; p.aL = [0.34, 0.2, 0]; p.aR = [0.32, 0.22, 0]; }
    p.hL = p.hR = 'open'; return p;
  },
  point: (c) => {
    const p = idle(c), e = backOut(c.lf / 9), jab = 0.07 * Math.pow(pos(Math.sin(c.f * 0.26 + c.s)), 6), S = spots(c.B);
    p.aR = c.pointUp ? [2.75 * e + jab, 0.05, 0] : [1.52 * e + jab, 0.04 + 0.1 * (1 - e), 0]; p.hR = 'point';
    p.aL = aimHand(armTo(c.B, S.hip[0], S.hip[1], 1, 0.72), Math.PI * 0.62); p.stL = 0.72;
    p.turn = 0.25 * e; p.look = 0.8 * e; p.tilt -= 0.03 * e; p.brow = 0.008; return p;
  },
  cross: (c) => {
    const p = idle(c), e = sm(c.lf / 8), y = c.B.shoulderY - 0.07;
    p.aR = la(p.aR, aimHand(armTo(c.B, -0.07, y, 1, 0.7), Math.PI * 1.45), e); p.aL = la(p.aL, aimHand(armTo(c.B, -0.05, y - 0.015, 1, 0.7), Math.PI * 1.45), e);
    p.stL = p.stR = lerp(1, 0.7, e); p.hL = p.hR = 'relax';
    p.hd = 0.07 + 0.02 * Math.sin(c.t * 2); p.tilt = 0.025;
    p.lR = [0.06, 0, 0, 0.07 * Math.pow(pos(Math.sin(c.f * 0.55)), 2)];
    return p;
  },
  flex: (c) => {
    const p = idle(c), e = backOut(c.lf / 8), pumpL = Math.pow(pos(Math.sin(c.f * 0.2)), 2), pumpR = Math.pow(pos(Math.sin(c.f * 0.2 + Math.PI)), 2);
    p.aL = la(p.aL, [1.45 + 0.08 * pumpL, 1.95 - 0.25 * pumpL, 0] as Arm, e); p.aR = la(p.aR, [1.45 + 0.08 * pumpR, 1.95 - 0.25 * pumpR, 0] as Arm, e);
    p.hL = p.hR = 'fist'; p.tilt = 0.04 * (pumpL - pumpR); p.tsy = 1.03 + 0.015 * (pumpL + pumpR); p.hd = -0.05 * (pumpL - pumpR);
    p.lL = [0.12, 0, 0, 0]; p.lR = [0.12, 0, 0, 0]; p.y = 0.006 * (pumpL + pumpR); return p;
  },
  shrug: (c) => {
    const p = idle(c), u = (c.lf % 40) / 40, k = sm(u / 0.2) * (1 - sm((u - 0.7) / 0.25));
    p.sh = 0.016 * k; p.hy = -0.012 * k; p.hd = 0.1 * k; p.brow = 0.018 * k;
    p.aL = [0.45 + 0.3 * k, 0.5 + 1.0 * k, 0.35]; p.aR = [0.45 + 0.3 * k, 0.5 + 1.0 * k, 0.35]; p.hL = p.hR = 'open'; p.stL = p.stR = 0.85; return p;
  },
  slump: (c) => {
    const p = idle(c), sigh = Math.pow(pos(Math.sin((TAU * c.t) / 2.8 + c.s)), 4);
    p.tsy = 0.95 + 0.025 * sigh; p.sh = -0.022 + 0.018 * sigh; p.hy = -0.025; p.lookY = -0.025; p.hd = 0.05;
    p.aL = [0.03, 0.03, 0]; p.aR = [0.03, 0.03, 0]; p.stL = p.stR = 1.06;
    p.lL = [0.04, 0, 0, 0.05]; p.lR = [0.04, 0, 0, 0.05]; p.tilt = 0.02 * Math.sin(c.t); return p;
  },
  bounce: (c) => {
    const p = idle(c), P = 17, u = ((c.f + c.s * 5) % P) / P, air = u < 0.72 ? Math.sin((Math.PI * u) / 0.72) : 0, land = u >= 0.72 ? Math.sin((Math.PI * (u - 0.72)) / 0.28) : 0;
    p.y = 0.09 * air; p.sq = 1 + 0.08 * air - 0.14 * land;
    const arm = 2.35 + 0.25 * Math.sin(TAU * u - 0.8);
    p.aL = [arm, 0.3 + 0.25 * land, 0]; p.aR = [arm, 0.3 + 0.25 * land, 0]; p.hL = p.hR = 'open';
    p.lL = [0.06, 0, 0, 0.18 * air]; p.lR = [0.06, 0, 0, 0.18 * air]; p.brow = 0.012; return p;
  },
  cheer: (c) => {
    const p = idle(c), w = Math.sin(c.f * 0.4 + c.s), e = backOut(c.lf / 8);
    p.aL = la(p.aL, [2.5 + 0.12 * w, 0.35, 0] as Arm, e); p.aR = la(p.aR, [2.5 - 0.12 * w, 0.35, 0] as Arm, e); p.hL = p.hR = 'open';
    p.y = 0.02 * pos(Math.sin(c.f * 0.4)); p.hd = 0.05 * w; return p;
  },
  tired: (c) => {
    const p = idle(c), pant = Math.sin((TAU * c.t) / 1.05 + c.s);
    p.tsy = 0.98 + 0.026 * pant; p.sh = 0.01 * pant - 0.018; p.hy = -0.018 + 0.006 * pant;
    p.aR = [0.0, 0.0, 0]; p.stR = 1.12; p.aL = [0.05, 0.05, 0]; p.stL = 1.04;
    p.tilt = -0.1 + 0.01 * Math.sin(c.t * 1.7); p.hd = 0.13; p.lookY = -0.012; p.x = -0.015 + 0.006 * Math.sin((TAU * c.t) / 1.6);
    p.lL = [0.06, 0, 0, 0.06]; p.lR = [0.02, 0, 0, 0.02]; p.sweat = 1; p.swing = 0.04 * Math.sin((TAU * c.t) / 1.6 + 1);
    if (c.view === 'side') { p.lean = 0.12; p.tilt = 0; p.hd = -0.1; p.aR = [-0.04, 0, 0]; p.lL = [0.05, -0.12, 0, 0]; p.lR = [-0.05, -0.12, 0, 0]; }
    return p;
  },
  tiredWalk: (c) => {
    const pace = c.pace * 0.62, p = walk(c, 0.72, pace), ph = TAU * pace * c.t + c.s * 2;
    p.tsy = 0.98 + 0.02 * Math.cos(2 * ph); p.sweat = 1; p.stR = 1.12; p.lookY = -0.015;
    if (c.view === 'side') { p.lean = 0.17; p.hd = -0.12 - 0.03 * Math.sin(2 * ph); p.aR = [-0.12 + 0.05 * Math.sin(ph), 0.02, 0]; p.aL = [0.3 * Math.sin(ph - 0.3), 0.15, 0]; }
    else { p.tilt = -0.09 + 0.03 * Math.sin(ph); p.hd = 0.12; p.aR = [0.0, 0.0, 0]; }
    p.swing = 0.12 * Math.sin(ph - 0.8); p.y *= 0.4; return p;
  },
  wink: (c) => {
    const p = idle(c), e = backOut(c.lf / 7), S = spots(c.B);
    p.aR = la(p.aR, [0.85, 1.6, 0] as Arm, e); p.hR = e > 0.4 ? 'thumb' : 'fist';
    p.aL = aimHand(armTo(c.B, S.hip[0], S.hip[1], 1, 0.72), Math.PI * 0.62); p.stL = 0.72;
    p.hd = 0.11 * sm(c.lf / 6) + 0.02 * Math.sin(c.t * 2); p.turn = 0.12; p.look = 0.25; p.tilt = 0.03;
    p.y = 0.025 * Math.sin(Math.PI * cl(c.lf / 7)) * (c.lf < 7 ? 1 : 0); return p;
  },
  lookSide: (c) => { const p = idle(c), d = c.dir; p.turn = 0.4 * d; p.look = 0.9 * d; p.hd = -0.05 * d + 0.02 * Math.sin(c.t * 1.3); return p; },
  think: (c) => {
    const p = idle(c), e = sm(c.lf / 8), S = spots(c.B);
    p.aR = la(p.aR, aimHand(armTo(c.B, S.chin[0], S.chin[1], 1, 0.82), Math.PI * 0.95), e); p.stR = lerp(1, 0.82, e); p.hR = 'relax';
    p.aL = la(p.aL, aimHand(armTo(c.B, -0.04, c.B.shoulderY - 0.09, 1, 0.68), Math.PI * 1.5), e); p.stL = lerp(1, 0.68, e);
    p.hd = 0.09 + 0.025 * Math.sin(c.f * 0.15); p.look = 0.7; p.lookY = 0.012; p.turn = 0.12; return p;
  },
  present: (c) => {
    const p = idle(c), e = backOut(c.lf / 9), w = Math.sin(c.f * 0.18 + c.s);
    p.aL = la(p.aL, [1.1 + 0.08 * w, 0.55, 0.3] as Arm, e); p.aR = la(p.aR, [1.1 - 0.08 * w, 0.55, 0.3] as Arm, e); p.hL = p.hR = 'open';
    p.tsy = 1.02; p.hd = 0.06 * w; p.y = 0.03 * Math.sin(Math.PI * cl(c.lf / 9)) * (c.lf < 9 ? 1 : 0); return p;
  },
  proud: (c) => {
    const p = idle(c), b = pos(Math.sin((TAU * c.t) / 1.3 + c.s)), S = spots(c.B), hip = aimHand(armTo(c.B, S.hip[0], S.hip[1], 1, 0.72), Math.PI * 0.62);
    p.aL = hip; p.aR = hip; p.stL = p.stR = 0.72; p.tsy = 1.03 + 0.01 * b; p.y = 0.01 * b; p.hd = 0.06; p.lL = [0.09, 0, 0, 0]; p.lR = [0.09, 0, 0, 0]; return p;
  },
  eureka: (c) => {
    const p = idle(c), e = backOut(c.lf / 7), S = spots(c.B);
    p.aR = la(p.aR, [2.95, 0.05, 0] as Arm, e); p.hR = 'point';
    p.aL = aimHand(armTo(c.B, S.hip[0], S.hip[1], 1, 0.72), Math.PI * 0.62); p.stL = 0.72;
    p.y = 0.07 * Math.sin(Math.PI * cl(c.lf / 9)) * (c.lf < 9 ? 1 : 0); p.sq = 1 + 0.07 * Math.sin(Math.PI * cl(c.lf / 9));
    p.lookY = 0.015; p.look = 0.4; p.brow = 0.015; return p;
  },
  pull: (c) => { const p = walk(c); if (c.view !== 'side') { p.aR = [0.45, -0.1, 0]; p.hR = 'fist'; } else p.aL = [-0.7, 0.1, 0]; return p; },
  hoist: (c) => {
    const p = idle(c), ph = TAU * 1.45 * c.t + c.s, pL = 0.5 + 0.5 * Math.sin(ph), pR = 0.5 + 0.5 * Math.sin(ph + Math.PI);
    p.lL = [0.1, 0, 0, 0]; p.lR = [0.1, 0, 0, 0]; p.y = 0;
    p.aL = [2.15 + 0.55 * pL, 0.35 + 0.45 * (1 - pL), 0]; p.aR = [2.15 + 0.55 * pR, 0.35 + 0.45 * (1 - pR), 0]; p.hL = p.hR = 'fist';
    p.tilt = 0.04 * (pL - pR); p.hd = -0.08 + 0.03 * Math.sin(ph); p.lookY = 0.035; p.tsy = 1 + 0.025 * Math.abs(Math.sin(ph)); return p;
  },
  wave: (c) => { const p = idle(c), e = backOut(c.lf / 8); p.aR = la(p.aR, [2.3, 0.4 + 0.45 * Math.sin(c.f * 0.55), 0] as Arm, e); p.hR = 'open'; p.hd = 0.05; return p; },
  stomp: (c) => {
    const p = idle(c), cyc = ((c.lf / 30) / 0.3) % 1;
    const slam = cyc < 0.52 ? sm(cyc / 0.52) : 1 - Math.pow((cyc - 0.52) / 0.48, 2.3), hit = cyc > 0.84 ? Math.sin(((cyc - 0.84) / 0.16) * Math.PI) : 0;
    p.lR = c.view === 'side' ? [-0.95 * slam, 1.05 * slam, 0, 0] : [0.06 * slam, 0, 0, 0.78 * slam];
    p.lL = c.view === 'side' ? [0.1, -0.06, 0, 0] : [0.04, 0, 0, 0];
    p.y = -0.02 * hit + 0.018 * slam; p.sq = 1 - 0.09 * hit + 0.03 * slam; p.tsy = 1 + 0.045 * hit;
    const shake = Math.sin(c.t * 44) * 0.035;
    p.aL = [0.65 + 0.28 * slam, 1.6, 0]; p.aR = [0.65 + 0.28 * (1 - slam), 1.6, 0]; p.hL = p.hR = 'fist'; p.stL = p.stR = 0.85;
    p.tilt = shake; p.hd = -0.07 + shake * 1.4; p.brow = -0.008; return p;
  },
  drive: (c) => {
    const p = idle(c), steer = 0.04 * Math.sin(c.t * 2.4 + c.s);
    if (c.view === 'side') { p.aR = [1.32 + steer, 0.28, 0]; p.aL = [1.22 - steer, 0.36, 0]; }
    else { p.aR = armTo(c.B, -0.01 + steer * 0.2, c.B.shoulderY - 0.08, 1, 0.75); p.aL = armTo(c.B, 0.01 - steer * 0.2, c.B.shoulderY - 0.08, 1, 0.75); p.stL = p.stR = 0.75; }
    p.hR = p.hL = 'fist'; p.hd = 0.025 * Math.sin(c.t * 1.6 + c.s); return p;
  },
  whistle: (c) => {
    const p = idle(c), w = Math.sin(c.f * 0.85 + c.s), S = spots(c.B);
    p.aR = aimHand(armTo(c.B, S.mouth[0], S.mouth[1], 1, 0.8), Math.PI * 0.85); p.stR = 0.8;
    p.aL = [2.25 + 0.24 * w, 0.34 + 0.16 * w, 0]; p.hR = 'fist'; p.hL = 'open';
    p.hd = 0.04 * w; p.tilt = 0.03 * w; p.tsy = 1.02 + 0.015 * Math.abs(w); p.brow = -0.01; return p;
  },
  shout: (c) => {
    const p = idle(c), sk = Math.sin(c.f * 0.72 + c.s);
    p.aR = [2.25 + 0.24 * sk, 0.36 + 0.16 * sk, 0]; p.aL = [1.12, 0.5, 0]; p.hR = 'fist'; p.hL = 'open';
    p.hd = 0.09 * sk; p.tilt = 0.055 * sk; p.brow = -0.014; p.tsy = 1.03 + 0.02 * Math.abs(sk); return p;
  },
  panicJump: (c) => {
    const p = idle(c), u = cl(c.lf / 18), trm = Math.sin(c.f * 1.65 + c.s);
    const crouch = u < 0.18 ? Math.sin((u / 0.18) * Math.PI) : 0, air = u >= 0.18 && u < 0.74 ? Math.sin(((u - 0.18) / 0.56) * Math.PI) : 0;
    const land = u >= 0.74 && u < 0.94 ? Math.sin(((u - 0.74) / 0.2) * Math.PI) : 0;
    p.y = 0.11 * air - 0.015 * crouch - 0.012 * land; p.sq = 1 + 0.12 * air - 0.14 * crouch - 0.1 * land;
    p.aL = [2.05 + 0.14 * trm, 0.45, 0]; p.aR = [1.85 - 0.14 * trm, 0.5, 0]; p.hL = p.hR = 'open';
    p.lL = [0.08 + 0.06 * air, 0, 0, 0.22 * air + 0.16 * crouch]; p.lR = [0.08 + 0.06 * air, 0, 0, 0.22 * air + 0.16 * crouch];
    p.hd = 0.045 * trm; p.tilt = 0.03 * trm; p.brow = 0.02; p.sweat = 1; p.shake = 0.6; return p;
  },

  // ---------------- reaction-sheet emotions ----------------
  /** shock: hands slap onto the cheeks, the body recoils and trembles (sheet: one eye huge, open O mouth, shock lines) */
  shockFace: (c) => {
    const p = idle(c), e = backOut(c.lf / 6), S = spots(c.B), trm = Math.sin(c.f * 2.1 + c.s);
    const ch = aimHand(armTo(c.B, S.cheek[0], S.cheek[1], 1, 0.78), Math.PI * 1.08);
    p.aL = la(p.aL, ch, e); p.aR = la(p.aR, ch, e); p.stL = p.stR = lerp(1, 0.78, e); p.hL = p.hR = 'open';
    const rec = Math.sin(Math.PI * cl(c.lf / 10)) * (c.lf < 10 ? 1 : 0);
    p.lean = -0.08 * e; p.y = 0.03 * rec; p.sq = 1 + 0.07 * rec; p.tsy = 1.03;
    p.hd = 0.012 * trm; p.x += 0.004 * trm; p.shake = 1; p.brow = 0.02;
    p.lL = [0.06, -0.02, 0, 0.05 * rec]; p.lR = [0.06, -0.02, 0, 0.05 * rec];
    return p;
  },
  /** cry: shoulders sob at ~2 Hz, one hand rubs the eye, the other hangs limp (sheet: squeezed eyes, tear streams, wobbly mouth) */
  cry: (c) => {
    const p = idle(c), e = sm(c.lf / 8), S = spots(c.B), sob = Math.pow(pos(Math.sin(c.t * TAU * 2 + c.s)), 2), rub = Math.sin(c.f * 0.6);
    p.aR = la(p.aR, aimHand(armTo(c.B, S.eyes[0] + 0.012 * rub, S.eyes[1] + 0.008 * rub, 1, 0.8), Math.PI * 1.05), e); p.stR = lerp(1, 0.8, e); p.hR = 'fist';
    p.aL = la(p.aL, aimHand(armTo(c.B, S.eyes[0] - 0.012 * rub, S.eyes[1], 1, 0.8), Math.PI * 1.05), e * (c.B.look.build === 'female' ? 1 : 0)); p.hL = c.B.look.build === 'female' ? 'fist' : 'relax';
    if (c.B.look.build === 'female') p.stL = lerp(1, 0.8, e);
    p.sh = 0.012 * sob - 0.01; p.hy = -0.012 + 0.006 * sob; p.tsy = 0.98 + 0.02 * sob; p.hd = 0.05 + 0.02 * Math.sin(c.t * 3.1); p.lookY = -0.02;
    p.lL = [0.04, 0, 0, 0.04]; p.lR = [0.04, 0, 0, 0.04]; return p;
  },
  /** fists: raised shaking fists at chest height, elbows out, red face (sheet: angry, gritted teeth, V brows) */
  fists: (c) => {
    const p = idle(c), e = backOut(c.lf / 7), sk = Math.sin(c.t * 38 + c.s), y = c.B.shoulderY + 0.02 + 0.006 * sk;
    p.aL = la(p.aL, aimHand(armTo(c.B, c.B.shoulderX + 0.06, y, 1, 0.8), Math.PI * 0.95), e); p.aR = la(p.aR, aimHand(armTo(c.B, c.B.shoulderX + 0.06, y - 0.008 * sk, 1, 0.8), Math.PI * 0.95), e);
    p.stL = p.stR = lerp(1, 0.8, e); p.hL = p.hR = 'fist';
    p.lean = 0.06; p.tsy = 1.03 + 0.01 * Math.abs(sk); p.sh = 0.012; p.hd = 0.015 * sk; p.brow = -0.012; p.shake = 0.8;
    p.lL = [0.1, -0.06, 0, 0]; p.lR = [0.1, -0.06, 0, 0]; return p;
  },
  /** scratch: one hand scratches the side of the head, head tilts, other hand on the hip (sheet: confused) */
  scratch: (c) => {
    const p = idle(c), e = sm(c.lf / 8), S = spots(c.B), sc = Math.sin(c.f * 1.1);
    p.aR = la(p.aR, aimHand(armTo(c.B, S.temple[0] + 0.01 * sc, S.temple[1] + 0.012 * sc, 1, 0.85), Math.PI * 1.15), e); p.stR = lerp(1, 0.85, e); p.hR = 'claw';
    p.aL = aimHand(armTo(c.B, S.hip[0], S.hip[1], 1, 0.72), Math.PI * 0.62); p.stL = 0.72;
    p.hd = -0.14 * e + 0.015 * Math.sin(c.t * 1.7); p.look = -0.5; p.lookY = 0.012; p.turn = -0.1; p.tilt = 0.03; return p;
  },
  /** scheme: hunched forward, fingertips together and tapping under the chin, sideways glance (sheet: sly) */
  scheme: (c) => {
    const p = idle(c), e = sm(c.lf / 8), tap = Math.pow(pos(Math.sin(c.f * 0.5)), 3), y = c.B.shoulderY - 0.02;
    p.aL = la(p.aL, aimHand(armTo(c.B, 0.012 + 0.006 * tap, y, 1, 0.68), Math.PI * 1.25), e); p.aR = la(p.aR, aimHand(armTo(c.B, 0.012 + 0.006 * tap, y, 1, 0.68), Math.PI * 1.25), e);
    p.stL = p.stR = lerp(1, 0.68, e); p.hL = p.hR = 'tips';
    p.lean = 0.1; p.sh = 0.012; p.hd = 0.06; p.look = 0.7; p.turn = 0.2; p.lookY = -0.005;
    p.lL = [0.07, -0.12, 0, 0.05]; p.lR = [0.07, -0.12, 0, 0.05]; p.y = -0.008; return p;
  },
  /** bored: limp arms, sagging posture, slow sway, sighs (sheet: deadpan, half lids) */
  bored: (c) => {
    const p = idle(c), sw = Math.sin((TAU * c.t) / 5.5 + c.s), sigh = Math.pow(pos(Math.sin((TAU * c.t) / 4.2 + c.s)), 6);
    p.aL = [0.03, 0.02, 0]; p.aR = [0.03, 0.02, 0]; p.stL = p.stR = 1.05;
    p.tsy = 0.97 + 0.02 * sigh; p.sh = -0.014 + 0.012 * sigh; p.hd = 0.08 * sw; p.tilt = 0.04 * sw; p.x = 0.01 * sw; p.look = 0.3 * sw; p.lookY = -0.01;
    p.lL = [0.05, 0, 0, 0.05 * pos(sw)]; p.lR = [0.05, 0, 0, 0.05 * pos(-sw)]; return p;
  },
  /** finger guns: knees bent in a crouch, both arms forward pointing finger guns, little recoil (sheet: sly crouch) */
  fingerGuns: (c) => {
    const p = idle(c), e = backOut(c.lf / 7), kick = Math.pow(pos(Math.sin(c.f * 0.32 + c.s)), 8);
    p.aR = la(p.aR, [1.25 + 0.15 * kick, 0.15, -0.15] as Arm, e); p.aL = la(p.aL, [1.05 + 0.15 * kick, 0.3, -0.1] as Arm, e);
    p.hL = p.hR = 'gun'; p.lean = 0.1; p.hd = 0.08; p.turn = 0.15; p.look = 0.3;
    if (c.view === 'side') { p.lL = [0.35, -0.6, 0.1, 0]; p.lR = [-0.1, -0.45, 0.1, 0]; }
    else { p.lL = [0.32, -0.55, 0, 0]; p.lR = [0.32, -0.55, 0, 0]; }
    return p;
  },
  /** sneak: tiptoe walk, crouched, hands up in front (cartoon creep), slow exaggerated steps */
  sneak: (c) => {
    const pace = c.pace * 0.5, p = walk(c, 1.1, pace), ph = TAU * pace * c.t + c.s * 2;
    p.lean = 0.16; p.y = -0.01 + 0.012 * pos(Math.cos(2 * ph)); p.lookY = -0.005; p.look = 0.4 * Math.sin(ph * 0.5);
    if (c.view === 'side') { p.lR = legSide(ph, 0.4, 1.8); p.lL = legSide(ph + Math.PI, 0.4, 1.8); p.aR = [1.1, 1.2, -0.6]; p.aL = [0.9, 1.3, -0.6]; }
    else { p.aR = [0.6, 1.4, -0.4]; p.aL = [0.6, 1.4, -0.4]; p.lR = legFront(ph, 0.5); p.lL = legFront(ph + Math.PI, 0.5); }
    p.hL = p.hR = 'claw'; return p;
  },
  /** jump for joy: crouch, leap with legs tucked and arms up, land with squash (loops every 22 frames) */
  jump: (c) => {
    const p = idle(c), u = ((c.lf + 2) % 22) / 22;
    const crouch = u < 0.2 ? Math.sin((u / 0.2) * Math.PI) : 0, air = u >= 0.2 && u < 0.8 ? Math.sin(((u - 0.2) / 0.6) * Math.PI) : 0, land = u >= 0.8 ? Math.sin(((u - 0.8) / 0.2) * Math.PI) : 0;
    p.y = 0.14 * air; p.sq = 1 + 0.12 * air - 0.15 * crouch - 0.12 * land;
    p.aL = [lerp(0.4, 2.7, air), 0.3, 0]; p.aR = [lerp(0.4, 2.7, air), 0.3, 0]; p.hL = p.hR = 'open';
    if (c.view === 'side') { p.lL = [0.6 * air, -1.2 * air, 0.2, 0]; p.lR = [0.4 * air, -1.0 * air, 0.2, 0]; }
    else { p.lL = [0.1 + 0.2 * air, 0, 0, 0.45 * air + 0.2 * crouch]; p.lR = [0.1 + 0.2 * air, 0, 0, 0.45 * air + 0.2 * crouch]; }
    p.brow = 0.015; return p;
  },
  /** nervous: hands wring in front of the belly, shoulders up, eyes dart (sheet: male / female standing pose 1) */
  nervous: (c) => {
    const p = idle(c), e = sm(c.lf / 8), S = spots(c.B), wr = Math.sin(c.f * 0.45 + c.s);
    p.aL = la(p.aL, aimHand(armTo(c.B, S.belly[0] + 0.01 * wr, S.belly[1], 1, 0.75), Math.PI * 1.35), e); p.aR = la(p.aR, aimHand(armTo(c.B, S.belly[0] - 0.01 * wr, S.belly[1] + 0.01, 1, 0.75), Math.PI * 1.35), e);
    p.stL = p.stR = lerp(1, 0.75, e); p.hL = p.hR = 'relax';
    p.sh = 0.01; p.hy = -0.006; p.look = 0.6 * Math.sign(Math.sin(c.f * 0.09 + c.s)); p.hd = 0.03 * Math.sin(c.t * 2.3);
    p.lL = [0.02, 0, 0, 0.03 * pos(Math.sin(c.f * 0.3))]; p.lR = [0.02, 0, 0, 0]; p.sweat = 1; return p;
  },
  /** laugh: lean back, one hand on the belly, fast bounce (~4 Hz) */
  laugh: (c) => {
    const p = idle(c), e = sm(c.lf / 6), S = spots(c.B), hh = Math.abs(Math.sin(c.t * TAU * 2.1 + c.s));
    p.aR = la(p.aR, aimHand(armTo(c.B, S.belly[0] + 0.03, S.belly[1] + 0.02, 1, 0.75), Math.PI * 1.4), e); p.stR = lerp(1, 0.75, e); p.hR = 'open';
    p.aL = la(p.aL, [0.6, 0.9, 0.2] as Arm, e); p.hL = 'open';
    p.lean = -0.12 * e; p.y = 0.012 * hh; p.sq = 1 + 0.03 * hh; p.tsy = 1 + 0.02 * hh; p.hd = -0.08 + 0.04 * hh; p.lookY = 0.01; return p;
  },
  /** facepalm: hand slaps the face, head drops into it, slow head shake */
  facepalm: (c) => {
    const p = idle(c), e = backOut(c.lf / 7), S = spots(c.B);
    p.aR = la(p.aR, aimHand(armTo(c.B, S.eyes[0] - 0.02, S.eyes[1] - 0.01, 1, 0.8), Math.PI * 1.0), e); p.stR = lerp(1, 0.8, e); p.hR = 'open';
    p.hd = 0.1 * e + 0.03 * Math.sin(c.t * 2.2); p.hy = -0.012 * e; p.sh = -0.01; p.lean = 0.05; p.lookY = -0.02; return p;
  },
  /** dance: hip sway and alternating arm pumps on a 2 Hz beat */
  dance: (c) => {
    const p = idle(c), ph = TAU * 2 * c.t + c.s, b = Math.sin(ph);
    p.x = 0.02 * b; p.tilt = 0.08 * b; p.hd = -0.1 * b; p.y = 0.015 * Math.abs(Math.sin(ph));
    p.aR = [1.6 + 0.6 * b, 1.2 - 0.4 * b, 0]; p.aL = [1.6 - 0.6 * b, 1.2 + 0.4 * b, 0]; p.hL = p.hR = 'point';
    p.lL = [0.08, 0, 0, 0.25 * pos(b)]; p.lR = [0.08, 0, 0, 0.25 * pos(-b)];
    return p;
  },
  /** strut: proud bouncy walk with one hand waving (sheet: happy strut-wave with the gap-tooth grin) */
  strut: (c) => {
    const p = walk(c, 1.15), ph = TAU * c.pace * c.t + c.s * 2;
    p.aR = [2.2, 0.45 + 0.4 * Math.sin(c.f * 0.55), 0]; p.hR = 'open';
    p.y *= 1.35; p.tsy += 0.02; p.lean = c.view === 'side' ? -0.03 : 0; p.hd = 0.06 + 0.05 * Math.sin(ph);
    return p;
  },
};

/** default expression for an act when the story gives none */
const ACT_EXPR: Partial<Record<HoseAct, HoseExpr>> = {
  shockFace: 'shock', cry: 'cry', fists: 'rage', scratch: 'confused', scheme: 'sly', bored: 'bored', fingerGuns: 'sly', sneak: 'sly',
  jump: 'laugh', nervous: 'nervous', laugh: 'laugh', facepalm: 'deadpan', dance: 'grin', strut: 'grin', panicJump: 'scared',
  cheer: 'grin', bounce: 'laugh', stomp: 'angry', shout: 'angry', slump: 'sad', tired: 'tired', tiredWalk: 'tired', proud: 'proud',
  wink: 'wink', eureka: 'surprised', think: 'confused', heavyPush: 'tired', run: 'scared',
};
export const resolveHoseAct = (a?: string): HoseAct => { const n = a && !(a in ACTS) ? ACT_ALIAS[a] : a; return (n && n in ACTS ? n : 'idle') as HoseAct; };
export const HOSE_ACT_NAMES = Object.keys(ACTS) as HoseAct[];

function viseme(f: number, s: number): Vis {
  const k = Math.floor((f + s * 5) / 3), h = hash(k * 7.13 + s);
  if (Math.floor((f + s * 11) / 3) % 6 === 5) return 'M';
  return h < 0.12 ? 'M' : h < 0.55 ? 'A' : h < 0.8 ? 'E' : 'O';
}

/** ground speed (m/s) that keeps the feet planted while walking: two steps per cycle */
export const hoseStepLen = (who: string, swing = MOTION.walkSwing) => {
  const B = sb(hoseLook(who as HoseWho)); return 2 * (B.thigh + B.shin) * Math.sin(swing) * B.Hm;
};
export const hoseWalkSpeed = (who: string, pace = MOTION.pace) => 2 * pace * hoseStepLen(who);
export const hoseSprintSpeed = (who: string, pace = MOTION.pace) => 2 * pace * (MOTION.runPace / MOTION.pace) * hoseStepLen(who, MOTION.runSwing);

const SEAT_HIP = 0.5;   // chair seat height (m), same as the stick rig

/** both hands on the cart handle bar (world), 2-bone IK in the card plane (same geometry as the stick rig's applyGrip) */
function applyGrip(p: HosePose, c: HosePersonP, B: SB, view: HView, dir: number, cam: THREE.Vector3, cartK: number) {
  const yaw = Math.atan2(cam.x - c.p[0], cam.z - c.p[2]), h = c.hold!, sc = (h.sc ?? 1) * cartK, k = h.k ?? 1; if (k <= 0) return;
  const side = view === 'side', sx = dir * B.Hm / Math.sqrt(p.sq), sy = B.Hm * p.sq;
  const hipY = Math.max(drop(B, p.lL), drop(B, p.lR)) + p.y, tr = -p.lean + p.tilt;
  const right = [Math.cos(yaw), -Math.sin(yaw)], r = h.ry;
  const hx = h.p[0] - 0.3 * sc * Math.cos(r), hz = h.p[2] + 0.3 * sc * Math.sin(r), bz = [Math.sin(r), Math.cos(r)];
  const local = (t: number): [number, number] => {
    let wx = hx + bz[0] * t * sc, wz = hz + bz[1] * t * sc, wy = 1.0 * sc;
    const nx = Math.sin(yaw), nz = Math.cos(yaw), den = (wx - cam.x) * nx + (wz - cam.z) * nz;
    if (Math.abs(den) > 1e-4) { const k2 = Math.min(3, Math.max(0.3, ((c.p[0] - cam.x) * nx + (c.p[2] - cam.z) * nz) / den)); wx = cam.x + (wx - cam.x) * k2; wz = cam.z + (wz - cam.z) * k2; wy = cam.y + (wy - cam.y) * k2; }
    wx -= c.p[0]; wz -= c.p[2];
    const x = (wx * right[0] + wz * right[1]) / sx - p.x, y = (wy + 0.03) / sy - hipY;
    return rot(x, y, -tr);
  };
  let a = local(-0.12), b = local(0.12);
  if (a[0] > b[0]) [a, b] = [b, a];
  if (side) { a = b = local(0); }
  const solve = (t: [number, number], s: number, st: number): HosePose['aL'] => {
    const [u, e] = ik(s * t[0], t[1], side ? 0.012 : B.shoulderX, B.shoulderY * p.tsy + p.sh, B.ua * st, B.fa * st, side ? -1 : 1); return [u, e, 0];
  };
  p.aL = la(p.aL, solve(a, side ? 1 : -1, p.stL), k); p.aR = la(p.aR, solve(b, 1, p.stR), k); p.hL = p.hR = 'fist';
}

/** a carried basket never goes into the floor: the carrying arm bends just enough (basket bottom = hand - 0.34 m) */
function applyCarry(p: HosePose, c: HosePersonP, B: SB, view: HView) {
  const side = view === 'side', tr = -p.lean + p.tilt, hipY = Math.max(drop(B, p.lL), drop(B, p.lR)) + p.y;
  const shx = side ? 0.012 : B.shoulderX, shY = B.shoulderY * p.tsy + p.sh, a = p.aR, st = p.stR;
  const sh = rot(shx, shY, tr); let ang = tr + a[0];
  const el = rot(0, -B.ua * st, ang); ang += a[1];
  const wr = rot(0, -B.fa * st, ang);
  const hy = hipY + sh[1] + el[1] + wr[1], need = (0.34 + 0.02 - c.p[1]) / (B.Hm * p.sq);
  if (hy >= need) return;
  const t = rot(sh[0] + el[0] + wr[0], need - hipY, -tr);
  const [u, e] = ik(t[0], t[1], shx, shY, B.ua * st, B.fa * st, side ? -1 : 1);
  p.aR = [u, e, 0]; p.hR = 'fist';
}

/** the full pose for one frame: act (+ cross-fade), default / story expression, talk, grip, carry, sit, gaze */
export function computeHosePose(c: HosePersonP, f: number, view: HView, dir: number, cam?: THREE.Vector3, cartK = 0.65): HosePose {
  if (!isHose(c.who)) throw new Error(`computeHosePose: '${c.who}' is not a hose character`);
  const L: HoseLook = hoseLook(c.who), B = sb(L), s = c.seed ?? (c.who.length * 1.37 + c.p[0] * 3.1 + c.p[2] * 1.7);
  const ctx: Ctx = {f, t: f / 30, lf: c.lf ?? f, s, view, pace: c.pace ?? MOTION.pace, dir, pointUp: !!c.pointUp, B};
  const act = resolveHoseAct(c.act);
  let p = ACTS[act](ctx); p.expr = c.expr ? resolveHoseExpr(c.expr) : ACT_EXPR[act] ?? 'neutral';
  if (c.from && (c.k ?? 1) < 1) {
    const fa = resolveHoseAct(c.from.act), q = ACTS[fa]({...ctx, lf: 999});
    q.expr = c.from.expr ? resolveHoseExpr(c.from.expr) : ACT_EXPR[fa] ?? p.expr;
    p = blend(q, p, sm(c.k ?? 1));
  }
  if (c.talk) { p.vis = viseme(f, s); p.hd += 0.03 * Math.sin(f * 0.37 + s); p.hy += 0.004 * Math.abs(Math.sin(f * 0.5 + s)); p.brow += 0.012 * Math.pow(pos(Math.sin(f * 0.21 + s)), 3); }
  if (c.hold && cam) applyGrip(p, c, B, view, dir, cam, cartK);
  if (c.basket && !c.hold) applyCarry(p, c, B, view);
  if (c.sit) {
    if (view === 'side') { p.lL = c.inCar ? [1.45, -1.25, 0, 0] : [-1.45, 1.4, 0, 0]; p.lR = c.inCar ? [1.38, -1.2, 0, 0] : [-1.4, 1.35, 0, 0]; }
    else { p.lL = [0.14, 0, 0, 0.84]; p.lR = [0.14, 0, 0, 0.84]; }
    p.y += SEAT_HIP / B.Hm - Math.max(drop(B, p.lL), drop(B, p.lR));
  }
  if (view !== 'side') {
    let g: number | null = null;
    if (c.gaze === 'cam') g = 0;
    else if (c.gaze && cam) { const yaw = Math.atan2(cam.x - c.p[0], cam.z - c.p[2]), dx = (c.gaze[0] - c.p[0]) * Math.cos(yaw) - (c.gaze[2] - c.p[2]) * Math.sin(yaw);
      g = cl(dx / 0.9, -1, 1) * dir * (view === 'back' ? -1 : 1); }
    const a = c.from && (c.k ?? 1) < 1 ? sm(c.k ?? 1) : 1;
    if (g !== null) { p.look = lerp(p.look, g, a); p.turn = lerp(p.turn, 0.55 * g, a); p.hd += -0.13 * g + (c.gaze === 'cam' ? 0.05 * (hash(s) - 0.5) : 0); }
    else { const d0 = hash(s * 1.9) > 0.5 ? 1 : -1; p.turn += 0.22 * d0; p.look += 0.35 * d0; p.hd += -0.05 * d0; }
  }
  if (c.look !== undefined) p.look = c.look;
  if (c.turn !== undefined) p.turn = c.turn;
  if (c.sweat) p.sweat = 1;
  if (c.handL) p.hL = resolveHand(c.handL);
  if (c.handR) p.hR = resolveHand(c.handR);
  if (HOSE_EXPR[p.expr].x?.includes('sweat')) p.sweat = 1;
  return p;
}

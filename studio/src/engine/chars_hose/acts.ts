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
const legFront = (ph: number, lift = 0.14): Leg => [0.025, 0, 0, lift * Math.pow(pos(Math.cos(ph)), 2)];

function idle(c: Ctx): HosePose {
  const p = base(), t = c.t, s = c.s;
  const br = Math.sin((TAU * t) / MOTION.breath + s), ws = Math.sin((TAU * t) / 6.8 + s * 2.3);
  p.tsy = 1 + 0.01 * br; p.sh = 0.0025 * br; p.hy = 0.002 * br;
  p.x = 0.005 * ws; p.tilt = -0.012 * ws; p.hd = 0.02 * Math.sin((TAU * t) / 5.2 + s * 1.7) + 0.012 * ws;
  const lg = Math.sin((TAU * t) / MOTION.breath + s - 0.7);       // arms follow the breath with a subtle lag
  p.aL = [0.08 + 0.014 * lg, 0.08 + 0.018 * lg, 0.0]; p.aR = [0.08 + 0.014 * lg, 0.08 + 0.018 * lg, 0.0];
  p.lL = [0.03, 0, 0, 0.015 * pos(ws)]; p.lR = [0.03, 0, 0, 0.015 * pos(-ws)];
  if (c.view === 'side') { p.lL = [0.05, -0.06, 0, 0]; p.lR = [-0.04 + 0.015 * ws, -0.04, 0, 0]; p.aL = [-0.08, 0.14, 0]; p.aR = [0.05 + 0.015 * lg, 0.16, 0]; }
  const g = Math.floor((c.f + s * 40) / 85); p.look = (hash(g + s) - 0.5) * 0.55 * (hash(g * 3 + s) > 0.5 ? 1 : 0);
  p.blink = blinkAt(c.f, s);
  return p;
}
function walk(c: Ctx, amp = 1, pace = c.pace): HosePose {
  const p = idle(c), ph = TAU * pace * c.t + c.s * 2;
  p.look = 0;
  if (c.view === 'side') {
    p.lR = legSide(ph, MOTION.walkSwing * 0.88 * amp, 0.82); p.lL = legSide(ph + Math.PI, MOTION.walkSwing * 0.88 * amp, 0.82);
    p.aR = [-0.36 * amp * Math.sin(ph - 0.25), 0.16 + 0.24 * pos(-Math.sin(ph - 0.55)), 0.02];
    p.aL = [0.36 * amp * Math.sin(ph - 0.25), 0.16 + 0.24 * pos(Math.sin(ph - 0.55)), 0.02];
    p.lean = 0.04 * amp; p.hd = -0.02 * Math.sin(2 * ph - 0.8);
    p.y = MOTION.walkBob * 0.58 * amp * (1 + Math.cos(2 * ph));
  } else {
    p.lR = legFront(ph, 0.13 * amp); p.lL = legFront(ph + Math.PI, 0.13 * amp);
    p.x = 0.008 * Math.sin(ph); p.tilt = -0.018 * Math.sin(ph);
    p.aR = [0.10 + 0.05 * Math.sin(ph - 0.25), 0.14 + 0.10 * Math.sin(ph + 0.15), 0.0];
    p.aL = [0.10 - 0.05 * Math.sin(ph - 0.25), 0.14 - 0.10 * Math.sin(ph + 0.15), 0.0];
    p.hd = 0.024 * Math.sin(ph - 0.5);
    p.y = MOTION.walkBobFront * 0.55 * amp * (1 + Math.cos(2 * ph));
  }
  p.sq = 1 + 0.008 * amp * Math.cos(2 * ph - 0.4);
  p.hy = -0.0025 * Math.cos(2 * ph - 0.7);
  p.tsy = 1 + 0.01 * Math.cos(2 * ph + 0.3);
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
    const p = idle(c), Bk = 28, q = c.f + c.s * 7, bi = Math.floor(q / Bk), bt = (q % Bk) / Bk;
    const G: [number, number][] = [[0.26, 0.78], [0.44, 1.05], [0.20, 0.58], [0.36, 0.88], [0.52, 1.12], [0.30, 0.94]];
    const g0 = G[Math.floor(hash(bi - 1 + c.s) * G.length)], g1 = G[Math.floor(hash(bi + c.s) * G.length)], e = sm(bt * 1.45);
    p.aR = [lerp(g0[0], g1[0], e), lerp(g0[1], g1[1], e), 0.08]; p.hR = 'open'; p.stR = 0.90;
    const h2 = Math.sin(q * 0.08), S = spots(c.B);
    if (h2 > 0.35) { p.aL = aimHand(armTo(c.B, S.hip[0], S.hip[1], 1, 0.76), Math.PI * 0.48); p.hL = 'relax'; p.stL = 0.76; }
    else { p.aL = [0.16 + 0.08 * pos(Math.sin(q * 0.11)), 0.36 + 0.28 * pos(Math.sin(q * 0.11)), 0.04]; p.hL = 'relax'; }
    p.tilt += 0.012 * Math.sin(q * 0.07);
    return p;
  },
  push: (c) => {
    const p = walk(c, 0.85);
    if (c.view === 'side') {
      // Natural two-handed steady ATM push: both palms braced against the ATM cabinet, torso leaning smoothly into the roll
      p.aR = [1.32, 0.14, -0.06];
      p.aL = [1.20, 0.18, -0.06];
      p.lean = 0.14;
      p.hd = -0.05 + 0.015 * Math.sin(c.t * 2.2 + c.s);
      p.look = 0.45 * Math.sin(c.t * 1.4 + c.s);
    } else {
      p.aR = armTo(c.B, 0.06, c.B.shoulderY - 0.04, 1, 0.84);
      p.aL = armTo(c.B, 0.06, c.B.shoulderY - 0.04, 1, 0.84);
      p.stL = p.stR = 0.84;
    }
    p.hR = p.hL = 'open';
    return p;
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
    const p = idle(c), e = sm(c.lf / 11), jab = 0.03 * Math.pow(pos(Math.sin(c.f * 0.18 + c.s)), 4), S = spots(c.B);
    p.aR = c.pointUp ? [2.55 * e + jab, 0.06, 0] : [1.36 * e + jab, 0.08 + 0.08 * (1 - e), 0]; p.hR = 'point';
    p.aL = aimHand(armTo(c.B, S.hip[0], S.hip[1], 1, 0.76), Math.PI * 0.45); p.stL = 0.76;
    p.turn = 0.18 * e; p.look = 0.65 * e; p.tilt -= 0.018 * e; p.brow = 0.006; return p;
  },
  cross: (c) => {
    const p = idle(c), e = sm(c.lf / 10), y = c.B.shoulderY - 0.07;
    p.aR = la(p.aR, aimHand(armTo(c.B, -0.07, y, 1, 0.72), Math.PI * 1.38), e); p.aL = la(p.aL, aimHand(armTo(c.B, -0.05, y - 0.015, 1, 0.72), Math.PI * 1.38), e);
    p.stL = p.stR = lerp(1, 0.72, e); p.hL = p.hR = 'relax';
    p.hd = 0.05 + 0.015 * Math.sin(c.t * 1.6); p.tilt = 0.015;
    p.lR = [0.04, 0, 0, 0.03 * Math.pow(pos(Math.sin(c.f * 0.35)), 2)];
    return p;
  },
  flex: (c) => {
    const p = idle(c), e = sm(c.lf / 10), pumpL = Math.pow(pos(Math.sin(c.f * 0.15)), 2), pumpR = Math.pow(pos(Math.sin(c.f * 0.15 + Math.PI)), 2);
    p.aL = la(p.aL, [1.25 + 0.06 * pumpL, 1.65 - 0.18 * pumpL, 0] as Arm, e); p.aR = la(p.aR, [1.25 + 0.06 * pumpR, 1.65 - 0.18 * pumpR, 0] as Arm, e);
    p.hL = p.hR = 'fist'; p.tilt = 0.025 * (pumpL - pumpR); p.tsy = 1.02 + 0.01 * (pumpL + pumpR); p.hd = -0.03 * (pumpL - pumpR);
    p.lL = [0.09, 0, 0, 0]; p.lR = [0.09, 0, 0, 0]; p.y = 0.003 * (pumpL + pumpR); return p;
  },
  shrug: (c) => {
    const p = idle(c), u = (c.lf % 52) / 52, k = sm(u / 0.25) * (1 - sm((u - 0.72) / 0.24));
    p.sh = 0.011 * k; p.hy = -0.008 * k; p.hd = 0.065 * k; p.brow = 0.014 * k;
    p.aL = [0.34 + 0.20 * k, 0.42 + 0.56 * k, 0.10]; p.aR = [0.34 + 0.20 * k, 0.42 + 0.56 * k, 0.10]; p.hL = p.hR = 'open'; p.stL = p.stR = 0.88; return p;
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
    const p = idle(c), e = sm(c.lf / 10), S = spots(c.B);
    p.aR = la(p.aR, [0.65, 1.25, 0] as Arm, e); p.hR = e > 0.45 ? 'thumb' : 'relax';
    p.aL = aimHand(armTo(c.B, S.hip[0], S.hip[1], 1, 0.76), Math.PI * 0.45); p.stL = 0.76;
    p.hd = 0.07 * sm(c.lf / 8) + 0.015 * Math.sin(c.t * 1.6); p.turn = 0.09; p.look = 0.2; p.tilt = 0.02; return p;
  },
  lookSide: (c) => { const p = idle(c), d = c.dir; p.turn = 0.32 * d; p.look = 0.75 * d; p.hd = -0.04 * d + 0.015 * Math.sin(c.t * 1.2); return p; },
  think: (c) => {
    const p = idle(c), e = sm(c.lf / 10), S = spots(c.B);
    p.aR = la(p.aR, aimHand(armTo(c.B, S.chin[0], S.chin[1], 1, 0.84), Math.PI * 0.92), e); p.stR = lerp(1, 0.84, e); p.hR = 'relax';
    p.aL = la(p.aL, aimHand(armTo(c.B, -0.04, c.B.shoulderY - 0.09, 1, 0.72), Math.PI * 1.42), e); p.stL = lerp(1, 0.72, e);
    p.hd = 0.06 + 0.015 * Math.sin(c.f * 0.10); p.look = 0.55; p.lookY = 0.008; p.turn = 0.09; return p;
  },
  present: (c) => {
    const p = idle(c), e = sm(c.lf / 11), w = Math.sin(c.f * 0.12 + c.s);
    p.aL = la(p.aL, [0.72 + 0.05 * w, 0.45, 0.08] as Arm, e); p.aR = la(p.aR, [0.72 - 0.05 * w, 0.45, 0.08] as Arm, e); p.hL = p.hR = 'open';
    p.tsy = 1.015; p.hd = 0.035 * w; return p;
  },
  proud: (c) => {
    const p = idle(c), b = pos(Math.sin((TAU * c.t) / 2.2 + c.s)), S = spots(c.B), hip = aimHand(armTo(c.B, S.hip[0], S.hip[1], 1, 0.76), Math.PI * 0.45);
    p.aL = hip; p.aR = hip; p.stL = p.stR = 0.76; p.tsy = 1.02 + 0.006 * b; p.y = 0.004 * b; p.hd = 0.04; p.lL = [0.06, 0, 0, 0]; p.lR = [0.06, 0, 0, 0]; return p;
  },
  eureka: (c) => {
    const p = idle(c), e = sm(c.lf / 9), S = spots(c.B);
    p.aR = la(p.aR, [2.65, 0.08, 0] as Arm, e); p.hR = 'point';
    p.aL = aimHand(armTo(c.B, S.hip[0], S.hip[1], 1, 0.76), Math.PI * 0.45); p.stL = 0.76;
    p.y = 0.025 * Math.sin(Math.PI * cl(c.lf / 10)) * (c.lf < 10 ? 1 : 0); p.sq = 1 + 0.025 * Math.sin(Math.PI * cl(c.lf / 10));
    p.lookY = 0.012; p.look = 0.35; p.brow = 0.012; return p;
  },
  pull: (c) => { const p = walk(c); if (c.view !== 'side') { p.aR = [0.38, -0.06, 0]; p.hR = 'fist'; } else p.aL = [-0.55, 0.08, 0]; return p; },
  hoist: (c) => {
    const p = idle(c), ph = TAU * 1.45 * c.t + c.s, pL = 0.5 + 0.5 * Math.sin(ph), pR = 0.5 + 0.5 * Math.sin(ph + Math.PI);
    p.lL = [0.1, 0, 0, 0]; p.lR = [0.1, 0, 0, 0]; p.y = 0;
    p.aL = [2.15 + 0.55 * pL, 0.35 + 0.45 * (1 - pL), 0]; p.aR = [2.15 + 0.55 * pR, 0.35 + 0.45 * (1 - pR), 0]; p.hL = p.hR = 'fist';
    p.tilt = 0.04 * (pL - pR); p.hd = -0.08 + 0.03 * Math.sin(ph); p.lookY = 0.035; p.tsy = 1 + 0.025 * Math.abs(Math.sin(ph)); return p;
  },
  wave: (c) => { const p = idle(c), e = sm(c.lf / 10); p.aR = la(p.aR, [1.95, 0.36 + 0.24 * Math.sin(c.f * 0.34), 0] as Arm, e); p.hR = 'open'; p.hd = 0.035; return p; },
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
    const p = idle(c), e = sm(c.lf / 9), S = spots(c.B), trm = Math.sin(c.f * 1.05 + c.s);
    const ch = aimHand(armTo(c.B, S.cheek[0], S.cheek[1], 1, 0.80), Math.PI * 1.04);
    p.aL = la(p.aL, ch, e); p.aR = la(p.aR, ch, e); p.stL = p.stR = lerp(1, 0.80, e); p.hL = p.hR = 'open';
    const rec = Math.sin(Math.PI * cl(c.lf / 11)) * (c.lf < 11 ? 1 : 0);
    p.lean = -0.05 * e; p.y = 0.012 * rec; p.sq = 1 + 0.028 * rec; p.tsy = 1.018;
    p.hd = 0.008 * trm; p.x += 0.002 * trm; p.shake = 0.32; p.brow = 0.016;
    p.lL = [0.04, -0.01, 0, 0.02 * rec]; p.lR = [0.04, -0.01, 0, 0.02 * rec];
    return p;
  },
  /** cry: shoulders sob gently, one hand rubs the eye, the other hangs limp */
  cry: (c) => {
    const p = idle(c), e = sm(c.lf / 10), S = spots(c.B), sob = Math.pow(pos(Math.sin(c.t * TAU * 1.35 + c.s)), 2), rub = Math.sin(c.f * 0.35);
    p.aR = la(p.aR, aimHand(armTo(c.B, S.eyes[0] + 0.008 * rub, S.eyes[1] + 0.005 * rub, 1, 0.82), Math.PI * 1.02), e); p.stR = lerp(1, 0.82, e); p.hR = 'fist';
    p.aL = la(p.aL, aimHand(armTo(c.B, S.eyes[0] - 0.008 * rub, S.eyes[1], 1, 0.82), Math.PI * 1.02), e * (c.B.look.build === 'female' ? 1 : 0)); p.hL = c.B.look.build === 'female' ? 'fist' : 'relax';
    if (c.B.look.build === 'female') p.stL = lerp(1, 0.82, e);
    p.sh = 0.008 * sob - 0.008; p.hy = -0.008 + 0.004 * sob; p.tsy = 0.99 + 0.012 * sob; p.hd = 0.04 + 0.012 * Math.sin(c.t * 2.1); p.lookY = -0.016;
    p.lL = [0.03, 0, 0, 0.02]; p.lR = [0.03, 0, 0, 0.02]; return p;
  },
  /** fists: firm raised fists at chest height, stern demeanor (restrained natural tremor) */
  fists: (c) => {
    const p = idle(c), e = sm(c.lf / 9), sk = Math.sin(c.t * 15 + c.s), y = c.B.shoulderY + 0.01 + 0.003 * sk;
    p.aL = la(p.aL, aimHand(armTo(c.B, c.B.shoulderX + 0.05, y, 1, 0.82), Math.PI * 0.96), e); p.aR = la(p.aR, aimHand(armTo(c.B, c.B.shoulderX + 0.05, y - 0.004 * sk, 1, 0.82), Math.PI * 0.96), e);
    p.stL = p.stR = lerp(1, 0.82, e); p.hL = p.hR = 'fist';
    p.lean = 0.045; p.tsy = 1.02 + 0.006 * Math.abs(sk); p.sh = 0.008; p.hd = 0.008 * sk; p.brow = -0.012; p.shake = 0.22;
    p.lL = [0.07, -0.04, 0, 0]; p.lR = [0.07, -0.04, 0, 0]; return p;
  },
  /** scratch: one hand scratches the side of the head gently, head tilts, other hand on the hip */
  scratch: (c) => {
    const p = idle(c), e = sm(c.lf / 10), S = spots(c.B), sc = Math.sin(c.f * 0.55);
    p.aR = la(p.aR, aimHand(armTo(c.B, S.temple[0] + 0.006 * sc, S.temple[1] + 0.007 * sc, 1, 0.86), Math.PI * 1.08), e); p.stR = lerp(1, 0.86, e); p.hR = 'claw';
    p.aL = aimHand(armTo(c.B, S.hip[0], S.hip[1], 1, 0.76), Math.PI * 0.45); p.stL = 0.76;
    p.hd = -0.09 * e + 0.012 * Math.sin(c.t * 1.4); p.look = -0.45; p.lookY = 0.008; p.turn = -0.08; p.tilt = 0.02; return p;
  },
  /** scheme: slight lean forward, fingertips lightly together near chest, sly sideways glance */
  scheme: (c) => {
    const p = idle(c), e = sm(c.lf / 10), tap = Math.pow(pos(Math.sin(c.f * 0.32)), 3), y = c.B.shoulderY - 0.03;
    p.aL = la(p.aL, aimHand(armTo(c.B, 0.014 + 0.004 * tap, y, 1, 0.72), Math.PI * 1.18), e); p.aR = la(p.aR, aimHand(armTo(c.B, 0.014 + 0.004 * tap, y, 1, 0.72), Math.PI * 1.18), e);
    p.stL = p.stR = lerp(1, 0.72, e); p.hL = p.hR = 'tips';
    p.lean = 0.06; p.sh = 0.008; p.hd = 0.04; p.look = 0.55; p.turn = 0.14; p.lookY = -0.004;
    p.lL = [0.05, -0.06, 0, 0.02]; p.lR = [0.05, -0.06, 0, 0.02]; p.y = -0.004; return p;
  },
  /** bored: limp arms, sagging posture, slow sway, sighs */
  bored: (c) => {
    const p = idle(c), sw = Math.sin((TAU * c.t) / 6.0 + c.s), sigh = Math.pow(pos(Math.sin((TAU * c.t) / 4.8 + c.s)), 6);
    p.aL = [0.03, 0.02, 0]; p.aR = [0.03, 0.02, 0]; p.stL = p.stR = 1.03;
    p.tsy = 0.98 + 0.015 * sigh; p.sh = -0.01 + 0.008 * sigh; p.hd = 0.05 * sw; p.tilt = 0.025 * sw; p.x = 0.006 * sw; p.look = 0.25 * sw; p.lookY = -0.008;
    p.lL = [0.04, 0, 0, 0.025 * pos(sw)]; p.lR = [0.04, 0, 0, 0.025 * pos(-sw)]; return p;
  },
  /** finger guns: restrained playful point */
  fingerGuns: (c) => {
    const p = idle(c), e = sm(c.lf / 9), kick = Math.pow(pos(Math.sin(c.f * 0.22 + c.s)), 6);
    p.aR = la(p.aR, [1.05 + 0.08 * kick, 0.22, -0.05] as Arm, e); p.aL = la(p.aL, [0.92 + 0.08 * kick, 0.28, -0.05] as Arm, e);
    p.hL = p.hR = 'gun'; p.lean = 0.05; p.hd = 0.05; p.turn = 0.10; p.look = 0.25;
    if (c.view === 'side') { p.lL = [0.16, -0.24, 0.05, 0]; p.lR = [-0.06, -0.18, 0.05, 0]; }
    else { p.lL = [0.12, -0.18, 0, 0]; p.lR = [0.12, -0.18, 0, 0]; }
    return p;
  },
  /** sneak: cautious low step */
  sneak: (c) => {
    const pace = c.pace * 0.55, p = walk(c, 0.85, pace), ph = TAU * pace * c.t + c.s * 2;
    p.lean = 0.10; p.y = -0.006 + 0.006 * pos(Math.cos(2 * ph)); p.lookY = -0.004; p.look = 0.3 * Math.sin(ph * 0.5);
    if (c.view === 'side') { p.lR = legSide(ph, 0.32, 1.1); p.lL = legSide(ph + Math.PI, 0.32, 1.1); p.aR = [0.75, 0.85, -0.15]; p.aL = [0.65, 0.90, -0.15]; }
    else { p.aR = [0.38, 0.95, -0.1]; p.aL = [0.38, 0.95, -0.1]; p.lR = legFront(ph, 0.22); p.lL = legFront(ph + Math.PI, 0.22); }
    p.hL = p.hR = 'relax'; return p;
  },
  /** jump for joy: gentle celebratory hop */
  jump: (c) => {
    const p = idle(c), u = ((c.lf + 2) % 28) / 28;
    const crouch = u < 0.2 ? Math.sin((u / 0.2) * Math.PI) : 0, air = u >= 0.2 && u < 0.8 ? Math.sin(((u - 0.2) / 0.6) * Math.PI) : 0, land = u >= 0.8 ? Math.sin(((u - 0.8) / 0.2) * Math.PI) : 0;
    p.y = 0.08 * air; p.sq = 1 + 0.06 * air - 0.08 * crouch - 0.06 * land;
    p.aL = [lerp(0.35, 2.25, air), 0.25, 0]; p.aR = [lerp(0.35, 2.25, air), 0.25, 0]; p.hL = p.hR = 'open';
    if (c.view === 'side') { p.lL = [0.35 * air, -0.7 * air, 0.1, 0]; p.lR = [0.25 * air, -0.6 * air, 0.1, 0]; }
    else { p.lL = [0.06 + 0.1 * air, 0, 0, 0.22 * air + 0.1 * crouch]; p.lR = [0.06 + 0.1 * air, 0, 0, 0.22 * air + 0.1 * crouch]; }
    p.brow = 0.012; return p;
  },
  /** nervous: hands loosely clasped near belly, slight shoulder tension, eyes glance side to side */
  nervous: (c) => {
    const p = idle(c), e = sm(c.lf / 10), S = spots(c.B), wr = Math.sin(c.f * 0.28 + c.s);
    p.aL = la(p.aL, aimHand(armTo(c.B, S.belly[0] + 0.006 * wr, S.belly[1], 1, 0.78), Math.PI * 1.25), e); p.aR = la(p.aR, aimHand(armTo(c.B, S.belly[0] - 0.006 * wr, S.belly[1] + 0.006, 1, 0.78), Math.PI * 1.25), e);
    p.stL = p.stR = lerp(1, 0.78, e); p.hL = p.hR = 'relax';
    p.sh = 0.007; p.hy = -0.004; p.look = 0.45 * Math.sin(c.f * 0.07 + c.s); p.hd = 0.02 * Math.sin(c.t * 1.6);
    p.lL = [0.02, 0, 0, 0.015 * pos(Math.sin(c.f * 0.2))]; p.lR = [0.02, 0, 0, 0]; p.sweat = 1; return p;
  },
  /** laugh: natural chuckle, slight lean back, hand near belly */
  laugh: (c) => {
    const p = idle(c), e = sm(c.lf / 9), S = spots(c.B), hh = Math.abs(Math.sin(c.t * TAU * 1.45 + c.s));
    p.aR = la(p.aR, aimHand(armTo(c.B, S.belly[0] + 0.03, S.belly[1] + 0.02, 1, 0.78), Math.PI * 1.32), e); p.stR = lerp(1, 0.78, e); p.hR = 'open';
    p.aL = la(p.aL, [0.42, 0.65, 0.08] as Arm, e); p.hL = 'relax';
    p.lean = -0.06 * e; p.y = 0.006 * hh; p.sq = 1 + 0.015 * hh; p.tsy = 1 + 0.012 * hh; p.hd = -0.04 + 0.022 * hh; p.lookY = 0.006; return p;
  },
  /** facepalm: hand comes smoothly to forehead/eyes, subtle head shake */
  facepalm: (c) => {
    const p = idle(c), e = sm(c.lf / 10), S = spots(c.B);
    p.aR = la(p.aR, aimHand(armTo(c.B, S.eyes[0] - 0.02, S.eyes[1] - 0.01, 1, 0.82), Math.PI * 1.0), e); p.stR = lerp(1, 0.82, e); p.hR = 'open';
    p.hd = 0.07 * e + 0.018 * Math.sin(c.t * 1.6); p.hy = -0.008 * e; p.sh = -0.007; p.lean = 0.035; p.lookY = -0.015; return p;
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
  /** plugWire: deep zero-clipping crouch (p.y = 0, flat soles) — bend down, grab loose plug, lift & push straight into rear outlet, release */
  plugWire: (c) => {
    const p = idle(c);
    // Smooth deep crouch over lf=0..16, hold crouch during grab/plug, slight relax after lf=64
    const crouchIn = sm(c.lf / 16);
    const relaxOut = sm((c.lf - 66) / 22);
    const crouch = crouchIn * (1 - 0.16 * relaxOut);
    // 3-phase right-hand action:
    //   Phase 1 (lf=0..18): reach down with open palm to loose cord/plug, close fist at lf=15
    //   Phase 2 (lf=18..52): lift grabbed plug up to outlet height & press firmly into socket
    //   Phase 3 (lf=54..92): release plug & pull hand gently back while checking surroundings
    const liftT = sm((c.lf - 18) / 24);
    const pushPulse = sm((c.lf - 40) / 10) * (1 - sm((c.lf - 54) / 10));
    const pullBackT = sm((c.lf - 56) / 18);
    const glance = Math.sin(c.t * 1.9 + c.s);

    // CRITICAL: p.y = 0 ALWAYS so Math.max(drop(lL), drop(lR)) keeps both shoe soles flush on y=0 with ZERO floor clipping
    p.y = 0;
    p.sq = 1;
    p.lean = (c.view === 'side' ? 0.50 : 0.18) * crouch;
    p.sh = -0.004 * crouch;
    p.hd = (c.view === 'side' ? -0.18 : 0.08) * crouch + 0.04 * glance;
    p.lookY = (-0.022 * (1 - liftT * 0.45)) * crouch;
    p.look = 0.65 * Math.sin(c.t * 1.55 + c.s);

    if (c.view === 'side') {
      // Matched-drop flat-sole athletic crouch (dropR === dropL within 1mm -> both shoes flat on y=0, clean knee silhouette!)
      p.lR = [0.92 * crouch, -1.16 * crouch, 0, 0];
      p.lL = [0.42 * crouch, -1.26 * crouch, 0, 0];

      // Right arm: reach down toward loose floor plug -> lift smoothly to outlet height -> firm push-in -> pull back
      const reachSh = lerp(0.62, 1.06, liftT) + 0.11 * pushPulse - 0.34 * pullBackT;
      const reachEl = lerp(0.06, 0.02, liftT) - 0.06 * pushPulse + 0.30 * pullBackT;
      p.aR = [reachSh * crouchIn, reachEl * crouchIn, 0];

      // Left arm braces naturally near the bent front knee for balance (never drops near floor)
      p.aL = [0.62 * crouch, 0.44 * crouch, 0];
    } else {
      p.lL = [0.14 * crouch, 0, 0, 0.24 * crouch];
      p.lR = [0.14 * crouch, 0, 0, 0.24 * crouch];
      p.aR = [lerp(0.42, 0.68, liftT) * crouchIn, 0.38 * crouchIn, 0];
      p.aL = [0.22 * crouch, 0.32 * crouch, 0];
    }

    // Hand closes around the plug right at lf=15 and stays a tight fist until seated at lf=55
    p.hR = c.lf < 15 ? 'open' : c.lf < 55 ? 'fist' : c.lf < 68 ? 'open' : 'relax';
    p.hL = 'open';
    return p;
  },
  /** lookout: planted-feet sneaky guard watching left & right with shifty darting eyes (never walks in place) */
  lookout: (c) => {
    const p = idle(c), scan = Math.sin(c.t * 1.55 + c.s * 1.7);
    const S = spots(c.B);
    p.lean = 0.045;
    p.sh = 0.008;
    p.turn = 0.24 * scan;
    p.look = 0.88 * Math.sin(c.t * 2.1 + c.s);
    p.hd = -0.04 * scan + 0.015;
    p.aL = aimHand(armTo(c.B, S.hip[0] * 0.92, S.hip[1] + 0.015, 1, 0.78), Math.PI * 0.46);
    p.aR = [0.14 + 0.04 * Math.sin(c.t * 1.3 + c.s), 0.22 + 0.08 * Math.sin(c.t * 1.3 + c.s), 0];
    p.stL = 0.78;
    p.hL = 'relax';
    p.hR = 'relax';
    p.lL = [0.04, 0, 0, 0];
    p.lR = [0.04, 0, 0, 0];
    return p;
  },
  /** typeCode: standing at workbench/laptop typing briskly with natural restrained wrists, planted flat feet (zero floor clipping) */
  typeCode: (c) => {
    const p = idle(c);
    const tapR = Math.sin(c.t * 11.5 + c.s);
    const tapL = Math.sin(c.t * 11.5 + c.s + Math.PI * 0.85);
    const scan = Math.sin(c.t * 1.8 + c.s);
    p.y = 0;
    p.sq = 1;
    p.lean = c.view === 'side' ? 0.14 : 0.05;
    p.hd = (c.view === 'side' ? -0.14 : 0.05) + 0.025 * scan;
    p.lookY = -0.014;
    p.look = 0.28 * scan;
    if (c.view === 'side') {
      p.lL = [0.06, -0.06, 0, 0];
      p.lR = [-0.04, -0.04, 0, 0];
      p.aR = [0.76 + 0.05 * tapR, 0.78 - 0.10 * tapR, -0.18];
      p.aL = [0.70 + 0.05 * tapL, 0.84 - 0.10 * tapL, -0.18];
    } else {
      p.lL = [0.04, 0, 0, 0];
      p.lR = [0.04, 0, 0, 0];
      p.aR = [0.46 + 0.04 * tapR, 0.88 - 0.08 * tapR, -0.12];
      p.aL = [0.46 + 0.04 * tapL, 0.88 - 0.08 * tapL, -0.12];
    }
    p.hR = 'open';
    p.hL = 'open';
    return p;
  },
  /** tinker: standing beside open ATM service panel adjusting internal wiring/boards with natural hands & flat feet */
  tinker: (c) => {
    const p = idle(c);
    const work = Math.sin(c.t * 5.2 + c.s);
    const twist = Math.sin(c.t * 8.4 + c.s + 1.1);
    const glance = Math.sin(c.t * 1.4 + c.s);
    p.y = 0;
    p.sq = 1;
    p.lean = c.view === 'side' ? 0.11 : 0.04;
    p.hd = (c.view === 'side' ? -0.08 : 0.03) + 0.03 * glance;
    p.look = 0.35 * glance;
    if (c.view === 'side') {
      p.lL = [0.07, -0.07, 0, 0];
      p.lR = [-0.05, -0.05, 0, 0];
      p.aR = [1.08 + 0.08 * work, 0.34 + 0.10 * twist, -0.06];
      p.aL = [0.88 - 0.05 * work, 0.56 + 0.06 * twist, -0.04];
    } else {
      p.lL = [0.04, 0, 0, 0];
      p.lR = [0.04, 0, 0, 0];
      p.aR = [0.68 + 0.06 * work, 0.62 + 0.08 * twist, -0.04];
      p.aL = [0.48 - 0.04 * work, 0.72, -0.04];
    }
    p.hR = 'fist';
    p.hL = 'open';
    return p;
  },
};

/** default expression for an act when the story gives none */
const ACT_EXPR: Partial<Record<HoseAct, HoseExpr>> = {
  shockFace: 'shock', cry: 'cry', fists: 'rage', scratch: 'confused', scheme: 'sly', bored: 'bored', fingerGuns: 'sly', sneak: 'suspicious',
  jump: 'laugh', nervous: 'nervous', laugh: 'laugh', facepalm: 'deadpan', dance: 'grin', strut: 'grin', panicJump: 'scared',
  cheer: 'grin', bounce: 'laugh', stomp: 'angry', shout: 'angry', slump: 'sad', tired: 'tired', tiredWalk: 'tired', proud: 'proud',
  wink: 'wink', eureka: 'surprised', think: 'confused', heavyPush: 'tired', run: 'scared', plugWire: 'suspicious', lookout: 'suspicious',
  typeCode: 'sly', tinker: 'suspicious',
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
  if (c.bag && !c.hold && !c.basket) {
    // Natural shopping-bag carry: hand grips the rope handle in a fist with arm held slightly away from the hip
    p.hR = 'fist';
    if (view === 'side') {
      p.aR = [p.aR[0] * 0.45 + 0.14, Math.max(p.aR[1], 0.22), 0];
    } else {
      p.aR = [Math.max(p.aR[0], 0.20), Math.max(p.aR[1], 0.18), 0];
    }
  }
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
  // Suspicious expression adds subtle shifty side-to-side eye darting even when standing or pushing
  if (p.expr === 'suspicious' && c.look === undefined && act !== 'lookout') {
    const shifty = Math.sin(ctx.t * 2.2 + s * 1.3);
    p.look = cl(p.look + 0.65 * shifty, -1, 1);
    p.brow -= 0.005;
  }
  if (c.look !== undefined) p.look = c.look;
  if (c.turn !== undefined) p.turn = c.turn;
  if (c.sweat) p.sweat = 1;
  if (c.handL) p.hL = resolveHand(c.handL);
  if (c.handR) p.hR = resolveHand(c.handR);
  if (HOSE_EXPR[p.expr].x?.includes('sweat')) p.sweat = 1;
  return p;
}

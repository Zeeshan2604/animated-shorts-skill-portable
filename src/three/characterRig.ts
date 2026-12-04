// Exact chars_full 2D Canvas-painted billboard cut-out character rig (zero 3D capsules, spheres, or cylinders).
// Imports all textures, SK proportions, LOOKS, SHAPES, and variable-width screen-space ink directly from
// studio/src/engine/chars_full/charparts.ts, paired with the exact faceLight.ts ball shader.
import * as THREE from 'three';
import type { ParsedPerson } from '../types/studio';
import { faceMaterial, type FaceDims } from './faceLight';
import {
  computeStrideState,
  computeTalkWeight,
  computeWalkWeight,
  rigidLegDrop,
  solveWalkLegFront,
  solveWalkLegSide,
} from './walkPhysics';
import {
  CART_K,
  SHAPES,
  SK,
  LOOKS,
  FACE,
  EXPR,
  limbTex,
  limbTexRC,
  handTex,
  handTexRC,
  stubTexRC,
  footTex,
  footTexRC,
  bootTexRC,
  gloveHandTexRC,
  brassLanternTex,
  pocketWatchTex,
  bodyTex,
  bodyEdgeX,
  headTex,
  hatTex,
  eyesTex,
  browsTex,
  mouthTex,
  accTex,
  basketTex,
  sweatTex,
  steamCloudTex,
  setInkFlip,
  type Who,
  type View,
  type Expr,
  type Vis,
  type HandK,
  type PartTex,
  type InkFill,
} from '../../studio/src/engine/chars_full/charparts';

export type V3 = [number, number, number];
export type ActName =
  | 'idle'
  | 'walk'
  | 'talk'
  | 'push'
  | 'heavyPush'
  | 'climb'
  | 'holdLantern'
  | 'checkWatch'
  | 'floorSit'
  | 'point'
  | 'cross'
  | 'flex'
  | 'shrug'
  | 'slump'
  | 'bounce'
  | 'cheer'
  | 'tired'
  | 'tiredWalk'
  | 'wink'
  | 'lookSide'
  | 'think'
  | 'present'
  | 'proud'
  | 'eureka'
  | 'pull'
  | 'hoist'
  | 'wave'
  | 'stomp'
  | 'drive'
  | 'shout'
  | 'whistle'
  | 'panicJump'
  | 'sprint';

export type PersonP = {
  who: Who;
  p: V3;
  act?: ActName;
  expr?: Expr;
  from?: { act: ActName; expr?: Expr };
  k?: number;
  lf?: number;
  talk?: boolean;
  view?: View | 'auto';
  dir?: 1 | -1;
  look?: number;
  turn?: number;
  pace?: number;
  seed?: number;
  basket?: boolean;
  sweat?: boolean;
  pointUp?: boolean;
  whistle?: boolean;
  whistleBlow?: boolean;
  gloves?: boolean;
  lantern?: boolean;
  watch?: boolean;
  hatOff?: { x: number; y: number; rot: number };
  hatTilt?: number;
  climbY?: number;
  flush?: number;
  flushCol?: string;
  steam?: boolean;
  sit?: boolean;
  bg?: boolean;
  inCar?: boolean;
  hold?: { p: V3; ry: number; sc?: number; id?: number; k?: number };
  gaze?: V3 | 'cam';
  colorOverride?: string;
  walkDist?: number;
};

// ---------- math (verbatim from chars_full/rig.tsx) ----------
const TAU = Math.PI * 2;
const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (t: number) => {
  t = cl(t);
  return t * t * (3 - 2 * t);
};
const backOut = (t: number) => {
  t = cl(t);
  const c = 1.9;
  return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
};
const hash = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const pos = (x: number) => Math.max(0, x);

function ik(
  tx: number,
  ty: number,
  sx: number,
  sy: number,
  L1: number,
  L2: number,
  bend: 1 | -1,
): [number, number] {
  const dx = tx - sx;
  const dy = ty - sy;
  const d = cl(Math.hypot(dx, dy), Math.abs(L1 - L2) + 1e-3, L1 + L2 - 1e-3);
  const base = Math.atan2(dx, -dy);
  const A = Math.acos(cl((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
  const B = Math.acos(cl((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1));
  return [base + bend * A, -bend * (Math.PI - B)];
}

type Arm = [number, number, number];
type Leg = [number, number, number, number];

export type Pose = {
  x: number;
  y: number;
  sq: number;
  lean: number;
  tilt: number;
  tsy: number;
  sh: number;
  hd: number;
  hy: number;
  turn: number;
  look: number;
  lookY: number;
  brow: number;
  hat: number;
  aL: Arm;
  aR: Arm;
  lL: Leg;
  lR: Leg;
  stL: number;
  stR: number;
  hL: HandK;
  hR: HandK;
  expr: Expr;
  vis: Vis;
  blink: boolean;
  sweat: number;
  swing: number;
};

const NUM: (keyof Pose)[] = [
  'x',
  'y',
  'sq',
  'lean',
  'tilt',
  'tsy',
  'sh',
  'hd',
  'hy',
  'turn',
  'look',
  'lookY',
  'brow',
  'hat',
  'stL',
  'stR',
  'sweat',
  'swing',
];

const base = (): Pose => ({
  x: 0,
  y: 0,
  sq: 1,
  lean: 0,
  tilt: 0,
  tsy: 1,
  sh: 0,
  hd: 0,
  hy: 0,
  turn: 0,
  look: 0,
  lookY: 0,
  brow: 0,
  hat: 0,
  aL: [0.08, 0.06, 0],
  aR: [0.08, 0.06, 0],
  lL: [0.03, 0, 0, 0],
  lR: [0.03, 0, 0, 0],
  stL: 1,
  stR: 1,
  hL: 'fist',
  hR: 'fist',
  expr: 'neutral',
  vis: 'M',
  blink: false,
  sweat: 0,
  swing: 0,
});

function blend(a: Pose, b: Pose, k: number): Pose {
  const o = { ...(k < 0.5 ? a : b) } as Pose;
  for (const n of NUM) {
    (o as Record<string, unknown>)[n] = lerp(a[n] as number, b[n] as number, k);
  }
  const la = <T extends number[]>(x: T, y: T) =>
    x.map((v, i) => lerp(v, y[i], k)) as T;
  o.aL = la(a.aL, b.aL);
  o.aR = la(a.aR, b.aR);
  o.lL = la(a.lL, b.lL);
  o.lR = la(a.lR, b.lR);
  return o;
}

type Ctx = {
  f: number;
  t: number;
  lf: number;
  s: number;
  view: View;
  pace: number;
  dir: number;
  pointUp: boolean;
  scale: number;
  speedPerFrame: number;
  walkDist: number;
};

const blinkAt = (f: number, s: number) => {
  const per = 78 + Math.floor(hash(s * 3.1) * 64);
  const ph = (f + Math.floor(hash(s + 9) * per)) % per;
  const cyc = Math.floor((f + Math.floor(hash(s + 9) * per)) / per);
  return ph < 3 || (hash(cyc * 1.7 + s) > 0.65 && ph >= 6 && ph < 8);
};

const armIK = (tx: number, ty: number, bend: 1 | -1, side: View = 'front'): Arm => {
  const sx = side === 'side' ? 0.02 : SK.SX;
  const [a, b] = ik(tx, ty, sx, SK.SY, SK.UA, SK.FA, bend);
  return [a, b, 0];
};
const HIP_HAND: Arm = armIK(0.2, 0.03, 1);

function legSide(ph: number, amp: number, knee = 0.96): Leg {
  return solveWalkLegSide(ph, amp, knee);
}
const legFront = (ph: number, lift = 0.78): Leg => solveWalkLegFront(ph, lift);

function idle(c: Ctx): Pose {
  const p = base();
  const t = c.t;
  const s = c.s;
  const br = Math.sin((TAU * t) / 3.3 + s);
  const ws = Math.sin((TAU * t) / 6.4 + s * 2.3);
  p.tsy = 1 + 0.014 * br;
  p.sh = 0.005 * br;
  p.hy = 0.004 * br;
  p.x = 0.012 * ws;
  p.tilt = -0.022 * ws;
  p.hd = 0.03 * Math.sin((TAU * t) / 4.7 + s * 1.7) + 0.02 * ws;
  const la = Math.sin((TAU * t) / 3.3 + s - 0.7);
  p.aL = [0.09 + 0.02 * la, 0.08 + 0.02 * la, 0];
  p.aR = [0.09 + 0.02 * la, 0.08 + 0.02 * la, 0];
  // Rigid-bone subtle stance relaxation (real knee angle, NEVER scaling leg length)
  p.lL = [0.035 + 0.03 * pos(ws), -0.06 * pos(ws), 0, 0];
  p.lR = [0.035 + 0.03 * pos(-ws), -0.06 * pos(-ws), 0, 0];
  if (c.view === 'side') {
    p.lL = [0.06, -0.06, 0, 0];
    p.lR = [-0.05 + 0.02 * ws, -0.05, 0, 0];
    p.aL = [-0.08, 0.15, 0];
    p.aR = [0.06 + 0.02 * la, 0.18, 0];
  }
  const g = Math.floor((c.f + s * 40) / 70);
  p.look = (hash(g + s) - 0.5) * 0.8 * (hash(g * 3 + s) > 0.5 ? 1 : 0);
  p.blink = blinkAt(c.f, s);
  return p;
}

function walk(c: Ctx, amp = 1, pace = c.pace): Pose {
  const p = idle(c);
  const stride = computeStrideState({
    speedPerFrame: c.speedPerFrame,
    distanceTravelled: c.walkDist,
    timeSec: c.t,
    pace,
    seed: c.s,
    thighLen: SK.T,
    shinLen: SK.S,
  });
  const ph = stride.phase;
  const effAmp = stride.worldLocked ? stride.stepAmp * amp : 0.44 * amp;
  const ampNorm = effAmp / 0.44;
  p.look = 0;

  if (c.view === 'side') {
    p.lR = legSide(ph, effAmp, 0.96);
    p.lL = legSide(ph + Math.PI, effAmp, 0.96);
    // Opposing arms swing cleanly out of phase with legs + soft elbow lag
    p.aR = [
      -0.54 * ampNorm * Math.sin(ph - 0.25),
      0.22 + 0.44 * pos(-Math.sin(ph - 0.72)),
      0,
    ];
    p.aL = [
      0.54 * ampNorm * Math.sin(ph - 0.25),
      0.22 + 0.44 * pos(Math.sin(ph - 0.72)),
      0,
    ];
    p.hd = -0.038 * ampNorm * Math.sin(2 * ph - 0.95);
  } else {
    // True articulated knee-bend lift in front / 3-4 walk (zero leg scaling!)
    p.lR = legFront(ph, 0.76 * ampNorm);
    p.lL = legFront(ph + Math.PI, 0.76 * ampNorm);
    p.aR = [
      0.12 + 0.08 * ampNorm * Math.sin(ph - 0.3),
      0.22 + 0.20 * ampNorm * Math.sin(ph + 0.2),
      0,
    ];
    p.aL = [
      0.12 - 0.08 * ampNorm * Math.sin(ph - 0.3),
      0.22 - 0.20 * ampNorm * Math.sin(ph + 0.2),
      0,
    ];
    p.hd = 0.045 * ampNorm * Math.sin(ph - 0.6);
  }

  // Real physical weight: contact drop (-0.018m) & squash (0.96), passing rise (+0.015m),
  // lateral pelvis shift over stance foot, forward travel lean, and 2-frame lagged head/hat
  const w = computeWalkWeight(ph, stride.dPhasePerFrame, ampNorm, c.view === 'side');
  p.y = w.hipBounceY;
  p.sq = w.squash;
  p.x = w.pelvisShiftX;
  p.tilt = w.pelvisTilt;
  p.lean = w.forwardLean;
  p.hy = w.headLagY;
  p.hat = w.hatLagY;
  p.tsy = w.torsoScaleY;
  return p;
}

function blendArm(a: Arm, b: Arm, k: number): Arm {
  return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
}

const ACTS: Record<ActName, (c: Ctx) => Pose> = {
  idle,
  walk: (c) => walk(c),
  pull: (c) => {
    const p = walk(c);
    if (c.view !== 'side') {
      p.aR = [0.42, -0.08, 0];
      p.hR = 'fist';
    } else p.aL = [-0.7, 0.1, 0];
    return p;
  },
  hoist: (c) => {
    const p = idle(c);
    const ph = TAU * 1.45 * c.t + c.s;
    const pullL = 0.5 + 0.5 * Math.sin(ph);
    const pullR = 0.5 + 0.5 * Math.sin(ph + Math.PI);
    p.lL = [0.1, 0, 0, 0];
    p.lR = [0.1, 0, 0, 0];
    p.y = 0;
    p.aL = [2.15 + 0.55 * pullL, 0.35 + 0.45 * (1 - pullL), 0];
    p.aR = [2.15 + 0.55 * pullR, 0.35 + 0.45 * (1 - pullR), 0];
    p.hL = p.hR = 'fist';
    p.tilt = 0.04 * (pullL - pullR);
    p.hd = -0.08 + 0.03 * Math.sin(ph);
    p.lookY = 0.035;
    p.tsy = 1 + 0.025 * Math.abs(Math.sin(ph));
    return p;
  },
  talk: (c) => {
    const p = idle(c);
    const B = 16;
    const q = c.f + c.s * 7;
    const bi = Math.floor(q / B);
    const bt = (q % B) / B;
    const G: [number, number][] = [
      [0.35, 1.3],
      [0.65, 1.75],
      [0.25, 0.8],
      [0.5, 1.05],
      [0.8, 2.0],
      [0.4, 1.55],
    ];
    const g0 = G[Math.floor(hash(bi - 1 + c.s) * G.length)];
    const g1 = G[Math.floor(hash(bi + c.s) * G.length)];
    const e = backOut(bt * 2.4);
    p.aR = [lerp(g0[0], g1[0], e), lerp(g0[1], g1[1], e), 0.25];
    p.hR = 'open';
    const h2 = Math.sin(q * 0.11);
    p.aL =
      h2 > 0.3
        ? HIP_HAND
        : [0.2 + 0.15 * pos(Math.sin(q * 0.17)), 0.6 + 0.6 * pos(Math.sin(q * 0.17)), 0];
    p.hL = h2 > 0.3 ? 'fist' : 'open';

    // Felt physical weight while talking: stance weight shifts, ribcage breath, emphasis head dips & squash
    const tw = computeTalkWeight(c.f, c.s);
    p.lean = 0.015 * Math.sin(q * 0.09);
    p.x = tw.shiftX;
    p.tilt = tw.tilt;
    p.tsy = tw.torsoScaleY;
    p.sq = tw.squash;
    p.hd += tw.headNod;
    p.hy += tw.headY;
    p.sh += tw.shoulderY;
    if (c.view !== 'side') {
      p.lL = [0.045 - tw.kneeRelaxL * 0.45, tw.kneeRelaxL, 0, 0];
      p.lR = [0.045 - tw.kneeRelaxR * 0.45, tw.kneeRelaxR, 0, 0];
    }
    return p;
  },
  push: (c) => {
    const p = walk(c, 0.9);
    const hy = 1.05 / c.scale - (SK.T + SK.S + SK.FH);
    if (c.view === 'side') {
      p.aR = armIK(0.36, hy, -1, 'side');
      p.aL = armIK(0.34, hy + 0.01, -1, 'side');
      p.lean = 0.13;
    } else if (c.view === 'front') {
      p.aR = armIK(0.13, 0.27, 1);
      p.aL = armIK(0.13, 0.27, 1);
      p.tilt *= 0.5;
    } else {
      p.aR = armIK(0.16, 0.3, 1);
      p.aL = armIK(0.16, 0.3, 1);
    }
    p.hd *= 0.6;
    p.hR = p.hL = 'fist';
    return p;
  },
  heavyPush: (c) => {
    const p = idle(c);
    const strain = Math.sin(c.t * 14 + c.s);
    const heave = Math.sin(c.t * 4.2 + c.s);
    p.lean = 0.56 + 0.04 * heave;
    p.tsy = 1 + 0.025 * Math.abs(strain);
    p.sweat = 1;
    p.brow = -0.012;
    if (c.view === 'side') {
      p.lR = [0.44 + 0.04 * heave, -0.35, -0.11, 0];
      p.lL = [-0.46 - 0.04 * heave, 0.42, 0.06, 0];
      p.aR = [1.84 + 0.05 * strain, -0.18, 0];
      p.aL = [1.74 - 0.05 * strain, -0.12, 0];
      p.hd = -0.26 + 0.04 * strain;
    } else {
      p.lR = [0.16, 0, 0, 0.08];
      p.lL = [0.16, 0, 0, 0.08];
      p.aR = armIK(0.14, 0.44, 1);
      p.aL = armIK(0.14, 0.44, 1);
      p.tilt = -0.18;
      p.hd = 0.08;
    }
    p.hR = p.hL = 'open';
    return p;
  },
  climb: (c) => {
    const p = walk(c, 1.35, c.pace * 1.45);
    const ph = TAU * c.pace * 1.45 * c.t + c.s * 2;
    p.lean = 0.24;
    if (c.view === 'side') {
      p.lR = legSide(ph, 0.68, 1.15);
      p.lL = legSide(ph + Math.PI, 0.68, 1.15);
      p.aR = [-0.85 * Math.sin(ph), 0.75 + 0.35 * pos(-Math.sin(ph)), 0];
      p.aL = [0.85 * Math.sin(ph), 0.75 + 0.35 * pos(Math.sin(ph)), 0];
    }
    p.y = 0.03 * pos(Math.cos(2 * ph));
    return p;
  },
  holdLantern: (c) => {
    const p = idle(c);
    const sw = Math.sin(c.t * 3.1 + c.s);
    p.swing = 0.14 * sw;
    if (c.view === 'side') {
      p.aR = [0.78 + 0.04 * sw, 0.55, 0];
      p.aL = [-0.12, 0.15, 0];
    } else {
      p.aR = [0.45 + 0.04 * sw, 0.65, 0];
      p.aL = [0.08, 0.1, 0];
    }
    p.hR = 'fist';
    return p;
  },
  checkWatch: (c) => {
    const p = idle(c);
    const sw = Math.sin(c.t * 2.5 + c.s);
    p.swing = 0.1 * sw;
    if (c.view === 'side') {
      p.aR = [0.68, 0.48, 0];
      p.aL = [0.95, 1.05, 0];
      p.hd = -0.18;
      p.lookY = -0.025;
    } else {
      p.aR = [0.38, 0.52, 0];
      p.aL = armIK(0.08, 0.36, 1);
      p.hd = 0.12;
      p.look = -0.45;
      p.lookY = -0.025;
    }
    p.hR = p.hL = 'fist';
    return p;
  },
  floorSit: (c) => {
    const p = idle(c);
    const pant = Math.sin((TAU * c.t) / 1.35 + c.s);
    p.tsy = 0.94 + 0.02 * pant;
    p.sh = -0.024 + 0.01 * pant;
    p.hy = -0.025 + 0.008 * pant;
    p.sweat = 1;
    if (c.view === 'side') {
      p.lean = -0.22;
      p.hd = 0.2 + 0.03 * pant;
      p.lL = [-1.42, 0.22, 0.16, 0];
      p.lR = [-1.34, 0.28, 0.16, 0];
      p.aR = [0.22, 0.28, 0];
      p.aL = [-0.26, 0.26, 0];
    } else {
      p.tilt = -0.08 + 0.02 * Math.sin(c.t * 1.4);
      p.hd = 0.11;
      p.lookY = -0.015;
      p.lL = [1.34, -0.05, 0, 0.35];
      p.lR = [1.36, -0.05, 0, 0.35];
      p.aL = [0.3, 0.16, 0];
      p.aR = [0.28, 0.18, 0];
    }
    p.hL = p.hR = 'open';
    return p;
  },
  point: (c) => {
    const p = idle(c);
    const e = backOut(c.lf / 9);
    const jab = 0.07 * Math.pow(pos(Math.sin(c.f * 0.26 + c.s)), 6);
    p.aR = c.pointUp
      ? [2.75 * e + jab, 0.05, 0]
      : [1.52 * e + jab, 0.04 + 0.1 * (1 - e), 0];
    p.hR = 'point';
    p.aL = HIP_HAND;
    p.turn = 0.25 * e;
    p.look = 0.8 * e;
    p.tilt -= 0.03 * e;
    p.brow = 0.008;
    return p;
  },
  cross: (c) => {
    const p = idle(c);
    const e = sm(c.lf / 8);
    p.aR = blendArm(p.aR, armIK(-0.11, 0.24, 1), e);
    p.aL = blendArm(p.aL, armIK(-0.08, 0.21, 1), e);
    p.hd = 0.07 + 0.02 * Math.sin(c.t * 2);
    p.tilt = 0.025;
    p.lR = [0.06, 0, 0, 0.07 * Math.pow(pos(Math.sin(c.f * 0.55)), 2)];
    return p;
  },
  flex: (c) => {
    const p = idle(c);
    const e = backOut(c.lf / 8);
    const pumpL = Math.pow(pos(Math.sin(c.f * 0.2)), 2);
    const pumpR = Math.pow(pos(Math.sin(c.f * 0.2 + Math.PI)), 2);
    p.aL = blendArm(p.aL, [1.4 + 0.08 * pumpL, 1.9 - 0.25 * pumpL, 0], e);
    p.aR = blendArm(p.aR, [1.4 + 0.08 * pumpR, 1.9 - 0.25 * pumpR, 0], e);
    p.tilt = 0.04 * (pumpL - pumpR);
    p.tsy = 1.03 + 0.015 * (pumpL + pumpR);
    p.hd = -0.05 * (pumpL - pumpR);
    p.lL = [0.12, 0, 0, 0];
    p.lR = [0.12, 0, 0, 0];
    p.y = 0.008 * (pumpL + pumpR);
    return p;
  },
  shrug: (c) => {
    const p = idle(c);
    const u = (c.lf % 40) / 40;
    const k = sm(u / 0.2) * (1 - sm((u - 0.7) / 0.25));
    p.sh = 0.014 * k;
    p.hy = -0.012 * k;
    p.hd = 0.1 * k;
    p.brow = 0.018 * k;
    p.aL = [0.38 + 0.28 * k, 0.45 + 0.95 * k, 0.25];
    p.aR = [0.38 + 0.28 * k, 0.45 + 0.95 * k, 0.25];
    p.hL = p.hR = 'open';
    return p;
  },
  slump: (c) => {
    const p = idle(c);
    const sigh = Math.pow(pos(Math.sin((TAU * c.t) / 2.8 + c.s)), 4);
    p.tsy = 0.96 + 0.025 * sigh;
    p.sh = -0.025 + 0.02 * sigh;
    p.hy = -0.03;
    p.lookY = -0.025;
    p.hd = 0.05;
    p.aL = [0.02, 0.03, 0];
    p.aR = [0.02, 0.03, 0];
    p.stL = p.stR = 1.05;
    p.lL = [0.04, 0, 0, 0.05];
    p.lR = [0.04, 0, 0, 0.05];
    p.tilt = 0.02 * Math.sin(c.t);
    return p;
  },
  bounce: (c) => {
    const p = idle(c);
    const P = 17;
    const u = ((c.f + c.s * 5) % P) / P;
    const air = u < 0.72 ? Math.sin((Math.PI * u) / 0.72) : 0;
    const land = u >= 0.72 ? Math.sin((Math.PI * (u - 0.72)) / 0.28) : 0;
    p.y = 0.13 * air;
    p.sq = 1 + 0.07 * air - 0.12 * land;
    const arm = 2.35 + 0.25 * Math.sin(TAU * u - 0.8);
    p.aL = [arm, 0.25 + 0.2 * land, 0];
    p.aR = [arm, 0.25 + 0.2 * land, 0];
    p.hL = p.hR = 'open';
    p.lL = [0.06, 0, 0, 0.18 * air];
    p.lR = [0.06, 0, 0, 0.18 * air];
    p.hat = 0.025 * land;
    p.brow = 0.012;
    return p;
  },
  cheer: (c) => {
    const p = idle(c);
    const w = Math.sin(c.f * 0.4 + c.s);
    const e = backOut(c.lf / 8);
    p.aL = blendArm(p.aL, [2.5 + 0.12 * w, 0.3, 0], e);
    p.aR = blendArm(p.aR, [2.5 - 0.12 * w, 0.3, 0], e);
    p.hL = p.hR = 'open';
    p.y = 0.02 * pos(Math.sin(c.f * 0.4));
    p.hd = 0.05 * w;
    return p;
  },
  tired: (c) => {
    const p = idle(c);
    const pant = Math.sin((TAU * c.t) / 1.05 + c.s);
    p.tsy = 0.98 + 0.026 * pant;
    p.sh = 0.012 * pant - 0.02;
    p.hy = -0.02 + 0.008 * pant;
    p.aR = [0.0, 0.0, 0];
    p.stR = 1.16;
    p.aL = [0.05, 0.04, 0];
    p.stL = 1.04;
    p.tilt = -0.1 + 0.01 * Math.sin(c.t * 1.7);
    p.hd = 0.13;
    p.lookY = -0.012;
    p.x = -0.02 + 0.008 * Math.sin((TAU * c.t) / 1.6);
    p.lL = [0.06, 0, 0, 0.06];
    p.lR = [0.02, 0, 0, 0.02];
    p.sweat = 1;
    p.swing = 0.04 * Math.sin((TAU * c.t) / 1.6 + 1);
    if (c.view === 'side') {
      p.lean = 0.12;
      p.tilt = 0;
      p.hd = -0.1;
      p.aR = [-0.04, 0, 0];
      p.lL = [0.05, -0.12, 0, 0];
      p.lR = [-0.05, -0.12, 0, 0];
    }
    return p;
  },
  tiredWalk: (c) => {
    const pace = c.pace * 0.62;
    const p = walk(c, 0.72, pace);
    const ph = TAU * pace * c.t + c.s * 2;
    p.tsy = 0.98 + 0.02 * Math.cos(2 * ph);
    p.sweat = 1;
    p.stR = 1.16;
    p.lookY = -0.015;
    if (c.view === 'side') {
      p.lean = 0.17;
      p.hd = -0.12 - 0.03 * Math.sin(2 * ph);
      p.aR = [-0.12 + 0.05 * Math.sin(ph), 0.02, 0];
      p.aL = [0.3 * Math.sin(ph - 0.3), 0.15, 0];
    } else {
      p.tilt = -0.09 + 0.03 * Math.sin(ph);
      p.hd = 0.12;
      p.aR = [0.0, 0.0, 0];
    }
    p.swing = 0.12 * Math.sin(ph - 0.8);
    p.y *= 0.4;
    return p;
  },
  wink: (c) => {
    const p = idle(c);
    const e = backOut(c.lf / 7);
    p.aR = blendArm(p.aR, [0.8, 1.55, 0], e);
    p.hR = e > 0.4 ? 'thumb' : 'fist';
    p.aL = HIP_HAND;
    p.hd = 0.11 * sm(c.lf / 6) + 0.02 * Math.sin(c.t * 2);
    p.turn = 0.12;
    p.look = 0.25;
    p.tilt = 0.03;
    p.y = 0.03 * Math.sin(Math.PI * cl(c.lf / 7)) * (c.lf < 7 ? 1 : 0);
    return p;
  },
  lookSide: (c) => {
    const p = idle(c);
    const d = c.dir;
    p.turn = 0.4 * d;
    p.look = 0.9 * d;
    p.hd = -0.05 * d + 0.02 * Math.sin(c.t * 1.3);
    return p;
  },
  think: (c) => {
    const p = idle(c);
    const e = sm(c.lf / 8);
    p.aR = blendArm(p.aR, armIK(0.04, SK.NECK + SK.HC - SK.RY * 0.92, 1), e);
    p.aL = blendArm(p.aL, armIK(-0.13, 0.17, 1), e);
    p.hd = 0.09 + 0.025 * Math.sin(c.f * 0.15);
    p.look = 0.7;
    p.lookY = 0.012;
    p.turn = 0.12;
    return p;
  },
  present: (c) => {
    const p = idle(c);
    const e = backOut(c.lf / 9);
    const w = Math.sin(c.f * 0.18 + c.s);
    p.aL = blendArm(p.aL, [1.05 + 0.08 * w, 0.5, 0.2], e);
    p.aR = blendArm(p.aR, [1.05 - 0.08 * w, 0.5, 0.2], e);
    p.hL = p.hR = 'open';
    p.tsy = 1.02;
    p.hd = 0.06 * w;
    p.y = 0.04 * Math.sin(Math.PI * cl(c.lf / 9)) * (c.lf < 9 ? 1 : 0);
    return p;
  },
  proud: (c) => {
    const p = idle(c);
    const b = pos(Math.sin((TAU * c.t) / 1.3 + c.s));
    p.aL = HIP_HAND;
    p.aR = HIP_HAND;
    p.tsy = 1.03 + 0.01 * b;
    p.y = 0.012 * b;
    p.hd = 0.06;
    p.lL = [0.09, 0, 0, 0];
    p.lR = [0.09, 0, 0, 0];
    return p;
  },
  eureka: (c) => {
    const p = idle(c);
    const e = backOut(c.lf / 7);
    p.aR = blendArm(p.aR, [2.95, 0.05, 0], e);
    p.hR = 'point';
    p.aL = HIP_HAND;
    p.y = 0.09 * Math.sin(Math.PI * cl(c.lf / 9)) * (c.lf < 9 ? 1 : 0);
    p.sq = 1 + 0.06 * Math.sin(Math.PI * cl(c.lf / 9));
    p.lookY = 0.015;
    p.look = 0.4;
    p.brow = 0.015;
    p.hat = 0.03 * Math.sin(Math.PI * cl((c.lf - 4) / 8));
    return p;
  },
  wave: (c) => {
    const p = idle(c);
    const e = backOut(c.lf / 8);
    p.aR = blendArm(p.aR, [2.3, 0.35 + 0.4 * Math.sin(c.f * 0.55), 0], e);
    p.hR = 'open';
    p.hd = 0.05;
    return p;
  },
  stomp: (c) => {
    const p = idle(c);
    const ph = ((c.lf / 30) * (TAU / 0.3)) % TAU;
    const cyc = ph / TAU;
    const slam = cyc < 0.52 ? sm(cyc / 0.52) : 1 - Math.pow((cyc - 0.52) / 0.48, 2.3);
    const hit = cyc > 0.84 ? Math.sin(((cyc - 0.84) / 0.16) * Math.PI) : 0;
    p.lR =
      c.view === 'side'
        ? [-0.95 * slam, 1.05 * slam, 0, 0]
        : [0.06 * slam, 0, 0, 0.78 * slam];
    p.lL = c.view === 'side' ? [0.1, -0.06, 0, 0] : [0.04, 0, 0, 0];
    p.y = -0.025 * hit + 0.022 * slam;
    p.sq = 1 - 0.085 * hit + 0.03 * slam;
    p.tsy = 1 + 0.045 * hit;
    const shake = Math.sin(c.t * 44) * 0.035;
    p.aL = [0.6 + 0.28 * slam, 1.55, 0];
    p.aR = [0.6 + 0.28 * (1 - slam), 1.55, 0];
    p.hL = p.hR = 'fist';
    p.tilt = shake;
    p.hd = -0.07 + shake * 1.4;
    p.brow = -0.008;
    p.hat = 0.015 * hit;
    return p;
  },
  drive: (c) => {
    const p = idle(c);
    const steer = 0.04 * Math.sin(c.t * 2.4 + c.s);
    if (c.view === 'side') {
      p.aR = [1.32 + steer, 0.24, 0];
      p.aL = [1.22 - steer, 0.32, 0];
    } else {
      p.aR = armIK(-0.02 + steer * 0.2, 0.23, 1);
      p.aL = armIK(0.02 - steer * 0.2, 0.23, 1);
    }
    p.hR = p.hL = 'fist';
    p.hd = 0.025 * Math.sin(c.t * 1.6 + c.s);
    return p;
  },
  whistle: (c) => {
    const p = idle(c);
    const w = Math.sin(c.f * 0.85 + c.s);
    p.aR = [2.67, 2.29, 0];
    p.aL = [2.25 + 0.24 * w, 0.34 + 0.16 * w, 0];
    p.hR = 'fist';
    p.hL = 'open';
    p.hd = 0.04 * w;
    p.tilt = 0.03 * w;
    p.tsy = 1.02 + 0.015 * Math.abs(w);
    p.brow = -0.01;
    return p;
  },
  shout: (c) => {
    const p = idle(c);
    const shake = Math.sin(c.f * 0.72 + c.s);
    p.aR = [2.25 + 0.24 * shake, 0.32 + 0.16 * shake, 0];
    p.aL = [1.12, 0.45, 0];
    p.hR = 'fist';
    p.hL = 'open';
    p.hd = 0.09 * shake;
    p.tilt = 0.055 * shake;
    p.brow = -0.014;
    p.tsy = 1.03 + 0.02 * Math.abs(shake);
    return p;
  },
  panicJump: (c) => {
    const p = idle(c);
    const u = cl(c.lf / 18);
    const trm = Math.sin(c.f * 1.65 + c.s);
    const crouch = u < 0.18 ? Math.sin((u / 0.18) * Math.PI) : 0;
    const air = u >= 0.18 && u < 0.74 ? Math.sin(((u - 0.18) / 0.56) * Math.PI) : 0;
    const land = u >= 0.74 && u < 0.94 ? Math.sin(((u - 0.74) / 0.2) * Math.PI) : 0;
    p.y = 0.15 * air - 0.02 * crouch - 0.015 * land;
    p.sq = 1 + 0.11 * air - 0.13 * crouch - 0.09 * land;
    p.aL = [2.05 + 0.14 * trm, 0.42, 0];
    p.aR = [1.85 - 0.14 * trm, 0.48, 0];
    p.hL = p.hR = 'open';
    p.lL = [0.08 + 0.06 * air, 0, 0, 0.22 * air + 0.16 * crouch];
    p.lR = [0.08 + 0.06 * air, 0, 0, 0.22 * air + 0.16 * crouch];
    p.hd = 0.045 * trm;
    p.tilt = 0.03 * trm;
    p.brow = 0.02;
    p.sweat = 1;
    return p;
  },
  sprint: (c) => {
    const p = walk(c, 1.45, c.pace * 2.2);
    const ph = TAU * (c.pace * 2.2) * c.t + c.s * 2;
    if (c.view === 'side') {
      p.lean = 0.28;
      p.lR = legSide(ph, 0.72, 1.35);
      p.lL = legSide(ph + Math.PI, 0.72, 1.35);
      p.aR = [-0.95 * Math.sin(ph), 1.35, 0];
      p.aL = [0.95 * Math.sin(ph), 1.35, 0];
    } else {
      p.lR = [0.22 * Math.sin(ph), 0, 0, 0.48 * pos(Math.sin(ph))];
      p.lL = [0.22 * Math.sin(ph + Math.PI), 0, 0, 0.48 * pos(Math.sin(ph + Math.PI))];
      p.aR = [0.45 + 0.55 * Math.sin(ph), 1.35, 0];
      p.aL = [0.45 - 0.55 * Math.sin(ph), 1.35, 0];
      p.tilt = 0.075 * Math.sin(ph);
    }
    p.y = 0.055 * Math.abs(Math.sin(ph));
    p.sq = 1 + 0.05 * Math.abs(Math.sin(ph));
    p.hL = p.hR = 'fist';
    p.sweat = 1;
    return p;
  },
};

function applyGrip(
  p: Pose,
  c: PersonP,
  view: View,
  dir: number,
  cam: THREE.Vector3,
  S: number,
) {
  const yaw = Math.atan2(cam.x - c.p[0], cam.z - c.p[2]);
  const h = c.hold!;
  const sc = (h.sc ?? 1) * CART_K;
  const k = h.k ?? 1;
  if (k <= 0) return;
  const side = view === 'side';
  const sq = Math.sqrt(p.sq);
  const sx = (dir * S) / sq;
  const sy = S * p.sq;
  const drop = (l: Leg) =>
    SK.T * (1 - l[3]) * Math.cos(l[0]) + SK.S * Math.cos(l[0] + l[1]) + SK.FH;
  const hipY = Math.max(drop(p.lL), drop(p.lR)) + p.y;
  const tr = -p.lean + p.tilt;
  const right = [Math.cos(yaw), -Math.sin(yaw)];
  const r = h.ry;
  const hx = h.p[0] - 0.3 * sc * Math.cos(r);
  const hz = h.p[2] + 0.3 * sc * Math.sin(r);
  const bz = [Math.sin(r), Math.cos(r)];
  const local = (t: number): [number, number] => {
    let wx = hx + bz[0] * t * sc;
    let wz = hz + bz[1] * t * sc;
    let wy = 1.0 * sc;
    const nx = Math.sin(yaw);
    const nz = Math.cos(yaw);
    const den = (wx - cam.x) * nx + (wz - cam.z) * nz;
    if (Math.abs(den) > 1e-4) {
      const k2 = Math.min(
        3,
        Math.max(0.3, ((c.p[0] - cam.x) * nx + (c.p[2] - cam.z) * nz) / den),
      );
      wx = cam.x + (wx - cam.x) * k2;
      wz = cam.z + (wz - cam.z) * k2;
      wy = cam.y + (wy - cam.y) * k2;
    }
    wx -= c.p[0];
    wz -= c.p[2];
    const x = (wx * right[0] + wz * right[1]) / sx - p.x;
    const y = (wy + 0.03) / sy - hipY;
    return [
      x * Math.cos(-tr) - y * Math.sin(-tr),
      x * Math.sin(-tr) + y * Math.cos(-tr),
    ];
  };
  let a = local(-0.12);
  let b = local(0.12);
  if (a[0] > b[0]) [a, b] = [b, a];
  if (side) a = b = local(0);
  const solve = (t: [number, number], s: number, shx: number, st: number): Arm => {
    const [u, e] = ik(
      s * t[0],
      t[1],
      s * shx,
      SK.SY * p.tsy + p.sh,
      SK.UA * st,
      SK.FA * st,
      side ? -1 : 1,
    );
    return [u, e, 0];
  };
  const hL = solve(a, side ? 1 : -1, side ? -0.025 : -SK.SX, p.stL);
  const hR = solve(b, 1, side ? 0.02 : SK.SX, p.stR);
  p.aL = blendArm(p.aL, hL, k);
  p.aR = blendArm(p.aR, hR, k);
  p.hL = p.hR = 'fist';
}

function applyCarry(p: Pose, c: PersonP, view: View, S: number) {
  const side = view === 'side';
  const sy = S * p.sq;
  const tr = -p.lean + p.tilt;
  const drop = (l: Leg) => rigidLegDrop(l, SK.T, SK.S, SK.FH);
  const hipY = Math.max(drop(p.lL), drop(p.lR)) + p.y;
  const rot = (x: number, y: number, a: number): [number, number] => [
    x * Math.cos(a) - y * Math.sin(a),
    x * Math.sin(a) + y * Math.cos(a),
  ];
  const shx = side ? 0.02 : SK.SX;
  const shY = SK.SY * p.tsy + p.sh;
  const a = p.aR;
  const st = p.stR;
  const sh = rot(shx, shY, tr);
  let ang = tr + a[0];
  const el = rot(0, -SK.UA * st, ang);
  ang += a[1];
  const wr = rot(0, -SK.FA * st, ang);
  ang += a[2];
  const hd = rot(0, -0.035, ang);
  const hx = sh[0] + el[0] + wr[0] + hd[0];
  const hy = hipY + sh[1] + el[1] + wr[1] + hd[1];
  const need = 0.34 + (0.02 - c.p[1]) / sy;
  if (hy >= need) return;
  const ty = need + 0.035 - hipY;
  const t = rot(hx, ty, -tr);
  const [u, e] = ik(t[0], t[1], shx, shY, SK.UA * st, SK.FA * st, side ? -1 : 1);
  p.aR = [u, e, 0];
}

function viseme(f: number, s: number): Vis {
  const k = Math.floor((f + s * 5) / 3);
  const h = hash(k * 7.13 + s);
  if (Math.floor((f + s * 11) / 3) % 6 === 5) return 'M';
  return h < 0.12 ? 'M' : h < 0.48 ? 'A' : h < 0.72 ? 'E' : h < 0.88 ? 'O' : 'F';
}

const SEAT_HIP = 0.5;

export function computePose(
  c: PersonP,
  f: number,
  view: View,
  dir: number,
  cam?: THREE.Vector3,
  speedPerFrame = 0,
): Pose {
  const L = LOOKS[c.who];
  const s = c.seed ?? c.who.length * 1.37 + c.p[0] * 3.1 + c.p[2] * 1.7;
  const ctx: Ctx = {
    f,
    t: f / 30,
    lf: c.lf ?? f,
    s,
    view,
    pace: c.pace ?? 1.45,
    dir,
    pointUp: !!c.pointUp,
    scale: L.scale ?? 1,
    speedPerFrame,
    walkDist: c.walkDist ?? speedPerFrame * f,
  };
  let p = (ACTS[c.act ?? 'idle'] ?? ACTS.idle)(ctx);
  p.expr = c.expr ?? 'neutral';
  if (c.from && (c.k ?? 1) < 1) {
    const q = (ACTS[c.from.act] ?? ACTS.idle)({ ...ctx, lf: 999 });
    q.expr = c.from.expr ?? p.expr;
    p = blend(q, p, sm(c.k ?? 1));
  }
  if (c.talk) {
    const tw = computeTalkWeight(f, s);
    p.vis = viseme(f, s);
    p.hd += 0.03 * Math.sin(f * 0.37 + s) + tw.headNod * 0.65;
    p.hy += tw.headY * 0.7;
    p.brow += 0.012 * Math.pow(pos(Math.sin(f * 0.21 + s)), 3);
    p.x += tw.shiftX * 0.45;
    p.tilt += tw.tilt * 0.45;
    p.tsy *= 0.992 + 0.012 * Math.sin((TAU * (f / 30)) / 2.8 + s);
  }
  if (c.hold && cam) applyGrip(p, c, view, dir, cam, L.scale ?? 1);
  if (c.basket && !c.hold) applyCarry(p, c, view, L.scale ?? 1);
  if (c.sit) {
    if (view === 'side') {
      p.lL = c.inCar ? [1.45, -1.25, 0, 0] : [-1.45, 1.4, 0, 0];
      p.lR = c.inCar ? [1.38, -1.2, 0, 0] : [-1.4, 1.35, 0, 0];
    } else {
      // Rigid-bone bent knees when sitting in front view (NEVER scale leg length!)
      p.lL = [0.54, -0.96, 0.22, 0];
      p.lR = [0.54, -0.96, 0.22, 0];
    }
    const dr = (l: Leg) => rigidLegDrop(l, SK.T, SK.S, SK.FH);
    p.y += SEAT_HIP - Math.max(dr(p.lL), dr(p.lR));
  }
  if (view !== 'side') {
    let g: number | null = null;
    if (c.gaze === 'cam') g = 0;
    else if (c.gaze && cam) {
      const yaw = Math.atan2(cam.x - c.p[0], cam.z - c.p[2]);
      const dx =
        (c.gaze[0] - c.p[0]) * Math.cos(yaw) - (c.gaze[2] - c.p[2]) * Math.sin(yaw);
      g = cl(dx / 0.9, -1, 1) * dir * (view === 'back' ? -1 : 1);
    }
    const a = c.from && (c.k ?? 1) < 1 ? sm(c.k ?? 1) : 1;
    if (g !== null) {
      p.look = lerp(p.look, g, a);
      p.turn = lerp(p.turn, 0.55 * g, a);
      p.hd += -0.13 * g + (c.gaze === 'cam' ? 0.05 * (hash(s) - 0.5) : 0);
    } else {
      const d0 = hash(s * 1.9) > 0.5 ? 1 : -1;
      p.turn += 0.22 * d0;
      p.look += 0.35 * d0;
      p.hd += -0.05 * d0;
    }
  }
  if (c.look !== undefined) p.look = c.look;
  if (c.turn !== undefined) p.turn = c.turn;
  if (c.sweat) p.sweat = 1;
  return p;
}

// ---------- rendering (verbatim from chars_full/rig.tsx) ----------
export const NOINK = 3;
const RC_SUN_OFF: V3 = [8, 9, 7];

const unit = new THREE.PlaneGeometry(1, 1);
const blobGeo = new THREE.CircleGeometry(1, 28);
const blobMat = new THREE.MeshBasicMaterial({
  color: '#282230',
  transparent: true,
  opacity: 0.11,
  depthWrite: false,
});

const mats = new Map<string, THREE.MeshBasicMaterial>();
const TINT = new THREE.Color('#ffffff');
const FAR = 0.74;
const FACE_LIT = 0.2;
const WHITE = new THREE.Color('#ffffff');

const isFace = (k: string) => /^(head|eyes|brows|mouth|acc)/.test(k);

const tintOf = (m: THREE.MeshBasicMaterial, k: string) => {
  const far = k.endsWith('#far');
  if (isFace(k)) {
    m.color
      .copy(WHITE)
      .lerp(TINT, FACE_LIT)
      .multiplyScalar(far ? 0.93 : 1);
  } else {
    m.color.copy(TINT).multiplyScalar(far ? FAR : 1);
  }
};

/** Global light tint of all characters (faces absorb only FACE_LIT = 0.2 so #fdf9f6 heads stay white). */
export function setCharTint(c: THREE.Color) {
  TINT.copy(c);
  mats.forEach((m, k) => tintOf(m, k));
}

const BRIM: Record<string, { y: number; R: number }> = {
  fedora: { y: 0.58, R: 1.42 },
  boater: { y: 0.58, R: 1.34 },
  cap: { y: 0.36, R: 1.28 },
  cloche: { y: 0.32, R: 1.15 },
  shako: { y: 0.58, R: 1.3 },
  toque: { y: 0.58, R: 1.15 },
  tophat: { y: 0.58, R: 1.38 },
  picture: { y: 0.52, R: 1.55 },
  veil: { y: 0.55, R: 1.0 },
  hardhat: { y: 0.54, R: 1.25 },
  souwester: { y: 0.54, R: 1.24 },
};

function faceDims(p: PartTex): FaceDims | null {
  const m = /^(head|hat|body):([a-z0-9_]+):(front|side|back)/.exec(p.key);
  if (!m) return null;
  const kind = m[1] as 'head' | 'hat' | 'body';
  const who = m[2] as Who;
  const L = LOOKS[who];
  const S = SHAPES[who];
  if (!L || !S) return null;
  if (kind === 'body') {
    return {
      w: p.w,
      h: p.h,
      ax: p.ax,
      ay: p.ay * 0.52,
      rx: Math.max(0.16, p.w * 0.38),
      ry: Math.max(0.24, p.h * 0.45),
      kind: 'body',
    };
  }
  const k = L.headK ?? 1;
  const brim = kind === 'head' && L.hat && m[3] !== 'back' ? BRIM[L.hat] : undefined;
  return {
    w: p.w,
    h: p.h,
    ax: p.ax,
    ay: p.ay,
    rx: SK.RX * k * S.w,
    ry: SK.RY * k * S.h,
    kind,
    brim,
  };
}

function mat(p: PartTex, far = false): THREE.Material {
  const k = p.key + (far ? '#far' : '');
  let m = mats.get(k);
  if (!m) {
    const fd = faceDims(p);
    m = fd
      ? (faceMaterial(p.tex, fd, !isFace(k)) as unknown as THREE.MeshBasicMaterial)
      : new THREE.MeshBasicMaterial({
          map: p.tex,
          alphaTest: 0.5,
          alphaToCoverage: true,
          side: THREE.DoubleSide,
          toneMapped: !isFace(k),
        });
    tintOf(m, k);
    mats.set(k, m);
  }
  return m;
}

function makePart(
  p: PartTex,
  x = 0,
  y = 0,
  z = 0,
  sx = 1,
  sy = 1,
  far = false,
): THREE.Mesh {
  const mesh = new THREE.Mesh(unit, mat(p, far));
  mesh.position.set((p.w / 2 - p.ax) * sx + x, (p.ay - p.h / 2) * sy + y, z);
  mesh.scale.set(p.w * sx, p.h * sy, 1);
  mesh.layers.set(NOINK);
  // Allow both head/hat AND body cards to receive soft directional cast shadows
  if (faceDims(p)) {
    mesh.receiveShadow = true;
  }
  mesh.userData.sharedAsset = true;
  return mesh;
}

function addIF(
  parent: THREE.Object3D,
  t: InkFill,
  sy = 1,
  far = false,
  z = 0,
) {
  parent.add(makePart(t.ink, 0, 0, z, 1, sy, far));
  parent.add(makePart(t.fill, 0, 0, z + 0.0015, 1, sy, far));
}

const ZT: Record<
  View,
  { lL: number; lR: number; body: number; aL: number; aR: number; head: number }
> = {
  front: { lL: 0, lR: 0.0004, body: 0.012, aL: 0.02, aR: 0.026, head: 0.036 },
  side: { lL: -0.009, lR: 0.004, body: 0.012, aL: -0.004, aR: 0.026, head: 0.036 },
  back: { lL: 0, lR: 0.0004, body: 0.012, aL: 0.003, aR: 0.006, head: 0.036 },
};

const WHO_ALIAS: Record<string, Who> = {
  baker: 'gaston',
  banker: 'shopper2',
  oldman: 'magee',
  nurse: 'woman',
  teacher: 'grandma',
  paperboy: 'newsboy',
  mechanic: 'man',
};

const EXPR_ALIAS: Record<string, Expr> = {
  excited: 'laugh',
  calm: 'neutral',
  scared: 'panicked',
  annoyed: 'deadpan',
};

export function resolveWho(raw: string): Who {
  if (raw in LOOKS) return raw as Who;
  if (raw in WHO_ALIAS) return WHO_ALIAS[raw];
  return 'youngman';
}

export function resolveExpr(raw?: string): Expr {
  if (!raw) return 'neutral';
  if (raw in EXPR) return raw as Expr;
  if (raw in EXPR_ALIAS) return EXPR_ALIAS[raw];
  return 'neutral';
}

export function resolveAct(raw?: string): ActName {
  if (raw && raw in ACTS) return raw as ActName;
  return 'idle';
}

export function parsedToPersonP(person: ParsedPerson): PersonP {
  const gaze: V3 | 'cam' | undefined =
    person.gaze === 'cam'
      ? 'cam'
      : Array.isArray(person.gaze) && person.gaze.length === 3
        ? person.gaze
        : undefined;
  return {
    who: resolveWho(person.who),
    p: person.p,
    act: resolveAct(person.act),
    expr: resolveExpr(person.expr),
    talk: person.talk,
    view: person.view,
    dir: person.dir,
    look: person.look,
    turn: person.turn,
    gaze,
    sit: person.sit,
    basket: person.basket,
    gloves: person.gloves,
    watch: person.watch,
    inCar: person.inCar,
    sweat: person.sweat,
    steam: person.steam,
    flush: person.flush,
    lantern: person.lantern,
    colorOverride: person.colorOverride,
  };
}

/**
 * Build the exact chars_full layered 2D billboard cut-out character rig for Three.js.
 * Zero 3D capsules, spheres, or cylinders — every part is an alpha-tested PlaneGeometry(1,1) card
 * painted by studio/src/engine/chars_full/charparts.ts and lit by faceLight.ts on layer 3 (NOINK).
 */
export function buildCharsFullCharacter(
  input: ParsedPerson | PersonP,
  f: number,
  cam: THREE.Vector3,
  vel?: THREE.Vector3 | null,
): THREE.Group {
  const c: PersonP =
    'who' in input && input.who in LOOKS
      ? {
          ...(input as PersonP),
          act: resolveAct(input.act),
          expr: resolveExpr(input.expr),
        }
      : parsedToPersonP(input as ParsedPerson);

  const L = LOOKS[c.who];
  const S = L.scale ?? 1;
  const hk = L.headK ?? 1;
  const big = !!L.bigArms;
  const yaw = Math.atan2(cam.x - c.p[0], cam.z - c.p[2]);

  let view: View = c.view && c.view !== 'auto' ? c.view : 'front';
  let dir: 1 | -1 = c.dir ?? 1;
  const sp = vel ? Math.hypot(vel.x, vel.z) : 0;
  if (vel && sp > 0.002) {
    const vx = (vel.x * Math.cos(yaw) - vel.z * Math.sin(yaw)) / sp;
    const vz = (vel.x * Math.sin(yaw) + vel.z * Math.cos(yaw)) / sp;
    if (!c.view || c.view === 'auto') {
      view = Math.abs(vx) > 0.42 ? 'side' : vz >= 0 ? 'front' : 'back';
    }
    if (c.dir === undefined) dir = vx >= 0 ? 1 : -1;
  }
  if (view !== 'side' && c.dir === undefined) dir = 1;

  const p = computePose(c, f, view, dir, cam, sp);
  const side = view === 'side';
  const back = view === 'back';
  const sg = side ? 1 : -1;
  const Z = ZT[view];
  const rc = !!L.rcArms && !big;
  const rc4 = rc && !!L.rcShoulder;
  const rcL = !!L.rcLegs;

  if (rc && !side) {
    for (const kA of ['aL', 'aR'] as const) {
      const a = p[kA];
      const k = Math.min(1, Math.max(0, 1 - (a[0] - 0.15) / 0.5));
      p[kA] = rc4
        ? [a[0] + 0.13 * k, a[1] - 0.1 * k, a[2]]
        : [a[0] + 0.05 * k, a[1] - 0.285 * k, a[2]];
    }
  }

  const root = new THREE.Group();
  root.position.set(c.p[0], c.p[1], c.p[2]);
  root.rotation.set(0, yaw, 0);

  if (!c.inCar) {
    const blob = new THREE.Mesh(blobGeo, blobMat);
    blob.rotation.set(-Math.PI / 2, 0, 0);
    blob.position.set(0, 0.006, 0);
    blob.scale.set(0.27 * S, 0.15 * S, 1);
    blob.userData.sharedAsset = true;
    root.add(blob);
  }

  setInkFlip(dir);
  try {
    const thigh = limbTex(rcL ? 'rcL' : 'leg', SK.T);
    const shin = limbTex(rcL ? 'rcS' : 'shin', SK.S);
    const foot =
      L.outfit === 'sweater'
        ? bootTexRC(L.shoe ?? '#262b26')
        : rcL
          ? footTexRC()
          : footTex(side ? 'side' : 'front', L.shoe ?? '#2a1d1a', L.outfit === 'dress');
    const ua = limbTex(rc ? 'rcU' : big ? 'bigU' : 'arm', SK.UA, FACE);
    const fa = limbTex(rc ? 'rcF' : big ? 'bigF' : 'fore', SK.FA, FACE);
    const rcF = !!L.rcFace;
    const ex = EXPR[p.expr] ?? EXPR.neutral;
    const stroke =
      p.vis === 'M' && ['line', 'smile', 'smirk', 'frown', 'wavy'].includes(ex.m);
    const mK = rcF ? (stroke ? 1.5 : 0.85) : 1;
    const eyeK =
      p.blink && ex.e !== 'closed' && ex.e !== 'happy'
        ? ex.e === 'wink'
          ? 'wink'
          : 'blink'
        : ex.e;

    // Ground solver with CONSTANT rigid thigh + shin lengths (NEVER scale leg length!)
    const drop = (l: Leg) => rigidLegDrop(l, SK.T, SK.S, SK.FH);
    const hipY = Math.max(drop(p.lL), drop(p.lR)) + p.y + (c.climbY ?? 0);
    const torsoRot = -p.lean + p.tilt;

    const RCY = rc4
      ? SK.TOP - 0.038
      : SK.NECK + (SK.HC - SK.RY * 1.045) * hk - 0.02;
    const RCX = rc ? bodyEdgeX(c.who, RCY) + (rc4 ? -0.002 : 0.002) : 0;
    const RCTOP: [number, number] = rc
      ? [bodyEdgeX(c.who, RCY + 0.032) - 0.008, RCY + 0.032]
      : [0, 0];
    const shx = side ? [-0.022, 0.022] : rc ? [-RCX, RCX] : [-SK.SX, SK.SX];
    const hipx = side ? [-0.012, 0.012] : [-SK.HX, SK.HX];
    const turn = side ? 1.15 : p.turn;
    const rx = SK.RX * hk;
    const ry = SK.RY * hk;
    const hat = hatTex(c.who, view);
    const drip = (f * 0.004) % 0.09;
    const gloss = ((Math.sign(
      RC_SUN_OFF[0] * Math.cos(yaw) - RC_SUN_OFF[2] * Math.sin(yaw),
    ) || 1) * dir) as -1 | 1;

    const scaleG = new THREE.Group();
    scaleG.scale.set((dir * S) / Math.sqrt(p.sq), S * p.sq, S);
    root.add(scaleG);

    const hipsG = new THREE.Group();
    hipsG.position.set(0, hipY, 0);
    scaleG.add(hipsG);

    // Rigid 3-joint articulated leg: Hip -> Thigh (SK.T, sy=1) -> Knee -> Shin (SK.S, sy=1) -> Ankle -> Foot
    const buildLeg = (l: Leg, s: number, x: number, z: number, far: boolean) => {
      const lg = new THREE.Group();
      lg.position.set(x, 0, z);
      lg.rotation.set(0, 0, s * l[0]);
      addIF(lg, thigh, 1, far, 0);

      const shinG = new THREE.Group();
      shinG.position.set(0, -SK.T, 0);
      shinG.rotation.set(0, 0, s * l[1]);
      addIF(shinG, shin, 1, far, 0);

      const footG = new THREE.Group();
      footG.position.set(0, -SK.S, 0);
      footG.rotation.set(0, 0, -s * (l[0] + l[1]) + s * l[2]);
      addIF(footG, foot, 1, far, 0.0002);

      shinG.add(footG);
      lg.add(shinG);
      return lg;
    };

    hipsG.add(buildLeg(p.lL, sg, hipx[0], rcL && !side ? Z.body + 0.003 : Z.lL, side));
    hipsG.add(buildLeg(p.lR, 1, hipx[1], rcL && !side ? Z.body + 0.0034 : Z.lR, false));

    const torsoG = new THREE.Group();
    torsoG.position.set(p.x, 0, 0);
    torsoG.rotation.set(0, 0, torsoRot);
    hipsG.add(torsoG);

    torsoG.add(makePart(bodyTex(c.who, view, gloss, c.colorOverride), 0, 0, Z.body, 1, p.tsy, false));

    if (rc && !side) {
      for (const sx of [-1, 1]) {
        const stubG = new THREE.Group();
        stubG.position.set(
          sx * RCTOP[0],
          RCY * p.tsy + p.sh + (RCTOP[1] - RCY),
          (sx < 0 ? Z.aL : Z.aR) - 0.0006,
        );
        addIF(stubG, stubTexRC(sx * (RCX - RCTOP[0]), RCTOP[1] - RCY, rc4), 1, false, 0);
        torsoG.add(stubG);
      }
    }

    const buildArm = (
      a: Arm,
      s: number,
      x: number,
      z: number,
      far: boolean,
      st: number,
      hand: HandK,
      basket: boolean,
      hasLantern = false,
      hasWatch = false,
    ) => {
      const ht = c.gloves
        ? gloveHandTexRC(hand)
        : rc
          ? handTexRC(hand, rc4)
          : handTex(hand, big, FACE);
      const comp = -(torsoRot + s * (a[0] + a[1] + a[2]));
      const uaT = rc
        ? limbTexRC(rc4 ? 'rcU2' : 'rcU', SK.UA, side || rc4 ? 0 : s * 0.008)
        : ua;
      const faT = rc
        ? limbTexRC(rc4 ? 'rcF2' : 'rcF', SK.FA, side || rc4 ? 0 : s * 0.004)
        : fa;

      const ag = new THREE.Group();
      ag.position.set(x, (rc && !side ? RCY : SK.SY) * p.tsy + p.sh, z);
      ag.rotation.set(0, 0, s * a[0]);
      addIF(ag, uaT, st, far, 0);

      const foreG = new THREE.Group();
      foreG.position.set(0, -SK.UA * st, 0);
      foreG.rotation.set(0, 0, s * a[1]);
      addIF(foreG, faT, st, far, 0);

      const handG = new THREE.Group();
      handG.position.set(0, -SK.FA * st, 0);
      handG.rotation.set(0, 0, s * a[2]);
      addIF(handG, ht, 1, far, 0.0004);

      if (basket) {
        const bg = new THREE.Group();
        bg.rotation.set(0, 0, comp + p.swing);
        bg.add(makePart(basketTex(), 0, 0, -0.0012, 1, 1, far));
        handG.add(bg);
      }
      if (hasLantern) {
        const lg = new THREE.Group();
        lg.rotation.set(0, 0, comp + p.swing);
        lg.position.set(0.01, -0.005, 0.004);
        lg.add(makePart(brassLanternTex(), 0, 0, 0.001, 1, 1, far));
        handG.add(lg);
      }
      if (hasWatch) {
        const wg = new THREE.Group();
        wg.rotation.set(0, 0, comp + p.swing * 0.5);
        wg.position.set(0.005, -0.005, 0.004);
        wg.add(makePart(pocketWatchTex(), 0, 0, 0.001, 1, 1, far));
        handG.add(wg);
      }

      foreG.add(handG);
      ag.add(foreG);
      return ag;
    };

    const handLY =
      (rc && !side ? RCY : SK.SY) * p.tsy +
      p.sh -
      SK.UA * p.stL * Math.cos(p.aL[0]) -
      SK.FA * p.stL * Math.cos(p.aL[0] + p.aL[1]);
    const handRY =
      (rc && !side ? RCY : SK.SY) * p.tsy +
      p.sh -
      SK.UA * p.stR * Math.cos(p.aR[0]) -
      SK.FA * p.stR * Math.cos(p.aR[0] + p.aR[1]);

    torsoG.add(
      buildArm(
        p.aL,
        sg,
        shx[0],
        !back && handLY > SK.NECK + 0.05 ? Z.head + 0.016 : Z.aL,
        side,
        p.stL,
        p.hL,
        false,
        false,
        !!c.watch,
      ),
    );
    torsoG.add(
      buildArm(
        p.aR,
        1,
        shx[1],
        !back && handRY > SK.NECK + 0.05 ? Z.head + 0.018 : Z.aR,
        false,
        p.stR,
        p.hR,
        !!c.basket,
        !!c.lantern,
        false,
      ),
    );

    const neckG = new THREE.Group();
    neckG.position.set(0, SK.NECK * p.tsy + p.sh * 0.6 + p.hy, Z.head);
    neckG.rotation.set(0, 0, p.hd);
    torsoG.add(neckG);

    const headG = new THREE.Group();
    headG.position.set(0, SK.HC * hk, 0);
    neckG.add(headG);

    headG.add(makePart(headTex(c.who, view, c.flush ?? 0, c.flushCol), 0, 0, 0, 1, 1, false));

    if (!back) {
      const faceG = new THREE.Group();
      faceG.position.set((side ? 0.12 : 0.16) * turn * hk, p.lookY * hk, 0.002);
      faceG.scale.set(hk * (1 - 0.22 * Math.min(1, Math.abs(turn))), hk, 1);
      faceG.add(
        makePart(eyesTex(eyeK, p.look * 2.2, rcF), p.look * 0.024, rcF ? 0.02 : -0.004, 0.001),
      );
      faceG.add(
        makePart(browsTex(ex.b, rcF), p.look * 0.014, (rcF ? 0.086 : 0.066) + p.brow, 0.0015),
      );
      faceG.add(
        makePart(
          mouthTex(ex.m, p.vis),
          p.look * 0.016 + (side ? 0.012 : 0),
          rcF ? -0.088 : -0.112,
          0.001,
          mK,
          mK,
        ),
      );
      faceG.add(makePart(accTex(c.who), 0, 0, 0.002));
      headG.add(faceG);
    }

    if (hat) {
      const hatG = new THREE.Group();
      hatG.position.set(c.hatOff?.x ?? 0, c.hatOff?.y ?? 0, 0);
      hatG.rotation.set(0, 0, (c.hatOff?.rot ?? 0) + (c.hatTilt ?? 0));
      hatG.add(makePart(hat, side ? 0.01 : 0, p.hat, 0.006));
      headG.add(hatG);
    }

    if (p.sweat > 0.5 && !back) {
      headG.add(makePart(sweatTex(), rx * 0.92, ry * 0.45 - drip, 0.008));
    }

    if (c.steam && !back) {
      for (const sx of [-1, 1]) {
        for (let j = 0; j < 2; j++) {
          const u = ((f / 30) * 1.9 + j * 0.5 + (sx > 0 ? 0.22 : 0)) % 1;
          const sc = (0.55 + u * 0.65) * (1 - u * 0.25);
          headG.add(
            makePart(
              steamCloudTex(),
              sx * (rx * 1.05 + u * 0.16),
              ry * 0.48 + u * 0.24,
              0.007 + j * 0.0004,
              sx * sc,
              sc,
            ),
          );
        }
      }
    }
  } finally {
    setInkFlip(1);
  }

  return root;
}

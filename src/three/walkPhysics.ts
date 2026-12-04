// Pure walk-cycle kinematics, rigid-bone knee bending, foot-locking stride cadence,
// and physical weight physics shared between the live viewport rig and Remotion renderer.

export type LegAngles = [number, number, number, number]; // [hipRot, kneeRot, ankleTilt, unused=0]

export const clamp = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, v));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const pos = (x: number) => Math.max(0, x);
export const smoothstep = (x: number) => {
  const t = clamp(x, 0, 1);
  return t * t * (3 - 2 * t);
};

export interface StrideInput {
  /** Frame-rate speed in metres per frame: hypot(vel.x, vel.z) */
  speedPerFrame: number;
  /** Cumulative arc-length travelled in metres (for zero-slip foot locking) */
  distanceTravelled: number;
  /** Fallback wall-clock time in seconds when walking in place (speed == 0) */
  timeSec: number;
  /** Fallback pace in cycles/sec when walking in place */
  pace: number;
  /** Per-character deterministic phase seed */
  seed: number;
  /** Thigh length in metres */
  thighLen: number;
  /** Shin length in metres */
  shinLen: number;
}

export interface StrideState {
  /** Walk cycle phase in radians (2*PI = full left+right gait cycle) */
  phase: number;
  /** Phase step per frame (dPhase/df) for 2-frame spring lag */
  dPhasePerFrame: number;
  /** Stride swing amplitude in radians (scaled to world speed for foot locking) */
  stepAmp: number;
  /** True when stride is locked to world travel speed */
  worldLocked: boolean;
}

/**
 * Locks walk phase directly to cumulative arc-length travelled so the grounded stance foot
 * moves backward in rig space at -v relative to the pelvis — zero skating / zero sliding.
 */
export function computeStrideState(input: StrideInput): StrideState {
  const legLen = Math.max(0.25, input.thighLen + input.shinLen);
  const v = Math.max(0, input.speedPerFrame);

  if (v > 0.0008) {
    // At amplitude alpha, one half-cycle (PI rad) advances the pelvis by ~2 * legLen * sin(alpha).
    // Pick natural stride amplitude proportional to speed, then lock phase strictly to arc-length / halfStride!
    const stepAmp = clamp(0.20 + (v / 0.055) * 0.28, 0.20, 0.50);
    const halfStride = Math.max(0.22, 2 * legLen * Math.sin(stepAmp));
    const phase = (input.distanceTravelled / halfStride) * Math.PI + input.seed * 0.15;
    const dPhasePerFrame = (v / halfStride) * Math.PI;
    return { phase, dPhasePerFrame, stepAmp, worldLocked: true };
  }

  const phase = Math.PI * 2 * input.pace * input.timeSec + input.seed * 2;
  const dPhasePerFrame = (Math.PI * 2 * input.pace) / 30;
  return { phase, dPhasePerFrame, stepAmp: 0.42, worldLocked: false };
}

/**
 * Side-view articulated 3-joint leg (Hip -> Thigh -> Knee -> Shin -> Ankle -> Foot).
 * NEVER scales leg length (4th element is ALWAYS 0).
 * - Stance (cos(ph) <= 0): subtle heel-strike knee give (-0.14 rad) -> straight passing (-0.05 rad) -> push-off bend (-0.28 rad),
 *   with foot flat on floor during mid-stance, toe-up at heel strike, toe-down at push-off.
 * - Swing (cos(ph) > 0): real knee flexion up to ~0.95 rad lifting the foot cleanly off the ground.
 */
export function solveWalkLegSide(
  ph: number,
  amp: number,
  maxKneeBend = 0.96,
): LegAngles {
  const s = Math.sin(ph);
  const c = Math.cos(ph);
  const swing = pos(c); // 1 at mid-swing, 0 during stance
  const stance = pos(-c); // 1 at mid-stance, 0 during swing

  // Thigh forward/back sweep (+s = leg forward, -s = leg trailing)
  const hipRot = amp * s;

  // Knee flexion (negative bends knee backward naturally):
  // - Swing: deep flexion up to maxKneeBend as leg folds and swings through
  // - Heel-strike contact (s > 0.5, c near 0): gentle shock-absorption give (-0.14)
  // - Mid-stance passing (stance peak): nearly straight (-0.05)
  // - Push-off (s < -0.4): pre-swing bend (-0.26)
  const heelContact = Math.pow(pos(s), 2) * (1 - swing) * (1 - stance * 0.7);
  const pushOff = Math.pow(pos(-s), 2) * (1 - swing * 0.6);
  const kneeRot = -(
    0.05 +
    maxKneeBend * Math.pow(swing, 1.65) +
    0.11 * heelContact +
    0.22 * pushOff
  );

  // Foot ankle tilt relative to flat floor (footRot = -(hip+knee) + ankleTilt):
  // - Toe up (+0.24) right at heel strike
  // - Flat (0) through mid-stance
  // - Toe down (-0.36) on trailing push-off
  const toeUp = 0.24 * heelContact;
  const toeDown = -0.36 * pushOff * pos(c + 0.35);
  const ankleTilt = toeUp + toeDown;

  return [hipRot, kneeRot, ankleTilt, 0];
}

/**
 * Front / 3-4 view articulated leg using REAL knee flexion + hip lift (ZERO scale.y shrinking!).
 * Constant rigid bone length (4th element is ALWAYS 0).
 */
export function solveWalkLegFront(ph: number, liftAmp = 0.78): LegAngles {
  const sw = Math.pow(pos(Math.cos(ph)), 1.6);
  // Lift leg via true hip-angle + opposite knee bend so shin hangs naturally while foot rises off floor
  const kneeRot = -(0.04 + liftAmp * sw);
  const hipRot = 0.035 + liftAmp * 0.56 * sw;
  const ankleTilt = -0.14 * sw;
  return [hipRot, kneeRot, ankleTilt, 0];
}

/**
 * Constant-length ground drop height from hip pivot to bottom of foot.
 * Both thigh (SK.T) and shin (SK.S) stay strictly rigid (sy = 1.0 always).
 */
export function rigidLegDrop(
  leg: LegAngles,
  thighLen: number,
  shinLen: number,
  footHeight: number,
): number {
  return (
    thighLen * Math.cos(leg[0]) +
    shinLen * Math.cos(leg[0] + leg[1]) +
    footHeight
  );
}

export interface WalkWeightDynamics {
  /** Vertical hip offset from contact drop (-0.018m) to passing rise (+0.015m) */
  hipBounceY: number;
  /** Compression squash on heel-strike contact (down to ~0.96) */
  squash: number;
  /** Lateral pelvis weight shift over supporting foot */
  pelvisShiftX: number;
  /** Pelvis/torso side tilt toward stance leg */
  pelvisTilt: number;
  /** Forward torso lean into direction of travel */
  forwardLean: number;
  /** 2-frame spring-lagged head vertical bob */
  headLagY: number;
  /** 2-frame spring-lagged hat/hair bob */
  hatLagY: number;
  /** Subtle ribcage breath/stride expansion */
  torsoScaleY: number;
}

/**
 * Physical contact -> passing -> push-off weight dynamics for every step.
 */
export function computeWalkWeight(
  phase: number,
  dPhasePerFrame: number,
  ampNorm: number,
  isSide: boolean,
): WalkWeightDynamics {
  const a = clamp(ampNorm, 0, 1.35);
  // Contact peaks when |sin(phase)| is high (heel strike); passing peaks when |cos(phase)| is high
  const contact = Math.pow(Math.abs(Math.sin(phase)), 2.2);
  const passing = Math.pow(Math.abs(Math.cos(phase)), 2.0);

  const hipBounceY = a * (0.015 * passing - 0.018 * contact);
  const squash = 1 - 0.04 * a * contact + 0.012 * a * passing;

  const pelvisShiftX = (isSide ? 0.008 : 0.024) * a * Math.sin(phase);
  const pelvisTilt = (isSide ? -0.014 : -0.044) * a * Math.sin(phase);
  const forwardLean = isSide ? 0.065 * a : 0.02 * a;

  // 2-frame spring lag on head & hat/hair follow-through
  const phLag = phase - 2 * dPhasePerFrame;
  const contactLag = Math.pow(Math.abs(Math.sin(phLag)), 2.0);
  const passingLag = Math.pow(Math.abs(Math.cos(phLag)), 2.0);
  const headLagY = a * (0.009 * passingLag - 0.010 * contactLag);
  const hatLagY = a * (0.012 * passingLag - 0.011 * contactLag);
  const torsoScaleY = 1 + 0.018 * a * Math.cos(2 * phase + 0.35);

  return {
    hipBounceY,
    squash,
    pelvisShiftX,
    pelvisTilt,
    forwardLean,
    headLagY,
    hatLagY,
    torsoScaleY,
  };
}

export interface TalkWeightDynamics {
  /** Subtle weight shift between left/right stance feet */
  shiftX: number;
  /** Torso/hip counter-tilt */
  tilt: number;
  /** Ribcage breath + stressed-syllable expansion */
  torsoScaleY: number;
  /** Subtle emphasis compression squash on stressed beats */
  squash: number;
  /** Emphasis head nod/dip */
  headNod: number;
  /** Head vertical dip on beat */
  headY: number;
  /** Shoulder counter-lift */
  shoulderY: number;
  /** Unloaded-foot knee relaxation (real knee angle, NOT scaling) */
  kneeRelaxL: number;
  kneeRelaxR: number;
}

/**
 * Felt physical weight while talking: subtle stance weight shifts, ribcage breath,
 * emphasis head nods/dips on stressed beats, and shoulder/hip counter-rotation.
 */
export function computeTalkWeight(
  frame: number,
  seed: number,
): TalkWeightDynamics {
  const q = frame + seed * 7;
  const shift = Math.sin(q * 0.065);
  const breath = Math.sin((Math.PI * 2 * (frame / 30)) / 2.8 + seed);
  // Stressed speech beat impulse (~every 16 frames)
  const beat = Math.pow(pos(Math.sin(q * 0.21 + 0.4)), 3);

  return {
    shiftX: 0.022 * shift,
    tilt: -0.036 * shift + 0.015 * Math.sin(q * 0.13),
    torsoScaleY: 1 + 0.020 * breath + 0.014 * beat,
    squash: 1 - 0.016 * beat,
    headNod: 0.048 * beat - 0.018 * shift,
    headY: -0.008 * beat + 0.004 * breath,
    shoulderY: 0.007 * breath + 0.005 * beat,
    kneeRelaxL: -0.11 * pos(shift),
    kneeRelaxR: -0.11 * pos(-shift),
  };
}

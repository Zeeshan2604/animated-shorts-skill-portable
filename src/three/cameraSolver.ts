// Multi-frame smoothed cinematic camera solver:
// - Cubic/quintic ease-in-out curves (easeRef)
// - Shortest-arc angular interpolation (angLerp) for orbits/arcs
// - Logarithmic distance interpolation (logLerp) for perceptually constant dollies/push-ins
// - Decoupled aim (easeOut lead) vs position (easeInOut follow) + damped settle + micro breathing drift
// - ±5-frame triangular temporal filter over position, target, and FOV (clamped inside each shot)
import * as THREE from 'three';
import type {
  ParsedPerson,
  ParsedTake,
  ShotCameraOverride,
  ShotSize,
} from '../types/studio';

export const SIZE_DISTANCES: Record<ShotSize, number> = {
  ECU: 1.55,
  CU: 2.35,
  MCU: 3.1,
  MS: 4.15,
  FS: 5.4,
  WS: 8.6,
  EWS: 13.0,
};

export interface SolvedCamera {
  position: THREE.Vector3;
  target: THREE.Vector3;
  fov: number;
  dof: number;
  size: ShotSize;
  takeName: string;
}

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

/** Quintic C2 ease-in-out curve ('ref' feel: zero velocity & zero acceleration at endpoints). */
export function easeRef(t: number): number {
  const u = clamp01(t);
  return u * u * u * (u * (6 * u - 15) + 10);
}

/** Cubic ease-out curve so camera aim leads slightly ahead of dolly position on pans. */
export function easeOutCubic(t: number): number {
  const u = clamp01(t);
  return 1 - Math.pow(1 - u, 3);
}

/** Energetic whip-pan S-curve for fast beat transitions. */
export function easeWhip(t: number): number {
  const u = clamp01(t);
  return u < 0.5 ? 8 * u * u * u * u : 1 - Math.pow(-2 * u + 2, 4) / 2;
}

/** Shortest-arc angular interpolation in degrees (never wraps the long way around 360°). */
export function angLerpDeg(a: number, b: number, t: number): number {
  let d = ((b - a + 540) % 360) - 180;
  if (d < -180) d += 360;
  return a + d * t;
}

/** Logarithmic distance interpolation so push-ins / pull-outs move at a perceptually constant speed. */
export function logLerp(a: number, b: number, t: number): number {
  const safeA = Math.max(0.2, a);
  const safeB = Math.max(0.2, b);
  return Math.exp(Math.log(safeA) + (Math.log(safeB) - Math.log(safeA)) * t);
}

/** Gentle damped settle envelope at shot start (subtle organic landing, zero oscillation noise). */
export function settleCurve(localSec: number): number {
  if (localSec <= 0) return 0;
  return 1 - Math.exp(-5.5 * localSec);
}

function resolveSubjectCenter(
  subj: string | string[] | undefined,
  people: ParsedPerson[],
): THREE.Vector3 {
  if (!subj) return new THREE.Vector3(0, 1.0, 7.5);
  const list = Array.isArray(subj) ? subj : [subj];
  const pts: THREE.Vector3[] = [];
  for (const raw of list) {
    const clean = raw.includes(':') ? raw.split(':')[1] : raw;
    const found = people.find((p) => p.who === clean);
    if (found) {
      const yOff = raw.startsWith('arms:') ? 0.92 : 1.08;
      pts.push(new THREE.Vector3(found.p[0], found.p[1] + yOff, found.p[2]));
    }
  }
  if (pts.length === 0) {
    if (people.length > 0) {
      const avg = new THREE.Vector3();
      for (const p of people) {
        avg.add(new THREE.Vector3(p.p[0], p.p[1] + 1.08, p.p[2]));
      }
      return avg.divideScalar(people.length);
    }
    return new THREE.Vector3(0, 1.0, 7.5);
  }
  const center = new THREE.Vector3();
  for (const p of pts) center.add(p);
  return center.divideScalar(pts.length);
}

export function solveRawCameraAtTime(
  takes: ParsedTake[],
  people: ParsedPerson[],
  rt: number,
  shotName: string,
  shotStartSec = 0,
  shotOverride?: ShotCameraOverride,
  shotEndSec?: number,
): SolvedCamera {
  const take =
    takes.find((t) => t.name === shotName) ??
    takes[0] ?? {
      name: shotName,
      why: '',
      keys: [],
    };
  const keys = take.keys;
  let k0 = keys[0];
  let k1 = keys[0];
  let rawT = 0;

  if (keys.length > 1) {
    for (let i = 0; i < keys.length; i++) {
      if (keys[i].time <= rt) {
        k0 = keys[i];
        k1 = keys[Math.min(i + 1, keys.length - 1)];
      }
    }
    if (k0 && k1 && k1.time > k0.time) {
      rawT = clamp01((rt - k0.time) / (k1.time - k0.time));
    }
  }

  const breathX = 0.006 * Math.sin(rt * 0.72);
  const breathY = 0.005 * Math.sin(rt * 0.54 + 1.1);

  if (!k0) {
    const center = resolveSubjectCenter(undefined, people);
    return {
      position: new THREE.Vector3(
        center.x + 1.2 + breathX,
        center.y + 0.65 + breathY,
        center.z + 5.2,
      ),
      target: center,
      fov: shotOverride?.fov ?? 42,
      dof: shotOverride?.dof ?? 0,
      size: 'FS',
      takeName: take.name,
    };
  }

  const style = shotOverride?.transition ?? (k0.move === 'dolly' ? 'dolly' : 'arc');
  const eAim = style === 'whip' ? easeWhip(rawT) : easeOutCubic(rawT);
  const ePos =
    style === 'whip'
      ? easeWhip(rawT)
      : style === 'dolly'
        ? 0.35 * rawT + 0.65 * easeRef(rawT)
        : style === 'pan'
          ? easeOutCubic(rawT)
          : 0.25 * rawT + 0.75 * easeRef(rawT);

  const target0 = resolveSubjectCenter(k0.subject, people);
  const target1 = resolveSubjectCenter(k1?.subject ?? k0.subject, people);
  const target = target0.clone().lerp(target1, eAim);

  const localSec = Math.max(0, rt - Math.max(shotStartSec, k0.time));
  let az = angLerpDeg(k0.az, k1?.az ?? k0.az, ePos);
  const el = angLerpDeg(k0.el, k1?.el ?? k0.el, ePos);
  const baseFov = THREE.MathUtils.lerp(k0.fov, k1?.fov ?? k0.fov, ePos);
  const fov = typeof shotOverride?.fov === 'number' ? shotOverride.fov : baseFov;
  const dist0 = SIZE_DISTANCES[k0.size] ?? 4.8;
  const dist1 = SIZE_DISTANCES[k1?.size ?? k0.size] ?? dist0;
  let dist = logLerp(dist0, dist1, ePos);

  // Subtle style shaping when user chooses Arc / Dolly / Pan / Whip on a shot
  if (style === 'arc' && shotOverride) {
    az += Math.sin(localSec * 0.35) * 4.5;
  } else if (style === 'dolly' && shotOverride) {
    dist *= 1 - Math.min(0.14, localSec * 0.025);
  } else if (style === 'pan' && shotOverride) {
    target.x += Math.sin(localSec * 0.4) * 0.25;
  }

  // Continuous smooth dolly span across the ENTIRE key / shot duration (never freezes at 3.2s)
  const keySpan =
    k1 && k1.time > k0.time
      ? Math.max(1.2, k1.time - k0.time)
      : shotEndSec !== undefined && shotEndSec > k0.time
        ? Math.max(1.5, shotEndSec - k0.time)
        : 6.0;
  const spanT = clamp01((rt - k0.time) / keySpan);
  const dollyCurve = 0.45 * spanT + 0.55 * easeRef(spanT);

  if (k0.push && k0.push > 1) {
    dist = logLerp(dist, dist / k0.push, dollyCurve);
  } else if (!shotOverride && k0.move !== 'static') {
    // Gentle baseline dolly push so camera never feels dead/frozen
    dist = logLerp(dist, dist / 1.06, dollyCurve);
  }

  if (typeof k0.arc === 'number' && Math.abs(k0.arc) > 0.01) {
    az += k0.arc * dollyCurve;
  }

  const settle = settleCurve(localSec);
  const settleOffset = (1 - settle) * 0.04;

  const azRad = THREE.MathUtils.degToRad(az);
  const elRad = THREE.MathUtils.degToRad(el);
  const pos = new THREE.Vector3(
    target.x + Math.sin(azRad) * Math.cos(elRad) * (dist + settleOffset) + breathX,
    Math.max(0.45, target.y + Math.sin(elRad) * (dist + settleOffset) + breathY),
    target.z + Math.cos(azRad) * Math.cos(elRad) * (dist + settleOffset),
  );

  const solvedDof =
    typeof shotOverride?.dof === 'number'
      ? Math.round(shotOverride.dof)
      : Math.round(THREE.MathUtils.lerp(k0.dof, k1?.dof ?? k0.dof, ePos));

  return {
    position: pos,
    target,
    fov,
    dof: solvedDof,
    size: ePos > 0.5 && k1 ? k1.size : k0.size,
    takeName: take.name,
  };
}

export function solveSmoothedStageCamera(params: {
  takes: ParsedTake[];
  frame: number;
  fps: number;
  shotName: string;
  shotStartFrame: number;
  shotEndFrame: number;
  getPeopleAtFrame: (f: number) => ParsedPerson[];
  radiusFrames?: number;
  shotOverride?: ShotCameraOverride;
}): SolvedCamera {
  const {
    takes,
    frame,
    fps,
    shotName,
    shotStartFrame,
    shotEndFrame,
    getPeopleAtFrame,
    shotOverride,
  } = params;

  const radiusFrames =
    typeof shotOverride?.smoothness === 'number'
      ? Math.max(0, Math.min(8, Math.round(shotOverride.smoothness * 8)))
      : (params.radiusFrames ?? 5);

  const safeFps = Math.max(1, fps);
  const shotStartSec = shotStartFrame / safeFps;
  const shotEndSec = Math.max(shotStartFrame + 1, shotEndFrame) / safeFps;
  const maxF = Math.max(shotStartFrame, shotEndFrame);

  const accPos = new THREE.Vector3();
  const accTarget = new THREE.Vector3();
  let accFov = 0;
  let accDof = 0;
  let wSum = 0;
  let centerSample: SolvedCamera | null = null;

  for (let k = -radiusFrames; k <= radiusFrames; k++) {
    const sf = Math.max(shotStartFrame, Math.min(maxF, frame + k));
    const w = radiusFrames + 1 - Math.abs(k);
    const sample = solveRawCameraAtTime(
      takes,
      getPeopleAtFrame(sf),
      sf / safeFps,
      shotName,
      shotStartSec,
      shotOverride,
      shotEndSec,
    );
    if (k === 0) centerSample = sample;
    accPos.addScaledVector(sample.position, w);
    accTarget.addScaledVector(sample.target, w);
    accFov += sample.fov * w;
    accDof += sample.dof * w;
    wSum += w;
  }

  return {
    position: accPos.divideScalar(wSum),
    target: accTarget.divideScalar(wSum),
    fov: accFov / wSum,
    dof: Math.round(accDof / wSum),
    size: centerSample?.size ?? 'FS',
    takeName: centerSample?.takeName ?? shotName,
  };
}

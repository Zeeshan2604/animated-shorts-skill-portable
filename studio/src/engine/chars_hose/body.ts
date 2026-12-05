// HOSE characters: scaled build per person + forward kinematics shared by the renderer (figure.ts) and the camera (hosePts).
// Everything here is in H units (fraction of the person's height); the renderer scales the whole figure by look.height metres.
import {BUILDS, FACES, type Build, type FaceLayout} from './design';
import type {HoseLook} from './cast';

export type V2 = [number, number];
export type V3 = [number, number, number];
export type HView = 'front' | 'side' | 'back';
export type Arm = [number, number, number];          // shoulder, elbow, wrist. front/back: + = outward/up (mirrored per side); side: + = forward
export type Leg = [number, number, number, number];  // hip, knee, ankle, lift (front-view foreshortening 0..1)

/** a person's build: the template numbers with the person's head / width / limb factors applied */
export type SB = Build & {
  Hm: number; ua: number; fa: number; hipH: number; neckY: number; chinY: number; headTop: number;
  face: FaceLayout; look: HoseLook; hairTop: number;
};
const cache = new WeakMap<HoseLook, SB>();
export function sb(L: HoseLook): SB {
  const hit = cache.get(L); if (hit) return hit;
  const B = BUILDS[L.build], k = L.headK, w = L.widthK, l = L.limbK;
  const thigh = B.thigh * l, shin = B.shin * l, arm = B.arm * l, headH = B.headH * k, headW = B.headW * k;
  const hipH = thigh + shin + B.ankle, neckY = B.torsoH, chinY = neckY + B.chinLift, headTop = chinY + headH;
  const hairTop = headTop + (L.hair.style === 'bun' ? 0.15 : L.hair.style === 'tuft' || L.hair.style === 'curly' ? 0.035 : L.hair.style === 'pony' ? 0.02 : 0.01) * k;
  const s: SB = {
    ...B, thigh, shin, arm, headH, headW, hipX: B.hipX * w, shoulderX: B.shoulderX * w,
    torsoW: [B.torsoW[0] * w, B.torsoW[1] * w, B.torsoW[2] * w], hand: B.hand * (0.6 + 0.4 * k),
    Hm: L.height, ua: arm * 0.5, fa: arm * 0.5, hipH, neckY, chinY, headTop, hairTop, face: FACES[L.build], look: L,
  };
  cache.set(L, s); return s;
}

export const rot = (x: number, y: number, a: number): V2 => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
export const add = (a: V2, b: V2): V2 => [a[0] + b[0], a[1] + b[1]];
/** hip height above the sole for one leg pose */
export const drop = (B: SB, l: Leg) => B.thigh * (1 - l[3]) * Math.cos(l[0]) + B.shin * Math.cos(l[0] + l[1]) + B.ankle;

export type PoseCore = {
  x: number; y: number; lean: number; tilt: number; tsy: number; sh: number; hd: number; hy: number;
  aL: Arm; aR: Arm; lL: Leg; lR: Leg; stL: number; stR: number;
};
export type ArmJ = {s: number; sh: V2; el: V2; wr: V2; tip: V2; ang: number};
export type LegJ = {s: number; hip: V2; knee: V2; ank: V2; foot: number};
export type Joints = {
  hipY: number; to: V2; tr: number; ha: number; neck: V2; chin: V2; head: V2;
  armL: ArmJ; armR: ArmJ; legL: LegJ; legR: LegJ; side: boolean;
};
/** forward kinematics in the figure's 2D card frame (x = screen right before the dir flip, y = up from the floor) */
export function fk(B: SB, p: PoseCore, view: HView, climbY = 0): Joints {
  const side = view === 'side', sg = side ? 1 : -1;
  const hipY = Math.max(drop(B, p.lL), drop(B, p.lR)) + p.y + climbY, tr = -p.lean + p.tilt;
  const to: V2 = [p.x, hipY];
  const shx = side ? [-0.012, 0.012] : [-B.shoulderX, B.shoulderX], hpx = side ? [-0.01, 0.01] : [-B.hipX, B.hipX];
  const arm = (a: Arm, s: number, x: number, st: number): ArmJ => {
    const sh = add(to, rot(x, B.shoulderY * p.tsy + p.sh, tr)); let ang = tr + s * a[0];
    const el = add(sh, rot(0, -B.ua * st, ang)); ang += s * a[1];
    const wr = add(el, rot(0, -B.fa * st, ang)); ang += s * a[2];
    return {s, sh, el, wr, tip: add(wr, rot(0, -B.hand * 0.75, ang)), ang};
  };
  const leg = (l: Leg, s: number, x: number): LegJ => {
    const hip: V2 = [x, hipY], knee = add(hip, rot(0, -B.thigh * (1 - l[3]), s * l[0]));
    return {s, hip, knee, ank: add(knee, rot(0, -B.shin, s * (l[0] + l[1]))), foot: s * l[2]};
  };
  const neck = add(to, rot(0, B.neckY * p.tsy + p.sh * 0.6 + p.hy, tr)), ha = tr + p.hd;
  const chin = add(neck, rot(0, B.chinLift, ha)), head = add(chin, rot(0, B.headH / 2, ha));
  return {hipY, to, tr, ha, neck, chin, head, side,
    armL: arm(p.aL, sg, shx[0], p.stL), armR: arm(p.aR, 1, shx[1], p.stR),
    legL: leg(p.lL, sg, hpx[0]), legR: leg(p.lR, 1, hpx[1])};
}

/** same facing rule as the stick rig: across the camera = side view facing the motion, toward = front, away = back */
export function hoseViewOf(c: {p: V3; view?: HView | 'auto'; dir?: 1 | -1}, cam: {x: number; z: number}, vel?: {x: number; z: number} | null) {
  const yaw = Math.atan2(cam.x - c.p[0], cam.z - c.p[2]);
  let view: HView = c.view && c.view !== 'auto' ? c.view : 'front', dir: 1 | -1 = c.dir ?? 1;
  const sp = vel ? Math.hypot(vel.x, vel.z) : 0;
  if (vel && sp > 0.0015) {
    const vx = (vel.x * Math.cos(yaw) - vel.z * Math.sin(yaw)) / sp, vz = (vel.x * Math.sin(yaw) + vel.z * Math.cos(yaw)) / sp;
    if (!c.view || c.view === 'auto') view = Math.abs(vx) > 0.6 ? 'side' : vz >= 0 ? 'front' : 'back';
    if (c.dir === undefined) dir = vx >= 0 ? 1 : -1;
  }
  if (view !== 'side' && c.dir === undefined) dir = 1;
  return {yaw, view, dir};
}

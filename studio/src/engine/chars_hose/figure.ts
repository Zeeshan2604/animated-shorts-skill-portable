// HOSE characters: the renderer. One HoseFigure = one THREE.Group that is updated in place every frame (video) or built once per
// frame (app preview). Limbs are solid ink "noodles": a ribbon along a quadratic curve that passes THROUGH the elbow / knee, so
// every bend is a smooth curve; straight limbs get a slight outward bow. Everything else is a painted card (paint.ts).
// All meshes live on layer 3 (NOINK) like the stick rig, so the world's ink pass never outlines them twice.
import * as THREE from 'three';
import {PAL} from './design';
import {sb, fk, hoseViewOf, type SB, type HView, type V2, type Joints} from './body';
import {computeHosePose, type HosePose} from './acts';
import {HOSE_EXPR, PEAK_MOUTH, type ExtraK, type EyeK, type MouthK} from './expr';
import {hoseLook, isHose, type HoseWho} from './cast';
import {headTex, eyesTex, lidsTex, browsTex, noseTex, mouthTex, glassesTex, extraTex, torsoTex, neckTex, handTex, shoeTex, shoppingBagTex, eyeSpecs, PUPIL_KINDS, type HTex} from './paint';
import type {HosePersonP} from './types';
import {basketTex, brassLanternTex, pocketWatchTex, steamCloudTex, CART_K, type PartTex} from '../chars/charparts';

const NOINK = 3;
const unit = new THREE.PlaneGeometry(1, 1); unit.userData.sharedAsset = true;
const disc = new THREE.CircleGeometry(1, 24); disc.userData.sharedAsset = true;
const blobMat = new THREE.MeshBasicMaterial({color: '#282230', transparent: true, opacity: 0.11, depthWrite: false}); blobMat.userData.sharedAsset = true;

// ---------- materials + global tint (same rules as the stick rig: faces take only FACE_LIT of the scene tint) ----------
const TINT = new THREE.Color('#ffffff'), WHITE = new THREE.Color('#ffffff'), FACE_LIT = 0.2, FAR = 0.74;
const mats = new Map<string, THREE.MeshBasicMaterial>();
const isFaceKey = (k: string) => /^(head|eyes|lids|brows|nose|mouth|glasses|extra)/.test(k);
function tintOf(m: THREE.MeshBasicMaterial, k: string) {
  const far = k.endsWith('#far'), base = (m.userData.base as THREE.Color | undefined) ?? WHITE;
  if (isFaceKey(k)) m.color.copy(base).multiply(WHITE.clone().lerp(TINT, FACE_LIT)).multiplyScalar(far ? 0.93 : 1);
  else m.color.copy(base).multiply(TINT).multiplyScalar(far ? FAR : 1);
}
/** called by the stick rig's setCharTint so both families share the scene light */
export function setHoseTint(c: THREE.Color) { TINT.copy(c); mats.forEach((m, k) => tintOf(m, k)); }
function texMat(t: HTex | PartTex, far = false) {
  const k = t.key + (far ? '#far' : ''); let m = mats.get(k);
  if (!m) { m = new THREE.MeshBasicMaterial({map: t.tex, alphaTest: 0.5, side: THREE.DoubleSide, toneMapped: !isFaceKey(k)}); m.userData.sharedAsset = true; tintOf(m, k); mats.set(k, m); }
  return m;
}
function colMat(col: string, key: string) {
  const k = `col|${key}|${col}`; let m = mats.get(k);
  if (!m) { m = new THREE.MeshBasicMaterial({color: col, side: THREE.DoubleSide}); m.userData.sharedAsset = true; m.userData.base = new THREE.Color(col); tintOf(m, k); mats.set(k, m); }
  return m;
}

// ---------- building blocks ----------
/** a painted card mounted at its anchor; pivot carries position / rotation / mirror */
class Card {
  pivot = new THREE.Group(); mesh = new THREE.Mesh(unit);
  constructor(parent: THREE.Object3D) { this.mesh.layers.set(NOINK); this.mesh.userData.sharedAsset = true; this.mesh.frustumCulled = false; this.pivot.add(this.mesh); parent.add(this.pivot); }
  set(t: HTex | PartTex | null, x: number, y: number, z: number, rot = 0, sx = 1, sy = 1, far = false) {
    if (!t) { this.pivot.visible = false; return; }
    this.pivot.visible = true; this.mesh.material = texMat(t, far);
    this.mesh.position.set(t.w / 2 - t.ax, t.ay - t.h / 2, 0); this.mesh.scale.set(t.w, t.h, 1);
    this.pivot.position.set(x, y, z); this.pivot.rotation.set(0, 0, rot); this.pivot.scale.set(sx, sy, 1);
  }
  hide() { this.pivot.visible = false; }
}
/** solid ink limb: ribbon along a quadratic curve through the middle joint + round caps (+ optional knee ball) */
class Noodle {
  static N = 18;
  mesh: THREE.Mesh; capA: THREE.Mesh; capB: THREE.Mesh; knee: THREE.Mesh | null; geo: THREE.BufferGeometry; pos: Float32Array;
  constructor(parent: THREE.Object3D, mat: THREE.Material, kneeBall: boolean) {
    const N = Noodle.N; this.pos = new Float32Array((N + 1) * 2 * 3); this.geo = new THREE.BufferGeometry();
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    const idx: number[] = []; for (let i = 0; i < N; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    this.geo.setIndex(idx);
    const mk = (g: THREE.BufferGeometry) => { const m = new THREE.Mesh(g, mat); m.layers.set(NOINK); m.frustumCulled = false; parent.add(m); return m; };
    this.mesh = mk(this.geo); this.capA = mk(disc); this.capB = mk(disc); this.knee = kneeBall ? mk(disc) : null;
    for (const m of [this.capA, this.capB, this.knee]) if (m) m.userData.sharedAsset = true;
  }
  /** p0 -> p1 (joint) -> p2; w = stroke width; bow = extra bulge (fraction of length) whose sign picks the screen side it bulges
   *  toward (+ = +x, - = -x; a horizontal limb bulges up); kr = knee ball radius; taper = end width factor */
  set(p0: V2, p1: V2, p2: V2, w: number, bow: number, z: number, kr = 0, taper = 1) {
    const N = Noodle.N, dx = p2[0] - p0[0], dy = p2[1] - p0[1], len = Math.hypot(dx, dy) || 1e-4;
    let cx = 2 * p1[0] - (p0[0] + p2[0]) / 2, cy = 2 * p1[1] - (p0[1] + p2[1]) / 2;
    let nx = -dy / len, ny = dx / len; if (nx * Math.sign(bow) < -1e-3 || (Math.abs(nx) <= 1e-3 && ny < 0)) { nx = -nx; ny = -ny; }
    cx += nx * Math.abs(bow) * len; cy += ny * Math.abs(bow) * len;
    for (let i = 0; i <= N; i++) {
      const t = i / N, u = 1 - t;
      const x = u * u * p0[0] + 2 * u * t * cx + t * t * p2[0], y = u * u * p0[1] + 2 * u * t * cy + t * t * p2[1];
      let tx = 2 * u * (cx - p0[0]) + 2 * t * (p2[0] - cx), ty = 2 * u * (cy - p0[1]) + 2 * t * (p2[1] - cy); const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
      const hw = (w / 2) * (1 + (taper - 1) * t), o = i * 6;
      this.pos[o] = x - ty * hw; this.pos[o + 1] = y + tx * hw; this.pos[o + 2] = z;
      this.pos[o + 3] = x + ty * hw; this.pos[o + 4] = y - tx * hw; this.pos[o + 5] = z;
    }
    (this.geo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    this.capA.position.set(p0[0], p0[1], z); this.capA.scale.set(w / 2, w / 2, 1);
    this.capB.position.set(p2[0], p2[1], z); this.capB.scale.set((w / 2) * taper, (w / 2) * taper, 1);
    if (this.knee) { this.knee.visible = kr > 0; this.knee.position.set(p1[0], p1[1], z + 0.0004); this.knee.scale.set(kr, kr, 1); }
  }
  dispose() { this.geo.dispose(); }
}

// ---------- layering (H units toward the camera) ----------
const ZL: Record<HView, {lL: number; lR: number; torso: number; aL: number; aR: number; head: number}> = {
  front: {lL: 0, lR: 0.0004, torso: 0.009, aL: 0.015, aR: 0.019, head: 0.026},
  side: {lL: -0.007, lR: 0.003, torso: 0.009, aL: -0.004, aR: 0.019, head: 0.026},
  back: {lL: 0, lR: 0.0004, torso: 0.009, aL: 0.015, aR: 0.019, head: 0.026},
};
const CLOSED_M = new Set<MouthK>(['flat', 'nervous', 'smile', 'smirk', 'frown', 'wavy']);

export class HoseFigure {
  group = new THREE.Group();
  private body = new THREE.Group();
  private blob = new THREE.Mesh(disc, blobMat);
  private headG = new THREE.Group();
  private faceG = new THREE.Group();
  private legL: Noodle; private legR: Noodle; private armL: Noodle; private armR: Noodle;
  private shoeL: Card; private shoeR: Card; private handL: Card; private handR: Card; private torso: Card; private neck: Card;
  private head: Card; private eyes: Card; private lids: Card; private brows: Card; private nose: Card; private mouth: Card; private glasses: Card;
  private pupils: THREE.Mesh[] = [];
  private extras: Card[] = [];
  private props: {basket: Card; bag: Card; lantern: Card; watch: Card; steam: Card[]};
  private rightPalmMarker = new THREE.Object3D();
  private who = '';
  constructor() {
    const inkM = colMat(PAL.ink, 'ink');
    this.blob.rotation.x = -Math.PI / 2; this.blob.position.y = 0.006; this.blob.userData.sharedAsset = true;
    this.group.add(this.blob, this.body);
    this.legL = new Noodle(this.body, inkM, true); this.legR = new Noodle(this.body, inkM, true);
    this.shoeL = new Card(this.body); this.shoeR = new Card(this.body);
    this.torso = new Card(this.body);
    this.armL = new Noodle(this.body, inkM, false); this.armR = new Noodle(this.body, inkM, false);
    this.handL = new Card(this.body); this.handR = new Card(this.body);
    this.body.add(this.rightPalmMarker);
    this.body.add(this.headG); this.headG.add(this.faceG);
    this.head = new Card(this.headG); this.neck = new Card(this.body);
    this.eyes = new Card(this.faceG);
    for (let i = 0; i < 2; i++) { const m = new THREE.Mesh(disc, inkM); m.layers.set(NOINK); m.userData.sharedAsset = true; m.frustumCulled = false; this.faceG.add(m); this.pupils.push(m); }
    this.lids = new Card(this.faceG); this.brows = new Card(this.faceG); this.nose = new Card(this.faceG); this.mouth = new Card(this.faceG); this.glasses = new Card(this.faceG);
    for (let i = 0; i < 4; i++) this.extras.push(new Card(this.faceG));
    this.props = {basket: new Card(this.body), bag: new Card(this.body), lantern: new Card(this.body), watch: new Card(this.body), steam: [0, 1, 2, 3].map(() => new Card(this.headG))};
    this.group.userData.hose = true;
  }

  update(c: HosePersonP, f: number, cam: THREE.Vector3, vel?: THREE.Vector3 | null) {
    if (!isHose(c.who)) { this.group.visible = false; return; }
    this.group.visible = true; this.who = c.who;
    const L = hoseLook(c.who), B = sb(L), {yaw, view, dir} = hoseViewOf(c, cam, vel);
    const p = computeHosePose(c, f, view, dir, cam, CART_K);
    if (p.shake > 0) { p.x += 0.004 * p.shake * Math.sin(f * 2.7); p.hd += 0.01 * p.shake * Math.sin(f * 3.3 + 1); }
    const J = fk(B, p, view, c.climbY ?? 0), Z = ZL[view], back = view === 'back';
    this.group.position.set(c.p[0], c.p[1], c.p[2]); this.group.rotation.set(0, yaw, 0);
    this.blob.visible = !c.inCar; this.blob.scale.set(0.2 * B.Hm, 0.11 * B.Hm, 1);
    this.body.scale.set(dir * B.Hm / Math.sqrt(p.sq), B.Hm * p.sq, B.Hm);
    this.limbs(B, p, J, view, Z);
    // torso + neckwear
    this.torso.set(torsoTex(B, view), J.to[0], J.to[1], Z.torso, J.tr, 1, p.tsy);
    // head + face
    this.headG.position.set(J.head[0], J.head[1], Z.head); this.headG.rotation.set(0, 0, J.ha);
    const ex = HOSE_EXPR[p.expr], flush = Math.max(c.flush ?? 0, ex.flush ?? 0);
    this.head.set(headTex(B, view, flush, c.flushCol), 0, 0, 0);
    this.neck.set(neckTex(B, view), J.neck[0], J.neck[1], Z.head + 0.0005, J.tr);
    this.face(B, L.skin, p, c, view, f, ex.e, ex.b, ex.m, flush);
    this.extrasAndProps(B, p, c, J, view, f, ex.x ?? [], back);
  }

  private limbs(B: SB, p: HosePose, J: Joints, view: HView, Z: (typeof ZL)['front']) {
    const side = view === 'side', back = view === 'back';
    // legs: knee ball, slight outward bow when straight, shoes at the ankles
    for (const [n, lj, z, far] of [[this.legL, J.legL, Z.lL, side], [this.legR, J.legR, Z.lR, false]] as const) {
      n.set(lj.hip, lj.knee, lj.ank, B.legW, side ? 0 : 0.015 * lj.s, z, B.kneeR, 0.92);
      const sh = lj === J.legL ? this.shoeL : this.shoeR;
      sh.set(shoeTex(B, side), lj.ank[0], lj.ank[1], z + 0.0006, side ? lj.foot : 0, side ? 1 : lj.s, 1, far);
    }
    // arms: raised hands come in front of the face (shock, facepalm, scratch)
    const neckY = J.neck[1];
    for (const [n, aj, st, hk, isL] of [[this.armL, J.armL, p.stL, p.hL, true], [this.armR, J.armR, p.stR, p.hR, false]] as const) {
      const raised = !back && aj.wr[1] > neckY - 0.02;
      const z = raised ? Z.head + (isL ? 0.012 : 0.014) : isL ? Z.aL : Z.aR, far = side && isL;
      const bowK = B.bow * (1 - Math.min(1, Math.abs(st - 1) * 3)) * (side ? 0.4 : aj.s);
      n.set(aj.sh, aj.el, aj.wr, B.armW, bowK, z, 0, 0.95);
      (isL ? this.handL : this.handR).set(handTex(B, hk), aj.wr[0], aj.wr[1], z + 0.0006, aj.ang, side ? 1 : aj.s, 1, far);
    }
  }

  private face(B: SB, skin: string, p: HosePose, c: HosePersonP, view: HView, f: number, eK: EyeK, bK: (typeof HOSE_EXPR)['neutral']['b'], mK: MouthK, flush: number) {
    const back = view === 'back', side = view === 'side';
    this.faceG.visible = !back;
    if (back) return;
    const turn = side ? 1.15 : p.turn, comp = 1 - 0.22 * Math.min(1, Math.abs(turn));
    this.faceG.position.set(0.28 * turn * B.headW, p.lookY / 1.34, 0.0006); this.faceG.scale.set(comp, 1, 1);
    const L = B.look, mis = L.eyeMismatch;
    const closedKinds: EyeK[] = ['happy', 'cry', 'blink', 'heart'];
    const eye: EyeK = p.blink && !closedKinds.includes(eK) ? (eK === 'wink' ? 'wink' : 'blink') : eK;
    const lidSkin = flush > 0 ? '#' + new THREE.Color(skin).lerp(new THREE.Color(c.flushCol ?? PAL.flush), (Math.round(Math.min(1, flush) * 4) / 4) * 0.85).getHexString() : skin;
    this.eyes.set(eyesTex(B, eye, mis), 0, 0, 0);
    const sp = eyeSpecs(B, eye, mis), pr = B.face.pupil * B.headW * (eye === 'wide' ? 0.62 : 1);
    this.pupils.forEach((m, i) => {
      const e = sp[i], vis = PUPIL_KINDS.has(eye) && !(eye === 'wink' && i === 1);
      m.visible = vis; if (!vis) return;
      const lx = Math.max(-1, Math.min(1, p.look)) * Math.max(0, e.rx - pr * 1.2), ly = eye === 'half' || eye === 'tired' ? e.ry * 0.25 : 0;
      m.position.set(e.x + lx, -(e.y + ly), 0.0003); m.scale.set(pr, pr, 1);
    });
    this.lids.set(lidsTex(B, eye, mis, lidSkin), 0, 0, 0.0006);
    this.brows.set(browsTex(B, bK), 0, p.brow / 1.34, 0.0009);
    this.nose.set(noseTex(B), p.look * 0.01, 0, 0.0014);
    let mouthKey: MouthK | `v${'M' | 'A' | 'E' | 'O'}` = mK;
    if (c.talk && !PEAK_MOUTH.has(mK)) mouthKey = p.vis === 'M' && CLOSED_M.has(mK) ? mK : `v${p.vis}`;
    this.mouth.set(mouthTex(B, mouthKey), p.look * 0.008, 0, 0.0011);
    this.glasses.set(glassesTex(B), 0, 0, 0.0012);
    void f;
  }

  private extrasAndProps(B: SB, p: HosePose, c: HosePersonP, J: Joints, view: HView, f: number, xs: ExtraK[], back: boolean) {
    const list: ExtraK[] = back ? [] : [...xs];
    if (!back && p.sweat > 0.5 && !list.includes('sweat')) list.push('sweat');
    this.extras.forEach((card, i) => {
      const k = list[i]; if (!k) { card.hide(); return; }
      const v = Math.floor(f / (k === 'shockLines' ? 3 : 6)) % 2;
      card.set(extraTex(B, k, v), 0, 0, 0.003 + i * 0.0002);
    });
    const inv = 1 / B.Hm, side = view === 'side';
    const wrR = J.armR.wr, wrL = J.armL.wr, tipR = J.armR.tip;
    // Track exact world-space center of the right palm/fist so hero props (e.g. ATM power plug) lock cleanly inside the hand
    this.rightPalmMarker.position.set(
      wrR[0] + (tipR[0] - wrR[0]) * 0.62,
      wrR[1] + (tipR[1] - wrR[1]) * 0.62,
      ZL[view].aR + 0.001,
    );
    this.rightPalmMarker.userData.hoseRightPalmWho = c.who;
    this.props.basket.set(c.basket ? basketTex() : null, wrR[0], wrR[1], ZL[view].aR - 0.0008, p.swing, inv, inv);
    const bagColor = typeof c.bag === 'string' ? c.bag : c.bag ? '#d94f5c' : null;
    const bagSwing = p.swing + 0.14 * Math.sin(f * 0.18 + (c.p[0] * 1.3));
    this.props.bag.set(
      bagColor ? shoppingBagTex(B, bagColor) : null,
      tipR[0],
      tipR[1] + 0.015,
      ZL[view].aR - 0.0012,
      bagSwing,
      1,
      1,
    );
    this.props.lantern.set(c.lantern ? brassLanternTex() : null, wrR[0] + 0.007, wrR[1] - 0.004, ZL[view].aR + 0.003, p.swing, inv, inv);
    this.props.watch.set(c.watch ? pocketWatchTex() : null, wrL[0], wrL[1] - 0.004, ZL[view].aL + 0.003, p.swing * 0.5, inv, inv, side);
    const rx = B.headW / 2;
    this.props.steam.forEach((card, i) => {
      if (!c.steam || back) { card.hide(); return; }
      const sx = i < 2 ? -1 : 1, j = i % 2, u = ((f / 30) * 1.9 + j * 0.5 + (sx > 0 ? 0.22 : 0)) % 1, sc = (0.55 + u * 0.65) * (1 - u * 0.25);
      card.set(steamCloudTex(), sx * (rx * 1.05 + u * 0.11), B.headH * 0.3 + u * 0.17, 0.004 + j * 0.0003, 0, sx * sc * inv, sc * inv);
    });
  }

  dispose() { for (const n of [this.legL, this.legR, this.armL, this.armR]) n.dispose(); this.group.removeFromParent(); }
  get id() { return this.who; }
}

/** app preview: a fresh group for one frame (the caller disposes it; shared textures / materials are marked sharedAsset) */
export function buildHoseCharacter(input: HosePersonP, f: number, cam: THREE.Vector3, vel?: THREE.Vector3 | null): THREE.Group {
  const fig = new HoseFigure(); fig.update(input, f, cam, vel); return fig.group;
}

/** camera / gate key points (same shape as camera.ts CharPts) from the same pose + forward kinematics as the renderer */
export function hosePts(c: HosePersonP, f: number, cam: THREE.Vector3, vel?: THREE.Vector3 | null) {
  const L = hoseLook(c.who as HoseWho), B = sb(L), {yaw, view, dir} = hoseViewOf(c, cam, vel);
  const p = computeHosePose(c, f, view, dir, cam, CART_K), J = fk(B, p, view, c.climbY ?? 0);
  const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw)), sx = dir * B.Hm / Math.sqrt(p.sq), sy = B.Hm * p.sq;
  const W = (q: V2) => new THREE.Vector3(c.p[0], c.p[1], c.p[2]).addScaledVector(right, q[0] * sx).add(new THREE.Vector3(0, q[1] * sy, 0));
  const hp = (x: number, y: number): V2 => [J.head[0] + x * Math.cos(J.ha) - y * Math.sin(J.ha), J.head[1] + x * Math.sin(J.ha) + y * Math.cos(J.ha)];
  const turn = view === 'side' ? 1.15 : p.turn, wHalf = B.headW / 2 * 1.08, F = B.face, hh = B.headH;
  const faceY = (u: number) => hh / 2 - u * hh;
  return {
    head: W(J.head), top: W(hp(0, B.hairTop - B.chinY - hh / 2)), chin: W(hp(0, -hh / 2 - 0.01)), cheekL: W(hp(-wHalf, 0)), cheekR: W(hp(wHalf, 0)),
    eyes: W(hp(0.28 * turn * B.headW, faceY(F.eyeL.y))), mouth: W(hp(0.28 * turn * B.headW, faceY(F.mouth.y))),
    shoulders: W([J.to[0], J.to[1] + B.shoulderY]), hips: W(J.to), feet: new THREE.Vector3(c.p[0], 0, c.p[2]),
    footL: W([-B.footL * 0.6, 0]), footR: W([B.footL * 0.6, 0]), handL: W(J.armL.tip), handR: W(J.armR.tip),
    basket: c.basket ? W([J.armR.wr[0], J.armR.wr[1] - 0.34 / B.Hm]) : undefined, rx: wHalf * B.Hm,
  };
}

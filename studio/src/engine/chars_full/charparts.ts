// Cut-out character parts (Ricks-Clips / flat-cartoon look): every body part is painted ONCE into its own Canvas2D
// texture (cached by key) and mounted on an alpha-tested plane by rig.tsx. Units are metres; canvas drawings use a
// y-DOWN frame whose origin is the part's pivot (anchor).
import * as THREE from 'three';
export const INK = '#242022';   // Crisp even dark charcoal-brown border matching modern Rick's Clips

// ---------- skeleton (metres, adult, before Look.scale) ----------
export const SK = {
  T: 0.315, S: 0.365, FH: 0.038,        // Long slender stick legs (T+S = 0.68m)
  HX: 0.066,                            // hip half spacing (slim bean torso)
  NECK: 0.51, HC: 0.215,                // neck pivot above hips, head centre above neck
  SX: 0.125, SY: 0.44,                  // high shoulder socket near neck/collar
  UA: 0.255, FA: 0.255,                 // long graceful arms reaching cleanly to lower hip/hem
  RX: 0.258, RY: 0.256,                 // expressive near-white egg/bean head radii
  TOP: 0.50, BOT: 0.03,                 // compact high bean torso above long legs
  VN: 0.45,                             // rcBody neckline above hips
};
/** per-video skeleton override (call once at module load from the video's stage.ts; other videos keep the defaults above) */
export function setSkeleton(o: Partial<typeof SK>) { Object.assign(SK, o); }
/** FACES: leg length delta reference */
export const LEG_DROP = 0.0;
/** ENGINE v1.1: props sized to cast */
export const CART_K = 0.78;
/** FACES: every head is an unlit near-white ball (RC #fcf7f4, luma 0.97-1.0); Look.skin is kept for big bare arms only */
export const FACE = '#fdf9f6';
const OUT = 0.0135;                     // main outline width (m) ~2.6% of head width
const INK_DX = 0.0034, INK_DY = 0.0046;   // legacy constant kept for compatibility
const LIMB = '#262224';                 // crisp solid dark stick limbs + compact nub hands
const LIMB_INK = 0.0095;                // clean uniform limb/hand/foot outline

export type Who = 'goldman' | 'woman' | 'man' | 'grandma' | 'youngman' | 'youngwoman' | 'shopper' | 'shopper2' | 'kid' | 'magee' | 'preacher' | 'rancher' | 'cop'
  | 'gus' | 'marcel' | 'gaston' | 'soldier'
  | 'imogene' | 'hostess' | 'bride' | 'groom' | 'husband' | 'minister' | 'guest_f' | 'guest_m' | 'newsboy' | 'couple_f' | 'couple_m' | 'tech' | 'keeper';
export type View = 'front' | 'side' | 'back';
type HairStyle = 'part' | 'bob' | 'bun' | 'slick' | 'kid' | 'wave';
type HatKind = 'fedora' | 'cloche' | 'cap' | 'boater' | 'shako' | 'toque' | 'tophat' | 'picture' | 'veil' | 'hardhat' | 'souwester';
type Outfit = 'suit' | 'vest' | 'overalls' | 'dress' | 'kid' | 'military' | 'chef' | 'gown' | 'bride' | 'sweater';
export type Look = {
  skin: string; hair: string; hairStyle: HairStyle; hat?: HatKind; hatCol?: string; hatBand?: string;
  outfit: Outfit; main: string; second: string; accent: string; pants?: string; apron?: boolean; dots?: string; lace?: boolean;
  glasses?: boolean; mustache?: boolean; bigArms?: boolean; scale?: number; headK?: number; wide?: number; shoe?: string;
  pin?: boolean;
  rcArms?: boolean; rcHead?: boolean; rcFace?: boolean; rcBody?: boolean; rcSack?: Partial<Sack>;
  rcShoulder?: boolean; rcLegs?: boolean; rcHair?: 'swoop' | 'quiff' | 'tousled'; rcNoEar?: boolean;
};
// Modern Rick's Clips cast: all characters use rcBody/rcHead/rcFace/rcArms/rcShoulder/rcLegs/rcNoEar + fitted hair
export const LOOKS: Record<Who, Look> = {
  goldman: {skin: '#f7e4d2', hair: '#2e221c', hairStyle: 'part', outfit: 'suit', main: '#384b6b', second: '#f4ead6', accent: '#d0532f', pants: '#273145', glasses: true, shoe: '#242022', scale: 0.96, wide: 0.92, rcArms: true, rcHead: true, rcFace: true, rcBody: true, rcShoulder: true, rcLegs: true, rcHair: 'swoop', rcNoEar: true},
  woman: {skin: '#f8e6d6', hair: '#5d2e1e', hairStyle: 'bob', outfit: 'dress', main: '#c94c38', second: '#f4ead6', accent: '#2f6f73', dots: '#f4ead6', shoe: '#242022', scale: 0.91, wide: 0.88, rcArms: true, rcHead: true, rcFace: true, rcBody: true, rcShoulder: true, rcLegs: true, rcHair: 'tousled', rcNoEar: true},
  man: {skin: '#f2d6bd', hair: '#2a1f1a', hairStyle: 'part', outfit: 'overalls', main: '#ece0c6', second: '#4f7fa0', accent: '#f2b234', mustache: true, wide: 0.98, scale: 0.98, shoe: '#242022', rcArms: true, rcHead: true, rcFace: true, rcBody: true, rcShoulder: true, rcLegs: true, rcHair: 'quiff', rcNoEar: true},
  grandma: {skin: '#f8e9dc', hair: '#d2cfd9', hairStyle: 'bun', outfit: 'dress', main: '#826099', second: '#f7f0e2', accent: '#f2b234', lace: true, glasses: true, scale: 0.92, wide: 0.90, shoe: '#242022', rcArms: true, rcHead: true, rcFace: true, rcBody: true, rcShoulder: true, rcLegs: true, rcNoEar: true},
  youngman: {skin: '#f0d2b6', hair: '#2f2018', hairStyle: 'slick', outfit: 'vest', main: '#d89e34', second: '#f4ead6', accent: '#2f6f73', pants: '#344462', shoe: '#242022', scale: 0.94, wide: 0.90, rcArms: true, rcHead: true, rcFace: true, rcBody: true, rcShoulder: true, rcLegs: true, rcHair: 'swoop', rcNoEar: true},
  youngwoman: {skin: '#fbeadb', hair: '#c98834', hairStyle: 'wave', outfit: 'dress', main: '#388d80', second: '#f4ead6', accent: '#2f6f73', dots: '#bfe3d8', scale: 0.92, wide: 0.88, shoe: '#242022', rcArms: true, rcHead: true, rcFace: true, rcBody: true, rcShoulder: true, rcLegs: true, rcHair: 'tousled', rcNoEar: true},
  shopper: {skin: '#f7e4d2', hair: '#4a2a1e', hairStyle: 'bob', outfit: 'dress', main: '#4f73a8', second: '#f4ead6', accent: '#2c3449', dots: '#e9dcc0', shoe: '#242022', scale: 0.92, wide: 0.89, rcArms: true, rcHead: true, rcFace: true, rcBody: true, rcShoulder: true, rcLegs: true, rcHair: 'swoop', rcNoEar: true},
  shopper2: {skin: '#e8c4a4', hair: '#221c1a', hairStyle: 'slick', outfit: 'suit', main: '#a8443a', second: '#f4ead6', accent: '#2f4f6a', pants: '#323642', mustache: true, shoe: '#242022', scale: 0.96, wide: 0.93, rcArms: true, rcHead: true, rcFace: true, rcBody: true, rcShoulder: true, rcLegs: true, rcHair: 'quiff', rcNoEar: true},
  kid: {skin: '#f2d6bd', hair: '#4a2e1e', hairStyle: 'kid', outfit: 'kid', main: '#e8d8b8', second: '#4a5264', accent: '#b2391f', shoe: '#242022', scale: 0.74, headK: 1.08, wide: 0.90, rcArms: true, rcHead: true, rcFace: true, rcBody: true, rcShoulder: true, rcLegs: true, rcHair: 'tousled', rcNoEar: true},
  magee: {skin: '#f4dcc6', hair: '#8d929e', hairStyle: 'part', outfit: 'suit', main: '#2b3e5e', second: '#f4ead6', accent: '#c83c28', pants: '#243048', glasses: true, mustache: true, shoe: '#242022', scale: 0.96, wide: 0.92, rcArms: true, rcHead: true, rcFace: true, rcBody: true, rcShoulder: true, rcLegs: true, rcHair: 'swoop', rcNoEar: true},
  preacher: {skin: '#f2d4b8', hair: '#2a2024', hairStyle: 'part', outfit: 'suit', main: '#2b2a33', second: '#f8f4ea', accent: '#f8f4ea', pants: '#24232a', shoe: '#242022', scale: 0.96, wide: 0.90, rcArms: true, rcHead: true, rcFace: true, rcBody: true, rcShoulder: true, rcLegs: true, rcHair: 'swoop', rcNoEar: true},
  rancher: {skin: '#e2b48e', hair: '#5c3f24', hairStyle: 'part', outfit: 'vest', main: '#8a5a32', second: '#e8d8b8', accent: '#b2391f', pants: '#4a5a7a', mustache: true, wide: 0.96, scale: 0.97, shoe: '#242022', rcArms: true, rcHead: true, rcFace: true, rcBody: true, rcShoulder: true, rcLegs: true, rcHair: 'quiff', rcNoEar: true},
  cop: {skin: '#f0d0b2', hair: '#2a2220', hairStyle: 'part', hat: 'cap', hatCol: '#1b2d4a', hatBand: '#e4ba4c', outfit: 'suit', main: '#1e3354', second: '#f4f0e4', accent: '#e4ba4c', pants: '#17253d', mustache: true, shoe: '#242022', scale: 0.97, wide: 0.93, rcArms: true, rcHead: true, rcFace: true, rcBody: true, rcShoulder: true, rcLegs: true, rcNoEar: true},
  gus: {skin: '#f0d2b6', hair: '#2a1f1a', hairStyle: 'part', outfit: 'vest', main: '#2f6f73', second: '#f4ead6', accent: '#3d4a66', pants: '#384a6b', shoe: '#242022', rcArms: true, rcHead: true, wide: 0.90, rcFace: true, rcBody: true, rcShoulder: true, rcLegs: true, rcHair: 'swoop', rcNoEar: true},
  marcel: {skin: '#f4dcc6', hair: '#4a3224', hairStyle: 'part', hat: 'shako', hatCol: '#242630', hatBand: '#c8432a', outfit: 'military', main: '#283e66', second: '#f4ead6', accent: '#c8432a', pants: '#e8dec8', shoe: '#242022', scale: 0.96, wide: 0.88, rcArms: true, rcHead: true, rcFace: true, rcBody: true, rcShoulder: true, rcLegs: true, rcNoEar: true},
  gaston: {skin: '#f6dfca', hair: '#2a1f1a', hairStyle: 'part', hat: 'toque', hatCol: '#fbf7ee', hatBand: '#e2dac8', outfit: 'chef', main: '#fbf6ea', second: '#c8432a', accent: '#e0b24a', pants: '#2c303a', apron: true, mustache: true, scale: 1.02, wide: 1.04, rcArms: true, rcHead: true, rcFace: true, rcBody: true, rcShoulder: true, rcLegs: true, rcNoEar: true},
  tech: {skin: '#f8f8fa', hair: '#2a2a32', hairStyle: 'part', hat: 'hardhat', hatCol: '#ffd21f', hatBand: '#d49a08', outfit: 'overalls', main: '#ffffff', second: '#f2f5f8', accent: '#f5c524', pants: '#e8edf2', shoe: '#242830', scale: 0.97, wide: 0.94, rcArms: true, rcHead: true, rcFace: true, rcBody: true, rcShoulder: true, rcLegs: true, rcNoEar: true},
  soldier: {skin: '#edd0b6', hair: '#3a2a22', hairStyle: 'part', hat: 'shako', hatCol: '#242630', hatBand: '#e0b24a', outfit: 'military', main: '#2c446e', second: '#f4ead6', accent: '#c8432a', pants: '#ded4bc', shoe: '#242022', scale: 0.97, wide: 0.94, rcArms: true, rcHead: true, rcFace: true, rcBody: true, rcShoulder: true, rcLegs: true, rcNoEar: true},
  // ---- 1910 Cincinnati "Kiss Ban" cast ----
  imogene: {skin: '#f8e6d6', hair: '#4a241c', hairStyle: 'bun', outfit: 'gown', main: '#2a3e5c', second: '#f4ead6', accent: '#a82220', lace: true, pin: true, shoe: '#242022', scale: 0.90, wide: 0.88, rcArms: true, rcHead: true, rcFace: true, rcBody: true, rcShoulder: true, rcLegs: true, rcNoEar: true},
  hostess: {skin: '#f7e4d2', hair: '#6a5660', hairStyle: 'bun', hat: 'picture', hatCol: '#581a28', hatBand: '#e8d4a8', outfit: 'gown', main: '#7e2234', second: '#f4ead6', accent: '#d8a642', lace: true, shoe: '#242022', scale: 0.94, wide: 0.98, rcArms: true, rcHead: true, rcFace: true, rcBody: true, rcShoulder: true, rcLegs: true, rcNoEar: true},
  bride: {skin: '#fbeadb', hair: '#8c4a28', hairStyle: 'wave', hat: 'veil', hatCol: '#f2ece0', hatBand: '#d4a64a', outfit: 'bride', main: '#f2ecde', second: '#e8dec6', accent: '#c8b896', lace: true, pin: true, shoe: '#e8dec6', scale: 0.89, wide: 0.88, rcArms: true, rcHead: true, rcFace: true, rcBody: true, rcShoulder: true, rcLegs: true, rcNoEar: true},
  groom: {skin: '#f0d2b6', hair: '#2c1f1a', hairStyle: 'slick', hat: 'tophat', hatCol: '#24222c', hatBand: '#8c2226', outfit: 'suit', main: '#262834', second: '#f4ead6', accent: '#2c3448', pants: '#222430', shoe: '#242022', scale: 0.93, wide: 0.90, rcArms: true, rcHead: true, rcFace: true, rcBody: true, rcShoulder: true, rcLegs: true, rcNoEar: true},
  husband: {skin: '#f2d6bd', hair: '#3a2a20', hairStyle: 'part', outfit: 'vest', main: '#6c5a46', second: '#f4ead6', accent: '#2f6f73', pants: '#3a4254', mustache: true, glasses: true, shoe: '#242022', scale: 0.93, wide: 0.92, rcArms: true, rcHead: true, rcFace: true, rcBody: true, rcShoulder: true, rcLegs: true, rcHair: 'swoop', rcNoEar: true},
  minister: {skin: '#f4dcc6', hair: '#8e8a96', hairStyle: 'part', outfit: 'suit', main: '#282730', second: '#f4efe4', accent: '#f4efe4', pants: '#222128', glasses: true, mustache: true, shoe: '#242022', scale: 0.96, wide: 0.93, rcArms: true, rcHead: true, rcFace: true, rcBody: true, rcShoulder: true, rcLegs: true, rcHair: 'swoop', rcNoEar: true},
  guest_f: {skin: '#f8e6d6', hair: '#b87834', hairStyle: 'bob', outfit: 'gown', main: '#2f7276', second: '#f4ead6', accent: '#d48238', dots: '#c8e4e0', pin: true, shoe: '#242022', scale: 0.89, wide: 0.88, rcArms: true, rcHead: true, rcFace: true, rcBody: true, rcShoulder: true, rcLegs: true, rcHair: 'tousled', rcNoEar: true},
  guest_m: {skin: '#f0d0b2', hair: '#2a1e18', hairStyle: 'part', outfit: 'suit', main: '#485268', second: '#f4ead6', accent: '#b83c28', pants: '#323848', mustache: true, shoe: '#242022', scale: 0.95, wide: 0.94, rcArms: true, rcHead: true, rcFace: true, rcBody: true, rcShoulder: true, rcLegs: true, rcHair: 'quiff', rcNoEar: true},
  newsboy: {skin: '#f2d6bd', hair: '#5a341e', hairStyle: 'kid', hat: 'cap', hatCol: '#a82c24', outfit: 'kid', main: '#e4d6b8', second: '#4e5464', accent: '#a82c24', shoe: '#242022', scale: 0.74, headK: 1.08, wide: 0.90, rcArms: true, rcHead: true, rcFace: true, rcBody: true, rcShoulder: true, rcLegs: true, rcNoEar: true},
  couple_f: {skin: '#fbeadb', hair: '#42261c', hairStyle: 'wave', outfit: 'dress', main: '#c84b3e', second: '#f4ead6', accent: '#305c68', shoe: '#242022', scale: 0.89, wide: 0.86, rcArms: true, rcHead: true, rcFace: true, rcBody: true, rcShoulder: true, rcLegs: true, rcHair: 'tousled', rcNoEar: true},
  couple_m: {skin: '#edd0b6', hair: '#2a1f1a', hairStyle: 'part', outfit: 'vest', main: '#3a5d7c', second: '#f4ead6', accent: '#c84b3e', pants: '#2e3848', shoe: '#242022', scale: 0.92, wide: 0.90, rcArms: true, rcHead: true, rcFace: true, rcBody: true, rcShoulder: true, rcLegs: true, rcHair: 'quiff', rcNoEar: true},
  keeper: {skin: '#fdf9f6', hair: '#4a3628', hairStyle: 'part', hat: 'souwester', hatCol: '#d4ae48', hatBand: '#8b6d22', outfit: 'sweater', main: '#384f66', second: '#e4dac2', accent: '#c87c38', pants: '#463b30', shoe: '#262b26', scale: 0.96, wide: 0.94, rcArms: true, rcHead: true, rcFace: true, rcBody: true, rcShoulder: true, rcLegs: true, rcNoEar: true},
};

// ---------- SHAPE language per character (subtly asymmetrical tilted egg / rounded-bean craniums, never geometric circles) ----------
type Shape = {w: number; h: number; jaw: number; sq: number; sk: number; lean: number; tilt: number};
export const SHAPES: Record<Who, Shape> = {
  goldman:    {w: 1.02, h: 1.04, jaw: 0.06,  sq: 2.24, sk: 0.038,  lean: 0.018,  tilt: 0.08},
  woman:      {w: 0.97, h: 1.03, jaw: -0.05, sq: 2.12, sk: -0.032, lean: 0.012,  tilt: -0.07},
  man:        {w: 1.04, h: 1.02, jaw: 0.08,  sq: 2.34, sk: 0.035,  lean: 0.010,  tilt: -0.09},
  grandma:    {w: 1.01, h: 1.01, jaw: 0.07,  sq: 2.14, sk: -0.028, lean: 0.018,  tilt: 0.04},
  youngman:   {w: 0.98, h: 1.05, jaw: -0.04, sq: 2.16, sk: 0.032,  lean: 0.014,  tilt: -0.08},
  youngwoman: {w: 0.96, h: 1.04, jaw: -0.06, sq: 2.10, sk: -0.036, lean: 0.016,  tilt: 0.05},
  shopper:    {w: 1.00, h: 1.03, jaw: 0.03,  sq: 2.16, sk: 0.028,  lean: 0.014,  tilt: -0.10},
  shopper2:   {w: 1.03, h: 1.04, jaw: 0.07,  sq: 2.28, sk: 0.040,  lean: -0.014, tilt: 0.06},
  kid:        {w: 1.02, h: 1.01, jaw: -0.03, sq: 2.10, sk: 0.024,  lean: 0.010,  tilt: -0.09},
  magee:      {w: 0.99, h: 1.05, jaw: 0.05,  sq: 2.24, sk: 0.034,  lean: 0.014,  tilt: 0.05},
  preacher:   {w: 0.96, h: 1.06, jaw: -0.05, sq: 2.30, sk: 0.026,  lean: -0.012, tilt: 0.03},
  rancher:    {w: 1.04, h: 1.01, jaw: 0.08,  sq: 2.35, sk: 0.038,  lean: 0.016,  tilt: 0.10},
  cop:        {w: 1.02, h: 1.03, jaw: 0.07,  sq: 2.28, sk: -0.026, lean: 0.010,  tilt: 0.04},
  gus:        {w: 0.99, h: 1.02, jaw: -0.03, sq: 2.20, sk: 0.042,  lean: -0.020, tilt: 0.04},
  marcel:     {w: 0.98, h: 1.04, jaw: -0.05, sq: 2.18, sk: 0.034,  lean: 0.018,  tilt: -0.06},
  gaston:     {w: 1.04, h: 1.01, jaw: 0.08,  sq: 2.32, sk: -0.030, lean: -0.018, tilt: 0.06},
  tech:       {w: 1.03, h: 1.01, jaw: 0.07,  sq: 2.24, sk: 0.044,  lean: 0.024,  tilt: -0.05},
  soldier:    {w: 1.01, h: 1.03, jaw: 0.04,  sq: 2.25, sk: 0.024,  lean: 0.010,  tilt: -0.05},
  imogene:    {w: 0.97, h: 1.04, jaw: -0.04, sq: 2.12, sk: -0.034, lean: -0.014, tilt: 0.03},
  hostess:    {w: 1.02, h: 1.02, jaw: 0.06,  sq: 2.18, sk: 0.028,  lean: 0.016,  tilt: 0.08},
  bride:      {w: 0.97, h: 1.04, jaw: -0.05, sq: 2.10, sk: -0.028, lean: 0.012,  tilt: 0.03},
  groom:      {w: 1.00, h: 1.04, jaw: 0.05,  sq: 2.28, sk: 0.026,  lean: 0.010,  tilt: -0.06},
  husband:    {w: 1.02, h: 1.03, jaw: 0.07,  sq: 2.32, sk: -0.026, lean: -0.016, tilt: 0.08},
  minister:   {w: 0.97, h: 1.06, jaw: -0.04, sq: 2.25, sk: 0.024,  lean: 0.008,  tilt: 0.02},
  guest_f:    {w: 0.98, h: 1.03, jaw: -0.03, sq: 2.12, sk: 0.032,  lean: 0.015,  tilt: -0.09},
  guest_m:    {w: 1.03, h: 1.02, jaw: 0.07,  sq: 2.34, sk: 0.028,  lean: -0.015, tilt: 0.07},
  newsboy:    {w: 1.01, h: 1.01, jaw: -0.02, sq: 2.10, sk: -0.032, lean: 0.008,  tilt: -0.12},
  couple_f:   {w: 0.97, h: 1.04, jaw: -0.05, sq: 2.12, sk: -0.032, lean: 0.018,  tilt: 0.04},
  couple_m:   {w: 0.99, h: 1.04, jaw: 0.03,  sq: 2.20, sk: 0.034,  lean: -0.018, tilt: -0.10},
  keeper:     {w: 1.02, h: 1.02, jaw: 0.07,  sq: 2.25, sk: 0.028,  lean: 0.014,  tilt: -0.08},
};
type Pt = [number, number];
/** filled brush stroke along a quadratic curve p0-c-p1 with width w0 -> wm (middle) -> w1 (pointed or blunt ends) */
function brush(g: G, p0: Pt, c: Pt, p1: Pt, w0: number, wm: number, w1: number, col = INK) {
  const N = 18, L: Pt[] = [], R: Pt[] = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, a = (1 - t) * (1 - t), b = 2 * t * (1 - t), d = t * t;
    const x = a * p0[0] + b * c[0] + d * p1[0], y = a * p0[1] + b * c[1] + d * p1[1];
    const tx = 2 * (1 - t) * (c[0] - p0[0]) + 2 * t * (p1[0] - c[0]), ty = 2 * (1 - t) * (c[1] - p0[1]) + 2 * t * (p1[1] - c[1]), n = Math.hypot(tx, ty) || 1;
    const tp = t < 0.42 ? t / 0.42 * 0.5 : 0.5 + (t - 0.42) / 0.58 * 0.5;   // LINEWEIGHT: peak at 42 % (heavier start), long taper to the tip
    const w = (tp < 0.5 ? w0 + (wm - w0) * Math.sin(Math.PI * tp) : w1 + (wm - w1) * Math.sin(Math.PI * tp)) / 2;
    L.push([x - (ty / n) * w, y + (tx / n) * w]); R.push([x + (ty / n) * w, y - (tx / n) * w]);
  }
  g.beginPath(); g.moveTo(...L[0]); for (const p of L.slice(1)) g.lineTo(...p); for (const p of R.reverse()) g.lineTo(...p); g.closePath(); g.fillStyle = col; g.fill();
  if (w0 > 0.004) { g.beginPath(); g.arc(p0[0], p0[1], w0 / 2, 0, 7); g.fill(); }
  if (w1 > 0.004) { g.beginPath(); g.arc(p1[0], p1[1], w1 / 2, 0, 7); g.fill(); }
}
/** brush-weight outline: the ink shape shifted down/back, painted UNDER the fill -> heavier lower edge, lighter top edge */
// LINE-AGENT: the heavy side is now drawn by inkRibbon (screen-space lower-right drop, see INK_W). inkUnder only seals the fill edge
// (no offset, thin) - the old +x/+y offset + 0.6*OUT stroke added a uniform 4-5 mm that kept the thin (upper-left) side too heavy.
function inkUnder(g: G, path: () => void, k = 1) { void INK_DX; void INK_DY; void k; g.save(); rawInk++; g.beginPath(); path(); g.lineWidth = OUT * INK_W.under; g.strokeStyle = INK; g.stroke(); rawInk--; g.fillStyle = INK; g.fill(); g.restore(); }
function poly(g: G, pts: Pt[]) { g.moveTo(...pts[0]); for (const p of pts.slice(1)) g.lineTo(...p); g.closePath(); }
/** head silhouette: superellipse with jaw widening, shear and (side view) a forward chin */
function headPts(who: Who, view: View, rx: number, ry: number, N = 72): Pt[] {
  const S = SHAPES[who], out: Pt[] = [], n = S.sq, sk = view === 'back' ? -S.sk : S.sk;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    let x = Math.sign(c) * Math.pow(Math.abs(c), 2 / n), y = Math.sign(s) * Math.pow(Math.abs(s), 2 / n);   // y down: +1 = chin
    x *= rx * S.w * (1 + S.jaw * y); y *= ry * S.h;
    x += sk * rx * (y / ry);
    if (view === 'side') x += 0.07 * rx * Math.max(0, y / ry) * Math.max(0, c) - 0.03 * rx * Math.max(0, -y / ry);   // chin forward, skull back
    out.push([x, y]);
  }
  return out;
}
const rcSeed = (who: Who) => { let h = 0; for (const ch of who) h = (h * 31 + ch.charCodeAt(0)) % 997; return h / 997; };
function headPtsRC(who: Who, view: View, rx: number, ry: number): Pt[] {
  const sd = rcSeed(who) * 6.283, base = headPts(who, view, rx, ry, 220), N = base.length;
  return base.map(([x, y], i) => {
    const a = (i / N) * Math.PI * 2;
    const lump = who === 'tech'
      ? 1 + 0.036 * Math.sin(2 * a + 0.9) + 0.026 * Math.sin(3 * a + 2.1) + 0.015 * Math.cos(5 * a + 0.4)
      : 1 + 0.006 * Math.sin(2 * a + sd) + 0.004 * Math.sin(3 * a + 1.7 * sd);
    return [x * lump, y * lump];
  });
}
function inkRing(g: G, pts: Pt[], who: Who) {
  const n = pts.length, sd = rcSeed(who) * 6.283;
  const O: Pt[] = [], I: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const p = pts[i], a0 = pts[(i - 1 + n) % n], b0 = pts[(i + 1) % n];
    let nx = b0[1] - a0[1], ny = -(b0[0] - a0[0]); const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
    if (nx * p[0] + ny * p[1] < 0) { nx = -nx; ny = -ny; }
    const a = Math.atan2(p[1], p[0]);
    // Crisp, even dark outline all around the head (subtle hand-drawn organic variation only)
    const dir = Math.cos(a - 0.55) * inkFlip;
    const t = Math.max(0, Math.min(1, (dir + 1) * 0.5));
    const w = (0.0102 + 0.0024 * t) * (1 + 0.03 * Math.sin(5 * a + sd));
    O.push([p[0] + nx * w * 0.55, p[1] + ny * w * 0.55]); I.push([p[0] - nx * w * 0.45, p[1] - ny * w * 0.45]);
  }
  g.beginPath(); g.moveTo(O[0][0], O[0][1]); for (let i = 1; i < n; i++) g.lineTo(O[i][0], O[i][1]); g.closePath();
  g.moveTo(I[n - 1][0], I[n - 1][1]); for (let i = n - 2; i >= 0; i--) g.lineTo(I[i][0], I[i][1]); g.closePath();
  g.fillStyle = INK; g.fill('evenodd');
}
/** body silhouette ("sack"): elliptical shoulders (us), profile through the widest point, rounded or sharp hem corners (ub) */
type Sack = {t: number; m: number; my: number; b: number; us: number; ub: number; hem: number; lean: number; fr: number; bk: number};
function sackPts(top: number, bot: number, S: Sack): Pt[] {
  const N = 48, h = bot - top, side = (sgn: number): Pt[] => {
    const pts: Pt[] = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N; let w: number;
      if (u < S.my) { const k = u / S.my; w = S.t + (S.m - S.t) * Math.sin(k * Math.PI / 2); }
      else { const k = (u - S.my) / (1 - S.my); w = S.m + (S.b - S.m) * (1 - Math.cos(k * Math.PI / 2)); }
      const rs = Math.min(S.us * h, w), rb = Math.min(S.ub * h, w);                            // circular corner radii
      if (u < S.us) w -= rs * (1 - Math.sqrt(Math.max(0, 1 - Math.pow(1 - u / S.us, 2))));     // shoulder rounding
      if (u > 1 - S.ub) w -= rb * (1 - Math.sqrt(Math.max(0, 1 - Math.pow((u - 1 + S.ub) / S.ub, 2))));   // hem corner rounding
      w = Math.max(0, w);
      const bump = Math.sin(Math.PI * Math.min(1, u / 0.95)) ** 1.5;
      w *= sgn > 0 ? 1 + S.fr * bump : 1 - S.bk * bump;                                       // front belly / flatter back
      pts.push([sgn * w + S.lean * (1 - u), top + u * h]);
    }
    return pts;
  };
  const R = side(1), Lf = side(-1).reverse(), hem: Pt[] = [];
  for (let i = 1; i < 8; i++) { const x = R[N][0] + (Lf[0][0] - R[N][0]) * (i / 8); hem.push([x, bot + S.hem * Math.sin(Math.PI * i / 8)]); }
  return [...R, ...hem, ...Lf];
}


// ---------- LINEWEIGHT: variable-width ink (see SHAPE_GUIDE "Line weight") ----------
// Every Canvas2D stroke() on a part texture is intercepted: the current path (recorded by patched path methods) is re-drawn as a filled
// ribbon whose width varies along the path. Closed outlines: heavy on the lower/left (shadow) side, thin on the upper/right (light) side,
// slow hand-drawn wobble, offset slightly outward. Open thin lines: tapered to points at both ends, belly toward the start.
let rawInk = 0;                                   // >0: strokes are used as geometry (limb sticks, ink grow) -> pass through untouched
// LINE-AGENT ---------------------------------------------------------------------------------------------------------------------------
// RC measurement (31 heads, 5 videos, agents/line/REPORT.md): outline weight is a fixed SCREEN-space "drop" toward the LOWER RIGHT
// (heaviest ~60 deg below the right horizontal, plateau from the right side round to the bottom), thinnest at the upper left. It does NOT
// follow the scene light (indoor / day / night / sunset all the same) and does NOT flip when the character faces the other way.
// Silhouette (head interior width HW): thin side 2.1 % HW, heavy side 7.5 % HW (ratio ~3.5); inner lines ~1.5-2.4 %, brows ~3 %.
// The old code used the opposite side (heavy lower-LEFT, L = (0.5,-0.87) towards an upper-right light) with ratio ~1.5 after render.
// HOOK: INK_W.ang is the heavy direction (deg, screen, y down, 0 = right, 90 = down). Textures are cached canvases, so it is a static
// value (changing it per frame would re-rasterise every part); setInkFlip(dir) makes mirrored rigs (scale.x < 0) keep it in screen space.
export const INK_W = {
  ang: 55,
  min: 0.92,
  max: 1.22,
  c0: -0.1,
  p: 1.0,
  inner: 0.45,
  under: 0.15,
  strLo: 0.006, strHi: 0.0135,
};
let inkFlip = 1;
/** LINE-AGENT: optional silhouette weight 0..1 per canvas point. Edges of a part that lie INSIDE another filled part (hair over the face)
 *  are interior lines in RC: thin, no drop. null = every closed outline is a silhouette. */
let inkSil: ((x: number, y: number) => number) | null = null;
/** LINE-AGENT: call with the rig's x-mirror sign before requesting a character's textures (mirrored parts get their own cache entries) */
export function setInkFlip(d: number) { inkFlip = d < 0 ? -1 : 1; }
const LIGHT: Pt = [0.5, -0.866];                  // (legacy, unused by LINE-AGENT) direction TOWARDS the light (screen, y down): upper right
type SubP = {pts: Pt[]; closed: boolean};
const hash = (x: number, y: number) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); };
function resample(pts: Pt[], closed: boolean, step: number): Pt[] {
  const out: Pt[] = [], n = pts.length, m = closed ? n : n - 1;
  for (let i = 0; i < m; i++) {
    const a = pts[i], b = pts[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.round(L / step));
    for (let j = 0; j < k; j++) out.push([a[0] + (b[0] - a[0]) * j / k, a[1] + (b[1] - a[1]) * j / k]);
  }
  if (!closed) out.push(pts[n - 1]);
  return out;
}
function inkRibbon(g: G, sp: SubP, lw: number) {
  let pts = sp.pts.filter((p, i, a) => i === 0 || Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) > 1e-6);
  const closed = sp.closed && pts.length > 2; if (pts.length < 2) return;
  pts = resample(pts, closed, 0.0022); const n = pts.length; if (n < 3) return;
  // arc length, tangents (window +-2), orientation
  const s: number[] = [0]; for (let i = 1; i < n; i++) s.push(s[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const tot = s[n - 1] + (closed ? Math.hypot(pts[0][0] - pts[n - 1][0], pts[0][1] - pts[n - 1][1]) : 0);
  const idx = (i: number) => closed ? (i + n * 4) % n : Math.min(n - 1, Math.max(0, i));
  let area = 0; if (closed) for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
  const sgn = closed ? (area > 0 ? 1 : -1) : 1, ph = hash(pts[0][0], pts[0][1]) * 6.283;
  const str = Math.min(1, Math.max(0.3, (lw - 0.003) / 0.009));     // thin interior lines vary less than silhouettes
  const Lh: Pt[] = [], Rh: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const a = pts[idx(i - 2)], b = pts[idx(i + 2)]; let tx = b[0] - a[0], ty = b[1] - a[1]; const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
    const nx = ty * sgn, ny = -tx * sgn;                                // outward (closed) / left (open)
    let w: number, off = 0;
    if (closed) {
      // LINE-AGENT: RC drop profile - heavy toward HX (screen lower right, mirrored rigs flip it back), thin at the opposite side
      const W = INK_W, hx = inkFlip * Math.cos(W.ang * Math.PI / 180), hy = Math.sin(W.ang * Math.PI / 180);
      const cs = nx * hx + ny * hy, sh = Math.pow(Math.min(1, Math.max(0, (cs - W.c0) / (1 - W.c0))), W.p);
      const st = Math.min(1, Math.max(0, (lw - W.strLo) / (W.strHi - W.strLo)));
      const sil = inkSil ? inkSil(pts[i][0], pts[i][1]) : 1;            // interior edges (hair over the face): thin side width, no drop
      let f = 1 + (W.min + (W.max - W.min) * sh * sil - 1) * st;               // silhouettes 0.66 .. 2.45 x lw; thin closed details ~uniform
      const u = s[i];
      f *= 1 + 0.07 * Math.sin(6.283 * u / 0.31 + ph) + 0.04 * Math.sin(6.283 * u / 0.117 + 2 * ph);   // hand-drawn wobble (slightly calmer)
      const a2 = pts[idx(i - 5)], b2 = pts[idx(i + 5)], c1x = pts[i][0] - a2[0], c1y = pts[i][1] - a2[1], c2x = b2[0] - pts[i][0], c2y = b2[1] - pts[i][1];
      const turn = Math.abs(Math.atan2(c1x * c2y - c1y * c2x, c1x * c2x + c1y * c2y)); f *= 1 - 0.14 * Math.min(1, turn / 1.2);   // sharp corners slim down
      const wmin = lw * (1 + (W.min - 1) * st);
      w = lw * Math.max(0.45, f); off = w / 2 - W.inner * Math.min(w, wmin * 1.3);   // inner edge hugs the fill, the drop grows outward
    } else {
      const u = s[i] / (tot || 1), up = u < 0.4 ? u / 0.4 * 0.5 : 0.5 + (u - 0.4) / 0.6 * 0.5;
      w = lw * (0.22 + 1.0 * Math.pow(Math.sin(Math.PI * up), 0.75));  // pointed ends, belly near the start
    }
    Lh.push([pts[i][0] + nx * (off + w / 2), pts[i][1] + ny * (off + w / 2)]); Rh.push([pts[i][0] + nx * (off - w / 2), pts[i][1] + ny * (off - w / 2)]);
  }
  g.beginPath();
  if (closed) { g.moveTo(...Lh[0]); for (const p of Lh) g.lineTo(...p); g.closePath(); g.moveTo(...Rh[n - 1]); for (let i = n - 1; i >= 0; i--) g.lineTo(...Rh[i]); g.closePath(); }
  else { g.moveTo(...Lh[0]); for (const p of Lh) g.lineTo(...p); for (let i = n - 1; i >= 0; i--) g.lineTo(...Rh[i]); g.closePath(); }
  g.fillStyle = g.strokeStyle as string; g.fill('nonzero');
}
function installInk(g: any) {
  let subs: SubP[] = [], cur: SubP | null = null;
  const wrap = (name: string, fn: (...a: any[]) => void) => { const o = g[name].bind(g); g[name] = (...a: any[]) => { if (!rawInk) fn(...a); return o(...a); }; };
  const last = (): Pt => cur && cur.pts.length ? cur.pts[cur.pts.length - 1] : [0, 0];
  const add = (x: number, y: number) => { if (!cur) { cur = {pts: [], closed: false}; subs.push(cur); } cur.pts.push([x, y]); };
  wrap('beginPath', () => { subs = []; cur = null; });
  wrap('moveTo', (x, y) => { cur = {pts: [[x, y]], closed: false}; subs.push(cur); });
  wrap('lineTo', (x, y) => add(x, y));
  wrap('quadraticCurveTo', (cx, cy, x, y) => { const p = last(); for (let i = 1; i <= 14; i++) { const t = i / 14, a = (1 - t) * (1 - t), b = 2 * t * (1 - t), d = t * t; add(a * p[0] + b * cx + d * x, a * p[1] + b * cy + d * y); } });
  wrap('bezierCurveTo', (c1x, c1y, c2x, c2y, x, y) => { const p = last(); for (let i = 1; i <= 18; i++) { const t = i / 18, u = 1 - t; add(u * u * u * p[0] + 3 * u * u * t * c1x + 3 * u * t * t * c2x + t * t * t * x, u * u * u * p[1] + 3 * u * u * t * c1y + 3 * u * t * t * c2y + t * t * t * y); } });
  const arcs = (x: number, y: number, rx: number, ry: number, rot: number, a0: number, a1: number, ccw: boolean) => {
    let d = a1 - a0; if (!ccw && d < 0) d = d % (2 * Math.PI) + 2 * Math.PI; if (ccw && d > 0) d = d % (2 * Math.PI) - 2 * Math.PI; if (Math.abs(d) > 2 * Math.PI) d = Math.sign(d) * 2 * Math.PI;
    const N = Math.max(8, Math.ceil(Math.abs(d) * 14)), cr = Math.cos(rot), sr = Math.sin(rot);
    const full = Math.abs(Math.abs(d) - 2 * Math.PI) < 1e-3;
    for (let i = 0; i <= N - (full ? 1 : 0); i++) { const a = a0 + d * i / N, px = Math.cos(a) * rx, py = Math.sin(a) * ry; add(x + px * cr - py * sr, y + px * sr + py * cr); }
    if (full && cur) cur.closed = true;
  };
  wrap('arc', (x, y, r, a0, a1, ccw) => arcs(x, y, r, r, 0, a0, a1, !!ccw));
  wrap('ellipse', (x, y, rx, ry, rot, a0, a1, ccw) => arcs(x, y, rx, ry, rot, a0, a1, !!ccw));
  wrap('rect', (x, y, w, h) => { cur = {pts: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], closed: true}; subs.push(cur); cur = null; });
  wrap('closePath', () => { if (cur) { cur.closed = true; cur = null; } });
  const orig = g.stroke.bind(g);
  g.stroke = () => {
    if (rawInk || !subs.length || g.getLineDash().length) return orig();
    const lw = g.lineWidth as number; const keep = g.fillStyle;
    const open = subs.filter((q) => !q.closed && q.pts.length > 1), thick = lw > 0.0095;
    if (open.length && thick && open.length === subs.length) return orig();       // thick open lines are geometry (straps, belts, handles)
    const snap = subs.slice(); rawInk++;
    for (const q of snap) { if (q.pts.length < 2) continue; if (!q.closed && thick) { g.beginPath(); g.moveTo(...q.pts[0]); for (const p of q.pts.slice(1)) g.lineTo(...p); g.lineWidth = lw; orig(); } else inkRibbon(g, q, lw); }
    rawInk--; g.fillStyle = keep; g.lineWidth = lw; subs = snap;
  };
}

// ---------- texture cache ----------
type G = CanvasRenderingContext2D;
export type PartTex = {key: string; tex: THREE.Texture; w: number; h: number; ax: number; ay: number};
const cache = new Map<string, PartTex>();
function mk(key: string, w: number, h: number, ax: number, ay: number, ppm: number, draw: (g: G) => void): PartTex {
  if (inkFlip < 0) key += '|inkM';   // LINE-AGENT: mirrored rig -> own texture with the heavy side flipped back to screen lower-right
  const hit = cache.get(key); if (hit) return hit;
  const c = document.createElement('canvas'); c.width = Math.ceil(w * ppm); c.height = Math.ceil(h * ppm);
  const g = c.getContext('2d')!; g.lineJoin = 'round'; g.lineCap = 'round'; installInk(g);
  g.translate(ax * ppm, ay * ppm); g.scale(ppm, ppm); draw(g);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const p = {key, tex: t, w, h, ax, ay}; cache.set(key, p); return p;
}
const inkS = (g: G, w = OUT, col = INK) => { g.lineWidth = w; g.strokeStyle = col; g.stroke(); };
const fillInk = (g: G, col: string, w = OUT) => { g.fillStyle = col; g.fill(); inkS(g, w); };
const SHADE = '#cfc3d6';
export const FACE_SH = {dx: 0.10, dy: -0.045, col: '#d6cbdd', brim: 0.45};
/** FACE-AGENT: heads, hair-on-head and hat crowns are lit per frame in the shader (faceLight.ts) -> no baked cel band / crescent / brim band */
export const FACE_DYN = true;
const dynBand = (g: G, path: () => void, dx: number, dy: number, col?: string) => { if (!FACE_DYN) celBand(g, path, dx, dy, col); };   // FACE-AGENT
// SHADE v10 face shading (test values)                     // multiply colour of the single cel band (cool lilac, like the set's toon ramp)
/** single cel band: multiply the crescent that is inside `path` but outside `path` shifted by (dx, dy) */
function celBand(g: G, path: () => void, dx: number, dy: number, col = SHADE) {
  g.save(); g.beginPath(); path(); g.clip();
  g.globalCompositeOperation = 'multiply'; g.beginPath(); path(); g.translate(dx, dy); path(); g.translate(-dx, -dy);
  g.fillStyle = col; g.fill('evenodd'); g.restore();
}
const ell = (g: G, x: number, y: number, rx: number, ry: number, rot = 0) => g.ellipse(x, y, Math.max(rx, 1e-4), Math.max(ry, 1e-4), rot, 0, Math.PI * 2);
let rs = 1; const rnd = () => ((rs = (rs * 16807) % 2147483647) / 2147483647);

// ---------- primitive shapes (limbs, hands, feet): ink layer = same shapes grown by the outline width ----------
/** c circle, k stick, e ellipse, t TAPERED stick [x0,y0,x1,y1,w0,w1] (round caps), p polygon (round joins) */
type Prim = {c?: [number, number, number]; k?: [number, number, number, number, number]; e?: [number, number, number, number, number]; t?: [number, number, number, number, number, number]; p?: Pt[]};
function prims(g: G, ps: Prim[], col: string, grow: number) {
  rawInk++; try { primsRaw(g, ps, col, grow); } finally { rawInk--; }
}
function primsRaw(g: G, ps: Prim[], col: string, grow: number) {
  g.fillStyle = col; g.strokeStyle = col;
  for (const p of ps) {
    g.beginPath();
    if (p.c) { g.arc(p.c[0], p.c[1], p.c[2] + grow, 0, Math.PI * 2); g.fill(); }
    if (p.k) { g.moveTo(p.k[0], p.k[1]); g.lineTo(p.k[2], p.k[3]); g.lineWidth = p.k[4] + 2 * grow; g.stroke(); }
    if (p.e) { ell(g, p.e[0], p.e[1], p.e[2] + grow, p.e[3] + grow, p.e[4]); g.fill(); }
    if (p.t) { const [x0, y0, x1, y1, w0, w1] = p.t, d = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / d, ny = (x1 - x0) / d, a = w0 / 2 + grow, b = w1 / 2 + grow;
      g.moveTo(x0 + nx * a, y0 + ny * a); g.lineTo(x1 + nx * b, y1 + ny * b); g.lineTo(x1 - nx * b, y1 - ny * b); g.lineTo(x0 - nx * a, y0 - ny * a); g.closePath(); g.fill();
      g.beginPath(); g.arc(x0, y0, a, 0, 7); g.fill(); g.beginPath(); g.arc(x1, y1, b, 0, 7); g.fill(); }
    if (p.p) { poly(g, p.p); g.fill(); if (grow > 0) { g.lineWidth = 2 * grow; g.lineJoin = 'round'; g.stroke(); } }
  }
}
function primTex(key: string, ps: Prim[], col: string, inkW: number, box: [number, number, number, number], ppm = 900, drop = true) {
  const [x0, y0, x1, y1] = box, pad = inkW * 1.7 + 0.012;
  // LINE-AGENT: limbs rotate with the pose, so a texture-space heavy side is meaningless -> RC-like uniform sticks (drop=false);
  // upright parts (hands, feet) get the RC screen-space drop toward the lower right (was lower-left).
  const dx = inkFlip * Math.cos(INK_W.ang * Math.PI / 180), dy = Math.sin(INK_W.ang * Math.PI / 180);
  return {
    ink: mk(key + ':ink' + (drop ? '' : ':u'), x1 - x0 + 2 * pad, y1 - y0 + 2 * pad, -x0 + pad, -y0 + pad, ppm, (g) => {
      if (!drop) { prims(g, ps, INK, inkW * 0.4); return; }
      prims(g, ps, INK, inkW * 0.4); g.save(); g.translate(inkW * 0.75 * dx, inkW * 0.75 * dy); prims(g, ps, INK, inkW * 0.5); g.restore(); }),

    fill: mk(key + ':fill', x1 - x0 + 2 * pad, y1 - y0 + 2 * pad, -x0 + pad, -y0 + pad, ppm, (g) => prims(g, ps, col, 0)),
  };
}
export type InkFill = ReturnType<typeof primTex>;

/** a limb segment hanging DOWN from its pivot (length len). kinds: arm / leg / bigU (strong upper arm) / bigF */
// SHAPE: limbs taper toward the extremity (thigh 32->28 mm, shin 28->23, upper arm 27->23, forearm 23->19); widths match at the joints
const LIMB_W: Record<string, [number, number]> = {leg: [0.032, 0.028], shin: [0.028, 0.023], arm: [0.027, 0.023], fore: [0.023, 0.019], bigU: [0.095, 0.08], bigF: [0.082, 0.062],
  rcU: [0.012, 0.0105], rcF: [0.0105, 0.009], rcU2: [0.022, 0.0215], rcF2: [0.0215, 0.021], rcL: [0.025, 0.0245], rcS: [0.0245, 0.024]};
const RC_INK = 0.0055;
export function limbTex(kind: 'arm' | 'fore' | 'leg' | 'shin' | 'bigU' | 'bigF' | 'rcU' | 'rcF' | 'rcL' | 'rcS', len: number, skin = '#f2d6bd'): InkFill {
  const [w, w1] = LIMB_W[kind];
  const col = kind === 'bigU' || kind === 'bigF' ? skin : LIMB;
  const ps: Prim[] = [{t: [0, 0, 0, len, w, w1]}];
  if (kind === 'bigU') ps.push({e: [0.012, len * 0.45, 0.058, 0.08, 0]});   // biceps bulge
  const t = primTex(`limb:${kind}:${len.toFixed(3)}:${col}`, ps, col, kind.startsWith('rc') ? RC_INK : LIMB_INK, [-w, -w / 2, w + 0.06, len + w / 2], 900, false);   // uniform stick ink
  if (kind === 'bigU') { // rolled cream sleeve over the shoulder end (drawn into the fill layer)
    const k2 = `limb:bigU:${len.toFixed(3)}:${col}:sleeve`;
    const f = t.fill; t.fill = mk(k2, f.w, f.h, f.ax, f.ay, 900, (g) => {
      prims(g, ps, col, 0);
      g.save(); g.beginPath(); g.rect(-0.08, -0.07, 0.17, 0.13); g.clip(); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, len); g.lineWidth = w + 0.004; g.strokeStyle = '#ece0c6'; g.stroke();
      g.beginPath(); g.moveTo(-w / 2 - 0.004, 0.055); g.quadraticCurveTo(0, 0.07, w / 2 + 0.004, 0.055); g.lineWidth = 0.008; g.strokeStyle = INK; g.stroke(); g.restore();
    });
  }
  return t;
}
export type HandK = 'fist' | 'open' | 'point' | 'thumb';
export function handTex(kind: HandK, big = false, skin = '#f2d6bd'): InkFill {
  const r = big ? 0.048 : 0.03, col = big ? skin : LIMB;
  const ps: Prim[] = [];
  if (kind === 'fist') ps.push({c: [0, 0.008, r]});
  if (kind === 'open') ps.push({e: [0, 0.018, r * 1.05, r * 1.3, 0]}, {e: [r * 0.95, 0.0, r * 0.38, r * 0.62, -0.7]});
  if (kind === 'point') ps.push({c: [0, 0.006, r]}, {k: [0, 0.01, 0, r + 0.05, r * 0.5]});
  if (kind === 'thumb') ps.push({c: [0, 0.008, r * 1.05]}, {k: [0, 0, 0, r + 0.035, r * 0.75]});
  return primTex(`hand:${kind}:${big}:${col}`, ps, col, big ? 0.011 : LIMB_INK, [-r * 1.6, -r * 1.4, r * 1.6, r * 1.6 + 0.06], 900, false);
}
export function limbTexRC(kind: 'rcU' | 'rcF' | 'rcU2' | 'rcF2', len: number, bow: number): InkFill {
  const [w, w1] = LIMB_W[kind], N = 10, ps: Prim[] = [];
  const at = (u: number): [number, number] => [bow * Math.sin(Math.PI * u), len * u];
  for (let i = 0; i < N; i++) { const a = at(i / N), b = at((i + 1) / N); ps.push({t: [a[0], a[1], b[0], b[1], w + (w1 - w) * i / N, w + (w1 - w) * (i + 1) / N]}); }
  return primTex(`limbRC:${kind}:${len.toFixed(3)}:${bow.toFixed(4)}`, ps, LIMB, RC_INK, [Math.min(0, bow) - w, -w / 2, Math.max(0, bow) + w, len + w / 2], 900, false);
}
export function handTexRC(kind: HandK, nub = false): InkFill {
  if (nub) return handTexRC4(kind);
  const r = 0.0095, ps: Prim[] = [];
  if (kind === 'fist') ps.push({c: [0, 0.004, r]});
  if (kind === 'open') ps.push({e: [0, 0.008, r * 1.05, r * 1.35, 0]}, {t: [r * 0.6, 0.0, r * 1.7, -0.006, 0.006, 0.005]});
  if (kind === 'point') ps.push({c: [0, 0.004, r]}, {t: [0, 0.006, 0, 0.042, 0.007, 0.006]});
  if (kind === 'thumb') ps.push({c: [0, 0.004, r * 1.05]}, {t: [0, 0, 0, -0.03, 0.007, 0.006]});
  return primTex(`handRC:${kind}`, ps, LIMB, RC_INK, [-0.03, -0.04, 0.03, 0.06], 900, false);
}
function handTexRC4(kind: HandK): InkFill {
  const r = 0.024, ps: Prim[] = [{c: [0, 0.011, r]}];
  if (kind === 'open') ps.push({t: [r * 0.58, 0.004, r * 1.45, -0.008, 0.0115, 0.0095]});
  if (kind === 'point') ps.push({t: [0, 0.018, 0, 0.066, 0.0115, 0.0095]});
  if (kind === 'thumb') ps.push({t: [0, 0, 0, -0.038, 0.0115, 0.0095]});
  return primTex(`handRC4:${kind}`, ps, LIMB, RC_INK, [-0.05, -0.05, 0.05, 0.09], 900, false);
}
export function footTexRC(): InkFill {
  const w = LIMB_W.rcS[1], ps: Prim[] = [{t: [0, -0.012, 0, 0.012, w, w]}, {t: [-0.006, 0.014, 0.088, 0.017, w, w * 0.94]}];
  return primTex('footRC4', ps, LIMB, RC_INK, [-0.03, -0.03, 0.115, 0.042], 900, false);
}
export function stubTexRC(dx: number, dy: number, thick = false): InkFill {
  const w = thick ? LIMB_W.rcU2[0] : LIMB_W.rcU[0];
  const ps: Prim[] = [{t: [0, 0, dx, dy, w * 0.94, w]}];
  return primTex(`stubRC:${dx.toFixed(3)}:${dy.toFixed(3)}:${thick ? '2' : '1'}`, ps, LIMB, RC_INK, [Math.min(0, dx) - w, -w, Math.max(0, dx) + w, dy + w], 900, false);
}
/** shoe at the ankle; side view points to +x. SHAPE: a wedge - square heel, tapered toe that tips up (was an ellipse) */
export function footTex(view: View, col: string, small = false): InkFill {
  const k = small ? 0.8 : 1;
  const ps: Prim[] = view === 'side'
    ? [{p: [[-0.03 * k, -0.002], [0.025 * k, -0.006], [0.07 * k, 0.004], [0.098 * k, 0.012 * k], [0.09 * k, 0.03 * k], [-0.026 * k, 0.03 * k], [-0.034 * k, 0.02 * k]]}, {t: [0, -0.01, 0, 0.006, 0.025, 0.025]}]
    : [{p: [[-0.024 * k, -0.002], [0.024 * k, -0.002], [0.044 * k, 0.026 * k], [0.03 * k, 0.034 * k], [-0.03 * k, 0.034 * k], [-0.044 * k, 0.026 * k]]}, {t: [0, -0.01, 0, 0.006, 0.025, 0.025]}];
  return primTex(`foot2:${view}:${col}:${k}`, ps, col, LIMB_INK, [-0.08, -0.03, 0.11, 0.05]);
}

// ---------- body (anchor = hips) ----------
function bean(g: G, wt: number, wb: number, top: number, bot: number, bulge = 1.05) {
  const h = bot - top, rt = Math.min(wt / 2, h * 0.36), rb = Math.min(wb / 2, h * 0.2);
  const mx = (Math.max(wt, wb) / 2) * bulge, my = top + h * 0.55;
  g.moveTo(0, top);
  g.bezierCurveTo(wt * 0.36, top, wt / 2, top + rt * 0.3, wt / 2, top + rt);
  g.bezierCurveTo(mx, my - h * 0.15, mx, my + h * 0.12, wb / 2, bot - rb);
  g.bezierCurveTo(wb / 2, bot - rb * 0.2, wb * 0.32, bot, 0, bot);
  g.bezierCurveTo(-wb * 0.32, bot, -wb / 2, bot - rb * 0.2, -wb / 2, bot - rb);
  g.bezierCurveTo(-mx, my + h * 0.12, -mx, my - h * 0.15, -wt / 2, top + rt);
  g.bezierCurveTo(-wt / 2, top + rt * 0.3, -wt * 0.36, top, 0, top);
  g.closePath();
}
export function bodyDims(L: Look, view: View) {
  const wd = (L.wide ?? 1) * 0.84, dress = L.outfit === 'dress' || L.outfit === 'gown' || L.outfit === 'bride';   // FACES: bodies 16 % narrower -> head ~1.15-1.25x body width
  return view === 'side' ? {wt: 0.27 * wd, wb: (dress ? 0.42 : 0.31) * wd} : {wt: 0.36 * wd, wb: (dress ? 0.52 : 0.41) * wd};
}
/** SHAPE: one silhouette family per outfit (see SHAPE_GUIDE): suit = trapezoid sack with firm shoulders and squared hem corners,
 *  dress = A-line (narrow rounded shoulders, flared sharp-cornered hem), overalls = broad barrel, vest = long capsule, kid = round pod.
 *  Side view: belly bulges forward, back is flatter. Front view: a small per-character lean (asymmetry). */
export function sackFor(who: Who, view: View): Sack {
  const L = LOOKS[who], {wt, wb} = bodyDims(L, view), side = view === 'side', ln = view === 'front' ? SHAPES[who].lean : view === 'back' ? -SHAPES[who].lean : 0.012;
  const fr = side ? 0.1 : 0, bk = side ? 0.07 : 0;
  if (L.rcBody) {
    const k = side ? 0.8 : 1;
    if (L.outfit === 'gown' || L.outfit === 'bride') {
      return {t: 0.140 * k, m: 0.174 * k, my: 0.66, b: 0.184 * k, us: 0.08, ub: 0.05, hem: 0.012, lean: ln, fr, bk, ...(side ? {} : L.rcSack)};
    }
    return {t: 0.145 * k, m: 0.172 * k, my: 0.60, b: 0.160 * k, us: 0.08, ub: 0.17, hem: 0.004, lean: ln, fr, bk, ...(side ? {} : L.rcSack)};
  }
  switch (L.outfit) {
    case 'suit': return {t: wt / 2, m: wb / 2 * 1.04, my: 0.6, b: wb / 2 * 0.95, us: 0.2, ub: 0.07, hem: 0.006, lean: ln, fr, bk};
    case 'dress':
    case 'gown':
    case 'bride': return {t: wt / 2 * 0.88, m: wb / 2 * 0.98, my: 0.97, b: wb / 2, us: 0.24, ub: 0.03, hem: 0.016, lean: ln, fr: side ? 0.06 : 0, bk: side ? 0.05 : 0};
    case 'overalls': return {t: wt / 2 * 1.04, m: wb / 2 * 1.05, my: 0.45, b: wb / 2 * 0.9, us: 0.17, ub: 0.14, hem: 0.004, lean: ln, fr: side ? 0.12 : 0, bk};
    case 'vest': return {t: wt / 2 * 0.98, m: wb / 2 * 1.02, my: 0.58, b: wb / 2 * 0.9, us: 0.26, ub: 0.16, hem: 0.004, lean: ln, fr, bk};
    default: return {t: wt / 2, m: wb / 2 * 1.06, my: 0.55, b: wb / 2 * 0.88, us: 0.32, ub: 0.2, hem: 0.0, lean: ln, fr, bk};
  }
}
export function bodyEdgeX(who: Who, y: number) {
  const pts = sackPts(-SK.TOP, SK.BOT, sackFor(who, 'front')), N = 48;
  for (let i = 0; i < N; i++) { const a = pts[i], b = pts[i + 1]; if (-y >= a[1] && -y <= b[1]) return a[0] + (b[0] - a[0]) * ((-y - a[1]) / ((b[1] - a[1]) || 1)); }
  return pts[0][0];
}
export function bodyTex(who: Who, view: View, gloss: -1 | 0 | 1 = 0, colorOverride?: string): PartTex {
  const L = LOOKS[who], {wt, wb} = bodyDims(L, view), top = -SK.TOP, bot = SK.BOT, W = Math.max(wt, wb) * 1.3 + 0.1;
  const pts = sackPts(top, bot, sackFor(who, view));
  if (!L.rcBody) gloss = 0;
  const mainCol = colorOverride || L.main;
  const cKey = colorOverride ? `:c${colorOverride.replace('#', '')}` : '';
  return mk(`body:${who}:${view}${gloss ? ':g' + gloss : ''}${cKey}`, W, SK.TOP + SK.BOT + 0.1, W / 2, SK.TOP + 0.04, 900, (g) => {
    const P = () => poly(g, pts);
    inkUnder(g, P);
    const side = view === 'side', back = view === 'back', fx = side ? 1 : 0; // fx: details shift to the front edge in side view
    g.beginPath(); P(); g.fillStyle = mainCol; g.fill();
    g.save(); g.beginPath(); P(); g.clip();
    if (who === 'tech') {
      const bgr = g.createLinearGradient(W * 0.45, top, -W * 0.45, bot);
      bgr.addColorStop(0.0, 'rgba(255,248,225,0.45)');
      bgr.addColorStop(0.28, 'rgba(255,255,255,0.0)');
      bgr.addColorStop(0.66, 'rgba(36,48,74,0.08)');
      bgr.addColorStop(1.0, 'rgba(28,38,62,0.28)');
      g.fillStyle = bgr; g.fillRect(-W, top - 0.1, W * 2, SK.TOP + SK.BOT + 0.25);
    }
    const thin = 0.0075;
    const lineP = (pts: [number, number][], w = thin, col = INK) => { g.beginPath(); g.moveTo(...pts[0]); for (const p of pts.slice(1)) g.lineTo(...p); g.lineWidth = w; g.strokeStyle = col; g.stroke(); };
    const band = (y0: number, y1: number, col: string) => { g.fillStyle = col; g.fillRect(-0.5, y0, 1, y1 - y0); lineP([[-0.5, y0], [0.5, y0]]); };
    if (L.outfit === 'suit') {
      band(bot - 0.085, bot + 0.1, L.pants!);
      if (!side && !back) lineP([[0, bot - 0.08], [0, bot]], 0.005, 'rgba(36,23,38,.5)');
      if (L.apron) { // grocer's apron over the suit
        if (back) { lineP([[-0.3, -0.2], [0.3, -0.2]], 0.02, '#efe4cc'); lineP([[-0.04, -0.2], [-0.07, -0.12]], 0.014, '#efe4cc'); lineP([[0.04, -0.2], [0.07, -0.12]], 0.014, '#efe4cc'); }
        else {
          g.beginPath(); if (side) { g.moveTo(-0.02, -0.22); g.lineTo(0.3, -0.22); g.lineTo(0.3, bot + 0.02); g.lineTo(0.0, bot + 0.02); g.closePath(); }
          else { g.moveTo(-0.15, -0.22); g.lineTo(0.15, -0.22); g.lineTo(0.17, bot - 0.005); g.quadraticCurveTo(0, bot + 0.01, -0.17, bot - 0.005); g.closePath(); }
          g.fillStyle = '#efe4cc'; g.fill(); g.lineWidth = thin; g.strokeStyle = INK; g.stroke();
          lineP([[-0.3, -0.225], [0.3, -0.225]], 0.014, '#efe4cc'); lineP([[-0.3, -0.232], [0.3, -0.232]], 0.004); lineP([[-0.3, -0.216], [0.3, -0.216]], 0.004);
          if (!side) { g.beginPath(); g.rect(-0.07, -0.15, 0.14, 0.07); g.lineWidth = 0.005; g.strokeStyle = 'rgba(36,23,38,.6)'; g.stroke(); }
        }
      }
      if (back) { lineP([[0, top + 0.06], [0, bot - 0.09]], 0.005, 'rgba(36,23,38,.45)'); g.beginPath(); g.ellipse(0, top + 0.01, 0.07, 0.035, 0, 0, Math.PI); g.fillStyle = L.second; g.fill(); }
      else {
        const cx = fx * 0.085, vw = side ? 0.04 : 0.078;
        g.beginPath(); g.moveTo(cx - vw, top + 0.015); g.lineTo(cx + (side ? 0.01 : 0), top + 0.2); g.lineTo(cx + vw + (side ? 0.06 : 0), top + 0.015); g.closePath(); fillInk(g, L.second, thin);
        // tie
        const tx = cx + (side ? 0.035 : 0);
        g.beginPath(); g.moveTo(tx - 0.02, top + 0.035); g.lineTo(tx + 0.02, top + 0.035); g.lineTo(tx + 0.013, top + 0.062); g.lineTo(tx - 0.013, top + 0.062); g.closePath(); fillInk(g, L.accent, 0.006);
        g.beginPath(); g.moveTo(tx - 0.013, top + 0.062); g.lineTo(tx - 0.027, top + 0.19); g.lineTo(tx, top + 0.225); g.lineTo(tx + 0.027, top + 0.19); g.lineTo(tx + 0.013, top + 0.062); g.closePath(); fillInk(g, L.accent, 0.006);
        lineP([[tx - 0.018, top + 0.12], [tx + 0.022, top + 0.1]], 0.006, 'rgba(255,255,255,.35)');
        // lapels + opening + buttons
        lineP([[cx - vw, top + 0.015], [cx - 0.02, top + 0.22]], thin); if (!side) lineP([[cx + vw, top + 0.015], [cx + 0.02, top + 0.22]], thin);
        if (!side) { lineP([[0, top + 0.21], [0, L.apron ? -0.22 : bot - 0.085]], 0.005, 'rgba(36,23,38,.55)'); for (const y of [top + 0.27, top + 0.36]) { g.beginPath(); g.arc(0.012, y, 0.011, 0, 7); fillInk(g, '#d9c9a8', 0.004); } }
        else for (const y of [top + 0.27, top + 0.36]) { g.beginPath(); g.arc(0.115, y, 0.01, 0, 7); fillInk(g, '#d9c9a8', 0.004); }
        if (!side) { g.beginPath(); g.moveTo(-0.13, top + 0.16); g.lineTo(-0.095, top + 0.13); g.lineTo(-0.08, top + 0.16); g.closePath(); fillInk(g, '#f4ead6', 0.004); lineP([[-0.14, top + 0.163], [-0.07, top + 0.163]], 0.005); }
      }
    } else if (L.outfit === 'vest') {
      // cream shirt, mustard sweater vest, bow tie, trousers
      g.fillStyle = L.second; g.fillRect(-0.5, top - 0.1, 1, 0.8);
      band(-0.075, bot + 0.1, L.pants!);
      g.beginPath();
      const nt = L.rcBody && SK.VN ? -SK.VN : top;
      if (L.rcBody) {
        const vt = top - 0.1;
        if (back) g.rect(-0.5, vt, 1, -0.075 - vt);
        else if (side) { g.moveTo(-0.5, vt); g.lineTo(0.13, vt); g.lineTo(0.13, nt + 0.04); g.lineTo(0.06, nt + 0.05); g.lineTo(0.13, nt + 0.2); g.lineTo(0.5, nt + 0.2); g.lineTo(0.5, -0.075); g.lineTo(-0.5, -0.075); g.closePath(); }
        else { g.moveTo(-0.5, vt); g.lineTo(-0.07, vt); g.lineTo(-0.07, nt + 0.01); g.lineTo(0, nt + 0.21); g.lineTo(0.07, nt + 0.01); g.lineTo(0.07, vt); g.lineTo(0.5, vt); g.lineTo(0.5, -0.07); g.lineTo(0.05, -0.07); g.lineTo(0, -0.04); g.lineTo(-0.05, -0.07); g.lineTo(-0.5, -0.07); g.closePath(); }
      }
      else if (back) { g.rect(-0.5, top + 0.06, 1, -0.075 - top - 0.06); }
      else if (side) { g.moveTo(-0.5, top + 0.06); g.lineTo(0.06, top + 0.05); g.lineTo(0.13, top + 0.2); g.lineTo(0.5, top + 0.2); g.lineTo(0.5, -0.075); g.lineTo(-0.5, -0.075); g.closePath(); }
      else { g.moveTo(-0.5, top + 0.06); g.lineTo(-0.07, top + 0.04); g.lineTo(0, top + 0.21); g.lineTo(0.07, top + 0.04); g.lineTo(0.5, top + 0.06); g.lineTo(0.5, -0.07); g.lineTo(0.05, -0.07); g.lineTo(0, -0.04); g.lineTo(-0.05, -0.07); g.lineTo(-0.5, -0.07); g.closePath(); }
      g.fillStyle = L.main; g.fill(); g.lineWidth = thin; g.strokeStyle = INK; g.stroke();
      // knit ribbing
      g.save(); g.clip(); for (let x = -0.3; x < 0.3; x += 0.022) lineP([[x, top], [x, 0]], 0.003, 'rgba(36,23,38,.12)'); g.restore();
      if (!back) {
        const bx = side ? 0.115 : 0;
        if (!side) for (const y of [nt + 0.26, nt + 0.33, nt + 0.4]) { g.beginPath(); g.arc(0, y, 0.009, 0, 7); fillInk(g, '#f4ead6', 0.004); }
        g.beginPath(); g.moveTo(bx, nt + 0.045); g.lineTo(bx - 0.05, nt + 0.02); g.lineTo(bx - 0.05, nt + 0.075); g.closePath(); fillInk(g, L.accent, 0.006);
        g.beginPath(); g.moveTo(bx, nt + 0.045); g.lineTo(bx + 0.05, nt + 0.02); g.lineTo(bx + 0.05, nt + 0.075); g.closePath(); fillInk(g, L.accent, 0.006);
        g.beginPath(); g.arc(bx, nt + 0.047, 0.013, 0, 7); fillInk(g, L.accent, 0.005);
      }
      lineP([[-0.5, -0.06], [0.5, -0.06]], 0.016, '#5a3a24'); g.fillStyle = '#e8c060'; if (!back) g.fillRect((side ? 0.1 : 0) - 0.014, -0.069, 0.028, 0.018);
    } else if (L.outfit === 'overalls') {
      // collar of the work shirt
      if (!back) { g.beginPath(); const cx = side ? 0.09 : 0; g.moveTo(cx - 0.08, top + 0.01); g.lineTo(cx - 0.01, top + 0.07); g.lineTo(cx - 0.05, top + 0.09); g.closePath(); fillInk(g, '#f6eedc', 0.006);
        g.beginPath(); g.moveTo(cx + 0.08, top + 0.01); g.lineTo(cx + 0.01, top + 0.07); g.lineTo(cx + 0.05, top + 0.09); g.closePath(); fillInk(g, '#f6eedc', 0.006);
        for (const y of [top + 0.1, top + 0.15]) { g.beginPath(); g.arc(cx, y, 0.008, 0, 7); fillInk(g, '#fff', 0.004); } }
      // plaid hint
      for (let x = -0.3; x < 0.3; x += 0.06) lineP([[x, top], [x, 0]], 0.006, 'rgba(208,83,47,.22)');
      for (let y = top; y < 0; y += 0.06) lineP([[-0.3, y], [0.3, y]], 0.006, 'rgba(208,83,47,.22)');
      band(-0.17, bot + 0.1, L.second);
      const strap = (x0: number, y0: number, x1: number, y1: number) => { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.lineWidth = 0.05; g.strokeStyle = INK; g.stroke(); g.lineWidth = 0.035; g.strokeStyle = L.second; g.stroke(); };
      if (back) { strap(-0.13, top + 0.02, 0.08, -0.17); strap(0.13, top + 0.02, -0.08, -0.17); }
      else {
        const bx = side ? 0.06 : 0, bw = side ? 0.1 : 0.12;
        strap(bx - bw + 0.02, top + 0.19, side ? -0.06 : -0.14, top + 0.0); if (!side) strap(bx + bw - 0.02, top + 0.19, 0.14, top + 0.0);
        g.beginPath(); g.rect(bx - bw, top + 0.17, bw * 2 + (side ? 0.2 : 0), -0.16 - top - 0.17); fillInk(g, L.second, thin);
        g.beginPath(); g.rect(bx - 0.055, top + 0.23, 0.11, 0.08); g.setLineDash([0.008, 0.007]); g.lineWidth = 0.004; g.strokeStyle = '#e8c060'; g.stroke(); g.setLineDash([]);
        for (const x of side ? [bx - bw + 0.02] : [bx - bw + 0.02, bx + bw - 0.02]) { g.beginPath(); g.arc(x, top + 0.19, 0.014, 0, 7); fillInk(g, L.accent, 0.005); }
        if (!side) lineP([[0, -0.1], [0, bot]], 0.005, 'rgba(36,23,38,.45)');
      }
    } else if (L.outfit === 'dress' || L.outfit === 'gown' || L.outfit === 'bride') {
      const nt = L.rcBody && SK.VN ? -SK.VN : top;
      const isGown = L.outfit === 'gown' || L.outfit === 'bride';
      if (isGown) {
        g.fillStyle = L.outfit === 'bride' ? L.main : L.second;
        g.fillRect(-0.5, top - 0.08, 1, -0.215 - (top - 0.08));
        if (L.outfit === 'gown') {
          if (!back && !side) {
            for (const sgn of [-1, 1]) {
              g.beginPath();
              g.moveTo(sgn * 0.055, top - 0.05);
              g.lineTo(sgn * 0.24, top - 0.05);
              g.lineTo(sgn * 0.24, -0.215);
              g.lineTo(sgn * 0.025, -0.215);
              g.lineTo(sgn * 0.045, nt + 0.14);
              g.closePath();
              fillInk(g, L.main, thin);
            }
          } else if (back) {
            g.fillStyle = L.main; g.fillRect(-0.5, top + 0.02, 1, -0.23 - top);
          }
        }
        if (!back) {
          const cx = side ? 0.065 : 0;
          g.beginPath(); g.moveTo(cx - 0.055, nt + 0.01); g.lineTo(cx + 0.055, nt + 0.01);
          g.lineTo(cx + 0.028, nt + 0.075); g.lineTo(cx - 0.028, nt + 0.075); g.closePath();
          fillInk(g, L.second, 0.006);
          if (L.lace) {
            g.beginPath(); g.ellipse(cx, nt + 0.065, 0.015, 0.019, 0, 0, 7); fillInk(g, L.accent, 0.0045);
          }
        }
      }
      if (L.dots) { g.fillStyle = L.dots; let r = 0; for (let y = isGown ? -0.19 : top + 0.03; y < bot; y += 0.055, r++) for (let x = -0.33 + (r % 2) * 0.0325; x < 0.34; x += 0.065) { g.beginPath(); g.arc(x, y, 0.0085, 0, 7); g.fill(); } }
      // belt
      g.fillStyle = L.accent; g.fillRect(-0.5, -0.215, 1, 0.034); lineP([[-0.5, -0.215], [0.5, -0.215]], 0.006); lineP([[-0.5, -0.181], [0.5, -0.181]], 0.006);
      if (!back) { g.beginPath(); g.rect((side ? 0.1 : 0) - 0.022, -0.222, 0.044, 0.046); fillInk(g, '#f2e3c0', 0.005); }
      else { g.beginPath(); g.ellipse(-0.035, -0.2, 0.035, 0.02, 0.3, 0, 7); fillInk(g, L.accent, 0.005); g.beginPath(); g.ellipse(0.035, -0.2, 0.035, 0.02, -0.3, 0, 7); fillInk(g, L.accent, 0.005); }
      // skirt pleats + hem
      for (const x of [-0.12, -0.04, 0.04, 0.12]) lineP([[x * 0.8, -0.16], [x * 1.25, bot - 0.02]], 0.004, 'rgba(36,23,38,.28)');
      g.beginPath(); for (let x = -0.3; x <= 0.3; x += 0.03) g.lineTo(x, bot - 0.04 + Math.sin(x * 100) * 0.006); g.lineWidth = 0.005; g.strokeStyle = 'rgba(36,23,38,.4)'; g.stroke();
      if (!isGown) {
        if (!back) {
          const cx = side ? 0.08 : 0;
          const petal = (s: number) => { g.beginPath(); g.moveTo(cx, top + 0.03); g.quadraticCurveTo(cx + s * 0.1, top + 0.0, cx + s * 0.11, top + 0.055); g.quadraticCurveTo(cx + s * 0.07, top + 0.11, cx, top + 0.06); g.closePath(); fillInk(g, L.second, 0.0065);
            if (L.lace) { for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(cx + s * (0.02 + k * 0.026), top + 0.085 - k * 0.006, 0.011, 0, Math.PI); g.lineWidth = 0.004; g.strokeStyle = INK; g.stroke(); } } };
          if (!side) petal(-1); petal(1);
          if (L.lace) { g.beginPath(); g.ellipse(cx + (side ? 0.03 : 0), top + 0.11, 0.022, 0.028, 0, 0, 7); fillInk(g, L.accent, 0.005); g.beginPath(); g.ellipse(cx + (side ? 0.03 : 0), top + 0.11, 0.011, 0.015, 0, 0, 7); g.fillStyle = '#fff6e0'; g.fill(); }
          else for (const y of [top + 0.13, top + 0.19, top + 0.25]) { g.beginPath(); g.arc(cx + (side ? 0.04 : 0), y, 0.009, 0, 7); fillInk(g, L.second, 0.004); }
        } else { g.beginPath(); g.ellipse(0, top + 0.02, 0.09, 0.04, 0, 0, Math.PI); fillInk(g, L.second, 0.006); }
      }
      if (L.pin && !back) {
        const px = side ? 0.075 : -0.078, py = nt + 0.105;
        g.beginPath(); g.arc(px, py, 0.027, 0, 7); fillInk(g, '#e5b84c', 0.0045);
        g.beginPath(); g.arc(px, py, 0.019, 0, 7); g.fillStyle = '#b42220'; g.fill();
        g.beginPath(); g.rect(px - 0.011, py - 0.003, 0.022, 0.006); g.fillStyle = '#f2e4c8'; g.fill();
      }
    } else if (L.outfit === 'kid') {
      // striped shirt, shorts, suspenders
      for (let y = top + 0.04; y < -0.1; y += 0.07) { g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(-0.5, y, 1, 0.025); }
      band(-0.12, bot + 0.1, L.second);
      const sus = (x0: number, x1: number) => { g.beginPath(); g.moveTo(x0, top); g.lineTo(x1, -0.12); g.lineWidth = 0.032; g.strokeStyle = INK; g.stroke(); g.lineWidth = 0.02; g.strokeStyle = L.accent; g.stroke(); };
      if (back) { sus(-0.12, 0.08); sus(0.12, -0.08); }
      else if (side) sus(0.0, 0.07);
      else { sus(-0.1, -0.085); sus(0.1, 0.085); for (const x of [-0.085, 0.085]) { g.beginPath(); g.arc(x, -0.12, 0.012, 0, 7); fillInk(g, '#f2e3c0', 0.004); } }
    } else if (L.outfit === 'military') {
      band(-0.075, bot + 0.1, L.pants!);
      if (!side && !back) lineP([[0, -0.07], [0, bot]], 0.005, 'rgba(36,23,38,.45)');
      const nt = L.rcBody && SK.VN ? -SK.VN : top;
      g.fillStyle = L.accent; g.fillRect(-0.5, top - 0.06, 1, 0.12);
      lineP([[-0.5, top + 0.06], [0.5, top + 0.06]], 0.006);
      const strap = (x0: number, y0: number, x1: number, y1: number) => { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.lineWidth = 0.044; g.strokeStyle = INK; g.stroke(); g.lineWidth = 0.03; g.strokeStyle = L.second; g.stroke(); };
      if (back) {
        strap(-0.14, top + 0.03, 0.12, -0.09); strap(0.14, top + 0.03, -0.12, -0.09);
        lineP([[0, top + 0.06], [0, -0.08]], 0.005, 'rgba(36,23,38,.5)');
      } else if (side) {
        strap(-0.02, top + 0.03, 0.13, -0.09);
        for (const y of [nt + 0.09, nt + 0.18, nt + 0.27]) { g.beginPath(); g.arc(0.115, y, 0.01, 0, 7); fillInk(g, '#e0b24a', 0.004); }
      } else {
        strap(-0.14, top + 0.03, 0.14, -0.09); strap(0.14, top + 0.03, -0.14, -0.09);
        g.beginPath(); g.arc(0, (top + 0.03 - 0.09) * 0.5, 0.026, 0, 7); fillInk(g, '#e0b24a', 0.006);
        for (const y of [nt + 0.1, nt + 0.24, nt + 0.31]) { g.beginPath(); g.arc(0, y, 0.009, 0, 7); fillInk(g, '#e0b24a', 0.004); }
      }
      lineP([[-0.5, -0.08], [0.5, -0.08]], 0.022, '#2a1f1a');
      if (!back) { const bx = side ? 0.1 : 0; g.beginPath(); g.rect(bx - 0.024, -0.094, 0.048, 0.028); fillInk(g, '#e0b24a', 0.005); }
    } else if (L.outfit === 'chef') {
      band(-0.075, bot + 0.1, L.pants!);
      const nt = L.rcBody && SK.VN ? -SK.VN : top;
      if (!back) {
        const cx = fx * 0.09;
        g.beginPath(); g.moveTo(cx - 0.06, top); g.lineTo(cx + 0.06, top); g.lineTo(cx + (side ? 0.05 : 0.02), nt + 0.1); g.lineTo(cx - 0.02, nt + 0.1); g.closePath(); fillInk(g, L.second, 0.006);
        if (!side) {
          lineP([[0.02, nt + 0.09], [0.02, -0.12]], 0.005, 'rgba(36,23,38,.45)');
          for (const sx of [-0.045, 0.055]) for (const y of [nt + 0.14, nt + 0.22]) { g.beginPath(); g.arc(sx, y, 0.009, 0, 7); fillInk(g, L.accent, 0.004); }
        } else {
          for (const y of [nt + 0.14, nt + 0.22]) { g.beginPath(); g.arc(0.11, y, 0.009, 0, 7); fillInk(g, L.accent, 0.004); }
        }
      }
      if (back) {
        lineP([[-0.3, -0.12], [0.3, -0.12]], 0.02, '#efe4cc'); lineP([[-0.3, -0.13], [0.3, -0.13]], 0.004); lineP([[-0.3, -0.11], [0.3, -0.11]], 0.004);
      } else {
        g.beginPath();
        if (side) { g.moveTo(-0.01, -0.12); g.lineTo(0.32, -0.12); g.lineTo(0.32, bot + 0.02); g.lineTo(0.0, bot + 0.02); g.closePath(); }
        else { g.moveTo(-0.16, -0.12); g.lineTo(0.16, -0.12); g.lineTo(0.18, bot - 0.005); g.quadraticCurveTo(0, bot + 0.01, -0.18, bot - 0.005); g.closePath(); }
        g.fillStyle = '#efe4cc'; g.fill(); g.lineWidth = thin; g.strokeStyle = INK; g.stroke();
        lineP([[-0.35, -0.12], [0.35, -0.12]], 0.018, '#d8ccb2'); lineP([[-0.35, -0.13], [0.35, -0.13]], 0.004); lineP([[-0.35, -0.11], [0.35, -0.11]], 0.004);
      }
    } else if (L.outfit === 'sweater') {
      band(-0.085, bot + 0.1, L.pants!);
      band(bot - 0.028, bot + 0.05, '#685949');
      if (!side && !back) lineP([[0, -0.085], [0, bot]], 0.005, 'rgba(36,23,38,.45)');
      for (let x = -0.28; x <= 0.28; x += 0.036) lineP([[x, top], [x, -0.085]], 0.0045, 'rgba(20,28,38,.28)');
      for (let x = -0.26; x <= 0.26; x += 0.072) for (let y = top + 0.09; y < -0.12; y += 0.075) {
        lineP([[x - 0.014, y], [x + 0.014, y + 0.032]], 0.004, 'rgba(220,228,236,.18)');
        lineP([[x + 0.014, y], [x - 0.014, y + 0.032]], 0.004, 'rgba(220,228,236,.18)');
      }
      g.fillStyle = L.second; g.fillRect(-0.5, top - 0.06, 1, 0.11);
      lineP([[-0.5, top + 0.05], [0.5, top + 0.05]], 0.006);
      lineP([[-0.5, -0.085], [0.5, -0.085]], 0.018, '#28394c');
      if (!back) {
        const px = side ? 0.06 : 0.02;
        g.beginPath(); g.moveTo(px, -0.085); g.quadraticCurveTo(px + 0.06, -0.02, px + 0.12, -0.07);
        g.lineWidth = 0.0065; g.strokeStyle = '#d4a644'; g.stroke();
      }
    }
    g.restore();
    celBand(g, P, gloss < 0 ? -0.035 : 0.035, -0.02);
    if (gloss) {
      const N = 48, side0 = gloss > 0 ? pts.slice(0, N + 1) : pts.slice(pts.length - N - 1).reverse(), seg: Pt[] = [];
      for (let i = Math.round(N * 0.12); i <= Math.round(N * 0.88); i++) seg.push([side0[i][0] - gloss * 0.014, side0[i][1]]);
      rawInk++; g.save(); g.lineCap = 'round'; g.filter = 'blur(3px)';
      g.beginPath(); g.moveTo(...seg[0]); for (const q of seg.slice(1)) g.lineTo(...q); g.lineWidth = 0.009; g.strokeStyle = 'rgba(255,255,255,0.22)'; g.stroke();
      g.restore(); rawInk--;
    }
    const prevMax = INK_W.max;
    INK_W.max = who === 'tech' ? 1.75 : prevMax;
    try { g.beginPath(); P(); inkS(g); } finally { INK_W.max = prevMax; }
  });
}

// ---------- head (anchor = head centre); hair painted into the head texture ----------
function hairFront(g: G, L: Look, rx: number, ry: number) {
  const st = L.hairStyle, col = L.hair;
  g.beginPath(); hairFront2(g, L, rx, ry); g.fillStyle = col; g.fill();
  const P = () => hairFront2(g, L, rx, ry);
  dynBand(g, P, 0.03, 0.02, '#c9bccc'); g.beginPath(); P(); inkS(g);   // FACE-AGENT: dynBand()
  // strands (clipped to hair silhouette so strokes never poke into the forehead)
  g.save(); g.beginPath(); P(); g.clip();
  g.lineWidth = 0.0055; g.strokeStyle = 'rgba(36,23,38,.55)';
  const SC = 'rgba(36,23,38,.55)';   // SHAPE: strands are tapered brush strokes that follow the swoop
  if (st === 'part' || st === 'slick' || st === 'kid') { brush(g, [-rx * 0.26, -ry * 0.86], [rx * 0.25, -ry * 0.82], [rx * 0.62, -ry * 0.48], 0.002, 0.009, 0.001, SC); brush(g, [-rx * 0.05, -ry * 1.0], [rx * 0.5, -ry * 0.92], [rx * 0.86, -ry * 0.55], 0.002, 0.007, 0.001, SC); }
  if (st === 'slick') { g.beginPath(); g.moveTo(-rx * 0.5, -ry * 0.85); g.quadraticCurveTo(0, -ry * 1.05, rx * 0.5, -ry * 0.88); g.lineWidth = 0.012; g.strokeStyle = 'rgba(255,255,255,.35)'; g.stroke(); }
  if (st === 'bob' || st === 'wave' || st === 'bun') { brush(g, [rx * 0.22, -ry * 0.82], [-rx * 0.35, -ry * 0.75], [-rx * 0.85, -ry * 0.2], 0.002, 0.008, 0.001, SC); brush(g, [rx * 0.32, -ry * 0.8], [rx * 0.8, -ry * 0.7], [rx * 0.98, -ry * 0.15], 0.002, 0.007, 0.001, SC); }
  g.restore();
  if (st === 'wave') { g.lineWidth = 0.007; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * rx * 1.05, -ry * 0.1); g.quadraticCurveTo(s * rx * 0.92, ry * 0.05, s * rx * 1.08, ry * 0.2); g.quadraticCurveTo(s * rx * 1.2, ry * 0.32, s * rx * 1.0, ry * 0.45); g.stroke(); } }
  if (st === 'kid') { for (const [x, a] of [[-0.3, -0.5], [0.0, 0], [0.32, 0.5]]) { g.save(); g.translate(rx * x, -ry * 1.04); g.rotate(a); g.beginPath(); g.moveTo(-0.025, 0.02); g.lineTo(0.0, -0.05); g.lineTo(0.025, 0.02); g.closePath(); fillInk(g, col, 0.009); g.restore(); } }
}
// path-only twin of hairFront (for the cel band + outline)
function hairFront2(g: G, L: Look, rx: number, ry: number) {
  const st = L.hairStyle;
  if (st === 'bob' || st === 'wave') {
    g.moveTo(-rx * 1.14, ry * 0.5); g.quadraticCurveTo(-rx * 1.24, -ry * 0.2, -rx * 1.06, -ry * 0.25);
    g.ellipse(0, -ry * 0.1, rx * 1.08, ry * 1.02, 0, Math.PI * 1.03, Math.PI * 1.97);
    g.quadraticCurveTo(rx * 1.24, -ry * 0.2, rx * 1.14, ry * 0.5); g.lineTo(rx * 1.24, ry * 0.66); g.quadraticCurveTo(rx * 0.98, ry * 0.6, rx * 0.8, ry * 0.46);
    g.quadraticCurveTo(rx * 0.84, -ry * 0.05, rx * 0.6, -ry * 0.48); g.lineTo(rx * 0.28, -ry * 0.74);   // SHAPE: side part notch + swept bang
    g.quadraticCurveTo(-rx * 0.1, -ry * 0.36, -rx * 0.68, -ry * 0.28); g.quadraticCurveTo(-rx * 0.86, -ry * 0.05, -rx * 0.8, ry * 0.46);
    g.quadraticCurveTo(-rx * 0.98, ry * 0.6, -rx * 1.24, ry * 0.66); g.lineTo(-rx * 1.14, ry * 0.5);
  } else if (st === 'bun') {
    g.moveTo(-rx * 1.08, ry * 0.02); g.ellipse(0, -ry * 0.05, rx * 1.1, ry * 1.06, 0, Math.PI * 1.0, Math.PI * 2.0);
    g.lineTo(rx * 1.06, -ry * 0.08);
    g.quadraticCurveTo(rx * 0.96, -ry * 0.46, rx * 0.46, -ry * 0.53); g.quadraticCurveTo(rx * 0.14, -ry * 0.58, 0, -ry * 0.74);
    g.quadraticCurveTo(-rx * 0.14, -ry * 0.58, -rx * 0.46, -ry * 0.53); g.quadraticCurveTo(-rx * 0.96, -ry * 0.46, -rx * 1.08, ry * 0.02);
  } else {
    // SHAPE: off-centre parting (x = -0.3 rx) with a sharp notch, a fringe that swoops to a pointed lock at the right temple,
    // a short pointed lock left of the part and pointed sideburns (was a symmetric rounded scallop)
    // FACES: under a hat the sides stop high (short pointed sideburn) -> no "wig / ear-muff" flaps below the brim
    const hi = st === 'slick' ? 0.08 : L.hat ? 0.24 : L.rcFace ? 0.16 : 0, k = st === 'kid' ? 1.06 : 1.03;
    g.moveTo(-rx * 1.0, ry * (0.06 - hi)); g.lineTo(-rx * k, -ry * 0.08); g.ellipse(0, -ry * 0.08, rx * k, ry * k, 0, Math.PI * 1.0, Math.PI * 2.0);
    g.lineTo(rx * 0.99, ry * (0.04 - hi)); g.quadraticCurveTo(rx * 0.9, -ry * (0.2 + hi), rx * 0.8, -ry * (0.36 + hi));
    g.quadraticCurveTo(rx * 0.35, -ry * (0.34 + hi), -rx * 0.14, -ry * (0.6 + hi));
    g.lineTo(-rx * 0.3, -ry * (0.76 + hi));
    g.quadraticCurveTo(-rx * 0.4, -ry * (0.6 + hi), -rx * 0.52, -ry * (0.47 + hi));
    g.quadraticCurveTo(-rx * 0.66, -ry * (0.62 + hi), -rx * 0.84, -ry * (0.5 + hi));
    g.quadraticCurveTo(-rx * 0.92, -ry * (0.25 + hi), -rx * 1.0, ry * (0.06 - hi));
  }
  g.closePath();
}
/** side view: hair covers top + back (face points +x); back view: hair covers everything but the nape */
function hairSideBack(g: G, L: Look, rx: number, ry: number, view: View) {
  const P = () => {
    if (view === 'back') {
      if (L.hairStyle === 'bob' || L.hairStyle === 'wave') { g.moveTo(-rx * 1.14, ry * 0.5); g.ellipse(0, -ry * 0.08, rx * 1.12, ry * 1.04, 0, Math.PI * 0.85, Math.PI * 2.15); g.lineTo(rx * 0.5, ry * 0.42); g.lineTo(0, ry * 0.56); g.lineTo(-rx * 0.5, ry * 0.42); g.closePath(); }
      else { // FACES: RC back of head = white ball under a dark hair CAP: lower edge at ear height with a pointed nape, crown whorl
        const lo = L.hat ? 0.36 : 0.4;   // rounded hairline below the equator, short point at the nape (no up-notch -> no "mask")
        g.moveTo(-rx * 1.0, ry * lo); g.ellipse(0, -ry * 0.04, rx * 1.04, ry * 1.0, 0, Math.PI * 0.97, Math.PI * 2.03);
        g.quadraticCurveTo(rx * 0.6, ry * (lo + 0.24), rx * 0.12, ry * (lo + 0.3)); g.lineTo(0, ry * (lo + 0.38)); g.lineTo(-rx * 0.12, ry * (lo + 0.3));
        g.quadraticCurveTo(-rx * 0.6, ry * (lo + 0.24), -rx * 1.0, ry * lo); }
    } else {
      const long = L.hairStyle === 'bob' || L.hairStyle === 'wave';
      g.moveTo(rx * 0.55, -ry * 0.82);
      g.quadraticCurveTo(rx * 0.1, -ry * 0.45, -rx * 0.12, -ry * 0.2);
      g.quadraticCurveTo(-rx * 0.3, long ? ry * 0.3 : ry * 0.05, long ? -rx * 0.3 : -rx * 0.45, long ? ry * 0.7 : ry * 0.6);
      if (long) g.quadraticCurveTo(-rx * 1.1, ry * 0.75, -rx * 1.07, 0);
      else { g.lineTo(-rx * 0.86, ry * 0.56); g.quadraticCurveTo(-rx * 1.02, ry * 0.3, -rx * 1.07, 0); }   // SHAPE: pointed nape
      g.ellipse(0, -ry * 0.04, rx * 1.07, ry * 1.04, 0, Math.PI, Math.PI * 1.72);
      g.lineTo(rx * 0.9, -ry * 0.6); g.quadraticCurveTo(rx * 0.7, -ry * 0.72, rx * 0.55, -ry * 0.82);   // SHAPE: forelock tip
    }
    g.closePath();
  };
  g.beginPath(); P(); g.fillStyle = L.hair; g.fill(); dynBand(g, P, 0.03, 0.02, '#c9bccc'); g.beginPath(); P(); inkS(g);   // FACE-AGENT: dynBand()
  g.lineWidth = 0.0055; g.strokeStyle = 'rgba(36,23,38,.5)';
  if (view === 'back') { brush(g, [rx * 0.05, -ry * 0.75], [-rx * 0.2, -ry * 0.55], [-rx * 0.1, -ry * 0.3], 0.002, 0.008, 0.001, 'rgba(255,255,255,.22)'); return; }   // FACES: parting/whorl highlight
  g.beginPath(); g.moveTo(-rx * 0.2, -ry * 0.8); g.quadraticCurveTo(-rx * 0.7, -ry * 0.6, -rx * 0.8, -ry * 0.1); g.stroke();
}
type HairVol = {V: number; c: number; side: number; n: number; L: number; tip: number; spike: boolean; fringe: 'part' | 'quiff' | 'bangs'};
const HAIR_VOL: Record<NonNullable<Look['rcHair']>, HairVol> = {
  swoop: {V: 0.22, c: 0.60, side: 0.045, n: 5, L: 0.042, tip: 0.78, spike: false, fringe: 'part'},
  quiff: {V: 0.31, c: 0.56, side: 0.035, n: 4, L: 0.038, tip: 0.70, spike: false, fringe: 'quiff'},
  tousled: {V: 0.20, c: 0.52, side: 0.055, n: 7, L: 0.064, tip: 0.56, spike: true, fringe: 'bangs'},
};
const mixHex = (a: string, b: string, t: number) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
function volHair(g: G, L: Look, view: View, rx: number, ry: number, hp: Pt[]) {
  const H = HAIR_VOL[L.rcHair!], hi = 0.16, PI = Math.PI;
  const angs = hp.map(([x, y]) => Math.atan2(y, x));
  const radAt = (t: number) => { let best = 0, bd = 9; for (let i = 0; i < hp.length; i++) { let d = Math.abs(angs[i] - t) % 6.283; if (d > PI) d = 6.283 - d; if (d < bd) { bd = d; best = i; } } return Math.hypot(hp[best][0], hp[best][1]); };
  const [t0, t1] = view === 'front' ? [PI + 0.12, 2 * PI - 0.12] : view === 'side' ? [2 * PI - 0.85, PI - 0.8] : [PI - 0.35, 2 * PI + 0.35];
  const c = view === 'front' ? H.c : view === 'side' ? 0.3 : 0.5, V = view === 'back' ? H.V * 0.7 : H.V;
  const uPart = view === 'front' ? (3 * PI / 2 - 0.3 - t0) / (t1 - t0) : -1;
  const lean = (u: number) => view === 'front' ? (u < uPart ? -1 : 1) : view === 'side' ? 1 : (u < 0.5 ? -1 : 1);
  const nape = (u: number) => view === 'side' ? 1 - 0.65 * u * u : 1;
  const vol = (u: number) => { const w = u < c ? 0.5 * u / c : 0.5 + 0.5 * (u - c) / (1 - c); return (H.side + (V - H.side) * Math.pow(Math.sin(PI * w), 0.7)) * nape(u); };
  const lock = (u: number) => { const k = u * H.n, f = k - Math.floor(k), t = lean(u) > 0 ? f : 1 - f;
    if (H.spike) return nape(u) * Math.pow(Math.max(0, 1 - Math.abs(t - H.tip) / Math.max(H.tip, 1 - H.tip)), 1.8);
    return t < H.tip ? Math.pow(Math.sin(PI / 2 * t / H.tip), 0.6) : Math.cos(PI / 2 * (t - H.tip) / (1 - H.tip)); };
  const N = 160, edge = (u: number, k = 1): Pt => { const t = t0 + (t1 - t0) * u, r = radAt(t) * (1 + k * (vol(u) + H.L * lock(u) * Math.min(1, Math.min(u, 1 - u) * 8))); return [Math.cos(t) * r, Math.sin(t) * r]; };
  const inner = () => {
    if (view === 'front') {
      if (H.fringe === 'quiff') { const q = 0.3;
        g.lineTo(rx * 0.99, -ry * 0.1); g.quadraticCurveTo(rx * 0.92, -ry * (0.3 + q * 0.5), rx * 0.62, -ry * (0.45 + q));
        g.quadraticCurveTo(rx * 0.05, -ry * (0.62 + q), -rx * 0.55, -ry * (0.45 + q)); g.quadraticCurveTo(-rx * 0.92, -ry * (0.3 + q * 0.5), -rx * 0.99, -ry * 0.1);
      } else if (H.fringe === 'bangs') {
        g.lineTo(rx * 0.99, -ry * 0.1); g.quadraticCurveTo(rx * 0.9, -ry * 0.3, rx * 0.78, -ry * 0.46);
        for (const [x, y] of [[0.6, 0.68], [0.44, 0.46], [0.24, 0.7], [0.04, 0.47], [-0.18, 0.7], [-0.38, 0.48], [-0.58, 0.68], [-0.76, 0.5]]) g.lineTo(rx * x, -ry * y);
        g.quadraticCurveTo(-rx * 0.9, -ry * 0.3, -rx * 0.99, -ry * 0.1);
      } else {
        g.lineTo(rx * 0.99, ry * (0.04 - hi)); g.quadraticCurveTo(rx * 0.9, -ry * (0.2 + hi), rx * 0.8, -ry * (0.36 + hi));
        g.quadraticCurveTo(rx * 0.35, -ry * (0.34 + hi), -rx * 0.14, -ry * (0.6 + hi)); g.lineTo(-rx * 0.3, -ry * (0.76 + hi));
        g.quadraticCurveTo(-rx * 0.4, -ry * (0.6 + hi), -rx * 0.52, -ry * (0.47 + hi)); g.quadraticCurveTo(-rx * 0.66, -ry * (0.62 + hi), -rx * 0.84, -ry * (0.5 + hi));
        g.quadraticCurveTo(-rx * 0.92, -ry * (0.25 + hi), -rx * 1.0, ry * (0.06 - hi));
      }
    } else if (view === 'side') {
      if (L.rcNoEar) {
        g.quadraticCurveTo(-rx * 0.5, ry * 0.5, -rx * 0.28, ry * 0.42); g.quadraticCurveTo(-rx * 0.2, 0, -rx * 0.05, -ry * 0.32);
        g.quadraticCurveTo(rx * 0.25, -ry * 0.48, rx * 0.62, -ry * 0.5);
      } else {
        g.quadraticCurveTo(-rx * 0.55, ry * 0.62, -rx * 0.42, ry * 0.3); g.quadraticCurveTo(-rx * 0.4, -ry * 0.1, -rx * 0.18, -ry * 0.12);
        g.quadraticCurveTo(0, -ry * 0.1, rx * 0.02, ry * 0.2); g.lineTo(rx * 0.12, ry * 0.12);
        g.quadraticCurveTo(rx * 0.22, -ry * 0.35, rx * 0.62, -ry * 0.5);
      }
      if (H.fringe === 'quiff') g.lineTo(rx * 1.12, -ry * 0.82); else if (H.fringe === 'bangs') { g.lineTo(rx * 0.9, -ry * 0.48); g.lineTo(rx * 0.86, -ry * 0.62); g.lineTo(rx * 1.0, -ry * 0.6); } else g.lineTo(rx * 1.02, -ry * 0.52);
    } else {
      g.quadraticCurveTo(rx * 0.6, ry * 0.64, rx * 0.12, ry * 0.7); g.lineTo(0, ry * 0.78); g.lineTo(-rx * 0.12, ry * 0.7); g.quadraticCurveTo(-rx * 0.6, ry * 0.64, ...edge(0));
    }
  };
  const P = () => { g.moveTo(...edge(0)); for (let i = 1; i <= N; i++) g.lineTo(...edge(i / N)); inner(); g.closePath(); };
  const HC = L.hair, sheen = mixHex(HC, '#e4d6f0', 0.5);
  g.save(); g.beginPath(); poly(g, hp); g.clip(); g.globalCompositeOperation = 'multiply'; g.filter = 'blur(7px)';
  g.translate(0.004, 0.022); g.beginPath(); P(); g.fillStyle = '#b4a4c2'; g.fill(); g.restore();
  g.beginPath(); P(); g.fillStyle = HC; g.fill();
  g.save(); g.beginPath(); P(); g.clip(); g.filter = 'blur(4px)'; g.globalAlpha = 0.6;
  g.beginPath(); P(); g.translate(-0.018, 0.024); P(); g.translate(0.018, -0.024); g.fillStyle = sheen; g.fill('evenodd'); g.restore();
  const org: Pt = view === 'front' ? (H.fringe === 'part' ? [-rx * 0.3, -ry * (0.76 + hi)] : [rx * 0.05, -ry * 0.85]) : view === 'side' ? [-rx * 0.15, -ry * 0.78] : [0, -ry * 0.5];
  const along = (a: Pt, b: Pt, k: number): Pt => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  g.save(); g.beginPath(); P(); g.clip();
  for (let j = 1; j < H.n; j++) { const u = j / H.n, d = edge(u, 0.9), s = along(org, d, 0.3), m = along(org, d, 0.66), l = lean(u) * 0.025;
    brush(g, s, [m[0] - (d[1] - org[1]) * l, m[1] + (d[0] - org[0]) * l], d, 0.001, 0.0065, 0.002, 'rgba(14,8,16,.75)'); }
  g.globalAlpha = 0.45;
  for (let j = 0; j < H.n; j++) { const u = (j + 0.5) / H.n, d = edge(u, 0.75), s = along(org, d, 0.45), m = along(org, d, 0.75);
    brush(g, s, m, d, 0.001, 0.005, 0.001, sheen); }
  g.globalAlpha = 0.5;
  for (const [a, b] of view === 'back' ? [[0.3, 0.45], [0.55, 0.7]] : [[0.22, 0.36], [0.42, 0.58], [0.64, 0.76]]) brush(g, edge(a, 0.55), edge((a + b) / 2, 0.62), edge(b, 0.55), 0.002, 0.011, 0.002, sheen);
  g.restore();
  g.beginPath(); P(); inkS(g);
}
export function headTex(who: Who, view: View, flush = 0, flushCol = '#d92626'): PartTex {
  const L = LOOKS[who], k = L.headK ?? 1, rx = SK.RX * k, ry = SK.RY * k;
  const qf = Math.round(Math.max(0, Math.min(1, flush)) * 12) / 12;
  const fKey = qf > 0 ? `:f${qf.toFixed(2)}:${flushCol}` : '';
  return mk(`head:${who}:${view}${fKey}`, rx * 2.8, ry * 3.0, rx * 1.4, ry * 1.6, 1150, (g) => {
    const paintFlush = (P: () => void) => {
      if (qf <= 0) return;
      g.save(); g.beginPath(); P(); g.clip();
      const yLine = ry * (1.06 - 2.18 * qf);
      const gr = g.createLinearGradient(0, yLine, 0, ry * 1.15);
      gr.addColorStop(0, flushCol);
      gr.addColorStop(1, mixHex(flushCol, '#6b0c12', 0.38));
      g.beginPath();
      g.moveTo(-rx * 1.3, ry * 1.3);
      g.lineTo(-rx * 1.3, yLine);
      for (let x = -rx * 1.25; x <= rx * 1.25; x += rx * 0.12) {
        g.lineTo(x, yLine + 0.014 * Math.sin(x * 16 + qf * 5.0));
      }
      g.lineTo(rx * 1.3, yLine);
      g.lineTo(rx * 1.3, ry * 1.3);
      g.closePath();
      g.fillStyle = gr;
      g.fill();
      g.beginPath();
      for (let x = -rx * 1.25; x <= rx * 1.25; x += rx * 0.12) {
        const yw = yLine + 0.014 * Math.sin(x * 16 + qf * 5.0) + 0.005;
        if (x === -rx * 1.25) g.moveTo(x, yw); else g.lineTo(x, yw);
      }
      g.lineWidth = 0.008;
      g.strokeStyle = 'rgba(255,215,215,0.45)';
      g.stroke();
      g.restore();
    };
    // hair behind the head (bun, bob volume)
    if (L.hairStyle === 'bun') { const bx = view === 'side' ? -rx * 0.75 : 0, by = view === 'side' ? -ry * 0.75 : -ry * 1.02; g.beginPath(); g.arc(bx, by, 0.075 * k, 0, 7); fillInk(g, L.hair);
      g.beginPath(); g.arc(bx, by, 0.045 * k, 0.5, 2.6); g.lineWidth = 0.005; g.strokeStyle = 'rgba(36,23,38,.5)'; g.stroke(); }
    if (L.rcHead) {
      const hp = headPtsRC(who, view, rx, ry), P = () => poly(g, hp);
      g.beginPath(); P(); g.fillStyle = FACE; g.fill();
      paintFlush(P);
      if (who === 'tech') {
        g.save(); g.beginPath(); P(); g.clip();
        // Soft fading shadow on back side (-x) + subtle warm luminous glow on lit facing side (+x)
        const sgr = g.createLinearGradient(rx * 1.05, -ry * 0.2, -rx * 1.05, ry * 0.35);
        sgr.addColorStop(0.0, 'rgba(255,250,235,0.48)');
        sgr.addColorStop(0.22, 'rgba(255,252,244,0.0)');
        sgr.addColorStop(0.68, 'rgba(42,56,82,0.06)');
        sgr.addColorStop(1.0, 'rgba(34,46,72,0.26)');
        g.fillStyle = sgr; g.fillRect(-rx * 1.3, -ry * 1.3, rx * 2.6, ry * 2.6);
        // Subtle glowing rim stroke along the light-facing edge
        g.beginPath(); g.arc(0, 0, rx * 0.94, -0.75, 0.75);
        g.lineWidth = 0.018; g.strokeStyle = 'rgba(255,248,225,0.55)'; g.stroke();
        g.restore();
      } else {
        dynBand(g, P, FACE_SH.dx * k, FACE_SH.dy * k, FACE_SH.col);
      }
      if (!L.rcHair) {
        const sw = SHAPES[who].w, sh2 = SHAPES[who].h;
        inkSil = (x, y) => { const r = Math.hypot(x / (rx * sw), y / (ry * sh2)); return Math.min(L.hat ? 0.3 : 1, Math.max(0, (r - 0.9) / 0.1)); };
        g.save(); g.beginPath(); P(); g.clip();
        try { if (who !== 'tech') { if (view === 'front') hairFront(g, L, rx, ry); else hairSideBack(g, L, rx, ry, view); } } finally { inkSil = null; }
        g.restore();
      }
      inkRing(g, hp, who);
      if (L.rcHair) volHair(g, L, view, rx, ry, hp);
      if (view === 'side' && !L.rcNoEar) { g.beginPath(); ell(g, -rx * 0.18, ry * 0.12, 0.03 * k, 0.042 * k); fillInk(g, L.skin, 0.009); g.beginPath(); g.arc(-rx * 0.18, ry * 0.12, 0.016 * k, -1.2, 1.2); g.lineWidth = 0.005; g.stroke(); }
      if (view === 'back') { g.beginPath(); g.moveTo(-0.05, ry * 0.86); g.quadraticCurveTo(0, ry * 0.68, 0.05, ry * 0.75); g.lineWidth = 0.005; g.strokeStyle = 'rgba(36,23,38,.4)'; g.stroke(); }
      return;
    }
    const hp = headPts(who, view, rx, ry), P = () => poly(g, hp);
    inkUnder(g, P);
    g.beginPath(); P(); g.fillStyle = FACE; g.fill();   // FACES: near-white ball for everybody
    paintFlush(P);
    // SHADE v10: real light side / shadow side on the face (light from upper-right, same as body cel bands + ink weight)
    dynBand(g, P, FACE_SH.dx * k, FACE_SH.dy * k, FACE_SH.col);   // FACE-AGENT: off (dynamic face light)
    // FACE-AGENT: v10 brim band off (real brim shadow in the shader)
    if (!FACE_DYN && L.hat && view !== 'back' && FACE_SH.brim > 0) { g.save(); g.beginPath(); P(); g.clip(); g.globalCompositeOperation = 'multiply'; g.beginPath();
      g.moveTo(-rx * 1.2, -ry * 1.2); g.lineTo(rx * 1.2, -ry * 1.2); g.lineTo(rx * 1.2, -ry * FACE_SH.brim + ry * 0.06); g.quadraticCurveTo(0, -ry * FACE_SH.brim - ry * 0.05, -rx * 1.2, -ry * FACE_SH.brim + ry * 0.1); g.closePath();
      g.fillStyle = FACE_SH.col; g.fill(); g.restore(); }   // SHADE v10: hat-brim shadow across the forehead
    g.beginPath(); P(); inkS(g);
    { const sw = SHAPES[who].w, sh2 = SHAPES[who].h;   // LINE-AGENT: hair edges inside the head ball are interior lines (thin, no drop)
      inkSil = (x, y) => { const r = Math.hypot(x / (rx * sw), y / (ry * sh2)); return Math.min(L.hat ? 0.3 : 1, Math.max(0, (r - 0.9) / 0.1)); };   // v12: hair under a hat = thin even line (no black blob at the temple)
      try { if (view === 'front') hairFront(g, L, rx, ry);
      else hairSideBack(g, L, rx, ry, view); } finally { inkSil = null; } }
    if (view === 'side') { g.beginPath(); ell(g, -rx * 0.18, ry * 0.12, 0.03 * k, 0.042 * k); fillInk(g, L.skin, 0.009); g.beginPath(); g.arc(-rx * 0.18, ry * 0.12, 0.016 * k, -1.2, 1.2); g.lineWidth = 0.005; g.stroke(); }
    if (view === 'back' && L.hairStyle !== 'bob' && L.hairStyle !== 'wave') for (const sx of [-1, 1]) { g.beginPath(); ell(g, sx * rx * 1.0, ry * 0.12, 0.028 * k, 0.04 * k); fillInk(g, FACE, 0.009); }   // FACES: ears = "back of the head" cue
    if (view === 'back') { g.beginPath(); g.moveTo(-0.05, ry * 0.86); g.quadraticCurveTo(0, ry * 0.68, 0.05, ry * 0.75); g.lineWidth = 0.005; g.strokeStyle = 'rgba(36,23,38,.4)'; g.stroke(); }
  });
}
/** hats: anchor = head centre (same frame as the head texture) */
export function hatTex(who: Who, view: View): PartTex | null {
  const L = LOOKS[who]; if (!L.hat) return null;
  const k = L.headK ?? 1, rx = SK.RX * k, ry = SK.RY * k, col = L.hatCol!, band = L.hatBand ?? INK, by0 = -ry * 0.58;
  const sd = view === 'side' ? 1 : 0;
  // SHAPE: hats sit askew (front: per-character tilt; side: brim snapped down at the front), brims are lenses with pointed,
  // up-turned tips (was flat ellipses), crowns are tapered with a pinch (was rounded domes)
  const tilt = view === 'side' ? (L.hat === 'cloche' ? 0.04 : 0.07) : view === 'back' ? -SHAPES[who].tilt : SHAPES[who].tilt;
  return mk(`hat:${who}:${view}`, rx * 3.2, ry * 2.6, rx * 1.6, ry * 1.85, 1100, (g) => {
    const by = L.hat === 'cloche' ? by0 - 0.025 : L.hat === 'cap' ? by0 + 0.01 : by0;
    g.translate(0, by); g.rotate(tilt); g.translate(0, -by);
    /** brim lens: pointed tips lifted by `up`; half = front (lower) half only */
    const lens = (cx: number, hw: number, th: number, up: number, half: boolean) => {
      g.beginPath(); g.moveTo(cx - hw, by - up);
      if (!half) g.quadraticCurveTo(cx, by - th * 1.9, cx + hw, by - up); else g.quadraticCurveTo(cx, by + th * 0.1, cx + hw, by - up);
      g.quadraticCurveTo(cx, by + th * 2.1, cx - hw, by - up); g.closePath(); fillInk(g, col);
    };
    if (L.hat === 'fedora') {
      lens(sd * 0.03, rx * 1.42, 0.036, 0.03, false);
      const C = () => { g.moveTo(-rx * 0.78, by); g.lineTo(-rx * 0.68, by - 0.15); g.quadraticCurveTo(-rx * 0.56, by - 0.205, -rx * 0.22, by - 0.19); g.lineTo(-rx * 0.02, by - 0.155);
        g.lineTo(rx * 0.2, by - 0.195); g.quadraticCurveTo(rx * 0.58, by - 0.205, rx * 0.7, by - 0.15); g.lineTo(rx * 0.8, by); g.closePath(); };
      inkUnder(g, C, 0.6);
      g.beginPath(); C(); g.fillStyle = col; g.fill(); dynBand(g, C, 0.04, 0.0, '#c8bccf');   // FACE-AGENT: dynBand()
      g.save(); g.beginPath(); C(); g.clip(); g.fillStyle = band; g.beginPath(); g.moveTo(-rx, by - 0.05); g.lineTo(rx, by - 0.058); g.lineTo(rx, by - 0.008); g.lineTo(-rx, by - 0.008); g.closePath(); g.fill(); g.restore();
      g.beginPath(); C(); inkS(g);
      brush(g, [-rx * 0.12, by - 0.17], [-rx * 0.06, by - 0.13], [-rx * 0.02, by - 0.11], 0.002, 0.007, 0.001);
      lens(sd * 0.03, rx * 1.42, 0.036, 0.03, true);
    } else if (L.hat === 'boater') {
      lens(sd * 0.02, rx * 1.34, 0.032, 0.012, false);
      const C = () => { g.moveTo(-rx * 0.74, by); g.lineTo(-rx * 0.66, by - 0.125); g.lineTo(rx * 0.66, by - 0.125); g.lineTo(rx * 0.74, by); g.closePath(); };
      inkUnder(g, C, 0.6);
      g.beginPath(); C(); g.fillStyle = col; g.fill(); g.save(); g.beginPath(); C(); g.clip(); g.fillStyle = band; g.fillRect(-rx, by - 0.062, rx * 2, 0.042);
      g.lineWidth = 0.004; g.strokeStyle = 'rgba(122,59,34,.45)'; for (let x = -rx * 0.7; x < rx * 0.7; x += 0.02) { g.beginPath(); g.moveTo(x, by - 0.125); g.lineTo(x + 0.01, by - 0.062); g.stroke(); } g.restore();
      g.beginPath(); C(); inkS(g); g.beginPath(); ell(g, 0, by - 0.125, rx * 0.66, 0.026); fillInk(g, col);
      lens(sd * 0.02, rx * 1.34, 0.032, 0.012, true);
    } else if (L.hat === 'cloche') {
      // bell pulled down on one side (asymmetric hem dipping toward the flower)
      const C = () => { g.moveTo(-rx * 1.12, by + 0.05); g.bezierCurveTo(-rx * 1.2, by - 0.24, rx * 1.14, by - 0.22, rx * 1.14, by + 0.09); g.lineTo(rx * 1.22, by + 0.13);
        g.quadraticCurveTo(rx * 0.3, by + 0.02, -rx * 1.0, by + 0.09); g.lineTo(-rx * 1.12, by + 0.05); g.closePath(); };
      inkUnder(g, C, 0.6);
      g.beginPath(); C(); g.fillStyle = col; g.fill(); dynBand(g, C, 0.04, 0.02, '#c8bccf');   // FACE-AGENT: dynBand()
      g.save(); g.beginPath(); C(); g.clip(); g.beginPath(); g.moveTo(-rx * 1.2, by + 0.01); g.quadraticCurveTo(0, by - 0.06, rx * 1.2, by + 0.05); g.lineWidth = 0.035; g.strokeStyle = band; g.stroke(); g.restore();
      g.beginPath(); C(); inkS(g);
      const fx = sd ? -rx * 0.45 : rx * 0.62; // flower
      for (let i = 0; i < 5; i++) { const a = i * 1.2566; g.beginPath(); g.arc(fx + Math.cos(a) * 0.022, by - 0.04 + Math.sin(a) * 0.022, 0.019, 0, 7); fillInk(g, '#f2e3c0', 0.005); }
      g.beginPath(); g.arc(fx, by - 0.04, 0.014, 0, 7); fillInk(g, '#f2b234', 0.005);
    } else if (L.hat === 'cap') {
      // crown puffs forward over a pointed peak (side) / a shield-shaped peak (front)
      const C = sd ? () => { g.moveTo(-rx * 1.06, by + 0.02); g.bezierCurveTo(-rx * 1.2, by - 0.2, rx * 1.0, by - 0.23, rx * 1.22, by - 0.01); g.quadraticCurveTo(0, by + 0.05, -rx * 1.06, by + 0.02); g.closePath(); }
        : () => { g.moveTo(-rx * 1.08, by + 0.02); g.bezierCurveTo(-rx * 1.24, by - 0.17, rx * 1.1, by - 0.21, rx * 1.14, by - 0.0); g.quadraticCurveTo(0, by + 0.05, -rx * 1.08, by + 0.02); g.closePath(); };
      inkUnder(g, C, 0.6);
      g.beginPath(); C(); g.fillStyle = col; g.fill(); dynBand(g, C, 0.04, 0.02, '#c8bccf');   // FACE-AGENT: dynBand()
      g.save(); g.beginPath(); C(); g.clip(); g.lineWidth = 0.004; g.strokeStyle = 'rgba(36,23,38,.35)';
      for (const a of [-0.6, -0.2, 0.2, 0.6]) { g.beginPath(); g.moveTo(sd * rx * 0.1, by - 0.13); g.lineTo(a * rx * 1.4, by + 0.03); g.stroke(); } g.restore();
      g.beginPath(); C(); inkS(g);
      g.beginPath(); g.arc(sd * rx * 0.1, by - 0.13, 0.016, 0, 7); fillInk(g, col, 0.006);
      g.beginPath();
      if (sd) { g.moveTo(rx * 0.2, by + 0.015); g.lineTo(rx * 1.5, by + 0.07); g.quadraticCurveTo(rx * 1.0, by + 0.075, rx * 0.25, by + 0.05); g.closePath(); }
      else { g.moveTo(-rx * 0.8, by + 0.02); g.quadraticCurveTo(0, by - 0.005, rx * 0.8, by + 0.02); g.lineTo(rx * 0.66, by + 0.06); g.quadraticCurveTo(0, by + 0.09, -rx * 0.66, by + 0.06); g.closePath(); }
      fillInk(g, col);
    } else if (L.hat === 'hardhat') {
      // Exact industrial safety hard hat matching ref (1000249694.jpg):
      // High glossy bright yellow dome, 3 parallel curved top ribs, molded rectangular side slot bosses,
      // broad sloped front protective visor brim, and small dark rear suspension nape clip.
      const H = () => {
        g.moveTo(-rx * 1.04, by + 0.012);
        g.bezierCurveTo(-rx * 1.10, by - 0.30, rx * 1.08, by - 0.30, rx * 1.04, by + 0.012);
        g.quadraticCurveTo(0, by + 0.048, -rx * 1.04, by + 0.012);
        g.closePath();
      };
      // Tiny black rear suspension strap / nape clip peeking under back rim
      if (sd) {
        g.beginPath();
        g.moveTo(-rx * 0.92, by + 0.032);
        g.lineTo(-rx * 1.08, by + 0.095);
        g.lineTo(-rx * 0.78, by + 0.075);
        g.closePath();
        fillInk(g, '#282a32', 0.005);
      }
      inkUnder(g, H, 0.75);
      g.beginPath(); H();
      const hgr = g.createLinearGradient(rx * 1.05, by - 0.28, -rx * 1.05, by + 0.05);
      hgr.addColorStop(0.0, '#fff478');
      hgr.addColorStop(0.28, '#ffe01b');
      hgr.addColorStop(0.72, '#f2c000');
      hgr.addColorStop(1.0, '#c89200');
      g.fillStyle = hgr;
      g.fill();

      // Clip interior details: 3 parallel sculpted reinforcement ribs + molded front forehead panel + side slot bosses
      g.save(); g.beginPath(); H(); g.clip();
      if (sd) {
        // Side view: 3 parallel arched ribs sweeping front-to-back across crown (top center rib + near side rib + far side rib)
        const drawRib = (dx: number, dy: number, alphaHi: number, alphaSh: number) => {
          g.beginPath();
          g.moveTo(-rx * 0.82 + dx, by - 0.09 + dy);
          g.quadraticCurveTo(rx * 0.02 + dx, by - 0.30 + dy, rx * 0.74 + dx, by - 0.11 + dy);
          g.lineWidth = 0.026; g.lineCap = 'round';
          g.strokeStyle = `rgba(182,128,0,${alphaSh})`; g.stroke();
          g.beginPath();
          g.moveTo(-rx * 0.80 + dx, by - 0.105 + dy);
          g.quadraticCurveTo(rx * 0.02 + dx, by - 0.315 + dy, rx * 0.72 + dx, by - 0.125 + dy);
          g.lineWidth = 0.016;
          g.strokeStyle = `rgba(255,248,140,${alphaHi})`; g.stroke();
        };
        drawRib(-0.02, -0.02, 0.75, 0.55);   // upper central rib
        drawRib(0.04, 0.045, 0.65, 0.50);    // side parallel rib
        drawRib(-0.08, -0.055, 0.45, 0.35);  // far parallel rib crest
      } else {
        // Front view: 3 bold vertical parallel sculpted ribs + center forehead flat badge area
        for (const ox of [-rx * 0.44, 0, rx * 0.44]) {
          g.beginPath();
          g.moveTo(ox - 0.022, by - 0.27);
          g.lineTo(ox + 0.022, by - 0.27);
          g.lineTo(ox + 0.026, by - 0.04);
          g.lineTo(ox - 0.026, by - 0.04);
          g.closePath();
          g.fillStyle = 'rgba(255,248,145,0.58)'; g.fill();
          g.lineWidth = 0.0045; g.strokeStyle = 'rgba(165,112,0,0.55)'; g.stroke();
        }
      }
      g.restore();
      g.beginPath(); H(); inkS(g);

      // Broad sloped front visor brim + wrap-around rain gutter rim
      g.beginPath();
      if (sd) {
        g.moveTo(-rx * 1.12, by + 0.008);
        g.quadraticCurveTo(-rx * 0.1, by + 0.036, rx * 1.48, by + 0.042);
        g.quadraticCurveTo(rx * 1.32, by + 0.095, rx * 0.35, by + 0.072);
        g.quadraticCurveTo(-rx * 0.58, by + 0.052, -rx * 1.12, by + 0.038);
        g.closePath();
      } else {
        g.moveTo(-rx * 1.18, by + 0.012);
        g.quadraticCurveTo(0, by - 0.012, rx * 1.18, by + 0.012);
        g.quadraticCurveTo(0, by + 0.098, -rx * 1.18, by + 0.012);
        g.closePath();
      }
      fillInk(g, '#ffe01b');

      // Molded rectangular side accessory mounting bosses along the rim (signature detail from ref 1000249694.jpg!)
      g.save();
      const bosses = sd ? [[-rx * 0.62, by + 0.012, 0.048, 0.032], [rx * 0.18, by + 0.018, 0.056, 0.034]]
                        : [[-rx * 0.88, by + 0.012, 0.042, 0.032], [rx * 0.88, by + 0.012, 0.042, 0.032]];
      for (const [bx, by2, bw, bh] of bosses) {
        g.fillStyle = '#f5c800';
        g.strokeStyle = 'rgba(140,95,0,0.75)';
        g.lineWidth = 0.0045;
        g.beginPath();
        g.roundRect(bx - bw / 2, by2 - bh / 2, bw, bh, 0.006);
        g.fill(); g.stroke();
      }
      g.restore();
    } else if (L.hat === 'shako') {
      const C = () => { g.moveTo(-rx * 0.88, by + 0.02); g.lineTo(-rx * 0.96, by - 0.23); g.quadraticCurveTo(0, by - 0.26, rx * 0.96, by - 0.23); g.lineTo(rx * 0.88, by + 0.02); g.quadraticCurveTo(0, by + 0.06, -rx * 0.88, by + 0.02); g.closePath(); };
      inkUnder(g, C, 0.6);
      g.beginPath(); C(); g.fillStyle = col; g.fill(); dynBand(g, C, 0.04, 0.01, '#4c4658');
      g.save(); g.beginPath(); C(); g.clip();
      g.fillStyle = band; g.fillRect(-rx * 1.1, by - 0.23, rx * 2.2, 0.032);
      g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(rx * 0.3, by - 0.25, rx * 0.25, 0.3);
      g.restore();
      g.beginPath(); C(); inkS(g);
      const px = sd ? rx * 0.35 : 0;
      g.beginPath(); ell(g, px, by - 0.265, 0.042, 0.048); fillInk(g, '#c8432a', 0.008);
      g.beginPath(); g.arc(px - 0.012, by - 0.278, 0.012, 0, 7); g.fillStyle = 'rgba(255,220,200,.45)'; g.fill();
      if (view !== 'back') {
        const bx = sd ? rx * 0.55 : 0;
        g.beginPath(); g.moveTo(bx, by - 0.16); g.lineTo(bx + 0.04, by - 0.09); g.lineTo(bx, by - 0.02); g.lineTo(bx - 0.04, by - 0.09); g.closePath();
        fillInk(g, '#e0b24a', 0.006);
        g.beginPath();
        if (sd) { g.moveTo(rx * 0.15, by + 0.02); g.lineTo(rx * 1.38, by + 0.075); g.quadraticCurveTo(rx * 0.9, by + 0.08, rx * 0.2, by + 0.05); g.closePath(); }
        else { g.moveTo(-rx * 0.88, by + 0.01); g.quadraticCurveTo(0, by - 0.01, rx * 0.88, by + 0.01); g.lineTo(rx * 0.72, by + 0.07); g.quadraticCurveTo(0, by + 0.1, -rx * 0.72, by + 0.07); g.closePath(); }
        fillInk(g, '#18161e');
      }
    } else if (L.hat === 'toque') {
      const bx = sd * 0.02;
      const P = () => {
        g.moveTo(-rx * 0.88, by + 0.03); g.lineTo(-rx * 0.86, by - 0.08);
        g.bezierCurveTo(-rx * 1.15, by - 0.14, -rx * 1.05, by - 0.3, -rx * 0.45, by - 0.28);
        g.quadraticCurveTo(0, by - 0.34, rx * 0.45 + bx, by - 0.28);
        g.bezierCurveTo(rx * 1.05, by - 0.3, rx * 1.15, by - 0.14, rx * 0.86, by - 0.08);
        g.lineTo(rx * 0.88, by + 0.03); g.quadraticCurveTo(0, by + 0.06, -rx * 0.88, by + 0.03); g.closePath();
      };
      inkUnder(g, P, 0.6);
      g.beginPath(); P(); g.fillStyle = col; g.fill(); dynBand(g, P, 0.04, 0.01, '#dad2e0');
      g.save(); g.beginPath(); P(); g.clip();
      g.fillStyle = band; g.fillRect(-rx * 1.1, by - 0.07, rx * 2.2, 0.12);
      g.lineWidth = 0.0055; g.strokeStyle = 'rgba(36,23,38,.35)';
      g.beginPath(); g.moveTo(-rx * 1.0, by - 0.07); g.quadraticCurveTo(0, by - 0.04, rx * 1.0, by - 0.07); g.stroke();
      for (const px of [-0.45, -0.18, 0.15, 0.44]) { g.beginPath(); g.moveTo(rx * px, by - 0.07); g.quadraticCurveTo(rx * px * 1.25, by - 0.18, rx * px * 1.05, by - 0.28); g.stroke(); }
      g.restore();
      g.beginPath(); P(); inkS(g);
    } else if (L.hat === 'tophat') {
      lens(sd * 0.02, rx * 1.38, 0.032, 0.024, false);
      const C = () => { g.moveTo(-rx * 0.72, by); g.lineTo(-rx * 0.84, by - 0.27); g.quadraticCurveTo(0, by - 0.3, rx * 0.84, by - 0.27); g.lineTo(rx * 0.72, by); g.closePath(); };
      inkUnder(g, C, 0.6);
      g.beginPath(); C(); g.fillStyle = col; g.fill(); dynBand(g, C, 0.04, 0.0, '#444052');
      g.save(); g.beginPath(); C(); g.clip(); g.fillStyle = band; g.fillRect(-rx, by - 0.056, rx * 2, 0.046);
      g.fillStyle = 'rgba(255,255,255,.15)'; g.fillRect(rx * 0.28, by - 0.29, rx * 0.2, 0.28); g.restore();
      g.beginPath(); C(); inkS(g);
      lens(sd * 0.02, rx * 1.38, 0.032, 0.024, true);
    } else if (L.hat === 'picture') {
      lens(sd * 0.03, rx * 1.65, 0.046, 0.026, false);
      const C = () => { g.moveTo(-rx * 0.88, by); g.bezierCurveTo(-rx * 0.92, by - 0.17, rx * 0.92, by - 0.17, rx * 0.88, by); g.closePath(); };
      inkUnder(g, C, 0.6);
      g.beginPath(); C(); g.fillStyle = col; g.fill(); dynBand(g, C, 0.04, 0.01, '#c8bccf');
      g.save(); g.beginPath(); C(); g.clip(); g.fillStyle = band; g.fillRect(-rx, by - 0.045, rx * 2, 0.036); g.restore();
      g.beginPath(); C(); inkS(g);
      const fx = sd ? -rx * 0.45 : rx * 0.65;
      for (let i = 0; i < 6; i++) { const a = i * 1.047; g.beginPath(); g.arc(fx + Math.cos(a) * 0.026, by - 0.05 + Math.sin(a) * 0.026, 0.022, 0, 7); fillInk(g, '#f2e3c0', 0.005); }
      g.beginPath(); g.arc(fx, by - 0.05, 0.015, 0, 7); fillInk(g, '#d8a642', 0.005);
      lens(sd * 0.03, rx * 1.65, 0.046, 0.026, true);
    } else if (L.hat === 'veil') {
      const V = () => {
        if (view === 'back') { g.moveTo(-rx * 1.05, by + 0.02); g.quadraticCurveTo(0, by - 0.12, rx * 1.05, by + 0.02); g.lineTo(rx * 1.28, ry * 0.96); g.quadraticCurveTo(0, ry * 1.12, -rx * 1.28, ry * 0.96); g.closePath(); }
        else if (sd) { g.moveTo(rx * 0.25, by - 0.02); g.quadraticCurveTo(-rx * 0.85, by - 0.08, -rx * 1.22, by + 0.22); g.lineTo(-rx * 1.35, ry * 0.92); g.quadraticCurveTo(-rx * 0.7, ry * 0.95, -rx * 0.35, ry * 0.55); g.quadraticCurveTo(-rx * 0.15, by + 0.12, rx * 0.25, by - 0.02); g.closePath(); }
        else { g.moveTo(-rx * 0.98, by + 0.02); g.quadraticCurveTo(-rx * 1.28, ry * 0.3, -rx * 1.26, ry * 0.9); g.lineTo(-rx * 0.88, ry * 0.76); g.quadraticCurveTo(-rx * 0.95, ry * 0.2, -rx * 0.78, by + 0.02); g.closePath(); }
      };
      g.beginPath(); V(); g.fillStyle = 'rgba(244,238,224,0.88)'; g.fill(); inkS(g, 0.0065);
      if (!sd && view !== 'back') {
        g.beginPath(); g.moveTo(rx * 0.98, by + 0.02); g.quadraticCurveTo(rx * 1.28, ry * 0.3, rx * 1.26, ry * 0.9); g.lineTo(rx * 0.88, ry * 0.76); g.quadraticCurveTo(rx * 0.95, ry * 0.2, rx * 0.78, by + 0.02); g.closePath();
        g.fillStyle = 'rgba(244,238,224,0.88)'; g.fill(); inkS(g, 0.0065);
      }
      const C = () => { g.moveTo(-rx * 0.88, by + 0.02); g.quadraticCurveTo(0, by - 0.14, rx * 0.88, by + 0.02); g.quadraticCurveTo(0, by - 0.03, -rx * 0.88, by + 0.02); g.closePath(); };
      g.beginPath(); C(); fillInk(g, col, 0.006);
      for (const fx of [-rx * 0.48, 0, rx * 0.48]) { g.beginPath(); g.arc(fx, by - 0.055, 0.022, 0, 7); fillInk(g, '#f8f2e4', 0.0045); g.beginPath(); g.arc(fx, by - 0.055, 0.009, 0, 7); g.fillStyle = band; g.fill(); }
    } else if (L.hat === 'souwester') {
      const C = sd ? () => {
        g.moveTo(-rx * 1.06, by + 0.02);
        g.bezierCurveTo(-rx * 1.12, by - 0.20, rx * 0.96, by - 0.22, rx * 1.02, by + 0.01);
        g.quadraticCurveTo(0, by + 0.04, -rx * 1.06, by + 0.02);
        g.closePath();
      } : () => {
        g.moveTo(-rx * 1.04, by + 0.015);
        g.bezierCurveTo(-rx * 1.10, by - 0.21, rx * 1.10, by - 0.21, rx * 1.04, by + 0.015);
        g.quadraticCurveTo(0, by + 0.045, -rx * 1.04, by + 0.015);
        g.closePath();
      };
      g.beginPath();
      if (sd) {
        g.moveTo(-rx * 0.72, by - 0.02);
        g.lineTo(-rx * 1.56, by + 0.22);
        g.quadraticCurveTo(-rx * 0.92, by + 0.24, -rx * 0.42, by + 0.04);
        g.closePath();
      } else {
        g.moveTo(-rx * 1.12, by + 0.0);
        g.lineTo(-rx * 1.32, by + 0.12);
        g.quadraticCurveTo(-rx * 0.95, by + 0.15, -rx * 0.78, by + 0.03);
        g.lineTo(rx * 0.78, by + 0.03);
        g.quadraticCurveTo(rx * 0.95, by + 0.15, rx * 1.32, by + 0.12);
        g.lineTo(rx * 1.12, by + 0.0);
        g.closePath();
      }
      fillInk(g, '#b89232', 0.008);
      inkUnder(g, C, 0.65);
      g.beginPath(); C(); g.fillStyle = col; g.fill(); dynBand(g, C, 0.045, 0.01, '#b89232');
      g.save(); g.beginPath(); C(); g.clip();
      g.fillStyle = band; g.fillRect(-rx * 1.15, by - 0.04, rx * 2.3, 0.028);
      g.lineWidth = 0.005; g.strokeStyle = 'rgba(255,248,210,0.45)';
      g.beginPath(); g.moveTo(-rx * 0.6, by - 0.14); g.quadraticCurveTo(0, by - 0.19, rx * 0.65, by - 0.13); g.stroke();
      g.restore();
      g.beginPath(); C(); inkS(g);
      g.beginPath();
      if (sd) {
        g.moveTo(-rx * 0.2, by + 0.01);
        g.quadraticCurveTo(rx * 0.75, by + 0.02, rx * 1.40, by - 0.05);
        g.quadraticCurveTo(rx * 1.05, by + 0.06, -rx * 0.25, by + 0.04);
        g.closePath();
      } else {
        g.moveTo(-rx * 1.24, by + 0.01);
        g.quadraticCurveTo(0, by - 0.06, rx * 1.24, by + 0.01);
        g.quadraticCurveTo(0, by + 0.02, -rx * 1.24, by + 0.01);
        g.closePath();
      }
      fillInk(g, col, 0.009);
    }
  });
}

// ---------- face layers (shared by everybody; anchor = their own centre) ----------
export type Expr =
  | 'neutral' | 'happy' | 'laugh' | 'fake' | 'sad' | 'smirk' | 'worried' | 'panicked'
  | 'surprised' | 'closed' | 'wink' | 'angry' | 'smug' | 'tired' | 'proud'
  | 'rage' | 'furious' | 'grin' | 'shock' | 'deadpan' | 'skeptical' | 'determined';
type EyeK = 'dot' | 'happy' | 'wide' | 'panic' | 'tear' | 'half' | 'closed' | 'wink' | 'tired' | 'blink' | 'lid' | 'glare';
type BrowK = 'flat' | 'up' | 'high' | 'worried' | 'panic' | 'angry' | 'furious' | 'smirk' | 'skeptical' | 'determined';
export type MouthK = 'line' | 'smile' | 'laugh' | 'grin' | 'teeth' | 'frown' | 'sadFrown' | 'smirk' | 'o' | 'wavy' | 'panic' | 'pant' | 'grit' | 'firm';
export const EXPR: Record<Expr, {e: EyeK; b: BrowK; m: MouthK}> = {
  neutral: {e: 'lid', b: 'flat', m: 'line'},
  deadpan: {e: 'half', b: 'flat', m: 'line'},
  happy: {e: 'happy', b: 'up', m: 'smile'},
  laugh: {e: 'happy', b: 'high', m: 'laugh'},
  fake: {e: 'wide', b: 'high', m: 'teeth'},
  sad: {e: 'tear', b: 'worried', m: 'sadFrown'},
  smirk: {e: 'half', b: 'smirk', m: 'smirk'},
  skeptical: {e: 'half', b: 'skeptical', m: 'line'},
  determined: {e: 'glare', b: 'determined', m: 'firm'},
  worried: {e: 'wide', b: 'worried', m: 'wavy'},
  panicked: {e: 'panic', b: 'panic', m: 'panic'},
  surprised: {e: 'wide', b: 'high', m: 'o'},
  closed: {e: 'closed', b: 'flat', m: 'smile'},
  wink: {e: 'wink', b: 'smirk', m: 'smirk'},
  angry: {e: 'glare', b: 'angry', m: 'frown'},
  smug: {e: 'half', b: 'smirk', m: 'smile'},
  tired: {e: 'tired', b: 'worried', m: 'pant'},
  proud: {e: 'lid', b: 'up', m: 'smirk'},
  rage: {e: 'panic', b: 'furious', m: 'grit'},
  furious: {e: 'glare', b: 'furious', m: 'grit'},
  grin: {e: 'wide', b: 'up', m: 'grin'},
  shock: {e: 'panic', b: 'high', m: 'o'},
};
export type Vis = 'M' | 'A' | 'E' | 'O' | 'F';
const EX = 0.075;   // eye half spacing
/** q = pupil offset step (-2..2, toward the gaze target) for eyes that have whites; black-oval eyes move as a whole (rig) */
export function eyesTex(k: EyeK, q = 0, rc = false): PartTex {
  if (rc && k !== 'happy' && k !== 'closed' && k !== 'blink') return eyesTexRC4(k, q);
  q = Math.max(-2, Math.min(2, Math.round(q))); const px = q * 0.0085;
  return mk(`eyes:${k}:${q}`, 0.32, 0.16, 0.16, 0.08, 1300, (g) => {
    for (const s of [-1, 1]) {
      const x = s * EX; let kk = k;
      if (k === 'wink') kk = s > 0 ? 'happy' : 'dot';
      g.beginPath();
      if (kk === 'dot') { ell(g, x, 0, 0.019, 0.027); g.fillStyle = INK; g.fill(); g.beginPath(); g.arc(x - 0.006, -0.01, 0.0055, 0, 7); g.fillStyle = '#fff'; g.fill(); }
      else if (kk === 'wide' || kk === 'panic') {
        const rx = kk === 'panic' ? 0.038 : 0.034, ry = kk === 'panic' ? 0.044 : 0.038;
        ell(g, x, 0, rx, ry); fillInk(g, '#fff', 0.008);
        const pr = kk === 'panic' ? 0.0085 : 0.014;
        g.beginPath(); g.arc(x + px, 0.003, pr, 0, 7); g.fillStyle = INK; g.fill();
        if (kk === 'panic') { g.beginPath(); g.arc(x + px, 0.003, pr + 0.005, 0, 7); g.lineWidth = 0.003; g.strokeStyle = 'rgba(36,23,38,.45)'; g.stroke(); }
        g.beginPath(); g.arc(x + px - 0.003, -0.001, 0.0035, 0, 7); g.fillStyle = '#fff'; g.fill();
      }
      else if (kk === 'tear') {
        ell(g, x, 0.004, 0.022, 0.031); g.fillStyle = INK; g.fill();
        g.beginPath(); g.arc(x - 0.007, -0.008, 0.0065, 0, 7); g.fillStyle = '#fff'; g.fill();
        g.beginPath(); ell(g, x + s * 0.005, 0.026, 0.016, 0.007); g.fillStyle = 'rgba(155,216,245,0.85)'; g.fill();
      }
      else if (kk === 'lid' || kk === 'glare') {
        const tilt = kk === 'glare' ? 0.012 : 0.002;
        g.save(); g.beginPath(); g.moveTo(x - 0.05, -0.006 + s * tilt); g.lineTo(x + 0.05, -0.006 - s * tilt); g.lineTo(x + 0.05, 0.06); g.lineTo(x - 0.05, 0.06); g.closePath(); g.clip();
        g.beginPath(); ell(g, x, 0.004, 0.0205, 0.03); g.fillStyle = INK; g.fill(); g.restore();
        brush(g, [x - s * 0.033, -0.0075 - tilt * 0.8], [x, -0.0075], [x + s * 0.033, -0.0055 + tilt * 0.8], 0.01, 0.0105, 0.004);
      }
      else if (kk === 'happy') brush(g, [x - 0.026, 0.0075], [x, -0.0315], [x + 0.026, 0.0075], 0.004, 0.013, 0.004);
      else if (kk === 'closed') brush(g, [x - 0.0224, -0.003], [x, 0.027], [x + 0.0224, -0.003], 0.004, 0.012, 0.004);
      else if (kk === 'blink') { g.moveTo(x - 0.022, 0.004); g.quadraticCurveTo(x, 0.01, x + 0.022, 0.004); g.lineWidth = 0.01; g.strokeStyle = INK; g.stroke(); }
      else if (kk === 'half' || kk === 'tired') {
        g.ellipse(x, 0, 0.02, 0.026, 0, 0, Math.PI); g.closePath(); g.fillStyle = INK; g.fill();
        g.beginPath(); g.moveTo(x - 0.03, -0.001); g.lineTo(x + 0.03, -0.001); g.lineWidth = 0.009; g.strokeStyle = INK; g.stroke();
        if (kk === 'tired') {
          g.beginPath(); g.arc(x, 0.014, 0.027, Math.PI * 0.18, Math.PI * 0.82); g.lineWidth = 0.005; g.strokeStyle = 'rgba(36,23,38,.65)'; g.stroke();
          g.beginPath(); g.arc(x, 0.022, 0.022, Math.PI * 0.25, Math.PI * 0.75); g.lineWidth = 0.0035; g.strokeStyle = 'rgba(92,70,110,.45)'; g.stroke();
        }
      }
    }
  });
}
function eyesTexRC4(k: EyeK, q = 0): PartTex {
  const qq = Math.max(-2, Math.min(2, Math.round(q)));
  const px = qq * 0.0075;
  return mk(`eyesRC4v3:${k}:${qq}`, 0.34, 0.16, 0.17, 0.08, 1300, (g) => {
    for (const s of [-1, 1]) {
      const x = s * 0.082; let kk = k;
      if (k === 'wink') kk = s > 0 ? 'happy' : 'lid';
      if (kk === 'happy') { brush(g, [x - 0.03, 0.026], [x, -0.014], [x + 0.03, 0.026], 0.005, 0.014, 0.005); continue; }
      g.beginPath();
      if (kk === 'wide' || kk === 'panic') {
        const rx = kk === 'panic' ? 0.039 : 0.034;
        const ry = kk === 'panic' ? 0.047 : 0.042;
        ell(g, x, 0.014, rx, ry);
        fillInk(g, '#ffffff', 0.0085);
        const prx = kk === 'panic' ? 0.0085 : 0.0135;
        const pry = kk === 'panic' ? 0.010 : 0.0165;
        g.beginPath(); ell(g, x + px, 0.016, prx, pry); g.fillStyle = INK; g.fill();
        if (kk === 'panic') {
          g.beginPath(); ell(g, x + px, 0.016, prx + 0.006, pry + 0.006);
          g.lineWidth = 0.0032; g.strokeStyle = 'rgba(36,23,38,0.42)'; g.stroke();
        }
        g.beginPath(); g.arc(x + px - 0.0035, 0.011, 0.0038, 0, 7); g.fillStyle = '#ffffff'; g.fill();
        continue;
      }
      if (kk === 'tear') {
        ell(g, x, 0.016, 0.026, 0.036); g.fillStyle = INK; g.fill();
        g.beginPath(); g.arc(x - 0.007, 0.004, 0.0068, 0, 7); g.fillStyle = '#ffffff'; g.fill();
        g.beginPath(); g.arc(x + 0.007, 0.024, 0.0036, 0, 7); g.fillStyle = 'rgba(200,242,255,0.92)'; g.fill();
        // Shimmering tear pool along lower rim
        g.beginPath(); ell(g, x + s * 0.006, 0.044, 0.020, 0.008); g.fillStyle = 'rgba(145,214,248,0.88)'; g.fill();
        g.lineWidth = 0.0032; g.strokeStyle = INK; g.stroke();
        continue;
      }
      if (kk === 'dot') {
        ell(g, x, 0.018, 0.023, 0.033); g.fillStyle = INK; g.fill();
        g.beginPath(); g.arc(x - 0.006, 0.006, 0.0052, 0, 7); g.fillStyle = '#ffffff'; g.fill();
        continue;
      }
      // Tall crisp oval eyes with flat or fiercely slanted upper lid for deadpan / glare / half / tired
      const slant = kk === 'glare' ? 0.015 : kk === 'half' ? 0.004 : 0.0025;
      const lidY = kk === 'half' || kk === 'tired' ? 0.004 : -0.006;
      g.save();
      g.beginPath();
      g.moveTo(x - 0.06, lidY + s * slant);
      g.lineTo(x + 0.06, lidY - s * slant);
      g.lineTo(x + 0.06, 0.072);
      g.lineTo(x - 0.06, 0.072);
      g.closePath();
      g.clip();
      g.beginPath(); ell(g, x, 0.012, 0.027, 0.040); g.fillStyle = INK; g.fill();
      g.beginPath(); g.arc(x - 0.007, 0.008, 0.0045, 0, 7); g.fillStyle = 'rgba(255,255,255,0.82)'; g.fill();
      g.restore();
      brush(
        g,
        [x - s * 0.046, lidY - 0.002 - slant * 0.7],
        [x, lidY - 0.001],
        [x + s * 0.046, lidY + 0.002 + slant * 0.7],
        0.0095,
        0.013,
        0.005,
      );
      if (kk === 'tired') {
        g.beginPath(); g.arc(x, 0.030, 0.033, Math.PI * 0.18, Math.PI * 0.82); g.lineWidth = 0.005; g.strokeStyle = 'rgba(36,32,34,.62)'; g.stroke();
        g.beginPath(); g.arc(x, 0.040, 0.026, Math.PI * 0.24, Math.PI * 0.76); g.lineWidth = 0.004; g.strokeStyle = 'rgba(84,64,104,.48)'; g.stroke();
      }
    }
  });
}
/** Video 2 wedge eyebrows with RC4 positioning */
function browsTexRC4(k: BrowK): PartTex {
  return mk(`browsRC4w2:${k}`, 0.36, 0.15, 0.18, 0.075, 1300, (g) => {
    for (const s of [-1, 1]) {
      const i = s * 0.022, o = s * 0.132, W0 = 0.021, WM = 0.0195, W1 = 0.006;
      const b = (y0: number, cy: number, y1: number, w0 = W0) => brush(g, [i, y0], [(i + o) / 2, cy], [o, y1], w0, WM, W1);
      if (k === 'flat') b(0.004, -0.006, 0.002);
      else if (k === 'up') b(0.002, -0.022, 0.0);
      else if (k === 'high') b(-0.016, -0.04, -0.016);
      else if (k === 'worried') b(-0.022, -0.008, 0.01);
      else if (k === 'panic') b(-0.034, -0.016, 0.016);
      else if (k === 'angry') b(0.018, 0.0, -0.012, 0.026);
      else if (k === 'furious') b(0.030, 0.006, -0.020, 0.030);
      else if (k === 'determined') b(0.012, -0.004, -0.008, 0.025);
      else if (k === 'skeptical') { if (s > 0) b(-0.016, -0.042, -0.010); else b(0.012, 0.006, 0.002); }
      else if (k === 'smirk') { if (s > 0) b(-0.01, -0.036, -0.012); else b(0.008, 0.004, 0.004); }
    }
  });
}
/** SHAPE: brows are wedges - thick blunt inner end, tapering to a point outside */
export function browsTex(k: BrowK, rc = false): PartTex {
  if (rc) return browsTexRC4(k);
  return mk(`brows4:${k}`, 0.36, 0.15, 0.18, 0.075, 1300, (g) => {
    for (const s of [-1, 1]) {
      const i = s * 0.022, o = s * 0.134, W0 = 0.021, WM = 0.0195, W1 = 0.008;
      const b = (y0: number, cy: number, y1: number, w0 = W0) => brush(g, [i, y0], [(i + o) / 2, cy], [o, y1], w0, WM, W1);
      if (k === 'flat') b(0.01, -0.004, -0.004);
      else if (k === 'up') b(0.002, -0.026, -0.002);
      else if (k === 'high') b(-0.016, -0.044, -0.018);
      else if (k === 'worried') b(-0.024, -0.008, 0.012);
      else if (k === 'panic') b(-0.036, -0.018, 0.018);
      else if (k === 'angry') b(0.022, 0.002, -0.014, 0.028);
      else if (k === 'furious') b(0.032, 0.008, -0.022, 0.032);
      else if (k === 'determined') b(0.014, -0.002, -0.01, 0.026);
      else if (k === 'skeptical') { if (s > 0) b(-0.018, -0.044, -0.012); else b(0.014, 0.008, 0.002); }
      else if (k === 'smirk') { if (s > 0) b(-0.012, -0.042, -0.014); else b(0.012, 0.008, 0.004); }
    }
  });
}
export function mouthTex(m: MouthK, v: Vis): PartTex {
  return mk(`mouth3:${m}:${v}`, 0.28, 0.2, 0.14, 0.08, 1300, (g) => {
    const L = 0.0095; g.strokeStyle = INK; g.lineWidth = L;
    const openD = (w: number, h: number, teeth = true) => { // open "D" mouth with tongue + top teeth
      const P = () => { g.moveTo(-w, -0.012); g.quadraticCurveTo(0, -0.022, w, -0.012); g.quadraticCurveTo(w * 0.95, h, 0, h); g.quadraticCurveTo(-w * 0.95, h, -w, -0.012); g.closePath(); };
      g.beginPath(); P(); g.fillStyle = '#6a1e2a'; g.fill();
      g.save(); g.beginPath(); P(); g.clip(); g.beginPath(); ell(g, 0, h, w * 0.65, h * 0.5); g.fillStyle = '#e8737a'; g.fill();
      if (teeth) { g.fillStyle = '#fff'; g.fillRect(-w, -0.03, w * 2, 0.026); }
      g.restore(); g.beginPath(); P(); inkS(g, L);
    };
    const teethBox = (w: number, h: number, gap: number) => {
      const P = () => { const r = Math.min(h / 2, 0.02); g.moveTo(-w + r, -h / 2); g.lineTo(w - r, -h / 2); g.quadraticCurveTo(w, -h / 2, w, -h / 2 + r); g.lineTo(w, h / 2 - r); g.quadraticCurveTo(w, h / 2, w - r, h / 2); g.lineTo(-w + r, h / 2); g.quadraticCurveTo(-w, h / 2, -w, h / 2 - r); g.lineTo(-w, -h / 2 + r); g.quadraticCurveTo(-w, -h / 2, -w + r, -h / 2); g.closePath(); };
      g.beginPath(); P(); g.fillStyle = gap > 0 ? '#6a1e2a' : '#fff'; g.fill();
      g.save(); g.beginPath(); P(); g.clip(); g.fillStyle = '#fff';
      if (gap > 0) { g.fillRect(-w, -h / 2, w * 2, (h - gap) / 2); g.fillRect(-w, gap / 2, w * 2, (h - gap) / 2); }
      g.lineWidth = 0.005; g.strokeStyle = INK; const n = Math.round(w / 0.019);
      for (let i = -n + 1; i < n; i++) { g.beginPath(); g.moveTo(i * (w / n), -h / 2); g.lineTo(i * (w / n), h / 2); g.stroke(); }
      g.beginPath(); g.moveTo(-w, gap > 0 ? -gap / 2 : 0); g.lineTo(w, gap > 0 ? -gap / 2 : 0); if (gap > 0) { g.moveTo(-w, gap / 2); g.lineTo(w, gap / 2); } g.stroke();
      g.restore(); g.beginPath(); P(); inkS(g, L);
    };
    const talkOpen = v !== 'M';
    if (m === 'teeth' || m === 'grit') {
      const w = m === 'teeth' ? 0.06 : 0.052;
      teethBox(w, v === 'A' ? 0.06 : v === 'O' ? 0.055 : 0.044, v === 'A' ? 0.022 : v === 'O' ? 0.016 : v === 'E' ? 0.008 : 0);
      // Cheek tension creases on gritted/bared teeth
      g.beginPath(); g.moveTo(-w - 0.012, -0.016); g.quadraticCurveTo(-w - 0.004, -0.004, -w, 0.0); g.moveTo(w + 0.012, -0.016); g.quadraticCurveTo(w + 0.004, -0.004, w, 0.0); g.lineWidth = 0.007; g.stroke();
      return;
    }
    if (talkOpen) {
      if (v === 'A') openD(m === 'grin' || m === 'laugh' ? 0.06 : 0.036, m === 'grin' || m === 'laugh' ? 0.068 : 0.045, m === 'grin' || m === 'laugh');
      else if (v === 'E') openD(m === 'grin' || m === 'laugh' ? 0.06 : 0.038, 0.026, m === 'grin' || m === 'laugh');
      else if (v === 'F') {
        // Upper teeth touching lower lip for 'F'/'V' viseme
        g.beginPath(); g.rect(-0.028, -0.008, 0.056, 0.016); g.fillStyle = '#fff'; g.fill(); inkS(g, 0.007);
        brush(g, [-0.032, 0.010], [0, 0.014], [0.032, 0.010], 0.004, 0.009, 0.004);
      }
      else { g.beginPath(); ell(g, 0.003, 0.01, 0.019, 0.025); g.fillStyle = '#6a1e2a'; g.fill(); inkS(g, L); }
      return;
    }
    g.beginPath();
    if (m === 'line') brush(g, [-0.024, 0.005], [0.004, 0.008], [0.03, -0.005], 0.004, 0.0105, 0.005);
    else if (m === 'firm') brush(g, [-0.032, 0.006], [0.0, 0.002], [0.032, 0.006], 0.006, 0.012, 0.006);
    else if (m === 'smile') brush(g, [-0.03, -0.002], [0.0, 0.024], [0.036, -0.016], 0.004, 0.0115, 0.005);
    else if (m === 'laugh') openD(0.064, 0.072, true);
    else if (m === 'grin') openD(0.058, 0.065, true);
    else if (m === 'frown') brush(g, [-0.03, 0.01], [-0.004, -0.012], [0.028, 0.018], 0.005, 0.011, 0.004);
    else if (m === 'sadFrown') brush(g, [-0.032, 0.022], [0.0, -0.012], [0.032, 0.022], 0.005, 0.0115, 0.005);
    else if (m === 'smirk') { brush(g, [-0.026, 0.008], [0.008, 0.014], [0.036, -0.012], 0.004, 0.0105, 0.006); g.beginPath(); g.moveTo(0.032, -0.02); g.quadraticCurveTo(0.043, -0.011, 0.038, -0.003); g.lineWidth = 0.0055; g.stroke(); }
    else if (m === 'o') { ell(g, 0.004, 0.008, 0.018, 0.024); g.fillStyle = '#6a1e2a'; g.fill(); inkS(g, L); }
    else if (m === 'wavy') { g.moveTo(-0.03, 0.006); for (let i = 1; i <= 5; i++) g.lineTo(-0.03 + i * 0.0125, (i % 2 ? -0.005 : 0.005) - i * 0.0015); g.lineWidth = 0.0094; g.stroke(); }
    else if (m === 'panic') {
      // Open trembling wavy panic mouth
      const P = () => {
        g.moveTo(-0.042, 0.002);
        g.quadraticCurveTo(-0.02, -0.016, 0, -0.008);
        g.quadraticCurveTo(0.02, -0.016, 0.042, 0.002);
        g.quadraticCurveTo(0.036, 0.038, 0, 0.032);
        g.quadraticCurveTo(-0.036, 0.038, -0.042, 0.002);
        g.closePath();
      };
      g.beginPath(); P(); g.fillStyle = '#6a1e2a'; g.fill();
      g.save(); g.beginPath(); P(); g.clip();
      g.fillStyle = '#fff'; g.fillRect(-0.042, -0.018, 0.084, 0.014);
      g.restore(); g.beginPath(); P(); inkS(g, L);
    }
    else if (m === 'pant') { ell(g, 0, 0.012, 0.03, 0.026); g.fillStyle = '#6a1e2a'; g.fill(); g.save(); g.clip(); g.beginPath(); ell(g, 0, 0.034, 0.02, 0.014); g.fillStyle = '#e8737a'; g.fill(); g.restore(); g.beginPath(); ell(g, 0, 0.012, 0.03, 0.026); inkS(g, L); }
  });
}
/** per-character face accessories that move with the face: glasses, mustache, blush (anchor = head centre) */
export function accTex(who: Who): PartTex {
  const L = LOOKS[who];
  return mk(`acc2:${who}`, 0.44, 0.32, 0.22, 0.16, 1200, (g) => {
    g.fillStyle = 'rgba(232,110,100,.14)'; for (const s of [-1, 1]) { g.beginPath(); ell(g, s * 0.128, 0.058, 0.03, 0.018); g.fill(); }
    if (L.mustache) { const P = () => { g.moveTo(0, 0.045); g.bezierCurveTo(-0.02, 0.03, -0.065, 0.03, -0.07, 0.065); g.quadraticCurveTo(-0.035, 0.062, 0, 0.07); g.quadraticCurveTo(0.035, 0.062, 0.07, 0.065); g.bezierCurveTo(0.065, 0.03, 0.02, 0.03, 0, 0.045); g.closePath(); };
      g.beginPath(); P(); fillInk(g, L.hair === '#dedbe4' ? '#bfbac6' : L.hair, 0.007); }
    if (L.glasses) { rawInk++; for (const s of [-1, 1]) {   /* v12: rawInk = plain solid ink rims (no ribbon/offset -> no grey double ring) */ g.beginPath(); g.arc(s * EX, 0.006, 0.043, 0, 7); g.lineWidth = 0.0105; g.strokeStyle = INK;   /* LINE-AGENT: RC rims ~12 % of rim diameter (was 0.0075) */ g.stroke(); g.fillStyle = 'rgba(255,255,255,.12)'; g.fill(); }
      g.beginPath(); g.moveTo(-EX + 0.043, 0.001); g.quadraticCurveTo(0, -0.011, EX - 0.043, 0.001); g.lineWidth = 0.009; g.stroke(); rawInk--; }   // LINE-AGENT: bridge (was 0.0065)
  });
}
// ---------- props ----------
/** wicker basket hanging from the hand (anchor = top of the handle) */
export function basketTex(): PartTex {
  return mk('basket', 0.4, 0.36, 0.2, 0.03, 900, (g) => {
    g.beginPath(); g.arc(0, 0.13, 0.12, Math.PI * 1.05, Math.PI * 1.95); g.lineWidth = 0.026; g.strokeStyle = INK; g.stroke(); g.lineWidth = 0.012; g.strokeStyle = '#a8703a'; g.stroke();
    for (const [x, y, r, c] of [[-0.07, 0.115, 0.045, '#e8483a'], [0.05, 0.1, 0.05, '#f2b234'], [-0.01, 0.1, 0.04, '#7aa04a'], [0.1, 0.12, 0.035, '#d0532f']] as [number, number, number, string][]) { g.beginPath(); g.arc(x, y, r, 0, 7); fillInk(g, c, 0.008); }
    g.beginPath(); g.moveTo(-0.07, 0.07); g.lineTo(-0.06, 0.045); g.lineWidth = 0.008; g.strokeStyle = INK; g.stroke();
    const P = () => { g.moveTo(-0.16, 0.13); g.lineTo(0.16, 0.13); g.lineTo(0.13, 0.3); g.quadraticCurveTo(0, 0.315, -0.13, 0.3); g.closePath(); };
    g.beginPath(); P(); g.fillStyle = '#c8914a'; g.fill();
    g.save(); g.beginPath(); P(); g.clip(); g.lineWidth = 0.006; g.strokeStyle = 'rgba(36,23,38,.45)';
    for (let y = 0.15; y < 0.31; y += 0.03) { g.beginPath(); for (let x = -0.16; x <= 0.16; x += 0.02) g.lineTo(x, y + Math.sin(x * 160) * 0.006); g.stroke(); }
    for (let x = -0.15; x < 0.16; x += 0.04) { g.beginPath(); g.moveTo(x, 0.13); g.lineTo(x * 0.85, 0.31); g.stroke(); } g.restore();
    celBand(g, P, 0.03, -0.01);
    g.beginPath(); P(); inkS(g, 0.01);
    g.beginPath(); g.rect(-0.17, 0.12, 0.34, 0.03); fillInk(g, '#a8703a', 0.008);
  });
}
export function sweatTex(): PartTex {
  return mk('sweat', 0.07, 0.1, 0.035, 0.02, 900, (g) => {
    g.beginPath(); g.moveTo(0, -0.008); g.quadraticCurveTo(0.03, 0.035, 0.018, 0.055); g.quadraticCurveTo(0, 0.07, -0.018, 0.055); g.quadraticCurveTo(-0.03, 0.035, 0, -0.008); g.closePath(); fillInk(g, '#9fd8f0', 0.007);
    g.beginPath(); ell(g, -0.007, 0.042, 0.005, 0.009); g.fillStyle = '#fff'; g.fill();
  });
}
export function steamCloudTex(): PartTex {
  return mk('steamCloud', 0.24, 0.16, 0.12, 0.08, 900, (g) => {
    const P = () => {
      g.moveTo(-0.06, 0.02);
      g.bezierCurveTo(-0.095, 0.02, -0.095, -0.035, -0.045, -0.035);
      g.bezierCurveTo(-0.03, -0.065, 0.035, -0.065, 0.045, -0.032);
      g.bezierCurveTo(0.095, -0.03, 0.095, 0.022, 0.055, 0.028);
      g.quadraticCurveTo(0, 0.048, -0.06, 0.02);
      g.closePath();
    };
    g.beginPath(); P(); g.fillStyle = '#ffffff'; g.fill();
    g.save(); g.beginPath(); P(); g.clip();
    g.fillStyle = '#e2dae8'; g.fillRect(-0.11, 0.012, 0.22, 0.05);
    g.restore();
    g.beginPath(); P(); inkS(g, 0.0085);
  });
}
export function bootTexRC(col = '#262b26'): InkFill {
  const w = LIMB_W.rcS[1];
  const ps: Prim[] = [
    {t: [0, -0.028, 0, 0.012, w * 1.35, w * 1.4]},
    {p: [[-0.028, 0.0], [0.024, -0.004], [0.105, 0.012], [0.102, 0.032], [-0.032, 0.032]]},
  ];
  return primTex(`bootRC:${col}`, ps, col, RC_INK, [-0.05, -0.05, 0.125, 0.05]);
}
export function gloveHandTexRC(kind: HandK): InkFill {
  const r = 0.032, ps: Prim[] = [{c: [0, 0.012, r]}, {p: [[-0.026, -0.022], [0.026, -0.022], [0.03, 0.008], [-0.03, 0.008]]}];
  if (kind === 'open') ps.push({t: [r * 0.55, 0.004, r * 1.45, -0.008, 0.013, 0.011]});
  return primTex(`gloveRC:${kind}`, ps, '#dfd2b4', RC_INK, [-0.055, -0.045, 0.065, 0.065]);
}
export function brassLanternTex(): PartTex {
  return mk('brassLantern', 0.24, 0.34, 0.12, 0.04, 900, (g) => {
    g.beginPath(); g.arc(0, 0.075, 0.055, Math.PI * 1.05, Math.PI * 1.95);
    g.lineWidth = 0.016; g.strokeStyle = INK; g.stroke();
    g.lineWidth = 0.007; g.strokeStyle = '#c89e40'; g.stroke();
    g.beginPath(); g.moveTo(-0.055, 0.095); g.lineTo(0, 0.068); g.lineTo(0.055, 0.095); g.closePath();
    fillInk(g, '#c89e40', 0.008);
    g.beginPath(); g.rect(-0.048, 0.095, 0.096, 0.125);
    fillInk(g, '#ffd978', 0.008);
    g.beginPath(); ell(g, 0, 0.165, 0.024, 0.036); g.fillStyle = '#fff9d6'; g.fill();
    g.strokeStyle = INK; g.lineWidth = 0.005;
    for (const x of [-0.024, 0.024]) { g.beginPath(); g.moveTo(x, 0.095); g.lineTo(x, 0.22); g.stroke(); }
    g.beginPath(); g.rect(-0.062, 0.22, 0.124, 0.036);
    fillInk(g, '#b48832', 0.008);
  });
}
export function pocketWatchTex(): PartTex {
  return mk('pocketWatch', 0.16, 0.20, 0.08, 0.03, 900, (g) => {
    g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 0.052); g.lineWidth = 0.007; g.strokeStyle = '#d4aa48'; g.stroke();
    g.beginPath(); g.arc(0, 0.105, 0.048, 0, 7); fillInk(g, '#d4aa48', 0.007);
    g.beginPath(); g.arc(0, 0.105, 0.035, 0, 7); g.fillStyle = '#fbf5e6'; g.fill();
    g.lineWidth = 0.005; g.strokeStyle = INK; g.stroke();
    g.beginPath(); g.moveTo(0, 0.105); g.lineTo(0, 0.078); g.moveTo(0, 0.105); g.lineTo(0.022, 0.112); g.stroke();
  });
}

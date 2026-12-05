// HOSE characters: the DESIGN CONTRACT. Every number was measured on the two template sheets
// (public/new-character/male-character.png, female-character.png, 2752 x 1536) and is a fraction of the figure height H
// (ground to the top of the skull, hair / bun excluded). A new person changes colours, hair, outfit and accessories and may
// scale the whole build within the BUILD_VARIATION limits; it never changes these proportions or the line language.
// Reference: references/11_HOSE_CHARACTERS.md.

export type BuildKind = 'male' | 'female';

/** head silhouette: half widths (fraction of headW / 2) at t = fraction of head height from the top. Smoothed by a closed spline. */
export type HeadProfile = {t: number[]; w: number[]};

export type Build = {
  // legs (solid ink noodles with a ball knee)
  thigh: number; shin: number; ankle: number;   // ankle = sole-to-ankle height of the shoe
  hipX: number;                                 // half spacing of the legs at the hips (front view)
  legW: number; kneeR: number;                  // stroke width, knee ball radius
  // torso (hip line -> neck)
  torsoH: number; torsoW: [number, number, number];   // widths at the top / middle / bottom of the torso
  torsoShape: 'egg' | 'flare';                  // male: egg (widest at the middle); female: flared trapezoid (widest at the hem)
  bandH: number;                                // waistband / hem band height
  // arms (solid ink noodles, no visible elbow, curve through the bend)
  shoulderY: number; shoulderX: number;         // above the hip line / half width
  arm: number; armW: number;                    // shoulder -> wrist length along the curve, stroke width
  bow: number;                                  // resting outward bow of a straight arm (fraction of arm length)
  hand: number;                                 // hand length (wrist -> finger tips)
  // head
  chinLift: number;                             // chin above the neck point (the bow tie / collar fills the gap)
  headH: number; headW: number; profile: HeadProfile;
  // feet
  footL: number; footH: number; heel: number;   // shoe length, height, ankle position from the heel (fraction of footL)
  // lines
  ink: number;                                  // main outline width
  inkThin: number;                              // inner lines: brows, mouth, folds, buttons
};

export const BUILDS: Record<BuildKind, Build> = {
  // measured: head 0.35 x 0.32 H, widest 75 % down (pear / jowls); vest 0.49-0.61 H, 0.22 H wide; waistband 0.47-0.50 H;
  // arms 0.021 H thick, wrist hangs at 0.24 H; legs 0.024 H thick, knee ball at ~0.29 H; loafers 0.19 x 0.05 H
  male: {
    thigh: 0.215, shin: 0.215, ankle: 0.04, hipX: 0.045, legW: 0.024, kneeR: 0.017,
    torsoH: 0.155, torsoW: [0.15, 0.22, 0.17], torsoShape: 'egg', bandH: 0.03,
    shoulderY: 0.125, shoulderX: 0.085, arm: 0.37, armW: 0.021, bow: 0.06, hand: 0.115,
    chinLift: 0.03, headH: 0.35, headW: 0.32,
    profile: {t: [0, 0.04, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 0.96, 1], w: [0, 0.3, 0.49, 0.58, 0.62, 0.65, 0.72, 0.89, 1, 1, 0.88, 0.62, 0]},
    footL: 0.19, footH: 0.05, heel: 0.3, ink: 0.011, inkThin: 0.0075,
  },
  // measured: head 0.33 x 0.23 H, widest 30-40 % down then a V to a round point (heart); top 0.49-0.65 H flaring to 0.205 H;
  // arms 0.017 H, legs 0.021 H; platform Mary Janes 0.17 x 0.067 H; bun 0.18 H wide on top of the skull
  female: {
    thigh: 0.21, shin: 0.21, ankle: 0.065, hipX: 0.04, legW: 0.021, kneeR: 0.015,
    torsoH: 0.16, torsoW: [0.12, 0.16, 0.205], torsoShape: 'flare', bandH: 0.025,
    shoulderY: 0.14, shoulderX: 0.06, arm: 0.37, armW: 0.017, bow: 0.05, hand: 0.105,
    chinLift: 0.01, headH: 0.335, headW: 0.23,
    profile: {t: [0, 0.04, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 0.96, 1], w: [0, 0.6, 0.82, 0.94, 1, 0.99, 0.93, 0.89, 0.76, 0.56, 0.35, 0.2, 0]},
    footL: 0.17, footH: 0.067, heel: 0.32, ink: 0.0105, inkThin: 0.007,
  },
};

/** how far one person may stray from the template build (keeps the family look) */
export const BUILD_VARIATION = {height: [1.0, 1.6], headK: [0.9, 1.12], widthK: [0.85, 1.25], limbK: [0.92, 1.08]};

/** template heights in metres (skull top). The bun adds 0.15 H on top of the female template. */
export const HEIGHT_M: Record<BuildKind, number> = {male: 1.4, female: 1.34};

/** palette sampled from the sheets */
export const PAL = {
  ink: '#2e1424',        // every outline and the limb noodles (dark plum, never pure black)
  skin: '#f4eabf',       // pale cream-yellow skin (hands share it)
  nose: '#f08a6a',       // coral bulb / button nose
  noseHi: '#ffc2a4',
  white: '#fffdf2',      // eye whites, teeth, collars
  mouth: '#6a2434',      // open mouth interior
  tongue: '#e8706a',
  tear: '#9fd8ea',
  flush: '#e8735a',      // angry face colour (whole head)
  blush: '#f2a88a',
  lips: '#7a3a5a',
  bg: '#fcf0d8',         // sheet background (not used in the render)
};

/** face layout per build: x in headW units from the centre (+ = character's left on screen right), y in headH units from the top */
export type FaceLayout = {
  eyeL: {x: number; y: number; rw: number; rh: number}; eyeR: {x: number; y: number; rw: number; rh: number};
  pupil: number;              // pupil radius (headW units)
  browUp: number;             // brow height above the eye top (headH units)
  nose: {x: number; y: number; rw: number; rh: number; kind: 'bulb' | 'button'};
  mouth: {x: number; y: number; w: number};
  ear: {x: number; y: number; r: number};
  lashes: boolean; lips: boolean;
};
export const FACES: Record<BuildKind, FaceLayout> = {
  // male: mismatched round eyes (left bigger), big drooping bulb nose overlapping the eye bottoms, small mouth low on the jowls
  male: {
    eyeL: {x: -0.15, y: 0.4, rw: 0.1, rh: 0.12}, eyeR: {x: 0.13, y: 0.42, rw: 0.08, rh: 0.095}, pupil: 0.022, browUp: 0.05,
    nose: {x: 0.04, y: 0.53, rw: 0.11, rh: 0.13, kind: 'bulb'}, mouth: {x: 0.02, y: 0.73, w: 0.26},
    ear: {x: 0.36, y: 0.45, r: 0.085}, lashes: false, lips: false,
  },
  // female: eyes behind cat-eye glasses, small button nose, plum lips, ears with hoops at mid height
  female: {
    eyeL: {x: -0.2, y: 0.42, rw: 0.075, rh: 0.08}, eyeR: {x: 0.2, y: 0.42, rw: 0.075, rh: 0.08}, pupil: 0.02, browUp: 0.09,
    nose: {x: 0.03, y: 0.58, rw: 0.07, rh: 0.065, kind: 'button'}, mouth: {x: 0.02, y: 0.76, w: 0.3},
    ear: {x: 0.5, y: 0.53, r: 0.11}, lashes: true, lips: true,
  },
};

/** motion numbers (references/10_STYLE_CONTRACT.md section 6 + rubber-hose timing) */
export const MOTION = {
  pace: 1.5,             // walk cycles per second = 3.0 steps / s (Rick: 10 frames per step)
  walkSwing: 0.36,       // side-view thigh swing (rad); sets the stride and therefore walkSpeed
  // head bob target: Rick 0.12-0.20 face widths = 0.04-0.064 H. Side view: the leg swing already drops the hips 0.027 H at full
  // stride, the spring adds 2 x walkBob -> ~0.05 H. Front view has no swing drop, so the spring alone carries it.
  walkBob: 0.012,
  walkBobFront: 0.02,
  runPace: 2.5,          // sprint cycles per second = 5 steps / s
  runSwing: 0.62,
  breath: 3.3,           // idle breath period (s)
  blinkMin: 78, blinkSpread: 64,   // frames between blinks
};

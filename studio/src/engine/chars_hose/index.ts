// HOSE character family (rubber-hose cartoon people: noodle limbs, big cartoon hands, pear / heart heads).
// The second character option next to the stick family in chars/. Pick it per person: any `who` that starts with 'hose_'.
//   design.ts  measured proportions, palette, face layout, motion numbers (the design contract)
//   cast.ts    templates (HOSE_MALE / HOSE_FEMALE), defineHose(), the cast table
//   expr.ts    expression library   acts.ts  animation library   body.ts  build + kinematics
//   paint.ts   canvas painters      figure.ts  renderer + camera points   HoseCharacter.tsx  R3F wrapper
export * from './names';
export * from './design';
export * from './cast';
export * from './expr';
export {computeHosePose, resolveHoseAct, armTo, aimHand, spots, hoseWalkSpeed, hoseSprintSpeed, hoseStepLen, HOSE_ACT_NAMES, STICK_ACTS, type HoseAct, type HosePose} from './acts';
export {sb, fk, hoseViewOf, type SB, type HView} from './body';
export {HoseFigure, buildHoseCharacter, hosePts, setHoseTint} from './figure';
export {HoseCharacter} from './HoseCharacter';
export type {HosePersonP} from './types';

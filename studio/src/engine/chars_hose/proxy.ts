// HOSE characters: stick-rig stand-ins. Every hose id also gets a stick Look + Shape entry (charparts LOOKS / SHAPES) so code that
// only knows the stick tables (camera padding, old checks, thumbnails) keeps working. The hose renderer never reads these.
import type {Look} from '../chars/charparts';
import {HOSE_CAST, type HoseWho, type HoseLook} from './cast';

const HAIR: Record<HoseLook['hair']['style'], Look['hairStyle']> = {tuft: 'part', bun: 'bun', slick: 'slick', bald: 'part', pony: 'wave', bob: 'bob', curly: 'kid', flat: 'part', cap: 'part'};
const OUTFIT: Record<HoseLook['outfit']['kind'], Look['outfit']> = {vest: 'vest', top: 'dress', suit: 'suit', dress: 'dress', sweater: 'sweater', tee: 'kid', uniform: 'suit', robe: 'suit'};
/** stick figures are ~1.34 m to the skull top at scale 1 */
const STICK_H = 1.34;

const toLook = (L: HoseLook): Look => ({
  skin: L.skin, hair: L.hair.color, hairStyle: HAIR[L.hair.style], outfit: OUTFIT[L.outfit.kind],
  main: L.outfit.main, second: L.outfit.second, accent: L.neck.color, pants: L.outfit.band, shoe: L.shoes.color,
  glasses: !!L.glasses, mustache: !!L.mustache, scale: L.height / STICK_H, headK: L.headK, wide: L.widthK,
});
export const HOSE_PROXY_LOOKS = Object.fromEntries(Object.entries(HOSE_CAST).map(([k, L]) => [k, toLook(L)])) as Record<HoseWho, Look>;
export const HOSE_PROXY_SHAPES = Object.fromEntries(Object.entries(HOSE_CAST).map(([k, L]) => [k,
  L.build === 'male' ? {w: 1.0, h: 1.05, jaw: 0.14, sq: 2.1, sk: 0, lean: 0, tilt: 0} : {w: 0.9, h: 1.05, jaw: -0.12, sq: 2.0, sk: 0, lean: 0, tilt: 0}])) as
  Record<HoseWho, {w: number; h: number; jaw: number; sq: number; sk: number; lean: number; tilt: number}>;

// HOSE characters: the expression library (reaction sheets: shock, cry, angry, confused, sly, bored + full-body happy / nervous).
// An expression = eyes + brows + mouth + extras. Every stick Expr name is accepted too, so stories can swap families.
import {EXPR_ALIAS, type HoseOnlyExpr} from './names';

export type EyeK = 'round' | 'wide' | 'half' | 'squint' | 'happy' | 'cry' | 'blink' | 'wink' | 'confused' | 'tired' | 'side' | 'heart';
export type BrowK = 'flat' | 'raised' | 'worried' | 'angry' | 'sly' | 'confused' | 'sad' | 'none';
export type MouthK = 'flat' | 'nervous' | 'smile' | 'grin' | 'laugh' | 'shockO' | 'o' | 'grit' | 'wavy' | 'smirk' | 'cry' | 'frown' | 'pucker' | 'tongue';
export type ExtraK = 'tears' | 'shockLines' | 'vein' | 'sweat' | 'blush' | 'stink';
export type HoseExpr = 'neutral' | 'happy' | 'fake' | 'sad' | 'smirk' | 'worried' | 'surprised' | 'closed' | 'wink' | 'angry' | 'smug'
  | 'tired' | 'proud' | 'rage' | 'furious' | 'grin' | 'shock' | HoseOnlyExpr;
export type Vis = 'M' | 'A' | 'E' | 'O';

export type ExprDef = {e: EyeK; b: BrowK; m: MouthK; flush?: number; x?: ExtraK[]};
export const HOSE_EXPR: Record<HoseExpr, ExprDef> = {
  neutral: {e: 'round', b: 'flat', m: 'flat'},
  nervous: {e: 'round', b: 'worried', m: 'nervous'},                        // sheet: standing pose 1
  happy: {e: 'round', b: 'raised', m: 'smile'},
  grin: {e: 'round', b: 'raised', m: 'grin'},                                // sheet: waving pose 2 (gap-tooth grin)
  laugh: {e: 'happy', b: 'raised', m: 'laugh'},
  fake: {e: 'wide', b: 'raised', m: 'grin', x: ['sweat']},
  closed: {e: 'happy', b: 'flat', m: 'smile'},
  proud: {e: 'happy', b: 'raised', m: 'smirk'},
  shock: {e: 'wide', b: 'raised', m: 'shockO', x: ['shockLines']},          // sheet: shock
  surprised: {e: 'wide', b: 'raised', m: 'o'},
  scared: {e: 'wide', b: 'worried', m: 'grit', x: ['sweat']},
  cry: {e: 'cry', b: 'sad', m: 'cry', x: ['tears']},                        // sheet: crying
  sad: {e: 'round', b: 'sad', m: 'frown'},
  worried: {e: 'round', b: 'worried', m: 'wavy'},
  angry: {e: 'squint', b: 'angry', m: 'grit', flush: 0.45},
  rage: {e: 'squint', b: 'angry', m: 'grit', flush: 1, x: ['vein']},       // sheet: angry (red face, gritted teeth)
  furious: {e: 'squint', b: 'angry', m: 'grit', flush: 1, x: ['vein']},
  confused: {e: 'confused', b: 'confused', m: 'wavy'},                      // sheet: confused (one eye wide, one squint)
  sly: {e: 'half', b: 'sly', m: 'smirk'},                                   // sheet: scheming
  smug: {e: 'half', b: 'sly', m: 'smile'},
  smirk: {e: 'half', b: 'sly', m: 'smirk'},
  wink: {e: 'wink', b: 'sly', m: 'smirk'},
  bored: {e: 'half', b: 'flat', m: 'flat'},                                 // sheet: deadpan
  deadpan: {e: 'half', b: 'flat', m: 'flat'},
  tired: {e: 'tired', b: 'worried', m: 'flat', x: ['sweat']},
  disgust: {e: 'squint', b: 'angry', m: 'tongue', x: ['stink']},
  love: {e: 'heart', b: 'raised', m: 'smile', x: ['blush']},
  suspicious: {e: 'half', b: 'sly', m: 'flat'},
};
export const resolveHoseExpr = (e?: string): HoseExpr => !e ? 'neutral' : e in HOSE_EXPR ? e as HoseExpr : (EXPR_ALIAS[e] as HoseExpr) ?? 'neutral';

/** mouths that stay as drawn while talking (peak expressions); the others are replaced by visemes */
export const PEAK_MOUTH = new Set<MouthK>(['grin', 'laugh', 'shockO', 'grit', 'cry', 'pucker', 'tongue']);

export type HoseHand = 'relax' | 'open' | 'fist' | 'point' | 'thumb' | 'gun' | 'claw' | 'tips';
/** stick HandK names map onto hose hands */
export const resolveHand = (h?: string): HoseHand => h === 'fist' || h === 'open' || h === 'point' || h === 'thumb' ? h : (h as HoseHand) ?? 'relax';

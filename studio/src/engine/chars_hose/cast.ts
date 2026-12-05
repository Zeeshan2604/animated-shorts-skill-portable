// HOSE characters: who is who. A person = one of the two TEMPLATES + overrides (colours, hair, outfit, accessories, size).
// The template carries the design (build proportions, face layout, line weights from design.ts); overrides never change it.
// Add new people with defineHose(); give them an id that starts with 'hose_'.
import {BUILDS, BUILD_VARIATION, HEIGHT_M, PAL, type BuildKind} from './design';

export type HairStyle = 'tuft' | 'bun' | 'slick' | 'bald' | 'pony' | 'bob' | 'curly' | 'flat';
export type OutfitKind = 'vest' | 'top' | 'suit' | 'dress' | 'sweater' | 'tee';
export type NeckKind = 'bow' | 'collar' | 'tie' | 'none';
export type ShoeKind = 'loafer' | 'platform' | 'boot' | 'sneaker';

export type HoseLook = {
  build: BuildKind;
  /** skull-top height in metres (template: male 1.40, female 1.34) */
  height: number;
  headK: number; widthK: number; limbK: number;
  skin: string; nose: string;
  hair: {style: HairStyle; color: string; wisps: number};
  glasses?: {kind: 'cateye' | 'round' | 'square'; color: string};
  earrings?: {kind: 'hoop' | 'stud'; color: string};
  mustache?: string;
  pencils?: boolean;                      // two pencils through the bun (female template)
  outfit: {kind: OutfitKind; main: string; second: string; band: string};
  neck: {kind: NeckKind; color: string};
  shoes: {kind: ShoeKind; color: string; strap?: string};
  eyeMismatch: number;                    // 0 = equal eyes, 1 = template male (left eye 25 % bigger)
};

/** the male template: pear head, tuft + curly wisps, bulb nose, teal bow tie, mustard vest, navy waistband, cream loafers */
export const HOSE_MALE: HoseLook = {
  build: 'male', height: HEIGHT_M.male, headK: 1, widthK: 1, limbK: 1,
  skin: PAL.skin, nose: PAL.nose,
  hair: {style: 'tuft', color: '#5a4030', wisps: 3},
  outfit: {kind: 'vest', main: '#d29636', second: '#fffdf2', band: '#3a3c5a'},
  neck: {kind: 'bow', color: '#5a8a8a'},
  shoes: {kind: 'loafer', color: '#ece0bc'},
  eyeMismatch: 1,
};
/** the female template: heart head, high bun with two pencils, cat-eye glasses, hoops, white collar, rust flared top, platforms */
export const HOSE_FEMALE: HoseLook = {
  build: 'female', height: HEIGHT_M.female, headK: 1, widthK: 1, limbK: 1,
  skin: PAL.skin, nose: PAL.nose,
  hair: {style: 'bun', color: '#664e36', wisps: 3},
  glasses: {kind: 'cateye', color: '#5e9a9a'}, earrings: {kind: 'hoop', color: '#ece0bc'}, pencils: true,
  outfit: {kind: 'top', main: '#c65a42', second: '#fffdf2', band: '#5a3048'},
  neck: {kind: 'collar', color: '#fffdf2'},
  shoes: {kind: 'platform', color: '#ece0bc', strap: '#5a3048'},
  eyeMismatch: 0.3,
};

type Over = Partial<Omit<HoseLook, 'hair' | 'outfit' | 'neck' | 'shoes'>> & {
  hair?: Partial<HoseLook['hair']>; outfit?: Partial<HoseLook['outfit']>; neck?: Partial<HoseLook['neck']>; shoes?: Partial<HoseLook['shoes']>;
};
const clamp = (x: number, [a, b]: number[]) => Math.min(b, Math.max(a, x));
/** a new person from a template: deep-merges the overrides and clamps the size factors to BUILD_VARIATION */
export function defineHose(base: HoseLook, o: Over = {}): HoseLook {
  const L: HoseLook = {...base, ...o, hair: {...base.hair, ...o.hair}, outfit: {...base.outfit, ...o.outfit}, neck: {...base.neck, ...o.neck},
    shoes: {...base.shoes, ...o.shoes}} as HoseLook;
  L.height = clamp(L.height, BUILD_VARIATION.height); L.headK = clamp(L.headK, BUILD_VARIATION.headK);
  L.widthK = clamp(L.widthK, BUILD_VARIATION.widthK); L.limbK = clamp(L.limbK, BUILD_VARIATION.limbK);
  return L;
}

// ---------------------------------------------------------------- the cast (ids must start with 'hose_')
export const HOSE_CAST = {
  hose_man: HOSE_MALE,
  hose_woman: HOSE_FEMALE,
  hose_clerk: defineHose(HOSE_MALE, {hair: {style: 'slick', color: '#2e2228', wisps: 1}, outfit: {kind: 'vest', main: '#4f7f8a', band: '#2e3448'}, neck: {kind: 'tie', color: '#c84b3e'}, height: 1.44, eyeMismatch: 0.6}),
  hose_boss: defineHose(HOSE_MALE, {hair: {style: 'bald', color: '#6a5a50', wisps: 4}, mustache: '#5a4030', outfit: {kind: 'suit', main: '#3d4a66', second: '#fffdf2', band: '#2c3449'}, neck: {kind: 'tie', color: '#d0532f'}, widthK: 1.2, height: 1.36, shoes: {kind: 'loafer', color: '#3a2a22'}}),
  hose_grandpa: defineHose(HOSE_MALE, {hair: {style: 'bald', color: '#e6e2dc', wisps: 5}, glasses: {kind: 'round', color: '#3a2a22'}, outfit: {kind: 'sweater', main: '#8a6a48', band: '#5a4a3a'}, neck: {kind: 'none', color: '#fff'}, height: 1.3, headK: 1.05, shoes: {kind: 'loafer', color: '#5a3a28'}}),
  hose_kid: defineHose(HOSE_MALE, {hair: {style: 'curly', color: '#4a2e1e', wisps: 2}, outfit: {kind: 'tee', main: '#e8b23a', band: '#3f6a9a'}, neck: {kind: 'none', color: '#fff'}, height: 1.0, headK: 1.12, eyeMismatch: 0.4, shoes: {kind: 'sneaker', color: '#f4f1ea', strap: '#c84b3e'}}),
  hose_granny: defineHose(HOSE_FEMALE, {hair: {style: 'bun', color: '#dedbe4', wisps: 2}, pencils: false, glasses: {kind: 'round', color: '#8f6aa8'}, earrings: {kind: 'stud', color: '#f4ead6'}, outfit: {kind: 'dress', main: '#8f6aa8', second: '#f7f0e2', band: '#5a4070'}, height: 1.26, shoes: {kind: 'loafer', color: '#2a1d1a'}}),
  hose_girl: defineHose(HOSE_FEMALE, {hair: {style: 'pony', color: '#e0a040', wisps: 2}, pencils: false, glasses: undefined, earrings: {kind: 'stud', color: '#fffdf2'}, outfit: {kind: 'top', main: '#3f9a8c', second: '#fffdf2', band: '#2a5a54'}, height: 1.3, shoes: {kind: 'sneaker', color: '#fffdf2', strap: '#3f9a8c'}}),
  hose_nurse: defineHose(HOSE_FEMALE, {hair: {style: 'bob', color: '#3a2420', wisps: 1}, pencils: false, glasses: undefined, earrings: undefined, outfit: {kind: 'dress', main: '#f4f1ea', second: '#3f9a8c', band: '#3f9a8c'}, neck: {kind: 'collar', color: '#3f9a8c'}, shoes: {kind: 'loafer', color: '#f4f1ea'}}),
} satisfies Record<string, HoseLook>;

export type HoseWho = keyof typeof HOSE_CAST;
export const HOSE_IDS = Object.keys(HOSE_CAST) as HoseWho[];
export const isHose = (who: string | undefined): who is HoseWho => !!who && who in HOSE_CAST;
export const hoseLook = (who: HoseWho): HoseLook => HOSE_CAST[who];
export const buildOf = (L: HoseLook) => BUILDS[L.build];
/** one-line descriptions for the generator prompt / library */
export const HOSE_ROLES: Record<HoseWho, string> = {
  hose_man: 'male template: nervous everyman, pear head, bulb nose, teal bow tie, mustard vest',
  hose_woman: 'female template: sharp office worker, high bun with pencils, cat-eye glasses, hoops, rust top',
  hose_clerk: 'shop clerk / employee: slick hair, teal vest, red tie',
  hose_boss: 'boss / banker / landlord: bald with wisps, mustache, navy suit, wide build',
  hose_grandpa: 'old man: white wisps, round glasses, brown sweater, shorter',
  hose_kid: 'child: curly hair, yellow tee, sneakers, big head',
  hose_granny: 'old woman: white bun, round glasses, purple dress',
  hose_girl: 'young woman: blonde ponytail, teal top, sneakers',
  hose_nurse: 'nurse / doctor / pharmacist: dark bob, white dress, teal collar',
};

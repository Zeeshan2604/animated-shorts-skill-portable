// HOSE characters: who is who. A person = one of the two TEMPLATES + overrides (colours, hair, outfit, accessories, size).
// The template carries the design (build proportions, face layout, line weights from design.ts); overrides never change it.
// Add new people with defineHose(); give them an id that starts with 'hose_'.
import {BUILDS, BUILD_VARIATION, HEIGHT_M, PAL, type BuildKind} from './design';

export type HairStyle = 'tuft' | 'bun' | 'slick' | 'bald' | 'pony' | 'bob' | 'curly' | 'flat' | 'cap';
export type OutfitKind = 'vest' | 'top' | 'suit' | 'dress' | 'sweater' | 'tee' | 'uniform' | 'robe';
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
  badge?: string;                         // clipped chest ID badge label (e.g. bank technician)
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
  hose_tech1: defineHose(HOSE_MALE, {hair: {style: 'cap', color: '#223b5c', wisps: 1}, badge: 'TECH', outfit: {kind: 'uniform', main: '#2c4f78', second: '#e8eff7', band: '#1f2636'}, neck: {kind: 'collar', color: '#e8eff7'}, shoes: {kind: 'boot', color: '#252128'}, height: 1.42, eyeMismatch: 0.55}),
  hose_tech2: defineHose(HOSE_MALE, {hair: {style: 'slick', color: '#2b2026', wisps: 1}, glasses: {kind: 'square', color: '#262d3c'}, badge: 'TECH', outfit: {kind: 'uniform', main: '#38628a', second: '#edf4fa', band: '#202838'}, neck: {kind: 'collar', color: '#edf4fa'}, shoes: {kind: 'boot', color: '#26222a'}, height: 1.44, eyeMismatch: 0.4}),
  hose_tech3: defineHose(HOSE_MALE, {hair: {style: 'cap', color: '#2a4664', wisps: 2}, mustache: '#6b645e', badge: 'TECH', outfit: {kind: 'uniform', main: '#345875', second: '#ebf1f7', band: '#222a3a'}, neck: {kind: 'collar', color: '#ebf1f7'}, shoes: {kind: 'boot', color: '#2a2428'}, height: 1.35, headK: 1.03, eyeMismatch: 0.35}),
  hose_judge: defineHose(HOSE_MALE, {hair: {style: 'bald', color: '#dcd7cf', wisps: 4}, glasses: {kind: 'round', color: '#383028'}, outfit: {kind: 'robe', main: '#232430', second: '#f7f4ec', band: '#1a1b24'}, neck: {kind: 'collar', color: '#fbf8f2'}, shoes: {kind: 'loafer', color: '#221d20'}, height: 1.40, widthK: 1.12, eyeMismatch: 0.35}),
  hose_shopper_m1: defineHose(HOSE_MALE, {hair: {style: 'curly', color: '#4a3022', wisps: 2}, outfit: {kind: 'sweater', main: '#a8424c', second: '#fffdf2', band: '#2f3548'}, neck: {kind: 'none', color: '#fff'}, shoes: {kind: 'sneaker', color: '#f2eee6', strap: '#a8424c'}, height: 1.41, eyeMismatch: 0.4}),
  hose_shopper_f1: defineHose(HOSE_FEMALE, {hair: {style: 'bob', color: '#3a2620', wisps: 2}, pencils: false, glasses: {kind: 'round', color: '#483428'}, earrings: {kind: 'stud', color: '#f4d98c'}, outfit: {kind: 'dress', main: '#d89b38', second: '#fff8ea', band: '#7a4a24'}, neck: {kind: 'collar', color: '#fff8ea'}, shoes: {kind: 'loafer', color: '#f0e4c8'}, height: 1.33, eyeMismatch: 0.25}),
  hose_shopper_m2: defineHose(HOSE_MALE, {hair: {style: 'slick', color: '#b8863c', wisps: 1}, outfit: {kind: 'vest', main: '#4d8262', second: '#fffdf2', band: '#2c3d38'}, neck: {kind: 'bow', color: '#c85a44'}, shoes: {kind: 'loafer', color: '#5c402c'}, height: 1.38, eyeMismatch: 0.5}),
  hose_kid2: defineHose(HOSE_FEMALE, {hair: {style: 'pony', color: '#5c3824', wisps: 2}, pencils: false, glasses: undefined, earrings: undefined, outfit: {kind: 'tee', main: '#e26a5a', second: '#fffdf2', band: '#3a5480'}, neck: {kind: 'none', color: '#fff'}, shoes: {kind: 'sneaker', color: '#f7f4ec', strap: '#3a5480'}, height: 1.04, headK: 1.10, eyeMismatch: 0.25}),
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
  hose_tech1: 'bank technician lead: navy work cap, navy technician uniform shirt, utility belt, chest ID badge, work boots',
  hose_tech2: 'bank technician partner: slick hair, square glasses, slate-blue uniform shirt, utility belt, chest ID badge, work boots',
  hose_tech3: 'senior bank technician: steel-blue uniform shirt, work cap, mustache, utility belt, chest ID badge, work boots',
  hose_judge: 'federal courtroom judge: black judicial robe, crisp white collar, gray wisps, round glasses',
  hose_shopper_m1: 'male mall shopper: curly brown hair, maroon sweater, sneakers',
  hose_shopper_f1: 'female mall shopper: dark bob, round glasses, mustard dress, loafers',
  hose_shopper_m2: 'male mall shopper: blond slick hair, sage vest, bow tie, loafers',
  hose_kid2: 'young girl shopper: brown ponytail, coral tee, sneakers, big head',
};

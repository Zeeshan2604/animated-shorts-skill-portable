// HOSE characters: names shared with the stick rig (pure data, no imports, safe to import from anywhere).
// Both character families accept every act and every expression name, so a story can swap `who` between a stick
// character and a hose character without touching stage.ts. Names one family does not have map to its nearest one.

/** acts only the hose family animates natively (the stick rig maps them with STICK_ACT_FALLBACK) */
export const HOSE_ONLY_ACTS = ['run', 'shockFace', 'cry', 'fists', 'scratch', 'scheme', 'bored', 'fingerGuns', 'sneak', 'jump',
  'nervous', 'laugh', 'facepalm', 'dance', 'strut', 'plugWire', 'lookout', 'typeCode', 'tinker'] as const;
export type HoseOnlyAct = typeof HOSE_ONLY_ACTS[number];

/** expressions only the hose family draws natively (the stick rig maps them with STICK_EXPR_FALLBACK) */
export const HOSE_ONLY_EXPRS = ['cry', 'confused', 'sly', 'bored', 'nervous', 'laugh', 'scared', 'disgust', 'love', 'deadpan', 'suspicious'] as const;
export type HoseOnlyExpr = typeof HOSE_ONLY_EXPRS[number];

export const STICK_ACT_FALLBACK: Record<HoseOnlyAct, string> = {
  run: 'sprint', shockFace: 'panicJump', cry: 'slump', fists: 'stomp', scratch: 'think', scheme: 'proud', bored: 'idle',
  fingerGuns: 'point', sneak: 'tiredWalk', jump: 'cheer', nervous: 'idle', laugh: 'bounce', facepalm: 'slump', dance: 'bounce', strut: 'walk',
  plugWire: 'push', lookout: 'lookSide', typeCode: 'think', tinker: 'push',
};
/** loose names a script / generator may write -> a real act or expression name (applied by both families before anything else) */
export const ACT_ALIAS: Record<string, string> = {
  shock: 'shockFace', scared: 'shockFace', surprised: 'shockFace', angry: 'fists', rage: 'fists', confused: 'scratch', sly: 'scheme',
  crying: 'cry', sob: 'cry', jog: 'run', sad: 'slump', happy: 'cheer', celebrate: 'cheer', carry: 'idle', sit: 'idle', work: 'think',
  creep: 'sneak', tiptoe: 'sneak', hop: 'jump', worried: 'nervous', embarrassed: 'facepalm', groove: 'dance', swagger: 'strut',
  plug: 'plugWire', kneel: 'plugWire', crouch: 'plugWire', guard: 'lookout', watchOut: 'lookout',
  type: 'typeCode', hack: 'typeCode', program: 'typeCode', code: 'typeCode', repair: 'tinker', wire: 'tinker', fix: 'tinker',
};
export const EXPR_ALIAS: Record<string, string> = {
  curious: 'confused', amused: 'smirk', skeptical: 'suspicious', idea: 'surprised', panicked: 'scared', excited: 'laugh', calm: 'neutral',
  annoyed: 'deadpan', scheming: 'sly', crying: 'cry', mad: 'angry', joy: 'happy', fear: 'scared', surprise: 'surprised',
  shifty: 'suspicious', sneaky: 'suspicious', guilty: 'suspicious',
};
export const STICK_EXPR_FALLBACK: Record<HoseOnlyExpr, string> = {
  cry: 'sad', confused: 'worried', sly: 'smug', bored: 'tired', nervous: 'worried', laugh: 'grin', scared: 'shock', disgust: 'angry',
  love: 'happy', deadpan: 'neutral', suspicious: 'smug',
};

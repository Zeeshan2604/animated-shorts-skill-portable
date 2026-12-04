import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildEstimatedTimelineTs,
  getCaptionAtFrame,
  getShotAtFrame,
  getTodAtSeconds,
  parseGateOutput,
  parseLookSource,
  parseSetKits,
  parseStageSource,
  parseTakesSource,
  parseTimelineSource,
  validateProjectSlug,
} from './studioParser';

const SAMPLE_TIMELINE = `
export const FPS = 30;
export const OLD_TOTAL = 150;
export const WORDS: [string, number, number][] = [['This', 0.2, 0.5], ['is', 0.5, 0.7], ['a', 0.7, 0.8], ['test.', 0.8, 1.3], ['Watch', 2.6, 3.0], ['him', 3.0, 3.2], ['wave.', 3.2, 3.8]];
export const CAPS: [number, number][] = [[0, 3], [4, 6]];
export const SHOT_START: Record<string, number> = {intro: 0, wave: 75};
export const SHOT_REAL: Record<string, number> = {intro: 0, wave: 2.5};
export const END_REAL = 5.0;
export const VOICE_END = 5.0;
`;

const SAMPLE_STAGE = `
export function stage(f: number): Stage {
  const s = shotAt(f), lf = s.lf, P: PersonP[] = [], K: CarP[] = [], Mt: MeterP[] = [];
  K.push({p: [6.75, 0, 9.45], ry: Math.PI, col: '#2f4f6a'}, {p: [-6.75, 0, 9.45], ry: Math.PI, col: '#a8443a'});
  switch (s.name) {
    case 'intro': P.push({who: 'youngman', p: [-0.6, 0, 7.4], ...seq(lf, [[0, 'idle', 'happy'], [20, 'present', 'proud']]), gaze: 'cam'}); P.push({who: 'grandma', p: [0.8, 0, 7.6], act: 'idle', expr: 'smug'}); break;
    case 'wave': P.push({who: 'youngman', p: [-0.6, 0, 7.4], act: 'wave', expr: 'grin', gaze: 'cam'}); break;
  }
  return {people: P, carts: [], extra: [], cars: K, meters: Mt, things: {}, clock: 9, nStoryCars: K.length};
}
`;

const SAMPLE_TAKES = `
export const TAKES: Take[] = [
  {name: 'intro', why: 'two people on the downtown sidewalk', keys: [
    K(R.intro, ['youngman', 'grandma'], 'FS', 20, 8, 44, {push: 1.05}),
    K(T('intro', 'test'), 'youngman', 'MS', 15, 4, 40, {move: 'arc', lead: 0.3, dur: 0.8, push: 1.05})]},
  {name: 'wave', why: 'cut: close on the wave', keys: [K(R.wave, 'arms:youngman', 'MCU', -20, 2, 40, {push: 1.06, dof: 14})]},
];
`;

test('validateProjectSlug normalizes valid slugs and rejects invalid ones', () => {
  assert.deepEqual(validateProjectSlug('02 My Story!'), {
    valid: true,
    slug: '02_my_story',
  });
  assert.equal(validateProjectSlug('   ').valid, false);
  assert.equal(validateProjectSlug('a').valid, false);
});

test('parseTimelineSource extracts words, caps, shots, and captions accurately', () => {
  const tl = parseTimelineSource(SAMPLE_TIMELINE);
  assert.equal(tl.fps, 30);
  assert.equal(tl.totalFrames, 150);
  assert.equal(tl.words.length, 7);
  assert.deepEqual(tl.shotOrder, ['intro', 'wave']);

  assert.equal(getCaptionAtFrame(tl, 0), null);
  assert.equal(getCaptionAtFrame(tl, 15), 'this is a test.');
  assert.equal(getCaptionAtFrame(tl, 90), 'watch him wave.');

  const sh1 = getShotAtFrame(tl, 30);
  assert.equal(sh1.name, 'intro');
  assert.equal(sh1.localFrame, 30);
  const sh2 = getShotAtFrame(tl, 90);
  assert.equal(sh2.name, 'wave');
  assert.equal(sh2.localFrame, 15);
});

test('parseTimelineSource preserves contractions like "there\'s" and leadInSec previews shot-start captions', () => {
  const contractionTimeline = `
export const FPS = 30;
export const OLD_TOTAL = 240;
export const WORDS: [string, number, number][] = [
  ['Gambling', 0.15, 0.65],
  ['is', 0.68, 0.86],
  ['Yet', 3.65, 3.92],
  ["there's", 3.96, 4.30],
  ['a', 4.34, 4.46],
];
export const CAPS: [number, number][] = [[0, 1], [2, 4]];
export const SHOT_START: Record<string, number> = { alley_intro: 0, neon_street: 108 };
export const SHOT_REAL: Record<string, number> = { alley_intro: 0.0, neon_street: 3.6 };
export const END_REAL = 8.0;
export const VOICE_END = 8.0;
`;
  const tl = parseTimelineSource(contractionTimeline);
  assert.equal(tl.words.length, 5);
  assert.equal(tl.words[3][0], "there's");

  // Strict playback timing stays null before 0.15s; paused lead-in previews shot captions immediately
  assert.equal(getCaptionAtFrame(tl, 0), null);
  assert.equal(getCaptionAtFrame(tl, 0, 0.25), 'gambling is');
  assert.equal(getCaptionAtFrame(tl, 108, 0.25), "yet there's a");
  assert.equal(getCaptionAtFrame(tl, 120), "yet there's a");
});

test('parseStageSource evaluates cars, characters, and seq() transitions', () => {
  const early = parseStageSource(SAMPLE_STAGE, 'intro', 5);
  assert.equal(early.cars.length, 2);
  assert.equal(early.people.length, 2);
  assert.equal(early.people[0].who, 'youngman');
  assert.equal(early.people[0].act, 'idle');
  assert.equal(early.people[0].expr, 'happy');

  const later = parseStageSource(SAMPLE_STAGE, 'intro', 25);
  assert.equal(later.people[0].act, 'present');
  assert.equal(later.people[0].expr, 'proud');

  const wave = parseStageSource(SAMPLE_STAGE, 'wave', 10);
  assert.equal(wave.people.length, 1);
  assert.equal(wave.people[0].act, 'wave');
});

test('parseTakesSource resolves R/T timestamps and applies ricks-blur DOF defaults', () => {
  const tl = parseTimelineSource(SAMPLE_TIMELINE);
  const takes = parseTakesSource(SAMPLE_TAKES, tl);
  assert.equal(takes.length, 2);
  assert.equal(takes[0].keys[0].size, 'FS');
  assert.equal(takes[0].keys[0].dof, 0);
  assert.equal(takes[0].keys[1].time, 0.8);
  assert.equal(takes[0].keys[1].dof, 10);
  assert.equal(takes[1].keys[0].time, 2.5);
  assert.equal(takes[1].keys[0].dof, 14);
});

test('parseLookSource and parseSetKits identify lighting phases and kits', () => {
  const look = parseLookSource(
    `export const TOD: [number, Tod][] = [[0, 'day'], [12.5, 'golden'], [28, 'workshop']];`,
  );
  assert.equal(getTodAtSeconds(look, 5), 'day');
  assert.equal(getTodAtSeconds(look, 15), 'golden');
  assert.equal(getTodAtSeconds(look, 30), 'workshop');

  const setInfo = parseSetKits(`
    import {Set} from '../../engine/kits/grocery/store';
    import {Town} from '../../engine/kits/downtown/town';
    export const AUDIO = {voice: '02_story/voice.wav', bed: null};
  `);
  assert.deepEqual(setInfo.kits, ['downtown', 'grocery']);
  assert.equal(setInfo.voicePath, '02_story/voice.wav');

  const tokyoInfo = parseSetKits(`
    // kits: tokyo_alley, pachinko_hall
    export function Set() { return null; }
  `);
  assert.deepEqual(tokyoInfo.kits, ['tokyo_alley', 'pachinko_hall']);

  const tokyoStage = parseStageSource(
    `export function stage(f: number): Stage {
      const s = shotAt(f), lf = s.lf, P: PersonP[] = [];
      switch (s.name) {
        case 'parlor': P.push({who: 'youngman', p: [21.5, 0, -1.2], act: 'sit', expr: 'grin', sit: true, basket: true, gloves: true, watch: true}); break;
      }
      return {people: P, carts: [], extra: [], cars: [], meters: [], things: {}, clock: 22, nStoryCars: 0};
    }`,
    'parlor',
    0,
  );
  assert.equal(tokyoStage.people.length, 1);
  assert.equal(tokyoStage.people[0].sit, true);
  assert.equal(tokyoStage.people[0].basket, true);
  assert.equal(tokyoStage.people[0].gloves, true);
  assert.equal(tokyoStage.people[0].watch, true);
});

test('parseGateOutput parses FAIL, WAIVED, warn rows and summary counts', () => {
  const sampleOut = [
    'FAIL   CROP intro             x  4  f12-15  youngman head cut at top',
    'WAIVED OCCL wave              x  2  f80-81  intentional foreground pole',
    'warn   HEADROOM wave          x  3  f90-92  tight headroom',
    '',
    'GATES: FAIL  hard=4  waived=2  warnings=3',
  ].join('\n');
  const report = parseGateOutput(sampleOut, 1, []);
  assert.equal(report.status, 'fail');
  assert.equal(report.hardCount, 4);
  assert.equal(report.waivedCount, 2);
  assert.equal(report.warningCount, 3);
  assert.equal(report.issues.length, 3);
  assert.equal(report.issues[0].startFrame, 12);
});

test('buildEstimatedTimelineTs builds valid timeline.ts with [shot] beats and 1-3 word caps', () => {
  const built = buildEstimatedTimelineTs(
    '[hook] In 1937, nobody would touch it. [build] So Sylvan built a folding cart.',
  );
  assert.ok(built.words.length >= 12);
  assert.ok('hook' in built.shotReal);
  assert.ok('build' in built.shotReal);
  assert.ok(built.shotReal.build > 0);
  const reparsed = parseTimelineSource(built.code);
  assert.equal(reparsed.words.length, built.words.length);
  assert.ok(reparsed.caps.every(([a, b]) => b - a <= 2));
});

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

test('05_fake_atm Scenes 1–3: zero overlap, zero walking-in-place, closed mouths, rear plug-in, workshop, manager & card line', async () => {
  const fs = await import('node:fs');
  const tlCode = fs.readFileSync('studio/src/videos/05_fake_atm/timeline.ts', 'utf8');
  const setCode = fs.readFileSync('studio/src/videos/05_fake_atm/set.tsx', 'utf8');
  const stageCode = fs.readFileSync('studio/src/videos/05_fake_atm/stage.ts', 'utf8');
  const takesCode = fs.readFileSync('studio/src/videos/05_fake_atm/takes.ts', 'utf8');

  const tl = parseTimelineSource(tlCode);
  assert.deepEqual(
    tl.shotOrder,
    ['mall_rollin', 'garage_reprogram', 'manager_entrance', 'no_bank_link', 'starter_cash', 'card_line'],
    '05_fake_atm must contain Scene 1–3 shots in order',
  );
  assert.equal(tl.totalFrames, 1020);
  assert.equal(tl.words[0][0], 'Three');
  assert.equal(tl.words[tl.words.length - 1][0], 'processed."');
  assert.equal(getCaptionAtFrame(tl, 0, 0.25), 'three men wheeled');

  const setInfo = parseSetKits(setCode);
  assert.ok(setInfo.kits.includes('mall_atm'));
  assert.ok(setInfo.kits.includes('world_room'));

  // Sweep every 2 frames across the entire 240-frame Scene 1
  let minPairwiseDist = Infinity;
  let minHeroDist = Infinity;
  for (let f = 0; f <= 240; f += 2) {
    const parsed = parseStageSource(stageCode, 'mall_rollin', f);
    const heroes = parsed.people.filter((p) => !p.bg);
    const crowd = parsed.people.filter((p) => p.bg);
    assert.equal(heroes.length, 3, `Expected exactly 3 hero technicians at f=${f}`);
    assert.ok(crowd.length >= 10, `Expected lively mall crowd (>= 10 shoppers) at f=${f}, got ${crowd.length}`);

    for (const p of parsed.people) {
      assert.ok(p.who.startsWith('hose_'));
      assert.notEqual(p.talk, true, `Mouth must stay closed (talk !== true) during narrator VO on ${p.who} at f=${f}`);
    }
    for (const h of heroes) {
      assert.equal(h.expr, 'suspicious', `Expected suspicious expression on ${h.who} at f=${f}`);
    }
    for (const c of crowd) {
      assert.ok(Boolean(c.bag), `Expected mall shopper ${c.who} to carry a shopping bag at f=${f}`);
    }

    for (let i = 0; i < parsed.people.length; i++) {
      for (let j = i + 1; j < parsed.people.length; j++) {
        const a = parsed.people[i];
        const b = parsed.people[j];
        const dist = Math.hypot(a.p[0] - b.p[0], a.p[2] - b.p[2]);
        if (dist < minPairwiseDist) minPairwiseDist = dist;
        if (!a.bg && !b.bg && dist < minHeroDist) minHeroDist = dist;
      }
    }
  }
  assert.ok(
    minPairwiseDist >= 0.72,
    `All characters (heroes + crowd) must never overlap (min dist >= 0.72m), got ${minPairwiseDist.toFixed(3)}m`,
  );
  assert.ok(
    minHeroDist >= 0.90,
    `Hero technicians must stay clearly spaced (min dist >= 0.90m), got ${minHeroDist.toFixed(3)}m`,
  );

  // Verify genuine floor displacement during push/walk (no walking in place) and rock-solid feet when stopped
  const f10All = parseStageSource(stageCode, 'mall_rollin', 10).people;
  const f60All = parseStageSource(stageCode, 'mall_rollin', 60).people;
  const f115All = parseStageSource(stageCode, 'mall_rollin', 115).people;
  const f142All = parseStageSource(stageCode, 'mall_rollin', 142).people;
  const f165All = parseStageSource(stageCode, 'mall_rollin', 165).people;
  const f215All = parseStageSource(stageCode, 'mall_rollin', 215).people;

  const f10 = f10All.filter((p) => !p.bg);
  const f60 = f60All.filter((p) => !p.bg);
  const f115 = f115All.filter((p) => !p.bg);
  const f142 = f142All.filter((p) => !p.bg);
  const f165 = f165All.filter((p) => !p.bg);
  const f215 = f215All.filter((p) => !p.bg);

  // Beat 1: All 3 men genuinely move across the floor while wheeling the ATM
  for (let i = 0; i < 3; i++) {
    const moved = Math.hypot(f60[i].p[0] - f10[i].p[0], f60[i].p[2] - f10[i].p[2]);
    assert.ok(moved > 0.45, `${f10[i].who} must actually move across the floor in Beat 1, moved ${moved.toFixed(3)}m`);
  }
  // Walking crowd members also genuinely move across the floor (zero walking in place)
  const walkingCrowd = f10All.filter((p) => p.bg && p.act === 'walk');
  assert.ok(walkingCrowd.length >= 10);
  for (const w of walkingCrowd) {
    const later = f215All.find((p) => p.who === w.who);
    assert.ok(later, `Expected ${w.who} at f=215`);
    const moved = Math.hypot(later.p[0] - w.p[0], later.p[2] - w.p[2]);
    assert.ok(moved > 1.2, `Walking shopper ${w.who} must genuinely walk across floor, moved ${moved.toFixed(3)}m`);
  }

  assert.equal(f10[0].act, 'push');
  assert.equal(f10[0].view, 'side');
  assert.equal(f10[1].act, 'walk');
  assert.equal(f10[2].act, 'walk');
  assert.equal(f10[2].view, 'side');

  // Beat 2: tech2 walks around the right side behind the ATM while tech3 holds planted on lookout
  const tech2FlankMove = Math.hypot(f142[1].p[0] - f115[1].p[0], f142[1].p[2] - f115[1].p[2]);
  assert.ok(tech2FlankMove > 0.35, `hose_tech2 must walk behind the ATM in Beat 2, moved ${tech2FlankMove.toFixed(3)}m`);
  assert.equal(f115[2].act, 'lookout');
  assert.equal(Math.hypot(f142[2].p[0] - f115[2].p[0], f142[2].p[2] - f115[2].p[2]), 0);

  // Beat 3: tech2 crouches behind ATM plugging in wire (dir=-1, plugWire) with zero foot sliding; tech1 & tech3 stay planted on lookout
  assert.equal(f165[1].act, 'plugWire');
  assert.equal(f165[1].dir, -1);
  assert.ok(f165[1].p[2] < -2.25, `Expected hose_tech2 beside rear outlet (z < -2.25), got ${f165[1].p[2]}`);
  assert.equal(f165[0].act, 'lookout');
  assert.equal(f165[2].act, 'lookout');
  for (let i = 0; i < 3; i++) {
    const drift = Math.hypot(f215[i].p[0] - f165[i].p[0], f215[i].p[2] - f165[i].p[2]);
    assert.equal(drift, 0, `${f165[i].who} must stay planted in Beat 3, drifted ${drift}`);
  }

  const takes = parseTakesSource(takesCode, tl);
  assert.equal(takes.length, 6);
  assert.deepEqual(
    takes.map((t) => t.name),
    ['mall_rollin', 'garage_reprogram', 'manager_entrance', 'no_bank_link', 'starter_cash', 'card_line'],
  );
  assert.ok(takes[0].keys.length >= 3, 'Scene 1 should have >= 3 varied camera beats');
  assert.ok(takes[5].keys.length >= 3, 'Scene 3 card_line should have >= 3 varied camera beats');
  assert.ok(
    takes.every((t) => t.keys.every((k) => k.move === 'dolly' && (k.push ?? 1) !== 1)),
    'Every camera key across Scenes 1–3 should use smooth continuous dolly motion',
  );
});




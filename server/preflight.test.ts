import test from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import {
  auditLocalResourceCoverage,
  inspectStudioResources,
} from './skillsLoader';
import { resolveWorkspaceRoot } from './projectService';

test('inspectStudioResources discovers real on-disk guides, characters, kits, and engine modules', () => {
  const inv = inspectStudioResources();
  assert.ok(inv.guides.length >= 8, `Expected >= 8 local guides, got ${inv.guides.length}`);
  assert.ok(inv.characters.length >= 20, `Expected >= 20 characters, got ${inv.characters.length}`);
  assert.ok(inv.kits.length >= 6, `Expected >= 6 environment kits, got ${inv.kits.length}`);
  assert.ok(
    inv.engineModules.some((m) => m.includes('chars_full')),
    'Expected studio/src/engine/chars_full module to be discovered',
  );
});

test('auditLocalResourceCoverage passes when script matches built-in Tokyo & Pachinko library kits', () => {
  const inv = inspectStudioResources();
  const audit = auditLocalResourceCoverage(
    '[alley_intro] Gambling is illegal in Japan. [parlor] Inside the pachinko hall, youngman wins tokens at the prize counter.',
    'Tokyo neon night dusk',
    inv,
    ['tokyo_alley', 'pachinko_hall'],
    ['youngman'],
  );
  assert.equal(audit.readyToGenerate, true);
  assert.equal(audit.gaps.length, 0);
  assert.ok(audit.matchedAssets.kits.includes('tokyo_alley'));
  assert.ok(audit.matchedAssets.kits.includes('pachinko_hall'));
});

test('auditLocalResourceCoverage flags missing environment kits & props with user questions and search queries', () => {
  const inv = inspectStudioResources();
  const audit = auditLocalResourceCoverage(
    '[intro] Inside the Mars space station, a giant robot guards the airlock.',
    'Sci-fi orbital sunrise',
    inv,
  );
  assert.equal(audit.readyToGenerate, false);
  assert.ok(audit.gaps.length >= 2, `Expected >= 2 gaps, got ${audit.gaps.length}`);
  const envGap = audit.gaps.find((g) => g.kind === 'environment_kit');
  const propGap = audit.gaps.find((g) => g.kind === 'prop');
  assert.ok(envGap, 'Expected missing space station environment kit gap');
  assert.ok(envGap.searchQuery && envGap.searchQuery.length > 5);
  assert.ok(propGap, 'Expected missing robot prop gap');
  assert.ok(propGap.question.length > 10);
});

test('resolveWorkspaceRoot honors STUDIO_PORTABLE_DIR when set to a valid folder', () => {
  const prev = process.env.STUDIO_PORTABLE_DIR;
  try {
    const tmp = os.tmpdir();
    process.env.STUDIO_PORTABLE_DIR = tmp;
    assert.equal(resolveWorkspaceRoot(), tmp);
  } finally {
    if (prev === undefined) delete process.env.STUDIO_PORTABLE_DIR;
    else process.env.STUDIO_PORTABLE_DIR = prev;
  }
});

import fs from 'node:fs';
import path from 'node:path';
import type {
  CharacterDef,
  EnvironmentKitDef,
  PreflightAuditResult,
  PreflightGap,
  SkillDocSummary,
} from '../src/types/studio';
import { WORKSPACE_ROOT } from './projectService';

const ROOT = WORKSPACE_ROOT;

const SKILL_MANIFEST: Array<{
  id: string;
  title: string;
  category: 'skill' | 'reference' | 'library';
  relativePath: string;
}> = [
  {
    id: 'animated-shorts-kit',
    title: 'AnimatedShortsKit Core Skill',
    category: 'skill',
    relativePath: 'skills/animated-shorts-kit/SKILL.md',
  },
  {
    id: 'master-prompt',
    title: 'Version 6 Master Prompt',
    category: 'skill',
    relativePath: 'skills/animated-shorts-kit/MASTER_PROMPT.md',
  },
  {
    id: 'ricks-blur',
    title: 'Ricks Blur & Thin-Lens DOF',
    category: 'skill',
    relativePath: 'skills/ricks-blur/SKILL.md',
  },
  {
    id: '01_workflow',
    title: '01 · 4-Step Production Workflow',
    category: 'reference',
    relativePath: 'references/01_WORKFLOW.md',
  },
  {
    id: '02_story_formula',
    title: '02 · Story Formula & Hook Rules',
    category: 'reference',
    relativePath: 'references/02_STORY_FORMULA.md',
  },
  {
    id: '03_camera_grammar',
    title: '03 · Measured Camera Grammar',
    category: 'reference',
    relativePath: 'references/03_CAMERA_GRAMMAR.md',
  },
  {
    id: '04_shape_guide',
    title: '04 · Character Shapes & Line Weight',
    category: 'reference',
    relativePath: 'references/04_SHAPE_GUIDE.md',
  },
  {
    id: '05_agent_team',
    title: '05 · Agent Team & Director Prompts',
    category: 'reference',
    relativePath: 'references/05_AGENT_TEAM.md',
  },
  {
    id: '06_checks',
    title: '06 · Logic & Framing Hard Gates',
    category: 'reference',
    relativePath: 'references/06_CHECKS.md',
  },
  {
    id: '07_basic_light',
    title: '07 · Basic Light Rules',
    category: 'reference',
    relativePath: 'references/07_BASIC_LIGHT.md',
  },
  {
    id: '08_premium_light',
    title: '08 · Premium Light (Lite & Full)',
    category: 'reference',
    relativePath: 'references/08_PREMIUM_LIGHT.md',
  },
  {
    id: 'skill_premium_light',
    title: 'Premium Light Skill Calibration',
    category: 'reference',
    relativePath: 'references/SKILL_PREMIUM_LIGHT.md',
  },
  {
    id: 'world_engine',
    title: 'World Engine (rooms, props, practical lights)',
    category: 'reference',
    relativePath: 'references/09_WORLD_ENGINE.md',
  },
  {
    id: 'world_builder',
    title: 'World Builder Skill',
    category: 'skill',
    relativePath: 'skills/world-builder/SKILL.md',
  },
  {
    id: 'style_contract',
    title: 'Style Contract (measured Rick targets: colour, set, props, characters, motion, camera)',
    category: 'reference',
    relativePath: 'references/10_STYLE_CONTRACT.md',
  },
  {
    id: 'hose_characters',
    title: 'Hose Characters (second character family: design contract, cast, acts, expressions)',
    category: 'reference',
    relativePath: 'references/11_HOSE_CHARACTERS.md',
  },
  {
    id: 'blur_guide',
    title: 'Depth-of-Field & Blur Guide',
    category: 'reference',
    relativePath: 'BLUR_GUIDE.md',
  },
  {
    id: 'environments',
    title: 'Environment & Prop Bank',
    category: 'library',
    relativePath: 'library/environments/ENVIRONMENTS.md',
  },
  {
    id: 'characters_guide',
    title: '20-Character Cast Library',
    category: 'library',
    relativePath: 'library/characters/CHARACTERS.md',
  },
  {
    id: 'code_readme',
    title: 'Studio Engine API & Reference',
    category: 'library',
    relativePath: 'studio/CODE_README.md',
  },
];

export const ENVIRONMENT_KITS: EnvironmentKitDef[] = [
  {
    id: 'tokyo_alley',
    name: 'Tokyo Neon Street & Back Alley',
    summary:
      'Wet neon-reflective asphalt, PRIZE HALL & PACHINKO marquee, glowing red izakaya lantern, back-alley exchange window with OPEN sign, calico cat, beer crates, AC units, and blue vending machine.',
    props: ['ExchangeWindow', 'PrizeHallFacade', 'VendingMachine', 'BeerCrates', 'CalicoCat', 'ACUnits'],
    importPath: '../../engine/kits/downtown/town',
  },
  {
    id: 'pachinko_hall',
    name: 'Pachinko Parlor & Prize Counter',
    summary:
      'Crimson diamond carpet, recessed fluorescent strip, illuminated 777 Pachinko cabinets, glossy red swivel barstools, steel-ball bucket towers, and backlit PRIZE COUNTER with CHIPS/COOKIES glass case.',
    props: ['PachinkoAisle', 'PrizeCounter', 'SwivelStools', 'BallBuckets', 'AutoDoor'],
    importPath: '../../engine/kits/grocery/store',
  },
  {
    id: 'downtown',
    name: '1930s Downtown Street',
    summary:
      '28 shop fronts on both sides, asphalt lanes, sidewalks, lamp posts, street clock, classic cars, and parking meters.',
    props: ['Town', 'StreetClock', 'Car', 'Meter', 'townSolids()'],
    importPath: '../../engine/kits/downtown/town',
  },
  {
    id: 'grocery',
    name: 'Corner Grocery & Workshop',
    summary:
      'Striped wallpaper interior, stocked shelves, checkerboard tile floor, counter, shopping carts, wicker baskets, and workshop pegboard.',
    props: ['Set', 'useMats', 'Cart', 'moodAt'],
    importPath: '../../engine/kits/grocery/store',
  },
  {
    id: 'suburb',
    name: 'Suburban Street & Yard',
    summary:
      'Residential houses, lawns, trees, vending machines, prize props, and neighborhood sidewalks.',
    props: ['Suburb', 'Grass', 'Nature', 'Vending'],
    importPath: '../../engine/kits/suburb/suburb',
  },
  {
    id: 'camp',
    name: 'Outdoor Camp & Field',
    summary:
      'Tents, trees, campfire props, and open outdoor terrain for historical or wilderness stories.',
    props: ['CampSet', 'CampNature', 'CampProps'],
    importPath: '../../engine/kits/camp/campSet',
  },
  {
    id: 'world_room',
    name: 'World Engine Interior (any room as data)',
    summary:
      'Any interior built from one RoomSpec: shop, office, bank, clinic, classroom, bar, home, cellar, station hall, arcade. Painted floors and walls, doors and windows with views, 40 prop kinds (shelves with goods, counters and glass cases, signs, machines, crates), practical lights and light presets (shop, warm, day, golden, neon, night, dim). See references/09_WORLD_ENGINE.md.',
    props: ['Room', 'Props', 'Practicals', 'PeopleFX', 'worldSetOpts', 'ROOM_LOOKS'],
    importPath: '../../engine/world',
  },
];

function safeRead(relPath: string): string {
  try {
    return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
  } catch {
    return '';
  }
}

export function listSkillDocs(includeContent = false): SkillDocSummary[] {
  return SKILL_MANIFEST.map((item) => {
    const raw = safeRead(item.relativePath);
    const cleaned = raw
      .replace(/^---[\s\S]*?---\s*/, '')
      .replace(/\s+/g, ' ')
      .trim();
    return {
      ...item,
      charCount: raw.length,
      excerpt: cleaned.slice(0, 180) + (cleaned.length > 180 ? '…' : ''),
      ...(includeContent ? { content: raw } : {}),
    };
  });
}

export function getSkillDocContent(id: string): SkillDocSummary | null {
  const item = SKILL_MANIFEST.find((m) => m.id === id);
  if (!item) return null;
  const raw = safeRead(item.relativePath);
  return {
    ...item,
    charCount: raw.length,
    excerpt: raw.slice(0, 180),
    content: raw,
  };
}

export function loadCharactersLibrary(): CharacterDef[] {
  const raw = safeRead('library/characters/characters.json');
  try {
    return JSON.parse(raw) as CharacterDef[];
  } catch {
    return [];
  }
}

export function loadExampleTemplates(): Record<string, string> {
  const files = [
    'timeline.ts',
    'stage.ts',
    'takes.ts',
    'set.tsx',
    'look.ts',
    'solids.ts',
  ];
  const out: Record<string, string> = {};
  for (const f of files) {
    out[f] = safeRead(path.join('studio/src/videos/01_example', f));
  }
  return out;
}

export interface StudioResourceInventory {
  guides: Array<{ id: string; title: string; relativePath: string; available: boolean }>;
  characters: CharacterDef[];
  kits: EnvironmentKitDef[];
  engineModules: string[];
  supportedActions: string[];
  supportedExpressions: string[];
  supportedPropFlags: string[];
}

export const SUPPORTED_ENGINE_ACTIONS = [
  'idle',
  'walk',
  'present',
  'wave',
  'cheer',
  'think',
  'shock',
  'point',
  'push',
  'carry',
  'talk',
  'laugh',
  'shrug',
  'sit',
  'work',
  // hose family emotion acts (stick characters map these to their nearest act)
  'shockFace',
  'cry',
  'fists',
  'scratch',
  'scheme',
  'bored',
  'fingerGuns',
  'sneak',
  'jump',
  'nervous',
  'facepalm',
  'dance',
  'strut',
  'run',
];

export const SUPPORTED_ENGINE_EXPRESSIONS = [
  'neutral',
  'happy',
  'grin',
  'proud',
  'smug',
  'sad',
  'angry',
  'shock',
  'worried',
  'curious',
  'amused',
  'skeptical',
  'idea',
  // hose family expressions (stick characters map these to their nearest expression)
  'cry',
  'confused',
  'sly',
  'bored',
  'nervous',
  'laugh',
  'scared',
  'disgust',
  'love',
  'deadpan',
  'rage',
];

export const SUPPORTED_PROP_FLAGS = ['sit', 'basket', 'gloves', 'watch', 'lantern'];

/**
 * Dynamically inspects every local rule guide, skill doc, character library entry,
 * environment kit, and studio engine module on disk before AI video generation.
 */
export function inspectStudioResources(): StudioResourceInventory {
  const guides = SKILL_MANIFEST.map((m) => ({
    id: m.id,
    title: m.title,
    relativePath: m.relativePath,
    available: fs.existsSync(path.join(ROOT, m.relativePath)),
  })).filter((g) => g.available);

  const engineDir = path.join(ROOT, 'studio', 'src', 'engine');
  const engineModules: string[] = [];
  if (fs.existsSync(engineDir)) {
    for (const entry of fs.readdirSync(engineDir, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        engineModules.push(`studio/src/engine/${entry.name}`);
      }
    }
  }

  return {
    guides,
    characters: loadCharactersLibrary(),
    kits: ENVIRONMENT_KITS,
    engineModules: engineModules.sort(),
    supportedActions: SUPPORTED_ENGINE_ACTIONS,
    supportedExpressions: SUPPORTED_ENGINE_EXPRESSIONS,
    supportedPropFlags: SUPPORTED_PROP_FLAGS,
  };
}

const KNOWN_KIT_KEYWORDS: Record<EnvironmentKitDef['id'], RegExp> = {
  tokyo_alley: /\b(tokyo|japan|japanese|alley|neon|izakaya|exchange window|vending|shinjuku|shibuya|gambling)\b/i,
  pachinko_hall: /\b(pachinko|parlor|arcade|prize counter|tokens?|slot|casino|gambling hall)\b/i,
  downtown: /\b(downtown|sidewalk|city street|main street|shop front|storefront|1930s|parking meter|clock|classic car)\b/i,
  grocery: /\b(grocery|supermarket|store|aisle|shopping cart|checkout|counter|workshop|shelves)\b/i,
  suburb: /\b(suburb|house|yard|lawn|neighborhood|driveway|porch|residential)\b/i,
  camp: /\b(camp|campfire|tent|forest|woods|wilderness|field|outdoor)\b/i,
  world_room: /\b(office|bank|shop|clinic|hospital|classroom|school|bar|restaurant|cafe|kitchen|living room|bedroom|cellar|basement|lobby|station|museum|library|warehouse|factory)\b/i,
};

const UNSUPPORTED_ENV_PATTERNS: Array<{
  pattern: RegExp;
  label: string;
  fallback: string;
  searchQuery: string;
}> = [
  {
    pattern: /\b(space\s*station|spaceship|mars|moon\s+base|orbit|astronaut|rocket\s+launch)\b/i,
    label: 'Outer space / spacecraft environment',
    fallback: 'Dark night-sky stylized set built from custom props or camp/downtown sky',
    searchQuery: 'spacecraft interior architectural layout and visual lighting reference',
  },
  {
    pattern: /\b(underwater|submarine|ocean\s+floor|coral\s+reef|deep\s+sea)\b/i,
    label: 'Underwater / submarine environment',
    fallback: 'Custom moody blue-lit interior using grocery/pachinko_hall framing',
    searchQuery: 'submarine control room and underwater lighting visual reference',
  },
  {
    pattern: /\b(medieval|castle|knight|dungeon|ancient\s+rome|colosseum|pyramid|egypt)\b/i,
    label: 'Historical / ancient architecture environment',
    fallback: 'Adapt downtown or camp kit with stone/wood surface overrides',
    searchQuery: 'historical architecture visual design details and period clothing reference',
  },
  {
    pattern: /\b(hospital|operating\s+room|emergency\s+room|clinic|laboratory|science\s+lab)\b/i,
    label: 'Hospital / laboratory interior kit',
    fallback: 'Adapt grocery or pachinko_hall interior with white/tile PBR surfaces',
    searchQuery: 'hospital room or laboratory layout lighting and equipment visual reference',
  },
  {
    pattern: /\b(airport|airplane|cockpit|train\s+station|subway|metro\s+car)\b/i,
    label: 'Airport / transit interior kit',
    fallback: 'Adapt downtown facade or interior counter layout',
    searchQuery: 'airport terminal or train cabin interior architectural visual reference',
  },
  {
    pattern: /\b(courtroom|prison|jail\s+cell|bank\s+vault|stock\s+exchange|wall\s+street)\b/i,
    label: 'Courtroom / bank vault / financial interior',
    fallback: 'Adapt grocery counter or downtown storefront with wood/brass materials',
    searchQuery: 'courtroom or bank vault interior architecture and prop details',
  },
];

const UNSUPPORTED_PROP_PATTERNS: Array<{
  pattern: RegExp;
  label: string;
  fallback: string;
}> = [
  {
    pattern: /\b(dragon|dinosaur|horse|dog|elephant|shark|robot|mech)\b/i,
    label: 'Custom creature / animal / robot rig (only CalicoCat + 20 human characters exist in library)',
    fallback: 'Use existing character cast or stylized prop silhouette',
  },
  {
    pattern: /\b(helicopter|fighter\s+jet|tank|pirate\s+ship|yacht|motorcycle)\b/i,
    label: 'Custom hero vehicle (only classic sedan cars exist in engine)',
    fallback: 'Stage with classic car props or keep vehicle implied off-camera',
  },
];

/**
 * Deterministic local audit checking a script + mood prompt against real on-disk
 * libraries, guides, kits, and engine modules BEFORE calling AI generation.
 */
export function auditLocalResourceCoverage(
  script: string,
  moodPrompt: string,
  inventory: StudioResourceInventory,
  selectedKits: string[] = [],
  selectedCast: string[] = [],
): PreflightAuditResult {
  const combined = `${script}\n${moodPrompt}`.trim();
  const matchedKits = new Set<string>(selectedKits.filter((k) => inventory.kits.some((ik) => ik.id === k)));

  for (const kit of inventory.kits) {
    const rx = KNOWN_KIT_KEYWORDS[kit.id];
    if (rx && rx.test(combined)) {
      matchedKits.add(kit.id);
    }
  }

  const matchedChars = new Set<string>(
    selectedCast.filter((c) => inventory.characters.some((ic) => ic.id === c)),
  );
  for (const ch of inventory.characters) {
    const idRx = new RegExp(`\\b${ch.id}\\b`, 'i');
    if (idRx.test(combined)) {
      matchedChars.add(ch.id);
    }
  }

  const gaps: PreflightGap[] = [];

  for (const envCheck of UNSUPPORTED_ENV_PATTERNS) {
    if (envCheck.pattern.test(combined)) {
      gaps.push({
        id: `env_${gaps.length + 1}`,
        kind: 'environment_kit',
        item: envCheck.label,
        reason: `No dedicated "${envCheck.label}" kit exists in library/environments (${inventory.kits.map((k) => k.id).join(', ')}).`,
        suggestedFallback: envCheck.fallback,
        recommendedAction: 'ask_user',
        question: `Our environment library doesn't include a "${envCheck.label}" kit yet. Should we adapt ${envCheck.fallback}, or do you want us to research visual details online first?`,
        searchQuery: envCheck.searchQuery,
      });
    }
  }

  for (const propCheck of UNSUPPORTED_PROP_PATTERNS) {
    if (propCheck.pattern.test(combined)) {
      gaps.push({
        id: `prop_${gaps.length + 1}`,
        kind: 'prop',
        item: propCheck.label,
        reason: 'Not present in studio/src/engine/kits or library/characters.',
        suggestedFallback: propCheck.fallback,
        recommendedAction: 'ask_user',
        question: `This script mentions "${propCheck.label}" which isn't in our local asset library. How would you like to stage it (e.g., ${propCheck.fallback})?`,
      });
    }
  }

  // Flag if script contains specific real-world dates/laws/places/brands that may benefit from online fact/visual lookup
  const hasRealWorldHistoryOrPlace =
    /\b(1[6-9]\d{2}|20[0-2]\d|law|invented|real\s+story|true\s+story|billion|million|company|founded|country)\b/i.test(
      combined,
    ) && matchedKits.size === 0;

  if (hasRealWorldHistoryOrPlace) {
    gaps.push({
      id: `ref_${gaps.length + 1}`,
      kind: 'fact_or_reference',
      item: 'Real-world visual & historical reference details',
      reason: 'The script references real-world places, history, or facts not covered by local library presets.',
      suggestedFallback: 'Proceed using general Rick’s Clips stylized downtown/grocery staging',
      recommendedAction: 'search_online',
      question: 'Would you like to search online for accurate visual/historical details for this story, or specify the setting and props yourself?',
      searchQuery: `${script.replace(/\[[^\]]+\]/g, '').trim().slice(0, 140)} visual details setting architecture`,
    });
  }

  if (matchedKits.size === 0 && gaps.every((g) => g.kind !== 'environment_kit')) {
    gaps.push({
      id: `kit_pick`,
      kind: 'creative_choice',
      item: 'Environment kit selection',
      reason: `Script didn't clearly match one of the ${inventory.kits.length} built-in kits (${inventory.kits.map((k) => k.id).join(', ')}).`,
      suggestedFallback: 'Use downtown + grocery kits with matching lighting mood',
      recommendedAction: 'ask_user',
      question: `Which built-in environment kit fits best (${inventory.kits.map((k) => k.id).join(', ')}), or describe the setting you want?`,
    });
  }

  return {
    readyToGenerate: gaps.length === 0,
    checked: {
      guides: inventory.guides.map((g) => g.title),
      charactersCount: inventory.characters.length,
      kits: inventory.kits.map((k) => k.id),
      engineModules: inventory.engineModules,
    },
    matchedAssets: {
      kits: [...matchedKits],
      characters: [...matchedChars],
      rulesApplied: inventory.guides.slice(0, 8).map((g) => g.id),
    },
    gaps,
    summary:
      gaps.length === 0
        ? `All required assets and rules matched local library (${inventory.guides.length} guides, ${inventory.characters.length} characters, ${inventory.kits.length} kits).`
        : `Checked ${inventory.guides.length} guides, ${inventory.kits.length} kits, and ${inventory.engineModules.length} engine modules — found ${gaps.length} item(s) not in the local library.`,
    source: 'local',
  };
}

export type AgentRole = 'scriptwriter' | 'builder' | 'director' | 'lighting' | 'gate_fixer';

/**
 * Dynamically compiles the real AnimatedShortsKit skill files from disk into
 * role-specific system instructions for the AI model.
 */
export function buildSkillSystemPrompt(role: AgentRole): string {
  const coreSkill = safeRead('skills/animated-shorts-kit/SKILL.md');
  const workflow = safeRead('references/01_WORKFLOW.md');
  const storyFormula = safeRead('references/02_STORY_FORMULA.md');
  const cameraGrammar = safeRead('references/03_CAMERA_GRAMMAR.md');
  const shapeGuide = safeRead('references/04_SHAPE_GUIDE.md');
  const checks = safeRead('references/06_CHECKS.md');
  const basicLight = safeRead('references/07_BASIC_LIGHT.md');
  const premiumLight = safeRead('references/08_PREMIUM_LIGHT.md');
  const ricksBlur = safeRead('skills/ricks-blur/SKILL.md');
  const envs = safeRead('library/environments/ENVIRONMENTS.md');
  const charsJson = safeRead('library/characters/characters.json');
  const codeReadme = safeRead('studio/CODE_README.md');
  const worldEngine = safeRead('references/09_WORLD_ENGINE.md');
  const worldBuilder = safeRead('skills/world-builder/SKILL.md');
  const worldExample = safeRead('studio/src/videos/04_prize_counter/set.tsx');
  const styleContract = safeRead('references/10_STYLE_CONTRACT.md');
  const hoseChars = safeRead('references/11_HOSE_CHARACTERS.md');
  const examples = loadExampleTemplates();

  const header = `You are an expert animated-short technical director operating inside AnimatedShorts Studio.
You MUST strictly obey the user's AnimatedShortsKit skill files and studio engine contracts below. Never invent non-existent engine imports or unsupported character IDs.

=== CORE SKILL (skills/animated-shorts-kit/SKILL.md) ===
${coreSkill}

=== WORKFLOW (references/01_WORKFLOW.md) ===
${workflow}
`;

  if (role === 'scriptwriter') {
    return `${header}
=== STORY FORMULA (references/02_STORY_FORMULA.md) ===
${storyFormula}

=== AVAILABLE CHARACTERS: two families (library/characters/characters.json) ===
${charsJson}

=== ENVIRONMENT & PROP BANK (library/environments/ENVIRONMENTS.md) ===
${envs}

TASK RULES:
- Write 45-65 second viral animated-short narration scripts (approx 125-185 words).
- Open with a sharp one-sentence hook. NEVER start with a year or "Once upon a time".
- Insert [shotname] beat markers inline before each visual beat (e.g. [hook], [problem], [idea], [build], [twist], [payoff]). Use short lowercase snake_case shot names.
- Cast strictly from the ready character IDs above. There are two character families: stick (ids without a prefix) and hose (ids starting with 'hose_', rubber-hose cartoon people). Use one family for the whole video: the family of the user's preferred cast, otherwise stick. Hose characters suit big emotional reactions (shock, crying, rage, scheming). Reuse the existing kits (downtown, grocery, suburb, camp) when they fit; any other interior (shop, office, hall, home, arcade) is built later with the World Engine, so describe it concretely (wall colour, the big sign text, what is on the shelves and counters, the light source).
`;
  }

  const engineReference = `
=== STUDIO ENGINE API (studio/CODE_README.md) ===
${codeReadme}

=== EXACT WORKING EXAMPLE FILES (studio/src/videos/01_example/*) ===
--- stage.ts ---
${examples['stage.ts']}
--- takes.ts ---
${examples['takes.ts']}
--- set.tsx ---
${examples['set.tsx']}
--- look.ts ---
${examples['look.ts']}
--- solids.ts ---
${examples['solids.ts']}

=== AVAILABLE CHARACTERS ===
${charsJson}

=== ENVIRONMENT KITS ===
${envs}

=== WORLD ENGINE: any interior as data (references/09_WORLD_ENGINE.md) ===
${worldEngine}

=== WORLD BUILDER SKILL (skills/world-builder/SKILL.md) ===
${worldBuilder}

=== WORKING WORLD SET (studio/src/videos/04_prize_counter/set.tsx) ===
${worldExample}

=== STYLE CONTRACT: measured targets every video must hit (references/10_STYLE_CONTRACT.md) ===
${styleContract}

=== HOSE CHARACTERS: second character family (references/11_HOSE_CHARACTERS.md) ===
${hoseChars}

CRITICAL ENGINE CONSTRAINTS:
- Valid character IDs ('who'): stick family: goldman, woman, man, grandma, youngman, youngwoman, shopper, shopper2, kid, magee, preacher, rancher, cop, nurse, teacher, banker, oldman, paperboy, mechanic, baker. Hose family: hose_man, hose_woman, hose_clerk, hose_boss, hose_grandpa, hose_kid, hose_granny, hose_girl, hose_nurse.
- CHARACTER FAMILY: keep one family per video, the family of the selected cast (hose if any selected id starts with 'hose_'). Both families take the same PersonP fields, seq(...), walkSpeed(who) / sprintSpeed(who) and camera subjects; never hand-tune hose proportions or colours in a video, add new hose people only through defineHose() in chars_hose/cast.ts.
- Valid actions ('act'): idle, walk, talk, point, cross, flex, shrug, slump, bounce, cheer, tired, tiredWalk, wink, lookSide, think, present, proud, eureka, wave, stomp, shout, panicJump, sprint, push, pull, drive, floorSit, plus the emotion acts shockFace, cry, fists, scratch, scheme, bored, fingerGuns, sneak, jump, nervous, laugh, facepalm, dance, strut, run (full on hose characters, nearest match on stick characters).
- Valid expressions ('expr'): neutral, happy, grin, proud, smug, smirk, sad, angry, rage, shock, surprised, worried, tired, wink, closed, fake, plus cry, confused, sly, bored, deadpan, nervous, laugh, scared, disgust, love. Emotion acts pick a matching expression when 'expr' is left out.
- Supported optional PersonP prop/pose flags: sit: true (seated on barstool/chair), basket: true (holding steel-ball bucket/basket), gloves: true (holding bottle/item), watch: true (holding glowing token/cash).
- Supported Environment Kits: tokyo_alley (Neon Tokyo night street + PRIZE HALL + hidden back alley exchange window), pachinko_hall (Pachinko parlor aisle + Prize Counter), downtown, grocery, suburb, camp. Include kit tags in set.tsx comments if using tokyo_alley or pachinko_hall so the live 3D stage renders them automatically.
- VISUAL QUALITY BAR: Always stage dramatic warm-vs-cool contrast (deep indigo/cobalt night shadows against warm amber window/interior pools), ground every character at y = 0 with >= 0.75 m spacing, give characters expressive reactions via seq(lf, [...]), and use smooth continuous camera push-ins with ricks-blur DOF on close/medium shots.
- SET CHOICE: use a fixed kit (downtown, grocery, suburb, camp) only when the story happens in that kind of place. For every other interior, write set.tsx with the World Engine exactly as in 04_prize_counter: import {Room, PeopleFX, worldSetOpts, type RoomSpec} from '../../engine/world', export SET_OPTS = worldSetOpts('<preset>'), one RoomSpec of data, SetBefore renders <Room spec={...} f={f} /> and <PeopleFX people={st.people} />. Only use prop kinds, paint kinds, practical kinds and ROOM_LOOKS presets listed in 09_WORLD_ENGINE.md, and follow its art rules (high-key shops, flat walls, few big goods, readable background in wides).
- PROP IMPORTANCE: decide a tier for every prop before writing set.tsx. 'hero' (full 3D) only for the 1-3 objects an actor touches, holds, sits on or points at, or a take frames closely; 'set' (simple 3D) for furniture and architecture; 'card' (flat 2D illustrated card, like the characters) for all small dressing: goods, bottles, jars, plush, packs. Shelves and display cases already fill with card goods; set their words to the story's products (e.g. words: ['RAMEN', 'SODA']). Use {kind: 'card', card: {kind, color, word}} for single small items.
- STYLE CONTRACT (10_STYLE_CONTRACT.md): characters mostly stand and react; walking is at most 1 shot in 8 and only when the story needs travel (walk pace 1.5 = 3 steps/s, path speed from the contract so feet do not slide); motion comes from the camera (a slow push or drift on almost every take) and from cuts every 2-5 s; talking characters get talk: true; excited beats use 'bounce' or 'cheer', not walking. Shelves are stocked about 60 % (full: 0.6), walls stay mostly empty flat paint.
- Every shot name in timeline.ts SHOT_START / SHOT_REAL MUST have a matching switch case in stage.ts and a matching Take in takes.ts.
- All imports inside studio/src/videos/<id>/*.ts MUST use relative paths '../../engine/...' exactly as in 01_example.
`;

  if (role === 'director') {
    return `${header}
=== CAMERA GRAMMAR (references/03_CAMERA_GRAMMAR.md) ===
${cameraGrammar}

=== RICKS BLUR & DEPTH-OF-FIELD (skills/ricks-blur/SKILL.md) ===
${ricksBlur}

=== HARD GATES (references/06_CHECKS.md) ===
${checks}
${engineReference}
Focus on crafting cinematic, continuous camera takes in takes.ts using K(time, subject, size, az, el, fov, opts) with deliberate ricks-blur DOF (ECU: 15, CU: 13, MCU: 12, MS: 10, FS/WS/EWS: 0) and zero CAMIN/CAMFACE/CROP/OCCL gate errors.`;
  }

  if (role === 'lighting') {
    return `${header}
=== BASIC LIGHT (references/07_BASIC_LIGHT.md) ===
${basicLight}

=== PREMIUM LIGHT (references/08_PREMIUM_LIGHT.md) ===
${premiumLight.slice(0, 6000)}
${engineReference}
For World Engine sets the room preset (worldSetOpts / RoomSpec.look) and the practicals in set.tsx do the lighting; look.ts then uses TOD [[0, 'indoor']] and MOOD = () => 0.
Focus on look.ts (TOD transitions: 'day' | 'golden' | 'workshop' | 'indoor', INTERIOR practical lighting coordinates, MOOD curve 0..1) and complementary warm-orange vs cool-teal atmosphere.`;
  }

  if (role === 'gate_fixer') {
    return `${header}
=== HARD GATES (references/06_CHECKS.md) ===
${checks}

=== CAMERA GRAMMAR (references/03_CAMERA_GRAMMAR.md) ===
${cameraGrammar}

=== SHAPE GUIDE (references/04_SHAPE_GUIDE.md) ===
${shapeGuide}
${engineReference}
You are fixing real TypeScript errors and engine hard-gate failures (LOGIC, FLOOR, CAMIN, CAMFACE, CROP, OCCL, FGBLOCK). Fix the root cause cleanly in stage.ts, takes.ts, set.tsx, look.ts, or solids.ts without breaking any imports or shot names.`;
  }

  // 'builder' — full end-to-end scene & camera code generator
  return `${header}
=== STORY FORMULA ===
${storyFormula}

=== CAMERA GRAMMAR ===
${cameraGrammar}

=== RICKS BLUR & DOF ===
${ricksBlur}

=== HARD GATES ===
${checks}

=== LIGHTING ===
${basicLight}
${engineReference}`;
}

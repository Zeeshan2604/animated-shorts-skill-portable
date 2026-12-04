import fs from 'node:fs';
import path from 'node:path';
import type {
  CharacterDef,
  EnvironmentKitDef,
  SkillDocSummary,
} from '../src/types/studio';

const ROOT = process.cwd();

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

=== AVAILABLE 20 CHARACTERS (library/characters/characters.json) ===
${charsJson}

=== ENVIRONMENT & PROP BANK (library/environments/ENVIRONMENTS.md) ===
${envs}

TASK RULES:
- Write 45-65 second viral animated-short narration scripts (approx 125-185 words).
- Open with a sharp one-sentence hook. NEVER start with a year or "Once upon a time".
- Insert [shotname] beat markers inline before each visual beat (e.g. [hook], [problem], [idea], [build], [twist], [payoff]). Use short lowercase snake_case shot names.
- Cast strictly from the 20 ready character IDs above and reuse the existing kits (downtown, grocery, suburb, camp).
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

CRITICAL ENGINE CONSTRAINTS:
- Valid character IDs ('who'): goldman, woman, man, grandma, youngman, youngwoman, shopper, shopper2, kid, magee, preacher, rancher, cop, nurse, teacher, banker, oldman, paperboy, mechanic, baker.
- Valid actions ('act'): idle, walk, present, wave, cheer, think, shock, point, push, carry, talk, laugh, shrug, sit, work.
- Valid expressions ('expr'): neutral, happy, grin, proud, smug, sad, angry, shock, worried, curious, amused, skeptical, idea.
- Supported optional PersonP prop/pose flags: sit: true (seated on barstool/chair), basket: true (holding steel-ball bucket/basket), gloves: true (holding bottle/item), watch: true (holding glowing token/cash).
- Supported Environment Kits: tokyo_alley (Neon Tokyo night street + PRIZE HALL + hidden back alley exchange window), pachinko_hall (Pachinko parlor aisle + Prize Counter), downtown, grocery, suburb, camp. Include kit tags in set.tsx comments if using tokyo_alley or pachinko_hall so the live 3D stage renders them automatically.
- VISUAL QUALITY BAR: Always stage dramatic warm-vs-cool contrast (deep indigo/cobalt night shadows against warm amber window/interior pools), ground every character at y = 0 with >= 0.75 m spacing, give characters expressive reactions via seq(lf, [...]), and use smooth continuous camera push-ins with ricks-blur DOF on close/medium shots.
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
Focus on look.ts (TOD transitions: 'day' | 'golden' | 'workshop', INTERIOR practical lighting coordinates, MOOD curve 0..1) and complementary warm-orange vs cool-teal atmosphere.`;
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

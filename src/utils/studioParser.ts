import type {
  CaptionGroup,
  GateIssue,
  GateReport,
  ParsedCar,
  ParsedLook,
  ParsedPerson,
  ParsedTake,
  ParsedTakeKey,
  ParsedTimeline,
  ShotSize,
  TodName,
  WordTiming,
} from '../types/studio';

export const RICKS_BLUR_DEFAULT_DOF: Record<ShotSize, number> = {
  ECU: 15,
  CU: 13,
  MCU: 12,
  MS: 10,
  FS: 0,
  WS: 0,
  EWS: 0,
};

export function validateProjectSlug(raw: string): {
  valid: boolean;
  slug: string;
  error?: string;
} {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '');
  if (!cleaned) {
    return { valid: false, slug: '', error: 'Project ID cannot be empty.' };
  }
  if (cleaned.startsWith('_')) {
    return {
      valid: false,
      slug: cleaned,
      error: 'Project ID cannot start with an underscore.',
    };
  }
  if (cleaned.length < 2 || cleaned.length > 48) {
    return {
      valid: false,
      slug: cleaned,
      error: 'Project ID must be between 2 and 48 characters.',
    };
  }
  return { valid: true, slug: cleaned };
}

function extractBalanced(
  src: string,
  startIdx: number,
  openCh: string,
  closeCh: string,
): string | null {
  let depth = 0;
  let inStr: string | null = null;
  let escaped = false;
  let begin = -1;
  for (let i = startIdx; i < src.length; i++) {
    const ch = src[i];
    if (inStr) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === inStr) {
        inStr = null;
      }
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      inStr = ch;
      continue;
    }
    if (ch === openCh) {
      if (depth === 0) begin = i;
      depth++;
    } else if (ch === closeCh) {
      depth--;
      if (depth === 0 && begin !== -1) {
        return src.slice(begin, i + 1);
      }
    }
  }
  return null;
}

function parseLooseJsLiteral<T>(literal: string, fallback: T): T {
  try {
    // Single-pass string- and comment-aware normalizer:
    // preserves double-quoted strings (including apostrophes like "there's"),
    // converts single-quoted JS strings to valid JSON strings, strips comments
    // outside strings, quotes unquoted object keys, and strips trailing commas.
    const tokenRe =
      /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g;
    const stringStash: string[] = [];
    const masked = literal.replace(tokenRe, (match) => {
      if (match.startsWith('/*') || match.startsWith('//')) {
        return '';
      }
      let jsonStr: string;
      if (match.startsWith("'")) {
        const inner = match
          .slice(1, -1)
          .replace(/\\(.)/g, (_, ch: string) => (ch === "'" ? "'" : `\\${ch}`))
          .replace(/(^|[^\\])((?:\\\\)*)"/g, '$1$2\\"')
          .replace(/\r/g, '\\r')
          .replace(/\n/g, '\\n');
        jsonStr = `"${inner}"`;
      } else {
        jsonStr = match;
      }
      const id = stringStash.push(jsonStr) - 1;
      return `\uE000STR_${id}\uE001`;
    });

    const jsonish = masked
      .replace(/([{,]\s*)([a-zA-Z_$][a-zA-Z0-9_$]*)(\s*:)/g, '$1"$2"$3')
      .replace(/,(\s*[}\]])/g, '$1')
      .replace(/\uE000STR_(\d+)\uE001/g, (_, idx: string) => stringStash[Number(idx)]);

    return JSON.parse(jsonish) as T;
  } catch {
    return fallback;
  }
}

export function parseTimelineSource(code: string): ParsedTimeline {
  const fpsMatch = code.match(/export\s+const\s+FPS\s*=\s*(\d+)/);
  const fps = fpsMatch ? Number(fpsMatch[1]) : 30;

  const endRealMatch = code.match(/export\s+const\s+END_REAL\s*=\s*([0-9.]+)/);
  const voiceEndMatch = code.match(/export\s+const\s+VOICE_END\s*=\s*([0-9.]+)/);
  const oldTotalMatch = code.match(/export\s+const\s+OLD_TOTAL\s*=\s*(\d+)/);

  const wordsDecl = code.indexOf('export const WORDS');
  let words: WordTiming[] = [];
  if (wordsDecl !== -1) {
    const eq = code.indexOf('=', wordsDecl);
    const arrText = eq !== -1 ? extractBalanced(code, eq, '[', ']') : null;
    if (arrText) {
      words = parseLooseJsLiteral<WordTiming[]>(arrText, []);
    }
  }

  const capsDecl = code.indexOf('export const CAPS');
  let caps: CaptionGroup[] = [];
  if (capsDecl !== -1) {
    const eq = code.indexOf('=', capsDecl);
    const arrText = eq !== -1 ? extractBalanced(code, eq, '[', ']') : null;
    if (arrText) {
      caps = parseLooseJsLiteral<CaptionGroup[]>(arrText, []);
    }
  }

  const shotStartDecl = code.indexOf('export const SHOT_START');
  let shotStart: Record<string, number> = {};
  if (shotStartDecl !== -1) {
    const eq = code.indexOf('=', shotStartDecl);
    const objText = eq !== -1 ? extractBalanced(code, eq, '{', '}') : null;
    if (objText) {
      shotStart = parseLooseJsLiteral<Record<string, number>>(objText, {});
    }
  }

  const shotRealDecl = code.indexOf('export const SHOT_REAL');
  let shotReal: Record<string, number> = {};
  if (shotRealDecl !== -1) {
    const eq = code.indexOf('=', shotRealDecl);
    const objText = eq !== -1 ? extractBalanced(code, eq, '{', '}') : null;
    if (objText) {
      shotReal = parseLooseJsLiteral<Record<string, number>>(objText, {});
    }
  }

  const endReal = endRealMatch
    ? Number(endRealMatch[1])
    : words.length > 0
      ? Math.max(...words.map((w) => w[2])) + 0.5
      : 5.0;
  const voiceEnd = voiceEndMatch ? Number(voiceEndMatch[1]) : endReal;
  const totalFrames = oldTotalMatch
    ? Math.max(1, Number(oldTotalMatch[1]))
    : Math.max(1, Math.round(endReal * fps));

  const shotOrder = Object.entries(shotReal)
    .sort((a, b) => a[1] - b[1])
    .map(([name]) => name);

  if (shotOrder.length === 0 && Object.keys(shotStart).length > 0) {
    for (const [name] of Object.entries(shotStart).sort((a, b) => a[1] - b[1])) {
      shotOrder.push(name);
    }
  }

  return {
    fps,
    totalFrames,
    endReal,
    voiceEnd,
    words,
    caps,
    shotStart,
    shotReal,
    shotOrder,
  };
}

export function getShotAtFrame(
  timeline: ParsedTimeline,
  frame: number,
): { name: string; startFrame: number; localFrame: number; t: number } {
  const entries = Object.entries(timeline.shotStart).sort((a, b) => a[1] - b[1]);
  if (entries.length === 0) {
    return {
      name: 'intro',
      startFrame: 0,
      localFrame: Math.max(0, frame),
      t: Math.min(1, Math.max(0, frame / Math.max(1, timeline.totalFrames))),
    };
  }
  let idx = 0;
  for (let i = 0; i < entries.length; i++) {
    if (entries[i][1] <= frame) idx = i;
  }
  const [name, startFrame] = entries[idx];
  const nextStart =
    idx + 1 < entries.length ? entries[idx + 1][1] : timeline.totalFrames;
  const dur = Math.max(1, nextStart - startFrame);
  const localFrame = Math.max(0, frame - startFrame);
  return {
    name,
    startFrame,
    localFrame,
    t: Math.min(1, Math.max(0, localFrame / dur)),
  };
}

/**
 * Exact caption rule matching studio/src/engine/render/Video.tsx:
 * 1-3 words, lowercase, stripped quotation marks, end = WORDS[b][2] + 0.6, hard swap on next group.
 */
export function getCaptionAtFrame(
  timeline: ParsedTimeline,
  frame: number,
  leadInSec = 0,
): string | null {
  const { words, caps, fps } = timeline;
  if (!words.length || !caps.length) return null;
  const t = frame / fps;
  const effectiveT = t + Math.max(0, leadInSec);
  let ci = -1;
  for (let i = 0; i < caps.length; i++) {
    const startIdx = caps[i][0];
    if (words[startIdx] && words[startIdx][1] <= effectiveT) {
      ci = i;
    }
  }
  if (ci < 0) return null;
  const [a, b] = caps[ci];
  if (!words[b]) return null;
  const end = words[b][2] + 0.6;
  const next =
    caps[ci + 1] && words[caps[ci + 1][0]] ? words[caps[ci + 1][0]][1] : 1e9;
  if (t > Math.min(end, next)) return null;
  return words
    .slice(a, b + 1)
    .map((w) => w[0])
    .join(' ')
    .replace(/["\u201d\u201c]/g, '')
    .toLowerCase();
}

function evalSimpleNumberExpr(
  expr: string,
  fallback = 0,
  localFrame = 0,
  vars: Record<string, number> = {},
): number {
  const walkT = Math.min(1, Math.max(0, localFrame / 90));
  const env: Record<string, number> = {
    walkT,
    lf: localFrame,
    ...vars,
  };
  let clean = expr.trim();
  // Replace longer variable names first so e.g. atmX replaces before x
  const keys = Object.keys(env).sort((a, b) => b.length - a.length);
  for (const k of keys) {
    clean = clean.replace(new RegExp(`\\b${k}\\b`, 'g'), `(${env[k]})`);
  }
  // Allow safe numeric math expressions + Math.{min,max,abs,sin,cos,pow,floor,ceil,round,PI}
  const stripped = clean
    .replace(/Math\.(min|max|abs|sin|cos|pow|floor|ceil|round|PI)\b/g, '')
    .replace(/\s+/g, '');
  if (/^[0-9.+\-*/(),?:<>=!&|]+$/.test(stripped)) {
    try {
      const val = Function(`"use strict"; return (${clean});`)() as number | boolean;
      if (typeof val === 'boolean') return val ? 1 : 0;
      if (typeof val === 'number' && Number.isFinite(val)) return val;
    } catch {
      return fallback;
    }
  }
  const n = Number(clean);
  return Number.isFinite(n) ? n : fallback;
}

function extractNumericConstVars(
  codeSlice: string,
  localFrame: number,
  seedVars: Record<string, number> = {},
): Record<string, number> {
  const vars: Record<string, number> = { ...seedVars };
  const declRe = /\bconst\s+([a-zA-Z_$][a-zA-Z0-9_$]*)\s*(?::\s*number\s*)?=\s*([^;\n]+);/g;
  let m: RegExpExecArray | null;
  while ((m = declRe.exec(codeSlice)) !== null) {
    const name = m[1];
    const rhs = m[2].trim();
    if (name === 's' || name === 'P' || name === 'K' || rhs.startsWith('[') || rhs.startsWith('{') || rhs.startsWith("'") || rhs.startsWith('"')) {
      continue;
    }
    const v = evalSimpleNumberExpr(rhs, Number.NaN, localFrame, vars);
    if (Number.isFinite(v)) {
      vars[name] = v;
    }
  }
  return vars;
}

function parseVec3(
  raw: string,
  localFrame = 0,
  vars: Record<string, number> = {},
): [number, number, number] {
  const inner = raw.replace(/^\[|\]$/g, '');
  // Split on top-level commas (respecting parentheses like Math.min(1, ...))
  const parts: string[] = [];
  let depth = 0;
  let cur = '';
  for (let i = 0; i < inner.length; i++) {
    const ch = inner[i];
    if (ch === '(' || ch === '[') depth++;
    else if (ch === ')' || ch === ']') depth = Math.max(0, depth - 1);
    if (ch === ',' && depth === 0) {
      parts.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  if (cur.length) parts.push(cur);
  return [
    evalSimpleNumberExpr(parts[0] ?? '0', 0, localFrame, vars),
    evalSimpleNumberExpr(parts[1] ?? '0', 0, localFrame, vars),
    evalSimpleNumberExpr(parts[2] ?? '0', 0, localFrame, vars),
  ];
}

function extractPushCalls(block: string, target: 'P' | 'K'): string[] {
  const calls: string[] = [];
  const regex = new RegExp(`\\b${target}\\.push\\s*\\(`, 'g');
  let match: RegExpExecArray | null;
  while ((match = regex.exec(block)) !== null) {
    const parenIdx = block.indexOf('(', match.index);
    const full = extractBalanced(block, parenIdx, '(', ')');
    if (full) {
      calls.push(full.slice(1, -1));
    }
  }
  return calls;
}

function splitTopLevelObjects(argsText: string): string[] {
  const objs: string[] = [];
  let i = 0;
  while (i < argsText.length) {
    if (argsText[i] === '{') {
      const obj = extractBalanced(argsText, i, '{', '}');
      if (obj) {
        objs.push(obj);
        i += obj.length;
        continue;
      }
    }
    i++;
  }
  return objs;
}

function parsePersonObject(
  objText: string,
  localFrame: number,
  vars: Record<string, number> = {},
): ParsedPerson | null {
  const whoMatch = objText.match(/who\s*:\s*['"]([a-zA-Z0-9_]+)['"]/);
  if (!whoMatch) return null;
  const who = whoMatch[1];

  const posIdx = objText.search(/\bp\s*:\s*\[/);
  let p: [number, number, number] = [0, 0, 7.5];
  if (posIdx !== -1) {
    const br = objText.indexOf('[', posIdx);
    const vecStr = extractBalanced(objText, br, '[', ']');
    if (vecStr) p = parseVec3(vecStr, localFrame, vars);
  }

  let act = 'idle';
  let expr = 'neutral';
  let activeStepStart = 0;

  const actMatch = objText.match(/\bact\s*:\s*['"]([a-zA-Z0-9_]+)['"]/);
  if (actMatch) act = actMatch[1];

  const exprMatch = objText.match(/\bexpr\s*:\s*['"]([a-zA-Z0-9_]+)['"]/);
  if (exprMatch) expr = exprMatch[1];

  // Handle ...seq(lf, [[0, 'idle', 'happy'], [20, 'present', 'proud']])
  const seqIdx = objText.indexOf('seq(');
  if (seqIdx !== -1) {
    const arrStart = objText.indexOf('[', seqIdx);
    const arrText =
      arrStart !== -1 ? extractBalanced(objText, arrStart, '[', ']') : null;
    if (arrText) {
      const stepMatches = [
        ...arrText.matchAll(
          /\[\s*([^,[\]]+?)\s*,\s*['"]([a-zA-Z0-9_]+)['"]\s*(?:,\s*['"]([a-zA-Z0-9_]+)['"])?\s*\]/g,
        ),
      ];
      for (const sm of stepMatches) {
        const frameExpr = sm[1].trim();
        const threshold = /^\d/.test(frameExpr)
          ? evalSimpleNumberExpr(frameExpr, 0, localFrame, vars)
          : evalSimpleNumberExpr(frameExpr, 24, localFrame, vars);
        if (localFrame >= threshold) {
          act = sm[2];
          if (sm[3]) expr = sm[3];
          activeStepStart = threshold;
        }
      }
    }
  }

  let gaze: [number, number, number] | 'cam' | undefined;
  const gazeStrMatch = objText.match(/\bgaze\s*:\s*['"]([a-zA-Z0-9_]+)['"]/);
  if (gazeStrMatch && gazeStrMatch[1] === 'cam') {
    gaze = 'cam';
  } else {
    const gazeArrIdx = objText.search(/\bgaze\s*:\s*\[/);
    if (gazeArrIdx !== -1) {
      const br = objText.indexOf('[', gazeArrIdx);
      const vecStr = extractBalanced(objText, br, '[', ']');
      if (vecStr) gaze = parseVec3(vecStr, localFrame, vars);
    }
  }

  const viewMatch = objText.match(/\bview\s*:\s*['"](front|side|back|auto)['"]/);
  let view: 'front' | 'side' | 'back' | undefined;
  if (viewMatch && viewMatch[1] !== 'auto') {
    view = viewMatch[1] as 'front' | 'side' | 'back';
  } else {
    // Support ternary view expression like: view: lf < 108 ? 'side' : 'front'
    const viewTernary = objText.match(/\bview\s*:\s*([^,\n}]+)\?\s*['"](front|side|back)['"]\s*:\s*['"](front|side|back)['"]/);
    if (viewTernary) {
      const cond = evalSimpleNumberExpr(viewTernary[1].trim(), 0, localFrame, vars);
      view = (cond ? viewTernary[2] : viewTernary[3]) as 'front' | 'side' | 'back';
    }
  }

  let dir: 1 | -1 | undefined;
  const dirMatch = objText.match(/\bdir\s*:\s*([^,\n}]+)/);
  if (dirMatch) {
    const dv = evalSimpleNumberExpr(dirMatch[1], 0, localFrame, vars);
    if (dv === 1 || dv === -1) dir = dv;
  }

  const lookMatch = objText.match(/\blook\s*:\s*([^,\n}]+)/);
  const look = lookMatch
    ? evalSimpleNumberExpr(lookMatch[1], Number.NaN, localFrame, vars)
    : Number.NaN;

  const ryMatch = objText.match(/\bry\s*:\s*([^,}\n]+)/);
  const sit = /\bsit\s*:\s*true\b/.test(objText);
  const basket = /\bbasket\s*:\s*true\b/.test(objText);
  const bagStrMatch = objText.match(/\bbag\s*:\s*['"](#[0-9a-fA-F]{3,8})['"]/);
  const bagBool = /\bbag\s*:\s*true\b/.test(objText);
  const bag: string | boolean | undefined = bagStrMatch ? bagStrMatch[1] : bagBool ? true : undefined;
  const bg = /\bbg\s*:\s*true\b/.test(objText);
  const gloves = /\bgloves\s*:\s*true\b/.test(objText);
  const watch = /\bwatch\s*:\s*true\b/.test(objText);
  const talk = /\btalk\s*:\s*true\b/.test(objText);
  const sweat = /\bsweat\s*:\s*true\b/.test(objText);
  const steam = /\bsteam\s*:\s*true\b/.test(objText);
  const flushMatch = objText.match(/\bflush\s*:\s*([0-9.]+)/);

  return {
    who,
    p,
    act,
    expr,
    gaze,
    ...(view ? { view } : {}),
    ...(dir ? { dir } : {}),
    ...(Number.isFinite(look) ? { look } : {}),
    ry: ryMatch ? evalSimpleNumberExpr(ryMatch[1], 0, localFrame, vars) : undefined,
    ...(sit ? { sit: true } : {}),
    ...(basket ? { basket: true } : {}),
    ...(bag !== undefined ? { bag } : {}),
    ...(bg ? { bg: true } : {}),
    ...(gloves ? { gloves: true } : {}),
    ...(watch ? { watch: true } : {}),
    ...(talk ? { talk: true } : {}),
    ...(sweat ? { sweat: true } : {}),
    ...(steam ? { steam: true } : {}),
    ...(flushMatch ? { flush: Number(flushMatch[1]) } : {}),
    lf: Math.max(0, localFrame - activeStepStart),
  };
}

function parseCarObject(
  objText: string,
  localFrame = 0,
  vars: Record<string, number> = {},
): ParsedCar | null {
  const posIdx = objText.search(/\bp\s*:\s*\[/);
  if (posIdx === -1) return null;
  const br = objText.indexOf('[', posIdx);
  const vecStr = extractBalanced(objText, br, '[', ']');
  if (!vecStr) return null;
  const p = parseVec3(vecStr, localFrame, vars);
  const ryMatch = objText.match(/\bry\s*:\s*([^,}\n]+)/);
  const colMatch = objText.match(/\bcol\s*:\s*['"](#[0-9a-fA-F]{3,8})['"]/);
  return {
    p,
    ry: ryMatch ? evalSimpleNumberExpr(ryMatch[1], Math.PI, localFrame, vars) : Math.PI,
    col: colMatch ? colMatch[1] : '#2f4f6a',
  };
}

export function parseStageSource(
  code: string,
  shotName: string,
  localFrame: number,
): { people: ParsedPerson[]; cars: ParsedCar[] } {
  const switchIdx = code.indexOf('switch');
  const preamble = switchIdx !== -1 ? code.slice(0, switchIdx) : code;
  const preambleVars = extractNumericConstVars(preamble, localFrame);

  const cars: ParsedCar[] = [];
  for (const args of extractPushCalls(preamble, 'K')) {
    for (const obj of splitTopLevelObjects(args)) {
      const car = parseCarObject(obj, localFrame, preambleVars);
      if (car) cars.push(car);
    }
  }

  const people: ParsedPerson[] = [];
  for (const args of extractPushCalls(preamble, 'P')) {
    for (const obj of splitTopLevelObjects(args)) {
      const person = parsePersonObject(obj, localFrame, preambleVars);
      if (person) people.push(person);
    }
  }

  // Extract matching case block (do not terminate early on multi-line object literals ending with `});` or `},`)
  const caseRegex = new RegExp(
    `case\\s+['"]${shotName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}['"]\\s*:([\\s\\S]*?)(?:break;|case\\s+['"]|default\\s*:|\\n\\s*\\}(?!\\s*[),;]))`,
  );
  let caseMatch = code.match(caseRegex);
  if (!caseMatch) {
    // Fall back to first case if requested shot doesn't have an explicit case yet
    caseMatch = code.match(
      /case\s+['"][^'"]+['"]\s*:([\s\S]*?)(?:break;|case\s+['"]|default\s*:|\n\s*\}(?!\s*[),;]))/,
    );
  }
  if (caseMatch) {
    const body = caseMatch[1];
    const caseVars = extractNumericConstVars(body, localFrame, preambleVars);
    for (const args of extractPushCalls(body, 'P')) {
      for (const obj of splitTopLevelObjects(args)) {
        const person = parsePersonObject(obj, localFrame, caseVars);
        if (person) people.push(person);
      }
    }
    for (const args of extractPushCalls(body, 'K')) {
      for (const obj of splitTopLevelObjects(args)) {
        const car = parseCarObject(obj, localFrame, caseVars);
        if (car) cars.push(car);
      }
    }
  }

  return { people, cars };
}

export function parseTakesSource(
  code: string,
  timeline: ParsedTimeline,
): ParsedTake[] {
  const takesIdx = code.indexOf('export const TAKES');
  if (takesIdx === -1) return [];
  const eq = code.indexOf('=', takesIdx);
  const arrText = eq !== -1 ? extractBalanced(code, eq, '[', ']') : null;
  if (!arrText) return [];

  const takes: ParsedTake[] = [];
  const takeObjects = splitTopLevelObjects(arrText.slice(1, -1));

  for (const obj of takeObjects) {
    const nameMatch = obj.match(/\bname\s*:\s*['"]([^'"]+)['"]/);
    const whyMatch = obj.match(/\bwhy\s*:\s*['"]([^'"]*)['"]/);
    const keysIdx = obj.indexOf('keys');
    const keys: ParsedTakeKey[] = [];
    if (keysIdx !== -1) {
      const kBr = obj.indexOf('[', keysIdx);
      const kArr = kBr !== -1 ? extractBalanced(obj, kBr, '[', ']') : null;
      if (kArr) {
        const kRegex = /\bK\s*\(/g;
        let km: RegExpExecArray | null;
        while ((km = kRegex.exec(kArr)) !== null) {
          const paren = kArr.indexOf('(', km.index);
          const call = extractBalanced(kArr, paren, '(', ')');
          if (!call) continue;
          const inner = call.slice(1, -1);
          const args = splitTopLevelArgs(inner);
          if (args.length < 6) continue;

          // Resolve time expression (R.intro, R.intro + 4.5, T('intro', 'test'), or numeric)
          const timeExpr = args[0].trim();
          let time = 0;
          const rMatch = timeExpr.match(/^R\.([a-zA-Z0-9_]+)(?:\s*([+-])\s*([0-9.]+))?$/);
          const tMatch = timeExpr.match(
            /^T\(\s*['"]([^'"]+)['"]\s*,\s*['"]([^'"]+)['"]\s*\)/,
          );
          if (rMatch) {
            const baseSec = timeline.shotReal[rMatch[1]] ?? 0;
            const delta = rMatch[3] ? Number(rMatch[3]) * (rMatch[2] === '-' ? -1 : 1) : 0;
            time = baseSec + delta;
          } else if (tMatch) {
            const shotStartSec = timeline.shotReal[tMatch[1]] ?? 0;
            const needle = tMatch[2].toLowerCase();
            const found = timeline.words.find(
              (w) =>
                w[1] >= shotStartSec - 0.05 &&
                w[0].toLowerCase().includes(needle),
            );
            time = found ? found[1] : shotStartSec + 0.8;
          } else {
            time = evalSimpleNumberExpr(timeExpr, 0);
          }

          const subjRaw = args[1].trim();
          const subject = subjRaw.startsWith('[')
            ? parseLooseJsLiteral<string[]>(subjRaw, ['youngman'])
            : subjRaw.replace(/^['"]|['"]$/g, '');

          const sizeRaw = args[2].trim().replace(/^['"]|['"]$/g, '') as ShotSize;
          const size: ShotSize =
            sizeRaw in RICKS_BLUR_DEFAULT_DOF ? sizeRaw : 'MS';
          const az = evalSimpleNumberExpr(args[3], 15);
          const el = evalSimpleNumberExpr(args[4], 6);
          const fov = evalSimpleNumberExpr(args[5], 40);

          let dof = RICKS_BLUR_DEFAULT_DOF[size];
          let push: number | undefined;
          let arc: number | undefined;
          let move: string | undefined;
          if (args[6]) {
            const dofM = args[6].match(/\bdof\s*:\s*([0-9.]+)/);
            if (dofM) dof = Number(dofM[1]);
            const pushM = args[6].match(/\bpush\s*:\s*([0-9.]+)/);
            if (pushM) push = Number(pushM[1]);
            const arcM = args[6].match(/\barc\s*:\s*(-?[0-9.]+)/);
            if (arcM) arc = Number(arcM[1]);
            const moveM = args[6].match(/\bmove\s*:\s*['"]([^'"]+)['"]/);
            if (moveM) move = moveM[1];
          }

          keys.push({ time, subject, size, az, el, fov, dof, push, arc, move });
        }
      }
    }
    takes.push({
      name: nameMatch ? nameMatch[1] : `take_${takes.length + 1}`,
      why: whyMatch ? whyMatch[1] : '',
      keys,
    });
  }

  return takes;
}

function splitTopLevelArgs(input: string): string[] {
  const res: string[] = [];
  let depth = 0;
  let inStr: string | null = null;
  let escaped = false;
  let start = 0;
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (inStr) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === inStr) inStr = null;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      inStr = ch;
    } else if (ch === '(' || ch === '[' || ch === '{') {
      depth++;
    } else if (ch === ')' || ch === ']' || ch === '}') {
      depth--;
    } else if (ch === ',' && depth === 0) {
      res.push(input.slice(start, i));
      start = i + 1;
    }
  }
  res.push(input.slice(start));
  return res;
}

export function parseLookSource(code: string): ParsedLook {
  const todIdx = code.indexOf('export const TOD');
  let tod: [number, TodName][] = [[0, 'day']];
  if (todIdx !== -1) {
    const eq = code.indexOf('=', todIdx);
    const arrText = eq !== -1 ? extractBalanced(code, eq, '[', ']') : null;
    if (arrText) {
      const parsed = parseLooseJsLiteral<[number, TodName][]>(arrText, [
        [0, 'day'],
      ]);
      if (parsed.length > 0) tod = parsed;
    }
  }
  return { tod };
}

export function getTodAtSeconds(look: ParsedLook, seconds: number): TodName {
  let active: TodName = 'day';
  for (const [startSec, name] of look.tod) {
    if (seconds >= startSec) active = name;
  }
  return active;
}

export function parseSetKits(code: string): {
  kits: string[];
  voicePath: string | null;
} {
  const kits: string[] = [];
  if (/MALL_ROOM|HeroFakeAtm|NY_ATM_ROOM|SHOPPING MALL/i.test(code)) kits.push('mall_atm');
  if (/tokyo_alley|TokyoAlley|PRIZE HALL|PACHINKO/i.test(code)) kits.push('tokyo_alley');
  if (/pachinko_hall|PachinkoHall|PRIZE COUNTER/i.test(code)) kits.push('pachinko_hall');
  if (/kits\/downtown|<Town\b/.test(code)) kits.push('downtown');
  if (/kits\/grocery|<Set\b/.test(code)) kits.push('grocery');
  if (/kits\/suburb|<Suburb\b/.test(code)) kits.push('suburb');
  if (/kits\/camp|<CampSet\b/.test(code)) kits.push('camp');
  if (/engine\/world['"]|<Room\b/.test(code)) kits.push('world_room');
  const voiceMatch = code.match(/voice\s*:\s*['"]([^'"]+)['"]/);
  return {
    kits: kits.length > 0 ? kits : ['downtown'],
    voicePath: voiceMatch ? voiceMatch[1] : null,
  };
}

export function parseGateOutput(
  stdout: string,
  exitCode: number,
  typecheckErrors: string[],
): GateReport {
  const issues: GateIssue[] = [];
  const lines = stdout.split(/\r?\n/);

  for (const line of lines) {
    const m = line.match(
      /^(FAIL|WAIVED|warn)\s+([A-Z]+)\s+(\S+)\s+x\s*(\d+)\s+f(\d+)-(\d+)\s+(.*)$/,
    );
    if (m) {
      issues.push({
        severity: m[1] as 'FAIL' | 'WAIVED' | 'warn',
        kind: m[2],
        key: m[3],
        count: Number(m[4]),
        startFrame: Number(m[5]),
        endFrame: Number(m[6]),
        msg: m[7].trim(),
      });
    }
  }

  const summary = stdout.match(
    /GATES:\s*(PASS|FAIL)\s+hard=(\d+)\s+waived=(\d+)\s+warnings=(\d+)/,
  );
  const hardCount = summary
    ? Number(summary[2])
    : issues
        .filter((i) => i.severity === 'FAIL')
        .reduce((acc, i) => acc + i.count, 0);
  const waivedCount = summary
    ? Number(summary[3])
    : issues
        .filter((i) => i.severity === 'WAIVED')
        .reduce((acc, i) => acc + i.count, 0);
  const warningCount = summary
    ? Number(summary[4])
    : issues
        .filter((i) => i.severity === 'warn')
        .reduce((acc, i) => acc + i.count, 0);

  let status: 'pass' | 'fail' | 'error' = 'pass';
  if (typecheckErrors.length > 0 || hardCount > 0) {
    status = 'fail';
  } else if (exitCode !== 0 && !summary) {
    status = 'error';
  }

  return {
    status,
    hardCount,
    waivedCount,
    warningCount,
    typecheckErrors,
    issues,
    rawOutput: stdout,
    checkedAt: new Date().toISOString(),
  };
}

/**
 * Generates an estimated timeline.ts from a [shot] annotated script,
 * matching timeline.py's 1-3 word caption chunking rules.
 */
export function buildEstimatedTimelineTs(
  scriptText: string,
  wordsPerSec = 2.8,
): {
  code: string;
  words: WordTiming[];
  caps: CaptionGroup[];
  shotReal: Record<string, number>;
  duration: number;
} {
  const tokens = scriptText.trim().split(/\s+/).filter(Boolean);
  const words: WordTiming[] = [];
  const shotReal: Record<string, number> = {};
  let cursor = 0.15;
  let currentShot = 'hook';
  let hasExplicitShot = false;

  for (const tok of tokens) {
    const marker = tok.match(/^\[([a-zA-Z0-9_]+)\]$/);
    if (marker) {
      currentShot = marker[1];
      hasExplicitShot = true;
      if (!(currentShot in shotReal)) {
        shotReal[currentShot] = words.length === 0 ? 0.0 : Number(cursor.toFixed(3));
      }
      continue;
    }
    if (!hasExplicitShot && words.length === 0) {
      shotReal[currentShot] = 0.0;
    }
    const baseDur = Math.max(0.18, Math.min(0.62, (tok.length / 5.0) * (1 / wordsPerSec)));
    const start = Number(cursor.toFixed(3));
    const end = Number((cursor + baseDur).toFixed(3));
    words.push([tok, start, end]);
    const pause = /[.?!]$/.test(tok) ? 0.28 : /[,;:]$/.test(tok) ? 0.14 : 0.04;
    cursor = end + pause;
  }

  if (words.length === 0) {
    words.push(['Ready', 0.2, 0.6], ['for', 0.65, 0.85], ['script.', 0.9, 1.4]);
    shotReal.hook = 0.0;
    cursor = 2.0;
  }

  // Exact timeline.py caption chunking: 1-3 words, break after punctuation or pause > 0.25s
  const caps: CaptionGroup[] = [];
  let i = 0;
  while (i < words.length) {
    let j = i;
    while (
      j + 1 < words.length &&
      j - i < 2 &&
      !/[,.?!;:]["'\u201d\u2019]?$/.test(words[j][0]) &&
      words[j + 1][1] - words[j][2] <= 0.25
    ) {
      j++;
    }
    caps.push([i, j]);
    i = j + 1;
  }

  const dur = Number(Math.max(2.0, cursor + 0.4).toFixed(2));
  const shotStart: Record<string, number> = {};
  for (const [k, v] of Object.entries(shotReal)) {
    shotStart[k] = Math.round(v * 30);
  }

  const code = `// GENERATED estimated timeline from script (upload voiceover to lock exact Whisper timings)
export const FPS = 30;
export const OLD_TOTAL = ${Math.round(dur * 30)};
export const WORDS: [string, number, number][] = ${JSON.stringify(words)};
export const CAPS: [number, number][] = ${JSON.stringify(caps)};
export const SHOT_START: Record<string, number> = ${JSON.stringify(shotStart)};
export const SHOT_REAL: Record<string, number> = ${JSON.stringify(shotReal)};
export const WORDS_REAL: [string, number, number][] = ${JSON.stringify(words)};
export const END_REAL = ${dur.toFixed(2)};
export const VOICE_END = ${dur.toFixed(3)};
export const WARP: [number, number][] = [[0, 0], [${dur.toFixed(3)}, ${dur.toFixed(3)}]];
export const warp = (t: number) => t;
`;

  return { code, words, caps, shotReal, duration: dur };
}

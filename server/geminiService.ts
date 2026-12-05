import type {
  AttachedFileRef,
  GateReport,
  LightTier,
  OnlineResearchResult,
  OnlineResearchSource,
  PreflightAuditResult,
  PreflightGap,
  StudioFileKey,
  WordTiming,
} from '../src/types/studio';
import {
  auditLocalResourceCoverage,
  buildSkillSystemPrompt,
  inspectStudioResources,
  type AgentRole,
} from './skillsLoader';
import { Type } from '@google/genai';
import {
  aiJson,
  aiText,
  geminiClient,
  isAiReady,
  parseJsonReply,
  resolveAiConfig,
  type JsonSchema,
} from './aiProviders';
import { loadServerSettings, resolveProviderKey, resolveProviderModel } from './settingsService';

export { testAiConnection, listAiModels } from './aiProviders';

/** Max reply size for full-file code generation (5 TypeScript files in one JSON). */
const CODE_MAX_TOKENS = 32000;

export interface GeneratedScriptResult {
  title: string;
  hookSummary: string;
  script: string;
  recommendedCast: string[];
  recommendedKits: string[];
  shotNotes: Array<{
    shot: string;
    visual: string;
    camera: string;
    lighting: string;
  }>;
}

export async function generateOrRefineScript(params: {
  topicOrDraft: string;
  targetSeconds?: number;
  selectedCast?: string[];
  selectedKits?: string[];
  instructions?: string;
  attachments?: AttachedFileRef[];
}): Promise<GeneratedScriptResult> {
  const systemInstruction = buildSkillSystemPrompt('scriptwriter');

  const prompt = `Create or refine a viral 9:16 animated story short script strictly following 02_STORY_FORMULA.md.
Target duration: ${params.targetSeconds ?? 55} seconds (~${Math.round((params.targetSeconds ?? 55) * 2.8)} words).
Preferred cast (if any): ${params.selectedCast?.join(', ') || 'choose best fit from the ready characters (one family: stick, or hose_ ids)'}.
Preferred kits (if any): ${params.selectedKits?.join(', ') || 'choose from downtown, grocery, suburb, camp'}.
Extra direction: ${params.instructions || 'None'}.

User topic or existing script draft:
"""
${params.topicOrDraft}
"""

Requirements:
1. Start with a strong 1-sentence hook (never a year or "Once upon a time").
2. Embed inline [shotname] markers before every distinct visual beat (6-10 beats total, lowercase alphanumeric/underscore names like [hook], [crowd], [idea], [workshop], [reveal], [payoff]).
3. Return valid JSON matching the schema.`;

  return aiJson<GeneratedScriptResult>(
    {
      system: systemInstruction,
      prompt,
      attachments: params.attachments,
      label: 'script generation',
    },
    {
      type: 'OBJECT',
      properties: {
        title: { type: 'STRING' },
        hookSummary: { type: 'STRING' },
        script: { type: 'STRING' },
        recommendedCast: { type: 'ARRAY', items: { type: 'STRING' } },
        recommendedKits: { type: 'ARRAY', items: { type: 'STRING' } },
        shotNotes: {
          type: 'ARRAY',
          items: {
            type: 'OBJECT',
            properties: {
              shot: { type: 'STRING' },
              visual: { type: 'STRING' },
              camera: { type: 'STRING' },
              lighting: { type: 'STRING' },
            },
            required: ['shot', 'visual', 'camera', 'lighting'],
          },
        },
      },
      required: [
        'title',
        'hookSummary',
        'script',
        'recommendedCast',
        'recommendedKits',
        'shotNotes',
      ],
    },
  );
}

export interface GeneratedCodeResult {
  summary: string;
  files: Partial<Record<StudioFileKey, string>>;
}

/**
 * Step 1 before generating any video:
 * Inspects ALL local library rules, guides, character definitions, environment kits,
 * and engine modules first. If anything requested by the user's script/prompt is
 * NOT available locally (or needs real-world visual/factual verification), returns
 * concrete gaps so the studio can ask the user or search online before generating.
 */
export async function preflightVideoCreation(params: {
  script: string;
  moodPrompt?: string;
  selectedCast?: string[];
  selectedKits?: string[];
  attachments?: AttachedFileRef[];
}): Promise<PreflightAuditResult> {
  const inventory = inspectStudioResources();
  const localAudit = auditLocalResourceCoverage(
    params.script,
    params.moodPrompt || '',
    inventory,
    params.selectedKits ?? [],
    params.selectedCast ?? [],
  );

  if (!isAiReady()) {
    return localAudit;
  }

  try {
    const systemInstruction = `You are the Pre-Flight Technical Director for AnimatedShorts Studio.
Before generating any 3D video scene, you MUST first check the script and mood prompt against EVERY available local library asset, rule guide, and engine capability listed below.
Only report genuine gaps — things requested in the script/prompt that are NOT available in our local library, guides, or engine, OR real-world factual/visual details that require online search or user clarification.
If everything in the script can be cleanly built with the existing local kits, characters, props, and rules, return an empty gaps array and readyToGenerate: true.`;

    const catalogSummary = `
AVAILABLE LOCAL GUIDES & RULES (${inventory.guides.length}):
${inventory.guides.map((g) => `- ${g.id}: ${g.title} (${g.relativePath})`).join('\n')}

AVAILABLE ENVIRONMENT KITS (${inventory.kits.length}):
${inventory.kits.map((k) => `- ${k.id} (${k.name}): ${k.summary} | Props: ${k.props.join(', ')}`).join('\n')}

AVAILABLE CHARACTER LIBRARY (${inventory.characters.length}):
${inventory.characters.map((c) => `- ${c.id}: ${c.role} (${c.costume})`).join('\n')}

AVAILABLE ENGINE MODULES:
${inventory.engineModules.join(', ')}
Actions: ${inventory.supportedActions.join(', ')}
Expressions: ${inventory.supportedExpressions.join(', ')}
Prop flags: ${inventory.supportedPropFlags.join(', ')}
`;

    const prompt = `${catalogSummary}

Current selected kits: ${params.selectedKits?.join(', ') || 'none specified'}
Current selected cast: ${params.selectedCast?.join(', ') || 'none specified'}
Mood & Look Prompt: ${params.moodPrompt || 'None'}

User Script:
"""
${params.script}
"""

Audit Rules:
1. Match the script against our local kits, characters, props, guides, and engine capabilities FIRST.
2. Only add a gap when something in the script/prompt is genuinely NOT available locally (missing environment kit, missing custom prop/creature/vehicle, unsupported engine feature, or real-world facts/visual references needing web verification).
3. For each gap:
   - Set recommendedAction to "search_online" if online web research can supply accurate facts/visual references (and provide a concise searchQuery).
   - Set recommendedAction to "ask_user" if the user should choose a creative direction or confirm a local fallback.
   - Keep questions crisp (1 short sentence) and always include a practical suggestedFallback from our existing library.
4. Keep gaps concise (max 4 most important gaps). Return strict JSON.`;

    const parsed = await aiJson<{
      readyToGenerate: boolean;
      summary: string;
      matchedKits: string[];
      matchedCharacters: string[];
      rulesApplied: string[];
      gaps: Array<{
        id: string;
        kind: string;
        item: string;
        reason: string;
        suggestedFallback: string;
        recommendedAction: string;
        question: string;
        searchQuery?: string | null;
      }>;
    }>(
      {
        system: systemInstruction,
        prompt,
        attachments: params.attachments,
        label: 'preflight audit',
      },
      {
        type: 'OBJECT',
        properties: {
          readyToGenerate: { type: 'BOOLEAN' },
          summary: { type: 'STRING' },
          matchedKits: { type: 'ARRAY', items: { type: 'STRING' } },
          matchedCharacters: { type: 'ARRAY', items: { type: 'STRING' } },
          rulesApplied: { type: 'ARRAY', items: { type: 'STRING' } },
          gaps: {
            type: 'ARRAY',
            items: {
              type: 'OBJECT',
              properties: {
                id: { type: 'STRING' },
                kind: { type: 'STRING' },
                item: { type: 'STRING' },
                reason: { type: 'STRING' },
                suggestedFallback: { type: 'STRING' },
                recommendedAction: { type: 'STRING' },
                question: { type: 'STRING' },
                searchQuery: { type: 'STRING', nullable: true },
              },
              required: [
                'id',
                'kind',
                'item',
                'reason',
                'suggestedFallback',
                'recommendedAction',
                'question',
              ],
            },
          },
        },
        required: [
          'readyToGenerate',
          'summary',
          'matchedKits',
          'matchedCharacters',
          'rulesApplied',
          'gaps',
        ],
      },
    );

    const validKinds = new Set([
      'environment_kit',
      'character',
      'prop',
      'engine_feature',
      'fact_or_reference',
      'creative_choice',
    ]);
    const normalizedGaps: PreflightGap[] = (parsed.gaps ?? []).slice(0, 4).map((g, idx) => ({
      id: g.id || `gap_${idx + 1}`,
      kind: (validKinds.has(g.kind) ? g.kind : 'creative_choice') as PreflightGap['kind'],
      item: g.item,
      reason: g.reason,
      suggestedFallback: g.suggestedFallback,
      recommendedAction:
        g.recommendedAction === 'search_online' ? 'search_online' : 'ask_user',
      question: g.question,
      ...(g.searchQuery ? { searchQuery: g.searchQuery } : {}),
    }));

    return {
      readyToGenerate: normalizedGaps.length === 0,
      checked: localAudit.checked,
      matchedAssets: {
        kits:
          parsed.matchedKits?.length > 0
            ? parsed.matchedKits
            : localAudit.matchedAssets.kits,
        characters:
          parsed.matchedCharacters?.length > 0
            ? parsed.matchedCharacters
            : localAudit.matchedAssets.characters,
        rulesApplied:
          parsed.rulesApplied?.length > 0
            ? parsed.rulesApplied
            : localAudit.matchedAssets.rulesApplied,
      },
      gaps: normalizedGaps,
      summary: parsed.summary || localAudit.summary,
      source: 'ai',
    };
  } catch {
    return localAudit;
  }
}

/**
 * Researches missing real-world facts, visual details, architecture, or prop references
 * online using Gemini with Google Search grounding (`tools: [{ googleSearch: {} }]`).
 */
export async function researchGapsOnline(params: {
  script: string;
  moodPrompt?: string;
  queries: string[];
}): Promise<OnlineResearchResult> {
  const cleanQueries = params.queries
    .map((q) => q.trim())
    .filter(Boolean)
    .slice(0, 5);
  const effectiveQueries =
    cleanQueries.length > 0
      ? cleanQueries
      : [`Visual design, setting details, and real-world facts for: ${params.script.slice(0, 180)}`];

  const prompt = `You are a visual research assistant for a 3D animated short production studio (Rick's Clips stylized 3D PBR sets + 2D cut-out characters).
Use Google Search to verify accurate real-world facts, visual architecture, signage, colors, materials, props, and historical/technical details missing from our local asset library.

Story Script:
"""
${params.script}
"""
Mood & Look: ${params.moodPrompt || 'Standard stylized Rick’s Clips lighting'}

Specific questions / items to research online:
${effectiveQueries.map((q, i) => `${i + 1}. ${q}`).join('\n')}

Respond in clear, concise production-ready notes covering:
- Key verified facts relevant to staging the shots accurately
- Architecture, prop shapes, and visual landmarks to build or approximate
- Color palette, signage, and lighting cues`;

  const stored = loadServerSettings();
  const active = resolveAiConfig();
  const geminiKey =
    active.provider === 'gemini' ? active.apiKey : resolveProviderKey(stored, 'gemini').key;

  if (!geminiKey) {
    const notes = await aiText({
      system:
        'You are a visual research assistant. You have NO web access: answer from your own knowledge and say clearly when a detail is uncertain.',
      prompt,
      label: 'research notes',
    });
    const firstNote = notes.split(/\r?\n/).find((l) => l.trim()) ?? notes;
    return {
      summary: `Not web-verified (${active.spec.label} has no web search). ${firstNote.replace(/^#+\s*/, '')}`.slice(0, 180),
      findings: `NOTE: Written from ${active.spec.label} model knowledge, not a live web search. Add a Gemini key in Settings for Google-verified research.\n\n${notes}`,
      sources: [],
      queriesUsed: effectiveQueries,
    };
  }

  const response = await geminiClient(geminiKey).models.generateContent({
    model:
      active.provider === 'gemini' ? active.model : resolveProviderModel(stored, 'gemini'),
    contents: prompt,
    config: {
      tools: [{ googleSearch: {} }],
    },
  });

  const findings = (response.text ?? '').trim();
  if (!findings) {
    throw new Error('Online search returned no research findings.');
  }

  const rawChunks =
    response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
  const seen = new Set<string>();
  const sources: OnlineResearchSource[] = [];
  for (const chunk of rawChunks) {
    const uri = chunk.web?.uri?.trim();
    const title = chunk.web?.title?.trim() || uri || '';
    if (uri && !seen.has(uri)) {
      seen.add(uri);
      sources.push({ title, uri });
    }
  }

  const firstLine = findings.split(/\r?\n/).find((l) => l.trim()) ?? findings;
  return {
    summary: firstLine.replace(/^#+\s*/, '').slice(0, 180),
    findings,
    sources,
    queriesUsed: effectiveQueries,
  };
}

export async function generateProjectCode(params: {
  projectId: string;
  title: string;
  script: string;
  cast: string[];
  kits: string[];
  lightTier: LightTier;
  currentFiles: Record<StudioFileKey, string>;
  extraPrompt?: string;
  attachments?: AttachedFileRef[];
  userAnswers?: Record<string, string>;
  researchContext?: string;
  researchSources?: OnlineResearchSource[];
}): Promise<GeneratedCodeResult> {
  const systemInstruction = buildSkillSystemPrompt('builder');

  const answersBlock =
    params.userAnswers && Object.keys(params.userAnswers).length > 0
      ? `\nDirector Clarifications / User Decisions for Missing Library Items:\n${Object.entries(
          params.userAnswers,
        )
          .filter(([, v]) => v.trim())
          .map(([k, v]) => `- ${k}: ${v.trim()}`)
          .join('\n')}\n`
      : '';

  const researchBlock = params.researchContext?.trim()
    ? `\nGrounded Online Research Notes (use these verified visual/factual details):\n"""\n${params.researchContext.trim().slice(0, 6000)}\n"""\n`
    : '';

  const prompt = `Build complete, compiling TypeScript files for AnimatedShortsKit project "${params.projectId}" ("${params.title}").
Light tier: ${params.lightTier}
Selected Cast: ${params.cast.join(', ') || 'youngman, grandma'}
Selected Environment Kits: ${params.kits.join(', ') || 'downtown'}

Script (with [shot] markers):
"""
${params.script}
"""
${answersBlock}${researchBlock}
Current timeline.ts (PRESERVE its exact SHOT_START / SHOT_REAL shot names and timing!):
\`\`\`ts
${params.currentFiles['timeline.ts']}
\`\`\`

Current set.tsx AUDIO setting (preserve AUDIO.voice if already set):
\`\`\`tsx
${params.currentFiles['set.tsx']}
\`\`\`

Additional instructions from director: ${params.extraPrompt || 'Build v1 with zero LOGIC, FLOOR, CAMIN, CAMFACE, CROP, OCCL, FGBLOCK errors and crisp ricks-blur DOF.'}

Generate full, drop-in replacement TypeScript code for:
- stage.ts (every shot in SHOT_REAL has a matching switch case; all characters grounded at y=0, spaced >= 0.85m apart, clear sidewalk/floor coordinates)
- takes.ts (continuous takes matching every shot in SHOT_REAL; deliberate ricks-blur DOF: ECU 15, CU 13, MCU 12, MS 10, FS/WS 0)
- set.tsx (reuses selected kits cleanly; preserves AUDIO.voice)
- look.ts (TOD lighting arc using 'day' | 'golden' | 'workshop', INTERIOR if needed, MOOD curve)
- solids.ts (matching kit solids + empty GATE_WAIVERS array)

Return strict JSON matching the schema.`;

  const parsed = await aiJson<{
    summary: string;
    stageTs: string;
    takesTs: string;
    setTsx: string;
    lookTs: string;
    solidsTs: string;
  }>(
    {
      system: systemInstruction,
      prompt,
      attachments: params.attachments,
      label: 'video code generation',
      maxTokens: CODE_MAX_TOKENS,
    },
    {
      type: 'OBJECT',
      properties: {
        summary: { type: 'STRING' },
        stageTs: { type: 'STRING' },
        takesTs: { type: 'STRING' },
        setTsx: { type: 'STRING' },
        lookTs: { type: 'STRING' },
        solidsTs: { type: 'STRING' },
      },
      required: ['summary', 'stageTs', 'takesTs', 'setTsx', 'lookTs', 'solidsTs'],
    },
  );

  return {
    summary: parsed.summary,
    files: {
      'stage.ts': parsed.stageTs,
      'takes.ts': parsed.takesTs,
      'set.tsx': parsed.setTsx,
      'look.ts': parsed.lookTs,
      'solids.ts': parsed.solidsTs,
    },
  };
}

export async function runSpecializedAgent(params: {
  role: Exclude<AgentRole, 'scriptwriter'>;
  projectId: string;
  instruction: string;
  currentFiles: Record<StudioFileKey, string>;
  gateReport?: GateReport | null;
}): Promise<GeneratedCodeResult> {
  const systemInstruction = buildSkillSystemPrompt(params.role);

  const gateContext = params.gateReport
    ? `\nLatest Hard Gate & Typecheck Report:\nStatus: ${params.gateReport.status}\nTypeScript Errors:\n${params.gateReport.typecheckErrors.join('\n') || 'None'}\nGate Output:\n${params.gateReport.rawOutput}\n`
    : '';

  const prompt = `Project: ${params.projectId}
Agent Role: ${params.role}
Director Request: ${params.instruction}
${gateContext}

Current Project Source Files:
--- timeline.ts ---
${params.currentFiles['timeline.ts']}
--- stage.ts ---
${params.currentFiles['stage.ts']}
--- takes.ts ---
${params.currentFiles['takes.ts']}
--- set.tsx ---
${params.currentFiles['set.tsx']}
--- look.ts ---
${params.currentFiles['look.ts']}
--- solids.ts ---
${params.currentFiles['solids.ts']}

Only modify the files relevant to this task. Return complete file contents for any changed file (omit unchanged files or return empty string for unchanged files).`;

  const parsed = await aiJson<{
    summary: string;
    stageTs?: string;
    takesTs?: string;
    setTsx?: string;
    lookTs?: string;
    solidsTs?: string;
  }>(
    {
      system: systemInstruction,
      prompt,
      label: `agent:${params.role}`,
      maxTokens: CODE_MAX_TOKENS,
    },
    {
      type: 'OBJECT',
      properties: {
        summary: { type: 'STRING' },
        stageTs: { type: 'STRING' },
        takesTs: { type: 'STRING' },
        setTsx: { type: 'STRING' },
        lookTs: { type: 'STRING' },
        solidsTs: { type: 'STRING' },
      },
      required: ['summary'],
    },
  );

  const files: Partial<Record<StudioFileKey, string>> = {};
  if (parsed.stageTs?.trim()) files['stage.ts'] = parsed.stageTs;
  if (parsed.takesTs?.trim()) files['takes.ts'] = parsed.takesTs;
  if (parsed.setTsx?.trim()) files['set.tsx'] = parsed.setTsx;
  if (parsed.lookTs?.trim()) files['look.ts'] = parsed.lookTs;
  if (parsed.solidsTs?.trim()) files['solids.ts'] = parsed.solidsTs;

  return { summary: parsed.summary, files };
}

interface CloudAudioParams {
  audioBuffer: Buffer;
  mimeType: string;
  durationSec: number;
  referenceScript?: string;
}

function clampWordTimings(
  raw: Array<{ w: string; s: number; e: number }>,
  durationSec: number,
): WordTiming[] {
  const words: WordTiming[] = [];
  let prevEnd = 0;
  for (const item of raw) {
    const w = String(item.w ?? '').trim();
    if (!w) continue;
    const s = Math.max(prevEnd, Math.min(durationSec - 0.05, Number(item.s) || prevEnd));
    const e = Math.max(s + 0.04, Math.min(durationSec, Number(item.e) || s + 0.2));
    words.push([w, Number(s.toFixed(3)), Number(e.toFixed(3))]);
    prevEnd = Number(e.toFixed(3));
  }
  if (words.length === 0) {
    throw new Error('No spoken words could be timed from the uploaded audio.');
  }
  return words;
}

/**
 * Cloud fallback when local Whisper CLI is not installed. Picks the first available:
 * Gemini (any saved/env Gemini key), then the Whisper API of the active provider
 * (OpenAI / Groq), then a saved OpenAI key.
 */
export async function transcribeAudioInCloud(
  params: CloudAudioParams,
): Promise<{ transcript: string; words: WordTiming[]; engine: 'gemini' | 'whisper' }> {
  const stored = loadServerSettings();
  const active = resolveAiConfig();
  const geminiKey =
    active.provider === 'gemini' ? active.apiKey : resolveProviderKey(stored, 'gemini').key;
  if (geminiKey) {
    const model =
      active.provider === 'gemini' ? active.model : resolveProviderModel(stored, 'gemini');
    return { ...(await transcribeAudioWithGemini(params, geminiKey, model)), engine: 'gemini' };
  }

  const whisperTarget =
    active.spec.audioModel && active.apiKey
      ? active
      : (() => {
          const key = resolveProviderKey(stored, 'openai').key;
          return key ? resolveAiConfig({ provider: 'openai', apiKey: key }) : null;
        })();
  if (whisperTarget?.spec.audioModel) {
    return {
      ...(await transcribeWithWhisperApi(
        params,
        whisperTarget.baseUrl,
        whisperTarget.apiKey,
        whisperTarget.spec.audioModel,
      )),
      engine: 'whisper',
    };
  }

  throw new Error(
    `Voice timing needs local Whisper, or a Gemini / OpenAI / Groq key. ${active.spec.label} cannot read audio. Add one of those keys in Settings.`,
  );
}

async function transcribeWithWhisperApi(
  params: CloudAudioParams,
  baseUrl: string,
  apiKey: string,
  model: string,
): Promise<{ transcript: string; words: WordTiming[] }> {
  const form = new FormData();
  form.append(
    'file',
    new Blob([new Uint8Array(params.audioBuffer)], { type: params.mimeType }),
    'voice.wav',
  );
  form.append('model', model);
  form.append('response_format', 'verbose_json');
  form.append('timestamp_granularities[]', 'word');
  if (params.referenceScript) form.append('prompt', params.referenceScript.slice(0, 800));

  const res = await fetch(`${baseUrl}/audio/transcriptions`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}` },
    body: form,
    signal: AbortSignal.timeout(5 * 60 * 1000),
  });
  const data = (await res.json().catch(() => ({}))) as {
    text?: string;
    words?: Array<{ word?: string; start?: number; end?: number }>;
    error?: { message?: string };
  };
  if (!res.ok) {
    throw new Error(`Whisper API (${model}) failed: ${data.error?.message || res.statusText}`);
  }
  const transcript = (data.text ?? '').trim();
  if (!transcript) throw new Error('Audio transcription returned empty text.');
  const words = clampWordTimings(
    (data.words ?? []).map((w) => ({ w: w.word ?? '', s: Number(w.start), e: Number(w.end) })),
    params.durationSec,
  );
  return { transcript, words };
}

/**
 * Gemini multimodal audio transcription and word-level alignment
 * within the exact ffprobe duration for studio/src/engine/tools/timeline.py.
 */
async function transcribeAudioWithGemini(
  params: CloudAudioParams,
  apiKey: string,
  model: string,
): Promise<{ transcript: string; words: WordTiming[] }> {
  const ai = geminiClient(apiKey);
  const base64Audio = params.audioBuffer.toString('base64');

  const txRes = await ai.models.generateContent({
    model,
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: params.mimeType,
            data: base64Audio,
          },
        },
        {
          text: 'Transcribe the spoken narration accurately verbatim with punctuation.',
        },
      ],
    },
  });

  const transcript = (txRes.text ?? '').trim();
  if (!transcript) {
    throw new Error('Audio transcription returned empty text.');
  }

  const alignRes = await ai.models.generateContent({
    model,
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: params.mimeType,
            data: base64Audio,
          },
        },
        {
          text: `Listen to the attached voiceover (exact total duration: ${params.durationSec.toFixed(3)} seconds) and align every spoken word to exact start and end timestamps in seconds.
Verbatim transcript:
"""
${transcript}
"""
${params.referenceScript ? `Optional reference script for spelling:\n"""\n${params.referenceScript}\n"""` : ''}

Rules:
- Return every spoken word in order with numeric start ("s") and end ("e") in seconds.
- Keep 0 <= s < e <= ${params.durationSec.toFixed(3)} and strictly non-decreasing start times.
- Preserve punctuation attached to words (e.g. "test.", "cart,").`,
        },
      ],
    },
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          words: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                w: { type: Type.STRING },
                s: { type: Type.NUMBER },
                e: { type: Type.NUMBER },
              },
              required: ['w', 's', 'e'],
            },
          },
        },
        required: ['words'],
      },
    },
  });

  const parsed = parseJsonReply<{
    words: Array<{ w: string; s: number; e: number }>;
  }>(alignRes.text, 'word timestamp alignment');

  return { transcript, words: clampWordTimings(parsed.words ?? [], params.durationSec) };
}

export interface PartEditResult {
  summary: string;
  patch: Partial<import('../src/types/studio').SceneObjectOverride>;
}

/**
 * Targeted single-part editor: modifies ONLY the selected character, prop, or architectural element
 * without wiping the rest of the set or losing saved transforms.
 */
export async function editSelectedPartWithAI(params: {
  targetId: string;
  targetName: string;
  targetKind: 'character' | 'prop' | 'architecture' | 'lighting';
  currentOverride?: import('../src/types/studio').SceneObjectOverride;
  prompt: string;
  shotName?: string;
  attachments?: AttachedFileRef[];
}): Promise<PartEditResult> {
  const { parsePartEditFallback } = await import('../src/utils/sceneEdits');
  if (!isAiReady()) {
    return parsePartEditFallback(
      params.prompt,
      params.targetKind,
      params.currentOverride,
    );
  }

  try {
    const promptText = `You are editing ONE specific element inside a 3D animated short scene.
Selected Element:
- ID: ${params.targetId}
- Name: ${params.targetName}
- Kind: ${params.targetKind}
- Shot: ${params.shotName || 'current'}
- Current override JSON: ${JSON.stringify(params.currentOverride ?? {})}

User request:
"""
${params.prompt}
"""

Rules:
- Modify ONLY fields explicitly requested by the user. Leave unrelated fields omitted/null.
- For characters:
  - act must be one of: idle, talk, wave, walk, point, shrug, think, present, gasp, crossed, hip, celebrate, sit
  - expr must be one of: neutral, happy, laugh, smirk, sad, worried, panicked, angry, furious, deadpan, tired, shock, skeptical, determined, wink
  - look is a number in [-1, 1] (-1 left, 0 forward, 1 right)
  - color is a 6-digit hex color string (e.g. "#3a6ea5") for outfit/shirt color override
  - flush is 0..1 blush/anger cheek intensity, sweat is boolean, steam is boolean
- For props/architecture:
  - color is a 6-digit hex color string (e.g. "#8c4a32")
  - materialClass is one of: concrete, asphalt, metal, steel, chrome, brass, paintMetal, glass, wood, brick, tile, plastic, fabric, ceramic, paper, foliage, wall, paint, grass, emissive
  - roughness (0..1), metalness (0..1), clearcoat (0..1), emissiveIntensity (0..2.5), opacity (0..1)
- For any object:
  - visible is boolean (only set if user asks to hide/show)
  - posDelta is [dx, dy, dz] in meters if user asks to move/nudge it
  - rotYDeg is rotation delta in degrees around Y if user asks to turn/rotate it
  - scaleFactor is a positive multiplier (e.g. 1.25 or 0.8) if user asks to scale bigger/smaller

Return strict JSON.`;

    const partSchema: JsonSchema = {
          type: 'OBJECT',
          properties: {
            summary: { type: 'STRING' },
            color: { type: 'STRING', nullable: true },
            materialClass: { type: 'STRING', nullable: true },
            roughness: { type: 'NUMBER', nullable: true },
            metalness: { type: 'NUMBER', nullable: true },
            clearcoat: { type: 'NUMBER', nullable: true },
            emissiveIntensity: { type: 'NUMBER', nullable: true },
            opacity: { type: 'NUMBER', nullable: true },
            visible: { type: 'BOOLEAN', nullable: true },
            act: { type: 'STRING', nullable: true },
            expr: { type: 'STRING', nullable: true },
            look: { type: 'NUMBER', nullable: true },
            flush: { type: 'NUMBER', nullable: true },
            sweat: { type: 'BOOLEAN', nullable: true },
            steam: { type: 'BOOLEAN', nullable: true },
            posDelta: {
              type: 'ARRAY',
              items: { type: 'NUMBER' },
              nullable: true,
            },
            rotYDeg: { type: 'NUMBER', nullable: true },
            scaleFactor: { type: 'NUMBER', nullable: true },
          },
          required: ['summary'],
    };

    const parsed = await aiJson<{
      summary: string;
      color?: string | null;
      materialClass?: string | null;
      roughness?: number | null;
      metalness?: number | null;
      clearcoat?: number | null;
      emissiveIntensity?: number | null;
      opacity?: number | null;
      visible?: boolean | null;
      act?: string | null;
      expr?: string | null;
      look?: number | null;
      flush?: number | null;
      sweat?: boolean | null;
      steam?: boolean | null;
      posDelta?: number[] | null;
      rotYDeg?: number | null;
      scaleFactor?: number | null;
    }>(
      {
        prompt: promptText,
        attachments: params.attachments,
        label: 'targeted part edit',
      },
      partSchema,
    );

    const patch: Partial<import('../src/types/studio').SceneObjectOverride> = {};
    if (parsed.color && /^#[0-9a-fA-F]{6}$/.test(parsed.color)) {
      patch.color = parsed.color.toLowerCase();
    }
    const validMats = new Set([
      'concrete', 'asphalt', 'metal', 'steel', 'chrome', 'brass', 'paintMetal',
      'glass', 'wood', 'brick', 'tile', 'plastic', 'fabric', 'ceramic',
      'paper', 'foliage', 'wall', 'paint', 'grass', 'emissive',
    ]);
    if (parsed.materialClass && validMats.has(parsed.materialClass)) {
      patch.materialClass = parsed.materialClass as import('../src/types/studio').RcMaterialClass;
    }
    if (typeof parsed.roughness === 'number' && Number.isFinite(parsed.roughness)) {
      patch.roughness = Math.max(0, Math.min(1, parsed.roughness));
    }
    if (typeof parsed.metalness === 'number' && Number.isFinite(parsed.metalness)) {
      patch.metalness = Math.max(0, Math.min(1, parsed.metalness));
    }
    if (typeof parsed.clearcoat === 'number' && Number.isFinite(parsed.clearcoat)) {
      patch.clearcoat = Math.max(0, Math.min(1, parsed.clearcoat));
    }
    if (typeof parsed.emissiveIntensity === 'number' && Number.isFinite(parsed.emissiveIntensity)) {
      patch.emissiveIntensity = Math.max(0, Math.min(2.5, parsed.emissiveIntensity));
    }
    if (typeof parsed.opacity === 'number' && Number.isFinite(parsed.opacity)) {
      patch.opacity = Math.max(0.05, Math.min(1, parsed.opacity));
    }
    if (typeof parsed.visible === 'boolean') patch.visible = parsed.visible;
    if (parsed.act) patch.act = parsed.act;
    if (parsed.expr) patch.expr = parsed.expr;
    if (typeof parsed.look === 'number' && Number.isFinite(parsed.look)) {
      patch.look = Math.max(-1, Math.min(1, parsed.look));
    }
    if (typeof parsed.flush === 'number' && Number.isFinite(parsed.flush)) {
      patch.flush = Math.max(0, Math.min(1, parsed.flush));
    }
    if (typeof parsed.sweat === 'boolean') patch.sweat = parsed.sweat;
    if (typeof parsed.steam === 'boolean') patch.steam = parsed.steam;

    const hasTransformNudge =
      (Array.isArray(parsed.posDelta) && parsed.posDelta.length === 3) ||
      (typeof parsed.rotYDeg === 'number' && parsed.rotYDeg !== 0) ||
      (typeof parsed.scaleFactor === 'number' && parsed.scaleFactor > 0.05 && parsed.scaleFactor !== 1);

    if (hasTransformNudge) {
      const base = params.currentOverride?.transform ?? {
        pos: [0, 0, 0] as [number, number, number],
        rot: [0, 0, 0] as [number, number, number],
        scale: [1, 1, 1] as [number, number, number],
      };
      const dx = parsed.posDelta?.[0] ?? 0;
      const dy = parsed.posDelta?.[1] ?? 0;
      const dz = parsed.posDelta?.[2] ?? 0;
      const ry = ((parsed.rotYDeg ?? 0) * Math.PI) / 180;
      const sf = parsed.scaleFactor && parsed.scaleFactor > 0.05 ? parsed.scaleFactor : 1;
      patch.transform = {
        pos: [
          Number((base.pos[0] + dx).toFixed(3)),
          Number((base.pos[1] + dy).toFixed(3)),
          Number((base.pos[2] + dz).toFixed(3)),
        ],
        rot: [base.rot[0], Number((base.rot[1] + ry).toFixed(3)), base.rot[2]],
        scale: [
          Number((base.scale[0] * sf).toFixed(3)),
          Number((base.scale[1] * sf).toFixed(3)),
          Number((base.scale[2] * sf).toFixed(3)),
        ],
      };
    }

    if (Object.keys(patch).length === 0) {
      return parsePartEditFallback(
        params.prompt,
        params.targetKind,
        params.currentOverride,
      );
    }

    return {
      summary: parsed.summary || 'Updated selected part.',
      patch,
    };
  } catch {
    return parsePartEditFallback(
      params.prompt,
      params.targetKind,
      params.currentOverride,
    );
  }
}


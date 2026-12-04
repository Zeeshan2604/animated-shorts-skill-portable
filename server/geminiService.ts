import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type {
  GateReport,
  LightTier,
  StudioFileKey,
  WordTiming,
} from '../src/types/studio';
import { buildSkillSystemPrompt, type AgentRole } from './skillsLoader';

function getClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured on the server. Add your Gemini API key in Settings > Secrets.',
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function parseJsonResponse<T>(rawText: string | undefined, label: string): T {
  const text = (rawText ?? '').trim();
  if (!text) {
    throw new Error(`Model returned an empty response for ${label}.`);
  }
  try {
    return JSON.parse(text) as T;
  } catch {
    const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (fenced) {
      return JSON.parse(fenced[1].trim()) as T;
    }
    throw new Error(`Could not parse structured JSON returned for ${label}.`);
  }
}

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
}): Promise<GeneratedScriptResult> {
  const ai = getClient();
  const systemInstruction = buildSkillSystemPrompt('scriptwriter');

  const prompt = `Create or refine a viral 9:16 animated story short script strictly following 02_STORY_FORMULA.md.
Target duration: ${params.targetSeconds ?? 55} seconds (~${Math.round((params.targetSeconds ?? 55) * 2.8)} words).
Preferred cast (if any): ${params.selectedCast?.join(', ') || 'choose best fit from the 20 characters'}.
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

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      systemInstruction,
      thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          hookSummary: { type: Type.STRING },
          script: { type: Type.STRING },
          recommendedCast: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          recommendedKits: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          shotNotes: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                shot: { type: Type.STRING },
                visual: { type: Type.STRING },
                camera: { type: Type.STRING },
                lighting: { type: Type.STRING },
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
    },
  });

  return parseJsonResponse<GeneratedScriptResult>(
    response.text,
    'script generation',
  );
}

export interface GeneratedCodeResult {
  summary: string;
  files: Partial<Record<StudioFileKey, string>>;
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
}): Promise<GeneratedCodeResult> {
  const ai = getClient();
  const systemInstruction = buildSkillSystemPrompt('builder');

  const prompt = `Build complete, compiling TypeScript files for AnimatedShortsKit project "${params.projectId}" ("${params.title}").
Light tier: ${params.lightTier}
Selected Cast: ${params.cast.join(', ') || 'youngman, grandma'}
Selected Environment Kits: ${params.kits.join(', ') || 'downtown'}

Script (with [shot] markers):
"""
${params.script}
"""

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

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      systemInstruction,
      thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          summary: { type: Type.STRING },
          stageTs: { type: Type.STRING },
          takesTs: { type: Type.STRING },
          setTsx: { type: Type.STRING },
          lookTs: { type: Type.STRING },
          solidsTs: { type: Type.STRING },
        },
        required: [
          'summary',
          'stageTs',
          'takesTs',
          'setTsx',
          'lookTs',
          'solidsTs',
        ],
      },
    },
  });

  const parsed = parseJsonResponse<{
    summary: string;
    stageTs: string;
    takesTs: string;
    setTsx: string;
    lookTs: string;
    solidsTs: string;
  }>(response.text, 'video code generation');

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
  const ai = getClient();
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

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      systemInstruction,
      thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          summary: { type: Type.STRING },
          stageTs: { type: Type.STRING },
          takesTs: { type: Type.STRING },
          setTsx: { type: Type.STRING },
          lookTs: { type: Type.STRING },
          solidsTs: { type: Type.STRING },
        },
        required: ['summary'],
      },
    },
  });

  const parsed = parseJsonResponse<{
    summary: string;
    stageTs?: string;
    takesTs?: string;
    setTsx?: string;
    lookTs?: string;
    solidsTs?: string;
  }>(response.text, `agent:${params.role}`);

  const files: Partial<Record<StudioFileKey, string>> = {};
  if (parsed.stageTs?.trim()) files['stage.ts'] = parsed.stageTs;
  if (parsed.takesTs?.trim()) files['takes.ts'] = parsed.takesTs;
  if (parsed.setTsx?.trim()) files['set.tsx'] = parsed.setTsx;
  if (parsed.lookTs?.trim()) files['look.ts'] = parsed.lookTs;
  if (parsed.solidsTs?.trim()) files['solids.ts'] = parsed.solidsTs;

  return { summary: parsed.summary, files };
}

/**
 * Fallback audio transcription when local Whisper CLI is not installed on the server.
 * Uses gemini-3.5-transcribe for accurate speech recognition, then aligns word timestamps
 * within the exact ffprobe duration for studio/src/engine/tools/timeline.py.
 */
export async function transcribeAudioWithGemini(params: {
  audioBuffer: Buffer;
  mimeType: string;
  durationSec: number;
  referenceScript?: string;
}): Promise<{ transcript: string; words: WordTiming[] }> {
  const ai = getClient();
  const base64Audio = params.audioBuffer.toString('base64');

  // Step 1: Dedicated transcription via gemini-3.5-transcribe
  const txRes = await ai.models.generateContent({
    model: 'gemini-3.5-transcribe',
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

  // Step 2: Produce precise word-level start/end timestamps bounded by ffprobe duration
  const alignRes = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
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
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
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

  const parsed = parseJsonResponse<{
    words: Array<{ w: string; s: number; e: number }>;
  }>(alignRes.text, 'word timestamp alignment');

  const words: WordTiming[] = [];
  let prevEnd = 0;
  for (const item of parsed.words) {
    const w = item.w.trim();
    if (!w) continue;
    const s = Math.max(prevEnd, Math.min(params.durationSec - 0.05, Number(item.s) || prevEnd));
    const e = Math.max(s + 0.04, Math.min(params.durationSec, Number(item.e) || s + 0.2));
    words.push([w, Number(s.toFixed(3)), Number(e.toFixed(3))]);
    prevEnd = Number(e.toFixed(3));
  }

  if (words.length === 0) {
    throw new Error('No spoken words could be timed from the uploaded audio.');
  }

  return { transcript, words };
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
}): Promise<PartEditResult> {
  const { parsePartEditFallback } = await import('../src/utils/sceneEdits');
  if (!process.env.GEMINI_API_KEY) {
    return parsePartEditFallback(
      params.prompt,
      params.targetKind,
      params.currentOverride,
    );
  }

  try {
    const ai = getClient();
    const res = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `You are editing ONE specific element inside a 3D animated short scene.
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
  - expr must be one of: neutral, happy, grin, shock, surprised, angry, sad, worried, skeptic, proud, tired
  - look is a number in [-1, 1] (-1 left, 0 forward, 1 right)
  - color is a 6-digit hex color string (e.g. "#3a6ea5") for outfit/shirt color override
- For props/architecture:
  - color is a 6-digit hex color string (e.g. "#8c4a32")
  - materialClass is one of: concrete, asphalt, metal, steel, chrome, brass, paintMetal, glass, wood, brick, tile, plastic, fabric, ceramic, paper, foliage, wall, paint, grass
- For any object:
  - visible is boolean (only set if user asks to hide/show)
  - posDelta is [dx, dy, dz] in meters if user asks to move/nudge it
  - rotYDeg is rotation delta in degrees around Y if user asks to turn/rotate it
  - scaleFactor is a positive multiplier (e.g. 1.25 or 0.8) if user asks to scale bigger/smaller

Return strict JSON.`,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            color: { type: Type.STRING, nullable: true },
            materialClass: { type: Type.STRING, nullable: true },
            visible: { type: Type.BOOLEAN, nullable: true },
            act: { type: Type.STRING, nullable: true },
            expr: { type: Type.STRING, nullable: true },
            look: { type: Type.NUMBER, nullable: true },
            posDelta: {
              type: Type.ARRAY,
              items: { type: Type.NUMBER },
              nullable: true,
            },
            rotYDeg: { type: Type.NUMBER, nullable: true },
            scaleFactor: { type: Type.NUMBER, nullable: true },
          },
          required: ['summary'],
        },
      },
    });

    const parsed = parseJsonResponse<{
      summary: string;
      color?: string | null;
      materialClass?: string | null;
      visible?: boolean | null;
      act?: string | null;
      expr?: string | null;
      look?: number | null;
      posDelta?: number[] | null;
      rotYDeg?: number | null;
      scaleFactor?: number | null;
    }>(res.text, 'targeted part edit');

    const patch: Partial<import('../src/types/studio').SceneObjectOverride> = {};
    if (parsed.color && /^#[0-9a-fA-F]{6}$/.test(parsed.color)) {
      patch.color = parsed.color.toLowerCase();
    }
    const validMats = new Set([
      'concrete', 'asphalt', 'metal', 'steel', 'chrome', 'brass', 'paintMetal',
      'glass', 'wood', 'brick', 'tile', 'plastic', 'fabric', 'ceramic',
      'paper', 'foliage', 'wall', 'paint', 'grass',
    ]);
    if (parsed.materialClass && validMats.has(parsed.materialClass)) {
      patch.materialClass = parsed.materialClass as import('../src/types/studio').RcMaterialClass;
    }
    if (typeof parsed.visible === 'boolean') patch.visible = parsed.visible;
    if (parsed.act) patch.act = parsed.act;
    if (parsed.expr) patch.expr = parsed.expr;
    if (typeof parsed.look === 'number' && Number.isFinite(parsed.look)) {
      patch.look = Math.max(-1, Math.min(1, parsed.look));
    }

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


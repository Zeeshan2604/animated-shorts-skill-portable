import type {
  ParsedPerson,
  RcMaterialClass,
  SceneEdits,
  SceneLightingConfig,
  SceneObjectOverride,
  ShotCameraOverride,
} from '../types/studio';

export const EMPTY_SCENE_EDITS: SceneEdits = {
  objects: {},
};

export function mergeSceneOverride(
  edits: SceneEdits | undefined,
  objectId: string,
  patch: Partial<SceneObjectOverride>,
): SceneEdits {
  const prev = edits?.objects ?? {};
  const existing = prev[objectId] ?? {};
  const nextObj: SceneObjectOverride = {
    ...existing,
    ...patch,
    ...(patch.transform
      ? {
          transform: {
            pos: [...patch.transform.pos] as [number, number, number],
            rot: [...patch.transform.rot] as [number, number, number],
            scale: [...patch.transform.scale] as [number, number, number],
          },
        }
      : {}),
    ...(patch.uvRepeat
      ? { uvRepeat: [...patch.uvRepeat] as [number, number] }
      : {}),
    ...(patch.customMaps
      ? { customMaps: { ...(existing.customMaps ?? {}), ...patch.customMaps } }
      : {}),
  };
  return {
    ...edits,
    objects: {
      ...prev,
      [objectId]: nextObj,
    },
    updatedAt: new Date().toISOString(),
  };
}

export function clearSceneOverride(
  edits: SceneEdits | undefined,
  objectId: string,
): SceneEdits {
  const next = { ...(edits?.objects ?? {}) };
  delete next[objectId];
  return {
    ...edits,
    objects: next,
    updatedAt: new Date().toISOString(),
  };
}

export function updateSceneLighting(
  edits: SceneEdits | undefined,
  lighting: SceneLightingConfig | undefined,
): SceneEdits {
  return {
    ...(edits ?? EMPTY_SCENE_EDITS),
    objects: { ...(edits?.objects ?? {}) },
    lighting: lighting
      ? {
          ...lighting,
          shadowTintRgb: [...lighting.shadowTintRgb] as [number, number, number],
          highlightTintRgb: [...lighting.highlightTintRgb] as [number, number, number],
          practicals: lighting.practicals.map((p) => ({
            ...p,
            pos: [...p.pos] as [number, number, number],
          })),
        }
      : undefined,
    updatedAt: new Date().toISOString(),
  };
}

export function updateShotCameraOverride(
  edits: SceneEdits | undefined,
  shotName: string,
  override: ShotCameraOverride | null,
): SceneEdits {
  const prevShots = { ...(edits?.shotOverrides ?? {}) };
  if (override) {
    prevShots[shotName] = { ...override };
  } else {
    delete prevShots[shotName];
  }
  return {
    ...(edits ?? EMPTY_SCENE_EDITS),
    objects: { ...(edits?.objects ?? {}) },
    shotOverrides: prevShots,
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Applies saved character overrides (position, action, expression, look, view, flush, sweat, steam, outfit color)
 * onto a parsed stage character without mutating the source object.
 */
export function applyCharacterOverride(
  person: ParsedPerson,
  override?: SceneObjectOverride,
): ParsedPerson {
  if (!override) return person;
  return {
    ...person,
    ...(override.transform?.pos ? { p: [...override.transform.pos] as [number, number, number] } : {}),
    ...(override.act ? { act: override.act } : {}),
    ...(override.expr ? { expr: override.expr } : {}),
    ...(typeof override.look === 'number' ? { look: override.look } : {}),
    ...(override.view ? { view: override.view } : {}),
    ...(typeof override.flush === 'number' ? { flush: override.flush } : {}),
    ...(typeof override.sweat === 'boolean' ? { sweat: override.sweat } : {}),
    ...(typeof override.steam === 'boolean' ? { steam: override.steam } : {}),
    ...(override.color ? { colorOverride: override.color } : {}),
  };
}

const NAMED_COLORS: Record<string, string> = {
  red: '#c83e3b',
  crimson: '#b42b38',
  scarlet: '#d63e34',
  orange: '#d97236',
  amber: '#d89a38',
  yellow: '#e0be46',
  gold: '#d4a644',
  green: '#3c8556',
  emerald: '#2f8a62',
  olive: '#687644',
  teal: '#2f7f86',
  cyan: '#329eb8',
  blue: '#3968a8',
  navy: '#25395c',
  indigo: '#3a4278',
  purple: '#6b4992',
  violet: '#7a52a8',
  pink: '#d46894',
  magenta: '#c9408c',
  white: '#eceae4',
  cream: '#e6dcc8',
  beige: '#cbbba0',
  brown: '#754e34',
  wood: '#8b5e3c',
  gray: '#6e7480',
  grey: '#6e7480',
  silver: '#aeb6c2',
  charcoal: '#32363e',
  black: '#1f2228',
};

const MATERIAL_KEYWORDS: Array<[RegExp, RcMaterialClass]> = [
  [/\b(brass|bronze|gold\s+metal)\b/i, 'brass'],
  [/\b(chrome|mirror\s+metal|polished\s+chrome)\b/i, 'chrome'],
  [/\b(steel|brushed\s+steel|stainless)\b/i, 'steel'],
  [/\b(metal|iron|aluminum|metallic)\b/i, 'metal'],
  [/\b(painted\s+metal|enamel|car\s+paint)\b/i, 'paintMetal'],
  [/\b(wood|wooden|timber|oak|cedar|pine)\b/i, 'wood'],
  [/\b(brick|masonry)\b/i, 'brick'],
  [/\b(tile|tiled|ceramic\s+tile|terrazzo)\b/i, 'tile'],
  [/\b(ceramic|porcelain|glazed|terracotta|pottery)\b/i, 'ceramic'],
  [/\b(fabric|cloth|canvas|curtain|noren|textile)\b/i, 'fabric'],
  [/\b(paper|parchment|certificate|poster|cardboard)\b/i, 'paper'],
  [/\b(foliage|leaf|leaves|plant|shrub|bush)\b/i, 'foliage'],
  [/\b(concrete|cement|stone)\b/i, 'concrete'],
  [/\b(asphalt|tarmac|pavement)\b/i, 'asphalt'],
  [/\b(glass|crystal|translucent|window)\b/i, 'glass'],
  [/\b(plastic|vinyl|acrylic|glossy)\b/i, 'plastic'],
  [/\b(plaster|stucco|drywall|wall)\b/i, 'wall'],
  [/\b(matte|paint|painted)\b/i, 'paint'],
];

const ACTION_KEYWORDS: Array<[RegExp, string]> = [
  [/\b(wave|waving)\b/i, 'wave'],
  [/\b(walk|walking|stroll)\b/i, 'walk'],
  [/\b(point|pointing)\b/i, 'point'],
  [/\b(shrug|shrugging)\b/i, 'shrug'],
  [/\b(think|thinking|chin)\b/i, 'think'],
  [/\b(present|presenting|offer|hand\s+over)\b/i, 'present'],
  [/\b(gasp|shocked\s+pose|hands\s+up)\b/i, 'gasp'],
  [/\b(cross|crossed\s+arms|fold\s+arms)\b/i, 'crossed'],
  [/\b(hip|hands\s+on\s+hips)\b/i, 'hip'],
  [/\b(celebrate|cheer|victory)\b/i, 'celebrate'],
  [/\b(talk|talking|speak|gesture)\b/i, 'talk'],
  [/\b(sit|sitting|seated)\b/i, 'sit'],
  [/\b(idle|stand|standing|relax)\b/i, 'idle'],
];

const EXPR_KEYWORDS: Array<[RegExp, string]> = [
  [/\b(shock|shocked|amazed|stunned|wide\s+eyes)\b/i, 'shock'],
  [/\b(surpris|astonish)\b/i, 'surprised'],
  [/\b(happy|smile|smiling|cheerful)\b/i, 'happy'],
  [/\b(grin|grinning|big\s+smile|excited)\b/i, 'grin'],
  [/\b(angry|mad|furious|annoyed)\b/i, 'angry'],
  [/\b(sad|upset|down)\b/i, 'sad'],
  [/\b(worried|nervous|anxious|scared)\b/i, 'worried'],
  [/\b(skeptic|suspicious|doubt|deadpan|unimpressed)\b/i, 'skeptic'],
  [/\b(proud|smug|confident)\b/i, 'proud'],
  [/\b(tired|exhausted|sleepy)\b/i, 'tired'],
  [/\b(neutral|calm)\b/i, 'neutral'],
];

/**
 * Deterministic natural-language parser for targeted single-part edits.
 * Works immediately as a fast fallback when Gemini is unavailable or for simple commands.
 */
export function parsePartEditFallback(
  prompt: string,
  targetKind: 'character' | 'prop' | 'architecture' | 'lighting',
  current?: SceneObjectOverride,
): { summary: string; patch: Partial<SceneObjectOverride> } {
  const lower = prompt.toLowerCase();
  const patch: Partial<SceneObjectOverride> = {};
  const changes: string[] = [];

  // Hex color detection first
  const hexMatch = prompt.match(/#[0-9a-fA-F]{6}\b/);
  if (hexMatch) {
    patch.color = hexMatch[0].toLowerCase();
    changes.push(`color ${patch.color}`);
  } else {
    for (const [name, hex] of Object.entries(NAMED_COLORS)) {
      if (new RegExp(`\\b${name}\\b`, 'i').test(lower)) {
        patch.color = hex;
        changes.push(`color ${name}`);
        break;
      }
    }
  }

  // Visibility
  if (/\b(hide|remove|invisible|turn off)\b/i.test(lower)) {
    patch.visible = false;
    changes.push('hidden');
  } else if (/\b(show|unhide|visible|restore)\b/i.test(lower)) {
    patch.visible = true;
    changes.push('visible');
  }

  if (targetKind === 'character') {
    for (const [rx, act] of ACTION_KEYWORDS) {
      if (rx.test(lower)) {
        patch.act = act;
        changes.push(`action "${act}"`);
        break;
      }
    }
    for (const [rx, expr] of EXPR_KEYWORDS) {
      if (rx.test(lower)) {
        patch.expr = expr;
        changes.push(`expression "${expr}"`);
        break;
      }
    }
    if (/\blook\s+left\b|\bface\s+left\b/i.test(lower)) {
      patch.look = -0.8;
      changes.push('look left');
    } else if (/\blook\s+right\b|\bface\s+right\b/i.test(lower)) {
      patch.look = 0.8;
      changes.push('look right');
    } else if (/\blook\s+(forward|ahead|camera|straight)\b/i.test(lower)) {
      patch.look = 0;
      changes.push('look forward');
    }
  } else {
    for (const [rx, matClass] of MATERIAL_KEYWORDS) {
      if (rx.test(lower)) {
        patch.materialClass = matClass;
        changes.push(`material ${matClass}`);
        break;
      }
    }
  }

  // Scale / relative move nudges
  const baseT = current?.transform ?? {
    pos: [0, 0, 0] as [number, number, number],
    rot: [0, 0, 0] as [number, number, number],
    scale: [1, 1, 1] as [number, number, number],
  };
  let touchedTransform = false;
  const pos: [number, number, number] = [...baseT.pos];
  const rot: [number, number, number] = [...baseT.rot];
  const scale: [number, number, number] = [...baseT.scale];

  if (/\b(bigger|larger|scale up|grow|taller)\b/i.test(lower)) {
    scale[0] = Number((scale[0] * 1.2).toFixed(2));
    scale[1] = Number((scale[1] * 1.2).toFixed(2));
    scale[2] = Number((scale[2] * 1.2).toFixed(2));
    touchedTransform = true;
    changes.push('scaled +20%');
  } else if (/\b(smaller|shrink|scale down|shorter)\b/i.test(lower)) {
    scale[0] = Number((scale[0] * 0.82).toFixed(2));
    scale[1] = Number((scale[1] * 0.82).toFixed(2));
    scale[2] = Number((scale[2] * 0.82).toFixed(2));
    touchedTransform = true;
    changes.push('scaled -18%');
  }

  if (/\bmove\s+left\b/i.test(lower)) {
    pos[0] = Number((pos[0] - 0.5).toFixed(2));
    touchedTransform = true;
    changes.push('moved left 0.5m');
  } else if (/\bmove\s+right\b/i.test(lower)) {
    pos[0] = Number((pos[0] + 0.5).toFixed(2));
    touchedTransform = true;
    changes.push('moved right 0.5m');
  }
  if (/\bmove\s+(forward|closer)\b/i.test(lower)) {
    pos[2] = Number((pos[2] + 0.5).toFixed(2));
    touchedTransform = true;
    changes.push('moved forward 0.5m');
  } else if (/\bmove\s+(back|backward|away)\b/i.test(lower)) {
    pos[2] = Number((pos[2] - 0.5).toFixed(2));
    touchedTransform = true;
    changes.push('moved back 0.5m');
  }
  if (/\brotate\b|\bturn\s+around\b/i.test(lower)) {
    rot[1] = Number((rot[1] + Math.PI / 4).toFixed(3));
    touchedTransform = true;
    changes.push('rotated +45°');
  }

  if (touchedTransform) {
    patch.transform = { pos, rot, scale };
  }

  const summary =
    changes.length > 0
      ? `Updated selected part: ${changes.join(', ')}.`
      : 'Applied part edit.';
  return { summary, patch };
}

/**
 * Syncs a saved character [x, y, z] position back into stage.ts so Remotion HD renders
 * match the layout saved in the interactive 3D viewport.
 */
export function syncCharacterPosInStageCode(
  stageCode: string,
  who: string,
  newPos: [number, number, number],
): string {
  const escaped = who.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const formatted = `[${newPos.map((n) => Number(n.toFixed(2))).join(', ')}]`;
  // Match object literals with who: 'name' followed closely by static p: [x, y, z]
  const rx = new RegExp(
    `(who\\s*:\\s*['"]${escaped}['"][^\\n{}]{0,80}?p\\s*:\\s*)\\[\\s*-?\\d+(?:\\.\\d+)?\\s*,\\s*-?\\d+(?:\\.\\d+)?\\s*,\\s*-?\\d+(?:\\.\\d+)?\\s*\\]`,
    'g',
  );
  return stageCode.replace(rx, `$1${formatted}`);
}

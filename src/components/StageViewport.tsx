import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import {
  Camera,
  Gauge,
  Orbit,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Subtitles,
} from 'lucide-react';
import type {
  EditableObjectInfo,
  LightTier,
  LightingMeterReading,
  ParsedLook,
  ParsedTake,
  ParsedTimeline,
  RcMaterialClass,
  SceneEdits,
  SceneLightingConfig,
  SceneTransform,
  ShotCameraOverride,
  ShotTransitionStyle,
} from '../types/studio';
import {
  getCaptionAtFrame,
  getShotAtFrame,
  getTodAtSeconds,
  parseStageSource,
} from '../utils/studioParser';
import { applyCharacterOverride } from '../utils/sceneEdits';
import {
  NOINK,
  createStageBuilders,
  disposeObject3D,
  getLightingColors,
  setCharTint,
  solveSmoothedStageCamera,
} from '../three/stageScene';
import { setFaceLightFromConfig } from '../three/faceLight';
import {
  createLightingConfig,
  defaultPresetForTod,
  evaluateLightingMeter,
  sunSphericalToCartesian,
} from '../three/lightingPresets';
import {
  RC_GRADE_SHADER,
  RC_MAT,
  createSkyEnv,
  loadCustomTextureFromDataUrl,
  rcMaps,
  type RcMapKind,
  type SkyEnvMode,
} from '../three/rcMaps';
import { updateMallAtmScene1 } from '../three/mallAtmKit';

export type ViewportViewMode = 'shot' | 'overview';
export type GizmoMode = 'translate' | 'rotate' | 'scale';

interface StageViewportProps {
  timeline: ParsedTimeline;
  stageCode: string;
  takes: ParsedTake[];
  look: ParsedLook;
  kits: string[];
  lightTier: LightTier;
  frame: number;
  onChangeFrame: (frame: number) => void;
  playing: boolean;
  onTogglePlaying: () => void;
  voiceAudioUrl: string | null;
  viewMode: ViewportViewMode;
  onChangeViewMode: (mode: ViewportViewMode) => void;
  gizmoMode: GizmoMode;
  snapEnabled: boolean;
  gridMoveSnap: number;
  gridRotSnapDeg: number;
  showLightingMeter: boolean;
  onToggleLightingMeter: () => void;
  showCaptions: boolean;
  onToggleCaptions: () => void;
  selectedObjectId: string | null;
  onSelectObject: (id: string | null) => void;
  sceneEdits: SceneEdits;
  onTransformObject: (id: string, transform: SceneTransform) => void;
  onUpdateShotOverride: (shotName: string, override: ShotCameraOverride | null) => void;
  onObjectsChange: (objects: EditableObjectInfo[]) => void;
}

const MAT_CLASS_TO_MAP_KIND: Partial<Record<RcMaterialClass, RcMapKind>> = {
  wall: 'wall',
  paint: 'wall',
  wood: 'wood',
  brick: 'brick',
  tile: 'tile',
  concrete: 'concrete',
  asphalt: 'asphalt',
  grass: 'grass',
  foliage: 'foliage',
  metal: 'metal',
  steel: 'metal',
  chrome: 'metal',
  brass: 'metal',
  paintMetal: 'paintMetal',
  plastic: 'plastic',
  fabric: 'fabric',
  ceramic: 'ceramic',
  paper: 'paper',
};

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function round3(n: number): number {
  return Math.round(n * 1000) / 1000;
}

function findEditableAncestor(obj: THREE.Object3D | null): THREE.Object3D | null {
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    if (typeof cur.userData?.editableId === 'string') {
      return cur;
    }
    cur = cur.parent;
  }
  return null;
}

function captureBaseState(root: THREE.Object3D) {
  root.traverse((obj) => {
    if (typeof obj.userData?.editableId === 'string' && !obj.userData.baseTransformCaptured) {
      obj.userData.baseTransformCaptured = true;
      obj.userData.basePos = [obj.position.x, obj.position.y, obj.position.z];
      obj.userData.baseRot = [obj.rotation.x, obj.rotation.y, obj.rotation.z];
      obj.userData.baseScale = [obj.scale.x, obj.scale.y, obj.scale.z];
    }
    if (obj instanceof THREE.Mesh) {
      if (obj.userData?.isPlanarReflector || obj.userData?.isInkOutline) return;
      const m = obj.material;
      if (
        !Array.isArray(m) &&
        (m instanceof THREE.MeshStandardMaterial || m instanceof THREE.MeshPhysicalMaterial) &&
        !obj.userData.baseMatCaptured
      ) {
        // Clone shared materials per-mesh so editing one object NEVER mutates neighboring objects!
        const uniqueMat = m.clone();
        uniqueMat.userData.clonedForEdit = true;
        obj.material = uniqueMat;

        obj.userData.baseMatCaptured = true;
        obj.userData.origColor = `#${uniqueMat.color.getHexString()}`;
        obj.userData.origRoughness = uniqueMat.roughness;
        obj.userData.origMetalness = uniqueMat.metalness;
        obj.userData.origClearcoat =
          uniqueMat instanceof THREE.MeshPhysicalMaterial ? uniqueMat.clearcoat : 0;
        obj.userData.origClearcoatRoughness =
          uniqueMat instanceof THREE.MeshPhysicalMaterial ? uniqueMat.clearcoatRoughness : 0.2;
        obj.userData.origBumpScale = uniqueMat.bumpScale;
        obj.userData.origNormalScale = uniqueMat.normalScale?.x ?? 0.6;
        obj.userData.origAoIntensity = uniqueMat.aoMapIntensity ?? 0.62;
        obj.userData.origEnvMapIntensity = uniqueMat.envMapIntensity ?? 0.6;
        obj.userData.origEmissiveColor = `#${uniqueMat.emissive.getHexString()}`;
        obj.userData.origEmissiveIntensity = uniqueMat.emissiveIntensity;
        obj.userData.origTransparent = uniqueMat.transparent;
        obj.userData.origOpacity = uniqueMat.opacity;
        obj.userData.origTransmission =
          uniqueMat instanceof THREE.MeshPhysicalMaterial ? uniqueMat.transmission : 0;
        obj.userData.origDepthWrite = uniqueMat.depthWrite;
        obj.userData.origMap = uniqueMat.map;
        obj.userData.origNormalMap = uniqueMat.normalMap;
        obj.userData.origRoughnessMap = uniqueMat.roughnessMap;
        obj.userData.origBumpMap = uniqueMat.bumpMap;
        obj.userData.origAoMap = uniqueMat.aoMap;
        obj.userData.isEmissiveSign =
          Boolean(uniqueMat.emissiveMap) || uniqueMat.emissiveIntensity > 0.7;
      }
    }
  });
}

function applyEnvironmentOverrides(
  envGroup: THREE.Group,
  edits: SceneEdits,
  activeDragObject: THREE.Object3D | null,
  onTextureReady: () => void,
) {
  const overrides = edits.objects ?? {};
  envGroup.traverse((obj) => {
    const id = obj.userData?.editableId as string | undefined;
    if (!id) return;
    const ov = overrides[id];

    // Never overwrite live gizmo transform while the user is actively dragging this object
    if (obj !== activeDragObject) {
      const bp = (obj.userData.basePos as [number, number, number]) ?? [0, 0, 0];
      const br = (obj.userData.baseRot as [number, number, number]) ?? [0, 0, 0];
      const bs = (obj.userData.baseScale as [number, number, number]) ?? [1, 1, 1];
      if (ov?.transform) {
        obj.position.set(ov.transform.pos[0], ov.transform.pos[1], ov.transform.pos[2]);
        obj.rotation.set(ov.transform.rot[0], ov.transform.rot[1], ov.transform.rot[2]);
        obj.scale.set(ov.transform.scale[0], ov.transform.scale[1], ov.transform.scale[2]);
      } else {
        obj.position.set(bp[0], bp[1], bp[2]);
        obj.rotation.set(br[0], br[1], br[2]);
        obj.scale.set(bs[0], bs[1], bs[2]);
      }
    }

    obj.visible = ov?.visible !== undefined ? ov.visible : true;

    const matPreset = ov?.materialClass ? RC_MAT[ov.materialClass] : null;
    const procKind = ov?.materialClass ? MAT_CLASS_TO_MAP_KIND[ov.materialClass] : undefined;
    const procMaps = procKind ? rcMaps(procKind, 1, 4) : null;

    obj.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;
      if (child.userData?.isPlanarReflector || child.userData?.isInkOutline) return;
      if (child !== obj && typeof child.userData?.editableId === 'string') return;
      const m = child.material;
      if (
        Array.isArray(m) ||
        !(m instanceof THREE.MeshStandardMaterial || m instanceof THREE.MeshPhysicalMaterial)
      ) {
        return;
      }
      if (child.userData.isEmissiveSign && !ov?.color && !ov?.emissiveColor && ov?.emissiveIntensity === undefined) {
        return;
      }

      // Base color + optional tint multiplier
      const baseHex = ov?.color ?? (child.userData.origColor as string) ?? '#ffffff';
      m.color.set(baseHex);
      if (ov?.tint) {
        m.color.multiply(new THREE.Color(ov.tint));
      }

      // Material class maps or restored original maps + custom uploaded texture overrides
      let nextMap: THREE.Texture | null = (child.userData.origMap as THREE.Texture | null) ?? null;
      let nextNormal: THREE.Texture | null = (child.userData.origNormalMap as THREE.Texture | null) ?? null;
      let nextRough: THREE.Texture | null = (child.userData.origRoughnessMap as THREE.Texture | null) ?? null;
      let nextBump: THREE.Texture | null = (child.userData.origBumpMap as THREE.Texture | null) ?? null;
      let nextAo: THREE.Texture | null = (child.userData.origAoMap as THREE.Texture | null) ?? null;

      if (procMaps) {
        if (!child.userData.isEmissiveSign && !(nextMap instanceof THREE.CanvasTexture && !nextMap.userData?.cachedRcMap)) {
          nextMap = procMaps.map;
        }
        nextNormal = procMaps.normalMap;
        nextRough = procMaps.roughnessMap;
        nextBump = procMaps.bumpMap;
        nextAo = procMaps.aoMap;
      }

      if (ov?.customMaps?.map) {
        nextMap = loadCustomTextureFromDataUrl(ov.customMaps.map, true, onTextureReady);
      }
      if (ov?.customMaps?.normalMap) {
        nextNormal = loadCustomTextureFromDataUrl(ov.customMaps.normalMap, false, onTextureReady);
      }
      if (ov?.customMaps?.roughnessMap) {
        nextRough = loadCustomTextureFromDataUrl(ov.customMaps.roughnessMap, false, onTextureReady);
      }
      if (ov?.customMaps?.bumpMap) {
        nextBump = loadCustomTextureFromDataUrl(ov.customMaps.bumpMap, false, onTextureReady);
      }

      m.map = nextMap;
      m.normalMap = nextNormal;
      m.roughnessMap = nextRough;
      m.bumpMap = nextBump;
      m.aoMap = nextAo;

      // UV Tiling Repeat X / Y
      const rx = ov?.uvRepeat?.[0] ?? 1;
      const ry = ov?.uvRepeat?.[1] ?? 1;
      for (const tex of [m.map, m.normalMap, m.roughnessMap, m.bumpMap, m.aoMap]) {
        if (tex && !tex.userData?.cachedRcMap) {
          tex.wrapS = THREE.RepeatWrapping;
          tex.wrapT = THREE.RepeatWrapping;
          tex.repeat.set(rx, ry);
        } else if (tex && (rx !== 1 || ry !== 1)) {
          // Clone repeat safely only when non-default tiling is set on a cached texture
          tex.repeat.set(rx, ry);
        }
      }

      // Scalar PBR sliders (override materialClass preset, falling back to original)
      const baseRough = matPreset?.roughness ?? (child.userData.origRoughness as number) ?? 0.7;
      const baseMetal = matPreset?.metalness ?? (child.userData.origMetalness as number) ?? 0;
      const baseCoat = matPreset?.clearcoat ?? (child.userData.origClearcoat as number) ?? 0;
      const baseCoatRough =
        matPreset?.clearcoatRoughness ?? (child.userData.origClearcoatRoughness as number) ?? 0.25;
      const baseEnv = matPreset?.envMapIntensity ?? (child.userData.origEnvMapIntensity as number) ?? 0.6;

      m.roughness = ov?.roughness !== undefined ? ov.roughness : baseRough;
      m.metalness = ov?.metalness !== undefined ? ov.metalness : baseMetal;
      m.bumpScale =
        ov?.bumpScale !== undefined
          ? ov.bumpScale * 0.025
          : ((child.userData.origBumpScale as number) ?? 0.006);
      const ns =
        ov?.normalScale !== undefined
          ? ov.normalScale
          : ((child.userData.origNormalScale as number) ?? 0.6);
      if (m.normalScale) m.normalScale.set(ns, ns);
      m.aoMapIntensity =
        ov?.aoIntensity !== undefined
          ? ov.aoIntensity
          : ((child.userData.origAoIntensity as number) ?? 0.62);
      m.envMapIntensity = ov?.envMapIntensity !== undefined ? ov.envMapIntensity : baseEnv;

      if (m instanceof THREE.MeshPhysicalMaterial) {
        m.clearcoat = ov?.clearcoat !== undefined ? ov.clearcoat : baseCoat;
        m.clearcoatRoughness =
          ov?.clearcoatRoughness !== undefined ? ov.clearcoatRoughness : baseCoatRough;
        m.transmission =
          ov?.transmission !== undefined
            ? ov.transmission
            : ((child.userData.origTransmission as number) ?? 0);
      }

      // Emissive color & intensity
      if (ov?.emissiveColor) {
        m.emissive.set(ov.emissiveColor);
      } else if (ov?.materialClass === 'emissive' && matPreset?.emissive) {
        m.emissive.set(matPreset.emissive as THREE.Color);
      } else if (typeof child.userData.origEmissiveColor === 'string') {
        m.emissive.set(child.userData.origEmissiveColor);
      }

      if (ov?.emissiveIntensity !== undefined) {
        m.emissiveIntensity = ov.emissiveIntensity;
      } else if (ov?.materialClass === 'emissive') {
        m.emissiveIntensity = matPreset?.emissiveIntensity ?? 0.9;
      } else if (typeof child.userData.origEmissiveIntensity === 'number') {
        m.emissiveIntensity = child.userData.origEmissiveIntensity;
      }

      // Opacity / Glass transparency
      const desiredOpacity =
        ov?.opacity !== undefined
          ? ov.opacity
          : ov?.materialClass === 'glass'
            ? 0.28
            : ((child.userData.origOpacity as number) ?? 1);
      if (desiredOpacity < 0.99 || ov?.materialClass === 'glass') {
        m.transparent = true;
        m.opacity = desiredOpacity;
        m.depthWrite = desiredOpacity > 0.85;
      } else {
        m.transparent = Boolean(child.userData.origTransparent);
        m.opacity = desiredOpacity;
        m.depthWrite =
          typeof child.userData.origDepthWrite === 'boolean'
            ? child.userData.origDepthWrite
            : true;
      }

      m.needsUpdate = true;
    });
  });
}

export const StageViewport: React.FC<StageViewportProps> = ({
  timeline,
  stageCode,
  takes,
  look,
  kits,
  lightTier,
  frame,
  onChangeFrame,
  playing,
  onTogglePlaying,
  voiceAudioUrl,
  viewMode,
  onChangeViewMode,
  gizmoMode,
  snapEnabled,
  gridMoveSnap,
  gridRotSnapDeg,
  showLightingMeter,
  onToggleLightingMeter,
  showCaptions,
  onToggleCaptions,
  selectedObjectId,
  onSelectObject,
  sceneEdits,
  onTransformObject,
  onUpdateShotOverride,
  onObjectsChange,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [followShotCam, setFollowShotCam] = useState(true);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [lightingMeter, setLightingMeter] = useState<LightingMeterReading | null>(null);
  const [showShotCamMenu, setShowShotCamMenu] = useState(false);

  const rt = frame / Math.max(1, timeline.fps);
  const shot = useMemo(() => getShotAtFrame(timeline, frame), [timeline, frame]);
  const shotBounds = useMemo(() => {
    const startFrame = timeline.shotStart[shot.name] ?? 0;
    const idx = timeline.shotOrder.indexOf(shot.name);
    const nextName = idx >= 0 ? timeline.shotOrder[idx + 1] : undefined;
    const endFrame =
      nextName !== undefined && timeline.shotStart[nextName] !== undefined
        ? Math.max(startFrame, timeline.shotStart[nextName] - 1)
        : Math.max(startFrame, timeline.totalFrames - 1);
    return { startFrame, endFrame };
  }, [timeline, shot.name]);

  const caption = useMemo(
    () => getCaptionAtFrame(timeline, frame, playing ? 0 : 0.25),
    [timeline, frame, playing],
  );

  // Active word index inside the caption line for Rick's Clips bold word-pop animation
  const activeWordText = useMemo(() => {
    const found = timeline.words.find((w) => rt >= w[1] && rt <= w[2] + 0.08);
    if (found) return found[0];
    if (!playing) {
      const upcoming = timeline.words.find(
        (w) => w[1] >= rt && w[1] <= rt + 0.25,
      );
      if (upcoming) return upcoming[0];
    }
    return '';
  }, [timeline.words, rt, playing]);

  const tod = useMemo(() => getTodAtSeconds(look, rt), [look, rt]);
  const isTokyo = useMemo(
    () => kits.includes('tokyo_alley') || kits.includes('pachinko_hall'),
    [kits],
  );

  // Active lighting config: user's saved sceneEdits.lighting or calibrated Rick's Clips shot-aware default
  const effectiveLighting = useMemo<SceneLightingConfig>(() => {
    if (sceneEdits.lighting) return sceneEdits.lighting;
    const isInteriorShot =
      shot.name.includes('parlor') ||
      shot.name.includes('prize') ||
      shot.name.includes('counter');
    const lc = getLightingColors(tod, lightTier, kits, shot.name);
    const presetId = defaultPresetForTod(tod, isTokyo, isInteriorShot);
    const practicals = (lc.practicals ?? []).map((p, idx) => ({
      id: `practical_${idx}`,
      name: isInteriorShot
        ? `Interior Overhead Light ${idx + 1}`
        : idx === 0
          ? 'Exchange Window Glow'
          : idx === 1
            ? 'Alley Purple Neon Spill'
            : idx === 2
              ? 'PACHINKO Magenta Sign'
              : idx === 3
                ? 'Prize Hall Entrance'
                : 'Izakaya Lantern',
      enabled: true,
      pos: [...p.position] as [number, number, number],
      color: p.color,
      intensity: Math.min(5.8, p.intensity),
      distance: p.distance,
    }));
    return createLightingConfig(presetId, practicals);
  }, [sceneEdits.lighting, tod, lightTier, kits, shot.name, isTokyo]);

  const activeShotOverride = sceneEdits.shotOverrides?.[shot.name];

  const rawStaged = useMemo(
    () => parseStageSource(stageCode, shot.name, shot.localFrame),
    [stageCode, shot.name, shot.localFrame],
  );

  const staged = useMemo(() => {
    const people = rawStaged.people.map((p) =>
      applyCharacterOverride(p, sceneEdits.objects[`char:${p.who}`]),
    );
    return { ...rawStaged, people };
  }, [rawStaged, sceneEdits]);

  const getPeopleAtFrame = useMemo(() => {
    const cache = new Map<number, typeof staged.people>();
    return (f: number) => {
      const clamped = Math.max(
        shotBounds.startFrame,
        Math.min(shotBounds.endFrame, Math.round(f)),
      );
      const cached = cache.get(clamped);
      if (cached) return cached;
      const localF = Math.max(0, clamped - shotBounds.startFrame);
      const parsed = parseStageSource(stageCode, shot.name, localF);
      const merged = parsed.people.map((p) =>
        applyCharacterOverride(p, sceneEdits.objects[`char:${p.who}`]),
      );
      cache.set(clamped, merged);
      return merged;
    };
  }, [stageCode, shot.name, shotBounds.startFrame, shotBounds.endFrame, sceneEdits]);

  const solvedCam = useMemo(
    () =>
      solveSmoothedStageCamera({
        takes,
        frame,
        fps: timeline.fps,
        shotName: shot.name,
        shotStartFrame: shotBounds.startFrame,
        shotEndFrame: shotBounds.endFrame,
        getPeopleAtFrame,
        radiusFrames: 5,
        shotOverride: activeShotOverride,
      }),
    [
      takes,
      frame,
      timeline.fps,
      shot.name,
      shotBounds.startFrame,
      shotBounds.endFrame,
      getPeopleAtFrame,
      activeShotOverride,
    ],
  );

  // Per-character +/-4-frame smoothed velocity + cumulative arc-length walkDist
  const charKinematics = useMemo(() => {
    const map = new Map<string, { vel: THREE.Vector3 | null; walkDist: number }>();
    for (const person of staged.people) {
      const charOv = sceneEdits.objects[`char:${person.who}`];
      if (charOv?.transform?.pos) {
        map.set(person.who, { vel: null, walkDist: 0 });
        continue;
      }

      let vx = 0;
      let vy = 0;
      let vz = 0;
      let wSum = 0;
      const velRad = 4;
      for (let d = -velRad; d <= velRad; d++) {
        const f1 = Math.max(shotBounds.startFrame + 1, Math.min(shotBounds.endFrame, frame + d));
        const f0 = f1 - 1;
        if (f0 < shotBounds.startFrame) continue;
        const p1 = getPeopleAtFrame(f1).find((pp) => pp.who === person.who);
        const p0 = getPeopleAtFrame(f0).find((pp) => pp.who === person.who);
        if (!p1 || !p0) continue;
        const w = velRad + 1 - Math.abs(d);
        vx += (p1.p[0] - p0.p[0]) * w;
        vy += (p1.p[1] - p0.p[1]) * w;
        vz += (p1.p[2] - p0.p[2]) * w;
        wSum += w;
      }
      const vel = wSum > 0 ? new THREE.Vector3(vx / wSum, vy / wSum, vz / wSum) : null;

      let walkDist = 0;
      const startF = shotBounds.startFrame;
      const clampedF = Math.max(startF, Math.min(shotBounds.endFrame, frame));
      if (clampedF > startF) {
        let prevPos = getPeopleAtFrame(startF).find((pp) => pp.who === person.who)?.p;
        for (let f = startF + 1; f <= clampedF; f++) {
          const curPos = getPeopleAtFrame(f).find((pp) => pp.who === person.who)?.p;
          if (prevPos && curPos) {
            walkDist += Math.hypot(curPos[0] - prevPos[0], curPos[2] - prevPos[2]);
          }
          prevPos = curPos;
        }
      }

      map.set(person.who, { vel, walkDist });
    }
    return map;
  }, [staged.people, sceneEdits, shotBounds.startFrame, shotBounds.endFrame, frame, getPeopleAtFrame]);

  // Smooth 8-frame action cross-fade tracker
  const [blendTick, setBlendTick] = useState(0);
  const actionBlendRef = useRef<
    Map<
      string,
      {
        prevAct: string;
        prevExpr?: string;
        activeAct: string;
        activeExpr?: string;
        startMs: number;
      }
    >
  >(new Map());

  const prevShotForBlendRef = useRef<string>(shot.name);

  useEffect(() => {
    if (prevShotForBlendRef.current !== shot.name) {
      actionBlendRef.current.clear();
      prevShotForBlendRef.current = shot.name;
    }
    const now = performance.now();
    let anyActive = false;
    const DURATION_MS = (8 / Math.max(1, timeline.fps)) * 1000;

    for (const p of staged.people) {
      const existing = actionBlendRef.current.get(p.who);
      if (!existing) {
        actionBlendRef.current.set(p.who, {
          prevAct: p.act,
          prevExpr: p.expr,
          activeAct: p.act,
          activeExpr: p.expr,
          startMs: now - DURATION_MS * 2,
        });
      } else if (existing.activeAct !== p.act) {
        actionBlendRef.current.set(p.who, {
          prevAct: existing.activeAct,
          prevExpr: existing.activeExpr,
          activeAct: p.act,
          activeExpr: p.expr,
          startMs: now,
        });
        anyActive = true;
      } else if (now - existing.startMs < DURATION_MS) {
        anyActive = true;
      }
    }

    if (!anyActive) return;
    let raf = 0;
    const step = () => {
      const t = performance.now();
      let stillBlending = false;
      for (const entry of actionBlendRef.current.values()) {
        if (t - entry.startMs < DURATION_MS) {
          stillBlending = true;
          break;
        }
      }
      setBlendTick((v) => v + 1);
      if (stillBlending) {
        raf = window.requestAnimationFrame(step);
      }
    };
    raf = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(raf);
  }, [staged.people, timeline.fps]);

  const isFreeOrbit = viewMode === 'overview' || !followShotCam;

  const stateRef = useRef({
    frame,
    fps: timeline.fps,
    staged,
    charKinematics,
    solvedCam,
    kits,
    tod,
    lightTier,
    effectiveLighting,
    viewMode,
    isFreeOrbit,
    shotName: shot.name,
    localFrame: shot.localFrame,
    gizmoMode,
    snapEnabled,
    gridMoveSnap,
    gridRotSnapDeg,
    showLightingMeter,
    selectedObjectId,
    sceneEdits,
    onSelectObject,
    onTransformObject,
    onObjectsChange,
  });
  stateRef.current = {
    frame,
    fps: timeline.fps,
    staged,
    charKinematics,
    solvedCam,
    kits,
    tod,
    lightTier,
    effectiveLighting,
    viewMode,
    isFreeOrbit,
    shotName: shot.name,
    localFrame: shot.localFrame,
    gizmoMode,
    snapEnabled,
    gridMoveSnap,
    gridRotSnapDeg,
    showLightingMeter,
    selectedObjectId,
    sceneEdits,
    onSelectObject,
    onTransformObject,
    onObjectsChange,
  };

  const requestRenderRef = useRef<() => void>(() => {});
  const syncSceneRef = useRef<() => void>(() => {});
  const frameOverviewCamRef = useRef<() => void>(() => {});

  // Mount Three.js WebGLRenderer once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: true,
      });
    } catch {
      setWebglError('WebGL is unavailable in this browser environment.');
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFShadowMap;

    const scene = new THREE.Scene();
    let currentSkyMode: SkyEnvMode | null = null;
    let currentEnvTex: THREE.Texture | null = null;

    const camera = new THREE.PerspectiveCamera(42, 9 / 16, 0.08, 220);
    camera.layers.enable(NOINK);

    const orbitControls = new OrbitControls(camera, renderer.domElement);
    orbitControls.enableDamping = !isSoftwareGl;
    orbitControls.dampingFactor = 0.08;
    orbitControls.maxPolarAngle = Math.PI * 0.495;
    orbitControls.minDistance = 1.2;
    orbitControls.maxDistance = 48;
    orbitControls.enabled = false;

    const transformControls = new TransformControls(camera, renderer.domElement);
    transformControls.setSize(0.85);
    const gizmoHelper = transformControls.getHelper();
    scene.add(gizmoHelper);

    const selectionBox = new THREE.BoxHelper(new THREE.Object3D(), 0xf59e0b);
    selectionBox.visible = false;
    scene.add(selectionBox);

    // Calibrated Lighting Rig: Hemisphere + Ambient Fill + 2048x2048 Directional Sun + Soft Rim
    const hemiLight = new THREE.HemisphereLight('#c2d8f0', '#4a3a58', 0.96);
    const ambientLight = new THREE.AmbientLight('#8a8ea8', 0.28);
    const keyLight = new THREE.DirectionalLight('#d6d6d9', 1.32);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.left = -16;
    keyLight.shadow.camera.right = 16;
    keyLight.shadow.camera.top = 16;
    keyLight.shadow.camera.bottom = -16;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 64;
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.normalBias = 0.02;
    keyLight.shadow.radius = 6;
    scene.add(keyLight.target);

    const rimLight = new THREE.DirectionalLight('#9ab2e0', 0.38);
    rimLight.position.set(-10, 8, -12);
    scene.add(hemiLight, ambientLight, keyLight, rimLight);

    // Practical PointLight pool (up to 6 individually controllable lights)
    const practicalPool: THREE.PointLight[] = [];
    for (let i = 0; i < 6; i++) {
      const pl = new THREE.PointLight('#ffba52', 0, 10, 1.8);
      scene.add(pl);
      practicalPool.push(pl);
    }

    // Hardware-GPU post-processing: calibrated subtle bloom (threshold >= 0.96) + RC_GRADE_SHADER
    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    let gradePass: ShaderPass | null = null;
    if (!isSoftwareGl) {
      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      bloomPass = new UnrealBloomPass(
        new THREE.Vector2(540, 960),
        0.38,
        0.48,
        0.97,
      );
      composer.addPass(bloomPass);
      gradePass = new ShaderPass(RC_GRADE_SHADER);
      composer.addPass(gradePass);
      composer.addPass(new OutputPass());
    }

    // Procedural Rick's Clips Twilight / Sky Gradient Dome (exact #0c2050 zenith -> #1b3c79 horizon at night)
    const skyDomeMat = new THREE.ShaderMaterial({
      uniforms: {
        uTopColor: { value: new THREE.Color('#0c2050') },
        uHorizonColor: { value: new THREE.Color('#1b3c79') },
        uBottomColor: { value: new THREE.Color('#101a37') },
      },
      vertexShader: /* glsl */ `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uTopColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uBottomColor;
        varying vec3 vWorldPos;
        void main() {
          vec3 dir = normalize(vWorldPos);
          float h = dir.y;
          vec3 col = h >= 0.0
            ? mix(uHorizonColor, uTopColor, pow(clamp(h * 1.45, 0.0, 1.0), 0.72))
            : mix(uHorizonColor, uBottomColor, clamp(-h * 3.0, 0.0, 1.0));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    const skyDome = new THREE.Mesh(new THREE.SphereGeometry(96, 24, 16), skyDomeMat);
    skyDome.userData.noOutline = true;
    skyDome.raycast = () => {};
    scene.add(skyDome);

    const envGroup = new THREE.Group();
    const dynamicGroup = new THREE.Group();
    scene.add(envGroup, dynamicGroup);

    const builders = createStageBuilders();
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const raycaster = new THREE.Raycaster();
    raycaster.layers.enable(NOINK);

    // Offscreen 64x64 sampler canvas for Rick's Clips Lighting Meter HUD (zero 60Hz stalls)
    const meterCanvas = document.createElement('canvas');
    meterCanvas.width = 64;
    meterCanvas.height = 64;
    const meterCtx = meterCanvas.getContext('2d', { willReadFrequently: true });
    let lastMeterSampleMs = 0;

    let lastEnvSig = '';
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let disposed = false;
    let isDraggingGizmo = false;
    let justDraggedUntilMs = 0;
    let pointerDownPos = { x: 0, y: 0 };

    const editableMap = new Map<string, THREE.Object3D>();

    const sampleLightingMeter = () => {
      if (!stateRef.current.showLightingMeter || !meterCtx || disposed) return;
      const now = performance.now();
      if (now - lastMeterSampleMs < 380) return;
      lastMeterSampleMs = now;
      try {
        meterCtx.drawImage(renderer.domElement, 0, 0, 64, 64);
        const img = meterCtx.getImageData(0, 0, 64, 64);
        setLightingMeter(evaluateLightingMeter(img.data, 64, 64));
      } catch {
        // ignore readback errors on lost context
      }
    };

    const rebuildEditableIndex = () => {
      editableMap.clear();
      const list: EditableObjectInfo[] = [];
      const seen = new Set<string>();
      const s = stateRef.current;

      const scan = (root: THREE.Object3D) => {
        root.traverse((obj) => {
          const id = obj.userData?.editableId as string | undefined;
          if (!id || seen.has(id)) return;
          seen.add(id);
          editableMap.set(id, obj);
          const ov = s.sceneEdits.objects[id];
          const kind =
            (obj.userData.editableKind as EditableObjectInfo['kind']) ?? 'prop';
          const who = id.startsWith('char:') ? id.slice(5) : undefined;
          const person = who
            ? s.staged.people.find((p) => p.who === who)
            : undefined;

          // Read representative PBR defaults from first child mesh for clean UI slider initialization
          let firstColor = ov?.color;
          let firstRough = ov?.roughness;
          let firstMetal = ov?.metalness;
          let firstCoat = ov?.clearcoat;
          obj.traverse((ch) => {
            if (firstColor && firstRough !== undefined) return;
            if (ch instanceof THREE.Mesh && ch.userData.baseMatCaptured) {
              if (!firstColor && typeof ch.userData.origColor === 'string') {
                firstColor = ch.userData.origColor;
              }
              if (firstRough === undefined && typeof ch.userData.origRoughness === 'number') {
                firstRough = ch.userData.origRoughness;
              }
              if (firstMetal === undefined && typeof ch.userData.origMetalness === 'number') {
                firstMetal = ch.userData.origMetalness;
              }
              if (firstCoat === undefined && typeof ch.userData.origClearcoat === 'number') {
                firstCoat = ch.userData.origClearcoat;
              }
            }
          });

          list.push({
            id,
            name: String(obj.userData.editableName || id),
            kind,
            materialClass:
              ov?.materialClass ??
              (obj.userData.materialClass as RcMaterialClass | undefined),
            pos: [round3(obj.position.x), round3(obj.position.y), round3(obj.position.z)],
            rot: [round3(obj.rotation.x), round3(obj.rotation.y), round3(obj.rotation.z)],
            scale: [round3(obj.scale.x), round3(obj.scale.y), round3(obj.scale.z)],
            who,
            act: person?.act,
            expr: person?.expr,
            look: person?.look,
            flush: person?.flush,
            sweat: person?.sweat,
            steam: person?.steam,
            color: firstColor,
            tint: ov?.tint,
            roughness: firstRough,
            metalness: firstMetal,
            clearcoat: firstCoat,
            clearcoatRoughness: ov?.clearcoatRoughness,
            bumpScale: ov?.bumpScale,
            normalScale: ov?.normalScale,
            aoIntensity: ov?.aoIntensity,
            envMapIntensity: ov?.envMapIntensity,
            emissiveColor: ov?.emissiveColor,
            emissiveIntensity: ov?.emissiveIntensity,
            opacity: ov?.opacity,
            transmission: ov?.transmission,
            uvRepeat: ov?.uvRepeat,
            visible: obj.visible,
          });
        });
      };

      scan(dynamicGroup);
      scan(envGroup);
      s.onObjectsChange(list);
    };

    const syncSelectionGizmo = () => {
      const s = stateRef.current;
      const target = s.selectedObjectId
        ? editableMap.get(s.selectedObjectId) ?? null
        : null;
      if (target && target.parent) {
        transformControls.setMode(s.gizmoMode);
        transformControls.setTranslationSnap(s.snapEnabled ? s.gridMoveSnap : null);
        transformControls.setRotationSnap(
          s.snapEnabled ? THREE.MathUtils.degToRad(s.gridRotSnapDeg) : null,
        );
        transformControls.setScaleSnap(s.snapEnabled ? 0.05 : null);
        if (transformControls.object !== target) {
          transformControls.attach(target);
        }
        selectionBox.setFromObject(target);
        selectionBox.visible = true;
      } else {
        if (transformControls.object) {
          transformControls.detach();
        }
        selectionBox.visible = false;
      }
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError('WebGL context lost. Reloading renderer...');
    };
    const onContextRestored = () => {
      setWebglError(null);
      requestRender();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const resize = () => {
      if (!container || disposed) return;
      const w = Math.max(180, container.clientWidth);
      const h = Math.max(260, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      if (composer) {
        composer.setSize(w, h);
        bloomPass?.resolution.set(w, h);
      }
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      requestRender();
    };

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const status = sync
          ? gl.getSyncParameter(sync, gl.SYNC_STATUS)
          : gl.SIGNALED;
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 40);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = window.requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        if (stateRef.current.isFreeOrbit && !isDraggingGizmo) {
          orbitControls.update();
        }
        if (selectionBox.visible && transformControls.object) {
          selectionBox.update();
        }
        if (composer && stateRef.current.lightTier === 'full') {
          composer.render();
        } else {
          renderer.render(scene, camera);
        }
        sampleLightingMeter();
        const done = () => {
          renderBusy = false;
          if (renderDirty && !disposed) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    const frameOverviewCamera = () => {
      const s = stateRef.current;
      const t = s.solvedCam.target.clone();
      camera.fov = 44;
      camera.position.set(t.x + 6.2, Math.max(3.8, t.y + 3.4), t.z + 7.8);
      orbitControls.target.set(t.x, Math.max(0.9, t.y * 0.85), t.z);
      camera.lookAt(orbitControls.target);
      camera.updateProjectionMatrix();
      orbitControls.update();
      requestRender();
    };

    const syncScene = () => {
      if (disposed) return;
      const s = stateRef.current;
      const L = s.effectiveLighting;

      // 1. Rick's Clips Calibrated Lighting Rig, Sky Environment, Sun, Practicals & Post Grade
      const isInterior =
        s.shotName.includes('parlor') ||
        s.shotName.includes('prize') ||
        s.shotName.includes('counter') ||
        s.shotName.includes('mall') ||
        s.shotName.includes('court') ||
        s.kits.includes('mall_atm');
      const desiredSky: SkyEnvMode =
        L.presetId === 'night_dark' || L.presetId === 'evening_dusk'
          ? 'night'
          : L.presetId === 'golden_sunset'
            ? 'golden'
            : isInterior
              ? 'interior'
              : 'day';

      if (desiredSky !== currentSkyMode) {
        currentSkyMode = desiredSky;
        const nextEnv = createSkyEnv(renderer, desiredSky);
        scene.environment = nextEnv;
        currentEnvTex?.dispose();
        currentEnvTex = nextEnv;
      }
      if ('environmentIntensity' in scene) {
        (scene as THREE.Scene & { environmentIntensity: number }).environmentIntensity =
          L.envIntensity;
      }

      scene.background = new THREE.Color(L.fogColor);
      scene.fog = new THREE.Fog(L.fogColor, L.fogNear, Math.max(L.fogNear + 4, L.fogFar));

      // Update sky gradient dome palette & hide indoors so rooms stay clean warm cream
      skyDome.visible = !isInterior;
      if (desiredSky === 'night') {
        skyDomeMat.uniforms.uTopColor.value.set('#0c2050');
        skyDomeMat.uniforms.uHorizonColor.value.set('#1b3c79');
        skyDomeMat.uniforms.uBottomColor.value.set('#101a37');
      } else if (desiredSky === 'golden') {
        skyDomeMat.uniforms.uTopColor.value.set('#4464a4');
        skyDomeMat.uniforms.uHorizonColor.value.set('#e8ab7c');
        skyDomeMat.uniforms.uBottomColor.value.set('#543942');
      } else {
        skyDomeMat.uniforms.uTopColor.value.set('#4c8ad4');
        skyDomeMat.uniforms.uHorizonColor.value.set('#c8e4ff');
        skyDomeMat.uniforms.uBottomColor.value.set('#7a8ea4');
      }

      hemiLight.color.set(L.skyColor);
      hemiLight.groundColor.set(L.groundColor);
      hemiLight.intensity = L.hemiIntensity;
      ambientLight.color.set(L.groundColor);
      ambientLight.intensity = L.ambientIntensity;

      keyLight.color.set(L.sunColor);
      keyLight.intensity = L.sunIntensity;
      keyLight.shadow.radius = L.shadowRadius;
      keyLight.shadow.bias = L.shadowBias;
      if ('intensity' in keyLight.shadow) {
        (keyLight.shadow as THREE.DirectionalLightShadow & { intensity: number }).intensity =
          L.shadowStrength;
      }

      const [sunDx, sunDy, sunDz] = sunSphericalToCartesian(
        L.sunAzimuth,
        L.sunElevation,
        18,
      );
      const focus = s.solvedCam.target;
      const texelSize = 32 / 2048;
      const sx = Math.round(focus.x / texelSize) * texelSize;
      const sz = Math.round(focus.z / texelSize) * texelSize;
      keyLight.target.position.set(sx, 0, sz);
      keyLight.position.set(sx + sunDx, sunDy, sz + sunDz);
      keyLight.target.updateMatrixWorld();

      rimLight.color.set(L.skyColor);
      rimLight.intensity = Math.max(0.22, L.hemiIntensity * 0.40);
      renderer.toneMappingExposure =
        isInterior && s.kits.includes('mall_atm')
          ? s.shotName === 'garage_reprogram'
            ? 0.94
            : 1.01
          : 1.04;

      // Practical PointLights from Lighting Config
      const practicals = L.practicals ?? [];
      for (let i = 0; i < practicalPool.length; i++) {
        const pl = practicalPool[i];
        const spec = practicals[i];
        if (spec && spec.enabled) {
          pl.color.set(spec.color);
          pl.intensity =
            s.lightTier === 'full' ? spec.intensity : spec.intensity * 0.65;
          pl.distance = spec.distance;
          pl.position.set(spec.pos[0], spec.pos[1], spec.pos[2]);
        } else {
          pl.intensity = 0;
        }
      }

      // Live Bloom & Rick's Clips Color Grade uniforms (zero blown-out bloom, zero crushed black)
      if (bloomPass) {
        bloomPass.threshold = L.bloomThreshold;
        bloomPass.strength = L.bloomStrength;
        bloomPass.radius = L.bloomRadius;
      }
      if (gradePass) {
        gradePass.uniforms.uShadowTint.value.set(...L.shadowTintRgb);
        gradePass.uniforms.uWarmHi.value.set(...L.highlightTintRgb);
        gradePass.uniforms.uVignette.value = L.vignette;
        gradePass.uniforms.uContrast.value = L.contrast;
        gradePass.uniforms.uSaturation.value = L.saturation;
        gradePass.uniforms.uLift.value = L.blackLift;
      }

      // Update soft-fading Face + Body light shader from live scene lighting config
      setFaceLightFromConfig(L);
      setCharTint(
        new THREE.Color(L.sunColor).lerp(new THREE.Color('#ffffff'), 0.48),
      );

      // 2. Rebuild environment only when kits or tod changes
      const envSig = `${s.kits.join(',')}:${s.tod}`;
      if (envSig !== lastEnvSig) {
        lastEnvSig = envSig;
        if (transformControls.object) transformControls.detach();
        while (envGroup.children.length > 0) {
          const ch = envGroup.children[0];
          envGroup.remove(ch);
          disposeObject3D(ch);
        }
        const builtEnv = builders.buildEnvironmentGroup(s.kits, maxAniso, s.tod);
        captureBaseState(builtEnv);
        envGroup.add(builtEnv);
      }

      applyEnvironmentOverrides(
        envGroup,
        s.sceneEdits,
        isDraggingGizmo ? transformControls.object ?? null : null,
        requestRender,
      );

      // (Scene 1 ATM & power cord update runs right after characters are built below so the plug locks to hose_tech2's live hand position)

      // Toggle outdoor wet-pavement Reflector off during indoor shots so interior rooms pay zero reflection pass cost
      envGroup.traverse((obj) => {
        if (obj.userData?.outdoorOnlyReflector) {
          obj.visible = !isInterior;
        }
      });

      // 3. Camera placement
      orbitControls.enabled = s.isFreeOrbit && !isDraggingGizmo;
      if (!s.isFreeOrbit) {
        camera.fov = s.solvedCam.fov;
        camera.position.copy(s.solvedCam.position);
        camera.lookAt(s.solvedCam.target);
        orbitControls.target.copy(s.solvedCam.target);
        camera.updateProjectionMatrix();
      }
      const activeCamPos = s.isFreeOrbit
        ? camera.position
        : s.solvedCam.position;

      // 4. Rebuild characters & vehicles for current frame
      if (
        transformControls.object &&
        transformControls.object.parent === dynamicGroup
      ) {
        transformControls.detach();
      }
      while (dynamicGroup.children.length > 0) {
        const ch = dynamicGroup.children[0];
        dynamicGroup.remove(ch);
        disposeObject3D(ch);
      }

      for (const car of s.staged.cars) {
        const carG = builders.buildVintageCar(car, s.kits.includes('tokyo_alley'));
        captureBaseState(carG);
        const ov = s.sceneEdits.objects['prop:vehicle'];
        if (ov?.transform) {
          carG.position.set(...ov.transform.pos);
          carG.rotation.set(...ov.transform.rot);
          carG.scale.set(...ov.transform.scale);
        }
        if (ov?.visible !== undefined) carG.visible = ov.visible;
        dynamicGroup.add(carG);
      }

      const blendDurMs = (8 / Math.max(1, s.fps)) * 1000;
      const nowMs = performance.now();
      for (const person of s.staged.people) {
        const charOv = s.sceneEdits.objects[`char:${person.who}`];
        const kin = s.charKinematics.get(person.who);
        const blendEntry = actionBlendRef.current.get(person.who);
        let blendOpts:
          | { walkDist?: number; from?: { act: string; expr?: string }; k?: number }
          | undefined = { walkDist: kin?.walkDist ?? 0 };
        if (blendEntry && blendEntry.prevAct !== blendEntry.activeAct) {
          const rawK = (nowMs - blendEntry.startMs) / blendDurMs;
          if (rawK >= 0 && rawK < 1) {
            blendOpts = {
              walkDist: kin?.walkDist ?? 0,
              from: { act: blendEntry.prevAct, expr: blendEntry.prevExpr },
              k: Math.max(0, Math.min(1, rawK)),
            };
          }
        }
        const charG = builders.buildCharacterGroup(
          person,
          s.frame,
          activeCamPos,
          kin?.vel ?? null,
          person.colorOverride,
          blendOpts,
        );
        if (charOv?.transform?.scale) {
          charG.scale.set(...charOv.transform.scale);
        }
        if (charOv?.visible !== undefined) {
          charG.visible = charOv.visible;
        }
        charG.userData.billboardRoot = true;
        dynamicGroup.add(charG);
      }

      if (s.kits.includes('mall_atm')) {
        dynamicGroup.updateMatrixWorld(true);
        let tech2HandWorldPos: [number, number, number] | null = null;
        const tmpHand = new THREE.Vector3();
        dynamicGroup.traverse((obj) => {
          if (!tech2HandWorldPos && obj.userData?.hoseRightPalmWho === 'hose_tech2') {
            obj.getWorldPosition(tmpHand);
            tech2HandWorldPos = [tmpHand.x, tmpHand.y, tmpHand.z];
          }
        });
        updateMallAtmScene1(
          envGroup,
          s.localFrame,
          s.shotName,
          Boolean(s.sceneEdits.objects['prop:fake_atm_wheels']?.transform),
          tech2HandWorldPos,
        );
      }

      rebuildEditableIndex();
      syncSelectionGizmo();
      requestRender();
    };

    // TransformControls events — anti-snap guarded with cooldown so releasing gizmo NEVER triggers a click or snaps into neighbors
    const onDraggingChanged = (event: { value: unknown }) => {
      const nextDragging = Boolean(event.value);
      isDraggingGizmo = nextDragging;
      orbitControls.enabled = stateRef.current.isFreeOrbit && !isDraggingGizmo;
      if (!nextDragging) {
        justDraggedUntilMs = performance.now() + 220;
        if (transformControls.object) {
          const obj = transformControls.object;
          const id = obj.userData?.editableId as string | undefined;
          if (id) {
            stateRef.current.onTransformObject(id, {
              pos: [round3(obj.position.x), round3(obj.position.y), round3(obj.position.z)],
              rot: [round3(obj.rotation.x), round3(obj.rotation.y), round3(obj.rotation.z)],
              scale: [round3(obj.scale.x), round3(obj.scale.y), round3(obj.scale.z)],
            });
          }
        }
      }
      requestRender();
    };

    const onGizmoChange = () => {
      if (transformControls.object) {
        selectionBox.setFromObject(transformControls.object);
        selectionBox.visible = true;
      }
      requestRender();
    };

    transformControls.addEventListener('dragging-changed', onDraggingChanged);
    transformControls.addEventListener('change', onGizmoChange);

    // Raycast click selection (blocked during and immediately after gizmo drags)
    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };
    const onPointerUp = (e: PointerEvent) => {
      if (isDraggingGizmo || performance.now() < justDraggedUntilMs) return;
      const dx = e.clientX - pointerDownPos.x;
      const dy = e.clientY - pointerDownPos.y;
      if (Math.hypot(dx, dy) > 5) return;

      const rect = renderer.domElement.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1,
      );
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObjects([dynamicGroup, envGroup], true);
      for (const hit of hits) {
        const editable = findEditableAncestor(hit.object);
        if (editable && editable.visible) {
          const id = editable.userData.editableId as string;
          stateRef.current.onSelectObject(id);
          return;
        }
      }
      stateRef.current.onSelectObject(null);
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const onOrbitChange = () => {
      if (stateRef.current.isFreeOrbit) {
        for (const ch of dynamicGroup.children) {
          if (ch.userData?.billboardRoot) {
            ch.rotation.y = Math.atan2(
              camera.position.x - ch.position.x,
              camera.position.z - ch.position.z,
            );
          }
        }
      }
      requestRender();
    };

    orbitControls.addEventListener('change', onOrbitChange);
    requestRenderRef.current = requestRender;
    syncSceneRef.current = syncScene;
    frameOverviewCamRef.current = frameOverviewCamera;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    resize();
    syncScene();
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const ro = new ResizeObserver(resize);
    ro.observe(container);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      ro.disconnect();
      transformControls.removeEventListener('dragging-changed', onDraggingChanged);
      transformControls.removeEventListener('change', onGizmoChange);
      transformControls.detach();
      transformControls.dispose();
      orbitControls.removeEventListener('change', onOrbitChange);
      orbitControls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      selectionBox.dispose();
      skyDome.geometry.dispose();
      skyDomeMat.dispose();
      disposeObject3D(envGroup);
      disposeObject3D(dynamicGroup);
      builders.dispose();
      currentEnvTex?.dispose();
      composer?.dispose();
      renderer.dispose();
    };
  }, []);

  useEffect(() => {
    syncSceneRef.current();
  }, [
    frame,
    staged,
    charKinematics,
    blendTick,
    solvedCam,
    kits,
    tod,
    lightTier,
    effectiveLighting,
    viewMode,
    isFreeOrbit,
    shot.name,
    gizmoMode,
    snapEnabled,
    gridMoveSnap,
    gridRotSnapDeg,
    showLightingMeter,
    selectedObjectId,
    sceneEdits,
  ]);

  const prevViewModeRef = useRef<ViewportViewMode>(viewMode);
  useEffect(() => {
    if (viewMode === 'overview' && prevViewModeRef.current !== 'overview') {
      frameOverviewCamRef.current();
    }
    prevViewModeRef.current = viewMode;
  }, [viewMode]);

  useEffect(() => {
    if (!playing) {
      audioRef.current?.pause();
      return;
    }
    if (audioRef.current && voiceAudioUrl) {
      audioRef.current.currentTime = frame / Math.max(1, timeline.fps);
      audioRef.current.play().catch(() => {});
    }
    const started = performance.now();
    const startFrame = frame;
    let raf = 0;
    const step = (now: number) => {
      const elapsedSec = (now - started) / 1000;
      const nextFrame = Math.floor(startFrame + elapsedSec * timeline.fps);
      if (nextFrame >= timeline.totalFrames) {
        onChangeFrame(0);
        onTogglePlaying();
        return;
      }
      onChangeFrame(nextFrame);
      raf = window.requestAnimationFrame(step);
    };
    raf = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing]);

  const formatTime = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    return `${String(mins).padStart(2, '0')}:${rem.toFixed(2).padStart(5, '0')}`;
  };

  const currentTransition: ShotTransitionStyle = activeShotOverride?.transition ?? 'arc';
  const currentSmoothness = activeShotOverride?.smoothness ?? 0.62;
  const currentFov = activeShotOverride?.fov ?? Math.round(solvedCam.fov);
  const currentDof = activeShotOverride?.dof ?? solvedCam.dof;

  const updateCurrentShot = (patch: Partial<ShotCameraOverride>) => {
    onUpdateShotOverride(shot.name, {
      transition: currentTransition,
      smoothness: currentSmoothness,
      fov: currentFov,
      dof: currentDof,
      ...patch,
    });
  };

  const captionWords = useMemo(() => (caption ? caption.split(/\s+/) : []), [caption]);

  return (
    <div
      className="flex h-full w-full flex-col justify-between overflow-hidden bg-[#070A10] px-4 pt-3 pb-3"
      data-tutorial-target="viewport"
    >
      {voiceAudioUrl && (
        <audio ref={audioRef} src={voiceAudioUrl} preload="auto" />
      )}

      {/* Top Stage Header: View Mode Switch + HUD Toggles + Shot Readout */}
      <div className="flex w-full shrink-0 flex-wrap items-center justify-between gap-2 pb-2 text-xs text-slate-400 tabular-nums">
        <div className="flex items-center gap-2">
          <div
            className="flex items-center rounded-md border border-[#232D3F] bg-[#0F141E] p-0.5"
            data-tutorial-target="view-toggle"
          >
            <button
              type="button"
              onClick={() => onChangeViewMode('shot')}
              data-testid="view-mode-shot"
              title="Preview exact 9:16 vertical camera framing"
              className={`flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                viewMode === 'shot'
                  ? 'bg-amber-500 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Camera className="h-3.5 w-3.5" />
              <span>Shot Cam (9:16)</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeViewMode('overview')}
              data-testid="view-mode-overview"
              title="Orbit freely around the full 3D set to position characters and props"
              className={`flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                viewMode === 'overview'
                  ? 'bg-amber-500 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Orbit className="h-3.5 w-3.5" />
              <span>Set Overview</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleLightingMeter}
            data-testid="toggle-lighting-meter"
            title="Show live Rick's Clips luminance, bloom halo, and shadow-floor meter"
            className={`flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
              showLightingMeter
                ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                : 'border-[#232D3F] bg-[#0F141E] text-slate-400 hover:text-slate-200'
            }`}
          >
            <Gauge className="h-3.5 w-3.5" />
            <span>Light Meter</span>
          </button>

          <button
            type="button"
            onClick={onToggleCaptions}
            data-testid="toggle-captions"
            title="Toggle bold outlined word-pop captions preview"
            className={`flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
              showCaptions
                ? 'border-amber-500/50 bg-amber-500/15 text-amber-300'
                : 'border-[#232D3F] bg-[#0F141E] text-slate-400 hover:text-slate-200'
            }`}
          >
            <Subtitles className="h-3.5 w-3.5" />
            <span>Captions</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span>
            Shot: <strong className="text-slate-100">{shot.name}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {solvedCam.size} · {solvedCam.fov.toFixed(0)}mm
          </span>
          <span aria-hidden="true">·</span>
          <span className="capitalize">
            {effectiveLighting.presetId.replace('_', ' ')}
          </span>
        </div>
      </div>

      {/* Main 3D Stage Container */}
      <div className="flex min-h-0 w-full flex-1 items-center justify-center py-1">
        <div
          className={`relative flex h-full items-center justify-center overflow-hidden rounded-lg border border-[#232D3F] bg-[#0B0F17] ${
            viewMode === 'overview' ? 'w-full' : 'max-w-full'
          }`}
          style={viewMode === 'shot' ? { aspectRatio: '9 / 16' } : undefined}
          data-testid="three-stage-frame"
          data-view-mode={viewMode}
          data-frame={frame}
          data-shot={shot.name}
          data-selected={selectedObjectId ?? ''}
        >
          <div
            ref={mountRef}
            className="h-full w-full cursor-grab active:cursor-grabbing"
            data-testid="three-stage-canvas-host"
          />

          {/* Live Rick's Clips Lighting Meter HUD (opaque solid dark card, zero backdrop-filter) */}
          {showLightingMeter && lightingMeter && (
            <div
              data-testid="lighting-meter-hud"
              className="pointer-events-none absolute top-2.5 left-2.5 rounded-md border border-[#2A364B] bg-[#0B101A]/95 px-2.5 py-2 text-[11px] text-slate-200 shadow-lg tabular-nums"
            >
              <div className="mb-1 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                Rick&apos;s Clips Light Meter
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <div className="text-[10px] text-slate-400">Mean Luma</div>
                  <div
                    className={
                      lightingMeter.lumaStatus === 'good'
                        ? 'font-mono font-semibold text-emerald-400'
                        : 'font-mono font-semibold text-amber-400'
                    }
                  >
                    {lightingMeter.meanLuma.toFixed(2)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400">Halo &gt;0.90</div>
                  <div
                    className={
                      lightingMeter.haloStatus === 'good'
                        ? 'font-mono font-semibold text-emerald-400'
                        : 'font-mono font-semibold text-amber-400'
                    }
                  >
                    {lightingMeter.halo90Pct.toFixed(1)}%
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400">Black &lt;0.05</div>
                  <div
                    className={
                      lightingMeter.blackStatus === 'good'
                        ? 'font-mono font-semibold text-emerald-400'
                        : 'font-mono font-semibold text-amber-400'
                    }
                  >
                    {lightingMeter.crushedBlackPct.toFixed(1)}%
                  </div>
                </div>
              </div>
            </div>
          )}

          {webglError && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0B0F17]/95 p-6 text-center">
              <p className="text-sm font-medium text-amber-400">{webglError}</p>
              <p className="mt-1 text-xs text-slate-400">
                Full HD 1080×1920 Remotion rendering remains available in the Render step.
              </p>
            </div>
          )}

          {/* Subtle cinematic edge vignette + soft top/bottom lens DOF feel when DOF > 0 */}
          {viewMode === 'shot' && (
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background: `radial-gradient(ellipse at center, rgba(0,0,0,0) 60%, rgba(10,8,20,${Math.min(
                  0.45,
                  0.12 + effectiveLighting.vignette * 0.75,
                ).toFixed(2)}) 100%)`,
              }}
            />
          )}

          {/* Bold Outlined Rick's Clips Captions (constant uniform size on active yellow highlight) */}
          {showCaptions && caption && (
            <div
              className="pointer-events-none absolute right-0 left-0 z-10 px-4 text-center"
              style={{ top: '76%', transform: 'translateY(-50%)' }}
              data-testid="stage-caption"
            >
              <span
                className="inline-flex flex-wrap items-center justify-center gap-x-1.5 text-[21px] leading-tight tracking-wide text-white"
                style={{
                  fontFamily: 'var(--font-caption)',
                  WebkitTextStroke: '4px #000000',
                  paintOrder: 'stroke fill',
                  textShadow: '0 3px 6px rgba(0,0,0,0.88)',
                }}
              >
                {captionWords.map((word, idx) => {
                  const isActive =
                    activeWordText &&
                    word.replace(/[^a-z0-9]/gi, '').toLowerCase() ===
                      activeWordText.replace(/[^a-z0-9]/gi, '').toLowerCase();
                  return (
                    <span
                      key={`${word}-${idx}`}
                      className="inline-block"
                      data-active={isActive ? 'true' : 'false'}
                      style={isActive ? { color: '#fde047' } : undefined}
                    >
                      {word}
                    </span>
                  );
                })}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Playback, Shot Markers & Camera Easing / DOF Bar */}
      <div
        className="mt-2 w-full shrink-0 rounded-lg border border-[#232D3F] bg-[#131924] px-3.5 py-2.5"
        data-tutorial-target="timeline"
      >
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onTogglePlaying}
            aria-label={playing ? 'Pause animation' : 'Play animation'}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-amber-500 text-slate-950 transition-colors hover:bg-amber-400"
          >
            {playing ? (
              <Pause className="h-4 w-4 fill-current" />
            ) : (
              <Play className="h-4 w-4 fill-current" />
            )}
          </button>

          <button
            type="button"
            onClick={() => onChangeFrame(0)}
            aria-label="Reset playhead to start"
            title="Jump back to frame 0"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#232D3F] bg-[#0B0F17] text-slate-300 transition-colors hover:border-slate-500 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>

          <input
            type="range"
            aria-label="Timeline scrubber"
            min={0}
            max={Math.max(1, timeline.totalFrames - 1)}
            value={Math.min(frame, Math.max(0, timeline.totalFrames - 1))}
            onChange={(e) => onChangeFrame(Number(e.target.value))}
            className="h-1.5 flex-1 cursor-pointer accent-amber-500"
          />

          <span className="shrink-0 font-mono text-xs text-slate-300 tabular-nums">
            {formatTime(rt)} / {formatTime(timeline.endReal)}
          </span>
        </div>

        {/* Shot / Beat Markers + Shot Camera Easing & DOF Toggle + Follow/Free Cam */}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[#1E2736] pt-2">
          <div className="flex flex-wrap items-center gap-1">
            {timeline.shotOrder.map((name) => {
              const startF = timeline.shotStart[name] ?? 0;
              const active = shot.name === name;
              return (
                <button
                  key={name}
                  type="button"
                  onClick={() => onChangeFrame(startF)}
                  className={`rounded px-2 py-0.5 font-mono text-[11px] transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-amber-500/20 text-amber-300'
                      : 'bg-[#0B0F17] text-slate-400 hover:text-slate-100'
                  }`}
                >
                  {name}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowShotCamMenu((v) => !v)}
              data-testid="toggle-shot-cam-controls"
              title="Customize this shot's camera motion style, smoothness, FOV, and background blur (DOF)"
              className={`flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                showShotCamMenu || activeShotOverride
                  ? 'border-amber-500/50 bg-amber-500/15 text-amber-300'
                  : 'border-[#232D3F] bg-[#0B0F17] text-slate-400 hover:text-slate-200'
              }`}
            >
              <SlidersHorizontal className="h-3 w-3" />
              <span>Shot Motion &amp; DOF</span>
            </button>

            <div className="flex items-center rounded-md border border-[#232D3F] bg-[#0B0F17] p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => {
                  setFollowShotCam(true);
                  if (viewMode === 'overview') onChangeViewMode('shot');
                }}
                className={`rounded px-2 py-0.5 font-medium transition-colors whitespace-nowrap ${
                  followShotCam && viewMode === 'shot'
                    ? 'bg-[#1D2636] text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Follow Shot Cam
              </button>
              <button
                type="button"
                onClick={() => setFollowShotCam(false)}
                className={`rounded px-2 py-0.5 font-medium transition-colors whitespace-nowrap ${
                  !followShotCam || viewMode === 'overview'
                    ? 'bg-[#1D2636] text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Free Cam
              </button>
            </div>
          </div>
        </div>

        {/* Collapsible Compact Per-Shot Camera Easing & DOF Strip */}
        {showShotCamMenu && (
          <div className="mt-2 grid grid-cols-2 gap-2.5 border-t border-[#1E2736] pt-2 text-[11px] sm:grid-cols-4">
            <label className="space-y-1">
              <span className="block text-[10px] text-slate-400">
                Shot Motion Style ({shot.name})
              </span>
              <select
                value={currentTransition}
                onChange={(e) =>
                  updateCurrentShot({
                    transition: e.target.value as ShotTransitionStyle,
                  })
                }
                className="w-full rounded border border-[#232D3F] bg-[#0B0F17] px-2 py-1 text-[11px] text-slate-200"
              >
                <option value="arc">Smooth Arc</option>
                <option value="dolly">Slow Dolly Push</option>
                <option value="pan">Gentle Pan</option>
                <option value="whip">Fast Whip Beat</option>
              </select>
            </label>

            <label className="space-y-1">
              <div className="flex justify-between text-[10px] text-slate-400">
                <span>Ease Smoothness</span>
                <span className="font-mono text-slate-300">
                  {Math.round(currentSmoothness * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={currentSmoothness}
                onChange={(e) =>
                  updateCurrentShot({ smoothness: Number(e.target.value) })
                }
                className="w-full accent-amber-500"
              />
            </label>

            <label className="space-y-1">
              <div className="flex justify-between text-[10px] text-slate-400">
                <span>Camera Lens (FOV)</span>
                <span className="font-mono text-slate-300">{currentFov}°</span>
              </div>
              <input
                type="range"
                min={24}
                max={68}
                step={1}
                value={currentFov}
                onChange={(e) =>
                  updateCurrentShot({ fov: Number(e.target.value) })
                }
                className="w-full accent-amber-500"
              />
            </label>

            <label className="space-y-1">
              <div className="flex justify-between text-[10px] text-slate-400">
                <span>Background Blur (DOF)</span>
                <span className="font-mono text-slate-300">{currentDof}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={currentDof}
                onChange={(e) =>
                  updateCurrentShot({ dof: Number(e.target.value) })
                }
                className="w-full accent-amber-500"
              />
            </label>
          </div>
        )}
      </div>
    </div>
  );
};

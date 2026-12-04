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
  Orbit,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import type {
  EditableObjectInfo,
  LightTier,
  ParsedLook,
  ParsedTake,
  ParsedTimeline,
  RcMaterialClass,
  SceneEdits,
  SceneTransform,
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
  setFaceLight,
  solveSmoothedStageCamera,
} from '../three/stageScene';
import {
  RC_GRADE_SHADER,
  RC_MAT,
  createSkyEnv,
  type SkyEnvMode,
} from '../three/rcMaps';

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
  selectedObjectId: string | null;
  onSelectObject: (id: string | null) => void;
  sceneEdits: SceneEdits;
  onTransformObject: (id: string, transform: SceneTransform) => void;
  onObjectsChange: (objects: EditableObjectInfo[]) => void;
}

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
      const m = obj.material;
      if (
        !Array.isArray(m) &&
        (m instanceof THREE.MeshStandardMaterial || m instanceof THREE.MeshPhysicalMaterial) &&
        !obj.userData.baseMatCaptured
      ) {
        obj.userData.baseMatCaptured = true;
        obj.userData.origColor = `#${m.color.getHexString()}`;
        obj.userData.origRoughness = m.roughness;
        obj.userData.origMetalness = m.metalness;
        obj.userData.origClearcoat =
          m instanceof THREE.MeshPhysicalMaterial ? m.clearcoat : 0;
        obj.userData.origTransparent = m.transparent;
        obj.userData.origOpacity = m.opacity;
        obj.userData.origDepthWrite = m.depthWrite;
        obj.userData.isEmissiveSign = Boolean(m.emissiveMap) || m.emissiveIntensity > 0.7;
      }
    }
  });
}

function applyEnvironmentOverrides(
  envGroup: THREE.Group,
  edits: SceneEdits,
) {
  const overrides = edits.objects ?? {};
  envGroup.traverse((obj) => {
    const id = obj.userData?.editableId as string | undefined;
    if (!id) return;
    const ov = overrides[id];

    // Restore base transform first so edits never compound
    const bp = (obj.userData.basePos as [number, number, number]) ?? [0, 0, 0];
    const br = (obj.userData.baseRot as [number, number, number]) ?? [0, 0, 0];
    const bs = (obj.userData.baseScale as [number, number, number]) ?? [1, 1, 1];
    if (ov?.transform) {
      obj.position.set(...ov.transform.pos);
      obj.rotation.set(...ov.transform.rot);
      obj.scale.set(...ov.transform.scale);
    } else {
      obj.position.set(...bp);
      obj.rotation.set(...br);
      obj.scale.set(...bs);
    }

    obj.visible = ov?.visible !== undefined ? ov.visible : true;

    // Apply color & materialClass overrides to child meshes
    const matPreset = ov?.materialClass ? RC_MAT[ov.materialClass] : null;
    obj.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;
      // Don't bleed edits into nested editable children that have their own ID
      if (child !== obj && typeof child.userData?.editableId === 'string') return;
      const m = child.material;
      if (
        Array.isArray(m) ||
        !(m instanceof THREE.MeshStandardMaterial || m instanceof THREE.MeshPhysicalMaterial)
      ) {
        return;
      }
      if (child.userData.isEmissiveSign && !ov?.color) return;

      if (ov?.color) {
        m.color.set(ov.color);
      } else if (typeof child.userData.origColor === 'string') {
        m.color.set(child.userData.origColor);
      }

      if (matPreset) {
        m.roughness = matPreset.roughness ?? 0.8;
        m.metalness = matPreset.metalness ?? 0.0;
        if (m instanceof THREE.MeshPhysicalMaterial) {
          m.clearcoat = matPreset.clearcoat ?? 0;
        }
        if (ov?.materialClass === 'glass') {
          m.transparent = true;
          m.opacity = 0.28;
          m.depthWrite = false;
        } else if (typeof child.userData.origTransparent === 'boolean') {
          m.transparent = child.userData.origTransparent;
          m.opacity = child.userData.origOpacity ?? 1;
          m.depthWrite = child.userData.origDepthWrite ?? true;
        }
      } else {
        if (typeof child.userData.origRoughness === 'number') {
          m.roughness = child.userData.origRoughness;
        }
        if (typeof child.userData.origMetalness === 'number') {
          m.metalness = child.userData.origMetalness;
        }
        if (
          m instanceof THREE.MeshPhysicalMaterial &&
          typeof child.userData.origClearcoat === 'number'
        ) {
          m.clearcoat = child.userData.origClearcoat;
        }
        if (typeof child.userData.origTransparent === 'boolean') {
          m.transparent = child.userData.origTransparent;
          m.opacity = child.userData.origOpacity ?? 1;
          m.depthWrite = child.userData.origDepthWrite ?? true;
        }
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
  selectedObjectId,
  onSelectObject,
  sceneEdits,
  onTransformObject,
  onObjectsChange,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [followShotCam, setFollowShotCam] = useState(true);
  const [webglError, setWebglError] = useState<string | null>(null);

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
    () => getCaptionAtFrame(timeline, frame),
    [timeline, frame],
  );
  const tod = useMemo(() => getTodAtSeconds(look, rt), [look, rt]);

  const rawStaged = useMemo(
    () => parseStageSource(stageCode, shot.name, shot.localFrame),
    [stageCode, shot.name, shot.localFrame],
  );

  // Merge per-character sceneEdits onto current staged cast
  const staged = useMemo(() => {
    const people = rawStaged.people.map((p) =>
      applyCharacterOverride(p, sceneEdits.objects[`char:${p.who}`]),
    );
    return { ...rawStaged, people };
  }, [rawStaged, sceneEdits]);

  // Helper to evaluate character positions at any frame inside the active shot
  const getPeopleAtFrame = useMemo(() => {
    const cache = new Map<number, typeof staged.people>();
    return (f: number) => {
      const clamped = Math.max(shotBounds.startFrame, Math.min(shotBounds.endFrame, Math.round(f)));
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

  // Multi-frame smoothed camera solver (quintic easing + shortest-arc orbit + +/-5f filter)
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
      }),
    [takes, frame, timeline.fps, shot.name, shotBounds.startFrame, shotBounds.endFrame, getPeopleAtFrame],
  );

  // Per-character +/-4-frame smoothed velocity + cumulative world walkDist for zero-sliding footsteps
  const charKinematics = useMemo(() => {
    const map = new Map<string, { vel: THREE.Vector3 | null; walkDist: number }>();
    for (const person of staged.people) {
      const charOv = sceneEdits.objects[`char:${person.who}`];
      if (charOv?.transform?.pos) {
        map.set(person.who, { vel: null, walkDist: 0 });
        continue;
      }

      // 1. +/-4-frame triangular smoothed velocity (prevents front/side flicker around turns)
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

      // 2. Cumulative arc-length walked from shotStartFrame to current frame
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

  // Smooth 8-frame action cross-fade tracker when a character switches action/expression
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

  useEffect(() => {
    const now = performance.now();
    let anyActive = false;
    const DURATION_MS = (8 / Math.max(1, timeline.fps)) * 1000; // 8 frames smooth cross-fade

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

  // Effective orbit state: true in Set Overview OR when Free Cam is toggled during playback/preview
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
    viewMode,
    isFreeOrbit,
    shotName: shot.name,
    gizmoMode,
    snapEnabled,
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
    viewMode,
    isFreeOrbit,
    shotName: shot.name,
    gizmoMode,
    snapEnabled,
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
    renderer.toneMappingExposure = 1.08;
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

    // PBR Lighting Rig: Hemisphere + 2048x2048 texel-snapped directional sun + soft rim
    const hemiLight = new THREE.HemisphereLight('#d9f0ff', '#5d7c7a', 1.0);
    const keyLight = new THREE.DirectionalLight('#fff2d6', 2.0);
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
    keyLight.shadow.radius = 4;
    scene.add(keyLight.target);

    const rimLight = new THREE.DirectionalLight('#a6c8f5', 0.65);
    rimLight.position.set(-10, 8, -12);
    scene.add(hemiLight, keyLight, rimLight);

    // Practical PointLight pool (5 reusable lights for glowing windows & neon signs)
    const practicalPool: THREE.PointLight[] = [];
    for (let i = 0; i < 5; i++) {
      const pl = new THREE.PointLight('#ffba52', 0, 12, 1.6);
      scene.add(pl);
      practicalPool.push(pl);
    }

    // Hardware-GPU post-processing: calibrated subtle bloom (threshold 0.97) + RC_GRADE_SHADER
    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    if (!isSoftwareGl) {
      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      bloomPass = new UnrealBloomPass(
        new THREE.Vector2(540, 960),
        0.35,
        0.55,
        0.97,
      );
      composer.addPass(bloomPass);
      composer.addPass(new ShaderPass(RC_GRADE_SHADER));
      composer.addPass(new OutputPass());
    }

    const envGroup = new THREE.Group();
    const dynamicGroup = new THREE.Group();
    scene.add(envGroup, dynamicGroup);

    const builders = createStageBuilders();
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const raycaster = new THREE.Raycaster();
    raycaster.layers.enable(NOINK);

    let lastEnvSig = '';
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let disposed = false;
    let isDraggingGizmo = false;
    let pointerDownPos = { x: 0, y: 0 };

    const editableMap = new Map<string, THREE.Object3D>();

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
            color: ov?.color,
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
        transformControls.setTranslationSnap(s.snapEnabled ? 0.1 : null);
        transformControls.setRotationSnap(
          s.snapEnabled ? THREE.MathUtils.degToRad(15) : null,
        );
        transformControls.setScaleSnap(s.snapEnabled ? 0.1 : null);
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
    renderer.domElement.addEventListener(
      'webglcontextrestored',
      onContextRestored,
    );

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

      // 1. Lighting, PMREM Sky Env, Texel-Snapped Sun, Practicals
      const lc = getLightingColors(s.tod, s.lightTier, s.kits, s.shotName);
      const isInterior =
        s.shotName.includes('parlor') ||
        s.shotName.includes('prize') ||
        s.shotName.includes('counter');
      const isTokyo =
        s.kits.includes('tokyo_alley') || s.kits.includes('pachinko_hall');
      const desiredSky: SkyEnvMode = isInterior
        ? 'interior'
        : isTokyo || s.tod === 'workshop'
          ? 'night'
          : s.tod === 'golden'
            ? 'golden'
            : 'day';

      if (desiredSky !== currentSkyMode) {
        currentSkyMode = desiredSky;
        const nextEnv = createSkyEnv(renderer, desiredSky);
        scene.environment = nextEnv;
        currentEnvTex?.dispose();
        currentEnvTex = nextEnv;
      }

      scene.background = new THREE.Color(lc.bg);
      scene.fog = new THREE.Fog(lc.fog, 16, 78);
      hemiLight.color.set(lc.sky);
      hemiLight.groundColor.set(lc.ground);
      hemiLight.intensity = lc.hemiI;
      keyLight.color.set(lc.sun);
      keyLight.intensity = lc.sunI;

      // Texel-snapped shadow frustum centered around active target
      const focus = s.solvedCam.target;
      const texelSize = 32 / 2048;
      const sx = Math.round(focus.x / texelSize) * texelSize;
      const sz = Math.round(focus.z / texelSize) * texelSize;
      keyLight.target.position.set(sx, 0, sz);
      keyLight.position.set(
        sx + lc.sunPos[0],
        lc.sunPos[1],
        sz + lc.sunPos[2],
      );
      keyLight.target.updateMatrixWorld();

      rimLight.color.set(lc.rim);
      rimLight.intensity = lc.rimI;
      renderer.toneMappingExposure = lc.exposure;

      const practicals = lc.practicals ?? [];
      for (let i = 0; i < practicalPool.length; i++) {
        const pl = practicalPool[i];
        const spec = practicals[i];
        if (spec) {
          pl.color.set(spec.color);
          pl.intensity =
            s.lightTier === 'full' ? spec.intensity : spec.intensity * 0.65;
          pl.distance = spec.distance;
          pl.position.set(...spec.position);
        } else {
          pl.intensity = 0;
        }
      }

      // Per-frame chars_full faceLight ball shader & character global tint
      setFaceLight(
        lc.faceTod,
        lc.nightK,
        new THREE.Vector3(...lc.sunPos),
      );
      setCharTint(new THREE.Color(lc.charTint));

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

      // Apply persistent/live sceneEdits onto environment props & architecture
      applyEnvironmentOverrides(envGroup, s.sceneEdits);

      // 3. Camera placement (before characters so billboarding matches active camera)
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

      // 4. Rebuild characters & vehicles for current frame (with per-frame velocity!)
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
        const carG = builders.buildVintageCar(car, isTokyo);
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

      rebuildEditableIndex();
      syncSelectionGizmo();
      requestRender();
    };

    // TransformControls events
    const onDraggingChanged = (event: { value: unknown }) => {
      isDraggingGizmo = Boolean(event.value);
      orbitControls.enabled = stateRef.current.isFreeOrbit && !isDraggingGizmo;
      if (!isDraggingGizmo && transformControls.object) {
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

    // Raycast click selection (only on crisp click, never after orbit drag)
    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };
    const onPointerUp = (e: PointerEvent) => {
      if (isDraggingGizmo) return;
      const dx = e.clientX - pointerDownPos.x;
      const dy = e.clientY - pointerDownPos.y;
      if (Math.hypot(dx, dy) > 5) return;

      const rect = renderer.domElement.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1,
      );
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObjects(
        [dynamicGroup, envGroup],
        true,
      );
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
      renderer.domElement.removeEventListener(
        'webglcontextrestored',
        onContextRestored,
      );
      selectionBox.dispose();
      disposeObject3D(envGroup);
      disposeObject3D(dynamicGroup);
      builders.dispose();
      currentEnvTex?.dispose();
      composer?.dispose();
      renderer.dispose();
    };
  }, []);

  // Re-sync 3D scene whenever frame/code/lighting/selection/edits/blends change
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
    viewMode,
    isFreeOrbit,
    shot.name,
    gizmoMode,
    snapEnabled,
    selectedObjectId,
    sceneEdits,
  ]);

  // Auto-position OrbitControls into an elevated overview when entering Set Overview
  const prevViewModeRef = useRef<ViewportViewMode>(viewMode);
  useEffect(() => {
    if (viewMode === 'overview' && prevViewModeRef.current !== 'overview') {
      frameOverviewCamRef.current();
    }
    prevViewModeRef.current = viewMode;
  }, [viewMode]);

  // Playback timer synced with optional voiceover audio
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

  return (
    <div className="flex h-full w-full flex-col justify-between overflow-hidden bg-[#070A10] px-4 pt-3 pb-3">
      {voiceAudioUrl && (
        <audio ref={audioRef} src={voiceAudioUrl} preload="auto" />
      )}

      {/* Top Stage Header: View Mode Switch + Unboxed Metadata */}
      <div className="flex w-full shrink-0 flex-wrap items-center justify-between gap-2 pb-2 text-xs text-slate-400 tabular-nums">
        <div className="flex items-center gap-2">
          <div className="flex items-center rounded-md border border-[#232D3F] bg-[#0F141E] p-0.5">
            <button
              type="button"
              onClick={() => onChangeViewMode('shot')}
              data-testid="view-mode-shot"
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
          <span className="hidden sm:inline text-slate-500">
            Click any object to select &amp; move
          </span>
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
          <span className="capitalize">{tod}</span>
        </div>
      </div>

      {/* Main 3D Stage Container (9:16 centered in Shot Cam, Full-Width in Set Overview) */}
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

          {webglError && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0B0F17]/95 p-6 text-center">
              <p className="text-sm font-medium text-amber-400">{webglError}</p>
              <p className="mt-1 text-xs text-slate-400">
                Full HD 1080×1920 Remotion rendering remains available in the Render step.
              </p>
            </div>
          )}

          {/* Subtle cinematic vignette in Shot Cam mode */}
          {viewMode === 'shot' && (
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(ellipse at center, rgba(0,0,0,0) 62%, rgba(7,9,18,0.34) 100%)',
              }}
            />
          )}

          {/* Outlined Captions in Shot Cam mode */}
          {viewMode === 'shot' && caption && (
            <div
              className="pointer-events-none absolute right-0 left-0 px-4 text-center"
              style={{ top: '76%', transform: 'translateY(-50%)' }}
              data-testid="stage-caption"
            >
              <span
                className="inline-block text-[21px] leading-tight tracking-wide text-white"
                style={{
                  fontFamily: 'var(--font-caption)',
                  WebkitTextStroke: '4px #000000',
                  paintOrder: 'stroke fill',
                  textShadow: '0 3px 6px rgba(0,0,0,0.85)',
                }}
              >
                {caption}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Step 3: Clean Bottom Playback & Timeline Transport Bar */}
      <div className="mt-2 w-full shrink-0 rounded-lg border border-[#232D3F] bg-[#131924] px-3.5 py-2.5">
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

        {/* Shot / Beat Markers + Follow Shot Cam vs Free Cam Toggle */}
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
    </div>
  );
};

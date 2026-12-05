import * as THREE from 'three';
import type {
  LightTier,
  ParsedCar,
  ParsedPerson,
  ParsedTake,
  TodName,
} from '../types/studio';
import {
  buildCharsFullCharacter,
  NOINK,
  setCharTint as setStickTint,
} from './characterRig';
import { setFaceLight } from './faceLight';
import { isHose } from '../../studio/src/engine/chars_hose/cast';
import { buildHoseCharacter, setHoseTint } from '../../studio/src/engine/chars_hose/figure';
import type { HosePersonP } from '../../studio/src/engine/chars_hose/types';

/** scene light tint for both character families */
function setCharTint(c: THREE.Color) {
  setStickTint(c);
  setHoseTint(c);
}
import { buildAllEnvironmentKits } from './envKits';
import { applyRickInkOutlines } from './rickOutlines';
import { rcMat } from './rcMaps';
import {
  solveRawCameraAtTime,
  solveSmoothedStageCamera,
  type SolvedCamera,
} from './cameraSolver';

export { NOINK, setCharTint, setFaceLight, solveSmoothedStageCamera, type SolvedCamera };

function makeContactShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(64, 64, 4, 64, 64, 60);
  grad.addColorStop(0, 'rgba(20, 14, 30, 0.58)');
  grad.addColorStop(0.55, 'rgba(20, 14, 30, 0.24)');
  grad.addColorStop(1, 'rgba(20, 14, 30, 0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * Composite stylized vehicle (1930s sedan or Japanese urban kei van, grounded at y = 0).
 */
function buildStylizedVehicle(
  car: ParsedCar,
  shadowTex: THREE.CanvasTexture,
  isTokyo: boolean,
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(car.p[0], car.p[1], car.p[2]);
  g.rotation.y = car.ry;

  const paintMat = rcMat('paintMetal', { color: car.col }, 1);
  const glassMat = rcMat('glass', {
    color: isTokyo ? '#283c5c' : '#bfe3f0',
    roughness: 0.1,
    metalness: 0.25,
  });
  const chromeMat = rcMat('metal', { color: '#dce2ec', roughness: 0.18, metalness: 0.9 });
  const tireMat = rcMat('plastic', { color: '#1b1620', roughness: 0.86, clearcoat: 0.05 });
  g.userData.editableId = 'prop:vehicle';
  g.userData.editableName = isTokyo ? 'Street Kei Van' : '1930s Sedan';
  g.userData.editableKind = 'prop';
  g.userData.materialClass = 'paintMetal';

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.7, 1.8),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.52,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  g.add(shadow);

  if (isTokyo) {
    // Sleek Japanese kei box van (exact reference night-street vehicle!)
    const vanBody = new THREE.Mesh(new THREE.BoxGeometry(3.1, 1.25, 1.48), paintMat);
    vanBody.position.y = 0.94;
    vanBody.castShadow = true;
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.55, 1.32), glassMat);
    windshield.position.set(1.5, 1.22, 0);
    const sideWin = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.45, 1.51), glassMat);
    sideWin.position.set(-0.1, 1.22, 0);
    g.add(vanBody, windshield, sideWin);
  } else {
    const body = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.58, 1.46), paintMat);
    body.position.y = 0.58;
    body.castShadow = true;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.56, 1.34), paintMat);
    cabin.position.set(-0.22, 1.12, 0);
    cabin.castShadow = true;
    const sideWin = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.36, 1.38), glassMat);
    sideWin.position.set(-0.22, 1.14, 0);
    const frontWin = new THREE.Mesh(new THREE.BoxGeometry(1.69, 0.36, 1.1), glassMat);
    frontWin.position.set(-0.22, 1.14, 0);
    g.add(body, cabin, sideWin, frontWin);
  }

  // Glowing headlights + chrome bumpers
  const bumperGeo = new THREE.BoxGeometry(0.14, 0.12, 1.54);
  const frontBumper = new THREE.Mesh(bumperGeo, chromeMat);
  frontBumper.position.set(1.62, 0.38, 0);
  const rearBumper = new THREE.Mesh(bumperGeo, chromeMat);
  rearBumper.position.set(-1.62, 0.38, 0);
  g.add(frontBumper, rearBumper);

  const headLightMat = new THREE.MeshStandardMaterial({
    color: '#fff6d8',
    emissive: '#ffd878',
    emissiveIntensity: isTokyo ? 1.4 : 0.5,
  });
  for (const side of [-0.46, 0.46]) {
    const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.12, 12), headLightMat);
    hl.rotation.z = Math.PI / 2;
    hl.position.set(1.56, 0.62, side);
    g.add(hl);
  }

  const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.22, 16);
  const hubGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.24, 12);
  for (const [wx, wz] of [
    [1.02, 0.72],
    [1.02, -0.72],
    [-1.02, 0.72],
    [-1.02, -0.72],
  ]) {
    const wheel = new THREE.Mesh(wheelGeo, tireMat);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(wx, 0.32, wz);
    const hub = new THREE.Mesh(hubGeo, chromeMat);
    hub.rotation.x = Math.PI / 2;
    hub.position.set(wx, 0.32, wz);
    g.add(wheel, hub);
  }

  applyRickInkOutlines(g, { color: '#1b131e', opacity: 0.78, thresholdAngle: 28 });
  return g;
}

export function solveStageCamera(
  takes: ParsedTake[],
  people: ParsedPerson[],
  rt: number,
  shotName: string,
): SolvedCamera {
  return solveRawCameraAtTime(takes, people, rt, shotName);
}

export interface PracticalLightSpec {
  color: string;
  intensity: number;
  distance: number;
  position: [number, number, number];
}

export function getLightingColors(
  tod: TodName,
  tier: LightTier,
  kits: string[] = [],
  shotName = '',
) {
  const isFull = tier === 'full';
  const isMallAtm = kits.includes('mall_atm');
  if (isMallAtm) {
    const isNyShot =
      shotName === 'six_states' ||
      shotName === 'tiny_mistake' ||
      shotName === 'ny_camera' ||
      shotName === 'closing_twist';
    const isCourtShot = shotName === 'judge_bill';

    if (isNyShot) {
      return {
        bg: '#101a3a',
        fog: '#142148',
        sun: '#b8d0ff',
        sunI: isFull ? 0.92 : 0.82,
        sky: '#3458b4',
        ground: '#1a1a38',
        hemiI: isFull ? 0.92 : 0.98,
        rim: '#ff52a4',
        rimI: isFull ? 0.90 : 0.60,
        sunPos: [20, 12, 10] as [number, number, number],
        exposure: isFull ? 1.10 : 1.04,
        charTint: '#f2f7ff',
        nightK: 0.28,
        faceTod: 'workshop' as const,
        practicals: [
          { color: '#4ccdff', intensity: 4.8, distance: 12, position: [22, 2.8, -1.8] },
          { color: '#ff4ca0', intensity: 3.6, distance: 10, position: [24.6, 2.2, -0.6] },
          { color: '#dcf2ff', intensity: 4.0, distance: 10, position: [22, 2.1, 0.3] },
        ] as PracticalLightSpec[],
      };
    }

    if (isCourtShot) {
      return {
        bg: '#503626',
        fog: '#503626',
        sun: '#ffebd0',
        sunI: isFull ? 1.80 : 1.55,
        sky: '#ffeed6',
        ground: '#5d3722',
        hemiI: isFull ? 1.18 : 1.22,
        rim: '#ffd8a4',
        rimI: isFull ? 0.55 : 0.42,
        sunPos: [-18, 10, 8] as [number, number, number],
        exposure: isFull ? 1.08 : 1.04,
        charTint: '#fff7ec',
        nightK: 0,
        faceTod: 'indoor' as const,
        practicals: [
          { color: '#ffe0aa', intensity: 4.8, distance: 14, position: [-22, 2.8, -1.3] },
          { color: '#fff0d8', intensity: 3.8, distance: 12, position: [-22, 2.3, 0.6] },
        ] as PracticalLightSpec[],
      };
    }

    const isWorkshopShot = shotName === 'garage_reprogram';
    const isWestMallShot = shotName === 'manager_entrance';

    if (isWorkshopShot) {
      // Grounded cozy Tech Workshop (Zone D at x = 44) matching image-sheet-02 Panel 4 (luma ~0.52, clean stone & warm tan walls)
      return {
        bg: '#b8a48c',
        fog: '#baa68e',
        sun: '#faf6ef',
        sunI: isFull ? 1.48 : 1.28,
        sky: '#e8e2d8',
        ground: '#6e5744',
        hemiI: isFull ? 0.92 : 0.96,
        rim: '#ece6dc',
        rimI: isFull ? 0.36 : 0.28,
        sunPos: [40, 12, 8] as [number, number, number],
        exposure: isFull ? 0.92 : 0.90,
        charTint: '#fffdfa',
        nightK: 0,
        faceTod: 'indoor' as const,
        practicals: [
          { color: '#f5f0e8', intensity: 1.8, distance: 12, position: [42.0, 3.1, -1.2] },
          { color: '#f5f0e8', intensity: 1.8, distance: 12, position: [45.8, 3.1, -1.2] },
          { color: '#f2ece2', intensity: 1.5, distance: 10, position: [44.0, 2.4, 0.8] },
        ] as PracticalLightSpec[],
      };
    }

    // Grounded neutral-warm Shopping Mall concourse matching image-sheet-02 Panels 1, 2, 3 & 5 (luma ~0.63, zero yellow cast)
    const mallCenterX = isWestMallShot ? -5.0 : 0.0;
    return {
      bg: '#d6ccb8',
      fog: '#d8ceb9',
      sun: '#faf7f0',
      sunI: isFull ? 1.56 : 1.35,
      sky: '#efeae2',
      ground: '#846c56',
      hemiI: isFull ? 0.98 : 1.02,
      rim: '#f0ebe2',
      rimI: isFull ? 0.38 : 0.30,
      sunPos: [mallCenterX - 4, 12, 8] as [number, number, number],
      exposure: isFull ? 0.96 : 0.93,
      charTint: '#fffdfa',
      nightK: 0,
      faceTod: 'indoor' as const,
      practicals: [
        { color: '#f8f4ec', intensity: 2.2, distance: 13, position: [mallCenterX - 2.0, 3.2, -1.0] },
        { color: '#f8f4ec', intensity: 2.2, distance: 13, position: [mallCenterX + 2.0, 3.2, -1.0] },
        { color: '#f4efe6', intensity: 1.9, distance: 11, position: [mallCenterX, 2.6, 0.6] },
      ] as PracticalLightSpec[],
    };
  }

  const isTokyo = kits.includes('tokyo_alley') || kits.includes('pachinko_hall');
  const isInteriorShot =
    shotName.includes('parlor') || shotName.includes('prize') || shotName.includes('counter');

  if (isTokyo && isInteriorShot) {
    // Warm brightly lit Pachinko Parlor & Prize Counter interior (Ref 02, 04, 05: Luma 0.32-0.53)
    return {
      bg: '#4a2b24',
      fog: '#4a2b24',
      sun: '#fff2d8',
      sunI: isFull ? 1.85 : 1.55,
      sky: '#ffeed2',
      ground: '#5c1a1c',
      hemiI: isFull ? 1.25 : 1.35,
      rim: '#ffe0a8',
      rimI: isFull ? 0.65 : 0.45,
      sunPos: [6, 12, 8] as [number, number, number],
      exposure: isFull ? 1.12 : 1.06,
      charTint: '#fff6ec',
      nightK: 0,
      faceTod: 'indoor' as const,
      practicals: [
        { color: '#fff0cc', intensity: 4.5, distance: 16, position: [23, 3.0, -1.5] },
        { color: '#ffdca0', intensity: 4.0, distance: 14, position: [23, 2.7, -6.5] },
        { color: '#fff2d6', intensity: 4.8, distance: 16, position: [-19.0, 3.0, -7.8] },
        { color: '#ffd498', intensity: 3.6, distance: 12, position: [-21.2, 2.4, -9.2] },
      ] as PracticalLightSpec[],
    };
  }

  if (isTokyo || tod === 'workshop') {
    // Cobalt-indigo Japanese night street & alley (Ref 01, 03, 06: sky #0c2050->#1b3c79, neon #dd3183, warm #deada3, purple #4d2780)
    return {
      bg: '#132456',
      fog: '#16295c',
      sun: '#b8b0e6',
      sunI: isFull ? 0.94 : 0.85,
      sky: '#3658a6',
      ground: '#261a44',
      hemiI: isFull ? 0.92 : 1.0,
      rim: '#e072a8',
      rimI: isFull ? 0.85 : 0.55,
      sunPos: [-10, 16, 12] as [number, number, number],
      exposure: isFull ? 1.08 : 1.04,
      charTint: '#eef0ff',
      nightK: isTokyo ? 0.35 : 0.15,
      faceTod: 'workshop' as const,
      practicals: [
        { color: '#f5d494', intensity: 3.6, distance: 9.5, position: [0, 1.65, -2.55] },
        { color: '#9c42dc', intensity: 3.2, distance: 8.5, position: [-1.4, 2.6, 2.1] },
        { color: '#e83892', intensity: 5.5, distance: 15, position: [-4.4, 4.8, 6.4] },
        { color: '#f2b88c', intensity: 4.4, distance: 11, position: [-6.8, 1.9, 5.7] },
        { color: '#d83824', intensity: 3.4, distance: 8.5, position: [3.2, 2.8, 5.4] },
      ] as PracticalLightSpec[],
    };
  }

  if (tod === 'golden') {
    return {
      bg: isFull ? '#e29f6b' : '#eab586',
      fog: isFull ? '#e29f6b' : '#eab586',
      sun: '#ffb96a',
      sunI: isFull ? 2.4 : 1.7,
      sky: '#ffdcb4',
      ground: '#4a3d52',
      hemiI: isFull ? 0.88 : 1.08,
      rim: '#7ea2f2',
      rimI: isFull ? 0.9 : 0.45,
      sunPos: [18, 9, 10] as [number, number, number],
      exposure: isFull ? 1.12 : 1.04,
      charTint: '#fff2e6',
      nightK: 0,
      faceTod: 'golden' as const,
      practicals: [] as PracticalLightSpec[],
    };
  }

  // 'day'
  return {
    bg: isFull ? '#7dbce6' : '#8ec8eb',
    fog: isFull ? '#96cbe8' : '#a4d3ed',
    sun: '#fff2d6',
    sunI: isFull ? 2.25 : 1.65,
    sky: '#d9f0ff',
    ground: '#5d7c7a',
    hemiI: isFull ? 0.9 : 1.12,
    rim: '#a6c8f5',
    rimI: isFull ? 0.78 : 0.4,
    sunPos: [14, 18, 12] as [number, number, number],
    exposure: isFull ? 1.1 : 1.02,
    charTint: '#fffdf9',
    nightK: 0,
    faceTod: 'day' as const,
    practicals: [] as PracticalLightSpec[],
  };
}

export function createStageBuilders() {
  const shadowTex = makeContactShadowTexture();
  return {
    shadowTex,
    buildCharacterGroup: (
      person: ParsedPerson,
      frame: number,
      camPos: THREE.Vector3,
      vel?: THREE.Vector3 | null,
      colorOverride?: string,
      opts?: {
        walkDist?: number;
        from?: { act: string; expr?: string };
        k?: number;
      },
    ) => {
      const payload = {
        ...person,
        ...(colorOverride ? { colorOverride } : {}),
        ...(opts?.walkDist !== undefined ? { walkDist: opts.walkDist } : {}),
        ...(opts?.from ? { from: opts.from, k: opts.k } : {}),
      } as unknown as ParsedPerson;
      const grp = isHose(person.who)
        ? buildHoseCharacter(payload as unknown as HosePersonP, frame, camPos, vel)
        : buildCharsFullCharacter(payload, frame, camPos, vel);
      grp.userData.editableId = `char:${person.who}`;
      grp.userData.editableName = person.who;
      grp.userData.editableKind = 'character';
      return grp;
    },
    buildVintageCar: (car: ParsedCar, isTokyo = false) =>
      buildStylizedVehicle(car, shadowTex, isTokyo),
    buildEnvironmentGroup: buildAllEnvironmentKits,
    dispose: () => {
      shadowTex.dispose();
    },
  };
}

export function disposeObject3D(obj: THREE.Object3D) {
  obj.traverse((child) => {
    const maybeReflector = child as THREE.Object3D & { dispose?: () => void };
    if (child.userData?.isPlanarReflector && typeof maybeReflector.dispose === 'function') {
      maybeReflector.dispose();
    }
    if (child instanceof THREE.Mesh || child instanceof THREE.LineSegments) {
      if (child.userData?.sharedAsset) return;
      child.geometry.dispose();
      const mats = Array.isArray(child.material)
        ? child.material
        : [child.material];
      for (const m of mats) {
        if (!m || m.userData?.sharedAsset) continue;
        const texKeys = ['map', 'emissiveMap', 'normalMap', 'roughnessMap', 'aoMap'] as const;
        for (const k of texKeys) {
          const tex = (m as unknown as Record<string, unknown>)[k];
          if (tex instanceof THREE.Texture && !tex.userData?.cachedRcMap) {
            tex.dispose();
          }
        }
        m.dispose();
      }
    }
  });
}

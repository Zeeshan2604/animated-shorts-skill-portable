// Exact port of studio/src/engine/chars_full/faceLight.ts (zero Remotion dependency for live browser viewport).
// Per-frame FACE LIGHT: renders each head + hat cut-out card as a softly lit ball in card space,
// with directional + form + chin falloff, directional shadow map sampling, and analytic hat-brim occlusion.
import * as THREE from 'three';
import type { SceneLightingConfig } from '../types/studio';
import { sunSphericalToCartesian } from './lightingPresets';

export type Tod = 'day' | 'golden' | 'workshop' | 'indoor';

const XV = (_k: string, def: number) => def;

type M3 = [number, number, number];

export const FACE_LIGHT: Record<
  Tod | 'night',
  {
    lit: M3;
    rim: M3;
    cast: M3;
    castRim: M3;
    shape: [number, number, number, number];
  }
> = {
  day: {
    lit: [1.02, 1.02, 0.92],
    rim: [0.68, 0.62, 0.6],
    cast: [0.78, 0.73, 0.71],
    castRim: [0.66, 0.6, 0.58],
    shape: [-0.7, 0.5, 0.5, 0.5],
  },
  golden: {
    lit: [1.018, 0.944, 0.864],
    rim: [0.74, 0.6, 0.56],
    cast: [0.76, 0.64, 0.6],
    castRim: [0.62, 0.5, 0.48],
    shape: [-0.45, 0.05, 0.5, 0.5],
  },
  workshop: {
    lit: [1.0, 0.96, 0.88],
    rim: [0.84, 0.74, 0.72],
    cast: [0.74, 0.66, 0.66],
    castRim: [0.6, 0.52, 0.55],
    shape: [-0.6, 0.35, 0.45, 0.5],
  },
  indoor: {
    lit: [1.02, 1.02, 0.92],
    rim: [0.68, 0.62, 0.6],
    cast: [0.78, 0.73, 0.71],
    castRim: [0.66, 0.6, 0.58],
    shape: [-0.7, 0.5, 0.5, 0.5],
  },
  night: {
    lit: [0.93, 0.92, 0.98],
    rim: [0.74, 0.72, 0.84],
    cast: [0.7, 0.68, 0.8],
    castRim: [0.6, 0.58, 0.72],
    shape: [-0.7, 0.5, 0.5, 0.5],
  },
};

const WORKSHOP_LAMP: M3 = [11.7, 2.3, -0.4];

const v3 = (a: M3) => new THREE.Vector3(...a);

export const FACE_U = {
  fSun: { value: new THREE.Vector3(0.57, 0.59, 0.56) },
  fLamp: { value: new THREE.Vector4(0, 0, 0, 0) },
  fLitMul: { value: new THREE.Vector3(1, 1, 1) },
  fRimMul: { value: v3(FACE_LIGHT.day.rim) },
  fCastMul: { value: v3(FACE_LIGHT.day.cast) },
  fCastRimMul: { value: v3(FACE_LIGHT.day.castRim) },
  fShape: { value: new THREE.Vector4(...FACE_LIGHT.day.shape) },
  fFormK: { value: 0.7 },
  fDirK: { value: 0.75 },
  fCastK: { value: 1 },
  fDbg: { value: 0 },
  fChinK: { value: 0.75 },
};

export const sunOffset = (sunOff: M3, sw = 0) =>
  new THREE.Vector3(
    (sunOff[0] + sw * 9) * XV('fsx', 1),
    (sunOff[1] - Math.abs(sw) * 3) * XV('fsy', 1),
    sunOff[2] * XV('fsz', 1),
  );

export function setFaceLight(tod: Tod, k = 0, sun?: THREE.Vector3) {
  if (sun) FACE_U.fSun.value.copy(sun).normalize();
  const a = FACE_LIGHT[tod] ?? FACE_LIGHT.day;
  const b = FACE_LIGHT.night;
  const L = (x: M3, y: M3) =>
    new THREE.Vector3(...x).lerp(new THREE.Vector3(...y), k);
  FACE_U.fLitMul.value.copy(L(a.lit, b.lit));
  FACE_U.fRimMul.value.copy(L(a.rim, b.rim));
  FACE_U.fCastMul.value.copy(L(a.cast, b.cast));
  FACE_U.fCastRimMul.value.copy(L(a.castRim, b.castRim));
  const s = a.shape;
  FACE_U.fShape.value.set(
    XV('fT0', s[0]),
    XV('fT1', s[1]),
    XV('fz', s[2]),
    XV('fbrim', s[3]),
  );
  FACE_U.fCastK.value = XV('fcast', tod === 'workshop' ? 0.5 : 1);
  FACE_U.fChinK.value = XV('fchin', 0.75);
  FACE_U.fFormK.value = XV('fform', 0.7);
  FACE_U.fDirK.value = XV('fdir', 0.75);
  FACE_U.fDbg.value = XV('fdbg', 0);
  if (tod === 'workshop') FACE_U.fLamp.value.set(...WORKSHOP_LAMP, 1);
  else FACE_U.fLamp.value.set(0, 0, 0, 0);
}

export function setFaceLightFromConfig(lighting: SceneLightingConfig) {
  const [sx, sy, sz] = sunSphericalToCartesian(
    lighting.sunAzimuth,
    lighting.sunElevation,
    18,
  );
  FACE_U.fSun.value.set(sx, sy, sz).normalize();

  const sunC = new THREE.Color(lighting.sunColor);
  const shRgb = lighting.shadowTintRgb ?? [0.96, 0.94, 1.05];
  const hiRgb = lighting.highlightTintRgb ?? [1.02, 1.0, 0.98];

  // Rick's Clips crisp directional half-lit shading: warm luminous key side vs cool violet/warm-brown shadow side
  const isDark =
    lighting.presetId === 'night_dark' || lighting.presetId === 'evening_dusk';
  const litR = Math.min(1.10, Math.max(0.84, (isDark ? 0.90 : 0.78) + sunC.r * 0.28) * hiRgb[0]);
  const litG = Math.min(1.06, Math.max(0.80, (isDark ? 0.84 : 0.78) + sunC.g * 0.26) * hiRgb[1]);
  const litB = Math.min(1.08, Math.max(0.76, (isDark ? 0.80 : 0.74) + sunC.b * 0.26) * hiRgb[2]);

  const rimBase = isDark ? 0.54 : 0.68;
  const castBase = isDark ? 0.56 : 0.72;
  const castRimBase = isDark ? 0.44 : 0.58;

  FACE_U.fLitMul.value.set(litR, litG, litB);
  FACE_U.fRimMul.value.set(
    rimBase * shRgb[0] * (isDark ? 0.92 : 1.0),
    rimBase * 0.90 * shRgb[1],
    rimBase * (isDark ? 1.18 : 0.98) * shRgb[2],
  );
  FACE_U.fCastMul.value.set(
    castBase * shRgb[0],
    castBase * 0.92 * shRgb[1],
    castBase * (isDark ? 1.14 : 0.98) * shRgb[2],
  );
  FACE_U.fCastRimMul.value.set(
    castRimBase * shRgb[0],
    castRimBase * 0.88 * shRgb[1],
    castRimBase * (isDark ? 1.16 : 0.98) * shRgb[2],
  );
  FACE_U.fShape.value.set(isDark ? -0.45 : -0.58, isDark ? 0.36 : 0.48, 0.44, 0.45);
  FACE_U.fCastK.value = Math.max(0.25, Math.min(1.0, lighting.shadowStrength));
  FACE_U.fChinK.value = 0.74;
  FACE_U.fFormK.value = isDark ? 0.74 : 0.68;
  FACE_U.fDirK.value = isDark ? 0.84 : 0.76;
  FACE_U.fDbg.value = 0;

  const activePractical = lighting.practicals?.find((p) => p.enabled && p.intensity > 0.6);
  if (activePractical && isDark) {
    FACE_U.fLamp.value.set(
      activePractical.pos[0],
      activePractical.pos[1],
      activePractical.pos[2],
      0.52,
    );
  } else {
    FACE_U.fLamp.value.set(0, 0, 0, 0);
  }
}

export function lightInCard(
  charPos: M3 | THREE.Vector3,
  cam: THREE.Vector3,
  dir = 1,
  roll = 0,
  sunW: THREE.Vector3 = FACE_U.fSun.value,
): THREE.Vector3 {
  const p = Array.isArray(charPos) ? new THREE.Vector3(...charPos) : charPos;
  const yaw = Math.atan2(cam.x - p.x, cam.z - p.z);
  const lw =
    FACE_U.fLamp.value.w > 0.5
      ? new THREE.Vector3(
          FACE_U.fLamp.value.x,
          FACE_U.fLamp.value.y,
          FACE_U.fLamp.value.z,
        )
          .sub(p)
          .normalize()
      : sunW.clone().normalize();
  let x = dir * (lw.x * Math.cos(yaw) - lw.z * Math.sin(yaw));
  let y = lw.y;
  const z = lw.x * Math.sin(yaw) + lw.z * Math.cos(yaw);
  if (roll) {
    const c = Math.cos(-roll);
    const s = Math.sin(-roll);
    [x, y] = [x * c - y * s, x * s + y * c];
  }
  return new THREE.Vector3(x, y, z);
}

export function faceShadeDir(
  charPos: M3 | THREE.Vector3,
  cam: THREE.Vector3,
  dir = 1,
  roll = 0,
): THREE.Vector3 {
  const l = lightInCard(charPos, cam, dir, roll);
  l.z = Math.max(l.z, FACE_U.fShape.value.z);
  return l.normalize();
}

export type FaceDims = {
  w: number;
  h: number;
  ax: number;
  ay: number;
  rx: number;
  ry: number;
  kind: 'head' | 'hat' | 'body';
  brim?: { y: number; R: number };
};

const VERT_PARS = /* glsl */ `
uniform vec3 premSunDir;
uniform vec4 fLamp;
varying vec3 vFL;
`;

const VERT_MAIN = /* glsl */ `
  {
    vec3 fwp = (modelMatrix * vec4(transformed, 1.0)).xyz;
    vec3 fLw = normalize(mix(premSunDir, normalize(fLamp.xyz - fwp), fLamp.w));
    vec3 fcX = normalize(modelMatrix[0].xyz), fcY = normalize(modelMatrix[1].xyz), fcZ = normalize(cross(modelMatrix[0].xyz, modelMatrix[1].xyz));
    if (dot(fcZ, normalize(modelMatrix[2].xyz)) < 0.0) fcZ = -fcZ;
    vFL = vec3(dot(fLw, fcX), dot(fLw, fcY), dot(fLw, fcZ));
  }
`;

const FRAG_PARS = /* glsl */ `
uniform vec3 fLitMul, fRimMul, fCastMul, fCastRimMul;
uniform vec4 fShape, fHead, fR, fBrim;
uniform float fCastK, fChinK, fDbg, fFormK, fDirK;
varying vec3 vFL;
`;

const FRAG_MAIN = /* glsl */ `
  {
    vec2 fcm = vec2(vMapUv.x * fHead.x - fHead.z, (1.0 - vMapUv.y) * fHead.y - fHead.w);
    vec2 fhu = vec2(fcm.x / fR.x, -fcm.y / fR.y);
    vec3 fL = normalize(vec3(vFL.xy, max(vFL.z, fShape.z)));
    vec3 fn;
    bool isBody = fR.z > 1.5;
    bool isHat = fR.z > 0.5 && fR.z < 1.5;
    if (!isBody && !isHat) {
      float r2 = dot(fhu, fhu);
      fn = r2 < 1.0 ? vec3(fhu, sqrt(1.0 - r2)) : normalize(vec3(fhu, 0.0));
    } else if (isHat) {
      float u = clamp(fhu.x / 1.45, -1.0, 1.0);
      fn = normalize(vec3(u, 0.45, sqrt(max(1.0 - u * u, 0.0))));
    } else {
      // Soft cylindrical torso normal for smooth gradient shadow falloff across clothes/body
      float u = clamp(fhu.x / 1.18, -1.0, 1.0);
      float v = clamp((fhu.y - 0.15) * 0.28, -0.35, 0.35);
      fn = normalize(vec3(u, v, sqrt(max(1.0 - u * u, 0.08))));
    }
    float fLit = 1.0 - fDirK * (1.0 - smoothstep(fShape.x, fShape.y, dot(fn, fL)));
    if (!isBody && !isHat) {
      float fr = length(fhu - vec2(fL.x, fL.y) * 0.22 - vec2(0.0, 0.12));
      fLit = min(fLit, 1.0 - fFormK * smoothstep(0.1, 0.9, fr));
    } else if (isBody) {
      // Subtle soft collar/head drop shadow + gentle vertical gradient down torso
      float neckShade = smoothstep(0.55, 1.05, fhu.y);
      float hemFade = smoothstep(-1.15, -0.35, fhu.y);
      fLit = mix(fLit * 0.88, fLit, hemFade);
      fLit *= (1.0 - 0.16 * neckShade);
    }
    fLit = max(fLit, isBody ? 0.32 : 0.36);
    if (!isBody && !isHat) fLit = min(fLit, 1.0 - fChinK * (1.0 - smoothstep(-1.0, -0.05, fn.y)));
    float fVis = 1.0;
    #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
      DirectionalLightShadow fds = directionalLightShadows[ 0 ];
      fVis = getShadow( directionalShadowMap[ 0 ], fds.shadowMapSize, fds.shadowIntensity, fds.shadowBias, fds.shadowRadius, vDirectionalShadowCoord[ 0 ] );
    #endif
    fVis = mix(1.0, fVis, fCastK);
    float fOcc = 0.0;
    if (fBrim.z > 0.5 && !isBody && !isHat && fhu.y < fBrim.x && fL.y > 0.05) {
      float r2 = dot(fhu, fhu), fz = sqrt(max(1.0 - r2, 0.0));
      float t = (fBrim.x - fhu.y) / fL.y;
      vec2 fh = vec2(fhu.x + t * fL.x, fz + t * fL.z);
      float pen = 0.06 + 0.22 * t;
      fOcc = 1.0 - smoothstep(fBrim.y - pen, fBrim.y + pen * 0.5, length(fh));
    }
    float fAO = 0.0;
    if (fBrim.z > 0.5 && !isBody && !isHat) fAO = 1.0 - smoothstep(0.12, 0.55, fBrim.x - fhu.y);
    float fSun = fVis * (1.0 - fOcc * fShape.w) * (1.0 - fAO * fBrim.w);
    vec3 fInSun = mix(fRimMul, fLitMul, fLit), fInShade = mix(fCastRimMul, fCastMul, fLit);
    outgoingLight = diffuseColor.rgb * mix(fInShade, fInSun, fSun);
    if (fDbg > 0.5) outgoingLight = fDbg > 1.5 ? normalize(vFL) * 0.5 + 0.5 : vec3(fVis, 1.0 - fOcc, fLit);
    #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
      if (fDbg > 2.5) outgoingLight = fract(vDirectionalShadowCoord[ 0 ].xyz * vec3(20.0, 20.0, 50.0));
    #endif
  }
`;

export function faceMaterial(
  map: THREE.Texture,
  d: FaceDims,
  toneMapped: boolean,
): THREE.MeshLambertMaterial {
  const m = new THREE.MeshLambertMaterial({
    map,
    alphaTest: 0.5,
    alphaToCoverage: true,
    side: THREE.DoubleSide,
    toneMapped,
  });
  const kindCode = d.kind === 'body' ? 2 : d.kind === 'hat' ? 1 : 0;
  const own = {
    fHead: { value: new THREE.Vector4(d.w, d.h, d.ax, d.ay) },
    fR: { value: new THREE.Vector4(d.rx, d.ry, kindCode, 0) },
    fBrim: {
      value: new THREE.Vector4(
        d.brim?.y ?? 0,
        d.brim?.R ?? 0,
        d.brim ? 1 : 0,
        XV('fao', 0.3),
      ),
    },
  };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, own, {
      premSunDir: FACE_U.fSun,
      fLamp: FACE_U.fLamp,
      fLitMul: FACE_U.fLitMul,
      fRimMul: FACE_U.fRimMul,
      fCastMul: FACE_U.fCastMul,
      fCastRimMul: FACE_U.fCastRimMul,
      fShape: FACE_U.fShape,
      fCastK: FACE_U.fCastK,
      fChinK: FACE_U.fChinK,
      fFormK: FACE_U.fFormK,
      fDirK: FACE_U.fDirK,
      fDbg: FACE_U.fDbg,
    });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\n' + VERT_PARS)
      .replace('#include <project_vertex>', '#include <project_vertex>\n' + VERT_MAIN);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + FRAG_PARS)
      .replace('#include <opaque_fragment>', FRAG_MAIN + '\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'faceLight2';
  return m;
}

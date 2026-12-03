// RC2 light layer (opt-in: a video's set.tsx exports LIGHT = 'rc'). Matched to the 6 reference shorts (work/reference, light_stats.py).
// Daylight targets (ref5 railroad + ref2 office, medians of frames every 2 s, 540x960, caption band masked):
//   luma mean 0.47-0.57, std 0.195-0.20, p1 0.07-0.10 (no crushed blacks, <0.1 % below 3 %), p95 0.735-0.79, p99 0.86-0.94
//   saturation 0.41-0.49 (HSV mean), chroma 0.25-0.31, bloom halo +0.03..+0.06, vignette 0.81-0.84 (edge/centre luma)
//   shadows purple-magenta (R ~ B > G, e.g. 0.27/0.13/0.17), highlights warm cream-pink (0.87/0.78/0.85)
// Materials (reference look = soft physically-based shading + ink outlines, NOT a hard toon ramp):
//   metal: metalness 1, roughness 0.22-0.32, sharp specular streak + sky reflection   | painted metal: 0.05 / 0.36 + clearcoat
//   plastic: 0 / 0.38-0.45, soft round highlight | glossy rubber/cord: 0 / 0.5 | glass: 0 / 0.05, env reflection
//   wood (painted door): 0 / 0.5 | wall/siding: 0 / 0.85 | roof shingles: 0 / 0.9 | concrete/asphalt: 0 / 0.92-0.95
//   grass/foliage: 0 / 0.95 (no visible spec) | fabric (characters): flat cut-outs, scene tint only
import React, {useEffect, useMemo} from 'react';
import * as THREE from 'three';
import {useThree, useFrame} from '@react-three/fiber';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {ShaderPass} from 'three/examples/jsm/postprocessing/ShaderPass.js';
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js';
import {rcMaps, type MapKind} from './rcmaps';

export type RcKind = 'metal' | 'brass' | 'paintMetal' | 'plastic' | 'rubber' | 'glass' | 'wood' | 'paint' | 'wall' | 'roof' | 'brick' | 'concrete' | 'asphalt' | 'grass' | 'foliage' | 'can';
export const RC_MAT: Record<RcKind, {r: number; m: number; cc?: number; ccr?: number; env?: number}> = {
  metal: {r: 0.24, m: 1, env: 1.0}, brass: {r: 0.3, m: 1, env: 1.0}, can: {r: 0.3, m: 0.55, env: 0.9},
  paintMetal: {r: 0.36, m: 0.05, cc: 0.6, ccr: 0.18, env: 0.7}, plastic: {r: 0.42, m: 0, env: 0.5}, rubber: {r: 0.5, m: 0, env: 0.4},
  glass: {r: 0.05, m: 0, env: 1.0}, wood: {r: 0.5, m: 0, cc: 0.3, ccr: 0.3, env: 0.5}, paint: {r: 0.7, m: 0, env: 0.35},
  wall: {r: 0.85, m: 0, env: 0.3}, roof: {r: 0.9, m: 0, env: 0.25}, brick: {r: 0.88, m: 0, env: 0.25},
  concrete: {r: 0.92, m: 0, env: 0.25}, asphalt: {r: 0.95, m: 0, env: 0.2}, grass: {r: 0.95, m: 0, env: 0.2}, foliage: {r: 0.95, m: 0, env: 0.2},
};
/** kits that build their materials with rcMat (false = original toon ramp) */
export const RC_KITS = {suburb: true};
/** physically-based material of a reference class; params = the toon params it replaces (map, color, vertexColors, emissive...) */
export function rcMat(kind: RcKind, o: THREE.MeshPhysicalMaterialParameters = {}, maps?: RcMapOpt) {
  const k = RC_MAT[kind];
  const m = new THREE.MeshPhysicalMaterial({...o, roughness: k.r, metalness: k.m, clearcoat: k.cc ?? 0, clearcoatRoughness: k.ccr ?? 0, envMapIntensity: k.env ?? 0.5});
  if (maps) {   // RC3: normal + roughness + AO (+ detail diffuse unless the kit paints its own map) - geometry must carry UVs
    const M = rcMaps(maps.k, maps.src), ns = maps.normal ?? 1;
    m.normalMap = M.normalMap; m.normalScale.set(ns, ns); m.roughnessMap = M.roughnessMap; m.roughness = Math.min(1, k.r / M.roughMean);
    m.aoMap = M.aoMap; m.aoMapIntensity = maps.ao ?? 0.85;
    if (M.map && (maps.diffuse || !o.map)) m.map = M.map;
  }
  return m;
}
/** RC3 map options: k = surface class, src = kit canvas the relief follows, diffuse = replace the kit map, normal / ao = strengths */
export type RcMapOpt = {k: MapKind; src?: HTMLCanvasElement; diffuse?: boolean; normal?: number; ao?: number};

/** light rig: warm key sun (~40 deg up, front-side), lilac sky + rose ground bounce -> purple-magenta shadows, no grey ambient */
export const RC_LIGHT = {sun: '#ffe8d8', sunI: 2.8, sunOff: [8, 9, 7] as [number, number, number], sky: '#a9a4ea', ground: '#d99a86', hemiI: 1.25, shadowI: 0.82};

/** sky environment for reflections: blue zenith -> pink-cream haze at the horizon -> warm ground */
export function skyEnv(gl: THREE.WebGLRenderer) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d')!;
  const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#3f78d8'); gr.addColorStop(0.32, '#86b4f0'); gr.addColorStop(0.49, '#f6dcd2'); gr.addColorStop(0.52, '#b9a48e'); gr.addColorStop(1, '#6f6a58');
  g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
  g.fillStyle = 'rgba(255,250,240,.9)'; g.beginPath(); g.arc(120, 70, 16, 0, 7); g.fill();   // sun disc -> specular glint on metal
  const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace;
  const pm = new THREE.PMREMGenerator(gl), env = pm.fromEquirectangular(t).texture; pm.dispose(); t.dispose(); return env;
}

/** shadow box centre snapped to whole shadow texels in light space (40 m / 2048 px), so a moving camera anchor does not
 *  slide the texel grid every frame (that made shadow edges crawl on the machine's inner window wall) */
const SH_TEXEL = 40 / 2048;
function snapShadow(x: number, z: number) {
  const f = new THREE.Vector3(...RC_LIGHT.sunOff).normalize().negate(), r = new THREE.Vector3().crossVectors(f, new THREE.Vector3(0, 1, 0)).normalize();
  const u = new THREE.Vector3().crossVectors(r, f), a = new THREE.Vector3(x, 0, z), q = (v: number) => Math.round(v / SH_TEXEL) * SH_TEXEL;
  return r.multiplyScalar(q(a.dot(r))).addScaledVector(u, q(a.dot(u))).addScaledVector(f, a.dot(f));
}

export const RcLights: React.FC<{at: THREE.Vector3}> = ({at}) => {
  const L = RC_LIGHT, target = useMemo(() => new THREE.Object3D(), []), {gl, scene} = useThree();
  // set during render, not in an effect: the first frame of a still / of each parallel render tab must already have the env + renderer state
  const env = useMemo(() => skyEnv(gl), [gl]);
  if (scene.environment !== env) scene.environment = env;
  if (gl.toneMapping !== THREE.NoToneMapping || gl.shadowMap.type !== THREE.PCFShadowMap) {
    gl.toneMapping = THREE.NoToneMapping; gl.shadowMap.type = THREE.PCFShadowMap; gl.shadowMap.needsUpdate = true; }
  const c = snapShadow(at.x, at.z);
  target.position.copy(c);
  return (<>
    <primitive object={target} />
    <hemisphereLight args={[L.sky, L.ground, L.hemiI]} />
    <directionalLight position={[c.x + L.sunOff[0], c.y + L.sunOff[1], c.z + L.sunOff[2]]} target={target} intensity={L.sunI} color={L.sun} castShadow
      shadow-mapSize={[2048, 2048]} shadow-camera-left={-20} shadow-camera-right={20} shadow-camera-top={20} shadow-camera-bottom={-20}
      shadow-bias={-0.0004} shadow-normalBias={0.02} shadow-radius={4} shadow-intensity={L.shadowI} />
  </>);
};

/** display-space grade: saturation, split tone (shadows purple-magenta, highlights warm cream), lifted purple blacks, white kept at
 *  0.985 (reference daylight faces 0.99/0.97/0.96), vignette. Contrast drops through the lift only, highlights through the scene light. */
// v3 measured: p1 0.152 p5 0.25 (too lifted), sat 0.354 chroma 0.204 (low), shadows grey-lilac, highlights yellow, vignette 0.79 -> v4 values
export const RC_GRADE = {lift: [0.03, 0.012, 0.042], white: 0.985, sat: 1.55, shTint: [1.12, 0.8, 1.12], hiTint: [1.0, 0.975, 1.0], vig: 0.13, sharp: 0.35};   // vignette v4 0.802 (0.15), v5 0.847 (0.11) -> 0.13
const GradeShader = {
  uniforms: {tDiffuse: {value: null}, lift: {value: new THREE.Vector3()}, white: {value: 1}, sat: {value: 1},
    shTint: {value: new THREE.Vector3(1, 1, 1)}, hiTint: {value: new THREE.Vector3(1, 1, 1)}, vig: {value: 0}, aspect: {value: 0.5625},
    sharp: {value: 0}, texel: {value: new THREE.Vector2(1 / 540, 1 / 960)}},
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform vec3 lift, shTint, hiTint; uniform float white, sat, vig, aspect, sharp; uniform vec2 texel; varying vec2 vUv;
    float lum(vec3 c){ return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
    void main(){
      vec3 c0 = texture2D(tDiffuse, vUv).rgb;
      vec3 nb = texture2D(tDiffuse, vUv + vec2(texel.x, 0.0)).rgb + texture2D(tDiffuse, vUv - vec2(texel.x, 0.0)).rgb
              + texture2D(tDiffuse, vUv + vec2(0.0, texel.y)).rgb + texture2D(tDiffuse, vUv - vec2(0.0, texel.y)).rgb;
      vec3 c = clamp(c0 + sharp * (c0 - nb * 0.25), 0.0, 1.0);        // light unsharp mask (reference edges are crisp)
      float l = lum(c);
      c = clamp(mix(vec3(l), c, sat), 0.0, 1.0);                       // saturation (display space)
      c *= mix(hiTint, shTint, smoothstep(0.55, 0.05, l));             // split tone
      c = lift + c * (white - lift);                                    // lifted blacks (p1 ~ 0.09), white 0.985
      vec2 q = (vUv - 0.5) * vec2(2.0, 2.0 / aspect) * vec2(1.0, aspect);
      c *= 1.0 - vig * smoothstep(0.5, 1.35, length(q));                // vignette (edge/centre ~0.82)
      gl_FragColor = vec4(c, 1.0);
    }`,
};
export const RC_BLOOM = {strength: 0.5, radius: 0.6, threshold: 0.97};   // v3 halo 0.000, v5 +0.018 (target +0.03..0.05); faces (0.955 linear) stay below the threshold

/** per-video overrides of RC_GRADE / RC_BLOOM / RC lighting (opt-in: set.tsx exports RC_TUNE); unset keys keep the engine values */
export type RcTune = {
  grade?: Partial<typeof RC_GRADE>;
  bloom?: Partial<typeof RC_BLOOM>;
  light?: {fillScale?: number; sunScale?: number; shadowRadius?: number; shadowI?: number; aoStrength?: number};
};

/** Thin-lens 2-pass DOF gather + near-foreground bleed (matches Rick's Clips reference depth report):
 *  Pass 1 gathers pixels at/behind subject while preventing background bleed over crisp silhouettes.
 *  Pass 2 gathers near-foreground objects (d < focus) so they softly feather over the floor/subject behind them. */
const LensBlurShader = {
  uniforms: {
    tDiffuse: {value: null},
    tDepth: {value: null},
    texelSize: {value: new THREE.Vector2(1 / 1080, 1 / 1920)},
    cameraNear: {value: 0.05},
    cameraFar: {value: 450},
    focus: {value: 5.0},
    cInf: {value: 0.0},
    nearScale: {value: 1.35},
    maxCoC: {value: 24.0},
    pxScale: {value: 1.0},
    whipBlur: {value: 0.0},
  },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `
    uniform sampler2D tDiffuse, tDepth;
    uniform vec2 texelSize;
    uniform float cameraNear, cameraFar, focus, cInf, nearScale, maxCoC, pxScale, whipBlur;
    varying vec2 vUv;

    #define TAPS 48
    #define NEAR_TAPS 24
    #define GOLDEN 2.39996323

    float distAt(vec2 uv) {
      float d = texture2D(tDepth, clamp(uv, 0.0, 1.0)).x;
      return (cameraNear * cameraFar) / max(1e-4, cameraFar - (cameraFar - cameraNear) * d);
    }

    float cocAt(float d) {
      float c = (cInf * pxScale) * (1.0 - focus / max(d, 1e-3));
      if (c < 0.0) c *= nearScale;
      float m = maxCoC * pxScale;
      return clamp(c, -m, m);
    }

    float hash12(vec2 p) {
      return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
    }

    void main() {
      vec4 base = texture2D(tDiffuse, vUv);
      float cScaled = cInf * pxScale;
      float wBlur = whipBlur * pxScale;

      if (cScaled < 0.25 && wBlur < 0.25) {
        gl_FragColor = base;
        return;
      }

      vec3 col = base.rgb;
      if (cScaled >= 0.25) {
        float d0 = distAt(vUv);
        float r0 = abs(cocAt(d0));
        float rot = hash12(gl_FragCoord.xy) * 6.2831853;
        vec3 acc = base.rgb;
        float wsum = 1.0;

        if (r0 > 0.4) {
          for (int i = 0; i < TAPS; i++) {
            float rr = sqrt((float(i) + 0.5) / float(TAPS)) * r0;
            float a = float(i) * GOLDEN + rot;
            vec2 suv = clamp(vUv + vec2(cos(a), sin(a)) * rr * texelSize, 0.0, 1.0);
            float ds = distAt(suv);
            float rs = abs(cocAt(ds));
            if (ds > d0) rs = min(rs, r0);
            float w = clamp(rs - rr + 0.5, 0.0, 1.0);
            acc += texture2D(tDiffuse, suv).rgb * w;
            wsum += w;
          }
        }
        col = acc / wsum;

        float mCoC = maxCoC * pxScale;
        vec3 fg = vec3(0.0);
        float fw = 0.0, cov = 0.0;
        for (int i = 0; i < NEAR_TAPS; i++) {
          float rr = sqrt((float(i) + 0.5) / float(NEAR_TAPS)) * mCoC;
          if (rr <= r0) continue;
          float a = float(i) * GOLDEN + rot + 1.0;
          vec2 suv = clamp(vUv + vec2(cos(a), sin(a)) * rr * texelSize, 0.0, 1.0);
          float ds = distAt(suv);
          if (ds >= d0 * 0.96) continue;
          float rs = abs(cocAt(ds));
          float w = clamp(rs - rr + 0.5, 0.0, 1.0);
          fg += texture2D(tDiffuse, suv).rgb * w;
          fw += w;
          cov += w * (mCoC * mCoC) / max(rs * rs, 1.0);
        }
        if (fw > 0.0) col = mix(col, fg / fw, clamp(cov / float(NEAR_TAPS), 0.0, 1.0));
      }

      if (wBlur >= 0.25) {
        vec3 macc = col;
        for (int k = -4; k <= 4; k++) {
          if (k == 0) continue;
          vec2 suv = clamp(vUv + vec2(float(k) * 0.25 * wBlur * texelSize.x, 0.0), 0.0, 1.0);
          macc += texture2D(tDiffuse, suv).rgb;
        }
        col = macc / 9.0;
      }

      gl_FragColor = vec4(col, base.a);
    }
  `,
};

export type RcCamInfo = {focus: number; cInf: number; blur?: number};

/** post chain: render -> thin-lens DOF + whip blur (linear HDR) -> bloom (linear HDR) -> output (sRGB) -> grade -> screen. */
export const RcPost: React.FC<{tune?: RcTune; cam?: RcCamInfo}> = ({tune, cam}) => {
  const {gl, scene, camera, size} = useThree();
  const camRef = React.useRef(cam);
  camRef.current = cam;
  const res = useMemo(() => {
    const dpr = gl.getPixelRatio();
    const rw = Math.max(1, Math.round(size.width * dpr));
    const rh = Math.max(1, Math.round(size.height * dpr));
    const depthTex = new THREE.DepthTexture(rw, rh, THREE.UnsignedIntType);
    depthTex.minFilter = THREE.NearestFilter;
    depthTex.magFilter = THREE.NearestFilter;
    const depthRT = new THREE.WebGLRenderTarget(rw, rh, {
      depthTexture: depthTex,
      depthBuffer: true,
      stencilBuffer: false,
      samples: 0,
    });

    const ec = new EffectComposer(gl, new THREE.WebGLRenderTarget(size.width, size.height, {type: THREE.HalfFloatType, samples: 4}));
    ec.setPixelRatio(dpr);
    ec.setSize(size.width, size.height);
    ec.addPass(new RenderPass(scene, camera));

    const lp = new ShaderPass(LensBlurShader);
    const lu = lp.uniforms as any;
    lu.tDepth.value = depthTex;
    lu.texelSize.value.set(1 / rw, 1 / rh);
    lu.pxScale.value = rh / 1920;
    ec.addPass(lp);

    const BL = {...RC_BLOOM, ...tune?.bloom};
    ec.addPass(new UnrealBloomPass(new THREE.Vector2(size.width, size.height), BL.strength, BL.radius, BL.threshold));
    ec.addPass(new OutputPass());
    const gp = new ShaderPass(GradeShader),
      G = {...RC_GRADE, ...tune?.grade},
      u = gp.uniforms as any;
    u.lift.value.set(...G.lift);
    u.white.value = G.white;
    u.sat.value = G.sat;
    u.shTint.value.set(...G.shTint);
    u.hiTint.value.set(...G.hiTint);
    u.vig.value = G.vig;
    u.aspect.value = size.width / size.height;
    u.sharp.value = G.sharp;
    u.texel.value.set(1 / rw, 1 / rh);
    ec.addPass(gp);
    return {ec, depthRT, lp};
  }, [gl, scene, camera, size.width, size.height, tune]);

  useEffect(() => () => {
    res.ec.dispose();
    res.depthRT.dispose();
  }, [res]);

  useFrame(() => {
    const c = camRef.current;
    const lu = res.lp.uniforms as any;
    const pc = camera as THREE.PerspectiveCamera;
    lu.cameraNear.value = pc.near || 0.05;
    lu.cameraFar.value = pc.far || 450;
    lu.focus.value = c?.focus ?? 5.0;
    lu.cInf.value = c?.cInf ?? 0.0;
    lu.whipBlur.value = c?.blur ?? 0.0;

    if ((c?.cInf ?? 0) >= 0.25) {
      const prevRT = gl.getRenderTarget();
      gl.setRenderTarget(res.depthRT);
      gl.clear(true, true, false);
      gl.render(scene, camera);
      gl.setRenderTarget(prevRT);
    }
    res.ec.render();
  }, 1);
  return null;
};

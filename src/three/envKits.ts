import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import type { TodName } from '../types/studio';
import { NOINK } from './characterRig';
import { applyRickInkOutlines } from './rickOutlines';
import {
  applyMetricWorldUVs,
  ensureMetricUVsOnGroup,
  rcMaps,
  rcMat,
  type RcMatKind,
} from './rcMaps';
import { buildMallAtmHeistSet } from './mallAtmKit';

/**
 * Custom Rick's Clips wet-pavement planar Reflector shader:
 * vertically blurred 5-tap neon sheen (matches extracted FloorVertReflRatio = 1.43),
 * translucent wet indigo tint, and luminous highlight boost over road/sidewalk/alley geometry.
 */
const WET_PAVEMENT_REFLECTOR_SHADER = {
  name: 'WetPavementReflectorShader',
  uniforms: {
    color: { value: new THREE.Color('#283668') },
    tDiffuse: { value: null as THREE.Texture | null },
    textureMatrix: { value: new THREE.Matrix4() },
  },
  vertexShader: /* glsl */ `
    uniform mat4 textureMatrix;
    varying vec4 vUv;
    varying vec3 vWorldPos;
    void main() {
      vUv = textureMatrix * vec4(position, 1.0);
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vWorldPos = wp.xyz;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `,
  fragmentShader: /* glsl */ `
    uniform vec3 color;
    uniform sampler2D tDiffuse;
    varying vec4 vUv;
    varying vec3 vWorldPos;

    void main() {
      vec2 proj = vUv.xy / max(vUv.w, 0.0001);
      // Gentle puddle ripple perturbation so wet asphalt reflects organically
      float rip = sin(vWorldPos.x * 2.2 + vWorldPos.z * 1.6) * 0.0044
                + cos(vWorldPos.x * 4.6 - vWorldPos.z * 3.3) * 0.0024;
      // 5-tap vertical wet-sheen blur matching Rick's Clips rain-slicked asphalt (FloorVertReflRatio = 1.43)
      vec3 c0 = texture2D(tDiffuse, proj + vec2(rip, -0.024)).rgb;
      vec3 c1 = texture2D(tDiffuse, proj + vec2(-rip * 0.6, -0.011)).rgb;
      vec3 c2 = texture2D(tDiffuse, proj + vec2(rip * 0.4, 0.0)).rgb;
      vec3 c3 = texture2D(tDiffuse, proj + vec2(-rip * 0.5, 0.012)).rgb;
      vec3 c4 = texture2D(tDiffuse, proj + vec2(rip * 0.7, 0.025)).rgb;
      vec3 refl = c0 * 0.16 + c1 * 0.22 + c2 * 0.24 + c3 * 0.22 + c4 * 0.16;

      float lum = dot(refl, vec3(0.2126, 0.7152, 0.0722));
      // Blend indigo wet-pavement base with vibrant reflected neon & doorway highlights
      vec3 wetCol = mix(color * 0.58 + refl * 0.62, refl * 1.12, smoothstep(0.16, 0.78, lum));

      // Subtle puddle glossiness patchiness
      float puddle = 0.5 + 0.5 * sin(vWorldPos.x * 0.55 + 0.6) * cos(vWorldPos.z * 0.48 - 0.3);
      float alpha = clamp(0.32 + 0.22 * puddle + smoothstep(0.18, 0.85, lum) * 0.30, 0.24, 0.76);

      // Soft edge fade near reflector perimeter
      float edgeX = 1.0 - smoothstep(13.5, 16.5, abs(vWorldPos.x + 1.0));
      float edgeZ = 1.0 - smoothstep(16.5, 19.2, vWorldPos.z);
      alpha *= edgeX * edgeZ;

      gl_FragColor = vec4(wetCol, alpha);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `,
};

function createWetPavementReflector(width: number, height: number): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(width, height);
  const reflector = new Reflector(geo, {
    color: 0x263566,
    textureWidth: 512,
    textureHeight: 512,
    clipBias: 0.004,
    multisample: 0,
    shader: WET_PAVEMENT_REFLECTOR_SHADER,
  });
  reflector.camera.layers.enable(NOINK);
  const mat = reflector.material as THREE.ShaderMaterial;
  mat.transparent = true;
  mat.depthWrite = false;
  reflector.renderOrder = 2;
  reflector.userData.isPlanarReflector = true;
  reflector.userData.outdoorOnlyReflector = true;
  reflector.userData.noOutline = true;
  reflector.raycast = () => {};
  return reflector;
}

function tagEditable<T extends THREE.Object3D>(
  obj: T,
  id: string,
  name: string,
  kind: 'prop' | 'architecture' | 'lighting',
  materialClass: RcMatKind,
): T {
  obj.userData.editableId = id;
  obj.userData.editableName = name;
  obj.userData.editableKind = kind;
  obj.userData.materialClass = materialClass;
  return obj;
}

// ---------- Procedural High-Craft Canvas Textures ----------

function makeGlowSpriteTexture(hexColor: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d')!;
  const col = new THREE.Color(hexColor);
  const r = Math.round(col.r * 255);
  const gr = Math.round(col.g * 255);
  const b = Math.round(col.b * 255);
  const rad = g.createRadialGradient(64, 64, 2, 64, 64, 62);
  rad.addColorStop(0, `rgba(${r},${gr},${b},0.85)`);
  rad.addColorStop(0.35, `rgba(${r},${gr},${b},0.35)`);
  rad.addColorStop(1, `rgba(${r},${gr},${b},0)`);
  g.fillStyle = rad;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeWetNeonAsphaltTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const g = c.getContext('2d')!;

  // Deep glossy indigo-charcoal wet street base
  const base = g.createLinearGradient(0, 0, 0, 512);
  base.addColorStop(0, '#14192c');
  base.addColorStop(0.5, '#19223a');
  base.addColorStop(1, '#12182b');
  g.fillStyle = base;
  g.fillRect(0, 0, 1024, 512);

  // Subtle wet puddle patches
  for (let i = 0; i < 45; i++) {
    const px = ((i * 197) % 980) + 20;
    const py = ((i * 113) % 460) + 26;
    const rad = g.createRadialGradient(px, py, 8, px, py, 95);
    rad.addColorStop(0, 'rgba(115, 165, 245, 0.10)');
    rad.addColorStop(1, 'rgba(20, 28, 52, 0)');
    g.fillStyle = rad;
    g.fillRect(px - 100, py - 100, 200, 200);
  }

  // Soft feathered wet neon reflection pools (no hard-edged stripes)
  const streaks = [
    { x: 180, rx: 75, col: 'rgba(255, 66, 175, 0.28)' },
    { x: 290, rx: 60, col: 'rgba(255, 210, 92, 0.22)' },
    { x: 410, rx: 85, col: 'rgba(60, 210, 255, 0.26)' },
    { x: 560, rx: 95, col: 'rgba(255, 184, 110, 0.22)' },
    { x: 700, rx: 75, col: 'rgba(255, 76, 165, 0.28)' },
    { x: 840, rx: 80, col: 'rgba(84, 215, 255, 0.24)' },
  ];
  for (const s of streaks) {
    g.save();
    g.translate(s.x, 220);
    g.scale(1, 2.6);
    const rg = g.createRadialGradient(0, 0, 4, 0, 0, s.rx);
    rg.addColorStop(0, s.col);
    rg.addColorStop(0.55, s.col.replace(/0\.\d+/, '0.10'));
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rg;
    g.beginPath();
    g.arc(0, 0, s.rx, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }

  // Crisp street lane dashes & crosswalk hints
  g.fillStyle = 'rgba(232, 238, 255, 0.28)';
  for (let x = 24; x < 1024; x += 128) {
    g.fillRect(x, 250, 62, 10);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(3, 1);
  tex.anisotropy = maxAniso;
  return tex;
}

function makeConcretePanelTexture(baseHex: string, maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const g = c.getContext('2d')!;
  g.fillStyle = baseHex;
  g.fillRect(0, 0, 512, 512);

  // Clean Rick's Clips stylized architectural panel lines (subtle & smooth, never muddy/gritty)
  g.strokeStyle = 'rgba(20, 14, 34, 0.16)';
  g.lineWidth = 2;
  for (let y = 0; y <= 512; y += 128) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(512, y);
    g.stroke();
  }
  for (let x = 0; x <= 512; x += 256) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, 512);
    g.stroke();
  }
  // Soft vertical atmospheric wash near base
  const grime = g.createLinearGradient(0, 390, 0, 512);
  grime.addColorStop(0, 'rgba(14,12,30,0)');
  grime.addColorStop(1, 'rgba(14,12,30,0.22)');
  g.fillStyle = grime;
  g.fillRect(0, 390, 512, 122);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.anisotropy = maxAniso;
  return tex;
}

function makeCrimsonDiamondCarpetTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d')!;
  // Exact extracted Ref 02 / 04 crimson carpet base (#4c1112)
  g.fillStyle = '#4c1112';
  g.fillRect(0, 0, 256, 256);

  const sz = 64;
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      const cx = x * sz + sz / 2;
      const cy = y * sz + sz / 2;
      // Warm gold diamond lattice border
      g.strokeStyle = '#d49a4c';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(cx, cy - 27);
      g.lineTo(cx + 27, cy);
      g.lineTo(cx, cy + 27);
      g.lineTo(cx - 27, cy);
      g.closePath();
      g.stroke();

      // Inner rich velvet diamond
      g.fillStyle = '#360a0d';
      g.beginPath();
      g.moveTo(cx, cy - 19);
      g.lineTo(cx + 19, cy);
      g.lineTo(cx, cy + 19);
      g.lineTo(cx - 19, cy);
      g.closePath();
      g.fill();

      // Center gold rosette dot
      g.fillStyle = '#eab45e';
      g.beginPath();
      g.arc(cx, cy, 4.5, 0, Math.PI * 2);
      g.fill();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 12);
  tex.anisotropy = maxAniso;
  return tex;
}

function makeNeonSignTexture(params: {
  width?: number;
  height?: number;
  bg: string;
  border: string;
  lines: Array<{ text: string; color: string; size: number; y: number }>;
  arrowDown?: boolean;
  maxAniso: number;
}): THREE.CanvasTexture {
  const w = params.width ?? 256;
  const h = params.height ?? 768;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;

  g.fillStyle = params.bg;
  g.fillRect(0, 0, w, h);

  // Double glowing neon frame
  g.strokeStyle = params.border;
  g.lineWidth = 14;
  g.strokeRect(10, 10, w - 20, h - 20);
  g.strokeStyle = '#ffffff';
  g.lineWidth = 3;
  g.strokeRect(18, 18, w - 36, h - 36);

  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (const l of params.lines) {
    g.font = `900 ${l.size}px "Plus Jakarta Sans", sans-serif`;
    g.fillStyle = l.color;
    g.fillText(l.text, w / 2, l.y);
  }

  if (params.arrowDown) {
    g.fillStyle = '#ffe552';
    g.strokeStyle = '#ffffff';
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(w * 0.34, h * 0.72);
    g.lineTo(w * 0.66, h * 0.72);
    g.lineTo(w * 0.66, h * 0.83);
    g.lineTo(w * 0.82, h * 0.83);
    g.lineTo(w * 0.5, h * 0.94);
    g.lineTo(w * 0.18, h * 0.83);
    g.lineTo(w * 0.34, h * 0.83);
    g.closePath();
    g.fill();
    g.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = params.maxAniso;
  return tex;
}

function makePachinkoScreenTexture(variant: '777' | 'ocean' | 'gold', maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 384;
  const g = c.getContext('2d')!;

  if (variant === '777') {
    const gr = g.createLinearGradient(0, 0, 0, 384);
    gr.addColorStop(0, '#ff9a2e');
    gr.addColorStop(0.5, '#ffdf6b');
    gr.addColorStop(1, '#e8681c');
    g.fillStyle = gr;
    g.fillRect(0, 0, 256, 384);
    // Jackpot reels frame
    g.fillStyle = '#fff9df';
    g.fillRect(20, 96, 216, 152);
    g.strokeStyle = '#a83414';
    g.lineWidth = 8;
    g.strokeRect(20, 96, 216, 152);
    g.fillStyle = '#e02820';
    g.font = '900 94px "Plus Jakarta Sans", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('777', 128, 174);
  } else if (variant === 'ocean') {
    const gr = g.createLinearGradient(0, 0, 0, 384);
    gr.addColorStop(0, '#1e6cd8');
    gr.addColorStop(0.55, '#3cbef5');
    gr.addColorStop(1, '#123d8a');
    g.fillStyle = gr;
    g.fillRect(0, 0, 256, 384);
    g.fillStyle = '#ffe552';
    g.font = '900 66px "Plus Jakarta Sans", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('7 7 7', 128, 165);
    // Glowing blue bubbles
    g.fillStyle = 'rgba(255,255,255,0.4)';
    for (const [bx, by, br] of [[50, 70, 14], [195, 90, 18], [75, 290, 12], [180, 270, 16]]) {
      g.beginPath();
      g.arc(bx, by, br, 0, Math.PI * 2);
      g.fill();
    }
  } else {
    const gr = g.createLinearGradient(0, 0, 0, 384);
    gr.addColorStop(0, '#3a1a52');
    gr.addColorStop(0.5, '#f2b844');
    gr.addColorStop(1, '#261438');
    g.fillStyle = gr;
    g.fillRect(0, 0, 256, 384);
    g.fillStyle = '#fff5d2';
    g.beginPath();
    g.moveTo(128, 80);
    g.lineTo(205, 260);
    g.lineTo(51, 260);
    g.closePath();
    g.fill();
  }

  // Top Japanese header bar
  g.fillStyle = '#18141c';
  g.fillRect(0, 0, 256, 52);
  g.fillStyle = '#ffdf78';
  g.font = 'bold 26px sans-serif';
  g.textAlign = 'center';
  g.fillText('大海原 · FEVER', 128, 32);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function makeBuildingFacadeTexture(
  wallHex: string,
  litColorA: string,
  litColorB: string,
  seed: number,
  maxAniso: number,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const g = c.getContext('2d')!;
  g.fillStyle = wallHex;
  g.fillRect(0, 0, 256, 512);

  // Subtle floor ledges
  g.fillStyle = 'rgba(0,0,0,0.22)';
  for (let row = 0; row < 8; row++) {
    g.fillRect(0, row * 64 + 54, 256, 6);
  }

  // Grid of glowing recessed apartment/office windows
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 4; col++) {
      const h = Math.sin((row * 17 + col * 31 + seed * 13) * 12.9898) * 43758.5453;
      const r = h - Math.floor(h);
      const wx = 18 + col * 58;
      const wy = 14 + row * 64;
      if (r > 0.42) {
        g.fillStyle = r > 0.72 ? litColorA : litColorB;
      } else {
        g.fillStyle = '#182038';
      }
      g.fillRect(wx, wy, 40, 34);
      g.strokeStyle = '#0e1324';
      g.lineWidth = 3;
      g.strokeRect(wx, wy, 40, 34);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function makeSimpleCardTexture(
  w: number,
  h: number,
  bg: string,
  border: string,
  lines: Array<{ text: string; color: string; size: number; y: number }>,
  maxAniso: number,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  g.strokeStyle = border;
  g.lineWidth = 10;
  g.strokeRect(5, 5, w - 10, h - 10);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (const l of lines) {
    g.fillStyle = l.color;
    g.font = `900 ${l.size}px "Plus Jakarta Sans", sans-serif`;
    g.fillText(l.text, w / 2, l.y);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

// ---------- Composite Reference Props ----------

// Shared cached LatheGeometry profiles for realistic curved bottles, cans, and Maneki-Neko torso
let cachedBottleGeo: THREE.LatheGeometry | null = null;
let cachedCanGeo: THREE.LatheGeometry | null = null;
let cachedNekoBodyGeo: THREE.LatheGeometry | null = null;

function getLatheBottleGeo(): THREE.LatheGeometry {
  if (cachedBottleGeo) return cachedBottleGeo;
  const pts = [
    new THREE.Vector2(0.0, 0.008),   // recessed punt center
    new THREE.Vector2(0.022, 0.0),   // bottom rim
    new THREE.Vector2(0.032, 0.008), // lower chime
    new THREE.Vector2(0.033, 0.135), // straight lower body
    new THREE.Vector2(0.030, 0.158), // curved shoulder start
    new THREE.Vector2(0.017, 0.192), // tapered shoulder
    new THREE.Vector2(0.013, 0.242), // slender neck
    new THREE.Vector2(0.0155, 0.248), // beaded lip ring
    new THREE.Vector2(0.0135, 0.254), // top lip
  ];
  cachedBottleGeo = new THREE.LatheGeometry(pts, 14);
  cachedBottleGeo.userData.sharedAsset = true;
  return cachedBottleGeo;
}

function getLatheCanGeo(): THREE.LatheGeometry {
  if (cachedCanGeo) return cachedCanGeo;
  const pts = [
    new THREE.Vector2(0.0, 0.004),
    new THREE.Vector2(0.026, 0.0),
    new THREE.Vector2(0.031, 0.010),
    new THREE.Vector2(0.031, 0.102),
    new THREE.Vector2(0.027, 0.114),
    new THREE.Vector2(0.025, 0.118),
    new THREE.Vector2(0.0, 0.116),
  ];
  cachedCanGeo = new THREE.LatheGeometry(pts, 14);
  cachedCanGeo.userData.sharedAsset = true;
  return cachedCanGeo;
}

function getNekoBodyGeo(): THREE.LatheGeometry {
  if (cachedNekoBodyGeo) return cachedNekoBodyGeo;
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.068, 0.002),
    new THREE.Vector2(0.082, 0.036),
    new THREE.Vector2(0.080, 0.085),
    new THREE.Vector2(0.068, 0.135),
    new THREE.Vector2(0.056, 0.162), // neck tuck
    new THREE.Vector2(0.0, 0.168),
  ];
  cachedNekoBodyGeo = new THREE.LatheGeometry(pts, 18);
  cachedNekoBodyGeo.userData.sharedAsset = true;
  return cachedNekoBodyGeo;
}

/**
 * Multi-part glazed porcelain Maneki-Neko Lucky Cat:
 * Lathe curved torso, smooth ellipsoid head, pointed ears with inner pink recesses,
 * raised bent beckoning paw, crimson collar + torus ring + golden bell, cobalt forehead details,
 * whiskers, curved eyes, and gold Koban coin plaque.
 */
function buildManekiNeko(maxAniso = 4): THREE.Group {
  const g = new THREE.Group();
  const porcelainMat = rcMat('ceramic', { color: '#fffaf0', roughness: 0.14, clearcoat: 0.92 }, 1, maxAniso);
  const cobaltMat = rcMat('ceramic', { color: '#264b96', roughness: 0.2 }, 1, maxAniso);
  const pinkMat = rcMat('ceramic', { color: '#e87a8c', roughness: 0.25 }, 1, maxAniso);
  const redCollarMat = rcMat('fabric', { color: '#c82628', roughness: 0.58 }, 1, maxAniso);
  const goldMat = rcMat('brass', { color: '#e6b83c', roughness: 0.22, metalness: 0.94 }, 1, maxAniso);
  const inkMat = rcMat('plastic', { color: '#1b1720', roughness: 0.35 }, 1, maxAniso);

  // Curved Lathe porcelain torso
  const body = new THREE.Mesh(getNekoBodyGeo(), porcelainMat);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Slightly wider smooth ellipsoid head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.072, 18, 14), porcelainMat);
  head.scale.set(1.08, 0.92, 0.96);
  head.position.set(0, 0.212, 0.005);
  head.castShadow = true;
  g.add(head);

  // Pointed triangular ears with recessed pink inner triangles
  for (const s of [-1, 1]) {
    const earG = new THREE.Group();
    earG.position.set(s * 0.048, 0.272, 0.0);
    earG.rotation.z = -s * 0.26;
    const outerEar = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.056, 4), s > 0 ? cobaltMat : porcelainMat);
    outerEar.rotation.y = Math.PI / 4;
    const innerEar = new THREE.Mesh(new THREE.ConeGeometry(0.015, 0.036, 3), pinkMat);
    innerEar.position.set(0, -0.004, 0.011);
    innerEar.rotation.x = 0.18;
    earG.add(outerEar, innerEar);
    g.add(earG);
  }

  // Cobalt forehead accent patch
  const browPatch = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 8), cobaltMat);
  browPatch.scale.set(1.2, 0.55, 0.5);
  browPatch.position.set(-0.022, 0.258, 0.052);
  g.add(browPatch);

  // Happy curved eyes + pink nose + curved whiskers
  for (const s of [-1, 1]) {
    const eyeArc = new THREE.Mesh(
      new THREE.TorusGeometry(0.012, 0.0028, 6, 10, Math.PI),
      inkMat,
    );
    eyeArc.position.set(s * 0.028, 0.216, 0.068);
    g.add(eyeArc);

    // Three delicate whiskers on each cheek
    for (let wi = -1; wi <= 1; wi++) {
      const wCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s * 0.034, 0.198 + wi * 0.008, 0.062),
        new THREE.Vector3(s * 0.062, 0.197 + wi * 0.011, 0.058),
      ]);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(wCurve, 4, 0.0018, 4, false), inkMat));
    }
  }
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.007, 8, 8), pinkMat);
  nose.scale.set(1.2, 0.85, 0.8);
  nose.position.set(0, 0.204, 0.072);
  g.add(nose);

  // Crimson collar + hanging golden bell with brass slot ring
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.011, 8, 18), redCollarMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 0.156, 0.006);
  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.017, 12, 10), goldMat);
  bell.position.set(0, 0.142, 0.068);
  const bellRing = new THREE.Mesh(new THREE.TorusGeometry(0.017, 0.0025, 6, 12), inkMat);
  bellRing.rotation.x = Math.PI / 2;
  bellRing.position.set(0, 0.140, 0.068);
  g.add(collar, bell, bellRing);

  // Raised bent beckoning right paw (curved arm + plump paw pad)
  const pawCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.068, 0.125, 0.015),
    new THREE.Vector3(0.095, 0.175, 0.032),
    new THREE.Vector3(0.088, 0.232, 0.048),
  ]);
  const raisedArm = new THREE.Mesh(new THREE.TubeGeometry(pawCurve, 10, 0.019, 10, false), porcelainMat);
  raisedArm.castShadow = true;
  const raisedPaw = new THREE.Mesh(new THREE.SphereGeometry(0.024, 12, 10), porcelainMat);
  raisedPaw.scale.set(1.0, 0.9, 1.15);
  raisedPaw.position.set(0.086, 0.238, 0.056);
  const pawPad = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 8), pinkMat);
  pawPad.position.set(0.086, 0.234, 0.076);
  g.add(raisedArm, raisedPaw, pawPad);

  // Resting left paw holding oval Golden Koban coin plaque
  const leftPaw = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), porcelainMat);
  leftPaw.scale.set(1.1, 0.85, 1.25);
  leftPaw.position.set(-0.048, 0.095, 0.068);
  const koban = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.012, 16), goldMat);
  koban.rotation.x = Math.PI / 2 - 0.12;
  koban.scale.set(0.78, 1.0, 1.28);
  koban.position.set(0.0, 0.078, 0.076);
  g.add(leftPaw, koban);

  // Seated haunches / feet
  for (const s of [-1, 1]) {
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 8), porcelainMat);
    foot.scale.set(1.0, 0.65, 1.35);
    foot.position.set(s * 0.042, 0.018, 0.058);
    g.add(foot);
  }

  return g;
}

/**
 * Adorable sitting calico alley cat with curved haunches, ears with inner pink recesses,
 * crimson collar + bell, whiskers, and curled tail.
 */
function buildCalicoCat(): THREE.Group {
  const g = new THREE.Group();
  const whiteMat = rcMat('fabric', { color: '#faf6ee', roughness: 0.78 });
  const orangeMat = rcMat('fabric', { color: '#e67e28', roughness: 0.78 });
  const blackMat = rcMat('fabric', { color: '#221b26', roughness: 0.74 });
  const pinkMat = rcMat('plastic', { color: '#e67c8a', roughness: 0.45 });
  const goldMat = rcMat('brass', { color: '#e6b83c', roughness: 0.24, metalness: 0.92 });

  const body = new THREE.Mesh(getNekoBodyGeo(), whiteMat);
  body.scale.set(1.42, 1.68, 1.42);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  const patch1 = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), orangeMat);
  patch1.position.set(0.065, 0.17, -0.02);
  const patch2 = new THREE.Mesh(new THREE.SphereGeometry(0.074, 12, 10), blackMat);
  patch2.position.set(-0.062, 0.145, -0.04);
  g.add(patch1, patch2);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.105, 16, 14), whiteMat);
  head.scale.set(1.05, 0.94, 0.98);
  head.position.set(0, 0.34, 0.028);
  head.castShadow = true;
  g.add(head);

  for (const s of [-1, 1]) {
    const earG = new THREE.Group();
    earG.position.set(s * 0.062, 0.425, 0.02);
    earG.rotation.z = -s * 0.26;
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.09, 4), s < 0 ? blackMat : orangeMat);
    ear.rotation.y = Math.PI / 4;
    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.056, 3), pinkMat);
    inner.position.set(0, -0.008, 0.016);
    earG.add(ear, inner);
    g.add(earG);
  }

  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.086, 0.014, 8, 16),
    rcMat('fabric', { color: '#c82b2b' }),
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 0.255, 0.015);
  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 8), goldMat);
  bell.position.set(0, 0.238, 0.098);
  g.add(collar, bell);

  const eyeGeo = new THREE.SphereGeometry(0.014, 10, 10);
  const eyeL = new THREE.Mesh(eyeGeo, blackMat);
  eyeL.position.set(-0.038, 0.35, 0.122);
  const eyeR = new THREE.Mesh(eyeGeo, blackMat);
  eyeR.position.set(0.038, 0.35, 0.122);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 8), pinkMat);
  nose.position.set(0, 0.325, 0.13);
  g.add(eyeL, eyeR, nose);

  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.08, -0.09),
    new THREE.Vector3(0.09, 0.16, -0.17),
    new THREE.Vector3(0.11, 0.3, -0.14),
  ]);
  const tail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 12, 0.02, 8, false), blackMat);
  tail.castShadow = true;
  g.add(tail);

  return g;
}

/**
 * Multi-part Japanese beer crate with recessed faces, corner framing posts, hand-grip slots,
 * shipping label decal, and top crate packed with curved LatheGeometry amber glass bottles.
 */
function buildBeerCrateStack(colorHex: string, levels: number, maxAniso = 4): THREE.Group {
  const g = new THREE.Group();
  const crateMat = rcMat('plastic', { color: colorHex, roughness: 0.46, clearcoat: 0.28 }, 1, maxAniso);
  const trimMat = rcMat('plastic', { color: colorHex, roughness: 0.36, clearcoat: 0.42 }, 1, maxAniso);
  const bottleMat = rcMat('glass', {
    color: '#9c4e14',
    roughness: 0.1,
    opacity: 0.84,
    clearcoat: 1.0,
    depthWrite: true,
  }, 1, maxAniso);
  const labelMat = rcMat('paper', { color: '#f5ebd0', roughness: 0.72 }, 1, maxAniso);
  const capMat = rcMat('brass', { color: '#e6c04c', roughness: 0.26, metalness: 0.88 }, 1, maxAniso);

  const decalTex = makeSimpleCardTexture(
    160,
    72,
    '#f6eedb',
    '#242028',
    [
      { text: 'ASAHI BREW', color: '#242028', size: 22, y: 26 },
      { text: '生ビール 20本', color: '#c42d26', size: 18, y: 52 },
    ],
    maxAniso,
  );
  const decalMat = rcMat('paper', { map: decalTex, color: 0xffffff }, 1, maxAniso);

  const bottleGeo = getLatheBottleGeo();
  const labelGeo = new THREE.CylinderGeometry(0.0338, 0.0338, 0.068, 12, 1, true);
  const capGeo = new THREE.CylinderGeometry(0.0155, 0.0165, 0.016, 10);

  for (let lv = 0; lv < levels; lv++) {
    const y0 = lv * 0.335;
    const crateG = new THREE.Group();
    crateG.position.y = y0;

    // Recessed core body
    const core = new THREE.Mesh(applyMetricWorldUVs(new THREE.BoxGeometry(0.52, 0.29, 0.40), 0.7), crateMat);
    core.position.y = 0.16;
    core.castShadow = true;
    core.receiveShadow = true;
    crateG.add(core);

    // 4 raised vertical corner framing posts
    for (const sx of [-0.26, 0.26]) {
      for (const sz of [-0.20, 0.20]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.32, 0.048), trimMat);
        post.position.set(sx, 0.16, sz);
        post.castShadow = true;
        crateG.add(post);
      }
    }

    // Raised top & bottom perimeter lip framing strips
    for (const ry of [0.025, 0.298]) {
      const fBar = new THREE.Mesh(new THREE.BoxGeometry(0.568, 0.036, 0.032), trimMat);
      fBar.position.set(0, ry, 0.208);
      const bBar = fBar.clone();
      bBar.position.z = -0.208;
      const lBar = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.036, 0.448), trimMat);
      lBar.position.set(-0.268, ry, 0);
      const rBar = lBar.clone();
      rBar.position.x = 0.268;
      crateG.add(fBar, bBar, lBar, rBar);
    }

    // Molded handle cutout dark recess on left/right sides + front shipping decal
    const gripMat = rcMat('plastic', { color: '#1b1d26', roughness: 0.7 });
    for (const sx of [-0.265, 0.265]) {
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.042, 0.13), gripMat);
      grip.position.set(sx, 0.22, 0);
      crateG.add(grip);
    }
    const label = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.11), decalMat);
    label.position.set(0, 0.16, 0.205);
    crateG.add(label);

    g.add(crateG);

    if (lv === levels - 1) {
      // Top crate packed with curved LatheGeometry amber glass bottles + wrap labels + caps
      for (let bx = -2; bx <= 2; bx++) {
        for (let bz = -1; bz <= 1; bz++) {
          const px = bx * 0.095;
          const pz = bz * 0.11;
          const b = new THREE.Mesh(bottleGeo, bottleMat);
          b.position.set(px, y0 + 0.20, pz);
          b.castShadow = true;
          const lbl = new THREE.Mesh(labelGeo, labelMat);
          lbl.position.set(px, y0 + 0.28, pz);
          const cap = new THREE.Mesh(capGeo, capMat);
          cap.position.set(px, y0 + 0.456, pz);
          g.add(b, lbl, cap);
        }
      }
    }
  }
  return g;
}

/**
 * Detailed stacked cardboard shipping boxes with recessed panels, folded seam flaps,
 * packing tape strips, beveled corner trim, and printed barcode shipping labels.
 */
function buildCardboardBoxStack(maxAniso = 4): THREE.Group {
  const g = new THREE.Group();
  const cardMat = rcMat('paper', { color: '#b88c5c', roughness: 0.88 }, 1, maxAniso);
  const darkSeamMat = rcMat('paper', { color: '#7a5938', roughness: 0.92 }, 1, maxAniso);
  const tapeMat = rcMat('plastic', { color: '#d8b77e', roughness: 0.24, clearcoat: 0.55 }, 1, maxAniso);
  const shipTex = makeSimpleCardTexture(
    144,
    96,
    '#f8f5ee',
    '#2a262c',
    [
      { text: 'TOKYO EXPRESS', color: '#1b1a20', size: 15, y: 26 },
      { text: '|||||||||||||', color: '#1b1a20', size: 22, y: 54 },
      { text: 'FRAGILE  2-8', color: '#c43228', size: 14, y: 80 },
    ],
    maxAniso,
  );
  const shipMat = rcMat('paper', { map: shipTex, color: 0xffffff }, 1, maxAniso);

  const makeBox = (w: number, h: number, d: number) => {
    const bg = new THREE.Group();
    const core = new THREE.Mesh(applyMetricWorldUVs(new THREE.BoxGeometry(w, h, d), 0.8), cardMat);
    core.position.y = h / 2;
    core.castShadow = true;
    core.receiveShadow = true;
    bg.add(core);
    // Top seam gap + packing tape strip
    const seam = new THREE.Mesh(new THREE.BoxGeometry(w * 0.98, 0.008, 0.012), darkSeamMat);
    seam.position.set(0, h + 0.002, 0);
    const tape = new THREE.Mesh(new THREE.BoxGeometry(w * 1.01, 0.012, 0.058), tapeMat);
    tape.position.set(0, h + 0.004, 0);
    const tapeDropL = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.07, 0.058), tapeMat);
    tapeDropL.position.set(-w / 2 - 0.002, h - 0.032, 0);
    const tapeDropR = tapeDropL.clone();
    tapeDropR.position.x = w / 2 + 0.002;
    const lbl = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.12), shipMat);
    lbl.position.set(w * 0.18, h * 0.62, d / 2 + 0.003);
    bg.add(seam, tape, tapeDropL, tapeDropR, lbl);
    return bg;
  };

  const b1 = makeBox(0.52, 0.36, 0.42);
  const b2 = makeBox(0.42, 0.28, 0.34);
  b2.position.set(-0.03, 0.36, 0.02);
  b2.rotation.y = 0.16;
  g.add(b1, b2);
  return g;
}

/**
 * High-detail wall-mounted Japanese AC condenser unit:
 * Molded beveled housing, recessed circular fan cavity + 4-blade rotor inside,
 * 7 individual tilted horizontal grille louvers, heavy L-brackets with bolts,
 * and insulated twin copper refrigerant pipe conduits curving into the wall.
 */
function buildACUnit(maxAniso = 4): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = rcMat('paintMetal', { color: '#ced6e2', roughness: 0.42, metalness: 0.24 }, 1, maxAniso);
  const trimMat = rcMat('paintMetal', { color: '#aeb8c8', roughness: 0.38, metalness: 0.32 }, 1, maxAniso);
  const darkMat = rcMat('metal', { color: '#242b3a', roughness: 0.44, metalness: 0.78 }, 1, maxAniso);
  const copperMat = rcMat('brass', { color: '#b56c44', roughness: 0.34, metalness: 0.86 }, 1, maxAniso);
  const wrapMat = rcMat('fabric', { color: '#d8d4c8', roughness: 0.78 }, 1, maxAniso);

  // Main painted sheet-metal chassis + top beveled cap lip
  const box = new THREE.Mesh(applyMetricWorldUVs(new THREE.BoxGeometry(0.92, 0.56, 0.35), 0.9), bodyMat);
  box.castShadow = true;
  box.receiveShadow = true;
  const topCap = new THREE.Mesh(applyMetricWorldUVs(new THREE.BoxGeometry(0.95, 0.036, 0.38), 0.9), trimMat);
  topCap.position.set(0, 0.295, 0);
  topCap.castShadow = true;
  g.add(box, topCap);

  // Recessed circular fan shroud cavity + visible 4-blade tilted rotor inside
  const fanShroudRing = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.018, 10, 24), trimMat);
  fanShroudRing.position.set(-0.16, 0, 0.178);
  const fanCavity = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.205, 0.03, 20), darkMat);
  fanCavity.rotation.x = Math.PI / 2;
  fanCavity.position.set(-0.16, 0, 0.164);
  const fanHub = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.052, 0.04, 14), trimMat);
  fanHub.rotation.x = Math.PI / 2;
  fanHub.position.set(-0.16, 0, 0.175);
  g.add(fanShroudRing, fanCavity, fanHub);

  // 4 tilted fan blades inside shroud
  for (let bi = 0; bi < 4; bi++) {
    const a = (bi / 4) * Math.PI * 2 + 0.35;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.055, 0.012), darkMat);
    blade.position.set(-0.16 + Math.cos(a) * 0.095, Math.sin(a) * 0.095, 0.172);
    blade.rotation.z = a;
    blade.rotation.y = 0.28;
    g.add(blade);
  }

  // 7 individual tilted horizontal front grille louvers across the fan face
  for (let li = -3; li <= 3; li++) {
    const louver = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.012, 0.022), trimMat);
    louver.position.set(-0.16, li * 0.058, 0.188);
    louver.rotation.x = 0.28;
    g.add(louver);
  }

  // Right-side service panel + nameplate
  const servicePanel = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.42, 0.016), trimMat);
  servicePanel.position.set(0.27, 0.0, 0.176);
  const badge = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.045, 0.008), darkMat);
  badge.position.set(0.27, 0.14, 0.186);
  g.add(servicePanel, badge);

  // Heavy galvanized wall L-brackets + mounting bolts
  for (const bx of [-0.32, 0.32]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.042, 0.39), darkMat);
    arm.position.set(bx, -0.305, 0);
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.38, 0.042), darkMat);
    strut.position.set(bx, -0.45, -0.16);
    const diag = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.32, 0.024), darkMat);
    diag.position.set(bx, -0.42, -0.02);
    diag.rotation.x = -0.78;
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.026, 6), trimMat);
    bolt.position.set(bx, -0.285, 0.10);
    g.add(arm, strut, diag, bolt);
  }

  // Insulated copper refrigerant conduit curving into the wall
  const conduitCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.46, -0.14, 0.02),
    new THREE.Vector3(0.56, -0.18, 0.02),
    new THREE.Vector3(0.58, -0.26, -0.14),
    new THREE.Vector3(0.58, -0.28, -0.24),
  ]);
  const conduit = new THREE.Mesh(new THREE.TubeGeometry(conduitCurve, 10, 0.026, 8, false), wrapMat);
  const copperStub = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.08, 8), copperMat);
  copperStub.rotation.z = Math.PI / 2;
  copperStub.position.set(0.49, -0.07, 0.02);
  g.add(conduit, copperStub);

  return g;
}

/**
 * High-detail Japanese drink vending machine:
 * Recessed dark-lit interior glass cavity behind real translucent reflective glass,
 * 3 illuminated shelf racks stocked with 3D LatheGeometry cans & bottles,
 * thick beveled bezel, backlit top marquee, 3x4 keypad, coin slot, LED display,
 * hinged pickup flap, and rear coiled power cord.
 */
function buildBlueVendingMachine(maxAniso: number): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = rcMat('paintMetal', {
    color: '#1b6bc2',
    roughness: 0.28,
    metalness: 0.26,
    clearcoat: 0.72,
  }, 1, maxAniso);
  const bezelMat = rcMat('steel', { color: '#cad4e2', roughness: 0.26, metalness: 0.88 }, 1, maxAniso);
  const darkCavityMat = rcMat('paintMetal', { color: '#1b2638', roughness: 0.55 }, 1, maxAniso);
  const darkMetalMat = rcMat('metal', { color: '#161c28', roughness: 0.42, metalness: 0.72 }, 1, maxAniso);

  // Outer shell built around a real recessed display cavity (back + sides + bottom + top header)
  const backSlab = new THREE.Mesh(applyMetricWorldUVs(new THREE.BoxGeometry(1.04, 1.90, 0.44), 1.2), bodyMat);
  backSlab.position.set(0, 0.95, -0.12);
  backSlab.castShadow = true;
  backSlab.receiveShadow = true;
  const lowerFront = new THREE.Mesh(applyMetricWorldUVs(new THREE.BoxGeometry(1.04, 0.78, 0.26), 1.2), bodyMat);
  lowerFront.position.set(0, 0.39, 0.22);
  lowerFront.castShadow = true;
  const leftPillar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.12, 0.26), bodyMat);
  leftPillar.position.set(-0.465, 1.34, 0.22);
  const rightPillar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.12, 0.26), bodyMat);
  rightPillar.position.set(0.465, 1.34, 0.22);
  const topCap = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.22, 0.26), bodyMat);
  topCap.position.set(0, 1.79, 0.22);
  g.add(backSlab, lowerFront, leftPillar, rightPillar, topCap);

  // Recessed lit interior backdrop inside the glass bay
  const cavityBack = new THREE.Mesh(
    new THREE.PlaneGeometry(0.84, 0.92),
    new THREE.MeshStandardMaterial({
      color: '#cfe8f8',
      emissive: '#7cc4e8',
      emissiveIntensity: 0.42,
      roughness: 0.4,
    }),
  );
  cavityBack.position.set(0, 1.24, 0.11);
  g.add(cavityBack);

  // 3 Illuminated interior shelves stocked with 3D LatheGeometry cans & bottles!
  const canGeo = getLatheCanGeo();
  const bottleGeo = getLatheBottleGeo();
  const drinkColors = ['#d83c32', '#2ea860', '#e8b02e', '#3282db', '#e25c88', '#e67e28'];
  const shelfMat = rcMat('steel', { color: '#dde5f0', roughness: 0.3 }, 1, maxAniso);
  const capMat = rcMat('plastic', { color: '#ffffff', roughness: 0.3 });

  for (let row = 0; row < 3; row++) {
    const sy = 0.88 + row * 0.28;
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.018, 0.18), shelfMat);
    shelf.position.set(0, sy, 0.20);
    g.add(shelf);
    // Small red price button bar along shelf edge
    const btnStrip = new THREE.Mesh(new THREE.BoxGeometry(0.80, 0.022, 0.018), darkMetalMat);
    btnStrip.position.set(0, sy - 0.018, 0.29);
    g.add(btnStrip);

    for (let col = 0; col < 6; col++) {
      const dx = -0.33 + col * 0.132;
      const colHex = drinkColors[(row * 5 + col) % drinkColors.length];
      if (row === 2) {
        // Top row: curved Lathe bottles
        const bMat = rcMat('plastic', { color: colHex, roughness: 0.18, clearcoat: 0.85 });
        const b = new THREE.Mesh(bottleGeo, bMat);
        b.scale.set(0.82, 0.82, 0.82);
        b.position.set(dx, sy + 0.01, 0.20);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.016, 8), capMat);
        cap.position.set(dx, sy + 0.22, 0.20);
        g.add(b, cap);
      } else {
        // Lower two rows: curved Lathe aluminum cans
        const cMat = rcMat('paintMetal', { color: colHex, roughness: 0.26, metalness: 0.55 });
        const can = new THREE.Mesh(canGeo, cMat);
        can.position.set(dx, sy + 0.01, 0.21);
        g.add(can);
      }
    }
  }

  // Translucent reflective display glass + thick beveled aluminum frame bezel
  const glassPane = new THREE.Mesh(
    new THREE.PlaneGeometry(0.84, 0.92),
    rcMat('glass', { color: '#d8f0ff', opacity: 0.26 }),
  );
  glassPane.position.set(0, 1.24, 0.345);
  g.add(glassPane);

  const topB = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.032, 0.036), bezelMat);
  topB.position.set(0, 1.70, 0.345);
  const botB = topB.clone();
  botB.position.y = 0.78;
  const leftB = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.95, 0.036), bezelMat);
  leftB.position.set(-0.425, 1.24, 0.345);
  const rightB = leftB.clone();
  rightB.position.x = 0.425;
  g.add(topB, botB, leftB, rightB);

  // Backlit top marquee header
  const headerTex = makeSimpleCardTexture(
    256,
    64,
    '#e8f6ff',
    '#1b6bc2',
    [{ text: 'COLD DRINKS 自販機', color: '#144c92', size: 22, y: 34 }],
    maxAniso,
  );
  const header = new THREE.Mesh(
    new THREE.PlaneGeometry(0.82, 0.14),
    new THREE.MeshStandardMaterial({
      map: headerTex,
      emissiveMap: headerTex,
      emissive: '#a8dcff',
      emissiveIntensity: 0.38,
      roughness: 0.2,
    }),
  );
  header.position.set(0, 1.80, 0.354);
  g.add(header);

  // Lower-right keypad (3x4 buttons), coin slot, LED readout & recessed bottom pickup flap
  const panelBox = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 0.03), darkCavityMat);
  panelBox.position.set(0.32, 0.56, 0.352);
  g.add(panelBox);
  for (let kr = 0; kr < 4; kr++) {
    for (let kc = 0; kc < 3; kc++) {
      const btn = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.032, 0.016), bezelMat);
      btn.position.set(0.25 + kc * 0.052, 0.62 - kr * 0.048, 0.368);
      g.add(btn);
    }
  }
  const ledStrip = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.038, 0.01),
    new THREE.MeshStandardMaterial({ color: '#ff4632', emissive: '#ff3824', emissiveIntensity: 0.72 }),
  );
  ledStrip.position.set(0.32, 0.69, 0.368);
  const coinSlot = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.068, 0.022), bezelMat);
  coinSlot.position.set(0.32, 0.43, 0.365);
  g.add(ledStrip, coinSlot);

  // Hinged bottom pickup flap + push bar
  const pickupRecess = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.24, 0.08), darkMetalMat);
  pickupRecess.position.set(-0.12, 0.26, 0.325);
  const pickupFlap = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.16, 0.024), bezelMat);
  pickupFlap.position.set(-0.12, 0.28, 0.362);
  pickupFlap.rotation.x = 0.12;
  g.add(pickupRecess, pickupFlap);

  // Rear coiled power cord
  const cordCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.35, 0.25, -0.34),
    new THREE.Vector3(-0.46, 0.18, -0.40),
    new THREE.Vector3(-0.42, 0.05, -0.44),
  ]);
  const cord = new THREE.Mesh(new THREE.TubeGeometry(cordCurve, 10, 0.012, 6, false), darkMetalMat);
  g.add(cord);

  return g;
}

/**
 * Parked Japanese city bicycle leaning against the alley wall.
 */
function buildAlleyBicycle(): THREE.Group {
  const g = new THREE.Group();
  const frameMat = rcMat('paintMetal', { color: '#2b5878', roughness: 0.26, metalness: 0.55 });
  const tireMat = rcMat('plastic', { color: '#1b1822', roughness: 0.85, clearcoat: 0.04 });

  const wheelGeo = new THREE.TorusGeometry(0.3, 0.026, 8, 20);
  const w1 = new THREE.Mesh(wheelGeo, tireMat);
  w1.position.set(-0.46, 0.32, 0);
  const w2 = new THREE.Mesh(wheelGeo, tireMat);
  w2.position.set(0.46, 0.32, 0);
  const bar1 = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.88, 6), frameMat);
  bar1.rotation.z = Math.PI / 2 - 0.14;
  bar1.position.set(0, 0.58, 0);
  const seatPost = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.52, 6), frameMat);
  seatPost.position.set(-0.22, 0.56, 0);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.42, 6), frameMat);
  handle.rotation.x = Math.PI / 2;
  handle.position.set(0.38, 0.86, 0);
  g.add(w1, w2, bar1, seatPost, handle);
  return g;
}

/**
 * Illuminated Pachinko / Slot Machine + Glossy Red Swivel Barstool (exact reference parlor prop!).
 */
function buildPachinkoStation(
  variant: '777' | 'ocean' | 'gold',
  scoreNum: string,
  maxAniso: number,
  includeStool = true,
  lampGlowTex?: THREE.CanvasTexture,
): THREE.Group {
  const g = new THREE.Group();
  // Exact Ref 02 dark wine-charcoal machine body (#443033) + crisp chrome trim + glossy mushroom-dome red stool (#8c1416)
  const cabMat = rcMat('paintMetal', { color: '#3e2c30', roughness: 0.26, metalness: 0.36 }, 1, maxAniso);
  const chromeMat = rcMat('metal', { color: '#e6ecf5', roughness: 0.12, metalness: 0.94 }, 1, maxAniso);
  const redVinylMat = rcMat('plastic', {
    color: '#8f1518',
    roughness: 0.10,
    metalness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.45,
  });

  // Main dark glossy machine cabinet + metallic bezel trim
  const cab = new THREE.Mesh(applyMetricWorldUVs(new THREE.BoxGeometry(0.86, 2.25, 0.52), 1.0), cabMat);
  cab.position.set(0, 1.125, -0.26);
  cab.castShadow = true;
  cab.receiveShadow = true;
  const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.04, 0.04), chromeMat);
  bezel.position.set(0, 1.32, -0.005);
  g.add(cab, bezel);

  // Illuminated game screen
  const screenTex = makePachinkoScreenTexture(variant, maxAniso);
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.68, 0.94),
    new THREE.MeshStandardMaterial({
      map: screenTex,
      emissiveMap: screenTex,
      emissive: '#ffffff',
      emissiveIntensity: variant === '777' ? 1.05 : 0.78,
      roughness: 0.15,
    }),
  );
  screen.position.set(0, 1.32, 0.018);
  g.add(screen);

  // Top digital red LED counter box
  const ledTex = makeSimpleCardTexture(
    160,
    64,
    '#140c10',
    '#4a3238',
    [{ text: scoreNum, color: '#ff5238', size: 38, y: 34 }],
    maxAniso,
  );
  const led = new THREE.Mesh(
    new THREE.PlaneGeometry(0.56, 0.22),
    new THREE.MeshStandardMaterial({
      map: ledTex,
      emissiveMap: ledTex,
      emissive: '#ff4830',
      emissiveIntensity: 0.95,
    }),
  );
  led.position.set(0, 1.98, 0.014);
  g.add(led);

  // Flashing crimson jackpot dome lamp atop cabinet (iconic Ref 02 top aisle lights!)
  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.05, 10), chromeMat);
  lampBase.position.set(0, 2.28, -0.14);
  const lampDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.068, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.65),
    new THREE.MeshStandardMaterial({
      color: '#ff3428',
      emissive: '#ff2e22',
      emissiveIntensity: variant === '777' ? 1.5 : 0.75,
      roughness: 0.16,
    }),
  );
  lampDome.position.set(0, 2.30, -0.14);
  g.add(lampBase, lampDome);
  if (lampGlowTex && variant === '777') {
    const lampHalo = new THREE.Mesh(
      new THREE.PlaneGeometry(0.55, 0.55),
      new THREE.MeshBasicMaterial({
        map: lampGlowTex,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        opacity: 0.42,
      }),
    );
    lampHalo.position.set(0, 2.34, -0.06);
    g.add(lampHalo);
  }

  // Metallic chrome ball tray ledge + launcher knob
  const tray = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.09, 0.22), chromeMat);
  tray.position.set(0, 0.76, 0.08);
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.04, 0.06, 12), chromeMat);
  knob.rotation.x = Math.PI / 2;
  knob.position.set(0.28, 0.76, 0.2);
  g.add(tray, knob);

  if (includeStool) {
    // Glossy rounded mushroom-dome red swivel stool (exact Ref 02 silhouette & crisp white specular highlight!)
    const stool = new THREE.Group();
    stool.position.set(0, 0, 0.68);
    const basePlate = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.24, 0.035, 16), chromeMat);
    basePlate.position.y = 0.02;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.48, 10), chromeMat);
    pole.position.y = 0.25;
    const footRing = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.015, 8, 16), chromeMat);
    footRing.rotation.x = Math.PI / 2;
    footRing.position.y = 0.19;
    const seatBase = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.20, 0.11, 18), redVinylMat);
    seatBase.position.y = 0.52;
    seatBase.castShadow = true;
    const seatDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.238, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
      redVinylMat,
    );
    seatDome.scale.set(1, 0.46, 1);
    seatDome.position.y = 0.57;
    seatDome.userData.noOutline = true;
    stool.add(basePlate, pole, footRing, seatBase, seatDome);
    g.add(stool);
  }

  return g;
}

// ---------- Main Tokyo Alley & Neon Street Kit ----------

function buildTokyoAlleyAndStreet(maxAniso: number): THREE.Group {
  const root = new THREE.Group();
  const glowAmberTex = makeGlowSpriteTexture('#ffba52');
  const glowMagentaTex = makeGlowSpriteTexture('#ff42b0');
  const glowCyanTex = makeGlowSpriteTexture('#38c8ff');

  // 1. Extended Night Ground + Wet Glossy Neon Asphalt Street (z = 6.5..24)
  const nightGround = new THREE.Mesh(
    new THREE.PlaneGeometry(240, 240),
    new THREE.MeshStandardMaterial({
      color: '#12182b',
      roughness: 0.65,
      metalness: 0.12,
    }),
  );
  nightGround.rotation.x = -Math.PI / 2;
  nightGround.position.y = -0.04;
  nightGround.receiveShadow = true;
  root.add(nightGround);

  const asphaltMaps = rcMaps('asphalt', 4, maxAniso);
  const wetRoadGeo = new THREE.PlaneGeometry(84, 11.5);
  wetRoadGeo.setAttribute('uv1', wetRoadGeo.attributes.uv.clone());
  const wetRoad = new THREE.Mesh(
    wetRoadGeo,
    new THREE.MeshPhysicalMaterial({
      map: makeWetNeonAsphaltTexture(maxAniso),
      normalMap: asphaltMaps.normalMap,
      normalScale: new THREE.Vector2(0.12, 0.12),
      roughnessMap: asphaltMaps.roughnessMap,
      aoMap: asphaltMaps.aoMap,
      aoMapIntensity: 0.32,
      color: 0xffffff,
      roughness: 0.16,
      metalness: 0.15,
      clearcoat: 0.92,
      clearcoatRoughness: 0.10,
      envMapIntensity: 1.35,
    }),
  );
  wetRoad.rotation.x = -Math.PI / 2;
  wetRoad.position.set(0, -0.005, 13.6);
  wetRoad.receiveShadow = true;
  root.add(wetRoad);

  // Wet glossy sidewalk (Ref 01/03 Wet Sidewalk Rim Blue #273566) + wet alley pavement (#34245a)
  const sidewalkMat = rcMat(
    'concrete',
    {
      color: '#2b3a6e',
      roughness: 0.26,
      metalness: 0.08,
      clearcoat: 0.85,
      clearcoatRoughness: 0.14,
      envMapIntensity: 1.25,
    },
    1,
    maxAniso,
  );
  const sidewalk = new THREE.Mesh(applyMetricWorldUVs(new THREE.BoxGeometry(84, 0.08, 3.6), 2.2), sidewalkMat);
  sidewalk.position.set(0, -0.038, 6.2);
  sidewalk.receiveShadow = true;
  root.add(sidewalk);

  const alleyFloorGeo = applyMetricWorldUVs(new THREE.PlaneGeometry(5.2, 11.5), 1.8);
  const alleyFloor = new THREE.Mesh(
    alleyFloorGeo,
    rcMat('asphalt', {
      color: '#342258',
      roughness: 0.22,
      metalness: 0.12,
      clearcoat: 0.88,
      clearcoatRoughness: 0.14,
      envMapIntensity: 1.2,
    }, 1, maxAniso),
  );
  alleyFloor.rotation.x = -Math.PI / 2;
  alleyFloor.position.set(0, 0.001, 0.4);
  alleyFloor.receiveShadow = true;
  root.add(alleyFloor);

  // Real-time planar wet-pavement Reflector spanning street, sidewalk, AND alley floor!
  const wetReflector = createWetPavementReflector(33, 23.4);
  wetReflector.rotation.x = -Math.PI / 2;
  wetReflector.position.set(-1.0, 0.007, 7.5);
  root.add(wetReflector);

  // Warm golden bounce pool on alley floor right beneath the exchange window
  const floorWarmPool = new THREE.Mesh(
    new THREE.PlaneGeometry(4.2, 4.8),
    new THREE.MeshBasicMaterial({
      map: glowAmberTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      opacity: 0.34,
    }),
  );
  floorWarmPool.rotation.x = -Math.PI / 2;
  floorWarmPool.position.set(0, 0.011, -1.8);
  root.add(floorWarmPool);

  // Purple-magenta neon spill pool at alley mouth (Ref 06 Alley Wet Pavement #481975)
  const floorMagentaPool = new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 5.2),
    new THREE.MeshBasicMaterial({
      map: glowMagentaTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      opacity: 0.34,
    }),
  );
  floorMagentaPool.rotation.x = -Math.PI / 2;
  floorMagentaPool.position.set(-0.4, 0.011, 2.2);
  root.add(floorMagentaPool);

  // 2. Smooth Rick's Clips Back-Alley Walls (Ref 06: purple-lit left #4d2780, cobalt-slate right #2d3c68, smooth plaster back #5d4b7c)
  const concreteMaps = rcMaps('concrete', 1, maxAniso);
  const makeAlleyWallMat = (hex: string) =>
    new THREE.MeshPhysicalMaterial({
      map: makeConcretePanelTexture(hex, maxAniso),
      normalMap: concreteMaps.normalMap,
      normalScale: new THREE.Vector2(0.24, 0.24),
      roughnessMap: concreteMaps.roughnessMap,
      aoMap: concreteMaps.aoMap,
      aoMapIntensity: 0.34,
      color: 0xffffff,
      roughness: 0.80,
      metalness: 0,
      envMapIntensity: 0.38,
    });
  const leftWallMat = makeAlleyWallMat('#5a3488');
  const rightWallMat = makeAlleyWallMat('#33406e');
  const backWallMat = makeAlleyWallMat('#655486');
  const curbMat = rcMat('concrete', { color: '#242b48', roughness: 0.84 }, 1, maxAniso);

  const alleyWallsG = tagEditable(new THREE.Group(), 'arch:alley_walls', 'Alley Concrete Walls', 'architecture', 'concrete');
  const leftWall = new THREE.Mesh(applyMetricWorldUVs(new THREE.BoxGeometry(0.4, 9.5, 10.6), 2.4), leftWallMat);
  leftWall.position.set(-2.4, 4.75, 0.2);
  leftWall.receiveShadow = true;
  const leftCurb = new THREE.Mesh(applyMetricWorldUVs(new THREE.BoxGeometry(0.14, 0.24, 10.6), 1.2), curbMat);
  leftCurb.position.set(-2.15, 0.12, 0.2);
  const rightWall = new THREE.Mesh(applyMetricWorldUVs(new THREE.BoxGeometry(0.4, 9.5, 10.6), 2.4), rightWallMat);
  rightWall.position.set(2.4, 4.75, 0.2);
  rightWall.receiveShadow = true;
  const rightCurb = new THREE.Mesh(applyMetricWorldUVs(new THREE.BoxGeometry(0.14, 0.24, 10.6), 1.2), curbMat);
  rightCurb.position.set(2.15, 0.12, 0.2);
  const backWall = new THREE.Mesh(applyMetricWorldUVs(new THREE.BoxGeometry(5.2, 9.5, 0.45), 2.4), backWallMat);
  backWall.position.set(0, 4.75, -4.1);
  backWall.receiveShadow = true;
  const backCurb = new THREE.Mesh(applyMetricWorldUVs(new THREE.BoxGeometry(4.8, 0.24, 0.16), 1.2), curbMat);
  backCurb.position.set(0, 0.12, -3.84);
  alleyWallsG.add(leftWall, leftCurb, rightWall, rightCurb, backWall, backCurb);
  root.add(alleyWallsG);

  // Vertical metal rainpipes on alley walls
  const pipeMat = rcMat('metal', { color: '#2d364e', roughness: 0.36, metalness: 0.82 }, 1, maxAniso);
  for (const [px, pz] of [[-2.14, -3.5], [2.14, -3.5], [-2.14, 0.2], [2.14, 2.2]]) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 8.8, 10), pipeMat);
    pipe.position.set(px, 4.4, pz);
    root.add(pipe);
  }

  // Wall-mounted AC condenser units (back wall + right wall)
  const ac1 = tagEditable(buildACUnit(maxAniso), 'prop:ac_left', 'AC Unit (Back Left)', 'prop', 'paintMetal');
  ac1.position.set(-0.85, 4.2, -3.72);
  const ac2 = tagEditable(buildACUnit(maxAniso), 'prop:ac_right', 'AC Unit (Back Right)', 'prop', 'paintMetal');
  ac2.position.set(1.25, 3.85, -3.72);
  const ac3 = tagEditable(buildACUnit(maxAniso), 'prop:ac_side', 'AC Unit (Side Wall)', 'prop', 'paintMetal');
  ac3.rotation.y = -Math.PI / 2;
  ac3.position.set(2.02, 2.85, -0.4);
  root.add(ac1, ac2, ac3);

  // Upper barred security window on back wall with perimeter frame + mullions
  const barWin = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.9, 0.12),
    rcMat('glass', { color: '#1b2238', roughness: 0.18 }),
  );
  barWin.position.set(0, 5.5, -3.86);
  const barWinFrame = new THREE.Mesh(
    new THREE.BoxGeometry(1.2, 0.98, 0.08),
    rcMat('metal', { color: '#2b3248', roughness: 0.38 }, 1, maxAniso),
  );
  barWinFrame.position.set(0, 5.5, -3.91);
  root.add(barWinFrame, barWin);
  for (let bx = -0.4; bx <= 0.4; bx += 0.2) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.92, 6), pipeMat);
    bar.position.set(bx, 5.5, -3.79);
    root.add(bar);
  }

  // Sagging overhead catenary alley power cables
  const cableMat = new THREE.MeshBasicMaterial({ color: '#141726' });
  for (const [y1, y2, zPos] of [[5.8, 5.4, -2.5], [6.2, 5.9, -0.5], [5.5, 5.7, 1.8]]) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-2.2, y1, zPos),
      new THREE.Vector3(0, Math.min(y1, y2) - 0.55, zPos),
      new THREE.Vector3(2.2, y2, zPos),
    ]);
    root.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.016, 6, false), cableMat));
  }

  // 3. HERO FOCAL POINT: The Secret Exchange Window (z = -3.85) with calibrated warm glow (zero blown-out orange ball)
  const winGroup = tagEditable(new THREE.Group(), 'arch:exchange_window', 'Secret Exchange Window', 'architecture', 'wood');
  winGroup.position.set(0, 1.48, -3.86);

  // Outer recessed dark aluminum frame + top lintel trim + overhead frosted bulb lamp
  const frameMat = rcMat('metal', { color: '#2b3248', roughness: 0.34, metalness: 0.78 }, 1, maxAniso);
  const frameBox = new THREE.Mesh(applyMetricWorldUVs(new THREE.BoxGeometry(1.68, 1.24, 0.16), 1.0), frameMat);
  const lintelTrim = new THREE.Mesh(applyMetricWorldUVs(new THREE.BoxGeometry(1.86, 0.10, 0.24), 1.0), frameMat);
  lintelTrim.position.set(0, 0.65, 0.04);
  winGroup.add(frameBox, lintelTrim);

  // Practical overhead frosted-glass alley lamp with metal shade & visible warm bulb
  const lampBracket = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.34, 8), frameMat);
  lampBracket.rotation.x = Math.PI / 2;
  lampBracket.position.set(0, 0.86, 0.18);
  const lampShade = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.11, 14, 1, true), frameMat);
  lampShade.position.set(0, 0.82, 0.33);
  const lampBulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 12, 10),
    new THREE.MeshStandardMaterial({
      color: '#ffefc4',
      emissive: '#f5b858',
      emissiveIntensity: 0.75,
      roughness: 0.28,
    }),
  );
  lampBulb.position.set(0, 0.76, 0.33);
  winGroup.add(lampBracket, lampShade, lampBulb);

  // Dark angled awning overhang above exchange window (Ref 06 detail)
  const awningMat = rcMat('fabric', { color: '#2b2234', roughness: 0.85 }, 1, maxAniso);
  const winAwning = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.08, 0.56), awningMat);
  winAwning.position.set(0, 0.78, 0.28);
  winAwning.rotation.x = 0.28;
  winGroup.add(winAwning);

  // Warm luminous cream-amber exchange window panel (exact Ref 06 swatch #f1e6c6, Luma 0.903)
  const interiorGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.48, 0.96),
    new THREE.MeshStandardMaterial({
      color: '#f4e8ca',
      emissive: '#e8c47a',
      emissiveIntensity: 0.78,
      roughness: 0.35,
    }),
  );
  interiorGlow.position.set(0, -0.06, 0.085);
  winGroup.add(interiorGlow);

  // Subtle restrained warm window spill
  const windowHalo = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 2.2),
    new THREE.MeshBasicMaterial({
      map: glowAmberTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      opacity: 0.14,
    }),
  );
  windowHalo.position.set(0, 0.0, 0.18);
  winGroup.add(windowHalo);

  // Half-raised corrugated brushed-steel roll-up shutter + pull handle + glass pane + mullions
  const shutter = new THREE.Mesh(
    applyMetricWorldUVs(new THREE.BoxGeometry(1.56, 0.38, 0.1), 0.9),
    rcMat('steel', { color: '#64728c' }, 1, maxAniso),
  );
  shutter.position.set(0, 0.4, 0.1);
  winGroup.add(shutter);
  const slatMat = rcMat('metal', { color: '#394254' }, 1, maxAniso);
  for (let si = 0; si < 4; si++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.02, 0.12), slatMat);
    slat.position.set(0, 0.26 + si * 0.09, 0.1);
    winGroup.add(slat);
  }
  const shutterHandle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.024, 0.045), slatMat);
  shutterHandle.position.set(0, 0.23, 0.165);
  winGroup.add(shutterHandle);

  // Real translucent reflective glass pane with mullions
  const windowGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(1.48, 0.72),
    rcMat('glass', { color: '#d4ecff', opacity: 0.26 }),
  );
  windowGlass.position.set(0, -0.14, 0.105);
  const mullion = new THREE.Mesh(
    new THREE.BoxGeometry(0.035, 0.74, 0.04),
    rcMat('steel', { color: '#283044' }, 1, maxAniso),
  );
  mullion.position.set(-0.22, -0.14, 0.11);
  winGroup.add(windowGlass, mullion);

  // Warm wooden transaction ledge with beveled front trim (PBR anisotropic wood grain)
  const woodSill = new THREE.Mesh(
    applyMetricWorldUVs(new THREE.BoxGeometry(1.76, 0.11, 0.38), 0.8),
    rcMat('wood', { color: '#b87638' }, 1, maxAniso),
  );
  woodSill.position.set(0, -0.58, 0.18);
  const sillTrim = new THREE.Mesh(
    applyMetricWorldUVs(new THREE.BoxGeometry(1.78, 0.032, 0.04), 0.8),
    rcMat('wood', { color: '#8f5828' }, 1, maxAniso),
  );
  sillTrim.position.set(0, -0.55, 0.37);
  winGroup.add(woodSill, sillTrim);

  // Crisp red hanging OPEN sign inside window
  const openTex = makeSimpleCardTexture(
    192,
    96,
    '#d62822',
    '#ffffff',
    [{ text: 'OPEN', color: '#ffffff', size: 52, y: 50 }],
    maxAniso,
  );
  const openSign = new THREE.Mesh(
    new THREE.PlaneGeometry(0.42, 0.21),
    new THREE.MeshBasicMaterial({
      map: openTex,
      toneMapped: false,
    }),
  );
  openSign.position.set(0.36, 0.06, 0.115);
  winGroup.add(openSign);

  // Right-side Enamel Address Plaque ("2-8"), Framed Paper LICENSE certificate, Painted Metal Red Mailbox
  const addrTex = makeSimpleCardTexture(
    128,
    72,
    '#245ec8',
    '#ffffff',
    [{ text: '2-8', color: '#ffffff', size: 42, y: 38 }],
    maxAniso,
  );
  const addrPlate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.28, 0.16),
    rcMat('paintMetal', { map: addrTex, color: 0xffffff }, 1, maxAniso),
  );
  addrPlate.position.set(1.25, 0.45, 0.09);
  const licTex = makeSimpleCardTexture(
    160,
    200,
    '#faf4e4',
    '#6a4424',
    [
      { text: 'LICENSE', color: '#2b201c', size: 28, y: 42 },
      { text: '古物商許可', color: '#5a4438', size: 22, y: 92 },
      { text: 'APPROVED', color: '#c83428', size: 22, y: 148 },
    ],
    maxAniso,
  );
  const licFrame = new THREE.Mesh(
    new THREE.PlaneGeometry(0.38, 0.48),
    rcMat('paper', { map: licTex, color: 0xffffff }, 1, maxAniso),
  );
  licFrame.position.set(1.25, -0.02, 0.09);
  const mailbox = new THREE.Mesh(
    applyMetricWorldUVs(new THREE.BoxGeometry(0.34, 0.24, 0.16), 0.6),
    rcMat('paintMetal', { color: '#c8342a' }, 1, maxAniso),
  );
  mailbox.position.set(1.25, -0.56, 0.12);
  const mailboxSlot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.024, 0.02), frameMat);
  mailboxSlot.position.set(1.25, -0.49, 0.205);
  winGroup.add(addrPlate, licFrame, mailbox, mailboxSlot);

  root.add(winGroup);

  // High-detail porcelain Maneki-Neko Lucky Cat as its own individually selectable/editable prop on the window sill!
  const manekiNeko = tagEditable(
    buildManekiNeko(maxAniso),
    'prop:maneki_neko',
    'Maneki-Neko Lucky Cat',
    'prop',
    'ceramic',
  );
  manekiNeko.position.set(0.58, 0.955, -3.64);
  manekiNeko.rotation.y = -0.18;
  root.add(manekiNeko);

  // 4. Alley Ground Props (Blue Vending Machine, Beer Crates, Shipping Boxes, Bicycle, Plant, Calico Cat)
  const vending = tagEditable(buildBlueVendingMachine(maxAniso), 'prop:vending_machine', 'Blue Vending Machine', 'prop', 'paintMetal');
  vending.rotation.y = Math.PI / 2;
  vending.position.set(-1.82, 0, 1.55);
  root.add(vending);

  const crateStack1 = tagEditable(buildBeerCrateStack('#e8c238', 3, maxAniso), 'prop:beer_crates_yellow', 'Yellow Beer Crates', 'prop', 'plastic');
  crateStack1.position.set(1.62, 0, 0.7);
  const crateStack2 = tagEditable(buildBeerCrateStack('#d6382e', 2, maxAniso), 'prop:beer_crates_red', 'Red Beer Crates', 'prop', 'plastic');
  crateStack2.position.set(1.62, 0, 1.45);
  const shippingBoxes = tagEditable(buildCardboardBoxStack(maxAniso), 'prop:shipping_boxes', 'Taped Shipping Boxes', 'prop', 'paper');
  shippingBoxes.position.set(-1.58, 0, -1.65);
  shippingBoxes.rotation.y = 0.22;
  root.add(crateStack1, crateStack2, shippingBoxes);

  const bike = tagEditable(buildAlleyBicycle(), 'prop:alley_bicycle', 'Alley Bicycle', 'prop', 'paintMetal');
  bike.rotation.y = Math.PI / 2 - 0.14;
  bike.position.set(1.85, 0, -1.6);
  root.add(bike);

  // Potted leafy plant near left alley wall (ceramic terracotta pot + organic foliage leaves)
  const plantG = tagEditable(new THREE.Group(), 'prop:potted_plant', 'Alley Potted Plant', 'prop', 'foliage');
  plantG.position.set(-1.68, 0, -2.1);
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.14, 0.32, 10),
    rcMat('ceramic', { color: '#9c5434', roughness: 0.42 }, 1, maxAniso),
  );
  pot.position.y = 0.16;
  plantG.add(pot);
  const leafMat = rcMat('foliage', { color: '#2b7d48' }, 1, maxAniso);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.62, 5), leafMat);
    leaf.position.set(Math.cos(a) * 0.12, 0.56, Math.sin(a) * 0.12);
    leaf.rotation.z = Math.cos(a) * 0.35;
    leaf.rotation.x = Math.sin(a) * 0.35;
    plantG.add(leaf);
  }
  root.add(plantG);

  // Adorable Calico Cat sitting right in front of the alley exchange window!
  const cat = tagEditable(buildCalicoCat(), 'prop:calico_cat', 'Calico Alley Cat', 'prop', 'fabric');
  cat.position.set(0.95, 0, -1.9);
  cat.rotation.y = -0.35;
  root.add(cat);

  // Reference A-Frame Sign ("GAMBLING: NONE ✓") near alley entrance left
  const signBoardTex = makeSimpleCardTexture(
    256,
    300,
    '#faf4e6',
    '#6a4424',
    [
      { text: 'PATROL LOG', color: '#4c5468', size: 22, y: 42 },
      { text: 'GAMBLING:', color: '#221826', size: 32, y: 122 },
      { text: 'NONE ✓', color: '#d83028', size: 50, y: 196 },
    ],
    maxAniso,
  );
  const aFrame = tagEditable(
    new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.74, 0.06),
      rcMat('wood', { map: signBoardTex, color: 0xffffff, roughness: 0.45 }, 1, maxAniso),
    ),
    'prop:gambling_sign',
    'Patrol Log A-Frame Sign',
    'prop',
    'wood',
  );
  aFrame.position.set(-1.15, 0.38, 2.7);
  aFrame.rotation.y = 0.25;
  aFrame.rotation.x = -0.14;
  root.add(aFrame);

  // 5. HERO EXTERIOR FACADE: "PRIZE HALL / PACHINKO · SLOTS" (Ref 01 & Ref 03 exact colors & signage!)
  const prizeHall = tagEditable(new THREE.Group(), 'arch:prize_hall', 'Prize Hall Facade', 'architecture', 'concrete');
  prizeHall.position.set(-6.8, 0, 4.6);

  const hallBody = new THREE.Mesh(
    new THREE.BoxGeometry(8.4, 11.5, 6.2),
    new THREE.MeshStandardMaterial({
      map: makeBuildingFacadeTexture('#3d2560', '#ffd27a', '#de52a8', 2, maxAniso),
      color: 0xffffff,
      roughness: 0.68,
    }),
  );
  hallBody.position.set(0, 5.75, -3.1);
  hallBody.castShadow = true;
  prizeHall.add(hallBody);

  // Upper magenta marquee "新台入替 / NEW MACHINES"
  const newMachTex = makeNeonSignTexture({
    width: 512,
    height: 160,
    bg: '#681856',
    border: '#dd3183',
    lines: [
      { text: '新台入替', color: '#fce27c', size: 46, y: 56 },
      { text: 'NEW MACHINES', color: '#ffffff', size: 34, y: 112 },
    ],
    maxAniso,
  });
  const newMachBoard = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 1.25, 0.22),
    new THREE.MeshStandardMaterial({
      map: newMachTex,
      emissiveMap: newMachTex,
      emissive: '#f268b8',
      emissiveIntensity: 0.85,
    }),
  );
  newMachBoard.position.set(0, 4.75, 0.14);
  prizeHall.add(newMachBoard);

  // Mahogany bronze fascia: "PRIZE HALL / PACHINKO · SLOTS" (exact Ref 03 swatch #5e3116)
  const hallTitleTex = makeNeonSignTexture({
    width: 512,
    height: 180,
    bg: '#5e3116',
    border: '#f0c458',
    lines: [
      { text: 'PRIZE HALL', color: '#ffea98', size: 64, y: 68 },
      { text: 'PACHINKO  ·  SLOTS', color: '#f5cf70', size: 28, y: 132 },
    ],
    maxAniso,
  });
  const hallTitle = new THREE.Mesh(
    new THREE.BoxGeometry(4.5, 1.35, 0.26),
    new THREE.MeshStandardMaterial({
      map: hallTitleTex,
      emissiveMap: hallTitleTex,
      emissive: '#ffcf68',
      emissiveIntensity: 0.72,
    }),
  );
  hallTitle.position.set(0, 3.35, 0.16);
  prizeHall.add(hallTitle);

  // Flanking crimson/gold "SAKURA SEVEN" pillar posters beside the entrance doorway (exact Ref 03 detail!)
  const posterTex = makeSimpleCardTexture(
    180,
    300,
    '#7c1824',
    '#f0c458',
    [
      { text: 'SAKURA', color: '#ffe588', size: 30, y: 64 },
      { text: 'SEVEN', color: '#ffffff', size: 34, y: 112 },
      { text: '777', color: '#fce27c', size: 62, y: 196 },
      { text: '新台導入', color: '#ffd0dc', size: 22, y: 256 },
    ],
    maxAniso,
  );
  const posterMat = new THREE.MeshStandardMaterial({
    map: posterTex,
    emissiveMap: posterTex,
    emissive: '#ff9068',
    emissiveIntensity: 0.45,
    roughness: 0.35,
  });
  for (const px of [-2.05, 2.05]) {
    const posterBox = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.65, 0.08), posterMat);
    posterBox.position.set(px, 1.55, 0.08);
    prizeHall.add(posterBox);
  }

  // Brushed steel sliding AUTO DOOR with translucent glass, mullions, and luminous warm interior (#deada3)
  const doorSteelMat = rcMat('steel', { color: '#4c5468' }, 1, maxAniso);
  const doorGlassMat = rcMat('glass', { color: '#ffe6d4', opacity: 0.24 }, 1, maxAniso);
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(2.68, 2.58, 0.24), doorSteelMat);
  doorFrame.position.set(0, 1.29, 0.08);
  const doorInterior = new THREE.Mesh(
    new THREE.PlaneGeometry(2.26, 2.34),
    new THREE.MeshStandardMaterial({
      color: '#f0c8b0',
      emissive: '#e6a878',
      emissiveIntensity: 0.85,
      roughness: 0.52,
    }),
  );
  doorInterior.position.set(0, 1.22, 0.205);
  // Subtle silhouette shelves / glowing machine columns inside the entrance
  const insideColMat = new THREE.MeshStandardMaterial({
    color: '#88483c',
    emissive: '#c85c48',
    emissiveIntensity: 0.35,
    roughness: 0.65,
  });
  for (const ix of [-0.72, 0.72]) {
    const col = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 1.78), insideColMat);
    col.position.set(ix, 1.05, 0.208);
    prizeHall.add(col);
  }
  const doorGlass = new THREE.Mesh(new THREE.PlaneGeometry(2.26, 2.34), doorGlassMat);
  doorGlass.position.set(0, 1.22, 0.22);
  const centerStile = new THREE.Mesh(new THREE.BoxGeometry(0.07, 2.38, 0.06), doorSteelMat);
  centerStile.position.set(0, 1.22, 0.23);
  const midRail = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.06, 0.06), doorSteelMat);
  midRail.position.set(0, 1.02, 0.23);
  const transomBar = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.07, 0.06), doorSteelMat);
  transomBar.position.set(0, 2.02, 0.23);
  const safetyStripe = new THREE.Mesh(
    new THREE.PlaneGeometry(2.16, 0.05),
    new THREE.MeshBasicMaterial({ color: '#f0c458' }),
  );
  safetyStripe.position.set(0, 1.38, 0.226);
  prizeHall.add(doorFrame, doorInterior, doorGlass, centerStile, midRail, transomBar, safetyStripe);

  // Twin potted entryway plants flanking PRIZE HALL doors (Ref 03 detail)
  const entryPotMat = rcMat('ceramic', { color: '#7a452c', roughness: 0.44 }, 1, maxAniso);
  const entryLeafMat = rcMat('foliage', { color: '#2d7a4a' }, 1, maxAniso);
  for (const px of [-1.62, 1.62]) {
    const ep = new THREE.Group();
    ep.position.set(px, 0, 0.42);
    const potMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.34, 10), entryPotMat);
    potMesh.position.y = 0.17;
    ep.add(potMesh);
    for (let li = 0; li < 5; li++) {
      const a = (li / 5) * Math.PI * 2;
      const lf = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.56, 5), entryLeafMat);
      lf.position.set(Math.cos(a) * 0.1, 0.52, Math.sin(a) * 0.1);
      lf.rotation.z = Math.cos(a) * 0.32;
      lf.rotation.x = Math.sin(a) * 0.32;
      ep.add(lf);
    }
    prizeHall.add(ep);
  }

  // Iconic Tall Vertical Glowing Neon "PACHINKO ↓" Sign (#dd3183 magenta + #fce27c yellow arrow + 3D marquee chasing bulbs!)
  const pachinkoSignTex = makeNeonSignTexture({
    width: 256,
    height: 768,
    bg: '#b8206c',
    border: '#ff52b8',
    lines: [
      { text: 'パチンコ', color: '#fce27c', size: 44, y: 78 },
      { text: 'P', color: '#ffffff', size: 54, y: 158 },
      { text: 'A', color: '#ffffff', size: 54, y: 214 },
      { text: 'C', color: '#ffffff', size: 54, y: 270 },
      { text: 'H', color: '#ffffff', size: 54, y: 326 },
      { text: 'I', color: '#ffffff', size: 54, y: 382 },
      { text: 'N', color: '#ffffff', size: 54, y: 438 },
      { text: 'K', color: '#ffffff', size: 54, y: 494 },
      { text: 'O', color: '#ffffff', size: 54, y: 550 },
    ],
    arrowDown: true,
    maxAniso,
  });
  const pachinkoSignMat = new THREE.MeshStandardMaterial({
    map: pachinkoSignTex,
    emissiveMap: pachinkoSignTex,
    emissive: '#ff64b8',
    emissiveIntensity: 1.35,
    roughness: 0.18,
  });
  const pachinkoSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.30, 4.85, 1.48),
    [
      pachinkoSignMat,
      pachinkoSignMat,
      new THREE.MeshStandardMaterial({ color: '#3a1432' }),
      new THREE.MeshStandardMaterial({ color: '#3a1432' }),
      pachinkoSignMat,
      pachinkoSignMat,
    ],
  );
  pachinkoSign.position.set(2.35, 5.4, 1.05);
  prizeHall.add(pachinkoSign);

  // Steel mounting brackets connecting PACHINKO sign to facade + warm-white marquee bulbs along vertical edges
  const bracketMat = rcMat('metal', { color: '#283044' }, 1, maxAniso);
  for (const by of [3.5, 5.4, 7.2]) {
    const br = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.72), bracketMat);
    br.position.set(2.35, by, 0.18);
    prizeHall.add(br);
  }
  const marqueeBulbGeo = new THREE.SphereGeometry(0.042, 8, 6);
  const marqueeBulbMat = new THREE.MeshBasicMaterial({ color: '#fff4cc' });
  for (let bi = 0; bi < 12; bi++) {
    const by = 3.2 + bi * 0.4;
    for (const bx of [2.19, 2.51]) {
      const bulb = new THREE.Mesh(marqueeBulbGeo, marqueeBulbMat);
      bulb.position.set(bx, by, 1.80);
      bulb.userData.noOutline = true;
      prizeHall.add(bulb);
    }
  }

  // Soft magenta neon halo around the PACHINKO sign
  const neonHalo = new THREE.Mesh(
    new THREE.PlaneGeometry(4.2, 6.2),
    new THREE.MeshBasicMaterial({
      map: glowMagentaTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      opacity: 0.38,
    }),
  );
  neonHalo.position.set(2.35, 5.4, 1.88);
  prizeHall.add(neonHalo);

  root.add(prizeHall);

  // 6. Right-of-Alley KARAOKE Bar + Glowing Red Hanging Japanese Paper Lantern (酒)
  const karaoke = tagEditable(new THREE.Group(), 'arch:karaoke_bar', 'Karaoke Bar & Lantern', 'architecture', 'concrete');
  karaoke.position.set(6.8, 0, 4.6);
  const kBody = new THREE.Mesh(
    new THREE.BoxGeometry(8.2, 12.2, 6.2),
    new THREE.MeshStandardMaterial({
      map: makeBuildingFacadeTexture('#253150', '#70d8ff', '#ffca70', 5, maxAniso),
      color: 0xffffff,
      roughness: 0.72,
    }),
  );
  kBody.position.set(0, 6.1, -3.1);
  karaoke.add(kBody);

  // Blue KARAOKE fascia sign
  const karaTex = makeNeonSignTexture({
    width: 384,
    height: 120,
    bg: '#163878',
    border: '#48c8ff',
    lines: [{ text: 'KARAOKE', color: '#ffffff', size: 58, y: 64 }],
    maxAniso,
  });
  const karaSign = new THREE.Mesh(
    new THREE.BoxGeometry(3.6, 0.95, 0.22),
    new THREE.MeshStandardMaterial({
      map: karaTex,
      emissiveMap: karaTex,
      emissive: '#58d0ff',
      emissiveIntensity: 0.85,
    }),
  );
  karaSign.position.set(-1.6, 3.65, 0.15);
  karaoke.add(karaSign);

  // Glowing Red Izakaya Paper Lantern (酒) hanging near alley mouth!
  const lanternTex = makeSimpleCardTexture(
    128,
    160,
    '#e83828',
    '#7a1812',
    [{ text: '酒', color: '#1b0f14', size: 78, y: 84 }],
    maxAniso,
  );
  const lantern = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 16, 12),
    new THREE.MeshStandardMaterial({
      map: lanternTex,
      emissiveMap: lanternTex,
      emissive: '#ff4a2e',
      emissiveIntensity: 1.25,
      roughness: 0.4,
    }),
  );
  lantern.scale.set(0.9, 1.25, 0.9);
  lantern.position.set(-3.35, 2.85, 0.65);
  karaoke.add(lantern);

  // Secondary vertical cyan/pink FEVER neon sign down the block
  const feverTex = makeNeonSignTexture({
    width: 256,
    height: 640,
    bg: '#16466c',
    border: '#44dcff',
    lines: [
      { text: 'F', color: '#ffffff', size: 58, y: 95 },
      { text: 'E', color: '#ffffff', size: 58, y: 165 },
      { text: 'V', color: '#ffffff', size: 58, y: 235 },
      { text: 'E', color: '#ffffff', size: 58, y: 305 },
      { text: 'R', color: '#ffffff', size: 58, y: 375 },
    ],
    arrowDown: true,
    maxAniso,
  });
  const feverSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 4.2, 1.2),
    new THREE.MeshStandardMaterial({
      map: feverTex,
      emissiveMap: feverTex,
      emissive: '#44dcff',
      emissiveIntensity: 1.05,
    }),
  );
  feverSign.position.set(1.2, 5.0, 0.9);
  karaoke.add(feverSign);

  root.add(karaoke);

  // 7. Distant Multi-Story Tokyo Skyline Across the Street & Down the Block (for rich depth!)
  const farBuildings = [
    { x: -16, z: 3.5, w: 8, h: 15, s: 7 },
    { x: 16, z: 3.5, w: 8.5, h: 16, s: 11 },
    { x: -12, z: 24.5, w: 9, h: 14, s: 15 },
    { x: 0, z: 25.0, w: 10, h: 17, s: 19 },
    { x: 12, z: 24.5, w: 9, h: 15, s: 23 },
  ];
  for (const fb of farBuildings) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(fb.w, fb.h, 7),
      new THREE.MeshStandardMaterial({
        map: makeBuildingFacadeTexture('#1b233d', '#ffca6b', '#52c8ff', fb.s, maxAniso),
        color: 0xffffff,
        roughness: 0.8,
      }),
    );
    mesh.position.set(fb.x, fb.h / 2, fb.z);
    root.add(mesh);
  }

  // Yellow round "P" Parking Sign on sidewalk curb
  const pSignPole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.8, 8), pipeMat);
  pSignPole.position.set(-10.8, 1.4, 8.2);
  const pDiscTex = makeSimpleCardTexture(
    128,
    128,
    '#f5c838',
    '#1b1420',
    [{ text: 'P', color: '#1b1420', size: 78, y: 68 }],
    maxAniso,
  );
  const pDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.36, 0.06, 20),
    new THREE.MeshStandardMaterial({
      map: pDiscTex,
      emissive: '#f5c838',
      emissiveIntensity: 0.35,
    }),
  );
  pDisc.rotation.x = Math.PI / 2;
  pDisc.position.set(-10.8, 2.85, 8.2);
  root.add(pSignPole, pDisc);

  return root;
}

// ---------- Main Pachinko Parlor Aisle & Prize Counter Kit ----------

function buildPachinkoHallAndCounter(maxAniso: number): THREE.Group {
  const root = new THREE.Group();
  const carpetTex = makeCrimsonDiamondCarpetTexture(maxAniso);
  const redGlowTex = makeGlowSpriteTexture('#ff362a');

  // ===== ZONE A: Pachinko Parlor Aisle (centered at x = 23, z = -14..4) =====
  const parlor = new THREE.Group();
  parlor.position.set(23, 0, -5);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(7.4, 22),
    new THREE.MeshStandardMaterial({
      map: carpetTex,
      color: 0xffffff,
      roughness: 0.86,
    }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0.008;
  floor.receiveShadow = true;
  parlor.add(floor);

  // Warm cream ceiling (#dfcaa6 -> Ref 02 #ccad88) + twin bright recessed fluorescent light strips!
  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(7.6, 22),
    new THREE.MeshStandardMaterial({
      color: '#e8d4b4',
      emissive: '#d4b890',
      emissiveIntensity: 0.38,
      roughness: 0.68,
    }),
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = 3.45;
  parlor.add(ceiling);

  const stripMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    emissive: '#fff4dc',
    emissiveIntensity: 1.45,
  });
  const stripFrameMat = rcMat('metal', { color: '#b8a892' }, 1, maxAniso);
  for (const sx of [-0.42, 0.42]) {
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 20.5), stripMat);
    strip.rotation.x = Math.PI / 2;
    strip.position.set(sx, 3.43, 0);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.04, 20.6), stripFrameMat);
    frame.position.set(sx, 3.45, 0);
    parlor.add(strip, frame);
  }

  // Back wall closing vanishing point
  const endWall = new THREE.Mesh(
    new THREE.PlaneGeometry(7.6, 3.6),
    new THREE.MeshStandardMaterial({ color: '#dec9a8', roughness: 0.74 }),
  );
  endWall.position.set(0, 1.8, -10.8);
  parlor.add(endWall);

  // Double rows of illuminated Pachinko machines + glossy mushroom-dome red swivel stools!
  const variants: Array<'777' | 'ocean' | 'gold'> = ['777', 'ocean', 'gold'];
  const scores = ['918', '686', '512', '804', '219', '640', '910', '448', '777'];
  for (let i = 0; i < 9; i++) {
    const zPos = 5.4 - i * 1.45;
    const leftMach = buildPachinkoStation(variants[i % 3], scores[i], maxAniso, true, redGlowTex);
    leftMach.position.set(-2.25, 0, zPos);
    leftMach.rotation.y = Math.PI / 2;
    parlor.add(leftMach);

    const rightMach = buildPachinkoStation(variants[(i + 1) % 3], scores[(i + 3) % scores.length], maxAniso, true, redGlowTex);
    rightMach.position.set(2.25, 0, zPos);
    rightMach.rotation.y = -Math.PI / 2;
    parlor.add(rightMach);
  }

  // Overhead aisle number plaques ("9", "11", "¥20 SLOTS")
  for (const [label, xOff, zOff] of [
    ['9 · ¥4', -1.8, 1.5],
    ['11 · ¥20', 1.8, -1.2],
  ] as const) {
    const signTex = makeSimpleCardTexture(
      192,
      80,
      '#fff8e6',
      '#d89c3a',
      [{ text: label, color: '#2b1b14', size: 36, y: 42 }],
      maxAniso,
    );
    const plaque = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.3, 0.06),
      new THREE.MeshStandardMaterial({
        map: signTex,
        emissiveMap: signTex,
        emissive: '#ffefc2',
        emissiveIntensity: 0.65,
      }),
    );
    plaque.position.set(xOff, 2.75, zOff);
    parlor.add(plaque);
  }

  // Stacked tower of black-and-red steel-ball buckets in the aisle!
  const towerG = tagEditable(new THREE.Group(), 'prop:ball_buckets', 'Pachinko Ball Buckets', 'prop', 'plastic');
  towerG.position.set(0.15, 0, -2.1);
  const blkMat = rcMat('plastic', { color: '#1e1922', roughness: 0.38 });
  const redMat = rcMat('plastic', { color: '#d8362a', roughness: 0.32 });
  for (let lv = 0; lv < 5; lv++) {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.28), lv % 2 === 0 ? blkMat : redMat);
    box.position.y = 0.12 + lv * 0.245;
    box.castShadow = true;
    towerG.add(box);
  }
  parlor.add(towerG);

  root.add(parlor);

  // ===== ZONE B: Prize Counter & Glass Display Case (centered at x = -20, z = -8) =====
  const counterRoom = new THREE.Group();
  counterRoom.position.set(-20, 0, -8);

  const cFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(11, 11),
    new THREE.MeshStandardMaterial({ map: carpetTex, color: 0xffffff, roughness: 0.84 }),
  );
  cFloor.rotation.x = -Math.PI / 2;
  cFloor.position.y = 0.008;
  cFloor.receiveShadow = true;
  counterRoom.add(cFloor);

  // Warm cream architectural walls
  const creamMat = new THREE.MeshStandardMaterial({ color: '#f2e4ca', roughness: 0.78 });
  const backW = new THREE.Mesh(new THREE.BoxGeometry(11, 4.4, 0.25), creamMat);
  backW.position.set(0, 2.2, -3.4);
  const leftW = new THREE.Mesh(new THREE.BoxGeometry(0.25, 4.4, 10), creamMat);
  leftW.position.set(-4.2, 2.2, 0.5);
  const cCeiling = new THREE.Mesh(new THREE.PlaneGeometry(11, 11), creamMat);
  cCeiling.rotation.x = Math.PI / 2;
  cCeiling.position.y = 4.2;
  counterRoom.add(backW, leftW, cCeiling);

  // Left-wall "THANK YOU" sign over brushed silver AUTO DOOR + red WELCOME mat
  const tyTex = makeSimpleCardTexture(
    384,
    128,
    '#fffaf0',
    '#d83c34',
    [
      { text: 'THANK YOU', color: '#2b1d1a', size: 48, y: 48 },
      { text: 'ありがとうございました', color: '#c83830', size: 22, y: 94 },
    ],
    maxAniso,
  );
  const tySign = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 0.72, 0.08),
    new THREE.MeshStandardMaterial({ map: tyTex, roughness: 0.45 }),
  );
  tySign.position.set(-2.6, 2.75, -3.22);
  const autoDoor = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 2.35, 0.08),
    new THREE.MeshStandardMaterial({ color: '#e4e0d8', roughness: 0.32, metalness: 0.3 }),
  );
  autoDoor.position.set(-2.6, 1.18, -3.22);
  const welTex = makeSimpleCardTexture(
    256,
    128,
    '#d62c2c',
    '#f5c84c',
    [
      { text: 'WELCOME', color: '#fff8e8', size: 36, y: 46 },
      { text: 'いらっしゃいませ', color: '#ffdf88', size: 22, y: 90 },
    ],
    maxAniso,
  );
  const welMat = new THREE.Mesh(
    new THREE.PlaneGeometry(1.65, 0.9),
    new THREE.MeshStandardMaterial({ map: welTex, roughness: 0.85 }),
  );
  welMat.rotation.x = -Math.PI / 2;
  welMat.position.set(-2.6, 0.018, -2.5);
  counterRoom.add(tySign, autoDoor, welMat);

  // Back-wall bold red-and-white "PRIZE COUNTER / 景品カウンター" header (Ref 04 & Ref 05 exact!)
  const pcTex = makeSimpleCardTexture(
    512,
    136,
    '#fffaf0',
    '#d62822',
    [
      { text: 'PRIZE COUNTER', color: '#2b1c18', size: 52, y: 52 },
      { text: '景品カウンター', color: '#d62822', size: 26, y: 100 },
    ],
    maxAniso,
  );
  const pcSign = new THREE.Mesh(
    new THREE.BoxGeometry(4.45, 0.94, 0.14),
    new THREE.MeshStandardMaterial({
      map: pcTex,
      emissiveMap: pcTex,
      emissive: '#fff4da',
      emissiveIntensity: 0.42,
    }),
  );
  pcSign.position.set(1.25, 3.02, -3.18);
  const pcRedBar = new THREE.Mesh(
    new THREE.BoxGeometry(4.48, 0.10, 0.16),
    rcMat('plastic', { color: '#d62822', roughness: 0.25 }),
  );
  pcRedBar.position.set(1.25, 2.52, -3.17);
  counterRoom.add(pcSign, pcRedBar);

  // Glowing shelf backpanel + 3 wood shelves packed with varied outlined snacks, tubes, shampoo & plush bears!
  const shelfGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(4.2, 2.2),
    new THREE.MeshStandardMaterial({
      color: '#fff8e8',
      emissive: '#ffe4aa',
      emissiveIntensity: 0.48,
    }),
  );
  shelfGlow.position.set(1.25, 1.48, -3.22);
  counterRoom.add(shelfGlow);

  const woodMat = rcMat('wood', { color: '#9c6234' }, 1, maxAniso);
  const prizeCols = ['#e84a3c', '#3cb496', '#f2be44', '#4e9de6', '#e672a4', '#f5d292'];
  const shelvesG = tagEditable(new THREE.Group(), 'prop:prize_shelves', 'Prize Display Shelves', 'prop', 'wood');
  for (let row = 0; row < 3; row++) {
    const sy = 1.05 + row * 0.54;
    const plank = new THREE.Mesh(applyMetricWorldUVs(new THREE.BoxGeometry(4.2, 0.06, 0.38), 1.0), woodMat);
    plank.position.set(1.25, sy, -3.05);
    shelvesG.add(plank);
    for (let item = 0; item < 11; item++) {
      const col = prizeCols[(row * 5 + item) % prizeCols.length];
      const ix = -0.65 + item * 0.38;
      if ((row + item) % 3 === 0) {
        // Cylindrical snack / chip tube
        const tube = new THREE.Mesh(
          new THREE.CylinderGeometry(0.085, 0.085, 0.34, 12),
          rcMat('plastic', { color: col, roughness: 0.28 }),
        );
        tube.position.set(ix, sy + 0.20, -3.02);
        shelvesG.add(tube);
      } else if ((row + item) % 3 === 1) {
        // Tall snack box
        const box = new THREE.Mesh(
          new THREE.BoxGeometry(0.24, 0.34, 0.16),
          rcMat('paper', { color: col, roughness: 0.45 }),
        );
        box.position.set(ix, sy + 0.20, -3.02);
        shelvesG.add(box);
      } else {
        // Mini plush bear / round canister
        const bearBody = new THREE.Mesh(
          new THREE.SphereGeometry(0.11, 10, 8),
          rcMat('fabric', { color: col }),
        );
        bearBody.position.set(ix, sy + 0.14, -3.02);
        const bearHead = new THREE.Mesh(
          new THREE.SphereGeometry(0.08, 10, 8),
          rcMat('fabric', { color: col }),
        );
        bearHead.position.set(ix, sy + 0.29, -3.02);
        shelvesG.add(bearBody, bearHead);
      }
    }
  }
  counterRoom.add(shelvesG);

  // Real 3D Glass-Front Prize Showcase Counter with diagonal glass sheen & outlined prizes inside (Ref 04 & 05!)
  const counterDeskG = tagEditable(new THREE.Group(), 'arch:prize_counter_desk', 'Prize Counter Desk', 'architecture', 'wood');
  counterDeskG.position.set(1.15, 0, -1.1);

  // Back & side wooden cabinet enclosure + lower brass plinth
  const counterBack = new THREE.Mesh(applyMetricWorldUVs(new THREE.BoxGeometry(3.84, 0.68, 0.14), 1.0), woodMat);
  counterBack.position.set(0, 0.34, -0.36);
  const counterBottom = new THREE.Mesh(applyMetricWorldUVs(new THREE.BoxGeometry(3.84, 0.14, 0.86), 1.0), woodMat);
  counterBottom.position.set(0, 0.07, 0);
  const counterSideL = new THREE.Mesh(applyMetricWorldUVs(new THREE.BoxGeometry(0.12, 0.68, 0.86), 1.0), woodMat);
  counterSideL.position.set(-1.86, 0.34, 0);
  const counterSideR = new THREE.Mesh(applyMetricWorldUVs(new THREE.BoxGeometry(0.12, 0.68, 0.86), 1.0), woodMat);
  counterSideR.position.set(1.86, 0.34, 0);
  const kickPlate = new THREE.Mesh(new THREE.BoxGeometry(3.88, 0.07, 0.89), rcMat('brass', { color: '#d4a64c' }));
  kickPlate.position.set(0, 0.035, 0);

  // Warm backlit showcase interior + middle display shelf + 3D prizes inside the glass case!
  const caseBackPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(3.6, 0.56),
    new THREE.MeshStandardMaterial({
      color: '#f5e4c8',
      emissive: '#f2c988',
      emissiveIntensity: 0.35,
      roughness: 0.55,
    }),
  );
  caseBackPanel.position.set(0, 0.41, -0.28);
  const caseMidShelf = new THREE.Mesh(
    new THREE.BoxGeometry(3.6, 0.035, 0.62),
    rcMat('wood', { color: '#c48a4c' }, 1, maxAniso),
  );
  caseMidShelf.position.set(0, 0.38, 0.02);
  counterDeskG.add(counterBack, counterBottom, counterSideL, counterSideR, kickPlate, caseBackPanel, caseMidShelf);

  // Varied 3D prizes displayed inside the glass showcase (chips, cookies, chocolate, gold tokens!)
  const casePrizes: Array<{ x: number; y: number; w: number; h: number; col: string; cyl?: boolean }> = [
    { x: -1.45, y: 0.24, w: 0.26, h: 0.20, col: '#e8523e' },
    { x: -1.05, y: 0.24, w: 0.14, h: 0.22, col: '#f2be44', cyl: true },
    { x: -0.68, y: 0.24, w: 0.28, h: 0.18, col: '#48a8e6' },
    { x: -0.25, y: 0.24, w: 0.24, h: 0.20, col: '#58b878' },
    { x: 0.22, y: 0.24, w: 0.28, h: 0.18, col: '#d872a8' },
    { x: 0.72, y: 0.24, w: 0.14, h: 0.22, col: '#e84848', cyl: true },
    { x: 1.18, y: 0.24, w: 0.30, h: 0.19, col: '#f4c852' },
    { x: -1.35, y: 0.51, w: 0.28, h: 0.20, col: '#f2c852' },
    { x: -0.82, y: 0.51, w: 0.24, h: 0.22, col: '#e85a48' },
    { x: -0.28, y: 0.51, w: 0.13, h: 0.22, col: '#42b896', cyl: true },
    { x: 0.22, y: 0.51, w: 0.28, h: 0.18, col: '#689ce8' },
    { x: 0.80, y: 0.51, w: 0.24, h: 0.20, col: '#e6b858' },
    { x: 1.32, y: 0.51, w: 0.26, h: 0.18, col: '#d64838' },
  ];
  for (const cp of casePrizes) {
    const geo = cp.cyl
      ? new THREE.CylinderGeometry(cp.w * 0.5, cp.w * 0.5, cp.h, 12)
      : new THREE.BoxGeometry(cp.w, cp.h, 0.22);
    const mesh = new THREE.Mesh(geo, rcMat('plastic', { color: cp.col, roughness: 0.32 }));
    mesh.position.set(cp.x, cp.y, 0.08);
    counterDeskG.add(mesh);
  }

  // Translucent reflective showcase front glass + crisp diagonal glass sheen streaks (Ref 04/05 iconic glass look!)
  const showcaseGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(3.62, 0.54),
    rcMat('glass', { color: '#fff2dc', opacity: 0.22, clearcoat: 1.0, roughness: 0.04 }),
  );
  showcaseGlass.position.set(0, 0.41, 0.432);
  const sheenMat = new THREE.MeshBasicMaterial({
    color: '#fff6e4',
    transparent: true,
    opacity: 0.26,
    depthWrite: false,
  });
  for (const [sx, sw] of [[-1.05, 0.20], [-0.74, 0.08], [0.48, 0.22], [0.82, 0.09]] as const) {
    const sheen = new THREE.Mesh(new THREE.PlaneGeometry(sw, 0.50), sheenMat);
    sheen.position.set(sx, 0.41, 0.436);
    sheen.rotation.z = -0.52;
    counterDeskG.add(sheen);
  }
  counterDeskG.add(showcaseGlass);

  // Sleek countertop + white cash register + blue shampoo bottle + shiny gold token bars on counter!
  const counterTop = new THREE.Mesh(
    applyMetricWorldUVs(new THREE.BoxGeometry(3.96, 0.08, 0.94), 1.0),
    rcMat('paint', { color: '#faf4e6', roughness: 0.26 }),
  );
  counterTop.position.set(0, 0.71, 0);
  const register = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.24, 0.36),
    rcMat('plastic', { color: '#eef2f8', roughness: 0.30 }),
  );
  register.position.set(1.05, 0.86, 0);
  const counterShampoo = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.06, 0.22, 12),
    rcMat('plastic', { color: '#39a8e8', roughness: 0.20 }),
  );
  counterShampoo.position.set(-0.85, 0.85, 0.15);
  const goldTokenMat = rcMat('brass', { color: '#f5cb52', roughness: 0.18, metalness: 0.92 });
  for (let ti = 0; ti < 3; ti++) {
    const tokenBar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.025, 0.065), goldTokenMat);
    tokenBar.position.set(-0.15 + ti * 0.14, 0.765, 0.18);
    counterDeskG.add(tokenBar);
  }
  counterDeskG.add(counterTop, register, counterShampoo);
  counterRoom.add(counterDeskG);

  root.add(counterRoom);
  return root;
}

// ---------- Upgraded Classic 1930s Kits (Downtown, Grocery, Suburb, Camp) ----------

function makeRoadTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#3f4552';
  g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 900; i++) {
    const x = (i * 73) % 512;
    const y = (i * 137) % 256;
    g.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.06)';
    g.fillRect(x, y, 3, 3);
  }
  g.fillStyle = '#e8c468';
  for (let x = 20; x < 512; x += 96) {
    g.fillRect(x, 122, 52, 10);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 1);
  tex.anisotropy = maxAniso;
  return tex;
}

function makeBrickTexture(baseHex: string, maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = baseHex;
  g.fillRect(0, 0, 256, 256);
  // Subtle brick shade variation + crisp mortar lines
  for (let row = 0; row < 8; row++) {
    const y = row * 32;
    const offset = row % 2 === 0 ? 0 : 32;
    for (let col = offset - 64; col < 256; col += 64) {
      g.fillStyle = (row + col) % 3 === 0 ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.04)';
      g.fillRect(col + 2, y + 2, 60, 28);
    }
  }
  g.strokeStyle = 'rgba(32,20,34,0.28)';
  g.lineWidth = 3;
  for (let row = 0; row < 8; row++) {
    const y = row * 32;
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(256, y);
    g.stroke();
    const offset = row % 2 === 0 ? 0 : 32;
    for (let col = offset; col < 256; col += 64) {
      g.beginPath();
      g.moveTo(col, y);
      g.lineTo(col, y + 32);
      g.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.anisotropy = maxAniso;
  return tex;
}

function makeCheckerFloorTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d')!;
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      g.fillStyle = (x + y) % 2 === 0 ? '#f4ead6' : '#3a8482';
      g.fillRect(x * 64, y * 64, 64, 64);
      g.strokeStyle = 'rgba(28,18,32,0.18)';
      g.lineWidth = 2;
      g.strokeRect(x * 64, y * 64, 64, 64);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.anisotropy = maxAniso;
  return tex;
}

export function buildAllEnvironmentKits(
  kits: string[],
  maxAniso: number,
  tod: TodName,
): THREE.Group {
  const root = new THREE.Group();
  const hasMallAtm = kits.includes('mall_atm');
  const hasTokyo = kits.includes('tokyo_alley');
  const hasPachinko = kits.includes('pachinko_hall');
  const hasDowntown = kits.includes('downtown');
  const hasGrocery = kits.includes('grocery');
  const hasSuburb = kits.includes('suburb');
  const hasCamp = kits.includes('camp');

  if (hasMallAtm) {
    root.add(buildMallAtmHeistSet(maxAniso));
    return root;
  }

  if (hasTokyo || hasPachinko) {
    if (hasTokyo) root.add(buildTokyoAlleyAndStreet(maxAniso));
    if (hasPachinko) root.add(buildPachinkoHallAndCounter(maxAniso));
    ensureMetricUVsOnGroup(root, 1.6);
    applyRickInkOutlines(root, { color: '#1b131e', opacity: 0.78, thresholdAngle: 28 });
    return root;
  }

  // Extended ground plane for classic kits
  const horizonGround = new THREE.Mesh(
    new THREE.PlaneGeometry(240, 240),
    new THREE.MeshStandardMaterial({
      color: hasCamp ? '#637a46' : hasSuburb ? '#6b8e50' : '#6e6860',
      roughness: 0.9,
      metalness: 0.0,
    }),
  );
  horizonGround.rotation.x = -Math.PI / 2;
  horizonGround.position.y = -0.04;
  horizonGround.receiveShadow = true;
  root.add(horizonGround);

  if (hasDowntown || (!hasSuburb && !hasCamp)) {
    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(90, 9.2),
      new THREE.MeshPhysicalMaterial({
        map: makeRoadTexture(maxAniso),
        color: 0xffffff,
        roughness: 0.72,
        clearcoat: 0.15,
      }),
    );
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, -0.01, 12.6);
    road.receiveShadow = true;
    root.add(road);

    const sidewalkMat = new THREE.MeshStandardMaterial({ color: '#d4c6b0', roughness: 0.8 });
    const nearWalk = new THREE.Mesh(new THREE.BoxGeometry(90, 0.08, 4.6), sidewalkMat);
    nearWalk.position.set(0, -0.04, 6.2);
    nearWalk.receiveShadow = true;
    const farWalk = new THREE.Mesh(new THREE.BoxGeometry(90, 0.08, 4.2), sidewalkMat);
    farWalk.position.set(0, -0.04, 18.9);
    root.add(nearWalk, farWalk);

    const shops = [
      { x: -13.5, w: 6.2, h: 6.8, wall: '#c25436', awning: '#2a666b', sign: 'BAKERY', fg: '#fbf3e0' },
      { x: -6.8, w: 6.4, h: 7.8, wall: '#d2933e', awning: '#aa341c', sign: 'HARDWARE', fg: '#fbf3e0' },
      { x: 0, w: 6.8, h: 7.2, wall: '#b0452e', awning: '#357e7a', sign: 'GROCERY', fg: '#fbf3e0' },
      { x: 7.0, w: 6.4, h: 8.4, wall: '#465e76', awning: '#c84d2c', sign: 'RIALTO', fg: '#f4ead6' },
      { x: 13.8, w: 6.2, h: 6.6, wall: '#c2743c', awning: '#283850', sign: 'BARBER', fg: '#fbf3e0' },
    ];

    const trimMat = new THREE.MeshStandardMaterial({ color: '#241a26', roughness: 0.65 });
    const windowMat = new THREE.MeshStandardMaterial({
      color: tod === 'workshop' ? '#ffcf8a' : '#85beca',
      emissive: tod === 'workshop' ? '#e89b44' : '#ffe6b8',
      emissiveIntensity: tod === 'workshop' ? 0.65 : 0.14,
      roughness: 0.16,
      metalness: 0.25,
    });

    const brickMaps = rcMaps('brick', 1, maxAniso);
    for (const sh of shops) {
      const b = tagEditable(
        new THREE.Group(),
        `arch:shop_${sh.sign.toLowerCase()}`,
        `${sh.sign} Storefront`,
        'architecture',
        'brick',
      );
      b.position.set(sh.x, 0, 1.5);
      const facade = new THREE.Mesh(
        applyMetricWorldUVs(new THREE.BoxGeometry(sh.w, sh.h, 4.4), 2.2),
        new THREE.MeshPhysicalMaterial({
          map: makeBrickTexture(sh.wall, maxAniso),
          normalMap: brickMaps.normalMap,
          normalScale: new THREE.Vector2(1.0, 1.0),
          roughnessMap: brickMaps.roughnessMap,
          aoMap: brickMaps.aoMap,
          aoMapIntensity: 0.55,
          color: 0xffffff,
          roughness: 0.84,
        }),
      );
      facade.position.y = sh.h / 2;
      facade.castShadow = true;
      facade.receiveShadow = true;
      b.add(facade);

      const cornice = new THREE.Mesh(
        new THREE.BoxGeometry(sh.w + 0.3, 0.38, 4.75),
        new THREE.MeshStandardMaterial({ color: '#e6d4aa', roughness: 0.68 }),
      );
      cornice.position.y = sh.h + 0.15;
      b.add(cornice);

      const awning = new THREE.Mesh(
        new THREE.BoxGeometry(sh.w - 0.5, 0.18, 1.45),
        new THREE.MeshStandardMaterial({ color: sh.awning, roughness: 0.62 }),
      );
      awning.position.set(0, 2.88, 2.75);
      awning.rotation.x = 0.28;
      awning.castShadow = true;
      b.add(awning);

      const signTex = makeSimpleCardTexture(
        512,
        128,
        sh.awning,
        '#221624',
        [{ text: sh.sign, color: sh.fg, size: 54, y: 66 }],
        maxAniso,
      );
      const signBoard = new THREE.Mesh(
        new THREE.BoxGeometry(sh.w - 1.1, 0.82, 0.16),
        new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.45 }),
      );
      signBoard.position.set(0, 3.68, 2.28);
      b.add(signBoard);

      // Framed display windows with dark architectural trim + mullions
      for (const wx of [-sh.w * 0.27, sh.w * 0.27]) {
        const frame = new THREE.Mesh(new THREE.BoxGeometry(1.78, 1.68, 0.14), trimMat);
        frame.position.set(wx, 1.45, 2.2);
        const glass = new THREE.Mesh(new THREE.BoxGeometry(1.58, 1.48, 0.16), windowMat);
        glass.position.set(wx, 1.45, 2.21);
        b.add(frame, glass);
      }

      const door = new THREE.Mesh(
        applyMetricWorldUVs(new THREE.BoxGeometry(1.08, 2.25, 0.14), 1.0),
        rcMat('wood', { color: '#583020' }, 1, maxAniso),
      );
      door.position.set(0, 1.12, 2.22);
      b.add(door);

      for (const ux of [-sh.w * 0.26, 0, sh.w * 0.26]) {
        const uf = new THREE.Mesh(new THREE.BoxGeometry(1.06, 1.32, 0.12), trimMat);
        uf.position.set(ux, 5.15, 2.2);
        const uw = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.18, 0.14), windowMat);
        uw.position.set(ux, 5.15, 2.21);
        b.add(uf, uw);
      }
      root.add(b);
    }

    // Cast-iron & brushed-steel street lamps with warm glow halos
    const ironMat = rcMat('steel', { color: '#2b3644' }, 1, maxAniso);
    const bulbMat = new THREE.MeshStandardMaterial({
      color: '#fff4cf',
      emissive: '#ffcf70',
      emissiveIntensity: tod === 'day' ? 0.35 : 1.25,
    });
    const lampHaloTex = makeGlowSpriteTexture('#ffd078');
    for (const lx of [-9.5, -3.2, 3.6, 10.2]) {
      const lamp = new THREE.Group();
      lamp.position.set(lx, 0, 8.2);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.4, 10), ironMat);
      base.position.y = 0.2;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.08, 3.3, 10), ironMat);
      pole.position.y = 1.95;
      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), bulbMat);
      globe.position.y = 3.75;
      const halo = new THREE.Mesh(
        new THREE.PlaneGeometry(1.4, 1.4),
        new THREE.MeshBasicMaterial({
          map: lampHaloTex,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          opacity: tod === 'day' ? 0.2 : 0.65,
        }),
      );
      halo.position.y = 3.75;
      lamp.add(base, pole, globe, halo);
      root.add(lamp);
    }
  }

  if (hasGrocery) {
    const floor = new THREE.Mesh(
      applyMetricWorldUVs(new THREE.PlaneGeometry(11, 10), 1.4),
      rcMat('tile', { map: makeCheckerFloorTexture(maxAniso), color: 0xffffff }, 1, maxAniso),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0.005, -2.5);
    floor.receiveShadow = true;
    root.add(floor);
  }

  if (hasSuburb) {
    for (const hx of [-9, 0, 9]) {
      const house = new THREE.Group();
      house.position.set(hx, 0, 0.5);
      const walls = new THREE.Mesh(
        applyMetricWorldUVs(new THREE.BoxGeometry(5.6, 3.4, 4.8), 1.8),
        rcMat('wall', { color: hx === 0 ? '#f4ead6' : '#d8e4e0' }, 1, maxAniso),
      );
      walls.position.y = 1.7;
      walls.castShadow = true;
      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(4.4, 2.2, 4),
        rcMat('brick', { color: '#7a3b22' }, 2, maxAniso),
      );
      roof.rotation.y = Math.PI / 4;
      roof.position.y = 4.5;
      house.add(walls, roof);
      root.add(house);
    }
  }

  if (hasCamp) {
    const tentMat = rcMat('fabric', { color: '#efe0c0' }, 2, maxAniso);
    for (const tx of [-5.5, 5.5]) {
      const tent = new THREE.Mesh(new THREE.ConeGeometry(2.2, 2.4, 4), tentMat);
      tent.position.set(tx, 1.2, 2.5);
      tent.rotation.y = Math.PI / 4;
      tent.castShadow = true;
      root.add(tent);
    }
  }

  ensureMetricUVsOnGroup(root, 1.6);
  applyRickInkOutlines(root, { color: '#1b131e', opacity: 0.76, thresholdAngle: 28 });
  return root;
}

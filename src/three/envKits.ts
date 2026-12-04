import * as THREE from 'three';
import type { TodName } from '../types/studio';
import {
  applyMetricWorldUVs,
  ensureMetricUVsOnGroup,
  rcMaps,
  rcMat,
  type RcMatKind,
} from './rcMaps';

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

  // Vivid vertical wet neon light reflection streaks (magenta, cyan, golden yellow, warm amber)
  const streaks = [
    { x: 180, w: 68, col: 'rgba(255, 66, 175, 0.44)' },
    { x: 260, w: 46, col: 'rgba(255, 224, 92, 0.38)' },
    { x: 370, w: 72, col: 'rgba(60, 220, 255, 0.42)' },
    { x: 490, w: 92, col: 'rgba(255, 194, 118, 0.36)' },
    { x: 640, w: 60, col: 'rgba(255, 76, 165, 0.45)' },
    { x: 740, w: 54, col: 'rgba(84, 215, 255, 0.36)' },
    { x: 855, w: 70, col: 'rgba(255, 128, 72, 0.38)' },
  ];
  for (const s of streaks) {
    const sg = g.createLinearGradient(0, 15, 0, 490);
    sg.addColorStop(0, s.col);
    sg.addColorStop(0.5, s.col.replace(/0\.\d+/, '0.18'));
    sg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = sg;
    g.fillRect(s.x - s.w / 2, 10, s.w, 480);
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

  // Architectural concrete panel grid + tie-rod holes + subtle vertical rain streaks
  g.strokeStyle = 'rgba(15, 18, 32, 0.32)';
  g.lineWidth = 3;
  for (let y = 0; y <= 512; y += 128) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(512, y);
    g.stroke();
  }
  for (let x = 0; x <= 512; x += 128) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, 512);
    g.stroke();
  }
  g.fillStyle = 'rgba(15, 18, 32, 0.25)';
  for (let y = 32; y < 512; y += 128) {
    for (let x = 32; x < 512; x += 128) {
      g.beginPath();
      g.arc(x, y, 4, 0, Math.PI * 2);
      g.arc(x + 64, y, 4, 0, Math.PI * 2);
      g.fill();
    }
  }
  // Subtle grime at bottom
  const grime = g.createLinearGradient(0, 380, 0, 512);
  grime.addColorStop(0, 'rgba(10,12,24,0)');
  grime.addColorStop(1, 'rgba(10,12,24,0.38)');
  g.fillStyle = grime;
  g.fillRect(0, 380, 512, 132);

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
  // Rich deep burgundy-crimson base (exact reference Pachinko parlor carpet!)
  g.fillStyle = '#5c141c';
  g.fillRect(0, 0, 256, 256);

  const sz = 64;
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      const cx = x * sz + sz / 2;
      const cy = y * sz + sz / 2;
      // Outer gold diamond border
      g.strokeStyle = '#c88c46';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(cx, cy - 26);
      g.lineTo(cx + 26, cy);
      g.lineTo(cx, cy + 26);
      g.lineTo(cx - 26, cy);
      g.closePath();
      g.stroke();

      // Inner dark velvet diamond
      g.fillStyle = '#3b0c12';
      g.beginPath();
      g.moveTo(cx, cy - 18);
      g.lineTo(cx + 18, cy);
      g.lineTo(cx, cy + 18);
      g.lineTo(cx - 18, cy);
      g.closePath();
      g.fill();

      // Center gold rosette dot
      g.fillStyle = '#e5aa56';
      g.beginPath();
      g.arc(cx, cy, 5, 0, Math.PI * 2);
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

/**
 * Adorable sitting calico alley cat (exact reference prop at the hidden exchange window!).
 */
function buildCalicoCat(): THREE.Group {
  const g = new THREE.Group();
  const whiteMat = new THREE.MeshStandardMaterial({ color: '#faf6ee', roughness: 0.72 });
  const orangeMat = new THREE.MeshStandardMaterial({ color: '#e67e28', roughness: 0.72 });
  const blackMat = new THREE.MeshStandardMaterial({ color: '#221b26', roughness: 0.7 });

  // Seated body
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.14, 8, 12), whiteMat);
  body.position.set(0, 0.17, 0);
  body.castShadow = true;
  g.add(body);

  // Orange & black calico patches
  const patch1 = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), orangeMat);
  patch1.position.set(0.06, 0.18, -0.02);
  const patch2 = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 10), blackMat);
  patch2.position.set(-0.06, 0.15, -0.04);
  g.add(patch1, patch2);

  // Head + pointy ears
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.105, 14, 12), whiteMat);
  head.position.set(0, 0.34, 0.03);
  g.add(head);

  const earL = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.09, 4), blackMat);
  earL.position.set(-0.062, 0.43, 0.02);
  earL.rotation.z = 0.25;
  const earR = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.09, 4), orangeMat);
  earR.position.set(0.062, 0.43, 0.02);
  earR.rotation.z = -0.25;
  g.add(earL, earR);

  // Cute dark eyes & pink nose
  const eyeGeo = new THREE.SphereGeometry(0.014, 8, 8);
  const eyeL = new THREE.Mesh(eyeGeo, blackMat);
  eyeL.position.set(-0.038, 0.35, 0.125);
  const eyeR = new THREE.Mesh(eyeGeo, blackMat);
  eyeR.position.set(0.038, 0.35, 0.125);
  const nose = new THREE.Mesh(
    new THREE.SphereGeometry(0.011, 8, 8),
    new THREE.MeshStandardMaterial({ color: '#e67c8a', roughness: 0.5 }),
  );
  nose.position.set(0, 0.325, 0.132);
  g.add(eyeL, eyeR, nose);

  // Curved upright tail
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.08, -0.09),
    new THREE.Vector3(0.09, 0.16, -0.17),
    new THREE.Vector3(0.11, 0.3, -0.14),
  ]);
  const tail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 10, 0.02, 8, false), blackMat);
  g.add(tail);

  return g;
}

/**
 * Stacked yellow/red Japanese beer crate filled with amber glass bottles (reference alley prop!).
 */
function buildBeerCrateStack(colorHex: string, levels: number): THREE.Group {
  const g = new THREE.Group();
  const crateMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.55 });
  const bottleMat = new THREE.MeshStandardMaterial({ color: '#8f4a16', roughness: 0.18, metalness: 0.12 });
  const capMat = new THREE.MeshStandardMaterial({ color: '#e8c254', roughness: 0.3, metalness: 0.6 });

  for (let lv = 0; lv < levels; lv++) {
    const y0 = lv * 0.34;
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.32, 0.44), crateMat);
    crate.position.y = y0 + 0.16;
    crate.castShadow = true;
    crate.receiveShadow = true;
    g.add(crate);

    if (lv === levels - 1) {
      // Top crate packed with amber glass bottles
      for (let bx = -2; bx <= 2; bx++) {
        for (let bz = -1; bz <= 1; bz++) {
          const b = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.032, 0.24, 8), bottleMat);
          b.position.set(bx * 0.095, y0 + 0.36, bz * 0.11);
          const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.02, 8), capMat);
          cap.position.set(bx * 0.095, y0 + 0.485, bz * 0.11);
          g.add(b, cap);
        }
      }
    }
  }
  return g;
}

/**
 * Wall-mounted Japanese AC condenser unit with circular fan grille & L-brackets.
 */
function buildACUnit(): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = rcMat('paintMetal', { color: '#cfd6e2', roughness: 0.44, metalness: 0.28 });
  const darkMat = rcMat('metal', { color: '#262d3d', roughness: 0.42, metalness: 0.78 });
  const box = new THREE.Mesh(applyMetricWorldUVs(new THREE.BoxGeometry(0.92, 0.58, 0.36), 0.9), bodyMat);
  box.castShadow = true;
  box.receiveShadow = true;
  const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.04, 16), darkMat);
  fan.rotation.x = Math.PI / 2;
  fan.position.set(-0.16, 0, 0.175);
  for (const bx of [-0.32, 0.32]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.38), darkMat);
    arm.position.set(bx, -0.31, 0);
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.36, 0.04), darkMat);
    strut.position.set(bx, -0.45, -0.15);
    g.add(arm, strut);
  }
  g.add(box, fan);
  return g;
}

/**
 * Glowing blue Japanese drink vending machine (reference alley left wall!).
 */
function buildBlueVendingMachine(maxAniso: number): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = rcMat('paintMetal', {
    color: '#1b6fc8',
    roughness: 0.28,
    metalness: 0.26,
    clearcoat: 0.75,
  }, 1, maxAniso);
  const body = new THREE.Mesh(applyMetricWorldUVs(new THREE.BoxGeometry(1.02, 1.88, 0.68), 1.2), bodyMat);
  body.position.y = 0.94;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Backlit drink display window
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#dbf3ff';
  ctx.fillRect(0, 0, 256, 256);
  const cols = ['#e64234', '#32b86a', '#f2b830', '#3896e8', '#e86892'];
  for (let row = 0; row < 3; row++) {
    ctx.fillStyle = '#b4cee0';
    ctx.fillRect(10, 70 + row * 80, 236, 8);
    for (let col = 0; col < 6; col++) {
      ctx.fillStyle = cols[(row * 3 + col) % cols.length];
      ctx.fillRect(20 + col * 36, 24 + row * 80, 24, 44);
    }
  }
  const winTex = new THREE.CanvasTexture(c);
  winTex.colorSpace = THREE.SRGBColorSpace;
  winTex.anisotropy = maxAniso;

  const win = new THREE.Mesh(
    new THREE.PlaneGeometry(0.84, 0.92),
    new THREE.MeshStandardMaterial({
      map: winTex,
      emissiveMap: winTex,
      emissive: '#8cd8f5',
      emissiveIntensity: 0.72,
      roughness: 0.16,
    }),
  );
  win.position.set(0, 1.26, 0.346);
  g.add(win);

  const slot = new THREE.Mesh(
    new THREE.BoxGeometry(0.74, 0.26, 0.08),
    rcMat('metal', { color: '#141a26', roughness: 0.45, metalness: 0.6 }),
  );
  slot.position.set(0, 0.32, 0.33);
  g.add(slot);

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
): THREE.Group {
  const g = new THREE.Group();
  const cabMat = rcMat('paintMetal', { color: '#191620', roughness: 0.28, metalness: 0.42 }, 1, maxAniso);
  const chromeMat = rcMat('metal', { color: '#e2e8f2', roughness: 0.14, metalness: 0.94 }, 1, maxAniso);
  const redVinylMat = rcMat('plastic', {
    color: '#c92228',
    roughness: 0.22,
    metalness: 0.06,
    clearcoat: 0.88,
    clearcoatRoughness: 0.14,
  });

  // Main dark glossy machine cabinet
  const cab = new THREE.Mesh(applyMetricWorldUVs(new THREE.BoxGeometry(0.86, 2.25, 0.52), 1.0), cabMat);
  cab.position.set(0, 1.125, -0.26);
  cab.castShadow = true;
  cab.receiveShadow = true;
  g.add(cab);

  // Illuminated game screen
  const screenTex = makePachinkoScreenTexture(variant, maxAniso);
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.68, 0.94),
    new THREE.MeshStandardMaterial({
      map: screenTex,
      emissiveMap: screenTex,
      emissive: '#ffffff',
      emissiveIntensity: variant === '777' ? 1.1 : 0.72,
      roughness: 0.18,
    }),
  );
  screen.position.set(0, 1.32, 0.008);
  g.add(screen);

  // Top digital red LED counter box
  const ledTex = makeSimpleCardTexture(
    160,
    64,
    '#120c10',
    '#3a2a30',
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
  led.position.set(0, 1.98, 0.008);
  g.add(led);

  // Metallic chrome ball tray ledge
  const tray = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.09, 0.22), chromeMat);
  tray.position.set(0, 0.76, 0.08);
  g.add(tray);

  if (includeStool) {
    // Glossy red swivel barstool on chrome pedestal
    const stool = new THREE.Group();
    stool.position.set(0, 0, 0.68);
    const basePlate = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.23, 0.035, 14), chromeMat);
    basePlate.position.y = 0.02;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.5, 10), chromeMat);
    pole.position.y = 0.26;
    const footRing = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.015, 8, 16), chromeMat);
    footRing.rotation.x = Math.PI / 2;
    footRing.position.y = 0.2;
    const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.13, 18), redVinylMat);
    seat.position.y = 0.54;
    seat.castShadow = true;
    stool.add(basePlate, pole, footRing, seat);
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
      roughness: 0.28,
      metalness: 0.12,
      clearcoat: 0.65,
      clearcoatRoughness: 0.22,
      envMapIntensity: 0.95,
    }),
  );
  wetRoad.rotation.x = -Math.PI / 2;
  wetRoad.position.set(0, -0.005, 13.6);
  wetRoad.receiveShadow = true;
  root.add(wetRoad);

  // Sidewalks & Alley Pavement with metric world UVs + matte PBR concrete
  const sidewalkMat = rcMat('concrete', { color: '#333b56', roughness: 0.88, metalness: 0.0 }, 1, maxAniso);
  const sidewalk = new THREE.Mesh(applyMetricWorldUVs(new THREE.BoxGeometry(84, 0.08, 3.6), 2.2), sidewalkMat);
  sidewalk.position.set(0, -0.035, 6.2);
  sidewalk.receiveShadow = true;
  root.add(sidewalk);

  const alleyFloorGeo = applyMetricWorldUVs(new THREE.PlaneGeometry(5.2, 11.5), 1.8);
  const alleyFloor = new THREE.Mesh(
    alleyFloorGeo,
    rcMat('asphalt', {
      color: '#252c48',
      roughness: 0.30,
      metalness: 0.12,
      clearcoat: 0.62,
      clearcoatRoughness: 0.24,
      envMapIntensity: 0.95,
    }, 1, maxAniso),
  );
  alleyFloor.rotation.x = -Math.PI / 2;
  alleyFloor.position.set(0, 0.004, 0.4);
  alleyFloor.receiveShadow = true;
  root.add(alleyFloor);

  // Warm golden bounce pool on alley floor right beneath the exchange window
  const floorWarmPool = new THREE.Mesh(
    new THREE.PlaneGeometry(4.2, 4.8),
    new THREE.MeshBasicMaterial({
      map: glowAmberTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      opacity: 0.38,
    }),
  );
  floorWarmPool.rotation.x = -Math.PI / 2;
  floorWarmPool.position.set(0, 0.012, -1.8);
  root.add(floorWarmPool);

  // Cyan bounce pool from blue vending machine
  const floorCyanPool = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 3.4),
    new THREE.MeshBasicMaterial({
      map: glowCyanTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      opacity: 0.28,
    }),
  );
  floorCyanPool.rotation.x = -Math.PI / 2;
  floorCyanPool.position.set(-0.9, 0.012, 1.5);
  root.add(floorCyanPool);

  // 2. Narrow Back-Alley Walls + Concrete Panels (PBR height-derived normal/roughness/AO + world UVs) + Architectural Baseboards
  const concreteTex = makeConcretePanelTexture('#3f4b6e', maxAniso);
  const concreteMaps = rcMaps('concrete', 1, maxAniso);
  const concreteMat = new THREE.MeshPhysicalMaterial({
    map: concreteTex,
    normalMap: concreteMaps.normalMap,
    normalScale: new THREE.Vector2(0.95, 0.95),
    roughnessMap: concreteMaps.roughnessMap,
    aoMap: concreteMaps.aoMap,
    aoMapIntensity: 0.68,
    bumpMap: concreteMaps.bumpMap,
    bumpScale: 0.008,
    color: 0xffffff,
    roughness: 0.92,
    metalness: 0,
    envMapIntensity: 0.26,
  });
  const curbMat = rcMat('concrete', { color: '#242b42', roughness: 0.92 }, 1, maxAniso);

  const alleyWallsG = tagEditable(new THREE.Group(), 'arch:alley_walls', 'Alley Concrete Walls', 'architecture', 'concrete');
  const leftWall = new THREE.Mesh(applyMetricWorldUVs(new THREE.BoxGeometry(0.4, 9.5, 10.6), 2.4), concreteMat);
  leftWall.position.set(-2.4, 4.75, 0.2);
  leftWall.receiveShadow = true;
  const leftCurb = new THREE.Mesh(applyMetricWorldUVs(new THREE.BoxGeometry(0.14, 0.24, 10.6), 1.2), curbMat);
  leftCurb.position.set(-2.15, 0.12, 0.2);
  const rightWall = new THREE.Mesh(applyMetricWorldUVs(new THREE.BoxGeometry(0.4, 9.5, 10.6), 2.4), concreteMat);
  rightWall.position.set(2.4, 4.75, 0.2);
  rightWall.receiveShadow = true;
  const rightCurb = new THREE.Mesh(applyMetricWorldUVs(new THREE.BoxGeometry(0.14, 0.24, 10.6), 1.2), curbMat);
  rightCurb.position.set(2.15, 0.12, 0.2);
  const backWall = new THREE.Mesh(applyMetricWorldUVs(new THREE.BoxGeometry(5.2, 9.5, 0.45), 2.4), concreteMat);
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

  // Wall-mounted AC condenser units (back wall + right wall, exact reference silhouette!)
  const ac1 = tagEditable(buildACUnit(), 'prop:ac_left', 'AC Unit (Back Left)', 'prop', 'paintMetal');
  ac1.position.set(-0.85, 4.2, -3.72);
  const ac2 = tagEditable(buildACUnit(), 'prop:ac_right', 'AC Unit (Back Right)', 'prop', 'paintMetal');
  ac2.position.set(1.25, 3.85, -3.72);
  const ac3 = tagEditable(buildACUnit(), 'prop:ac_side', 'AC Unit (Side Wall)', 'prop', 'paintMetal');
  ac3.rotation.y = -Math.PI / 2;
  ac3.position.set(2.02, 2.85, -0.4);
  root.add(ac1, ac2, ac3);

  // Upper barred security window on back wall
  const barWin = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.9, 0.12),
    rcMat('glass', { color: '#1b2238', roughness: 0.18 }),
  );
  barWin.position.set(0, 5.5, -3.86);
  root.add(barWin);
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

  // 3. HERO FOCAL POINT: The Glowing Secret Exchange Window (z = -3.85)
  const winGroup = tagEditable(new THREE.Group(), 'arch:exchange_window', 'Secret Exchange Window', 'architecture', 'wood');
  winGroup.position.set(0, 1.48, -3.86);

  // Outer recessed dark aluminum frame + top lintel trim
  const frameMat = rcMat('metal', { color: '#2b3248', roughness: 0.34, metalness: 0.78 }, 1, maxAniso);
  const frameBox = new THREE.Mesh(applyMetricWorldUVs(new THREE.BoxGeometry(1.68, 1.24, 0.16), 1.0), frameMat);
  const lintelTrim = new THREE.Mesh(applyMetricWorldUVs(new THREE.BoxGeometry(1.86, 0.10, 0.24), 1.0), frameMat);
  lintelTrim.position.set(0, 0.65, 0.04);
  winGroup.add(frameBox, lintelTrim);

  // Warm golden-amber interior panel (rich warm glow without solid-white clipping)
  const interiorGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.48, 0.96),
    new THREE.MeshStandardMaterial({
      color: '#ffd98a',
      emissive: '#f29e38',
      emissiveIntensity: 0.72,
      roughness: 0.35,
    }),
  );
  interiorGlow.position.set(0, -0.06, 0.085);
  winGroup.add(interiorGlow);

  // Volumetric soft golden halo radiating out from the exchange window
  const windowHalo = new THREE.Mesh(
    new THREE.PlaneGeometry(3.6, 3.2),
    new THREE.MeshBasicMaterial({
      map: glowAmberTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      opacity: 0.42,
    }),
  );
  windowHalo.position.set(0, 0.02, 0.22);
  winGroup.add(windowHalo);

  // Half-raised corrugated brushed-steel roll-up shutter + translucent reflective window glass pane + mullions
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

  // Real translucent reflective glass pane with subtle center mullion (NEVER an opaque rectangle)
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

  // Warm wooden transaction ledge (PBR anisotropic wood grain)
  const woodSill = new THREE.Mesh(
    applyMetricWorldUVs(new THREE.BoxGeometry(1.76, 0.11, 0.38), 0.8),
    rcMat('wood', { color: '#b87638' }, 1, maxAniso),
  );
  woodSill.position.set(0, -0.58, 0.18);
  winGroup.add(woodSill);

  // Crisp red hanging OPEN sign inside window (toneMapped: false so it never washes out)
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

  // Glazed porcelain Maneki-neko lucky cat figurine on right sill corner
  const neko = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.068, 0.11, 6, 10),
    rcMat('ceramic', { color: '#fffcf5' }, 1, maxAniso),
  );
  neko.position.set(0.58, -0.42, 0.22);
  const nekoCollar = new THREE.Mesh(
    new THREE.TorusGeometry(0.068, 0.014, 6, 12),
    rcMat('fabric', { color: '#d8322c' }, 1, maxAniso),
  );
  nekoCollar.rotation.x = Math.PI / 2;
  nekoCollar.position.set(0.58, -0.42, 0.22);
  winGroup.add(neko, nekoCollar);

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
  winGroup.add(addrPlate, licFrame, mailbox);

  root.add(winGroup);

  // 4. Alley Ground Props (Blue Vending Machine, Beer Crates, Bicycle, Plant, Calico Cat, Wooden Table)
  const vending = tagEditable(buildBlueVendingMachine(maxAniso), 'prop:vending_machine', 'Blue Vending Machine', 'prop', 'paintMetal');
  vending.rotation.y = Math.PI / 2;
  vending.position.set(-1.82, 0, 1.55);
  root.add(vending);

  const crateStack1 = tagEditable(buildBeerCrateStack('#e8c238', 3), 'prop:beer_crates_yellow', 'Yellow Beer Crates', 'prop', 'plastic');
  crateStack1.position.set(1.62, 0, 0.7);
  const crateStack2 = tagEditable(buildBeerCrateStack('#d6382e', 2), 'prop:beer_crates_red', 'Red Beer Crates', 'prop', 'plastic');
  crateStack2.position.set(1.62, 0, 1.45);
  const crateTable = tagEditable(buildBeerCrateStack('#d89c46', 2), 'prop:crate_table', 'Alley Crate Table', 'prop', 'wood');
  crateTable.scale.set(1.15, 0.95, 0.9);
  crateTable.position.set(-1.58, 0, -1.65);
  root.add(crateStack1, crateStack2, crateTable);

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

  // 5. HERO EXTERIOR FACADE: "PRIZE HALL / PACHINKO · SLOTS" (left of alley entrance, x = -6.8, z = 4.6)
  const prizeHall = tagEditable(new THREE.Group(), 'arch:prize_hall', 'Prize Hall Facade', 'architecture', 'concrete');
  prizeHall.position.set(-6.8, 0, 4.6);

  const hallBody = new THREE.Mesh(
    new THREE.BoxGeometry(8.4, 11.5, 6.2),
    new THREE.MeshStandardMaterial({
      map: makeBuildingFacadeTexture('#2b334f', '#ffd27a', '#6ad4ff', 2, maxAniso),
      color: 0xffffff,
      roughness: 0.72,
    }),
  );
  hallBody.position.set(0, 5.75, -3.1);
  hallBody.castShadow = true;
  prizeHall.add(hallBody);

  // Upper magenta marquee "新台入替 / NEW MACHINES"
  const newMachTex = makeNeonSignTexture({
    width: 512,
    height: 160,
    bg: '#4d1448',
    border: '#ff52b8',
    lines: [
      { text: '新台入替', color: '#ffe570', size: 46, y: 56 },
      { text: 'NEW MACHINES', color: '#ffffff', size: 34, y: 112 },
    ],
    maxAniso,
  });
  const newMachBoard = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 1.25, 0.22),
    new THREE.MeshStandardMaterial({
      map: newMachTex,
      emissiveMap: newMachTex,
      emissive: '#ff88cc',
      emissiveIntensity: 0.75,
    }),
  );
  newMachBoard.position.set(0, 4.75, 0.14);
  prizeHall.add(newMachBoard);

  // Gold-lettered dark bronze fascia: "PRIZE HALL / PACHINKO · SLOTS"
  const hallTitleTex = makeNeonSignTexture({
    width: 512,
    height: 180,
    bg: '#2c1e18',
    border: '#e5b858',
    lines: [
      { text: 'PRIZE HALL', color: '#ffe08a', size: 64, y: 68 },
      { text: 'PACHINKO  ·  SLOTS', color: '#f2c86c', size: 28, y: 132 },
    ],
    maxAniso,
  });
  const hallTitle = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 1.35, 0.26),
    new THREE.MeshStandardMaterial({
      map: hallTitleTex,
      emissiveMap: hallTitleTex,
      emissive: '#ffcf68',
      emissiveIntensity: 0.65,
    }),
  );
  hallTitle.position.set(0, 3.35, 0.16);
  prizeHall.add(hallTitle);

  // Brushed steel sliding AUTO DOOR with translucent glass, mullions, and warm interior hall glow
  const doorSteelMat = rcMat('steel', { color: '#454e62' }, 1, maxAniso);
  const doorGlassMat = rcMat('glass', { color: '#d8eaff', opacity: 0.26 }, 1, maxAniso);
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(2.64, 2.58, 0.24), doorSteelMat);
  doorFrame.position.set(0, 1.29, 0.08);
  const doorInterior = new THREE.Mesh(
    new THREE.PlaneGeometry(2.22, 2.34),
    new THREE.MeshStandardMaterial({
      color: '#f2d49a',
      emissive: '#e8a446',
      emissiveIntensity: 0.52,
      roughness: 0.65,
    }),
  );
  doorInterior.position.set(0, 1.22, 0.205);
  // Subtle silhouette shelves / glowing machine columns inside the entrance
  const insideColMat = new THREE.MeshStandardMaterial({
    color: '#6d3e34',
    emissive: '#a84438',
    emissiveIntensity: 0.25,
    roughness: 0.7,
  });
  for (const ix of [-0.72, 0.72]) {
    const col = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 1.78), insideColMat);
    col.position.set(ix, 1.05, 0.208);
    prizeHall.add(col);
  }
  const doorGlass = new THREE.Mesh(new THREE.PlaneGeometry(2.22, 2.34), doorGlassMat);
  doorGlass.position.set(0, 1.22, 0.22);
  const centerStile = new THREE.Mesh(new THREE.BoxGeometry(0.07, 2.38, 0.06), doorSteelMat);
  centerStile.position.set(0, 1.22, 0.23);
  const midRail = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.06, 0.06), doorSteelMat);
  midRail.position.set(0, 1.02, 0.23);
  const transomBar = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.07, 0.06), doorSteelMat);
  transomBar.position.set(0, 2.02, 0.23);
  const safetyStripe = new THREE.Mesh(
    new THREE.PlaneGeometry(2.16, 0.05),
    new THREE.MeshBasicMaterial({ color: '#e5b858' }),
  );
  safetyStripe.position.set(0, 1.38, 0.226);
  prizeHall.add(doorFrame, doorInterior, doorGlass, centerStile, midRail, transomBar, safetyStripe);

  // Iconic Tall Vertical Glowing Neon "PACHINKO ↓" Sign projecting over the street!
  const pachinkoSignTex = makeNeonSignTexture({
    width: 256,
    height: 768,
    bg: '#5c144a',
    border: '#ff42b0',
    lines: [
      { text: 'パチンコ', color: '#ffe878', size: 44, y: 78 },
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
    emissive: '#ff88d0',
    emissiveIntensity: 1.25,
    roughness: 0.2,
  });
  const pachinkoSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 4.8, 1.45),
    [
      pachinkoSignMat,
      pachinkoSignMat,
      new THREE.MeshStandardMaterial({ color: '#2b142c' }),
      new THREE.MeshStandardMaterial({ color: '#2b142c' }),
      pachinkoSignMat,
      pachinkoSignMat,
    ],
  );
  pachinkoSign.position.set(2.35, 5.4, 1.05);
  prizeHall.add(pachinkoSign);

  // Soft magenta neon halo around the PACHINKO sign
  const neonHalo = new THREE.Mesh(
    new THREE.PlaneGeometry(4.2, 6.2),
    new THREE.MeshBasicMaterial({
      map: glowMagentaTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      opacity: 0.45,
    }),
  );
  neonHalo.position.set(2.35, 5.4, 1.85);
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

  // ===== ZONE A: Pachinko Parlor Aisle (centered at x = 23, z = -14..4) =====
  const parlor = new THREE.Group();
  parlor.position.set(23, 0, -5);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(7.4, 22),
    new THREE.MeshStandardMaterial({
      map: carpetTex,
      color: 0xffffff,
      roughness: 0.84,
    }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0.008;
  floor.receiveShadow = true;
  parlor.add(floor);

  // Warm cream ceiling + blazing central recessed fluorescent light strip!
  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(7.6, 22),
    new THREE.MeshStandardMaterial({ color: '#e6d8be', roughness: 0.78 }),
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = 3.45;
  parlor.add(ceiling);

  const lightStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(0.68, 20.5),
    new THREE.MeshStandardMaterial({
      color: '#ffffff',
      emissive: '#fff4d6',
      emissiveIntensity: 1.8,
    }),
  );
  lightStrip.rotation.x = Math.PI / 2;
  lightStrip.position.y = 3.43;
  parlor.add(lightStrip);

  // Back wall closing vanishing point
  const endWall = new THREE.Mesh(
    new THREE.PlaneGeometry(7.6, 3.6),
    new THREE.MeshStandardMaterial({ color: '#dfd2b8', roughness: 0.78 }),
  );
  endWall.position.set(0, 1.8, -10.8);
  parlor.add(endWall);

  // Double rows of illuminated Pachinko machines + glossy red swivel stools!
  const variants: Array<'777' | 'ocean' | 'gold'> = ['777', 'ocean', 'gold'];
  const scores = ['795', '396', '512', '804', '219', '640', '910', '448', '777'];
  for (let i = 0; i < 9; i++) {
    const zPos = 5.4 - i * 1.45;
    const leftMach = buildPachinkoStation(variants[i % 3], scores[i], maxAniso, true);
    leftMach.position.set(-2.25, 0, zPos);
    leftMach.rotation.y = Math.PI / 2;
    parlor.add(leftMach);

    const rightMach = buildPachinkoStation(variants[(i + 1) % 3], scores[(i + 3) % scores.length], maxAniso, true);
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

  // Back-wall "PRIZE COUNTER" sign + backlit tiered prize shelves!
  const pcTex = makeSimpleCardTexture(
    512,
    128,
    '#fffaf0',
    '#5e3b24',
    [
      { text: 'PRIZE COUNTER', color: '#2b1c18', size: 54, y: 52 },
      { text: '景品カウンター', color: '#a84830', size: 24, y: 96 },
    ],
    maxAniso,
  );
  const pcSign = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 0.92, 0.14),
    new THREE.MeshStandardMaterial({
      map: pcTex,
      emissiveMap: pcTex,
      emissive: '#fff4da',
      emissiveIntensity: 0.35,
    }),
  );
  pcSign.position.set(1.25, 3.02, -3.18);
  counterRoom.add(pcSign);

  // Glowing shelf backpanel + 3 wood shelves packed with colorful snacks, shampoo, & plush bears!
  const shelfGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(4.2, 2.2),
    new THREE.MeshStandardMaterial({
      color: '#fff8e4',
      emissive: '#ffdf9a',
      emissiveIntensity: 0.55,
    }),
  );
  shelfGlow.position.set(1.25, 1.48, -3.22);
  counterRoom.add(shelfGlow);

  const woodMat = rcMat('wood', { color: '#8f5830' }, 1, maxAniso);
  const prizeCols = ['#e85848', '#48b896', '#f2be44', '#54a2e8', '#e678a8', '#f5d292'];
  const shelvesG = tagEditable(new THREE.Group(), 'prop:prize_shelves', 'Prize Display Shelves', 'prop', 'wood');
  for (let row = 0; row < 3; row++) {
    const sy = 1.05 + row * 0.54;
    const plank = new THREE.Mesh(applyMetricWorldUVs(new THREE.BoxGeometry(4.2, 0.06, 0.38), 1.0), woodMat);
    plank.position.set(1.25, sy, -3.05);
    shelvesG.add(plank);
    for (let item = 0; item < 11; item++) {
      const col = prizeCols[(row * 5 + item) % prizeCols.length];
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.32, 0.18),
        rcMat('plastic', { color: col, roughness: 0.38 }),
      );
      box.position.set(-0.65 + item * 0.38, sy + 0.19, -3.02);
      shelvesG.add(box);
    }
  }
  counterRoom.add(shelvesG);

  // Front Glass & Wood Prize Counter + Glowing Display Case (CHIPS / COOKIES) + Cash Register!
  const counterDeskG = tagEditable(new THREE.Group(), 'arch:prize_counter_desk', 'Prize Counter Desk', 'architecture', 'wood');
  counterDeskG.position.set(1.15, 0, -1.1);
  const counterBase = new THREE.Mesh(applyMetricWorldUVs(new THREE.BoxGeometry(3.8, 0.68, 0.85), 1.1), woodMat);
  counterBase.position.set(0, 0.34, 0);
  counterBase.castShadow = true;
  counterBase.receiveShadow = true;
  const kickPlate = new THREE.Mesh(new THREE.BoxGeometry(3.82, 0.08, 0.87), rcMat('brass', { color: '#c89b44' }));
  kickPlate.position.set(0, 0.04, 0);
  counterDeskG.add(counterBase, kickPlate);

  const glassCaseTex = makeSimpleCardTexture(
    512,
    192,
    '#2c2224',
    '#d8a862',
    [
      { text: 'CHIPS    ·    COOKIES    ·    CHOCO', color: '#ffe578', size: 28, y: 52 },
      { text: 'PRIZE DISPLAY', color: '#ffffff', size: 32, y: 128 },
    ],
    maxAniso,
  );
  const glassFront = new THREE.Mesh(
    new THREE.PlaneGeometry(3.45, 0.54),
    new THREE.MeshStandardMaterial({
      map: glassCaseTex,
      emissiveMap: glassCaseTex,
      emissive: '#ffcf70',
      emissiveIntensity: 0.4,
      roughness: 0.15,
    }),
  );
  glassFront.position.set(0, 0.35, 0.435);
  counterDeskG.add(glassFront);

  // Sleek countertop + white cash register + blue shampoo bottle prop on counter!
  const counterTop = new THREE.Mesh(
    applyMetricWorldUVs(new THREE.BoxGeometry(3.96, 0.08, 0.94), 1.0),
    rcMat('paint', { color: '#faf4e6', roughness: 0.28 }),
  );
  counterTop.position.set(0, 0.71, 0);
  const register = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.24, 0.36),
    rcMat('plastic', { color: '#eef2f8', roughness: 0.32 }),
  );
  register.position.set(1.05, 0.86, 0);
  const counterShampoo = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.06, 0.22, 12),
    rcMat('plastic', { color: '#39a8e8', roughness: 0.22 }),
  );
  counterShampoo.position.set(-0.85, 0.85, 0.15);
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
  const hasTokyo = kits.includes('tokyo_alley');
  const hasPachinko = kits.includes('pachinko_hall');
  const hasDowntown = kits.includes('downtown');
  const hasGrocery = kits.includes('grocery');
  const hasSuburb = kits.includes('suburb');
  const hasCamp = kits.includes('camp');

  if (hasTokyo || hasPachinko) {
    if (hasTokyo) root.add(buildTokyoAlleyAndStreet(maxAniso));
    if (hasPachinko) root.add(buildPachinkoHallAndCounter(maxAniso));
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
  return root;
}

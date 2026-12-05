import * as THREE from 'three';
import { applyRickInkOutlines } from './rickOutlines';
import { applyMetricWorldUVs, ensureMetricUVsOnGroup, rcMat, type RcMatKind } from './rcMaps';
import {
  paintCard,
  CARD_SHAPE,
  CARD_COL,
  type CardKind,
} from '../../studio/src/engine/world/cards';
import {
  addBrochureRack,
  addDetailedMallPlant,
  addGumballMachine,
  addMallBenchWithClutter,
  addMallDirectoryKiosk,
  addMallEscalator,
  addMallTrashBin,
  addMallUpperArchitecture,
  addStanchionPair,
  addStorefrontBay,
  addWestGlassEntrance,
  addWetFloorSign,
} from './mallProps';
import { computeScene1AtmState, computeScene3AtmProps } from './scene1Choreo';
import { buildTechWorkshopZone } from './workshopProps';

const NOINK = 3;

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

function makeCanvasSign(
  lines: [string, number, string][],
  opts: {
    w?: number;
    h?: number;
    bg: string;
    border?: string;
    inner?: string;
    maxAniso: number;
  },
): THREE.CanvasTexture {
  const w = opts.w ?? 768;
  const h = opts.h ?? 256;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  g.fillStyle = opts.bg;
  g.fillRect(0, 0, w, h);

  if (opts.border) {
    g.strokeStyle = opts.border;
    g.lineWidth = Math.max(8, Math.round(h * 0.05));
    g.strokeRect(10, 10, w - 20, h - 20);
  }
  if (opts.inner) {
    g.strokeStyle = opts.inner;
    g.lineWidth = 4;
    g.strokeRect(24, 24, w - 48, h - 48);
  }

  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const totalWeight = lines.reduce((acc, l) => acc + l[1], 0) || 1;
  let yCursor = h * 0.16;
  const availH = h * 0.68;

  for (const [text, weight, color] of lines) {
    const bandH = (availH * weight) / totalWeight;
    const fontSize = Math.min(
      Math.round(bandH * 0.78),
      Math.round((w * 0.86) / Math.max(4, text.length * 0.56)),
    );
    g.font = `900 ${Math.max(18, fontSize)}px "Inter", system-ui, sans-serif`;
    g.fillStyle = color;
    g.fillText(text, w / 2, yCursor + bandH / 2);
    yCursor += bandH;
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = opts.maxAniso;
  return tex;
}

/** Realistic high-detail ATM LCD monitor UI texture (header bar, prompt, PIN/cash display, 4x2 side softkey labels) */
function makeAtmScreenTex(opts: {
  bankName: string;
  headline: string;
  subline: string;
  bgTop: string;
  bgBot: string;
  accent: string;
  leftLabels: string[];
  rightLabels: string[];
  maxAniso: number;
}): THREE.CanvasTexture {
  const w = 512;
  const h = 384;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;

  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, opts.bgTop);
  grad.addColorStop(1, opts.bgBot);
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);

  // Header band
  g.fillStyle = opts.accent;
  g.fillRect(0, 0, w, 58);
  g.fillStyle = '#ffffff';
  g.font = '900 26px "Inter", system-ui, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(opts.bankName, w / 2, 30);

  // Center prompt card
  g.fillStyle = 'rgba(255,255,255,0.12)';
  g.beginPath();
  g.roundRect(108, 92, w - 216, 178, 12);
  g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.38)';
  g.lineWidth = 3;
  g.stroke();

  g.fillStyle = '#e8fbff';
  g.font = '800 26px "Inter", system-ui, sans-serif';
  g.fillText(opts.headline, w / 2, 146);

  g.fillStyle = '#ffe57a';
  g.font = '900 44px "Inter", system-ui, sans-serif';
  g.fillText(opts.subline, w / 2, 212);

  // Left & Right softkey menu tabs matching physical side buttons
  g.font = '800 15px "Inter", system-ui, sans-serif';
  for (let i = 0; i < 4; i++) {
    const y = 104 + i * 64;
    if (opts.leftLabels[i]) {
      g.fillStyle = 'rgba(255,255,255,0.22)';
      g.fillRect(8, y - 16, 88, 32);
      g.fillStyle = '#ffffff';
      g.textAlign = 'left';
      g.fillText(opts.leftLabels[i], 14, y + 1);
    }
    if (opts.rightLabels[i]) {
      g.fillStyle = 'rgba(255,255,255,0.22)';
      g.fillRect(w - 96, y - 16, 88, 32);
      g.fillStyle = '#ffffff';
      g.textAlign = 'right';
      g.fillText(opts.rightLabels[i], w - 14, y + 1);
    }
  }

  // Subtle bottom status bar
  g.fillStyle = 'rgba(0,0,0,0.3)';
  g.fillRect(0, h - 34, w, 34);
  g.fillStyle = '#bce6f2';
  g.font = '700 14px "Inter", system-ui, sans-serif';
  g.textAlign = 'center';
  g.fillText('PRESS ENTER TO CONTINUE  ·  24H SERVICE', w / 2, h - 16);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = opts.maxAniso;
  return tex;
}

/** Crisp printed paper receipt slip texture for the fake mall ATM */
function makeReceiptTex(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 384;
  const g = c.getContext('2d')!;
  g.fillStyle = '#fbf8ef';
  g.fillRect(0, 0, 256, 384);
  g.strokeStyle = '#d4cab6';
  g.lineWidth = 4;
  g.strokeRect(8, 8, 240, 368);
  g.fillStyle = '#222026';
  g.textAlign = 'center';
  g.font = '900 26px "Inter", monospace';
  g.fillText('ATM RECEIPT', 128, 56);
  g.fillRect(28, 76, 200, 3);
  g.fillStyle = '#c83a32';
  g.font = '900 24px "Inter", sans-serif';
  g.fillText('TRANSACTION', 128, 140);
  g.fillText('COULD NOT BE', 128, 174);
  g.fillText('PROCESSED', 128, 208);
  g.fillStyle = '#5c5866';
  g.font = '700 16px monospace';
  g.fillText('ERR: NO BANK LINK', 128, 272);
  g.fillText('PLEASE TRY AGAIN', 128, 304);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

/** Crisp illustrated $100 banknote texture for the dispensing NY ATM cash */
function makeDollarBillTex(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = '#d8e8c8';
  g.fillRect(0, 0, 256, 128);
  g.strokeStyle = '#2e6f42';
  g.lineWidth = 10;
  g.strokeRect(10, 10, 236, 108);
  g.strokeStyle = '#48935b';
  g.lineWidth = 3;
  g.strokeRect(22, 22, 212, 84);
  // Center portrait medallion
  g.beginPath();
  g.ellipse(128, 64, 34, 40, 0, 0, Math.PI * 2);
  g.fillStyle = '#b9d4a6';
  g.fill();
  g.strokeStyle = '#245834';
  g.lineWidth = 4;
  g.stroke();
  g.fillStyle = '#1e5230';
  g.font = '900 26px "Inter", sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('100', 52, 42);
  g.fillText('100', 204, 86);
  g.font = '900 30px "Inter", sans-serif';
  g.fillText('$', 128, 66);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

/** Detailed gold court seal texture for Judge's Bench */
function makeCourtSealTex(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#d4a644';
  g.beginPath();
  g.arc(128, 128, 124, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = '#5c3c12';
  g.lineWidth = 10;
  g.stroke();
  g.beginPath();
  g.arc(128, 128, 98, 0, Math.PI * 2);
  g.lineWidth = 5;
  g.stroke();
  // Scales of justice icon
  g.strokeStyle = '#4a2e0c';
  g.lineWidth = 8;
  g.beginPath();
  g.moveTo(128, 66);
  g.lineTo(128, 186);
  g.moveTo(76, 98);
  g.lineTo(180, 98);
  g.moveTo(96, 186);
  g.lineTo(160, 186);
  g.stroke();
  for (const sx of [76, 180]) {
    g.beginPath();
    g.arc(sx, 134, 22, 0, Math.PI);
    g.fillStyle = '#8b621c';
    g.fill();
    g.lineWidth = 4;
    g.stroke();
    g.beginPath();
    g.moveTo(sx, 98);
    g.lineTo(sx - 18, 134);
    g.moveTo(sx, 98);
    g.lineTo(sx + 18, 134);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function makeTileFloorTex(c1: string, c2: string, maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = c1;
  g.fillRect(0, 0, 256, 256);
  g.fillStyle = c2;
  for (let r = 0; r < 4; r++) {
    for (let col = 0; col < 4; col++) {
      if ((r + col) % 2 === 1) {
        g.fillRect(col * 64, r * 64, 64, 64);
      }
    }
  }
  g.strokeStyle = 'rgba(30,24,20,0.16)';
  g.lineWidth = 2;
  for (let i = 0; i <= 4; i++) {
    g.beginPath();
    g.moveTo(i * 64, 0);
    g.lineTo(i * 64, 256);
    g.stroke();
    g.beginPath();
    g.moveTo(0, i * 64);
    g.lineTo(256, i * 64);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.anisotropy = maxAniso;
  return tex;
}

function addRoomShell(
  parent: THREE.Group,
  opts: {
    w: number;
    d: number;
    h: number;
    floorMat: THREE.Material;
    wallMat: THREE.Material;
    ceilMat: THREE.Material;
    trimColor: string;
    wainscotColor?: string;
    maxAniso: number;
  },
) {
  const { w, d, h } = opts;
  const floor = new THREE.Mesh(
    applyMetricWorldUVs(new THREE.BoxGeometry(w + 0.3, 0.08, d + 0.3), 1.5),
    opts.floorMat,
  );
  floor.position.set(0, -0.04, 0);
  floor.receiveShadow = true;
  parent.add(floor);

  const ceil = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.08, d + 0.3), opts.ceilMat);
  ceil.position.set(0, h + 0.04, 0);
  parent.add(ceil);

  // Back, Left, Right walls (open front z = +d/2 for camera) — room shell never casts shadows onto faces
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.16), opts.wallMat);
  backWall.position.set(0, h / 2, -d / 2 - 0.08);
  backWall.receiveShadow = true;
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.16, h, d), opts.wallMat);
  leftWall.position.set(-w / 2 - 0.08, h / 2, 0);
  leftWall.receiveShadow = true;
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.16, h, d), opts.wallMat);
  rightWall.position.set(w / 2 + 0.08, h / 2, 0);
  rightWall.receiveShadow = true;
  parent.add(backWall, leftWall, rightWall);

  const trimMat = rcMat('paint', { color: opts.trimColor, roughness: 0.65 }, 1, opts.maxAniso);
  const baseBack = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, 0.06), trimMat);
  baseBack.position.set(0, 0.07, -d / 2 + 0.03);
  const crownBack = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, 0.07), trimMat);
  crownBack.position.set(0, h - 0.06, -d / 2 + 0.035);
  parent.add(baseBack, crownBack);

  if (opts.wainscotColor) {
    const wMat = rcMat('wood', { color: opts.wainscotColor, roughness: 0.58 }, 1, opts.maxAniso);
    const wb = new THREE.Mesh(new THREE.BoxGeometry(w - 0.02, 1.24, 0.04), wMat);
    wb.position.set(0, 0.62, -d / 2 + 0.02);
    const wl = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.24, d - 0.02), wMat);
    wl.position.set(-w / 2 + 0.02, 0.62, 0);
    const wr = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.24, d - 0.02), wMat);
    wr.position.set(w / 2 - 0.02, 0.62, 0);
    parent.add(wb, wl, wr);
  }
}

function addSignBoard(
  parent: THREE.Group,
  pos: [number, number, number],
  w: number,
  h: number,
  lines: [string, number, string][],
  opts: { bg: string; border?: string; inner?: string; frameColor: string; emissive?: boolean; maxAniso: number },
) {
  const g = new THREE.Group();
  g.position.set(...pos);
  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.08, h + 0.08, 0.07),
    rcMat('paint', { color: opts.frameColor, roughness: 0.55 }, 1, opts.maxAniso),
  );
  const tex = makeCanvasSign(lines, {
    w: 768,
    h: Math.round((768 * h) / w),
    bg: opts.bg,
    border: opts.border,
    inner: opts.inner,
    maxAniso: opts.maxAniso,
  });
  const faceMat = opts.emissive
    ? new THREE.MeshStandardMaterial({
        map: tex,
        emissive: '#ffffff',
        emissiveMap: tex,
        emissiveIntensity: 0.85,
        roughness: 0.35,
      })
    : new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), faceMat);
  face.position.z = 0.038;
  g.add(frame, face);
  parent.add(g);
}

function makeCardBadgeDecalTex(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 96;
  const g = c.getContext('2d')!;
  g.fillStyle = '#182234';
  g.fillRect(0, 0, 512, 96);
  const badges: [number, string, string][] = [
    [16, '#1c4da0', 'VISA'],
    [136, '#c8342a', 'MC'],
    [256, '#1b7a68', 'PLUS'],
    [376, '#b88224', '24H'],
  ];
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '900 28px "Inter", sans-serif';
  for (const [bx, col, label] of badges) {
    g.fillStyle = col;
    g.fillRect(bx, 16, 110, 64);
    g.strokeStyle = '#e8eff8';
    g.lineWidth = 3;
    g.strokeRect(bx, 16, 110, 64);
    g.fillStyle = '#ffffff';
    g.fillText(label, bx + 55, 50);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

/**
 * Storefront Shelf Unit strictly obeying 09_WORLD_ENGINE Section 4a:
 * - Architectural shelf frame is clean 3D wood/paint
 * - Every small shelf item is a FLAT 2D ILLUSTRATED CARD (`paintCard`: pure fill, baked ink outline, highlight stripe, big bold word),
 *   unlit (`MeshBasicMaterial`, `alphaTest: 0.5`), layer NOINK so outline pass skips them, 60% stocked!
 */
function addShelfUnitWith2DCards(
  parent: THREE.Group,
  x: number,
  z: number,
  maxAniso: number,
  opts: { seedOffset: number; words: string[]; kinds: CardKind[] },
) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const shelfMat = rcMat('paint', { color: '#e6ded0', roughness: 0.68 }, 1, maxAniso);
  const backMat = rcMat('paint', { color: '#eee8dc', roughness: 0.74 }, 1, maxAniso);
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.86, 1.88, 0.04), backMat);
  back.position.set(0, 0.94, -0.17);
  g.add(back);
  for (const sx of [-0.91, 0.91]) {
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.88, 0.38), shelfMat);
    side.position.set(sx, 0.94, 0);
    g.add(side);
  }
  const topCap = new THREE.Mesh(new THREE.BoxGeometry(1.90, 0.05, 0.40), shelfMat);
  topCap.position.set(0, 1.88, 0);
  g.add(topCap);

  const goodsScale = 1.42;
  for (let lv = 0; lv < 4; lv++) {
    const y = 0.12 + lv * 0.43;
    const board = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.04, 0.38), shelfMat);
    board.position.set(0, y, 0);
    g.add(board);

    // 60% stocked flat 2D illustrated cards (matches 09_WORLD_ENGINE Section 4a)
    for (let i = 0; i < 5; i++) {
      const idx = lv * 5 + i + opts.seedOffset;
      if (idx % 5 === 1 || idx % 5 === 3) continue; // ~60% stocked with breathing room
      const kind = opts.kinds[idx % opts.kinds.length];
      const word = opts.words[idx % opts.words.length];
      const col = CARD_COL[idx % CARD_COL.length];
      const { tex, aspect } = paintCard({ kind, color: col, word, seed: idx + 11 });
      const cardH = Math.min(0.35, CARD_SHAPE[kind].h * goodsScale);
      const cardW = cardH * aspect;
      const mat = new THREE.MeshBasicMaterial({
        map: tex,
        alphaTest: 0.5,
        side: THREE.DoubleSide,
      });
      const cardMesh = new THREE.Mesh(new THREE.PlaneGeometry(cardW, cardH), mat);
      cardMesh.layers.set(NOINK); // Baked 2D ink outline — skip 3D outline pass
      cardMesh.castShadow = false;
      cardMesh.position.set(-0.68 + i * 0.34, y + 0.02 + cardH / 2, 0.06 + (i % 2) * 0.025);
      g.add(cardMesh);
    }
  }
  parent.add(g);
}

/**
 * Shared detailed realistic 3D ATM builder (used for both the Fake Mall ATM on wheels and Real NY Bank ATM).
 * Multi-part real-world ATM geometry:
 *  - Lower armored safe vault cabinet + recessed door frame + steel lock dial + cash shutter
 *  - Sculpted angled stainless keypad deck + left/right privacy blinders + 16 individual raised keys (numeric + red/yellow/green)
 *  - Upper recessed privacy canopy with left/right angled wing cheeks + top visor hood
 *  - Recessed high-res LCD monitor + 8 tactile flanking screen function keys (4 left + 4 right)
 *  - Sculpted backlit card reader bezel + receipt dispenser throat
 *  - Illuminated backlit marquee header box
 */
function buildDetailedAtmBody(opts: {
  baseY: number;
  bodyColor: string;
  trimColor: string;
  topperBg: string;
  topperBorder: string;
  topperText: string;
  screenTex: THREE.CanvasTexture;
  maxAniso: number;
}): THREE.Group {
  const g = new THREE.Group();
  const { baseY, maxAniso } = opts;

  const bodyMat = rcMat('powderCoat', { color: opts.bodyColor }, 1, maxAniso);
  const darkMetal = rcMat('metal', { color: '#1b2230' }, 1, maxAniso);
  const steelMat = rcMat('brushedSteel', { color: '#cfd8e4' }, 1, maxAniso);
  const bezelMat = rcMat('plastic', { color: '#242b38' }, 1, maxAniso);
  const keySilver = rcMat('chrome', { color: '#e2e8f0' }, 1, maxAniso);
  const screenGlassMat = rcMat('glass', { color: '#d8f0ff', opacity: 0.18 }, 1, maxAniso);

  // 1. Lower armored cash safe / vault cabinet (height 0.76m)
  const lowerH = 0.76;
  const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(0.84, lowerH, 0.62), bodyMat);
  lowerBody.position.set(0, baseY + lowerH / 2, 0);
  lowerBody.castShadow = true;
  lowerBody.receiveShadow = true;
  g.add(lowerBody);

  // Recessed safe door seam, stainless hinge barrels, combo lock dial & brushed handle
  const vaultDoor = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.56, 0.025), bodyMat);
  vaultDoor.position.set(0, baseY + 0.33, 0.308);
  const vaultFrame = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.60, 0.015), darkMetal);
  vaultFrame.position.set(0, baseY + 0.33, 0.304);
  const lockDial = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.022, 16), steelMat);
  lockDial.rotation.x = Math.PI / 2;
  lockDial.position.set(0.24, baseY + 0.44, 0.326);
  const lockHandle = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.11, 0.026), steelMat);
  lockHandle.position.set(0.24, baseY + 0.32, 0.326);
  // Left-side heavy stainless vault hinge barrels
  for (const hy of [baseY + 0.18, baseY + 0.48]) {
    const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.075, 10), steelMat);
    hinge.position.set(-0.37, hy, 0.322);
    g.add(hinge);
  }
  // Side cabinet cooling louver vents (both sides of ATM chassis)
  for (const sx of [-0.422, 0.422]) {
    for (let lv = 0; lv < 4; lv++) {
      const vent = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.022, 0.28), darkMetal);
      vent.position.set(sx, baseY + 1.02 + lv * 0.06, -0.06);
      g.add(vent);
    }
  }
  g.add(vaultFrame, vaultDoor, lockDial, lockHandle);

  // Bank network compliance decals (VISA / MC / PLUS / 24H) on front vault lip
  const badgeStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(0.46, 0.085),
    rcMat('plastic', { map: makeCardBadgeDecalTex(maxAniso), color: '#ffffff' }, 1, maxAniso),
  );
  badgeStrip.position.set(-0.08, baseY + 0.54, 0.324);
  g.add(badgeStrip);

  // 2. Sculpted cash dispenser shutter module (just below keypad console)
  const cashBezel = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.11, 0.05), bezelMat);
  cashBezel.position.set(-0.04, baseY + 0.68, 0.325);
  const cashThroat = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.052, 0.04), darkMetal);
  cashThroat.position.set(-0.04, baseY + 0.68, 0.342);
  const cashLip = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.018, 0.075), steelMat);
  cashLip.position.set(-0.04, baseY + 0.64, 0.345);
  const cashLed = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.012, 0.015),
    new THREE.MeshStandardMaterial({ color: '#42e098', emissive: '#28d884', emissiveIntensity: 1.5 }),
  );
  cashLed.position.set(-0.04, baseY + 0.722, 0.348);
  g.add(cashBezel, cashThroat, cashLip, cashLed);

  // 3. Protruding angled brushed-steel keypad deck + PIN privacy blinders + 16 tactile keys
  const deckY = baseY + 0.80;
  const deckBase = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.12, 0.24), bodyMat);
  deckBase.position.set(0, deckY - 0.02, 0.33);
  const deckPlate = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.024, 0.22), steelMat);
  deckPlate.position.set(0, deckY + 0.045, 0.345);
  deckPlate.rotation.x = 0.20;
  g.add(deckBase, deckPlate);

  // Left & Right PIN privacy shields flanking the keypad
  for (const sx of [-0.21, 0.17]) {
    const shield = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.085, 0.19), bezelMat);
    shield.position.set(sx, deckY + 0.085, 0.355);
    shield.rotation.x = 0.20;
    g.add(shield);
  }
  const topShield = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.018, 0.09), bezelMat);
  topShield.position.set(-0.02, deckY + 0.125, 0.295);
  g.add(topShield);

  // 4x4 tactile PIN keypad cluster (columns 0..2 chrome digits, column 3 red CANCEL / yellow CLEAR / green ENTER)
  const keyGeo = new THREE.BoxGeometry(0.042, 0.018, 0.032);
  const col3Mats = [
    rcMat('plastic', { color: '#d83a36' }, 1, maxAniso),
    rcMat('plastic', { color: '#e8b630' }, 1, maxAniso),
    rcMat('plastic', { color: '#30a856' }, 1, maxAniso),
    bezelMat,
  ];
  for (let r = 0; r < 4; r++) {
    for (let col = 0; col < 4; col++) {
      const kx = -0.145 + col * 0.056 + (col === 3 ? 0.028 : 0);
      const kz = 0.285 + r * 0.040;
      const ky = deckY + 0.072 - r * 0.008;
      const key = new THREE.Mesh(keyGeo, col === 3 ? col3Mats[r] : keySilver);
      key.position.set(kx, ky, kz);
      key.rotation.x = 0.20;
      g.add(key);
    }
  }

  // 4. Upper recessed privacy canopy cabinet (y = baseY + 0.84 .. baseY + 1.54)
  const upperH = 0.72;
  const upperY = baseY + 0.82 + upperH / 2;
  const upperCore = new THREE.Mesh(new THREE.BoxGeometry(0.84, upperH, 0.56), bodyMat);
  upperCore.position.set(0, upperY, -0.03);
  upperCore.castShadow = true;
  upperCore.receiveShadow = true;
  g.add(upperCore);

  // Sculpted side privacy canopy wings extending forward around screen
  for (const sx of [-0.39, 0.39]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.06, upperH, 0.18), bodyMat);
    wing.position.set(sx, upperY, 0.31);
    wing.castShadow = true;
    g.add(wing);
  }
  // Top visor hood overhang above fascia + brushed stainless edge trim
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.06, 0.22), bodyMat);
  visor.position.set(0, baseY + 1.53, 0.31);
  const visorLip = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.018, 0.02), steelMat);
  visorLip.position.set(0, baseY + 1.505, 0.422);
  g.add(visor, visorLip);

  // Recessed brushed-steel front fascia plate
  const fascia = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.66, 0.03), steelMat);
  fascia.position.set(0, upperY - 0.01, 0.258);
  g.add(fascia);

  // Recessed LCD screen frame + glowing UI display + anti-glare reflective glass cover + 8 flanking softkey buttons
  const scrX = -0.09;
  const scrY = baseY + 1.18;
  const screenBezel = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.36, 0.025), bezelMat);
  screenBezel.position.set(scrX, scrY, 0.275);
  const screenMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.41, 0.31),
    new THREE.MeshStandardMaterial({
      map: opts.screenTex,
      emissive: '#ffffff',
      emissiveMap: opts.screenTex,
      emissiveIntensity: 0.68,
      roughness: 0.18,
    }),
  );
  screenMesh.position.set(scrX, scrY, 0.289);
  const screenGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.41, 0.31), screenGlassMat);
  screenGlass.position.set(scrX, scrY, 0.294);
  g.add(screenBezel, screenMesh, screenGlass);

  // 8 flanking screen function buttons (4 left, 4 right)
  const fnKeyGeo = new THREE.BoxGeometry(0.026, 0.026, 0.018);
  for (let i = 0; i < 4; i++) {
    const by = scrY + 0.088 - i * 0.058;
    for (const bx of [scrX - 0.252, scrX + 0.252]) {
      const b = new THREE.Mesh(fnKeyGeo, keySilver);
      b.position.set(bx, by, 0.278);
      g.add(b);
    }
  }

  // Sculpted protruding Card Reader housing (right side of fascia)
  const cardModule = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.13, 0.045), bezelMat);
  cardModule.position.set(0.255, baseY + 1.24, 0.285);
  const cardGlow = new THREE.Mesh(
    new THREE.BoxGeometry(0.115, 0.032, 0.022),
    new THREE.MeshStandardMaterial({ color: '#48e69a', emissive: '#22d680', emissiveIntensity: 1.5 }),
  );
  cardGlow.position.set(0.255, baseY + 1.24, 0.308);
  const cardSlotDark = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.010, 0.016), darkMetal);
  cardSlotDark.position.set(0.255, baseY + 1.24, 0.315);
  g.add(cardModule, cardGlow, cardSlotDark);

  // Receipt dispenser bezel (below card reader)
  const recModule = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 0.036), bezelMat);
  recModule.position.set(0.255, baseY + 1.07, 0.282);
  const recSlot = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.016, 0.022), darkMetal);
  recSlot.position.set(0.255, baseY + 1.07, 0.298);
  g.add(recModule, recSlot);

  // 5. Illuminated Top Marquee Header Box
  const topY = baseY + 1.67;
  const topBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.86, 0.26, 0.64),
    rcMat('powderCoat', { color: opts.trimColor }, 1, maxAniso),
  );
  topBox.position.set(0, topY, 0.02);
  topBox.castShadow = true;
  const topTex = makeCanvasSign([[opts.topperText, 2.2, '#ffffff']], {
    w: 512,
    h: 140,
    bg: opts.topperBg,
    border: opts.topperBorder,
    maxAniso,
  });
  const topFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.76, 0.19),
    new THREE.MeshStandardMaterial({
      map: topTex,
      emissive: '#ffffff',
      emissiveMap: topTex,
      emissiveIntensity: 0.78,
      roughness: 0.24,
    }),
  );
  topFace.position.set(0, topY, 0.344);
  g.add(topBox, topFace);

  return g;
}

/**
 * Builds all 3 world-space rooms for `05_fake_atm` ("The Fake Mall ATM Heist")
 * at the exact coordinates matching `studio/src/videos/05_fake_atm/set.tsx`:
 *  - Zone A (x = 0):   Shopping Mall Atrium + Hero Fake ATM on 4 detailed caster wheels + 2D shelf cards
 *  - Zone B (x = 22):  New York 24H Bank ATM Vestibule (deep Rick's Clips cobalt-neon) + Hero Real ATM with pinhole camera & $100 bills
 *  - Zone C (x = -22): Federal Courtroom (warm Rick's Clips wood) + Detailed Judge's Bench, gavel, mic & court seal
 */
export function buildMallAtmHeistSet(maxAniso: number): THREE.Group {
  const root = new THREE.Group();
  root.name = 'mall_atm_heist_world';

  // ==================== ZONE A: TWO-STORY SHOPPING MALL CONCOURSE (x = 0, z = 0) ====================
  // Expanded multi-zone Mall (18m wide x 10.4m deep x 5.4m high) so shots have rich spatial variety:
  //   West Atrium & Glass Entrance (-8.5..-3.5) | Central ATM & Mezzanine Plaza (-3.5..+3.5) | East Directory, Shops & Escalator (+3.5..+8.5)
  const mall = tagEditable(new THREE.Group(), 'arch:mall_concourse', 'Shopping Mall Concourse', 'architecture', 'terrazzo');
  mall.position.set(0, 0, 0);
  const mallW = 18.0;
  const mallD = 10.4;
  const mallH = 5.4;
  const mallZBack = -mallD / 2; // -5.2 -> storefront recessed wall sits at -4.35, room back at -5.2

  // Grounded neutral warm-stone terrazzo tile floor matching image-sheet-02 Panels 1, 2, 3 & 5
  const mallFloorMat = rcMat(
    'terrazzo',
    {
      map: makeTileFloorTex('#dfd5c0', '#cfc2a6', maxAniso),
      color: '#ffffff',
    },
    1,
    maxAniso,
  );
  addRoomShell(mall, {
    w: mallW,
    d: mallD,
    h: mallH,
    floorMat: mallFloorMat,
    wallMat: rcMat('wall', { color: '#d8c09c' }, 2, maxAniso),
    ceilMat: rcMat('wall', { color: '#cca67a' }, 2, maxAniso),
    trimColor: '#9c6640',
    maxAniso,
  });

  // Recessed warm sandstone storefront facade wall at z = -4.25 for depth under the 2nd-floor mezzanine
  const facadeZ = -4.25;
  const brassInlay = rcMat('brass', { color: '#c4984c' }, 1, maxAniso);
  for (const iz of [-2.45, 0.55]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(mallW - 1.2, 0.008, 0.07), brassInlay);
    strip.position.set(0, 0.004, iz);
    mall.add(strip);
  }

  // 2-Story Mezzanine Balcony, Glass Railings, Columns, Skylights, Globe Pendants & Hanging Sale Banners
  addMallUpperArchitecture(mall, mallW, facadeZ - 0.15, mallH, maxAniso);

  // West Atrium Glass Mall Entrance Doors & East Glass Escalator up to 2nd Floor
  addWestGlassEntrance(mall, -mallW / 2, -0.8, maxAniso);
  addMallEscalator(mall, 7.65, 0.85, maxAniso);

  // Central Mall Atrium Sign + Four Distinct Storefront Bays with Glass, Striped Awnings & 2D Shelf Cards
  addSignBoard(
    mall,
    [0, 3.32, facadeZ + 1.48],
    4.1,
    0.72,
    [
      ['WESTFIELD MALL', 2.2, '#4a433d'],
      ['MAIN ATRIUM  ·  SHOPS  ·  FOOD COURT', 0.72, '#4d8a86'],
    ],
    { bg: '#ece6da', border: '#669f9a', inner: '#caa25c', frameColor: '#66452e', maxAniso },
  );

  // Storefront 1 (West): TECH & GADGETS
  addStorefrontBay(mall, -6.25, facadeZ, 3.1, maxAniso, {
    awningA: '#355c8e',
    awningB: '#f0ece4',
    frameColor: '#2d4668',
  });
  addSignBoard(
    mall,
    [-6.25, 2.86, facadeZ + 0.12],
    2.2,
    0.50,
    [
      ['TECH & GADGETS', 1.8, '#f6f8fb'],
      ['PHONES · AUDIO · REPAIRS', 0.78, '#b8dcf0'],
    ],
    { bg: '#2e5586', border: '#7aa8cc', frameColor: '#253c5c', emissive: false, maxAniso },
  );
  addShelfUnitWith2DCards(mall, -6.25, facadeZ - 0.35, maxAniso, {
    seedOffset: 15,
    words: ['AUDIO', 'CABLE', 'CASE', 'WATCH', 'TECH'],
    kinds: ['box', 'tin', 'box', 'bar', 'box'],
  });

  // Storefront 2 (Center-Left): SNACKS & GIFTS
  addStorefrontBay(mall, -2.85, facadeZ, 2.75, maxAniso, {
    awningA: '#bc3c34',
    awningB: '#efe9dd',
    frameColor: '#6c3828',
  });
  addSignBoard(
    mall,
    [-2.85, 2.86, facadeZ + 0.12],
    2.05,
    0.50,
    [
      ['SNACKS & GIFTS', 1.75, '#3b322e'],
      ['SALE 40%', 0.88, '#b83832'],
    ],
    { bg: '#eee8dc', border: '#bc3c34', frameColor: '#6c3828', maxAniso },
  );
  addShelfUnitWith2DCards(mall, -2.85, facadeZ - 0.35, maxAniso, {
    seedOffset: 2,
    words: ['CHIPS', 'CANDY', 'GIFTS', 'SNACK', 'CHOCO'],
    kinds: ['bag', 'box', 'plush', 'bar', 'tin'],
  });

  // Storefront 3 (Center-Right): COFFEE & CAFE
  addStorefrontBay(mall, 2.85, facadeZ, 2.75, maxAniso, {
    awningA: '#b46234',
    awningB: '#efe9dd',
    frameColor: '#6b3e24',
  });
  addSignBoard(
    mall,
    [2.85, 2.86, facadeZ + 0.12],
    2.05,
    0.50,
    [
      ['COFFEE & CAFE', 1.75, '#3b322e'],
      ['FRESH BREW · PASTRY', 0.80, '#a65024'],
    ],
    { bg: '#ede6d8', border: '#b46234', frameColor: '#6b3e24', maxAniso },
  );
  addShelfUnitWith2DCards(mall, 2.85, facadeZ - 0.35, maxAniso, {
    seedOffset: 7,
    words: ['COFFEE', 'COOKIES', 'TEA', 'COLA', 'MUFFIN'],
    kinds: ['cup', 'tin', 'bottle', 'can', 'jar'],
  });

  // Storefront 4 (East): FASHION BOUTIQUE
  addStorefrontBay(mall, 6.25, facadeZ, 2.85, maxAniso, {
    awningA: '#357e78',
    awningB: '#efe9dd',
    frameColor: '#264f52',
  });
  addSignBoard(
    mall,
    [6.25, 2.86, facadeZ + 0.12],
    2.1,
    0.50,
    [
      ['FASHION BOUTIQUE', 1.75, '#2b3038'],
      ['NEW SEASON', 0.82, '#2e7c76'],
    ],
    { bg: '#eee8dc', border: '#357e78', frameColor: '#264f52', maxAniso },
  );
  addShelfUnitWith2DCards(mall, 6.25, facadeZ - 0.35, maxAniso, {
    seedOffset: 23,
    words: ['BAGS', 'SHOES', 'HATS', 'STYLE', 'SILK'],
    kinds: ['bag', 'box', 'plush', 'bag', 'box'],
  });

  // ---- ORGANICALLY SCATTERED, GROUNDED MALL PROPS (all bottom-pivoted at y=0, clear of walk paths) ----
  // 6 Fixed, Grounded Multi-Part Potted Plants & Ficus Trees (natural warm terracotta pots + rich botanical foliage)
  addDetailedMallPlant(mall, -7.85, -3.15, 1.48, '#c2623a', maxAniso, 1, 'prop:mall_plant_w1');
  addDetailedMallPlant(mall, -4.65, -2.65, 1.24, '#b87644', maxAniso, 2, 'prop:mall_plant_w2');
  addDetailedMallPlant(mall, -1.65, -2.28, 1.12, '#c2623a', maxAniso, 3, 'prop:mall_plant_c1');
  addDetailedMallPlant(mall, 1.62, -2.28, 1.14, '#c2623a', maxAniso, 4, 'prop:mall_plant_c2');
  addDetailedMallPlant(mall, 4.75, -2.78, 1.28, '#b87644', maxAniso, 5, 'prop:mall_plant_e1');
  addDetailedMallPlant(mall, 7.25, -2.95, 1.45, '#3b7490', maxAniso, 6, 'prop:mall_plant_e2');

  // Mall Concourse Benches with randomly placed shopping bags & takeaway coffee cups
  addMallBenchWithClutter(mall, -5.65, -2.05, 0.14, maxAniso, {
    id: 'prop:mall_bench_west',
    seed: 101,
    width: 1.65,
    withBags: true,
    withCup: true,
  });
  addMallBenchWithClutter(mall, 5.15, -2.35, -0.22, maxAniso, {
    id: 'prop:mall_bench_east',
    seed: 202,
    width: 1.55,
    withBags: true,
    withCup: false,
  });
  addMallBenchWithClutter(mall, -7.25, 0.72, Math.PI * 0.44, maxAniso, {
    id: 'prop:mall_bench_entry',
    seed: 303,
    width: 1.45,
    withBags: false,
    withCup: true,
  });

  // Illuminated Freestanding Mall Directory & Map Kiosk (East Promenade landmark)
  addMallDirectoryKiosk(mall, 3.65, -1.95, -0.28, maxAniso);

  // 3 Brushed Stainless Trash & Recycling Bins
  addMallTrashBin(mall, -3.85, -2.72, 0.35, maxAniso, 'prop:mall_bin_w');
  addMallTrashBin(mall, 2.38, -2.82, -0.42, maxAniso, 'prop:mall_bin_c');
  addMallTrashBin(mall, 6.28, -1.68, -0.95, maxAniso, 'prop:mall_bin_e');

  // Yellow Folding "CAUTION · WET FLOOR" Sign near West Atrium Entrance
  addWetFloorSign(mall, -4.35, -1.82, 0.48, maxAniso);

  // Classic Red Gumball / Capsule Dispenser & Brochure Coupon Rack
  addGumballMachine(mall, -1.92, -2.75, 0.22, maxAniso);
  addBrochureRack(mall, 1.88, -2.78, -0.25, maxAniso);

  // Chrome Velvet-Rope Queue Stanchions flanking the Atrium & Promenade
  addStanchionPair(mall, [-7.15, -2.45], [-6.15, -2.75], '#9e2632', maxAniso, 'prop:stanchion_west');
  addStanchionPair(mall, [4.65, -1.55], [5.75, -1.35], '#215a78', maxAniso, 'prop:stanchion_east');

  // Vivid Crimson Red Carpet with gold woven border centered at [0, 0, -1.55] — where the 3 men place the Fake ATM!
  const carpetGroup = tagEditable(
    new THREE.Group(),
    'prop:mall_red_carpet',
    'Crimson Red Mall Carpet',
    'prop',
    'fabric',
  );
  carpetGroup.position.set(0, 0, -1.55);
  const mallRug = new THREE.Mesh(
    new THREE.BoxGeometry(2.32, 0.016, 1.88),
    rcMat('fabric', { color: '#cc322c' }, 2, maxAniso),
  );
  mallRug.position.set(0, 0.008, 0);
  mallRug.receiveShadow = true;
  const goldBorderMat = rcMat('fabric', { color: '#d4a242' }, 2, maxAniso);
  const borderN = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.004, 0.055), goldBorderMat);
  borderN.position.set(0, 0.0165, -0.84);
  const borderS = borderN.clone();
  borderS.position.set(0, 0.0165, 0.84);
  const borderW = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.004, 1.74), goldBorderMat);
  borderW.position.set(-1.08, 0.0165, 0);
  const borderE = borderW.clone();
  borderE.position.set(1.08, 0.0165, 0);
  carpetGroup.add(mallRug, borderN, borderS, borderW, borderE);
  mall.add(carpetGroup);

  // Rear Electrical Outlet Pedestal directly behind the red carpet ([0.58, 0, -2.42]) where tech2 plugs the ATM wire in!
  const outletGroup = tagEditable(
    new THREE.Group(),
    'prop:mall_rear_outlet',
    'Mall Rear Power Outlet Box',
    'prop',
    'brushedSteel',
  );
  outletGroup.position.set(0.58, 0, -2.42);
  const pedestalBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.56, 0.24),
    rcMat('concrete', { color: '#cbb694' }, 1, maxAniso),
  );
  pedestalBody.position.set(0, 0.28, 0);
  pedestalBody.castShadow = true;
  pedestalBody.receiveShadow = true;
  const pedestalCap = new THREE.Mesh(
    new THREE.BoxGeometry(0.40, 0.04, 0.28),
    rcMat('terrazzo', { color: '#b2946e' }, 1, maxAniso),
  );
  pedestalCap.position.set(0, 0.57, 0);
  const plate = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.20, 0.014),
    rcMat('brushedSteel', { color: '#d0d8e2' }, 1, maxAniso),
  );
  plate.position.set(0, 0.34, 0.125);
  const socketDark = rcMat('plastic', { color: '#1b1d24' }, 1, maxAniso);
  for (const sy of [0.30, 0.38]) {
    const face = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.052, 0.010), rcMat('plastic', { color: '#ebe6da' }, 1, maxAniso));
    face.position.set(0, sy, 0.132);
    const slotL = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.022, 0.008), socketDark);
    slotL.position.set(-0.014, sy + 0.004, 0.137);
    const slotR = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.022, 0.008), socketDark);
    slotR.position.set(0.014, sy + 0.004, 0.137);
    const ground = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.008, 10), socketDark);
    ground.rotation.x = Math.PI / 2;
    ground.position.set(0, sy - 0.014, 0.137);
    outletGroup.add(face, slotL, slotR, ground);
  }
  const outletLedMat = new THREE.MeshStandardMaterial({
    color: '#d97706',
    emissive: '#f59e0b',
    emissiveIntensity: 1.3,
    roughness: 0.2,
  });
  const outletLed = new THREE.Mesh(new THREE.SphereGeometry(0.012, 10, 10), outletLedMat);
  outletLed.position.set(0.055, 0.415, 0.136);
  outletLed.userData.outletStatusLed = true;
  outletGroup.add(pedestalBody, pedestalCap, plate, outletLed);
  mall.add(outletGroup);

  // ---- HERO PROP 1: COMMERCIAL FAKE ATM ON 4 HEAVY-DUTY SWIVEL CASTERS (rolls onto the red carpet in Scene 1!) ----
  const fakeAtm = tagEditable(
    new THREE.Group(),
    'prop:fake_atm_wheels',
    'Fake ATM on Caster Wheels',
    'prop',
    'powderCoat',
  );
  fakeAtm.position.set(0, 0, -1.55);
  fakeAtm.userData.dynamicMallAtm = true;

  const casterRubber = rcMat('plastic', { color: '#1b1a20' }, 1, maxAniso);
  const casterMetal = rcMat('brushedSteel', { color: '#aeb8c6' }, 1, maxAniso);

  // Heavy-duty steel dolly frame + 4 swivel casters (bottom of tires at local y = 0; fakeAtm.position.y climbs onto the carpet)
  const dollyFrame = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.028, 0.64), casterMetal);
  dollyFrame.position.set(0, 0.144, 0);
  fakeAtm.add(dollyFrame);

  for (const sx of [-0.32, 0.32]) {
    for (const sz of [-0.22, 0.22]) {
      const mountPlate = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.016, 0.11), casterMetal);
      mountPlate.position.set(sx, 0.128, sz);
      const swivelCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.022, 12), casterMetal);
      swivelCollar.position.set(sx, 0.112, sz);
      const forkL = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.082, 0.056), casterMetal);
      forkL.position.set(sx - 0.032, 0.080, sz);
      const forkR = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.082, 0.056), casterMetal);
      forkR.position.set(sx + 0.032, 0.080, sz);

      const wheelPivot = new THREE.Group();
      wheelPivot.position.set(sx, 0.056, sz);
      wheelPivot.userData.atmCasterWheel = true;
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.044, 20), casterRubber);
      wheel.rotation.x = Math.PI / 2;
      wheel.castShadow = true;
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.052, 14), casterMetal);
      hub.rotation.x = Math.PI / 2;
      const treadMark = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.114, 0.046), casterMetal);
      wheelPivot.add(wheel, hub, treadMark);
      fakeAtm.add(mountPlate, swivelCollar, forkL, forkR, wheelPivot);
    }
  }

  const fakeScreenTex = makeAtmScreenTex({
    bankName: 'MALL EXPRESS ATM',
    headline: 'ENTER YOUR PIN',
    subline: '****',
    bgTop: '#1676a8',
    bgBot: '#0f4c76',
    accent: '#14c4bc',
    leftLabels: ['CASH $20', 'CASH $60', 'BALANCE', 'OTHER'],
    rightLabels: ['CASH $40', 'CASH $100', 'RECEIPT', 'CANCEL'],
    maxAniso,
  });

  const fakeAtmCore = buildDetailedAtmBody({
    baseY: 0.158,
    bodyColor: '#314468',
    trimColor: '#4e938f',
    topperBg: '#468a86',
    topperBorder: '#d6b462',
    topperText: 'ATM · CASH',
    screenTex: fakeScreenTex,
    maxAniso,
  });
  fakeAtm.add(fakeAtmCore);

  // Scene 3A Prop: Rear "BANK NETWORK: NOT CONNECTED" panel + dangling unplugged blue network cable
  const bankLinkGroup = new THREE.Group();
  bankLinkGroup.position.set(0, 0, 0);
  bankLinkGroup.userData.bankLinkGroup = true;
  const rearPlateMat = rcMat('brushedSteel', { color: '#2b3342' }, 1, maxAniso);
  const rearPlate = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, 0.024), rearPlateMat);
  rearPlate.position.set(-0.08, 1.12, -0.322);
  const rearStatusTex = makeCanvasSign(
    [
      ['BANK NETWORK', 1.0, '#d8e4f0'],
      ['NOT CONNECTED', 1.35, '#ff6b63'],
    ],
    { w: 512, h: 256, bg: '#1b2230', border: '#c83e36', maxAniso },
  );
  const rearStatusFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.42, 0.20),
    new THREE.MeshStandardMaterial({
      map: rearStatusTex,
      emissive: '#ff9088',
      emissiveMap: rearStatusTex,
      emissiveIntensity: 0.45,
      roughness: 0.35,
    }),
  );
  rearStatusFace.rotation.y = Math.PI;
  rearStatusFace.position.set(-0.08, 1.12, -0.336);
  const bankLinkLedMat = new THREE.MeshStandardMaterial({
    color: '#e53935',
    emissive: '#ff2e2e',
    emissiveIntensity: 1.9,
    roughness: 0.2,
  });
  const bankLinkLed = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 10), bankLinkLedMat);
  bankLinkLed.position.set(0.20, 1.16, -0.332);
  bankLinkLed.userData.bankLinkLed = true;

  // Dangling loose blue Ethernet/bank-line cable hanging out the back-left & swaying freely
  const bankCablePivot = new THREE.Group();
  bankCablePivot.position.set(-0.22, 0.96, -0.332);
  bankCablePivot.userData.bankCablePivot = true;
  const blueCableMat = rcMat('plastic', { color: '#2b70b8' }, 1, maxAniso);
  const clearPlugMat = rcMat('glass', { color: '#e6f0fa', opacity: 0.72 }, 1, maxAniso);
  const bankCableCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(-0.14, -0.16, -0.10),
    new THREE.Vector3(-0.26, -0.38, -0.06),
    new THREE.Vector3(-0.22, -0.60, -0.14),
  ]);
  const bankCableTube = new THREE.Mesh(
    new THREE.TubeGeometry(bankCableCurve, 18, 0.018, 8, false),
    blueCableMat,
  );
  const rj45Head = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.060, 0.032), clearPlugMat);
  rj45Head.position.set(-0.22, -0.62, -0.14);
  const rj45Contacts = new THREE.Mesh(
    new THREE.BoxGeometry(0.030, 0.018, 0.022),
    rcMat('brass', { color: '#e6b842' }, 1, maxAniso),
  );
  rj45Contacts.position.set(-0.22, -0.652, -0.14);
  bankCablePivot.add(bankCableTube, rj45Head, rj45Contacts);
  bankLinkGroup.add(rearPlate, rearStatusFace, bankLinkLed, bankCablePivot);
  fakeAtm.add(bankLinkGroup);

  // Scene 3B Prop: Openable Starter Cash Cassette & crisp $100 Bill Stack (slides into ATM during starter_cash)
  const starterCashGroup = new THREE.Group();
  starterCashGroup.position.set(-0.04, 0.835, 0.44);
  starterCashGroup.userData.starterCashGroup = true;
  starterCashGroup.visible = false;
  const trayMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.032, 0.28),
    rcMat('brushedSteel', { color: '#aeb8c6' }, 1, maxAniso),
  );
  const starterBillTex = makeDollarBillTex(maxAniso);
  const starterBillMat = rcMat('paper', { map: starterBillTex, color: '#ffffff' }, 1, maxAniso);
  const billSideMat = rcMat('paper', { color: '#b7cca5' }, 1, maxAniso);
  const billBundle = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.082, 0.14),
    [billSideMat, billSideMat, starterBillMat, starterBillMat, billSideMat, billSideMat],
  );
  billBundle.position.set(0, 0.058, 0.03);
  const billStrap = new THREE.Mesh(
    new THREE.BoxGeometry(0.048, 0.086, 0.145),
    rcMat('paper', { color: '#d8a63c' }, 1, maxAniso),
  );
  billStrap.position.set(0, 0.058, 0.03);
  starterCashGroup.add(trayMesh, billBundle, billStrap);
  fakeAtm.add(starterCashGroup);

  // Scene 3C Prop 1: Shopper Debit Card sliding smoothly into the backlit card reader slot
  const cardCanvas = document.createElement('canvas');
  cardCanvas.width = 256;
  cardCanvas.height = 160;
  const cg = cardCanvas.getContext('2d')!;
  cg.fillStyle = '#255592';
  cg.fillRect(0, 0, 256, 160);
  cg.fillStyle = '#e2b64c';
  cg.fillRect(24, 52, 44, 34);
  cg.fillStyle = '#dce8f6';
  cg.fillRect(24, 110, 180, 14);
  cg.fillStyle = '#5ab4b0';
  cg.fillRect(0, 0, 256, 28);
  const debitCardTex = new THREE.CanvasTexture(cardCanvas);
  debitCardTex.colorSpace = THREE.SRGBColorSpace;
  debitCardTex.anisotropy = maxAniso;
  const debitCardMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.068, 0.005, 0.105),
    rcMat('plastic', { map: debitCardTex, color: '#ffffff' }, 1, maxAniso),
  );
  debitCardMesh.position.set(0.255, 1.398, 0.365);
  debitCardMesh.userData.atmDebitCard = true;
  debitCardMesh.visible = false;
  fakeAtm.add(debitCardMesh);

  // Scene 3C Prop 2: Decline LCD Screen Overlay ("TRANSACTION COULD NOT BE PROCESSED")
  const declineScreenTex = makeAtmScreenTex({
    bankName: 'MALL EXPRESS ATM',
    headline: 'TRANSACTION COULD',
    subline: 'NOT BE PROCESSED',
    bgTop: '#7a2024',
    bgBot: '#461218',
    accent: '#c83a32',
    leftLabels: ['RETRY', 'HELP', '', ''],
    rightLabels: ['RECEIPT', 'EJECT', '', ''],
    maxAniso,
  });
  const declineScreenMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.41, 0.31),
    new THREE.MeshStandardMaterial({
      map: declineScreenTex,
      emissive: '#ffffff',
      emissiveMap: declineScreenTex,
      emissiveIntensity: 0.72,
      roughness: 0.2,
    }),
  );
  declineScreenMesh.position.set(-0.09, 1.338, 0.296);
  declineScreenMesh.userData.atmDeclineScreen = true;
  declineScreenMesh.visible = false;
  fakeAtm.add(declineScreenMesh);

  // Printed white declined receipt slip pivoted cleanly at the dispenser throat (spits out in card_line!)
  const receiptTex = makeReceiptTex(maxAniso);
  const receiptPivot = new THREE.Group();
  receiptPivot.position.set(0.255, 1.245, 0.330);
  receiptPivot.userData.atmReceiptSlip = true;
  receiptPivot.visible = false;
  const receiptGeo = new THREE.PlaneGeometry(0.135, 0.21);
  receiptGeo.translate(0, -0.105, 0);
  const receiptSlip = new THREE.Mesh(
    receiptGeo,
    rcMat('paper', { map: receiptTex, color: '#ffffff', side: THREE.DoubleSide }, 1, maxAniso),
  );
  receiptSlip.rotation.x = -0.38;
  receiptPivot.add(receiptSlip);
  fakeAtm.add(receiptPivot);

  // Dynamic rear power cord + 3-prong brass plug (updated per-frame by updateMallAtmScene1)
  const dynamicCordGroup = new THREE.Group();
  dynamicCordGroup.name = 'mall_atm_dynamic_cord';
  dynamicCordGroup.userData.dynamicAtmCord = true;
  const initCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.34, 0.30, -1.83),
    new THREE.Vector3(0.46, 0.14, -2.02),
    new THREE.Vector3(0.42, 0.16, -2.24),
    new THREE.Vector3(0.18, 0.34, -2.43),
  ]);
  const cordMesh = new THREE.Mesh(new THREE.TubeGeometry(initCurve, 20, 0.017, 10, false), casterRubber);
  cordMesh.castShadow = true;
  cordMesh.userData.dynamicCordTube = true;

  const plugGroup = new THREE.Group();
  plugGroup.userData.dynamicPlugHead = true;
  const plugBody = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.044, 0.058), casterRubber);
  const brassMat = rcMat('brass', { color: '#e4b84a' }, 1, maxAniso);
  for (const px of [-0.014, 0.014]) {
    const prong = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.014, 0.036), brassMat);
    prong.position.set(px, 0.004, -0.042);
    plugGroup.add(prong);
  }
  const strainRelief = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.032, 10), casterRubber);
  strainRelief.rotation.x = Math.PI / 2;
  strainRelief.position.set(0, 0, 0.040);
  plugGroup.add(plugBody, strainRelief);
  plugGroup.position.set(0.18, 0.34, -2.43);

  dynamicCordGroup.add(cordMesh, plugGroup);
  mall.add(dynamicCordGroup);

  mall.add(fakeAtm);
  root.add(mall);

  // ==================== ZONE B: NEW YORK 24H BANK ATM VESTIBULE (x = 22, z = 0) ====================
  const nyRoom = tagEditable(new THREE.Group(), 'arch:ny_vestibule', 'New York 24H Bank ATM Vestibule', 'architecture', 'paint');
  nyRoom.position.set(22, 0, 0);
  addRoomShell(nyRoom, {
    w: 6.4,
    d: 6.0,
    h: 3.3,
    floorMat: rcMat('terrazzo', { map: makeTileFloorTex('#212b48', '#18203a', maxAniso), color: '#ffffff' }, 1, maxAniso),
    wallMat: rcMat('wall', { color: '#18274d' }, 1, maxAniso),
    ceilMat: rcMat('wall', { color: '#121d3b' }, 1, maxAniso),
    trimColor: '#485b80',
    maxAniso,
  });

  addSignBoard(
    nyRoom,
    [0, 2.72, -2.92],
    3.2,
    0.68,
    [
      ['24H BANK ATM', 2.2, '#eaf6ff'],
      ['NEW YORK  ·  CASH ACCESS', 0.82, '#5ae0ff'],
    ],
    { bg: '#10244a', border: '#44c8ff', inner: '#ff4fa0', frameColor: '#121828', emissive: true, maxAniso },
  );
  addSignBoard(
    nyRoom,
    [-2.2, 1.72, -2.92],
    0.72,
    0.92,
    [
      ['SECURITY', 1.15, '#ff4d6a'],
      ['CAMERA', 1.15, '#1c2438'],
      ['ON DUTY', 0.85, '#1c2438'],
    ],
    { bg: '#f2e8c8', border: '#ff4d6a', frameColor: '#1a2030', maxAniso },
  );
  addDetailedMallPlant(nyRoom, -2.3, -2.25, 0.98, '#35425c', maxAniso, 11, 'prop:ny_plant');

  // Crisp Rick's Clips cyan & magenta neon light bars
  const cyanNeon = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.12, 0.1),
    new THREE.MeshStandardMaterial({ color: '#78e2ff', emissive: '#4ac8ff', emissiveIntensity: 2.2 }),
  );
  cyanNeon.position.set(0, 3.15, -2.5);
  const pinkNeon = new THREE.Mesh(
    new THREE.BoxGeometry(0.1, 0.16, 1.8),
    new THREE.MeshStandardMaterial({ color: '#ff8ac4', emissive: '#ff4ea2', emissiveIntensity: 2.0 }),
  );
  pinkNeon.position.set(3.05, 2.35, -0.6);
  nyRoom.add(cyanNeon, pinkNeon);

  // ---- HERO PROP 2: DETAILED REAL NY BANK ATM (ANCHORED FLUSH) + PINHOLE CAMERA + $100 BILLS ----
  const nyAtm = tagEditable(
    new THREE.Group(),
    'prop:ny_real_atm_camera',
    'Real NY Bank ATM with Pinhole Camera',
    'prop',
    'metal',
  );
  nyAtm.position.set(0, 0, -1.65);

  // Heavy bolted steel floor plinth (flush at y=0, no wheels!)
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 0.08, 0.68),
    rcMat('metal', { color: '#181e2c', roughness: 0.42, metalness: 0.78 }, 1, maxAniso),
  );
  plinth.position.set(0, 0.04, 0);
  nyAtm.add(plinth);

  const nyScreenTex = makeAtmScreenTex({
    bankName: 'NEW YORK 24H BANK',
    headline: 'DISPENSING CASH',
    subline: '$100,000+',
    bgTop: '#0d315c',
    bgBot: '#091f3d',
    accent: '#1862b0',
    leftLabels: ['$200', '$500', 'ACCT', 'EXIT'],
    rightLabels: ['$1,000', 'MAX', 'RECEIPT', 'DONE'],
    maxAniso,
  });

  const nyAtmCore = buildDetailedAtmBody({
    baseY: 0.08,
    bodyColor: '#22324d',
    trimColor: '#195096',
    topperBg: '#0f3266',
    topperBorder: '#66d8ff',
    topperText: 'NY BANK · ATM',
    screenTex: nyScreenTex,
    maxAniso,
  });
  nyAtm.add(nyAtmCore);

  // Unmistakable Pinhole Surveillance Camera right above the screen (centered in the upper fascia)
  const camHousing = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.085, 0.05),
    rcMat('plastic', { color: '#141720', roughness: 0.4 }, 1, maxAniso),
  );
  camHousing.position.set(0, 1.51, 0.305);
  const camRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.038, 0.03, 18),
    casterMetal,
  );
  camRing.rotation.x = Math.PI / 2;
  camRing.position.set(-0.04, 1.51, 0.328);
  const camGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.024, 0.024, 0.036, 16),
    rcMat('glass', { color: '#090c14', roughness: 0.06, metalness: 0.9 }, 1, maxAniso),
  );
  camGlass.rotation.x = Math.PI / 2;
  camGlass.position.set(-0.04, 1.51, 0.332);
  const recLed = new THREE.Mesh(
    new THREE.SphereGeometry(0.022, 12, 12),
    new THREE.MeshStandardMaterial({ color: '#ff2844', emissive: '#ff1838', emissiveIntensity: 3.4 }),
  );
  recLed.position.set(0.08, 1.51, 0.336);
  nyAtm.add(camHousing, camRing, camGlass, recLed);

  // Detailed fanned $100 banknotes rolling out of the cash dispenser chute
  const billTex = makeDollarBillTex(maxAniso);
  const billMat = new THREE.MeshStandardMaterial({ map: billTex, roughness: 0.65, side: THREE.DoubleSide });
  for (let i = 0; i < 5; i++) {
    const bill = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.006, 0.095), billMat);
    bill.position.set(-0.10 + i * 0.045, 0.745 + i * 0.007, 0.405 + i * 0.012);
    bill.rotation.set(0.26, (i - 2) * 0.14, 0);
    nyAtm.add(bill);
  }

  nyRoom.add(nyAtm);
  root.add(nyRoom);

  // ==================== ZONE C: FEDERAL COURTROOM (x = -22, z = 0) ====================
  const court = tagEditable(new THREE.Group(), 'arch:courtroom', 'Federal Courtroom', 'architecture', 'wood');
  court.position.set(-22, 0, 0);
  addRoomShell(court, {
    w: 8.0,
    d: 7.0,
    h: 3.6,
    floorMat: rcMat('wood', { color: '#784c32', roughness: 0.64 }, 2, maxAniso),
    wallMat: rcMat('paint', { color: '#efe3cb', roughness: 0.85 }, 1, maxAniso),
    ceilMat: rcMat('paint', { color: '#f4ece0', roughness: 0.88 }, 1, maxAniso),
    trimColor: '#502a18',
    wainscotColor: '#6d3d24',
    maxAniso,
  });

  addSignBoard(
    court,
    [0, 2.82, -3.42],
    3.6,
    0.78,
    [
      ['COURT ORDER', 2.0, '#261c18'],
      ['FINE: $464,000', 1.4, '#c83a32'],
    ],
    { bg: '#faf3e2', border: '#d4a644', inner: '#c83a32', frameColor: '#422214', maxAniso },
  );
  addSignBoard(
    court,
    [-2.85, 1.95, -3.42],
    0.72,
    0.95,
    [
      ['FEDERAL', 1.15, '#2a2220'],
      ['COURT', 1.2, '#2a2220'],
      ['SEAL', 0.9, '#d4a644'],
    ],
    { bg: '#f2e6ca', border: '#502a18', frameColor: '#422214', maxAniso },
  );
  addDetailedMallPlant(court, -3.3, -2.8, 1.18, '#6a3e28', maxAniso, 17, 'prop:court_plant');

  // ---- HERO PROP 3: DETAILED JUDGE'S BENCH (height 0.86m so Judge clears top cleanly) ----
  const bench = tagEditable(new THREE.Group(), 'prop:judge_bench', "Judge's Bench & Gavel", 'prop', 'wood');
  bench.position.set(0, 0, -1.85);
  const mahogany = rcMat('wood', { color: '#6b3b24', roughness: 0.54 }, 1, maxAniso);
  const darkMahogany = rcMat('wood', { color: '#4c2614', roughness: 0.44 }, 1, maxAniso);
  const panelWood = rcMat('wood', { color: '#5c311c', roughness: 0.56 }, 1, maxAniso);

  const benchBase = new THREE.Mesh(new THREE.BoxGeometry(2.96, 0.10, 0.72), darkMahogany);
  benchBase.position.set(0, 0.05, 0);
  const benchBody = new THREE.Mesh(new THREE.BoxGeometry(2.88, 0.70, 0.66), mahogany);
  benchBody.position.set(0, 0.45, 0);
  benchBody.castShadow = true;
  benchBody.receiveShadow = true;
  const benchTop = new THREE.Mesh(new THREE.BoxGeometry(3.08, 0.06, 0.80), darkMahogany);
  benchTop.position.set(0, 0.83, 0.02);
  bench.add(benchBase, benchBody, benchTop);

  // 3 raised decorative front mahogany panels + vertical pilasters
  for (const px of [-0.92, 0, 0.92]) {
    const pFrame = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.50, 0.03), darkMahogany);
    pFrame.position.set(px, 0.45, 0.338);
    const pInset = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.40, 0.034), panelWood);
    pInset.position.set(px, 0.45, 0.344);
    bench.add(pFrame, pInset);
  }

  // Detailed Federal Court brass seal medallion
  const sealTex = makeCourtSealTex(maxAniso);
  const sealDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.22, 0.026, 24),
    rcMat('brass', { color: '#d4a644', roughness: 0.28, metalness: 0.82 }, 1, maxAniso),
  );
  sealDisc.rotation.x = Math.PI / 2;
  sealDisc.position.set(0, 0.45, 0.365);
  const sealFace = new THREE.Mesh(
    new THREE.CircleGeometry(0.21, 24),
    new THREE.MeshStandardMaterial({ map: sealTex, roughness: 0.35, metalness: 0.4 }),
  );
  sealFace.position.set(0, 0.45, 0.381);
  bench.add(sealDisc, sealFace);

  // Turned wood gavel + circular sounding block
  const soundBlock = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.092, 0.032, 16), darkMahogany);
  soundBlock.position.set(0.56, 0.876, 0.14);
  const gavelHead = new THREE.Mesh(new THREE.CylinderGeometry(0.040, 0.040, 0.13, 14), mahogany);
  gavelHead.rotation.set(0, 0.32, Math.PI / 2);
  gavelHead.position.set(0.56, 0.93, 0.14);
  const gavelHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.016, 0.24, 10), mahogany);
  gavelHandle.rotation.set(0.1, 0.32, Math.PI / 2);
  gavelHandle.position.set(0.68, 0.915, 0.20);
  bench.add(soundBlock, gavelHead, gavelHandle);

  // Gooseneck courtroom microphone
  const micBase = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.062, 0.022, 14), casterRubber);
  micBase.position.set(-0.22, 0.87, 0.14);
  const micCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.22, 0.88, 0.14),
    new THREE.Vector3(-0.22, 1.02, 0.08),
    new THREE.Vector3(-0.20, 1.07, -0.02),
  ]);
  const micNeck = new THREE.Mesh(new THREE.TubeGeometry(micCurve, 12, 0.008, 8, false), casterRubber);
  const micHead = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 10), casterRubber);
  micHead.position.set(-0.20, 1.07, -0.03);
  bench.add(micBase, micNeck, micHead);

  // Stacked leather law books & red case folder
  const lawBook1 = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.055, 0.22), rcMat('fabric', { color: '#2b4a3e', roughness: 0.72 }, 1, maxAniso));
  lawBook1.position.set(-0.74, 0.888, 0.04);
  const lawBook2 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.048, 0.20), rcMat('fabric', { color: '#7a2c2c', roughness: 0.72 }, 1, maxAniso));
  lawBook2.position.set(-0.72, 0.94, 0.05);
  lawBook2.rotation.y = 0.14;
  const caseFolder = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.032, 0.26), rcMat('paint', { color: '#c44032', roughness: 0.62 }, 1, maxAniso));
  caseFolder.position.set(-0.38, 0.876, 0.06);
  bench.add(lawBook1, lawBook2, caseFolder);

  court.add(bench);
  root.add(court);

  // ==================== ZONE D: BRIGHT TECH WORKSHOP / GARAGE (x = 44, z = 0) ====================
  const workshopAtmScreenTex = makeAtmScreenTex({
    bankName: 'ATM BOOTLOADER v4.2',
    headline: 'REPROGRAMMING',
    subline: 'PIN LOGGER OK',
    bgTop: '#0f5c8a',
    bgBot: '#0c3a5e',
    accent: '#12c4bc',
    leftLabels: ['FLASH', 'CLONE', 'NO BANK', 'TEST'],
    rightLabels: ['PIN LOG', 'SLIP', 'SAVE', 'BOOT'],
    maxAniso,
  });
  const workshopAtmCore = buildDetailedAtmBody({
    baseY: 0.14,
    bodyColor: '#314468',
    trimColor: '#4e938f',
    topperBg: '#468a86',
    topperBorder: '#d6b462',
    topperText: 'ATM · CASH',
    screenTex: workshopAtmScreenTex,
    maxAniso,
  });
  const techWorkshop = buildTechWorkshopZone(workshopAtmCore, maxAniso);
  root.add(techWorkshop);

  ensureMetricUVsOnGroup(root, 1.5);
  applyRickInkOutlines(root, { color: '#1b131e', opacity: 0.76, thresholdAngle: 28 });
  return root;
}

/**
 * Updates the Mall Fake ATM position, caster wheel rotation, dynamic black rear power cord,
 * 3-prong plug head, rear outlet status LED, and receipt slip for Scene 1 (`mall_rollin`)
 * on every frame inside the live WebGL preview.
 */
export function updateMallAtmScene1(
  envGroup: THREE.Object3D,
  localFrame: number,
  shotName: string,
  hasUserAtmTransform = false,
  tech2HandWorldPos?: [number, number, number] | null,
): void {
  const state = computeScene1AtmState(
    shotName === 'mall_rollin' ? localFrame : 240,
    shotName === 'mall_rollin' ? tech2HandWorldPos : null,
  );
  const s3 = computeScene3AtmProps(shotName, localFrame);

  envGroup.traverse((obj) => {
    if (obj.userData?.dynamicMallAtm) {
      if (!hasUserAtmTransform) {
        obj.position.set(state.atmX, state.atmY, state.atmZ);
      }
    } else if (obj.userData?.atmCasterWheel) {
      obj.rotation.z = state.casterSpinRad;
    } else if (obj.userData?.atmReceiptSlip) {
      obj.visible = s3.showReceiptSlip;
      if (s3.showReceiptSlip) {
        obj.scale.set(1, Math.max(0.08, s3.receiptFeedT), 1);
        obj.rotation.x = s3.receiptFlutterRad;
      }
    } else if (obj.userData?.atmDeclineScreen) {
      obj.visible = s3.showDeclineScreen;
    } else if (obj.userData?.atmDebitCard) {
      obj.visible = s3.showDebitCard;
      if (s3.showDebitCard) {
        obj.position.z = 0.405 - s3.debitCardInsertT * 0.085;
      }
    } else if (obj.userData?.starterCashGroup) {
      obj.visible = s3.showStarterCash;
      if (s3.showStarterCash) {
        obj.position.z = 0.46 - s3.starterCashSlideT * 0.18;
      }
    } else if (obj.userData?.bankCablePivot) {
      obj.rotation.z = s3.bankCableSwayRad;
    } else if (obj.userData?.bankLinkLed && (obj as THREE.Mesh).isMesh) {
      const mat = (obj as THREE.Mesh).material as THREE.MeshStandardMaterial;
      if (mat && mat.emissive) {
        mat.emissiveIntensity = s3.showBankLinkAlert
          ? s3.bankLinkBlinkOn
            ? 2.2
            : 0.35
          : 0.55;
      }
    } else if (obj.userData?.dynamicCordTube && (obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      const pts = state.cordPoints.map((pt) => new THREE.Vector3(pt[0], pt[1], pt[2]));
      const curve = new THREE.CatmullRomCurve3(pts);
      const nextGeo = new THREE.TubeGeometry(curve, 20, 0.017, 10, false);
      mesh.geometry.dispose();
      mesh.geometry = nextGeo;
    } else if (obj.userData?.dynamicPlugHead) {
      obj.position.set(state.plugPos[0], state.plugPos[1], state.plugPos[2]);
      obj.rotation.set(0, state.plugYaw, 0);
    } else if (obj.userData?.outletStatusLed && (obj as THREE.Mesh).isMesh) {
      const mat = (obj as THREE.Mesh).material as THREE.MeshStandardMaterial;
      if (mat && mat.color && mat.emissive) {
        if (state.isPlugged) {
          mat.color.set('#16a34a');
          mat.emissive.set('#22c55e');
          mat.emissiveIntensity = 1.65;
        } else {
          mat.color.set('#d97706');
          mat.emissive.set('#f59e0b');
          mat.emissiveIntensity = 1.25;
        }
      }
    }
  });
}


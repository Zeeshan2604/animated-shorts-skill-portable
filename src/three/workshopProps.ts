// Bright sunlit Rick's Clips Backroom Tech Workshop / Garage set (Zone D, x = 44, z = 0)
// for 05_fake_atm Scene 2 ("They bought a real cash machine on credit, reprogrammed it themselves,
// and dressed like bank technicians").
// Follows 09_WORLD_ENGINE Section 4a: max 3 Hero 3D props (ATM on shipping pallet, Programming
// Workbench with glowing laptop, Red Rolling Tool Chest) + flat 2D illustrated shelf/pegboard cards.
import * as THREE from 'three';
import { applyMetricWorldUVs, rcMat, type RcMatKind } from './rcMaps';
import { addDetailedMallPlant, addMallTrashBin } from './mallProps';
import {
  CARD_COL,
  CARD_SHAPE,
  paintCard,
  type CardKind,
} from '../../studio/src/engine/world/cards';

const NOINK = 3;

function tagProp<T extends THREE.Object3D>(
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

function makeWorkshopSignTex(
  lines: [string, number, string][],
  opts: { w?: number; h?: number; bg: string; border?: string; inner?: string; maxAniso: number },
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
  let yCursor = h * 0.14;
  const availH = h * 0.72;
  for (const [text, weight, color] of lines) {
    const bandH = (availH * weight) / totalWeight;
    const fontSize = Math.min(
      Math.round(bandH * 0.78),
      Math.round((w * 0.88) / Math.max(4, text.length * 0.56)),
    );
    g.font = `900 ${Math.max(16, fontSize)}px "Inter", system-ui, sans-serif`;
    g.fillStyle = color;
    g.fillText(text, w / 2, yCursor + bandH / 2);
    yCursor += bandH;
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = opts.maxAniso;
  return tex;
}

function makeLaptopScreenTex(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 320;
  const g = c.getContext('2d')!;
  g.fillStyle = '#0d2238';
  g.fillRect(0, 0, 512, 320);

  // Bright turquoise title bar
  g.fillStyle = '#12b8b2';
  g.fillRect(0, 0, 512, 46);
  g.fillStyle = '#ffffff';
  g.font = '900 22px monospace';
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  g.fillText('ATM_OS v4.2  //  REPROGRAM', 18, 24);

  // Code / hacking status lines
  const rows: [string, string][] = [
    ['> CONNECT ATM_BOARD_USB ... OK', '#66f2b8'],
    ['> DISABLE BANK_UPLINK   ... DONE', '#ffe46b'],
    ['> INSTALL PIN_LOGGER    ... 100%', '#5ae8ff'],
    ['> FAKE SLIP: "NOT PROCESSED"', '#ff8c66'],
    ['> STATUS: READY FOR MALL', '#66f2b8'],
  ];
  g.font = '700 20px monospace';
  rows.forEach(([txt, col], idx) => {
    g.fillStyle = col;
    g.fillText(txt, 20, 86 + idx * 38);
  });

  // Glowing progress bar
  g.fillStyle = '#1a3a58';
  g.fillRect(20, 270, 472, 26);
  g.fillStyle = '#2ee698';
  g.fillRect(24, 274, 412, 18);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function makeWorkshopFloorTex(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#d4cab4';
  g.fillRect(0, 0, 256, 256);
  g.fillStyle = '#c4b89f';
  for (let r = 0; r < 4; r++) {
    for (let col = 0; col < 4; col++) {
      if ((r + col) % 2 === 1) {
        g.fillRect(col * 64, r * 64, 64, 64);
      }
    }
  }
  g.strokeStyle = 'rgba(54, 42, 30, 0.22)';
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
  tex.repeat.set(4, 3);
  tex.anisotropy = maxAniso;
  return tex;
}

function makePegboardTex(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#aa383d';
  g.fillRect(0, 0, 512, 256);
  g.strokeStyle = '#742228';
  g.lineWidth = 10;
  g.strokeRect(5, 5, 502, 246);
  g.fillStyle = '#4e1418';
  for (let y = 26; y < 240; y += 22) {
    for (let x = 24; x < 496; x += 22) {
      g.beginPath();
      g.arc(x, y, 3.2, 0, Math.PI * 2);
      g.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function addWorkshopShelfWith2DCards(
  parent: THREE.Group,
  x: number,
  z: number,
  maxAniso: number,
  opts: { frameColor: string; words: string[]; kinds: CardKind[]; seedOffset: number },
) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const frameMat = rcMat('powderCoat', { color: opts.frameColor }, 1, maxAniso);
  const deckMat = rcMat('wood', { color: '#dca462' }, 1, maxAniso);

  for (const sx of [-0.94, 0.94]) {
    for (const sz of [-0.18, 0.18]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.96, 0.05), frameMat);
      post.position.set(sx, 0.98, sz);
      post.castShadow = true;
      g.add(post);
    }
  }

  for (let lv = 0; lv < 4; lv++) {
    const y = 0.14 + lv * 0.48;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.04, 0.40), deckMat);
    deck.position.set(0, y, 0);
    deck.receiveShadow = true;
    g.add(deck);

    for (let i = 0; i < 5; i++) {
      const idx = lv * 5 + i + opts.seedOffset;
      if (idx % 5 === 1 || idx % 5 === 3) continue; // ~60% stocked breathing room
      const kind = opts.kinds[idx % opts.kinds.length];
      const word = opts.words[idx % opts.words.length];
      const col = CARD_COL[idx % CARD_COL.length];
      const { tex, aspect } = paintCard({ kind, color: col, word, seed: idx + 31 });
      const cardH = Math.min(0.36, CARD_SHAPE[kind].h * 1.44);
      const cardW = cardH * aspect;
      const mat = new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(cardW, cardH), mat);
      mesh.layers.set(NOINK);
      mesh.position.set(-0.68 + i * 0.34, y + 0.02 + cardH / 2, 0.05 + (i % 2) * 0.02);
      g.add(mesh);
    }
  }
  parent.add(g);
}

/**
 * Builds Zone D: Bright Sunlit Tech Workshop / Garage at world x = 44, z = 0.
 * Accepts `atmBody` (built via shared `buildDetailedAtmBody`) so the ATM on the shipping pallet
 * is 100% consistent in craftsmanship with the mall ATM.
 */
export function buildTechWorkshopZone(
  atmBody: THREE.Group,
  maxAniso: number,
): THREE.Group {
  const ws = tagProp(
    new THREE.Group(),
    'arch:tech_workshop',
    'ATM Reprogramming Tech Workshop',
    'architecture',
    'terrazzo',
  );
  ws.position.set(44, 0, 0);

  const w = 10.8;
  const d = 7.4;
  const h = 4.2;

  // Room shell: warm sunlit Rick's Clips golden-cream plaster walls + warm honey-oak trim + glossy tiled workshop floor
  const floor = new THREE.Mesh(
    applyMetricWorldUVs(new THREE.BoxGeometry(w + 0.3, 0.08, d + 0.3), 1.4),
    rcMat('terrazzo', { map: makeWorkshopFloorTex(maxAniso), color: '#ffffff' }, 1, maxAniso),
  );
  floor.position.set(0, -0.04, 0);
  floor.receiveShadow = true;
  const ceil = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.3, 0.08, d + 0.3),
    rcMat('wall', { color: '#a48460' }, 2, maxAniso),
  );
  ceil.position.set(0, h + 0.04, 0);

  const wallMat = rcMat('wall', { color: '#be9c76' }, 2, maxAniso);
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.16), wallMat);
  backWall.position.set(0, h / 2, -d / 2 - 0.08);
  backWall.receiveShadow = true;
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.16, h, d), wallMat);
  leftWall.position.set(-w / 2 - 0.08, h / 2, 0);
  leftWall.receiveShadow = true;
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.16, h, d), wallMat);
  rightWall.position.set(w / 2 + 0.08, h / 2, 0);
  rightWall.receiveShadow = true;

  const trimMat = rcMat('wood', { color: '#7e5030' }, 1, maxAniso);
  const baseBack = new THREE.Mesh(new THREE.BoxGeometry(w, 0.16, 0.06), trimMat);
  baseBack.position.set(0, 0.08, -d / 2 + 0.03);
  const crownBack = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, 0.07), trimMat);
  crownBack.position.set(0, h - 0.06, -d / 2 + 0.035);
  const wainscot = new THREE.Mesh(
    new THREE.BoxGeometry(w, 0.92, 0.04),
    rcMat('paint', { color: '#a2805a' }, 1, maxAniso),
  );
  wainscot.position.set(0, 0.46, -d / 2 + 0.02);
  ws.add(floor, ceil, backWall, leftWall, rightWall, baseBack, crownBack, wainscot);

  // Soft neutral daylight Clerestory Window on Left Wall
  const winFrame = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.35, 2.35), trimMat);
  winFrame.position.set(-w / 2 + 0.04, 2.45, -0.8);
  const winGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.15, 1.15),
    new THREE.MeshStandardMaterial({
      color: '#eeeae0',
      emissive: '#e6dfd2',
      emissiveIntensity: 0.62,
      roughness: 0.25,
    }),
  );
  winGlow.rotation.y = Math.PI / 2;
  winGlow.position.set(-w / 2 + 0.11, 2.45, -0.8);
  ws.add(winFrame, winGlow);

  // Overhead neutral-white industrial pendant light fixtures (slate steel hood matching Panel 4)
  const lampHousingMat = rcMat('powderCoat', { color: '#4c5868' }, 1, maxAniso);
  const bulbMat = new THREE.MeshStandardMaterial({
    color: '#f5f4f0',
    emissive: '#eceae4',
    emissiveIntensity: 1.0,
  });
  for (const lx of [-2.1, 1.8]) {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.52, 8), lampHousingMat);
    rod.position.set(lx, h - 0.26, -1.5);
    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.10, 0.34), lampHousingMat);
    hood.position.set(lx, h - 0.54, -1.5);
    const tube = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.04, 0.18), bulbMat);
    tube.position.set(lx, h - 0.60, -1.5);
    ws.add(rod, hood, tube);
  }

  // Deep Muted Slate-Teal Anti-Fatigue Workshop Floor Mat with subtle antique-ochre trim (matches Panel 4)
  const matMesh = new THREE.Mesh(
    new THREE.BoxGeometry(3.85, 0.014, 1.85),
    rcMat('fabric', { color: '#478279' }, 2, maxAniso),
  );
  matMesh.position.set(-0.55, 0.007, -1.65);
  matMesh.receiveShadow = true;
  const matBorder = new THREE.Mesh(
    new THREE.BoxGeometry(3.92, 0.010, 1.92),
    rcMat('fabric', { color: '#b48a46' }, 2, maxAniso),
  );
  matBorder.position.set(-0.55, 0.005, -1.65);
  ws.add(matBorder, matMesh);

  // Overhead Workshop Banner Sign (soft warm ivory + muted teal + walnut frame matching Panel 4)
  const signTex = makeWorkshopSignTex(
    [
      ['ATM TECH WORKSHOP', 2.1, '#443d38'],
      ['CREDIT PURCHASE  ·  REPROGRAMMING BAY', 0.85, '#468480'],
    ],
    { bg: '#e3dac8', border: '#5c938e', inner: '#be9854', maxAniso },
  );
  const signFrame = new THREE.Mesh(
    new THREE.BoxGeometry(4.18, 0.78, 0.08),
    rcMat('wood', { color: '#62422c' }, 1, maxAniso),
  );
  signFrame.position.set(0.0, 3.32, -d / 2 + 0.06);
  const signFace = new THREE.Mesh(
    new THREE.PlaneGeometry(4.06, 0.68),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.55 }),
  );
  signFace.position.set(0.0, 3.32, -d / 2 + 0.105);
  ws.add(signFrame, signFace);

  // Back-wall Deep Brick-Crimson Tool Pegboard + Credit Purchase Invoice Slip + 2D Tool Cards
  const pegMesh = new THREE.Mesh(
    new THREE.BoxGeometry(2.36, 1.24, 0.04),
    rcMat('powderCoat', { map: makePegboardTex(maxAniso), color: '#ffffff' }, 1, maxAniso),
  );
  pegMesh.position.set(0.15, 2.02, -d / 2 + 0.04);
  ws.add(pegMesh);

  const pegWords = ['WRENCH', 'METER', 'CABLE', 'DRILL'];
  const pegKinds: CardKind[] = ['bar', 'box', 'tin', 'bottle'];
  for (let i = 0; i < 4; i++) {
    const { tex, aspect } = paintCard({
      kind: pegKinds[i],
      color: CARD_COL[(i + 2) % CARD_COL.length],
      word: pegWords[i],
      seed: 71 + i,
    });
    const ch = 0.34;
    const cw = ch * aspect;
    const card = new THREE.Mesh(
      new THREE.PlaneGeometry(cw, ch),
      new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide }),
    );
    card.layers.set(NOINK);
    card.position.set(-0.62 + i * 0.52, 2.12 + (i % 2 === 0 ? 0.08 : -0.14), -d / 2 + 0.075);
    ws.add(card);
  }

  // Soft ivory "CREDIT RECEIPT — $2,999" invoice poster pinned beside pegboard (matches Panel 4)
  const invTex = makeWorkshopSignTex(
    [
      ['CREDIT RECEIPT', 1.2, '#a8302c'],
      ['ATM UNIT: $2,999', 1.4, '#342e2c'],
      ['0% DOWN · APPROVED', 0.9, '#2e6e48'],
    ],
    { w: 384, h: 420, bg: '#eae0cc', border: '#b63834', maxAniso },
  );
  const invBoard = new THREE.Mesh(
    new THREE.BoxGeometry(0.74, 0.84, 0.04),
    new THREE.MeshStandardMaterial({ map: invTex, roughness: 0.6 }),
  );
  invBoard.position.set(-1.55, 2.02, -d / 2 + 0.05);
  ws.add(invBoard);

  // Left & Right Industrial Shelves stocked with 2D illustrated electronics & uniform gear cards
  addWorkshopShelfWith2DCards(ws, -3.55, -3.28, maxAniso, {
    frameColor: '#245da8',
    words: ['CHIPS', 'BOARD', 'WIRE', 'TAPE', 'PARTS'],
    kinds: ['box', 'tin', 'box', 'jar', 'bar'],
    seedOffset: 3,
  });
  addWorkshopShelfWith2DCards(ws, 3.25, -3.28, maxAniso, {
    frameColor: '#129894',
    words: ['BADGE', 'CAP', 'SHIRT', 'BOOTS', 'TECH'],
    kinds: ['box', 'bag', 'box', 'bag', 'tin'],
    seedOffset: 11,
  });

  // ==================== HERO PROP 1: PROGRAMMING WORKBENCH + GLOWING LAPTOP ====================
  const bench = tagProp(
    new THREE.Group(),
    'prop:workshop_workbench',
    'ATM Programming Workbench & Laptop',
    'prop',
    'wood',
  );
  bench.position.set(-1.38, 0, -1.95);

  const oakMat = rcMat('wood', { color: '#b47a44' }, 1, maxAniso);
  const legMat = rcMat('powderCoat', { color: '#2b3646' }, 1, maxAniso);
  const darkMetal = rcMat('metal', { color: '#1f2634' }, 1, maxAniso);

  const topSlab = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.07, 0.78), oakMat);
  topSlab.position.set(0, 0.86, 0);
  topSlab.castShadow = true;
  topSlab.receiveShadow = true;
  const lowerShelf = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.04, 0.66), oakMat);
  lowerShelf.position.set(0, 0.24, 0);
  bench.add(topSlab, lowerShelf);

  for (const lx of [-0.76, 0.76]) {
    for (const lz of [-0.32, 0.32]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.83, 0.06), legMat);
      leg.position.set(lx, 0.415, lz);
      leg.castShadow = true;
      bench.add(leg);
    }
  }

  // Glowing Reprogramming Laptop positioned right-front on workbench so tech2's face never blocks screen
  const laptop = new THREE.Group();
  laptop.position.set(0.32, 0.895, 0.14);
  laptop.rotation.y = 0.24;
  const lapBase = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.024, 0.32), rcMat('brushedSteel', { color: '#c4d0de' }, 1, maxAniso));
  lapBase.position.set(0, 0.012, 0);
  const lapKeys = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.008, 0.16), darkMetal);
  lapKeys.position.set(0, 0.026, -0.02);
  const lapLid = new THREE.Group();
  lapLid.position.set(0, 0.024, -0.155);
  lapLid.rotation.x = -0.22;
  const lidBack = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.32, 0.018), rcMat('powderCoat', { color: '#243248' }, 1, maxAniso));
  lidBack.position.set(0, 0.16, 0);
  const lapScreenTex = makeLaptopScreenTex(maxAniso);
  const lidScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.44, 0.28),
    new THREE.MeshStandardMaterial({
      map: lapScreenTex,
      emissive: '#ffffff',
      emissiveMap: lapScreenTex,
      emissiveIntensity: 0.96,
      roughness: 0.18,
    }),
  );
  lidScreen.position.set(0, 0.16, 0.011);
  lapLid.add(lidBack, lidScreen);
  laptop.add(lapBase, lapKeys, lapLid);
  bench.add(laptop);

  // Secondary Green PCB Skimmer Board + Yellow Mug + Credit Card arranged cleanly beside laptop
  const pcb = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.014, 0.20),
    rcMat('plastic', { color: '#1c9652' }, 1, maxAniso),
  );
  pcb.position.set(-0.36, 0.902, 0.04);
  const chip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.024, 0.08), darkMetal);
  chip.position.set(-0.36, 0.918, 0.04);
  const pcbLed = new THREE.Mesh(
    new THREE.SphereGeometry(0.014, 10, 10),
    new THREE.MeshStandardMaterial({ color: '#ffae24', emissive: '#ff9614', emissiveIntensity: 1.8 }),
  );
  pcbLed.position.set(-0.28, 0.922, 0.09);
  const mug = new THREE.Mesh(
    new THREE.CylinderGeometry(0.044, 0.040, 0.10, 14),
    rcMat('ceramic', { color: '#f6c432' }, 1, maxAniso),
  );
  mug.position.set(-0.66, 0.945, 0.14);
  const creditCard = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.008, 0.07),
    rcMat('plastic', { color: '#e8342c' }, 1, maxAniso),
  );
  creditCard.position.set(0.68, 0.90, 0.18);
  creditCard.rotation.y = -0.35;
  bench.add(pcb, chip, pcbLed, mug, creditCard);
  ws.add(bench);

  // ==================== HERO PROP 2: REAL CASH MACHINE ON WOODEN SHIPPING PALLET ====================
  const atmStation = tagProp(
    new THREE.Group(),
    'prop:workshop_atm_pallet',
    'ATM on Shipping Pallet (Open Service Bay)',
    'prop',
    'powderCoat',
  );
  atmStation.position.set(0.25, 0, -1.85);

  // Slatted wooden shipping pallet (bottom flush at y = 0, top at y = 0.14)
  const palletMat = rcMat('wood', { color: '#ba844c' }, 1, maxAniso);
  const palletDark = rcMat('wood', { color: '#966636' }, 1, maxAniso);
  for (const sx of [-0.46, 0, 0.46]) {
    const runner = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.10, 0.86), palletDark);
    runner.position.set(sx, 0.05, 0);
    runner.castShadow = true;
    atmStation.add(runner);
  }
  for (let i = 0; i < 5; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.036, 0.14), palletMat);
    slat.position.set(0, 0.122, -0.34 + i * 0.17);
    slat.castShadow = true;
    slat.receiveShadow = true;
    atmStation.add(slat);
  }

  // Detailed ATM body seated squarely on top of the shipping pallet (baseY = 0.14 passed by caller)
  atmStation.add(atmBody);

  // Opened right-side electronics service bay exposing glowing green circuit board & wiring
  const bayRecess = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.52, 0.36), darkMetal);
  bayRecess.position.set(0.41, 1.12, 0.0);
  const motherBoard = new THREE.Mesh(
    new THREE.BoxGeometry(0.024, 0.42, 0.28),
    rcMat('plastic', { color: '#1ca658' }, 1, maxAniso),
  );
  motherBoard.position.set(0.426, 1.12, 0.0);
  const bayDoor = new THREE.Mesh(
    new THREE.BoxGeometry(0.03, 0.54, 0.38),
    rcMat('powderCoat', { color: '#245da8' }, 1, maxAniso),
  );
  bayDoor.position.set(0.55, 1.12, -0.26);
  bayDoor.rotation.y = 0.92;
  const boardLed = new THREE.Mesh(
    new THREE.SphereGeometry(0.018, 10, 10),
    new THREE.MeshStandardMaterial({ color: '#38f098', emissive: '#22e684', emissiveIntensity: 2.0 }),
  );
  boardLed.position.set(0.445, 1.24, 0.06);
  atmStation.add(bayRecess, motherBoard, bayDoor, boardLed);

  // "CREDIT · $2,999" bright shipping tag mounted on front-left of pallet/crate
  const tagTex = makeWorkshopSignTex(
    [
      ['CREDIT BUY', 1.2, '#ffffff'],
      ['$2,999', 1.6, '#ffe552'],
    ],
    { w: 256, h: 160, bg: '#dc2e2c', border: '#ffffff', maxAniso },
  );
  const creditTag = new THREE.Mesh(
    new THREE.PlaneGeometry(0.38, 0.22),
    new THREE.MeshStandardMaterial({ map: tagTex, roughness: 0.45 }),
  );
  creditTag.position.set(-0.426, 0.56, 0.06);
  creditTag.rotation.y = -Math.PI / 2;
  atmStation.add(creditTag);
  ws.add(atmStation);

  // Vivid diagnostic programming cables arching from the Workbench Laptop directly into the ATM!
  const cyanCable = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.05, 0.91, -1.90),
    new THREE.Vector3(-0.74, 0.98, -1.86),
    new THREE.Vector3(-0.46, 0.88, -1.82),
    new THREE.Vector3(-0.18, 1.06, -1.80),
  ]);
  const amberCable = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.86, 0.91, -1.88),
    new THREE.Vector3(-0.60, 0.80, -1.78),
    new THREE.Vector3(-0.38, 0.92, -1.78),
    new THREE.Vector3(-0.16, 0.96, -1.78),
  ]);
  ws.add(
    new THREE.Mesh(
      new THREE.TubeGeometry(cyanCable, 18, 0.016, 8, false),
      rcMat('plastic', { color: '#14d4cc' }, 1, maxAniso),
    ),
    new THREE.Mesh(
      new THREE.TubeGeometry(amberCable, 18, 0.014, 8, false),
      rcMat('plastic', { color: '#f6a824' }, 1, maxAniso),
    ),
  );

  // ==================== HERO PROP 3: RED ROLLING MECHANIC'S TOOL CHEST ====================
  const chest = tagProp(
    new THREE.Group(),
    'prop:workshop_tool_chest',
    'Crimson Rolling Tool Chest & Tech Badges',
    'prop',
    'powderCoat',
  );
  chest.position.set(2.65, 0, -2.18);
  chest.rotation.y = -0.18;

  const redSteel = rcMat('powderCoat', { color: '#b4322e' }, 1, maxAniso);
  const chrome = rcMat('brushedSteel', { color: '#dde5f0' }, 1, maxAniso);
  const wheelMat = rcMat('plastic', { color: '#1c1b22' }, 1, maxAniso);

  // 4 grounded casters (y = 0..0.09)
  for (const cx of [-0.36, 0.36]) {
    for (const cz of [-0.18, 0.18]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.036, 14), wheelMat);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(cx, 0.045, cz);
      chest.add(wheel);
    }
  }
  const chestBody = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.86, 0.50), redSteel);
  chestBody.position.set(0, 0.52, 0);
  chestBody.castShadow = true;
  chestBody.receiveShadow = true;
  chest.add(chestBody);

  // 4 drawer handles across front
  for (let i = 0; i < 4; i++) {
    const dy = 0.24 + i * 0.19;
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.028, 0.03), chrome);
    handle.position.set(0, dy, 0.262);
    chest.add(handle);
  }
  // Technician blue uniform cap & bright ID badge box sitting atop the tool chest
  const capCrown = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
    rcMat('fabric', { color: '#245288' }, 1, maxAniso),
  );
  capCrown.position.set(-0.20, 0.955, 0.02);
  const capBrim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 0.015, 14, 1, false, -0.8, 1.6),
    rcMat('fabric', { color: '#1c3e68' }, 1, maxAniso),
  );
  capBrim.position.set(-0.20, 0.96, 0.09);
  const badgeBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.09, 0.20),
    rcMat('paper', { color: '#f6eed8' }, 1, maxAniso),
  );
  badgeBox.position.set(0.20, 0.995, 0.02);
  chest.add(capCrown, capBrim, badgeBox);
  ws.add(chest);

  // Grounded Shipping Cardboard Crate (left flank), Workshop Plant (right flank), Trash Bin
  const crate = new THREE.Mesh(
    new THREE.BoxGeometry(0.72, 0.56, 0.62),
    rcMat('paper', { color: '#d4a05c' }, 1, maxAniso),
  );
  crate.position.set(-3.75, 0.28, -1.72);
  crate.rotation.y = 0.16;
  crate.castShadow = true;
  crate.receiveShadow = true;
  ws.add(crate);

  addDetailedMallPlant(ws, 3.85, -2.15, 1.24, '#e26a32', maxAniso, 29, 'prop:workshop_plant');
  addMallTrashBin(ws, -3.55, -2.58, 0.25, maxAniso, 'prop:workshop_bin');

  return ws;
}

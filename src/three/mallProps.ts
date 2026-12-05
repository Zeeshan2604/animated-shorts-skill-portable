// Modular high-detail PBR Shopping Mall architecture & organically scattered prop builders.
// Every single prop is bottom-pivoted strictly at y = 0 (zero floating geometry), uses distinct
// normal/bump/roughness/reflection PBR classes from rcMaps.ts, and never clips adjacent fixtures.
import * as THREE from 'three';
import { rcMat, type RcMatKind } from './rcMaps';

/** Deterministic seeded PRNG so random prop placement is organic yet 100% repeatable */
export function makeMallRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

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

/**
 * Grounded, lush, multi-part Mall Planter & Ficus/Palm Plant (ZERO floating leaves!).
 * Hierarchy from y = 0 upward:
 *   1. Fluted tapered terracotta/concrete pot + thick rolled top rim (y = 0 .. 0.44)
 *   2. Coarse dark organic soil mound + decorative river pebbles seated inside rim (y = 0.36 .. 0.43)
 *   3. Central woody trunk + multi-branched stems rooted deep INSIDE soil (y = 0.34 .. top)
 *   4. Layered arched botanical leaves physically attached to each branch tip
 */
export function addDetailedMallPlant(
  parent: THREE.Group,
  x: number,
  z: number,
  height: number,
  potColor: string,
  maxAniso: number,
  seed = 1,
  editableId?: string,
): THREE.Group {
  const rand = makeMallRng(seed * 97 + 13);
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rand() * Math.PI * 2;
  if (editableId) tagProp(g, editableId, 'Mall Potted Plant', 'prop', 'terracotta');

  const potH = Math.min(0.46, Math.max(0.32, height * 0.34));
  const topR = 0.22 + (height - 1.0) * 0.04;
  const botR = topR * 0.72;

  const potMat = rcMat('terracotta', { color: potColor }, 1, maxAniso);
  const soilMat = rcMat('soil', { color: '#38251a' }, 2, maxAniso);
  const barkMat = rcMat('wood', { color: '#5c3c24' }, 1, maxAniso);
  const pebbleMat = rcMat('concrete', { color: '#9c9488' }, 1, maxAniso);

  // Subtle floor saucer so pot base sits visually anchored to the polished terrazzo
  const saucer = new THREE.Mesh(
    new THREE.CylinderGeometry(botR + 0.03, botR + 0.04, 0.025, 18),
    potMat,
  );
  saucer.position.y = 0.0125;
  saucer.receiveShadow = true;

  // Tapered fluted pot body
  const potBody = new THREE.Mesh(
    new THREE.CylinderGeometry(topR, botR, potH - 0.04, 18),
    potMat,
  );
  potBody.position.y = 0.02 + (potH - 0.04) / 2;
  potBody.castShadow = true;
  potBody.receiveShadow = true;

  // Rolled lip collar
  const rim = new THREE.Mesh(
    new THREE.CylinderGeometry(topR + 0.024, topR + 0.01, 0.055, 18),
    potMat,
  );
  rim.position.y = potH - 0.015;
  rim.castShadow = true;

  // Coarse soil mound seated cleanly INSIDE the rim
  const soilY = potH - 0.03;
  const soil = new THREE.Mesh(
    new THREE.CylinderGeometry(topR - 0.018, topR - 0.03, 0.06, 16),
    soilMat,
  );
  soil.position.y = soilY;
  soil.receiveShadow = true;
  g.add(saucer, potBody, rim, soil);

  // Small decorative river pebbles resting directly on top of the soil bed
  for (let p = 0; p < 5; p++) {
    const pa = (p / 5) * Math.PI * 2 + rand() * 0.5;
    const pr = topR * (0.35 + rand() * 0.38);
    const peb = new THREE.Mesh(new THREE.SphereGeometry(0.024 + rand() * 0.01, 8, 6), pebbleMat);
    peb.scale.set(1.2, 0.55, 1.0);
    peb.position.set(Math.cos(pa) * pr, soilY + 0.032, Math.sin(pa) * pr);
    g.add(peb);
  }

  // Main woody trunk rooted 4cm INSIDE the soil bed so it can NEVER detach
  const trunkBaseY = soilY - 0.02;
  const trunkH = Math.max(0.28, (height - potH) * 0.52);
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.024, 0.040, trunkH, 10),
    barkMat,
  );
  trunk.position.y = trunkBaseY + trunkH / 2;
  trunk.castShadow = true;
  g.add(trunk);

  // Two-tone waxy botanical foliage materials (reacting to light via veined foliage normal/roughness maps)
  const leafDark = rcMat('foliage', { color: '#2c7634' }, 1, maxAniso);
  const leafBright = rcMat('foliage', { color: '#4a9842' }, 1, maxAniso);
  const stemMat = rcMat('foliage', { color: '#356e2e' }, 1, maxAniso);

  // Create sculpted arched botanical leaf blade geometry (pivoted at base = 0 so it attaches directly to stem tip!)
  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.quadraticCurveTo(0.085, 0.08, 0.065, 0.21);
  leafShape.quadraticCurveTo(0.03, 0.30, 0, 0.34);
  leafShape.quadraticCurveTo(-0.03, 0.30, -0.065, 0.21);
  leafShape.quadraticCurveTo(-0.085, 0.08, 0, 0);
  const leafGeo = new THREE.ExtrudeGeometry(leafShape, {
    depth: 0.008,
    bevelEnabled: false,
    curveSegments: 6,
  });
  leafGeo.translate(0, 0, -0.004);

  // 12 curved physical stems branching directly out of the woody trunk, each holding an attached leaf frond
  const frondCount = 12;
  for (let i = 0; i < frondCount; i++) {
    const tier = Math.floor(i / 4); // 0 = lower, 1 = mid, 2 = crown
    const a = ((i % 4) / 4) * Math.PI * 2 + tier * 0.52 + (rand() - 0.5) * 0.26;
    const attachY = trunkBaseY + trunkH * (0.45 + tier * 0.26);
    const reach = (0.14 + (2 - tier) * 0.055) * (0.88 + rand() * 0.24);
    const rise = (0.12 + tier * 0.075) * (0.88 + rand() * 0.22);

    const p0 = new THREE.Vector3(0, attachY, 0);
    const p1 = new THREE.Vector3(
      Math.cos(a) * reach * 0.52,
      attachY + rise * 0.72,
      Math.sin(a) * reach * 0.52,
    );
    const p2 = new THREE.Vector3(
      Math.cos(a) * reach,
      attachY + rise,
      Math.sin(a) * reach,
    );
    const stemCurve = new THREE.CatmullRomCurve3([p0, p1, p2]);
    const stem = new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 6, 0.009, 6, false), stemMat);
    stem.castShadow = true;
    g.add(stem);

    // Leaf base sits 1.5cm tucked onto the stem tip — physically joined, never floating!
    const leafPivot = new THREE.Group();
    leafPivot.position.copy(p2);
    leafPivot.rotation.y = -a + Math.PI / 2;
    const leaf = new THREE.Mesh(leafGeo, i % 2 === 0 ? leafBright : leafDark);
    const lScale = (0.78 + rand() * 0.34) * (height / 1.15);
    leaf.scale.set(lScale, lScale, 1);
    leaf.rotation.x = 0.52 + (2 - tier) * 0.24 + (rand() - 0.5) * 0.14;
    leaf.castShadow = true;
    leafPivot.add(leaf);
    g.add(leafPivot);
  }

  // Central crown rosette directly on top of the trunk tip
  const crownTop = trunkBaseY + trunkH - 0.01;
  for (let c = 0; c < 4; c++) {
    const ca = (c / 4) * Math.PI * 2 + 0.35;
    const crownPivot = new THREE.Group();
    crownPivot.position.set(0, crownTop, 0);
    crownPivot.rotation.y = ca;
    const cl = new THREE.Mesh(leafGeo, leafBright);
    const cs = 0.74 * (height / 1.15);
    cl.scale.set(cs, cs, 1);
    cl.rotation.x = 0.28 + rand() * 0.14;
    crownPivot.add(cl);
    g.add(crownPivot);
  }

  parent.add(g);
  return g;
}

/**
 * Oak-slat Mall Bench with brushed-steel legs/armrests + optional randomly placed shopping bags & coffee cup.
 * Strictly bottom-pivoted at y = 0.
 */
export function addMallBenchWithClutter(
  parent: THREE.Group,
  x: number,
  z: number,
  ry: number,
  maxAniso: number,
  opts: { id: string; seed: number; width?: number; withBags?: boolean; withCup?: boolean },
): THREE.Group {
  const rand = makeMallRng(opts.seed);
  const w = opts.width ?? 1.65;
  const g = tagProp(new THREE.Group(), opts.id, 'Mall Concourse Bench', 'prop', 'wood');
  g.position.set(x, 0, z);
  g.rotation.y = ry;

  const woodMat = rcMat('wood', { color: '#a87444' }, 1, maxAniso);
  const steelMat = rcMat('brushedSteel', { color: '#c4cdd8' }, 1, maxAniso);
  const darkMetal = rcMat('metal', { color: '#2b3240' }, 1, maxAniso);

  // Heavy steel U-legs touching y = 0 flush
  for (const sx of [-w / 2 + 0.18, w / 2 - 0.18]) {
    const legF = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.42, 0.055), darkMetal);
    legF.position.set(sx, 0.21, 0.19);
    legF.castShadow = true;
    const legB = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.42, 0.055), darkMetal);
    legB.position.set(sx, 0.21, -0.19);
    legB.castShadow = true;
    const footBar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.025, 0.46), darkMetal);
    footBar.position.set(sx, 0.0125, 0);
    const seatBrace = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.44), darkMetal);
    seatBrace.position.set(sx, 0.41, 0);
    // Curved brushed steel armrest
    const armTop = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.03, 0.40), steelMat);
    armTop.position.set(sx, 0.61, 0);
    const armPostF = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.18, 0.036), steelMat);
    armPostF.position.set(sx, 0.51, 0.17);
    const armPostB = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.18, 0.036), steelMat);
    armPostB.position.set(sx, 0.51, -0.17);
    g.add(legF, legB, footBar, seatBrace, armTop, armPostF, armPostB);
  }

  // 4 beveled oak seat slats (top surface at y = 0.455)
  for (let i = 0; i < 4; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(w, 0.036, 0.095), woodMat);
    slat.position.set(0, 0.437, -0.165 + i * 0.11);
    slat.castShadow = true;
    slat.receiveShadow = true;
    g.add(slat);
  }

  // Optional randomly placed colorful paper shopping bags seated flush on the bench (y = 0.455)
  if (opts.withBags) {
    const bagCols = ['#d84c42', '#2d8b8a', '#e4b23c', '#5b6ec4'];
    const bagCount = 2;
    for (let b = 0; b < bagCount; b++) {
      const bx = -w * 0.24 + b * 0.24 + (rand() - 0.5) * 0.05;
      const bw = 0.17 + rand() * 0.04;
      const bh = 0.22 + rand() * 0.05;
      const bd = 0.095 + rand() * 0.02;
      const bagMat = rcMat('paper', { color: bagCols[(opts.seed + b) % bagCols.length] }, 1, maxAniso);
      const bagGroup = new THREE.Group();
      bagGroup.position.set(bx, 0.455, (rand() - 0.5) * 0.08);
      bagGroup.rotation.y = (rand() - 0.5) * 0.55;
      const bagBody = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), bagMat);
      bagBody.position.y = bh / 2;
      bagBody.castShadow = true;
      const handleGeo = new THREE.TorusGeometry(0.042, 0.005, 6, 12, Math.PI);
      const handleMat = rcMat('fabric', { color: '#f4ebd6' }, 1, maxAniso);
      const h1 = new THREE.Mesh(handleGeo, handleMat);
      h1.position.set(0, bh, bd * 0.35);
      const h2 = new THREE.Mesh(handleGeo, handleMat);
      h2.position.set(0, bh, -bd * 0.35);
      bagGroup.add(bagBody, h1, h2);
      g.add(bagGroup);
    }
  }

  // Optional takeaway coffee cup sitting flush on the bench slat
  if (opts.withCup) {
    const cx = w * 0.27 + (rand() - 0.5) * 0.08;
    const cup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.038, 0.028, 0.115, 14),
      rcMat('paper', { color: '#f4ede0' }, 1, maxAniso),
    );
    cup.position.set(cx, 0.455 + 0.0575, 0.04);
    const sleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.032, 0.046, 14),
      rcMat('paper', { color: '#9c6e44' }, 1, maxAniso),
    );
    sleeve.position.set(cx, 0.455 + 0.058, 0.04);
    const lid = new THREE.Mesh(
      new THREE.CylinderGeometry(0.041, 0.041, 0.016, 14),
      rcMat('plastic', { color: '#ffffff' }, 1, maxAniso),
    );
    lid.position.set(cx, 0.455 + 0.121, 0.04);
    g.add(cup, sleeve, lid);
  }

  parent.add(g);
  return g;
}

/** Illuminated freestanding Shopping Mall Directory & Floor-Plan Map Kiosk */
export function addMallDirectoryKiosk(
  parent: THREE.Group,
  x: number,
  z: number,
  ry: number,
  maxAniso: number,
): THREE.Group {
  const g = tagProp(new THREE.Group(), 'prop:mall_directory', 'Mall Directory Kiosk', 'prop', 'brushedSteel');
  g.position.set(x, 0, z);
  g.rotation.y = ry;

  const steelMat = rcMat('brushedSteel', { color: '#c8d2de' }, 1, maxAniso);
  const darkMetal = rcMat('powderCoat', { color: '#243044' }, 1, maxAniso);
  const glassMat = rcMat('glass', { color: '#e6f5ff', opacity: 0.18 }, 1, maxAniso);

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.12, 0.44), darkMetal);
  plinth.position.y = 0.06;
  const cabinet = new THREE.Mesh(new THREE.BoxGeometry(0.84, 1.88, 0.24), darkMetal);
  cabinet.position.y = 1.06;
  cabinet.castShadow = true;
  const sideRailL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.92, 0.28), steelMat);
  sideRailL.position.set(-0.42, 1.06, 0);
  const sideRailR = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.92, 0.28), steelMat);
  sideRailR.position.set(0.42, 1.06, 0);
  const topCap = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.08, 0.30), steelMat);
  topCap.position.y = 2.02;

  // High-res procedural Mall Map & Store List CanvasTexture
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 768;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#182438';
  ctx.fillRect(0, 0, 512, 768);
  ctx.fillStyle = '#237e7d';
  ctx.fillRect(0, 0, 512, 92);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = '900 36px "Inter", sans-serif';
  ctx.fillText('MALL DIRECTORY', 256, 56);

  // Stylized floor map diagram
  ctx.fillStyle = '#edf2f7';
  ctx.fillRect(36, 118, 440, 310);
  const mapZones: [number, number, number, number, string, string][] = [
    [54, 136, 124, 110, '#e89074', 'TECH'],
    [194, 136, 124, 110, '#78b8b0', 'SNACKS'],
    [334, 136, 124, 110, '#d8b468', 'CAFE'],
    [54, 294, 180, 114, '#7d98c8', 'FASHION'],
    [254, 294, 204, 114, '#c87890', 'FOOD COURT'],
  ];
  ctx.font = '800 18px "Inter", sans-serif';
  for (const [mx, my, mw, mh, col, label] of mapZones) {
    ctx.fillStyle = col;
    ctx.fillRect(mx, my, mw, mh);
    ctx.strokeStyle = '#263244';
    ctx.lineWidth = 4;
    ctx.strokeRect(mx, my, mw, mh);
    ctx.fillStyle = '#1a2230';
    ctx.fillText(label, mx + mw / 2, my + mh / 2 + 6);
  }
  // Red "YOU ARE HERE" pin
  ctx.fillStyle = '#e03030';
  ctx.beginPath();
  ctx.arc(256, 270, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 15px "Inter", sans-serif';
  ctx.fillText('YOU ARE HERE', 256, 250);

  // Store listings below map
  const rows = [
    'L1 · WEST ENTRANCE & ATRIUM',
    'L1 · SNACKS & GIFTS  ·  COFFEE CAFE',
    'L1 · ATM EXPRESS PLAZA',
    'L2 · FOOD COURT & CINEMA',
    'L2 · FASHION BOUTIQUE',
  ];
  ctx.textAlign = 'left';
  ctx.font = '700 20px "Inter", sans-serif';
  rows.forEach((line, idx) => {
    ctx.fillStyle = idx % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.03)';
    ctx.fillRect(36, 456 + idx * 54, 440, 44);
    ctx.fillStyle = '#f2e8d0';
    ctx.fillText(line, 54, 485 + idx * 54);
  });

  const mapTex = new THREE.CanvasTexture(c);
  mapTex.colorSpace = THREE.SRGBColorSpace;
  mapTex.anisotropy = maxAniso;

  const mapScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.72, 1.38),
    new THREE.MeshStandardMaterial({
      map: mapTex,
      emissive: '#ffffff',
      emissiveMap: mapTex,
      emissiveIntensity: 0.42,
      roughness: 0.25,
    }),
  );
  mapScreen.position.set(0, 1.18, 0.124);

  const glassCover = new THREE.Mesh(new THREE.PlaneGeometry(0.74, 1.40), glassMat);
  glassCover.position.set(0, 1.18, 0.132);

  g.add(plinth, cabinet, sideRailL, sideRailR, topCap, mapScreen, glassCover);
  parent.add(g);
  return g;
}

/** Brushed stainless-steel Mall Trash & Recycling Bin */
export function addMallTrashBin(
  parent: THREE.Group,
  x: number,
  z: number,
  ry: number,
  maxAniso: number,
  id: string,
): THREE.Group {
  const g = tagProp(new THREE.Group(), id, 'Mall Stainless Trash Bin', 'prop', 'brushedSteel');
  g.position.set(x, 0, z);
  g.rotation.y = ry;

  const steelMat = rcMat('brushedSteel', { color: '#bfc8d4' }, 1, maxAniso);
  const darkMat = rcMat('powderCoat', { color: '#262d3a' }, 1, maxAniso);
  const accentMat = rcMat('paintMetal', { color: '#287e7d' }, 1, maxAniso);

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.22, 0.05, 18), darkMat);
  base.position.y = 0.025;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.195, 0.72, 18), steelMat);
  body.position.y = 0.41;
  body.castShadow = true;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.09, 18), accentMat);
  band.position.y = 0.68;
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.205, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
    steelMat,
  );
  dome.position.y = 0.77;
  const chuteHole = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.11, 0.06), darkMat);
  chuteHole.position.set(0, 0.83, 0.16);
  g.add(base, body, band, dome, chuteHole);
  parent.add(g);
  return g;
}

/** Yellow A-frame "CAUTION · WET FLOOR" Mall Sign */
export function addWetFloorSign(
  parent: THREE.Group,
  x: number,
  z: number,
  ry: number,
  maxAniso: number,
): THREE.Group {
  const g = tagProp(new THREE.Group(), 'prop:wet_floor_sign', 'Caution Wet Floor Sign', 'prop', 'plastic');
  g.position.set(x, 0, z);
  g.rotation.y = ry;

  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 384;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#d4a636';
  ctx.fillRect(0, 0, 256, 384);
  ctx.strokeStyle = '#24201a';
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, 228, 356);
  ctx.fillStyle = '#24201a';
  ctx.textAlign = 'center';
  ctx.font = '900 34px "Inter", sans-serif';
  ctx.fillText('CAUTION', 128, 86);
  // Warning triangle
  ctx.beginPath();
  ctx.moveTo(128, 120);
  ctx.lineTo(192, 232);
  ctx.lineTo(64, 232);
  ctx.closePath();
  ctx.strokeStyle = '#b4342c';
  ctx.lineWidth = 10;
  ctx.stroke();
  ctx.fillStyle = '#24201a';
  ctx.font = '900 54px "Inter", sans-serif';
  ctx.fillText('!', 128, 214);
  ctx.font = '900 28px "Inter", sans-serif';
  ctx.fillText('WET FLOOR', 128, 306);

  const signTex = new THREE.CanvasTexture(c);
  signTex.colorSpace = THREE.SRGBColorSpace;
  signTex.anisotropy = maxAniso;

  const panelMat = rcMat('plastic', { map: signTex, color: '#ffffff' }, 1, maxAniso);
  const yellowMat = rcMat('plastic', { color: '#d4a636' }, 1, maxAniso);

  const front = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.58, 0.018), panelMat);
  front.position.set(0, 0.28, 0.085);
  front.rotation.x = -0.24;
  front.castShadow = true;

  const back = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.58, 0.018), yellowMat);
  back.position.set(0, 0.28, -0.085);
  back.rotation.x = 0.24;
  back.castShadow = true;

  const hinge = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.032, 0.04), yellowMat);
  hinge.position.set(0, 0.56, 0);

  g.add(front, back, hinge);
  parent.add(g);
  return g;
}

/** Chrome Queue Stanchion Pair with Velvet Rope */
export function addStanchionPair(
  parent: THREE.Group,
  p1: [number, number],
  p2: [number, number],
  ropeColor: string,
  maxAniso: number,
  id: string,
): THREE.Group {
  const g = tagProp(new THREE.Group(), id, 'Mall Queue Stanchions', 'prop', 'chrome');
  const chromeMat = rcMat('chrome', { color: '#dce4ee' }, 1, maxAniso);
  const ropeMat = rcMat('fabric', { color: ropeColor }, 1, maxAniso);

  for (const [px, pz] of [p1, p2]) {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.04, 18), chromeMat);
    base.position.set(px, 0.02, pz);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.86, 12), chromeMat);
    pole.position.set(px, 0.46, pz);
    pole.castShadow = true;
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), chromeMat);
    ball.position.set(px, 0.90, pz);
    g.add(base, pole, ball);
  }

  const midX = (p1[0] + p2[0]) * 0.5;
  const midZ = (p1[1] + p2[1]) * 0.5;
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(p1[0], 0.82, p1[1]),
    new THREE.Vector3(midX, 0.62, midZ),
    new THREE.Vector3(p2[0], 0.82, p2[1]),
  ]);
  const rope = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.016, 8, false), ropeMat);
  rope.castShadow = true;
  g.add(rope);
  parent.add(g);
  return g;
}

/** Classic Red Mall Gumball / Toy Capsule Dispenser */
export function addGumballMachine(
  parent: THREE.Group,
  x: number,
  z: number,
  ry: number,
  maxAniso: number,
): THREE.Group {
  const g = tagProp(new THREE.Group(), 'prop:gumball_machine', 'Mall Capsule Dispenser', 'prop', 'paintMetal');
  g.position.set(x, 0, z);
  g.rotation.y = ry;

  const redMat = rcMat('paintMetal', { color: '#c83430' }, 1, maxAniso);
  const chromeMat = rcMat('chrome', { color: '#dce4ee' }, 1, maxAniso);
  const glassMat = rcMat('glass', { color: '#f4fbff', opacity: 0.34 }, 1, maxAniso);

  const standBase = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.23, 0.05, 18), chromeMat);
  standBase.position.y = 0.025;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.68, 12), chromeMat);
  pole.position.y = 0.38;
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.28, 0.24), redMat);
  body.position.y = 0.84;
  body.castShadow = true;
  const coinPlate = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.025), chromeMat);
  coinPlate.position.set(0, 0.84, 0.125);
  const globe = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 14), glassMat);
  globe.position.y = 1.12;
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.045, 14), redMat);
  cap.position.y = 1.28;
  g.add(standBase, pole, body, coinPlate, globe, cap);

  // Colorful capsules visible inside the glass globe
  const capCols = ['#f4d03f', '#e74c3c', '#3498db', '#2ecc71', '#f39c12', '#9b59b6'];
  for (let i = 0; i < 12; i++) {
    const a = i * 1.15;
    const rr = 0.04 + (i % 3) * 0.034;
    const cy = 1.03 + Math.floor(i / 4) * 0.055;
    const capBall = new THREE.Mesh(
      new THREE.SphereGeometry(0.028, 8, 8),
      rcMat('plastic', { color: capCols[i % capCols.length] }, 1, maxAniso),
    );
    capBall.position.set(Math.cos(a) * rr, cy, Math.sin(a) * rr);
    g.add(capBall);
  }
  parent.add(g);
  return g;
}

/** Freestanding Mall Brochure & Coupon Display Rack */
export function addBrochureRack(
  parent: THREE.Group,
  x: number,
  z: number,
  ry: number,
  maxAniso: number,
): THREE.Group {
  const g = tagProp(new THREE.Group(), 'prop:brochure_rack', 'Mall Brochure Stand', 'prop', 'metal');
  g.position.set(x, 0, z);
  g.rotation.y = ry;

  const metalMat = rcMat('powderCoat', { color: '#2b3444' }, 1, maxAniso);
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.035, 0.36), metalMat);
  base.position.y = 0.0175;
  const spine = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.32, 0.05), metalMat);
  spine.position.set(0, 0.68, -0.08);
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.96, 0.03), metalMat);
  board.position.set(0, 0.92, -0.02);
  board.rotation.x = -0.14;
  board.castShadow = true;
  g.add(base, spine, board);

  const flyerCols = ['#e65c4a', '#3aa09e', '#efc14c', '#5b76c8', '#d97a98', '#5aa864'];
  for (let row = 0; row < 3; row++) {
    const py = 0.64 + row * 0.27;
    const pz = 0.025 - row * 0.036;
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.03, 0.06), metalMat);
    pocket.position.set(0, py - 0.08, pz + 0.02);
    g.add(pocket);
    for (let col = 0; col < 2; col++) {
      const flyer = new THREE.Mesh(
        new THREE.BoxGeometry(0.15, 0.20, 0.014),
        rcMat('paper', { color: flyerCols[(row * 2 + col) % flyerCols.length] }, 1, maxAniso),
      );
      flyer.position.set(-0.095 + col * 0.19, py + 0.01, pz + 0.01);
      flyer.rotation.x = -0.14;
      g.add(flyer);
    }
  }
  parent.add(g);
  return g;
}

/** Striped Storefront Fabric Awning + Architectural Framed Display Window */
export function addStorefrontBay(
  parent: THREE.Group,
  x: number,
  zWall: number,
  w: number,
  maxAniso: number,
  opts: { awningA: string; awningB: string; frameColor: string },
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, zWall);

  const frameMat = rcMat('powderCoat', { color: opts.frameColor }, 1, maxAniso);
  const glassMat = rcMat('glass', { color: '#d8eef8', opacity: 0.22 }, 1, maxAniso);

  // Storefront aluminum window surround
  const sill = new THREE.Mesh(new THREE.BoxGeometry(w, 0.24, 0.16), frameMat);
  sill.position.set(0, 0.12, 0.08);
  const header = new THREE.Mesh(new THREE.BoxGeometry(w, 0.16, 0.18), frameMat);
  header.position.set(0, 2.38, 0.09);
  for (const sx of [-w / 2 + 0.06, w / 2 - 0.06]) {
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.11, 2.38, 0.16), frameMat);
    mullion.position.set(sx, 1.19, 0.08);
    g.add(mullion);
  }
  const glassPane = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.22, 2.12), glassMat);
  glassPane.position.set(0, 1.30, 0.15);
  g.add(sill, header, glassPane);

  // Striped fabric awning jutting out above storefront window
  const stripeCount = 7;
  const sw = w / stripeCount;
  const matA = rcMat('fabric', { color: opts.awningA }, 1, maxAniso);
  const matB = rcMat('fabric', { color: opts.awningB }, 1, maxAniso);
  for (let i = 0; i < stripeCount; i++) {
    const sx = -w / 2 + sw * (i + 0.5);
    const slope = new THREE.Mesh(new THREE.BoxGeometry(sw + 0.002, 0.035, 0.62), i % 2 === 0 ? matA : matB);
    slope.position.set(sx, 2.50, 0.34);
    slope.rotation.x = 0.34;
    slope.castShadow = true;
    const valance = new THREE.Mesh(new THREE.BoxGeometry(sw + 0.002, 0.15, 0.025), i % 2 === 0 ? matA : matB);
    valance.position.set(sx, 2.33, 0.62);
    g.add(slope, valance);
  }

  parent.add(g);
  return g;
}

/** Glass-sided Mall Escalator ascending from East Ground Floor to 2nd-Floor Mezzanine */
export function addMallEscalator(
  parent: THREE.Group,
  x: number,
  z: number,
  maxAniso: number,
): THREE.Group {
  const g = tagProp(new THREE.Group(), 'arch:mall_escalator', 'Mall Glass Escalator', 'architecture', 'brushedSteel');
  g.position.set(x, 0, z);

  const steelMat = rcMat('brushedSteel', { color: '#c4ceda' }, 1, maxAniso);
  const stepMat = rcMat('metal', { color: '#2b323e' }, 1, maxAniso);
  const railMat = rcMat('plastic', { color: '#181a20' }, 1, maxAniso);
  const glassMat = rcMat('glass', { color: '#cce8f4', opacity: 0.26 }, 1, maxAniso);

  const runLen = 3.8;
  const riseH = 3.2;
  const slopeAngle = Math.atan2(riseH, runLen);
  const diagLen = Math.hypot(runLen, riseH);

  // Diagonal truss deck
  const truss = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.28, diagLen), steelMat);
  truss.position.set(0, riseH * 0.5 - 0.10, -runLen * 0.5);
  truss.rotation.x = slopeAngle;
  g.add(truss);

  // 14 crisp horizontal ribbed escalator steps
  for (let i = 0; i < 14; i++) {
    const t = (i + 0.5) / 14;
    const step = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.10, 0.32), stepMat);
    step.position.set(0, t * riseH, -t * runLen);
    g.add(step);
  }

  // Left & Right tempered glass balustrades + black rubber moving handrails
  for (const sx of [-0.54, 0.54]) {
    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.92, diagLen), glassMat);
    glass.position.set(sx, riseH * 0.5 + 0.44, -runLen * 0.5);
    glass.rotation.x = slopeAngle;
    const handrail = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.06, diagLen + 0.16), railMat);
    handrail.position.set(sx, riseH * 0.5 + 0.91, -runLen * 0.5);
    handrail.rotation.x = slopeAngle;
    g.add(glass, handrail);
  }

  parent.add(g);
  return g;
}

/**
 * 2-Story Shopping Mall Mezzanine Balcony, Structural Columns, Glass Railings,
 * Hanging Promotional Banners, Skylight Roof Beams, and Warm Architectural Globe Pendants.
 */
export function addMallUpperArchitecture(
  parent: THREE.Group,
  w: number,
  zBack: number,
  h: number,
  maxAniso: number,
): void {
  const mezzY = 3.22;
  const plasterMat = rcMat('wall', { color: '#d8c09c' }, 2, maxAniso);
  const trimWood = rcMat('wood', { color: '#a86e44' }, 2, maxAniso);
  const steelMat = rcMat('brushedSteel', { color: '#c8d2dc' }, 1, maxAniso);
  const glassMat = rcMat('glass', { color: '#dcecf4', opacity: 0.24 }, 1, maxAniso);
  const plinthMat = rcMat('terrazzo', { color: '#ccb28c' }, 1, maxAniso);

  // 2nd-floor overhanging mezzanine slab + warm chestnut fascia trim along the concourse
  const slab = new THREE.Mesh(new THREE.BoxGeometry(w - 0.1, 0.24, 1.55), plasterMat);
  slab.position.set(0, mezzY, zBack + 0.78);
  slab.receiveShadow = true;
  const fascia = new THREE.Mesh(new THREE.BoxGeometry(w - 0.06, 0.26, 0.08), trimWood);
  fascia.position.set(0, mezzY, zBack + 1.56);
  parent.add(slab, fascia);

  // Glass safety balustrade & brushed stainless-steel handrail along the entire 2nd-floor balcony
  const glassRail = new THREE.Mesh(new THREE.BoxGeometry(w - 0.2, 0.92, 0.03), glassMat);
  glassRail.position.set(0, mezzY + 0.58, zBack + 1.52);
  const topRail = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, w - 0.16, 12), steelMat);
  topRail.rotation.z = Math.PI / 2;
  topRail.position.set(0, mezzY + 1.06, zBack + 1.52);
  parent.add(glassRail, topRail);

  // Structural mall columns with polished stone plinths & brushed steel bumper guards
  const colXs = [-8.1, -4.45, -1.28, 1.28, 4.45, 8.1];
  for (const cx of colXs) {
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.52, 0.46), plinthMat);
    plinth.position.set(cx, 0.26, zBack + 1.38);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.06, 0.48), steelMat);
    guard.position.set(cx, 0.53, zBack + 1.38);
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.38, h - 0.54, 0.38), plasterMat);
    shaft.position.set(cx, 0.54 + (h - 0.54) / 2, zBack + 1.38);
    shaft.receiveShadow = true;
    const railPost = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.0, 0.06), steelMat);
    railPost.position.set(cx, mezzY + 0.58, zBack + 1.52);
    parent.add(plinth, guard, shaft, railPost);
  }

  // Skylight Atrium Roof Trusses & Soft Neutral-Warm Frosted Skylight Panels overhead
  const skylightGlow = new THREE.MeshStandardMaterial({
    color: '#f5f1e8',
    emissive: '#ede6d8',
    emissiveIntensity: 0.78,
    roughness: 0.24,
  });
  for (let i = -2; i <= 2; i++) {
    const bx = i * 3.4;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 9.6), trimWood);
    beam.position.set(bx, h - 0.14, 0.4);
    parent.add(beam);
  }
  for (const sx of [-4.6, 0, 4.6]) {
    const skyPanel = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.05, 5.2), skylightGlow);
    skyPanel.position.set(sx, h - 0.03, 0.2);
    parent.add(skyPanel);
  }

  // Hanging Architectural Warm-White Globe Pendant Lights
  const globeMat = new THREE.MeshStandardMaterial({
    color: '#f8f3e8',
    emissive: '#f2e6ce',
    emissiveIntensity: 1.15,
    roughness: 0.22,
  });
  for (const [gx, gz] of [
    [-5.6, -1.0],
    [-2.4, -0.6],
    [0.0, 0.8],
    [2.4, -0.6],
    [5.6, -1.0],
  ] as const) {
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1.15, 6), steelMat);
    cord.position.set(gx, h - 0.62, gz);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 12), globeMat);
    globe.position.set(gx, h - 1.24, gz);
    parent.add(cord, globe);
  }

  // Colorful Hanging Promotional Mall Banners suspended cleanly from ceiling beams
  const bannerSpecs: { x: number; z: number; bg: string; accent: string; t1: string; t2: string }[] = [
    { x: -6.1, z: -1.65, bg: '#2b6862', accent: '#dec068', t1: 'GRAND', t2: 'OPENING' },
    { x: -2.85, z: -1.85, bg: '#b63c36', accent: '#efe8d8', t1: 'SPRING', t2: 'SALE 40%' },
    { x: 2.85, z: -1.85, bg: '#324d74', accent: '#dec068', t1: 'FOOD', t2: 'COURT →' },
    { x: 6.1, z: -1.65, bg: '#a46c36', accent: '#f2eadc', t1: 'NEW', t2: 'ARRIVALS' },
  ];
  for (const b of bannerSpecs) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 512;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = b.bg;
    ctx.fillRect(0, 0, 256, 512);
    ctx.strokeStyle = b.accent;
    ctx.lineWidth = 14;
    ctx.strokeRect(16, 16, 224, 480);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = '900 48px "Inter", sans-serif';
    ctx.fillText(b.t1, 128, 210);
    ctx.fillStyle = b.accent;
    ctx.font = '900 40px "Inter", sans-serif';
    ctx.fillText(b.t2, 128, 286);
    const bTex = new THREE.CanvasTexture(c);
    bTex.colorSpace = THREE.SRGBColorSpace;
    bTex.anisotropy = maxAniso;

    const bannerMat = rcMat('fabric', { map: bTex, color: '#ffffff', side: THREE.DoubleSide }, 1, maxAniso);
    const banner = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 1.48), bannerMat);
    banner.position.set(b.x, 4.18, b.z);
    const rodTop = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.84, 8), steelMat);
    rodTop.rotation.z = Math.PI / 2;
    rodTop.position.set(b.x, 4.94, b.z);
    const rodBot = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.84, 8), steelMat);
    rodBot.rotation.z = Math.PI / 2;
    rodBot.position.set(b.x, 3.42, b.z);
    parent.add(banner, rodTop, rodBot);
  }
}

/** West Mall Glass Atrium Entrance Doors with Aluminum Mullions & Push Bars */
export function addWestGlassEntrance(
  parent: THREE.Group,
  xWall: number,
  zCenter: number,
  maxAniso: number,
): void {
  const g = tagProp(new THREE.Group(), 'arch:mall_west_entrance', 'Mall Glass Entrance Doors', 'architecture', 'glass');
  g.position.set(xWall + 0.08, 0, zCenter);
  g.rotation.y = Math.PI / 2;

  const frameMat = rcMat('brushedSteel', { color: '#c4ceda' }, 1, maxAniso);
  const glassMat = rcMat('glass', { color: '#cfeafc', opacity: 0.32 }, 1, maxAniso);
  const skyBack = new THREE.MeshBasicMaterial({ color: '#cbe6fa' });

  // Bright daylight outdoor backing plane behind glass entrance doors
  const daylight = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.9), skyBack);
  daylight.position.set(0, 1.45, -0.02);
  g.add(daylight);

  // Double sliding entrance glass panels + brushed aluminum mullions + horizontal push bars
  const frameTop = new THREE.Mesh(new THREE.BoxGeometry(3.55, 0.16, 0.14), frameMat);
  frameTop.position.set(0, 2.94, 0.04);
  g.add(frameTop);
  for (const mx of [-1.72, -0.84, 0, 0.84, 1.72]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.09, 2.94, 0.12), frameMat);
    post.position.set(mx, 1.47, 0.04);
    g.add(post);
  }
  const glassPane = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.86), glassMat);
  glassPane.position.set(0, 1.43, 0.08);
  g.add(glassPane);

  for (const bx of [-0.42, 0.42]) {
    const pushBar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.68, 10), frameMat);
    pushBar.rotation.z = Math.PI / 2;
    pushBar.position.set(bx, 1.02, 0.13);
    g.add(pushBar);
  }

  parent.add(g);
}

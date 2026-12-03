// 1810 French Military Field Camp Set: normal-mapped packed earth + forest floor, rippling camp brook + footbridge,
// canvas A-frame & bell tents with guy-ropes & interiors, stenciled ration crates, butcher mess table, stone campfire + cauldron,
// chopping stump + firewood, supply wagon, musket rack, hanging lanterns, waving French tricolor flagpole, and living smoke/embers.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Build, BOX, CYL, SPH, TAPER, CONE, INK, cv, tex, dark, type V3} from '../suburb/ink';
import {campMat} from './campMaps';
import {HERO_CRATE, MESS_TABLE, CAMPFIRE, STUMP, TENT_MARCEL, TENT_SUPPLY, WAGON, FLAGPOLE, BARREL, STOOL, MUSKETS} from './campData';
import {HeroBeefCan, FryingPan, InstructionsAndTools} from './campProps';

function crateStencilTex(label = 'BOEUF', sub = '1810') {
  const c = cv(256, 256),
    g = c.getContext('2d')!;
  g.fillStyle = '#c49862';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4; i++) {
    g.fillStyle = i % 2 ? 'rgba(104,70,36,0.14)' : 'rgba(255,232,190,0.08)';
    g.fillRect(0, i * 64, 256, 62);
    g.fillStyle = 'rgba(36,23,38,0.45)';
    g.fillRect(0, i * 64 + 61, 256, 3);
  }
  g.strokeStyle = 'rgba(36,23,38,0.72)';
  g.lineWidth = 6;
  g.strokeRect(12, 12, 232, 232);
  g.fillStyle = '#241726';
  g.font = '900 44px "Archivo Black", Impact, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(label, 128, 108);
  g.font = '900 28px "Archivo Black", Impact, sans-serif';
  g.fillText(sub, 128, 158);
  return tex(c);
}

function tentStripeTex() {
  const c = cv(256, 256),
    g = c.getContext('2d')!;
  g.fillStyle = '#eee3c6';
  g.fillRect(0, 0, 256, 256);
  g.fillStyle = '#4e634c';
  for (let x = 0; x < 256; x += 64) g.fillRect(x, 0, 32, 256);
  g.fillStyle = 'rgba(60,44,30,0.15)';
  g.fillRect(0, 224, 256, 32);
  return tex(c, true);
}

/** Unit triangular tent prism along z */
const TENT_PRISM = (() => {
  const s = new THREE.Shape();
  s.moveTo(-0.5, 0);
  s.lineTo(0.5, 0);
  s.lineTo(0, 1);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, {depth: 1, bevelEnabled: false});
  g.translate(0, 0, -0.5);
  return g;
})();

function addCrate(b: Build, p: V3, s: V3, ry = 0, heroStencil = false) {
  const prev = b.base.clone();
  b.base = prev.clone().multiply(new THREE.Matrix4().makeTranslation(...p)).multiply(new THREE.Matrix4().makeRotationY(ry));
  const [w, h, d] = s;
  b.box(heroStencil ? 'stencil' : 'wood', heroStencil ? '#ffffff' : '#b88b54', [0, h / 2, 0], [w, h, d], undefined, {uv: heroStencil ? 'keep' : 'world', uvs: [0.8, 0.8]});
  // Corner framing battens + iron bands
  for (const sx of [-1, 1]) {
    b.box('wood', '#926a3c', [sx * (w / 2 - 0.025), h / 2, d / 2 + 0.008], [0.055, h, 0.018]);
    b.box('wood', '#926a3c', [sx * (w / 2 - 0.025), h / 2, -d / 2 - 0.008], [0.055, h, 0.018]);
  }
  for (const sy of [0.03, h - 0.03]) {
    b.box('wood', '#926a3c', [0, sy, d / 2 + 0.008], [w, 0.05, 0.018]);
    b.box('iron', '#363942', [0, sy, 0], [w + 0.02, 0.02, d + 0.025], undefined, {ink: false});
  }
  b.base = prev;
}

function addBarrel(b: Build, p: V3, scale = 1) {
  const prev = b.base.clone();
  b.base = prev.clone().multiply(new THREE.Matrix4().makeTranslation(...p)).multiply(new THREE.Matrix4().makeScale(scale, scale, scale));
  b.add('wood', CYL, '#8e5e36', [0, 0.36, 0], [0.27, 0.72, 0.27]);
  b.add('wood', CYL, '#9c6a3e', [0, 0.36, 0], [0.295, 0.42, 0.295], undefined, {ink: false});
  for (const y of [0.1, 0.28, 0.48, 0.64]) b.add('iron', CYL, '#2c2e36', [0, y, 0], [0.298, 0.032, 0.298], undefined, {ink: false});
  b.base = prev;
}

function addWheel(b: Build, p: V3, rad: number) {
  const prev = b.base.clone();
  b.base = prev.clone().multiply(new THREE.Matrix4().makeTranslation(...p));
  b.add('iron', new THREE.TorusGeometry(rad, 0.032, 10, 24), '#2c2e36', [0, 0, 0], [1, 1, 1], [0, Math.PI / 2, 0], {uv: 'keep'});
  b.add('wood', new THREE.TorusGeometry(rad - 0.03, 0.034, 8, 24), '#8a5c34', [0, 0, 0], [1, 1, 1], [0, Math.PI / 2, 0], {uv: 'keep', ink: false});
  b.add('wood', CYL, '#7a502c', [0, 0, 0], [0.075, 0.14, 0.075], [0, 0, Math.PI / 2]);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI;
    b.box('wood', '#8e6038', [0, 0, 0], [0.025, rad * 1.9, 0.03], [a, 0, 0], {ink: false});
  }
  b.base = prev;
}

function buildStaticCamp() {
  const b = new Build();

  // 1. Ground planes: packed-earth camp clearing (y=0) + outer mossy meadow/forest floor (y=-0.02) + distant terrain skirt
  const disc = (k: string, col: string, r: number, y: number, rep: number) => {
    const g = new THREE.CircleGeometry(r, 64);
    g.rotateX(-Math.PI / 2);
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * rep, uv.getY(i) * rep);
    b.add(k, g, col, [0, y, 0], [1, 1, 1], undefined, {uv: 'keep', ink: false});
  };
  disc('ground', '#ffffff', 9.5, 0.0, 5.5);
  disc('meadow', '#ffffff', 52, -0.025, 22);
  disc('meadow', '#6e8c48', 155, -0.08, 40);

  // Camp Brook / Creek along eastern edge (x = 6.4..7.8) + small wooden plank footbridge + stepping stones
  b.box('water', '#6ea4c8', [6.9, -0.005, 0], [1.45, 0.02, 24], [0, -0.14, 0], {uvs: [2, 2], ink: false});
  for (let i = -8; i <= 8; i++) {
    const sx = 6.9 + Math.sin(i * 0.7) * 0.15 + (i % 2 ? 0.75 : -0.75);
    b.add('stone', SPH, '#7a7570', [sx + i * 0.14 * 0.5, 0.04, i * 1.2], [0.32, 0.12, 0.28], [0, i, 0]);
  }
  // Wooden footbridge over brook at z = 2.6
  b.box('wood', '#7a5230', [6.55, 0.14, 2.6], [1.95, 0.05, 0.95], [0, -0.14, 0]);
  for (const dz of [-0.4, 0.4]) b.box('wood', '#603e22', [6.55, 0.36, 2.6 + dz], [1.9, 0.05, 0.05], [0, -0.14, 0]);
  for (const dx of [-0.8, 0.8]) for (const dz of [-0.4, 0.4]) b.box('wood', '#5a3a20', [6.55 + dx, 0.22, 2.6 + dz], [0.06, 0.44, 0.06]);

  // 2. Hero Ration Crate Stack at center clearing
  addCrate(b, HERO_CRATE, [0.7, 0.56, 0.64], 0.12, true);
  // Slightly pried loose top lid plank + fine splayed straw wisps
  b.box('wood', '#c89b60', [HERO_CRATE[0] + 0.04, 0.575, HERO_CRATE[2] + 0.16], [0.74, 0.025, 0.15], [0.05, 0.12, -0.06]);
  for (let i = 0; i < 6; i++) {
    b.box('straw', '#dfc266', [HERO_CRATE[0] - 0.22 + i * 0.028, 0.568, HERO_CRATE[2] + 0.22], [0.012, 0.01, 0.15], [0.06 * (i % 2 ? 1 : -1), 0.25 + i * 0.22, 0], {ink: false});
  }
  addCrate(b, [-0.66, 0, -0.08], [0.54, 0.44, 0.48], -0.28, false);
  addCrate(b, [0.6, 0, -0.22], [0.46, 0.38, 0.44], 0.42, false);

  // 3. Wooden Mess / Butcher Table + Camp Stool
  {
    const [tx, , tz] = MESS_TABLE;
    b.base = new THREE.Matrix4().makeTranslation(tx, 0, tz).multiply(new THREE.Matrix4().makeRotationY(0.22));
    b.box('wood', '#8f6038', [0, 0.72, 0], [1.28, 0.07, 0.78], undefined, {uvs: [1, 1]});
    for (const sx of [-0.5, 0.5]) for (const sz of [-0.28, 0.28]) b.box('wood', '#684426', [sx, 0.35, sz], [0.08, 0.7, 0.08]);
    b.box('wood', '#684426', [0, 0.2, 0], [1.04, 0.06, 0.07]);
    // Props on the table: wooden trencher, bread loaf, stoneware jug, tin mug, spare brass lantern
    b.add('wood', CYL, '#b6864c', [-0.36, 0.765, 0.12], [0.16, 0.025, 0.12]);
    b.add('bread', SPH, '#c6833c', [-0.36, 0.81, 0.12], [0.11, 0.06, 0.075]);
    b.add('stone', CYL, '#c8b89a', [-0.46, 0.87, -0.18], [0.07, 0.22, 0.07]);
    b.add('stone', CYL, '#7a482c', [-0.46, 0.99, -0.18], [0.03, 0.04, 0.03]);
    b.add('iron', CYL, '#a8b0b8', [-0.14, 0.81, 0.18], [0.045, 0.1, 0.045]);
    b.base = new THREE.Matrix4();
  }
  {
    const [sx, , sz] = STOOL;
    b.add('wood', CYL, '#8b5e34', [sx, 0.38, sz], [0.18, 0.05, 0.18]);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      b.box('wood', '#644022', [sx + Math.cos(a) * 0.1, 0.19, sz + Math.sin(a) * 0.1], [0.05, 0.38, 0.05], [0, -a, 0.14]);
    }
  }

  // 4. Campfire Stone Ring, Logs, Proper Converging Tripod & Hollow Stew Cauldron
  {
    const [fx, , fz] = CAMPFIRE;
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * Math.PI * 2;
      b.add('stone', SPH, i % 2 ? '#787274' : '#8a827c', [fx + Math.cos(a) * 0.48, 0.09, fz + Math.sin(a) * 0.48], [0.15, 0.12, 0.14], [0, a, 0]);
    }
    // Ash bed + crossed charred firewood logs
    b.add('stone', CYL, '#2c282b', [fx, 0.025, fz], [0.42, 0.05, 0.42], undefined, {ink: false});
    for (let i = 0; i < 4; i++) {
      const a = i * 0.8 + 0.3;
      b.add('wood', CYL, '#3b281c', [fx, 0.09, fz], [0.06, 0.54, 0.06], [Math.PI / 2 - 0.16, a, 0]);
    }
    // Iron tripod: 3 legs planted on the ground outside the stone ring (r=0.62) converging & crossing at top apex (y=1.38)
    const apex = new THREE.Vector3(fx, 1.38, fz);
    const upV = new THREE.Vector3(0, 1, 0);
    const legGeo = new THREE.CylinderGeometry(0.018, 0.024, 1, 10);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.45;
      const foot = new THREE.Vector3(fx + Math.cos(a) * 0.62, 0.0, fz + Math.sin(a) * 0.62);
      const dir = apex.clone().sub(foot);
      const len = dir.length() + 0.12;
      const mid = foot.clone().addScaledVector(dir.clone().normalize(), len * 0.5);
      const q = new THREE.Quaternion().setFromUnitVectors(upV, dir.clone().normalize());
      const e = new THREE.Euler().setFromQuaternion(q);
      b.add('iron', legGeo, '#2a2a32', [mid.x, mid.y, mid.z], [1, len, 1], [e.x, e.y, e.z], {uv: 'keep'});
    }
    // Apex iron ring + hanging chain
    b.add('iron', new THREE.TorusGeometry(0.05, 0.012, 8, 16), '#2a2a32', [fx, 1.34, fz], [1, 1, 1], [Math.PI / 2, 0, 0], {uv: 'keep', ink: false});
    b.add('iron', CYL, '#26262e', [fx, 1.04, fz], [0.012, 0.6, 0.012], undefined, {ink: false});

    // Hollow LatheGeometry cast-iron cauldron (open top rim, thick curved outer belly, concave dark interior wall)
    const potPts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.14, 0.012),
      new THREE.Vector2(0.26, 0.11),
      new THREE.Vector2(0.28, 0.24),
      new THREE.Vector2(0.23, 0.36),
      new THREE.Vector2(0.265, 0.4),
      new THREE.Vector2(0.245, 0.415),
      new THREE.Vector2(0.205, 0.365),
      new THREE.Vector2(0.245, 0.23),
      new THREE.Vector2(0.22, 0.11),
      new THREE.Vector2(0.11, 0.032),
      new THREE.Vector2(0.0, 0.025),
    ];
    const potGeo = new THREE.LatheGeometry(potPts, 28);
    b.add('castIron', potGeo, '#24232a', [fx, 0.35, fz], [1, 1, 1], undefined, {uv: 'keep'});
    // Bail arch handle connecting cauldron to chain
    b.add('iron', new THREE.TorusGeometry(0.245, 0.012, 8, 20, Math.PI), '#2a2a32', [fx, 0.72, fz], [1, 0.85, 1], [0, 0.4, 0], {uv: 'keep', ink: false});
    // Recessed simmering stew inside the hollow cauldron + veggie/meat chunks
    b.add('stew', CYL, '#c86628', [fx, 0.67, fz], [0.215, 0.018, 0.215], undefined, {ink: false});
    for (const [dx, dz, col, r] of [
      [-0.07, 0.04, '#e07a24', 0.024],
      [0.06, -0.05, '#7a3c22', 0.028],
      [0.02, 0.08, '#e6c878', 0.022],
      [-0.04, -0.07, '#588234', 0.018],
    ] as [number, number, string, number][]) {
      b.add('col', SPH, col, [fx + dx, 0.682, fz + dz], [r, r * 0.7, r], undefined, {ink: false});
    }
  }

  // 5. Chopping Stump, Split Firewood Stack & Wooden Bucket
  {
    const [sx, , sz] = STUMP;
    b.add('bark', CYL, '#7a5232', [sx, 0.26, sz], [0.24, 0.52, 0.24]);
    b.add('wood', CYL, '#d4aa72', [sx, 0.525, sz], [0.22, 0.02, 0.22], undefined, {ink: false});
    // Embedded camp hatchet on the stump
    b.box('iron', '#6c747e', [sx + 0.02, 0.58, sz], [0.02, 0.11, 0.12], [0.25, 0.4, 0]);
    b.box('wood', '#6c482c', [sx + 0.12, 0.68, sz + 0.08], [0.032, 0.34, 0.032], [0.25, 0.4, -1.1]);
    // Stacked split firewood logs behind stump
    for (let row = 0; row < 3; row++)
      for (let col = 0; col < 4 - row; col++) {
        b.add('bark', CYL, '#6c482c', [sx + 0.45 + col * 0.13 + row * 0.065, 0.07 + row * 0.11, sz - 0.32], [0.06, 0.44, 0.06], [Math.PI / 2, 0.2, 0]);
      }
    // Wooden water bucket
    b.add('wood', TAPER, '#8a5c34', [sx - 0.38, 0.14, sz + 0.28], [0.16, 0.28, 0.16]);
    b.add('iron', CYL, '#2c2e36', [sx - 0.38, 0.22, sz + 0.28], [0.15, 0.025, 0.15], undefined, {ink: false});
  }

  // 6. Private Marcel's Canvas A-Frame Tent (open triangular doorway + cot + rolled flaps + backpack)
  {
    const [tx, , tz] = TENT_MARCEL;
    b.base = new THREE.Matrix4().makeTranslation(tx, 0, tz).multiply(new THREE.Matrix4().makeRotationY(0.42));
    b.add('canvas', TENT_PRISM, '#eee0be', [0, 0, 0], [2.1, 1.75, 2.5], undefined, {uvs: [1, 1]});
    // Interior triangular dark recess + rolled canvas doorway flaps + bedroll cot + knapsack
    b.add('col', TENT_PRISM, '#241e26', [0, 0.02, 1.23], [1.25, 1.25, 0.06], undefined, {ink: false});
    for (const sx of [-1, 1]) {
      b.add('canvas', CYL, '#dfd0aa', [sx * 0.46, 0.62, 1.26], [0.075, 1.28, 0.075], [0, 0, sx * 0.45]);
    }
    b.box('wood', '#704a2a', [-0.15, 0.14, 0.72], [0.54, 0.12, 1.15]);
    b.box('col', '#4e634c', [-0.15, 0.24, 0.78], [0.48, 0.1, 1.0]);
    b.box('leather', '#5a3a24', [0.24, 0.18, 1.05], [0.3, 0.34, 0.22], [0.12, -0.28, 0]);
    // Ridge pole + rear vertical pole + guy ropes & wooden stakes
    b.add('wood', CYL, '#684426', [0, 1.76, 0], [0.035, 2.75, 0.035], [Math.PI / 2, 0, 0]);
    b.add('wood', CYL, '#684426', [0, 0.9, -1.25], [0.035, 1.82, 0.035]);
    for (const sx of [-1, 1])
      for (const sz of [-0.9, 0.0, 0.9]) {
        b.box('rope', '#c6b084', [sx * 1.24, 0.2, sz], [0.014, 0.56, 0.014], [0, 0, sx * 0.72], {ink: false});
        b.box('wood', '#5a3a20', [sx * 1.46, 0.08, sz], [0.04, 0.2, 0.04], [0, 0, -sx * 0.3]);
      }
    b.base = new THREE.Matrix4();
  }

  // 7. Supply / Chef's Bell Tent (striped canvas + brass finial + crates + barrels)
  {
    const [tx, , tz] = TENT_SUPPLY;
    b.base = new THREE.Matrix4().makeTranslation(tx, 0, tz).multiply(new THREE.Matrix4().makeRotationY(-0.38));
    b.add('stripedCanvas', CONE, '#ffffff', [0, 1.55, 0], [1.75, 1.7, 1.75], undefined, {uv: 'keep'});
    b.add('canvas', CYL, '#e4d4b0', [0, 0.38, 0], [1.65, 0.76, 1.65], undefined, {uvs: [1, 1]});
    b.add('wood', CYL, '#684426', [0, 1.25, 0], [0.05, 2.55, 0.05]);
    b.add('brass', SPH, '#e0b24a', [0, 2.54, 0], [0.06, 0.08, 0.06]);
    b.box('col', '#262028', [0, 0.55, 1.56], [0.75, 1.1, 0.1], undefined, {ink: false});
    b.base = new THREE.Matrix4();
    addBarrel(b, [tx - 1.35, 0, tz + 1.15], 0.95);
    addCrate(b, [tx + 1.2, 0, tz + 1.25], [0.6, 0.48, 0.55], 0.25, false);
  }

  // 8. 1810 Wooden Supply Wagon (spoked wheels + cargo crates + canvas tarp)
  {
    const [wx, , wz] = WAGON;
    b.base = new THREE.Matrix4().makeTranslation(wx, 0, wz).multiply(new THREE.Matrix4().makeRotationY(-0.52));
    b.box('wood', '#7c5230', [0, 0.56, 0], [1.18, 0.1, 1.95], undefined, {uvs: [1, 1]});
    for (const sx of [-0.56, 0.56]) b.box('wood', '#8a5c36', [sx, 0.84, 0], [0.06, 0.48, 1.9]);
    b.box('wood', '#8a5c36', [0, 0.84, -0.94], [1.16, 0.48, 0.06]);
    // Wheel axles & spoked wheels
    for (const sz of [-0.62, 0.62]) {
      b.add('iron', CYL, '#2c2e36', [0, 0.46, sz], [0.035, 1.44, 0.035], [0, 0, Math.PI / 2]);
      for (const sx of [-0.68, 0.68]) addWheel(b, [sx, 0.46, sz], 0.45);
    }
    // Wagon shafts resting on the ground
    for (const sx of [-0.36, 0.36]) b.box('wood', '#6c482c', [sx, 0.3, 1.48], [0.05, 0.05, 1.18], [0.38, 0, 0]);
    // Cargo crates & folded canvas tarp inside wagon
    addCrate(b, [-0.18, 0.61, -0.35], [0.55, 0.45, 0.55], 0.1, false);
    addCrate(b, [0.22, 0.61, 0.3], [0.48, 0.42, 0.5], -0.2, false);
    b.add('canvas', SPH, '#dfd0aa', [0.05, 0.92, -0.15], [0.52, 0.32, 0.62]);
    b.base = new THREE.Matrix4();
  }

  // 9. Rain Barrel (open rim with sky-reflecting water) + Coiled Hemp Rope + Musket Tripod Stack + Camp Flagpole Mast
  addBarrel(b, BARREL, 1.0);
  b.add('wood', new THREE.TorusGeometry(0.245, 0.032, 8, 24), '#8a5a32', [BARREL[0], 0.725, BARREL[2]], [1, 1, 1], [Math.PI / 2, 0, 0], {uv: 'keep'});
  b.add('water', CYL, '#6aa2cb', [BARREL[0], 0.728, BARREL[2]], [0.23, 0.015, 0.23], undefined, {ink: false});
  b.add('rope', new THREE.TorusGeometry(0.16, 0.03, 8, 20), '#c8b282', [BARREL[0] + 0.42, 0.03, BARREL[2] + 0.25], [1, 1, 1], [Math.PI / 2, 0, 0], {uv: 'keep'});

  {
    const [mx, , mz] = MUSKETS;
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.2;
      b.box('wood', '#684024', [mx + Math.cos(a) * 0.18, 0.55, mz + Math.sin(a) * 0.18], [0.045, 1.15, 0.06], [Math.sin(a) * 0.28, a, -Math.cos(a) * 0.28]);
      b.add('iron', CYL, '#848c96', [mx + Math.cos(a) * 0.09, 0.85, mz + Math.sin(a) * 0.09], [0.015, 0.9, 0.015], [Math.sin(a) * 0.28, a, -Math.cos(a) * 0.28]);
    }
  }

  // Flagpole mast
  {
    const [fx, , fz] = FLAGPOLE;
    b.add('wood', TAPER, '#6e492c', [fx, 2.0, fz], [0.07, 4.0, 0.07]);
    b.add('brass', SPH, '#e0b24a', [fx, 4.04, fz], [0.06, 0.06, 0.06]);
    b.add('stone', CYL, '#7a7570', [fx, 0.08, fz], [0.26, 0.16, 0.26]);
  }

  // 10. Two Hanging Lantern Posts + Perimeter Timber Hitching Fence
  for (const [lx, lz, dir] of [
    [0.85, -2.9, -1],
    [-4.1, 0.9, 1],
  ] as [number, number, number][]) {
    b.box('wood', '#5c3d24', [lx, 1.1, lz], [0.09, 2.2, 0.09]);
    b.box('wood', '#5c3d24', [lx + dir * 0.24, 2.08, lz], [0.56, 0.07, 0.07]);
    b.box('iron', '#2c2e36', [lx + dir * 0.46, 1.9, lz], [0.02, 0.3, 0.02], undefined, {ink: false});
    b.box('iron', '#2c2e36', [lx + dir * 0.46, 1.76, lz], [0.16, 0.03, 0.16]);
    b.box('iron', '#2c2e36', [lx + dir * 0.46, 1.56, lz], [0.14, 0.03, 0.14]);
    b.add('lamp', CYL, '#ffffff', [lx + dir * 0.46, 1.66, lz], [0.055, 0.16, 0.055], undefined, {ink: false});
  }

  // Perimeter wooden rail fence framing the camp before the pine forest
  for (let fx = -6.0; fx <= 6.0; fx += 2.0) {
    b.box('wood', '#6a482c', [fx, 0.45, -5.6], [0.1, 0.9, 0.1]);
    if (fx < 6.0) {
      b.box('wood', '#7a5434', [fx + 1.0, 0.72, -5.6], [2.02, 0.07, 0.06]);
      b.box('wood', '#7a5434', [fx + 1.0, 0.38, -5.6], [2.02, 0.07, 0.06]);
    }
  }

  const mats: Record<string, THREE.Material> = {
    ground: campMat('concrete', {vertexColors: true, roughness: 0.92}, {k: 'campGround', normal: 1.45, ao: 0.9, diffuse: true}),
    meadow: campMat('grass', {vertexColors: true, roughness: 0.94}, {k: 'forestFloor', normal: 1.25, ao: 0.85, diffuse: true}),
    water: campMat('glass', {vertexColors: true, roughness: 0.06, metalness: 0.15, envMapIntensity: 1.15}, {k: 'water', normal: 0.9}),
    wood: campMat('wood', {vertexColors: true, roughness: 0.78}, {k: 'crateWood', normal: 1.35, ao: 0.9}),
    stencil: campMat('wood', {map: crateStencilTex('BOEUF', '1810'), roughness: 0.78}, {k: 'crateWood', normal: 1.25, ao: 0.85}),
    bark: campMat('wood', {vertexColors: true, roughness: 0.9}, {k: 'bark', normal: 1.45, ao: 0.9}),
    canvas: campMat('wall', {vertexColors: true, roughness: 0.9}, {k: 'tentCanvas', normal: 1.25, ao: 0.85}),
    stripedCanvas: campMat('wall', {map: tentStripeTex(), roughness: 0.9}, {k: 'tentCanvas', normal: 1.2, ao: 0.85}),
    iron: campMat('metal', {vertexColors: true, roughness: 0.34, metalness: 0.88}, {k: 'forgedIron', normal: 1.2, ao: 0.85}),
    castIron: campMat('metal', {vertexColors: true, roughness: 0.52, metalness: 0.82}, {k: 'castIron', normal: 1.5, ao: 0.9}),
    stone: campMat('concrete', {vertexColors: true, roughness: 0.9}, {k: 'stone', normal: 1.5, ao: 0.9}),
    brass: campMat('brass', {vertexColors: true}),
    leather: campMat('rubber', {vertexColors: true, roughness: 0.65}, {k: 'leather', normal: 1.1}),
    rope: campMat('wall', {vertexColors: true, roughness: 0.92}, {k: 'tentCanvas', normal: 1.3}),
    straw: campMat('grass', {vertexColors: true, roughness: 0.95}),
    bread: campMat('paint', {vertexColors: true, roughness: 0.82}, {k: 'stone', normal: 0.7}),
    col: campMat('paint', {vertexColors: true}),
    stew: campMat('plastic', {vertexColors: true, roughness: 0.25}),
    lamp: new THREE.MeshBasicMaterial({color: new THREE.Color(2.2, 1.65, 0.9)}),
  };
  return b.meshes(mats, ['ground', 'meadow', 'water', 'lamp', 'stew']);
}

// ---------------- Animated Living Camp Elements (Flag, Flames, Steam, Embers) ----------------
function flagTex() {
  const c = cv(256, 160),
    g = c.getContext('2d')!;
  g.fillStyle = '#254278';
  g.fillRect(0, 0, 86, 160);
  g.fillStyle = '#d6d0c4';
  g.fillRect(86, 0, 84, 160);
  g.fillStyle = '#c4382a';
  g.fillRect(170, 0, 86, 160);
  g.strokeStyle = INK;
  g.lineWidth = 6;
  g.strokeRect(3, 3, 250, 154);
  return tex(c);
}

const FLAG_ASSETS = (() => {
  if (typeof document === 'undefined') return null as any;
  const geo = new THREE.PlaneGeometry(1.15, 0.72, 18, 8);
  geo.translate(0.575, 0, 0);
  const mat = campMat('wall', {map: flagTex(), side: THREE.DoubleSide, roughness: 0.85}, {k: 'tentCanvas', normal: 0.9});
  return {geo, mat};
})();

const WavingFlag: React.FC<{f: number}> = ({f}) => {
  const {geo, base} = useMemo(() => {
    const g = FLAG_ASSETS.geo.clone();
    return {geo: g, base: Float32Array.from(g.attributes.position.array as ArrayLike<number>)};
  }, []);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const t = f / 30;
  // Wind gust envelope + gentle flagpole yaw flutter
  const gust = 0.85 + 0.22 * Math.sin(t * 1.9);
  const yaw = 0.42 + Math.sin(t * 1.4) * 0.08;
  for (let i = 0; i < pos.count; i++) {
    const x0 = base[i * 3];
    const y0 = base[i * 3 + 1];
    const u = Math.max(0, x0 / 1.15); // 0 at pole, 1 at trailing tip
    const amp = (0.045 + 0.095 * Math.pow(u, 1.35)) * gust;
    // Travelling cloth waves along X (primary billow + secondary diagonal ripple)
    const waveZ = (Math.sin(u * 6.4 - t * 6.2 + y0 * 1.6) * 0.72 + Math.sin(u * 11.5 - t * 9.8 - y0 * 2.8) * 0.28) * amp;
    // Subtle vertical cloth flutter & natural light tip sag (from rest y0, never accumulated)
    const flutterY = Math.cos(u * 5.2 - t * 5.4 + y0 * 1.2) * 0.028 * u * gust;
    const tipSag = -0.055 * u * u * (1.0 - 0.18 * gust);
    // Preserve cloth width under bending so the fabric doesn't visibly stretch horizontally
    const pullX = -0.035 * u * u * gust;
    pos.setXYZ(i, x0 + pullX, y0 + tipSag + flutterY, waveZ);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return <mesh geometry={geo} material={FLAG_ASSETS.mat} position={[FLAGPOLE[0], 3.55, FLAGPOLE[2]]} rotation={[0, yaw, 0]} castShadow />;
};

const FLAME_GEO = new THREE.ConeGeometry(0.11, 0.38, 12);
const PUFF_GEO = (() => {
  const g = new THREE.IcosahedronGeometry(0.095, 2);
  const P = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
    const k = 1 + 0.25 * Math.sin(x * 32 + y * 24) * Math.cos(z * 28);
    P.setXYZ(i, x * k, y * k, z * k);
  }
  g.computeVertexNormals();
  return g;
})();
const EMBER_GEO = new THREE.SphereGeometry(0.016, 6, 6);
const FLAME_OUTER = new THREE.MeshBasicMaterial({color: new THREE.Color(2.2, 0.92, 0.18)});
const FLAME_MAT = new THREE.MeshBasicMaterial({color: new THREE.Color(2.5, 1.45, 0.35)});
const FLAME_INNER = new THREE.MeshBasicMaterial({color: new THREE.Color(2.9, 2.3, 0.92)});
const STEAM_MAT = new THREE.MeshBasicMaterial({color: '#f4f0f8', transparent: true, opacity: 0.22, depthWrite: false});
const SMOKE_MAT = new THREE.MeshBasicMaterial({color: '#d4cedc', transparent: true, opacity: 0.16, depthWrite: false});
const EMBER_MAT = new THREE.MeshBasicMaterial({color: new THREE.Color(2.7, 1.15, 0.22)});

const CampfireLife: React.FC<{f: number}> = ({f}) => {
  const [fx, , fz] = CAMPFIRE;
  const t = f / 30;
  const flick1 = 0.88 + 0.16 * Math.sin(t * 14.0) + 0.09 * Math.cos(t * 23.0);
  const flick2 = 0.85 + 0.18 * Math.cos(t * 17.0 + 1.1);
  // Billowing cooking steam & smoke wisps rising out of the hollow cauldron pot (y = 0.69 -> 2.35)
  const puffs = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
    const ph = (t * 0.45 + i * 0.125) % 1;
    const y = 0.72 + ph * 1.65;
    const x = fx + Math.sin(t * 2.1 + i * 1.4 + ph * 3.0) * (0.04 + ph * 0.18);
    const z = fz + Math.cos(t * 1.7 + i * 1.9 + ph * 2.5) * (0.04 + ph * 0.12);
    const sc = (0.45 + ph * 1.45) * (1 - ph * 0.35);
    return {x, y, z, sc, smoke: i % 3 === 0};
  });
  const embers = [0, 1, 2, 3, 4, 5, 6].map((i) => {
    const ph = (t * 0.7 + i * 0.143) % 1;
    return {
      x: fx + Math.sin(ph * 6.5 + i * 1.9) * (0.12 + ph * 0.24),
      y: 0.18 + ph * 1.38,
      z: fz + Math.cos(ph * 5.2 + i * 1.3) * 0.18,
      sc: 1 - ph * 0.72,
    };
  });
  return (
    <group>
      {/* Warm crackling campfire light */}
      <pointLight position={[fx, 0.55, fz]} intensity={2.3 * flick1} distance={6.5} decay={2} color="#ff9d48" />
      {/* Warm tent & lantern accent lights */}
      <pointLight position={[TENT_MARCEL[0], 0.55, TENT_MARCEL[2] + 0.6]} intensity={0.9} distance={4} decay={2} color="#ffbe6b" />
      <pointLight position={[0.85 - 0.46, 1.66, -2.9]} intensity={0.75} distance={4} decay={2} color="#ffc878" />
      <pointLight position={[-4.1 + 0.46, 1.66, 0.9]} intensity={0.75} distance={4} decay={2} color="#ffc878" />
      {/* Multi-tongue animated fire flames */}
      <mesh geometry={FLAME_GEO} material={FLAME_OUTER} position={[fx - 0.05, 0.21, fz + 0.03]} scale={[1.15, flick2, 1.1]} rotation={[0.12 * Math.sin(t * 10), 0.3, -0.14 * Math.cos(t * 12)]} />
      <mesh geometry={FLAME_GEO} material={FLAME_MAT} position={[fx, 0.23, fz]} scale={[1.0, flick1, 1.0]} rotation={[0.09 * Math.sin(t * 9), 0, 0.12 * Math.cos(t * 11)]} />
      <mesh geometry={FLAME_GEO} material={FLAME_INNER} position={[fx + 0.04, 0.19, fz - 0.03]} scale={[0.65, 0.8 * flick1, 0.65]} rotation={[-0.08 * Math.cos(t * 13), 0.5, 0.08 * Math.sin(t * 8)]} />
      {/* Rising cauldron cooking steam & smoke */}
      {puffs.map((p, i) => (
        <mesh
          key={i}
          geometry={PUFF_GEO}
          material={p.smoke ? SMOKE_MAT : STEAM_MAT}
          position={[p.x, p.y, p.z]}
          rotation={[t * 0.8 + i, t * 1.1 + i * 0.7, 0]}
          scale={[p.sc * 1.2, p.sc * 0.9, p.sc * 1.1]}
        />
      ))}
      {/* Floating campfire embers */}
      {embers.map((e, i) => (
        <mesh key={i} geometry={EMBER_GEO} material={EMBER_MAT} position={[e.x, e.y, e.z]} scale={e.sc} />
      ))}
    </group>
  );
};

export const CampSet: React.FC<{f: number; hidePan?: boolean; hideHeroCan?: boolean}> = ({f, hidePan, hideHeroCan}) => {
  const staticObjs = useMemo(buildStaticCamp, []);
  return (
    <group>
      {staticObjs.map((o, i) => (
        <primitive key={i} object={o} />
      ))}
      <WavingFlag f={f} />
      <CampfireLife f={f} />
      {/* Hero Forged Iron Beef Cans on the crate & nearby */}
      {!hideHeroCan && <HeroBeefCan p={[HERO_CRATE[0], 0.56, HERO_CRATE[2]]} ry={0.35} />}
      {!hideHeroCan && <HeroBeefCan p={[HERO_CRATE[0] - 0.22, 0.56, HERO_CRATE[2] - 0.14]} ry={-0.6} scale={0.92} />}
      <HeroBeefCan p={[0.58, 0.38, -0.22]} ry={1.1} scale={0.95} />
      {/* Instructions Parchment, Hammer & Chisel on the Mess Table */}
      <InstructionsAndTools p={[MESS_TABLE[0] + 0.18, 0.755, MESS_TABLE[2] + 0.04]} ry={0.35} />
      {/* Heavy Cast-Iron Frying Pan clearly visible resting well clear of the campfire stones */}
      {!hidePan && <FryingPan p={[CAMPFIRE[0] - 0.14, 0.02, CAMPFIRE[2] + 0.94]} r={[0, -0.75, 0]} scale={1.15} />}
    </group>
  );
};


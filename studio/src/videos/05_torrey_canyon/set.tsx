// SET ONLY (Operation Torrey Canyon): 4 zones in one stage — RAF HQ, Coastline/Supertanker/Oil/Booms/Vacuum, Air Strike/Fireballs, and Seabed Minefield.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import type {Tod} from '../../engine/look/look';
import type {SetOpts} from '../../engine/render/Video';
import {
  Room, Props, Practicals, Merged, PeopleFX, worldSetOpts,
  at, rbox, block, cyl, ball, tube, plane, worldUV,
  type Part, type RoomSpec, type Surf, type Practical,
} from '../../engine/world';
import {tileOf, localUV} from '../../engine/world/geo';
import type {Stage} from './stage';

export const AUDIO: {voice: string | null; bed: string | null} = {voice: null, bed: null};

// Dramatic overcast & smoky coastal sky/fog that shifts per zone during the set tour
export const SET_OPTS: SetOpts = {
  ...worldSetOpts('shop', {
    customLights: false,
    aoStrength: 0.25,
    dofScale: 0.2,
    bgColor: (rt: number) => {
      if (rt < 3.0) return '#1e2530';   // RAF Command Room
      if (rt < 9.0) return '#667587';   // Overcast British Coastline
      if (rt < 12.0) return '#4d4a56';  // Smoky Air Strike Sky
      return '#0d2c40';                 // Underwater Seabed
    },
    fog: (rt: number) => {
      if (rt < 3.0) return {color: '#1e2530', near: 16, far: 48};
      if (rt < 9.0) return {color: '#75889c', near: 34, far: 110};
      if (rt < 12.0) return {color: '#5a5058', near: 32, far: 105};
      return {color: '#103c58', near: 16, far: 54};
    },
  }),
};

export const useSetData = () => null;

// ---------------------------------------------------------------- Zone 1: RAF Command Room (at [-24, 0, 0])
const SLATE = '#343e48', NAVY = '#222b38', CREAM = '#f2ead8', RED = '#c83228', GOLD = '#d8a840';

export const RAF_ROOM: RoomSpec = {
  at: [-24, 0, 0],
  w: 8.2, d: 6.8, h: 3.4,
  look: 'dim',
  floor: {k: 'planks', color: '#5c4330', n: 5, tile: 1.4},
  walls: {k: 'paint', color: SLATE},
  ceiling: {k: 'paint', color: '#2b333c'},
  wainscot: {h: 1.05, surf: {k: 'wainscot', color: '#242c34', n: 5, tile: 1.2}},
  trim: {k: 'paint', color: '#1d242c'},
  openings: [{wall: 'left', x: 0.8, w: 1.15, h: 2.25, kind: 'door', view: 'night'}],
  props: [
    // Back wall: RAF Coastal Command sign, radar screen, mission poster, clock
    {kind: 'sign', p: [0, 2.38, -3.3], w: 3.6, h: 0.68, frame: '#1b2028', art: {lines: [['RAF COASTAL COMMAND', 2.0, CREAM], ['OPERATION TORREY CANYON', 0.9, GOLD]], bg: NAVY, border: RED}},
    {kind: 'sign', p: [-2.4, 1.85, -3.3], w: 1.45, h: 1.05, frame: '#1a2026', art: {lines: [['RADAR SECTOR 4', 1.1, '#66ff99'], ['SEVEN STONES REEF', 0.85, '#99ffbb'], ['CONTACT: TANKER', 0.8, '#ffcc44']], bg: '#0b2216', border: '#2e7d4a', glow: true}},
    {kind: 'poster', p: [2.5, 1.75, -3.3], w: 0.72, h: 0.96, lines: [['EMERGENCY', 1.0, RED], ['DIRECTIVE', 0.9, '#222'], ['CHANNEL', 0.8, '#222']], bg: '#f4ebd4'},
    {kind: 'clock', p: [3.25, 2.45, -3.3], r: 0.22},
    // Central Map Table + English Channel map board on top
    {kind: 'table', p: [0, 0, -0.3], w: 2.5, d: 1.35, h: 0.78, top: {k: 'planks', color: '#7a5234', n: 4, tile: 0.8}},
    {kind: 'sign', p: [0, 0.80, -0.3], ry: 0, w: 2.1, h: 1.05, frame: '#2a323c', art: {lines: [['ENGLISH CHANNEL', 1.4, '#13283a'], ['CORNWALL  <--  OIL SLICK', 0.9, '#a82218']], bg: '#95b2a6', border: '#2c4c5e'}},
    // HQ Desk & radio gear on left back
    {kind: 'cabinet', p: [-2.8, 0, -2.2], w: 1.2, h: 0.82, d: 0.65, surf: {k: 'metal', color: '#45505c'}},
    {kind: 'register', p: [-2.8, 0.82, -2.2]},
    {kind: 'papers', p: [0.55, 0.80, -0.15], n: 4, seed: 3},
    {kind: 'chair', p: [-2.8, 0, -1.35], ry: Math.PI},
    {kind: 'bin', p: [2.8, 0, -2.6]},
  ],
  lights: [
    {kind: 'pendant', p: [0, 2.35, -0.3], hang: 0.85, color: '#ffe3a8', I: 0.85, pool: 0.6, shadow: true},
    {kind: 'bulb', p: [-2.4, 1.85, -3.0], hang: 0, glow: 0, color: '#4cff8a', I: 0.65, pool: 0.2},
    {kind: 'bulb', p: [-2.8, 1.5, -2.1], hang: 0.2, color: '#ffd080', I: 0.7, glow: 0.5, pool: 0.3},
  ],
};

// ---------------------------------------------------------------- Geometry helpers for Zones 2, 3, 4
const normParts = (ps: Part[]) => ps.map((q) => {
  if (!localUV(q.s)) worldUV(q.g, tileOf(q.s));
  return q;
});

/** Red emergency phone on the RAF map table */
function buildRedPhone(x: number, y: number, z: number): Part[] {
  const red: Surf = {k: 'paint', color: '#c82420', gloss: 1.1};
  const dark: Surf = '#1e2026';
  return [
    {g: block(0.22, 0.10, 0.20, [x, y, z], 0.02), s: red},
    {g: at(cyl(0.055, 0.055, 0.02, 14), [x, y + 0.105, z + 0.02], [0.35, 0, 0]), s: CREAM},
    {g: at(rbox(0.24, 0.05, 0.06, 0.02), [x, y + 0.13, z - 0.03]), s: red},
    {g: tube([x - 0.10, y + 0.06, z + 0.05], [x - 0.10, y + 0.13, z - 0.02], 0.012), s: dark},
  ];
}

/** Seven Stones Reef + Stranded Supertanker ripped open midships */
function buildTankerAndReef(): Part[] {
  const out: Part[] = [];
  const rust: Surf = {k: 'metal', color: '#8a2c24', wear: 1.1};
  const hullDark: Surf = {k: 'metal', color: '#222630', gloss: 0.4, wear: 0.9};
  const deckGrey: Surf = {k: 'metal', color: '#58606a'};
  const bridgeWhite: Surf = {k: 'paint', color: '#ece7da', gloss: 0.3};
  const rockSurf: Surf = {k: 'stones', color: '#454850', n: 3, tile: 1.6};

  // Jagged reef rocks breaking the surface around x = -2.2, z = -7.2
  const rocks: [number, number, number, number][] = [
    [-4.8, -6.2, 1.35, 0.9], [-3.2, -5.6, 1.1, 0.75], [-1.0, -5.8, 0.95, 0.65],
    [-4.2, -8.5, 1.25, 0.8], [0.4, -8.2, 1.15, 0.7], [-2.2, -6.7, 0.85, 0.55],
  ];
  for (const [rx, rz, rw, rh] of rocks) {
    out.push({g: at(ball(rw, 9), [rx, rh * 0.2, rz], [0.2, rx, 0.3], [1.2, rh / rw, 0.9]), s: rockSurf});
  }

  // Forward Bow Half (tilted left and slightly nose-up on reef)
  const bowTilt: [number, number, number] = [0.06, 0.18, -0.18];
  out.push({g: at(rbox(4.6, 1.25, 2.2, 0.12), [-4.4, 0.55, -7.2], bowTilt), s: rust});
  out.push({g: at(rbox(4.4, 0.75, 2.1, 0.08), [-4.4, 1.25, -7.2], bowTilt), s: hullDark});
  out.push({g: at(cyl(0.05, 1.05, 1.9, 12), [-6.9, 0.95, -7.65], [0, 0.18, Math.PI / 2]), s: hullDark}); // pointed bow prow
  // Deck pipework on bow
  out.push({g: tube([-6.0, 1.65, -7.3], [-2.5, 1.55, -6.9], 0.08), s: deckGrey});
  out.push({g: tube([-5.8, 1.65, -7.6], [-2.5, 1.55, -7.2], 0.08), s: deckGrey});

  // Aft Stern Half (ripped gap around x = -2.0, listing right)
  const aftTilt: [number, number, number] = [-0.08, 0.10, 0.21];
  out.push({g: at(rbox(4.8, 1.25, 2.2, 0.12), [0.6, 0.45, -6.8], aftTilt), s: rust});
  out.push({g: at(rbox(4.6, 0.75, 2.1, 0.08), [0.6, 1.15, -6.8], aftTilt), s: hullDark});
  // Rear Bridge Superstructure + Funnel + Radar Mast
  out.push({g: at(rbox(1.5, 1.35, 1.85, 0.06), [1.95, 2.05, -6.65], aftTilt), s: bridgeWhite});
  out.push({g: at(rbox(1.0, 0.65, 1.5, 0.05), [2.05, 2.95, -6.62], aftTilt), s: bridgeWhite});
  out.push({g: at(plane(1.3, 0.4), [2.05, 2.95, -5.85], aftTilt), s: {glass: '#1f3648', opacity: 0.75}});
  out.push({g: at(cyl(0.28, 0.34, 1.05, 14), [2.35, 3.45, -6.60], aftTilt), s: RED});
  out.push({g: at(cyl(0.30, 0.30, 0.25, 14), [2.35, 3.92, -6.60], aftTilt), s: '#1a1c20'});
  out.push({g: tube([1.8, 3.25, -6.65], [1.8, 4.35, -6.65], 0.04), s: deckGrey});
  // Hull name sign: TORREY CANYON
  out.push({
    g: at(plane(2.8, 0.55), [0.3, 1.18, -5.66], aftTilt),
    s: {sign: {lines: [['TORREY CANYON', 1.8, '#f5efe0']], bg: '#1e222b', border: '#c83228', w: 512, h: 128}},
    noShadow: true,
  });

  // Jagged torn metal plates at midships breach (x ~ -2.0)
  for (let i = 0; i < 6; i++) {
    out.push({
      g: at(rbox(0.55, 0.9, 0.14, 0.02), [-2.1 + (i % 3) * 0.35, 0.9 + (i % 2) * 0.35, -6.2 - (i % 2) * 1.6], [0.3 * i, 0.4 * i, 0.5]),
      s: rust,
    });
  }
  return out;
}

/** Thick black crude oil slick drifting from the tanker toward the beaches */
function buildOilSlick(): Part[] {
  const oil: Surf = {k: 'paint', color: '#0c0d11', gloss: 1.35};
  const oilEdge: Surf = {k: 'paint', color: '#1b1d24', gloss: 1.15};
  const blobs: [number, number, number, number, number][] = [
    [-2.0, -6.6, 2.8, 2.2, 0],
    [0.5, -5.0, 3.4, 2.5, 0.3],
    [2.8, -3.5, 3.8, 2.8, -0.2],
    [5.2, -2.0, 3.6, 3.2, 0.15],
    [7.4, -1.2, 2.6, 4.2, 0.05], // washing onto the sandy beach!
    [7.8, -5.5, 2.2, 3.4, -0.1],
    [-0.8, -2.6, 2.4, 1.9, 0.4],
  ];
  const out: Part[] = [];
  blobs.forEach(([x, z, sx, sz, ry], idx) => {
    out.push({g: at(cyl(1, 1, 0.035, 18), [x, 0.02, z], [0, ry, 0], [sx, 1, sz]), s: idx % 2 === 0 ? oil : oilEdge, noShadow: true});
  });
  return out;
}

/** Cornwall sandy beach, coastal cliffs, striped beach huts, warning sign, and oil-stained shore */
function buildCoastlineAndBeach(): Part[] {
  const out: Part[] = [];
  const sand: Surf = {k: 'plaster', color: '#d4b882', tile: 3.0};
  const cliff: Surf = {k: 'stones', color: '#6b5e52', n: 3, tile: 2.2};
  const grass: Surf = {k: 'grass', color: '#4d6c3d', tile: 2.5};

  // Gently sloped beach shelf (x = 7.0 .. 15.0)
  out.push({g: at(rbox(8.5, 0.55, 26, 0.12), [11.2, 0.12, -5.0], [0, 0, 0.05]), s: sand});
  // Towering coastal cliffs behind the beach (x = 13.5 .. 19.0)
  const cliffBlocks: [number, number, number, number, number, number][] = [
    [15.2, 2.8, -11.5, 4.8, 6.0, 9.0],
    [15.8, 3.2, -2.5, 5.2, 6.8, 9.5],
    [15.4, 2.5, 5.5, 4.6, 5.4, 8.0],
  ];
  for (const [cx, cy, cz, cw, ch, cd] of cliffBlocks) {
    out.push({g: at(rbox(cw, ch, cd, 0.25), [cx, cy, cz], [0, 0.08, 0]), s: cliff});
    out.push({g: at(rbox(cw + 0.3, 0.45, cd + 0.3, 0.15), [cx, cy + ch / 2 + 0.1, cz]), s: grass});
  }

  // Two classic British Beach Huts on the upper sand
  const huts: [number, number, string][] = [[11.6, -6.5, '#c8342a'], [11.8, -3.2, '#28548a']];
  for (const [hx, hz, hcol] of huts) {
    out.push({g: block(1.8, 1.9, 2.0, [hx, 0.38, hz], 0.03), s: {k: 'planks', color: hcol, vertical: true, n: 6, tile: 0.9}});
    out.push({g: at(rbox(2.05, 0.35, 2.2, 0.04), [hx, 2.38, hz], [0, 0, 0.14]), s: CREAM});
    out.push({g: block(0.08, 1.45, 0.72, [hx - 0.91, 0.45, hz], 0.01), s: CREAM});
  }

  // Beach oil warning sign
  out.push({g: tube([9.2, 0.2, 1.5], [9.2, 1.65, 1.5], 0.04), s: '#4c3828'});
  out.push({
    g: at(plane(1.35, 0.75), [9.14, 1.55, 1.5], [0, -Math.PI / 2, 0]),
    s: {sign: {lines: [['BEACH CLOSED', 1.4, RED], ['CRUDE OIL SPILL', 1.0, '#1e1e24']], bg: '#f6d84c', border: '#1e1e24', w: 512, h: 256}},
    noShadow: true,
  });
  return out;
}

/** Snapping containment booms + clogged oil vacuum barge */
function buildBoomsAndVacuumBarge(): Part[] {
  const out: Part[] = [];
  const boomOrange: Surf = {k: 'paint', color: '#ee641e', gloss: 0.7};
  const boomYellow: Surf = {k: 'paint', color: '#f2be26', gloss: 0.7};
  const hullYellow: Surf = {k: 'metal', color: '#d49a24', wear: 0.7};
  const darkPipe: Surf = {k: 'metal', color: '#242830'};

  // Left boom chain (intact curve)
  for (let i = 0; i < 6; i++) {
    const bx = 2.0 + i * 0.62, bz = -4.8 + Math.sin(i * 0.4) * 0.8;
    out.push({g: at(cyl(0.16, 0.16, 0.56, 12), [bx, 0.08, bz], [Math.PI / 2, 0.35, 0]), s: i % 2 === 0 ? boomOrange : boomYellow});
  }
  // Snapped gap around x = 5.6, z = -3.8 -> right boom segments drifting loose!
  for (let i = 0; i < 5; i++) {
    const bx = 6.2 + i * 0.55, bz = -3.0 + i * 0.55;
    out.push({g: at(cyl(0.16, 0.16, 0.56, 12), [bx, 0.08, bz], [Math.PI / 2, -0.75 + i * 0.12, 0]), s: i % 2 === 0 ? boomOrange : boomYellow});
  }

  // Oil Vacuum / Skimmer Barge at [3.8, 0, -0.8]
  const bx = 3.8, bz = -0.8;
  out.push({g: at(rbox(2.5, 0.55, 1.35, 0.08), [bx, 0.22, bz], [0.03, -0.35, -0.02]), s: hullYellow});
  out.push({g: at(rbox(0.85, 0.85, 0.95, 0.04), [bx - 0.65, 0.88, bz - 0.15], [0, -0.35, 0]), s: CREAM});
  // Clogged sludge tank & vacuum pump
  out.push({g: at(cyl(0.36, 0.36, 0.85, 14), [bx + 0.35, 0.85, bz + 0.1], [0, 0, Math.PI / 2]), s: '#2b303a'});
  out.push({g: at(cyl(0.14, 0.14, 0.5, 12), [bx + 0.85, 0.72, bz + 0.2], [0, 0, 0]), s: RED});
  // Suction hoses dipping into black oil slick
  out.push({g: tube([bx + 0.5, 0.82, bz - 0.15], [bx + 1.4, 0.04, bz - 0.95], 0.075), s: darkPipe});
  out.push({g: tube([bx + 0.2, 0.82, bz + 0.35], [bx + 0.9, 0.04, bz + 1.15], 0.075), s: darkPipe});
  return out;
}

/** 40-jet dive wave (5 hero jets in formation) + falling bombs, napalm barrels, giant fireballs & black smoke plumes */
function buildAirStrikeAndFireballs(): Part[] {
  const out: Part[] = [];
  const jetBody: Surf = {k: 'metal', color: '#6b757e', gloss: 0.6};
  const jetBelly: Surf = {k: 'metal', color: '#b8c0c8', gloss: 0.5};
  const oliveBomb: Surf = {k: 'metal', color: '#455436'};
  const napalmRed: Surf = {k: 'paint', color: '#d43a24', gloss: 0.8};
  const smokeDark: Surf = {k: 'paint', color: '#22242a'};
  const smokeMid: Surf = {k: 'paint', color: '#353842'};

  // 5 RAF Fighter Jets diving toward the supertanker
  const jets: [number, number, number, number][] = [
    [-5.2, 5.4, -8.5, 0.9],
    [-2.5, 4.6, -7.8, 1.05],
    [0.2, 5.1, -9.2, 0.95],
    [-4.0, 6.3, -11.2, 0.8],
    [1.6, 6.0, -11.5, 0.8],
  ];
  for (const [jx, jy, jz, sc] of jets) {
    const tilt: [number, number, number] = [0.28, -0.35, -0.18];
    // Fuselage + swept wings + tail fin + cockpit canopy + jet exhaust glow
    out.push({g: at(cyl(0.18 * sc, 0.24 * sc, 2.3 * sc, 12), [jx, jy, jz], [Math.PI / 2 + tilt[0], tilt[1], tilt[2]]), s: jetBody});
    out.push({g: at(rbox(2.2 * sc, 0.08 * sc, 0.72 * sc, 0.02), [jx, jy - 0.04 * sc, jz], tilt), s: jetBelly});
    out.push({g: at(rbox(0.08 * sc, 0.55 * sc, 0.45 * sc, 0.02), [jx - 0.2 * sc, jy + 0.35 * sc, jz - 0.75 * sc], tilt), s: jetBody});
    out.push({g: at(rbox(0.24 * sc, 0.20 * sc, 0.65 * sc, 0.08), [jx + 0.1 * sc, jy + 0.18 * sc, jz + 0.4 * sc], tilt), s: {glass: '#7ec8f0', opacity: 0.75}});
    out.push({g: at(ball(0.18 * sc, 10), [jx - 0.26 * sc, jy + 0.28 * sc, jz - 1.15 * sc]), s: {glow: '#ff9628', I: 2.2}, noShadow: true});
  }

  // Falling High-Explosive Bombs & Flaming Napalm Barrels
  const drops: [number, number, number, boolean][] = [
    [-3.5, 3.2, -7.2, false], [-2.1, 2.7, -6.9, true], [-0.8, 3.5, -7.4, false],
    [-4.2, 3.9, -6.6, true], [-1.4, 2.2, -6.4, true],
  ];
  for (const [dx, dy, dz, isNapalm] of drops) {
    if (isNapalm) {
      out.push({g: at(cyl(0.22, 0.22, 0.62, 12), [dx, dy, dz], [0.4, 0.2, 0.5]), s: napalmRed});
      out.push({g: at(ball(0.24, 10), [dx, dy + 0.28, dz]), s: {glow: '#ff8818', I: 2.0}, noShadow: true});
    } else {
      out.push({g: at(cyl(0.06, 0.16, 0.78, 12), [dx, dy, dz], [0.25, 0, 0.3]), s: oliveBomb});
      out.push({g: at(rbox(0.32, 0.16, 0.04, 0.01), [dx - 0.08, dy + 0.32, dz - 0.08], [0.25, 0, 0.3]), s: GOLD});
    }
  }

  // Giant Fireballs erupting on the tanker & oil slick
  const fireballs: [number, number, number, number][] = [
    [-2.5, 1.35, -7.0, 1.15],
    [-1.4, 1.75, -6.6, 0.95],
    [-3.4, 1.05, -6.4, 0.85],
    [0.2, 0.95, -5.8, 0.90],
  ];
  for (const [fx, fy, fz, fr] of fireballs) {
    out.push({g: at(ball(fr, 14), [fx, fy, fz]), s: {glow: '#ff6c12', I: 2.1}, noShadow: true});
    out.push({g: at(ball(fr * 0.62, 12), [fx + 0.15, fy + 0.35, fz + 0.15]), s: {glow: '#ffd042', I: 2.4}, noShadow: true});
  }

  // Towering Black Smoke Plumes rising miles into the sky
  const smokePuffs: [number, number, number, number][] = [
    [-2.4, 2.7, -7.0, 1.25], [-2.1, 4.1, -7.3, 1.55], [-1.7, 5.7, -7.7, 1.85],
    [-1.2, 7.5, -8.2, 2.20], [-0.4, 4.2, -6.1, 1.20], [0.2, 5.6, -6.4, 1.50],
  ];
  smokePuffs.forEach(([sx, sy, sz, sr], idx) => {
    out.push({g: at(ball(sr, 12), [sx, sy, sz]), s: idx % 2 === 0 ? smokeDark : smokeMid});
  });

  return out;
}

/** Zone 4: Underwater Seabed with rolling live bombs, spiked naval mines, kelp & boulders (centered at [28, 0, 0]) */
function buildSeabedZone(): Part[] {
  const out: Part[] = [];
  const sandFloor: Surf = {k: 'plaster', color: '#5d7c80', tile: 2.4};
  const seaWall: Surf = {k: 'paint', color: '#144462'};
  const bombOlive: Surf = {k: 'metal', color: '#61744a', wear: 0.8};
  const mineIron: Surf = {k: 'metal', color: '#38404e', wear: 0.9};
  const kelpGreen: Surf = {k: 'paint', color: '#368a62'};
  const rockSurf: Surf = {k: 'stones', color: '#4a646e', n: 3, tile: 1.5};

  // Seabed floor + deep blue underwater backdrop walls (open front)
  out.push({g: block(10.5, 0.2, 8.5, [28, -0.2, 0], 0.02), s: sandFloor});
  out.push({g: block(10.5, 5.5, 0.2, [28, 0, -4.1], 0.02), s: seaWall, noShadow: true});

  // Underwater boulders & swaying kelp clusters
  const rocks: [number, number, number][] = [[24.5, 0.3, -2.5], [31.2, 0.4, -2.8], [26.8, 0.25, -3.2], [30.0, 0.35, 1.2]];
  for (const [rx, ry, rz] of rocks) {
    out.push({g: at(ball(0.75, 10), [rx, ry, rz], [0.2, rx, 0], [1.4, 0.7, 1.0]), s: rockSurf});
  }
  const kelps: [number, number][] = [[24.2, -2.2], [24.6, -2.6], [31.5, -2.4], [31.0, -3.0], [27.2, -3.3]];
  for (const [kx, kz] of kelps) {
    out.push({g: at(cyl(0.05, 0.10, 2.2, 8), [kx, 1.1, kz], [0.08, 0, 0.12]), s: kelpGreen});
    out.push({g: at(cyl(0.04, 0.08, 1.7, 8), [kx + 0.18, 0.85, kz + 0.1], [-0.08, 0, -0.14]), s: kelpGreen});
  }

  // Unexploded live RAF bombs rolling across the seabed
  const bombs: [number, number, number, number][] = [
    [25.8, 0.22, -0.6, 0.35],
    [27.4, 0.22, 0.3, -0.8],
    [29.1, 0.22, -1.1, 1.15],
    [28.0, 0.22, 1.3, 0.15],
    [30.4, 0.22, -0.2, -0.45],
  ];
  for (const [bx, by, bz, ry] of bombs) {
    out.push({g: at(cyl(0.08, 0.20, 1.05, 12), [bx, by, bz], [Math.PI / 2, ry, 0]), s: bombOlive});
    out.push({g: at(cyl(0.21, 0.21, 0.12, 12), [bx + Math.sin(ry) * 0.25, by, bz + Math.cos(ry) * 0.25], [Math.PI / 2, ry, 0]), s: GOLD});
    out.push({g: at(rbox(0.42, 0.28, 0.05, 0.01), [bx - Math.sin(ry) * 0.42, by, bz - Math.cos(ry) * 0.42], [0, ry, 0]), s: RED});
  }

  // Spiked naval mines on seabed
  const mines: [number, number, number][] = [[26.2, 0.42, -1.8], [29.6, 0.42, 0.8]];
  for (const [mx, my, mz] of mines) {
    out.push({g: at(ball(0.42, 14), [mx, my, mz]), s: mineIron});
    for (let a = 0; a < 6; a++) {
      const ang = (a / 6) * Math.PI * 2;
      out.push({g: at(cyl(0.02, 0.05, 0.22, 8), [mx + Math.cos(ang) * 0.46, my + 0.12, mz + Math.sin(ang) * 0.46], [0, -ang, -Math.PI / 2]), s: RED});
    }
  }

  // Sunken leaking oil barrel + underwater warning marker
  out.push({g: at(cyl(0.28, 0.28, 0.78, 14), [27.9, 0.28, -2.0], [1.25, 0.4, 0.3]), s: '#1c1e24'});
  out.push({g: tube([25.2, 0, 0.9], [25.2, 1.45, 0.9], 0.04), s: '#50646e'});
  out.push({
    g: at(plane(1.2, 0.65), [25.2, 1.35, 0.94]),
    s: {sign: {lines: [['LIVE ORDNANCE', 1.2, RED], ['DO NOT DISTURB', 0.9, '#1c1e22']], bg: '#f0d448', border: '#1c1e22', w: 512, h: 256}},
    noShadow: true,
  });
  return out;
}

// ---------------------------------------------------------------- Main Set Component
type P = {d: null; f: number; st: Stage; cam: THREE.Vector3; vel: (THREE.Vector3 | null)[]; tod: Tod};

export const SetBefore: React.FC<P> = ({f, st}) => {
  const staticParts = useMemo(() => {
    const oceanSurf: Surf = {k: 'paint', color: '#1b3b50', gloss: 0.9};
    const foamSurf: Surf = {k: 'paint', color: '#dbe8f0'};
    const ocean: Part[] = [
      {g: at(plane(140, 140), [0.0, 0.0, -6.0], [-Math.PI / 2, 0, 0]), s: oceanSurf, noShadow: true},
      // Organic tapered sea-foam ripples along the shoreline
      ...[[-10, 6.2], [-6, 6.6], [-2, 6.1], [2, 6.5], [6, 6.3]].map(([wz, wx], idx) => ({
        g: at(cyl(0.28, 0.28, 0.04, 12), [wx, 0.015, wz], [0, 0.15 * idx, 0], [0.55, 1, 3.8]),
        s: foamSurf,
        noShadow: true,
      })),
    ];
    return normParts([
      ...ocean,
      ...buildRedPhone(-23.45, 0.78, -0.35),
      ...buildTankerAndReef(),
      ...buildOilSlick(),
      ...buildCoastlineAndBeach(),
      ...buildBoomsAndVacuumBarge(),
      ...buildAirStrikeAndFireballs(),
      ...buildSeabedZone(),
    ]);
  }, []);

  const outdoorPracticals: Practical[] = useMemo(() => [
    // Giant fireball flicker illumination on tanker & oil slick
    {kind: 'fire', p: [-2.4, 1.8, -6.8], color: '#ff8a28', I: 2.2, dist: 16, glow: 1.5, pool: 0.8, flicker: 0.45},
    {kind: 'fire', p: [0.1, 1.2, -5.7], color: '#ff7018', I: 1.5, dist: 12, glow: 1.1, pool: 0.6, flicker: 0.4},
    // Underwater caustic light shafts on seabed (bright enough to read all bombs & mines clearly)
    {kind: 'spot', p: [28.0, 5.2, 1.2], target: [28.0, 0, -0.4], color: '#86ebff', I: 3.4, dist: 18, glow: 0.35, pool: 1.2},
    {kind: 'bulb', p: [28.0, 3.5, 0.5], hang: 0, color: '#78dcff', I: 3.2, dist: 16, glow: 0, pool: 0.6},
  ], []);

  return (<>
    <Room spec={RAF_ROOM} f={f} lights={false} />
    <Merged parts={staticParts} />
    <Practicals list={outdoorPracticals} f={f} floorY={0} />
    <PeopleFX people={st.people} />
  </>);
};

export const SetAfter: React.FC<P> = () => null;

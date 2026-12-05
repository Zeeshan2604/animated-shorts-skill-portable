// WORLD ENGINE set for 05_fake_atm — Scene 1 ONLY ("Three men wheel a fake ATM onto the crimson red carpet & plug the wire behind it").
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {shotAt} from '../../engine/core/clock';
import type {Tod} from '../../engine/look/look';
import {
  Room,
  PeopleFX,
  Merged,
  worldSetOpts,
  at,
  rbox,
  block,
  cyl,
  plane,
  tube,
  type RoomSpec,
  type Part,
} from '../../engine/world';
import type {Stage} from './stage';

export const AUDIO: {voice: string | null; bed: string | null} = {voice: null, bed: null};
export const SET_OPTS = worldSetOpts('shop');
export const useSetData = () => null;

const NAVY = '#245da8', TEAL = '#12b2ad', RED = '#e8322c', CREAM = '#f6dfa8', GOLD = '#f6c432';

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function smooth01(v: number): number {
  const c = clamp01(v);
  return c * c * (3 - 2 * c);
}

// ---------------- Zone A: Two-Story Shopping Mall Atrium (x = 0, z = 0) ----------------
export const MALL_ROOM: RoomSpec = {
  at: [0, 0, 0],
  w: 18.0,
  d: 10.4,
  h: 5.4,
  look: 'shop',
  floor: {k: 'tiles', color: '#f5ddb0', color2: '#e5c185', n: 4, tile: 1.5},
  walls: {k: 'paint', color: CREAM},
  ceiling: {k: 'paint', color: '#fff3d6'},
  trim: {k: 'paint', color: '#c47a38'},
  openings: [
    {wall: 'left', x: -0.8, w: 3.2, h: 2.75, kind: 'door', view: 'day'},
    {wall: 'right', x: -0.6, w: 2.6, h: 2.5, kind: 'window', view: 'day', light: true},
  ],
  props: [
    {
      kind: 'sign',
      p: [0.0, 3.35, -4.95],
      w: 4.2,
      h: 0.78,
      frame: '#3a2b28',
      art: {
        lines: [
          ['WESTFIELD MALL', 2.3, '#262230'],
          ['MAIN ATRIUM  ·  SHOPS  ·  FOOD COURT', 0.72, TEAL],
        ],
        bg: '#fbf7ee',
        border: TEAL,
        inner: GOLD,
      },
    },
    {
      kind: 'sign',
      p: [-6.25, 2.78, -5.02],
      w: 2.2,
      h: 0.56,
      frame: '#1f2836',
      art: {lines: [['TECH & GADGETS', 1.75, '#ffffff'], ['PHONES · AUDIO', 0.82, '#8be0ff']], bg: '#1b385c', border: '#54b8e8'},
    },
    {
      kind: 'sign',
      p: [-2.85, 2.78, -5.02],
      w: 2.05,
      h: 0.56,
      frame: '#3a2b28',
      art: {lines: [['SNACKS & GIFTS', 1.75, '#262230'], ['SALE 40%', 0.9, RED]], bg: '#faf2de', border: RED},
    },
    {
      kind: 'sign',
      p: [2.85, 2.78, -5.02],
      w: 2.05,
      h: 0.56,
      frame: '#3a2b28',
      art: {lines: [['COFFEE & CAFE', 1.75, '#262230'], ['FRESH BREW', 0.85, '#6b4228']], bg: '#f6ead6', border: '#6b4228'},
    },
    {
      kind: 'sign',
      p: [6.25, 2.78, -5.02],
      w: 2.1,
      h: 0.56,
      frame: '#2c323e',
      art: {lines: [['FASHION', 1.85, '#1e2430'], ['NEW SEASON', 0.85, TEAL]], bg: '#fbf6eb', border: TEAL},
    },
    {
      kind: 'shelf',
      p: [-6.25, 0, -4.88],
      w: 2.0,
      h: 1.95,
      d: 0.38,
      levels: 4,
      goodsScale: 1.45,
      full: 0.6,
      words: ['AUDIO', 'CABLE', 'CASE', 'TECH'],
      surf: {k: 'paint', color: '#e6ecf2'},
      back: {k: 'paint', color: '#f5f8fc'},
      seed: 19,
    },
    {
      kind: 'shelf',
      p: [-2.85, 0, -4.88],
      w: 1.9,
      h: 1.95,
      d: 0.38,
      levels: 4,
      goodsScale: 1.45,
      full: 0.6,
      words: ['GIFTS', 'CHIPS', 'CANDY', 'SNACKS'],
      surf: {k: 'paint', color: '#f2e8d5'},
      back: {k: 'paint', color: '#faf4e6'},
      seed: 21,
    },
    {
      kind: 'shelf',
      p: [2.85, 0, -4.88],
      w: 1.9,
      h: 1.95,
      d: 0.38,
      levels: 4,
      goodsScale: 1.45,
      full: 0.6,
      words: ['COFFEE', 'COOKIES', 'TEA', 'CAKE'],
      surf: {k: 'paint', color: '#f2e8d5'},
      back: {k: 'paint', color: '#faf4e6'},
      seed: 22,
    },
    {
      kind: 'shelf',
      p: [6.25, 0, -4.88],
      w: 1.95,
      h: 1.95,
      d: 0.38,
      levels: 4,
      goodsScale: 1.45,
      full: 0.6,
      words: ['BAGS', 'SHOES', 'HATS', 'STYLE'],
      surf: {k: 'paint', color: '#f2e8d5'},
      back: {k: 'paint', color: '#faf4e6'},
      seed: 23,
    },
    {kind: 'clock', p: [0.0, 4.35, -5.08], r: 0.28},
    {kind: 'plant', p: [-7.85, 0, -3.15], h: 1.48},
    {kind: 'plant', p: [-4.65, 0, -3.05], h: 1.18, pot: '#9e8e78'},
    {kind: 'plant', p: [-1.42, 0, -3.18], h: 1.05},
    {kind: 'plant', p: [1.42, 0, -3.18], h: 1.08},
    {kind: 'plant', p: [4.65, 0, -3.08], h: 1.24, pot: '#9e8e78'},
    {kind: 'plant', p: [7.25, 0, -2.95], h: 1.45, pot: '#5a6470'},
    {kind: 'bench', p: [-5.65, 0, -2.05], ry: 0.14, w: 1.65},
    {kind: 'bench', p: [5.15, 0, -2.35], ry: -0.22, w: 1.55},
    {kind: 'bin', p: [-3.85, 0, -2.72], color: '#5c6a78'},
    {kind: 'bin', p: [2.38, 0, -2.82], color: '#5c6a78'},
    {kind: 'bin', p: [6.28, 0, -1.68], color: '#5c6a78'},
    // Vivid crimson red carpet centered at [0, 0, -1.55] where the 3 men place the Fake ATM
    {
      kind: 'rug',
      p: [0.0, 0, -1.55],
      w: 2.32,
      d: 1.88,
      surf: {k: 'carpet', color: '#dc242a', color2: '#f6c432', motif: 'diamond', tile: 1.2},
    },
  ],
  lights: [
    {kind: 'tube', p: [-5.2, 5.1, -1.2], size: [2.8, 0.16], color: '#fff7e8', pool: 0, I: 1.15},
    {kind: 'tube', p: [0.0, 5.1, -1.2], size: [3.0, 0.16], color: '#fff7e8', pool: 0, I: 1.2},
    {kind: 'tube', p: [5.2, 5.1, -1.2], size: [2.8, 0.16], color: '#fff7e8', pool: 0, I: 1.15},
    {kind: 'bulb', p: [0.0, 2.8, -0.7], hang: 0, glow: 0, pool: 0.4, I: 0.72, dist: 7.5, color: '#fff0d4'},
  ],
};

// ---------------- Custom Hero 3D Props ----------------

function detailedAtmParts(opts: {
  baseY: number;
  bodyCol: string;
  trimCol: string;
  topBg: string;
  topBorder: string;
  topText: string;
  screenBg: string;
  screenBorder: string;
  screenLines: [string, number, string][];
}): Part[] {
  const out: Part[] = [];
  const y0 = opts.baseY;
  const bodySurf: Part['s'] = {k: 'metal', color: opts.bodyCol, n: 1, gloss: 0.95};
  const steelSurf: Part['s'] = {k: 'metal', color: '#cfd8e4', n: 1, gloss: 1.35};
  const darkSurf: Part['s'] = '#1b2230';
  const bezelSurf: Part['s'] = '#242b38';

  out.push({g: block(0.84, 0.76, 0.62, [0, y0, 0], 0.02), s: bodySurf});
  out.push({g: at(rbox(0.76, 0.62, 0.02, 0.008), [0, y0 + 0.35, 0.306]), s: darkSurf});
  out.push({g: at(rbox(0.71, 0.57, 0.024, 0.008), [0, y0 + 0.35, 0.312]), s: bodySurf});
  out.push({g: at(cyl(0.032, 0.035, 0.024, 16), [0.24, y0 + 0.45, 0.326], [Math.PI / 2, 0, 0]), s: steelSurf});
  out.push({g: at(rbox(0.022, 0.11, 0.024, 0.004), [0.24, y0 + 0.34, 0.326]), s: steelSurf});

  out.push({g: at(rbox(0.46, 0.11, 0.05, 0.01), [-0.04, y0 + 0.68, 0.325]), s: bezelSurf});
  out.push({g: at(rbox(0.38, 0.05, 0.036, 0.006), [-0.04, y0 + 0.68, 0.344]), s: darkSurf});
  out.push({g: at(rbox(0.42, 0.016, 0.068, 0.004), [-0.04, y0 + 0.64, 0.345]), s: steelSurf});
  out.push({g: at(rbox(0.24, 0.012, 0.016, 0.003), [-0.04, y0 + 0.722, 0.348]), s: {glow: '#42e098', I: 1.4}, noShadow: true});

  const deckY = y0 + 0.80;
  out.push({g: at(rbox(0.84, 0.12, 0.24, 0.015), [0, deckY - 0.02, 0.33]), s: bodySurf});
  out.push({g: at(rbox(0.76, 0.024, 0.22, 0.008), [0, deckY + 0.045, 0.345], [0.20, 0, 0]), s: steelSurf});
  for (const sx of [-0.21, 0.17]) {
    out.push({g: at(rbox(0.018, 0.085, 0.19, 0.004), [sx, deckY + 0.085, 0.355], [0.20, 0, 0]), s: bezelSurf});
  }
  const col3Cols = ['#d83a36', '#e8b630', '#30a856', '#2a3040'];
  for (let r = 0; r < 4; r++) {
    for (let col = 0; col < 4; col++) {
      const kx = -0.145 + col * 0.056 + (col === 3 ? 0.028 : 0);
      const kz = 0.285 + r * 0.040;
      const ky = deckY + 0.072 - r * 0.008;
      out.push({
        g: at(rbox(0.040, 0.018, 0.030, 0.004), [kx, ky, kz], [0.20, 0, 0]),
        s: col === 3 ? col3Cols[r] : '#e4eaf2',
        noShadow: true,
      });
    }
  }

  const upperY = y0 + 1.18;
  out.push({g: block(0.84, 0.72, 0.56, [0, y0 + 0.82, -0.03], 0.02), s: bodySurf});
  for (const sx of [-0.39, 0.39]) {
    out.push({g: at(rbox(0.06, 0.72, 0.18, 0.012), [sx, upperY, 0.31]), s: bodySurf});
  }
  out.push({g: at(rbox(0.84, 0.06, 0.22, 0.012), [0, y0 + 1.53, 0.31]), s: bodySurf});
  out.push({g: at(rbox(0.74, 0.66, 0.03, 0.01), [0, upperY - 0.01, 0.258]), s: steelSurf});

  const scrX = -0.09, scrY = y0 + 1.18;
  out.push({g: at(rbox(0.46, 0.36, 0.025, 0.008), [scrX, scrY, 0.275]), s: bezelSurf});
  out.push({
    g: at(plane(0.41, 0.31), [scrX, scrY, 0.290]),
    s: {sign: {w: 512, h: 380, bg: opts.screenBg, border: opts.screenBorder, lines: opts.screenLines}},
    noShadow: true,
  });
  for (let i = 0; i < 4; i++) {
    const by = scrY + 0.088 - i * 0.058;
    for (const bx of [scrX - 0.252, scrX + 0.252]) {
      out.push({g: at(rbox(0.026, 0.026, 0.018, 0.004), [bx, by, 0.278]), s: '#e4eaf2', noShadow: true});
    }
  }

  out.push({g: at(rbox(0.16, 0.13, 0.045, 0.008), [0.255, y0 + 1.24, 0.285]), s: bezelSurf});
  out.push({g: at(rbox(0.115, 0.032, 0.022, 0.005), [0.255, y0 + 1.24, 0.308]), s: {glow: '#42e098', I: 1.5}, noShadow: true});
  out.push({g: at(rbox(0.16, 0.09, 0.036, 0.008), [0.255, y0 + 1.07, 0.282]), s: bezelSurf});
  out.push({g: at(rbox(0.115, 0.016, 0.022, 0.003), [0.255, y0 + 1.07, 0.298]), s: darkSurf});

  out.push({g: block(0.86, 0.26, 0.64, [0, y0 + 1.54, 0.02], 0.02), s: {k: 'paint', color: opts.trimCol}});
  out.push({
    g: at(plane(0.76, 0.19), [0, y0 + 1.67, 0.344]),
    s: {sign: {w: 512, h: 140, bg: opts.topBg, border: opts.topBorder, lines: [[opts.topText, 2.2, '#ffffff']]}},
    noShadow: true,
  });

  return out;
}

/** Rear Mall Power Outlet Pedestal directly behind the red carpet ([0.18, 0, -2.56]) */
const RearOutletPedestal: React.FC<{plugged: boolean}> = ({plugged}) => {
  const parts = useMemo<Part[]>(() => {
    const steel: Part['s'] = {k: 'metal', color: '#cfd8e4', n: 1, gloss: 1.4};
    return [
      {g: block(0.36, 0.56, 0.24, [0, 0, 0], 0.015), s: {k: 'paint', color: '#cfc5b4'}},
      {g: block(0.40, 0.04, 0.28, [0, 0.55, 0], 0.01), s: {k: 'paint', color: '#b5a894'}},
      {g: at(rbox(0.16, 0.20, 0.014, 0.003), [0, 0.34, 0.125]), s: steel},
      {g: at(rbox(0.068, 0.052, 0.01, 0.002), [0, 0.30, 0.132]), s: '#ebe6da', noShadow: true},
      {g: at(rbox(0.068, 0.052, 0.01, 0.002), [0, 0.38, 0.132]), s: '#ebe6da', noShadow: true},
    ];
  }, []);

  return (
    <group position={[0.58, 0, -2.42]}>
      <Merged parts={parts} />
      <mesh position={[0.055, 0.415, 0.136]}>
        <sphereGeometry args={[0.012, 10, 10]} />
        <meshStandardMaterial
          color={plugged ? '#16a34a' : '#d97706'}
          emissive={plugged ? '#22c55e' : '#f59e0b'}
          emissiveIntensity={plugged ? 1.7 : 1.2}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
};

/** Dynamic Hero Fake ATM on 4 caster wheels + rear power cord animated into the rear outlet box */
const HeroFakeAtm: React.FC<{lf: number}> = ({lf}) => {
  const parts = useMemo<Part[]>(() => {
    const out: Part[] = [];
    const casterMetal: Part['s'] = {k: 'metal', color: '#aeb8c6', n: 1, gloss: 1.5};
    out.push({g: at(rbox(0.86, 0.028, 0.64, 0.006), [0, 0.144, 0]), s: casterMetal});
    for (const sx of [-0.32, 0.32]) {
      for (const sz of [-0.22, 0.22]) {
        out.push({g: at(rbox(0.11, 0.016, 0.11, 0.003), [sx, 0.128, sz]), s: casterMetal});
        out.push({g: at(rbox(0.014, 0.082, 0.056, 0.003), [sx - 0.032, 0.080, sz]), s: casterMetal});
        out.push({g: at(rbox(0.014, 0.082, 0.056, 0.003), [sx + 0.032, 0.080, sz]), s: casterMetal});
        out.push({g: at(cyl(0.056, 0.056, 0.044, 18), [sx, 0.056, sz], [0, 0, Math.PI / 2]), s: '#1d1c22'});
        out.push({g: at(cyl(0.026, 0.026, 0.052, 12), [sx, 0.056, sz], [0, 0, Math.PI / 2]), s: casterMetal});
      }
    }
    out.push(
      ...detailedAtmParts({
        baseY: 0.158,
        bodyCol: NAVY,
        trimCol: TEAL,
        topBg: '#166868',
        topBorder: '#f4d35e',
        topText: 'ATM · CASH',
        screenBg: '#133a4c',
        screenBorder: '#5ae0d8',
        screenLines: [
          ['MALL EXPRESS ATM', 0.9, '#b8fff8'],
          ['ENTER PIN', 1.4, '#ffffff'],
          ['****', 1.8, '#ffe078'],
        ],
      }),
    );
    return out;
  }, []);

  const rollT = smooth01(lf / 108);
  const atmX = -3.4 + rollT * 3.4;
  const atmY = smooth01((atmX - -1.33) / 0.32) * 0.016;
  const plugT = smooth01((lf - 164) / 36);

  const startPt: [number, number, number] = [atmX + 0.34, atmY + 0.30, -1.83];
  const restPlug: [number, number, number] = [atmX + 0.62, atmY + 0.036, -2.11];
  const liftY = Math.sin(Math.PI * plugT) * 0.14;
  const plugPos: [number, number, number] = [
    restPlug[0] + (0.58 - restPlug[0]) * plugT,
    restPlug[1] + (0.34 - restPlug[1]) * plugT + liftY,
    restPlug[2] + (-2.29 - restPlug[2]) * plugT,
  ];
  const midPt: [number, number, number] = [
    startPt[0] + (plugPos[0] - startPt[0]) * 0.52 + 0.10 * (1 - plugT * 0.4),
    Math.max(atmY + 0.04, plugPos[1] * 0.48),
    startPt[2] + (plugPos[2] - startPt[2]) * 0.52,
  ];

  const cordParts = useMemo<Part[]>(
    () => [
      {g: tube(startPt, midPt, 0.017), s: '#1d1c22'},
      {g: tube(midPt, plugPos, 0.017), s: '#1d1c22'},
      {g: at(rbox(0.068, 0.044, 0.058, 0.008), plugPos, [0, (1 - plugT) * -0.55, 0]), s: '#22212a'},
    ],
    [atmX, atmY, plugT],
  );

  return (
    <>
      <group position={[atmX, atmY, -1.55]}>
        <Merged parts={parts} />
      </group>
      <Merged parts={cordParts} />
      <RearOutletPedestal plugged={plugT >= 0.96} />
    </>
  );
};

// ---------------- Zone D: Bright Tech Workshop / Garage (x = 44, z = 0) ----------------
export const WORKSHOP_ROOM: RoomSpec = {
  at: [44, 0, 0],
  w: 10.8,
  d: 7.4,
  h: 4.2,
  look: 'shop',
  floor: {k: 'tiles', color: '#f3dbb0', color2: '#e4c288', n: 4, tile: 1.4},
  walls: {k: 'paint', color: '#f7e2ad'},
  ceiling: {k: 'paint', color: '#fff4d8'},
  trim: {k: 'paint', color: '#c47a38'},
  openings: [{wall: 'left', x: -0.8, w: 2.35, h: 1.35, kind: 'window', view: 'day', light: true}],
  props: [
    {
      kind: 'sign',
      p: [0.0, 3.32, -3.56],
      w: 4.1,
      h: 0.72,
      frame: '#6e3f24',
      art: {
        lines: [
          ['ATM TECH WORKSHOP', 2.1, '#1e2436'],
          ['CREDIT PURCHASE · REPROGRAMMING BAY', 0.82, TEAL],
        ],
        bg: '#fff9e6',
        border: TEAL,
        inner: GOLD,
      },
    },
    {
      kind: 'shelf',
      p: [-3.55, 0, -3.28],
      w: 1.92,
      h: 1.96,
      d: 0.40,
      levels: 4,
      goodsScale: 1.44,
      full: 0.6,
      words: ['CHIPS', 'BOARD', 'WIRE', 'PARTS'],
      surf: {k: 'paint', color: '#dca462'},
      back: {k: 'paint', color: '#f5e6c4'},
      seed: 31,
    },
    {
      kind: 'shelf',
      p: [3.25, 0, -3.28],
      w: 1.92,
      h: 1.96,
      d: 0.40,
      levels: 4,
      goodsScale: 1.44,
      full: 0.6,
      words: ['BADGE', 'CAP', 'SHIRT', 'TECH'],
      surf: {k: 'paint', color: '#dca462'},
      back: {k: 'paint', color: '#f5e6c4'},
      seed: 41,
    },
    {kind: 'plant', p: [3.85, 0, -2.15], h: 1.24},
    {kind: 'bin', p: [-3.55, 0, -2.58], color: '#5c6a78'},
    {
      kind: 'rug',
      p: [-0.55, 0, -1.65],
      w: 3.85,
      d: 1.85,
      surf: {k: 'carpet', color: '#14a6a0', color2: '#f6c432', motif: 'diamond', tile: 1.2},
    },
  ],
  lights: [
    {kind: 'tube', p: [-2.1, 3.6, -1.5], size: [1.75, 0.2], color: '#fff8e8', pool: 0, I: 1.2},
    {kind: 'tube', p: [1.8, 3.6, -1.5], size: [1.75, 0.2], color: '#fff8e8', pool: 0, I: 1.2},
  ],
};

const WorkshopHeroProps: React.FC = () => {
  const parts = useMemo<Part[]>(() => {
    const out: Part[] = [];
    const oak: Part['s'] = {k: 'paint', color: '#d4944e'};
    const darkSteel: Part['s'] = {k: 'metal', color: '#26344a', n: 1, gloss: 1.1};
    const redSteel: Part['s'] = {k: 'metal', color: '#e02c28', n: 1, gloss: 1.2};

    // Hero 1: Programming Workbench at local [-1.65, 0, -1.95]
    out.push({g: at(rbox(1.68, 0.07, 0.78, 0.01), [-1.65, 0.86, -1.95]), s: oak});
    for (const lx of [-2.41, -0.89]) {
      for (const lz of [-2.27, -1.63]) {
        out.push({g: block(0.06, 0.83, 0.06, [lx, 0, lz], 0.005), s: darkSteel});
      }
    }
    // Glowing laptop on workbench
    out.push({g: at(rbox(0.46, 0.024, 0.32, 0.004), [-1.59, 0.907, -1.91]), s: '#c4d0de'});
    out.push({
      g: at(plane(0.42, 0.27), [-1.59, 1.07, -2.05], [-0.25, 0.22, 0]),
      s: {sign: {w: 512, h: 320, bg: '#0d2238', border: '#12b8b2', lines: [['ATM_OS // REPROGRAM', 1.1, '#66f2b8'], ['PIN LOGGER: 100%', 1.2, '#ffe46b']]}},
      noShadow: true,
    });

    // Hero 2: Real Cash Machine on Wooden Shipping Pallet at local [0.25, 0, -1.85]
    out.push({g: block(1.08, 0.14, 0.86, [0.25, 0, -1.85], 0.01), s: {k: 'paint', color: '#d8a45c'}});
    const atmParts = detailedAtmParts({
      baseY: 0.14,
      bodyCol: NAVY,
      trimCol: TEAL,
      topBg: '#0ea8a4',
      topBorder: '#ffe052',
      topText: 'ATM · CASH',
      screenBg: '#0f5c8a',
      screenBorder: '#5ae0d8',
      screenLines: [
        ['ATM BOOTLOADER', 0.95, '#b8fff8'],
        ['REPROGRAMMING', 1.25, '#ffffff'],
        ['PIN LOGGER OK', 1.35, '#ffe078'],
      ],
    });
    for (const p of atmParts) {
      out.push({...p, g: at(p.g, [0.25, 0, -1.85])});
    }

    // Hero 3: Red Rolling Tool Chest at local [2.65, 0, -2.18]
    out.push({g: block(0.92, 0.86, 0.50, [2.65, 0.08, -2.18], 0.015), s: redSteel});
    // Data cables linking laptop to ATM
    out.push({g: tube([-1.32, 0.91, -1.90], [-0.18, 1.06, -1.80], 0.016), s: '#14d4cc'});
    out.push({g: tube([-1.08, 0.91, -1.88], [-0.16, 0.96, -1.78], 0.014), s: '#f6a824'});

    return out;
  }, []);

  return (
    <group position={[44, 0, 0]}>
      <Merged parts={parts} />
    </group>
  );
};

type P = {d: null; f: number; st: Stage; cam: THREE.Vector3; vel: (THREE.Vector3 | null)[]; tod: Tod};

export const SetBefore: React.FC<P> = ({f, st}) => {
  const s = shotAt(f);
  return (
    <>
      {s.name === 'garage_reprogram' ? (
        <>
          <Room spec={WORKSHOP_ROOM} f={f} />
          <WorkshopHeroProps />
        </>
      ) : (
        <>
          <Room spec={MALL_ROOM} f={f} />
          <HeroFakeAtm lf={s.name === 'mall_rollin' ? s.lf : 240} />
        </>
      )}
      <PeopleFX people={st.people} />
    </>
  );
};

export const SetAfter: React.FC<P> = () => null;

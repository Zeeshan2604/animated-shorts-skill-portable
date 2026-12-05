// ENGINE world/props: declarative, chunky, painted props. A set lists props as data ({kind, p, ry, ...}) and <Props> builds them once,
// merged into one mesh per surface (hundreds of items stay cheap). The reference frames carry ~1000 distinct shapes per megapixel vs
// ~450 in ours (world_stats.py "clutter"): shelves are full, counters hold things, floors have stuff on them. Shelves fill themselves
// (goods), and `clutter` scatters seeded small items, so a set reaches the density without hand-placing every bottle.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import type {V3} from '../core/clock';
import {at, rbox, block, cyl, ball, plane, lathe, tube, merge, worldUV, surfMat, localUV, tileOf, type Surf} from './geo';
import {rng, shade} from './paint';
import {CARD_SHAPE, CARD_COL, type CardKind, type CardOpts} from './cards';

export type Part = {g: THREE.BufferGeometry; s: Surf; noShadow?: boolean};
export type PropKind = 'crate' | 'crates' | 'barrel' | 'sack' | 'shelf' | 'goods' | 'counter' | 'table' | 'stool' | 'chair' | 'bench' | 'plant' | 'sign' | 'poster'
  | 'frame' | 'clock' | 'rug' | 'box' | 'boxes' | 'bottles' | 'door' | 'pipe' | 'vent' | 'bin' | 'books' | 'cabinet' | 'papers' | 'cushion' | 'lampPost' | 'fence'
  | 'machine' | 'register' | 'jar' | 'bucket' | 'broom' | 'tree' | 'bush' | 'rock' | 'awning' | 'balls' | 'clutter' | 'card';
/** importance ladder: hero = full 3D (actors touch it, the camera frames it), set = chunky simple 3D (furniture, architecture),
 *  card = flat 2D illustrated card (small dressing). Defaults by kind (PROP_TIER); a set can override per prop with `tier`. */
export type Tier = 'hero' | 'set' | 'card';
export type GoodsMode = 'card' | '3d';
export const PROP_TIER: Record<PropKind, Tier> = {
  crate: 'set', crates: 'set', barrel: 'set', sack: 'set', shelf: 'set', goods: 'card', counter: 'set', table: 'set', stool: 'set', chair: 'set', bench: 'set',
  plant: 'set', sign: 'set', poster: 'set', frame: 'set', clock: 'set', rug: 'set', box: 'set', boxes: 'set', bottles: 'card', door: 'set', pipe: 'set', vent: 'set',
  bin: 'set', books: 'set', cabinet: 'set', papers: 'set', cushion: 'set', lampPost: 'set', fence: 'set', machine: 'set', register: 'set', jar: 'card',
  bucket: 'set', broom: 'set', tree: 'set', bush: 'set', rock: 'set', awning: 'set', balls: 'set', clutter: 'set', card: 'card',
};
export const tierOf = (o: {kind: PropKind; tier?: Tier}): Tier => o.tier ?? PROP_TIER[o.kind] ?? 'set';
/** goods inside shelves / cases / on counters: cards unless the prop is a hero (the camera studies it) or goodsMode says so */
const goodsMode = (o: PropSpec): GoodsMode => o.goodsMode ?? (o.tier === 'hero' ? '3d' : 'card');
/** one prop. p = floor position (y = height of the surface it stands on), ry = yaw (rad), s = uniform scale. Extra keys per kind. */
export type PropSpec = {kind: PropKind; p: V3; ry?: number; s?: number; seed?: number; tier?: Tier; [k: string]: any};

const WOOD: Surf = {k: 'planks', color: '#b07a46', n: 3, tile: 0.6};
const WOOD_D: Surf = {k: 'planks', color: '#7a4a2c', n: 4, tile: 0.8};
const pick = <T,>(a: T[], r: () => number) => a[Math.floor(r() * a.length) % a.length];
const GOODS_COL = ['#d94a3a', '#2f7fbf', '#e8b23a', '#3f9a5a', '#8a4fb0', '#e07a2e', '#2aa3a8', '#c23a6a', '#f2e6c8'];

// ---------------------------------------------------------------- builders (local space: y up, front = +z)
type B = (o: PropSpec, r: () => number) => Part[];
type GoodsOpts = {kinds?: string[]; full?: number; h?: number; scale?: number; mode?: GoodsMode; words?: string[]};
const PLUSH_COL = ['#f6e27a', '#f6e27a', '#f2c9a0', '#ffffff'];
/** card goods: rows of 2-4 facings of the same item, each a flat card standing near the shelf front */
const cardGoods = (w: number, d: number, y: number, r: () => number, o: GoodsOpts): Part[] => {
  const out: Part[] = [], kinds = (o.kinds ?? ['bag', 'box', 'cup', 'bottle', 'bar', 'tin', 'plush', 'jar']).filter((k) => k in CARD_SHAPE) as CardKind[], hmax = o.h ?? 0.3;
  let x = -w / 2 + 0.02, row = 0;
  while (x < w / 2 - 0.05) {
    if (r() > (o.full ?? 0.92)) { x += 0.05 + r() * 0.06; continue; }
    const kind = pick(kinds, r), {aspect, h} = CARD_SHAPE[kind], ch = Math.min(hmax, h * (0.92 + r() * 0.16)), cw = ch * aspect;
    const card: Surf = {card: {kind, color: kind === 'plush' ? pick(PLUSH_COL, r) : pick(CARD_COL, r), word: o.words ? pick(o.words, r) : undefined}};
    const n = 2 + Math.floor(r() * 3), stack = kind === 'cup' && hmax > ch * 2.1 ? 2 : 1;
    for (let i = 0; i < n && x + cw * (i + 1) < w / 2; i++) for (let j = 0; j < stack; j++)
      out.push({g: at(plane(cw, ch), [x + cw * (i + 0.5) + i * 0.008, y + ch / 2 + j * ch * 0.98, -d / 2 + Math.min(d * 0.55, 0.12) + ((row + i) % 2) * 0.006]), s: card, noShadow: true});
    x += cw * n + 0.008 * n + 0.012; row++;
  }
  return out;
};
const goods = (w: number, d: number, y: number, r: () => number, o: GoodsOpts = {}): Part[] => {
  if ((o.mode ?? 'card') === 'card') return cardGoods(w, d, y, r, o);
  const out: Part[] = [], kinds = (o.kinds ?? ['box', 'can', 'bottle', 'jar']).filter((k) => ['box', 'can', 'bottle', 'jar'].includes(k)), hmax = o.h ?? 0.3; let x = -w / 2 + 0.02;
  if (!kinds.length) kinds.push('box', 'can', 'bottle', 'jar');
  while (x < w / 2 - 0.05) {
    if (r() > (o.full ?? 0.92)) { x += 0.06 + r() * 0.08; continue; }
    const k = pick(kinds, r), lab = Math.floor(r() * 8), col = pick(GOODS_COL, r);
    if (k === 'box') { const bw = 0.1 + r() * 0.12, bh = Math.min(hmax, 0.14 + r() * 0.16), bd = Math.min(d * 0.8, 0.08 + r() * 0.1);
      const n = 1 + Math.floor(r() * 2); for (let i = 0; i < n && x + bw * (i + 1) < w / 2; i++) out.push({g: at(rbox(bw * 0.96, bh, bd, 0.008), [x + bw * (i + 0.5), y + bh / 2, -d / 2 + bd / 2 + 0.02]), s: {label: lab}}); x += bw * n + 0.01; }
    else if (k === 'can') { const cr = 0.035 + r() * 0.012, ch = Math.min(hmax, 0.09 + r() * 0.06), n = 2 + Math.floor(r() * 3);
      for (let i = 0; i < n && x + cr * 2 * (i + 1) < w / 2; i++) for (let j = 0; j < (d > 0.25 ? 2 : 1); j++) out.push({g: at(cyl(cr, cr, ch, 14), [x + cr * (2 * i + 1), y + ch / 2, -d / 2 + cr + 0.02 + j * cr * 2.2]), s: {label: lab}}); x += cr * 2 * n + 0.012; }
    else if (k === 'bottle') { const br = 0.028 + r() * 0.012, bh = Math.min(hmax + 0.05, 0.2 + r() * 0.12), n = 2 + Math.floor(r() * 3);
      const g = lathe([[0.001, 0], [br, 0.004], [br, bh * 0.58], [br * 0.42, bh * 0.78], [br * 0.36, bh * 0.98], [0.001, bh]], 12);
      for (let i = 0; i < n && x + br * 2.3 * (i + 1) < w / 2; i++) { out.push({g: at(g, [x + br * 2.3 * (i + 0.5), y, -d / 2 + br + 0.03]), s: {k: 'paint', color: col, gloss: 1.2}}); out.push({g: at(cyl(br * 0.4, br * 0.4, 0.02, 8), [x + br * 2.3 * (i + 0.5), y + bh, -d / 2 + br + 0.03]), s: '#d8d0c0'}); }
      x += br * 2.3 * n + 0.012; }
    else { const jr = 0.045 + r() * 0.015, jh = Math.min(hmax, 0.1 + r() * 0.06), n = 1 + Math.floor(r() * 3);
      for (let i = 0; i < n && x + jr * 2.2 * (i + 1) < w / 2; i++) { const cx = x + jr * 2.2 * (i + 0.5), cz = -d / 2 + jr + 0.03; out.push({g: at(cyl(jr, jr, jh, 16), [cx, y + jh / 2, cz]), s: {glass: '#cfe8ea', opacity: 0.45}}); out.push({g: at(cyl(jr * 0.85, jr * 0.85, jh * 0.7, 12), [cx, y + jh * 0.36, cz]), s: col}); out.push({g: at(cyl(jr * 1.02, jr * 1.02, 0.025, 16), [cx, y + jh + 0.012, cz]), s: {k: 'paint', color: '#c9a040', gloss: 1}}); }
      x += jr * 2.2 * n + 0.012; }
  }
  return out;
};
/** goods at a size multiplier: the reference reads shelves as a few big bold packs, not many small ones (scale 1.5-2 for hero shelves) */
const goodsS = (w: number, d: number, y: number, r: () => number, o: GoodsOpts = {}): Part[] => {
  const sc = o.scale ?? 1;
  if (sc === 1) return goods(w, d, y, r, o);
  return goods(w / sc, d / sc, 0, r, {...o, h: (o.h ?? 0.3) / sc}).map((q) => ({...q, g: q.g.scale(sc, sc, sc).translate(0, y, 0)}));
};
const crate = (w: number, h: number, d: number, p: V3, wood: Surf = WOOD): Part[] => {
  const out: Part[] = [{g: block(w, h, d, p, 0.012), s: wood}], t = 0.035;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) out.push({g: at(rbox(t, h + 0.004, t, 0.008), [p[0] + sx * (w / 2 - t / 2 + 0.004), p[1] + h / 2, p[2] + sz * (d / 2 - t / 2 + 0.004)]), s: WOOD_D});
  for (const y of [0.18, 0.82]) out.push({g: at(rbox(w + 0.01, 0.04, d + 0.01, 0.01), [p[0], p[1] + h * y, p[2]]), s: WOOD_D});
  return out;
};
const B: Record<PropKind, B> = {
  crate: (o) => crate(o.w ?? 0.55, o.h ?? 0.45, o.d ?? 0.45, [0, 0, 0], o.surf),
  crates: (o, r) => { const out: Part[] = [], n = o.n ?? 5; let k = 0;
    for (let lv = 0; lv < 3 && k < n; lv++) for (let i = 0; i < 3 - lv && k < n; i++, k++) { const s = 0.5 + r() * 0.1; out.push(...crate(s, s * 0.8, s * 0.85, [(i - (2 - lv) / 2) * 0.58 + (r() - 0.5) * 0.06, lv * 0.43, (r() - 0.5) * 0.08], o.surf)); }
    return out; },
  barrel: (o) => { const h = o.h ?? 0.9, rr = o.r ?? 0.3, sv = {k: 'planks', color: o.color ?? '#9a6234', n: 2, tile: 0.4, vertical: true} as Surf;
    const g = lathe([[0.001, 0], [rr * 0.86, 0], [rr, h * 0.5], [rr * 0.86, h], [0.001, h]], 22), out: Part[] = [{g: at(g), s: sv}];
    for (const y of [0.12, 0.36, 0.64, 0.88]) { const ry = rr * (0.86 + 0.14 * Math.sin(Math.PI * y)) + 0.008; out.push({g: at(cyl(ry, ry, 0.035, 22, true), [0, h * y, 0]), s: {k: 'metal', color: '#4a4650', n: 1}}); }
    return out; },
  sack: (o) => [{g: at(lathe([[0.001, 0], [0.24, 0.02], [0.28, 0.25], [0.22, 0.48], [0.1, 0.56], [0.02, 0.6]], 14), [0, 0, 0], [0, 0, 0], [1, 1, 0.8]), s: {k: 'fabric', color: o.color ?? '#cfb27c'}},
    {g: at(cyl(0.06, 0.08, 0.05, 10), [0, 0.6, 0]), s: '#8a6a40'}],
  shelf: (o, r) => { const w = o.w ?? 1.6, h = o.h ?? 2.0, d = o.d ?? 0.4, n = o.levels ?? 5, sv: Surf = o.surf ?? {k: 'planks', color: '#8a5a34', n: 4, tile: 1}, out: Part[] = [];
    out.push({g: block(0.05, h, d, [-w / 2 + 0.025, 0, 0], 0.01), s: sv}, {g: block(0.05, h, d, [w / 2 - 0.025, 0, 0], 0.01), s: sv}, {g: block(w, h, 0.03, [0, 0, -d / 2 + 0.015], 0.005), s: o.back ?? sv});
    out.push({g: block(w + 0.06, 0.06, d + 0.04, [0, h, 0.01], 0.015), s: sv});
    for (let i = 0; i < n; i++) { const y = 0.08 + i * (h - 0.12) / n; out.push({g: block(w - 0.1, 0.035, d, [0, y, 0], 0.008), s: sv});
      if (o.goods !== false) out.push(...goodsS(w - 0.12, d, y + 0.035, r, {kinds: o.kinds, full: o.full, h: (h - 0.12) / n - 0.08, scale: o.goodsScale, mode: goodsMode(o), words: o.words})); }
    return out; },
  goods: (o, r) => goods(o.w ?? 1, o.d ?? 0.3, 0, r, {kinds: o.kinds, full: o.full, h: o.h, words: o.words, mode: o.goodsMode ?? (tierOf(o) === 'card' ? 'card' : '3d')}),
  card: (o) => { // one flat illustrated item (any CardKind) standing at p, facing +z: plush on a counter, a bag on a stool, a tin on a shelf
    const c: CardOpts = o.card ?? {kind: 'box'}, ch = o.h ?? CARD_SHAPE[c.kind].h * 1.6, cw = ch * CARD_SHAPE[c.kind].aspect;
    return [{g: at(plane(cw, ch), [0, ch / 2, 0]), s: {card: c, bright: o.bright}, noShadow: true}]; },
  counter: (o, r) => { const w = o.w ?? 2.2, h = o.h ?? 1.0, d = o.d ?? 0.6, out: Part[] = [], front: Surf = o.front ?? {k: 'wainscot', color: '#7a3b22', n: 3, tile: 1.2};
    if (o.glass) { // glass display case: frame + base + glass + goods on two levels + a warm light strip under the top
      out.push({g: block(w, 0.35, d, [0, 0, 0], 0.02), s: o.front ?? {k: 'planks', color: '#6a3a24', n: 8, tile: 1, vertical: true}}, {g: block(w + 0.04, 0.05, d + 0.04, [0, h - 0.05, 0], 0.015), s: o.top ?? '#4a2a1a'});
      out.push({g: at(rbox(w - 0.1, 0.02, 0.04, 0.008), [0, h - 0.07, d / 2 - 0.08]), s: {glow: o.light ?? '#ffe2a8', I: 1.8}, noShadow: true});
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) out.push({g: block(0.04, h - 0.4, 0.04, [sx * (w / 2 - 0.02), 0.35, sz * (d / 2 - 0.02)], 0.01), s: '#c9a040'});
      out.push({g: at(plane(w - 0.04, h - 0.42), [0, 0.35 + (h - 0.42) / 2, d / 2 - 0.01]), s: {glass: '#eef8fa', opacity: 0.06}, noShadow: true});
      out.push({g: block(w - 0.06, 0.02, d - 0.06, [0, 0.66, 0], 0.005), s: {glass: '#dff3f6', opacity: 0.2}});
      out.push(...goodsS(w - 0.1, d - 0.1, 0.35, r, {kinds: o.kinds ?? (goodsMode(o) === 'card' ? ['bag', 'tin', 'box', 'bag'] : ['box', 'can', 'jar']), h: 0.26, scale: o.goodsScale, mode: goodsMode(o), words: o.words}).map((q) => ({...q, g: q.g.translate(0, 0, 0.05)})));
      out.push(...goodsS(w - 0.1, d - 0.1, 0.68, r, {kinds: o.kinds ?? (goodsMode(o) === 'card' ? ['plush', 'bar', 'cup', 'jar'] : ['box', 'bottle', 'jar']), h: 0.24, scale: o.goodsScale, mode: goodsMode(o), words: o.words}).map((q) => ({...q, g: q.g.translate(0, 0, 0.05)})));
    } else {
      out.push({g: block(w, h - 0.06, d, [0, 0, 0], 0.02), s: front}, {g: block(w + 0.1, 0.06, d + 0.08, [0, h - 0.06, 0.02], 0.02), s: o.top ?? {k: 'planks', color: '#5a2e1c', n: 2, tile: 1}});
      out.push({g: block(w - 0.04, 0.08, d - 0.04, [0, 0, 0.03], 0.01), s: shade('#7a3b22', 0.6)});
    }
    if (o.onTop !== false) out.push(...goods(w * 0.5, d * 0.6, h, r, {kinds: goodsMode(o) === 'card' ? ['bar', 'tin', 'jar'] : ['box', 'jar'], full: 0.5, h: 0.22, mode: goodsMode(o)}).map((q) => ({...q, g: q.g.translate(w * 0.2, 0, 0)})));
    return out; },
  table: (o) => { const w = o.w ?? 1.2, d = o.d ?? 0.7, h = o.h ?? 0.76, sv: Surf = o.surf ?? WOOD, out: Part[] = [{g: block(w, 0.05, d, [0, h - 0.05, 0], 0.015), s: sv}];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) out.push({g: block(0.06, h - 0.05, 0.06, [sx * (w / 2 - 0.07), 0, sz * (d / 2 - 0.07)], 0.012), s: WOOD_D});
    out.push({g: block(w - 0.14, 0.07, 0.025, [0, h - 0.12, d / 2 - 0.08]), s: WOOD_D}, {g: block(w - 0.14, 0.07, 0.025, [0, h - 0.12, -d / 2 + 0.08]), s: WOOD_D});
    return out; },
  stool: (o) => { const h = o.h ?? 0.68, out: Part[] = [{g: at(cyl(0.2, 0.2, 0.08, 20), [0, h, 0]), s: {k: 'paint', color: o.color ?? '#c8302a', gloss: 1.1}},
    {g: at(cyl(0.035, 0.035, h - 0.04, 10), [0, (h - 0.04) / 2, 0]), s: {k: 'metal', color: '#b8bcc4', n: 1, gloss: 1.5}}, {g: at(cyl(0.18, 0.2, 0.04, 20), [0, 0.02, 0]), s: '#3a3640'}];
    out.push({g: at(new THREE.TorusGeometry(0.14, 0.012, 6, 20), [0, h * 0.35, 0], [Math.PI / 2, 0, 0]), s: {k: 'metal', color: '#b8bcc4', n: 1, gloss: 1.5}});
    return out; },
  chair: (o) => { const sv: Surf = o.surf ?? WOOD, out: Part[] = [{g: block(0.44, 0.05, 0.42, [0, 0.44, 0], 0.012), s: sv}, {g: block(0.44, 0.42, 0.04, [0, 0.49, -0.19], 0.015), s: sv}];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) out.push({g: block(0.04, 0.44, 0.04, [sx * 0.19, 0, sz * 0.18], 0.01), s: WOOD_D}); return out; },
  bench: (o) => { const w = o.w ?? 1.6, out: Part[] = []; for (let i = 0; i < 3; i++) out.push({g: block(w, 0.035, 0.12, [0, 0.43, -0.14 + i * 0.14], 0.01), s: WOOD});
    for (let i = 0; i < 2; i++) out.push({g: block(w, 0.1, 0.03, [0, 0.58 + i * 0.16, -0.24], 0.01), s: WOOD});
    for (const sx of [-1, 1]) { out.push({g: block(0.05, 0.43, 0.42, [sx * (w / 2 - 0.12), 0, 0], 0.01), s: {k: 'metal', color: '#33303a', n: 1}}); out.push({g: block(0.05, 0.4, 0.04, [sx * (w / 2 - 0.12), 0.45, -0.24], 0.01), s: {k: 'metal', color: '#33303a', n: 1}}); }
    return out; },
  plant: (o, r) => {
    const out: Part[] = [
      {g: at(lathe([[0.001, 0], [0.14, 0], [0.18, 0.28], [0.20, 0.33], [0.175, 0.33], [0.165, 0.28], [0.001, 0.28]], 16)), s: {k: 'paint', color: o.pot ?? '#c0643a'}},
      // Soil bed anchored inside the planter rim
      {g: at(cyl(0.165, 0.155, 0.05, 14), [0, 0.285, 0]), s: {k: 'paint', color: '#3b281c'}},
    ];
    const h = o.h ?? 0.85, n = o.leaves ?? 9;
    // Central woody trunk + branched stems rooted in the soil (y = 0.26)
    const trunkH = h * 0.42;
    out.push({g: at(cyl(0.022, 0.036, trunkH, 10), [0, 0.26 + trunkH * 0.5, 0]), s: {k: 'planks', color: '#5c3c24', n: 2, tile: 0.4}});
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + (r() - 0.5) * 0.22;
      const tier = i % 3;
      const stemBaseY = 0.27 + trunkH * (0.38 + tier * 0.26);
      const reach = 0.14 + tier * 0.06 + r() * 0.05;
      const tipY = stemBaseY + h * (0.20 + tier * 0.10);
      const tx = Math.cos(a) * reach, tz = Math.sin(a) * reach;
      // Physical stem connecting trunk to leaf base
      out.push({g: tube([0, stemBaseY, 0], [tx, tipY, tz], 0.011), s: {k: 'paint', color: '#3a6632'}});
      // Leaf frond directly attached at stem tip (zero air gap)
      out.push({
        g: at(ball(1, 10), [tx * 1.18, tipY + 0.04, tz * 1.18], [0.42 * Math.sin(a), a, -0.42 * Math.cos(a)], [0.085, 0.16 + r() * 0.05, 0.04]),
        s: {k: 'paint', color: shade(o.color ?? '#428e46', 0.84 + r() * 0.28)},
      });
    }
    return out;
  },
  sign: (o) => { const w = o.w ?? 1.6, h = o.h ?? 0.5, out: Part[] = [{g: at(rbox(w, h, 0.06, 0.02), [0, h / 2, 0]), s: o.frame ?? '#4a2e22'}, {g: at(plane(w - 0.04, h - 0.04), [0, h / 2, 0.031]), s: {sign: {w: 1024, h: Math.round(1024 * h / w), ...o.art}}, noShadow: true}];
    if (o.hang) for (const sx of [-1, 1]) out.push({g: tube([sx * w * 0.35, h, 0], [sx * w * 0.35, h + o.hang, 0], 0.008), s: '#2a2430'});
    if (o.post) out.push({g: tube([0, -o.post, 0], [0, 0, 0], 0.04), s: '#3a3640'});
    return out; },
  poster: (o) => { const w = o.w ?? 0.6, h = o.h ?? 0.85; return [{g: at(rbox(w, h, 0.012, 0.004), [0, h / 2, 0.006]), s: '#f2ecdc'}, {g: at(plane(w - 0.03, h - 0.03), [0, h / 2, 0.0125]), s: {sign: {w: 512, h: Math.round(512 * h / w), bg: o.bg ?? '#e8d6a8', border: o.border ?? '#c8432a', lines: o.lines ?? [['WANTED', 2, '#2a2430']], ...o.art}}, noShadow: true}]; },
  frame: (o) => { const w = o.w ?? 0.5, h = o.h ?? 0.4; return [{g: at(rbox(w, h, 0.04, 0.012), [0, h / 2, 0.02]), s: {k: 'planks', color: o.color ?? '#c9a040', n: 2, tile: 0.3}}, {g: at(plane(w - 0.08, h - 0.08), [0, h / 2, 0.041]), s: {view: o.view ?? 'day', bright: 0.85}}]; },
  clock: (o) => [{g: at(cyl(o.r ?? 0.2, o.r ?? 0.2, 0.05, 28), [0, 0, 0.025], [Math.PI / 2, 0, 0]), s: '#4a2e22'}, {g: at(cyl((o.r ?? 0.2) * 0.86, (o.r ?? 0.2) * 0.86, 0.01, 28), [0, 0, 0.055], [Math.PI / 2, 0, 0]), s: '#f6efdc'},
    {g: at(rbox(0.012, (o.r ?? 0.2) * 0.6, 0.008, 0.003), [0, (o.r ?? 0.2) * 0.26, 0.062]), s: '#2a2430'}, {g: at(rbox(0.012, (o.r ?? 0.2) * 0.45, 0.008, 0.003), [(o.r ?? 0.2) * 0.18, 0.02, 0.064], [0, 0, -1.6]), s: '#2a2430'}],
  rug: (o) => [{g: at(rbox(o.w ?? 2, 0.012, o.d ?? 1.3, 0.005), [0, 0.006, 0]), s: o.surf ?? {k: 'carpet', color: '#7a2a2a', color2: '#e0b050', motif: 'floral', tile: 0.8}}],
  box: (o) => [{g: block(o.w ?? 0.45, o.h ?? 0.35, o.d ?? 0.35, [0, 0, 0], 0.01), s: o.surf ?? {k: 'paint', color: '#c8a26a'}}, {g: block((o.w ?? 0.45) + 0.004, 0.05, (o.d ?? 0.35) * 0.3, [0, (o.h ?? 0.35) - 0.045, 0], 0.004), s: '#d8c49a'}],
  boxes: (o, r) => { const out: Part[] = []; for (let i = 0; i < (o.n ?? 4); i++) { const w = 0.3 + r() * 0.25, h = 0.22 + r() * 0.2, d = 0.25 + r() * 0.2, y = i > 1 ? 0.35 : 0;
    out.push(...B.box({kind: 'box', p: [0, 0, 0], w, h, d, surf: {k: 'paint', color: shade('#c8a26a', 0.85 + r() * 0.3)}}, r).map((q) => ({...q, g: q.g.applyMatrix4(new THREE.Matrix4().makeRotationY((r() - 0.5) * 0.6).setPosition((i % 2 - 0.5) * 0.45 + (r() - 0.5) * 0.1, y, (r() - 0.5) * 0.2))}))); }
    return out; },
  bottles: (o, r) => goods(o.w ?? 0.4, 0.15, 0, r, {kinds: ['bottle'], full: 1}),
  door: (o) => { const w = o.w ?? 0.95, h = o.h ?? 2.1, sv: Surf = o.surf ?? {k: 'wainscot', color: o.color ?? '#6a3a24', n: 2, tile: w}, out: Part[] = [{g: block(w, h, 0.06, [0, 0, 0], 0.012), s: sv}];
    out.push({g: at(ball(0.035, 10), [w / 2 - 0.1, 1.0, 0.06]), s: {k: 'paint', color: '#d8b040', gloss: 1.4}});
    if (o.window) out.push({g: at(plane(w * 0.6, h * 0.25), [0, h * 0.74, 0.032]), s: {view: o.window, bright: 0.9}});
    return out; },
  pipe: (o) => { const a: V3 = o.a ?? [0, 0, 0], b: V3 = o.b ?? [0, 2, 0], rr = o.r ?? 0.04, out: Part[] = [{g: tube(a, b, rr), s: {k: 'metal', color: o.color ?? '#7a7f88', n: 1, gloss: 1}}];
    for (const t of [0.1, 0.5, 0.9]) out.push({g: tube([a[0] + (b[0] - a[0]) * t - 0.001, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], [a[0] + (b[0] - a[0]) * (t + 0.02), a[1] + (b[1] - a[1]) * (t + 0.02), a[2] + (b[2] - a[2]) * (t + 0.02)], rr * 1.35), s: '#4a4650'});
    return out; },
  vent: (o) => { const w = o.w ?? 0.9, h = o.h ?? 0.6, out: Part[] = [{g: block(w, h, 0.5, [0, 0, 0], 0.03), s: {k: 'metal', color: '#c8ccd0', n: 2}}];
    for (let i = 0; i < 6; i++) out.push({g: block(w * 0.8, 0.02, 0.02, [0, h * 0.15 + i * h * 0.12, 0.25], 0.005), s: '#5a5e66'}); return out; },
  bin: (o) => [{g: at(lathe([[0.001, 0], [0.2, 0], [0.24, 0.7], [0.001, 0.7]], 18)), s: {k: 'corrugated', color: o.color ?? '#6f7a84'}}, {g: at(lathe([[0.001, 0.7], [0.26, 0.7], [0.24, 0.78], [0.001, 0.82]], 18)), s: {k: 'metal', color: '#7f8a94', n: 1}}],
  books: (o, r) => { const out: Part[] = []; let x = -(o.w ?? 0.6) / 2; while (x < (o.w ?? 0.6) / 2 - 0.03) { const t = 0.025 + r() * 0.03, h = 0.18 + r() * 0.08, lean = r() < 0.1 ? 0.25 : 0;
    out.push({g: at(rbox(t, h, 0.16, 0.004), [x + t / 2, h / 2, 0], [0, 0, lean]), s: {k: 'paint', color: pick(GOODS_COL, r)}}); x += t + 0.003; } return out; },
  cabinet: (o) => { const w = o.w ?? 0.9, h = o.h ?? 1.0, d = o.d ?? 0.5, sv: Surf = o.surf ?? {k: 'wainscot', color: o.color ?? '#7a4a2c', n: 2, tile: w}, out: Part[] = [{g: block(w, h, d, [0, 0, 0], 0.02), s: sv}, {g: block(w + 0.04, 0.04, d + 0.04, [0, h, 0], 0.012), s: WOOD_D}];
    for (const sx of [-1, 1]) out.push({g: at(ball(0.022, 8), [sx * 0.06, h * 0.7, d / 2 + 0.01]), s: {k: 'paint', color: '#d8b040', gloss: 1.4}}); return out; },
  papers: (o, r) => { const out: Part[] = []; for (let i = 0; i < (o.n ?? 6); i++) out.push({g: at(rbox(0.21, 0.004, 0.297, 0.001), [(r() - 0.5) * 0.3, 0.002 + i * 0.004, (r() - 0.5) * 0.2], [0, (r() - 0.5) * 0.8, 0]), s: '#f4efe2', noShadow: true}); return out; },
  cushion: (o) => [{g: at(ball(1, 14), [0, 0.08, 0], [0, 0, 0], [0.22, 0.08, 0.22]), s: {k: 'fabric', color: o.color ?? '#c8432a', motif: 'check', n: 4}}],
  lampPost: (o) => { const h = o.h ?? 3.2; return [{g: at(cyl(0.05, 0.08, h, 12), [0, h / 2, 0]), s: {k: 'metal', color: '#2e3a3a', n: 1}}, {g: at(cyl(0.14, 0.14, 0.1, 12), [0, 0.05, 0]), s: '#2e3a3a'},
    {g: at(lathe([[0.02, 0], [0.16, 0.05], [0.18, 0.3], [0.05, 0.42], [0.001, 0.46]], 8), [0, h, 0]), s: {k: 'metal', color: '#2e3a3a', n: 1}}, {g: at(cyl(0.12, 0.13, 0.24, 8), [0, h + 0.17, 0]), s: {glow: o.glow ?? '#ffd08a', I: 2.2}, noShadow: true}]; },
  fence: (o) => { const w = o.w ?? 3, h = o.h ?? 1.0, out: Part[] = [], n = Math.round(w / 0.16); for (let i = 0; i <= n; i++) out.push({g: block(0.09, h * (0.9 + (i % 2) * 0.05), 0.03, [-w / 2 + i * w / n, 0, 0], 0.01), s: o.surf ?? {k: 'paint', color: '#efe6d2'}});
    for (const y of [0.25, 0.75]) out.push({g: block(w + 0.1, 0.07, 0.03, [0, h * y, -0.03], 0.01), s: o.surf ?? {k: 'paint', color: '#efe6d2'}}); return out; },
  machine: (o) => { // arcade / pachinko / vending cabinet: chunky body, glowing screen, buttons, top sign
    const w = o.w ?? 0.7, h = o.h ?? 1.9, d = o.d ?? 0.55, body: Surf = {k: 'metal', color: o.color ?? '#2a2f3a', n: 1, gloss: 1}, out: Part[] = [{g: block(w, h, d, [0, 0, 0], 0.04), s: body}];
    out.push({g: at(rbox(w * 0.82, h * 0.42, 0.05, 0.03), [0, h * 0.62, d / 2]), s: o.bezel ?? {k: 'paint', color: '#e8d6a8', gloss: 1}});
    out.push({g: at(plane(w * 0.7, h * 0.34), [0, h * 0.62, d / 2 + 0.03]), s: {view: o.screen ?? 'neon', bright: 1.4}, noShadow: true});
    out.push({g: block(w * 0.9, 0.08, 0.25, [0, h * 0.36, d / 2 + 0.08], 0.03), s: body});
    for (let i = 0; i < 3; i++) out.push({g: at(ball(0.03, 10), [(i - 1) * 0.12, h * 0.36 + 0.09, d / 2 + 0.12]), s: {glow: ['#ff4a4a', '#ffd84a', '#4ad8ff'][i], I: 1.8}, noShadow: true});
    out.push({g: block(w, h * 0.09, d * 0.9, [0, h, 0], 0.03), s: {glow: o.lamp ?? '#ff5a5a', I: 1.5}});
    return out; },
  register: () => [{g: block(0.42, 0.18, 0.36, [0, 0, 0], 0.03), s: {k: 'metal', color: '#b8b0a0', n: 1, gloss: 1}}, {g: at(rbox(0.38, 0.16, 0.08, 0.02), [0, 0.28, -0.08], [-0.4, 0, 0]), s: {k: 'metal', color: '#b8b0a0', n: 1, gloss: 1}},
    {g: at(plane(0.3, 0.1), [0, 0.3, -0.04], [-0.4, 0, 0]), s: {glow: '#7dffb0', I: 1.2}, noShadow: true}],
  jar: (o) => tierOf(o) === 'card' ? B.card({...o, card: {kind: 'jar', color: o.color}, h: (o.h ?? 0.24) * 1.1}, rng(1)) : [{g: at(cyl(o.r ?? 0.1, o.r ?? 0.1, o.h ?? 0.24, 18), [0, (o.h ?? 0.24) / 2, 0]), s: {glass: '#cfe8ea', opacity: 0.4}}, {g: at(cyl((o.r ?? 0.1) * 0.85, (o.r ?? 0.1) * 0.85, (o.h ?? 0.24) * 0.6, 14), [0, (o.h ?? 0.24) * 0.3, 0]), s: o.color ?? '#e8b23a'},
    {g: at(cyl((o.r ?? 0.1) * 1.04, (o.r ?? 0.1) * 1.04, 0.04, 18), [0, (o.h ?? 0.24) + 0.02, 0]), s: {k: 'paint', color: '#c9a040', gloss: 1}}],
  bucket: (o) => [{g: at(lathe([[0.001, 0], [0.13, 0], [0.16, 0.28], [0.15, 0.28], [0.12, 0.02], [0.001, 0.02]], 16)), s: {k: 'metal', color: o.color ?? '#9aa2aa', n: 1, gloss: 1}}],
  broom: () => [{g: tube([0, 0.2, 0], [0.05, 1.4, -0.25], 0.015), s: WOOD}, {g: at(lathe([[0.02, 0.2], [0.12, 0.05], [0.14, 0], [0.001, 0]], 10), [0, 0, 0], [0, 0, 0], [1, 1, 0.4]), s: {k: 'fabric', color: '#d8b060'}}],
  tree: (o, r) => { const h = o.h ?? 3.2, out: Part[] = [{g: at(cyl(0.08, 0.14, h * 0.55, 10), [0, h * 0.27, 0]), s: {k: 'planks', color: '#6a4a30', vertical: true, n: 3, tile: 0.6}}];
    for (let i = 0; i < 6; i++) { const a = r() * 6.283, rr = h * (0.18 + r() * 0.1); out.push({g: at(ball(1, 12), [Math.sin(a) * h * 0.12, h * (0.62 + r() * 0.22), Math.cos(a) * h * 0.12], [0, 0, 0], [rr, rr * 0.85, rr]), s: {k: 'grass', color: shade(o.color ?? '#4f9a46', 0.85 + r() * 0.3), tile: 1}}); }
    return out; },
  bush: (o, r) => { const out: Part[] = []; for (let i = 0; i < 4; i++) { const rr = (o.r ?? 0.45) * (0.6 + r() * 0.5); out.push({g: at(ball(1, 12), [(r() - 0.5) * (o.r ?? 0.45) * 1.4, rr * 0.7, (r() - 0.5) * (o.r ?? 0.45)], [0, 0, 0], [rr, rr * 0.8, rr]), s: {k: 'grass', color: shade(o.color ?? '#4f9a46', 0.85 + r() * 0.3), tile: 0.8}}); } return out; },
  rock: (o, r) => [{g: at(new THREE.DodecahedronGeometry(1, 0), [0, (o.r ?? 0.3) * 0.5, 0], [r(), r(), r()], [o.r ?? 0.3, (o.r ?? 0.3) * 0.7, (o.r ?? 0.3) * 0.9]), s: {k: 'stones', color: o.color ?? '#9a96a2', tile: 0.8}}],
  awning: (o) => { const w = o.w ?? 2.4, dp = o.d ?? 0.9, out: Part[] = [], n = Math.round(w / 0.3);
    for (let i = 0; i < n; i++) out.push({g: at(plane(w / n, Math.hypot(dp, 0.5)), [-w / 2 + (i + 0.5) * w / n, -0.25, dp / 2], [-Math.atan2(dp, 0.5), 0, 0]), s: {k: 'fabric', color: i % 2 ? (o.c2 ?? '#f2ecdc') : (o.color ?? '#c8432a'), side: 'double'}});
    return out; },
  balls: (o, r) => { // scattered small spheres (pachinko balls, marbles, coins with color + r): denser near the centre
    const out: Part[] = [], rr = o.r ?? 0.018, sv: Surf = {k: 'metal', color: o.color ?? '#d8dce4', n: 1, gloss: 1.5};
    for (let i = 0; i < (o.n ?? 30); i++) { const a = r() * 6.283, dd = Math.pow(r(), 1.6); out.push({g: at(ball(rr, 10), [Math.cos(a) * dd * (o.w ?? 1.5) / 2, rr, Math.sin(a) * dd * (o.d ?? 1.5) / 2]), s: sv, noShadow: true}); }
    return out; },
  clutter: (o, r) => { // seeded floor / surface litter inside w x d: small boxes, papers, cans, bottles, a bucket
    const out: Part[] = [], w = o.w ?? 2, d = o.d ?? 2, n = o.n ?? 10, kinds = o.kinds ?? ['box', 'papers', 'can', 'bottle', 'bucket', 'books'];
    for (let i = 0; i < n; i++) { const k = pick(kinds, r), x = (r() - 0.5) * w, z = (r() - 0.5) * d, ry = r() * 6.283, sub = rng(Math.floor(r() * 1e6));
      const parts = k === 'can' ? [{g: at(cyl(0.035, 0.035, 0.11, 12), [0, 0.055, 0]), s: {label: Math.floor(r() * 8)}} as Part] : k === 'bottle' ? goods(0.1, 0.1, 0, sub, {kinds: ['bottle'], full: 1}).slice(0, 2)
        : B[k as PropKind]({kind: k as PropKind, p: [0, 0, 0], w: k === 'box' ? 0.25 + r() * 0.2 : undefined, h: k === 'box' ? 0.18 + r() * 0.15 : undefined, d: k === 'box' ? 0.2 + r() * 0.15 : undefined, n: 3}, sub);
      const mtx = new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z); for (const q of parts) out.push({...q, g: q.g.applyMatrix4(mtx)}); }
    return out; },
};

/** build the parts of one prop in world space (position / yaw / scale applied, world UVs computed) */
export function buildProp(o: PropSpec): Part[] {
  const r = rng(o.seed ?? Math.round(Math.abs(o.p[0] * 131 + o.p[2] * 71 + o.p[1] * 17)) + 3), b = B[o.kind];
  if (!b) throw new Error(`world/props: unknown prop kind '${o.kind}' (known: ${Object.keys(B).join(', ')})`);
  const s = o.s ?? 1, m = new THREE.Matrix4().compose(new THREE.Vector3(...o.p), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0)), new THREE.Vector3(s, s, s));
  return b(o, r).map((q) => { const g = q.g.index ? q.g.toNonIndexed() : q.g; g.applyMatrix4(m); if (!localUV(q.s)) worldUV(g, tileOf(q.s)); return {...q, g}; });
}

/** merged meshes of a list of parts: one mesh per surface (and per shadow flag) */
export function useMerged(parts: Part[]) {
  return useMemo(() => {
    const by = new Map<string, {s: Surf; gs: THREE.BufferGeometry[]; sh: boolean}>();
    for (const q of parts) { const k = JSON.stringify(q.s) + (q.noShadow ? '|n' : ''); let e = by.get(k); if (!e) { e = {s: q.s, gs: [], sh: !q.noShadow}; by.set(k, e); } e.gs.push(q.g); }
    return [...by.values()].map((e) => ({geo: merge(e.gs), mat: surfMat(e.s), sh: e.sh}));
  }, [parts]);
}
export const Merged: React.FC<{parts: Part[]}> = ({parts}) => {
  const ms = useMerged(parts);
  return <>{ms.map((m, i) => <mesh key={i} geometry={m.geo} material={m.mat} castShadow={m.sh} receiveShadow />)}</>;
};
/** static props of a set (built once) */
export const Props: React.FC<{list: PropSpec[]}> = ({list}) => {
  const parts = useMemo(() => list.flatMap(buildProp), [list]);
  return <Merged parts={parts} />;
};

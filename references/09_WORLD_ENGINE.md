# 09 WORLD ENGINE: sets as data (rooms, props, practical lights)

`studio/src/engine/world` builds a whole location from one data spec. Use it for any interior (shop, office, hall, home, cellar,
station) that is not one of the fixed kits (downtown, grocery, suburb, camp). A new location is ~60 lines of data in `set.tsx`
and renders in the real Remotion engine with the full post chain (ink, AO, bloom, lens blur, grade).

Working example: `studio/src/videos/04_prize_counter/set.tsx` (rebuild of the prize counter in "The Window That Breaks
Japan's Gambling Law", 0:18-0:26). Copy it and change the data.

## 1. Minimal set.tsx

```tsx
import React from 'react';
import * as THREE from 'three';
import type {Tod} from '../../engine/look/look';
import {Room, PeopleFX, worldSetOpts, type RoomSpec} from '../../engine/world';
import type {Stage} from './stage';

export const AUDIO: {voice: string | null; bed: string | null} = {voice: null, bed: null};
export const SET_OPTS = worldSetOpts('shop');          // light preset + world ink / AO / blur defaults
export const useSetData = () => null;

export const ROOM: RoomSpec = {
  w: 7.5, d: 6.5, h: 3.4, look: 'shop',
  floor: {k: 'carpet', color: '#6e3526', color2: '#c8963a', color3: '#4a2018', motif: 'diamond', tile: 1.4},
  walls: {k: 'paint', color: '#f1e6cf'},
  ceiling: {k: 'paint', color: '#f6eee0'},
  trim: {k: 'paint', color: '#8a5a3a'},
  openings: [{wall: 'left', x: 0.6, w: 1.2, h: 2.25, kind: 'door', view: 'day'}],
  props: [
    {kind: 'shelf', p: [-0.55, 0, -3.02], w: 2.0, h: 2.15, levels: 4, goodsScale: 1.4, full: 0.6, surf: {k: 'paint', color: '#f4ead6'}, seed: 11},   // card goods, 60 % stocked
    {kind: 'sign', p: [0.45, 2.35, -2.95], w: 3.6, h: 0.78, art: {lines: [['PRIZE COUNTER', 2.4, '#2a2430'], ['景品カウンター', 0.9, '#c8302a']], bg: '#fbf6ea', border: '#c8302a'}},
    {kind: 'counter', p: [0.3, 0, -1.35], w: 2.7, h: 1.02, glass: true, goodsScale: 1.6, seed: 5},
  ],
  lights: [
    {kind: 'tube', p: [0.45, 2.22, -2.55], size: [3.4, 0.1], pool: 0, I: 0.8},
    {kind: 'tube', p: [-0.6, 3.3, -0.6], size: [1.6, 0.1], pool: 0, I: 1.2},
  ],
};

type P = {d: null; f: number; st: Stage; cam: THREE.Vector3; vel: (THREE.Vector3 | null)[]; tod: Tod};
export const SetBefore: React.FC<P> = ({f, st}) => (<><Room spec={ROOM} f={f} /><PeopleFX people={st.people} /></>);
export const SetAfter: React.FC<P> = () => null;
```

`look.ts` for a world interior: `export const TOD: [number, Tod][] = [[0, 'indoor']];` and `export const MOOD = (_f: number) => 0;`.

## 2. Coordinates

Room-local metres. x right, y up, z toward the camera. Floor at y = 0, room centre at `spec.at` (default [0, 0, 0]).
The back wall is at z = -d/2, the front wall (z = +d/2) is left out by default (`open: ['front']`) so the camera can stand there.
Actors in `stage.ts` use the same space: keep them at least 0.4 m in front of any counter or shelf they stand behind.

## 3. RoomSpec

| key | meaning |
|---|---|
| `w, d, h` | room size (m). Shops 6-8 x 5-7 x 3-3.5 |
| `floor, walls, ceiling` | a `Surf` (see 5). `walls` may be per wall: `{back: ..., left: ...}` |
| `wainscot` | `{h, surf}` lower-wall panelling (homes, bars; not for bright shops) |
| `trim` | baseboard, crown and opening frames |
| `beams` | `{n, surf, along: 'x' or 'z'}` ceiling beams (cabins, barns) |
| `open` | walls left out (default `['front']`) |
| `openings` | `{wall, x, w, h, y?, kind: 'window' or 'door' or 'arch' or 'hole', view?, light?, frame?}`; `x` = offset from the wall centre (back wall: + = right; left wall: + = toward the back; right wall: + = toward the camera), `y` = sill height (windows default 0.9, doors 0), `view` = 'day', 'night', 'neon', 'dark', 'golden' |
| `props` | `PropSpec[]` (see 4) |
| `lights` | `Practical[]` (see 6) |
| `look` | `ROOM_LOOKS` key or a custom `RoomLook` |

## 4. Props

`{kind, p: [x, y, z], ry?, s?, seed?, ...}`. `p.y` is the surface it stands on (1.02 = on a counter top). `seed` changes the
random fill (goods, crates, clutter) without moving the prop.

Kinds: crate, crates, barrel, sack, shelf, goods, counter, table, stool, chair, bench, plant, sign, poster, frame, clock, rug,
box, boxes, bottles, door, pipe, vent, bin, books, cabinet, papers, cushion, lampPost, fence, machine, register, jar, bucket,
broom, tree, bush, rock, awning, balls, clutter, card.

Most used keys:
- `shelf`: `w, h, d, levels, goods (false = empty), kinds, words, full (0..1), goodsScale, goodsMode, surf, back`
- `counter`: `w, h, d, glass (display case), goodsScale, goodsMode, kinds, words, front, top, onTop (false = nothing on top), light`
- `card`: `card: {kind, color, color2, word}, h, bright` one flat illustrated item (a plush on the counter, a bag on a stool)
- every prop: `tier: 'hero' | 'set' | 'card'` (section 4a)

### 4a. Importance ladder: which props are 3D and which are flat cards

The reference does not model small things. Every item on a shelf, in a case or on a counter is a flat 2D card drawn like the
characters: one pure fill, a thick ink outline, one light stripe, a big word (CHIPS, NOODLE, CHOCO, COOKIES). Only the furniture
and architecture are 3D. Cards are cheap to make, never get dirty shading, and keep the frame bright.

| tier | build | use for | decide by |
|---|---|---|---|
| `hero` | full 3D, detailed goods (`goodsMode '3d'`) | the thing the story is about: an actor holds, opens, sits on or points at it; a take frames it in CU / MCU; the camera orbits it | in the beat sheet, in a takes.ts subject or PROPS entry |
| `set` | chunky simple 3D, flat paint | furniture and architecture that define the space and cast shadows: shelves, counters, tables, doors, machines, crates | bigger than ~0.5 m, or actors stand behind / beside it |
| `card` | flat 2D card, unlit, ink baked | everything small that only fills the frame: goods, bottles, jars, plush, packs, tins | smaller than ~0.5 m and nobody touches it |

Defaults by kind (`PROP_TIER`): `goods`, `bottles`, `jar`, `card` are cards. Everything else is `set`. Shelves and counters fill
with card goods unless the prop is `tier: 'hero'` or has `goodsMode: '3d'`.
Card kinds: `bag` (chips), `cup` (noodle), `box`, `bottle`, `jar`, `can`, `plush` (bear), `bar` (choco), `tin` (cookies).
Use `words` on a shelf to set the product words for the story (e.g. `['RAMEN', 'SODA']`).

Rule of thumb: at most 1-3 hero props per room, usually the one the voice-over names. If the script says "he slides the box
of chocolates across the counter", that box is `tier: 'hero'` (or a 3D `box` prop). The 40 chocolate boxes behind it are cards.
- `sign`: `w, h, frame, hang (cord length), post (pole length), art: {lines: [[text, size, colour]], bg, border, inner, glow}`
- `poster`: `w, h, lines, bg, border`; `frame`: `w, h, view`; `rug`: `w, d, surf`
- `machine`: `w, h, d, color, screen (view), lamp` (arcade, pachinko, vending)
- `clutter`: `w, d, n, kinds` seeded floor litter; `balls`: `w, d, n, r, color`

## 5. Surfaces (Surf)

- `'#hex'`: flat painted colour.
- A paint kind name: `'planks'`, `'bricks'`, `'stones'`, `'tiles'`, `'carpet'`, `'plaster'`, `'wallpaper'`, `'metal'`, `'shingles'`,
  `'cobbles'`, `'grass'`, `'concrete'`, `'fabric'`, `'paint'`, `'wainscot'`, `'corrugated'`.
- `{k, color, color2, color3, n, tile, ink, wear, seed, vertical, motif, gloss, side, tint}`: `tile` = metres per texture
  repeat, `n` = boards / bricks / tiles per repeat, `motif` (carpet / fabric) = 'diamond', 'dots', 'stripes', 'floral', 'check'.
- `{sign: SignOpts}`, `{label: n}`, `{view: 'day', bright}`, `{glow: '#hex', I}`, `{glass: '#hex', opacity}`,
  `{card: {kind, color, color2, word}, bright}` (flat illustrated item on a plane, unlit, ink baked in).

## 6. Practical lights

`{kind, p, color?, I?, dist?, shadow?, glow?, pool?, target?, size?, ry?, hang?, flicker?, shaft?}`. Kinds: pendant, bulb,
lantern, tube, neon, spot, window, sconce, screen, fire. Each one draws the fixture, a real light, a glow sprite and an
optional floor pool. A `bulb` with `glow: 0, hang: 0` is a hidden fill light (inside a display case, under a counter).
At most 1-2 practicals with `shadow: true` per room.

## 7. Light presets (ROOM_LOOKS) and worldSetOpts

| preset | use |
|---|---|
| `shop` | lit business interior: shop, counter, office, clinic, classroom. The reference default for "inside" in daytime |
| `warm` | home / bar / restaurant at day: warm practicals, cool fill |
| `day` | big daylight hall (station, warehouse with skylights) |
| `golden` | late afternoon through windows |
| `neon` | night arcade / pachinko aisle / club: dark cool room, saturated practicals |
| `night` | blue moonlit interior |
| `dim` | cellar, workshop, back room |

`worldSetOpts(look, extra)` returns SET_OPTS with the room's own lights and these measured defaults (override in `extra`):
- `ink: WORLD_INK` = `{widthNear: 4.6, widthFar: 4.0, farOpacity: 1.0, fadeNear: 16, fadeFar: 40}`
- `aoStrength: 0.3`
- `dofScale: 0.35` (lens blur runs after ink: more blur erases the world's outlines)
- `grade: WORLD_GRADE` = `{sat: [0.82, 1.3, 1.15], vig: [0.22, 0.48], black: [26/255, 14/255, 10/255]}`: shadow / mid / highlight
  saturation, vignette, ink-black colour. `SetOpts.grade` overrides `sat`, `vig` and `black` of the TOD grade for this set only.

Targets for every scene class (bright / mid / dark) are in `10_STYLE_CONTRACT.md`; check renders with `scripts/style_check.py`.

## 8. Art rules (measured against the reference, scripts/world_stats.py)

Measured on the matching reference frame after a YouTube-like encode (h264 3.5 Mbps, 1080x1920). Final demo values:

| metric | reference | first build | after the rules below |
|---|---|---|---|
| flat area % | 45 | 24 | 36 |
| texture | 14.8 | 14.1 | 13.5 |
| ink % | 2.3 | 0.6 | 2.0 |
| wide ink % | 50 | 9 | 30 |
| depth | 1.8 | 1.4 | 1.7 |
| clutter | 1060 | 1620 | 1330 |
| centre chroma (color_stats) | 8.7 | 7.0 | 7.5 |
| edge chroma | 5.9 | 7.2 | 6.3 |
| median brightness | 60 | 56 | 61 |

Rules that moved the numbers:
1. **High-key business interiors.** Shops and counters are bright cream with soft even light (`shop` preset). Dark, moody
   rooms are only for night, neon or story beats that need them.
2. **Flat walls.** Use `'paint'` walls in shops. `'plaster'` with wear and `'wainscot'` read as grime at full post; keep them for homes, bars and old buildings.
3. **Few big goods.** Shelves read as a few big, bold packs: `goodsScale` 1.4-1.8, `levels` 4, `full` 0.6. Many small
   bottles raise clutter and texture and read as noise after the encode.
4. **Big floor motif.** Carpet `tile` 1.2-1.6 m; small motifs turn into moire.
5. **Background stays readable in wides.** Lens blur runs after the ink pass, so blur erases the outlines. FS/WS shots keep
   the back wall nearly sharp (`dofScale` 0.35, or `dof: 0` on the take as in skills/ricks-blur); blur is for MS and closer.
6. **Light AO.** Full AO greys every shelf back and wall corner; painted rooms use `aoStrength` 0.3.
7. **Bold ink everywhere.** Back-wall props are outlined as strongly as the actors (`WORLD_INK`), with no far fade inside a room.
8. **Signs carry the place.** One large sign with the location name (plus a local-language line) and one or two small ones
   (THANK YOU, PRIZES ONLY) per room. Big words read on a phone; small print does not.
9. **Every surface has something on it.** Counters hold a register or jars, floors have a rug, plant or bin. But keep stray
   tiny items (balls, papers) to a few: they add clutter faster than they add story.
10. **Small dressing is cards** (section 4a). Shaded 3D goods made the centre of frame 24 % less chromatic than the reference;
    cards brought it to -14 % (the rest is the cast's colours).
11. **The room shell never casts shadows.** A casting ceiling put the whole room, and every face, in shadow (faces measured
    (211, 200, 201) instead of (231, 225, 220)). `<Room>` handles this; custom walls added by hand must use `noShadow`.
12. **Warm, not saturated, floors.** A pure red carpet (#8a1c22) clipped to magenta after the grade; the reference carpet is a
    brown-red (#6e3526 before the grade). Large floors take most of the frame edge, so keep them a step less saturated than the goods.
13. **Glass is almost clear.** Display-case glass at opacity 0.06; at 0.18 it washed the goods behind it to pastel.
14. **Plain paint is a flat fill.** The `paint` kind defaults to `wear` 0.4 (fewer brush strokes); a bright Rick frame is
    half perfectly flat colour. Raised the flat-area number from 37 to 40.
15. **Neutral walls.** Cream walls with a yellow cast (#f1e6cf) put the top edge of frame over Rick's chroma; #f0e9dc is
    cream that reads warm under the `shop` light without adding colour.

## 9. Measuring a set

```
python scripts/world_stats.py <label> <frames or mp4s...>     # writes <label>.world.json (flat, texture, ink, depth, clutter)
python scripts/world_stats.py --compare ref.world.json ours.world.json
python scripts/color_stats.py <label> <frames or mp4s...>     # writes <label>.color.json (brightness, saturation, chroma; centre vs edges)
python scripts/color_stats.py --compare ref.color.json ours.color.json
```
"Dull" usually means the colour is in the wrong place, not missing: compare `c_chroma` (centre) and `o_chroma` (edges)
before raising saturation globally.
Always compare after the YouTube-like encode (`ffmpeg -loop 1 -i frame.png -t 1 -r 30 -vf "scale=1080:1920,format=yuv420p" -c:v libx264 -b:v 3.5M out.mp4`)
and against the matching reference frame, not the whole-video median (which mixes night streets, aisles and close-ups).
The report sorts the biggest gap first: fix that one, re-render, measure again.

# 10 · Style Contract: the measured Rick look, for any script

Every number here was **measured** on the six reference shorts (`reference_shorts/shorts`, one frame every 2 s = 180 frames,
YouTube 1080p) with the scripts in `scripts/`. A new video, whatever the story, is on-style when its renders sit inside these
bands. The bands live in `references/style_targets.json`; `scripts/style_check.py` checks a render against them.

Rule of thumb: **p25..p75 = on-style, p10..p90 = acceptable, outside = fix it.** Do not copy one reference frame;
a single frame has its own composition (one Rick frame has emptier walls than his average).

---

## 1. Pick the scene class first

The class decides every colour target. Classify by what the scene *is*, then check by measured median luma (L50).

| class | L50 | scenes | engine |
|---|---|---|---|
| bright | >= 50 | lit shops, offices, classrooms, daylight streets | `worldSetOpts('shop' / 'day')`, TOD 'day' / 'indoor' |
| mid | 30..50 | warm homes, bars, evening, golden hour, workshops | `worldSetOpts('warm' / 'golden' / 'dim')`, TOD 'golden' / 'workshop' |
| dark | < 30 | night streets, caves, storms, ships at night | `worldSetOpts('night' / 'neon')`, TOD 'night' |

**Darker scenes are MORE saturated** in Rick's work (median HSV saturation 42 bright, 51 mid, 60 dark): night is deep blue
and neon, never grey. A grade that only darkens is wrong.

## 2. Colour and light targets (p25 / p50 / p75)

| metric | meaning | bright | mid | dark |
|---|---|---|---|---|
| L50 | median luma 0-100 | 57 / 60 / 68 | 34 / 37 / 44 | 18 / 22 / 26 |
| L90 | highlights | 77 / 84 / 90 | 61 / 68 / 75 | 44 / 55 / 64 |
| black | 2nd pct luma (ink + deepest shadow) | 8.6 / 11.4 / 14.5 | 7.2 / 10.0 / 14.3 | 3.9 / 6.2 / 8.4 |
| sat | mean HSV saturation of lit pixels | 33 / 42 / 48 | 42 / 51 / 58 | 51 / 61 / 71 |
| colf | colourfulness (the "vivid" number) | 24 / 29 / 35 | 25 / 30 / 35 | 21 / 25 / 32 |
| chroma | mean OKLab chroma x100 | 6.4 / 7.8 / 9.0 | 7.0 / 8.7 / 10.5 | 7.1 / 8.2 / 13.1 |
| c_L50 | centre (subject) luma | 60 / 64 / 75 | 37 / 46 / 52 | 26 / 35 / 47 |
| o_L50 | outer band luma | 52 / 57 / 63 | 30 / 35 / 43 | 15 / 19 / 23 |
| depth | centre sharpness / edge sharpness | 1.6 / 2.6 / 3.6 | 1.5 / 2.3 / 3.4 | 2.0 / 4.0 / 5.3 |

The subject is always **brighter than the edges** (c_L50 > o_L50 by 7-16 points): light pools on the actors, the frame
falls off toward the edges (vignette + practicals), never a flat even wash.

## 3. Set rules (world_stats targets)

| metric | meaning | bright | mid | dark |
|---|---|---|---|---|
| flat | % pixels in perfectly flat fills | 40 / 50 / 64 | 33 / 42 / 52 | 45 / 49 / 55 |
| tex | fine painted texture x1000 | 6.6 / 9.0 / 11.8 | 7.0 / 9.4 / 11.2 | 5.4 / 7.1 / 8.5 |
| ink | % pixels that are ink lines | 1.1 / 2.0 / 2.7 | 1.4 / 2.4 / 3.7 | 0.8 / 1.4 / 2.5 |
| inkW | % of the ink on the world (outer band) | 26 / 35 / 47 | 24 / 33 / 46 | 6 / 21 / 33 |
| clutter | shapes per megapixel | 577 / 804 / 1291 | 910 / 1175 / 1488 | 771 / 907 / 1055 |

What that means when writing `set.tsx`:

1. **Big flat fills.** Half of a bright frame is perfectly flat colour. Walls, ceilings, counters and furniture use plain
   `paint` (it renders as a flat fill; default `wear` 0.4). Keep brick / plank / tile patterns for the surfaces the story is
   about, not every wall.
2. **Walls stay mostly empty.** One sign, one poster, one clock per wall at most. Empty cream / pastel wall is part of the look.
3. **Shelves about 60 % stocked** (`full: 0.6`), goods as flat cards (`tier: 'card'`, see 09_WORLD_ENGINE section 4a).
   Fully packed shelves push clutter and edge saturation over the band.
4. **Ink on the world, not only on the actors.** A third of all ink sits in the outer band: shelf edges, door frames, sign
   borders. `WORLD_INK` widths 4.6 / 4.0 are calibrated for this; the lens blur softens background ink, so do not raise
   `dofScale` above 0.35 in World Engine sets.
5. **One accent colour family per set + the cast.** Saturated colour lives on signs, goods and costumes; walls and floors are
   desaturated (cream, sand, brown-red carpet), so the outer band never out-saturates the centre by more than ~10 %.

## 4. Props: importance tiers

Decide the tier of every prop before writing it (full table in 09_WORLD_ENGINE section 4a):

- **hero** (full 3D): the 1-3 objects an actor touches, holds, sits on, points at, or a take frames closely.
- **set** (simple chunky 3D, flat paint): furniture and architecture bigger than ~0.5 m, or anything an actor stands behind.
- **card** (flat illustrated 2D, unlit, baked ink like the cast): all small dressing: goods, bottles, jars, plush, packs.

## 5. Characters

- Faces are white, unlit and never shadowed: room shells and ceilings do not cast shadows (`noShadow`), nothing may sit
  between a key light and a face. A grey face is a bug.
- Proportions, expressions and blinks: `skills/ultimate-video-script/character-skill.md`.

## 6. Motion (motion_stats targets)

Measured with `scripts/motion_stats.py` (white-face tracker, 30 fps, every walk window verified by eye on filmstrips).
Units are **face diameters (d)** so shot size does not matter.

| measure | Rick | engine default | notes |
|---|---|---|---|
| characters walking | rare: ~1 shot in 8, < 10 % of tracked time | | most shots: standing, reacting, talking |
| walk cadence | **3.0 steps/s** (10 frames per step) | `pace` 1.45 = 2.9 steps/s | keep `pace` 1.4-1.6 |
| walk head bob (peak-to-peak) | 0.12-0.20 d | MEASURED_WALK_BOB | |
| talk / react bounce | ~3 Hz, 0.07-0.12 d | MEASURED_TALK_BOB | body bounces on the words, head does not float |
| excited bounce / laugh | 3-4.3 Hz, up to 0.3 d | MEASURED_BOUNCE | 'bounce', 'cheer' |
| idle | bob <= 0.07 d, slow sway | MEASURED_IDLE | breath 3.3 s period |
| sprint cadence | ~5 steps/s | `pace` x 2.2 = 6.4 steps/s | |
| median shot length | 2-6 s per video (overall ~3.5 s) | | see 03_CAMERA_GRAMMAR |

Rules for any script:

1. **Movement comes from the camera, not the legs.** Almost every Rick shot has a slow push, drift or dolly while the
   characters stand. Give every take a push (`push: 1.04-1.08`) or a slow pan; a locked-off shot is the exception.
2. **Walk only when the story needs travel**, and cut away from long walks; dialogue starts while they are still walking.
3. **No foot sliding:** a walker's path speed must equal `walkSpeed(who)` (about 0.84 m/s for an adult at `pace` 1.45;
   `sprintSpeed(who)` for a sprint), exported from `engine/chars/rig`. Path frames = distance / speed x 30.
4. **Talking characters** get `talk: true` (visemes + nods). Excited beats use 'bounce' / 'cheer', not walking around.

## 7. Checking a new video

```powershell
$env:PYTHONPATH = "scripts"
# colour + set: stills or the rendered mp4 (frames every 2 s), YouTube-like encode first
python scripts/style_check.py check references/style_targets.json out/video.mp4            # class picked from L50
python scripts/style_check.py check references/style_targets.json out/f30.png --class bright
# motion: the rendered mp4
python scripts/motion_stats.py ours out/video.mp4
# rebuild the bands after adding reference shorts (refN.color.json + refN.world.json from color_stats / world_stats)
python scripts/style_check.py build <dir-with-ref-json> references/style_targets.json
```

## 8. Which knob moves which number

| out of band | first knob | second knob |
|---|---|---|
| L50 / c_L50 low | room preset `hemi` intensity, key `I` | practical bulbs near the actors |
| black too high (faint) | `WORLD_GRADE.black` lower | ink widths |
| sat / chroma high at the edges | wall, floor, trim colours less saturated | `WORLD_GRADE.sat[1]` (mids) |
| sat / chroma low overall | `WORLD_GRADE.sat` mids / highlights | card goods colours, signs |
| flat low / tex high | plain `paint` instead of patterned kinds, lower `wear` | fewer goods (`full`) |
| ink low | `WORLD_INK.widthNear / widthFar` | card outline `lw` in cards.ts |
| inkW low | emptier centre (fewer goods behind actors) | thicker world ink |
| clutter high | `full: 0.6`, fewer props on the walls | |
| depth low | stronger lens blur on medium / close takes (DOF numbers in 03_CAMERA_GRAMMAR) | |
| face grey | shell / ceiling `noShadow`, nothing between key light and face | `fcast` in faceLight.ts |

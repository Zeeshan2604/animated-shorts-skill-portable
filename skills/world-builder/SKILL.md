---
name: world-builder
description: Build a new location (shop, office, hall, home, cellar, station, arcade) for an AnimatedShortsKit video as data with the World Engine (engine/world Room, Props, Practicals, ROOM_LOOKS), then measure it against the matching reference frame with scripts/world_stats.py. Use when a story needs an interior that is not one of the fixed kits, when a set looks cheap or empty next to the reference, or when tuning set texture, ink, clutter, light or blur.
---

# World Builder

API and art rules: `references/09_WORLD_ENGINE.md`. Working example: `studio/src/videos/04_prize_counter/`.

## Workflow

1. **Pick the reference frame.** Find the reference short and the second that shows the same kind of place. Extract it:
   `ffmpeg -ss <sec> -i <ref.mp4> -frames:v 1 -vf scale=1080:1920 ref_frame.png`.
   Write down what it shows: wall colour, floor, the big sign, what is on the shelves and counters, where the light comes from,
   how close the camera is.
2. **Choose the light preset.** `shop` for a lit business, `warm` for a home or bar, `neon` for a night arcade, `dim` for
   a back room (table in 09 section 7). Put `export const SET_OPTS = worldSetOpts('<preset>')` in `set.tsx`.
3. **Decide what is important** (09 section 4a). List every object the script and beat sheet mention. An object an actor
   touches, holds, sits on or points at, or that a take frames closely, is `tier: 'hero'` (full 3D, at most 1-3 per room).
   Furniture and architecture are `set` (simple 3D). Everything small that only fills the frame is `card` (flat 2D).
   Shelves and cases fill with card goods by default; set their `words` to the products the story is about.
4. **Write the RoomSpec.** Shell first (`w, d, h`, floor, walls, ceiling, trim, openings), then the back-wall props (shelves,
   the big sign), then the hero prop the actors use (counter, desk, machine), then floor dressing (rug, plant, bin).
   Then the practicals: one visible source per area, at most 1-2 with `shadow: true`.
5. **Stage actors against the set.** Actors stand at least 0.4 m in front of the counter or shelf they are behind. The camera
   stands in the open front wall. Wides (FS/WS) keep the back wall readable; blur only on MS and closer.
6. **Render two stills** (one wide, one close) with `REMOTION_LOOK=full`.
7. **Measure against the style contract.** YouTube-like encode of both stills, then
   `python scripts/style_check.py check references/style_targets.json <stills>` (scene class from `10_STYLE_CONTRACT.md`).
   Every metric should be OK (p25-p75) or NEAR (p10-p90); OFF must be fixed. For a close look at one place, also compare
   against the matching reference frame with `world_stats.py` / `color_stats.py --compare`, but do not chase a single
   frame's composition.
8. **Fix the biggest gap first**, re-render, measure again. Keep every version (v1, v2, ...) of the stills; never overwrite.
9. **Look at them side by side** (`ffmpeg ... hstack`) and at a 1:1 crop of the back wall. Numbers find the gap; the crop
   shows the cause.

## Gap -> fix

| gap (ours vs reference) | first thing to try |
|---|---|
| ink too low | lens blur is erasing outlines (lower `dofScale` or `dof: 0` on wides); `WORLD_INK` overridden or `noInk` set |
| ink too high / lines everywhere | fewer small props; `concaveGain` back to 0; smaller `widthFar` |
| flat too low | `'paint'` walls instead of plaster or wallpaper, bigger `goodsScale`, fewer stray items, bigger carpet `tile` |
| texture too high | lower `wear`, bigger `tile`, plain `'#hex'` on large surfaces |
| clutter too high | `full` 0.6 on shelves, remove `balls` / `papers` / `clutter`, `levels` 4 |
| clutter too low | add counter-top items, a rug, a plant, a bin, boxes; `clutter` on a back corner |
| grey / dirty walls | AO too strong (`aoStrength` 0.3 or lower) |
| grey faces, whole room dim | something big casts over the room (a hand-built ceiling or wall without `noShadow`); test with exp `fcast=0` |
| centre dull (`c_chroma` low) | small goods are 3D: make them cards; brighter `shop` preset; warmer cast colours |
| edges too saturated (`o_chroma` high) | floor or wall too saturated: a step browner / less saturated carpet |
| goods behind glass pastel | glass `opacity` too high (0.06 for display cases) |
| too dark / moody for a shop | `shop` preset; raise the preset `hemi` intensity in `extra` |
| depth too low on close shots | take `dof` or a higher `dofScale` (close shots only) |
| light variation too low | add a practical with a `pool` near the actors; a window with `light: true` |

## Rules

- Never edit the engine to fit one story. If a prop or surface is missing, add it to `engine/world` as a general kind with
  sensible defaults, document it in 09_WORLD_ENGINE.md, and use it from the set.
- Every new default must be backed by a measurement (before and after numbers in the commit or the learning log).
- Do not run `npm install` on the build machine. Do not run `incoming\yt-dlp.exe`.

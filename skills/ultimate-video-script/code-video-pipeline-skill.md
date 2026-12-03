---
name: code-video-pipeline-skill
description: Making the video by writing code: the cartoon-3D short pipeline (three.js inside Remotion) with the full source in code-templates/. Prerequisites and environment check, project setup, the file contracts (story, lights, world, characters, post), the per-scene loop (stills every 20 frames, user OK, part render with the voice, user OK), sound, final render, QA and delivery. Use when the user chose the code build path.
---

# Code video pipeline (three.js + Remotion)

Source: the proven pipeline of "The Bridge That Fell for a Song" (67 s, 2026-10-31) and the Vasa parts, whose full
source is in `code-templates/` (MIT): `bridge/` (the video source), `audio/` (synthesised SFX and score, the mix),
`scripts/` (stills, side-by-side sheets, merge, QA), `CARTOON_3D_SKILL.md` (the original skill with every look value
and gotcha). This file is the production order; the look numbers live in `lighting-skill.md`, `color-grade-skill.md`,
`camera-skill.md`, `character-skill.md`, `environment-skill.md`.

## 1. Environment check (do this before promising anything)

Run and report:
```
node -v            # Node 18+ (a portable Node may live at C:\Zee\YT\tools\node on this machine)
npx remotion --version
python --version   # Python 3 with numpy, scipy, Pillow for the QA and sound scripts
ffmpeg -version && ffprobe -version
```
- No Node: the code path is not possible; offer the image-AI path.
- No Python: stills, renders and the mux still work (Node + ffmpeg); frame QA falls back to ffmpeg filters
  (`blackdetect`, `freezedetect`, `select='gt(scene,0.4)'`) and loudness to `ffmpeg -af ebur128`; the synthesised
  soundtrack needs Python or a replacement (user-supplied music and SFX placed with ffmpeg).
- Disk: every Remotion bundle copies `public/` (about 1.3 GB) into the temp folder and never deletes it. Set
  `REMOTION_TMP` to a folder on a big drive before any render; clean `remotion-webpack-bundle-*` and
  `puppeteer_dev_chrome_profile-*` there when a project is finished and nothing is rendering (ask first in a shared
  temp folder).
- Chrome: `scripts/bridge-stills.mjs` renders stills through Chrome with the ANGLE GL backend; check the
  `browserExecutable` path in the script matches the machine.

Known project on this machine: `C:\Zee\YT\vasa-remotion` (the Vasa short). Reuse it for new videos by adding a
composition rather than creating a new project, unless the user wants a fresh one.

## 2. Project setup (once per video)

1. Remotion project with `@remotion/three`, `three`, `@react-three/fiber`, `@react-three/postprocessing`,
   `postprocessing` installed (versions proven: Remotion 4.0.290, three 0.175, fiber 9.1.2, r3f-postprocessing 3.0.4,
   postprocessing 6.37.2).
2. Copy `code-templates/bridge/` to `src/videos/<name>/`. Rename the composition and its export (`BridgeShort`,
   `BRIDGE_FRAMES`) to the new name.
3. Register it in `src/Root.tsx`: `<Composition id="<Name>" component={...} durationInFrames={TOTAL} fps={30}
   width={1080} height={1920} />`. Compose at 1080x1920; the final export scales 1.3333 to 1440x2560.
4. Assets: Kenney CC0 kits and other models go in `public/`; recolour kit materials by name (they come teal).
5. Voice: `voice/voice.wav` and hand-fixed `voice/words.json` in the project folder (see `voice-narration-skill.md`).
   Everything is timed to words.
6. Create `out/<name>/` for stills, parts and QA.

## 3. The file contracts (what lives where)

| File | Owns | Story-specific? |
|---|---|---|
| `story.ts` | `FPS`, `TOTAL`, story physics (positions over story time `tau`), `SHOTS` (id, a, b frames, light preset, crowd mode, tau), `XFADE` (crossfade frames at place/time changes), `FLASH_AT` (white flash after the hook), `CAMS` (per shot: keys `{f, dur?, cut?, s: f => {pos, look, fov, roll}}`), `KICKS` (impact kicks), `DOF` / `dofAt` (lens blur per beat), `FOREGROUND` (near framing props), `camAt` | yes: rewrite per video |
| `lights.ts` | `LIGHTS` presets (sun az/el, lit/shade/lift, card tints, blobs) and `LOOK` sky/river/cloud palette per light | reuse; add presets (afternoon, night-blue, lamp) as needed |
| `shade.ts` | two-tone world shading, `untone()` | reuse |
| `build.ts` | the town, houses, props, recolouring, sight-line culling of anything blocking a camera | yes: the set |
| `paint.ts` | HD Canvas2D painted textures (planks, stone, grass, roofs, facades, water marks, clouds) | reuse; add surfaces |
| `world.ts` | sky shader, fog = horizon colour, water, per-frame posing, sun frozen per shot and camera-relative, contact blobs | reuse; set pieces per video |
| `toon.ts` | the `Pen` drawing API, 600x1000 design canvas, bean heads, stick limbs, plum outline, face library, outfits | reuse; add outfits |
| `cast.ts` | camera-facing billboards, crowds, effect cards, blinks, walks; all on the `NOINK` layer | yes: roles and cues |
| `cardshade.ts` | cards lit by the scene light, no emissive | reuse |
| `ink.ts`, `lensblur.ts`, `grade.ts`, `Bridge.tsx` | post chain: ink, lens pre, lens main, bloom, NEUTRAL tone map, grade; MSAA 4; every pixel parameter scales with output height | reuse |

Contracts between files live in exported constants (`NOINK`, `dofAt`, `FOREGROUND`, `LIGHTS`, `LOOK`). Changing one
means checking every file that reads it.

## 4. Scene (part) division

- A scene is one script line or beat, a frame range `[a, b)` from `words.json`, with its own light preset, set piece,
  camera path and DOF (see `templates/SCENE_PLAN_TEMPLATE.md`). The Vasa parts were 240-267 frames each.
- Write `SHOTS`, `XFADE`, `FLASH_AT` and the camera keys for the current scene only. Gate scene-specific cast and props
  by shot id so an approved earlier scene never changes.
- Per-scene voice files (`voice/audio-NN.mp3`) let a part render carry its own narration.

## 5. The per-scene loop (never run ahead of the user)

1. **Build the scene**: set dressing from the design bible, camera path (one continuous spline per beat, see
   `camera-skill.md` section 6), cast cues from the words, DOF table, foreground props, sight-line check.
2. **Stills every 20 frames** of the scene at half scale:
   `node scripts/bridge-stills.mjs out/<name>/sNN_ <a>,<a+20>,...,<b> 0.5`
   (`BRIDGE_ENTRY=src/sandboxes/<n>/index.tsx` renders a sandbox copy instead of the main entry.)
   Check: the hero never leaves the frame; nothing clips the lens; every prop readable at half size; the look targets
   (median luma about .57, non-ink p5 about .23, lit chroma p90 about 55) measured on two stills; a side-by-side sheet
   against two reference frames with scores out of 10 (`python scripts/sbs_sheet.py out.jpg --ours a b --ref r1 r2`).
3. **Send four stills to the user** (the beat's key moments) and stop. Wait for an explicit OK or a fix list.
4. **Render the part with its voice, effects and sound effects** after the OK. The scene's effect cards (flash,
   rings, splashes, dust, notes; `vfx-skill.md`) are in `cast.ts` and `story.ts` before the render:
   `npx remotion render src/index.ts <Name> out/<name>/pNN.mp4 --frames=<a>-<b-1> --codec h264 --crf 16 --scale 1.3333`
   then make the scene's SFX stem from its event table (`code-templates/audio/`, frame range a-b;
   `sound-music-skill.md` section 9) and mux voice plus SFX:
   `ffmpeg -i pNN.mp4 -i voice/audio-NN.mp3 -i audio/sfx_sNN.wav -filter_complex "[1:a][2:a]amix=inputs=2:normalize=0[a]" -map 0:v:0 -map "[a]" -c:v copy -c:a aac out/<name>/pNN_voice_sfx.mp4`
   (Remotion writes a silent track; map explicitly). No music in the review file.
5. **Scan the part** for black, white (other than the planned flash), frozen spans of 12+ frames and pop frames
   (`python scripts/short_qa.py out/<name>/pNN_voice.mp4 out/<name>/qaNN shots.json`, or the ffmpeg fallback), extract
   four frames, look at them, then send the file and stop. Wait for the OK.
6. **Next scene.** Before starting it, frame-diff a re-render of the approved part against its approved file if
   anything shared was touched.

## 6. After all scenes are approved

1. Lock the picture's time constants (shot boundaries, flash, impacts, word times).
2. Sound: `code-templates/audio/` (timeline.py mirrors story.ts; sfx_gen.py, sfx.py, music.py, instruments.py, dsp.py,
   mix.py) produce `mix.wav` (48 kHz, exact length), stems and `cues.md`. Standard mix: music +3 dB, SFX -6 dB, voice
   unchanged; integrated about -15 LUFS, true peak -1.2 dBTP. See `sound-music-skill.md`.
3. Full render at 2K: `npx remotion render src/index.ts <Name> out/<name>/video.mp4 --codec h264 --crf 16
   --scale 1.3333` (about 4 fps; about 10 min for 67 s).
4. Mux: `ffmpeg -i video.mp4 -i audio/mix.wav -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 256k final.mp4`.
5. QA the final file frame by frame plus loudness; contact sheets per 2 s; a fresh reviewer scores seven areas; fix
   anything under 6; re-run.
6. Deliver the file; write `NOTES.md` (state of every part, shared files touched, what could not be verified).

## 7. Readability traps to check on every new prop or shot

A one-rope swing reads as a hanging; a cut-off bush reads as a green ball; props within 2 m of the lens become blobs;
a wrong-period flag; a side-lit painted sign goes unreadable; an outer rim copy turns hats into picture frames; rails at
chest height cut torsos (lens 2.5 m up); a flat hold reads as a freeze (every hold creeps).

## 8. Time budget (measured)

Stills: about 40 s bundle then 3-8 s each at half scale. A 240-frame part at 2K: about 2-3 min. Full 67 s video: about
10 min. Four look rounds with a verifier: half a day. Plan one scene per review cycle.

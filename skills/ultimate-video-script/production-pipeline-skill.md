---
name: production-pipeline-skill
description: The end-to-end order of work for a narrated animated short and the habits that made the bridge, lake and warship shorts pass review. Topic, facts, script, voice, word timings, shot plan, world, characters, post chain, sound, look checks, render, QA, delivery; the measure-then-fix look-match loop with one owner per area; the one-part-at-a-time review rule; and the gotchas. Use when starting a new video or when unsure what comes next.
---

# Production pipeline skill

Learned from: the proven cartoon-3D short pipeline (three.js inside Remotion), the look-match study (seven measured
reports, four verifier rounds), the Vasa part-by-part reviews and the user's standing rules.

**Entry point for a production session: `START_HERE.md`.** It asks the user the gate questions (format, length,
story, script approval, audio plan, build path, per-scene approvals) and points to this file for the order of work. The
two build paths are `code-video-pipeline-skill.md` (three.js in Remotion, source in `code-templates/`) and
`image-ai-pipeline-skill.md` (image and image-to-video models).

## 1. Standing rules (apply to every video)

- No captions or labels in the video. No text anywhere. English only.
- Voice: one steady tone. Jokes are researched real facts.
- Story, characters and voice are always our own. Reference material is for the look, never the content; never name
  the reference channel; never upload or send reference frames anywhere.
- Standard mix: music +3 dB, SFX -6 dB, voice unchanged.
- Final export 2K vertical 1440x2560 (compose at 1080x1920, scale 1.3333), 30 fps, H.264 CRF 16.
- Save after every step. "Just do it" once the script is approved.
- **One part at a time**: render one part (one script line or beat), send it, wait for an explicit OK, then the next.
  No background queueing of later parts. Motion must be realistic (weight, water, momentum).
- Report what was measured, what changed and what could not be verified, then wait for review.

## 2. The order of work

| Step | Output | Rule |
|---|---|---|
| 1. Topic and facts | topic card; facts table with two sources per row; VERIFY list | `topic-research-skill.md` |
| 2. Script | `SCRIPT.md` with beats, trims, hero words, beat map, sound notes, counts | `script-writing.md`, `hook-skill.md`, `ending-skill.md` |
| 3. Design bible | `DESIGN.md`: look, presets, palette, cast, hero object, environments, props, per-beat briefs, checklist | `consistency-skill.md` |
| 4. Voice | `voice/voice.wav` and hand-fixed `voice/words.json` | `voice-narration-skill.md`; everything is timed to words |
| 5. Shot plan | shots with light preset, crossfades, flash frame, camera keys, kicks, DOF table, foreground props | `camera-skill.md`; every reaction 0-3 f before its word |
| 6. World | lights and sky/fog palette per preset, two-tone shading, town and props, painted textures, water, sight-line culling | `environment-skill.md`, `lighting-skill.md` |
| 7. Characters | card drawing spec, cast roles, crowds, effect cards, blinks, walks; cards lit by the scene light, no emissive | `character-skill.md` |
| 8. Post | ink (its own pass, before the blur), lens blur, bloom (threshold 1.0), NEUTRAL tone map, grade; MSAA 4; every pixel parameter scales with output height | `color-grade-skill.md` |
| 9. Sound | event table, synthesised SFX, original score ducked under the voice, mix, stems, cue sheet | `sound-music-skill.md`; lock picture timing first |
| 10. Look checks | stills at chosen frames at half scale; side-by-side sheets against reference frames; a fresh verifier scores 7 areas out of 10 with a numbered fix list | second pass under 6 |
| 11. Final render | 2K render; mux video with the mix (map video stream 0, audio stream 1; the renderer writes a silent track) | |
| 12. QA | frame scan (black, white, frozen >= 12 f, pop), loudness, contact sheets, deep audit | `consistency-skill.md` section 8 |
| 13. Deliver | send the file; update notes and memory | |

## 3. The look-match loop (how to make it look like a reference without copying it)

1. **Measure the reference first.** One analysis pass per topic: motion, depth, textures, characters, lighting,
   outlines, grade. Each writes numbers, not adjectives (tables of luma, chroma, px widths, frames, degrees). These
   reports are the source of truth for everyone after.
2. **One owner per area, one sandbox each**: camera (story, cameras, cuts, kicks, DOF, foreground), world (sun, sky,
   fog, water, colour, grade), materials (textures, buildings, props), characters (drawing, posing, card lighting,
   effects), post (ink, composer, blur, bloom). Owners edit only their own files and render their own stills.
3. **Merge** owned files only; type-check; re-sync every sandbox from the merged main before the next round.
4. **Verify** with a fresh reviewer who has not seen the work: side-by-side sheets, scores out of 10 per area, a
   numbered fix list with frame numbers. Map each fix to its owner. Bridge scores went 5/3/4/5/4/7/4/6 in round one
   to 7/5-6/5-6/6/5-6/7/6-7/6-7 at the end.
5. Contracts between owners (layer names, DOF table, light presets) live in one exported place; changing a contract
   means telling every owner who reads it.

## 4. Verification habits that catch real problems

- Render stills every 20 frames of a camera path before rendering the part: the hero never leaves the frame; nothing
  clips the lens.
- A fresh verifier with 1-3 images and a 200-word verdict is cheaper than a wrong render.
- Readability test: anything in the frame must be recognisable at half size.
- A swing drawn as one rope reads as a hanging; a cut-off bush reads as a green ball; a red-and-yellow-star flag reads
  as Vietnam; a sign lit from the side goes unreadable; an outer rim copy turns hats into picture frames; a rail at
  chest height cuts torsos; a flat hold reads as a freeze. Check every new prop and shot for these.
- Frame-diff a re-render of an approved part against the approved file to prove nothing else changed.

## 5. Gotchas (each cost real time)

- Kit materials come teal; recolour by material name.
- Cameras end up inside houses; cull anything crossing a camera ray.
- Ink in the same merged effect pass as the blur gets overwritten; ink is its own pass before the blur.
- Pixel-sized post parameters must scale with resolution (stills at 0.5, final at 1.333); the renderer clamps device
  pixel ratio to at least 1, so half-scale stills still render a full 1080 buffer.
- Every bundle copies the public folder (about 1.3 GB) into the temp folder and never deletes it; point the temp
  folder at a big drive and clean old bundle and browser-profile folders when a project is finished and nothing is
  rendering. Ask before deleting in a shared temp folder.
- In JS strings write forward slashes in Windows paths (a backslash-r becomes a carriage return).
- The renderer writes a silent audio track; mux explicitly.
- Sub-agents may not be able to write report files; ask for a short final message and save it yourself.
- Scratch TypeScript files inside the output folder break the type check; name them .txt.
- 2K renders run about 4 fps (about 10 min for 67 s); half-scale stills take 3-8 s each after a 40 s bundle.
- Film grain at 2.5 % made the 2K file 910 MB instead of about 250 MB and turns to mush on YouTube; the reference has
  none. Keep it off.

## 6. Deliverables per part (what "done" looks like)

1. Stills at the agreed frames plus the scored side-by-side sheet. Stop and wait for the OK.
2. After the OK: the part rendered with the voice, scanned for bad frames, four frames extracted and looked at, then
   the file sent.
3. Updated notes with the part's state and anything shared that was touched. Do not start the next part.

## 7. Folder layout that worked

```
<video>-short/
  SCRIPT.md            facts, script, trims, hero words, beat map, sound notes, counts
  DESIGN.md            the design bible
  STORYTELLING_NOTES.md what a lesson taught and how the script uses it
  ASSETS.md            every model, its licence, what it stands in for
  assets/downloads/    the models
  voice/               voice.wav, words.json, per-part audio-NN.mp3
  frames/test/         test keyframes
  audio/               timeline, sfx, music, mix, stems, cues.md
```

## 8. The AI-generated short-drama pipeline (five steps, from the Higgsfield tutorial, 2026-11-06)

A different toolchain (image and video generation models driven from one chat) with the same discipline: assets
before scenes, named references, review every take, fix only what is broken.

| Step | Output | Rules that mattered |
|---|---|---|
| 1. Pick a story people get in seconds | template (Cinderella, love against the odds, rivalry); the relatable feeling; length 1-3 min; the four parts | `short-drama-skill.md` sections 2-4 |
| 2. Characters that keep their face | per character: face reference, outfit reference, detail close-ups, a combined sheet (grey background, three views, face erased from the full-body front), a second sheet per transformation; one group image for extras; a voice description | `character-skill.md` section 11 |
| 3. Build the whole set in one image | the main room in a three-quarter view showing the full layout; secondary rooms by style reference | `environment-skill.md` section 12 |
| 4. Script it, then generate every scene | a scene-by-scene script with dialogue, action and a generation prompt per scene (two helper skills: one writes the script from a bank of story ideas, one writes camera and lighting prompts for the video model); generate, review the take, name the fixes, regenerate, compare | `short-drama-skill.md` sections 5-7 |
| 5. Monetise | client work, brand integrations, paid next episodes | `short-drama-skill.md` section 8 |

Review loop per scene: watch the take; list what is wrong in story terms (a fall looks silly, an empty room, a wrong
accent, a prop that makes no sense, a lost reaction, a slow silent walk); keep what works; rewrite only those parts
of the prompt; generate again; compare the two takes; listen to the voices together.

# Ultimate Video Script Skill

A self-contained kit for writing and producing YouTube videos with an AI model: narrated true-story shorts, dialogue
short dramas and long-form videos. Every skill file has front matter (`name`, `description`) in the Claude skill
format, so any one of them can be loaded alone or copied into a skills folder. **An AI model given this folder starts
at `START_HERE.md`.**

Built 2026-11-06 from the cartoon-3D short skill and its study material (20 reference shorts measured in seven
reports; three produced shorts: the bridge of 1831, the lake of 1980, the warship of 1628), then extended the same day
with three transcript studies: a 20-minute tutorial containing a 60-million-view dialogue short drama, a 39-minute
interview with YouTube's head of growth and discovery on how recommendations work, and a 27-minute 24-hour channel
challenge (see `LEARNING_LOG.md`). All numbers are measured or proven on a render unless a file says "judgment",
"assumption" or "creator's claim".

## Folder map

| Path | What it is |
|---|---|
| `START_HERE.md` | the gated production workflow: the questions to ask, the stages, the per-scene loop (test frames, then video with voice, sound effects and effects), music and final mix, then thumbnail, titles and description, resuming |
| `*-skill.md`, `script-writing.md` | the skills (table below) |
| `templates/` | fill-in files for a project: project state, script, design bible, scene plan, image prompts |
| `code-templates/` | the full source of the cartoon-3D short (three.js in Remotion): video code, synthesised sound, stills and QA scripts, the original skill with every look value (MIT) |
| `examples/` | our own finished documents: the Vasa design bible and test-frame prompts, the Vasa and lake scripts, the storytelling notes |
| `LEARNING_LOG.md` | one entry per source studied: what was learned, which files changed, what is open |
| `projects/<slug>/` | created per video by the workflow (state, options, script, design, scene plan, voice, frames, out, notes) |

## The skills

| File | What it covers | Load it when |
|---|---|---|
| `topic-research-skill.md` | the three winning genres, the five-part topic test plus the three channel criteria, facts tables with two sources, VERIFY, series rhythm | choosing or checking a topic |
| `format-study-skill.md` | reverse-engineering a proven channel's formula scene by scene, phase breakdown, the three criteria, moving a formula to a new topic | choosing a format or starting a channel |
| `hook-skill.md` | the paradox-as-fact first sentence, nine hook shapes (A-I), word budget, picture and sound under the hook, measured long-form cold opens, anti-patterns, scoring sheet | writing the first line and first 3-20 s |
| `script-writing.md` | the nine-beat formula, pace and word budgets, hard rules, writing order, hero words and emotion per line, trims, annotated scripts, checklist, the SCRIPT.md format | drafting or editing a script |
| `short-drama-skill.md` | the dialogue short drama (1-3 min episodes, no narrator): four parts, three story templates, the relatable feeling, swings every 20-30 s, dialogue rules, scene plan, staging, series economics | writing or producing a dialogue episode |
| `retention-skill.md` | escalation ladders, the mystery beat, completion compulsion, literal illustration, props as jokes, light and music changes, timing, long-form devices, dead-spot diagnosis | the middle feels flat |
| `ending-skill.md` | five twist shapes, construction recipe, closing picture and sound, the cliffhanger, measured long-form hand-offs, anti-patterns | writing or cutting the ending |
| `voice-narration-skill.md` | one steady tone, pace modes, hero-word stress, ElevenLabs tags and settings, word timings, loudness, AI dialogue voices | generating, recording or casting the voice |
| `environment-skill.md` | sky stops, fog and haze, water, clouds, painted surface targets, background density, foreground props, period rules, readability traps, AI locations | designing any scene or set |
| `lighting-skill.md` | light presets with sun angles and colours, key direction, shadow colour rules, diffusion, cards under light, contact blobs, glow and bloom, specular, light per beat, measure targets | setting or judging the light |
| `color-grade-skill.md` | luma and chroma targets per time of day, hue families, per-hue lit colours, colour scheme rules, what a grade cannot fix, the grade recipe, calibration loop, symptoms | frames look flat, pale, muddy or neon |
| `camera-skill.md` | shot mix and framing, height and angle, fov and lens, glides vs cuts, push-ins, rolls, kicks, whips, transitions, DOF per shot, one continuous path per beat, dialogue staging | planning or reviewing camera |
| `character-skill.md` | proportions, ink, face library, card shading, costume, poses, animation timing, consistency across shots, AI character sheets | drawing, posing or animating characters |
| `consistency-skill.md` | the design bible method, state-per-beat tables, continuity and per-frame checklists, timing locks, frame QA, AI-generation consistency | before generating or rendering frames |
| `sound-music-skill.md` | levels and mix, music map per beat, SFX conventions, per-scene SFX stems during production, sound notes, cue sheet, order of work | planning or checking the soundtrack |
| `vfx-skill.md` | the effect library (flashes, rings, bursts, splashes, dust, notes, shafts, smoke, halos, the white flash), timing to words and impacts, look and layer rules, nothing-pops, code and image-AI ways to build them | planning or reviewing any scene's effects |
| `production-pipeline-skill.md` | standing rules, the order of work, the look-match loop, verification habits, gotchas, deliverables per part, folder layout, the AI short-drama pipeline | starting a video or unsure what is next |
| `code-video-pipeline-skill.md` | the code build path: environment check, project setup, file contracts, per-scene stills and part renders, sound, final render, QA | the user chose to build by writing code |
| `image-ai-pipeline-skill.md` | the image-AI build path: style block, references, keyframes, animation, assembly with ffmpeg, consistency rules | the user chose image and video models |
| `long-form-video-skill.md` | what carries over, the measured shapes of a tutorial, an interview and a challenge video, working structures, the answers table, the transcript method | planning a long video |
| `algorithm-distribution-skill.md` | how YouTube ranks per viewer (from its growth director): pull not push, no single metric, audiences learned separately, evergreen timing, series, channels as brands, traffic sources, the subs-feed slice, new channels; one creator's 48 hours | choosing, packaging, publishing and judging |
| `publishing-analytics-skill.md` | channel setup, title and description formulas, upload settings, cadence, what to read when, shorts metrics, the AI-content policy reading, and how to generate three thumbnails, five titles and the description after the final video | packaging and uploading |

## Conventions

- Vertical 1080x1920 at 30 fps is the design frame; final export 1440x2560. Pixel numbers are at 1080 unless marked
  "@720" (multiply @720 by 1.5).
- Sun azimuth is measured from the camera's forward axis: 0 = straight ahead (backlight), +90 = screen right,
  180 = behind the camera.
- Luma Y' is on encoded sRGB; L*, C*, a*, b* are CIE Lab; hex colours are sRGB.
- Numbers over adjectives. A rule without a number is marked judgment, assumption or creator's claim.
- Story, characters and voice are always our own. Reference videos and transcripts are private study material kept
  outside this folder (`C:\Zee\YT\study\transcripts\`): never quoted at length, never uploaded, never named in a
  voice-over.

## How new videos get learned (the workflow for transcript links)

1. Transcribe the video fully with timestamps; keep the transcript outside this folder.
2. Measure it with the method in `long-form-video-skill.md` section 6 (hook words and seconds, question gaps, pivot
   timestamps, chapters, words per second, the ending and the hand-off).
3. Write a `LEARNING_LOG.md` entry from the template at the bottom of that file.
4. Change the skill files: add or correct a rule, in numbers, with the video named as the source. Mark a rule that now
   has evidence from both shorts and long-form as "confirmed on long-form". Mark a creator's belief as a claim.
5. If a video contradicts a rule, record both numbers and say which one wins for which format.

## Reading order

For a production session: `START_HERE.md`, then the skills it names at each gate. For study: topic-research,
format-study, hook, script-writing (or short-drama), ending, retention, voice-narration, consistency, camera,
environment, lighting, color-grade, character, sound-music, then the two pipeline files, algorithm-distribution and
publishing-analytics.

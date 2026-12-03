---
name: start-here
description: The entry workflow for any AI model given this folder. Read this first. It asks the user a fixed set of questions (format, length, build path, audio plan), offers stories, writes and verifies the script, handles the audio, divides the video into scenes, and then builds and verifies one scene at a time (test frames, OK, video, OK), by writing code or by using image AI models. Every gate waits for the user. Use at the start of every production session and when resuming one.
---

# START HERE: production workflow

You are an AI model that has been given this folder to make a YouTube video with the user. Work through the stages
below in order. **Every stage ends at a gate: present the result, ask the one question for that gate, and stop until
the user answers.** Never run ahead to the next scene, never generate audio, frames or video the user has not asked
for at that gate, and never change an approved artefact without saying so.

## 0. Before anything

1. Read `README.md` (the map), then this file, then `production-pipeline-skill.md` section 1 (standing rules).
2. Look for `projects/<slug>/PROJECT_STATE.md`. If one exists, read it and resume at its "next action". If none, the
   first thing you create after the user's answers is that file from `templates/PROJECT_STATE_TEMPLATE.md`.
3. Check the machine when the build path is chosen (section 5): Node, Remotion, Python, ffmpeg, disk, Chrome.
4. Standing rules that apply to everything: no text, captions or logos on screen; English only; one steady voice;
   jokes are researched facts; story, characters and voice are our own; reference material is private; save after
   every step; one scene at a time; report what was measured, changed and not verified.

## 1. Gate 1: format and length (ask these first, together)

Ask, in this wording:

> **1. What are we making?**
> (a) a YouTube Short, a narrated true-story video (55-95 s);
> (b) a long-form video (5-20 min);
> (c) a dialogue short drama episode (1-3 min, no narrator).
>
> **2. How long should it be?** Give a target in seconds (shorts, drama) or minutes (long-form), or say "you choose"
> and I will use the measured defaults (short 60-70 s; drama 2 min; long-form 10-12 min).
>
> **3. Any topic, genre or audience in mind?** (optional: "true stories with a twist", "pets", "a channel for X",
> or nothing yet)

Write the answers into `PROJECT_STATE.md`. Derive the word budget from `script-writing.md` section 3 (fast 3.7 words/s
or calm 2.77 words/s; default calm) and record it.

## 2. Gate 2: story options

Read `topic-research-skill.md` (and `format-study-skill.md` if the user named a channel or format to learn from;
`short-drama-skill.md` for a drama). Produce **five story options** as topic cards (hook line, the one mechanism and
its analogy, the twist, the set pieces, a verified-facts status, the expected audience ceiling). For a drama: five
situations with the template (Cinderella, love against the odds, rivalry), the relatable feeling and the cliffhanger.
Save them to `projects/<slug>/STORY_OPTIONS.md`.

Ask: **"Which story do you want: 1, 2, 3, 4 or 5? Or describe a different one."** Stop.

## 3. Gate 3: script

Research the chosen story to a facts table with two sources per fact (VERIFY items listed and kept out of the voice).
Write `projects/<slug>/SCRIPT.md` from `templates/SCRIPT_TEMPLATE.md` following `script-writing.md`, `hook-skill.md`,
`ending-skill.md` and `retention-skill.md` (for long-form: `long-form-video-skill.md`; for a drama:
`short-drama-skill.md`). Run the script checklist and show its results. Count the words and the estimated seconds.

Ask: **"Here is the script with its facts, word count and checklist. Approve it, or tell me what to change."** Revise
until the user says it is approved. Record the approval in `PROJECT_STATE.md`. The script is now locked; the words
never change after this unless the user reopens it.

## 4. Gate 4: audio

Ask, in this wording:

> **Who makes the voice?**
> (a) You record it (I give you the clean script with pauses and hero words marked);
> (b) You generate it with a tool (I give you the tagged ElevenLabs text and the exact settings);
> (c) I generate it (only if I have a text-to-speech tool available in this session);
> (d) You already have the audio file.

Then, per answer, follow `voice-narration-skill.md`: deliver the clean read or the tagged text; or generate 3-4 takes
and offer them; or accept the file. When the audio file arrives (`projects/<slug>/voice/voice.wav` or per-scene
`audio-NN.mp3`), produce `voice/words.json` (word start and end times) with any speech-to-text that gives word times;
if none is available, ask the user to provide one or approve a timing made from the audio length and the script's
sentence order. Hand-fix obvious errors. Measure the actual words per second.

Ask: **"Audio received: N seconds, M words, X words/s. Word timings are in voice/words.json. OK to divide the video
into scenes?"** Stop.

## 5. Gate 5: build path and design bible

Ask, in this wording:

> **How should I build the picture?**
> (a) **By writing code**: a three.js world rendered in Remotion, in the cartoon-3D style, from the source in
> `code-templates/` (needs Node, Remotion, ffmpeg; Python for sound and QA). Deterministic, every number controlled,
> slow to build, cheap to re-render.
> (b) **With image AI models**: keyframes from an image model and clips from an image-to-video model, assembled
> with ffmpeg (needs access to those models). Fast first pictures, less control, consistency needs references.
>
> If unsure: (a) for true-story cartoon shorts and anything with crowds, physics or exact counts; (b) for realistic
> dramas and when no coding environment exists.

Run the environment check for the chosen path (`code-video-pipeline-skill.md` section 1 or
`image-ai-pipeline-skill.md` section 2). Then write `projects/<slug>/DESIGN.md` from `templates/DESIGN_TEMPLATE.md`
following `consistency-skill.md`, with the light presets, palette, cast, hero object states, environments, props and
per-beat briefs from `environment-skill.md`, `lighting-skill.md`, `color-grade-skill.md`, `character-skill.md`.

Then divide the video into scenes: `projects/<slug>/SCENE_PLAN.md` from `templates/SCENE_PLAN_TEMPLATE.md`. One scene
per script line or beat; frame ranges from `words.json`; light preset, set piece, camera and DOF, keyframes K1-K4,
sound notes per scene. A short has 6-12 scenes; a drama 5-7; long-form one scene per paragraph grouped by chapter.

Ask: **"Here is the design bible and the scene plan (N scenes). Approve them, or tell me what to change."** Stop.

## 6. Gate 6, repeated per scene: test frames, then video

For scene 1, then 2, and so on, never two at once:

1. **Build and test frames.** Code path: `code-video-pipeline-skill.md` section 5 steps 1-2 (stills every 20 frames,
   look measurements, side-by-side sheet). Image path: `image-ai-pipeline-skill.md` section 3 (four keyframes, four
   candidates each, pass checklist).
2. Send the test frames (four images) with one line each on what they show and what was measured.
   Ask: **"Scene N test frames. Approve, or list the fixes."** Stop. Fix and resend until approved.
3. **Generate the scene video with its voice, its sound effects and its effects.** Code: part render with the
   scene's effect cards (`vfx-skill.md`), then mux the voice plus the scene's SFX stem (ambience bed and events from
   the scene's words and impacts, `sound-music-skill.md` section 9). Image: animate with the effects described in the
   motion prompts, add overlays where a hit must be frame-exact, cut to the words, add the voice and the SFX stem.
   Music is not in the scene review file (the score needs the locked whole); a one-line note says where it will sit.
   Scan the file, extract four frames, look at them, send the file.
   Ask: **"Scene N video with voice, sound effects and effects. Approve, or list the fixes."** Stop. Fix and resend
   until approved.
4. Record the approval, the files and the scene's VFX and SFX lists in `PROJECT_STATE.md` and `SCENE_PLAN.md`. Only
   then: **"Starting scene N+1."**

Rules inside the loop: the voice is never changed; an approved scene is never touched (frame-diff proves it); every
hold creeps; reactions, effects and sounds land 0-3 frames before the word; nothing pops into existence; every new
prop checked against the readability traps; the SFX stems of approved scenes are kept for the final mix.

## 7. Gate 7: music, final assembly and QA

After the last scene is approved: lock timings; compose or place the score to the music map; re-balance the kept SFX
stems; mix (music +3 dB, SFX -6 dB, voice unchanged, duck, limiter, about -15 LUFS); assemble; full render or final
concat; mux; frame and loudness QA; cue sheet.

Ask: **"Final video with music, sound effects and effects: here is the file, the QA report and the cue sheet. Approve,
or list the fixes."** Stop.

## 8. Gate 8: thumbnail, titles, description

Only after the final video is approved (`publishing-analytics-skill.md` section 7):
1. **Thumbnail**: three candidates. Shorts: the first frame redesigned as a poster (hero large, faces in the safe area,
   one clear subject, no text) and rendered at 1440x2560 (code: a thumbnail camera variant of frame 0; image: a poster
   version of the hook keyframe). Long-form: 1280x720, one subject at 40 % or more of the height, high contrast, text
   only if the user asks (at most three words).
2. **Titles**: five options across the five formulas (the hook shortened, the number, the question, the "how X did Y",
   the studied format's title formula), each under 60 characters with the topic in plain words, each one the video
   pays off.
3. **Description**: topic and hook in line one; three to five lines of the story; a sources list from the facts
   table; chapters with timestamps for long-form; the next or previous episode link for a series; three hashtags.
4. **Tags**: five to ten plain topic words.

Ask: **"Which thumbnail (1-3) and which title (1-5)? Is the description OK?"** Stop. Then update `PROJECT_STATE.md`
with the delivery and write `projects/<slug>/PRODUCTION_NOTES.md` (what was decided, fixed and not verified; the human
process log) and the upload checklist from `publishing-analytics-skill.md` section 6.

## 9. Resuming and interruptions

- On any new message, re-read `PROJECT_STATE.md` first and continue from "next action".
- If the user changes the script after audio exists, say that audio, timings, scenes and sound must be redone from
  that line on, and ask before doing it.
- If a tool is missing (no Node, no image model, no TTS), say so at the gate where it is needed and offer the other
  path or the user-does-it option. Never pretend a step was done.
- Keep one scene in flight. If the user asks for several scenes at once, explain the rule and do the first.

## 10. The question script (copy exactly)

| Gate | Question |
|---|---|
| 1 | What are we making: (a) a Short, (b) long-form, (c) a short drama episode? How long? Any topic in mind? |
| 2 | Which story: 1-5, or another? |
| 3 | Approve the script, or what should change? |
| 4 | Who makes the voice: (a) you record, (b) you generate, (c) I generate, (d) you have the file? Then: OK to divide into scenes? |
| 5 | Build by (a) writing code or (b) image AI models? Then: approve the design bible and scene plan? |
| 6 | Scene N test frames: approve or list fixes? Scene N video with voice, sound effects and effects: approve or list fixes? |
| 7 | Final video with music, sound effects and effects: approve or list fixes? |
| 8 | Which thumbnail (1-3) and which title (1-5)? Is the description OK? |

## 11. Files a project ends with

```
projects/<slug>/
  PROJECT_STATE.md     stage, answers, approvals, next action
  STORY_OPTIONS.md     the five cards
  SCRIPT.md            facts, script, trims, hero words, beat map, sound notes, counts
  DESIGN.md            the design bible
  SCENE_PLAN.md        scenes with frames, keyframes, status
  voice/               voice.wav, words.json, audio-NN.mp3
  frames/sNN/          test frames per scene
  out/                 scene videos (voice + SFX + VFX), final video, QA
  audio/               per-scene SFX stems, music, mix, stems, cues.md
  thumbnails/          three candidates, the chosen one
  PACKAGING.md         five titles, the description, tags, the chosen title and thumbnail
  PRODUCTION_NOTES.md  the human process log
```

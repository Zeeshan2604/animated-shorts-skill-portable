---
name: image-ai-pipeline-skill
description: Making the video with image and video generation models instead of code. Style block, environment references first, character sheets, four keyframes per scene with a pass checklist, user approval, image-to-video animation with motion prompts timed to the voice, assembly with ffmpeg, the fixes that were needed on real projects, and the consistency rules. Tool-agnostic (any image model, any image-to-video model). Use when the user chose the image-AI build path.
---

# Image-AI video pipeline

Sources: the Vasa test-frame prompts (`examples/vasa_PROMPTS_example.md`: style block, keyframes, negative block,
pass checklist), the Higgsfield short-drama tutorial (character sheets, location views, fix-only-what-is-broken), and
the 24-hour channel case (environment reference first, subject reference, the Polaroid device, "the first three
scenes must be perfect"). Model names are examples; any current image model and image-to-video model will do.

## 1. What the pipeline produces

Per scene: four approved keyframes, then one or more animated clips, cut to the scene's voice. Then an assembled video
with the mix. Frame rate 30, vertical 1080x1920 (or 1440x2560 if the model allows), no text in any frame.

## 2. Prepare once per video

1. **Style block** (from the design bible): one paragraph naming the medium, the ink, the two-tone shading, the colour
   targets, the sky, the fog, the character construction, the lighting preset, and "no text, no grain, no lens flare,
   no motion blur". Paste it at the top of every prompt. Template in `templates/IMAGE_PROMPT_TEMPLATE.md`.
2. **Negative block**: everything forbidden (text, logos, modern objects for a period piece, photoreal skin if cartoon,
   blush, extra limbs, second hero object). Paste it at the end of every prompt.
3. **Environment references first, with no characters in them**: each location once, in a three-quarter view that
   shows the whole layout (the table, the path, the entrance), imperfect and well lit. Name them (CastingRoom,
   HarbourQuay). Every later image of that place attaches its reference. A short secondary room uses the main room as a
   style reference plus a description.
4. **Character sheets** (see `character-skill.md` section 11): face reference, outfit reference, detail close-ups,
   combined sheet on a plain grey background with three views (front full body with the face erased, back, face
   close-up); a second sheet per transformation; one group image for extras. A real photo can seed a subject (the
   scruffy dog) and then becomes its reference.
5. **Hero object sheet** (a ship, a bridge, a rig): front, side, three-quarter, plus its state table per beat.
6. **A continuity checklist** from `consistency-skill.md` section 6, pasted into the project state file.

## 3. Per scene: keyframes

1. From the scene plan, pick 2-4 moments (K1..K4) tied to words, each with: camera (height, distance, lens, roll),
   what is in frame, hero state, cast and expressions, light preset, mood.
2. Prompt = STYLE BLOCK + KEYFRAME + NEGATIVE BLOCK + attached references (environment, characters, hero object,
   and only our own earlier approved frames as style references; never reference-channel frames).
3. Generate four candidates per keyframe. Keep the one that passes the checklist: aspect and safe area; ink and card
   style as specified; proportions; hero object correct (rows, colours, flags, heel direction); light preset colours;
   same crowd and hats as the previous keyframe; no text.
4. If none passes, change one thing in the prompt and regenerate; do not stack changes.
5. **Send the approved candidates (one per keyframe) to the user and stop.** Wait for the OK or a fix list.

The first three scenes must be the strongest: a plain first image that animated "basic" was redone with a device (a
"before" Polaroid held by gloved hands) and became the best shot, and the device paid off at the reveal.

## 4. Per scene: animation

1. For each approved keyframe, an image-to-video generation of 5-10 s with a **motion prompt**: the camera move
   (slow push, glide along the hull, crane out), the subject's action (heels to port, flags lift, the crowd raises
   arms), what must stay still, and "no cut, no text". Use the camera numbers from `camera-skill.md` in words: "a slow
   continuous push-in, no handheld shake, roll under 4 degrees".
2. Where the model supports first and last frames, use K1 and K2 as the pair for a continuous move.
3. Review every take for: physical plausibility and weight (a silly fall was regenerated), faces staying toward the
   lens, no front/back popping, continuity with the keyframe, voice-free (we add the voice).
4. Fix only the broken part of the prompt; generate again; compare the two takes side by side.
5. Dialogue scenes (short drama): the model may generate speech from a per-character voice description; describe the
   accent as sound; listen to all takes together.

## 5. Per scene: assembly to the voice

1. Trim each clip to its words from `words.json` (or the scene audio length):
   `ffmpeg -ss 0 -t 6.4 -i clip1.mp4 -c copy c1.mp4`
2. Concatenate the scene's clips (same size and fps): a `list.txt` of `file 'c1.mp4'` lines, then
   `ffmpeg -f concat -safe 0 -i list.txt -c copy scene01_v.mp4`
3. Add the effects that must be frame-exact as overlays (`vfx-skill.md` section 5): a 4-frame white flash after the
   hook, a ring or spark sprite at a hit frame (`-filter_complex "[0:v][1:v]overlay=x:y:enable='between(n,a,b)'"`),
   crossfades at place changes (`xfade`).
4. Make the scene's SFX stem (`sound-music-skill.md` section 9): the bed plus one sound per event and effect, placed
   with `adelay`, levelled with `volume`, distanced with `lowpass` and `aecho`, panned with `pan`, summed with `amix`
   into `audio/sfx_s01.wav`.
5. Add the scene voice and the SFX stem: `ffmpeg -i scene01_v.mp4 -i voice/audio-01.mp3 -i audio/sfx_s01.wav
   -filter_complex "[1:a][2:a]amix=inputs=2:normalize=0[a]" -map 0:v:0 -map "[a]" -c:v copy -c:a aac scene01.mp4`.
   Lines start 0-3 frames after the visual reaction, never before. No music in the review file.
6. Scale or pad to 1080x1920 if needed: `-vf "scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920"`.
7. Scan for black, frozen and pop frames (`ffmpeg -vf blackdetect`, `freezedetect`); extract four frames; look at them.
8. **Send the scene file to the user and stop.** Wait for the OK. Then the next scene.

## 6. After all scenes are approved

1. Concatenate scenes in order; crossfade 6-8 frames at place or time changes (`xfade` filter), a 4-frame white flash
   after the hook (`fade` or a white clip).
2. Music and SFX per `sound-music-skill.md` (user-supplied or generated): music +3 dB, SFX -6 dB, duck under speech,
   integrated about -15 LUFS, true peak -1.2 dBTP (`loudnorm` or a limiter).
3. Final QA frame by frame and loudness; the thumbnail is the first frame.

## 7. Consistency rules specific to generated frames

- One name per reference; the same names in every prompt; never "the image above".
- One face reference per character (face erased from the full-body view).
- Choose the character sheet by the beat table (hair up before the fall, down after).
- The environment reference is attached to every image set in that place.
- The crowd's front row keeps the same hats across a scene's keyframes.
- Light preset named in every prompt; water, sky and shadow colours copied from the preset table.
- No text, letters, numbers, logos, captions in any frame; a number exists only as a physical prop.
- Keep every approved frame; later frames attach approved earlier frames as style references.

## 8. Checklist per scene

- [ ] Keyframes prompted with style block, references and negative block; four candidates each; one passes.
- [ ] User OK on keyframes before any animation.
- [ ] Motion prompts carry the camera numbers in words; takes reviewed for weight and continuity.
- [ ] Clips cut to the words; voice added; frames scanned.
- [ ] User OK on the scene video before the next scene starts.

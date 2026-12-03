---
name: consistency-skill
description: Scene, character and story continuity across a whole video. The design bible method (every item a sourced FACT or a fixed DECISION), the fixed palette and cast table, per-beat state tables for the hero object, light preset per beat, counts, the continuity checklist, the per-frame pass checklist, the frame QA scan and the timing locks between voice, picture and sound. Use before generating or rendering any frame and before every delivery.
---

# Consistency skill

Learned from: the Vasa design bible (`DESIGN.md`), its continuity checklist and frame-brief table, the bridge
pipeline's QA steps, and the review rules ("counts stay consistent", "nothing modern", "no text").

## 1. The principle

**If a thing is not on the page, it is not in the film.** Every object, colour, costume, count and light is written
down once, before any frame exists, as either a FACT with its source or a DECISION fixed by us. Generators and
animators never invent; they look it up.

## 2. The design bible (one file per video; sections in this order)

1. **Frame format and global look**: resolution and safe area, style summary, world ink and character ink values,
   colour targets, shading, depth, grain, character proportions, crowd rules, the forbidden list.
2. **Light presets** with names used in every per-frame brief.
3. **Colour palette**: a named hex table (water day, water golden, hull, trim, gilding, sail lit and shade, rope, stone,
   walls, roofs, cloth per class, skin, mud, museum interior). Use these exact values everywhere.
4. **Cast**: body and face rules, then a roles table: role, count, fixed look (clothing, hat, colours, feathers, sash),
   face per beat, which beats they appear in. Nobody is named in the voice; internal names are for continuity only.
5. **The hero object** (ship, bridge, rig): dimensions from sources, structure, colours, flags (with the decision and
   its reason), how to build it from the available models, and a **state-per-beat table** (position, heel, sails,
   gunports, flags, water line).
6. **Environments** per beat: time and weather, water, key buildings, the town, landforms, small craft, props,
   sound-only elements.
7. **Props**: every object that can appear, its spec and its source model. No prop ever carries text.
8. **Per-beat frame briefs**: script line, preset, camera, what is in frame, hero state, mood.
9. **Continuity checklist** (section 5 below).
10. **Sources**.

## 3. Fixed by decision, and why it matters

- Flags, hats, feather counts, sash colours, dog count, the side a ship heels to: decided once, written down, never
  re-decided per frame.
- Period rule: nothing modern before the epilogue; nothing from the story's century after it except the hero object.
- Names in the voice are roles ("the captain"); the bible holds the real names.
- Hex values are copied, never approximated; "red" is #a3251b, not any red.

## 4. State per beat (template)

| Beat | Hero state | Heel / tilt | Moving parts | Openings | Flags | Water line / ground |
|---|---|---|---|---|---|---|
| 1 Hook | under way, 1,300 m out | 25 degrees to port | four sails full | all open, lower row touching water | flying | at the lower sills |
| 2 Setting | moored, bow out | 0 | all furled | all closed | limp | normal |
| ... | | | | | | |

Add a **light preset** and a **crowd position** column when they change. The same table drives the voice, the frames
and the sound events.

## 5. Continuity checklist (check every frame against it)

- [ ] Counts: the same 30 sailors with the same hats each run; 2 gusts in order; 4 sails set from the launch beat on
  and 10 furled before it; 64 cannons; 150 aboard; 11 barges down and 9 back up.
- [ ] Openings and parts: lower gunport row open only in the beats where the script needs it; closed elsewhere.
- [ ] Direction: the hero heels, falls or drains the SAME way in every frame.
- [ ] Flags and devices: period-correct, identical in every beat they appear in, absent where the table says absent.
- [ ] Cast: fixed costume per role; the captain's one feather; the king only far and from behind; crowd positions
  unchanged between beats where no time passes.
- [ ] Light: the named preset per beat; water grey-green by day and peach-gold at golden; never tropical blue.
- [ ] Period: no modern object before the epilogue; nothing from the story century after it except the hero.
- [ ] Text: none, anywhere, ever (no captions, numbers, logos, signs, speech bubbles, emoji); a depth board is the only
  allowed number and only as a prop.
- [ ] Voice never changes once locked; frames match the locked words.

## 6. Per-frame pass checklist (generated or rendered stills)

- [ ] Vertical 9:16; nothing important in the top 12 % or the bottom 15 %.
- [ ] World silhouettes have the near-black ink line; characters have plum ink and are flat cards.
- [ ] Heads are white or cream beans slightly wider than tall; bodies 3.5 heads; stick limbs; dot hands; no blush.
- [ ] Hero object matches the bible (colours, rows of ports, lion, carvings, flags).
- [ ] Hero state matches the beat table (heel direction, sails count, ports open or closed).
- [ ] Sky and water colours match the preset.
- [ ] Crowd is the same people (same hats in the front row) across the beat's keyframes.
- [ ] No text.

## 7. Timing locks (what may change after what)

1. Script locked (words never change after the voice is made).
2. Voice locked; `words.json` hand-fixed. Every visual key, flash, kick and sound hit is placed from it.
3. Picture time constants locked (shot boundaries, flash frame, impact times) before the sound is made. Any later
   timing change means re-running the whole sound.
4. Each part rendered and reviewed separately; a later part must not change an approved earlier part (prove it with a
   frame diff against the approved render).

## 8. Frame QA before delivery

- Scan every frame of the render for: black frames, white frames (other than the intended 4-frame flash), frozen
  spans of 12 frames or more, and pop frames (a single frame unlike its neighbours).
- Loudness check on the mix (integrated, true peak, range).
- Contact sheets per 2 s; look at them; then a fresh verifier scores colour, lighting, ink, textures, characters,
  depth, composition out of 10 with a numbered fix list and frame numbers. Second pass on anything under 6.
- Report what was measured, what changed, and what could not be verified. Then wait for review.

## 9. When continuity breaks anyway (common causes)

| Break | Cause | Prevention |
|---|---|---|
| a prop appears from nowhere | fx spawned without a source | anything that floats off must have been on the deck before |
| crowd shifts between beats | re-seeded placement | seed the crowd once per scene; gate by beat id, never re-roll |
| the hero flips direction | mirrored camera, unmirrored state | state table drives the model; camera never mirrors |
| hats change in a flashback | different seed for "the same" group | one cast list, same ids in every pass |
| a 1628 frame has a zip or a lifejacket | model kit defaults | forbidden list in the bible; recolour and strip kit props |
| a number appears on a sign | asset text | no prop ever carries text; replace with a symbol or a blank board |

## 10. Consistency in AI-generated video (from the short-drama tutorial, 2026-11-06)

The design-bible principle is the same; the tools change. What kept a 2-minute, six-scene drama consistent:
- **One chat, one set of named references.** Every face, outfit, detail and location reference has a fixed name
  (LucyFace, LucyOutfit, CastingRoom) used in every scene prompt; never "the image above".
- **One face reference per character** (the character sheet with the face erased from the full-body view) so the
  model cannot choose between two faces.
- **A sheet per story state**: hair up with glasses before the fall, hair down without after; the edit keeps face and
  outfit identical. Choose the sheet by the beat table, not by memory.
- **One group image for all extras** in a scene, reused for every shot of that scene.
- **Location generated once in a layout-revealing view** and reused; secondary rooms from a style reference.
- **Voice descriptions per character** carried into every speaking scene; all takes listened to together.
- **Fix only the broken part of a take** ("keep the acting and camera, fix the fall and the headshot") and compare the
  two versions side by side before choosing.
- **Review each take for story logic**: the assistant's headshot among the model photos "makes no sense"; the review
  catches what the model cannot know.
- Entrances and reveals: no jumping between front and back views within one entrance; the reacting face stays in frame.

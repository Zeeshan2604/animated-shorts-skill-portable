---
name: environment-skill
description: Building the world the characters stand in. Atmosphere (sky colour stops by elevation, fog equal to the horizon colour, haze and aerial perspective numbers), background density and set dressing, foreground framing props, water, clouds, painted surfaces with their lightness and chroma targets, period rules, and the readability traps that reviewers caught. Use when designing or reviewing any scene, set, background or foreground.
---

# Environment, atmosphere, background and foreground skill

Learned from: the depth, textures, lighting and grade reports (measured on 20 reference shorts, 539+ frames), the
Vasa design bible, and the review corrections on the Vasa hook ("the scene is too empty", "the picture is flat").
All pixel numbers are at 1080x1920 unless marked "@720" (multiply @720 by 1.5 for 1080).

## 1. The look in one paragraph

A storybook diorama: a painted, slightly chunky 3D world of flat colour fields with thin painted lines, near-black
ink outlines on every silhouette and depth jump, saturated sky, fog that takes the horizon colour, a deep blurred
background on close shots and a foreground prop in about a third of them. Flat 2D character cards stand inside it.
Not photoreal, not anime. Nothing on screen is text.

## 2. Sky (covers 20-35 % of most wide frames; the single biggest colour win)

The sky is four colour stops by elevation angle, not a two-colour mix. A level camera with a 36-40 degree vertical
field of view only sees elevations 0-20 degrees, so the deep blue must arrive by about 12-20 degrees or the whole
sky reads pale.

| Preset | 0 degrees (horizon) | stop 2 | stop 3 | top | Notes |
|---|---|---|---|---|---|
| day | #d8ecf7 | #8ccbf8 at 3 deg | #4aa3f2 at 12 deg | #2a7fe6 from 30 deg | reference upper sky #5e93d9 (saturation .54), horizon 1.28x brighter than the upper sky; top-of-frame chroma C* 45 or more |
| day (proven final preset) | #b8d0ec | | | #3e7fd2 | the simpler two-stop version that shipped on the bridge |
| golden | #ffd08a | #ffad7e at 4 deg | #e9849a at 14 deg | #8c78c4 from 32 deg | the hue turns through coral, pink and lilac; never mix orange straight into blue (it passes through grey) |
| golden (proven final preset) | #8a6f8a | | | #ffc47c | horizon bright peach, top mauve |
| night-blue | #2c3f62 | | | #1a2740 | no sun; violet fog #877aea; moon glow |
| grey morning | flat #b9c3cc | | | | overcast, soft from everywhere |

Checks: day top-of-frame C* at least 45; golden C* at least 40 on every stop with no grey midband.

## 3. Fog, haze and aerial perspective

- **Fog colour equals the horizon colour.** Day: linear fog from 25 m to 300-420 m. Golden: 20 m to 360 m, peach,
  only past 50 m. A thin blue haze of about 15 % tints everything past 60 m by day.
- What it does: things at the skyline sit about 40 % of the way toward the horizon colour; their darkest pixels and
  their ink lines lift about 15 %. Near objects keep full colour.
- Haze colours per time of day: day distance is blue (hills #94cefe, cliffs lavender #a7a3af); sunset distance is
  pink and peach (#db9594, #d1a57c); night fog is violet (#877aea).
- **Lesson from the Vasa review:** a harbour hero object at 240 m must keep its full red and gold. If fog is too strong
  the whole frame sits in haze and looks pale. For a scene with a far hero, make the fog a thin blue haze that only
  tints past about 400 m, and keep the colour equal to the horizon.
- Far ink lines haze out (fog-tinted 0.3-0.6, fade 150-450 m) instead of vanishing at 260 m.

## 4. Water

Reference water is a flat, saturated vertical gradient with sparse horizontal marks and no mirrored reflections.

| Property | Target |
|---|---|
| Gradient | lighter and more cyan at the horizon, darker and deeper near the camera; 10-35 L* drop top to bottom, spread over the whole water area |
| Day colours (river) | near #0c5a8c, mid #1679ad, far #2a9cc8, crest #5fcfe6, trough #0a4774, glint #e8fbff |
| Golden colours | near #23306a, mid #3e5594, far #b98a9e, crest #d9a088, trough #1a2350, glint #ffe2b0 (saturated violet-blue, never a dull navy) |
| Brackish harbour (Baltic) | #4f7f8a surface, #2f5560 in shadow, #d9e6ea sparkle only along the sun line; never tropical blue |
| Marks | short arcs 12-30 px wide, 3-6 px tall, aspect 2-7, within 9 degrees of horizontal on screen; crest +8 to +13 L* with a trough -8 to -9 L* right under it |
| Mark density | thins toward the camera: far 1.5-5 % of area, mid 0-1.6 %, near 0-0.9 %; never 4-12 % everywhere |
| Glints | a few long thin lines 1-3 px by 30-100 px |
| Reflections | none of geometry; a sky-colour band at the horizon and blobs of warm light at sunset |
| Shadow on water | the hero object's cast shadow is a real dark shade colour on the water |

Marks drawn as randomly turned short arcs foreshorten into horizontal dashes from any camera heading; strokes drawn
along one axis turn into vertical streaks when the camera looks along the river.

## 5. Clouds

- A chain of 6-9 round lobes, biggest in the middle, a cauliflower crown, a flat soft bottom. 100-640 px wide.
- Three tones, no outline (9 of 11 reference clouds): day lit crown #fbf8f1, mid #e1e5f3, lavender-blue underside
  #c3cbe9 (underside mostly in the bottom third). Golden: #ffd2a8 / #f2a08f / #a98fc4. Never tint a white cloud
  orange; it cannot make the cool belly.
- Edge ramp 8-20 px (small far crisp clouds 2 px with an ink rim are the exception).
- A few big ones low over the far shore; none pasted flat; never one flat tone.

## 6. Painted surfaces (flat colour fields, thin lines, no grain)

The reference paints every surface as a few flat colour fields with a gentle broad drift. Painted lines (board gaps,
mortar, tile joints) are thin and lighter than the ink outline: about 0.7-0.9x the ink width and half its contrast.

| Surface | On-screen target (sun) | Lines | Notes |
|---|---|---|---|
| Deck planks, wood | L* 72-80, C* 35-55, hue 70-78 degrees (#f8bb60 / #dea04b class) | gaps 3.6-4.8 px, about 4 % of the board pitch, dark brown #571e00-#6b2903, 40-48 L* deep | sunlit lip +4 to +7 L* on one edge, shaded lip -3 to -6 on the other; rare knots, small nails, butt joints; board-to-board L* std 1.2-4.2 |
| Timber in shade | L* 27-35 (#77331b, #632918) | | never a black band |
| Stone, slabs | L* 60-73, C* 5-16 (#c2b2a5 / #cdbdb0 blocks, #eadabc plaza) | mortar 2.8-4.5 px wide, 14-21 L* lighter-than-ours (#87796c class) | top bevel +5 L*, bottom -3; 2-4 px speckles, hairline cracks; running bond; no cobble polka dots (use staggered setts) |
| Plaster facades | cream #f3e6d2, salmon #e58e6e, red #df585d; timber #804937 | window trim white #fceed5 with a thin dark line | glass mid-tone blue-violet #6670b0 with two diagonal glints and light reflections; curtains pink in a third of windows; louvred shutters |
| Roofs | terracotta #dc8872 / #c87563 / #ec9c87 at L* 64; slate #bdbfc6 / #9292a4 at L* 74 | joints 3.3 px, only 10 L* deep, no outline per tile | course shadow carries the pattern |
| Grass | #71b038 / #7dbf3f at L* 62-66, C* 55-64 | | broad soft variation (16-40 px autocorrelation, +-4 L*), sparse tufts and white/yellow/pink flowers; shadow on grass goes teal #305c54 |
| Sand, dirt | flat, very low noise: #b0937f, #c58b43, #b99260; golden #e3b46b | | sparse cream pebble dabs; ground shadows go blue-violet #4b3c5a or warm mauve #806154 |
| Rocks | two flat planes: warm lit (#caae98, #ddc0a6) and cool shade (#60737c, #868784) | almost none | |
| Iron, metal | blue-grey mids #586076 / #8790a6, a broad bright band #e8e7df on 25-30 % of the area, darks stop at L* 19 (#282f41) | | the painted highlight band is what makes it read as metal; a single soft specular highlight is allowed on metal only |
| Dark materials | coloured darks at L* 16-22: navy #262c51, aubergine #2e2439, plum #3d2530, oxblood #4d2725 | | never pure black; the frame's darkest 0.5 % should be a warm (35,19,20), not (2,0,13) |

Texel density: textures are magnified at most 2-6 screen px per texel; 1000 texels/m for a deck seen from 0.5 m,
500/m for stone seen from 3 m, 96 px/m for facades. Painted lines sized to land at 1.2-2 px at the typical distance.
Never paint a line along an edge that is also a geometry edge (the ink already draws it; doubles never occur).

## 7. Background density ("add life, not noise")

The review caught the Vasa harbour as too empty. The fix list is the rule for any wide:
- Two or three secondary vessels or vehicles of the period (moored ships, fishing boats with nets drying, a ferry
  raft with horses far off), a working crane, church spires and the keep readable behind the town, chimney smoke
  drifting, birds as small effect cards, the industrial place the story names (the shipyard with a half-built hull
  and timber piles), trees on the bluffs and the island, more small craft trailing the hero.
- **Every new thing must be readable at half size.** If it is not recognisable in a 540-px-wide still, cut it.
- Background crowds stand still unless cued; formations hold while a crane or truck move supplies the motion.
- Background distance mix in the reference: a near wall 58 %, mid distance 23 %, far 20 %. Most shots have something
  close behind the character.
- Nothing in the world may block a camera: run a sight-line test from every camera key and cull or move what crosses it.

## 8. Foreground framing props

- About a third of medium shots and close-ups have a near object (reference: 38 % of MS/CU, 39 % of CU).
- Place it at 0.3-0.5 x the focus distance, covering 10-25 % of one frame edge: a rail post, a chain link, a flag,
  a spectator's shoulder or hat, barrels, a coil of rope, a bollard with a mooring line, a basket of fish, a lantern
  post, a dog, a child on a father's shoulders.
- The lens blur makes it soft: sigma 4-8 @720, a 15-24 px disc at 1080.
- **Recognisable or gone.** A bush cut by the frame edge reads as a green ball; a prop within about 2 m of the lens
  becomes a huge cut-off blob. Keep a clear lane of 2.5 m in front of every camera position and re-check every prop
  whenever a camera moves.
- Railings at chest height cross torsos; put the lens about 2.5 m up so rails cross legs instead.
- A swing drawn as one rope behind a child reads as a hanging: two ropes to a wide plank, the child between them,
  an A-frame whose legs clear the arc.

## 9. Composition of the world in frame

- Horizon at y = 0.45 of frame height (IQR 0.39-0.50) on full, wide and extreme-wide shots.
- Vertical frame safe area: faces and the hero silhouette inside the middle 80 % of the height (player UI covers the
  top 12 % and bottom 15 %).
- Characters sit in the middle of the vertical frame; the lower body is where captions would go.
- Period correctness: a flag with a red and yellow star reads as Vietnam; use the period flag (St George's cross for
  England 1831; a blue two-pointed flag with a yellow cross for Sweden 1628). Painted signs lit by a side sun go
  grey-blue; give sign faces an unlit material. No modern objects in a period frame (plastic, glass bottles,
  wristwatches, cameras, phones, zips, sneakers, lifejackets, hydraulic cranes).
- **No text anywhere, ever.** Numbers may exist only as a physical prop (a depth board), never as a caption.

## 10. Time of day is a story choice

Light the scene at the hour the facts give (a Sunday 4-5 pm departure is late afternoon, sun at 28-32 degrees, not
noon at 48). Then move the hour with the beats: day for the setup, golden for the fall and the mystery, night-blue for
the explanation, lamp interior for the inquiry, grey morning for the epilogue. See `lighting-skill.md`.

## 11. Environment checklist per shot

- [ ] Sky stops deep enough that the top of frame is saturated.
- [ ] Fog = horizon colour; hero object keeps full colour; far things paler and bluer.
- [ ] Water has a depth gradient, sparse horizontal marks, a shadow under the hero.
- [ ] Clouds three-toned with a lavender underside.
- [ ] Surfaces at their L* / C* targets; lines thin and lighter than ink; no black areas.
- [ ] Background has period life readable at half size; crowds still unless cued.
- [ ] Foreground prop in about a third of MS/CU, recognisable, 2.5 m clear of the lens.
- [ ] Horizon near 0.45; safe area respected; no text; period-correct props and flags.

## 12. Locations for AI-generated video (from the short-drama tutorial, 2026-11-06)

- **Design the room for the blocking** before generating it: a table for the director, a clear path for the models,
  space for the heroine to walk in. Write the layout as a list of what must exist and where.
- **Generate the location in a three-quarter view** that shows the whole layout (the table, the runway, the entrance).
  A straight-on view looks good in one shot but leaves the video model guessing the rest of the room when the angle
  changes; showing more of the same layout keeps the location consistent from shot to shot.
- **A secondary room that appears for one 10-second scene does not need its own location image**: use the main room
  as a style reference and describe the new space in the prompt.
- **Busy where the story is busy.** An empty runway did not read as a casting; models waiting in the background fixed
  it. The same rule as section 7: add life, not noise.
- **Period look lives in the character and location prompts** (lighting, colour, film texture named explicitly), not
  only in the grade.
- Realism is the differentiator for this format: a scene that looks like a clip from a film beats the feed.

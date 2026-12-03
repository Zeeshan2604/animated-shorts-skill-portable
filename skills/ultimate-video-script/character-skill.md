---
name: character-skill
description: Character design, expression and animation for flat cartoon cards in a 3D world. Bean-head and stick-limb proportions with numbers, ink weights, the face library (eyes, brows, mouths per expression), blinks, reaction timing, walk and march mechanics, action timing (wind-up, strike, impact), turns, crowds, costume rules, and keeping faces and limbs consistent across shots. Use when drawing, posing, animating or reviewing any character.
---

# Character skill

Learned from: the characters report (96 reference frames, 38 head fits, 15 full bodies), the motion report, the
lighting report's card section, the bridge's final values and the Vasa design bible. W = head width, HH = head height,
u = 1 % of W. Reference pixels at 720p.

## 1. The character in one paragraph

A flat 2D card standing in the 3D world, always facing the camera. A bean head slightly wider than tall with a faintly
pointed crown and a narrower chin, a plum ink outline thicker on the shadow side, two simple eyes, tapered brows, a
small mouth, no nose, no blush, no eye highlights. A small bean torso on long legs drawn as single thin ink strokes,
ink-dot hands, short feet strokes. About 3.5 head-heights tall. Bright white or cream face. Everything animates on
ones with no squash, stretch, smears or line boil.

## 2. Proportions

| Part | Adult | Kid | Notes |
|---|---|---|---|
| Total height | 3.5 HH (3.3-3.7) | 2.7-3.0 HH (2.85 proven) | kid heads almost adult-sized; only the body is shorter |
| Chin to torso bottom | 1.1 HH (0.9-1.23) | 0.85 HH | stout officer 1.15 |
| Torso bottom to sole (legs) | 1.4 HH (1.2-1.54) | 1.0 HH | stout 1.32 |
| Torso width | 0.80 W (0.58-0.97) | 0.72 W | stout 0.92 with a rounder belly |
| Head H/W | 0.93-0.94 (front), 1.02-1.04 (three-quarter) | same | slightly wider than tall |
| Head shape | superellipse: crown exponent 1.75 (slightly pointed), jaw 2.3 (fuller), egg taper -0.12 (narrower chin), 8-10 % bulge toward the facing side, tilt +-4 degrees, 0.8 % soft contour noise | same | per-character seeded variation: H/W +-0.04, exponents +-0.15 |
| Legs | one ink stroke 0.055-0.058 W, no knees, slight bow, A-stance (feet 0.45 W apart, hips 0.3 W) | same | never a tube with a rim |
| Arms | one stroke about 0.052 W, no shoulders or elbows, hang outside the bean | | back arm drawn before the torso, front arm after when it holds a prop |
| Hands | filled ink dots 0.08-0.15 W (about 0.11) | | no fingers; props held by the dot |
| Feet | strokes 0.15-0.25 W long, about 0.07 W thick, pointing outward (front) or forward (side) | kid: white with an ink rim | |
| Neck | none; the head overlaps the torso top | | |
| Torso shape | vertical bean, widest at 60-70 % of its height, fully round bottom, top hidden under the head | | not a rounded rectangle |

## 3. Ink

- Colour: dark plum **#241726** (reference core #201628-#2f1d28); under orange light it goes warm (#5d2c19-#6e3e30).
  Never crushed to black on screen.
- Outline width about 5 % of W on head and torso, with a thick/thin ratio of about 3 : 1: w = w0 x (1 + 0.45 cos(angle
  - thick angle)). The thickest point sits at the bottom-shadow side (about 64 degrees for upper-left light) and moves
  to the other side when the light comes from the right.
- Hats and props 0.85 x w0, uniform, round joins. Brows tapered 5u to 2.5u. Eye lids and dashes 3.8u. Mouth 4u.
  Clothing seams 1.5-1.8u (about 0.4 x the outline).
- The world ink never outlines the cards; cards carry their own ink (4.6 px at 720p vs the world's 3 px).

## 4. Face library (eyes at the head centre line, 0.26 W apart; brows 0.20 W above; mouth 0.20 W below; everything slides
0.07-0.08 W toward the facing side; no blush, no catchlights)

| Expression | Eyes | Brows [inner, outer] in u (+ = down) | Mouth |
|---|---|---|---|
| neutral | lidded half-disc under an 18u lid line (deadpan) | [0, -1] | dash 11u, tilted 0.8u (smirk) |
| stern | lidded | [+3, -2] (V) | frown arc 13 x 3.5u |
| grin | happy arcs 16 x 6u | [-3, -3] | D 24 x 8u with a white teeth band |
| laugh | squeeze > < | [-4, -4] | open D 32 x 11u with tongue |
| whistle | closed dashes | [-2, -4] | small o 7 x 8u shifted +4u |
| nervous | small ovals 6 x 9u | [-3, +2] (worried) | wave 18u; a sweat drop |
| shock | white circles 22u almost touching (gap 2u), pupils r 3u | raised arcs -7u | tall O 18 x 22u |
| relief | happy arcs | [-2, +1] | wide smile arc 22 x 6u |
| dazed | spirals r 8u | [-3, +2] | small wave |
| pained | squeeze (back eye) + lidded (front) | [-3, +2] | teeth box 24 x 8u, 3 dividers |
| smile | dot ovals 7.6 x 11u | [0, -1] | smirk arc 14 x 4u |
| smile_closed | happy arcs | [0, -1] | smile arc 16 x 4.5u |
| proud, cold, sad, asleep, surprised, squint, shout | build from the parts above | | |

- Default eye is the lidded deadpan half-disc, not a cute dot. Shock eyes are big and nearly touching.
- Mouth interior #54212a-#5c222b; tongue #e86e78; sclera white; sweat #9fd4ff.
- Side and three-quarter views: one eye at hx + 27u, features slide 0.1-0.15 W toward the facing side, a tiny nose tick
  on the facing side only, hair or hat wraps the back, torso narrows to about 0.6 W, far leg darker. No skin-bump nose,
  no ear.
- Optional per-character quirk: the facing-side brow 2u higher (skeptical).

## 5. Colour and shading of the card

- Skins #ffe2c2, #f5c9a0, #ecd0b6, #c99067, or townsfolk white #fbf8f4. Faces must land at brightness >= 0.85 on
  screen (reference 0.93).
- Head shading: a soft crescent on the side away from the light, full shadow only in the outer 30 %, fading over
  75-110 degrees; multiplier x(0.96, 0.86, 0.84) on skin, x(0.92, 0.90, 0.96) lavender on white heads. Not a hard cel step.
- Torso: broader gradient 1.0 to 0.55-0.66 (shift 0.55 R, blur 0.18 R); optional 2u light rim inside the shadow edge
  at 55 % alpha.
- Grain: none (at most 2 % multiply, default off).
- Dark clothes are coloured darks (#3a3d47 felt, #1f2233 doublet), never black, so the plum outline still reads.

## 6. Costume and props

- At most about 5 elements per torso: buttons (dots 0.04-0.06 W), pocket, belt, tie, collar, stripes. Flat fills with
  thin inner lines.
- Hats sit low, covering the top 25-40 % of the head; the base edge follows the skull as a shallow smile curve (sag
  0.05 W); they tilt with the head; the brim sticks out on the facing side. Under a brim the brows drop to -17u.
- Props outlined at 0.6-1.0 x the outline weight and held by the dot hand (a rifle: a 5u wood band plus a 2.4u steel band).
- Period dress from sources (1620s: close doublet, knee breeches, falling-band collar, broad hat cocked to one side;
  sailors: jacket and short trousers with a contrast strip down the seam). Nothing modern in a period frame.
- Each role keeps the same clothing, hat and colours in every frame (the captain: one white feather; the admiral: two
  feathers and a red sash; the king: only ever far away with his back turned).

## 7. Poses

- Torso lean 3-8 degrees; head tilt +-5 (three-quarter views up to 19).
- One arm usually doing something (pointing, holding, raised) while the other hangs. Feet turned outward. Bodies
  are rarely mirror-symmetric.
- Crowd: many cards, each slightly different hat and colour; never two identical neighbours; all face the camera.

## 8. Animation timing (all measured)

| Item | Rule |
|---|---|
| Drawing rate | on ones: a moving character changes every frame; a static one is pixel-identical |
| Blinks | every 0.5-2.3 s; 4 frames: half, shut, shut, half; plus a blink across every expression swap (the shut frames hide the swap) |
| Reactions | expression or action change lands 0-3 frames BEFORE the word onset; swaps are instant (1 frame) |
| Walk step | 9-12 frames per step (2.5-3.3 steps/s); a march at 2.6 steps/s is 11.5 f per step |
| Body bob | 3-7 % of height peak to peak, lowest at foot contact: march 5 %, stroll 3 % |
| Lean cycle | 1 degree at passing to 5-7 degrees forward at contact, in phase with the bob |
| Leg action (side view) | thigh swings +-35-45 degrees; knee rises until the thigh is nearly level at passing (high-knee strut) |
| Feet | planted: the stance foot moves with the ground at <= 1 px/f while the ground moves 7 px/f; stride tied to speed so feet never skate |
| Arms | noodle arms hang or hold props; small swing |
| Idle in holds | none: standing figures are frozen except an acting beat (a head loll of 12 degrees in 9 f, held 20 f, back in 9 f) |
| Extras | hold still except on cue windows (cheer on "pride of the whole town", on "tourists") |
| Anticipation and strike | wind-up 3-4 f, held 6-7 f at the top, a 1-frame strike on the word onset, impact flash and a 4-5 frame ring |
| Jump | 2-3 f crouch, no overshoot |
| Turns | 1-4 frames; front to back about 2 f; back to front can be a 1-frame swap; never pop the view in the middle of a camera glide |
| Squash, stretch, smears, line boil | none |
| Talking mouths (if ever) | smooth shapes on ones (line, teeth rect, open with tongue, wide), leading the voice by 0-1 f |
| Sitting in water | a motivated bob of 0.03 m at 0.35 Hz is fine |

## 9. Consistency across shots (faces and limbs)

- One drawing spec per role; every card is generated from it with a seed, so the same character has the same head
  shape, tilt, bulge side and quirk in every shot.
- Counts stay exact (the same 30 sailors with the same hats in every pass of the test).
- The facing side, and therefore where the features slide, is chosen per key, not per frame.
- Light direction on the card is worked out per shot and quantised to 45 degrees so the thick side of the outline and
  the crescent match the scene sun.
- A character that leaves a shot and returns keeps the expression state the story left it in (dripping, hat one size
  taller, arms still raised).
- Check sheet: render one still of each role next to the spec; compare head H/W, limb width, hand size, feet, brow
  weight, eye spacing, face brightness.

## 10. Character checklist

- [ ] 3.5 HH adults, bean head H/W 0.93, chin taper, crown point, tilt, side bulge.
- [ ] Stick limbs 0.055 W, dot hands, short feet, bean torso, no neck.
- [ ] Plum ink with 3:1 thick/thin on the shadow side; never black on screen.
- [ ] Lidded deadpan default; eyes 0.26 W apart; no blush, no catchlights, no nose in front view.
- [ ] Face brightness >= 0.85; soft crescent; torso gradient.
- [ ] Blinks 0.5-2.3 s, 4 frames, on every swap; reactions 0-3 f early.
- [ ] Walk 9-12 f per step, bob 3-7 %, lean 1-7 degrees, planted feet.
- [ ] Extras frozen unless cued; no idle loops; no squash or boil.
- [ ] Costume fixed per role; period-correct; counts exact.

## 11. AI-generated realistic characters: keeping the same face and body in every shot

From the short-drama tutorial (Higgsfield AI, transcribed 2026-11-06). These rules are for photoreal video models; the
cartoon rules above still apply to drawn cards.

1. **Generate the face first, alone**, several options; reject any where the face looks washed out. Describe the
   period look in the same prompt (for the example: early-2000s lighting, colours and film texture) so the character
   already fits the world.
2. **Name every reference** (LucyFace, LucyOutfit, RaphaelNecklace) and use the same names for the whole project, so
   an older version is never picked up by mistake.
3. **Generate the outfit as its own reference** (or upload one and say which details to keep).
4. **Combine face and outfit into one character sheet** with three rules: a plain grey background (not white or
   black); three views (full body front, full body back, close-up of the face); **erase the face from the full-body
   front view** so the video model has exactly one face reference to follow.
5. **Make a second sheet for any transformation** (hair down, glasses off, a new look) by editing the first sheet,
   keeping face and outfit identical.
6. **Small details get their own close-up** (jewellery, a necklace, a badge) attached alongside the face and outfit
   references.
7. **Extras are generated as one group image** (different faces, different poses, one dress code) and that single
   image is the reference for the whole crowd scene.
8. **Each character gets a voice description** carried into every scene where they speak (see
   `voice-narration-skill.md` section 8).
9. **Performances are written as changes**: "Lucy apologises nervously; Raphael's boredom turns into curiosity", and
   the blocking is spelled out ("he gets up from the red chair, leaves the table, crosses the floor toward her").
10. **Keep the reacting face toward the camera** and move closer for reactions; a face that turns away loses the beat.

Check per generated shot: same face as the sheet close-up, same outfit details, same hair state for the story moment,
same jewellery, voice matches the description.

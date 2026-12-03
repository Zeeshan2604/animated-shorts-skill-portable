---
name: vfx-skill
description: Visual effects for narrated shorts and dramas: impact flashes and rings, bursts, sparkles, splashes, dust, speed lines, music notes, stars and spirals, light shafts, smoke, sun halos, the white flash after the hook, whip blur, water foam and debris. When each effect fires (timed to words and impacts), how big and how long it is, how it is lit and layered (flat cards on the no-ink layer, HDR only on emitters), the nothing-pops rule, and how to do the same with image AI or ffmpeg overlays. Use when planning or reviewing any scene's effects.
---

# VFX skill

Learned from: the style bible (effects measured across 20 reference shorts), the motion and depth reports (impact
timing, bloom calibration), the bridge and Vasa effect cards, and the sound cue sheets (every effect has a sound).
Frames at 30 fps; px at 1080x1920 unless marked.

## 1. The rule in one paragraph

Effects are flat 2D cartoon sprites composited into the 3D scene, drawn in the same ink and flat colours as the
characters, never photoreal particles. Each effect is short, lands on a word or an impact, and has a sound. Nothing
appears from nowhere: anything that flies off, floats, or breaks was in the frame before. Only emitters (sparks, fire,
lamps, the sun) carry HDR values and bloom; everything else stays crisp.

## 2. The effect library (what the reference uses)

| Effect | Looks like | Size | Duration | When it fires | Sound pair |
|---|---|---|---|---|---|
| Impact flash + ring | 1-frame white or pale flash on the contact point, then an expanding ring of 4-5 frames | ring grows to about 2-3 x the object | 5-6 f total | on the word onset of the hit (hammer blow, bolt snap, slap) with a 7-frame camera kick | steel tink / crack / thock |
| Burst (glow or aura) | a star of 6-8 short strokes plus a soft glow | 0.5-1.5 m | 5 f | on surprise, a magic moment, a spark | ping, chime |
| Sparkles | 3-6 four-point stars, staggered | 0.1-0.3 m each | 8-15 f, each star 4-6 f | on a reveal, gilding, a clean result | triangle ting |
| Splash | a crown of white-edged arcs plus droplets raining back; several sources along a long object | up to the object's width | 8-20 f, droplets to 30 f | on water contact, one source per impact point | thump, slap, water body, spray |
| Foam and bubbles | white foam along a submerged edge; bubble strings from openings | | as long as the edge is under | while something sinks | deep rush, bubbles |
| Dust puff | 2-4 round lobes, flat tone, soft edge | 0.3-1 m | 10-15 f, fading | on a landing, a fall, a door, boots on dry ground | scuff, thud |
| Speed lines | 5-9 straight strokes trailing the mover | the length of the move | while moving fast | on a dash, a fall, a whip | whoosh |
| Music notes | 1-3 quavers rising and fading | 0.2 m | 20-30 f each, staggered | on whistling, singing, a music box | the melody itself |
| Stars and spirals | 3 small stars orbiting, or spiral eyes on the card | | while dazed | after a knock | woozy slide |
| Sweat drop | one pale blue drop by the temple | 3 x 5 u of head width | the length of the nervous line | on "nervous" | none |
| Light shaft | a soft wedge from a window or between rigging, dusty, edge about 48 px | | static per shot | interiors, forests, sails | none |
| Smoke and steam | 3-6 soft grey puffs rising and widening, on the no-ink layer | | 30-90 f | chimneys, a cannon's one white puff, a kettle | the source's sound |
| Sun disc and halo | an HDR disc (x3) plus a flat additive halo sprite of 2.2 x the disc radius at alpha .35 | halo half-fall at 13-26 % of frame width | static per shot | golden hour, backlit | none |
| Sparks | tiny HDR points (x8) with a short tail | 2-6 px | 4-8 f | metal on metal, the snap | tick, crack |
| White flash | a full-frame white of about 4 frames | full frame | 4 f | right after the last word of the hook | reverse swell + a button chord |
| Whip blur | directional 12-tap smear along the pan | | 7-25 f | at most one whip pan per video | whoosh |
| Debris | planks, hats, oars, barrels floating or tumbling, each already present before | | until off-screen | after a collapse or sinking | clatter, splash |
| Cheer arms, hats in the air | crowd cards raise arms; a few hats thrown and caught | | 20-40 f | on the cue word ("pride of the whole town") | cheer swell |

## 3. Timing rules

- Effects fire 0-3 frames **before** the word they belong to, like every reaction.
- An impact is: 3-4 f wind-up, 6-7 f held, 1-frame strike on the word, flash on that frame, ring 4-5 f, camera kick 7 f
  flipping sign every frame, push-in stops at the hit. The burst or ring is never longer than 6 f; a 9-frame burst
  read as slow and was cut to 5.
- Counted events get one effect each, accelerating (eleven glugs for eleven barges; nine pops for nine barges rising,
  pitch rising with them).
- Water: a splash crown per impact point, foam along a submerged rail while it is under, bubbles from every opening,
  ripples widening for 2-3 s after; the stern settles before the bow (weight, not drama).
- Nothing pops: props that float off were on the deck in the previous shot; smoke starts thin; debris enters from
  where it was.
- Frozen extras: an effect on a background card is a cue, not idle motion.

## 4. Look rules

- Same ink and flat colours as the cards: plum ink on effect cards, two or three flat tones, no gradients except the
  soft edge of dust, smoke and light shafts.
- Effect cards live on the no-ink layer so the world ink never boxes them; they are camera-facing billboards lit by
  the scene light (no emissive) except emitters.
- Bloom threshold 1.0: only HDR emitters glow (sun, lamps, fire, sparks, gilding). White splashes and faces stay crisp.
- No film grain, no lens flare, no motion blur other than the one whip pan.
- Scale with distance: an effect that reads at half size in a still is right; one that is cut by the frame edge or
  within 2 m of the lens is removed.

## 5. How to build them

**Code path** (`code-templates/bridge/toon.ts` and `cast.ts`): effect sprites are drawn with the same `Pen` API
(notes, bursts, splash, stars, dust) and pooled as `Fx` cards on the `NOINK` layer; each has a start time from
`words.json`, a lifetime in frames and a position in the world; the sun disc and sparks are HDR materials; the white
flash and crossfades live in `story.ts` (`FLASH_AT`, `XFADE`); kicks in `KICKS`. Every effect gets a row in the sound
event table (`code-templates/audio/sfx.py`).

**Image-AI path**: write the effect into the keyframe and the motion prompt in words ("a white splash crown at the
bow, droplets raining back; three music notes rising from the whistler"); for frame-exact hits add an overlay in
ffmpeg: a 4-frame white flash (`fade` or a white clip in `xfade`), a transparent PNG ring or spark sprite with the
`overlay` filter at the hit frame, a crossfade at place changes. Keep overlay sprites in the same flat style.

## 6. Per-scene VFX list (fill it in the scene plan)

| Scene | Word or event | Effect | Size | Frames | Layer | Sound |
|---|---|---|---|---|---|---|
| | | | | | | |

## 7. Checklist per scene

- [ ] Every impact has a flash, a ring of 4-5 f, a kick and a sound, landing 0-3 f before the word.
- [ ] Counted events have one effect each.
- [ ] Nothing pops into existence; debris and smoke have sources.
- [ ] Effects in the card style, on the no-ink layer, no glow except emitters.
- [ ] Readable at half size; nothing cut by the frame edge; nothing within 2 m of the lens.
- [ ] The white flash sits right after the hook's last word (4 f) and nowhere else.

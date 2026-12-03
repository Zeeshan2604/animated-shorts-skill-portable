---
name: lighting-skill
description: Cinematic lighting numbers for the storybook cartoon-3D look. Light presets (day, afternoon, golden, night-blue, lamp, grey morning) with sun azimuth and elevation and lit/shade colours, key direction mix, shadow colour rules (warm by day, violet-blue at sunset), diffusion and shadow edge softness, how character cards take light, contact blobs, glows and bloom, specular, light pools, and lighting that changes with the story beats. Use when setting or judging the light of any shot.
---

# Lighting skill

Learned from: the lighting report (67 reference study frames + 539 frames for stats), the depth and grade reports,
the proven final values of the bridge short after four verifier rounds, and the Vasa reviews. Azimuth is measured from
the shot camera's forward axis: 0 = sun straight ahead (backlight), +90 = screen right, 180 = behind the camera.
Pixel widths are at 720p unless marked.

## 1. The lighting in one paragraph

Warm key light, cool shadows, bright faces. Shadows are a second painted colour, not a darker version of the lit
colour: by day they keep the surface's own hue at about half the brightness; at sunset they turn violet-blue. The sun
is placed relative to each shot's camera and frozen for the shot: side-back by day, backlit at golden hour. Character
cards stay bright (never below 86 % value) and take the colour of the light. Glow exists only on things that emit
light. No ambient occlusion, no rim lines, no film grain.

## 2. Light presets (proven values; numbers in brackets are linear RGB multipliers)

| Preset | Sun az / el | Key colour | Lit / shade / lift | Sky top to horizon | Shade character | Other |
|---|---|---|---|---|---|---|
| **day** | az 75, el 48 (upper left, side-back) | warm white #fff3e0 | lit [1.58, 1.50, 1.33], shade [.30, .29, .36], lift [.05, .06, .11] (cool tint only in shade) | #3e7fd2 to #b8d0ec | cool blue-grey #4c4a5c tint in shade only | fog = horizon, 25 to 300 m, saturation x1.08, about 15 % blue haze past 60 m; contact blobs under feet; cards do not cast |
| **afternoon** (4-5 pm) | az as day, el 28-32 | #fff0d0, a touch warmer, not orange | as day with slightly lower sun intensity and raised sky fill | hazier blue with a warm band near the horizon | | thin veil of high cloud; longer soft shadows; keep day luma and chroma targets |
| **golden** | az 6-15, el 7-9 (backlit, sun just outside the frame edge) | #FFB36B x1.5 (#ffab5e) | lit [1.42, 0.79, 0.48], shade [.18, .21, .72], lift [.035, .03, .075] | #ffc47c to #8a6f8a (or #443876 top, #ffd08a horizon) | violet-blue (a facade reads about #444380), never brown | sun disc #ffcf9e / #ffd9a0 with bloom and a halo sprite; peach fog #f4c68c only past 50 m, 20 to 360 m; real long card shadows toward the camera plus a light contact blob |
| **night-blue** | no sun; cool skylight from above | | | #1a2740 to #2c3f62 | deep blue #141c33 | lamps and lanterns are the only warm light; violet ambient; moon glow #bdd4f7 |
| **lamp** (interior) | one warm candle or lantern key | #ffb469 | | no sky | brown-black #241a14 | light patches on walls and faces are colour replacements (a yellow patch on a green wall) |
| **grey morning** | overcast, soft from everywhere | | | flat #b9c3cc | mild | 1961 epilogue only |

Per-shot overrides are allowed (a facade that must be front-lit gets az 120 for that shot). The sun is **frozen per
shot and camera-relative**, so screen-right stays screen-right across the cut.

## 3. Key direction (measured mix)

| Light | Direction mix | Shadow direction |
|---|---|---|
| Day | 6 of 20 side-back from screen right (az 50-70, el 40-55); 7 frontal-soft on facade shots (az 150-170); 2 top (el 65) | rail posts and carriages cast lower-left; a small blob under each figure |
| Sunset | 10 of 15 backlit (az 0-40, el 3-15) | long shadows toward the camera |
| Night | blue ambient plus warm street lamps and lit windows | boot shadows go purple |
| Interior | a window shaft from one side, or a bare bulb pool overhead | window-light stripes cross faces |

Avoid flat front light. The bridge's first pass had 29 of 41 camera keys lit from behind the camera and read flat.

## 4. Shadow colour rules (the biggest single visual gain)

| Situation | Rule | Numbers |
|---|---|---|
| Day, same surface | shadow = about 0.5 x lit, same hue, slightly MORE saturated | per channel shade/lit R .54-.56, G .46-.50, B .47-.50; wood #e8b471 to #9f6f39, grass #6ca937 to #518c27 (stays green), grey metal goes bluish (#444a54 to #32384c) |
| Deep form shadow (turned-away side of a mast) | down to 0.07 x | #de9c41 to #3e2b1d |
| Sunset, ground | shadow is a violet-blue REPLACEMENT colour; blue channel 1.35-3x the lit blue | sand #db9044 lit to #5b5173 shade; shadow L* about 35, b* -20 to -30 |
| Interior light patch | the patch is a colour replacement, not an additive light | green wall #76b27f to yellow patch #d6c33b (blue x4.85) |
| Lit/shadow ratio on the same material (linear) | 2.8-4.4 : 1, median about 3.5 day, 4 golden | shadow L* 42-55 by day (#6a6d92, #7481b8, #5e6474) |

These ratios cannot come from light intensity alone. Implement them as a two-tone material: albedo x mix(shadeColour,
litColour, sunVisibility x soft terminator). The hemisphere and fill lights then do nothing in shade.

Grade checks that follow from this: day dark band hue 20-60 degrees with chroma at least 10 (warm darks, dark-zone
a* about +12); sunset darks magenta-red (hue 8) with warm brights, so brights minus darks on b* is about +26; night
darks violet (hue 300).

## 5. Diffusion and shadow edges

- In-focus shadow edges are crisp: 3-12 px @720 (0.4-1.7 % of frame width). A sun patch through rigging is 7-12 px.
- Very soft shadow edges in the reference (16-124 px) are all in depth-of-field-blurred foreground. Softness comes
  from the lens blur, not from a big light. Keep the shadow map crisp (4096 map, PCF soft).
- A dusty sun shaft through a window has a 48 px edge (volumetric); the only truly soft light in the set.
- **No ambient occlusion.** Contact is the ink line plus a cast or blob shadow. Only small props on a surface get a
  short 8-11 px ramp of about 25 % darkening, and that is their cast shadow.
- Thin high cloud for an afternoon: lower the sun a little, raise the sky fill, keep edges crisp.

## 6. Character cards under scene light

| Property | Reference | Rule |
|---|---|---|
| Head value | V .97 (never below .86) in every light; faces at brightness about .93 | heads must render light; a face at .62 reads as a grey sticker |
| Head tint | takes the light colour: day #f8f1ef, sunset #fddeb6, warm lamp #fcdfbd, moonlight #b1ace7, window light #d9b5e7 | tint the card by the scene key colour; white heads give saturation .03 day, .23 sunset, .21 night |
| Side gradient | about 14 % darker on the side away from the key across the head (range 5-36 %); top about 11 % brighter | soft crescent on the far 30 % of the head: 0.88-0.89 x, lavender for white heads x(0.92, 0.90, 0.96), warm for skin x(0.96, 0.86, 0.84); not a hard cel edge |
| Torso gradient | 1.0 lit side to 0.55-0.66 shadow side, smooth; about half of torsos have a light rim 0.8-0.97 just inside the shadow edge | shift 0.55 R, blur 0.18 R; optional 2 % rim at 55 % alpha |
| Receives shadows | yes, but dims only to 0.86-0.88 | window stripes and tree shadows cross faces |
| Rim light | none on heads (1.02-1.04); sunset backlight shows as bloom and haze around the silhouette, not as lines | golden rim is inner only, head and torso only; an offset outer copy turns every hat into a picture frame |
| Emissive | none | an emissive card looks pasted on |

## 7. Ground contact

- **Day:** a soft elliptical blob offset away from the sun, Y ratio .52-.74 (about .6), edge 3-12 px @720. Ellipse about
  0.7 x 1.1 m, offset 0.25 m, long axis along the shadow. Cards do not cast real shadows by day (at az 75 the card
  plane is nearly edge-on to the sun and would cast a sliver).
- **Golden:** real long soft figure shadows toward the camera (a 2 m card throws about 13 m at el 9) plus a light blob.
- **Interiors:** often no shadow at all.
- A hard full-silhouette shadow of a card (rifle, legs) in every light is wrong.

## 8. Glow, bloom, specular

| Source | Core radius @720 | Glow half-fall r50 | Glow 10 % r10 | Colour |
|---|---|---|---|---|
| street lamps | 4-8 px | 12 | 18-42 | core #ffeac8, glow #e1baac |
| lit window | 8 | 34 | 114 | #f2d7a4 / #e9bf8a |
| paper lantern | 24 | 42 | 46 | #fac777 / #efb56a |
| moon | 10-20 | 30-38 | 64-144 (in fog) | #e6eef7 / #bdd4f7 |
| setting sun | 90 | 188 | | #e6cfc3 / #e5c195 |
| candle | 6 | 42 | 174 | #fef7f0 / #e8b57e |

- Glow is a broad flat halo: excess 0.25-0.5 right at the edge, still 0.15-0.4 at +20 px, e-fold 14-21 px @720
  (21-31 px at 1080, about 1.5 % of frame height). The sun scene washes 7 % of the frame to near white.
- **White surfaces never bloom.** Faces, eyes, white walls and clouds have the crispest edges in the frame.
- Bloom settings that reproduce this: luminance threshold 1.0 (no lit surface crosses it), intensity 0.5, 6 mip
  levels, radius 0.6. Emissive sources carry HDR colour: x3 for the sun disc, lanterns and fire, x8 for sparks; gilding
  and gold leaf get HDR values so they glow softly. Big sources add a flat additive halo sprite of 2.2 x the source
  radius at alpha 0.35.
- **Specular only on metal**, as one soft broad highlight (copper pot, cannon, armour, iron ball). Wood, ground and
  characters have none.
- Film grain: none. (It also quadruples the file size.)

## 9. Lighting changes with the story

The light preset is a story beat, not a scene setting. Typical ladder: day (or afternoon) for hook and setting,
cooler flatter day for a flashback test, day turning golden for the fall, golden for the deadpan pair and the mystery
question, night-blue for the explanation cross-section, lamp interior for the inquiry, night-blue then grey morning
then museum lamp for the epilogue. Each change is a free novelty beat; aim for a change every 15-20 s.

## 10. Measure-then-fix targets (check on a rendered still)

| Measure | Target |
|---|---|
| Day deck or paving shade/lit luminance | .45-.55; per channel R >= G about B; saturation not lower than lit |
| Golden ground lit | V >= .75, hue 25-35 degrees |
| Golden shade | blue ratio >= 1.3 (aim 2-3), hue 240-260 |
| Heads | V >= .86 everywhere, side gradient .10-.17, top brighter by .05-.13 |
| Day dark band | chroma >= 10, hue 20-60 |
| Sunset brights-minus-darks on b* | >= +15 |
| Shadow edges in focus | 3-12 px @720 |

If a shade ratio misses, scale that channel of the shade colour by target/measured and re-render; two rounds usually
land it.

## 11. Lighting checklist per shot

- [ ] Preset named; sun camera-relative and frozen for the shot; not flat front light.
- [ ] Day shadows warm and about half brightness; golden shadows violet-blue; interiors with colour-replacement patches.
- [ ] Heads bright and tinted by the light, soft side crescent, no rim line.
- [ ] Contact blobs by day, long soft shadows at golden, none needed indoors.
- [ ] Bloom only on emitters and gilding; whites crisp.
- [ ] The light preset changes with the beat.

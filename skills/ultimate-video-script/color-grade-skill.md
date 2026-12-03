---
name: color-grade-skill
description: Colour, tone, contrast, brightness, saturation and the final grade. Measured targets (luma percentiles, lit chroma, colourfulness, black and white points, vignette) per time of day, per-hue lit colour targets, the hue families each light needs, what a grade can and cannot fix, the grade recipe (tone curve, zoned saturation, three-way tint, vignette) and the calibration loop. Use when frames look flat, pale, muddy, grey or over-saturated.
---

# Colour and grade skill

Learned from: the grade report (2,164 reference frames across 20 shorts, clustered day / golden / night / interior),
the lighting and textures reports, the proven bridge look, and the Vasa "flat and pale" review.
Y' is luma on encoded sRGB values (Rec.709 weights). L*, C*, a*, b* are CIE Lab. Hex is sRGB.

## 1. The colour in one paragraph

Bright, saturated, high contrast, never neon, never crushed. Day frames have a median luma near 0.57 with near-whites
present and no pure blacks: the darkest pixels are a warm lifted brown-red, not blue-black. Lit surfaces are vivid
(chroma C* around 34 median, 55 at the 90th percentile). Shadows are coloured (warm rose by day, violet at sunset).
A light vignette darkens the corners. The sky is a deep saturated blue at the top of frame with a pale horizon.

## 2. Tone targets (per-frame medians)

| Measure | Day | Golden | Night | Interior | Meaning |
|---|---|---|---|---|---|
| Y' p1 | 0.134 | 0.124 | 0.068 | 0.084 | no crushed blacks |
| Y' p5 | 0.205 | 0.180 | 0.087 | 0.121 | |
| non-ink Y' p5 | 0.234 | 0.211 | 0.088 | 0.129 | shade is dark but never black |
| Y' p25 | 0.417 | 0.356 | 0.150 | 0.257 | |
| **Y' p50 (median)** | **0.571** | 0.516 | 0.243 | 0.448 | the brightness target |
| Y' p75 | 0.706 | 0.668 | 0.366 | 0.607 | |
| Y' p95 | 0.895 | 0.828 | 0.669 | 0.870 | |
| Y' p99 | 0.967 | 0.912 | 0.817 | 0.942 | near-whites exist |
| Y' std | 0.202 | 0.182 | 0.176 | 0.221 | contrast |
| local contrast (std of 9x9 high-pass) | 0.072 | 0.051 | 0.048 | 0.066 | |
| black point (darkest 0.5 %) RGB | 35,19,20 | 48,16,22 | 9,10,38 | 23,12,20 | warm lifted blacks (night is blue) |
| white point (brightest 0.5 %) RGB | 254,251,246 | 254,240,220 | 242,230,236 | 253,246,239 | |
| vignette corner/centre | 0.86 | 0.75 | 0.46 | 0.67 | mid-edge/centre 0.975 day |
| ink fraction of pixels | 2.6 % | 1.9 % | 1.8 % | 2.5 % | thin lines, not heavy |

Per video the day median ranges 0.38-0.68 and non-ink p5 0.09-0.38, but every video agrees on the direction: warm-rose
darks, lifted warm black point, near-white tops.

## 3. Colour targets

| Measure | Day | Golden | Night | Interior |
|---|---|---|---|---|
| HSV saturation mean / p50 / p90 | .44 / .43 / .74 | .46 / .45 / .67 | .59 / .61 / .84 | .44 / .42 / .76 |
| colourfulness (Hasler-Susstrunk) | 83 | 71 | 67 | 68 |
| lit chroma C* p50 / p90 (L* 40-85) | 34 / 55 | 37 / 53 | 37 / 64 | 28 / 55 |
| shadows (Y' < .3) share, mean a*/b* | 17 %, +12.5 / -2.5 (warm rose) | 20 %, +19 / -6 | 61 %, +20 / -33 (violet) | 36 %, +15 / -2.5 |
| mids mean a*/b* | +4 / +8 | +19 / +16 (orange) | +21 / -32 | +10 / +7 |
| highlights (Y' > .7) share, a*/b* | 28 %, -0.5 / +6 | 26 %, +12 / +23 | 5 % | 24 %, +3 / +13 |

Hue families (saturation-weighted share of pixels):
- **Day**: orange 30-50 % (wood, skin, ground), azure 27 % (sky, water), red 9 %, chartreuse/green 7-10 %, blue 5 %.
  Shadows are a quarter red, a quarter orange, a third azure/blue.
- **Golden**: orange 47 %, **red and rose 20 %** (#f09a93, #d588a5), **blue, violet and magenta 17 %** (#717be8,
  #8967b1, #a065a0) in the shadows. A golden frame that is 66 % orange with no violet reads as orange soup.
- **Night**: blue and violet dominate the shadows (hue 239, strength .86), warm windows and lamps as accents.

Per-hue lit colour targets (brightest 30 % of saturated pixels in each hue bin), day:

| Hue | Target lit colour | L*, C* |
|---|---|---|
| red | #e85648 | 56, 69 |
| orange / wood | #e3b684 | 77, 31 |
| yellow | #d3c677 | 80, 44 |
| chartreuse / grass | #7cbb48 | 70, 66 |
| green | #58af47 | 65, 66 |
| cyan | #6dc7ce | 75, 28 |
| azure / sky, water | #8fc4fa | 77, 29 |
| blue | #6d76aa | 51, 28 |
| violet | #5d4c72 | 36, 24 |

Golden lit targets: red #f09a93, orange #ffc590, yellow #fee792, blue #717be8, violet #8967b1, magenta #a065a0,
rose #d588a5.

Sky by rows (top 10 % / next 10 % / next 10 %): day #5997e2 (S .61) / #70adf1 / #82b8f5. Golden top is violet #937b80
over a peach band #d99d83. See `environment-skill.md` for the stop table.

## 4. Colour scheme rules (the "targeted colours" look)

- Saturated but not neon: lit C* p90 about 55, not 80.
- Never lemon-yellow sunlight; the key is warm white #fff3e0 by day, #FFB36B at golden.
- Never lavender on lit faces; lavender belongs to the shade side of white heads and to cloud undersides.
- Coloured darks, never black: navy #262c51, aubergine #2e2439, plum #3d2530, oxblood #4d2725 (L* 16-22).
- Two-tone per surface: one lit colour, one shade colour. No gradients inside a flat surface except sky and water.
- Each time of day owns a shadow hue: day warm rose, golden violet-blue, night violet, interior rose-brown.
- Red and rose accents in set dressing at golden hour (a sash, a roof, a flag) supply the missing hue family.
- Ink is a neutral near-black #0b0a0c for the world and plum #241726 for characters; ink is 2-2.6 % of pixels.

## 5. What a grade cannot fix (do these in the material and light first)

1. **Cast shadow colour.** A grade cannot separate shadow from lit at equal luma. Paint it in the material (two-tone),
   see `lighting-skill.md` section 4.
2. **Albedo chroma and lightness.** Pastel or dark textures stay pastel or dark after a curve. Paint to the per-hue
   targets above.
3. **Large black areas** (black coats, chains, thick outlines). Replace with coloured darks and thin the ink.
4. **Missing hue families** at golden hour. Violet sky and shade fill plus red/rose dressing.
5. **Flat emissive-looking characters.** Remove the card emissive; let the light and the painted crescent shade them.

## 6. The grade recipe (last in the chain, after tone mapping)

Order of the post chain: ink, lens blur, bloom, NEUTRAL tone map, then the grade. The grade is display-referred and
expects 0..1 input. Stages, in order:
1. **Tone curve**: one RGB monotone cubic through knots at x = 0, .1, .25, .5, .75, .9, 1. Fitted day preset
   y = 0.0345, 0.183, 0.381, 0.661, 0.881, 0.963, 1 (lift blacks warm, +0.2 in the lower mids, roll off the top).
   Golden y = 0.031, 0.188, 0.402, 0.675, 0.875, 0.958, 1.
2. **Zoned saturation** around luma: shadows / mids / highlights. Day 0.98 / 1.27 / 1.46. Golden 0.83 / 0.88 / 1.71
   (pull the over-saturated orange mids down).
3. **Three-way tint** (zero-luma Cb/Cr offset per zone, capped at 28/255 per channel). Day: shadows warm red hue 20
   (+16.5, -3.5, -13.8)/255; mids cool hue 230 (-4, -1, +18)/255; highlights a touch cool. Golden: shadows and mids
   blue-violet hue 245 (+0, -3, +25)/255 so brown shadows move to violet; highlights untinted.
4. **Vignette**: multiply by 1 - k x smoothstep(r0, 1, r); day k 0.10, r0 0.45; golden k 0.16, r0 0.40 (reference
   measured 0.06/0.50 day and 0.11/0.39 golden; use a little more when the sky brightens the corners).
5. Blend amount 1.0 by day, 0.8 at golden (the golden fit is weaker because the hue content is missing).

Result on the bridge: day median .436 to .577 (target .571), p99 .78 to .89, colourfulness 66 to 86 (target 83),
lit C* p90 37 to 53 (target 55), plus a vignette and a warm black point for free.

A gentle S-curve with slightly lifted saturation and no clipped highlights is the same idea in one knob; check the 5th
and 95th percentiles afterwards.

## 7. Calibration loop

1. Render the same 4-8 test stills every pass (one per light preset, one close-up, one wide).
2. Measure: Y' percentiles, non-ink p5, lit C* p50/p90, colourfulness, black point, vignette, sky rows. Mask ink
   before measuring (ink is a black top-hat; dilate 1 px).
3. Compare with the tables above; list the gap in numbers, not adjectives.
4. Fix in this order: light and shadow colour, albedo, sky and fog, then the grade.
5. Re-fit the grade after the lighting and albedo work lands (it was fitted to the old stills and will over-correct),
   or lower the amount to 0.5-0.7.
6. Side-by-side sheet against reference frames of similar framing; score colour day, colour golden, lighting, ink,
   textures, characters, depth, composition out of 10; second pass on anything under 6.

## 8. Symptoms and causes

| Symptom | Cause | Fix |
|---|---|---|
| whole frame pale, hazy | fog too strong / too near; weak sky gradient | fog only past the hero; 4-stop sky |
| dull, grey darks | additive-only shadows + tone-map toe crushing the blue channel | two-tone shadow colour; coloured darks; lift black point warm |
| no near-whites, bloom does nothing | exposure low, nothing above 0.85 | raise albedo and key; whites 0.97-1.0; HDR emitters |
| golden looks like dim orange daytime | front-lit sun, orange everywhere, brown shadows | backlight az 6-15 el 7-9, violet shade, red/rose dressing, peach horizon under violet top |
| corners brighter than centre | sky fills the corners | vignette k 0.10-0.16 |
| colours "pastel" after grading | albedo chroma too low | repaint to per-hue targets, then re-fit |
| faces grey or orange-dark | card emissive / untinted shade | bright floor .86, scene tint, crescent |

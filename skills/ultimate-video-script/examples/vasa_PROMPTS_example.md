# Test-frame prompts for line 1 (the hook), 2026-11-05

Audio: `voice/audio-01.mp3`, 8 s = 240 frames at 30 fps. Line: "In 1628, the most powerful warship in the Baltic sailed less than a mile… and sank in front of the crowd that came to cheer it."
Everything below follows `DESIGN.md`; if a prompt and DESIGN.md disagree, DESIGN.md wins.

How to use:
1. Paste the STYLE BLOCK first, then one KEYFRAME prompt, then the NEGATIVE block, as one message.
2. Attach as style references ONLY our own frames (two or three stills from the Peigneur short). Never upload anything from `references/`; that folder is private study material.
3. Generate 4 candidates per keyframe at 1440 x 2560 (or 1080 x 1920). Keep the one that passes the checklist at the bottom.
4. Name the files `test_K1.png` … `test_K4.png` in `vasa-short/frames/test/`.

Timing of the four keyframes inside the 8 s (approximate; align to the words once words.json exists):
| Key | Time | Words | Shot progress |
|---|---|---|---|
| K1 | 0.0-2.3 s | "In 1628, the most powerful warship in the Baltic" | high aerial, ship proud and upright |
| K2 | 2.3-4.2 s | "sailed less than a mile…" | camera has pushed in and dropped; ship heeling hard |
| K3 | 4.2-6.6 s | "and sank in front of the crowd" | lower still, ship rolling over, water pouring in |
| K4 | 6.6-8.0 s | "that came to cheer it." | crowd fills the foreground, masts sticking out of the water; white flash follows |

---

## STYLE BLOCK (paste at the top of every prompt)

A single frame from a vertical 9:16 animated short, 1440 by 2560 pixels. Storybook cartoon-3D style: a painted, slightly chunky low-poly 3D world with flat colour fields, thin painted lines about 4 px wide on board gaps and mortar, and a near-black (#0b0a0c) ink outline about 3 px wide on every object silhouette and depth jump, but no ink line along the horizon or where walls meet the ground. Two-tone shading only: one lit colour and one shade colour per surface, shade slightly cool, lit faces warm; no gradients inside a surface except sky and water. Bright and saturated: daylight median brightness around 0.57, no crushed blacks, sky top #3e7fd2 fading to a pale horizon #b8d0ec, distant objects turning about 15 percent bluer with distance, fog the same colour as the horizon. Sun from the upper left, warm white. No film grain, no lens flare, no motion blur, no bloom except on gilding.

The people are flat 2D cartoon cards standing inside the 3D world, always facing the camera: bean-shaped white heads slightly wider than tall with a faintly pointed crown and narrower chin, a plum (#241726) outline that is thicker on the shadow side, two simple dot eyes and a small mouth, no blush, no eye highlights, no nose; bodies about three and a half heads tall with a small bean torso, legs and arms drawn as single thin plum lines, and ink-dot hands. Clothing is flat colour with a plum outline.

The ship is the Vasa, 1628: a 69 m three-masted Swedish warship with a bowsprit, two full rows of square gunports (28 on the lower row, 24 on the upper row) with red (#a3251b) lids each bearing a carved lion mask, a tarred red-brown hull (#3a2418) below, bright red (#a3251b) upper sides, pale yellow (#e3c76b) mouldings and rails, a tall four-storey stern crowded with painted carvings in white, green, red, brown, violet and blue with gold leaf (#d9a93a) catching the sun, a gilded three-metre lion figurehead leaping forward holding a crowned shield, ten sails of cream canvas (#e9e2cf lit, #a9a08c shade), ropes in #7a6240, and blue (#2e4f8f) flags with a yellow (#e3c76b) cross, two-pointed, at each masthead plus long blue-and-yellow streamers from the fore and main tops. Bronze cannon muzzles poke out of every open port.

The place is Stockholm harbour on a Sunday afternoon in August 1628: grey-green brackish water (#4f7f8a, #2f5560 in shadow, #d9e6ea sparkle only along the sun line), a long warm-grey stone quay (#8d867a) with timber bollards and mooring rings, behind it a Renaissance castle with ochre plastered walls (#c9a97a), red tile roofs (#7a3b2e) and one tall central keep with a slate-grey spire topped by three small gold crowns; a town of gabled houses in ochre, cream and terracotta with red tile roofs and copper-green church spires; on the far right, dark rock bluffs (#4a4f57) 30 to 40 m high with pines on top; a few flat white cumulus clouds with a lavender underside.

## KEYFRAME K1 — "In 1628, the most powerful warship in the Baltic"
Camera: high aerial, about 120 m up and 300 m behind the quay, looking out over the harbour toward the open water; wide lens, everything sharp edge to edge, slight 4-degree roll to the left. Composition for a vertical frame: the quay runs across the lower third with the crowd on it, the ship sits in the middle third slightly right of centre, the bluffs on the right edge, the castle on the left edge, sky in the top third.
Ship state: under way about 800 m out, upright, four sails set and full (the big square sail on the foremast, the fore topsail, the main topsail and the triangular mizzen; the main course furled), all gunport lids open with muzzles out, flags and streamers lifting in a light wind from the right, a small white bow wave. It looks proud and new, every carving bright.
People: 80 cartoon cards packed along the quay in 1620s dress (men in black or wine doublets with white collars and tall black hats, women in long wine, green or blue-grey skirts with white coifs and aprons, a few sailors in undyed wool), all with both arms raised cheering; 20 small clinker rowing boats on the water each with two or three cards. Nobody faces away.
Light: day preset, sun upper left, long soft shadows toward the lower right.
Mood: calm confidence.

## KEYFRAME K2 — "sailed less than a mile…"
Camera: the same shot pushed in and dropped to about 40 m above the water, 150 m behind the ship, looking slightly down; the quay and crowd now only along the bottom edge, the ship large in the middle, the bluffs close on the right; sharp focus.
Ship state: 1,300 m from the quay, heeling 25 degrees to port (its left side down, away from the camera's right), sails hard full, the lower-left row of open gunports touching the water, a thin sheet of water starting over the sills, flags streaming, the gilded stern carvings catching the sun on the high side.
People: the quay crowd still with arms raised; a few cards on the ship's deck leaning the other way, holding the rails.
Light: day preset, the water in the ship's shadow dark #2f5560.
Mood: the first flicker of dread.

## KEYFRAME K3 — "and sank in front of the crowd"
Camera: water-level three-quarter view from behind and left of the quay crowd, 60 m from the ship, camera height 3 m, lens slightly long; the crowd's backs and raised arms fill the bottom quarter as dark silhouettes against the bright water; shallow depth of field on the crowd edge only, the ship sharp.
Ship state: rolled past 45 degrees to port, the whole lower row of ports under, water pouring in through every open port as white-edged sheets, the sails sagging into the water, streamers trailing on the surface, the hull showing its tarred red-brown bottom on the high side, the bow wave gone, a ring of foam.
People: 40 cartoon sailor cards on the high side of the deck and in the rigging, holding on; cards in the water near the ship; the quay crowd in the foreground with arms still up, caught mid-cheer.
Light: day preset turning gold: sun lower, key colour #FFB36B on the high side of the hull, violet-blue (#444380) in the shade, sky top still blue.
Mood: shock.

## KEYFRAME K4 — "that came to cheer it."
Camera: medium wide from the quay at head height, pushed in among the crowd; the nearest six crowd cards fill the lower half of the frame in sharp focus, their faces turned to the camera with mouths open and arms up; behind them, over the quay edge, the harbour.
Ship state: sunk. Only the three masts and the bowsprit stick up out of the water at an angle, with the topsails and the wet blue-and-yellow flags still on them, the fighting tops just above the surface, a slow spreading ring of ripples, a few floating barrels, hats and oars, rowing boats pulling toward the masts. Beckholmen's low rocky pine island 120 m beyond.
People: the six foreground cards in 1620s dress with distinct hats (two tall black hats, one wide hat with a feather, one white coif, one knitted cap, one bare head), expressions frozen between cheer and realisation; the rest of the crowd behind them out of focus.
Light: golden preset: low backlit sun on the horizon behind the masts, peach sky (#ffc47c to #8a6f8a), sun disc #ffcf9e with a soft glow, water in a gold path (#c98a5a) with violet shade (#4a4a6e), faces rim-lit on the inner edge only.
Mood: stillness. (The white flash comes right after this frame.)

## NEGATIVE BLOCK (paste at the end of every prompt)
No text, letters, numbers, captions, subtitles, logos, watermarks or signatures anywhere. No speech bubbles. No emoji. No photoreal rendering, no realistic skin, no wood-grain photo textures, no rust decals. No anime or Pixar faces: no noses, no eyebrows except as a single line, no blush, no eye highlights, no teeth. No modern objects: no plastic, glass bottles, lifejackets, cameras, phones, wristwatches, zips, sneakers, metal railings, motor boats, cranes. No pirate skull flags, no red-and-yellow-star flags, no lions on the flags. No tropical blue water, no palm trees, no sand beach. No lens flare, no film grain, no motion blur, no vignette, no chromatic aberration. No fire, no smoke except one white puff from a cannon, no blood. No second ship. No gradients inside a flat surface. No lavender light on faces.

## Pass checklist for a test frame
- Vertical 9:16, nothing important in the top 12 % or bottom 15 %.
- World silhouettes have a near-black ink line; characters have a plum ink line and are flat cards.
- Heads are white beans slightly wider than tall; bodies 3.5 heads; stick limbs; dot hands.
- Hull red-brown below, bright red above, pale yellow rails; two rows of red lids with lion masks; gilded lion at the bow; carved stern with gold.
- Flags blue with a yellow cross, two tails; no other device.
- Heel direction is to PORT in K2 and K3 (the ship's left side down).
- Four sails set, not ten, not two.
- Water grey-green by day, gold path in K4; sky blue by day, peach in K4.
- No text anywhere.
- Crowd is the same people in K1 to K4 (same hats in the front row).

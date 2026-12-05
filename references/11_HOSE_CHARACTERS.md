# 11 · Hose characters (second character family)

The app has two character families. Both use the same staging fields (`who`, `p`, `act`, `expr`, `talk`, `gaze`, `seq(...)`), the
same camera framing and the same walk-speed helpers. Only `who` decides which one draws a person:

| family | ids | look |
|---|---|---|
| stick (`studio/src/engine/chars/`) | `goldman`, `woman`, `youngman`, ... | white ball head, dot eyes, stick limbs, ball hands |
| hose (`studio/src/engine/chars_hose/`) | every id that starts with `hose_` | rubber-hose cartoon: noodle limbs that bend in curves, big 4-finger hands, pear / heart heads, bulb noses, mismatched eyes |

Template sheets: `public/new-character/male-character.png`, `female-character.png`, `*-reaction-sheet.png`.

## 1. The design contract (do not change per person)

All numbers are fractions of the figure height **H** (floor to the top of the skull, hair excluded). Source: `chars_hose/design.ts`.

| part | male template | female template |
|---|---|---|
| height (m) | 1.40 | 1.34 (+ bun 0.15 H) |
| head (tall × wide) | 0.35 × 0.32, pear: widest 70–80 % down (jowls), round chin | 0.335 × 0.23, heart: widest 30–40 % down, V to a round point |
| chin height | 0.655 | 0.655 |
| hip joint | 0.47 (thigh 0.215, shin 0.215, ankle 0.04) | 0.485 (thigh 0.21, shin 0.21, ankle 0.065) |
| leg stroke / knee ball | 0.024 / r 0.017 | 0.021 / r 0.015 |
| torso (hip to neck) | 0.155, egg, widths 0.15 / 0.22 / 0.17 | 0.16, flared, widths 0.12 / 0.16 / 0.205 |
| shoulders | 0.125 above hip, ±0.085 | 0.14 above hip, ±0.06 |
| arm length / stroke | 0.37 / 0.021 (wrist hangs at ~0.23 H) | 0.37 / 0.017 |
| hand | 0.115 long, 4 fingers + thumb, skin colour | 0.105 |
| shoes | cream loafers 0.19 × 0.05 | cream platform Mary Janes 0.17 × 0.067, plum strap |
| outline / inner lines | 0.011 / 0.0075 | 0.0105 / 0.007 |

Head silhouette half widths (fraction of max) at t = 0, .04, .1, .2, .3, .4, .5, .6, .7, .8, .9, .96, 1 from the top:
- male: 0, .30, .49, .58, .62, .65, .72, .89, 1, 1, .88, .62, 0
- female: 0, .60, .82, .94, 1, .99, .93, .89, .76, .56, .35, .20, 0

Face layout (x in head widths from the centre, y in head heights from the top):
- male: eyes L {-.15, .40, rw .10, rh .12}, R {.13, .42, rw .08, rh .095} (mismatched), coral bulb nose {.04, .53, .11 × .13} overlapping the eye bottoms, small mouth at y .73, C ears at ±.36.
- female: eyes ±.20 at y .42 with lashes behind teal cat-eye glasses, small button nose {.03, .58}, plum lips at y .76, ears at ±.5 with hoops.

Palette: skin `#f4eabf`, ink `#2e1424` (dark plum, never black; all limbs are solid ink), nose `#f08a6a`, eye whites `#fffdf2`.

Limb language: arms and legs are solid ink noodles drawn as ONE smooth curve through the elbow / knee (quadratic through the joint),
straight limbs bow slightly outward, ends are round. Knees show a small ball; elbows never show a corner. Close-to-body gestures
shrink the hose (`stL` / `stR` < 1) instead of folding it into a sharp wing.

## 2. Making a new person

Every new person starts from a template and only changes identity, never proportions or line language (`chars_hose/cast.ts`):

```ts
hose_baker: defineHose(HOSE_FEMALE, {
  hair: {style: 'bob', color: '#3a2420'}, pencils: false, glasses: undefined,
  outfit: {kind: 'dress', main: '#d0607a', second: '#fbf3e0', band: '#8a3a5a'},
  neck: {kind: 'collar', color: '#fbf3e0'}, height: 1.3,
}),
```

| field | options |
|---|---|
| `hair.style` | tuft, bun, slick, bald, pony, bob, curly, flat (+ `color`, `wisps` 0–5 curly strands) |
| `outfit.kind` | vest, top, suit, dress, sweater, tee (+ `main`, `second` = shirt / trim, `band` = waistband / hem) |
| `neck.kind` | bow, tie, collar, none |
| `shoes.kind` | loafer, platform, boot, sneaker (+ `strap`) |
| extras | `glasses` (cateye / round / square), `earrings` (hoop / stud), `mustache` colour, `pencils`, `eyeMismatch` 0–1 |
| size | `height` 1.0–1.6 m, `headK` 0.9–1.12, `widthK` 0.85–1.25, `limbK` 0.92–1.08 (clamped by `defineHose`) |

Add the id to `HOSE_CAST` with a `hose_` prefix and a line in `HOSE_ROLES`; the stick stand-in tables, camera, preview and renderer pick it up automatically.

Ready cast: `hose_man`, `hose_woman` (the templates), `hose_clerk`, `hose_boss`, `hose_grandpa`, `hose_kid`, `hose_granny`, `hose_girl`, `hose_nurse`.

## 3. Acts (animation library, `chars_hose/acts.ts`)

All stick acts work: idle, walk, talk, push, heavyPush, climb, holdLantern, checkWatch, floorSit, point, cross, flex, shrug, slump,
bounce, cheer, tired, tiredWalk, wink, lookSide, think, present, proud, eureka, pull, hoist, wave, stomp, drive, shout, whistle,
panicJump, sprint. Hose emotion acts (from the reaction sheets):

| act | what it does | default expr |
|---|---|---|
| `shockFace` | hands slap onto the cheeks, recoil, tremble | shock |
| `cry` | sobbing shoulders (~2 Hz), hand(s) rubbing the eyes | cry |
| `fists` | raised shaking fists, elbows out | rage |
| `scratch` | scratches the side of the head, head tilt, hand on hip | confused |
| `scheme` | hunched, fingertips together tapping, side glance | sly |
| `bored` | limp arms, slow sway, sighs | bored |
| `fingerGuns` | knees-bent crouch, finger guns forward | sly |
| `sneak` | tiptoe creep walk, hands up | sly |
| `jump` | jump for joy, legs tucked, arms up | laugh |
| `nervous` | hands wringing at the belly, darting eyes | nervous |
| `laugh` | leans back, hand on belly, fast bounce | laugh |
| `facepalm` | hand on face, head drops | deadpan |
| `dance` | hip sway, alternating arm pumps on a 2 Hz beat | grin |
| `strut` | proud bouncy walk with a wave | grin |
| `run` | same as sprint (5 steps / s, forward lean) | scared |

Stick characters accept these names too (each maps to its nearest stick act), so a story can swap `who` between families.
Loose names (`shock`, `angry`, `confused`, `crying`, `carry`, `sit`, `work` ...) resolve through `ACT_ALIAS`.

## 4. Expressions (`chars_hose/expr.ts`)

neutral, nervous, happy, grin (gap-tooth), laugh, fake, closed, proud, shock (one eye huge, tall O mouth, shock lines), surprised,
scared, cry (squeezed eyes, tear streams, wobbly open mouth), sad, worried, angry, rage / furious (red face, gritted teeth, anger vein),
confused (one eye wide, one squint, wavy mouth), sly, smug, smirk, wink, bored / deadpan (half lids, flat mouth), tired, disgust, love.
`talk: true` swaps the mouth for visemes except on peak mouths (grin, laugh, shock O, grit, cry). `flush: 0..1` reddens the face.
Hands per act are automatic; override with `handL` / `handR`: relax, open, fist, point, thumb, gun, claw, tips.

## 5. Motion numbers (Rick contract, see 10_STYLE_CONTRACT.md)

- walk: 1.5 cycles / s = 3 steps / s; head bob 0.13–0.20 face widths; use `walkSpeed(who)` for path keys (male 1.27 m/s, female 1.19 m/s).
- run / sprint: 2.5 cycles / s; `sprintSpeed(who)` (male 3.5 m/s).
- idle breath 3.3 s, blink every 78–142 frames, talk head bob ~0.03 rad.
- walking stays rare (≤ 1 shot in 8); reactions carry the story.

## 6. Code map

| file | job |
|---|---|
| `design.ts` | measured build numbers, palette, face layout, motion numbers |
| `cast.ts` | templates, `defineHose`, cast table, `isHose` |
| `expr.ts` / `names.ts` | expressions, hands, name tables + stick fallbacks |
| `body.ts` | per-person build, forward kinematics, facing rule |
| `acts.ts` | every act, IK helpers (`armTo`, `aimHand`, `spots`), `computeHosePose`, walk speeds |
| `paint.ts` | canvas painters (head, face layers, outfit, neckwear, hands, shoes) |
| `figure.ts` | renderer (`HoseFigure`), preview builder, camera points (`hosePts`), tint |
| `HoseCharacter.tsx` | R3F wrapper; `chars/rig.tsx` `Character` dispatches to it for `hose_` ids |

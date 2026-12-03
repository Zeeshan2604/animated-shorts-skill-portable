---
name: camera-skill
description: Camera grammar with measured numbers. Shot mix and framing, camera height and angle, field of view and lens choice, glides versus cuts, push-ins on every hold, rolls and dutch tilts, whip pans with blur, impact kicks, transitions (follow-the-object, fly-through, crossfade, white flash), zoom in and out, depth of field per shot type, one continuous spline path per beat. Use when planning or reviewing any camera move or shot list.
---

# Camera skill

Learned from: the motion report (20 shorts, 32,337 frames, per-frame similarity fits), the depth report (530
labelled frames), the proven bridge camera after four verifier rounds, and the Vasa review ("the camera is snappy").
px = pixels at 720x1280 unless marked; multiply by 1.5 for 1080x1920. f = frames at 30 fps.

## 1. The camera in one paragraph

The camera glides and never sits still. Big reframes are hard cuts; everything else is a symmetric ease-in-out
glide of about 23 frames peaking at 14-16 px per frame. Every hold pushes in slowly. Rolls of 4-5 degrees mark drama.
Impacts are 7-frame kicks that flip sign every frame. There is no hand-held float. Depth of field is switched on for
chosen intimate beats, never pulled inside a shot. Transitions follow an object, fly through an opening, or crossfade
in 6-8 frames.

## 2. Shot mix and framing (reference, 530 frames)

| Shot | Share | Head top at y | Visible character height | Feet at y | Has a foreground object |
|---|---|---|---|---|---|
| Close-up (CU) | 3 % | 0.28 (0.21-0.35) | 0.65 | cut | 39 % |
| Medium (MS) | 27 % | 0.35 (0.25-0.38) | 0.50 | cut at about 0.80 | 38 % |
| Full (FS) | 28 % | 0.38 (0.35-0.42) | 0.35 | 0.75 | 16 % |
| Wide (WS) | 12 % | 0.50 (0.42-0.55) | 0.15 | 0.64 | 16 % |
| Extreme wide (EWS) | 8 % | 0.51 | 0.10 | 0.59 | 5 % |
| Inserts (props, hands, mechanism) | 22 % | | | | 9 % |

- Horizon at y = 0.45 (0.39-0.50) on FS/WS/EWS. Characters sit in the middle of the vertical frame.
- Alternate distance on every cut. Inserts carry the mechanism beat and most of the depth of field.
- Background distance: a near wall 58 %, mid 23 %, far 20 %.

## 3. Camera height and angle

- Eye level 82 %, high 11 %, low 3.4 %, top-down 3.2 %.
- Camera height = 0.79 x character height (IQR 0.67-1.00); for a 2 m card that is 1.4-2.0 m above the ground.
  Keep deliberate low beats (boots, a child's eye line) but fewer than 15 % of shots below half a character height.
- High shots run 1.5-1.9 x; aerials for the hook and the closing.
- Dutch tilt: 2 % of frames (11 of 530). Use it on at most 2-3 shots, for falls and drama.
- Rolls: 3.2 per 10 s, median 3.6 degrees over 18 frames (p75 8 degrees); water-level and heeling shots roll 4
  degrees, changing over 60 frames or more.

## 4. Field of view and lens

- Vertical FOV 34-46 degrees, median 40, for a 1080x1920 frame. There is no measurable reason to leave this range.
- "Long lens" = fov toward 34 for a far hero made large (the heeling ship, a face in a crowd); "wide" = fov toward
  44-46 for aerials and the establishing shot. Change fov slowly inside a continuous path (44 down to 34 over 8 s),
  never as a jump between keys: a jump in fov reads as a scale pop.
- Zoom in and out are the same as a dolly for this style: a slow push is a dolly toward the look point so the subject
  grows 0.15-0.35 % per frame.

## 5. Moves: glides, cuts, pushes, kicks

| Move | Reference measurement | Rule |
|---|---|---|
| Hold (< 0.3 px/f) | 10 % of frames (1-27 %) | a true hold never lasts 4+ frames without a creep |
| Drift (0.3-2 px/f) | 24 % | |
| Move (>= 2 px/f) | 65 % (34-94 %) | the camera is almost always moving |
| Moves per 10 s | 6.0 (2.9-8) | |
| Glide shape | symmetric ease-in-out: about 10 f in, 10 f out, 23 f total; 62 % symmetric | smootherstep over 18-40 f; peak speed = 1.875 x distance / duration, keep peak <= 25 px/f |
| Glide peak speed | median 13.7 px/f (p75 24.6, p90 36) | moves of up to half a frame width and up to 40 % zoom are glides; anything bigger is a cut |
| Size of one move | 101 px, zoom 23 % | |
| Push-in on holds | active in 70 % of quiet frames, 83 % of them pushing in; 0.14 %/f median, 0.34 p75, 0.70 p90; runs of about 35 f at 0.6 %/f (+22 %) | every hold pushes 0.15-0.35 %/f; 0.6 %/f for about 35 f on punch words; the push stops on an impact |
| Hard cuts | 0-1 per video in 12 of 20; cuts on big jumps only | cut when the move would exceed the glide limits; delete the key that copies the previous framing |
| Crane / pull-out | up to 4.6 % zoom per frame, about 45 f speeding up and 60 f slowing down | the closing crane: start 90 f before the end, peak about 3 %/f |
| Snap zoom | +38 % in 14 f at up to 5.9 %/f | rare; one per video at most |
| Hand-held float | none (high-frequency residual 0.08 px) | delete any float |
| Impact kick | image offset flips sign every frame, about 3 px per unit, roll +-0.23 degrees per unit, gone in 6-8 f; the push-in stops at the hit | 7-frame kicks decaying as (1 - n/7)^1.5; gains 0.5-1.6 per event; the frame before the hit is still |
| Whip pan | 0.45 per minute; 45-93 px/f for 7-25 f, 2-3 f ramp up and down, always with strong directional motion blur | at most one per video, only with blur (12-tap directional, shutter 0.5) |

Glide timing is a judgment call: start each glide about half its duration early so the fastest frame lands where the
word lands.

## 6. One continuous path per beat (the Vasa lesson)

Four keys with 28-40 frame glides between fixed framings read as "snappy" and the fov jumps popped the scale. The fix
that passed review: one continuous camera path over the whole beat (a Catmull-Rom or cubic spline through the key
positions, a separate spline for the look point, a single slowly changing fov), sampled with a smootherstep over the
whole beat so the speed never jumps and never stops dead. The framing at each story moment still holds (aerial on the
hook, large and heeling on the number, behind the crowd's backs on the sinking, among the front row on the last
words). Verify with stills every 20 frames; the hero never leaves the frame; nothing clips the lens (clear lane 2.5 m).

## 7. Transitions

- **Follow an object** from one subject to the next: a bullet, an oil stream, a thrown hat, a bolt flying to the bank.
- **Fly-through** a window, a porthole, a gunport.
- **Crossfade 6-8 frames** when the place or the time changes (day to golden, bridge to park).
- **White flash of about 4 frames** right after the hook's last word; the music hits a button chord on it.
- **Transition blurs**: a new shot can start at whole-frame blur (sigma 3.6) for 0.8 s then sharpen; a push-in can
  blur the whole frame for 0.8 s then cut to sharp. These are transitions, not focus pulls.
- **Hard cut** for the deadpan pair and for the promotion gag (same row, bigger hats).
- Never pop a billboard's view (front to side) in the middle of a glide; choose the view per key, not per frame.

## 8. Depth of field (lens blur)

| Shot | DOF on? | Background blur when on (sigma @720) | Disc radius at 1080 |
|---|---|---|---|
| CU | 42 % | 4.2 (2.8-4.4) | 12-16 px |
| MS | 21 % | 4.0 (1.9-4.9) | 10-12 px |
| FS | 18 % | 2.7 (2.0-3.4) | 8 px |
| WS | 24 % | 1.9 (1.4-2.5) | 5-6 px |
| Inserts | 46 % | 2.8 | 8 px |
| Establishing, aerials, most wides | off | 0 | 0 |

- DOF on about a third of screen time, on chosen intimate beats, inserts and foreground-framed shots.
- Focus on the eyes of the front row. Thin-lens behaviour: blur grows with distance behind the subject and saturates
  within about 3 x the focus distance; a wall 1 m behind the character is barely blurred.
- Foreground objects at 0.3-0.5 x the focus distance blur to sigma 4-8 (15-24 px at 1080).
- **No focus pulls inside a shot.** Change DOF only at cuts, or ramp it with the camera move.
- Proven values at 1080: hook or river close-up 15-16, close-ups 12-14, medium 10-12, park 7, golden sway 5,
  wides and aerials 0. If a shot reads too soft, halve the value before turning it off; "on" never goes below about
  4 px. The Vasa crowd-backs shot was too soft at 12 and passed at about 3.
- The sharp baseline of the reference is crisp (edge sigma 0.33); blur is a deliberate per-shot choice.

## 9. Camera for each story beat (template)

| Beat | Shot | Move | DOF |
|---|---|---|---|
| Hook | aerial or wide, sharp | slow push or one continuous descent; white flash after the last word | off |
| Setting | wide, then glide along the hero to a medium shot | one continuous glide | on at the end (family, faces) |
| Escalation | alternate MS / FS / insert; low shot rolling with the action | glides 18-40 f; push 0.6 %/f on punch words; kicks on impacts | on for faces and inserts |
| Snap | insert (the bolt), then wide from above | cut, kick on the snap | on for the insert |
| Deadpan pair | MS / dark cutaway | hard cut between the two | on |
| Mystery | wide, empty | push 0.6 %/f on the question word | off |
| Explanation | insert, cross-section | dolly down the cross-section | on |
| Consequence | MS with DOF on faces | glide, hard cut for the gag | on |
| Twist | wide mirror of the opening or a slow dolly into the object | crane pull-out or push-in over the last 60-90 f, ends on the last word | off |

## 10. Camera checklist per shot

- [ ] Framing matches the shot type (head top, horizon, height).
- [ ] Every hold creeps; no static span of 4+ frames; QA flags frozen spans of 12+ frames.
- [ ] Moves are smootherstep glides with peak <= 25 px/f, or cuts.
- [ ] fov inside 34-46 and never jumps.
- [ ] Rolls <= 5 degrees over >= 18 f; dutch on 2-3 shots at most.
- [ ] Kicks on impacts: 7 f, sign-flipping, decaying; no float.
- [ ] DOF table set per shot; focus on the eyes; no pulls inside a shot.
- [ ] Foreground prop present in about a third of MS/CU and 2.5 m clear of the lens.
- [ ] Transitions: crossfade on place/time change, flash after the hook, at most one blurred whip.
- [ ] Every visual reaction lands 0-3 frames before its word.

## 11. Staging dialogue scenes (from the short-drama tutorial's review notes, 2026-11-06)

- **Open on the loudest moment** (a fall on the runway) with no establishing shot.
- **Entrances**: build anticipation before the face is seen (feet, a hand, a reaction from someone already in the
  room); then reveal. Do not cut between front and back views of the entering character; pick one path.
- **Reactions**: move the camera closer so the reaction is readable; the reacting character's face stays toward the
  lens. A take that lost the heroine's reaction because her face turned away was regenerated.
- **Dialogue during movement**: lines start while people are still walking; cut long pauses and silent walks.
- **Physical action must carry weight**: a fall that looked "unrealistic and a little silly" was redone; keep what is
  already dynamic (acting, camera) and change only the broken part.
- **Busy backgrounds in the frame**: models waiting behind the action; an empty runway read as wrong.
- **Pace rises toward the end**: more angle changes and more small interactions in the last third.
- **Side characters get their own inserts** (a close-up of the assistant making the phone call) rather than being
  squeezed into the master shot.
- **A 10-second final scene** at a threshold (a mirror), then cut to black.

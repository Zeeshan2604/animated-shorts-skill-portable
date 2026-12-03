---
name: sound-music-skill
description: Score, sound effects and the mix for a narrated short. Music that follows the story beats (full under the hook, a button on the flash, a dead stop on the snap, a waltz for the explanation, a wry variant for the consequence, a sting on the last word), SFX event tables with level conventions, beds per environment, ducking, loudness targets and the cue sheet format. Use when planning, generating or checking the soundtrack.
---

# Sound and music skill

Learned from: the bridge and lake cue sheets (synthesised score and SFX, measured mix), the style bible's loudness
measurements, and the Vasa sound notes. Levels are LUFS unless marked dB.

## 1. The soundtrack in one paragraph

The voice is on top at all times. Under it, an original score that changes with every story beat and a sound effect
for every visible event, with distance and room applied. The music stops dead on the snap and stays silent through
the deadpan joke. Beds (air, water, crowd) change with the environment. The last word gets a sting that rings out, then
silence.

## 2. Levels and the mix

| Item | Value |
|---|---|
| Integrated loudness, final mix | -15 LUFS (reference channel -14); true peak -1.2 dBTP; loudness range about 2.5 LU |
| Voice stem | about -15.4 LUFS, gain only (no EQ, compression or pitch) |
| Music stem | about -26 LUFS; SFX stem about -29 LUFS |
| Standard rule | music +3 dB, SFX -6 dB relative to their naive placement, voice unchanged |
| Speech duck on music | -3 dB keyed from the word times (-8 dB on the lake short, which had a busier bed) |
| Bed under voice | 8-11 LU below the voice in action sections; up to 18 LU where the music drops out; the reference sits only 5-10 dB under |
| Speech window margin | median 7.5-11 LU; 10th percentile at least about 1 LU (the quietest word is never buried) |
| Rides | music -2 to -4 dB under quiet sentence-final words, so the band blooms in the gap after them |
| Master limiter | look-ahead, ceiling -1.2 dBTP, gain reduction under 1.5 dB, active on under 4 % of samples |
| Output | mix.wav 48 kHz stereo 24-bit, exact picture length; stems voice / music / sfx at mix gain |

## 3. Music map (one section per beat)

| Beat | Music | Example (bridge, Bb major march at 120 bpm, quarter note = footfall) |
|---|---|---|
| Hook | the theme tutti, full band | theme A1-A2 with whistlers, tuba, after-beats, snare; a snare fill under the last words |
| Flash | one button chord exactly on the white flash, then the band is gone | Bb button + light clash on frame 130 |
| Setting | theme light (glock, fife, light snare) | tuba on 1 and 3, horns on 2 and 4 |
| Escalation | full band, the action instrument joins (boots are the bass drum); a vamp bar leaves room for a key line; the diegetic sound joins the band (a solo whistler leads the theme, the column joins) | tuba switches to bouncing octaves when the bridge bounces |
| Tension | pedal note, driving eighths, chromatic climb, ticking 16ths, snare roll crescendo; the diegetic players falter (pitch droops) | F7 pedal; F7, F#dim7, Gm, G#dim7 |
| Snap | **dead stop** on the snap word; silence through the fall and the deadpan pair | silent from "Then," to the end of the two-feet joke |
| Mystery | warm return: a pad, soft low brass, a pendulum pulse on each sway | Bb, Eb/Bb, Bb, F7 at 84 bpm |
| Explanation | music-box waltz in 3/4, one bar per cycle of the analogy; a tiny ting on each push; melody climbs each bar | 116 bpm pizzicato oom-pah-pah; a run up on "higher and higher" |
| Consequence | the march returns soft (golden); a snare roll into the rule; brass stabs with timpani on each hammer blow | Bb on "rule", F on "Never", Bb + cymbal on "step" |
| Twist | a relaxed, wry variant: swung, vibes, walking pizzicato bass, brushes | |
| Last word | final chord or sting on the last word, rings out, faded to silence by the file end | Bb chord on "tourists"; D minor sting on "Louisiana" |

Lake short variant: a lazy two-step (fiddle and tuba) that accelerates into the whirlpool (a semitone up every bar,
110 to 170 bpm), a pad under the waterfall, the waltz for the explanation, the two-step back for the refill, a walking
bass under the two executives, a sting on the last word, then a deep drone as the lens goes under.

## 4. SFX conventions

- **Every visible event has a sound**, placed from the word times and the picture's time constants: the drill jams
  (screech + clank), the platform leans (groan), each barge goes down (one glug each, accelerating), nine barges pop
  up (nine comic pops, rising pitch), the hammer (swish, then steel tink + board thock), the bolt (strain creaks on
  each footfall, fatigue ticks, then the snap: crack + two halves ringing with a Doppler drop + release thunk + chain
  jolt).
- **Level convention per event**: a naive level in LU relative to the voice stem (the event's maximum momentary
  loudness), then applied = naive - 6 dB (the standard rule) + distance and intensity offsets. Big hits sit at
  -6 to -10 LU applied (bolt snap, big splash); background steps at -20 to -27.
- **Distance**: the same sound is quieter and low-passed when the camera is far (74 boots at 80 m: -27 LU; at 4 m: -12).
  Column sounds get more valley reverb.
- **Pan** with position on screen (-0.5 to +0.6), subtle.
- **Beds** are integrated loudness, not reduced by the -6 rule: daytime valley air -30, river close around the
  characters -19, golden-hour calm -29 (breeze, blackbird, crickets), town air -29, river bank -26, mine drips, room
  tone. A bed changes at every environment change.
- **Crowd**: murmur of about 22 voices under the setting; a cheer swell on the pride line; a dozen "oof / ugh / ow"
  on the landing; groans after; chatting on the epilogue.
- **Camera moves get a soft whoosh** (-17 LU) and crossfades a lighter one (-18).
- **Footsteps** per character at their own pace; a marching column is one stomp per footfall with the deck flex
  under it, growing in amplitude as the bounce grows (0.34 to 0.54).
- Comic sounds are allowed where the picture is comic (a "ta-da" chord on the promotions, nine pops), never on a death.

## 5. Sound notes per beat (write these in the script file)

```
- Bed: harbour water lapping, gulls, crowd murmur under beats 2-3; a church bell once (Sunday).
- Test: thirty pairs of boots thudding across planks, hull creak rising each run; the creak holds on "tips over".
- Gusts: a soft whoosh then a bigger one; rigging groan; on "under" a deep rush of water, then bubbles.
- Deadpan pair: splashes and shouts for "Luckily", near silence with one muffled knock for "Unluckily".
- Explanation: music drops to a soft pad; rowing-boat wobble and a single splash; a wooden clunk when the stones land.
- Score: a proud march at the start, falters on each lean, stops dead on "under", returns as a slow waltz, a wry
  march for the promotions, swells for the raising, final sting on "mile".
```

## 6. The cue sheet (deliverable)

A `cues.md` next to the mix with: file list and lengths; master loudness (integrated, true peak, LRA, max momentary);
per-section loudness table (voice, music, sfx, bed, margin, speech median and p10 margin); the music map with time,
frame and what plays; the SFX event table with number, time, frame, cue name, description, naive LU, applied LU, mix
LUFS and pan. A cross-check with an independent loudness meter.

## 7. Order of work

1. Per scene, during production (section 9): the scene's bed and events as an SFX stem, muxed with the voice into the
   scene review file. Keep the stem.
2. After the last scene is approved: lock the picture's time constants (shot boundaries, flash, impacts, word times).
3. Merge the scene event tables into one; re-check levels across scene boundaries.
4. Compose the score to the music map; section gains to the target LU under the voice; rides under quiet final words.
5. Mix: voice gain only, music +3, SFX -6, duck, limiter to -1.2 dBTP, integrated about -15 LUFS.
6. Write the cue sheet; measure the per-section margins; fix any speech p10 margin under about 1 LU.
7. Mux with the picture; the file ends with the ring-out.

## 9. Per-scene sound during production (what the scene review file contains)

For every scene, before its video is sent for approval:
1. **Bed**: the environment's ambience for the scene's frames (valley air, harbour water and gulls, crowd murmur,
   mine drips, room tone), at the bed levels in section 4; a new bed at every environment change, crossfaded over the
   picture's crossfade.
2. **Events**: one row per visible event and per effect in the scene's VFX list (`vfx-skill.md`), placed on the frame
   from the words and the impact times, with naive LU, the -6 dB rule, distance low-pass and reverb, pan.
3. **Crowd and footsteps** for the cards in the scene (stomps per footfall, strollers at their own pace, cheers on cue).
4. Render `audio/sfx_sNN.wav` for the scene's length; mux voice + SFX into the review file (`-filter_complex amix`
   or the mix script). No music yet; a note in the scene plan says what the score will do here (full, drop-out, waltz).
5. Check: voice on top (speech margin over the bed at least about 8 LU); no event louder than the voice; every effect
   has its sound and every sound its picture.
6. Keep the stem and the event table; the final mix (section 7) re-balances them under the score.

Code path: `code-templates/audio/` takes per-scene frame ranges; image path: source or generate the SFX, place with
ffmpeg `adelay`, `volume`, `lowpass`, `aecho`, `pan`, then `amix`.

## 8. Sound checklist

- [ ] Voice on top in every section (margin table filled).
- [ ] Music changes at every beat; dead stop on the snap; sting on the last word.
- [ ] Every visible event has a sound with distance and pan.
- [ ] Beds change with the environment.
- [ ] Integrated about -15 LUFS, true peak -1.2 dBTP.
- [ ] Cue sheet written; timings locked before the mix was made.

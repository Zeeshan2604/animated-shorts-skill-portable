---
name: voice-narration-skill
description: Narration delivery and voice generation. One steady tone, the pace modes (including the measured long-form presenter pace), hero-word stress, emotion per line, ElevenLabs audio tags and settings with their reasons, word-timing files, voice loudness targets, how the mix sits under the voice, and voice descriptions for AI-generated dialogue characters. Use when writing the tagged read, generating or recording the voice, casting AI voices, or timing visuals to words.
---

# Voice and narration skill

Learned from: the style bible (voice measurements of 20 shorts), the storytelling lesson notes, the Vasa script's
ElevenLabs section (checked against the ElevenLabs docs on 2026-11-04), the mix cue sheets, and the long-form
tutorial "5-Step Workflow: How to Make Viral AI Short Dramas" (transcribed 2026-11-06).

## 1. The voice in one paragraph

One narrator, one steady tone for the whole video. The voice starts on frame 1-4 and ends on the last word. It never
shouts, never does accents, never laughs at its own joke. Emphasis comes from hero words, not from volume. Emotion
changes every line but stays inside a calm read. The listener should feel a confident friend telling a true story,
not a presenter.

## 2. Pace modes

| Mode | Words/s | Pauses | Feel | When |
|---|---|---|---|---|
| Fast steady (reference channel) | 3.5-4.1 (median 3.7) | almost none: word gaps over 0.25 s total under 1 s per video | relentless, deadpan | 55-70 s shorts with many beats |
| Calm storytelling (our preference) | 2.77 | up to four `[long pause]` stops of about 1 s each (after the hook, the climax, the deaths, the irony) | warm, natural, full sentences | story shorts up to about 95 s |
| Long-form presenter (measured on one 20-min tutorial) | 3.0 overall; 3.9 in the 18 s cold open; 2.5 in the sign-off | natural sentence pauses; pauses while a result plays | friendly expert, first person, contractions, "I promise", "stupid easy" | tutorials and explainers |

Budget words to the mode (see `script-writing.md` section 3). Count with `wc -w` on the clean text. In long-form the
pace is fastest in the hook and slowest in the call to action; plan the slow-down rather than letting it happen.

## 3. Hero words and emotion (delivery)

- Stress the 3-5 hero words per line; let the rest go. Monotone makes the listener keep about a fifth of the words
  because nothing signals what matters.
- One emotion per line, changing every line. Write it in the script table; the read follows the table.
- Pauses are placed, not improvised: ellipsis for a hesitation with weight ("sailed less than a mile... and sank"),
  a dash for a clean short pause, `[long pause]` for a real stop.
- Emphasis on a single word: put it in quotation marks in the tagged text ("half" the stone). Capitals read as
  shouting; do not use them.

## 4. ElevenLabs tagged read (v3 / v4)

- **One descriptive voice tag at the top** sets the whole read: `[calm, warm storytelling voice]`. Descriptive tags
  that name the voice quality work best.
- **At most one emotion tag per emotional turn**, on the line it belongs to: `[quietly]`, `[sighs]`, `[curious]`,
  `[deadpan]`, `[warmly]`. All from ElevenLabs' own example list. Never `[laughs]`, `[excited]`, `[shouts]` or accents
  on a calm voice: "a meditative voice shouldn't shout".
- `[long pause]` x4 maximum. v3/v4 do not take SSML `<break>`; Flash and Multilingual v2 do not take tags at all (they
  take `<break time="1.0s" />`, max 3 s).
- Tags are not spoken, but can occasionally be read as a sound-effect request: listen for a spoken "pause" or an odd
  sigh and regenerate that take.
- About 1,300 characters for a 250-word script (v3 limit 5,000, v4 limit 10,000).

Settings and workflow:
1. Model: Eleven v4 (`eleven_v4`) or Eleven v3.
2. Voice: a designed voice or an Instant Voice Clone whose own samples are calm narration. Long continuous clone
   samples; short ones cause unnaturally fast speech. Professional Voice Clones are not fully optimised for v3.
3. Stability: Natural first; Creative if tags are ignored; Robust only if the read goes chaotic. Speed 0.9-1.0.
4. Generate 3-4 takes, keep the best. Output varies between runs.
5. Export WAV 48 kHz into `voice/voice.wav`.

Example tagged opening (Vasa):
```
[calm, warm storytelling voice] In 1628, the most powerful warship in the Baltic sailed less than a mile... and sank in front of the crowd that came to cheer it.

[long pause]
```

## 5. Word timings (everything is timed to words)

- Make `voice/words.json` with per-word start and end times: ElevenLabs "with timestamps" (character alignment) or
  any speech-to-text with word times on the finished WAV, aligned to the clean text (tags stripped).
- **Hand-fix the word timings.** Every camera key, expression swap, flash, kick and sound hit is placed from this
  file. Visual reactions land 0-3 frames before the word onset.
- Lock the voice before the sound is made. A later timing change means re-running the whole sound.
- Alternative measured in the field: a 400 ms momentary "speech margin" (voice minus bed) around each word; the
  10th percentile must stay above about 1 LU so the quietest word is never buried.

## 6. Loudness and how the mix sits under the voice

- Reference channel: integrated -14 LUFS, loudness range about 2.4 LU (heavily compressed), bed only 5-10 dB under
  speech.
- Our mixes: integrated -15 LUFS, true peak -1.2 dBTP, LRA 2.6 LU; voice stem -15.4 LUFS with gain only (no EQ, no
  compression, no pitch); music stem about -26 LUFS, SFX about -29 LUFS.
- Standard mix rule: music +3 dB, SFX -6 dB, voice unchanged; a -3 dB speech duck on the music keyed from the word
  times (the lake short used -8 dB).
- Per-section margin (voice minus bed, integrated) of 8-11 LU in action sections, up to 18 LU where the music drops
  out; speech-window median margin 7.5-11 LU.
- Music rides of -2 to -4 dB under quiet sentence-final words so the last word of a sentence is never under the band.

## 7. Recording instead of generating

If recording a human voice: one take per paragraph, sitting, 20-30 cm from the mic, same distance for every take;
read the hero words from the table; mark pauses on the page; do not perform the jokes. Normalise the stem to about
-15 LUFS and leave it otherwise untouched.

## 8. AI-generated dialogue voices (from the short-drama tutorial)

- Write a **voice description per character** (age, timbre, energy, accent) and attach it to every scene in which the
  character speaks, so each generation starts from the same brief.
- **Describe an accent as sound, not as a label.** "French accent" produced an American voice; "a soft uvular R made
  at the back of the throat" produced the French R. Name the specific vowels and consonants, the rhythm, the pitch.
- **Listen to all takes together** after generating a scene, to check the voices match across scenes before moving on.
- A voice that drifts is a continuity break like a face that drifts; regenerate the scene, not the whole episode.

## 9. Checklist before the voice is locked

- [ ] Word count inside the budget for the mode.
- [ ] Clean text and tagged text are word-for-word identical once tags are stripped.
- [ ] One voice tag at the top, at most five emotion tags, at most four long pauses.
- [ ] 3-4 takes generated; the chosen take has no leaked tags.
- [ ] words.json made and hand-fixed.
- [ ] Voice stem at about -15 LUFS, gain only.
- [ ] (Dialogue) every character has a voice description; takes checked together.

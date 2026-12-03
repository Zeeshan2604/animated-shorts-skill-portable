---
name: publishing-analytics-skill
description: Everything after the render. Channel setup, title and description formulas, thumbnail and first frame, upload settings, publishing cadence, what to read in the first 48 hours and what to ignore, the shorts metrics that matter (average percentage viewed, swipe rate), and the monetisation policy on AI-made content. Separates what YouTube itself has said from what one creator observed on one channel. Use when packaging, uploading and reading the first results of any video.
---

# Publishing and analytics skill

Sources: the YouTube growth-and-discovery interview (see `algorithm-distribution-skill.md`, YouTube's own statements)
and the 24-hour channel case study (Jack Craig, transcribed 2026-11-06; one creator, one channel, one video; marked
"creator's claim" where it is his observation rather than a platform statement).

## 1. Channel setup (creator's claims, low risk to follow)

- Use an account that is at least a week old and has some watch history before the first upload.
- Name: brainstorm with an assistant from a one-line channel description; if the handle is taken, add a short suffix.
- Profile picture: one image that shows the transformation the channel promises (dirty fur left, clean fur right).
  A banner is optional; it does not change views. Spend the time on videos.
- Channels are brands aligned with audiences (YouTube's statement): one channel per audience, mixed formats are fine
  for the same audience.

## 2. Packaging a video

| Item | Rule | Source |
|---|---|---|
| Title | follow the title formula of the studied format with the nouns swapped; say the topic plainly (topic fit is the entry ticket to candidacy) | creator + YouTube |
| Title length and emoji | the creator adds two emoji to shorts titles; optional, not a rule | creator |
| Description | model the layout of the studied channel; the topic in the first line; three hashtags at the bottom; links and chapters for long-form | creator |
| Tags | a few relevant tags; low impact | creator |
| Audience | "not made for kids" unless it is | creator |
| Thumbnail (shorts) | design the thumbnail as the video's first frame; set it as the custom thumbnail from the mobile app (shorts cannot set it on desktop); it mostly matters if the short is served on the home page | creator |
| Thumbnail (long-form) | one clear subject that survives being seen six times (viewers skip a thumbnail several times before clicking) | YouTube |
| Captions | the studied channel burns in captions; our story shorts do not (standing rule: no text on screen) | ours |
| Length (shorts) | 59 s on the case-study video; our story shorts 55-95 s | |
| Chapters (long-form) | timestamps in the description with claim- or question-style titles | measured on two long-form videos |

## 3. Cadence

- Have the second video ready before the first is published, so a flop can be answered at once.
- The creator waits while a video is "being pushed" and does not upload the next one until it has flatlined for about
  12 hours ("give the algorithm one thing to focus on"). **This is a creator's belief.** YouTube's own description is
  per-viewer ranking with no mention of a channel-level attention budget. A safe reading: publish on a steady schedule
  and do not panic-post, but do not withhold finished videos out of superstition.
- New channels: the system matches by topic fit without history and builds from the first interested viewers (YouTube).
  The creator saw this as "test pushes" (a rise to about 1,000 views, then larger rises at about 5 and 7 hours, then
  hourly). Both descriptions fit the same data.

## 4. What to read, and when

| When | Read | Ignore |
|---|---|---|
| Hour 1-12 | nothing that decides anything; note average percentage viewed on a short if curious | view count; subscriber count |
| Day 1-2 | subscriptions-feed traffic slice (click-through and watch time relative to your other videos: the one slice not shaped by the algorithm); average percentage viewed; like/dislike ratio | the shape of the first rise |
| Week 1-4 | suggested and browse traffic; retention graph (where the drop is, relative to similar videos); comments as a lagging signal of enjoyment; new vs returning viewers | one video's peak |
| Month 2+ | evergreen growth (many videos get most views a month or more later) | |

Shorts metrics the creator used: **average percentage viewed** (82 % at hour 12, 88 % at hour 20, 85 % at 300,000
views, down about 18 % by 700,000 views as the audience broadened; 82-88 % on a 59 s short is strong) and **swipe
rate** (the share who stay past the first three seconds; the hook's number). Comments lagged views by more than a day;
subscribers went 3, 18, 30, 730, 2,000 across 48 hours. YouTube's caveat: click-through and view duration fall as a
video reaches broader audiences; aggregates look worse as reach grows. Judge relative to your own similar videos.

## 5. Monetisation and AI-made content (creator's reading of policy; verify against the current policy page)

- The inauthentic-content policy targets (a) content with minimal variation across uploads and (b) content easily
  replicable at scale. A manual process with a large human element (studied structure, written script, per-scene
  prompts and fixes, editing) is the creator's argument for why his content is not covered.
- Our rules already satisfy that reading: facts researched per video, an original script, a design bible, per-scene
  review, original sound.
- Keep a short production log per video (what was decided and fixed) as evidence of the human process.

## 7. Generating the thumbnail, the titles and the description (after the final video is approved)

**Thumbnail: three candidates.**
- Shorts: the thumbnail is the first frame, so design frame 0 as a poster: the hero object or face large, inside the
  middle 80 % of the height, one clear subject, strong silhouette against a plain sky or wall, the light preset's
  warmest colours, no text. Code path: a thumbnail camera variant of frame 0 (10-15 % closer than the hook camera)
  rendered as a still at 1440x2560; image path: a poster version of the hook keyframe with the same references. It must
  survive being seen six times: no joke that goes stale, no clutter.
- Long-form: 1280x720, one subject at 40 % or more of the frame height, high contrast, face or object looking into
  the frame, the topic obvious without reading; text only if the user asks and then at most three words.
- Offer three: hero-centred, face-centred, before/after split. The user picks.

**Titles: five options**, each under 60 characters, each with the topic in plain words a viewer would type, each one
the video pays off:
1. the hook sentence shortened ("74 Soldiers Knocked Down a Bridge by Marching");
2. the number formula ("The Bridge That Fell to 74 Footsteps");
3. the question ("Why Did a Bridge Collapse Under Marching Soldiers?");
4. the "how X did Y" ("How 74 Soldiers Destroyed an Iron Bridge in Step");
5. the studied format's own title formula with the nouns swapped.
No adjectives of opinion ("insane", "unbelievable"); no claim the video does not make. Emoji only if the user wants.

**Description**: line one is the topic plus the hook; three to five lines telling the story without the twist; a
sources list (the facts table's links, which also documents the human research); chapters with timestamps for
long-form; the previous and next episode for a series; three hashtags at the end. No links to private material.

**Tags**: five to ten plain topic words and names (place, year, object, the mechanism).

Save all of it to `projects/<slug>/PACKAGING.md` with the chosen title and thumbnail marked.

## 6. Checklist at upload

- [ ] Title says the topic plainly and follows the format's title formula.
- [ ] Description: topic in line one; chapters for long-form; links; three hashtags.
- [ ] Thumbnail is the first frame (shorts) or one clear subject (long-form); set via mobile for shorts.
- [ ] Not made for kids; tags added; notifications and subscriptions feed on; comments on.
- [ ] Next video ready; review dates set for day 2 and week 4; no decisions in the first 12 hours.
- [ ] Production log saved.

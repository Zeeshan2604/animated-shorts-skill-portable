---
name: algorithm-distribution-skill
description: How YouTube's recommendation system decides who sees a video, as explained by YouTube's senior director of growth and discovery, and what that means for how we write, title, package, publish and judge videos. Pull not push, per-viewer ranking at the moment of opening the app, no single metric, long-term viewer value, audiences learned separately, evergreen timing, repeated impressions, decision fatigue and series, channels as brands, traffic sources, the subscriber-feed slice, and new-channel discovery. Use when deciding what to make, how to package it, when to publish, and how to read analytics.
---

# Algorithm and distribution skill

Learned from: "YouTube Algorithm 2026 - What Creators Need to Know" (Creator Insider, Inside YouTube Podcast, 39:31,
published 2026-09-01, transcribed 2026-11-06). Guest: Todd Beaupre, YouTube's senior director of growth and discovery;
host: Rene Ritchie. Everything in sections 2-6 is his account of the system, in our words. Section 7 is what we do
about it.

## 1. The system in one paragraph

Nothing is "pushed". When a viewer opens the app or turns on the TV, the system builds a list for that viewer at that
moment from what they have watched, the device and the time of day: it gathers candidate videos, then ranks them for
that one viewer. Every viewer gets a different ranking of the same video. The goal it optimises is long-term viewer
value: that the viewer feels good about coming back tomorrow and for years. No single metric decides anything. The
system learns how different audiences react to the same video separately, keeps trying evergreen videos for months,
and follows what viewers pull rather than pushing what YouTube prefers.

## 2. How ranking works

| Claim | Detail | Consequence for us |
|---|---|---|
| Pull, not push | recommendations are generated per viewer at the moment they open YouTube; only notifications are pushed | there is no "release" to win; there are millions of individual rankings every minute |
| Context matters | time of day, device, history with the channel and topic | long videos get saved for the TV at night; shorts get watched while waiting for coffee |
| Two stages | candidates are brought in for the viewer, then ranked for that viewer | a video must first be a plausible candidate (topic fit) before any metric counts |
| Per-viewer, not per-video | the system does not ask "who is the audience for this video"; it asks "what is best for this viewer now" | aggregate metrics mislead; a video can be great for some and wrong for others at the same time |
| Audiences learned separately | subscribers, non-subscribers and people who never watched the channel are modelled as different audiences with different expectations | a weak reaction from subscribers does not sink a video for new viewers |
| No single metric, no fixed weights | views, click-through rate, absolute and relative watch time, likes, dislikes, comments and satisfaction surveys all feed in; the weights differ per platform (TV vs mobile) and per viewer | there is no magic number to optimise; look at many signals relative to each other |
| Time is not automatically value | watching a long video to the end hoping for a payoff that never comes is caught by surveys | the ending must deliver; a disappointing payoff is measured |
| North star | long-term viewer value, sustained over years | satisfy the viewer, not the metric |
| Not penalised | comments off, moderated comments, ads off: none is treated as low engagement | configure the channel for the audience, not for the algorithm |

## 3. Timing and impressions

- The first hour is a mix: even then a video reaches people who have never watched the channel; a majority of a
  channel's audience can be non-subscribers.
- Decisions are not based on the initial moments; billions of new impressions a day keep teaching the system.
- Many videos peak on day one, but many get the majority of their views a month or more later; evergreen content keeps
  being tried on new viewers. (The host's biggest videos took several months to become his biggest.)
- Repeated impressions are normal: a viewer may skip a thumbnail six, seven or ten times and then click and enjoy it.
  Experiments capped repeats at eight; one viewer was shown a channel's uploads 19 times without noticing. Viewers who
  follow 50 channels cannot watch everything and often scroll only through their top 30.
- The system tries to show a long video when the viewer's context fits (TV, evening) and less when it does not.
- Instant analytics are "something of the past": do not judge a video in its first hours.

## 4. What viewers are asking for (and the system follows)

- "Puddles don't cause rain": YouTube is not pushing longer videos; viewers on TV want longer videos and series, so
  longer videos get recommended. Viewers on mobile want to swipe without choosing, so shorts grow. Both come from
  decision fatigue: choosing feels like work when you want to be entertained.
- Series work on television because one decision covers hours of viewing. Episodic content and playlists are a
  structural advantage, not a trick.
- Less is more: fewer, bigger thumbnails on the home page grew both long-form and short-form watching, because too
  much choice makes viewers choose nothing. Hundreds of experiments run at any time; small visible changes are tests.
- A video's appeal sets its ceiling: a blockbuster topic gets hundreds of thousands, a niche topic gets thousands,
  and both can be worth making. Do not aim every video at the channel's high-water mark.

## 5. Channels, topics and formats

- The system is video-centric; it does not assign a channel one category. It distinguishes videos inside a channel
  by format, length and topic per viewer: a viewer who only watches the shorts, or only the accessibility videos, is
  shown those.
- Align channels with audiences, like brands: if the same viewers would watch both kinds of content, one channel;
  if the value propositions differ (upscale sushi vs grab-and-go pasta), separate brands. A wrong choice is not fatal:
  the system also recommends across channels when the same viewers watch both.
- Pivoting takes patience: a new topic needs time for the audience to warm up and for the creator to get good at it.
- Long-form, shorts, podcasts and live streams on one channel are fine; viewers who want only one subset get that subset.
- Goals differ (views, revenue, voice); some creators earn far more with far fewer views. Decide the goal per video.

## 6. Traffic sources and analytics (how to read them)

- The number one place subscribers watch a channel's videos is the suggested list on the watch page, while watching
  another channel, not the subscriptions feed. Suggested videos are connected by shared viewers, not by shared topic;
  cross-topic suggested traffic is a good sign, not a mistake.
- Home-page ranking is learned from home-page behaviour. Behaviour arriving via embeds, ads or shared links is weighted
  little if it does not predict home-page behaviour, so an embed with poor retention does not drag the video down.
- Do not switch off subscriber notifications or the subscriptions feed; that only removes an audience the system
  would have learned from separately. Nothing is decided on the first hour or the first 10,000 viewers.
- The subscriptions-feed traffic source (under browse features) is the one slice of analytics not shaped by the
  algorithm: the audience is the same for every upload, so differences in click-through rate and watch time between
  videos there are about the content. Expect about 10 % click-through or less even on the best videos; a subscription
  is a weak signal, and most subscribers do not watch most uploads. The system is built for that.
- Read metrics relative to your own videos of similar length: percent watched, absolute watch time, retention graphs
  (where people drop relative to other videos), like rates. Then listen to the audience, not only the numbers.
- "New, casual and regular viewers": a channel's views are many different people, and the share that watches most
  uploads is tiny. Plan content for core fans, casual fans and first-time viewers at once.
- New channels and fresh videos: parts of the system do not need viewer history; they match the video's topic to the
  viewer's topical preferences and build from the first interested viewers. If no interested viewers are found, the
  video stops getting impressions. YouTube tracks how many videos get a chance and whether creators reach sustainable
  revenue.
- The closing advice: focus on your audience, not the algorithm; think like a viewer (a viewer watching cooking will
  click a sports video next; that is a change of channel, not a targeting error).

## 7. What this means for our videos

1. **Topic fit is the entry ticket.** Candidate generation matches the video's subject to viewer interests before any
   metric is seen. The title, the first sentence, the thumbnail and the description must say plainly what the video is
   about, in the words a viewer would use. A clever title that hides the topic costs candidacy.
2. **The hook and the thumbnail earn the click; the ending earns the return.** Click-through measures how attractive
   the idea looks; satisfaction surveys catch a payoff that never comes. Our rule that the twist must deliver and the
   video ends on the last word is not just style; it is measured.
3. **Series and episodes are structurally favoured on TV.** The short-drama cliffhanger, numbered story series and
   playlists reduce the viewer's decisions. Make the next video easy to find from the end screen and the description.
4. **Shorts earn their place by being swipeable and instantly clear.** The loudest moment first, no setup.
5. **Judge nothing in the first hours.** Check the subscriptions-feed slice after a day for content signal; check
   browse and suggested over weeks; expect evergreen story shorts and explainers to keep growing for months.
6. **Keep notifications and the subs feed on; keep comments on where possible.** Neither off state helps; the
   feed is also our cleanest measurement.
7. **One channel per audience.** True-story cartoon shorts and dialogue dramas can live together only if the same
   viewers want both; otherwise separate brands. Mixed formats for the same audience are fine.
8. **Set the ceiling per topic before publishing** (blockbuster vs niche) so a 10,000-view niche video is read as
   success, not failure.
9. **Expect repeats.** A thumbnail is seen several times before the click; make it survive the sixth look (one clear
   subject, no text that gets stale).
10. **Metrics to track per video**, always relative to our own similar videos: subs-feed click-through and watch
    time; percent watched and the retention graph (where the drop is, relative); like rate; suggested-traffic share;
    new vs returning viewers. Never the first-hour view count.

## 8. One creator's 48 hours (observations, not platform statements)

From the 24-hour channel case (Jack Craig, one new channel, one 59-second short, transcribed 2026-11-06). Useful as a
picture of what a new channel's first days can look like; none of it is confirmed by YouTube's own account above.

| Hour | Views | Average percentage viewed | Subscribers | Comments | Note |
|---|---|---|---|---|---|
| 12 | about 1,000 | 82 % | 3 | 0 | a first rise, then flattening |
| 20 | 14,500 | 88 % | 18 | 0 | larger rises at about 5 and 7 hours, then hourly |
| 27 | slowing | | 30 | 0 | "flatline"; the creator holds the second upload |
| about 36 | 300,000 | 85 % | 730 | 22 | a sudden large rise after the flat period |
| 48 | 694,000 | down about 18 % | 2,000 | | about 10,000 views per hour |

His interpretations ("test pushes", "give the algorithm one thing to focus on", "wait for a 12-hour flatline before the
next upload", "an account at least seven days old with watch history") are beliefs. YouTube's description is
per-viewer ranking that keeps trying a video on new audiences for as long as it finds interested viewers, which also
explains a flat period followed by a surge. What transfers safely: do not judge in the first hours; retention on a
short is the number to watch early; comments lag views by a day or more; the audience broadens and the retention
aggregate drops as reach grows (he lost 18 points of average percentage viewed between 300,000 and 700,000 views,
exactly the effect described in section 2).

## 9. Checklist before publishing

- [ ] The topic is obvious from title, thumbnail, first sentence and description.
- [ ] The payoff delivers; the ending is the strongest part, not an outro.
- [ ] The next video is linked (end screen, description, playlist, series naming).
- [ ] Notifications and subscriptions feed on; comments on.
- [ ] The expected ceiling for this topic is written down.
- [ ] A review date set for day 2 (subs-feed slice) and week 4 (suggested and browse), not hour 1.

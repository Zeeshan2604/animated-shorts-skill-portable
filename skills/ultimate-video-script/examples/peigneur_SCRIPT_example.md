# "The Lake That Went Down the Drain" — original script v1 (2026-11-02)
Format: cartoon-3D stickman short per `SKILL.md` (~3.7 words/s, 55-70 s, no captions, one steady voice, our own characters and story).
Target: 279 words ≈ 70-75 s at 3.7-4.0 w/s (v2 after the user's clarity edits). It sits at the top of the window; two optional cuts are marked below if the voice runs long (cut 1 alone brings it to 263 words).

## Facts (checked 2026-11-02; every line of the script maps to one of these)
| # | Fact | Source |
|---|---|---|
| F1 | 20 November 1980, Lake Peigneur, Louisiana. A Texaco-contracted rig was drilling for oil from a platform in the lake. | [Wikipedia](https://en.wikipedia.org/wiki/Lake_Peigneur), [64 Parishes](https://64parishes.org/?p=59916) |
| F2 | The lake was about 10 ft deep and roughly 1,300 acres (some say 1,000+). | Wikipedia, [Amusing Planet](https://www.amusingplanet.com/2022/04/the-lake-peigneur-drilling-disaster.html) |
| F3 | The 14-inch drill bit stuck at about 1,230 ft, then broke through into the Diamond Crystal salt mine under the lake. | Wikipedia, Amusing Planet |
| F4 | The platform tilted; the crew got off to shore and watched the rig go under in a 10-ft lake. | Wikipedia, [Think Reliability case study](https://blog.thinkreliability.com/case-study-lake-peigneur) |
| F5 | A whirlpool about a quarter of a mile across formed and swallowed a second rig, a tugboat, about 11 barges (11-13 across sources), a barge dock and about 65 acres of shore including part of Live Oak Gardens (botanical garden). | Wikipedia, [Missed History](https://www.missedhistory.com/article/louisiana-lake-peigneur-disaster) |
| F6 | Two fishermen's boat bottomed out as the lake drained; they walked to shore through the mud. | Think Reliability case study (names not confirmed; keep them anonymous) |
| F7 | The Delcambre Canal, which drains the lake to the Gulf, reversed and poured in, making a waterfall of about 150 ft (164 ft in one source), the tallest ever in Louisiana. | Wikipedia, Amusing Planet |
| F8 | The lake drained in about three hours. | Think Reliability, [Watts and Wild](https://wattsandwild.com/articles/lake-peigneur-texaco-salt-mine-disaster) |
| F9 | Water dissolved the salt and widened the hole on its own. | Wikipedia, 64 Parishes |
| F10 | 55 miners were underground; all escaped (via the mine lift/shaft). The rig crew all escaped. No deaths, no serious injuries. | Wikipedia, 64 Parishes, Amusing Planet |
| F11 | Gulf water refilled the crater; the lake is now a saltwater lake about 200 ft deep, the deepest in Louisiana. | Wikipedia, Amusing Planet |
| F12 | Days later, 9 of the sunken barges resurfaced. | Wikipedia, 64 Parishes |
| F13 | The federal mine-safety inquiry could not decide whether the rig was in the wrong place or the mine's map was wrong; each company blamed the other; out-of-court settlements of $32 M (to the mine) and $12.8 M (to the garden). | Wikipedia, [MoneyWeek](https://moneyweek.com/360397/20-november-1980-the-lake-peigneur-disaster) |

Flags (not in the voice-over): no source reports the rigs being recovered, so "the rig never did" is an inference from silence; if that is too soft, swap the line for "The rig is still down there" only after checking the MSHA 1981 report. The "65 acres" figure is in Wikipedia and one secondary source; the garden settlement (F13) corroborates that the garden lost land.

## Script
In 1980 an oil crew pulled the plug on a lake, and the whole lake went down the drain.
In Louisiana, an oil company called Texaco is drilling in the middle of a lake ten feet deep.
At twelve hundred feet the drill jams, and the platform starts to lean.
The crew row for shore, and the whole rig slides into ten feet of water, and keeps going.
A whirlpool opens up a quarter of a mile wide, and swallows a second rig, a tugboat, and eleven barges.
Two fishermen feel their boat hit the bottom, climb out, and walk home through the mud.
Then the canal that drains the lake runs backwards, and Louisiana gets a hundred-and-fifty-foot waterfall.
Three hours later the lake is gone. Where did the lake go?
You see, under the lake was a salt mine, and the drill had punched a hole in its roof.
Ever stirred a spoon of salt into water? It doesn't sink, it vanishes. That mine was made of salt, and the lake was water.
Every gallon that poured in made the hole bigger, so more poured in, until a fourteen-inch hole was the size of a lake.
Fifty-five miners were down there. All of them got out.
Luckily, nobody died.
Unluckily, sixty-five acres of botanical garden did.
The sea refilled it, and the ten-foot lake is now two hundred feet deep.
Days later, nine of the sunken barges floated back up. The rig never did.
The oil company said the mine's map was wrong. The mine said the oil company's map was wrong. Nobody ever found out. The proof is at the bottom of the deepest lake in Louisiana.

Optional cuts if the voice runs past 70 s (drop in this order):
1. "Two fishermen feel their boat hit the bottom, climb out, and walk home through the mud." (−16 words, −4 s)
2. "Days later, nine of the sunken barges floated back up. The rig never did." (−17 words, −4.5 s) — then end the refill line with "...two hundred feet deep." as the lead-in to the twist.

## Beat map (for `story.ts` once voice + words.json exist)
| Beat | Lines | Light | Set piece | Camera / DOF |
|---|---|---|---|---|
| Hook | 1 | day | Top-down of the lake with a plughole-style whirlpool already spinning; the rig circling it. White flash after "drain". | aerial, sharp, slow push |
| Setting | 2 | day | Flat glassy lake, cypress shore, tiny rig in the middle, two fishermen far off. | wide → glide to rig |
| Jam | 3 | day | On the platform: drill string judders, crew faces go from bored to nervous; deck tilts 5°, then 12°. | MS, DOF on crew, kick on "jams" |
| Rig sinks | 4 | day | Rowboat foreground, rig behind sliding under; the water is visibly shallow (reeds) and it still keeps going. | low water-level CU, roll 4° |
| Whirlpool | 5 | day | Quarter-mile funnel; second rig, tug, then barges spiral in one at a time (count them, prop joke). | aerial orbit, no DOF |
| Fishermen | 6 | day | Boat tips onto mud, two stickmen step out, bucket of fish, walk off deadpan. | MS, DOF |
| Waterfall | 7 | day → golden | Canal arrows reverse; a waterfall pours *into* the crater; a "Welcome to Louisiana" style sign for scale (no text per rules: use a tiny alligator or heron for scale instead). | glide, golden light |
| Mystery | 8 | golden | Empty muddy crater, a single boat on its side. Freeze creep. | wide, push 0.6%/f on "go?" |
| You see | 9-11 | night-blue | Cutaway: lake above, mine galleries below, the drill tip through the roof; insert of a spoon of salt stirred into a glass and vanishing; the mine walls then melt the same way and the hole widens in steps. | cross-section, dolly down |
| Miners | 12 | night-blue → lamp | Headlamps in a gallery, water at the ankles, the lift cage going up full. | low, DOF on lamps |
| Deadpan pair | 13-14 | day | Smiling crew on shore / the garden's flowerbeds sliding into the hole. | hard cut between the two |
| Refill | 15 | day | Time-lapse: sea water filling the crater; depth marker from 10 to 200 ft (number on a prop, allowed as a prop, not a caption). | wide, creep |
| Corks | 16 | day | Barges pop up one by one, bobbing; a beat of still water where the rig should be. | low water-level |
| Twist | 17 | golden | Two stickmen in suits each holding a map and pointing at the other; final shot sinks under the surface into dark blue; end on "Louisiana". | MS → dolly into water |

## Sound notes (for `timeline.py`)
- Bed: lake air, insects, distant outboard. Drill rumble under beats 3-4.
- Whirlpool: low rotating wash, pitch falling; one "glug" per barge (11, accelerating).
- Waterfall roar grows under beat 7, cuts dead on "gone".
- Explanation: music drops to a soft pad; spoon-in-glass clink and a soft fizz as the salt vanishes.
- Barges resurfacing: nine comic pops, rising pitch.
- Score: lazy swamp two-step at the start (fiddle + tuba), accelerates into the whirlpool, stops for the mystery line, returns as a slow waltz for the explanation, final sting on "Louisiana".

# Vasa short: production design bible (2026-11-05)

For the frame generator (Gemini) and for whoever builds the 3D world. Every item below is either a **FACT** (with its source) or a **DECISION** (ours, fixed here so the generator never has to invent). If a thing is not on this page, it is not in the film. No text, numbers, captions, logos or emoji appear anywhere in any frame; numbers may exist only as physical props (a depth board is allowed, a subtitle is not).

Companion files: `SCRIPT.md` (voice, beat map, hero words), `ASSETS.md` (every downloaded 3D model, its licence and what it stands in for), `assets/downloads/` (the models).

---

## 1. Frame format and global look (applies to every frame)

| Item | Value |
|---|---|
| Frame | vertical 9:16, 1440 x 2560 (compose at 1080 x 1920, scale 1.333). Safe area: keep faces and the ship's silhouette inside the middle 80 % of the height; the top 12 % and bottom 15 % are covered by the player's UI. |
| Style | Flat 2D "bean-head" cartoon characters with ink outlines, standing as cards inside a painted, slightly chunky 3D world with black ink lines on every silhouette and depth jump. Think a storybook diorama, not a photoreal render and not anime. |
| World ink | Near-black #0b0a0c, ~3 px wide at 1080 width, constant with distance; on silhouettes, depth jumps and creases only; no line along the horizon or where a wall meets the floor. Character cards are NOT outlined by the world ink (they carry their own plum ink). |
| Character ink | Plum #241726, thicker on the shadow side of the body. |
| Colour | Saturated but not neon. Day frames: median brightness about 0.57, no crushed blacks, lit colours chroma C* around 55. Never lemon-yellow sunlight, never lavender on lit faces. |
| Shading | Two-tone: one lit colour, one shade colour per surface; shade gets a slight cool tint, lit faces stay warm. No gradients inside a single surface except sky and water. |
| Depth | Fog takes the horizon colour and starts 25 m out (day) or 20 m (golden); far objects go about 15 % bluer past 60 m. Lens blur (depth of field) on close-ups and medium shots, focus on the front character's eyes; wide and aerial shots are sharp edge to edge. Bloom only on the sun disc, lantern flames and gilding. |
| Film grain | None. |
| Characters | About 3.5 head-heights tall (adults), legs 1.4 head-heights, bean head with height/width 0.93, narrower chin, slightly pointed crown; stick limbs 0.055 of head width; ink-dot hands; no blush, no eye highlights; faces at brightness 0.93. Children: 2.5 head-heights. |
| Crowds | Many cards, each slightly different hat/colour; never two identical neighbours; cards always face the camera. |
| Forbidden | Text, letters, numbers, captions, speech bubbles, emoji, logos, modern objects (no plastic, glass bottles, wristwatches, cameras, phones, zips, sneakers, lifejackets) in any 1628 frame; blood; fire; lens flares; motion blur; photoreal skin. |

### Light presets (name them in the per-frame brief)
| Preset | Sun | Sky | Shade | Notes |
|---|---|---|---|---|
| **day** | from camera-left-high (azimuth 75°, elevation 48°), warm white | top #3e7fd2 to horizon #b8d0ec | cool blue-grey #4c4a5c tint only in shade | Fog = horizon colour. The default for the quay and the voyage. |
| **golden** | low backlight (elevation 7°), key colour #FFB36B | top #ffc47c to horizon #8a6f8a | violet-blue shade (#444380 on a facade), never brown | Sun disc #ffcf9e with soft bloom; real cast shadows; peach fog past 50 m. Used for the sinking and the mystery beat. |
| **night-blue** | no sun; cool skylight from above | #1a2740 to #2c3f62 | deep blue #141c33 | For the cross-section and the seabed. Lamps/lanterns are the only warm light. |
| **lamp** | one warm candle/lantern key (#ffb469) | interior, no sky | brown-black #241a14 | For the inquest hall. |
| **grey morning** | overcast, soft from everywhere | flat #b9c3cc | mild | 24 April 1961 only. |

### Colour palette (hex, use these exact values)
| Name | Hex | Used for |
|---|---|---|
| Baltic water, day | #4f7f8a surface, #2f5560 in shadow, #d9e6ea sun sparkle | harbour water (brackish, grey-green, never tropical blue) |
| Baltic water, golden | #c98a5a lit path, #4a4a6e shade | sinking beat |
| Tarred hull | #3a2418 (red-brown black) | the Vasa below the bulwarks |
| Vasa red | #a3251b | bulwarks, stern, quarter galleries, beakhead sides, gunport lids |
| Vasa mouldings | #e3c76b (pale yellow) | railings and mouldings |
| Gilding | #d9a93a lit, #8c6a1e shade | figurehead lion, royal arms, sculpture hair and weapons |
| Sculpture colours | #f0ead6 white, #3f7a3a green, #a3251b red, #6b4a2a brown, #5b3f7a violet, #2e4f8f blue | the stern and beakhead carvings (museum-listed colours) |
| Sail canvas | #e9e2cf lit, #a9a08c shade | ten sails |
| Rope | #7a6240 | rigging |
| Stone quay | #8d867a warm grey | quays and the palace plinth |
| Town walls | #c9a97a ochre, #b56a4f terracotta, #e6dcc3 cream, #8f6a4e timber | houses on the shore |
| Roofs | #7a3b2e red tile, #4a4f57 slate (castle tower) | |
| Castle tower crowns | #d9a93a | the three gilded crowns on the Tre Kronor spire |
| Sailor cloth | #d7cdb8 undyed, #6f6354 grey-brown, #4a5a7a blue-grey wool | jackets and trousers |
| Sailor trim | #9c2f2a madder red, #e3c76b yellow | the strips down the trouser seams |
| Officer cloth | #1f2233 near-black doublet, #f3efe4 white collar, #7a1f1f red sash | captain and admiral |
| Burgher cloth | #2c2c34 black, #5a2a2a wine, #3f5a3a green, #f3efe4 white | the crowd on the quay |
| Skin | #f3d8b7 (all characters; cards are cartoon, no ethnic shading) | |
| Mud / seabed | #1f2a24 | 333 years |
| 1961 wet timber | #2a211b with #6a7f86 wet sheen | the lift |
| Museum copper roof | #4d7a66 (verdigris) | the last beat |
| Museum interior | #1c1a1f walls, #3a2418 ship, #ffb469 spotlights | |

---

## 2. Cast (card characters)

Nobody is named in the voice-over. Internal names below are for continuity only. Every character keeps the same clothing, hat and colours in every frame they appear in.

### 2.1 Body and face rules (all cards)
- FACT (museum, "Life on board"): the navy issued no uniforms; sailors bought or made their own clothes: a jacket and short trousers of flax or wool, with strips of contrasting cloth or lace sewn down the outside seams of the trousers. Sources: https://www.vasamuseet.se/en/vasa-history/life-on-board
- FACT (general 1620s Northern European fashion; FIT Fashion History Timeline, V&A): men of rank wore a close doublet, full breeches to the knee, a wide "falling band" collar (plain or lace), stockings, and either shoes or high boots; a broad-brimmed hat often cocked on one side, sometimes with a feather. Sources: https://fashionhistory.fitnyc.edu/falling-band/ , https://collections.vam.ac.uk/item/O77444/doublet-unknown
- DECISION: face library of 14 expressions (neutral, smile, grin, worried, scared, shout, sad, asleep/closed, surprised, squint, deadpan, proud, cold, laugh). Blink every 0.5-2.3 s for 4 frames.

### 2.2 Named roles
| Role | Count | Look (fixed) | Appears in beats |
|---|---|---|---|
| **The Captain** (historically Söfring Hansson; never named) | 1 | Near-black doublet #1f2233, knee breeches, white falling collar, tall black boots, broad black hat cocked left with ONE white feather. Face: proud (quay), scared (gusts), dripping and deadpan (inquest: hair flat, water drops falling from hat brim and coat hem, a puddle at his boots). | 2, 4, 5, 6, 9 |
| **The Admiral** (historically Klas Fleming; never named) | 1 | Same cut as the captain but wine-red doublet #5a2a2a, red sash #7a1f1f across the chest, grey beard, broad hat with TWO feathers (one white, one blue). Face: worried. Stands with a raised flat hand (palm out) in the test beat; stands outside a closed door, arms folded, in the inquest beat. | 3, 9 |
| **The King** (Gustav II Adolf; never named, never close) | 1 | Only ever a far, small card with his back to camera: gold-trimmed doublet #d9a93a on #1f2233, broad hat, standing on a hill with a tent behind him. FACT: he was "not at home" and no one dared tell him (museum, Fact and fiction). DECISION: we show him far away on a hill with his back turned; nothing says where. | 3 (one shot) |
| **Thirty test sailors** | exactly 30 | Sailor set below, in a 5 x 6 block; the SAME 30 every pass (keep hat colours identical between runs). Six distinct hats: knitted cap grey, knitted cap red, bare head brown hair, bare head black hair, flat felt cap, straw hat. | 3 |
| **Sailors aboard** | 40 visible on deck and in the rigging (the real total aboard was about 150; FACT, museum audio guide 3, with wives and children among them) | Sailor set. | 2, 4, 5, 6 |
| **Wives and children** | 6 women, 5 children | Women: ankle-length wool skirt (#5a2a2a wine, #3f5a3a green or #4a5a7a blue-grey), laced bodice, white linen coif covering the hair, white apron. Children: a smaller sailor jacket, bare feet, one child on a father's shoulders. FACT (museum, The disaster): crew were allowed to bring their families because it was the maiden voyage. | 2, 6 |
| **Quay crowd** | 80 cards on the quay, 20 more in small rowing boats | Burgher set: men in black or wine doublets with white collars and tall hats; women as above but with dark shawls; a few sailors; two dogs (DECISION). Arms up and cheering in the hook; silent, hands over mouths, in the mystery beat. | 1, 2, 5, 7 |
| **Council members** | 6, seated | Black robes #2c2c34, white collars, black skullcaps, grey beards; one quill in hand, no paper visible with writing on it (blank sheets only). | 9 |
| **Two builders** | 2 | Brown work doublets #6b4a2a, leather aprons, no hats, pointing at a rolled drawing that bears only a red wax seal (no lines or letters on it). FACT (museum, The inquest): the builders said the ship was built to the dimensions the king had approved. | 9 |
| **Guards** | 2 | Grey breastplate over a buff coat #c9b07a, morion-style helmet, halberd. | 9 |
| **1961 crowd** | 60 cards | Overcoats #3b3b3b/#5a4a3a, flat caps, headscarves, two children; ONE old-fashioned TV camera on a tripod with a man behind it (FACT: Sweden's first live TV broadcast to Europe, museum audio guide 10). | 10 |
| **Museum visitors** | 25 in a queue | Modern cards: jeans, jackets, one backpack, one child; each holds a small blank ticket card. | 10 |
| **Rowing-boat man** (the explanation insert) | 1 | A plain sailor card, no hat, in a small rowing boat alone. | 8 |

### 2.3 Sailor set (used for every sailor card)
Jacket to the hip in undyed #d7cdb8, grey-brown #6f6354 or blue-grey #4a5a7a wool; short trousers to just below the knee with a 2 cm strip of madder red #9c2f2a or yellow #e3c76b down each outside seam (FACT above); bare feet or low leather shoes; hats from the six-hat list. No stripes on the jacket, no neckerchief, no earrings, no tattoos.

---

## 3. The ship: the Vasa

### 3.1 Dimensions and structure (FACT unless marked)
| Item | Value | Source |
|---|---|---|
| Sparred length (bowsprit tip to stern) | 69 m | Vasa Museum timeline; Wikipedia infobox |
| Hull length between perpendiculars | 47.5 m | Wikipedia infobox |
| Beam | 11.7 m | Wikipedia infobox |
| Height keel to mainmast truck | 52.5 m (museum: "more than 50 m") | Wikipedia infobox; museum timeline |
| Draught | 4.8 m | Wikipedia infobox |
| Displacement | about 1,200 tonnes | museum timeline; museum FAQ |
| Masts | three (fore, main, mizzen) plus a bowsprit carrying a small sprit-topmast with a flagstaff | Wikipedia (summary section) |
| Sails | ten; 1,275 m² of canvas; FOUR were set on 10 August 1628 | museum, The disaster; Wikipedia infobox |
| Which four sails | DECISION: fore course (the big square sail on the foremast), fore topsail, main topsail, and the lateen mizzen. The main course stays furled. | ours |
| Guns | 64 bronze cannons, mostly 24-pounders, on two gun decks | museum timeline; WGBH |
| Gunports | upper gun deck 24, lower gun deck 28, aftercastle 2; square; lids hinged at the top | Digitalt Museum (Vasa Museum collection record for the lion masks) |
| Gunport lids | red, each with a carved lion mask in natural colours (brown-gold mane, white teeth) | Digitalt Museum; museum "Art" page |
| Hull colour | tarred, red-brown black #3a2418 | museum, Art |
| Upper works | bulwarks, transom, quarter galleries and beakhead sides bright red #a3251b; railings and mouldings pale yellow #e3c76b | museum, Art |
| Figurehead | a lion about 3 m long, gilded, leaping forward, holding the crowned Vasa shield (a gold sheaf on blue) between its forepaws | museum, Art |
| Beakhead | twenty sculptures of Roman emperors in total along both sides of the beakhead | museum, Art |
| Stern (transom), top to bottom | a large arched crest: a boy flanked by two griffins holding a crown over his head; the Swedish national coat of arms supported by two large lions; between the big windows the royal arms with two cherubs holding olive branches, fruit festoons around them; figures of Gustav Adolf as a youth with arms spread, Gideon, David and two of Hercules | museum, audio guide 15 and Art |
| Sculptures | over 700 painted carvings and decorations in white, green, red, brown, violet and blue, with gold leaf on hair, costumes, weapons, the royal arms and the lion | museum, Art and audio guide 7 |
| Ballast | 120 tonnes of stone, in the hold | museum FAQ |
| Flags | FACT: the sources do not record which flags the Vasa flew. DECISION: one flag at each masthead and one on the sprit-topmast flagstaff: blue #2e4f8f with a yellow #e3c76b cross, two-pointed tail (early Swedish flags were two-pointed; the three-tailed naval ensign was only regulated in 1663, after 1628). Long narrow blue-and-yellow streamers from the main and fore tops. No lions, no crowns, no red on the flags. | Wikipedia, Flag of Sweden |

### 3.2 How to build it from the downloaded models
Base: Poly Haven `dutch_ship_large_01` (CC0, a 17th-century Dutch-style ship; the Vasa was built by a Dutch master, Henrik Hybertsson). Changes the generator or the modeller must make:
1. Two full rows of gunports (28 lower, 24 upper) with red lids and lion masks. The base model has fewer; add them.
2. Paint the upper works #a3251b and the mouldings #e3c76b; keep the lower hull tarred #3a2418.
3. Replace the figurehead with the gilded lion holding the shield.
4. Build the tall stern: four storeys of carvings per the table above, in the listed colours, gilding catching the sun.
5. Three masts plus bowsprit; square sails on fore and main, a lateen (triangular) sail on the mizzen; the four set sails listed above.
6. Cannons: Poly Haven `cannon_01` or Kenney `cannon.glb`, recoloured bronze #8c6a1e with a green-gold sheen, muzzles poking out of every open port.
7. Scale: 69 m overall. A sailor card is 1.67 m (FACT: average Vasa crew height, Wikipedia summary), so the hull side is about 7 sailor-heights high at the stern.

### 3.3 Ship state per beat (the continuity table)
| Beat | State | Heel | Sails | Gunports | Flags | Water line |
|---|---|---|---|---|---|---|
| 1 Hook | under way, already heeling, 1,300 m from the quay | 25° to port (left side down when seen from behind) | four set, full of wind | all open, lower-left row touching the water | flying | at the lower lid sills |
| 2 Setting | moored at the palace quay, bow pointing out | 0° | all ten furled | all CLOSED (red lids down, lion masks showing) | flying, limp | normal |
| 3 Test (weeks earlier) | moored, bare of flags | rolls 5° / 10° / 15° with each run | all furled | closed | none | the lower lids dip to within 0.5 m of the water on the third run |
| 4 Sail / salute | leaving the quay | 0° | four set, slack (little wind: FACT) | ALL open, lids up, muzzles out; one bow gun firing a white puff | flying | normal |
| 5 Gusts and sinking | 1,300 m out, off the Södermalm bluffs | 10° (gust one, recovers to 0°), then 30° (gust two, lower ports under), then rolling past 45° as the hull fills, then settling upright on the bottom | four set; on the second gust the sheets are being let go (sails flapping) | open; water sheeting in through the lower-left row | flying until the last moment | from normal to the lower ports to the deck edge |
| 6 Luckily / Unluckily | sunk; only the masts and their flags above the surface | upright, 32 m down (FACT) | topsails above water, flapping | — | wet, still on the mastheads | the surface cuts the masts just above the fighting tops |
| 7 Mystery | same as 6, golden light, no people in the water any more | — | — | — | — | — |
| 8 Explanation | (a) the rowing boat; (b) a cross-section of the Vasa drawn as a clean cut: two decks of cannons, the masts and stern carvings above the waterline, a small pile of grey stones in the hold below; a dotted ghost pile twice the size beside it that does not fit | the cut ship tilts 15° when the "weight up high" line lands | furled | — | — | a bold horizontal waterline across the cut |
| 9 Inquest | not shown | — | — | — | — | — |
| 10 Mud, lift, museum | (a) on the seabed in mud for 333 years: hull whole, masts gone, dark; (b) 24 April 1961, rising between two pontoons, black wet timber, water pouring off; (c) in the museum with reconstructed masts (FACT: masts and rigging are reconstructions; the hull is about 98 % original) | upright | none; museum: bare poles, no sails | lids on, closed | none (1961); museum: none | — |

---

## 4. Environments

### 4.1 Stockholm harbour, Sunday 10 August 1628, 4-5 pm (beats 1-7)
FACTS (museum, The disaster; Timeline): Vasa cast off from the palace quay between four and five in the afternoon; the wind was from the south, so she was warped along the waterfront; there was little wind under the bluffs of Södermalm; she passed the gap at Tegelviken, was hit by the gusts, and sank 1,300 m out, still in sight of the shipyard, in 32 m of water, about 120 m from the shore of Beckholmen.

| Element | Definition |
|---|---|
| Time, weather | Late afternoon in August, clear sky with a few flat cumulus, sun in the south-west at about 35° elevation (use the **day** preset for beats 1-4, **golden** for 5-7). Light wind from the south: flags lift lazily; the water has small ripples, no whitecaps. Temperature reads warm: sleeves rolled, no coats on the crowd. |
| Water | Brackish Baltic, grey-green (#4f7f8a), opaque, dark in the ship's shadow; sun sparkle only along the sun line. No surf, no foam except at the hull's bow wave and where water pours into the ports. |
| The palace quay | A long stone quay (#8d867a) with iron mooring rings and wooden bollards, timber fenders, stone steps down to the water. Behind it rises the castle Tre Kronor. FACT (Wikipedia, Tre Kronor): a Renaissance palace built around a high central keep whose spire carried three gilded crowns. DECISION (its exact 1628 colours are not in our sources): warm grey-ochre plastered walls #c9a97a, red tile roofs #7a3b2e, the keep in darker stone #6e6a63 with a slate-grey spire and three gold crowns on top. |
| The town | Three-to-four-storey gabled houses in ochre, cream and terracotta with red tile roofs and timber details, church spires in copper-green, jetties and small sheds along the water. Built from Kenney Fantasy Town Kit pieces, recoloured to the palette; no fantasy signs, no mushrooms, no fairy details. |
| Södermalm bluffs | Steep dark rock cliffs (#4a4f57) with pines on top, on the south side of the channel, 30-40 m high; the ship passes under them. |
| Beckholmen | A low rocky island with pines, 120 m from where the ship sinks. |
| The shipyard | On the far shore: a slipway, a half-built hull in frames, piles of timber, a crane of poles. Visible behind the sinking ship. |
| Small craft | 20 rowing boats (Kenney `boat-row-small.glb`) with spectators around the ship; they row to the wreck in beat 6. |
| Props on the quay | barrels, crates, coils of rope, a ladder, a wooden crane, a brazier (unlit), gulls. |
| Sound-only (not drawn) | church bell, gulls, the cannon boom. |

### 4.2 The test, "weeks earlier" (beat 3)
Same quay, cooler flatter light (day preset, thin high cloud), no crowd, no flags on the ship. The 30 sailors run across the upper deck between the bulwarks; the admiral stands on the quay below the stern with a raised hand; the captain beside him. Insert: the king far away on a green hill with a tent, back turned.

### 4.3 The rowing-boat insert (beat 8a)
A plain small rowing boat on flat water, no shore, neutral grey-blue sky (night-blue preset but lit), one sailor card: sits (boat level), stands (boat tips 25° and he windmills his arms), splash. Nothing else in frame.

### 4.4 The cross-section (beat 8b)
A clean diagram look inside the night-blue preset: the Vasa cut lengthwise like a doll's house, drawn with the same ink as the world. Above the waterline: two rows of cannons (as simple bronze cylinders), the masts, the tall painted stern. Below: a shallow hold with a small heap of grey stones (#8d867a). Beside the heap, a dotted outline of a heap twice as big that would not fit in the hold. A bold waterline across the whole cut. Tilt the whole cut 15° on the "weight up high" line.

### 4.5 The inquest hall, Tre Kronor, September 1628 (beat 9)
FACT (museum, The inquest): the captain was imprisoned and questioned "before his clothes were even dry"; the inquest sat from 5 September 1628 at the Tre Kronor palace; nobody was punished; everyone questioned was later promoted. DECISION interior: a long stone-walled hall (#8d867a walls, #5a4a3a timber ceiling beams), small leaded windows high up, a long oak table (Poly Haven `WoodenTable_01` scaled up) with six chairs (`WoodenChair_01`) for the council, brass candleholders (`brass_candleholders`) lit, a bare floor of wide boards. The captain stands at the near end, dripping, between the two guards. The two builders stand to one side with the sealed roll. Through an open door at the back: the admiral outside in the corridor, untouched, arms folded. Promotion gag: the same row of questioned men, each hat now one size taller.

### 4.6 The seabed, 333 years (beat 10a)
Night-blue preset, almost black. The hull sits upright in dark green-black mud (#1f2a24), silt to the lower gunports, masts gone, stern carvings dim under a film of silt. The only movement: seasons seen from below as ice forming and melting on the surface far above, and slow silt drifting. No fish, no plants, no divers.

### 4.7 The lift, Monday 24 April 1961, 09:03 (beat 10b)
FACTS (museum, The salvage; audio guide 10): the ship was found in 1956 by Anders Franzén; navy divers dug six tunnels under the hull and ran steel cables to two lifting pontoons named Oden and Frigg; after 18 lifts in stages the ship broke the surface at 09:03 on 24 April 1961 in Kastellholmsviken, in front of thousands on the shore, on Sweden's first live TV broadcast to Europe. DECISION look: grey morning preset, flat light, chilly (breath visible on the crowd), small waves. Two long flat steel pontoons (#6e6a63 with rust streaks) either side of the wreck, each with a row of winches and a small deckhouse; eight steel cables taut between them, running down into the water; the black, slimy hull rising between them with water pouring off the timbers; one small tug nearby. The crowd of 60 along a stone shore and on a bridge, one TV camera on a tripod. No modern cranes with hydraulics; 1961 winches only.

### 4.8 The museum, today (beat 10c)
FACT (Wikipedia, Vasa Museum; Chalmers architecture notes): opened 1990; a big copper roof with stylised masts on top that show the ship's real rigged height; the south façade is wood painted traditional Falu red with copper details; the interior is dim and kept humid. DECISION framing: exterior establishing shot from across the water (verdigris copper roof #4d7a66, three stylised masts, red wooden wall), then interior: the dark hull under warm spotlights, reconstructed bare masts rising into the dark, a queue of 25 visitor cards with blank ticket cards winding along a railing. End on a slow push into the gilded lion.

---

## 5. Props (every object that can appear)
| Prop | Spec | Model |
|---|---|---|
| Cannon | bronze 24-pounder on a four-wheeled oak carriage, barrel 3 m, bronze #8c6a1e with green sheen | Poly Haven `cannon_01` (recolour), Kenney `cannon.glb` for distant rows |
| Cannonballs | stacked pyramids of black iron balls on deck | Kenney `cannon-ball.glb` |
| Gunport lid | square, 0.8 m, red #a3251b, carved lion mask, hinged at the top, held open by a rope | none; build from the spec |
| Rowing boat | 4-5 m clinker boat, two oars, grey-brown wood | Kenney `boat-row-small.glb` / `boat-row-large.glb`; Poly Haven `ship_pinnace` for the larger harbour boat |
| Barrels | oak, iron hoops | Poly Haven `wooden_barrels_01`, Kenney `barrel.glb` |
| Crates and chests | plain oak | Poly Haven `wooden_crate_01`, `treasure_chest` (no gold inside) |
| Buckets, ladders | oak and rope | Poly Haven `wooden_bucket_01`, `wooden_ladder`; Kenney pirate kit |
| Ballast stones | rounded grey granite, head-sized, in a heap | Poly Haven `stone_01`, `rock_moss_set_01` (remove moss), `coast_rocks_01` |
| Quay and jetties | timber pier sections, stone edge | Poly Haven `modular_wooden_pier`; Kenney `structure-platform-dock*.glb` |
| Flags and pennants | blue with yellow cross; streamers | Kenney `flag*.glb` / castle-kit `flag-banner-long.glb`, recoloured |
| Castle towers | square keep with spire | Kenney castle-kit `tower-square-*` stacked, recoloured; crowns added |
| Town houses | gabled, ochre/cream/terracotta | Kenney fantasy-town-kit walls, roofs, chimneys |
| Trees | pines on the bluffs and Beckholmen, a few oaks in town | Kenney nature-kit `tree_cone`, `tree_oak` etc. (recolour the teal defaults to #3f7a3a) |
| Lantern | iron and horn, unlit | Poly Haven `wooden_lantern_01` |
| Inquest furniture | long oak table, six chairs, brass candleholders, quill, blank sheets, a rolled drawing with a red wax seal | Poly Haven `WoodenTable_01`, `WoodenChair_01`, `wooden_stool_01`, `brass_candleholders` |
| 1961 pontoons, cables, winches, tug, TV camera | see 4.7 | none; build from the spec (the Kenney `boat-tug-a.glb` is a modern cartoon tug and may stand in for the tug) |
| Museum building | copper roof, stylised masts, Falu-red wall | none; build from 4.8 |
| Museum tickets | small blank cream cards | none; trivial |

No prop ever carries text.

---

## 6. Per-beat frame briefs (what the generator draws for each line of the script)
Camera notes: cuts on big jumps, otherwise slow glides; every held frame creeps in a little; rolls of 4-5° on the water-level shots; a flip-shake on impacts. Lens blur (depth of field) only where marked DOF.

| # | Script line | Preset | Camera | What is in frame | Ship state (see 3.3) | Mood |
|---|---|---|---|---|---|---|
| 1 | "In 1628, the most powerful warship in the Baltic sailed less than a mile… and sank in front of the crowd that came to cheer it." | day | aerial from behind the quay, looking out over the harbour, slow push; sharp | the Vasa a few lengths out, already heeling; the quay crowd (80) with arms up mid-cheer; castle on the left, bluffs on the right; white flash after "cheer it" | 1 | calm confidence, a dare |
| 2 | "Sunday afternoon in Stockholm. The king's new warship, the Vasa, is about to leave, and the sailors have their wives and children on board for the ride." | day | glide along the hull from bow to stern at deck height, then a medium shot with DOF on a family at the gangplank | the lion figurehead, the two rows of closed red lids with lion masks, the painted stern catching the sun; the quay crowd; a sailor with a child on his shoulders and a woman in a coif beside him walking up the gangplank | 2 | pride, warmth |
| 3 | "Weeks earlier, thirty sailors had run across the deck as a test — and nearly tipped it over at the dock. [quietly] Nobody told the king." | day (thin cloud) | low on the deck, rolling with the hull; a flip-shake on "tipped"; then a hard cut to a wide of the far hill | the 5 x 6 block of 30 sailors running port, deck tilts 5°; back, 10°; third run 15°, the lower lids nearly in the water; the admiral on the quay with a raised hand, the captain beside him; cut: the king far off on a hill, back turned, tent behind | 3 | unease, a secret |
| 4 | "They sailed anyway. And to fire a salute, they opened every cannon door — right down near the water." | day | glide along the ship's side at water level, roll 4°; DOF off | the red lids flipping up one after another, bronze muzzles sliding out; the lower row only a metre above the water; four sails dropping; one bow gun fires a white puff | 4 | showing off, dread underneath |
| 5 | "A small gust leans the ship over… and it comes back. Then a bigger gust. The open cannon doors dip under, water pours in — and the whole ship goes down, still in sight of the crowd." | day turning golden | water-level close-up for gust one (roll 4°); wide from the bluffs for gust two; flip-shake on "under"; slow sink | flags and sails fill; hull heels 10°, creeps back; heels 30°, the lower-left row of ports dips under, water sheets in; the hull rolls past 45° and settles; the masts stay up like three poles; the shipyard and the crowd on the far shore | 5 | dread, shock, stillness |
| 6 | "Luckily, the shore was close, and most of the hundred and fifty people on board swam or were pulled out. [sighs] Unluckily… thirty of them were still inside." | golden | water-level medium shot, DOF on the nearest swimmer; hard cut to a dark cutaway | sailor and family cards bobbing, clinging to the masts, swimming toward Beckholmen 120 m away, rowing boats pulling people in; cut: a dim cross-section of the hull on the bottom with a few lantern-lit cards inside, still | 6 | relief, then sorrow |
| 7 | "[curious] So how does a brand new warship tip over in a breeze?" | golden | wide from the quay, push in 0.6 %/frame on "breeze?" | the empty harbour, three mast tips and wet flags above the water, the quay crowd silent with hands over mouths | 7 | curiosity |
| 8 | "Well — stand up in a rowing boat and it tips, because the weight is up high. Same here. Cannons and statues up top, 'half' the stone it needed below." | night-blue (lit) | insert: side view of the rowing boat; then the cross-section, dolly down from the stern carvings to the stone heap | (a) the rowing-boat man sits, stands, tips, splash; (b) the cut ship: cannons and painted statues above the line, the small stone heap and the dotted bigger heap below; the cut tilts 15° on "up high" | 8 | the friendly teacher, the "oh" |
| 9 | "The captain was arrested before his clothes were dry. [deadpan] Nobody was punished. And everyone they questioned… got promoted." | lamp | medium shot, DOF on the captain's face; hard cut for the promotion gag | the dripping captain between two guards; the council of six at the long table with candles; the builders with the sealed roll; the admiral outside the open door; cut: the same row of men, each hat one size taller | — | dry irony |
| 10 | "[warmly] Three hundred and thirty-three years later they lifted it out of the mud. Today, a million people a year pay to see a warship that sailed less than a mile." | night-blue → grey morning → museum lamp | wide creep on the seabed; wide on the lift; museum exterior across the water; interior dolly up the hull to the lion; end on "mile" | (a) the hull in dark mud, ice forming and melting on the surface far above; (b) the two pontoons, the cables, the black hull breaking the surface, water pouring off, the 1961 crowd and the TV camera; (c) the copper roof with stylised masts across the water; (d) the ship under spotlights, the queue of 25 visitors with blank tickets, the gilded lion filling the frame | 10 | wonder, a smile |

---

## 7. Continuity checklist (check every frame against this)
- 30 sailors in the test, 3 runs, the same hats each run.
- 2 gusts, in that order: small (recovers), big (ports under).
- 4 sails set from beat 4 on; 10 furled sails in beat 2.
- The lower gunport row is OPEN in beats 4-5 and CLOSED in beats 2-3.
- The ship heels to PORT (its left side) in every heeling frame.
- Flags: blue with a yellow cross, two-pointed, on every masthead in beats 1, 2, 4, 5, 6, 7; none in beats 3, 10.
- The captain's one white feather; the admiral's two feathers and red sash; the king only ever far and from behind.
- No crowd in beat 3; the same crowd positions in beats 1, 2, 5 and 7 (they do not move between the sailing and the mystery beat).
- Water is grey-green by day and peach-gold in golden light; never blue-tropical.
- Nothing modern before beat 10b; nothing from 1628 after beat 10b except the ship itself.
- No text anywhere, ever.

## 8. Sources used for the facts above
- Vasa Museum: The disaster https://www.vasamuseet.se/en/vasa-history/disaster ; Art https://www.vasamuseet.se/en/vasa-history/art ; The inquest https://www.vasamuseet.se/en/vasa-history/inquest ; The salvage https://www.vasamuseet.se/en/vasa-history/salvage ; Timeline https://www.vasamuseet.se/en/vasa-history/timeline ; Life on board https://www.vasamuseet.se/en/vasa-history/life-on-board ; Fact and fiction https://www.vasamuseet.se/en/visit/kids--families/fact-and-fiction/ ; FAQ ballast https://faq.vasamuseet.se/category/45/article/1281?lang=en ; audio guides 3, 7, 8, 10, 15 (https://www.vasamuseet.se/besok/audioguide/audioguide-english/textversion/...).
- Digitalt Museum, Vasa Museum collection record for the gunport lion masks https://digitaltmuseum.org/011024601786
- Wikipedia: Vasa (ship) infobox https://en.wikipedia.org/wiki/Vasa_(ship) ; Tre Kronor (castle) https://en.wikipedia.org/wiki/Tre_Kronor_(castle) ; Flag of Sweden https://en.wikipedia.org/wiki/Flag_of_Sweden ; Vasa Museum https://en.wikipedia.org/wiki/Vasa_Museum
- WGBH/PRI on Fred Hocker's measurements https://www.wgbh.org/news/2016-10-11/new-clues-emerge-in-centuries-old-swedish-shipwreck
- 1620s dress: FIT Fashion History Timeline (falling band) https://fashionhistory.fitnyc.edu/falling-band/ ; V&A doublet record https://collections.vam.ac.uk/item/O77444/doublet-unknown

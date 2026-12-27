# What the tester found on the painted page

Open faults, worst first; the day is 20261223 unless said. Pictures are in [`findings/`](findings/). Every command begins with `node tools/strata-lab/painted/tester/run.mjs` ([how](tester/README.md)); add `--pack=JOB.txt` for the render desk.

## Open

### Who comes too near the camera, and how the camera moves: b426cb2 to 87f3559, six days (2026-12-27, afternoon and evening)
`mingle.js` tells now who comes nearer than 1.5 m to the camera, how it swings, whether it goes into land, a tree or a house, and how high it stands over the way; `kick.js` looks at its height step by step. Mostly 6x (45 to 50 s after a jump: passers-by meet us some 26 s on), caravans at 1x. The oldest first, since each commit mended one thing and two of them spoiled another.

| commit | wrong there |
| --- | --- |
| b426cb2 | an oryx on the run through the red one, 29 Dec 5.158 km (gone in 2121c58); the camera through three passers-by, 31 Dec 25.19 km (0.00 m), near two at 30 Dec 0.61 km (0.66 m) and 31 Dec 9.80 km (1.22 m); a caravan's leader 1.34 m, 31 Dec 7.65 km ([picture](findings/caravan-leader-close-to-the-camera-7.65km-6x-20261231-b426cb2.jpg)) |
| d16024b | a passer-by 0.76 m, 27 Dec 15.593 km (1.92 m before); an elephant over a third of the picture, 31 Dec 34.78 km ([picture](findings/elephant-over-the-picture-34.78km-6x-20261231-d16024b.jpg)); an ibex 1.29 m, 27 Dec 14.22 km |
| 2121c58 | the camera through three passers-by on a dike, 29 Dec 15.757 km, 0.22 m each (1.72 m before) ([picture](findings/through-three-passers-by-on-the-dike-15.757km-6x-20261229-2121c58.jpg)); three at 1.31 to 1.47 m, 1 Jan 34.36 km; a camel 2.05 m, over a third of the picture, 31 Dec 12.77 km ([picture](findings/camel-over-the-picture-12.77km-6x-20261231-2121c58.jpg)) |

- **The camera's height jumped in one step** (old; the same on b426cb2 at the places run there): 1.14 m at 30 Dec 11.0389 km, coming off a hanging bridge ([one frame and the next](findings/camera-jumps-up-off-the-bridge-11.04km-6x-20261230-2121c58.jpg)); by number only 0.19 m at 27 Dec 10.871 km, 0.08 m at 29 Dec 5.177 km, 0.07 m at 3.589 km, 0.05 m at 1 Jan 24.677 km and 30 Dec 33.301 km. Cause at the first, measured: the floor of 1.9 m over the land under the camera.
- **Sideways** at most 10 m/s2 but for 20 at 28 Dec 25.27 and 43.15 km (not looked at); into land, trees or houses nowhere, by reckoning.
- **Once only, not understood:** 31 Dec 42.5 km on the laptop, the three were not there for the first 51 steps after the jump; five tries in software did not show it. On 87f3559 the same at 29 Dec 31.72 km, 2 of 5 visits (`gone.js`): after the jump they stand 0.7 m before the camera, and `Apart` (looks.ts) takes them away for 1.7 s and puts them down 16 m ahead. They were outside the picture then (five frames looked at).
- **87f3559, the last of the evening, 107 stretches of 33 s at 6x, most at places not tried before:** nobody nearer than 1.55 m to the camera (1 Jan 34.36 km), on the dike 1.57 m; nobody through anybody; into no land, tree or house. The height at six old places: at most 0.044 m in a step (30 Dec 11.03 km: 0.016 m, was 1.14 m). 64 pictures looked at (29 Dec: caves, giant forest, terraces, sea cliffs; 31 Dec: canyon ledge, hamlet, forest, dunes): the camera climbs nowhere it should not.
- **Still so on 87f3559:** a camel passes at 2.05 m, 31 Dec 12.77 km, as in the picture above.
- **776e841, the camera no longer falls where the floor under it ends** (software): the greatest change of its step at the lead's two places, 30 Dec 11.683 km 0.042 m and 11.815 km 0.066 m; at the seven old places as on 87f3559, at most 0.044 m. The frames before and after at the five places of 30 December looked at: no jump to be seen. Passers-by at 6x, three stretches each on 27 and 29 December: nobody nearer than 1.57 m.
- **By the way, 30 Dec 25.72 km, in the glowing caves by the way out:** large flat wedges with straight edges on both walls ([picture](findings/cave-walls-with-straight-edges-25.72km-6x-20261230-776e841.jpg)). Seen once; not known whether it is new.
- **Not looked at on 87f3559:** 1x but for the dike, so waiting caravans and dog teams there (at 1x on 2121c58 they were well); 30x; a tunnel; phone.

### The mended meetings and bridges, looked at by somebody who did not build them: ab2d76a, six days (2026-12-27, afternoon)
On the owner's laptop with `mingle.js` (places not tried before, but for one), 27, 28, 29, 31 December and 1 January, 22 to 28 stretches each at 1x (60 s), 6x (20 to 25 s) and come to at 30x then slowed (15 s); 30 December too, 19 stretches, nothing wrong.

1. **The camera goes through the waiting caravan's leader:** 31 Dec 8.908 km, 1x, 0.32 m from the camera, the head fills the picture and is seen from inside ([picture](findings/camera-through-the-caravan-leader-8.91km-1x-20261231-ab2d76a.jpg)). Where they stop is on our own line.
2. **The yellow one brushes such a leader:** 29 Dec 5.135 km, 6x, 0.54 m middle to middle, 0.1 s ([picture](findings/caravan-leader-too-near-the-way-5.14km-6x-20261229-ab2d76a.jpg)).
- **Weak, by number only:** a villager there at once, in the direction of view, just after a jump: 31 Dec 20.651 km (21 m off; not on a second visit), 28 Dec 34.651 km (28 m).
- **A caravan stands before the way** until we are past: 8 s at 6x, 24 to 76 s at 1x. In line, and goes on afterwards; looks natural in the pictures.
- **Bridges, `planks.js`, all six days:** 62 small ones, none with the way beside it.
- **Otherwise on these six days:** nobody nearer than 1.1 m to the three, nobody jumps or goes at once.
- **A dog team waits too:** 30 Dec 39.72 km, 1x, 34 s, 8 m from the camera, then goes on.
- **Not seen:** running herds sought out; how near anybody comes to the camera, but at 31 Dec 8.8 km and on 30 December; legs, necks and tails (only middles are measured).

### Every country at 1x, 6x and 30x: c428967c, 27, 28, 29 and 31 December, and three countries of 1 January (2026-12-27)
The page walking by itself, everything on, on the owner's laptop at 2258x1153, `further=2.4`; numbers marked (arithmetic) or (software) come from here. Worst first. The torn mountains, the short days and the travellers on the road's bridges are known and left out.

1. **The three walk beside a bridge, over the water.** 31 Dec 35.77 to 35.83 km, jungle towers: the way runs up to 2.7 m from the bridge's middle for 27 of its 36 m; at 1x and 6x they walk 2.2 to 2.5 m beside it, the blue one in the air over the water ([picture](findings/off-the-bridge-over-the-water-35.77km-6x-20261231.jpg), 6x). Smaller, by `planks.js` only, not seen: 31 Dec 36.34 km (1.0 m, 4 m long), 27 Dec 26.44 km (1.2 m, 9 m long). The other 25 small bridges of the four days carry the way. Cause, read in the code: `works.ts` lays the bridge straight from bank to bank, the way bends.
2. **Animals walk through the three, and the three through animals, at every pace.** Seen at 6x: a horse through red and blue, 31 Dec 5.64 km ([picture](findings/walking-through-horses-5.64km-6x-20261231.jpg)); a deer inside the red one, 31 Dec 19.01 km, and a giraffe over the yellow one, 16.16 km ([picture](findings/deer-inside-the-red-one-19.01km-6x-20261231.jpg)); a caravan through all three, 29 Dec 4.80 km ([picture](findings/strangers-and-caravan-inside-the-three-4.80km-6x-23.91km-1x-20261229.jpg)). By `meets.js` (software) after ordinary jumps, middles nearer than 0.6 m: at 1x 28 Dec 33.40 km (0.33 m), 29 Dec 7.26 km (0.25 m), 31 Dec 5.66 km (0.18 m), 19.01 km (0.23 m, 0.9 s), 30.34 km (0.33 m); at 6x 28 Dec 33.40, 29 Dec 7.32, 31 Dec 5.70 km. That is 8 of 23 stretches; the caravan did not come there.
3. **The red one's cloak stands straight up, higher than the head, after a jump to 2.87 km, 28 Dec, 1x:** from 1.2 s on for half a second, up to 0.9 m over the collar. Seen on the laptop ([picture](findings/cloak-standing-up-2.87km-1x-20261228.jpg)); again in software every time, 4 of 4 (`cloaks.js`). Not after jumps to 2.88 or 2.89 km, not when walked up to, not at 28 other places, 16 of them at bridges. A small bridge stands at 2.89 km; whether it is the cause is not known. At 6x once a tenth of a second, 0.3 m, blue, 25.24 km.
4. **Strangers stand inside the three after a jump made at 30x and then slowed to 1x:** 28 Dec 24.90 and 36.48 km ([picture](findings/strangers-inside-the-three-24.90km-36.48km-1x-20261228.jpg)), 29 Dec 16.21 and 20.35 km ([picture](findings/strangers-inside-the-three-16.21km-20.35km-1x-20261229.jpg)), 23.91 km. After ordinary jumps at 1x to four of these (24.89, 36.48, 16.21, 23.91 km) nobody came nearer than 2.6 m in 40 s (software).
5. **The ice's edge is saw-toothed:** 27 Dec 1.39 km, 30x ([picture](findings/ice-saw-toothed-1.39km-30x-20261227.jpg)).
6. **The water ends in a line as if ruled:** mirror flats, 31 Dec 12.05 km from 45 m and 12.15 km from the ground ([picture](findings/ruler-straight-shore-12.05km-12.15km-20261231.jpg)); 357 m of it (arithmetic). The ice at 27 Dec 0.82 km likewise, 165 m, less plain.
7. **Green pointed shards up the foot of a jungle tower,** 29 Dec 24.26 km, and **a lake shore with regular white teeth,** 34.60 km from 45 m ([both](findings/green-shards-on-the-tower-24.26km-toothed-shore-34.60km-20261229.jpg)).
8. **Oval smudges in the grass,** 29 Dec 7.40 km, 30x ([picture](findings/oval-smudges-in-the-grass-7.40km-30x-20261229.jpg)).
9. **A dark rod on the canyon wall,** 28 Dec 28.47 to 28.64 km ([picture](findings/rod-on-the-canyon-wall-28.47km-28.64km-20261228.jpg)): what it is, is not known.
10. **Old kinds again:** steep banks smeared, 27 Dec 24.1 and 26.8 km; the camera passes over travellers at 24.11 km.

**Questions, may be meant:** nine or ten grey cones nearly alike in a row over the sea, 1 January 27.90 km ([picture, left; right the travellers of 32.50 km](findings/peaks-alike-27.90km-strangers-32.50km-1x-20270101.jpg)). the river above a fall stands up behind it as a dark sheet to the skyline, 29 Dec 18.29 and 18.69 to 19.04 km ([picture](findings/river-standing-up-behind-the-fall-18.29km-19.04km-20261229.jpg)). People and animals half faded close by, 28 Dec 28.95 and 36.08 km ([picture](findings/faint-bodies-close-by-36.08km-28.95km-20261228.jpg)), animals the same 31 Dec 12.78 km. A crease on the causeway and a pale see-through tent, 29 Dec 20.40 km ([picture](findings/crease-in-the-causeway-and-pale-tent-20.40km-20261229.jpg)). The haze under the storm ends in a level line, 31 Dec 24.70 km ([picture](findings/storm-haze-ends-in-a-line-24.70km-20261231.jpg)). Flat-topped firs and a pyramid of grass, 28 Dec 12.71 and 8.21 km ([picture](findings/flat-topped-fir-12.71km-pyramid-8.21km-20261228.jpg)).

**Looked at:** some 13 places a day walked at the three paces, frames by eye, no pop found; single pictures from the ground and from 45 m; three storms of the 28th, two each of the 29th and 31st. By arithmetic also the 30th: water over its shore, jolts, straight shores. Water 50 m over dry ground beside the canyon (28 Dec 29.06, 31 Dec 3.87 km): by eye nothing wrong there, mist lies in it.
**Not looked at:** the ends of the days, from some 33 km on the 27th by the page's own walk, 40 on the 28th, 38 on the 29th and 39 on the 31st (the days end early or the place was not come to); the ground between the places; a storm on the 27th; long unbroken runs; a pop shorter than the steps between the frames of a sheet; anything on a slow card or phone. The four days lack the Fjord and the Green hills, so six places of 1 January were walked for them and the Sea cliffs (12.1 to 32.5 km), from the ground only: no pop found, travellers stand among the three at 32.50 km (as 4), and the peaks (question below).
**Mine, corrected:** `meets.js` and `cloaks.js` first ran with the page's clock standing still; their first "ok"s were worthless and all were run again.

### The trial day with the seven new countries (be99a591 and 8ee6259, `LANDS=new`, 20261227, 49.6 km; 2026-12-26)
Worst first. Kilometres are the trial day's. Sketch without brushes in the pictures of 8ee6259.

1. **The camera goes through the ruined gate's pillars, 15.052 to 15.062 km, floating islands, from the ground (8ee6259).** At 1x the whole picture is near black for between 1.3 and 4 seconds, at 6x for between 0.3 and 0.8, and at 6x again at a second pillar at 15.062 km. The travellers walk into the same stone (6x). [1x](findings/camera-inside-the-gate-15.05km-1x-8ee6259.jpg), [6x](findings/camera-inside-the-gate-15.05km-6x-8ee6259.jpg), [travellers](findings/travellers-into-the-gate-15.04km-be99a591.jpg). `frames.js`, `leaps.js` (through a wall at 15.055 km).
2. **The travellers are see-through, in the open right in front of us.** For the first two seconds or so after the page opens (seen at 1.0, 1.5, 11.2, 26.6 and 46.9 km; [picture](findings/travellers-fade-in-at-the-opening-be99a591.jpg)); and at 39.65 km, 6x, from 1.8 to 3 seconds after a jump, not the first place opened ([picture](findings/travellers-see-through-39.65km-6x-8ee6259.jpg)): cause not known. At 30x they go the same way by dots (33.9, 38.6 km); whether that is meant is not known here.
3. **The fjord's beach, 23.9 to 24.65 km (20261226: 15.55 to 16.3 km):** the ground is smooth right up to the camera, no grass and hardly a stroke ([picture](findings/sand-smooth-underfoot-24.0km-be99a591.jpg)); and beside the way runs a line as if ruled, where the crisp ground begins ([picture](findings/sand-ruled-line-24.2km-be99a591.jpg)). There and nowhere else among the fjord's places looked at.
4. **Colour smeared into upright streaks on steep banks:** 26.7 km from 45 m up ([picture](findings/bank-smeared-26.7km-be99a591.jpg)), and the terraces' edge at 27.25 km from the ground ([picture](findings/terrace-edge-smeared-27.25km-be99a591.jpg)).
5. **Canyon wall by the hanging bridge, 41.7 km, 45 m up:** its ribs stop at a straight upright line ([picture](findings/canyon-wall-seam-41.7km-be99a591.jpg)).
6. **The peaks from the moor:** on 20261226 so: four nearly alike pyramids in a row (1.5 to 4.0 km, [picture](findings/four-peaks-alike-4km-20261226.jpg)). On the trial day not: two peaks, unlike each other.
- **Mended in 8ee6259:** after any jump the walk crawled at 15% of its pace for good (`pace.js`: 19.95 km at 6x 0.8 m/s, now 5.5; 42.3 km at 1x 0.2, now 1.1).
- **Suspects:** within three seconds of a jump at 6x the travellers are out of the picture (19.95 and 30.5 km; not so when walked up to, 19.955 km). By number only: after a jump horses 117 to 138 m off fade in in full view (41.72, 47.6 km). By number only: water 51 m above dry ground at 43.71 km (x 58002, z 45690).
- **No pops found:** 29 stretches of 3 s on 8ee6259 (1x, 6x, 30x; 1.7 m, 30 m and 45 m up). Of their sheets ten were opened (11.3, 18.0, 19.95, 30.5, 32.5, 33.9, 36.0, 38.6, 39.5 and 39.65 km): leaves drawn coarser, cloaks blown otherwise. The others were read by their numbers only. View turned by 92 degrees at ten places, both ways: at most 0.2% of the picture came later.
- **Not looked at:** a storm as it builds up; rain and snow falling; the page's own loop (`live.mjs`); a slow card; turning while walking; brushes on 8ee6259 except the meadows at the flooded forest's ends.

**The owner, 2026-12-24, on the live page (cb81fc8, their laptop, the world of 20261224): "for maple lake at least the pop in of assets/shadows is much worse now",** and two films: a broad tree shadow that goes within a second (maple lakes, some 10.76 km, 30x, high up, the tree some 340 m off) and a bamboo's shadow that changes its shape (rice terraces, 34.25 to 34.30 km, 6x). Neither was caught here: every look stepped the page with all of it made beforehand, and compared one frame with the next, where the camera's motion drowns such things. Since then there is a general test, [`truth.js`](tester/README.md): each picture held against the same as it ought to be. It found 12 of 12 faults hidden by somebody else ([the trial](tester/trial/README.md)). **It has not yet reproduced either film.** The first was built again on cb81fc8 with the camera the second programmer fitted to its trees, and a floating rock hung where the oval shadow says it was: the shadow stayed, with a rock there from the start and with one coming in over 4 s. **This does not clear the rule that drops the sharp shadow of a built thing further off than 190 m and its size:** my rock was 78 m from the walker at the filmed picture and never more than some 208 m, so that rule never came into play. A rock hung higher and 170 to 230 m off, where the film allows one too, was not tried here. Coming in over 4 s does not explain it as tried.

Each command below that says `truth` needs a real card (`--pack=JOB.txt`, for the desk): what comes late does not come late in software.

### 00. The woods' far shadows wander whenever an animal or a person is in sight (cause found and mended by the second programmer: 4077571)
- **Seen:** the owner, both films. Not found here: every look, everybody's, ran without animals and people.
- **Cause:** `Light.figure()` moved the camera through which the woods' far shadows were still being drawn, piece by piece. Read in the code and agreed with.
- **Second witness, run by the tester 2026-12-24** (`walk.mjs astray` of claude/strata-seamless, "Red maple lakes;Red maple lakes;10.7km;+160", 30x, 30 m up): cb81fc8 32 of 40 looks wrong, up to 219 squares; cb81fc8 with 4077571 alone (0e58076) 1 of 40, 16 squares, one tree's shadow missing for one look.
- **Picture:** `far-shadows-wander-10.6km-cb81fc8.jpg` (left as the page shades the ground, right with all shadows afresh)
- **Found unaided by `truth.js` in cb81fc8** (stretches where animals live, `trial/beasts.json`): mirror flats 25.609 and 25.652 km, 30x, 30 m up: a dark shadow comes on the empty salt within a second, 117 to 137 m off, and nothing stands there that could throw it (21 and 65 cells by 36 and 38). High peaks 5.208 km, 30x, 30 m up: a whole wood 400 to 500 m off loses its shadows on the snow within a second (154 cells by 24; `wood-loses-its-shadows-5.21km-cb81fc8.jpg`). **At the place of the first film** (10.768 km, 30x, 30 m up, its own view): dark blotches come on the golden slope 215 m off within a second, 73 cells by 25 (`film-1-place-blotches-10.768km-cb81fc8.jpg`: above the page before and then, below as it ought to be). **At the place of the second film** (34.307 km, 6x, its own view): the bamboos on the terraces 186 and 228 m off lose their shadows within a second, 16 and 11 cells by 18 and 26, and the truth keeps them (`film-2-place-bamboo-34.307km-cb81fc8.jpg`). Meadow at 12.43 km: the shadow of a whole village, its fence too, lies in the flowers beside it, 126 cells by 44 (`village-shadow-in-the-meadow-12.43km-cb81fc8.jpg`). Red rock towers 17.31 km, 4.6 m up: the shadows of two villages 150 to 164 m off shoot out far too long. Picture: `shadow-of-nothing-25.65km-cb81fc8.jpg` (page before, page then, as it ought to be before, and then). 
- **With 0e58076 (cb81fc8 and the mending alone), the same stretches:** the shadows on the salt, the village shadows and the vanishing ones of the wood give no mark any more; the wood was looked at and keeps its shadows (`wood-keeps-its-shadows-5.20km-0e58076.jpg`). In the 12 stretches both versions finished (26 clear marks before, 15 after), every other clear mark is in both, and none is new. **At both filmed places** the blotches (10.768 km) and the bamboos without shadows (34.307 km) are gone with it too, and so is the village's shadow in the meadow (12.43 km, 8 clear marks before, none after). In the 12 heavy stretches both finished: 63 clear marks before, 40 after; six have no fellow in cb81fc8 by place and second, five of them looked at: the sky (judged only since), the hill that is bare in both, two known ones in the rice, leaves. The giant forest was not finished by either, and the moment the origin moves is not looked at.

### The candidate 73ce74b: the tester's word, 2026-12-24, 16:50 UTC: may be offered; the giant forest seen at 17:12 and clean
- **Heavy set**, 13 of 16 pieces, held against cb81fc8 where both finished (11): 53 clear marks there, 30 here; ten without a fellow by place and second, all looked at (one of them on 0e58076): leaves and reeds drawn coarser. Both filmed places, the meadow and the rice are free of the wandering shadows; the hill at the maple lakes is wooded at once.
- **Show me: Village of stone houses**, five seconds: no mark. cb81fc8 gives none there either, so this does not show that the grass going down round a village is cured: that fault was not brought about here. (A first run showed a big tree half a second late: the test had opened the page at detail 1. Withdrawn before it was reported as a finding.)
- **Carried over** from bfdf071, which differs in near trees' shadows alone: animals and villages, and one crossing of a move of the origin.
- **Random stretches as the page is used** (`gate.mjs`, draw 1224, `fine=1`), the same 13 for both, 52 s: 21.9 clear marks a minute in cb81fc8, 16.2 here; difference -11.5 to 0, 19 times in 20; weighed by size and strength a third. Those looked at here are leaves and stones drawn coarser, not pops. In cb81fc8 one is real: 6.647 km, the view turned after a jump, the belt of wood on the horizon a second late (`horizon-wood-late-6.647km-cb81fc8.jpg`); here it stands from the start. Left out on both: storm sky, mirror flats, rocks hung on purpose. Four heavy stretches ran out of time on both.
- **Tomorrow's world, 20261225**, twenty random stretches, 13 counted (five ran out of time): 5.8 clear marks a minute; the strongest five looked at: trees, bamboos and poppies drawn coarser, nothing that comes or goes.
- **With the air on** (wind, rain, snow, dust, falling leaves, alike in both pictures; `trial/air.json`, twenty stretches of 2.5 s, 18 finished): into the storm and out of it, 24.2 to 30.2 km, snow, the meadows, the evening in the rice, five of the finished at 1x or so: nothing on the ground comes, goes or
  jumps. Marks looked at: maples and bamboos drawn coarser; sparks over the fire land and, from 30 m up, the first moment at 27.7 km were the test's own. Not shown by this: a storm building over minutes (each stretch is 2.5 s), and falling leaves close by, of which few were in the air.
- **The worlds of 20261226, 27 and 28**, twenty random stretches, 15 finished, 13 counted: 4.6 clear marks a minute. Looked at: conifers, bushes and reeds drawn coarser; nothing comes or goes. The only large mark (20261228, 29.859 km, 1778 cells) is the shadow of a rock the test itself had hung there, coming in softly with it.
  The five that ran out of time, and the five of 20261225, drawn again in short pieces (`trial/rest.json`, 19 counted): 63 clear marks a minute, so the low figures above are partly low because dense places had dropped out. Eleven of the strongest looked at: leaves, ferns, needles drawn coarser.
- **Giant forest**, 7.5 km at 30x and 6x, 8.3 km at 30x, `fine=1`: page and truth alike at every moment looked at; the marks of 236 and 251 cells that bfdf071 had are gone (28 left at 8.31 km, cb81fc8 has 30). Of the floor 1.34% changes by more than 16 of 255 within 0.3 s in the page, 1.34% in the truth.
- **Not looked at:** something being built as the origin moves, a real card, the page's own loop and governor, rain, falling leaves, wind, the brushes, other days.

### The frozen candidate bfdf071, so far (2026-12-24, world of 20261224, animals and people on, 960x540, in software)
- **Heavy stretches** (`trial/heavy.json`): both filmed places, meadow 12.43 km, rice 33.409 km: the wandering shadows give no mark. The hill at the maple lakes is wooded (10.70 to 10.79 km), the white hilltop at 34.300 km gives no mark. Marks without a fellow in cb81fc8 looked at but two (10.620 and 12.146 km, 8 and 15 cells): leaves drawn coarser, no new fault.
- **Over a move of the origin** (11.569 km, 30x, the page's own camera): page and truth 1.3 of 255 apart (0.9 to 1.6), nothing large; three strongest marks looked at: leaves. The case of something being built at that moment was not brought about.
- **Found new in it, and taken out:** giant forest 7.512 km, 30x, 30 m up: the pattern of sun and shade on the floor changed within the first second, 236 cells by 20, 48 m off, where cb81fc8 has no mark. Cause: 089fa3d, a near tree's sharp shadow going over into its plainer version's between 40 and 88 m, 1.1 s at 30x. Confirmed by the second programmer's own measure (1.6% of the floor within a third of a second with it, 0.2% without). The candidate is now **73ce74b**: bfdf071 without it, nothing else in the page's code (difference read). What is told above of bfdf071 holds for it but for the shape of near trees' shadows.
- **Animals and villages** (`trial/beasts.json`), 11 stretches finished by both: 25 clear marks in cb81fc8, 18 in bfdf071; without a fellow only five at the edges of one drifting storm cloud (26.6 km; two looked at), where the truth itself drifts.

### 0. A whole wood on the hillside is not there for two seconds after a jump, when one turns the view
- **Seen:** the hill 390 to 620 m off is bare ground; some two seconds after arriving a wood of maples and conifers stands on it. It takes the upper left quarter of the picture's width.
- **Where:** 10.74 to 10.75 km, 50 m up, detail 2.4, cb81fc8, looking north by east (0.6), which is 1.3 away from where the page itself looks on arriving. The test turns there at once; somebody with a mouse sees it when they turn within the first two seconds. Without turning: not seen.
- **How often:** in all three runs that turned the view there after a jump (0.6 and 0.83; 50 and 30 m up). It is there from one picture to the next, within a tenth of a second, 1.8 to 2.3 s after arriving (10.725 km at 30x).
- **Again:** `truth '{"at":10.74,"pace":30,"up":50,"yaw":0.6,"pitch":-0.3,"secs":4,"stand":1,"real":true}' --w=2367 --h=1208`
- **Likely:** land and woods out of view are only sketched for the first picture and made in full behind it (`unseen` in main.ts).
- **Picture:** `wood-comes-late-10.75km-cb81fc8.jpg`

### 0a. Trees, trunks and bushes come in after a jump, in full view
- **Seen:** 10.72 km, 56 m up, standing there just arrived: a tall conifer 146 m off is not there, and half a second later is; a fallen trunk and four bushes 70 to 80 m off come in through a pattern of dots, 1.9 s after arriving.
- **How often:** in both runs made there (cb81fc8), at detail 2.4. Other places not yet counted. Low bushes on a shore 400 m off come in through dots in the same way as one walks (10.736 km).
- **Again:** `truth '{"at":10.72,"pace":30,"up":56,"pitch":-0.4,"secs":6,"stand":2,"real":true}' --w=2367 --h=1208`
- **Likely:** their shapes are made only after the picture is shown.
- **Picture:** `comes-late-after-a-jump-10.72km-cb81fc8.jpg` (page before, page then, as it ought to be before, and then)

- **The dunes are closed (the laptop, 21:28 and 21:38, the page in its own loop, 2258x1064):** two jumps to 22.660 km each on 99517ec and cb81fc8: both trees stand in the first picture shown, every time. What stands below was the test's own (detail 1, not the page's loop).
- **Also, large, seen in the pictures:** sand dunes, 22.660 km, 1.7 m up, detail 1: two big trees some 100 m off stand there at once, 0.3 s after arriving in cb81fc8, 0.8 s in main 8fc189c (`desert-tree-late-22.660km-cb81fc8.jpg`). **Withdrawn:** three late conifers at high peaks 4.683 km. My test opened the page at detail 1 and asked for 2.4 after the jump, so their shapes had never been waited for; opened at 2.4 they are all there from the first picture (cb81fc8, looked at).
- **In doubt for the same reason (found by the speed programmer):** the conifer, trunk and bushes above, and how late the wood of item 0 comes (that it is missing stands: opened and asked at 1.6, the hill at 10.713 km is bare in the page and wooded in the truth): both were seen at detail 2.4 with the page opened at 1. To be looked at again, opened at 2.4. The dunes were run at detail 1 throughout and stand.

### 99517ec: the tester's word, 2026-12-24, 19:30
- **May be offered.** The land is cb81fc8's to the last bit wherever compared (`landsame.ts`: 20261224 and 25), the rest is 73ce74b's. By eye: film 1's place and the shore at 10.72 to 10.77 km, mirror flats at 24.69 and 24.92 km.
- **Seen there:** a dead straight dark edge of wet on the bank (old, in `BUGS.md`), `wet-edge-straight-10.72km-99517ec.jpg`; gazelles' shadows some 67 m off are thicker than the sharp ones nearer by (24.920 km, `trial/gazelles.json`): the same in cb81fc8, mark for mark. That it went quickly was the test's doing: its camera was still rising.

- **The worlds of 20261229, 30 and 31** on 99517ec: twenty random stretches, 18 finished, 13 counted (52 s): 2.3 clear marks a minute (0 to 6.9). The five strongest looked at: firs, birches and maples drawn coarser; nothing comes or goes. Two that ran out of time are drawn again in short pieces (`trial/slow.json`).

- **On the owner's card, 99517ec, detail 2.4, the page's own loop** (`live.mjs`, 9 s at 30x each): film 1's place, 10.70 to 10.89 km from 56 m: of the ground 1.38% changes within a third of a second on average, 17.2% in the worst moment (10.89 km, at the end; light and dark cells scattered, no blotch in the pictures, cause not looked into); film 2's place, 34.25 to 34.51 km from 30 m: 0.38%, at worst 1.6%.

### 000. A tree's shadow, and its crown, change their look within a second as one comes near (the owner's films of 2026-12-24, evening; 99517ec)
- **Seen, tree by tree:** 20261224, maple lakes, noon, 30x, 40 m up, detail 2.4, 1920x980 on the owner's card, 11.95 km on: a maple 12 m high, 91 m off: its shadow goes from thin patches to one dark band within 0.8 s, darker than it ought to be by 2.7 then 16.0 of 255; in the truth it stays thin. Another 88 m off: the crown from lumps to leaves in 0.4 s,
  its shadow by 4.1 then 11.4. Of 122 trees nearer than 130 m in 4 s, 8 shadows and 2 crowns changed by 5 or more. The marks: 63 in 4 s, 23 clear. The page against itself: none, and no tree.
- **In 3a6e5b6 (the small batch), the same trees, detail 1.6, noon, shadows held against themselves on the same patches of ground** (the measure names the maple at 91 m in 99517ec, 8.5, and not here, -2.8). Shadows / crowns that change by 5 of 255 or more within a second, 99517ec then 3a6e5b6: maples 11.95 km 3 / 5, then 0 / 7; rice at the film's place 1 / 0, then 0 / 0; dense maples
  11.6 km 4 / 22, then 5 / 19. So the shadows 80 to 145 m off are mended there; those of trees 44 to 85 m off at 11.6 km are not (not looked at yet), nor the crowns: `maple-shadow-calm-3a6e5b6.jpg`, `maple-crown-lumps-to-leaves-3a6e5b6.jpg`. (Earlier counts, 8 to 3 and 5 to 2, were wrong: other trees passing before a shadow made it jump.)
- **The whole day on 75a5734** (15 places, 3 s each at 30x, 40 m up, 1.6, each in its own hour's light): no shadow of 5 or more (largest 4.3), 22 crowns: 11.6 km 6, 4.7 km 5, 7.6 km 4, 5.9, 8.3 and 33.6 km 2 each, 11.95 km 1. Looked at at 4.7, 5.9 and 7.6 km: snowy firs change a little; in the giant forest it is other trees passing before the crown (the crowns are not yet
  held against themselves patch by patch, as the shadows are). The maples (kind 52, 80 to 125 m off, bright light) are the plainest.
- **Why it was missed, and put aside:** the general test looked before the brushes, in small pictures, and I called such marks "leaves drawn coarser".
- **Again:** `truth.js` with `"brushes":true,"trees":130,"follow":6` at the owner's size, on a real card (12 s a stretch).
- **Picture:** `maples-change-crown-and-shadow-12.06km-99517ec.jpg` (above the page, below as it ought to be)

### 000a. The crowns' two cures, held side by side (2026-12-25; staging dc1ed2b, 39046f7, 6e4455d)
Maples from 11.95 km, noon, 30x, 40 m up, 4 s, 1920x980 after the brushes, a real card, 122 trees nearer than 130 m. **Grain** is how jagged a crown is against what it ought to be, on the same patches, largest change within a second, in hundredths.
- **Crowns whose grain changes by 20 or more**, before / other distances / those and the new middle trees: detail 2.4: 4 / 4 / 4; detail 1: 8 / 8 / 7. By colour (5 of 255 or more): 0 / 0 / 0 and 4 / 4 / 2.
- **Looked at** at detail 1, before against the new trees: the maples at 92 and 55 m are plainly calmer; the one at 86 m still goes from smooth to speckled between 3.2 and 4.0 s. The distances alone do next to nothing by this measure. **Still open.**
- **Not looked at:** detail 1.6; the pictures at 2.4 and of the distances alone; the giant forest and other countries.
- An earlier run of the three was thrown away: the gliding camera (from 59ea265 on) reckons its own height, and the truth stood beside the page. The marks at noon of 75a5734 are not touched by this: its camera does not glide.

### 000b. Rice: the water hung over the terrace walls (the owner's films of 2026-12-24; mended in 8c455c8, two things left)
- **Arithmetic** (`sums/hangs.ts`, the programmer's own check, run again here), wet points with ground or water over 0.3 m lower beside them, 20261224, 25, 26: 28.5, 20.1, 16.3% in c92d40b; 0.0% on all three in 8c455c8.
- **Looked at**, single moments on a real card, 34.5, 34.6 and 34.9 km, 25 and 40 m up: the rows of white teeth on the far slopes are gone, and the deep scallops near by. Picture: `rice-water-34.5km-34.9km-8c455c8-left-c92d40b-right.jpg`.
- **Left, 1: the shore is still a fine saw** in the nearest fields at 34.9 km, 25 m up, on both sides of the water (lower left in the picture); smaller than before, not gone.
- **Left, 2: pale patches at the foot of the wall**, at least two, 34.5 km, 40 m up, at the water's inner edge (upper left in the picture); not seen in c92d40b from there. What they are is not known.
- **Not looked at:** the rice in motion, at 1x, from the walker's height; the borders with other countries, where the change also reaches; other days than by arithmetic.

### 000c. Far shadows that change in jerks (the owner, on a film of the lead's; on the page's own drawing: not found)
"In more discrete steps instead of gradually": true of the film, which was drawn with `?hold` alone, where a new picture of the far shadows is swapped in at once; the page fades it in (`--patient`).
- **Measured** (`steps` in truth.js, `jerks.py`; 2c4ae01, 6x, 40 m up, 2.6 s at 30 pictures a second, 1920x980 without the brushes, a real card): share of the ground to 1200 m that changes by more than 3 of 255 from ONE frame to the next, and by how much the worst single frame stands out over its neighbours, in hundredths of all that is seen. Rice 34.4 km with the hard swap: 1.97, four times in 2.6 s. As the page draws: rice 0.25, maples 11.6 km 0.46, high peaks 4.7 km 0.52, jungle towers 38.0 km 0.11; the measure's own unrest there is 0.17, 0.24, 0.13, 0.03.
- **So** no jerk like the film's at these four places. The frame at the peaks (2.30 s) is four times the unrest there and a quarter of the hard swap: not explained. The same stretch drawn again at 10 pictures a second, its 14 strongest marks looked at (46 to 112 m off): firs whose snow and needles are drawn a little otherwise than at their finest, and edges of their shadows; nothing comes, goes or jumps. Two marks of the first run, 172 and 228 m off, did not come again and were not seen.
- **Not told by this:** whether the fade, begun anew about once a second, is seen as a pulse; other paces and heights; details 1 and 1.6; the sharp shadows near by as such.

### 000d. Under the brushes only: bamboos' far shadows go from soft streaks to a grainy net within a second (1dde7ca, 20261225, rice terraces, 7.75 to 7.78 km)
- **Seen:** 30x, 30 m up, 8:30 in the morning, a real card, 1920x980 without the brushes, detail 2.4: the shadows of single bamboos 110 to 130 m off, on short grass, are soft and streaky, and within 0.4 to 1.0 s grainy, as if a net lay on them; in the reference they stay streaky. The shadow neither comes nor goes. Mild at the size it has on the screen; the pictures are enlarged. Its fifteen places in 4 s are one kind.
- **Picture:** `bamboo-shadows-turn-to-a-net-7.76km-25dec-1dde7ca.jpg` (page before, page then, ought before, ought then).
- **After the brushes it is gone** (the same seconds, 1920x980, the six strongest marks looked at, 03:04 UTC): before and then the shadow is the same painted patch. So nobody sees it on the page at detail 2.4; it stands here for whoever changes the brushes or that shadow.
- **Not known:** whether 75a5734 has it too; the cause (two pictures of the far shadows, handed over at that distance, is a guess).
- The measure per tree (`trees`) did not tell it: it holds the shadow's darkness, and that hardly changes.

### 1dde7ca on 20261225: 22 places, every one looked at (2026-12-25)
Real card, 1920x980, detail 2.4, before the brushes unless said; 1x, 6x and 30x, own height, 30, 45, 60, 90 and 120 m up; of each place the 20 strongest marks opened. Nothing comes, goes or changes its look within a second, but for: the bamboos' shadows at 7.75 km (000d, the brushes hide it) and the palm's shadow at 2.49 km (000e, mild after the brushes). Steady, and not faults of a moment: small flower beds beyond some 300 m, bushes on shores beyond some 500 m and a pale block 460 m off on the salt flat are not drawn, or as specks; bushes 27 to 54 m off have leaves too large. Not looked at: detail 1 and 1.6, the weaker marks, falling things and wind (off in both pictures).

### 000e. A palm's shadow on a rock wall turns from pale and blurred to dark and sharp within a second (1dde7ca, 20261225, jungle towers, 2.48 to 2.50 km)
- **Seen:** 30x, own height, detail 2.4, 1920x980, a real card. The palm stands 70 to 95 m off, its shadow on a light wall behind it. Before the brushes: a smeared dark middle and specks for fronds, then a whole palm. **After the brushes it stays to be seen, but milder:** the shadow is there all the while, its fronds pale, and dark a second later; some 60 by 60 points of the picture. At 6x no mark. The reference has it dark all the while.
- **Pictures:** `palm-shadow-on-the-rock-2.49km-25dec-1dde7ca.jpg` (before the brushes), `palm-shadow-on-the-rock-brushed-2.49km-25dec-1dde7ca.jpg` (after): page before, page then, ought before, ought then.
- **Not known:** whether it is new: 2c4ae01 walks another way there and does not pass that palm.
- **Beside it:** in 2c4ae01, 2.474 to 2.488 km, brushed, a shadow on the grass 10 to 22 m before the camera is missing for 0.2 s and there in the next picture (563 cells). In the version to come (2917b74) the same ground, 2.46 to 2.56 km at 30x and 2.50 at 6x, gives no mark nearer than 35 m, and page and truth look alike in ten moments. Its way is another one there, so this does not say the cause is gone.

### 00c. The day's way climbs what is steep as a wall, and the camera hops (old: the same in cb81fc8 and 99517ec)
- **Measured:** 20261224, high peaks, 5.296 km, set off at 4.75 km at 30x: the camera goes 15 m up and down again within a second, and sinks to 1.7 m over the land on the way up (`leaps.js`).
- **How often** (`hops.ts`: 5 m or more up or down within 12 m of way): 20261224 6 places, 25 11, 26 6, 27 4, 28 3, 29 5; at the worst 99 m within 12, up a jungle tower (20261229, 2.8 km of the way; on the page, set off from the day's beginning, the camera went up it by 76 m within half a second at 2.30 km, `leaps.js`; set off at 2.6 km the way goes by the tower). By arithmetic from the day's beginning; the way differs by where one sets out.
- **Seen:** at 5.30 km it goes straight at a rock face till that fills the picture, stands on top 0.4 s later, and is down again after another 0.4 s: `camera-hops-over-crag-5.30km-99517ec.jpg`.
- **Seen too:** 20261229 from the day's beginning, 2.27 to 2.36 km: along the foot of a tower, the rock close by on the right, then up it, 28 m in the last 0.4 s of the strip and on: `camera-up-tower-20261229-2.35km-99517ec.jpg`.
- **On the page itself** (99517ec, `leaps.js`, 30x, 700 s from 0 and from 20 km, 106 km in all): the camera went more than 5 m up or down within half a second 15 times: 20261224 3, 25 2, 26 5, 29 5 (four of them at one jungle tower); 7 in the high peaks, 2 in the rice terraces, 1 each in fire land and golden plains. Through no wall and no trunk on these ways. Not walked: some 12 to 20 km and the ends of the days, the high peaks at the end of 20261225 among them, where `hops.ts` has the most.
- **Again:** `npx tsx tools/strata-lab/painted/tester/hops.ts 20261224`

### 00e. The gliding camera is jolted by a narrow ridge (1dde7ca, 20261225, high peaks, 38.951 km)
- **Seen:** at 30x, its own height, the camera goes down 3 cm a frame, then up 23 and 18 cm in two frames, then glides on. The ground under it rises some 1.6 m within 4 m; the camera is as low as 4.1 m over it there. By numbers, frame by frame; not seen in pictures.
- **Again:** `jolt '{"at":38.75,"til":39.05,"pace":30}' --seed=20261225` (two minutes, no card needed).
- **How often:** the speed session's list, reckoned with the page's code on its own lattice over the whole road at 30x, more than 5 cm of change in the climb from one frame to the next: 20261224 1.811 km +10 cm, 11.804 +13, 22.152 -5, 22.291 +6, 40.230 +7; 20261225 38.952 +22; 20261226 0.096 +23, 21.801 -6, 34.105 +5, 34.748 -11; none at 1x and 6x. ("Eighteen, up to 2.6 m", which stood here for some minutes, was reckoned on the land itself and is withdrawn by them.) `leaps.js` had told two of the six of the first two days: it wanted one frame that stands out alone. It counts by size now. Walked again without knowledge of the list, 20 starts a day, 2 km apart: 1.811 km (9 cm), 22.148 (6), 22.291 (6) and 38.952 (23 and 26, from two starts), nothing besides; 11.804 and 40.230 not. Whether a ridge jolts depends on where one set off (the speed session, eight starts 2.3 m apart: 22.14 km in seven, 40.23 in four, 1.8, 11.8 and 38.95 in all). That 11.804 did not jolt from 10.3 km in the tester's walk had another cause: until 04:20 UTC `leaps.js` was set down beside the road and walked a lane of its own there.
- **Mended in a318732 (tried in 2917b74):** 387 km at 30x, 24 to 26 December, three sets of 17 starts a day: no jolt over 5 cm. Those walks were partly on such lanes of the test's own; walked again on the road, 246 km, two sets of 16 starts a day: no jolt, no hop of 5 m within half a second, through no wall and no trunk, no visible jump of light or sky.

### 00g. Mended in 20be287: the view stops dead while it turns, and goes on at full speed (2917b74, 1dde7ca; 20261225, 4.968 km; 20261226, 24.95 km)
- **Seen, by numbers:** 30x, 25 December: the view turns left by 12.6 degrees a second, stands still from one frame to the next, for 0.43 s, turns on at 12.6 at once, and within a fifth of a second turns the other way as fast. At 6x it stands still for 1.7 s (4.9653 to 4.9709 km) and goes from 0 to 12.2 degrees a second in one frame. 26 December, 24.950 km, 30x: 0.47 s, then the other way within 0.2 s. Not in 2c4ae01, which goes another way there. Two places on the roads of three days, some 120 km; not looked at in pictures.
- **Cause, read in the code:** `walk()` in main.ts looks to a place 90 m on along the road, and leaves the view alone while that place is nearer than 20 m (`if (d > 20)`): so it is where the road doubles back. The speed of the turn is kept meanwhile and comes back whole.
- **With 20be287:** none at 4.97 (25 Dec), 24.95 and 34.95 km (26 Dec), 6x and 30x, where 2917b74 stops each time; none over 24 to 26 December at 30x, 16 starts a day (gaps of some 1.3 km at 16.0 and 30.5 of the 24th). In ordinary bends the view points beside the road as before, within 2 degrees at the worst (`leads.js`). By numbers, no picture looked at.
- **Again:** `halts '{"at":[4.6],"secs":40}' --seed=20261225` (two minutes, no card). Told by `leaps.js` as "camera turned", and passed over at first.

### 00f. Not a fault of the page: a camera that walks through houses (2917b74 and 1dde7ca, found and withdrawn 2026-12-25)
`P.stand(km)`, made for checks, sets one down beside the road since 1dde7ca, and one walks a lane of one's own to it, for hundreds of metres, which nothing built keeps clear of: through a house at 3.907 km (20261224), through others at 17.362 and 20.477 (20261226), and down 5 m within half a second at 37.117 (20261224). The bar, the arrows and "Show me" set one down on the road: from the same kilometres nothing of it (`leaps.js`, which goes as the bar does now). **For whoever writes a check:** `P.seek`, not `P.stand`, for walks. It is a trap for our own films, too.

### 00d. The camera goes through something built (20261224, jungle towers, 38.396 km)
- **Seen:** the camera goes straight at a house on stilts, through it, and out behind, within 0.6 s at 30x; then close by the roofs of three more: `camera-through-house-38.40km-99517ec.jpg`. The hamlet stands across the way.
- **Where:** set off at 36.8 km; in cb81fc8 at the same place, and once more in a hamlet at 40.017 km. Set off at 38.2 km the way is another and no hamlet is near.
- **Again:** `run.mjs leaps '{"at":[36.8],"secs":60,"pace":30}'`; pictures: `run.mjs strip '{"runs":[[36.8,38.35,10,8]]}'

### 00b. Lakes cut off along a ruler (in every version; more often in 73ce74b)
- **Where:** 20261224: maple lakes, 225 m along z = 31100, seen from 10.72 to 10.77 km; mirror flats, 471 m along z = 43300 (24.70 km) and 198 m (24.94 km). By arithmetic also 20261225 maple lakes 27.58 km (249 m), 20261227 maple lakes 31.68 km (141 m), not looked at.
- **Seen:** from 56 m up a lake with one natural shore and one straight as a canal's. From the walker's height not looked at yet.
- **How often**, 20261224 to 30, 100 m or longer, within 200 m of the way, terraces left out: cb81fc8 7, 73ce74b 13. The places above are in 73ce74b only, but for 20261227; in both: 20261229 maple lakes 28.82 km (162 m), 20261230 maple lakes 33.04 km (180 m).
- **Cause of the added ones, tried:** 018b8f3 (`regions.ts`, made for finding 1). With that file as in cb81fc8 the three of 20261224 are gone.
- **Again:** `npx tsx tools/strata-lab/painted/tester/straight.ts 20261224 200 100`
- **Picture:** `lake-cut-straight-10.77km-73ce74b.jpg`

### 0b. Maples 100 to 180 m off turn coarse for a moment as one comes nearer
- **Not there on 73ce74b** opened rightly (2.4, `fine=1`, 56 m up, 30x, 2.6 s): no clear mark. It was the test's own. cb81fc8 is still being drawn.
- **In doubt (the second programmer, 2026-12-24):** seen with the page opened at detail 1 and 2.4 set on the woods from outside; anything that tells the woods the page's own detail again drops just this belt (72 to 173 m) to the coarse version. They cannot find it on the page itself. Being run again, opened at 2.4, on 830b9b9 and cb81fc8.
- **Seen:** at 30x from high up a crown of fine leaves gets large jagged ones and darker patches, though one comes nearer; then it is fine again. Several trees in 6 s.
- **Where:** 10.76, 10.79 km, cb81fc8, the command above. At 1x not looked at.
- **Likely:** the middle of one version becoming the next, and sharp shadows arriving on the crown. Not tried apart.
- **Picture:** `maple-crown-coarse-10.79km-cb81fc8.jpg`

### 0c. The upper end of a floating rock's shadow is missing on the far hillside (corrected)
- **CLOSED in 73ce74b** (cause: the camera fault, 4077571). `walk.mjs astray --go="34.27km;34.31km" --pace=6 --up=8 --s=5 --least=6`: cb81fc8 27 of 34 looks wrong, the whole shadow missing 220 to 260 m off; 73ce74b none. Picture: `rock-shadow-missing-34.30km-cb81fc8.jpg`
- **Seen:** first reported as a row of dark blocks that changes its outline. With the truth mended (it had left out what is built) the shadow ought to be just as blocky there: that is the terraces' own steps. What is left: its upper end is missing in the page, and comes and goes in some 40 patches as one walks.
- **Where:** 34.30 to 34.33 km, 17:40, 6x, 6 to 8 m up, some 190 m off, cb81fc8.
- **Again:** `truth '{"at":34.27,"pace":6,"up":8,"secs":14,"stand":1,"real":true,"only":[0,14,60,650]}' --w=2367 --h=1208`
- **Picture:** `floating-rock-shadow-34.31km-cb81fc8.jpg` (made with the old truth: there it is missing in "as it ought to be")

### 1. Water still a few metres over its shore at two places, days ahead
- **By arithmetic only** (`shores.ts`, cb81fc8, within 200 m of the way, terraces left out): 20261227 maple lakes near 31.8 km, up to 3.5 m (27 points; x 25626, z 68796); 20261224 an oasis in the dunes near 22.3 km, 2.0 m (27 points; x 5994, z 41616; the lead has it in BUGS.md); on the blue ice near 40 km of 20261223, 5 points. No picture of any yet.
- **Again:** `npx tsx tools/strata-lab/painted/tester/shores.ts 20261224,20261227`

### 3. Bushes and plants melt away in full view as one walks up to them
- **Seen:** a bush a quarter of the picture high, in the middle of the view, turns to a ghost and is gone, leaving the grass it stood in; a prickly pear a third of the picture wide lets the red ground through its pads; a stone at the lower edge comes back the same way.
- **Where:** giant forest 27.53 and 27.54 km, 30x (5b954f5): two bushes in 2.5 s. Red rock: cactus at 11.74 km, 6x, detail 2.4 (3872eb1), cactus and stone at 11.76 and 11.82 km, 30x (5b954f5). At 6c14b36 the cactus was whole.
- **Again:** `sweep '{"at":[27.5,11.7],"secs":2.5,"pace":30,"lead":2}' --w=960 --h=540 "--with=&further=1" --out=x`
- **And:** a banana plant in the jungle at 22.62 km at only 6x (b75ad7c); ferns there look half gone at 21.71 km.
- **How often:** in three of twelve countries, six things. Not looked at closely at 1x, where it would take longer.
- **Likely:** new in 3872eb1: what stands low dissolves from 4.2 to 2.6 m from its foot (`plants.ts`), and is still in front of us then. Not tried with that taken out.
- **Pictures:** `bushes-melt-27.53km-5b954f5.jpg` (one frame apart), `cactus-thins-11.74km-3872eb1.jpg`, `banana-thins-22.62km-b75ad7c.jpg`
- **Mended on claude/strata-seamless (7a5607b), not yet on the page:** the cactus at 11.7 km and the banana plant at 22.6 km stay whole at 6x; at 30x nothing melts in 100 m of walk each at 11.7, 20.8, 21.7, 22.6 and 27.5 km. Closed once it is on the page and looked at there.

### 5. A dark blot of shadow on a mountainside changes its shape at once
- **Seen:** a hard-edged streak of shadow lies alone on the far mountain, over the tree tops, and is another shape from one frame to the next. Small.
- **Where:** 34.4 km, 18:20, 6x, walker's height, 6c14b36. Twice in 3.6 s, both times as the far shadows were drawn anew. Not seen in the same walk in 3872eb1, which changes how far shadows come in; but that was at detail 2.4, so it stays open till looked at again at 1.
- **Again:** `sweep '{"at":[34.4],"secs":3.6,"pace":6,"lead":3}' --w=960 --h=540 "--with=&further=1" --out=x`
- **Picture:** `shadow-on-mountain-34.4km-6c14b36.jpg` (before and after, two moments)

### 6. The shore of the salt flats runs in zigzags
- **Seen:** where wet sand meets dry, the edge goes in straight lines and sharp corners some metres long, as if cut out of triangles.
- **Where:** 10.3 km, 9:30, 14 m off, walker's height (7a5607b); also in pictures of b75ad7c at 10.1 km. Whether it moves as one walks: not looked at.
- **Again:** `herds '{"at":[10.3],"only":"flamingo","most":2,"far":[14,8],"w":800,"h":450,"lead":5}' --w=1920 --h=1080 "--with=&further=1" --out=x`
- **Picture:** `shore-zigzag-10.3km-7a5607b.jpg`

### 7. The orange flowers of a jungle plant shrink to slivers in the air
- **Seen:** as one comes nearer, the flowers beside a banana-like leaf dwindle within three frames to thin slivers that hang in the sky with nothing to hold them. Small, but against the bright sky.
- **Where:** 21.77 and 22.67 km, 30x, walker's height, 7a5607b (seamless). In 5b954f5 at 21.77 km too, at 30x.
- **Again:** `sweep '{"at":[21.7,22.6],"secs":2.5,"pace":30,"lead":2}' --w=960 --h=540 "--with=&further=1" --out=x`
- **How often:** two plants in some 300 m of jungle. Not looked at closely at 1x.
- **Likely:** one version of the plant becoming the next. Not tried.
- **Picture:** `flowers-shrink-21.77km-7a5607b.jpg`

## Being looked into
Nothing at the moment.

## Closed
- **Lakes that stood as slabs with sheer walls 50 m high** (20261225, 1.4 to 3 km; f69e8f4). Mended by 0b13639, looked at in cb81fc8 at 1.4, 1.7 and 2.6 km from the walker's height and 60 m up: ordinary jungle; by arithmetic no step is left in that jungle. Was: `lakes-as-slabs-20261225-1.4km-f69e8f4.jpg`; is: `no-slabs-20261225-1.4km-cb81fc8.jpg`.
- **Animals that seemed to float, their shadows beginning away from their feet** (6c14b36 to f69e8f4). Mended by 7a5607b, looked at in cb81fc8: gazelles on dry sand at 10.3 km and three walkers at 10.6 km, by day, from 24, 14 and 8 m, and at 7a5607b walkers on evening snow at 34.4 km: the shadow begins at the feet. Was: `shadow-off-feet-gazelles-10.45km-3872eb1.jpg`, `shadow-off-feet-caravan-1.72km-5b954f5.jpg`; what I tried: `shadow-off-feet-cause-10.45km-5b954f5.jpg`; is: `shadow-at-feet-gazelles-10.3km-cb81fc8.jpg`, `shadow-at-feet-34.4km-7a5607b.jpg`. Not looked at: stripes on sunlit walls.
- **A floating rock that materialised in open sky after a jump** (14.5 km; 6c14b36, 3872eb1). At f69e8f4 it is whole as soon as it comes into view; at 2.6, 20.4 and 34.4 km nothing built appears in the first 4 s either. Was: `rock-after-jump-14.5km-3872eb1.jpg`. Not looked at: an unbroken walk.
- **Trees and shadows that came late when the view was turned quickly** (never listed here; the second programmer's). In 6c14b36 up to 5.2% of the picture came or changed after a turn of 92 degrees in 6 frames (27.5 and 30.7 km), at f69e8f4 at most 0.7% (10.6, 21.7, 27.5, 30.7 km).
- **Holes in the bodies of animals** (the owner's second example). Found on the old page, where they said: at 10.3 km of 20261223 in 6c14b36, horses that are just coming are bare outlines at first, torn full of holes half way (1.5 s in), and whole after some 2 s; elephants at 5 km likewise. While they came they were painted so wet that the brushes tore them. At f69e8f4 whoever comes is evenly thin and solid from the first: flamingos, elephants, a fox, camels, walkers. Was: `holes-horses-10.3km-6c14b36.jpg`; is: `no-holes-elephants-5km-f69e8f4.jpg`. (`arriving '{"at":[10.3,5],"most":2,"far":14}' --w=1280 --h=720 "--with=&further=1" --out=x`.) Not looked at: herds that go, horses in the new version.
- **A herd that hung in the sky over a pool higher than its shore** (20261223, 10.6 km after a jump; b75ad7c). Mended by f69e8f4 by arithmetic: no step is left within 200 m of the way in the salt flats, nor at the maple lake near 29.7 km. Looked at again at 10.6 km in cb81fc8: whoever is there stands on the ground. Was: `gazelles-in-the-sky-10.6km-b75ad7c.jpg`.
- **Reflections in the salt flats cut off below the feet** (the owner's first example; seen in 6c14b36, 3872eb1, 5b954f5). Closed by 86da7f6 and 69bb7bc, looked at again in b75ad7c: from 110, 50 and 24 m, with the eye at 1.7 m, six herds and groups at 7.6, 8.1, 8.6, 9.1 and 9.6 km have 87 to 112% of their bodies' size in the water, whole and with no cut; so do the horses at 8.0 km from the page's own camera. Was: `reflections-cut-walkers-10.2km-3872eb1.jpg`, `reflections-cut-horses-10.45km-3872eb1.jpg`, `reflections-camels-10.2km-3872eb1.jpg` (the last two from a wrong height); is: `reflections-whole-9.1km-b75ad7c.jpg`. Not looked at: rice terraces, other days, animals that run.

## Looked at, and how
Always: 20261223, each country in its middle (1.7, 5, 10.2, 11.7, 14.5, 18.6, 21.7, 24.4, 27.5, 30.7, 34.4, 38 km), the hour that belongs there, 960x540, `?hold` with `--patient`, wind stilled, RTX 3060.

| countries | pace | height | detail (`further`) | commit | what came of it |
| --- | --- | --- | --- | --- | --- |
| all twelve | 1x, 6 s | walker | 1 | 6c14b36 | pictures looked at. The numbers of this run do not count: it could not see a flicker of one frame |
| all twelve | 6x, 3.6 s (29 m) | walker | 1 | 6c14b36 | no. 5; small changes in grass and its shade in the giant forest and by the maple lakes. One frame in five not compared |
| all twelve | 6x, 3.6 s (29 m) | walker | 2.4 | 3872eb1 | no. 3; otherwise only small changes in the shade on grass (giant forest, maple lakes) and one in a snow shadow (34.43 km). One frame in five not compared |
| all twelve | 6x, 2.5 s (20 m) | 60 m up | 1 | 5b954f5 | nothing that jumps, one small thing at 34.41 km apart; no. 2 at the caravan. One frame in five not compared |
| all twelve | 30x, 2.5 s (100 m) | walker | 1 | 5b954f5 | no. 3. Also trees and bamboo that change their shape as one comes near (21.8, 34.45 km), not yet sorted out from what that is meant to do. One frame in three not compared |
| mirror flats: 10.2 km | standing | walker | 1 | 69bb7bc | in software, small: no. 2 still there; nobody there stands in water |
| shores: 8, 9, 10.2, 10.9, 20.8, 21.7, 22.6, 29.6, 30.7, 31.9 km | 6x, 3 s | walker | 1 | b75ad7c | no jumps at the water; no. 3 at 22.62 km. One frame in five not compared |
| mirror flats: 7.6 to 11 km, herds that stand in water | standing | walker | 1 | b75ad7c | reflections whole; no. 1 at 10.6 km |
| 11.7, 20.8, 22.6, 27.5, 30.7 km | 6x, 3.6 s | walker | 1 | 7a5607b (seamless) | nothing melts. Trees that seemed to flicker were my look's fault |
| 11.7, 20.8, 21.7, 22.6, 27.5 km | 30x, 2.5 s (100 m) | walker | 1 | 7a5607b (seamless) | nothing melts; no. 7. One frame in three not compared |
| 5, 10.3, 30.7, 34.4 km, close-ups at 14 and 8 m | standing | walker | 1 | 7a5607b (seamless) | shadows at the feet; no. 6 |
| 14.5, 2.6, 20.4, 34.4 km | standing, 4 s after a jump, wind on | walker | 1 | f69e8f4 | nothing appears; what it marked is wind in grass and trees |
| eleven crossings: 3.25, 6.95, 11.25, 12.15, 16.85, 20.35, 23.05, 25.65, 28.95, 32.25, 36.45 km | 6x, 2.8 s (23 m each) | walker | 1 | f69e8f4 | nothing jumps; what it marked at 3.27 km is a caravan walking by. One frame in five not compared; a crossing is longer than 23 m |
| 10.6, 21.7, 27.5, 30.7 km | the view turned by 92 degrees in 6 frames, left and right | walker | 1 | f69e8f4 | all but 0.7% of the picture at most is there with the first frame |
| 20261225: 1.4, 1.7, 2.6 km; the land of 20261223 to 29 by arithmetic | standing | walker and 60 m up | 1 | f69e8f4 | no. 1 |
| 10.3, 10.6 km; 20261225: 1.4, 1.7, 2.6 km | standing | walker (the 25th also 60 m up) | 1 | cb81fc8 | clean; no shore seen from near by |
| all twelve | standing, 5.3 s after a jump | walker | 1 | 3872eb1 | no. 4. Its hits at the left edge of the picture were my look's fault |
| 5, 14.5, 18.6, 21.7, 27.5, 30.7, 34.4, 38 km | standing, 4 s after a jump, wind on | walker | 1 | 3872eb1 | no. 4 again. The rest of what it marked is shadows and grass moving in the wind |
| mirror flats: 8.5, 10.2, 10.3, 10.45, 10.5, 10.6 km | standing | walker | 1 | 6c14b36, 3872eb1, 5b954f5 | from wrong heights: no. 1, no. 2. The walkers at 10.5 and 10.6 km stand on dry sand and rightly have none |

**Not looked at yet:** other weather and hours; other days, but for the one place in 20261225; the page without `?hold`, with its own loop.

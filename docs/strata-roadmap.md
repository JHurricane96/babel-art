# Strata roadmap

Where Strata is going and where it stands. Keep it short and current: update it in the same change
as the work. Detail lives elsewhere: open defects in
[`BUGS.md`](../tools/strata-lab/vista/BUGS.md), the sprite artist's log in
[`art/STYLE.md`](../tools/strata-lab/vista/art/STYLE.md), proposals in their own docs (below).

_Updated 2026-12-29._ The owner reads the short form of this on their board (tab "Roadmap", collections `plan` and `backlog`): change both together.

## The idea

A whole generated world on the four-screen wall, new every day. A small party walks a journey
through it, and a director films it like a nature documentary. Something changes at every scale,
from a flicker to an era, so the wall rewards a glance from across the room and an hour of
watching. Variety comes from processes (geology, climate, life, history), not palettes. Every
design must fit the mini PC (Radeon 780M), painted at a steady 30 fps (the owner, 2026-12-22).

## The order of work now

The owner, 2026-12-27, 07:50 UTC: "I want what's on integration to go into main, as the aesthetics are mostly in a good place. The optimizations and bugfixes will be the next batch on integration." So:

0. **In `main` since 27 December, 07:52 UTC** (pull request 52, b57640a): the seven new countries, three a day; the three travellers; the camera behind them with its viewpoints; the flooded forest's meadow that drowns. Before that, since 26 December: the thunderstorm, the rice terraces anew.
1. **In `main` since 29 December, 08:54 UTC (pull request 53): speed and repairs only** (the owner, on the board: "Yes, to main"). In it:
   - *Faster:* the ground's paint (18 to 47% less a picture on the owner's phone, and a fifth less again since it is painted once per point there), what is built (fewer triangles from far off, not drawn while out of view), the three's cloaks beside the picture, a day's land in half the time. For every country, not for one place.
   - *Mended:* other travellers wait at a bridge until the three are over, and caravans and beasts go round them; the camera keeps clear of whoever comes toward it, and its height neither jumps nor falls at once at ledges; small bridges over streams are walked on their planks; the three get round every sharp bend; each day goes to the end of its last country; rocks and bushes do not jump on a phone; the torn mountain at the floating islands anew (the owner's mark and yes).
   - *Next in line:* less work a picture on the phone, some 10 pictures a second there where 30 are wanted (speed programmer): people and animals are worked out once a picture instead of some fifteen times (built, for the next batch); then the grass, once a longer test on the phone has said what it is that costs there. *Proposal, for the owner:* [the opening view's land made beforehand](strata-land-files.md), ready about 15 s sooner on the phone for a download of 20 MB.
   - *On the integration page since 29 December, 10:22 UTC, checked; waiting for the owner's word on `main`:* people and animals worked out once a picture on a phone; the glowing caves' vault goes over into the passages without flat wedges across the walls; beasts that flee keep clear of the camera too, the bigger the farther; the caves' roof throws its shadow all the way through, so the floor no longer lights up from one picture to the next.
2. **The next version, three things** (the owner, 29 December: "I'd just want a land to feel like the same kind of place"; "make sure no biome is fixed", "introduce more assets for diversity in biomes that need it", "make animals more dynamic"; agreed the same day, all three side by side):
   - **All three are on the trial page since the evening of 29 December** (the owner, 09:46 UTC: "I'd recommend full sending it and having a test page with all 3 top-level items we'd discussed implemented. We can always revise things later"), for 29 December to 8 January, with the plan of each day as made by 361a168e. Waiting for the owner's look (card "A test page with all three new things"); nothing of it is in `vista-staging`.
     *Weak on that page, first to mend after their word:* hunters are often not seen beside what they hunt; hares and other small ones are specks; falls and springs from far off; the phone's cost (6 to 8 % more than the integration page with a phone's settings on the laptop, more than half of it the animals; not measured on the phone).
     *In the next version already* (on `claude/artwork-review-improvements-bkx0ia`, not shown yet; the trial page stays at d0cd8604 until the owner has looked): the three kept in the picture of an upright phone; 28 young animals with bodies of their own; clearer coats for wolf, puma, lions and cheetah; hunters count as much as prey for the place, grass short about small ones, nobody in a wall; muzzles in the grass, half the pushing into each other; the lost city, the falls and the beavers' pond made anew; the canyon's rim near the way, the pass's lake in view, no boards in the caves; and the steady day ([`strata-animals-steady.md`](strata-animals-steady.md)): a small change of the land no longer turns a whole day's animals over.
     *Made for it on 29 December, in the evening:* the foot of the caves' walls; cheaper animals (the page's own work for them about half; herds out of the picture rest; the three cost half as much to work out) and no more long steps when herds take fright; the lens draws in a little while the three stand and watch (the owner has to see it).
     *Mended on 30 December:* whoever gallops past near by is drawn out by its speed as before, but by less, and no longer torn open: one saw into a horse 8 m off (`beasts.ts`, `off1`; full again from some 30 m on).
     *Weak still:* hunters are 3 to 5 % of the picture's height in most hunts now (a place is judged by the one of them that is seen best), lions stay near 3 %, and a puma that is met soon after a jump is some 50 m off. The animals cost 4.5 ms a picture on the laptop at a phone's size, 4.1 on the page of the morning before (30 December's land, eight places, 1x); the dearest place is the flower hills (km 8.7), not looked into yet. At km 18.5 a fifth of the stage's step is the search for places (as a rule at most 0.8 ms a picture); done more rarely, it would find them later, so it stays for now.
     *Learnt:* what is drawn has to be drawn while checking (`tester/throws.js` walks a day with pictures and hears every error; dust over land not laid yet had stopped the page), and "in the picture" by the numbers is not "seen": bushes and buildings hide.
   - *No land is fixed* ([how](strata-lands-anew.md)). Measured on eight days: canyon, caves, sea cliffs and pass have 97 to 99.9% the same shape every time they come, the islands 92%; on the moor and in the flooded forest the landmarks always stand at the same metres. What one says of a land in one sentence stays; the rest is a set of scenes for each, some of them each day, each with measures of its own; many versions made beforehand and the best kept. First the canyon, twelve days side by side, then the other six at once.
   - *More of their own where a land has little.* Counted beside the road over sixteen days: nine of the twelve older lands have only hamlets, small things by the way and single houses, some two a kilometre, and no great thing (dunes, ice and giant forest have). First fire land, rice terraces, mirror flats, high peaks; then maple lakes, flower hills, red rock, jungle towers, plains. The *new kinds of place* above are the stock for it: hot springs, stone bridges, waterfall steps, sinkholes, a ruined city, white bluffs with bison, each made anew each day, not a list of its own any more.
   - *Animals that do things with each other.* A group's needs say where it is and when; what one sees near the road is a small scene with a beginning and an end. The day's life is reckoned beforehand, a scout picks what will be seen from the road, a stage plays it when we are there; common for now. [The plan](strata-animals.md), with who does what. First two films: wolves hunt caribou, musk oxen close a ring. *29 December:* the day, the scout and the stage work together, some two scenes a kilometre. Walked at 6x, 10 of 22 were plain to see at first (hares, foxes and the peacocks vanished in the grass); with herds and large animals first, all of them nearer the road and short grass where small ones play, 17 of 20 (`tester/played.js` measures it). Stretches of 2 to 3 km without any are filled (the flooded forest above all: its water was too deep for whoever was to live there): of eight planned in it, eight seen. Open: at a bath most stay on the bank. *Proposed:* a small change of the land should no longer turn the whole day over ([how](strata-animals-steady.md)).
3. **After it, new things again:** the canyon town refined, the sand streams (waiting for the owner's answer), then what is in talks below.
4. **Small faults in what we have go into `BUGS.md` and wait,** unless the owner points at one.


## How we work

Agreed with the owner, 2026-12-24, so that no change goes past them:

1. **Three versions** ([`vista-board.md`](vista-board.md)): finished work gathers in `vista-staging`; a batch goes onto the integration page (it was the test page) only when the owner asks for it; `main` takes it once they approve, and what is on `main` is on the open web by itself: https://jhurricane96.github.io/babel-art/vista/ .
   Fixes need no picture first: they add nothing new.
2. **Small additions** (new animals, trees, things) come in one batch at a time, with pictures. The owner says yes or no to each before the next batch.
3. **Big things** go through three stops, each with the owner's yes: an idea with concept pictures; rough versions on a trial page; the whole world. What the owner has chosen from pictures is begun **side by side, not one after another** (2026-12-25: "the last time you just added all 12 initial biomes simultaneously, why do we have to do 1 at a time now?"), on a page of its own, so that nothing changes under them.
5. The test page gets a **"What's new" list**: a button to go to each new thing, and a switch to leave it out (to be built). The regular preview and `main` change on the owner's word only.

Who has what: the lead the plan, new countries and the test page; a second programmer all that pops, shadows and reflections; the
speed session loading and frame rate; a tester who looks through the days; the artist the models; the concept session pictures and films.

**In talks: what comes next.** The owner wants many more countries, more kinds of animals and trees, peoples and civilizations, wonders, and
high and low (cliffs, mountains, floating islands, underground). Height and countries belong together, they say, and what worked was to begin
anew with twelve and add to all of them side by side until they came alive. Nothing of it is built before it is agreed.
**Asked of the concept session (the owner, 2026-12-24: "distinct like the ones we have, and well thought out"):** a rough still for each of
fifteen candidates: sea cliffs, great canyon, fjords, waterfall country, cliff paths above the clouds, sinkhole forests, floating islands, glowing
caverns, a forest walked along its branches, stone arches, a ruined city on several levels, a hill city on an olive coast, flooded forest, misty moor,
bison steppe. **Decided (2026-12-25, on the board, after closer pictures of seven of them; the pictures stand there, how they were made in `recipes/closer.md` on the concept session's branch):**
- *Six new countries:* great canyon; sea cliffs, with a fjord as one stretch of them; flooded forest (by boat or on planks; it must not be the giant forest again); misty moor, quiet and shorter; floating islands and cliff paths
  as one country; glowing caverns.
- *New kinds of place in countries we have:* sinkholes (dunes first, then the golden plains), waterfall steps, a forest walked along its branches, stone bridges, a ruined city, bison and white bluffs, hot springs.
- *Wait for the civilizations:* the hill city, and the towns in the canyon, the sea cliffs and the islands.
- *Now: the second pass.* The owner walked all five on 25 December: moor and cliffs decent, flooded forest weak, canyon and islands "a bit meh", all to be populated properly. Who does what: [the second pass](strata-second-pass.md). The sixth pass is on the trial page since 16:16 UTC (built from 45eee53): the glowing caves' own light, a town in the canyon's wall that the road runs through (`TOWN` in `painted/newlands.ts`; it stays only if the owner says so, `items/canyon-town`), three grown travelers, the new rice terraces. Before it: the pass, the tunnel, and the islands made anew, larger and no two alike, with a party that leaps from stone to stone ([their plan](strata-floating-islands.md)); the forest as in the third. The films' camera (`painted/acts/`) is **not** on the page. The owner on the seven films (25 December, 21:40 UTC): "Looks better", but running and leaping "much more natural and smooth, this needs to be perfect", with variations in gait; no sitting down when paused; shorter stops at a view unless something is happening; test page "Not yet". The concept session builds the three's movement anew (every step reckoned, no loops) and has `party.ts` and `Member` in `herds.ts` to itself meanwhile. Five new ideas for the forest are on the board.
- *Begun (2026-12-25), side by side:* sea cliffs, great canyon, misty moor, flooded forest, on a trial day of their own (`painted/regions.ts`, `TRIAL`; `LANDS=new` before `worlds.mjs`, `warm.mjs`, `build.mjs`, and before a line for `fan.mjs`); all four can be walked, rough, on the page "Vista trial" (the owner's look: `items/four-new-countries`). Any day gives each its own land now: the way is chosen with 1.2 km of room beside it, free of the world's own water (nine days of nine), and rivers end at their borders. Before they go into the real days: popping, and the gate.
- *The fifth:* floating islands and cliff paths can be walked, rough, on the same page since 25 December, 06:08 UTC (`aloft` in `painted/newlands.ts`, tops in `vista/aloft.ts`, bridges in `painted/decks.ts`; [plan and costs](strata-islands.md)): seven bridges, six islands. To come: what stands on them, the frame's time on the card, popping, a sea of cloud below (second programmer). Then the caverns, last. (`LANDS=four` leaves it out.)
- *A rule learnt there:* what is made of land is 60 m across or lies low; anything narrower (standing stones) is a model, as the land is told every 16 m from some 300 m on.
**And the twelve we have?** (the owner). They need height too. Their own shapes now, high to low over 1 km: High peaks 498 m, Jungle towers 235,
Fire land 213, Rice terraces 174, Red rock towers 118, Sand dunes 74, Flower hills 65, Red maple lakes 57, Blue ice 51, Giant forest 24, Golden
plains 18, Mirror flats 0; and walls steeper than 45 degrees hardly anywhere but in the first two. The way keeps to gentle ground, so heights are
looked up at and seldom stood on. The owner, the same day: "I wouldn't shoehorn in verticality where it doesn't make sense. I think your suggestions are fairly tasteful, as long as
e.g. we don't make golden plains hilly... Let's get concept art for all." So stills of these too: the lower seven with one great thing each (a rock
plateau with sand pouring over it in the dunes; a village on top of the flower hills; maple lakes at different heights joined by falls; a glacier's front and
crevasses on the ice; a gorge crossed on a fallen trunk in the giant forest; one long cliff across the golden plains, which stay level; one tall island of rock in the mirror
flats, which stay flat), and in the high five the walk itself going up.
**The tunnel and the pass: yes to both (2026-12-25, 08:33 UTC, `road-height`).** Measures and notes: `recipes/road-height.md` on the concept session's branch; one of the two on a given day. Both are on the trial page since 12:30 UTC (`items/pass-and-caves`), first versions: the pass (`pass` in `painted/newlands.ts`, "High pass", between the moor and the islands) and the tunnel (`painted/caves.ts`: floor, walls and what the roof is; `painted/cavern.ts`: the roof as a mesh; "Glowing caves", between the flooded forest and the canyon; its own light is `cave` in `climes.ts`). The ray of day over the island, toadstools as high as houses, what glows on the walls and in the lake, lamplight on the road, and rock that holds up close by are in (`painted/cavelight.ts`). Learnt: a day may hold up to 32 countries now (it was 16, and the seventeenth lost its shape near its borders).

**Climbs up and back are out (2026-12-25, on the owner's word).** They were built in all five high countries (`painted/climb.ts`, `vista/bench.ts`; switched off by `SPURS`), and the owner saw the film: "facing the back of a mountain
and the entire screen is obscured. Backtracking is boring. It's confusing and unclear why we're moving off the path. ... Maybe if a route organically had to climb/go in to a tunnel (with the underground glowing caves for example) it would look better."
So: **the road never goes back over itself, and height comes in only where the road itself must go there:** a pass from one country into the next, a tunnel through the glowing caves. The concept session draws both first. The road that
came back on itself is counted and mended (some 800 m a day became 100, `walk.mjs backs`), and the camera turns to what happens beside the way and looks down from bridges (the owner, same day; `painted/looks.ts`, `walk.mjs looks`): next for the owner to judge, on the trial day.
Open there: at walking pace, between walls, it still looks straight ahead for up to two and a half minutes.
**The walk can go over something other than the land (2026-12-25, not in staging yet):** decks (`painted/decks.ts`), lines with heights of their own that the day's road goes by. The first is a fallen trunk over a gorge of the
giant forest (`vista/gorge.ts`, found and cut across the road on every day tried). Rope bridges, branches and galleries on cliffs are to be decks too. Floating islands: a deck leads to them, and where one floats the fine land tells its top ([plan and costs](strata-islands.md)); caverns a room of their own, last.
**The owner has said yes to all twelve (2026-12-25, on the board).** They go through the same three stops as every big thing: the pictures (done), one real place, the whole world. What
the land must learn, one at a time: a long step (dunes, golden plains), water at several heights with falls (maple lakes), an upright front and cracks (ice), a gorge crossed on a trunk (giant forest), steeper
hills with a village, a rock with a stair. It begins when the one path for the day is in: both are the same piece of code. The concept session's notes for each: `recipes/heights.md` on its branch.
What is drawn already, by country, and what is missing: [the artist's list](strata-art-set.md); a new country asks for about a dozen pieces.

## Order

1. **The world** · done
2. **A living landscape** (Vista) · in progress: the land, sprites, camera
3. **Fauna** · in progress: [proposal](strata-fauna.md), agreed. F1, one herd (deer), is built, but
   in the world as watched the deer are almost never seen. Making life legible, down to rabbits,
   needs a rethink of scale, density and camera: [proposals](strata-legibility.md), waiting on the
   owner. Then the journey as a day (dawn to dusk), the cast by zone, predators and hunts, the
   party watching
4. **People and civilization**: cultures with their own styles, towns, roads and mines built and
   lost over centuries, ruins with names and reasons, expeditions with destinations. In talks since 2026-12-29: [five ways to do it](strata-peoples.md)
5. **A world that changes while you watch**: over days and weeks villages grow, forests burn and
   regrow, a mine runs dry; one idea is that each world ends at the sea and the crossing to the
   next is a voyage
6. **Wonders**: a few impossible things fed into the systems as if natural (floating skystone,
   giant skeletons exposed by erosion, living crystal, the Deep); no wizards

## Done

- **The world** (`engine/strata/world2d.ts`, the Atlas): about 100 km of land from plates, ranges,
  rifts, rivers, ice ages and salt basins; a game world's climate, so ice, forest, steppe, desert
  and jungle lie within a day's walk; 65 biomes; a new world each day, seeded by the date.
- **Vista**: that world at the wall's resolution on the GPU. A party of four walks a journey through
  its places (about 40 km, eight hours at 1x; speeds to 250x, seeks). Trees of every species the
  biomes name out to 1.45 km, ground cover to 1.4 km. A camera director (Auto, Follow, Trail, Turn)
  that keeps the party seen and glides between views. The day's land and sprites saved in the
  browser. Live on GitHub Pages (#16 to #22).
- **Sprites by the artist** (#22): bough-style trees, shrubs, grasses, flowers, cacti and rocks, each
  approved on the review page.
- **Process**: a warm test harness with checks for each kind of bug found (pops, blinks, the camera
  in the land, pause, cuts, clutter), a tester agent for obvious defects, and the rules in
  `CLAUDE.md`.

## Now: concept art

The owner is not satisfied with the art: the Vista views work (verticality, several biomes in one
view), the sprites and the flat, same-y forests do not. Before more engine work, concept stills and
videos in several styles, then a choice: [plan](strata-concept-art.md), approved. The valley view
is fine-ish; the flat spruce wood was rejected (2026-12-21: too many trees, one kind, nothing going
on). Decided the same day: combine four answers, namely far fewer and more varied trees, land that is
never flat for long, landmarks, and living things to come across. All four stand in one land on the
stage (`tools/strata-lab/concept/stage/scenes/one-wood.ts`); the owner likes them. No faces, nothing
cutesy. A fishing village is drawn (`scenes/fishing-village.ts`): fine for now, a bit too much going on.
A city under a floating rock is drawn (`scenes/city.ts`): an interesting idea, but the owner meant a city
one can walk inside, so a street in it is drawn too (`scenes/city-street.ts`).

**The style is painted** (the owner, 2026-12-22, on the thunderstorm film, `scenes/storm.ts`: "looks great"). They asked for smears on
what moves, like watercolour and a little surreal, and chose: what runs is pulled out of shape and its ends run wet. Painted also runs live
([numbers](strata-concept-art.md)). Films are made on a machine with a graphics card in the owner's Google Cloud
([how](../tools/render-machine/README.md)). Since 2026-12-24 films need no card: GitHub lends
this public repository up to 20 machines at once (`tools/render-machine/github/film.sh`; 20 s in some 6 minutes). A card is still wanted for speed at the wall's size
and a look on a real driver, and seldom to be had.

**What to aim for** (the owner, 2026-12-24): "Elden Ring... the biomes are so distinct there, there's so much happening in every frame, it's beautiful and there's a lot of verticality.
We don't have to copy Elden Ring (it's tone is much darker after all and the art style is completely different)". So: distinct countries, much going on in every frame, high and low in every
view; not its dark tone, not its style. And floating islands, each unlike the next, with houses and other things on them, joined by bridges, that the walk can get on to and off again.

**Since 2026-12-23: [twelve countries](strata-countries.md)** in place of 65 biomes, each with a shape of land, a ground, a light and living things
of its own (dunes, red rock towers, rice terraces, fire land...), after the owner found the page nothing but grass and trees and its biomes hard to
tell apart. In `main` (#34, "This looks much better"; and on 2026-12-24 all that follows here): all twelve in every day's walk, in an order that makes sense (nothing hot near
the ice), wide borders, bushes that stay in sight, oases, clear ice and northern lights, ships, ruins and camps in the dunes and on the ice, and people and animals mirrored in the water they stand in. **Loading is too slow** (the owner), "annoying when seeking": answered (days' worlds beside the page, the next place laid beforehand; the owner, 2026-12-24: "Wait is fine"). A jump waits until all that can be seen from there has its place, whichever way one turns (on `claude/strata-speed`; it had waited only for what was in view, and woods came two seconds late). Since then the day can be sought along by a bar with steps of 100 m and 1 km, the space bar walks and stands still, and "Stop all" leaves the machine alone.
**Open, from the owner's next two films of that version (2026-12-24, evening; circled on the board under "What we see in your two new recordings"):** (1) maple lakes, 12.4 km, 30x, from above: trees near the camera change from soft lumps
to jagged leaves within a second, and the shadow under them with them; (2) the same on the rice terraces, 34.5 km, 17:50 (the owner, of the shapes that slide over the ground there: the birds', "probably fine"); (the maples: calmer since 25 December, and again on the 29th; what is left is in [`BUGS.md`](../tools/strata-lab/vista/BUGS.md)); (3) rice water hangs over the
edge of the steps far off, and a near pool ends in a smooth lip over the grass. The next batch gathers in `vista-staging` (59ea265: birds on the ground, natural shores, a way round walls, a camera that glides).
**The shadows that popped (2026-12-24, both of the owner's films): found, mended, approved and in `main` (b609091, 2026-12-24).** The far shadows of trees were drawn a piece a frame through a
camera that the shadows of animals and people moved in between (`air.ts`, since 86da7f6, not in `main`). Every check of ours had the animals off. Mended with it: villages and floating rocks that jumped away when the
origin moved while something was being built (in `main` too), woods and grass that came late after a jump, trees by old numbers when new land came in, rocks that changed their shape at 330 m. The general test
(`painted/tester/`) finds both films unaided and is the gate for every batch, with the fixed list `painted/gate.txt`. For the batch after it: the approved ground birds, flat shores, a softer edge of the sharp shadows
(both on `claude/strata-seamless`, the edge not yet timed on the laptop), and lakes that end where the ground has come up to them (there too; before the 27th, whose maple lake ended in a wall). **One walk for the whole day** (the same kilometre is the same place, wherever one comes from) has the owner's yes (2026-12-25) and comes with this batch: one road through the day with what is built along it, found once and kept in the day's file (`road.ts`).

**In `main`: shadows of everything, however far** (the owner: "only rendered for objects within some certain radius"): as dark far off as near by now, drawn for a third to two thirds of the triangles since #44. **Nothing may pop** (the owner, 2026-12-24: "it needs to be seamless"): a second programmer sees to that on `claude/strata-seamless`, by `walk.mjs astray`, `onward` and `company`; done there, animals' and people's shadows as far off as they are seen, and their reflections wherever the water shows them. With them there: sand that streams along the ground in place of the flying spots; without the ship in the desert, the stone hand and the ice arch, spires and fall ("weird", the owner to the artist); a white bear, musk oxen and snow houses on the ice, a caravan in single file and oryx in the dunes, camels at rest and tea by the desert camp, a dog team and somebody with a sled crossing the ice, others cutting snow and fishing (all the artist's). On the branch since: a mountain hamlet of timber houses for the High peaks (the artist's). The timber houses, and a well in every village, wait behind a switch (`WAITING` in `sites.ts`) for the owner's yes to their pictures. There too since 07:40: a few big thickets on the golden plains in place of scattered bushes (the owner's choice), and **water that lies level**: two thirds of all lakes and films lay on a slope, so nothing could be mirrored rightly in them. Next: beasts at rest among the herds, and birds that sit on the ground before they fly (the concept session's, waiting for the owner's yes).
The coming days' worlds lie beside the page now (#37: 0.4 s where it was 12); next, a picture as soon as the land is there, on a jump too. Next: something always going on, then a big moment for each country.

**Now: [Vista in paint](strata-painted-vista.md)**, seven stages from one real place to the live page. The owner said yes to
stage 1 (2026-12-22). It is up, and so is half of stage 2: the page now walks the day's way without a loading stop. The artist has
turned from sprites to 3D models ([models](../tools/strata-lab/concept/models/README.md)): 22 kinds of tree, 28 of shrub, the rocks
(the owner: "plants and rocks seem fine"), flowers, reeds and dead wood are on the page. Ten grazing animals walk, run, graze and look
up; the owner has passed bison, gazelle, wildebeest and zebra ("look fine"). Since the night of 2026-12-23 all ten live in herds on the test page, with foxes,
hares, boar, travellers, hamlets for every climate and the artist's things of particular countries (cacti to seracs, ground cover from spinifex to lotus), large animals and wading birds, wild horses, windmills and water mills, each country with a light and a ground of its own: the owner picks what stays. Trees near by have finer leaves, and a close version for the few one walks right by (made by the artist; not on the page yet). A session of its own looks after speed. Concept art has a session of its own since 2026-12-22
([its brief](../tools/strata-lab/concept/HANDOVER.md)). The [render machine](../tools/render-machine/README.md)
has one too since 2026-12-23: a card that is there when it is wanted is what testing waits for. Sprite work is parked,
and most of the engine items below go away with the sprites; the ones about the land and the camera carry over.

## Before that: finishing the landscape

**Sprites** (the owner and the artist):

- **Close up, sprites look coarse.** Anything nearer than its biggest drawing is blown up in big
  blocks. Near trees drawn at their real size is prototyped (`fineNear`, off), waiting on a verdict.
- **Nothing moves but the party.** No wind in trees or grass.
- **Forests look same-y and boring.** The same few drawings repeat, and stands are too even.
- **Waiting on verdicts:** the round 7 cards (ten bush species, five kinds of stone); kinds not yet
  live (cypress, juniper, poplar, fan palm, Joshua tree, moss, cushion, heather, cup, stone, slab);
  the willow's darker strands.

**Engine** (the lead), worst first; each is in `BUGS.md` with sightings:

1. **Views into the land**: many views are mostly a slope a few metres off, with little or no sky.
2. **The far distance**: ground cover stops on a visible line at 1.4 km; far ground breaks into
   rectangles; far hills sometimes flatten into streaks.
3. **The ground**: hard or stair-stepped edges between ground types, plaid on steep slopes, cover
   fraying down cliffs, flat untextured patches, river water above the land beside it.
4. **The party seen**: hidden from every spot in thick woods; drawn as pale ghosts behind things
   (keep or drop: the owner's call).
5. **Running unattended**: the page picks the day's world once, at load, so it shows yesterday's
   until reloaded; nothing recovers a lost GPU context; never run for a whole day.
6. **Speed on the mini PC**: never measured (not bought yet). **Next goal of its own, after the current set of changes** (the owner, 2026-12-30: "If we make significant optimizations we can use weaker hardware for the final artwork"; card `half-the-cost`, with the flame graph): **a third less work for the graphics card.**
   *Measured 2026-12-30* on their laptop (RTX 3060), a 4K wall's size, twelve places, 1x, by the card's own clock (`tester/profile.js`, `without.js`, `flame.py`): the card 11.6 ms a picture on the mean, 9.2 to 14.9; the page's own work 6.9 beside it (at the same time: the 15 to 23 told before had the two one after the other). Shapes 5.4, brush strokes 3.2, shadows 1.4, air and finish 0.8, made ready 0.8. A quarter of the points saves a quarter only: trees, shrubs, animals and shadows hang on their triangles.
   *Unseen:* the ground of the sea cliffs (4.4 ms, elsewhere some 1.2; cause not found), the caves' lamplight at half the size (2.7 of 10.9 ms), the three plainer in shadows and in the smear's drawing (some 3 %), what hardly moves left out of that drawing (3 % at most). *Tradeoffs, the owner's to judge:* edges smoothed twofold (7 %; not at all 16 %), plainer trees from nearer by (5 %), the last strokes on 1080 lines (4 %, reckoned), the scene at three quarters of its width (14 %, reckoned). *The large one:* fewer triangles where they are smaller than a stroke (a quarter, guessed). *Nothing in it:* wind map, choice of grass, far shadows every other picture; WebGPU helps the processor, which is not what is short.
   The third stands on a rough guess that a Radeon 780M has a third of that laptop's speed; and that card took a third longer for the same work once it was warm. The concept street is timed on a cloud graphics card,
   with what to optimize ([numbers](strata-concept-art.md)): ink and painted both run at 45 to 67 frames a second on four screens there.
   On a phone the painted page must show what a wall shows (the owner's rule), so there only what cannot be seen at its size is left out: about half its triangles, so far. Timed there on 27 December in ten countries: 55 ms a picture at first, 160 to 380 once the phone has slowed itself down (after any hard work, the loading too, and for good); so each picture and the loading are being made to ask less of it. The ground painted once for each point takes a fifth off there (218 to 168 ms on average in ten countries); walking, it draws some 10 pictures a second, where 30 is the aim.
7. **Smaller**: the last frame held 2 to 3 s after a seek.

## From the original vision, not decided

The first vision (below) was a side-on cross-section. Vista replaced that with a walk across the
land seen in perspective. These parts of it are open; keep or drop:

- Caves and the world underground (half of the cross-section)
- Materials you can watch: fire spreading, water flowing, collapse (Noita-style)
- Weather and seasons (day and night are now part of fauna)
- A party that plays a real game: climbing, digging, ropes and bridges, failure and legacy
- The four screens as four shots at big moments, like comic panels
- Title cards naming places and chapters
- Rarity tiers: something new every hour, evening, week and few months

## Decisions waiting on the owner

- **The rice terraces' edges (begun 2026-12-25).** The owner on the repair of the hanging water: "still needs more work"; water on narrow steps too, a nicer passage from water to land, "might be worth working with an artist". The concept session draws the edge with its measures first; built
  it is as a line of its own, exactly where a step ends, not cut out of the 2 m grid (Details; feasible, the steps need not grow). The first repair (8e9f5f8) does not go in as it is.
- **The storm:** "the sped up version here isn't too bad ... but make it slower", and animals run away from it, not along with it. The film in between (104 s) got the yes at 08:47 UTC: the concept artist builds it into the page.

- The artist's open cards and `fineNear` (above)
- The party as pale ghosts: keep or drop
- In woods, how long the camera may hold a view with the party hidden: 48 s (now), 24 s, or none

## Earlier documents

This replaces them; they are kept for the reasoning:
[Strata: an ideal Terrarium](https://claude.ai/artifact/7XrbsjTcqLwUeFMAuT27vs) (the vision),
[Strata: foundations and stage 1](https://claude.ai/artifact/2jeJeqjdnrugy1nooTLLpn) (hardware,
budget, the first plan), and the Strata sections once in [`backlog.md`](backlog.md).

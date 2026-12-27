# The painted page

Vista in paint ([roadmap](../../../docs/strata-painted-vista.md)), stages 1 and 2: the day's real land, painted, live. It opens at one of the
day's best places, to look around in; **Walk** follows the day's way from there. It replaces nothing yet: the live page is still
[Vista](../vista/).

| | |
| --- | --- |
| `survey.ts` | looks the land over by arithmetic: which places have a view, and where a scene could be staged (`../concept/views.ts` prints a day's) |
| `worker.ts` | off to the side: the world and its land (Vista's own code), its places, the grids round a place, the trees' shapes |
| `ground.ts` | the land, drawn from Vista's three grids: patches finer near the camera, what the ground is, water. `READ` is how any shader asks the land its height and kind |
| `air.ts` | sky, sun through passing clouds, the long shadows of hills and woods, and the step from the drawn scene to the picture the brushes start from. The looks are in `day.ts`. At dawn, from high over low land, a sea of cloud lies in it (`CLOUDSEA`; `sea` in `main.ts` says when) |
| `cavelight.ts` | the light in the glowing caves: a ray of day through the hole in the roof, toadstools, lamps, points and seams in the rock, what shines in the lake. Laid over the finished picture by how far off each point is (`Develop` in `air.ts`), so it lights rock, water and people alike and costs nothing where there is no cave. Check: `sums/caps.ts` (no toadstool stuck in the rock) |
| `day.ts` | the day's light: what each hour looks like, which weather passes when (the day's seed), from first light to dusk along the walk |
| `plants.ts` | the wood (each tree in one of three versions by distance, dissolving from one to the next, leaning with the wind), the leaves it lets go, and the grass (placed by the graphics card on the world's own cells) |
| `low.ts` | shrubs and rocks: which grow or lie where, by the world's rules (its biomes' bushes, its bedrock). Each species in patches of its own, rocks in small groups |
| `life.ts` | birds: streams, skeins, circling birds of prey, finches out of the grass. Which come, and how often, stands in one table by country (`LIVES`); over the dunes, the salt, the ash and the ice none do. A flock is sent only where its whole way lies over land it lives in (`walk.mjs skies` checks both) |
| `herds.ts` | which animals live where, where along the way they stand and what they do when we come; travellers on the way. New kinds go into its tables |
| `herd.ts` | how a herd lives, as arithmetic: every animal one unbroken plan of grazing, looking, walking, running |
| `poses.ts`, `beasts.ts` | the artist's animals and walkers in all their poses, packed by the worker; and drawn, every kind by one shader |
| `sites.ts`, `works.ts` | hamlets, lone houses, wayside things and floating rocks: chosen by country and stood on the land by the worker; brought in, lit and given smoke by the page |
| `road.ts` | **the day's road**: the one way through the day in full detail, the lanes to it from the day's chosen places, and what is built along it (`plots`) |
| `glide.ts` | how high the camera goes on the walk: it looks some seconds ahead and climbs betimes and evenly, never nearer to the land than if it followed it; and the line the eye takes in the bends (`cut`) |
| `roofs.ts` | **rock over the way** (the tunnel of the glowing caves, the canyon's town): how high the eye may go there. It comes down gently before such a roof (for longer at 30x), stays 2 to 4 m under the lowest of the rock near by, and goes up again behind it, whatever took it up: the view that rises by itself, one's own hand, a jump. `walk.mjs roofs` holds it against the rock's own mesh; a new roof has to be named in both |
| `newlands.ts`, `marks.ts` | **new countries on trial** (2026-12-25): shapes told by the way (metres into the land, metres to the side), by the concept session; and what stands in them at one place only (castle, ring, arch, stair). Which day shows them: `regions.ts` `TRIAL`, with `LANDS=new` before any script |
| `climb.ts` | **the way up**: once in each high country (`HIGH`: five, some four a day have a place worth it) the walk leaves its way for a place high over it. Found by arithmetic when the day's file is made (`worlds.mjs`), kept with the land (`LandData.climb`); `../vista/bench.ts` cuts the path into the slope, `road.ts` (`over`) leads the road along it, and `main.ts` (`climbing`) goes slower there and looks out over the land. By numbers: `sums/climbs.ts` (how steep, how jagged), `sums/plan.ts` (a map of it) |
| `eased.ts` | **no wall under the road**: where the day's road, once it is known, is steeper than anybody walks (0.66 up for each metre) and there was no way round, the land is eased under it: cut back above and filled below, half of each, to 0.45, by water only cut, over a stream of lava a dry way. Once, when the day's file is made (`worlds.mjs`), kept with the land (`LandData.eased`), cut by `../vista/bench.ts` as the climbs. No road moves. Check: `walk.mjs steep` |
| `decks.ts` | **what one walks on that is not the land**: a trunk over a gorge; later bridges, branches, galleries. A deck is a line with heights of its own that the day's road goes by for a stretch; when the day's file is made (which keeps it) `gorge` in `road.ts` finds where the road can have one, `../vista/gorge.ts` cuts it, `crossing` leads the road straight over the trunk, and `site` builds that; `lookout` leads it over the canyon's rope bridge (which stands there anyway, `marks.ts`) to a rock that stands by itself, round the stones there and back over the same bridge: two decks on one line, told apart by the metre. It is asked for by the metre of the road (`footing`), not by the place alone: at 30x the eye comes up to 20 m beside the way. Eye, look ahead, pace uphill and the middle of the sharp shadows ask it, people by where they stand (`treads`); all else lives on the land. On it one goes slower (`goes`), the eye closer behind (`comes`), and it does not rise over the trees. `walk.mjs decks` checks it |
| `island.ts`, `../vista/aloft.ts` | **floating islands one walks on** (`docs/strata-islands.md`): a country says where their edges run and how high the ground is on them. Whoever asks the land within `onTop` is told their tops (the fine land, what grows, houses), everybody else what lies below. `island.ts` makes the body: the artist's rock and a plain top; near by the ground's own shader paints the top (`ground.ts`, `crown`) |
| `groves.ts` | the trees on floating islands, by the kind of each; found once for an island, so that every laying of the land has the same |
| `sums/` | arithmetic on a day, in Node: `opened.ts` opens one from its file **on the very land the page stands on** (the countries' shapes are easily forgotten, and then all is wrong without saying so: use it), `roads.ts` counts what is built and judges the lanes; `glides.ts` flies whole days, `through.ts` names what one passes under or beside, by circles; `touch.ts` (`walk.mjs touch`) measures by the meshes themselves whether anybody, or the eye, goes through it. `steep.ts` (`walk.mjs steep`) looks for walls on the road, up or down which people would go as in a lift. `dry.ts` asks every 2 m whether the day's road is dry where it goes through the rice, how wide and high its bank is and how steep it climbs there (on the mirror flats one wades on purpose). `madeDays` in `opened.ts` makes the days asked for. `walk.mjs sameland` holds it against the page |
| `lands.ts` | what grows and stands in particular countries (cacti, hoodoos, bamboo, mangroves, seracs...), and which woods have turned |
| `floors.ts` | the ground of each biome besides its grass: two kinds of patches |
| `rims.ts`, `edges.ts` | the edges of the rice's fields near us: a band of ground laid along the line where the water ends, made by the workers, eight squares to a job and after the land itself (`rims.ts`), kept and drawn as far as 96 m (`edges.ts`), by a program of their own: they end at a line across them and throw points away (`discard`), and whatever may do that is painted by a phone's chip also where it is hidden. **So no `discard` in the ground's own program** |
| `climes.ts` | the light of each climate, mixed into the hour's |
| `warm.mjs` | the page kept open for questions (`open`, `do FILE.js`): an answer in seconds. `walk.mjs ask --js=FILE` puts the same question once, and on the owner's laptop by the render desk |
| `bench.mjs` | what a point of land costs, and a fingerprint of it, to tell whether a faster way still makes the same land (`--root=` another tree) |
| `mirror.ts` | people and animals upside down in the film of water they stand in (salt flats, paddies), turned over at the level of the water they are seen in, whether they stand in it or on the shore beyond |
| `motes.ts` | what is in the air near us: snow, dust, seeds, fireflies, rain |
| `show.ts` | "Show me" on the test page: where along the day a kind of animal, building, wonder or country can be looked at, and from where. `walk.mjs show --of=Elephants,Bridge` puts any of them on a sheet, `film --show=Elephants` films one |
| `horizon.ts` | what hides what: how high the land stands each way we look, so that what is behind a hill is left out |
| `gusts.ts` | the wind round us, worked out once a frame on a map, which every blade and leaf then reads |
| `trees.ts` | the artist's trees, shrubs and rocks (`../concept/models/painted-*.ts`), made ready for the card |
| `main.ts`, `page.html` | going to places, looking round, the loop, which draws smaller when a frame takes too long |
| `cards.ts` | on a phone (`lite`), trees and low things far off as flat pictures of themselves, taken from all round when a kind is first seen far off, with their depths, and lit like the rest |
| `passes.ts` | what each step of a frame costs (25 or so pictures, drawn one from another), each done many times over: so on any device, for few let a page read the card's own clock. **Test speed** and `walk.mjs passes` use it |
| `check.mjs` | from outside: draw places to look at, or `--time` it |
| `walk.mjs` | does the walk go on without a hitch? `astray` (is any shadow on the ground that nothing throws, or is one missing: see below), `own` (does anything jump in the walker's own view; at `--w=1920 --h=980`, on the laptop: 480 wide, where it runs on GitHub's machines with `--long`, one point that flips counts as a square), `kinds` (is the same ground shaded alike by the sharp shadows and by both far pictures), `plots` (do all trees stay where they are when a village comes just as new land came in), `nearing` (one tree or bush after another, held still while one comes nearer: does it or its shadow go over in a step), `behind` (walking on or going up, does anything come late from behind a hill, or for want of its shape), `company` (do a herd's shadows and its reflection stay with it, from far off to near by), `way` (camera, turning, views, land always there; nothing drawn), `seams` (the picture across a change of land or origin), `pops` (trees changing version, and which one shows if it does), `hidden` (is what is left out for being behind a hill hidden indeed), `land` (is all of the land drawn, and exactly enough, on a wall too), `light` (does the day change without a jump), `birds` (each habit at three moments, and clear of the land), `grass` (grass growing in, and whether a meadow is as light as its ground), `film` (a short film of the page), `time` (every frame of a real minute), `parts` (what each part of a frame costs), `passes` (what each step of drawing it costs), `same` (does a cheaper way draw the same picture, and flicker no more; is a phone's picture still the wall's), `triangles` (how many a phone draws, and in what, against a budget), `blanks` (is every far tree there in every frame, while a phone takes its picture), `versions` (is a tree seen to change over, as it comes nearer or as we go round it), `late` (which frames take the processor long, and in what), `test` (the page's own speed test), `look` (pictures along the way) |
| `pack.ts`, `worlds.mjs`, `code.mjs` | the coming days' worlds, made beforehand and packed small, to lie beside the page (**Loading**) |
| `load.mjs` | how long getting ready takes, and in what: in Node (`node --cpu-prof load.mjs`), or the page as a visitor opens it (`--page --worlds=DIR --budget`) |
| `seek.ts` | the day as a bar under the picture: its countries, where we are, and wherever one lets go one is taken |
| `recorder.ts` | "Mark a problem": the last twelve seconds, kept all the time, looked at again and sent |
| `sizer.ts`, `sizer.mjs` | how large the picture is drawn where thirty frames a second cannot be held at full size: one size, looked for and kept; and made-up machines to see that it is |
| `limits.mjs` | will every graphics chip take the page's drawing programs? A pixel may read 16 textures (Direct3D, so every browser on Windows); our own machines allow 32 and never complain. Run it after anything that adds a texture; half a minute |
| `torn.ts` | does a tree tear as one version becomes the next (wood drawn out from limb to limb, a sheet across the crown)? Arithmetic, 20 s; run it when the artist sends new trees |
| `tints.ts` | does a petal turn into a green leaf as one version of a plant becomes the next, shrink to a sliver on its way, or fly across to another leaf? Arithmetic, 15 s; run it when the artist sends new plants |
| `shades.ts` | how much of a tree's shadow is another when another of its versions throws it, which is what happens where the sharp shadows end? Arithmetic, 20 s (`--all`: every kind, and the other handovers); run it when the artist sends new trees, or when the versions are touched: a kind far above a third is one to look at |
| `ford.ts` | does any animal of a herd get into the water, startled every way beside a river? Arithmetic, 4 s; run it after any change to `herd.ts` |
| `visit.mjs` | the page as a visitor has it, phone and wide: every button, dragging, errors |

The brushes, the wind and what flows come from [the stage](../concept/stage/), which belongs to the concept art session: import, do not edit.

```sh
node tools/strata-lab/painted/check.mjs OUT --seed=20261223 --place=1,7 [--weather=fair] [--az=40]     # about 35 s here, 11 a place more
node tools/strata-lab/painted/build.mjs OUT.html --standalone                                          # to open in a browser
node tools/strata-lab/painted/walk.mjs way --seed=20261222 --place=0 --km=5                             # about a minute
tools/render-machine/card.sh do NAME - tools/strata-lab/painted/walk.mjs time --w=3840 --h=2160        # every frame, on the card
```

**How the land keeps up.** The fine grid (2 m, 4 km across) is laid anew every 400 m or so, the middle one (16 m, 32 km) every 5 km: behind
what is being drawn, by one worker while there is plenty of land round us (two of them took the processor from the drawing on a machine with four), by half of them when it runs short; short jobs, a hamlet or an animal's shape, go before it, a third of a band to the card each frame, then the hills' shadows on it in strips, and only when it
is whole does the page change over. The origin of the scene comes along when we are 1.2 km from it; whatever hangs on world places (gusts,
cloud shadows, grass, the grain of the brushwork) is told where the origin is, in `AIR.here` or `LAND.world`, so nothing jumps. Anything new
that uses a place in the scene as a seed or a phase has to do the same: `walk.mjs seams` finds out (also with something being built while the origin moves: whoever waits for a worker and then places things has to ask where the origin is *then*). What was chosen to be drawn moves with the origin at once
(`Wood.from`), and serves on after new land has come in until it is chosen anew, a little a frame (`walk.mjs late` says which frames take the processor long).

**The head** looks along the way, and leans up to 60 degrees to the side with more to see (`weigh`, by the survey's own scores), at most every 9 s.
A drag turns it from there; 5 s after the last one it goes back.

**Nothing heavy on the page's own thread.** How coarsely the far land may be drawn (`farther` in `wade.ts`) was reckoned there when that land was laid in full, some nine seconds after the first picture: everything stood still for 130 to 330 ms on the owner's laptop. A worker does it now, to the same numbers. `walk.mjs stalls` names what holds the page up. It also says whether anything built is made more than once: what is planned along the road is made and let go of by one rule (`stands` in `road.ts`). They were two, and on the lane from a place to the road they contradicted each other: 34.4 km on 20261224 made one building 38 times in a minute, and all far shadows with it. `--profile` (with `late`, `behind`, `ask`) says which functions take the processor's time.

**Water** in the fine grid is a level surface over its bed; how deep it is comes in the normals' third channel (`wade.ts`).

**Grass** has no edges that walk along with us: every tuft has its own distance to come up at, in the colour of its ground, and the ground is lit and
coloured as the meadow on it is, so that where the blades begin does not show. `walk.mjs grass` says how much of the picture changes in a second as it grows (4% at most), `ring.js` how much lighter a meadow is with its blades than without, by distance (within 1% on the mean of five meadows).

**The land's shape** is drawn as coarsely as it can be without being out by more than 1.3 pixels (`Grids.off`; the workers work out how wrong
each square would be; `walk.mjs land` works it out again from the heights for every patch drawn). By distance alone a wall wanted 2,500 patches, and far mountains fell off the end of the list.

**What is not drawn** (a phone stuttered on 8.3M triangles a frame; it is now 3.7M there, for the same picture): squares of land, trees and low things
behind us or behind a hill (`horizon.ts`, asked again after 7 m on foot or 2 m up); tufts that would not be up yet at their distance; and into the sun's
square of sharp shadows only what stands in it as the sun sees it, wherever its shadow falls. The far woods' shadows are drawn anew after 45 m; animals' and people's, in a third row of the same picture, every frame (`figure` in `air.ts`), and only where there are any: until they were, a herd had no shadow before it came into the sharp ones' square. Land is drawn after what stands on it, the sky last. A shadow dissolves with its tree: until it did, shadows came and
went at once. The grid of the sharp ones goes on in whole steps from where it lay last (`GRID` in `air.ts`), and the grain a shadow dissolves in lies still on the land. What stands where something is
being built dissolves over 2.5 s before it is off the lists (`leave` in `plants.ts`). Of what we walk right by only so much dissolves as is within 1.5 m of the eye, point by point. Where the view is turned quickly all is chosen anew
in that very frame (`swift`; `walk.mjs turns`). What is built in sight of a place we come to is waited for, 1.5 s at most, and is there when the picture is.

**Speed.** The loop holds 30 a second. It draws smaller if a frame takes too long, never tries again what was too much, and remembers on that device what suited it.
**Test speed** on the page walks for 14 s, then times a frame without each of its parts, and each step of it by itself (about two minutes on a phone; what it has is saved before the steps, too); it keeps the times, sizes, place, number of cores and the graphics chip's name in the
page's database (`tests`). Every shader is made while the page loads: `warmed` in `main.ts` draws once everything that may come into view, so
a new thing with its own material has to be added there.

**The storm** is drawn as whole pictures, a strip a frame, behind what is shown, and what is shown goes over from one to the next a little every frame (`Thunder` in `air.ts`). Shown strip by
strip as it was drawn, it went in steps, four a second. `walk.mjs clouds` says whether the sky moves evenly. Lightning lies in a picture of its own. A wall-sized screen shows its points where they
are read as they are: the picture is as fine as the card has time for (640 to 1600 points), and is read through a smooth curve (`soft`).

**Versions** (`plants.ts`): a tree, shrub or rock has three, made by the artist, and they are different things to look at. So each becomes the next one as it goes further off (`towards` in `trees.ts`): for
each triangle of the next one's leaves a leaf near it, and of its colour, grows into just that, all other leaves dwindle, trunks and rocks come to lie on its surface, and normals, colours and wind go with them. When the next
takes over it is the same shape. `walk.mjs versions` draws a row of them with nothing but those distances changing and says how much of what is seen changes at each step; `--still` leaves the becoming
out (the change-over then shows: 9 to 15% in a step, against 2 to 3). While the page is made ready it times a frame: a fast card gets the finer versions from up to 1.6 times as far off. That is settled
once, before anything is shown: changed on the way, every tree would change at once.

**Countries.** A biome is told from another by six things, each in a table of its own: its light (`climes.ts`), its ground (`floors.ts`), what grows only there and whether its trees have turned (`lands.ts`), its
animals (`herds.ts`), its houses, with who works there and what they keep (`sites.ts`: `folk`, `flocks`), and what is in its air (`motes.ts`). To add one thing to one country is a line in one of them. `walk.mjs book` puts a whole day on one sheet; `herds`, `sites`, `streams`
(walks to the next stream, over its bridge and on) and `storm` show those. `&without=herds,works,climes,floors,motes` leaves some out, and `build.mjs --test` makes a page with a switch for each.

**The day's way** is 40 km of the world's journey (some 250 km), planned so that it passes through all twelve countries in an order that makes sense: `choose` in `regions.ts`, told in [`strata-countries.md`](../../../docs/strata-countries.md)
(`&from=0` for the journey's beginning). To change what may lie where: `BESIDE`, `WARMTH`, `LIES` there; then `parts.ts` and `ways.ts` on three days.

**How far off a tree is simplified goes by its height** (`tallness` in `plants.ts`): a giant of 60 m became a few cones on a pole 70 m from us, its leaves shrinking away in the air beside it, which was seen as leaves
that never stopped falling. Far off a trunk is drawn no thinner than a brush would: crowns floated over the lakes.

**Where one thing gives way to another**, and what is then another in the picture (20261224; what a row says is to be measured again when its two sides are touched, and at detail 2.4, as on the owner's laptop: `walk.mjs` opens so):

| what gives way | where | what changes | says |
|---|---|---|---|
| sharp shadows to the nearer far picture | 106 to 137 m ahead, 48 to 79 m aside | of the ground, were it to change all at once: giant forest 10 to 11%, maple lakes 1.3%, rice terraces 0.1% (11.6, 1.5 and 0.1% while they gave way over 15 m). (Here stood 3.6, 0.7 and 0.1%: that is at detail 1, where the trees at the edge are of their middle version already) Since the evening of 2026-12-24 one version throws both and they no longer lie on each other: with the camera still and only this strip moved, more than 45 of 765 is another in 0.07% of a picture of the rice (0.41 before) and 0.08% of one of the maples (0.27) | `kinds` |
| the same, for who goes on over it | 12 to 150 m ahead, at 30x from 30 m up | of the ground as large as it is in the walker's picture, by over 11 of 255 within a third of a second: giant forest 0.1%, all of it beyond 90 m (1.6% of what lies beyond 120 m; 0.8% since they give way over 31 m and not 15) | `floor` |
| the nearer far picture to the further | 336 to 361 m ahead | 0.0% at all three (up to 2.1% that morning) | `kinds` |
| the further one to none | from 0.7 of its half width | pales; it ended at a line | |
| a new take of either | every 24 and 45 m | under 0.3 of 255 from one frame to the next, at 30x | |
| a crown's own shade, where the sharp shadows end | as above | birch 0.5%, maple 0.7% of its picture | |
| a tree's versions, for who goes on toward them | the nearest turns into the middle one from 12 to 66 m (at detail 2.4 from 47 to 159), that into the last from 122 to 239 m, times the detail | painted, at 30x, of the picture held still in a third of a second: maple lakes from 35 m up, detail 1: 1.34% (1.72% while the middle one began at 78 m: smooth shields that broke up into leaves), 0.2% of it not theirs; giant forest on foot 2.05% (2.43). At 2.4: 0.50% (0.50) and 1.65% (1.70) | `still --painted` |
| a tree's versions | 72 and 260 m, times the detail | a step of 5% nearer: at most 5.0% and 5.8% of what is seen | `versions` |
| what stands low: its versions | 26 m (80 m on a phone) | at most 5.4% (0.6%) | `versions` |
| what stands low: its end | 147 to 490 m, by its height | dissolves; at 30x over 1 to 3 s, 10 to 17 points wide | |
| a house's finer version to the plain one | 330 m, and as much further as a thing is larger | a hamlet 230 points by 22 of 255 at most, boats 43 points. A floating rock keeps the finer one for good: it changed 12,000 by 136 while it went by the houses' rule | |
| lists chosen anew, what comes from behind a hill or for want of its shape | every few metres | nothing late, gone or in the wrong place | `stays`, `behind`, `lacks`, `plots` |
| land only sketched to land laid in full | some seconds after a jump | 0.00 of 255 | `first`, `mended` |
| animals' and people's shadows from one kind to the next | 0.6 of the sharp square | as dark from 250 to 60 m, within a third | `company` |

**What a handover costs on the way there.** A change can be made smaller at its edge by letting it begin sooner, and it is then nearer to us and larger in the picture. 089fa3d let a tree's sharp shadow turn into its next version's
between 40 and 88 m: 11.6% at the edge became 3.2%, and the floor of the giant forest changed before our feet, 1.5% of it within a third of a second, 3.8% at worst, for 0.1% without. The tester's eye found it; it was taken out the same day. Turning by
where a shadow falls and not where its tree stands is no better (1.0% for 0.2%, at detail 1.6). So ask both: `kinds` at the edge, `floor` (`floor.mjs`: the ground from high above under the walker's own shadows) on the way.

**Shadows of nothing** (`astray.mjs`). On 2026-12-24 the owner filmed shadows that came and went by themselves, and five of us looked a day for it, each with a guess of what it was. A check without a guess found it in minutes: the
ground as the page shades it, against the same ground with all shadows taken afresh at that moment. `walk.mjs astray --go="Red maple lakes;Red maple lakes;10.7km;+160"` goes there by "Show me", by the bar and by a step, as people do;
`--draw=K --n=4` draws journeys at random, and `--part=I --of=N` shares them out. It names what throws a shadow and says so if nothing stands there. Two things had hidden the fault from every other check: **they switch the animals
off**, so that nothing moves in the picture, and **`?hold` makes every shape and all of the land before one looks**. For anything that comes, goes or changes, leave the animals on and go the page's own way (`"--with=&sketch" --patient`).
The fault itself: whatever is drawn a piece a frame must share nothing with what is drawn in between. The woods' far shadows shared their camera with the animals'.

**What stands low in tall grass** was grown over as one came near, which looked like bushes vanishing: the grass is now kept lower round it (`lee` in `plants.ts`). `walk.mjs nearing` walks up to single bushes; `dull --at=0.3 --km=3 --out=X` walks a stretch and says how much of it has something in view, with a picture of each great thing as a walker sees it; `stays` watches that nothing in
the picture leaves the lists of what is drawn, at 1x, 6x and 30x; `grass --at=4.3` tells whether one sees the grass itself come up.

**What comes on to the page while it runs** must not wait for the page to run: nothing steps while a place is being made ready (a jump to another place once hung for that). `visit.mjs` jumps.

**The picture's size** is changed at the beginning of a frame, never after one has been drawn: that wipes the canvas, and an empty, dark picture was shown for a moment.

**Where it has been seen** (2026-12-23): on the owner's phone (Adreno 640) at 18 frames a second, and on their Windows laptop, whose browser used the built-in Intel chip and not its RTX 3060, also
at 18, without the ground: that read 18 textures. It reads 15 now, of the 16 there are, and is drawn there (RTX 3060: 30 a second, a frame takes 5 to 16 ms). The page says so when a chip refuses something, and **Test speed** keeps the chip's limits and what it refused. A change for one
machine goes on a test page of its own first, not on the preview.

**On a wall** the scene is drawn 1920 across, as large as the brushwork, and the last strokes, the finish and the steadying on 1440 lines at most (`laid`; on a wall 2560x1440), which the last step then draws as large as the screen is: the brushes made a scene of 3840 that small
before their first stroke. `over` in `main.ts` says how many times as large it is (`&over=2`: as it was). On an NVIDIA L4 at 3840x2160 (2026-12-23) the steps of a frame in the wood take 7.9 ms together where
they took 15.4 (9.6 with 1.25, 11.0 with 1.5); of 25 s of walking half the frames 8.5 ms where they took 14.1. The picture differs by 0.4 to 1.1 of 255 (`walk.mjs same`; to move the camera half a point: 0.3 to 0.7); under a
magnifying glass the edge of a hill is a point rougher.
Laying those last steps on 1440 lines and not 2160 took the steps in the wood from 8.5 to 7.1 ms (L4), for a picture 0.4 to 0.7 of 255 apart (half a point of camera: 0.6 to 0.9); `&laid=2160` puts it back.
**Only what can be seen of a shadow is drawn** (2026-12-24): into the sharp ones goes what stands in their square, by its own width, and whose shadow comes into view on its way over the ground (`falls` in `plants.ts`); into the far ones what stands in the box they are taken of, not all in the square
round us. `walk.mjs casters` holds both against all of it: not one point differs. The trees and what stands low are drawn from the nearest version to the furthest and before the grass, since what is hidden then need not be painted: a point was painted 2.53 times in the giant forest, now 2.12; 1.62 and
1.50 by the maple lakes. Tried and left the same day: each tree's sharp shadow by its middle version on a phone (a third fewer triangles into the shadows, but the light falls otherwise on the ground, 1.3 of 255); points of a shape put together for the shadows (leaves share none: 3 to 12% fewer).
Tried and left (2026-12-23): the sharp shadows drawn every other frame, but every frame while an animal or a turning mill is in sight. It does not show (0.08 of 255), and saved 0.7 ms on one walk and nothing on another: if anything, something for a slow machine.

**Only what is in the picture is drawn** (2026-12-26, for the giant forest). The lists of trees are chosen for a camera that may still turn and walk, so a third of what was drawn stood beside the picture: `Wood.trim` leaves that out in every
picture. Of the grass three tufts in four stood on bare ground, had thinned out or were beside it, and all their blades went through the card (3.3 million triangles in every country): the card is asked once where each tuft stands, and only those
that are up and in the picture are drawn (`Grass.choose`). The land's paint no longer looks up twice what it knows, nor works out what counts for nothing. `tester/trim.js` holds it against all of it: not one value differs.
**An `if` before a look into a picture skips nothing on Windows** unless the shader names which of the picture's smaller versions to take (`textureLod(..., 0.0)`; see `WOODS` in `air.ts`): the card makes such looks four points at a time, whatever the `if`
says. The sun's shadows, the sharp ones and the far, are asked so now, and a point behind a hill or in a sharp shadow asks no further: 2 to 4 ms of 35 in the giant forest, nearly 1 elsewhere. Write new looks behind an `if` that way, where the picture has no smaller versions.
What was tried and is slower on the laptop: a small map of the nearest and furthest thing in each block of the far shadows' picture, to spare the four looks into it (exact, but 1 ms slower in the forest); a tree's leaves in the order outermost first
(a tenth to a fifth less painted over, 1 to 5 ms slower). Measure such things with `tester/pair.js`, old and new in turn on one page: the card's heat counts for more than any of them.

**What a phone's frame spends regardless of points and things** (some 80 of 105 ms on an Adreno 640, by a test that did not yet hold each figure against a whole frame timed beside it: a chip goes faster the longer it is busy, and half of such a difference can be that) is what these ask, in what **Test speed** keeps under `parts`, each to be held against its own in `wholes` (the whole frame just before and after it): `oneSample`, `twoSamples`,
`samplesLetGo` (is it writing out and taking up again the four samples of each point?), `smallerShadows`, `nothingInIt` (nothing but the passes: what is left are their loads and stores), `eightToAWait` (much less than the whole: it was the waiting
and not the frame). three clears every target before it draws on it, so nothing old is taken up for that. Without samples a phone's picture has harder edges and specks where thin things stand far off (`walk.mjs same --lite --ways="samples=4 samples=0"`).

**What to believe in a Test speed** (mended 2026-12-24). Before that, on a phone, each step was timed once: the same step read 30.9 ms and 2.4 in two runs on the same machine, so no single step of the tests up to then says anything (all the brushes together, `parts.brushes` against `wholes.brushes`, does).
Now each is timed three times by turns and the middle one kept, and `give` says how far apart they lay: what is less than that says nothing. `twiceThePoints` and `halfThePoints` also drew finer or plainer trees and grass; now only the points change. `nearShadows` told the sun to throw none, and every
program was made anew in the middle of it (42 ms, where the whole frame took 13); now only their drawing is left out. `walk.mjs late --profile` says which functions of the page's own take the processor's time.

**The skyline had an echo:** one or two faint lines in the sky along every ridge and crown. The bristles are laid along the forms, whose places the brushes know only roughly, some dozen points round them; so the sky there got marks along the
mountain's edge. `Styler.clear` (looks.ts; on here, off for the films' recipes; `&clear=0` to compare) gives it no more relief than the open sky a little further out. `walk.mjs echo` leaves out the brush steps one by one and measures the sky beside the skyline.

**A question for the owner's own device** (2026-12-27): `build.mjs --trial=FILE` makes a page whose "Test speed" runs that script and saves what it finds (`trial.ts`; `walk.mjs ask --trial=FILE` tries it out here first), on a private page of its own ("Vista phone test"), so that the integration page need not change for it. `tester/heat.js`: what slows down on a phone after a minute, the processor, the driver, the chip or memory?
**Loading** (the owner, 2026-12-23: "loading takes so long"). What a day's world is follows from its date, so the coming days' are made beforehand: `node worlds.mjs OUT` writes `OUT/worlds/<hash of the code>/<day>.bin`
for sixteen days from yesterday on (some 0.45 MB each, 5 s a day), `node build.mjs OUT/index.html --worlds=OUT` tells the page which there are, and both go up together. **After any change to the land, make them anew**: the hash is
then another, and the page, which believes no file of other code, makes its world itself, as it does when a day or the network is missing: some 12 s of a processor's time instead of 0.2 (`&make` has it do so). It is the same land to the last
bit either way: one made in the browser goes through the same rounding (`pack.ts`: heights to 1.6 cm). If raw bytes cannot be served beside the page, `--as=json`. The checks of `walk.mjs` keep the day's world in the system's temporary
folder. **Test speed** saves when each part of getting ready was done (`loading`): the world, the places, the land, the shapes, and `ready`, which has the drawing programs in it.

**Walls and gorges** (the tester, 2026-12-24: at 30x the camera hopped 12 m up and down within a second). Three things see to it. The way climbs no walls (`refine`, `firm`, in `../vista/journey.ts`): its lattice sees the land only every 32 m, so the walk that comes out is gone over metre by metre, and
sought again round whatever goes up more than 4.4 m within 12; on six days 159 such spots became 40, in two places that have no way round, a gorge right across the land and a day that begins on a peak, and there it goes aslant. There, and everywhere at speed, the camera glides (`glide.ts`): 59 hops a day at 30x became none; at 1x
and 6x it goes 1 and 8 cm higher on the whole. And what is built keeps clear of all of the way that comes near it, and of the line the eye takes in its bends at 30x (`clearOf` in `road.ts`). `walk.mjs way --start=4.75 --pace=30` counts hops in the page, `tester/hops.ts` the walls. `walk.mjs jolts` walks the whole road of so many days by arithmetic, frame by frame, with the page's own code (`glide.ts`: what looks ahead, strides and glides is there for both) on the page's lattice, and fails where the camera's climb changes by more than 5 cm in a frame; it agrees with what the tester measured on the page (22 cm where they had 23).
It watches **the view's turning** as well (`Gaze` and `glance` in `glide.ts`): a jerk is a change of more than 2.5 degrees a second from one frame to the next. Where the road doubles back, the place 90 m on, which one looks to, comes close; the view was let alone then, and stood still for 0.43 s at 30x between two frames of full
speed (the tester, 20261225, 4.968 km; five such places on three days). There one looks into the bend now, 45 m on, and where that is at one's feet the turning runs out softly. What lies behind one can be turned to either way: one goes with the road.
**Where one looks** (`looks.ts`; the owner, 2026-12-25: "sometimes there are interesting things happening around and the camera frustratingly just focuses ahead of us instead of turning around, or in this case looking down the bridge"). The view used to keep to one of nine directions beside the way for nine seconds and more; at 6x it went straight ahead for up to
24 minutes. Now it turns to a thing betimes, follows it as one goes by, lets it go and rests ahead for some seconds: herds and people, what is built (of a hamlet each house, for the way goes through it), rocks and islands in the air, each worth so much from so far (`WORTH`). What goes by too fast to be followed is left alone. Where the land falls
away right beside the way (cliff paths, islands, the coast, the canyon's rim: `openSide` in `newlands.ts`) one looks out over it most of the time. On a bridge one looks out and down, to one side if one is over it within some twenty seconds, else to both (`overDeck`). Where nothing stands about, to where the land opens. How fast the head turns is
`Gaze`'s business, as before. `walk.mjs looks` counts by arithmetic: on 25 to 27 December one looks to the side 40 to 59% of the time, and never more than a minute straight ahead at 6x and 30x.

**The party, and the camera with it** (`party.ts`; on the trial page (`LANDS=new`) by itself, elsewhere behind `?party`; `?alone`: without; the owner, 2026-12-25: "The camera just goes on the bridge but doesn't follow travelers, unlike the previous sprite Vista"). Three grown travellers, always the same (`concept/models/painted-party.ts`), walk some 14 m before us at 1x and up to 22 m at 6x; at 30x nobody does. They walk, run
when we are fast, hold the rope on a bridge, and stand when we stand. The walk itself is as it was: the camera's place is that of the walk and `shot` beside it (`Escort`). From behind it is a step to the side; before a bridge it goes out over the depth, up to 13 m, keeps pace a little behind them, and comes back behind them before the other side is near.
**Their cloaks have a worker of their own** (2026-12-27): three of them are 150 ms of arithmetic for each second walked on a fast processor, and nine tenths of a step of the walk on the owner's phone (17 to 38 ms of 20 to 45). Where the three go is settled 80 ms ahead, so the worker reckons 75 ms ahead of the picture and
nobody waits; where it has not come in time, a cloak lies on the body as it last did. A check that steps the page by hand has them reckoned at once, as before (`goOn` in `main.ts`, `ahead` in `motion/cloth.ts`; `?sew`: without the worker). `sums/cloaks.ts` holds both against each other, `tester/cloaks.js` asks whether they are there in time.
Whoever is over a bridge in a few seconds is followed from closer by. What there is to see beside the way (`looks.ts`) turns the view as far as the three stay in the picture.
The last gap between the islands can be leapt over (`STONES` in `newlands.ts`, `leapt` in `road.ts`): the day's road carries the stones beside the rope bridge, and `?party` takes them (`onStones`). Other travellers do not go there.
**They move as recordings of real people do, put together step by step, and wear cloaks that are reckoned as cloth** (`motion/`, its README; the owner, 2026-12-26: "They need to be fluid and realistic, no choppy transitions, they need to have some weight too", "I'd like them to have cloaks so they can flutter"). For each of the three the steps are chosen some way ahead: walk, run, setting off, coming to a stand, run-ups and leaps, on the ground as it is.
On a rope bridge each hand is on its rope. They keep to where they belong by going a little faster or slower (`wants`); nobody leaps on to a stone where the one before still stands (`may`); they never sit down. `walk.mjs leaps` asks by arithmetic, at every pace and through every change of pace, whether each foot comes down on a stone and whether they keep off each other. The recordings make the page some 900 KB larger.
After a jump, a short one too, the three stand before us at once and the camera a step beside the way, so that nobody hides another (`meet` in `main.ts`); the view begins toward where most is to be seen, as far as they stay in the picture. When we stand, they stand.
`walk.mjs party` asks by arithmetic whether the camera is ever thrown about or near the land, whether the three are in the picture, and how often the land hides them. It does not know the trees.

**Who walks beside the way** (`shoulder` in `decks.ts`) goes some 3 to 4 m to its side as far as there is ground hardly lower or higher than the way itself, and comes in little by little where there is not: on 25 December 758 places of the road had a step or a drop there, rice terraces mostly, and people walked in the air over it.

**About-turns** (2026-12-25): where the road turns about and goes back on its own line it does not go there at all, also in a country that is laid along the way itself (`uncoiled` in `road.ts`): in the rice of the trial day it went 70 m too far, back, and the same 70 m a third time.

**Dead ends** (the owner, 2026-12-25: "sometimes we go into a dead end and backtrack... we see the same thing for too long"). On seven days (24 to 30 December) one walked 806 m a day back beside one's own way, 1.4 km out of a single place on the 24th. The road is found in pieces of 2.5 km, and each had to end just on a point of the plan,
wherever that lay: into a nook, and the next piece out of it. Now a piece looks 2.5 km beyond its end and is cut off where it goes by that point (`BEYOND`, `upTo` in `road.ts`), and what still folds back on itself is stepped across (`uncoiled`: only where the way out and the way back run side by side; a round through new country stays,
and so does a road that winds down a slope). On the same seven days it is 107 m a day now, no longer 806; four of them have none or hardly any. `walk.mjs backs --days=7` counts it.
**Coming to a place** (`go` in `main.ts`; the owner: "Annoying when seeking") waits until everything that can be seen from there has its place, whichever way one turns (the owner: "We cannot tolerate any of this popping"; for some days it waited only for what was in view, and whoever
turned on arriving saw a wood come two seconds late). The fine land within 840 m, the middle land within 6 km and all that is in view is laid in full. What lies elsewhere is only sketched (`unseen`; `buildBand`: every second point each way; at every fourth the snow and the ridges of peaks a kilometre off were seen to shift), and **the trees on a
sketch stand where they will, to the last bit** (`exact`: the ground is asked in full just where one may stand; the same trees at 14 places of two days): with what is laid in full besides, a jump's land is a quarter to a half more work for the workers than it was, where all of the fine land in full would be three quarters more or twice as much. The shapes of all that stands round about are waited for
too, each in the version its distance asks for (`Wood.wanted`, all round). `walk.mjs jumps --look` holds the first picture, and those all round, against the same when all is laid. Then the sketches are laid in full where they lie, a band at a time, those we stand on and beside first
(`complete`, `mend`); all that is left to change is a line a point high along the edges of far meadows, ridges and snow. `walk.mjs mended` holds the end of it against a laying of all of it: not one number and not one point differs. The next place, laid beforehand while one stands and looks, is laid in full too, if one stands long
enough (34 s here): then nothing at all is left to change. Whoever goes on to another place before that is done leaves the rest undone (`load.mjs --rush` presses again at every stage). Who lives there comes when they are ready.
**Seeking** (the owner, 2026-12-24: "seek bar/rewind/fast forward by X seconds/meters would be useful"): the bar and the buttons beside it go to any metre of the day (`seek` in `main.ts`). What lies there already is but a step (`hop`): nothing is laid, only the
light is set for that hour, and one looks where one looked. That holds within some 400 m of where the fine land was laid round, and only where no part of what comes into view is still a sketch (`covered`). Further off one goes as to a place; the land round about is kept if it
is still the same. All of the road is known, that behind a place counted below nothing. Pressed again before one is there, a step goes on from where one is being taken (`aim`). `walk.mjs hops` compares the picture after a step with the same when all is laid, and with how it
was there before; `load.mjs --rush=seek` presses quickly; `visit.mjs` drags the bar.
**One road** (`road.ts`, 2026-12-24, waiting for the owner's yes): the way through the day is found once, and the houses, rocks and ruins along it are planned once (`plots`), for the file of the day (`worlds.mjs`, 10 KB more; a day that has none takes a worker 1.6 and 0.9 s here), so today's world is one world: whoever comes to a kilometre by the bar, from
a place or on foot from before stands on the same spot, among the same houses and trees. (Till then each arrival looked for a way of its own; two of them ran up to 700 m apart past the same kilometre, and the houses with them.) The day's chosen places lie beside the road, for their views, and stay as they
were: a lane leads from each on to the road and back to it, sought so that it does not turn sharply, climb steeply or go through water (`hard`). Nothing grows on the road or on any of the lanes, for anybody (`lanes`), and nothing is built on them, within 110 m of a chosen place, over another building or
on another bend of the road. The spacing and the shares are those it had (ten days, a thousand of them: each kind within chance), for what is refused a place gets the next one, and nothing else in its stead. `sums/roads.ts` counts it, and holds the lanes against the walk as it was: of 76 places 2 have a sharp turn within 900 m where 9 had. What is built is asked for with the land, waited for before the picture, and made on the walk before it can well be made out (`AFAR`: a house 2.4 km ahead, a floating rock 9 km off). Metres are counted along the way from where one arrived (`along`), along the road (`mark`: `Led.stones` tells the one by the
other) and along the day as planned (`day`: `knots`). Bridges are looked for at every other metre of the road, so that they too are the same. "Show me" goes by the road as well, but puts up a building of its own if one is asked for.
**The next place** is laid beforehand in the two spare grids while we stand and look and there is nothing else to do (`prepare`): going on to it is but to change over. It is let go of when the walk needs the grids (`load.mjs --page --next=2`).
`node load.mjs --page --worlds=OUT --seek=3,6,1` times it, with what the graphics chip has to do for it.

The drawing programs, some fifty, are made by the graphics driver, on its own time once it is asked for them. They are asked for as soon as the world is there (`foresee` in `main.ts`: a frame is gone through without drawing it), and made while the workers
make the land, not after. `node load.mjs --page --late` names those that were not foreseen: a new thing with a program of its own belongs in there.

**The edge of a rice field** (the owner, 2026-12-25, of the concept session's picture: "Yes, build it so"; its measures: `terraces` in `regions.ts`). The land's own points lie two metres apart, so a shore was two metres to and fro, and water hung out over the
bank. Now the rules tell each place how far inside a field's edge it lies (`G.shore`; kept in the fine grid as a byte, 3 cm a step), and everything goes by that: where water is (`poolAt` in `ground.ts`, also for what is mirrored in it), the wet mud, the dark line, bare earth, grass. Near us
the rim and the foot of the bank are ground of their own: `rimIn` follows the line all round a field and lays the true cross-section along it, out to where the field is 3.8 m off (so on a bank the two bands meet) or another piece of the line is nearer (it is this and not a distance, or the pieces cross each other in a bend and lie there face down).
The land sinks under that band and counts as further off than it is there (`gives` in `ground.ts`: its triangles are two metres long and stand out over the hollow at the foot of a bank); it comes up again as the band ends, over the last half of its 96 m, so that nothing of it comes at once. At the country's
border the steps are cut into the hill as it is with its neighbour's share in it (`cutInto`), so they lie level there too and hold water. One field in eleven lies dry. A square of 32 m takes a worker 10 to 125 ms; all of them some 25,000 to 60,000 triangles.

**The road through the rice** (2026-12-25) lies on a dry bank between the fields; before, 2.6 km of it on that day were under two or three centimetres of water, and people walked on a mirror. Once the day's road is known (`worlds.mjs`, after climbs and gorge) the places where it goes through the rice are kept in the day's file (`dams` in
`road.ts`), and `terraces` in `regions.ts` ends every field along it as at any other of its banks, so the edges, the band along them and the fine shape are those of the paragraph above. The fields left and right keep their own levels; at a terrace wall the bank meets the rim at the same height, and a ramp of earth leads to the next step.
Who walks beside the road stays on the bank (`flooded` in `ground.ts`). A page that makes its day itself, without a file, has neither gorge nor bank (nor is its road eased, `eased.ts`). Check: `sums/dry.ts`.

**Boughs and the road.** Half-grown trees and bamboo hang out at the height of the eye further than they stood from the road, and the walk went through 54 of them on the trial day. Now one whose boughs would reach in is the slimmest of its kind
instead, or none (`HANGS` in `lands.ts`). Check, for every tree by the road of a whole day: `sums/boughs.ts` (`touch` looks only at what is built).

**"Mark a problem"** (`recorder.ts`; the owner, 2026-12-24: "maybe some diagnostics recording viewer for me would help you"). The page keeps its last twelve seconds in memory: for each frame where we stood and looked, how long it was, and whatever may change the picture (some fifty
numbers), what came and went (herds, buildings, birds, shapes, land, with how far off and on which side), and ten small pictures a second. The button, or M, stops everything and shows them; one goes to the moment, taps the place, writes a line if one likes, and sends or throws away. Nothing
leaves the page before Send. Then: the numbers to the page's store, `records/<id>` (some 100 KB), the sheets of pictures to its `assets` (seven at most, some 5 MB), and the bell named in `settings/bell` (`{ trigger, session }`) is rung: at once, where `session` says in which conversation it must land, and else within a minute. What the page cannot do (keep pictures, wake somebody) it says when the marking opens. The page has to declare `assets: {}` and
`mcp: { servers: [{ server: "Claude Code Remote", tools: ["update_trigger"] }] }` beside `db`.
**To see it here:** save the document as `record.json` (`db_get`, its `data`) and its sheets as `<id>.jpg` (`read_asset`) in one folder, then `node walk.mjs replay --record=FOLDER --out=PICTURE`. It says what happened when, finds what changed at once and where, draws the same frames by the version they
were made with (`--here`: by the code as it is; `--full`: as large as it was, for the desk) and lays them beside what was seen. Other checks can walk a recording too: `again` in `help.mjs`. Animals are chosen anew, so they stand elsewhere; workers have more time here for each frame, so what is late there may be in time here. `walk.mjs costs`: what keeping it takes of a frame.

**One size, and kept** (the owner, 2026-12-24: "on laptop sometimes the res flips between low and high"). A slow machine draws the picture smaller. It is set when the page is opened, before the first picture, by what a frame takes, and by what this graphics chip
was found to hold before (kept in the browser by the chip's name: a laptop has two). (A chip is slow for its first moments, 28 ms a frame on the owner's laptop where it takes 12.8 on the walk: `Sizer.wake` keeps it at it first.) **How far off the finer trees begin** is found the same way, once, before the first picture, and kept with the size (`Sizer.far`): by what this card takes for a million triangles, a frame as it is against one with nothing in it, so that it does not matter at which place the page is
opened; it is the most that leaves a quarter of the time to spare in the giant forest (17, 13.2 or 10.7 million triangles there). Another is believed only if it is clearly so in two visits on end. (Whatever else is at work on the card makes it slower, our own jobs on the owner's laptop too: twice as slow, 2026-12-24. So of up to three looks the quickest counts, and what a slow first visit chose is put right after two good ones; before that it took six, or stayed.) While one looks it only goes down: after twelve slow seconds on end (four, if much too slow) in which nothing was going on that is soon over, and then the old picture melts into
the new. It goes up again but once in a visit, after twenty minutes, on a wall. `node sizer.mjs` counts the changes on thirteen made-up machines; `--old` shows how it used to go to and fro.

**On a small picture** (the first phone, an Adreno 640, drew 18 frames a second at 288x394; 2026-12-23) `fine` in `main.ts` says how fine a picture is against a wall's: trees change
versions, grass thins out and shadows are drawn by that. What stands low keeps its distances: its far versions are too plain to come nearer. Choosing the trees, looking for what hills hide and the
far woods' shadows are spread over frames (`patient`; checks that step by hand have it done at once, unless given `--patient`). The brush's first patches take 25 looks round each point and not 49 where the picture is under 480 points wide (`BRUSH` in `looks.ts`): the brush is a point or two wide there. It differs by 0.2 to 0.3 of 255, 0.8 in the worst square, by day, in the storm and at dusk, where half a point to the side makes 0.8 to 1.8 and 8 to 14 (`walk.mjs same --lite --still --w=338 --h=240 --ways="rings=3 rings=3 rings=2" --with=&without=motes,herds`: with what drifts in the air left in, the old way differs from itself by 25). What it saves on a phone, **Test speed** says (`brushOf49` against its `wholes`); not measured yet. Lightning lies in a picture of its own: drawing the storm anew
at each flash held everything up. In software at that size a frame now takes 764 ms of processor time where it took 1488 (heath), and 1094 where it took 1976 (rainforest).

**A phone shows the same painting** (the owner's rule, 2026-12-23: what one sees on a phone must stand for the artwork). `lite` may leave out only what cannot be seen at a phone's size, so hold it
against the wall's way at one size: `walk.mjs same --w=288 --h=324 --still --at=2,33.6 --out=PATH` once, then the same with `--lite --against=PATH`. An Adreno 640 drew 2.6M triangles a frame, for 93,000 points: a chip lights at least four
points for each triangle that touches one, and a far tree had 230 for a few points of height. So with `lite` far trees and low things are pictures (`cards.ts`; `&without=cards` to compare), taken from 16 and 8 sides, with their depths, so that a crown
lies in its own shadow; low things throw sharp shadows as far as 60 m, by their middle versions; and the land's shape may be out by 2 points of the picture, where a wall has 1.3 (`&px=`), in patches of 16 squares a side and not 32 (`&squares=`): one rough place then makes less of the land round it fine. And it is out by so much across itself, as one sees it, not straight up (`coarser` in `wade.ts`): a cliff that is 4 m too high is 1 m from its place. Besides the grass, the scene has 0.2 to 0.5M triangles at the
eight places of 2026-12-23, the shadows as many at most (the first pictures alone: 0.4 to 1.6M). `walk.mjs triangles --lite --w=288 --h=324 --walk=4` counts them by what they are, and fails over 800,000 in the scene besides the grass, or in the shadows.
Tried and seen, so not done: low things changing to their middle version at 10 or 15 m and not at 26 as on a wall (a creeper has fewer, larger leaves); near trees' shadows by their middle version (in the oak wood nobody could tell, but under a willow the shade was larger and darker). The grass is a wall's: with plainer blades a meadow was darker.

**The day** goes by how far one has walked: 5:50 at the first step, dusk at the last place. Each place is lit from the side that suits its view, not by
the compass; between places the sun goes over from one to the next, and the hills' shadows are worked out anew behind it, strip by strip.

**Measured** (2026-12-22, NVIDIA L4, four screens, 3840x2160, rainforest with shrubs and rocks, at 30x with land being made): half the frames take
18.0 ms (56 a second), one of 1,332 took longer than a thirtieth (37.9), just after setting off. Ready 16 to 27 s after opening, most of it making the world, which is then saved in the browser for the day.
(Figures before 21:00 that day left out part of the far land.)

**Known, not yet dealt with:** near slopes are a blur of strokes; some gorges leave
nothing but slope to look at; hard lines between scree and grass in places; a narrow gorge seen from a
kilometre off reads as a road over the hill; far trees with thin trunks (acacias) seem to float on a small screen; trees within some 15 m look like torn paper; the way goes over streams without a bridge; the walk goes on after its last place, at dusk, for as long
as the journey does.

**Places** are in the world's metres (x east, z north). In the scene the origin is the place shown, x is east, y up and z **south**.

## Countries (`regions.ts`)

Twelve kinds of country, some 5 km across, each with a shape of land of its own ([plan](../../../docs/strata-countries.md)). `settle` parts a made world into them; `shapeOf` gives the
land its shape at a point, which `../vista/land.ts` asks for (its `Shaper`; the old Vista has none). A new one: a line in `REGIONS`, a shape, a biome in `engine/strata/biomes.ts`, and its lines in
`floors.ts`, `lands.ts`, `herds.ts`, `climes.ts` and `sites.ts`. What stands up asks for middles well `inside` its region, or half of it stands in the next. `&land=old`: the land as it was.

| | |
| --- | --- |
| `npx tsx painted/landform.ts OUT.png` | the bare shapes, in seconds, no page needed: look at these first |
| `npx tsx painted/parts.ts 20261223` | which countries a day passes through, and whether its beginning can be walked |
| `npx tsx painted/ways.ts 20261223` | can the whole day be walked; where it wades, where it is steep |
| `npx tsx painted/finest.ts 20261223` | where each country shows best, for pictures (`walk.mjs book "--with=&from=0" --at=...`) |
| `node painted/walk.mjs dull --km=8` | how much of the walk has something alive or built in the picture |

**Films that are played** (`acts/`, `walk.mjs acts --names=walk,bridge,... --out=PREFIX`, with `LANDS=new`; the owner, 2026-12-25: "high fidelity films of all the different scenarios the travelers will encounter"). An act says where the three walkers are and how fast they go (`staged`), and where the camera is, told by keys beside the way (`acts/rig.js`); the walk goes on underneath, so that the land is there.
What the party can do for it, in `party.ts`: `look` (they turn to something when they stand, the first points at it), `staged` (they are there at 30x too). All run on one page, one after the other, and each leaves a sheet of sixteen moments and the frames that stand out. `acts/board.mjs` makes storyboards of them.

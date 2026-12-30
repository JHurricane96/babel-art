# The tester's looks

## First: what is switched off here, or was not looked at

**`truth.js` does not see what is wrong in the land itself.** It holds the page against a better drawing of the same land; a lake cut off along a ruler is in both and makes no mark (73ce74b, 2026-12-24, found by eye in a picture taken for something else). For the
land there are `shores.ts` and `straight.ts`; run both, on both versions, whenever `regions.ts`, `land.ts`, `grids.ts` or the engine changed.

**What the blind trials say of it** (`trial/calls*.md`): within some 200 m a built thing or a single shadow that goes gets a mark; a hamlet 378 m off (200 points at 960x540) got none. And twice the mark was there and the tester put it aside as "leaves drawn coarser": the owner's maples, and a fir's shadow 217 m off. So: every mark over 150 m off
is opened, and a thing that stays and changes its look is a fault too (`trees`, `follow`, with `brushes`, at the owner's size on a real card: 12 s a stretch there, 15 minutes here).

**What else is alike in both pictures, and so makes no mark** (each needs a look by eye, or a check of its own):

- the land: shape, water, countries and their borders, roads. By arithmetic: `shores.ts`, `straight.ts`; `landsame.ts` says whether two versions have the same land, to the last bit
- where things stand: trees in water or on a road, houses askew, rocks through houses, a herd on a slope or in a tree
- the things' own shapes: a tree that is wrong in its finest version is wrong in both; so is a missing part
- animals, people, birds: poses, gaits, feet that slide, where they go (`feet.js`, `herds.js` for some of it); B is told the same as A
- colours and light: exposure, haze, the hour, the colour of a country; a jump of the light in time too, for both take it from the same clock
- the sky, clouds, the storm, rain and wind as such: whether they move rightly, or jump
- the water's waves and its mirror's far part; the ground's own painting and its repeats
- the camera's way: through a hill, a tree or a house, or a jerk (`sweep.js` walks, it does not judge)
- anything outside three.js: the brushes, the buttons, sound, and the speed

**What we switched off comes first.** Whatever is left out for the sake of a quiet picture is a blind spot. Until 2026-12-24, 12:10 every look, of the
tester and of everybody else, ran without animals and people; and it is they who spoil the woods' far shadows (`Light.figure()` moves the camera through
which those are still being drawn). Nothing is left out of A any more that can be kept and shown to B too.

- animals, people, birds: on; what the card is told of them is kept for each picture, and B is told the same. Checked in golden plains, 26 to 66 animals and people, 37 birds: no marks where there must be none
- **off unless `air` is asked for:** wind, rain, snow, dust and falling leaves. With it they blow in both pictures, by the page's clock; sparks over the fire land do not lie quite alike yet
- **still off:** the sea of cloud
- **not compared:** the brushes
- **not to be trusted yet:** marks in the mirror flats under a storm. The clouds in the water drift slowly apart in the two pictures (some 20 of 255 in a second)
- **never looked at, by 2026-12-24, 18:00:** a storm building over minutes; falling leaves close by; 1x but for a few stretches; a real card since 11:21; the page's own loop with its governor; the brushes; something being
  built just as the origin moves; what is late in the dunes at 22.660 km, which software does not show on any version
- **how the page is opened counts:** the detail asked for after a jump must be the one it was opened with (`open`), and `fine=1` with it in small pictures. Without it five "late" trees and a flicker of maples were the test's own, not the page's


Questions put to the painted page through `walk.mjs ask`, here or on the render desk. Findings are in [`../FINDINGS.md`](../FINDINGS.md).

```sh
node tools/strata-lab/painted/tester/run.mjs sweep '{"at":[14.5],"pace":6}' --w=960 --h=540 "--with=&further=1" --out=PATH            # here, in software: one place, a second or less
node tools/strata-lab/painted/tester/run.mjs sweep '{"at":[1.7,5,10.2]}' --pack=JOB.txt --w=960 --h=540 "--with=&further=1" --out=x   # a job for the render desk
```

| | |
| --- | --- |
| `truth.js` | **the general test:** every frame as the page draws it held against the same as it ought to be, points of the world followed by depth; `gate.mjs` draws stretches at random and gives a version its figure, `fan.sh` does that on GitHub's machines |
| `live.mjs` | the page as the owner has it, in its own loop, only watched: what comes, goes or changes at once, as strips of frames to look at. Real time on the render desk; `--slow` here. With `["high",60,-0.35]` before the walk: from high up, only what lies on the ground |
| `governor.js` | standing still, only the page's steps in how far off trees change their versions: do they show? |
| `sweep.js` | walks on at places, with the camera held still a few frames at a time; what changes at once (`spikes`), what has changed most within one stand of the camera (`slow`), and small pictures of the way (`stills`) |
| `herds.js` | each herd round a place from several distances: how much is seen of its bodies and of its reflections, and a picture (`"wet":true`: only those that stand in water; `"far":[0]`: from the way; `"lie":true`: how the land lies between) |
| `feet.js` | one animal of a herd from near by, its sharp shadow drawn as it is, without bias, and finer: where a gap between feet and shadow comes from |
| `jump.js` | one jumps to every place of the day: who stands there from the first picture, who comes after it, how near, in view or not, and how fast (`met`: with the fault put back, does it see it) |
| `arriving.js` | herds that have just come, at a quarter, a half, three quarters of their coming, large: solid or hollow, and whether they come in view |
| `turn.js` | the view turned quickly: what comes into it late |
| `spots.js` | a picture from places of the day toward places of the world, as `shores.ts` names them; from 60 m up too |
| `shores.ts` | by arithmetic, no page: where standing water lies higher than the dry land right beside it, along a day's way (30 s a day) |
| `views.js` | whole pictures at places of the day, to look at by eye: `[km, up, aside, pace, pitch, weather]` each |
| `frames.js` | frame after frame at a place, walked up to or jumped to, twelve on a sheet, and how much changed from each to the next |
| `pace.js` | after a jump: metres walked in each second, at each pace (found the walk that crawled, 2026-12-26) |
| `stroll.js` | the page walks by itself at places of the day, at 1x, 6x and 30x, frames on one sheet: `at: [[km]]`, to look at by eye |
| `meets.js` | do the three walk through the animals and travellers they meet: nearest distance, who, where, how long. `at: [[km, pace, secs, pace set while jumping]]`; reads bodies' middles, so under 0.6 m is BAD and a long animal may touch at more |
| `mingle.js` | everybody followed step by step: nearer than 0.6 m to the three, a leap, gone or come at once in view, files that wait and for how long, who comes nearest to the camera; pictures of the nearest and the waiting. Leave out places past the day's end: each waits `wait` s; told too: who comes nearer than `room` (1.5 m) to the camera, its greatest swings, how high it stands over the way, and what it goes into (big rocks and arches one walks under are left out). `eye`: pictures straight ahead while somebody is nearer than that. The render desk keeps only some 6 kB of the report: at most 18 stretches a job |
| `kick.js` | the camera's height step by step where `mingle.js` told of a swing `up`: the greatest jump in metres, the land and the way about it; `"shots":1`: the two frames before and after |
| `gone.js` | whether the three are ever taken away while one walks (`Apart`), and how far the camera goes in a step; `shots`: pictures at those steps of each stretch, good for a quick look at many places |
| `inview.js` | how long the three are out of the picture, wholly or some of them, at the shape of picture asked for (a phone: `--lite --w=452 --h=510`) |
| `flash.js` | picture after picture of one stretch, and how bright a part of it (`box`) is in each: whether light or shadow comes at once |
| `twoways.js` | the same moment drawn in two ways (`P.tune`), and where the pictures differ; `"plant":"poses"`: a fault on purpose, to see that it would be found |
| `sight.js` | does one see a great thing from the way: how far off, how far to the side of the picture, one picture as one has it and one turned to it |
| `flips.js` | does light or shadow come or go at once anywhere in the picture, while one walks (a cave's floor, a rock's shadow); also whole pictures every `see` seconds, and from any height; `skim: 1` draws only the steps it measures (half the time) |
| `skies.js` | does the light's own look (sky, haze, sun, shower) leap from one step to the next, or is a value in it no number; no pictures, so it is quick at a small size |
| `built.js` | what is built along a day, and where: kind, km, how tall, how wide; no picture |
| `who.js` | where along a day a kind of animal or people is met, and how close; for choosing places |
| `stands.js` | does the walk go on after a jump (it stands at the day's end, some km before the length `long` says) |
| `planks.js` | does the way lie on the small bridges over streams, or beside them (whole day 20 to 25 minutes in software) |
| `cloaks.js` | does a cloak stand up over its wearer's head: its highest point against the collar. `at: [[km, pace, secs]]` |
| `underfoot.ts` | by arithmetic, no page: which country's ground lies under the way and beside it: `[LANDS=new] npx tsx .../underfoot.ts DAY FROM_KM TO_KM [step] [side]` |
| `hand.js` | the view turned as a hand turns it (100 degrees, out and back) while time stands still: does anything come in after it, herds and shadows and all? `{"at":[0.6,18.2]}`; pictures of what came late |

(`truth.js`: until 26 December, a stretch at the page's own height that came after a raised one was looked at from the raised one's height. Mended; words on such stretches of 24 to 26 December hold for 45 m up.)

**What has fooled these looks, so far**

- Held only against the frame right before and after, a flicker of one frame is two changes on end and was missed. `"plant":7` hides trees, low things and animals for one frame: it must be found.
- The page's clock goes on only as it draws. Stepping without drawing (`P.quiet` draws without a picture) leaves whoever comes undrawn for ever.
- Someone on dry sand has no reflection, and rightly: look at the picture before calling a 0% a fault.
- As the head turns, land outside the walker's own view is no longer drawn, and a camera held still sees mountains lose pieces. Only what both views have is compared now.
- With the wind stilled just after a jump, a meadow bent by the wind stands up within a second and looks as if it sprouted. Look again with `"calm":false`.
- With no time going on, the page's camera keeps its height when the eye is set down elsewhere. The first reflection pictures (6c14b36, 3872eb1, and one run at 5b954f5) were taken from wrong heights for that; `herds` now says how high the eye is.
- Who comes takes some seconds to fade in: 18 flamingos "not there" after 3.5 s were there after 5.
- `P.watch` itself changes things (which trees are chosen; in the seamless branch also where the sharp shadows lie): the first frame after it differed, and trees seemed to flicker every fifth frame. The first picture of each stand is now drawn after the switch.
- `go` puts the walker where a jump does: at 10.6 km some 175 m from where an unbroken walk passes.
- The desk's tab is often out of view, and the page's own loop rests then: `live.mjs` twice came back with few pictures or none. It now goes on, and says how many frames were out of view.
- From high up, `live.mjs` first took all it saw for flat ground: a rock wall sliding past counted as 18% of the ground changing, and ground coming out from behind a crown as 9%. Both were reported as pops from small pictures, and withdrawn. It now follows points of the land itself, lays the picture before over the one after, and plants a shadow of its own to show that it would see one. Look at both pictures in full size before a word is said.

## What differs between how `truth.js` looks and how the owner does

Struck off only when the test really runs that way; what is not struck off it can miss.


| The owner | The test | |
|---|---|---|
| comes to a place by the day's bar and sets off with things still being made | `seek`, off after `stand` seconds, nothing waited for; `&sketch&patient` (with `whole` it waits, and was blind to all that comes late) | done, on the desk |
| 30 frames a second by the clock, workers beside it | steps of 1/30 s; `real` waits for the clock. In software the workers are far too quick for it: what comes late does not show there | on the desk only |
| the page's own loop, no `?hold` | `?hold`, stepped. The loop's own choices (smaller picture when slow, detail by the card's clock: `governor`) do not run | **open** (`live.mjs` watches that loop, but cannot measure as well) |
| the detail their card gets, moving from 2.4 down to 1 | one fixed at random: 1, 1.6 or 2.4 | open while it moves |
| 2367x1208 | that size when asked; the random stretches are smaller, and small things are missed there | in part |
| the painted picture | the picture the brushes start from: a stroke that jumps by itself is not seen | open |
| wind, clouds and water move | all of one moment | open |
| animals, people, birds, rain, snow, fireflies, falling leaves | off | open (`herds.js`, `arriving.js`, `sweep.js` look at some) |
| light by the hour, and Dawn, Noon, Storm, Dusk | by the hour only | open |
| turns and drags the view, goes up with E, pauses, goes on | a steady turn, one height, set off once | in part |
| a day of 38 km, unbroken for minutes, tab in the background and back | stretches of some seconds after a jump | open |
| a phone | not at all | open |
| sees to the horizon | judged to 240 m | open beyond |

## Clear marks and leaves (`truth.js`, 2026-12-24)

The page draws leaves coarser than the finest nearly everywhere. As one walks, that standing difference shifts and is marked (95 marks in 4 s of
giant forest, with nothing to be seen coming or going). So a mark is called *clear* when it covers 8 cells and the page was wrong there before and
right after, or the other way round, by 40% and more; leaves are as wrong before as after. The gate counts clear marks, with all marks beside them.
A first rule (all of it one way, darker or lighter, or strong) was dropped within the hour: it let a conifer pass that stood there at once 67 m off
(snow and dark needles before a violet hill: 29% lighter), and called ferns clear where nothing happens.
In the first second after a jump one change was told once for each span of time; it is now told once.

## What changes in jerks (`steps`, 2026-12-25)

A sum over a second cannot tell a slow change from a jerk. `truth` with `"hz":30,"steps":1200,"loud":true` says how much of the ground up to 1200 m changes from one drawn frame to the next; read "page less truth" (the picture's own movement changes a third of all points in any frame, and drowned a jerk of one in a hundred). `jerks.py FILE` (the job's document) says which single frames stand out over the four before and the four after. **Its proof, to be run again after any change to it:** the rice at 34.4 km, 6x, 40 m up, with `--swap` (the far shadows swapped at once): four frames must stand out by about 2; without `--swap` none by more than about 0.3. Two stretches a job: 95 s on the desk.

`jolt.js` says frame by frame how the camera climbs over a stretch, and its hardest jolts: run it where `leaps.js` tells a leap of "camera height". `leaps.js` counts jolts too (`JOLTS`, more than 5 cm of change in the climb from one frame to the next). The same ridge jolts from one start and not from another, for the camera looks ahead in steps: walk a day at least three times, the starts shifted by some 700 m. `halts.js` tells where the view, while it turns, stops dead or goes on at once: run it where `leaps.js` says "camera turned". Begin every walk with `P.seek`, not `P.stand` (FINDINGS 00f). `leads.js` says how far the view points beside the road 30 and 90 m on, to hold two versions against each other.

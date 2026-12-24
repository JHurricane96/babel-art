# What the tester found on the painted page

Open faults, worst first; the day is 20261223 unless said. Pictures are in [`findings/`](findings/). Every command begins with `node tools/strata-lab/painted/tester/run.mjs` ([how](tester/README.md)); add `--pack=JOB.txt` for the render desk.

## Open

### 1. Water higher than the walker's eyes: a herd hangs in the sky
- **Seen:** ten gazelles stand in mid-air over the horizon, nothing under their feet but sky; below them a grey bank with dark blue splinters of water in it.
- **Where:** 10.6 km, 9:40, from the way itself (herd 49 m off), b75ad7c. The same from 35 and 24 m; from 12 m one stands in the pool and all is right.
- **Measured there:** the ground is level for 28 m, then rises 2.3 m within some 8 m, and the film of water begins 2.17 m above the walker's feet; the eye is at 1.7 m. So one looks at the water from below, and it is not seen from there.
- **Again:** `herds '{"at":[10.6],"only":"gazelle","wet":true,"most":1,"far":[0,35,24],"lie":true,"w":600,"h":390,"lead":5}' --w=1920 --h=1080 "--with=&further=1" --out=x`
- **How often:** one of nine places looked at in the salt flats. How often water stands so high along the whole way, and on other days, could be worked out from the land alone: not done.
- **Likely:** new in 69bb7bc, which levels the water and puts a rim round it. Not compared with before.
- **Picture:** `gazelles-in-the-sky-10.6km-b75ad7c.jpg` (49, 35 and 24 m)

### 2. Animals seem to float: their shadows begin well away from their feet
- **Seen:** on the bright dry sand there is a gap of light between the hooves and the shadow, up to about the length of a leg. Clear from 8 to 20 m.
- **Where:** 10.3 km (horses, camels) and 10.45 km (gazelles), 9:30, 3872eb1 and still in 5b954f5; from 60 m up also the caravan in the dunes (1.72 km, 6:30, 5b954f5), whose shadows lie apart from the camels.
- **Again:** `herds '{"at":[10.3,10.45],"most":4,"far":[20,13,8],"w":860,"h":560}' --w=1920 --h=1080 "--with=&further=1" --out=x`
- **How often:** all four herds that stood on dry ground there, some animals more than others. Not looked at in the other ten countries, nor for people, trees and houses.
- **Cause, tried:** the legs are thinner than what the sharp shadows can hold. Without any bias the picture is the same; with the sharp shadows' square 30 m to each side instead of 80 (so finer) most leg shadows are there and the gap nearly closes. (`feet '{"km":10.45}' --w=640 --h=360 "--with=&further=1" --out=x`, in software.) The caravan stands further off and was not tried.
- **Since then:** 86da7f6 gives animals shadows from far off. In 69bb7bc the camels at 10.2 km, from 12 m, still have theirs beginning apart from the hooves (one small picture, in software).
- **Pictures:** `shadow-off-feet-gazelles-10.45km-3872eb1.jpg`, `shadow-off-feet-cause-10.45km-5b954f5.jpg` (as it is, two ways without bias, finer), `shadow-off-feet-caravan-1.72km-5b954f5.jpg`

### 3. Bushes and plants melt away in full view as one walks up to them
- **Seen:** a bush a quarter of the picture high, in the middle of the view, turns to a ghost and is gone, leaving the grass it stood in; a prickly pear a third of the picture wide lets the red ground through its pads; a stone at the lower edge comes back the same way.
- **Where:** giant forest 27.53 and 27.54 km, 30x (5b954f5): two bushes in 2.5 s. Red rock: cactus at 11.74 km, 6x, detail 2.4 (3872eb1), cactus and stone at 11.76 and 11.82 km, 30x (5b954f5). At 6c14b36 the cactus was whole.
- **Again:** `sweep '{"at":[27.5,11.7],"secs":2.5,"pace":30,"lead":2}' --w=960 --h=540 "--with=&further=1" --out=x`
- **And:** a banana plant in the jungle at 22.62 km at only 6x (b75ad7c); ferns there look half gone at 21.71 km.
- **How often:** in three of twelve countries, six things. Not looked at closely at 1x, where it would take longer.
- **Likely:** new in 3872eb1: what stands low dissolves from 4.2 to 2.6 m from its foot (`plants.ts`), and is still in front of us then. Not tried with that taken out.
- **Pictures:** `bushes-melt-27.53km-5b954f5.jpg` (one frame apart), `cactus-thins-11.74km-3872eb1.jpg`, `banana-thins-22.62km-b75ad7c.jpg`

### 4. A floating rock materialises in open sky after a jump
- **Seen:** within the first four seconds after coming to a place, a rock as large as a hill comes into the empty sky as a grid of dots that fills up.
- **Where:** 14.5 km, 11:00, walker's height, 6c14b36 and 3872eb1.
- **Again:** `sweep '{"at":[14.5],"secs":4,"pace":0.02,"lead":0,"hold":20}' --w=960 --h=540 "--with=&further=1" --out=x` (picture `x-slow`)
- **How often:** each of the four times I went there, wind stilled or not. Not looked at: whether one comes like this on an unbroken walk, or at other places.
- **Likely:** buildings and rocks (`works.ts`): what is made more than 140 m off comes in over 4 s, in view or not.
- **Picture:** `rock-after-jump-14.5km-3872eb1.jpg` (some 1.3 s apart)

### 5. A dark blot of shadow on a mountainside changes its shape at once
- **Seen:** a hard-edged streak of shadow lies alone on the far mountain, over the tree tops, and is another shape from one frame to the next. Small.
- **Where:** 34.4 km, 18:20, 6x, walker's height, 6c14b36. Twice in 3.6 s, both times as the far shadows were drawn anew. Not seen in the same walk in 3872eb1, which changes how far shadows come in; but that was at detail 2.4, so it stays open till looked at again at 1.
- **Again:** `sweep '{"at":[34.4],"secs":3.6,"pace":6,"lead":3}' --w=960 --h=540 "--with=&further=1" --out=x`
- **Picture:** `shadow-on-mountain-34.4km-6c14b36.jpg` (before and after, two moments)

## Being looked into
- Holes in the bodies of the herd after 10.3 km (the owner's): **not found again, and not called closed.** In 3872eb1, 18 close-ups (8, 13 and 20 m) of six herds at 10.3 and 10.45 km, standing still, show none. Not tried: herds just coming or going (they now dissolve), running, or in 6c14b36.

## Closed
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
| all twelve | standing, 5.3 s after a jump | walker | 1 | 3872eb1 | no. 4. Its hits at the left edge of the picture were my look's fault |
| 5, 14.5, 18.6, 21.7, 27.5, 30.7, 34.4, 38 km | standing, 4 s after a jump, wind on | walker | 1 | 3872eb1 | no. 4 again. The rest of what it marked is shadows and grass moving in the wind |
| mirror flats: 8.5, 10.2, 10.3, 10.45, 10.5, 10.6 km | standing | walker | 1 | 6c14b36, 3872eb1, 5b954f5 | from wrong heights: no. 1, no. 2. The walkers at 10.5 and 10.6 km stand on dry sand and rightly have none |

**Not looked at yet:** looking round; other weather and hours; crossings from one country into the next; other days; the page without `?hold`, with its own loop.

# What the tester found on the painted page

Open faults, worst first; the day is 20261223 unless said. Pictures are in [`findings/`](findings/). Every command begins with `node tools/strata-lab/painted/tester/run.mjs` ([how](tester/README.md)); add `--pack=JOB.txt` for the render desk.

## Open

### 1. Reflections in the salt flats grow down from the feet as one comes nearer
- **Seen:** camels standing in the film of water have next to no reflection from 160 to 75 m, only their feet from 50 m, most of it from 32 m, all of it from about 18 m. The three walkers there likewise: 0% of a body's size from 160 m, some 40 to 60% from 50 m, about 90 to 100% from 32 m. It no longer comes all at once, but it is not there "wherever the water lies level".
- **Where:** 10.2 km (camels, walkers) and 10.3 km (gazelles), 9:30, from the eye height of a walker. Looked at in 6c14b36 (10.3 km) and 3872eb1 (both); still there in 3872eb1.
- **Again:** `herds '{"at":[10.2,10.3],"most":4,"far":[160,110,75,50,32,18,9]}' --w=1920 --h=1080 "--with=&further=1" --out=x`
- **How often:** all three groups there that stand in the film. The three walkers at 8.5 km had 40 to 63% from 160 m and 96 to 100% from 75 m on (6c14b36).
- **Likely:** `mirror.ts`: a point of a reflection is dropped where the water between us and the figure lies 0.2 to 0.55 m lower or higher than where it stands. This is a guess from the code, not tried.
- **Picture:** `reflections-camels-10.2km-3872eb1.jpg` (160, 110, 75, 50, 32, 18 and 9 m)

### 2. A floating rock materialises in open sky after a jump
- **Seen:** within the first four seconds after coming to a place, a rock as large as a hill comes into the empty sky as a grid of dots that fills up.
- **Where:** 14.5 km, 11:00, walker's height, 6c14b36 and 3872eb1.
- **Again:** `sweep '{"at":[14.5],"secs":4,"pace":0.02,"lead":0,"hold":20}' --w=960 --h=540 "--with=&further=1" --out=x` (picture `x-slow`)
- **How often:** each of the three times I went there. Not looked at: whether one comes like this on an unbroken walk, or at other places.
- **Likely:** buildings and rocks (`works.ts`): what is made more than 140 m off comes in over 4 s, in view or not.
- **Picture:** `rock-after-jump-14.5km-3872eb1.jpg` (some 1.3 s apart)

### 3. A dark blot of shadow on a mountainside changes its shape at once
- **Seen:** a hard-edged streak of shadow lies alone on the far mountain, over the tree tops, and is another shape from one frame to the next. Small.
- **Where:** 34.4 km, 18:20, 6x, walker's height, 6c14b36. Twice in 3.6 s, both times as the far shadows were drawn anew. 3872eb1 changes how far shadows come in: not yet looked at again.
- **Again:** `sweep '{"at":[34.4],"secs":3.6,"pace":6,"lead":3}' --w=960 --h=540 "--with=&further=1" --out=x`
- **Picture:** `shadow-on-mountain-34.4km-6c14b36.jpg` (before and after, two moments)

## Being looked into
- Holes in the bodies of the herd after 10.3 km (the owner's): not seen yet in small pictures from 9 to 160 m; close-ups are next.
- A meadow that seems to sprout in the first 1.3 s after a jump (18.6 and 5 km, 3872eb1): it may be my own look, which stills the wind at that moment.

## Closed
None yet.

## Looked at, and how
Always: 20261223, each country in its middle (1.7, 5, 10.2, 11.7, 14.5, 18.6, 21.7, 24.4, 27.5, 30.7, 34.4, 38 km), the hour that belongs there, 960x540, `?hold` with `--patient`, wind stilled, RTX 3060.

| countries | pace | height | detail (`further`) | commit | what came of it |
| --- | --- | --- | --- | --- | --- |
| all twelve | 1x, 6 s | walker | 1 | 6c14b36 | pictures looked at. The numbers of this run do not count: it could not see a flicker of one frame |
| all twelve | 6x, 3.6 s (29 m) | walker | 1 | 6c14b36 | no. 3; small changes in grass and its shade in the giant forest and by the maple lakes. One frame in five not compared |
| all twelve | standing, 5.3 s after a jump | walker | 1 | 3872eb1 | no. 2. Its hits at the left edge of the picture were my look's fault |
| mirror flats: 8.5, 10.2, 10.3, 10.5, 10.6 km | standing | walker | 1 | 6c14b36, 3872eb1 | no. 1. The walkers at 10.5 and 10.6 km stand on dry sand and rightly have none |

**Not looked at yet:** detail 2.4; 30x; from 60 m up; looking round; other weather and hours; crossings from one country into the next; other days; the page without `?hold`, with its own loop.

# What the tester found on the painted page

Open faults, worst first; the day is 20261223 unless said. Pictures are in [`findings/`](findings/). Every command begins with `node tools/strata-lab/painted/tester/run.mjs` ([how](tester/README.md)); add `--pack=JOB.txt` for the render desk.

## Open

### 1. Reflections in the salt flats are sliced off, and grow down from the feet as one comes nearer
- **Seen:** horses standing in the film of water have only their legs in it, cut off along a straight level line where the bodies should begin; from 20 m, still. Camels have next to no reflection from 160 to 75 m, the feet from 50 m, most of it from 32 m. So it no longer comes all at once, as the owner saw it, but it is not there "wherever the water lies level".
- **Where:** 10.45 km (horses), 10.2 km (camels, walkers) and 10.3 km (gazelles), 9:30, from a walker's height. In 6c14b36 (10.3 km) and still in 3872eb1 (all three).
- **Again:** `herds '{"at":[10.2,10.3,10.45],"most":4,"far":[110,50,32,20,13,8],"w":600,"h":390}' --w=1920 --h=1080 "--with=&further=1" --out=x`
- **How often:** every herd and group there that stands in the film. The three walkers at 8.5 km were whole from 75 m on (6c14b36).
- **Likely:** `mirror.ts`: a point of a reflection is dropped where the water between us and the figure lies 0.2 to 0.55 m lower or higher than where it stands. A guess from the code, not tried.
- **Pictures:** `reflections-cut-horses-10.45km-3872eb1.jpg` (20, 13 and 8 m), `reflections-camels-10.2km-3872eb1.jpg` (160, 110, 75, 50, 32, 18 and 9 m)

### 2. Animals seem to float: their shadows begin well away from their feet
- **Seen:** on the bright dry sand there is a gap of light between the hooves and the shadow, up to about the length of a leg. Clear from 8 to 20 m.
- **Where:** 10.3 km (horses, camels) and 10.45 km (gazelles), 9:30, 3872eb1 and still in 5b954f5; from 60 m up also the caravan in the dunes (1.72 km, 6:30, 5b954f5), whose shadows lie apart from the camels.
- **Again:** `herds '{"at":[10.3,10.45],"most":4,"far":[20,13,8],"w":860,"h":560}' --w=1920 --h=1080 "--with=&further=1" --out=x`
- **How often:** all four herds that stood on dry ground there, some animals more than others. Not looked at in the other ten countries, nor for people, trees and houses.
- **Cause, tried:** the legs are thinner than what the sharp shadows can hold. Without any bias the picture is the same; with the sharp shadows' square 30 m to each side instead of 80 (so finer) most leg shadows are there and the gap nearly closes. (`feet '{"km":10.45}' --w=640 --h=360 "--with=&further=1" --out=x`, in software.) The caravan stands further off and was not tried.
- **Pictures:** `shadow-off-feet-gazelles-10.45km-3872eb1.jpg`, `shadow-off-feet-cause-10.45km-5b954f5.jpg` (as it is, two ways without bias, finer), `shadow-off-feet-caravan-1.72km-5b954f5.jpg`

### 3. A large plant beside the way goes see-through while it is in full view
- **Seen:** a prickly pear a third of the picture wide lets the red ground through all its pads as one walks up to it: green to brown within a sixth of a second at 6x.
- **Where:** 11.74 km, 10:00, 6x, walker's height, detail 2.4, 3872eb1. The run at 6c14b36 (detail 1) had the same cactus whole.
- **Again:** `sweep '{"at":[11.7],"secs":3.6,"pace":6,"lead":3}' --w=960 --h=540 "--with=&further=2.4" --out=x` (picture `x-slow`)
- **How often:** once, in one walk of 29 m in each country. Not tried at 1x, where it would take six times as long.
- **Likely:** new in 3872eb1: what stands low dissolves from 4.2 to 2.6 m from its foot (`plants.ts`), and a broad plant is still in front of us then. Not tried with that taken out.
- **Picture:** `cactus-thins-11.74km-3872eb1.jpg` (five frames from first to last)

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
None yet.

## Looked at, and how
Always: 20261223, each country in its middle (1.7, 5, 10.2, 11.7, 14.5, 18.6, 21.7, 24.4, 27.5, 30.7, 34.4, 38 km), the hour that belongs there, 960x540, `?hold` with `--patient`, wind stilled, RTX 3060.

| countries | pace | height | detail (`further`) | commit | what came of it |
| --- | --- | --- | --- | --- | --- |
| all twelve | 1x, 6 s | walker | 1 | 6c14b36 | pictures looked at. The numbers of this run do not count: it could not see a flicker of one frame |
| all twelve | 6x, 3.6 s (29 m) | walker | 1 | 6c14b36 | no. 5; small changes in grass and its shade in the giant forest and by the maple lakes. One frame in five not compared |
| all twelve | 6x, 3.6 s (29 m) | walker | 2.4 | 3872eb1 | no. 3; otherwise only small changes in the shade on grass (giant forest, maple lakes) and one in a snow shadow (34.43 km). One frame in five not compared |
| all twelve | 6x, 2.5 s (20 m) | 60 m up | 1 | 5b954f5 | nothing that jumps, one small thing at 34.41 km apart; no. 2 at the caravan. One frame in five not compared |
| all twelve | standing, 5.3 s after a jump | walker | 1 | 3872eb1 | no. 4. Its hits at the left edge of the picture were my look's fault |
| 5, 14.5, 18.6, 21.7, 27.5, 30.7, 34.4, 38 km | standing, 4 s after a jump, wind on | walker | 1 | 3872eb1 | no. 4 again. The rest of what it marked is shadows and grass moving in the wind |
| mirror flats: 8.5, 10.2, 10.3, 10.45, 10.5, 10.6 km | standing | walker | 1 | 6c14b36, 3872eb1 | no. 1, no. 2. The walkers at 10.5 and 10.6 km stand on dry sand and rightly have none |

**Not looked at yet:** 30x; looking round; other weather and hours; crossings from one country into the next; other days; the page without `?hold`, with its own loop.

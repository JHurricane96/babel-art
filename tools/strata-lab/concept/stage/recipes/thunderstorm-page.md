# The thunderstorm in the page

The owner, 2026-12-25, of the film at the pace in between (`scenes/squall.ts --view=mid`, 104 s): "Yes, build it in". What the film does cannot be copied: there the block of cloud is worked out anew in every frame, on the page's own thread (78 ms of 99). This is how it goes into the page (`painted/`).
Before it: `Thunder` in `painted/air.ts`, a picture on one side of the sky that comes in and out with the hour.

## What has gone wrong before, by the owner's word

Clouds that go in steps. A dark smear instead of a cloud, worse on the phone. White or black flashes of the whole screen. Rain from two sources. Animals that seem to run along with the storm.

## How

1. **The storm has its own clock, in seconds, not in metres.** The hour of the day only says when it may begin. From then on 134 s pass at 1x, 6x and 30x alike (104 in the film: its end is slower here, for the owner wished it "a bit more gradual", 2026-12-25; the rain thins out over 15 s, the dark lifts over 30, the sun comes back last, and the clouds go off for 30 more); it stands still when the walk does (pause), and each storm of a day comes once. Whoever jumps into its hours finds it under way.
2. **It is placed by us, not by the land.** Its front line is so far ahead of the walker as the clock says. At 30x (42 m/s) a storm fixed in the land would be run through or run away from.
3. **The block of cloud is filled by a worker**, one every second or so, and the picture goes over from one to the next. (Cells are 75 to 100 m, the towers climb 13 m/s: in a second nothing moves by more than a fifth of a cell.)
4. **The sky's picture is drawn in strips**, as before, behind what is shown. New: each keeps how far off the cloud is, so that what is shown can be moved to where the storm is NOW, every frame. Without that it goes in steps: it comes at 57 m/s, over our heads several degrees a second.
5. **The land's shade is reckoned, not looked up.** The ground may read 16 pictures and reads 16 already (`limits`). So the dark is a function of how far a place is ahead of the front line, with a wavering edge.
6. **One rain.** The veil far off is part of the last step (`passes.ts`), the drops near us are `drops()`; both read the same map (`rainOf`). The page's own rain (`motes.ts`) stays silent while this storm is there.
7. **Lightning:** the strokes of the film, never two over the whole picture within a second.
8. **Animals and birds** get told where the dark comes from and run away from it, before the first drop.

## State, 2026-12-25

Built (`painted/squall.ts`; the worker's part `squallshape.ts` and `../stormfill.ts`). Over snow and ice it is snow that hangs in the air, over the desert sand, and it changes by and by from one country to the next.

| Asked | Answer |
| --- | --- |
| Does the sky go in steps? `warm.mjs do tester/squall.js`, `walk.mjs clouds --weather=storm` | no: a frame changes it by 1.1 to 1.3 times the usual at most; nothing where a new picture or new cells take over |
| Does it come at its hour, once, softly, and go without a trace? Do animals run from it? `tester/squall-day.js` on a day that has one (20261224) | yes; 7 of 8 free herds ran some 300 m, all away from it |
| Textures: `limits.mjs`, also `--lite` | 15 of 16 |
| A filling of the cells, in the worker | 85 ms here |

## Measured on the owner's laptop (RTX 3060, 1920x1080, standing still, `tester/squall-time.js`)

Without it 18.2 ms a frame, clouds coming 19.9, in the rain 21.0 (28 looks into the rain: +3.9 instead of +2.8; the page takes 14, `lite` 8, `?looks=N`). Frames that take in new cells 19.5; the longest 28; never waited for cells.

The first film from a real card showed rain out of a fair sky: the storm's picture is made larger on a quick machine, and the sky went on reading the first one. `tester/squall-sky.js` looks at the sky as it is shown, in three sizes, and finds that. Everything before it had looked at the storm's own picture only. On the trial day it found another fault (2026-12-25): over the floating islands, which count as mountains, it snowed, and the white veil hid the clouds (`snowy` in `motes.ts`).

Not measured: a phone. 20261223 and 20261225 have no storm: checks need `weather=storm` (`&squall=SECONDS`: where its clock begins) or another day.

## Weak

Few flakes near us in the snow. At its edge one country's rain goes over into another's snow in some five seconds, wherever one stands. The far curtain of rain is a haze without a shape. The strokes of lightning stand in the storm: who looks along its edge sees the land light up, but no stroke. For some twenty seconds in the rain the sky is a plain grey.

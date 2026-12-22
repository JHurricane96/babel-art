# Recipe: a hunt at the river

The film: `scenes/river-hunt.ts` (`film.mjs --look=paint --deform=0.85`), 12 s.

**The place.** A river 10 to 30 m wide that runs straight for 45 m or more, with land at least 30 m above it within 120 m on
both sides, a ford under half a metre deep, and a way down to it on one side and up from it on the other.
`npx tsx recipes/river-hunt.ts YYYYMMDD` counts the first three (not yet the ford or the ways in and out). Along 40 km of walk:

| world | river spots | straight, 6 to 45 m wide | 12 m of land on both sides | 30 m |
| --- | --- | --- | --- | --- |
| 2026-12-22 | 45 | 45 | 44 | 40 |
| 2026-12-23 | 53 | 53 | 43 | 33 |
| 2026-12-24 | 49 | 26 | 7 | 3 |

So walled rivers are common. The scene has not been tried on one yet.

**What stands there.** The camera a metre over the water on the low side, looking up the river. White birds in the shallows
25 to 50 m up. The four on a ledge of the wall, 15 to 20 m up, by one pine. Trees only on ledges.

**What happens** (seconds of the world; the film runs them slowly, slowest at the leap):

1. The herd (26) comes down on one side and crosses about 20 m off, going a little toward us.
2. The birds go up as it passes them, in widening turns, up through the light.
3. The last antelope takes a way of its own nearer to us (about 10 m) and leaps, 1 s in the air, 1.75 m up.
4. The cat runs the same way half a second behind, springs out of the shade as the antelope is highest, and comes down short.
5. It stands in the water; the river settles.

**Its light and weather.** A clear morning; the gorge in blue shade, with sun let in only at the ford, on the ledge, on one
piece of wall and at the head of the gorge. Faint wind down the river.

**How often.** At most once a day, and not every day. The herd crossing without the cat can come more often, and is most of the picture.

**Cheated for the film:**

- The sun's gaps (`sun.gates`) are drawn where the picture wants them. In a real gorge they follow from the walls and the hour:
  look for an hour at which the ford is lit and the wall behind it is not.
- Slow motion (`film.clock`): on a live page this is the director's choice, and all that moves has to agree to it.
- The leap and the spring are timed to each other by hand. A rule needs both ways, the place where they are closest, and
  the moment, and sets both out backward from it, as the scene does (`HIGH`).
- The animals do not feel the water: they run on its bed.

**What it costs live** (NVIDIA L4): 99 frames a second at 1920x1080, 66 at 2560x1440, 35 on four screens. It was 22 there when the light in the
air was asked for at 64 points along every line of sight; with `sun.gates` it is now 22 points (`stage.ts`, `finish`), and under the brushwork the
difference does not show (compared on the river of birds, not on this film). Shade and shafts are still over a third of the frame: drawing them at
half the size is the next thing to try.

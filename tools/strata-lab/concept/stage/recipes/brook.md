# Recipe: by the brook

The film: `scenes/brook.ts` (`film.mjs --look=paint`), 20 s. What lives by a stream in a wood on any morning, and the minute a fox comes by.

**The place.** A stream 4 to 8 m wide with a step of about a metre, trees round it, a grassy bank in the sun. `npx tsx recipes/brook.ts YYYYMMDD`
counts, every 100 m along 40 km of walk:

| world | on grass | in a wood | where they meet | stream and trees within 60 m | and it falls 0.7 m in 14 |
| --- | --- | --- | --- | --- | --- |
| 2026-12-22 | 120 of 400 | 115 | 33 | 61 | 59 |
| 2026-12-23 | 182 | 75 | 41 | 2 | 1 |
| 2026-12-24 | 143 | 118 | 31 | 2 | 2 |

The whole picture needs the stream, so it depends on the day; rabbits, squirrels, deer and the fox do not, and have a place on every one of these days.
The fall is counted from the water's level: the land has slopes there, not a step, which would have to be made. Not tried on real land.

**What goes on**, each on its own (`hops.ts` and `steps.ts` move them, `wild.ts` has their bodies):

| what | needs | how often |
| --- | --- | --- |
| Rabbits nibble, shuffle on, sit up to look; at an alarm all sit up, not at the same moment, and bolt in low bounds of 2 m at 7 m/s, leaning into their turns | grass near trees or shrubs, a way out of sight 8 to 12 m off | every grassy edge |
| A squirrel along a fallen tree in runs of three or four bounds and dead stops, a leap to a trunk, a look, and up round it | a fallen tree by a trunk, or any trunk | every wood |
| A hind and her fawn graze, look up in turn, and go off in leaps of 4 to 5 m, the fawn a little later | a slope with light behind it: they are seen dark against it | most woods |
| A shoal goes round the pool side-on to us, swimming (`trout.ts`), seen through the water (`water.clear`); it scatters when the fox comes down | a pool 0.5 m deep or more, clear water, pale gravel | every pool |
| Now and then one of them leaps the step (twice in the film, 14 s apart) | a stream that drops | a few times an hour |
| A fox trots in, stops with a paw up, stalks low, leaps on a fish with both fore paws, misses, shakes its paw | a shallow edge of still water | once or twice a day |
| A small blue bird down the stream | a stream | once a stream |

**The order is what makes it one thing:** quiet, the squirrel drawing the eye across; at 8.6 s the first rabbit sits up, before we see why; at 9.3 s they go; the fox alone; its leap at 15.7 s; nothing.
On the live page the walkers themselves can be the alarm.

**Its light.** A summer morning, sun from behind the right shoulder through gaps in the crowns (`sun.gates`: say where the gap falls at height 0, so for ground 3 m up move it 3 m away from the sun). The
animals stand in the gaps, or dark against the light beyond, as the deer do.

**Cheated for the film:** rabbits are drawn about 1.5 times their size, the fox 1.4, squirrel and fish about twice, or the brushes paint them out; each falls as much faster, or it would seem to float. Nothing is
slowed down. The crowns cast no shadow, and the near ones have only the sprays laid over them, not their own leaves.

**Weak:** the squirrel is small on the trunk; the deer go out of the picture while the camera turns to the fox.

**What it costs live** (NVIDIA L4), measured on its first version, before the clear water and the shoal: 99 frames a second at 1920x1080, 68 at 2560x1440, 36 on four screens.

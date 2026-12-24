# Recipe: loose hills

The film: `scenes/aloft.ts` (`film.mjs --look=paint`), 20 s. Hills hang loose over a sea of cloud at sunrise. People live on them, and one can walk from our edge to the highest. A great ray swims up out of the cloud, past the four who watch and away.

**The place.** A high edge with land 80 m or more below it over a wide side: the cloud lies in there. `npx tsx recipes/four-places.ts YYYYMMDD` counts, every 200 m along 40 km of walk (200 stops): 143 on 2026-12-22, 121 on
the 23rd, 58 on the 24th. So **a morning over the clouds can be had on any day**, with or without the hills and the ray.

**The hills** (`isles.ts`: `isle`, and `topOf`, `edgeOf` to set things on them). No two alike in size, shape or use; each has one thing one knows it by:

| hill | across | what it is |
| --- | --- | --- |
| landing | 15 m | a hut and one pine; the first bridge ends here |
| village | 72 m | twelve houses on three steps of ground, a great blossoming tree, the stream |
| spring | 30 m | a crag; water comes out of the rock into a pool |
| needle | 17 m, 84 m deep | a watchtower |
| mills | 46 by 62 m | fields in strips, two windmills that turn, a barn |
| garden | 18 m | rows of one crop |
| wood | 68 m | dark pines, half sunk in cloud |
| crown, slab | 66 to 140 m | far off: a hall with towers; ruins |

**The way from one to the next,** so that in the world one could get on and off: from our edge a *rope bridge* (31 m, 11 m down) to the landing; *ten loose stones* with a rope to hold (72 m, 8 m down) to the village; *a stair of 13 stones* that
winds 53 m up to the spring, with steep stairs of planks between them; a *rope bridge* (53 m) on to the needle; a *plank bridge* (63 m, level) from the village to the mills. `steps` lays the stones (straight, bent or winding), `handrail` the rope,
`ropeBridge` the bridges. The far hills have no way yet.

**For the world.** What the walk can do (the lead, 2026-12-24): one way without forks; no steeper than 0.45, better 0.3; no step over 0.3 m; bridges 2.4 m wide or more, 46 m long at most as of now; 3 m clear over an island; the camera 4 to 5 m
over the feet; under some 20,000 triangles an island near by, 3,000 from far off. **The film does not keep to all of that.** Measured, and what to do:

| part | in the film | for the world |
| --- | --- | --- |
| rope bridge to the landing | 28.9 m along the ground, 11.3 down, sags 3.2: steepest 0.83; 1.5 m wide | landing 6.3 m higher, sag 1.6: steepest 0.39; 2.4 m wide |
| loose stones to the village | 71.6 m, 7.8 down: 0.11; steps up to 1.6 m, gaps of 2 m | one sloping line to tread on (14.1 down then: 0.20), stones set to it, planks over the gaps |
| the way over the village | 82 m, 11.8 up; 10 m of it too steep, where it meets the walls of the steps (up to 3.7) | a ramp cut slantwise into each wall: 19 and 21 m long at 0.3 |
| bridge to the mills | 62.6 m, steepest 0.27; 1.5 m wide | the mills 17 m nearer, or longer bridges allowed; 2.4 m wide |
| stair to the spring | 52.8 m up at 0.86 | not on the way: seen from below. If it shall be walked: 117 m at 0.45, two turns at 9.5 m |
| triangles, bare ground | village 61,000, spring 47,000, mills 17,000, others 5,000 to 12,000 | `fine` larger for the first two |

So one way: edge, rope bridge, landing, stones, village, mills, and down to the land again beyond them (that last piece is not in the film). Heights as formulas: a bridge from A to B with sag `s` is, at the part `u` of its way, `A.y + (B.y - A.y) u - 4 s u (1 - u)`;
an island's top is `topOf(isle, x, z)` in `isles.ts` (x and z from its middle), its rim `edgeOf(isle, angle)`. The table's last column is arithmetic; nothing of it has been drawn or walked yet.


**The water can be followed** (`streams.ts`): it springs from the crag, stands in a pool, falls (`plunge`) to the village, runs through it over a pool (`rill`), and goes over the edge, 6.6 m wide. A `plunge` is clear where it bends over the
lip, breaks into strands that fall faster the lower they are, spreads, and is mist before it is down. The rock behind it is wet and dark.

**The cloud** (`cloudsea.ts`) drifts and turns over. It no longer pours over a pass: the mountain looked like where it came from. Near land its heaps lie low (`calm`), and thin mist hangs where the two meet, so that there is no hard line.

**What goes on.** Three people cross the bridge; flags; smoke; sails turning; five great birds in a line that come in over the mills, cross the gold
about the sun and are gone over the top by 9 s. They are dark on the brightest of the sky: that is where a bird reads (seventy small white ones shimmered; nine large white ones low over the cloud turned blue in the shade and were lost). At about 9 s the ray comes up, passes 45 m from us at 11 s
and turns away along the mountain with two lesser ones after it.

**The ray** (`ray.ts`) is 42 m across and beats once in four seconds; the wave of the beat runs out along the wing, and its tail lies where it has just been. It banks as it turns.

**Light.** Sun 8 degrees up, rose and gold; the cloud's shadows blue and violet. No other film has these colours.

**How often.** The cloud: many clear mornings in high country. The hills: a country of their own, some days long. The rays: every few days there, always going the same way.

**Weak:** the grass on the hills is one plain green from far off; the ladders between the stones of the stair are thin.
**What it costs live:** not measured since the hills were made anew. Filmed on an RTX 3060, each frame took 106 ms of the processor before anything was drawn (the mist scene: 8): what `moving` makes anew each frame would have to become `flows` first.

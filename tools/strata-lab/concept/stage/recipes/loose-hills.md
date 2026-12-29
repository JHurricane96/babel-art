# Recipe: loose hills

The film: `scenes/aloft.ts` (`film.mjs --look=paint`), 20 s. Hills hang loose over a sea of cloud at sunrise. People live on them, and one can walk from our edge to the highest. A great ray swims up out of the cloud, past the four who watch and away.

**The place.** A high edge with land 80 m or more below it over a wide side: the cloud lies in there. `npx tsx recipes/four-places.ts YYYYMMDD` counts, every 200 m along 40 km of walk (200 stops): 143 on 2026-12-22, 121 on
the 23rd, 58 on the 24th. So **a morning over the clouds can be had on any day**, with or without the hills and the ray.

**The hills** (`hills.ts` says where each hangs, how its top is shaped and what is on it; `isles.ts` makes them). No two alike in size, shape or use; each has one thing one knows it by:

| hill | across | what it is |
| --- | --- | --- |
| landing | 15 m | a hut in long grass with poppies; the first bridge ends here |
| village | 72 m | twelve houses on three steps of ground, a great blossoming tree, the basin, the stream |
| spring | 30 m | right over the basin: a crag; water comes out of the rock into a pool and falls from its lip |
| needle | 17 m, 84 m deep | a watchtower |
| mills | 46 by 62 m | fields in strips, two windmills that turn, a barn |
| garden | 18 m | rows of one crop |
| wood | 68 m | dark pines, half sunk in cloud |
| crown, slab | 66 to 140 m | far off: a hall with towers; ruins |
| headland | 95 m | land again: its foot stands under the cloud |

**What each thing is known by,** for whoever draws it again for the world:
- *Houses:* tall for their width, a steep roof in rust red, walls of boards in cream or tan, on feet of stone. **Never a face:** no two windows side by side over a door; one window to a side, or two above each other. One in four is lit. Each at its own turn, no two alike in width and height.
- *Gate:* two dark posts and one beam, a lantern hung inside each post. Plain timber, no red paint and no curved top: that made it a gate of one country.
- *Mill:* a white tower that narrows, a brown cap, four bare sails that turn once in 9 to 12 s.
- *Watchtower:* round, pale stone, a flat top with a few teeth; as wide as the rock it stands on, as if grown out of it.
- *Hoist:* two poles that lean out over the rim, a rope, a round basket with one person in it. It was hard to see in the film: larger, and darker than the sky behind it.
- *Colours:* rust red, cream, dark timber, grey-violet rock, green; one pink tree to an island at most. Blue is left to the cloud and the rays.

**The one way over them** keeps to what the walk can do (the lead, 2026-12-24: no steeper than 0.45, better 0.3; no step over 0.3 m; bridges 2.4 m wide or more and 46 m long at most; no forks). `npx tsx recipes/loose-hills-way.ts` walks it in numbers in 2 s and
says BAD where it breaks a rule, where a tree or a house stands too near, and where a house stands in the water or half over a wall. As it is:

| piece | along the ground | up | steepest |
| --- | --- | --- | --- |
| rope bridge from our edge | 29 m | -6.0 | 0.41, only near its ends |
| over the landing | 13 m | 0 | 0.10 |
| seven stones, planks from each to the next, ropes on both sides | 74 m | -12 | 0.17 |
| village, to the stream | 14 m | 0.2 | 0.02 |
| footbridge over the stream | 10 m | 0 | 0.14 |
| village, up two ramps cut into the walls of the steps | 76 m | 11 | 0.29 |
| rope bridge to the mills | 39 m | 1.6 | 0.30 |
| over the mills' hill | 50 m | -1.2 | 0.32 |
| rope bridge to the headland, and up it | 43 m, 94 m | 13 | 0.27 |

`wholeWay()` in `hills.ts` gives it as points to tread on; a bridge from a to b that hangs by `sag` is at the part `u` of its way `a.y + (b.y - a.y) u - 4 sag u (1 - u)` high; a hill's top is `topOf(hill, x, z)`, its rim `edgeOf(hill, angle)`.
To the spring one does not walk: a basket goes up and down on a rope from an arm at its rim (`HOIST`). **Still to do for the world:** the village's ground is some 60,000 triangles and the spring's 47,000, where 20,000 are wanted near by and 3,000 far off (`fine`, larger numbers are finer).

**The water** (`streams.ts`). It can be followed from the rock to the cloud. **The falls drop as water does:** each leaves its lip level at some 1.7 m a second and lands 5 m out after 50 m of fall (`FALL`). That is why the spring hangs right over the basin.
And a fall of 50 m makes a mess: where it strikes (at some 30 m a second) the basin boils white and throws rings outward (`churn`), gouts go up 15 m and come down again by their weight (`spray`), a cloud of torn heaps climbs higher than the houses and drifts
off over the edge (`billow`); the rock round it is bare, dark and wet, moss beyond, and no house stands within 8 m of the water. The basin lets go of it over rapids between boulders; only by the footbridge is it a stream again. The great fall at the edge
(`plunge`) is clear where it bends over the lip, breaks into strands, and is mist before it is down.

**What grows** (`meadow` in `hills.ts`): never one green. Rank and dark in the hollows, gold and rust where it dries, moss in the spray, bare by the paths, flowers in drifts, each hill with its own mixture; long grass that moves on the landing and in the village.

**The cloud** (`cloudsea.ts`) drifts and turns over. It no longer pours over a pass: the mountain looked like where it came from. Near land its heaps lie low (`calm`), and thin mist hangs where the two meet, so that there is no hard line.

**What goes on.** Three people cross the bridge; flags; smoke; sails turning; a basket going up to the spring; five great birds in a line that come in over the mills, cross the gold
about the sun and are gone over the top by 9 s. They are dark on the brightest of the sky: that is where a bird reads (seventy small white ones shimmered; nine large white ones low over the cloud turned blue in the shade and were lost). At about 9 s the ray comes up, passes 45 m from us at 11 s
and turns away along the mountain with two lesser ones after it.

**The ray** (`ray.ts`) is 42 m across and beats once in four seconds; the wave of the beat runs out along the wing, and its tail lies where it has just been. It banks as it turns.

**Light.** Sun 8 degrees up, rose and gold; the cloud's shadows blue and violet. No other film has these colours.

**How often.** The cloud: many clear mornings in high country. The hills: a country of their own, some days long. The rays: every few days there, always going the same way.

**Weak:** the planks between the stones are hard to make out from our edge; the basket is small and pale against the hill behind it; the headland is only seen in the first seconds.
**What it costs live:** not measured since the hills were made anew. Filmed on an RTX 3060, each frame took 142 ms of the processor before anything was drawn (the mist scene: 8): what `moving` makes anew each frame would have to become `flows` first.

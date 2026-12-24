# Countries: what makes one place unlike the next

_2026-12-23. The owner: "This looks much better. Let's merge it." The twelve are in `main` (#34). What they asked for next
(placement, borders, richer dunes and ice) is on the branch and on the [test page](https://claude.ai/artifact/NLPzGt9cVUFVhs5qFuLkyc).
[Pictures: each beside what there was](https://claude.ai/artifact/PQaoxk44EySHdUD2qeqCcx)._

The owner (2026-12-23): too much of the walk is grass and trees, nobody may be bored in five seconds, and a biome must
say at a glance what it is: "if there's a desert, it needs to have sand dunes".

## Why it all looked the same

- **The land had one shape.** A biome was a name, a tint and a mix of plants on the same rolling land. The "Dune sea" had
  no dunes, the "Jungle among limestone towers" no towers.
- **Too many, too alike.** 65 names, several of them in one view, most of them kinds of grass or scrub.
- **Little was going on.** On the first 8 km of 2026-12-23 nothing alive or built stood in the picture, large enough to
  notice (3% of its height), 62% of the time; the longest such stretch was 8 minutes at 1x (`walk.mjs dull`).

## What a country is now

Some 5 km across, with a shape of land, a ground, a light, plants, animals and houses of its own
([`regions.ts`](../tools/strata-lab/painted/regions.ts)). A day's walk passes through all twelve.

## Which lies beside which

The owner: "desert right next to ice/fire or Golden plains on mountains don't make sense. Need to balance realism and
interestingness"; and, of the first try, "there's literally a fire place next to ice". So the day is planned (`choose` in `regions.ts`):

- **All twelve, once each**, in an order where each may lie beside the last (`BESIDE`), and none is much warmer or colder than the
  one before the last (`WARMTH`, `CLASH`): a volcano behind a narrow range was seen from the ice. 328 orders are left.
- **Of those, the one that suits the land best:** each country has a climate and a height it likes and a share of the day; the day
  begins where the world's own climate fits. The dice then make one day unlike the next.
- **Beyond the way** the rest of the world is filled by the same rules, counting what lies within some 3 km.
- **The land comes along:** each country is levelled to a height of its own, its lakes with it, so that plains are not on mountains.
- **Borders are a kilometre wide:** one country's ground comes in patches into the next, large, then small, then single tufts.

`parts.ts` lists a day's countries and what is still too near to what; `ways.ts` says whether all of it can be walked.

| Country | One knows it by | Its big moment, to be built |
| --- | --- | --- |
| Sand dunes | rows of dunes, crests, ripples, star dunes, two colours of sand, an oasis or two by the way | a wall of sand comes over the crest |
| Red rock towers | blocks and pillars on a red floor | goats leap from pillar to pillar (concept film) |
| Mirror flats | salt under a film of water one walks through | thousands of flamingos go up |
| Golden plains | level, straw-gold, heaps of granite | the great herd before a storm (concept film) |
| Jungle towers | stone towers with green heads, mist | a trunk is a giant's leg (concept film) |
| Rice terraces | hills in steps, fields that mirror the sky | lanterns at dusk |
| Giant forest | trees of 45 to 70 m, ferns, mist | a river of birds (concept film) |
| Flower hills | bands of poppies, lavender, mustard; windmills | a gust lifts the petals |
| Fire land | black ash, cones, rivers of lava | a cone goes off |
| High peaks | horns of rock over snow | an avalanche (concept film) |
| Blue ice | a frozen sea with blocks of blue ice, clear cracked ice, northern lights when the sun is low and a ring round it when it is high | northern lights and the herd of light (concept film) |
| Red maple lakes | red woods round still lakes | a camp at night, fireflies (concept film) |

## Something always going on

Herds and travellers now come twice as close together: nothing alive or built in the picture 25% of the time, at most 3
minutes long (first 12 km). **Goal: never a minute without**, on three clocks: every few seconds something moves; every
minute or two a small scene (a chase, a caravan, farmers at work); once in every country its big moment.

## Order

1. **The countries**: built, all twelve stay. Dunes and ice were "too plain": the first answer is above, the second are the artist's great things, on the test page since 2026-12-24: stranded ships, bones, drowned ruins, carved rock and striped camps in the dunes; ships in the ice, arches, spires, frozen falls, dog sleds and seals on the ice. They take turns, three or four on a walk through (one is in view a quarter of the time). The concept session has eleven stills of ideas for the owner to choose from.
2. **Life up to the goal**, with small scenes, not only animals that stand and graze.
3. **The big moments**, first those that exist as films: avalanche, giant, river of birds, goats.
4. **Three faces for each country** (dunes: star dunes, an oasis, half-buried ruins).
5. **More countries**: sea cliffs with a real sea (the walk never reaches the coast today), a misty moor.

Checks: `parts.ts` (which countries a day has), `ways.ts` (can all of it be walked), `landform.ts` (the bare shapes, in
seconds), `walk.mjs dull`. `&land=old` on the page's address draws the land as it was.

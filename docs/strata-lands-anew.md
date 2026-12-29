# Lands made anew each day

The owner, 2026-12-29: "Ideally a lot of stuff should be generated while still being striking and distinct"; "I'd just want a land to feel like the same kind of
place. Agreed that for a biome, fix one thing and vary the rest"; "make sure no biome is fixed".

## Where we are

- **The twelve older lands** are rules on the world's own coordinates: another piece of them every day. They vary, and few of them strike: nine have no great thing
  (counted over sixteen days: hamlets, small things by the way and single houses, some two a kilometre).
- **The seven newer lands** are compositions told in metres along the way (`painted/newlands.ts`, `caves.ts`, `canyon.ts`, `cavern.ts`, `cloven.ts`, `island.ts`, `marks.ts`), with fixed numbers and
  fixed seeds. They strike, and are the same every time. Ground compared at 1160 places each, on eight days: canyon 99.9% alike, caves 99.8, sea cliffs 99, high pass 98, islands 92.
  On the moor and in the flooded forest the ground varies, but ring, castle and stilt village always stand at the same metres.

## The rule

**What one says about a land in one sentence stays. All else is made anew.**

| Land | The sentence |
| --- | --- |
| Great canyon | One walks at the rim of a canyon, goes down into its wall, and comes up again |
| Glowing caves | One goes through a mountain, past light that grows |
| Sea cliffs | A white wall over the sea, and once one stands at its foot |
| High pass | Up out of one country, over the snow, down into the next |
| Floating islands | From island to island over a sea of cloud |
| Flooded forest | A forest that stands in water, crossed on planks and stones |
| Misty moor | Wide and low, things loom out of the mist |

## How

1. **Scenes.** Each land has a stock of 8 to 12 *scenes*: a stretch of 200 to 900 m with one idea (canyon: hanging bridge to a rock left standing, stair in the wall, town under the
   overhang, garden spring, dwellings in the far wall, river bend from above, arch, dry fall, narrow slot, giant bones, cable over the river, bench with goats). What is there now becomes the first of them.
2. **Measures.** A scene has no fixed numbers but ranges: how deep, wide, long, how many, which side, how far apart, how old, lived in or left. Taken from the day's seed.
3. **A score** for the day, as in music: four or five scenes in an order that has a rise and a fall. What opens, what closes; the *great thing* between half and three quarters of the way,
   seen from afar before one is there; wide after narrow, quiet after great; never the same first scene two times running. One rare scene in each land that comes perhaps once a month.
4. **Many, and the best kept.** Beforehand some 24 scores are laid out for a day, the ones that fail a check are thrown away, and of the rest the best is taken: how far one sees and how often, how much height there is
   in view, the great thing in sight from two places or more, no 400 m without anything, unlike the last three times the land came. This runs with the worlds (`worlds.mjs`) and costs the page nothing.
5. **What stands there follows the scenes** (`marks.ts`): a scene brings its own things, their places given in the scene's own metres.

### In the code

- One file for each land, `painted/lands/NAME.ts`, with `scenes`, `order`, `worth`; one frame for all, `painted/lands/score.ts`: `scoreOf(land, seed): Score`, where
  `Score = { land, side, long, scenes: { name, from, to, measures }[] }`.
- Today's constants (`CANYON`, `SPRING`, `TOWN`, `CAVE`...) become what a score says. The land is asked at millions of places, so a score is laid out once for a day and then only read (as `setLand` and `withTables`).
  Worker, page and Node take the same one: it lies in the day's file, and a page that has no file reckons the same from the seed.
- `placed` and `told` stay as they are: a land goes by the way.
- One land after another can go over; the others stay as they are meanwhile.

### How we know that it is good

- `npx tsx painted/sums/alike.ts DAY DAY ...`: how alike a land is on two days, by its ground and by where its great things stand. Today 0.98 to 0.999. To reach: under 0.5, and no great thing within 150 m of where it stood the last three times.
- All that is checked for a day already: no steep or blocked road, nobody through anything (`touch`), leaps and planks, dry feet, no jolts, roofs.
- **A sheet of twelve days**: the great view of each and a map of its scenes, side by side. For the owner: is each of them striking, and is each another place?
- More days, fewer eyes: before a batch the checks run over the next sixteen days, not five.

## In what order

1. **The great canyon**, to find the way of working: score, measures, five more scenes. The owner sees twelve days of it side by side.
2. **The other six side by side**, two to a hand, once the owner likes the method.
3. **A great thing for each older land that has none**, at the same time by the asset artist and with the same measures-not-numbers rule: hot springs (fire land), a gate and lantern steps (rice terraces), salt cutters and a landmark that doubles in the water (mirror flats),
   a monastery on an edge (high peaks); then maple lakes (beaver dam, waterfall steps), flower hills (sinkhole or a hill town), red rock towers (stone bridges), jungle towers (ruined city), golden plains (white bluffs with bison, or piled boulders with lions).
   The list of new places from 25 December is used up here.
4. The older lands get a loose score of their own: where their great thing stands, and quiet between.

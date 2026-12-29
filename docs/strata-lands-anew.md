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
4. **Good by its rules, not the best of many** (changed 2026-12-29, on the owner's word about the animals: "this seems like a cheap shortcut that could get expensive"). A layout is laid by rules that make it right: the great thing between half and three quarters of the way, nothing on
   top of another, no way steeper than before. If one still has a fault, the next is tried, twelve at most, and the first without a fault is taken. It costs 7 ms a day for the canyon, under 1 ms for caves, cliffs and pass. What must not come twice running (the great thing, what one meets first) goes round by the date.
5. **What stands there follows the scenes** (`marks.ts`): a scene brings its own things, their places given in the scene's own metres.

### In the code

- `painted/lands/score.ts`: `Dice` (the day's chance), `Scene`, `LandOf` (`lay` and `faults`), `chosen`. Each land has its layout as one object that is only read while the land is asked: `CAN` (`lands/canyon.ts`, what stands there in `lands/canyon-things.ts`), `CAVE` (`caves.ts`),
  `COAST` and `PASS` (`newlands.ts`), moor and flooded forest in `lands/`. `LAID` in `regions.ts` lists who sets which.
- Which of the tries it was lies in the day's file (`LandData.scores`); `shapeOf` sets it for the page, every worker and Node; a page without a file finds the same from the seed. **Every layout is set once when its file loads:** on a day without a land somebody still asks (the road asked where the caves begin, and no world was made).
- In the canyon, places are told toward the gorge (`inCanyon`), not to the right: on some days the way goes over the gorge on a hanging bridge, and from there on it lies on the other hand.
- `placed` and `told` stay as they are: a land goes by the way.
- One land after another can go over; the others stay as they are meanwhile.

### How we know that it is good

- `npx tsx painted/sums/scores.ts --land=NAME --times=20 --map=OUT.png`: the layouts of twenty days, by the land's own shape, with maps, in 15 s; `sums/alike.ts DAY DAY ...`: the same on days as they are made.
  Two numbers, always both. *Raw*: heights compared as they are; a canyon falls away on one side and is level on the other whatever else it does, so this alone cannot come near 0. *Own*: with what all days of a land have in common taken out.

  | Land | raw before | raw now | own before | own now | days |
  | --- | --- | --- | --- | --- | --- |
  | Great canyon | 0.999 | 0.61 | 0.997 | 0.16 | 12 |
  | Glowing caves | 0.997 | 0.53 | 0.997 | 0.38 | 16 |
  | Sea cliffs | 0.99 | 0.54 | not measured | 0.21 | 12 |
  | High pass | 0.98 | 0.43 | 0.974 | 0.28 | 10 |

  Moor and flooded forest: 0.16 and 0.34 raw over 20 days (the lead's sum). The floating islands: only the valley under them is measured, 0.81 raw; what changes there is the order, places and heights of the islands, which this does not see.

  (Before: on days as they were made; now: on the land's own shape.) The first target, "under 0.5", was set for *raw*, before this was known, and the canyon, the caves and the cliffs miss it. Aimed at instead: *own* under 0.4 on the mean. Single pairs of days still come out much alike, 0.75 to 0.93 *own* at most: to be looked at.
  Great things within 150 m of where the same stood the last three times: canyon 10 of 54, cliffs 2 of 22, pass 10 of 22, caves 24 of 33 (those have the least room).
- `npx tsx painted/sums/bare.ts`: on how much of the misty moor nothing but specks is in view (70% before, 29% now). What may not stand in its place has to stand elsewhere: dropped, it left 900 m of bare heath.
- **Walk a land whole, in pictures** (`acts/sheet.look.js`, one every 300 m; 29 December and 4 January, looked at on 29 December): single views had all been good, and the walks showed what they hid. The cliffs' white wall was a thin line for 3 km (now the way is near the edge for
  half of every bay and the headlands stand out steeply); a quarter of the caves' land was cave (now two or three halls on most days, and little meadow behind them); the pass had 2.5 km of meadow with nothing near (now something every 120 to 220 m, as on the moor), and its great lake was hardly ever in the picture.
- **The second walk** (30 December to 5 January, six days, the same evening): the islands are the strongest land. Weak were: the canyon's plain, where one goes near the rim and yet sees no gorge (into it on 44% of the way over the plain, now 57%, `sums/gorge.ts`, twelve days; what took it away was above all the side canyon, for which the rim
  went back 100 to 150 m); the pass's great lake, which lay outside the picture (37 degrees to the side); and the kilometre behind the islands' last wall, which was bare. *A lesson:* the first count of the lake was made on the land's own shape, straight on, and on days that have no pass at all (11 January is a day of caves). The road bends, and the picture
  holds 36 degrees to each side: count on the day's own world (`openDay`), and look.
- **What was learnt on the first day:** a check is worth what it has been shown to find. `party` passed on a moor where the camera went through a pine, because the walk began elsewhere: start from several places, and run it on the faulty version first. And every day that is shown gets `steep` and `touch`, not a few: a wall behind the canyon's lookout stood on two days of twelve.
- `npx tsx painted/sums/views.ts DAY.bin OUT.js --land=NAME`: has the page draw a day's land from its best places, by its layout.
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

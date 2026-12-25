# Four new lands, to build rough versions from

2026-12-25. Asked for by the lead, for the four lands the owner wants begun side by side: sea cliffs (with the fjord as a stretch of them), great canyon, misty moor, flooded forest. What the owner said of them: `closer.md`.

**The shapes are code, not words:** `../newlands.ts`, each a function in the manner of `painted/regions.ts` (world noise from `vista/common.ts`, a height and the water's level). They have been walked through on the stage
(`scenes/four.ts`, `--view=coast@1500,86,9`: 1500 m into it, looking 86 degrees to the right of the way, from 9 m up). Two of them go by the way, so they are asked with `s` (metres into the land, 0 to 5000) and `d`
(metres to the right of the way; less than 0: left). Mirror `d` by the dice of the day, so that the sea is not always on one side. Heights go by the way's: nothing within 7 m of it is steep.

The entries below are proposals in the tables' own words; colours are taken from the pictures, the numbers of the light are translated by eye and not tried on the page. **Not tried: anything on the live page.**

Walked and measured (every 5 m of 5 km, 2 m to each side of the way):

| | The way's height | Steepest along it | Height of 20 m and more within 60 m of it | Cost of a point here |
| --- | --- | --- | --- | --- |
| coast | -60 to 8 m | 0.12 | on 46 % of the way | 8.4 us |
| canyon | -118 to 0 m | 0.12 | 90 % | 5.4 us |
| moor | 0.6 to 5.4 m, and the brook | 0.12, but 0.34 into the brook: a bridge | nowhere, on purpose | 3.0 us |
| flood | 0.5 m, and the channels | 0.28 into the channels: planks | nowhere | 2.0 us |

## 1. Sea cliffs, and the fjord


**What it is in one look:** a white wall over a bright sea, always to one side of you; turf on top as short as a carpet; needles that stand in the water.

### Shape (`coast`)

| Metres in | What | Numbers |
| --- | --- | --- |
| 0 to 2300 | the way goes along the edge, 58 to 70 m over the sea | the edge comes and goes: **bay and headland by turns, 430 m from one to the next**. In a bay the way is 13 m from it, a headland stands out 90 to 150 m. That is what shows the wall: from a bay one looks at the next headland. With a straight edge one walks on a meadow and sees no cliff (tried) |
| 1500 | the cleft for the village | cut in from the sea to 18 m from the way, 24 m wide at the bottom, three steps on each side at 2, 10, 19 and 29 m that take houses, then the bare wall |
| 2350 to 2920 | the way goes down | from 60 m to 2.4 m, 1 in 10 |
| 2900 to 3700 | the bay the sea has left | wet sand, level to half a metre over 600 m, water in its hollows; the island 330 m off, 74 m high, 160 m across |
| 3700 to 4250 | up again | to 54 m, 1 in 10 |
| 4000 to 5000 | the fjord | the edge keeps 19 to 31 m off; the water is some 190 m wide; beyond it a wall of 300 to 400 m, ribbed every 74 m; behind us a mountain of 250 m |

- The wall itself falls in 6 to 8 m, with one ledge at half its height where a soft bed has gone back; heaps of 2 to 7 m at its foot; then flat rock with pools, 30 to 60 m of it; then the sea floor.
- Needles: one to every 190 m of coast, in two of three; 42 to 190 m out, 12 to 30 m thick, half as high as the wall to a little higher.
- An arch cannot be a height: it is a thing to set (below), with one foot at the wall.
- Steepest within 6 m of the way: 0.11. The faces are upright, so the ground needs stone there and no plants.

```ts
{ name: "Sea cliffs", biomes: ["Sea cliffs"], zones: { [Z.OCEANIC]: 1.1, [Z.CONTINENTAL]: 0.4, [Z.MEDITERRANEAN]: 0.4, [Z.BOREAL]: 0.4 }, keep: "level", rock: ROCK.LIMESTONE },
BESIDE   "Sea cliffs": ["Flower hills", "Misty moor", "Giant forest", "Red maple lakes"]
WARMTH   3.4      LIES  [62, 1.05]: then the shape's sea is at 0, as the world's      HOUR  [0.35, 0.08], the sun on the wall
kind()   slope > 0.8 ? KIND.ROCK : h < level + 3 ? KIND.SAND : KIND.GRASS
```

### Ground

```ts
Look     { ground: "grass", grass: "#7f9a50", earth: "#d2b48c", bloom: "#e889b0", flowers: 0.05, shrubs: 0.004, tufts: 0.5, tall: 1 }
floors   "Sea cliffs": [["#a8b068", 0.34, 24, 1], ["#e4a8bc", 0.14, 9, 1]]          // straw in the turf; cushions of pink thrift, most of them near the edge
own      "Sea cliffs": { stone: "#ece7da", share: 1, bare: 0.3, pure: 0.6 }
```

- **Chalk:** beds 3 m thick, `#f7f3ea #ece7da #fbf8f0 #dedacd #f1ede2`, between them a thin broken line of flint `#8f8778`; upright cracks `#a8a498` every 3 to 5 m; green with weed `#5c6a3c` up to 4 m over the water.
- **The fjord's stone is another:** slate, `#4a5662 #6a747c #3a4450`, with green `#4c7040 #789048` where it is less than upright, snow from 330 m up. Go over from one to the other between 3700 and 4200 m.
- Sand at low tide: `#c8ac8c` dry, `#a48c78` wet, and it mirrors the sky.
- Sea: `#8fd8cc` where one sees the ground, `#1f86a4` deep; foam at the wall's foot and round the needles.

### Light

```ts
coast: c({ top: "#2f78c8", low: "#cfe4ee", haze: "#d2e2ec", sun: "#fff0d0", up: "#a0c0ec", down: "#d0c4a8", cloud: "#ffffff", k: [0.85, 0.75, 0.5, 0.5], gain: [0.94, 1.04], clouds: 0.04, dense: 1.1, fall: 0.8, start: 1.1, sat: 1.04, con: 1.08, power: 1.06, wind: 1.7 })
```

- Best with the sun **along** the wall, not onto it: some 35 degrees off it, 38 high. Full on, chalk goes to one white and nothing of its shape is left (tried).
- The sand with the island wants evening or morning: sun 13 high behind it, `#ffc88c`, a lilac sky. The fjord wants cloud with one gap in it: the light falls on one place only.

### What grows

Turf kept short by wind; tussock at the edge; heather and gorse inland; a bent pine now and then, all leaning one way. In the fjord birch and spruce at the foot of the walls, never on them.

```ts
COVER    "Sea cliffs": [drift("cushion", 0.8, [0.12, 0.25], [6, 14], 0.4), TUSSOCK(0.3)]
RULES    "Sea cliffs": [l("gorse", 26, 0.35, [0.8, 1.6], { n: [2, 6], spread: 5, patch: [120, 0.3] }), t("krummholz", 60, 0.2, [1.6, 3.4])]
trees    "pine 1, juniper 1" at broad 0.001; from 4000 m on "birch 2, spruce 1" at 0.01
```

All of these there are (cushion, tussock, gorse, krummholz, heather). **Missing:** nothing that must be there. Seaweed on the low rocks would help.

### What there is to meet, in the order of what carries the place

| | What | There is | Missing |
| --- | --- | --- | --- |
| 1 | the white headlands and the needles | the shape | |
| 2 | gulls, many and white, below you as well as above | the way birds fly in `life.ts` | a gull: `gull: { size: 1.4, beat: 6, glide: 0.75, neck: 0.1, chord: 1.1, span: 1.25, back: "#f4f4f0", belly: "#ffffff" }`; `LIVES: { stream: ["gull", 45, 12, 30], circle: ["gull", 60, 4, 9] }` |
| 3 | the way over the sand, with the island | the shape; stakes along it; boats on their side (`sailboat`, `boat`) | the island town waits for the civilizations. Till then: an island with a ruin (`ruin`, `standing`) |
| 4 | the arch, and the wreck under it | `arch` with a white tint, 30 m wide; `sandship` | a larger, rougher arch |
| 5 | seals on the low rocks | `seal`, `seal-pale` (herds: `[["seal", 3, 6], ["seal-pale", 2, 4]]`) | they have to lie on the shelf below, not by the way |
| 6 | the lighthouse | a rough one in `scenes/lands-a.ts` (rings of `lathe`) | one of the artist's |
| 7 | falls in the fjord, in threads down the far wall | `thread` in `scenes/closer-sea.ts` follows the ground | |
| 8 | a farm on the ledge, turf on its roof; the wooden church | `Yard.cabin` with a green roof; the church in `closer-sea.ts`, view head | waits, as all towns |

On the turf: sheep, and by the fjord goats. `BY: coast: [[["sheep", 6, 14]], [["hare", 2, 5]], [["seal", 3, 6], ["seal-pale", 2, 4]], [["goat", 4, 9]]]`.

**The weakest point:** turf is a plain green. What saves it is the edge being near. If the way wanders off by more than 40 m from it for longer than a minute, the land is lost.

## 2. Great canyon

**What it is in one look:** you look down. A gap half a kilometre wide at your feet, in bands of cream, ochre, lilac, rose and sage, a river small as a thread; pieces of the plain left standing in it.

### Shape (`canyon`)

| Metres in | What | Numbers |
| --- | --- | --- |
| 0 to 900 | the way on the rim | the edge comes to 15 m from it and goes back by 60 to 130 m, every 520 m: from each bay one sees the wall one has walked on |
| 900 to 2050 | it goes down | to -118 m, 1 in 10, on a shelf cut into the wall: wall on the left, drop on the right |
| 2050 to 3350 | along the bench | a ledge 46 m broad between a wall of 118 m above and one of 210 m below. Here belong the spring (2450) and, later, the town (2950) |
| 3350 to 4500 | up again | |
| 4500 to 5000 | the rim | |

- 480 to 640 m from rim to rim, 330 m deep, the other rim 14 m higher. The wall goes down in **hard beds that stand upright (34, 32, 26, 46, 46, 44 m) and soft ones that slope between them**: the table `STEPS`. That is what makes it a canyon and not a valley.
- Gullies every 240 m or so in both walls, 26 to 48 m into them, with spurs between.
- Pieces left standing: one to 330 m, in seven of ten, 40 to 130 m thick, their tops 4 to 62 m under the rim.
- The river winds over the floor, 30 m wide. One hears more of it than one sees.
- The narrows at the river need the way to go down all 330 m and up again: 6 km for that alone. Left out of the rough version.
- **The way must not leave a ditch on its uphill side** (it did at first): the ground there is never lower than the way.

```ts
{ name: "Great canyon", biomes: ["Great canyon"], zones: { [Z.DESERT]: 0.9, [Z.STEPPE]: 0.9, [Z.MEDITERRANEAN]: 0.5, [Z.SAVANNA]: 0.3 }, keep: "level", rock: ROCK.SANDSTONE },
BESIDE   "Great canyon": ["Red rock towers", "Golden plains", "Flower hills", "Sand dunes"]
WARMTH   5.8      LIES  [360, 1.1]: the river then lies at 30 m      HOUR  [0.8, 0.12], low sun into it from one side
kind()   slope > 0.8 ? KIND.ROCK : KIND.SAND
```

### Ground

By height below the rim, not by place; the bands run level through everything, the standing pieces too. **No red: that is the Red rock towers'.**

| From the rim down | Bed | Colour |
| --- | --- | --- |
| 0 to -34 | upright, cream | `#f7e8c6` |
| -44 to -76 | upright, ochre to butter | `#dcb886 #f0dcb2` |
| -92 to -118 | soft, sage | `#8fa79a` |
| -122 to -168 | upright, lilac | `#cba9c4` |
| -190 to -236 | upright, gold to sage | `#d8a75e #93ab98` |
| -262 to -306 | upright, rose | `#c08f96 #b07f86` |
| below | dark, violet | `#6c5870 #5a4a63` |

```ts
Look     { ground: "sand", earth: "#e6cd9e", leaf: "#7f8a5c", shrubs: 0.02, broad: 0.0015, tufts: 0.1, tall: 1 }
floors   "Great canyon": [["#e6cd9e", 0.34, 30, 0], ["#8c9464", 0.2, 12, 0.6]]
own      "Great canyon": { stone: "#dcb886", share: 0, bare: 0.12, ripples: 0.2 }     // share 0: the colour comes from the table above; it needs a few lines in ground.ts, as the ice's does
```

### Light

```ts
canyon: c({ top: "#4f86c8", low: "#f3e2c8", haze: "#a9b3dc", sun: "#ffd79a", up: "#8fa6e6", down: "#b98f8a", cloud: "#fff4e2", k: [0.88, 0.82, 0.65, 0.6], gain: [0.88, 1.04], clouds: 0.02, dense: 1.8, fall: 1.2, start: 1.1, sat: 1.06, con: 1.1, power: 1.12, wind: 0.8 })
```

- **Blue air in the depth** is what makes it deep: haze counted from the river up. The far wall violet in the shade, ours in the sun: the sun stands to the right, across the gap, some 27 high.

### What grows

Little: juniper, sage, rabbitbrush, now and then a stone pine at the edge; poplars and willows by the river, seen from above.

```ts
trees "juniper 3, pine 1"   bushes "sage 2, rabbitbrush 2, juniper-shrub 1"
COVER    "Great canyon": [SPINIFEX(0.12), TUSSOCK(0.1)]        RULES "Great canyon": [PEAR(0.12)]
```

### What there is to meet

| | What | There is | Missing |
| --- | --- | --- | --- |
| 1 | the look down, and the standing pieces | the shape | |
| 2 | great birds that circle **below** you | `circle: ["eagle", 55, 1, 3]`, but their way must lie under the rim: -60 m | that they may fly lower than the way |
| 3 | rope bridges from piece to piece | `ropeBridge` in `places.ts` | one may see them, not walk them yet |
| 4 | the river that breaks out of the wall over the bench, with a garden | `plunge`, `strands` in the pictures; `palm`, `banana`, `reed` | a place in the shape: bench at 2450 |
| 5 | bones of a giant beast in the wall over the bench | the drawing in `scenes/closer-canyon.ts`, view bones; `bones` of the artist's, smaller | |
| 6 | the town under the overhang | the drawing, view town | waits; the overhang cannot be a height |

Animals: ibex on the ledges, mustangs on the plain: `BY: canyon: [[["ibex", 5, 12]], ...HORSES]`.

**The weakest point:** on the rim there is a plain to the left with nothing on it. Keep the way close to the edge, and the camera a little toward it.

### Added for the second pass: the spring and the long overhang

**The spring** (`SPRING`, `CANYON.spring` = 3240, was 2620). At 3240 and not further in, because the way is level only till 3350 and then climbs. A bay in the wall to the left, 236 m long and 116 m deep, its back wall upright.
- Garden steps: five, each some 19 m deep, banks 3.6 to 4.2 m, from the way's height up to -99.6. `springGreen` says how green the ground is there. House, hut and palms: places in `SPRING`.
- Water: it comes out at -59 on a ledge 28 m wide, falls 40 m into a pool 34 by 18 m (2.2 m deep), runs down in a bed 5 m wide with a fall at each bank, under the way (planks 11 m, `SPRINGPLANKS`), over the edge at d = 24 and down to the river.
  `springWater(land)` gives its whole way as points. `canyon` returns the water's level there, else the river's.
- Model, not land: the brow over the mouth, 38 m along, 13 high, 13 deep (`SPRING.brow`). Without it the ledge is a notch and no hollow.

**The long overhang** (`OVERHANG`, s = 2290, in the far wall). 260 m long and not 150, because it is seen from 380 to 560 m away; at 150 it was a crack. In sight from the path from 1800 to 2260 without a break, always from above.
- Land: two level floors (-97.5 for the back row, 18 m deep; -104 for the front, 30 m deep), an upright back wall, the drop before them. Above and below the wall stays as it grew.
- Model: the roof, 260 m long, 44 m deep, 25 to 40 m thick, up to 19 m of room under it. `overhangRoof(ds, q)` gives its top and its underside everywhere, so it can be a mesh coloured by the ground's own shader, as the islands are.
- `DWELLINGS`: 18 places with width and height; round ones are towers. A pier at 48 m and a highest point off the middle are there on purpose: an even bow with a row of houses in it looked like a mouth with teeth.

## 3. Misty moor

**What it is in one look:** wide, low and quiet; brown and violet; black water that shows the sky; old stones. A rest between two loud lands, so let it be shorter than the others.

### Shape (`moor`)

| Metres in | What | Numbers |
| --- | --- | --- |
| 200 to 1400 | the bog | level; half of it black pools 5 to 40 m across, all at one height; the way on planks or a bank 0.6 m high |
| 1750 | the ring | a level swell 5.4 m high, 46 m to the right, room for a ring of 34 m |
| 2500 | the brook | 6 m wide, across the way: the bridge |
| 3350 | the castle's hill | 150 m to the left, 35 m high with broken steps of rock, its head level and 46 m across |

- Swells of 5 to 24 m, 640 m from one to the next, never near the way. A long ridge of 78 m on both sides from 500 m off: it closes the land in, and mist lies before it.
- Granite that has come through: one to every 540 m in half the squares, 8 to 16 m across, three blocks on each other, 10 m high.
- **One height for all water** (`MOOR.water`, -0.3): so the bog can be one level sheet.

```ts
{ name: "Misty moor", biomes: ["Misty moor"], zones: { [Z.OCEANIC]: 1.1, [Z.BOREAL]: 0.7, [Z.TUNDRA]: 0.4 }, keep: "level", rock: ROCK.GRANITE },
BESIDE   "Misty moor": ["Sea cliffs", "Giant forest", "High peaks", "Red maple lakes"]
WARMTH   2.4      LIES  [240, 0.7]      HOUR  [0.02, 0.2]: it should have the sunrise
```

### Ground, light, plants

```ts
Look     { ground: "grass", grass: "#857258", earth: "#5a4c44", leaf: "#7f8450", bloom: "#8a4f7e", shrubs: 0.1, broad: 0.0008, tufts: 0.8, tall: 3 }
floors   "Misty moor": [["#7a4a70", 0.42, 19, 1], ["#8c8450", 0.3, 26, 1]]        // heather in drifts, never everywhere; keep it dull: a pure violet looks like the lavender hills
own      "Misty moor": { stone: "#7f828a", share: 0.8, bare: 0.5, pure: 0.7 }
moor: c({ top: "#6c84a8", low: "#ffdcb8", haze: "#d4c0c0", sun: "#ffc890", up: "#a8b0dc", down: "#8c7464", cloud: "#fbf0e4", k: [0.8, 0.85, 0.7, 0.6], gain: [0.96, 1.02], clouds: 0.14, dense: 9, fall: 0.07, start: 0.45, sat: 0.98, con: 1.04, power: 1.02, wind: 0.9 })
trees "birch 2, juniper 1" (hawthorn if it can be had)      bushes "heather 6, bush 1"
COVER    "Misty moor": [COTTON(0.5), TUSSOCK(0.5), BRACKEN(0.3), MOSS(0.15)]
```

- **The mist lies low:** thick to some 5 m, thin at 15. One walks in it to the knees and sees over it. That is the land's name; without it it is a heath.
- Black water: `#4a4444`, `#23222c`, still (ripple 0.08). It has to mirror.

### What there is to meet

| | What | There is | Missing |
| --- | --- | --- | --- |
| 1 | mist over black pools at sunrise, on planks | the shape; the drawing of the planks in `scenes/closer-wet.ts` | planks that follow the way |
| 2 | rows of standing stones to both sides of them; the ring | `standing`, `cairn` | |
| 3 | the castle on its hill, a place one can go into | `ruin` for now; walls of single stones in `closer-wet.ts`, view hall | one that large |
| 4 | the bridge over the brook | the drawing, view brook; `plankbridge` | |
| 5 | a stag on a swell, against the light; herons; cranes in the sky | `stag`, `hind`, `heron`; `skein: ["crane", 80, 3, 9]` | |
| 6 | dark cattle with walls and a hut with smoke | `cow`, `fieldwall`, `logcabin` with turf | |

**The weakest point:** at noon and without mist it is brown grass, close to the Golden plains. Give it its hour.

## 4. Flooded forest

**What it is in one look:** you walk with water to both sides, under trees that stand on their roots.

### Shape (`flood`)

- Water stands at the base; the floor lies 1.9 to 3.4 m under it, sand and leaves, and one sees it.
- **The way is a low bank of earth**, half a metre over the water, three to eight metres wide, its edges eaten away. Every 270 m or so a channel 12 m wide goes through it: `floodPlanks(k)` says where planks must lead over.
- Where trees stand is a function of its own, `floodWood` (0 to 1): stands some 120 m across, lanes of water between them.
- 1900 to 2800 m: **a lake to the right of the way**, 400 m across: light, and room to see far.
- 3650 m, 74 m to the right: the drowned stair, eight steps of 2 m, 54 m square.
- Mud that just comes out of the water inside the stands, a third of a metre high.

```ts
{ name: "Flooded forest", biomes: ["Flooded forest"], zones: { [Z.RAINFOREST]: 1, [Z.MONSOON]: 0.9 }, keep: "level", rock: ROCK.MUDSTONE },
BESIDE   "Flooded forest": ["Jungle towers", "Rice terraces", "Golden plains"]        // never the Giant forest: the owner feared they would be too alike
WARMTH   6.2      LIES  [60, 1]      HOUR  [0.12, 0.12]
```

### Ground, light, plants

```ts
Look     { ground: "soil", earth: "#8c7454", grass: "#7f8c50", leaf: "#4f8a3c", reeds: 0.25, tufts: 0.2, tall: 2 }
floors   "Flooded forest": [["#7f8c50", 0.4, 14, 1], ["#a89468", 0.2, 9, 0]]
water    { shallow: "#a4d8bc", deep: "#256e66" }: clear and green, not blue
flood: c({ top: "#5fa8e0", low: "#e4f4e4", haze: "#cdeadc", sun: "#fff0c0", up: "#b8e0d8", down: "#8cc0a0", cloud: "#ffffff", k: [0.8, 0.85, 0.55, 0.65], gain: [1.04, 1.06], clouds: 0.02, dense: 4, fall: 0.25, start: 0.7, sat: 1.06, con: 1.02, power: 1.08, wind: 0.5 })
RULES    "Flooded forest": [t("stilt", 12, 0.7, [13, 20], { wet: true })] where floodWood says so
COVER    "Flooded forest": [LOTUS(0.9), LILIES(0.8)], l("reed", ...) along the bank
```

- **The tree is what is missing**, and the land stands or falls with it. `mangrove` (4 to 9 m) is right but too small: here one walks under them. The drawing: `stilt` in `scenes/closer-wet.ts`: 12 to 22 roots that leave the
  trunk 5 to 10 m over the water, arch out by 6 to 11 m and go in; a short trunk; a low broad crown. Six different ones would do. The roots nearest the way are what one sees most.
- Bright and open, light on the water, and no ferns, no moss, no gloom: all that is the Giant forest's.

### What there is to meet

| | What | There is | Missing |
| --- | --- | --- | --- |
| 1 | the trees on their roots, doubled in the water | the drawing | the artist's own, six of them |
| 2 | lotus in flower, whole fields | `lotus`, `waterlily` | |
| 3 | the drowned stair with a tree on it | the shape; `ruin` on its head | |
| 4 | boats, and people who go by standing in them | `sailboat`, `boat`; the walkers | boats that go |
| 5 | white herons that stand and that fly; a bright small bird in the shade | `heron`; `skein: ["egret", 55, 4, 10]`, `stream: ["parakeet", 60, 6, 14]` | |
| 6 | gardens that float, nets on poles, houses on stilts, on the lake | the drawings, view rafts | waits, as all where people live |

**The weakest point:** the lake is empty until boats go on it. And one walks where one should go by boat; a boat ride is worth a thought once the rough version stands.

### One wood, not a sample case (2026-12-25)

The owner of one tree of each kind side by side (`scenes/flood-old.ts`): "Looks like a bunch of trees thrown together, still needs work". Drawn anew: `scenes/flood-grove.ts`, views edge, nave, mother.
- **One kind, all ages** (`rooted(age, ...)`): the same bark, leaf and way of standing. Saplings (age under 0.24): 1.5 to 4 m high, crown 2 to 4 m. Half grown: roots meet 7 to 8 m over the water, height some 14 m, crown 14 to 17 m across. Oldest: 28 m high, 70 m across, its trunk down to the ground.
- **Where they stand follows from the water:** saplings out in the shallows, then higher ones, closed behind (8.6 m and more between two, their crowns touch). So the edge of the wood rises like a slope, and has one gap, where the way goes in.
- **Inside** trees come to 7 to 9 m from the way, the crowns close over it at 12 to 14 m, roots of the old ones hang down between.
- **The oldest stands free:** nothing grown within 46 m, only saplings; its own shade has made the room.
- Another kind at most here and there, never several in one view.

## 5. Cliff paths and floating islands, one land

Asked for by the lead on 2026-12-25, after the owner's yes; the measure is the still "Where the wall comes apart" (`scenes/closer-high.ts`). How islands are built: `docs/strata-islands.md` (the speed session's).

**What it is in one look:** once it was one wall. Its middle broke, and the pieces hang in the air, with the sky behind them and a sea of cloud below.

### Shape (`aloft`, and the tables beside it in `../newlands.ts`)

| Metres in | What | Numbers |
| --- | --- | --- |
| 0 to 420 | pastures; the drop opens to the right, from 150 m beside the way to 7 | `shelfAt` |
| 420 to 1742 | the cliff path: up from 6 to 62 m on a shelf 13 to 20 m wide, now and then a green place 40 m deep. Upright wall to the left, 250 to 600 m; to the right it goes down 330 m in three steps | `aloftWay`, `FALL`, `RISE` |
| 905, 1392, 3392, 3946 | clefts 32 to 54 m wide: the ground is gone, the way goes on over planks | `PLANKS` |
| 1690 to 1742 | the wall ends 50 m before the path does: a place to stand, all the islands before you | |
| 1742 to 3010 | seven bridges of 48 to 66 m, six islands of 92 to 236 m: bare rock, meadow, terraces, a lake whose water goes over the edge, a wood, a ruin | `BRIDGES`, `ISLES` with `way` |
| 3010 to 5000 | the same wall again, now to the right, the drop to the left; down to 0 | |

Eleven more islands one only sees, 190 m over the way to 20 m under it, on both sides. None lies over another or over a path; the smallest gap is 44 m. `isleEdge`, `isleTop` give their outline and their top; `isleRoot` is only my stand-in for the artist's undersides.
Below: wooded hills, a river some 70 m wide that runs through without a gap (`aloftRiver`), stumps of the old wall under the islands. With cloud at -205 about half of the land stands out of it.
Nothing that is made of land is finer than the page can tell (every 2 m near by, 16 m far off): terraces 10 m deep, no cracks in the wall. What is finer is for models: loose rocks, struts, needles.

Measured: the shelf is level within 0.14 m for 5 m to each side, the way rises about 1 in 20; the ends of planks and bridges stand on ground at the way's height within 0.2 m; 3 to 4 us a point.

### Ground, light, cloud

Rock in beds of `#c79a86 #b8877a #d8b09a #a87a72 #cfa58c #b99088`, the same in wall and islands. On the shelf turf `#6f9a48` with much bare ground `#b39a80`; in the valley dark wood `#3f6238`.
Sun 25 to 30 degrees high, `#ffd8a4`, from the side; sky `#3a6cc0` to `#ffe6cc`; light from the sky `#9cb4ec`, from below `#e8ccb8`.
Cloud `#fff8ec` in light, `#a8bce4` in shade. **It should tear open now and then** and show the wood and the river: closed for good, nobody would know how deep it is.

### What there is to meet, in the order of what carries the place

1. The end of the wall, with the islands behind it. 2. The bridges. 3. Houses on struts at the wall, red, white and yellow, flags on ropes between them (still 1). 4. The lake's water that falls into the cloud. 5. Loose rocks in the gap, hand-sized to house-sized, that turn slowly.
6. Few birds, below you. 7. Goats on the ledges.

### Weakest points

- The shelf is as wide as a cart road; in the still it is a path of planks. Narrower than 13 m the page may not hold it level: to be tried.
- The wall beside the path is plain within 20 m; it lives by its paint and by what is set on it.
- Seen from the islands the hills below have flat heads.

### Added for the second pass: the town in our own wall (2026-12-25)

One walks through it (`TOWN` in `painted/newlands.ts`, 2950 m in, on 25 December at 42.80 to 42.97 km of the trial day, in the evening). Built in the page, not only told:

- **Land** (`canyon`): a level street from the drop (5.6 m right of the way) to the step (some 27 m to the left), the step 5.5 m high and 16 m deep behind it, an upright back wall, 43 m from the way at the deepest. The drop is brought in from 20 m to 6: before, the shelf was so broad that one hardly saw the depth. The land keeps 1.7 m behind every built wall, or its corners come through.
- **Rock** (`townvault` in `canyon.ts`, told by `townRoof(ds, d)`): the wall bulges out over the town, bed upon bed, 180 m long, 17 to 22 m of room, its brow some 4 m out over the way. A pier comes down at -34 m and parts it in two. Its underside is lit from the gorge (its normals lean that way): lit as what looks straight down it was black.
- **Walls** (`townwork`): the street's edge laid of stones with a low wall on it, the face of the step with a coping, two stairs.
- **What stands there** (`townHouses` and the pieces after it in `marks.ts`): fifteen clay houses and round towers in two rows, two hoists over the drop, lamps, stalls, pots, a cart, washing, flags from roof to brow, people sitting, fetching water, playing. No timber houses: they are of the mountains.
- **Views:** `acts/town.look.js` (nine places on one sheet), `acts/town.js` (the three walk through it).
- **Open:** wild herds graze and gallop in the streets (the film sends them away; the page should keep them out). It is rather dark under the rock in the evening. From across the gorge the bulge is still a little round.

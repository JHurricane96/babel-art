# Four new lands, to build rough versions from

2026-12-25. Asked for by the lead, for the four lands the owner wants begun side by side: sea cliffs (with the fjord as a stretch of them), great canyon, misty moor, flooded forest. What the owner said of them: `closer.md`.

**The shapes are code, not words:** `../newlands.ts`, each a function in the manner of `painted/regions.ts` (world noise from `vista/common.ts`, a height and the water's level). They have been walked through on the stage
(`scenes/four.ts`, `--view=coast@1500,86,9`: 1500 m into it, looking 86 degrees to the right of the way, from 9 m up). Two of them go by the way, so they are asked with `s` (metres into the land, 0 to 5000) and `d`
(metres to the right of the way; less than 0: left). Mirror `d` by the dice of the day, so that the sea is not always on one side. Heights go by the way's: nothing within 7 m of it is steep.

The entries below are proposals in the tables' own words; colours are taken from the pictures, the numbers of the light are translated by eye and not tried on the page. **Not tried: anything on the live page.**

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

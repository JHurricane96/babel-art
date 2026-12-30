# Concept models

Models for the concept art ([plan](../../../../docs/strata-concept-art.md)): things grown by rule
as meshes, for the concept rig (`../rig`) to place, light and render. This folder is the artist's;
the rig is the lead's. The interface between them is `types.ts` and `index.ts`.

## The interface

```ts
import { MODELS } from "tools/strata-lab/concept/models";
const meshes = MODELS["spruce"](seed, { age: 0.7, crowd: 0.5, detail: 2 }); // MeshData | MeshData[]
```

- Metres, y up, the foot at the origin. Stems go about half a metre **under** the origin, so a
  tree on a slope does not float.
- `colors` are the surface's own colour, **sRGB 0 to 1** (convert if the rig works in linear
  light). No light is painted in. Colour differences are pigment: new growth at a bough's tip, old
  needles by the stem, moss and lichen on bark.
- `kind` is `"bark"` or `"foliage"` for trees.
- `normals` are always given.
  - **Foliage: please use them, do not flat-shade it.** They are not the triangles' own normals:
    each points up and out of the crown, so a tree takes the light as one form, not as a thousand
    facets (the owner dislikes hard jumps in light). Foliage is thin sheets: render it
    **double-sided**. Letting some light through from behind (the check renderer adds
    `0.3 * max(0, -n.l)`) keeps a crown against the sun from going black.
  - Bark at `detail: 2` has normals worked out from its relief, so the plates catch the light.
- `wind` is 0 at the ground, small up the stem, and rises along each limb to about 1 at leaf tips.
  Where a limb joins its parent the weights match, so nothing tears (checked in `--wind=1`).
- `open` (extra, optional): 0 buried in the crown to 1 outside it. Not light: something to scale
  the sky's light by if the rig has no ambient shading of its own.

## Parameters

Every tree takes:

| | | default |
| --- | --- | --- |
| `age` | 0 to 1: sapling, pole, grown, old. Sets height, girth, how much stem is bare, the top's shape. **Use age, not `scale`, to make small trees**: a scaled-down old tree is not a young one. | 0.6 |
| `crowd` | 0 grown in the open (a low, wide crown) to 1 in a stand (a long bare stem, a small high crown, dead stubs under it). Give trees inside a wood 0.6 to 0.9 and trees at its edge or alone 0 to 0.3. | 0.3 |
| `detail` | 2 near, 1 middle, 0 far. The same seed is the same tree at each. | 1 |

The last five (`crown.ts`) are trees whose trunk gives out into limbs that fork and fork again, with the leaves in sprays at the twig ends and a shaded layer of leaves further in. Far off (detail 0) the same sprays are drawn as a few big leaves, so the crown keeps its colour and its broken edge as the tree comes nearer.

**Seasons.** Every broadleaf and the larch take `season`: "autumn" (or a number 0 to 1), which turns each tree toward its own autumn colour by its own amount (oak russet, maple and rowan red to orange, beech copper to gold, birch, poplar and larch gold, willow yellow), so a stand in autumn is not one colour. `leaf` "#rrggbb" sets the leaf colour outright.

`alder` also takes `stems` (1 to 3; by seed if not given): by water it stands as a clump.

## The models

Triangles are the range over ages and seeds (`studio/check.ts` prints them).

| name | what | height | detail 0 | detail 1 | detail 2 |
| --- | --- | --- | --- | --- | --- |
| `spruce` | Norway spruce: a narrow cone, boughs in tiers that sag and turn up at the tip, side shoots hanging | to 39 m | 290-540 | 2,700-6,800 | 6,100-16,000 |
| `fir` | silver fir: level plates of boughs, a grey smooth stem, an old top that flattens | to 44 m | 310-630 | 3,100-8,100 | 6,900-19,100 |
| `birch` | silver birch: a white stem with black marks, limbs that rise and arch over, hanging twigs | to 26 m | 690-1,430 | 1,800-6,000 | 5,000-28,000 |
| `alder` | alder: a dark straight stem (or a clump), limbs in tiers, dark round-leaved pads | to 25 m | 650-1,190 | 2,400-6,600 | 8,600-25,600 |
| `oak` | oak: a short stout trunk that gives out into a few great crooked limbs, a wide round crown you can see into | to 30 m | 420-1,320 | 1,700-7,500 | 12,300-46,300 |
| `maple` | maple: a straighter trunk, limbs that climb, a taller oval crown | to 26 m | 420-1,310 | 1,700-7,300 | 12,300-38,900 |
| `beech` | beech: a tall smooth grey trunk, limbs that reach out level, leaves in flat layers | to 36 m | 420-1,320 | 1,700-7,500 | 12,300-48,100 |
| `willow` | willow: a short thick trunk, limbs that arch over, long hanging twigs of pale leaves | to 21 m | 320-1,040 | 1,700-13,200 | 13,100-52,500 |
| `poplar` | poplar: a column, every limb climbing close beside the trunk | to 36 m | 370-920 | 3,000-14,500 | 8,500-31,600 |
| `rowan` | rowan: a small light tree with feathery leaves and bunches of red berries | to 9 m | 200-400 | 1,300-2,600 | 3,400-6,900 |
| `pine` | Scots pine: a tall bare leaning stem, grey plates below and orange above, a few crooked limbs carrying flat clouds of needles | to 34 m | 300-1,020 | 1,500-8,400 | 8,800-46,100 |
| `larch` | larch: built as a spruce but light and pale, and gold in autumn | to 38 m | 320-1,100 | 2,700-12,400 | 5,400-34,700 |
| `ancient-oak` | a veteran oak, the one tree a picture can be about: a huge short bole with buttress roots, ridged bark, burrs, moss and a hollow; great limbs reaching out low and level; dead limbs standing out of the top. 15 to 20 m across. It ignores `age` and `crowd`. The hollow faces +x, and the low limbs keep clear of that side. Detail 2 is heavy on purpose (many small leaves), for one tree near the camera | 13-17 m | 1,400-1,700 | 8,000-9,500 | 82,500-112,800 |

**One species is not one tree copied.** A conifer's character comes from its seed: about a third of
the older ones have a top that snapped (with a bough turned up in its place), died (a bare spike over
the live crown) or forked; crowns run from full to thin, narrow to wide; boughs hang more or less;
a few stems lean. So give a stand many seeds (sixteen or more), not six. A scene can also say it:
`top` is `"whole"`, `"broken"`, `"dead"` or `"fork"`, and `vigour` runs 0.3 (thin) to 1 (full).
In a stand (`crowd` high) the live crown sits high and the stem below keeps its dead boughs.

### Painted trees (`painted.ts`, `painted-kinds.ts`, `painted-odd.ts`)

The trees above are made of leaves, which the painted look turns into specks. These are made of masses: a lit top, a
dark inside, a broken edge. `MODELS["painted-oak"]`, or `PAINTED.oak(seed, { detail })` by the names Vista has for its
trees (`TREE_KINDS`): all 22 are there. `season` ("autumn", or 0 to 1) turns those that turn.

- **Three versions, one tree.** `detail` 2 near (to about 40 m, at most 12,000 triangles), 1 middle (to about 200 m,
  1,300), 0 far (150). A seed is planned once, its wood and its masses, and all three are drawn from that plan.
- **The middle version is a dark core to each mass and strokes round it** (spruce, fir and larch too), so that little is seen to
  change as one comes near. A stroke's foot is moved onto the core, or it is a leaf in the air. `Style.core` says how far out the
  core goes (small for what hangs in strands, or its plate shows), `Style.deep` how thick the strokes lie: it is set per kind so
  that the middle version covers as much as the near one (`sheet.ts`, "cover mid": 0.97 to 1.03). More triangles bring
  little more: by the difference of the two pictures 43.3 with plates and large strokes, 41.3 as now with 1,000, 39.8 with 1,300, 38.2 with 2,200, which
  cost 3 to 8 ms a frame in the woods on the owner's laptop.
  Pine and fir keep 1,000 (`Style.middle`): they stand in woods by the thousand, and at that distance only a slightly coarser tuft is to be seen.
- **A close version, for the few trees one walks right by:** `detail` 3, at most 34,000 triangles, for within about 14 m.
  It takes 0.2 to 0.5 s to make here, so make it off the main thread and keep it for a handful. The palms, the banana, the
  tree fern and the shrubs have no close version of their own: they come out as they do near.
- **Near by, strokes are finer low down** (`fine` in `draw`), where they are walked past, and broader out of reach. Spruce
  and fir (`needles`) are dark twigs with narrow strokes over them, and a willow's curtains (`veil`) are strands with leaves that
  start at the top of the crown, so that it is closed when seen from above.
- **Near by, a mass is parted into sprigs** (`Style.sprig`, how big), each two ragged layers of leaves on a twig of its
  own. Left whole, a mass is a flat slab from below, which is where a walker sees it from. Long upright masses
  (larch, poplar) stay whole (`sprig: 0`): parted, they look like torn paper. A broadleaf's sprigs are only small dark
  cores, its leaves strokes round them, near and middle alike: a core with leaves of its own is a sheet as wide as a door.
  `Style.full` and `deep` say how closely the strokes lie, so that all three versions cover as much sky.
- **Seeds 0 to 5 are six different habits** (an oak alone in the open, one blown over, an old one with a dead top, one
  forked low...). Past 5 the habits come round again, each tree its own.
- **`h`** sets the height in metres; without it the seed picks one from Vista's range. Scaling the mesh does as well.
- `normals`, `wind` and `open` are there as for every tree. Leaf normals point out of the crown.
- `studio/afloat.ts oak rootwood:0:2` finds what hangs in the air by itself, in all three versions (seeds 0 to 5, or from:to).
- `studio/sheet.ts OUT.png oak pine` draws the versions side by side in Node in a few seconds and checks them: triangles,
  outline, how much sky each covers, tone, and that no mass floats free of the tree. Judge the look painted, on land.

A kind is a function that grows wood and hangs masses on it (`Grow`), and a `Style`: `painted-kinds.ts` has the broad
crowns and the spires, `painted-odd.ts` the umbrellas, columns, palms, giants and dead wood, `painted-forms.ts` the ways of
growing they share. Leaves big enough to be painted by themselves (palm, fern, banana) are `Grow.frond`.

**Sprays.** A crown whose leaves shall be seen as leaves is drawn as triangles with a picture cut into them, and not as thousands of small ones: `Style.spray` (`long`, m, and `wide`, a share of that). Such a stroke is marked in
`MeshData.cut`, one byte to a corner: 0 no spray; else 1 + which corner (0 left foot, 1 tip, 2 right foot) + 4 × a number, of which the last three bits say which of the eight sprays. `sprays.ts` makes the picture (512 × 64, two
channels: how far inside a leaf, 128 its edge; how light, 128 as painted), with its smaller versions, which leave as much sky as the first. Whoever draws the mesh looks it up, throws away what is under one half and multiplies the
colour by twice the second. All three versions are made of them, fewer and larger ones farther off, so nothing else is seen when one gives way to the next. Without the cut the tree is a heap of large triangles.

### Painted shrubs and rocks (`painted-shrubs.ts`, `painted-rocks.ts`)

`thornbush` is a bush with six outlines of its own (a dome, one half dead with silver thorns, a clump of wands, one in yellow flower, one laid over by the wind, a wide thicket), leaves down to the
ground, 150 / 560 / 5,600 triangles: it is what grows on the golden plains, in loose thickets with open grass between. No bush under a metre there: in dozens on open grass they all look the same.

Made the same way, one plant or rock in three versions, and named as Vista names them:

- **Shrubs:** `painted-<bush>`, or `SHRUBS.hazel(seed, { detail, h, season })`: every one of `BUSH_KINDS`, and heather and
  fern. At most 90 / 500 / 6,400 triangles (far, middle, near) for those over about 2 m, 40 / 220 / 1,500 for low ones,
  70 / 340 / 1,900 for the big-leaved (fern, palmetto, aroid, rosette). Seeds 0 to 5 are six habits.
- **Rocks:** `painted-<role>-<stone>`, or `ROCKS["boulder-granite"]`: six roles (`ROCK_KINDS`) in five stones
  (`LITHOLOGIES`). At most 40 / 180 / 1,300 triangles, twice that for an erratic, two to four times for rubble, three
  times for an outcrop. `tint` sets the stone's colour, `moss` (0 to 1) how much of it is grown over, `earth` the colour at
  its foot. Loose rocks are single blocks whose layers show as bands; only outcrops are built bed on bed.
- **Sink rocks** about an eighth of their height into the ground, so they lie in the turf and not on it. On a slope
  sink them deeper, by the slope times half their width as well: stood upright on a steep side they stick out like pegs.
- **Swap by size, not by distance alone:** near to about 24 m times the square root of the height in metres, middle to 80 m
  times it. Beyond 130 m, things under half a metre can be left out.
- `studio/sheet.ts` takes `shrubs`, `rocks`, `ground` or any of their names, as for the trees. What lies flat it looks down on.

### Painted low growth, flowers, dead wood and river stones (`painted-ground.ts`)

`painted-<name>`, or `GROUND.reed(seed, { detail, h })`, in the same three versions; seeds 0 to 5 are six habits.

| name | what | triangles, far / middle / near | where |
| --- | --- | --- | --- |
| `reed` | a bed of tall reeds with plumes, 1.8 to 3 m, blown one way | 90 / 320 / 1,300 | from a metre into the water to 2 or 3 m up the bank, close together so that beds join |
| `sedge` | rushes and tussocks, 0.45 to 0.95 m, dark heads on some | 45 / 160 / 700 | banks, bogs, wet hollows |
| `cushion` | low flowering mats, 0.12 to 0.29 m high and 1 to 3.4 m wide; `bloom` a colour, `flowers` 0 to 1 | 45 / 170 / 600 | high and bare ground; tall grass hides it |
| `daisy`, `spike`, `umbel`, `cup` | a clump of 7 to 15 flowers; `bloom` a colour, or by seed | 150, one version | drifts of 40 to 90 clumps of one kind over 6 to 15 m; a clump by itself is lost in the grass |
| `log` | a fallen trunk along x, 4.4 to 6.7 m: moss on top, stubs, torn ends, by seed a root plate or broken in two | 70 / 320 / 1,200 | under trees; give it the slope's tilt |
| `stump` | a trunk broken off, hollow, its roots showing | 50 / 220 / 700 | under trees |
| `driftwood` | a stripped silver stem, 2 to 5.6 m | 70 / 260 / 800 | bars and shores |
| `cobbles` | 9 to 17 rounded river stones lying together; `tint` as for the rocks | 60 / 180 / 650 | the water's edge |

`log` is the only one whose height says little of its size: leave its scale at 1 and do not scale it to a height. The rims
of `cushion`, `cobbles` and `stump` go under the ground, so they need no sinking on level
ground. Reeds, sedge and flowers start 3 cm above it, as all foliage does: sink them 5 cm. On a slope sink anything wide by the slope
times half its width as well. `cushion`, `cobbles` and the wood do not blow.

### Things of particular countries (`painted-lands.ts`; built with `painted-kit.ts`)

What tells one country from another at a glance: `painted-<name>`, or `LANDS.saguaro(seed, { detail, h })`, in the same three
versions, seeds 0 to 5 six habits, `h` the height; `landBudget(name)` the most triangles. Those the wind does not move are `solid`.

| name | what | triangles, far / middle / near | where |
| --- | --- | --- | --- |
| `saguaro` | the tree cactus, 3 to 9 m; seed 1 is a young one with no arms | 190 / 900 / 6,500 | desert: singly, 10 to 30 m apart |
| `organpipe` | many columns from one foot, 2.6 to 4.6 m | 230 / 1,150 / 7,200 | desert, among saguaros, fewer |
| `candelabra` | a bole and a crown of ribbed arms, 4.5 to 8 m | 300 / 1,100 / 6,900 | savanna and dry scrub, by rocks |
| `pricklypear` | a sprawl of pads, 0.8 to 1.7 m, red fruit | 130 / 560 / 2,800 | desert, dry scrub, near rocks, in groups |
| `barrel` | barrel cactus, 0.5 to 1.2 m, alone or a family | 100 / 460 / 2,400 | desert, between the taller ones |
| `hoodoo` | towers of banded rock with a hard cap, 5 to 12 m: one, two or three; seed 2 a great stone balanced on a neck | 480 / 2,200 / 12,000 | desert and badlands, in groups of 3 to 7 under a cliff |
| `arch` | a natural arch along x, 6 to 13 m high, 10 to 25 m wide; seed 3 a window in a wall, seed 4 a double one | 500 / 2,300 / 14,000 | desert: one to a country, side on to the way |
| `termite` | a mound of fused spires, 1.6 to 3.8 m; `earth` its colour | 130 / 520 / 3,000 | savanna: one to 40 m or so of open grass |
| `bamboo` | a clump of canes, 6 to 12 m, arching at their tips; seeds 1 and 4 golden | 420 / 1,500 / 12,000 | monsoon forest, rainforest edges, by hot rivers: in groves of 3 to 12, 4 to 9 m apart |
| `mangrove` | a low crown on arching stilt roots, 4 to 9 m | 390 / 1,900 / 14,500 | hot shores, river mouths and tidal mud, at the water's edge and in it to 1 m deep: as thick as a wood |
| `kapok` | the giant over the forest, 28 to 35 m: buttresses, a bare pale trunk, a flat crown hung with creepers | 260 / 1,700 / 15,500 | rainforest, wet monsoon forest: one to 80 m or more, some standing alone in a clearing |
| `heliconia` | great paddle leaves from the ground, 1.6 to 3.6 m, red or gold bracts | 120 / 480 / 2,600 | under hot wet woods and at their edges, in groups of 2 to 6 |
| `serac` | blocks of a broken glacier, 3 to 8 m (up to 10), blue in their cracks, snow about their feet | 380 / 700 / 3,400 | on ice only, where it goes over an edge or ends: crowded, 4 to 12 together, almost touching |
| `krummholz` | mountain pine the wind keeps low, 1 to 2.6 m: one closed body down to the ground, three times as wide as high, needles laid one way over uneven pads; no stem and no bare stick shows. Six outlines; the wind comes from -x, so turn all of a slope the same way | 190 / 900 / 6,400 | just above the last trees, on ridges, 5 to 12 m apart (it is wider than the old one) |
| `windthorn` | blackthorn cut by the sea wind, 0.8 to 1.7 m, the same six outlines in dull olive, burnt brown on the side of the wind | 190 / 900 / 6,400 | sea cliffs and open heights, along the edge, turned as the krummholz |
| `cliff-pine` | a pine at an edge, 6 to 11 m: its foot in the turf, roots over the lip, and it grows out over the air (+x) and up again. Six habits: out, up and back; low and far out; two trunks; a bare top; upright, all blown one way; an arch | 150 / 500 / 2,700 | the rims of the floating islands and of cliffs, each by itself, turned with +x out over the edge (`stone-pine` is the umbrella pine that stands inland) |
| `snow-spruce`, `snow-fir`, `snow-pine` | the painted trees with snow on every bough, 17 to 28 m | 160 / 2,050 / 15,000 | where snow lies on the ground: the wood's own trees |
| `lichen-boulder` | a worn boulder with colonies of lichen, 0.9 to 2.4 m; `tint` its stone, `earth` its foot | 230 / 700 / 3,800 | tundra, lichen woodland, bare high ground: singly, 15 to 50 m apart |
| `ger` | a round felt tent, 6 m across, 3.3 m high; seeds 1 and 5 a pair, 4 with a shade before its door | 500 / 1,700 / 3,500 | steppe: 2 to 6, 12 to 25 m apart, doors one way |
| `mudhouse` | a flat-roofed house of mud, 5 to 7 m wide, with a walled yard, an oven or a shade; seed 2 has an upper room, seed 5 a straw-hatted store; `earth` its colour | 620 / 1,900 / 4,500 | desert, savanna, dry shores: 2 to 6, 9 to 20 m apart |
| `hidetent` | hides on poles, 3.5 to 5 m; seed 1 a pair, seed 3 low and domed | 320 / 1,200 / 3,300 | tundra, lichen woodland: 2 to 5, 10 to 20 m apart |
| `logcabin` | logs under a roof of turf, 5 to 8 m long, 4.5 m high; seed 3 a store up on legs | 450 / 2,700 / 7,400 | spruce and pine country, mountain valleys: 1 to 4, on ground no steeper than 1 in 8 |
| `timberhouse` | the tall house of a mountain hamlet, 6.5 to 10.5 m: a storey of stone, boards over it, a steep rust-red roof. Seed 0 the stable below and the rooms above, 1 a dormer and a small roof over the door, 2 a gallery with stairs up to it, 3 a store on four stone feet, 4 a roof that runs on down over the firewood, 5 with a lower wing; from 6 on the same six the other way round, in other colours. `snow: 1` where snow lies | 340 / 2,900 / 15,400 | High peaks, and hills with snow or steep green ones: 3 to 8, 11 to 18 m apart, each at its own turn |
| `cairn` | piled stones, 0.8 to 2.3 m; seed 4 with a post, seed 3 flat slabs | 400 / 950 / 2,300 | passes, ridges, tundra: by the way, one to 200 m or more |
| `standing` | set stones, 1.7 to 4.2 m: one, a pair, three in a row, a roofed chamber (seed 4), one fallen | 100 / 500 / 1,700 | grassland, moor, downs: one group in sight at a time |
| `shrine` | a small niche or a pole, with cloths that blow, 2.3 to 3.3 m, of no particular faith | 260 / 600 / 1,900 | by the way, at passes, fords and before dwellings: rare |
| `ruin` | a gate, a round tower, a wall with a window, a tower's corner, a row of columns (seed 4), two arches: 5 to 9 m, ivy on them | 500 / 1,800 / 9,500 | mild, warm and dry country: one in sight at a time; seed 4 suits dry shores |
| `plankbridge` | planks on two logs along x, `span` m long (8), 1.1 to 1.7 m wide; some with rails | 280 / 750 / 1,500 | over a stream: its origin is the middle of the deck, whose ends are at y = 0; its footings go 1.5 m down |
| `stonebridge` | great slabs of grey stone laid flat on stacked piers, `span` m long (8), 1.4 to 2.1 m wide; 2 and 5 with a kerb of stones along one side, 1 and 4 with a slab that sags | 750-960 / 2,630-3,230 / 3,940-5,030 | over a brook on the moor; laid as `plankbridge` is: its origin the middle of the deck, the ends at y = 0, level all along (within 6 cm); its piers go 2.2 m down |
| `rootwood` | the tree of the flooded forest: a broad crown on dark, forked, arching roots, six outlines from 11 to 19 m (seeds 0 to 5); y 0 the water, roots go 2.5 m under it; its leaves are cut out of its strokes ("Sprays") | 150 / 2,000 / 11,800 | in water to 2.5 m deep, in stands, some near enough to walk under |
| `halfwood` | the same tree half grown, 6 to 9 m: slimmer, its crown still open and fresher in colour, on the same roots (heights by seed 7.6, 6.7, 9.0, 7.9, 8.1, 5.8) | 150 / 1,700 / 9,900 | between the great ones and `youngwood`, at the edge of a stand; one kind of tree in all its ages, not many kinds |
| `flamewood` | the same tree in flower, orange to red (seeds 2 and 5 cream), its petals in loose lines on the water at y 0.03 | 165 / 2,180 / 14,500 | one in ten of them, never two side by side |
| `tallwood` | the tall one of the flooded forest: a pale, ridged trunk with a foot like a bottle, a wide low crown in two storeys high up; six outlines from 28 to 40 m (two roofs, two stems, bent twice, old with bare arms) | 150 / 1,300 / 12,000 | by itself or one among a stand, over the rest; in water to 2.5 m deep |
| `youngwood` | the same tree as saplings, in a group: two to six slender stems on thin arched legs, 3.6 to 5 m | 150 / 1,300 / 9,000 | at the edge of a stand, in shallow water |
| `deadwood` | the dead one, bleached, broken off: six outlines from 8 to 20 m, seeds 0, 2 and 5 with a nest | 80 / 400 / 2,600 | one to a kilometre or so, against open water |
| `fallenwood` | the fallen one, 15 to 20 m along x, its torn-up roots at -x, moss, ferns and young trees along its back; ask for a height of 9 (8.4 to 9.7 is how large it is) | 150 / 1,300 / 12,000 | in water 1 to 2.5 m deep, its head may lie on a bank |
| `floatgarden` | a garden that floats, 13 to 20 m along x by 3 m, on a mat of reeds between poles: greens, red flowers, blue ones, one just planted, beans on canes, leeks with yellow flowers and a gourd; `long` for its length | 230 / 1,750 / 10,500 | in rows side by side with lanes of 2 to 4 m, a boat between them |
| `baskets` | three to five baskets set down together: lotus, greens, fruit, one empty; 1.4 m across | 440 / 1,000 / 4,100 | on planks, a landing, a garden's end |
| `boardwalk` | planks on posts along x, `span` long, y 0 the water | 160 / 360 / 670 | over a channel, end to end over a bog |
| `flatboat` | a flat boat, y 0 the water; seeds differ in who and what is in it | 510 / 1,100 / 3,300 | on still water |
| `lotusbed` | pads and pink flowers standing out of the water, 0.9 m | 250 / 700 / 3,200 | still water to 2.5 m deep, in fields |
| `giant` | a fallen tree, round and mossy, as a way over a gorge, along x, `span` (34) from rim to rim and 5 m more each side, y 0 the rims; `giantWay(span)` its height underfoot | 380 / 1,680 / 7,500 | giant forest: one |
| `seastack` | a needle of white rock with turf on it, 23 to 60 m, y 0 the water, 3 m under it; `tint` | 690 / 3,230 / 7,700 | off sea cliffs, 40 to 190 m out |
| `seaarch` | an arch of the same rock, 34 to 43 m high, its -x end to be set into the wall; `tint`. `free: 1`: 42 to 50 m, worn at both ends, stands in the water by itself (some 190 m out from a headland, seen from the rims beside it; one that is set into a headland is hidden from above by it) | 290 / 1,100 / 7,100 | one to a coast |
| `thrift` | cushions with pink heads, 0.2 to 0.3 m; seed 3 pale (`painted-cover.ts`) | 80 / 290 / 1,490 | turf near the edge of sea cliffs, in drifts |
| `ropebridge` | rope and planks along x, `span` (24), `sag` (0.07 of it), `wide` (1.1); its ends at y 0; `ropeWay(span, sag)` its height underfoot; seeds 0 and 3 plain, the others with cloths | 220 / 1,050 / 2,740 | over a gorge, the ground level for 3 m behind each end |
| `rocktower` | the standing stones of a canyon's plain, in its own beds with one dark band, a broad flat cap on a thinner neck; 13 to 27 m high, their foot 10 to 15 m across, `h` sets the height. Seed 0 the tallest, with two necks; 1 a thick one with a slab fallen against its shoulder, one sees through beneath; 2 a low table; 3 a fin, a blade from its narrow side (along x it is broad). Reaches 9 % of its height into the ground | 250 / 2,200 / 9,000 | great canyon: single, far apart, each once in sight |
| `cottonwood` | the broad fresh green tree by the canyon's water, 13 to 19 m (heights by seed 16.9, 16.5, 15.3, 13.9, 16.5, 14.7), as wide as it is high, on a pale furrowed trunk; turns gold (`season`) | 150 / 1,700 / 13,000 | by the pool, along the stream and on the garden steps; one or two alone rather than a row. Its leaves are cut (`sprayed`) |
| `ledgejuniper` | a low juniper on a wound trunk, brown bark and silver dead wood, bare limbs beside the green ones, 3.4 to 6 m | 150 / 1,300 / 10,000 | dry ledges, the foot of a wall, the rim: single, far apart. Its leaves are cut (`sprayed`) |
| `hanggreen` | the green that hangs from a wet bed of rock: moss and fern in cushions and tongues with loose tails, 7 to 16 m wide, 6 to 13 m high (`wide`, `high`), on a wall at x 0. For a real wall call `hangings(mesh, wall, seeps, …)` in `painted-hanging.ts` with a function that says where the rock is, so that it grows out of it | 320 / 1,500 / 5,000 | round a spring that breaks out of a wall, under an overhang; to be seen from 20 to 200 m |
| `islebody` | what hangs beneath a floating island, for a top made of land. Where the edge runs is told by `isle(seed, size)` in `isle.ts` (`rim(a)`, `high(a)`, both of sums only): the land ends on that line, this begins 1.5 m inside it. `size`: mean breadth, 90 to 600 m; all its measures are in metres, the same on a small one and a large one. Origin: the island's middle, y 0 the mean height of its edge. Seed 0 a broad slab with tongues of all lengths; 1 a keel, deepest toward one end; 2 two masses joined at the top, one far deeper, sky between them; 3 a tall narrow block (50 to 120 m); 4 to 7 the same four anew, and so on. From some 240 m on (an edge of 740 m) it is no cone but a mountain range upside down: a wall all round and a land of ridges and points beneath. (No water: what falls there moves, and is the page's.) `near`: with `edge`, a 1 or 0 for each of its corners, comma-separated: 1 where one walks within some 25 m of it. There, at detail 2, the turf's edge is grass blade by blade over bare earth with small stones and thin roots, and what hangs is finer (about 150 triangles more to the metre, so not all round). Roots hang over the edge, moss where light comes; `turf`: the colour at the edge. **An edge of your own:** `rim` and `high`, each a string of numbers (m) with commas between, at equal angles from 0 on round (120 of them; `isleOf` in `isle.ts` gives the same line back); then `size` is taken from them and the masses beneath keep their share of the way out. `deep` (m) if it should hang more or less. Or `edge`: its very corners, "x,y,z,x,y,z,…" about the middle, by their angle: land and rock then share them, and nothing gapes. `land`: the breadth of a square, how many squares each way from the middle, then the least height of the land in each, row by row (`lowest` in `../../painted/island.ts`): the rock stays 2 m under it, or it comes up through a lawn that lies lower than its edge | 1,300 / 5,000 to 10,000 / 21,000 to 64,000 by its size | floating islands |
| `leapstone` | a loose stone to leap on, of the islands' own rock: eight, each another shape and size (seeds 0 to 7; along the way x across x deep, m: 3.6 x 3.1 x 2.3, 2.6 x 2.2 x 1.9, 1.9 x 1.6 x 1, 4.1 x 2.9 x 1.7, 2.3 x 2.6 x 2.9, 3.1 x 2.1 x 1.35, 1.6 x 1.7 x 1.5, 2.9 x 3.4 x 2.9). Its top is at y 0, level within 5 cm, the way over it along x. 0, 3, 4 and 6 carry turf (`turf`: its colour), the others are bare | 100 / 500 / 4,900 | floating islands |
| `lookout` | small things at the end of a climb, the land seen toward +x. Seed 0 a heap of stones about a crooked pole, 3.6 m, what is left of its cloths blowing to +z; 1 a bench of one stone, 2 m long, a flat stone before it; 2 a shelter for one: three dry walls, two slabs for a roof, a seat, open to +x; 3 a low wall bent about a seat, a stick left leaning there; 4 to 7 the same four with other stones. All reach 0.6 m into the ground | 250 / 1,000 / 8,000 | the lookouts: one at each, no two alike |
| `fjordhouse` | a farm on a ledge, doors to +x, backs to the rock. Seed 0 the dwelling, dull red logs on a stone cellar, 8 by 5.6 m, 6.2 m high; 1 the barn, stone below, grey boards above, hay in its hatch, 9.2 by 6.2 m; 2 the store on posts, its upper room wider than the lower; 3 the sheep shed, one slope of turf that runs up to the rock at -x | 700 / 3,500 / 21,000 | the fjord: one farm to a ledge, one of each at most |
| `hayrack` | hay hung to dry on poles along z, `span` m long (6.4), 1.9 m high: 0 full, 1 half filled, 2 fresh and green, 3 nearly bare, the rest raked together | 210 / 1,000 / 6,100 | meadows of the fjord |
| `cliffladder` | ladders down a wall that looks to +x (the rock at x 0), from the edge at y 0 `span` m down (11); 2 and 3 with a landing at each change, 1 and 3 old, rungs missing | 220 / 550 / 900 | from the farm to the water |
| `hoist` | what lifts things over an edge (the edge at x 0, the deep at +x, y 0 the ground), its load `drop` m down (6): 0 a post with an arm, sacks in a net; 1 a winch between crosses, a basket of eggs; 2 three poles, the basket up; 3 an arm with a bundle of hay | 300 / 1,050 / 4,000 | 0 and 3 the fjord farm, 1 and 2 the sea cliffs |
| `boathouse` | the house of a long narrow boat, its open gable to +x, 9 to 12 m with the boat. The ground must fall by `fall` m (0.7) from x 1.1 to x 7.5, smoothly, where the water begins. 0 stone, the boat half out; 1 two houses wall to wall, one shut; 2 tarred logs, the boat at the water's edge; 3 old, half its roof gone, the boat keel up beside it | 730 / 3,500 / 19,200 | the fjord, at the water |
| `edgehouse` | houses that hang out over the edge of a floating island: y 0 the turf, x 0 its edge, +x the air; the back third stands on the turf (x -2 to 0), beams and struts go back into the rock behind x 0, 5 to 9 m down. Seed 0 narrow and tall, a basket on a long rope from its gable; 1 two storeys, the upper wider, a gallery with washing; 2 two grown together, one half a storey and more below the other; 3 no walls: a floor, a roof, a bench, a long pennant; 4 three rooms one below the other, a rope ladder out of the lowest; from 5 on the same five the other way round, in other colours. `lit` as `timberhouse`, and lanterns under the floor. `edgeFlue(seed)` (`painted-overhang.ts`) where its smoke comes out, none from 3. Cloths and washing move in the wind | 480 / 2,340 / 7,400 | a few on the great island's rim, 9 m and more along it (seeds 2 and 4 are 8 m wide), never the same two side by side; best seen from a bridge or a stone, from below |
| `washline` | washing on a line along x: y 0 its two ends, it hangs up to 1.4 m below; `span` (9), `sag` (0.05 of it); four lots | 46 / 310 / 1,100 | between two houses, from eaves to eaves; not over a path |
| `kitepost`, `kite` | a kite on its string, tied to a low post with a reel: a six-sided one, a diamond with a tail of bows, two wings on one spine, a train of round ones; three colourings each. It hangs in the wind, dips aside, is tugged, now and then loops, and half the time hardly moves | string 42 m, `long`; `size` 1.3 | 420 / 1,000 / 2,400; the post 40 / 220 / 420 | over a town or a green, no sort twice. In the page place `kitepost` alone (`long` in its params): `painted/kites.ts` flies the kite from it. `kite(seed, {...}).pose(t, ...)` gives it at any moment. |
| `flagline` | small cloths on a line along x: y 0 its two ends; `span` (16), `sag` (0.07 of it); three lengths of cloth | 90 / 1,060 / 3,300 | over a pass, a gate, between two towers: one or two, not everywhere |
| `stilthut` | a hut on posts, y 0 the water, its feet 2.5 m under, landing and ladder to +x: 0 one house, a net drying at its side; 1 two small ones and planks between, fish on a cord; 2 a floor with a roof and no walls, where nets are mended; 3 old and tall, its straw torn, a creeper over it. `lit` a light within | 720 / 3,300 / 10,700 | the flooded forest, two to five near each other |
| `levernet` | the great net on four bent canes, let down and drawn up by an arm from a small stand; it reaches 9 to 10 m toward +x, `up` 0 (in the water) to 1 | 510 / 1,200 / 3,000 | the edge of a broad water |
| `fishtrap` | stakes with wicker between that lead the fish into a round pound: 0 two arms and a pound, 1 one long arm, 2 winding inward, 3 old and broken. 5 to 9 m; a pole with a rag | 280 / 3,000 / 6,300 | shallow still water |
| `drownedshrine` | a small house for something held dear, of no particular faith, the water risen about its foot, 1.7 to 2.5 m: 0 on a post, 1 on a pillar of stones, 2 three posts under straw, a jar in it, 3 grey and leaning. `lit` a small flame | 170 / 350 / 1,100 | beside the way of the boats, alone |
| `polelantern` | a light for whoever comes home by water, 2 to 3.1 m: 0 one with four sides, 1 two on a cross piece, 2 on three canes, 3 a string of three between two poles (3.4 m along z). `lit` 1: they burn | 170 / 970 / 2,200 | by huts and landings |
| `firetower` | a small light for the boats: a fire in an iron basket, `lit` 1 burns; `towerFire(seed)` (`painted-headland.ts`) is where, in its own frame, for smoke and light; door, ladder and stair to +x. 0 square, 5.1 m and the basket on a post; 1 a long pole on a stone foot, the basket hung high toward +z, over 6 m, stones at its other end; 2 round, 4.3 m, slabs in its wall for a stair; 3 fallen in, cold for good | 300 / 2,020 / 24,500 | headlands of the sea cliffs, 6 m or more from the edge; one to a stretch, 3 far from the others |
| `lighttower` | the great light, a building one goes into: 9 to 10.3 m to its fire, a door 2 m high to +x, slits up the wall. 0 square, a gallery with a rail on corbels, the basket on a drum over it, wood going up on a rope at +z, a lean-to with the winter's wood at -z; 1 round under thick limewash that has come off here and there, a stone lantern with a cap and a vane, casks and a bench; 2 round, a stair of slabs once round the outside with a rope along it, the basket on top; 3 its +z side has come down, the inside open, a heap below. `lit` 1: the fire burns and the slits glow; `lightFire(seed)` (`painted-lighttower.ts`) is where, in its own frame, for smoke and light (3 is cold) | 390 / 3,300 / 30,300 | one to a headland, 14 m or more from the edge, at its own size or up to 1.3 times; `firetower` remains the small light |
| `gullnests` | nests of weed and straw with eggs: 0 a ledge 5.4 m long with five; 1 two ledges one over the other (0 and 1 stand in a wall: the wall at x 0, the ledge let 1 m into it, its top at y 0, white run down below); 2 three in the turf among sea pinks; 3 on a broken stone, 1 m high. `gulls` 1: birds sit on them and one stands by (only once the owner has said yes to gulls). `tint` as `seastack` | 380 / 2,190 / 5,970, with birds about a fifth more | 0 and 1 in the wall, 5 to 25 m under the edge, near a `hoist`; 2 and 3 on the turf by the edge |
| `peatcut` | peat, cut and drying, 7 to 9 m along z, its cut side to +x: 0 the bank they dig from, 1 m high (it lies on level ground and runs out into it behind and at both ends), sods set up, a loaded barrow, the spade; 1 a long stack 1.5 m high and a small one, the barrow empty; 2 an old cutting, slumped and grown over; 3 sods set up in rows, 6 by 6 m | 530 / 2,350 / 8,200 | wet level ground of the moor, 0 with 1 or 3 near it |
| `moorhut` | a low hut of dry stone under turf and heather, door to +x, ropes with stones over it: 0 long, 6.6 by 4.5 m, a stack of peat before it; 1 round, 4.5 m; 2 its back run into the hill (-x); 3 empty, without a roof. `lit` a glow in the doorway. `moorFlue(seed)` (`painted-peat.ts`) is where the smoke comes out, in its own frame; seed 3 has none | 970 / 3,600 / 21,800 | the moor, alone or two in sight of each other |
| `waystone` | a stone with carved lines where paths meet, its carved side to +x: 0 upright, 2 m, one line that winds and runs down, the ways leaving it; 1 low, its face to the sky, rings and hollows; 2 tall and narrow, 2.4 m, strokes counted out in groups; 3 broken, 1.2 m. The lines are drawn near and in the middle, not far off | 60 / 720 / 1,550 | where a path forks, one alone |
| `giantbones` | the bones of a giant beast half out of a wall, along x, seen from +z: `long` 46 m, 22 m high, with the piece of wall they lie in; that wall's face belongs at z = -1.5; `tint` its rock. `wall: 0`: the bones, stages and blocks alone (650 / 5,300 / 11,200), where the land itself is the wall: its face 1 m behind their middle, upright to 25 m or more, the ground before it level | 900 / 6,300 / 14,700 | great canyon: one, in a wall over the way |
| `menhir` | one great standing stone, 3 to 5.3 m, `h`: seeds 0 and 3 a tall blade, 1 and 4 with shoulders, 2 and 5 a slab; broad to +x | 50 / 160 / 400 | moor: a ring or a row, 6 to 9 m apart, seeds mixed |
| `trilithon` | two with a third laid over them, 5 m, to go through along x (2 m wide, 3.9 m high) | 80 / 360 / 820 | one or a few within such a ring |
| `drownedstair` | a stair of eight square steps, 54 m wide, its head 14.6 m over the water (y 0), 30 to 34 m with the tree on it; a flight up it on +x between two doors; it goes 3.6 m under water. `stairTop(x, z)` (`painted-ruins.ts`) how high one stands on it | 1,800 / 8,300 / 35,300 | flooded forest: one. The land under it at least 1.2 m lower than its steps |
| `castle` | a ruin in a ring 40 m across, y 0 the hill's head: gate to +x (3.3 m wide, one can go through), a gate tower, a broken keep to 30 m, a hall with pointed windows | 2,200 / 8,350 / 26,600 | moor: one, on a level head 46 m across |

The dwellings (`painted-homes.ts`) have their door toward +x, and so has what stands by the way (`painted-wayside.ts`) its best side.
`lit` (0 to 1) is how many of their lights burn, in a mesh of its own (`emissive`). They go 0.6 m
under the ground, enough for a slope of 1 in 8 (`timberhouse` 2 m, enough for 1 in 3: put its foot at the height of the ground at its middle, its door downhill or along the slope, not up it); on a steeper one choose a flatter place near by. Keep tall grass off the floor they cover. Cloths are `foliage` and blow to +z at rest.
`timberFlue(seed, P)` (`painted-timber.ts`) is where the smoke of a `timberhouse` comes out, in its own frame; the store (seed 3) has none. One light in three or four (`lit: 0.3`) looks lived in;
all of them lit looks like a stage. None of them has two windows side by side over a door: that makes a face.

`hoodoo` and `arch` take `tint`, the colour of the rock they stand on, and make their bands from it. They go a tenth of their height
under the ground. They are few and big, so they have more triangles than a tree has: swap them by size, as the rocks. `kapok` too:
at a tree's distances its near version would be gone before one stands under it. `snowed(meshes, k)` in `painted-cold.ts` puts snow on any
tree or bush drawn: what of it looks up goes white, by `k` (0 to 1).

### Great things that stand alone in empty country (`painted-dunes.ts`, `painted-drowned.ts`, `painted-camp.ts`, `painted-ice.ts`, `painted-ships.ts`)

For the dunes and the frozen sea: one or two in a picture. Three versions, seeds 0 to 5 six quite different ones, `h` the height.
They reach much further out than they are high, so **stand them as sites, not from a table of trees**: a rule that lets nothing come
nearer than twice its height leaves them in each other's way, and one that swaps by height swaps them far too soon.

| name | what | triangles, far / middle / near | where |
| --- | --- | --- | --- |
| `bones` | the bones of something enormous, 20 to 28 m long along x, 4 to 9 m high: 0 on its back, ribs up, the tail dipping under and coming up again; 1 a hall of ribs under a standing backbone; 2 on its side; 3 a back that goes over and under three times; 4 half swallowed by a dune; 5 three great ribs left. No skull | 1,100 / 4,900 / 12,500 | sand dunes, on a crest or in a hollow; seen along its length, 1 is a vault. They go 1.2 to 4.5 m under |
| `drownedcity` | what the sand has left of one city, brick and blue tile, 7 to 12 m: 0 three domes sunk to their shoulders, 1 two slim towers, one leaning, one snapped with its top lying by it, 2 the top of a gate, 3 a tomb, its dome broken into, its tower leaning, 4 a tipped arcade of pointed arches, one fallen, 5 the tops of a town with a stair | 800 / 3,000 / 13,500 | sand dunes; one to a view, at the foot of a great dune with the sand running up one side of it, or two of them 40 to 100 m apart as if of one place. 0, 2 and 4 read from farthest off |
| `windrock` | rock the wind has carved, thin at the foot, 4 to 8 m: 0 capped, 1 an anvil with a beak, 2 a keel, 3 with a window, 4 blades, 5 a table on two legs; `tint` its stone | 420 / 1,700 / 8,500 | sand dunes, dry country; one to three, 15 m or more apart |
| `sandship` | a wooden ship far from any sea, 21 to 27 m long, 5 to 15 m high: 0 on its side, its ribs bare; 1 its bow coming up out of a dune; 2 broken in two; 3 upright, sunk to its deck, rags on its masts; 4 keel up with a hole in it; 5 a dhow with her yard fallen across her | 1,300 / 3,600 / 9,000 | sand dunes, one to a country |
| `desertcamp` | low tents of goat hair and undyed wool on poles, open to +z, 12 to 15 m across, 2 to 4 m high, a thin red or blue band in the cloth and carpets out in front: 0 a long one and a well; 1 a family's three round a fire; 2 two and a hearth; 3 only a shade, and a well with a sweep; 4 a caravan's halt, its loads set down in a ring; 5 a great one, a well, loads; `lit` 1 its fire burns | 900 / 3,000 / 9,000 | sand dunes, on ground as level as there is; 0, 3 and 5 have a well. 4 goes with camels that are not walking |
| `icearch` | an arch of blue ice to walk through, 8 to 15 m high, along x: 0 broad, 1 a tall gate, 2 sloping from a tower, 3 two openings, 4 a round eye, 5 a wave against a needle; icicles, snow on what looks up, fallen blocks | 620 / 2,600 / 13,000 | blue ice; it is best with the sun on the side one sees |
| `iceship` | a ship caught in the ice, 22 to 30 m long, bow to +x, 11 to 19 m to the top of its masts, blocks of ice heaved up about it: 0 three masts, upright; 1 a brig heeled over with rags of sails; 2 laid up for the winter under a roof of sailcloth; 3 its bow lifted and a mast broken; 4 a long schooner; 5 a hulk with its side stove in | 900 / 2,600 / 6,600 | blue ice, one to a country, side on to the way |
| `icespires` | a group of spires of ice, knee-high to 12 m, flat faced, clear blue at the foot and white at the top: 0 all leaning one way, 1 one great one, 2 a crown, 3 blades in a row, 4 two that cross, 5 a broken one with its top lying by it | 600 / 2,300 / 11,000 (most take under half of that) | blue ice; one group to a hollow, also small ones round the foot of an arch |
| `icefall` | a frozen fall as it hangs from an edge, 8 to 12 m high, its great side to +z, and ice run down its back and both ends too: 0 a broad curtain, 1 one pillar, 2 two steps, 3 hanging, one strand down to the ground, 4 organ pipes, 5 pillars before a hollow | 620 / 2,700 / 13,000 | blue ice, against a bank or a cliff of its height, or by itself; blue where it is lit, deep blue in shade |
| `dogsled` | a sled with its load and the dogs in harness lying round it, up to 4 m high: 0 loaded, the team in pairs; 1 on its side with a blue cloth as a shelter, lines in a fan; 2 stood on end, the load under a cloth; 3 an ochre tent; 4 two sleds and a flag; 5 a sled with a striped sail | 800 / 4,500 / 11,000 | blue ice, snow, tundra, on ground as level as there is, 8 to 20 m from the way; one to a country, or by a ship in the ice |
| `snowhouse` | houses of snow blocks laid in a spiral, 4 to 8 m across, 2 to 3 m high, the door to +x: 0 one with skis stood by it, 1 a house and a store, a hide boat up on blocks, 2 half built, its blocks and a loaded sled about it, 3 a great one behind a wind wall, fish drying, 4 three grown together, 5 one with a red strip on a 5 m pole and a hide in a frame. `lit` 0 to 1: the way in, and a pane of ice over it | 1,300 / 4,600 / 11,500 (most take under two thirds of that) | blue ice, snow, sea ice, on level ground, best toward evening with `lit` 0.5: three to five unlike ones 12 to 25 m apart, doors all within a quarter turn of one way (out of the wind), with `dogsled`, a `walker` or two; not within 100 m of `bear-white` |

In the long grass of the golden plains (`painted-plains.ts`), from the usual tables:

| name | what | triangles, far / middle / near | where |
| --- | --- | --- | --- |
| `drybush` | a low, wide, dense dry bush, 1.1 to 2.3 m high and up to twice as wide, leaves to the ground: 0 a broad mound, 1 cropped to a table, 2 rusty and laid over by the wind (+x), 3 silver and half dead, 4 a ring died out in its middle, 5 upright wands | 170 / 560 / 4,200 | golden plains, savanna, steppe: in loose groups of 2 to 7 of mixed seeds, 5 to 20 m apart, with wide gaps |
| `thicket` | ten or so shrubs of two or three greens grown into one mass, 5 to 10 m long and half as wide, no stem showing: 0 a hill, 1 a wave with a long tail, 2 two heads with dead sticks between, 3 a table cropped level with a way through it, 4 round, highest in its middle, 5 a crescent. Seeds 6 and up are others of the same, some mirrored | 1.8 to 4.5 m | 520 / 1,950 / 13,000 | golden plains, savanna: never sprinkled. At the foot of rock, along a dry stream, round an old `termite` hill, one to three in view and 60 m or more of nothing but grass between |
| `deadstalks` | a clump of last year's stalks, 1.3 to 2.7 m: 0 umbels, 1 dark candles, 2 teasels, 3 pale plumes, 4 rusty dock, 5 round whorls strung on a stem | 170 / 560 / 2,600 | in the grass, a few of one seed together, more by the way and in hollows |

`painted-sculpt.ts` is what the ice, the drowned city and the wind's rock are carved with: join, cut and dent solids given as fields, then `carve` puts a skin on them that
fits a budget and knows how thick and how open each place is. The near ones take 0.5 to 1.7 s each to make: make
them before they are wanted. None of these draws sand or snow about its foot: they go 0.5 to 4 m under, into whatever ground there is.

### What a hamlet works with (`painted-work.ts`)

Built with the dwellings' kit, in the same three versions, seeds 0 to 5 six habits, scaled whole by `h`. The mills' doors look to +z,
because what turns looks to +x; the stores' look to +x, as the dwellings' do. `lit` works as on the dwellings.

| name | what | triangles, far / middle / near | where |
| --- | --- | --- | --- |
| `windmill` | 9.4 to 14 m to the top of a sail: seeds 0 and 3 a stone tower under a cap (3 is worn out, its cloth gone and an arm broken), 1 and 5 a white or tawny tower with a straw hat and a ring of three-cornered sails, 2 a house of boards on one post, 4 eight sides of boards on a stone foot | 520 / 1,450 / 3,700 | one to a hamlet, on a rise, 30 m or more from trees; 1 and 5 on dry shores, 2 and 4 on plains, 0 and 3 anywhere mild |
| `watermill` | a house 4 to 6.6 m long with a wheel at its +x end, 3.8 to 7.2 m high: roofs of slate, straw (seed 1), shingle (2), tile (5) | 800 / 2,250 / 5,400 | on a stream's bank, the wheel over the water |
| `beehive` | a store, 2.5 to 4.4 m: seed 0 one hive of mud, 1 three, 5 a tall one with pegs to climb by; 2 and 4 dry stone; 3 a woven basket on stones under a straw hat | 360 / 1,200 / 3,600 | by the dwellings, 5 to 15 m off, 1 to 4 of a kind: mud with `mudhouse`, stone in hills, the basket in wet and hot country |
| `fieldwall` | dry stone, 0.75 to 1.1 m high, `span` m long (6) along z; seed 4 low and mossy, 2 and 4 with a gap fallen in, 3 with steps over it | 36 / 320 / 1,150 | round fields, along ways, down slopes |
| `terrace` | the same holding up a bank: its face to +x, nothing behind it | 24 / 200 / 800 | in steps across a slope of 1 in 8 to 1 in 3, the ground behind level with its top |
| `sailboat` | 5.4 to 8 m long, mast 4.4 to 6.1 m: seeds 0 and 5 a lugsail, 1 a lateen, 2 a square sail, 3 its sail rolled up, 4 a gaff and a jib; `tint` its hull, `crew: 0` nobody aboard | 360 / 1,150 / 3,500 | lakes, slow wide rivers, shores; seed 3 at a mooring |

- **What turns.** `windmill` and `watermill` are drawn standing still. To turn them, draw the mill with `sails: 0` or `wheel: 0`, and
  `windsails` or `millwheel` (same seed and `h`) by itself: it lies about the origin with its axle along +x.
  `turning(name, seed, P)` gives where it goes (`at`), its `axis` and how far it reaches (`r`). Turn it about its own x first, then
  lay x along `axis`. A turn in 8 to 15 s suits both; seed 3 of `windmill` should not turn.
- **Water.** `watermill` stands on ground at y 0 and expects the water at `water` (-0.4): the boards go 0.35 m into it. The wheel's middle
  is 4 m or so out along +x (`turning`), so keep the bank within 0.3 m of the house's end there. `sailboat` has y 0 on the water; do not sink it.
  Its bow is to +x, and its wind comes over the stern.
- **Walls.** One runs on into the next: place them `span` apart along z with different seeds and the same `h` and `tint`. `rise` is how much
  higher the +z end stands than the -z end; give each length the fall of its own ground.

### Ground cover of one country (`painted-cover.ts`)

`painted-<name>`, or `LANDS.spinifex(seed, { detail, h })`, in the same three versions, seeds 0 to 5 six habits. All sizes go by
the height, so a scaled one keeps its proportions; `r` is how far it reaches from its middle, for a height of 1.

| name | what | r | triangles, far / middle / near | where |
| --- | --- | --- | --- | --- |
| `spinifex` | hummock grass, 0.4 to 0.8 m and its seed stalks above: one, a pair, or grown out into a ring | 1.1 to 2.1 | 70 / 230 / 1,100 | desert, dry savanna: spaced out evenly over bare sand, 2 to 5 m apart |
| `tussock` | dry bunch grass with nodding heads, 0.55 to 1.15 m, one to three tufts | 0.8 to 1 | 45 / 170 / 800 | desert edges, savanna, steppe |
| `cottongrass` | a patch of white tufts over red-brown leaves, 0.32 to 0.6 m | 1.7 to 3.3 | 70 / 240 / 900 | bog, tundra: drifts of 20 or more |
| `bluebell` | a patch of bluebells, 0.32 to 0.48 m | 2.3 to 4.2 | 70 / 260 / 1,100 | under broadleaves in spring: a carpet, patches touching, short grass or none among them |
| `bracken` | a stand of flat triangular fronds, 0.8 to 1.45 m; `season` turns it russet | 1.8 to 2.8 | 80 / 340 / 1,700 | open woods, heaths, hillsides: stands that join |
| `poppy` | a loose patch of poppies and buds, 0.42 to 0.7 m; `bloom` a colour | 1.8 to 3 | 70 / 240 / 900 | the south, steppe, field edges: drifts |
| `mosshummock` | moss in low lumps with sprigs in its hollows, 0.2 to 0.38 m; seed 4 is grey | 5.2 to 6.8 | 110 / 280 / 1,200 | cold wet woods, bog edges; tall grass hides it |
| `waterlily` | slit pads and a few flowers, on the water; `h` is the flower's, 0.13 to 0.2 m | 10 to 15 | 150 / 270 / 920 | still water in mild and hot countries, near the bank |
| `lotus` | round leaves held over the water on stalks, pink cups, seed heads, 0.9 to 1.5 m | 1.4 to 2.1 | 140 / 340 / 1,300 | still shallow water in hot countries |
| `pampas` | a fountain of leaves and tall silver plumes, 2 to 3.2 m; seed 3 is pinkish | 0.5 | 120 / 430 / 2,200 | mild grassland, river flats: singly or in loose groups |

For `waterlily` and `lotus`, y 0 is the water's surface: do not sink them, and give them no slope. Pads lie 1 to 4 cm over it.
The rest are sunk as the others are: 5 cm, and by the slope times half their width; `mosshummock` and `spinifex` have rims that
go under the ground. Dry `tussock` and lavender (a shrub: `SHRUBS.lavender`) are the only ones that read as a colour from far off.

### Painted animals (`painted-beasts.ts`, `painted-beasts-far.ts`, `painted-beasts-great.ts`, `painted-horses.ts`, `painted-tame.ts`, `painted-waders.ts`; built with `beast-kit.ts`)

Posed by their feet: a foot on the ground stays where it was put while the body goes over it, so an animal moved at its own
pace does not skate. Every pose has the same points in the same order at one detail, so the graphics card can go between them.

| name | what | shoulder | triangles, far / middle / near | where |
| --- | --- | --- | --- | --- |
| `bison` | near black in front, a shaggy tawny cape over the hump, beard and mane | 1.8 m | 1,330 / 3,770 / 8,540 | grass steppe, sagebrush; herds of 10 to 60 |
| `pronghorn` | buff, white flanks and rump, white bars on the throat | 0.95 m | 1,050 / 2,640 / 5,180 | steppe in flower, sagebrush; 5 to 25 |
| `gazelle` | fawn over white with a dark band between, ringed horns | 0.9 m | 1,070 / 2,580 / 4,800 | savanna; 5 to 30, strung out |
| `wildebeest` | slate, black face and mane, pale beard, bars at the shoulder | 1.35 m | 1,130 / 3,070 / 6,680 | savanna, floodplain; 15 to 100 |
| `zebra` | bold bars, narrow ones down the face to a dark nose, upright mane | 1.3 m | 1,320 / 3,880 / 8,880 | savanna, floodplain, among the wildebeest; 4 to 20 |
| `horse-bay`, `horse-grey`, `horse-dun`, `horse-black` | wild horses, one build in four coats: long mane and tail that hang when they stand and stream when they run (both swing by `flow`) | 1.48 m | 1,130 / 3,870 / 9,000 (black 7,240) | grass steppe, prairie, river meadow; 5 to 30, the coats mixed: most bay and dun, a grey or a black here and there |
| `stag`, `hind` | red deer: grey brown; the stag with a dark shaggy neck and antlers | 1.25, 1.1 m | 1,220 / 2,890 / 5,580; 890 / 2,320 / 4,320 | woods and their clearings, river meadow, heath; one or two stags to 5 to 15 hinds |
| `caribou` | grey brown, pale neck and mane carried low, antlers up and over | 1.15 m | 1,360 / 3,140 / 6,150 | tundra, lichen woodland, bog; 15 to 100 |
| `ibex` | thickset, dark legs and flank line, long ridged horns in one curve | 0.9 m | 1,180 / 2,730 / 4,980 | alpine meadow, scree, treeline; 4 to 15 |
| `bighorn`, `bighorn-ewe` | the wild sheep of the canyon: brown, white rump, belly and muzzle; the ram's horns go once round his cheeks, the ewe's are short | 1.0 m, 0.88 m | 1,210 / 2,720 / 4,880 | the canyon's ledges and the foot of its walls; 3 to 9, one ram in three; a band of rams apart |
| `walker-red`, `walker-ochre`, `walker-blue` (`travellers.ts`, not in the list of animals) | the three who walk before us: grown men, 7.8 heads tall, on the bones of real ones, lean, in loose clothes that say nothing of the body in them; no faces. One tall, in a long wrapped coat with wide open sleeves, his hood up; one older, with a grey beard, a coat to the knees, strips of cloth wound round his calves, his hood on his back; one younger, in a short coat, wide trousers and a grey hood of its own with its edge turned back. A bag at the hip and nothing on the back, so that the cloth can fly. Each under a long cloak of another cut (`cloaks.ts`): almost to the ankle, madder red; heavy, ochre, to the middle of the calf, two woven stripes; woad blue, pinned on the right shoulder so that this arm is free | 1.84, 1.78, 1.76 m | 1,460 / 5,280 / 23,300 at most, without the cloak | `travellerOf(name, detail, curl, hooded)`: the body with what it wears and carries, standing with arms out (`STOOD`: where each bone begins and which way it goes), and for each point the bones it goes with and how much (`bone`, `part`). `curl`: open hands (0.45) or fists (1.6), the same points in both; `hooded`: his hood up or lying on his back, whatever he usually does. The coat's skirts are two, open in front and behind, each with its own leg. `MAN` (in `cloaks.ts`): the bones' lengths; `MEN`: how tall and broad each is, what he wears, his colors. `cloakOf(name)`: the cloak as a grid of cloth (`rest` as it hangs, `cut` its true lengths, `held` the points fast on the chest, `tint` the color anywhere on it); `cloakMesh` draws one; `COAT` and `LOOSE`: trunk and limbs in their clothes, as the cloth feels them |
| `party-guide`, `party-old`, `party-bearer`, `party-child` (`painted-party.ts`, not in the list of animals) | the four who walk before us over the islands: tall, red cloak, staff with a lantern; small and bent, green cloak, straw hat like a disc, basket; broad, ochre coat, a frame of baggage above the head, a pot that swings; two thirds as tall, blue jacket, pale scarf, a kite on the back | 1.86, 1.56, 1.78, 1.22 m | 1,000 / 3,190 / 16,700 at most | only they, always the same four. `partyPose(name, act, u, detail)`, acts in `PARTY_CLIPS`: walk, run, leap, wait, give (a held-out hand), back (looks back), point, rope. `leapAt(name, t, gap, rise)` gives the pose and the place for a leap of any length: 1 to 1.4 m for the old one, up to 1.8 for the bearer and the guide, 2.5 for the child. `handed(gap, rise)` says where the guide stands and turns so that the old one takes the held-out hand as they land. Two acts meet without a jerk if the first 0.2 s of the new one are mixed with the last pose of the one before, above all when the old one or the bearer leaps out of standing |
| `camel` | one hump, dark wool on hump, throat and shoulder | 1.85 m | 1,050 / 2,940 / 6,490 | dunes, gravel plain, dry wash, oasis; 3 to 12, strung out |
| `camel-pale`, `camel-pack`, `camel-pack-pale`, `camel-pack-dark`, `camel-rider`, `camel-rider-2` | the camel in a paler coat; laden: striped bales and rolled carpets on a red cloth, or two jars and bales on a blue one; ridden: a rider in an indigo robe, or in a cream one with a red head cloth. Same gaits and clips as `camel` | 1.85 m, 3 m with its load or rider | 1,470 / 3,980 / 8,840 (`camel-pale` as `camel`) | sand dunes and the ways into them: one caravan of 7 to 11 in single file along one sharp crest, 4 to 7 m from nose to nose and no two gaps alike, a rider first and one last, nothing else in the view, the loads mixed, all in `walk` at different points of the stride. Best 20 to 80 m off and side on |
| `camel-lying`, `camel-pale-lying`, `camel-pack-lying`, `camel-pack-pale-lying`, `camel-pack-dark-lying`; `cow-lying`, `cow-pied-lying`, `buffalo-lying`, `sheep-lying`, `bison-lying`, `wildebeest-lying`, `hind-lying`, `caribou-lying`, `oryx-lying`, `muskox-lying` | the same beasts at rest: in `graze` they lie with their legs folded under them, chewing, and look slowly from side to side; `raise` is getting up, hind end first and then the knees, about 2.5 s for a camel or a cow and 1.5 s for the rest, and played backwards it is lying down. `walk` and `run` are the ordinary ones, so a beast can lie, get up and go. Standing (`raise` at 1) it is the same as the ordinary one looking up | lying, a camel is 1.4 m to the hump | as the beast itself | camels round `desertcamp` 4, three to six within 15 m of the fire, loads on or off, heads all away from the wind; the others as a third to a half of a herd that grazes, in twos and threes a few metres apart, on short turf, moss, gravel or snow only: in the long grass of the plains nothing of them shows |
| `oryx` | nearly white, dark legs and a dark line low on the flank, a patched face, two straight horns 0.85 m long | 1.15 m, 2.2 m to the horns' points | 1,060 / 3,370 / 7,370 | sand dunes, gravel plain, dry wash: 4 to 12, strung out along a crest or resting on its lee side (`oryx-lying`, a third of them), nothing else by them |
| `muskox` | low and dark, hair to its hocks, a pale saddle, horns from a plate over the brow down past the cheeks | 1.3 m | 1,160 / 4,000 / 9,000 | blue ice, snowfield, tundra: 5 to 14 close together, 2 to 4 m apart; startled, they stand in a ring, heads out |
| `elephant` | grey, dust on its back, ears that hang and flap, tusks; the trunk hangs, tears grass and brings it up | 3.1 m | 1,070 / 3,340 / 7,220 | savanna, floodplain, open woodland; 4 to 15, with young |
| `giraffe` | brown patches in a pale net, short mane; `graze` is browsing with its nose at 4.7 m | 3 m, 5 at the horns | 1,490 / 3,840 / 8,350 | savanna, acacia woodland; 1 to 8, far apart, some beside a tree |
| `bear` | dark brown, grizzled over hump and back, low headed | 1.15 m | 970 / 2,910 / 6,630 | conifer woods, river banks, tundra, alpine meadow; alone, or with one or two young |
| `bear-white`, `bear-white-cub` | the white bear, cream where the sun is on it: long low neck, narrow head, small ears, heavy behind; its cub, not half as long | 1.4 m, 0.6 m | 990 / 3,570 / 8,510 | bare blue ice, best where it is dark (on snow it is lost): one alone, or one with one or two cubs a few metres behind it; well away (100 m and more) from seals, sleds and houses |
| `wolf` | pale grey with a dark line along the back, so that it is seen on dark ground and on light, pale legs and cheeks, a brush; `graze` is following a scent | 0.8 m | 1,070 / 3,120 / 7,210 | woods, tundra, steppe; 3 to 8 in a file, far from the grazers |
| `lion`, `lioness`, `lion-cub`, `tiger`, `leopard`, `jaguar`, `snow-leopard`, `puma`, `cheetah`, `lynx`, `caracal` (`painted-cats.ts`), each also `-lying` | the cats, one maker with measures and coats (`KINDS`): long low trunk, round head with a short muzzle, soft paws, a tail that hangs in a curve and turns up. Manes are locks over a dark ruff; spots, rosettes and stripes are dabs of paint on the skin (`Build.dabs`). `graze` is standing with the head low, watching; `-lying` lies with its forelegs out and gets up fore end first | 1.18, 1.02, 0.44, 1.0, 0.66, 0.72, 0.6, 0.7, 0.82, 0.64, 0.47 m | 1,350 / 3,940 / 8,940 at most (lion); the plain ones 980 / 2,810 / 5,580 | lions, cheetah: golden plains; leopard: plains, jungle; jaguar: jungle, flooded forest; tiger: bamboo, jungle; snow leopard: high peaks; puma: red rocks, canyon; lynx: conifer and maple woods; caracal: dunes, dry scrub |
| `caribou-calf`, `muskox-calf` (`painted-young.ts`) | long legs, slight body, short head, no horns; the second a ball of dark wool on pale legs | 0.72, 0.7 m | 910 / 2,350 / 4,450; 1,030 / 3,670 / 8,910 | in the middle of their herds |
| `jackal`, `coyote` (`painted-beasts-more.ts`, as all to the moose) | slighter than the wolf, great ears, thin muzzle; the jackal with a black saddle | 0.44, 0.58 m | 960 / 2,840 / 6,170 | jackal: golden plains, dunes, in twos; coyote: prairie, red rocks, alone or two |
| `hyena`, `hyena-lying` | a back that slopes down behind, a neck as thick as its head, round ears, spots, a mane on end | 0.86 m | 1,140 / 3,220 / 7,230 | golden plains; 3 to 8, after the lions |
| `warthog` | a flat head too large for it, tusks curling up, a long thin mane; its tail stands straight up when it runs | 0.72 m | 1,090 / 3,020 / 6,350 | golden plains; 2 to 5 in a file |
| `rhino` | grey, a hump over the neck, a long square head near the ground, two horns | 1.75 m | 960 / 3,070 / 6,320 | golden plains; one, or two |
| `hippo` | a barrel on short legs, rosy beneath; `run` is its walk, faster | 1.45 m | 940 / 2,530 / 5,000 | flooded forest, rivers of the plains: 3 to 10, in water to 1 m deep, or on the bank |
| `moose`, `moose-cow`, `moose-cow-lying` | high on pale legs, a hump, a hanging lip, a bell at the throat; the bull's antlers are palms. `graze` is browsing, its nose at about 1 m; `run` is a trot | 1.95, 1.82 m | 1,290 / 3,240 / 6,480; 990 / 2,790 / 5,730 | maple lakes, giant forest, by water or in it to its knees; one, or a cow and a bull |
| `vulture`, `eagle` (`painted-raptors.ts`) | on the ground: the first hunched, brown with a pale ruff and a bare neck, `graze` is tearing at a carcass; the second upright, dark, gold at the nape | 0.8, 0.85 m tall | 600 / 1,300 / 3,050 | plains, dunes: 2 to 12 round something dead; eagle: rocks, peaks, canyon, alone |
| `vulture-flying`, `eagle-flying` | the same in the air, 2.3 m and 2.2 m from wing to wing, the ends of the wings parted like fingers. `walk` beats, `run` glides, `graze` soars; `raise` comes down: it rears, brakes with two beats, stands and shuts its wings (backwards: goes up), about 2.5 s; at its end put the standing one in its place. The origin is where its feet would be: add the height | | 600 / 1,320 / 2,870 | over where the others are; circling, 20 to 80 m up |
| `ostrich`, `ostrich-hen` | a dark ball of plumes, white at wing and tail; the hen grey brown | 2.4 m tall | 640 / 1,380 / 3,500 | golden plains, dry scrub; one cock, 2 to 5 hens |
| `crocodile` (`painted-beasts-warm.ts`) | 4 m, low, a saw along its back; `graze` is lying on its belly, `raise` getting up on its legs | 0.5 m | 1,030 / 2,590 / 4,750 | flooded forest, rivers of the plains: on a bank, its nose to the water, or in it to its back; 1 to 4 |
| `monkey` | a langur: silver grey, black face and hands, the tail longer than itself, carried up and over | 0.5 m | 840 / 2,950 / 6,430 | jungle towers, flooded forest, ruins; 5 to 15, on the ground, on walls and great boughs |
| `yak`, `yak-lying` (`painted-beasts-small.ts`, as all to the prairie dog) | a curtain of dark hair to its hocks, a hump, a white muzzle, horns out and up | 1.6 m | 1,270 / 3,370 / 7,340 | high peaks, high pass; 2 to 10, some with the caravans |
| `tapir` | black before and behind, a white cloth over its back, a short trunk | 1.0 m | 990 / 3,110 / 6,260 | jungle towers, flooded forest, by water; alone or a pair |
| `panda` | round, white, black legs and ears and a band over the shoulders | 0.78 m | 960 / 3,130 / 6,680 | bamboo by the rice terraces and in the jungle; alone, or two |
| `otter`, `beaver` | long and low, a thick tail; a hump of fur with a paddle | 0.27, 0.4 m | 800 / 2,160 / 3,990; 820 / 2,240 / 4,170 | rivers and lakes with trees; otters 2 to 4, beavers one or two |
| `meerkat`, `marmot`, `prairie-dog` | at the end of `raise` they sit up on their hind legs, straight as a post, forelegs hanging | 0.17, 0.24, 0.17 m; up, 0.36, 0.5, 0.35 m | 800 / 2,240 / 4,380 at most | short grass, sand, stones: 5 to 20 close together, a third of them up; meerkat in dunes and dry plains, marmot high up, prairie dog on the prairie |
| `orca`, `whale`, `salmon`, `turtle` (`painted-swimmers.ts`) | in the water: **y 0 is its top**, over the middle of the body, and most of each is beneath it. `walk`, `run` swim; `graze` is the whales' coming up for air, rolling over and going down (the great one shows its tail; a round takes 8 to 12 s), the others hang in the water; `raise`, done once, is a leap out and back in (1.5 s for the salmon, 3 for the orca, 5 for the whale; the turtle takes breath) | 6.5, 13, 0.85, 1.15 m long | 380 / 1,230 / 3,930 at most | open sea by the cliffs: orcas 3 to 6, one whale 150 m off or more; salmon 5 to 20 in a river below a fall; turtle in warm shallows, one or two |
| `owl`, `pelican`, `pelican-flying` (`painted-raptors.ts`) | the owl a barrel with a round head and two tufts, which it turns far to either side in `graze`; the pelican white, its neck in an S, a yellow bill as long as that; its flying one as the vulture's | 0.65, 1.2 m tall | 650 / 1,340 / 3,050 at most | owl: giant forest, ruins, on a stump or a wall, alone; pelicans: lakes, flooded forest, warm shores, 3 to 12 |
| `monkey-sitting` | the monkey, whose `raise` ends sitting on its haunches | 0.5 m | as `monkey` | among the others, one in three |
| `red-fox`, `brown-hare`, `wild-boar`, `wild-piglet` (`painted-beasts-little.ts`) | the fox, hare, boar and piglet of `creature.ts`, in their colours and sizes, as `Build`s, so that the skeleton can move them. Those stay as they are; whoever wants these uses these names. The hare sits up at the end of `raise`, its ears lie back as it runs | 0.37, 0.2, 0.98, 0.35 m | 960 / 1,280 / 7,350 at most (`light`: the middle one has the far one's rings) | as those |
| `crane`, `crane-dancing`, `crane-flying` (`painted-raptors.ts`) | grey, a black neck with a white line, a red crown, plumes over the tail. `crane-dancing` has its wings half open: its `graze` is the dance (about 5 s a round: a bow, a leap with both feet off the ground, the head thrown back), its `raise` folds them and ends as the crane stands; backwards, it begins | 1.25 m tall | 630 / 1,380 / 2,980 | misty moor, wet meadows, lakes: a pair dances, others feed by |
| `KIND-calf` of moose-cow, camel, the four wild horses, donkey, cow, cow-pied, buffalo, yak, wildebeest, oryx, sheep, sheep-brown, goat, goat-tawny, gazelle, pronghorn, ibex, bighorn-ewe (`painted-calves-more.ts`) | the young: long legs, a straight slight back, a short face, great ears, no horns; moose, camel, buffalo, yak, wildebeest and oryx in another coat than the mother's; the foal with a short mane on end and a brush, the lamb in tight wool | about half of the mother's | 970 / 3,210 / 6,990 at most | beside the mother |
| `sheep`, `sheep-brown` | a deep fleece that hangs in locks, dark bare face and legs | 0.7 m | 1,040 / 3,860 / 8,760 | the walled fields and short grass round a hamlet; 8 to 20, one in ten or so brown |
| `goat`, `goat-tawny` | dark in front and white behind, or tawny with a dark back; horns back in one curve, beard, a fringe of long hair | 0.75 m | 1,140 / 3,040 / 6,340 | dry hamlets, scree and scrub near one; 3 to 12, the coats mixed |
| `cow`, `cow-pied` | red with a white face, or black and white; short horns, udder | 1.32 m | 1,140 / 3,020 / 7,330 | river meadow and pasture by a hamlet; 1 to 6 |
| `buffalo`, `buffalo-egret`, `buffalo-lying` | the water buffalo: slate grey, dried mud over its back, horns like a flat crescent; feeds at the top of the water (`graze`: its nose is at 0.62 m), lying it is under to its spine. The second has a small white egret standing on its back | 1.36 m | 1,190 / 3,980 / 8,970 | shallow water 0.55 to 0.75 m deep (to its belly), rice terraces, river meadow; 2 to 6, one in four with the egret, one or two lying. Not on dry land in `graze` |
| `donkey`, `donkey-pack` | grey, pale muzzle, dark cross at the shoulder; the second carries a blanket, two baskets and a rolled hide | 1.13 m | 990 / 3,180 / 6,950; 1,460 / 3,990 / 8,980 | one or two by a house; the loaded one on a path, with a walker ahead of it |
| `hen`, `hen-pale`, `cock` | `graze` is three pecks and a pause (the cock's, two) | 0.4 m tall, the cock 0.47 | 610 / 1,290 / 3,060 (cock 620 / 1,330 / 3,230) | the trodden ground at a door; 3 to 8 hens and one cock |
| `flamingo` | pale rose, black under the wing; `graze` sweeps its bill through the water | 1.35 m tall | 580 / 1,260 / 3,220 | shallow lakes, salt pans, lagoons; 20 to 300 |
| `seal`, `seal-pale` | slate; fawn with a dark head and a dark band down each flank, lying half on its side. They lie in every clip but `raise` (chest and tail up, looking) and `walk`, `run` (hitching along on the belly) | 2.6 m, 2.4 m long | 330 / 920 / 1,830 | blue ice, best by open water; four to nine together, 2 to 6 m apart, both coats mixed, turned every way; most `graze`, one `raise` now and then |
| `heron` | grey, pale neck, black crest; `graze` waits, and strikes once a round | 0.95 m tall | 650 / 1,380 / 3,360 | river banks, marsh, lake edge; alone, or a few well apart |
| `egret` | the heron's build, white all over, yellow bill, black legs | 0.95 m tall | 650 / 1,380 / 3,360 | flooded forest, rice terraces, marsh: 2 to 7, some metres apart, in water to 0.25 m, or up in a dead tree in `raise` |

`BEASTS.bison.pose(clip, u, detail)` gives `{ mesh, flow, short }`. `flow` has two numbers to a point, as `stage/beasts.ts` wants: how far
along a tail or lock of hair it is (m), and a number of that lock's own. The clips are in `CLIPS`:

- `walk` and `run` (16 poses each) go round. A round carries it `BEASTS.bison.walk.stride` metres; at its own pace that takes `.seconds`.
  **Move it by `stride` times the phase it went through, or its feet slide.**
- `graze` (12, round): head down, tearing and swinging slowly from side to side, on the spot. A round is about 6 seconds.
- `raise` (10, done once): from grazing at 0 to standing and looking at 1, in about a second. Hold it at 1 for a beast on watch; run it
  backward to go back to grazing. It starts where `graze` starts, so blend between those two at phase 0. To walk off, blend from its end.

The elephant never gallops: its `run` is its walk, faster. The two water birds stand on the bed of the water, at y 0, not on its surface: 5 to 20 cm of
water suits both, and dry ground does too. Sheep, goats and
hens are lower than long grass: where they stand it should be grazed or trodden short, or only their backs show. `BEASTS.x.top` is how high the highest point is when it looks up.

On the stage's herds: `beasts({ clips: Object.values(CLIPS), make: (c, u) => { const p = b.pose(NAMES[c], u, 1); return shape([p.mesh], [[...p.flow]]); }, front:
b.front, rear: b.rear, middle: b.middle, head: b.head, tints, at })`. The colours are the animal's own, so `tints` should stay near white (0.86 to 1.1);
sizes 0.92 to 1.06, and about one in eight at 0.62 for the young. Leave the stage's pulling out of shape (`AIR.deform`) off at a walk: it dissolves the legs of
anything slow and heavy.

An elephant's trunk is known to the skeleton (`painted/wild/rig.ts`) by its shape: one `rod` of more than five points that begins at the head and hangs down by more than half a leg's length. Drawn otherwise it does not move.
`Build.melt` (m) lets a leg, the neck and the head take the light and the colour of the body where they come out of it, so that no edge is seen there; about a tenth of the height at the shoulder. `Build.maned`: only its legs.
`studio/family.ts OUT.png lion tiger ... --outline` puts a whole family side by side at one scale beside a person, standing, running and at rest.
`studio/poses.ts OUT.png bison` draws every clip in strips in Node, and checks what a picture does not show: the same points in every
pose, no foot off its place or under the ground, near, middle and far one outline, triangles.

### People: of a hamlet, on the ice, in the dunes (`painted-folk.ts`, `painted-folk-far.ts`, `painted-well.ts`, `painted-team.ts`; the bodies are `people.ts`'s)

In `BEASTS` with the animals, with the same clips, so the card draws them the same way. No faces. They face +x. `front`, `rear` and `top` are of the
body standing. `raise` ends with them standing up (or sitting straight) and looking. Keep the grass under about 0.3 m where they are: it hides the work.
The work is made of twelve beats of half a second (`beats` in `painted-folk.ts`): an act takes one, and between two acts they are still. So a round of `graze` lasts 6 s, as
`herd.ts` plays it, and goes straight from pose to pose: slower or eased, it is a toy again. Give no two that stand together the same `u0`. The lying animals are made the same way.
On the ice, one strongly coloured coat to a view: the fisher's red, or the ochre of the sled's driver. The others are in hide and wool.

| name | what | tall | far / middle / near | `graze` is the work | where |
| --- | --- | --- | --- | --- | --- |
| `folk-hoe`, `folk-hoe-2` | a man in a straw hat, a woman in a red kerchief; walking, the hoe is over the shoulder | 1.72, 1.62 m | 510 / 2,150 / 10,000 | three strokes of the hoe, then they stand up and look about | bare or low ground inside field walls, one to three, 3 m or more apart, much the same way round |
| `folk-pails`, `folk-pails-2` | a yoke across the shoulders and two pails of water | 1.63, 1.75 m | 790 / 2,900 / 11,500 | they look one way and the other; the weight goes to the other foot, the pails swing after it | between water and a door; the yoke is 1.3 m wide |
| `folk-sit`, `folk-sit-2` | an old man with both hands on a stick; a woman sorting from a basket at her side into one in her lap | 1.3 m sitting | 550 to 1,160 / 3,030 / 11,200 | a long look, a nod, a sigh; a hand goes down to the basket, and what it finds is turned over and held up | by a door, back to the wall; the stool is theirs. They only sit: every clip but `raise` is the work |
| `folk-child`, `folk-child-2` | a boy, a smaller girl in a skirt; `run` is a real run, both feet off the ground | 1.16, 1.02 m | 490 / 1,900 / 8,900 | bent over something in the grass, a hand goes out to it, pokes and is pulled back | among the houses, two together, one behind the other |
| `folk-fisher` | on a box by a hole in the ice, dark red coat with pale fur, a wall of snow at the back, the catch in a row, a long chisel stood by | 1.35 m sitting | 1,270 / 3,540 / 16,800 | a jerk of the rod, a glance aside, another; then something bites and they throw their weight back | blue ice, sea ice: alone, or two 15 m or more apart, the wall to the wind; some way from `seal` and out of sight of `bear-white`. Sits in every clip |
| `folk-cutter` | in a brown hide coat, sawing blocks from a bank of snow with a long blade, what is cut stacked behind | 1.72 m | 980 / 3,390 / 16,600 | three strokes of the saw; they draw it out, straighten and look, and set it in again | 5 to 8 m from `snowhouse` 2 (half built), facing any way. Stands in every clip: does not walk |
| `folk-hauler` | leaning into a rope over the shoulder, a loaded sled behind; grey-brown wool | 1.74 m, 3.6 m with the sled | 1,190 / 3,740 / 17,000 | they stand, the rope hangs: a look back at the load, a deep breath, the weight on the other leg | crossing the ice or a snowfield, level ground, alone, 20 to 60 m off and side on |
| `folk-leader` | in a long blue robe and a pale head cloth, a tall staff that goes down once in two steps | 1.76 m | 500 / 1,980 / 9,030 | both hands on the staff, waiting: a look to one side, then back along the caravan | before the first camel of a caravan, 4 to 6 m ahead of its nose; or by `desertcamp` |
| `folk-tea` | on a red rug, a brass pot in one hand: it goes up at arm's length and pours a long thin stream into a glass | 1.05 m kneeling | 780 / 2,320 / 10,300 | one glass poured, and held out to whoever sits beside them | by the fire of `desertcamp` 1, 4 or 5, 1.5 to 2.5 m from it, facing it. Kneels in every clip |
| `folk-well` | a woman in ochre at a round stone well with a small shingled roof: one piece with the well, whose middle is 1.06 m before her | 1.64 m, the roof 2.9 m | 1,000 / 3,090 / 11,600 | four pulls on the rope, hand over hand, and the pail comes up over the edge; she swings it to the rim, stands and looks aside, lets it down again and looks after it | in the middle of a hamlet or beside its path, level ground, one to a hamlet, turned 30 to 45 degrees to the way (straight from the side it is one post under a triangle). Stands in every clip |
| `folk-sweep` | a man in a straw hat at a low mud well with a sweep: a long pole on a forked trunk, stones bound to its thick end; a trough beside it. One piece, 7 m long, from the man at the origin to the weight at +x 6.7 m | 1.74 m, the pole's tip up to 5 m | 960 / 3,220 / 12,500 | he hauls the pole down against its weight, waits for the pail to fill, and the weight lifts it for him; he holds it on the rim and looks round | dry country: steppe, golden plains, the edge of the dunes, with camels, goats or cattle near the trough; one in view at most, in low ground where water would be, its pole against sky or pale grass, side on, 20 to 80 m off, on ground level to within 15 cm; not among the high dunes. Stands in every clip |
| `dogteam` | five dogs in two pairs and one before them, their lines, a loaded sled, a driver on its runners; one piece, 8.5 m long, its middle at the origin | 1.8 m | 5,500 / 6,200 / 18,000 | the dogs lie in the snow and look about, the driver waits | blue ice, sea ice, snowfield, on ground level to within 10 cm over its length and wide turns only (it does not bend): one in view, 20 to 80 m off, crossing. `walk` is a trot, 2.2 m/s; `run` a gallop, 5 m/s; `raise` is the dogs getting up one after another, 2.5 s, and played backwards they lie down. It can come from afar, stop by the snow houses, rest, and go on |
| `folk-poler`, `folk-poler-2` | in the stern of a flat boat (a part of them; **y 0 is the water**, the pole goes 1.6 m under it): a red robe and a straw hat, two baskets; a blue coat and a pale head cloth, three | 1.74, 1.66 m; boat 5.8, 6.4 m | 840 / 2,790 / 10,830; 900 / 2,790 / 11,240 | `graze`: the pole stands upright, both hands on it, a long look each way. `walk` is one stroke of the pole: 4.4 m in 6 s, slow as it goes in, fastest as it comes out, then it glides | goers on the flooded forest's lake, 3 m of water or less, 6 m from anything |
| `folk-shepherd` | a brown coat, a broad hat, a crook as tall as they are | 1.74 m | 520 / 2,130 / 10,240 | both hands on the crook, looking along the flock; then the crook goes up toward one that has strayed | on the turf of the sea cliffs or on the moor, 6 to 15 m from `sheep` |

The pails of the two wells go down into the ground (1 m and 2.7 m), hidden by the land; `under` tells the check so. The dark in a well lies 15 cm below its rim, so grass up to that height does not show in it.

A new one is a list of stances (`Stance` in `people.ts`: hips, bend, feet, where the hands close) and what they hold.

And for the floor of a wood (`floor.ts`), all small: detail 0 is 50-130 triangles, detail 2 at most 2,700.

| name | what | its own parameters |
| --- | --- | --- |
| `snag` | a dead conifer still standing: the top snapped off, bark going, limb stubs, bracket fungi | `age` (size), `broken` 0.15-0.95 (share of its height left) |
| `log` | a fallen stem along x, sunk a little: moss on top, a cut or torn end, stubs, brackets | `length`, `girth` (radius) in metres, `roots` 1 for a root plate |
| `stump` | a stump with its root flare and moss | `girth`, `height` in metres, `cut` 1 sawn, 0 broken |
| `fern` | fronds arching from one crown, cut into pinnae | `size` frond length in metres, `season` 0 green to 1 rust |
| `shrub` | thin stems fanning from a stool, leaves in small pads | `size` 0-1 (0.8 to 3.2 m), `leaf` "#rrggbb" |
| `bilberry` | a knee-high mat of wiry shoots and small bright leaves, the commonest thing on the floor of a northern conifer wood; 100-170 / 260-540 / 1,600-3,500 triangles | `size` patch radius in metres (0.3-1.5), `season` "autumn" turns it red |
| `litter` | what falls and stays: dead twigs, some forked, and spruce cones; 36-45 / 120-300 / 310-1,130 triangles | `size` patch radius in metres (0.3-1.5) |

Rocks (`rock.ts`), each with `rock` (what it is made of: `granite`, `sandstone`, `limestone`, `basalt`,
`shale`, as Vista's `LITHOLOGY_OF_ROCK` gives it), `size` in metres across and `moss` 0-1:

| name | what |
| --- | --- |
| `rock` | a boulder, part sunk; `form` can turn it into any of the others |
| `slab` | a flat stone |
| `outcrop` | ledges of one tilted bed with rubble at the foot (5-11 m) |
| `scree` | small stones scattered over a patch |
| `skystone` | a rock that floats: turf and a few trees on top, ledges tapering to hanging points below, creepers at the rim, pieces adrift round it. Its top is at the origin. `size` is the top's radius (22), `trees` 0 leaves it bare, `fall` 1 runs a stream off the rim (a mesh of kind `water`). `isle` 1: of the floating islands' own rock (`islebody`), with nothing adrift round it, for those that hang beside the islands |

Animals (`creature.ts`) are posed by rule. `gait` says what the animal is doing and `phase` (0 to 1)
where it is in the stride; to make it move, ask for the model again each frame with the phase run on
(a deer takes 2 to 4 ms). Feet are placed first and the legs solved to them, so a foot on the ground
stays put while the body passes over it: move the instance forward by the gait's stride each cycle
(walk 0.62 m, trot 0.95 m, gallop 1.5 m, times the animal's scale).

| name | what | parameters |
| --- | --- | --- |
| `deer` | a red deer, 1.2 m at the shoulder | `sex` `"hind"`, `"stag"` (antlers) or `"fawn"` (small, spotted); `gait` `"stand"`, `"alert"`, `"graze"`, `"walk"`, `"trot"`, `"gallop"`; `phase` 0-1 |
| `fox` | a red fox, 0.4 m at the shoulder: sharp face, big ears, dark legs, a brush with a white tip | `gait` `"stand"`, `"alert"`, `"graze"` (nose down), `"walk"`, `"trot"`, `"gallop"`, `"sit"`; `phase` 0-1 |
| `hare` | a hare, 0.5 m long: round back, long folded hind legs, long black-tipped ears | `gait` `"stand"` (crouched), `"alert"` (up on its haunches), `"graze"`, `"walk"`, `"gallop"` (a bound to a phase of 0-1); `phase` |
| `boar` | a wild boar, 0.9 m at its high shoulder: a wedge of a head carried low, a narrow rump | `gait` as the deer (`"graze"` roots); `phase`; `young` 1 for a striped piglet, a third the size |
| `heron` | a grey heron, 0.95 m standing | `gait` `"stand"`, `"stalk"` (wading, neck out; two 0.3 m steps to a phase of 0-1), `"fly"` (a wingbeat to a phase; **the body is at the origin**, so place it in the air); `white` 1 for an egret |
| `owl` | a tawny owl, 0.38 m | `gait` `"perch"` (feet at the origin: stand it on a branch or post), `"fly"` (as the heron); `look` -1 to 1 turns the head a quarter turn either way; `phase` |
| `walker` | a person on foot, about 1.7 m, dressed for the weather: a long coat or a cloak, sea boots, and by seed a pack, a staff, a scarf, a beard. No features on the face. 450-870 triangles at detail 0, 1,500-3,000 at 1 (from the middle distance back), 12,000-22,000 at 2 (over about 150 px tall: folds, cuffs, fingers) | `gait` `"stand"`, `"walk"` (one stride of 1 m to a `phase` of 0-1), `"sit"` (`seat` metres high, 0.45). `arms` `"down"`, `"mend"` (both hands up in front, working), `"haul"` (hand over hand on a rope, leaning back), `"carry"` (a basket; `load` 0 for empty hands); these go with any `gait`, and `phase` moves the hands. `grips(seed, params)` in `people.ts` gives where the two hands close, for the rope or the net. `head` `"hood"`, `"hat"`, `"cap"`, `"bare"`. `coat` `"red"`, `"blue"`, `"yellow"`, `"green"` or `"#rrggbb"`. `cloak`, `pack`, `staff`, `lantern`, `scarf`, `beard`, `apron` 1 or 0 (the lantern's flame is a second mesh of kind `emissive`). `look` `"up"`, `"down"` or -1 to 1; `height` in metres |
| `townhouse` | a hill city's town house, to stand wall to wall. The origin is the middle of the front wall's foot, the house goes back to x = -`deep`, and its foot goes 2.5 m down for a steep street. Nothing of the walls passes `wide`; over the street reach the awning (1.35 m), a balcony (0.85), the eaves (0.4) and door steps (to 0.7). The seed picks the gable, loggia, balcony, hoist, vine, painted band, shutters, and what a shop sells. Backs and sides are plainer than the front. 13,000-36,000 triangles at detail 2, 3,000-9,000 at 1 | `wide` 4-7 (exact), `deep` (6), `floors` 1-5, `gable` `"front"` or `"side"`, `shop` 1, `jut` 1, `wall` `"#rrggbb"`: by seed if left out, but for `deep`; `lit` 0-1 |
| `lamp` | a lantern on an iron bracket, out along +x from a wall at x = 0. The origin is where the bracket meets the wall; it hangs to 0.75 m below or stands above by seed | `lit` 1 or 0 |
| `pots` | clay pots with lemon trees, lavender, herbs, aloes, trailing geraniums | `n` 1-7 |
| `stall` | a market stall: trestles under striped canvas, along z, facing +x. The seed picks the trade: fruit, spice, bread, pottery, flowers | `long` (3) |
| `fountain` | a wall fountain: its back at x = 0, out to about 1.1 m. One spout, or two when wider than 1.95 m. The water is kind `"water"` | `wide` 1.5-2.2 |
| `handcart` | two wheels, slatted sides, its shafts toward +x, level on its props or tipped onto them | `load` `"sacks"`, `"barrels"`, `"crates"`, `"hay"`, `"none"` |
| `house` | a house, 6-9 m to the ridge, its door facing +x: separate stones, boards, tiles and rafters. 9,000-52,000 triangles at detail 2, 3,000-13,000 at 1 | `shape` `"cottage"` (long, low, stone, often a lean-to), `"netloft"` (tall gable to the front, tarred boards, a hoist, an outside stair), `"stilt"` (boards, on posts, with a deck; `stilts` their height, 1.7), `"inn"` (two storeys and a cross wing, timber and plaster over stone); by seed if not given. `roof` `"tile"`, `"slate"`, `"shingle"`, `"thatch"`. `lit` 0-1, the share of windows with a light (a mesh of kind `emissive`) |
| `boat` | planked boats, bow to +x, keel on y = 0. Afloat, lower `y` by the draught | `kind` `"skiff"` (4 m, draught 0.2; `turned` 1 lays it keel up), `"lugger"` (9 m, two masts, draught 0.6; `sail` `"set"` or `"stowed"`), `"punt"` (6 m, draught 0.15) |
| `jetty` | runs out along +x **from** its origin, which is at the foot of the posts | `long` 9, `wide` 1.9, `high` 2.2 (the deck above the foot) |
| `netrack`, `washing` | nets on crossed poles; clothes on a line; both along x. Nets and cloth are `foliage` with wind weights | `long` 5 and 5.5 |
| `crates`, `barrel`, `creels` | the clutter of a quay | `n` how many: 1-6, 1-4, 1-6 |

`TREES` in `index.ts` lists the living trees. Saplings are trees at `age` under 0.1.

Detail 2 is for the trees within about 40 m of the camera (up to 40,000 triangles for an old fir; a
bough there has side shoots and twigs, so it reads as needles). Detail 1 reads as a bough's outline
from about 40 m out; nearer, its sheets look like big leaves. Detail 0 is for where a tree is under
a few hundred pixels tall. A model takes 1 to 45 ms to make.

## Tools

No browser and no GPU: these run in Node in seconds.

- `npx tsx tools/strata-lab/concept/models/studio/check.ts` (add names to check only those) checks every model at every detail,
  over ages and seeds: bad numbers, bad indices, a foot off the origin, foliage under the ground,
  a stem that moves at the ground, a model over its triangle budget. Run it after any change.
- `npx tsx tools/strata-lab/concept/models/studio/preview.ts OUT.png --view=row|grove|hill ...` is
  a small software renderer: models on rolling ground under one sun, with cast shadows and haze.
  It is a check, not the look: the rig makes the real pictures. `row` shows each model at several
  ages; `near` small things from standing height; `gait` an animal's poses or a stride as a film strip; `sky` things that float; `grove` a mixed stand from its edge at eye height; `hill` several hundred far trees;
  `--wind=1` leans everything in a gust.

## No faces

The owner, 21 Dec: "I don't like the excessively cutesy vibe. We probably don't need eyes, mouth, etc
on faces." So no eyes and no mouths, on people or animals; a walker's face is a plain shape in the
shade of a hood or a brim. Animals keep close to their natural proportions and are told apart by
outline and markings. What the owner judges by is detail and light: at detail 1 and 2 `coatOf`
(`creature.ts`) lays a coat of fur or feathers over the body, close to the skin in tone (light tips
read as speckle). A four-legged animal is about 18,000 triangles at detail 2, 2,300 at 1.

## Village

`build.ts` is the kit: `beam`, `pole`, `wall` (stone, boards, or plaster and timber, with openings cut
into it), `slope` (a roof laid tile by tile). Everything is a separate piece, so low sun finds its edges.
Chimney smoke is not a model: `flues(seed, params)` from `house.ts` gives the tops of a house's chimneys
in the house's own frame, for whatever draws the smoke. Water hides nothing inside a hull: a boat's
floor sits above its waterline, but a flat sheet of water passes through the hull below it.

## Rules (from the sprites)

- A model is looked at in a frame (ground, sun, shadow, neighbours) from its first hour, never
  alone on a card.
- No light in the colours.
- Variety comes from `seed`, `age` and `crowd`, and from the rig's turn and lean. No two trees in
  a frame should be the same model with the same seed.
- The look is the owner's call.

Hair that is seen from a step away (a throat, a beard, a fringe): `k.lock(…, soft(colour, skin, out), …)`, rooted a little inside the skin, or `throat(k, neck rings, …)` for the underside of a neck. A plain `lock` rooted on the skin reads as a thorn from 3 m.

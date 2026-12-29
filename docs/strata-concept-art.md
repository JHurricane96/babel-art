# Strata: concept art plan

_2026-12-21: approved by the owner; the sprite artist's review folded in. Linked from the
[roadmap](strata-roadmap.md)._

## Why

The owner is not satisfied with the art. What works: the Vista views, especially with verticality
and several biomes and landforms in one view. What does not: everything drawn on top of them. The
sprites looked good alone but read as a platformer's; they are flat, the same everywhere, and a
flat forest has nothing going on. Before more engine work, find out what Strata should look like:
compelling stills and short videos, free of the simulator's limits, in several styles, and choose.
Engine work on Vista pauses until then; the live page stays as it is.

## Rules for the concept work

- **The land is real.** Each scene starts from a place in a generated world (heights, rivers,
  biomes from the Atlas), so the vistas are ones the simulator can make. Everything on it is
  placed by hand for the shot.
- **One-offs are fine.** A model made for one shot, a creature that appears once, light set by
  hand. It has to look compelling, not to scale yet.
- **Something is going on in every scene:** life, people, weather, an event.
- **Depth and verticality:** near, middle and far; things that frame the view.
- **Variety inside a biome:** species, ages and sizes, dead wood, undergrowth, clearings, light
  through gaps, ground that rises and falls. In 3D, variety by turn, scale, lean and age is nearly
  free: use it; no even scatter, no one drawing per kind.
- **Light comes from the scene,** one sun and the sky, cast shadows and haze, not painted into
  each model.
- **Everything is judged in a frame,** from the first day, never alone on a card (that is how the
  sprites passed alone and failed in the world).
- **Legible life:** size, contrast, room, motion, attention ([legibility](strata-legibility.md)).
- **Seen as it will be:** every still also composed on the wall's four screens.
- **What the owner has asked for all along** (art/STYLE.md): detail that means something, no
  blobs, no hard jumps in light, not washed out, nothing floating or leading nowhere. References
  are for the idea; nothing is copied.

## Day 1: a grey box

The valley at evening, in one style, rough: the land, the sun and haze set, simple stand-ins for
the trees, village and herd. Shown to the owner before anything is made five times over.

## Phase 1: style sampler (about a week)

Two frames per style. **The valley at evening** is the best case: height, several biomes, low
light. **A flat forest of one kind of tree, at midday, at the party's height,** is the worst case,
and **it is the frame that decides.** The owner: the worst views are flat forests where it is the
same tree copied over and nothing else is visible but flat land. So: a real flat stretch of a
single-species wood from the world, made compelling with only what such a place really has: one
species at every age and size, dead standing and fallen trees, gaps where light comes down,
undergrowth and saplings, small rises and hollows in the ground, mist, one animal. A style that
only works on the valley would hit the same wall in phase 2.

| | Style | Like | How it is made |
| --- | --- | --- | --- |
| A | Simple 3D with designed light, with surface detail (colour ramps, a little texture, small props), not bare facets | Blue Prince, Firewatch's colour | the shared 3D scene |
| B | Pixelated 3D | A Short Hike | A at low resolution with a fixed palette |
| E | Line and flat colour | Sable, Moebius | A with edge lines and banded colour |
| D | Painterly | Ghibli backgrounds | A with a painterly treatment: brushed shading, soft edges, aerial haze (not flat layers, which is what Vista does now) |
| C | Voxel | MagicaVoxel scenes | its own models, written by the same recipes as a grid (voxelising A's meshes would give the look without the charm; if shown, it says so) |
| F | Control: today's approved sprites | Vista as it is | the sprites in the same 3D scene, lit by it: one sun, cast shadows, haze, varied scale and lean |

A, B, D and E are one scene and one set of models with switches, so mixes come free (B's pixels
with E's lines, say). F tells us whether the fault is the drawings or the staging (no shared light,
no shadows, even scatter, the same few trees repeated); likely both, but it is cheap to know.

For each style, both stills and their wall composites; for the two strongest, a 10 s camera move.
The owner picks one or two, or a mix.

## Phase 2: the concept set (two to three weeks)

About fourteen stills and four videos in the chosen style. **The first four span the range,** so
the owner can stop us early: the valley, the flat forest, one dry or coastal place, one wonder at
night. Then:

- **The dull places made good:** an open plain at noon; the forest edge from phase 1, finished.
- **Near the ground in open country:** grass, flowers, stones, a stream (the wall spends most of
  its time close to the ground).
- **Old-growth forest, inside:** light shafts, a layered canopy, a fallen giant, fungi, a fox.
- **Coast:** sea cliffs and stacks, a fishing harbour, whales offshore, seabirds.
- **Desert canyon and oasis:** banded rock walls, a caravan, an adobe town, a giant skeleton
  eroding out of a cliff.
- **Steppe migration:** a great herd, predators at a kill (the catch), dust, a far volcano.
- **Tundra and ice:** a glacier's tongue, an invented woolly herd, the aurora at night.
- **Jungle:** waterfalls and mist, an overgrown temple, birds, a river boat.
- **A city on a hill:** walls, terraces, roads, mines in the hills, farms; one culture's look.
- **Ruins:** a lost city in the woods, a broken aqueduct.
- **Wonders:** skystone islands with waterfalls falling off them; a valley of living crystal; the
  Deep, a vast sinkhole lit at dusk.
- **One place at two times or seasons,** to show the colour script.
- **A scale ladder in one frame:** a person, an animal, a tree, a building.
- **Night and weather:** a village under stars; a storm over the plains; snow in a conifer wood.

The party appears in every scene, for scale and as the thread.

Videos, 10 to 30 s each: a glide over the valley; a walk through the forest at the party's height;
the migration with a chase; dusk into night over a town.

## Phase 3: from concept to simulator (two to three days)

What the chosen look asks of Vista: the renderer (sprites, meshes, voxels, post-processing), how
assets are made, what runs at 60 fps on the mini PC (Radeon 780M), and a new roadmap.

## Who does what

- **The lead:** the concept rig. Terrain from the Atlas as meshes; a scene file (terrain,
  instances, camera, sun) the rig reads and the artist writes to; the renderer and its switches
  (light, pixelation, lines, painterly treatment, palettes); voxel rendering; video; the review page.
- **The sprite artist:** the models, as recipes that emit meshes, not sculpted by hand: trees from
  the bough painter's skeletons (trunk curves and boughs already placed in 3D), rocks from the
  lithology rules, animals, people, buildings, wonders; palettes and colour scripts per biome and
  time of day. They catch defects and narrow choices.
- **The owner:** the look. Sees rough work early (day 1), picks styles after phase 1, judges the
  set. Not the artist's call: across eleven rounds the artist's judgement and the blind scores
  both drifted from the owner's.
- **Blind reviewers:** "what is this, and what is wrong", and which of two frames they prefer; not
  scores, which stopped telling versions apart.

**Carried over from the sprites:** the species' habits and silhouettes the owner approved (the
oak's short stout trunk and big crown, the column trees, the palms and baobab), leaf colours by
kind, rock colours by lithology. **Not carried over:** judging alone on cards, light painted into
assets, even scatter, fixing after each review in a loop.

## Tools

- **three.js** in the harness's Chromium for the style tests: the styles are mostly shaders, and
  its speed here is known.
- **glTF** as the one model format, so the same models can go to **Blender** (pip offers it as
  `bpy`; not yet tried here) for Cycles finals if wanted.
- **ffmpeg** (installed) for video.

## Where it is rendered

This container has 4 CPU cores and no GPU. Stills are fine here (a WebGL frame in software takes
seconds); videos are slow (a 20 s clip at 30 fps is 600 frames: one to several hours). Options:

| Option | What | Cost | Needs |
| --- | --- | --- | --- |
| This container | CPU only: stills, short clips | free | nothing |
| A cloud GPU, on demand | e.g. Google Cloud with an NVIDIA L4 (`gcloud` is installed here and Google's APIs are reachable), or AWS g5/g6: Chromium with real WebGL, Blender on the GPU | about $1 an hour; a few tens of dollars for the whole thing | a project or account and a key from the owner (through the environment's credentials form, never in chat) |
| GPU marketplaces | RunPod, Lambda, Vast.ai | cheaper per hour | their hosts allowed in this environment, and an account |
| The owner's PC | through Remote Control | free | the PC on and connected |
| Render farms | Blender farms for final frames | per frame | only if finals get heavy; unlikely |

Proposed: day 1 and the style tests here; a cloud GPU (or the owner's PC) once videos and fast
iteration start.

**Generated images** (image models on a cloud GPU) could make quick mood paintings, but what they
show is hard to rebuild in a simulator and tends to the generic. Proposed, and the artist agrees:
not for the concept set; at most for mood, if the owner wants.

## Honest timing

Neither session has built a 3D scene in this project. Day 1 is a day; the sampler about a week, not
two or three days; the set two to three weeks; the owner's reviews in between.

## Meanwhile

The artist has four sprite cards open with the owner (poplar, cypress, bramble, mountain pine) and
will not start new sprite work or change role until the owner says so directly.

## Decided (2026-12-21)

- **The plan:** approved.
- **Rendering:** Google Cloud for videos and fast iteration: one machine with a graphics card, which the
  owner makes in a project of its own. Claude gets a key that can only turn it on and off and read its results,
  and the machine limits its own hours ([how](../tools/render-machine/README.md)). The owner was
  worried by a wider key (2026-12-22). Everything else runs in the container.
- **The owner wants to see:** a fishing village; a city; floating rocks; very dynamic wildlife;
  vegetation blowing in the wind; a thunderstorm. Wind and the storm are for video; the wildlife
  moves in every video.
- **Sprite work:** parked, the four open cards with it.

**No faces, nothing cutesy (2026-12-21).** The owner chose picture A (`stage/entries/a`) over B for its
detail and light, and not for its charm: "I don't like the excessively cutesy vibe. We probably don't
need eyes, mouth, etc on faces." So people and creatures have no eyes, mouths or smiles, and there are
no toy-like characters. Character comes from outline, pose, markings, light and fine detail.

## The flat forest (2026-12-21)

The owner on the lit spruce wood: still crowded; a flat forest needs far more kinds of tree and far
more activity, nothing copied; if concept art can't captivate, nothing will. Their options, and one
of ours, each drawn as a scene in `tools/strata-lab/concept/stage/scenes/`:

| scene | the idea | what it would ask of the simulator |
| --- | --- | --- |
| `forest-sparse` | over ten times fewer trees, small, each its own shape and colour | cheapest: fewer things drawn; needs many kinds of tree and a raised camera |
| `forest-hollow` | a crafted place with one subject and everyone on their way to it | places designed by rule, not scattered: one landmark per stretch of wood |
| `forest-gorge` | no flat forest: the land steps down, so trees have air behind them | a limit in the land generator, plus cliffs, falls and ledges |
| `forest-strider` | an open wood where something happens: some of the trunks are legs | events as well as scenery; big creatures |

**Decided (2026-12-21): a combination.** Sparse, varied woodland is the ordinary forest; the land
generator keeps flat stretches short; landmarks and living things are what you come across. Drawn as
one land along one day's walk, `scenes/one-wood.ts`: daybreak over the gorge (`mist`), an ordinary
stretch on foot (`meadow`), all of it from the bluff (`over`), and sundown at the oak (`home`).
How often a landmark or an event should come is still open.
Learned while redrawing them: ground cover in drifts (close turf, tall straw, rusty sedge, dark hollows)
does as much for an ordinary stretch as more trees; people and small animals only read at picture size
when drawn larger than life (a cloak in one strong colour, big heads and ears, bold markings, about twice
their natural size for hares and foxes).

**Would it run live?** Yes, painted too, since 2026-12-22. Measured on an NVIDIA L4 (`stage/live.mjs`), every frame
drawn anew with its shadows. Frames a second:

| painted | one screen, 1920x1080 | 2560x1440 | four screens, 3840x2160 |
| --- | --- | --- | --- |
| the city street, as first made | 88 | 37 | 9 |
| the city street now | 187 | 128 | 67 |
| a whole land (`one-wood`, 1.8M triangles) | 125 | 87 | 48 |
| the storm, all of it moving (2.3M triangles) | 115 | 90 | 54 |
| the storm drawn at 0.7 of the size | 148 | 132 | 88 |

The brushwork itself went from 96 ms a frame on four screens to 3, with no difference that shows side by side: each brush looks at points
fixed beforehand, the ways the forms run and the bristles are worked out at the size they need, and noise is looked up.
Ink costs about the same (45 to 57 on four screens). A Radeon 780M, the usual mini PC graphics, is perhaps 2 to 3.5 times slower than the
L4 (from game benchmarks, not measured): the storm at about 15 to 27 a second on four screens, or 25 to 44 drawn at 0.7. A mini
PC with a Radeon 8060S should be at least as fast as the L4. What is left to do, biggest first:

1. **Draw below the screens' size and scale up**, as games do (0.7 above; the enlarging itself is still to be written).
2. **Fewer triangles far off**, shadows of still things kept from frame to frame, and the storm's cloud drawn anew only
   every few frames.
3. **People and birds on the graphics card.** Horses, grass, cloaks, dust and lightning already are (`stage/flow.ts`), and cost the
   processor next to nothing; walkers and birds are still made anew for every frame of a film (50 to 100 ms), and stand still in these timings.

Time every new scene with `live.mjs`. On a real mini PC the way to know is still the speed test (`concept/live`,
https://claude.ai/artifact/6KdfdHaJo5QFjbMsJY6TRa); no run yet. The harder problem is making land this well
composed without a hand placing it.

The stage replaced the rig for one-off pictures (the rig still shows real land).

## The fishing village (2026-12-22)

`scenes/fishing-village.ts`: a cove where the ribs of a huge, long-dead sea creature stand in two rows
out of the water. The houses are lashed to the bones and joined by rope bridges, the boats come home up
the middle, and one of the living giants leaps out at sea, framed by the bones. It has its own light (a
clear, windy morning): the owner likes the foggy strider's mood but does not want it used everywhere.
The owner's word: not too bad, maybe a bit too much going on, fine for now. The artist's models are the near house, the stone houses on the cliff, the
moored boats and the far sails; the cabins on the bones and the two near sails are built in `harbour.ts`. What it would ask of the simulator: a wonder placed first and a settlement grown on it by rule
(decks at the bones, bridges between decks, houses on ledges), and boats and birds that keep a day.

## The city (2026-12-22)

`scenes/city.ts`: a city wound up a hill in one street, after a storm. The hill's summit has come loose and
floats over it on chains with the old palace still on top; two smaller pieces drift off. Water steps down
from turn to turn and out to the river. After the village's "too much going on" it has one subject, few
colours, and open field and sky round it; the plain before it lies in cloud shadow so that the city stands
out. The owner: "an interesting idea but I meant something where we can actually walk inside" (next
section). What it would ask of the simulator: a town grown by rule along one
street on a hill (walls below, houses against the wall above, a few great buildings given room first).

## Inside the city, and the style test (2026-12-22)

`scenes/city-street.ts`: the same city from its own street. Broad steps climb between the artist's town
houses, water runs beside them, a house bridges the street, the loose summit hangs over the end, and the
right side opens on the next turn's roofs, an aqueduct and the mountains. In the simulator the walk would go
through the gate and up this street, round the hill, so inside and vista come together.

**Styles.** `--look=ink|paint|pixel` draws any stage scene in another style from the same models and light
(`stage/looks.ts`): A, E, D and B of the sampler above. Voxels (C) are left out: they need models of their
own. The owner compares the street, the woodland and the city from outside, four ways each, on
[one page](https://claude.ai/artifact/Q9f7qe5XqKEQbzzURxt567). No word yet. What stills cannot show: whether ink's lines
flicker, the brushwork crawls or the pixels shimmer when the camera moves. That is the next test, for the
styles the owner likes. The style has to help small animals read ([legibility](strata-legibility.md)); drawn
outlines may, and that too needs its own picture.

## Questions put to the owner (answered above)

1. The styles for the sampler (A to F): drop or add any?
2. A cloud GPU: yes, and whose account (Google Cloud, AWS, other)? Or your PC?
3. Generated mood images: yes or no?
4. Anything you want to see in particular: a creature, a culture, a wonder?
5. The four open sprite cards: settle them, or park them with the sprites?

## Ink and painted, moving (2026-12-22)

The owner wants to try both. `scenes/city-street.ts` is filmed in each: 8 s, walking up behind the party
(`stage/film.mjs`). Two things keep the styles still while the camera moves: their grain hangs in the
world instead of on the glass, and each frame is blended with the last one moved to where the camera now is.

| 8 frames at 800x450 | flicker as drawn | after steadying |
| --- | --- | --- |
| plain | 2.97 | 1.36 |
| ink | 3.38 | 1.43 |
| painted | 2.32 | 1.05 |

(Mean change per pixel, of 255, once the camera's own movement is taken out; things that really move are in it.)
So neither style flickers much more than the plain picture. Weak points: in ink, small leaves are speckled; in
painted, the gulls are brushed away, so small far things need to be bigger or put on after the painting.
In software a 1280x720 frame took 11 s in ink and 24 s painted. On the owner's Google machine all 8 s at 1920x1080
take about 40 s in either style.

## The storm, and the painted style in motion (2026-12-22)

The owner, on the two street films: "The painted style is interesting, I think we can get something compelling if we have nice,
flowing animations to complement the art style. Might be worth trying to optimize without losing fidelity." Both done.

`scenes/storm.ts`, 10 s: late sun on a ridge of long grass, a thunderstorm over a valley of red tablelands, a herd of wild horses
coming up out of it and by, the four on a knoll under a wind-bent pine with their cloaks out on the wind, lightning. What makes it flow:

- **Wind in fronts:** gusts roll over the land, and the grass, the cloaks, the dust and the sheen on far grass all take the same ones.
- **The paint moves with things.** Everything that flows says where it was a moment ago; strokes turn along the motion and lengthen
  with its speed, and the bristles' grain stays on the horse instead of the horse sliding through it.
- **A horse at the gallop** (`horse.ts`) from its bones' angles through the stride, manes and tails in separate locks with waves sent down them.
- **The storm is a body of cloud** (`storm.ts`) that shades itself, rains, and is lit from inside by lightning.

Flicker 1.60 as drawn, 0.94 steadied, below the street's. The film's only sudden changes are the lightning. The owner:
"I think we should go with painted, the film looks great." What it would ask of the simulator: weather that comes and goes over a day, herds that move
as one along the land's own ways, and patches of sun for the light.

## Wet paint (2026-12-22)

The owner: "it would be interesting to have some sort of smear effect on cloaks, running horses, etc. to be a bit more like a
watercolor painting, and a bit more surreal." `--smear=1` or `2` (`stage/looks.ts`, `Wet`): what runs or streams leaves its colour on the
paper. The wash stays where it was put, drifts on the wind, breaks into the streaks of the bristles, each a line along the
way the thing went, and dries: it darkens where a streak ends, and its pigments part into indigo, rose and ochre. Manes, tails
and hems run out in strands. It lies behind the thing itself, so a horse stays readable, and only things that ask for it leave
it (`smear` in `flow.ts`), not the grass. Both strengths of the storm film are with the owner. It costs next to nothing live
(56 frames a second on four screens with it, 54 without).

## Pulled out of shape (2026-12-22)

The owner, on the two smears: "they're interesting. I'm more interested in smears that actually look like deforming rather than
just trails." So a third kind, `--deform=1` or `2` (`stage/flow.ts`, `PULLED`): nothing is left behind; the animal itself is drawn out. Every point
of it stands where it was a moment ago, the longer ago the more it lies on the trailing side: flanks draw out in streaks, legs lag
into the arc they swing through, the whole is longer and leaner, most at full stretch and least as it gathers. Heads keep their
shape, and thin hard things (horns) whip back as one: pulled like the rest they turned into sails. Cloaks reach along the wind. It eases in
slow motion. The storm film with it at 1.5: "Deformation is a little strong. Maybe a variant with it toned down a bit, and one with deform + smear and the trailing
part of the deformation gets smeared." Both made (2026-12-22):

- `--deform=0.85`: the same, a bit over half as far.
- `--deform=0.85 --smear=1`: with the two together the body leaves no trail; only what is pulled is wet (`wetK`). The pulled ends break up into
  bristle marks with the land showing between them (`BROKEN`) and run on into the wash. Tails keep most of themselves and wings all, or they are
  torn to scraps; slow motion calms it. Weak: a brown wash over golden grass hardly shows; against the blue gorge it does.

Live, the storm with both draws at 52 frames a second on four screens (56 with the old trails), and the old trails are unchanged.

**Decided (2026-12-22), the second of the two:** "The 'wet' variants (I assume these are deform + smear) are what I had in mind. I'd like to use these
for all animations where applicable going forward." So it is on by default for painted films, and it is the look of all that moves.

## Night by the lake, twice (2026-12-22)

`scenes/night-lake.ts`. Offered a herd of northern light or fireflies, the owner: "Let's do both. They're the same setting, and it'll help to have both." One camp on
a point of land in a mountain lake, 18 s each, both with the owner, no word yet:

- **`--view=herd`:** something falls out of the northern lights, lands on the lake, and is a herd of stags made of light. They gallop past behind the camp and climb
  back into the sky. The chosen smear suits them: they are drawn out into the light they are made of.
- **`--view=fireflies`:** the Milky Way, fireflies that wake a few at a time, and a slow wave of light that runs through all of them.

New for them: `night.ts` (fire, fireflies, a veil of light along a way, rings of light), `sky.aurora` and `sky.galaxy`, lamps that move and flicker (`lamps.by`), beasts made of light and
beasts that fade (`beasts`, `glow` and `Now.fade`), and a stag. Weak: the herd is small for its first five seconds and bunches as it climbs; little happens among the
fireflies but the wave; the mountains look like folded cloth. Learned: big soft lights crowd a picture at once, small ones do not; and film on the card before showing,
since a sum that goes wrong only there (a power of a number just under 0) burnt a white bar into the water that no still from here showed.
**The embers** (the owner, 2026-12-22): "the embers from the fire flicker oddly". Made anew on 2026-12-23 in `night.ts`: each spark is now a small streak that keeps its size, drifts and cools; before, its size
and place jumped with noise. Sent again, not yet judged.
[The recipe](../tools/strata-lab/concept/stage/recipes/night-lake.md).

## Four new places (2026-12-23)

The owner, for the night: "make a bunch of films for concept art so I can review when I wake up ... these films need to be very high quality." Four, each with its own light, each with one great thing in it.

| film | what it shows | light | weak |
| --- | --- | --- | --- |
| `scenes/mist.ts`, 20 s, [recipe](../tools/strata-lab/concept/stage/recipes/walking-giant.md) | a flooded wood at daybreak; some of the trunks are a giant's legs, and it walks over the four on their islet | low sun in thick mist, three tones | plain toes; it is seen to be an animal early on |
| `scenes/coast.ts`, 18 s, [recipe](../tools/strata-lab/concept/stage/recipes/sea-cliffs.md) | cliffs, a swell that breaks on rock, white birds that dive, and the whale that drove the fish up | sun through the tops of the waves | small bursts on the far cliffs |
| `scenes/aloft.ts`, 20 s, [recipe](../tools/strata-lab/concept/stage/recipes/loose-hills.md) | loose hills over a sea of cloud: a village, mills, a spring, a way to walk from one to the next, a stream one can follow; great rays come up through the cloud | sunrise, rose over blue shadow | plain undersides; the cloud is one surface |
| `scenes/pass.ts`, 20 s, [recipe](../tools/strata-lab/concept/stage/recipes/white-wall.md) | a file of shaggy beasts on a crest; an avalanche opposite, which at the end stands up behind them | hard cold sun from behind | at the end single heaps can be told apart |

**What they would need of the land** (`recipes/four-places.ts` counts, over 40 km of walk on three days): the cloud sea and the white wall can be had on most days; the giant and the coast never, as the day's
walk keeps away from lakes and the sea. The night lake's count was wrong until now: it had taken rivers for lakes.

**The owner** (2026-12-23): "walker looks fine"; "loose hills is a great setting. The clouds seem to discontinuosly pop though"; "in the sea one there's probably too many birds. When birds dive it looks like they're dying. The
whale seems a bit flat, I think making it more 'painting'like would help"; "white wall is a bit plain. Suggest ways to make it more interesting, though I'm also fine as it is." The two night films "look good now, embers are much better".
Mended the same day: the clouds, the birds (240 down to 49, and those that dive come up again and fly off), the whale. All seven drawn again (2026-12-24, on [GitHub's machines](../tools/strata-lab/concept/films/README.md), about 50 minutes for all) without the pale line in the sky along edges (`looks.ts`, `clear`).

**Learned:** `jumps.py` looks at the whole picture and passed a film whose clouds jumped every 2.5 s; `pops.py` looks at every corner by itself. An animal that only falls looks dead: what makes it alive is what it does before and after. It also found what nobody had seen, a pale flash in the night lake
for one frame at a time: a thin sheet seen edge on, whose shader left its range (`night.ts`, `veil`).

**Countries that lack something** (2026-12-23). The owner, through the lead: "Might also be worth it to generate concept art for biomes with issues." Eleven painted stills, each with a light of its own, numbered as the owner got them; what each needs is in its recipe.

| | country | the ideas | recipe |
| --- | --- | --- | --- |
| 1-3 | sand dunes, "too plain" | rings of stone along a crest at evening; a caravan with lamps coming down a great dune at night; a green lake and a town of mud in the hollow, morning | [dunes](../tools/strata-lab/concept/stage/recipes/dunes.md) |
| 4-6 | blue ice, the same | a whale under clear ice; a storm that froze as it broke; a ship held fast under northern lights | [ice](../tools/strata-lab/concept/stage/recipes/ice.md) |
| 7-8 | golden plains, bushes "like tiny trees" and "copy pasted" | heaps of granite like islands, a herd in lit dust; a line of fire at dusk. **Nothing is sprinkled:** what grows stands together where there is a reason | [plains](../tools/strata-lab/concept/stage/recipes/plains.md) |
| 9-11 | borders, "a bit more polish" | flower hills to plain at a stream; plain to red desert at a broken edge; giant forest to snow by height. **A border is a place of its own,** its grounds meet in crisp tongues | [borders](../tools/strata-lab/concept/stage/recipes/borders.md) |

The owner has not chosen yet.
Thrown snow and white water want to be made of hundreds of round heaps, small near us; one displaced surface turns to ice, spikes to a dandelion.

## Everyday wildlife: a dry canyon and a brook (2026-12-22)

The owner agreed to a desert "built around everyday wildlife instead of one great event", and asked for "a similar forest scene, with rabbits, squirrels,
etc. A bunch of wildlife basically. Can also add fish". Both are made of small things that each stand alone, so the live page can take them one by one.

- **`scenes/canyon.ts`**, 18 s: wild goats, males, females and a kid, file along a ledge and leap over two pillars; the kid leans out twice before it dares; stones fall from their feet; an old one on
  the skyline; vultures; two lizards that dash off a hot rock, and one that comes back; the four walking below. Weak: the walls and the arch too smooth, the kid small.
- **`scenes/brook.ts`**, 20 s: rabbits, a hind and fawn, a squirrel over a fallen tree, fish at a small fall; then a fox, and all that can run runs. Weak: the deer
  half behind a tree, hard dark patches on the rabbits, some near leaves too large, the second half quieter than the first.

**The owner on the canyon** (2026-12-22): "the goats snap to each new animation (entering jump, exit jump and flip direction). The animations must flow perfectly, especially with this painting
art style"; the trails "a bit excessive", and to be "somewhat proportional to animal speed"; the lizards "don't read as lizards. They look like they're doing pushups"; and "it pays to pay attention
to details, the concept art needs to be very good". What was wrong: clips put end to end (a goat's whole body jumped a metre in one frame, from 1.8 to 7 m/s), trails that took no notice of speed, and
lizards seen edge-on. Made anew: one unbroken movement worked out from where the feet are (`steps.ts`), trails by speed, a new lizard on a rock that leans towards us (`lizard.ts`), and a check that
finds snaps (`smooth.ts`). **The brook** was made again the same way (2026-12-23): rabbits, squirrel, deer and fox each planned from their feet and their weight (`hops.ts`), and a story for its second half, a fox that stalks a fish and misses.

**Then:** "Looks better. The goats jumping look a bit weightless though, maybe your animation is only kinematic without properly considering forces?" It was. Two reasons, both measurable: they fell at a
little over half the speed a goat falls (drawn a third too large, filmed at 0.85), and they went over each pillar at 3.7 to 4.4 m/s without braking, with a landing that came from nothing in one frame.
Now each landing and each push is planned as a force (`steps.ts`, `bear`), and how deep they sink and how long they take is what comes of it.

**The owner on the brook** (2026-12-23): "I was expecting fish swimming in the river. The jumping animation looks a bit strange, and the frequency of jumps is also a bit weird. Fish also seems a bit too
big. Fox jumping needs to be more fluid and graceful." Made anew: a shoal that swims (`trout.ts`) in water one sees into, two leaps in place of eleven, smaller fish, and a fox whose leap is one line from the
gather to the landing (`steps.ts`: `gather`, `alight`, the shape of its body in the air). The owner: "much better, though I think the fox fluiditity can be improved, and the pounce seems a bit forced: it seems like a big action to cover a small distance." It was: 1.3 m up to go 2 m on, and
stopped dead. Now a dart of 0.42 s, 1.8 m on and no higher than it must; its hind feet swing in past the fore feet and what speed is left goes into a second jab (`steps.ts`: `deep`, `past`).

New for them: `wild.ts`, eight animals. Learned: a dark animal against light leaves reads, one lit like the leaves does not; and one alarm that all of them answer,
each a little later than the last, makes a picture out of many small things. [The canyon's recipe](../tools/strata-lab/concept/stage/recipes/dry-canyon.md) and
[the brook's](../tools/strata-lab/concept/stage/recipes/brook.md).

## The flat forest, painted: a river of birds (2026-12-22)

`scenes/bird-river.ts`, 17 s. The place that failed, in the style that was chosen: a level autumn wood of few, different trees, a still pool, sun
only under the gaps. Hundreds of small blue birds pour between the trunks, over the water, round the four and up through the crowns; the leaves go
with them and come down. The height a flat wood lacks comes from the trees, the birds' climb and the mirror.
New for it: `flock.ts` (a flock along a way, leaves it lifts), wind that changes during a film, sun on the crowns but not the floor, and the artist's
painted trees, dyed for autumn. Weak: near by, single birds blur into strokes and the picture is restless (flicker 1.84 steadied in all, 0.72 in
its first 5 s; it is the birds, the wood is steady). [Its recipe](../tools/strata-lab/concept/stage/recipes/bird-river.md): level woods are rare in the generated
worlds and none has still water near.

The owner: "The birds are great. Let's make a few refinements to the forest scene though, it will probably be useful for other scenes too: leaves floating
around trees and trees are a bit bare bones, water is too still seems unnatural, even a still lake probably has some ripples/movement, trees
swaying with wind would be nice." Done the same day, as tools for any scene, and with the owner:

- **Leaves** (`leaves.ts`): real leaf shapes; they let go of the crowns all the time, rock down on the wind, lie on the ground and drift on the water.
  Farther off they are drawn larger than they are, or the brushes paint them out.
- **Trees** (`trees.ts`): the artist's trees, which are light for the live page, dressed with sprays of leaves on every side of each mass, ivy, and bushes;
  bark with ridges, lichen and moss.
- **Sway** (`wind.ts`, `leaning`): the trunk leans with the gusts and swings back in its own time, limbs dip and rise, leaves shiver.
- **Water that is never still** (`water.breeze`, `water.rings`): wavelets that follow the gusts, and rings.

The four now look up after the birds. Live it draws at about the same speed: 40 frames a second on four screens (41 before; timed before the leaves
were made larger). Weak: bark detail is faint in the haze.

## A hunt at the river (2026-12-22)

`scenes/river-hunt.ts`, 12 s, the first piece of the concept art session: a deep gorge in blue morning shade, one blade of sun on the ford;
long-horned antelopes pour across, the last goes up in one great leap, a striped cat springs after it out of the shade and comes down
short; white birds go up; the four watch from a ledge. Time slows at the leap. No word from the owner yet. New for it:

- **Beasts from their bones** (`beasts.ts`): an antelope and a cat with a gallop, a leap or spring, and a walk, passing from one to the other; and a white bird.
- **Water that runs** (`water.river`), and what it does when it is struck (`river.ts`): spray, rings, mist, a fall.
- **Sun through gaps** in walls that need not be built (`sun.gates`), with its shafts, and **slow motion** (`film.clock`).

Flicker 1.30 as drawn, 0.73 steadied; nothing jumps. [Its recipe](../tools/strata-lab/concept/stage/recipes/river-hunt.md) says what it asks of
the simulator. It is slower live than the storm (35 frames a second on four screens, after its shafts of light were made cheaper; 22 before).

**On real land.** `scenes/real.ts` paints a day's generated land with the storm's elements placed by rule, and `views.ts` counts the places
a scene could be staged in: [Vista in paint](strata-painted-vista.md).

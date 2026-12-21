# Strata: concept art plan

_Draft, 2026-12-21, for the owner, with the sprite artist's review folded in. Linked from the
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
light. **A flat forest edge at midday, at the party's height,** with only what such a place really
has (species, ages, dead wood, undergrowth, a clearing, one animal) is the failure the owner named,
and **it is the frame that decides.** A style that only works on the valley would hit the same wall
in phase 2.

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

## Questions for the owner

1. The styles for the sampler (A to F): drop or add any?
2. A cloud GPU: yes, and whose account (Google Cloud, AWS, other)? Or your PC?
3. Generated mood images: yes or no?
4. Anything you want to see in particular: a creature, a culture, a wonder?
5. The four open sprite cards: settle them, or park them with the sprites?

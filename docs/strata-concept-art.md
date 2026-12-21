# Strata: concept art plan

_Draft, 2026-12-21, for the owner. Linked from the [roadmap](strata-roadmap.md)._

## Why

The owner is not satisfied with the art. What works: the Vista views, especially with verticality
and several biomes and landforms in one view. What does not: everything drawn on top of them. The
sprites looked good alone but read as a platformer's; they are flat, the same everywhere, and a
flat forest has nothing going on. Before more engine work, find out what Strata should look like:
compelling stills and short videos, free of the simulator's limits, in several styles, and choose.

## Rules for the concept work

- **The land is real.** Each scene starts from a place in a generated world (heights, rivers,
  biomes from the Atlas), so the vistas are ones the simulator can make. Everything on it is
  placed by hand for the shot.
- **One-offs are fine.** A model made for one shot, a creature that appears once, lighting set by
  hand. It has to look compelling, not to scale yet.
- **Something is going on in every scene:** life, people, weather, an event. Not terrain alone.
- **Depth and verticality:** foreground, middle and far layers; things that frame the view; peaks
  over valleys over rivers.
- **Variety inside a biome:** in a forest, species, ages and sizes, dead trees, undergrowth,
  clearings, light through gaps, ground that rises and falls.
- **Legible life:** the mockups' lessons (size, contrast, room, motion, attention) applied.
- **Seen as it will be:** every still also composed on the wall's four screens.
- **No copying.** Games are named for a style's ideas, not traced.

## Phase 1: style sampler (2 to 3 days)

One scene in every candidate style, so they are compared on the same thing: **the valley at
evening.** Snowy peaks; conifer slopes; birch and meadow below; a river with a timber village and
a bridge; smoke from chimneys; a herd of deer in the meadow; birds; a skystone floating far off.
For each style, one still and its wall composite; for the two strongest, a 10 s camera move.

| | Style | Like | What it brings |
| --- | --- | --- | --- |
| A | Simple 3D, flat-shaded, designed light | Blue Prince, Firewatch's colour | clean shapes, strong colour and light, scales well |
| B | Pixelated 3D | A Short Hike | the pixel look kept, with real depth and light |
| C | Voxel | MagicaVoxel scenes, Teardown | chunky charm, soft occlusion, everything made of one unit |
| D | Painterly layers | Alto's Odyssey, Ghibli backgrounds | atmosphere and depth, the most like a painting |
| E | Line and flat colour | Sable, Moebius | crisp outlines (legible life), graphic vistas |

The owner picks one or two, or a mix (for instance B's pixels with E's outlines).

## Phase 2: the concept set (1 to 2 weeks)

About twelve stills and four videos in the chosen style, each a place and a system:

1. **The valley**, finished: village life, the herd, the river, the peaks.
2. **Old-growth forest, inside:** light shafts, a layered canopy, a fallen giant, fungi, a fox.
3. **Mixed forest from above:** clearings, a lake, autumn patches, a hawk hunting.
4. **Coast:** sea cliffs and stacks, a fishing harbour, whales offshore, seabirds.
5. **Desert canyon and oasis:** banded rock walls, a caravan, an adobe town, a giant skeleton
   eroding out of a cliff.
6. **Steppe migration:** a great herd, predators at a kill (the catch), dust, a far volcano.
7. **Tundra and ice:** a glacier's tongue, an invented woolly herd, the aurora at night.
8. **Jungle:** waterfalls and mist, an overgrown temple, birds, a river boat.
9. **A city on a hill:** walls, terraces, roads, mines in the hills, farms; one culture's look.
10. **Ruins:** a lost city in the woods, a broken aqueduct.
11. **Wonders:** skystone islands with waterfalls falling off them; a valley of living crystal;
    the Deep, a vast sinkhole lit at dusk.
12. **Night and weather:** a village at night under stars; a storm rolling over the plains;
    snowfall in a conifer wood.

The party appears in every scene, for scale and as the thread.

Videos, 10 to 30 s each: a glide over the valley; a walk through the forest at the party's height;
the migration with a chase; dusk into night over a town.

## Phase 3: from concept to simulator (2 days)

What the chosen look asks of Vista: the renderer (sprites, meshes, voxels, post-processing), how
assets are made (by hand, by recipe, or both), what runs at 60 fps on the mini PC (Radeon 780M),
and a new roadmap. Engine work on Vista pauses until then; the live page stays as it is.

## Who does what

- **The lead:** the concept rig. Terrain from the Atlas as meshes; scene assembly and cameras;
  a renderer for each style (lighting, post-processing: pixelation, outlines, palettes); video;
  the review page.
- **The sprite artist:** art direction within the owner's choices: palettes and colour scripts
  per biome and time of day; the models for trees, animals, people, buildings and wonders in each
  style; the call on what looks right before the owner sees it.
- **Blind reviewers** (the sprite-reviewer agent): what they take each still for, as a check.
- **The owner:** picks the styles after phase 1; judges the set.

## Where it is rendered

This container has 4 CPU cores and no GPU. Stills are fine here (a WebGL frame takes about 4 s in
software; Blender's Cycles renders on the CPU in minutes at concept sizes); videos are slow (a
20 s clip at 30 fps is 600 frames: one to several hours). Options for speed:

| Option | What | Cost | Needs |
| --- | --- | --- | --- |
| This container | CPU only: stills, short clips | free | nothing |
| A cloud GPU, on demand | e.g. Google Cloud with an NVIDIA L4 (`gcloud` is installed here and Google's APIs are reachable), or AWS g5/g6; Blender with EEVEE or Cycles on the GPU, Chromium with real WebGL | about $1 an hour, a few tens of dollars for the whole phase | a project or account and a key from the owner (given through the environment's credentials form, never in chat) |
| GPU marketplaces | RunPod, Lambda, Vast.ai | cheaper per hour | their hosts allowed in this environment's network, and an account |
| The owner's PC | through Remote Control | free | the PC on and connected |
| Render farms | Blender farms for final frames | per frame | only if finals get heavy; unlikely |

Proposed: style tests here; a cloud GPU (or the owner's PC) once videos and iteration start.

**Generated images** (image models on a cloud GPU) could make quick mood paintings, but what they
show is hard to rebuild in a simulator and tends to the generic. Proposed: not for the concept set;
at most for mood, if the owner wants.

## Questions for the owner

1. The styles for the sampler: drop or add any of A to E?
2. A cloud GPU: yes, and whose account (Google Cloud, AWS, other)?
3. Generated mood images: yes or no?
4. Anything you want to see in particular: a creature, a culture, a wonder?

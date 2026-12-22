# Strata roadmap

Where Strata is going and where it stands. Keep it short and current: update it in the same change
as the work. Detail lives elsewhere: open defects in
[`BUGS.md`](../tools/strata-lab/vista/BUGS.md), the sprite artist's log in
[`art/STYLE.md`](../tools/strata-lab/vista/art/STYLE.md), proposals in their own docs (below).

_Updated 2026-12-22._

## The idea

A whole generated world on the four-screen wall, new every day. A small party walks a journey
through it, and a director films it like a nature documentary. Something changes at every scale,
from a flicker to an era, so the wall rewards a glance from across the room and an hour of
watching. Variety comes from processes (geology, climate, life, history), not palettes. Every
design must fit the mini PC (Radeon 780M) at 60 fps.

## Order

1. **The world** · done
2. **A living landscape** (Vista) · in progress: the land, sprites, camera
3. **Fauna** · in progress: [proposal](strata-fauna.md), agreed. F1, one herd (deer), is built, but
   in the world as watched the deer are almost never seen. Making life legible, down to rabbits,
   needs a rethink of scale, density and camera: [proposals](strata-legibility.md), waiting on the
   owner. Then the journey as a day (dawn to dusk), the cast by zone, predators and hunts, the
   party watching
4. **People and civilization**: cultures with their own styles, towns, roads and mines built and
   lost over centuries, ruins with names and reasons, expeditions with destinations
5. **A world that changes while you watch**: over days and weeks villages grow, forests burn and
   regrow, a mine runs dry; one idea is that each world ends at the sea and the crossing to the
   next is a voyage
6. **Wonders**: a few impossible things fed into the systems as if natural (floating skystone,
   giant skeletons exposed by erosion, living crystal, the Deep); no wizards

## Done

- **The world** (`engine/strata/world2d.ts`, the Atlas): about 100 km of land from plates, ranges,
  rifts, rivers, ice ages and salt basins; a game world's climate, so ice, forest, steppe, desert
  and jungle lie within a day's walk; 65 biomes; a new world each day, seeded by the date.
- **Vista**: that world at the wall's resolution on the GPU. A party of four walks a journey through
  its places (about 40 km, eight hours at 1x; speeds to 250x, seeks). Trees of every species the
  biomes name out to 1.45 km, ground cover to 1.4 km. A camera director (Auto, Follow, Trail, Turn)
  that keeps the party seen and glides between views. The day's land and sprites saved in the
  browser. Live on GitHub Pages (#16 to #22).
- **Sprites by the artist** (#22): bough-style trees, shrubs, grasses, flowers, cacti and rocks, each
  approved on the review page.
- **Process**: a warm test harness with checks for each kind of bug found (pops, blinks, the camera
  in the land, pause, cuts, clutter), a tester agent for obvious defects, and the rules in
  `CLAUDE.md`.

## Now: concept art

The owner is not satisfied with the art: the Vista views work (verticality, several biomes in one
view), the sprites and the flat, same-y forests do not. Before more engine work, concept stills and
videos in several styles, then a choice: [plan](strata-concept-art.md), approved. The valley view
is fine-ish; the flat spruce wood was rejected (2026-12-21: too many trees, one kind, nothing going
on). Decided the same day: combine four answers, namely far fewer and more varied trees, land that is
never flat for long, landmarks, and living things to come across. All four stand in one land on the
stage (`tools/strata-lab/concept/stage/scenes/one-wood.ts`); the owner likes them. No faces, nothing
cutesy. A fishing village is drawn (`scenes/fishing-village.ts`): fine for now, a bit too much going on.
A city under a floating rock is drawn (`scenes/city.ts`): an interesting idea, but the owner meant a city
one can walk inside, so a street in it is drawn too (`scenes/city-street.ts`).

**The style is painted** (the owner, 2026-12-22, on the thunderstorm film, `scenes/storm.ts`: "looks great"). They asked for smears on
what moves, like watercolour and a little surreal: made in two strengths, waiting for which. Painted also runs live
([numbers](strata-concept-art.md)). Films are made on a machine with a graphics card in the owner's Google Cloud
([how](../tools/render-machine/README.md)).

**Next, proposed: [Vista in paint](strata-painted-vista.md)**, seven stages from one real place to the live page, with the artist
turning to 3D trees. The owner gave the word for the artist's part the same day (sprites stop): all 22 kinds of tree (the owner: "fine for now"),
28 shrubs and 30 rocks are made, each in three versions ([models](../tools/strata-lab/concept/models/README.md); the owner: "plants
and rocks seem fine"). Reeds, rushes, cushion plants, four flowers, dead wood and river stones (11 models) are made too and go on
the page next. Ten grazing animals walk, run, graze and look up in the form
the graphics card poses. The owner has passed bison, gazelle, wildebeest and zebra ("look fine"); pronghorn, red deer (stag and hind), caribou, ibex
and camel wait on the owner's eye. None is on the page: that needs herds that place them. Concept art has a session of its own since 2026-12-22
([its brief](../tools/strata-lab/concept/HANDOVER.md)). Sprite work is parked,
and most of the engine items below go away with the sprites; the ones about the land and the camera carry over.

## Before that: finishing the landscape

**Sprites** (the owner and the artist):

- **Close up, sprites look coarse.** Anything nearer than its biggest drawing is blown up in big
  blocks. Near trees drawn at their real size is prototyped (`fineNear`, off), waiting on a verdict.
- **Nothing moves but the party.** No wind in trees or grass.
- **Forests look same-y and boring.** The same few drawings repeat, and stands are too even.
- **Waiting on verdicts:** the round 7 cards (ten bush species, five kinds of stone); kinds not yet
  live (cypress, juniper, poplar, fan palm, Joshua tree, moss, cushion, heather, cup, stone, slab);
  the willow's darker strands.

**Engine** (the lead), worst first; each is in `BUGS.md` with sightings:

1. **Views into the land**: many views are mostly a slope a few metres off, with little or no sky.
2. **The far distance**: ground cover stops on a visible line at 1.4 km; far ground breaks into
   rectangles; far hills sometimes flatten into streaks.
3. **The ground**: hard or stair-stepped edges between ground types, plaid on steep slopes, cover
   fraying down cliffs, flat untextured patches, river water above the land beside it.
4. **The party seen**: hidden from every spot in thick woods; drawn as pale ghosts behind things
   (keep or drop: the owner's call).
5. **Running unattended**: the page picks the day's world once, at load, so it shows yesterday's
   until reloaded; nothing recovers a lost GPU context; never run for a whole day.
6. **Speed on the mini PC**: never measured (not bought yet). The concept street is timed on a cloud graphics card,
   with what to optimize ([numbers](strata-concept-art.md)): ink and painted both run at 45 to 67 frames a second on four screens there.
7. **Smaller**: the last frame held 2 to 3 s after a seek.

## From the original vision, not decided

The first vision (below) was a side-on cross-section. Vista replaced that with a walk across the
land seen in perspective. These parts of it are open; keep or drop:

- Caves and the world underground (half of the cross-section)
- Materials you can watch: fire spreading, water flowing, collapse (Noita-style)
- Weather and seasons (day and night are now part of fauna)
- A party that plays a real game: climbing, digging, ropes and bridges, failure and legacy
- The four screens as four shots at big moments, like comic panels
- Title cards naming places and chapters
- Rarity tiers: something new every hour, evening, week and few months

## Decisions waiting on the owner

- The artist's open cards and `fineNear` (above)
- The party as pale ghosts: keep or drop
- In woods, how long the camera may hold a view with the party hidden: 48 s (now), 24 s, or none

## Earlier documents

This replaces them; they are kept for the reasoning:
[Strata: an ideal Terrarium](https://claude.ai/artifact/7XrbsjTcqLwUeFMAuT27vs) (the vision),
[Strata: foundations and stage 1](https://claude.ai/artifact/2jeJeqjdnrugy1nooTLLpn) (hardware,
budget, the first plan), and the Strata sections once in [`backlog.md`](backlog.md).

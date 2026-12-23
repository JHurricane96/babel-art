# Strata: Vista in paint

_Proposed 2026-12-22. The owner said yes to stage 1 the same day, and that the artist moves from sprites to painted assets.
Linked from the [roadmap](strata-roadmap.md)._

**Where it stands: stage 1 is up, and stage 2's first half** ([`painted/`](../tools/strata-lab/painted/), preview at
https://claude.ai/artifact/2R3P1jRZiPfXCqvc9zxv94). It finds the day's best places by itself, lights each for what lies before you, and walks on
from there along the day's way with the land made ahead: no loading stop, no seam, no frame over a thirtieth of a second on four screens on
the cloud card (half take 12 to 16 ms). While walking the head leans to the side with more to see: on one stretch a slope close by filled the view
49% of the time without that, 0% with it. The artist's trees are in, all 22 kinds,
leaning with the wind and letting go of leaves. On the owner's word that there is "not a lot of variety" (2026-12-22) the first part of stage 4 came
forward: the walk goes from first light to dusk, with weather of the day's own. The artist's 28 shrubs and their rocks are in too, by
biome and bedrock, with flowers in drifts, reeds, logs, stumps and river stones, and the first of stage 3: birds, by country and hour. Where there is more to see from
higher up, the view slowly rises 15 to 32 m for half a minute or so.

**In the night of 2026-12-23**, on the owner's word ("adding a lot more sprites", "variety in biomes"), on the [test page](https://claude.ai/artifact/NLPzGt9cVUFVhs5qFuLkyc), each with a switch, waiting for the
owner to pick: herds and small animals by country, travellers on the way, hamlets and homes for every climate, ruins, shrines and set stones, two or three floating rocks a day, a light, a ground, plants and an air
for every country, woods that turn, a storm that faces us, and a day that begins where the journey has the most to show. Left of stage 2: a whole day end to end on three worlds. Still short of the films: no party yet, and scenes staged by rule.

The owner chose the painted style (2026-12-22: "I think we should go with painted, the film looks great") and asked for a
roadmap to bring it to Vista: the live page, a new generated world every day, looking like the films. Their worry: "these
scenes will be difficult to procedurally generate probably."

## What we know already

**It runs.** The storm film's scene, painted, all of it moving, draws at 54 frames a second on four screens on the cloud
card, 88 when drawn at 0.7 of the size ([numbers](strata-concept-art.md)).

**Real land takes the paint.** `scenes/real.ts` puts the storm scene's sky, grass, herd and party into a day's generated
land by rule, with nothing composed by hand. The film of it (world of 2026-12-23, km 4) is close to the concept art at
its first try. Weakest in it: the trees, hard edges between ground colours, rivers too straight.

**Views are common, places for a scene are not.** `concept/views.ts` looks over three days' land by arithmetic, every
200 m along a 40 km walk:

| world | has a view with the storm scene's bones | one a scene could be staged in as it is | longest stretch without one |
| --- | --- | --- | --- |
| 2026-12-22 | 94% of stops | 8% | 11.8 km |
| 2026-12-23 | 95% | 12% | 14.6 km |
| 2026-12-24 | 96% | 27% | 13.2 km |

(Bones: open in front, land well below, ridges behind ridges. Staged: also near level to stand on, grass, and dry ground
a herd could come up. Trees are not counted, so woods look better here than they are.) So the way is not to generate
scenes from nothing. It is to **find** the places the land offers, **stage** a scene there, and have the land make a few
more where a day has too few.

## Scenes by rule: recipes

Every concept picture from now on comes with a recipe, so that the art feeds the simulator directly:

1. **The place** it needs, in terms the survey can measure (a brow with a valley under it, a river bend, a cleared hollow).
2. **What stands there** and by what rule (the four on the highest ground to one side, a lone tree behind them).
3. **What happens**, from when to when (the herd comes up at 2 s and passes on the right; lightning).
4. **Its light and weather**, and how often it may come (a storm once a day; a strider once a week).

When a day's world is made, the survey lists its places, each recipe is offered the ones that fit, and the day gets a
programme: which scenes, where, at what hour. The journey is led through them and the camera knows they are coming.
Between scenes the walk is ordinary land: sparse varied woods, wind, light, small life.

## Stages

Each ends with something the owner can watch. The live page stays as it is until stage 7.

| | What | Done when |
| --- | --- | --- |
| 1 | **One real place, live.** A page that draws a day's land painted, to look around in: Vista's land, water and ground; trees in near, middle and far versions; sky, sun, air, wind, grass | it matches the film side by side; 60 frames a second on four screens on the cloud card; the land is made off to the side and saved, as Vista does |
| 2 | **The walk.** Land, trees and grass made ahead of the party and dropped behind; Vista's journey and camera director moved over, and its checks with them (camera in the land, pops, blinks, cuts, pause) | a whole day's walk passes the checks on three worlds, with no stutter |
| 3 | **What moves.** The party walking in their cloaks, herds with the day's plans they already have, birds, wet paint | animals are seen, and read as animals, in an ordinary ten minutes |
| 4 | **The day.** Dawn to dusk, passing cloud, storms that come and go | one place filmed over a whole day |
| 5 | **Scenes by rule.** Survey, recipes, the day's programme; the land generator helped where a day has too few places | the storm, the flat forest and one more come up by themselves in three different worlds, and hold up beside their concept pictures |
| 6 | **People and wonders.** The village, the city and its street, ruins, the strider, floating rocks, as recipes | one of each met on a walk |
| 7 | **The live page changes over.** Days unattended, the real mini PC | the owner says so |

Stage 5 is the hard one, so its first part (the survey and the recipe form) runs beside stages 1 and 2 instead of waiting.

## What stays, and what goes

- **Stays:** the world and its rules (climate, rivers, biomes, what grows where), the journey, the camera director, the
  herds' planned days, the saved land, the test harness.
- **Goes, at stage 7:** Vista's pixel renderer and the sprites. What the sprites taught stays: each species' habit, which grows
  where, colours by biome and rock.

## Who does what

- **The lead (this session):** the renderer, the walk, the survey and the staging, the checks.
- **The artist:** the models, now in 3D. First the trees, the weakest thing on real land: each in three versions that keep one
  outline as it comes nearer, and crowns that paint well (masses, not single leaves). Then animals in the form the graphics card
  poses (`stage/horse.ts` is the pattern), grasses and flowers by biome, and palettes by biome and hour.
- **The concept art session** (started 2026-12-22, [its brief](../tools/strata-lab/concept/HANDOVER.md)): pictures, films and their recipes, on the stage and the cloud card. First in line: the flat forest in
  paint, a hunt at a river, desert, coast, night. It hands over a scene file, a film and a recipe.
- **The owner:** the look, at the end of each stage and for each picture.

## Decided by the owner

**30 frames a second, held steady** (2026-12-22: "30 fps is fine"). On four screens 60 was out of reach for a Radeon 780M; the estimate there is 25 to 44,
drawn at 0.7.

**The view turns by itself** toward more to see while walking (2026-12-22: "view is fine for now"); the slow rises are built on it.

Decided 2026-12-22: stage 1 goes ahead; sprite work stops, and the artist makes the painted assets, trees first.

**The smear, decided 2026-12-22:** what runs is pulled out of shape by its speed, and only its pulled ends run into wet paint: the "wet"
variants "for all animations where applicable going forward" (`deform` 0.85 with `smear` 1). The page is set to it for when animals and
people come (stage 3).

## Risks

- **Trees and forests.** Many trees near by, painted well and fast, is unproven; the films have few. Stage 1 meets it first.
- **The mini PC** is still an estimate until something runs on one. The first weak machine it met was the owner's phone (2026-12-22: "stutters"), so what never
  reached the picture is no longer drawn (8.3M triangles a frame down to 3.7M at a phone's size), and the page has a speed test that tells us what a machine finds slow.
  On 2026-12-23 the owner's laptop (RTX 3060) held 30 frames a second. New drawing is tried on a test page, on that laptop and the phone, before it goes to the preview; the phone is still too slow (6 to 15 a second), and
  neither halving its picture's points nor leaving out trees, grass or the storm helps it: something fixed costs it about 80 ms a frame. The preview has all of this since that day. Open, and paused by the owner
  for the render machine: that, and the storm, which they find awkward on the laptop and worse on the phone.
- **Loading.** Making the land and the models takes many seconds; it has to happen out of sight and be saved.
- **Sameness.** A handful of recipes wears out in a week. Hence the concept session, and recipes that vary with the place.

# The painted page

Vista in paint ([roadmap](../../../docs/strata-painted-vista.md)), stage 1: places in the day's real land, painted, live, to
look around in. It replaces nothing yet: the live page is still [Vista](../vista/).

| | |
| --- | --- |
| `survey.ts` | looks the land over by arithmetic: which places have a view, and where a scene could be staged (`../concept/views.ts` prints a day's) |
| `worker.ts` | off to the side: the world and its land (Vista's own code), its places, the grids round a place, the trees' shapes |
| `ground.ts` | the land, drawn from Vista's three grids: patches finer near the camera, what the ground is, water. `READ` is how any shader asks the land its height and kind |
| `air.ts` | sky, sun through passing clouds, the long shadows of hills and woods, and the step from the drawn scene to the picture the brushes start from. `WEATHER` holds the weathers |
| `plants.ts` | the wood (each tree in one of three versions by distance) and the grass (placed by the graphics card on the world's own cells) |
| `trees.ts` | the trees' shapes: the artist's (`../concept/models/painted-kinds.ts`) where there are any, light stand-ins for the other kinds |
| `main.ts`, `page.html` | going to places, looking round, the loop, which draws smaller when a frame takes too long |
| `check.mjs` | from outside: draw places to look at, or `--time` it |

The brushes, the wind and what flows come from [the stage](../concept/stage/), which belongs to the concept art session: import, do not edit.

```sh
node tools/strata-lab/painted/check.mjs OUT --seed=20261223 --place=1,7 [--weather=fair] [--az=40]     # about 35 s here, 11 a place more
node tools/strata-lab/painted/build.mjs OUT.html --standalone                                          # to open in a browser
tools/render-machine/card.sh do NAME - tools/strata-lab/painted/check.mjs --time --place=1              # frames a second on the card
```

**Measured** (2026-12-22, NVIDIA L4, a savanna under a storm, 3.7M triangles, nothing drawn below size): 5.3 ms a frame at 1920x1080, 11.5 ms
(87 a second) at 3840x2160, four screens; a larch ridge with the artist's trees 12.2 ms (82). Ready 13 to 20 s after opening, most of it making the world, which is then saved in the browser for the day.

**Places** are in the world's metres (x east, z north). In the scene the origin is the place shown, x is east, y up and z **south**.

# The painted page

Vista in paint ([roadmap](../../../docs/strata-painted-vista.md)), stages 1 and 2: the day's real land, painted, live. It opens at one of the
day's best places, to look around in; **Walk** follows the day's way from there. It replaces nothing yet: the live page is still
[Vista](../vista/).

| | |
| --- | --- |
| `survey.ts` | looks the land over by arithmetic: which places have a view, and where a scene could be staged (`../concept/views.ts` prints a day's) |
| `worker.ts` | off to the side: the world and its land (Vista's own code), its places, the grids round a place, the trees' shapes |
| `ground.ts` | the land, drawn from Vista's three grids: patches finer near the camera, what the ground is, water. `READ` is how any shader asks the land its height and kind |
| `air.ts` | sky, sun through passing clouds, the long shadows of hills and woods, and the step from the drawn scene to the picture the brushes start from. `WEATHER` holds the weathers |
| `plants.ts` | the wood (each tree in one of three versions by distance) and the grass (placed by the graphics card on the world's own cells) |
| `trees.ts` | the artist's trees (`../concept/models/painted-kinds.ts`), all 22 kinds, made ready for the card |
| `main.ts`, `page.html` | going to places, looking round, the loop, which draws smaller when a frame takes too long |
| `check.mjs` | from outside: draw places to look at, or `--time` it |
| `walk.mjs` | does the walk go on without a hitch? `way` (camera, turning, views, land always there; nothing drawn), `seams` (the picture across a change of land or origin), `pops` (trees changing version), `grass` (grass growing in, and whether a meadow is as light as its ground), `film` (a short film of the page), `time` (every frame of a real minute), `look` (pictures along the way) |
| `visit.mjs` | the page as a visitor has it, phone and wide: every button, dragging, errors |

The brushes, the wind and what flows come from [the stage](../concept/stage/), which belongs to the concept art session: import, do not edit.

```sh
node tools/strata-lab/painted/check.mjs OUT --seed=20261223 --place=1,7 [--weather=fair] [--az=40]     # about 35 s here, 11 a place more
node tools/strata-lab/painted/build.mjs OUT.html --standalone                                          # to open in a browser
node tools/strata-lab/painted/walk.mjs way --seed=20261222 --place=0 --km=5                             # about a minute
tools/render-machine/card.sh do NAME - tools/strata-lab/painted/walk.mjs time --w=3840 --h=2160        # every frame, on the card
```

**How the land keeps up.** The fine grid (2 m, 4 km across) is laid anew every 400 m or so, the middle one (16 m, 32 km) every 5 km: behind
what is being drawn, by half the workers, a third of a band to the card each frame, then the hills' shadows on it in strips, and only when it
is whole does the page change over. The origin of the scene comes along when we are 1.2 km from it; whatever hangs on world places (gusts,
cloud shadows, grass, the grain of the brushwork) is told where the origin is, in `AIR.here` or `LAND.world`, so nothing jumps. Anything new
that uses a place in the scene as a seed or a phase has to do the same: `walk.mjs seams` finds out.

**The head** looks along the way, and leans up to 60 degrees to the side with more to see (`weigh`, by the survey's own scores), at most every 9 s.
A drag turns it from there; 5 s after the last one it goes back.

**Water** in the fine grid is a level surface over its bed; how deep it is comes in the normals' third channel (`wade.ts`).

**Measured** (2026-12-22, NVIDIA L4, four screens, 3840x2160, wood and heath under a storm): half the frames take 15.8 ms (63 a second), the
longest of a minute's 29, with land being made meanwhile, at 6x as at 30x; open land 12 (82 a second). Ready 13 to 22 s after opening, most of it
making the world, which is then saved in the browser for the day.

**Known, not yet dealt with:** the storm stands where it was when we set out; the walk
sometimes goes along steep slopes, where near ground is a blur of strokes; the light stays at one hour.

**Places** are in the world's metres (x east, z north). In the scene the origin is the place shown, x is east, y up and z **south**.

# Vista test harness

Checks of what Vista draws, quick enough to run after every change. There are three levels; use the
smallest one that can show the problem.

| Level | What it is | Ready in | Use it for |
| --- | --- | --- | --- |
| **Node** | The drawing and packing code run in Node (`npx tsx`), no browser | under 1 s | how drawings look at each height, packing, anything that is plain code |
| **Sprite lab** | Vista with `?lab=sprites`: the sprites alone, no land, real shaders | about 1 s warm, 4 s cold | every new or changed sprite: growth, pops, fades, contact sheets |
| **Warm world** | The page as visitors see it, held still and stepped by the check | about 5 s warm (land and sprites saved) | what needs the land: cover lists, the ground, the camera, a whole frame |

One browser (`warm.mjs`) stays open between checks, in a profile of its own, so the land and sprites
the page saves are found again. `run.mjs` builds the page again when its code has changed, starts
the browser if it is not running, and sends it the check. Output goes to `$VISTA_HARNESS` (default:
`vista-harness` in the system's temp folder).

```sh
node tools/strata-lab/vista/harness/run.mjs walk names="sage 0,shrub"   # one check
node tools/strata-lab/vista/harness/run.mjs                              # list the checks
node tools/strata-lab/vista/harness/run.mjs --status | --stop
npx tsx tools/strata-lab/vista/harness/sheet.ts "sage,pine 0" 4,5,6,8,16 --parts
npx tsx tools/strata-lab/vista/harness/sheet.ts "oak 0,poplar 0" 31,32,33 --packed --art   # as packed, artist's recipes
npx tsx tools/strata-lab/vista/harness/journey.ts today --days=14    # can each day's journey be walked?
```

Under software GL (SwiftShader: no GPU) a whole world frame costs about 4 s, while frames that are
not drawn cost a few ms. So step without drawing (`vista.step(dt, false)`) and draw only the
frames a check looks at. Better still, answer the question without drawing: the ground under the
cover, sizes and distances are all plain arithmetic. With a GPU, `VISTA_GL=gpu` uses it.

## Checks (`checks/`)

| Check | Page | What it finds |
| --- | --- | --- |
| `walk` | lab | Each sprite walked up to from where it is first drawn to as near as the page draws it, with its list's fades, in parts near the camera, and in pixels twice the size past its tallest drawing. Flags it **shrinking**, **jumping** in height, **popping in or out** (how full its outline is changing 1.6x at once), and **gaps**, outside the fades meant to be there. `all=1` checks every sprite (about 3 min); `variants=1` adds mirrored, off to the side, and near-only. |
| `sheet` | lab | A contact sheet (PNG) of sprites as the GPU draws them, at the sizes given. `art=1` (for `walk` too): with every recipe in `../art/`, live or not. |
| `lookbook` | world (a pinned day) | Review shots for the tester (`.claude/agents/vista-tester.md`): the same day's world every time (`seed=`, default 20261127), at each place on the journey wide and close; strips in motion (walking at 1x with unexplained changes outlined in red, at 100x, after a seek and as soon as the land there is built; a shot taken while the land is still being built is the frame the page holds under its loading note, and says so); each shot whole and its foreground at 2x, contact sheets and an index, in `out/lookbook-TAG/`. Also run it on a fresh day (`seed=YYYYMMDD stops=3`). About 4 minutes. `places=4,7 strips=0`: only those places (numbered as `journey.ts --places` lists them), about 12 s a place once warm. `ids=1`: beside each shot, `NN-name-ids.tsv`, every tree and cover sprite showing 16 px or more (`idsMin=`), one a line, largest first, by name with its box on the shot, distance and height, to name a thing seen at a pixel; `ids=saguaro,barrel` keeps only those kinds. (Under 256 KB, so the tester can read it.) |
| `journey.ts` | Node | Each day's world and journey as the page makes them (about 11 s a day): flags a day whose tour has fewer than two places or whose walk cannot be refined (the page would stop while building the land). `--places`: each place on the tour, numbered as the lookbook's, with what its biome grows (cacti, reeds, bushes, flowers), to find a day and place for a kind (`--days=30 --km=1`, about 9 s a day). |
| `ground` | world | Nothing drawn: the ground as drawn (the terrain's patches) under every cover sprite in view, frame to frame. Flags bushes sinking into or rising out of the ground, and bushes big enough to be drawn in parts that the frame's parts leave out. 300 frames take about 8 s. |
| `camera` | world (a pinned day) | Nothing drawn: the camera along the journey (every 600 m, and each place), as a viewer would see it walking on there (5 s to settle, then each second for 5 s). Flags the party **out of frame** or **hidden** by trees or land, **no sky**, **land in the face**, something big **fading** by the camera, rocks **blown up** in coarse pixels, **jitter** (turning back and forth), and a poor first view **on arrival** (0.7 s in, as the lookbook shoots it). `why=1`: what the other shot would have shown, and the scores the director weighed. About 70 s a day; run it on a fresh day too (`seed=YYYYMMDD to=12000`). |
| `cuts` | world | Nothing drawn: a stretch of the walk (`from=`, `dist=`, default 4 km) stepped a frame at a time at a speed (`speed=`, default 6) as a viewer would watch it, Auto choosing the shots. Per minute watched: the camera's **cuts**, by why (`vista.cuts()`: turned, poor view, to Trail or Follow, Trail's spot), the shortest and median time between them, **jumps** (moving over 1.5 m or turning over 1.5 degrees in a frame without a cut) and **whips** (turning over 30 degrees in a second). With each new view, what made the view it left poor (party hidden, no sky...), and how much longer than usual the director held it. Flags cuts under 12 s apart, more than 2 new views a minute at 6x or slower (`rate=`), and any jump or whip. About 20 s for 3 km at 6x (a minute for 4 km through woods). Run it on today's world too (`seed=YYYYMMDD from=...`). |
| `shores` | world | Nothing drawn: the land alone, on transects from lake and sea cells out across where their water's reach ends (each map cell's water stands over the ground for a cell round it), every metre. Flags **walls of water** (water, then land below its level with none over it; lake or sea, and river apart) and **steps** in the dry land (a jump no slope makes). `seed=`, `cells=` (shore cells sampled, default 300). About 5 s. |
| `rivers.ts` | Node | Do rivers lie in the land? Squares of 2 m cells round the rivers near a day's way: flags **walls of water** where a river stands over the dry land beside it (`npx tsx vista/harness/rivers.ts [YYYYMMDD ...]`, about 12 s a day). |
| `seek` | world | Nothing drawn: 2 km seeks, the page moved on at real-time pace until the land there is built. Reports how long a viewer waits on the last frame (about every other seek leaves the fine grid and waits; the rest are quick), then the wait after a burst of seeks a moment apart (as the lookbook's seek strip, or a viewer scrubbing); flags a wait over `max=` (default 8 s). Times depend on the machine: compare old code against new on the same one, in a worktree with its own `VISTA_HARNESS`. About 3 s a wait here and 2.5 s after a burst; the whole check under a minute. |
| `pops` | world | The ID pass (`vista.idFrame`): every cover sprite as drawn, behind whatever stands in front of it, frame to frame. Flags size pops and puts each down to parts, ground, front (only its foot end changed: something nearer moving across it), behind (drawn alone, `vista.idSolo`, it is no smaller than it showed: a neighbour, the party or a tree covers more or less of it), land (partly behind the land, a row more or less of it showing as the camera moves: the land's edge is smooth, the sprite on whole pixels), edge (at the frame's edge), or other (the sprite itself). 150 frames take about 90 s. |
| `blinks` | world | Nothing drawn: a stretch of the walk (`dist=`, default 3 km) at a speed (`speed=`, default 6), Auto choosing the shots, starting with no cover tiles made (`vista.forgetCover`). Each time the trees or the cover handed to the GPU change, every sprite in the old list and the new projected as the sprite shader does (its size and fades). Flags sprites that **blink in or out** at once (or move) while showing 2 px or more (`min=`), put down to: a fine grid swapped in, the trees culled again, a cover tile coming or going whole, near and far tiles disagreeing, or a tile made again from the fine grid. Use it after any change to what is drawn where, or to the lists' culling; run it at 1x, 6x and 30x. About a minute for 3 km at 6x. |
| `underground` | world | Nothing drawn: every frame of stretches of the walk at 1x, 6x, 30x and 100x in Auto, and in Trail, Follow and Turn, then the seconds after seeks (`runs=speed:mode:metres,...`, `seeks=`). Flags the camera **inside the land**: below the ground as drawn under it, or the slice of the view where the terrain is clipped (1 m in front) under the ground there, so rows of the frame look into the land. Run it for any change that moves the camera, and on today's world before a preview. About 2.5 min a day. |
| `pause` | world | Nothing drawn: in each mode, taken with its button (so the camera glides there), at 1x, 6x and 30x, the page paused a moment into the glide, half way and after it, stepped paused, then played. Flags the camera **lost** (not a number: the frame blank, white, from then on), **moving while paused**, and the page's safety net cutting to a lost camera's view. Run it for any change that moves the camera. About 15 s. |
| `clutter` | world (a pinned day) | How busy each view is: at each place (wide and close), every tree and cover sprite that shows in the ID pass, counted and its pixels summed by kind (rocks, grasses, flowers, bushes, ferns, reeds, cacti, trees), with specks (2 to 20 px) apart and rocks by the ground under them. For changes to how much grows where. About 45 s for 8 places. |
| `fauna` | world | The deer (`fauna/`): the first `herds=` places the walk passes a herd (from `from=`), each walked at 1x from 300 m before to 300 m after, nothing drawn. Every deer handed to the GPU, each step: **float** or **sink** (its foot off the ground as drawn), **wet** (in a lake, the sea or a river), **fast** (over 15 m/s), **backwards** (drawn side-on facing one way, moving the other across its line of sight), **sliding** (moving while drawn grazing or standing), **blink** (2 px or taller, there one step and gone the next), **in a tree** (within 0.6 m of a trunk). Also how near the party comes, how long deer show 6 px or taller, each herd's flights, and a seek away and back (each deer where it was). Shots in `out/fauna-TAG/`: each herd when its deer first show, running, and the nearest they show as the ID pass (`idFrame(3)`) finds them (not behind trees), the deer beside each at 2x. Today's world may have no herds for many kilometres: the walk is searched to its end. About 30 s a herd. |

A check is a module: `export const page = "lab" | "world"` and
`export default async ({ page, args, log, out }) => result`. `page` is a Playwright page, so
`page.evaluate(() => window.vista...)`. A result with `ok: false` makes the exit code 1. A one-off
check can live anywhere (`run.mjs path/to/check.mjs`). When a new class of problem comes up, write
a check for it here rather than repeating slow whole runs.

## Hooks in the page (`window.vista`)

- `hold()` and `step(dt, draw = true)`: stop the loop, then move it on with or without drawing.
- `walk(name, opts)`, `spriteGrowth(name, sizes, crops)`: one sprite alone at many sizes.
- `idFrame(list)`: the last frame drawn again as IDs (list 0 trees, 1 ground cover, 2 the party).
  For each sprite shown: where it stands, its pixels, and its top, bottom, left and right.
- `idSolo(x, z, slot)`: one ground-cover sprite of the last frame drawn alone (the land still in
  front of it), measured the same way: is it covered, or is it the sprite that changed? Its
  `whole` is the same drawn with no land: bigger where the land hides part of it.
- `builds()`: the land grids still being built, whether the page waits for each, and bands left.
- `groundUnder([x, z, ...])`: the ground's height as the last frame's terrain patches draw it.
- `cameraReport(why = true)`: what the camera shows now (party in frame and hidden, sky, land
  near, things fading), and with `why`, what the other shot would show and the director's scores.
- `views()`: every spot the director weighs here (Follow's turns, heights and distances, and
  Trail's spots), each with its place, horizon row, score and stats: why the camera chose what it did.
- `land()`, `groundAt(x, z)`: the land as made, and the ground's height and water at a point.
- `animals()`: the deer as last handed to the GPU (herd, pose, frame, facing, where) and the
  journey's clock; `herds(x, z, r)`: the herds there, with their flights; `herdAlong(from, dir)`:
  where the walk next passes a herd; `findKinds()`, `findAt(name, from, dir)`, `find(name, dir)`:
  the page's Find (every kind of sprite, and river crossings): where the walk next passes one, and
  a seek there;
  `clockAt(v)`, `walkAt(t)`: the journey's clock and back. `idFrame(3)`: the deer as IDs.
- `kindAt(x, z)`: the ground kind (`KIND`) and biome the ground cover sees there, from the fine grid.
- `followCheck()`: Follow's camera as it stands, against the spot chosen for it at the same
  distance, and what each shows (when the camera check flags Follow and its scores say its view is
  good: the camera is not where it was judged).
- `camera()`, `cover()`, `readArt([x, y, w, h])`, `setS`, `setMode`, `coverNow`, `saved()`.

A page that is not ready within `VISTA_LOAD_TIMEOUT` seconds (default 300) fails the check with
what its loading note says; page errors, and jobs that fail in the workers, are printed.

Under ANGLE on SwiftShader, a frame cropped to part of the view (`vista.crop`) does not always draw
its sky there. Checks draw whole frames and read back only the part they need.

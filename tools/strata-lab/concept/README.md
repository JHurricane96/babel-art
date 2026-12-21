# Concept rig

Stills (and later videos) for the concept art phase ([plan](../../../docs/strata-concept-art.md)):
a scene file in, a lit frame out. The land is real (the Atlas, through Vista's land rules); trees
grow by Vista's own rule in the camera's view; everything else is placed by the scene file.

```sh
node tools/strata-lab/concept/rig/render.mjs tools/strata-lab/concept/scenes/valley.json out.png [--w=1600] [--h=1040]
npx tsx tools/strata-lab/concept/rig/scan.ts [seed] [n]   # river valleys with high ground nearby
```

A frame takes 20 to 30 s here; scenes can be rendered side by side. `VISTA_GL=gpu` uses a GPU.

**Read what it prints.** For each group, how many pixels of it show (the frame drawn again without
it, and compared). `NOT SHOWING` means out of the frame or hidden: the first valley sent to the owner
had neither its herd nor its walkers in it, and nobody had noticed.

## Who owns what

- `rig/` (the lead): `page.ts` builds and lights the scene with three.js; `render.mjs` bundles it
  and renders in headless Chromium; `standins.ts` holds grey-box stand-ins; `types.ts` the
  interface below.
- `models/` (the sprite artist): models as code, registered in `models/index.ts` as
  `MODELS: Record<string, Model>`. A model there replaces the stand-in of the same name.
- `scenes/`: scene files; either may write them.

## The interface (`rig/types.ts`)

- **Model:** `(seed, params) => MeshData | MeshData[]`.
- **MeshData:** `positions`, `colors` (rgb 0 to 1 per vertex, base colour only: the rig lights it),
  optional `indices`, `normals` (computed if missing), `kind` (`solid`, `foliage`, `bark`, `water`,
  `emissive`; foliage is tinted per instance) and `wind` (0 to 1 per vertex, how much the wind
  moves it). Metres, y up, foot at the origin, facing +x.
- **Scene:** the world (seed, size), the camera (`x`, `z`, height `up` over the ground, `yaw` and
  `pitch` in degrees, vertical `fov`), the sun (`azimuth` as a yaw, `elevation`), the sky (zenith
  and horizon colours, `haze`), `trees` (`near`, `far`, `clear` radii for Vista's trees;
  `wild` 0 to 1, woods left to themselves: gaps, younger trees in patches, a few dead and standing;
  `only`, one kind for every tree in a wood), the sun's `reach` (how far shadows are cast: less is
  sharper) and `shafts` (light scattered in the air, about 0.014 in a wood),
  `groups` placed by rule (`village`, `herd`, `flock`, `party`, `skystone`, `gap`, `floor`) and `instances` placed
  one by one (`model`, `x`, `z`, optional `y`, `scale`, `turn`, `lean`, `seed`, `params`, `tint`).

Stand-ins today: conifer, broadleaf, birch, house, bridge, deer, person, skystone, bird, rock.

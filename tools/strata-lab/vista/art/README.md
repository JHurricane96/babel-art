# Vista sprite art

Everything in this folder belongs to the sprite artist: how every sprite in Vista looks (trees,
bushes, grass, flowers, rocks, cacti). You don't need to know how the world is made or rendered;
this page is the whole interface.

## What you own

| File | What it is |
| --- | --- |
| `kit.ts` | The medium: a sprite built as a small 3D form (blobs, tubes, flat-faced blocks, discs), lit, cut into six shades, marked and cleaned. Change it as the style needs, the lighting model included. |
| `marks.ts` | Texture laid on after the light at a fixed size in pixels (leaves, bark, grain). |
| `palette.ts` | How a base colour becomes a material's six shades. Every sprite colour in Vista passes through `spriteRamp`, including the colours of places. |
| `recipes/` | One drawing per kind. `broadleaf.ts` and `rock.ts` are worked examples of the kit, not finished art. |
| `index.ts` | `RECIPES` (kind → recipe) and `LIVE` (the kinds Vista draws from their recipe; the rest keep their old drawings). |
| `studio/` | Tools to see your work and show it. |
| `STYLE.md` | Your log: the owner's direction, decisions, what was tried and dropped. |

Anything outside this folder is the engine, which the lead session owns: placement in the world,
the renderer, how sizes are packed. Ask for changes there rather than making them.

## The contract

A recipe is `draw(H, seed, variant) → Img`: the sprite standing `H` px tall, the same form for the
same seed at every height, with marks at a fixed pixel size.
- **The image:** in index mode (`isIndexMode()`, what Vista asks for), each pixel holds:
  - red: material × 8 + shade, with shade 1 (darkest) to 6;
  - green: a second value (for leaves, which clump the pixel belongs to, so autumn turns clump by
    clump; for rock, how much it faces up, which is where moss, lichen and snow lie);
  - alpha: 255 where drawn.

  `ax` and `ay` give the foot: the column, and the row just below the lowest pixel. The kit's
  `Form.draw` does all this, and draws in colour for the studio.
- **Materials** are the engine's (`M` in `engine/strata/world.ts`): `LEAF`, `WOOD`, `ROCK`, `GRASS`,
  `FLOWER`, `STALK` and so on. Some take their colour from the place in Vista, not from your ramp:
  - a tree's `LEAF` takes its species' colour (16 variations; some broadleaves turn in autumn);
  - `ROCK` takes the bedrock under it;
  - grasses' `GRASS` takes the biome's grass;
  - `FLOWER` takes the biome's bloom;
  - shrubs' and ferns' `LEAF` takes the biome's leaf; heather has its own colours.

  For those, the ramp you pass is only used in studio previews. Their shades still come from
  `palette.ts`.
- **Light:** sprites are lit from the upper left (`LIGHT` in `kit.ts`). Vista mirrors them when the
  sun is on the other side.
- **Sizes:** Vista draws each kind at many heights. Everything up to 12 px is made by area from your
  13 px drawing. Above that, one big drawing (256 px for trees) is shrunk by whole rows and columns,
  so make the big drawing well. A tree or shrub recipe may give `sizes`, the heights it is drawn at
  (whole numbers from 13 to 384): each height shown is then the smallest of those at least that
  tall, shrunk by rows and columns, so a small tree is drawn small and not shrunk from a big one.
  The recipe must draw the same tree at every height for a seed (its outline from random numbers
  that do not depend on the height), and the walk check must pass across every hand-over.
  `harness/sheet.ts NAMES HEIGHTS OUT.png --packed --art` shows your drawing at a height beside
  what Vista packs at it. A tree (drawn once per slot at 256 px) may take 30 to 100 ms; kinds drawn at every size (grass and
  flowers, each height from 13 to 64 px) should stay around 5 ms a draw. All sprites are made in
  about 4 s when a visitor first loads the page.
- **Kind names** follow Vista's slots: slot `oak 2` is kind `oak`, variant 2. Run `studio/sheet.ts`
  with no arguments to list them.

## Seeing your work

Set `VISTA_HARNESS` to a folder of your own (your scratchpad) for all output.

| Tool | Time | What it gives |
| --- | --- | --- |
| `npx tsx tools/strata-lab/vista/art/studio/sheet.ts oak,boulder [12,24,48,96,192] [--old]` | about 1 s | A contact sheet: each kind at each height, a few variants. `--old` shows the old drawings. |
| `npx tsx tools/strata-lab/vista/art/studio/diorama.ts [meadow\|dry] [--old]` | about 2 s | A small scene with sprites of every kind at real sizes and distances, hazed. Kinds without a recipe show their old drawing, so the two can be compared side by side. |
| `node tools/strata-lab/vista/harness/run.mjs sheet names="oak 0,boulder 0" art=1` | seconds | The same through Vista's own renderer and colours (the sprite lab, with every recipe, live or not). |
| `ART_STYLE=a npx tsx tools/strata-lab/vista/art/studio/connected.ts [KINDS]` | about 8 s | Every sprite in one piece, joined to the ground (or, for kinds in `FLOATS`, just one piece): in the big drawing and as shown at 24 to 160 px. Run it for every direction before showing anything. |
| `npx tsx tools/strata-lab/vista/art/studio/lineup.ts KINDS [H]` | about 2 s | Sprites standing side by side on one ground line, every variant: for comparing species. |
| `node tools/strata-lab/vista/harness/run.mjs walk names="oak 0" art=1` | about 1 s a sprite | Each sprite walked up to from far off to right by the camera: flags shrinking, jumps and pops. Must pass before you show anything. |
| `node tools/strata-lab/vista/art/studio/gallery.mjs OUT.html "Title" a.png "caption" ...` | instant | A page of your pictures, to publish as an artifact or send to the owner. |

## Working with the owner

1. **Make all sprites coherent,** not just one at a time: one light, one palette logic and one
   vocabulary of marks across trees, bushes, grass, flowers, rocks and cacti.
2. **Before showing anything,** the walk check passes. Then have the `vista-tester` agent
   (`.claude/agents/`) look at your sheets and diorama for defects (see-through, cut off, floating,
   noise, absurd scale). Give it the pictures only, not your intentions.
3. **Show the owner** sheets and dioramas, old beside new, in a gallery. The owner judges the look;
   a clean test report is not a verdict on that.
4. **Log the owner's reactions and your decisions in `STYLE.md`.**
5. **References are for craft only:** a light that agrees across a form, clusters rather than
   noise, hue shifts. Never copy a particular artwork or someone's style, and never give references
   to the tester.
6. **A kind goes live** (add it to `LIVE`) when the owner approves it. The lead then checks it in
   the world.

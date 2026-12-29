# The stage

One-off concept pictures ([plan](../../../../docs/strata-concept-art.md)): a scene is code, and
nothing in it has to scale to the simulator. (The rig next door, `../rig`, shows the real land; the
stage makes its own ground.)

```sh
node tools/strata-lab/concept/stage/shoot.mjs SCENE.ts OUT.png            # a draft, about 6 to 15 s
node tools/strata-lab/concept/stage/shoot.mjs SCENE.ts OUT.png --final    # smoother edges, slower
node tools/strata-lab/concept/stage/film.mjs SCENE.ts OUT.mp4 --look=ink --draft --w=640 --h=360 --fps=4   # a film (about 2 s a frame here); its options are at its top
```

- `stage.ts`: the renderer and the `Stage` interface (camera, sun, sky, ambient light, air, water,
  ground, lamps, grade, `build`). Every field is documented there.
- `kit.ts`: things to stand on it: twelve kinds of tree (`tree(KINDS.maple, seed, dist)`), grass and
  flowers, walkers, birds, small animals, and shapes to build with. Every call grows its own.
- `places.ts`: the big one-off things, to stand anywhere: the hollow oak, the strider, the flooded
  wood's tall trees, a rope bridge.
- `harbour.ts`: what a fishing village is built of, all built in place through one `Yard`: cabins with
  shingled roofs, decks on posts, stairs, lashings, nets, fish, washing and pennants in the wind, boats
  under sail, smoke, foam; and gulls, dolphins and the sea giant. `scenes/fishing-village.ts` uses it.
- `city.ts`: what a hill city is built of, through one `Mason`: a street wound up a hill (`spiral`) on a
  wall of arches and bare rock, town houses, towers, domes, a gatehouse, an aqueduct, chains, falling
  water with mist, and pieces of hill loose in the air. `scenes/city.ts` uses it; `scenes/city-street.ts` is
  a street inside the same city.
- `looks.ts`: the same scene in another style: `--look=ink` (two tones of light, flat colour, drawn lines),
  `--look=paint` (patches that follow the forms), `--look=pixel` (480 pixels across, 56 colours). Works on any
  scene. In software a 1600-wide draw takes about 4 s plain, 7 s ink, 5 s paint, 1 s pixel.
- `flow.ts`: things that move on the graphics card, for a scene's `flows(s)`: `herd` (horses at the gallop, `horse.ts`), `grasses`,
  `cloths` (cloaks, scarves), `dust`, `chaff`, `lightning`; `flowing` makes a new one from a few lines of shader that say where each point is at
  a time. They also say where each point was, which the brushes, the grain and the steadying follow. Prefer it to `moving`. `scenes/flow.ts` is a small test.
- **Wet paint:** `film.mjs --look=paint --smear=1` (or 2): what has a `smear` in `flow.ts` (horses, cloaks) leaves a wash of its colour behind
  it (`looks.ts`, `Wet`). Needs frames before it, so only films show it.
- **Pulled out of shape:** `--deform=1` (or 2) in `film.mjs`, `at.mjs` and `live.mjs`, in any style: what runs is itself drawn out by its speed (`flow.ts`, `PULLED`) and
  leaves nothing behind. Needs no frames before it, so stills show it. With `--smear` as well, only the pulled ends are wet: they break into bristle marks and run into the wash.
- `beasts.ts`: animals near enough to look at, posed on the card: `beasts({ clips, make, at })`, where `at(i, t)` says which clip and how far through, and
  which clip it is passing into. `oryx`, `cat`, `egret`; `scenes/beasts.ts` (`--view=cat` or `oryx`) shows them.
- **An animal must never snap** (the owner, 2026-12-22: "the animations must flow perfectly"). Do not switch it from one clip to another. `steps.ts` makes its whole act one movement:
  its body goes `through` knots of place, height and lean without a break in speed, each foot has its `Hold`s on the ground, and the legs are worked out from both (`acted`).
  `leaper` is a walk, any number of leaps from perch to perch and the walk on. **It must weigh something** (the owner: "a bit weightless", "consider forces when animating"): `bear` and `ride` work out
  how it comes down and pushes off from the pushes its legs can give, which start from nothing, never pull, and must stop it before its belly is on the rock; neck, head, back and tail hang on springs
  (`sprung`) and are thrown about by them. `loads(t)` says how many times its own weight its feet carry: 4 to 6 at most for a goat, and sideways no more than about as much as down.
  **What is drawn too large or filmed too slowly falls too slowly, and looks light:** give `g` = 9.8 x (how much too large) / (how much slowed)^2. `knocks` (`flow.ts`) is the dust a landing throws up; `strides` and `strideOf` walk. Bake it as one clip for `beasts`, and pass into the walk only where the two are the same.
  `npx tsx smooth.ts scenes/NAME.ts` then moves every beast as the card would and names any that snaps: run it before every film. `strip.ts` draws an act from the side in a second.
- `hops.ts`: small animals that hop, written down as a row of doings: `new Hops(...).feed(2).shuffle(0.2).sit().wait(1).run([[4.4, 0.17], ...])` (each bound: how fast, how long in the air), and `climb`, off a
  branch and up a trunk. `leaper` also starts from standing (`stands`), comes up to its leap in any way (`into`), stops where it lands (`after: 0`) and can shake a paw (`paws`); `HOOVES`, `PAWS`, `LONGFEET` say how
  a foot lies. For one quick bound use `toss` (one push, as hard as the next leap needs): asking for a height and a speed at once in a tenth of a second took 18 times a rabbit's weight. Look at `loads`:
  5 to 8 weights at most, and never under 0 (a leg cannot pull). A run at 7 m/s jerks a body 0.055 m in `smooth.ts`, a fish that hits a rock 0.08: those are not snaps.
- **Trails go by speed:** `beasts({ wet: [from, to] })` gives none under the first speed and a full one at the second (m/s); `pull` is how much its shape is drawn out. A goat has `wet: [1.8, 6.6], pull: 0.7`.
- `lizard.ts`: `basker`, a lizard that lies, looks, dashes, freezes and drapes over edges; show it from above its back, on a rock that leans towards us. `paced` puts its poses where it moves.
- `wild.ts`: the animals of an ordinary day, for `beasts`: `goat`, `hind`, `fox`, `rabbit`, `squirrel` (clips `WILD`: run, leap, walk, stand and look about, feed), `fish`,
  `vulture`; `SIZES` says how large to draw each. `scenes/wild.ts --view=goat` (or another) shows them. `goatOf(horns)`: male, female, kid. `scenes/canyon.ts` and `scenes/brook.ts` use them all.
- **Trees that live:** `dressed(parts, { seed, dist })` (`trees.ts`) lays leaves over a painted tree, and `s.add(m, { ..., tree: { moss: 0.8 } })` makes all of it sway
  from its foot and gives its bark ridges and moss. `bush` for undergrowth.
  Since the artist made the painted trees fuller (2026-12-22) most need no dressing: it makes an oak of 11,820 triangles into 44,000 to 69,000. Keep it for ivy, and for a
  crown that fills the picture, whose plain facets still show; `tree: { moss }` is worth having on every tree.
- **Shadows end** at `sun.reach` from `sun.centre`: a big thing lying across that edge shows a hard line. `sun.gates` are given where the gap's light would fall at height 0: for
  ground h metres up, move the gate h / tan(el) away from the sun. `fall` takes `lift` for falling water that has no sun on its face.
- **Night:** `night.ts` (`fire`, `fireflies`, `veil`, `lightRings`, `halos`), `sky.aurora`, `sky.galaxy`, `lamps` with `by` (they move and flicker). A beast with `glow` is made of light,
  and `fade` breaks it up. In shaders keep `pow` from numbers under 0: on the card that burns white.
- `leaves.ts`: `falling` (leaves that come down for ever; `blown` is the wind summed over time) and `litter` (those that lie).
- `water.breeze` (about 1) and `water.rings` (about 0.3): no water should be quite still.
- `flock.ts`: `flock` (hundreds of birds along a way made with `along`) and `lifted` (leaves that go up as something passes). `film.wind` may change by the second.
- `river.ts`: `spray`, `wakes`, `mist` from a list of `Hit`s (where and when the water was struck), and `fall`. `water.river` makes the water run.
- `billows.ts`: cloud that boils, from hundreds of round heaps, each born somewhere, thrown some way, that swell, roll and fall to pieces: an avalanche's powder; with `pull` (gravity) white water. `gathered` takes out
  those that would ever be seen alone. Many small ones near us (15 to 35 m for a cloud 100 m off), or each reads as a ball.
- `sea.ts`: an open sea with foam, surge on rock and light through its tops; `height` and `crests` tell the scene where and when. `cloudsea.ts`: a sea of cloud from above, that pours over passes (`runs`).
- `rig.ts`: large things on bones, on the card (`rigged`): the giant (`giant.ts`, with `walks`: where each foot falls, and when), a whale (`whale.ts`, `breach`), rays (`ray.ts`, `flight`). `gannet.ts`: white birds that wheel and dive.
  `trout.ts`: a shoal that swims. `yak.ts`: shaggy beasts with loads.
- `ground.wide`: land made farther round, for a camera that turns; without it a mountain can end in a straight edge.
- `sun.gates`: sun only in the places given, slanting up from them, with shafts if `air.shafts`. `film.clock`: slow motion. `beds.wild`: rock without even joints.
- `recipes/`: what each film needs of the land, for the simulator, and a count of the places.
- `scenes/real.ts`: a day's real land from the generator, painted, with the storm scene's things placed by rule
  (`--view=YYYYMMDD:X:Z:AZ`); `../views.ts` finds places to try.
- `stormbody.ts`: a thunderstorm that stands in the world and goes over it, with the white clouds round it (`sky.body`; `scenes/squall.ts`, [recipe](recipes/thunderstorm.md)): its shadow lies on the land; with `rainWalls`,
  `downpour`, `stroke` (lightning), `rainbow`. `film.light` changes the light by the second.
- `storm.ts`: a thunderstorm as a lit body of cloud (`sky.storm`; `loose: 1` where it is seen from any side, or its lesser towers show straight joins), with `flash` for lightning. `sun.patches` lets the sun through in moving
  patches. `scenes/storm.ts` uses all of these; `scenes/storm-sky.ts` is its sky alone.
- **Films:** a scene says how its camera goes in `film`, and builds what moves by itself in `moving(s, t)`
  (walkers, water, birds), apart from `build`, which is made once. Leaves and grass blow by the `wind`
  weights in their meshes (`wind.ts`). `scenes/city-street.ts` and `scenes/storm.ts` have films. The styles' grain hangs in the world, not on the glass, and
  each frame is blended with the last one moved to where the camera now is (`--steady`). `film.mjs` prints
  how much still flickers. A film of any length belongs on [the drawing machine](../../../render-machine/README.md):
  8 s at 1080p take 30 to 40 s there. In software count 5 to 10 s a frame at 1080p. Models with a `phase` are made in 16 poses
  and blended. Don't film through Playwright: it copies every frame a page sends, 14 times slower.
- `at.mjs SCENE.ts OUT 0,4.4,8`: single moments of a film, to compose by. `pops.py FILM.mp4 [SHEET.png]`: does any corner of it change all at once. `jumps.py FILM.mp4 [SHEET.png]`: does a film jump, and nine moments
  of it on a sheet. `../../../render-machine/card.sh do NAME SAVE_AS tools/strata-lab/concept/stage/film.mjs ...`: film on the drawing machine.
- `live.mjs`: how fast a scene draws live in each style, at one screen's pixels and at four, and what its style,
  shadows and air cost. Time every new scene with it, on the drawing machine.
- `scenes/one-wood.ts`: the four forest answers in one land, with a view for each of four times of
  day (`--view=mist | meadow | over | home`). A scene may export a function from a view's name.
- `scenes/forest-*.ts`: the four answers to the flat forest, one each. `scenes/lineup.ts`: the kit's trees
  side by side; `scenes/models.ts` and `scenes/harbour-models.ts`: the artist's models.
- `entries/a`, `entries/b`: two answers to one brief (a flat forest worth stopping for), made apart from
  the rest and from each other, each with its own kit. Draw `entries/a/scene.ts`. Not typechecked.
- `../live/`: the speed test. `bench.ts` draws three scenes live at one screen's pixels and at four, and
  times each part of a frame by leaving it out; `node tools/strata-lab/concept/live/build.mjs OUTDIR` makes
  the page (published at https://claude.ai/artifact/6KdfdHaJo5QFjbMsJY6TRa; it saves each run to its
  database, collection `results`). `openStage` in `stage.ts` is what it runs on.
- `scenes/test.ts`: a small scene that uses each part once. Copy it to start.
- In `build(s)`: `s.model(name, seed, params, { x, z, turn, scale, lean, tint, tag })` stands one of
  the artist's models (`../models/README.md`) on the ground; `s.add(meshes, { at, turn, ... })` puts
  anything you build yourself (`MeshData`: positions, colours, normals, `kind`).
- `../models/mesh.ts` has the tools to build with: vectors, a seeded random, `Mesh`, and `tube` (a
  tapering limb along a curve).
- `kind`: `solid` and `bark` are plain surfaces; `foliage` is lit by the normals you give it, on both
  faces, and glows when the sun is behind it (give leaves normals that point out of the crown);
  `emissive` is light itself, and glows; `water` is for falls (still water is the stage's `water`).
- Colours are sRGB. The camera looks along -z if you put it at positive z looking at the origin.
- Anything with a `tag` is counted: the render prints how many pixels of it show.
- `sand.ts`: dunes along a line with a sharp crest (`ridge`), a great dune with arms (`star`), what the wind draws on them (`drawn`), sand off a crest (`streaming`). `camel.ts`. `ice.ts`: clear ice to see into (`clearIce`), slabs. `flames.ts`: a line of fire. Used in
  `scenes/dunes.ts`, `ice.ts`, `plains.ts` and `borders.ts`: stills, a view for each idea; draw one with `at.mjs SCENE OUT 1 --view=NAME --w=1920 --h=1080 --final`. `ground.paint` is how a scene draws finer things on its ground than its mesh can hold.
- `isles.ts`: hills loose in the air, each of its own shape (`isle`), what stands on them set with `topOf` and `edgeOf`, rows of loose stones to walk on (`steps`), a rope to hold (`handrail`). `streams.ts`: a stream that runs from a source over pools to an edge (`rill`) and a waterfall
  that reads as one from far off (`plunge`); where a high one strikes: the boiling water (`churn`), what it throws up (`spray`), the cloud it makes (`billow`). `hills.ts`: the loose hills as a place, with the way over them. `mill.ts`: a windmill, and its sails by themselves. Used in `scenes/aloft.ts`.

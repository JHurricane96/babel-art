# The animals' movements and scenes

The plan and who does what: [`docs/strata-animals.md`](../../../../docs/strata-animals.md). What the parts agree on: `kinds.ts`.

| File | What it is |
| --- | --- |
| `rig.ts` | One skeleton for all on four legs (34 joints, `COUNT`), taken from the numbers the artists build them with (`Build`), and for every point of the mesh which bones it goes with. |
| `four.ts` | Somebody on four legs who is steered: how fast, which way. Walk, trot, gallop, turning, braking, backwards; a standing foot stays where it is. |
| `body.ts` | One animal of a scene: `go(speed, way)`; what it is at (`is`: grazes, looks, stalks, charges, butts, drinks, sits, howls, ...); deeds by name (`leap`, `rears`, `fall`, `rolls`, `rest`). Remembers 1.4 s, for `at(t)`. |
| `pack.ts` | What scenes share (`Scene0`): their clock, a herd that goes together, nobody runs into anybody, trees and water and we are avoided, snow and dust thrown up. |
| `builds.ts` | Everybody there is, by name, and how large they are drawn. |
| `scenes/` | The scenes, by the names the scout uses (`index.ts`): `hunt`, `ring`, `rivals` (and `wrestle`), `herd` (roll, shake, play, howl, in file, gallop, ...), `water` (drinking, bathing, dust, crossing), `birds` (the peacock, flamingos, cranes, herons; these go by clips). |
| `page/` | The plain stage where the owner looks at all of it: `node wild/page/build.mjs OUT.html`, put up as the private page "Animals in motion". `plays.ts` is its list. |

**A new animal** as `Build` can do everything at once: add its size to `builds.ts`, its name to the `cast` of the scenes it belongs in, and a row to `HUNTERS` (hunt.ts) or `HOW` (rivals.ts) if it hunts or fights.

**A new scene:** one that is mostly living in place goes into `ACTS` of `herd.ts`; one with a story of its own extends `Scene0`. It decides from what the animals see just now and from the seed, never from a fixed track.

## Checks (in `tools/strata-lab/painted`)

| Check | What it says |
| --- | --- |
| `npx tsx sums/rig.ts [KIND ...]` | How far the skeleton is off the artists' own poses (mean / most, cm). |
| `npx tsx sums/kinds.ts` | Can every animal there is be hung on the skeleton, as fine as it is drawn near, in the middle and far off? After every change of the makers (beast-kit.ts). |
| `npx tsx sums/four.ts [KIND ...]` | Steered at random and through all acts: do feet stand, does nothing jump. |
| `npx tsx sums/planned.ts DAY.bin [--most=150 --only=NAME]` | The scenes a real day plans, each played where it is planned, on that day's land (`worlds.mjs` makes the file, with `LANDS=new`): which are missing, which do not fit, who ends up on a wall. |
| `npx tsx sums/snaps.ts [NAME...] [--n=4]` | Does anybody snap from one pose into another? How much rump, chest, head, tail and feet change their speed within a thirtieth of a second, through every scene. |
| `npx tsx sums/scenes.ts NAME [--n=6 --from=1 --ends=caught --say]` | A scene played through day after day: how it goes and ends, bodies in each other, who leaves the room, what it costs. |
| `node motion/view.mjs OUT --of=../wild/view.ts --js=FILE.js --part=...` | Strips and films of the plain stage, in this container. |

## Known faults

- In a chase two bodies can still be in each other for a moment (`sums/scenes.ts` says when; most are under 40 cm).
- A foot that stands can be off by up to a tenth of a leg while somebody speeds up hard (`sums/four.ts`).
- Nobody climbs a tree or a rock yet (`lie on a branch`, `from tree to tree`), and the birds of the air have no scenes here.

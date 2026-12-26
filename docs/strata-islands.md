# Floating islands one can walk on: how, and what they cost

A plan, 2026-12-25; what is there of it stands at the end. The owner wants islands in the air, each unlike the next, with houses and other things on them, joined by bridges, which the walk gets on to and off again (the roadmap).
The way on and off is there already: a deck (`painted/decks.ts`), like the canyon's rope bridge.

## The idea: an island is the land, where it is

The page knows the ground as three pictures laid over one another: fine (a point every 2 m, 4 km wide, round the walker), middle (16 m) and far (100 m). All that lives on the ground, and the eye, asks the fine one.
So **where an island floats, the fine picture tells the island's top, and the middle one goes on telling the land below it.** Then grass, trees, bushes, people, animals, houses, wind and the walker's own height are right
on an island without knowing that it is one.

Three things are built for it:

1. **Its body**, a mesh of its own: the top, the broken rim, and the rock beneath that hangs down. The top is painted by the ground's own shader. Its colours are told by the mesh itself, so it looks the same near by and far
   off, and nothing has to change over when it leaves the fine picture, 2 km away.
2. **The ground below it** is drawn from the middle picture within its outline: one mark in the picture of kinds (`k0`), asked in `landH`.
3. **Three who mean the land below and not the island** go by the same mark: what hides behind hills (`horizon.ts`), the shadows of hills (`march` in `air.ts`), and the sun on the island's top, which no hill below shades. The
   island's own shadow on the land is thrown by its body, as the floating rocks throw theirs today.

## What it costs

| | |
|---|---|
| Memory | no new pictures of land. A body of some 20,000 triangles is about 1 MB; eight islands 8 MB. (The fine land alone is 42 MB, twice.) |
| Triangles | five islands in view, plainer further off: some 60,000 to 100,000, where a frame has 2.6 million on a phone and up to 17 on the laptop (giant forest) |
| Time a frame | **reckoned, not measured:** five islands of 200 m across, half a kilometre off, fill at most a fifth of the picture where there was sky. On the laptop I expect less than 1 ms, on the phone 1 to 3 |
| Laying the land | one more question for each point near an island: next to nothing |
| Pictures a pixel may read | none more: 15 of 16 are taken, and this needs no new one. If the shader can stay the ground's own (it should, with one switch in it), opening the page takes no longer |

## What one pays for it

- **Below an island the land is coarser and bare:** no trees, no grass, a point every 16 m. Tried on 20261225 from 100 m up, without the wood within three discs of 100 to 150 m: over the flower hills one hardly sees it, in the
  giant forest it is a glade. It lies in the island's shadow besides. If it is wrong in some country, the trees below can be kept, for they carry their own height.
- **There is one floor to a place.** Nobody walks or lives below an island, no road leads under one, and no island floats over another. For branches over a path, and for caverns, this is not the way.
- **An island should be no wider than some 300 m,** or the bare patch gets too large.

**The other way, a small land of its own for each island,** has none of these limits. But each needs its own three pictures (0.7 MB, twice), its own pass for ground and for grass, and everybody who asks for the ground, a dozen
places in the code, would have to say which land they mean. Every new thing that stands on the ground would have to learn it again. I would only take it if people must walk below an island.

## In which order

1. **One island, alone,** over the golden plains of the trial day: its body, painted as the ground is. Is it beautiful from below, from beside, from far? Pictures only; nobody goes there.
2. **The fine picture tells it:** grass, trees and a house on it, the land below from the middle picture, the three exceptions. Checked with `onward`, `shadows`, `seams`, and by eye from above and below.
3. **The bridge:** the road goes over and back (`lookout` does just that), `walk.mjs decks` and `jolts`.
4. **Measured** on the laptop and on the phone, with five in view, before there are more.
5. **The country:** a chain of islands over a sea of cloud (which the page has), a road that goes from one to the next.

## Decided (the Vista lead, 2026-12-25)

- **Nobody below.** The way goes over the islands; under them lies a deep wooded valley with mist that nobody walks.
- **Five to seven that one walks on,** 90 to 260 m across, their tops 60 to 140 m over the valley and up to 25 m higher or lower from one to the next; gaps of 25 to 60 m; round them smaller rocks that one only sees.
- **The rock below is the artist's** (`islebody`), the top is made here; both ask one small file for the line of the edge (`concept/models/isle.ts`: how far out it is at an angle, and how high).

## Where it stands

- **The land is there** (trial day, `LANDS=new`, 20261227, from 33.4 km on): cliff paths and floating islands in one, by the concept artist's block (`painted/newlands.ts`: `ISLES`, `BRIDGES`, `PLANKS`). Six islands on the way, eleven only to be seen.
- **Steps 1 to 3 are there:** the country says its islands (`Shaper.tops`, `vista/aloft.ts`); the fine land tells their tops, marked by the highest bit of a cell's country (`ALOFT`), the middle one the valley below; the body is the artist's `islebody` with this
  land's own edges. Eleven bridges carry the road over, seven from island to island and four across clefts in the cliff (`road.ts`, `bridges`); `walk.mjs decks` walks them.
- **Nobody begins beside the road there:** beside it is air. The day's views and a jump along the bar lie on the way itself (`sheer`).
- **One walks along the edge** (the lead, after the owner's first walk: "a bit meh"): on each island of the way one side is a cliff's edge 10 to 15 m from the path, with bites that come to within 6, and the other as wide as what stands there needs
  (`REACHES`, `isleOutline`). The rock hangs 150 to 260 m deep, as far as the valley has room. **Trees go by the island's kind** (`groves.ts`): a wood, fruit trees in rows, an oak or two, willows by the lake, one pine, cypresses round the ruin.
- **To come:** a look by the tester; the time of a frame on the laptop and the phone (step 4); planks of their own for the clefts, houses on the islands.

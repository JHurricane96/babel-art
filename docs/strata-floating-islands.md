# The floating islands: so that one holds one's breath

Begun 2026-12-25. Part of [the second pass](strata-second-pass.md); the lead keeps this page. The owner, 08:31 UTC, on the film of the sea of cloud:

> Clouds look cool. Issues I see:
> - too plain, needs more going on on the islands themselves. Think about this carefully. I'd like this to be awe-inspiring.
> - The things coming out of the sides. I assume they're supposed to be waterfalls, but where is the water coming from? It doesn't even seem like it's flowing, it's frozen.
> - Island surfaces may need to be larger so we can actually put interesting stuff on them.
> - Islands of different shapes and sizes so they're a bit less cookie-cutter
> - Instead of just rope bridges would be cool to have floating smaller stones forming bridges
> - The camera just goes on the bridge but doesn't follow travelers, unlike the previous sprite Vista. It would be cool to show the party jumping between floating rocks and crossing bridges more often. This is a bigger change and will probably need to be coordinated by the lead with the concept artist.
>
> Some of this will need the help of the artists so coordinate with them

On the forest's pictures the same hour: "everything was copy pasted and there wasn't much else going on. You need to be way more creative". That holds here too.

## What makes it great

1. **One is small.** One island is many times larger than all others, 400 m and more, and one sees it from the meadow on, for a kilometre, before one stands on it. Next to it needles of 20 m. Scale comes from things one knows the size of: a person, a goat, a house, a bridge, on nearly every island.
2. **Every island is a place one would tell somebody about,** in one sentence. Not a meadow with trees. No two have the same outline: a ridge, a crescent, a ring one walks through, two halves that have drifted apart, a stair of slabs, a needle.
3. **Something goes on at each,** and people live with the height: they haul baskets on ropes, fly kites, dry cloth over the edge, ring a bell, cross where we cross. (No fantastic creatures for now, on the owner's word.)
4. **The way is an adventure:** a rope bridge, then stones that hang free and sink a little under a foot, a stair along the outside of a rock, a bridge between the halves of a broken temple.
5. **Water has a beginning and an end:** a spring or a lake, a stream one crosses, a lip, a fall that moves, and mist long before it reaches the cloud.
6. **One goes with somebody.** (Below.)

Ideas to choose from or to beat, not a list to build: the tree whose roots hold its island together and hang down a hundred metres; the lake that spills over its rim all round; the town on steps with coloured houses and long flags; the ring with a fall coming down through its middle; the
temple that broke in two with its island; the needle with a bell; the gardens of the upper terraces with people picking; the underside, seen from a bridge: caves with lights in them; a stair of thirty stones that turns round the great island up to its top.

## The travellers, and the camera with them

In the sprite Vista the camera followed a party (`vista/main.ts`, the "Trail" shot: so far behind it along the way, so far above). The painted page lost that: it goes along the way itself, and people stand about.

- **A party of four, always the same, walks some 12 to 25 m before us** and leads. They are who the walk is about: seen from behind and a little above as a rule; from the side where they cross a bridge or leap from stone to stone; small before a great view. The camera moves slowly between these, never cuts.
- **What they do depends on the way:** walk, climb a stair, hold the ropes, run up and leap, land and wait for the last, stand and look, point.
- **Paces:** at 1x and 6x they are seen to walk and leap. At 30x nobody can (150 km/h): the storyboard has to say what is seen then (perhaps they are there at the great places and gone between).
- It is for all countries in the end, and begins here, behind a switch.

## Who does what

| Who | What | When |
| --- | --- | --- |
| Concept artist | three pictures, each a different idea of awe, none a variation of another; and a storyboard of six small frames: the party crosses a bridge, then the stones. On the board as each is worth showing (`isles-awe`) | now, side by side with the new ideas for the forest; whichever is ready first |
| Speed programmer | the party and the camera with it, on the islands as they are, with the walkers there are, behind `?party`; then the stones as a way (`decks.ts`: many small decks and a leap from each to the next) | now, before anything else |
| Asset artist | poses: run up, leap, land, wait, look back, point, hold a rope; eight stones to leap on; petals smaller and rounder (the white scraps on the forest's water are petals); the rock from near by calmer | after the gulls |
| "Details" | the falls: from where, and moving; mist at their end | after the first picture of the rice |
| The lead | room (the gap between the walls from 1.3 to some 2.4 km), outlines and sizes (`ISLES`, `isleOutline`), what stands where, the trial page | now |

**Where it stands (09:12 UTC).** The concept artist's three ideas are on the board (`isles-ideas`): a snow mountain that has come apart into 24 pieces, islands under sail, a city hanging from the underside; and the party's storyboard (`isles-party`, measures in `recipes/isles-party.md`). The owner has not chosen yet. A rough mountain stands in the page meanwhile (`painted/cloven.ts`, s 2720, d -830). The stones' places are `STONES` in newlands.ts. The party walks over its first bridge, behind `?party`.

Before that: The lead's first rough layout is on their branch: the gap between the walls is 2.4 km, six islands on the way (a landing, a ridge, a great one of 600 m with a town, a lake, a crag with a castle and a horn 224 m high behind it, a temple's two halves, gardens in flower on steps), twenty more to be seen, from 17 to 150 m, 26 m below the way to 236 m above it. Two streams come down the steps, over the way and out over the edge (`BURNS`). Open: the rock under the large ones (the artist is on it: it was made for 200 m), the falls themselves ("Details"), the stones over the last gap, 3624 to 3740 (speed programmer), the pictures' ideas.

**Stops:** the pictures and the first walk with the party go to the owner as soon as they are there, rough. Nothing of the islands goes on the integration page before their yes ("Not yet", 08:31).

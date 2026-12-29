# Recipe: where the sea fishes

The film: `scenes/coast.ts` (`film.mjs --look=paint`), 18 s. High cliffs on a windy morning, a swell on the stacks, birds that dive, and a whale.

**The place.** A cliff 10 m or more over the sea, looking along the coast, with 200 m of open water. `npx tsx recipes/four-places.ts YYYYMMDD` counts, every 200 m along 40 km: within 250 m of the sea 0 stops
(2026-12-22), 0 (23), 2 (24); none of them 8 m above it. The walk keeps inland, and the generated coast has no stacks: both would have to change for this one.

**What goes on**, each on its own:

| what | needs | how often |
| --- | --- | --- |
| The swell (`sea.ts`): seven trains of waves, the longest 78 m from crest to crest and 3 m high. Crests fold into foam that stays behind on the water; on rock it surges, and `crests` says when a high one gets there, so that spray bursts then | any sea | always |
| White birds (`gannet.ts`), a few dozen, wheel; one beats twice, rolls over, stoops at 56 degrees from 13 to 28 m up, its wings in a W, goes in, bobs up, sits a moment and beats its way off | a sea with fish: where they gather there is something below | most mornings |
| The whale (`whale.ts`) comes up under them, nearly all of it out, and goes over on its back; 2.4 s in the air | deep water 40 m off | a wonder: once a week by the sea |

**The order:** the birds say where to look for eight seconds, then the whale comes up there. After it, the sea closes and the birds are back.

**Light.** Sun 17 degrees up, over the water a little to the right: it comes through the tops of the waves (green) and lies on the sea in a path; rock is dark against it, with bright edges.

**Cheated for the film:** the whale is 1.3 times its size and falls 1.3 times as fast; the birds are 1.75 m long. The whale is painted by its own hand (`whale.ts`, `PAINT`): strokes along its body, light and shade with broken edges, the sea's green from below. The white water of its fall, and of waves on rock, is made of heaps too (`billows.ts` with `pull`). **Weak:** the bursts on the far cliffs are small; the sea is worked out for this one shape of coast.

**What it costs live** (NVIDIA L4, painted, smeared; `lives.mjs`): 72 frames a second at 1920x1080, 57 at 2560x1440, 35 on four screens. (First written down as 116, 82 and 44: that was timed while most of its white water was missing.) The sea itself (`sea.ts`) is 1.5 to 2.4 ms of the 29 on four screens.

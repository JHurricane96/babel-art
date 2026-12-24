# Recipe: birds of the ground

The owner (2026-12-24), about the live painted walk: "I assume sometimes birds are on the ground then they fly up, but it looks like they're flying out of the ground." They did: a flock was sent along a line that began 0.2 m over the soil, already at 9 m a second, all from
one spot, and nothing had sat there. `scenes/flush.ts` has them by themselves in a small meadow, seen as the walk sees (4.6 m up, 1.4 m a second); `--view=close` looks from 8 m, `--view=now` shows how it was. The new ones are `../../../painted/groundbirds.ts`: the walk's own code, not a copy.

**What one sees, in this order.** They come over from far off and settle on open ground ahead (so nobody ever sees one appear). They feed: a few hops, some pecks, a look round. At 15 to 20 m from someone they stand still, tall, and turn away. The nearest springs first, the others
within a second or so, one or two late. They leave steeply, gather into a loose band, swing out to the side where no trees stand, and come down again 36 to 56 m ahead, reared back with their wings spread. After three such rounds, or for one who comes fast, they fly off for good.

**What makes it read.**
- *Open ground.* A bird of 0.6 to 0.9 m vanishes in grass half a metre high. `Here.open(x, z)` says how open it is (1: bare or grazed); without it any ground is taken for middling.
- *Feeding in separate, sudden acts* (the owner, of the first cut: "a perfectly smooth motion like a toy and they seem to hinge around 1 point"). A quick run of a few steps, and a stop. Then it leans in an eighth of a second, from the hips, its legs giving and its weight going back; one to
  three jabs come from the neck, each a tenth of a second, no two gaps alike; it comes up a little too far, and is still. The head keeps level whatever the body does, and turns in snaps. No sine drives any of it. The neck bends along its length, a foot stays where it was put.
- *Drawn out as they leap* (the owner's wish). For about the first second every point is painted where it was up to a quarter of a second ago, more the farther back it lies, in streaks: the tail is still at the grass when the head is a metre up. After that only by speed, as with all animals;
  on the ground nothing. A wing's own beat must not lag with it, or it is in two beats at once and looks torn (`late` in `whole`).
- *Weight.* A crouch, a spring, hard deep beats at first and a steep way up; it gathers speed over half a second and brakes over nearly a whole one.
- *Black and white.* The meadow's kind is after the lapwing: dark above, white below, broad wings. Each beat flickers, and it is seen from 60 m. `finch` and `sandgrouse` are there for other country, not looked at yet.
- *No two alike in time.* Each has its own rhythm of pecking, its own moment to go, its own heading.

**What it costs.** One flock is one draw call (and one more in the shadows), at most 18 birds of some 455 triangles; where each sits is told to the card once a flight, all else comes from the time in the shader. Not measured on a phone.

**To go into the walk** (after the owner has said yes): `Life` keeps one or two `GroundBirds` in place of its habit `flush`; it needs a mesh more in the scene, `open` from the page (paths, shores, short grass), and `come` some 70 m ahead of the walker, from the side, out of sight or far off.

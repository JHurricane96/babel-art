# Recipe: birds of the ground

The owner (2026-12-24), about the live painted walk: "I assume sometimes birds are on the ground then they fly up, but it looks like they're flying out of the ground." They did: a flock was sent along a line that began 0.2 m over the soil, already at 9 m a second, all from
one spot, and nothing had sat there. `scenes/flush.ts` has them by themselves in a small meadow, seen as the walk sees (4.6 m up, 1.4 m a second); `--view=close` looks from 8 m, `walk-bare` and `close-bare` leave out grass and trees (quick to draw), `--view=near` has four birds large, `--view=past` those that fly over, `--view=now` shows how it was. The new ones are `../../../painted/groundbirds.ts`: the walk's own code, not a copy.

**What one sees, in this order.** They come over from far off and settle on open ground ahead (so nobody ever sees one appear). They feed: a few hops, some pecks, a look round. At 15 to 20 m from someone they stand still, tall, and turn away. The nearest springs first, the others
within two seconds, one or two late. They pour in one ribbon straight across the view, green backs toward us, turn away with a flash of white, and come down again 36 to 56 m ahead, reared back with their wings spread. After three such rounds, or for one who comes fast, they fly off for good.

**What makes it read.**
- *Open ground.* A bird of 0.6 to 0.9 m vanishes in grass half a metre high. `Here.open(x, z)` says how open it is (1: bare or grazed); without it any ground is taken for middling.
- *Feeding in separate, sudden acts* (the owner, of the first cut: "a perfectly smooth motion like a toy and they seem to hinge around 1 point"). A quick run of a few steps, and a stop. Then it leans in an eighth of a second, from the hips, its legs giving and its weight going back; one to
  three jabs come from the neck, each a tenth of a second, no two gaps alike; it comes up a little too far, and is still. The head keeps level whatever the body does, and turns in snaps. No sine drives any of it. The neck bends along its length, a foot stays where it was put.
- *Each goes up as one brush stroke* (the owner, of the second cut, where only the hind points of the bird lagged: "I don't see that"). A bird has three strips of its own beside its body: one laid along the way it has just come, one along the arc that each wing's end has just swung through.
  They begin inside the bird, as broad as it is there, and end in the marks of the bristles; so the bird itself seems drawn out, and nothing trails loose behind it. A wing's strip goes with the beat as it leaves: all of the stroke down lies in it (`swept`), and it gets thinner and is drawn in as the wing goes up again; after four beats or so it is short, a twentieth of a second (`strokes`, `stroke`). Its hind end runs out in the marks of the bristles only while the wing goes down: paint that is still wet as the
  strip is drawn in stays behind and hangs in the sky as a scrap. How much: at 1 it was "a bit too dramatic", at 0.3 "completely gone" (the owner, both); now 0.6 (`DRAWN`). A wing's strip
  starts only when the wings are open, or it hangs like a rope. After two seconds they must be birds again: a bird that flies away from us and is still in strokes looks like a scribble.
- *On the ground each act goes through the whole bird* (`after1`, `busy`): the beak first, then the neck, the back, the tail last, up to a tenth of a second behind. It lifts its head a little before it stoops; it turns its head before its body, and turns the body with small steps; a run takes as long as it is far. As it lands its legs give, and it runs the last bit. The strip that is its stroke in flight lies in the head here, and shows the arc of a peck for two frames.
- *Room.* No two stand within two of their own lengths, or they grow into one another.
- *A wing's two colours run into each other* as it turns edge-on. With a hard change a whole flock turned from white to green between two frames.
- *Across the view, never away from it.* A stroke that points away from the eye is a dot. The way goes out sideways first (`bow`), 8 to 17 m, on the side that crosses in front of us, and low, so that white is seen against hills and not against a pale sky.
- *One colour that is not grey.* Metal green, white, ink. The first cut was grey on green, and left grey smoke.
- *They bank together:* leaning toward us for the first second (`lean`), then away, so that the white runs down the flock.
- *Wings that bend like a brush:* six short pieces, each a little later in the beat than the one before; deep beats at the leap, shallow ones after.
- *Weight* (the owner, of the third cut: "opening their wings to take off is very fast and abrupt and they seem to be airborne immediately without regard for physics"; it stood a metre up after a fifth of a second). It gets ready for 0.6 s on the ground: it sinks on its legs, unfolds its wings and lifts them. Then the legs push, and the
  wings lift it stroke by stroke, up with each beat down and a little sag between. The first beats are slower and deeper; it has its full speed after 1.2 s, and brakes over nearly a whole one. One clock drives wings, lift and paint (`beat`), so they cannot come apart.
- *The beak stops at the ground* (same note: "their heads enter the ground"; it went 0.18 m under). The angles of a peck are worked out so that the beak's end comes to the soil and no farther, on a slope too (`slope`); whatever would still be lower is held there.
- *Black and white.* The meadow's kind is after the lapwing: dark above, white below, broad wings. Each beat flickers, and it is seen from 60 m. `finch` and `sandgrouse` are there for other country, not looked at yet.
- *No two alike in time.* Each has its own rhythm of pecking, its own moment to go, its own heading.

**What it costs.** One flock is one draw call (and one more in the shadows), at most 18 birds of some 800 triangles; where each sits is told to the card once a flight, all else comes from the time in the shader. Not measured on a phone.

**To go into the walk** (after the owner has said yes): `Life` keeps one or two `GroundBirds` in place of its habit `flush`; it needs a mesh more in the scene, `open` from the page (paths, shores, short grass), and `come` some 70 m ahead of the walker, from the side, out of sight or far off.

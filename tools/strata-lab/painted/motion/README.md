# How the three travellers move

Each is steered, as if by keys: how fast, which way, stand, leap. Out of that comes one continuous movement, and nothing in it has a corner; and they wear cloaks that are reckoned as cloth. (Until 2026-12-25 they went round in 16 poses; for a day every joint was reckoned by formula, and "looked like marionettes"; for another day recorded steps of real people were laid end to end, and one saw the seams: "their joints seem to jump and not move smoothly at all". `git log` has all of it.)

| file | what it is |
|---|---|
| `steer/gaits.ts`, `means.ts` | A walk and a run at any speed, as smooth waves and curves drawn through the mean strides of real people (`means.ts`, made by `people/mean.py` from recordings that `people/rig.py` brings on to our bones), and fitted so that the knee does what is measured on adults (`fit.ts`; `adult.ts`). |
| `steer/mover.ts` | `Mover`: somebody who is steered. A foot that stands is held to its place and rolls over heel and ball by geometry; one in the air is on the smoothest way to where it will be needed, thought anew all the time; the hips are on their own wave. |
| `steer/leap.ts` | Leaps as strong as one wants, off one foot or both, planned as a whole: push, flight, landing on the ball; what arms and trunk do meanwhile. |
| `steer/drawn.ts` | `Drawn`: what is shown of it: every joint evened out over 80 thousandths of a second, a standing foot exactly where it stands. |
| `steer/guide.ts` | `Guide`: goes along a way at a wished pace, comes right for a leap from stone to stone, stops where told, looks, points, takes hold of a rope. |
| `steer/figure.ts`, `steer/page/` | A bare figure, and the page on which one steers it with the keys (`node steer/page/build.mjs OUT.html`). "Mark a problem" there keeps all that led to it: `steer/page/again.ts` plays it once more, exactly. |
| `cloth.ts` | `Cloth`: a cloak as a net of threads with weight, wind, and the body under it. The cut is the artist's (`concept/models/cloaks.ts`). |
| `skin.ts` | The artist's models (`concept/models/travellers.ts`) hung on the skeleton: which point goes with which bones. |
| `stride.ts` | The body's measures, and what a pose and a gap are. |
| `../party.ts` | The three: where each belongs, the stones, who waits for whom, where they look. |
| `../beasts.ts` | Draws them: the card moves the points by the bones (`hung` in its shader) and by the cloak's net (`clothed`). |
| `steer/check.ts` | By numbers, in a second: `npx tsx motion/steer/check.ts [a word of its name]`. Do the drawn shoe's corners go into the ground, does a standing foot slide or float, does any joint's push change from one picture to the next, is the knee like that of adults? |
| `steer/keys.ts` | The same with keys pressed at random, as somebody who plays does: `npx tsx motion/steer/keys.ts SEED MINUTES`, `HILLS=1` over hills. **Run both after any change here; this one finds what the tidy cases miss.** |
| `../sums/solid.ts` | Is there rock under heel, ball and toes wherever they leap off and come down between the islands, on the stones as they are drawn? `npx tsx sums/solid.ts DAY.bin`. What we know of the artist's eight stones is in `../leapstones.ts`: after they are changed, `solid.ts check`, and `solid.ts table` to measure them anew. |
| `collar.ts` | The cloaks at the neck and the arms, walking and running in gusts: does the cloth come through the hood that lies on it, does an arm come through the cloth? `npx tsx motion/collar.ts` (`without`: as it was before, which has to fail). The ochre one at a run is known: the cloak lies over the lower edge of the hanging hood now and then. |
| `steer/three.ts` | The three of them, over stones, at five paces and with stops: does every foot come down on a stone, does any joint jump? `npx tsx motion/steer/three.ts`. |
| `steer/day.ts` | The three on the road of a real day, over its ground, bridges and trunks: `npx tsx motion/steer/day.ts DAY.bin`. |
| `looks/` | What to look at: `steer.js` one bare figure, `group.js` the three in their clothes. |
| `view.ts`, `view.mjs` | A look at them by themselves, without the world, in seconds: `node motion/view.mjs OUT.png --js=FILE.js --strip=12 --cols=12`. |

`walk.mjs leaps` (with `LANDS=new` for the new countries) takes them over the day's stones at every pace and through every change of pace: does each foot come down on a stone, do they keep off each other?

Where the recordings behind `means.ts` come from: the motion capture database of Carnegie Mellon University (mocap.cs.cmu.edu), which "may be copied, modified, or redistributed without explicit permission", as Google DeepMind's dm_control hands it on (`rig.py` says how and from where).

What was learned:

- **Check what is drawn, not what is meant.** The checks before asked two points inside of the shoe and how hard joints are pulled, and said "ok" while the owner saw feet 5 cm in the ground and joints that jump. And plot the joints' angles over time: a knee that snaps straight shows at once.
- **A leg that is nearly straight is a trap.** The last centimetre of its length is a third of its knee's bend, so a foot led along a smooth way still makes the knee jump. Plan a leg in the air by its angles; let the hips come down before a standing leg is stretched out; land on the ball with the knee bent.
- **A bone's front must not be held toward a fixed direction:** it flips over as the bone comes to lie that way (shin and forearm at a right angle). Turn it with the joint.
- **Bent knees read as a robot at once** (the owner, 2026-12-26). Hold them against the measurements, not against each other.
- **Leaps of grown men** have a run up, a deep push, arms thrown up and a heavy landing; flung limbs look like children.
- Lengths are those of a body 1.75 m tall; `size` says how large it is in the world. Larger bodies move more slowly, by the root of their size.

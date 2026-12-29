# How far a thing is drawn out as it moves

The owner, 2026-12-24, after the birds' take-off (`scenes/flush.ts`): "closer but a bit too dramatic. Maybe tone it down a bit, but also makes me realize how jerky the other bird animations are. It would be cool if every animation had some degree of this surreal
deformation/smearing, depending on the action itself. We also shouldn't overdo it." The work was then handed to the sprite artist's session. Earlier words that still hold: the trail goes "somewhat proportional to animal speed"; "the animations must flow perfectly"; things must have weight; feeding must not be
"a perfectly smooth motion like a toy".

**The rule: it goes by how sudden the act is, not by the kind of animal.** What moves fast against the size of its own body is drawn out; what is still is whole. (The figures are a starting point; the owner has not said yes to them.)

| Act | How long the stroke is | Where | How it ends |
| --- | --- | --- | --- |
| Standing, chewing, lying | none | | |
| A head that turns, a peck, a bite | 0.1 to 0.2 of the body | beak, muzzle, crest; along the arc | gone in 2 or 3 frames |
| A step, a short run on the ground | 0.05 to 0.15 | feet, tail, hem | with each step |
| Trot, steady flight | 0.1 to 0.2 | legs, tail, wing tips | stays small as long as it goes on |
| Gallop, flight from someone | 0.25 to 0.4 | flanks, legs, mane | eases as it slows |
| A hard turn, a bank | 0.2 to 0.3 | the outer side only | with the turn |
| A leap, a pounce, a take-off | 1 to 2, for a third of a second | all of it behind the head | whole again within a second |
| Landing, pulling up | 0.2, and pressed together a little | legs, belly; wings forward | whole when it stands |
| Work: an axe, an oar, a pail | 0.3 of the arm's reach | the tool and the hand; the person hardly | at the end of the stroke |

**What makes it good and not a trick.**
- *The head keeps its shape.* One knows the beast by it at every moment.
- *It is the thing itself that stretches.* The stroke begins inside the body, as broad as it is there. A thread that hangs from it looks like a rope.
- *It follows the way just come,* bent as that was. Straight back, it looks like a sticker.
- *In quickly, out slowly:* two frames to grow, four to ten to go. That is also what takes the jerk out of sudden acts: the peck may stay as quick as it is, but the eye is given the arc between its two ends.
- *One act before the next is over:* head, then neck, then back. Where all parts start and stop together it is jerky however smooth each is.
- *Few at a time.* If more than a third of what moves in view is in long strokes, they mean nothing. Far off, none (under some 20 pixels it is only noise).
- *Never when it is slow:* no smear on grazing herds, on people who walk.

**Where it is.** Everything that is drawn by `flowing(..., { pulls: true })` can have it: `wetK` says how far each point is pulled (the bristles, the paint left behind), `late` where it was how long ago. Herds: `PULLED` in `flow.ts`, set in `painted/beasts.ts` by `slow` and `wet` (how fast it goes, m/s) and by `acts` (how quickly a part of it moves by itself, in heights of its own middle a second: a grazing head 0.1 to 0.3, a hen's peck 1.1, a hoe 1.6, a head thrown up 2 to 3.5). By `acts` a neck, an arm, a handle bends into its arc, up to a twentieth of a second late; a head goes as one; one that runs has only the trail of its speed, and its legs hardly any (the marks of the brush lie along the body, and cut a leg into rings); horns and handles (rods without a swing, `beast-kit.ts`) bend and stay thin. Birds in the air: the last line of `pose` in `painted/life.ts`. Ground birds: `painted/groundbirds.ts`, `DRAWN` (1 and 0.5 were too much; 0.3 now), `strokes` and `stroke` for the leap, `pulledBy` for the rest, `after1` on the ground.

**To look at it:** frames one after another, `node frames.mjs scenes/acts.ts DIR 0.7 --n=30` (about 0.4 s a frame at 960 x 540; `--view=wild`, `--view=run`, `--view=others`; `--deform=0 --smear=0` to compare), laid side by side; single moments, `node at.mjs scenes/flush.ts OUT 11.2,11.6 --view=walk-bare --smear=1 --before=6` (seconds, no grass or trees); film: `../../../../render-machine/github/film.sh OUT.mp4 --secs=24 flush:walk`. Judge it in motion: a still shows the stroke, never the jerk.

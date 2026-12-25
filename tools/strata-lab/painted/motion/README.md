# How the three travellers move

Their movement is reckoned, not played. (Until 2026-12-25 they went round in 16 poses, the same at every step and for all three.)

| file | what it is |
|---|---|
| `stride.ts` | `Walker`: a list of footfalls planned a second ahead (which foot, where, from when to when), and `pose(t)`, which says where every joint is at any moment. `Goer`: plans the footfalls along a way for a wished pace: walk, run, stop, turn on the spot, three kinds of leap, run-ups that fit. |
| `skin.ts` | The artist's models (`concept/models/painted-party.ts`, `partyBody`) hung on that skeleton: which point goes with which bones. |
| `../party.ts` | The three: how each of them moves (`MANNERS`), where each belongs, the stones, who waits for whom, where they look, what their hands do. |
| `../beasts.ts` | Draws them: the card moves the points by the bones (`hung` in its shader). |
| `check.ts` | By numbers, in seconds: `npx tsx motion/check.ts`. Feet that slide, knees, what jerks, and whether anything changes after it has begun. |
| `view.ts`, `view.mjs` | A look at them by themselves, without the world, in seconds: `node motion/view.mjs OUT.png --js=FILE.js --strip=12 --cols=12`. |

`walk.mjs leaps` (with `LANDS=new` for the new countries) takes them over the day's stones at every pace and through every change of pace: does each foot come down on a stone, do they keep off each other?

Rules that keep it natural:

- **A foot on the ground does not move.** It rolls over the heel, lies flat, and rolls over the ball. Everything else gives way to that.
- **In the air nothing holds the body.** It flies as whatever is thrown does; how high follows from how far and how fast.
- **Nothing changes after it has begun.** `Goer.plan(t)` settles everything up to `t`; the picture asks for now and for a moment ago.
- **No two steps are the same:** length, time, width and swing differ a little at each, and by who it is.
- Lengths are those of a body 1.75 m tall; `size` says how large it is in the world. Larger bodies move more slowly, by the root of their size.

For a new gesture: an arm is four angles (swing ahead, out to the side, bend of the elbow, forearm inward); see `SHADE` and `HIP` in `party.ts`.

# How the three travellers move

They move as recordings of real people do, put together step by step, and wear cloaks that are reckoned as cloth. (Until 2026-12-25 they went round in 16 poses; for a day every joint was reckoned by formula, and "looked like marionettes".)

| file | what it is |
|---|---|
| `people/` | The recordings. `rig.py` brings them on to our travellers' bones and sets right what is wrong with all of them (crouching, arms held off, leaning on the toes), `make.py` says which there are and packs them into `people.bin`, `scan.py` measures every stride and leap of all 836, to choose from. |
| `people.ts` | Takes each apart into where the body goes and what it does on the way there. |
| `body.ts` | `Walker`: the planned footfalls, the even way of the body between them, and the chain of recorded steps laid on to it; `pose(t)` says where every joint is at any moment. |
| `goer.ts` | `Goer`: chooses the recorded steps along a way for a wished pace, some steps ahead: walk, run, set off, stop, turn, run up and leap. |
| `cloth.ts` | `Cloth`: a cloak as a net of threads with weight, wind, and the body under it. The cut is the artist's (`concept/models/cloaks.ts`). |
| `skin.ts` | The artist's models (`concept/models/travellers.ts`) hung on the skeleton: which point goes with which bones. |
| `stride.ts` | The body's measures, and what a pose and a gap are. |
| `../party.ts` | The three: where each belongs, the stones, who waits for whom, where they look. |
| `../beasts.ts` | Draws them: the card moves the points by the bones (`hung` in its shader) and by the cloak's net (`clothed`). |
| `check.ts` | By numbers, in seconds: `npx tsx motion/check.ts [a word of its name]`. Feet that slide, how hard any joint is pulled (more than some 700 m/s² is a jump; `SAY=700` says when and in which step), whether anything changes after it has begun. |
| `norm.ts`, `adult.ts` | `npx tsx motion/norm.ts`: every stride they take, as they are put together, beside what is measured on adults who walk and run (knee and thigh, every 5 % of a stride). **Run it after any change to `rig.py`, `body.ts` or `goer.ts`.** |
| `hops.ts` | `npx tsx motion/hops.ts`: does anybody ever hop by some millimetres from one moment to the next, above all while they stop, stand, turn and set off? |
| `bare.ts`, `looks/` | Bare figures, to look at the movement alone, and somebody moved only by the published measurements beside them. |
| `view.ts`, `view.mjs` | A look at them by themselves, without the world, in seconds: `node motion/view.mjs OUT.png --js=FILE.js --strip=12 --cols=12`. |

`walk.mjs leaps` (with `LANDS=new` for the new countries) takes them over the day's stones at every pace and through every change of pace: does each foot come down on a stone, do they keep off each other?

Where the recordings come from: the motion capture database of Carnegie Mellon University (mocap.cs.cmu.edu), which "may be copied, modified, or redistributed without explicit permission", as Google DeepMind's dm_control hands it on (`rig.py` says how and from where). To choose others: fetch that file (477 MB), change the list in `make.py`, run it.

What was learned:

- **Look at the numbers before the picture.** The recordings' names were off by one after the head, and collar bones moved as upper arms; and their way was 17 % too short for their legs. Both showed at once in elbows that never bent more than 35 degrees and in jumps that fell with 8.4 m/s² instead of 9.8.
- **Bent knees read as a robot at once** (the owner, 2026-12-26). The fitted recordings crouch by some 13 degrees, all of them; a few millimetres of height at the hips are ten degrees at the knee. Hold them against the measurements, not against each other.
- **Who leaps in a recording matters:** those of a dancer and an acrobat fling their limbs about; a grown man out of a brisk walk does not.
- **From one recording to another only in step,** at a footfall, over a whole step, and only between moments that are alike in how the body stands and in how it moves. `People` reckons once how unlike each footfall is to each other.
- **A foot on the ground does not move;** between two places the leg goes with the body, not from place to place, or a longer step tears it out behind.
- **Who flies longer than the recording did falls as things fall,** and who hurries flies lower.
- **Nothing changes after it has begun.** `Goer.plan(t)` settles everything up to `t`; the picture asks for now and for a moment ago.
- Lengths are those of a body 1.75 m tall; `size` says how large it is in the world. Larger bodies move more slowly, by the root of their size.

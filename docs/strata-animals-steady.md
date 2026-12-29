# The animals' day should not turn over when a stone is moved

*A proposal, 2026-12-29, by the lands' session; not built. For whoever keeps the animals (`painted/wild/`) and for the speed programmer to say yes, no or how else.*

**The fault.** A rock of 200 m, put 100 to 300 m beside the road, and nothing else changed: of the day's 105 to 128 planned scenes 1 to 7% are still the same (same scene, same animals, within 60 m), and those *before* the rock change as much as those after it. So no picture taken before a change to the land can be compared with one after it.

**The cause.** One row of chances for the whole day (`dice` in `day.ts`, a second one in `scout.ts`). Whoever asks once more or once less than before moves the row on for all who come after. It is not that the animals meet each other.

**The proposal.** Nobody shares a row. Each asker begins its own, from the day and from who asks:
1. **A place in the land, not a number in the list.** Groups are settled at fixed marks along the road (every 220 m, moved a little by chance) and in fixed squares off it. The group's name is that mark's.
2. **A group's chances hang on its name and the minute.** Not on how often it has asked before: so whoever was put out by a neighbour is back in its own day as soon as it does the same thing again.
3. **The scout's hang on the meeting** (what, who, which minute), and those of the small scenes that fill gaps on the group and the metre.

**Tried in a copy** (`strata-animals-steady.patch`, some fifteen lines; to look at, not to merge):

| What was changed | Scenes kept, today | Scenes kept, with this |
| --- | --- | --- |
| A rock of 200 m at 2, 10, 20, 30 or 40 km, 29 December | 1 to 7% | 89 to 100% |
| The same, 4 January | 2 to 5% | 88 to 100% |
| The high pass of 4 January made anew: before the pass / in it and 6 km on / after | 2 of 70 / 1 of 27 / 1 of 31 | 68 of 68 / 20 of 28 / 30 of 30 |

**What it does not do.** A land that becomes longer moves the hour at which one is anywhere after it; the road and its hours were held still in the trial, so this is not measured. Cure, if it is needed: marks counted from each land's beginning, and minutes counted from when we come by. The weather still has one row. The scout takes the best first and allows no scene twice near another, so one change can still push a neighbour out (that is the few per cent).

**What it costs.** Every day's animals change once, so it wants a quiet moment: right after a batch, with the animals' checks run anew (`wild/check.ts`, `tester/alive.js`). It takes no longer (1.1 to 1.5 s for the life and 0.7 to 0.8 s for the scout, as before). The two days looked at (30 and 31 December) are about as lively: 105 and 113 scenes for 108 and 99, 5 and 6 great ones for 7 and 6; hunts on 30 December fewer (230 tried for 299), on the 31st as many. Two days say little; by eye nobody has seen any.

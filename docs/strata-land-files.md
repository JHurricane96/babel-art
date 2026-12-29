# The opening view's land, made beforehand

A proposal (2026-12-29), nothing of it built. The owner decides.

**Why.** On the owner's phone the page is ready after 33 s (28 December); 27 of them pass until the land stands.
Its seven workers are busy to the end, and small savings are used up (`tools/strata-lab/vista/BUGS.md`, "Slow on
the phone"). What is left is to make land beforehand and send it, as the day's world already is (`worlds.mjs`, 0.4 MB).

**What.** The page always opens at the day's best view, which is known beforehand. So all the land round that one
view (2 km each way in full, 16 km each way coarser, the whole world coarsest) becomes files beside the day's world.

| | now | A: middle and far land, for the whole day | **B: all the land of the opening view** |
|---|---|---|---|
| The land's work left for the phone | all | 65% | 13% |
| The land stands sooner, trial in software (3 workers): 27 / 29 December | | 2.3 s / 2.0 s | **4.9 s / 4.7 s** |
| On the owner's phone, worked out from that | ready after 33 s | about 6 s sooner | **about 15 s sooner, less what the download holds up** |
| To download when the page opens | 0.4 MB | about 12 MB | **about 20 MB** |
| On the public page, for each day | 0.4 MB | 25 to 30 MB | **about 20 MB** |
| After a jump to another place | made there, as now | sooner, too | made there, as now |

(Three runs each way on each day. One of A's on the 27th was disturbed, everything in it slower, and is left out; with it A gains 1.2 s there.)

The way to the phone's figure: the time saved in the trial was the work saved, shared among the workers (A: 2.0 s
expected, 2.1 measured; B: 5.1 and 4.8). The phone spent 126 s of work on the land, shared by seven. It has not been measured there.

**Recommended: B, for a few days at a time** (yesterday to three days ahead: some 100 MB). For the sixteen days that
lie there now it would be 320 MB. A costs as much and gives less.

**The download.** 20 MB take 3 s at 50 Mbit/s and 8 s at 20. They can come while the phone does its other work, but on a
slow line they would eat up the gain. So a part that has not come in time is made on the phone, as now; and on mobile data
20 MB for each new day may not be welcome: there the page could leave it (to be decided). If the files have to be sent as
text, as on the phone test page, they are a third larger.

**Files that are not there** (another place, another day, a failed download): the phone makes that land itself. Tried:
with every file missing the page was ready as soon as without the files (37.5 to 39.3 s against 37.5 to 39.0).

**The same picture.** All but the heights is sent exactly. Heights are rounded, and by how much decides the size (27 December, phone size; of each picture's points):

| Steps of height | Files of B | Off by more than 2 of 255, fjord / canyon | By more than 24 |
|---|---|---|---|
| 1.6 cm | 15 MB | 1.7% / 5.5% | 0.02% / 0.03% |
| **1 mm** | **19 MB** | **0.14% / 0.29%** | **0.002% / 0.002%** |
| 0.25 mm | 21 MB | 0.03% / 0.06% | none |

So 1 mm. It is not the same to the bit. Land made on the phone would be rounded alike, so that it does not matter where it was made.
Before it goes out: the usual checks, and the owner's eye.

**What it takes.** Some 20 s of one thread for each day when the worlds are made; and after any change to the land the files
are made anew, as the worlds are now. A worker opens a part in 0.05 to 0.08 s instead of making it in 0.4.

**What is slow after it.** What is built, trees and animals, the drawing programs: about 18 s would be left on the phone.
What is built and the trees of the opening view could be sent in the same way later.

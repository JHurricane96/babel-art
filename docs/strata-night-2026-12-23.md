# The night of 2026-12-23: what is new, to pick from

All of it is on the branch `claude/artwork-review-improvements-bkx0ia` and on the
[test page](https://claude.ai/artifact/NLPzGt9cVUFVhs5qFuLkyc), and none of it in `main` or on the regular preview.
**"Show me"** on the test page goes to any of it; the switches beside it turn it on and off where you stand.

To leave something out no commit has to be undone: its switch is set to off for good (one line each in
`tools/strata-lab/painted/main.ts`), or its line is taken from a table. Say which, and that is what goes into the one pull request.

| What | Switch | Taken out by |
| --- | --- | --- |
| **Animals in herds**: elephants, giraffes, bison, horses, camels, deer, caribou, gazelles, ibex, bears, wolves, foxes, hares, boar, herons, flamingos, each in its country | Animals and people | the switch, or a kind's line in `herds.ts` |
| **People**: travellers on the way, a party that stands and looks out, villagers at work | Animals and people | the same |
| **Villages for every climate**, ruins, shrines, standing stones, cairns, walled fields, windmills and water mills that turn, boats, jetties | Houses, floating rocks | the switch, or a line in `sites.ts` |
| **Bridges** where the walk goes over a stream | Houses, floating rocks | the switch |
| **Kept animals**: sheep, cows, goats, hens, donkeys | Animals and people, and Houses | `flocks` in `sites.ts` |
| **Floating rocks**, none to five a day | Houses, floating rocks | their chance in `sites.ts` (0.035) |
| **A light for each climate** | Light by country | the switch |
| **Snow, dust, seeds, fireflies, rain** in the air | Snow, dust, rain | the switch |
| **A ground of its own** for each of 63 countries | Ground by country | the switch |
| **A sea of cloud** in the low land at dawn | Sea of cloud | the switch |
| Plants of one country: cacti, hoodoos, arches, bamboo, mangroves, kapoks, glacier ice, snowy firs, bluebells, poppies, lilies, lotus... | none | a line in `lands.ts` |
| Autumn woods, by whole stands | none | a line in `lands.ts` (`TURNED`) |
| The storm, made again: it faces you, frays at its ends, no stripes | none | |
| The day begins where 40 km of the journey pass through the most kinds of country, and the way looks for water | none | `begin` in `survey.ts`; the last number of `refine` in `worker.ts` |
| The head turns toward what there is to see | none | `sights` in `main.ts` |
| Trees near by with leaves, not torn sheets | none | |
| No more double outline in the sky round peaks and crowns | none | `clear` in `main.ts` |

## Faster (six pull requests by the speed session, read and merged into the branch)

Measured on the L4 at 3840x2160, walking 25 s at 6x, always from the same place (20261223, place 4). Another card gives other numbers.

| | before the night | everything new, before the speed work | now |
| --- | --- | --- | --- |
| half the frames take | 9.5 ms | 12.8 ms | 8.4 ms |
| the card's part of that | 7.9 ms | 7.9 ms | 3.6 ms |
| the longest frame | 43 ms, when new land comes in | 43 ms | 24 ms |

- On a wall the scene is drawn as large as the brushwork (1920 across). Side by side at full size I cannot tell it from the old way.
- The last strokes are laid at 2560x1440 there; compared at full size, in the pieces that differ most, I cannot tell.
- New land is made and comes in without long frames, and shrubs no longer vanish for a frame when the origin moves.
- **The mini PC**: not known. A guess from the makers' figures for a Radeon 780M is 25 to 60 ms a frame, where 33 is the target. Only a real one can tell: one press of **Test speed** on it.
- **The phone**: no faster yet, and with more in the scene perhaps slower. The old test compared a cold chip with a warm one, so its "80 ms that nothing explains" cannot be trusted.
  The new **Test speed** asks the right questions; one press on the phone and we know where to cut.

## What it still lacks

- (Three whole days have been walked end to end: the camera never in the land, never a wait for land. By arithmetic, not by eye.)
- No herd, village or bridge has been seen on a phone or on the laptop yet, only on the L4 and in software.
- Large bare slopes with no strokes in them, and the rest in [BUGS.md](../tools/strata-lab/vista/BUGS.md) ("The painted page").
- The look of the artist's new models, and of the sea of cloud, is not passed by the owner.

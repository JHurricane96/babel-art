# The thunderstorm in the page

The owner, 2026-12-25, of the film at the pace in between (`scenes/squall.ts --view=mid`, 104 s): "Yes, build it in". What the film does cannot be copied: there the block of cloud is worked out anew in every frame, on the page's own thread (78 ms of 99). This is how it goes into the page (`painted/`).
Before it: `Thunder` in `painted/air.ts`, a picture on one side of the sky that comes in and out with the hour.

## What has gone wrong before, by the owner's word

Clouds that go in steps. A dark smear instead of a cloud, worse on the phone. White or black flashes of the whole screen. Rain from two sources. Animals that seem to run along with the storm.

## How

1. **The storm has its own clock, in seconds, not in metres.** The hour of the day only says when it may begin. From then on 104 s pass at 1x, 6x and 30x alike; it stands still when the walk does (pause), and each storm of a day comes once. Whoever jumps into its hours finds it under way.
2. **It is placed by us, not by the land.** Its front line is so far ahead of the walker as the clock says. At 30x (42 m/s) a storm fixed in the land would be run through or run away from.
3. **The block of cloud is filled by a worker**, one every second or so, and the picture goes over from one to the next. (Cells are 75 to 100 m, the towers climb 13 m/s: in a second nothing moves by more than a fifth of a cell.)
4. **The sky's picture is drawn in strips**, as before, behind what is shown. New: each keeps how far off the cloud is, so that what is shown can be moved to where the storm is NOW, every frame. Without that it goes in steps: it comes at 57 m/s, over our heads several degrees a second.
5. **The land's shade is reckoned, not looked up.** The ground may read 16 pictures and reads 16 already (`limits`). So the dark is a function of how far a place is ahead of the front line, with a wavering edge.
6. **One rain.** The veil far off is part of the last step (`passes.ts`), the drops near us are `drops()`; both read the same map (`rainOf`). The page's own rain (`motes.ts`) stays silent while this storm is there.
7. **Lightning:** the strokes of the film, never two over the whole picture within a second.
8. **Animals and birds** get told where the dark comes from and run away from it, before the first drop.

## To be measured

Frame times on the desk with and without it, at 1x and 30x; the longest single frame; on a small machine the same with `lite`. Then `limits`, `onward` in the storm at 6x, `jolts`, `looks`, and a film from the page itself.

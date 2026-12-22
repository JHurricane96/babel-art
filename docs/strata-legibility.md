# Strata: making life legible

_Proposal, 2026-12-18. For the owner's choice. Linked from the [roadmap](strata-roadmap.md)._

The owner wants animals as small as rabbits and squirrels clearly visible, and is fine with a less
realistic, more game-like world for it. The deer of F1 were not seen, and the
[mockups](https://claude.ai/artifact/N8rw8Thn9HHF5WbUmTymjh) (fewer sprites, bigger animals, low
close shots, a long lens) did not make them legible. This starts again from first principles.

## What makes a small thing legible

1. **Size.** In this style a creature reads from about 12 to 16 art pixels tall (a body, a head,
   ears or a tail); under 8 it is a speck.
2. **Contrast.** It must stand out from what is around it in value and hue: the most contrasty,
   most saturated thing nearby, with a clear silhouette.
3. **Room.** Empty space round it. A creature among hundreds of shapes its own size is lost even
   when big enough.
4. **Motion.** Something moving is seen first. A still creature needs the other three.
5. **Attention.** The picture leads the eye to it: composition, framing, the camera's choice.

## Why Vista fails all five

| | Now |
| --- | --- |
| Size | Real scale, seen from 120 to 200 m: a rabbit is 1 to 2 px, a deer 6 to 11, a walker 7 to 12. A rabbit reaches 14 px only within 18 m of the camera. |
| Contrast | Animals are drawn in the land's own colours (a brown deer on brown steppe), no outline, no shadow. |
| Room | About 2,600 sprites of 2 to 20 px in an average frame (the clutter check: 41,346 specks in 16 shots), mostly grass tufts, all the same size as an animal. |
| Motion | Herds graze still for minutes; a flight lasts seconds. |
| Attention | The camera knows nothing of animals and looks down the path. |

**Scale is the root.** A whole 980 x 637 frame holds a 20 m tree and a 0.3 m rabbit at their true
ratio only if the rabbit is a few pixels, or the tree is taller than the screen. Every game that
shows small creatures in a big world breaks that ratio, changes the shot, or both.

**And where it is seen.** The picture is 980 x 637 art pixels over the whole wall. On the wall
(if its screens are 1080p, each shows 531 x 299 art pixels) an art pixel is about 3.6 screen
pixels, so on 55-inch screens 14 px is about 3 cm. In the preview on a phone the
whole picture is about 390 points wide, so 14 px is about 6 points. A target has to say which.

## Proposals

### 1. Game scale: a stage and a backdrop

Sizes chosen for reading, not measured: the size range squeezed, small things up and big things
down. Seen from the main view, the walkers about 36 px, a deer 40, a fox 20, a rabbit 14, a squirrel
12, bushes 15 to 40, trees 100 to 250 (not 400 to 900). The camera comes in to about 50 m from the
walkers, so the frame is a stage some 150 m deep where everything lives, with the land beyond as a
backdrop: the far hills, the mountains and the day's places still in view. Ground cover moves into
the ground's texture (grass as a painted surface with a few tufts by design, not thousands);
woods become stands of fewer, bigger trees with clearings. Creatures get what the land does not:
a dark outline, a contact shadow and colours kept for them.

- **Like:** A Short Hike, Alba: A Wildlife Adventure, Dorfromantik, Octopath's overworld.
- **Gains:** everything always legible, at a glance, in every shot; a strong, clean look.
- **Costs:** the sense of true scale (a tree is no longer 20 walkers tall); sizes, densities and
  camera distances re-tuned across the board, with the artist. One to two weeks.

### 2. A documentary camera

The world stays real. The director shoots it like a wildlife film: wide vistas, and between them
shots of 10 to 20 s through a long lens (8 to 20 degrees against today's 60: 3 to 8x larger) of something alive near
the path. The day's life gathers where such shots can be made: a warren on a sunny bank, a herd in
a meadow. A rabbit through a 10-degree lens from 60 m is about 25 px.

- **Like:** a nature documentary; the mockups' long-lens shots.
- **Gains:** keeps the epic real-scale vistas; animals get proper moments.
- **Costs:** legible only in the cutaways, never in the vistas. A lens that changes means a renderer
  rework (culling, sprite sizes, detail levels all assume one lens), and subjects need far bigger
  drawings (blown up today). Two to three weeks; the camera has been the hardest part to get right.

### 3. The wall as a page

Use the four screens as a composition, not one picture: the vista across two or three of them, and
the rest as close shots, a field camera on whatever lives near the party, at a scale where a
rabbit is 20 to 40 px. A comic page, or a nature film's split screen.

- **Like:** a documentary split screen, a field guide beside a landscape.
- **Gains:** vistas and legible life always on the wall together; an identity only an art wall
  has.
- **Costs:** two views drawn each frame (about 1.3x the work on the mini PC); the field camera needs
  a director of its own (what to show, when to cut). The preview shows the same layout. One to two
  weeks after the scale or lens work it rests on.

### 4. Side-on diorama

Back towards the first vision's cross-section: the land seen from the side, the party walking
across the screen at a fixed, legible scale (walkers about 40 px, a rabbit about 14), a foreground
strip where life is, and the land behind in layers of parallax: hills, ranges, the day's places.

- **Like:** Alto's Adventure, Sword & Sworcery, Kingdom.
- **Gains:** the most legible and the most graphic; room underground for caves later.
- **Costs:** the biggest change: a new way of drawing the land, and the perspective views go. Weeks.

### What applies whichever is chosen

- **Life gets the contrast:** outlines, contact shadows and a saturated range kept for creatures
  (and the party); the land's palette a step quieter.
- **Density by design:** open ground where life is, fewer specks everywhere; grass as texture.
- **Motion:** idle movement (ears, tails, hops), and animals that move about more.
- **Attention:** shots composed with life in them, on purpose.

## Recommendation

**1, game scale, as the base**, with the four rules above, and **3, the wall as a page, later** on
top of it. Game scale fixes legibility everywhere and simply. The page gives the vistas their
grandeur back without fighting scale. 2 is the most work for legibility only some of the time. 4 is
a different piece.

## Mockups

Round 2 of the [mockups](https://claude.ai/artifact/N8rw8Thn9HHF5WbUmTymjh) (2026-12-18) shows 1
and 3 on the three scenes: walkers 1.25x, deer 1.6x, rabbits 3x, trees half as tall and under half
as many, grass at 12%, animals outlined, the camera 32 m behind the walkers, 12 m aside and 11 m up;
and the wall's four screens with that view on three and a field camera 22 m from the herd on the
fourth. Rabbits in pairs, true size and game size.

## Next

Stills of 1 (re-scaled, re-densified, outlined, at the main view's 50 m) and a mock page of 3 (a
vista and a field camera side by side on the wall's four screens), on the same three scenes as the
mockups, with a real-scale rabbit and the game-scale one side by side. A day. And the owner to say
where legibility is judged: on the wall from across the room, or in the preview on a phone.

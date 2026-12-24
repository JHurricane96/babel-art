# A thunderstorm that comes, goes over and leaves

`scenes/squall.ts` (34 s; `--view=bare`: sky and land only, quick to draw), `stormbody.ts`. Asked for by the owner on 2026-12-24, of the
storm on the test page: "It covers a part of the sky, the clouds themselves are animated but they're just ripples and don't actually
move, and there's a weird gradient with the white clouds. It looks obviously wrong and it's hard to tell what's happening."

## Why the one on the page looks wrong

- It is a picture on one side of the sky. It keeps its place there, so its clouds can only stir: they never come nearer or go away.
- Where the picture ends it thins out into other clouds, which are painted another way and lit another way. That is the odd gradient.
- One never sees the whole of it (its top, its two ends, the rain under it), so one cannot tell what the grey shape is.

## What this one does

1. **It is seen whole first.** Far off, against blue: towers, a flat top spread wide, a dark foot, rain under it, sky on both sides.
2. **It comes.** All of it goes one way over the land, white clouds and all. It is a thing at a place, so it grows as it nears and
   its foot passes over our heads.
3. **It builds as it comes.** Heaps climb in its towers, swell, and end in the flat top; new ones follow from below. The finer
   heaps climb with them. Nothing ripples in place.
4. **It has a front one can name:** a long low shelf in two lips. Behind that a dark ceiling, and rain in walls.
5. **Light tells the time.** The land lies in the sun before a dark sky; then the storm's own shadow comes over the fields; under it
   the light is low and grey; then sun comes in from behind it, and the land shines while the storm stands dark beyond.
6. **It leaves, and one sees it whole again** from its sunlit side, with a bow in its rain, across from the sun.
7. **All clouds are one body in one light.** The small white ones are made as the storm is, so there is no seam between them.

Weather is hurried (what takes twenty minutes takes half a minute); people, horses, grass and rain go at their own pace.

## How it is made

A block of coarse cells (172 x 58 x 116, each 100 m wide and 74 m high) goes with the storm. Every frame some 700 heaps are put into
it, the climbing ones a little higher than before. Then light is let down through it, layer by layer: how much sun and how much sky
gets to each cell. The picture is made by looking through the block, with finer heaps from a small block that repeats. So no look
toward the sun is needed for the large shadows (two short ones for the fine ones), and the shadow on the land is read from the same cells.

`film.light` (new) sets the strength of the sky's light, how the eye adapts, how thick the air is and the colours of sky and air by the second.

## What it would ask of the live page

- **The sky's picture must go all the way round**, not over one side, and be drawn from the block. The walk already draws its storm as
  a picture, a strip a frame; this would be a larger one drawn the same way.
- **The block can be filled slowly**: the heaps and the light change little in a second, so a fill can be spread over many frames, away
  from the drawing. On a phone: a block of half as many cells each way, and one look for fine shadow.
- **The page's other clouds must be put into the same block** while a storm is about, or the seam comes back.
- **Its pace is the owner's to choose.** Over a whole storm of several minutes it moves slowly, as real ones do; hurried as here, it is an event.
- Not measured on a phone or on the laptop yet.

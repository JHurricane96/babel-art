# A thunderstorm that comes, goes over and leaves

`scenes/squall.ts`: `--view=real` (52 s, real time: its rain is 900 m off, comes over the fields and takes the village, the trees and then us) and `--view=pass` (58 s, sped up some
six times: all of it, from the darkening in the west to the light behind it). `-bare`: no grass, people or trees; `-film`: the storm at half the size. `stormbody.ts`.

## What the owner said

- 2026-12-24, of the storm on the test page: "It covers a part of the sky, the clouds themselves are animated but they're just ripples and don't actually move, and
  there's a weird gradient with the white clouds. It looks obviously wrong and it's hard to tell what's happening."
- 2026-12-25, of the first try (one tall storm in a blue sky, 34 s): "it's too fast"; "I don't like the rain coming from the clouds and then the screen filling with different
  rain, it's incoherent. There should be only 1 source of the rain"; "The rain from the clouds as they're approaching doesn't read as rain, it's like a curtain of something";
  "a bit weird that the rest of the sky is so clear and there's one cloud that's bringing the rain"; "Maybe you can have 1 sped up version and one real time version."

## Rules that follow

1. **One rain.** Where it rains, and how hard, is one map that belongs to the storm (`rainOf`). The veil far off, its edge as it comes over the fields and the drops before our
   eyes are all read from it. The first drops one sees are at that edge, not on the screen. All of it is blown by one wind (`FALL`) and is of one grey.
2. **Rain hides.** What says "rain" is that things behind it go: hills, then the mill, the village, single trees, each paler than the one before it. So put things at different distances
   along the way it comes. The veil is worked out along each look, up to what is seen there (`VEIL`, in the last step of a frame, which knows how far off everything is).
3. **Far rain is one shower that leans.** Tried and wrong, in this order: upright stripes all over the sky (a curtain); an even grey (no rain at all); five upright strips that ended
   behind the hills. Of the last the owner said, 2026-12-25: "I'm confused by what the curtains are. Are they rain?" What says rain without a word:
   - **It leans, all of it by the same wind.** A drop that comes down here was farther to windward up there, so the edges of the shower, all that is in it and the drops before our eyes have one slant (`FALL`, some 23 degrees).
     Take care with the sign: for two tries the far rain stood upright or leaned against the near.
   - **One great shower** (2 km wide), its edge not far to one side of us, so that there is bright sky beside it all the while (`TRAILS`). Not several of a size.
   - **It hides the land.** It comes down on this side of the hills, and what is behind it goes. It stands in its own spray, and it frays into threads at its edge.
   - **Short broken strokes, faint,** along its slant, where it is far (some 600 m and more); between there and 100 m next to none; then drops; then small crowns where they hit (`splashes`).
   Begin with it 800 m away, not 300: from nearer it fills the sky from the first moment and nothing is seen to come.
4. **The sky is full of weather.** The storm is the dark part of a cloudy day: heaps that grow and close up toward it, a high sheet over everything, a line of towers
   that goes on to both sides, torn cloud behind it. All of it is one body in one light and goes one way.
5. **At its own pace.** 22 m/s in real time, as a fast one does. Sped up, not over some 110 m/s: faster, and its foot rushes over one's head.
6. **The wind runs ahead** of the rain: grass lies down, cloaks fly, birds and horses go before it.

## How it is made

A block of coarse cells (172 x 58 x 116, each 100 m wide and 74 m high) goes with the storm. Every frame its heaps are put into it, the climbing ones a little higher than before.
Then light is let down through it, layer by layer: how much sun and how much sky gets to each cell. The picture is made by looking through the block, with finer heaps from a small block
that repeats. So no look toward the sun is needed for the large shadows, and the shadow on the land is read from the same cells. The high sheet is one look at a flat layer.
`film.light` sets sun, sky light, how the eye adapts and the colours of sky and air by the second; `grade.hues` keeps the paint from putting warm and cool patches into grey weather.

## What it would ask of the live page

- **The sky's picture all the way round**, drawn from the block; the page's own clouds put into the same block while there is a storm.
- **The block filled a piece at a time:** in real time it changes very little in a second. On a phone half as many cells each way.
- **The veil** is some 40 looks at a small flat map for each point of the picture, where it rains. At half the size it would do; on a phone, 16 looks.
- **The drops** cost next to nothing.

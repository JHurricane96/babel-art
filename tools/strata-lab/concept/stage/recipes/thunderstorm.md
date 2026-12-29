# A thunderstorm that comes, goes over and leaves

`scenes/squall.ts`: `--view=real` (60 s, real time: the cloud comes over us, a few drops, more, the village goes, it pours) and `--view=pass` (58 s, sped up some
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
3. **Rain has no edge.** Tried, and none of it good: upright stripes all over the sky (a curtain); an even grey that begins at once; five upright strips ("I'm confused by what the curtains are. Are they rain?"); one leaning
   shower with strokes in it ("I don't like the approaching rain, it's just confusing and hard to tell what's going on there"). The owner's own idea, 2026-12-25: "Maybe a larger region raining, irregular rain region, and/or
   gradation of rain at the edges, so it's proper rain in the middle of the desired density but decreases as it approaches the edges." So:
   - One wide region (some 6 km by 2.5 km), of no shape one could name. From its edge it thickens over more than a kilometre: how many drops fall, how many hit the ground and how much of the land is hidden all follow the one map.
   - What comes is therefore not a thing. The cloud comes, the wind, a few drops, more of them; the far land goes pale, then the village; then it pours.
   - From far off it is a haze under the dark cloud, thickest in the middle and thinning to both sides into the light. No strokes and no threads in it. Thinner high up, so that one still sees the shape of the clouds.
   - All of it leans by one wind (`FALL`), the haze's unevenness too. Mind the sign: for two tries the far rain leaned against the near.
   - Single strokes only where a drop can be seen (within some 100 m), and small crowns where they hit (`splashes`).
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

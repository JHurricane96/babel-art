# The rice's edge: where water meets land

The owner, 2026-12-25: "The water doesn't hang off, but this still needs more work. Even with narrower terraces I think we can have water, it just shouldn't float off the edge. … The banks don't look great, I want the transition
between water and land to look nicer. Maybe a bit more of a gradient?"

Drawn in `scenes/rice-edge.ts` (`stand`, `sixty`, `steep`, and `six`: one step from 6 m up, for whoever builds it). The shape is one function there, `field(e, w, c)`: `e` metres in from the outer edge, `w` how deep the whole step is,
`c` metres from a cross bank. It gives the height from the crest, the depth of the water and which part it is. Take it as it is. The cut, to scale: [`rice-edge.svg`](rice-edge.svg).

## From the outer edge inward (metres)

| | flat of the step 9 and more | 6 | 4 | 2 |
| --- | --- | --- | --- | --- |
| rim one walks on, grass | 0.80 | 0.62 | 0.44 | 0.35 |
| slope down to the water, its lower half bare damp earth | 0.70 | 0.53 | 0.36 | 0.28 |
| on under the water until it is deep | 1.40 | 1.03 | 0.64 | 0.45 |
| water's depth | 0.28 | 0.25 | 0.22 | 0.20 |
| shore at the foot of the next bank, all of it | 1.10 | 0.79 | 0.46 | 0.30 |
| open water left | 7.1 | 4.5 | 3.0 | 1.2 |

- **The rim stands 0.15 over the water, everywhere.** So the water of a step is level however its width changes. Its crest is domed by 0.05.
- **Steepness.** Rim to water about 1 in 5 on a wide step, 1 in 2 on the narrowest. The outside about 50 degrees, its upper edge rounded over 0.4.
- **Every step down to 2 m carries water.** Under 2 m: grass.

## The gradient, in this order

Grass; bare earth, light; damp earth, dark, 0.35 wide (0.15 on the narrowest); mud one sees through the water, for about the first 0.5; then the sky's mirror, whole from 1.4 on. The border between grass and earth wavers by some
0.15 (two noises, 0.6 and 0.17 m), the water's edge does not. No white line and no pale band at the edge: that band is what looked wrong.

## What grows

Grass 0.15 to 0.25 high, thick on the rim and longer on the outside; none within 0.35 of the water but for a tuft here and there. A bare trodden line 0.3 wide along about a third of the rim. Flowers in patches 2 to 4 long, every 10 to
15 m. Young rice from where the water is deep: rows 0.35 apart, 0.3 in the row, 0.4 high.

## Cross banks and notches

- **Cross bank:** 0.55 wide on top, both sides down like the rim's inside. One every 25 to 45 m, never one above the other. It should meet the rim in a curve of about 1 m (mine still meets it at a corner).
- **Two fields of one step** may differ by 0.05 to 0.10 in level.
- **Notch:** 0.45 wide, 0.04 below the water, a flat stone as sill. One to a field, away from the one above. Under it, down the bank, a wet dark strip 0.8 wide with a thin run of water.

## For whoever builds it

- Take the edge from the smooth `e`, never from where two meshes cut each other: my own first picture had teeth from that. The water's mesh runs on under the rim and into the next bank, where the land hides it, and ends only at the
  outer edge, under the crest.
- What is smaller than the land's 2 m grid (all of the above) is a strip along the line where a step ends, or done in the land's colour and height by pixel.
- Each water has its own level, so one mirror is true for one of them only. Looking the mirror up along the reflected ray instead of at the water's own place (`water.mirrors` on the stage) is right for whatever stands far off.

// The sand that the wind takes along over the dunes, on the ground itself: the ground's own paint (ground.ts) asks here how much of it goes over a point.
// The owner, 2026-12-28, of the ribbons that lay a hand above the sand (drift.ts, until then): "They still look a bit floaty. I get the impression they start and end nowhere". They did: each was a piece of its own, some 24 m long,
// that faded in and out on bare sand; and they went with the wind of the hour, which stood at any angle to the dunes and to the ripples.
// Grains hop low, most of them under a hand high: seen from a man's height it is the sand's own surface that slides. So here it is the surface. The streams are the lines along which a field of noise, drawn out along the wind, has one
// value: such lines never end, they part and join again. They cross the ripples and hide them, climb the long side of a dune, and leave it at its crest, where what they carry blows off (drift.ts) and falls on the sheltered side, which has none.

/** The wind that made the dunes (regions.ts, `dunes`; the ripples in ground.ts lie across it): which way it goes in the scene (x, z). The sand goes with it, not with the wind of the hour. */
export const DUNE_WIND = [0.82109, -0.57076];
/** The streams' sizes: near by, further off, far off (each so many times the first); and how fast each goes (m/s). */
export const SIZES = [1, 3, 9],
  SPEEDS = [5.2, 9, 16];
/** After so many metres (times the size) the noise comes round again, for all its lengths and speeds below. */
export const ROUND = 4096;
export const SAND = { /** How much of it goes, 0 to 1; and how far each size has gone (m). */ sandy: { value: [0, 0, 0, 0] } };
export const STREAMS = `uniform float sandy[4]; // (vn3 and windT: wind.ts, GUST)
const vec2 duneWind = vec2(${DUNE_WIND[0]}, ${-DUNE_WIND[1]}); // (x, and north)
/** The streams of one size: how much sand goes over a point (0 to 1). w: where, in the world; s: the size; g: how far they have gone, in sizes; px: how much ground a point of the picture covers across them, in sizes; fine: whether the threads in them are drawn. */
float streamsOf(vec2 w, float s, float g, float px, float fine) {
  float al = dot(w, duneWind) / s, ac = dot(w, vec2(-duneWind.y, duneWind.x)) / s;
  // the bends lie in the land and shift slowly; what goes along them snakes
  // (the nearest less than half as much: they swerved by up to 45 degrees, and from close by such a bend stood there as a pale hook)
  ac += (s < 2.0 ? 0.4 : 1.0) * (7.0 * (vn3(vec3((al - 0.25 * g) / 16.0, ac / 34.0, 61.0 + 0.03 * windT)) - 0.5) + 2.5 * (vn3(vec3((al - 0.5 * g) / 8.0, ac / 9.0, 67.0 + 0.07 * windT)) - 0.5));
  // the lines where a noise has one value: they go on, part and join. Strongest in their middle, and thin away to the sides; broad ones, and finer ones among them.
  // (no two alike: each swells to a soft veil and thins out again on its way, and the thinner the fainter. All of one width they lay there like ruled lines; thin and bright, like strings)
  float wide = smoothstep(0.25, 0.8, vn3(vec3((al - 0.8 * g) / 12.0, ac / 3.1, 87.0 + 0.04 * windT)));
  float a = abs(vn3(vec3((al - g) / 16.0, ac / 1.7, 81.0 + 0.05 * windT)) - 0.5) / (0.08 + 0.15 * wide + 0.07 * fine + 0.2 * px), b = abs(vn3(vec3((al - 1.25 * g) / 8.0, ac / 0.55, 91.0 + 0.09 * windT)) - 0.5) / (0.1 + 0.3 * px);
  a = max(0.0, 1.0 - a); b = max(0.0, 1.0 - b) * (1.0 - smoothstep(0.2, 0.6, px));
  // (puffs run along them: by these one sees it go. Close by, the finer ones go only within the broad: alone, such a line was seen to turn back on itself, a pale hairpin on bare sand)
  float puff = vn3(vec3((al - 1.25 * g) / 4.0, ac / 2.3, 97.0)), k = a * (0.3 + 0.45 * wide) * (0.1 + 1.3 * puff * puff + 0.15 * puff) + 0.5 * b * ((0.05 + 0.3 * puff * puff) * (1.0 - fine) + a * (0.3 + 0.5 * wide));
  // (and close by, threads in them, while they are broader than a point of the picture)
  if (fine > 0.0) k *= 1.0 + fine * 1.7 * (vn3(vec3((al - 1.25 * g) / 2.0, ac / 0.13, 101.0)) - 0.5) * (1.0 - smoothstep(0.03, 0.09, px));
  // (where a point of the picture covers whole streams, what is left of them is their mean: no glitter)
  return mix(max(k, 0.0), 0.1, smoothstep(0.4, 1.4, px));
}
/** More of it here, less there, and never none: whole fields of it come over with a gust. (0 to 1) */
float fieldAt(vec2 w) { return 0.1 + 0.9 * smoothstep(0.4, 0.76, vn3(vec3((dot(w, duneWind) - sandy[1]) / 64.0, dot(w, vec2(-duneWind.y, duneWind.x)) / 38.0, 71.0 + 0.02 * windT))); }
/** All of it: how much sand goes over a point of the ground, and how windy it is there (it is a little darker between the streams, where what lies loose has been blown off). w: where, in the world (x, and north); nh: which way the ground falls; px: how much of it a point of the picture covers, across the wind (m); far: how far off it is; low: how flat one looks along it (0 to 1). */
vec2 streamsAt(vec2 w, vec2 nh, float px, float far, float low) {
  if (sandy[0] < 0.004) return vec2(0.0);
  float l = far < 200.0 ? smoothstep(34.0, 80.0, far) : 1.0 + smoothstep(200.0, 420.0, far), k = 0.0;
  if (l < 1.0) k += (1.0 - l) * streamsOf(w, ${SIZES[0]}.0, sandy[1] / ${SIZES[0]}.0, px / ${SIZES[0]}.0, 1.0 - smoothstep(7.0, 22.0, far));
  if (l > 0.0 && l < 2.0) k += (1.0 - abs(l - 1.0)) * streamsOf(w, ${SIZES[1]}.0, sandy[2] / ${SIZES[1]}.0, px / ${SIZES[1]}.0, 0.0);
  if (l > 1.0) k += (l - 1.0) * streamsOf(w, ${SIZES[2]}.0, sandy[3] / ${SIZES[2]}.0, px / ${SIZES[2]}.0, 0.0);
  // up the long side it gathers toward the crest; the sheltered side has none
  float lee = dot(nh, duneWind), field = fieldAt(w) * (1.0 - smoothstep(0.03, 0.2, lee)) * (0.8 + 0.45 * smoothstep(0.0, -0.22, lee));
  // (looked along, there is more of it between the eye and the ground. The least of it is not seen: it lay between the streams as a pale wash)
  return vec2(1.0 - exp(-1.15 * max(0.0, 2.7 * k * field * sandy[0] * (1.15 + 0.35 * low) - 0.07)), min(1.0, field * sandy[0])) * (1.0 - smoothstep(1500.0, 3200.0, far));
}`;

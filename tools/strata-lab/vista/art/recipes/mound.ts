// Heather, painted pixel by pixel.
//
// (Moss and the cushion plant were tried here too, as domes with a velvet stipple and with packed
// rosettes. Two blind reviewers scored both under the bough-painted ones they were to replace:
// "hills at the wrong scale", "cobblestones", "confetti". They are back on the trees' painter;
// see STYLE.md, Tried and dropped.)
//
// (Heather was first drawn with the trees' painter, as small crowns of boughs. Every reviewer read
// that as fat tubes in one mauve: a heap of cords. Here it is tufts of upright shoots.)
//
//   form     A mound is two or three low domes run together, the smaller in front. A dome meets
//            the ground at a slope, not upright, and is shaded as one form under the one light.
//   heather  Upright shoots, green below and in flower above, so its top is a haze of flower and
//            its outline is bristles. Two materials: the shoots' leaves keep their own dark green,
//            and the flower takes the colour Vista gives that plant (in bloom, rusty or dark).
//
// Sizes are in design pixels of H / 128.
import { M } from "../../../../../engine/strata/world";
import type { Img } from "../../draw";
import { rng } from "../kit";
import { rampHex } from "../palette";
import { Pic } from "./succulent";

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const SUN = (() => {
  const v = [-0.45, 0.75, 0.48], // x right, y UP, z toward the viewer
    l = Math.hypot(v[0], v[1], v[2]);
  return [v[0] / l, v[1] / l, v[2] / l];
})();
const h2 = (x: number, y: number, s: number) => {
  let n = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1274126177)) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  n = Math.imul(n ^ (n >>> 15), 2246822519);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};
const smooth = (t: number) => t * t * (3 - 2 * t);
/** Smooth noise over the picture, 0..1. */
function noise(x: number, y: number, s: number) {
  const xi = Math.floor(x),
    yi = Math.floor(y),
    u = smooth(x - xi),
    v = smooth(y - yi),
    a = h2(xi, yi, s),
    b = h2(xi + 1, yi, s),
    c = h2(xi, yi + 1, s),
    d = h2(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

/** One dome of a mound: its middle, half width and height; `z` orders them (the larger number in front). */
interface Dome {
  cx: number;
  a: number;
  h: number;
  z: number;
  skew?: number; // its top stands off its middle, -0.3 .. 0.3
  lump?: number; // how uneven its top is, 0 .. 0.3
  s?: number; // its own number, for its unevenness
}
/** How high a dome stands at x. It comes down to the ground at a slope; its top is off its middle
 * and uneven (a ruled arc is a gumdrop). */
const topAt = (d: Dome, x: number) => {
  const t0 = (x - d.cx) / d.a;
  if (t0 <= -1 || t0 >= 1) return 0;
  const t = t0 - (d.skew ?? 0) * (1 - t0 * t0),
    bell = Math.pow(Math.cos((Math.abs(t) * Math.PI) / 2), 0.85);
  return d.h * bell * (1 - (d.lump ?? 0) * (1 - bell * 0.5) * 2 * noise((x / d.a) * 3.1 + 17 * (d.s ?? 0), 0.5, 77 + (d.s ?? 0)));
};
/** Where on a mound a pixel is: which dome is in front there, and how its surface faces. */
interface Hit {
  d: Dome;
  t: number; // across the dome, -1 .. 1
  v: number; // up the dome, 0 at the ground .. 1 at its top edge
  n: [number, number, number];
  lum: number;
}
function hitAt(domes: Dome[], x: number, up: number, out: Hit) {
  let best: Dome | undefined;
  for (const d of domes) if (up <= topAt(d, x) && (!best || d.z > best.z)) best = d;
  if (!best) return false;
  const t0 = (x - best.cx) / best.a,
    t = t0 - (best.skew ?? 0) * (1 - t0 * t0),
    v = clamp(up / Math.max(1e-6, topAt(best, x))),
    // (Seen from the side: its top edge faces the sky, its ends face sideways, its middle faces us.)
    nx = t * 0.95,
    ny = Math.pow(v, 1.6) * 0.95,
    nz = Math.sqrt(Math.max(0.04, 1 - nx * nx - ny * ny)),
    l = (nx * SUN[0] + ny * SUN[1] + nz * SUN[2]) / Math.hypot(nx, ny, nz);
  out.d = best;
  out.t = t;
  out.v = v;
  out.n = [nx, ny, nz];
  // In the light, or turned from it with some thrown back.
  out.lum = l > 0 ? 0.3 + 0.7 * l : 0.3 + 0.12 * l;
  return true;
}
const newHit = (): Hit => ({ d: undefined as unknown as Dome, t: 0, v: 0, n: [0, 0, 1], lum: 0 });

/** Heather: a low bristling mat of two or three mounds, of upright shoots, green below and in
 * flower above. */
export function heather(H: number, seed: number): Img {
  const R = rng(seed * 67 + 9),
    u = H / 128,
    domes: Dome[] = [],
    side = R() < 0.5 ? -1 : 1,
    a0 = H * (0.85 + 0.2 * R());
  domes.push({ cx: -side * a0 * 0.2, a: a0, h: H * 0.78, z: 0, skew: (R() - 0.5) * 0.5, lump: 0.2, s: 1 });
  domes.push({ cx: side * a0 * (0.62 + 0.2 * R()), a: a0 * (0.6 + 0.15 * R()), h: H * (0.46 + 0.16 * R()), z: 1, skew: (R() - 0.5) * 0.5, lump: 0.22, s: 2 });
  if (R() < 0.65) domes.push({ cx: -side * a0 * (0.85 + 0.15 * R()), a: a0 * (0.42 + 0.14 * R()), h: H * (0.28 + 0.14 * R()), z: 2, skew: (R() - 0.5) * 0.5, lump: 0.22, s: 3 });
  const x0 = Math.floor(Math.min(...domes.map((d) => d.cx - d.a))) - Math.ceil(10 * u),
    x1 = Math.ceil(Math.max(...domes.map((d) => d.cx + d.a))) + Math.ceil(10 * u),
    W = x1 - x0 + 1,
    p = new Pic(W, H + 8, -x0, H + 7),
    hit = newHit(),
    LEAFY = M.GRASS; // the shoots' own leaves (their colour is the drawing's, whatever the plant's flower)
  // Under the shoots, the dark inside of the mat, so no daylight shows through it.
  for (let x = x0; x <= x1; x++)
    for (let up = 0.5; up < H; up++) {
      if (!hitAt(domes, x, up + 6.5 * u, hit)) continue;
      // (Dark, not black: stems and old leaf in shade, a little lighter where the mound is lit.)
      p.set(x, -Math.floor(up), LEAFY, (hit.lum > 0.55 ? 3 : 2) - (h2(x, Math.floor(up), seed) < 0.3 ? 1 : 0));
    }
  // The shoots, in tufts, those at the back first. Each stands nearly upright, leaning out a
  // little toward the mound's ends and its tuft's sides; its lower part is leaf, its upper part a
  // spike of small bells, coming to a point.
  const shoots: { x: number; up: number; len: number; lean: number; lum: number; bloom: number; back: number }[] = [];
  for (const d of domes) {
    const n = Math.round((d.a * d.h * 0.019) / (u * u));
    for (let k = 0; k < n; k++) {
      const tx = d.cx + (R() * 2 - 1) * d.a * 0.97,
        top = topAt(d, tx);
      if (top < 3 * u) continue;
      const v = Math.pow(R(), 0.7),
        tup = top * v;
      if (!hitAt(domes, tx, tup, hit) || hit.d !== d) continue;
      const lum = hit.lum + (R() - 0.5) * 0.42,
        lean0 = hit.t * 0.5 + (R() - 0.5) * 0.2,
        tall = (15 + 10 * R()) * u * (0.65 + 0.35 * v);
      for (let j = 0, m = 5 + Math.floor(R() * 5); j < m; j++) {
        const f = (j + 0.5) / m - 0.5,
          len = tall * (0.7 + 0.5 * R()) * (1 - 0.5 * Math.abs(f));
        shoots.push({ x: tx + f * 9 * u, up: Math.max(0, tup - len * 0.7 + (R() - 0.5) * 3 * u), len, lean: lean0 + f * 0.9 + (R() - 0.5) * 0.12, lum, bloom: 0.2 + 0.3 * v + 0.2 * R(), back: d.z * 1000 - tup + R() });
      }
    }
  }
  shoots.sort((a, b) => a.back - b.back);
  const wide = u >= 0.75;
  for (const s of shoots) {
    const sx = Math.sin(s.lean),
      sy = Math.cos(s.lean),
      base = 1.5 + 3.5 * s.lum;
    for (let q = 0; q <= s.len; q++) {
      const f = q / s.len,
        x = Math.round(s.x + sx * q),
        y = -(s.up + sy * q),
        inBloom = f > 1 - s.bloom,
        m = inBloom ? M.LEAF : LEAFY,
        lo = inBloom ? 2 : 1,
        // (Darker toward its foot, down among the others; its tip in the light.)
        tone = base + (f - 0.55) * 2.2 + (inBloom ? 0.5 : -0.4);
      p.set(x, y, m, clamp(Math.round(tone), lo, 6));
      if (!wide || f > 0.9) continue; // (its last pixels alone: a point)
      // The spike is as wide as its bells: the lit side lighter, the far side darker; a notch
      // every few bells, so its edge is not ruled. Leaves below, a side each in turn.
      if (inBloom) {
        if (Math.floor(q) % 4 !== 3) p.set(x - 1, y, m, clamp(Math.round(tone + 0.9), lo, 6));
        if (Math.floor(q) % 4 !== 1) p.set(x + 1, y, m, clamp(Math.round(tone - 1.1), lo, 6));
      } else if (Math.floor(q) % 2 === 0) {
        const sd = Math.floor(q / 2) % 2 ? 1 : -1;
        p.set(x + sd, y, m, clamp(Math.round(tone + (sd < 0 ? 0.6 : -0.7)), lo, 6));
      }
    }
  }
  return p.img({ [M.LEAF]: rampHex("#7a4a6a"), [LEAFY]: rampHex("#4a5632") }, seed);
}

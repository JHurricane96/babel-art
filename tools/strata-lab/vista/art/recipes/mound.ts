// Low mounds, painted pixel by pixel: moss, a cushion plant, heather.
//
// (They were first drawn with the trees' painter, as small crowns of boughs. Every reviewer read
// that as tubes, cords or noodles, with a dark skirting board where the boughs' shade met the
// ground. A mound is not a crown: it is one surface, and what says which plant it is is the
// grain of that surface.)
//
//   form     A mound is two or three low domes run together, the smaller in front. A dome meets
//            the ground at a slope, not upright, and is shaded as one form under the one light.
//   moss     Velvet: a fine stipple, small swellings, thread-like capsules standing off the top.
//   cushion  Packed rosettes: small cells, each lighter at its middle, drawn in to the dome's
//            edge; flowers sit in some cells, four petals round an eye, in drifts.
//   heather  Upright shoots, green below and in flower above, so its top is a haze of flower and
//            its outline is bristles. Two materials: the shoots' leaves keep their own dark green,
//            and the flower takes the colour Vista gives that plant (in bloom, rusty or dark).
//
// Sizes are in design pixels (H / 64 for moss and the cushion, H / 128 for heather).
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
/** Is another dome in front close by? (Its edge shades the one behind: a crease, not an outline.) */
function crease(domes: Dome[], me: Dome, x: number, up: number, r: number) {
  for (const d of domes) {
    if (d === me || d.z <= me.z) continue;
    if (up <= topAt(d, x - r) + r || up <= topAt(d, x + r) + r) return true;
  }
  return false;
}
const newHit = (): Hit => ({ d: undefined as unknown as Dome, t: 0, v: 0, n: [0, 0, 1], lum: 0 });

/** Moss: a mat of pillows, two broad low ones behind and smaller ones crowding their feet;
 * velvet, with capsules on threads off its top. */
export function moss(H: number, seed: number): Img {
  const R = rng(seed * 53 + 7),
    u = H / 64,
    domes: Dome[] = [],
    side = R() < 0.5 ? -1 : 1,
    a0 = H * (1.2 + 0.3 * R()),
    dome = (cx: number, a: number, h: number): void => void domes.push({ cx, a, h, z: domes.length, skew: (R() - 0.5) * 0.5, lump: 0.1 + 0.12 * R(), s: domes.length + 1 });
  dome(side * H * 0.25 * R(), a0, H * 0.9);
  dome(-side * a0 * (0.7 + 0.2 * R()), a0 * (0.6 + 0.2 * R()), H * (0.5 + 0.2 * R()));
  for (let k = 0, n = 3 + Math.floor(R() * 3); k < n; k++) dome((R() * 2 - 1) * a0 * 1.15, a0 * (0.2 + 0.2 * R()), H * (0.2 + 0.22 * R()));
  const x0 = Math.floor(Math.min(...domes.map((d) => d.cx - d.a))) - 3,
    x1 = Math.ceil(Math.max(...domes.map((d) => d.cx + d.a))) + 3,
    W = x1 - x0 + 1,
    p = new Pic(W, H + 8, -x0, H + 7),
    hit = newHit();
  for (let x = x0; x <= x1; x++)
    for (let up = 0.5; up < H; up++) {
      if (!hitAt(domes, x, up, hit)) continue;
      let tone = 1.6 + 4.2 * hit.lum;
      // Velvet: soft swellings, and over them the tips of the shoots as fine light dots.
      const g = 3 * u,
        sw = noise(x / g + 9, up / g, seed + 1) - noise((x + 1.2 * u) / g + 9, (up - 1.2 * u) / g, seed + 1);
      tone += sw * 2.4 + (h2(x, Math.floor(up), seed + 2) < 0.2 ? 0.9 : h2(x, Math.floor(up), seed + 3) < 0.14 ? -0.8 : 0);
      if (crease(domes, hit.d, x, up, 1.6 * u)) tone -= 1.5;
      // Damp where it meets the ground, in places (all along, it is a skirting board).
      if (up < (0.6 + 2.4 * noise(x / (6 * u), 3, seed + 4)) * u) tone -= 1;
      p.set(x, -Math.floor(up), M.LEAF, clamp(Math.round(tone), 2, 6));
    }
  // Capsules: a few thin threads off the upper surface, each with a bead at its end.
  for (let k = 0, n = 5 + Math.floor(R() * 6); k < n; k++) {
    const d = domes[Math.floor(R() * domes.length)],
      x = Math.round(d.cx + (R() - 0.5) * 1.3 * d.a),
      len = Math.round((3 + 4 * R()) * u),
      lean = R() < 0.5 ? -1 : 1;
    let base = 0;
    for (const q of domes) base = Math.max(base, topAt(q, x));
    if (base < H * 0.2) continue;
    for (let q = 0; q <= len; q++) p.set(x + (q > len * 0.6 ? lean : 0), -Math.floor(base) - q, M.STALK, q === len ? 5 : 3);
  }
  return p.img({ [M.LEAF]: rampHex("#5f8a34"), [M.STALK]: rampHex("#a8703a") }, seed);
}

/** A cushion plant: one tight dome of packed rosettes (sometimes a smaller one against it), with
 * flowers in drifts, most toward the light. */
export function cushion(H: number, seed: number): Img {
  const R = rng(seed * 61 + 3),
    u = H / 64,
    domes: Dome[] = [],
    a0 = H * (1.0 + 0.25 * R()),
    side = R() < 0.5 ? -1 : 1;
  domes.push({ cx: 0, a: a0, h: H * 0.92, z: 0, skew: (R() - 0.5) * 0.4, lump: 0.06 + 0.06 * R(), s: 1 });
  if (R() < 0.6) domes.push({ cx: side * a0 * (0.8 + 0.2 * R()), a: a0 * (0.4 + 0.15 * R()), h: H * (0.36 + 0.2 * R()), z: 1, skew: (R() - 0.5) * 0.4, lump: 0.08, s: 2 });
  const x0 = Math.floor(Math.min(...domes.map((d) => d.cx - d.a))) - 3,
    x1 = Math.ceil(Math.max(...domes.map((d) => d.cx + d.a))) + 3,
    W = x1 - x0 + 1,
    p = new Pic(W, H + 8, -x0, H + 7),
    hit = newHit(),
    cell = 4.6 * u;
  for (let x = x0; x <= x1; x++)
    for (let up = 0.5; up < H; up++) {
      if (!hitAt(domes, x, up, hit)) continue;
      const d = hit.d,
        di = domes.indexOf(d),
        // Rosettes: cells on the dome's own surface, so they draw in toward its edges.
        cu = (Math.asin(clamp(hit.t, -0.999, 0.999)) * d.a) / cell,
        cv = (Math.asin(clamp(hit.v, 0, 0.999)) * d.h * 1.15) / cell;
      let d1 = 9,
        d2 = 9,
        ci = 0,
        cj = 0,
        ox = 0,
        oy = 0;
      for (let j = -1; j <= 1; j++)
        for (let i = -1; i <= 1; i++) {
          // (Rows set off from one another by half a cell, and each rosette well off its place:
          // in a square grid they are bricks.)
          const gj = Math.floor(cv) + j,
            off = gj & 1 ? 0.5 : 0,
            gi = Math.floor(cu - off) + i,
            px = gi + off + 0.1 + 0.8 * h2(gi, gj, seed + 11 + di),
            py = gj + 0.1 + 0.8 * h2(gi, gj, seed + 12 + di),
            q = Math.hypot(cu - px, cv - py);
          if (q < d1) (d2 = d1), (d1 = q), (ci = gi), (cj = gj), (ox = cu - px), (oy = cv - py);
          else if (q < d2) d2 = q;
        }
      let tone = 1.6 + 4.0 * hit.lum + (d1 < 0.28 ? 0.9 : 0) - (d2 - d1 < 0.16 ? 1.1 : 0);
      if (crease(domes, d, x, up, 1.2 * u)) tone -= 1.3;
      if (up < (0.8 + 2.4 * noise(x / (6 * u), 3, seed + 4)) * u) tone -= 1;
      let m: number = M.LEAF;
      // Flowers, in the cells of a drift: four petals round a dark eye, lighter toward the light.
      const drift = noise(ci / 3.2 + 5, cj / 3.2, seed + 21 + di) + 0.16 * hit.n[1] - 0.12 * hit.n[0];
      if (drift > 0.58 && h2(ci, cj, seed + 22 + di) < 0.55 && hit.v > 0.12) {
        const r = Math.hypot(ox, oy),
          ang = Math.atan2(oy, ox) + h2(ci, cj, seed + 23) * 1.5;
        if (r < 0.12) tone = 2;
        else if (r < 0.16 + 0.24 * Math.abs(Math.cos(ang * 2))) (m = M.FLOWER), (tone = 3.4 + 3.0 * hit.lum + (ox - oy < 0 ? 0.6 : -0.6));
      }
      p.set(x, -Math.floor(up), m, clamp(Math.round(tone), 2, 6));
    }
  return p.img({ [M.LEAF]: rampHex("#5f8a34"), [M.FLOWER]: rampHex("#e87aa8") }, seed);
}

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

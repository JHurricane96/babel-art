// Grass and flowers: drawn stroke by stroke at every size (Vista redraws them at each height up to
// 64 px), the same strokes in fractions of the height at every size, at a fixed width in pixels.
// Built for thick cover: a clump is wide and full at its foot (a dark skirt of short blades) so
// clumps set side by side join into a meadow, with longer blades and heads above.
//
// The one light: a blade leaning toward the light (left) is a shade lighter, one leaning away a
// shade darker; blades at the back darker than those in front; tips lighter than roots. The
// direction sets the strokes: A curved, soft, tips lit; B straight and sharp, a dark edge on each
// blade's shadow side; C fine and pale, tips catching the light.
import { M } from "../../../../../engine/strata/world";
import { MatCanvas, type Img } from "../../draw";
import { rng } from "../kit";
import { rampHex } from "../palette";
import { style } from "../style";

interface Blade {
  x: number;
  lean: number;
  len: number;
  curl: number;
  back: boolean;
}

/** A blade from (x0, foot) at `lean` (radians from upright, negative to the left), `len` px long,
 * curling by `curl`, `w` px wide; shaded by the direction. */
function blade(c: MatCanvas, x0: number, lean: number, len: number, curl: number, w: number, m: number, back: boolean, key: string, ink: boolean) {
  // (More steps for a blade that curls hard: its tip must not break off as loose pixels.)
  const n = Math.max(1, Math.ceil(len * 1.4 * (1 + 2 * Math.abs(curl)))),
    toward = lean < -0.08 ? 1 : lean > 0.12 ? -1 : 0;
  let px = NaN,
    py = NaN;
  for (let s = 0; s <= n; s++) {
    const t = s / n,
      a = lean + curl * t * t,
      x = x0 + Math.sin(lean) * len * t + Math.sin(a) * len * t * 0.25 - Math.sin(lean) * len * t * 0.25,
      y = -1 - Math.cos(a * 0.9) * len * t,
      X = Math.round(x),
      Y = Math.round(y);
    if ((X === px && Y === py) || Y > -1) continue;
    px = X;
    py = Y;
    // Tone up the blade: dark at the root, lit at the tip.
    const base = key === "c" ? [3, 3, 4, 5, 6] : key === "b" ? [2, 3, 3, 4, 5] : [2, 3, 4, 4, 5],
      // (A blade leaning from the light is darker toward its root only: a whole dark half is a
      // flat shadow pasted behind the clump.)
      tone = Math.min(6, Math.max(t > 0.2 ? 2 : 1, base[Math.min(4, Math.floor(t * 5))] + (toward > 0 ? 1 : toward < 0 && t < 0.55 ? -1 : 0) - (back && t < 0.7 ? 1 : 0) + (key === "c" && t > 0.85 && toward >= 0 ? 1 : 0))),
      ww = t > 0.75 ? Math.max(1, w - 1) : w;
    for (let k = 0; k < ww; k++) c.set(X + k, Y, m, k === ww - 1 && ww > 1 ? tone - 1 : tone);
    // B: the blade's edge away from the light in ink.
    if (ink && t > 0.1 && t < 0.9) c.set(X + ww, Y, m, 1);
  }
}

/** A grass clump H px tall; `dry`: straw. Seeded per slot. */
export function grass(H: number, seed: number, o: { dry?: boolean; color?: string } = {}): Img {
  const S = style(),
    R = rng(seed * 29 + 3),
    W = Math.ceil(H * 2.2) + 12,
    c = new MatCanvas(W, H + 8, Math.floor(W / 2), H + 4, seed),
    w = H >= 40 ? 2 : 1,
    wide = H * (0.55 + 0.15 * R()) * (S.key === "c" ? 1.1 : 1);
  // Fixed strokes in fractions: the skirt (short, many, at the back), then the long blades.
  const blades: Blade[] = [];
  for (let k = 0; k < 40; k++) {
    const x = (R() * 2 - 1) * wide;
    blades.push({ x, lean: (x / wide) * 0.6 + (R() - 0.5) * 0.8, len: H * (0.22 + 0.22 * R()) * (1 - 0.4 * Math.abs(x / wide)), curl: (R() - 0.5) * 0.6, back: true });
  }
  const long = S.key === "c" ? 22 : S.key === "b" ? 14 : 18;
  for (let k = 0; k < long; k++) {
    const x = (R() * 2 - 1) * wide * 0.7,
      lean = (x / wide) * 0.7 + (R() - 0.5) * 0.5;
    blades.push({ x, lean, len: H * (0.55 + 0.45 * R()), curl: S.key === "b" ? (R() - 0.5) * 0.15 : Math.sign(lean || 1) * (0.3 + 0.5 * R()), back: R() < 0.35 });
  }
  // Back ones first, so the front ones lie over them.
  blades.sort((a, b) => Number(b.back) - Number(a.back));
  for (const b of blades) blade(c, b.x, b.lean, b.len, b.curl, b.back ? (H >= 24 ? 2 : 1) : w, M.GRASS, b.back, S.key, S.key === "b" && !b.back && H >= 16);
  return c.toImg({ [M.GRASS]: rampHex(o.color ?? (o.dry ? "#a6a05a" : "#6f9a3c")) }, 0, 0);
}

/** A flower clump: a skirt of leaves, a few stems, heads lit from the upper left. */
export function flower(H: number, seed: number, o: { bloom?: string } = {}): Img {
  const S = style(),
    R = rng(seed * 31 + 5),
    W = Math.ceil(H * 2) + 12,
    c = new MatCanvas(W, H + 8, Math.floor(W / 2), H + 6, seed),
    wide = H * 0.5;
  // Leaves: short and broad at the foot.
  for (let k = 0; k < 22; k++) {
    const x = (R() * 2 - 1) * wide * 0.8;
    blade(c, x, (x / wide) * 0.9 + (R() - 0.5) * 0.4, H * (0.25 + 0.2 * R()), (R() - 0.5) * 0.8, H >= 24 ? 2 : 1, M.GRASS, k < 11, S.key, false);
  }
  // Heads: radius in px by size (a pixel's change of height never changes a head's size by more
  // than a pixel), stems curving up to them.
  const n = 4 + Math.floor(R() * 4),
    hr = H < 14 ? 0 : H < 22 ? 1 : H < 36 ? 2 : H < 56 ? 3 : 4,
    heads: [number, number, number][] = [];
  for (let k = 0; k < n; k++) {
    const x0 = (R() * 2 - 1) * wide * 0.4,
      top = H * (0.5 + 0.42 * R()) - hr,
      hx = x0 + (R() - 0.5) * H * 0.6,
      steps = Math.ceil(top);
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      c.set(Math.round(x0 + (hx - x0) * t * t), -1 - s, M.GRASS, t < 0.3 ? 2 : 3);
    }
    heads.push([Math.round(hx), Math.round(-1 - top), R()]);
  }
  for (const [hx, hy, turn] of heads)
    for (let y = -hr; y <= hr; y++)
      for (let x = -hr; x <= hr; x++) {
        // (Some heads face the viewer, some are tipped back and seen as an oval.)
        const yy = hr >= 3 ? y / (0.62 + 0.38 * turn) : y,
          d = x * x + yy * yy;
        if (d > hr * hr + hr * 0.8) continue;
        // Lit upper left; a yellow eye in the middle; on bigger heads the rim is rays, every
        // other one missing, so the head is a daisy and not a disc.
        const side = -x - y,
          rim = d > (hr - 1) * (hr - 1) + 0.5,
          eye = hr >= 1 && d <= (hr >= 4 ? 2 : hr >= 3 ? 1 : 0.5);
        // (Eight rays: a notch in the rim between each two.)
        if (hr >= 3 && d > hr * hr * 0.36 && Math.abs(Math.sin(4 * Math.atan2(yy, x) + turn * 0.8)) > 0.75) continue;
        if (eye) c.set(hx + x, hy + y, M.CAP, side >= 0 ? 5 : 3);
        else c.set(hx + x, hy + y, M.FLOWER, S.key === "b" && rim && side < -1 ? 2 : side > 0 ? 6 : side < 0 ? 4 : 5);
      }
  return c.toImg({ [M.GRASS]: rampHex("#6f9a3c"), [M.FLOWER]: rampHex(o.bloom ?? "#f0eef4"), [M.CAP]: rampHex("#e0aa28") }, 0, 0);
}

// ---------- taller grasses and flowers ----------
// The same strokes, with heads. A stroke's width is a whole number of pixels by size; a head's
// size steps by a pixel at a time, so a pixel of height never changes a plant by more than one.
const unit = (H: number) => Math.max(1, Math.round(H / 40));
const canvas = (H: number, seed: number, wide = 2.2) => {
  const W = Math.ceil(H * wide) + 12;
  return new MatCanvas(W, H + 10, Math.floor(W / 2), H + 7, seed);
};
/** A stem from (x0, 0) to (x1, -top), leaning more as it rises; `w` px wide, tone t0 low and t1
 * high, its right edge a tone down. Its points from the foot up. */
function stem(c: MatCanvas, x0: number, x1: number, top: number, w: number, m: number, t0: number, t1: number): [number, number][] {
  const n = Math.max(1, Math.ceil(top)),
    pts: [number, number][] = [];
  let last = Math.round(x0);
  for (let s = 0; s <= n; s++) {
    const t = s / n,
      X = Math.round(x0 + (x1 - x0) * t * t),
      Y = -1 - s;
    // (Where it leans more than a pixel a row, the row runs on to meet the one below: one piece.)
    for (let x = Math.min(X, last + Math.sign(X - last)); x <= Math.max(X, last + Math.sign(X - last)) + w - 1; x++) c.set(x, Y, m, (t < 0.35 ? t0 : t1) - (x === Math.max(X, last + Math.sign(X - last)) + w - 1 && w > 1 ? 1 : 0));
    last = X;
    pts.push([X, Y]);
  }
  return pts;
}
/** Short leaves at the foot, the back half darker. */
function skirt(c: MatCanvas, R: () => number, H: number, wide: number, n: number, len: [number, number], key: string) {
  for (let k = 0; k < n; k++) {
    const x = (R() * 2 - 1) * wide * 0.8;
    blade(c, x, (x / wide) * 0.9 + (R() - 0.5) * 0.4, H * (len[0] + len[1] * R()), (R() - 0.5) * 0.8, H >= 24 ? Math.max(2, unit(H)) : 1, M.GRASS, k < n / 2, key, false);
  }
}
/** A clump of blades from a narrow foot: `back` of them first and darker. */
function clump(c: MatCanvas, R: () => number, H: number, n: number, back: number, wide: number, fan: number, len: [number, number], curl: [number, number], key: string, mid?: () => void) {
  const bs: Blade[] = [];
  for (let k = 0; k < n; k++) {
    const x = (R() * 2 - 1) * wide,
      lean = (x / wide) * fan + (R() - 0.5) * 0.45;
    bs.push({ x, lean, len: H * (len[0] + len[1] * R()) * (1 - 0.22 * Math.min(1, Math.abs(lean))), curl: Math.sign(lean || 1) * (curl[0] + curl[1] * R()), back: k < back });
  }
  bs.sort((a, b) => Number(b.back) - Number(a.back));
  // (Stems go in between the back blades and the front ones: they grow out of the clump.)
  let done = false;
  for (const b of bs) {
    if (!b.back && !done) (done = true), mid?.();
    blade(c, b.x, b.lean, b.len, b.curl, b.back ? (H >= 24 ? Math.max(2, unit(H)) : 1) : H >= 40 ? Math.max(2, unit(H)) : 1, M.GRASS, b.back, key, false);
  }
}
/** A plume: from (x, y) it rises `len` px and nods over toward `dir`, feathered either side of its
 * axis; the side toward the light pale, the other a tone down, its edge ragged. */
function plume(c: MatCanvas, x: number, y: number, len: number, lean: number, dir: number, pw: number, m: number) {
  const n = Math.max(1, Math.ceil(len));
  let fx = x,
    fy = y;
  for (let s = 1; s <= n; s++) {
    const t = s / n,
      a = lean + dir * t * t * 1.5,
      w = Math.round(pw * Math.pow(Math.sin(Math.PI * Math.min(1, 0.08 + t * 0.95)), 0.7));
    fx += Math.sin(a);
    fy -= Math.cos(a);
    for (let j = -w; j <= w; j++) {
      if (w >= 2 && Math.abs(j) === w && (s + j) % 2 === 0) continue;
      c.set(fx + Math.cos(a) * j, fy + Math.sin(a) * j + (j > 0 ? j * 0.35 : 0), m, j * dir < 0 ? 6 : j === 0 ? 5 : 4);
    }
  }
}

/** Tall grass: a fountain of arching blades, and culms above it carrying nodding plumes. */
export function tallgrass(H: number, seed: number): Img {
  const S = style(),
    R = rng(seed * 37 + 11),
    u = unit(H),
    c = canvas(H, seed);
  const plumes: [number, number, number, number, number][] = [];
  clump(c, R, H, 30, 12, H * 0.15, 0.55, [0.4, 0.36], [0.5, 0.9], S.key, () => {
    const n = 3 + Math.floor(R() * 3);
    for (let k = 0; k < n; k++) {
      const x0 = (R() * 2 - 1) * H * 0.06,
        lean = (R() - 0.5) * 0.5,
        top = H * (k === 0 ? 1.0 : 0.68 + 0.28 * R()),
        dir = lean + (R() - 0.5) * 0.2 >= 0 ? 1 : -1,
        pts = stem(c, x0, x0 + lean * top * 0.45, top * 0.72, Math.max(1, u - 1), M.STALK, 2, 4),
        [px, py] = pts[pts.length - 1];
      plumes.push([px, py, top * 0.3, lean * 0.6, dir]);
    }
  });
  for (const [px, py, len, lean, dir] of plumes) plume(c, px, py, len, lean, dir, H * 0.034, M.STALK);
  return c.toImg({ [M.GRASS]: rampHex("#6f9a3c"), [M.STALK]: rampHex("#d8c890") }, 0, 0);
}

/** A sedge: a tussock of stiff narrow blades fanning all round, with small brown spikelets on thin stems among their tips. */
export function sedge(H: number, seed: number): Img {
  const S = style(),
    R = rng(seed * 41 + 13),
    u = unit(H),
    c = canvas(H, seed, 2.4);
  clump(c, R, H, 46, 18, H * 0.16, 0.95, [0.5, 0.45], [0.08, 0.3], S.key);
  const n = 4 + Math.floor(R() * 3),
    sz = H < 20 ? 1 : H < 44 ? 2 : H < 100 ? 3 : 8;
  for (let k = 0; k < n; k++) {
    const lean = k === 0 ? (R() - 0.5) * 0.3 : (R() - 0.5) * 1.3,
      len = H * (k === 0 ? 0.99 : 0.72 + 0.24 * R()),
      x0 = (R() * 2 - 1) * H * 0.05,
      pts = stem(c, x0, x0 + Math.sin(lean) * len, Math.cos(lean) * len - sz, Math.max(1, u - 1), M.GRASS, 2, 4);
    // Two or three spikelets near its top, either side of it.
    for (let j = 0, m = 2 + Math.floor(R() * 2); j < m; j++) {
      // (Each sits on the stem, a little to one side then the other, an oval longer than wide.)
      const [px, py] = pts[Math.max(0, pts.length - 1 - Math.round(j * sz * 1.9))],
        sx = (j % 2 ? -1 : 0) - Math.floor((sz - 1) / 2),
        tall = sz + 1 + (sz > 2 ? 1 : 0);
      for (let y = 0; y < tall; y++)
        for (let x = 0; x < sz; x++) {
          if (sz > 2 && (y === 0 || y === tall - 1) && (x === 0 || x === sz - 1)) continue;
          c.set(px + sx + x, py - tall + y + 1, M.STALK, x === 0 && y <= 1 ? 6 : x === sz - 1 || y === tall - 1 ? 3 : y < tall / 2 ? 5 : 4);
        }
    }
  }
  return c.toImg({ [M.GRASS]: rampHex("#56883a"), [M.STALK]: rampHex("#8a6238") }, 0, 0);
}

/** Reeds: tall straight stems and long blades; on the stems dark cattail heads, each with a thin
 * spike above it, or (`plume`) feathery heads leaning with the wind. */
export function reed(H: number, seed: number, o: { plume?: boolean } = {}): Img {
  const S = style(),
    R = rng(seed * 43 + 17),
    u = unit(H),
    c = canvas(H, seed, 1.8);
  clump(c, R, H, 18, 7, H * 0.13, 0.32, [0.5, 0.4], [0.1, 0.5], S.key);
  const n = 3 + Math.floor(R() * 3),
    tw = H < 22 ? 1 : H < 36 ? 2 : H < 60 ? 3 : H < 100 ? 4 : 11,
    wind = R() < 0.5 ? -1 : 1;
  for (let k = 0; k < n; k++) {
    const x0 = (R() * 2 - 1) * H * 0.11,
      lean = (R() - 0.5) * 0.24,
      top = H * (k === 0 ? 0.995 : 0.66 + 0.3 * R()),
      at = (t: number) => Math.round(x0 + lean * top * t * t);
    if (o.plume) {
      const pts = stem(c, x0, x0 + lean * top * 0.6, top * 0.74, u, M.GRASS, 3, 4),
        [px, py] = pts[pts.length - 1];
      plume(c, px, py, top * 0.27, lean, wind, H * 0.045, M.STALK);
      continue;
    }
    stem(c, x0, x0 + lean * top, top, 1, M.STALK, 3, 4); // (the spike above the head is its top)
    stem(c, x0, x0 + lean * top * 0.5, top * 0.7, u, M.GRASS, 3, 4);
    // The head: a cylinder, lit down its left side, rounded top and bottom.
    const y0 = Math.round(top * 0.7),
      y1 = Math.round(top * 0.9);
    for (let y = y0; y <= y1; y++) {
      const X = at(y / top) - Math.floor((tw - 1) / 2),
        end = tw >= 3 && (y === y0 || y === y1);
      for (let j = end ? 1 : 0; j < tw - (end ? 1 : 0); j++) c.set(X + j, -1 - y, M.REED, tw === 1 ? 4 : j === 0 ? 5 : j < tw / 2 ? 4 : j < tw - 1 ? 3 : 2);
    }
  }
  return c.toImg({ [M.GRASS]: rampHex("#5f8f3a"), [M.STALK]: rampHex(o.plume ? "#c8b48a" : "#b8a870"), [M.REED]: rampHex("#6a4428") }, 0, 0);
}

/** Flower spikes (a lupin's): leaves at the foot, upright stems, each closed in whorls of florets
 * up its top half, tapering to a green tip of buds. */
export function spike(H: number, seed: number, o: { bloom?: string } = {}): Img {
  const S = style(),
    R = rng(seed * 47 + 19),
    u = unit(H),
    c = canvas(H, seed, 1.8);
  skirt(c, R, H, H * 0.4, 20, [0.2, 0.2], S.key);
  const n = 2 + Math.floor(R() * 3),
    fw = H < 18 ? 0 : H < 30 ? 1 : H < 52 ? 2 : H < 100 ? 3 : 8;
  for (let k = 0; k < n; k++) {
    const x0 = (R() * 2 - 1) * H * 0.14,
      top = H * (k === 0 ? 0.99 : 0.58 + 0.38 * R()),
      pts = stem(c, x0, x0 + (R() - 0.5) * H * 0.3, top, Math.max(1, u - 1), M.GRASS, 3, 4),
      i0 = Math.floor(pts.length * 0.5),
      tip = Math.max(1, Math.round(top * 0.05));
    for (let i = i0; i < pts.length - tip; i++) {
      const t = (i - i0) / Math.max(1, pts.length - tip - i0),
        w = Math.round(fw * Math.pow(1 - t, 0.75) * Math.min(1, 0.5 + t * 6)),
        [X, Y] = pts[i],
        u2 = Math.max(1, u - 1);
      // (Florets, not rings: each a pixel or two, the dark gaps between them stepping round the
      // spike on a slant, its edge a floret in and a floret out.)
      for (let j = -w; j <= w + u2 - 1; j++) {
        if (w >= 2 && (j === -w || j === w + u2 - 1) && (i + (j < 0 ? 0 : 1)) % 3 === 0) continue;
        c.set(X + j, Y, M.FLOWER, (j < 0 ? 6 : j <= u2 - 1 ? 5 : 4) - (w >= 1 && (i + j * 2 + 60) % 4 === 0 ? 2 : 0));
      }
    }
  }
  return c.toImg({ [M.GRASS]: rampHex("#6f9a3c"), [M.FLOWER]: rampHex(o.bloom ?? "#8a6ac8") }, 0, 0);
}

/** A small leaf off a flower's stem: a few pixels out and up, its tip turning down. */
function stemLeaf(c: MatCanvas, x: number, y: number, side: number, len: number) {
  // (Two pixels deep: one deep, it breaks into loose specks when Vista shows it smaller.)
  for (let s = 1; s <= len; s++) {
    const yy = y - Math.round(s * 0.7 - (s * s * 0.5) / Math.max(1, len));
    c.set(x + side * s, yy, M.GRASS, s === len ? 5 : 4);
    c.set(x + side * s, yy + 1, M.GRASS, 3);
  }
}

// (18 Dec: the owner looked at the redraw of 16 Dec beside this one (each head a dome of round
// clusters, leaves on the stems) and said "Redrawn looks worse". This is the earlier drawing, put
// back as it was; the redraw is in the history at 3368fe7. That earlier drawing is at 5a482e3.)
/** A divided leaf (cow parsley, carrot) from a plant's foot: a thin rib that arches out and over,
 * with short leaflets above and below it, longest near its middle. */
function lacyLeaf(c: MatCanvas, x0: number, dir: number, len: number, rise: number) {
  for (let s = 0; s <= len; s++) {
    const t = s / len,
      x = Math.round(x0 + dir * s * 0.85),
      y = -1 - Math.round(rise * Math.sin(t * Math.PI * 0.62));
    c.set(x, y, M.GRASS, 3);
    if (s < 2 || s % 2) continue;
    const l = Math.max(1, Math.round(len * 0.2 * Math.sin(t * Math.PI)));
    for (let j = 1; j <= l; j++) {
      c.set(x, y - j, M.GRASS, j === l ? 5 : 4);
      if (y + j <= -1 && j < l) c.set(x, y + j, M.GRASS, 2);
    }
  }
}

/** Umbels (cow parsley): thin stems that branch into rays like an umbrella's ribs, each carrying a
 * flat lace cap of tiny white flowers. */
export function umbel(H: number, seed: number): Img {
  const S = style(),
    R = rng(seed * 53 + 23),
    u = unit(H),
    c = canvas(H, seed, 2.2);
  // (Its own leaves at its foot, among a little grass: two blind reviewers saw the tuft of grass
  // alone as "flowers stuck into a grass clump".)
  skirt(c, R, H, H * 0.3, 8, [0.2, 0.2], S.key);
  if (H >= 20)
    for (let i = 0, nl = 4 + Math.floor(R() * 2); i < nl; i++) {
      const dir = i % 2 ? 1 : -1;
      lacyLeaf(c, Math.round((R() - 0.5) * H * 0.08), dir, Math.round(H * (0.14 + 0.12 * R())), H * (0.07 + 0.1 * R()));
    }
  // (18 Dec, later: the owner sent this earlier drawing back too. What was wrong with it, by the
  // blind reviewers: each head a flat disc with a hard straight lower edge, "a mushroom cap, a
  // plate"; heads one over another "like a cake stand"; stems that fade into the grass. So the
  // head keeps its lightness but is made of small clusters, one at the end of each ray, set along
  // a shallow dome: its top and its underside are both scalloped, sky shows between the clusters
  // underneath, and the head tips a little the way its stem leans. Heads stand side by side at
  // different heights, never one over another.)
  const n = 2 + Math.floor(R() * 3),
    feet = Array.from({ length: n }, () => (R() * 2 - 1) * H * 0.1).sort((a, b) => a - b),
    order = [...Array(n).keys()].sort(() => R() - 0.5),
    // (Heights: the first the tallest, the rest stepping down by a clear share each.)
    tops = Array.from({ length: n }, (_, k) => (k === 0 ? 0.99 : 0.9 - ((k - 1 + 0.7 * R()) / Math.max(1, n - 1)) * 0.36));
  for (let k = 0; k < n; k++) {
    const slot = order[k],
      x0 = feet[slot],
      top = H * tops[k],
      hx = Math.round(((slot + 0.25 + 0.5 * R()) / n - 0.5) * H * 0.95),
      uw = Math.max(1, Math.round(H * (0.1 + 0.06 * R()) * (k === 0 ? 1.1 : 1))),
      uh = Math.max(1, Math.round(uw * 0.42)),
      rl = Math.max(1, Math.round(uw * 0.8)),
      pts = stem(c, x0, hx, top - uh - rl, Math.max(1, u - 1), M.GRASS, 1, 3),
      [bx, by] = pts[pts.length - 1],
      capY = Math.round(-1 - top);
    if (uw < 4) {
      // (Small: a cap of a few pixels on two or three rays, as before.)
      for (let r = 0, nr = uw < 3 ? 2 : 3; r < nr; r++) {
        const tx = hx + (r / (nr - 1) - 0.5) * 2 * uw * 0.8;
        for (let s = 0; s <= rl; s++) c.set(bx + ((tx - bx) * s) / rl, by - ((by - (capY + uh)) * s) / rl, M.GRASS, 3);
      }
      for (let y = 0; y <= uh; y++) {
        const w = Math.round(uw * Math.sqrt(Math.max(0, 1 - ((uh - y) / (uh + 0.5)) ** 2)));
        for (let x = -w; x <= w; x++) {
          if (y === uh && uw >= 3 && (x + k) % 2 === 0) continue;
          c.set(hx + x, capY + y, M.FLOWER, (x < -w * 0.25 ? 6 : x > w * 0.5 ? 4 : 5) - (y === uh && uh > 1 ? 1 : 0));
        }
      }
      continue;
    }
    const nu = uw < 6 ? 4 : uw < 9 ? 5 : 7,
      tip = Math.sign(hx - x0) * (Math.abs(hx - x0) > H * 0.12 ? 0.16 : 0.05),
      rx = Math.max(1, (uw / nu) * 1.12),
      ry = Math.max(1, rx * 0.8),
      heads: [number, number][] = [];
    for (let i = 0; i < nu; i++) {
      const fx = (i / (nu - 1) - 0.5) * 2;
      heads.push([hx + fx * (uw - rx * 0.6), capY + ry + uh * 0.9 * fx * fx + tip * fx * uw + (i % 2 ? 0.4 : 0)]);
    }
    // Rays from the stem's top, one to the underside of each cluster.
    for (const [tx, ty] of heads) {
      const len = Math.max(1, Math.round(Math.hypot(tx - bx, ty + ry - by)));
      for (let s = 0; s <= len; s++) c.set(bx + ((tx - bx) * s) / len, by + ((ty + ry - by) * s) / len, M.GRASS, s > len * 0.6 ? 4 : 3);
    }
    // The clusters: each a small dome, lit from the left, its underside a tone down and narrower.
    for (let i = 0; i < nu; i++) {
      const [tx, ty] = heads[i],
        fx = (i / (nu - 1) - 0.5) * 2;
      for (let y = -Math.ceil(ry); y <= Math.ceil(ry * 0.6); y++) {
        const w = rx * Math.sqrt(Math.max(0, 1 - (y / (y < 0 ? ry + 0.4 : ry * 0.6 + 0.6)) ** 2)) * (y > 0 ? 0.8 : 1);
        for (let x = -Math.round(w); x <= Math.round(w); x++) {
          const edge = x === Math.round(w) && i < nu - 1; // the side that the next cluster shades
          c.set(Math.round(tx) + x, Math.round(ty) + y, M.FLOWER, y > 0 ? (fx > 0.3 ? 3 : 4) : edge ? 4 : fx + x / (rx * 3) < -0.15 || y === -Math.ceil(ry) ? 6 : fx > 0.55 ? 4 : 5);
        }
      }
    }
  }
  return c.toImg({ [M.GRASS]: rampHex("#6f9a3c"), [M.FLOWER]: rampHex("#f0eee0") }, 0, 0);
}

/** Cups (poppies, tulips): each stem ends in a cup of petals seen from the side: wide at the rim,
 * round below; the far petals' inside shows dark over the near rim, the near petals are lit from
 * the left and part down the middle. One or two are open toward us, with a dark heart; a bud or
 * two still shut and nodding. No two are the same size or tilt. */
export function cup(H: number, seed: number, o: { bloom?: string } = {}): Img {
  const S = style(),
    R = rng(seed * 59 + 29),
    u = unit(H),
    c = canvas(H, seed, 1.8);
  skirt(c, R, H, H * 0.35, 18, [0.2, 0.22], S.key);
  const n = 3 + Math.floor(R() * 3),
    hr0 = H < 14 ? 0 : H < 24 ? 1 : H < 40 ? 2 : H < 60 ? 3 : H < 100 ? 4 : 11,
    // (Feet and heads in the same order across the clump, so no two stems cross.)
    feet = Array.from({ length: n }, () => (R() * 2 - 1) * H * 0.1).sort((a, b) => a - b),
    order = [...Array(n).keys()].sort(() => R() - 0.5);
  for (let k = 0; k < n; k++) {
    const slot = order[k],
      hr = hr0 >= 3 && k > 0 && R() < 0.5 ? hr0 - 1 : hr0,
      top = H * (k === 0 ? 0.995 : 0.5 + 0.44 * R()) - hr,
      hx = Math.round(((slot + 0.2 + 0.6 * R()) / n - 0.5) * H * 0.8),
      bud = k > 0 && R() < 0.22,
      open = !bud && R() < 0.3,
      pts = stem(c, feet[slot], hx, top - hr, Math.max(1, u - 1), M.GRASS, 3, 5),
      [X, Y0] = pts[pts.length - 1],
      Y = Y0 - hr, // the cup's middle row
      tilt = Math.sign(hx - feet[slot]) * (hr >= 3 && R() < 0.6 ? 1 : 0);
    if (H >= 20 && k < 2) stemLeaf(c, pts[Math.floor(pts.length * 0.4)][0], pts[Math.floor(pts.length * 0.4)][1], k ? 1 : -1, Math.max(2, Math.round(H * 0.07)));
    if (bud || hr === 0) {
      // (A bud: an oval, nodding over at the end of its stem.)
      const bh = bud ? Math.max(1, hr) : 0;
      for (let y = 0; y <= bh; y++) for (let x = hr >= 3 && y > 0 && y < bh ? -1 : 0; x <= 0; x++) c.set(X + x + (bud && hr >= 2 ? 1 : 0), Y0 - 1 - y + (bud && hr >= 2 ? 1 : 0), bud ? M.GRASS : M.FLOWER, bud ? (x < 0 ? 5 : 4) : 6);
      continue;
    }
    for (let dy = -hr; dy <= hr; dy++) {
      const f = dy / hr,
        // (A cup: full width at the rim and a third of the way down, then drawing in to its foot.
        // Open toward us: a disc.)
        w = open ? Math.round(hr * Math.sqrt(Math.max(0, 1 - (dy / (hr + 0.45)) ** 2))) : Math.max(hr >= 2 ? 1 : 0, Math.round(hr * (f < -0.2 ? 1 : Math.sqrt(Math.max(0, 1 - ((f + 0.2) / 1.25) ** 2))))),
        sx = Math.round((-f * tilt * hr) / 3);
      for (let dx = -w; dx <= w; dx++) {
        let tone: number;
        if (open) {
          const heart = hr >= 2 && Math.abs(dx) <= Math.round(hr * 0.22) && Math.abs(dy) <= Math.round(hr * 0.22),
            // (Petals part along four lines from the heart.)
            part = hr >= 3 && !heart && (dx === 0 || dy === 0) && Math.abs(dx) + Math.abs(dy) > hr * 0.35;
          tone = heart ? 1 : (dx + dy < -hr * 0.3 ? 6 : dx + dy > hr * 0.6 ? 4 : 5) - (part ? 1 : 0);
        } else {
          // The rim dips between petals; over it, the far petals' inside in shade.
          if (dy === -hr && hr >= 2 && (dx === 0 || (hr >= 4 && Math.abs(dx) === w))) continue;
          const inside = hr >= 3 && dy <= -hr + Math.max(1, Math.round(hr * 0.3)) && Math.abs(dx) < w - (dy === -hr ? 0 : 1) && Math.abs(dx) > 0,
            part = hr >= 3 && dx === Math.round(hr * 0.15) && dy > -hr * 0.4;
          tone = inside ? 3 : (dx < -w * 0.25 ? 6 : dx > w * 0.5 ? 4 : 5) - (part ? 1 : 0) - (dy > hr * 0.55 ? 1 : 0);
        }
        c.set(X + dx + sx, Y + dy, M.FLOWER, tone);
      }
    }
  }
  return c.toImg({ [M.GRASS]: rampHex("#6f9a3c"), [M.FLOWER]: rampHex(o.bloom ?? "#e0584a") }, 0, 0);
}

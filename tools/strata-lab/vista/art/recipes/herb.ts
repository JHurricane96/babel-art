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
  const n = Math.max(1, Math.ceil(len * 1.4)),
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
    if (X === px && Y === py) continue;
    px = X;
    py = Y;
    // Tone up the blade: dark at the root, lit at the tip.
    const base = key === "c" ? [3, 3, 4, 5, 6] : key === "b" ? [2, 3, 3, 4, 5] : [2, 3, 4, 4, 5],
      tone = Math.min(6, Math.max(1, base[Math.min(4, Math.floor(t * 5))] + toward - (back ? 1 : 0) + (key === "c" && t > 0.85 && toward >= 0 ? 1 : 0))),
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
    heads: [number, number][] = [];
  for (let k = 0; k < n; k++) {
    const x0 = (R() * 2 - 1) * wide * 0.4,
      top = H * (0.5 + 0.42 * R()) - hr,
      hx = x0 + (R() - 0.5) * H * 0.6,
      steps = Math.ceil(top);
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      c.set(Math.round(x0 + (hx - x0) * t * t), -1 - s, M.GRASS, t < 0.3 ? 2 : 3);
    }
    heads.push([Math.round(hx), Math.round(-1 - top)]);
  }
  for (const [hx, hy] of heads)
    for (let y = -hr; y <= hr; y++)
      for (let x = -hr; x <= hr; x++) {
        const d = x * x + y * y;
        if (d > hr * hr + hr * 0.8) continue;
        // Lit upper left, a darker eye in the middle (bigger heads), B: ink on the lower right.
        const side = -x - y,
          rim = d > (hr - 1) * (hr - 1) + 0.5,
          tone = hr >= 2 && d <= 0.5 ? 2 : side > 0 ? 6 : side < 0 ? (S.key === "c" ? 5 : 4) : 5;
        c.set(hx + x, hy + y, M.FLOWER, S.key === "b" && rim && side < -1 ? 2 : tone);
      }
  return c.toImg({ [M.GRASS]: rampHex("#6f9a3c"), [M.FLOWER]: rampHex(o.bloom ?? "#e8e0f0") }, 0, 0);
}

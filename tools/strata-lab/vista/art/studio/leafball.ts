// A test of one idea, against the owner's reference (the round RPG tree). Its foliage has three
// scales at once, and the earlier studies only ever had one or two of them:
//   - the crown: one strong light over the whole of it, yellow highlight to near-black shade;
//   - lobes: a handful of lumps with shadow pockets between them;
//   - tufts: a coat of small pointed leaf tufts (about 6 x 4 px), laid like shingles, each with its
//     own lit edge, body and dark edge, and a shadow on the tuft behind it.
// The tuft is the unit that was missing: bigger than a speck, smaller than a clump.
//
//   npx tsx tools/strata-lab/vista/art/studio/leafball.ts OUT.png [--h=96] [--scale=4]
import { png } from "../../harness/lib.mjs";

type V3 = [number, number, number];
const norm = (v: V3): V3 => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const hex = (h: string) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const rng = (seed: number) => {
  let s = (seed * 9301 + 49297) | 0;
  return () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
};

// Screen space: x right, y DOWN, z toward the viewer. Light from the upper left, a little in front.
const SUN = norm([-0.62, -0.62, 0.48]);

// Dark to light. The hue turns as it climbs: blue-black, deep green, leaf green, yellow.
export const LEAF = ["#07141a", "#0d2620", "#153b24", "#215425", "#357024", "#4f8528", "#739c30", "#98b040", "#bcc466"];
export const WOOD = ["#150c14", "#27151f", "#3f2327", "#5a372b", "#775033", "#946d44", "#b39062"];

type Ball = { c: V3; r: number };

/** The crown: one big ball and lumps on it. Returns, per pixel, the front surface's height and normal. */
function crownForm(balls: Ball[], x: number, y: number): { z: number; n: V3; b: Ball } | null {
  let best: { z: number; n: V3; b: Ball } | null = null;
  for (const b of balls) {
    const dx = x - b.c[0],
      dy = y - b.c[1],
      d2 = dx * dx + dy * dy;
    if (d2 >= b.r * b.r) continue;
    const dz = Math.sqrt(b.r * b.r - d2),
      z = b.c[2] + dz;
    if (!best || z > best.z) best = { z, n: [dx / b.r, dy / b.r, dz / b.r], b };
  }
  return best;
}

export function leafTree(H: number, seed: number) {
  const R = rng(seed),
    W = Math.round(H * 0.95),
    cx = W / 2,
    Rc = H * 0.33, // crown radius
    cy = Rc + H * 0.1,
    shade = new Uint8Array(W * H), // 0 = empty, else 1 + index
    kind = new Uint8Array(W * H); // 1 leaf, 2 wood
  const main: Ball = { c: [cx, cy, 0], r: Rc },
    balls: Ball[] = [main];
  // Lumps: smaller balls on the big one's front, so the crown is masses, not a billiard ball.
  const nL = 6 + Math.floor(R() * 3);
  for (let i = 0; i < nL; i++) {
    const a = ((i + R() * 0.7) / nL) * Math.PI * 2,
      d = (i % 3 === 0 ? 0.25 : 0.68 + 0.2 * R()) * Rc,
      r = (0.38 + 0.16 * R()) * Rc,
      x = cx + Math.cos(a) * d,
      y = Math.max(r + H * 0.07, cy + Math.sin(a) * d * 0.9),
      z = Math.sqrt(Math.max(0, Rc * Rc - d * d)) * 0.8;
    balls.push({ c: [x, y, z], r });
  }
  // The light at a point of the crown: the lump's own facing, inside the whole crown's facing.
  const light = (x: number, y: number): number | null => {
    const f = crownForm(balls, x, y);
    if (!f) return null;
    const gx = (x - cx) / Rc,
      gy = (y - cy) / Rc,
      g = norm([gx, gy, Math.sqrt(Math.max(0.02, 1 - Math.min(1, gx * gx + gy * gy)))]),
      fn = norm(f.n),
      // (Where a lump turns away into its neighbour: a crease, in shade whatever the sun does.)
      // (Only where the lump's edge lies over more crown; at the crown's own outline there is no
      // neighbour to shade it.)
      over = crownForm(balls, x + fn[0] * 3.5 * (Rc / 32), y + fn[1] * 3.5 * (Rc / 32)) ? 1 : 0,
      crease = Math.max(0, 0.5 - fn[2]) * 1.1 * over,
      l = 0.5 * dot(g, SUN) + 0.5 * dot(fn, SUN) - crease;
    // (No ambient floor: the shade side really is dark. That depth is what makes it round.)
    return Math.max(0, Math.min(1, (l + 0.38) / 1.3));
  };
  const N = LEAF.length,
    idx = (l: number) => 0.2 + (N - 1.6) * Math.pow(l, 1.15);

  // --- the trunk, first (the crown covers its top) ---
  const base = H - 1,
    top = cy + Rc * 0.55,
    sway = (R() - 0.5) * H * 0.1,
    tw = H * 0.055;
  for (let y = Math.floor(top); y <= base; y++) {
    const t = (y - top) / (base - top), // 0 at the crown, 1 at the ground
      mid = cx + sway * Math.sin(t * Math.PI) + sway * 0.4 * (1 - t),
      // (Tapering up; flaring into roots at the foot.)
      half = tw * (0.62 + 0.38 * t) + tw * 1.3 * Math.pow(Math.max(0, t - 0.8) / 0.2, 2);
    for (let x = Math.floor(mid - half - 1); x <= mid + half + 1; x++) {
      const u = (x + 0.5 - mid) / half;
      if (Math.abs(u) >= 1 || x < 0 || x >= W) continue;
      const n = norm([u, 0, Math.sqrt(1 - u * u)]),
        // The grain winds round the trunk: bands crossing it on a slant, light and dark.
        w0 = Math.sin(y * 0.33 + u * 2.2 + seed + 1.5 * Math.sin(y * 0.11)),
        wind = Math.abs(w0) < 0.22 ? -1.6 : w0 > 0.75 ? 0.5 : 0, // dark furrows, a lit ridge beside each
        l = Math.max(0, (dot(n, SUN) + 0.25) / 1.25) * 0.85 + 0.16 * wind - 0.35 * Math.max(0, 1 - t * 3),
        // (Roots: the gaps between the toes at the very foot.)
        toe = t > 0.9 && Math.abs(Math.sin(u * 5 + seed)) < 0.28 ? -2 : 0;
      shade[y * W + x] = 1 + Math.max(0, Math.min(WOOD.length - 1, Math.round(0.4 + l * (WOOD.length - 1.4) + toe)));
      kind[y * W + x] = 2;
    }
  }

  // --- the crown's ground coat: the dark between leaves ---
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const l = light(x + 0.5, y + 0.5);
      if (l === null) continue;
      shade[y * W + x] = 1 + Math.max(0, Math.round(idx(l) - 2.2));
      kind[y * W + x] = 1;
    }

  // --- the tufts: a coat of small pointed leaf tufts, laid like shingles ---
  const k = H / 96,
    g = 3.3 * k, // spacing: tufts overlap, so mostly a tuft's lit edge and tip show
    tufts: { x: number; y: number }[] = [];
  let row = 0;
  for (let y = cy - Rc * 1.7; y < cy + Rc * 1.7; y += g * 0.85, row++)
    for (let x = cx - Rc * 1.8 + (row % 2) * g * 0.5; x < cx + Rc * 1.8; x += g) {
      const px = x + (R() - 0.5) * g * 0.5,
        py = y + (R() - 0.5) * g * 0.5;
      if (light(px, py) !== null) tufts.push({ x: px, y: py });
    }
  // (Painted from the shade side toward the light: each tuft overlaps the one behind it.)
  tufts.sort((a, b) => b.x * 0.6 + b.y - (a.x * 0.6 + a.y));
  const set = (xi: number, yi: number, sv: number, onlyLeaf = false) => {
    if (xi < 0 || yi < 0 || xi >= W || yi >= H) return;
    if (onlyLeaf && kind[yi * W + xi] !== 1) return;
    shade[yi * W + xi] = 1 + Math.max(0, Math.min(N - 1, Math.round(sv)));
    kind[yi * W + xi] = 1;
  };
  for (const tf of tufts) {
    const f = crownForm(balls, tf.x, tf.y)!,
      l = light(tf.x, tf.y)!,
      sv = idx(l) + (R() - 0.5) * 0.7,
      // A tuft points out from the middle of its own lobe, and hangs: so each lobe's tufts fan.
      ox = (tf.x - f.b.c[0]) / f.b.r + 0.35 * ((tf.x - cx) / Rc),
      oy = (tf.y - f.b.c[1]) / f.b.r + 0.35 * ((tf.y - cy) / Rc) + 0.4,
      ang = Math.atan2(oy, ox) + (R() - 0.5) * 0.5,
      dx = Math.cos(ang),
      dy = Math.sin(ang),
      Lt = (5 + 2 * R()) * k,
      Wt = (1.7 + 0.5 * R()) * k,
      // (Which way across the tuft the sun is.)
      side = -dy * SUN[0] + dx * SUN[1] > 0 ? 1 : -1,
      pix: [number, number, number][] = [];
    const m = Math.ceil(Lt + 2);
    for (let yy = Math.floor(tf.y - m); yy <= tf.y + m; yy++)
      for (let xx = Math.floor(tf.x - m); xx <= tf.x + m; xx++) {
        const rx = xx + 0.5 - tf.x,
          ry = yy + 0.5 - tf.y,
          u = rx * dx + ry * dy,
          v = (-rx * dy + ry * dx) * side; // positive toward the sun
        if (u < -0.5 || u > Lt) continue;
        // A teardrop: widest a third of the way along, drawn to a point.
        const w = Wt * Math.sin(Math.PI * Math.pow(Math.max(0.02, (u + 0.5) / (Lt + 0.5)), 0.62));
        if (Math.abs(v) > w) continue;
        const tone = v > w - 1.0 * k ? 1 : v < -(w - 0.9 * k) ? -1.1 : 0;
        pix.push([xx, yy, tone]);
      }
    for (const [xx, yy] of pix) set(xx + 1, yy + 1, sv - 2.6, true); // its shadow on what is behind
    for (const [xx, yy, tone] of pix) set(xx, yy, sv + tone);
  }
  return { W, H, shade, kind };
}

if (process.argv[1]?.endsWith("leafball.ts")) {
  const args = process.argv.slice(2),
    outFile = args.find((a) => !a.startsWith("--")) ?? "/tmp/leafball.png",
    H = Number(args.find((a) => a.startsWith("--h="))?.split("=")[1] ?? 96),
    S = Number(args.find((a) => a.startsWith("--scale="))?.split("=")[1] ?? 4),
    trees = [1, 2, 3].map((s) => leafTree(H, s)),
    cw = trees[0].W + 8,
    Wt = cw * trees.length * S,
    Ht = (H + 6) * S,
    img = new Uint8ClampedArray(Wt * Ht * 4),
    bg = hex("#7c9a54");
  for (let i = 0; i < Wt * Ht; i++) img.set([...bg, 255], i * 4);
  trees.forEach((t, k) => {
    for (let y = 0; y < t.H; y++)
      for (let x = 0; x < t.W; x++) {
        const v = t.shade[y * t.W + x];
        if (!v) continue;
        const c = [...hex((t.kind[y * t.W + x] === 2 ? WOOD : LEAF)[v - 1]), 255];
        for (let dy = 0; dy < S; dy++) for (let dx = 0; dx < S; dx++) img.set(c, (((y + 3) * S + dy) * Wt + (k * cw + 4 + x) * S + dx) * 4);
      }
  });
  console.log(png(outFile, Wt, Ht, img, 1));
}

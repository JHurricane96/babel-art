// A saguaro. The column is a ribbed surface (kit's ribbed: each rib a rounded ridge that catches
// the light on one side and falls into a dark groove on the other), lit as one column. Along every
// rib's crest sit areoles at a steady spacing: a pale felt pad with spines, the pads crowding into
// a woolly crown at the tip. The oldest part, at the foot, has gone to grey-brown cork. Arms leave
// the column through a narrowed neck, swing out and curve up, each its own girth and height.
// Each seed: its height to girth, lean, bulges, number and shape of arms, flowers or fruit.
import { M } from "../../../../../engine/strata/world";
import { Form, type Mark, type V3, fbm, hash, rng } from "../kit";
import { rampHex } from "../palette";
import { style } from "../style";
import { unitFor } from "./common";

type Rib = (i: number) => [number, number] | null;

/** A stem along a path of points, radius by point, ribbed; returns its rib lookups. */
function stem(f: Form, pts: V3[], rad: number[], ribs: number, g: number, twist: number): Rib[] {
  const out: Rib[] = [];
  for (let k = 0; k + 1 < pts.length; k++) out.push(f.ribbed(pts[k], pts[k + 1], rad[k], rad[k + 1], ribs, M.LEAF, { group: g, depth: 0.14, twist }));
  return out;
}

export function saguaro(H: number, seed: number, o: { color?: string } = {}) {
  const S = style(),
    R = rng(seed * 23 + 7),
    f = Form.forHeight(H, 1.2),
    u = unitFor(H),
    r0 = (H * (0.07 + 0.018 * R())) / S.shape.slender,
    lean = (R() - 0.5) * 0.06 * H,
    ribs = 14 + 2 * Math.floor(R() * 3),
    g = f.group([lean / 2, H * 0.5, 0], [r0 * 1.2, H * 0.55, r0], 0.7, 0.15),
    // The column: a gentle lean and bow, swelling a little here and there (water stored).
    n = 8,
    pts: V3[] = [],
    rad: number[] = [];
  for (let k = 0; k <= n; k++) {
    const t = k / n,
      y = r0 * 0.2 + (H - r0 * 1.2) * t;
    pts.push([lean * t * t + Math.sin(t * 3 + seed) * r0 * 0.15, y, 0]);
    rad.push(r0 * (1 + 0.07 * Math.sin(t * 7 + seed * 1.3) - 0.12 * t * t));
  }
  const ribsOf: Rib[] = stem(f, pts, rad, ribs, g, 0);
  // Arms: out through a narrow neck, then curving up.
  const arms = R() < 0.12 ? 0 : 1 + Math.floor(R() * 4),
    used: number[] = [];
  for (let k = 0; k < arms; k++) {
    const side = (k + Math.floor(seed)) % 2 ? 1 : -1,
      at = 0.3 + 0.35 * R();
    if (used.some((v) => Math.abs(v - at * side) < 0.1)) continue;
    used.push(at * side);
    const ar = r0 * (0.6 + 0.2 * R()),
      reach = r0 * (1.6 + 1.4 * R()),
      rise = Math.min(H * (0.88 - at), H * (0.12 + 0.25 * R())),
      z = (R() - 0.5) * r0 * 1.6,
      base: V3 = [pts[Math.round(at * n)][0], H * at, z * 0.3],
      ag = f.group([base[0] + side * reach, base[1] + rise / 2, z], [ar * 1.3, rise / 2 + ar * 2, ar], 0.7, 0.15),
      apts: V3[] = [],
      arad: number[] = [];
    // A quarter turn: out level first, then up.
    for (let j = 0; j <= 6; j++) {
      const a = (j / 6) * (Math.PI / 2),
        cx = side * reach * Math.sin(a),
        cy = reach * 0.5 * (1 - Math.cos(a)) * 0.8;
      apts.push([base[0] + side * r0 * 0.4 + cx, base[1] + cy, base[2] + (z - base[2]) * (j / 6)]);
      arad.push(ar * (j === 0 ? 0.7 : j === 1 ? 0.85 : 1));
    }
    const top = apts[apts.length - 1];
    apts.push([top[0], top[1] + rise * 0.5, z], [top[0] + side * r0 * 0.1, top[1] + rise, z]);
    arad.push(ar, ar * 0.92);
    ribsOf.push(...stem(f, apts, arad, ribs - 4, ag, 0.25));
  }
  // Flowers on the tips in some, red fruit in others (the crown and arm tips).
  const bloom = R(),
    tips: V3[] = [[pts[n][0], pts[n][1] + rad[n] * 0.9, 0]];
  if (bloom < 0.45)
    for (const tp of tips)
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI - Math.PI / 2 + 0.3;
        f.blob([tp[0] + Math.sin(a) * r0 * 0.6, tp[1] + Math.cos(a) * r0 * 0.25, tp[2] + r0 * 0.4], [r0 * 0.26, r0 * 0.2, r0 * 0.2], M.FLOWER);
      }
  // Marks: areoles on the crests, felt crowding at the tip, cork at the foot.
  const areoles: Mark = (ff, shade, light, sd) => {
    const step = Math.max(4, Math.round(u * 4.5));
    for (let i = 0; i < shade.length; i++) {
      if (ff.mat[i] !== M.LEAF) continue;
      let hit: [number, number] | null = null;
      for (const rb of ribsOf) if ((hit = rb(i))) break;
      if (!hit) continue;
      const [q, along] = hit,
        [x, y] = ff.xy(i),
        tip = y > H - r0 * 1.6;
      // On the crest, every `step` px along, offset rib by rib.
      if (Math.abs(q) < 0.08 + (tip ? 0.12 : 0) && (Math.floor(along + hash(Math.round(q * 9), 3, sd) * step) % step === 0 || (tip && hash(x, y, sd) < 0.35))) {
        ff.mat[i] = M.CAP;
        shade[i] = shade[i] >= 4 ? 6 : shade[i] >= 2 ? 5 : 4;
        // Spines: a pixel or two down-and-out from the pad, darker.
        for (const s of [1].slice(0, u > 1 && hash(i, 7, sd) < 0.6 ? 1 : 0)) {
          const j = i + s * ff.w + (hash(i, s, sd) < 0.5 ? -s : s);
          if (j < shade.length && ff.mat[j] === M.LEAF) (ff.mat[j] = M.CAP), (shade[j] = 3);
        }
      }
      void light;
    }
  };
  // Cork: the foot gone grey-brown, its top edge ragged, deeper on the windward side.
  for (let i = 0; i < f.mat.length; i++) {
    if (f.mat[i] !== M.LEAF) continue;
    const [x, y] = f.xy(i),
      // (Ragged by column, higher up the grooves, with patches above the line.)
      line = H * (0.02 + 0.12 * fbm(x / (r0 * 0.18), 0, seed, 3)) + (f.bump[i] < -0.1 ? H * 0.03 : 0) + (fbm(x / (r0 * 0.3), y / (r0 * 0.4), seed + 5, 2) > 0.62 ? H * 0.05 : 0);
    if (y < line) f.mat[i] = M.WOOD;
  }
  return f.draw(
    { [M.LEAF]: rampHex(o.color ?? "#5d7f5a"), [M.CAP]: rampHex("#ddd4b0"), [M.WOOD]: rampHex("#7a6a58"), [M.FLOWER]: rampHex("#f0ead8") },
    {
      seed,
      unit: u,
      clusters: [],
      marks: { [M.CAP]: areoles },
      // Faint streaks down the skin and banding where growth paused; cork knobbly.
      tex: {
        [M.LEAF]: [
          { scale: [1.5, 14], amp: 0.05, oct: 2 },
          { scale: [30, 5], amp: 0.04, oct: 1, seed: 3 },
        ],
        [M.WOOD]: [{ scale: [3, 3], amp: 0.12, oct: 2 }],
      },
      cavity: { [M.LEAF]: 1, [M.WOOD]: 1 },
      contact: [3, 0.1],
    },
  );
}

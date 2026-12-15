// One tree, built to a standard rather than to a template: detail at every scale, a strong light
// with real darks, marks that have a shape, and a trunk with character.
//
//   structure  a leaning trunk that forks into limbs; a clump of leaves at each limb's end and a few
//              between; gaps where the sky and the limbs show.
//   light      the whole crown lit as one, each clump lit as its own mass, and clumps in front
//              casting shade on those behind.
//   texture    every clump coated in small pointed leaf tufts laid like shingles, each with a lit
//              edge, a body, a dark edge, and a shadow on the tuft behind it.
//   wood       grain that runs along each limb, dark furrows with a lit ridge beside each.
//
//   npx tsx tools/strata-lab/vista/art/studio/tufttree.ts OUT.png [--h=128] [--scale=4] [--seeds=1,2,3]
import { png } from "../../harness/lib.mjs";
import { LEAF, WOOD } from "./leafball";

type V3 = [number, number, number];
type P2 = [number, number];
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
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));

// Screen space: x right, y DOWN, z toward the viewer. Light from the upper left, a little in front.
const SUN = norm([-0.62, -0.62, 0.48]);
const FILL = norm([0.75, -0.25, 0.6]); // sky light from the far side, faint

type Lobe = { c: V3; r: number; k: number; w: number[] }; // k: how big its tufts are; w: its outline's wobble
type Seg = { a: P2; b: P2; ra: number; rb: number; z: number; s0: number; root?: boolean }; // s0: length along the limb so far

// Foliage without single leaves: six tones, dark to light, the hue turning as it climbs.
export const MASS = ["#0a1a1e", "#14382a", "#22592b", "#3f7f2b", "#73a233", "#b3c455"];

/** Distance to the nearest of a jittered grid of points (cells about one unit across). */
function f1(x: number, y: number, seed: number): number {
  const xi = Math.floor(x),
    yi = Math.floor(y);
  let best = 9;
  for (let j = -1; j <= 1; j++)
    for (let i = -1; i <= 1; i++) {
      const cx = xi + i,
        cy = yi + j,
        h = Math.sin(cx * 127.1 + cy * 311.7 + seed * 74.7) * 43758.5453,
        h2 = Math.sin(cx * 269.5 + cy * 183.3 + seed * 12.9) * 43758.5453,
        px = cx + (h - Math.floor(h)),
        py = cy + (h2 - Math.floor(h2));
      best = Math.min(best, Math.hypot(x - px, y - py));
    }
  return best;
}

/**
 * style "tufts": every clump coated in pointed leaf tufts.
 * style "masses": no single leaves. Every clump is a cluster of rounded puffs, each with a lit top,
 * a body and a dark underside, in six tones; the tone shapes carry the detail.
 */
export function tuftTree(H: number, seed: number, style: "tufts" | "masses" = "tufts") {
  const R = rng(seed),
    W = Math.round(H * 1.3),
    cx = W / 2,
    shade = new Uint8Array(W * H), // 0 = empty, else 1 + index
    kind = new Uint8Array(W * H), // 1 leaf, 2 wood
    u1 = H / 128; // one "design pixel": everything is sized for a 128 px tree and scales from it

  // ---------- structure ----------
  const segs: Seg[] = [],
    lobes: Lobe[] = [],
    tw = (0.05 + 0.015 * R()) * H,
    lean = (R() < 0.5 ? -1 : 1) * (0.05 + 0.06 * R()) * H,
    forkY = (0.56 + 0.06 * R()) * H,
    foot: P2 = [cx - lean * 0.5, H - 1],
    knee: P2 = [cx - lean * 0.5 + lean * 0.9, H * 0.8],
    fork: P2 = [cx + lean * 0.4, forkY];
  // The trunk: a flared foot, then two leaning lengths.
  segs.push({ a: [foot[0], H + tw], b: [foot[0], H * 0.92], ra: tw * 1.7, rb: tw * 1.12, z: 0, s0: 0, root: true });
  // (Roots: one out to each side, running into the ground.)
  for (const sd of [-1, 1]) segs.push({ a: [foot[0] + sd * tw * 0.5, H * 0.93], b: [foot[0] + sd * tw * (2.4 + 0.8 * R()), H + tw * 0.3], ra: tw * 0.75, rb: tw * 0.4, z: 0.02 * sd, s0: 0 });
  // (One smooth bend from the foot through the knee to the fork: a curve, never an elbow.)
  {
    const p0: P2 = [foot[0], H * 0.92],
      n = 6;
    let prev = p0;
    for (let i = 1; i <= n; i++) {
      const t = i / n,
        q: P2 = [(1 - t) ** 2 * p0[0] + 2 * t * (1 - t) * knee[0] + t * t * fork[0], (1 - t) ** 2 * p0[1] + 2 * t * (1 - t) * knee[1] + t * t * fork[1]];
      segs.push({ a: prev, b: q, ra: tw * (1.12 - 0.32 * ((i - 1) / n)), rb: tw * (1.12 - 0.32 * t), z: 0, s0: H * (0.07 + 0.33 * ((i - 1) / n)) });
      prev = q;
    }
  }
  // Limbs: fanned from the fork, each out first and then up, ending in a clump.
  const nL = 4 + Math.floor(R() * 2);
  for (let i = 0; i < nL; i++) {
    const t = i / (nL - 1),
      a = (-1.25 + 2.5 * t + (R() - 0.5) * 0.3) * 0.95, // from straight up: left is negative
      len = (0.24 + 0.08 * R()) * H * (1 - 0.15 * Math.abs(Math.cos(a))),
      z = (i % 2 ? 1 : -1) * (0.3 + 0.7 * R()) * 0.1 * H,
      mid: P2 = [fork[0] + Math.sin(a) * len * 0.55, fork[1] - Math.cos(a) * len * 0.35 - 0.02 * H],
      // (Outer limbs end lower, each by its own amount, so the crown's underside is no straight shelf.)
      end: P2 = [fork[0] + Math.sin(a) * len, fork[1] - Math.cos(a) * len * 0.9 - 0.1 * H + Math.abs(Math.sin(a)) * (0.02 + 0.05 * R()) * H],
      rl = tw * (0.5 + 0.12 * R());
    segs.push({ a: fork, b: mid, ra: rl, rb: rl * 0.8, z: z * 0.5, s0: 0 });
    segs.push({ a: mid, b: end, ra: rl * 0.8, rb: rl * 0.5, z: z * 0.8, s0: len * 0.6 });
    // Its clump, and one or two smaller ones beside it.
    // (Unequal on purpose: the outer limbs carry smaller clumps, and no two the same.)
    const r = (0.1 + 0.07 * R() + 0.03 * (1 - Math.abs(2 * t - 1))) * H;
    lobes.push({ c: [end[0], end[1] - r * 0.25, z], r, k: 1.0 + 0.35 * R(), w: [R() * 7, R() * 7] });
    const kids = 1 + Math.floor(R() * 2);
    for (let j = 0; j < kids; j++) {
      // (Side clumps of the outer limbs mostly hang outward and down.)
      const b = a + (R() - 0.5) * 2.2 + Math.sign(a) * Math.abs(Math.sin(a)) * 1.1 * R(),
        rr = r * (0.5 + 0.25 * R()),
        kc: P2 = [end[0] + Math.sin(b) * r * 0.7, end[1] - r * 0.25 - Math.cos(b) * r * 0.6];
      // (Joined to its parent, and on a twig of its own: nothing floats.)
      segs.push({ a: end, b: kc, ra: rl * 0.45, rb: rl * 0.3, z: z * 0.8, s0: len });
      lobes.push({ c: [kc[0], kc[1], z + (R() - 0.3) * 0.06 * H], r: rr, k: 0.7 + 0.3 * R(), w: [R() * 7, R() * 7] });
    }
  }
  // A crowning clump over the fork, toward the viewer.
  const rt = (0.21 + 0.04 * R()) * H; // the biggest mass of the crown
  lobes.push({ c: [fork[0] + (R() - 0.5) * 0.1 * H, fork[1] - 0.2 * H - rt * 0.75, 0.12 * H], r: rt, k: 1.35, w: [R() * 7, R() * 7] });
  // Keep the whole crown inside the picture.
  // (Each clump on its own, so the rest stay on their limbs: moving them all would leave twigs behind.)
  for (const l of lobes) l.c[1] = Math.max(l.c[1], l.r + 7 * u1);
  for (const l of lobes) l.c[0] = clamp(l.c[0], l.r + 7 * u1, W - l.r - 7 * u1);

  // The crown as a whole, for its own light.
  const x0 = Math.min(...lobes.map((l) => l.c[0] - l.r)),
    x1 = Math.max(...lobes.map((l) => l.c[0] + l.r)),
    y0 = Math.min(...lobes.map((l) => l.c[1] - l.r)),
    y1 = Math.max(...lobes.map((l) => l.c[1] + l.r)),
    C: P2 = [(x0 + x1) / 2, (y0 + y1) / 2],
    CR: P2 = [(x1 - x0) / 2, (y1 - y0) / 2];
  // (A clump is not a disc: its outline bulges and dips a few times round, each clump its own way.)
  const inLobe = (l: Lobe, x: number, y: number) => {
    const a = Math.atan2(y - l.c[1], x - l.c[0]),
      rr = l.r * (0.9 + 0.13 * Math.sin(a * 3 + l.w[0]) + 0.09 * Math.sin(a * 5 + l.w[1]));
    return (x - l.c[0]) ** 2 + (y - l.c[1]) ** 2 < rr * rr;
  };

  // ---------- light ----------
  const N = LEAF.length,
    idx = (l: number) => 0.7 + (N - 2.5) * Math.pow(l, 1.15);
  /** Light on a clump at a point: the crown's facing, the clump's own facing, and shade cast by clumps in front. */
  const lobeLight = (L: Lobe, x: number, y: number): number => {
    const dx = (x - L.c[0]) / L.r,
      dy = (y - L.c[1]) / L.r,
      ln = norm([dx, dy, Math.sqrt(Math.max(0.03, 1 - dx * dx - dy * dy))]),
      gx = (x - C[0]) / CR[0],
      gy = (y - C[1]) / CR[1],
      gn = norm([gx, gy, Math.sqrt(Math.max(0.05, 1 - Math.min(1, gx * gx + gy * gy)))]);
    let l = 0.64 * dot(gn, SUN) + 0.36 * dot(ln, SUN);
    // (The shade side is not one flat dark: the open sky on the far side lights its rims a little.)
    l += 0.16 * Math.max(0, dot(ln, FILL)) * Math.max(0, -dot(gn, SUN) + 0.2);
    // A clump nearer the viewer and toward the sun from here casts its shade on this one.
    for (const M of lobes) {
      if (M === L || M.c[2] <= L.c[2] + 1) continue;
      for (const d of [0.25, 0.6]) {
        if (inLobe(M, x - SUN[0] * M.r * d, y - SUN[1] * M.r * d)) {
          l -= 0.11;
          break;
        }
      }
    }
    return clamp((l + 0.4) / 1.32);
  };

  // ---------- painting, back to front ----------
  const setLeaf = (xi: number, yi: number, sv: number, onlyLeaf = false) => {
    if (xi < 0 || yi < 0 || xi >= W || yi >= H) return;
    if (onlyLeaf && kind[yi * W + xi] !== 1) return;
    shade[yi * W + xi] = 1 + clamp(Math.round(sv), 0, N - 1);
    kind[yi * W + xi] = 1;
  };
  const paintLobe = (L: Lobe) => {
    // Its ground coat: the dark between the leaves, and the dark rim that parts it from the clump behind.
    for (let y = Math.floor(L.c[1] - L.r); y <= L.c[1] + L.r; y++)
      for (let x = Math.floor(L.c[0] - L.r); x <= L.c[0] + L.r; x++) if (inLobe(L, x + 0.5, y + 0.5)) setLeaf(x, y, idx(lobeLight(L, x + 0.5, y + 0.5)) - 2.4);
    // Its tufts, in brick rows, painted from the shade side toward the light.
    const k = u1 * L.k,
      g = 3.7 * k,
      tufts: P2[] = [];
    let row = 0;
    for (let y = L.c[1] - L.r; y < L.c[1] + L.r; y += g * 0.85, row++)
      for (let x = L.c[0] - L.r + (row % 2) * g * 0.5; x < L.c[0] + L.r; x += g) {
        const px = x + (R() - 0.5) * g * 0.5,
          py = y + (R() - 0.5) * g * 0.5;
        if (inLobe(L, px, py)) tufts.push([px, py]);
      }
    tufts.sort((a, b) => b[0] * 0.6 + b[1] - (a[0] * 0.6 + a[1]));
    for (const [tx, ty] of tufts) {
      const lt = lobeLight(L, tx, ty),
        big = 0.7 + 0.65 * R() * R() + (R() < 0.08 ? 0.3 : 0), // mostly small, a few large
        // (Now and then one tuft stands out of the mass and catches more light than its neighbours.)
        sv = idx(lt) + (R() - 0.5) * 0.7 + (R() < 0.1 ? 1 : 0),
        quiet = lt < 0.28 ? 0.55 : 1, // in deep shade the tufts merge into quiet dark shapes
        // (The lowest tufts of a clump hang longer: its underside is a fringe, not a cut.)
        hang = 1 + 0.5 * clamp(((ty - L.c[1]) / L.r - 0.45) / 0.5),
        // A tuft points out from the middle of its clump, and hangs.
        ang = Math.atan2((ty - L.c[1]) / L.r + 0.4, (tx - L.c[0]) / L.r) + (R() - 0.5) * 0.6,
        dx = Math.cos(ang),
        dy = Math.sin(ang),
        Lt = (4.5 + 3 * R()) * k * big * hang,
        Wt = (1.6 + 0.8 * R()) * k * Math.sqrt(big),
        side = -dy * SUN[0] + dx * SUN[1] > 0 ? 1 : -1, // which way across the tuft the sun is
        pix: [number, number, number][] = [],
        m = Math.ceil(Lt + 2);
      for (let yy = Math.floor(ty - m); yy <= ty + m; yy++)
        for (let xx = Math.floor(tx - m); xx <= tx + m; xx++) {
          const rx = xx + 0.5 - tx,
            ry = yy + 0.5 - ty,
            u = rx * dx + ry * dy,
            v = (-rx * dy + ry * dx) * side;
          if (u < -0.5 || u > Lt) continue;
          // A teardrop: widest a third of the way along, drawn to a point.
          const w = Wt * Math.sin(Math.PI * Math.pow(Math.max(0.02, (u + 0.5) / (Lt + 0.5)), 0.62));
          if (Math.abs(v) > w) continue;
          pix.push([xx, yy, (v > w - 1.0 * k ? 1 : v < -(w - 0.9 * k) ? -1.1 : 0) * quiet]);
        }
      for (const [xx, yy] of pix) setLeaf(xx + 1, yy + 1, sv - 2.6, true); // its shadow on what is behind
      for (const [xx, yy, tone] of pix) setLeaf(xx, yy, sv + tone);
    }
  };
  const M = MASS.length;
  const paintMass = (L: Lobe) => {
    // The clump as puffs: a core, a ring round it, a few on its face.
    const puffs: { x: number; y: number; z: number; r: number }[] = [{ x: L.c[0], y: L.c[1], z: 0, r: L.r * 0.7 }],
      n = 10 + Math.floor(R() * 5);
    for (let i = 0; i < n; i++) {
      const a = ((i + R() * 0.8) / n) * Math.PI * 2,
        d = L.r * (0.45 + 0.25 * R());
      puffs.push({ x: L.c[0] + Math.cos(a) * d, y: L.c[1] + Math.sin(a) * d * 0.9, z: Math.sqrt(Math.max(0, L.r * L.r - d * d)) * 0.6 + (R() - 0.5) * L.r * 0.2, r: L.r * (0.22 + 0.13 * R()) });
    }
    const nf = 4 + Math.floor(R() * 3);
    for (let i = 0; i < nf; i++) {
      const a = ((i + R()) / nf) * Math.PI * 2,
        d = L.r * (0.15 + 0.3 * R());
      puffs.push({ x: L.c[0] + Math.cos(a) * d, y: L.c[1] + Math.sin(a) * d, z: L.r * (0.75 + 0.2 * R()), r: L.r * (0.2 + 0.12 * R()) });
    }
    const sd = seed * 31 + Math.round(L.c[0] * 7 + L.c[1] * 13),
      mine: number[] = [];
    for (let y = Math.floor(L.c[1] - L.r * 1.25); y <= L.c[1] + L.r * 1.25; y++)
      for (let x = Math.floor(L.c[0] - L.r * 1.25); x <= L.c[0] + L.r * 1.25; x++) {
        if (x < 0 || y < 0 || x >= W || y >= H) continue;
        const px = x + 0.5,
          py = y + 0.5,
          // (Edges in small round scallops, like leaves in the mass: never a ruled arc.)
          wob = 2.6 * u1 * (0.5 - f1(px / (3.4 * u1), py / (3.4 * u1), sd));
        let bz = -1e9,
          pn: V3 | null = null;
        for (const q of puffs) {
          const dx = px - q.x,
            dy = py - q.y,
            rr = q.r + wob,
            d2 = dx * dx + dy * dy;
          if (rr <= 0 || d2 >= rr * rr) continue;
          const dz = Math.sqrt(rr * rr - d2);
          if (q.z + dz > bz) (bz = q.z + dz), (pn = [dx / rr, dy / rr, dz / rr]);
        }
        if (!pn) continue;
        let l = 0.6 * lobeLight(L, px, py) + 0.4 * clamp((dot(pn, SUN) + 0.4) / 1.32);
        // Each puff's underside, where it turns away from the sun over the puff below: a dark rim.
        if (pn[2] < 0.42 && pn[0] * SUN[0] + pn[1] * SUN[1] < -0.05) l -= 0.17;
        // (The line where one tone meets the next wanders in the same small scallops.)
        l += 0.14 * (0.5 - f1(px / (3.0 * u1), py / (3.0 * u1), sd + 5));
        shade[y * W + x] = 1 + clamp(Math.round(0.3 + Math.pow(clamp(l), 1.35) * (M - 1.15)), 0, M - 1);
        kind[y * W + x] = 3;
        mine.push(y * W + x);
      }
    // Small deliberate marks inside the flat of each tone: a pair of pixels one tone up or down,
    // as a leaf catching light or a gap between leaves. Sparse, and never on a tone's edge.
    const g = 4 * u1;
    for (let y = L.c[1] - L.r * 1.2; y < L.c[1] + L.r * 1.2; y += g)
      for (let x = L.c[0] - L.r * 1.2; x < L.c[0] + L.r * 1.2; x += g) {
        const xi = Math.round(x + (R() - 0.5) * g),
          yi = Math.round(y + (R() - 0.5) * g),
          [dx, dy] = [[1, 0], [1, 1], [0, 1], [-1, 1]][Math.floor(R() * 4)],
          up = R() < 0.55,
          go = R() < 0.6;
        if (!go || xi < 2 || yi < 2 || xi >= W - 2 || yi >= H - 2) continue;
        const i = yi * W + xi,
          j = (yi + dy) * W + xi + dx,
          t = shade[i];
        if (kind[i] !== 3 || kind[j] !== 3 || shade[j] !== t) continue;
        // (Only where the tone is flat all round: the mark sits inside it.)
        let flat = true;
        for (const k of [i - 1, i + 1, i - W, i + W, j - 1, j + 1, j - W, j + W]) if (kind[k] !== 3 || shade[k] !== t) flat = false;
        if (!flat) continue;
        const v = t + (up ? 1 : -1);
        if (v < 1 || v > M) continue;
        shade[i] = shade[j] = v;
      }
  };
  const paintSeg = (S: Seg) => {
    const ax = S.a[0],
      ay = S.a[1],
      bx = S.b[0],
      by = S.b[1],
      len = Math.hypot(bx - ax, by - ay) || 1,
      ux = (bx - ax) / len,
      uy = (by - ay) / len,
      rm = Math.max(S.ra, S.rb) + 1;
    for (let y = Math.floor(Math.min(ay, by) - rm); y <= Math.max(ay, by) + rm; y++)
      for (let x = Math.floor(Math.min(ax, bx) - rm); x <= Math.max(ax, bx) + rm; x++) {
        if (x < 0 || y < 0 || x >= W || y >= H) continue;
        const px = x + 0.5 - ax,
          py = y + 0.5 - ay,
          t = clamp((px * ux + py * uy) / len),
          r = S.ra + (S.rb - S.ra) * t,
          ox = px - ux * len * t,
          oy = py - uy * len * t,
          d = Math.hypot(ox, oy);
        if (d >= r) continue;
        const u = (ox * -uy + oy * ux) / r, // across the limb, -1..1
          n = norm([-uy * u, ux * u, Math.sqrt(Math.max(0, 1 - u * u))]),
          along = (S.s0 + len * t) / u1,
          // The grain runs along the limb and winds slowly round it: dark furrows, a lit ridge by each.
          g0 = Math.sin(u * 3.4 + along * 0.2 + seed + 1.2 * Math.sin(along * 0.09)),
          grain = Math.abs(g0) < 0.2 ? -1.5 : g0 > 0.78 ? 0.6 : 0,
          // (Under the crown the wood is in its shade.)
          under = y + 0.5 < y1 ? 0.3 * clamp((y1 - y) / (0.12 * H)) : 0,
          toe = S.root && t < 0.5 && Math.abs(Math.sin(u * 4.5 + seed)) < 0.25 ? -1.5 : 0,
          l = clamp((dot(n, SUN) + 0.3) / 1.3) * 0.95 - under;
        shade[y * W + x] = 1 + clamp(Math.round(0.6 + l * (WOOD.length - 1.6) + grain + toe), 0, WOOD.length - 1);
        kind[y * W + x] = 2;
      }
  };
  const order: ({ z: number; lobe: Lobe } | { z: number; seg: Seg })[] = [...lobes.map((lobe) => ({ z: lobe.c[2], lobe })), ...segs.map((seg) => ({ z: seg.z - 0.01, seg }))];
  order.sort((a, b) => a.z - b.z);
  // (All the wood first, then the clumps back to front: a limb shows in the gaps and under the
  // crown, and never lies across the leaves in front of it.)
  for (const o of order) if ("seg" in o) paintSeg(o.seg);
  for (const o of order) if ("lobe" in o) style === "masses" ? paintMass(o.lobe) : paintLobe(o.lobe);
  if (style === "masses") {
    // No stray pixels: a leaf pixel whose tone none of its four neighbours share takes theirs.
    const prev = shade.slice();
    for (let y = 1; y < H - 1; y++)
      for (let x = 1; x < W - 1; x++) {
        const i = y * W + x;
        if (kind[i] !== 3) continue;
        const nb = [i - 1, i + 1, i - W, i + W].filter((k) => kind[k] === 3).map((k) => prev[k]);
        if (nb.length < 3 || nb.includes(prev[i])) continue;
        shade[i] = nb.sort((a, b) => nb.filter((v) => v === b).length - nb.filter((v) => v === a).length)[0];
      }
  }
  return { W, H, shade, kind };
}

if (process.argv[1]?.endsWith("tufttree.ts")) {
  const args = process.argv.slice(2),
    arg = (n: string, d: string) => args.find((a) => a.startsWith(`--${n}=`))?.split("=")[1] ?? d,
    outFile = args.find((a) => !a.startsWith("--")) ?? "/tmp/tufttree.png",
    H = Number(arg("h", "128")),
    S = Number(arg("scale", "4")),
    styles = arg("style", "tufts") === "both" ? (["masses", "tufts"] as const) : ([arg("style", "tufts")] as ("tufts" | "masses")[]),
    trees = styles.flatMap((st) => arg("seeds", "1,2,3").split(",").map((s) => tuftTree(H, Number(s), st))),
    cw = trees[0].W + 6,
    Wt = cw * trees.length * S,
    Ht = (H + 6) * S,
    img = new Uint8ClampedArray(Wt * Ht * 4),
    bg = hex(arg("bg", "#9fb4c4"));
  for (let i = 0; i < Wt * Ht; i++) img.set([...bg, 255], i * 4);
  trees.forEach((t, k) => {
    for (let y = 0; y < t.H; y++)
      for (let x = 0; x < t.W; x++) {
        const v = t.shade[y * t.W + x];
        if (!v) continue;
        const c = [...hex((t.kind[y * t.W + x] === 2 ? WOOD : t.kind[y * t.W + x] === 3 ? MASS : LEAF)[v - 1]), 255];
        for (let dy = 0; dy < S; dy++) for (let dx = 0; dx < S; dx++) img.set(c, (((y + 3) * S + dy) * Wt + (k * cw + 3 + x) * S + dx) * 4);
      }
  });
  console.log(png(outFile, Wt, Ht, img, 1));
}

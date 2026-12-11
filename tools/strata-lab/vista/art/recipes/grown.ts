// Prototype (the tree sprites proposal): trees grown, not placed, and drawn at the size they are
// shown, with foliage in three levels.
//
// - Skeleton: the oak's limbs grow toward points scattered in its crown (space colonization,
//   Runions et al. 2007); the spruce has whorls of drooping branches up a straight leader. Limb
//   thickness by the pipe model (r^n = r1^n + r2^n). All in units of the tree's height, from the
//   seed, so the same tree comes out at every size.
// - Foliage: (1) the crown as one lit volume over a dark core; (2) clumps on the twigs, each with a
//   lit lip and a shadow beneath (the kit's cluster marks); (3) leaf marks of a fixed pixel size,
//   evenly spread (dart throwing), each lit from the volume under it: a lit edge toward the light, a
//   dark pixel cast below. Marks on the outline add to it, so the silhouette is made of leaves.
// - Size: a tree is drawn at the size asked. Small drawings get fewer shades and smaller or no
//   leaf marks; the skeleton, clumps and light are the same at every size.
import { M } from "../../../../../engine/strata/world";
import { Form, type Mark, type V3, hash, norm, rng } from "../kit";
import { rampHex } from "../palette";
import { style } from "../style";
import { type BarkKind, barkMarks, barkTex } from "./bark";

interface Node {
  p: V3;
  parent: number;
  kids: number;
  r: number;
}
const d3 = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** Grow `nodes` toward the points (space colonization): each node grows a step D toward the mean
 * direction of the points within `di` that are nearer to it than to any other node; a point is
 * removed once a node comes within `dk`. `g` biases growth (up, out). */
function colonize(pts: V3[], nodes: Node[], D: number, di: number, dk: number, g: V3, maxIter = 120) {
  const near = new Int32Array(pts.length).fill(-1),
    dist = new Float64Array(pts.length).fill(Infinity),
    alive = new Uint8Array(pts.length).fill(1),
    kids = new Map<number, number[]>();
  let seen = 0;
  for (let it = 0; it < maxIter; it++) {
    for (let k = 0; k < pts.length; k++) {
      if (!alive[k]) continue;
      for (let n = seen; n < nodes.length; n++) {
        const d = d3(pts[k], nodes[n].p);
        if (d < dist[k]) (dist[k] = d), (near[k] = n);
      }
      if (dist[k] < dk) alive[k] = 0;
    }
    seen = nodes.length;
    const pull = new Map<number, V3>();
    for (let k = 0; k < pts.length; k++) {
      if (!alive[k] || dist[k] > di) continue;
      const n = near[k],
        p = nodes[n].p,
        v = pull.get(n) ?? [0, 0, 0];
      v[0] += (pts[k][0] - p[0]) / dist[k];
      v[1] += (pts[k][1] - p[1]) / dist[k];
      v[2] += (pts[k][2] - p[2]) / dist[k];
      pull.set(n, v);
    }
    let grew = 0;
    for (const [n, v] of pull) {
      if (Math.hypot(v[0], v[1], v[2]) < 1e-6) continue;
      const nv = norm(v),
        dir = norm([nv[0] + g[0], nv[1] + g[1], nv[2] + g[2]]),
        p = nodes[n].p,
        q: V3 = [p[0] + dir[0] * D, p[1] + dir[1] * D, p[2] + dir[2] * D];
      // (Not where this node already grew a twig: the same pull can repeat a step.)
      if ((kids.get(n) ?? []).some((c) => d3(nodes[c].p, q) < D * 0.3)) continue;
      kids.set(n, [...(kids.get(n) ?? []), nodes.length]);
      nodes.push({ p: q, parent: n, kids: 0, r: 0 });
      nodes[n].kids++;
      grew++;
    }
    if (!grew) break;
  }
}

/** Limb radii by the pipe model: every tip 1, each limb r^n = sum of the r^n it carries; scaled so
 * the foot has radius `foot`. Children always come after their parent in `nodes`. */
function pipe(nodes: Node[], n: number, foot: number) {
  const acc = new Float64Array(nodes.length);
  for (let i = nodes.length - 1; i >= 0; i--) {
    nodes[i].r = acc[i] > 0 ? acc[i] ** (1 / n) : 1;
    if (nodes[i].parent >= 0) acc[nodes[i].parent] += nodes[i].r ** n;
  }
  const k = foot / nodes[0].r;
  for (const m of nodes) m.r *= k;
}

/** A leaf mark: the pixels of one leaf, (dx, dy) from its centre, y down. */
type Shape = [number, number][];
const grid = (rows: string[]): Shape => rows.flatMap((row, y) => [...row].flatMap((c, x) => (c === "#" ? [[x - (row.length >> 1), y - (rows.length >> 1)] as [number, number]] : [])));
const LEAVES: Record<string, { small: Shape[]; big: Shape[]; large: Shape[] }> = {
  // Rounded lobes for broadleaves.
  broad: {
    small: [grid(["##", "##"]), grid(["###", ".#."]), grid([".#", "##", "#."])],
    big: [grid([".##.", "####", ".##."]), grid([".#.", "###", "##."]), grid(["##.", "###", ".##"])],
    large: [grid([".##..", "####.", "#####", ".###."]), grid(["..##.", ".####", "#####", ".##.."]), grid([".###.", "#####", "####.", ".#..."])],
  },
  // Short drooping strokes for needles.
  needle: {
    small: [grid(["##.", "..#"]), grid([".##", "#.."]), grid(["###"])],
    big: [grid(["##..", ".##.", "...#"]), grid(["..##", ".##.", "#..."]), grid(["###.", "...#"]), grid([".###", "#..."])],
    large: [grid(["###...", ".####.", "....##"]), grid(["...###", ".####.", "##...."]), grid(["#####.", "...###"]), grid([".#####", "###..."])],
  },
};

/** Leaf marks over the foliage, `spacing` px apart (dart throwing), each lit from the shade under
 * it: its pixels at that shade, those exposed toward the light (up-left) one lighter, a pixel cast
 * below-right one darker. Marks may grow past the foliage's edge by joining it, never apart. */
function leafMarks(kind: "broad" | "needle", H: number): Mark | undefined {
  if (H < 32) return undefined;
  const set = H < 72 ? LEAVES[kind].small : H < 140 ? LEAVES[kind].big : LEAVES[kind].large,
    // (Close enough that leaves cover most of a clump, the darker ground showing only between them.)
    spacing = H < 72 ? 2.2 : H < 140 ? 2.8 : 3.6;
  return (f, shade, _light, seed) => {
    const L = M.LEAF,
      cand: number[] = [];
    for (let i = 0; i < shade.length; i++) if (f.mat[i] === L) cand.push(i);
    cand.sort((a, b) => hash(a, 3, seed) - hash(b, 3, seed));
    const cell = new Map<number, number[]>(),
      key = (x: number, y: number) => Math.floor(x / spacing) * 4096 + Math.floor(y / spacing),
      marks: number[] = [];
    for (const i of cand) {
      const x = i % f.w,
        y = (i - x) / f.w;
      let ok = true;
      for (let gy = -1; gy <= 1 && ok; gy++)
        for (let gx = -1; gx <= 1 && ok; gx++)
          for (const j of cell.get(key(x + gx * spacing, y + gy * spacing)) ?? []) {
            const jx = j % f.w,
              jy = (j - jx) / f.w;
            if ((jx - x) ** 2 + (jy - y) ** 2 < spacing * spacing) ok = false;
          }
      if (!ok) continue;
      marks.push(i);
      const k = key(x, y);
      cell.set(k, [...(cell.get(k) ?? []), i]);
    }
    // The foliage between leaves a shade down: the leaves carry the light (leaves over a dark core).
    const lit = shade.slice(),
      out = shade.slice(),
      on = (x: number, y: number) => x >= 0 && y >= 0 && x < f.w && y < f.h;
    for (let i = 0; i < out.length; i++) if (f.mat[i] === L) out[i] = Math.max(1, lit[i] - (lit[i] >= 3 ? 1 : 0));
    for (const i of marks) {
      const x = i % f.w,
        y = (i - x) / f.w,
        s = lit[i],
        shape = set[Math.floor(hash(i, 7, seed) * set.length)],
        body = new Set(shape.map(([dx, dy]) => `${dx},${dy}`));
      for (const [dx, dy] of shape) {
        const X = x + dx,
          Y = y + dy;
        if (!on(X, Y)) continue;
        const j = Y * f.w + X;
        if (f.mat[j] !== L) {
          // Past the edge: only where it joins the foliage, so the outline is made of leaves.
          if (f.mat[j] || ![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => on(X + a, Y + b) && f.mat[(Y + b) * f.w + X + a] === L)) continue;
          f.mat[j] = L;
          f.z[j] = f.z[i];
          f.piece[j] = f.piece[i];
          f.grp[j] = f.grp[i];
        }
        // The leaf's top catches the light.
        const edge = !body.has(`${dx},${dy - 1}`);
        // (Leaves on the lit side of the crown a shade brighter, so the volume still reads through them.)
        out[j] = Math.max(1, Math.min(6, s + (s >= 4 ? 1 : 0) + (edge && s < 5 ? 1 : 0)));
      }
    }
    shade.set(out);
    // (No lone pixels: a pixel whose neighbours all share another shade takes it.)
    f.clean(shade);
  };
}

/** Fewer shades for small drawings: a few clear shapes, not a speckle. */
function fewerShades(H: number): Mark | undefined {
  const map = H < 32 ? [0, 1, 2, 2, 4, 4, 5] : H < 64 ? [0, 1, 2, 3, 4, 5, 5] : null;
  if (!map) return undefined;
  return (f, shade) => {
    for (let i = 0; i < shade.length; i++) if (f.mat[i]) shade[i] = map[shade[i]];
  };
}
const both = (a?: Mark, b?: Mark): Mark | undefined => (a && b ? (f, s, l, sd) => (a(f, s, l, sd), b(f, s, l, sd)) : (a ?? b));

/** Draw the limbs of a grown skeleton, H px tall. */
/** The limbs, up to `hideAbove` into the crown; above that the foliage hides them (drawn, they show
 * only as brown stubs in the gaps between clumps). */
function limbs(f: Form, nodes: Node[], H: number, g: number, crownBase: number, hideAbove = 1) {
  for (let i = 1; i < nodes.length; i++) {
    const m = nodes[i],
      p = nodes[m.parent];
    // (Twigs under a pixel wide only make specks between the leaves of a small tree.)
    if (m.r * H < 0.35 && m.kids === 0) continue;
    // (Inside the crown, limbs under a pixel and a half would show only as brown specks between clumps.)
    if (m.p[1] > crownBase + 0.04 && m.r * H < 1.5) continue;
    if (p.p[1] > crownBase + hideAbove) continue;
    // Limbs in the crown lit with it: shaded where the crown is deep, not bright as the open trunk.
    f.tube([p.p[0] * H, p.p[1] * H, p.p[2] * H], [m.p[0] * H, m.p[1] * H, m.p[2] * H], Math.min(p.r, m.r * 1.4) * H, m.r * H, M.WOOD, { group: m.p[1] > crownBase ? g : -1 });
  }
}

/** Twig tips gathered into clumps `size` apart: each clump's centre, and (fourth) how far its
 * farthest tip lies from it, so the clump can be drawn to cover every tip. */
function clumps(nodes: Node[], size: number): [number, number, number, number][] {
  const tips = nodes.filter((m, i) => i > 0 && m.kids === 0).map((m) => m.p),
    used = new Uint8Array(tips.length),
    out: V3[] = [];
  const order = tips.map((_, i) => i).sort((a, b) => tips[b][1] - tips[a][1]);
  for (const i of order) {
    if (used[i]) continue;
    const c: V3 = [0, 0, 0],
      mine: V3[] = [];
    tips.forEach((t, j) => {
      if (!used[j] && d3(t, tips[i]) < size) (used[j] = 1), (c[0] += t[0]), (c[1] += t[1]), (c[2] += t[2]), mine.push(t);
    });
    const m: V3 = [c[0] / mine.length, c[1] / mine.length, c[2] / mine.length];
    out.push([m[0], m[1], m[2], Math.max(...mine.map((t) => Math.hypot(t[0] - m[0], t[1] - m[1])))]);
  }
  return out;
}

function finish(f: Form, H: number, seed: number, leaf: string, wood: string, bark: BarkKind, kind: "broad" | "needle") {
  const u = H >= 150 ? 2 : 1;
  return f.draw(
    { [M.WOOD]: rampHex(wood), [M.LEAF]: rampHex(leaf) },
    {
      seed,
      unit: u,
      marks: { [M.WOOD]: barkMarks(bark, u, H) },
      tex: { [M.WOOD]: barkTex(bark) },
      // (Cast shadows short: the crown's own volume already darkens its far side.)
      shadows: Math.round(H * 0.06),
      tone: { [M.LEAF]: 0.04 },
      cavity: { [M.WOOD]: 1 },
      contact: [3, 0.12],
      after: both(leafMarks(kind, H), fewerShades(H)),
    },
  );
}

/** An oak, grown. */
export function grownOak(H: number, seed: number, o: { leaf?: string } = {}) {
  const R = rng(seed * 101 + 17),
    S = style(),
    f = Form.forHeight(H, 1.8),
    habit = ["round", "spread", "spread", "lean", "oval", "twin"][Math.floor(R() * 6)],
    wide = (0.85 + 0.3 * R()) / S.shape.slender,
    side = R() < 0.5 ? -1 : 1,
    lean = habit === "lean" ? side * (0.08 + 0.06 * R()) : (R() - 0.5) * 0.06,
    c: V3 = [lean, habit === "spread" ? 0.62 : habit === "oval" ? 0.58 : 0.6, 0],
    rad: V3 =
      habit === "spread" ? [0.5 * wide, 0.27, 0.4 * wide] : habit === "oval" ? [0.3 * wide, 0.38, 0.28 * wide] : [0.4 * wide, 0.33, 0.34 * wide],
    base = c[1] - rad[1] * (habit === "spread" ? 1.1 : 0.85),
    nodes: Node[] = [];
  // The trunk, up into the crown.
  const D = 0.025;
  for (let y = 0, k = 0; y <= base + 1e-6; y += D, k++) nodes.push({ p: [lean * (y / base) ** 2, y, 0], parent: k - 1, kids: 0, r: 0 });
  for (let k = 0; k < nodes.length - 1; k++) nodes[k].kids = 1;
  // A twin: a second stem from low on the trunk, out to the other side.
  if (habit === "twin") {
    const at = Math.max(1, Math.round(nodes.length * 0.25)),
      top = nodes.length;
    let prev = at;
    for (let k = 1; k <= top - at; k++) {
      const q = k / (top - at);
      nodes.push({ p: [nodes[at].p[0] + side * 0.12 * q, nodes[at].p[1] + (base - nodes[at].p[1]) * q, 0.02 * q], parent: prev, kids: 0, r: 0 });
      nodes[prev].kids++;
      prev = nodes.length - 1;
    }
  }
  // Points through the crown (its upper part a little denser), and growth toward them.
  const pts: V3[] = [];
  while (pts.length < 260) {
    const q: V3 = [R() * 2 - 1, R() * 2 - 1, R() * 2 - 1];
    if (q[0] ** 2 + q[1] ** 2 + q[2] ** 2 > 1 || (q[1] < -0.2 && R() < 0.5)) continue;
    pts.push([c[0] + q[0] * rad[0], c[1] + q[1] * rad[1], q[2] * rad[2]]);
  }
  colonize(pts, nodes, D, 0.24, 0.05, [0, 0.12, 0]);
  pipe(nodes, 2.4, 0.042 * (0.9 + 0.2 * R()));
  // The volume: one group over the crown; the limbs in it; a dark core behind; clumps on the twigs.
  const g = f.group([c[0] * H, c[1] * H, 0], [rad[0] * H * 1.1, rad[1] * H * 1.15, rad[2] * H], S.key === "c" ? 0.45 : 0.3, 0.35);
  limbs(f, nodes, H, g, base + 0.03, 0.08);
  f.blob([c[0] * H, c[1] * H, -rad[2] * H * 0.35], [rad[0] * H * 0.75, rad[1] * H * 0.7, rad[2] * H * 0.5], M.LEAF, { group: g, ragged: 0.12, seed });
  const size = 0.07;
  clumps(nodes, size).forEach((p, k) => {
    // Clumps of uneven size: a few large masses among smaller ones.
    // (Never smaller than reaches its farthest twig tip, so no twig pokes out.)
    const r = Math.max(size * (0.6 + 0.7 * hash(k, 1, seed) ** 2), p[3] / 0.85 + 0.01) * H;
    f.blob([p[0] * H, p[1] * H, p[2] * H], [r * 1.15, r * 0.9, r], M.LEAF, { group: g, ragged: 0.1, seed: seed + k });
  });
  return finish(f, H, seed, o.leaf ?? "#4a7428", "#5a4636", "furrow", "broad");
}

/** A spruce, grown: whorls of drooping branches up a straight leader. */
export function grownSpruce(H: number, seed: number, o: { leaf?: string } = {}) {
  const R = rng(seed * 103 + 29),
    S = style(),
    f = Form.forHeight(H, 1.2),
    W = (0.21 + 0.05 * R()) / S.shape.slender,
    D = 0.022,
    base = 0.08 + 0.04 * R(),
    top = 0.97,
    nodes: Node[] = [];
  // The leader, straight to the top.
  for (let y = 0, k = 0; y <= top + 1e-6; y += D, k++) nodes.push({ p: [0, y, 0], parent: k - 1, kids: k ? 0 : 0, r: 0 });
  for (let k = 0; k < nodes.length - 1; k++) nodes[k].kids = 1;
  const trunkAt = (y: number) => Math.min(nodes.length - 1, Math.round(y / D));
  // Whorls of branches, shorter toward the top, drooping and turning up at the tips; side shoots.
  let last = base;
  for (let y = base; y < top - 0.04; y += 0.04 + 0.035 * R()) {
    last = y;
    const t = (y - base) / (top - base),
      L = W * (1 - t) ** 0.85 * (0.8 + 0.4 * R()) + 0.02,
      k = 3 + Math.floor(R() * 4),
      turn = R() * Math.PI * 2;
    for (let b = 0; b < k; b++) {
      // (Each branch its own length and droop; now and then one lost.)
      if (R() < 0.12) continue;
      const a = turn + (b / k) * Math.PI * 2 + (R() - 0.5) * 0.7,
        dir: V3 = [Math.cos(a), 0, Math.sin(a)],
        bl = L * (0.7 + 0.5 * R()),
        droop = 0.25 + 0.25 * R(),
        steps = Math.max(2, Math.ceil(bl / D));
      let prev = trunkAt(y);
      for (let s = 1; s <= steps; s++) {
        const q = s / steps,
          p: V3 = [dir[0] * bl * q, y - bl * droop * q ** 1.6 + bl * 0.12 * q ** 4, dir[2] * bl * q];
        nodes.push({ p, parent: prev, kids: 0, r: 0 });
        nodes[prev].kids++;
        prev = nodes.length - 1;
        // Side shoots on every other step, out at an angle, a little shorter each.
        if (s % 2 === 0 && s < steps)
          for (const side of [-1, 1]) {
            const sa = a + side * 1.0,
              sl = bl * 0.28 * (1 - q * 0.5),
              sp: V3 = [p[0] + Math.cos(sa) * sl, p[1] - sl * 0.25, p[2] + Math.sin(sa) * sl];
            nodes.push({ p: sp, parent: prev, kids: 0, r: 0 });
            nodes[prev].kids++;
          }
      }
    }
  }
  pipe(nodes, 2.5, 0.03);
  // The volume: a cone; the leader and branches in it; a dark core along the leader; pads of needles.
  const g = f.group([0, 0.52 * H, 0], [W * H * 1.05, 0.5 * H, W * H], 0.4, 0.35);
  limbs(f, nodes, H, g, base, 0.02);
  // (The core, a narrow cone of needles, stands where the leader is, so no trunk shows between tiers.)
  for (let y = base; y < top - 0.06; y += 0.05) {
    const t = (y - base) / (top - base);
    f.blob([0, y * H, 0], [W * H * 0.35 * (1 - t) + 0.02 * H, 0.04 * H, W * H * 0.3 * (1 - t) + 0.02 * H], M.LEAF, { group: g, ragged: 0.1, seed: seed + y * 1000 });
  }
  nodes.forEach((m, i) => {
    if (i === 0 || m.p[0] === 0) return;
    const pad = 0.03 * (0.8 + 0.4 * hash(i, 2, seed)) * H;
    f.blob([m.p[0] * H, m.p[1] * H, m.p[2] * H], [pad * 1.5, pad * 0.6, pad], M.LEAF, { group: g, ragged: 0.12, seed: seed + i });
  });
  // The tip.
  // (Narrow, and set down into the last whorl: a round tip reads as a bud sitting on top.)
  // (From the last whorl to the top: no bare leader between them.)
  // (A small cone, widening down into the last whorl: not an oval on a stalk.)
  for (let y = top - 0.015, k = 0; y > last - 0.03; y -= 0.014, k++) {
    const w = (0.012 + 0.35 * (top - y) * W) * H;
    f.blob([0, y * H, 0], [w, 0.018 * H, w], M.LEAF, { group: g, ragged: 0.08, seed: seed + 50 + k });
  }
  return finish(f, H, seed, o.leaf ?? "#24402f", "#4a3a2e", "plates", "needle");
}

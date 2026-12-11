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
import { Form, type Mark, type V3, hash, noise, norm, rng } from "../kit";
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
/** `from`: which of the starting nodes may grow (default all); nodes grown later always may. */
function colonize(pts: V3[], nodes: Node[], D: number, di: number, dk: number, g: V3, maxIter = 120, from?: (n: number) => boolean) {
  const start = nodes.length;
  const near = new Int32Array(pts.length).fill(-1),
    dist = new Float64Array(pts.length).fill(Infinity),
    alive = new Uint8Array(pts.length).fill(1),
    kids = new Map<number, number[]>();
  let seen = 0;
  for (let it = 0; it < maxIter; it++) {
    for (let k = 0; k < pts.length; k++) {
      if (!alive[k]) continue;
      for (let n = seen; n < nodes.length; n++) {
        if (from && n < start && !from(n)) continue;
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
  // Broad leaves: almonds, some tipped one way or the other.
  broad: {
    small: [grid(["##", "##"]), grid([".##", "##."]), grid(["##.", ".##"])],
    big: [grid([".##.", "####", ".##.", ".#.."]), grid(["..##", ".###", ".##.", ".#.."]), grid(["##..", "###.", ".##.", "..#."])],
    large: [grid([".###.", "#####", "#####", ".###.", "..#.."]), grid(["..##.", ".####", "####.", ".##..", ".#..."]), grid([".##..", ".####", "..###", "...##", "...#."]), grid(["####.", "#####", ".###.", "..#.."])],
  },
  // Needles: short sprays drooping outward.
  needle: {
    small: [grid(["##.", ".##"]), grid([".##", "##."]), grid(["###"])],
    big: [grid(["###.", ".###"]), grid([".###", "###."]), grid(["####"])],
    large: [grid(["####..", ".#####", "....##"]), grid(["..####", "#####.", "##...."]), grid(["#####.", ".#####"]), grid([".#####", "#####."])],
  },
};

/** Leaves over the foliage, `spacing` px apart (dart throwing), close enough to overlap. Each is
 * painted at the shade under it, its edges toward the light (up and left) a shade lighter on the lit
 * side of the crown, and a dark line under it where it overhangs the leaf below. Painted top to
 * bottom, each leaf lies over the one above it, so they read as overlapping leaves, not dots. Leaves
 * may grow past the foliage's edge by joining it, never apart. */
function leafMarks(kind: "broad" | "needle", H: number): Mark | undefined {
  if (H < 32) return undefined;
  const set = H < 72 ? LEAVES[kind].small : H < 140 ? LEAVES[kind].big : LEAVES[kind].large,
    spacing = H < 72 ? 2 : H < 140 ? 3 : 4;
  return (f, shade, _light, seed) => {
    const L = M.LEAF,
      cand: number[] = [];
    // Only along the crown's outline: leaf shapes break its edge, so the silhouette reads as leaves;
    // inside, the bunches carry the form.
    // (Not at the very top: a leaf there sticks out of the tip like a flag.)
    let top = 0;
    while (top < f.h && !f.mat.subarray(top * f.w, (top + 1) * f.w).includes(L)) top++;
    for (let i = 0; i < shade.length; i++) {
      if (f.mat[i] !== L) continue;
      const x = i % f.w,
        y = (i - x) / f.w;
      if (y < top + spacing * 2) continue;
      // (Needles hang from under each tier, not out of its sides, where they read as loose dashes.)
      if (kind === "needle" && !(y + 1 < f.h && f.mat[i + f.w] !== L)) continue;
      if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => x + a < 0 || y + b < 0 || x + a >= f.w || y + b >= f.h || f.mat[(y + b) * f.w + x + a] !== L)) cand.push(i);
    }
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
    // Top to bottom: lower leaves overlap the ones above.
    marks.sort((a, b) => Math.floor(a / f.w) - Math.floor(b / f.w) || a - b);
    const lit = shade.slice(),
      out = shade.slice(),
      on = (x: number, y: number) => x >= 0 && y >= 0 && x < f.w && y < f.h;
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
        // Edges toward the light catch it, on the lit side of the crown only (shadow stays a mass).
        out[j] = Math.max(out[j], s);
      }
    }
    shade.set(out);
    // (No lone pixels: a pixel whose neighbours all share another shade takes it.)
    f.clean(shade);
  };
}

/** Leaf bunches over a clump's face (the third level, between clump and leaf): small blobs, each
 * lit as its own round mass within the crown's light, so the clump reads as bunches of leaves. */
function bunches(f: Form, c: V3, r: V3, H: number, g: number, seed: number) {
  const br = 0.03 * H;
  if (br < 2.5) return;
  const R = rng(seed),
    n = Math.round(((r[0] * r[1]) / (br * br)) * 0.6);
  for (let k = 0; k < n; k++) {
    // On the clump's surface, facing out toward the viewer.
    const a = R() * Math.PI * 2,
      t = Math.sqrt(R()) * 0.85,
      x = Math.cos(a) * t,
      y = Math.sin(a) * t,
      z = Math.sqrt(Math.max(0, 1 - x * x - y * y)),
      s = br * (0.75 + 0.5 * R());
    f.blob([c[0] + x * r[0], c[1] + y * r[1], c[2] + z * r[2] * 0.85], [s * 1.2, s * 0.9, s], M.LEAF, { group: g, ragged: 0.15, seed: seed + k });
  }
}

/** Light thrown back up from the ground into the crown's shadow: in the darkest shades, each clump's
 * and bunch's own face turned down toward the ground a shade lighter, so a shadowed crown still shows
 * its bunches rather than lying as one flat dark patch. */
function bounce(H: number): Mark | undefined {
  if (H < 48) return undefined;
  return (f, shade) => {
    for (let i = 0; i < shade.length; i++) {
      if (f.mat[i] !== M.LEAF || shade[i] > 2) continue;
      const ny = f.n[i * 3 + 1],
        nz = f.n[i * 3 + 2],
        nx = f.n[i * 3];
      // (Toward the ground and a little toward the viewer, away from the sun's side.)
      if (-ny * 0.6 + nz * 0.5 + nx * 0.3 > 0.62) shade[i]++;
    }
  };
}

/** Oak leaves drawn pixel by pixel, drooping and leaning out (y down). Each pixel has a job:
 * h the leaf's top catching the light, # its body, d its tip turning into shadow. Leaves on the right
 * of the crown are these mirrored. */
const OAK: Record<string, string[][]> = {
  big: [
    [".hh..", "hh##.", "h###d", ".##d.", "..d.."],
    ["..hh.", ".hh#h", "h###d", ".#dd.", ".d..."],
    [".hhh.", "hh##h", "####d", ".#d#.", ".d.d."],
  ],
  large: [
    ["..hh...", ".hhh#..", "hh####.", "h#####d", ".####d.", "..#dd..", "...d..."],
    ["...hh..", "..hh##.", ".hh###.", "h####d.", "####dd.", ".#dd...", ".d....."],
    ["..hhh..", ".hh###.", "hh####d", "######d", ".##d##.", "..d..d."],
    [".hh....", "hhh#...", "h####..", "#####d.", ".####d.", "..##dd.", "....d.."],
  ],
};
type Px = [number, number, number]; // dx, dy, role: 1 lit top, 0 body, -1 tip in shadow
const leafSet = (rows: string[][]) =>
  rows.map((r) => {
    const px: Px[] = r.flatMap((row, y) =>
      [...row].flatMap((ch, x) => (ch === "." ? [] : [[x - (row.length >> 1), y - (r.length >> 1), ch === "h" ? 1 : ch === "d" ? -1 : 0] as Px])),
    );
    return { left: px, right: px.map(([x, y, k]) => [-x, y, k] as Px) };
  });

/** The crown painted as leaves. The lit crown (clumps, bunches, bounce) decides each leaf's tone and
 * which way it leans; leaves are laid over it back to front, close enough to overlap like scales:
 * each its lit top a shade up where the crown is in light, its tip a shade down, a dark gap under it
 * where it overhangs. The outline is the leaves' own points. Where no leaf falls, deep inside is a
 * dark gap, and near the edge the sky shows through. */
function leafPaint(H: number): Mark | undefined {
  // (Smaller, leaves of a pixel or two only speckle: the bunches carry it.)
  if (H < 64) return undefined;
  const set = leafSet(H < 140 ? OAK.big : OAK.large),
    // (Close enough that each tuft overlaps the next like scales.)
    spacing = H < 140 ? 3 : 4.2;
  return (f, shade, _light, seed) => {
    const L = M.LEAF,
      W = f.w,
      N = f.mat.length,
      on = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < f.h,
      mask = new Uint8Array(N);
    let sx = 0,
      sy = 0,
      sn = 0,
      x0 = W,
      x1 = 0,
      y0 = f.h,
      y1 = 0;
    for (let i = 0; i < N; i++)
      if (f.mat[i] === L) {
        const x = i % W,
          y = (i - x) / W;
        (mask[i] = 1), (sx += x), (sy += y), sn++;
        (x0 = Math.min(x0, x)), (x1 = Math.max(x1, x)), (y0 = Math.min(y0, y)), (y1 = Math.max(y1, y));
      }
    const cx = sx / Math.max(1, sn),
      cy = sy / Math.max(1, sn),
      rx = Math.max(1, (x1 - x0) / 2),
      ry = Math.max(1, (y1 - y0) / 2);
    // The crown as one mass in the light: its upper side toward the sun up to two shades lighter, its
    // underside away from it two darker, so the whole reads before its leaves do.
    const mass = (x: number, y: number) => {
      const u = (x - cx) / rx,
        w = (y - cy) / ry;
      // (Down by one at most: two would sink the shadow side into one flat dark.)
      return Math.max(-1, Math.min(2, Math.round((-u * 0.55 - w * 0.85) * 1.6)));
    };
    // How far in from the crown's edge each leaf pixel is (a few px is all that matters).
    const depth = new Uint8Array(N);
    for (let i = 0; i < N; i++) depth[i] = mask[i] ? 9 : 0;
    for (let pass = 0; pass < 4; pass++)
      for (let i = 0; i < N; i++) {
        if (!mask[i]) continue;
        const x = i % W,
          y = (i - x) / W;
        let m = depth[i];
        // (Wood next to it is not the crown's edge: no sky opens round a limb.)
        for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const j = (y + b) * W + x + a;
          m = Math.min(m, !on(x + a, y + b) ? 1 : f.mat[j] === M.WOOD ? 9 : depth[j] + 1);
        }
        depth[i] = m;
      }
    // Where the leaves go: evenly, close enough to overlap (dart throwing; a cell holds one leaf).
    const order = new Float64Array(N);
    const cand: number[] = [];
    for (let i = 0; i < N; i++) if (mask[i]) (cand.push(i), (order[i] = hash(i, 3, seed)));
    cand.sort((a, b) => order[a] - order[b]);
    const cs = spacing / Math.SQRT2,
      gw = Math.ceil(W / cs) + 1,
      gh = Math.ceil(f.h / cs) + 1,
      cell = new Int32Array(gw * gh).fill(-1),
      reach = Math.ceil(spacing / cs),
      leaves: number[] = [];
    for (const i of cand) {
      const x = i % W,
        y = (i - x) / W,
        gx0 = Math.floor(x / cs),
        gy0 = Math.floor(y / cs);
      let ok = true;
      for (let gy = Math.max(0, gy0 - reach); gy <= Math.min(gh - 1, gy0 + reach) && ok; gy++)
        for (let gx = Math.max(0, gx0 - reach); gx <= Math.min(gw - 1, gx0 + reach) && ok; gx++) {
          const j = cell[gy * gw + gx];
          if (j < 0) continue;
          const jx = j % W,
            jy = (j - jx) / W;
          if ((jx - x) ** 2 + (jy - y) ** 2 < spacing * spacing) ok = false;
        }
      if (!ok) continue;
      leaves.push(i);
      cell[gy0 * gw + gx0] = i;
    }
    // Back to front; and top to bottom, so each leaf lies over the one above it, like scales.
    leaves.sort((a, b) => f.z[a] - f.z[b] || a - b);
    const lit = shade.slice(),
      out = new Uint8Array(N),
      painted = new Uint8Array(N),
      body = new Set<number>();
    for (const i of leaves) {
      const x = i % W,
        y = (i - x) / W,
        // (Never the darkest: that is for the gaps, so in the deepest shade a leaf still shows.)
        t = Math.max(2, Math.min(6, lit[i] + mass(x, y))),
        v = set[Math.floor(hash(i, 7, seed) * set.length)],
        // (Leaning out from the crown's middle; near the middle, either way.)
        shape = Math.abs(x - cx) < W * 0.04 ? (hash(i, 8, seed) < 0.5 ? v.left : v.right) : x < cx ? v.left : v.right;
      body.clear();
      for (const [dx, dy] of shape) body.add(dx * 64 + dy);
      for (const [dx, dy, k] of shape) {
        const X = x + dx,
          Y = y + dy;
        if (!on(X, Y)) continue;
        const j = Y * W + X;
        // (Past the crown's edge only by joining it: the outline is made of leaves, never loose.)
        if (!mask[j] && !(painted[j] || [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => on(X + a, Y + b) && mask[(Y + b) * W + X + a]))) continue;
        // (Lit tops in the shade too, a shade up from the dark: the shadow side keeps its leaves.)
        out[j] = Math.max(1, Math.min(6, t + (k > 0 && t >= 2 ? 1 : k < 0 && t >= 3 ? -1 : 0)));
        painted[j] = 1;
        if (!mask[j]) (f.mat[j] = L), (f.z[j] = f.z[i]), (f.grp[j] = f.grp[i]), (f.piece[j] = f.piece[i]);
      }
      // The gap under it, where it overhangs what is behind (not past the crown).
      for (const [dx, dy] of shape) {
        if (body.has(dx * 64 + dy + 1)) continue;
        const X = x + dx,
          Y = y + dy + 1;
        if (!on(X, Y)) continue;
        const j = Y * W + X;
        // (Not in full light: there a leaf is set off by its lit top, and dark gaps would only speckle.)
        if (t <= 4 && painted[j] && f.mat[j] === L) out[j] = Math.max(1, Math.min(out[j], t) - 1);
      }
    }
    for (let i = 0; i < N; i++) {
      if (f.mat[i] !== L) continue;
      if (painted[i]) shade[i] = out[i];
      // Unpainted: deep in, a dark gap among the leaves; near the edge, sky through the crown.
      // (Dark by what is around it: in the light a gap is a soft shade down, not a black pock.)
      else if (depth[i] > 1) {
        const x = i % W;
        shade[i] = Math.max(1, Math.min(6, lit[i] + mass(x, (i - x) / W)) - 2);
      }
      else (f.mat[i] = 0), (shade[i] = 0);
    }
  };
}

/** Oak bark, pixel by pixel: across each run of trunk, ridges about four pixels wide, each with a
 * dark furrow at its shadowed side and a lit edge on the side toward the light; the furrows wander
 * and now and then a ridge breaks across, so the bark reads as long, broken plates. */
function ridgeBark(H: number): Mark | undefined {
  if (H < 64) return undefined;
  const pitch = H < 140 ? 3.2 : 4.5;
  return (f, shade, _l, seed) => {
    const W = f.w;
    for (let y = 0; y < f.h; y++) {
      let x = 0;
      while (x < W) {
        if (f.mat[y * W + x] !== M.WOOD) {
          x++;
          continue;
        }
        let e = x;
        while (e < W && f.mat[y * W + e] === M.WOOD) e++;
        const n = e - x;
        // (Limbs a few pixels across: no room for ridges, their own light is enough.)
        if (n >= 6) {
          const k = Math.max(2, Math.round(n / pitch));
          for (let c = x; c < e; c++) {
            const i = y * W + c,
              u = (c - x + 0.5) / n,
              // Round the trunk: ridges crowd toward its sides.
              a = (Math.asin(Math.max(-1, Math.min(1, u * 2 - 1))) / Math.PI + 0.5) * k + 0.35 * (noise(y / (6 * pitch), u * 3, seed) - 0.5) * 2,
              r = Math.floor(a),
              v = a - r,
              broken = noise(y / (1.6 * pitch), r * 7.3, seed + 3) > 0.78;
            if (v > 0.8 && !broken) shade[i] = Math.max(1, Math.min(shade[i], 4) - 2);
            else if (v < 0.22 && shade[i] >= 2 && !broken) shade[i] = Math.min(6, shade[i] + 1);
          }
        }
        x = e;
      }
    }
  };
}

/** Bits of limb seen through a gap no bigger than a few pixels, joined to nothing else seen: read
 * as specks, not limbs. Each becomes the dark of the gap it shows through. */
function woodSpecks(H: number): Mark {
  const most = Math.max(3, Math.round(H * 0.03));
  return (f, shade) => {
    const W = f.w,
      seen = new Uint8Array(f.mat.length);
    for (let s0 = 0; s0 < f.mat.length; s0++) {
      if (seen[s0] || f.mat[s0] !== M.WOOD) continue;
      const part: number[] = [s0];
      seen[s0] = 1;
      let leafy = true;
      for (let k = 0; k < part.length && part.length <= most + 1; k++) {
        const i = part[k],
          x = i % W,
          y = (i - x) / W;
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++) {
            const X = x + dx,
              Y = y + dy;
            if (X < 0 || Y < 0 || X >= W || Y >= f.h) continue;
            const j = Y * W + X;
            if (f.mat[j] === M.WOOD) {
              if (!seen[j]) (seen[j] = 1), part.push(j);
            } else if (f.mat[j] !== M.LEAF) leafy = false;
          }
      }
      if (part.length > most || !leafy) continue;
      for (const i of part) (f.mat[i] = M.LEAF), (shade[i] = 1);
    }
  };
}

/** The leaves to lay over the crown once it is lit: where (form units), how deep, which way, how
 * long, and how its clump's own roundness lights it (-1 away from the sun .. 1 toward it). */
let plan: { x: number; y: number; z: number; a: number; len: number; face: number }[] = [];
const SUN: V3 = norm([-0.55, 0.6, 0.6]);

/** A clump's leaves, grown along sprays: from the clump's middle, sprays reach out every way (most
 * toward the sides and down, as twigs hang), each carrying leaves on alternate sides, angled forward
 * along it and drooping a little, so neighbours lean together and the clump has one flow. */
function planLeaves(c: V3, r: number, H: number, seed: number) {
  const R = rng(seed),
    len = H >= 140 ? 5.5 : 4,
    rx = r * 1.15,
    ry = r * 0.95,
    // (Enough sprays that their leaves meet at the clump's edge.)
    sprays = Math.max(5, Math.round((2 * Math.PI * Math.max(rx, ry)) / (len * 1.5))),
    turn = R() * Math.PI * 2;
  for (let k = 0; k < sprays; k++) {
    const th = turn + (k / sprays) * Math.PI * 2 + (R() - 0.5) * 0.35,
      // Screen direction of the spray (y down), bent down a little: sprays hang.
      sx0 = Math.cos(th),
      sy0 = -Math.sin(th) * 0.95,
      sl = Math.hypot(sx0, sy0 + 0.25),
      sx = sx0 / sl,
      sy = (sy0 + 0.25) / sl,
      along = Math.atan2(sy, sx),
      steps = Math.max(2, Math.round(Math.hypot(sx0 * rx, sy0 * ry) / (len * 0.7)));
    for (let s = 1; s <= steps; s++) {
      const t = s / steps,
        side = s % 2 ? 1 : -1,
        // Each leaf angled forward off the spray, the last one along it.
        a = along + (s === steps ? 0 : side * 0.6) + (R() - 0.5) * 0.25,
        px = sx * t * rx * 0.95 + -sy * side * len * 0.35,
        py = sy * t * ry * 0.95 + sx * side * len * 0.35,
        u = px / rx,
        v = -py / ry,
        w = Math.sqrt(Math.max(0, 1 - Math.min(1, u * u + v * v))),
        face = u * SUN[0] + v * SUN[1] + w * SUN[2];
      plan.push({ x: c[0] + px, y: c[1] - py, z: c[2] + w * r * 0.9 + t, a, len: len * (0.9 + 0.2 * R()), face });
    }
  }
}

/** Lay the planned leaves: the crown already lit and drawn is first sunk to a dark core (its light
 * kept, to tone the leaves); then the leaves, back to front, each a pointed oval with a lit half
 * and a shaded half split by its midrib, toned by where it lies in the crown's light and by which
 * way its clump faces; each lays a one-pixel shadow on what lies below it. */
function layLeaves(H: number): Mark | undefined {
  if (H < 64) return undefined;
  return (f, shade) => {
    const L = M.LEAF,
      W = f.w,
      N = f.mat.length,
      lit = shade.slice();
    let x0 = W,
      x1 = 0,
      y0 = f.h,
      y1 = 0;
    for (let i = 0; i < N; i++)
      if (f.mat[i] === L) {
        const x = i % W,
          y = (i - x) / W;
        (x0 = Math.min(x0, x)), (x1 = Math.max(x1, x)), (y0 = Math.min(y0, y)), (y1 = Math.max(y1, y));
        // The core: dark, a little less so where the crown is lit.
        shade[i] = lit[i] >= 4 ? 2 : 1;
      }
    const cx = (x0 + x1) / 2,
      cy = (y0 + y1) / 2,
      hx = Math.max(1, (x1 - x0) / 2),
      hy = Math.max(1, (y1 - y0) / 2),
      sun2 = [-0.7, -0.7];
    const leaves = plan
      .map((p) => {
        const i = f.at(p.x, p.y);
        return i < 0 ? null : { ...p, px: (i % W) + ((p.x % 1) + 1) % 1, py: Math.floor(i / W) + 0.5 };
      })
      .filter((p) => p !== null)
      .sort((a, b) => a.z - b.z);
    for (const p of leaves) {
      // Its tone: the crown as one mass in the sun, the clump's own roundness, then its own place.
      const m = (-(p.px - cx) / hx) * 0.55 + (-(p.py - cy) / hy) * 0.85,
        base = Math.max(2, Math.min(5, Math.round(3.2 + m * 1.5 + p.face * 1.2))),
        d = [Math.cos(p.a), Math.sin(p.a)],
        nrm = [-d[1], d[0]],
        litSide = Math.sign(nrm[0] * sun2[0] + nrm[1] * sun2[1]) || 1,
        wid = p.len * 0.48,
        inside = (qx: number, qy: number) => {
          const rx = qx - p.px,
            ry = qy - p.py,
            u = (rx * d[0] + ry * d[1]) / p.len + 0.5,
            v = rx * nrm[0] + ry * nrm[1];
          if (u < 0 || u > 1) return null;
          const half = 0.5 * wid * Math.sin(Math.PI * Math.pow(u, 0.85)) ** 0.75;
          return Math.abs(v) <= half ? { u, v } : null;
        },
        mine: number[] = [],
        R = Math.ceil(p.len / 2 + 1);
      for (let y = Math.floor(p.py - R); y <= p.py + R; y++)
        for (let x = Math.floor(p.px - R); x <= p.px + R; x++) {
          if (x < 0 || y < 0 || x >= W || y >= f.h) continue;
          const q = inside(x + 0.5, y + 0.5);
          if (!q) continue;
          const j = y * W + x;
          // (Over the crown, or joining it: a leaf never hangs loose in the sky.)
          // (A limb behind the leaf is hidden by it; one in front of it stays.)
          if (f.mat[j] !== L && f.mat[j] !== 0 && !(f.mat[j] === M.WOOD && f.z[j] < p.z)) continue;
          if (f.mat[j] === 0 && ![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => f.mat[(y + b) * W + x + a] === L)) continue;
          const sideLit = Math.sign(q.v) === litSide,
            rim = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => !inside(x + a + 0.5, y + b + 0.5));
          let t = sideLit ? base + 1 : base;
          if (rim) t = sideLit ? base + 1 : base - 1;
          if (p.len >= 7 && Math.abs(q.v) < 0.55 && q.u > 0.15 && q.u < 0.8) t = base;
          if (f.mat[j] !== L) (f.mat[j] = L), (f.grp[j] = -1), (f.piece[j] = 0);
          shade[j] = Math.max(1, Math.min(6, t));
          f.z[j] = p.z;
          mine.push(j);
        }
      // Its shadow, down and right, on leaves already laid (not on itself, not on the sky).
      const own = new Set(mine);
      for (const j of mine) {
        const k = j + W + 1;
        if (k < N && !own.has(k) && f.mat[k] === L && f.z[k] < p.z) shade[k] = Math.max(1, shade[k] - 1);
      }
    }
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

/** Limbs that end where the foliage covers them, never in the open: a limb is drawn only when the
 * limb it grows from is drawn and has not yet gone under the foliage (`covered`, in units of H), so
 * every limb seen runs from the trunk until it disappears into a clump. The ends are kept, to check
 * after drawing that the foliage did cover each one. */
let ends: [V3, number][] = [];
/** How many limb ends the last drawing left in the open (each a stub "leading nowhere"); 0 is right. */
export let looseEnds = 0;
function limbsInto(f: Form, nodes: Node[], H: number, g: number, crownBase: number, under: (x: number, y: number) => number, stems: number) {
  const drawn = new Uint8Array(nodes.length),
    kids = new Uint16Array(nodes.length),
    piece = new Int32Array(nodes.length);
  drawn[0] = 1;
  // In the crown, every limb lies behind every leaf: seen only through the gaps, its edges there the
  // clumps' leafy outlines, never a flat cut where a limb happens to pass into a clump.
  const behind = (n: Node) => under(n.p[0], n.p[1]) > -0.05;
  // A limb is drawn only if it is wide enough to see and it, or a limb grown from it, reaches in under
  // the foliage: cut off for thinness short of that, it would stop in the open.
  const thick = (n: Node) => n.r * H >= (H < 64 ? 0.9 : 0.5),
    reaches = new Uint8Array(nodes.length),
    main = new Int32Array(nodes.length).fill(-1);
  for (let i = 1; i < nodes.length; i++) {
    const q = nodes[i].parent;
    if (main[q] < 0 || nodes[i].r > nodes[main[q]].r) main[q] = i;
  }
  for (let i = nodes.length - 1; i > 0; i--) {
    const m = nodes[i];
    // (In the open below the crown, only limbs wide enough to read as limbs: thinner ones show as stubs.)
    // (Nor any limb out past the leaves high in the crown: where a clump was drawn back to the crown's
    // outline, its twigs would poke out bare.)
    const open = under(m.p[0], m.p[1]) <= 0 && ((H >= 64 && m.r * H < 1.5) || m.p[1] > crownBase + 0.1);
    // (The trunk and stems always: the crown stands on them.)
    if (i < stems || (thick(m) && !open && (reaches[i] || under(m.p[0], m.p[1]) > 0.15))) reaches[i] = 1;
    if (reaches[i]) reaches[m.parent] = 1;
  }
  for (let i = 1; i < nodes.length; i++) {
    const m = nodes[i],
      p = nodes[m.parent];
    if (!drawn[m.parent] || !reaches[i]) continue;
    drawn[i] = 1;
    kids[m.parent]++;
    piece[i] = f.count;
    // (A fork's thickest limb carries on at the full width it leaves: the trunk flows into it, its
    // rounded top never showing as a knob.)
    f.tube([p.p[0] * H, p.p[1] * H, p.p[2] * H], [m.p[0] * H, m.p[1] * H, m.p[2] * H], (main[m.parent] === i ? p.r : Math.min(p.r, m.r * 1.4)) * H, m.r * H, M.WOOD, {
      // (Not the stems: lit as the crown where they enter it, their shading would break in a hard line.)
      // (Nor limbs until well in under the leaves, where the change of light is hidden.)
      group: i >= stems && m.p[1] > crownBase && under(p.p[0], p.p[1]) > 0.35 ? g : -1,
      behind: behind(m) || behind(p) ? H : 0,
    });
  }
  ends = [];
  // (Not the stems' tops: they run on into the crown, drawn after.)
  for (let i = stems; i < nodes.length; i++) if (drawn[i] && !kids[i]) ends.push([nodes[i].p, piece[i]]);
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
  const im = f.draw(
    { [M.WOOD]: rampHex(wood), [M.LEAF]: rampHex(leaf) },
    {
      seed,
      unit: u,
      marks: { [M.WOOD]: bark === "furrow" && H >= 64 ? () => {} : barkMarks(bark, u, H) },
      tex: { [M.WOOD]: barkTex(bark) },
      // (Cast shadows short: the crown's own volume already darkens its far side.)
      shadows: Math.round(H * 0.06),
      shadowWide: Math.max(2, H * 0.025),
      // (Not on the trunk: the crown's shadow across it falls as a hard band, a collar.)
      shadowOn: [M.LEAF],
      tone: { [M.LEAF]: 0.04 },
      // (Light: deep creases where limbs part read as black notches.)
      cavity: { [M.WOOD]: 0.5 },
      contact: [3, 0.12],
      after: both(both(both(both(bounce(H), kind === "broad" ? layLeaves(H) : leafMarks(kind, H)), bark === "furrow" ? ridgeBark(H) : undefined), kind === "broad" ? woodSpecks(H) : undefined), fewerShades(H)),
    },
  );
  // Each limb end must lie under leaves: a limb that stops in the open leads nowhere.
  looseEnds = 0;
  // (Its own limb seen at its end point: another limb in front of it there hides the end.)
  for (const [e, pc] of ends) {
    const i = f.at(e[0] * H, e[1] * H);
    if (i >= 0 && f.mat[i] === M.WOOD && f.piece[i] === pc) (looseEnds++, process.env.DEBUG_ENDS && console.log('end', H, e.map((v) => v.toFixed(3)).join(','), 'trunk?', pc));
  }
  ends = [];
  return im;
}

/** Limbs, and the leaves they carry, as one thing. Every limb wide enough to see is drawn, from the
 * trunk out; where the limbs drawn end (at a twig tip, or where what grows on is too thin to see) a
 * clump of leaves sits on the end, big enough to hold all the twigs beyond it. So every limb seen
 * leads to leaves and every clump hangs on a limb: nothing floats and nothing stops in the open,
 * whatever the size. Limbs and leaves are drawn at their own depths; which hides which is only that. */
function branchesWithLeaves(f: Form, nodes: Node[], H: number, g: number, crownBase: number, seed: number) {
  plan = [];
  const minW = H < 64 ? 0.35 : 0.6,
    n = nodes.length,
    drawn = new Uint8Array(n),
    kids = new Uint16Array(n),
    main = new Int32Array(n).fill(-1),
    piece = new Int32Array(n);
  for (let i = 1; i < n; i++) {
    const q = nodes[i].parent;
    if (main[q] < 0 || nodes[i].r > nodes[main[q]].r) main[q] = i;
  }
  drawn[0] = 1;
  for (let i = 1; i < n; i++) {
    const m = nodes[i],
      p = nodes[m.parent];
    if (!drawn[m.parent] || m.r * H < minW) continue;
    drawn[i] = 1;
    kids[m.parent]++;
    piece[i] = f.count;
    // (A fork's thickest limb carries on at the width it leaves at: no knob where it narrows.)
    f.tube([p.p[0] * H, p.p[1] * H, p.p[2] * H], [m.p[0] * H, m.p[1] * H, m.p[2] * H], (main[m.parent] === i ? p.r : Math.min(p.r, m.r * 1.4)) * H, m.r * H, M.WOOD, {
      group: m.p[1] > crownBase + 0.05 ? g : -1,
    });
  }
  // The farthest twig tip beyond each node (for the size of the clump on it).
  const reach = new Float64Array(n),
    tip: V3[] = nodes.map((m) => m.p);
  for (let i = n - 1; i > 0; i--) {
    const q = nodes[i].parent,
      d = Math.hypot(tip[i][0] - nodes[q].p[0], tip[i][1] - nodes[q].p[1]) + 0;
    reach[q] = Math.max(reach[q], reach[i] + Math.hypot(nodes[i].p[0] - nodes[q].p[0], nodes[i].p[1] - nodes[q].p[1]));
    void d;
  }
  ends = [];
  let k = 0;
  for (let i = 1; i < n; i++) {
    if (!drawn[i] || kids[i]) continue;
    const m = nodes[i],
      // Uneven: a few big masses among smaller ones; never too small to hold the twigs beyond.
      // (Small, few limbs are wide enough to draw, so a clump may hold a whole bough.)
      r = Math.min(H < 64 ? 0.2 : 0.16, Math.max(0.045 + 0.04 * hash(i, 1, seed) ** 2, reach[i] / 0.85 + 0.012)) * H,
      // (Hung a little out along the limb, so the limb runs into it, not to its edge.)
      q = nodes[m.parent].p,
      d = norm([m.p[0] - q[0], m.p[1] - q[1], m.p[2] - q[2]]),
      cc: V3 = [(m.p[0] + d[0] * r * 0.3 / H) * H, (m.p[1] + d[1] * r * 0.3 / H) * H, (m.p[2] + d[2] * r * 0.3 / H) * H];
    if (H >= 64) {
      // Big enough for leaves to read: a dark core, and leaves laid over it (after the light).
      f.blob(cc, [r * 0.85, r * 0.7, r * 0.75], M.LEAF, { group: g, ragged: 0.1, seed: seed + k });
      planLeaves(cc, r, H, seed + k * 31);
    } else {
      f.blob(cc, [r * 1.15, r * 0.9, r], M.LEAF, { group: g, ragged: 0.1, seed: seed + k });
      bunches(f, cc, [r * 1.15, r * 0.9, r], H, g, seed + k * 31);
    }
    ends.push([m.p, piece[i]]);
    k++;
  }
}

/** An oak, grown. */
export function grownOak(H: number, seed: number, o: { leaf?: string } = {}) {
  const R = rng(seed * 101 + 17),
    S = style(),
    f = Form.forHeight(H, 2.5),
    habit = ["round", "spread", "spread", "lean", "oval", "twin"][Math.floor(R() * 6)],
    wide = (0.85 + 0.3 * R()) / S.shape.slender,
    side = R() < 0.5 ? -1 : 1,
    lean = habit === "lean" ? side * (0.08 + 0.06 * R()) : (R() - 0.5) * 0.06,
    // An oak: a short, stout trunk under a crown wider than the tree is tall (its base a quarter up).
    c: V3 = [lean, habit === "spread" ? 0.64 : 0.6, 0],
    rad: V3 =
      habit === "spread" ? [0.66 * wide, 0.34, 0.5 * wide] : habit === "oval" ? [0.44 * wide, 0.4, 0.36 * wide] : [0.54 * wide, 0.38, 0.44 * wide],
    // (The trunk forks inside the crown, above its lower edge: forking at the edge, the stretch
    // between fork and leaves shows as knobs and stubs.)
    base = c[1] - rad[1] * (habit === "spread" ? 0.75 : 0.6),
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
  const stems = nodes.length;
  // (Limbs grow only from the stems' tops, inside the crown: one leaving the trunk lower down shows,
  // between trunk and leaves, as a knob or stub.)
  const tops = new Set(nodes.map((_, i) => i).filter((i) => !nodes.some((n, j) => j < stems && n.parent === i)));
  colonize(pts, nodes, D, 0.24, 0.05, [0, 0.12, 0], 120, (n) => tops.has(n));
  pipe(nodes, 2.4, 0.065 * (0.9 + 0.2 * R()));
  // The foot: the trunk widening into the ground, a little more on one side, so it stands in it.
  {
    const r0 = nodes[0].r,
      k = 0.15 * (R() - 0.5);
    f.tube([0, r0 * 2.4 * H, 0], [k * r0 * H, 0, 0], r0 * H, r0 * 1.45 * H, M.WOOD);
  }
  // The volume: one group over the crown, which lights limbs and leaves together.
  const g = f.group([c[0] * H, c[1] * H, 0], [rad[0] * H * 1.1, rad[1] * H * 1.15, rad[2] * H], S.key === "c" ? 0.3 : 0.22, 0.35);
  branchesWithLeaves(f, nodes, H, g, base, seed);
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
  // (Whorls closer together toward the top, up to it: a spruce's tip is a few short tiers, not a cone set on.)
  for (let y = base; y < top - 0.02; y += (0.04 + 0.035 * R()) * (1 - 0.55 * ((y - base) / (top - base)))) {
    last = y;
    const t = (y - base) / (top - base),
      L = W * (1 - t) ** 0.85 * (0.88 + 0.24 * R()) + 0.02,
      k = 3 + Math.floor(R() * 4),
      turn = R() * Math.PI * 2;
    for (let b = 0; b < k; b++) {
      // (Each branch its own length and droop; now and then one lost.)
      if (R() < 0.12) continue;
      const a = turn + (b / k) * Math.PI * 2 + (R() - 0.5) * 0.7,
        dir: V3 = [Math.cos(a), 0, Math.sin(a)],
        // (Never much past its tier: one long branch reads as a stray streak.)
        bl = L * (0.8 + 0.25 * R()),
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
    // (Smaller up toward the tip, so the top narrows to a point.)
    const pad = 0.03 * (0.8 + 0.4 * hash(i, 2, seed)) * Math.min(1, Math.max(0.3, (top - m.p[1]) / 0.3)) * H;
    f.blob([m.p[0] * H, m.p[1] * H, m.p[2] * H], [pad * 1.5, pad * 0.6, pad], M.LEAF, { group: g, ragged: 0.12, seed: seed + i });
  });
  // The tip.
  // (Narrow, and set down into the last whorl: a round tip reads as a bud sitting on top.)
  // (From the last whorl to the top: no bare leader between them.)
  // (A small cone, widening down into the last whorl: not an oval on a stalk.)
  f.tube([0, (last - 0.04) * H, 0], [0, top * H, 0], Math.max(0.022 * H, 1.4), Math.max(0.006 * H, 1.1), M.LEAF, { group: g });
  return finish(f, H, seed, o.leaf ?? "#24402f", "#4a3a2e", "plates", "needle");
}

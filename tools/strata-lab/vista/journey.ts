// The day's journey: one walk through today's places, in metres (x east, z north).
//
// - The tour: from the westmost place, on to the nearest one not yet visited, and so on.
// - The coarse route: A* over the world map (200 m cells) between each place and the next, round
//   lakes and the sea, preferring gentle ground; smoothed.
// - The walk itself, made a few km at a time as the party goes on (refine): A* over a 32 m
//   lattice of the land at full detail (land.ts), from where the walk so far ends to a point of
//   the coarse route a little further on, so it goes round the cliffs and crags the world map is
//   too coarse to hold, and fords rivers only where it must.
import { G, type LandData, type Place, ground } from "./land";

export interface Journey {
  /** The coarse route, and the distance along it at each point. */
  coarse: [number, number][];
  coarseAt: number[];
  /** The places in the order the journey reaches them, with where along the coarse route. */
  stops: (Place & { at: number })[];
}

/** A binary heap of node indices keyed by a cost array. */
function heap(key: Float64Array | Float32Array) {
  const a: number[] = [];
  return {
    get size() {
      return a.length;
    },
    push(v: number) {
      a.push(v);
      let i = a.length - 1;
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (key[a[p]] <= key[a[i]]) break;
        [a[p], a[i]] = [a[i], a[p]];
        i = p;
      }
    },
    pop() {
      const top = a[0],
        last = a.pop()!;
      if (a.length) {
        a[0] = last;
        let i = 0;
        for (;;) {
          const l = i * 2 + 1,
            r = l + 1;
          let m = i;
          if (l < a.length && key[a[l]] < key[a[m]]) m = l;
          if (r < a.length && key[a[r]] < key[a[m]]) m = r;
          if (m === i) break;
          [a[m], a[i]] = [a[i], a[m]];
          i = m;
        }
      }
      return top;
    },
  };
}

/** A* over a w x h lattice of step metres: cost of a move from k to q, or Infinity where blocked. */
function astar(w: number, h: number, step: number, s0: number, s1: number, cost: (k: number, q: number, len: number) => number, /** Told what it cost to come to each place that was looked at. */ told?: (g: Float64Array, done: Uint8Array) => void) {
  const N = w * h,
    g = new Float64Array(N).fill(Infinity),
    f = new Float64Array(N).fill(Infinity),
    from = new Int32Array(N).fill(-1),
    done = new Uint8Array(N),
    ex = s1 % w,
    ez = Math.floor(s1 / w),
    est = (k: number) => Math.hypot((k % w) - ex, Math.floor(k / w) - ez) * step,
    open = heap(f);
  g[s0] = 0;
  f[s0] = est(s0);
  open.push(s0);
  while (open.size) {
    const k = open.pop();
    if (done[k]) continue;
    done[k] = 1;
    if (k === s1) break;
    const ki = k % w,
      kj = Math.floor(k / w);
    for (let dj = -1; dj <= 1; dj++)
      for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const ii = ki + di,
          jj = kj + dj;
        if (ii < 0 || jj < 0 || ii >= w || jj >= h) continue;
        const q = jj * w + ii;
        if (done[q]) continue;
        const c = g[k] + cost(k, q, Math.hypot(di, dj) * step);
        if (c < g[q]) {
          g[q] = c;
          f[q] = c + est(q);
          from[q] = k;
          open.push(q);
        }
      }
  }
  told?.(g, done);
  if (s0 !== s1 && from[s1] < 0) return null;
  const path: number[] = [];
  for (let k = s1; k >= 0; k = from[k]) {
    path.push(k);
    if (k === s0) break;
  }
  return path.reverse();
}

/** Corner-cutting smoothing (each pass replaces a corner by two points a quarter of the way in). */
function chaikin(pts: [number, number][], passes: number) {
  let p = pts;
  for (let it = 0; it < passes; it++) {
    const q: [number, number][] = [p[0]];
    for (let k = 0; k < p.length - 1; k++) {
      const [ax, az] = p[k],
        [bx, bz] = p[k + 1];
      q.push([0.75 * ax + 0.25 * bx, 0.75 * az + 0.25 * bz], [0.25 * ax + 0.75 * bx, 0.25 * az + 0.75 * bz]);
    }
    q.push(p[p.length - 1]);
    p = q;
  }
  return p;
}
/** Points about every `every` metres along a polyline (its ends kept). */
function resample(pts: [number, number][], every: number) {
  const out: [number, number][] = [pts[0]];
  for (const p of pts) if (Math.hypot(p[0] - out[out.length - 1][0], p[1] - out[out.length - 1][1]) > every) out.push(p);
  const last = pts[pts.length - 1];
  if (out[out.length - 1] !== last) out.push(last);
  return out;
}
export function cumulativeOf(pts: [number, number][]) {
  const c = [0];
  for (let i = 1; i < pts.length; i++) c.push(c[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return c;
}
/** The point at distance v along a polyline. */
export function pointAt(pts: [number, number][], cum: number[], v: number): [number, number] {
  const total = cum[cum.length - 1];
  v = Math.max(0, Math.min(total, v));
  let lo = 0,
    hi = cum.length - 1;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (cum[m] <= v) lo = m;
    else hi = m;
  }
  const L = cum[hi] - cum[lo] || 1,
    t = (v - cum[lo]) / L;
  return [pts[lo][0] + (pts[hi][0] - pts[lo][0]) * t, pts[lo][1] + (pts[hi][1] - pts[lo][1]) * t];
}

/** The day's tour and its coarse route, over the world map. */
export function planJourney(L: LandData): Journey {
  const n = L.n,
    cell = L.cell,
    // World cells: rows run south, Vista's z north.
    cellOf = (x: number, z: number) => Math.min(n - 1, Math.max(0, Math.floor(n - z / cell))) * n + Math.min(n - 1, Math.max(0, Math.floor(x / cell))),
    X = (c: number) => ((c % n) + 0.5) * cell,
    Z = (c: number) => (n - Math.floor(c / n) - 0.5) * cell,
    EDGE = 4,
    blocked = (c: number) => {
      const x = c % n,
        y = Math.floor(c / n);
      return L.wet[c] > -1e8 || x < EDGE || y < EDGE || x >= n - EDGE || y >= n - EDGE;
    },
    cost = (k: number, q: number, len: number) => {
      if (blocked(q)) return Infinity;
      const sl = Math.abs(L.h[q] - L.h[k]) / len;
      return len * (1 + 30 * sl * sl + (sl > 0.25 ? 4 : 0));
    },
    // The nearest cell that is not water.
    dryNear = (c: number) => {
      const cx = c % n,
        cy = Math.floor(c / n);
      for (let r = 0; r < 40; r++)
        for (let dy = -r; dy <= r; dy++)
          for (let dx = -r; dx <= r; dx++) {
            if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
            const x = cx + dx,
              y = cy + dy;
            if (x < 0 || y < 0 || x >= n || y >= n) continue;
            if (!blocked(y * n + x)) return y * n + x;
          }
      return c;
    };
  // Which dry cells can be walked between: groups joined across edges and corners, as A* steps.
  // The tour keeps to the group with the most places in it (it began at the westmost place, and a
  // day whose westmost place stood on an island had a tour of one place and no walk at all).
  const group = new Int32Array(n * n).fill(-1);
  let groups = 0;
  for (let c0 = 0; c0 < n * n; c0++) {
    if (group[c0] >= 0 || blocked(c0)) continue;
    const stack = [c0];
    group[c0] = groups;
    while (stack.length) {
      const c = stack.pop()!,
        cx = c % n,
        cy = Math.floor(c / n);
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const x = cx + dx,
            y = cy + dy,
            q = y * n + x;
          if (x < 0 || y < 0 || x >= n || y >= n || group[q] >= 0 || blocked(q)) continue;
          group[q] = groups;
          stack.push(q);
        }
    }
    groups++;
  }
  const groupOf = (p: Place) => group[dryNear(cellOf(p.x, p.z))],
    inGroup = new Map<number, number>();
  for (const p of L.places) if (groupOf(p) >= 0) inGroup.set(groupOf(p), (inGroup.get(groupOf(p)) ?? 0) + 1);
  const most = [...inGroup].sort((a, b) => b[1] - a[1])[0]?.[0] ?? -1;
  // The tour: westmost first, then the nearest not yet visited.
  const left = L.places.filter((p) => most < 0 || groupOf(p) === most),
    tour: Place[] = [];
  left.sort((a, b) => a.x - b.x);
  tour.push(left.shift()!);
  while (left.length) {
    const last = tour[tour.length - 1];
    let bi = 0;
    for (let i = 1; i < left.length; i++) if (Math.hypot(left[i].x - last.x, left[i].z - last.z) < Math.hypot(left[bi].x - last.x, left[bi].z - last.z)) bi = i;
    tour.push(left.splice(bi, 1)[0]);
  }
  // Leg by leg over the world map; a place that cannot be reached (across the sea) is left out.
  const cells: number[] = [],
    stopCells: { place: Place; cell: number }[] = [];
  let at = dryNear(cellOf(tour[0].x, tour[0].z));
  cells.push(at);
  stopCells.push({ place: tour[0], cell: at });
  for (const p of tour.slice(1)) {
    const goal = dryNear(cellOf(p.x, p.z)),
      path = astar(n, n, cell, at, goal, cost);
    if (!path) continue;
    cells.push(...path.slice(1));
    stopCells.push({ place: p, cell: goal });
    at = goal;
  }
  // No two places to walk between: on to the farthest cell that can be walked to.
  if (cells.length < 2 && group[at] >= 0) {
    let far = at,
      fd = 0;
    for (let c = 0; c < n * n; c++)
      if (group[c] === group[at]) {
        const d = Math.hypot((c % n) - (at % n), Math.floor(c / n) - Math.floor(at / n));
        if (d > fd) (fd = d), (far = c);
      }
    const path = far !== at ? astar(n, n, cell, at, far, cost) : null;
    if (path) cells.push(...path.slice(1));
  }
  const raw: [number, number][] = cells.map((c) => [X(c), Z(c)]),
    coarse = resample(chaikin(raw, 3), 100),
    coarseAt = cumulativeOf(coarse),
    // Each stop where the walk passes nearest it after the stop before (a walk that comes back
    // near the start passed the last stop's spot once already, at the start).
    stops: (Place & { at: number })[] = [];
  let from = 0;
  for (const { place, cell: c } of stopCells) {
    let best = from,
      bd = Infinity;
    for (let i = from; i < coarse.length; i++) {
      const d = Math.hypot(coarse[i][0] - X(c), coarse[i][1] - Z(c));
      if (d < bd) (bd = d), (best = i);
    }
    stops.push({ ...place, at: coarseAt[best] });
    from = best;
  }
  return { coarse, coarseAt, stops };
}

/**
 * The walk from (x0, z0) to the point `to` metres along the coarse route: A* over a 32 m lattice
 * of the land at full detail (steep ground costs, rivers are forded only where they must be, lakes
 * and the sea cannot be crossed), smoothed, a point every 16 m or so. Null if no way is found.
 * `firm`: it climbs no walls. The lattice sees the land only every 32 m, so whatever is narrower, a rock tower, a terrace's edge, was walked straight over, 45 m up and down again within a dozen. So the
 * walk that comes out is gone over metre by metre, and where it is steeper than anybody walks, the steps of the lattice round about that are as steep are as good as barred, and the way is sought again,
 * until none is left, or there is no way round. `tail`: the last points of the walk it will be joined to (`append`), for that smooths it once more.
 */
export function refine(j: Journey, x0: number, z0: number, to: number, /** What a step within sight of water costs, against one elsewhere (1: the same): under 1 the way seeks shores. */ shore = 1, /** Lakes may be waded, where nothing else is left. */ wade = false, firm?: { tail: [number, number][]; /** Where a wall is left, look once more on a lattice of 16 m: a pass between two peaks is narrower than 32. (Takes a second: not while somebody waits.) */ closely?: boolean; step?: number; /** How often it is sought again at most. */ tries?: number; /** What is built and in the way (x, z, how far round): as good as a wall. */ avoid?: [number, number, number][] }): [number, number][] | null {
  const [x1, z1] = pointAt(j.coarse, j.coarseAt, to),
    step = firm?.step ?? 32,
    // (what is counted in steps of 32 m)
    U = 32 / step,
    // (a way that looks for water may go further round for it, and one that climbs no walls round those)
    M = shore < 1 || firm ? 1300 : 500,
    bx0 = Math.min(x0, x1) - M,
    bz0 = Math.min(z0, z1) - M,
    w = Math.ceil((Math.max(x0, x1) + M - bx0) / step) + 1,
    h = Math.ceil((Math.max(z0, z1) + M - bz0) / step) + 1,
    H = new Float32Array(w * h),
    W = new Uint8Array(w * h);
  for (let jj = 0; jj < h; jj++)
    for (let ii = 0; ii < w; ii++) {
      const k = jj * w + ii,
        hh = ground(bx0 + ii * step, bz0 + jj * step);
      H[k] = hh;
      W[k] = G.hot ? 3 : G.level > hh && !G.glass ? (G.lake || G.sea ? 2 : 1) : 0;
    }
  // (near: within some 100 m of enough water to be seen; not in a river's own flood)
  const near = new Uint8Array(shore < 1 ? w * h : 0);
  if (shore < 1)
    for (let jj = 0; jj < h; jj++)
      for (let ii = 0; ii < w; ii++) {
        if (!W[jj * w + ii]) continue;
        for (let dj = -3 * U; dj <= 3 * U; dj++) for (let di = -3 * U; di <= 3 * U; di++) if (di * di + dj * dj < 11 * U * U && ii + di >= 0 && jj + dj >= 0 && ii + di < w && jj + dj < h) near[(jj + dj) * w + ii + di] = 1;
      }
  // (`good`, if there is such a one within `far` steps; else the nearest dry one)
  const node = (x: number, z: number, good?: (k: number) => boolean, far = 0): number => {
      const i = Math.min(w - 1, Math.max(0, Math.round((x - bx0) / step))),
        jz = Math.min(h - 1, Math.max(0, Math.round((z - bz0) / step)));
      for (let r = 0; r < (good ? far + 1 : Math.max(w, h)); r++)
        for (let dj = -r; dj <= r; dj++)
          for (let di = -r; di <= r; di++) {
            if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue;
            const ii = i + di,
              jj = jz + dj;
            if (ii < 0 || jj < 0 || ii >= w || jj >= h) continue;
            if (!W[jj * w + ii] && (!good || good(jj * w + ii))) return jj * w + ii;
          }
      return good ? node(x, z) : jz * w + i;
    },
    at = (k: number): [number, number] => [bx0 + (k % w) * step, bz0 + Math.floor(k / w) * step],
    // (not to a place on a wall, nor from one to the lattice over a wall)
    s0 = firm ? node(x0, z0, (k) => !walls([[x0, z0], at(k)], firm.avoid).length, 2 * U) : node(x0, z0),
    /** Steps that go over a wall, and those that have been looked at: each by the lower of its ends, and which way it goes from there. */
    barred = new Map<number, number>(),
    seen = new Set<number>(),
    name = (k: number, q: number) => {
      const a = Math.min(k, q),
        d = Math.max(k, q) - a;
      return a * 4 + (d === 1 ? 0 : d - w + 2);
    };
  let best: [number, number][] | undefined,
    least = 1e9,
    // (there is no way round everything, for a gorge goes right across the land: then a step over a wall may be paid, and is worth going some way round, the further the higher it is)
    must = false,
    s1 = firm ? node(x1, z1, (k) => !round(...at(k)), 12 * U) : node(x1, z1),
    // (where one may come to without a wall, nearest to where the way should end: if that is on a table mountain, it ends beside it)
    beside = -1;
  const toll = (up?: number) => (up === undefined ? 0 : must ? 400 + 80 * up : OVER),
    most = firm?.tries ?? 60,
    goal = s1,
    /** The best there is; or a better one, looked for more closely. */
    closer = () => {
      if (!least || !firm?.closely || step < 32) return best!;
      const w = refine(j, x0, z0, to, shore, wade, { tail: firm.tail, step: 16, avoid: firm.avoid });
      return w && walls(firm.tail.length ? joined(firm.tail, w) : w, firm.avoid).length < least ? w : best!;
    };
  for (let go = 0; ; go++) {
    // (nothing new to be learnt)
    const end = (bad: [number, number][]) => {
      if (!bad.length || must) return true;
      (must = true), (go = 0), (least = 1e9);
      return false;
    };
    const path = astar(w, h, step, s0, s1, (k, q, len) => {
      if (W[q] >= 2) return wade ? len * (W[q] === 3 ? 900 : 90) : Infinity;
      const sl = Math.abs(H[q] - H[k]) / len;
      return len * (1 + 60 * sl * sl + (sl > 0.45 ? 40 : 0)) * (near.length && near[q] ? shore : 1) + (W[q] === 1 ? (shore < 1 ? 1100 : 500) : 0) + (barred.size ? toll(barred.get(name(k, q))) : 0);
    }, (g, done) => {
      beside = -1;
      if (!firm || must || g[s1] < OVER) return;
      let d = 25 * U;
      const [i1, j1] = [goal % w, Math.floor(goal / w)];
      for (let k = 0; k < g.length; k++) if (done[k] && g[k] < OVER) {
        const e = Math.hypot((k % w) - i1, Math.floor(k / w) - j1);
        if (e < d && !round(...at(k))) (d = e), (beside = k);
      }
    });
    if (beside >= 0 && beside !== s1 && go < most) {
      s1 = beside;
      continue;
    }
    if (!path) return best ? closer() : null;
    const pts: [number, number][] = [[x0, z0], ...path.map(at)],
      walk = resample(chaikin(pts, 3), 16);
    if (!firm) return walk;
    const bad = walls(firm.tail.length ? joined(firm.tail, walk) : walk, firm.avoid);
    // (once it is known that one has to go over, the last is the best: each walk before it had not seen all of what it goes over)
    if (must || bad.length < least) (least = bad.length), (best = walk);
    if (!bad.length || go > most) {
      if (end(bad)) return closer();
      continue;
    }
    let fresh = 0;
    for (const [x, z] of bad) {
      const ci = Math.round((x - bx0) / step),
        cj = Math.round((z - bz0) / step);
      for (let jj = Math.max(0, cj - 3 * U); jj <= Math.min(h - 2, cj + 3 * U); jj++)
        for (let ii = Math.max(1, ci - 3 * U); ii <= Math.min(w - 2, ci + 3 * U); ii++)
          for (const [di, dj] of [[1, 0], [-1, 1], [0, 1], [1, 1]]) {
            const k = jj * w + ii,
              q = (jj + dj) * w + ii + di,
              n = name(k, q);
            if (seen.has(n)) continue;
            seen.add(n);
            const up = steepest([at(k), at(q)], firm.avoid);
            if (up > RISE) barred.set(n, up), fresh++;
          }
      // (and the step it was on, or cut the corner of, whatever that looks like by itself)
      let d = 1e9,
        i = -1;
      for (let q = 0; q + 1 < path.length; q++) {
        const [ax, az] = at(path[q]),
          [bx, bz] = at(path[q + 1]),
          e = Math.hypot((ax + bx) / 2 - x, (az + bz) / 2 - z);
        if (e < d) (d = e), (i = q);
      }
      if (i >= 0 && d < 40 && !barred.has(name(path[i], path[i + 1]))) barred.set(name(path[i], path[i + 1]), RISE), fresh++;
    }
    if (!fresh && end(bad)) return closer();
  }
}
/** How much the land may go up and down within so many metres of a walk (m): more is a wall. */
const RISE = 4.4,
  WITHIN = 12,
  /** What a step over a wall costs: as good as barred. */
  OVER = 1e5;
/** Goes over a walk every other metre, and tells how much the land goes up and down there within the last twelve; what is built counts as 40 m. */
function over(pts: [number, number][], tell: (x: number, z: number, up: number) => void, avoid: [number, number, number][] = []) {
  const H: number[] = [];
  let left = 0;
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1],
      [bx, bz] = pts[i],
      l = Math.hypot(bx - ax, bz - az);
    for (; left <= l; left += 2) {
      const x = ax + ((bx - ax) * left) / (l || 1),
        z = az + ((bz - az) * left) / (l || 1),
        g = ground(x, z);
      H.push(Math.max(g, G.level));
      let low = 1e9,
        high = -1e9;
      for (let k = Math.max(0, H.length - 1 - WITHIN / 2); k < H.length; k++) (low = Math.min(low, H[k])), (high = Math.max(high, H[k]));
      tell(x, z, avoid.some(([a, b, r]) => Math.abs(a - x) < r && Math.hypot(a - x, b - z) < r) ? 40 : high - low);
    }
    left -= l;
  }
}
/** Where a walk goes over a wall: a point for each, some ten metres apart. */
export function walls(pts: [number, number][], avoid?: [number, number, number][], rise = RISE): [number, number][] {
  const out: [number, number][] = [];
  over(pts, (x, z, up) => up > rise && (!out.length || Math.hypot(x - out[out.length - 1][0], z - out[out.length - 1][1]) > 10) && out.push([x, z]), avoid);
  return out;
}
/** The highest wall on it (m). */
export function steepest(pts: [number, number][], avoid?: [number, number, number][]) {
  let most = 0;
  over(pts, (x, z, up) => (most = Math.max(most, up)), avoid);
  return most;
}
/** Whether a place lies on a wall, or right beside one. */
const round = (x: number, z: number) => {
  const h = Array.from({ length: 9 }, (_, i) => (i ? [10 * Math.cos(i * 0.785), 10 * Math.sin(i * 0.785)] : [0, 0])).map(([a, b]) => Math.max(ground(x + a, z + b), G.level));
  return Math.max(...h) - Math.min(...h) > RISE;
};
/** What `append` makes of the end of a walk and what goes on from it. */
const joined = (tail: [number, number][], more: [number, number][]) => resample(chaikin([...tail, ...more.slice(1)], 2), 16);

/** Join a newly refined stretch onto the walk so far, smoothing across the join (only the last few
 * points of the walk so far move, all well ahead of the party). */
export function append(walk: [number, number][], more: [number, number][]) {
  if (!walk.length) {
    walk.push(...more);
    return;
  }
  const keep = Math.max(1, walk.length - 8);
  walk.splice(keep - 1, walk.length - keep + 1, ...joined(walk.slice(keep - 1), more));
}
/** The end of a walk that `append` smooths anew: `refine`'s `tail`. */
export const tailOf = (walk: [number, number][]) => walk.slice(Math.max(1, walk.length - 8) - 1);

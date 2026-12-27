// The way up. Once in the day the walk leaves the valley and climbs to a place high over it, with the land far below, and comes down to its road again. (The owner, 2026-12-24, of height in the countries we have: yes to
// all; the High peaks first: "a way that climbs to a ledge".) The mountains were there; but the road looks for the easiest way through them, and never goes up. So here all the ground round the road is asked how it can
// be climbed to, by somebody who goes no steeper than a path does; of what is reached that way the place is taken from which one looks down furthest over the land; and the path is cut into the mountainside
// (vista/bench.ts), for a hillside too steep to stand on is where the views are. Found once, when the day's file is made (worlds.mjs): it takes some seconds. A page that finds no file has a day without a climb.
import { Bench, type Climb } from "../vista/bench";
import { pointAt } from "../vista/journey";
import { G, biomeAt, ground, uncut } from "../vista/land";
import { REGIONS, regionOf } from "./regions";
import type { Road } from "./road";

/** The countries that have one, for now. */
const HIGH = ["High peaks", "Fire land", "Rice terraces", "Jungle towers", "Red rock towers"],
 
  STEP = 12,
  /** How far beside the road is looked (m). */
  SIDE = 1100,
  /** How steep the path may be, and the hillside it is cut into: steeper, and it would be a gallery. */
  ALONG = 0.3,
  ACROSS = 1.25,
  /** Half the path's width, and that of the place at the top (m): the land is told every two metres. */
  HALF = 2,
  TOP = 5.5;
type P2 = [number, number];
interface Field {
  x0: number;
  z0: number;
  w: number;
  h: number;
  H: Float32Array;
  wet: Uint8Array;
}
/** The steps one can take on the lattice: to the eight around, and those between them two on. */
const WAYS: [number, number, number][] = [];
for (let dj = -2; dj <= 2; dj++)
  for (let di = -2; di <= 2; di++) {
    const [a, b] = [Math.abs(di), Math.abs(dj)];
    if (Math.max(a, b) === 1 || (a === 2 && b === 1) || (a === 1 && b === 2)) WAYS.push([di, dj, Math.hypot(di, dj)]);
  }

/** What a bend costs, against so many metres of path: so it goes in long sweeps over the face of a mountain, with few bends, as paths do. (Without it the lattice's best way up is a staircase of small zigzags.) */
const BEND = WAYS.map(([a, b]) => WAYS.map(([c, d]) => {
  const t = Math.abs(Math.atan2(a * d - b * c, a * c + b * d));
  return t < 0.1 ? 0 : 10 * t + 13 * t * t;
}));
/** From some places to all others within `most`, bends counted: what it costs, and the way there (from there back to where one came from). `dear`: ground that costs five times as much. */
function sweep(F: Field, from: number[], most: number, dear?: Uint8Array): { cost: (k: number) => number; way: (k: number) => number[] } {
  const { w, h, H, wet } = F,
    n = WAYS.length,
    // (a window round them)
    R = Math.min(120, Math.ceil(most / STEP)),
    fi = from.map((k) => k % w),
    fj = from.map((k) => (k / w) | 0),
    a0 = Math.max(3, Math.min(...fi) - R),
    b0 = Math.max(3, Math.min(...fj) - R),
    ww = Math.min(w - 4, Math.max(...fi) + R) - a0 + 1,
    hh = Math.min(h - 4, Math.max(...fj) + R) - b0 + 1,
    cost = new Float32Array(ww * hh * n).fill(1e9),
    by = new Int32Array(ww * hh * n).fill(-1),
    // (by whole metres: a list to each, and the lists one after another)
    lists: number[][] = [],
    put = (d: number, q: number) => (lists[d | 0] ??= []).push(q),
    of = (i: number, j: number) => ((j - b0) * ww + i - a0) * n;
  for (const k of from) for (let o = 0; o < n; o++) (cost[of(k % w, (k / w) | 0) + o] = 0), put(0, of(k % w, (k / w) | 0) + o);
  for (let d = 0; d < Math.min(most, lists.length); d++)
    for (let at = 0; lists[d] && at < lists[d].length; at++) {
      const q = lists[d][at],
        c = cost[q];
      if ((c | 0) !== d) continue;
      const o = q % n,
        cell = (q - o) / n,
        i = (cell % ww) + a0,
        j = ((cell / ww) | 0) + b0,
        k = j * w + i,
        gx = (H[k + 1] - H[k - 1]) / (2 * STEP),
        gz = (H[k + w] - H[k - w]) / (2 * STEP);
      for (let p = 0; p < n; p++) {
        const [di, dj, l] = WAYS[p],
          ii = i + di,
          jj = j + dj;
        if (ii < a0 || jj < b0 || ii >= a0 + ww || jj >= b0 + hh) continue;
        const t = jj * w + ii;
        if (wet[t]) continue;
        const up = Math.abs(H[t] - H[k]) / (l * STEP),
          side = Math.abs(gx * -dj + gz * di) / l;
        if (up > ALONG || side > ACROSS) continue;
        const e = c + l * STEP * (1 + 2 * up + 1.2 * Math.max(0, side - 0.35)) * (dear?.[t] ? 5 : 1) + (c ? BEND[o][p] : 0),
          z = of(ii, jj) + p;
        if (e < cost[z] - 1e-3 && e < most) (cost[z] = e), (by[z] = q), put(e, z);
      }
    }
  const best = (k: number) => {
    const i = k % w,
      j = (k / w) | 0;
    if (i < a0 || j < b0 || i >= a0 + ww || j >= b0 + hh) return -1;
    let m = of(i, j);
    for (let o = 1; o < n; o++) if (cost[of(i, j) + o] < cost[m]) m = of(i, j) + o;
    return m;
  };
  return {
    cost: (k) => (best(k) < 0 ? 1e9 : cost[best(k)]),
    way: (k) => {
      const out: number[] = [];
      for (let q = best(k); q >= 0; q = by[q]) {
        const cell = Math.floor(q / n);
        out.push((((cell / ww) | 0) + b0) * w + (cell % ww) + a0);
      }
      return out;
    },
  };
}

/** How far one looks down from a place, over the best sixth of the round (m), and which way that is; nothing where the land does not fall away at one's feet. */
function outlook(x: number, z: number, y: number): { down: number; az: number } | undefined {
  const falls = Array.from({ length: 12 }, (_, a) => y - ground(x + Math.sin((a * Math.PI) / 6) * 60, z + Math.cos((a * Math.PI) / 6) * 60));
  if (!falls.some((f) => f > 28)) return;
  const down = Array.from({ length: 24 }, (_, a) => {
    const sx = Math.sin((a * Math.PI) / 12),
      sz = Math.cos((a * Math.PI) / 12);
    let ridge = -1e9,
      sum = 0,
      n = 0;
    for (let r = 30; r < 2600; r *= 1.17) {
      const g = ground(x + sx * r, z + sz * r),
        up = (g - y - 1.7) / r;
      // (what lies behind a ridge is not seen)
      if (up >= ridge - 0.004 && r >= 150) (sum += y - g), n++;
      ridge = Math.max(ridge, up);
    }
    return n > 3 ? sum / n : 0;
  });
  let best = 0,
    az = 0;
  for (let a = 0; a < 24; a++) {
    const m = (down[a] + down[(a + 1) % 24] + down[(a + 2) % 24] + down[(a + 3) % 24]) / 4;
    if (m > best && falls[Math.round((a + 1.5) / 2) % 12] > 22) (best = m), (az = ((a + 1.5) * Math.PI) / 12);
  }
  return best > 60 ? { down: best, az } : undefined;
}
/** The lattice's zigzag as a path: its corners rounded off, a point every 5 m. */
function eased(w: P2[]): P2[] {
  let p = w;
  for (let go = 0; go < 4; go++) {
    const q: P2[] = [p[0]];
    for (let i = 0; i < p.length - 1; i++) {
      const [a, b] = [p[i], p[i + 1]];
      q.push([0.75 * a[0] + 0.25 * b[0], 0.75 * a[1] + 0.25 * b[1]], [0.25 * a[0] + 0.75 * b[0], 0.25 * a[1] + 0.75 * b[1]]);
    }
    p = [...q, p[p.length - 1]];
    if (go) p = p.map((c, i) => (i && i < p.length - 1 ? [(p[i - 1][0] + 2 * c[0] + p[i + 1][0]) / 4, (p[i - 1][1] + 2 * c[1] + p[i + 1][1]) / 4] : c));
  }
  const at = [0];
  for (let i = 1; i < p.length; i++) at.push(at[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const n = Math.max(2, Math.round(at[at.length - 1] / 5));
  return Array.from({ length: n + 1 }, (_, i) => pointAt(p, at, (at[at.length - 1] * i) / n));
}
/** A climb for this day, if there is one worth the way. `say`: what was looked at (sums/climbs.ts). */
export function climb(R: Road, say?: (s: string) => void, among = HIGH[0]): Climb | undefined {
  return uncut(() => find(R, among, say));
}
const SPURS: boolean = false;
/** One for each high country that has a place worth it, in the order in which the road comes to them. (Found each by itself on the land without any.) */
export function climbs(R: Road, say?: (s: string) => void): Climb[] {
  // (none, since the owner saw them, 2026-12-25: "facing the back of a mountain and the entire screen is obscured. Backtracking is boring. It's confusing and unclear why we're moving off the path." A road that has to go
  // over a pass or through a tunnel may use what is here: the path cut into a slope, no steeper than one walks)
  if (!SPURS) return [];
  const l = HIGH.map((n) => climb(R, (s) => say?.(`${n}: ${s}`), n)).filter((c): c is Climb => !!c).sort((a, b) => a.from - b.from);
  // (two on either side of a border: the first)
  return l.filter((c, i) => !i || c.from > Math.max(...l.slice(0, i).map((q) => q.to)) + 150);
}
function find(R: Road, among: string, say?: (s: string) => void): Climb | undefined {
  const end = R.at[R.at.length - 1],
    // (not where the day begins, nor where it ends)
    on: [number, number, number][] = [];
  for (let s = 600; s < end - 2500; s += 24) {
    const [x, z] = pointAt(R.way, R.at, s);
    if (REGIONS[regionOf(biomeAt(x, z))]?.name === among) on.push([x, z, s]);
  }
  if (on.length < 20) return void say?.("the road does not come through a high country");
  const x0 = Math.min(...on.map((p) => p[0])) - SIDE,
    z0 = Math.min(...on.map((p) => p[1])) - SIDE,
    w = Math.ceil((Math.max(...on.map((p) => p[0])) + SIDE - x0) / STEP),
    h = Math.ceil((Math.max(...on.map((p) => p[1])) + SIDE - z0) / STEP),
    F: Field = { x0, z0, w, h, H: new Float32Array(w * h), wet: new Uint8Array(w * h) },
    node = (x: number, z: number) => Math.round((z - z0) / STEP) * w + Math.round((x - x0) / STEP),
    at = (k: number): P2 => [x0 + (k % w) * STEP, z0 + ((k / w) | 0) * STEP],
    mark = new Map<number, number>();
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) (F.H[j * w + i] = ground(x0 + i * STEP, z0 + j * STEP)), (F.wet[j * w + i] = G.level > F.H[j * w + i] - 1.5 || G.river < G.rw * 3 + 60 ? 1 : 0);
  for (const [x, z, s] of on) if (!F.wet[node(x, z)]) mark.set(node(x, z), s);
  const first = sweep(F, [...mark.keys()], 3200),
    seen: { k: number; down: number; az: number; worth: number }[] = [];
  for (let j = 6; j < h - 6; j += 2)
    for (let i = 6; i < w - 6; i += 2) {
      const k = j * w + i,
        c = first.cost(k);
      if (c > 3000 || c < 250) continue;
      const [x, z] = at(k);
      // (in its own country: from the jungle towers one went up the next country's volcano, a kilometre beside that one's own way up)
      if (REGIONS[regionOf(biomeAt(x, z))]?.name !== among) continue;
      const v = outlook(x, z, F.H[k]);
      if (!v) continue;
      // (worth the way is how far one looks down, and how far one has come up: a brink right beside the road is no climb)
      const way = first.way(k),
        up = F.H[k] - F.H[way[way.length - 1]];
      if (up > 50) seen.push({ k, ...v, worth: 0.6 * Math.min(v.down, 260) + Math.min(up, 190) - c / 25 });
    }
  seen.sort((a, b) => b.worth - a.worth);
  const tried: number[] = [];
  for (const v of seen) {
    const [x, z] = at(v.k);
    if (tried.length >= 60) break;
    if (tried.some((k) => Math.hypot(at(k)[0] - x, at(k)[1] - z) < 60)) continue;
    tried.push(v.k);
    const c = path(R, F, v, mark, at, first, say);
    // (over both ends of it: one in the rice terraces of 20261225 went down to a lake, 50 m under the road it had left)
    const over = typeof c === "string" ? 0 : c.path[c.top][2] - Math.max(c.path[0][2], c.path[c.path.length - 1][2]);
    // (and as the land will have it: where two legs lie close they pull at each other, by up to a metre at two climbs of 20261227)
    const bench = typeof c === "string" ? undefined : new Bench(c),
      off = bench ? Math.max(...(c as Climb).path.map(([x, z, y]) => Math.abs(lies(bench, x, z) - y))) : 0;
    if (typeof c !== "string" && over >= 45 && off < 0.4) return c;
    say?.(`not at ${x.toFixed(0)}, ${z.toFixed(0)} (${v.down.toFixed(0)} m down): ${typeof c === "string" ? c : off >= 0.4 ? `the land would lie ${off.toFixed(1)} m off the path` : `only ${over.toFixed(0)} m over where it leaves the road or comes back`}`);
  }
  say?.(`none of ${tried.length} high places will do`);
}
/** The ground as the land has it by a path (vista/land.ts, `ground`): the mean of as much of it as a point of the lattice stands for. */
function lies(b: Bench, x: number, z: number) {
  let h = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) h += (i && j ? 1 : i || j ? 2 : 4) * b.height(x + i * 1.3, z + j * 1.3, ground(x + i * 1.3, z + j * 1.3));
  return h / 16;
}
/** A piece of path, from one end to the other. */
interface Leg {
  q: P2[];
  y: number[];
  at: number[];
}
/** Points on the lattice as a path one can build: rounded, evened out over some 12 m, never steeper than a path is, and never far from the ground; or why that cannot be. */
function leg(points: P2[]): Leg | string {
  const q = eased(points),
    n = q.length,
    g = q.map(([x, z]) => ground(x, z)),
    y = g.slice(),
    at = [0];
  for (let i = 1; i < n; i++) at.push(at[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]));
  for (let go = 0; go < 12; go++) for (let i = 1; i < n - 1; i++) y[i] = 0.25 * y[i - 1] + 0.5 * y[i] + 0.25 * y[i + 1];
  for (let go = 0; go < 3000; go++) {
    let worst = 0;
    for (let i = 1; i < n; i++) {
      const o = Math.abs(y[i] - y[i - 1]) - 0.33 * (at[i] - at[i - 1]);
      if (o <= 0) continue;
      worst = Math.max(worst, o);
      const t = (Math.sign(y[i] - y[i - 1]) * o) / 2;
      if (i > 1) y[i - 1] += t;
      if (i < n - 1) y[i] -= t;
    }
    if (worst < 0.004) break;
  }
  for (let i = 0; i < n; i++) if (Math.abs(y[i] - g[i]) > 6.5) return `it would lie ${(y[i] - g[i]).toFixed(1)} m over the land`;
  const l = { q, y, at };
  return close(l, l) ?? l;
}
/** Two legs, one above the other, need room for the slope between them. (Where they meet, at the top and in a bend, they may come together.) */
function close(a: Leg, b: Leg): string | undefined {
  for (let i = 0; i < a.q.length; i++)
    for (let k = a === b ? i + 1 : 0; k < b.q.length; k++) {
      const by = a === b ? b.at[k] - a.at[i] : a.at[a.at.length - 1] - a.at[i] + b.at[k],
        up = Math.abs(b.y[k] - a.y[i]);
      if (by < 45 || up < 1.2) continue;
      const d = Math.hypot(b.q[k][0] - a.q[i][0], b.q[k][1] - a.q[i][1]);
      if (d < 2 * HALF + 3 + up / 2.4) return `its legs lie ${d.toFixed(0)} m apart, one ${up.toFixed(0)} m over the other`;
    }
}
/** Which way to look from each point of the path: where the land falls away and no rock stands before the eye, turning as slowly as that allows, and at the top where the view is for which one came. (Looking all the way up as
 * one does from the top, the first film had a third of its picture, and for ten seconds all of it, full of the mountainside: 2026-12-25.) */
export function gaze(P: [number, number, number, number][], top: number, az: number): number[] {
  const N = 36,
    TURN = (2 * Math.PI) / N,
    // how much of the picture, some 60 degrees wide, rock would fill in each direction, and how far one would look down
    cost = P.map(([x, z, y]) => {
      const eye = y + 4.6,
        rays = Array.from({ length: N }, (_, a) => {
          const sx = Math.sin(a * TURN),
            sz = Math.cos(a * TURN);
          let up = -1,
            sum = 0,
            n = 0;
          for (let r = 7; r < 1500; r *= 1.42) {
            const g = ground(x + sx * r, z + sz * r);
            // (a ridge far off is a view; what stands close by is a wall)
            up = Math.max(up, (g - eye) / r - (r > 250 ? 0.25 : 0));
            if (r > 100) (sum += eye - g), n++;
          }
          return 1.6 * Math.max(0, Math.min(1, (up + 0.15) / 0.35)) - 0.35 * Math.max(0, Math.min(1, sum / n / 120));
        });
      return rays.map((_, a) => 0.3 * rays[a] + 0.2 * (rays[(a + 1) % N] + rays[(a + N - 1) % N]) + 0.15 * (rays[(a + 2) % N] + rays[(a + N - 2) % N]) + 0.1 * (rays[(a + 3) % N] + rays[(a + N - 3) % N]));
    }),
    want = Math.round(az / TURN),
    // the best row of them, no more than one step of 10 degrees from a point to the next, and each step costing something
    best = [cost[0].slice()],
    by: number[][] = [];
  for (let i = 1; i < P.length; i++) {
    const row: number[] = [],
      from: number[] = [];
    for (let a = 0; a < N; a++) {
      let least = 1e9,
        b0 = a;
      for (const [d, c] of [[0, 0], [1, 0.05], [-1, 0.05]]) {
        const b = (a + d + N) % N;
        if (best[i - 1][b] + c < least) (least = best[i - 1][b] + c), (b0 = b);
      }
      const off = Math.abs(((a - want) % N + N + N / 2) % N - N / 2);
      row.push(least + cost[i][a] + (Math.abs(i - top) < 4 ? 0.8 * off : 0.002 * off));
      from.push(b0);
    }
    best.push(row);
    by.push(from);
  }
  let a = best[P.length - 1].indexOf(Math.min(...best[P.length - 1]));
  const out = [a];
  for (let i = P.length - 2; i >= 0; i--) out.unshift((a = by[i][a]));
  // (as one row of angles without a jump, its steps rounded off)
  for (let i = 1; i < out.length; i++) while (Math.abs(out[i] - out[i - 1]) > N / 2) out[i] += out[i] < out[i - 1] ? N : -N;
  let l = out.map((q) => q * TURN);
  for (let go = 0; go < 14; go++) l = l.map((q, i) => (l[Math.max(0, i - 1)] + 2 * q + l[Math.min(l.length - 1, i + 1)]) / 4);
  return l.map((q) => Math.round(q * 1000) / 1000);
}
/** The path up to one place and down again; or why there is none. */
function path(R: Road, F: Field, v: { k: number; az: number }, mark: Map<number, number>, at: (k: number) => P2, first: ReturnType<typeof sweep>, say?: (s: string) => void): Climb | string {
  const ways = first.way(v.k).reverse(),
    s1 = mark.get(ways[0])!,
    up = leg([pointAt(R.way, R.at, s1), ...ways.slice(1).map(at)]);
  if (typeof up === "string") return up;
  // down another way than up, if there is one: what lies within some 40 m of the way up costs five times as much, but for the last bit
  const dear = new Uint8Array(F.w * F.h);
  ways.forEach((k, i) => {
    if (i < ways.length - 3) for (let dj = -3; dj <= 3; dj++) for (let di = -3; di <= 3; di++) if (di * di + dj * dj < 12) dear[k + dj * F.w + di] = 1;
  });
  const back = sweep(F, [v.k], 6000, dear);
  let last = -1,
    least = 1e9;
  for (const [k, s] of mark) if (Math.abs(s - s1) > 60 && Math.abs(s - s1) < 2600 && back.cost(k) + 0.25 * Math.abs(s - s1) < least) (least = back.cost(k) + 0.25 * Math.abs(s - s1)), (last = k);
  const s2 = last < 0 ? s1 : mark.get(last)!,
    other = last < 0 ? "there is no other" : leg([...back.way(last).reverse().slice(0, -1).map(at), pointAt(R.way, R.at, s2)]),
    apart = typeof other === "string" ? other : close(up, other),
    turned = (l: Leg): Leg => ({ q: l.q.slice().reverse(), y: l.y.slice().reverse(), at: l.at.map((_, i) => l.at[l.at.length - 1] - l.at[l.at.length - 1 - i]) }),
    // (else by the way one came)
    down = apart === undefined ? (other as Leg) : turned(up),
    // (the one that was found first may be the one to come down by)
    [a, b] = apart === undefined && s2 < s1 ? [turned(down), turned(up)] : [up, down],
    top = a.q.length - 1,
    end = a.at[top],
    wide = (m: number) => HALF + (TOP - HALF) * Math.max(0, 1 - Math.abs(m - end) / 16),
    six = (n: number) => Math.round(n * 16) / 16,
    all = [...a.q.map((q, i) => [...q, a.y[i], wide(a.at[i])]), ...b.q.slice(1).map((q, i) => [...q, b.y[i + 1], wide(end + b.at[i + 1])])].map((p) => p.map(six) as [number, number, number, number]);
  if (apart !== undefined) say?.(`down by the way one came: ${apart}`);
  return { path: all, top, az: Math.round(v.az * 1000) / 1000, look: gaze(all, top, v.az), from: Math.min(s1, apart === undefined ? s2 : s1), to: Math.max(s1, apart === undefined ? s2 : s1 + 1) };
}

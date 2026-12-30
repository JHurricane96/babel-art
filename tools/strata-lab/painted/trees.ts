// The painted page's trees, shrubs and rocks: the artist's (../concept/models/painted-*.ts), made ready for the card. Each has three versions made
// from one plan, so its outline stays as it comes nearer. All are 1 tall here and scaled when they are planted.
import { clamp } from "../concept/models/mesh";
import { PAINTED } from "../concept/models/painted-kinds";
import { GROUND } from "../concept/models/painted-ground";
import { ROCKS } from "../concept/models/painted-rocks";
import { SHRUBS } from "../concept/models/painted-shrubs";
import { TREE_KINDS } from "../vista/common";
import { AUTUMN, LAND_NAMES, REACHES, landParams, wideOf } from "./lands";
import { LOW_NAMES, asMade, bloomOf } from "./low";
import { LANDS } from "../concept/models/painted-lands";

export interface Grown {
  pos: Float32Array;
  /** Packed: -127..127 and 0..65535 (linear). (4 numbers a point where 4 bytes make a word.) */
  nor: Int8Array;
  col: Uint16Array;
  /** Leaf (1) or bark (0); how far the wind moves it (0 to 1); how open to the sky it is; which corner of which spray of leaves (0 to 255: ../concept/models/types.ts, `cut`). */
  more: Uint8Array;
  idx: Uint32Array;
  /** What each point becomes by the time the next version takes over (see `towards`): where it is then (`REACHES` is 32767); its normal, and how open to the sky; its colour,
   * and how far the wind moves it. */
  to?: Int16Array;
  toNor?: Int8Array;
  toCol?: Uint16Array;
}

const srgb = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
/** The ways to lay the corners of one triangle on another's. */
const CORNERS = [[0, 1, 2], [1, 2, 0], [2, 0, 1], [0, 2, 1], [2, 1, 0], [1, 0, 2]],
  area = ([a, b, c]: number[][]) => Math.hypot((b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2;
/** How far apart the colours of two leaves may be (0 to 1.7) for one to become the other. */
const ALIKE = 0.3;
/** Let a version become the next, simpler one as it goes further off, so that nothing is seen of the change from one to the other. For every triangle of the next one's
 * leaves a single leaf near it grows into just that; all other single leaves dwindle; and what hangs together (trunks, limbs, the masses of a crown, rocks) comes to lie on the next
 * one's surface. */
function towards(m: Grown, next: Grown) {
  const n = m.pos.length / 3,
    N = next.idx.length / 3,
    P = next.pos,
    part = (g: Grown, v: number) => (g.more[v * 4] > 127 ? 1 : 0),
    to = (m.to = new Int16Array(n * 4)),
    toNor = (m.toNor = new Int8Array(n * 4)),
    toCol = (m.toCol = new Uint16Array(n * 4)),
    /** Point `v` becomes that place in triangle `t` of the next one. */
    give = (v: number, t: number, a: number, b: number, c: number) => {
      const I = [next.idx[t * 3], next.idx[t * 3 + 1], next.idx[t * 3 + 2]],
        at = (q: ArrayLike<number>, w: number, e: number) => a * q[I[0] * w + e] + b * q[I[1] * w + e] + c * q[I[2] * w + e];
      for (let e = 0; e < 3; e++) {
        to[v * 4 + e] = Math.round(32767 * Math.max(-1, Math.min(1, at(P, 3, e) / REACHES)));
        toNor[v * 4 + e] = Math.round(at(next.nor, 4, e));
        toCol[v * 4 + e] = Math.round(at(next.col, 3, e));
      }
      toNor[v * 4 + 3] = Math.round((at(next.more, 4, 2) / 255) * 127);
      toCol[v * 4 + 3] = Math.round((at(next.more, 4, 1) / 255) * 65535);
    },
    mid = (g: Grown, t: number, e: number) => (g.pos[g.idx[t * 3] * 3 + e] + g.pos[g.idx[t * 3 + 1] * 3 + e] + g.pos[g.idx[t * 3 + 2] * 3 + e]) / 3;
  // the next one's triangles: the middle, how far they reach from it, which part
  const M = new Float32Array(N * 4),
    kind = new Uint8Array(N);
  for (let t = 0; t < N; t++) {
    for (let e = 0; e < 3; e++) M[t * 4 + e] = mid(next, t, e);
    for (const q of [0, 1, 2]) M[t * 4 + 3] = Math.max(M[t * 4 + 3], Math.hypot(P[next.idx[t * 3 + q] * 3] - M[t * 4], P[next.idx[t * 3 + q] * 3 + 1] - M[t * 4 + 1], P[next.idx[t * 3 + q] * 3 + 2] - M[t * 4 + 2]));
    kind[t] = part(next, next.idx[t * 3]);
  }
  const has = [kind.includes(0), kind.includes(1)];
  // single leaves: triangles that share no point with another
  const uses = new Uint8Array(n);
  for (const v of m.idx) uses[v]++;
  const single: number[] = [];
  for (let t = 0; t < m.idx.length / 3; t++) if (part(m, m.idx[t * 3]) && uses[m.idx[t * 3]] + uses[m.idx[t * 3 + 1]] + uses[m.idx[t * 3 + 2]] === 3) single.push(t);
  const done = new Uint8Array(n),
    // (three to choose from for each is enough to find one near by)
    // (the single ones of the next version first, and then what hangs together there: that has what hangs together here to lie on it)
    knit = next.idx.reduce((a, v) => (a[v]++, a), new Uint8Array(P.length / 3)),
    alone = (t: number) => +(knit[next.idx[t * 3]] + knit[next.idx[t * 3 + 1]] + knit[next.idx[t * 3 + 2]] === 3),
    leaves = [...kind.keys()].filter((t) => kind[t]).sort((a, b) => alone(b) - alone(a) || M[b * 4 + 3] - M[a * 4 + 3]),
    every = Math.max(1, Math.floor(single.length / (leaves.length * 3 + 1))),
    some = single.filter((_, i) => i % every === 0),
    S = Float32Array.from(some.flatMap((t) => [mid(m, t, 0), mid(m, t, 1), mid(m, t, 2)])),
    taken = new Uint8Array(some.length),
    /** How a leaf looks (each colour by its root, as the eye has it): of this version, and of the next. */
    hue = (g: Grown, t: number) => [0, 1, 2].map((e) => (Math.sqrt(g.col[g.idx[t * 3] * 3 + e] / 65535) + Math.sqrt(g.col[g.idx[t * 3 + 1] * 3 + e] / 65535) + Math.sqrt(g.col[g.idx[t * 3 + 2] * 3 + e] / 65535)) / 3),
    H = Float32Array.from(some.flatMap((t) => hue(m, t)));
  const half = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  let all = leaves.length > 0;
  for (const t of leaves) {
    let best = -1,
      d = 1e9;
    const h = hue(next, t),
      far = (alone(t) ? 0.25 : 0.1) + M[t * 4 + 3],
      mx = M[t * 4],
      my = M[t * 4 + 1],
      mz = M[t * 4 + 2];
    for (let i = 0; i < taken.length; i++) {
      if (taken[i]) continue;
      // (near by, which most are not, so that is asked first, and nearer than the best so far)
      const dx = S[i * 3] - mx,
        dy = S[i * 3 + 1] - my,
        dz = S[i * 3 + 2] - mz,
        e = dx * dx + dy * dy + dz * dz;
      if (e > far * far || e > d) continue;
      // (and of its colour: a petal does not grow into a green leaf. It did, whenever none was nearer: the pieces of a jungle flower flew across the sky into the great leaf beside it, and back)
      const c = (H[i * 3] - h[0]) ** 2 + (H[i * 3 + 1] - h[1]) ** 2 + (H[i * 3 + 2] - h[2]) ** 2;
      if (c > ALIKE ** 2) continue;
      if (e + 0.25 * c < d) (d = e + 0.25 * c), (best = i);
    }
    // (none left of its kind: it comes with the next version)
    if (best < 0) {
      all = false;
      continue;
    }
    taken[best] = 1;
    // (which corner to which: as moves them least, turned or turned over; and not so that it is but a sliver half way, or a flower's petals seem to shrink to threads in the air)
    const v = [0, 1, 2].map((q) => m.idx[some[best] * 3 + q]),
      w = [0, 1, 2].map((q) => next.idx[t * 3 + q]),
      least = Math.min(area(v.map((p) => [0, 1, 2].map((e) => m.pos[p * 3 + e]))), area(w.map((p) => [0, 1, 2].map((e) => P[p * 3 + e])))),
      // (a spray of leaves tip to tip, or its leaves would lie the wrong way round)
      tip = v.findIndex((p) => m.more[p * 4 + 3] % 4 === 2),
      over = w.findIndex((p) => next.more[p * 4 + 3] % 4 === 2),
      cost = (c: number[]) => {
        let move = 0;
        for (let q = 0; q < 3; q++) {
          const p = v[q] * 3, r = w[c[q]] * 3;
          let b = 0;
          for (let e = 0; e < 3; e++) (b += (m.pos[p + e] - P[r + e]) ** 2), (half[q][e] = (m.pos[p + e] + P[r + e]) / 2);
          move += b;
        }
        return move + 8 * Math.max(0, 0.7 * least - area(half)) + (tip >= 0 && over >= 0 && c[tip] !== over ? 1e6 : 0);
      },
      costs = CORNERS.map(cost),
      c = CORNERS[costs.reduce((a, b, i) => (b < costs[a] ? i : a), 0)];
    v.forEach((p, q) => (give(p, t, +(c[q] === 0), +(c[q] === 1), +(c[q] === 2)), (done[p] = 1)));
  }
  /** The next one's nearest place to a point, on the same part of it if it has that. (Of places just as near, that in the first triangle. A point's neighbours mostly lie by one triangle:
   * the last answer is tried first, and leaves hardly any other to look at.) */
  const pick = (t: number[]) => ({ t, M: Float32Array.from(t.flatMap((k) => [M[k * 4], M[k * 4 + 1], M[k * 4 + 2], M[k * 4 + 3]])) }),
    whole = pick([...kind.keys()]),
    parted = [0, 1].map((of) => pick(whole.t.filter((t) => kind[t] === of))),
    last = [-1, -1],
    X = next.idx.map((v) => v * 3),
    near = (x: number, y: number, z: number, of: number): [number, number, number, number] => {
      let d = 1e9,
        // (nothing whose middle is further off than this and its own reach can be nearer)
        reach = Math.sqrt(d),
        best = 0,
        w0 = 1,
        w1 = 0,
        w2 = 0,
        found = false;
      const only = has[of],
        look = (t: number) => {
          const a = X[t * 3],
            b = X[t * 3 + 1],
            c = X[t * 3 + 2],
            w = onto(P, a, b, c, x, y, z),
            e = (w[0] * P[a] + w[1] * P[b] + w[2] * P[c] - x) ** 2 + (w[0] * P[a + 1] + w[1] * P[b + 1] + w[2] * P[c + 1] - y) ** 2 + (w[0] * P[a + 2] + w[1] * P[b + 2] + w[2] * P[c + 2] - z) ** 2;
          if (e < d || (e === d && found && t < best)) (d = e), (reach = Math.sqrt(d) * 1.000001), (best = t), (found = true), ([w0, w1, w2] = w);
        };
      if (last[of] >= 0) look(last[of]);
      const among = only ? parted[of] : whole,
        R = among.M;
      for (let o = 0; o < R.length; o += 4) {
        const dx = x - R[o],
          dy = y - R[o + 1],
          dz = z - R[o + 2],
          far = reach + R[o + 3];
        if (dx * dx + dy * dy + dz * dz <= far * far) look(among.t[o >> 2]);
      }
      if (found) last[of] = best;
      return [best, w0, w1, w2];
    };
  for (const t of single) {
    const v = [m.idx[t * 3], m.idx[t * 3 + 1], m.idx[t * 3 + 2]];
    if (done[v[0]]) continue;
    // (a leaf that is not needed: it dwindles where it is, in its own colour)
    for (const p of v) {
      for (let e = 0; e < 3; e++) (to[p * 4 + e] = Math.round(32767 * Math.max(-1, Math.min(1, mid(m, t, e) / REACHES)))), (toNor[p * 4 + e] = m.nor[p * 4 + e]), (toCol[p * 4 + e] = m.col[p * 3 + e]);
      (toNor[p * 4 + 3] = Math.round(m.more[p * 4 + 2] / 2.01)), (toCol[p * 4 + 3] = m.more[p * 4 + 1] * 257), (done[p] = 1);
    }
  }
  // (the masses of a crown, where single leaves make up all of the next one: each of them comes to lie flat in one leaf of that, for between two it would show)
  if (all) {
    const up = Int32Array.from({ length: n }, (_, i) => i),
      f = (i: number) => {
        while (up[i] !== i) i = up[i] = up[up[i]];
        return i;
      },
      same = new Map<number, number>(),
      sum = new Map<number, number[]>();
    for (let v = 0; v < n; v++) {
      if (done[v] || !part(m, v)) continue;
      const key = ((Math.round(m.pos[v * 3] * 4000) + 20000) * 40001 + Math.round(m.pos[v * 3 + 1] * 4000) + 20000) * 40001 + Math.round(m.pos[v * 3 + 2] * 4000) + 20000,
        w = same.get(key);
      if (w === undefined) same.set(key, v);
      else up[f(v)] = f(w);
    }
    for (let t = 0; t < m.idx.length; t += 3) if (!done[m.idx[t]] && part(m, m.idx[t])) (up[f(m.idx[t + 1])] = f(m.idx[t])), (up[f(m.idx[t + 2])] = f(m.idx[t]));
    for (let v = 0; v < n; v++) {
      if (done[v] || !part(m, v)) continue;
      const s = sum.get(f(v)) ?? sum.set(f(v), [0, 0, 0, 0, -1]).get(f(v))!;
      for (let e = 0; e < 3; e++) s[e] += m.pos[v * 3 + e];
      s[3]++;
    }
    for (const s of sum.values()) s[4] = near(s[0] / s[3], s[1] / s[3], s[2] / s[3], 1)[0];
    for (let v = 0; v < n; v++) {
      if (done[v] || !part(m, v)) continue;
      const t = sum.get(f(v))![4];
      give(v, t, ...onto(P, next.idx[t * 3] * 3, next.idx[t * 3 + 1] * 3, next.idx[t * 3 + 2] * 3, m.pos[v * 3], m.pos[v * 3 + 1], m.pos[v * 3 + 2]));
      done[v] = 1;
    }
  }
  for (let v = 0; v < n; v++) if (!done[v]) give(v, ...near(m.pos[v * 3], m.pos[v * 3 + 1], m.pos[v * 3 + 2], part(m, v)));
  mend(m);
}
/** Where a limb that the next version does not have lies between two that it has, some of its points go to the one and some to the other, and the wood between would be drawn
 * out from limb to limb, a sheet right across the crown. Such a triangle closes instead, into that of its corners which goes the least way. */
function mend(m: Grown) {
  const to = m.to!,
    toNor = m.toNor!,
    toCol = m.toCol!,
    n = m.pos.length / 3,
    was = (a: number, b: number) => Math.hypot(m.pos[a * 3] - m.pos[b * 3], m.pos[a * 3 + 1] - m.pos[b * 3 + 1], m.pos[a * 3 + 2] - m.pos[b * 3 + 2]),
    is = (a: number, b: number) => Math.hypot(to[a * 4] - to[b * 4], to[a * 4 + 1] - to[b * 4 + 1], to[a * 4 + 2] - to[b * 4 + 2]) / 16383.5,
    goes = (a: number) => Math.hypot(to[a * 4] / 16383.5 - m.pos[a * 3], to[a * 4 + 1] / 16383.5 - m.pos[a * 3 + 1], to[a * 4 + 2] / 16383.5 - m.pos[a * 3 + 2]),
    // (its corners, and the one it closes into)
    from: number[] = [],
    into: number[] = [];
  for (let t = 0; t < m.idx.length; t += 3) {
    const v = [m.idx[t], m.idx[t + 1], m.idx[t + 2]];
    if (m.more[v[0] * 4] > 127) continue;
    if (Math.max(is(v[0], v[1]), is(v[1], v[2]), is(v[2], v[0])) <= 1.5 * Math.max(was(v[0], v[1]), was(v[1], v[2]), was(v[2], v[0])) + 0.03) continue;
    const k = v.reduce((a, b) => (goes(b) < goes(a) ? b : a));
    v.forEach((p, q) => ((m.idx[t + q] = n + from.length), from.push(p), into.push(k)));
  }
  if (!from.length) return;
  const more = <A extends Float32Array | Int8Array | Uint8Array | Uint16Array | Int16Array>(a: A, w: number, of: number[]): A => {
    const o = new (a.constructor as new (n: number) => A)(a.length + of.length * w);
    o.set(a);
    of.forEach((v, i) => o.set(a.subarray(v * w, v * w + w), a.length + i * w));
    return o;
  };
  m.pos = more(m.pos, 3, from);
  m.nor = more(m.nor, 4, from);
  m.col = more(m.col, 3, from);
  m.more = more(m.more, 4, from);
  m.to = more(to, 4, into);
  m.toNor = more(toNor, 4, into);
  m.toCol = more(toCol, 4, into);
}
/** The place in a triangle that is nearest to a point, as shares of its corners. */
function onto(P: Float32Array, a: number, b: number, c: number, x: number, y: number, z: number): [number, number, number] {
  const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2],
    vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2],
    d1 = ux * (x - P[a]) + uy * (y - P[a + 1]) + uz * (z - P[a + 2]),
    d2 = vx * (x - P[a]) + vy * (y - P[a + 1]) + vz * (z - P[a + 2]);
  if (d1 <= 0 && d2 <= 0) return [1, 0, 0];
  const d3 = ux * (x - P[b]) + uy * (y - P[b + 1]) + uz * (z - P[b + 2]),
    d4 = vx * (x - P[b]) + vy * (y - P[b + 1]) + vz * (z - P[b + 2]);
  if (d3 >= 0 && d4 <= d3) return [0, 1, 0];
  const C = d1 * d4 - d3 * d2;
  if (C <= 0 && d1 >= 0 && d3 <= 0) return [1 - d1 / (d1 - d3), d1 / (d1 - d3), 0];
  const d5 = ux * (x - P[c]) + uy * (y - P[c + 1]) + uz * (z - P[c + 2]),
    d6 = vx * (x - P[c]) + vy * (y - P[c + 1]) + vz * (z - P[c + 2]);
  if (d6 >= 0 && d5 <= d6) return [0, 0, 1];
  const B = d5 * d2 - d1 * d6;
  if (B <= 0 && d2 >= 0 && d6 <= 0) return [1 - d2 / (d2 - d6), 0, d2 / (d2 - d6)];
  const A = d3 * d6 - d5 * d4;
  if (A <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) return [0, 1 - (d4 - d3) / (d4 - d3 + d5 - d6), (d4 - d3) / (d4 - d3 + d5 - d6)];
  const k = 1 / (A + B + C);
  return [A * k, B * k, C * k];
}
/** A tree brought to a height of 1 and to one mesh. `lod`: 0 near, 1, 2 far. */
export function grown(kind: number, seed: number, lod: number): Grown {
  const m = made1(kind, seed, lod);
  if (lod < 2) towards(m, made1(kind, seed, lod + 1));
  return m;
}
function made1(kind: number, seed: number, lod: number): Grown {
  const name = LAND_NAMES[kind] ?? LOW_NAMES[kind] ?? TREE_KINDS[kind % AUTUMN].name,
    made = [(kind < 100 ? PAINTED : kind < 200 ? SHRUBS : kind < 300 ? ROCKS : kind < 400 ? GROUND : LANDS)[name](seed, { detail: 2 - lod, ...landParams(kind), ...(kind >= AUTUMN && kind < 100 ? { season: "autumn" } : {}), ...(bloomOf(kind) ? { bloom: bloomOf(kind)! } : {}) })].flat(),
    n = made.reduce((a, d) => a + d.positions.length / 3, 0),
    top = asMade(kind) ? 1 : made.reduce((a, d) => d.positions.reduce((b, y, i) => (i % 3 === 1 ? Math.max(b, y) : b), a), 0.01) * wideOf(kind),
    o: Grown = { pos: new Float32Array(n * 3), nor: new Int8Array(n * 4), col: new Uint16Array(n * 3), more: new Uint8Array(n * 4), idx: new Uint32Array(made.reduce((a, d) => a + (d.indices?.length ?? d.positions.length / 3), 0)) };
  let v = 0,
    t = 0;
  for (const d of made) {
    const k = d.positions.length / 3,
      leaf = d.kind === "foliage" ? 1 : 0;
    for (let i = 0; i < k * 3; i++) (o.pos[v * 3 + i] = d.positions[i] / top), (o.col[v * 3 + i] = Math.round(65535 * srgb(clamp(d.colors[i]))));
    for (let i = 0; i < k; i++) {
      const w = (v + i) * 4;
      (o.more[w] = 255 * leaf), (o.more[w + 1] = Math.round(255 * clamp(d.wind?.[i] ?? 0))), (o.more[w + 2] = Math.round(255 * clamp(d.open?.[i] ?? 1))), (o.more[w + 3] = d.cut?.[i] ?? 0);
      for (let q = 0; q < 3; q++) o.nor[w + q] = Math.round(127 * d.normals![i * 3 + q]);
    }
    const m = d.indices?.length ?? k;
    for (let i = 0; i < m; i++) o.idx[t + i] = (d.indices ? d.indices[i] : i) + v;
    v += k;
    t += m;
  }
  // (flowers from far off: with the green between them, not a strip of one pure colour)
  if (kind >= 320 && kind < 400 && lod === 2) for (let i = 0; i < n * 3; i++) o.col[i] = Math.round(o.col[i] * 0.6 + 65535 * 0.4 * [0.17, 0.23, 0.06][i % 3]);
  return o;
}

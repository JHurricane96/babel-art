// The travellers who walk before us and what they do on the way. First of all three plain grown people in a red, an ochre and a blue coat (`walker-red`, `walker-ochre`, `walker-blue`; the owner's choice, 2026-12-25), below.
//
// And a party of four, set aside for now, that walks before us, seen from behind and a little above, 12 to 25 m off (the concept session's
// choice, 2026-12-25): each has another outline, so that one knows them before any colour. The guide, tall and narrow in a
// long red cloak, a lantern on the staff; the bearer, broad under a frame of baggage higher than the head; the child with a
// kite on the back and a scarf that never hangs still; the old one, small, bent, under a flat straw hat, a basket on the arm.
// No faces, by the owner's rule. Bodies are people.ts's; what they wear and carry is here.
//
// They have acts of their own beside the walk and the run (`PARTY_CLIPS`). In a leap the body's own place goes from one
// stone to the next: `leapAt` says when it is where, and which pose goes with it, for any distance, so that the foot that
// pushes off and the foot that lands stay where they are put.
import { reach } from "./creature";
import { Mesh, type V3, add, along, clamp, cross, dot, hex, lerp, mix, mul, norm, smooth, sub, tone } from "./mesh";
import { type Held, type Stance, worker } from "./people";
import { type Doing, beats, mixD, plain, rod, running, walking, wave } from "./painted-folk";
import { BAGS, type Bag, HIPS, bagAt, cloakOf, girth } from "./cloaks";
import type { MeshData, Params } from "./types";
export { type Cloak, cloakMesh, cloakOf } from "./cloaks";

export type Act = "walk" | "run" | "leap" | "wait" | "give" | "back" | "point" | "rope" | Rest;
/** Only the three plain ones have this: `hold`, standing with the left hand on the rope beside them. */
export type Rest = "hold";
/** How many poses each act has, whether it goes round, and how long it takes (s; the walk and the run: see `PARTY[name].walk`, the leap: `leapAt`).
 * `give`, `back`, `point` go from standing to the held pose and stop there: played backwards they end. */
export const PARTY_CLIPS: Record<Act, { poses: number; loop: boolean; seconds: number }> = {
  walk: { poses: 16, loop: true, seconds: 0 },
  run: { poses: 16, loop: true, seconds: 0 },
  leap: { poses: 28, loop: false, seconds: 0 },
  wait: { poses: 12, loop: true, seconds: 6 },
  give: { poses: 8, loop: false, seconds: 0.8 },
  back: { poses: 8, loop: false, seconds: 0.7 },
  point: { poses: 8, loop: false, seconds: 0.6 },
  rope: { poses: 16, loop: true, seconds: 0 },
  hold: { poses: 12, loop: true, seconds: 5 },
};
type Stand = Doing;
/** One key of a leap: u, the hips x y, the bend, the head, the turn, the right foot x y toe, the left, the right hand x y z, the left. */
type Key = [number, [number, number], number, number, number, [number, number, number], [number, number, number], V3, V3];
interface Leap {
  /** The foot that pushes off is `off` ahead of the body when it is set down, and the body goes `push` m over it; the one that lands is `land` ahead, and the body goes `on` m on. */
  off: number;
  push: number;
  land: number;
  on: number;
  /** Seconds from setting that foot down to leaving the ground, and from landing to going on. */
  up: number;
  down: number;
  /** How high over the higher of the two stones the body rises: so much, and so much more for each metre. */
  high: [number, number];
  /** Which feet push (0 the right, 1 the left), and which land. */
  from: number[];
  to: number[];
  /** Where in the push and in the landing (0 to 1) the body is, of the way it goes in them. */
  going: (s: number) => number;
  stopping: (s: number) => number;
  keys: Key[];
}
interface Traveller {
  seed: number;
  tall: number;
  headed?: number;
  /** How much broader than other people. */
  broad?: number;
  wears: Params;
  walk: [number, number];
  run: [number, number];
  rope: [number, number];
  leap: Leap;
  at(act: Act, u: number): Stand;
  more(m: Mesh, k: Held, d: Stand, act: Act, u: number, budgeted: number): Hang | void;
}
/** Of a leap's 0 to 1: up to here they push, up to there they fly. */
const UP = 0.25,
  FLY = 0.68;

// ---- Cloth that hangs, and comes after.

/** How far back it is carried (radians from hanging straight down; more than 1.57 is above level), at `u` of the act and `v` of its length: what is lower comes later. */
type Lag = (act: Act, u: number, v: number) => number;
const from = (table: [number, number][]) => (u: number) => {
  let i = 0;
  while (i < table.length - 2 && u > table[i + 1][0]) i++;
  const [a, b] = [table[i], table[i + 1]];
  return lerp(a[1], b[1], smooth(0, 1, clamp((u - a[0]) / (b[0] - a[0]))));
};
/** Both sides of a sheet of cloth, lit by how it hangs; `out`: which way its right side looks (none: it turns as it likes). */
function both(m: Mesh, nu: number, nv: number, p: (i: number, j: number) => V3, out: ((i: number, j: number) => V3) | null, col: (i: number, j: number) => V3, lining = 0.5) {
  const P = Array.from({ length: nv + 1 }, (_, j) => Array.from({ length: nu + 1 }, (_, i) => p(i, j)));
  for (const s of [1, -1]) {
    const id = P.map((row, j) =>
      row.map((q, i) => {
        // (the way across and the way down are given so that their product looks out)
        const g = cross(sub(row[Math.min(nu, i + 1)], row[Math.max(0, i - 1)]), sub(P[Math.min(nv, j + 1)][i], P[Math.max(0, j - 1)][i])),
          o = out ? norm(out(i, j)) : ([0, 0, 0] as V3),
          n = norm(add(Math.hypot(...g) < 1e-9 ? [0, 1, 0] : norm(g), mul(o, 0.35)));
        return m.v(s > 0 ? q : along(q, n, -0.007), tone(col(i, j), s > 0 ? 1 : lining), mul(n, s), 0, 1);
      }),
    );
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) s > 0 ? m.quad(id[j][i], id[j][i + 1], id[j + 1][i + 1], id[j + 1][i]) : m.quad(id[j][i], id[j + 1][i], id[j + 1][i + 1], id[j][i + 1]);
  }
}
/** How far back the body and the legs are at a height (m of a body 1.75 m tall): cloth lies on them and does not go through. */
function behind(d: Stand, k: Held): (y: number) => number {
  const c: [number, number, number][] = [];
  for (const u of [0, 0.1, 0.2, 0.3, 0.4, 0.5]) { const p = k.spine(u); c.push([p[0] / k.size, p[1] / k.size, 0.17]); }
  d.feet.forEach((f) => {
    const g = reach([d.hip[0], d.hip[1]], [f[0], f[1]], 0.42, 0.41, 1);
    for (let i = 0; i <= 8; i++) { const [a, b, t] = i < 4 ? [[d.hip[0], d.hip[1]], g.mid, i / 4] : [g.mid, g.end, i / 4 - 1]; c.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t), 0.12]); }
  });
  return (y) => c.reduce((x, [cx, cy, r]) => (Math.abs(y - cy) < r ? Math.min(x, cx - Math.sqrt(r * r - (y - cy) ** 2)) : x), 9);
}
/** A cloak from the shoulders: `long` m, its hem `wide` m to either side, open in front. */
function cloak(m: Mesh, k: Held, d: Stand, o: { c: V3; long: number; wide: number; deep: number; seed: number; hood?: boolean; back: (v: number) => number }) {
  const D = k.detail,
    s = k.size,
    [nu, nv] = [[8, 6], [12, 9], [26, 15]][D],
    keep = behind(d, k),
    [ct, st] = [Math.cos(0.75 * d.turn), Math.sin(0.75 * d.turn)],
    A = (i: number) => lerp(1.95, -1.95, i / nu),
    fold = (a: number, v: number) => (D ? 0.055 * v ** 0.8 * Math.sin(a * 5.2 + o.seed + 0.9 * Math.sin(a * 2.1 + o.seed)) : 0),
    neck = o.hood ? 0 : 1,
    // column by column, from the shoulders down
    cols = Array.from({ length: nu + 1 }, (_, i) => {
      const a = A(i),
        ca = Math.cos(a),
        sa = Math.sin(a),
        P: V3[] = [];
      if (neck) P.push(mul(k.spine(0.57, -0.075 * ca, 0.082 * sa), 1 / s));
      const w0 = 0.232,
        d0 = o.hood ? 0.152 : 0.135;
      let q = mul(k.spine(0.485, -d0 * ca, w0 * sa), 1 / s);
      P.push(q);
      const n = nv - neck;
      for (let j = 1; j <= n; j++) {
        const v = j / n,
          t = o.back(v - 0.5 / n) * (0.3 + 0.7 * clamp(ca + 0.35)),
          l = o.long / n,
          // (it widens as it goes down, and more above than below)
          dr = (v ** 0.7 - ((j - 1) / n) ** 0.7),
          rx = -(o.deep - d0) * dr * ca - fold(a, v) * ca + fold(a, (j - 1) / n) * ca,
          rz = (o.wide - w0) * dr * sa + fold(a, v) * sa - fold(a, (j - 1) / n) * sa;
        q = [q[0] - l * Math.sin(t) + rx * ct - rz * st, q[1] - l * Math.cos(t), q[2] + rz * ct + rx * st];
        const x = keep(q[1]) - 0.015;
        if (ca > 0.1 && q[0] > x) q = [lerp(q[0], x, smooth(0.1, 0.45, ca)), q[1], q[2]];
        if (q[1] < 0.05) q = [q[0] - (0.05 - q[1]) * 0.6, 0.05, q[2]];
        P.push(q);
      }
      return P;
    });
  both(m, nu, nv, (i, j) => mul(cols[i][j], s), (i) => [-Math.cos(A(i)) * ct - Math.sin(A(i)) * st * 0, 0.15, Math.sin(A(i))], (i, j) => {
    const v = j / nv, a = A(i);
    return tone(mix(o.c, hex("#4a3a30"), 0.35 * smooth(0.82, 1, v)), 0.98 + 2.6 * fold(a, v) + 0.1 * smooth(0.25, 0, v) - (j === nv ? 0.12 : 0));
  });
}
/** A strip of cloth from the nape: a scarf's end, a ribbon. */
function streamer(m: Mesh, k: Held, foot: V3, o: { c: V3; long: number; wide: number; n: number; back: (v: number) => number; side: (v: number) => number; end?: V3 }) {
  let q = foot;
  const l = (o.long * k.size) / o.n,
    P: V3[] = [q],
    B: V3[] = [];
  for (let j = 1; j <= o.n; j++) { const v = (j - 0.5) / o.n, t = o.back(v), z = o.side(v); q = add(q, mul(norm([-Math.sin(t), -Math.cos(t), z]), l)); if (q[1] < 0.04) q = [q[0], 0.04, q[2]]; P.push(q); }
  for (let j = 0; j <= o.n; j++) { const g = norm(sub(P[Math.min(o.n, j + 1)], P[Math.max(0, j - 1)])), tw = 0.5 * Math.sin(j * 1.1); B.push(norm(add(cross(g, [0.2, 1, 0.1]), mul([0, 1, 0], tw)))); }
  both(m, 1, o.n, (i, j) => along(P[j], B[j], (i - 0.5) * o.wide * k.size * (0.75 + 0.25 * Math.min(1, j / 2))), null, (_i, j) => tone(o.end && j >= o.n - 1 ? o.end : o.c, 0.9 + 0.1 * Math.sin(j * 1.9)), 0.78);
}

// ---- What they carry.

const WOOD = hex("#6d5a45"),
  STRAW = hex("#cdb06a"),
  IRON = hex("#3b3634");
/** A turned thing: rings of a radius at a height along `up` from `c`. */
function turned(m: Mesh, c: V3, up: V3, rows: [r: number, y: number, col: V3][], n: number) {
  const x = norm(cross(up, [0.31, 0.12, 1])),
    z = cross(x, up),
    P = (i: number, j: number): V3 => { const a = (i / n) * Math.PI * 2; return along(along(c, up, rows[j][1]), x, Math.cos(a) * rows[j][0], z, Math.sin(a) * rows[j][0]); };
  const id = rows.map((r, j) => Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * Math.PI * 2, e = rows[Math.min(rows.length - 1, j + 1)], b = rows[Math.max(0, j - 1)], o = add(mul(x, Math.cos(a)), mul(z, Math.sin(a))), g = norm([e[1] - b[1], -(e[0] - b[0]), 0]); return m.v(P(i, j), r[2], norm(add(mul(o, Math.abs(g[0]) < 1e-6 && Math.abs(g[1]) < 1e-6 ? 1 : g[0]), mul(up, g[1]))), 0, 1); }));
  for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i < n; i++) m.quad(id[j][i], id[j + 1][i], id[j + 1][i + 1], id[j][i + 1]);
}
/** A box with its middle at `c`, half as long as the three given ways. */
function crate(m: Mesh, c: V3, a: V3, b: V3, e: V3, col: V3, soft = 0) {
  for (const [n, p, q] of [[a, b, e], [b, e, a], [e, a, b]]) for (const s of [1, -1]) {
    const o = add(c, mul(n, s)), w = norm(mul(n, s)), id = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([f, g]) => { const r = add(add(o, mul(p, f * (1 - soft))), mul(q, g * (1 - soft))); return m.v(r, tone(col, 0.9 + 0.1 * f * g + 0.12 * w[1]), norm(add(w, mul(norm(sub(r, c)), soft * 3))), 0, 1); });
    m.quad(id[0], id[1], id[2], id[3]);
  }
}
/** The way the back stands: from between the shoulder blades, up, back and to the right. */
function back(k: Held) {
  const a = k.spine(0.08, -0.13), b = k.spine(0.46, -0.13), up = norm(sub(b, a)), r0 = norm(sub(k.spine(0.4, -0.13, 0.2), k.spine(0.4, -0.13, -0.2))), out = norm(cross(r0, up)), right = cross(up, out);
  return { a, b, up, out: dot(out, sub(k.spine(0.3, -0.3), k.spine(0.3, 0))) > 0 ? out : mul(out, -1), right: dot(right, r0) > 0 ? right : mul(right, -1) };
}

// ---- The staff: held in the right hand, its foot on the ground or carried.
const STAFF = 2.12;
const staff = (hand: V3, foot: V3): Pick<Doing, "tool"> => { const w = norm(sub(hand, foot)), l = Math.hypot(...sub(hand, foot)); return { tool: { from: along(foot, w, STAFF), to: foot, grips: [STAFF - l, 0] } }; };

// ---- The four.

const still = (o: Partial<Stand> = {}): Stand => ({ hip: [0, 0.888, 0], bend: 0.07, head: 0.02, turn: 0, face: 0, feet: [[0.05, 0.08, 0.11], [-0.05, 0.08, -0.11]], toes: [0, 0], hands: [[0.05, 0.8, 0.26], [0.03, 0.8, -0.26]], ...o });
/** A stance from keys, evenly curved between them. */
function keyed(K: Key[], u: number): Stand {
  let i = 0;
  while (i < K.length - 2 && u > K[i + 1][0]) i++;
  const flat = (k: Key) => [...k[1], k[2], k[3], k[4], ...k[5], ...k[6], ...k[7], ...k[8]],
    at = (j: number) => K[clamp(j, 0, K.length - 1)],
    [a, b] = [K[i], K[i + 1]],
    h = b[0] - a[0],
    f = clamp((u - a[0]) / h),
    [p, q] = [flat(a), flat(b)],
    slope = (j: number) => { const [l, r] = [at(j - 1), at(j + 1)], dt = r[0] - l[0], [x, y] = [flat(l), flat(r)]; return x.map((v, e) => (y[e] - v) / dt); },
    [s, t] = [slope(i), slope(i + 1)],
    v = p.map((_, e) => { const f2 = f * f, f3 = f2 * f; return (2 * f3 - 3 * f2 + 1) * p[e] + (f3 - 2 * f2 + f) * h * s[e] + (3 * f2 - 2 * f3) * q[e] + (f3 - f2) * h * t[e]; }),
    d: Stand = { hip: [v[0], v[1], 0], bend: v[2], head: v[3], turn: v[4], face: 0, feet: [[v[5], v[6], 0.1], [v[8], v[9], -0.1]], toes: [v[7], v[10]], hands: [[v[11], v[12], v[13]], [v[14], v[15], v[16]]] };
  return d;
}
/** A leap's stance: from its keys, and the feet on the ground where they stand. */
function leaping(L: Leap, u: number): Stand {
  const d = keyed(L.keys, u);
  // (on its toes, a foot turns about its ball, which stays)
  const plant = (e: number, x: number, toe: number) => { const c = Math.cos(toe), n = Math.sin(toe), px = toe > 0 ? 0.165 : -0.085, py = -0.075; d.feet[e] = [x + px - (px * c + py * n), 0.08 + py - (py * c - px * n), d.feet[e][2]]; d.toes[e] = toe; };
  if (u <= UP) { const s = u / UP; L.from.forEach((e, j) => plant(e, L.off - 0.1 * j - L.push * L.going(s), 0.95 * smooth(0.45, 1, s))); }
  if (u >= FLY) { const s = (u - FLY) / (1 - FLY); L.to.forEach((e, j) => (j < 1 || L.to.length < 2 || s < 9 ? plant(e, L.land - 0.07 * j - L.on * L.stopping(s), (L.on > 0.5 ? 0.5 : 0) * smooth(0.7, 1, s)) : 0)); }
  return d;
}
const brake = (s: number) => 1 - (1 - s) ** 2.6;

/** The guide: hardly leaps. A long calm stride, the staff set down on the far stone with the foot, the cloak after. */
const guide: Traveller = {
  seed: 12,
  tall: 1.86,
  wears: { ...plain, coat: "#a8322a", trousers: "#40362f", head: "hood", high: 1 },
  walk: [1.06, 1.12],
  run: [1.3, 0.92],
  rope: [0.8, 1.15],
  leap: {
    off: 0.27, push: 0.58, land: 0.42, on: 0.64, up: 0.34, down: 0.62, high: [0.1, 0.05], from: [1], to: [0], going: (s) => s, stopping: brake,
    keys: [
      [0, [0, 0.865], 0.14, 0.05, 0.1, [-0.34, 0.2, 0.9], [0.27, 0.08, 0], [0.32, 1.2, 0.34], [-0.2, 0.95, -0.28]],
      [0.12, [0, 0.83], 0.16, 0.05, 0.05, [0.02, 0.32, 0.6], [0, 0.08, 0], [0.38, 1.25, 0.34], [-0.05, 0.92, -0.3]],
      [0.25, [0, 0.9], 0.1, 0, 0, [0.46, 0.34, 0], [-0.33, 0.17, 0.95], [0.46, 1.32, 0.34], [0.1, 1.02, -0.36]],
      [0.42, [0, 0.92], 0.07, 0, 0, [0.56, 0.34, -0.1], [-0.46, 0.33, 1.1], [0.48, 1.34, 0.34], [0.08, 1.14, -0.44]],
      [0.58, [0, 0.91], 0.08, 0.03, 0, [0.52, 0.24, -0.2], [-0.42, 0.34, 1.05], [0.47, 1.28, 0.34], [0.0, 1.16, -0.46]],
      [0.68, [0, 0.8], 0.13, 0.05, 0, [0.42, 0.08, -0.15], [-0.36, 0.28, 0.95], [0.42, 1.18, 0.34], [-0.04, 1.08, -0.42]],
      [0.79, [0, 0.75], 0.2, 0.05, 0, [0.1, 0.08, 0], [-0.22, 0.27, 0.8], [0.32, 1.08, 0.34], [-0.04, 0.95, -0.34]],
      [0.9, [0, 0.83], 0.15, 0.04, -0.05, [-0.14, 0.08, 0], [0.16, 0.2, 0.1], [0.28, 1.15, 0.34], [0, 0.9, -0.28]],
      [1, [0, 0.875], 0.1, 0.03, -0.1, [-0.25, 0.1, 0.3], [0.3, 0.08, -0.1], [0.3, 1.2, 0.34], [0.05, 0.86, -0.27]],
    ],
  },
  at(act, u) {
    const lean = (o: Partial<Stand>, hand: V3 = [0.3, 1.18, 0.33], foot: V3 = [0.36, 0, 0.36]): Stand => still({ ...o, ...staff(hand, foot), hands: [[0, 0, 0], o.hands?.[1] ?? [0.05, 0.82, -0.26]] });
    if (act === "walk" || act === "run" || act === "rope") {
      const long = this[act][0], w = walking(u, long), p = (((u - 0.5) % 1) + 1) % 1, z = act === "rope" ? 0.3 : 0.36, x0 = 0.4,
        // it is set down with the left foot, stays there, is lifted and swung on
        on = p < 0.62, s = (p - 0.62) / 0.38, foot: V3 = on ? [x0 - long * p, 0, z] : [lerp(x0 - long * 0.62, x0, s * s * (3 - 2 * s)), 0.13 * Math.sin(Math.PI * s), z];
      return { ...w, bend: act === "run" ? 0.16 : 0.08, ...staff([0.27 + 0.13 * Math.cos(2 * Math.PI * p), 1.2 + 0.02 * Math.cos(4 * Math.PI * u), 0.33], foot), hands: [[0, 0, 0], act === "rope" ? along3(u, long, -1) : w.hands[1]] };
    }
    if (act === "leap") {
      const d = leaping(this.leap, u), L = this.leap, s = clamp((u - FLY) / (1 - FLY)),
        path = from([[0, -0.05], [0.12, 0.1], [0.3, 0.55], [0.5, 0.86], [FLY, 0.68]])(u), x = u < FLY ? path : lerp(0.68 - L.on * L.stopping(s), 0.4, smooth(0.72, 1, s)),
        y = u < FLY ? from([[0, 0], [0.06, 0.05], [0.25, 0.42], [0.45, 0.42], [FLY, 0]])(u) : 0.1 * Math.sin(Math.PI * smooth(0.72, 1, s));
      return { ...d, ...staff(d.hands[0], [x, y, 0.36]), hands: [[0, 0, 0], d.hands[1]] };
    }
    // both hands on the staff; a long look one way, then the other
    if (act === "wait") { const t = beats(u, [0, 0, 0, 0.05, 0.12, 0.12, 0.12, 0, 0, -0.08, -0.08, 0]); return lean({ hip: [0, 0.888, beats(u, [0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, -0.02, -0.02, -0.02, -0.02, 0.02])], turn: t, face: beats(u, [0, 0, 0, 0.35, 0.7, 0.7, 0.7, 0.1, 0, -0.5, -0.5, 0]), hands: [[0, 0, 0], [0.3, 1.02, 0.1]] }); }
    // turned to who comes, the free hand held out low, the other holds on to the staff
    if (act === "give") return mixD(lean({}), lean({ hip: [0.02, 0.83, 0], bend: 0.3, head: 0.12, turn: 0.28, face: 0.05, feet: [[-0.2, 0.08, 0.13], [0.26, 0.08, -0.11]], hands: [[0, 0, 0], [0.62, 1.0, -0.14]] }, [0.12, 1.12, 0.42], [0.06, 0, 0.44]), smooth(0, 1, u));
    if (act === "back") return mixD(lean({}), lean({ turn: -0.62, face: -1.5, hip: [0, 0.885, 0.02], hands: [[0, 0, 0], [-0.1, 0.84, -0.24]] }, [0.3, 1.18, 0.2], [0.38, 0, 0.32]), smooth(0, 1, u));
    return mixD(lean({}), lean({ turn: 0.25, face: 0.05, head: -0.06, hands: [[0, 0, 0], [0.62, 1.5, -0.1]] }), smooth(0, 1, u));
  },
  more(m, k, d, act, u) {
    const D = k.detail, s = k.size, lag = LAG.cloak(act, u);
    cloak(m, k, d, { c: hex("#a8322a"), long: 0.98, wide: 0.33, deep: 0.27, seed: 3, hood: true, back: lag });
    const a = k.at(...d.tool!.from), b = k.at(...d.tool!.to), w = norm(sub(a, b));
    rod(m, k, [b, mix(a, b, 0.5), a], 0.019, WOOD);
    // the lantern on a hook at its top, hanging straight down whatever the staff does
    const h = add(a, [0.13 * s, -0.02 * s, 0]), sw = act === "leap" ? from([[0, 0.1], [0.3, 0.5], [0.55, -0.1], [0.72, -0.55], [0.85, 0.3], [1, 0]])(u) : act === "walk" || act === "run" ? 0.12 * wave(u, 0.1) : 0.03 * wave(u), dn = norm([-Math.sin(sw), -Math.cos(sw), 0.1 * Math.sin(sw * 2)]), at = (y: number) => along(h, dn, y * s), n = [4, 5, 8][D];
    rod(m, k, [along(a, w, -0.03 * s), add(a, [0.07 * s, 0.03 * s, 0]), h], 0.011, IRON);
    if (D) rod(m, k, [h, at(0.06), at(0.1)], 0.006, IRON);
    turned(m, at(0.1), dn, ([[0.012, 0, IRON], [0.06, 0.035, IRON], [0.058, 0.045, IRON], [0.05, 0.05, hex("#ffc766")], [0.052, 0.12, hex("#ffd98a")], [0.05, 0.17, hex("#ffb74e")], [0.06, 0.175, IRON], [0.05, 0.2, IRON], [0.004, 0.2, IRON]] as [number, number, V3][]).map(([r, y, c]) => [r * s, y * s, c]), n);
  },
};

/** A hand on the rope beside them: it stays where it is while they go by, then goes on to the next hold. `ROPE`: where the rope is, from the middle of who holds it. */
export const ROPE = { y: 0.97, z: 0.48 };
function along3(u: number, long: number, side: 1 | -1): V3 {
  const p = (((u + (side > 0 ? 0 : 0.5)) % 1) + 1) % 1, hold = 0.72, x0 = 0.36, s = (p - hold) / (1 - hold);
  return p < hold ? [x0 - long * p, ROPE.y, side * ROPE.z] : [lerp(x0 - long * hold, x0, s * s * (3 - 2 * s)), ROPE.y + 0.07 * Math.sin(Math.PI * s), side * ROPE.z];
}

/** The bearer: both feet together, deep into the knees; the baggage comes after and pushes half a step on. */
const bearer: Traveller = {
  seed: 31,
  tall: 1.78,
  broad: 1.13,
  wears: { ...plain, coat: "#bd8a33", trousers: "#a06f4c", head: "bare", kerchief: "#8b7a5e", beard: 1 },
  walk: [0.94, 1.08],
  run: [0.78, 0.6],
  rope: [0.66, 1.2],
  leap: {
    off: 0.1, push: 0.36, land: 0.36, on: 0.55, up: 0.62, down: 1.0, high: [0.13, 0.08], from: [0, 1], to: [1, 0], going: (s) => s ** 2.4, stopping: (s) => 0.54 * (1 - (1 - clamp(s / 0.45)) ** 2.2) + 0.46 * smooth(0.5, 0.85, s),
    keys: [
      [0, [0, 0.86], 0.24, 0.06, 0, [0.1, 0.08, 0], [0, 0.08, 0], [0.2, 1.2, 0.17], [0.2, 1.2, -0.17]],
      [0.09, [-0.06, 0.74], 0.5, 0.05, 0, [0.1, 0.08, 0], [0, 0.08, 0], [-0.1, 0.92, 0.36], [-0.1, 0.92, -0.36]],
      [0.16, [-0.08, 0.64], 0.66, 0.02, 0, [0, 0.08, 0.2], [-0.1, 0.08, 0.2], [-0.38, 0.98, 0.33], [-0.38, 0.98, -0.33]],
      [0.25, [0, 0.89], 0.3, 0, 0, [-0.26, 0.17, 0.95], [-0.36, 0.17, 0.95], [0.42, 1.28, 0.3], [0.42, 1.28, -0.3]],
      [0.38, [0, 0.9], 0.24, 0, 0, [-0.08, 0.3, 0.8], [-0.2, 0.33, 0.9], [0.44, 1.45, 0.42], [0.42, 1.45, -0.42]],
      [0.53, [0, 0.88], 0.3, 0.03, 0, [0.28, 0.32, 0.1], [0.18, 0.34, 0.2], [0.36, 1.42, 0.5], [0.34, 1.42, -0.5]],
      [0.68, [-0.02, 0.78], 0.32, 0.05, 0, [0.29, 0.08, 0], [0.36, 0.08, 0], [0.34, 1.24, 0.5], [0.34, 1.24, -0.5]],
      [0.77, [-0.08, 0.5], 0.72, 0.0, 0, [0.02, 0.08, 0], [0.1, 0.08, 0], [0.34, 0.66, 0.36], [0.34, 0.66, -0.36]],
      [0.85, [0.02, 0.58], 0.78, 0.02, 0.05, [0.06, 0.16, 0.2], [0.04, 0.08, 0], [0.3, 0.62, 0.24], [0.3, 0.64, -0.24]],
      [0.92, [0.02, 0.74], 0.5, 0.04, 0.05, [0.24, 0.12, 0], [-0.1, 0.08, 0], [0.26, 0.86, 0.26], [0.2, 0.86, -0.27]],
      [1, [0, 0.855], 0.26, 0.06, 0, [0.2, 0.08, 0], [-0.2, 0.08, 0], [0.2, 1.18, 0.17], [0.2, 1.18, -0.17]],
    ],
  },
  at(act, u) {
    const straps: [V3, V3] = [[0.2, 1.19, 0.17], [0.2, 1.19, -0.17]], rest = (o: Partial<Stand> = {}) => still({ hip: [0.02, 0.872, 0], bend: 0.24, head: 0.05, feet: [[0.07, 0.08, 0.14], [-0.06, 0.08, -0.14]], hands: straps, ...o });
    if (act === "leap") { const d = leaping(this.leap, u); if (u > FLY) { const s = (u - FLY) / (1 - FLY); if (s > 0.42) { const f = this.leap.keys, q = smooth(0.42, 0.85, s), x0 = 0.29 - this.leap.on * this.leap.stopping(s), x = lerp(x0, x0 + 0.42, q); void f; d.feet[0] = [x, 0.08 + 0.1 * Math.sin(Math.PI * q), 0.14]; d.toes[0] = 0; } } d.feet[0][2] = 0.14; d.feet[1][2] = -0.14; return d; }
    if (act === "walk" || act === "run") { const w = walking(u, this[act][0], 0.13); return { ...w, hip: [0, w.hip[1] - 0.02, w.hip[2] * 1.6], bend: 0.27, head: 0.05, turn: 0.4 * w.turn, hands: straps.map((h) => [h[0], h[1] + w.hip[1] - 0.885, h[2]]) as [V3, V3] }; }
    if (act === "rope") { const w = walking(u, this.rope[0], 0.12); return { ...w, hip: [0, w.hip[1] - 0.03, 0], bend: 0.3, head: 0.3, turn: 0.1, hands: [along3(u, this.rope[0], 1), along3(u, this.rope[0], -1)] }; }
    // hitches the load up with a jerk of the shoulders, looks back for the old one
    if (act === "wait") return rest({ hip: [0.02, beats(u, [0.872, 0.872, 0.872, 0.872, 0.82, 0.888, 0.872, 0.872, 0.872, 0.872, 0.872, 0.872]), beats(u, [0.02, 0.02, 0.02, 0.02, 0, 0, -0.02, -0.02, -0.02, -0.02, -0.02, 0])], bend: beats(u, [0.24, 0.24, 0.24, 0.24, 0.36, 0.2, 0.25, 0.24, 0.24, 0.24, 0.24, 0.24]), turn: beats(u, [-0.3, -0.3, 0, 0, 0, 0, 0, 0, 0, -0.15, -0.3, -0.3]), face: beats(u, [-1.3, -1.3, -0.2, 0, 0, 0, 0, 0.15, 0.15, -0.5, -1.3, -1.3]) });
    if (act === "give") return mixD(rest(), rest({ hip: [0, 0.8, 0], bend: 0.42, head: 0.15, feet: [[0.26, 0.08, 0.14], [-0.2, 0.08, -0.14]], hands: [[0.62, 1.0, 0.12], [0.18, 1.08, -0.2]] }), smooth(0, 1, u));
    if (act === "back") return mixD(rest(), rest({ turn: -0.55, face: -1.5, feet: [[0.12, 0.08, 0.13], [-0.1, 0.08, -0.15]] }), smooth(0, 1, u));
    return mixD(rest(), rest({ bend: 0.16, head: -0.08, turn: -0.12, hands: [[0.64, 1.42, 0.14], straps[1]] }), smooth(0, 1, u));
  },
  more(m, k, _d, act, u) {
    const D = k.detail, s = k.size, B = back(k), canvas = hex("#7f7257"), dark = hex("#5a4a3a"), roll = hex("#8d4a3c"),
      // it comes after: up when they are already coming down, down when they already stand
      jolt = act === "leap" ? from([[0, 0], [0.14, 0.02], [0.25, -0.035], [0.5, 0.02], [0.66, 0.075], [0.76, 0.05], [0.83, -0.045], [0.92, 0.01], [1, 0]])(u) : act === "walk" || act === "run" ? 0.014 * wave(2 * u, 0.1) : act === "wait" ? beats(u, [0, 0, 0, 0, -0.02, 0.04, 0, 0, 0, 0, 0, 0]) : 0,
      at = (y: number, o: number, z: number) => add(add(along(B.a, B.up, (y + jolt) * s), mul(B.out, o * s)), mul(B.right, z * s)), v = (y: number, o: number, z: number) => sub(add(add(mul(B.up, y * s), mul(B.out, o * s)), mul(B.right, z * s)), [0, 0, 0]);
    for (const z of [-0.19, 0.19]) { rod(m, k, [at(-0.12, 0.05, z), at(0.4, 0.06, z), at(0.93, 0.05, z * 1.04)], 0.018, WOOD); rod(m, k, [at(-0.1, 0.05, z), at(-0.1, 0.17, z), at(-0.1, 0.25, z)], 0.015, WOOD); }
    if (D) for (const y of [-0.1, 0.2, 0.52, 0.86]) rod(m, k, [at(y, 0.05, -0.22), at(y, 0.052, 0), at(y, 0.05, 0.22)], 0.014, WOOD);
    // a chest below, sacks on it, lashed
    crate(m, at(0.06, 0.18, 0), v(0.13, 0, 0), v(0, 0.12, 0), v(0, 0, 0.19), dark, 0.03);
    crate(m, at(0.33, 0.17, -0.045), v(0.13, 0, 0.012), v(0, 0.12, 0), v(-0.01, 0, 0.16), canvas, 0.14);
    crate(m, at(0.58, 0.155, 0.02), v(0.11, 0, 0), v(0, 0.11, 0), v(0, 0, 0.17), tone(canvas, 0.86), 0.18);
    if (D) { crate(m, at(0.36, 0.16, 0.15), v(0.1, 0, 0), v(0, 0.08, 0), v(0, 0, 0.055), hex("#93603c"), 0.16); for (const z of [-0.1, 0.1]) rod(m, k, [at(-0.08, 0.31, z), at(0.2, 0.312, z), at(0.45, 0.305, z), at(0.7, 0.275, z), at(0.76, 0.1, z)], 0.009, hex("#3f3328")); }
    // the blanket rolled across the top, above the head
    const e = [6, 8, 14][D], L = 0.27, c = at(0.86, 0.13, -L), R = [0.03, 0.082, 0.088, 0.086, 0.088, 0.082, 0.03], Y = [0, 0.012, 0.135, 0.27, 0.405, 0.528, 0.54];
    turned(m, c, B.right, Y.map((y, i): [number, number, V3] => [R[i] * s, y * s, i === 0 || i === 6 ? tone(roll, 0.6) : i === 2 || i === 4 ? tone(roll, 1.12) : roll]), e);
    if (D) for (const z of [-0.13, 0.13]) turned(m, at(0.86, 0.13, z - 0.012), B.right, [[0.09 * s, 0, dark], [0.094 * s, 0.012 * s, dark], [0.09 * s, 0.024 * s, dark]], e);
    // and the pot, on a cord from the frame: it swings
    const sw = act === "leap" ? from([[0, 0.1], [0.18, -0.5], [0.3, 0.6], [0.5, 1.0], [0.66, 0.9], [0.76, -0.7], [0.86, 0.45], [0.95, -0.2], [1, 0.05]])(u) : act === "walk" || act === "run" ? 0.22 * wave(u, 0.2) : act === "wait" ? beats(u, [0, 0, 0, 0, 0.1, -0.25, 0.14, -0.06, 0, 0, 0, 0]) : 0.03,
      h = at(0.1, 0.2, 0.235), dn = norm([-Math.sin(sw), -Math.cos(sw), 0.12]), p = along(h, dn, 0.12 * s), soot = hex("#46403c");
    rod(m, k, [h, mix(h, p, 0.5), p], 0.007, hex("#3f3328"));
    turned(m, p, dn, ([[0.02, 0, soot], [0.086, 0.004, tone(soot, 1.3)], [0.082, 0.02, soot], [0.1, 0.06, soot], [0.094, 0.12, tone(soot, 0.85)], [0.05, 0.15, tone(soot, 0.7)], [0.004, 0.152, tone(soot, 0.7)]] as [number, number, V3][]).map(([r, y, q]) => [r * s, y * s, q]), [6, 8, 12][D]);
  },
};

/** The child: runs from far back, arms wide, much too high, and is off again on the foot it lands on. */
const child: Traveller = {
  seed: 5,
  tall: 1.22,
  headed: 1.17,
  wears: { ...plain, coat: "#2f5f9e", trousers: "#57493a", head: "bare", jacket: 1 },
  walk: [0.98, 0.74],
  run: [1.55, 0.54],
  rope: [0.72, 0.8],
  leap: {
    off: 0.27, push: 0.62, land: 0.4, on: 0.68, up: 0.2, down: 0.36, high: [0.3, 0.13], from: [1], to: [0], going: (s) => s, stopping: (s) => 1 - (1 - s) ** 1.7,
    keys: [
      [0, [0, 0.83], 0.22, 0.04, 0.28, [-0.36, 0.4, 1.2], [0.27, 0.08, 0], [0.32, 1.14, 0.2], [-0.3, 1.02, -0.32]],
      [0.1, [0, 0.77], 0.3, 0.02, 0.1, [-0.05, 0.42, 0.9], [0, 0.08, 0], [0.05, 0.92, 0.36], [-0.1, 0.92, -0.36]],
      [0.18, [0, 0.85], 0.16, -0.05, -0.05, [0.32, 0.5, 0.3], [-0.2, 0.09, 0.4], [-0.02, 1.2, 0.55], [0.06, 1.25, -0.52]],
      [0.25, [0, 0.9], 0.04, -0.12, -0.1, [0.46, 0.5, 0.1], [-0.35, 0.17, 0.95], [0.02, 1.62, 0.52], [0.1, 1.68, -0.48]],
      [0.36, [0, 0.93], 0.0, -0.14, -0.05, [0.56, 0.46, 0.0], [-0.5, 0.42, 1.3], [0, 1.72, 0.54], [0.04, 1.75, -0.52]],
      [0.48, [0, 0.93], 0.08, -0.05, 0.04, [0.54, 0.46, -0.1], [-0.52, 0.55, 1.4], [0.02, 1.6, 0.6], [-0.02, 1.6, -0.6]],
      [0.6, [0, 0.9], 0.14, 0.02, 0.1, [0.5, 0.26, -0.25], [-0.44, 0.5, 1.2], [0.0, 1.66, 0.58], [-0.06, 1.62, -0.58]],
      [0.68, [0, 0.79], 0.22, 0.02, 0.12, [0.4, 0.08, -0.15], [-0.34, 0.42, 1.1], [-0.04, 1.5, 0.56], [-0.04, 1.42, -0.56]],
      [0.78, [0, 0.68], 0.42, 0.0, 0.05, [0.1, 0.08, 0], [-0.24, 0.36, 1.0], [-0.12, 1.0, 0.5], [0.05, 1.05, -0.5]],
      [0.89, [0, 0.8], 0.36, 0.02, -0.1, [-0.14, 0.08, 0.1], [0.12, 0.4, 0.5], [-0.12, 1.0, 0.34], [0.2, 1.05, -0.28]],
      [1, [0, 0.83], 0.26, 0.05, -0.26, [-0.32, 0.17, 0.7], [0.32, 0.14, -0.1], [-0.26, 1.02, 0.3], [0.32, 1.14, -0.2]],
    ],
  },
  at(act, u) {
    if (act === "leap") return leaping(this.leap, u);
    if (act === "run") return running(u);
    if (act === "walk") { const w = walking(u, this.walk[0], 0.08); return { ...w, turn: 1.5 * w.turn, head: -0.04 + 0.04 * wave(2 * u) }; }
    if (act === "rope") { const w = walking(u, this.rope[0], 0.08); return { ...w, bend: 0.2, head: 0.3, face: 0.35 * wave(u, 0.1), hands: [along3(u, this.rope[0], 1), along3(u, this.rope[0], -1)] }; }
    // never still for long: on its toes, looks over the edge, away, up
    if (act === "wait") return still({ hip: [beats(u, [0, 0, 0, -0.1, -0.12, -0.12, 0, 0, 0, 0, 0, 0]), beats(u, [0.888, 0.888, 0.888, 0.83, 0.82, 0.82, 0.9, 0.888, 0.9, 0.888, 0.888, 0.888]), beats(u, [0.03, 0.03, -0.03, 0, 0, 0, 0, 0.03, 0.03, 0.03, 0.03, 0.03])], bend: beats(u, [0.05, 0.05, 0.08, 0.62, 0.7, 0.68, 0.04, 0.02, 0.02, 0.05, 0.05, 0.05]), head: beats(u, [0, 0, 0.1, 0.75, 0.9, 0.86, 0, -0.3, -0.34, 0, 0, 0]), face: beats(u, [0, 0.6, 0.6, 0, 0, 0.25, 0, 0, -0.1, -0.7, -0.7, 0]), turn: beats(u, [0, 0.15, 0.1, 0, 0, 0, 0, 0, 0, -0.2, -0.2, 0]), feet: [[0.05, 0.08, 0.09], [-0.05, 0.08, -0.09]], hands: [[beats(u, [0.04, 0.04, 0.06, 0.02, -0.02, -0.02, 0.1, 0.05, 0.05, 0.04, 0.04, 0.04]), beats(u, [0.8, 0.8, 0.8, 0.84, 0.88, 0.88, 0.86, 0.82, 0.82, 0.8, 0.8, 0.8]), 0.27], [0.03, 0.82, -0.27]] });
    if (act === "give") return mixD(still(), still({ hip: [-0.05, 0.82, 0], bend: 0.26, head: -0.05, feet: [[0.24, 0.08, 0.1], [-0.18, 0.08, -0.1]], hands: [[0.6, 1.12, 0.1], [0.52, 1.08, -0.12]] }), smooth(0, 1, u));
    if (act === "back") return mixD(still(), still({ turn: 0.7, face: 1.5, hands: [[-0.1, 0.86, 0.3], [0.2, 0.86, -0.2]] }), smooth(0, 1, u));
    // at full stretch, on its toes
    return mixD(still(), still({ hip: [0.03, 0.9, 0], bend: 0.04, head: -0.16, turn: -0.3, feet: [[0.1, 0.08, 0.08], [-0.16, 0.1, -0.1]], toes: [0, 0.3], hands: [[0.6, 1.62, 0.1], [-0.16, 0.92, -0.36]] }), smooth(0, 1, u));
  },
  more(m, k, _d, act, u) {
    const D = k.detail, s = k.size, B = back(k), paper = hex("#dca23c"), red = hex("#b93a2a"), stick = hex("#8b6f4c"),
      // the kite lies on the back askew, its long point up beside the head
      flap = act === "leap" ? from([[0, 0], [0.2, 0.1], [0.4, 0.05], [0.6, 0.28], [0.72, 0.1], [0.84, -0.02], [1, 0]])(u) : act === "run" ? 0.05 + 0.05 * wave(2 * u) : 0,
      T = 0.5, cs = Math.cos(T), sn = Math.sin(T), c = add(along(B.a, B.up, 0.3 * s), mul(B.out, 0.075 * s)), hi = norm(add(mul(B.up, Math.cos(flap)), mul(B.out, Math.sin(flap)))),
      P = (y: number, z: number, o = 0): V3 => add(add(along(c, hi, (y * cs - z * sn) * s), mul(B.right, (y * sn + z * cs) * s)), mul(B.out, (o + 0.05 * Math.abs(z)) * s)),
      K: [number, number][] = [[0.5, 0], [0.16, 0.33], [-0.52, 0], [0.16, -0.33]], n = mul(B.out, 1);
    for (const f of [1, -1]) for (let i = 0; i < 4; i++) { const a = K[i], b = K[(i + 1) % 4], o = f > 0 ? 0.004 : -0.004, q = [P(0.16, 0, o), P(a[0], a[1], o), P(b[0], b[1], o)].map((p) => m.v(p, tone(i % 2 ? paper : red, f > 0 ? 1 : 0.7), mul(norm(add(n, mul(B.right, 0.25 * (i === 0 || i === 1 ? 1 : -1)))), f), 0, 1)); f > 0 ? m.tri(q[0], q[1], q[2]) : m.tri(q[0], q[2], q[1]); }
    rod(m, k, [P(0.52, 0, 0.012), P(0, 0, 0.012), P(-0.54, 0, 0.012)], 0.008, stick), rod(m, k, [P(0.16, -0.34, 0.012), P(0.16, 0, 0.012), P(0.16, 0.34, 0.012)], 0.007, stick);
    // its tail
    streamer(m, k, P(-0.54, 0, 0.01), { c: red, long: 0.55, wide: 0.035, n: [3, 5, 9][D], back: LAG.scarf(act, u, 0.8), side: (v) => 0.25 * Math.sin(v * 7 + u * 6.28), end: paper });
    // two turns of the scarf, and its long end from the nape
    const wool = hex("#e6d9bd"), nk = k.spine(0.575), up = norm(sub(k.spine(0.63), k.spine(0.53))), nn = [6, 8, 14][D];
    turned(m, along(nk, up, -0.045 * s), up, [[0.075, 0, tone(wool, 0.7)], [0.118, 0.012, wool], [0.122, 0.035, tone(wool, 0.85)], [0.105, 0.05, tone(wool, 0.75)], [0.112, 0.065, wool], [0.1, 0.09, wool], [0.07, 0.095, tone(wool, 0.7)]].map(([r, y, q]) => [(r as number) * s, (y as number) * s, q as V3]), nn);
    streamer(m, k, k.spine(0.575, -0.1, -0.03), { c: wool, long: 1.05, wide: 0.13, n: [5, 8, 16][D], back: LAG.scarf(act, u, 1), side: (v) => -0.12 + 0.22 * Math.sin(v * 5 - 6.28 * (act === "leap" ? u : 2 * u)) * v, end: tone(red, 0.95) });
  },
};

/** Where the old one's hand is taken: so far before the body as it lands, over the stone, to the right (of a body 1.75 m tall). */
const HAND: V3 = [0.62, 1.193, 0.14];
/** The old one: stops at the edge, looks down, a hand held out for the guide's; one careful step; and sets the hat straight. */
const old: Traveller = {
  seed: 22,
  tall: 1.56,
  wears: { ...plain, coat: "#4d6a3c", trousers: "#4a4138", head: "bare", beard: 0 },
  walk: [0.7, 1.0],
  run: [0.78, 0.78],
  rope: [0.52, 1.15],
  leap: {
    off: 0.1, push: 0.3, land: 0.4, on: 0.42, up: 0.75, down: 1.3, high: [0.05, 0.04], from: [1], to: [0], going: (s) => s ** 1.6, stopping: (s) => 1 - (1 - clamp(s / 0.6)) ** 2.4,
    keys: [
      [0, [-0.02, 0.84], 0.42, 0.42, 0, [0.04, 0.08, 0], [0.1, 0.08, 0], [0.4, 1.02, 0.12], [0.22, 0.98, -0.2]],
      [0.09, [-0.05, 0.79], 0.52, 0.5, 0, [0.02, 0.1, 0], [0.1, 0.08, 0], [0.46, 1.04, 0.1], [0.22, 0.96, -0.2]],
      [0.17, [0.0, 0.81], 0.42, 0.3, 0, [0.3, 0.24, 0], [-0.04, 0.08, 0], [0.5, 1.12, 0.1], [0.22, 1.0, -0.2]],
      [0.25, [0.04, 0.87], 0.3, 0.2, 0, [0.5, 0.24, -0.1], [-0.2, 0.17, 0.95], [0.5, 1.18, 0.12], [0.2, 1.04, -0.22]],
      [0.46, [0, 0.89], 0.26, 0.2, 0, [0.52, 0.22, -0.1], [-0.36, 0.24, 0.9], [0.46, 1.22, 0.16], [0.18, 1.08, -0.24]],
      [0.68, [0, 0.8], 0.36, 0.3, 0, [0.4, 0.08, -0.1], [-0.3, 0.2, 0.8], [0.46, 1.08, 0.14], [0.2, 1.0, -0.22]],
      [0.78, [0, 0.72], 0.5, 0.36, 0, [0.1, 0.08, 0], [-0.06, 0.16, 0.3], [0.42, 0.98, 0.14], [0.22, 0.92, -0.2]],
      [0.86, [0, 0.81], 0.4, 0.24, 0, [0, 0.08, 0], [-0.03, 0.09, 0], [0.3, 1.16, 0.2], [0.22, 0.96, -0.2]],
      [0.92, [0, 0.845], 0.3, 0.12, 0, [0, 0.08, 0], [-0.04, 0.08, 0], [0.2, 1.62, 0.2], [0.22, 1.0, -0.2]],
      [0.96, [0, 0.845], 0.3, 0.18, 0, [0, 0.08, 0], [-0.04, 0.08, 0], [0.22, 1.6, 0.18], [0.22, 1.0, -0.2]],
      [1, [0, 0.845], 0.32, 0.2, 0, [0, 0.08, 0], [-0.04, 0.08, 0], [0.14, 1.0, 0.24], [0.22, 1.0, -0.2]],
    ],
  },
  at(act, u) {
    const arm: V3 = [0.22, 1.0, -0.2], rest = (o: Partial<Stand> = {}) => still({ hip: [-0.02, 0.848, 0], bend: 0.32, head: 0.2, feet: [[0.05, 0.08, 0.1], [-0.05, 0.08, -0.1]], hands: [[0.12, 0.86, 0.24], arm], ...o });
    if (act === "leap") { const d = leaping(this.leap, u); if (u > FLY) { const s = (u - FLY) / (1 - FLY), q = smooth(0.12, 0.5, s); d.feet[1] = [lerp(-0.3, -0.05, q), 0.08 + 0.12 * (1 - q), -0.1], (d.toes[1] = 0.8 * (1 - q)); }
      // (the hand goes into the guide's in the air, and stays there, where the guide is, while the body comes after it: `handed`)
      const s = clamp((u - FLY) / (1 - FLY)), held = smooth(0.48, 0.66, u) * (1 - smooth(0.52, 0.7, s));
      d.hands[0] = mix(d.hands[0], [HAND[0] - this.leap.on * this.leap.stopping(s), HAND[1], HAND[2]], held);
      return d; }
    if (act === "walk" || act === "run") { const w = walking(u, this[act][0], 0.1); return { ...w, hip: [-0.02, w.hip[1] - 0.035, 1.4 * w.hip[2]], bend: 0.34, head: 0.2, turn: 0.6 * w.turn, hands: [[w.hands[0][0] + 0.1, w.hands[0][1] - 0.02, 0.24], [arm[0], arm[1] + w.hip[1] - 0.885, arm[2]]] }; }
    if (act === "rope") { const w = walking(u, this.rope[0], 0.1); return { ...w, hip: [-0.02, w.hip[1] - 0.045, 0], bend: 0.36, head: 0.42, turn: 0.12, hands: [along3(u, this.rope[0], 1), arm] }; }
    // at the edge: looks down, across, down again; the hand goes out and is drawn back
    if (act === "wait") { const out = beats(u, [0, 0, 0, 0, 0.8, 1, 1, 1, 0.3, 0, 0, 0]); return rest({ hip: [-0.03, beats(u, [0.845, 0.83, 0.83, 0.845, 0.845, 0.845, 0.845, 0.84, 0.845, 0.83, 0.83, 0.845]), 0], bend: beats(u, [0.34, 0.48, 0.5, 0.36, 0.34, 0.34, 0.34, 0.36, 0.36, 0.48, 0.48, 0.34]), head: beats(u, [0.2, 0.6, 0.66, 0.22, 0.08, 0.08, 0.08, 0.16, 0.3, 0.6, 0.6, 0.2]), hands: [mix([0.12, 0.86, 0.24], [0.48, 1.08, 0.12], out), arm] }); }
    if (act === "give") return mixD(rest(), rest({ hands: [[0.5, 1.1, 0.1], arm], head: 0.1 }), smooth(0, 1, u));
    if (act === "back") return mixD(rest(), rest({ turn: 0.5, face: 1.4 }), smooth(0, 1, u));
    return mixD(rest(), rest({ bend: 0.24, head: 0, hands: [[0.54, 1.34, 0.14], arm] }), smooth(0, 1, u));
  },
  more(m, k, d, act, u) {
    const D = k.detail, s = k.size, lag = LAG.cloak(act, u);
    cloak(m, k, d, { c: hex("#4d6a3c"), long: 0.72, wide: 0.36, deep: 0.3, seed: 7, back: (v) => 0.85 * lag(v) });
    // the hat: a wide flat disc, plaited in rounds, over a low crown
    const tip = act === "leap" ? from([[0, 0], [0.25, 0.02], [0.55, 0.05], [0.7, 0.16], [0.86, 0.2], [0.93, 0], [1, 0]])(u) : 0, a = k.spine(0.8, 0.0), b = k.spine(0.9, 0.0), ax = norm(add(norm(sub(b, a)), [0.5 * tip, 0, 0.4 * tip])), n = [9, 14, 26][D], c = along(k.spine(0.835, 0), ax, 0), rows: [number, number, V3][] = [[0.115, 0.01, tone(STRAW, 0.55)], [0.385, -0.028, tone(STRAW, 0.62)], [0.392, -0.022, tone(STRAW, 0.8)]];
    for (let i = 1; i <= [2, 3, 7][D]; i++) { const t = i / [2, 3, 7][D]; rows.push([lerp(0.385, 0.13, t), lerp(-0.016, 0.026, t), tone(STRAW, i % 2 ? 1.06 : 0.94)]); }
    rows.push([0.128, 0.034, hex("#7a3b2e")], [0.122, 0.06, hex("#7a3b2e")], [0.115, 0.064, STRAW], [0.09, 0.098, tone(STRAW, 1.08)], [0.03, 0.11, tone(STRAW, 1.1)], [0.002, 0.111, STRAW]);
    turned(m, c, ax, rows.map(([r, y, q]) => [r * s, y * s, q]), n);
    // the basket, round and shut, on the left forearm
    const h = k.hands[1], g = add(h, [-0.1 * s, 0.03 * s, -0.03 * s]), sw = act === "leap" ? from([[0, 0], [0.2, 0.2], [0.5, 0.5], [0.7, -0.4], [0.82, 0.2], [1, 0]])(u) : act === "walk" || act === "run" ? 0.1 * wave(u, 0.3) : 0.02, dn = norm([-Math.sin(sw), -Math.cos(sw), -0.14]), cane = hex("#a5834f"), at = (y: number) => along(g, dn, y * s), q = [4, 6, 10][D], x = norm(cross(dn, [0, 0, 1]));
    rod(m, k, Array.from({ length: q + 1 }, (_, i) => along(at(0.19 - 0.17 * Math.sin((Math.PI * i) / q)), x, 0.15 * s * Math.cos((Math.PI * i) / q))), 0.011, tone(cane, 0.8));
    turned(m, at(0.15), dn, ([[0.004, 0, cane], [0.09, 0.008, tone(cane, 1.1)], [0.158, 0.034, cane], [0.162, 0.045, tone(cane, 0.65)], [0.158, 0.055, cane], [0.172, 0.12, tone(cane, 0.88)], [0.15, 0.19, tone(cane, 0.75)], [0.1, 0.215, tone(cane, 0.6)], [0.004, 0.216, tone(cane, 0.5)]] as [number, number, V3][]).map(([r, y, e]) => [r * s, y * s, e]), [7, 10, 18][D]);
  },
};

/** How cloth comes after them, by the act. */
const LAG = {
  cloak: (act: Act, u: number) => {
    const L = from([[0, 0.42], [0.14, 0.5], [0.25, 0.55], [0.36, 0.42], [0.5, 0.72], [0.62, 1.05], [0.71, 1.15], [0.8, 0.7], [0.9, 0.22], [0.97, 0.1], [1.05, 0.14]]);
    return (v: number): number => (act === "leap" ? L(clamp(u - 0.05 * v + 0.02)) + 0.18 * v : act === "run" ? 0.4 + 0.12 * v + 0.07 * Math.sin(4 * Math.PI * u - 1 - 2.4 * v) : act === "walk" ? 0.15 + 0.05 * v + 0.05 * Math.sin(4 * Math.PI * u - 1.2 - 1.6 * v) : act === "rope" ? 0.12 + 0.12 * v * (1 + Math.sin(2 * Math.PI * u - 2 * v)) : act === "wait" ? 0.05 + beats(u - 0.03 * v, [0, 0, 0.02, 0.14, 0.2, 0.08, 0.02, 0, 0, 0, 0.06, 0.03]) * v : 0.05);
  },
  scarf: (act: Act, u: number, k: number) => {
    const L = from([[0, 1.25], [0.2, 1.3], [0.32, 1.15], [0.48, 1.5], [0.6, 1.85], [0.7, 2.0], [0.8, 1.45], [0.9, 1.05], [1, 1.2]]);
    return (v: number): number => k * (act === "leap" ? L(clamp(u - 0.06 * v)) + 0.14 * Math.sin(9 * u - 5 * v) : act === "run" ? 1.22 + 0.2 * Math.sin(4 * Math.PI * u - 4.5 * v) : act === "walk" ? 0.42 + 0.22 * v + 0.16 * Math.sin(4 * Math.PI * u - 3.6 * v) : 0.2 + 0.3 * v + 0.16 * Math.sin(2 * Math.PI * u - 3 * v));
  },
};
// ---- Three plain grown people. The same leap in its course, each with other arms, another landing: one strides over and goes on, one comes down deep and steadies himself with both arms, one flies, arms up.

/** A stride over a gap: the left foot pushes, the right one lands. `arms`: where the hands are at each of the nine keys, right and left; `deep` how far the knees give when landing. */
const stride = (o: Pick<Leap, "up" | "down" | "high" | "on"> & { arms: [V3, V3][]; deep: number; tuck?: number }): Leap => {
  const q = o.tuck ?? 0, e = o.deep, legs: [number, [number, number], number, number, number, [number, number, number], [number, number, number]][] = [
    [0, [0, 0.865], 0.15, 0.05, 0.1, [-0.34, 0.2, 0.9], [0.27, 0.08, 0]],
    [0.12, [0, 0.82], 0.2, 0.05, 0.05, [0.02, 0.32, 0.6], [0, 0.08, 0]],
    [0.25, [0, 0.9], 0.11, 0, -0.1, [0.46, 0.34 + q, 0], [-0.33, 0.17, 0.95]],
    [0.42, [0, 0.92], 0.08, 0, -0.12, [0.56, 0.34 + q, -0.1], [-0.46, 0.33 + q, 1.1]],
    [0.58, [0, 0.91], 0.12, 0.03, -0.04, [0.52, 0.24 + 0.4 * q, -0.2], [-0.42, 0.34 + q, 1.05]],
    [0.68, [0, 0.8], 0.17, 0.05, 0, [0.42, 0.08, -0.15], [-0.36, 0.28 + 0.6 * q, 0.95]],
    [0.79, [0, 0.76 - e], 0.24 + 1.6 * e, 0.04, 0.02, [0.1, 0.08, 0], [-0.22, 0.27, 0.8]],
    [0.9, [0, 0.83 - 0.5 * e], 0.17 + 0.8 * e, 0.04, -0.05, [-0.14, 0.08, 0], [0.16, 0.2, 0.1]],
    [1, [0, 0.875], 0.1, 0.03, -0.1, [-0.25, 0.1, 0.3], [0.3, 0.08, -0.1]],
  ];
  return { off: 0.27, push: 0.58, land: 0.42, from: [1], to: [0], going: (s) => s, stopping: brake, ...o, keys: legs.map((l, i): Key => [...l, ...o.arms[i]]) };
};
/** Which of what they wear and carry goes with which bone, by the point it begins at: `back` is a strap that lies along the whole back, from the hips to the shoulders. */
export type Hang = { from: number; bone: "chest" | "pelvis" | "back" }[];
/** What is wound round the neck and lies on the cloak: a hood that is not worn (`deep` how far it hangs down the back), or a scarf. From `a` on the left round the back to `a` on the right. */
function round(m: Mesh, k: Held, o: { c: V3; a: number; at: number; thick: number; tall: number; deep: number; dark: V3 }) {
  const D = k.detail, [n, e] = [[8, 5], [16, 8], [34, 14]][D],
    P = (i: number, j: number): V3 => {
      const q = i / n, a = -lerp(o.a, 2 * Math.PI - o.a, q), t = (j / e) * 2 * Math.PI, bag = smooth(0.16, 0.44, q) * smooth(0.84, 0.56, q) * o.deep, end = smooth(0, 0.12, q) * smooth(1, 0.88, q) * 0.85 + 0.15,
        tall = (o.tall + bag) * end, thick = (o.thick + 0.28 * bag) * end * (1 + 0.1 * Math.sin(q * 34 + 2 * t) + 0.08 * Math.sin(q * 57 - t)), u = o.at + 0.05 * smooth(0.12, 0.35, Math.min(q, 1 - q)) - 0.82 * bag + 0.006 * Math.sin(q * 23) + tall * Math.sin(t),
        g = girth(u < 0.62 ? u : 0.62), r = 0.012 + thick * (1 + Math.cos(t)) * (1 - 0.35 * (Math.sin(t) > 0 ? Math.sin(t) : 0));
      return k.spine(u, g[0] + (g[1] + r) * Math.cos(a), (g[2] + r) * Math.sin(a));
    },
    id = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: e }, (_, j) => {
      const w = norm(cross(sub(P(Math.min(n, i + 0.5), j), P(Math.max(0, i - 0.5), j)), sub(P(i, j + 0.5), P(i, j - 0.5)))), t = (j / e) * 2 * Math.PI, q = i / n, bag = smooth(0.2, 0.42, q) * smooth(0.8, 0.58, q);
      // (one looks into a hood from above: dark there)
      const mouth = o.deep ? bag * smooth(1, 1.7, t) * smooth(3.4, 2.4, t) : 0;
      return m.v(P(i, j), mix(tone(o.c, 0.94 + 0.07 * Math.sin(q * 34 + 2 * t)), o.dark, 0.85 * mouth), w, 0, 1);
    }));
  for (let i = 0; i < n; i++) for (let j = 0; j < e; j++) m.quad(id[i][j], id[i][(j + 1) % e], id[i + 1][(j + 1) % e], id[i + 1][j]);
}
/** A strap from one side of the bag over the other shoulder to its other side, on the coat. */
function strap(m: Mesh, k: Held, b: Bag, broad: number, c: V3) {
  const s = b.a < 0 ? 1 : -1, way: [number, number][] = [[-1.72, 0.02], [-1.15, 0.13], [-0.5, 0.25], [0.2, 0.36], [0.85, 0.455], [1.3, 0.525], [1.57, 0.552], [1.85, 0.525], [2.35, 0.455], [2.95, 0.35], [3.5, 0.22], [3.95, 0.08], [4.05, 0.03]], n = [6, 12, 30][k.detail],
    P = Array.from({ length: n + 1 }, (_, i) => { const t = (i / n) * (way.length - 1), j = Math.min(way.length - 2, Math.floor(t)), [a, u] = [0, 1].map((e) => lerp(way[j][e], way[j + 1][e], t - j)), g = girth(u), r = 0.012; return k.spine(u, g[0] + (g[1] + r) * Math.cos(a), s * (g[2] * broad + r) * Math.sin(a)); }),
    mid = k.spine(0.3), up = norm(sub(k.spine(0.5), k.spine(0.1))),
    N = P.map((p) => { const o = sub(p, mid), y = dot(o, up); return norm(add(along(o, up, -y), mul(up, Math.max(0, y / k.size - 0.16) * 2))); });
  both(m, 1, n, (i, j) => { const t = sub(P[Math.min(n, j + 1)], P[Math.max(0, j - 1)]); return along(P[j], norm(cross(t, N[j])), (i - 0.5) * 0.034 * k.size); }, (_i, j) => N[j], (_i, j) => tone(c, 0.95 + 0.06 * Math.sin(j * 2.1)), 0.7);
}
/** A soft bag with a flap, two pockets' worth deep; `roll`: a blanket strapped under it. */
function satchel(m: Mesh, k: Held, b: Bag, broad: number, c: V3, roll?: V3) {
  const { c: p, o, w } = bagAt(b, broad), D = k.detail, dark = tone(c, 0.7), lift = p[1] - HIPS, at = (x: number, y: number, z: number): V3 => { const q = add(p, add(mul(o, x), mul(w, z))); return k.spine(lift + y, q[0], q[2]); }, v = (x: number, y: number, z: number) => sub(at(x, y, z), at(0, 0, 0));
  crate(m, at(0, 0, 0), v(b.d, 0, 0), v(0, b.h, 0), v(0, 0, b.w), c, 0.2);
  // the flap, over its top and two thirds down its face
  crate(m, at(0.006, b.h * 0.36, 0), v(b.d + 0.006, 0.004, 0), v(-0.006, b.h * 0.7, 0), v(0, 0, b.w * 1.03), dark, 0.14);
  if (D) for (const z of [-0.45, 0.45]) { crate(m, at(b.d + 0.012, b.h * 0.05, z * b.w), v(0.006, 0, 0), v(0, b.h * 0.62, 0), v(0, 0, 0.011), tone(c, 0.5), 0.1); if (D > 1) crate(m, at(b.d + 0.02, -b.h * 0.4, z * b.w), v(0.004, 0, 0), v(0, 0.012, 0), v(0, 0, 0.015), hex("#a98c4f"), 0.2); }
  if (roll) {
    const r = 0.046, L = b.w * 1.25, y = -b.h - r * 0.9;
    turned(m, at(0, y, -L), norm(v(0, 0, 1)), [[0.4, 0], [0.9, 0.02], [1, 0.12], [0.94, 0.3], [1, 0.5], [0.94, 0.7], [1, 0.88], [0.9, 0.98], [0.4, 1]].map(([f, q], i): [number, number, V3] => [f * r * k.size, 2 * L * q * k.size, tone(roll, i % 8 === 0 ? 0.6 : i % 2 ? 0.92 : 1.06)]), [5, 7, 12][D]);
    if (D) for (const z of [-0.5, 0.5]) turned(m, at(0, y, z * L * 0.95), norm(v(0, 0, 1)), [[r * 1.06 * k.size, -0.009, dark], [r * 1.1 * k.size, 0, dark], [r * 1.06 * k.size, 0.009, dark]], [4, 6, 12][D]);
  }
}
/** A gourd for water on a cord at the belt. */
function gourd(m: Mesh, k: Held, a: number, broad: number) {
  const { c, o } = bagAt({ a, y: -0.09, w: 0, h: 0, d: 0.045 }, broad), at = (y: number) => k.spine(-0.09 + y, c[0], c[2]), up = norm(sub(at(0.1), at(0))), r = (x: number) => x * k.size, C = hex("#a9743c");
  turned(m, at(-0.075), up, [[0.004, 0], [0.034, 0.008], [0.05, 0.036], [0.05, 0.058], [0.034, 0.084], [0.02, 0.1], [0.026, 0.118], [0.022, 0.134], [0.012, 0.142]].map(([q, y], i): [number, number, V3] => [r(q), r(y), tone(C, 0.8 + 0.05 * i)]), [5, 7, 12][k.detail]);
  turned(m, at(0.064), up, [[r(0.012), 0, hex("#5a4632")], [r(0.012), r(0.02), hex("#6d5a45")], [r(0.004), r(0.023), hex("#6d5a45")]], [3, 5, 8][k.detail]);
  if (k.detail) rod(m, k, [k.spine(0.022, c[0], c[2]), k.spine(-0.03, c[0] + 0.03 * o[0], c[2] + 0.03 * o[2]), at(0.034)], 0.005, hex("#4d3b2a"));
}
interface Plain { seed: number; tall: number; broad?: number; wears: Params; walk: [number, number]; run: number; leap: Leap; waits: (u: number) => Partial<Stand>; /** What they have on over the coat and carry; the cloak itself is cloth (cloaks.ts). */ has: { bag: string; roll?: string; gourd?: number; hood?: string; scarf?: string; clasp: "cord" | "bar" | "pin" } }
const traveller = (name: string, o: Plain): Traveller => {
  return {
    seed: o.seed, tall: o.tall, broad: o.broad, wears: { ...plain, head: "bare", jacket: 1, ...o.wears }, walk: o.walk, run: [1.55, o.run], rope: [0.72, 1.1], leap: o.leap,
    at(act, u) {
      if (act === "leap") return leaping(o.leap, u);
      if (act === "run") return running(u);
      if (act === "walk") return walking(u, o.walk[0], 0.09);
      if (act === "rope") { const w = walking(u, 0.72, 0.09); return { ...w, bend: 0.13, head: 0.22, hands: [w.hands[0], along3(u, 0.72, -1)] }; }
      if (act === "hold") return still({ hip: [0, 0.878, beats(u, [-0.03, -0.03, -0.035, -0.02, 0.01, 0.02, 0.02, 0.02, 0, -0.02, -0.03, -0.03])], bend: beats(u, [0.1, 0.1, 0.12, 0.2, 0.24, 0.22, 0.12, 0.08, 0.08, 0.08, 0.1, 0.1]), head: beats(u, [0.05, 0.05, 0.1, 0.42, 0.5, 0.46, 0.1, 0, 0, 0, 0.05, 0.05]), face: beats(u, [0, 0, -0.1, -0.3, -0.3, -0.2, 0.1, 0.5, 0.5, 0.45, 0, 0]), feet: [[0.1, 0.08, 0.14], [-0.1, 0.08, -0.14]], hands: [[0.06, 0.82, 0.28], [0.24, ROPE.y, -ROPE.z]] });
      if (act === "wait") return still(o.waits(u));
      if (act === "give") return mixD(still(), still({ hip: [0.02, 0.82, 0], bend: 0.3, head: 0.05, feet: [[0.25, 0.08, 0.12], [-0.2, 0.08, -0.11]], hands: [[0.64, 0.98, 0.1], [-0.02, 0.82, -0.3]] }), smooth(0, 1, u));
      if (act === "back") return mixD(still(), still({ turn: 0.6, face: 1.4, feet: [[0.02, 0.08, 0.13], [0.04, 0.08, -0.12]], hands: [[-0.08, 0.84, 0.27], [0.16, 0.84, -0.22]] }), smooth(0, 1, u));
      return mixD(still(), still({ hip: [0.02, 0.885, 0], bend: 0.05, head: -0.06, turn: -0.22, feet: [[0.12, 0.08, 0.11], [-0.1, 0.08, -0.11]], hands: [[0.66, 1.4, 0.12], [0, 0.82, -0.28]] }), smooth(0, 1, u));
    },
    more(m, k) {
      const H = o.has, broad = o.broad ?? 1, hang: Hang = [], next = (bone: Hang[number]["bone"]) => hang.push({ from: m.pos.length / 3, bone }), bag = BAGS[name][0], C = cloakOf(name), end = (i: number): V3 => [C.rest[i * 3], C.rest[i * 3 + 1] - HIPS, C.rest[i * 3 + 2]], [l, r] = [end(0), end(C.cols - 1)], p = (q: V3, x = 0, y = 0) => k.spine(q[1] + y, q[0] + x, q[2]);
      next("chest");
      if (H.hood) round(m, k, { c: hex(H.hood), a: 0.72, at: 0.515, thick: 0.02, tall: 0.026, deep: 0.1, dark: C.lining(0.5, 0.2) });
      if (H.scarf) round(m, k, { c: hex(H.scarf), a: 0.05, at: 0.53, thick: 0.028, tall: 0.036, deep: 0, dark: hex(H.scarf) });
      // what holds the cloak: a cord from corner to corner, a bar of horn, a round pin
      const disc = (q: V3, w: number) => { const n = norm(sub(p(q, 0.05), p(q))); turned(m, p(q, 0.004), n, [[w * 0.9 * k.size, 0, tone(BRONZE, 0.6)], [w * k.size, 0.006, BRONZE], [w * 0.75 * k.size, 0.011, tone(BRONZE, 1.25)], [0.002, 0.014, tone(BRONZE, 1.1)]], [5, 7, 14][k.detail]); };
      if (H.clasp === "pin") disc(mix(l, r, 0.5), 0.034);
      else { if (k.detail) rod(m, k, [p(l, 0.01), p(mix(l, r, 0.25), 0.024, -0.02), p(mix(l, r, 0.5), 0.028, -0.027), p(mix(l, r, 0.75), 0.024, -0.02), p(r, 0.01)], H.clasp === "bar" ? 0.011 : 0.007, H.clasp === "bar" ? hex("#a08f6c") : hex("#8a6f48")); disc(l, 0.02); disc(r, 0.02); }
      next("back");
      strap(m, k, bag, broad, tone(hex(H.bag), 0.62));
      next("pelvis");
      satchel(m, k, bag, broad, hex(H.bag), H.roll ? hex(H.roll) : undefined);
      if (H.gourd !== undefined) gourd(m, k, H.gourd, broad);
      return hang;
    },
  };
};
const BRONZE = hex("#8c7038");
/** With each stride of a leap: what the hands do. */
const RED: [V3, V3][] = [[[0.28, 0.98, 0.27], [-0.24, 0.93, -0.28]], [[0.08, 0.88, 0.32], [-0.02, 0.88, -0.32]], [[-0.28, 1.02, 0.4], [0.42, 1.2, -0.3]], [[-0.22, 1.2, 0.5], [0.48, 1.3, -0.36]], [[0.1, 1.22, 0.52], [0.42, 1.24, -0.42]], [[0.26, 1.08, 0.46], [0.3, 1.1, -0.46]], [[0.24, 0.9, 0.38], [0.26, 0.92, -0.4]], [[0.12, 0.88, 0.3], [0.04, 0.86, -0.3]], [[0.24, 0.92, 0.27], [-0.16, 0.9, -0.27]]],
  OCHRE: [V3, V3][] = [[[0.24, 0.96, 0.28], [-0.2, 0.9, -0.3]], [[-0.1, 0.86, 0.36], [-0.16, 0.86, -0.36]], [[0.2, 1.16, 0.5], [0.3, 1.2, -0.48]], [[0.3, 1.34, 0.56], [0.36, 1.36, -0.54]], [[0.34, 1.3, 0.56], [0.36, 1.34, -0.56]], [[0.36, 1.14, 0.56], [0.36, 1.2, -0.56]], [[0.3, 0.66, 0.46], [0.24, 0.98, -0.58]], [[0.2, 0.74, 0.34], [0.12, 0.9, -0.44]], [[0.22, 0.9, 0.28], [-0.12, 0.88, -0.28]]],
  BLUE: [V3, V3][] = [[[0.32, 1.1, 0.22], [-0.3, 1.0, -0.3]], [[0.02, 0.88, 0.36], [-0.12, 0.9, -0.36]], [[0.0, 1.46, 0.54], [0.2, 1.5, -0.5]], [[-0.04, 1.58, 0.56], [0.14, 1.62, -0.52]], [[0, 1.5, 0.6], [0.06, 1.52, -0.58]], [[0.02, 1.36, 0.58], [0.02, 1.32, -0.58]], [[-0.06, 0.98, 0.48], [0.1, 1.0, -0.48]], [[-0.1, 0.96, 0.33], [0.2, 1.0, -0.28]], [[-0.24, 1.0, 0.3], [0.3, 1.1, -0.21]]];
const red = traveller("walker-red", {
  seed: 12, tall: 1.77, wears: { coat: "#57483d", trousers: "#3d3530" }, walk: [1.02, 1.04], run: 0.66, has: { bag: "#7a5a3c", hood: "#83302a", clasp: "cord" },
  leap: stride({ up: 0.3, down: 0.56, high: [0.1, 0.05], on: 0.64, deep: 0.02, arms: RED }),
  // a hand at the brow, a long look
  waits: (u) => { const h = beats(u, [0, 0, 0, 0, 1, 1, 1, 1, 0, 0, 0, 0]); return { turn: beats(u, [0, 0, 0.05, 0.05, 0.1, 0.12, -0.06, -0.08, 0, 0, 0, 0]), face: beats(u, [0, 0.3, 0.3, 0, 0.2, 0.3, -0.25, -0.3, 0, 0, -0.3, 0]), head: beats(u, [0.02, 0.02, 0.1, 0.1, -0.06, -0.06, -0.06, -0.06, 0.02, 0.02, 0.02, 0.02]), hands: [[lerp(0.05, 0.2, h), lerp(0.8, 1.6, smooth(0, 1, h)), lerp(0.26, 0.12, h) + 0.1 * Math.sin(Math.PI * h)], [0.03, 0.8, -0.26]] }; },
});
const ochre = traveller("walker-ochre", {
  seed: 31, tall: 1.72, broad: 1.07, wears: { coat: "#5f6048", trousers: "#4f4136", beard: 1 }, walk: [0.94, 1.0], run: 0.7, has: { bag: "#6a4a33", gourd: -1.5, scarf: "#5d4633", clasp: "bar" },
  leap: stride({ up: 0.36, down: 0.86, high: [0.11, 0.05], on: 0.6, deep: 0.13, arms: OCHRE }),
  // thumbs under the straps; from one foot to the other
  waits: (u) => ({ hip: [0, 0.882, beats(u, [0.03, 0.03, 0.03, 0.03, 0.02, -0.03, -0.035, -0.035, -0.035, -0.03, 0.01, 0.03])], feet: [[0.06, 0.08, 0.14], [-0.04, 0.08, -0.14]], bend: beats(u, [0.08, 0.08, 0.08, 0.1, 0.1, 0.08, 0.08, 0.05, 0.05, 0.08, 0.08, 0.08]), face: beats(u, [0, 0, 0.5, 0.55, 0.3, 0, 0, 0, -0.45, -0.45, 0, 0]), head: beats(u, [0.02, 0.02, 0.05, 0.05, 0.14, 0.14, 0.02, -0.14, -0.1, 0, 0.02, 0.02]), hands: [[0.17, 1.15, 0.15], [0.17, 1.15, -0.15]] }),
});
const blue = traveller("walker-blue", {
  seed: 5, tall: 1.66, broad: 0.96, wears: { coat: "#8d8570", trousers: "#474a52", kerchief: "#a89672" }, walk: [0.98, 0.96], run: 0.62, has: { bag: "#7c4b35", roll: "#8f8468", clasp: "pin" },
  leap: stride({ up: 0.24, down: 0.44, high: [0.17, 0.08], on: 0.66, deep: 0.05, tuck: 0.1, arms: BLUE }),
  // to the edge with the head: bends forward to see down, straightens, looks round for the others
  waits: (u) => ({ hip: [beats(u, [0, 0, -0.08, -0.1, -0.1, -0.03, 0, 0, 0, 0, 0, 0]), beats(u, [0.888, 0.888, 0.84, 0.83, 0.83, 0.88, 0.888, 0.888, 0.888, 0.888, 0.888, 0.888]), beats(u, [0.02, 0.02, 0, 0, 0, 0, -0.03, -0.03, -0.03, -0.02, 0.02, 0.02])], bend: beats(u, [0.06, 0.08, 0.45, 0.58, 0.56, 0.16, 0.04, 0.05, 0.05, 0.05, 0.06, 0.06]), head: beats(u, [0, 0.1, 0.5, 0.65, 0.6, 0.1, -0.05, 0, 0, 0, 0, 0]), turn: beats(u, [0, 0, 0, 0, 0, 0, 0.1, 0.35, 0.35, 0.2, 0, 0]), face: beats(u, [0, 0, 0, -0.1, 0.15, 0, 0.3, 1, 1, 0.5, 0, 0]), hands: [[beats(u, [0.05, 0.08, 0.2, 0.24, 0.24, 0.12, 0.05, 0.02, 0.02, 0.04, 0.05, 0.05]), beats(u, [0.8, 0.78, 0.6, 0.56, 0.56, 0.74, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8]), 0.26], [beats(u, [0.03, 0.06, 0.18, 0.22, 0.22, 0.1, 0.03, 0.08, 0.08, 0.05, 0.03, 0.03]), beats(u, [0.8, 0.78, 0.6, 0.56, 0.56, 0.74, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8]), -0.26]] }),
});

const WHO: Record<string, Traveller> = { "walker-red": red, "walker-ochre": ochre, "walker-blue": blue, "party-guide": guide, "party-old": old, "party-bearer": bearer, "party-child": child };
/** Triangles, far, middle and near. */
export const PARTY_BUDGET = [1100, 3500, 17500];

export function partyPose(name: string, act: Act, u: number, detail: number): { mesh: MeshData; short: number } {
  const t = WHO[name],
    v = PARTY_CLIPS[act].loop ? ((u % 1) + 1) % 1 : clamp(u),
    d = t.at(act, v);
  if (d.tool) d.hands = d.hands.map((h, i) => (h[0] || h[1] ? h : along(d.tool!.from, norm(sub(d.tool!.to, d.tool!.from)), d.tool!.grips[i]))) as [V3, V3];
  const o = worker(t.seed, { ...t.wears, height: t.tall, detail, gait: "stand" }, { stance: d, headed: t.headed, more: (m, k) => t.more(m, k, d, act, v, detail) });
  if (t.broad) for (let i = 2; i < o.mesh.positions.length; i += 3) o.mesh.positions[i] *= t.broad;
  return o;
}
/** Each of them: how tall, how far one round of a walk or a run goes (m) and how long it takes (s). */
export const PARTY = Object.fromEntries(Object.entries(WHO).map(([n, t]) => { const k = t.tall / 1.75, go = ([m, s]: [number, number]) => ({ stride: m * k, seconds: s }); return [n, { tall: t.tall, walk: go(t.walk), run: go(t.run), rope: go(t.rope) }]; }));

/**
 * A leap of `gap` m from footprint to footprint, the far one `rise` m higher (less: lower). At `t` s from when the foot that pushes off is set down (at 0 along the way):
 * `u` for the pose, `x` how far along the way the body's own place is and `y` how high over the first stone. Where it starts and ends, and how long it takes: `leapOf`.
 * They come into it out of the run at u 0.5 of it (the left foot is set down), the bearer and the old one out of standing; the guide goes on in the walk at 0.5, the child in the run at 0.5.
 */
export function leapOf(name: string, gap: number, rise = 0) {
  const t = WHO[name], k = t.tall / 1.75, L = t.leap, G = 8.6, top = Math.max(0, rise) + L.high[0] + L.high[1] * gap, air = Math.sqrt((2 * top) / G) + Math.sqrt((2 * (top - rise)) / G);
  return { from: -L.off * k, to: gap + (L.on - L.land) * k, left: (L.push - L.off) * k, lands: gap - L.land * k, up: L.up, air, seconds: L.up + air + L.down, rising: Math.sqrt(2 * top * G), G };
}
export function leapAt(name: string, t: number, gap: number, rise = 0): { u: number; x: number; y: number } {
  const o = leapOf(name, gap, rise), L = WHO[name].leap, k = WHO[name].tall / 1.75;
  if (t <= o.up) { const s = clamp(t / o.up); return { u: UP * s, x: o.from + L.push * k * L.going(s), y: 0 }; }
  if (t < o.up + o.air) { const a = t - o.up; return { u: lerp(UP, FLY, a / o.air), x: lerp(o.left, o.lands, a / o.air), y: o.rising * a - (o.G * a * a) / 2 }; }
  const s = clamp((t - o.up - o.air) / L.down);
  return { u: lerp(FLY, 1, s), x: o.lands + L.on * k * L.stopping(s), y: rise };
}
/** Where the guide stands and turns to take the old one's hand at the end of a leap of `gap` m (`give` at 1 by the time the old one is in the air, and until half a second after the landing):
 * `x` along the way from the first footprint, `z` to the right of the old one's own line, `turn` about y as three.js has it (radians; 0 looks along the way), `from` and `to`: seconds of the leap. */
export function handed(gap: number, rise = 0) {
  const o = leapOf("party-old", gap, rise), k = old.tall / 1.75, g = guide.tall / 1.75, turn = (2 * Math.PI) / 3, [hx, hz] = [0.62 * g, -0.14 * g], c = Math.cos(turn), s = Math.sin(turn);
  return { x: o.lands + HAND[0] * k - (hx * c + hz * s), z: HAND[2] * k - (-hx * s + hz * c), turn, from: o.up + 0.55 * o.air, to: o.up + o.air + 0.52 * old.leap.down };
}
/** One of the three plain ones in a stance of somebody else's, with what they carry, as a mesh of 1.75 m body metres: what hangs on a skeleton (../../painted/motion/skin.ts). `packed`: from which point on it is no more the body but what is
 * on it, and `hang`: which bone each part of that goes with. Their cloak is `cloakOf(name)`. */
export function partyBody(name: string, detail: number, d: Stance): { mesh: MeshData; packed: number; broad: number; hang: Hang } {
  const t = WHO[name], k = t.tall / 1.75; let hang: Hang = [];
  const make = (more: boolean) => worker(t.seed, { ...t.wears, height: t.tall, detail, gait: "stand" }, { stance: d, headed: t.headed, more: more ? (m, h) => void (hang = t.more(m, h, d, "walk", 0, detail) ?? []) : undefined }).mesh, mesh = make(true);
  for (let i = 0; i < mesh.positions.length; i++) mesh.positions[i] /= k;
  return { mesh, packed: make(false).positions.length / 3, broad: t.broad ?? 1, hang };
}

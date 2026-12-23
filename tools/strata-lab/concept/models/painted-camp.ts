// A camp in the sand: low tents of striped cloth on poles, or a round one with a high middle; carpets, cushions, jars, bales, a well.
// The only colour for miles, so it has all of it. Open to +z; about the origin; `h` its highest pole.
//
// `LANDS.desertcamp(seed, { detail, h, lit })`: detail 2 near, 1 middle, 0 far; seeds 0 to 5; `lit` 1: the fire burns.
import { UP, add, along, clamp, cross, hex, lerp, mix, mul, norm, smooth, sub, tone, type V3 } from "./mesh";
import { TAU, azel } from "./painted";
import { breaks, quad, sheet, stick, turned, yard, type Yard } from "./painted-homes";
import { chunk, colours, h1, habitOf, mottle } from "./painted-kit";
import type { Model } from "./types";

export const CAMP_BUDGET: Record<string, number[]> = { desertcamp: [900, 3000, 9000] };
const SAND = hex("#b98a58"),
  POLE = hex("#7d6448"),
  CREAM = hex("#e2d5bd"),
  MADDER = hex("#a5382c"),
  INDIGO = hex("#2f4474"),
  SAFFRON = hex("#d39a35"),
  GOAT = hex("#4c3d34"),
  TEAL = hex("#2f7a78"),
  ROSE = hex("#c0675a"),
  WHITE = hex("#ece5d6");

/** A cloth's stripes: their colours, how wide each is (m; they repeat). */
type Cloth = [V3[], number[]];
const stripes = (cs: V3[], ws: number[]): Cloth => [cs, ws];
/** A cloth's face, each stripe drawn by itself so that its edges stay sharp; the stripes run along u, `long` metres of them from v = 0 to 1 (`by` "u": the other way about). */
function striped(Y: Yard, T: Cloth, long: number, us: number[], vs: number[], at: (u: number, v: number) => V3, out: V3, k: (p: V3, u: number, v: number) => number, o: { dim?: V3; sand?: number; open?: number; by?: "u" } = {}) {
  const [cs, ws] = T,
    across = o.by === "u",
    along = across ? us : vs,
    [from, to] = [along[0], along[along.length - 1]],
    least = [0.3, 0.15, 0][Y.detail];
  for (let i = 0, a = from; a < to - 1e-6; i++) {
    let [w, c]: [number, V3] = [ws[i % ws.length], cs[i % cs.length]];
    // (from too far to see one, it runs together with the next)
    while (a + w / long < to && (w < least || ws[(i + 1) % ws.length] < least)) (i++, (c = mix(c, cs[i % cs.length], ws[i % ws.length] / (w + ws[i % ws.length]))), (w += ws[i % ws.length]));
    const b = Math.min(to, a + w / long);
    const rows = [a, ...along.filter((v) => v > a + 0.012 && v < b - 0.012), b],
      own = o.dim ? mix(c, o.dim, 0.35) : c;
    sheet(Y.m, across ? rows : us, across ? vs : rows, at, () => out, (p, u, v) => mix(tone(own, k(p, u, v)), SAND, (o.sand ?? 0) * smooth(0.6, 1, v)), { open: () => o.open ?? 0.95 });
    a = b;
  }
}
/** Something in the camp's own place: `at` its middle, turned by `yaw`. */
const setAt = (at: [number, number], yaw: number) => (x: number, y: number, z: number): V3 => [at[0] + x * Math.cos(yaw) + z * Math.sin(yaw), y, at[1] - x * Math.sin(yaw) + z * Math.cos(yaw)];
type Put = ReturnType<typeof setAt>;

/** A long low tent: a cloth over a row of poles, its front lifted on more of them, its back pegged down. Lengths in metres. */
function longTent(Y: Yard, put: Put, T: { long: number; deep: number; high: number; poles: number; cloth: Cloth; wall: Cloth; front?: number; shut?: boolean }) {
  const { long: L, deep: D, high: H, poles: n } = T,
    front = T.front ?? 0.76,
    s = Y.detail,
    /** How far a place along it is from the nearest pole (0 at it, 1 halfway to the next), and how far beyond the last. */
    from = (u: number) => {
      const x = u * n - 0.5,
        k = clamp(Math.round(x), 0, n - 1);
      return [Math.min(1, Math.abs(x - k) * 2), Math.max(0, -x, x - (n - 1)) * 2];
    },
    at = (u: number, v0: number, off = 0): V3 => {
      const v = clamp(v0),
        [d, out] = from(u),
        e = Math.min(1, out),
        a = v < 0.45 ? lerp(front, 1, (v / 0.45) ** 1.25) : lerp(1, 0.4, ((v - 0.45) / 0.55) ** 0.85),
        y = H * (a * (1 - 0.3 * e ** 1.2) - 0.13 * d ** 0.75 * (1 - 0.35 * Math.abs(v - 0.45)) - 0.05 * Math.sin(Math.PI * clamp(v / 0.45)) * (v < 0.45 ? 1 : 0));
      // between its ropes the edge draws in
      return put((u - 0.5) * L, y + off + 0.02 * Math.sin(u * 19 + v * 7 + Y.ph), lerp(D / 2, -D / 2, v) - (v < 0.5 ? 1 : -1) * 0.22 * d * Math.abs(v - 0.45) * 2);
    },
    us = breaks(0, 1, [0.25, 0.1, 0.045][s] * (3 / n), Array.from({ length: n }, (_, i) => (i + 0.5) / n)),
    vs = breaks(0, 1, [0.34, 0.12, 0.06][s], [0.45]),
    out = put(0, 0, 1),
    o0 = put(0, 0, 0),
    ahead = norm(sub(out, o0)),
    shade = (p: V3) => mottle(p, 0.9, Y.ph);
  striped(Y, T.cloth, D, us, vs, at, UP, shade);
  striped(Y, T.cloth, D, us, breaks(0, 1, [0.5, 0.25, 0.12][s]), (u, v) => at(u, v, -0.035), [0, -1, 0], (p) => 0.62 * shade(p), { dim: hex("#8c4a2c"), open: 0.45 });
  // what hangs along its front
  if (s) {
    const m = Math.round(L / (s === 2 ? 0.22 : 0.45));
    for (let i = 0; i < m; i++) {
      const [a, b] = [at(i / m, 0), at((i + 1) / m, 0)],
        low = add(mix(a, b, 0.5), [0, -0.36, 0]),
        c = tone(T.cloth[0][i % 2 ? 0 : T.cloth[0].length - 1], 0.95);
      quad(Y.m, [a, b, add(b, [0, -0.17, 0]), low, add(a, [0, -0.17, 0])], ahead, [c, c, tone(c, 0.9), i % 2 ? c : SAFFRON, tone(c, 0.9)], 0.95);
    }
  }
  // its back wall, and its ends where they are shut
  const back = (u: number, v: number): V3 => { const p = at(u, 1); return add(p, [-ahead[0] * 0.5 * v, -(p[1] + 0.2) * v, -ahead[2] * 0.5 * v]); };
  for (const f of [-1, 1]) striped(Y, T.wall, 1.6, us, breaks(0, 1, [1, 0.34, 0.17][s]), (u, v) => along(back(u, v), ahead, f === 1 ? 0.04 : 0), mul(ahead, f), (p) => shade(p) * (f > 0 ? 0.5 : 1), { sand: f > 0 ? 0 : 0.7, open: f > 0 ? 0.35 : 0.9 });
  for (const e of [0, 1]) {
    if (!T.shut && e) continue;
    const side = norm(sub(put(e ? 1 : -1, 0, 0), o0));
    for (const f of [1, -1])
      striped(Y, T.wall, 1.6, breaks(0.3, 1, [0.35, 0.18, 0.1][s]), breaks(0, 1, [1, 0.34, 0.2][s]), (v, w) => { const p = at(e, v); return along(add(p, [0, -(p[1] + 0.2) * w, 0]), side, 0.35 * w + (f > 0 ? 0.03 : 0)); }, mul(side, f), (p) => shade(p) * (f > 0 ? 1 : 0.55), { sand: f > 0 ? 0.6 : 0, open: f > 0 ? 0.9 : 0.4 });
  }
  // poles and ropes
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n;
    for (const v of [0.02, 0.45]) {
      const p = at(u, v);
      stick(Y, [p[0], -0.4, p[2]], [p[0], p[1] + (v < 0.1 ? 0.12 : 0.16), p[2]], 0.05, 0.04, tone(POLE, 0.85 + 0.3 * h1(i + v * 9)));
    }
    if (!s) continue;
    const p = at(u, 0.0);
    stick(Y, p, add(along([p[0], 0, p[2]], ahead, 2.1), [0, -0.05, 0]), 0.018, 0.018, hex("#a08a68"), { sides: 3 });
    if (s === 2) stick(Y, add(along([p[0], 0, p[2]], ahead, 2.15), [0, -0.2, 0]), add(along([p[0], 0, p[2]], ahead, 2.0), [0, 0.22, 0]), 0.03, 0.02, POLE, { sides: 4 });
  }
  return at;
}
/** A round tent with a high middle, its cloth in gores, its wall striped; open toward +z. */
function pavilion(Y: Yard, put: Put, T: { r: number; wall: number; high: number; gores: number; cs: V3[]; trim: V3 }) {
  const s = Y.detail,
    g = T.gores,
    n = [g, g * 2, g * 4][s],
    door = Math.PI / 2,
    at = (a: number, v0: number): V3 => {
      const v = clamp(v0);
      // drawn up to its pole in a curve, hung a little between its ribs
      const r = T.r * (1.08 * (1 - v)) + 0.02,
        sag = 0.035 * T.r * (1 - v) * Math.abs(Math.sin((a * g) / 2)) ** 0.7;
      return put(Math.cos(a) * r, lerp(T.wall, T.high, v ** 1.55) - sag, Math.sin(a) * r);
    },
    gore = (a: number) => T.cs[((Math.floor((a * g) / TAU + 0.001) % T.cs.length) + T.cs.length) % T.cs.length],
    open = (a: number) => Math.abs(((a - door + 3 * Math.PI) % TAU) - Math.PI) < 0.42,
    shade = (p: V3) => mottle(p, 0.8, Y.ph);
  for (let i = 0; i < n; i++) {
    // (each gore its own colour, so no colour runs into the next)
    const [a, b] = [(i / n) * TAU, ((i + 1) / n) * TAU],
      c = gore((a + b) / 2);
    sheet(Y.m, [a, b], breaks(0, 1, [0.5, 0.25, 0.12][s]), at, (u) => add(put(Math.cos(u), 1.2, Math.sin(u)), mul(put(0, 0, 0), -1)), (p, _u, v) => tone(c, shade(p) * (1 - 0.12 * smooth(0.7, 1, v))));
    const o = norm(sub(put(Math.cos((a + b) / 2), 0, Math.sin((a + b) / 2)), put(0, 0, 0)));
    // the fringe
    const [p, q] = [at(a, 0), at(b, 0)];
    quad(Y.m, [p, q, add(q, [0, -0.2, 0]), add(mix(p, q, 0.5), [0, s ? -0.46 : -0.3, 0]), add(p, [0, -0.2, 0])], o, [T.trim, T.trim, c, T.trim, c]);
    if (open((a + b) / 2)) continue;
    for (const f of [1, -1]) {
      const w = (u: number, v: number): V3 => { const r = T.r * (1 + 0.05 * v) - (f < 0 ? 0.04 : 0); return put(Math.cos(u) * r, lerp(T.wall, -0.25, v), Math.sin(u) * r); };
      sheet(Y.m, [a, b], breaks(0, 1, [1, 0.5, 0.25][s]), w, () => mul(o, f), (x, _u, v) => mix(tone(c, shade(x) * (f > 0 ? 0.97 : 0.5)), SAND, f > 0 ? 0.65 * smooth(0.7, 1, v) : 0), { open: () => (f > 0 ? 0.9 : 0.35) });
    }
  }
  // the door's cloths, tied back; its ropes
  if (s) for (const f of [-1, 1]) {
    const a = door + f * 0.42,
      p = put(Math.cos(a) * T.r, T.wall, Math.sin(a) * T.r),
      k = put(Math.cos(a) * T.r * 1.03, T.wall * 0.45, Math.sin(a) * T.r * 1.03),
      q = put(Math.cos(door + f * 0.12) * T.r, T.wall, Math.sin(door + f * 0.12) * T.r * 1.02),
      e = put(Math.cos(a) * T.r * 1.1, 0, Math.sin(a) * T.r * 1.1),
      e2 = put(Math.cos(a - f * 0.09) * T.r * 1.12, 0, Math.sin(a - f * 0.09) * T.r * 1.12),
      o = norm(sub(put(0, 0, 1), put(0, 0, 0)));
    quad(Y.m, [p, q, k], add(o, [0, 0.2, 0]), [T.trim, tone(T.cs[0], 0.95), T.trim]), quad(Y.m, [k, e2, e], o, [T.trim, T.cs[0], T.cs[0]]);
  }
  if (s) for (let i = 0; i < g; i += s === 2 ? 1 : 2) {
    const a = ((i + 0.5) / g) * TAU;
    if (open(a)) continue;
    const p = at(a, 0);
    stick(Y, p, put(Math.cos(a) * T.r * 1.75, -0.05, Math.sin(a) * T.r * 1.75), 0.018, 0.018, hex("#a08a68"), { sides: 3 });
  }
  const top = put(0, T.high, 0);
  stick(Y, [top[0], -0.3, top[2]], add(top, [0, 0.55, 0]), 0.07, 0.04, POLE);
  if (s) turned(Y, add(top, [0, 0.45, 0]), [[0.01, 0], [0.11, 0.09], [0.1, 0.2], [0.02, 0.36]], s === 2 ? 8 : 5, () => SAFFRON);
}
/** A carpet, with a border and a figure in its middle. */
function carpet(Y: Yard, put: Put, x: number, z: number, long: number, wide: number, cs: V3[], id: number) {
  const s = Y.detail,
    n = [1, 6, 14][s],
    k = [1, 4, 9][s],
    at = (u: number, v: number): V3 => put(x + (u - 0.5) * long, 0.07 + 0.02 * Math.sin(u * 9 + id) * Math.sin(v * 7 + id), z + (v - 0.5) * wide);
  sheet(Y.m, breaks(0, 1, 1 / n), breaks(0, 1, 1 / k), at, () => UP, (p, u, v) => {
    const edge = Math.min(Math.min(u, 1 - u) * long, Math.min(v, 1 - v) * wide),
      d = Math.abs(((u * 3) % 1) - 0.5) * 2 + Math.abs(v - 0.5) * 2;
    return tone(!s ? cs[0] : edge < 0.09 * wide ? cs[1] : edge < 0.2 * wide ? cs[2] : d < 0.55 ? cs[3 % cs.length] : d < 0.85 ? cs[1] : cs[0], mottle(p, 0.6, id));
  }, { flat: s === 2 });
  // (its edge goes into the sand)
  const c = [at(0, 0), at(1, 0), at(1, 1), at(0, 1)],
    m = mix(c[0], c[2], 0.5);
  for (let i = 0; i < 4; i++) {
    const [a, b] = [c[i], c[(i + 1) % 4]],
      o = norm(sub(mix(a, b, 0.5), m));
    quad(Y.m, [a, b, add(along(b, o, 0.05), [0, -0.3, 0]), add(along(a, o, 0.05), [0, -0.3, 0])], o, mix(cs[1], SAND, 0.75), 0.85);
  }
}
const jar = (Y: Yard, c: V3, h: number, col: V3) => turned(Y, c, [[0.1 * h, -0.3], [0.3 * h, 0.22 * h], [0.33 * h, 0.5 * h], [0.17 * h, 0.78 * h], [0.13 * h, 0.88 * h], [0.18 * h, h]], [4, 6, 10][Y.detail], (p, t) => tone(col, (0.8 + 0.3 * t) * mottle(p, 0.3, Y.ph)));
/** A cushion, a sack or a bale. */
const bale = (Y: Yard, c: V3, r: V3, id: number, col: V3) => chunk(Y.m, c, r, id, col, Y.detail < 2);
/** A well: a ring of stone; a beam on two forked posts over it, or a long sweep with a stone on its end. */
function well(Y: Yard, put: Put, x: number, z: number, sweep: boolean) {
  const s = Y.detail,
    n = [6, 9, 14][s],
    at = (a: number, r: number, y: number) => put(x + Math.cos(a) * r, y, z + Math.sin(a) * r),
    c = put(x, 0, z),
    stone = hex("#a08d78");
  for (let j = 0; j < (s ? 3 : 1); j++) for (let i = 0; i < n; i++) {
    const h = s ? 0.24 : 0.75,
      [a, b] = [((i + 0.5 * (j % 2) + 0.04) / n) * TAU, ((i + 0.5 * (j % 2) + 0.96) / n) * TAU],
      w = 0.95 - 0.02 * j + 0.05 * h1(i * 3 + j * 7),
      y0 = j ? j * h : -0.4,
      y1 = (j + 1) * h,
      col = tone(stone, 0.82 + 0.34 * h1(i * 5.1 + j * 3.3 + Y.ph)),
      o = norm(sub(at((a + b) / 2, 1, 0), c));
    quad(Y.m, [at(a, w, y0), at(b, w, y0), at(b, w - 0.02, y1), at(a, w - 0.02, y1)], o, [mix(col, SAND, j ? 0 : 0.6), mix(col, SAND, j ? 0 : 0.6), col, col]);
    if (j === (s ? 2 : 0)) quad(Y.m, [at(a, w - 0.02, y1), at(b, w - 0.02, y1), at(b, 0.62, y1), at(a, 0.62, y1)], UP, tone(col, 1.08)), quad(Y.m, [at(a, 0.62, y1), at(b, 0.62, y1), at(b, 0.62, 0), at(a, 0.62, 0)], mul(o, -1), tone(col, 0.5), 0.4);
  }
  quad(Y.m, Array.from({ length: n }, (_, i) => at((i / n) * TAU, 0.63, 0.12)), UP, hex("#20262a"), 0.3);
  const fork = (p: V3, h: number) => {
    stick(Y, [p[0], -0.4, p[2]], [p[0] + 0.04, h, p[2]], 0.085, 0.065, POLE);
    if (s) for (const f of [-1, 1]) stick(Y, [p[0] + 0.03, h - 0.08, p[2]], add([p[0], h + 0.28, p[2]], mul(norm(sub(put(0, 0, 1), put(0, 0, 0))), 0.17 * f)), 0.05, 0.035, POLE);
  };
  const cord = (a: V3, b: V3) => stick(Y, a, b, 0.02, 0.02, hex("#9a835f"), { sides: 3 });
  if (sweep) {
    const post = put(x + 1.7, 0, z - 0.2),
      p: V3 = [post[0], 2.5, post[2]],
      tip = put(x + 0.05, 4.1, z),
      butt = add(p, mul(sub(p, tip), 0.75));
    fork(post, 2.4);
    stick(Y, butt, tip, 0.085, 0.035, tone(POLE, 1.1));
    bale(Y, add(butt, [0, -0.12, 0]), [0.27, 0.24, 0.25], 7, stone);
    cord(tip, put(x + 0.05, 1.15, z));
    turned(Y, put(x + 0.05, 0.85, z), [[0.1, 0], [0.16, 0.16], [0.15, 0.3]], s ? 7 : 4, () => hex("#6d4f38"));
    return;
  }
  const [a, b] = [put(x - 1.15, 0, z), put(x + 1.15, 0, z)];
  fork(a, 2.05), fork(b, 2.15);
  stick(Y, add(put(x - 1.45, 0, z), [0, 2.12, 0]), add(put(x + 1.45, 0, z), [0, 2.24, 0]), 0.08, 0.07, tone(POLE, 1.12));
  // the wheel that the rope runs over, and its bucket of hide
  if (s) {
    const m = put(x + 0.1, 1.95, z),
      e = norm(sub(put(0, 0, 1), put(0, 0, 0))),
      k = s === 2 ? 12 : 7;
    for (let i = 0; i < k; i++) { const q = (j: number, r: number): V3 => { const w = (j / k) * TAU; return add(add(m, mul(e, Math.cos(w) * r)), [0, Math.sin(w) * r, 0]); }; for (const f of [1, -1]) quad(Y.m, [q(i, 0.26), q(i + 1, 0.26), q(i + 1, 0.19), q(i, 0.19)].map((p) => along(p, cross(e, UP), 0.03 * f)), mul(cross(e, UP), f), tone(POLE, 1.15)); }
    cord(add(m, mul(e, 0.26)), put(x + 0.1, 1.02, z + 0.26));
    turned(Y, put(x + 0.1, 0.76, z + 0.26), [[0.09, 0], [0.16, 0.12], [0.15, 0.28]], s === 2 ? 8 : 5, () => hex("#6d4f38"));
  }
}
/** A ring of stones with a kettle over it. */
function hearth(Y: Yard, c: V3) {
  const n = [0, 6, 9][Y.detail];
  for (let i = 0; i < n; i++) { const o = azel((i / n) * TAU, 0); bale(Y, along(c, o, 0.42), [0.13, 0.1, 0.11], i + 3, tone(hex("#81766a"), 0.8 + 0.4 * h1(i))); }
  quad(Y.m, Array.from({ length: 6 }, (_, i) => add(c, add(mul(azel((i / 6) * TAU, 0), 0.38), [0, 0.05, 0]))), UP, hex("#3b332f"), 0.6);
  if (Y.lit > 0.5) for (let i = 0; i < 3; i++) { const a = azel(i * 2.1, 0), v = [along(c, a, 0.14), along(c, a, -0.14), add(c, [0, 0.55, 0])].map((p, k) => Y.glow.v(add(p, [0, 0.07, 0]), hex(k < 2 ? "#d8843a" : "#f0c060"), UP, 0, 1)); Y.glow.tri(v[0], v[1], v[2]); }
  if (!Y.detail) return;
  const top = add(c, [0, 1.35, 0]);
  for (let i = 0; i < 3; i++) stick(Y, add(along(c, azel(i * 2.094 + 0.4, 0), 0.62), [0, -0.1, 0]), add(top, mul(azel(i * 2.094 + 0.4, 0), -0.08)), 0.03, 0.02, POLE, { sides: 4 });
  turned(Y, add(c, [0, 0.5, 0]), [[0.05, 0], [0.18, 0.08], [0.2, 0.2], [0.13, 0.32]], Y.detail === 2 ? 8 : 5, () => hex("#3f3a38"));
}
/** A pennant on a tall pole; the wind has it. */
function banner(Y: Yard, p: V3, h: number, long: number, cs: V3[]) {
  stick(Y, [p[0], -0.4, p[2]], [p[0], h, p[2]], 0.05, 0.03, POLE);
  sheet(Y.leaf, breaks(0, 1, [0.5, 0.2, 0.09][Y.detail]), [0, 0.5, 1], (u, v) => [p[0] + 0.12 * Math.sin(u * 5 + 1) * u, h - 0.08 - (0.5 * (1 - 0.75 * u)) * v - 0.25 * u * u, p[2] + u * long], () => [1, 0, 0], (_p, u, v) => cs[Math.floor(u * 5 + (v > 0.5 ? 0.5 : 0)) % cs.length], { wind: (u) => 0.75 * u });
}

const desertcamp: Model = (seed, P) => {
  const Y = yard(seed, P),
    habit = habitOf(seed),
    own = [3, 5.2, 3, 3.4, 3.6, 4.6][habit],
    k = (P.h === undefined ? own * (0.94 + 0.14 * h1(seed * 3.7)) : Number(P.h)) / own,
    e = (i: number) => h1(i * 3.1 + Y.ph),
    ground = setAt([0, 0], 0),
    rug = [[MADDER, INDIGO, CREAM, SAFFRON], [INDIGO, MADDER, SAFFRON, CREAM], [ROSE, GOAT, CREAM, TEAL], [TEAL, MADDER, CREAM, SAFFRON]],
    /** Cushions and jars, bales and saddles, so many of each about a place. */
    things = (put: Put, x: number, z: number, n: number, id: number) => {
      for (let i = 0; i < Math.ceil(n * [0.4, 0.8, 1][Y.detail]); i++) {
        const q = (j: number) => h1(i * 4.7 + j * 1.9 + id),
          c = put(x + (q(1) - 0.5) * 2.6, 0, z + (q(2) - 0.5) * 1.2);
        if (q(3) < 0.35) jar(Y, c, 0.55 + 0.45 * q(4), [hex("#a5684a"), hex("#c08f66"), TEAL][Math.floor(q(5) * 3)]);
        else bale(Y, add(c, [0, 0.2, 0]), [0.32 + 0.2 * q(4), 0.2 + 0.1 * q(5), 0.24], i + id, [MADDER, SAFFRON, INDIGO, CREAM, ROSE, GOAT][Math.floor(q(6) * 6)]);
      }
    };
  if (habit === 0) {
    const t = setAt([-1.6, -1], 0.12);
    longTent(Y, t, { long: 9, deep: 4.2, high: 2.9, poles: 3, cloth: stripes([MADDER, CREAM, MADDER, INDIGO, CREAM], [0.62, 0.16, 0.5, 0.28, 0.16]), wall: stripes([GOAT, CREAM], [0.5, 0.12]) });
    carpet(Y, t, -1.6, 0.2, 3, 2, rug[0], 1), carpet(Y, t, 1.9, 0.5, 2.6, 1.8, rug[1], 2), carpet(Y, t, 0.2, 3, 2.7, 1.7, rug[3], 3);
    things(t, -2, -0.9, 6, 11), things(t, 2.2, -0.9, 5, 23);
    well(Y, ground, 5.6, 1.9, false);
    for (let i = 0; i < 3; i++) jar(Y, ground(4.1 + 0.45 * i, 0, 2.5 + 0.35 * e(i)), 0.6 + 0.25 * e(i + 5), hex(["#a5684a", "#8f5a44", "#bd8a62"][i]));
  } else if (habit === 1) {
    const t = setAt([-1.5, -0.6], -0.1);
    pavilion(Y, t, { r: 3, wall: 2, high: 4.7, gores: 14, cs: [WHITE, INDIGO], trim: SAFFRON });
    longTent(Y, setAt([4.6, -0.9], -0.35), { long: 4.6, deep: 3, high: 2.2, poles: 2, cloth: stripes([SAFFRON, CREAM, ROSE], [0.55, 0.14, 0.3]), wall: stripes([SAFFRON, CREAM], [0.6, 0.14]) });
    carpet(Y, t, 0, 4.2, 1.7, 3.1, rug[0], 4), things(setAt([4.6, -0.9], -0.35), 0, 0.2, 5, 31);
    banner(Y, ground(1.9, 0, 2.6), 4.9, 2, [MADDER, SAFFRON]), banner(Y, ground(-4.9, 0, 2), 4.5, 1.8, [INDIGO, CREAM]);
  } else if (habit === 2) {
    const cloth = stripes([GOAT, CREAM, GOAT, MADDER, GOAT], [0.75, 0.13, 0.4, 0.16, 0.3]),
      a = setAt([-3.6, -0.6], 0.55),
      b = setAt([3.9, -1], -0.5);
    longTent(Y, a, { long: 7.4, deep: 4, high: 2.6, poles: 3, cloth, wall: stripes([GOAT, CREAM], [0.6, 0.1]), shut: true });
    longTent(Y, b, { long: 6, deep: 3.8, high: 2.9, poles: 2, cloth: stripes([GOAT, ROSE, GOAT, CREAM], [0.55, 0.2, 0.7, 0.13]), wall: stripes([GOAT, MADDER], [0.6, 0.12]), shut: true });
    carpet(Y, a, 0.4, 0.6, 3.2, 1.9, rug[2], 5), carpet(Y, b, 0, 0.6, 2.8, 1.9, rug[0], 6);
    hearth(Y, ground(0.3, 0, 3.4)), things(a, 0.5, -0.7, 5, 43), things(b, 0, -0.6, 5, 57), things(ground, 1.2, 4.6, 3, 61);
  } else if (habit === 3) {
    // no more than a shade, and what lies under it
    const t = setAt([-1.4, 0], 0.2),
      cloth = stripes([TEAL, CREAM, SAFFRON, CREAM], [0.5, 0.2, 0.32, 0.2]),
      top = (u: number, v: number): V3 => t((u - 0.5) * 6.2 * (1 - 0.1 * Math.sin(Math.PI * v)), 2.1 + 1.05 * (1 - v) * (0.35 + 0.65 * u) + 0.25 * u - 0.55 * Math.sin(Math.PI * u) * Math.sin(Math.PI * v) - 0.22 * Math.sin(Math.PI * u) - 0.16 * Math.sin(Math.PI * v), (v - 0.5) * 4.4 * (1 - 0.13 * Math.sin(Math.PI * u)));
    for (const f of [1, -1]) striped(Y, cloth, 6.2, breaks(0, 1, [0.25, 0.1, 0.05][Y.detail]), breaks(0, 1, [0.25, 0.1, 0.05][Y.detail]), (u, v) => add(top(u, v), [0, f > 0 ? 0 : -0.03, 0]), [0, f, 0], (p) => mottle(p, 0.8, Y.ph) * (f > 0 ? 1 : 0.62), { by: "u", open: f > 0 ? 0.95 : 0.5 });
    for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
      const p = top(u, v),
        o = norm(sub([p[0], 0, p[2]], t(0, 0, 0)));
      stick(Y, [p[0] - o[0] * 0.15, -0.4, p[2] - o[2] * 0.15], add(p, [0, 0.12, 0]), 0.06, 0.045, POLE);
      stick(Y, p, add(along([p[0], 0, p[2]], o, 1.7), [0, -0.05, 0]), 0.02, 0.02, hex("#a08a68"), { sides: 3 });
    }
    carpet(Y, t, -0.9, 0.1, 3, 2.1, rug[1], 7), carpet(Y, t, 1.6, 0.5, 1.8, 2.7, rug[0], 8);
    things(t, -0.6, -0.8, 7, 71), things(t, 1.6, -0.4, 3, 83);
    well(Y, ground, 4.3, 0.7, true);
  } else if (habit === 4) {
    // three small ones in a row, each its own colour
    for (const [i, [x, z, w]] of [[-4.3, 0, 0.25], [0, -0.8, 0], [4.2, 0.1, -0.3]].entries()) {
      const t = setAt([x, z], w);
      pavilion(Y, t, { r: 1.75 + 0.15 * i * (2 - i), wall: 1.55, high: [3.2, 3.6, 3][i], gores: 10, cs: [[INDIGO, CREAM], [MADDER, SAFFRON], [TEAL, WHITE]][i], trim: [SAFFRON, INDIGO, ROSE][i] });
      carpet(Y, t, 0, 2.5, 1.3, 1.8, rug[(i + 1) % 4], 9 + i);
    }
    hearth(Y, ground(1.6, 0, 3.9)), things(ground, -1.9, 2.8, 4, 91), things(ground, 6.6, 1.6, 4, 97);
  } else {
    // open on all sides under two high peaks
    const t = setAt([-1, -0.3], 0.05);
    longTent(Y, t, { long: 9.5, deep: 5.6, high: 4.1, poles: 2, front: 0.6, cloth: stripes([SAFFRON, WHITE, MADDER, WHITE], [0.55, 0.16, 0.55, 0.16]), wall: stripes([MADDER, WHITE], [0.5, 0.16]) });
    carpet(Y, t, -2.4, 0.6, 3.1, 2.2, rug[0], 12), carpet(Y, t, 1.5, 0.7, 3.4, 2.2, rug[3], 13), carpet(Y, t, -0.6, 3.6, 1.7, 2.6, rug[1], 14);
    things(t, -2.4, -0.9, 7, 101), things(t, 1.8, -0.8, 6, 109);
    well(Y, ground, 6.2, 2.4, false), banner(Y, ground(-6.1, 0, 2.6), 4.9, 2.1, [TEAL, SAFFRON]), banner(Y, ground(4.4, 0, 3.4), 4.5, 1.9, [MADDER, WHITE]);
  }
  return [Y.m, Y.glow, Y.leaf].filter((m) => m.tris > 0).map((m) => {
    const d = m.done();
    if (k !== 1) for (let i = 0; i < d.positions.length; i++) d.positions[i] *= k;
    return d;
  });
};
export const CAMPS: Record<string, Model> = { desertcamp };

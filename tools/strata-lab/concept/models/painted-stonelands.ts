// Red rocks and golden plains: a bridge of red stone the wind has left standing, with steps cut up to it (`rockbridge`), and a hill of
// great round boulders heaped as they came to rest, with a flat one on top to lie on (`boulderpile`). Makers with measures.
import { Mesh, UP, add, along, clamp, cross, hex, lerp, mix, mul, norm, rng, smooth, sub, tone, type V3 } from "./mesh";
import { TAU, ramp } from "./painted";
import { built, quad, timber, yard } from "./painted-homes";
import { chunk, colours, h1, r_ } from "./painted-kit";
import { carve, chips, drift, join, meet, type Field } from "./painted-sculpt";
import { tufts } from "./painted-wayside";
import type { Model, Params } from "./types";

const num = (v: unknown, or: number) => (v === undefined ? or : Number(v)),
  RED = colours("#6b3222", "#8f4629", "#b0623a", "#c98a5c", "#ddb48c"),
  GOLD = colours("#6f6558", "#8f8270", "#ab9b84", "#c4b498");

// ------------------------------------------------------------ the bridge
/** The measures of one: from pier to pier, how high its back is, how thick there, how wide, one opening or two, which side the steps go up, homes cut into its foot. */
export function bridgePlan(seed: number, P: Params = {}) {
  const R = rng(Math.floor(seed) * 6151 + 71), span = num(P.span, r_(R, 15, 38)), high = num(P.high, clamp(span * r_(R, 0.5, 0.85), 11, 27)), thick = num(P.thick, r_(R, 0.13, 0.27)) * high, wide = num(P.wide, r_(R, 1.7, 3.4)), two = num(P.two, R() < 0.35 ? 1 : 0) > 0.5, side = num(P.side, R() < 0.5 ? -1 : 1) < 0 ? -1 : 1, cut = num(P.cut, R() < 0.6 ? 2 + R() * 5 : 0), ph = R() * 50,
    big = r_(R, 0.36, 0.6) * span * 0.75, small = r_(R, 0.16, 0.34) * span * 0.75, tower = r_(R, -0.1, 0.4) * high, sag = r_(R, -0.12, 0.1) * high, bend = r_(R, -0.08, 0.08) * span,
    // where the openings are: middle, half width, height
    a = two ? span * r_(R, 0.27, 0.34) : span * 0.5, holes: [number, number, number][] = two ? [[-side * (span * 0.5 - a) * 1.02, a * 0.93, high - thick], [side * (span * 0.5 - (span * 0.5 - a) * 0.9), (span * 0.5 - a) * 0.8, (high - thick) * r_(R, 0.5, 0.8)]] : [[0, a, high - thick]];
  // beds: each stands out or is worn back, and has its colour
  const beds: { y: number; out: number; c: V3 }[] = []; for (let y = -3, i = 0; y < high * 1.7; i++) { const t = r_(R, 0.5, 2.6) * (R() < 0.3 ? 0.4 : 1); beds.push({ y, out: r_(R, -0.5, 0.42), c: ramp(RED, clamp(0.12 + 0.55 * R() + (R() < 0.14 ? 0.4 : 0))) }); y += t; }
  const bed = (y: number) => { let i = 0; while (i < beds.length - 1 && beds[i + 1].y < y) i++; return i; };
  return { span, high, thick, wide, two, side, cut, ph, big, small, tower, sag, bend, holes, beds, bed, R };
}
export const bridgeFoot = (seed: number, P: Params = {}) => { const S = bridgePlan(seed, P); return { r: S.span / 2 + Math.max(S.big, S.small) + 2, h: S.high * 1.1 + Math.max(0, S.tower), way: [0, 0, 0] as V3, clear: S.holes[0][1] * 1.6 }; };

const rockbridge: Model = (seed, P) => {
  const Y = yard(seed, P), D = Y.detail, m = Y.m, S = bridgePlan(seed, P), { span, high, wide, side, cut, ph, big, small, tower, sag, bend, holes, beds, bed } = S, L = span / 2;
  // (x, z, half its length and breadth, how high it shows, how it is turned, how it leans)
  const fell = Array.from({ length: 5 + Math.floor(5 * h1(ph)) }, (_, i): number[] => { const e = i % 3 ? side : -side, own = e === side ? big : small, front = h1(i * 5.1 + ph) < 0.6 ? 1 : -1, k = 0.5 + 0.9 * h1(i * 7.3 + ph) ** 2, a = h1(i * 3.7 + ph) * TAU; return [front * (wide * (e === side ? 2.9 : 2.4) + 0.7 + 1.5 * h1(i * 2.9 + ph)), e * (L + own * (0.05 + 0.95 * h1(i * 4.3 + ph))), k * 1.25, k * 0.85, k * (0.7 + 0.5 * h1(i * 9.7 + ph)), Math.cos(a), Math.sin(a), 0.5 * (h1(i * 6.1 + ph) - 0.5)]; });
  const top = (z: number) => {
      const t = z / L, b = z * side; // (b > 0: the great pier's side)
      return high + sag * (1 - Math.min(1, t * t)) + tower * smooth(L * 0.95, L + big * 0.45, b) - 0.05 * high * smooth(L, L + small, -b) + 0.9 * Math.sin(z * 0.31 + ph) + 0.5 * Math.sin(z * 0.83 + ph * 2);
    },
    half = (z: number, y: number) => { const o = Math.max(0, Math.abs(z) - L * 0.62) / (L * 0.38), foot = 1 - smooth(0, high * 0.9, y); return wide * (1 + (z * side > 0 ? 1.15 : 0.6) * Math.min(1, o) + 0.9 * foot * Math.min(1, o + 0.2)); },
    ends = (z: number, y: number) => (z * side > 0 ? z * side - L - big * (1.12 - 0.3 * smooth(0, high * 1.2, y)) : -z * side - L - small * (1.2 - 0.38 * smooth(0, high, y))),
    ledge = (y: number) => { const i = bed(y), a = beds[i], t = y - a.y, n = beds[i + 1]; return lerp(i ? beds[i - 1].out : a.out, a.out, smooth(0, 0.22, t)) + (n && n.y - y < 0.12 ? 0.1 : 0); },
    rough = (x: number, y: number, z: number) => {
      const w = y + 0.35 * Math.sin(z * 0.16 + ph) + 0.25 * Math.sin(x * 0.4), l = ledge(w);
      let f = Math.max(y - top(z), ends(z, y) - l * 0.8);
      f = -join(-f, -(Math.abs(x - bend * (1 - (z / L) ** 2) * 0.6) - half(z, y) - l), 1.4);
      // the openings, worn rounder than wide, each bed its own way
      for (const [c, a, h] of holes) { const q = Math.hypot(Math.abs((z - c) / (a - 0.35 * l - 0.1 * a * smooth(h * 0.5, 0, y))) ** 1.25, (Math.max(0, y) / h) ** 1.35) ** 0.77; f = -join(-f, -(1 - q) * Math.min(a, h) * 0.8, 0.9); }
      // it stands in what has crumbled off it: a skirt of sand and grit; and whole blocks lie there, half sunk, as they fell
      f -= 1.5 * smooth(1.7, -0.6, y) ** 2;
      for (const [cx, cz, a, b, h, c, s, tip] of fell) { const u = (x - cx) * c + (z - cz) * s, v = (z - cz) * c - (x - cx) * s, d = Math.max(Math.abs(u) - a, Math.abs(v) - b, y + tip * u - h, (Math.abs(u) + Math.abs(v)) * 0.707 - 0.58 * (a + b), (y + tip * u + Math.abs(v)) * 0.707 - 0.66 * (h + b * 0.8)); if (d < f) f = d; }
      return f;
    },
    f: Field = ([x, y, z]) => rough(x, y, z) + 0.34 * chips([x / 1.9, y / 1.5, z / 1.9], seed % 97) + 0.5 * (drift([x / 5, y / 7, z / 5], ph) - 0.5);
  // (enough rock is left over each opening, wherever its back dips: no bridge is broken through)
  for (const o of holes) { let low = 99; for (let k = -8; k <= 8; k++) low = Math.min(low, top(o[0] + (k / 8) * 0.75 * o[1])); o[2] = Math.min(o[2], low - Math.max(S.thick, 2)); }
  const r = L + Math.max(big, small) * 1.25 + 1.5, X = Math.max(wide * 3.6 + Math.abs(bend) + 1, wide * 2.9 + 4.4);
  carve(m, f, [-X, -2.6, -r], [X, high * 1.2 + Math.max(0, tower) + 2, r], RED_BUDGET.rockbridge[D] * 0.86, {
    soft: [0.4, 0.65, 0.7][D], play: 0.015, shut: 1.6, dim: 0.42, rough: ([x, y, z]) => rough(x, y, z),
    look: (p, n, _t, open) => {
      const w = p[1] + 0.35 * Math.sin(p[2] * 0.16 + ph) + 0.25 * Math.sin(p[0] * 0.4), i = bed(w), c = beds[i].c, side_ = 1 - Math.abs(n[1]),
        // dark runs where rain comes down over the edge, and pale sand on what is level
        run = smooth(0.62, 0.9, 0.5 + 0.5 * Math.sin((p[0] + p[2] * 1.3) * 1.9 + 2 * Math.sin(p[2] * 0.7 + ph))) * smooth(0.1, 0.5, h1(Math.floor((p[2] + p[0]) * 0.6 + ph))) * side_ * smooth(0, high * 0.7, p[1]);
      return tone(mix(mix(tone(c, 0.9 + 0.2 * drift([p[0] / 2.3, p[1] / 1.4, p[2] / 2.3], ph)), RED[0], 0.62 * run), RED[4], 0.5 * smooth(0.55, 0.95, n[1])), 0.8 + 0.2 * open);
    },
  });
  const face = (z: number, y: number) => meet(f, [X + 2, y, z], [-1, 0, 0], X * 2 + 2);
  // ---- Homes cut into its foot: a door or a window in a wall of laid stone, with the dark behind it
  if (cut) for (let i = 0; i < Math.round(cut); i++) {
    const up = i % 3 === 2 ? r_(S.R, 3.4, 5) : i % 3 === 1 ? 2.1 : 0.1, z = side * (L + big * (0.05 + 0.86 * ((i * 0.618 + 0.2) % 1))), w = up < 1 ? 0.62 : 0.5, h = up < 1 ? 2 : 1.05, at = [[-0.8, 0.3], [0.8, 0.3], [-0.6, 0.9], [0.6, 0.9], [0, 0.6]].map(([a, b]) => face(z + a * w, up + b * h)?.[0] ?? -99); if (Math.min(...at) < Math.max(...at) - 1.1) continue; // (only where the rock is flat enough for a wall)
    const x = lerp(Math.max(...at), at[4], 0.35) + 0.04, c = RED[3], y = up < 1 ? -0.2 : up;
    quad(m, [[x, y, z - w], [x, y, z + w], [x, y + h, z + w * 0.86], [x, y + h, z - w * 0.86]], [1, 0, 0], hex("#241612"), 0.35); for (const e of [-1, 1]) timber(Y, [x, y, z + e * (w + 0.12)], [x, y + h, z + e * (w * 0.86 + 0.12)], 0.26, 0.5, tone(c, 0.9 + 0.1 * h1(i + e))); timber(Y, [x, y + h + 0.1, z - w - 0.35], [x, y + h + 0.1, z + w + 0.35], 0.24, 0.55, hex("#6e4c34"));
    if (Y.lit) quad(Y.glow, [[x + 0.02, y + 0.1, z - w * 0.7], [x + 0.02, y + 0.1, z + w * 0.7], [x + 0.02, y + h * 0.8, z + w * 0.6], [x + 0.02, y + h * 0.8, z - w * 0.6]], [1, 0, 0], tone(hex("#e09a4a"), Y.lit), 1);
  }
  // the small of what has come down from it, half in the sand and most of it close in
  for (let i = 0; i < [6, 22, 48][D]; i++) { const [cx, cz, a, b] = fell[i % fell.length], t = h1(i * 3.3 + ph) * TAU, q = 1.1 + 1.6 * h1(i * 5.9 + ph) ** 2, s = 0.12 + 0.3 * h1(i * 7.1 + ph) ** 2; chunk(m, [cx + Math.cos(t) * a * q, s * 0.1, cz + Math.sin(t) * b * q], [s * 1.15, s * 0.8, s], i + ph, ramp(RED, 0.12 + 0.35 * h1(i * 1.7)), D < 2); }
  return built(Y, [0, 0], 2.5);
};

// ------------------------------------------------------------ the boulders
interface Ball { c: V3; r: V3; yaw: number; tip: number; way: number; p: number; id: number; flat?: boolean; cuts: { n: V3; d: number }[] }
const turnBy = (b: Ball) => { const [cy, sy, ct, st] = [Math.cos(b.yaw), Math.sin(b.yaw), Math.cos(b.tip), Math.sin(b.tip)], [cw, sw] = [Math.cos(b.way), Math.sin(b.way)];
  // (turned about, then tipped toward `way`)
  return { out: ([x, y, z]: V3): V3 => { const [a, c] = [x * cy - z * sy, x * sy + z * cy], u = a * cw + c * sw, v = -a * sw + c * cw, u1 = u * ct + y * st, y1 = -u * st + y * ct; return [u1 * cw - v * sw, y1, u1 * sw + v * cw]; }, back: ([x, y, z]: V3): V3 => { const u1 = x * cw + z * sw, v = -x * sw + z * cw, u = u1 * ct - y * st, y0 = u1 * st + y * ct, a = u * cw - v * sw, c = u * sw + v * cw; return [a * cy + c * sy, y0, -a * sy + c * cy]; } }; };
/** How far it reaches from its middle, the way `d` goes (in its own turning). */
const reach = (b: Ball, d: V3) => { const q = (Math.abs(d[0] / b.r[0]) ** b.p + Math.abs(d[1] / b.r[1]) ** b.p + Math.abs(d[2] / b.r[2]) ** b.p) ** (-1 / b.p); let r = q * (1 + 0.05 * Math.sin(d[0] * 3.1 + b.id) + 0.05 * Math.sin(d[1] * 3.7 + d[2] * 2.9 + b.id * 2) + 0.07 * chips([d[0] * 1.5 + b.id, d[1] * 1.5, d[2] * 1.5], 5)); for (const k of b.cuts) { const e = d[0] * k.n[0] + d[1] * k.n[1] + d[2] * k.n[2]; if (e > 0.05) r = join(r, (k.d * b.r[0]) / e, 0.05 * b.r[0]); } return r; };
/** The measures of one heap: how many, how large the largest, the heap's own shape, a flat one on top, one that only just stands. Each comes to rest where it lies lowest on those before it. */
export function pilePlan(seed: number, P: Params = {}) {
  const R = rng(Math.floor(seed) * 5119 + 17), n = Math.round(num(P.n, r_(R, 9, 25))), size = num(P.size, r_(R, 2.9, 5.4)), stretch = num(P.stretch, r_(R, 0.9, 2.1)), top = R(), flat = num(P.flat, top < 0.3 ? 1 : 0) > 0.5, poised = num(P.poised, top > 0.72 ? 1 : 0) > 0.5, green = num(P.green, r_(R, 0.2, 1)), ph = R() * 40, spread = size * 0.72 * Math.sqrt(n / 1.6), yaw = R() * TAU, balls: Ball[] = [], G = 0.5, half = Math.ceil((spread * 2.4 + size * 2) / G), W = half * 2 + 1, H = new Float32Array(W * W).fill(0);
  const under = (b: Ball) => { const T = turnBy(b), e = Math.max(...b.r) * 1.1, q: [number, number, number, number][] = []; for (let x = -e; x <= e; x += G) for (let z = -e; z <= e; z += G) { // the under and the upper side over this spot, by feeling along
        let lo = 9, hi = -9; for (let y = -e; y <= e; y += e / 9) { const p = T.back([x, y, z]), l = Math.hypot(...p) || 1e-3; if (l < reach(b, mul(p, 1 / l))) (lo = Math.min(lo, y - e / 18)), (hi = Math.max(hi, y + e / 18)); } if (hi > lo) q.push([x, z, lo, hi]); } return q; };
  /** Whether it is held where it lies: what it touches lies on every side of its middle. (Nothing hangs in the air, and nothing leans out over nothing.) */
  const lies = (q: [number, number, number, number][], x: number, y: number, z: number, r: number, H: Float32Array) => { const on: [number, number][] = []; for (const [e, g, lo] of q) { const I = Math.round((x + e) / G) + half, J = Math.round((z + g) / G) + half; if (I < 0 || J < 0 || I >= W || J >= W) continue; if (y + lo - H[I * W + J] < 0.1 + 0.07 * r) on.push([e, g]); } for (let k = 0; k < 10; k++) { const c = Math.cos(k * TAU / 10), s = Math.sin(k * TAU / 10); if (!on.some(([e, g]) => e * c + g * s > 0.06 * r)) return false; } return true; };
  const cap = spread * 1.15 + size * 0.7;
  // the whaleback of rock they all lie on
  const back: Ball = { c: [0, 0, 0], r: [spread * r_(R, 1.05, 1.3) * stretch ** 0.5, spread * r_(R, 0.34, 0.6), (spread * r_(R, 0.9, 1.15)) / stretch ** 0.5], yaw, tip: r_(R, 0, 0.12), way: R() * TAU, p: 2.3, id: ph + 0.7, cuts: [{ n: norm([r_(R, -1, 1), 0.3, r_(R, -1, 1)]), d: 0.7 }] };
  back.c[1] = -0.12 * back.r[1]; balls.push(back); for (const [e, g, , hi] of under(back)) { const I = Math.round(e / G) + half, J = Math.round(g / G) + half; if (I >= 0 && J >= 0 && I < W && J < W) H[I * W + J] = Math.max(H[I * W + J], back.c[1] + hi); }
  for (let i = 0; i < n + (flat ? 1 : 0) + (poised ? 1 : 0); i++) {
    const last = i >= n, slab = last && flat && i === n, s = slab ? size * r_(R, 0.7, 0.95) : last ? size * r_(R, 0.4, 0.6) : size * (i < 2 + n * 0.2 ? r_(R, 0.8, 1) : lerp(0.85, 0.26, (i / n) ** 0.7) * r_(R, 0.7, 1.15)),
      b: Ball = { c: [0, 0, 0], r: slab ? [s, s * 0.34, s * 0.8] : [s, s * r_(R, 0.5, 0.86), s * r_(R, 0.68, 1)], yaw: -yaw + Math.floor(R() * 4) * (TAU / 4) + (i > n * 0.55 && !last ? r_(R, -0.7, 0.7) : r_(R, -0.16, 0.16)), tip: slab ? r_(R, 0, 0.07) : r_(R, 0, last ? 0.12 : i > n * 0.55 ? 0.5 : 0.14), way: R() * TAU, p: i > n * 0.55 ? r_(R, 2.6, 4.2) : r_(R, 3.4, 6), id: i + ph, flat: slab, cuts: Array.from({ length: Math.floor(R() * 4) }, () => ({ n: norm([r_(R, -1, 1), slab ? 0 : r_(R, -0.4, 0.8), r_(R, -1, 1)]), d: r_(R, 0.55, 0.85) })) }, q = under(b);
    let best: { y: number; v: number; c: V3; held: boolean } | undefined; for (let k = 0; k < (last ? 90 : 60) && (k < (last ? 60 : 26) || !best?.held); k++) {
      const a = R() * TAU, d = spread * Math.sqrt(R()) * (last ? 0.5 : i < 2 + n * 0.2 ? 0.75 : i > n * 0.6 ? 1.15 : 0.9), u = Math.cos(a) * d * stretch ** 0.5, w = Math.sin(a) * d / stretch ** 0.5, x = u * Math.cos(yaw) - w * Math.sin(yaw), z = u * Math.sin(yaw) + w * Math.cos(yaw); let y = -9; for (const [e, g, lo] of q) { const I = Math.round((x + e) / G) + half, J = Math.round((z + g) / G) + half; if (I < 0 || J < 0 || I >= W || J >= W) continue; y = Math.max(y, H[I * W + J] - lo); }
      // how much air there would be under it: it lies where it lies snug, and low; what goes on top looks for the highest such place
      let air = 0, cells = 0; for (const [e, g, lo] of q) { const I = Math.round((x + e) / G) + half, J = Math.round((z + g) / G) + half; if (Math.hypot(e, g) > b.r[0] * 0.75 || I < 0 || J < 0 || I >= W || J >= W) continue; (air += Math.min(3, y + lo - H[I * W + J])), cells++; }
      air /= Math.max(1, cells);
      // (and never on top of a pole: how far it falls away round the place)
      let fall = 0; for (let a = 0; a < 12; a++) { const I = clamp(Math.round((x + Math.cos(a * TAU / 12) * b.r[0] * 1.5) / G) + half, 0, W - 1), J = clamp(Math.round((z + Math.sin(a * TAU / 12) * b.r[0] * 1.5) / G) + half, 0, W - 1); fall += Math.max(0, y - H[I * W + J]) / 12; }
      const v = last ? -0.6 * y + (slab ? 2 : 1.2) * air + (slab ? 1.3 : 0.45) * fall + 0.1 * d : y * 0.95 + 0.9 * air + 0.8 * fall + 0.05 * d, sinks = last ? [0.1, 0.25] : y < b.r[1] ? [0.42, 0.6] : [0.2, 0.34, 0.48]; let sink = 0, held = false; for (const g of sinks) { sink = g * b.r[1]; if ((held = lies(q, x, y - sink, z, b.r[0], H))) break; }
      // (a heap and not a pole: never much higher than it is broad)
      const over = Math.max(0, y + b.r[1] * 0.8 - cap - (last ? 0.9 * size : 0)), cost = v + 4 * over + 0.8 * sink; if (over > size) held = false; if (!best || (held && !best.held) || (held === best.held && cost < best.v)) best = { y, v: cost, c: [x, y - sink, z], held };
    }
    if (!best!.held) continue;
    b.c = best!.c;
    // (what lies high up lies well over what holds it, and does not lean out half its breadth: it is moved in over its hold, and let down again)
    if (b.c[1] - b.r[1] > 1.2) for (let t = 0; t < 4; t++) {
      let e0 = 0, g0 = 0, on = 0; for (const [e, g, lo] of q) { const I = Math.round((b.c[0] + e) / G) + half, J = Math.round((b.c[2] + g) / G) + half; if (I < 0 || J < 0 || I >= W || J >= W || b.c[1] + lo - H[I * W + J] > 0.1 + 0.07 * b.r[0]) continue; (e0 += e), (g0 += g), on++; }
      if (!on || Math.hypot(e0 / on, g0 / on) < 0.12 * b.r[0]) break; const x = b.c[0] + (0.8 * e0) / on, z = b.c[2] + (0.8 * g0) / on; let y = -9; for (const [e, g, lo] of q) { const I = Math.round((x + e) / G) + half, J = Math.round((z + g) / G) + half; if (I >= 0 && J >= 0 && I < W && J < W) y = Math.max(y, H[I * W + J] - lo); }
      y -= 0.3 * b.r[1]; if (y > b.c[1] + 0.6 * b.r[1] || !lies(q, x, y, z, b.r[0], H)) break; b.c = [x, y, z];
    }
    balls.push(b); const H0 = H.slice();
    const settle = (b: Ball) => { for (const [e, g, , hi] of q) { const I = Math.round((b.c[0] + e) / G) + half, J = Math.round((b.c[2] + g) / G) + half; if (I >= 0 && J >= 0 && I < W && J < W) H[I * W + J] = Math.max(H[I * W + J], b.c[1] + hi); } };
    settle(b);
    // the frost has split some: two halves, face to face, a hand or a man's breadth apart
    if (!last && s > size * 0.45 && R() < 0.4) { const g = norm([r_(R, -1, 1), r_(R, -0.15, 0.15), r_(R, -1, 1)]), d = r_(R, 0.25, 0.5), t: Ball = { ...b, id: b.id + 0.31, r: [b.r[0] * r_(R, 0.8, 1), b.r[1] * r_(R, 0.7, 1), b.r[2] * r_(R, 0.8, 1)], cuts: [...b.cuts.slice(0, 1), { n: mul(g, -1), d: 0.35 }] }, o = turnBy(b).out(g); b.cuts.push({ n: g, d }); t.c = along(b.c, [o[0], 0, o[2]], d * b.r[0] + 0.35 * t.r[0] + r_(R, 0.1, 0.5)); t.c[1] -= r_(R, 0, 0.25) * b.r[1]; const q2 = under(t); { let y = -9; for (const [e, g2, lo] of q2) { const I = Math.round((t.c[0] + e) / G) + half, J = Math.round((t.c[2] + g2) / G) + half; if (I >= 0 && J >= 0 && I < W && J < W) y = Math.max(y, H0[I * W + J] - lo); } t.c[1] = Math.min(t.c[1], y - 0.15 * t.r[1]); if (!lies(q2, t.c[0], t.c[1], t.c[2], t.r[0], H0)) continue; } balls.push(t); for (const [e, g2, , hi] of q2) { const I = Math.round((t.c[0] + e) / G) + half, J = Math.round((t.c[2] + g2) / G) + half; if (I >= 0 && J >= 0 && I < W && J < W) H[I * W + J] = Math.max(H[I * W + J], t.c[1] + hi); } }
  }
  const h = (x: number, z: number) => H[clamp(Math.round(x / G) + half, 0, W - 1) * W + clamp(Math.round(z / G) + half, 0, W - 1)];
  return { balls, green, ph, size, spread, h, high: Math.max(...H), r: Math.max(...balls.map((b) => Math.hypot(b.c[0], b.c[2]) + b.r[0])) };
}
export const pileFoot = (seed: number, P: Params = {}) => { const S = pilePlan(seed, P); return { r: S.r, h: S.high }; };
/** Where something can lie on it, the best first: the place, and how far round it is free and nearly level (m). */
export function perches(seed: number, P: Params = {}): { p: V3; r: number }[] {
  const S = pilePlan(seed, P); return S.balls.map((b) => { const [x, z] = [b.c[0], b.c[2]], y = S.h(x, z); let r = 0; for (; r < b.r[0]; r += 0.25) { let ok = true; for (let k = 0; k < 8; k++) ok &&= Math.abs(S.h(x + Math.cos(k * TAU / 8) * (r + 0.25), z + Math.sin(k * TAU / 8) * (r + 0.25)) - y) < 0.3 + 0.12 * r; if (!ok) break; } return { p: [x, y, z] as V3, r, v: (b.flat ? 50 : 0) + r * 3 + y, own: y - b.c[1] < b.r[1] * 1.3 }; }).filter((q) => q.own && q.r > 0.7).sort((a, b) => b.v - a.v).map(({ p, r }) => ({ p, r }));
}

const boulderpile: Model = (seed, P) => {
  const Y = yard(seed, P), D = Y.detail, m = Y.m, S = pilePlan(seed, P), { balls, ph, green } = S, most = PLAIN_BUDGET.boulderpile[D] * 0.93, sum = balls.reduce((a, b) => a + b.r[0] ** 1.2, 0);
  const T = balls.map(turnBy), near = (p: V3, own: number) => { let d = 9; balls.forEach((b, i) => { if (i === own) return; const q = sub(p, b.c); if (Math.hypot(...q) > b.r[0] * 1.5 + 1) return; const k = T[i].back(q), l = Math.hypot(...k) || 1e-3; d = Math.min(d, l - reach(b, mul(k, 1 / l))); }); return d; };
  balls.forEach((b, i) => {
    const N = Math.max(D ? 3 : 2, Math.floor(Math.sqrt((most * b.r[0] ** 1.2) / sum / 12))), base = ramp(GOLD, 0.25 + 0.5 * h1(b.id * 3.1)), warm = mix(base, hex("#a8784e"), 0.35 * h1(b.id * 5.3)), G: number[][][] = [];
    for (let s = 0; s < 6; s++) {
      const ax = Math.floor(s / 2), sg = s % 2 ? 1 : -1, P0 = (u: number, v: number): V3 => { const t = [Math.tan(u * 0.785), Math.tan(v * 0.785)], d: V3 = [0, 0, 0]; d[ax] = sg; d[(ax + 1) % 3] = t[0]; d[(ax + 2) % 3] = t[1]; const e = norm(d), k = reach(b, e); return add(b.c, T[i].out(mul(e, k))); };
      G.push(Array.from({ length: N + 1 }, (_, a) => Array.from({ length: N + 1 }, (_, c) => {
        const u = (a / N) * 2 - 1, v = (c / N) * 2 - 1, p = P0(u, v), e = 0.06; let n = norm(cross(sub(P0(u + e, v), P0(u - e, v)), sub(P0(u, v + e), P0(u, v - e)))); if ((n[0] * (p[0] - b.c[0]) + n[1] * (p[1] - b.c[1]) + n[2] * (p[2] - b.c[2])) < 0) n = mul(n, -1);
        const d = near(p, i), o = clamp(0.35 + 0.65 * smooth(-0.15, 0.9, d)) * clamp(0.62 + 0.38 * smooth(-0.9, 0.1, n[1])) * (0.7 + 0.3 * smooth(-0.3, 1.6, p[1])), an = Math.atan2(p[2] - b.c[2], p[0] - b.c[0]),
          // rain has run down it and left it dark; its top is bleached and has lichen on it; the broken face is fresh
          run = smooth(0.35, 0.8, Math.sin(an * 5 + b.id * 3) * Math.sin(an * 11 + b.id)) * smooth(0.95, 0.4, n[1]) * smooth(-0.5, 0.3, n[1]), lich = smooth(0.35, 0.75, h1(Math.floor(p[0] * 1.3) * 3.1 + Math.floor(p[2] * 1.3) * 7.7 + b.id)) * smooth(0.2, 0.7, n[1]);
        return m.v(p, tone(mix(mix(mix(warm, base, smooth(-0.6, 0.6, n[1])), GOLD[3], 0.5 * smooth(0.55, 1, n[1])), mix(hex("#4d453d"), hex("#8d8a68"), lich), 0.75 * run + 0.5 * lich), 0.93 + 0.14 * h1(a * 3.7 + c * 9.1 + s + b.id)), n, 0, o);
      })));
      for (let a = 0; a < N; a++) for (let c = 0; c < N; c++) { const g = G[s], q = [g[a][c], g[a + 1][c], g[a + 1][c + 1], g[a][c + 1]]; if (sg > 0) m.quad(q[0], q[1], q[2], q[3]); else m.quad(q[3], q[2], q[1], q[0]); }
    }
  });
  // grass out of the cracks and round its foot
  const ps: V3[] = []; for (let i = 0, k = 0; i < [14, 60, 190][D] * (0.4 + green) && k < 900; k++) { const a = h1(k * 1.31 + ph) * TAU, d = S.r * (0.15 + 1.0 * h1(k * 2.77 + ph)), x = Math.cos(a) * d, z = Math.sin(a) * d, y = Math.max(0, S.h(x, z)); if (y > 0.4 && near([x, y, z], -1) > -0.05 && y > S.high * 0.5) continue; const lo = Math.min(...[0, 1, 2, 3].map((e) => Math.max(0, S.h(x + Math.cos(e * 1.57) * 0.8, z + Math.sin(e * 1.57) * 0.8)))); if (y - lo > 0.5 || (lo > 0.25 && Math.abs(near([x, lo, z], -1)) > 0.18)) continue; ps.push([x, lo - 0.05, z]), i++; }
  tufts(Y, ps, 0.75, [hex("#8a7434"), hex("#c4a553"), hex("#dcc67c")]);
  return built(Y, [0, 0], 1.5);
};

/** Triangles, far, middle and near. */
export const RED_BUDGET: Record<string, number[]> = { rockbridge: [2700, 11000, 34000] };
export const PLAIN_BUDGET: Record<string, number[]> = { boulderpile: [1950, 6200, 26200] };
export const RED_THINGS: Record<string, Model> = { rockbridge };
export const PLAIN_THINGS: Record<string, Model> = { boulderpile };

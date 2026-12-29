// The maple lakes: a stream that comes down a bank of dark stone step by step (`fallsteps`), and what the beavers have built:
// their house of sticks in the shallows (`beaverlodge`), the wall that holds the water up (`beaverdam`), the trees they are at (`gnawedtree`).
// Makers with measures. The water that falls is of the kind "water", told as the page's own falls are (painted/running.ts).
import { running, type Sheet } from "../../painted/running";
import { Mesh, UP, add, along, clamp, cross, hex, lerp, mix, mul, norm, rng, smooth, sub, tone, tube, type V3 } from "./mesh";
import { TAU, azel, ramp } from "./painted";
import { built, sheet, stick, yard, type Yard } from "./painted-homes";
import { chunk, colours, dab, h1, r_ } from "./painted-kit";
import { carve, chips, drift, join, type Field } from "./painted-sculpt";
import { tufts } from "./painted-wayside";
import { into } from "./painted-fjord";
import { PAINTED } from "./painted-kinds";
import type { Model, Params } from "./types";

const num = (v: unknown, or: number) => (v === undefined ? or : Number(v)),
  steps = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n)),
  SLATE = colours("#35393a", "#4e5350", "#6d6f67", "#8b8a7e"),
  MOSS = colours("#46552a", "#67753a", "#8b9150"),
  FLOOR = colours("#5a5634", "#77704a", "#9a5a36"),
  PEELED = colours("#6d6152", "#93866f", "#b8a98c"),
  BARK = colours("#3f362e", "#5d5145", "#7b6e5e"),
  CUT = hex("#d8bd8c");

// ------------------------------------------------------------ the steps
interface Thread { z: number; w: number; ph: number }
/** The measures of one: how many steps, how high in all, how wide (half), how it bows (in like a bowl, or out), in how many threads the water comes, a fallen trunk over it. */
export function fallPlan(seed: number, P: Params = {}) {
  const R = rng(Math.floor(seed) * 4391 + 53), n = Math.round(num(P.steps, 4 + R() * 3)), H = num(P.h, r_(R, 5, 8.5)), w = num(P.w, r_(R, 6, 11)), bow = num(P.bow, r_(R, 0.45, 1.5)), threads = Math.round(num(P.threads, 1 + R() * 2.2)), log = num(P.log, (R(), h1(seed * 3.3 + 1) < 0.4) ? 1 : 0) > 0.5, ph = R() * 60, run = num(P.run, r_(R, 2.6, 4.2));
  const great = Math.floor(num(P.great, R()) * n * 0.999), ws = Array.from({ length: n }, (_, k) => (k === great ? r_(R, 1.5, 2.6) : r_(R, 0.4, 1))), sideways = Array.from({ length: n }, () => [r_(R, 0.9, 2.2), R() * TAU, r_(R, 0.14, 0.28)]), all = ws.reduce((a, b) => a + b, 0), Y: number[] = [], X: number[] = []; let y = 0, x = 0; for (let k = 0; k < n; k++) { y += (ws[k] / all) * H; Y.push(y); x -= k ? run * r_(R, 0.6, 1.3) : 0; X.push(x); }
  const deep = -x, mid = deep / 2, beds: [number, number][] = []; for (let q = -3; q < H + 6; q += r_(R, 0.4, 1.1)) beds.push([q, r_(R, -0.3, 0.3)]);
  const bed = (y: number) => { let i = 0; while (i < beds.length - 1 && beds[i + 1][0] < y) i++; return beds[i][1]; };
  /** Where the edge of step k stands, across. */
  const edge = (k: number, z: number) => mid + X[k] + 4 * (1 - Math.exp(-bow * 0.0092 * z * z)) * (1 - 0.1 * k) + sideways[k][0] * (0.55 + 0.03 * w) * Math.sin(z * sideways[k][2] + sideways[k][1]) * (k ? 0.7 : 1) + 0.5 * Math.sin(z * 0.47 + ph + k * 2.1) + 0.35 * Math.sin(z * 1.1 + ph * 2 + k * 3.7);
  const c = r_(R, -0.2, 0.2) * w, T: Thread[] = Array.from({ length: threads }, (_, i) => ({ z: c + (threads === 1 ? 0 : ((i / (threads - 1)) * 2 - 1) * w * r_(R, 0.28, 0.46)), w: (r_(R, 0.36, 0.6) * w) / threads ** 0.7, ph: R() * 9 }));
  /** Where thread t runs at a height, and how wide. */
  const goes = (t: Thread, y: number): [number, number] => { const wide = smooth(Y[great], Y[great] - 0.6, y) * smooth((Y[great - 1] ?? 0) - 1.5, (Y[great - 1] ?? 0) + 0.5, y); return [t.z + (1 - y / H) * 2 * Math.sin(t.ph + y * 0.6), t.w * (0.75 + 0.45 * Math.sin(y * 1.3 + t.ph) ** 2 + 0.6 * wide)]; };
  const shy = [r_(R, 0.75, 1.05), r_(R, 0.75, 1.05)], outer = [r_(R, 1.15, 1.7) * H + 2.5, r_(R, 1.15, 1.7) * H + 2.5], behind = r_(R, 1.3, 1.7) * H + 3, over = r_(R, 0.5, 1.4), cut = r_(R, 2.6, 4);
  /** How high the rock may stand there: highest beside the top of the water, and from there down in ledges to both sides and behind, till it goes into the ground. Rock all of it: earth of its own would be of another color than the land's. */
  const cap = (x: number, z: number) => {
    const e = z > 0 ? 1 : 0, u = Math.max(0, Math.abs(z) - shy[e] * w) / outer[e], v = Math.max(0, edge(n - 1, clamp(z, -w * 1.1, w * 1.1)) - 3.6 - x) / behind, t = Math.hypot(u, v), a = t * cut + 0.32 * Math.sin(z * 0.5 + ph + x * 0.23) + 0.26 * Math.sin(x * 0.61 - z * 0.37 + ph * 2) + 0.14 * Math.sin(z * 1.3 + x * 0.9), k = Math.floor(a), st = (k + smooth(0.55, 1, a - k)) / cut, side = smooth(shy[e] * w - 2.4, shy[e] * w - 0.4, Math.abs(z));
    return (H + 0.12 + over * side + 0.5) * (1 - 1.12 * Math.max(0, st)) - 0.5 + 0.28 * Math.sin(z * 0.9 + ph + x * 0.7) * smooth(0, 0.3, t + side);
  };
  /** How far out the rock stands at a height, whichever step it is of. */
  const face = (y: number, z: number) => { let x = -99; for (let k = n - 1; k >= 0 && (Y[k] >= y - 1e-6 || k === n - 1); k--) x = Math.max(x, edge(k, z) + 0.12 * (Y[k] - y)); return x + bed(y); };
  /** Boulders: middle, half as long, broad and high, how each is turned: along the ledges, on the shoulders and strewn round its foot, half in the ground. None in the water's way but small ones. */
  const tors: number[][] = [], dry = (z: number, y: number, r: number) => T.every((t) => { const [c, q] = goes(t, clamp(y, 0, H)); return Math.abs(z - c) > q * 0.55 + r; });
  for (let i = 0, k = 0; k < 90 && i < 20; k++) {
    const e = i % 2, s = e ? 1 : -1, strewn = i >= 9, z = s * (strewn ? shy[e] * w + outer[e] * r_(R, 0.15, 1.02) : R() * (shy[e] * w + 0.35 * outer[e])), x = strewn ? lerp(edge(0, clamp(z, -w, w)) + 1.5, edge(n - 1, clamp(z, -w, w)) - 0.75 * behind, R()) : lerp(edge(0, z), edge(n - 1, z) - 2.5, R()), a = r_(R, 0.6, 1.7) * (strewn ? 0.85 : 1), b = a * r_(R, 0.6, 0.95), h = a * r_(R, 0.55, 0.9), q = R() * TAU;
    let lev = 0; for (let j = 0; j < n; j++) if (x < edge(j, z)) lev = Y[j]; const y = Math.max(0, Math.min(lev, cap(x, z))); if (!dry(z, y, a + 0.35)) continue; tors.push([x, y + h * r_(R, 0.15, 0.5), z, a, b, h, Math.cos(q), Math.sin(q), r_(R, -0.25, 0.25)]), i++;
  }
  // and those it comes out from between, up there
  for (const t of T) { const z = goes(t, H)[0], x = edge(n - 1, z) - 4.5; for (let i = 0; i < 3; i++) { const e = i - 1 + r_(R, -0.25, 0.25), a = r_(R, 0.7, 1.5) * (i === 1 ? 1.15 : 0.9), q = R() * TAU; tors.push([x + 0.9 * e * e - 0.5 * a, H + a * r_(R, 0.1, 0.4), z + e * (t.w * 0.55 + 0.7), a, a * r_(R, 0.65, 0.95), a * r_(R, 0.6, 0.95), Math.cos(q), Math.sin(q), r_(R, -0.25, 0.25)]); } }
  return { face, tors, cap, outer, behind, shy, n, H, w, Y, X, mid, deep, edge, bed, T, goes, log, ph, R };
}
export const fallFoot = (seed: number, P: Params = {}) => { const S = fallPlan(seed, P), front = Math.max(...steps(-S.w * 0.8, S.w * 0.8, 16).map((z) => S.edge(0, z))); return { r: Math.max(...[0, 1].map((e) => S.shy[e] * S.w + 0.72 * S.outer[e]), S.deep / 2 + 0.75 * S.behind), h: S.H + 1, front, wet: S.T.map((t) => { const [z, w] = S.goes(t, 0); return [S.edge(0, z) + 1, z, w] as V3; }) }; };

const fallsteps: Model = (seed, P) => {
  const Y = yard(seed, P), D = Y.detail, m = Y.m, S = fallPlan(seed, P), { n, H, w, mid, ph, R } = S, turned = num(P.turned, 1);
  const rough = (x: number, y: number, z: number) => { const b = S.bed(y + 0.2 * Math.sin(z * 0.3 + ph)); let d = 99; for (let k = 0; k < n; k++) d = Math.min(d, Math.max(y - S.Y[k], x - S.edge(k, z) - b - 0.12 * (S.Y[k] - y))); if (x > S.edge(0, z) - 1) d = Math.max(d, x - S.edge(0, z) - b); d = Math.max(d, 0.8 * (y - S.cap(x, z)));
      for (const [cx, cy, cz, a, b, h, c, s, tip] of S.tors) { const dx = x - cx, dz = z - cz; if (dx * dx + dz * dz > 9) continue; const u = dx * c + dz * s, v = dz * c - dx * s, q = y - cy + tip * u, l = Math.hypot(Math.abs(u / a) ** 1.6, Math.abs(v / b) ** 1.6, Math.abs(q / h) ** 1.6) ** 0.625; d = join(d, (l - 1) * Math.min(a, b, h), 0.12); } return d; },
    f: Field = (p) => { const [x, y, z] = p, d = rough(x, y, z); return Math.abs(d) > 1.2 ? d : d + (1 - 0.6 * wet(p)) * (0.3 * chips([x / 1.4, y / 1, z / 1.6], seed % 89) + 0.24 * drift([x / 3, y / 3, z / 3], ph)); };
  const zs = [0, 1].map((e) => S.shy[e] * w + S.outer[e] + 1.5), lo: V3 = [Math.min(...steps(-w, w, 20).map((z) => S.edge(n - 1, z))) - S.behind - 2.5, -1.4, -zs[0]], hi: V3 = [Math.max(...steps(-zs[0], zs[1], 30).map((z) => S.edge(0, z))) + 2.6, H + 4, zs[1]];
  /** How wet it is there: under a thread, or right beside it. */
  const wet = (p: V3) => S.T.reduce((a, t) => { const [z, q] = S.goes(t, clamp(p[1], 0, H)); return Math.max(a, smooth(q * 0.5 + 1.2, q * 0.5, Math.abs(p[2] - z))); }, 0) * smooth(S.X[n - 1] + mid - 4.6, S.X[n - 1] + mid - 3.4, p[0]);
  const gold = turned > 0.4 ? [hex("#a8742a"), hex("#c98f35")] : [hex("#6d7434"), hex("#8b8c42")], red = turned > 0.4 ? hex("#a8462a") : hex("#6b6a38");
  carve(m, f, lo, hi, [2500, 10300, 28000][D], {
    soft: [0.3, 0.45, 0.5][D], play: 0.02, shut: 0.9, dim: 0.5, rough: ([x, y, z]) => rough(x, y, z),
    look: (p, q, _t, open) => {
      // (its colors change with the place, broadly, and never from one corner to the next. On what is level: moss by the water, further out dry grass and what the maples have let fall)
      const h = wet(p), e = 0.5 + 0.5 * drift([p[0] / 2.6, p[1] / 1.6, p[2] / 2.6], ph), up = smooth(0.5, 0.88, q[1]), far = smooth(1.5, 5, Math.min(...S.T.map((t) => Math.abs(S.goes(t, clamp(p[1], 0, H))[0] - p[2]) - t.w / 2))),
        stone = tone(ramp(SLATE, clamp(0.4 + 0.8 * S.bed(p[1]) + 0.35 * (e - 0.5) + 0.3 * up)), 0.72 + 0.28 * open), over = clamp(up * 1.05 + 0.5 * drift([p[0] / 3, p[1] / 2.2, p[2] / 3], 4) - 0.16) * (1 - h), leaves = smooth(0.52, 0.7, 0.5 + 0.5 * drift([p[0] / 1.9, 3, p[2] / 1.9], ph + 5));
      return mix(tone(stone, 1 - 0.45 * h), mix(ramp(MOSS, 0.2 + 0.6 * e), mix(mix(gold[0], gold[1], e), red, 0.8 * leaves), far), 0.9 * smooth(0.35, 0.75, over));
    },
  });
  // ---- The water. On each step it stands, dark over its bed, white where it has just come down; over the edge it goes like glass and breaks; and it foams out into the lake
  const runs: Sheet[] = [], cols = [2, 4, 8][D], W = yard(seed, P), bedded = [hex("#16302f"), hex("#2f4a3a")], foam = hex("#eef3f1");
  for (const t of S.T) for (let k = n - 1; k >= 0; k--) {
    const y = S.Y[k], low = k ? S.Y[k - 1] : -0.2, rows = [2, 5, 9][D], falls = [2, 5, 9][D], across = (yy: number, u: number, more = 0) => { const [z, q] = S.goes(t, yy); return z + (u - 0.5) * (q + more); },
      lip = (z: number, _y: number) => S.face(y - 0.05, z), from = (z: number) => (k === n - 1 ? S.edge(k, z) - 4.2 : S.face(y + 0.15, z) - 0.1), level = y + 0.2;
    // (what stands: as broad as the hollow it has; at its edges it goes under the stones)
    const V = Array.from({ length: rows + 1 }, (_, j) => Array.from({ length: cols + 3 }, (_, i) => { const u = i / (cols + 2), z = across(y, u, 1.1), x = lerp(from(z), lip(z, y) + 0.06, j / rows), edgy = Math.abs(u - 0.5) * 2, fresh = k === n - 1 ? 0 : smooth(1.5, 0.15, x - from(z) + 0.7 * (h1(i * 3.7 + j * 1.9 + k * 5) - 0.5) + 0.9 * edgy ** 2), quick = 0.55 * smooth(0.7, 1, j / rows) * (0.4 + 0.6 * h1(i * 2.3 + k * 7)); return W.m.v([x, level - 0.05 * edgy ** 3 - 0.03 * (j / rows), z], mix(mix(bedded[0], bedded[1], edgy ** 2), foam, clamp(0.92 * fresh + 0.3 * quick)), UP, 0, 1); }));
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols + 2; i++) W.m.quad(V[j][i], V[j][i + 1], V[j + 1][i + 1], V[j + 1][i]);
    const drop = y - low;
    runs.push({ wide: t.w * 0.8, to: [1, 0.4, 0], far: (q) => 0.02 + 0.6 * q ** 1.6, p: Array.from({ length: falls + 1 }, (_, j) => { const q = j / falls, yy = y + 0.18 - (drop - 0.06) * q ** 1.5; return Array.from({ length: cols + 1 }, (_, i): V3 => { const z = across(yy, i / cols); return [Math.max(lip(across(y, i / cols), y) + 0.12 + (0.45 + 0.1 * drop) * q ** 0.5, S.face(Math.max(low + 0.1, Math.min(y - 0.05, yy)), z) + (j ? 0.42 : 0.14)) + 0.06 * Math.sin(i * 2.3 + j * 1.1 + k), yy, z]; }); }) });
    // (and out into the lake: foam that spreads and comes apart)
    if (!k) runs.push({ wide: t.w * 1.6, to: [0, 1, 0], far: (q) => 0.5 + 0.5 * q, p: Array.from({ length: 5 }, (_, j) => Array.from({ length: cols + 1 }, (_, i): V3 => { const z = across(0, i / cols, 0.5 + 0.9 * j); return [S.face(0, z) + 0.3 + 0.75 * j * (1 - 0.3 * ((i / cols) * 2 - 1) ** 2), 0.06 - 0.012 * j, z]; })) });
  }
  // small stones in its way
  for (let i = 0; i < [4, 14, 30][D]; i++) { const t = S.T[i % S.T.length], k = Math.floor(h1(i * 3.1 + ph) * n), [c, q] = S.goes(t, S.Y[k]), z = c + (h1(i * 5.3 + ph) - 0.5) * (q + 1.4), s = 0.16 + 0.34 * h1(i * 7.7 + ph) ** 2, x = lerp(S.edge(k, z) - 0.3, k < n - 1 ? S.face(S.Y[k] + 0.15, z) + 0.9 : S.edge(k, z) - 2.6, h1(i * 9.1 + ph)); chunk(m, [x, S.Y[k] + 0.16, z], [s * 1.2, s * 0.8, s], i * 7 + ph, mix(SLATE[i % 2], MOSS[1], 0.35 * h1(i * 3)), D < 2); }
  // a trunk that came down with a flood and stayed
  if (S.log) { const k = Math.min(n - 1, 1 + Math.floor(R() * (n - 1))), z = S.goes(S.T[0], S.Y[k])[0], a: V3 = [S.edge(k, z - 3) - 0.8, S.Y[k] + 0.6, z - r_(R, 2.4, 3.6)], b: V3 = [S.edge(k - 1, z + 3) + 0.2, S.Y[k - 1] + 0.35, z + r_(R, 2.4, 3.6)], g = r_(R, 0.2, 0.34), c = (q: V3): V3 => mix(BARK[1], q[1] > lerp(a[1], b[1], clamp((q[2] - a[2]) / (b[2] - a[2]))) ? MOSS[1] : BARK[0], 0.55); const ps = steps(0, 1, [2, 4, 8][D]).map((t): V3 => along(mix(a, b, t), UP, 0.25 * Math.sin(t * 3.1))); tube(m, { p: ps, r: ps.map((_, i) => g * (1 - 0.4 * (i / (ps.length - 1)))), w: ps.map(() => 0) }, [5, 7, 10][D], (_i, _k, q) => c(q), { capColour: CUT }); for (let i = 0; i < [1, 4, 7][D]; i++) { const t = 0.2 + 0.7 * h1(i * 2.3 + ph), q = along(mix(a, b, t), UP, 0.25 * Math.sin(t * 3.1)); stick(Y, q, along(q, norm([h1(i) - 0.3, 0.5 + h1(i + 3), h1(i + 5) - 0.5]), 0.5 + 0.9 * h1(i + 7)), 0.07, 0.03, BARK[1], { cut: CUT }); } }
  // the wood grows right out of it: maples and a few birches on the ledges on both sides and behind, turned as far as `turned`, unlike in height
  const wood = Math.round(num(P.trees, 8 + R() * 4)), stand: [number, number][] = []; for (let i = 0; i < wood * 5 && stand.length < wood; i++) {
    const e = i % 2, s = e ? 1 : -1, high = i % 3 !== 2, z = s * (high ? r_(R, 0.3, 1.1) * (S.shy[e] * w + 1.5) : S.shy[e] * w + S.outer[e] * r_(R, 0.15, 0.95)), z0 = clamp(z, -w, w), x = high ? S.edge(n - 1, z0) - r_(R, 2.6, 0.75 * S.behind) : lerp(S.edge(n - 1, z0) - 3, S.edge(0, z0) - 1.5, R()), y = Math.max(0, S.cap(x, z)); if (S.T.some((t) => Math.abs(S.goes(t, y)[0] - z) < t.w * 0.55 + 1.6 && x > S.edge(n - 1, z0) - 5) || stand.some(([a, b]) => Math.hypot(a - x, b - z) < 3)) continue;
    let lev = y; if (!high) for (let j = 0; j < n; j++) if (x < S.edge(j, z)) lev = S.Y[j]; const maple = h1(i * 3.7 + ph) < 0.78, h = high ? r_(R, 6, 10.5) : r_(R, 3.6, 7.5); stand.push([x, z]); into(Y, [PAINTED[maple ? "maple" : "birch"](seed * 9 + i, { h, detail: Math.min(D, 1), season: turned })].flat(), (p) => [p[0] + x, p[1] + Math.min(y, lev) - 0.3, p[2] + z]);
  }
  // grass and ferns out of every crack, gold further out, green by the water
  const near: V3[] = [], out: V3[] = []; for (let i = 0; i < [0, 150, 420][D]; i++) { const z = (h1(i * 2.9 + ph) * 2 - 1) * (w + 0.8 * Math.max(...S.outer)), z0 = clamp(z, -w, w), x = lerp(S.edge(0, z0) - 0.3, S.edge(n - 1, z0) - 0.8 * S.behind, h1(i * 1.7 + ph)); let lev = 0; for (let j = 0; j < n; j++) if (x < S.edge(j, z) - 0.15) lev = S.Y[j]; const y = Math.min(lev, S.cap(x, z)); if (y < -0.1) continue; const p: V3 = [x, y, z]; if (wet(p) > 0.05) continue; if (Math.abs(rough(x, y, z)) > 0.35) continue; (Math.min(...S.T.map((t) => Math.abs(S.goes(t, y)[0] - z) - t.w / 2)) < 2.6 ? near : out).push([x, y - 0.12, z]); }
  tufts(Y, near, 0.42); tufts(Y, out, 0.55, turned > 0.4 ? [hex("#8a5f22"), hex("#c08a30"), hex("#dcae52")] : undefined);
  return [...built(Y, [0, 0], 2), ...built(W, [0, 0], 0).map((q) => ({ ...q, kind: "pool" as const })), running(runs)].filter((q) => q.positions.length);
};

// ------------------------------------------------------------ what the beavers build
/** Sticks laid over a shape: `on(u, v)` a place on it and which way is out there; `way` how a stick lies there. */
function laid(Y: Yard, n: number, on: (i: number) => { p: V3; n: V3; way: V3 }, long: [number, number], thick: [number, number], leafy = 0) {
  for (let i = 0; i < n; i++) {
    const { p, n: o, way } = on(i), l = lerp(long[0], long[1], h1(i * 3.1 + Y.ph) ** 1.6), r = lerp(thick[0], thick[1], h1(i * 5.7 + Y.ph) ** 2), t = 0.35 + 0.3 * h1(i * 7.3), d = norm(along(way, o, 0.2 * (h1(i * 9.1) - 0.45))), a = along(along(p, o, r * 0.8), d, -l * t), b = along(along(p, o, r * 0.8), d, l * (1 - t)), c = h1(i * 2.3 + Y.ph) < 0.55 ? ramp(PEELED, h1(i * 4.9)) : ramp(BARK, h1(i * 4.9));
    stick(Y, a, b, r, r * 0.6, c, { sides: Y.detail === 2 ? 5 : 3, cut: CUT });
    if (leafy && h1(i * 11.3) < leafy) for (let k = 0; k < [1, 3, 6][Y.detail]; k++) { const q = mix(a, b, 0.6 + 0.4 * h1(i + k * 3)), e = azel(h1(i * 3 + k) * TAU, 0.3); dab(Y.leaf, q, along(q, e, 0.34), cross(e, UP), 0.12, norm(along(UP, e, 0.4)), hex("#7c6a2c"), h1(k + i) < 0.5 ? hex("#b0602c") : hex("#8d8a3c"), 0, 0.4); }
  }
}
/** The house: a heap of sticks and mud, on its own in the shallows, with a raft of leafy boughs beside it for the winter. `r`: half across; `green`: grown over. */
const beaverlodge: Model = (seed, P) => {
  const Y = yard(seed, P), D = Y.detail, R = rng(Math.floor(seed) * 2711 + 5), r = num(P.r, r_(R, 2.7, 5.4)), h = num(P.h, r * r_(R, 0.42, 0.56)), green = num(P.green, R() ** 1.5), ph = Y.ph, two = R() < 0.35, long = r_(R, 0.85, 1.35);
  const out = (a: number, t: number) => { const e = r * (1 + 0.1 * Math.sin(2 * a + ph) + 0.07 * Math.sin(5 * a + ph * 2)) * Math.cos(t * 1.5) ** 0.8, y = h * Math.sin(t * 1.5) * (1 + (two ? 0.25 * Math.cos(a + ph) : 0)); return [Math.cos(a) * e * long, y - 0.25, Math.sin(a) * e / long ** 0.5] as V3; };
  const us = steps(0, 1, [10, 18, 34][D]), vs = steps(-0.35, 1, [4, 7, 12][D]), at = (u: number, v: number): V3 => { const t = clamp(v, -0.35, 1), p = out(u * TAU, Math.max(0, t)), k = t < 0 ? 1 - t * 0.7 : 1; return [p[0] * k, t < 0 ? -0.25 + t * 5 : p[1] + 0.07 * Math.sin(u * 40 + t * 13), p[2] * k]; };
  sheet(Y.m, us, vs, at, (u, v) => norm([Math.cos(u * TAU), 0.3 + 1.4 * v, Math.sin(u * TAU)]), (p, u, v) => mix(tone(ramp(colours("#3d342b", "#5b4d3e", "#74654f"), 0.5 + 0.5 * Math.sin(u * 61 + v * 17 + ph)), 0.7), MOSS[1], green * 0.6 * smooth(0.4, 0.9, v)), {});
  const on = (i: number) => { const a = h1(i * 1.618 + ph) * TAU, t = 0.02 + 0.93 * h1(i * 2.71 + ph) ** 1.25, p = out(a, t), e = 0.02, n0 = norm(cross(sub(out(a, Math.min(1, t + e)), p), sub(out(a + e, t), p))), n = n0[1] < 0 ? mul(n0, -1) : n0, down = norm(sub(out(a, Math.max(0, t - 0.05)), out(a, t + 0.03))), side = norm(cross(n, down)), w = (h1(i * 3.77) - 0.5) * 2.6; return { p, n, way: norm(add(mul(down, Math.cos(w)), mul(side, Math.sin(w)))) }; };
  laid(Y, [70, 190, 420][D], on, [0.7, 2.6 + r * 0.25], [0.022, 0.085].map((q) => q * [2.1, 1.35, 1][D]) as [number, number]);
  // the raft of boughs
  const b0 = r_(R, -0.9, 0.9), c: V3 = [Math.cos(b0) * r * long * 1.35, 0, Math.sin(b0) * r * 1.4]; laid(Y, [10, 26, 60][D], (i) => { const a = h1(i * 5.1 + ph) * TAU, d = r * 0.42 * Math.sqrt(h1(i * 3.3 + ph)), w = b0 + 1.57 + 1.2 * (h1(i * 7.7) - 0.5); return { p: [c[0] + Math.cos(a) * d, 0.02 + 0.16 * h1(i * 1.9), c[2] + Math.sin(a) * d], n: UP, way: [Math.cos(w), 0.06, Math.sin(w)] }; }, [0.9, 2.6], [0.018 * [2, 1.3, 1][D], 0.05], 0.8);
  if (green > 0.3) tufts(Y, Array.from({ length: [0, 10, 26][D] }, (_, i) => { const p = out(h1(i * 3.9 + ph) * TAU, 0.45 + 0.5 * h1(i * 1.3)); return [p[0], p[1], p[2]] as V3; }), 0.4);
  return built(Y, [0, 0], 1);
};
/** The measures of a dam: it lies along z, bowed toward the water it holds (−x), which stands `level` m above that on its other side. */
export function damPlan(seed: number, P: Params = {}) { const R = rng(Math.floor(seed) * 3917 + 11), long = num(P.long, r_(R, 12, 36)), h = num(P.h, r_(R, 0.9, 1.8)), bend = num(P.bend, r_(R, 0.03, 0.16)) * long, ph = R() * 30, line = (u: number): V3 => [-bend * (1 - (2 * u - 1) ** 2) + 0.6 * Math.sin(u * long * 0.35 + ph), h * (1 + 0.07 * Math.sin(u * long * 0.8 + ph) + 0.05 * Math.sin(u * long * 2.1)) * (1 - 0.35 * (2 * u - 1) ** 8), (u - 0.5) * long]; return { long, h, bend, line, level: h * 0.86, ph, R }; }
const beaverdam: Model = (seed, P) => {
  const Y = yard(seed, P), D = Y.detail, S = damPlan(seed, P), { long, h, line, ph } = S, us = steps(0, 1, [8, 18, 40][D]), prof: [number, number][] = [[-1.7, -0.6], [-0.75, 0.62], [-0.3, 0.95], [0.12, 1], [0.7, 0.62], [1.5, -0.05], [1.7, -0.7]];
  sheet(Y.m, us, steps(0, 6, 6), (u, v) => { const c = clamp(u), p = line(c), [x, y] = prof[clamp(Math.round(v), 0, 6)]; return [p[0] + x * h * 1.05, y * p[1] + 0.04 * Math.sin(u * 90 + v * 5), p[2] + (u - c) * long]; }, (_u, v) => norm([v < 3 ? -1 : 1, 1, 0]), (p, u, v) => tone(ramp(colours("#3a3128", "#574a3b", "#6f614c"), 0.5 + 0.4 * Math.sin(u * 47 + v * 3)), v > 3 ? 0.62 : 0.9), {});
  // most of its sticks lean on its lower side, their thick ends down the stream; the rest lie along it
  laid(Y, [60, 190, 460][D], (i) => { const u = h1(i * 1.618 + ph), p = line(u), low = h1(i * 2.7 + ph), lean = i % 3 !== 0; if (lean) { const x = lerp(0, 1.45, low), y = lerp(1, 0.02, low ** 0.9); return { p: [p[0] + x * h * 1.05, y * p[1], p[2]], n: norm([0.75, 0.8, 0]), way: norm([1, -0.75, 0.9 * (h1(i * 5.9) - 0.5)]) }; } return { p: [p[0] + r2(i) * h * 0.4, p[1] * (0.97 - 0.12 * Math.abs(r2(i))), p[2]], n: UP, way: norm([0.5 * (h1(i * 5.9) - 0.5), 0.05, 1]) }; }, [0.8, 2.7], [0.022, 0.09].map((q) => q * [2.1, 1.35, 1][D]) as [number, number]);
  const runs: Sheet[] = []; /* (it finds its way through between the sticks in many places, here a thread and there a band, some from the brim and some from farther down) */ for (let k = 0, n = [3, 7, 9][D]; k < n; k++) { const u = clamp(0.12 + (0.76 * (k + 0.8 * h1(k * 3.7 + ph))) / n), p = line(u), w = 0.12 + 0.75 * h1(k * 1.9 + ph) ** 2.2, t0 = k % 3 ? 0.5 * h1(k * 5.3 + ph) : 0; runs.push({ wide: w * 1.6, to: [0.8, 0.6, 0], far: (q) => 0.06 + 0.4 * q, p: steps(t0, 1, [2, 4, 7][D]).map((t) => steps(-0.5, 0.5, [2, 3, 5][D]).map((e): V3 => [p[0] + h * lerp(-0.3, 1.75, t), lerp(p[1] * 1.0, -0.05, t ** 1.25) + 0.05 + 0.05 * Math.sin(t * 9 + k), p[2] + e * w * (0.6 + 0.9 * t) + 0.12 * Math.sin(t * 6 + k * 2.1)])) }); }
  return [...built(Y, [0, 0], 1), running(runs)];
};
const r2 = (i: number) => h1(i * 8.7) * 2 - 1;
/** A tree they are at: gnawed to an hourglass and still standing for a while, or down, with its stump and the pale chips about it. `r`: how thick (m). */
const gnawedtree: Model = (seed, P) => {
  const Y = yard(seed, P), D = Y.detail, R = rng(Math.floor(seed) * 991 + 3), r = num(P.r, r_(R, 0.13, 0.3)), h = r_(R, 0.35, 0.6), ph = Y.ph, yaw = R() * TAU, birch = R() < 0.5, bark = birch ? colours("#8f8a80", "#bdb7aa", "#d6d0c2") : BARK, c = (q: V3) => (birch && Math.sin(q[1] * 23 + q[0] * 9 + q[2] * 7 + ph) > 0.82 ? hex("#3b3632") : ramp(bark, 0.5 + 0.4 * Math.sin(q[1] * 5 + ph))), n = [4, 6, 9][D];
  const cone = (at: V3, d: V3, l: number, r0: number, r1: number) => { const k = [2, 3, 5][D], ps = steps(0, 1, k); tube(Y.m, { p: ps.map((t) => along(at, d, l * t)), r: ps.map((t) => lerp(r0, r1, t ** 0.7)), w: ps.map(() => 0) }, n, (i, k) => tone(CUT, 0.84 + 0.22 * h1(i * 7.3 + k * 3.1)), { capColour: tone(CUT, 1.05) }); };
  const flare = steps(0, 1, 3); tube(Y.m, { p: flare.map((t): V3 => [0, -0.3 + (h + 0.3) * t, 0]), r: flare.map((t) => r * (1.35 - 0.35 * t)), w: flare.map(() => 0) }, n, (_i, _k, q) => c(q)); cone([0, h, 0], UP, r * 1.3, r, r * 0.22);
  const L = r * r_(R, 34, 46), d: V3 = norm([Math.cos(yaw), 0.02, Math.sin(yaw)]), root: V3 = [d[0] * 0.5, r * 1.05, d[2] * 0.5], ps = steps(0, 1, [4, 6, 10][D]).map((t): V3 => along(along(root, d, r * 1.4 + L * t), UP, 0.35 * t * t + r * 0.3 * Math.sin(t * 5)));
  cone(along(root, d, r * 1.45), mul(d, -1), r * 1.3, r * 0.98, r * 0.2); tube(Y.m, { p: ps, r: ps.map((_, i) => r * (1 - 0.86 * (i / (ps.length - 1)))), w: ps.map(() => 0) }, n, (_i, _k, q) => c(q));
  for (let i = 0; i < [6, 14, 30][D]; i++) { const t = 0.4 + 0.58 * h1(i * 1.7 + ph), k = t * (ps.length - 1), j = Math.min(ps.length - 2, Math.floor(k)), q = mix(ps[j], ps[j + 1], k - j), s = i % 2 ? 1 : -1, sd = norm(cross(d, UP)), e = norm(add(add(mul(d, 0.8), mul(sd, s * (0.5 + h1(i)))), [0, 0.1 + 0.8 * h1(i * 3.1), 0])), l = L * 0.2 * (1.2 - t) * (0.6 + h1(i + 9)) + 0.4; const b = along(q, e, l); b[1] = Math.max(0.05, b[1]); stick(Y, q, b, r * 0.24 * (1.2 - t), 0.008, c(q)); if (h1(i * 5.3 + ph) < 0.6) for (let g = 0; g < [2, 5, 9][D]; g++) { const v = mix(q, b, 0.4 + 0.6 * h1(g + i)), a = azel(h1(g * 3 + i) * TAU, 0.4); dab(Y.leaf, v, along(v, a, 0.24), cross(a, UP), 0.1, norm(along(UP, a, 0.4)), hex("#8a5a28"), h1(g + i * 3) < 0.5 ? hex("#b9702e") : hex("#a8923e"), 0, 0.4); } }
  for (let i = 0; i < [0, 16, 48][D]; i++) { const a = h1(i * 2.3 + ph) * TAU, q = r * (1.3 + 3 * h1(i * 4.1) ** 2); chunk(Y.m, [Math.cos(a) * q, 0.02, Math.sin(a) * q], [0.05, 0.012, 0.03], i, tone(CUT, 0.85 + 0.25 * h1(i)), true); }
  return built(Y, [0, 0], 0.4);
};

/** Triangles, far, middle and near. */
export const MAPLE_BUDGET: Record<string, number[]> = { fallsteps: [5000, 27000, 54000], beaverlodge: [760, 2200, 9000], beaverdam: [640, 1900, 7800], gnawedtree: [190, 600, 1700] };
export const MAPLE: Record<string, Model> = { fallsteps, beaverlodge, beaverdam, gnawedtree };

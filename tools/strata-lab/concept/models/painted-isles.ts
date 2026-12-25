// What hangs beneath a floating island: from the line where the land on its top ends (isle.ts) down. Broken out of a wall of level beds, and the beds still run through all of it at one height.
import { Mesh, add, clamp, hex, lerp, mix, norm, rng, smooth, tone, tube, type V3 } from "./mesh";
import { facet, h1, mottle, r_ } from "./painted-kit";
import { carve, layers } from "./painted-towers";
import { isle, isleOf } from "./isle";
import type { Model } from "./types";

const TAU = Math.PI * 2;
/** One tongue of rock: where under the island (shares of half its breadth, along its long side and across), how thick, how far down it goes (share of the whole), how much flatter one way. */
interface Tongue { at: [number, number]; r: number; to: number; flat?: number; straight?: boolean; /** It goes on in splinters. */ stump?: boolean; /** Where it comes out of what it hangs from (share of the whole). */ from?: number }
const TONGUES: Tongue[][] = [
  // a slab broken off level, its tongues all of other lengths, the longest off to one side
  [{ at: [0.52, 0.08], r: 0.5, to: 1 }, { at: [-0.12, -0.2], r: 0.44, to: 0.5 }, { at: [-0.72, 0.1], r: 0.42, to: 0.7 }, { at: [0.08, 0.42], r: 0.3, to: 0.33 }, { at: [1, -0.12], r: 0.24, to: 0.44 }],
  // a keel, deepest toward one end
  [{ at: [0.98, 0.02], r: 0.34, to: 0.26, flat: 0.8 }, { at: [0.52, -0.04], r: 0.44, to: 0.45, flat: 0.72 }, { at: [0, 0.03], r: 0.5, to: 0.7, flat: 0.7 }, { at: [-0.5, 0], r: 0.5, to: 1, flat: 0.72 }, { at: [-1, -0.05], r: 0.3, to: 0.52, flat: 0.85 }],
  // two masses that hold together only at the top: one hangs far deeper
  [{ at: [-0.66, 0], r: 0.52, to: 1 }, { at: [-1, 0.2], r: 0.3, to: 0.62 }, { at: [-0.5, -0.38], r: 0.26, to: 0.4 }, { at: [0.74, 0.02], r: 0.46, to: 0.56 }, { at: [1.05, -0.14], r: 0.26, to: 0.3 }, { at: [0.3, -0.1], r: 0.3, to: 0.38 }],
  // a tall narrow block, straight for two thirds, broken off slantwise
  [{ at: [-0.04, 0], r: 0.86, to: 1, straight: true }, { at: [0.6, 0.34], r: 0.34, to: 0.55, straight: true }, { at: [-0.62, -0.36], r: 0.32, to: 0.38 }],
];
const HANGS = [[0, 1.5], [0.12, 1.18], [0.35, 1.03], [0.62, 0.88], [0.8, 0.66], [0.92, 0.46], [1.1, 0.2], [1.4, 0.1]], STUMP = [[0, 1.5], [0.15, 1.16], [0.5, 1.02], [0.85, 0.86], [1, 0.72], [1.3, 0.4], [1.6, 0.2]], SPLINTER = [[0, 1.1], [0.5, 1], [0.75, 0.78], [0.92, 0.5], [1.1, 0.25], [1.4, 0.1]], BLOCK = [[0, 1.12], [0.1, 1.02], [0.66, 0.95], [0.82, 0.7], [0.95, 0.46], [1.1, 0.2], [1.4, 0.1]],
  line = (ps: number[][], t: number) => { for (let i = 1; i < ps.length; i++) if (t <= ps[i][0]) return lerp(ps[i - 1][1], ps[i][1], clamp((t - ps[i - 1][0]) / (ps[i][0] - ps[i - 1][0]))); return ps[ps.length - 1][1]; };
/** The beds of the great wall they were broken out of, a little greyer. */
const BEDS = ["#c39a86", "#b0857a", "#d0ad97", "#a27a73", "#c7a28b", "#b39489", "#d6bba0"].map(hex), DARK = hex("#7d5b54"), STREAK = hex("#6d5652"), MOSS = hex("#66794a"), SHADE = hex("#8f7f9a"), ROOT = hex("#6e5443"), WATER = hex("#e6eff0"), WET = hex("#5d5a58");

const islebody: Model = (seed, P) => {
  const detail = clamp(Math.round(Number(P.detail ?? 2)), 0, 2), kind = ((Math.floor(seed) % 4) + 4) % 4, list = (v: unknown) => String(v ?? "").split(",").filter(Boolean).map(Number), own = list(P.rim),
    // (its edge may be handed over: `rim` and `high`, numbers with commas between; then its breadth is theirs)
    size = own.length > 7 ? 2 * Math.sqrt(own.reduce((t, r) => t + r * r, 0) / own.length) : Number(P.size ?? [200, 170, 220, 90][kind]), I = own.length > 7 ? isleOf(seed, own, list(P.high)) : isle(seed, size), D = Number(P.deep ?? I.deep), u = size / 200, ph = seed * 2.3 + 0.9,
    R = rng(Math.floor(seed) * 3301 + 17), m = new Mesh("solid", true), turf = P.turf ? hex(String(P.turf)) : MOSS, C = Math.cos(I.turn), S = Math.sin(I.turn),
    // (the edge at 360 angles: it is asked often here)
    E = Array.from({ length: 361 }, (_, i) => I.rim((i / 360) * TAU)), rim = (a: number) => { const x = ((((a / TAU) % 1) + 1) % 1) * 360, i = Math.floor(x); return lerp(E[i], E[i + 1], x - i); },
    dark = -r_(R, 0.2, 0.3) * D, beds = layers(R, -D, -0.02 * size, D / [7, 14.5, 14.5][detail], (y, i) => (Math.abs(y - dark) < 0.025 * D ? (detail ? DARK : mix(DARK, BEDS[0], 0.6)) : mix(BEDS[Math.floor(h1(i * 3.7 + ph) * BEDS.length)], BEDS[Math.floor(h1(Math.floor(y / (0.13 * D)) * 5.1 + ph) * BEDS.length)], 0.5))),
    // where the spring leaves the rock
    spout = I.turn + [2.2, 1.35, 5.4, 3.9][kind] + 0.3 * (R() - 0.5),
    skin = (p: V3, own: V3, up: number): V3 => {
      const a = Math.atan2(p[2], p[0]), y = p[1] / D, d = Math.atan2(Math.sin(a - spout), Math.cos(a - spout)) * Math.hypot(p[0], p[2]),
        streak = smooth(0.4, 0.95, 0.5 + 0.5 * Math.sin(a * 23 + 1.5 * Math.sin(y * 9 + ph)) * Math.sin(a * 11 + ph)) * smooth(-0.75, -0.05, y);
      let c = mix(own, STREAK, 0.3 * streak * (up > 0.5 ? 0 : 1));
      // moss where light and wet come: on what looks up, thick near the edge, none far down; and what hangs over the edge
      c = mix(c, turf, 0.8 * smooth(0.25, 0.7, up) * smooth(-0.5, -0.06, y) + 0.55 * smooth(-0.07, 0, (p[1] - I.high(a)) / size + 0.025 * Math.sin(a * 31 + ph) * Math.sin(a * 17)) * (up > -0.4 ? 1 : 0));
      c = mix(c, SHADE, 0.3 * smooth(-0.2, -0.9, up));
      c = mix(c, WET, 0.6 * smooth(5 * u, 1.5 * u, Math.abs(d)) * smooth(-0.42, -0.1, y));
      return tone(c, mottle(p, 9 * u, ph) * [kind === 3 ? 0.93 : 1.08, 1, 1][detail]);
    },
    open = (p: V3, up: number) => (up < -0.4 ? 0.66 : 0.94 - 0.12 * smooth(0, -D, p[1]));

  // ---- its edge and what the edge stands on: blocks between cracks, each broken off at a depth of its own; then in beneath to the middle
  const N = [60, 120, 120][detail], step = 120 / N, block: number[] = [];
  for (let k = 0, s = 0, left = 0; k < 120; k++) { if (left-- <= 0) (s += 1), (left = 3 + Math.floor(5 * h1(s * 5.7 + ph))); block.push(s); }
  const of = (k: number) => block[(k * step) % 120], thick = (s: number) => u * (1 + 6.5 * h1(s * 2.7 + ph) ** 1.6), lip = (s: number) => (h1(s * 3.1 + ph) < 0.3 ? 0.5 : r_(() => h1(s * 7.7 + ph), 1.1, 2)), down = (s: number) => size * (0.045 + 0.13 * h1(s * 4.9 + ph)),
    wall = beds.filter((b) => b.a > -0.2 * size).reverse(), rows: { p: V3[]; c: V3; i: number }[] = [],
    row = (c: V3, i: number, at: (a: number, s: number, k: number) => [number, number]) => rows.push({ c, i, p: Array.from({ length: N }, (_, k) => { const a = (k / N) * TAU, [r, y] = at(a, of(k), k); return [Math.cos(a) * r, y, Math.sin(a) * r]; }) });
  const cap = beds[beds.length - 1].c, off = (s: number, i: number) => u * (3 * (h1(i * 3.3 + s * 7.1 + ph) - 0.7) + 2 * (h1(i * 5.9 + ph) - 0.6) - 9 * h1(s * 9.7 + ph) ** 2),
    // how far in it has gone at a height: none down to where its block broke off, then in, in steps
    inn = (s: number, y: number) => { const d = down(s); return y > -d ? 0 : 0.07 + 0.36 * smooth(d, d + 0.08 * size, -y); };
  row(turf, 0, (a) => [I.rim(a) - 1.5, I.high(a) - 0.6]);
  row(turf, 0, (a, s) => [I.rim(a) + lip(s), I.high(a) - 0.3]);
  if (detail) row(cap, 0, (a, s) => [I.rim(a) + 0.85 * lip(s), I.high(a) - 0.3 - thick(s)]);
  if (detail) row(cap, 0, (a, s) => [I.rim(a) - u * (h1(s * 6.7 + ph) < 0.35 ? 0.2 : r_(() => h1(s * 2.1 + ph), 1.5, 8)), I.high(a) - 0.4 - thick(s)]);
  wall.forEach((b, i) => {
    const at = (y: number, tuck: number) => (a: number, s: number): [number, number] => [I.rim(a) * (1 - inn(s, y)) + off(s, i) - tuck, Math.min(y, I.high(a) - 0.6 * u - thick(s))];
    row(b.c, i + 1, at(b.b, 0.5 * u)); if (detail === 2) row(b.c, i + 1, at(b.a + 0.25 * (b.b - b.a), 0)); if (detail) row(b.c, i + 1, at(b.a + 0.01 * u, 0.8 * u));
  });
  const low = wall[wall.length - 1]?.a ?? -0.1 * size;
  for (const [q, y] of detail ? [[0.34, 0.9], [0.14, 0.82]] : [[0.25, 0.85]]) row(BEDS[1], 90, (a) => { const s = Math.floor(a * 1.9); return [I.rim(a) * q * (0.8 + 0.4 * h1(s * 1.7 + q)), low * (y + 0.3 * (h1(s * 8.1 + q * 9) - 0.5))]; });
  for (let j = 0; j + 1 < rows.length; j++) for (let k = 0; k < N; k++) {
    const A = rows[j], B = rows[j + 1], q = (k + 1) % N, ps = [A.p[k], A.p[q], B.p[q], B.p[k]], a = ((k + 0.5) / N) * TAU, rise = Math.abs(A.p[k][1] - B.p[k][1]), run = Math.hypot(A.p[k][0], A.p[k][2]) - Math.hypot(B.p[k][0], B.p[k][2]), out: V3 = j === 0 ? [0, 1, 0] : norm([Math.cos(a) * rise, -run, Math.sin(a) * rise]), light = 0.95 + 0.1 * h1(of(k) * 3.3 + A.i * 7.1 + ph);
    facet(m, ps, out, (p) => tone(skin(p, A.i === B.i ? A.c : B.c, out[1]), light), (p) => open(p, out[1]), 0.2);
  }
  const e = rows[rows.length - 1].p;
  for (let k = 0; k < N; k++) facet(m, [e[k], e[(k + 1) % N], [0, 0.8 * low, 0]], [0, -1, 0], (p) => skin(p, BEDS[1], -1), 0.6);

  // ---- the tongues
  // (the large ones break up below into splinters, one far longer than the others)
  const all: Tongue[] = TONGUES[kind].flatMap((t, n): Tongue[] => {
    if (t.r < 0.4) return [{ ...t }];
    const w = h1(n * 4.7 + ph) * TAU, put = (d: number, a: number): [number, number] => [t.at[0] + Math.cos(w + a) * d * t.r, t.at[1] + Math.sin(w + a) * d * t.r * (t.flat ?? 0.9)];
    return [{ ...t, to: t.to * (t.straight ? 0.72 : 0.66), stump: true }, { at: put(0.34, 0), r: t.r * 0.52, to: t.to, from: 0.42 * t.to }, { at: put(0.52, 2.4 + 0.6 * h1(n + ph)), r: t.r * 0.4, to: t.to * 0.82, from: 0.4 * t.to }, { at: put(0.6, 4.3 + 0.5 * h1(n * 2 + ph)), r: t.r * 0.3, to: t.to * 0.71, from: 0.4 * t.to }];
  });
  // (they were set for an edge of ours: beneath another edge each keeps its share of the way out to it)
  const ours = own.length > 7 ? isle(seed, size) : undefined, share = (t: Tongue) => { const a = Math.atan2(t.at[1], t.at[0]); return ours ? lerp(1, rim(a + I.turn) / ours.rim(a + ours.turn), smooth(0, 0.3, Math.hypot(...t.at))) : 1; };
  if (ours) for (const t of all) { const f = share(t); (t.at = [t.at[0] * f, t.at[1] * f]), (t.r *= clamp(f, 0.72, 1.1)); }
  all.forEach((t, n) => {
    const half = size / 2, x = t.at[0] * half, z = t.at[1] * half, ax = x * C - z * S, az = x * S + z * C, end = -D * t.to * (0.96 + 0.08 * h1(n * 3.9 + ph)), top = t.from ? -D * t.from : -0.045 * size, own = beds.filter((b) => b.b > end && b.a < top), slant = h1(n * 5.3 + ph) * TAU, th = I.turn + 0.7 * (h1(n * 2.9 + ph) - 0.5);
    own[0] = { ...own[0], a: Math.max(own[0].a, end) };
    if (own[0].b - own[0].a < 0.01 * D && own.length > 1) own.shift();
    const lean = [0.05 * half * Math.cos(slant), 0.05 * half * Math.sin(slant)], axis = (y: number): V3 => { const q = clamp(y / end) ** 1.4; return [ax + lean[0] * q, y, az + lean[1] * q]; },
      sides = Array.from({ length: 6 }, (_, i): [number, number] => [((i + 0.6 * (h1(i * 4.3 + n * 7 + ph) - 0.5)) / 6) * TAU, 0.9 + 0.22 * h1(i * 2.9 + n * 5 + ph)]);
    carve(m, detail, {
      beds: own, axis, seed: ph + n * 3.1, cracks: t.r > 0.4 ? 9 : t.from ? 5 : 7, sides: t.r > 0.4 ? [8, 18, 30] : t.from ? [5, 9, 16] : [6, 14, 22], ledge: 0.05, block: 0.06, rib: 0.26, ends: t.from ? 0.25 : 0.4, hang: true, skin, open,
      out: (a, y) => {
        const q = Math.max(0, t.from ? (y - top) / (end - top) : y / end), g = Math.max(0, q + 0.22 * q ** 3 * Math.cos(a - slant));
        let k = 0; for (const [w, d] of sides) { const c = Math.cos(a - w) / d; if (c > 0) k += c ** 12; }
        const c = Math.cos(a - th), s = Math.sin(a - th) / (t.flat ?? 0.92);
        let r = half * t.r * line(t.from ? SPLINTER : t.stump && !t.straight ? STUMP : t.straight ? BLOCK : HANGS, g) * k ** (-1 / 12) / Math.hypot(c, s);
        // never out past the edge above it
        const p = axis(y), far = (r: number) => { const X = p[0] + Math.cos(a) * r, Z = p[2] + Math.sin(a) * r; return Math.hypot(X, Z) - (ours ? 0.95 - 0.3 * Math.min(1, q) : 0.95) * rim(Math.atan2(Z, X)); };
        if (far(r) > 0) { let lo = 0, hi = r; for (let i = 0; i < 9; i++) { const c = (lo + hi) / 2; far(c) > 0 ? (hi = c) : (lo = c); } r = Math.max(lo, 0.06 * half); }
        return r;
      },
    });
  });

  // it settled askew when it broke out: its beds dip to one side (not the edge, which the land above keeps)
  const dip = [0.075 * Math.cos(ph * 2), 0.075 * Math.sin(ph * 2)];
  for (let i = 0; i < m.pos.length; i += 3) m.pos[i + 1] += (dip[0] * m.pos[i] + dip[1] * m.pos[i + 2]) * smooth(-0.035 * size, -0.12 * size, m.pos[i + 1]);

  // ---- roots over the edge, in a few places, and the spring
  if (detail) for (let g = 0; g < 4; g++) {
    const a0 = spout + 0.9 + g * 1.45 + 0.5 * h1(g * 3.3 + ph);
    for (let i = 0, n = detail === 2 ? 5 : 2; i < n; i++) {
      const a = a0 + (0.035 * (i - 2) + 0.02 * h1(i * 5 + g)) / Math.max(0.5, u), r = I.rim(a), y = I.high(a), l = u * (8 + 20 * h1(i * 7.3 + g * 3 + ph) ** 1.6), w = u * (0.35 + 0.35 * h1(i * 3.7 + g)), s = detail === 2 ? 7 : 3;
      const p = Array.from({ length: s + 1 }, (_, j): V3 => { const q = j / s, b = a + (0.02 * Math.sin(q * 5 + i * 2 + g) * q) / Math.max(0.5, u), o = j === 0 ? 0.6 : 2.2 + u * (0.3 + 1.6 * q * h1(i + g * 3)); return [Math.cos(b) * (r + o), y - 0.5 - w - l * q ** 1.25, Math.sin(b) * (r + o)]; });
      tube(m, { p, r: p.map((_, j) => lerp(w, 0.01, (j / s) ** 0.8)), w: p.map(() => 0) }, detail === 2 ? 5 : 3, (j, k) => tone(j < 2 ? mix(ROOT, turf, 0.3) : ROOT, 0.85 + 0.25 * h1(j * 3 + k * 5 + i)), { open: 0.85 });
    }
  }
  if (detail) {
    const r = I.rim(spout), y0 = I.high(spout) - 0.03 * size, out: V3 = [Math.cos(spout), 0, Math.sin(spout)], side: V3 = [-out[2], 0, out[0]], put = (o: number, y: number, w: number): V3 => add([out[0] * o, y, out[2] * o], [side[0] * w, 0, side[2] * w]);
    for (let i = 0, n = detail === 2 ? 6 : 3; i < n; i++) {
      const w = u * 1.1 * (i - (n - 1) / 2) * (detail === 2 ? 0.55 : 1), l = D * r_(() => h1(i * 6.1 + ph), 0.3, 0.62), s = detail === 2 ? 10 : 5, p = Array.from({ length: s + 1 }, (_, j): V3 => { const q = j / s; return put(r - 5 * u + u * 9 * (1 - (1 - q) ** 4) + u * 1.5 * q, y0 - l * q ** 1.7, w * (1 + 1.6 * q) + 0.5 * u * Math.sin(q * 7 + i * 2) * q); });
      tube(m, { p, r: p.map((_, j) => u * lerp(1.05, 0.06, (j / s) ** 1.3)), w: p.map(() => 0) }, 4, (j, k) => tone(mix(WATER, hex("#bcd0d6"), h1(j * 2.3 + k + i)), 1), { open: 1 });
    }
  }
  return m.done();
};
export const ISLES_BUDGET: Record<string, number[]> = { islebody: [1400, 8000, 24000] };
export const ISLES: Record<string, Model> = { islebody };

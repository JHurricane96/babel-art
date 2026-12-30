// The gardens that float on the flooded forest's lakes, and what is carried from them. y 0 is the water's surface; a garden is a long
// mat of dead reeds and water weed, held by poles stuck into the bottom, and lies along x.
import { UP, add, along, clamp, hex, lerp, mix, mul, norm, tone, type V3 } from "./mesh";
import { TAU, azel, ramp } from "./painted";
import { bloom, pad } from "./painted-cover";
import { built, stick, turned, yard, type Yard } from "./painted-homes";
import { colours, dab, h1, habitOf, mottle } from "./painted-kit";
import type { Model } from "./types";

const DEEP = 2.5;
const REED = colours("#40371f", "#6b5c36", "#93804f", "#b8a672"),
  WEED = colours("#1f2a17", "#36451f", "#56622b", "#7a8040"),
  EARTH = colours("#2b2118", "#45351f", "#5d4a2e", "#786240"),
  GREEN = colours("#24421f", "#437030", "#73994a", "#abc36c"),
  DARK = colours("#1c3522", "#335536", "#567a4c", "#88a267");

/** One leaf from its foot `a` out to `b`, broadest at two thirds: two triangles, lifted along its middle. */
function blade(Y: Yard, a: V3, b: V3, side: V3, w: number, n: V3, ca: V3, cb: V3, wind: number) {
  const m = Y.leaf, c = mix(a, b, 0.62), l = m.v(along(c, side, w / 2), mix(ca, cb, 0.7), n, wind * 0.6, 1), r = m.v(along(c, side, -w / 2), mix(ca, cb, 0.5), n, wind * 0.6, 1), t = m.v(b, cb, n, wind, 1), f = m.v(a, ca, n, wind * 0.2, 0.5);
  m.tri(f, l, r), m.tri(l, t, r);
}
/** A small open flower seen from above: five petals near by, one lozenge farther off. */
function small(Y: Yard, c: V3, n: V3, r: number, own: V3, eye: V3, turn: number, wind: number) {
  const m = Y.leaf, x: V3 = norm([Math.cos(turn), 0, Math.sin(turn)]), z: V3 = [-x[2], 0, x[0]], k = Y.detail === 2 ? 5 : 3, hub = m.v(along(c, n, -0.12 * r), eye, n, wind, 0.9);
  for (let i = 0; i < k; i++) {
    const p = (q: number, s: number): V3 => along(c, x, Math.cos(((i + q) / k) * TAU) * r * s, z, Math.sin(((i + q) / k) * TAU) * r * s, n, 0.25 * r * s), col = tone(own, 0.9 + 0.2 * h1(i * 2.3 + turn));
    m.tri(hub, m.v(p(0.86, 1), col, n, wind, 1), m.v(p(0.1, 1), tone(col, 0.93), n, wind, 1));
  }
}
type Sown = (c: V3, i: number, e: (k: number) => number) => void;
interface Bed { step: number; rows: number; far: [V3, V3]; tall: number; plant: Sown }

/** A garden that floats, 12 to 20 m long: greens; red flowers; blue ones; one just planted; beans on canes; leeks, yellow flowers and a gourd that runs out over the water. */
const floatgarden: Model = (seed, P) => {
  const Y = yard(seed, P), d = Y.detail, habit = habitOf(seed), ph = h1(seed * 1.31 + 2) * 60,
    L = Number(P.long ?? [16, 18.5, 14, 13, 17, 20][habit]), W = [3, 2.7, 2.9, 3.2, 2.6, 3.1][habit],
    mid = (x: number) => 0.24 * Math.sin((x / L) * 4.4 + ph) + 0.08 * Math.sin(x * 1.3 + ph),
    lie = (x: number, z: number) => { const q = Math.abs(z) / (W / 2), t = Math.abs(x) / (L / 2); return 0.34 * (1 - clamp(q) ** 5) * (1 - clamp(t) ** 14) + 0.035 * Math.sin(x * 2.7 + z * 3 + ph) + 0.02 * Math.sin(x * 7 + ph); };
  // the mat: a low bank of reeds, frayed at its edge, a little earth on its back
  const nx = [6, 16, 54][d], qs = d ? [-1.16, -1, -0.86, -0.4, 0, 0.4, 0.86, 1, 1.16] : [-1.12, -0.86, 0, 0.86, 1.12],
    rows = Array.from({ length: nx + 1 }, (_, i) => qs.map((q, j) => {
      const t = (i / nx) * 2 - 1, end = 1 - 0.3 * Math.abs(t) ** 16, x = (t * L) / 2 + (d === 2 ? 0.05 * (h1(i * 3.1 + j) - 0.5) : 0), rag = 1 + (Math.abs(q) > 0.95 ? 0.13 * (h1(i * 5.3 + j * 7 + ph) - 0.4) : 0), z = q * (W / 2) * end * rag,
        p: V3 = [x, Math.abs(q) > 1.05 ? -0.1 : lie(x, z), z + mid(x)], wet = Math.abs(q) > 0.95 ? 0.72 : 1;
      return Y.m.v(p, tone(ramp(Math.abs(q) > 0.95 ? WEED : Math.abs(q) < 0.8 ? EARTH : REED, (Math.abs(q) < 0.8 ? 0.36 : 0.4) + 0.8 * (h1(i * 1.7 + j * 4.3 + ph) - 0.5)), wet * mottle(p, 0.3, ph)), norm([0, 1, Math.abs(q) > 0.8 ? q * 0.9 : 0.05 * q]), 0, 0.9);
    }));
  for (let i = 0; i < nx; i++) for (let j = 0; j + 1 < qs.length; j++) Y.m.quad(rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j]);
  // stalks of reed that stick out of it over the water, and lie across it
  for (let i = 0, n = [0, 44, 260][d]; i < n; i++) {
    const e = (k: number) => h1(i * 2.71 + k * 3.37 + ph), s = e(1) < 0.5 ? -1 : 1, x = (e(2) - 0.5) * L * 0.98, over = e(3) < 0.72, z = s * (W / 2) * (over ? 0.8 : 0.9 * e(4)), l = lerp(0.35, 1, e(5)) * [1, 1.2, 1][d], y = lie(x, z) + 0.02,
      dir: V3 = norm(over ? [(e(6) - 0.5) * 2.4, 0, s] : [1, 0, (e(6) - 0.5) * 1.2]), a: V3 = [x, y + 0.02, z + mid(x)], b: V3 = add(a, mul(dir, l));
    b[1] = over ? 0.01 + 0.1 * e(7) : lie(b[0], b[2] - mid(b[0])) + 0.05;
    dab(Y.m, a, b, norm([-dir[2], 0, dir[0]]), [0.1, 0.075, 0.035][d], norm([0, 1, 0.3 * s]), tone(REED[1], 0.9 + 0.3 * e(8)), ramp(REED, 0.4 + 0.6 * e(9)));
  }
  // and its back is matted with them: they lie along it, dark and pale, more toward its sides
  for (let i = 0, n = [0, 90, 620][d]; i < n; i++) {
    const e = (k: number) => h1(i * 1.93 + k * 2.77 + ph), s = e(1) < 0.5 ? -1 : 1, x = (e(2) - 0.5) * L * 0.97, z = s * (W / 2) * (1 - 0.95 * e(3) ** 1.6) * 0.98, l = lerp(0.3, 0.95, e(4)), t = 0.9 * (e(5) - 0.5), a: V3 = [x, 0, z], b: V3 = [x + Math.cos(t) * l, 0, z + Math.sin(t) * l * 0.6];
    a[1] = lie(a[0], a[2]) + 0.015, b[1] = lie(b[0], b[2]) + 0.03 + 0.05 * e(6), a[2] += mid(a[0]), b[2] += mid(b[0]);
    const c = e(7) < 0.22 ? ramp(WEED, 0.3 + 0.6 * e(8)) : ramp(REED, 0.15 + 0.85 * e(8)); dab(Y.m, a, b, [0, 0, 1], [0.1, 0.11, 0.045][d], norm([0, 1, 0.4 * (e(9) - 0.5)]), tone(c, 0.8), c);
  }
  // the poles that hold it, no two alike
  for (let s = -1; s <= 1; s += 2) for (let x = -L / 2 + 0.5 + 1.2 * h1(s + ph), i = 0; x < L / 2 - 0.2; x += lerp(2, 4.6, h1(i * 3.3 + s + ph)) * (d ? 1 : 2.4), i++) {
    const e = (k: number) => h1(i * 7.1 + s * 3 + k * 2.3 + ph), z = s * (W / 2 + 0.05) + mid(x), top = lerp(0.6, 1.5, e(1)) + (e(2) > 0.8 ? 0.9 : 0), lean: V3 = [0.22 * (e(3) - 0.5), 1, 0.2 * (e(4) - 0.5) + 0.05 * s], a: V3 = [x, 0, z];
    const c = tone(mix(hex("#8b7a4a"), hex("#a79a78"), e(5)), 0.95);
    if (d) stick(Y, along(a, lean, -DEEP), along(a, lean, top), 0.045, 0.034, c, { sides: d === 2 ? 6 : 3, cut: tone(c, 1.25) });
    else dab(Y.m, along(a, lean, -0.3), along(a, lean, top), [1, 0, 0], 0.12, norm([0, 0.3, s]), c, c);
  }
  // what grows on it, in rows
  const rosette = (cs: V3[], r: number, up: number): Sown => (c, i, e) => {
    for (let k = 0, n = d === 2 ? 9 : 5; k < n; k++) {
      const a = k * 2.39996 + i, q = k / n, o = azel(a, 0), l = r * lerp(1, 0.5, q) * (0.85 + 0.3 * e(k)), b = add(c, add(mul(o, l * lerp(0.95, 0.5, q)), [0, l * lerp(up * 0.5, 1.1, q), 0]));
      blade(Y, add(c, mul(o, 0.02)), b, norm([-o[2], 0.1, o[0]]), l * 0.8, norm(add(UP, mul(o, 0.35 * (1 - q)))), ramp(cs, 0.15 + 0.25 * q), ramp(cs, 0.52 + 0.3 * q + 0.22 * (e(k + 9) - 0.5)), 0.03);
    }
  };
  const flowering = (cs: V3[], own: V3[], eye: V3, h: number, r: number, heads: number): Sown => (c, i, e) => {
    const n = d === 2 ? 8 : 4, w = h * 0.12;
    for (let k = 0; k < n; k++) { const a = k * 2.39996 + i, o = azel(a, 0), y = h * lerp(0.05, 0.6, k / n), f = add(c, [0, y, 0]); blade(Y, f, add(f, add(mul(o, h * lerp(0.62, 0.4, k / n)), [0, h * 0.24, 0])), norm([-o[2], 0, o[0]]), h * (d === 2 ? 0.2 : 0.34), norm(add(UP, mul(o, 0.4))), ramp(cs, 0.15 + 0.3 * (k / n)), ramp(cs, 0.45 + 0.4 * e(k)), w * 0.5); }
    for (let k = 0, m = d === 2 ? heads : Math.ceil(heads * 0.6); k < m; k++) { const a = k * 2.39996 + 2 * i, q = Math.sqrt((k + 0.4) / m), p = add(c, [Math.cos(a) * h * 0.42 * q, h * lerp(1.02, 0.72, q) * (0.9 + 0.2 * e(k + 20)), Math.sin(a) * h * 0.42 * q]); small(Y, p, norm([Math.cos(a) * 0.6 * q, 1, Math.sin(a) * 0.6 * q]), r * [1, 1.45, 1][d] * (0.8 + 0.4 * e(k + 30)), ramp(own, 0.25 + 0.7 * e(k + 40)), eye, a, w); }
  };
  const spike = (cs: V3[], own: V3[], h: number): Sown => (c, i, e) => {
    for (let k = 0, n = d === 2 ? 6 : 3; k < n; k++) { const o = azel(k * 2.39996 + i, 0); blade(Y, c, add(c, add(mul(o, h * 0.22), [0, h * lerp(0.35, 0.62, e(k)), 0])), norm([-o[2], 0, o[0]]), h * (d === 2 ? 0.07 : 0.12), norm(add(o, [0, 0.8, 0])), ramp(cs, 0.15), ramp(cs, 0.5 + 0.4 * e(k + 7)), 0.06); }
    for (let s = 0; s < (d === 2 ? 2 : 1); s++) {
      const lean = azel(i * 1.7 + s * 2.5, 0), foot = add(c, mul(lean, 0.07 * h)), H = h * lerp(0.8, 1.15, e(s + 12)), hue = 0.3 + 0.5 * e(s + 14);
      if (d === 2) dab(Y.leaf, foot, along(foot, UP, H, lean, 0.08 * H), [lean[2], 0, -lean[0]], 0.022, lean, cs[1], cs[2], 0, 0.1);
      for (let k = 0, n = d === 2 ? 11 : 4; k < n; k++) { const q = k / (n - 1), o = azel(k * 2.39996 + i + s, 0), y = lerp(0.45, 1, q) * H, p = along(foot, UP, y, lean, 0.08 * y), l = h * lerp(0.13, 0.05, q) * (d === 2 ? 1 : 1.6); blade(Y, along(p, UP, -l * 0.3), along(p, o, l, UP, l * 0.5), [-o[2], 0, o[0]], l * 1.1, norm(add(o, [0, 0.7, 0])), ramp(own, hue - 0.25), ramp(own, clamp(hue + 0.3 * q)), 0.09); }
    }
  };
  const upright = (cs: V3[], h: number): Sown => (c, i, e) => { for (let k = 0, n = d === 2 ? 6 : 3; k < n; k++) { const o = azel(k * 2.39996 + i, 0), l = h * lerp(0.7, 1.1, e(k)); dab(Y.leaf, c, add(c, add(mul(o, l * 0.3), [0, l, 0])), norm([-o[2], 0, o[0]]), h * (d === 2 ? 0.09 : 0.16), norm(add(o, [0, 0.7, 0])), ramp(cs, 0.35), ramp(cs, 0.6 + 0.4 * e(k + 5)), 0, 0.08); } };
  const sprout: Sown = (c, i, e) => { for (let k = 0; k < (d === 2 ? 4 : 2); k++) { const o = azel(k * 2.2 + i, 0); blade(Y, c, add(c, add(mul(o, 0.1), [0, 0.07 + 0.05 * e(k), 0])), norm([-o[2], 0, o[0]]), 0.06 * (d === 2 ? 1 : 1.8), norm(add(UP, mul(o, 0.3))), GREEN[2], GREEN[3], 0.01); } };
  const RED = colours("#8f1f1a", "#c33a22", "#e05a2c", "#f08a48"), BLUE = colours("#2f3f8c", "#4a62b4", "#7088cf", "#a9b8ea"), GOLD = colours("#b87414", "#dc9a26", "#efbb48", "#f7d982");
  const beds: Bed[][] = [
    [{ step: 0.42, rows: 1, far: [GREEN[1], GREEN[3]], tall: 0.26, plant: rosette(GREEN, 0.4, 0.55) }, { step: 0.46, rows: 1, far: [DARK[1], DARK[2]], tall: 0.3, plant: rosette(DARK, 0.42, 0.95) }, { step: 0.42, rows: 1, far: [GREEN[1], GREEN[2]], tall: 0.26, plant: rosette(GREEN, 0.38, 0.5) }, { step: 0.46, rows: 1, far: [DARK[1], DARK[2]], tall: 0.3, plant: rosette(DARK, 0.4, 0.8) }],
    [{ step: 0.46, rows: 3, far: [DARK[1], RED[1]], tall: 0.55, plant: flowering(DARK, RED, GOLD[1], 0.66, 0.085, 9) }],
    [{ step: 0.36, rows: 4, far: [GREEN[1], BLUE[1]], tall: 0.85, plant: spike(GREEN, BLUE, 0.95) }],
    [{ step: 0.36, rows: 4, far: [EARTH[2], EARTH[3]], tall: 0.06, plant: sprout }],
    [{ step: 0.5, rows: 2, far: [DARK[1], GREEN[2]], tall: 1.6, plant: rosette(DARK, 0.2, 0.6) }],
    [{ step: 0.26, rows: 2, far: [DARK[2], GREEN[2]], tall: 0.45, plant: upright(colours("#2c4a35", "#4d7352", "#7d9f72", "#b4c79a"), 0.62) }, { step: 0.46, rows: 1, far: [DARK[1], GOLD[1]], tall: 0.5, plant: flowering(GREEN, GOLD, hex("#8a4a18"), 0.62, 0.08, 9) }, { step: 0.3, rows: 1, far: [DARK[2], GREEN[2]], tall: 0.45, plant: upright(colours("#2c4a35", "#4d7352", "#7d9f72", "#b4c79a"), 0.56) }],
  ];
  const all = beds[habit].flatMap((b) => Array.from({ length: b.rows }, () => b)), free = 0.45, x0 = -L / 2 + free, x1 = L / 2 - free;
  all.forEach((b, r) => {
    const z = ((r + 0.5) / all.length - 0.5) * W * 0.84, cut = habit === 0 && r === 0 ? [0.1 * L, 0.27 * L] : [99, 99];
    if (d === 0) { // afar a row is a low ridge, uneven along its back
      const n = habit === 3 ? 0 : 7;
      for (let i = 0; i < n; i++) { const pt = (k: number, s: number, up: number, c: V3): number => { const x = lerp(x0, x1, k / n); return Y.leaf.v([x, lie(x, z) + up * b.tall * (0.85 + 0.35 * h1(k * 2.9 + r * 5 + ph)), z + mid(x) + s * 0.3], tone(c, 0.88 + 0.26 * h1(k * 3.7 + r + ph)), norm([0, 0.8, s || 0.1]), 0, 1); }, A = [pt(i, -1, 0, b.far[0]), pt(i, 0, 1, b.far[1]), pt(i, 1, 0, b.far[0])], B = [pt(i + 1, -1, 0, b.far[0]), pt(i + 1, 0, 1, b.far[1]), pt(i + 1, 1, 0, b.far[0])]; Y.leaf.quad(A[0], A[1], B[1], B[0]), Y.leaf.quad(A[1], A[2], B[2], B[1]); }
      return;
    }
    const step = b.step * (d === 2 ? 1 : b.rows >= 3 ? 2.6 : 1.8);
    for (let x = x0, i = 0; x < x1; x += step, i++) {
      const e = (k: number) => h1(i * 5.77 + r * 31.3 + k * 1.91 + ph);
      if ((x > cut[0] && x < cut[1]) || e(50) < 0.04) continue; // taken already, or failed
      const X = x + step * 0.3 * (e(51) - 0.5), Z = z + 0.09 * (e(52) - 0.5), k = lerp(0.78, 1.15, e(53)) * (d === 2 ? 1 : 1.45), c0: V3 = [X, lie(X, Z), Z + mid(X)];
      const q = Y.leaf.pos, was = q.length;
      b.plant(c0, i + r * 40, e);
      for (let j = was; j < q.length; j++) q[j] = c0[(j - was) % 3] + (q[j] - c0[(j - was) % 3]) * k;
    }
  });
  // beans: canes set two and two, tied to a ridge pole, leaves climbing them
  if (habit === 4) {
    const top = 1.75, ridge = (x: number): V3 => [x, lie(x, 0) + top + 0.05 * Math.sin(x * 1.9 + ph), mid(x) + 0.04 * Math.sin(x * 3)], cane = hex("#9c8a58");
    for (let i = 0, n = [0, 5, 8][d]; i < n; i++) stick(Y, ridge(lerp(x0, x1, i / n) - 0.15), ridge(lerp(x0, x1, (i + 1) / n) + 0.15), 0.02, 0.016, cane);
    for (let x = x0 + 0.2, i = 0; x < x1; x += d ? 0.95 : 2, i++) for (let s = -1; s <= 1; s += 2) {
      const e = (k: number) => h1(i * 4.3 + s * 9 + k * 1.7 + ph), a: V3 = [x + 0.2 * (e(1) - 0.5), lie(x, s * 0.8), s * W * 0.3 + mid(x)], t = add(ridge(x), [0, 0.1 + 0.25 * e(2), -s * 0.08]);
      if (d) stick(Y, a, t, 0.016, 0.012, cane, { sides: 3 });
      for (let k = 0, n = Math.round([4, 11, 46][d] * lerp(0.6, 1.1, e(3))); k < n; k++) {
        const q = Math.sqrt((k + 0.5) / n) * 0.98, f = add(mix(a, t, 1 - q * lerp(0.75, 1, e(4))), [(h1(k * 3.1 + i) - 0.5) * 0.3, 0, (h1(k * 4.7 + i) - 0.5) * 0.24]), o = norm([h1(k * 1.3 + i) - 0.5, 0.1, s * (0.4 + h1(k * 2.1))]), l = [0.9, 0.28, 0.15][d] * (0.8 + 0.5 * h1(k * 5.9));
        if (d === 2 && k % 9 === 4) small(Y, along(f, o, 0.1), o, 0.045, RED[2], RED[3], k, 0.06);
        else blade(Y, f, along(f, o, l, UP, -0.35 * l), norm([o[2], 0, -o[0]]), l * 0.95, norm(add(o, [0, 0.9, 0])), DARK[1], ramp(GREEN, 0.25 + 0.55 * h1(k * 2.7 + i)), 0.05);
      }
    }
  }
  // a gourd that has run over the edge and lies on the water
  if (habit === 5 && d) for (let i = 0, n = d === 2 ? 46 : 18; i < n; i++) {
    const e = (k: number) => h1(i * 3.9 + k * 2.2 + ph), t = i / n, a = -0.5 + 1.1 * Math.sin(i * 1.7), x = L / 2 - 0.9 + 1.9 * t * Math.cos(a), z = 0.4 + 1.9 * t * Math.sin(a) + mid(x), y = Math.max(0.03, lie(x, z)) + 0.06 + 0.1 * e(1);
    pad(Y.leaf, [x, y, z], lerp(0.26, 0.13, e(2)) * (d === 2 ? 1 : 1.3), norm([e(3) - 0.5, 1.8, e(4) - 0.5]), i, d === 2 ? 7 : 5, 0.12, true, GREEN, 0.35 + 0.35 * e(5), 0.05, 0.01, false);
    if (d === 2 && i % 6 === 2) small(Y, [x, y + 0.08, z + 0.1], UP, 0.09, GOLD[2], GOLD[0], i, 0.01);
  }
  // water weed heaped on the new one, and a basket of what is to be set
  if (habit === 3) for (let j = 0; j < 3; j++) { const x = lerp(x0, x1, [0.12, 0.55, 0.86][j]), z = [0.5, -0.7, 0.3][j]; for (let i = 0, n = [5, 16, 60][d]; i < n; i++) { const e = (k: number) => h1(i * 2.9 + j * 17 + k * 1.3 + ph), a = i * 2.39996, r = 0.55 * Math.sqrt((i + 0.5) / n), p: V3 = [x + Math.cos(a) * r * 1.5, lie(x, z) + 0.26 * (1 - (r / 0.55) ** 2), z + mid(x) + Math.sin(a) * r], o = azel(a + e(1), 0); dab(Y.leaf, p, add(p, add(mul(o, [0.7, 0.42, 0.3][d]), [0, -0.1, 0])), [-o[2], 0, o[0]], [0.4, 0.16, 0.07][d], norm(add(UP, mul(o, 0.4))), DARK[0], ramp(DARK, 0.2 + 0.5 * e(2)), 0, 0.01); } }
  if (d && (habit === 3 || habit === 0)) basket(Y, [habit ? 0.4 : 0.2 * L, lie(0.4, 0), habit ? -0.1 : -0.8 + mid(0.2 * L)], 0.27, 1, habit ? "sprouts" : "greens");
  return built(Y, [0, 0], 0);
};

/** One woven basket, and what lies in it. */
function basket(Y: Yard, c: V3, r: number, ph: number, full: "greens" | "lotus" | "fruit" | "sprouts" | "") {
  const d = Y.detail, wicker = hex("#a88a56");
  turned(Y, c, [[r * 0.72, 0], [r * 0.98, r * 0.55], [r * 1.05, r * 1.1], [r * 1.1, r * 1.18], [r * 0.95, r * 1.12], [r * 0.85, r * 0.8]], [6, 9, 18][d], (p, t) => tone(wicker, (t > 0.62 && t < 0.86 ? 1.2 : t >= 0.86 ? 0.5 : 0.72 + 0.4 * t) * (d === 2 ? 1 + 0.17 * ((Math.round((Math.atan2(p[2] - c[2], p[0] - c[0]) / TAU) * 18) + Math.round(t * 10)) % 2 ? 1 : -1) : 1)));
  const y = c[1] + r * 0.95;
  if (full === "greens" || full === "sprouts") for (let i = 0, n = [6, 14, 34][d]; i < n; i++) { const o = azel(i * 2.39996 + ph, 0), q = Math.sqrt((i + 0.5) / n), a: V3 = [c[0] + o[0] * r * 0.8 * q, y, c[2] + o[2] * r * 0.8 * q], l = r * (full === "greens" ? 0.85 : 0.5) * (0.75 + 0.5 * h1(i * 1.7)); blade(Y, a, along(a, o, l * (0.2 + 1.1 * q), UP, l * (0.8 - 0.6 * q)), [-o[2], 0, o[0]], l * [0.9, 0.7, 0.5][d], norm(add(UP, mul(o, 0.5))), GREEN[1], ramp(GREEN, 0.4 + 0.5 * h1(i * 3.3)), 0); }
  if (full === "lotus") {
    for (let i = 0, n = [2, 4, 7][d]; i < n; i++) { const o = azel(i * 2.39996 + ph, 0), q = Math.sqrt((i + 0.5) / n); pad(Y.leaf, [c[0] + o[0] * r * q, y + 0.05 + 0.06 * (1 - q), c[2] + o[2] * r * q], r * 0.75, norm(add(UP, mul(o, 0.7 * q))), i * 2, [5, 7, 10][d], 0.12, false, DARK, 0.4 + 0.4 * h1(i * 2.9), 0.05, 0, d === 2); }
    for (let i = 0, n = [3, 4, 6][d]; i < n; i++) { const o = azel(i * 2.39996 + ph + 1, 0), q = Math.sqrt((i + 0.2) / n); bloom(Y.leaf, [c[0] + o[0] * r * 0.8 * q, y + 0.16 + 0.1 * (1 - q), c[2] + o[2] * r * 0.8 * q], norm(add(UP, mul(o, 0.7 * q))), r * 0.42, d, hex("#e2c4c4"), hex(i % 3 === 2 ? "#ece2d4" : "#c0527c"), i, 0); }
  }
  if (full === "fruit") for (let i = 0, n = [3, 7, 14][d]; i < n; i++) { const a = i * 2.39996 + ph, q = Math.sqrt((i + 0.2) / n), s = r * [0.5, 0.36, 0.27][d]; turned(Y, [c[0] + Math.cos(a) * r * 0.78 * q, y - s * 0.4 + r * 0.42 * (1 - q * q), c[2] + Math.sin(a) * r * 0.78 * q], [[0.02, 0], [s, s * 0.8], [s * 0.7, s * 1.5], [0.01, s * 1.7]], [4, 5, 6][d], (_p, t) => tone(mix(hex("#c0662a"), hex("#dba044"), h1(i * 1.9)), 0.75 + 0.4 * t)); }
}
/** Baskets set down together on planks or in a boat: lotus, greens, fruit, one empty and tipped. Three to five, 1.4 m across in all. */
const baskets: Model = (seed, P) => {
  const Y = yard(seed, P), habit = habitOf(seed), fill = [["lotus", "greens", "fruit"], ["greens", "greens", "lotus", ""], ["fruit", "lotus", "greens", "fruit"], ["lotus", "lotus", "lotus"], ["fruit", "fruit", "greens"], ["greens", "lotus", "", "fruit", "greens"]][habit] as Parameters<typeof basket>[4][];
  fill.forEach((f, i) => { const a = i * 2.2 + seed, r = 0.3 * lerp(0.75, 1.15, h1(i * 3.7 + seed)), q = i ? 0.36 + 0.14 * h1(i + seed) : 0.05; basket(Y, [Math.cos(a) * q * 1.25, 0, Math.sin(a) * q * 1.25], r, i * 2 + seed, f); });
  return built(Y, [0, 0], 0);
};

export const GARDENS: Record<string, Model> = { floatgarden, baskets };
export const GARDENS_BUDGET: Record<string, number[]> = { floatgarden: [230, 1750, 10500], baskets: [440, 1000, 4100] };

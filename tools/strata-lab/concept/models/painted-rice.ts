// The rice terraces: a stair of old stone with lanterns, no two alike, up its own terraced bank to a gate (`lanternsteps`), and one such lantern by itself (`stonelantern`).
// The stair is a maker with measures: how many steps, how wide, how often it turns, how many roofs its gate has, how old, tended or left.
import { UP, add, along, clamp, hex, lerp, mix, mul, norm, rng, smooth, tone, type V3 } from "./mesh";
import { TAU, azel, ramp } from "./painted";
import { built, quad, sheet, stick, timber, turned, yard, type Yard } from "./painted-homes";
import { colours, dab, h1, mottle, r_ } from "./painted-kit";
import type { Model, Params } from "./types";

const steps = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n)),
  num = (v: unknown, or: number) => (v === undefined ? or : Number(v)),
  STONE = colours("#66655f", "#8a887e", "#aaa698"),
  MOSS = colours("#4b5530", "#6a7340", "#8a8b54"),
  EARTH = colours("#4d4130", "#6d5c42", "#8a7857"),
  RICE = colours("#566f36", "#748a45", "#9a9f5c"),
  PAD = hex("#a9c0bd"),
  TILE = [colours("#33383a", "#4c5453", "#6b7370"), colours("#3f3630", "#5f5147", "#7f6e60"), colours("#2f3f3e", "#48605c", "#69827b")],
  // the wood of a gate: grey and bare, or with what is left of its red or its green
  BEAMS = [colours("#54483c", "#7a6a59", "#9b8b77"), colours("#5b2b23", "#87402f", "#a65f47"), colours("#3a4238", "#56614f", "#7d8570")];

/** One edge of a stair: the front of a step, its middle, which way it goes on, how high its tread lies; `land`: part of a landing. */
interface Edge { c: V3; a: number; y: number; land: boolean }
/** The measures of one. It goes up toward -x from its foot, which lies at `foot`; its gate stands at `gate`. */
export function stairPlan(seed: number, P: Params = {}) {
  const R = rng(Math.floor(seed) * 6151 + 19), n = Math.round(num(P.steps, 14 + R() ** 1.3 * 44)), w = num(P.w, r_(R, 1.7, 3.1)), rise = r_(R, 0.19, 0.25), going = rise * num(P.slope, r_(R, 1.75, 2.7)), flights = Math.max(1, Math.min(4, Math.round(num(P.flights, 1 + n / 17 + R() - 0.5)))), age = num(P.age, R()), left = num(P.left, R() < 0.3 ? 1 : 0) > 0.5, roofs = Math.round(num(P.roofs, 1 + Math.floor(R() * 3)));
  const E: Edge[] = []; let c: V3 = [0, 0, 0], a = Math.PI + r_(R, -0.15, 0.15), y = 0, side = R() < 0.5 ? -1 : 1;
  const go = (d: number, land = false) => { E.push({ c, a, y, land }); c = along(c, azel(a, 0), d); };
  for (let f = 0; f < flights; f++) {
    const m = Math.round((n * (0.75 + 0.5 * h1(f * 3.1 + seed))) / flights);
    for (let i = 0; i < m; i++) (y += rise * (0.92 + 0.16 * h1(E.length * 1.7 + seed))), go(going * (0.92 + 0.16 * h1(E.length * 2.3 + seed)));
    if (f + 1 < flights) { const bend = side * r_(R, 0.25, 0.95), l = r_(R, 1.7, 2.8) + 0.4 * Math.abs(bend) * w; side = R() < 0.75 ? -side : side; for (let k = 0; k < 5; k++) (a += bend / 5), go(l / 5, true); }
  }
  const deep = 2.6 + 1.1 * roofs + 0.4 * w, top = E.length; for (let k = 0; k < 4; k++) go(deep / 4, true); E.push({ c, a, y, land: true });
  const gate = { c: along(E[top].c, azel(a, 0), deep * 0.5) as V3, a, y }, xs = E.map((e) => e.c[0]), zs = E.map((e) => e.c[2]), mid: [number, number] = [-(Math.min(...xs) + Math.max(...xs)) / 2, -(Math.min(...zs) + Math.max(...zs)) / 2];
  return { E, w, n, rise, going, age, left, roofs, gate, H: y, deep, mid, T: r_(R, 1.0, 1.6), F: r_(R, 0.9, 1.9), R };
}
/** How a `lanternsteps` lies: its foot, its gate (with its height), how far it reaches from its middle. */
export const stairFoot = (seed: number, P: Params = {}) => { const S = stairPlan(seed, P), by = (p: V3): V3 => [p[0] + S.mid[0], p[1], p[2] + S.mid[1]]; return { foot: by([0, 0, 0]), gate: by([S.gate.c[0], S.H, S.gate.c[2]]), h: S.H, r: Math.max(...S.E.map((e) => Math.hypot(e.c[0] + S.mid[0], e.c[2] + S.mid[1]))) + S.w / 2 + (S.H / S.T) * S.F }; };

const mossy = (Y: Yard, p: V3, c: V3, much: number) => mix(tone(c, mottle(p, 0.7, Y.ph)), ramp(MOSS, 0.5 + 0.5 * Math.sin(p[0] * 2.3 + p[2] * 3.1)), clamp(much));

const lanternsteps: Model = (seed, P) => {
  const Y = yard(seed, P), D = Y.detail, S = stairPlan(seed, P), { E, w, H, age, left, T, F, R } = S, side = (e: Edge): V3 => azel(e.a + Math.PI / 2, 0), P0 = (e: Edge, s: number, y = e.y): V3 => { const q = along(e.c, side(e), s); return [q[0], y, q[2]]; };
  // the steps: each of a few stones, sunk and shifted with age, moss where nobody treads
  const every = D ? 1 : 3, cuts = [1, 2, 3][D];
  for (let i = 0; i + 1 < E.length; i += every) {
    const j = Math.min(E.length - 1, i + every), e = E[i], f = E[j], y = E[Math.min(E.length - 1, i + every - 1)].y, below = i ? E[i - 1].y : -0.5, cut = steps(0, 1, cuts).map((t, k) => (k && k < cuts ? t + 0.16 * (h1(i * 3.7 + k * 5 + Y.ph) - 0.5) : t));
    for (let k = 0; k < cuts; k++) {
      const [s0, s1] = [lerp(-w / 2, w / 2, cut[k]), lerp(-w / 2, w / 2, cut[k + 1])], id = i * 5 + k, sink = D === 2 ? 0.05 * age * (h1(id * 1.9 + Y.ph) - 0.6) : 0, own = ramp(STONE, 0.3 + 0.6 * h1(id * 2.3 + Y.ph)), edge = (p: V3, s: number) => mossy(Y, p, own, (0.15 + 0.75 * age) * smooth(0.18, 0.5, Math.abs(s) / w) * (0.4 + 0.9 * h1(id * 3.3)));
      const a = P0(e, s0, y + sink), b = P0(e, s1, y + sink), c = P0(f, s1, y + sink), d = P0(f, s0, y + sink), lip = mul(azel(e.a, 0), -0.03);
      quad(Y.m, [add(a, lip), add(b, lip), c, d], UP, [edge(a, s0), edge(b, s1), tone(edge(c, s1), 0.82), tone(edge(d, s0), 0.82)], 0.95);
      quad(Y.m, [add(a, lip), add(b, lip), P0(e, s1, below - 0.06), P0(e, s0, below - 0.06)], mul(azel(e.a, 0), -1), [tone(edge(a, s0), 0.88), tone(edge(b, s1), 0.88), tone(own, 0.55), tone(own, 0.55)], 0.7);
    }
  }
  // stones along both sides of it
  for (const s of [-1, 1]) for (let i = 0, st = [6, 3, 2][D]; i < E.length - 1; i += st) { const j = Math.min(E.length - 1, i + st), h = 0.16 + 0.1 * h1(i * 1.3 + s + Y.ph), o = s * (w / 2 + 0.16); timber(Y, along(P0(E[i], o, E[i].y + h / 2 - 0.05), side(E[i]), 0.05 * (h1(i + s) - 0.5)), P0(E[j], o, E[j].y + h / 2 - 0.05), 0.32, h + 0.25, mossy(Y, P0(E[i], o), ramp(STONE, 0.15 + 0.7 * h1(i * 2.1 + s)), age * h1(i * 5.3 + s * 3))); }

  // the bank it lies on, in terraces: rice on the flat of each, stone and earth below. Round it: up one side, about the head, down the other
  const out: { p: V3; n: V3; y: number; s: number }[] = [], last = E[E.length - 1], k0 = w / 2 + 0.3, sub = [4, 2, 1][D];
  for (let i = 0; i < E.length; i += sub) out.push({ p: P0(E[i], k0), n: side(E[i]), y: E[i].y, s: i });
  for (let k = 0, m = [3, 6, 10][D]; k <= m; k++) { const a = last.a + Math.PI / 2 - (k / m) * Math.PI, u = azel(a, 0); out.push({ p: along(add(last.c, [0, H, 0]), u, k0), n: u, y: H, s: E.length + k * 2 }); }
  for (let i = E.length - 1; i >= 0; i -= sub) out.push({ p: P0(E[i], -k0), n: mul(side(E[i]), -1), y: E[i].y, s: 200 + i });
  // level terraces: each at one height all the way round, narrower where the stair is steep. `far` out from the edge a level lies where the edge is `y` high
  const top = Math.ceil(H / T), low = -1, lev = (m: number) => m * T, sway = (q: (typeof out)[0], m: number) => 0.3 * Math.sin(q.s * 0.31 + m * 1.9 + Y.ph) + 0.16 * Math.sin(q.s * 0.83 + m), far = (q: (typeof out)[0], m: number) => 0.5 + ((q.y - lev(m)) / T) * F + sway(q, m) * smooth(0, 2 * T, q.y - lev(m)),
    pt = (q: (typeof out)[0], o: number, y: number): V3 => [q.p[0] + q.n[0] * o, y, q.p[2] + q.n[2] * o];
  /** A point of the bank: `foot` of the wall above a level, or the `brim` of the level itself. */
  const brim = (q: (typeof out)[0], m: number): V3 => (lev(m) >= q.y - 0.12 ? pt(q, 0.5, q.y - 0.03) : pt(q, far(q, m), lev(m))), foot = (q: (typeof out)[0], m: number): V3 => (lev(m) >= q.y - 0.12 ? pt(q, 0.5, q.y - 0.03) : pt(q, (lev(m + 1) >= q.y - 0.12 ? 0.5 : far(q, m + 1)) + 0.2, lev(m) - (D ? 0.08 : 0)));
  const soil = (p: V3, q: number) => mossy(Y, p, ramp(Math.sin(p[0] * 0.5 + p[2] * 0.7 + p[1]) > 0.2 ? STONE : EARTH, 0.5 + 0.35 * Math.sin(p[0] * 1.9 - p[2] * 1.3 + p[1] * 3)), q);
  for (let i = 0; i + 1 < out.length; i++) {
    const [q, r] = [out[i], out[i + 1]], wall = (a: V3, b: V3, c: V3, d: V3) => { const n = norm(along(add(q.n, r.n), UP, 0.35)); const tall = Math.max(a[1] - d[1], b[1] - c[1]); if (tall <= 0.02) return;
      if (!D) return quad(Y.m, [a, b, c, d], n, [soil(a, 0.75), soil(b, 0.75), soil(c, 0.15), soil(d, 0.15)], 0.8);
      // laid of field stones, each cut to its own length; earth and moss at its brim
      const rows = Math.max(1, Math.round(tall / [9, 0.7, 0.42][D])), z = i * 3.7 + Math.round(a[1] * 7) * 1.3 + Y.ph, wide = Math.hypot(a[0] - b[0], a[2] - b[2]); for (let v = 0; v < rows; v++) { const t0 = v / rows, t1 = (v + 1) / rows, k = Math.max(1, Math.round(wide / [9, 1.3, 0.62][D] + 0.6 * (h1(v * 5.1 + z) - 0.5))), cut = (q: number) => (q <= 0 ? 0 : q >= k ? 1 : (q + 0.5 * (h1(q * 7.3 + v * 3.9 + z) - 0.5)) / k); for (let q = 0; q < k; q++) { const e = h1(q * 4.1 + v * 7.9 + z), at = (u: number, t: number) => mix(mix(a, b, u), mix(d, c, u), t), own = mix(ramp(STONE, 0.15 + 0.7 * e), ramp(EARTH, e), 0.45 * h1(e * 91)), ps = [at(cut(q), t0), at(cut(q + 1), t0), at(cut(q + 1), t1), at(cut(q), t1)], w = v ? 0.1 + 0.35 * h1(e * 57) : 0.7, g = (p: V3, m: number, l: number) => tone(mossy(Y, p, own, m), l); quad(Y.m, ps, n, [g(ps[0], w, 1.02), g(ps[1], w, 1.02), g(ps[2], w * 0.6, 0.72), g(ps[3], w * 0.6, 0.72)], lerp(0.85, 0.65, t1)); } } };
    quad(Y.m, [pt(q, 0, q.y - 0.02), pt(r, 0, r.y - 0.02), pt(r, 0.5, r.y - 0.03), pt(q, 0.5, q.y - 0.03)], UP, [q, r, r, q].map((e, k) => mossy(Y, pt(e, k > 1 ? 0.5 : 0, e.y), EARTH[1], 0.8)), 0.95);
    for (let m = top; m >= low; m--) {
      if (lev(m) >= Math.max(q.y, r.y) - 0.12) continue; const [a, b] = [foot(q, m), foot(r, m)], [c, d] = [brim(r, m), brim(q, m)], [a1, b1] = [brim(q, m + 1), brim(r, m + 1)];
      wall(a1, b1, b, a); if (m === low) continue;
      const wet = h1(m * 3.1 + Math.floor(q.s / 18) * 1.7 + Y.ph) < 0.4, g = (p: V3): V3 => { const c0 = tone(ramp(RICE, 0.5 + 0.3 * Math.sin(p[0] * 0.5 + p[2] * 0.4 + m * 2)), mottle(p, 0.8, Y.ph)); return wet ? mix(PAD, c0, 0.3) : c0; };
      quad(Y.m, [a, b, c, d], UP, [g(a), g(b), g(c), g(d)], 1);
      // rice in rows, near by
      if (D) for (let k = 0, w0 = Math.hypot(d[0] - a[0], d[2] - a[2]), kn = Math.round((D === 2 ? 9 : 2) * clamp(w0 / F, 0, 1.6)); k < kn; k++) { const e = (z: number) => h1(i * 3.7 + m * 5.9 + k * 2.3 + z), t = e(1), o = 0.14 + 0.26 * (k % 4) + 0.05 * e(2), p = mix(mix(a, b, t), mix(d, c, t), clamp(o)); if (p[1] < 0) continue; const l = 0.2 + 0.2 * e(3), lean = azel(e(4) * TAU, 0); dab(Y.leaf, p, along(p, norm(along(UP, lean, 0.45)), l), azel(e(5) * TAU, 0), D === 2 ? 0.12 : 0.28, norm(along(UP, lean, 0.3)), RICE[0], ramp(RICE, 0.3 + 0.6 * e(6)), 0.5, 0.75); }
    }
  }
  // the lanterns: at uneven distances, seldom two over against each other
  let next = 1.4 + 2 * R(), s = R() < 0.5 ? -1 : 1, gone = 0;
  for (let i = 0; i + 1 < E.length - 4; i++) { gone += S.going; if (gone < next) continue; gone = 0; next = r_(R, 1.7, 4.4); const y = E[i].y; lantern(Y, along(P0(E[i], s * (w / 2 + 0.72), y), [0, 0, 0], 0), E[i].a + (R() - 0.5) * 0.3, r_(R, 1.05, 1.95), i * 1.7 + Y.ph, left ? 0 : Y.lit, age, left && R() < 0.3); if (R() < 0.85) s = -s; }
  gate(Y, S, R);
  return built(Y, S.mid, 2.5);
};

/** A lantern of stone: on a post or a boulder, a little house for the light, a cap that is square, round or a raw slab. No two alike. `c`: its foot. */
function lantern(Y: Yard, c: V3, yaw: number, h: number, id: number, lit: number, age: number, fallen = false) {
  const D = Y.detail, e = (k: number) => h1(id * 2.9 + k * 4.7), kind = Math.floor(e(1) * 4), n = kind === 1 ? [6, 9, 14][D] : [4, 6, 6][D] === 4 || kind === 0 ? 4 : 6, tilt: V3 = [(e(2) - 0.5) * 0.16 * (0.4 + age), 1, (e(3) - 0.5) * 0.16 * (0.4 + age)], own = ramp(STONE, 0.25 + 0.6 * e(4)), at = (x: number, y: number, z: number): V3 => { const p: V3 = [x + tilt[0] * y, y, z + tilt[2] * y]; return add(c, [p[0] * Math.cos(yaw) - p[2] * Math.sin(yaw), p[1], p[0] * Math.sin(yaw) + p[2] * Math.cos(yaw)]); };
  /** What goes round it: radius and height, corners sharp. */
  const round = (prof: [number, number][], k = n, col = own) => { const off = k === 4 ? Math.PI / 4 : 0, P = prof.map(([r, y]) => Array.from({ length: k }, (_, i) => at(Math.cos((i / k) * TAU + off) * r, y, Math.sin((i / k) * TAU + off) * r))); for (let j = 0; j + 1 < P.length; j++) for (let i = 0; i < k; i++) { const q = (i + 1) % k, up = prof[j + 1][0] < prof[j][0] - 0.02 ? 0.8 : prof[j + 1][0] > prof[j][0] + 0.02 ? -0.6 : 0, a = ((i + 0.5) / k) * TAU + off + yaw; quad(Y.m, [P[j][i], P[j][q], P[j + 1][q], P[j + 1][i]], norm([Math.cos(a), up, Math.sin(a)]), [P[j][i], P[j][q], P[j + 1][q], P[j + 1][i]].map((p) => mossy(Y, p, tone(col, up < 0 ? 0.7 : 0.92 + 0.16 * h1(i * 3 + j + id)), age * (up > 0 ? 0.85 : 0.3) * (0.4 + 0.8 * h1(i * 1.7 + j * 5 + id)))), 0.9); } };
  const r = 0.15 * h ** 0.5, post = h * (0.42 + 0.14 * e(5)), box = 0.24 * h ** 0.4, bh = 0.3 * h ** 0.4;
  if (fallen) { // its head has come down and lies beside it
    round([[r * 1.7, -0.3], [r * 1.6, 0.12], [r, 0.14], [r * 0.95, post * 0.8], [0, post * 0.82]]); const o = at(r * 4, 0.1, r * 2); void o; for (const [k, x] of [[0.9, 3.2], [1.3, 5]]) quadstone(Y, at(r * x, 0.1, r * 2.2 * k), box * k, own, id + x); return;
  }
  if (kind === 2) round([[r * 2, -0.35], [r * 2.3, 0.1], [r * 2.1, post * 0.55], [r * 1.5, post * 0.85], [r * 1.9, post], [r * 1.9, post + 0.07]], 5); else round([[r * 2, -0.35], [r * 1.9, 0.13], [r * 1.15, 0.17], [r * (kind === 1 ? 0.9 : 1), post * 0.5], [r * 1.1, post * 0.9], [box * 1.25, post], [box * 1.25, post + 0.07]]);
  // the light house: four corners of stone, dark or warm between them
  const y0 = post + 0.07, k4 = 4; for (let i = 0; i < k4; i++) { const a = (i / 4) * TAU + Math.PI / 4, q = at(Math.cos(a) * box, y0, Math.sin(a) * box), t = at(Math.cos(a) * box * 0.95, y0 + bh, Math.sin(a) * box * 0.95); stick(Y, q, t, 0.045, 0.045, own, { sides: 4 }); const b = ((i + 0.5) / 4) * TAU + Math.PI / 4, u = azel(b + yaw, 0), w = box * 0.62, on = lit > 0.02 && h1(id * 7.7) < 0.35 + lit; quad(on ? Y.glow : Y.m, [[-w, 0], [w, 0], [w, bh], [-w, bh]].map(([s, y]) => at(Math.cos(b) * w * 0.98 - Math.sin(b) * s, y0 + y, Math.sin(b) * w * 0.98 + Math.cos(b) * s)), u, on ? mix(hex("#7a4a26"), hex("#ffc873"), lit) : tone(STONE[0], 0.35), 0.4); }
  const cap = box * (1.75 + 0.5 * e(6)), y1 = y0 + bh; if (kind === 1) round([[box, y1 - 0.02], [cap, y1 + 0.02], [cap * 0.86, y1 + 0.1], [cap * 0.45, y1 + 0.2], [0.05, y1 + 0.24], [0.07, y1 + 0.32], [0.01, y1 + 0.38]], [6, 9, 14][D]); else if (kind === 3) round([[box, y1 - 0.02], [cap * 1.05, y1 + 0.03], [cap * 0.9, y1 + 0.17], [cap * 0.3, y1 + 0.24], [0.01, y1 + 0.24]], 5); else round([[box, y1 - 0.02], [cap, y1 + 0.05], [cap * 1.02, y1 + 0.1], [cap * 0.5, y1 + 0.19], [0.07, y1 + 0.33], [0.09, y1 + 0.38], [0.01, y1 + 0.47]]);
}
const quadstone = (Y: Yard, c: V3, r: number, col: V3, id: number) => { const u = azel(id, 0); timber(Y, along(c, u, -r), along(c, u, r), r * 1.6, r * 0.9, mossy(Y, c, col, 0.5), UP); };

/** The gate at its head: two or four posts on stones, beams through them, one to three roofs of tile over one another, turned up at their ends. */
function gate(Y: Yard, S: ReturnType<typeof stairPlan>, R: () => number) {
  const D = Y.detail, { gate: g, roofs, left, age, w } = S, U = azel(g.a, 0), T = azel(g.a + Math.PI / 2, 0), wood = BEAMS[Math.floor(R() * 3)], tile = TILE[Math.floor(R() * 3)], half = w * 0.5 + r_(R, 0.05, 0.4), deep = roofs > 1 || R() < 0.4 ? r_(R, 0.75, 1.2) : 0, h0 = r_(R, 2.7, 3.5), sag = left ? 0.12 : 0.02, P = (u: number, t: number, y: number): V3 => { const q = along(along([g.c[0], g.y + y, g.c[2]], U, u + (left ? 0.02 * y : 0)), T, t); return q; }, c = (k: number) => tone(ramp(wood, 0.25 + 0.6 * h1(k * 3.3 + Y.ph)), 0.95 + 0.1 * h1(k));
  const rows = deep ? [-deep, deep] : [0];
  for (const u of rows) for (const s of [-1, 1]) { turned(Y, P(u, s * half, 0), [[0.34, -0.3], [0.33, 0.16], [0.22, 0.24]], [5, 8, 12][D], (p) => mossy(Y, p, STONE[1], age * 0.6)); stick(Y, P(u, s * half, 0.2), P(u, s * half, h0 + 0.15), 0.17, 0.155, c(s + u), { sides: [5, 7, 10][D] }); }
  for (const u of rows) { timber(Y, P(u, -half - 0.75, h0 - 0.05), P(u, half + 0.75, h0 - 0.05), 0.24, 0.3, c(5)); timber(Y, P(u, -half - 0.1, h0 - 0.62), P(u, half + 0.1, h0 - 0.62), 0.16, 0.2, c(6)); if (D) for (const t of [-0.33, 0, 0.33]) timber(Y, P(u, t * half * 2, h0 - 0.55), P(u, t * half * 2, h0 - 0.15), 0.12, 0.1, c(7 + t), U); }
  if (deep) for (const s of [-1, 1]) timber(Y, P(-deep - 0.4, s * half, h0 + 0.02), P(deep + 0.4, s * half, h0 + 0.02), 0.2, 0.26, c(9 + s));
  let y = h0 + 0.28, L = 2 * half + 2.3, W = 2 * deep + 2.1;
  for (let k = 0; k < roofs; k++) {
    // brackets under the eaves: short arms crossing, one over the other
    if (D) for (let i = 0, m = Math.round(L / (D === 2 ? 0.62 : 1.3)); i <= m; i++) { const t = lerp(-L / 2 + 0.75, L / 2 - 0.75, i / m); timber(Y, P(-W / 2 + 0.55, t, y - 0.1), P(W / 2 - 0.55, t, y - 0.1), 0.1, 0.13, c(i + k * 7)); }
    const rise = W * r_(R, 0.3, 0.42), lift = r_(R, 0.28, 0.6), top = k === roofs - 1; tiled(Y, P, y, L, W, rise, lift, tile, { sag, left, moss: age * (left ? 0.9 : 0.4), id: k * 13 + Y.ph, wood });
    if (!top) { const b = 0.62 * rise, e = r_(R, 0.75, 1.05), l = L * 0.3, v = Math.max(0.42, W * 0.17); for (const s of [-1, 1]) quad(Y.m, [P(s * v, -l, y + b * 0.6), P(s * v, l, y + b * 0.6), P(s * v, l, y + rise + e), P(s * v, -l, y + rise + e)], mul(U, s), tone(wood[0], 0.7), 0.4), quad(Y.m, [P(-v, s * l, y + b * 0.6), P(v, s * l, y + b * 0.6), P(v, s * l, y + rise + e), P(-v, s * l, y + rise + e)], mul(T, s), tone(wood[0], 0.62), 0.4), [-1, 1].forEach((q) => stick(Y, P(q * v, s * l, y + b * 0.5), P(q * v, s * l, y + rise + e), 0.1, 0.09, c(k + q + s)));
      // its walls: boards upright, and between two posts a window of paper behind bars (lit, when somebody is in), torn where nobody mends
      if (D) for (const s of [-1, 1]) { const y0 = y + b * 0.6 + 0.3, y1 = y + rise + e - 0.1, at = (t: number, h: number, o: number) => P(s * (v + o), t * l, lerp(y0, y1, h)), n = mul(U, s), nb = D === 2 ? 5 : 2, wi = 0.42, on = !left && Y.lit > 0.02;
        for (const z of [-1, 1]) { for (let i = 0; i < nb; i++) { const [t0, t1] = [lerp(wi + 0.05, 0.97, i / nb), lerp(wi + 0.05, 0.97, (i + 0.88) / nb)]; quad(Y.m, [at(z * t0, -0.2, 0.02), at(z * t1, -0.2, 0.02), at(z * t1, 1.05, 0.02), at(z * t0, 1.05, 0.02)], n, tone(c(i * 3 + z + k * 5 + s), 0.86), 0.7); } timber(Y, at(z * wi, -0.2, 0.05), at(z * wi, 1.05, 0.05), 0.1, 0.1, c(z + k * 3), n); }
        for (const h of [0.12, 0.92]) timber(Y, at(-wi, h, 0.05), at(wi, h, 0.05), 0.07, 0.08, c(h * 9 + k)); const [nx, ny] = D === 2 ? [6, 3] : [3, 1]; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { if (left && h1(i * 3.1 + j * 7.3 + k + s) < 0.4) continue; const g = 0.12, [t0, t1, h0, h1y] = [lerp(-wi, wi, (i + g) / nx), lerp(-wi, wi, (i + 1 - g) / nx), lerp(0.16, 0.88, (j + g) / ny), lerp(0.16, 0.88, (j + 1 - g) / ny)]; quad(on ? Y.glow : Y.m, [at(t0, h0, 0.03), at(t1, h0, 0.03), at(t1, h1y, 0.03), at(t0, h1y, 0.03)], n, mix(tone(hex("#d6c9a6"), 0.86 + 0.14 * h1(i * 5 + j * 3 + k)), hex("#ffc070"), on ? 0.6 * Y.lit : 0), 0.75); } }
      y += rise + e; L *= r_(R, 0.68, 0.82); W *= r_(R, 0.7, 0.85); }
  }
  // what hangs in it: a paper light, or a bell of bronze
  const a = P(0, 0, h0 - 0.72); if (!deep) a[1] += 0.0; if (h1(Y.ph * 3.7) < 0.6 && !left) { stick(Y, add(a, [0, 0.3, 0]), a, 0.012, 0.012, wood[0], { sides: 3 }); const on = Y.lit > 0.02; if (deep) timber(Y, P(-deep, 0, h0 - 0.4), P(deep, 0, h0 - 0.4), 0.12, 0.14, c(3)); const m = on ? Y.glow : Y.m; sheet(m, steps(0, TAU, [6, 9, 14][D]), steps(0, 1, [2, 4, 8][D]), (u, v) => add(a, [Math.cos(u) * 0.24 * Math.sin(Math.PI * (0.15 + 0.7 * v)) ** 0.6, -0.55 * v, Math.sin(u) * 0.24 * Math.sin(Math.PI * (0.15 + 0.7 * v)) ** 0.6]), (u) => [Math.cos(u), 0, Math.sin(u)], (_p, _u, v) => mix(tone(hex("#b5523a"), 0.85 + 0.2 * ((v * 8) % 1)), hex("#ffb45c"), on ? 0.6 * Y.lit : 0)); }
}
/** A roof of tiles across the way: its ridge from side to side, hollow in its fall, its corners lifted; holes and grass in it where nobody mends. */
function tiled(Y: Yard, P: (u: number, t: number, y: number) => V3, y: number, L: number, W: number, rise: number, lift: number, cs: V3[], o: { sag: number; left: boolean; moss: number; id: number; wood: V3[] }) {
  const D = Y.detail, nu = [4, 12, Math.round(L / 0.13)][D], nv = [2, 4, 9][D], f = (s: number, u: number, v: number, up = 0): V3 => { const a = Math.abs(2 * u - 1); return P((s * W * 0.5) * v, (2 * u - 1) * (L / 2) * lerp(0.84, 1, v), y + rise * (1 - v) ** 1.45 + lift * a ** 3.2 * (0.25 + 0.75 * v) - o.sag * Math.sin(Math.PI * u) * (1 + h1(o.id)) + up); };
  const hole = (s: number, u: number, v: number) => o.left && D > 0 && Math.hypot((u - 0.3 - 0.4 * h1(o.id + s)) * L, (v - 0.75) * W * 0.5) < 0.28 + 0.4 * h1(o.id * 3 + s) + 0.14 * Math.sin(u * 40);
  for (const s of [-1, 1]) {
    const O = (u: number, v: number): V3 => { const a = f(s, u, clamp(v)), b = f(s, u, clamp(v + 0.1)), d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as V3, l = Math.hypot(d[0], d[2]) || 1; return norm([(-d[1] * d[0]) / l, l, (-d[1] * d[2]) / l]); };
    sheet(Y.m, steps(0, 1, nu), steps(0, 1, nv), (u, v) => f(s, clamp(u), clamp(v), D === 2 ? 0.045 * (Math.round(u * nu) % 2) : 0), O, (p, u, v) => { const k = h1(Math.floor(u * nu * 0.5) * 3.1 + Math.floor(v * nv) * 7.7 + o.id); return mix(tone(ramp(cs, 0.3 + 0.45 * k + 0.15 * (Math.round(u * nu) % 2)), 0.9 + 0.2 * v), ramp(MOSS, k), o.moss * smooth(0.35, 0.8, 0.45 + 0.4 * Math.sin(p[0] * 1.7 + p[2] * 2.3 + o.id) + 0.3 * (k - 0.5))); }, { skip: (u, v) => hole(s, u, v) });
    sheet(Y.m, steps(0, 1, [2, 5, 10][D]), [0, 0.5, 1], (u, v) => f(s, clamp(u), clamp(v), -0.07), () => [0, o.left ? 1 : -1, 0], (_p, u, v) => (o.left && hole(s, u, v) ? tone(o.wood[1], 0.8 + 0.3 * h1(Math.floor(u * 30))) : tone(o.wood[0], 0.55)), { open: () => 0.4 });
    const e = steps(0, 1, [2, 6, 14][D]); for (let i = 0; i + 1 < e.length; i++) { const n = O(0.5, 1); quad(Y.m, [f(s, e[i], 1, 0.05), f(s, e[i + 1], 1, 0.05), f(s, e[i + 1], 1, -0.14), f(s, e[i], 1, -0.14)], [n[0] * 3, 0, n[2] * 3], [cs[2], cs[2], cs[0], cs[0]], 0.9); }
    for (const u of [0, 1]) for (let j = 0, m = [1, 2, 4][D]; j < m; j++) { const a = f(s, u, j / m, 0.06), b = f(s, u, (j + 1) / m, 0.06), q = f(s, 0.5, 0.5), z: V3 = [a[0] - q[0], 0, a[2] - q[2]]; quad(Y.m, [a, b, add(b, [0, -0.22, 0]), add(a, [0, -0.22, 0])], z, o.wood[1], 0.85); }
  }
  // the gables closed with boards; the ridge, its ends turned up
  for (const u of [0.07, 0.93]) quad(Y.m, [f(-1, u, 0.62, -0.1), f(1, u, 0.62, -0.1), f(1, u, 0.0, -0.08)], (() => { const a = f(1, u, 0), b = f(1, 0.5, 0); return [a[0] - b[0], 0, a[2] - b[2]] as V3; })(), tone(o.wood[1], 0.75), 0.6);
  const m = [2, 5, 10][D]; for (let i = 0; i < m; i++) stick(Y, f(1, i / m, 0, 0.1), f(1, (i + 1) / m, 0, 0.1), 0.12, 0.12, cs[i % 2 ? 1 : 2]); for (const u of [0, 1]) { const a = f(1, u, 0, 0.1), b = f(1, u ? 0.9 : 0.1, 0, 0.1), d = norm([a[0] - b[0], 0.35 * Math.hypot(a[0] - b[0], a[2] - b[2]), a[2] - b[2]]); stick(Y, a, add(along(a, d, 0.26), [0, 0.2, 0]), 0.12, 0.05, cs[2]); }
  if (o.left && D) for (let i = 0; i < [0, 14, 44][D]; i++) { const s = i % 2 ? 1 : -1, u = 0.08 + 0.84 * h1(i * 3.1 + o.id), v = h1(i * 5.7 + o.id); if (hole(s, u, v)) continue; const b = f(s, u, v); dab(Y.leaf, b, add(b, [0.1 * (h1(i) - 0.5), 0.2 + 0.25 * h1(i * 7), 0.1]), azel(i, 0), D === 2 ? 0.07 : 0.16, UP, MOSS[0], MOSS[2], 0.4, 0.8); }
}

/** One lantern by itself, by a path or a field. */
const stonelantern: Model = (seed, P) => { const Y = yard(seed, P), R = rng(Math.floor(seed) * 211 + 3), h = num(P.h, r_(R, 1.0, 2.1)), age = num(P.age, R()); lantern(Y, [0, 0, 0], R() * 0.5, h, seed * 3.7 + 1, Y.lit, age); return built(Y, [0, 0], 0.4); };

export const RICE_BUDGET: Record<string, number[]> = { lanternsteps: [4200, 11600, 33000], stonelantern: [200, 280, 420] };
export const RICE_THINGS: Record<string, Model> = { lanternsteps, stonelantern };

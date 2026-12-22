// A city wound up a hill in one street, after a storm: the hill's summit has come loose and floats over
// it on chains, and the water that falls from it steps down through the city to the river. One subject,
// open fields round it, four walkers on the road.
import type { Cast, Stage, V3 } from "../stage";
import { KINDS, grass, tree } from "../kit";
import { Mason, PLASTER, spiral, type Hill } from "../city";
import { block, gull } from "../harbour";
import { Mesh, add, along, clamp, cross, hex, lerp, mix, norm, rng, smooth, tone } from "../../models/mesh";
import { vnoise } from "../../../vista/common";

const n01 = (x: number, z: number, k: number) => vnoise(x + 4000, z + 4000, k),
  TAU = Math.PI * 2;
const HILL: Hill = { c: [-14, 0, -330], a0: 0.3, turns: 6.2, r: [150, 30], h: [7, 106], shift: [36, -10] };
const S = spiral(HILL);
const EYE: V3 = [18, 15.6, 60];
/** Where the water leaves each turn of the street, from the bottom: it works its way across the city. */
const FALLS = [-0.24, -0.03, 0.2, 0.43, 0.66, 0.92];

// ---- The land: a knoll to stand on, the plain, a river, hills far off.
const path = (pts: [number, number][]) => (x: number, z: number) => {
  let best = 1e9,
    s = 0;
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i],
      u = clamp(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)),
      d = Math.hypot(x - lerp(ax, bx, u), z - lerp(az, bz, u));
    if (d < best) { best = d; s = i - 1 + u; }
  }
  return [best, s];
};
const curve = (p: [number, number][], n = 8): [number, number][] => {
  const o: [number, number][] = [],
    g = (i: number) => p[clamp(i, 0, p.length - 1)];
  for (let i = 0; i < p.length - 1; i++) for (let j = 0; j < n; j++) {
    const t = j / n, f = (k: 0 | 1) => 0.5 * (2 * g(i)[k] + (g(i + 1)[k] - g(i - 1)[k]) * t + (2 * g(i - 1)[k] - 5 * g(i)[k] + 4 * g(i + 1)[k] - g(i + 2)[k]) * t * t + (3 * g(i)[k] - g(i - 1)[k] - 3 * g(i + 1)[k] + g(i + 2)[k]) * t ** 3);
    o.push([f(0), f(1)]);
  }
  o.push(p[p.length - 1]);
  return o;
};
const GATE = S.at(0, 4),
  ROAD = curve([[-12, 48], [2, 37], [13, 27], [24, 12], [38, -14], [47, -60], [52, -112], [GATE[0] + 4, GATE[2] + 26], [GATE[0], GATE[2]]]),
  foot = S.at(S.turnAt(FALLS[0], 0), 6),
  RIVER = curve([[foot[0], foot[2]], [foot[0] - 2, foot[2] + 26], [-52, -112], [-40, -74], [-92, -44], [-190, -30], [-300, -60]]),
  road = path(ROAD),
  river = path(RIVER);
function y(x: number, z: number): number {
  let h = 2.2 + 2.4 * (n01(x / 70, z / 70, 11) - 0.5) + 0.5 * (n01(x / 13, z / 13, 12) - 0.5);
  // the knoll
  h = Math.max(h, 0) + 9.5 * smooth(-42, 26, z + 14 * (n01(x / 30, 7, 13) - 0.5)) * smooth(75, 20, x) * smooth(-160, -40, x);
  // the hill under the city
  let up = 0, d = 0;
  for (let i = 0; i < 3; i++) {
    d = Math.hypot(x - HILL.c[0] - 36 * up, z - HILL.c[2] + 10 * up);
    up = smooth(146, 26, d) ** 1.2;
  }
  h = Math.max(h, lerp(-10, 92, up));
  if (d < 175) h = lerp(3.2, h, smooth(120, 175, d) + (d < 120 ? 0 : 0)) + (d < 120 ? h - 3.2 : 0);
  // far hills under the storm
  const far = smooth(520, 1500, Math.hypot(x, z + 100));
  if (far > 0) {
    // ridges, sharp at the crest
    let r = 0, a = 1, f = 1 / 520, w = 1;
    for (let i = 0; i < 8; i++) { const n = (1 - Math.abs(2 * n01(x * f + i * 7, z * f, 14 + i) - 1)) ** 2 * w; r += n * a; w = clamp(n * 1.8); a *= 0.52; f *= 2.05; }
    h += far * 300 * r * (0.35 + 0.65 * smooth(100, 1000, Math.abs(x + 40)));
  }
  const [rd] = river(x, z);
  const wide = 7 + 9 * smooth(-160, -110, z);
  if (rd < wide * 3.4) h = Math.min(h, lerp(-1.6, h, smooth(wide * 0.7, wide * 3.2, rd + 3 * (n01(x / 9, z / 9, 16) - 0.5)) ** 0.8));
  return h;
}
/** The plain's fields: a patchwork with hedges between. */
const field = (x: number, z: number) => {
  const a = 0.35, u = x * Math.cos(a) + z * Math.sin(a) + 14 * n01(x / 60, z / 60, 21), v = z * Math.cos(a) - x * Math.sin(a) + 14 * n01(x / 60, z / 60, 22),
    i = Math.floor(u / 46), j = Math.floor(v / 34),
    e = Math.min(u - i * 46, (i + 1) * 46 - u, v - j * 34, (j + 1) * 34 - v);
  return { k: n01(i * 3.7, j * 5.3, 23), e, stripe: Math.sin(((i + j) % 2 ? u : v) * 2.2) };
};
const FIELDS = ["#c9a24a", "#d8b45c", "#7f8f42", "#b98f3e", "#95994c", "#a5853f"].map(hex);
/** Cloud shadow, 0 to 1: the plain between the knoll and the walls, and in patches far off. */
const gloom = (x: number, z: number) => {
  const D = Math.hypot(x, z + 100), w = n01(x / 90, z / 60, 24);
  return Math.max(smooth(-14, -40, z + 22 * (w - 0.5)) * smooth(-196, -166, z + 30 * (w - 0.5)), smooth(260, 420, D) * smooth(0.42, 0.62, n01(x / 330, z / 330, 25)));
};
const DIM = "#6f7f98";
const colour = (x: number, z: number, h: number, slope: number): V3 => {
  const c = daylit(x, z, h, slope), g = gloom(x, z), k = hex(DIM);
  return [c[0] * lerp(1, k[0], g), c[1] * lerp(1, k[1], g), c[2] * lerp(1, k[2], g)];
};
const daylit = (x: number, z: number, h: number, slope: number): V3 => {
  const q = n01(x / 3, z / 3, 31), D = Math.hypot(x - EYE[0], z - EYE[2]);
  let c = mix(hex("#8b8f44"), hex("#b79a4a"), n01(x / 16, z / 16, 32));
  if (z < -34) {
    const f = field(x, z);
    const g = tone(FIELDS[Math.floor(f.k * 5.99)], 1 + 0.07 * f.stripe * smooth(260, 60, D));
    c = mix(mix(hex("#59682f"), c, 0.3), g, smooth(0.8, 2.4, f.e) * smooth(-34, -60, z));
  }
  const [rd] = road(x, z);
  const rut = smooth(0.32, 0.1, Math.abs(rd - 0.95)), crown = smooth(0.45, 0.2, rd) * smooth(0.35, 0.6, n01(x / 1.6, z / 1.6, 34));
  c = mix(mix(mix(mix(hex("#cdb488"), hex("#ab8f64"), n01(x / 0.7, z / 0.7, 35)), hex("#8f754f"), 0.6 * rut), hex("#8f9148"), 0.7 * crown), c, smooth(1.5, 2.3, rd + 0.8 * (q - 0.5)));
  const [vd] = river(x, z);
  if (vd < 40 && h < 2.4) c = mix(mix(hex("#a39a74"), hex("#6f7a3e"), smooth(0.2, 0.8, h)), c, smooth(1.2, 2.2, h));
  if (Math.hypot(x, z + 100) > 500) c = mix(c, mix(hex("#4f5f52"), hex("#6f7a68"), n01(x / 60, z / 60, 33)), smooth(500, 900, Math.hypot(x, z + 100)));
  const bed = h / 24 + 1.6 * n01(x / 260, z / 260, 36) + 0.5 * n01(x / 40, h / 30, 37);
  c = mix(c, tone(mix(hex("#7c7f88"), hex("#a39f9a"), n01(Math.floor(bed) * 3.3, 5, 38)), 1 - 0.22 * smooth(0.7, 1, bed - Math.floor(bed))), smooth(0.4, 0.8, slope));
  return tone(c, 0.9 + 0.2 * q);
};

function build(s: Cast) {
  const R = rng(3),
    M = new Mason(8),
    M2 = new Mason(9),
    pick = <T,>(a: T[]) => a[Math.min(a.length - 1, Math.floor(R() * a.length))],
    near = norm([EYE[0] - HILL.c[0], 0, EYE[2] - HILL.c[2]]),
    seen = (p: V3) => (p[0] - HILL.c[0]) * near[0] + (p[2] - HILL.c[2]) * near[2] > -34,
    turnOf = (d: V3) => (Math.atan2(d[0], d[2]) * 180) / Math.PI;
  M.street(HILL, y, seen);

  // ---- Where the great things stand, so that the houses leave them room.
  const taken: { t: number; w: number }[] = [];
  const keep = (t: number, w: number) => taken.push({ t, w: w / (S.R(t) * TAU) });
  const at = (a: number, k: number) => S.turnAt(a, k);
  // the hall with the dome, on the third turn to the left
  const hall = at(-0.62, 2);
  M.hall(S.at(hall, -14.5), 12, 21);
  keep(hall, 34);
  // towers, few and tall
  for (const [a, k, w, h, top] of [[0.42, 1, 3, 38, "spire"], [-1.12, 1, 2.8, 30, "wall"], [1.32, 2, 2.8, 36, "spire"], [0.1, 3, 2.6, 33, "wall"], [-0.35, 4, 2.4, 30, "spire"], [1.05, 4, 2.2, 26, "dome"], [-1.3, 3, 2.4, 30, "spire"]] as [number, number, number, number, "spire" | "wall" | "dome"][]) {
    const t = at(a, k);
    M.tower(S.at(t, -13), turnOf(S.dir(t)), w, h, { top, roof: top === "dome" ? hex("#6f9c8a") : undefined });
    keep(t, w * 2 + 3);
  }
  // the gate
  M.gate([S.at(0, 3)[0], y(GATE[0], GATE[2]), S.at(0, 3)[2]], turnOf(S.dir(0)));
  // the water's way down: over the edge of each turn, along the street below, over again
  FALLS.forEach((a, k) => {
    const t = at(a, k),
      w = 1.9 + 0.25 * (5 - k);
    keep(t, 10);
    if (k) {
      const land = at(a, k - 1);
      keep(land, 13);
      M.cascade(S.at(t, 0.4, 0.15), S.dir(t), w, S.H(land) + 0.2, 3, EYE);
    } else M.cascade(S.at(t, 0.4, 0.15), S.dir(t), w + 0.3, 0.1, 3.6, EYE);
  });

  // ---- Houses, along the whole street.
  let t = 0.03;
  while (t < HILL.turns - 0.12) {
    const w = lerp(5, 8.4, R()),
      arc = S.R(Math.min(t + 1, HILL.turns)) * TAU,
      mid = t + (w * 0.5) / arc,
      d = S.dir(mid),
      gap = S.gap(mid);
    t += (w * (R() < 0.07 ? 1.4 : 0.95)) / arc;
    if (!seen(S.at(mid)) || taken.some((q) => Math.abs(q.t - mid) < q.w * 0.5 + (w * 0.5) / arc)) continue;
    const depth = lerp(6, 7.6, R()),
      back = Math.max(-gap - 0.3, -20) + depth / 2,
      h = lerp(6.5, 11.5, R()) * (R() < 0.12 ? 1.25 : 1),
      turn = turnOf(d) + 5 * (R() - 0.5);
    M.house(S.at(mid, back), turn, w, depth, h);
    // a lower one before it, by the parapet, now and then
    const row = n01(mid * 14, 3, 61);
    if (gap > 15.5 && row > 0.42 && R() < 0.85) M.house(S.at(mid, -3.6 - 0.8 * R()), turn + 6 * (R() - 0.5), w * 0.92, 5.2, lerp(3, 6.4, R()));
    else if (R() < 0.42) {
      const p = S.at(mid, -2.8);
      s.add(tree(KINDS[pick(["poplar", "oak", "birch"])] ?? KINDS.oak, Math.floor(R() * 999), 120, { h: lerp(4.5, 7, R()), leaf: ["#26402a", "#3b5a2e", "#5c7636"] }), { at: p, tag: "city trees" });
    }
  }

  // ---- The broken summit, the chains, and what has come loose.
  const crag = new Mesh("solid", true),
    N = 40,
    rows: number[][] = [],
    top = S.H(HILL.turns),
    [tx, tz] = S.mid(HILL.turns);
  for (let j = 0; j <= 9; j++) {
    const row: number[] = [];
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * TAU,
        g = n01(Math.cos(a) * 3 + 9, Math.sin(a) * 3 + 9, 41),
        j2 = j / 9,
        r = lerp(31, 17 + 6 * g, Math.min(1, j2 * 1.35)) * (0.92 + 0.2 * n01(Math.cos(a) * 6 + 20, Math.sin(a) * 6 + j * 0.9, 42)),
        h = j < 8 ? top - 13 + j2 * (17 + 17 * g) + 3 * n01(i * 0.9, j * 1.3, 43) : top - 2;
      row.push(crag.v([tx + Math.sin(a) * (j < 8 ? r : r * 0.4), h, tz + Math.cos(a) * (j < 8 ? r : r * 0.4)], mix(mix(hex("#b9ab92"), hex("#8c8274"), n01(i * 1.3, j * 0.8, 44)), hex("#d8cbb0"), 0.4 * j2), [Math.sin(a), 0.3, Math.cos(a)]));
    }
    if (j) for (let i = 0; i < N; i++) crag.quad(rows[j - 1][i], rows[j - 1][i + 1], row[i + 1], row[i]);
    rows.push(row);
  }
  s.add(crag.done(true), { tag: "crag" });
  const rock: V3 = [tx + 4, top + 66, tz + 6];
  s.add(M.loose(rock, 33, 52, { rise: 0.26 }), { tag: "loose summit" });
  for (const [x, z, h, k] of [[-19, 6, 11, 1], [-15, 12, 8, 2], [16, 10, 12, 3], [20, 3, 9, 4], [-6, 16, 7, 5], [8, 15, 6, 6], [-22, -3, 9, 7]]) s.add(tree(KINDS.oak, k + 300, 120, { h, leaf: ["#26402a", "#3b5a2e", "#5c7636"] }), { at: add(rock, [x, 8.2 * (1 - Math.hypot(x, z) / 33) - 0.3, z]), tag: "city trees" });
  // crumbs that came away with it
  for (let i = 0; i < 22; i++) {
    const a = R() * TAU, r = 30 + 16 * R(), k = 0.5 + 2.2 * R() ** 3;
    s.add(M.loose([0, 0, 0], k, k * 1.5, { n: 22, k: i }), { at: add(rock, [Math.sin(a) * r, -4 - 44 * R(), Math.cos(a) * r]), turn: 360 * R(), tag: "loose summit" });
  }
  for (const [a, b, c] of [[-1.25, 0.62, 4], [-0.35, 0.5, 6], [0.75, 0.55, 5], [1.7, 0.62, 4]]) {
    const d: V3 = [Math.sin(a), 0, Math.cos(a)],
      p: V3 = [tx + d[0] * 29, top + 1, tz + d[2] * 29];
    M.tower(p, (a * 180) / Math.PI, 1.7, 7, { top: "wall" });
    M.chain(add(p, [0, 7.5, 0]), add(rock, [d[0] * 30 * b, -22, d[2] * 30 * b]), c, 3.1);
  }
  // its small old palace
  const up = (x: number, z: number): V3 => add(rock, [x, 8.2 * (1 - Math.hypot(x, z) / 33) - 0.3, z]);
  M.hall(up(-3, 2), 6.5, 11);
  M.tower(up(7, 5), 10, 2.1, 22, { top: "spire", roof: hex("#6f9c8a") });
  M.tower(up(-12, 4), 0, 1.8, 15, { top: "dome", roof: hex("#7fae98") });
  M.tower(up(1, -7), 0, 2, 29, { top: "spire", roof: hex("#6f9c8a") });
  for (const [x, z, k] of [[12, 9, 40], [-9, 11, -20], [3, 13, 5]]) M.house(up(x, z), k, 5, 5, 5, { wall: PLASTER[3], roof: hex("#6f9c8a") });
  // the water it sheds, down to the broken top
  M.cascade(add(rock, [29, 0.2, 13]), norm([0.9, 0, 0.4]), 2.2, top - 12, 3, EYE);
  // two more that got away, long ago, and drift off toward the storm
  for (const [x, h, z, r, k] of [[182, 220, -430, 19, 2], [272, 258, -560, 12, 5]] as [number, number, number, number, number][]) {
    s.add(M.loose([x, h, z], r, r * 1.5, { n: 120, k }), { tag: "drifting rocks" });
    for (let i = 0; i < 6; i++) s.add(tree(KINDS.oak, k * 20 + i, 160, { h: r * (0.3 + 0.25 * R()), leaf: ["#26402a", "#3b5a2e", "#5c7636"] }), { at: [x + r * 1.1 * (R() - 0.5), h + 0.2, z + r * 1.1 * (R() - 0.5)], tag: "drifting rocks" });
  }

  // ---- The aqueduct, in from the hills on the right.
  const ta = at(1.42, 2),
    A = S.at(ta, 1, 2);
  M.aqueduct([A[0], A[1], A[2]], [520, 66, -470], y);
  s.add(M.done(), { tag: "city" });

  // ---- The road: poplars, the four, a farm.
  for (let i = 0; i < ROAD.length - 1; i++) {
    const [x, z] = ROAD[i];
    if (z > -36 || z < -164 || i % 2) continue;
    const [x1, z1] = ROAD[i + 1], d = norm([x1 - x, 0, z1 - z]), sd = cross([0, 1, 0], d);
    for (const e of [-1, 1]) {
      const p = along([x, 0, z], sd, e * 4.6);
      s.model("poplar", i * 2 + e + 40, { detail: 1, age: 0.75, crowd: 0.2 }, { x: p[0], z: p[2], scale: 0.42 + 0.12 * R(), turn: 360 * R(), tint: z > -150 ? "#66756a" : "#8f9f78", tag: "poplars" });
    }
  }
  s.model("house", 4, { shape: "cottage", roof: "tile", detail: 1 }, { x: -78, z: -92, turn: -50, tag: "farm" });
  s.model("house", 9, { shape: "cottage", roof: "tile", detail: 1 }, { x: -92, z: -78, turn: -120, tag: "farm" });
  ["#d0402a", "#2f6ea0", "#e6aa2e", "#54844a"].forEach((coat, k) => {
    const i = 21.6 - k * 3.4,
      a = ROAD[Math.floor(i)], b = ROAD[Math.floor(i) + 1], u = i - Math.floor(i),
      px = lerp(a[0], b[0], u) + (k % 2 ? 0.5 : -0.4), pz = lerp(a[1], b[1], u);
    s.model("walker", k + 1, { gait: "walk", cloak: 1, phase: [0.05, 0.55, 0.3, 0.8][k], coat, pack: 1, staff: k % 3 === 0 ? 1 : 0, lantern: 0, detail: 2, head: ["hood", "hat", "hood", "hat"][k] }, { x: px, z: pz, turn: (Math.atan2(b[0] - a[0], b[1] - a[1]) * 180) / Math.PI, scale: 1.25, tag: "the four" });
  });
  for (let i = 0; i < 170; i++) {
    const j = Math.floor(R() * 34), [x, z] = ROAD[j], [x1, z1] = ROAD[j + 1], u = R(), k = 0.02 + 0.045 * R() ** 2, e = (R() < 0.5 ? -1 : 1) * (R() < 0.7 ? 1.4 + 0.6 * R() : 0.3 * R()),
      px = lerp(x, x1, u) + e, pz = lerp(z, z1, u) + 0.4 * e, a = R() * TAU;
    block(M2.stone, [px, y(px, pz) + k * 0.3, pz], [k * 1.4, k * 0.8, k], tone(hex("#cdbd9c"), 0.85 + 0.3 * R()), [Math.cos(a), 0, Math.sin(a)]);
  }
  s.model("pine", 12, { detail: 2, age: 0.8 }, { x: -15, z: 8, scale: 0.8, tint: "#c0bab4", tag: "lone pine" });
  for (const [x, z, k] of [[-120, -60, 3], [60, -20, 5], [-150, -130, 7], [130, -110, 8], [150, -170, 9], [-60, -130, 11], [44, -120, 12]]) s.model(k % 2 ? "oak" : "beech", k, { detail: 1, age: 0.5, crowd: 0.1, season: "summer" }, { x, z, scale: 0.6, tag: "field trees" });

  for (let i = 0; i < 15; i++) {
    const a = i < 8 ? lerp(0.42, 0.95, (i + R()) / 8) : lerp(-1.1, -0.42, (i - 8 + R()) / 7),
      p = S.at(S.turnAt(a, 0), 12 + 22 * R()),
      g = y(p[0], p[2]);
    if (g > 1.2 && road(p[0], p[2])[0] > 7) M2.house([p[0], g, p[2]], turnOf(S.dir(S.turnAt(a, 0))) + 60 * (R() - 0.5), 6 + 2 * R(), 6, 3.4 + 2.4 * R());
  }
  s.add(M2.done(), { tag: "outside the walls", tint: "#a9b0bd" });

  // ---- A few birds, round the loose summit.
  const g = new Mesh("solid", true);
  for (let i = 0; i < 26; i++) {
    const a = R() * TAU, r = 34 + 22 * R();
    gull(g, add(rock, [Math.sin(a) * r, -34 + 50 * R(), Math.cos(a) * r]), [Math.cos(a), 0.1 * (R() - 0.5), -Math.sin(a)], 2.6, R() * 2 - 1, 0.5);
  }
  s.add(g.done(), { tag: "birds" });

  grass(s, 3, 260000, { x: [-70, 90], z: [-60, 62] }, (x, z, q) => {
    if (road(x, z)[0] < 2.3 || river(x, z)[0] < 6) return null;
    const k = n01(x / 11, z / 11, 51);
    return { c: mix(mix(hex("#8f9440"), hex("#d0ab52"), smooth(0.35, 0.65, k)), hex("#e0c070"), 0.25 * q()), h: 0.35 + 0.5 * k, flower: n01(x / 5, z / 5, 52) > 0.66 && q() < 0.25 ? "#c8452e" : undefined };
  }, 130);
}

const scene: Stage = {
  name: "A city after the storm",
  camera: { at: EYE, look: [0, 74, -300], fov: 41 },
  sun: { az: 238, el: 19, color: "#ffd29a", power: 6.4, reach: 285, centre: [-10, 50, -200] },
  sky: { top: "#27364a", low: "#7f909c", clouds: 0.62, cloudColor: "#b3aca4", cloudShade: "#45546a", heaps: 0.42, heapsAt: 23 },
  ambient: { sky: "#8ba6cc", ground: "#8f7c54", power: 1.35 },
  air: { color: "#7e909f", density: 0.0007, base: 0, fall: 160, start: 120, shafts: 0, sky: 0.12 },
  water: { level: 0, shallow: "#7c9a94", deep: "#35596a", ripple: 0.3, size: 460, foam: 0.3 },
  ground: { y, colour, far: 3000, grain: 1.05, fine: [560, 1500, 6] },
  grade: { exposure: 1.02, saturation: 1.08, contrast: 1.08, shadows: "#dfe8ff", lights: "#fff6e6", vignette: 0.3 },
  bloom: 0.8,
  build,
};
export default scene;

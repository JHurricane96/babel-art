// Where the sea fishes. A windy morning on high cliffs, the sun low over the water: a long swell comes in from the right and bursts on the stacks; hundreds of white birds wheel, tip over and fall into the sea like darts. There is something under the
// fish: a whale comes up through all of it, nearly the whole of it out of the water, and goes over on its back. The four stand at the edge, their cloaks out on the wind. We look north (-z) and a little down.
import { billows, gathered, type Billow } from "../billows";
import type { Cast, Stage, V3 } from "../stage";
import { cloths, grasses, type Live, type Tuft } from "../flow";
import { drops, fall, mist, spray, type Hit } from "../river";
import { crests, height, sea, shoreOf, type Sea } from "../sea";
import { breach, jointsOf, whale } from "../whale";
import { fishing } from "../gannet";
import { through } from "../steps";
import { MODELS } from "../../models/index";
import type { MeshData } from "../../models/types";
import { Mesh, clamp, hex, lerp, mix, norm, rng, smooth, tone } from "../../models/mesh";
import { vnoise } from "../../../vista/common";

const n01 = (x: number, z: number, k: number) => vnoise(x + 6000, z + 6000, k), TAU = Math.PI * 2, rad = Math.PI / 180, SECS = 18, sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const EYE0: V3 = [-1.2, 16.8, -1.2], SUN = { az: 25, el: 17 };
// ---- The land: the cliff we stand on, and a high headland that goes off along the left.
const edge = (x: number) => -7.5 + 15 * smooth(1, 14, x) - 16.5 * Math.exp(-(((x + 10.4) / 4.8) ** 2)) - 2 * smooth(-16, -34, x) + 2.4 * (n01(x / 6, 3, 1) - 0.5) + 0.9 * (n01(x / 1.7, 5, 2) - 0.5), HX = (z: number) => -44 + 26 * smooth(-55, -160, z) - 52 * smooth(-175, -260, z) + 60 * smooth(-420, -640, z) + 9 * Math.sin(z / 23) - 60 * smooth(-62, -38, z);
const y = (x: number, z: number): number => {
  const n1 = n01(x / 21, z / 21, 3) - 0.5, n2 = n01(x / 7, z / 7, 4) - 0.5, n3 = n01(x / 2.2, z / 2.2, 5) - 0.5, dn = z - edge(x) + 1.3 * n2 + 0.7 * n3;
  let g = -9 + 1.5 * n1;
  g = Math.max(g, lerp(-9, 11.4 + 0.045 * Math.max(0, dn) + 0.7 * n2 * smooth(0, 5, dn) + 0.16 * n3, 0.45 * smooth(-6.8, -3.6, dn) + 0.43 * smooth(-3.2, -0.6, dn) + 0.12 * smooth(-1.0, 1.4, dn)));
  if (z < -34) {
    const but = Math.abs(n01(z / 24 + 9, 7, 6) - 0.5) * 2, t = HX(z) - x + 15 * n1 + 6 * n2 + 1.4 * n3 - 8 * (1 - but) ** 2, top = lerp(54, 74, n01(x / 70, z / 70, 9)) + 0.1 * clamp(t, 0, 120);
    if (t > -8) g = Math.max(g, -9 + (top + 9) * (0.13 * smooth(-7, -2, t) + 0.28 * smooth(-1.5, 2.2, t) + 0.05 * smooth(2.2, 5, t) + 0.25 * smooth(5, 8, t) + 0.05 * smooth(8, 12, t) + 0.24 * smooth(12, 16.5, t)) + 1.2 * n2);
  }
  return g;
};
// ---- Stacks the sea has left standing.
interface Stack { x: number; z: number; r: number; h: number; seed: number; flat?: number; turn?: number; /** Broken to a point (0 to 1). */ point?: number }
const STACKS: Stack[] = [
  { x: 58, z: -112, r: 13.5, h: 57, seed: 1, flat: 0.72, turn: 0.5 }, { x: 28.5, z: -121, r: 5.6, h: 36, seed: 2, flat: 0.85, turn: 0.2 }, { x: 86, z: -205, r: 9, h: 46, seed: 3, flat: 0.7, turn: 1.1 }, { x: 18, z: -290, r: 8, h: 34, seed: 4, flat: 0.8 },
  { x: 21, z: -37, r: 4.4, h: 7.2, seed: 5, flat: 0.7, turn: 0.4, point: 0.8 }, { x: 26.6, z: -31, r: 3.2, h: 4.0, seed: 6, flat: 0.75, turn: 1.0, point: 0.9 }, { x: 14.4, z: -31, r: 2.4, h: 2.3, seed: 7, flat: 0.7, turn: 2, point: 0.7 }, { x: -22, z: -58, r: 4.6, h: 9, seed: 8, flat: 0.75, point: 0.7 },
];
const BED = ["#7f796c", "#8f8676", "#686459", "#9b9180", "#77716a", "#8a8272"].map(hex), rockAt = (x: number, h: number, z: number): V3 => { const v = h / 2.9 + 1.9 * n01(x / 19, z / 19 + h / 40, 31) + 0.35 * n01(x / 4, z / 4, 33), i = Math.floor(v), c = mix(BED[((i % 6) + 6) % 6], BED[(((i + 1) % 6) + 6) % 6], smooth(0.82, 1, v - i)); return tone(c, 0.82 + 0.36 * n01(x / 2.6 + h * 0.4, z / 2.6, 32)); };
function stack(o: Stack) {
  const m = new Mesh("solid", true), far = o.z < -150, N = far ? 56 : 104, M = far ? 70 : Math.round(60 + 2.1 * o.h), ids: number[][] = [], q = 1 / (o.flat ?? 1), ct = Math.cos(o.turn ?? 0), st = Math.sin(o.turn ?? 0), low = -7,
    at = (i: number, v: number): V3 => {
      const w = (i / N) * TAU, c = Math.cos(w), s = Math.sin(w), h = lerp(low, o.h, v), up = clamp(h / o.h), b = h / 2.3 + 0.7 * n01(c * 1.2 + o.seed, s * 1.2, 41), B = Math.floor(b), bed = lerp(n01(B * 7.3, o.seed * 11, 42), n01((B + 1) * 7.3, o.seed * 11, 42), smooth(0.8, 1, b - B)) - 0.5, lump = n01(c * 1.1 + o.seed * 7, s * 1.1 + h * 0.035, 43) - 0.5, but = Math.abs(n01(c * 2.6 + o.seed * 3, s * 2.6 + 0.02 * h, 44) - 0.5) * 2, fine = n01(c * 7 + o.seed, s * 7 + h * 0.6, 45) - 0.5,
        // cut in by the sea at its foot, broad above that, drawn in towards its top
        pt = o.point ?? 0, r = o.r * (1.02 - (0.3 + 0.55 * pt) * up ** (1.5 - 0.4 * pt) + (0.55 + 0.6 * pt * (1 - up)) * lump - 0.26 * (1 - but) ** 2 + 0.05 * bed + 0.08 * fine - 0.12 * Math.exp(-(((h - 1.2) / 1.8) ** 2)) + 0.16 * smooth(0.5, -4, h)) * (1 - 0.5 * smooth(0.965, 1, up) ** 2), a = r * c * q, d = r * s;
      return [o.x + a * ct - d * st + 0.04 * h * Math.sin(o.seed), h + 0.05 * o.r * lump * up, o.z + a * st + d * ct];
    }, mid = (v: number): V3 => [o.x + 0.04 * lerp(low, o.h, v) * Math.sin(o.seed), lerp(low, o.h, v), o.z];
  for (let j = 0; j <= M; j++) ids.push(Array.from({ length: N + 1 }, (_, i) => {
    const v = j / M, p = at(i, v), U = sub(at(i, Math.min(1, v + 0.006)), at(i, v - 0.006)), W = sub(at(i + 0.6, v), at(i - 0.6, v)), n = norm([U[1] * W[2] - U[2] * W[1], U[2] * W[0] - U[0] * W[2], U[0] * W[1] - U[1] * W[0]]), out = sub(p, mid(v)), f = n[0] * out[0] + n[2] * out[2] < 0 ? -1 : 1, nn = n.map((k) => k * f) as V3, h = p[1];
    // dark and weedy where the tide reaches; streaked white under the ledges where birds sit; green where it is level
    let c = rockAt(p[0], h, p[2]); c = mix(c, hex("#d9d6c6"), 0.6 * smooth(0.6, 0.78, n01((i / N) * 40 + o.seed, h / 9, 46)) * smooth(9, 18, h)); c = mix(c, hex("#6f7a3c"), 0.85 * smooth(0.5, 0.75, nn[1]) * smooth(8, 14, h)); c = mix(c, hex("#3f4438"), 0.8 * smooth(Math.min(3.4, 0.5 * o.h), Math.min(1.6, 0.2 * o.h), h + 1.2 * (n01(i * 0.3, o.seed, 47) - 0.5)));
    return m.v(p, c, nn);
  }));
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) m.quad(ids[j][i], ids[j + 1][i], ids[j + 1][i + 1], ids[j][i + 1]);
  let was = ids[M];
  for (let k = 1; k <= 4; k++) { const f = 1 - k / 4, rowOf = Array.from({ length: N + 1 }, (_, i) => { const e = at(i, 1), c = mid(1), p: V3 = [lerp(c[0], e[0], f), e[1] + 0.05 * o.r * (1 - f * f), lerp(c[2], e[2], f)]; return m.v(p, o.h > 8 ? tone(hex("#74843e"), 0.85 + 0.4 * n01(p[0], p[2], 48)) : rockAt(...p), [0, 1, 0]); }); for (let i = 0; i < N; i++) m.quad(was[i], rowOf[i], rowOf[i + 1], was[i + 1]); was = rowOf; }
  return { mesh: m.done(), at };
}
/** The rock that joins the first two, with the light under it. */
function span(a: V3, b: V3, up: number, r0: number, r1: number) {
  const m = new Mesh("solid", true), N = 40, S = 26, rows: number[][] = [], at = (t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t) + up * Math.sin(Math.PI * t) ** 0.7, lerp(a[2], b[2], t)];
  for (let i = 0; i <= N; i++) { const t = i / N, p = at(t), d = norm(sub(at(Math.min(1, t + 0.01)), at(Math.max(0, t - 0.01)))), side: V3 = norm([-d[2], 0, d[0]]), o: V3 = [side[1] * d[2] - side[2] * d[1], side[2] * d[0] - side[0] * d[2], side[0] * d[1] - side[1] * d[0]], r = lerp(r0, r1, Math.sin(Math.PI * t)); rows.push(Array.from({ length: S }, (_, k) => { const w = (k / S) * TAU, q = r * (0.82 + 0.42 * n01(i * 0.22 + 3, Math.cos(w) * 1.5 + Math.sin(w) * 1.9 + 9, 12)), n: V3 = norm([side[0] * Math.cos(w) + o[0] * Math.sin(w), side[1] * Math.cos(w) + o[1] * Math.sin(w), side[2] * Math.cos(w) + o[2] * Math.sin(w)]), v: V3 = [p[0] + n[0] * q, p[1] + n[1] * q * 0.8, p[2] + n[2] * q]; return m.v(v, mix(rockAt(...v), hex("#6f7a3c"), 0.8 * smooth(0.6, 0.85, n[1])), n); })); }
  for (let i = 0; i < N; i++) for (let k = 0; k < S; k++) m.quad(rows[i][k], rows[i + 1][k], rows[i + 1][(k + 1) % S], rows[i][(k + 1) % S]);
  return m.done();
}

// ---- The sea.
const WHERE: [number, number] = [8.5, -50], B = breach({ t: 9.1, at: WHERE, to: 288, level: 0.4, high: 7.0, roll: 116, size: 1.3 }), IN = B.swims.at(B.in + 0.3).p,
  inStack = (x: number, z: number, more = 0) => STACKS.some((s) => { const dx = x - s.x, dz = z - s.z, c = Math.cos(s.turn ?? 0), k = Math.sin(s.turn ?? 0), a = (dx * c + dz * k) * (s.flat ?? 1), d = -dx * k + dz * c; return Math.hypot(a, d) < s.r * 1.02 + more; }), AREA: Sea["area"] = [-120, -330, 170, 20], shore = shoreOf((x, z) => y(x, z) > -0.4 || inStack(x, z), AREA),
  sdx = Math.sin(SUN.az * rad), sdz = -Math.cos(SUN.az * rad), up = Math.tan(SUN.el * rad);
const SEA: Sea = {
  level: 0, sharp: 0.78, chop: 0.75, area: AREA, from: EYE0, facing: 8, half: 62, reach: [12, 5200],
  trains: [{ to: 238, long: 78, high: 1.5, at: 0.15 }, { to: 226, long: 51, high: 0.82, at: 0.6 }, { to: 252, long: 33, high: 0.5, at: 0.35 }, { to: 214, long: 21, high: 0.3 }, { to: 262, long: 13.5, high: 0.19, at: 0.7 }, { to: 230, long: 8.4, high: 0.12, at: 0.2 }, { to: 246, long: 5.3, high: 0.075, at: 0.5 }],
  rock: shore, lit: (x, z) => { let s = 1; for (const k of STACKS) { if (k.h < 6) continue; const dx = k.x - x, dz = k.z - z, a = dx * sdx + dz * sdz, d = Math.abs(dx * sdz - dz * sdx); if (a > 0 && a * up < k.h * 1.02) s = Math.min(s, smooth(k.r * 0.85, k.r * 1.25, d)); } return s; },
  colours: { deep: "#0d3440", body: "#1d6470", glow: "#4fb59a", foam: "#f4f6f0", skyLow: "#d8d8c0", skyHigh: "#5f97c0" }, sun: { ...SUN, color: "#ffdf9c", power: 6.2 }, ambient: { color: "#a9c4d4", power: 1.7 },
  struck: [{ at: WHERE, t: B.out, hard: 0.55, wide: 5 }, { at: [IN[0], IN[2]], t: B.in, hard: 1.5, wide: 9.5 }],
};
const sheet = height(SEA);

// ---- Where the swell strikes rock: a burst each time a high crest gets there.
const TO = 238 * rad, DIR = [Math.sin(TO), -Math.cos(TO)], FACES: { x: number; z: number; k: number }[] = [
  ...STACKS.filter((s) => s.z > -240).flatMap((s) => (s.r > 5 ? [-0.7, -0.25, 0.25, 0.75] : [-0.4, 0.4]).map((a) => { const c = Math.cos(a), k = Math.sin(a), d = [-DIR[0] * c + DIR[1] * k, -DIR[1] * c - DIR[0] * k]; let r = 0; while (inStack(s.x + d[0] * r, s.z + d[1] * r) && r < 40) r += 0.4; return { x: s.x + d[0] * (r + 0.6), z: s.z + d[1] * (r + 0.6), k: s.r > 5 ? 1 : 0.62 }; })),
  ...Array.from({ length: 13 }, (_, i) => { const z = -64 - 12 * i; let x = 30; while (x > -110 && y(x, z) < -1.5) x -= 0.6; return { x: x + 1.2, z, k: 1.05 }; }),
  ...[-2, 3.5, 8].map((x) => { let z = -40; while (z < 6 && y(x, z) < -1.5) z += 0.5; return { x, z: z - 1, k: 0.6 }; }),
];
const BURSTS = FACES.flatMap((f) => crests(SEA, f.x, f.z, -4, SECS + 0.5, 1.15).map((c) => ({ ...f, ...c }))), HITS: Hit[] = BURSTS.flatMap((b): Hit[] => { const h = 3.4 * (b.high - 0.55) ** 1.35 * b.k; return [0, 1].map((i) => ({ at: [b.x + (i ? 2.2 : -0.6) * DIR[1], b.high * 0.6, b.z - (i ? 2.2 : -0.6) * DIR[0]] as V3, t: b.t + 0.1 + 0.16 * i, go: [-DIR[0] * 3.2, -DIR[1] * 3.2] as [number, number], hard: h * (i ? 0.7 : 1) })); });

// ---- The birds. They fall where the fish are driven up; as the whale comes they swerve out, and then they are back.
// (few, or they are a swarm and one looks at none of them)
const DIVES = ([[1.2, 5, -4], [2.9, -7, 3], [4.0, 9, 5], [5.4, 13, -13], [6.4, -9, -15], [13.4, 8, -2], [14.9, -6, -4]] as const).map(([t, x, z]) => ({ t, at: [WHERE[0] + x, WHERE[1] + z] as [number, number] }));
// (none between us and the whale while it is in the air)
const JW = jointsOf(B.swims), SEEN = Array.from({ length: 40 }, (_, i) => { const t = B.out - 0.3 + i * 0.1; return { t, dirs: t > B.in + 0.6 ? [] : [0, 2, 5, 8, 11, 17, 22].map((k) => { const q = sub(JW(t)[k].p, EYE0), l = Math.hypot(...q); return { d: norm(q), l }; }) }; }),
  hides = (p: V3, t: number) => { const s = SEEN[Math.round((t - B.out + 0.3) / 0.1)]; if (!s) return false; const q = sub(p, EYE0), l = Math.hypot(...q), n = norm(q); return s.dirs.some((e) => l < e.l + 4 && e.d[0] * n[0] + e.d[1] * n[1] + e.d[2] * n[2] > Math.cos(3.6 * rad)); };
const BIRDS = fishing({ hides, n: 34, over: [WHERE[0] + 4, 0, WHERE[1] - 12], wide: 34, high: [13, 28], size: 1.75, dives: DIVES, water: (x, z, t) => sheet(x, z, t).y, seed: 3, shy: { t: B.out, at: WHERE, r: 26 }, clear: { of: EYE0, by: 17 } }),
  MORE = fishing({ n: 15, over: [40, 0, -122], wide: 60, high: [26, 66], size: 2.0, dives: [], water: () => 0, seed: 9 });

// ---- What the whale throws up.
const RW = rng(21), J = jointsOf(B.swims), WHALE: Hit[] = [
  ...Array.from({ length: 12 }, (_, i): Hit => { const a = (i / 12) * TAU; return { at: [WHERE[0] + 2.7 * Math.cos(a), 0.3, WHERE[1] + 2.7 * Math.sin(a)], t: B.out + 0.02 * i, go: [3 * Math.cos(a), 3 * Math.sin(a)], hard: 3.6 }; }),
  // it lies down along its length, and the sea opens on both sides of it
  ...Array.from({ length: 26 }, (_, i): Hit => { const j = J(B.in + 0.25), q = j[Math.min(12, Math.floor((i / 26) * 13))].p, s = i % 2 ? 1 : -1, d = norm(sub(j[0].p, j[12].p)), n = [-d[2] * s, d[0] * s]; return { at: [q[0] + n[0] * 1.4, 0.4, q[2] + n[1] * 1.4], t: B.in + 0.05 + 0.24 * RW(), go: [n[0] * 9, n[1] * 9], hard: 9 + 5 * RW() }; }),
  ...Array.from({ length: 8 }, (): Hit => ({ at: [IN[0] + 5 * (RW() - 0.5), 0.3, IN[2] + 5 * (RW() - 0.5)], t: B.in + 0.7 + 0.5 * RW(), go: [0, 0], hard: 8 + 6 * RW() })),
], RUNOFF = Array.from({ length: 1100 }, () => { const t = B.out + 0.15 + (B.in - B.out) * RW() ** 0.8, j = J(t), k = J(t - 0.05), i = RW() < 0.3 ? 13 + Math.floor(RW() * 10) : Math.floor(RW() * 13), a = RW() * TAU, r = i > 12 ? 0.3 : 1.75 * Math.sin((Math.PI * (i + 1.5)) / 15), p = j[i].p; return { p: [p[0] + r * Math.cos(a), p[1] + r * Math.sin(a) - 0.3, p[2] + r * 0.7 * Math.sin(a * 1.7)] as V3, t, v: [0, 1, 2].map((e) => ((p[e] - k[i].p[e]) / 0.05) * 0.85 + (RW() - 0.5) * 1.6) as V3 }; }).filter((d) => d.p[1] > 0.6);

// ---- White water that boils up: along both sides of the whale as it falls, and where the swell breaks on rock.
const WHITE: Billow[] = (() => {
  const R = rng(33), l: Billow[] = [], j = J(B.in + 0.25), d = norm(sub(j[0].p, j[12].p));
  for (let i = 0; i < 420; i++) {
    const e = 13 * R(), q = j[Math.min(12, Math.floor(e))].p, s = R() < 0.5 ? 1 : -1, late = R() ** 2, thick = Math.sin((Math.PI * (e + 1.6)) / 16), out = (2.5 + 5.5 * R()) * (1 - 0.6 * late), up = (4 + 9.5 * R() ** 0.7) * (0.55 + 0.6 * thick) * (1 - 0.25 * late);
    l.push({ p: [q[0] - d[2] * s * 1.3 * thick, 0.1, q[2] + d[0] * s * 1.3 * thick], t: B.in + 0.02 + 0.5 * late + 0.1 * R(), v: [-d[2] * s * out + 1.5 * (R() - 0.5), up, d[0] * s * out + 1.5 * (R() - 0.5)], r: (0.5 + 1.15 * R() ** 1.6) * (0.7 + 0.5 * thick), life: 1.5 + 1.0 * R(), drag: 0.35 });
  }
  // (where it came up)
  for (let i = 0; i < 90; i++) { const a = R() * TAU, r = 2.2 + 1.2 * R(); l.push({ p: [WHERE[0] + r * Math.cos(a), 0, WHERE[1] + r * Math.sin(a)], t: B.out - 0.1 + 0.5 * R(), v: [3 * Math.cos(a), 2.5 + 4 * R(), 3 * Math.sin(a)], r: 0.35 + 0.6 * R(), life: 1.1 + 0.7 * R(), drag: 0.4 }); }
  for (const b of BURSTS) { const h = 3.4 * (b.high - 0.55) ** 1.35 * b.k; if (h < 0.7) continue; const n = Math.round(14 + 9 * h); for (let i = 0; i < n; i++) { const w = (R() - 0.5) * 8 * b.k * (0.7 + 0.12 * h), up = (3 + 3.3 * Math.sqrt(h)) * (0.3 + 0.8 * R()) * (1 - 0.09 * Math.abs(w)); l.push({ p: [b.x + w * DIR[1], b.high * 0.35, b.z - w * DIR[0]], t: b.t + 0.05 + 0.35 * R() + 0.05 * Math.abs(w), v: [-DIR[0] * (1 + 3 * R()) + w * 0.4 * DIR[1], Math.max(1, up), -DIR[1] * (1 + 3 * R()) - w * 0.4 * DIR[0]], r: (0.45 + 0.8 * R() ** 1.5) * (0.55 + 0.1 * h), life: 1.2 + 0.9 * R(), drag: 0.4 }); } }
  return gathered(l, 2, 0.2, 11);
})();

const YAW = through([[0, 15, 0], [4, 13], [8.6, 7.5], [11, 5.8, 0], [18, 10.5, 0]]), DOWN = through([[0, -6.4, 0], [6, -8.6], [9.4, -7.4, 0], [12, -9.2], [18, -6.8, 0]]);
const camera = (t: number) => { const e = smooth(0, SECS, t), a = YAW(t) * rad, b = DOWN(t) * rad, at: V3 = [EYE0[0] - 1.4 * e, EYE0[1] - 0.4 * e, EYE0[2] - 1.8 * e]; return { at, look: [at[0] + 20 * Math.sin(a) * Math.cos(b), at[1] + 20 * Math.sin(b), at[2] - 20 * Math.cos(a) * Math.cos(b)] as V3 }; };

const WHO = [{ x: -9.9, z: -20.8, coat: "#7a2c20", cloak: "#c63a22", turn: 22, p: { head: "hood", staff: 1 } }, { x: -8.8, z: -20.2, coat: "#6a5228", cloak: "#dca02c", turn: 30, p: { head: "hood", staff: 0 } }, { x: -11.2, z: -21.2, coat: "#2c4460", cloak: "#2f6c9c", turn: 16, p: { head: "bare", staff: 0 } }, { x: -12.3, z: -20.4, coat: "#38502c", cloak: "#4c7c40", turn: 26, p: { head: "hood", staff: 1 } }] as { x: number; z: number; coat: string; cloak: string; turn: number; p: Record<string, string | number> }[];
const TURF = hex("#6f8440"), STRAW = hex("#a89c58");

/** Without its small loose pieces: only those that reach high enough stay (or the sea would leave bits of them in the air). */
const stout = (d: MeshData, keep: (top: number) => boolean): MeshData => {
  const P = d.positions, n = P.length / 3, I = d.indices ?? Uint32Array.from({ length: n }, (_, i) => i), of = Int32Array.from({ length: n }, (_, i) => i), find = (i: number): number => { while (of[i] !== i) i = of[i] = of[of[i]]; return i; }, seen = new Map<string, number>();
  for (let i = 0; i < n; i++) { const k = `${P[3 * i].toFixed(3)},${P[3 * i + 1].toFixed(3)},${P[3 * i + 2].toFixed(3)}`, j = seen.get(k); if (j === undefined) seen.set(k, i); else of[find(i)] = find(j); }
  for (let i = 0; i < I.length; i += 3) (of[find(I[i])] = find(I[i + 1])), (of[find(I[i + 1])] = find(I[i + 2]));
  const top = new Map<number, number>(); for (let i = 0; i < n; i++) { const f = find(i); top.set(f, Math.max(top.get(f) ?? -1e9, P[3 * i + 1])); }
  const out: number[] = []; for (let i = 0; i < I.length; i += 3) if (keep(top.get(find(I[i]))!)) out.push(I[i], I[i + 1], I[i + 2]);
  return { ...d, indices: Uint32Array.from(out) };
};
const lighter = (d: MeshData, k: number): MeshData => ({ ...d, colors: Float32Array.from(d.colors, (v) => Math.min(1, v * k)) });

function flows(s: Cast): Live[] {
  const R = rng(6), tufts: Tuft[] = [], pink: Tuft[] = [];
  for (let i = 0; i < 120000 && tufts.length < 12000; i++) {
    const x = lerp(-34, 12, R()), z = lerp(-25, 4, R()), h = s.ground(x, z), sl = Math.hypot(s.ground(x + 0.4, z) - h, s.ground(x, z + 0.4) - h);
    if (h < 10 || Math.hypot(x - EYE0[0], z - EYE0[2]) < 4.5 || sl > 0.5 || Math.hypot(x - EYE0[0], z - EYE0[2]) < 2.2 || (WHO.some((w) => Math.hypot(w.x - x, w.z - z) < 0.6))) continue;
    const c = tone(mix(TURF, STRAW, R()), 0.85 + 0.5 * R());
    if (n01(x / 3, z / 3, 51) > 0.6 && R() < 0.55) pink.push({ p: [x, h, z], slope: [0, 0], h: 0.17 + 0.1 * R(), c: tone(mix(hex("#d87ca0"), hex("#eeb0c4"), R()), 0.95 + 0.25 * R()).map((v) => v ** 2.2) as V3, plume: 0 });
    else tufts.push({ p: [x, h, z], slope: [0, 0], h: 0.26 * (0.6 + 0.9 * n01(x / 4, z / 4, 16)), c: c.map((v) => v ** 2.2) as V3, plume: 0 });
  }
  return [
    sea(SEA), whale({ ...B.swims, by: { sun: { ...SUN, color: "#ffdf9c", power: 6.2 }, ambient: { color: "#a9c4d4", power: 1.7 }, water: "#3f9f8e", out: B.out } }), BIRDS.live, MORE.live,
    grasses(tufts, { blades: 9, seg: 3, wide: 0.26, seed: 1, thick: 0.012, shadow: false }), grasses(pink, { blades: 7, seg: 3, wide: 0.17, seed: 2, thick: 0.03, shadow: false }),
    cloths(WHO.flatMap((w, i) => { const b = y(w.x, w.z); return [{ at: [w.x, b + 1.44, w.z] as V3, turn: w.turn, colour: w.cloak, long: 1.4, top: 0.46, hem: 1.25, seed: 0.2 + 0.23 * i }, ...(i % 2 ? [] : [{ at: [w.x, b + 1.5, w.z] as V3, turn: w.turn, colour: "#e8d6ac", long: 1.5, top: 0.1, hem: 0.16, seed: 0.7 + 0.1 * i }])]; })),
    billows({ list: WHITE, sun: SUN, fine: 7, pull: 11, colours: { light: "#fff0d0", shade: "#dfe9ea", deep: "#86a9b4" } }),
    spray({ hits: HITS, each: 60, most: 24000, colour: "#f2f4ee", size: 1.3, smear: 0.35, lasts: 0.62 }), spray({ hits: WHALE, each: 170, most: 20000, colour: "#f2f4ee", size: 1.0, smear: 0.35, lasts: 0.7 }),
    spray({ hits: BIRDS.hits, each: 40, most: 5000, colour: "#f4f6f0", size: 2.0, lasts: 0.55 }),
    drops({ from: RUNOFF, size: 0.055, colour: "#f0f4f0", floor: 0.2 }),
    mist({ from: [...BURSTS.filter((b) => b.high > 1.3 && Math.hypot(b.x - EYE0[0], b.z - EYE0[2]) > 45).map((b) => ({ at: [b.x, 2.4 * b.high, b.z] as V3, t: b.t + 0.3, size: 7 * b.k * b.high, rise: 5 * b.k, strength: 0.24 })), ...Array.from({ length: 14 }, (_, i) => ({ at: [IN[0] + 7 * (RW() - 0.5), 1.5 + 3 * RW(), IN[2] + 7 * (RW() - 0.5)] as V3, t: B.in + 0.15 + 0.06 * i, size: 7, rise: 4, strength: 0.26 }))], dark: "#b4c4c8", bright: "#fff4d8", light: () => 0.8, life: 3.4, most: 500 }),
    fall({ top: [HX(-128) - 13, 61, -128], foot: [HX(-128) + 1, 0, -127], wide: 2.6, along: [0.3, 1], strands: 12, colour: "#eef2ee", deep: "#a8b8b8", seed: 4, out: 9 }),
  ];
}

const scene: Stage = {
  name: "Where the sea fishes",
  camera: { ...camera(0), fov: 44 },
  sun: { ...SUN, color: "#ffe2ac", power: 6.4, reach: 120, centre: [-20, 10, -70] },
  sky: { top: "#4585b6", low: "#dfe0cc", glow: "#ffe9b0", glowPower: 0.75, clouds: 0.34, cloudColor: "#fff4de", cloudShade: "#93abc0", heaps: 0.34, heapsAt: 7 },
  ambient: { sky: "#a4c2d6", ground: "#6d6a58", power: 1.6 },
  air: { color: "#a9c6d4", glow: "#ffe6b0", density: 0.00105, base: 0, fall: 60, start: 40, sky: 0.1, shafts: 0.0009 },
  ground: { y, far: 1500, grain: 0.9, fine: [22, 250, 0.9], sheen: 0.4,
    beds: { colours: ["#7f796c", "#8f8676", "#686459", "#9b9180", "#77716a", "#8a8272"], thick: 2.3, from: 0, reach: 700, wild: true },
    colour: (x, z, h, sl) => { let c = mix(mix(TURF, STRAW, 0.7 * n01(x / 7, z / 7, 21)), hex("#54683a"), 0.6 * smooth(0.5, 0.75, n01(x / 23, z / 23, 22))); c = mix(c, hex("#c98aa0"), 0.4 * smooth(0.62, 0.75, n01(x / 3, z / 3, 51)) * smooth(9, 11, h) * smooth(-24, -18, z)); c = mix(c, rockAt(x, h, z), smooth(0.7, 1.2, sl)); return mix(c, hex("#2b2e28"), 0.85 * smooth(3.2, 1.2, h)); } },
  grade: { exposure: 1.02, saturation: 1.1, contrast: 1.1, shadows: "#e0ecf6", lights: "#fff6e0", vignette: 0.32 },
  bloom: 1,
  build(s) {
    const R = rng(5), birds = new Mesh("solid", true), sit = (p: V3, k: number, there: boolean) => { const a = R() * TAU, white = tone(hex("#f4f2ea"), 0.9 + 0.12 * R()); if (!there) return; // (one in three: the rest are only counted, so that the rocks, thrown after them, stay where they were)
      const f = 7, rows: number[][] = []; for (let i = 0; i <= f; i++) { const u = i / f, r = 0.17 * Math.sin(Math.PI * Math.min(1, u * 0.93 + 0.05)) ** 0.7 * k, c: V3 = [p[0] + Math.cos(a) * (u - 0.5) * 0.5 * k, p[1] + (0.16 + 0.5 * u ** 1.5) * k, p[2] + Math.sin(a) * (u - 0.5) * 0.5 * k]; rows.push(Array.from({ length: 6 }, (_, j) => { const w = (j / 6) * TAU, n: V3 = [Math.cos(w) * Math.sin(a), 0.3 + Math.sin(w), -Math.cos(w) * Math.cos(a)]; return birds.v([c[0] + n[0] * r, c[1] + Math.sin(w) * r, c[2] + n[2] * r], i > 5 ? hex("#e6cf98") : white, norm(n)); })); } for (let i = 0; i < f; i++) for (let j = 0; j < 6; j++) birds.quad(rows[i][j], rows[i + 1][j], rows[i + 1][(j + 1) % 6], rows[i][(j + 1) % 6]); };
    for (const o of STACKS) {
      if (o.point) { // (the small ones: broken slabs, wet and dark below)
        const n = o.r > 4 ? 5 : 3;
        // (and one solid lump inside, or the sea shows through between them)
        { const d = [MODELS["painted-boulder-limestone"](o.seed * 3 + 1, { detail: 2 })].flat(); let far = 0, top = -1e9; for (const m of d) for (let j = 0; j < m.positions.length; j += 3) (far = Math.max(far, Math.hypot(m.positions[j], m.positions[j + 2]))), (top = Math.max(top, m.positions[j + 1])); const k = (o.r * 0.74) / far, h = (6 + 0.5 * o.h) / top; for (const q of d) s.add(lighter(q, 1.15), { at: [o.x, -6, o.z], scale: [k, h, k], turn: 50 * o.seed, tint: "#c4bcaa", tag: "rocks" }); }
        for (let i = 0; i < n; i++) { const a = (i / n) * TAU + o.seed, r = i ? o.r * 0.62 : 0, d = [MODELS["painted-outcrop-limestone"](o.seed * 5 + i, { detail: 2 })].flat(), far = (e: number) => Math.max(...d.map((m) => { let q = 0; for (let j = e; j < m.positions.length; j += 3) q = Math.max(q, Math.abs(m.positions[j])); return q; })), h = ((o.h + 3) * (i ? 0.45 + 0.35 * R() : 1)) / far(1), k = (o.r * (i ? 0.62 : 0.85)) / Math.max(far(0), far(2)); for (const q of d) s.add(lighter(stout(q, (top) => top * h - 3 > 2.4), 1.15), { at: [o.x + r * Math.cos(a), -3, o.z + r * Math.sin(a)], scale: [k, h, k], turn: 73 * i + 40 * o.seed, lean: [9 * (R() - 0.5), 9 * (R() - 0.5)], tint: "#c4bcaa", tag: "rocks" }); }
        continue;
      }
      const k = stack(o); s.add(k.mesh, { tag: "stacks" });
      // birds that sit on it: on its ledges, and thick on its top
      if (o.h > 20 && o.z > -250) for (let i = 0; i < (o.r > 10 ? 520 : 220); i++) { const v = clamp(0.3 + 0.7 * R() ** 0.6, 0, 0.985), a = R() * 104, p = k.at(a, v), b = p[1] / 2.3; if (R() < 0.5 && Math.abs(((b % 1) + 1) % 1 - 0.1) > 0.16) continue; sit([p[0], p[1] - 0.1, p[2]], 1.5, i % 3 === 0); }
    }
    s.add(span([30, 20, -120.5], [52, 24, -114], 9, 7.4, 4.4), { tag: "stacks" });
    for (let i = 0, n = 0; i < 9000 && n < 420; i++) { const z = lerp(-60, -230, R()), x = HX(z) + lerp(-20, 6, R()), h = y(x, z); if (h < 14 || h > 66 || Math.hypot(y(x + 0.7, z) - h, y(x, z + 0.7) - h) > 0.75) continue; sit([x, h, z], 1.5, n % 3 === 0); n++; }
    s.add(birds.done(), { tag: "birds", shadow: false });
    for (const [x, z, k, t] of [[-7.3, -19.2, 0.6, 30], [-13.8, -17.6, 0.9, 200], [-5.4, -12.0, 0.6, 80]]) for (const q of [MODELS["painted-boulder-limestone"](Math.round(x * 9 + 90), { detail: 2 })].flat()) s.add(q, { at: [x, y(x, z) - 0.2, z], scale: k, turn: t, tint: "#d8d0bc", tag: "rocks" });
    for (let i = 0; i < 26; i++) { const z = lerp(-7.5, -22.5, (i + R()) / 26); let x = 4; while (x > -16 && y(x, z) < lerp(2.5, 9.6, (i * 0.618) % 1) - 0.9) x -= 0.12; const k = 0.3 + 0.36 * R(); for (const q of [MODELS["painted-outcrop-limestone"](i + 3, { detail: 2 })].flat()) s.add(lighter(q, 1.35), { at: [x - 0.3 * k, y(x, z) - 0.7 * k, z], scale: k, turn: 360 * R(), lean: [18 * (R() - 0.5), -16 * R()], tint: ["#b8b09c", "#a39c8a", "#c4b9a0"][i % 3], tag: "rocks" }); }
  },
  flows,
  moving(s, t) { const k = smooth(B.out + 0.1, B.out + 0.9, t); WHO.forEach((w, i) => s.model("walker", 1 + i, { detail: 2, gait: "stand", cloak: 0, pack: 1, lantern: 0, scarf: 0, coat: w.coat, look: -0.1 + 0.15 * k, ...w.p }, { x: w.x, z: w.z, turn: w.turn - 10 * k, tag: "party" })); },
  film: { secs: SECS, camera, wind: 0.85, blow: [-0.82, 0.42] },
};
export default scene;

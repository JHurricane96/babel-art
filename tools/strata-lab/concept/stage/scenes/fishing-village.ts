// A fishing village in the ribs of a sea giant: the bones stand in two rows out of a cove, houses are
// lashed to them and climb the cliff, and the boats come home up the middle on a windy morning.
import type { Cast, Stage, V3 } from "../stage";
import { grass } from "../kit";
import { Mesh, add, along, at as limbAt, clamp, hex, lerp, mix, mul, norm, rng, smooth, tone, tube } from "../../models/mesh";
import type { Limb } from "../../models/mesh";
import { flues } from "../../models/house";
import { ropeBridge } from "../places";
import { SILVER, Yard, block, dolphin, frame, giant, gull, perched, splash, type Cabin } from "../harbour";
import { vnoise } from "../../../vista/common";

const n01 = (x: number, z: number, k: number) => vnoise(x + 1000, z + 1000, k),
  TAU = Math.PI * 2,
  UP: V3 = [0, 1, 0];
/** The way the wind blows: in from the sea, toward the cliff. */
const WIND = norm([-0.75, 0, 0.5]);

// ---- The land. The cove opens toward -z; the cliff is on the left, open sea on the right.
/** The line of the spine, under water: the boats' lane. */
const axis = (z: number) => 2 + 0.0016 * (18 - z) ** 2;
const shoreX = (z: number) => -15 - 0.03 * (18 - z) + 5 * (n01(z / 17, 3, 11) - 0.5) + 26 * smooth(-95, -190, z);
const bump = (x: number, z: number) => 0.6 * n01(x / 9, z / 9, 21) + 0.3 * n01(x / 3.7, z / 3.7, 22) + 0.1 * n01(x / 1.3, z / 1.3, 23) - 0.5;
/** Ledges in the cliff where houses stand: how high, how far in, how deep. */
const STEPS: [number, number][] = [[0, -3.6], [1.5, 0.15], [5, 1.5], [7.5, 2.1], [10, 6.4], [15, 7.2], [17.5, 13], [22.5, 14.2], [25.5, 21.5], [30, 23], [35, 31], [44, 33.5], [80, 37], [200, 44]];
function y(x: number, z: number): number {
  const inland = shoreX(z) - x + 7 * bump(x, z);
  let h = -3.6 - 1.4 * smooth(0, 30, -inland);
  if (inland > 0) for (let i = 1; i < STEPS.length; i++) if (inland < STEPS[i][0] || i === STEPS.length - 1) {
    const [a, ha] = STEPS[i - 1], [b, hb] = STEPS[i];
    h = lerp(ha, hb, smooth(a, b, inland));
    break;
  }
  if (inland > 6) h += 1.6 * bump(x / 2, z / 2) * smooth(6, 30, inland);
  // the stack with the light on it, islands beyond
  for (const [cx, cz, r, top, k] of [[64, -178, 10, 21, 41], [80, -200, 8, 14, 42], [300, -640, 110, 80, 44], [-330, -900, 200, 150, 45], [-120, -1700, 380, 150, 46], [820, -1500, 300, 150, 47]]) {
    const d = Math.hypot(x - cx, (z - cz) * 1.15) / r + 0.5 * (n01(x / (r * 0.5), z / (r * 0.5), k) - 0.5);
    if (d < 1.25) h = Math.max(h, lerp(-4, top * (0.8 + 0.4 * n01(x / (r * 0.35), z / (r * 0.35), k + 9)), smooth(1.18, r > 100 ? 0.1 : 0.72, d)));
  }
  return h;
}
const slopeAt = (x: number, z: number) => Math.hypot(y(x + 0.5, z) - y(x - 0.5, z), y(x, z + 0.5) - y(x, z - 0.5));
const colour = (x: number, z: number, h: number, slope: number): V3 => {
  const q = n01(x / 2.6, z / 2.6, 31);
  let c = mix(mix(hex("#56703a"), hex("#7d8a48"), n01(x / 9, z / 9, 32)), hex("#a89a5a"), 0.6 * smooth(0.55, 0.75, n01(x / 14, z / 14, 33)));
  c = mix(c, mix(hex("#8d8a86"), hex("#6f7076"), q), smooth(0.7, 1.3, slope));
  if (h < 2.4) c = mix(mix(hex("#b9aa8c"), hex("#948a78"), q), c, smooth(1.5, 2.4, h + q * 0.6));
  if (h < 0.5) c = mix(hex("#5c5a44"), c, smooth(-0.2, 0.5, h));
  return tone(c, 0.9 + 0.2 * q);
};

// ---- The bones.
interface Rib { side: number; z: number; W: number; H: number; limb: Limb }
const RIBS: Rib[] = [];
[[9, 14, 23], [-4, 16, 26], [-17, 17, 27.5], [-30, 16.5, 27], [-43, 15, 25], [-56, 13, 21.5], [-68, 10.5, 17], [-79, 8, 12]].forEach(([z, W, H], i) => {
  for (const side of [-1, 1]) {
    const R = rng(900 + i * 2 + (side > 0 ? 1 : 0)),
      cx = axis(z),
      k = 1 + 0.08 * (R() - 0.5),
      lean = 2.2 * (R() - 0.5),
      pts: V3[] = [[0.42, -5], [0.82, -1], [1.03, H * 0.2], [1.08, H * 0.42], [0.98, H * 0.63], [0.75, H * 0.82], [0.44, H * 0.94], [0.14, H]].map(([a, h], j) => [cx + side * a * W * k, h * k, z + lean * (j / 7) - 1.5 * (j / 7) ** 2 + 0.4 * (R() - 0.5)]),
      p: V3[] = [],
      r: number[] = [],
      rad = [1.25, 1.2, 1.08, 0.98, 0.86, 0.68, 0.46, 0.14].map((q) => q * (0.55 + 0.45 * (H / 26)));
    for (let j = 0; j < pts.length - 1; j++)
      for (let q = 0, n = z > -10 ? 50 : z > -50 ? 28 : 12; q < n; q++) {
        const t = q / n;
        const g = (o: number) => pts[clamp(j + o, 0, pts.length - 1)],
          f = (n: number) => 0.5 * (2 * g(0)[n] + (g(1)[n] - g(-1)[n]) * t + (2 * g(-1)[n] - 5 * g(0)[n] + 4 * g(1)[n] - g(2)[n]) * t * t + (3 * g(0)[n] - g(-1)[n] - 3 * g(1)[n] + g(2)[n]) * t ** 3);
        p.push([f(0), f(1), f(2)]);
        r.push(lerp(rad[j], rad[j + 1], t));
      }
    p.push(pts[7]);
    r.push(rad[7]);
    RIBS.push({ side, z, W, H, limb: { p, r, w: p.map(() => 0) } });
  }
});
/** Where a rib is at a height. */
const ribAt = (i: number, h: number) => {
  const l = RIBS[i].limb;
  let j = 0;
  while (j < l.p.length - 2 && l.p[j + 1][1] < h) j++;
  return { p: mix(l.p[j], l.p[j + 1], clamp((h - l.p[j][1]) / (l.p[j + 1][1] - l.p[j][1]))), r: l.r[j] };
};
function bones(s: Cast) {
  const m = new Mesh("solid", true);
  RIBS.forEach((b, i) => {
    const near = b.z > -50,
      N = b.z > -10 ? 110 : near ? 48 : 22,
      /** Rings to a rib as the noise counts them, however many are drawn. */
      J = 196 / (b.limb.p.length - 1),
      l = b.limb,
      R = rng(70 + i),
      far = l.p.length - 1,
      /** Cracks run along the bone; each has a side, a start, an end. */
      cracks = Array.from({ length: near ? 9 : 4 }, () => [R() * TAU, 0.1 + 0.75 * R(), 0.06 + 0.16 * R(), 0.5 + 0.5 * R()]),
      crack = (j0: number, k: number) => {
        const j = j0 * J;
        let d = 0;
        for (const [a, s0, L, w] of cracks) {
          const u = (j0 / far - s0) / L;
          if (u < 0 || u > 1) continue;
          const g = a + 0.5 * (n01(j * 0.09, a * 9, 58) - 0.5),
            e = Math.abs(((((k / N) * TAU - g) % TAU) + TAU * 1.5) % TAU - Math.PI);
          d = Math.max(d, w * smooth(0.075, 0.02, e) * Math.sin(Math.PI * u) ** 0.5);
        }
        return d;
      };
    tube(m, l, N, (j0, k, p) => {
      const j = j0 * J,
        a = (k / N) * TAU,
        n = n01(p[0] * 0.8 + p[2], p[1] * 0.35, 51),
        grain = n01(Math.cos(a) * 7 + 20, Math.sin(a) * 7 + j * 0.05, 52),
        fine = 0.6 * n01(Math.cos(a) * 16 + 40, Math.sin(a) * 16 + j * 0.16, 56) + 0.4 * n01(Math.cos(a) * 44 + 90, Math.sin(a) * 44 + j * 0.3, 59);
      let c = mix(mix(hex("#f0e6cf"), hex("#d3c3a2"), smooth(0.3, 0.75, n)), hex("#a48f72"), 0.55 * smooth(0.52, 0.78, grain));
      c = tone(c, 0.8 + 0.34 * fine);
      // small pits
      c = mix(c, hex("#7d6c54"), 0.6 * smooth(0.8, 0.88, n01(Math.cos(a) * 24 + 60, Math.sin(a) * 24 + j * 0.7, 60)));
      c = mix(c, hex("#b98a34"), 0.5 * smooth(0.66, 0.74, n01(p[1] * 0.7 + 9, p[0] * 0.7 + p[2] * 0.6, 53)) * smooth(0.35, 0.6, fine));
      c = mix(c, hex("#9a9c86"), 0.4 * smooth(0.66, 0.74, n01(p[1] * 0.9 + 40, p[0] * 0.9 + p[2] * 0.8, 57)) * smooth(0.6, 0.4, fine));
      c = mix(c, hex("#7a7f52"), 0.65 * smooth(4.2, 1.4, p[1] + 3.4 * n));
      c = mix(c, hex("#4a4034"), 0.8 * crack(j0, k));
      return mix(c, hex("#343c30"), 0.92 * smooth(1.5, 0.4, p[1] + 1.4 * (fine - 0.5)));
    }, {
      relief: (j0, k, p) => {
        const j = j0 * J,
          a = (k / N) * TAU;
        return 1 + 0.12 * (n01(p[0] * 1.1 + p[2] * 0.9, p[1] * 0.4, 54) - 0.5) + 0.075 * (n01(Math.cos(a) * 5 + 20, Math.sin(a) * 5 + j * 0.03, 55 + i) - 0.5) + 0.03 * (n01(Math.cos(a) * 14 + 40, Math.sin(a) * 14 + j * 0.12, 56) - 0.5) - 0.09 * crack(j0, k);
      },
    });
    // barnacles and weed at the tide line
    if (b.z > -35) for (let k = 0; k < 170; k++) {
      const h = 0.15 + 2.6 * R() ** 1.7,
        q = ribAt(i, h),
        a = R() * TAU,
        o: V3 = [Math.cos(a), 0.15, Math.sin(a)],
        z = 0.05 + 0.09 * R();
      if (k % 5) tube(m, { p: [along(q.p, o, q.r * 0.96), along(q.p, o, q.r * 0.98 + z)], r: [z, z * 0.45], w: [0, 0] }, 7, () => tone(hex("#cfc8b4"), 0.75 + 0.3 * R()), { capColour: hex("#5a5448") });
      else tube(m, { p: [along(q.p, o, q.r * 0.98), along(along(q.p, o, q.r + 0.09), UP, -0.35), along(along(q.p, o, q.r + 0.05), UP, -0.6 - 0.7 * R())], r: [0.05, 0.06, 0.01], w: [0, 0, 0] }, 5, () => hex("#4c5a2c"));
    }
  });
  s.add(m.done(true), { tag: "ribs" });
}

// ---- What they have built.
const EYE: V3 = [-3, 8.6, 27];
const ROOFS = [["#6d7078", "#7d7f84", "#5c6068", "#8b8780"], ["#8a5a44", "#9c6a4e", "#74503f", "#a87c5c"], ["#6f7a58", "#7f8866", "#5f6a50", "#8f8a68"], ["#4f6a78", "#5f7c88", "#46606c", "#7a8c90"]],
  WALLS = [["#9a9184", "#ada18d", "#857a6c", "#bcae95"], ["#8c5140", "#9c5e48", "#7c4a3c", "#a06a52"], ["#d8cdb4", "#cbbfa4", "#e2d8c2", "#b9ab8e"], ["#4f7480", "#5b828c", "#46666f", "#7a9698"], ["#b98f4e", "#c69c5a", "#a57e44", "#cda968"]],
  DOORS = ["#3f7f86", "#a83f2c", "#d8a03c", "#e4dcc6", "#4f6a3f"];
const sum = (n: number) => (r: number) => Math.min(n - 1, Math.floor(r * n));
export function build(s: Cast) {
  const R = rng(5),
    Y = new Yard(11, WIND),
    Y2 = new Yard(12, WIND),
    smoke: V3[] = [];
  bones(s);
  const cabin = (at: V3, turn: number, k: number, o: Partial<Cabin> = {}) => {
    const d = Math.hypot(at[0] - EYE[0], at[2] - EYE[2]),
      pick = <T,>(a: T[]) => a[sum(a.length)(R())],
      gable = R() < 0.6,
      side = ["left", "right"] as const,
      c: Cabin = {
        at, turn, w: lerp(3.2, 4.8, R()) * k, d: lerp(3.4, 5, R()) * k, h: lerp(2.5, 4.4, R() ** 1.4) * k, rise: lerp(1.5, 2.7, R()) * k, gable, upright: R() < 0.45,
        wall: pick(WALLS), roof: pick(ROOFS), door: pick(DOORS), detail: d < 32 ? 2 : d < 75 ? 1 : 0, lean: 0.05 * (R() - 0.5),
        chimney: R() < 0.6 ? [lerp(-0.5, 0.5, R()), -0.4] : undefined,
        ...o,
      };
    if (!c.windows) {
      const sh = R() < 0.5 && c.w > 3.9 ? pick(DOORS) : undefined;
      c.windows = [{ side: "front", u: 0.5, v: 0.52, s: 0.72, shutters: sh }, { side: side[0], u: -0.35, v: 0.55, s: 0.7 }, { side: side[0], u: 0.4, v: 0.55, s: 0.7 }, { side: side[1], u: 0, v: 0.55, s: 0.75 }];
      if (c.h > 3.3) c.windows.push({ side: "front", u: 0, v: 0.86, s: 0.6 }, { side: side[1], u: 0.4, v: 0.86, s: 0.55 });
    }
    const top = Y.cabin(c);
    if (top && (o.chimney || R() < 0.6)) smoke.push(top);
    return c;
  };
  const folk = (x: number, h: number, z: number, turn: number, o: Record<string, unknown> = {}) => {
    const k = R();
    s.model("walker", Math.floor(R() * 999), { gait: "stand", phase: R(), cloak: 0, pack: 0, staff: 0, lantern: 0, head: R() < 0.6 ? "hat" : "hood", coat: ["#a8432e", "#35607c", "#d9a63c", "#5a6e44", "#8a6440", "#6a4a5c", "#3f7f7c"][Math.floor(k * 7)], ...o }, { x, z, y: h, turn, scale: 1.12, tag: "people" });
  };

  // ---- On the bones: decks round them, hung with ropes from higher up, a cabin or two on each.
  const perch = (i: number, h: number, w: number, d: number, out: number, o: { rails?: string; house?: Partial<Cabin> | null; hz?: number; hx?: number; k?: number; posts?: boolean; turn?: number } = {}) => {
    const b = RIBS[i],
      q = ribAt(i, h),
      up = ribAt(i, h + 5.5),
      low = ribAt(i, h - 3.4),
      c: V3 = [q.p[0] + b.side * out, h, q.p[2]],
      f = Y.deck(c, o.turn ?? 0, w, d, { rails: o.rails ?? "fblr", bed: o.posts ? y : undefined, fine: o.posts });
    Y.lash([q.p[0], h - 0.35, q.p[2]], UP, q.r + 0.1, 8, 0.07);
    Y.lash(up.p, UP, up.r + 0.08, 5, 0.05);
    for (const x of [-1, 1]) for (const z of [-1, 1]) {
      const e = f.at(x * (w / 2 - 0.2), 0, z * (d / 2 - 0.2));
      if (!o.posts) Y.rope(e, up.p, 0.12, 0.035, 5);
      if (!o.posts) Y.pole(add(low.p, [0, 0, z * low.r * 0.6]), add(e, [0, -0.2, 0]), 0.12);
    }
    if (o.house !== null) cabin(f.at(b.side * (o.hx ?? 1.1), 0, o.hz ?? -0.6), o.turn ?? 0, o.k ?? 0.86, o.house);
    return { f, c };
  };
  // near left: roof and washing below the eye
  const At = -66,
    A = frame([RIBS[0].limb.p[0][0] - 5.1, 2.5, 7.4], At + 90),
    bed = y(A.o[0], A.o[2]) - 0.3;
  s.model("house", 5, { shape: "stilt", stilts: 2.5 - bed, detail: 2, roof: "shingle" }, { x: A.o[0], z: A.o[2], y: bed, turn: At, tint: "#e2e6fa", tag: "near house" });
  const B = perch(1, 6.2, 6.4, 6, 2.2, { house: { w: 3.8, d: 3.8, h: 3.4, rise: 2.4, gable: true, wall: WALLS[3], roof: ROOFS[1], chimney: undefined, detail: 2 } });
  const C = perch(3, 8.8, 7, 6, 2, { house: { w: 4, d: 4.2, h: 4.4, rise: 2.6, wall: WALLS[4], roof: ROOFS[0], chimney: [0.2, -0.3], detail: 2 } });
  const D = perch(5, 5.4, 7, 7, 1.8, { house: { w: 4.4, d: 4.4, h: 3, rise: 2.2, gable: true, wall: WALLS[1], roof: ROOFS[2] } });
  const E = perch(5, 17, 5.4, 5, 1.2, { k: 0.8, house: { w: 3.2, d: 3.4, h: 2.6, rise: 2.6, gable: true, wall: WALLS[2], roof: ROOFS[3], chimney: [0.3, 0.2] } });
  const F = perch(7, 9.4, 6.4, 6, 1.6, { house: { w: 4, d: 4, h: 3.6, rise: 2.2, wall: WALLS[0], roof: ROOFS[1] } });
  const G = perch(9, 5.6, 6, 6, 1.6, { house: { wall: WALLS[2], roof: ROOFS[0] } });
  const H = perch(4, 18.2, 5.6, 5, 0.9, { k: 0.8, house: { w: 3.2, d: 3.2, h: 2.6, rise: 2.3, gable: true, wall: WALLS[1], roof: ROOFS[0], chimney: [-0.3, 0] } });
  const I = perch(2, 9, 6, 5.6, 1.4, { house: { w: 3.6, d: 3.8, h: 3, rise: 2.2, wall: WALLS[4], roof: ROOFS[3] } });
  const J = perch(6, 8.2, 6, 6, 1.2, { house: { wall: WALLS[3], roof: ROOFS[1], gable: true } });
  const K = perch(8, 11, 5.4, 5, 1, { k: 0.8 });
  perch(10, 5.2, 5, 5, 1, { k: 0.8 });
  perch(11, 8.4, 5, 5, 1.2, { k: 0.8 });
  // a crow's nest near the top of one
  const nest = perch(6, 20.5, 2.4, 2.4, 0.2, { house: null });
  folk(nest.c[0], 20.5, nest.c[2] + 0.4, -60);

  // ---- Ways between them.
  const link = (a: V3, b: V3, sag: number) => ropeBridge(s, a, b, sag, R, 0);
  link(H.f.at(2.6, 0, 0.6), E.f.at(-2.6, 0, 0.6), 2.6);
  link(B.f.at(0.5, 0, -3), C.f.at(-0.5, 0, 3), 0.7);
  link(C.f.at(0, 0, -3), D.f.at(0.6, 0, 3.5), 0.4);
  link(D.f.at(1, 0, -3.5), F.f.at(0, 0, 3), 0.5);
  link(F.f.at(0, 0, -3), G.f.at(0, 0, 3), 0.5);
  link(I.f.at(-0.4, 0, -2.8), J.f.at(0.6, 0, 3), 1.6);
  link(J.f.at(0, 0, -3), K.f.at(0, 0, 2.5), 0.5);
  Y.ladder(D.f.at(-2.6, 0, -2), [E.f.at(-2, 0, 0)[0] - 0.4, 17, E.f.at(0, 0, -2)[2]], [1, 0, 0]);
  // the four, crossing high over the boats
  const span = [H.f.at(2.6, 0, 0.6), E.f.at(-2.6, 0, 0.6)];
  ["#d0402a", "#2f6ea0", "#e6aa2e", "#54844a"].forEach((coat, k) => {
    const u = 0.66 - 0.09 * k,
      p = mix(span[0], span[1], u);
    s.model("walker", k + 1, { gait: "walk", cloak: 1, phase: [0.05, 0.55, 0.3, 0.8][k], coat, pack: 1, staff: k % 3 === 0 ? 1 : 0, lantern: 0, head: ["hood", "hat", "hood", "hat"][k] }, { x: p[0], y: p[1] - 2.6 * 4 * u * (1 - u) + 0.05, z: p[2], turn: 0, scale: 1.25, tag: "the four" });
  });

  // ---- On the cliff: cabins along its ledges, facing the sea.
  for (const [inland, n] of [[3.4, 6], [8.7, 8], [16, 7], [24.2, 6]] as const)
    for (let i = 0; i < n; i++) {
      const z = 14 - (i + 0.25 + 0.5 * R()) * (inland < 5 ? 13 : 11.5) - inland * 0.3,
        x0 = shoreX(z) - inland;
      let best = x0, b = 9;
      for (let q = -2; q <= 2; q += 0.5) if (slopeAt(x0 + q, z) < b) { b = slopeAt(x0 + q, z); best = x0 + q; }
      if (b > 1.1) continue;
      const k = 0.78 + 0.14 * R(),
        g = Math.min(y(best + 3 * k, z - 2), y(best + 3 * k, z + 2), y(best + 2 * k, z)) - 0.1,
        d = s.dist(best, z),
        shape = ["cottage", "netloft", "cottage", "inn", "netloft"][(i + Math.round(inland)) % 5],
        turn = 26 * (R() - 0.5),
        params = { shape, detail: d < 45 ? 2 : 1 },
        seed = Math.floor(R() * 900);
      s.model("house", seed, params, { x: best, z, y: g, turn, scale: k, tag: "stone houses" });
      if (R() < 0.7) for (const [fx, fy, fz] of flues(seed, params).slice(0, 1)) {
        const c = Math.cos((turn * Math.PI) / 180), q = Math.sin((turn * Math.PI) / 180);
        smoke.push([best + k * (fx * c + fz * q), g + k * fy, z + k * (fz * c - fx * q)]);
      }
      if (R() < 0.5) s.model(R() < 0.5 ? "washing" : "netrack", seed, { long: 4, detail: 1 }, { x: best + 2.6, z: z + 5.4, turn: 90, tag: "nets and washing" });
      if (R() < 0.6) folk(best + 2.2, g, z + 1.6 * (R() - 0.5), 360 * R(), { gait: R() < 0.4 ? "walk" : "stand" });
    }
  // stairs up from ledge to ledge
  for (const [z, a, b] of [[4, 4.5, 8], [-12, 9.5, 15.3], [-22, 3.5, 7.6], [-38, 9.5, 15.3], [-30, 17.5, 23], [-52, 3.5, 7.6], [-3, 17.5, 23]] as const) {
    const p: V3 = [shoreX(z) - a, 0, z],
      q: V3 = [shoreX(z - 5) - b, 0, z - 5];
    p[1] = y(p[0], p[2]) + 0.1;
    q[1] = y(q[0], q[2]) + 0.25;
    if (q[1] > p[1] + 1) Y.stair(p, q, 1.1);
  }

  // ---- The quay, and the morning's catch.
  const jx = shoreX(-10) - 1.2;
  Y.deck([jx + 8.5, 1.25, -11], 0, 17, 3.2, { bed: y, post: 0.16 });
  Y.deck([jx + 15.5, 1.25, -15.2], 0, 3.4, 5.4, { bed: y, post: 0.16 });
  for (let i = 0; i < 15; i++) {
    const x = jx + 2 + 13.5 * R(),
      z = -11 + 2.3 * (R() - 0.5),
      k = R();
    if (k < 0.45) Y.basket([x, 1.25, z], 0.32, 16);
    else if (k < 0.8) Y.crate([x, 1.25, z], 90 * R(), [0.8, 0.42, 0.55], 12);
    else s.model(k < 0.9 ? "creels" : "barrel", i, { n: k < 0.9 ? 4 : 2, detail: 1 }, { x, z, y: 1.26, turn: 360 * k, tag: "quay" });
  }
  for (let i = 0; i < 9; i++) folk(jx + 1.5 + 14.5 * ((i + R() * 0.7) / 9), 1.25, -11 + 2 * (R() - 0.5), 360 * R(), i % 3 ? { gait: "stand", ...(i % 3 === 1 ? { arms: "haul" } : {}) } : { gait: "walk", arms: "carry" });
  Y.rack([jx - 1.5, y(jx - 1.5, -4) + 0.05, -4], 75, 3.4);
  Y.rack([jx - 2.6, y(jx - 2.6, -0.5) + 0.05, -0.5], 82, 3.4);
  Y.boat({ at: [jx + 1.6, 0.42, -6.6], turn: 200, L: 5, hull: "#d8cdb4", stripe: "#3f7f86", roll: 14, detail: 1 });

  // ---- The fleet, running home before the wind.
  const fleet: [number, number, number, number, string, string, string, string][] = [
    [axis(-11) + 5.2, -11, -72, 9.4, "#2f5f6c", "#e8dfc8", "#b8472c", "#c4532f"],
    [axis(-36) - 6.5, -36, -96, 8.4, "#8c3f30", "#e8dfc8", "#e9dcbc", "#e9dcbc"],
    [axis(-58) + 5, -58, -74, 8.8, "#d8cdb4", "#a83f2c", "#d99a3a", "#e6ae4c"],
    [30, -92, -40, 9, "#3f5a44", "#e8dfc8", "#4f8790", "#e9dcbc"],
    [-14, -122, -128, 9, "#6a4a3c", "#e8dfc8", "#b8472c", "#b8472c"],
    [46, -140, -76, 9, "#2f5f6c", "#e8dfc8", "#e9dcbc", "#c8532e"],
    [24, -168, -44, 10, "#444c54", "#e8dfc8", "#d99a3a", "#d99a3a"],
    [78, -112, -38, 9, "#8c3f30", "#e8dfc8", "#e9dcbc", "#4f8790"],
  ];
  fleet.forEach(([x, z, turn, L, hull, stripe, sail, sail2], i) => {
    if (i > 2 && i !== 5) {
      const go = frame([x, 0, z], turn).x;
      s.model("boat", 10 + i, { kind: "lugger", sail: "set", detail: 1 }, { x, z, y: -0.6, turn, lean: [4, 0], tag: "luggers" });
      Y.foam(along([x, 0.05, z], go, 4.9), go, 17, 1.5, 0.7);
      folk(x - 3.2 * go[0], 0.35, z - 3.2 * go[2], turn, { gait: "sit" });
      folk(x + 2.6 * go[0], 0.3, z + 2.6 * go[2], turn + 30);
      return;
    }
    const b = Y.boat({ at: [x, 0.05, z], turn, L, hull, stripe, sail, sail2, set: 1, roll: 4 * (R() - 0.5) + 3, detail: i < 3 ? 2 : 1, nets: i < 3, emblem: i === 0 ? "#efe4c8" : undefined });
    const go = b.dir(1, 0, 0);
    Y.foam(b.at(L * 0.5, 0, 0), go, L * 1.9, L * 0.17, i < 3 ? 1.6 : 0.7);
    for (const [t, gait] of i === 0 ? [[0.72, "stand"], [-0.4, "stand"], [-0.78, "sit"], [0.3, "stand"]] as const : [[0.6, "stand"], [-0.7, "sit"]] as const) {
      const p = b.on((t * L) / 2, b.top(t) * 0.35, t === 0.3 ? 0.8 : 0);
      folk(p[0], p[1], p[2], gait === "sit" ? turn : turn + 50 * (R() - 0.5), { gait, ...(gait === "stand" && t < 0.6 ? { arms: "haul" } : {}) });
    }
  });
  for (const [x, z, t, kind, k] of [[jx + 19, -10, 80, "skiff", 1.2], [jx + 11, -14.4, 8, "skiff", 1.1], [jx + 6.2, -14, -6, "punt", 0.9], [axis(6) + 6.5, 4, 100, "skiff", 1.2], [axis(-24) + 9.5, -25, 70, "punt", 1], [axis(2) - 7.5, 2.5, 62, "punt", 1]] as [number, number, number, string, number][])
    s.model("boat", Math.round(x * 7 + z * 13 + 900), { kind, detail: 2 }, { x, z, y: kind === "punt" ? -0.15 : -0.22, turn: t, scale: k, lean: [3 * (R() - 0.5), 0], tag: "moored boats" });

  // ---- Close by: the deck where the nets are mended.
  const N = Y.deck([3.7, 5.7, 19.4], -8, 5, 4.4, { rails: "br", bed: y, fine: true });
  Y.net(N.at(-2.3, 2.5, -2), N.at(2.2, 2.6, -2.1), 1.9);
  for (const x of [-2.35, 2.25]) Y.pole(N.at(x, -0.2, -2.05), N.at(x, 2.75, -2.05), 0.06);
  folk(...N.at(-0.9, 0, -1.2), 100, { gait: "stand", arms: "mend", detail: 2, coat: "#d9a63c", head: "hat" });
  folk(...N.at(0.55, 0, -0.9), 200, { gait: "sit", arms: "mend", detail: 2, coat: "#35607c", head: "cap" });
  Y.crate(N.at(0.5, 0, -1.02), 14, [0.62, 0.46, 0.5]);
  block(Y.wood, N.at(0.5, 0.48, -1.02), [0.34, 0.025, 0.28], SILVER[1]);
  Y.barrel(N.at(1.9, 0, 0.9), 0.36, 0.95);
  Y.coil(N.at(-1.6, 0, 0.2), 0.36, 5);
  Y.basket(N.at(-1.9, 0, -1.3), 0.36, 18);
  Y.crate(N.at(0.4, 0, 0.75), 25, [1, 0.45, 0.65], 14);
  Y.buoys(N.at(-2.35, 2.35, -1.92), 5);

  // ---- Washing, pennants, lamps, floats.
  const cloth = ["#e9e2d0", "#c8532e", "#e9e2d0", "#4f8790", "#d9a63c", "#e9e2d0", "#a8432e", "#7fa0a4", "#e9e2d0"];
  Y.washing(A.at(3.4, 3.2, -3.0), I.f.at(-2.6, 0.4, 2.6), 0.8, cloth, 0.6);
  Y.washing(B.f.at(-3, 2.3, 2.8), B.f.at(3, 2.3, 2.8), 0.15, cloth.slice(0, 6), 0.55);
  Y.washing(D.f.at(-3.3, 2.4, 3.3), D.f.at(3.3, 2.4, 3.3), 0.2, cloth.slice(2, 8), 0.55);
  Y.washing(I.f.at(2.9, 1.1, 2.7), H.f.at(-2.4, -0.7, 2.3), 0.5, cloth, 0.55);
  Y.washing(C.f.at(-3.4, 2.4, -2.8), D.f.at(2.6, 5, 2.4), 0.8, cloth.slice(1, 9), 0.55);
  Y.washing(J.f.at(2.9, 2.3, 2.8), I.f.at(-2.4, 2.3, -2.4), 0.7, cloth.slice(0, 7), 0.55);
  RIBS.forEach((b, i) => {
    if (i < 2 || b.z < -60) return;
    const l = b.limb,
      e = limbAt(l, 0.995),
      t = limbAt(l, 0.86);
    Y.pennant(e.p, lerp(3, 5.5, R()), 0.55, ["#c8532e", "#e9dcbc", "#d99a3a", "#4f8790"][i % 4]);
    if (i % 3 === 0) Y.pennant(t.p, 3, 0.4, "#c8532e");
  });
  for (const q of [B, C, D, F]) {
    Y.pole(q.f.at(2.3, 0, 2.7), q.f.at(2.3, 2.1, 2.7), 0.05);
    Y.buoys(q.f.at(2.3, 1.95, 2.83), 4);
    for (let i = 0; i < 3; i++) R() < 0.6 ? Y.barrel(q.f.at(-2.2 + 0.8 * i, 0, 2.2)) : Y.crate(q.f.at(-2.2 + 0.9 * i, 0, 2.1), 30 * R(), [0.8, 0.4, 0.5], 8);
  }
  for (const [q, x, z, t] of [[B, -1.8, 1.6, -100], [C, -2.4, 1.8, 200], [D, -2.5, 1.6, 140], [D, 0.6, 2.4, 100], [F, -2, 2, 120], [I, 1.8, 1.8, 20], [J, 2, 1.6, 40], [H, 1.6, 1.6, 60], [E, -1.7, 1.5, 150], [G, -2, 1.8, 170]] as [typeof B, number, number, number][]) folk(...q.f.at(x, 0, z), t);
  // the near house's own things: oars against its wall, floats by the door, baskets and barrels
  for (const x of [1.95, 2.3]) Y.buoys(A.at(x, 1.95, 2.98), x < 2 ? 6 : 4, ["#c4502e", "#ddd5c0", "#c4502e", "#4a7a80"]);
  Y.basket(A.at(1.6, 0.02, 3.7), 0.32, 18);
  Y.crate(A.at(2.7, 0.02, 3.6), 60, [0.8, 0.4, 0.55], 12);
  Y.coil(A.at(0.4, 0.02, 3.8), 0.3, 4);
  s.model("creels", 4, { n: 5, detail: 2 }, { x: A.at(-1.4, 0, 3.6)[0], z: A.at(-1.4, 0, 3.6)[2], y: 2.52, turn: 30, tag: "creels" });
  smoke.forEach((p) => Y.smoke(p, Math.hypot(p[0] - EYE[0], p[2] - EYE[2]) < 30 ? 7 : 10, EYE, Math.hypot(p[0] - EYE[0], p[2] - EYE[2]) < 26 ? 0.16 : 0.55));
  s.add(Y.done(), { tag: "village" });

  // ---- Life.
  const g = new Mesh("solid", true);
  const lead = fleet[0];
  for (let i = 0; i < 74; i++) {
    const a = i * 2.4,
      r = 2 + 9 * R();
    gull(g, [lead[0] + 1.5 + Math.cos(a) * r, 5 + 13 * R(), lead[1] - 5 + Math.sin(a) * r], [-Math.sin(a) - 0.4, 0.3 * (R() - 0.4), Math.cos(a) + 0.5], 1.35, R() * 2 - 1, 0.9 * (R() - 0.3));
  }
  for (let i = 0; i < 60; i++) gull(g, [-30 + 80 * R(), 9 + 22 * R(), -20 - 120 * R()], [R() - 0.5, 0.2 * (R() - 0.5), R() - 0.5], 1.4, R() * 2 - 1, 0.6 * (R() - 0.5));
  // at rest: on the posts, the ridge, the rail
  perched(g, N.at(-2.35, 2.75, -2.05), 60, 0.95);
  perched(g, N.at(-1.75, 0.99, -2.12), 300, 1.15);
  for (const [x, t] of [[0.4, 40], [1.05, 95], [2.9, 60]]) perched(g, A.at(x - 1.4, 3.92, -0.1), t, 1.0);
  for (let i = 0; i < 26; i++) {
    const b = RIBS[2 + Math.floor(R() * 10)],
      q = limbAt(b.limb, 0.84 + 0.13 * R());
    perched(g, add(q.p, [0, q.r * 0.95, 0]), 360 * R(), 1.25);
  }
  s.add(g.done(), { tag: "gulls" });
  const dl = new Mesh("solid", true);
  for (const [x, z, t, L] of [[2.2, 3.2, 0.28, 2.5], [4.9, 1.2, 0.62, 2.4], [0.2, -2.6, 0.85, 2.3]]) {
    const at: V3 = [x, 0.35 + 1.25 * Math.sin(Math.PI * t), z];
    dolphin(dl, at, -62, L, t);
    const d: V3 = [-0.88, 0, 0.47],
      foot = t < 0.5 ? along([x, 0, z], d, -L * (0.55 - 0.2 * t)) : along([x, 0, z], d, L * 0.45);
    splash(dl, foot, 0.8, 1.1, 90, R, mul(d, 0.7));
  }
  s.add(dl.done(), { tag: "dolphins" });
  s.add(giant([44, 0, -420], 12, 104), { tag: "giant" });
  Y2.light([64, y(64, -178) - 0.4, -178], 13);
  s.add(Y2.done(), { tag: "lighthouse" });

  grass(s, 3, 90000, { x: [-80, -8], z: [-130, 30] }, (x, z, q) => {
    const h = y(x, z);
    if (h < 2.2 || slopeAt(x, z) > 0.9) return null;
    return { c: mix(colour(x, z, h, 0), hex("#b4b060"), 0.3), h: 0.2 + 0.4 * n01(x / 5, z / 5, 61), flower: n01(x / 6, z / 6, 62) > 0.55 && q() < 0.45 ? "#e88aa8" : undefined };
  }, 130);
}
const scene: Stage = {
  name: "A fishing village",
  camera: { at: [-3, 8.6, 27], look: [4.5, 7.6, -20], fov: 50 },
  sun: { az: 108, el: 35, color: "#fff0d2", power: 5.4, reach: 75, centre: [-2, 6, -25] },
  sky: { top: "#1560ae", low: "#a9d4ec", glow: "#fff2d6", glowPower: 0.12, clouds: 0.36, heaps: 0.3, heapsAt: 23, cloudColor: "#ffffff", cloudShade: "#9db4cc" },
  ambient: { sky: "#a4c8ee", ground: "#6c6a58", power: 1.6 },
  air: { color: "#b8d6e8", glow: "#fff0d8", density: 0.0009, base: 0, fall: 60, start: 40, shafts: 0, sky: 0.1 },
  water: { level: 0, shallow: "#4fa79a", deep: "#0f4a5e", ripple: 0.55, size: 5200, grade: 2.6, foam: 0.7, caps: 0.5 },
  ground: { y, colour, far: 2400, grain: 0.9, beds: { colours: ["#7c7a80", "#92898a", "#686a74", "#a0988e", "#777078"], thick: 1.3, reach: 500 }, fine: [20, 90, 0.35] },
  grade: { exposure: 1.0, saturation: 1.12, contrast: 1.07, shadows: "#e8f0ff", lights: "#fffaf0", vignette: 0.22 },
  bloom: 0.7,
  build,
};
export default scene;

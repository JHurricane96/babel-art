// People of the newer countries: in the flooded forest somebody who stands in the stern of a flat boat and poles it along (the boat is part
// of them, y 0 the water), on the turf of the sea cliffs somebody who minds sheep. Made and posed as the others are (painted-folk.ts), with no faces.
import { type Doing, type Folk, beats, hoeing, known, plain, rod, walking } from "./painted-folk";
import { cutting, foot } from "./painted-folk-far";
import { flatHull } from "./painted-flood";
import { timber, turned, yard } from "./painted-homes";
import { h1, mottle } from "./painted-kit";
import { type V3, add, along, hex, lerp, mix, norm, sub, tone } from "./mesh";

type Own = Pick<Folk, "seed" | "wears" | "tall">;
const ASH = hex("#8f7654"),
  CANE = hex("#a3905f");

/** One stroke: the pole goes down upright beside the stern, they lean on it and walk their weight down it, the boat runs on; at the end a twist of the shoulders frees it,
 * and it trails behind while the boat glides, and they look where they are going. */
const poling = (o: Own, habit: number, load: string[]): Folk => {
  const STERN = -2.05,
    DECK = 0.3,
    LONG = 4.4, // metres to a stroke
    // the boat does not go evenly: slowest as the pole goes in, fastest as it comes out
    surge = (u: number) => beats(u, [-0.02, -0.1, -0.12, 0, 0.1, 0.12, 0.08, 0.03]),
    /** The pole's foot, and the lower hand, from where they stand. While it is on the bottom the boat goes away from it. */
    held = (clip: string, u: number): { low: V3; hand: V3; apart: number; on: number } => {
      if (clip === "graze" || clip === "raise") {
        const w = clip === "raise" ? 0 : beats(u, [0, 0, 0, 0, 0.6, 1, 1, 1, 1, 0.2, 0, 0]);
        return { low: [0.52, -1.6, 0.98], hand: [0.36 + 0.02 * w, 1.2 + 0.03 * w, 0.4 - 0.03 * w], apart: 0.3, on: 0 };
      }
      const B = (v: number[]) => beats(u, v);
      return {
        low: [B([0.75, 0.28, -0.25, -0.92, -1.42, -1.5, -1.45, -0.2]), B([-1.6, -1.6, -1.6, -1.6, -1.15, -0.8, -0.75, -0.6]), B([0.98, 0.98, 0.98, 0.98, 0.94, 0.9, 0.9, 0.95])],
        hand: [B([0.4, 0.36, 0.3, 0.1, -0.02, 0.2, 0.22, 0.36]), B([1.27, 1.2, 1.08, 0.95, 0.96, 1.06, 1.06, 1.3]), B([0.34, 0.35, 0.38, 0.42, 0.42, 0.4, 0.4, 0.34])],
        apart: B([0.33, 0.36, 0.38, 0.36, 0.36, 0.36, 0.34, 0.26]),
        on: surge(u),
      };
    },
    stand = (clip: string, u: number): Doing => {
      const { low, hand, apart, on } = held(clip, u),
        at = (p: V3): V3 => [p[0] + STERN + on, p[1] + DECK, p[2]],
        lower = at(hand),
        // (the bottom is no deeper for their standing on a deck)
        foot: V3 = [low[0] + STERN + on, low[1], low[2]],
        way = norm(sub(lower, foot)),
        go = clip === "walk" || clip === "run",
        B = (v: number[], still: number[]) => beats(u, go ? v : still);
      return {
        hip: at([B([0, 0.05, 0.08, 0.03, -0.05, 0, 0, 0], [0, 0, 0, 0, 0.02, 0.03, 0.03, 0.03, 0.03, 0, 0, 0]), B([0.885, 0.872, 0.85, 0.835, 0.86, 0.885, 0.885, 0.89], [0.885]), B([0.02, 0.03, 0.04, 0.04, 0.02, 0, 0, 0], [0, 0, 0, 0, 0.02, 0.035, 0.035, 0.035, 0.035, 0, -0.01, -0.01])]),
        bend: B([0.05, 0.18, 0.36, 0.44, 0.24, 0.07, 0.07, 0.02], [0.08, 0.08, 0.08, 0.08, 0.14, 0.17, 0.17, 0.17, 0.17, 0.1, 0.08, 0.08]),
        head: B([0, 0.08, 0.16, 0.2, 0.1, 0, 0, -0.08], [0, 0, 0, 0, 0.05, 0.05, 0.05, 0.05, 0.05, 0, 0, 0]),
        turn: B([0.1, 0.18, 0.26, 0.42, 0.5, 0.26, 0.2, 0.14], [0.12, 0.12, 0.12, 0.12, 0.2, 0.2, 0.2, 0.2, 0.2, 0.1, 0.1, 0.1]),
        face: B([0, 0, -0.1, -0.2, 0.3, -0.1, -0.45, -0.1], [0, 0, -0.75, -0.75, -0.7, 0.05, 0.05, 0.5, 0.5, 0.05, 0, 0]),
        feet: [at([-0.16, 0.08, 0.13]), at([0.17, 0.08, -0.12])],
        toes: [0, 0],
        hands: [lower, along(lower, way, apart)],
      };
    };
  return {
    ...o,
    under: 1.7,
    walk: [LONG, 6],
    run: [LONG, 4.6],
    look: { ...stand("raise", 0), bend: 0.03, head: -0.14, face: 0.35 },
    at: stand,
    more(m, k, _d, clip, u) {
      const { low, on } = held(clip, u),
        end = k.at(low[0] + STERN + on, low[1], low[2]),
        hand = k.hands[0],
        way = norm(sub(hand, end));
      rod(m, k, [end, mix(end, hand, 0.55), hand, along(end, way, 4.6 * k.size)], [0.038, 0.029, 0.023][k.detail], CANE);
      // the boat, and what is in it
      flat({ ...yard(o.seed, { detail: k.detail }), m }, habit, load, on * k.size, k.size);
    },
  };
};
/** The boat, moved by `on` along its way. */
function flat(Y: ReturnType<typeof yard>, habit: number, load: string[], on: number, size: number) {
  const m = Y.m,
    v = m.v.bind(m);
  // (all it draws goes through `v`)
  m.v = ((p: V3, ...rest: unknown[]) => (v as (...a: unknown[]) => number)([p[0] * size + on, p[1] * size, p[2] * size], ...rest)) as typeof m.v;
  const { L, W } = flatHull(Y, habit, {}),
    n = [2, 4, 6][Y.detail];
  for (let i = 0; i < n; i++) { const x = lerp(-0.5 * L + 0.24, -0.5 * L + 1.35, (i + 0.5) / n), w = W * 0.5 * (1 - 0.62 * Math.abs((2 * x) / L) ** 3.2) - 0.03; timber(Y, [x, 0.27, -w], [x, 0.27, w], (1.11 / n) * 0.93, 0.04, tone(hex("#9a825f"), 0.88 + 0.2 * h1(i * 2.7))); }
  load.forEach((c, i) => {
    const x = -0.3 + 0.62 * i, z = (i % 2 ? 1 : -1) * 0.2, r = 0.25 + 0.04 * h1(i * 3.1);
    turned(Y, [x, 0.04, z], [[r * 0.75, 0], [r, r * 0.8], [r * 1.02, r * 1.25], [r * 0.8, r * 1.2]], [5, 8, 12][Y.detail], (p, t) => tone(hex("#94794c"), (0.78 + 0.3 * t) * mottle(p, 0.12, x)));
    turned(Y, [x, 0.04 + r * 1.05, z], [[r * 0.94, 0], [r * 0.7, r * 0.28], [0.01, r * 0.42]], [5, 7, 10][Y.detail], (p) => tone(hex(c), mottle(p, 0.12, z)));
  });
  m.v = v;
}

/** Someone who minds sheep: both hands on a crook as tall as they are, their weight on it, a long look along the flock; then the crook goes up toward one that has strayed, stays there, and comes down. */
const herding = (o: Own): Folk => {
  const UPTO = [0, 0, 0, 0, 0, 0, 0, 0.75, 1, 1, 0.2, 0],
    rest = (u: number): Doing => {
      const up = beats(u, UPTO),
        on = beats(u, [1, 1, 1, 1, 1, 1, 0.3, 0, 0, 0, 0.3, 0.9]);
      return {
        hip: [0.03 * on, 0.885 - 0.008 * on, 0.03 * on], bend: 0.05 + 0.13 * on, head: 0.04 - 0.06 * up, turn: beats(u, [0, 0, -0.08, -0.08, -0.08, 0, 0, 0.2, 0.24, 0.24, 0.1, 0]), face: beats(u, [0.1, 0.1, -0.7, -0.7, -0.7, 0, 0.25, 0.3, 0.3, 0.3, 0.15, 0.1]),
        feet: [[0.04, 0.08, 0.13], [-0.1, 0.08, -0.12]], toes: [0, 0],
        hands: [mix([0.37, 1.18, 0.1], [0.5, 1.3, 0.24], up), mix([0.36, 1.08, 0.03], [0.05, 0.82, -0.27], up)],
      };
    };
  return {
    ...o,
    walk: [0.98, 1.16],
    run: [1.2, 0.9],
    look: { ...rest(0), bend: 0.04, head: -0.16, face: 0.2 },
    at(clip, u) {
      if (clip === "graze") return rest(u);
      const long = (clip === "walk" ? this.walk : this.run)[0],
        w = walking(u, long),
        f = foot(u, long);
      return { ...w, bend: 0.1, turn: 0.5 * w.turn, hands: [[lerp(0.3, f[0], 0.35), 1.12 + 0.8 * f[1], 0.27], w.hands[1]] };
    },
    more(m, k, _d, clip, u) {
      const s = k.size,
        h = k.hands[0],
        up = clip === "graze" ? beats(u, UPTO) : 0,
        // held out it points up and away, its foot off the ground
        low = clip === "walk" || clip === "run" ? k.at(...foot(u, (clip === "walk" ? this.walk : this.run)[0])) : add(mix(k.at(0.43, 0, 0.12), along(h, norm([-0.62, -0.4, 0.05]), 0.75 * s), up), [0, 0, 0]),
        way = norm(sub(h, low)),
        n = [4, 6, 9][k.detail],
        top = along(low, way, (up ? lerp(h[1] - low[1], 0.75 * s, up) : h[1]) / 1 + 0.5 * s),
        side = norm([-way[1], way[0], 0]),
        r = 0.085 * s,
        c = along(top, side, -r);
      rod(m, k, [low, h, top, ...Array.from({ length: n }, (_, i) => { const a = ((i + 1) / n) * 3.9; return add(c, add(along([0, 0, 0], side, r * Math.cos(a)), along([0, 0, 0], way, r * Math.sin(a)))); })], 0.015, ASH);
    },
  };
};

/** Setting out rice: bent double, feet apart in the mud, a bunch of seedlings in the left hand; the right takes one, presses it in, and again a hand's breadth on; after three
 * or four of them a hand on the back, half upright, a look along the row. `habit` turns the order round, so that no two in a row do the same. */
const planting = (o: Own, habit: number): Folk => {
  const turned = <T,>(v: T[]) => v.map((_, i) => v[(i + habit * 5) % v.length]),
    UP = turned([0, 0, 0, 0, 0, 0, 0, 0.35, 0.9, 1, 0.45, 0]), DOWN = turned([0, 1, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0]), SIDE = turned([0.3, 0.32, 0.12, 0.08, 0, -0.14, 0, 0, 0, 0, 0.1, 0.2]), LOOK = turned([0, 0, 0, 0, 0, 0, 0, 0.1, 0.7, 0.75, 0.2, 0]),
    at = (u: number): Doing => {
      const up = beats(u, UP), dn = beats(u, DOWN), z = beats(u, SIDE), hip: V3 = [lerp(-0.27, -0.05, up), lerp(0.745, 0.86, up) - 0.025 * dn, 0.02 * Math.sign(z || 1) * dn], bend = lerp(1.86 + 0.14 * dn, 0.62, up);
      return {
        hip, bend, head: lerp(1.7, 0.35, up), turn: lerp(-0.12 + 0.3 * dn, 0.05, up), face: (habit % 2 ? -1 : 1) * beats(u, LOOK),
        feet: [[0.06, 0.08, 0.22], [-0.12, 0.08, -0.2]], toes: [0, 0], curl: [0.9, 1.5],
        hands: [mix(mix([0.33, 0.44, -0.02], [0.39, 0.215, z], dn), [-0.16, 0.98, 0.17], up), mix([0.3, 0.46, -0.17], [0.34, 0.84, -0.2], up)],
      };
    };
  return {
    ...o,
    walk: [0.7, 1.4],
    run: [0.86, 1.1],
    look: { ...at((9 - habit * 5 + 24) / 12), hip: [-0.02, 0.88, 0], bend: 0.08, head: -0.1, turn: 0.1, face: 0.35, hands: [[0.02, 0.8, 0.3], [0.24, 0.92, -0.2]] },
    at(clip, u) {
      if (clip === "graze") return at(u);
      const w = walking(u, (clip === "walk" ? this.walk : this.run)[0]);
      return { ...w, bend: 0.2, hands: [w.hands[0], [0.26, 0.92, -0.2]] };
    },
    more(m, k, d, clip, u) {
      // the bunch in the left hand, one or two in the right, and (while they plant) those that stand already
      const s = k.size, blade = (a: V3, b: V3, w: number, c: V3) => { const g = norm(sub(b, a)), q = norm([g[2] + 0.3, 0.05, -g[0] + 0.2]); for (const e of [1, -1]) { const n: V3 = [-q[2] * e, 0.5, q[0] * e]; m.tri(m.v(along(a, q, -w), tone(c, 0.7), n), m.v(along(a, q, w), tone(c, 0.7), n), m.v(b, tone(c, e > 0 ? 1 : 0.88), n)); } },
        tuft = (c: V3, n: number, h: number, out: number, id: number, lean: V3) => { for (let i = 0; i < n; i++) { const a = i * 2.4 + id, r = out * Math.sqrt((i + 0.5) / n); blade(add(c, [0.012 * Math.cos(a), 0, 0.012 * Math.sin(a)]), add(c, [(r * Math.cos(a) + lean[0] * h) * s, h * s * (0.8 + 0.35 * h1(i * 3.1 + id)) * lean[1], (r * Math.sin(a) + lean[2] * h) * s]), 0.007 * s * (k.detail ? 1 : 2), mix(YOUNG[0], YOUNG[1], h1(i * 7.7 + id))); } };
      tuft(add(k.hands[1], [0, -0.05 * s, 0]), [7, 14, 34][k.detail], 0.3, 0.13, habit, [0.25, 1, -0.1]), tuft(add(k.hands[0], [0, -0.03 * s, 0]), [1, 2, 4][k.detail], 0.22, 0.04, 2 + habit, [0.05, 1, 0]);
      const down = clip === "graze" || clip === "raise" ? 1 : 0; void d, u; for (let i = 0; i < 3; i++) tuft(down ? k.at(0.62 + 0.05 * h1(i + habit), 0.02, [0.32, 0.08, -0.16][i]) : k.at(0, 0.03, 0), [1, 3, 5][k.detail], 0.24 * down + 0.001, 0.06, i * 3 + habit, [0, 1, 0]);
    },
  };
};
/** Salt drawn together with a broad board on a long handle: a hoe's stroke, slower. */
const raking = (o: Own): Folk => ({
  ...hoeing(o),
  more(m, k, d) {
    const s = k.size, [a, b] = [k.at(...d.tool!.from), k.at(...d.tool!.to)], way = norm(sub(b, a)), side: V3 = [-way[1], way[0], 0], dn: V3 = side[1] > 0 ? [-side[0], -side[1], 0] : side, W = 0.34 * s;
    rod(m, k, [along(a, way, -0.05 * s), mix(a, b, 0.5), b], 0.018, ASH);
    // the board across its end, and two stays to it
    const c = along(b, dn, 0.04 * s), box = (p: V3, q: V3, h: number, t: number, col: V3) => { const at = (x: V3, u: number, v: number) => along(along(x, dn, u * h), way, v * t), f = (g: V3[], n: V3, e: number) => { const i = g.map((v) => m.v(v, tone(col, e), n)); m.tri(i[0], i[1], i[2]), m.tri(i[0], i[2], i[3]); }; f([at(p, -1, 1), at(q, -1, 1), at(q, 1, 1), at(p, 1, 1)], way, 1), f([at(p, -1, -1), at(q, -1, -1), at(q, 1, -1), at(p, 1, -1)], mulN(way), 0.85), f([at(p, -1, -1), at(q, -1, -1), at(q, -1, 1), at(p, -1, 1)], mulN(dn), 1.05), f([at(p, 1, -1), at(q, 1, -1), at(q, 1, 1), at(p, 1, 1)], dn, 0.6); };
    box(add(c, [0, 0, -W]), add(c, [0, 0, W]), 0.085 * s, 0.013 * s, hex("#a99a80")); if (k.detail) for (const z of [-1, 1]) rod(m, k, [along(b, way, -0.26 * s), add(c, [0, 0, z * 0.6 * W])], 0.009, ASH);
  },
});
const mulN = (v: V3): V3 => [-v[0], -v[1], -v[2]], YOUNG = [hex("#7da32f"), hex("#b7d04c")];

const PEOPLE: Record<string, Folk> = {
  "folk-planter": planting({ seed: 31, tall: 1.62, wears: { ...plain, coat: "#46608a", trousers: "#3d4350", head: "hat", brim: "#cdb478", cone: 1 } }, 0),
  "folk-planter-2": planting({ seed: 37, tall: 1.55, wears: { ...plain, coat: "#a8584a", trousers: "#4c4a45", head: "hat", brim: "#bfa468", cone: 1 } }, 1),
  "folk-planter-3": planting({ seed: 42, tall: 1.7, wears: { ...plain, coat: "#8c8a6c", trousers: "#544a3e", head: "hat", brim: "#d8c48e", cone: 1 } }, 2),
  "folk-salt-rake": raking({ seed: 45, tall: 1.72, wears: { ...plain, coat: "#8d4a3c", trousers: "#5a5048", head: "hat", brim: "#c9b68c" } }),
  "folk-salt-rake-2": raking({ seed: 52, tall: 1.6, wears: { ...plain, coat: "#4c6a78", skirt: "#73433d", head: "bare", kerchief: "#d9a441", apron: 1 } }),
  "folk-salt-rake-3": raking({ seed: 63, tall: 1.67, wears: { ...plain, coat: "#8f9a7c", trousers: "#6a5a48", head: "bare", kerchief: "#b8503a", scarf: 1 } }),
  "folk-salt-cut": cutting({ seed: 58, tall: 1.74, wears: { ...plain, coat: "#6b5a7a", trousers: "#4e463f", head: "hat", brim: "#8a6f4c", scarf: 1 } }),
  "folk-poler": poling({ seed: 11, tall: 1.74, wears: { ...plain, coat: "#8f3026", skirt: "#8f3026", head: "hat", brim: "#b39a62" } }, 0, ["#7a8f45", "#c2a13c"]),
  "folk-poler-2": poling({ seed: 15, tall: 1.66, wears: { ...plain, coat: "#41607a", trousers: "#5b5142", head: "bare", kerchief: "#d8c9a4" } }, 2, ["#b5582c", "#8d8f86", "#7a8f45"]),
  "folk-shepherd": herding({ seed: 17, tall: 1.74, wears: { ...plain, coat: "#6b5b48", trousers: "#4a4238", head: "hat", brim: "#5a4c3a", cloak: 1, scarf: 1 } }),
};
/** Triangles, far, middle and near: the boats with them. */
export const LAND_FOLK = known(PEOPLE, [1700, 4600, 17000]);

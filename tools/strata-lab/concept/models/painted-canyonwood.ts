// The trees of the great canyon, made to be painted: the cottonwood that stands by its water, broad and fresh green against the red rock, and the juniper of its dry
// ledges, low, twisted, half of it bare silver wood. Both are built as the flooded forest's tree is: limbs, twigs, and leaves on the twigs (`spray`).
import { Mesh, UP, add, along, at, clamp, cross, dot, lerp, mix, mul, norm, rng, smooth, sub, tone, tube, type Limb, type V3 } from "./mesh";
import { vnoise } from "../../vista/common";
import { TAU, azel, draw, plan, type Grow, type Plan, type Style } from "./painted";
import { barky, broad } from "./painted-forms";
import { colours, detailOf, habitOf, r_ } from "./painted-kit";
import type { MeshData, Model } from "./types";

type Kind = (g: Grow, habit: number) => Style;

/** Heavy limbs that part low, go out far and sag, and turn up again at their ends; light between them. */
const cottonwood: Kind = (g, habit) => {
  broad(
    g,
    [
      { spread: 0.54, first: 0.22, fork: 0.3, lean: 0.03, side: 0.12, n: 8, girth: 0.042, twin: 1 }, // alone in the open, wider than high
      { spread: 0.38, first: 0.3, fork: 0.62, lean: 0.05, side: 0.2, n: 10, girth: 0.03 }, // one of a row by the water: taller
      { spread: 0.46, first: 0.24, fork: 0.48, lean: 0.24, side: 0.25, n: 11, girth: 0.036 }, // leaning out over the stream
      { spread: 0.47, first: 0.24, fork: 0.42, lean: 0.06, side: 0.12, n: 9, girth: 0.05, dead: 2 }, // very old, dead limbs in its top
      { spread: 0.46, first: 0.2, fork: 0.2, lean: 0.05, side: 0.15, n: 8, girth: 0.038, twin: 1 }, // two trunks from one foot
      { spread: 0.35, first: 0.22, fork: 0.68, lean: 0.06, side: 0.1, n: 11, girth: 0.025 }, // young
    ][habit],
    { high: 0.72, under: 0.36, hang: 0.22, rough: 0.3, tilt: 0.42, long: 1.1, size: 1.08, crook: 0.15, flare: 0.25 },
  );
  return {
    leaf: ["#2a461f", "#4e752a", "#7d9d38", "#b4c258"],
    autumn: ["#6b4a16", "#a5791f", "#d0a233", "#ead06c"],
    spray: { long: 0.8, wide: 0.92, slant: 0.4 },
    sprig: 0.52,
    bark: barky(["#544a3f", "#85796a", "#aca08e"]),
    dab: 0.36,
    wide: 0.6,
    lift: 0.4,
    droop: 0.2,
    stray: 0.5,
    rim: 0.6,
    relief: 0.22,
    arms: 6,
    layered: 1.6,
    lumps: 9,
    puff: [0.12, 0.04],
    hem: 0.36,
    whole: 0.35,
    stout: 1.2,
  };
};

/** Low, on a stem that has turned with the wind for some hundred years; its green in close tufts, and between them wood that died long ago and stands there silver. */
const ledgejuniper: Kind = (g, habit) => {
  const H = [
    { spread: 0.54, first: 0.08, fork: 0.26, lean: 0.12, side: 0.25, n: 7, girth: 0.042, twin: 1 }, // broad, on two bent stems
    { spread: 0.46, first: 0.16, fork: 0.44, lean: 0.22, side: 0.5, n: 9, girth: 0.045 }, // all to one side, the other bare
    { spread: 0.6, first: 0.02, fork: 0.22, lean: 0.08, side: 0.2, n: 8, girth: 0.038, twin: 1 }, // wide, down to the ground
    { spread: 0.42, first: 0.14, fork: 0.24, lean: 0.12, side: 0.2, n: 7, girth: 0.052, twin: 1 }, // old, two stems wound apart
    { spread: 0.4, first: 0.03, fork: 0.56, lean: 0.06, side: 0.12, n: 9, girth: 0.034 }, // younger, an egg
    { spread: 0.5, first: 0.2, fork: 0.42, lean: 0.24, side: 0.4, n: 8, girth: 0.05 }, // more silver than green
  ][habit];
  broad(g, H, { high: 0.78, under: 0.46, hang: 0.08, rough: 0.3, tilt: 0.36, long: 1.02, size: 0.98, crook: 0.26, flare: 0.15 });
  // the bare limbs: from low on the stem, out and up, clear of the leaves
  const stem = g.wood[0].l, h = g.h, bare = [1, 3, 1, 3, 0, 4][habit];
  for (let i = 0; i < bare; i++) {
    const b = at(stem, 0.42 + 0.13 * i), a = g.r(-0.5, 0.5) + 2.2 * i + 1.1, o = azel(a, 0), up = g.r(0.24, 0.44);
    // (they run out into points and fork: cut short they looked sawn off)
    const l = g.limb(stem, 0.42 + 0.13 * i, add(add(b.p, mul(o, g.r(0.3, 0.46) * h)), [0, up * h, 0] as V3), { r: 0.019 * h, end: 0.003 * h, crook: 0.2, along: 0.35, up: 0.15, level: 1 });
    for (let k = 0; k < 3; k++) { const c = at(l, 0.42 + 0.2 * k), d = norm(add(c.t, add(mul(azel(a + (k % 2 ? 1.3 : -1.3), 0), 0.8), [0, g.r(0, 0.5), 0]))); g.limb(l, 0.42 + 0.2 * k, along(c.p, d, h * g.r(0.07, 0.15)), { r: 0.0085 * h, end: 0.002 * h, level: 2, n: 4, crook: 0.16 }); }
  }
  return {
    leaf: ["#27372a", "#43573a", "#697a4c", "#98a066"],
    accent: "#8d9a9c", // its berries' blue bloom
    spray: { long: 0.36, wide: 0.72, slant: 0.7 },
    sprig: 0.27,
    bark: barky(["#64564a", "#94867a", "#c0b5a6"]),
    dab: 0.22,
    wide: 0.5,
    lift: 0.6,
    droop: -0.3,
    stray: 0.45,
    twist: 1.3,
    rim: 0.55,
    relief: 0.3,
    arms: 4,
    layered: 1.2,
    lumps: 8,
    puff: [0.12, 0.05],
    hem: 0.26,
    stout: 1.2,
  };
};

/** What a trunk is made of, seen from near by: cords of wood that run up it side by side, straight or wound round it, and out into the ground below. `turn` how often round (radians over its length), `n` how many, `limbs` how many of its thickest limbs have them too. */
interface Cords { n: number; turn: number; out: number; thick: [number, number]; foot: number; limbs: number; cs: V3[]; /** Some of them are dead: of this colour, and such a share. */ dead?: [V3, number] }
function cords(p: Plan, detail: number, seed: number, C: Cords): MeshData[] {
  if (!detail) return [];
  const m = new Mesh("bark"), R = rng(seed * 577 + 9), stems = p.wood.filter((w) => w.level === 0), thick = stems[0].l.r[0], more = p.wood.filter((w) => w.level === 1).sort((a, b) => b.l.r[0] - a.l.r[0]).slice(0, detail === 2 ? C.limbs : 0);
  for (const [k, w] of [...stems, ...more].entries()) {
    // (only the first of them stands on the ground)
    const up = k > 0, own = up ? Math.max(3, C.n - 3) : C.n, n = detail === 2 ? own : Math.min(4, own), segs = detail === 2 ? (up ? 7 : 12) : 4, end = up ? 0.72 : 0.94, q = Array.from({ length: segs + 1 }, (_, i) => at(w.l, (i / segs) ** (up ? 1 : 1.25) * end)), frame: V3[] = [];
    // a frame carried along it, so that the cords wind only as they are told
    let x: V3 = norm(cross(q[0].t, Math.abs(q[0].t[1]) < 0.9 ? UP : [1, 0, 0]));
    for (const e of q) (x = norm(sub(x, mul(e.t, dot(x, e.t))))), frame.push(x);
    const turn = C.turn * r_(R, 0.7, 1.2) * (up ? 0.6 : 1), a0 = R() * TAU;
    for (let i = 0; i < n; i++) {
      const a = a0 + ((i + r_(R, -0.25, 0.25)) / n) * TAU, fat = r_(R, C.thick[0], C.thick[1]) * (detail === 2 ? 1 : 1.35), dead = C.dead && R() < C.dead[1], c = dead ? C.dead![0] : C.cs[Math.floor(R() * C.cs.length)], far = r_(R, 0.7, 1.35), stop = up || i % 3 ? 1 : r_(R, 0.45, 0.8),
        l: Limb = { p: [], r: [], w: [] };
      q.forEach((e, j) => {
        const s = j / segs, b = a + turn * s + 0.5 * (vnoise(s * 4, i * 3.1 + k * 7 + seed, 61) - 0.5), o = add(mul(frame[j], Math.cos(b)), mul(cross(e.t, frame[j]), Math.sin(b))), root = up ? 0 : C.foot * far * smooth(0.16, 0, s) ** 1.6, sink = smooth(1, 0.82, s / stop) * (up ? smooth(-0.05, 0.12, s) : 1);
        let c0 = along(e.p, o, e.r * (C.out * lerp(0.35, 1, sink) + root));
        if (!up && j === 0) c0 = [c0[0], -0.12 * thick - 0.05, c0[2]];
        l.p.push(c0), l.r.push(Math.max(0.004, e.r * fat * lerp(0.3, 1, sink) * (1 + 0.45 * (vnoise(s * 7, i * 5.3 + k, 62) - 0.5)) * (1 - 0.3 * Math.min(1, root)))), l.w.push(0);
      });
      tube(m, l, detail === 2 ? 5 : 3, (j, u) => tone(mix(c, C.cs[0], 0.25 * vnoise(j * 0.9, i * 2.7 + u, 63)), (0.82 + 0.3 * vnoise(j * 1.7 + u * 0.8, i + k * 3, 64)) * (j === 0 && !up ? 0.75 : 1)), { open: 0.92 });
    }
  }
  return [m.done()];
}

export const CANYONWOOD_BUDGET: Record<string, number[]> = { cottonwood: [150, 1700, 13000], ledgejuniper: [150, 1300, 10000] };
const OF: Record<string, { grow: Kind; h: [number, number]; cords: (habit: number) => Cords }> = {
  cottonwood: { grow: cottonwood, h: [13, 19], cords: (b) => ({ n: [9, 8, 8, 11, 7, 6][b], turn: 0.35, out: 0.72, thick: [0.3, 0.46], foot: [1.1, 0.8, 1, 1.4, 1, 0.6][b], limbs: 3, cs: colours("#5f5548", "#8a7e6e", "#a89b88") }) },
  ledgejuniper: { grow: ledgejuniper, h: [3.4, 6], cords: (b) => ({ n: [6, 6, 5, 7, 6, 6][b], turn: [2.6, 3.4, 2.2, 4.2, 1.4, 3.6][b], out: 0.66, thick: [0.4, 0.68], foot: 0.9, limbs: 5, cs: colours("#5c4334", "#7f6552", "#96816f"), dead: [colours("#c9c1b4")[0], [0.4, 0.55, 0.3, 0.6, 0.15, 0.7][b]] }) },
};
export const CANYONWOOD_GROWN: Record<string, [Kind, [number, number]]> = Object.fromEntries(Object.entries(OF).map(([k, o]) => [k, [o.grow, o.h]]));
const kept = new Map<string, Plan>();
export const CANYONWOOD: Record<string, Model> = Object.fromEntries(
  Object.entries(OF).map(([name, o]) => [name, ((seed, P) => {
    const s = Math.floor(seed), key = `${name}|${s}|${P.h ?? ""}`, detail = detailOf(P);
    let p = kept.get(key);
    if (!p) { p = plan(o.grow, o.h, s, P.h === undefined ? undefined : Number(P.h)); if (kept.size > 23) kept.delete(kept.keys().next().value!); kept.set(key, p); }
    // (its leaves get what the cords leave)
    const rest = cords(p, detail, s, o.cords(habitOf(s))), left = CANYONWOOD_BUDGET[name][detail] - rest.reduce((a, m) => a + m.indices!.length / 3, 0);
    return [...draw({ ...p, budget: [left, left, left] }, detail, P.season === "autumn" ? 0.85 : clamp(Number(P.season ?? 0) || 0)), ...rest];
  }) as Model]),
);

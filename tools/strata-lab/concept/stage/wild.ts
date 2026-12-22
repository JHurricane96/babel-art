// The animals of an ordinary day, as beasts (beasts.ts): goats, deer, a fox, rabbits, squirrels, lizards, fish and soaring birds. Each has
// clips it can pass between. Small ones are made at the size of a goat and drawn at their own (`SIZES`: larger than life, or they are
// not seen). No faces.
//
// Four-legged ones share their clips (`WILD`): 0 the run, 1 a leap (once), 2 the walk, 3 standing and looking about, 4 head down and feeding.
import { Mesh, along, clamp, hex, lerp, mix, norm, rng, sub, tone, type V3 } from "../models/mesh";
import { loft, setFine, type Ring } from "../models/creature";
import { CAT, ORYX, beast, curve, gallop, leap, shape, walk, type Build, type Clip, type Pose, type Shape } from "./beasts";

const TAU = Math.PI * 2, deg = Math.PI / 180, own = (_i: number, _a: number, c: V3) => c;
export const WILD: Clip[] = [{ poses: 20, loop: true }, { poses: 17, loop: false }, { poses: 14, loop: true }, { poses: 10, loop: true }, { poses: 10, loop: true }];
/** How large they are drawn, over the size they are made at. */
export const SIZES = { goat: 1.25, kid: 0.72, deer: 1.12, fox: 0.74, rabbit: 0.48, squirrel: 0.46, lizard: 0.3, fish: 1, vulture: 1.25 };
/** A pose with its feet on the ground: whatever is lowest is set down at 0. */
const down = (s: Shape): Shape => { let lo = 1e9; for (let i = 1; i < s.p.length; i += 3) lo = Math.min(lo, s.p[i]); for (let i = 1; i < s.p.length; i += 3) s.p[i] -= lo; return s; };
const osc = (u: number, k = 1, at = 0) => Math.sin((u * k + at) * TAU);
const HOOFED = { stand: [[16, -24, 8, 22], [22, -26, 4, 22], [3, -2, 3, 16], [-4, -4, 0, 14]] as Pose["legs"] };
const looks = (u: number, neck: number, head: number, tail: number): Pose => ({ pitch: 0, rise: 0, arch: 2, legs: HOOFED.stand, neck: neck + 9 * osc(u) + 4 * osc(u, 2, 0.2), head: head - 7 * osc(u) + 5 * osc(u, 3), tail: tail + 6 * osc(u, 3) });
const feeds = (u: number, neck: number, head: number, tail: number): Pose => ({ pitch: -3, rise: 0, arch: 5, legs: [HOOFED.stand[0], HOOFED.stand[1], [14, -4, 0, 16], [-16, -8, -4, 10]], neck: neck + 5 * osc(u), head: head + 7 * osc(u, 2), tail: tail + 10 * osc(u, 2) });
const hoofed = (b: Build, up: number, low: number) => (detail: number) => (clip: number, u: number): Shape =>
  clip === 3 ? down(beast(b, looks(u, up, -up * 0.5, -72), detail)) : clip === 4 ? down(beast(b, feeds(u, low, 34, -76), detail)) : beast(b, [gallop("oryx"), leap, walk("oryx")][clip](u), detail);

// ---- A wild goat: stocky, short in the leg, dark below the knee, with ridged horns that go up and back in one heavy curve.
const DUN = hex("#7f6c59"), DUSK = hex("#4a3a32"), BUFF = hex("#cdbb9f"), HORN = hex("#3d342e");
/** `horns`: how long they are, 1 an old male's; a female's 0.45, a kid's 0.16. */
export const goatOf = (horns: number): Build => ({
  ...ORYX, back: 0.86, coat: DUN, belly: BUFF, legs: DUSK,
  trunk: [[-0.72, 0.03, 0.04, 0.06], [-0.67, 0.03, 0.13, 0.15], [-0.52, 0.02, 0.19, 0.215], [-0.3, 0.0, 0.2, 0.22], [-0.05, -0.02, 0.215, 0.25], [0.2, -0.02, 0.21, 0.28], [0.38, 0.0, 0.175, 0.27, mix(DUN, DUSK, 0.25)], [0.52, 0.02, 0.12, 0.19, mix(DUN, DUSK, 0.4)], [0.6, 0.03, 0.045, 0.08]],
  hind: { ...ORYX.hind, len: [0.28, 0.3, 0.24, 0.14], at: [-0.45, 0.85], r: [[0.08, 0.12], [0.04, 0.058], [0.036, 0.042], [0.044, 0.05]] },
  fore: { ...ORYX.fore, len: [0.22, 0.28, 0.2, 0.13], at: [0.4, 0.84], r: [[0.066, 0.09], [0.04, 0.046], [0.035, 0.04], [0.043, 0.05]] },
  neck: { from: [0.36, 0.95, 0], to: [0.76, 1.32, 0], r: [[0.12, 0.19], [0.12, 0.185], [0.1, 0.15], [0.08, 0.12], [0.066, 0.1]] },
  head: [[-0.07, 0, 0.045, 0.06], [0, 0.01, 0.075, 0.09], [0.1, 0, 0.074, 0.088], [0.21, -0.015, 0.056, 0.066, mix(DUN, DUSK, 0.45)], [0.31, -0.02, 0.046, 0.05, DUSK], [0.36, -0.02, 0.02, 0.024, DUSK]],
  tilt: -30,
  more({ solid, lock, H, N, B, pose, R, flow, sides }) {
    const thick = 0.45 + 0.55 * horns;
    for (const z of [1, -1]) {
      const n0 = solid.pos.length / 3, K = 11;
      while (flow.length < n0 * 2) flow.push(0, 0);
      // (a ridge every other ring)
      loft(solid, Array.from({ length: K }, (_, i): Ring => { const s = i / (K - 1), a = s * 2.5; return { c: H(horns * (-0.4 * (1 - Math.cos(a)) - 0.08 * s), 0.08 + horns * 0.441 * Math.sin(a) ** 0.95, z * (0.035 + 0.2 * horns * s ** 1.2)), w: thick * lerp(0.042, 0.008, s) * (i % 2 ? 1.18 : 0.94), h: thick * lerp(0.052, 0.01, s) * (i % 2 ? 1.18 : 0.94) }; }), Math.max(5, sides - 5), [0, 0, 1], (i, _a, c) => tone(c, i % 2 ? 1.3 : 0.85), HORN);
      for (let i = n0; i < solid.pos.length / 3; i++) flow.push(0, -0.25);
      const a = H(-0.03, 0.045, 0.06 * z), e = H(-0.1, 0.03, 0.19 * z);
      loft(solid, [{ c: a, w: 0.018, h: 0.028 }, { c: mix(a, e, 0.5), w: 0.026, h: 0.038 }, { c: e, w: 0.004, h: 0.005, col: DUSK }], 6, [0, 1, 0], own, DUN);
    }
    const a = (pose.tail - 4) * deg;
    for (let i = 0; i < 6; i++) { const L = 0.2 * (0.8 + 0.4 * R()), z = (R() - 0.5) * 0.05; lock((s) => along(B(-0.7, 0.95, z), [-Math.cos(a), Math.sin(a), 0], L * s, [0, -1, 0], L * 0.3 * s * s), 0.028, norm([0.2, 0.3, i % 2 ? 1 : -1]), L * 0.5, DUSK); }
    // a beard, and a dark crest down its neck
    for (let i = 0; i < (horns > 0.8 ? 9 : 0); i++) { const L = 0.2 * (0.7 + 0.5 * R()), x = 0.16 + 0.1 * R(), z = (R() - 0.5) * 0.05; lock((s) => along(H(x, -0.05, z), [0, -1, 0], L * s, [-1, 0, 0], L * 0.35 * s), 0.02, norm([0.3, 0.1, i % 2 ? 1 : -1]), L * 0.6, DUSK); }
    for (let i = 0; i < 18; i++) { const t = 0.05 + 0.9 * R(), L = 0.11; lock((s) => along(N(t, 0.15 - 0.055 * t), [-1, 0, 0], L * s, [0, 1, 0], L * (0.6 * s - 0.4 * s * s)), 0.022, norm([0.1, 0.1, i % 2 ? 1 : -1]), L * 0.4, DUSK); }
  },
});
export const GOAT = goatOf(1);
export const goat = hoofed(GOAT, 6, -62);

// ---- A hind: the antelope's frame without horns, brown, pale behind.
const BROWN = hex("#695848"), PALE = hex("#cfbfa4");
export const HIND: Build = {
  ...ORYX, coat: BROWN, belly: PALE, legs: mix(BROWN, DUSK, 0.35),
  trunk: ORYX.trunk.map(([x, y, w, h], i) => [x, y, w * 0.95, h * 0.95, i < 2 ? PALE : undefined]),
  neck: { ...ORYX.neck, r: ORYX.neck.r.map(([w, h]) => [w * 0.86, h * 0.84]) },
  head: ORYX.head.map(([f, u, w, h], i) => [f, u, w, h, i > 3 ? mix(BROWN, DUSK, 0.5) : undefined]),
  more({ solid, lock, H, B, pose, R }) {
    for (const z of [1, -1]) { const a = H(-0.03, 0.06, 0.05 * z), e = H(-0.09, 0.2, 0.17 * z); loft(solid, [{ c: a, w: 0.026, h: 0.034 }, { c: mix(a, e, 0.5), w: 0.045, h: 0.05 }, { c: e, w: 0.006, h: 0.008, col: DUSK }], 7, [0, 1, 0], own, BROWN); }
    const a = (pose.tail + 6) * deg;
    for (let i = 0; i < 9; i++) { const L = 0.26 * (0.8 + 0.4 * R()), z = (R() - 0.5) * 0.05; lock((s) => along(B(-0.74, 1.12, z), [-Math.cos(a), Math.sin(a), 0], L * s, [0, -1, 0], L * 0.3 * s * s), 0.03, norm([0.2, 0.3, i % 2 ? 1 : -1]), L * 0.5, i % 3 ? BROWN : PALE); }
  },
};
export const hind = hoofed(HIND, 4, -70);

// ---- A fox: the cat's frame, light and high on the leg, a sharp muzzle, large ears, dark stockings, a brush with a pale tip.
const RUSSET = hex("#83573f"), INK = hex("#2a2220"), CREAM = hex("#e2d8c6");
export const FOX: Build = {
  ...CAT, back: 0.8, hip: -0.52, shoulder: 0.4, coat: RUSSET, belly: CREAM, legs: INK,
  trunk: [[-0.72, 0.02, 0.04, 0.05], [-0.67, 0.02, 0.09, 0.11], [-0.54, 0.02, 0.125, 0.15], [-0.34, 0.01, 0.12, 0.14], [-0.1, 0, 0.125, 0.145], [0.14, -0.02, 0.14, 0.175], [0.34, -0.01, 0.14, 0.19], [0.48, 0.02, 0.11, 0.15], [0.56, 0.03, 0.04, 0.06]],
  hind: { len: [0.29, 0.31, 0.26, 0.13], at: [-0.5, 0.79], z: 0.09, r: [[0.055, 0.09], [0.03, 0.042], [0.028, 0.032], [0.036, 0.036]], muscle: [0.082, 0.145] },
  fore: { len: [0.24, 0.3, 0.17, 0.12], at: [0.4, 0.8], z: 0.085, r: [[0.05, 0.07], [0.032, 0.038], [0.03, 0.033], [0.036, 0.036]], muscle: [0.075, 0.12] },
  neck: { from: [0.38, 0.86, 0], to: [0.72, 1.04, 0], r: [[0.1, 0.13], [0.105, 0.135], [0.095, 0.12], [0.08, 0.1], [0.07, 0.085]] },
  head: [[-0.09, 0, 0.055, 0.06], [-0.01, 0.015, 0.105, 0.1], [0.08, 0.01, 0.1, 0.092], [0.16, -0.02, 0.062, 0.058, mix(RUSSET, CREAM, 0.35)], [0.27, -0.035, 0.036, 0.034, mix(RUSSET, CREAM, 0.45)], [0.35, -0.035, 0.02, 0.02, INK]],
  tilt: -16,
  more({ solid, lock, H, N, B, pose, R, flow, sides }) {
    for (const z of [1, -1]) { const a = H(-0.02, 0.07, 0.06 * z), e = H(-0.05, 0.23, 0.095 * z); loft(solid, [{ c: a, w: 0.045, h: 0.03 }, { c: mix(a, e, 0.5), w: 0.036, h: 0.022, col: INK }, { c: e, w: 0.006, h: 0.005, col: INK }], 7, [1, 0, 0], own, RUSSET); }
    const n0 = solid.pos.length / 3, a = pose.tail * deg, long = 0.78, K = 10;
    while (flow.length < n0 * 2) flow.push(0, 0);
    loft(solid, Array.from({ length: K }, (_, i): Ring => { const s = i / (K - 1), r = 0.024 + 0.085 * Math.sin(Math.min(1, s * 1.08) * 3.05) ** 0.8; return { c: along(B(-0.68, 0.84), [-Math.cos(a), Math.sin(a), 0], long * s, [0, 1, 0], -0.12 * Math.sin(s * 3.1)), w: r, h: r, col: s > 0.8 ? CREAM : mix(RUSSET, INK, 0.25 * s) }; }), Math.max(7, sides - 3), [0, 1, 0], own, RUSSET);
    const root = B(-0.68, 0.84);
    for (let i = n0; i < solid.pos.length / 3; i++) flow.push(clamp(Math.hypot(solid.pos[i * 3] - root[0], solid.pos[i * 3 + 1] - root[1]) - 0.06, 0, 1) * 0.55, 0.37);
    for (let i = 0; i < 26; i++) { const t = 0.3 + 0.7 * R(), w = R() * TAU, L = 0.12 + 0.07 * R(), y = Math.sin(w), z = Math.cos(w); lock((s) => N(t - (L * s) / 0.4, y * (0.115 + 0.06 * s), z * (0.095 + 0.05 * s)), 0.024, norm([0.25, y, z]), L * 0.3, y < -0.2 ? CREAM : tone(RUSSET, 0.8 + 0.3 * R())); }
  },
};
const padded = (u: number, neck: number, head: number): Pose => ({ pitch: 0, rise: 0, arch: 2, legs: [[20, -28, 12, 66], [28, -30, 6, 62], [4, -2, 2, 62], [-5, -6, 0, 58]], neck: neck + 6 * osc(u), head: head - 5 * osc(u) + 4 * osc(u, 3), tail: -34 + 8 * osc(u, 2) });
export const fox = (detail: number) => (clip: number, u: number): Shape =>
  clip === 3 ? down(beast(FOX, padded(u, 12, -6), detail)) : clip === 4 ? down(beast(FOX, padded(u, -58, 26), detail)) : ((p: Pose) => beast(FOX, { ...p, arch: p.arch * 0.55, tail: clip === 2 ? -26 + 5 * osc(u, 2) : 2 + 10 * osc(u) }, detail))([gallop("cat"), leap, walk("cat")][clip](u));

// ---- Rabbit and squirrel: a round back over long folded hind legs, and they go in bounds. (Made five times their size.)
const AT = [0, 0.18, 0.4, 0.6, 0.8], row = (v: number[]) => curve(AT, v, true),
  HOP = {
    hind: [[74, 14, -40, -26, 40], [-64, -44, -62, -80, -84], [66, 6, -56, -44, 14], [88, 50, -50, -26, 66]].map(row),
    fore: [[-10, 26, 54, 22, -26], [-46, 24, 74, 10, -50], [-60, 30, 78, 8, -76], [-30, 52, 96, 62, -70]].map(row),
    pitch: row([-4, 15, 5, -15, -10]), arch: row([26, -2, -14, 6, 24]), rise: row([0, 0.1, 0.26, 0.12, 0.03]),
  };
const bound = (u: number, tail: number): Pose => ({ pitch: HOP.pitch(u), rise: HOP.rise(u), arch: HOP.arch(u), legs: [HOP.hind.map((f) => f(u)), HOP.hind.map((f) => f(u - 0.035)), HOP.fore.map((f) => f(u)), HOP.fore.map((f) => f(u - 0.08))], neck: -4 + 6 * osc(u, 1, 0.3), head: -4 * osc(u, 1, 0.3), tail });
/** Leans said as they are seen, whatever the body's own pitch. */
const seen = (pitch: number, legs: number[][]): Pose["legs"] => legs.map((l) => l.map((a, i) => a - pitch * [1, 0.8, 0.5, 0.3][i])) as Pose["legs"];
const crouch = (u: number): Pose => ({ pitch: -5, rise: 0, arch: 17, legs: seen(-5, [[64, -66, 78, 89], [66, -66, 78, 89], [26, -30, 4, 82], [20, -34, 0, 80]]), neck: -20 + 7 * osc(u, 2), head: 8 + 6 * osc(u, 3), tail: 20 });
const upright = (u: number): Pose => ({ pitch: 52 + 2 * osc(u), rise: 0, arch: 14, legs: seen(52, [[78, -74, 74, 89], [80, -74, 74, 89], [22, 34, 60, 96], [16, 26, 54, 92]]), neck: -18 + 5 * osc(u), head: -30 + 5 * osc(u, 2), tail: 20 });
const FUR = hex("#92806a"), SOOT = hex("#4d4238"), SNOW = hex("#eee8dc");
export const RABBIT: Build = {
  back: 0.6, hip: -0.42, shoulder: 0.36,
  trunk: [[-0.74, 0.0, 0.06, 0.07], [-0.68, 0.02, 0.17, 0.18], [-0.52, 0.05, 0.26, 0.29], [-0.28, 0.06, 0.275, 0.31], [-0.02, 0.03, 0.25, 0.275], [0.2, 0.0, 0.215, 0.24], [0.38, 0.0, 0.18, 0.205], [0.52, 0.03, 0.1, 0.13]],
  coat: FUR, belly: hex("#cbbfa9"), legs: mix(FUR, SNOW, 0.15),
  hind: { len: [0.27, 0.32, 0.24, 0.24], at: [-0.38, 0.54], z: 0.17, r: [[0.1, 0.14], [0.05, 0.06], [0.05, 0.05], [0.055, 0.045]], muscle: [0.15, 0.22] },
  fore: { len: [0.17, 0.2, 0.1, 0.1], at: [0.34, 0.5], z: 0.11, r: [[0.06, 0.08], [0.042, 0.048], [0.04, 0.044], [0.046, 0.042]], muscle: [0.09, 0.13] },
  neck: { from: [0.36, 0.66, 0], to: [0.62, 0.84, 0], r: [[0.15, 0.17], [0.16, 0.18], [0.15, 0.165], [0.13, 0.15], [0.12, 0.13]] },
  head: [[-0.11, 0, 0.08, 0.09], [-0.02, 0.03, 0.14, 0.15], [0.1, 0.03, 0.142, 0.145], [0.21, -0.005, 0.112, 0.112], [0.3, -0.035, 0.076, 0.074, mix(FUR, SNOW, 0.3)], [0.345, -0.04, 0.03, 0.03, SOOT]],
  tilt: -22,
  more({ solid, lock, H, B, pose, R, flow, sides }) {
    // ears: up when it sits, laid back when it runs
    const back = clamp((26 - Math.abs(pose.arch - 14)) / 26), up = pose.pitch > 30 ? 1 : pose.rise === 0 && pose.arch === 17 ? 0.75 : 0.12 + 0 * back;
    for (const z of [1, -1]) {
      const n0 = solid.pos.length / 3;
      while (flow.length < n0 * 2) flow.push(0, 0);
      const a = H(-0.05, 0.13, 0.06 * z), L = 0.5, d: V3 = norm(sub(H(-0.05 - 1.0 * (1 - up) - 0.18, 0.13 + 0.25 + 0.75 * up, (0.06 + 0.12) * z), a));
      loft(solid, [{ c: a, w: 0.05, h: 0.035 }, { c: along(a, d, L * 0.3), w: 0.074, h: 0.03 }, { c: along(a, d, L * 0.65), w: 0.066, h: 0.024 }, { c: along(a, d, L * 0.9), w: 0.034, h: 0.016, col: SOOT }, { c: along(a, d, L), w: 0.008, h: 0.006, col: SOOT }], Math.max(6, sides - 5), [0.6, 0, 0.8 * z], own, mix(FUR, SOOT, 0.12));
      for (let i = n0; i < solid.pos.length / 3; i++) flow.push(0, -0.3);
    }
    const t = B(-0.75, 0.72);
    loft(solid, [-0.13, -0.09, 0, 0.09, 0.13].map((x) => ({ c: [t[0] + x * 0.6, t[1] + x * 0.5 + 0.03, 0] as V3, w: 0.12 * Math.sqrt(1 - (x / 0.135) ** 2) + 0.004, h: 0.12 * Math.sqrt(1 - (x / 0.135) ** 2) + 0.004 })), 8, [0, 1, 0], own, SNOW);
    for (let i = 0; i < 10; i++) { const L = 0.12, w = R() * TAU; lock((s) => along(t, [-0.7, 0.5 * Math.sin(w), 0.7 * Math.cos(w)], 0.09 + L * s), 0.04, norm([0.2, Math.sin(w), Math.cos(w)]), 0.02, SNOW); }
  },
};
export const rabbit = (detail: number) => (clip: number, u: number): Shape => clip === 0 || clip === 2 ? beast(RABBIT, bound(u, 20), detail) : clip === 1 ? beast(RABBIT, bound(0.12 + 0.55 * u, 20), detail) : down(beast(RABBIT, clip === 3 ? upright(u) : crouch(u), detail));

const REDDISH = hex("#74493a");
export const SQUIRREL: Build = {
  ...RABBIT, back: 0.5, coat: REDDISH, belly: hex("#e4d8c4"), legs: mix(REDDISH, SOOT, 0.1),
  trunk: [[-0.7, 0.0, 0.05, 0.06], [-0.64, 0.01, 0.12, 0.13], [-0.5, 0.03, 0.185, 0.2], [-0.26, 0.03, 0.185, 0.205], [0.0, 0.01, 0.17, 0.185], [0.22, 0.0, 0.155, 0.17], [0.4, 0.01, 0.13, 0.15], [0.52, 0.02, 0.07, 0.09]],
  hind: { len: [0.23, 0.27, 0.18, 0.2], at: [-0.38, 0.47], z: 0.14, r: [[0.075, 0.1], [0.04, 0.046], [0.038, 0.038], [0.046, 0.034]], muscle: [0.11, 0.16] },
  fore: { len: [0.17, 0.19, 0.09, 0.1], at: [0.34, 0.46], z: 0.1, r: [[0.048, 0.06], [0.034, 0.038], [0.032, 0.034], [0.038, 0.032]], muscle: [0.07, 0.1] },
  neck: { from: [0.36, 0.55, 0], to: [0.58, 0.68, 0], r: [[0.12, 0.14], [0.125, 0.14], [0.115, 0.13], [0.105, 0.115], [0.095, 0.1]] },
  head: [[-0.09, 0, 0.06, 0.07], [-0.01, 0.02, 0.112, 0.118], [0.09, 0.02, 0.11, 0.112], [0.18, -0.01, 0.08, 0.08], [0.25, -0.03, 0.05, 0.05, mix(REDDISH, SNOW, 0.25)], [0.285, -0.03, 0.02, 0.02, SOOT]],
  more({ solid, H, B, pose, flow, sides, lock, R }) {
    for (const z of [1, -1]) { const a = H(-0.03, 0.1, 0.055 * z), e = H(-0.06, 0.26, 0.085 * z); loft(solid, [{ c: a, w: 0.036, h: 0.026 }, { c: mix(a, e, 0.5), w: 0.034, h: 0.02 }, { c: e, w: 0.006, h: 0.005, col: SOOT }], 6, [1, 0, 0], own, REDDISH); }
    // the tail: as long as itself, streaming when it runs, and up over its back when it sits
    const n0 = solid.pos.length / 3, K = 12, long = 1.15, sit = pose.tail > 60, root = B(-0.68, 0.52);
    while (flow.length < n0 * 2) flow.push(0, 0);
    let p = root, a = (sit ? 152 : 200 - pose.tail) * deg;
    const rings: Ring[] = [];
    for (let i = 0; i < K; i++) { const s = i / (K - 1), r = 0.03 + 0.135 * Math.sin(Math.min(1, s * 1.05) * 3.0) ** 0.7; rings.push({ c: p, w: r * 0.72, h: r, col: mix(REDDISH, SNOW, 0.04 + 0.12 * s) }); a += sit ? (s < 0.62 ? -0.17 : 0.34) : -0.035; p = along(p, [Math.cos(a), Math.sin(a), 0], long / (K - 1)); }
    loft(solid, rings, Math.max(7, sides - 3), [0, 0.3, 1], own, REDDISH);
    for (let i = n0; i < solid.pos.length / 3; i++) flow.push(clamp(Math.hypot(solid.pos[i * 3] - root[0], solid.pos[i * 3 + 1] - root[1]) - 0.1, 0, 1.2) * 0.5, 0.41);
    for (let i = 0; i < 40; i++) { const k = 1 + Math.floor(R() * (K - 2)), q = rings[k], nx = rings[k + 1].c, w = R() * TAU, d = norm(sub(nx, q.c)), n: V3 = [-d[1] * Math.sin(w), d[0] * Math.sin(w), Math.cos(w)], L = 0.16 + 0.1 * R(); lock((s) => along(q.c, n, q.h * (0.8 + 0.5 * s), d, L * s), 0.03, n, 0.35, tone(mix(REDDISH, SNOW, 0.2 * R()), 0.8 + 0.4 * R())); }
  },
};
export const squirrel = (detail: number) => (clip: number, u: number): Shape =>
  clip === 0 || clip === 2 ? beast(SQUIRREL, bound(u, 18 + 14 * osc(u)), detail) : clip === 1 ? beast(SQUIRREL, bound(0.16 + 0.42 * u, 26), detail) : down(beast(SQUIRREL, clip === 3 ? { ...upright(u), tail: 90 } : { ...crouch(u), tail: 90 }, detail));

// ---- A lizard: flat and long, its legs out to the sides, its body swinging as it runs. Clips: 0 the run, 1 at rest, bobbing up on its fore legs.
export const LIZARD: Clip[] = [{ poses: 14, loop: true }, { poses: 12, loop: true }];
export const lizard = (detail: number) => (clip: number, u: number): Shape => {
  setFine(detail);
  const m = new Mesh("solid", true), run = clip === 0, w = u * TAU, back = hex("#5f7f78"), sand = hex("#b99c74"), dark = hex("#3b3a38"),
    bob = run ? 0 : Math.max(0, Math.sin(w * 2)) * (u < 0.6 ? 1 : 0), sway = (x: number) => (run ? 0.085 * Math.sin(w - x * 4.6) * (0.4 + Math.abs(x)) : 0.05 * Math.sin(x * 3)),
    C = (x: number, y: number): V3 => [x, 0.11 + y + (x > 0 ? 0.16 * bob * clamp(x / 0.35) : 0) + (run ? 0.02 : 0), sway(x)],
    spine: [number, number, number, number, V3][] = [[0.62, 0.02, 0.012, 0.012, dark], [0.58, 0.02, 0.045, 0.03, sand], [0.48, 0.03, 0.078, 0.05, sand], [0.38, 0.02, 0.062, 0.045, mix(sand, dark, 0.6)], [0.28, 0.01, 0.08, 0.055, back], [0.08, 0.01, 0.105, 0.062, back], [-0.14, 0, 0.09, 0.055, back], [-0.28, 0, 0.058, 0.045, mix(back, sand, 0.4)], [-0.5, -0.02, 0.036, 0.03, sand], [-0.8, -0.05, 0.02, 0.018, sand], [-1.12, -0.07, 0.006, 0.006, mix(sand, dark, 0.4)]];
  loft(m, spine.map(([x, y, a, b, col]) => ({ c: C(x, y), w: a, h: b, col })), 9, [0, 1, 0], (i, a, c) => (a > 0.55 && a < 0.95 ? mix(c, hex("#d8c8a8"), 0.7) : i % 6 < 2 ? tone(c, 0.78) : c), back);
  [[0.25, 1, 0], [0.25, -1, 0.5], [-0.2, 1, 0.5], [-0.2, -1, 0]].forEach(([x, z, at]) => {
    const f = run ? Math.sin(w + at * TAU) : x > 0 ? 0.25 : -0.3, lift = run ? Math.max(0, Math.cos(w + at * TAU)) * 0.05 : 0, h = C(x, 0), knee: V3 = [h[0] + 0.07 * f + (x < 0 ? 0.04 : 0), h[1] + 0.045, h[2] + 0.17 * z], foot: V3 = [h[0] + 0.17 * f + (x > 0 ? 0.05 : -0.02), 0.012 + lift, h[2] + 0.25 * z];
    loft(m, [{ c: h, w: 0.035, h: 0.035 }, { c: knee, w: 0.025, h: 0.025 }, { c: foot, w: 0.018, h: 0.014 }, { c: [foot[0] + 0.07, foot[1], foot[2] + 0.015 * z], w: 0.022, h: 0.006 }], 6, [0, 1, 0], own, mix(back, sand, 0.4));
  });
  return shape([m.done()]);
};

// ---- A fish that goes up rivers: a metre long, dark above, red along its side. One clip: a beat of its tail.
export const FISH: Clip[] = [{ poses: 14, loop: true }];
export const fish = (detail: number) => (_clip: number, u: number): Shape => {
  setFine(detail);
  const m = new Mesh("solid", true), w = u * TAU, over = hex("#4c5a4c"), side = hex("#94584e"), pale = hex("#d9d2c6"), Z = (x: number) => 0.16 * (0.12 + ((0.5 - x) / 1.0) ** 1.6) * Math.sin(w - x * 4.2),
    rings: [number, number, number][] = [[0.5, 0.008, 0.012], [0.45, 0.04, 0.05], [0.34, 0.066, 0.092], [0.16, 0.078, 0.12], [-0.04, 0.074, 0.12], [-0.22, 0.056, 0.092], [-0.36, 0.032, 0.054], [-0.43, 0.02, 0.042]];
  loft(m, rings.map(([x, a, b]) => ({ c: [x, 0, Z(x)] as V3, w: a, h: b, col: x > 0.3 ? mix(side, over, 0.6) : side })), 10, [0, 1, 0], (_i, a, c) => (a > 0.12 && a < 0.38 ? over : a > 0.6 && a < 0.9 ? pale : c), side);
  const fin = (pts: V3[], c: V3) => { const i = pts.map((p) => m.v(p, c, [0, 0.2, 1])); for (let k = 1; k < i.length - 1; k++) m.tri(i[0], i[k], i[k + 1]); };
  fin([[-0.4, 0, Z(-0.4)], [-0.62, 0.17, Z(-0.62)], [-0.55, 0.0, Z(-0.55)], [-0.62, -0.17, Z(-0.62)]], over);
  fin([[0.08, 0.1, Z(0.08)], [-0.02, 0.2, Z(-0.02)], [-0.14, 0.17, Z(-0.14)], [-0.12, 0.09, Z(-0.12)]], over);
  fin([[-0.16, -0.09, Z(-0.16)], [-0.24, -0.17, Z(-0.24)], [-0.28, -0.07, Z(-0.28)]], side);
  for (const z of [1, -1]) fin([[0.28, -0.06, 0.05 * z], [0.16, -0.13, 0.16 * z], [0.18, -0.07, 0.06 * z]], side);
  return shape([m.done()]);
};

// ---- A large soaring bird, body at the origin, wings 2.6 m across with their end feathers spread. Clips: 0 soaring, 1 beating.
export const SOARER: Clip[] = [{ poses: 10, loop: true }, { poses: 16, loop: true }];
export const vulture = (detail: number) => (clip: number, u: number): Shape => {
  setFine(detail);
  const m = new Mesh("solid", true), w = u * TAU, dark = hex("#3a302b"), brown = hex("#6b5644"), bare = hex("#b98f78"), white = hex("#d8cbb4"), beat = clip ? Math.sin(w) : 0, late = clip ? Math.sin(w - 0.9) : 0.12 * Math.sin(w);
  loft(m, [[-0.42, 0, 0.1, 0.012, dark], [-0.3, 0, 0.09, 0.05, dark], [-0.12, 0, 0.11, 0.1, brown], [0.1, 0.01, 0.115, 0.115, brown], [0.26, 0.02, 0.07, 0.075, white], [0.36, 0.0, 0.035, 0.035, bare], [0.45, -0.02, 0.042, 0.042, bare], [0.52, -0.05, 0.012, 0.016, dark]].map(([x, y, a, b, c]) => ({ c: [x as number, (y as number) - 0.05 * beat, 0] as V3, w: a as number, h: b as number, col: c as V3 })), 9, [0, 1, 0], own, brown);
  for (const z of [1, -1]) {
    const a1 = clip ? 0.5 * beat + 0.1 : 0.16 + 0.03 * Math.sin(w), a2 = clip ? 0.5 * beat + 0.6 * late : 0.06 + late * 0.3, at = (s: number, t: number): V3 => {
      const arm = Math.min(s, 0.5), hand = Math.max(0, s - 0.5), sweep = 0.14 * Math.min(1, arm / 0.4) - 0.1 * hand, chord = lerp(0.46, 0.4, arm / 0.5) * (1 - 0.25 * hand);
      return [0.2 + sweep - chord * t, 0.05 - 0.05 * beat + arm * Math.sin(a1) + hand * Math.sin(a2) + 0.03 * Math.sin(t * 3), z * (0.08 + arm * Math.cos(a1) + hand * Math.cos(a2))];
    }, S = 7, T = 3, up: V3 = norm([0, 1, -z * 0.3 * Math.sin(a1)]), ids = Array.from({ length: S + 1 }, (_, i) => Array.from({ length: T + 1 }, (_, j) => m.v(at((i / S) * 0.95, j / T), mix(brown, dark, clamp((j / T) * 1.2 + (i / S) * 0.3 - 0.2)), up, 0, 1)));
    for (let i = 0; i < S; i++) for (let j = 0; j < T; j++) z > 0 ? m.quad(ids[i][j], ids[i + 1][j], ids[i + 1][j + 1], ids[i][j + 1]) : m.quad(ids[i][j], ids[i][j + 1], ids[i + 1][j + 1], ids[i + 1][j]);
    // the end feathers, apart like fingers
    for (let k = 0; k < 6; k++) { const t = k / 5, a = at(0.93, t * 0.95), b = at(1.3 - 0.13 * t * t, t * 0.95), tip: V3 = [b[0] - 0.2 * t + 0.09 * (1 - t), b[1] + 0.05 * (1 - t), b[2]], q = [m.v([a[0] + 0.035, a[1], a[2]], dark, up), m.v([a[0] - 0.035, a[1], a[2]], dark, up), m.v([lerp(a[0], tip[0], 0.6) - 0.03, lerp(a[1], tip[1], 0.6), lerp(a[2], tip[2], 0.6)], dark, up), m.v(tip, dark, up), m.v([lerp(a[0], tip[0], 0.6) + 0.03, lerp(a[1], tip[1], 0.6), lerp(a[2], tip[2], 0.6)], dark, up)]; m.tri(q[0], q[1], q[2]), m.tri(q[0], q[2], q[4]), m.tri(q[4], q[2], q[3]); }
  }
  return shape([m.done()]);
};
void rng;

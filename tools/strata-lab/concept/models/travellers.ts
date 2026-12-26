// The three travellers who walk before us: grown men, 7.8 heads tall, on the bones of real ones (Drillis and Contini), lean, in loose clothes that hide what is under them; each has a hood, worn up or lying on the back (the owner, 2026-12-26: "I didn't want buff form factors. Longer cloaks, baggier clothes, hoods would be interesting"). The rows below say how far the cloth stands off the bone to the front, the back, outward and inward.
// They are made once, standing with their arms out and their legs a little apart, and every point knows which bones it goes with: what moves them is not here (../../painted/motion). No faces, by the owner's rule. Their cloaks: cloaks.ts.
//
// Everything in metres of a body 1.75 m tall: x ahead, y up, z to their right. `MEN` says how tall each is.
import { BAGS, type Bag, HIPS, MAN, TORSO, bagAt, cloakOf } from "./cloaks";
import { setFine } from "./creature";
import { Mesh, type V3, add, along, clamp, cross, dot, hex, lerp, mix, mul, norm, smooth, sub, tone, tube } from "./mesh";
import { both, crate, turned } from "./painted-party";
import { hand } from "./people";
import { hash } from "./tree";
import type { MeshData } from "./types";

export { type Cloak, MAN, cloakMesh, cloakOf } from "./cloaks";
export type Bone = "pelvis" | "waist" | "chest" | "head" | "thigh0" | "thigh1" | "shin0" | "shin1" | "foot0" | "foot1" | "toe0" | "toe1" | "upper0" | "upper1" | "fore0" | "fore1";
/** How they stand while they are made (0 the right one of a pair): where each bone begins, and which way it goes where that is not straight up. Legs straight, 6 degrees apart. */
export const STOOD: Record<Bone, { p: V3; d?: V3 }> = (() => {
  const o = { pelvis: { p: [0, HIPS, 0] }, waist: { p: [0, HIPS + MAN.waist, 0] }, chest: { p: [0, HIPS + MAN.chest, 0] }, head: { p: [0, HIPS + MAN.neck, 0] } } as Record<Bone, { p: V3; d?: V3 }>;
  for (const f of [0, 1] as const) {
    const s = f ? -1 : 1, d: V3 = [0, -Math.cos(0.105), s * Math.sin(0.105)], h: V3 = [0, HIPS, s * MAN.hip], a = along(h, d, MAN.thigh + MAN.shin), out: V3 = [0, -0.42, s * 0.9075], j: V3 = [MAN.shoulder[0], HIPS + MAN.shoulder[1], s * MAN.shoulder[2]];
    (o[`thigh${f}`] = { p: h, d }), (o[`shin${f}`] = { p: along(h, d, MAN.thigh), d }), (o[`foot${f}`] = { p: a }), (o[`toe${f}`] = { p: add(a, [MAN.ball, -0.068, 0]) }), (o[`upper${f}`] = { p: j, d: out }), (o[`fore${f}`] = { p: along(j, out, MAN.upper), d: out });
  }
  return o;
})();
type Ties = [Bone, number][];
const mix4 = (a: number[], b: number[], t: number) => a.map((x, i) => lerp(x, b[i], t));
interface Man {
  tall: number;
  /** Beside a middling one: how broad the trunk, how thick the limbs; a belly (m). */
  broad: number;
  limb: number;
  belly: number;
  skin: string;
  hair: string;
  beard?: string;
  /** Hair tied at the nape. */
  tail?: number;
  /** How much higher the hair begins over the brow (m). */
  brow: number;
  coat: string;
  /** How far below the hips the coat ends (m); how it is closed; what is tied round it. */
  long: number;
  front: "wrap" | "toggles" | "plain";
  belt: "leather" | "sash";
  trousers: string;
  /** Trousers that bag over the boots, over wound strips of cloth, or fall to the ankle. */
  legs: "boots" | "wound" | "wide";
  /** Sleeves: wide and open over a narrow one, gathered at the wrist, or gathered into wound strips. */
  sleeves: "open" | "cuffs" | "wound";
  strips: string;
  boots: string;
  /** What they have on over the coat and carry. */
  has: { bag: string; roll?: string; gourd?: number; hood: Hood; scarf?: string; clasp: "cord" | "bar" | "pin" };
}
/** `up`: worn, unless it is asked for otherwise. `peak`: how far its tip stands out behind (m). `rim`: the edge round the face; `cuff`: turned back so far (m). `cape`: how much lower it lies on the shoulders (m). */
interface Hood { c: string; up: boolean; peak: number; rim: string; cuff: number; cape: number }
export const MEN: Record<string, Man> = {
  // tall and lean, in a long wrapped coat, his hood up
  "walker-red": { tall: 1.84, broad: 0.97, limb: 0.96, belly: 0, skin: "#a9744f", hair: "#2c221c", brow: 0, coat: "#5d4c3f", long: 0.3, front: "wrap", belt: "leather", trousers: "#403731", legs: "boots", sleeves: "open", strips: "#8b7a62", boots: "#4a3527", has: { bag: "#7a5a3c", hood: { c: "#8c2e28", up: true, peak: 0.04, rim: "#5e2320", cuff: 0, cape: 0 }, clasp: "cord" } },
  // older, a full beard going grey, a coat to the knees; his hood lies on his back
  "walker-ochre": { tall: 1.78, broad: 1.03, limb: 1.02, belly: 0.01, skin: "#c08d68", hair: "#6e5f50", beard: "#85786a", brow: 0.017, coat: "#62634c", long: 0.39, front: "toggles", belt: "sash", trousers: "#54453a", legs: "wound", sleeves: "cuffs", strips: "#a3926f", boots: "#3f3128", has: { bag: "#6a4a33", gourd: -2.3, hood: { c: "#9c7334", up: false, peak: 0.02, rim: "#6b4d27", cuff: 0, cape: 0 }, scarf: "#5d4633", clasp: "bar" } },
  // slim and younger, the hair tied behind; a shorter coat, wide trousers, a grey hood with its edge turned back
  "walker-blue": { tall: 1.76, broad: 0.95, limb: 0.95, belly: 0, skin: "#8f5f40", hair: "#4a3220", tail: 1, brow: 0.006, coat: "#968d76", long: 0.19, front: "plain", belt: "sash", trousers: "#4a4d56", legs: "wide", sleeves: "wound", strips: "#6f675a", boots: "#5a4130", has: { bag: "#7c4b35", roll: "#8f8468", hood: { c: "#46566a", up: true, peak: 0.01, rim: "#8e9ca6", cuff: 0.034, cape: 0.05 }, clasp: "pin" } },
};

/** As the page asks for them: how tall (m), and the step of a walk and a run (m, s). */
export const THREE = Object.fromEntries(([["walker-red", 1.02, 1.04, 0.66], ["walker-ochre", 0.94, 1, 0.7], ["walker-blue", 0.98, 0.96, 0.62]] as const).map(([n, step, walk, run]) => { const k = MEN[n].tall / 1.75; return [n, { tall: MEN[n].tall, walk: { stride: step * k, seconds: walk }, run: { stride: 1.55 * k, seconds: run } }]; }));

// ---- A body, from rows.

/** A smooth curve through rows of numbers, by the first of each. */
const rows = (R: number[][]) => (s: number): number[] => {
  let i = 0;
  while (i < R.length - 2 && s > R[i + 1][0]) i++;
  const [a, b, c, d] = [R[Math.max(0, i - 1)], R[i], R[i + 1], R[Math.min(R.length - 1, i + 2)]], h = c[0] - b[0], t = clamp((s - b[0]) / h);
  return b.map((x, e) => { const p = c[0] === a[0] ? 0 : ((c[e] - a[e]) / (c[0] - a[0])) * h, q = d[0] === b[0] ? 0 : ((d[e] - x) / (d[0] - b[0])) * h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * x + (t3 - 2 * t2 + t) * p + (3 * t2 - 2 * t3) * c[e] + (t3 - t2) * q; });
};
/** How far the edge is from the middle at an angle (0 ahead, a quarter turn outward), the four sides each their own; `e` 2 round, more: squarer. */
const edge = (a: number, front: number, back: number, out: number, inn: number, e = 2.2) => { const x = Math.cos(a), y = Math.sin(a); return (Math.abs(x / (x > 0 ? front : back)) ** e + Math.abs(y / (y > 0 ? out : inn)) ** e) ** (-1 / e); };
/** Places along: `n` between `a` and `b`, closer together where it bends (`at`). */
const steps = (a: number, b: number, n: number, at: number[] = []) => { const w = (s: number) => 1 + at.reduce((x, k) => x + 1.6 * Math.exp(-(((s - k) / 0.055) ** 2)), 0), N = 200, run = [0]; for (let i = 0; i < N; i++) run.push(run[i] + w(lerp(a, b, (i + 0.5) / N))); return Array.from({ length: n + 1 }, (_, i) => { const t = (run[N] * i) / n; let j = 0; while (j < N - 1 && run[j + 1] < t) j++; return lerp(a, b, (j + (t - run[j]) / (run[j + 1] - run[j])) / N); }); };
const TURN = 2 * Math.PI;
/** A closed skin round a line: `p` its place at s along and angle a. `ends`: shut with a face of this colour, a little way in. */
function round(m: Mesh, n: number, ss: number[], p: (s: number, a: number) => V3, col: (s: number, a: number) => V3, ends: (V3 | null)[] = [null, null]) {
  const mid = (s: number) => mul([0, 1, 2, 3].reduce((x, k) => add(x, p(s, (k * TURN) / 4)), [0, 0, 0] as V3), 0.25), h = 0.004, first = ss[0], last = ss[ss.length - 1], way = norm(sub(mid(last), mid(first)));
  const id = ss.map((s) => { const o = mid(s); return Array.from({ length: n }, (_, i) => { const a = (i / n) * TURN, q = p(s, a), g = cross(sub(p(s, a + 0.06), p(s, a - 0.06)), sub(p(Math.min(last, s + h), a), p(Math.max(first, s - h), a))), l = Math.hypot(...g); return m.v(q, col(s, a), l < 1e-12 ? way : mul(g, (dot(g, sub(q, o)) < 0 ? -1 : 1) / l), 0, 1); }); });
  for (let j = 0; j + 1 < ss.length; j++) for (let i = 0; i < n; i++) m.quad(id[j][i], id[j][(i + 1) % n], id[j + 1][(i + 1) % n], id[j + 1][i]);
  ends.forEach((c, e) => { if (!c) return; const s = e ? last : first, w = mul(way, e ? 1 : -1), k = m.v(along(mid(s), w, -0.012), c, w, 0, 1), r = Array.from({ length: n }, (_, i) => m.v(p(s, (i / n) * TURN), c, w, 0, 1)); for (let i = 0; i < n; i++) m.tri(k, r[i], r[(i + 1) % n]); });
}
/** A fold of cloth: round on its back, narrow in its valley (-1 to 1). */
const fold = (x: number) => 2.3 * Math.sqrt(Math.sin(x / 2) ** 2 + 0.02) - 1.32;
/** How loose cloth hangs round a limb (m off its middling place): `k` long folds, from where it is held (`from`) down; folds across where it bends (`at`); rings where it bunches up over what holds it (`low`). */
const drape = (s: number, a: number, o: { from: number; at: number; low: number; k: number; seed: number }) => {
  const bunch = smooth(o.low - 0.17, o.low - 0.05, s), slant = 1.5 * Math.sin(a + o.seed) + 0.9 * Math.sin(3 * a + 2 * o.seed) + 1.3 * Math.sin(s * 19 + o.seed);
  return 0.0095 * fold(o.k * a + 1.9 * Math.sin(s * 6 + o.seed) + o.seed * 3) * smooth(o.from, o.from + 0.22, s) * (1 - 0.8 * bunch) * (1 - 0.6 * Math.exp(-(((s - o.at) / 0.06) ** 2))) +
    0.0045 * fold((TURN * s) / 0.11 + 2.2 * Math.cos(a + o.seed) + 0.8 * Math.sin(2 * a)) * Math.exp(-(((s - o.at) / 0.07) ** 2)) + 0.0075 * fold((TURN * s) / 0.1 + slant) * bunch;
};
/** Strips of cloth wound round a limb: how far off, and how light, there. */
const strips = (s: number, a: number): [number, number] => { const q = s / 0.038 + a / TURN, f = q - Math.floor(q); return [0.0045 * (1 - f), 1.04 - 0.4 * smooth(0.72, 1, f) + 0.05 * Math.sin(Math.floor(q) * 2.4)]; };
/** Leg, in loose trousers: s down from the hip joint; middle ahead of the bone, then the four sides. They bag over what holds them below the knee. */
const BAGGED = rows([[-0.05, -0.008, 0.06, 0.08, 0.055, 0.07], [0.03, -0.007, 0.084, 0.1, 0.076, 0.08], [0.11, -0.003, 0.096, 0.104, 0.088, 0.086], [0.21, 0, 0.097, 0.102, 0.09, 0.087], [0.32, 0, 0.093, 0.099, 0.088, 0.085], [0.435, 0, 0.096, 0.1, 0.092, 0.086], [0.52, -0.002, 0.099, 0.112, 0.1, 0.092], [0.585, -0.004, 0.1, 0.119, 0.104, 0.095], [0.632, -0.004, 0.093, 0.11, 0.096, 0.089], [0.655, -0.004, 0.062, 0.074, 0.064, 0.062], [0.67, -0.004, 0.05, 0.06, 0.05, 0.05]]);
/** The same, falling wide to the ankle. */
const WIDE = rows([[-0.05, -0.008, 0.06, 0.08, 0.055, 0.07], [0.03, -0.007, 0.084, 0.1, 0.076, 0.08], [0.11, -0.003, 0.096, 0.104, 0.088, 0.086], [0.21, 0, 0.097, 0.102, 0.09, 0.087], [0.32, 0, 0.092, 0.097, 0.087, 0.084], [0.435, 0, 0.089, 0.09, 0.083, 0.08], [0.55, -0.003, 0.084, 0.095, 0.082, 0.079], [0.68, -0.002, 0.083, 0.097, 0.082, 0.078], [0.79, 0, 0.087, 0.101, 0.083, 0.079], [0.84, 0.002, 0.091, 0.105, 0.085, 0.08]]);
/** The boot's shaft, by the same measure. */
const SHAFT = rows([[0.6, -0.006, 0.061, 0.085, 0.067, 0.066], [0.625, -0.006, 0.06, 0.082, 0.065, 0.064], [0.68, -0.004, 0.054, 0.069, 0.056, 0.055], [0.75, 0, 0.047, 0.055, 0.045, 0.044], [0.8, 0.002, 0.048, 0.054, 0.042, 0.041], [0.845, 0.004, 0.054, 0.059, 0.04, 0.039], [0.885, 0.005, 0.062, 0.066, 0.038, 0.037], [0.905, 0.005, 0.06, 0.064, 0.034, 0.033]]);
/** The foot in its boot: ahead of the ankle, how high its top, how far out and in. 27 cm. */
const FOOT = rows([[-0.068, -0.045, 0.018, 0.018], [-0.06, -0.012, 0.031, 0.03], [-0.035, 0.015, 0.038, 0.036], [0.01, 0.036, 0.039, 0.037], [0.05, 0.024, 0.041, 0.039], [0.09, -0.004, 0.045, 0.044], [0.13, -0.028, 0.047, 0.046], [0.165, -0.037, 0.043, 0.041], [0.19, -0.046, 0.031, 0.03], [0.204, -0.058, 0.012, 0.012]]);
/** Arm, in a loose sleeve gathered at the wrist: s from the shoulder joint. It hangs under the arm, that is behind it. */
const SLEEVE = rows([[-0.09, 0, 0.03, 0.03, 0.03, 0.03], [-0.05, 0, 0.049, 0.052, 0.042, 0.048], [0.01, 0, 0.058, 0.06, 0.049, 0.056], [0.07, 0, 0.059, 0.062, 0.052, 0.058], [0.15, 0, 0.059, 0.064, 0.052, 0.059], [0.24, 0, 0.059, 0.067, 0.052, 0.061], [0.305, 0, 0.06, 0.07, 0.053, 0.063], [0.38, 0, 0.063, 0.082, 0.057, 0.07], [0.45, 0, 0.065, 0.091, 0.059, 0.074], [0.505, 0, 0.061, 0.084, 0.056, 0.069], [0.535, 0, 0.044, 0.049, 0.043, 0.045], [0.556, 0, 0.039, 0.039, 0.039, 0.039]]);
/** One that is wide and open below. */
const OPEN = rows([[-0.09, 0, 0.03, 0.03, 0.03, 0.03], [-0.05, 0, 0.049, 0.052, 0.042, 0.048], [0.01, 0, 0.058, 0.06, 0.049, 0.056], [0.07, 0, 0.059, 0.062, 0.052, 0.058], [0.15, 0, 0.059, 0.064, 0.052, 0.059], [0.24, 0, 0.059, 0.069, 0.053, 0.061], [0.305, 0, 0.06, 0.075, 0.054, 0.063], [0.38, 0, 0.061, 0.088, 0.056, 0.067], [0.45, 0, 0.063, 0.104, 0.058, 0.071], [0.5, 0, 0.064, 0.114, 0.059, 0.073]]);
/** The arm under it, and the wrist. */
const WRIST = rows([[0.38, 0, 0.046, 0.046, 0.045, 0.045], [0.45, 0, 0.043, 0.042, 0.043, 0.042], [0.52, 0, 0.037, 0.035, 0.037, 0.036], [0.556, 0, 0.037, 0.036, 0.038, 0.037]]);
/** A hood that is worn: height over the hips, middle, how far to the front (where its edge would meet), to the back, half as wide, and where the opening for the face begins (radians from ahead). */
const HOOD = rows([[0.53, -0.014, 0.094, 0.142, 0.15, 0.1], [0.565, -0.01, 0.093, 0.14, 0.132, 0.3], [0.6, -0.005, 0.096, 0.13, 0.12, 0.8], [0.66, 0, 0.1, 0.139, 0.116, 1.0], [0.715, 0, 0.104, 0.15, 0.114, 1.02], [0.765, 0, 0.108, 0.15, 0.104, 0.96], [0.805, 0, 0.11, 0.143, 0.083, 0.84], [0.835, 0, 0.107, 0.132, 0.053, 0.62], [0.852, 0, 0.101, 0.118, 0, 0.12]]);
/** The head: height over the hips, its middle, then front, back and half its width. The chin at 0.59, the crown at 0.815: 22.5 cm. */
const HEAD = rows([[0.578, 0.05, 0.012, 0.03, 0.02], [0.589, 0.042, 0.043, 0.06, 0.037], [0.608, 0.026, 0.062, 0.075, 0.051], [0.632, 0.014, 0.077, 0.087, 0.06], [0.66, 0.006, 0.085, 0.096, 0.067], [0.695, 0.002, 0.087, 0.101, 0.073], [0.732, 0, 0.089, 0.103, 0.0765], [0.765, -0.003, 0.081, 0.099, 0.074], [0.79, -0.006, 0.064, 0.082, 0.061], [0.807, -0.008, 0.04, 0.054, 0.04], [0.8155, -0.009, 0.004, 0.005, 0.004]]);

/** What the back does by height over the hips. */
const spine = (h: number): Ties => { const a = smooth(0.02, 0.17, h), b = smooth(0.17, 0.34, h), c = smooth(0.545, 0.605, h); return [["pelvis", 1 - a], ["waist", a * (1 - b)], ["chest", b * (1 - c)], ["head", c]]; };
/** One of them, as he stands (`STOOD`), with all he wears and carries but the cloak: the mesh, and for each point up to four bones and how much of each (`bones` names them). `curl`: 0.45 open hands, 1.6 fists; the points stay the same ones. `hooded`: his hood up, or lying on his back. */
export function travellerOf(name: string, detail: number, curl: [number, number] = [0.45, 0.45], hooded = MEN[name].has.hood.up): { mesh: MeshData; bones: Bone[]; bone: Uint8Array; part: Float32Array } {
  setFine(detail);
  const M = MEN[name], H = M.has, D = detail, m = new Mesh("solid"), ties: Ties[] = [], seed = name.length + M.tall * 10, n = [6, 12, 24][D], fine = D === 2;
  /** What is made in `make` goes with these bones. */
  const part = (by: (p: V3) => Ties, make: () => void) => { make(); for (let i = ties.length; i < m.pos.length / 3; i++) ties.push(by([m.pos[i * 3], m.pos[i * 3 + 1], m.pos[i * 3 + 2]])); };
  const weave = (c: V3, u: number, v: number) => tone(c, 1 + (fine ? 0.05 * (hash(seed, Math.round(u * 60), Math.round(v * 60)) - 0.5) : 0) + 0.03 * Math.sin(u * 5 + v * 21)), [coat, wool, boot, skin, hair] = [M.coat, M.trousers, M.boots, M.skin, M.hair].map((c) => hex(c));
  // the coat's folds: from the shoulders down, where it bags over the belt, and wide ones below it
  const folds = (h: number, a: number) => (D ? 0.0055 * smooth(0.1, 0.14, h) * smooth(0.34, 0.2, h) * fold(7 * a + 2 * Math.sin(2 * a + seed) + h * 9) + 0.0045 * smooth(0.18, 0.3, h) * smooth(0.52, 0.42, h) * fold(5 * a + 1.6 * Math.sin(h * 13 + seed)) + 0.011 * lerp(1, 0.5, smooth(0, -0.8, Math.cos(a))) * smooth(0.07, -0.14, h) * fold(7 * a + 1.3 * Math.sin(2 * a + seed) + seed) : 0);
  const torso = (h: number, a: number, off = 0): V3 => {
    const [, x, f, b, w] = trunk(h), up = smooth(0.42, 0.52, h), belly = M.belly * Math.exp(-(((h - 0.16) / 0.1) ** 2)) * Math.max(0, Math.cos(a)) * f * 9, wide = lerp(M.broad, 1, smooth(0.5, 0.56, h)), r = edge(a, f, b, w * wide, w * wide, lerp(2.4, 2, Math.max(up, smooth(-0.02, -0.12, h) * smooth(0, -0.5, Math.cos(a))))) + folds(h, a) + belly + off + lerp(0.13, -0.05, smooth(0.2, -0.7, Math.cos(a))) * Math.max(0, -0.12 - h);
    return [x + r * Math.cos(a), HIPS + h, r * Math.sin(a)];
  };
  const trunk = rows(TORSO);
  const byTrunk = (p: V3): Ties => {
    const h = p[1] - HIPS; if (h > 0.05) return spine(h);
    // the coat's skirt goes with the thighs, more in front than behind, and smoothly from one to the other
    const t = smooth(0.05, -0.065, h) * lerp(0.6, 0.97, smooth(-0.06, 0.06, p[0])), r = smooth(-0.05, 0.05, p[2]);
    return [["pelvis", 1 - t], ["thigh0", t * r], ["thigh1", t * (1 - r)]];
  };
  // trousers, boots, feet
  for (const f of [0, 1] as const) {
    const s = f ? -1 : 1, { p: hip, d } = STOOD[`thigh${f}`], ankle = STOOD[`foot${f}`].p, side = norm(cross([1, 0, 0], mul(d!, s))), k = M.limb,
      ring = (R: (s: number) => number[], off = 0) => (t: number, a: number): V3 => { const [, x, fr, ba, ou, inn] = R(t), r = edge(a, fr * k, ba * k, ou * k, inn * k, 2.15) + off; return add(along(hip, d!, t), add([x + r * Math.cos(a), 0, 0], mul(side, r * Math.sin(a)))); };
    const byLeg = (p: V3): Ties => { const t = dot(sub(p, hip), d!), a = smooth(-0.07, 0.06, t), b = smooth(MAN.thigh - 0.075, MAN.thigh + 0.075, t); return [["pelvis", 1 - a], [`thigh${f}`, a * (1 - b)], [`shin${f}`, a * b]]; }, byShaft = (p: V3): Ties => { const c = smooth(0.815, 0.87, dot(sub(p, hip), d!)); return [[`shin${f}`, 1 - c], [`foot${f}`, c]]; };
    const wide = M.legs === "wide", low = wide ? 0.838 : 0.668, R = wide ? WIDE : BAGGED, hang = { from: 0.08, at: MAN.thigh, low: wide ? 0.86 : 0.65, k: 4, seed: seed + f * 1.7 }, off = (t: number, a: number) => (D ? drape(t, a, hang) * smooth(low + 0.03, low - 0.03, t) : 0);
    part(byLeg, () => round(m, n, steps(-0.05, low, [5, 12, 32][D], [MAN.thigh, wide ? 0.78 : 0.6]), (t, a) => ring(R, off(t, a))(t, a), (t, a) => weave(tone(wool, 1 + 15 * off(t, a)), a, t * 4), [null, wide ? tone(wool, 0.35) : null]));
    part(byShaft, () => {
      if (M.legs === "wound") {
        // strips of cloth from the knee to a low boot
        const c = hex(M.strips), turn = (t: number, a: number) => (fine ? strips(t, a * s) : [0, 0.95 + 0.06 * Math.sin(t * 160 + a)]);
        round(m, n, steps(0.63, 0.84, [2, 5, 24][D]), (t, a) => ring(SHAFT, -0.007 + turn(t, a)[0])(t, a), (t, a) => tone(c, turn(t, a)[1]));
      }
      const top = M.legs === "wound" ? 0.812 : wide ? 0.76 : 0.63;
      round(m, n, steps(top, 0.905, [3, 4, 9][D]), ring(SHAFT, M.legs === "wound" ? 0.004 : 0), (t, a) => tone(boot, 0.95 + 0.1 * Math.sin(t * 60 + a) * smooth(0.72, 0.8, t)));
      if (D && M.legs === "wound") round(m, n, steps(0.806, 0.832, fine ? 4 : 2), (t, a) => ring(SHAFT, 0.0045 + 0.006 * Math.sqrt(Math.max(0, 1 - ((t - 0.819) / 0.0135) ** 2)))(t, a), () => tone(boot, 1.3));
    });
    const byFoot = (p: V3): Ties => { const x = p[0] - ankle[0], y = p[1] - ankle[1], c = smooth(-0.01, 0.045, y), e = smooth(MAN.ball - 0.02, MAN.ball + 0.025, x); return [[`shin${f}`, c], [`foot${f}`, (1 - c) * (1 - e)], [`toe${f}`, (1 - c) * e]]; };
    const sole = -0.067, foot = (low: number, high: (x: number) => number, off: number) => (x: number, a: number): V3 => { const [, , ou, inn] = FOOT(x), t = high(x), c = Math.sin(a), y = Math.cos(a), e = 2.7, w = (c > 0 ? ou : inn) + off, r = (Math.abs(y) ** e + Math.abs(c) ** e) ** (-1 / e); return [ankle[0] + x, ankle[1] + (t + low) / 2 + ((t - low) / 2) * y * r, ankle[2] + s * (0.1 * x + w * c * r * (y > 0 ? 1 - 0.22 * (y * r) ** 2 : 1))]; };
    part(byFoot, () => {
      round(m, fine ? 14 : n, steps(-0.068, 0.204, [4, 7, 15][D], [-0.05, 0.19]), foot(sole, (x) => FOOT(x)[1], 0), (x, a) => tone(boot, 0.92 + 0.12 * Math.max(0, Math.cos(a)) - 0.1 * smooth(0.12, 0.2, x)), [boot, boot]);
      if (D) { round(m, fine ? 12 : 8, steps(-0.069, 0.206, fine ? 11 : 5), foot(-0.08, () => sole + 0.012, -0.002), () => tone(boot, 0.45), [tone(boot, 0.45), tone(boot, 0.45)]); }
    });
  }
  // the coat: a wide body, bagging over the belt, and two skirts, open in front and behind, each going with its own leg
  const SK = -M.long, leather = tone(boot, 0.8), sash = tone(hex(H.scarf ?? H.hood.c), 0.95), trim = tone(coat, 0.66);
  part(byTrunk, () => round(m, [9, 18, 36][D], steps(D ? 0.09 : 0.05, 0.575, [5, 9, 22][D], [0.13, 0.5]), torso, (h, a) => weave(tone(coat, 1 + 15 * folds(h, a)), a, h * 5)));
  for (const f of [0, 1] as const) {
    const own = (p: V3): Ties => {
      const h = p[1] - HIPS, t = smooth(0.05, -0.07, h) * lerp(0.72, 0.96, smooth(-0.06, 0.06, p[0])), r = lerp(smooth(-0.05, 0.05, p[2]), 1 - f, smooth(-0.02, -0.11, h));
      return [["pelvis", 1 - t], ["thigh0", t * r], ["thigh1", t * (1 - r)]];
    };
    const [from, to] = f ? [Math.PI - 0.1, TURN + 0.13] : [-0.13, Math.PI + 0.1], u = [5, 9, 20][D], v = [3, 5, 14][D], at = (i: number, j: number): [number, number] => [lerp(0.095, SK, j / v), lerp(from, to, i / u)];
    part(own, () => both(m, u, v, (i, j) => { const [h, a] = at(i, j); return torso(h, a, f ? 0 : 0.005 * smooth(0.06, 0, h)); }, (i, j) => { const a = at(i, j)[1]; return [Math.cos(a), 0, Math.sin(a)]; }, (i, j) => { const [h, a] = at(i, j); return weave(D && (h < SK + 0.03 || i === (f ? u : 0)) ? trim : tone(coat, 1 + 13 * folds(h, a)), a, h * 5); }, 0.45));
  }
  part(byTrunk, () => {
    if (!D) return;
    const at = torso, big = fine ? 36 : 18;
    if (M.belt === "leather") { round(m, big, [0.08, 0.084, 0.112, 0.116], (h, a) => torso(h, a, h > 0.082 && h < 0.114 ? 0.0095 : 0.002), () => leather); crate(m, at(0.098, 0, 0.014), [0.003, 0, 0], [0, 0.021, 0], [0, 0, 0.024], BRONZE, 0.15); }
    else {
      // a length of cloth wound round twice, tied at the side, its ends hanging down
      round(m, big, steps(0.058, 0.128, fine ? 9 : 4), (h, a) => torso(h, a, 0.0065 + 0.0105 * Math.sqrt(Math.max(0, 1 - ((h - 0.093) / 0.0355) ** 2)) + 0.0025 * Math.sin(h * 270 + 2.5 * Math.sin(a + seed))), (h, a) => tone(sash, 1 + 0.16 * Math.sin(h * 270 + 2.5 * Math.sin(a + seed))));
      const q = 0.62;
      round(m, fine ? 9 : 5, steps(-1, 1, fine ? 6 : 3), (t, a) => { const r = 0.004 + 0.021 * Math.sqrt(Math.max(0, 1 - t * t)); return add(torso(0.092, q, 0.024), [0.6 * r * Math.cos(a), 0.024 * t, r * Math.sin(a)]); }, (t) => tone(sash, 1.05 + 0.1 * Math.sin(t * 9)));
      for (const [e, l] of [[-0.11, 0.21], [0.12, 0.15]]) both(m, 2, fine ? 8 : 3, (i, j) => { const t = j / (fine ? 8 : 3); return torso(0.09 - l * t, q + e * t ** 0.6 + (i - 1) * (0.05 + 0.11 * t), 0.022 + 0.008 * Math.sin(t * 5 + e * 20) + (i === 1 ? 0.006 : 0)); }, () => [Math.cos(q), 0, Math.sin(q)], (i, j) => tone(sash, (i === 1 ? 1.1 : 0.9) - 0.02 * j));
    }
    const seam = (p: [number, number][], r: number, c: V3) => cord(m, p.map(([h, a]) => at(h, a, 0.001)), r, c, fine ? 5 : 3), N = fine ? 16 : 6;
    if (M.front === "wrap") both(m, 1, N, (i, j) => { const q = j / N; return at(lerp(0.52, 0.112, q), lerp(0.32, -0.95, q ** 1.15) + (i - 0.5) * 0.26, 0.0055); }, (_i, j) => { const a = lerp(0.32, -0.95, j / N); return [Math.cos(a), 0, Math.sin(a)]; }, () => trim, 0.7);
    else if (M.front === "toggles") { seam(Array.from({ length: N }, (_, i) => [lerp(0.13, 0.5, i / (N - 1)), 0.05]), 0.0035, tone(coat, 0.5)); if (fine) for (const h of [0.17, 0.25, 0.33, 0.41]) crate(m, at(h, 0.05, 0.007), [0.005, 0, 0], [0, 0.006, 0], [0, 0, 0.021], hex("#b09a72"), 0.3); }
    if (fine) seam(Array.from({ length: 19 }, (_, i) => [0.4 + 0.012 * Math.cos(i * 0.35), lerp(2.0, TURN - 2.0, i / 18)]), 0.0028, tone(coat, 0.62));
  });
  // neck, a low collar, the head
  const byHead = (p: V3): Ties => spine(p[1] - HIPS);
  part(byHead, () => {
    round(m, [6, 9, 18][D], steps(0.53, 0.64, [2, 3, 6][D]), (h, a) => { const t = smooth(0.53, 0.64, h), r = edge(a, 0.057, 0.063 - 0.004 * t, 0.06, 0.06, 2) * (0.96 + 0.04 * M.limb); return [lerp(-0.012, 0.004, t) + r * Math.cos(a), HIPS + h, r * Math.sin(a)]; }, () => tone(skin, 0.86));
    if (D && !hooded) {
      const cu = (q: number, v: number, o: number): V3 => { const a = lerp(0.36, TURN - 0.36, q), r = 0.07 + 0.012 * v + o, h = 0.538 + 0.045 * v - 0.028 * Math.max(0, Math.cos(a)); return [-0.01 + r * 1.04 * Math.cos(a), HIPS + h, r * 1.05 * Math.sin(a)]; }, u = fine ? 22 : 10, w = fine ? 3 : 1;
      both(m, u, w, (i, j) => cu(i / u, 1 - j / w, 0), (i) => { const a = lerp(0.36, TURN - 0.36, i / u); return [Math.cos(a), 0, Math.sin(a)]; }, (_i, j) => tone(coat, j ? 1 : 1.18), 0.7);
    }
    const skull = (h: number, a: number, off = 0): V3 => { const [, x, f, b, w] = HEAD(h), front = Math.max(0, Math.cos(a)), r = edge(a, f, b, w, w, lerp(2.25, 2, smooth(0.62, 0.72, h))) + off - 0.004 * Math.exp(-(((h - 0.703) / 0.016) ** 2)) * front ** 3; return [x + r * Math.cos(a), HIPS + h, r * Math.sin(a)]; };
    round(m, [7, 12, 24][D], steps(0.578, 0.8155, [5, 8, 18][D]), skull, (h, a) => tone(!D && M.beard && h < 0.65 && Math.cos(a) > 0 ? hex(M.beard) : skin, 0.9 + 0.1 * smooth(0.6, 0.68, h) - 0.1 * Math.exp(-(((h - 0.703) / 0.016) ** 2)) * Math.max(0, Math.cos(a)) ** 3), [tone(skin, 0.8), null]);
    if (D) for (const s of [1, -1]) round(m, fine ? 9 : 5, steps(-0.031, 0.031, fine ? 6 : 3), (t, a) => { const q = Math.sqrt(Math.max(0.02, 1 - (t / 0.0315) ** 2)); return [-0.008 - 0.2 * t + 0.017 * q * Math.cos(a), HIPS + 0.678 + t, s * (0.0735 + 0.0085 * q * (1 + Math.sin(a)))]; }, (_t, a) => tone(skin, 0.84 + 0.12 * Math.sin(a)));
    // hair: from the crown down to its line: over the brow, higher at the temples, down before the ear, round behind it to the nape
    const LINE = rows([[0, 0.76], [0.35, 0.762], [0.75, 0.77], [0.98, 0.758], [1.14, 0.725], [1.28, 0.685], [1.4, 0.668], [1.52, 0.676], [1.66, 0.7], [1.84, 0.69], [2.02, 0.64], [2.3, 0.612], [2.75, 0.602], [3.2, 0.6]]), line = (a: number) => { const b = Math.abs(a > Math.PI ? a - TURN : a); return LINE(b)[1] + M.brow * smooth(1.25, 0.7, b) * (b < 0.35 ? 0.75 : 1); },
      N = [8, 16, 40][D], V = [4, 6, 12][D], lock = (a: number, v: number) => Math.sin(a * 21 + 3 * Math.sin(v * 4 + a * 2)), heart: V3 = [-0.006, HIPS + 0.715, 0],
      H = (i: number, j: number): V3 => { const a = (i / N) * TURN, v = j / V, p = skull(lerp(0.8155, line(a), v ** 1.7), a), back = Math.max(0, -Math.cos(a)); return along(p, norm(sub(p, heart)), (0.0125 + 0.0085 * (1 - v) ** 2 + 0.006 * back * Math.sin(Math.PI * v) + 0.005 * Math.max(0, Math.cos(a)) * Math.sin(Math.PI * v)) * (1 - v ** 3.2) * (hooded ? 0.45 : 1) + 0.001 + (fine ? 0.0016 * lock(a, v) * v : 0)); };
    const top = m.v([-0.009, HIPS + (hooded ? 0.8245 : 0.8375), 0], hair, [0, 1, 0], 0, 1), ids = Array.from({ length: V }, (_, q) => Array.from({ length: N }, (_, i) => { const j = q + 1, g = norm(cross(sub(H(i + 0.5, j), H(i - 0.5, j)), sub(H(i, j + 0.3), H(i, j - 0.5)))), p = H(i, j), o = sub(p, [0, HIPS + 0.69, 0]); return m.v(p, mix(tone(hair, 1 + 0.16 * lock((i / N) * TURN, j / V)), skin, j === V ? 0.4 : 0), dot(g, o) < 0 ? mul(g, -1) : g, 0, 1); }));
    for (let i = 0; i < N; i++) { m.tri(top, ids[0][i], ids[0][(i + 1) % N]); for (let j = 0; j + 1 < V; j++) m.quad(ids[j][i], ids[j + 1][i], ids[j + 1][(i + 1) % N], ids[j][(i + 1) % N]); }
    if (M.tail && D && !hooded) round(m, fine ? 8 : 5, steps(0, 1, fine ? 9 : 4), (t, a) => { const r = 0.0045 + 0.0125 * Math.sin(Math.PI * clamp(0.16 + 0.8 * t)) ** 0.8; return [-0.108 - 0.018 * Math.sin(2.4 * t) + r * Math.cos(a), HIPS + 0.655 - 0.115 * t, r * 1.1 * Math.sin(a)]; }, (t, a) => (t < 0.12 ? hex("#6a4a33") : tone(hair, 1 + 0.14 * Math.sin(a * 3 + 9 * t))), [hair, hair]);
    if (M.beard && D) {
      // from the ears along the jaw and round the mouth, fullest at the chin
      const c = hex(M.beard), u = fine ? 24 : 10, w = fine ? 7 : 3, B = (i: number, j: number): V3 => {
        const a = lerp(-1.62, 1.62, i / u), v = Math.min(1, (j / w) / 0.8), tuck = smooth(0.78, 1, j / w), front = Math.max(0, Math.cos(a)) ** 2, h = lerp(lerp(0.672, 0.645, smooth(1.5, 0.5, Math.abs(a))), lerp(0.618, 0.563, front), v), th = (0.003 + (0.009 + 0.007 * front) * smooth(0, 0.55, v)) * smooth(1.66, 1.35, Math.abs(a)) + 0.0015 * Math.sin(a * 26 + 4 * v), q = skull(Math.max(0.592, h), a, th), under = Math.max(0, 0.592 - h) / 0.03;
        return [lerp(q[0] - 0.016 * under ** 2, 0.03, 0.8 * tuck * front), HIPS + h + 0.016 * tuck * front, q[2] * (1 - 0.2 * under) * (1 - 0.45 * tuck * front)];
      };
      both(m, u, w, (i, j) => B(i, j), (i) => { const a = lerp(-1.62, 1.62, i / u); return [Math.cos(a), -0.2, Math.sin(a)]; }, (i, j) => tone(c, 0.96 + 0.13 * Math.sin(lerp(-1.62, 1.62, i / u) * 26 + 0.6 * j) - 0.12 * (j / w)), 0.6);
    }
  });
  // arms
  for (const f of [0, 1] as const) {
    const s = f ? -1 : 1, { p: j, d } = STOOD[`upper${f}`], outer: V3 = [0, 0.9075, s * 0.42], k = M.limb, end = MAN.upper + 0.25,
      ring = (R: (s: number) => number[], off = 0) => (t: number, a: number): V3 => { const [, x, fr, ba, ou, inn] = R(t), r = edge(a, fr * k, ba * k, ou * k, inn * k, 2.1) + off; return add(along(j, d!, t), add([x + r * Math.cos(a), 0, 0], mul(outer, r * Math.sin(a)))); },
      byArm = (p: V3): Ties => { const t = dot(sub(p, j), d!), a = smooth(-0.055, 0.045, t), b = smooth(MAN.upper - 0.07, MAN.upper + 0.07, t); return [["chest", 1 - a], [`upper${f}`, a * (1 - b)], [`fore${f}`, a * b]]; },
      open = M.sleeves === "open", tied = M.sleeves === "wound", to = open ? 0.487 : tied ? 0.47 : end, hang = { from: 0.02, at: MAN.upper, low: open ? 0.7 : to, k: 4, seed: seed + 3 + f }, sleeve = (t: number) => (tied ? mix4(SLEEVE(t), WRIST(Math.max(0.38, t)), smooth(0.415, 0.465, t)) : (open ? OPEN : SLEEVE)(t)), off = (t: number, a: number) => (D ? 0.85 * drape(t, a, hang) * smooth(-0.02, 0.06, t) * (open ? 1 : smooth(to + 0.01, to - 0.04, t)) : 0);
    part(byArm, () => {
      round(m, n, steps(-0.085, to, [5, 11, 26][D], [MAN.upper, open ? 0.2 : to - 0.05]), (t, a) => ring(sleeve, off(t, a))(t, a), (t, a) => weave(D && open && t > to - 0.03 ? trim : tone(coat, 1 + 15 * off(t, a)), a, t * 5), [null, tone(coat, 0.3)]);
      if (open) round(m, n, steps(0.42, end, [1, 3, 8][D]), ring(WRIST), (t, a) => tone(wool, 1.15 + 0.08 * Math.sin(t * 190 + a)), [null, tone(wool, 0.4)]);
      else if (tied) { const turn = (t: number, a: number) => (fine ? strips(t, a * s) : [0, 0.95]); round(m, n, steps(0.455, end, [1, 3, 14][D]), (t, a) => ring(WRIST, 0.001 + turn(t, a)[0])(t, a), (t, a) => tone(hex(M.strips), turn(t, a)[1]), [null, tone(coat, 0.3)]); }
      else if (D) round(m, n, steps(end - 0.022, end + 0.002, fine ? 3 : 1), (t, a) => ring(SLEEVE, 0.004)(end, a).map((x, e) => x + d![e] * (t - end)) as V3, () => trim);
      hand(m, along(j, d!, MAN.upper + 0.262), d!, s, curl[f], 1.14, tone(skin, 0.95), detail);
    });
  }
  // what they wear over it and carry
  const bag = BAGS[name][0], C = cloakOf(name), corner = (i: number): V3 => [C.rest[i * 3], C.rest[i * 3 + 1], C.rest[i * 3 + 2]], [l, r] = [corner(0), corner(C.cols - 1)], fast = (): Ties => [["chest", 1]];
  part(fast, () => {
    if (!hooded) wound(m, D, torso, { c: hex(H.hood.c), a: 0.72, at: 0.515, thick: 0.023, tall: 0.028, deep: 0.115 + H.hood.peak, dark: C.lining(0.5, 0.2) });
    if (H.scarf) wound(m, D, torso, { c: hex(H.scarf), a: 0.05, at: 0.545, thick: 0.017, tall: 0.024, deep: 0, dark: hex(H.scarf) });
    // what holds the cloak: a cord from corner to corner, a bar of horn, a round pin
    const disc = (q: V3, w: number) => turned(m, add(q, [0.004, 0, 0]), norm([1, 0.25, q[2] * 1.5]), [[w * 0.9, 0, tone(BRONZE, 0.6)], [w, 0.006, BRONZE], [w * 0.75, 0.011, tone(BRONZE, 1.25)], [0.002, 0.014, tone(BRONZE, 1.1)]], [5, 7, 14][D]);
    if (H.clasp === "pin") { const q = mix(l, r, 0.5); disc(add(q, mul(norm([q[0], 0, q[2]]), hooded ? 0.03 : 0.006)), 0.032); }
    else { const p = (t: number): V3 => { const q = mix(l, r, t), h = q[1] - HIPS - 0.05 * t * (1 - t) * 2; return mix(add(t < 0.5 ? l : r, [0.008, 0, 0]), torso(h, Math.atan2(q[2], 0.11), 0.016), smooth(0, 0.22, Math.min(t, 1 - t))); }; if (D) cord(m, Array.from({ length: fine ? 11 : 5 }, (_, i) => p(i / (fine ? 10 : 4))), H.clasp === "bar" ? 0.01 : 0.006, H.clasp === "bar" ? hex("#a08f6c") : hex("#8a6f48"), fine ? 6 : 4); disc(l, 0.018); disc(r, 0.018); }
  });
  if (hooded) part((p) => { const t = smooth(0.54, 0.63, p[1] - HIPS); return [["chest", 1 - t], ["head", t]]; }, () => cowl(m, D, torso, H.hood));
  part((p) => spine(Math.min(0.5, p[1] - HIPS)), () => strap(m, D, torso, bag, M.broad, tone(hex(H.bag), 0.62)));
  part(() => [["pelvis", 1]], () => { satchel(m, D, bag, M.broad, hex(H.bag), H.roll ? hex(H.roll) : undefined); if (H.gourd !== undefined) gourd(m, D, H.gourd, M.broad); });

  const bones = Object.keys(STOOD) as Bone[], bone = new Uint8Array(ties.length * 4), share = new Float32Array(ties.length * 4);
  ties.forEach((t, i) => { const top = t.filter((x) => x[1] > 1e-4).sort((x, y) => y[1] - x[1]).slice(0, 4), all = top.reduce((x, y) => x + y[1], 0); top.forEach(([b, k], j) => { bone[i * 4 + j] = bones.indexOf(b); share[i * 4 + j] = k / all; }); });
  return { mesh: m.done(), bones, bone, part: share };
}

// ---- What they wear and carry.

const BRONZE = hex("#8c7038");
/** A cord along some places, as thick at its end as all along. */
const cord = (m: Mesh, p: V3[], r: number, c: V3, sides: number) => { const n = p.length - 1, q = [...p, along(p[n], norm(sub(p[n], p[n - 1])), 0.003)]; tube(m, { p: q, r: q.map(() => r), w: q.map(() => 0) }, sides, () => c, {}); };
/** The coat's outside: at a height over the hips, an angle, so far off it. */
type On = (h: number, a: number, off?: number) => V3;
/** What is wound round the neck and lies on the cloak: a hood that is not worn (`deep` how far it hangs down the back), or a scarf. From `a` on the left round the back to `a` on the right. */
function wound(m: Mesh, D: number, on: On, o: { c: V3; a: number; at: number; thick: number; tall: number; deep: number; dark: V3 }) {
  const [n, e] = [[8, 5], [16, 8], [34, 14]][D],
    P = (i: number, j: number): V3 => {
      const q = i / n, a = -lerp(o.a, TURN - o.a, q), t = (j / e) * TURN, bag = smooth(0.16, 0.44, q) * smooth(0.84, 0.56, q) * o.deep, end = smooth(0, 0.12, q) * smooth(1, 0.88, q) * 0.85 + 0.15,
        tall = (o.tall + bag) * end, thick = (o.thick + 0.28 * bag) * end * (1 + 0.1 * Math.sin(q * 34 + 2 * t) + 0.08 * Math.sin(q * 57 - t)), u = o.at + 0.045 * smooth(0.12, 0.35, Math.min(q, 1 - q)) - 0.82 * bag + 0.006 * Math.sin(q * 23) + tall * Math.sin(t);
      return on(Math.min(0.59, u), a, 0.014 + thick * (1 + Math.cos(t)) * (1 - 0.35 * Math.max(0, Math.sin(t)))).map((x, k) => (k === 1 ? HIPS + u : x)) as V3;
    },
    id = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: e }, (_, j) => {
      const w = norm(cross(sub(P(Math.min(n, i + 0.5), j), P(Math.max(0, i - 0.5), j)), sub(P(i, j + 0.5), P(i, j - 0.5)))), t = (j / e) * TURN, q = i / n, bag = smooth(0.2, 0.42, q) * smooth(0.8, 0.58, q), mouth = o.deep ? bag * smooth(1, 1.7, t) * smooth(3.4, 2.4, t) : 0;
      // (one looks into a hood from above: dark there)
      return m.v(P(i, j), mix(tone(o.c, 0.94 + 0.07 * Math.sin(q * 34 + 2 * t)), o.dark, 0.85 * mouth), w, 0, 1);
    }));
  for (let i = 0; i < n; i++) for (let j = 0; j < e; j++) m.quad(id[i][j], id[i][(j + 1) % e], id[i + 1][(j + 1) % e], id[i + 1][j]);
}
/** A hood, worn: from the shoulders, over the cloak, up round the face and over the crown to its tip behind. */
function cowl(m: Mesh, D: number, on: On, o: Hood) {
  const c = hex(o.c), rim = hex(o.rim), nu = [10, 18, 36][D], low = [1, 3, 6][D], high = [5, 9, 18][D], nv = low + high,
    // j from the crown (0) down to where it lies on the shoulders (nv); i from the edge at their right round the back to the edge at their left
    P = (i: number, j: number, off = 0): V3 => {
      const q = i / nu, s = Math.min(1, j / high), h = lerp(0.852, 0.53, s ** 1.25), [, x, f, b, w, a0] = HOOD(h), e = j > high ? (j - high) / low : 0, a = lerp(a0 + 0.35 * e, TURN - a0 - 0.35 * e, q), co = Math.cos(a), si = Math.sin(a), up = smooth(0.73, 0.85, h), back = Math.max(0, -co),
        ply = D ? 0.0075 * Math.exp(-(((h - 0.57) / 0.05) ** 2)) * (1 - e) * fold((TURN * h) / 0.066 + 3.4 * co + 1.1 * Math.sin(2 * a + 0.6)) + 0.004 * smooth(0.6, 0.68, h) * (1 - up) * fold(5 * co + h * 34) : 0,
        r = 1 + (ply + off) / 0.12, p: V3 = [x + (co > 0 ? f : b + o.peak * smooth(0.68, 0.83, h) * back ** 2) * co * r, HIPS + h + off * up - up * (0.066 * Math.max(0, co) ** 2 + (0.066 - 0.4 * o.peak) * back ** 2), w * si * (co < 0 ? 1 - 0.25 * up * back ** 2 : 1) * r];
      if (!e) return p;
      // spread over the shoulders
      const g = 0.515 - (0.04 + o.cape) * e * (1 - 0.85 * Math.abs(si) ** 3) - 0.02 * e * back - 0.012 * e * Math.max(0, co) + 0.012 * e * Math.abs(si), y = on(g, a, 0.036 - 0.013 * Math.max(0, co) + 0.012 * Math.sin(e * 2.6) + (D ? 0.007 * e * fold(8 * a + 1) : 0) + off);
      return mix(p, y, smooth(0, 0.55, e));
    },
    shade = (i: number, j: number) => { const h = P(i, j)[1] - HIPS; return 1 + 0.12 * fold((TURN * h) / 0.066 + 3.4 * Math.cos(lerp(0.5, TURN - 0.5, i / nu)) + 1.1 * Math.sin(2 * lerp(0.5, TURN - 0.5, i / nu) + 0.6)) * Math.exp(-(((h - 0.57) / 0.05) ** 2)) - (Math.abs(i / nu - 0.5) < 0.6 / nu ? 0.22 : 0); };
  both(m, nu, nv, P, null, (i, j) => (D && !o.cuff && j === nv ? rim : D && o.cuff && j >= nv - (D > 1 ? 1 : 0) ? rim : tone(c, shade(i, j))), 0.42);
  if (!D) return;
  // its edge: rolled, or turned back over it
  const side = (i: number) => Array.from({ length: high + 1 }, (_, j) => j).map((j) => P(i, j, 0.002)), path = [...side(0).reverse(), ...side(nu)];
  cord(m, path, 0.0062, o.cuff ? tone(rim, 0.85) : rim, D > 1 ? 6 : 4);
  if (o.cuff) { const K = D > 1 ? 4 : 2, N = path.length - 1, J = (j: number) => (j <= high ? high - j : j - high - 1); both(m, K, N, (k, j) => { const g = (k / K) * o.cuff * nu * 1.9, right = j <= high, thin = smooth(0, 4, high - J(j)); return P(right ? g * thin : nu - g * thin, J(j), 0.006 * (1 - k / K) + 0.006 * Math.sin((Math.PI * k) / K)); }, null, (k) => tone(rim, k === K ? 0.7 : 0.95 + 0.05 * Math.sin(k * 3)), 0.7); }
}
/** A strap from one side of the bag over the other shoulder to its other side, on the coat. */
function strap(m: Mesh, D: number, on: On, b: Bag, broad: number, c: V3) {
  const s = b.a < 0 ? 1 : -1, half = (0.85 * b.w) / 0.17, near = Math.abs(b.a) - half, far = TURN - Math.abs(b.a) - half, top = b.y + b.h,
    way = [[0, top - 0.01], [0.19, 0.13], [0.4, 0.25], [0.63, 0.36], [0.85, 0.44], [1, 0.505]].map(([q, u]): [number, number] => [lerp(-near, 1.3, q), u]).concat([[1.57, 0.528]], [[0, 0.505], [0.23, 0.445], [0.5, 0.35], [0.75, 0.22], [0.95, 0.09], [1, top - 0.01]].map(([q, u]): [number, number] => [lerp(1.85, far, q), u])), n = [14, 16, 30][D],
    where = (j: number) => { const t = (clamp(j, 0, n) / n) * (way.length - 1), i = Math.min(way.length - 2, Math.floor(t)), [a, u] = [0, 1].map((e) => lerp(way[i][e], way[i + 1][e], t - i)); return [u, s * a]; },
    { c: at, w } = bagAt(b, broad), corner = (k: number): V3 => add(at, add(mul(w, k * Math.sign(w[0]) * 0.86 * b.w), [0, b.h * 0.92, 0])),
    // (taut from the coat to the ends of the bag, which stand off it)
    P = Array.from({ length: n + 1 }, (_, j) => { const [u, a] = where(j), q = j / n; return mix(mix(on(u, a, [0.017, 0.014, 0.012][D]), corner(1), smooth(0.13, 0, q)), corner(-1), smooth(0.87, 1, q)); }),
    N = P.map((p, j) => { const [u, a] = where(j), g = norm(cross(sub(on(u, a + 0.09), on(u, a - 0.09)), sub(on(u + 0.02, a), on(u - 0.02, a)))); return dot(g, [p[0], u > 0.49 ? 0.2 : 0, p[2]]) < 0 ? mul(g, -1) : g; });
  both(m, 1, n, (i, j) => { const t = sub(P[Math.min(n, j + 1)], P[Math.max(0, j - 1)]); return along(P[j], norm(cross(t, N[j])), (i - 0.5) * 0.034); }, (_i, j) => N[j], (_i, j) => tone(c, 0.95 + 0.06 * Math.sin(j * 2.1)), 0.7);
}
/** A soft bag with a flap; `roll`: a blanket strapped under it. */
function satchel(m: Mesh, D: number, b: Bag, broad: number, c: V3, roll?: V3) {
  const { c: p, o, w } = bagAt(b, broad), dark = tone(c, 0.7), v = (x: number, y: number, z: number): V3 => add(add(mul(o, x), mul(w, z)), [0, y, 0]), at = (x: number, y: number, z: number): V3 => add(p, v(x, y, z));
  const full = (y: number) => Math.sqrt(Math.max(0.03, 1 - Math.abs(y / b.h) ** 5)), sq = (x: number) => Math.sign(x) * Math.abs(x) ** 0.55, n = [8, 12, 20][D];
  round(m, n, steps(-b.h, b.h, [4, 6, 12][D]), (y, a) => at(0.9 * b.d * (0.72 + 0.28 * full(y)) * sq(Math.cos(a)) * (0.5 + 0.5 * full(y)) * (1 - 0.12 * (y / b.h)), y, b.w * (0.86 + 0.14 * full(y)) * sq(Math.sin(a)) * (1 + 0.03 * Math.sin(y * 40))), (y, a) => tone(c, 0.94 + 0.06 * Math.sin(y * 60 + 3 * a) - 0.12 * smooth(-0.4 * b.h, -b.h, y)), [c, c]);
  // the flap, over its top and two thirds down its face
  const fold = [[-0.84, 0.84], [-0.5, 1.03], [0.3, 1.05], [0.84, 0.9], [0.98, 0.6], [1, 0.2], [0.98, -0.32]], nu = [2, 4, 8][D];
  both(m, nu, fold.length - 1, (i, j) => { const u = (i / nu) * 2 - 1, drop = j === fold.length - 1 ? 0.16 * b.h * (1 - u ** 4) : 0; return at(fold[j][0] * b.d + 0.004, fold[j][1] * b.h - drop, -u * b.w * 0.97); }, (_i, j) => add(mul(o, j < 2 ? 0 : j < 4 ? 0.6 : 1), [0, j < 4 ? 1 : 0, 0]), (i, j) => tone(dark, 0.95 + 0.05 * Math.sin(i * 2 + j) + (j === 0 ? -0.1 : 0)), 0.5);
  if (D) for (const z of [-0.45, 0.45]) { crate(m, at(b.d + 0.004, b.h * 0.12, z * b.w), v(0.004, 0, 0), v(0, b.h * 0.5, 0), v(0, 0, 0.01), tone(c, 0.5), 0); if (D > 1) crate(m, at(b.d + 0.008, -b.h * 0.3, z * b.w), v(0.004, 0, 0), v(0, 0.012, 0), v(0, 0, 0.015), hex("#a98c4f"), 0.2); }
  if (roll) {
    const r = 0.046, L = b.w * 1.25, y = -b.h - r * 0.9;
    turned(m, at(0, y, -L), norm(w), [[0.4, 0], [0.9, 0.02], [1, 0.12], [0.94, 0.3], [1, 0.5], [0.94, 0.7], [1, 0.88], [0.9, 0.98], [0.4, 1]].map(([f, q], i): [number, number, V3] => [f * r, 2 * L * q, tone(roll, i % 8 === 0 ? 0.6 : i % 2 ? 0.92 : 1.06)]), [5, 7, 12][D]);
    if (D) for (const z of [-0.5, 0.5]) turned(m, at(0, y, z * L * 0.95), norm(w), [[r * 1.06, -0.009, dark], [r * 1.1, 0, dark], [r * 1.06, 0.009, dark]], [4, 6, 12][D]);
  }
}
/** A gourd for water on a cord at the belt. */
function gourd(m: Mesh, D: number, a: number, broad: number) {
  const { c, o } = bagAt({ a, y: -0.09, w: 0, h: 0, d: 0.045 }, broad), up: V3 = [0, 1, 0], at = (y: number) => add(c, [0, y, 0]), C = hex("#a9743c");
  turned(m, at(-0.075), up, [[0.004, 0], [0.034, 0.008], [0.05, 0.036], [0.05, 0.058], [0.034, 0.084], [0.02, 0.1], [0.026, 0.118], [0.022, 0.134], [0.012, 0.142]].map(([q, y], i): [number, number, V3] => [q, y, tone(C, 0.8 + 0.05 * i)]), [5, 7, 12][D]);
  turned(m, at(0.064), up, [[0.012, 0, hex("#5a4632")], [0.012, 0.02, hex("#6d5a45")], [0.004, 0.023, hex("#6d5a45")]], [3, 5, 8][D]);
  if (D) cord(m, [along(at(0.112), o, -0.02), along(at(0.06), o, 0.025), at(0.034)], 0.005, hex("#4d3b2a"), 4);
}

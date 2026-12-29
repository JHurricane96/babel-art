// The artist's animals in all their poses, packed for the card (beasts.ts draws them). By itself, for the worker makes them.
import { boar, fox, hare } from "../concept/models/creature";
import { THREE as TRAVELLERS } from "../concept/models/travellers";
import { walker } from "../concept/models/people";
import { CLOAK, skinOf } from "./motion/skin";
import { BUILDS } from "./wild/builds";
import { skinOf as wildSkin } from "./wild/rig";
import type { Cut } from "./motion/cloth";
import type { MeshData, Model, Params } from "../concept/models/types";
import { BEASTS, CLIPS, type ClipName } from "../concept/models/painted-beasts";

/** Something that has all the clips a herd uses, and how it goes: the grazing animals, and what is made to be like them. */
export interface Kind {
  walk: { stride: number; seconds: number };
  run: { stride: number; seconds: number };
  /** Nose, rump, the height of its middle, where its head begins (m). */
  front: number;
  rear: number;
  middle: number;
  head: number;
  pose(clip: ClipName, u: number, detail: number): { mesh: MeshData; flow: ArrayLike<number> };
}
/** The hard parts of a model as one mesh. (Its coat of loose hairs is another number of hairs in every pose, and too fine to be seen at such a size.) */
function solid(m: MeshData | MeshData[]): MeshData {
  const parts = [m].flat().filter((x) => x.kind !== "foliage"),
    n = parts.reduce((a, x) => a + x.positions.length / 3, 0),
    o = { positions: new Float32Array(n * 3), normals: new Float32Array(n * 3), colors: new Float32Array(n * 3), indices: new Uint32Array(parts.reduce((a, x) => a + (x.indices?.length ?? x.positions.length / 3), 0)) };
  let v = 0,
    t = 0;
  for (const x of parts) {
    const k = x.positions.length / 3;
    o.positions.set(x.positions, v * 3), o.normals.set(x.normals!, v * 3), o.colors.set(x.colors, v * 3);
    const I = x.indices ?? Uint32Array.from({ length: k }, (_, i) => i);
    for (let i = 0; i < I.length; i++) o.indices[t + i] = I[i] + v;
    (v += k), (t += I.length);
  }
  return o;
}
/** A model that is asked for a gait and a phase, made to be like the grazing animals: `as` says what each clip asks of it. (`raise` goes over from the first of `graze` to `look`, point by point.) */
function posed(model: Model, seed: number, own: Params, as: { walk: Params; run: Params; graze: Params; look: Params }, walk: Kind["walk"], run: Kind["run"], detail?: number): Kind {
  const at = (p: Params, phase: number, d: number) => solid(model(seed, { ...own, ...p, phase, detail: detail ?? d })),
    s = at(as.look, 0, 0).positions,
    dim = (e: number, f: (...v: number[]) => number) => s.reduce((a, v, i) => (i % 3 === e ? f(a, v) : a), 0),
    front = dim(0, Math.max),
    tall = dim(1, Math.max);
  return {
    walk,
    run,
    front,
    rear: dim(0, Math.min),
    middle: tall * 0.6,
    head: front * 0.72,
    pose(clip, u, d) {
      if (clip !== "raise") {
        const mesh = at(as[clip], ((u % 1) + 1) % 1, d);
        return { mesh, flow: new Float32Array((mesh.positions.length / 3) * 2) };
      }
      const a = at(as.graze, 0, d),
        b = at(as.look, 0, d),
        k = u * u * (3 - 2 * u);
      for (let i = 0; i < a.positions.length; i++) (a.positions[i] += (b.positions[i] - a.positions[i]) * k), (a.normals![i] += (b.normals![i] - a.normals![i]) * k);
      return { mesh: a, flow: new Float32Array((a.positions.length / 3) * 2) };
    },
  };
}
const four = { walk: { gait: "walk" }, run: { gait: "gallop" }, graze: { gait: "graze" }, look: { gait: "alert" } },
  COATS = ["red", "blue", "yellow", "green", "#6a5a4a", "#8a4a3a"],
  lazy: Record<string, () => Kind> = {
    // (their strides are measured, from how fast the feet on the ground go back)
    fox: () => posed(fox, 3, {}, four, { stride: 0.41, seconds: 0.55 }, { stride: 2.12, seconds: 0.36 }),
    hare: () => posed(hare, 3, {}, four, { stride: 0.34, seconds: 0.6 }, { stride: 1.15, seconds: 0.26 }),
    boar: () => posed(boar, 3, {}, four, { stride: 0.883, seconds: 0.95 }, { stride: 4.56, seconds: 0.55 }),
    piglet: () => posed(boar, 5, { young: 1 }, four, { stride: 0.315, seconds: 0.45 }, { stride: 1.64, seconds: 0.3 }),
    // people on the way: six of them, each their own coat, pack and stick
    ...Object.fromEntries(COATS.map((coat, i) => [`walker${i}`, () => posed(walker, 11 + i * 7, { coat }, { walk: { gait: "walk" }, run: { gait: "walk" }, graze: { gait: "stand" }, look: { gait: "stand", look: "up" } }, { stride: 1.02, seconds: 0.86 }, { stride: 1.02, seconds: 0.6 })])),
  },
  made = new Map<string, Kind>();
export const PEOPLE = COATS.map((_, i) => `walker${i}`);
export const kindOf = (name: string): Kind => {
  if (BEASTS[name]) return BEASTS[name] as unknown as Kind;
  return made.get(name) ?? made.set(name, lazy[name]()).get(name)!;
};
/** What the worker makes of a kind: its points in every pose (half floats) and which way they face (0..255), and what is the same in all poses. */
export interface Poses {
  kind: string;
  /** Nose, rump, middle, head (Kind), and how it goes. */
  form: [number, number, number, number];
  gaits: { walk: Kind["walk"]; run: Kind["run"] };
  n: number;
  p: Uint16Array;
  f: Uint8Array;
  pos: Float32Array;
  col: Float32Array;
  flow: Float32Array;
  idx: Uint16Array;
  /** It hangs on a skeleton, and has no poses. */
  boned?: boolean;
  /** And wears a cloak (motion/cloth.ts), whose points are among its own. */
  cloak?: Cut;
}
export const W = 2048,
  NAMES = Object.keys(CLIPS) as ClipName[];
const half = new Float32Array(1),
  bits = new Uint32Array(half.buffer);
/** A number as a half float (those that come up here: under 100, and nothing smaller than a hundredth of a millimetre). */
function toHalf(v: number) {
  half[0] = v;
  const x = bits[0],
    e = ((x >> 23) & 255) - 112;
  return e <= 0 ? (x >> 16) & 0x8000 : ((x >> 16) & 0x8000) | (e << 10) | ((x >> 13) & 0x3ff);
}
/** Every clip there is, as the card and the drawing count them. `base`: at which pose of its kind each begins. */
const rows = (o: Record<string, { poses: number; loop: boolean }>) => { let base = 0; return Object.values(o).map((c) => ((base += c.poses), { poses: c.poses, loop: c.loop, base: base - c.poses })); };
export const TABLE = rows(CLIPS);
/** Somebody who hangs on a skeleton (motion/skin.ts): one pose only, the one it was hung up in; and after which way its points face there come, for each, which four bones it goes with, and how much with each (0..255); for a cloak's, that it is one, how fine, which side, and which point of it. */
function hung(kind: string, detail: number): Poses {
  const own = TRAVELLERS[kind]; if (own) return strung(kind, { ...skinOf(kind, detail) }, own);
  // (an animal of the scenes, `wolf+`: the artist's own body on the skeleton that all four-legged ones share, wild/rig.ts)
  const b = BUILDS[kind.slice(0, -1)], s = wildSkin(b, detail); return strung(kind, { n: s.mesh.positions.length / 3, pos: Float32Array.from(s.mesh.positions), nor: Float32Array.from(s.mesh.normals!), col: Float32Array.from(s.mesh.colors), idx: Uint32Array.from(s.mesh.indices!), bone: s.bone, part: s.part }, b, s.flow, (b.trunk[3][1] + b.trunk[4][1]) / 2);
}
function strung(kind: string, b: { n: number; pos: Float32Array; nor: Float32Array; col: Float32Array; idx: Uint32Array | Uint16Array; bone: Uint8Array; part: Float32Array; cloak?: Cut }, own: { walk: Kind["walk"]; run: Kind["run"] }, flow?: Float32Array, middle = 1.05): Poses {
  const n = b.n, H = Math.ceil(n / W), H3 = Math.ceil((3 * n) / W), p = new Uint16Array(W * H * 4), f = new Uint8Array(W * H3 * 4), lin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), far = (f: (...v: number[]) => number) => b.pos.reduce((a, v, i) => (i % 3 === 0 ? f(a, v) : a), 0);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < 3; j++) (p[i * 4 + j] = toHalf(b.pos[i * 3 + j])), (f[i * 4 + j] = Math.round(127.5 + 127.5 * b.nor[i * 3 + j]));
    for (let j = 0; j < 4; j++) (f[(n + i) * 4 + j] = b.bone[i * 4 + j]), (f[(2 * n + i) * 4 + j] = Math.round((b.bone[i * 4] === CLOAK ? 1 : 255) * b.part[i * 4 + j]));
  }
  return { kind, form: [far(Math.max), far(Math.min), middle, far(Math.max) * 0.72], gaits: { walk: own.walk, run: own.run }, n, p, f, pos: b.pos, col: Float32Array.from(b.col, lin), flow: flow ?? new Float32Array(n * 2), idx: Uint16Array.from(b.idx), boned: true, cloak: b.cloak };
}
export function posesOf(kind: string, detail: number): Poses {
  if (TRAVELLERS[kind] || kind.endsWith("+")) return hung(kind, detail);
  const made = NAMES.flatMap((c) => Array.from({ length: CLIPS[c].poses }, (_, i) => kindOf(kind).pose(c, i / (CLIPS[c].loop ? CLIPS[c].poses : CLIPS[c].poses - 1), detail))),
    m0 = made[0].mesh,
    n = m0.positions.length / 3,
    H = Math.ceil((n * made.length) / W),
    p = new Uint16Array(W * H * 4),
    f = new Uint8Array(W * H * 4),
    lin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  made.forEach(({ mesh }, k) => {
    if (mesh.positions.length !== n * 3) throw new Error("a beast's poses must have the same points");
    for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) (p[(k * n + i) * 4 + j] = toHalf(mesh.positions[i * 3 + j])), (f[(k * n + i) * 4 + j] = Math.round(127.5 + 127.5 * mesh.normals![i * 3 + j]));
  });
  const k = kindOf(kind);
  return { kind, form: [k.front, k.rear, k.middle, k.head], gaits: { walk: k.walk, run: k.run }, n, p, f, pos: Float32Array.from(m0.positions), col: Float32Array.from(m0.colors, lin), flow: Float32Array.from(made[0].flow), idx: Uint16Array.from(m0.indices!) };
}

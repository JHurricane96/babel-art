// The artist's animals in all their poses, packed for the card (beasts.ts draws them). By itself, for the worker makes them.
import { boar, fox, hare } from "../concept/models/creature";
import { type Act, PARTY as TRAVELLERS, PARTY_CLIPS, partyPose } from "../concept/models/painted-party";
import { walker } from "../concept/models/people";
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
/** Every clip there is, as the card and the drawing count them: the beasts' four, and after them the party's own acts (painted-party.ts). `base`: at which pose of its kind each begins; a kind has the ones or the others. */
const rows = (o: Record<string, { poses: number; loop: boolean }>) => { let base = 0; return Object.values(o).map((c) => ((base += c.poses), { poses: c.poses, loop: c.loop, base: base - c.poses })); };
export const TABLE = [...rows(CLIPS), ...rows(PARTY_CLIPS)],
  ACT = Object.fromEntries(Object.keys(PARTY_CLIPS).map((a, i) => [a, NAMES.length + i])) as Record<Act, number>;
export function posesOf(kind: string, detail: number): Poses {
  const own = TRAVELLERS[kind],
    still = (mesh: ReturnType<typeof solid>) => ({ mesh, flow: new Float32Array((mesh.positions.length / 3) * 2) }),
    made = own
      ? (Object.keys(PARTY_CLIPS) as Act[]).flatMap((c) => Array.from({ length: PARTY_CLIPS[c].poses }, (_, i) => still(solid(partyPose(kind, c, i / (PARTY_CLIPS[c].loop ? PARTY_CLIPS[c].poses : PARTY_CLIPS[c].poses - 1), detail).mesh as unknown as Parameters<typeof solid>[0]))))
      : NAMES.flatMap((c) => Array.from({ length: CLIPS[c].poses }, (_, i) => kindOf(kind).pose(c, i / (CLIPS[c].loop ? CLIPS[c].poses : CLIPS[c].poses - 1), detail))),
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
  const far = (e: number, f: (...v: number[]) => number) => m0.positions.reduce((a, v, i) => (i % 3 === e ? f(a, v) : a), 0),
    k = own ? { front: far(0, Math.max), rear: far(0, Math.min), middle: own.tall * 0.6, head: far(0, Math.max) * 0.72, walk: own.walk, run: own.run } : kindOf(kind);
  return { kind, form: [k.front, k.rear, k.middle, k.head], gaits: { walk: k.walk, run: k.run }, n, p, f, pos: Float32Array.from(m0.positions), col: Float32Array.from(m0.colors, lin), flow: Float32Array.from(made[0].flow), idx: Uint16Array.from(m0.indices!) };
}

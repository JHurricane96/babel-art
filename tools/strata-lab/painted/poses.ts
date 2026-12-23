// The artist's animals in all their poses, packed for the card (beasts.ts draws them). By itself, for the worker makes them.
import { BEASTS, CLIPS, type ClipName } from "../concept/models/painted-beasts";

export const KINDS = Object.keys(BEASTS);
/** What the worker makes of a kind: its points in every pose (half floats) and which way they face (0..255), and what is the same in all poses. */
export interface Poses {
  kind: string;
  n: number;
  p: Uint16Array;
  f: Uint8Array;
  pos: Float32Array;
  col: Float32Array;
  flow: Float32Array;
  idx: Uint16Array;
}
export const W = 2048,
  NAMES = Object.keys(CLIPS) as ClipName[],
  BASE = NAMES.map((_, k) => NAMES.slice(0, k).reduce((s, c) => s + CLIPS[c].poses, 0)),
  ALL = NAMES.reduce((s, c) => s + CLIPS[c].poses, 0);
const half = new Float32Array(1),
  bits = new Uint32Array(half.buffer);
/** A number as a half float (those that come up here: under 100, and nothing smaller than a hundredth of a millimetre). */
function toHalf(v: number) {
  half[0] = v;
  const x = bits[0],
    e = ((x >> 23) & 255) - 112;
  return e <= 0 ? (x >> 16) & 0x8000 : ((x >> 16) & 0x8000) | (e << 10) | ((x >> 13) & 0x3ff);
}
export function posesOf(kind: string, detail: number): Poses {
  const made = NAMES.flatMap((c) => Array.from({ length: CLIPS[c].poses }, (_, i) => BEASTS[kind].pose(c, i / (CLIPS[c].loop ? CLIPS[c].poses : CLIPS[c].poses - 1), detail))),
    m0 = made[0].mesh,
    n = m0.positions.length / 3,
    H = Math.ceil((n * ALL) / W),
    p = new Uint16Array(W * H * 4),
    f = new Uint8Array(W * H * 4),
    lin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  made.forEach(({ mesh }, k) => {
    if (mesh.positions.length !== n * 3) throw new Error("a beast's poses must have the same points");
    for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) (p[(k * n + i) * 4 + j] = toHalf(mesh.positions[i * 3 + j])), (f[(k * n + i) * 4 + j] = Math.round(127.5 + 127.5 * mesh.normals![i * 3 + j]));
  });
  return { kind, n, p, f, pos: Float32Array.from(m0.positions), col: Float32Array.from(m0.colors, lin), flow: Float32Array.from(made[0].flow), idx: Uint16Array.from(m0.indices!) };
}

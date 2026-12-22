// The painted page's trees, shrubs and rocks: the artist's (../concept/models/painted-*.ts), made ready for the card. Each has three versions made
// from one plan, so its outline stays as it comes nearer. All are 1 tall here and scaled when they are planted.
import { clamp } from "../concept/models/mesh";
import { PAINTED } from "../concept/models/painted-kinds";
import { GROUND } from "../concept/models/painted-ground";
import { ROCKS } from "../concept/models/painted-rocks";
import { SHRUBS } from "../concept/models/painted-shrubs";
import { TREE_KINDS } from "../vista/common";
import { LOW_NAMES, asMade, bloomOf } from "./low";

export interface Grown {
  pos: Float32Array;
  /** Packed: -127..127 and 0..65535 (linear). (4 numbers a point where 4 bytes make a word.) */
  nor: Int8Array;
  col: Uint16Array;
  /** Leaf (1) or bark (0); how far the wind moves it (0 to 1); how open to the sky it is. */
  more: Uint8Array;
  idx: Uint32Array;
}

const srgb = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
/** A tree brought to a height of 1 and to one mesh. `lod`: 0 near, 1, 2 far. */
export function grown(kind: number, seed: number, lod: number): Grown {
  const name = LOW_NAMES[kind] ?? TREE_KINDS[kind].name,
    made = [(kind < 100 ? PAINTED : kind < 200 ? SHRUBS : kind < 300 ? ROCKS : GROUND)[name](seed, { detail: 2 - lod, ...(bloomOf(kind) ? { bloom: bloomOf(kind)! } : {}) })].flat(),
    n = made.reduce((a, d) => a + d.positions.length / 3, 0),
    top = asMade(kind) ? 1 : made.reduce((a, d) => d.positions.reduce((b, y, i) => (i % 3 === 1 ? Math.max(b, y) : b), a), 0.01),
    o: Grown = { pos: new Float32Array(n * 3), nor: new Int8Array(n * 4), col: new Uint16Array(n * 3), more: new Uint8Array(n * 4), idx: new Uint32Array(made.reduce((a, d) => a + (d.indices?.length ?? d.positions.length / 3), 0)) };
  let v = 0,
    t = 0;
  for (const d of made) {
    const k = d.positions.length / 3,
      leaf = d.kind === "foliage" ? 1 : 0;
    for (let i = 0; i < k * 3; i++) (o.pos[v * 3 + i] = d.positions[i] / top), (o.col[v * 3 + i] = Math.round(65535 * srgb(clamp(d.colors[i]))));
    for (let i = 0; i < k; i++) o.more.set([255 * leaf, Math.round(255 * clamp(d.wind?.[i] ?? 0)), Math.round(255 * clamp(d.open?.[i] ?? 1)), 0], (v + i) * 4), o.nor.set([0, 1, 2].map((q) => Math.round(127 * d.normals![i * 3 + q])), (v + i) * 4);
    const m = d.indices?.length ?? k;
    for (let i = 0; i < m; i++) o.idx[t + i] = (d.indices ? d.indices[i] : i) + v;
    v += k;
    t += m;
  }
  return o;
}

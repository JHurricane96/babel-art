// The painted page's trees: the artist's (../concept/models/painted-kinds.ts), made ready for the card. Each has three versions made
// from one plan, so its outline stays as it comes nearer. All are 1 tall here and scaled when they are planted.
import { clamp } from "../concept/models/mesh";
import { PAINTED } from "../concept/models/painted-kinds";
import { TREE_KINDS } from "../vista/common";

export interface Grown {
  pos: Float32Array;
  nor: Float32Array;
  col: Float32Array;
  /** Leaf (1) or bark (0); how far the wind moves it (0 to 1); how open to the sky it is. */
  more: Float32Array;
  idx: Uint32Array;
}

const srgb = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
/** A tree brought to a height of 1 and to one mesh. `lod`: 0 near, 1, 2 far. */
export function grown(kind: number, seed: number, lod: number): Grown {
  const made = [PAINTED[TREE_KINDS[kind].name](seed, { detail: 2 - lod })].flat(),
    n = made.reduce((a, d) => a + d.positions.length / 3, 0),
    top = made.reduce((a, d) => d.positions.reduce((b, y, i) => (i % 3 === 1 ? Math.max(b, y) : b), a), 0.01),
    o: Grown = { pos: new Float32Array(n * 3), nor: new Float32Array(n * 3), col: new Float32Array(n * 3), more: new Float32Array(n * 3), idx: new Uint32Array(made.reduce((a, d) => a + (d.indices?.length ?? d.positions.length / 3), 0)) };
  let v = 0,
    t = 0;
  for (const d of made) {
    const k = d.positions.length / 3,
      leaf = d.kind === "foliage" ? 1 : 0;
    for (let i = 0; i < k * 3; i++) (o.pos[v * 3 + i] = d.positions[i] / top), (o.nor[v * 3 + i] = d.normals![i]), (o.col[v * 3 + i] = srgb(clamp(d.colors[i])));
    for (let i = 0; i < k; i++) o.more.set([leaf, d.wind?.[i] ?? 0, d.open?.[i] ?? 1], (v + i) * 3);
    const m = d.indices?.length ?? k;
    for (let i = 0; i < m; i++) o.idx[t + i] = (d.indices ? d.indices[i] : i) + v;
    v += k;
    t += m;
  }
  return o;
}

// Water that runs, for models that have places of their own for it (the canyon's spring, the mountain in pieces): sheets of points, told as works.ts (`POURS`) wants a mesh of the kind "water" to be told.
import type { MeshData } from "../concept/models/types";
import type { V3 } from "../concept/models/mesh";

/** `p`: rows from where it comes to where it goes, each from one side to the other; `wide`: how broad it is told to be (m; less than it is makes its strands broader, for water seen from far off); `far`: how torn it is at a row (0 like glass, 1 spray). */
export interface Sheet { p: V3[][]; wide: number; far: (q: number) => number; /** Which way it looks. */ to?: V3; /** How far its strands are apart: more, and the dark of the rock is seen between them (0 to about 0.4). */ thin?: number }
/** (as falls.ts has it: so that the number is still that when the page has made the colour linear) */
const lin = (v: number) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
export function running(sheets: Sheet[]): MeshData {
  const pos: number[] = [], nor: number[] = [], col: number[] = [], far: number[] = [], idx: number[] = [];
  for (const { p, wide, far: torn, to = [0, 0.8, 0.6], thin = 0 } of sheets) {
    const n0 = pos.length / 3, w = p[0].length;
    p.forEach((row, j) => row.forEach((q, i) => { pos.push(...q); nor.push(...to); col.push(lin(i / (w - 1)), lin(Math.min(1, wide / 32)), lin(thin)); far.push(Math.min(1, Math.max(0, torn(j / (p.length - 1))))); }));
    // (each piece with its front to that side)
    for (let j = 0; j + 1 < p.length; j++) for (let i = 0; i + 1 < w; i++) {
      const a = n0 + j * w + i, b = a + w, [A, B, C] = [p[j][i], p[j][i + 1], p[j + 1][i]], u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [C[0] - A[0], C[1] - A[1], C[2] - A[2]],
        front = (u[1] * v[2] - u[2] * v[1]) * to[0] + (u[2] * v[0] - u[0] * v[2]) * to[1] + (u[0] * v[1] - u[1] * v[0]) * to[2] > 0;
      front ? idx.push(a, a + 1, b, a + 1, b + 1, b) : idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  return { positions: Float32Array.from(pos), normals: Float32Array.from(nor), colors: Float32Array.from(col), wind: Float32Array.from(far), indices: Uint32Array.from(idx), kind: "water" } satisfies MeshData;
}

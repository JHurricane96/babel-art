// @ts-nocheck (runs in Node, whose types this project does not have)
// Does the eye go up into the rock that hangs over the way? By the meshes themselves: where such rock lies along a day's road, and for a walk the page has really made (`walk.mjs roofs`), whether there is rock between the way and the eye.
import { pointAt } from "../../vista/journey";
import { G, ground, onTop } from "../../vista/land";
import { footing } from "../decks";
import { clearOf, dayOf, metreOf, stretch } from "../road";
import { site } from "../sites";
import { openDay } from "./opened";
/** The countries that have rock hanging over the way (their models lie by the country's name, marks.ts). */
const LANDS = /Glowing caves|Great canyon/;
export function roofs(file) {
  const { road: R, plots } = openDay(file), out = [];
  for (const q of plots) {
    if (!LANDS.test([q.as ?? q.kind].flat().join("+"))) continue;
    const it = q.kind === "isle" ? undefined : site(stretch(R, q.s), q.seed, q.as, false, q.nth, clearOf(R, q.s));
    if (!it?.near.pos.length) continue;
    const P = it.near.pos, I = it.near.idx, T = [];
    // (what hangs well over the ground: no awning, and no wall)
    for (let i = 0; i < I.length; i += 3) {
      const v = [0, 1, 2].map((k) => [it.x + P[I[i + k] * 3], it.y + P[I[i + k] * 3 + 1], it.z - P[I[i + k] * 3 + 2]]), cx = (v[0][0] + v[1][0] + v[2][0]) / 3, cz = (v[0][2] + v[1][2] + v[2][2]) / 3;
      T.push({ v, cx, cz, r: Math.max(...v.map((w) => Math.hypot(w[0] - cx, w[2] - cz))) });
    }
    // the way under it
    let from = 0, to = 0, low = 1e9; const H = (x, z) => Math.max(onTop(() => ground(x, z)), G.level), end = R.at[R.at.length - 1], as = [q.as ?? q.kind].flat().join("+");
    const cells = new Map(); for (const t of T) { for (let a = Math.floor((t.cx - t.r) / 16); a <= Math.floor((t.cx + t.r) / 16); a++) for (let b = Math.floor((t.cz - t.r) / 16); b <= Math.floor((t.cz + t.r) / 16); b++) { const k = `${a},${b}`; cells.get(k)?.push(t) ?? cells.set(k, [t]); } }
    const over = (x, z, y0) => { let y = 1e9; for (const { v: [a, b, c] } of cells.get(`${Math.floor(x / 16)},${Math.floor(z / 16)}`) ?? []) { const D = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]); if (Math.abs(D) < 1e-9) continue; const u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / D, w = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / D; if (u < 0 || w < 0 || u + w > 1) continue; const h = u * a[1] + w * b[1] + (1 - u - w) * c[1]; if (h > y0 && h < y) y = h; } return y; };
    for (let m = Math.max(0, q.s - 900); m < Math.min(end, q.s + 900); m += 2) { const [x, z] = pointAt(R.way, R.at, m), g = footing(R, m, x, z, H(x, z)), y = over(x, z, g + 7); if (y < 1e8) { if (!from) from = m; to = m; low = Math.min(low, y - g); } }
    if (to > from + 20) out.push({ as, from: dayOf(R, from), to: dayOf(R, to), low, over, H, floor: (day) => { const m = metreOf(R, day), [x, z] = pointAt(R.way, R.at, m); return footing(R, m, x, z, H(x, z)); } });
  }
  return out;
}
/** For a walk, [x, y, z, how far along the day] of each frame: in how many frames there was rock between the ground and the eye, how far the eye was over it at most (m), and where; and how near under the rock it came. */
export function pierced(all, path) {
  let n = 0, most = 0, at = 0, near = 1e9;
  for (const [x, y, z, day] of path) for (const r of all) { /* (from the road up: beside it the land may fall away, and what stands on the street is no roof) */ const g = Math.max(r.H(x, z), r.floor(day)), o = r.over(x, z, g + 7); if (o > 1e8) continue; if (y > o) { n++; if (y - o > most) (most = y - o), (at = day); } else near = Math.min(near, o - y); }
  return { n, most, at, near };
}

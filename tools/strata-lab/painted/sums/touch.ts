// @ts-nocheck (runs in Node, whose types this project does not have)
// Does the way, or the eye over it, go through anything that is built? By the meshes themselves: along the whole road of a day, what comes within 0.3 m of it between knee and head, and within half a metre of the eye.
// (`through.ts` asks by circles round things, and names what one passes under or beside: a gate, a rib. This one tells whether there is stone.) `walk.mjs touch` runs it.
import { pointAt } from "../../vista/journey";
import { G, ground, onTop } from "../../vista/land";
import { footing } from "../decks";
import { clearOf, dayOf, stretch } from "../road";
import { site } from "../sites";
import { openDay } from "./opened";
/** `part`: only every so-manieth thing, for several to go side by side: [which, of how many]. */
export function touch(file, part = [0, 1]) {
  const { road: R, plots } = openDay(file), H = (x, z) => Math.max(onTop(() => ground(x, z)), G.level), found = []; let n = 0;
  for (const [i, q] of plots.entries()) {
    if (q.kind === "isle" || i % part[1] !== part[0]) continue;
    const way = [];
    for (let m = Math.max(0, q.s - q.r - 80); m < Math.min(R.at[R.at.length - 1], q.s + q.r + 80); m += 0.4) { const [x, z] = pointAt(R.way, R.at, m); if (Math.hypot(x - q.x, z - q.z) < q.r + 30) way.push([m, x, z]); }
    if (!way.length) continue;
    const it = site(stretch(R, q.s), q.seed, q.as, false, q.nth, clearOf(R, q.s)); if (!it?.near.pos.length) continue; n++;
    const P = it.near.pos, I = it.near.idx, pts = way.map(([m, x, z]) => [m, x - it.x, footing(R, m, x, z, H(x, z)) - it.y, -(z - it.z)]), low = [1e9, 0, 0], eye = [1e9, 0, 0];
    for (let i = 0; i < I.length; i += 3) {
      const v = [0, 1, 2].map((k) => [P[I[i + k] * 3], P[I[i + k] * 3 + 1], P[I[i + k] * 3 + 2]]), cx = (v[0][0] + v[1][0] + v[2][0]) / 3, cz = (v[0][2] + v[1][2] + v[2][2]) / 3, wide = Math.max(...v.map((w) => Math.hypot(w[0] - cx, w[2] - cz))), lowest = Math.min(v[0][1], v[1][1], v[2][1]), highest = Math.max(v[0][1], v[1][1], v[2][1]), fine = Math.max(3, Math.min(24, Math.ceil(wide / 0.25)));
      for (const [m, x, y, z] of pts) {
        if (Math.abs(cx - x) - wide > 0.6 || Math.abs(cz - z) - wide > 0.6 || highest - y < 0.5 || lowest - y > 5.2 || Math.hypot(cx - x, cz - z) - wide > 0.6) continue;
        for (let a = 0; a <= fine; a++) for (let b = 0; b <= fine - a; b++) {
          const u = a / fine, w = b / fine, t = 1 - u - w, h = v[0][1] * t + v[1][1] * u + v[2][1] * w - y, d = Math.hypot(v[0][0] * t + v[1][0] * u + v[2][0] * w - x, v[0][2] * t + v[1][2] * u + v[2][2] * w - z);
          if (h > 0.5 && h < 1.9 && d < low[0]) (low[0] = d), (low[1] = m), (low[2] = h);
          const e = Math.hypot(d, h - 4.6); if (e < eye[0]) (eye[0] = e), (eye[1] = m), (eye[2] = h);
        }
      }
    }
    if (low[0] < 0.3) found.push({ of: q.as ?? q.kind, what: "somebody on the way walks into it", km: dayOf(R, low[1]) / 1000, off: low[0], up: low[2] });
    if (eye[0] < 0.5) found.push({ of: q.as ?? q.kind, what: "the eye goes through it", km: dayOf(R, eye[1]) / 1000, off: eye[0], up: eye[2] });
  }
  return { n, found };
}

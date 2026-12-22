// Dressing for trees that were made light (models/painted.ts: masses of leaves as plain bodies, bark in flat colour): sprays of
// leaves laid all over the masses, under them as well, so that a crown has a broken edge and a depth from any side; ivy up a
// trunk; bushes. `Cast.tree` (stage.ts) stands one on the stage so that the whole of it sways, and gives its bark ridges and moss.
import type { MeshData } from "../models/types";
import { Mesh, add, along, clamp, cross, hex, lerp, mix, mul, norm, rng, sub, tone, type V3 } from "../models/mesh";
import { onSphere } from "./kit";

const v3 = (a: ArrayLike<number>, i: number): V3 => [a[i * 3], a[i * 3 + 1], a[i * 3 + 2]];
/** Sprays of leaves over a body: `each` square metres one, `size` a leaf's length. A spray is a fan of leaves from one twig's end. */
export function sprays(d: MeshData, o: { seed: number; each: number; size: number; /** Leaves to a spray (4). */ n?: number; /** Colours that turn up among the body's own. */ spice?: V3[]; keep?: (p: V3, n: V3) => boolean; /** How far they stand out (0.5) and hang down (0.35). */ out?: number; hang?: number; wind?: number }): MeshData {
  const m = new Mesh("foliage", true), R = rng(o.seed * 131 + 7), P = d.positions, N = d.normals!, C = d.colors, X = d.indices!, k = o.n ?? 4;
  let owed = R();
  for (let t = 0; t < X.length; t += 3) {
    const [i, j, l] = [X[t], X[t + 1], X[t + 2]], [a, b, c] = [v3(P, i), v3(P, j), v3(P, l)], x = cross(sub(b, a), sub(c, a)), area = Math.hypot(...x) / 2;
    if (area < 1e-5) continue;
    // which way its outside is: that of its own points, though theirs lean with the whole crown
    const mean = add(add(v3(N, i), v3(N, j)), v3(N, l)), face = norm(mul(x, x[0] * mean[0] + x[1] * mean[1] + x[2] * mean[2] < 0 ? -1 : 1));
    owed += area / o.each;
    for (; owed >= 1; owed--) {
      let [u, v] = [R(), R()];
      if (u + v > 1) (u = 1 - u), (v = 1 - v);
      const p = add(a, add(mul(sub(b, a), u), mul(sub(c, a), v))), own = mix(mix(v3(C, i), v3(C, j), u), v3(C, l), v * 0.6);
      if (o.keep && !o.keep(p, face)) continue;
      const lit = norm(add(mul(norm(mean), 0.7), add(mul(face, 0.35), [0, 0.15, 0]))), way = norm(add(add(mul(face, o.out ?? 0.5), mul(onSphere(R), 0.75)), [0, -(o.hang ?? 0.35), 0])),
        side = norm(cross(way, onSphere(R))), up = cross(side, way), base = R() < 0.16 && o.spice ? mix(own, o.spice[Math.floor(R() * o.spice.length)], 0.75) : own,
        under = clamp(-face[1]), w = (d.wind ? lerp(d.wind[i], d.wind[j], u) : 0.6) + (o.wind ?? 0.25), open = clamp((d.open ? d.open[i] : 0.7) + 0.25 + 0.3 * under), big = o.size * (0.7 + 0.6 * R());
      for (let q = 0; q < k; q++) {
        const f = ((q + 0.5) / k - 0.5) * 2, go = norm(along(way, side, f * 0.95, up, 0.35 * (R() - 0.5))), at0 = along(p, go, big * 0.12, face, 0.04), wide = norm(add(cross(go, face), mul(onSphere(R), 0.45))), L = big * (1 - 0.3 * Math.abs(f)),
          // (from below, light comes through them)
          tint = tone(base, (0.78 + 0.42 * R()) * (1 + 0.5 * under)), n = norm(add(lit, mul(wide, 0.3 * f)));
        const r = m.v(at0, tone(tint, 0.78), n, w, open * 0.8), s1 = m.v(along(at0, go, L * 0.45, wide, L * 0.24), tint, n, w, open), s2 = m.v(along(at0, go, L * 0.45, wide, -L * 0.24), tone(tint, 0.9), n, w, open), e = m.v(along(at0, go, L, [0, -1, 0], L * 0.12), tone(tint, 1.12), n, w + 0.15, open);
        m.tri(r, s1, s2), m.tri(s1, e, s2);
      }
    }
  }
  return m.done();
}
/** A tree dressed for how far off it is (m). `ivy`: how far up its trunk it goes (m). */
export function dressed(parts: MeshData[], o: { seed: number; dist: number; spice?: string[]; ivy?: number; full?: number }): MeshData[] {
  const out = [...parts], size = Math.max(0.36, 0.0135 * o.dist), each = (size * size * (o.dist < 30 ? 1.5 : 2.1)) / (o.full ?? 1);
  if (o.dist > 130) return out;
  for (const d of parts) {
    if (d.kind === "foliage") out.push(sprays(d, { seed: o.seed, each, size, n: o.dist < 45 ? 4 : 3, spice: o.spice?.map(hex) }));
    else if (d.kind === "bark" && o.ivy) {
      const R = rng(o.seed), az = R() * 6.283, top = o.ivy, leafy: MeshData = { ...d, colors: Float32Array.from(d.colors, (_, i) => [0.2, 0.27, 0.13][i % 3]) };
      out.push(sprays(leafy, { seed: o.seed + 5, each: 0.028, size: 0.17, n: 3, out: 0.7, hang: 0.6, wind: 0.05, keep: (p, n) => p[1] < top * (0.45 + 0.55 * (n[0] * Math.cos(az) + n[2] * Math.sin(az))) && p[1] > -0.1 }));
    }
  }
  return out;
}
/** A bush: a few heaps of leaves on the ground, `size` across. */
export function bush(seed: number, size: number, cols: string[], dist = 20): MeshData[] {
  const R = rng(seed * 37 + 3), core = new Mesh("foliage", true), c = cols.map(hex);
  for (let h = 0; h < 4; h++) {
    const a = R() * 6.283, r = h ? size * 0.3 * (0.6 + 0.6 * R()) : 0, w = size * (h ? 0.26 : 0.36) * (0.8 + 0.4 * R()), tall = w * (0.9 + 0.5 * R()), mid: V3 = [Math.cos(a) * r, tall * 0.55, Math.sin(a) * r], own = c[Math.floor(R() * (c.length - 1))], rows: number[][] = [];
    for (let j = 0; j <= 4; j++) {
      const t = (j / 4) * 0.85 * Math.PI;
      rows.push(Array.from({ length: 7 }, (_, k) => { const b = (k / 7) * 6.283 + h, q: V3 = [Math.sin(t) * Math.cos(b), Math.cos(t), Math.sin(t) * Math.sin(b)]; return core.v([mid[0] + q[0] * w, mid[1] + q[1] * tall, mid[2] + q[2] * w], tone(own, 0.55 + 0.45 * (0.5 + 0.5 * q[1])), q, 0.25 + 0.4 * (0.5 + 0.5 * q[1]), 0.5 + 0.4 * q[1]); }));
    }
    for (let j = 0; j < 4; j++) for (let k = 0; k < 7; k++) core.quad(rows[j][k], rows[j][(k + 1) % 7], rows[j + 1][(k + 1) % 7], rows[j + 1][k]);
  }
  const body = core.done(), leaf = Math.max(0.17, 0.011 * dist);
  return [body, sprays(body, { seed, each: leaf * leaf * 1.3, size: leaf, spice: [c[c.length - 1]], out: 0.7, hang: 0.1 })];
}

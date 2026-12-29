// Does everything in a scene move without a snap? Every beast of it is moved as the card would move it, 60 times a second, and the hardest jerk of any
// point of it is told, and of its body as a whole: how far it is from where its last two moments would have had it. No picture is drawn, so it takes seconds.
//   npx tsx tools/strata-lab/concept/stage/smooth.ts scenes/canyon.ts [from] [to]
// A leap's landing makes a body jerk about 0.02 m, a quick hoof 0.1 to 0.2. A body at 0.05, or a point at 0.4, is a snap.
import type { Clip, Now } from "./beasts";
declare const process: { argv: string[] };
interface Herd { clips: Clip[]; tints: string[]; sizes?: number[]; at: (i: number, t: number) => Now; drawn: Float32Array; points: number; base: number[] }
const [, , file, a0, a1] = process.argv, made = (await import(new URL(file, import.meta.url).href)).default, stage = typeof made === "function" ? made() : made, rate = stage.film.clock ?? ((t: number) => t), secs = stage.film.secs, from = Number(a0 ?? 0), to = Number(a1 ?? secs);
const herds = stage.flows({ ground: stage.ground.y }).flatMap((l: { meshes: { userData: { herd?: Herd } }[] }) => l.meshes.map((m) => m.userData.herd)).filter((h?: Herd): h is Herd => !!h && h.tints.length < 24);
herds.forEach((h: Herd, n: number) => {
  const nv = h.points, step = Math.max(1, Math.floor(nv / 900)),
    clip = (k: number, u: number, out: Float32Array, w: number) => {
      const c = h.clips[k], q = c.loop ? (((u % 1) + 1) % 1) * c.poses : Math.min(1, Math.max(0, u)) * (c.poses - 1), i = Math.floor(q), f = q - i, nth = (j: number) => { const at = (h.base[k] + (c.loop ? (j + 4 * c.poses) % c.poses : Math.min(c.poses - 1, Math.max(0, j)))) * nv * 4; return h.drawn.subarray(at, at + nv * 4); }, [A, B, C, D] = [nth(i - 1), nth(i), nth(i + 1), nth(i + 2)], W = [f * (-0.5 + f * (1 - 0.5 * f)), 1 + f * f * (-2.5 + 1.5 * f), f * (0.5 + f * (2 - 1.5 * f)), f * f * (-0.5 + 0.5 * f)];
      for (let v = 0, m = 0; v < nv; v += step) for (let e = 0; e < 3; e++, m++) out[m] += w * (W[0] * A[v * 4 + e] + W[1] * B[v * 4 + e] + W[2] * C[v * 4 + e] + W[3] * D[v * 4 + e]);
    };
  h.tints.forEach((_, i) => {
    let p1: Float32Array | undefined, p2: Float32Array | undefined, worst = { d: 0, t: 0 }, body = { d: 0, t: 0 };
    for (let t = from; t <= to; t += 1 / 60) {
      const s = h.at(i, rate(t));
      if (s.gone) { p1 = p2 = undefined; continue; }
      const own = new Float32Array(Math.ceil(nv / step) * 3), out = new Float32Array(own.length), size = h.sizes?.[i] ?? 1, w = s.to?.[2] ?? 0;
      if (w < 1) clip(s.clip, s.u, own, 1 - w);
      if (s.to && w > 0) clip(s.to[0], s.to[1], own, w);
      const l = Math.hypot(...s.go), X = s.go.map((v) => v / l), U = s.up ?? [0, 1, 0], z = [X[1] * U[2] - X[2] * U[1], X[2] * U[0] - X[0] * U[2], X[0] * U[1] - X[1] * U[0]], zl = Math.hypot(...z), Z = z.map((v) => v / zl), Y = [Z[1] * X[2] - Z[2] * X[1], Z[2] * X[0] - Z[0] * X[2], Z[0] * X[1] - Z[1] * X[0]];
      for (let m = 0; m < own.length; m += 3) for (let e = 0; e < 3; e++) out[m + e] = s.p[e] + size * (X[e] * own[m] + Y[e] * own[m + 1] + Z[e] * own[m + 2]);
      if (p1 && p2) { let most = 0, sum = 0; for (let m = 0; m < out.length; m += 3) { const d = Math.hypot(out[m] - 2 * p1[m] + p2[m], out[m + 1] - 2 * p1[m + 1] + p2[m + 1], out[m + 2] - 2 * p1[m + 2] + p2[m + 2]); sum += d; if (d > most) most = d; } const mean = sum / (out.length / 3); if (most > worst.d) worst = { d: most, t }; if (mean > body.d) body = { d: mean, t }; }
      (p2 = p1), (p1 = out);
    }
    if (worst.d) console.log(`herd ${n} (${h.clips.length} clips, ${nv} points) beast ${i}: body ${body.d.toFixed(3)} m at ${body.t.toFixed(2)} s, any point ${worst.d.toFixed(3)} m at ${worst.t.toFixed(2)} s${body.d > 0.05 || worst.d > 0.4 ? "   SNAPS" : ""}`);
  });
});

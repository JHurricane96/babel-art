// Six of a kind side by side, each filling its picture, with a man (1.75 m, red) for scale: how unlike are two days' things?
// It measures them too: triangles far/middle/near against the budget, and size.
//
//   npx tsx tools/strata-lab/concept/models/studio/six.ts OUT.png springs [--seeds=0,1,2,3,4,5] [--w=600] [--h=440] [--cols=3] [--turn=60] [--down=14] [--detail=2] [--zoom=1] [--p={"steps":9}]
import { writeFileSync } from "node:fs";
import { bounds, clamp } from "../mesh";
import { LANDS, landBudget } from "../painted-lands";
import { png, shot, srgb } from "./draw";
const a = process.argv.slice(2), o = (k: string, d: string) => a.find((x) => x.startsWith(`--${k}=`))?.split("=")[1] ?? d, [out, ...names] = a.filter((x) => !x.startsWith("--"));
const seeds = o("seeds", "0,1,2,3,4,5").split(",").map(Number), W = +o("w", "600"), H = +o("h", "440"), cols = +o("cols", "3"), turn = (+o("turn", "60") * Math.PI) / 180, down = (+o("down", "14") * Math.PI) / 180, det = +o("detail", "2"), extra = JSON.parse(o("p", "{}")), el = 0.62, az = 2.5, SUN = [Math.cos(el) * Math.sin(az), Math.sin(el), -Math.cos(el) * Math.cos(az)];
const cells = names.flatMap((n) => seeds.map((s) => ({ n, s }))), rows = Math.ceil(cells.length / cols), img = new Uint8Array(W * cols * H * rows * 3);
cells.forEach(({ n, s }, i) => {
  const t0 = performance.now(), ms = LANDS[n](s, { detail: det, ...extra }), t1 = performance.now(), tr = [0, 1, 2].map((d) => LANDS[n](s, { detail: d, ...extra }).reduce((q: number, m: any) => q + m.indices.length / 3, 0)), b = landBudget(n), [lo, hi] = bounds(ms);
  const rad = Math.max(-lo[0], hi[0], -lo[2], hi[2]), tall = hi[1], ppm = Math.min((W * 0.94) / (2 * rad), (H * 0.58) / (tall * Math.cos(down))), k = +o("zoom", "1") * ppm;
  // a man, 1.75 m, beside it
  const P: any = { kind: "solid", positions: [], normals: [], colors: [], indices: [] }, R0 = rad * 0.93, c = [Math.cos(turn) * R0, 0, -Math.sin(turn) * R0];
  const f = [Math.sin(turn), 0, Math.cos(turn)], r = [Math.cos(turn), 0, -Math.sin(turn)];
  [[-0.22, 0], [0.22, 0], [0.2, 1.5], [-0.2, 1.5], [-0.12, 1.5], [0.12, 1.5], [0.12, 1.75], [-0.12, 1.75]].forEach(([x, y]) => { P.positions.push(c[0] + r[0] * x, y, c[2] + r[2] * x); P.normals.push(...f); P.colors.push(0.62, 0.16, 0.12); }); P.indices.push(0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7);
  const G = 4 * rad, ground: any = { kind: "solid", positions: [-G, 0, -G, G, 0, -G, G, 0, G, -G, 0, G], normals: [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], colors: Array.from({ length: 12 }, (_, i) => [0.44, 0.42, 0.29][i % 3]), indices: [0, 1, 2, 0, 2, 3] };
  // (falling water says other things with its colour: here it is only pale, the paler the more torn it is)
  const drawn = ms.map((q: any) => (q.kind === "water" ? { ...q, colors: q.colors.map((_: number, i: number) => [0.42, 0.55, 0.62][i % 3] + 0.5 * q.wind[Math.floor(i / 3)] + 0.12 * Math.sin(Math.round(q.colors[Math.floor(i / 3) * 3] * 40))) } : q));
  const d = shot([...drawn, ground, ...(o("man", "1") === "1" ? [P] : [])], W, H, k, turn, SUN as any, down), X = (i % cols) * W, Y = Math.floor(i / cols) * H;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const q = y * W + x, u = ((Y + y) * W * cols + X + x) * 3, v = y / H, hor = 0.42; for (let e = 0; e < 3; e++) img[u + e] = d.z[q] > -1e8 ? Math.round(255 * clamp(srgb(d.rgb[q * 3 + e]))) : v < hor ? [176, 190, 204][e] + 40 * v : [136, 130, 96][e] - 20 * v; }
  console.log(n, s, "tris", tr.join("/"), tr.some((t, i) => t > b[i]) ? "OVER " + b : "", "size", (2 * rad).toFixed(1), "x", tall.toFixed(1), (t1 - t0).toFixed(0) + "ms");
});
writeFileSync(out, png(img, W * cols, H * rows));

// Do rivers lie in the land? Nothing drawn, no browser: squares of 2 m cells round the rivers near a day's way, looked over for walls of water, that is
// water next to dry land that lies well below it. (Rivers get their level from the coarse world; the hills and hollows between its cells come after.)
//   npx tsx tools/strata-lab/vista/harness/rivers.ts [YYYYMMDD ...] [--near=2500] [--n=260]          about 15 s a day
import { generateWorld } from "../../../../engine/strata/world2d";
import { planJourney } from "../journey";
import { G, ground, landFromWorld, setLand } from "../land";
const args = process.argv.slice(2),
  opt = (k: string, d: number) => Number(args.find((a) => a.startsWith(`--${k}=`))?.split("=")[1] ?? d),
  days = args.filter((a) => /^\d{8}$/.test(a)).map(Number);
let bad = 0;
for (const seed of days.length ? days : [20261222, 20261223, 20261224]) {
  const L = landFromWorld(generateWorld(seed, { n: 512 }));
  setLand(L);
  const way = planJourney(L).coarse as number[][],
    near = opt("near", 2500),
    S = L.rivers,
    at: number[][] = [];
  for (let k = 0; k < S.length; k += 7) {
    const x = (S[k] + S[k + 2]) / 2,
      z = (S[k + 1] + S[k + 3]) / 2;
    if (way.some((p) => Math.hypot(p[0] - x, p[1] - z) < near)) at.push([x, z]);
  }
  const every = Math.max(1, Math.floor(at.length / opt("n", 260))),
    N = 72,
    H = new Float32Array(N * N),
    W = new Float32Array(N * N),
    over: number[] = [];
  let edges = 0,
    steep = 0,
    worst = [0, 0, 0];
  const t0 = Date.now();
  for (let i = 0; i < at.length; i += every) {
    const [x0, z0] = at[i].map((v) => v - N);
    for (let r = 0; r < N; r++)
      for (let c = 0; c < N; c++) {
        H[r * N + c] = ground(x0 + c * 2, z0 + r * 2);
        W[r * N + c] = G.lake || G.sea ? -2e9 : G.level;
      }
    for (let r = 1; r < N - 1; r++)
      for (let c = 1; c < N - 1; c++) {
        const o = r * N + c;
        for (const q of [o + 1, o - 1, o + N, o - N]) {
          // (a river's water beside dry land: how far does it stand over it?)
          if (W[o] > -1e8 && W[q] < -1e8 && W[q] > -1.5e9) {
            const by = W[o] - H[q];
            edges++;
            if (by > 0.4) over.push(by);
            if (by > worst[0]) worst = [by, x0 + (q % N) * 2, z0 + Math.floor(q / N) * 2];
          }
          if (W[o] < -1e8 && W[q] < -1e8 && H[o] - H[q] > 3.2) steep++;
        }
      }
  }
  over.sort((a, b) => a - b);
  const share = over.length / Math.max(1, edges),
    // (where a side stream meets a river a little lower there is a small step)
    ok = share < 0.005 && worst[0] < 3;
  if (!ok) bad++;
  console.log(`${ok ? "ok  " : "BAD "} ${seed}: ${edges} edges of rivers by ${Math.ceil(at.length / every)} stretches of them; ${(share * 100).toFixed(2)}% stand over the dry land beside them (half of those by ${(over[over.length >> 1] ?? 0).toFixed(1)} m, at most ${worst[0].toFixed(1)}, at ${worst[1].toFixed(0)}, ${worst[2].toFixed(0)}); steps of over 3.2 m on 2 m of land: ${steep}; ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}
process.exit(bad ? 1 : 0);

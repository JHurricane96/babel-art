// npx tsx outline.ts NAME[:lo:hi] ...  (OUT=folder for the pictures): each shrub's outline from eight sides, six seeds, as it is far off (0), in the middle (1) and near (2): how wide against how high, how far a thin stick stands out,
// and whether it could be somebody (narrow, 1.2 to 3.6 m, with a neck or a cloak). The flagged are drawn: outline-NAME.png
import { LANDS } from "../painted-lands";
import { SHRUBS } from "../painted-shrubs";
import { PAINTED } from "../painted-kinds";
import { GROUND } from "../painted-ground";
import { png } from "./draw";
import { writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
const D = `${process.env.OUT ?? tmpdir()}/`, ALL: any = { ...PAINTED, ...GROUND, ...SHRUBS, ...LANDS }, W = 200, H = 110;
for (const arg of process.argv.slice(2)) {
  const [name, lo, hi] = arg.split(":"), pics: { g: Uint8Array; bad: boolean }[] = [];
  const S = Math.max(0.04, Number(hi ?? 0) / 95);
  let wmin = 9, wsum = 0, n = 0, stick = 0, who = 0; const where: string[] = [];
  for (const detail of [0, 1, 2]) for (let seed = 0; seed < 6; seed++) {
    const P: any = { detail }; if (lo) P.h = Number(lo) + ((Number(hi) - Number(lo)) * ((seed * 0.618 + 0.3) % 1));
    const ms = [ALL[name](seed, P)].flat();
    for (let side = 0; side < 8; side++) {
      const a = (side / 8) * Math.PI * 2, C = Math.cos(a), Q = Math.sin(a), g = new Uint8Array(W * H);
      for (const m of ms) for (let t = 0; t < m.indices.length; t += 3) {
        const q = [0, 1, 2].map((e) => { const i = m.indices[t + e] * 3; return [(m.positions[i] * C + m.positions[i + 2] * Q) / S + W / 2, m.positions[i + 1] / S]; }), A = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[2][0] - q[0][0]) * (q[1][1] - q[0][1]); if (Math.abs(A) < 1e-9) continue;
        for (let y = Math.max(0, Math.floor(Math.min(q[0][1], q[1][1], q[2][1]))); y <= Math.min(H - 1, Math.max(q[0][1], q[1][1], q[2][1])); y++) for (let x = Math.max(0, Math.floor(Math.min(q[0][0], q[1][0], q[2][0]))); x <= Math.min(W - 1, Math.max(q[0][0], q[1][0], q[2][0])); x++) {
          const X = x + 0.5, Y = y + 0.5, u = ((X - q[0][0]) * (q[2][1] - q[0][1]) - (q[2][0] - q[0][0]) * (Y - q[0][1])) / A, v = ((q[1][0] - q[0][0]) * (Y - q[0][1]) - (X - q[0][0]) * (q[1][1] - q[0][1])) / A; if (u >= 0 && v >= 0 && u + v <= 1) g[y * W + x] = 1;
        }
      }
      const fill = (y: number) => { let c = 0; for (let x = 0; x < W; x++) c += g[y * W + x]; return c; }; const F = Array.from({ length: H }, (_, y) => fill(y));
      // the crown proper: rows that hold a good part of what the widest holds; what is above it is stick
      const most = Math.max(...F), top = F.reduce((t, v, y) => (v > 0 ? y : t), 0) + 1, crown = F.reduce((t, v, y) => (v > 0.12 * most ? y : t), 0) + 1; let x0 = W, x1 = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (g[y * W + x]) (x0 = Math.min(x0, x)), (x1 = Math.max(x1, x));
      const w = x1 - x0 + 1, r = w / top, over = (top - crown) / top, m = top * S, low = F.slice(0, Math.max(1, Math.round(top * 0.2))).reduce((p, v) => p + v, 0) / Math.max(1, Math.round(top * 0.2)), leg = low / most;
      const could = m > 1.1 && m < 3.7 && (r < 0.85 || (r < 1.15 && leg < 0.4)), bad = could || over > 0.14;
      wmin = Math.min(wmin, r), (wsum += r), n++, (stick = Math.max(stick, over)); if (could) who++; if (bad && where.length < 6) where.push(`${detail}/${seed}/${side * 45} w/h ${r.toFixed(2)} foot ${leg.toFixed(2)} stick ${over.toFixed(2)}`);
      if (detail < 2) pics.push({ g, bad });
    }
  }
  console.log(`${name.padEnd(14)} w/h least ${wmin.toFixed(2)} mean ${(wsum / n).toFixed(2)} | stick over the crown ${stick.toFixed(2)} | could be somebody ${who}/${n}  ${where.slice(0, 3).join("; ")}`);
  // the far ones (what 100 m shows) and the middle ones, small as they are seen
  const cw = 100, ch = 56, O = new Uint8Array(cw * 16 * ch * 6 * 3).fill(238); pics.forEach(({ g, bad }, i) => { const det = Math.floor(i / 48), seed = Math.floor((i % 48) / 8), X = ((i % 8) + det * 8) * cw, Y = seed * ch; for (let y = 0; y < ch - 2; y++) for (let x = 0; x < cw; x++) { const s = g[y * 2 * W + x * 2] + g[y * 2 * W + x * 2 + 1] + g[(y * 2 + 1) * W + x * 2] + g[(y * 2 + 1) * W + x * 2 + 1], o = ((Y + ch - 1 - y) * cw * 16 + X + x) * 3; for (let e = 0; e < 3; e++) O[o + e] = Math.round(238 - (s / 4) * [bad ? 60 : 205, 200, 195][e]); } });
  writeFileSync(`${D}outline-${name}.png`, png(O as any, cw * 16, ch * 6));
}

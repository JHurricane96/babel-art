// How much of a tree's shadow is another when another of its versions throws it? The sharp shadows are thrown by its nearest version, those beyond by its middle one, and far off by the last. Each version is seen from
// the sun, and what lies in only one of two shadows is held against what lies in either. A fifth to a third is what a crown has; a kind far above that is one to look at. (To let the nearest one's turn into the
// middle one's before the edge brings that to a twentieth, and was worse to look at: the ground then changes right before us. walk.mjs floor.) Arithmetic only, 20 s:
//   npx tsx tools/strata-lab/painted/shades.ts [kind] [--all: every kind, and the other handovers]
import { TREE_KINDS } from "../vista/common";
import { AUTUMN, LAND_NAMES, isTall } from "./lands";
import { grown } from "./trees";

declare const process: { argv: string[]; exitCode?: number };

const only = process.argv.slice(2).find((a) => !a.startsWith("--")),
  all = process.argv.includes("--all"),
  name = (k: number) => LAND_NAMES[k] ?? TREE_KINDS[k % AUTUMN].name,
  kinds = [...TREE_KINDS.keys(), ...Object.keys(LAND_NAMES).map(Number).filter(isTall)].filter((k) => !only || name(k) === only),
  // (so many points to a tree's height: some 12 cm each for one of 15 m, which is what is told apart at a hundred metres)
  FINE = 120,
  SIDE = 4 * FINE;
/** What lies in its shadow, the sun `up` radians high. */
function shadow(at: (v: number, q: number) => number, idx: ArrayLike<number>, up: number) {
  const m = new Uint8Array(SIDE * SIDE),
    [c, s] = [Math.cos(up), Math.sin(up)],
    X = (v: number) => at(v, 0) * FINE + SIDE / 2,
    Y = (v: number) => (at(v, 1) * c - at(v, 2) * s) * FINE + SIDE / 2;
  for (let t = 0; t < idx.length; t += 3) {
    const [x0, x1, x2] = [X(idx[t]), X(idx[t + 1]), X(idx[t + 2])],
      [y0, y1, y2] = [Y(idx[t]), Y(idx[t + 1]), Y(idx[t + 2])],
      a = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
    if (Math.abs(a) < 1e-9) continue;
    for (let y = Math.max(0, Math.floor(Math.min(y0, y1, y2))); y <= Math.min(SIDE - 1, Math.max(y0, y1, y2)); y++)
      for (let x = Math.max(0, Math.floor(Math.min(x0, x1, x2))); x <= Math.min(SIDE - 1, Math.max(x0, x1, x2)); x++) {
        const [u, v] = [((x + 0.5 - x0) * (y2 - y0) - (x2 - x0) * (y + 0.5 - y0)) / a, ((x1 - x0) * (y + 0.5 - y0) - (x + 0.5 - x0) * (y1 - y0)) / a];
        if (u >= 0 && v >= 0 && u + v <= 1) m[y * SIDE + x] = 1;
      }
  }
  return m;
}
const other = (a: Uint8Array, b: Uint8Array) => {
    let [one, any] = [0, 0];
    for (let i = 0; i < a.length; i++) (any += a[i] | b[i]), (one += a[i] ^ b[i]);
    return one / Math.max(1, any);
  },
  rows: [string, number, number, number, number][] = [];
for (const kind of kinds) {
  const sum = [0, 0, 0, 0];
  let n = 0;
  for (const seed of [0, 1, 2]) {
    let g;
    try {
      g = [0, 1, 2].map((lod) => grown(kind, seed, lod));
    } catch {
      continue;
    }
    if (!g[0].to || !g[1].to) continue;
    for (const up of [0.25, 0.6]) {
      const is = (i: number) => shadow((v, q) => g[i].pos[v * 3 + q], g[i].idx, up),
        then = (i: number) => shadow((v, q) => g[i].to![v * 4 + q] / 16383.5, g[i].idx, up),
        [a, a1, b, b1, c] = [is(0), then(0), is(1), then(1), is(2)];
      [other(a1, b), other(a, b), other(b, c), other(b1, c)].forEach((v, i) => (sum[i] += v));
      n++;
    }
  }
  if (n) rows.push([name(kind), ...(sum.map((v) => v / n) as [number, number, number, number])]);
}
const p = (v: number) => `${(100 * v).toFixed(0)}%`,
  mean = (i: number) => rows.reduce((a, r) => a + (r[i] as number), 0) / rows.length,
  MOST = 0.45,
  bad = rows.filter((r) => r[2] > MOST);
for (const r of all ? rows : bad) console.log(`${r[2] > MOST ? "BAD " : "ok  "} ${r[0]}: ${p(r[2])} of the nearest version's shadow is another when the middle one throws it${all ? ` (${p(r[1])} if it turned into that first; the middle one's by the last ${p(r[3])}, and ${p(r[4])} turned)` : ""}`);
console.log(`${bad.length ? "BAD" : "ok "}  ${rows.length} kinds, ${p(mean(2))} of a shadow is another on average where the sharp ones give way${all ? `; if the nearest version turned first, ${p(mean(1))}; the middle one's by the last version, ${p(mean(3))}, and ${p(mean(4))} turned` : ""}`);
process.exitCode = bad.length ? 1 : 0;

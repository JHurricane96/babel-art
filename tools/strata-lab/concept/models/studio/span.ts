// How large the makers' things come out over many seeds, and how many triangles they take: for budgets, and for whoever sets them down.
//   npx tsx tools/strata-lab/concept/models/studio/span.ts NAME... [--n=40]
import { bounds } from "../mesh";
import { LANDS, landBudget } from "../painted-lands";
const names = process.argv.slice(2).filter((a) => !a.startsWith("--")), n = +(process.argv.find((a) => a.startsWith("--n="))?.slice(4) ?? 40);
for (const name of names) {
  const most = [0, 0, 0], r: number[] = [], h: number[] = [], ms: number[] = []; let bad = 0;
  for (let s = 0; s < n; s++) for (const d of [0, 1, 2]) {
    const t = performance.now(), m = LANDS[name](s, { detail: d }); if (d === 2) ms.push(performance.now() - t);
    most[d] = Math.max(most[d], m.reduce((q, x) => q + x.indices!.length / 3, 0)); if (m.some((x) => x.positions.some((v) => !Number.isFinite(v)) || x.normals!.some((v) => !Number.isFinite(v)) || x.colors.some((v) => !Number.isFinite(v)))) bad++;
    if (d === 2) { const [a, b] = bounds(m); r.push(Math.max(-a[0], b[0], -a[2], b[2])), h.push(b[1]); }
  }
  const f = (v: number[]) => `${Math.min(...v).toFixed(1)}-${Math.max(...v).toFixed(1)}`, b = landBudget(name);
  console.log(name.padEnd(14), "most", most.join("/"), most.some((v, i) => v > b[i]) ? `OVER ${b.join("/")}` : `of ${b.join("/")}`, "| reaches", f(r), "m | high", f(h), "m |", Math.max(...ms).toFixed(0), "ms at most", bad ? `| ${bad} WITH HOLES IN THEIR NUMBERS` : "");
}

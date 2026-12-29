// @ts-nocheck (runs in Node, whose types this project does not have)
// Does anybody snap from one pose into another? Every scene played through, and of each animal's rump, chest, head, tail and feet how much its speed changes within a thirtieth of a second (m/s, for a body of one metre's size): where that is far more than a leap or a fall asks for, something jumped. `npx tsx sums/snaps.ts [NAME...] [--n=4] [--top=3]`
import { SCENES } from "../wild/scenes";
import { BUILDS } from "../wild/builds";
import { fromKit, rigOf, standing } from "../wild/rig";
const args = process.argv.slice(2), opt = (k, d) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d, names = args.filter((a) => !a.startsWith("--")), n = Number(opt("n", 4)), top = Number(opt("top", 2)), from = Number(opt("from", 1));
const J = { rump: 0, chest: 2, head: 7, tail: 26, foot0: 11, foot1: 15, foot2: 19, foot3: 23 }, MOST = { rump: 2.2, chest: 2.2, head: 3.2, tail: 6, foot0: 9, foot1: 9, foot2: 9, foot3: 9 }, rest = {}; let bad = 0;
const at = (k) => (rest[k] ??= fromKit(rigOf(BUILDS[k]), standing(BUILDS[k])).map((j) => j.p));
for (const name of names.length ? names : Object.keys(SCENES)) {
  const S = SCENES[name], found = {}; let now0 = name;
  const place = { height: (x, z) => 0.6 * Math.sin(x * 0.03) + 0.5 * Math.cos(z * 0.04 + 1), deep: (x, z) => { const d = z + 285 + 2 * Math.sin(x * 0.1); return /drink|bathing|wade|water|fishing|swim|slide/.test(now0) ? Math.max(0, Math.min(1.8, (d - 6) * 0.11)) : now0 === "crossing" ? Math.max(0, Math.min(1.7, (9 - Math.abs(d - 4)) * 0.24)) : 0; }, free: () => true, road: () => 200 };
  for (let seed = from; seed < from + Math.max(n, S.cast.length); seed++) {
    const line = S.cast[seed % S.cast.length].map(([k, a, z]) => [k, Math.min(8, a + ((seed * 7) % (z - a + 1)))]), sc = S.make({ scene: name, size: S.size, s: 0, x: 500, z: -300, face: seed * 1.3, side: 1, cast: line, ends: seed % 2 ? "caught" : "", seed: seed * 7919, seen: [0, 0], worth: 1 }, place, 100), h = 1 / 30, was = [];
    for (let i = 1; i < (6 + S.long[1]) / h; i++) {
      const now = 100 + i * h; if (i === 120) sc.begin(now); sc.live(now);
      sc.animals.forEach((a, k) => { const m = a.at(now); if (!m.bones || !BUILDS[a.kind]) return; const P = at(a.kind), M = m.bones, s = m.dx, c = m.dz, L = Math.hypot(s, c) || 1, w = (was[k] ??= {});
        for (const [q, j] of Object.entries(J)) { const p = P[j], o = j * 12, v = [0, 1, 2].map((r) => M[o + r * 4] * p[0] + M[o + r * 4 + 1] * p[1] + M[o + r * 4 + 2] * p[2] + M[o + r * 4 + 3]), x = [m.x + a.size * (s * v[0] + c * v[2]) / L, m.y + a.size * v[1], m.z + a.size * (c * v[0] - s * v[2]) / L], u = w[q]; if (u) { const V = x.map((e, r) => (e - u.x[r]) / h); if (u.V) { const d = Math.hypot(...V.map((e, r) => e - u.V[r])) / a.size; if (d > MOST[q]) (found[q.replace(/\d/, "")] ??= []).push([d, `${a.kind} ${k}, seed ${seed}, at ${(now - 104).toFixed(1)} s (${sc.bodies?.[k]?.busy ?? sc.bodies?.[k]?.is ?? ""})`]); } u.V = V; u.x = x; } else w[q] = { x }; } });
    }
  }
  const l = Object.entries(found); if (l.length) bad++; console.log(`${l.length ? "NO " : "ok "} ${name}${l.map(([q, f]) => { f.sort((a, b) => b[0] - a[0]); return `\n    ${q}: ${f.length} times; ${f.filter((e, i) => f.findIndex((g) => g[1].slice(0, 22) === e[1].slice(0, 22)) === i).slice(0, top).map((e) => `${e[0].toFixed(1)} ${e[1]}`).join("; ")}`; }).join("")}`);
}
process.exit(bad ? 1 : 0);

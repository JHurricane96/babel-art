// Is anything of a model in the air by itself? Leaves with nothing under them, a branch that begins nowhere, a strand with no stem: what hangs together is found by laying points on every triangle and
// joining those that touch (nearer than `gap`), and whatever is not joined to what stands on the ground is afloat.
//   npx tsx studio/afloat.ts NAME[:lo:hi] …      seeds lo to hi (0 to 5), all three versions; trees, shrubs, ground, lands
// `gap`: 0.07 m near by, 0.2 m in the middle distance (nearest seen from some 70 m), 0.6 m far off (from 260 m).
import { type V3 } from "../mesh";
import { PAINTED } from "../painted-kinds";
import { GROUND } from "../painted-ground";
import { LANDS } from "../painted-lands";
import { SHRUBS } from "../painted-shrubs";

const GAP = [0.6, 0.2, 0.07];
/** How many triangles are afloat, the largest such piece (triangles) and where it is (m), and the greatest distance (m) of one from all the rest. */
export function afloat(parts: { positions: Float32Array; indices?: Uint32Array }[], gap: number) {
  const T: V3[][] = [];
  for (const m of parts) {
    const n = m.indices?.length ?? m.positions.length / 3, v = (i: number): V3 => { const k = (m.indices ? m.indices[i] : i) * 3; return [m.positions[k], m.positions[k + 1], m.positions[k + 2]]; };
    for (let i = 0; i < n; i += 3) T.push([v(i), v(i + 1), v(i + 2)]);
  }
  const up = Int32Array.from({ length: T.length }, (_, i) => i), root = (i: number) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; },
    cells = new Map<number, number[]>(), step = gap * 0.8, at: number[] = [], who: number[] = [], key = (x: number, y: number, z: number) => (x + 4096) * 67108864 + (y + 4096) * 8192 + z + 4096;
  T.forEach(([a, b, c], t) => {
    const n = Math.max(1, Math.ceil(Math.max(...[[a, b], [b, c], [c, a]].map(([p, q]) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]))) / step));
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) { const u = i / n, v = j / n, w = 1 - u - v; at.push(a[0] * u + b[0] * v + c[0] * w, a[1] * u + b[1] * v + c[1] * w, a[2] * u + b[2] * v + c[2] * w), who.push(t); }
  });
  for (let i = 0; i < who.length; i++) {
    const p = [0, 1, 2].map((e) => Math.floor(at[i * 3 + e] / gap)), me = root(who[i]);
    for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++)
      for (const j of cells.get(key(p[0] + x, p[1] + y, p[2] + z)) ?? []) if (root(who[j]) !== root(me) && Math.hypot(at[i * 3] - at[j * 3], at[i * 3 + 1] - at[j * 3 + 1], at[i * 3 + 2] - at[j * 3 + 2]) < gap) up[root(who[j])] = root(me);
    const k = key(p[0], p[1], p[2]), l = cells.get(k);
    // (a few points of a cell are enough: they are nearer each other than the gap, or the next cell's are)
    if (!l) cells.set(k, [i]); else if (l.length < 12 || !l.some((j) => root(who[j]) === root(me))) l.push(i);
  }
  const size = new Map<number, number>();
  T.forEach((_, t) => size.set(root(t), (size.get(root(t)) ?? 0) + 1));
  const main = [...size].sort((a, b) => b[1] - a[1])[0][0], loose = [...size].filter(([r]) => r !== main).sort((a, b) => b[1] - a[1]), low = T.reduce((b, t) => Math.min(b, t[0][1], t[1][1], t[2][1]), 1e9);
  // (what lies on the ground beside it is not in the air)
  const air = loose.filter(([r]) => { let y = 1e9; T.forEach((t, i) => { if (root(i) === r) y = Math.min(y, t[0][1], t[1][1], t[2][1]); }); return y > low + 0.15; }), first = air.length ? T[air[0][0]][0] : undefined;
  if (process.env.EACH) console.log(air.slice(0, 40).map(([r, n]) => `${n}@${T[r][0].map((v) => v.toFixed(1))}`).join("  "));
  return { pieces: air.length, tris: air.reduce((s, [, n]) => s + n, 0), of: T.length, largest: air[0]?.[1] ?? 0, at: first?.map((v) => Number(v.toFixed(1))) };
}
const BY: Record<string, (s: number, p: Record<string, number | string>) => any> = { ...PAINTED, ...SHRUBS, ...GROUND, ...LANDS };
if (process.argv[1]?.endsWith("afloat.ts"))
  for (const arg of process.argv.slice(2)) {
    const [name, lo = "0", hi = "5"] = arg.split(":"), line: string[] = [];
    for (const detail of [2, 1, 0]) {
      let worst = { pieces: 0, tris: 0, of: 1, largest: 0, at: undefined as number[] | undefined, seed: 0 }, all = 0;
      for (let seed = Number(lo); seed <= Number(hi); seed++) { const r = afloat([BY[name](seed, { detail })].flat(), GAP[detail]); all += r.tris; if (r.tris > worst.tris) worst = { ...r, seed } as any; }
      line.push(all ? `${["far", "middle", "near"][detail]}: ${worst.tris} of ${worst.of} triangles in ${worst.pieces} pieces (seed ${worst.seed}, largest ${worst.largest} at ${worst.at})` : `${["far", "middle", "near"][detail]}: none`);
    }
    console.log(name.padEnd(14), line.join("; "));
  }

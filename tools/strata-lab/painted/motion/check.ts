// Does a body move as bodies do? By arithmetic, in seconds: npx tsx motion/check.ts. Does a foot slide on the ground, does any part of the body jump (its place, its speed), does anything change after it has begun, do they come where they should?
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Walker } from "./body";
import { Goer, People } from "./goer";
import { unpack } from "./people";
import { BODY, type Gap, type Pose, type V3 } from "./stride";
const file = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "people/people.bin"));
export const PEOPLE = new People(unpack(file.buffer.slice(file.byteOffset, file.byteOffset + file.length) as ArrayBuffer));
const world = (o: Pose, p: V3): V3 => { const s = Math.sin(o.yaw), c = Math.cos(o.yaw); return [o.at[0] + s * p[0] + c * p[2], o.at[1] + p[1], o.at[2] + c * p[0] - s * p[2]]; }, off = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const run = (name: string, want: (t: number) => number, secs: number, o: { size?: number; gaps?: Gap[]; seed?: number; own?: string; land?: (x: number, z: number) => number; way?: (s: number) => [number, number]; say?: boolean } = {}) => {
  if (only && !name.includes(only)) return; const size = o.size ?? 1.3, gaps = o.gaps ?? [], w = new Walker(o.seed ?? 3, size, o.land ?? ((_, z) => gaps.reduce((y, q) => (z > (q.a.z + q.b.z) / 2 ? q.b.y : y), 0))), g = new Goer(w, PEOPLE, o.way ?? ((s) => [0, s]), o.own ?? "r"); g.begin(0, 0); g.gaps = [...gaps]; g.runs = want(5) * w.slow > 2.2;
  const dt = 1 / 120, was: V3[][] = [], kept: { t: number; o: string }[] = [], word = (q: Pose) => [...q.at, q.yaw, ...q.told.thigh, ...q.told.knee, ...q.fore[0].p, ...q.toe[0].p, ...q.toe[1].p].map((v) => (v + 1e-9).toFixed(3)).join(), says = { slide: 0, slid: "", pull: 0, pulled: "", turned: 0, sink: 0, sunk: "", bad: 0, skid: 0, skids: "" }, NAMES = ["hips", "kneeR", "footR", "kneeL", "footL", "handR", "handL", "head"];
  const ways = new Map<unknown, V3>(); let told = -1; let foot: { c: unknown; p: V3; a: V3 }[] = [];
  for (let t = 0; t < secs; t += dt) {
    g.plan(t + 0.03, want); w.forget(t - 1.5); const q = w.pose(t); if (![...q.at, ...q.fore[0].p, ...q.toe[1].p, ...q.head.r[0]].every(Number.isFinite)) { says.bad++; if (says.bad === 1) console.log("   not a number at", t.toFixed(2), w.pieces.map((p) => `${p.c.name} ${p.i}>${p.j} ${p.f0.toFixed(1)}-${p.f1.toFixed(1)} ${p.t0.toFixed(2)}-${p.t1.toFixed(2)}`).join(" | ")); continue; }
    kept.push({ t, o: word(q) }); while (kept[0].t < t - 0.5) { const k = kept.shift()!, now = word(w.pose(k.t)); if (now !== k.o && ++says.turned === 1) console.log("   first changed:", k.t.toFixed(2), k.o, "->", now); }
    const at = [q.pelvis.p, q.shin[0].p, q.foot[0].p, q.shin[1].p, q.foot[1].p, ...[0, 1].map((f) => { const F = q.fore[f]; return [0, 1, 2].map((j) => F.p[j] - F.r[1][j] * BODY.fore) as V3; }), [0, 1, 2].map((j) => q.head.p[j] + 0.15 * q.head.r[1][j]) as V3].map((p) => world(q, p)); was.push(at); if (was.length > 4) was.shift();
    // (how hard anything is pulled: more than a body can is a jump)
    if (was.length === 4) at.forEach((_, i) => { const a = Math.hypot(...[0, 1, 2].map((j) => was[3][i][j] - 2 * was[2][i][j] + was[1][i][j])) / dt / dt; if (a > says.pull) (says.pull = a), (says.pulled = `${NAMES[i]} at ${t.toFixed(2)}`); if (process.env.SAY && a > Number(process.env.SAY) && t > told + 0.12) { told = t; const k = w.pieces.findIndex((p) => p.t1 >= t); console.log(`   ${t.toFixed(3)} ${NAMES[i]} ${a.toFixed(0)}: ${[k - 1, k, k + 1].map((j) => w.pieces[j]).filter(Boolean).map((p) => `${p.c.name}${p.mirror ? "m" : ""} ${p.i}>${p.j} f${p.f0.toFixed(0)}-${p.f1.toFixed(0)} ${p.t0.toFixed(2)}-${p.t1.toFixed(2)}`).join(" | ")}`); } });
    // (a foot that is down: the still point of its sole, heel or ball)
    const now = ([0, 1] as const).map((f) => { const c = w.contacts.find((k) => k.foot === f && k.on + 0.03 < t && k.off - 0.03 > t), F = q.foot[f], sole = (x: number): V3 => world(q, [0, 1, 2].map((j) => F.p[j] + F.r[0][j] * x - F.r[1][j] * BODY.ankle) as V3); return { c, p: sole(-BODY.heel), a: sole(BODY.ball) }; });
    if (foot.length) for (const f of [0, 1]) if (now[f].c && now[f].c === foot[f].c) { const v = Math.min(off(now[f].p, foot[f].p), off(now[f].a, foot[f].a)) / dt; if (v > says.slide) (says.slide = v), (says.slid = `foot ${"RL"[f]} at ${t.toFixed(2)}`); const c = now[f].c as { y: number }, low = Math.min(now[f].p[1], now[f].a[1]) - c.y; if (low < says.sink) (says.sink = low), (says.sunk = `foot ${"RL"[f]} at ${t.toFixed(2)}`); }
    // (how far it is moved in the middle of its standing)
    for (const f of [0, 1]) { const c = now[f].c as { on: number; off: number } | undefined; if (!c) continue; const u = (t - c.on) / (Math.min(c.off, 1e6) - c.on); if (u > 0.2 && u < 0.75) { const k = ways.get(c) ?? ways.set(c, now[f].a).get(c)!, d = Math.hypot(now[f].a[0] - k[0], now[f].a[2] - k[2]); if (d > says.skid) (says.skid = d), (says.skids = `foot ${"RL"[f]} at ${t.toFixed(2)}`); } }
    foot = now;
  }
  console.log(`${name}: feet slide ${says.slide.toFixed(2)} m/s (${says.slid}); skids ${(100 * says.skid).toFixed(1)} cm (${says.skids}); hardest pull ${says.pull.toFixed(0)} m/s2 (${says.pulled}); ${(100 * says.sink).toFixed(1)} cm into the ground (${says.sunk})${says.turned ? `; ${says.turned} MOMENTS CHANGED AFTERWARDS` : ""}${says.bad ? `; ${says.bad} NOT A NUMBER` : ""}`);
  return { w, g };
};
/** Stones as on the way through the islands (body metres). */
export const stones = (n = 12, first = 6, wide = 1.25): Gap[] => { const l: Gap[] = []; let s = first, y = 0; for (let i = 0; i < n; i++) { const D = wide + 0.25 * ((i * 7) % 5) / 4, up = [0, 0.15, -0.1, 0.2, -0.25][i % 5], on = 2.3 + ((i * 3) % 4) * 0.4; l.push({ s0: s, s1: s + D, a: { x: 0, y, z: s }, b: { x: 0, y: y + up, z: s + D }, yaw: 0, before: i ? 2.6 : 9, after: on }); s += D + on; y += up; } return l; };
const only = process.argv[2]; if (process.argv[1]?.endsWith("check.ts")) {
  const v = (h: number) => h / Math.sqrt(1.3), start = performance.now();
  for (const [own, seed] of [["r", 3], ["o", 4], ["b", 5]] as const) for (const h of [1.05, 1.5, 3, 6]) run(`${own}, ${h} m/s`, () => v(h), 14, { own, seed });
  for (const [own, seed] of [["r", 3], ["o", 4], ["b", 5]] as const) run(`${own}, stand, walk, run, sprint, walk, stand`, (t) => v(t < 2 ? 0 : t < 8 ? 1.05 : t < 14 ? 3 : t < 20 ? 6 : t < 25 ? 1.05 : 0), 32, { own, seed });
  for (const h of [1.05, 2, 3, 6]) for (const [own, seed] of [["r", 3], ["o", 4], ["b", 5]] as const) run(`${own}, stones at ${h}`, () => v(h), h < 2 ? 60 : 25, { gaps: stones(), own, seed });
  for (const h of [1.05, 3, 6]) {
    for (const [n, k] of [["uphill, 1 in 3", 0.33], ["downhill, 1 in 3", -0.33]] as const) run(`${n}, at ${h}`, () => v(h), 10, { land: (_, z) => k * Math.max(0, z) });
    run(`up steps, at ${h}`, () => v(h), 10, { land: (_, z) => 0.13 * Math.floor(Math.max(0, z) / 0.3) }), run(`down steps, at ${h}`, () => v(h), 10, { land: (_, z) => -0.13 * Math.floor(Math.max(0, z) / 0.3) });
    run(`rough ground, at ${h}`, () => v(h), 10, { land: (x, z) => 0.12 * Math.sin(z * 2.3) + 0.06 * Math.sin(z * 6.1 + x) });
    run(`round a bend, at ${h}`, () => v(h), 10, { land: () => 0, way: (s) => (s < 3 ? [0, s] : [4 - 4 * Math.cos((s - 3) / 4), 3 + 4 * Math.sin((s - 3) / 4)]) });
  }
  console.log(((performance.now() - start) / 1000).toFixed(1), "s");
}

// Plays scenes by arithmetic on level ground, a road beside it, and says what would be seen as a jump: npx tsx painted/wild/scenes/try.ts [name] [seeds]
// JUMP: a body that is further on after 1/60 s than its pace says (or 4 cm and its pace); TURN: faster than 400 degrees a second; SNAP: a limb's clip, or how much of it, all at once. NEAR: two bodies nearer than `least` (m, middle to middle: those that push each other are 4 m apart). ROAD: on the road.
// CHANGED: the same moment asked again a second later has another answer. And when `begin` is said only after a long wait, and never.
import { SCENES } from "./index";
import { hash2 } from "../../../vista/common";
import { TABLE } from "../../poses";
import type { Moment } from "../../herd";
import type { Place, Planned } from "../kinds";
declare const process: { argv: string[]; exit(n: number): never };
const names = process.argv[2] ? [process.argv[2]] : Object.keys(SCENES), seeds = Number(process.argv[3] ?? 12), H = 1 / 60;
const GAIT: Record<string, [number, number, number, number, number, number]> = { stag: [1.15, 1.25, 3.6, 0.5, 1.45, 1.31], hind: [1.035, 1.25, 3.24, 0.5, 1.4, 1.15] },
  place: Place = { height: () => 0, deep: () => 0, free: (x) => Math.abs(x) > 2, road: (x) => Math.abs(x), gaits: (k) => { const [a, b, c, d, size, front] = GAIT[k] ?? [1.1, 1.2, 3.2, 0.5, 1.4, 1.2]; return { walk: { stride: a, seconds: b }, run: { stride: c, seconds: d }, size, front }; } };
let bad = 0;
const parts = (m: Moment) => { const w = new Map<number, [number, number]>(), g = m.to?.[2] ?? 0; w.set(m.clip, [m.u, 1 - g]); if (m.to) w.set(m.to[0], [m.to[1], g]); return w; };
for (const name of names) for (let seed = 1; seed <= seeds; seed++) {
  const scene = SCENES[name], R = (i: number) => hash2(seed, i, 61), cast = scene.cast[seed % scene.cast.length].map(([k, a, b]): [string, number] => [k, a + Math.floor((b - a + 0.99) * R(k.length))]),
    p: Planned = { scene: name, size: scene.size, s: 0, x: 20 + 15 * R(1), z: 0, face: 6.283 * R(2), side: 1, cast, ends: "", seed, seen: [-200, 100], worth: 1 }, ok = scene.needs(p, place), wait = [3, 25, 70, 1e9][seed % 4], play = scene.make(p, place, 100), said = new Set<string>(), L: string[] = [];
  const say = (k: string, t: string) => { if (!said.has(k)) said.add(k), L.push(`${k} ${t}`); };
  const was: Moment[] = [], old: { t: number; m: Moment[] }[] = []; let least = 9e9, over = 0, fast = 0;
  for (let t = 100; t < 100 + (wait > 999 ? 90 : wait) + 60; t += H) {
    if (t >= 100 + wait) play.begin(t);
    play.live(t);
    const now = play.animals.map((a) => a.at(t)), s = (t - 100 - wait).toFixed(2);
    if (!over && play.done(t) >= 1) over = t - 100 - wait;
    now.forEach((m, i) => {
      const a = was[i], k = `${play.animals[i].kind} ${i}`;
      if (![m.x, m.z, m.dx, m.dz, m.u].every(Number.isFinite)) say(`NONE ${k}`, `at ${s}`);
      if (Math.abs(m.x) < 2) say(`ROAD ${k}`, `at ${s}`);
      fast = Math.max(fast, m.v);
      if (a) {
        const d = Math.hypot(m.x - a.x, m.z - a.z), turn = Math.abs(Math.atan2(a.dx * m.dz - a.dz * m.dx, a.dx * m.dx + a.dz * m.dz)) / H * 57.3, A = parts(a), B = parts(m);
        if (d > 0.04 + 1.15 * Math.max(a.v, m.v) * H) say(`JUMP ${k}`, `${d.toFixed(2)} m at ${s}`);
        if (turn > 400) say(`TURN ${k}`, `${turn.toFixed(0)} at ${s}`);
        for (const c of new Set([...A.keys(), ...B.keys()])) { const [u0, g0] = A.get(c) ?? [B.get(c)![0], 0], [u1, g1] = B.get(c) ?? [A.get(c)![0], 0], du = TABLE[c].loop ? Math.abs(((u1 - u0 + 1.5) % 1) - 0.5) : Math.abs(u1 - u0); if (Math.abs(g1 - g0) > 0.12 || du * Math.min(g0, g1) > 0.09) say(`SNAP ${k}`, `clip ${c}: ${u0.toFixed(2)} by ${g0.toFixed(2)} to ${u1.toFixed(2)} by ${g1.toFixed(2)} at ${s}`); }
      }
      was[i] = m;
      for (let j = 0; j < i; j++) { const d = Math.hypot(now[j].x - m.x, now[j].z - m.z); least = Math.min(least, d); if (d < 2.4) say(`NEAR ${k} and ${j}`, `${d.toFixed(2)} at ${s}`); }
    });
    if (Math.round(t * 60) % 30 === 0) { for (const o of old) if (t - o.t > 1 && t - o.t < 30) o.m.forEach((m, i) => { const q = play.animals[i].at(o.t); if (Math.hypot(q.x - m.x, q.z - m.z) > 1e-3 || Math.abs(q.u - m.u) > 1e-3) say(`CHANGED ${i}`, `at ${s}`); }); if (old.length < 200) old.push({ t, m: now }); }
  }
  if (L.length) bad++;
  console.log(`${L.length ? "BAD" : "ok "} ${name} ${seed}: good for it ${ok.toFixed(2)}, ${play.animals.length} of ${cast.reduce((a, [, n]) => a + n, 0)}, begun after ${wait > 999 ? "never" : wait + " s"}, over after ${over.toFixed(1)} s, nearest ${least.toFixed(1)} m, fastest ${fast.toFixed(1)} m/s${L.slice(0, 8).map((l) => "\n    " + l).join("")}`);
}
if (bad) process.exit(1);

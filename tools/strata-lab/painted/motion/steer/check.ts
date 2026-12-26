// Whoever is steered (mover.ts), checked on what is drawn, 60 pictures a second: `npx tsx motion/steer/check.ts [word]`, a second or two. Do the shoe's own corners go into the ground (mm)? Does a standing foot slide? Does any joint turn unevenly: how far is it, at the worst, from a smooth curve through the
// moments around it (degrees; people move at less than some 6 Hz, so nothing of theirs is), and how much does its push change from one picture to the next? And is the knee like that of adults?
// (The checks before asked two points inside of the shoe and how hard joints are pulled, and said "ok" while the owner saw feet in the ground and joints that jump.)
import { ADULT } from "../adult";
import { BODY, type Pose, type V3 } from "../stride";
import { Drawn } from "./drawn";
import { Mover, type Wish } from "./mover";
/** The shoe as it is drawn (bare.ts): its sole from heel to ball, and the toes', against ankle and toe joint. */
export const SOLE = [[-BODY.heel, -BODY.ankle], [-BODY.heel * 0.5, -BODY.ankle], [0.04, -BODY.ankle], [BODY.ball, -BODY.ankle]] as const, TOES = [[0, 0.069 - BODY.ankle], [0.072, 0.069 - BODY.ankle]] as const;
const DEG = 180 / Math.PI, ang = (d: V3) => Math.atan2(-d[0], d[1]) * DEG;
const NAMES = ["thighR", "thighL", "kneeR", "kneeL", "footR", "footL", "armR", "armL", "elbowR", "chest", "hips up (cm)", "hips aside (cm)", "head (cm)"];
const told = (o: Pose) => { const s = Math.sin(o.yaw), c = Math.cos(o.yaw); return [ang(o.thigh[0].r[1]), ang(o.thigh[1].r[1]), o.told.knee[0], o.told.knee[1], o.told.tilt[0], o.told.tilt[1], ang(o.upper[0].r[1]), ang(o.upper[1].r[1]), ang(o.fore[0].r[1]), ang(o.chest.r[1]), (o.at[1] + o.pelvis.p[1]) * 100, (c * o.at[0] - s * o.at[2]) * 100, (o.at[1] + o.head.p[1]) * 100]; };
export function run(name: string, secs: number, wish: (t: number, m: Mover) => Wish, from = 1.5, say = true) {
  const m = new Mover(), shown = new Drawn(m), D = 1 / 60, A: number[][] = [], T: number[] = [], P: Pose[] = [], stood: [number, number, number, boolean][][] = [[], []], ph: number[] = []; let low = 0, lowAt = 0, under = 0, long = 0, longAt = 0, high = 0, highAt = 0;
  for (let t = 0; t < secs; t += D) {
    shown.step(D, wish(t, m)); const o = shown.pose(); T.push(t), P.push(o), A.push(told(o)), ph.push(m.phase); let l = 9;
    for (const f of [0, 1] as const) { const F = o.foot[f], Q = o.toe[f], l0 = l; l = 9; for (const [x, y] of SOLE) l = Math.min(l, o.at[1] + F.p[1] + F.r[0][1] * x + F.r[1][1] * y); for (const [x, y] of TOES) l = Math.min(l, o.at[1] + Q.p[1] + Q.r[0][1] * x + Q.r[1][1] * y);
      if (shown.stood[f] > 0.999 && l > high) (high = l), (highAt = t); l = Math.min(l, l0);
      const s = Math.sin(o.yaw), c = Math.cos(o.yaw), w = (p: V3): [number, number, number] => [o.at[0] + s * p[0] + c * p[2], o.at[1] + p[1], o.at[2] + c * p[0] - s * p[2]], ball = w([0, 1, 2].map((i) => F.p[i] + F.r[0][i] * BODY.ball - F.r[1][i] * BODY.ankle) as V3), heel = w([0, 1, 2].map((i) => F.p[i] - F.r[0][i] * BODY.heel - F.r[1][i] * BODY.ankle) as V3), q = o.told.tilt[f] > 0.5 ? heel : ball; stood[f].push([q[0], q[1], q[2], shown.stood[f] > 0.999 && o.told.tilt[f] <= 0.5]);
      const reach = Math.hypot(...[0, 1, 2].map((i) => shown.stood[f] > 0.999 ? o.foot[f].p[i] - o.thigh[f].p[i] : 0)); if (reach > long) (long = reach), (longAt = t); }
    if (l < low) (low = l), (lowAt = t); if (l < -0.002) under++;
  }
  // from a smooth curve through the moments around it
  const rough = NAMES.map((_, k) => { let w = 0, at = 0, push = 0, pat = 0; for (let i = Math.max(8, Math.floor(from * 60)); i < A.length - 8; i++) { let s = 0, g = 0; for (let j = -5; j <= 5; j++) { const e = Math.exp(-0.5 * (j / 1.5) ** 2); (s += e * A[i + j][k]), (g += e); } const d = Math.abs(A[i][k] - s / g), q = Math.abs(A[i + 1][k] - 3 * A[i][k] + 3 * A[i - 1][k] - A[i - 2][k]); if (d > w) (w = d), (at = T[i]); if (q > push) (push = q), (pat = T[i]); } return { w, at, push, pat }; });
  let slide = 0, slideAt = 0; for (const L of stood) for (let i = 1; i < L.length; i++) if (L[i][3] && L[i - 1][3]) { const d = Math.hypot(L[i][0] - L[i - 1][0], L[i][2] - L[i - 1][2]) * 60; if (d > slide) (slide = d), (slideAt = T[i]); }
  if (say) { const r = rough.map((q, k) => ({ ...q, n: NAMES[k] })), by = [...r].sort((a, b) => b.push - a.push); console.log(`${name}: lowest corner of a shoe ${(1000 * low).toFixed(1)} mm (${lowAt.toFixed(2)} s; ${((100 * under) / A.length).toFixed(1)} % under 2 mm), a standing foot floats ${(1000 * high).toFixed(1)} mm (${highAt.toFixed(2)}), slides ${slide.toFixed(3)} m/s (${slideAt.toFixed(2)}), leg ${((100 * long) / (BODY.thigh + BODY.shin)).toFixed(1)} % (${longAt.toFixed(2)}) | push changes most: ${by.slice(0, 5).map((q) => `${q.n} ${q.push.toFixed(1)} (${q.pat.toFixed(2)})`).join(", ")}`); }
  return { m, A, T, P, ph, rough, low };
}
/** The knee and the thigh over a stride, 20 moments, as `norm.ts` has them. */
export function stride(A: number[][], ph: number[], k: number, from = 180) { const s = Array(20).fill(0), n = Array(20).fill(0); for (let i = from; i < A.length; i++) { const p = (ph[i] % 1) * 20, j = Math.round(p) % 20; if (Math.abs(p - Math.round(p)) < 0.35) (s[j] += A[i][k]), n[j]++; } return s.map((x, i) => (n[i] ? x / n[i] : NaN)); }
if (process.argv[1]?.endsWith("steer/check.ts")) {
  const only = process.argv[2] ?? "", go = (n: string, s: number, w: (t: number, m: Mover) => Wish, f?: number) => n.includes(only) && run(n, s, w, f);
  for (const v of [0.6, 1, 1.3, 1.6, 2.6, 3.4, 4.5, 6]) go(`steady ${v}`, 10, () => ({ v, yaw: 0 }), 4);
  go("set off, walk, stop", 9, (t) => ({ v: t > 1 && t < 5 ? 1.35 : 0, yaw: 0 }), 0.3);
  go("walk, run, sprint, walk, stop", 18, (t) => ({ v: [1.35, 3.4, 6, 1.35, 0][Math.min(4, Math.floor(t / 3.2))], yaw: 0 }), 0.3);
  go("run at once, stop at once", 7, (t) => ({ v: t > 1 && t < 4 ? 3.4 : 0, yaw: 0 }), 0.3);
  go("walk in bends", 12, (t) => ({ v: 1.35, yaw: 1.2 * Math.sin(t * 0.9) }), 1);
  go("run in bends", 12, (t) => ({ v: 3.4, yaw: 1.2 * Math.sin(t * 0.9) }), 1);
  go("turn where they stand", 9, (t) => ({ v: 0, yaw: t > 1 ? (t > 5 ? 0 : 2.6) : 0 }), 0.3);
  go("jump at a walk", 7, (t, m) => { if (Math.abs(t - 3) < 0.01) m.leap(); return { v: 1.35, yaw: 0 }; }, 1.5);
  go("jump at a run", 7, (t, m) => { if (Math.abs(t - 3) < 0.01) m.leap(); return { v: 3.4, yaw: 0 }; }, 1.5);
  go("jump standing", 5, (t, m) => { if (Math.abs(t - 1) < 0.01) m.leap(); return { v: 0, yaw: 0 }; }, 0.3);
  // (up and down a slope a leg is as good as straight once in every stride: a knee that is bent all the time reads as a robot's)
  for (const G of [0.1, 0.25, -0.1, -0.22]) if ("slope".includes(only) || only === "") { const m = new Mover((x, z) => G * z), d = new Drawn(m); let least = 99; for (let t = 0; t < 10; t += 1 / 60) { d.step(1 / 60, { v: 1.2, yaw: 0 }); if (t > 4) least = Math.min(least, d.pose().told.knee[0]); } console.log(`${least < 14 ? "ok  " : "BAD "} slope of ${100 * G} %: a knee bends by ${least.toFixed(0)} degrees at least`); }
  // (gathered for, and with all one has)
  for (const [n, v] of [["walk", 1.35], ["run", 3.4], ["fast run", 4.4], ["stand", 0]] as const) go(`strong jump from a ${n}`, 7, (t, m) => { m.gather = t > 2.6 && t < 3 ? 1 : 0; if (Math.abs(t - 3) < 0.01) m.leap(1); return { v, yaw: 0 }; }, 1.5);
  for (const [v, k] of [[1, "walk"], [1.35, "walk"], [3.4, "run"]] as const) { const r = run("", 12, () => ({ v, yaw: 0 }), 4, false), a = stride(r.A, r.ph, 2), b = stride(r.A, r.ph, 0); console.log(`${v} m/s knee   ${a.map((x) => x.toFixed(0)).join(" ")}\n   adults   ${ADULT[k].knee.join(" ")}\n${v} m/s thigh  ${b.map((x) => x.toFixed(0)).join(" ")}\n   adults   ${ADULT[k].thigh.join(" ")}`); }
}

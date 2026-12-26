// @ts-nocheck (runs in Node, whose types this project does not have)
// Do the three come down on solid ground between the islands: on the stones as they are drawn (../concept/models/painted-isles.ts, `leapstone`), under heel, ball and toes, and at both ends on the land?
// (The owner, 2026-12-26: "the take off and landing spots need a bit of work so they're actually solid ground". We had held their feet against circles; the stones are broken, and reach 0.64 to 1.4 times as far.)
// `npx tsx sums/solid.ts DAY.bin [a pace, m/s]`, a day's file as worlds.mjs makes it; `npx tsx sums/solid.ts table` writes what leapstones.ts knows of the eight anew (after the artist has changed them), and `check` holds it against them.
import { LANDS } from "../../concept/models/painted-lands";
import { onTop } from "../../vista/land";
import { pointAt } from "../../vista/journey";
import { deckMost, onStones } from "../decks";
import { HALF, high, laid, reach } from "../leapstones";
import { BODY } from "../motion/stride";
import { Party } from "../party";
import { ground } from "../../vista/land";
import { openDay } from "./opened";
/** The top of one of the eight: how high it lies at a place of its own, or nothing. */
export function topOf(k) {
  const { positions: P, indices: I } = LANDS.leapstone(k, {}), T = [], small = 0.0035 * (HALF[k] / 1.6) ** 2;
  // (grass and roots are no ground: only what is broad and lies flat)
  for (let t = 0; t < I.length; t += 3) { const [A, B, C] = [0, 1, 2].map((e) => [0, 1, 2].map((x) => P[I[t + e] * 3 + x])), u = B.map((x, i) => x - A[i]), v = C.map((x, i) => x - A[i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n); if (l / 2 > small && Math.abs(n[1]) / l > 0.8 && Math.min(A[1], B[1], C[1]) > -0.2 && Math.max(A[1], B[1], C[1]) < 0.045) T.push([...A, ...B, ...C]); }
  return (x, z) => { let best; for (const q of T) { const d = (q[3] - q[0]) * (q[8] - q[2]) - (q[6] - q[0]) * (q[5] - q[2]); if (Math.abs(d) < 1e-12) continue; const s = ((x - q[0]) * (q[8] - q[2]) - (q[6] - q[0]) * (z - q[2])) / d, t = ((q[3] - q[0]) * (z - q[2]) - (x - q[0]) * (q[5] - q[2])) / d; if (s < -1e-6 || t < -1e-6 || s + t > 1 + 1e-6) continue; const y = q[1] + s * (q[4] - q[1]) + t * (q[7] - q[1]); if (best === undefined || y > best) best = y; } return best; };
}
/** How far one of them (`k`) is level toward an angle, laid as large as it is between the islands (some 3 m from its middle, the large one 5.7): where its turf rolls down over the edge, 6 cm lower than a little farther in, it is no ground to leap from. */
const far = (f, a, k, all = false) => { const big = (k === 3 ? 5.7 : 3) / HALF[k] / 0.92, at = (r) => f(Math.cos(a) * r, Math.sin(a) * r); let r = 0; for (; r < 5; r += 0.01) { const y = at(r + 0.01); if (y === undefined || (!all && y < at(Math.max(0, r - 0.5 / big)) - 0.06 / big)) break; } return r; }, what = process.argv[2];
if (what === "table") {
  for (let k = 0; k < 8; k++) {
    const f = topOf(k), row = (all) => Array.from({ length: 48 }, (_, i) => Math.round(100 * (all ? Math.max : Math.min)(...[-1, 0, 1].map((e) => far(f, ((i + e / 3) / 48) * 2 * Math.PI, k, all))))), H = [];
    for (let j = 0; j < 15; j++) for (let i = 0; i < 15; i++) { let x = ((i - 7) / 7) * 1.25 * HALF[k], z = ((j - 7) / 7) * 1.25 * HALF[k], y, n = 0; while ((y = f(x, z)) === undefined && n++ < 60) (x *= 0.96), (z *= 0.96); H.push(Math.round(1000 * (y ?? 0))); }
    console.log(`  { far: [${row(false).join(", ")}], rim: [${row(true).join(", ")}], high: [${H.join(", ")}] },`);
  }
} else if (what === "check") {
  let bad = 0; for (let k = 0; k < 8; k++) { const f = topOf(k), q = { k, x: 0, z: 0, y: 0, fx: 1, fz: 0, size: 1 }; let less = 0, off = 0; for (let i = 0; i < 90; i++) { const a = (i / 90) * 2 * Math.PI, r = reach(q, Math.cos(a), -Math.sin(a)); less = Math.max(less, r - far(f, a, k)); for (const s of [0.2, 0.5, 0.85]) { const x = Math.cos(a) * r * s, z = Math.sin(a) * r * s, y = f(x, z); off = Math.max(off, y === undefined ? 9 : Math.abs(y - high(q, x, -z))); } } const no = less > 0.06 || off > 0.03; if (no) bad++; console.log(`${no ? "BAD " : "ok  "} stone ${k}: it reaches ${(100 * less).toFixed(0)} cm less than we think at most, and lies ${(100 * off).toFixed(1)} cm higher or lower at most (of its own size)`); } process.exit(bad ? 1 : 0);
} else {
  const DT = 1 / 30, smooth = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }, { road: R } = openDay(what), at = (s) => pointAt(R.way, R.at, Math.max(0, s)), SOLES = [-BODY.heel, 0.04, BODY.ball, BODY.ball + 0.072]; let bad = 0;
  for (const d of (R.decks ?? []).map(onStones).filter((q) => q.stones)) {
    const all = d.stones.all, [ax, az] = all[0], [bx, bz] = all[all.length - 1], long = (bx - ax) ** 2 + (bz - az) ** 2, l = all.map(([x, z, y, r]) => ({ x, z, y, r, s: d.from + (d.to - d.from) * (((x - ax) * (bx - ax) + (z - az) * (bz - az)) / long) })), T = laid(all.slice(1, -1)), tops = T.map((q) => topOf(q.k)), along = (x, z) => ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / Math.sqrt(long), land = (x, z) => onTop(() => ground(x, z)),
      // (the land is drawn from a point every 2 m, straight between)
      drawn = (x, z) => { const i = Math.floor(x / 2), j = Math.floor(z / 2), u = x / 2 - i, v = z / 2 - j, h = (a, b) => land((i + a) * 2, (j + b) * 2); return (h(0, 0) * (1 - u) + h(1, 0) * u) * (1 - v) + (h(0, 1) * (1 - u) + h(1, 1) * u) * v; },
      asked = { narrow: (s) => smooth((Math.max(d.from - s, s - d.to) - 10) / 14), rope: () => 0, stones: (s) => (s > d.from - 40 && s < d.to + 45 ? l : undefined), tread: (x, z) => land(x, z) };
    for (const v of process.argv[3] ? [+process.argv[3]] : [1.15, 3, 6]) {
      const p = new Party(at), seen = new Set(), air = [], edge = [], out = []; let high = 0, n = 0, t = 0;
      for (let us = d.from - 60, u; us < d.to + 40; us += u * DT) {
        u = (us > d.from - 22 && us < d.to ? deckMost(d, v) : v) * p.wait(us, v); t += DT; p.step(t, DT, us, u, 1e9, asked);
        p.all.forEach((o, i) => { for (const c of o.w.contacts.slice(-3)) {
          if (seen.has(c)) continue; seen.add(c); const K = o.size, X = c.x * K, Z = c.z * K, m = along(X, Z); if (m < -8 || m > Math.sqrt(long) + 8) continue; n++;
          for (const [e, q] of SOLES.entries()) {
            const x = X + Math.sin(c.yaw) * q * K, z = Z + Math.cos(c.yaw) * q * K; let y, g; T.forEach((s, j) => { const dx = (x - s.x) / s.size, dz = (z - s.z) / s.size, h = tops[j](dx * s.fx + dz * s.fz, dx * s.fz - dz * s.fx); if (h !== undefined && (y === undefined || s.y + h * s.size > y)) (y = s.y + h * s.size), (g = j); });
            const foot = p.all[i].over?.y(x, z) ?? land(x, z), name = ["heel", "middle", "ball", "toes"][e], who = ["first", "second", "third"][i];
            if (y === undefined) { const h = drawn(x, z); if (Math.abs(h - foot) > 0.2 || (m > 2 && m < Math.sqrt(long) - 2)) air.push(`the ${who}'s ${name} at ${m.toFixed(1)} m${m > 2 && m < Math.sqrt(long) - 2 ? "" : ` (the land lies ${(h - foot).toFixed(2)} m from the foot)`}`); }
            else { const f = Math.abs(y - foot); if (f > high) high = f; const s = T[g], r = Math.hypot(x - s.x, z - s.z); edge.push(reach(s, x - s.x, z - s.z) - r); }
          }
        } });
      }
      const no = air.length > 0 || high > 0.07; if (no) bad++; console.log(`${no ? "BAD " : "ok  "} at ${v} m/s: ${n} footfalls, ${air.length} times a part of a foot with nothing under it${air.length ? `: ${air.slice(0, 6).join("; ")}` : ""}; ${(100 * high).toFixed(0)} cm over or under the stone at most; ${(100 * Math.min(...edge)).toFixed(0)} cm in from the edge at least`);
    }
  }
  process.exit(bad ? 1 : 0);
}

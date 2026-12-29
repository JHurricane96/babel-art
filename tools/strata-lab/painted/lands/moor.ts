// The misty moor, laid out anew each day (score.ts). Its sentence: WIDE AND LOW, AND THINGS LOOM OUT OF THE MIST. What looms, where, on which side and how large is the day's: a castle on its hill, a ring of stones, a tor of granite, a black tarn with an island in it; the
// bog one crosses on planks, the brooks, the rows of stones. Told by the way as in newlands.ts: `s` metres into the land (0 to 5000), `d` metres to its right.
import { fbm, hash2, smooth, vnoise } from "../../vista/common";
import type { Piece } from "../marks";
import { type LandOf, Dice, chosen, timesOf } from "./score";

const LONG = 5000, lerp = (a: number, b: number, t: number) => a + (b - a) * t;
type Hand = 1 | -1;
export interface Moor {
  seed: number; go: number; great: string;
  /** Where one goes on planks: from, to. */
  bogs: [number, number][]; brooks: number[];
  ring?: { s: number; d: number; r: number; n: number; tall: number; way: boolean };
  /** Rows of stones: from, to, one stone every so many metres, on both sides or on one. */
  rows?: { from: number; to: number; every: number; both: boolean; tall: number; off: number };
  castle?: { s: number; d: number; up: number; seed: number };
  /** Granite that has come through, as large as a village. */
  tor?: { s: number; d: number; r: number; up: number; seed: number };
  tarn?: { s: number; d: number; long: number; broad: number; isle: number; seed: number };
  peat: { s: number; d: number }[]; huts: { s: number; d: number; seed: number }[]; stones: { s: number; d: number; seed: number }[]; lone: { s: number; d: number; tall: number }[];
  /** What looms beside the way every two or three hundred metres: a stone or three, a pine by itself or a clump of them bent by the wind, a cairn, a wall that is left of a house, an old field wall that goes along with the way for a while, blocks of granite. Near enough to be
   * large: at 24 to 120 m they were specks on the heath (30 December 2026). */
  looms: { s: number; d: number; kind: "stone" | "three" | "pine" | "cairn" | "wall" | "grove" | "oldwall" | "blocks"; seed: number }[];
  /** How high the heath swells, how far apart; how high the ridge far off. */
  swell: number; wide: number; ridge: number;
}
/** The day's. */
export let MOOR: Moor;
export const MOORWATER = -0.3;
const GREATS = ["castle", "ring", "tarn", "tor"] as const;
function lay(seed: number, go: number): Moor {
  const D = new Dice(seed * 31 + 7 + go * 7919), times = timesOf(seed), great = GREATS[times % GREATS.length], hand = (): Hand => (D.chance(0.5) ? 1 : -1);
  // (what else looms: another than the great thing, smaller and somewhere else, and a different one each time that the great one comes round)
  const others = GREATS.filter((k) => k !== great), second = others[(times + Math.floor(times / GREATS.length)) % others.length], room: Record<string, number> = { castle: 560, ring: 420, tarn: 760, tor: 480 };
  // the order: a bog and some small thing first or the other way round, the great thing past the middle, and something quiet to end with
  const bog = D.from(560, 1080), two = D.chance(0.45), first = D.chance(0.5) ? ["bog", "second", "brook"] : D.chance(0.5) ? ["second", "brook", "bog"] : ["brook", "bog", "second"], last = two ? D.pick([["bog2", "lone"], ["brook2", "bog2"]]) : D.pick([["lone", "brook2"], ["brook2", "lone"], ["lone", "hut"]]),
    order = [...first, "great", ...last], bog2 = D.from(300, 480), len: Record<string, number> = { bog, bog2, second: 0.8 * room[second], great: room[great] * 1.15, brook: 170, brook2: 170, lone: 200, hut: 160 }, from = 230, to = LONG - 330, spare = to - from - order.reduce((a, k) => a + len[k], 0), w = order.map(() => 0.25 + D.one()), all = w.reduce((a, b) => a + b, 0), at: Record<string, number> = {};
  let s = from; order.forEach((k, i) => { s += (spare * w[i]) / all * (i ? 1 : 0.6); at[k] = s + len[k] / 2; s += len[k]; });
  const M: Moor = { seed, go, great, bogs: [[at.bog - bog / 2, at.bog + bog / 2]], brooks: [at.brook], peat: [], huts: [], stones: [], lone: [], looms: [], swell: D.from(15, 34), wide: D.from(520, 800), ridge: D.from(50, 125) };
  if (at.bog2) M.bogs.push([at.bog2 - bog2 / 2, at.bog2 + bog2 / 2]); if (at.brook2) M.brooks.push(at.brook2);
  const side = hand();
  for (const [k, big] of [[great, true], [second, false]] as const) {
    const m = big ? at.great : at.second, h = big ? side : (-side as Hand);
    if (k === "castle") M.castle = { s: m, d: h * (big ? D.from(95, 150) : D.from(210, 300)), up: big ? D.from(27, 46) : D.from(20, 30), seed: D.whole(0, 5) };
    else if (k === "ring") { const way = big && D.chance(0.6), r = big ? D.from(17, 25) : D.from(9, 14), n = 2 * D.whole(big ? 5 : 4, big ? 8 : 5); M.ring = { s: m, d: way ? 0 : h * D.from(r + 16, r + 46), r, n, tall: big ? D.from(4.1, 5.5) : D.from(2.8, 3.9), way }; }
    else if (k === "tarn") { const broad = big ? D.from(70, 120) : D.from(40, 60), long = big ? D.from(190, 330) : D.from(90, 150); M.tarn = { s: m, d: h * (broad + D.from(12, 30)), long, broad, isle: D.from(0.3, 0.55) * Math.min(broad, 60), seed: D.whole(0, 5) }; }
    else M.tor = { s: m, d: h * (big ? D.from(64, 105) : D.from(110, 190)), r: big ? D.from(26, 40) : D.from(15, 22), up: big ? D.from(17, 29) : D.from(9, 14), seed: D.whole(1, 9999) };
  }
  // rows of stones lead to the ring, or to nothing any more
  if (D.chance(0.7)) { const to2 = M.ring ? M.ring.s - M.ring.r - 14 : undefined, long = D.from(110, 300), end = to2 ?? at[order[order.indexOf("great") - 1]] + 0.5 * len[order[order.indexOf("great") - 1]] + 40; M.rows = { from: end - long, to: end, every: D.from(17, 30), both: D.chance(0.6), tall: D.from(1.6, 3.1), off: D.from(6.5, 10) }; }
  // people: peat is dug at the end of a bog, somebody lives by a brook, stones with lines cut into them where ways part
  const b = M.bogs[0], ph = hand(); M.peat.push({ s: (D.chance(0.5) ? b[1] - 130 : b[0] + 110) + D.from(-20, 20), d: ph * D.from(19, 26) }); if (D.chance(0.5) && M.bogs[1]) M.peat.push({ s: M.bogs[1][0] + 60, d: -ph * D.from(19, 26) });
  M.huts.push({ s: M.brooks[0] + (D.chance(0.5) ? 1 : -1) * D.from(70, 115), d: hand() * D.from(28, 44), seed: D.whole(0, 3) }); if (at.hut) M.huts.push({ s: at.hut, d: hand() * D.from(24, 60), seed: D.whole(0, 3) });
  for (const q of [D.from(120, 220), D.from(0.4, 0.6) * LONG, LONG - D.from(120, 260)]) M.stones.push({ s: q, d: hand() * D.from(6, 7.4), seed: D.whole(0, 5) });
  if (at.lone) { const n = D.whole(1, 3), h = hand(), d = D.from(14, 60); for (let i = 0; i < n; i++) M.lone.push({ s: at.lone + 14 * i, d: h * (d + 5 * (i % 2)), tall: D.from(3.8, 5.5) }); }
  // (one after another, never a gap for long: what may not stand in one place stands a little further on, or on the other side, and is another kind than the last. Dropped without anything in its place it left up to 1400 m of bare heath, 30 December 2026: sums/bare.ts)
  const FAR: Record<string, [number, number]> = { stone: [9, 20], three: [12, 26], pine: [11, 26], grove: [18, 40], oldwall: [8, 14], blocks: [14, 30], cairn: [8, 12], wall: [16, 32] }, HOLDS: Record<string, number> = { oldwall: 34, blocks: 20, grove: 30 };
  let was = ""; for (let q = 150 + D.from(0, 80), tries = 0; q < LONG - 120; ) {
    const bog = M.bogs.some(([a2, c2]) => q > a2 - 20 && q < c2 + 20), kind = bog ? D.pick(["stone", "three", "pine"] as const) : D.pick(["stone", "three", "pine", "grove", "grove", "oldwall", "blocks", "blocks", "cairn", "wall", "wall"] as const), half = HOLDS[kind] ?? 8, d = hand() * D.from(...FAR[kind]);
    // (not before the great thing, nor in the wet)
    if ((kind === was && kind !== "stone") || [M.castle, M.ring, M.tor, M.tarn].some((o) => o && Math.abs(o.s - q) < (o === M.tarn ? M.tarn!.long + 20 : 90) + half && (o.d === 0 || Math.sign(o.d) === Math.sign(d))) || M.brooks.some((k) => Math.abs(k - q) < 34 + half) || [...M.huts, ...M.peat].some((o) => Math.abs(o.s - q) < 26 + half && Math.sign(o.d) === Math.sign(d)) || (M.rows && q > M.rows.from - half - 10 && q < M.rows.to + half + 10)) { if (++tries % 5 === 0) q += 25; continue; }
    M.looms.push({ s: q, d, kind, seed: D.whole(0, 5) }); was = kind; q += half + D.from(95, 190);
  }
  return M;
}
const near = (s: number, a: number, b: number, by: number) => s > a - by && s < b + by;
function faults(M: Moor): string[] {
  const out: string[] = [], g = M[M.great as "castle"]!.s; if (g < 0.44 * LONG || g > 0.76 * LONG) out.push("the great thing not past the middle");
  const b = M.brooks, r = M.ring, T = M.tarn, C = M.castle, O = M.tor;
  for (const q of b) { if (M.bogs.some(([a, c]) => near(q, a, c, 50))) out.push("a brook in the bog"); if (r && near(q, r.s, r.s, r.r + 60)) out.push("a brook through the ring"); if (T && near(q, T.s - T.long, T.s + T.long, 20)) out.push("a brook in the tarn"); if (C && near(q, C.s, C.s, 130)) out.push("a brook through the castle's hill"); if (O && near(q, O.s, O.s, 1.8 * O.r)) out.push("a brook through the tor"); }
  if (M.rows && (M.bogs.some(([a, c]) => M.rows!.to > a - 10 && M.rows!.from < c + 10) || M.rows.from < 60)) out.push("rows in the bog");
  for (const q of [...M.huts, ...M.stones]) if (M.bogs.some(([a, c]) => near(q.s, a, c, 12)) || b.some((k) => near(q.s, k, k, 30)) || (T && Math.sign(q.d) === Math.sign(T.d) && near(q.s, T.s - T.long, T.s + T.long, 15)) || (r && near(q.s, r.s, r.s, r.r + 12))) out.push("a hut or stone in the wet");
  return out;
}
export const MOORLAND: LandOf<Moor> = { name: "Misty moor", lay, faults };
export function setMoor(seed: number, go?: number): number { if (MOOR?.seed !== seed || (go !== undefined && MOOR.go !== go)) MOOR = go === undefined ? chosen(MOORLAND, seed).score : lay(seed, go); return MOOR.go; }

export const moor = ({ x, z, base, s, d }: { x: number; z: number; base: number; s: number; d: number }): { h: number; level: number } => {
  const M = MOOR, off = Math.abs(d), warp = fbm(x / 170, z / 170, 588, 2) - 0.5, bent = off + 210 * warp * smooth(6, 60, off), along = s + 260 * (fbm(x / 210, z / 210, 589, 2) - 0.5) * smooth(4, 50, off); let wet = 0; for (const [a, b] of M.bogs) wet = Math.max(wet, smooth(a - 150, a + 60, along) * smooth(b + 150, b - 60, along));
  // low swells of heath, a long way from one to the next; a hand's breadth of tussock on them
  const swell = M.swell * smooth(0.44, 0.8, fbm(x / M.wide, z / M.wide, 551, 2)) * smooth(8, 130, bent) * smooth(6, 26, off) + 5 * (fbm(x / 150, z / 150, 552, 2) - 0.42), fine = 0.35 * (vnoise(x / 3.1, z / 3.1, 553) - 0.5);
  let h = 1.4 + Math.max(0, swell) + fine;
  // pools of black water: many in the bog, one here and there elsewhere, all at one height, since they are one water
  const f = 0.64 * vnoise(x / 23, z / 16, 554) + 0.36 * vnoise(x / 7.5, z / 6, 555), pool = lerp(0.33, 0.5, wet), low = lerp(h, 0.45 + fine, wet * smooth(300, 110, bent)); h = low; if (h < 2.6) h = lerp(h, -1.3, smooth(pool, pool - lerp(0.16, 0.07, wet), f) * smooth(2.6, 1.6, h));
  // granite that has come through on the high places: blocks on blocks, as large as houses
  { const C = 540, c0 = Math.floor(x / C), r0 = Math.floor(z / C); for (let c = c0 - 1; c <= c0 + 1; c++) for (let q = r0 - 1; q <= r0 + 1; q++) { if (hash2(c, q, 556) > 0.55) continue; const dx = x - (c + 0.2 + 0.6 * hash2(c, q, 557)) * C, dz = z - (q + 0.2 + 0.6 * hash2(c, q, 558)) * C, o = Math.hypot(dx, dz); if (o > 120 || off < 34) continue; const R = 8 + 8 * hash2(c, q, 559), rag = 5 * (vnoise(x / 5, z / 5, 560) - 0.5), by = smooth(34, 84, off), up = 9 * smooth(110, 10, o) * by; h += up; // (its foot comes to an end before the way does)
      for (const [k, H] of [[1, 3.2], [0.66, 7], [0.36, 10.5]]) if (o + rag < R * k) h = Math.max(h, 1.4 + swell + up + H * by + 0.8 * (vnoise(x / 4, z / 4, 561) - 0.5)); } }
  // the castle's hill: steep on the side one sees, with a flat head 46 m across
  const K = M.castle; if (K && Math.abs(s - K.s) < 180) { const o = Math.hypot(s - K.s, (d - K.d) * 1.1) + 16 * (vnoise(x / 34, z / 34, 562) - 0.5), k = smooth(135, 26, o) * smooth(14, 40, off); const crag = h + (K.up - 5) * k ** 1.3 + 4.5 * smooth(0.15, 0.5, k) * smooth(0.98, 0.7, k) * (Math.floor(3 * vnoise(x / 15, z / 15, 565)) + 1.2 * vnoise(x / 4, z / 4, 566) - 1.4); h = lerp(crag, K.up, smooth(36, 27, o)); }
  // the tor: beds of granite laid on each other, each smaller and pushed aside a little, cracks through them, broken blocks round its foot
  const O = M.tor; if (O && Math.abs(s - O.s) < 5 * O.r) {
    const ds = s - O.s, dd = d - O.d, o = Math.hypot(ds * 0.82, dd), by = smooth(16, 40, off); h += 0.3 * O.up * smooth(3.6 * O.r, 0.7 * O.r, o) * by;
    const foot = h; for (let i = 0; i < 5; i++) { const R = O.r * (1 - 0.17 * i) * (0.86 + 0.28 * hash2(O.seed, i, 567)), cx = 0.22 * O.r * (hash2(O.seed, i, 568) - 0.5) * i, cy = 0.22 * O.r * (hash2(O.seed, i, 569) - 0.5) * i, a = Math.hypot((ds - cx) * 0.82, dd - cy) + 0.16 * O.r * (vnoise(x / 9, z / 9, 570 + i) - 0.5) + 2.2 * (vnoise(x / 3, z / 3, 575 + i) - 0.5); if (a < R + 1) h = Math.max(h, foot + (0.75 * O.up * (i + 1)) / 5 * by * smooth(R + 1, R - 0.6, a) + 0.5 * (vnoise(x / 4, z / 4, 561) - 0.5)); }
    const crack = Math.abs(vnoise(x / 11, z / 11, 580) - 0.5); if (o < O.r * 1.1) h -= 1.9 * smooth(0.035, 0.008, crack) * by * smooth(0, 3, h - foot);
  }
  // the ring stands on a level swell
  const G = M.ring; if (G) { const o = Math.hypot(s - G.s, d - G.d); h = lerp(h, 5.4, smooth(G.r + 45, G.r + 12, o)); }
  // the tarn: black water, wide, its shore low and soft; an island in it
  const T = M.tarn; if (T && Math.abs(s - T.s) < T.long * (1.05 + 62 / T.broad)) { const u = (s - T.s) / T.long, v = (d - T.d) / T.broad, q = (1 - Math.hypot(u, v)) * T.broad + 22 * (fbm(x / 46, z / 46, 582, 2) - 0.5) + 2 * (vnoise(x / 6, z / 6, 583) - 0.5), shore = smooth(-46, -4, q) * smooth(5, 12, off); h = lerp(h, 0.5 + 0.6 * fine, shore); h = lerp(h, -2.4, smooth(-3, 12, q) * smooth(7, 14, off)); const i = Math.hypot(s - T.s - 0.2 * T.long, d - T.d) + 5 * (vnoise(x / 12, z / 12, 584) - 0.5); h = lerp(h, 1.5 + 0.8 * vnoise(x / 9, z / 9, 585), smooth(T.isle + 5, T.isle - 3, i)); }
  // the brooks: they come from the left and go under their bridges
  for (const [i, b] of M.brooks.entries()) { const m = Math.abs(s - b - (18 + 7 * i) * Math.sin(d / (46 - 9 * i) + 2 * i) + (i ? 25 * Math.sin(2) : 0) - 9 * Math.sin(d / 17)); if (m > 40) continue; h = lerp(h, 1.6, smooth(40, 14, m)); h = lerp(h, -1.1, smooth(6.5, 2.6, m)); if (off < 9 && m < 9) return { h: base + h, level: base + MOORWATER }; }
  // far off, a long ridge on both sides
  h += M.ridge * smooth(520, 1500, off) * (0.4 + 0.9 * fbm(x / 900, z / 900, 563, 3));
  const W = lerp(1.6, 0.6, wet) + (G ? 3.8 * smooth(G.r + 126, G.r + 16, Math.abs(s - G.s)) * (G.way ? 1 : smooth(90, 30, Math.abs(G.d) - G.r)) : 0);
  h = lerp(h, W + 0.4 * fine, smooth(lerp(16, 4.6, wet) + 2.6 * (vnoise(x / 3.4, z / 3.4, 564) - 0.5), 1.6, off));
  return { h: base + h, level: base + MOORWATER };
};
/** One thing beside the way (the pass has them too: marks.ts). */
export function loom(p: Moor["looms"][number], day: number): Piece[] {
  const toWay = (d: number) => (d < 0 ? 0 : Math.PI);
  const pine = (p: Moor["looms"][number], i: number, s: number, d: number, h: number): Piece => ({ model: "onetree", seed: (p.seed + i) % 6, params: { kind: "cliff-pine", h }, s, d, to: "out", round: toWay(d) + Math.PI + 0.5 * (hash2(i, p.seed, 595) - 0.5), reach: 0.42 * h });
  return p.kind === "grove" ? Array.from({ length: 5 + (p.seed % 3) }, (_, i): Piece => { const k = Math.sign(p.d); return pine(p, i, p.s + 9 * (i - 2.5) + 5 * hash2(i, p.seed, 588), p.d + k * 13 * hash2(i, p.seed, 589), 7.5 + 4.5 * hash2(i, p.seed, 590)); })
    // (in pieces, some of them gone: the heath goes through between)
    : p.kind === "oldwall" ? Array.from({ length: 11 }, (_, i): Piece => ({ model: "fieldwall", seed: (p.seed + i) % 6, to: "out", s: p.s + 6.1 * (i - 5), d: p.d + Math.sign(p.d) * 2.2 * Math.sin(i / 2.6 + p.seed), round: 0.12 * Math.cos(i / 2.6 + p.seed) })).filter((_, i) => hash2(i, p.seed + day, 591) > 0.24)
    : p.kind === "blocks" ? Array.from({ length: 7 }, (_, i): Piece => { const size = (i < 2 ? 1.2 : 0.8) + 0.7 * hash2(i, p.seed, 594); return { model: `painted-${["outcrop", "erratic", "boulder"][i % 3]}-granite`, seed: (p.seed + i) % 6, s: p.s + 34 * (hash2(i, p.seed, 592) - 0.5), d: p.d + Math.sign(p.d) * 16 * hash2(i, p.seed, 593), round: 2 * i, size, reach: [4.8, 2.7, 1.4][i % 3] * size }; })
    : p.kind === "stone" ? [{ model: "menhir", seed: p.seed, params: { h: 3.8 + 0.5 * p.seed }, s: p.s, d: p.d, round: p.s }] : p.kind === "three" ? [0, 1, 2].map((i): Piece => ({ model: "menhir", seed: (p.seed + i) % 6, params: { h: 2.8 + 1.1 * ((i + p.seed) % 3) }, s: p.s + 3.4 * Math.cos(2.1 * i + p.s), d: p.d + 3.4 * Math.sin(2.1 * i + p.s), round: 2.1 * i }))
    : p.kind === "pine" ? [pine(p, 0, p.s, p.d, 6 + 0.9 * p.seed)] : p.kind === "cairn" ? [{ model: "cairn", seed: p.seed, s: p.s, d: p.d, size: 1.5 }] : [{ model: "ruin", seed: p.seed, s: p.s, d: p.d, to: "out", round: toWay(p.d), size: 0.95 }];
}
/** What stands there (marks.ts). A thing's front looks at the way: `out` is to the right, so it is turned round on that side. */
export function moorMarks(): Piece[][] {
  const M = MOOR, toWay = (d: number) => (d < 0 ? 0 : Math.PI), out: Piece[][] = [], G = M.ring, K = M.castle, T = M.tarn, R = M.rows;
  if (G) out.push([...Array.from({ length: G.n }, (_, i): Piece => { const a = ((i + 0.5) * 6.2832) / G.n; return { model: "menhir", seed: (i * 5 + M.seed) % 6, params: { h: G.tall + ((i * 7) % 5) * 0.22 - 0.4 }, s: G.s + G.r * Math.cos(a), d: G.d + G.r * Math.sin(a), round: a }; }),
    ...(G.way ? [{ model: "trilithon", seed: 1, s: G.s, d: 0.6 * G.r, round: Math.PI / 2 } as Piece, ...(G.r > 20 ? [{ model: "trilithon", seed: 2, s: G.s, d: -0.6 * G.r, round: Math.PI / 2 } as Piece] : [])] : [{ model: "trilithon", seed: 1, s: G.s, d: G.d, round: 0.5 } as Piece])]);
  if (R) { const n = Math.floor((R.to - R.from) / R.every); out.push(Array.from({ length: n * (R.both ? 2 : 1) }, (_, i): Piece => { const k = R.both ? i >> 1 : i, side = R.both && i % 2 ? 1 : -1; return { model: "menhir", seed: (i * 5) % 6, params: { h: R.tall + ((i * 3) % 4) * 0.28 }, s: R.from + R.every * (k + 0.2 * hash2(i, M.seed, 586)), d: side * R.off, round: i }; }).filter((p) => hash2(Math.round(p.s), 3, 587) > 0.12)); }
  if (K) out.push([{ model: "castle", seed: K.seed, s: K.s, d: K.d, to: "out", round: toWay(K.d) }]);
  if (T) out.push([{ model: "ruin", seed: T.seed, s: T.s + 0.2 * T.long, d: T.d, size: 1.25, to: "out", round: toWay(T.d) }, { model: "flatboat", seed: 1, params: { crew: 0 }, s: T.s - 0.35 * T.long, d: T.d - Math.sign(T.d) * 0.62 * T.broad, at: "water", round: 0.7, afloat: true }]);
  if (M.tor) out.push([{ model: "cairn", seed: 2, s: M.tor.s - 1.6 * M.tor.r, d: M.tor.d - Math.sign(M.tor.d) * 0.9 * M.tor.r, size: 1.3 }]);
  for (const p of M.peat) { const k = Math.sign(p.d); out.push([{ model: "painted-peatcut", seed: 0, s: p.s, d: p.d, to: "out", round: k < 0 ? Math.PI : 0 }, { model: "painted-peatcut", seed: 1, s: p.s + 14, d: p.d + 6 * k, round: 0.4 }, { model: "painted-peatcut", seed: 3, s: p.s - 12, d: p.d + 8 * k, round: 0.2 }]); }
  for (const p of M.huts) out.push([{ model: "painted-moorhut", seed: p.seed, s: p.s, d: p.d, to: "out", round: toWay(p.d) + 0.2 }, { model: "painted-peatcut", seed: 1, s: p.s + 18, d: p.d + 6 * Math.sign(p.d), round: 1.2 }]);
  for (const p of M.stones) out.push([{ model: "painted-waystone", seed: p.seed % 3, s: p.s, d: p.d, to: "out", round: toWay(p.d) }]);
  for (const p of M.lone) out.push([{ model: "menhir", seed: Math.round(p.s) % 6, params: { h: p.tall }, s: p.s, d: p.d, round: p.s }]);
  // (the wind has bent them all to one side, 7 to 21 m out: away from the way, always. Turned by chance some leaned over it, and the camera went through one; `party`, 30 December 2026)
  for (const p of M.looms) out.push(loom(p, M.seed));
  return out;
}

// (never without one, so that whoever asks on a day without this land gets an answer and not an error)
setMoor(20261228);

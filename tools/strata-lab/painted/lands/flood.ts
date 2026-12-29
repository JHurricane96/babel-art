// The flooded forest, laid out anew each day (score.ts). Its sentence: A FOREST THAT STANDS IN WATER, CROSSED ON A NARROW BANK. Where it opens into a lake and on which side, where people live on stilts, where a stair or two drowned, where the trees close over the way: all that is the day's. The meadow that drowns
// at both its ends stays (the owner chose it from three, 26 December 2026), with other giants in it. Told by the way as in newlands.ts: `s` metres into the land (0 to 5000), `d` metres to its right.
import { fbm, hash2, smooth, vnoise } from "../../vista/common";
import type { Piece } from "../marks";
import { type LandOf, Dice, chosen, timesOf } from "./score";

const LONG = 5000, lerp = (a: number, b: number, t: number) => a + (b - a) * t;
type Hand = 1 | -1;
interface P4 { x: number; z: number; s: number; d: number }
export interface Flood {
  seed: number; go: number; great: string;
  /** Where it opens: from, to; on which side; how far off its middle lies and how broad it is (half). */
  lake: [number, number]; side: Hand; far: number; broad: number;
  /** The village on stilts by the lake: metres in, metres to the right, how long it is (half). */
  village: [number, number, number];
  /** The drowned stairs: one, or two that face each other across the way. */
  stairs: { s: number; d: number; seed: number; size: number }[];
  /** Stretches where the trees close over the way. */
  over: [number, number][];
  shrine: { s: number; d: number }; lotus: { s: number; d: number; n: number; work: boolean }[]; gardens: { s: number; n: number }[];
  /** How often a channel crosses the bank one walks on. */
  channel: number;
  /** Single giants in the drowned meadow, at either end: metres in from there, metres to the side. */
  giants: [number, number][][];
  /** How much of the wood is open water, how much mud comes out of it (shares, added to the thresholds). */
  open: number; mud: number;
}
export let FLOOD: Flood;
const GREATS = ["stair", "village", "gate"] as const, apart = (a: number, b: number, c: number, d: number, by: number) => a > d + by || c > b + by;
function lay(seed: number, go: number): Flood {
  const D = new Dice(seed * 37 + 11 + go * 7907), times = timesOf(seed), great = GREATS[times % GREATS.length], hand = (): Hand => (D.chance(0.5) ? 1 : -1), side = hand();
  // the great thing past the middle: the lake with its village, or the stair; the other before it, or behind
  const long = great === "village" ? D.from(950, 1350) : D.from(600, 980), g = D.from(2650, 3500), other = D.chance(0.7) ? D.from(1350, 1950) : D.from(3750, 3900), [L, S] = great === "village" ? [g, other] : [other > 3700 ? D.from(3300, 3500) : other + 80, other > 3700 ? D.from(1750, 2300) : g + D.from(0, 250)],
    lake: [number, number] = [L - long / 2, L + long / 2], half = great === "village" ? D.from(72, 100) : D.from(40, 66), vs = L + D.from(-0.22, 0.22) * long, sh = hand(), sd = D.from(62, 92);
  const stairs = [{ s: S, d: sh * sd, seed: D.whole(0, 5), size: great === "stair" ? D.from(1.05, 1.3) : 1 }]; if (great === "gate") stairs.push({ s: S + D.from(-14, 14), d: -sh * D.from(60, 78), seed: D.whole(0, 5), size: D.from(0.85, 1.1) });
  const F: Flood = { seed, go, great, lake, side, far: D.from(185, 245), broad: D.from(165, 235), village: [vs, side * 44, half], stairs, over: [], shrine: { s: 0, d: 0 }, lotus: [], gardens: [], channel: D.from(190, 370), giants: [], open: D.from(-0.07, 0.07), mud: D.from(-0.07, 0.05) };
  const taken: [number, number][] = [lake, ...stairs.map((q): [number, number] => [q.s - 100, q.s + 100])], free = (a: number, b: number, by: number) => taken.every(([c, d]) => apart(a, b, c, d, by));
  for (let k = 0; k < 30 && F.over.length < (great === "village" ? 2 : 1 + (seed % 2)); k++) { const l = D.from(360, 780), a = D.from(860, LONG - 860 - l); if (free(a, a + l, 60)) F.over.push([a, a + l]), taken.push([a, a + l]); }
  for (let k = 0; k < 40 && !F.shrine.s; k++) { const s = D.from(980, LONG - 980); if (free(s - 20, s + 20, 10)) (F.shrine = { s, d: hand() * D.from(22, 34) }), taken.push([s - 30, s + 30]); }
  for (let k = 0; k < D.whole(1, 3); k++) F.gardens.push({ s: vs + (D.chance(0.5) ? 1 : -1) * (half + D.from(35, 80) + 60 * (k >> 1)), n: D.whole(3, 7) });
  F.lotus.push({ s: stairs[0].s + D.from(-20, 6), d: Math.sign(stairs[0].d) * D.from(22, 27), n: 3, work: D.chance(0.6) }); for (let k = 0; k < D.whole(1, 3); k++) F.lotus.push({ s: D.from(900, LONG - 900), d: hand() * D.from(20, 30), n: D.whole(1, 4), work: D.chance(0.25) });
  for (const e of [0, 1]) { const l: [number, number][] = []; for (let k = 0; k < 300 && l.length < 19 + e * 2 + (seed % 4); k++) { const u = D.from(-640, 770), d = hand() * (30 + 150 * D.one() ** 1.8); if (l.every(([a, b]) => Math.hypot(a - u, b - d) > 62)) l.push([u, d]); } F.giants.push(l); }
  return F;
}
function faults(F: Flood): string[] {
  const out: string[] = []; for (const q of F.stairs) if (!apart(q.s - 110, q.s + 110, F.lake[0], F.lake[1], 40)) out.push("a stair in the lake");
  if (F.lake[0] < 860 || F.lake[1] > LONG - 860) out.push("the lake too near an end"); if (F.stairs.some((q) => q.s < 1050 || q.s > LONG - 1000)) out.push("a stair too near an end"); if (!F.shrine.s) out.push("no room for the shrine"); if (!F.over.length) out.push("nowhere under the trees");
  if (F.village[0] - F.village[2] < F.lake[0] + 50 || F.village[0] + F.village[2] > F.lake[1] - 50) out.push("the village not by the lake");
  return out;
}
export const FLOODLAND: LandOf<Flood> = { name: "Flooded forest", lay, faults };
export function setFlood(seed: number, go?: number): number { if (FLOOD?.seed !== seed || (go !== undefined && FLOOD.go !== go)) FLOOD = go === undefined ? chosen(FLOODLAND, seed).score : lay(seed, go); return FLOOD.go; }

/** How thick the wood stands at a place (0 to 1): it leaves the lake open, and lanes of water between its stands. */
export const floodWood = (p: P4) => {
  const F = FLOOD, o = Math.min(p.s - F.lake[0], F.lake[1] - p.s) + 90 * (vnoise(p.d / 130, 1.5, 571) - 0.5), lake = smooth(0, 60, o) * smooth(F.broad + 60, F.broad, Math.abs(p.d * F.side - F.far) + 60 * (vnoise(p.s / 120, 2.5, 572) - 0.5));
  // (and a drowned stair stands free, with open water from the way to it; nor does a tree stand among the huts, or between them and the way: they were hidden behind three)
  let by = 1; for (const q of F.stairs) { const h = Math.sign(q.d), d = p.d * h, D = Math.abs(q.d), o2 = Math.hypot(p.s - q.s, d - D); if (o2 < 130) by *= smooth(44, 86, o2) * (d > -4 && d < D ? smooth(26, 52, Math.abs(p.s - q.s + 0.5 * (d - D))) : 1); }
  const [vs, vd, half] = F.village, d = p.d * F.side, open = smooth(half + 14, half + 48, Math.hypot(p.s - vs, (p.d - vd) * 1.1)) * (d > -4 && d < Math.abs(vd) ? smooth(half + 36, half + 76, Math.abs(p.s - vs)) : 1);
  return by * open * (1 - lake) * smooth(0.36 + F.open, 0.5 + F.open, 0.6 * vnoise(p.x / 120, p.z / 120, 573) + 0.4 * vnoise(p.x / 38, p.z / 38, 574));
};
/** Metres in from the nearer of its two ends. (Ponds between the grass, then more and more water, single giants far apart in it, and the wood only behind them.) */
export const floodIn = (s: number) => Math.min(s, LONG - s);
/** Whether its half-grown trees may stand there: not before the wood itself begins. */
export const floodYoung = (s: number) => floodIn(s) > 760;
/** How much the trees close over the way there (0 to 1). */
export const floodOver = (s: number) => { let k = 0; for (const [a, b] of FLOOD.over) k = Math.max(k, smooth(a, a + 70, s) * smooth(b, b - 80, s)); return k; };
/** Where a tree of it may stand (0 to 1): in stands some twenty to forty metres across, each of a few trees, with open water between them. (Its floor and its mud lie as if the wood were everywhere: `floodWood`. A tree every 12 m
 * all over was too dense for the owner, looked the same everywhere, and made the page slow: 2026-12-25.) */
export const floodStands = (p: P4) => {
  const C = 64, c = Math.floor(p.x / C), r = Math.floor(p.z / C); let best = 0;
  for (let i = c - 1; i <= c + 1; i++) for (let j = r - 1; j <= r + 1; j++) { const thick = smooth(0.3, 0.68, vnoise(i / 4.2, j / 4.2, 586)); /* (thick stretches some 250 m long, and open ones where a few stand by themselves) */ if (hash2(i, j, 581) > 0.36 + 0.6 * thick) continue; const R = 7 + (8 + 20 * thick) * hash2(i, j, 582) ** 1.3, q = Math.hypot(p.x - (i + 0.2 + 0.6 * hash2(i, j, 583)) * C, p.z - (j + 0.2 + 0.6 * hash2(i, j, 584)) * C) + 5 * (vnoise(p.x / 14, p.z / 14, 585) - 0.5); best = Math.max(best, smooth(R + 2, R - 2, q)); }
  // (and for a stretch they come close on both sides, so that one goes under them)
  const off = Math.abs(p.d), over = off < 24 ? floodOver(p.s) * smooth(9, 11, off) * smooth(24, 19, off) : 0;
  best = best > 0 ? best * smooth(0.12, 0.3, floodWood(p)) : 0;
  // (and none beyond its two ends, where the land is dry)
  const u = floodIn(p.s); best *= smooth(720, 920, u); if (u < 800) for (const [gu, gd] of FLOOD.giants[p.s < LONG / 2 ? 0 : 1]) best = Math.max(best, smooth(9.5, 6.5, Math.hypot(u - gu, p.d - gd)));
  return Math.max(best, over * (vnoise(p.s / 38, p.d > 0 ? 3.5 : 7.5, 588) > 0.36 ? 0.9 : 0));
};
/** Where planks lead over a channel, by its number: metres in. */
export const floodPlanks = (k: number) => (k + 0.3 + 0.4 * hash2(k, FLOOD.seed % 977, 575)) * FLOOD.channel;
export const flood = ({ x, z, base, s, d }: { x: number; z: number; base: number; s: number; d: number }): { h: number; level: number } => {
  const F = FLOOD, off = Math.abs(d), wood = floodWood({ x, z, s, d });
  // a floor of sand and leaves a man's height under the water, deeper where nothing grows; banks of mud that just come out
  let h = -3.4 + 1.5 * wood + 1.1 * (fbm(x / 60, z / 60, 576, 2) - 0.5); const bank = 0.6 * vnoise(x / 90, z / 90, 577) + 0.4 * vnoise(x / 27, z / 27, 578); h = lerp(h, 0.35 + 0.3 * vnoise(x / 6, z / 6, 579), smooth(0.66 + F.mud, 0.74 + F.mud, bank) * smooth(0.2, 0.5, wood));
  // a drowned stair is built (the artist's `drownedstair`): the floor lies level and low under it
  for (const q of F.stairs) h = lerp(h, -2.6, smooth(38 * q.size, 31 * q.size, Math.hypot(s - q.s, d - q.d)));
  const u = floodIn(s);
  {
    // (ponds from the very first metres on, some of them right beside the way: without them it was half a kilometre of lawn before the first water)
    const t = smooth(-120, 780, u + 130 * (vnoise(d / 190, 3.5, 591) - 0.5)), m = lerp(1.7, -2.1, t) + 5.2 * (fbm(x / 64, z / 64, 592, 3) - 0.5), pond = smooth(0.54, 0.68, vnoise(x / 44, z / 44, 594) + 0.1 * (vnoise(x / 11, z / 11, 595) - 0.5)) * smooth(-10, 70, u);
    h = lerp(lerp(m, Math.min(m, -1.1), pond), h, smooth(700, 960, u));
  }
  // the bank one walks on, three to eight metres wide, its edges eaten away; a channel through it now and then
  const k = Math.floor(s / F.channel), sway = 5 * Math.sin(d / 21), m = Math.min(Math.abs(s - floodPlanks(k - 1) - sway), Math.abs(s - floodPlanks(k) - sway), Math.abs(s - floodPlanks(k + 1) - sway)), W = 0.5 + 0.16 * (vnoise(x / 4, z / 4, 580) - 0.5);
  // (it goes down into the water as a flat beach, and only then to the bottom: broken off steeply, its edge was a row of black holes)
  const out = off + 3.4 * (vnoise(x / 9, z / 9, 581) - 0.5) + 1.2 * (vnoise(x / 3, z / 3, 582) - 0.5);
  h = Math.max(h, lerp(-0.85, W, smooth(8.2, 2.2, out)) - 2.4 * smooth(7.2, 14, out)); h = lerp(h, Math.min(h, -1.7), smooth(7.5, 4, m) * smooth(420, 520, u));
  return { h: base + h, level: base };
};
/** What stands there (marks.ts): turned to the way on whichever side it is. */
export function floodMarks(): Piece[][] {
  const F = FLOOD, R = (k: number) => hash2(F.seed, k, 589), out: Piece[][] = [], to = (d: number) => (d < 0 ? 0 : Math.PI), k = F.side, [vs, , half] = F.village, any = (n: number, i: number) => Math.floor(n * 0.999 * R(i));
  for (const q of F.stairs) out.push([{ model: "drownedstair", seed: q.seed, size: q.size, s: q.s, d: q.d, to: "out", round: to(q.d), at: "water" }]);
  // the village: a row of houses toward the way, more behind them, all with their doors more or less to the way; nets and traps before them, lights for the evening, boats
  const hut = (s: number, d: number, i: number): Piece => ({ model: "stilthut", seed: any(4, 100 + i), s, d: k * d, to: "out", round: to(k) + 0.9 * (R(130 + i) - 0.5), at: "water" }), V: Piece[] = [], front = Math.max(3, Math.round((2 * half) / 25)), back = half > 70 ? Math.round((2 * half) / 34) : 1 + any(3, 90);
  for (let i = 0; i < front; i++) V.push(hut(vs - half + ((i + 0.5) * 2 * half) / front + 5 * (R(10 + i) - 0.5), 37 + 16 * R(30 + i), i)); for (let i = 0; i < back; i++) V.push(hut(vs - 0.8 * half + ((i + 0.5) * 1.6 * half) / back + 8 * (R(50 + i) - 0.5), 82 + 14 * R(70 + i), 20 + i));
  if (F.great === "village") for (let i = 0; i < 3 + any(3, 95); i++) V.push(hut(vs - 0.6 * half + 0.45 * half * i, 116 + 12 * R(80 + i), 40 + i));
  for (let i = 0; i < 1 + any(3, 200); i++) V.push({ model: "polelantern", seed: i, params: { lit: 1 }, s: vs + (i - 0.8) * 0.6 * half, d: k * (26 + 3 * R(210 + i)), at: "water" });
  for (let i = 0; i < 2 + any(3, 220); i++) V.push({ model: "fishtrap", seed: any(6, 230 + i), s: vs + (i % 2 ? 1 : -1) * (half + 14 + 24 * R(240 + i)), d: k * (44 + 10 * R(250 + i)), round: R(260 + i), at: "water" });
  for (let i = 0; i < 2 + any(2, 270); i++) V.push({ model: "flatboat", seed: any(3, 280 + i), s: vs + (R(290 + i) - 0.5) * 1.6 * half, d: k * (29 + 5 * R(300 + i)), at: "water", round: 6 * R(310 + i), afloat: true });
  out.push(V);
  for (let i = 0; i < 2 + any(4, 320); i++) out.push([{ model: "levernet", seed: any(3, 330 + i), params: { up: [0.1, 0.6, 0.9][any(3, 340 + i)] }, s: vs + (i % 2 ? 1 : -1) * (half + 34 + 46 * (i >> 1) + 18 * R(350 + i)), d: k * (30 + 7 * R(360 + i)), to: "out", round: (k < 0 ? Math.PI : 0) + 0.5 * (R(370 + i) - 0.5), at: "water" }]);
  // their gardens float side by side, with lanes between them for a boat
  F.gardens.forEach((g, q) => out.push([...Array.from({ length: g.n }, (_, i): Piece => ({ model: "floatgarden", seed: (i + q) % 6, s: g.s + 5.7 * i, d: k * (38 + 8 * R(380 + q) + 2.6 * (i % 3)), to: "out", round: Math.PI / 2 + 0.05 * (i % 3), at: "water" })), { model: "flatboat", seed: q % 3, s: g.s + 3, d: k * 30, round: 1.6, at: "water", afloat: true }]));
  for (let i = 0; i < 2; i++) out.push([{ model: "flatboat", seed: any(3, 400 + i), s: lerp(F.lake[0] + 60, F.lake[1] - 60, R(410 + i)), d: k * (36 + 40 * R(420 + i)), at: "water", round: 6 * R(430 + i), afloat: true }]);
  // a shrine by itself, half drowned; and lotus, sometimes with those who gather it
  { const { s, d } = F.shrine, h = Math.sign(d); out.push([{ model: "drownedshrine", seed: any(3, 440), s, d, to: "out", round: to(d), at: "water" }, { model: "polelantern", seed: 1, params: { lit: 1 }, s: s - 10, d: d - 6 * h, at: "water" }, { model: "polelantern", seed: 3, params: { lit: 1 }, s: s + 13, d: d - 5 * h, at: "water" }]); }
  // the meadow that drowns, at either end: what belongs to those who live by the water, every hundred and fifty metres or so, near enough to the way to be looked at (there were 900 m of grass with nothing in it, 20261229, 8.9 km; the lands session, 2026-12-29). It begins some 700 m before the land's own first metre, as the country does
  for (const e of [0, 1]) for (let u = -620 + 60 * R(500 + e), i = 0, was = -1, h = R(510 + e) < 0.5 ? -1 : 1; u < 790; u += 105 + 95 * R(520 + 20 * e + i), i++, h = R(600 + 20 * e + i) < 0.75 ? -h : h) {
    const q = 700 + 40 * e + 4 * i, at = (du: number) => (e ? LONG - u - du : u + du), wet = u > 520; let what = any(5, q); if (what === was) what = (what + 1) % 5; /* (no boat and no net where there is no water yet) */ if (u < -60 && (what === 0 || what === 3)) what = was === 2 ? 1 : 2; was = what;
    const d = h * (what === 1 ? 27 + 9 * R(q + 1) : 15 + 8 * R(q + 1)), P: Piece[] = [], lamp = (du: number, x: number, n: number): Piece => ({ model: "polelantern", seed: n % 4, params: { lit: 1 }, s: at(du), d: h * x });
    // a boat that was drawn up, its traps beside it; a hut on stilts for whoever watches the buffalo; lanterns along the way, for the evening; a net on its beam by a pond; a small shrine with a lantern on either side
    if (what === 0) P.push({ model: "flatboat", seed: any(3, q + 2), s: at(0), d, round: 6 * R(q + 3), ...(wet ? { at: "water" as const, afloat: true } : {}) }, { model: "fishtrap", seed: any(6, q + 2), s: at(6), d: d + 3 * h, round: R(q + 3) }, { model: "fishtrap", seed: any(6, q + 3), s: at(9), d: d + h, round: 2 * R(q + 2) });
    else if (what === 1) P.push({ model: "stilthut", seed: any(4, q + 2), s: at(0), d, to: "out", round: to(h) + 0.8 * (R(q + 3) - 0.5) }, lamp(9, Math.abs(d) - 9, i));
    else if (what === 2) for (let n = 0; n < 3 + any(3, q + 2); n++) P.push(lamp(17 * n, 9 + 2.5 * R(q + n), i + n));
    else if (what === 3) P.push({ model: "levernet", seed: any(3, q + 2), params: { up: 0.9 }, s: at(0), d: d + 8 * h, to: "out", round: to(h) + 0.6 * (R(q + 3) - 0.5) }, { model: "fishtrap", seed: any(6, q + 3), s: at(8), d: d + 2 * h, round: R(q + 2) });
    else P.push({ model: "drownedshrine", seed: any(3, q + 2), size: 0.85, s: at(0), d: d + 5 * h, to: "out", round: to(h) }, lamp(-7, Math.abs(d), i), lamp(7, Math.abs(d), i + 1));
    out.push(P);
  }
  F.lotus.forEach((l, q) => out.push([...Array.from({ length: l.n }, (_, i): Piece => ({ model: "lotusbed", seed: (i + 2 * q) % 6, s: l.s + 25 * i, d: l.d + Math.sign(l.d) * (i % 2 ? 10 : 0), at: "water" })), ...(l.work ? [0, 1, 2].slice(0, l.n).map((i): Piece => ({ model: "flatboat", seed: i, s: l.s + 12 + 25 * i, d: l.d + Math.sign(l.d) * [5, 3, 21][i], round: 0.6 + 1.3 * i, at: "water", afloat: true })) : [])]));
  return out;
}

// (never without one, so that whoever asks on a day without this land gets an answer and not an error)
setFlood(20261228);

// The great canyon, laid out anew each day. Its sentence: ONE WALKS AT THE RIM OF A CANYON, GOES DOWN INTO ITS WALL, AND COMES UP AGAIN. All else is the day's: how deep and wide it is, the beds of its walls, the bays of its rim, where one goes
// down and how far, which scenes there are, where and how large (score.ts). The first scenes are the concept session's (its stage/newlands.ts, 2026-12-25), whose fixed numbers have become measures.
// Told by the way, as in newlands.ts: `s` metres into the land (0 to 5000), `d` metres to its right. `u` is metres toward the gorge, whichever side that lies on: on some days the way goes over the gorge on a hanging bridge and comes up in the other
// wall, and from there on the gorge lies on the other hand. Heights are over the rim (0); `CAN` is the day's layout, set when the land is (`setCanyon`), and read at millions of places, so all that can be is worked out once.
import { fbm, hash2, smooth, vnoise } from "../../vista/common";
import { type LandOf, type Scene, Dice, chosen, timesOf } from "./score";

const LONG = 5000, A0 = -1200, EVERY = 5, MANY = 1481;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t, clamp = (t: number) => Math.max(0, Math.min(1, t));
type Line = readonly (readonly [number, number])[];
const line = (P: Line, t: number) => { if (t <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (t < P[i][0]) return lerp(P[i - 1][1], P[i][1], (t - P[i - 1][0]) / (P[i][0] - P[i - 1][0])); return P[P.length - 1][1]; };

/** A long narrow piece of the plain left standing beside the rim: half its thickness, how wide the gap to it is, how far before and after its middle a rope bridge hangs over that. */
export interface Lookout extends Scene { thick: number; gap: number; by: number }
/** The way goes over the inner gorge: half its width at the way. `kind`: on one long bridge; on two, over a pillar of rock that stands in the middle (`pillar`: half as thick as that is, 0: there is none); on one with houses at both its heads. */
export interface Crossing extends Scene { gap: number; kind: "bridge" | "pillar" | "village"; pillar: number }
/** The river goes round a rock as high as the plain: how far out the rock's head lies, how thick it is, how high (over the rim, less than 0), how far off its foot the river runs. */
export interface Bend extends Scene { /** A bare table; one with houses on it; one whose neck has broken into towers. */ kind: "table" | "village" | "towers"; out: number; thick: number; top: number; round: number }
/** A narrow side canyon that runs back from the gorge to the way's edge: half its width there, and how far off the rim lies to both sides of it. */
export interface Side extends Scene { mouth: number; rim: number }
/** The way goes down, or up, between two walls before it comes out over the gorge: from, to. */
export interface Narrows extends Scene { from: number; to: number; wide: number }
/** The floor of the gorge, green: trees along the river, a few houses. */
export interface Green extends Scene { broad: number; houses: number }
/** A dry bed that crosses the way and goes over the edge in a notch, and stones that stand on the plain. */
export interface Stones extends Scene { bed: boolean; stones: { s: number; u: number; seed: number; round: number; size: number }[] }
/** A ledge beside the path in the wall, to rest on: what stands there. */
export interface Rest extends Scene { kind: number; seed: number }
/** A bay in the wall with a spring and gardens on steps. Told from its middle; `k` turns it round along the way (1, -1). */
export interface Spring extends Scene { k: 1 | -1; back: number; top: number; mouth: number; pool: [number, number, number, number]; steps: [number, number][]; house: [number, number]; hut?: [number, number]; palms: [number, number][]; brow: { at: [number, number]; size: [number, number, number]; foot: number }; lit: number; green: number; /** How its water comes down: a broad curtain, two streams, one high thread, a veil in strands. Each sheet: how far along from its middle, how wide. */ fall: "curtain" | "twins" | "thread" | "veil"; sheets: [number, number][] }
/** A town under an overhang in the near wall, through which the way goes. `lived`: or left long ago. */
export interface Town extends Scene { k: 1 | -1; step: number; edge: number; pier: [number, number]; high: number; lived: boolean; gaps: [number, number][]; stairs: number[]; houses: { ds: number; u: number; seed: number; size: number; earth: number; round: number }[] }
/** A long overhang in the far wall with dwellings. */
export interface Cave extends Scene { k: 1 | -1; back: number; upto: number; brow: number; edge: number; floor: number; upper: number; roof: number; clear: number; pier: number; rim: number; lived: boolean; houses: { ds: number; q: number; w: number; h: number; up: number; round?: true }[] }
export interface Bones extends Scene { seed: number }

export interface Canyon {
  seed: number; go: number;
  /** Added to the numbers of all chance that goes by metres along the way. */
  n: number;
  bench: number; river: number; wide: number;
  /** Where it goes down to the bench and comes up again. */
  down: [number, number]; up: [number, number];
  /** How far the rim lies behind the way on the bench; the wall in steps from the rim down: [metres out from it, height]; how far out it reaches. */
  inn: number; steps: Line; foot: number;
  /** How far apart its bays are, how far back the rim goes in them; how deep its gullies are. */
  bays: [number, number, number]; gully: number; winds: [number, number, number, number];
  great: string; first: string; scenes: Scene[];
  lookout?: Lookout; crossing?: Crossing; bend?: Bend; side?: Side; narrows: Narrows[]; green?: Green; stones: Stones[]; rests: Rest[]; spring?: Spring; town?: Town; cave?: Cave; bones?: Bones;
  /** Pieces of the plain left standing in the gorge: metres in, to the right, how large, how high, how much longer than broad and turned how. */
  buttes: { s: number; d: number; r: number; top: number; k: number; long: number; c: number; e: number }[];
  /** Worked out once, every 5 m: how high the way goes, the canyon's left and right edge (m to the right of the way), how much its edges run aslant. */
  T: { way: Float64Array; left: Float64Array; right: Float64Array; aslant: Float64Array };
  run: River;
}
/** The river's line, and how far a place is from it: by squares of 60 m that know the pieces near them. */
const REACH = 190, CELL = 60;
export class River {
  private cells = new Map<number, number[]>();
  constructor(readonly P: [number, number][]) {
    for (let i = 1; i < P.length; i++) { const [a, b] = [P[i - 1], P[i]]; for (let x = Math.floor((Math.min(a[0], b[0]) - REACH) / CELL); x <= Math.floor((Math.max(a[0], b[0]) + REACH) / CELL); x++) for (let y = Math.floor((Math.min(a[1], b[1]) - REACH) / CELL); y <= Math.floor((Math.max(a[1], b[1]) + REACH) / CELL); y++) { const k = x * 1000 + y, l = this.cells.get(k); l ? l.push(i) : this.cells.set(k, [i]); } }
  }
  /** Metres from it; no more than `REACH`. */
  off(s: number, d: number): number {
    const l = this.cells.get(Math.floor(s / CELL) * 1000 + Math.floor(d / CELL)); if (!l) return REACH; let best = REACH * REACH;
    for (const i of l) { const a = this.P[i - 1], b = this.P[i], vx = b[0] - a[0], vy = b[1] - a[1], t = clamp(((s - a[0]) * vx + (d - a[1]) * vy) / (vx * vx + vy * vy || 1)), q = (a[0] + vx * t - s) ** 2 + (a[1] + vy * t - d) ** 2; if (q < best) best = q; }
    return Math.sqrt(best);
  }
}
/** The day's layout. */
export let CAN: Canyon;
const at = (T: Float64Array, s: number) => { const x = Math.max(0, Math.min(MANY - 1.001, (s - A0) / EVERY)), i = Math.floor(x); return T[i] + (T[i + 1] - T[i]) * (x - i); };
/** To which side of the way the gorge lies (1: the right). */
export const handAt = (s: number, C = CAN): 1 | -1 => (C.crossing && s > C.crossing.at ? -1 : 1);
export const canyonWay = (s: number, C = CAN) => at(C.T.way, s);
/** How far off the way the rim we walk on lies, toward the gorge (less than 0: behind us). */
export const rimAt = (s: number, C = CAN) => (handAt(s, C) > 0 ? at(C.T.left, s) : -at(C.T.right, s));
/** And the rim across. */
export const farAt = (s: number, C = CAN) => (handAt(s, C) > 0 ? at(C.T.right, s) : -at(C.T.left, s));

// ---- How a day is laid out ------------------------------------------------------------------------------------------------------------------------------------------------
/** The great things by turns, and what one meets first: neither comes again before four other times. The order is not that of a list: neighbours in it are unlike each other. */
export const GREATS = ["crossing", "town", "bend", "spring", "cave"] as const, FIRSTS = ["stones", "side", "lookout", "stones", "bend", "narrows"] as const;
const KNOTS = (l: [number, number][], every: number): [number, number][] => {
  // (a soft line through some places)
  const out: [number, number][] = [], p = (i: number) => l[Math.max(0, Math.min(l.length - 1, i))];
  for (let i = 0; i + 1 < l.length; i++) { const [a, b, c, e] = [p(i - 1), p(i), p(i + 1), p(i + 2)], n = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / every)); for (let k = 0; k < n; k++) { const t = k / n, q = (j: 0 | 1) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - e[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + e[j]) * t ** 3); out.push([q(0), q(1)]); } }
  out.push(l[l.length - 1]); return out;
};
/** The wall from the rim down to the bench and on to the river: hard beds stand upright, soft ones slope; as many and as thick as the day has them. */
function wall(D: Dice, bench: number, river: number): { steps: [number, number][]; inn: number; foot: number } {
  const beds = (y0: number, y1: number, n: number, x0: number, soft: [number, number]): [number, number][] => {
    const hard = Array.from({ length: n }, () => D.from(0.7, 1.5)), all = hard.reduce((a, b) => a + b, 0) * 1.42, out: [number, number][] = []; let x = x0, y = 0;
    hard.forEach((h) => { x += D.from(4.5, 7); y += h / all; out.push([x, lerp(y0, y1, y)]); x += D.from(...soft); y += (0.42 * h) / all; out.push([x, lerp(y0, y1, y)]); }); out[out.length - 1][1] = y1; return out;
  }, up = beds(0, bench, bench < -112 ? 3 : 2, 0, [11, 19]), x = up[up.length - 1][0], on = x + D.from(44, 54), low = beds(bench - 4, river, D.whole(2, 4), on, [26, 44]);
  return { steps: [[0, 0], ...up, [on, bench - 4], ...low], inn: x + 25, foot: low[low.length - 1][0] };
}
function lay(seed: number, go: number): Canyon {
  const nth = timesOf(seed), D = new Dice(Math.imul(seed % 1e8, 7919) + go * 104729 + 17), great = GREATS[((nth % 5) + 5) % 5], order = ((nth % 6) + 6) % 6;
  let first: string = FIRSTS[order]; if (first === great) first = "stones";
  // ---- how deep, how wide
  const bench = -D.from(great === "town" || great === "spring" ? 98 : 78, 124), river = bench - D.from(150, 235), { steps, inn, foot } = wall(D, bench, river), wide = Math.max(2 * foot + 30, D.from(480, 720)), grade = D.from(0.1, 0.108), slope = -bench / grade;
  // ---- where one goes down and up: so that the great thing comes between half and three quarters of the way
  const turn = (Math.floor(nth / 5) * 0.6180339 + (nth % 5) * 0.37 + D.from(0, 0.12)) % 1, [least, last] = great === "bend" ? [2900, 3720] : great === "crossing" ? [2350, Math.min(3300, LONG - 850 - slope)] : [2400, Math.min(3500, LONG - 640 - slope)], mid = lerp(least, last, turn), scenes: Scene[] = [], add = <T extends Scene>(q: T): T => (scenes.push(q), q);
  let a: number, b: number, c: number, e: number;
  if (great === "bend") { const room = mid - 620 - 2 * slope; a = Math.max(430, D.from(0.45, 0.62) * room); b = a + slope; e = mid - 430; c = Math.max(b + 160, e - slope); if (c + slope > e) e = c + slope; }
  else { const before = great === "crossing" ? 520 : great === "cave" ? D.from(20, 200) : D.from(260, 620), after = great === "crossing" ? 520 : great === "cave" ? D.from(120, 380) : D.from(240, 620); a = Math.max(430, mid - before - slope); b = a + slope; c = Math.min(LONG - 330 - slope, Math.max(mid + after, b + 200)); e = c + slope; }
  const C = { seed, go, n: 1000 * D.whole(1, 9000), bench, river, wide, down: [a, b], up: [c, e], inn, steps, foot, bays: [D.from(380, 760), D.from(8, 20), D.from(8, 70)], gully: D.from(55, 125), winds: [D.from(20, 62), D.from(150, 260), D.from(8, 26), D.from(0, 6.28)], great, first, scenes, narrows: [], stones: [], rests: [], buttes: [] } as unknown as Canyon,
    free = (s: number, half: number, gap = 60) => s - half > 130 && s + half < LONG - 110 && scenes.every((q) => Math.abs(q.at - s) > q.half + half + gap), hand = (s: number): 1 | -1 => (C.crossing && s > C.crossing.at ? -1 : 1),
    /** A place for one of so much room between two metres, or none. */
    room = (from: number, to: number, half: number, gap = 60): number | undefined => { for (let i = 0; i < 24; i++) { const s = D.from(from + half, to - half); if (from + half <= to - half && free(s, half, gap)) return s; } return undefined; };
  /* (each great thing has three kinds that go round, one each time it comes) */ const third = (((Math.floor(nth / 5) + 1) % 3) + 3) % 3, make: Record<string, (s: number) => void> = {
    crossing: (s) => void (C.crossing = add({ name: "crossing", at: s, half: 190, hand: 1, ...((g, kind) => ({ kind, gap: kind === "pillar" ? 70 : g, pillar: kind === "pillar" ? 21 : 0 }))(D.from(21, 29), (["bridge", "pillar", "village"] as const)[third]) })),
    bend: (s) => { const thick = D.from(62, 88); C.bend = add({ name: "bend", at: s, half: 270, hand: hand(s), kind: (["table", "village", "towers"] as const)[great === "bend" ? third : (third + 1) % 3], thick, out: D.from(385, 430), top: -D.from(26, 95), round: thick + D.from(135, 150) }); },
    lookout: (s) => void (C.lookout = add({ name: "lookout", at: s, half: 120, hand: hand(s), thick: D.from(18, 26), gap: D.from(33, 44), by: D.from(38, 60) })),
    side: (s) => void (C.side = add({ name: "side", at: s, half: 170, hand: hand(s), mouth: D.from(28, 46), rim: D.from(40, 56) })),
    stones: (s) => { const n = D.pick([1, 1, 2, 3]); C.stones.push(add({ name: "stones", at: s, half: 60, hand: hand(s), bed: C.stones.filter((q) => q.bed).length < 2 && D.chance(0.6), stones: Array.from({ length: n }, (_, i) => ({ s: s + D.from(-50, 50) + 45 * i, u: -(52 + 34 * i + D.from(0, 60)), seed: D.whole(0, 3) + 4 * D.whole(0, 5), round: D.from(0, 6.28), size: D.from(0.75, 1.35) * (i ? 0.8 : 1) })) })); },
    rest: (s) => void C.rests.push(add({ name: "rest", at: s, half: 30, hand: hand(s), kind: (C.rests.length * 3 + nth) % 7, seed: D.whole(0, 40) })),
    narrows: (s) => { const down = s < (C.down[1] + C.up[0]) / 2, deep = D.from(24, 42), long = deep / grade, from = down ? C.down[0] + 40 : C.up[1] - long, to = down ? C.down[0] + long : C.up[1] - 40; if (long < 180) return; C.narrows.push(add({ name: "narrows", at: (from + to) / 2, half: (to - from) / 2 + 20, hand: hand(s), from, to, wide: D.from(0, 2.5) })); },
    town: (s) => { const half = D.from(68, 98), k = D.chance(0.5) ? 1 : -1; C.town = add({ name: "town", at: s, half, hand: hand(s), k, step: D.from(4.4, 6), edge: 5.6, pier: [-D.from(0.2, 0.42) * half, -14], high: D.from(0.9, 1.12), lived: D.chance(0.72), gaps: [], stairs: [], houses: [] } as Town); },
    spring: (s) => {
      const half = D.from(98, 132), back = -D.from(108, 134), n = D.whole(4, 6), k = D.chance(0.5) ? 1 : -1, up = D.from(3.1, 4.3), top = bench + up * n - 0.6, fall = (["curtain", "thread", "twins", "veil"] as const)[(((Math.floor(nth / 5) + (great === "spring" ? 0 : 2)) % 4) + 4) % 4], mouth = bench + Math.min(-bench - (fall === "thread" ? 32 : 40), fall === "thread" ? D.from(72, 90) : fall === "curtain" ? D.from(38, 50) : D.from(48, 66)), gap = (back + 29 + 17) / (n - 1);
      C.spring = add({ name: "spring", at: s, half, hand: hand(s), k, back, top, mouth, pool: [6, back + 18, D.from(14, 21), D.from(7, 10)], steps: Array.from({ length: n }, (_, i): [number, number] => [-17 + gap * i, bench + up * (i + 1) - 0.6]), house: [0, 0], palms: [], brow: { at: [6, back - 5], size: [D.from(32, 44), 13, 13], foot: mouth + 12 }, lit: D.chance(0.75) ? 0.4 : 0, green: D.from(-0.06, 0.1), fall, sheets: fall === "curtain" ? [[6, 19]] : fall === "twins" ? [[-3, 5.5], [15, 4]] : fall === "thread" ? [[6, 3.6]] : [[-4, 3], [1.5, 4.4], [7, 2.6], [12, 5], [17, 2.4]] } as Spring);
    },
    cave: (s) => { const floor = Math.max(-140, Math.min(-88, bench + D.from(6, 26))), half = great === "cave" ? D.from(118, 150) : D.from(92, 130); C.cave = add({ name: "cave", at: s, half, hand: hand(s), k: D.chance(0.5) ? 1 : -1, back: 30, upto: 50, brow: 67, edge: 82, floor, upper: floor + 6.5, clear: great === "cave" ? D.from(29, 35) : D.from(20, 25), roof: Math.min(-9, floor + (great === "cave" ? 70 : 61)), pier: D.from(0.25, 0.5) * half, rim: 0, lived: great === "cave" || D.chance(0.6), houses: [] } as Cave); },
    bones: (s) => void (C.bones = add({ name: "bones", at: s, half: 60, hand: hand(s), seed: D.whole(0, 5) })),
    green: (s) => void (C.green = add({ name: "green", at: s, half: D.from(200, 330), hand: hand(s), broad: D.from(70, 105), houses: D.whole(2, 5) })),
  };
  make[great](mid);
  // ---- what one meets first, on the rim
  if (first === "narrows") make.narrows(a); else { const half = { stones: 60, side: 170, lookout: 120, bend: 270 }[first]!, s = room(130, Math.max(a - 20, 2 * half + 140), half, 40); if (s !== undefined && s + half < a + 30) make[first](s); else { const q = room(130, a, 60, 40); if (q !== undefined) make.stones(q); } }
  // ---- and what else there is room for: two or three large ones, small ones between; no kind twice
  const has = (k: string) => scenes.some((q) => q.name === k), try1 = (k: string, from: number, to: number, half: number, p: number, gap = 90) => { if (has(k) || !D.chance(p)) return; const s = room(from, to, half, gap); if (s !== undefined) make[k](s); };
  if (!C.narrows.length && D.chance(0.4)) { const s = D.chance(0.5) ? a + 200 : e - 200; if (free(s, 200, 20)) make.narrows(s); }
  // (what lies in the wall itself only where one goes by on the bench; a second one beside the great thing is the smaller for it)
  for (const k of D.chance(0.5) ? ["spring", "town"] : ["town", "spring"]) if (bench < -97 && !(has("spring") && k === "town") && !(has("town") && k === "spring")) try1(k, b + 20, c - 20, k === "town" ? 100 : 135, 0.4);
  try1("bones", b + 20, c - 20, 60, 0.16);
  if (!has("bend") && great !== "cave") try1("cave", a + 260, e - 200, 150, 0.45, 40);
  try1("lookout", 130, a, 120, 0.4), try1("lookout", e + 60, LONG - 110, 120, 0.55);
  try1("side", 130, a, 170, 0.5), try1("side", e + 60, LONG - 110, 170, 0.6);
  if (!has("bend") && !has("crossing")) { const s = D.chance(0.5) ? D.from(a - 250, b) : D.from(c, e + 200); if (!C.cave || Math.abs(C.cave.at - s) > 420) make.green(s); }
  // (nowhere four hundred metres without anything)
  for (let go = 0; go < 12; go++) { const l = scenes.filter((q) => q.name !== "green").map((q) => [q.at - q.half, q.at + q.half]).sort((p, q) => p[0] - q[0]); let from = 60, put = false; for (const [p, q] of [...l, [LONG - 60, LONG]]) { if (p - from > 460) { const s = from + D.from(0.36, 0.64) * Math.min(p - from, 640), rim = s < a - 20 || s > e + 20, k = rim ? "stones" : "rest"; if (free(s, rim ? 60 : 30, 20)) { make[k](s); put = true; break; } } from = Math.max(from, q); } if (!put) break; }
  scenes.sort((p, q) => p.at - q.at);
  tables(C), furnish(C, D);
  return C;
}
/** The lines everything goes by. */
function tables(C: Canyon) {
  const [a, b] = C.down, [c, e] = C.up, W: Line = [[0, 0], [a, 0], [b, C.bench], [c, C.bench], [e, 0], [LONG, 0]], X = C.crossing, wideAt = (s: number) => C.wide + 110 * (vnoise(s / 900, 3.5, 535 + C.n) - 0.5) + (C.bend ? 250 * smooth(640, 300, Math.abs(s - C.bend.at)) : 0) /* (where people live in the far wall it comes near: from half a kilometre off they were specks in a shadow, 29 December 2026) */ - (C.cave ? Math.max(0, C.wide - (C.great === "cave" ? 385 : 450)) * smooth(620, 210, Math.abs(s - C.cave.at)) : 0),
    near = (s: number) => {
      const [every, least, more] = C.bays, t = s / every + 0.3 * (vnoise(s / 700, 1.5, 531 + C.n) - 0.5), k = Math.floor(t), bay = 0.5 - 0.5 * Math.cos((t - k) * 6.2832); let on = 13.5 + (least + more * hash2(k, 1, 532 + C.n)) * bay ** 3;
      // (at 100 to 150 m off, for 600 m and more, one walked over a plain and saw no gorge: 31 December 2026, `sums/gorge.ts`. For the same reason the rim keeps near the way nearly everywhere, and what stands out is short)
      if (C.side) on = lerp(on, C.side.rim, smooth(C.side.half + 70, C.side.half - 70, Math.abs(s - C.side.at)));
      // (between the walls of the narrows the rim keeps off: they end where it comes in)
      const n1 = C.narrows.find((q) => q.from < (b + c) / 2), n2 = C.narrows.find((q) => q.from >= (b + c) / 2), p = n1 ? n1.to - 60 : a, q = n2 ? n2.from + 60 : e;
      // (each only on its own side of the bench: the rim before the way down stood 118 m off all along because of narrows on the way up, one walked there without seeing the gorge, and the road fell down a wall behind the lookout; `steep`, 15 and 30 January 2027)
      const half = (b + c) / 2; if (n1 && s < half) on = lerp(on, 118, smooth(a - 170, a + 10, s)); if (n2 && s > half) on = lerp(on, 118, smooth(e + 170, e - 10, s));
      // (where the bridges hang, and over the river's bend, one stands at the edge, whatever is near)
      for (const q of [C.lookout, C.bend]) if (q) on = lerp(on, 15.5 + 1.5 * vnoise(s / 60, 2.5, 533 + C.n), smooth(q.half + 150, q === C.bend ? 180 : (q as Lookout).by + 50, Math.abs(s - q.at)));
      return lerp(on, -C.inn, smooth(p, p + 420, s) * smooth(q, q - 420, s));
    }, wild = (s: number) => { const l = near(s), w = wideAt(s); if (!X) return [l, l + w]; const t = smooth(X.at - 380, X.at + 380, s); return [lerp(l, -l - w, t), lerp(l + w, -l, t)]; };
  const T = (C.T = { way: new Float64Array(MANY), left: new Float64Array(MANY), right: new Float64Array(MANY), aslant: new Float64Array(MANY) });
  for (let i = 0; i < MANY; i++) { const s = A0 + i * EVERY, [l, r] = wild(s); (T.way[i] = [-20, -10, 0, 10, 20].reduce((q, o) => q + line(W, s + o) / 5, 0)), (T.left[i] = l), (T.right[i] = r); }
  for (let i = 0; i < MANY; i++) { const p = Math.max(0, i - 3), q = Math.min(MANY - 1, i + 3); T.aslant[i] = X ? 1 / Math.hypot(1, ((T.left[q] - T.left[p]) / ((q - p) * EVERY)) * smooth(520, 380, Math.abs(A0 + i * EVERY - X.at))) : 1; }
  // ---- the river: down the middle, winding; round the rock where there is one; straight across where the way goes over it
  const [w1, l1, w2, ph] = C.winds, mid = (s: number) => (at(T.left, s) + at(T.right, s)) / 2, P: [number, number][] = [];
  for (let s = A0; s <= A0 + (MANY - 1) * EVERY; s += 30) { const k = Math.min(X ? smooth(170, 420, Math.abs(s - X.at)) : 1, C.bend ? smooth(480, 700, Math.abs(s - C.bend.at)) : 1); if ((X && Math.abs(s - X.at) < 160) || (C.bend && Math.abs(s - C.bend.at) < 470)) { if (!P.length || P[P.length - 1][0] < s - 45) continue; const B = C.bend; if (X && Math.abs(s - X.at) < 160) { const m = mid(X.at - 160); P.push([X.at - 95, 0.86 * m], [X.at - 44, 105], [X.at - 6, 52], [X.at, 0], [X.at + 6, -52], [X.at + 44, -105], [X.at + 95, -0.86 * m]); s = X.at + 130; } else if (B) { const o = rimAt(B.at, C) + B.out, r = B.round, h = B.hand, m = h * mid(B.at - 470), m2 = h * mid(B.at + 470); P.push([B.at - 395, h * (m + 110)], [B.at - 290, h * (o + 150)], [B.at - r, h * (o + 70)], [B.at - 0.88 * r, h * (o - 0.45 * r)], [B.at - 0.45 * r, h * (o - 0.88 * r)], [B.at, h * (o - r)], [B.at + 0.45 * r, h * (o - 0.88 * r)], [B.at + 0.88 * r, h * (o - 0.45 * r)], [B.at + r, h * (o + 70)], [B.at + 290, h * (o + 150)], [B.at + 395, h * (m2 + 110)]); s = B.at + 440; } continue; } P.push([s, mid(s) + k * (w1 * Math.sin(s / l1 + ph) + w2 * Math.sin(s / 77 + ph))]); }
  C.run = new River(KNOTS(P, 14));
}
/** What stands in the gorge, and the houses, each where there is room. */
function furnish(C: Canyon, D: Dice) {
  const X = C.crossing, many = D.pick([0.25, 0.5, 0.75, 1]), clearOf = (s: number, d: number, r: number) => C.run.off(s, d) > Math.min(REACH - 5, r + 66) && Math.abs(d) > r + 85 && (!C.bend || Math.abs(s - C.bend.at) > 560) && (!C.lookout || Math.hypot(s - C.lookout.at, 0) > 230 + r || Math.abs(d) > 200 + r) && (!X || Math.abs(s - X.at) > 330 + r || Math.abs(d) > 170 + r) && (!C.cave || Math.abs(s - C.cave.at) > C.cave.half + 180) && (!C.green || Math.abs(s - C.green.at) > C.green.half + 60) && C.buttes.every((q) => Math.hypot(q.s - s, q.d - d) > r * 1.3 + q.r * q.long + 60);
  for (let k = -3; k < 18; k++) { if (!D.chance(many)) continue; for (let i = 0; i < 8; i++) { const s = (k + D.one()) * 330, r = 31 + 42 * D.one() ** 2, l = at(C.T.left, s), w = at(C.T.right, s) - l, d = l + D.from(140, w - 140); if (w > 330 && clearOf(s, d, r)) { const a = D.from(0, 3.14); C.buttes.push({ s, d, r, top: -4 - Math.min(70, -0.5 * C.bench) * D.one(), k: k + 0.5, long: D.from(1, 1.9), c: Math.cos(a), e: Math.sin(a) }); break; } } }
  const t = C.town;
  if (t) {
    const h = t.half, dice = () => D.one() - 0.5;
    // (a hoist at two places over the drop, a stair near each end of the step; the street's houses keep clear of the pier and of the stairs' feet)
    t.gaps = [[-0.71 * h, 2.6], [D.from(0.45, 0.66) * h, 2.6]]; t.stairs = [-0.62 * h - 4, D.from(0.06, 0.16) * h];
    const row = (to: number, first: boolean) => { for (let ds = -to + D.from(0, 5); ds <= to; ds += D.from(13.2, 16.5)) { if (Math.abs(ds - t.pier[0]) < 13 || (first && t.stairs.some((a) => ds > a - 5.5 && ds < a + 14.5))) continue; if (!t.lived && D.chance(0.35)) continue; const tower = D.chance(0.16), u = first ? townStep(ds, C) + 11.6 + 0.9 * dice() : townStep(ds, C) - 6.6 + 0.9 * dice(), seed = tower ? -1 : D.whole(0, 4); if (!first && townBack(ds, C) > u - 5.6) continue; t.houses.push({ ds, u, seed, size: tower ? D.from(1.45, 1.8) : D.from(1.05, 1.25), earth: D.whole(0, 3), round: 0.22 * dice() }); } };
    row(0.82 * h, true), row(0.62 * h, false);
  }
  const p = C.spring;
  if (p) {
    const spot = (r: number, near: number, far: number): [number, number] | undefined => { for (let i = 0; i < 60; i++) { const ds = D.from(-0.68, 0.68) * p.half, u = -D.from(-near, -far), E = Math.hypot(ds / p.half, (u + 6) / (p.back + 6)); if (E < 0.76 && Math.abs(ds - springRun(u, C)) > r + 5 && p.steps.every(([q]) => Math.abs(u + 5 * Math.sin(ds / 31) - q) > Math.min(r, 6)) && [p.house, ...(p.hut ? [p.hut] : []), ...p.palms].every((o) => Math.hypot(o[0] - ds, o[1] - u) > r + (o === p.house || o === p.hut ? 7 : 3))) return [ds, u]; } return undefined; };
    p.house = spot(7, -26, -70) ?? [-0.3 * p.half, -46]; p.hut = D.chance(0.6) ? spot(6, -26, -84) : undefined;
    for (let i = D.whole(3, 9); i > 0; i--) { const o = spot(2, -24, 0.85 * p.back); if (o) p.palms.push(o); }
  }
  const v = C.cave;
  if (v) {
    // (so far in that the wall, as its beds lie today, stands 38 m out where the roof comes out of it: else the roof was a box set on the wall, 29 December 2026)
    let out = 0; while (out < C.foot && line(C.steps, out) > v.roof) out++; v.rim = farAt(v.at, C) + 38 - out;
    const row = (q0: number, up: number, tower: number, at0: number) => { for (let ds = -v.half * 0.86 + D.from(0, 8), i = 0; ds < v.half * 0.86; i++) { const round = D.chance(tower), w = round ? 6 : D.from(6, 11), q = q0 + D.from(0, 4), most = 0.86 * ((overhangRoof(ds, at0, C)?.under ?? -1e3) - up), h = Math.min(round ? D.from(10, 16) : D.from(4, 11), most); if (h > 3 && Math.abs(ds - v.pier) > 11 + w / 2 && !D.chance(v.lived ? 0.08 : 0.25)) v.houses.push({ ds, q, w, h, up, ...(round ? { round: true as const } : {}) }); ds += w + D.from(2.5, 6.5); } };
    row(40, v.upper, 0, 38), row(59, v.floor, 0.3, 57);
  }
}
/** What is wrong with a layout. */
function faults(C: Canyon): string[] {
  const out: string[] = [], g = C.scenes.find((q) => q.name === C.great)!, big = C.scenes.filter((q) => !["stones", "green", "rest"].includes(q.name)).length;
  if (!g || g.at < 2350 || g.at > 3900) out.push("the great thing out of its place");
  if (C.down[0] < 400 || C.up[1] > LONG - 300 || C.down[1] > C.up[0]) out.push("no room to go down and up");
  if (big < 3 || big > 6) out.push(`${big} scenes`);
  let from = 60; for (const q of C.scenes.filter((q) => q.name !== "green")) { if (q.at - q.half - from > 640) out.push(`nothing for ${Math.round(q.at - q.half - from)} m`); from = Math.max(from, q.at + q.half); }
  if (!["bend", "cave"].includes(C.great) && (g.at - 0.7 * g.half < C.down[1] - 40 || g.at + 0.7 * g.half > C.up[0] + 40)) out.push("the great thing not on the bench");
  if (C.lookout && [-1, 0, 1].some((k) => rimAt(C.lookout!.at + k * C.lookout!.by, C) > 24)) out.push("the lookout too far from the way");
  if (C.town && C.town.houses.length < 7) out.push("a town of few houses");
  // (where one goes on foot nothing steeper than it was)
  for (let s = 0; s < LONG; s += 10) if (Math.abs(canyonWay(s + 10, C) - canyonWay(s, C)) > 1.12) { out.push("a steep way"); break; }
  return out;
}
export const CANYONLAND: LandOf<Canyon> = { name: "Great canyon", lay, faults };
/** The day's layout, without setting it. */
export const layCanyon = (seed: number) => chosen(CANYONLAND, seed).score;
/** Sets the day's. `go`: which of the tries it was, if it is known (from the day's file). Gives which it is. */
export function setCanyon(seed: number, go?: number): number { if (CAN?.seed !== seed || (go !== undefined && CAN.go !== go)) CAN = go === undefined ? chosen(CANYONLAND, seed).score : lay(seed, go); return CAN.go; }

// ---- The spring: a bay in the wall beside the way, where it is still level. Water breaks out of the wall, falls into a pool, and runs down over some garden steps, under the way, over the edge and to the river -----------------------------------
/** Where the water runs: metres from the bay's middle (along the way, `k` turned), for a place `u` toward the gorge. */
export const springRun = (u: number, C = CAN) => { const p = C.spring!.pool[1]; return 6 + 13 * Math.sin((u - p) / 21) * smooth(p, p + 20, u); };
/** How far inside the bay a place is (m; less than 0: outside, in the rock). */
const bayIn = (p: Spring, n: number, ds: number, u: number, x: number, z: number) => { const E = Math.hypot(ds / p.half, Math.min(0, u + 6) / (p.back + 6)), a = Math.atan2(-u, ds); return (1 - E) * ((p.half - p.back) / 2 - 6) + 15 * (vnoise(a * 2.6 + 3, 1.5, 651 + n) - 0.5) * smooth(-10, -40, u) + 3 * (vnoise(x / 8, z / 8, 652) - 0.5); };
/** The bay: how high it is there and where its water stands. */
function springBay(C: Canyon, p: Spring, s: number, u: number, x: number, z: number, wall: number): { h: number; level: number } | undefined {
  const ds = (s - p.at) * p.k; if (Math.abs(ds) > p.half + 32 || u > 24 || u < p.back - 28) return undefined;
  const m = u > -6 ? (Math.abs(ds) < p.half ? 99 : -99) : bayIn(p, C.n, ds, u, x, z), bend = u + 5 * Math.sin(ds / 31) * smooth(-8, -20, u); let g = C.bench, under = C.bench;
  for (const [q, top] of p.steps) { const k = smooth(q + 2.4, q - 2.4, bend); if (k > 0.5) under = top; g = lerp(g, top, k); }
  // the garden steps lean a hand's breadth toward the water, and rise to rubble at the foot of the wall
  g += 0.25 * (vnoise(x / 9, z / 9, 653) - 0.5) + 5 * smooth(13, 1, m) * vnoise(x / 11, z / 11, 654) * smooth(-14, -26, u);
  // the wall: upright, but for the ledge on which the water comes out
  const [ps, pd, a, b] = p.pool, lip = smooth(17, 11, Math.abs(ds - 6) + 2 * (vnoise(ds / 3, u / 3, 655) - 0.5)) * (u < pd + 24 ? 1 : 0), up = lerp(wall, g, smooth(0, 6, m)), ledge = m < -4 ? lerp(wall, p.mouth, smooth(-14, -9, m)) : lerp(p.mouth, g, smooth(3, 8, m));
  let h = lerp(up, ledge, lip), level = -1e9;
  const q = Math.hypot((ds - ps) / a, (u - pd) / b) + 0.14 * (vnoise(x / 4, z / 4, 656) - 0.5), across = Math.abs(ds - springRun(u, C));
  if (q < 1.35 && u < pd + 14) { h = lerp(h, p.top - 2.2, smooth(1.08, 0.8, q)); level = p.top - 0.35; }
  else if (u > pd && u < 24 && across < 9) {
    // (on the banks themselves lies no water of the land's: drawn from cell to cell it hung there like washing. What runs down them is built, ../canyon.ts, `canyonfalls`)
    const steep = p.steps.some(([q]) => Math.abs(bend - q) < 4.6);
    h -= (steep ? 0.5 : 1.15) * smooth(4.2, 2.4, across); if (across < 5 && !steep) level = under - 0.4;
  }
  return { h, level };
}
/** How green it is at a place (0 to 1; `d`: to the right of the way): the gardens, most of all along the water and round the pool; and the floor of the gorge by the river, where it is broad. */
export function springGreen(s: number, d: number, x: number, z: number): number {
  const C = CAN, p = C.spring, g = C.green; let k = 0;
  if (p) { const ds = (s - p.at) * p.k, u = d * p.hand; if (Math.abs(ds) < p.half + 12 && u < 22 && u > p.back - 8) { const m = u > -6 ? 40 : bayIn(p, C.n, ds, u, x, z), across = Math.abs(ds - springRun(u, C)); k = Math.max(smooth(4, 14, m) * smooth(-13, -19, u) * smooth(0.22, 0.4, vnoise(x / 15, z / 15, 657) + p.green + 0.25 * smooth(60, 10, across)), smooth(11, 4, across) * smooth(22, 14, u) * 0.9); } }
  if (g && Math.abs(s - g.at) < g.half + 40 && Math.abs(d) > 100) { const q = C.run.off(s, d); if (q < g.broad) k = Math.max(k, smooth(g.half + 30, g.half - 60, Math.abs(s - g.at)) * smooth(g.broad, g.broad - 14, q + 12 * (vnoise(x / 22, z / 22, 658) - 0.5)) * smooth(15, 21, q)); }
  return k;
}
/** The water's whole way, from the pool to the river: [metres in, metres toward the gorge, height], every 2 m. Where two of them lie more than a metre apart in height it falls. `land`: how high the land is there. */
export function springWater(land: (s: number, u: number) => number): [number, number, number][] {
  const C = CAN, p = C.spring!, out: [number, number, number][] = []; let h = p.top - 0.35;
  for (let u = p.pool[1] + 8; u < 400; u += 2) { const s = p.at + p.k * (springRun(Math.min(u, 24), C) + 0.06 * Math.max(0, u - 24)); if (C.run.off(s, u * p.hand) < 16) break; h = Math.min(h, land(s, u) + 0.6); out.push([s, u, h]); }
  return out;
}

// ---- The long overhang in the far wall, for dwellings. Seen from the path that goes down in the near wall --------------------------------------------------------------------
const overBend = (v: Cave, n: number, ds: number) => 20 * Math.cos((Math.min(170, Math.abs(ds)) / 170) * 1.5708) + 9 * (vnoise(ds / 45 + 40, 0.5, 667 + n) - 0.5);
/** Where a place in it lies: `ds` metres along from its middle, `q` metres in from the rim across: [metres in, metres from the way toward the gorge]. The wall bends in there, like an open hand. */
export const overhangAt = (ds: number, q: number): [number, number] => { const v = CAN.cave!; return [v.at + v.k * ds, v.rim + overBend(v, CAN.n, ds) - q]; };
/** The roof is no land but a model: a rock that sits on the wall and hangs over the floor; at one place a pier of it comes down to the floor. How high its top and its underside lie at a place, or nothing where there is none. Its ends come down to the floor; its brow is broken, not straight. */
export function overhangRoof(ds: number, q: number, C = CAN): { top: number; under: number } | undefined {
  const v = C.cave!, r = ds / v.half, c = 1 - r ** 2, n = C.n; if (c <= 0) return undefined;
  /* (highest to one side, and parted by a pier of rock: an even bow with a row of houses in it looked like a mouth with teeth) */ const k = Math.sqrt(c) * (0.8 - 0.42 * r) ** 0.7, pier = smooth(11, 6, Math.abs(ds - v.pier) + 4 * (vnoise(q / 7, 3.5, 668 + n) - 0.5)), front = v.brow - 36 * (1 - Math.min(1, k)) + 5 * pier + 8 * (vnoise(ds / 19 + 40, 1.5, 661 + n) - 0.5) + 3 * (vnoise(ds / 5 + 40, 2.5, 662 + n) - 0.5); if (q > front || q < 22) return undefined;
  const u = (q - 22) / (front - 22), under = v.floor - 1 + (1 - pier) * (1 + (6.5 + (v.clear - 6.5) * k) * lerp(1, Math.min(1, k), 0.6) * (0.55 + 0.45 * smooth(0.2, 0.8, u)) * (0.8 + 0.4 * vnoise(ds / 24 + 40, q / 14, 663 + n))), top = v.roof - 5 * smooth(0.12, 0, u) - 22 * smooth(0.55, 1, Math.abs(r)) - 13 * u ** 1.6 + 3 * (vnoise(ds / 21 + 40, q / 9, 664 + n) - 0.5);
  return { top: lerp(Math.max(top, under + 5), under + 3, smooth(0.86, 1, u)), under };
}

// ---- The town in the canyon's own wall, through which the way goes: a hollow under an overhang. The street runs along the drop, a low wall beside it; one row of houses stands on the street, another on a step behind them, and the rock comes out over
// both and over the way ------------------------------------------------------------------------------------------------------------------------------------------------------
const townOpen = (t: Town, ds: number) => Math.min(1, 1.3 * Math.sqrt(Math.max(0, 1 - (ds / t.half) ** 2)));
/** Where its back wall stands, and where the step begins (m to the side of the way). */
export const townBack = (ds: number, C = CAN) => -26 - 17 * townOpen(C.town!, ds) + 5 * (vnoise(ds / 36 + 40, 0.5, 671 + C.n) - 0.5), townStep = (ds: number, C = CAN) => townBack(ds, C) + 16 * smooth(0.5, 0.75, townOpen(C.town!, ds)) + 1.6 * (vnoise(ds / 17 + 40, 1.5, 672 + C.n) - 0.5);
/** How far back into the wall the rock over it begins. */
export const TOWNFROM = -62;
/** Its roof is no land but a model: how high its top and its underside lie at a place, or nothing where there is none. Highest beyond the middle; its brow is broken, and ends some metres out over the way. */
export function townRoof(ds: number, u0: number, C = CAN): { top: number; under: number } | undefined {
  const t = C.town!, n = C.n, c = townOpen(t, ds), front = lerp(-27, 4.5, c ** 1.4) + 7 * (vnoise(ds / 23 + 40, 1.5, 673 + n) - 0.5) + 2.4 * (vnoise(ds / 6 + 40, 2.5, 674 + n) - 0.5), from = TOWNFROM; if (c <= 0 || u0 > front || u0 < from) return undefined;
  const u = (u0 - from) / (front - from), brow = (front - u0) / Math.max(1, front - from), pier = smooth(8.5, 5, Math.abs(ds - t.pier[0]) + 3 * (vnoise(u0 / 6, 3.5, 675 + n) - 0.5)) * smooth(t.pier[1], t.pier[1] - 5, u0),
    under = C.bench + lerp(t.high * lerp(17, 22.5, smooth(-42, -4, u0)) * (0.5 + 0.5 * c) * (0.92 + 0.2 * (ds / t.half)) + 3 * (vnoise(ds / 21 + 40, u0 / 12, 676 + n) - 0.5) + 1.2 * (vnoise(ds / 6 + 40, u0 / 5, 677 + n) - 0.5), -1, pier), /* (the wall itself bulges out over it, bed upon bed: as a slab that lay on the wall it was a table with one leg, from across the gorge) */ wall = line([[-62, 72], [-57, 44], [-32, 27], [-26, 0]], u0), bulge = line([[0, 29], [0.05, 36], [0.2, 41], [0.24, 48], [0.5, 53], [0.55, 60], [0.85, 65], [1, 73]], brow + 0.05 * (vnoise(ds / 13 + 40, 4.5, 678 + n) - 0.5)), top = C.bench + lerp(wall + 1.5, bulge + 9 * (vnoise(ds / 31 + 40, 0.5, 685 + n) - 0.5) * smooth(0.02, 0.3, brow), smooth(0.25, 1, c)) + 2.6 * (vnoise(ds / 11 + 40, u0 / 7, 679 + n) - 0.5);
  return { top: lerp(Math.max(top, under + 5), under + 2.5, smooth(0.94, 1, u)), under };
}

// ---- The land -------------------------------------------------------------------------------------------------------------------------------------------------------------------
/** (Standing stones on the plain are models, not land: the land is told every 16 m from some 300 m on, and there a stone 15 m across was a wedge. What is made of land is 60 m across or lies low.) */
const bedAt = (C: Canyon, s: number, u: number) => { let k = 0; for (const q of C.stones) if (q.bed && Math.abs(s - q.at) < 160) k = Math.max(k, smooth(8.5 + 3 * vnoise(u / 30, q.at, 545), 2.5, Math.abs(s - q.at - 0.35 * u - 15 * Math.sin(u / 41) - 6 * Math.sin(u / 15)))); return k; };
/** What lies on the plain beside the way: ledges of bare rock, a hand to a man high, that run in long bent lines; the dry beds. */
function rimLand(C: Canyon, s: number, u: number, x: number, z: number, /** How much of them there is: none where the way goes over the gorge, for there the plain changes sides. */ much: number) {
  const off = smooth(9, 40, Math.abs(u)); let h = 0;
  if (u < 40 && much > 0) { const f = 5.5 * fbm(x / 170, z / 120, 546, 2) + 0.14 * vnoise(x / 13, z / 13, 547), i = Math.floor(f); h += 2.3 * (i + smooth(0.9, 0.98, f - i) - 2.7) * off * much * smooth(40, 14, u); }
  return h - bedAt(C, s, u) * (0.5 + 1.5 * off);
}
/** The walls of the inner gorge, where the way goes over it, as shares of its depth, by how far in from its edge (shares of its half width); and those of the narrows, by metres. */
const INNER: Line = [[0, 0.004], [0.1, 0.14], [0.26, 0.2], [0.33, 0.5], [0.5, 0.57], [0.6, 1.02]], CUT: Line = [[0, 0], [2.2, 0.36], [4.1, 0.42], [6, 0.8], [8.4, 0.86], [10.5, 1]];
export const canyon = ({ x, z, base, s, d }: { x: number; z: number; base: number; s: number; d: number }): { h: number; level: number } => {
  const C = CAN, hand = handAt(s, C), u = d * hand, W = at(C.T.way, s), off = Math.abs(d), X = C.crossing, L = at(C.T.left, s), R = at(C.T.right, s), c = X ? at(C.T.aslant, s) : 1, rough = 8 * (vnoise(x / 34, z / 34, 533) - 0.5) + 4 * (vnoise(x / 11, z / 11, 534) - 0.5), foot = C.foot, over = X ? smooth(X.at - 200, X.at + 200, s) : 0,
    // gullies run back into both walls, and spurs stand out between them (round at their ends, some 50 m broad: with a kink there they came to needles)
    gully = C.gully * (Math.sqrt((fbm(s / 240, d / 900, 536 + C.n, 2) - 0.5) ** 2 * 4 + 0.05) - 0.224) - 0.26 * C.gully,
    calm = (v: number) => smooth(20, 90, off) * smooth(-10, 60, v), el = (d - L) * c + rough * lerp(1, 1.6, over) - gully * lerp(calm(d), 1.7, over), er = (R - d) * c + rough * lerp(1.6, 1, over) - gully * lerp(1.7, calm(-d), over);
  const prof = (q: number) => line(C.steps, q) + (q > 0 && q < foot ? 2.2 * (vnoise(x / 19, z / 19, 537) - 0.5) : 0), plain = 3.2 * (fbm(x / 210, z / 210, 538, 2) - 0.5) + rimLand(C, s, u, x, z, X ? smooth(150, 420, Math.abs(s - X.at)) : 1);
  let near = hand > 0 ? el : er; const far = hand > 0 ? er : el, up = 14 * (hand > 0 ? 1 - over : over), up1 = 14 - up;
  // (a side canyon: narrow, its head an upright wall right by the way)
  const S = C.side; if (S && u > 9 && u < S.rim + 80 && Math.abs(s - S.at) < 150) near = Math.max(near, Math.min(S.mouth + 0.24 * (u - 12) - Math.abs(s - S.at - 14 * Math.sin(u / 45)) + 0.7 * rough, u - 13 + 0.35 * rough * smooth(14, 30, u)));
  // (a dry bed has cut its notch back into the rim, down to the first ledge)
  const notch = u > 9 && u < 160 ? smooth(9, 17, u) * bedAt(C, s, u) * smooth(60, 0, u - (hand > 0 ? L : -R)) : 0;
  let h = Math.max(Math.min(near > 0 ? Math.min(prof(near), plain) : plain, notch > 0 ? lerp(plain, -13, notch * smooth(-26, -2, near)) : 1e9) + up1, far > 0 ? prof(far) + up : plain + up);
  // pieces of the plain that were left standing, their tops nearly as high as the rim (their heads stay flat and 40 m across: the fraying begins outside of that)
  for (const b of C.buttes) { const ds = s - b.s, dd = d - b.d; if (Math.abs(ds) > b.r * b.long + 240 || Math.abs(dd) > b.r * b.long + 240) continue; const v = ds * b.c + dd * b.e, w = dd * b.c - ds * b.e, o = Math.hypot(Math.max(0, Math.abs(v) - b.r * (b.long - 1)), w), a = Math.atan2(w, v), fray = smooth(20, b.r, o), q = o - b.r + 1.6 * rough * fray + (15 * (vnoise(a * 1.7 + 9, b.k, 541) - 0.5) + 9 * (vnoise(a * 4.3 + 19, b.k, 542) - 0.5)) * fray; if (q < 240) h = Math.max(h, q < 0 ? b.top + 1.6 * (vnoise(x / 13, z / 13, 542) - 0.5) - 3 * smooth(0.45, 0.7, vnoise(x / 24, z / 24, 543)) * smooth(-24, -8, q) : b.top + line(C.steps, q * 1.25)); }
  // a rock as high as the plain that hangs together with the far wall, and round whose head the river goes
  const B = C.bend; if (B && Math.abs(s - B.at) < B.thick + 270) { const rim = rimAt(B.at, C), head = rim + B.out, v = u - head, o = v < 0 ? Math.hypot(s - B.at, v) : Math.abs(s - B.at + 18 * Math.sin(v / 90) * smooth(0, 80, v)), q = o - B.thick * (1 - 0.24 * smooth(20, 130, v) + 0.2 * smooth(200, 420, v)) + 1.1 * rough + 9 * (vnoise(Math.atan2(v, s - B.at) * 1.7 + 9, 3.5, 541) - 0.5) * smooth(60, 0, v); if (v > -300) { let y = q < 0 ? B.top + 2.4 * (vnoise(x / 17, z / 17, 542) - 0.5) + 14 * smooth(120, 330, v) : B.top + line(C.steps, 8 + q * 1.35); 
    // (its neck has broken in two places: what is left between them stands by itself, each piece lower than the one before)
    if (B.kind === "towers" && v > 40) { const w = v + 16 * (vnoise((s - B.at) / 24, 0.5, 558 + C.n) - 0.5), cut = Math.max(smooth(34, 12, Math.abs(w - 108)), smooth(36, 13, Math.abs(w - 236))); y = lerp(y - (w > 108 && w < 236 ? 26 : 0), Math.min(y, B.top - 150 + 12 * (vnoise(x / 14, z / 14, 559) - 0.5)), cut); }
    h = Math.max(h, y); } }
  // a long one stands close by the rim and as high as it, both edges of the gap between level and clean where the two rope bridges hang
  const O = C.lookout; if (O && Math.abs(s - O.at) < O.by + 60 && u > -20) { const on = Math.max(O.at - O.by, Math.min(O.at + O.by, s)), rim = rimAt(on, C), dd = rim + O.gap + O.thick, a = Math.abs(Math.abs(s - O.at) - O.by); if (u > rim - 30 && u < dd + 160) { const q = Math.hypot(s - on, u - dd) - O.thick + 0.4 * rough * smooth(6, 16, a), in1 = u - rimAt(O.at, C), level = smooth(15, 9, a), top = h; if (q < 190) h = Math.max(in1 > 0 && in1 < O.gap ? Math.min(h, prof(Math.min(in1, O.gap - in1) * 3)) : h, q < 0 ? 0 : line(C.steps, q * 1.7)); if (in1 <= 1.2 && in1 > -12) h = lerp(top, 0, level); } }
  // the long overhang in the far wall: a level floor and an upright back, the gullies gone; its roof is a model
  const V = C.cave; if (V && u > 60 && Math.abs(s - V.at) < V.half + 60) { const ds = (s - V.at) * V.k, a = Math.abs(ds) + 1.4 * rough, q = V.rim + overBend(V, C.n, ds) - u; if (q > -20 && q < 250) { const r = -V.roof / 43, low = (V.floor - C.river - 14) / 212, lip = q + 0.3 * rough * (smooth(V.edge, V.edge + 8, q) + smooth(20, 6, q)),
      o = line([[0, 14], [5, -20 * r], [17, -30 * r], [23, -44 * r], [24.5, Math.max(V.upper + 12, -52 * r)], [V.back, V.upper], [V.upto - 2, V.upper], [V.upto + 2, V.floor], [V.edge, V.floor], [V.edge + 7, V.floor - 54 * low], [126, V.floor - 72 * low], [133, V.floor - 118 * low], [190, V.floor - 144 * low], [197, V.floor - 188 * low], [238, V.floor - 212 * low]], Math.max(0, lip)) + (q > V.back + 1 && q < V.edge - 1 ? 0.2 * (vnoise(x / 7, z / 7, 665) - 0.5) : 0);
      // (above and below it the wall stays as it is, gullies and all: only where rock is missing behind the roof it is filled, and only what stands before the floor is taken away)
      h = lerp(h, q < 25 ? Math.max(h, o) : q > V.edge ? Math.min(h, o) : o, smooth(V.half + 42, V.half + 12, a)); } }
  // the floor and the river, in a bed of its own that winds
  const run = off > 1500 ? REACH : C.run.off(s, d), G = C.green, green = G && run < 150 ? smooth(G.half + 90, G.half - 40, Math.abs(s - G.at)) : 0, sand = C.river + 1.1 * smooth(30, 40, run) + Math.min(15, 0.11 * Math.max(0, run - 40 - green * ((G?.broad ?? 40) - 40))) + 1.5 * vnoise(x / 23, z / 23, 544) * smooth(36, 60, run), bed = run < 34 ? C.river - 6 * smooth(34, 14, run) : sand;
  h = Math.max(bed, h); if (run < 60 + 50 * green) h = Math.min(h, lerp(bed, h, smooth(green ? lerp(22, G!.broad, green) : 22, 60 + 50 * green, run)));
  // where the way goes over it: the bench reaches out from both walls and leaves only a narrow gorge between, upright, down to the river
  // (its edge: so far off the river; and further off, so far out from the rim, which goes over into the bench that every wall has)
  let void1 = false; if (X && Math.abs(s - X.at) < 480) { const q = Math.min(run - X.gap, lerp(C.inn + 25, 360, smooth(440, 150, Math.abs(s - X.at) + smooth(60, 160, off) * (150 * (vnoise(x / 95, z / 95, 552) - 0.5) + 50 * (vnoise(x / 31, z / 31, 553) - 0.5)))) - Math.min(near, far)) + 0.35 * rough * smooth(14, 40, off); const o = X.pillar ? Math.hypot(s - X.at, d) + 2.6 * (vnoise(x / 9, z / 9, 557) - 0.5) * smooth(4, 12, off) - X.pillar : 1e3; void1 = run < X.gap && off < 40 && o > 0; h = Math.max(h, q < 0 ? C.bench + (C.river - C.bench) * line(INNER, -q / X.gap) : C.bench + (0.4 * (vnoise(x / 7, z / 7, 548) - 0.5) + 7 * (fbm(x / 90, z / 90, 549, 2) - 0.45) * smooth(24, 110, off)) * smooth(0, 8, q)); if (o < 14) h = Math.max(h, o < 0 ? C.bench + 0.3 * (vnoise(x / 7, z / 7, 548) - 0.5) : C.bench + (C.river - 8 - C.bench) * line([[0, 0], [2.6, 0.24], [4.4, 0.28], [7, 0.66], [9, 0.7], [12, 1]], o)); }
  // where the way is cut into the wall: a shelf with the wall over it on one side and the drop on the other; never a ditch between it and the wall, and the wall no higher than the plain (where the way begins to go down it stood 38 m over it: a wedge, seen for a kilometre)
  if (s > C.down[0] && s < C.up[1] && u < 0 && u > -70) { const by = X ? smooth(230, 420, Math.abs(s - X.at)) : 1; if (by > 0) {
    // (it goes up in beds, upright and sloping by turns, their feet now nearer to the path and now further from it: as one even slope it was a slab laid against the wall)
    const q = Math.max(0, -u - 9 - 4 * vnoise(s / 31, 0.5, 554 + C.n) * smooth(9, 14, -u)), f = (0.8 * q) / 7.5 + 0.4 * (vnoise(s / 58, 3.5, 555 + C.n) - 0.5) * smooth(0, 9, q), i = Math.floor(f); h = Math.max(h, Math.min(plain, W + by * Math.max(0, lerp(0.75 * q, 7.5 * (i + smooth(0.5, 0.86, f - i)), 0.8)))); } }
  // between the walls of the narrows: ledges in them, no two metres alike
  for (const N of C.narrows) if (off > 5 && off < 24 && s > N.from - 30 && s < N.to + 90 && h > W + 1) { const q = off - 6.2 - N.wide * vnoise(s / 26, d < 0 ? 1.5 : 7.5, 550 + C.n) - 0.8 * (vnoise(s / 5, h / 9, 551) - 0.5); h = Math.min(h, W + (h - W) * line(CUT, q)); }
  // (where the beast's bones lie: a level floor and an upright wall, both going over into what is beside them; the artist's numbers)
  if (C.bones) { const by = smooth(75, 33, Math.abs(s - C.bones.at)); if (by > 0 && u < -7 && u > -60) h = Math.max(lerp(h, W, by * smooth(20, 17.5, -u)), W + 30 * smooth(17.2, 18.9, -u) * by); }
  // the town: a level floor, a step in it, an upright back; and the drop comes close to the way
  const T = C.town; if (T && u > -80 && u < 60 && Math.abs(s - T.at) < T.half + 22) { const ds = (s - T.at) * T.k, t = smooth(T.half + 22, T.half - 2, Math.abs(ds));
    /* (a point every 2 m: the land keeps so far behind the walls that are built before it, or its corners come through) */ const back = townBack(ds, C) - 1.7, step = townStep(ds, C) - 1.7, floor = W + (u < step ? T.step * smooth(step, step - 1.6, u) : 0) + 0.15 * (vnoise(x / 4, z / 4, 679) - 0.5), wall = Math.min(plain, W + 34 + 1.5 * (vnoise(x / 9, z / 9, 680) - 0.5));
    h = lerp(h, u < back ? Math.max(h, lerp(floor, wall, smooth(back, back - 2.6, u))) : u <= T.edge ? floor : Math.min(h, W + line([[0, 0], [2.5, -9], [6, -34], [16, -50]], u - T.edge)), t); }
  // (and at both its ends the wall itself comes forward and takes in the ends of the rock over it: they hung there as thin blades, with the sky between them and the wall, 29 December 2026)
  if (T && u < -13 && u > -90) { const o = Math.abs(s - T.at) - T.half, k = smooth(-13, -3, o) * smooth(58, 16, o); if (k > 0) h = Math.max(h, Math.min(plain, lerp(h, W + line([[-66, 78], [-57, 50], [-32, 33], [-24, 22], [-14, 0]], u + 3 * (vnoise(s / 7, h / 9, 556) - 0.5)), k))); }
  // the bay with the spring; under the planks the water has its bed
  const bay = C.spring && springBay(C, C.spring, s, u, x, z, h), dry = void1 || (bay && bay.level > -1e8 && u > -14) ? 0 : 1; if (bay) h = bay.h;
  h = lerp(h, W - 0.5 * bedAt(C, s, 0) + 0.15 * (vnoise(x / 5, z / 5, 539) - 0.5), smooth(lerp(s < C.down[0] || s > C.up[1] ? 14 : 34, 11, smooth(3, 9, Math.abs(h - W))), 6, off) * dry);
  return { h: base + h, level: base + (bay && bay.level > -1e8 ? bay.level : C.river + 0.5) };
};
/** To which side one looks out there, `s` m into it (1: the right; 0: to none): over the gorge, wherever it falls away right beside the way; but not where there is something to see in the wall behind us, nor on the bench where the way goes over. */
export const canyonOpen = (s: number): 1 | -1 | 0 => (s > 60 && s < LONG - 60 && rimAt(s) < 42 && ![CAN.town, CAN.spring, CAN.bones].some((q) => q && Math.abs(s - q.at) < q.half + 70) && !(CAN.crossing && Math.abs(s - CAN.crossing.at) < 210) ? handAt(s) : 0);

// What one walks on that is not the land: a trunk over a gorge, a bridge of ropes, later branches and galleries. The land has one height at a place, and all that grows and lies on it is told by that; a deck is a
// line over it, with heights of its own, that the day's road goes by for a stretch (road.ts leads it there, and the day's file keeps it). Only who walks the road asks for it: the eye, and people.
// It is asked by how far along the road one is, not by the place alone: at 30x the eye comes as much as 20 m beside the way, and a trunk is 2 m wide; and what goes along below a bridge is not on it.
import { smooth } from "../vista/common";

export interface Deck {
  /** What it is; and what `site` (sites.ts) is to build there, unless it stands there anyway (marks.ts). */
  kind: string;
  site?: string;
  /** From where to where along the road one is on it, and where its middle is (m). */
  from: number;
  to: number;
  mid: number;
  /** Its middle: x, z, and how high one treads there; straight between. */
  line: [number, number, number][];
  /** Half its width (m). */
  half: number;
  /** No faster than this on it (m/s): at 1x, and from 30x on; between them in between. */
  pace: [number, number];
  /** Stones that hang free there and may be leapt on instead (newlands.ts, `STONES`): what the site is then, the way the eye goes over them, and each: its middle x and z, how high its top is, how far it reaches. The first and the last are
   * the two edges. */
  stones?: { site: string; line: Deck["line"]; all: [number, number, number, number][] };
}
/** Has the road go over the stones and not over the bridge there. */
export function onStones(d: Deck): Deck {
  return d.stones && d.kind !== "stones" ? { ...d, kind: "stones", site: d.stones.site, line: d.stones.line, half: 0.4, pace: [1.15, d.pace[1]] } : d;
}
type Decks = { decks?: Deck[] } | undefined;
/** Over so many metres at its ends one steps up on to it. */
const STEP = 2.5,
  /** The eye comes behind the way: so far from a deck's ends, along the road, one may still be on it or already. */
  NEAR = 60,
  /** So far before it one begins to go slower, and so far behind it one is as fast as ever. */
  SLOWER = 95,
  FASTER = 45;

/** Where a place lies by a deck: how far along its line (below 0 before it, more than its length beyond), how far beside it, and how high one treads there. Into ON. */
const ON = { u: 0, v: 0, y: 0, long: 0 };
const known = new WeakMap<Deck, { long: number; straight: boolean }>();
/** How long it is, and whether its points lie on one line, each as far from the next. */
function lies(d: Deck) {
  let k = known.get(d);
  if (!k) {
    const L = d.line, n = L.length - 1, [ax, az] = L[0], [bx, bz] = L[n];
    let long = 0;
    for (let i = 1; i <= n; i++) long += Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]);
    known.set(d, (k = { long, straight: L.every(([x, z], i) => Math.hypot(ax + ((bx - ax) * i) / n - x, az + ((bz - az) * i) / n - z) < 0.12) }));
  }
  return k;
}
function beside(d: Deck, x: number, z: number) {
  const L = d.line;
  let least = 1e18,
    before = 0,
    first = 1,
    last = L.length - 1;
  // (a bridge is straight, and its points lie as far apart as each other: only those near by need be asked)
  const { long, straight } = lies(d),
    [x0, z0] = L[0];
  if (straight) {
    const i = Math.floor((((x - x0) * (L[last][0] - x0) + (z - z0) * (L[last][1] - z0)) / (long * long)) * last) + 1;
    (first = Math.max(1, Math.min(last, i - 1))), (last = Math.max(first, Math.min(last, i + 1))), (before = ((first - 1) / (L.length - 1)) * long);
  }
  for (let i = first; i <= last; i++) {
    const [ax, az, ay] = L[i - 1],
      [bx, bz, by] = L[i],
      l = Math.hypot(bx - ax, bz - az),
      t = ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / (l * l),
      k = Math.min(1, Math.max(0, t)),
      far = (ax + (bx - ax) * k - x) ** 2 + (az + (bz - az) * k - z) ** 2;
    if (far < least) {
      least = far;
      // (beyond its ends it is told as if it went on)
      ON.u = before + l * (i === 1 && t < 0 ? t : i === L.length - 1 && t > 1 ? t : k);
      ON.v = Math.abs((x - ax) * (bz - az) - (z - az) * (bx - ax)) / l;
      ON.y = ay + (by - ay) * k;
    }
    before += l;
  }
  ON.long = long;
}
/** (Land that is higher than a deck counts by its ends only. Beyond the edge of a floating island the fine land goes on telling its top's height for some metres, ../vista/aloft.ts, and whoever went on a bridge that hangs lower stepped up on to that.) */
const stepped = (h: number) => {
  const end = Math.min(ON.u, ON.long - ON.u);
  return h + (ON.y + Math.max(0, h - ON.y) * (1 - smooth(0.5, 2.5, end)) - h) * smooth(0, 1, (end + STEP) / STEP);
};
/** Further beside it than this one is on a lane that goes along there, and not on it. */
const ASIDE = 12;
/** How high one treads who is `m` metres along the road, at x and z, where the land is `h` high. (Some way beside a deck too: whoever goes by it is on it, and the eye only cuts a bend.) */
export function footing(R: Decks, m: number, x: number, z: number, h: number): number {
  for (const d of R?.decks ?? []) {
    if (m < d.from - NEAR || m > d.to + NEAR) continue;
    beside(d, x, z);
    if (ON.v < ASIDE && ON.u > -STEP && ON.u < ON.long + STEP) return stepped(h);
  }
  return h;
}
/** The same for somebody of whom only the place is known: only right on it. */
export function treads(R: Decks, x: number, z: number, h: number): number {
  for (const d of R?.decks ?? []) {
    const [ax, az] = d.line[0];
    if (Math.abs(x - ax) > 400 || Math.abs(z - az) > 400) continue;
    beside(d, x, z);
    if (ON.v < d.half + 0.6 && ON.u > -STEP && ON.u < ON.long + STEP) return stepped(h);
  }
  return h;
}
/** Whether a deck goes over a place (what lies under it is not in one's way: no bridge is built over the stream at the bottom of the gorge). */
export const spanned = (R: Decks, x: number, z: number) => treads(R, x, z, -1e6) > -1e6;
/** Whether one is on a deck at a metre of the road (0 to 1): from some way before it, for one has to have slowed down, and to have come close behind the way, by then. */
export function onDeck(d: Deck, m: number) {
  return smooth(d.from - SLOWER, d.from - 25, m) * (1 - smooth(d.to + 5, d.to + FASTER, m));
}
/** How fast one goes there who would go `v` elsewhere, on level ground, where `own` is one's own pace (m/s: 1.35 at 1x). */
export function deckPace(R: Decks, m: number, v: number, own = v) {
  for (const d of R?.decks ?? []) {
    const most = deckMost(d, own);
    // (and over the stones at a brisk walk, however slowly one strolls elsewhere: who leaps carries on, or stands and waits after every one)
    if ((v > most || (d.kind === "stones" && own < 12 && v > 0.3)) && m > d.from - SLOWER && m < d.to + FASTER) v += (most - v) * onDeck(d, m);
  }
  return v;
}
/* (over the stones no faster than people can leap from one to the next: motion/steer/guide.ts; from 12 m/s on there is nobody with us) */
export const deckMost = (d: Deck, own: number) => (d.kind === "stones" && own < 12 ? 2.1 + 0.46 * Math.max(0, own - 1.35) : d.pace[0] + (d.pace[1] - d.pace[0]) * Math.min(1, Math.max(0, Math.log(own / 1.35) / Math.log(30))));
/** How much nearer behind the way than elsewhere the eye comes there (0 to 1), and how far to the side of it people may go (1: as elsewhere, 0: one behind the other). */
export function closely(R: Decks, m: number) {
  let k = 0;
  for (const d of R?.decks ?? []) k = Math.max(k, onDeck(d, m));
  return k;
}
/** Whether one comes to a deck within `by` metres of the road, or is on it. */
export const nearing = (R: Decks, m: number, by: number) => !!R?.decks?.some((d) => m > d.from - SLOWER - by && m < d.to + FASTER);
/** (By some metres before its ends already: whoever comes by a lane has the road's metres to within some eight, and one step beside a bridge there is nothing.) */
export function roomOn(R: Decks, m: number) {
  let k = 1;
  for (const d of R?.decks ?? []) k = Math.min(k, smooth(10, 24, Math.max(d.from - m, m - d.to)));
  return k;
}
/** How much of their usual four metres to the side of the road people may go at a metre of it (0 to 1): as far as there is ground beside it, hardly lower or higher than the way itself, on their own side (1: the right as the road runs, -1: the left); and little by little, for nobody
 * jumps aside. (On terraces one walked in the air over a step, and at the edge of a cliff one stood aslant on it, 2026-12-25.) `kept`: what is known, by the metre; to be cleared when the land has changed. */
export function shoulder(at: (s: number) => [number, number], height: (x: number, z: number) => number, kept: Map<number, number>, s: number, side: number): number {
  const every = 3,
    here = (k: number) => {
      const key = 2 * k + (side > 0 ? 1 : 0);
      let f = kept.get(key);
      if (f !== undefined) return f;
      const m = k * every, [ax, az] = at(m - 2.5), [bx, bz] = at(m + 2.5), [x, z] = at(m), l = Math.hypot(bx - ax, bz - az) || 1, h = height(x, z);
      for (f = 1; f > 0.05; f -= 0.2) {
        const far = 4.1 * f + 1;
        if ([0.5, 0.8, 1].every((q) => { const d = height(x + ((bz - az) / l) * far * q * side, z - ((bx - ax) / l) * far * q * side) - h; return d > -0.9 && d < 1.4; })) break;
      }
      kept.set(key, (f = Math.max(0, f)));
      return f;
    };
  let least = 1;
  for (let k = Math.floor((s - 15) / every); k <= Math.ceil((s + 15) / every); k++) least = Math.min(least, here(k) + 0.075 * Math.max(0, Math.abs(k * every - s) - every / 2));
  return least;
}

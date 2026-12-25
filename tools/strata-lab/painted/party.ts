// The party: four travellers, always the same, who walk before us and lead; and where the camera goes to see them. (The owner, 2026-12-25: "The camera just goes on the bridge but doesn't follow travelers, unlike the previous sprite
// Vista." docs/strata-floating-islands.md.) From behind as a rule, along the way itself, for the eye goes there some metres up anyway; beside a bridge, out over what it goes over, while they cross it. One shot goes over into the other
// slowly, and nothing is ever cut. Behind `?party` until the owner has seen it. Arithmetic only: metres of the world, x east, z north; seconds.
import type { Angle } from "./angles";
import type { Deck } from "./decks";
import { PARTY as WHO, handed, leapAt, leapOf } from "../concept/models/painted-party";
import type { Moment } from "./herd";
import { ACT } from "./poses";
import type { Act } from "../concept/models/painted-party";
interface Who { kind: string; back: number; side: number }
/** The four characters of before, and how they gathered on the large stone (`rests`): kept, and not used. */
export const FOUR: Who[] = [{ kind: "party-guide", back: 0, side: 0.9 }, { kind: "party-child", back: 1.5, side: -1.1 }, { kind: "party-old", back: 4.6, side: 1.3 }, { kind: "party-bearer", back: 6.3, side: -0.9 }];
/** Three adults (the owner, 2026-12-25: "three adult travelers", and the camera matters more than who they are), a loose diagonal: in a row one would hide the next. */
export const THREE: Who[] = ["party-first", "party-second", "party-third"].map((k, i) => ({ kind: k in WHO ? k : ["party-guide", "party-bearer", "party-guide"][i], back: 2.6 * i, side: [0.9, -1, 0.8][i] }));
/** Who they are (concept/models/painted-party.ts): how far behind the first each goes (m), and how far to the side of the way. */
export const PARTY = THREE,
  /** How far behind the first of them their middle is. */
  MIDDLE = PARTY.reduce((a, o) => a + o.back, 0) / PARTY.length,
  /** As large as all people here are: a little more than life. */
  LARGE = 1.3;
type Way = (s: number) => [number, number];
const smooth = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Which way it goes at a place of it (a unit), its corners cut. */
const along = (at: Way, s: number, r: number): [number, number] => { const [ax, az] = at(s - r), [bx, bz] = at(s + r), l = Math.hypot(bx - ax, bz - az) || 1; return [(bx - ax) / l, (bz - az) / l]; };

/** A gap with stones to leap on, by the way: its two edges, first and last, and each stone between (middle, how high, how far it reaches, and at which metre of the way). */
export type Stones = { x: number; z: number; y: number; r: number; s: number }[];
/** What the place asks of them: how much room there is beside the way and whether there is a rope to hold (0 to 1), and which stones there are near a metre of the way. */
export interface Asked { narrow(s: number, side: number): number; rope(s: number): number; stones(s: number): Stones | undefined }
/** Over the stones they draw apart, so that no two stand on a small one: so much further behind each other, as a share of what it is elsewhere, from some way before the first to some way after the last. */
const APART = 1.1,
  apart = (l: Stones | undefined, s: number) => (l ? 1 + APART * smooth(l[0].s - 26, l[0].s - 3, s) * smooth(l[l.length - 1].s + 30, l[l.length - 1].s + 3, s) : 1);
/** One leap of somebody, from stone `j` to the next, for who goes as fast as `v`: which way, the footprint it begins at, how wide and how much higher, from where to where along the way it lasts, and where the body is at both ends of it. */
function gapOf(kind: string, l: Stones, j: number, v: number) {
  const print = 0.3 * LARGE, a = l[j], b = l[j + 1], d = Math.hypot(b.x - a.x, b.z - a.z), ux = (b.x - a.x) / d, uz = (b.z - a.z) / d, from = a.r - print, wide = Math.max(0.4, d - a.r - b.r + 2 * print), o = leapOf(kind, wide / LARGE, (b.y - a.y) / LARGE), long = b.s - a.s,
    // (it takes as long as a leap takes; at a pace at which there is no time for that, most of the time there is)
    c = a.s + (long * (from + wide / 2)) / d, half = Math.max(0.12 * long, Math.min(0.5 * v * o.seconds, 0.36 * long, 0.94 * (c - a.s), 0.94 * (b.s - c)));
  return { a, b, ux, uz, from, wide, o, lo: c - half, hi: c + half, soft: Math.min(0.2 * v, 0.8 * (b.s - c - half)), rise: b.y - a.y, start: [a.x + ux * (from + o.from * LARGE), a.z + uz * (from + o.from * LARGE)], end: [a.x + ux * (from + o.to * LARGE), a.z + uz * (from + o.to * LARGE)] };
}
/** Where somebody stands on the large stone and waits for the others: at which metre of the way, where that is, which way they look, what they do there meanwhile, and until when (by their own metres). */
interface Rest { s: number; x: number; z: number; face: number; act: Act; from: number; to: number; until: number; /** How long they take to turn, there and on again (in metres of theirs), and whether they turn to it at all. */ turn: number; off: number; look: number; /** Where one lands on that stone, and where one has left it. */ lands: number; leaves: number }
/** From this pace on they run (m/s). */
const RUNS = 2.4;
const known = new WeakMap<Stones, Map<string, (Rest | undefined)[]>>();
/** They gather on the large stone in the middle: the first stays where one lands and takes the old one's hand, the child goes on to the middle and points, the old one looks back for the last till they stand there; and when that one is there, on they go, the first before
 * the others. */
function rests(l: Stones, v0: number): (Rest | undefined)[] {
  const key = v0.toFixed(1), v = Number(key), was = known.get(l) ?? new Map<string, (Rest | undefined)[]>();
  known.set(l, was);
  if (was.has(key)) return was.get(key)!;
  let k = 0;
  l.forEach((q, i) => { if (i && i < l.length - 1 && q.r > 4 && (!k || q.r > l[k].r)) k = i; });
  const none: (Rest | undefined)[] = PARTY.map(() => undefined);
  // (the hand takes some two seconds: at a run they go on without)
  if (!k || k > l.length - 3 || v > RUNS || PARTY !== FOUR) return was.set(key, none), none;
  const far = PARTY.map((o) => o.back * (1 + APART)), nth = (kind: string) => PARTY.findIndex((o) => o.kind === kind), [G, C, O, B] = FOUR.map((o) => nth(o.kind)),
    come = PARTY.map((o) => gapOf(o.kind, l, k - 1, v)), on = gapOf("party-guide", l, k, v), here = l[k],
    old = come[O], h = handed(old.wide / LARGE, old.rise / LARGE), secs = (s: number) => old.lo + ((old.hi - old.lo) * s) / old.o.seconds,
    // (the metres of the first of them: when the last has landed, and has had a moment)
    all = come[B].hi + far[B] + 0.7 * v,
    place = (i: number, s: number, x: number, z: number, face: number, act: Act, from: number, to: number, until: number): Rest => { const turn = Math.min(1.6 * v, 0.4 * (until - s)); return { s, x, z, face, act, from, to, until, turn, off: turn, look: 1, lands: come[i].hi, leaves: here.s + here.r }; },
    ahead = Math.atan2(old.ux, old.uz), next = Math.atan2(on.ux, on.uz), inn = (m: number, side: number): [number, number] => [here.x + on.ux * m + on.uz * side, here.z + on.uz * m - on.ux * side],
    hx = old.a.x + old.ux * (old.from + h.x * LARGE) + old.uz * h.z * LARGE, hz = old.a.z + old.uz * (old.from + h.x * LARGE) - old.ux * h.z * LARGE,
    // (nobody waits where a leap begins already: at 6x that is well before the edge)
    edge = Math.min(0.16 * here.r, gapOf("party-child", l, k, 1.7 * v).lo - here.s - 0.6),
    [cx, cz] = inn(edge, -2.4), [ox, oz] = inn(-0.25 * here.r, -2.1), [bx, bz] = inn(-0.58 * here.r, -2), long = here.s - l[k - 1].s, d = Math.hypot(here.x - l[k - 1].x, here.z - l[k - 1].z);
  none[G] = place(G, Math.max(come[G].hi + 0.3, l[k - 1].s + ((old.from + h.x * LARGE) / d) * long), hx, hz, ahead + h.turn, "give", secs(h.from) + far[O] - 1.1 * v, secs(h.to) + far[O], all);
  none[C] = place(C, here.s + edge, cx, cz, next + 0.5, "point", all - far[C] - 7 * v, all - far[C] - 1.5 * v, all + 5.5 - far[C]);
  none[B] = place(B, Math.max(come[B].hi + 0.4, here.s - 0.58 * here.r), bx, bz, next - 0.4, "wait", 1e9, 1e9, all + 12.5 - far[B]);
  none[O] = place(O, here.s - 0.25 * here.r, ox, oz, ahead + 2.5, "back", come[B].lo + far[B] - far[O] - 2 * v, none[B]!.s + far[B] - far[O] + 0.9 * v, all + 9.5 - far[O]);
  was.set(key, none);
  return none;
}
/** Over so many metres after that they are where they would be without it. */
const AGAIN = 34;
/** How far along somebody is who waits there: as far as they would be, but for the time they stand, and the way they make up for it. And how fast that goes, as a share of our own pace. */
function waited(s: number, o: Rest | undefined): [number, number] {
  if (!o || o.until <= o.s) return [s, 1];
  const at = (m: number) => (m <= o.s ? m : m <= o.until ? o.s : m < o.until + AGAIN ? o.s + ((m - o.until) * (AGAIN + o.until - o.s)) / AGAIN : m), l = [-0.7, -0.35, 0, 0.35, 0.7].map((q) => at(s + q));
  return [l.reduce((a, q) => a + q, 0) / 5, (l[4] - l[0]) / 1.4];
}
/** How fast somebody is at a leap who makes up for the time they stood. */
const soon = (l: Stones, j: number, v: number, o: Rest | undefined, c = (l[j].s + l[j + 1].s) / 2) => (o && c > o.s && c < o.until + AGAIN ? (v * (AGAIN + o.until - o.s)) / AGAIN : v);
/** Somebody who goes over the stones, at a metre of the way and as fast as `v`: some steps over each, and a leap from print to print (painted-party.ts, `leapAt`). Every foot stands where it is put, for the steps are made to fit. */
/** From one way of looking to another, the shorter way round. */
const toward = (a: number, b: number, k: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
function leaping(kind: string, l: Stones, own: number, v0: number, pace: number, at: Way, rest: Rest | undefined, now: number): Moment | undefined {
  const [s, share] = waited(own, rest), v = v0 * share, n = l.length - 1, first = l[0].s - 3.5, last = l[n].s + 3.5;
  if (s <= first || s >= last) return undefined;
  // (whoever makes up for the time they stood leaps in less of it; the same all through one leap)
  const gap = (j: number) => gapOf(kind, l, j, soon(l, j, v0, rest));
  let j = 0;
  while (j < n - 1 && s >= l[j + 1].s) j++;
  const g = gap(j);
  if (s >= g.lo && s <= g.hi) {
    // (the bearer and the old one leap off from standing, and come to it in the middle of a step: for the first moment something of that step is left. The artist)
    const t = ((s - g.lo) / (g.hi - g.lo)) * g.o.seconds, p = leapAt(kind, t, g.wide / LARGE, g.rise / LARGE), step = 1 - smooth(0, 0.2, t);
    return { x: g.a.x + g.ux * (g.from + p.x * LARGE), z: g.a.z + g.uz * (g.from + p.x * LARGE), y: g.a.y + p.y * LARGE, dx: g.ux, dz: g.uz, v, clip: step > 0.5 ? ACT[v0 > RUNS ? "run" : "walk"] : ACT.leap, u: step > 0.5 ? 0.5 : p.u, to: step <= 0 ? undefined : step > 0.5 ? [ACT.leap, p.u, 1 - step] : [ACT[v0 > RUNS ? "run" : "walk"], 0.5, step] };
  }
  // on a stone, or on the ground before the first and after the last: from where one came down to where one leaps off, by the place where one waits, if this is the stone for that
  const back = s < g.lo, i = back ? j : j + 1, come = i > 0 ? (back ? gap(j - 1) : g) : undefined, go = i < n ? (back ? g : gap(j + 1)) : undefined, stay = rest && come && go && rest.s > come.hi && rest.s < go.lo ? rest : undefined, late = !!stay && (s > stay.s || (s === stay.s && own > stay.until)),
    [a0, a1] = [come ? come.hi : first, go ? go.lo : last], [s0, s1] = stay ? (late ? [stay.s, a1] : [a0, stay.s]) : [a0, a1],
    [x0, z0] = stay && late ? [stay.x, stay.z] : come ? come.end : at(first), [x1, z1] = stay && !late ? [stay.x, stay.z] : go ? go.start : at(last), k = Math.max(0, Math.min(1, (s - s0) / Math.max(1e-6, s1 - s0))),
    d = Math.hypot(x1 - x0, z1 - z0), runs = smooth(1.9, 3.2, v0), act = v0 > RUNS ? "run" : "walk", other = v0 > RUNS ? "walk" : "run", rounds = (g: "run" | "walk") => Math.max(1, Math.round(d / (WHO[kind][g].stride * LARGE))),
    [ax, az] = come ? [come.ux, come.uz] : along(at, first, 2.5), [bx, bz] = go ? [go.ux, go.uz] : along(at, last, 2.5), a = Math.atan2(ax, az), b = Math.atan2(bx, bz), m = Math.atan2(x1 - x0, z1 - z0),
    // (one looks where one goes; where one waits one turns to what one waits for, and then to where one goes on to, in time and not in metres)
    w1 = stay ? stay.look * smooth(stay.s + 0.5, stay.s + 0.5 + stay.turn, own) : 0, w2 = stay ? smooth(stay.until - 0.75 - stay.off, stay.until - 0.75, own) : 0,
    // (for a step or two aside nobody turns)
    dir = (p: number[], q: number[], none: number) => (Math.hypot(q[0] - p[0], q[1] - p[1]) > 1.3 ? Math.atan2(q[0] - p[0], q[1] - p[1]) : none), into = stay && come ? dir(come.end, [stay.x, stay.z], a) : a, out = stay && go ? dir([stay.x, stay.z], go.start, b) : b,
    yaw = stay ? (late ? toward(out, b, smooth(0.5, 1, k)) : toward(toward(toward(a, into, smooth(0, 0.5, k)), stay.face, w1), out, w2)) : d < 0.6 ? toward(a, b, smooth(0, 1, k)) : toward(toward(a, m, smooth(0, 0.4, k)), b, smooth(0.6, 1, k)),
    held = stay ? smooth(stay.from, stay.from + 0.45 * stay.turn, own) * (1 - smooth(stay.to, stay.to + 0.45 * stay.turn, own)) * w1 * (1 - w2) : 0,
    // (they stand where they wait, and where we have stopped)
    still = d < 0.45 ? 1 : Math.max(1 - smooth(0.1, 0.45, share), 1 - smooth(0.12, 0.6, pace));
  // (they come into a leap at the half of a round, and out of it at the half of one: painted-party.ts)
  // (and out of the last of its pose, as they came into the first)
  const down = come && !late ? 1 - smooth(0, come.soft, s - come.hi) : 0, going: [number, number, number] = [ACT[act], 0.5 + rounds(act) * k, 1 - still], wait: [number, number, number] = held > 0 ? [ACT[stay!.act], held, still] : [ACT.wait, now / 6 + own * 0.01, still], mixed: [number, number, number] = [ACT[other], 0.5 + rounds(other) * k, v0 > RUNS ? 1 - runs : runs], [p, q] = still > 0.5 ? [wait, going] : [going, still > 0.001 ? wait : mixed];
  const place = { x: x0 + (x1 - x0) * k, z: z0 + (z1 - z0) * k, y: i > 0 && i < n ? l[i].y : undefined, dx: Math.sin(yaw), dz: Math.cos(yaw), v };
  if (down > 0) return down > 0.5 ? { ...place, clip: ACT.leap, u: 1, to: [p[0], p[1], 1 - down] } : { ...place, clip: p[0], u: p[1], to: [ACT.leap, 1, down] };
  return { ...place, clip: p[0], u: p[1], to: q[2] > 0.001 ? q : undefined };
}
/** How many metres of the way somebody in a leap still has to where they come down (0 on a stone), whether it has only begun, and from which stone. */
function aloft(kind: string, l: Stones, own: number, v0: number, rest: Rest | undefined): [number, boolean, number] {
  const [s, share] = waited(own, rest);
  for (let j = 0; j < l.length - 1; j++) {
    const g = gapOf(kind, l, j, soon(l, j, v0, rest)), down = g.hi + g.soft;
    // (and the last of the leap's pose is gone a moment after)
    if (s > g.lo && s < down) return [(down - s) / Math.max(0.5, share) + 0.02, s < (g.lo + g.hi) / 2, j];
  }
  return [0, false, -1];
}
const GOING = ["walk", "run", "rope"] as const;
/** When one pauses they stop, put down their packs and sit (the owner was told so), one a little after the other; and get up again before they go on (s). */
const acts = ACT as Record<string, number>, SITS = "sit" in ACT ? 4 : 0, LATER = 0.6, SEATED = SITS + LATER * (PARTY.length - 1) + 1;
/** Where they are. The drawing asks where each was a moment ago as well, so the last seconds are kept. */
export class Party {
  /** How far along the way the first of them is, and how fast they go (m/s). */
  s = 0;
  v = 0;
  /** How far the legs of each have come in the walk, the run and the walk along a rope (rounds of it). */
  private legs = new Float64Array(PARTY.length * 3);
  /** The stones they are at, and how fast we went when the first stepped on to them: where they gather hangs on it. */
  private over?: Stones;
  private gather = 1.15;
  /** The pace each of them crosses the stones at. Where they are hangs on it everywhere but in the middle of a leap: there they take ours. */
  private paces = new Float64Array(PARTY.length).fill(1.15);
  /** For how long we have stood (s), and how far they are with sitting down (s of it). */
  private stood = 0;
  private seat = 0;
  /** Who is in the first half of a leap. */
  private rising = PARTY.map(() => false);
  /** So many metres farther each of them is than they would be: nobody stops in the air, nor floats when we go slower, nor shoots over when we go faster. */
  private ahead = new Float64Array(PARTY.length);
  /** Who does not wait for the others any more, for we have begun to run: how long they stand there after all (false: not at all). */
  private on: (Rest | false | undefined)[] = PARTY.map(() => undefined);
  private was: { t: number; s: number; v: number; legs: Float64Array; ahead: Float64Array; seat: number; paces: Float64Array; on: (Rest | false | undefined)[] }[] = [];
  constructor(private at: Way) {}
  /** So far before whoever walks at `v` they go. */
  static lead = (v: number) => 17 + 0.6 * Math.min(v, 8.5);
  /** We are somewhere else at once. */
  land() { this.was = []; this.stood = this.seat = 0; }
  /** `going`: how fast we go; 0 and they come to a stand where they are, and wait till we have come up. */
  step(now: number, dt: number, us: number, going: number, end: number, stones?: Asked["stones"]) {
    const to = Math.min(end, us + Party.lead(going)), last = this.was[this.was.length - 1];
    let s = this.s;
    // (we have been put somewhere else)
    if (!last || Math.abs(to - s) > 40 || now < last.t) (this.was = []), (this.v = going), (s = to);
    // (first they get up)
    else if (this.seat > 0) this.v = 0;
    else if (dt > 0) (this.v += (Math.max(0, Math.min(1.6 * going + 1.2, going + (stones?.(this.s) ? 0.35 : 0.9) * (to - s))) - this.v) * (1 - Math.exp(-dt / 0.35))), (s = Math.min(end, s + this.v * dt));
    this.stood = going < 0.05 && this.v < 0.1 ? this.stood + dt : 0;
    if (SITS) this.seat = Math.max(0, Math.min(SEATED, this.seat + (this.stood > 1 ? dt : this.stood ? 0 : -1.7 * dt)));
    this.s = s;
    PARTY.forEach((o, i) => GOING.forEach((g, k) => {
      const { stride, seconds } = WHO[o.kind][g], c = (this.v * seconds) / (stride * LARGE);
      // (as many steps as the ground asks for; whoever is much too fast for their legs takes longer ones, and not only more: at 6x they would trip along like a film run too fast)
      this.legs[i * 3 + k] += (dt / seconds) * (c > 1.25 ? 1.25 * (c / 1.25) ** 0.45 : c);
    }));
    const l = stones?.(s) ?? stones?.(s - 14), fresh = !this.was.length;
    if (!l) this.ahead.fill(0);
    else if (l !== this.over || fresh || s < l[0].s - 6) (this.gather = going > 0.6 ? going : 1.15), this.paces.fill(this.gather), this.on.fill(undefined);
    this.over = l;
    if (l) PARTY.forEach((o, i) => {
      const at = this.own(i, s, l), v = this.paces[i], rest = this.rest(l, i), [fly, early, j] = aloft(o.kind, l, at + this.ahead[i], v, rest);
      // (not on to the large stone: the place where they wait was found for the pace they had)
      if (fly > 0 && !early && this.rising[i] && going > 0.6 && !(rest && Math.abs(rest.leaves - l[j + 1].s - l[j + 1].r) < 0.1)) this.paces[i] = going;
      this.rising[i] = fly > 0 && early;
      // (just put here, and standing: they stand on a stone)
      if (fresh) this.ahead[i] = this.v > 0.6 ? 0 : fly;
      else if (fly > 0) this.ahead[i] += Math.min(fly, (Math.max(v, Math.min(2.2 * v, this.v)) - this.v) * dt);
      else {
        // (whoever waits, and we run: on they go from where they are)
        if (rest && this.v > RUNS && this.on[i] === undefined) {
          const own = at + this.ahead[i], off = 4, until = Math.max(own, rest.s) + 0.75 + off;
          this.on[i] = waited(own, rest)[0] < rest.lands - 0.5 ? false : until < rest.until ? { ...rest, until, off, look: own > rest.s + 0.5 ? 1 : 0 } : rest;
        }
        this.ahead[i] = this.ahead[i] > 0 ? Math.max(0, this.ahead[i] - 0.4 * this.v * dt) : Math.min(0, this.ahead[i] + 0.4 * this.v * dt);
      }
    });
    if (!this.was.length || now > this.was[this.was.length - 1].t) this.was.push({ t: now, s, v: this.v, legs: this.legs.slice(), ahead: this.ahead.slice(), seat: this.seat, paces: this.paces.slice(), on: this.on.slice() });
    if (this.was.length > 90) this.was.splice(0, 30);
  }
  private when(t: number) {
    const w = this.was;
    let i = w.length - 1;
    if (i < 0) return { s: this.s, v: this.v, leg: (k: number) => this.legs[k], seat: this.seat, over: { ahead: this.ahead, paces: this.paces, on: this.on } };
    while (i > 0 && w[i].t > t) i--;
    const a = w[i], b = w[Math.min(w.length - 1, i + 1)], k = b.t > a.t ? Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t))) : 0;
    return { s: a.s + (b.s - a.s) * k, v: a.v + (b.v - a.v) * k, leg: (j: number) => a.legs[j] + (b.legs[j] - a.legs[j]) * k, seat: a.seat + (b.seat - a.seat) * k, over: k > 0.5 ? b : a };
  }
  /** How far along one of them is, at a metre of the first. */
  private own(i: number, s: number, l: Stones | undefined) { const m = s - PARTY[i].back; return s - PARTY[i].back * apart(l, m); }
  /** Where one of them waits for the others, unless they go on without. */
  private rest(l: Stones, i: number, on = this.on) { return on[i] === false ? undefined : on[i] || rests(l, this.gather)[i]; }
  /** One of them at a moment. */
  one(i: number, t: number, asked: Asked): Moment {
    const o = PARTY[i], w = this.when(t), gap = asked.stones(w.s - o.back), s = this.own(i, w.s, gap) + (gap ? w.over.ahead[i] : 0), leaps = gap && leaping(o.kind, gap, s, w.over.paces[i], w.v, this.at, this.rest(gap, i, w.over.on), t);
    if (leaps) return leaps;
    const [dx, dz] = along(this.at, s, 2.5), [ax, az] = this.at(s - 2.5), [bx, bz] = this.at(s + 2.5), [cx, cz] = this.at(s),
      side = (o.side + 0.35 * Math.sin(s / 17 + 2 * i)) * asked.narrow(s, Math.sign(o.side)),
      wait = 1 - smooth(0.12, 0.6, w.v), run = (1 - wait) * smooth(1.9, 3.2, w.v), rope = (1 - wait) * asked.rope(s) * (1 - run),
      // (two acts at most at a time)
      l = ([[ACT.wait, wait, t / 6 + 0.27 * i], [ACT.run, run, w.leg(i * 3 + 1) + 0.31 * i], [ACT.rope, rope, w.leg(i * 3 + 2) + 0.23 * i], [ACT.walk, 1 - wait - run - rope, w.leg(i * 3) + 0.27 * i]] as [number, number, number][]).sort((p, q) => q[1] - p[1]);
    const place = { x: (ax + bx + 2 * cx) / 4 + dz * side, z: (az + bz + 2 * cz) / 4 - dx * side, dx, dz, v: w.v }, sat = asked.rope(s) > 0.02 ? 0 : (w.seat - LATER * i) / Math.max(1, SITS);
    if (sat >= 1) { const b = smooth(0, 1, w.seat - LATER * i - SITS), rest: [number, number, number] = [acts.rest, t / 8 + 0.31 * i, b]; return b > 0.5 ? { ...place, clip: rest[0], u: rest[1], to: b < 1 ? [acts.sit, 1, 1 - b] : undefined } : { ...place, clip: acts.sit, u: 1, to: rest }; }
    if (sat > 0) { const b = smooth(0, 0.12, sat); return b < 0.5 ? { ...place, clip: ACT.wait, u: t / 6 + 0.27 * i, to: [acts.sit, sat, b] } : { ...place, clip: acts.sit, u: sat, to: b < 1 ? [ACT.wait, t / 6 + 0.27 * i, 1 - b] : undefined }; }
    return { ...place, clip: l[0][0], u: l[0][2], to: l[1][1] > 0.001 ? [l[1][0], l[1][2], l[1][1] / (l[0][1] + l[1][1])] : undefined };
  }
  /** How far along the way the middle of them is, and where that is. */
  mid(stones?: Asked["stones"]) {
    const s = this.s - MIDDLE, l = stones?.(s);
    if (!l) return s;
    return PARTY.reduce((a, _, i) => a + waited(this.own(i, this.s, l) + this.ahead[i], this.rest(l, i))[0], 0) / PARTY.length;
  }
}

/** How high the camera goes over the way on the walk (m). */
export const EYE = 4.6;
/** Where the camera is, beside where the walk has it: so far on along the way, so far to its right, so far up (m). */
export class Escort {
  on = 0;
  right = 0;
  up = 0;
  /** How much one looks at them (0: ahead, as on the walk, as far as they stay in the picture), how far up from them and to the right of them the look is, and how near the ground it may come. */
  beside = 0;
  tip = 0.06;
  turn = 0;
  least = 1.9;
  /** The same as it would be without any angle (angles.ts). */
  private own = { on: 0, right: 0, up: 0, beside: 0 };
  private v = [0, 0, 0];
  /** How far it has gone to each angle's place (0 to 1, by time). */
  private gone = new Map<Angle, { g: number; side: number }>();
  /** How much of them all: beside the way is then beside a longer piece of it. */
  private wide = 0;
  /** How much higher than it was to be, over what stands or rises there (m). */
  private lift = 0;
  private side = 0;
  /** To which side it steps from behind them, and since when (s). */
  private hand = 1;
  private kept = 99;
  private deck?: Deck;
  /** Whether it has turned back to them from beside this one. */
  private back = false;
  land() { this.own = { on: 0, right: 0, up: 0, beside: 0 }; this.gone.clear(); this.on = this.right = this.up = this.beside = this.turn = this.wide = this.lift = this.x = this.z = this.vx = this.vz = 0; this.v = [0, 0, 0]; this.deck = undefined; this.hand = 1; this.kept = 99; }
  /** `us`, `them`: how far along the road we and the middle of them are (m); `v`: how fast we go; `free`: how far to a side (1: right) of a place of the road the camera may go without running into something (m); `open`: to which side there is
   * more to see: one looks across the bridge to there, from the other; `angles`: those of the road; `top`: how high the camera must be over the way to be clear of what is there, so far on and to the side of us, so near as it may come (m). */
  step(dt: number, us: number, them: number, v: number, decks: Deck[] | undefined, free: (m: number, side: number, most: number) => number, open: (d: Deck) => number, angles?: Angle[], top?: (on: number, right: number, least: number) => number) {
    const o = this.own;
    // (out a little before they step on to it, and back when they are nearly over)
    const early = 2.2 * v, d = decks?.find((q) => q.to - q.from > 12 && them > q.from - early && them < q.to - Math.min(4, 0.1 * (q.to - q.from)));
    if (d && d !== this.deck) (this.side = Math.abs(o.right) > 2 ? Math.sign(o.right) : -(open(d) || 1)), (this.back = false);
    this.deck = d;
    let on = 0, right = 0, up = 0, beside = 0;
    if (d) {
      // (whoever is over it in a few seconds stays behind, a little to the side: out and round and back again would be a fairground)
      const long = (d.to - d.from) / Math.max(0.5, v), q = smooth(6, 15, long), most = d.kind === "stones" ? 16 : 13, want = 4 + (most - 4) * q, far = Math.min(want, ...[0, 1.5, 3, 4.5].map((t) => free(Math.min(us + o.on + t * v + (t ? 2 : 0), d.to + 6), this.side, most)));
      // (once it must come in, because the other side is near, it comes in for good: it went out again when there was room for some metres more)
      if (far < 0.75 * want && them > d.mid) this.back = true;
      if (far > 2 && !this.back) (right = this.side * far), (on = q * Math.max(0, them - us - 0.55 * far)), (up = -0.9 * q), (beside = q);
    }
    // (from straight behind each would hide the next: a step to the side, wherever there is room)
    // (where a tree is in the way on that side, to the other, and there for a while: it does not weave between them)
    if (!right) {
      if (Math.abs(o.right) > 3) this.hand = Math.sign(o.right);
      const room = (s: number) => Math.min(free(us + o.on, s, 4.5), free(us + o.on + 3 * v, s, 4.5)) > 2.9, here = room(this.hand);
      if (!here && this.kept > 12 && room(-this.hand)) (this.hand *= -1), (this.kept = 0);
      if (here || !this.kept) right = this.hand * 2.6;
    }
    this.kept += dt;
    const w = 0.55 + 0.07 * Math.min(8, v), to = [on, right, up], now = [o.on, o.right, o.up];
    for (let i = 0; i < 3; i++) (this.v[i] += (w * w * (to[i] - now[i]) - 2 * w * this.v[i]) * dt), (now[i] += this.v[i] * dt);
    [o.on, o.right, o.up] = now;
    o.beside += (beside - o.beside) * (1 - Math.exp(-dt * w));
    Object.assign(this, o, { tip: 0.06, turn: 0, least: 1.9, wide: 0 });
    // (the angles, one over the other: there and back in so many seconds, whatever the pace; and not at all where there is no time for it)
    const secs = v < 2 ? 18 : 12, need = secs * Math.max(0.5, v);
    for (const a of angles ?? []) {
      const was = this.gone.get(a) ?? { g: 0, side: a.either && o.right < 0 ? -1 : 1 }, to = them > a.from && them < a.to - 1.15 * need && (was.g > 0 || a.to - them > 2.6 * need) ? 1 : 0, g = was.g + Math.max(-dt / secs, Math.min(dt / secs, to - was.g));
      if (g > 0) this.gone.set(a, { ...was, g }); else this.gone.delete(a);
      if (g <= 0) continue;
      // (to the side first and then on, and back the other way round: it goes past them and not through them)
      const mix = (p: number, q: number, k = smooth(0, 1, g)) => p + (q - p) * k, aside = smooth(0, 0.66, g);
      this.on = mix(this.on, them - us + a.on, smooth(0.24, 1, g)); this.right = mix(this.right, a.right * was.side, aside); this.up = mix(this.up, a.up - EYE);
      this.beside = mix(this.beside, a.look, aside); this.tip = mix(this.tip, a.tip); this.turn = mix(this.turn, a.turn * was.side); this.least = mix(this.least, a.least); this.wide = mix(this.wide, 1);
    }
    // (over a tree or a rise there it goes in good time, and comes down again as slowly)
    const over = this.wide > 0 && top ? Math.max(0, ...[0, 2, 4, 6].map((t) => top(this.on + t * v, this.right, this.least) - EYE - this.up)) * smooth(0, 0.15, this.wide) : 0;
    this.lift += (over - this.lift) * (1 - Math.exp(-dt * (over > this.lift ? 0.9 : 0.35)));
    this.up += this.lift;
  }
  private x = 0;
  private z = 0;
  private vx = 0;
  private vz = 0;
  /** That as so many metres east and north of a place of the way; eased once more, for in a bend "beside the way" swings round with it, and the camera was thrown before the canyon's bridges. */
  over(dt: number, at: Way, s: number): [number, number] {
    const [x, z] = at(s), [px, pz] = at(s + this.on), [dx, dz] = along(at, s + this.on, 8 + 32 * this.wide), w = 2.4,
      // (and where the way all but turns about, there is no side: it stays behind them)
      [ax, az] = at(s - 12), [bx, bz] = at(s + 12), straight = smooth(0.35, 0.85, Math.hypot(bx - ax, bz - az) / 24), right = this.right * (this.beside > 0.05 || this.wide > 0 ? 1 : straight), to = [px - x + dz * right, pz - z - dx * right];
    if (dt > 0) {
      this.vx += (w * w * Math.max(-6, Math.min(6, to[0] - this.x)) - 2 * w * this.vx) * dt;
      this.vz += (w * w * Math.max(-6, Math.min(6, to[1] - this.z)) - 2 * w * this.vz) * dt;
      this.x += this.vx * dt;
      this.z += this.vz * dt;
    }
    return Math.abs(this.x) + Math.abs(this.z) < 1e-3 && !this.right && !this.on ? [0, 0] : [this.x, this.z];
  }
}
/** Which way one looks to have the party in the picture: they lie at `az` and `low` from the camera, `d` metres off. Toward what there is to see (`want`, `tip`) so far as they stay in it (`most`, radians); from beside, it is them one looks at, a little below
 * the middle, or as the angle has it. */
export function held(e: Escort, az: number, low: number, d: number, want: number, tip: number, most: number) {
  const turned = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), k = e.beside, back = d < 40 || k > 0 ? az + Math.max(-most, Math.min(most, turned(want - az))) : want;
  return { yaw: back + turned(az + e.turn - back) * k, pitch: (d < 40 || k > 0 ? Math.min(tip, low + 0.26) : tip) * (1 - k) + Math.max(-0.6, low + e.tip) * k, k };
}

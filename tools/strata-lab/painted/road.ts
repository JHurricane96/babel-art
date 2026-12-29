// The day's way as it is walked, found once for the whole day, and all that is built along it. So a day has one way, one row of houses, and the trees keep clear of the same lanes, whoever comes to it from
// wherever. (Till 2026-12-24 each arrival looked for a way of its own: two of them ran up to 700 m apart past the same place, and the houses with them.)
import { ROPE, marksHere, marksOf } from "./marks";
import { CAN, rimAt } from "./lands/canyon";
import { BRIDGES, PLANKS, STONES, aloftWay } from "./newlands";
import { CAVE, caveLine } from "./caves";
import { inCanyon, placed } from "./regions";
import { hash2, smooth } from "../vista/common";
import type { Climb } from "../vista/bench";
import { type Journey, append, cumulativeOf, pointAt, refine, tailOf, walls } from "../vista/journey";
import { LEDGE } from "../vista/aloft";
import { G, biomeAt, ground, land, onTop, tops, uncut } from "../vista/land";
import { type Gorge, gorgeAt } from "../vista/gorge";
import { BIOMES } from "../../../engine/strata/biomes";
import { type Deck, closely, deckPace } from "./decks";
import { BEHIND, cut } from "./glide";
import { ropeWay } from "../concept/models/painted-canyon";
import { giantWay } from "../concept/models/painted-giant";
import { site } from "./sites";
import { crewsOn, wondersOn } from "./wonders";
import type { Spot } from "./survey";

type Way = [number, number][];
/** What it costs to walk within sight of water, against elsewhere: the way seeks shores. */
const SHORE = 0.45;
export interface Road {
  /** A point every 16 m or so, and how far along each is (m). */
  way: Way;
  at: number[];
  /** Metres along it, and along the day's walk as it is planned (by which places, the light and the bar are told). */
  knots: [number, number][];
  /** From each of the day's places to it: the places were chosen for their views, and lie some way beside it. */
  spurs: (Spur | undefined)[];
  /** So far along the day's walk it is found (m). */
  to: number;
  /** Where it climbs to a high place and comes down again (climb.ts), m along it: from, the top, to; and which way one looks from there. */
  climbs?: { from: number; top: number; to: number; az: number; look: number[] }[];
  /** Where it goes over something other than the land (decks.ts), one after another. */
  decks?: Deck[];
}
export interface Spur {
  /** From where it leaves the road up to the place, and from the place to where it comes to it again. */
  back: Way;
  on: Way;
  from: number;
  to: number;
}
/** Where something is built, and what: `site` makes the same of it every time. */
export interface Plot {
  /** Metres along the road. */
  s: number;
  seed: number;
  nth: number;
  kind: string;
  /** What it was to be, if that was settled before it found its room (`site`'s `kind`). */
  as?: string;
  x: number;
  z: number;
  r: number;
}

/** `a` in one column of a table against `b` in the other, straight between. */
const across = (t: [number, number][], v: number, a: 0 | 1) => {
  const b = 1 - a;
  let i = 1;
  while (i < t.length - 1 && t[i][a] < v) i++;
  const [p, q] = [t[i - 1], t[i]];
  return p[b] + ((q[b] - p[b]) * (v - p[a])) / Math.max(1e-6, q[a] - p[a]);
};
export const metreOf = (R: Road, day: number) => across(R.knots, day, 1),
  dayOf = (R: Road, metre: number) => across(R.knots, metre, 0);

/** So far (m of the day's walk) the road is found to begin with: some way beyond the last place. */
export const firstTo = (places: { at: number }[], end: number) => whole(places[places.length - 1].at + 8000, end);
/** In whole pieces, so that a longer road begins as the shorter did. */
export const whole = (to: number, end: number) => Math.min(end, Math.ceil(to / 2500) * 2500);
/** Points to a sixteenth of a metre: so a road is the same to the last bit whether it was found just now or came with the day's file (pack.ts). */
const even = (w: Way): Way => w.map(([x, z]) => [Math.round(x * 16) / 16, Math.round(z * 16) / 16]);
/** At a metre of the road: whether it is on the climb there (0 to 1), how near its top (0 to 1), and which way one looks. */
export function climbAt(R: Road | undefined, m: number): { on: number; top: number; az: number } {
  const c = R?.climbs?.find((c) => m >= c.from - 40 && m <= c.to + 40);
  if (!c) return NOT;
  const u = Math.max(0, Math.min(c.look.length - 1.001, ((m - c.from) / (c.to - c.from)) * (c.look.length - 1))),
    i = Math.floor(u);
  return { on: smooth(c.from - 40, c.from + 50, m) * (1 - smooth(c.to - 50, c.to + 40, m)), top: Math.exp(-(((m - c.top) / 26) ** 2)), az: c.look[i] + (c.look[i + 1] - c.look[i]) * (u - i) };
}
const NOT = { on: 0, top: 0, az: 0 };
/** How fast one goes there who would go `v` elsewhere: no faster than one can follow its bends, and slowly by the place one came for. */
export const climbPace = (v: number, c: { on: number; top: number }) => (v + (Math.min(v, 15) - v) * c.on) * (1 - 0.7 * c.top);
/** And how far behind the way the eye comes (s): closer, or it would fly past the bends. */
export const climbBehind = (c: { on: number }) => BEHIND - 0.25 * c.on;
/** How fast one goes at a metre of the road who would go `v` elsewhere (and `own` on the level), and how far behind the way the eye comes there (s): slower and closer on the climb and on a deck. (For the walk, its look ahead and the checks.) */
export const goes = (R: Road | undefined, m: number, v: number, own: number) => deckPace(R, m, climbPace(v, climbAt(R, m)), own),
  comes = (R: Road | undefined, m: number) => Math.min(climbBehind(climbAt(R, m)), BEHIND - 0.3 * closely(R, m));
/** `climb`: the path up to a high place, which the road goes by (climb.ts). It is found on the land without it, and then led over it: so it is the same road before the path is cut and after. */
export function road(j: Journey, total: number, places: Spot[], climbs: Climb[] = [], gorge?: Gorge): Road {
  const R = uncut(() => level(j, total));
  // (first the canyon's lookout: the climbs are found on a road that goes there already)
  lookout(R);
  tunnel(R);
  // (the last first: each is told in metres of the road without any)
  for (const c of climbs.slice().sort((a, b) => b.from - a.from)) if (c.to < R.at[R.at.length - 1]) over(R, c);
  if (gorge) crossing(R, gorge);
  bridges(R);
  R.spurs = places.map((p) => (p.on === undefined ? spur(R, p) : undefined));
  return R;
}
/** Leads the road along another path between two metres of it. Where that begins and ends now, and where every other metre of the road has gone. */
function through(R: Road, path: Way, from: number, to: number): { a: number; b: number; first: number } {
  const before = piece(R, 0, from),
    after = piece(R, to, R.at[R.at.length - 1]),
    way = even([...before.slice(0, -1), ...path, ...after.slice(1)]),
    at = cumulativeOf(way),
    a = at[before.length - 1],
    b = at[before.length + path.length - 2],
    // (what lies along the piece it takes the place of, lies along the path)
    of = (m: number) => (m <= from ? Math.min(m, a) : m >= to ? b + m - to : a + ((m - from) / (to - from)) * (b - a));
  R.way = way;
  R.at = at;
  R.knots = R.knots.map(([m, d]) => [of(m), d]);
  // (what the road goes over already lies elsewhere along it now)
  R.climbs &&= R.climbs.map((c) => ({ ...c, from: of(c.from), top: of(c.top), to: of(c.to) }));
  R.decks &&= R.decks.map((d) => ({ ...d, from: of(d.from), mid: of(d.mid), to: of(d.to) }));
  return { a, b, first: before.length - 1 };
}
/** Leads the road over a climb. */
function over(R: Road, c: Climb) {
  const { a, b, first } = through(R, c.path.map(([x, z]): [number, number] => [x, z]), c.from, c.to);
  R.climbs = [{ from: a, top: R.at[first + c.top], to: b, az: c.az, look: c.look }, ...(R.climbs ?? [])].sort((c, d) => c.from - d.from);
}
/** A trunk that has fallen over a gorge of the giant forest (the model tells its way itself: x along it, 0 at its middle), and how fast one goes on it at most, at 1x and at 30x (m/s; the Vista lead, 2026-12-25), and on the rope bridge. */
const SPAN = 34,
  TRUNK = giantWay(SPAN),
  ON_TRUNK: Deck["pace"] = [1.35, 5],
  ON_ROPES: Deck["pace"] = [0.9, 10],
  /** The road runs up to a deck and away from it as straight as it lies, for so many metres; and turns to that from so far off. */
  STRAIGHT = 6,
  BEND = 50;
/** Where the day's gorge is to be, across a road that is known: in the giant forest, away from the views and from the climb, and not where its bottom would lie below the sea. (Once, when the day's file is made: a page
 * that finds none has a day without.) */
export const gorge = (R: Road, places: Spot[]): Gorge | undefined => {
  const last = places.length ? metreOf(R, places[places.length - 1].at) : 0,
    dry = (x: number, z: number) => {
      const h = ground(x, z);
      return G.level > h;
    };
  return gorgeAt(R, ground, dry, (s, x, z) => s > 300 && s < last - 300 && !R.climbs?.some((c) => s > c.from - 300 && s < c.to + 300) && BIOMES[biomeAt(x, z)]?.name === "Giant forest" && places.every((p) => Math.hypot(p.x - x, p.z - z) > 200) && ground(x, z) > 24);
};
/** Where a road that is known goes through the rice, and 40 m before and after: whoever grows it walks on a bank between the fields, and so does the road. (Once, when the day's file is made, as the gorge: 2.6 km of the road of 20261225 lay
 * under two fingers' breadth of water, the Vista lead, 2026-12-25.) */
export function dams(R: Road): [number, number][][] {
  const out: [number, number][][] = [], rice = (s: number) => { const [x, z] = pointAt(R.way, R.at, s); return BIOMES[biomeAt(x, z)]?.name === "Rice terraces"; }, end = R.at[R.at.length - 1];
  let last = -1e9, a = -1;
  for (let s = 0; s <= end + 20; s += 10) {
    if (s <= end && rice(s)) (last = s), a < 0 && (a = Math.max(0, s - 40));
    else if (a >= 0 && (s - last > 80 || s > end)) out.push(piece(R, a, Math.min(end, last + 40)).map(([x, z]): [number, number] => [Math.round(x * 16) / 16, Math.round(z * 16) / 16])), (a = -1);
  }
  return out;
}
/** Where along the road one is nearest to a place; nothing if it goes by further off than `most`. */
function nearestOn(R: Road, x: number, z: number, most: number) {
  let s = 0,
    least = 1e9;
  for (let m = 0; m < R.at[R.at.length - 1]; m += least > 200 ? 100 : 0.5) {
    const [px, pz] = pointAt(R.way, R.at, m),
      off = Math.hypot(px - x, pz - z);
    if (off < least) (least = off), (s = m);
    else if (least < most && off > least + 60) break;
  }
  return least <= most ? s : undefined;
}
/** Lays the trunk over the gorge, and the road over that. */
function crossing(R: Road, g: Gorge) {
  const s = nearestOn(R, g.x, g.z, 20);
  if (s === undefined) return;
  const { from: x0, to: x1, ys, step } = TRUNK,
    a = s - SPAN / 2 - BEND,
    b = s + SPAN / 2 + BEND,
    p = (u: number): [number, number] => [g.x + g.dx * u, g.z + g.dz * u];
  lay(R, a, b, [pointAt(R.way, R.at, a), p(x0 - STRAIGHT), p(x0), p(x0 / 2), p(0), p(x1 / 2), p(x1), p(x1 + STRAIGHT), pointAt(R.way, R.at, b)], [
    { is: { kind: "trunk", site: `trunk:${g.rim.toFixed(2)}`, half: TRUNK.half, pace: ON_TRUNK }, at: [2, 4, 6], line: ys.map((h, i) => [...p(Math.min(x1, x0 + i * step)), g.rim + h]) },
  ]);
}
/** The canyon's lookout, a long piece of the plain that stands by itself: the road goes over to it on one rope bridge, along its top, and back to the rim over another further on. */
function lookout(R: Road) {
  const O = CAN?.lookout;
  if (!O) return;
  const { at: ss, thick, gap, by } = O,
    // the two ends: where each bridge is, and round it so far along the way and so far out
    ends = [ss - by, ss + by].map((q) => {
      const o = inCanyon(q, 0),
        s = o && nearestOn(R, o.x, o.z, 12),
        rim = rimAt(q);
      return o && s !== undefined ? { o, s, rim, w: Math.min(40, Math.max(14, rim - 6)), rope: ROPE(rim, gap), p: (on: number, out: number): [number, number] => [o.x + o.on[0] * on + o.out[0] * out, o.z + o.on[1] * on + o.out[1] * out] } : undefined;
    }),
    [A, B] = ends;
  if (!A || !B || B.s < A.s + by) return;
  const KS = [-0.5, -0.25, 0, 0.25, 0.5],
    // (it leaves the way in a bend as wide as there is room for, and comes back to it in one)
    leave = [-0.62, -0.3, -0.08].map((k, i) => A.p(k * A.w, [0.08, 0.3, 0.62][i] * A.w)),
    join = [0.08, 0.3, 0.62].map((k, i) => B.p(k * B.w, [0.62, 0.3, 0.08][i] * B.w)),
    // (along the middle of the rock: as far out as that is there)
    along = Array.from({ length: 9 }, (_, i) => ss - by + 22 + ((2 * by - 44) * i) / 8).map((q): [number, number] => { const o = inCanyon(q, rimAt(q) + gap + thick - 2)!; return [o.x, o.z]; }),
    top0 = [A.p(0, A.rim + gap + 4), A.p(2.5, A.rim + gap + 11), A.p(9, A.rim + gap + 16.5)],
    top1 = [B.p(-9, B.rim + gap + 16.5), B.p(-2.5, B.rim + gap + 11), B.p(0, B.rim + gap + 4)],
    path = [pointAt(R.way, R.at, A.s - A.w), ...leave, A.p(0, Math.min(A.rim - 6, A.w)), ...KS.map((k) => A.p(0, A.rope.out(k))), ...top0, ...along, ...top1, ...KS.map((k) => B.p(0, B.rope.out(-k))), B.p(0, Math.min(B.rim - 6, B.w)), ...join, pointAt(R.way, R.at, B.s + B.w)],
    line = (E: typeof A) => {
      const { span, at: high, out } = E.rope,
        y = ground(...E.p(0, E.rim - 4));
      return Array.from({ length: Math.ceil(span / 2) + 1 }, (_, i): [number, number, number] => {
        const u = Math.min(span / 2, -span / 2 + 2 * i);
        return [...E.p(0, out(u / span)), y + high(u)];
      });
    },
    is = { kind: "ropebridge", half: 0.55, pace: ON_ROPES },
    first = 5,
    second = first + 5 + top0.length + along.length + top1.length,
    at = lay(R, A.s - A.w, B.s + B.w, path, [
      { is, at: [first, first + 2, first + 4], line: line(A) },
      { is, at: [second, second + 2, second + 4], line: line(B).reverse() },
    ]),
    // (one looks out over the canyon as one goes over, along it and out on the rock, and on the way back along it, to where the road goes on)
    [from, there, on, top, off, to] = [0, first - 1, first + 5, first + 5 + top0.length + (along.length - 1) / 2, second - 1, path.length - 1].map(at),
    way = (E: typeof A) => Math.atan2(E.o.on[0], E.o.on[1]),
    bend = Math.atan2(Math.sin(way(B) - way(A)), Math.cos(way(B) - way(A))),
    side = Math.atan2(Math.sin(Math.atan2(A.o.out[0], A.o.out[1]) - way(A)), Math.cos(Math.atan2(A.o.out[0], A.o.out[1]) - way(A))),
    look = Array.from({ length: 61 }, (_, i) => from + ((to - from) * i) / 60).map((m) => way(A) + bend * smooth(on, off, m) + side * (smooth(from, there, m) - 0.55 * smooth(on, top, m) - 0.45 * smooth(top, (off + to) / 2, m)));
  R.climbs = [...(R.climbs ?? []), { from, top, to, az: way(A) + 0.45 * side, look }].sort((c, d) => c.from - d.from);
}
/** Through the glowing caves the road goes by the caves' own line: a bend before the hall, over its lake, and a bend back out (caves.ts). */
function tunnel(R: Road) {
  const land = "Glowing caves", at = (s: number): [number, number] | undefined => { const o = placed(land, s, caveLine(s)); return o && [o.x, o.z]; }, p = at(CAVE.mouth - 60), q = at(CAVE.out + 60);
  if (!p || !q) return;
  const a = nearestOn(R, ...p, 12), b = nearestOn(R, ...q, 12);
  if (a === undefined || b === undefined || b < a) return;
  lay(R, a, b, [pointAt(R.way, R.at, a), ...Array.from({ length: 1 + Math.round((CAVE.out - CAVE.mouth + 80) / 20) }, (_, i, l = Math.round((CAVE.out - CAVE.mouth + 80) / 20)) => at(CAVE.mouth - 40 + ((CAVE.out - CAVE.mouth + 80) * i) / l)!), pointAt(R.way, R.at, b)], []);
}
/** Leads the road along another path between two metres of it, which goes over decks: `at` says by which of its points each begins, has its middle and ends. */
function lay(R: Road, a: number, b: number, path: Way, over: { is: Pick<Deck, "kind" | "site" | "half" | "pace" | "stones">; at: [number, number, number]; line: [number, number, number][] }[]): (k: number) => number {
  const got = through(R, even(path), a, b),
    at = (k: number) => R.at[got.first + k];
  R.decks = [
    ...(R.decks ?? []),
    ...over.map(({ is, at: [i, m, k], line }) => ({ ...is, from: at(i), mid: at(m), to: at(k), line: line.map(([x, z, y]): [number, number, number] => [...even([[x, z]])[0], Math.round(y * 100) / 100]) })),
  ].sort((c, d) => c.from - d.from);
  return at;
}
/** The stones over a gap, from one edge to the other (`base`: what is to be added to the heights newlands.ts gives them), and the line the eye takes over them, which rises and sinks as they do, but softly. */
function leapt(ends: [number, number], base: number, at: (s: number, d: number) => [number, number] | undefined, n: number, on: (k: number) => [number, number]): Deck["stones"] {
  const cm = (v: number) => Math.round(v * 100) / 100,
    /* (the last level ground at each end, as it is drawn: a cliff has a point every 2 m, and is straight between) */ edges = ends.map((m, i): [number, number, number, number] => {
      const [x0, z0] = at(m, 0)!, [x1, z1] = at(ends[1 - i], 0)!, l = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / l, uz = (z1 - z0) / l, land = (x: number, z: number) => onTop(() => ground(x, z)), coarse = (x: number, z: number) => { const i = Math.floor(x / 2), j = Math.floor(z / 2), u = x / 2 - i, v = z / 2 - j, h = (a: number, b: number) => land((i + a) * 2, (j + b) * 2); return (h(0, 0) * (1 - u) + h(1, 0) * u) * (1 - v) + (h(0, 1) * (1 - u) + h(1, 1) * u) * v; };
      let t = -5; for (; t < 4; t += 0.1) if ([-0.6, 0, 0.6].some((d) => [land, coarse].some((f) => { const h = (q: number) => f(x0 + ux * q - uz * d, z0 + uz * q + ux * d); return Math.abs(h(t + 0.1) - h(t - 0.4)) > 0.12; }))) break;
      const x = x0 + ux * (t - 1.5), z = z0 + uz * (t - 1.5); return [cm(x), cm(z), cm(land(x, z)), 1.5];
    }),
    /* (from edge to edge, straight; `right`: the way's own right side) */ far = Math.hypot(edges[1][0] - edges[0][0], edges[1][1] - edges[0][1]), long = far - 3, fx = (edges[1][0] - edges[0][0]) / far, fz = (edges[1][1] - edges[0][1]) / far, aside = at(ends[0], 1)!, mid = at(ends[0], 0)!, hand = (aside[0] - mid[0]) * -fz + (aside[1] - mid[1]) * fx > 0 ? 1 : -1,
    all = [edges[0], ...STONES(long, hand).map((o): [number, number, number, number] => { const u = 1.5 + o.u; return [cm(edges[0][0] + fx * u - fz * hand * o.d), cm(edges[0][1] + fz * u + fx * hand * o.d), cm(base + o.h), o.r]; }), edges[1]],
    line = Array.from({ length: n + 1 }, (_, i): [number, number, number] => {
      const [x, z] = on(i / n);
      let w = 0, y = 0;
      for (const [a, b, h] of all) { const k = Math.exp(-(((a - x) ** 2 + (b - z) ** 2) / 98)); (w += k), (y += k * h); }
      return [cm(x), cm(z), cm(y / w)];
    });
  return { site: `stones:${all.slice(1, -1).map((o) => o.map((v) => v.toFixed(2)).join(",")).join(";")}`, line, all };
}
/** From one floating island to the next, over the clefts in the cliff, and over the inner gorge of the great canyon, on bridges of rope and planks: the road lies straight there already (newlands.ts, lands/canyon.ts), so they are only laid under it. */
function bridges(R: Road) {
  const isles = "Floating islands", X = CAN?.crossing;
  // (on an island a bridge lies on the last step before the edge, which is just where it is told to be. The cliff is drawn from a point every 2 m and gives way so much before its edge: there it lies two steps back)
  const last = BRIDGES.length - 1,
    all = [...BRIDGES.map(([a, b, sag], i) => ({ land: isles, a: a + (i ? 1 : -2), b: b - (i < last ? 1 : -2), sag, in: [i ? 1 : 2, i < last ? 1 : 2] })), ...PLANKS.map(([a, b]) => ({ land: isles, a: a - 2, b: b + 2, sag: 0.035 * (b - a + 4), in: [2, 2] })), ...(X ? (X.pillar ? [[X.at - X.gap - 3, X.at - X.pillar + 3], [X.at + X.pillar - 3, X.at + X.gap + 3]] : [[X.at - X.gap - 3, X.at + X.gap + 3]]).map(([a, b]) => ({ land: "Great canyon", a, b, sag: 0.042 * (b - a), in: [2, 2] })) : [])];
  for (const { land, a, b, sag, in: back } of all) {
    const at = (s: number): [number, number] | undefined => { const o = placed(land, s, 0); return o && [o.x, o.z]; },
      p = at(a),
      q = at(b);
    if (!p || !q) continue;
    const s = nearestOn(R, ...p, 4),
      t = nearestOn(R, ...q, 4);
    if (s === undefined || t === undefined || t < s) continue;
    const span = Math.hypot(q[0] - p[0], q[1] - p[1]),
      hang = ropeWay(span, sag),
      n = Math.ceil(span / 2),
      on = (k: number): [number, number] => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k],
      // (each end some hands over the level ground there: so high that it does not hang into the turf before the edge, above all at the upper end)
      [ha, hb] = [a - 2, b + 2].map((m) => onTop(() => ground(...at(m)!))),
      rise = (hb - ha) / span,
      over = (k: 0 | 1) => Math.max(ROPE(0, 1).up, 0.06 + back[k] * ((4 * sag) / span + (k ? rise : -rise))),
      ya = ha + over(0),
      yb = hb + over(1),
      // (the last gap has stones as well, for who can leap)
      stones = land === isles && b === BRIDGES[last][1] + 2 && a === BRIDGES[last][0] + 1 ? leapt([a - 2.5, b + 0.5], ha - aloftWay(a - 2), (m, d) => { const o = placed(land, m, d); return o && [o.x, o.z]; }, n, on) : undefined;
    lay(R, s - STRAIGHT, t + STRAIGHT, [pointAt(R.way, R.at, s - STRAIGHT), p, on(0.5), q, pointAt(R.way, R.at, t + STRAIGHT)], [
      { is: { kind: "ropebridge", site: `ropes:${[...p, ya, ...q, yb, sag].map((v) => v.toFixed(2)).join(",")}`, half: 0.55, pace: ON_ROPES, ...(stones && { stones }) }, at: [1, 2, 3], line: Array.from({ length: n + 1 }, (_, i) => [...on(i / n), ya + ((yb - ya) * i) / n + hang(span * (i / n - 0.5))]) },
    ]);
  }
}
const BEYOND = 2500;
/** A way as far as where it comes nearest to a place, in its last two thirds. */
function upTo(w: Way | null, p?: [number, number]): Way | null {
  if (!w || !p || w.length < 9) return w;
  let least = 1e9, at = w.length - 1;
  for (let i = Math.ceil(w.length / 3); i < w.length; i++) { const d = Math.hypot(w[i][0] - p[0], w[i][1] - p[1]); if (d < least) (least = d), (at = i); }
  return w.slice(0, at + 1);
}
/** Two places of the road that lie so near each other (m), with so much of it between them, belong to a dead end, or to a loop for nothing: one steps across. Not up or down a slope steeper than this, nor over a wall or through
 * water; and not longer a piece than this, which would leave out a country. */
const ACROSS = 48,
  BETWEEN = 90,
  STEEP = 0.4,
  LOOP = 7000,
  /** A longer one than this is only left out if so much of it is a fold: a round through new country is worth its way. */
  SHORT = 600,
  FOLD = 0.5;
/** How much of the road between two of its places is a fold (0 to 1): from there on, out and back side by side, each step out opposite one back. (A road that winds down a slope lies beside itself too, and goes on.) */
function fold(way: Way, at: number[], i: number, k: number): number {
  const a = at[i], b = at[k], half = (b - a) / 2, p = (m: number) => pointAt(way, at, m);
  let t = 0;
  for (; t < half - 8; t += 16) {
    const [x, z] = p(a + t);
    let near = false;
    for (let u = Math.max(0, t - 96); u <= Math.min(b - a, t + 96) && !near; u += 16) { const [c, d] = p(b - u); near = Math.hypot(c - x, d - z) < 62; }
    if (!near) break;
  }
  return Math.min(1, t / half);
}
function uncoiled(way: Way, knots: [number, number][], j: Journey | undefined, led: [number, number][]): Way {
  // (a country that is laid along the way itself is left as it is)
  const held = led.map(([a, b]) => [a, b].map((s) => pointAt(j!.coarse, j!.coarseAt, s)));
  for (let go = 0; go < 60; go++) {
    const at = cumulativeOf(way), cells = new Map<number, number[]>(), key = (x: number, z: number) => Math.floor(x / ACROSS) * 1e5 + Math.floor(z / ACROSS),
      parts = held.map(([p, q]) => [p, q].map((o) => at[way.reduce((k, w, i) => (Math.hypot(w[0] - o[0], w[1] - o[1]) < Math.hypot(way[k][0] - o[0], way[k][1] - o[1]) ? i : k), 0)]));
    way.forEach(([x, z], i) => { const k = key(x, z), l = cells.get(k); l ? l.push(i) : cells.set(k, [i]); });
    // (the longest first: what lies in it goes with it)
    let best: [number, number] | undefined, long = 0;
    for (let i = 1; i < way.length - 2; i++) {
      const [x, z] = way[i];
      for (let a = -1; a <= 1; a++)
        for (let b = -1; b <= 1; b++)
          for (const k of cells.get(key(x + a * ACROSS, z + b * ACROSS)) ?? []) {
            const all = at[k] - at[i], d = Math.hypot(way[k][0] - x, way[k][1] - z);
            if (all < BETWEEN + 2 * d || all > LOOP || all - d <= long || d > ACROSS || k > way.length - 3 || parts.some(([p, q]) => at[k] > p - 40 && at[i] < q + 40)) continue;
            if (Math.abs(ground(x, z) - ground(...way[k])) > STEEP * d + 1 || walls([way[i], way[k]]).length || [0.25, 0.5, 0.75].some((t) => { const h = ground(x + (way[k][0] - x) * t, z + (way[k][1] - z) * t); return G.level > h; })) continue;
            if (all > SHORT && fold(way, at, i, k) < FOLD) continue;
            (best = [i, k]), (long = all - d);
          }
    }
    if (!best) break;
    const [i, k] = best,
      gone = way.slice(0, i + 1), a = at[i], b = at[k], d = Math.hypot(way[k][0] - way[i][0], way[k][1] - way[i][1]);
    append(gone, way.slice(k));
    // (the day's own metres go by it evenly)
    for (let q = knots.length - 1; q > 0; q--) { if (knots[q][0] > a && knots[q][0] < b) knots.splice(q, 1); else if (knots[q][0] >= b) knots[q] = [knots[q][0] - (b - a) + d, knots[q][1]]; }
    way = gone;
  }
  // (and wherever it turns about and goes back on its own line, it does not go there at all: where one country's own path began it went 70 m too far, back, and the same 70 m a third time, trial day, 22.95 km. That may be in a country laid along the
  // way itself, too, for nothing of its line is lost)
  for (let go = 0; go < 40; go++) {
    const at = cumulativeOf(way), p = (m: number) => pointAt(way, at, m), end = at[at.length - 1];
    let cut: [number, number] | undefined;
    for (let i = 2; i < way.length - 2 && !cut; i++) {
      const [ax, az] = p(at[i] - 6), [bx, bz] = p(at[i] + 6), [x, z] = way[i];
      if ((x - ax) * (bx - x) + (z - az) * (bz - z) > -0.85 * Math.hypot(x - ax, z - az) * Math.hypot(bx - x, bz - z)) continue;
      let t = 6;
      while (at[i] - t - 4 > 0 && at[i] + t + 4 < end && Math.hypot(p(at[i] - t - 4)[0] - p(at[i] + t + 4)[0], p(at[i] - t - 4)[1] - p(at[i] + t + 4)[1]) < 5) t += 4;
      if (t >= 14) cut = [at[i] - t, at[i] + t];
    }
    if (!cut) break;
    const [a, b] = cut, d = Math.hypot(p(a)[0] - p(b)[0], p(a)[1] - p(b)[1]);
    way = [...way.filter((_, i) => at[i] < a - 1), p(a), ...way.filter((_, i) => at[i] > b + 1)];
    for (let q = knots.length - 1; q > 0; q--) { if (knots[q][0] > a && knots[q][0] < b) knots.splice(q, 1); else if (knots[q][0] >= b) knots[q] = [knots[q][0] - (b - a) + d, knots[q][1]]; }
  }
  // (smoothing where it was joined has moved its metres a little)
  const all = cumulativeOf(way), end = all[all.length - 1], was = knots[knots.length - 1][0];
  knots.forEach((q, i) => (knots[i] = [(q[0] * end) / was, q[1]]));
  return way;
}
function level(j: Journey, total: number): Road {
  let way: Way = [pointAt(j.coarse, j.coarseAt, 0)],
    at = [0];
  const knots: [number, number][] = [[0, 0]];
  // (in whole pieces of 2.5 km; and where a country is laid along the planned way itself, a coast, a canyon, along just that and nowhere else)
  const led = land().route?.led ?? [];
  for (let c = 0; c < total - 1; ) {
    const on = led.find(([a, b]) => c >= a - 1 && c < b - 1),
      to = Math.min(total, on ? on[1] : c + 2500, ...led.map(([a]) => (a > c + 1 ? a : 1e9))),
      [x, z] = way[way.length - 1],
      // (over no wall, if there is a way round; wading where there is no other way)
      firm = { tail: way.length > 1 ? tailOf(way) : [], closely: true },
      // (each piece looks some way beyond its end, and is cut off where it goes by that. It had to come to just that point of the plan, wherever that lay: into a nook, and the next piece out of it again, at 5, 25, 35 km
      // of the day: the owner, 2026-12-25, "sometimes we go into a dead end and backtrack")
      past = on ? to : Math.min(total, to + BEYOND, ...led.map(([a]) => (a > c + 1 ? a : 1e9))),
      w = on
        ? Array.from({ length: Math.round((to - c) / 16) + 1 }, (_, i, n = Math.round((to - c) / 16)) => pointAt(j.coarse, j.coarseAt, c + ((to - c) * i) / n))
        : upTo(refine(j, x, z, past, SHORE, false, firm) ?? refine(j, x, z, past, SHORE, true, firm), past > to ? pointAt(j.coarse, j.coarseAt, to) : undefined);
    c = to;
    if (!w || w.length < 2) continue;
    if (way.length < 2) way = w;
    else append(way, w);
    at = cumulativeOf(way);
    knots.push([at[at.length - 1], c]);
  }
  // (and where it still goes in somewhere and comes out beside itself, it is not led in there)
  way = uncoiled(way, knots, led.length ? j : undefined, led);
  at = cumulativeOf(way);
  // (the knots are told by the points: how far along the road each piece ends)
  const ends = knots.map(([m]) => Math.max(0, at.findIndex((v) => v >= m - 1e-6)));
  way = even(way);
  at = cumulativeOf(way);
  return { way, at, knots: knots.map(([, d], i) => [at[ends[i]], d]), spurs: [], to: total };
}
/** The piece of the road between two places on it. */
export const piece = (R: Road, a: number, b: number): Way => [pointAt(R.way, R.at, a), ...R.way.filter((_, i) => R.at[i] > a + 0.5 && R.at[i] < b - 0.5), pointAt(R.way, R.at, b)];
/** How hard a lane is to walk: its sharpest turn over some 50 m (radians), its steepest piece, and whether it goes through water. */
function hard(w: Way): number {
  let turn = 0,
    steep = 0,
    wet = 0,
    was = ground(...w[0]);
  for (let i = 1; i < w.length; i++) {
    const [ax, az] = w[i - 1],
      [bx, bz] = w[i],
      l = Math.hypot(bx - ax, bz - az),
      n = Math.max(1, Math.ceil(l / 8));
    for (let k = 1; k <= n; k++) {
      const h = ground(ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n);
      if (G.level > h) wet++;
      if (l > 4) steep = Math.max(steep, Math.abs(h - was) / (l / n));
      was = h;
    }
    if (i > 2 && i + 1 < w.length) {
      const a = Math.atan2(az - w[i - 3][1], ax - w[i - 3][0]),
        b = Math.atan2(w[i + 1][1] - az, w[i + 1][0] - ax);
      turn = Math.max(turn, Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a))));
    }
  }
  return Math.max(0, turn - 0.8) + 2 * Math.max(0, steep - 0.3) + (wet ? 2 + 0.1 * wet : 0);
}
/** The stretches of road that decks take up, from the first to the last of those that lie close together (over a bridge and back). */
export function held(R: Road): [number, number][] {
  const l: [number, number][] = [];
  for (const d of R.decks ?? []) {
    const last = l[l.length - 1];
    if (last && d.from < last[1] + 250) last[1] = d.to;
    else l.push([d.from, d.to]);
  }
  return l;
}
/** Whether a place of the way lies in the land of cliff paths and floating islands. */
export const sheer = (x: number, z: number) => tops().length > 0 && ["Floating islands", "Cloud valley"].includes(BIOMES[onTop(() => biomeAt(x, z))]?.name ?? "");
/** From a place beside the road to it, on and back: where it is reached on an easy lane, the nearest such. */
export function spur(R: Road, p: { x: number; z: number; at: number }): Spur | undefined {
  const end = R.at[R.at.length - 1],
    s = Math.min(end, Math.max(0, metreOf(R, p.at))),
    j: Journey = { coarse: R.way, coarseAt: R.at, stops: [] },
    [x, z] = pointAt(R.way, R.at, s);
  // (on the cliff paths and the islands one begins on the road itself: beside it is air, and a lane up from the valley's floor was looked for for 15 s)
  if (sheer(x, z)) return undefined;
  const far = 200 + Math.hypot(x - p.x, z - p.z),
    /** To the road, and some way along it, so that one comes to it in a bend and not at a corner; and where one is on it then. */
    lane = (by: 1 | -1): { l: Way; to: number } | undefined => {
      let best: { l: Way; to: number } | undefined,
        least = 1e9;
      for (const k of [1, 1.5, 0.7, 2.2, 3.2]) {
        let to = s + by * far * k;
        // (the climb is not missed by whoever begins shortly before it, nor by whoever comes back from beyond: they come to the road at its foot. The first film of it, 2026-12-25, walked past it in the valley)
        for (const c of R.climbs ?? []) {
          if (by > 0 && s < c.to && to > c.from - 10) to = Math.min(to, c.from - 10);
          if (by < 0 && s > c.from && to < c.to + 10) to = Math.max(to, c.to + 10);
        }
        // (nor is a deck: a lane that came to the road beyond it led round the gorge and past the trunk. Nor does one come to the road in the middle of it, nor between two over the same gap)
        for (const [from, till] of held(R)) {
          if (by > 0 && s < till && to > from - 40) to = Math.min(to, from - 40);
          if (by < 0 && s > from && to < till + 40) to = Math.max(to, till + 40);
        }
        if (to < ALONG || to > end - ALONG) continue;
        const w = refine(j, p.x, p.z, to, 1, false, { tail: [], tries: 20 }) ?? refine(j, p.x, p.z, to, 1, true, { tail: [], tries: 20 });
        if (!w || w.length < 2) continue;
        const l: Way = w.slice();
        append(l, by > 0 ? piece(R, to, to + ALONG) : piece(R, to - ALONG, to).reverse());
        l[0] = [p.x, p.z];
        const h = hard(l) + walls(l).length;
        if (h < least) (least = h), (best = { l, to: to + by * ALONG });
        if (h < 0.3) break;
      }
      return best;
    },
    on = lane(1),
    back = lane(-1);
  return on || back ? { on: on ? even(on.l) : [[p.x, p.z]], back: back ? even(back.l.reverse()) : [[p.x, p.z]], from: back?.to ?? s, to: on?.to ?? s } : undefined;
}
const ALONG = 130;
/** Where a small thing by the top of a climb is seen from the most places on the last 90 m up and just beyond, looking as one does there: on level ground beside the path. (Set 4.5 m before the top it lay under the lower edge
 * of the picture.) If from fewer than three, it stands close by the top, where one comes past it. */
function inSight(R: Road, c: NonNullable<Road["climbs"]>[number]): [number, number] | undefined {
  const [tx, tz] = pointAt(R.way, R.at, c.top),
    near = R.way.filter(([a, b]) => Math.hypot(a - tx, b - tz) < 160),
    eyes = Array.from({ length: 21 }, (_, k) => {
      const m = c.top - 90 + 6 * k, [x, z] = pointAt(R.way, R.at, m);
      return { x, y: ground(x, z) + 4.6, z, az: climbAt(R, m).az };
    }),
    turn = (a: number) => Math.abs(Math.atan2(Math.sin(a), Math.cos(a))),
    /** How uneven it is under it, if there is room for it. */
    room = (x: number, z: number) => {
      const lie = [[0, 0], [1.3, 0], [-1.3, 0], [0, 1.3], [0, -1.3]].map(([p, q]) => ground(x + p, z + q)), v = Math.max(...lie) - Math.min(...lie);
      return v < 0.85 && near.every(([p, q]) => Math.hypot(p - x, q - z) > 3.4) ? v : undefined;
    };
  let most = 2, best: [number, number] | undefined;
  for (const e of eyes)
    for (let a = 0; a < 24; a++)
      for (const r of [4.5, 6.5, 9]) {
        const x = e.x + r * Math.sin(a * 0.2618), z = e.z + r * Math.cos(a * 0.2618), v = room(x, z), h = ground(x, z);
        if (v === undefined) continue;
        const n = eyes.filter((o) => {
          const D = Math.hypot(x - o.x, z - o.z);
          if (D < 8 || D > 60 || turn(Math.atan2(x - o.x, z - o.z) - o.az) > 0.5 || (o.y - h - 1) / D > 0.38) return false;
          for (let q = 0.15; q < 0.95; q += 0.1) if (ground(o.x + (x - o.x) * q, o.z + (z - o.z) * q) > o.y + (h + 1.5 - o.y) * q) return false;
          return true;
        }).length - 0.5 * v;
        if (n > most) (most = n), (best = [x, z]);
      }
  if (best) return best;
  let least = 1.2;
  for (let a = -5; a <= 5; a++)
    for (const r of [4.5, 5.5, 7]) {
      const x = tx + r * Math.sin(c.az + a * 0.26), z = tz + r * Math.cos(c.az + a * 0.26), v = room(x, z);
      if (v !== undefined && Math.abs(ground(x, z) - ground(tx, tz)) < 1 && v + 0.03 * Math.abs(a) + 0.02 * r < least) (least = v + 0.03 * Math.abs(a) + 0.02 * r), (best = [x, z]);
    }
  return best;
}

/** All that is built along the road, from the day's beginning to its end: one every kilometre or two of a country, as `works.ts` had them follow one another from wherever one came to. Nothing stands
 * where one goes from a place to the road, nor round a place, for each was chosen for its view as it is. */
export function plots(R: Road, places: Spot[], seed: number): Plot[] {
  const out: Plot[] = [],
    end = R.at[R.at.length - 1];
  // (what has its one place in a new country stands there before anything else is thought of)
  for (const name of marksHere()) {
    const l = marksOf(name)!;
    if (!l.length) continue;
    const x = l.reduce((a, p) => a + p.x, 0) / l.length, z = l.reduce((a, p) => a + p.z, 0) / l.length;
    let s = 0, least = 1e9;
    for (let k = 0; k < R.way.length; k += 2) { const o = Math.hypot(R.way[k][0] - x, R.way[k][1] - z); if (o < least) (least = o), (s = R.at[k]); }
    // (each is known by where it stands along the road: no two at the same metre)
    while (out.some((q) => q.s === s)) s += 0.5;
    out.push({ s, seed: 1 + out.length, nth: 0, kind: "mark", as: `mark:${name}`, x, z, r: l.reduce((a, p) => Math.max(a, p.r + Math.hypot(p.x - x, p.z - z)), 0) });
  }
  // (at the top of each climb something small that others left there, beside the path and toward the view: no two alike in a day. Not where a deck leads: that place has its own)
  (R.climbs ?? []).forEach((c, k) => {
    if (R.decks?.some((d) => d.mid > c.from && d.mid < c.to)) return;
    const best = inSight(R, c);
    const first = Math.floor(4 * hash2(seed, 5, 877));
    if (best) out.push({ s: c.top, seed: 1 + out.length, nth: 0, kind: "mark", as: `mark:lookout:${((first + k) % 4) + 4 * (k & 1)}:${c.az.toFixed(3)}:${best[0].toFixed(2)}:${best[1].toFixed(2)}`, x: best[0], z: best[1], r: 2.4 });
  });
  // (what one walks on is built too)
  for (const d of R.decks ?? []) {
    if (!d.site) continue;
    const [x, z] = pointAt(R.way, R.at, d.mid);
    out.push({ s: d.mid, seed: 1 + (Math.floor(Math.abs(x * 3.1 + z * 1.7)) % 60000), nth: 0, kind: "deck", as: d.site, x, z, r: (d.to - d.from) / 2 + 2 });
  }
  // (and floating islands, those one goes over and those one only sees)
  tops().forEach((t, k) => {
    const s = nearestOn(R, t.x, t.z, 700);
    if (s !== undefined) out.push({ s: s + 0.01 * k, seed: 1 + k, nth: 0, kind: "isle", as: `isle:${k}`, x: t.x, z: t.z, r: t.reach - LEDGE });
  });
  // (and what each of the older countries has that is great: where it is seen best. Not on a climb nor by a deck, and not right before one of the day's places)
  let at1 = NaN, near1: Way = []; const lanesAt = (s: number) => (s === at1 ? near1 : ((at1 = s), (near1 = clearOf(R, s))));
  for (const w of wondersOn(R, seed, (s, x, z, r) => !R.climbs?.some((c) => s > c.from - 60 && s < c.to + 60) && !held(R).some(([a, b]) => s > a - 90 && s < b + 90) && places.every((p) => Math.hypot(p.x - x, p.z - z) > r + 45) &&
    out.every((q) => Math.hypot(q.x - x, q.z - z) > r + q.r + 60) && (r < 0 || lanesAt(s).every(([a, b]) => Math.hypot(a - x, b - z) > r + 4)))) out.push({ s: w.s, seed: 1 + out.length, nth: 0, kind: "mark", as: w.as, x: w.x, z: w.z, r: w.r });
  for (const w of crewsOn(R, seed, (s, x, z, r) => !R.climbs?.some((c) => s > c.from - 30 && s < c.to + 30) && out.every((q) => Math.hypot(q.x - x, q.z - z) > r + q.r + 25) && lanesAt(s).every(([a, b]) => Math.hypot(a - x, b - z) > r)))
    out.push({ s: w.s, seed: 1 + out.length, nth: 0, kind: "mark", as: w.as, x: w.x, z: w.z, r: w.r });
  const marks = out.length;
  let s = 160 + 200 * hash2(seed, 1, 827),
    nth = Math.floor(5 * hash2(seed, 3, 827)),
    // (what stood in the way of a lane or of something else is tried for a little further on, and nothing else in its place: a hamlet is refused far more often than a cairn, and a floating rock hardly ever,
    // so there would be fewer of the one and twice as many of the other than there were)
    as: string | undefined,
    tries = 0;
  while (s + 80 < end) {
    // (nobody builds on the climb, and nothing stands before the view from it)
    const up = R.climbs?.find((c) => s > c.from - 60 && s < c.to + 60);
    if (up) {
      s = up.to + 60 + 1;
      continue;
    }
    // (nor on a deck, nor right before it)
    const deck = held(R).find(([from, till]) => s > from - 70 && s < till + 70);
    if (deck) {
      s = deck[1] + 70 + 1;
      continue;
    }
    const [x, z] = pointAt(R.way, R.at, s),
      own = 1 + (Math.floor(Math.abs(x * 3.1 + z * 1.7)) % 60000),
      near = clearOf(R, s),
      it = site(stretch(R, s), own, as, true, nth, near),
      // (what is built looks for its room beside all lanes by itself; but boats lie where the water is, and somebody may wade there)
      free =
        it &&
        (it.floats || it.clear.every(([u, v, r]) => near.every(([a, b]) => Math.hypot(u - a, v - b) > r - 0.9))) &&
        places.every((p) => Math.hypot(p.x - it.x, p.z - it.z) > it.r + 110) &&
        out.every((q) => Math.hypot(q.x - it.x, q.z - it.z) > it.r + q.r + 40);
    if (it && free) {
      out.push({ s, seed: own, nth, kind: it.kind, ...(as && { as }), x: it.x, z: it.z, r: it.r });
      if (it.kind === "great") nth++;
      (as = undefined), (tries = 0);
      s += 260 + 420 * hash2(own, 2, 827);
    } else {
      if (it) as ??= it.kind;
      if (as && ++tries > 8) (as = undefined), (tries = 0);
      s += 90;
    }
  }
  return marks ? out.sort((a, b) => a.s - b.s) : out;
}
/** The stretch of road something is built by, as `site` takes it. */
export const stretch = (R: Road, s: number): Way => Array.from({ length: 31 }, (_, i) => pointAt(R.way, R.at, s + (i - 15) * 6));

/** The road in few words, for the day's file (pack.ts), and out of them again: its points as sixteenths of a metre, each by how far it is from the one before. */
export const shut = (R: Road) => ({ ...R, at: undefined, way: steps(R.way), spurs: R.spurs.map((u) => (u ? { ...u, back: steps(u.back), on: steps(u.on) } : null)) });
export const unshut = (o: ReturnType<typeof shut>): Road => {
  const way = points(o.way);
  return { way, at: cumulativeOf(way), knots: o.knots, to: o.to, ...(o.climbs && { climbs: o.climbs }), ...(o.decks && { decks: o.decks }), spurs: o.spurs.map((u) => (u ? { ...u, back: points(u.back), on: points(u.on) } : undefined)) };
};
const steps = (w: Way) => w.flatMap(([x, z], i) => [Math.round((x - (w[i - 1]?.[0] ?? 0)) * 16), Math.round((z - (w[i - 1]?.[1] ?? 0)) * 16)]),
  points = (l: number[]): Way => {
    let [x, z] = [0, 0];
    return Array.from({ length: l.length / 2 }, (_, i) => [(x += l[2 * i]) / 16, (z += l[2 * i + 1]) / 16]);
  };

/** The road as one walks it who begins at a place: metres are counted from there, and back from there below nothing. */
export interface Led {
  way: Way;
  wayAt: number[];
  /** So much of it lies behind the place. */
  past: number;
  /** Metres from the place, and along the day's walk as planned; and metres from the place, and along the road. */
  knots: [number, number][];
  stones: [number, number][];
  /** The lane from the place to the road, if it is none of the day's places: nothing grows on that either. */
  lane?: Way;
}
export function lead(R: Road, p: { x: number; z: number; at: number; on?: number }, u?: Spur): Led {
  const end = R.at[R.at.length - 1],
    s = Math.min(end, Math.max(0, p.on ?? metreOf(R, p.at))),
    { back, on, from, to } = u ?? { back: [], on: [], from: s, to: s },
    before = [...piece(R, 0, from), ...(back.length > 1 ? back.slice(1) : on.length > 1 ? [[p.x, p.z] as [number, number]] : [])],
    after = [...on.slice(0, -1), ...piece(R, to, end)],
    way = [...before, ...after.slice(1)],
    wayAt = cumulativeOf(way),
    past = wayAt[before.length - 1],
    // (where the lane from the place comes to the road, and where that from the road leaves it)
    last = cumulativeOf(on.length > 1 ? on : [[0, 0]]).pop()!,
    first = cumulativeOf(back.length > 1 ? back : [[0, 0]]).pop()!,
    // (the lanes go along the road for their last piece, `spur`: from there on it is the road's own metres, or whoever comes over a deck there would be told he is not on it yet)
    stones = ([[-first - from, 0], [-first, from], ...(first > ALONG ? [[ALONG - first, from + ALONG]] : []), [0, s], ...(last > ALONG ? [[last - ALONG, to - ALONG]] : []), [last, to], [last + end - to, end]] as [number, number][]).filter((m, i, l) => !i || (m[0] > l[i - 1][0] + 1e-3 && m[1] > l[i - 1][1] + 1e-3)),
    of = (m: number) => across(stones, m, 1),
    knots = [...R.knots.filter(([m]) => m < from - 1), [from, dayOf(R, from)], [s, p.at], [to, dayOf(R, to)], ...R.knots.filter(([m]) => m > to + 1)]
      .map(([m, d]): [number, number] => [of(m), d])
      .filter((k, i, l) => !i || (k[0] > l[i - 1][0] + 1e-3 && k[1] > l[i - 1][1]));
  return { way, wayAt, past, knots, stones };
}
/** How far along the road one is, so many metres from the place; and the other way about. */
export const markOf = (stones: Led["stones"], along: number) => across(stones, along, 0),
  alongOf = (stones: Led["stones"], mark: number) => across(stones, mark, 1);
/** Every lane of the day that comes into a square of the world: nothing grows on them. (One after another in one list, parted by a point that is nowhere.) */
export function lanes(R: Road, x0: number, z0: number, span: number, more: Way[] = []): Way {
  return [R.way, ...R.spurs.flatMap((u) => (u ? [[...u.back, ...u.on]] : [])), ...more].flatMap((l) => {
    const inside = l.map(([a, b]) => a > x0 - 20 && a < x0 + span + 20 && b > z0 - 20 && b < z0 + span + 20);
    return inside.includes(true) ? [...l.slice(Math.max(0, inside.indexOf(true) - 1), inside.lastIndexOf(true) + 2), [NaN, NaN] as [number, number]] : [];
  });
}
/** Where nothing may be built round a metre of the road: all lanes of the day that come near it, now or later, and the line the eye takes along them at 30x, for it cuts the bends (glide.ts). Asked once more when
 * a thing is made, so that it stands where it was planned. */
export function clearOf(R: Road, s: number): Way {
  let all = kept.get(R);
  if (!all) {
    const six = (l: Way): Way => {
      const at = cumulativeOf(l);
      return Array.from({ length: Math.floor(at[at.length - 1] / 6) + 1 }, (_, i) => pointAt(l, at, i * 6));
    };
    all = [R.way, ...R.spurs.flatMap((u) => (u ? [u.back, u.on] : []))].filter((l) => l.length > 1).flatMap((l) => [...six(l), ...cut(l)]);
    kept.set(R, all);
  }
  const [x, z] = pointAt(R.way, R.at, s);
  return all.filter(([a, b]) => Math.hypot(a - x, b - z) < 420);
}
const kept = new WeakMap<Road, Way>();

/** How far off what is built is made (m), before it can well be made out: a house is some 8 m tall, 4 points of a picture 1080 high there; what is great 19 at most, 6 points; a floating rock 60 to 70, 10 points. */
export const AFAR = (kind: string) => (kind === "skystone" || kind === "isle" ? 9000 : kind === "great" || kind === "mark" ? 4000 : 2400);
/** Whether something planned at `s` metres of the road is to stand there for somebody at x, z, so far (`mark`) along the road. With `by` it asks whether it is so by so many metres' grace: what stands there goes
 * only when that is no longer true. (One rule for both. They were two, the one by the road and the other by the way one had come: on the lane from a place to the road they contradicted each other at one
 * metre in 300, and something 700 m off and more was made, dropped and made again without end, and all far shadows drawn anew each time.) */
export const stands = (q: { s: number; x: number; z: number; kind: string }, mark: number, x: number, z: number, by = 0) => {
  const d = Math.hypot(q.x - x, q.z - z),
    far = AFAR(q.kind);
  return far > 2400 ? d < far + by : q.s < mark + 2400 + by && (q.s > mark - 700 - by || d < 700 + by);
};

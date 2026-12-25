// The day's way as it is walked, found once for the whole day, and all that is built along it. So a day has one way, one row of houses, and the trees keep clear of the same lanes, whoever comes to it from
// wherever. (Till 2026-12-24 each arrival looked for a way of its own: two of them ran up to 700 m apart past the same place, and the houses with them.)
import { marksHere, marksOf } from "./marks";
import { hash2, smooth } from "../vista/common";
import type { Climb } from "../vista/bench";
import { type Journey, append, cumulativeOf, pointAt, refine, tailOf, walls } from "../vista/journey";
import { G, biomeAt, ground, land, uncut } from "../vista/land";
import { type Gorge, gorgeAt } from "../vista/gorge";
import { BIOMES } from "../../../engine/strata/biomes";
import { type Deck, closely, deckPace } from "./decks";
import { BEHIND, cut } from "./glide";
import { giantWay } from "../concept/models/painted-giant";
import { site } from "./sites";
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
/** How fast one goes at a metre of the road who would go `v` elsewhere, and how far behind the way the eye comes there (s): slower and closer on the climb and on a deck. (For the walk, its look ahead and the checks.) */
export const goes = (R: Road | undefined, m: number, v: number) => deckPace(R, m, climbPace(v, climbAt(R, m))),
  comes = (R: Road | undefined, m: number) => Math.min(climbBehind(climbAt(R, m)), BEHIND - 0.3 * closely(R, m));
/** `climb`: the path up to a high place, which the road goes by (climb.ts). It is found on the land without it, and then led over it: so it is the same road before the path is cut and after. */
export function road(j: Journey, total: number, places: Spot[], climbs: Climb[] = [], gorge?: Gorge): Road {
  const R = uncut(() => level(j, total));
  // (the last first: each is told in metres of the road without any)
  for (const c of climbs.slice().sort((a, b) => b.from - a.from)) if (c.to < R.at[R.at.length - 1]) over(R, c);
  if (gorge) crossing(R, gorge);
  R.spurs = places.map((p) => (p.on === undefined ? spur(R, p) : undefined));
  return R;
}
/** Leads the road along another path between two metres of it. Where that begins and ends now, and where every other metre of the road has gone. */
function through(R: Road, path: Way, from: number, to: number): { a: number; b: number; first: number; of: (m: number) => number } {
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
  return { a, b, first: before.length - 1, of };
}
/** The road goes another way before them: they lie elsewhere along it. */
const moved = (of: (m: number) => number) => (c: NonNullable<Road["climbs"]>[number]) => ({ ...c, from: of(c.from), top: of(c.top), to: of(c.to) });
/** Leads the road over a climb. */
function over(R: Road, c: Climb) {
  const { a, b, first, of } = through(R, c.path.map(([x, z]): [number, number] => [x, z]), c.from, c.to);
  R.climbs = [{ from: a, top: R.at[first + c.top], to: b, az: c.az, look: c.look }, ...(R.climbs ?? []).map(moved(of))];
}
/** A trunk that has fallen over a gorge of the giant forest (the model tells its way itself: x along it, 0 at its middle), and how fast one goes on it at most (m/s; the Vista lead, 2026-12-25). */
const SPAN = 34,
  TRUNK = giantWay(SPAN),
  SLOWLY = 5,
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
/** Lays the trunk over it, and the road over that. */
function crossing(R: Road, g: Gorge) {
  let s = 0,
    least = 1e9;
  for (let m = 0; m < R.at[R.at.length - 1]; m += least > 200 ? 100 : 0.5) {
    const [x, z] = pointAt(R.way, R.at, m),
      off = Math.hypot(x - g.x, z - g.z);
    if (off < least) (least = off), (s = m);
    else if (least < 20 && off > 60) break;
  }
  if (least > 20) return;
  lay(R, s - SPAN / 2, s + SPAN / 2, (u) => [g.x + g.dx * u, g.z + g.dz * u], { kind: `trunk:${g.rim.toFixed(2)}`, half: TRUNK.half, pace: SLOWLY }, g.rim, TRUNK);
}
/** Leads the road over a deck that takes the place of what lies between two metres of it. `p`: so far along it from its middle; `y`: how high its ends lie; `way`: its heights over that, from its beginning to its
 * end (m from its middle). */
function lay(R: Road, a: number, b: number, p: (u: number) => [number, number], what: { kind: string; half: number; pace: number }, y: number, way: { from: number; to: number; step: number; ys: number[] }) {
  const { from: x0, to: x1, ys, step } = way,
    ends = [pointAt(R.way, R.at, Math.max(0, a - BEND)), pointAt(R.way, R.at, b + BEND)],
    path = even([ends[0], p(x0 - STRAIGHT), p(x0), p(x0 / 2), p(0), p(x1 / 2), p(x1), p(x1 + STRAIGHT), ends[1]]),
    got = through(R, path, a - BEND, b + BEND),
    at = (k: number) => R.at[got.first + k];
  if (R.climbs) R.climbs = R.climbs.map(moved(got.of));
  // (those that were laid before lie elsewhere along the road now)
  R.decks = [...(R.decks ?? []).map((d) => ({ ...d, from: got.of(d.from), to: got.of(d.to), mid: got.of(d.mid) })), { ...what, from: at(2), to: at(6), mid: at(4), line: ys.map((h, i): [number, number, number] => [...even([p(Math.min(x1, x0 + i * step))])[0], Math.round((y + h) * 100) / 100]) }].sort(
    (c, d) => c.from - d.from,
  );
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
      w = on
        ? Array.from({ length: Math.round((to - c) / 16) + 1 }, (_, i, n = Math.round((to - c) / 16)) => pointAt(j.coarse, j.coarseAt, c + ((to - c) * i) / n))
        : (refine(j, x, z, to, SHORE, false, firm) ?? refine(j, x, z, to, SHORE, true, firm));
    c = to;
    if (!w || w.length < 2) continue;
    if (way.length < 2) way = w;
    else append(way, w);
    at = cumulativeOf(way);
    knots.push([at[at.length - 1], c]);
  }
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
/** From a place beside the road to it, on and back: where it is reached on an easy lane, the nearest such. */
export function spur(R: Road, p: { x: number; z: number; at: number }): Spur | undefined {
  const end = R.at[R.at.length - 1],
    s = Math.min(end, Math.max(0, metreOf(R, p.at))),
    j: Journey = { coarse: R.way, coarseAt: R.at, stops: [] },
    [x, z] = pointAt(R.way, R.at, s),
    far = 200 + Math.hypot(x - p.x, z - p.z),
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
        // (nor is a deck: a lane that came to the road beyond it led round the gorge and past the trunk. Nor does one come to the road in the middle of it)
        for (const d of R.decks ?? []) {
          if (by > 0 && s < d.to && to > d.from - 40) to = Math.min(to, d.from - 40);
          if (by < 0 && s > d.from && to < d.to + 40) to = Math.max(to, d.to + 40);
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
  // (what one walks on is built too)
  for (const d of R.decks ?? []) {
    const [x, z] = pointAt(R.way, R.at, d.mid);
    out.push({ s: d.mid, seed: 1 + (Math.floor(Math.abs(x * 3.1 + z * 1.7)) % 60000), nth: 0, kind: "deck", as: d.kind, x, z, r: (d.to - d.from) / 2 + 2 });
  }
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
    const deck = R.decks?.find((d) => s > d.from - 70 && s < d.to + 70);
    if (deck) {
      s = deck.to + 70 + 1;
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
export const AFAR = (kind: string) => (kind === "skystone" ? 9000 : kind === "great" || kind === "mark" ? 4000 : 2400);
/** Whether something planned at `s` metres of the road is to stand there for somebody at x, z, so far (`mark`) along the road. With `by` it asks whether it is so by so many metres' grace: what stands there goes
 * only when that is no longer true. (One rule for both. They were two, the one by the road and the other by the way one had come: on the lane from a place to the road they contradicted each other at one
 * metre in 300, and something 700 m off and more was made, dropped and made again without end, and all far shadows drawn anew each time.) */
export const stands = (q: { s: number; x: number; z: number; kind: string }, mark: number, x: number, z: number, by = 0) => {
  const d = Math.hypot(q.x - x, q.z - z),
    far = AFAR(q.kind);
  return far > 2400 ? d < far + by : q.s < mark + 2400 + by && (q.s > mark - 700 - by || d < 700 + by);
};

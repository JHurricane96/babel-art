// The scout (docs/strata-animals.md, step 2): goes the road through the day that was lived (day.ts), every metre at its hour, and chooses what will be seen of it: which of the things that came about near the road, and near the hour at which we are there, becomes a scene,
// where exactly it stands best, from which metre of the road to which one has it before one, and what it is worth. It chooses, it does not invent; only a long stretch on which nothing came about gets a small scene of those who live there.
import { SCENES } from "./scenes/index";
import { BIOMES } from "../../../../engine/strata/biomes";
import { G, biomeAt, onTop } from "../../vista/land";
import { BUSY, dice, mixed, landKey, type Clock, type Lived, type Met } from "./day";
import type { Planned, Size } from "./kinds";
import { cellOf, ground, type Range } from "./range";
import { DOES, kindOfName, WAYS } from "./ways";

/** By size: how far from the road its middle may lie (m); how far off one still makes it out; how long a piece of road one must have it in view; what room it takes; how far from the hour it came about at we may be there (h); how far from where it came about it may be put (m); and what it is worth to begin with. */
const OF: Record<Size, { off: [number, number]; sight: number; least: number; room: number; late: number; aside: number; worth: number }> = {
    small: { off: [9, 38], sight: 95, least: 24, room: 5, late: 0.35, aside: 320, worth: 0.36 },
    middle: { off: [18, 120], sight: 300, least: 60, room: 13, late: 0.4, aside: 380, worth: 0.6 },
    great: { off: [60, 330], sight: 650, least: 110, room: 34, late: 0.5, aside: 520, worth: 0.88 },
  },
  /** How far apart two of them must be on the road, at least (m): a small one from any, a middle one from a middle one, a great one from a great one, and what stays quiet after a great one. */
  APART = { small: 180, middle: 640, great: 2600, after: 400 },
  /** Of a day's scenes so many to a kilometre, where animals live. */
  EACH = 2.5,
  /** So far to the side of where one walks to one still has it in the picture (radians). */
  HALF = 0.6,
  /** How rare a thing is, and so how glad one is of it (1 if it is not named). */
  DEAR: Record<string, number> = { hunt: 1.25, ring: 1.35, crossing: 1.25, "driven from the water": 1.3, "from the air": 1.1, "dance in the rain": 1.35, bathing: 1.15, rivals: 1.15, howl: 1.1, fishing: 1.2, "in step": 1.15, vultures: 0.9, "at the kill": 0.8, "chase of the young": 0.8, groom: 0.6, suckle: 0.7, roll: 0.85, "scratch in the grass": 0.6, "a long drink": 0.9, "freeze and dash": 0.7, root: 0.75, play: 1 };

/** How plainly one sees them from the road (0.3 to 1): by how much of the picture they are, all of them together. A fox by itself, or three hares, are a hundredth of what a herd of horses is, and in the page's pictures nobody found them (tester/played.js, 2026-12-29: of nine scenes that began in the picture, six). */
const plain = (cast: [string, number][]) => { const much = cast.reduce((a, [k, n]) => { const kind = kindOfName(k), b = WAYS[kind]?.big ?? 1; return a + Math.min(n, 12) * (/^(peacock|crane|flamingo|ostrich)$/.test(kind) ? 0.8 : [0.12, 0.3, 0.8, 1.6, 2.6, 6][b]); }, 0); return Math.min(1, 0.3 + 0.7 * Math.sqrt(much / 5)); },
  /** Below that they are a speck, however near: good to come upon now and then, not every few hundred metres. */
  SPECK = 0.6;

export interface Scouted { planned: Planned[]; /** What came about near enough to the road and the hour; how many of these could be put where one sees them. */ near: number; tried: Record<Size, number>; put: Record<Size, number> }
/** `bodies`: also those whose bodies have still to be made. `light(s)`: how light it is there at our hour (0 to 1). */
export function scout(R: Range, H: Clock, life: Lived, seed: number, more: { busy?: number; bodies?: boolean } = {}): Scouted {
  let cur = dice(seed); const busy = more.busy ?? BUSY, own = (...k: number[]) => { cur = dice(mixed(seed, 5, ...k)); }, r = () => cur(), end = R.near.reduce((a, b) => Math.max(a, b), 0), planned: Planned[] = [],
    face = (s: number) => { const [a, b] = R.at(s - 6), [c, d] = R.at(s + 6); return Math.atan2(c - a, d - b); },
    slope = (x: number, z: number, d: number) => (Math.abs(ground(x + d, z) - ground(x - d, z)) + Math.abs(ground(x, z + d) - ground(x, z - d))) / (4 * d),
    deep = (x: number, z: number) => { const y = ground(x, z); return G.level > y ? G.level - y : 0; },
    /** How high the land or the water on it is. */
    top = (x: number, z: number) => { const y = ground(x, z); return Math.max(y, G.level > y ? G.level : y); },
    /** Nothing of the land stands between: over points 11 m apart. */
    sees = (x0: number, z0: number, y0: number, x1: number, z1: number, y1: number) => { const d = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(d / 11); for (let k = 1; k < n; k++) { const t = k / n; if (top(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t) > y0 + (y1 - y0) * t) return false; } return true; };
  /** Is there room at a place for a scene of that size, and what it asks of the ground? (0: no) */
  const good = (m: Met, x: number, z: number, room: number, climbs: number, wades: boolean) => {
    const c = cellOf(R, x, z);
    if (c < 0 || R.is[c] === 3 || R.is[c] === 4 || R.is[c] === 0) return 0;
    if (R.off[c] < 1.2 * room && Math.hypot(x - R.at(R.near[c])[0], z - R.at(R.near[c])[1]) < room + 5) return 0;
    const wet = deep(x, z);
    if (m.at === "water") {
      // (at a bank: water to one side of it, and firm ground to another)
      if (wet > 0.9 && m.what !== "crossing") return 0;
      let w = 0, dry = 0;
      for (let k = 0; k < 6; k++) { const a = (k * Math.PI) / 3, e = deep(x + Math.sin(a) * (room + 6), z + Math.cos(a) * (room + 6)); e > 0.12 ? w++ : dry++; }
      return w && dry ? 1 : w && wet > 0.05 && wet < 0.7 ? 0.8 : 0;
    }
    // (those that live in the shallows are at home in them)
    if (wades && wet < (climbs < 0.45 ? 1.3 : 0.6)) return wet > 0.05 ? 0.9 : 0.6;
    if (wet > 0.05) return 0;
    const up = slope(x, z, room);
    if (m.at === "steep") return up > 0.18 && up < 1.1 ? 1 : 0;
    if (up > Math.min(0.42, climbs * 0.5)) return 0;
    for (let k = 0; k < 4; k++) if (deep(x + [room, -room, 0, 0][k], z + [0, 0, room, -room][k]) > 0.05) return 0;
    return (1 - up) * (m.at === "wood" ? 1 : 1 - 0.35 * R.wood[c]);
  };
  const word = (w: string) => [...w].reduce((a, q) => (a * 31 + q.charCodeAt(0)) | 0, 7), keyOf = (m: Met) => mixed(word(m.what), ...m.who.map((k) => life.names[k]), Math.round((m.hour - H.land(life.homes[m.who[0]]).begins) * 60));
  /** The best place for it near where it came about, and from where to where one sees it there. */
  const place = (m: Met, tries: number) => {
    own(2, keyOf(m));
    const O = OF[m.size], c = cellOf(R, m.x, m.z), s0 = R.near[c], [rx, rz] = R.at(s0), f0 = face(s0), from: 1 | -1 = (m.x - rx) * Math.cos(f0) - (m.z - rz) * Math.sin(f0) > 0 ? 1 : -1, kind = kindOfName(m.cast[0]?.[0] ?? ""), climbs = WAYS[kind]?.climbs ?? 0.5, big = WAYS[kind]?.big ?? 1;
    let best: Planned | undefined, most = 0;
    for (let k = 0; k < tries; k++) {
      // (first where it was, if that lies well; then nearer to the road or further, a little before it or beyond)
      const off = O.off[0] + (O.off[1] - O.off[0]) * r() ** 1.4 * (big < 2 && m.size === "small" ? 0.6 : 1), s = Math.max(30, Math.min(end - 20, s0 + (r() - 0.5) * 2 * O.aside * Math.min(1, 0.15 + k / 8))), f = face(s), side = (r() < 0.8 ? from : -from) as 1 | -1, [px, pz] = R.at(s), own = k === 0 && R.off[c] >= O.off[0] && R.off[c] <= O.off[1], x = own ? m.x : px + Math.cos(f) * off * side, z = own ? m.z : pz - Math.sin(f) * off * side, q = cellOf(R, x, z);
      if (q < 0 || R.off[q] < O.off[0] * 0.8 - 20 || landKey(R.biome[q]) !== landKey(R.biome[c])) continue;
      // (the road winds: not nearer to any of it than to that metre)
      let to = 1e9; for (let a = (own ? s0 : s) - 90; a <= (own ? s0 : s) + 90; a += 10) { const [ex, ez] = R.at(Math.max(0, Math.min(end, a))); to = Math.min(to, Math.hypot(x - ex, z - ez)); }
      if (to < O.off[0] * 0.95) continue;
      const fits = good(m, x, z, O.room, climbs, WAYS[kind]?.wet === "edge");
      if (!fits) continue;
      const at = own ? s0 : s, y = top(x, z) + 0.8, step = m.size === "small" ? 8 : 20;
      // from where one has it before one: back along the road till it is hidden, too far off or out of the picture
      let first = -1, last = -1, near = 1e9;
      for (let a = at + 10; a > Math.max(0, at - O.sight - 40); a -= step) {
        const [ex, ez] = R.at(a), d = Math.hypot(x - ex, z - ez);
        let turn = Math.atan2(x - ex, z - ez) - face(a); turn = Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn)));
        const ok = d < O.sight && turn < HALF && sees(ex, ez, top(ex, ez) + 2.6, x, z, y);
        if (ok) { if (last < 0) last = a; (first = a), (near = Math.min(near, d)); } else if (last >= 0) break;
      }
      if (last < 0 || last - first < O.least) continue;
      const v = fits * Math.min(1, 0.55 + (0.45 * (last - first)) / (O.least * 3)) * (1 - 0.35 * (near / O.sight)) * (own ? 1.15 : 1);
      if (v <= most) continue;
      const P0: Planned = { scene: m.what, size: m.size, s: Math.round(at), x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10, face: m.face, side: (x - R.at(at)[0]) * Math.cos(face(at)) - (z - R.at(at)[1]) * Math.sin(face(at)) > 0 ? 1 : -1, cast: m.cast, ends: m.ends, seed: Math.floor(r() * 1e6), seen: [Math.round(first), Math.round(last)], worth: 0 };
      // (and the scene itself has to say yes to the place: the stage asks it the same. Trees it cannot know of here)
      const yes = SCENES[m.what]?.needs(P0, { height: top, deep, free: () => true, road: () => to }) ?? 1;
      if (yes > 0 && v * (0.5 + 0.5 * yes) > most) (most = v * (0.5 + 0.5 * yes)), (best = P0);
    }
    if (!best) return undefined;
    // (across the picture rather than toward us or away: of the way it went and the way back, that which goes more across, turned a little where neither does)
    const view = Math.atan2(best.x - R.at(best.seen[0])[0], best.z - R.at(best.seen[0])[1]), across = Math.sin(m.face - view);
    const f = Math.abs(across) > 0.45 ? m.face : view + (across < 0 ? -1 : 1) * (1.2 + 0.6 * r());
    best.face = Math.round(Math.atan2(Math.sin(f), Math.cos(f)) * 100) / 100;
    best.worth = OF[m.size].worth * (DEAR[m.what] ?? 1) * (0.4 + 0.6 * plain(m.cast)) * most;
    return best;
  };
  /** Is it written, and can they play it? */
  const plays = (what: string, cast: [string, number][]) => !!more.bodies || (SCENES[what] !== undefined && cast.every(([k]) => SCENES[what].cast.flat().some((c) => kindOfName(c[0]) === kindOfName(k))));
  // -- what came about where and when we are about
  const late = (m: Met) => { const c = cellOf(R, m.x, m.z); return c < 0 ? 99 : Math.abs(H.hour(R.near[c]) - m.hour); },
    near = life.meets.filter((m) => (more.bodies || !m.awaits) && plays(m.what, m.cast) && late(m) < OF[m.size].late && R.off[cellOf(R, m.x, m.z)] < OF[m.size].off[1] + OF[m.size].aside && !(m.what === "hunt" && m.cast.length < 2)),
    first = near.map((m) => (own(1, keyOf(m)), { m, s: R.near[cellOf(R, m.x, m.z)], v: OF[m.size].worth * (DEAR[m.what] ?? 1) * (1 - 0.4 * (late(m) / OF[m.size].late)) * plain(m.cast) * (0.7 + 0.6 * r()) })).sort((a, b) => b.v - a.v),
    label = (p: { scene: string; cast: [string, number][] }) => `${p.scene} ${kindOfName(p.cast[0]?.[0] ?? "")}`;
  /** May it stand there, with those that stand already? */
  const free = (p: { scene: string; size: Size; s: number; cast: [string, number][] }, /** Between two that are far apart one is not so particular. */ easy = false) => planned.every((q) => {
    const d = Math.abs(q.s - p.s), k = 1 / busy;
    if (d < APART.small * k) return false;
    if (p.size === q.size && d < APART[p.size] * k) return false;
    if (p.size !== "small" && q.size !== "small" && d < 420 * k) return false;
    if (p.size !== "small" && q.size === "great" && p.s > q.s && d < APART.after) return false;
    // (not the same again so soon: neither the same thing by the same animals, nor the same thing, nor for ever the same animals)
    if (easy) return !(label(p) === label(q) && d < 900);
    if (label(p) === label(q) && d < 2600) return false;
    // (of the great ones none is another of the last two, or of the next two)
    if (p.size === "great" && q.size === "great" && p.scene === q.scene && planned.filter((o) => o.size === "great" && (o.s - p.s) * (o.s - q.s) < 0).length < 2) return false;
    if (p.scene === q.scene && d < 950) return false;
    if (d < 1800 && plain(p.cast) < SPECK && plain(q.cast) < SPECK) return false;
    return !(kindOfName(p.cast[0]?.[0] ?? "") === kindOfName(q.cast[0]?.[0] ?? "") && d < 330);
  });
  const tried = { small: 0, middle: 0, great: 0 }, set = { small: 0, middle: 0, great: 0 };
  // (how often one has it already within two hours' walk of there, the nearer the more. Counted over the whole day, one scene more at its beginning put all the rest in another order)
  const ROUND = 8000, seen = (what: string, s: number) => 3 * planned.reduce((n, p) => n + (p.scene === what ? Math.max(0, 1 - Math.abs(p.s - s) / ROUND) : 0), 0), add = (p: Planned) => planned.push(p);
  // the great ones first, then those between, and the small ones where there is room yet
  for (const size of ["great", "middle", "small"] as Size[]) {
    const most = size === "small" ? 1e9 : (end / 1000) * EACH * busy * (size === "great" ? 0.09 : 0.27);
    // (the one that is best, and is not what one has seen often enough today)
    const l = first.filter(({ m }) => m.size === size);
    for (let n = 0; l.length && n < most; ) {
      let k = -1, best = 0;
      l.forEach((q, i) => { const v = q.v / (1 + (size === "great" ? 1.2 : 0.45) * seen(q.m.what, q.s)); if (v > best) (best = v), (k = i); });
      const [{ m, s }] = l.splice(k, 1);
      if (!free({ scene: m.what, size, s, cast: m.cast })) continue;
      tried[size]++;
      const p = place(m, size === "small" ? 10 : 16);
      if (p && free(p)) add(p), n++, set[size]++;
    }
  }
  // -- and a long stretch where nothing came about: something small of those who live there. Nothing is reckoned again for it
  const by = () => planned.sort((a, b) => a.s - b.s);
  by();
  // (the same stretch is asked twice at most: `mid` only goes on; the second time only the very long ones, 1.1 km and more, and less particular: a quarter of an hour at 1x)
  const LONG = 500 / busy, small = DOES.filter((D) => D.size === "small" && D.rain !== true && !D.with && (more.bodies || SCENES[D.what]));
  for (const easy of [false, true]) for (const { from, to, name } of H.lands) for (let k0 = 0, mid = from + (from ? 20 : 230) / busy; mid < Math.min(to, end - 150); k0++, mid += 110 / busy) {
    let before = 0, next = end;
    for (const p of planned) p.s <= mid ? (before = p.s) : p.s < next && (next = p.s);
    if (next - before < (easy ? 2.2 : 1) * LONG || mid - before < 250 / busy || next - mid < 200 / busy) continue;
    const [x, z] = R.at(mid), h = H.hour(mid);
    // (whoever is within some 900 m at that hour, by the day's own book)
    const who = life.groups.map((g) => { let k = 0; while (k < g.track.length - 1 && g.track[k + 1].hour < h) k++; const q = g.track[k]; return { g, d: Math.hypot(q.x - x, q.z - z) }; }).filter((q) => q.d < (easy ? 1300 : 900)).sort((a, b) => a.d - b.d - 700 * (plain(a.g.of) - plain(b.g.of))).slice(0, easy ? 10 : 6);
    let left = easy ? 12 : 6;
    for (const { g } of who) {
      own(3, name, k0, life.names[g.id]);
      const kind = kindOfName(g.of[0][0]), n = g.of.reduce((a, q) => a + q[1], 0), l = small.filter((D) => D.of.includes(kind) && (D.least ?? 1) <= n && plays(D.what, g.of) && !((D.what === "suckle" || D.what === "chase of the young") && g.of.every(([k]) => k === "stag"))).map((D) => [D, seen(D.what, mid) * (0.5 + r()) + r()] as const).sort((a, b) => a[1] - b[1]);
      let put = false;
      for (let k = 0; k < l.length && !put && left > 0; k++) {
        const [D] = l[k], m: Met = { hour: h, x: x + 20, z: z + 20, who: [g.id], what: D.what, ends: D.ends[Math.floor(r() * D.ends.length)][0], size: "small", face: 6.283 * r(), cast: g.of, at: D.at, awaits: false };
        if (!free({ scene: m.what, size: "small", s: mid, cast: m.cast }, easy)) continue;
        left--;
        const p = place(m, easy ? 20 : 8);
        if (p && free(p, easy)) add(p), by(), (put = true);
      }
      if (put || left <= 0) break;
    }
  }
  // -- what it is worth, as the camera and the three go by it; and where the three stop
  // (first for what one waits a day for, a hunt above all: on 30 December 2026 they would have stood for a quarrel of musk oxen, and not two kilometres on for a whole herd crossing a river; then for the rest, where there is time between)
  const stops: number[] = [], stands = (which: (p: Planned) => boolean) => { for (const p of planned) if (!p.stop && which(p) && stops.every((s) => Math.abs(p.s - s) > 2600)) (p.stop = true), stops.push(p.s); };
  stands((p) => /^(hunt|ring|crossing)$/.test(p.scene) && !p.cast.some(([k]) => /hare/.test(k)));
  stands((p) => p.size === "great" || (p.size === "middle" && p.worth > 0.62));
  for (const p of planned) {
    p.worth = Math.round(Math.min(1, p.worth) * 100) / 100;
    p.cast = p.cast.map(([k, n]) => [k, Math.min(n, 24)]);
  }
  return { planned, near: near.length, tried, put: set };
}
/** The land's name at a place, for tables. */
export const landAt = (x: number, z: number) => BIOMES[onTop(() => biomeAt(x, z))]?.name ?? "";

// The camera that goes with the three travellers: mostly behind them, and where the land has something to show, somewhere else. (The owner, 2026-12-26: "good camera angles next, before looking too closely at the new biomes"; the shots are those of the films
// they had seen the day before, `acts/`, chosen here by the land itself. And the same day, once they walked on the integration page: "Just because we added the travelers doesn't mean we should focus on them, so backwards shots of the travelers are not needed. For
// the most part, camera behind the travelers looking forward is good, with occasional tilts left or right. Full, sustained pans to left/right while moving makes it feel like we're on a train or something, so maybe make that occasional and when there is actually
// engaging stuff to the sides. Definitely do that at viewpoints (pan and hold to view)." So there is no shot from beside any more, `Vistas` finds the viewpoints, and `Aside` says how far one may look to the side of the way.) It looks some way ahead along the road (`Scout`) and takes a shot only when there is time for it at the pace we go: every shot comes and goes in a glide of some eight seconds, one
// at a time, with a rest behind them in between, and nothing is ever cut. Arithmetic only (`walk.mjs party` holds it against the page's land): metres of the world, x east, z north; seconds.
import type { Deck } from "./decks";

type Way = (s: number) => [number, number];
/** What the camera looks at, or where it is: so far on along the way from the middle of the three, so far to a side of it, so far up. */
interface Place { on: number; right: number; up: number }
const smooth = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); },
  along = (at: Way, s: number, r: number): [number, number] => { const [ax, az] = at(s - r), [bx, bz] = at(s + r), l = Math.hypot(bx - ax, bz - az) || 1; return [(bx - ax) / l, (bz - az) / l]; };

/** `right` is meant toward the shot's own side. `room`: so much of its way to the side it has to have, or it is not taken. `least`, `most`: how long it lasts (s). `rest`: how long it is quiet before it. */
interface Kind { at: Place; /** How far it drifts from its first moment to its last: half of it before `at`, half after. */ drift: Place; look: Place; room: number; least: number; most: number; rest: number }
export const KINDS: Record<string, Kind> = {
  // out over the drop beside the road, and up: the wall, what lies under it, and the three small on their ledge
  ledge: { at: { on: -16, right: 21, up: 7.6 }, drift: { on: 12, right: -5, up: -2.4 }, look: { on: 12, right: 4, up: 0.8 }, room: 0.55, least: 15, most: 40, rest: 24 },
  // where the land falls away before them: up and back behind them, so that it lies there
  brow: { at: { on: -14.5, right: 5, up: 7 }, drift: { on: -2, right: 1, up: 1.4 }, look: { on: 20, right: -6, up: 1 }, room: 0.6, least: 13, most: 24, rest: 24 },
  // under a wall or a mountain: low, from the side away from it, looking up along it over them
  wall: { at: { on: -13, right: 6, up: 2.3 }, drift: { on: 4, right: 0.6, up: 0 }, look: { on: 12, right: -5, up: 5.5 }, room: 0.6, least: 13, most: 26, rest: 45 },
  // close behind them, low
  close: { at: { on: -8.2, right: 2.7, up: 2.8 }, drift: { on: 1, right: 0, up: 0 }, look: { on: 4, right: -0.6, up: 1.1 }, room: 0.5, least: 12, most: 20, rest: 70 },
  // further back and higher
  high: { at: { on: -14, right: 4.5, up: 6.8 }, drift: { on: -3, right: 0.8, up: 1.4 }, look: { on: 14, right: -2, up: 1 }, room: 0.6, least: 12, most: 20, rest: 70 },
};
const PLAIN = ["close", "high"];
export interface Shot { kind: string; side: 1 | -1; from: number; to: number }

/** What the land is like along the road: how it lies to both sides and before us, every ten metres, asked once. */
export class Scout {
  private kept = new Map<number, { side: Record<string, { drop: number; deep: number; wall: number; high: number; low: number }>; falls: number }>();
  /** `at`: the road, by its metres; `tread`: how high one treads on it; `height`: how high the land lies (water: its level). */
  constructor(private at: Way, private tread: (m: number) => number, private height: (x: number, z: number) => number) {}
  private look(k: number) {
    let o = this.kept.get(k);
    if (o) return o;
    const m = k * 10, [x, z] = this.at(m), [dx, dz] = along(this.at, m, 9), h = this.tread(m), to = (q: number, on: number) => this.height(x + dz * q + dx * on, z - dx * q + dz * on) - h,
      of = (s: number) => ({ drop: -to(14 * s, 0), deep: -Math.max(to(23 * s, 0), to(23 * s, -16)), wall: Math.max(to(24 * s, 8), 0.6 * to(45 * s, 14), 0.36 * to(90 * s, 20)), high: Math.max(to(6 * s, 0), to(11 * s, 0), to(6 * s, -13)), low: Math.min(to(6 * s, 0), to(11 * s, 0)) });
    // (and none is asked for long after we have passed)
    if (this.kept.size > 600) this.kept.clear();
    this.kept.set(k, (o = { side: { 1: of(1), "-1": of(-1) }, falls: Math.min(-to(0, 45), 0.4 * -to(0, 130)) }));
    return o;
  }
  /** How far on from a metre it goes on like that (m), a gap of ten metres here and there left out. */
  private runs(m: number, most: number, is: (k: number) => boolean) {
    const k0 = Math.floor(m / 10); let n = 0;
    for (let k = k0, miss = 0; k <= k0 + most / 10; k++) { if (is(k)) (miss = 0), (n = k - k0 + 1); else if (++miss > 1) break; }
    return n * 10;
  }
  /** What there is to take from here on, at a pace: the best first. `plain`: which of those that go anywhere. */
  from(m: number, v: number, plain: string, open: (m: number) => number, turn: number): Shot[] {
    const out: Shot[] = [], take = (kind: string, side: number, long: number) => { if (long >= KINDS[kind].least * v) out.push({ kind, side: side as 1 | -1, from: m, to: m + Math.min(long, KINDS[kind].most * v) }); }, far = 45 * v;
    for (const s of [1, -1]) take("ledge", s, this.runs(m, far, (k) => { const o = this.look(k).side[s]; return o.drop > 5 && o.deep > 13; }));
    out.sort((a, b) => b.to - a.to);
    const here = Math.floor(m / 10), o = this.look(here);
    if (this.look(here + 2).falls > 6 && this.look(here + 5).falls > 5) take("brow", -(open(m) || 1), 1e4);
    for (const s of [1, -1]) if (o.side[s].wall > 12) take("wall", -s, this.runs(m, far, (k) => { const q = this.look(k).side; return q[s].wall > 9 && q[-s].high < 0.4 && q[-s].low > -2.5; }));
    take(plain, turn, 1e4), take(plain, -turn, 1e4);
    return out;
  }
}

/** How far from where the three are (`az`) one may look (`most`), toward what one would look at (`want`); `way`: which way the way goes. If they are not before us it is as if there were none: one never looks round for them (they were 20 m behind, and the camera walked on backwards
 * for as long as that lasted. The owner's mark, 2026-12-26). All in radians. */
export function held(az: number, want: number, most: number, way: number): number {
  const t = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), k = smooth(1.5, 0.9, Math.abs(t(az - way)));
  return want + t(az + Math.max(-most, Math.min(most, t(want - az))) - want) * k;
}
/** Where to look while something is played beside the way: at the three and at it, so that neither is out of the picture; and where it lies too far round for both, at it. `az`: the three, `to`: the scene; `half`: half of what is seen (radians). */
export function both(az: number, to: number, half: number, /** They are never out of the picture for it: where it lies too far round, one looks at them again. (Sheep by the way at 6x: 10.8 s without the three, 20270102, 37.96 km; the tester.) */ keep = false): number {
  const e = Math.atan2(Math.sin(to - az), Math.cos(to - az)), a = Math.abs(e), off = a < 1.4 * half ? 0.64 * a : a - 0.504 * half;
  return az + Math.sign(e) * (keep ? Math.min(off, 0.8 * half) * smooth(2.3, 1.75, a / half) : off);
}
/** Whether the three are with us. They are only as long as we go no faster than they can run, and never behind us: after 30x, two seconds of it, the page still went at 40 m/s when they were put before it; it ran past them, waited for them at a crawl for most of a minute, and
 * looked round at them all the while (the owner's mark, 2026-12-26; `sums/lag.ts`). */
export class Apart {
  away = false;
  private t = 0;
  /** `before`: how far before us their middle is (m). True when they come anew: they have dissolved by then, and are put down before us. */
  step(dt: number, going: number, before: number): boolean {
    if (this.away) return (this.t += dt), going < 10 && this.t > 1.7 ? !(this.away = false) : false;
    if (going > 11.5 || before < 1) (this.away = true), (this.t = 0);
    return false;
  }
}
/** How far to the side one may look on the walk: a little (`TILT`), now and then; and all the way only at something great, and then not again for a good while. */
export const TILT = 0.3;
export class Aside {
  /** 0: a little; 1: all the way. */
  wide = 0;
  private last = -1e9;
  private on = "";
  private since = 0;
  /** `id`, `worth`: what one looks at just now (looks.ts), if anything. */
  step(dt: number, now: number, id?: string, worth = 0, /** Something is played there: all the way, for as long as it is on. */ played = false) {
    if (this.on && (this.on !== id || (now - this.since > 11 && !played))) (this.on = ""), (this.last = now);
    if (!this.on && id && (played || (worth >= 1.5 && now - this.last > 100))) (this.on = id), (this.since = now);
    this.wide += ((this.on ? 1 : 0) - this.wide) * (1 - Math.exp(-dt / 1.3));
  }
  land(now: number) { (this.wide = 0), (this.on = ""), (this.last = now - 60); }
  get most() { return TILT + (1.2 - TILT) * this.wide; }
}
/** Where one stops to look out: a place of the road, and to which side (1: right). */
export interface Vista { m: number; side: 1 | -1 }
/** When the three stop for something the animals do beside the way (wild/stage.ts, `Sight`; the owner, 2026-12-29: staging "so that interesting things get captured"): only for what is worth it (`stop`) and has begun, a little before its best moment, once for each,
 * never on a bridge (`free`), and on again when it is over. Seconds of the page's clock. */
export class Watch {
  /** No longer than this (s). */
  static HOLD = 12;
  /** So long before its best moment they stop (s), at `v` m/s: whoever has it begin must know (wild/stage.ts). */
  static early = (v: number) => 1.5 + 4 / (1 + v / 4);
  /** Since when they stand, and for what. */
  private at?: number;
  private of?: string;
  /** When it was last to be seen: an animal goes behind a tree, and they do not walk on for that. */
  private seen = -1e9;
  private had = new Set<string>();
  /** Somewhere else at once. */
  land() { (this.at = this.of = undefined), this.had.clear(); }
  /** They have stood for it, and go on: then one looks ahead again. (The look stayed with it at 6x, and the three were out of the picture; 20261229, 17.7 km.) */
  over(id: string) { return this.at === undefined && this.had.has(id); }
  /** `v`: how fast all go (m/s). Whether to stand now. */
  step(now: number, v: number, s: { id: string; stop: boolean; begun?: number; best: number; ends: number } | undefined, free: boolean): boolean {
    if (this.at !== undefined) {
      if (s?.id === this.of) this.seen = now;
      if (now >= this.at && now - this.at < Watch.HOLD && now - this.seen < 1.2 && !(s && s.id === this.of && now > s.ends - 3)) return true;
      this.at = this.of = undefined;
      return false;
    }
    if (!s?.stop || s.begun === undefined || !free || this.had.has(s.id) || now < s.best - Watch.early(v) || now > s.best + 1) return false;
    if (this.had.size > 200) this.had.clear();
    this.had.add(s.id), (this.at = this.seen = now), (this.of = s.id);
    return true;
  }
}
/** The lens while the three stand and watch: it draws in a little, so that what they watch is larger (half as large again at most), and only as far as they and all of it stay in the picture; out again as they go on. (The second programmer's proposal,
 * 2026-12-29: "in a hunt one sees the prey much better than the hunters", and small ones are specks.) */
export class Lens {
  static MOST = 1.45;
  /** How much larger all is than ever (1: not at all). */
  now = 1;
  private v = 0;
  land() { (this.now = 1), (this.v = 0); }
  private had?: { id: string; x: number; z: number; t: number; v: number };
  /** How far (m) a scene that runs may get before the look is there: a second and a half of its pace. (Drawn in on hunters and deer at a run, half of them were out at the picture's edge.) */
  runs(id: string, x: number, z: number, t: number) {
    const h = this.had;
    if (h?.id !== id) this.had = { id, x, z, t, v: 0 };
    else if (t > h.t) { const l = t - h.t, k = Math.min(1, 1.5 * l); (h.v += (Math.min(20, Math.hypot(x - h.x, z - h.z) / l) - h.v) * k), (h.x = x), (h.z = z), (h.t = t); }
    return 1.5 * (this.had?.v ?? 0);
  }
  /** How far it may draw in. `half`, `up`: from the picture's middle to its side and to its top (radians), as ever; `a`: how far the scene is seen from the three to the side; `wide`: from its middle to its edge; `feet`, `top`: how far below the horizon
   * their feet are seen, and the scene's upper edge. */
  static room(half: number, up: number, a: number, wide: number, feet: number, top: number, /** From the middle of the three to the outermost. */ they = 0.06) {
    const side = Math.max((0.64 * a + they) / 0.88, (0.36 * a + wide) / 0.88, a / 1.4), high = Math.max(0.05, (feet - top) / 1.48);
    return Math.max(1, Math.min(Lens.MOST, Math.tan(half) / Math.tan(Math.min(half, side)), Math.tan(up) / Math.tan(Math.min(up, high))));
  }
  /** Softly there and softly back, some two and a half seconds each way. */
  step(dt: number, to: number) {
    for (let t = Math.min(dt, 0.5); t > 0; t -= 0.05) { const h = Math.min(0.05, t), w = 2.1; this.v += (w * w * (to - this.now) - 2 * w * this.v) * h; this.now += this.v * h; }
    if (to === 1 && this.now < 1.0005 && Math.abs(this.v) < 1e-3) this.land();
    return this.now;
  }
}
/** The viewpoints along the road: where there is far more to see to a side than ahead. Looked for as one goes, some hundred metres and more before one comes there. The three stop at it, stand and look out; the camera goes round behind them, and holds. */
export class Vistas {
  /** The one they are at, or come to next. */
  now?: Vista;
  /** Since when they stand there (s). */
  private at?: number;
  private much = new Map<number, number>();
  /** The place that is being looked from just now, a piece of it in every picture. */
  private work?: { k: number; go: Generator<unknown, number> };
  private last = -1e9;
  private quiet = 20;
  static STEP = 80;
  /** How long they stand and look (s). */
  static HOLD = 14;
  /** `see`: how much there is to see from a metre of the road, so far to the right of where it goes (radians; survey.ts, `score`), or nothing where one cannot stop or something hides it. In pieces, a few of them beside each picture: at once it
   * made one frame in ten longer by half, up to 50 ms, for the first ten seconds after every jump, and no check that stands still could see it (2026-12-27). */
  constructor(private see: (m: number, off: number) => Generator<unknown, number | undefined> | number | undefined) {}
  /** Somewhere else at once: not there, and not for a while. */
  land() { this.now = this.at = undefined; this.quiet = 0; this.last = -1e9; }
  /** They have just stood and looked at something else there: not again so soon (the viewpoint for which they were about to stop, too: they stood again after five seconds). */
  rested(m: number) { (this.quiet = 0), (this.last = m); if (this.at === undefined) this.now = undefined; }
  /** The road is another, or goes on further: what was seen from it is asked again. */
  anew() { this.much.clear(), (this.work = undefined); }
  /** How much more there is to a side of a place than ahead: more than 0 on the right, less on the left. */
  private gain(k: number): number | undefined { return this.much.get(k); }
  private *probe(k: number): Generator<unknown, number> {
    const ask = function* (q: Generator<unknown, number | undefined> | number | undefined) { return typeof q === "object" ? yield* q : q; }, m = k * Vistas.STEP;
    // (to the sides first: where neither is open, which is mostly so, it does not matter what lies ahead)
    const r = yield* ask(this.see(m, 1.1)), l = yield* ask(this.see(m, -1.1)); if (r === undefined && l === undefined) return 0;
    const a = yield* ask(this.see(m, 0)), of = (v?: number) => (v === undefined || a === undefined ? 0 : Math.max(0, v - 0.55 * a));
    return of(r) >= of(l) ? of(r) : -of(l);
  }
  /** `them`: how far along the road their middle is; `v`: how fast all go. Whether to stand now. */
  step(dt: number, now: number, them: number, v: number): boolean {
    const S = Vistas.STEP;
    this.quiet += dt;
    if (this.at !== undefined) {
      if (now - this.at < Vistas.HOLD) return true;
      (this.last = this.now!.m), (this.now = this.at = undefined), (this.quiet = 0);
      return false;
    }
    // (four steps on from the one it is about, for that is to be the best of its neighbourhood; and it takes some seconds to come to a stand)
    const k0 = Math.ceil(them / S), k1 = Math.floor((them + 60 + 9 * v) / S) + 5;
    // (as much of it as goes with the time of this picture)
    for (let n = Math.max(3, Math.min(24, Math.round(360 * dt))); n > 0; n--) {
      if (!this.work) for (let k = k0 - 4; k <= k1; k++) if (!this.much.has(k)) { this.work = { k, go: this.probe(k) }; break; }
      const q = this.work?.go.next(); if (!q) break;
      if (q.done) { if (this.much.size > 400) this.much.clear(); this.much.set(this.work!.k, q.value), (this.work = undefined); }
    }
    if (this.now && them > this.now.m + 30) this.now = undefined;
    if (!this.now && this.quiet > 45) for (let k = k0; k * S < them + 60 + 9 * v; k++) {
      const g = this.gain(k), m = k * S; if (g === undefined || Math.abs(g) < 1 || m - this.last < 900 || m < them + 1.6 * v) continue;
      if ([-4, -3, -2, -1, 1, 2, 3, 4].some((j) => { const o = this.gain(k + j); return o === undefined ? j > 0 : Math.abs(o) > Math.abs(g); })) continue;
      this.now = { m, side: g > 0 ? 1 : -1 }; break;
    }
    if (this.now && them + 1.25 * v + 1.5 > this.now.m) return (this.at = now), true;
    return false;
  }
  /** They stand there, or are about to: the camera may go. */
  get here(): Vista | undefined { return this.at !== undefined ? this.now : undefined; }
}

/** Somebody on the way or beside it: how far on from us, how far to its right, and how much room they want on either side (m). */
export interface Passer { on: number; right: number; room: number }
/** Where the camera is, beside where the walk has it: so far on along the way, so far to its right, so far up (m); and what it looks at. */
export class Shots {
  on = 0;
  right = 0;
  up = 0;
  /** How much it looks at `look` and not where the walk would (0 to 1). */
  beside = 0;
  /** What it looks at, from the middle of the three. */
  look: Place = { on: 0, right: 0, up: 1.2 };
  /** The shot it is in, for whoever asks. */
  shot?: Shot;
  private v = [0, 0, 0, 0, 0, 0];
  private side = 0;
  private hand = 1;
  private kept = 99;
  private deck?: Deck;
  private back = false;
  /** How long it has been behind them again (s); how often a plain shot was taken; which was the last; and since when none was looked for. */
  private quiet = 9;
  private nth = 0;
  private last = "";
  private asked = 0;
  private tight = 0;
  /** It stands over them for a great scene. */
  private raised = false;
  land() { this.on = this.right = this.up = this.beside = this.x = this.z = this.vx = this.vz = this.lift = this.lifts = 0; this.v.fill(0); this.look = { on: 0, right: 0, up: 1.2 }; this.deck = this.shot = undefined; this.hand = 1; this.kept = 99; this.quiet = 9; }
  /** `us`, `them`: how far along the road we and the middle of them are (m); `v`: how fast we go; `free`: how far to a side (1: right) of a place of the road the camera may go without running into something (m); `open`: to which side of a place of the
   * road there is more to see. `high`: how high the walk has the camera over the road (m). */
  step(dt: number, us: number, them: number, v: number, decks: Deck[] | undefined, room: (m: number, side: number, most: number, /** So much higher than now it may go for it (m). */ lift?: number) => number, open: (m: number) => number, scout?: Scout, high = 4.6, /** They stand at a viewpoint. */ vista?: Vista, /** Who comes toward us, or stands there. */ folk: Passer[] = [], /** Something is played beside the way, to this side of it (wild/stage.ts): it stays behind them then, on the other side of the way, so that they and it are in one picture. */ played?: 1 | -1, /** And it is a great one, for which they stop: from further back and higher, or their heads stand right before the herd on the skyline (20261229, 34.9 km). */ great = false) {
    // (two metres of air between it and what stands there: beside the last gap of the islands it went by a rock with none, and sailed 27 m up over it)
    const free = (m: number, side: number, most: number) => Math.min(most, Math.max(0, room(m, side, most + 3) - 2));
    const early = 2.2 * v, d = decks?.find((q) => q.to - q.from > 12 && them > q.from - early && them < q.to - Math.min(4, 0.1 * (q.to - q.from))), pace = Math.max(0.5, v);
    if (d && d !== this.deck) (this.side = Math.abs(this.right) > 2 ? Math.sign(this.right) : -(open(d.mid) || 1)), (this.back = false);
    this.deck = d;
    let on = 0, right = 0, up = 0, beside = 0, look: Place = { on: 0, right: 0, up: 1.2 };
    // (beside a bridge, out over what it goes over, while they cross it. Whoever is over it in a few seconds stays behind, a little to the side: out and round and back again would be a fairground)
    if (vista) {
      // (behind them as they look out, on the side away from it: they stand at the edge of the picture, and it lies beyond them. Where there is no room there it stays on the way right behind them, and looks out all the same: it is the view one has come for, and not them)
      // (the land mostly rises on that side: it goes up over it, `over1`)
      const far = Math.min(7, Math.max(0, room(them - 5, -vista.side, 10, 1.8) - 2)), off = 1.08;
      (this.shot = undefined), (this.quiet = 0), (this.back = false);
      (on = them - 7.5 - us), (right = -vista.side * far), (up = 3.6 - high), (beside = 1), (look = { on: -7.5 + 45 * Math.cos(off), right: vista.side * (45 * Math.sin(off) - far), up: 0.4 });
    } else if (d) {
      (this.shot = undefined), (this.quiet = 0);
      const long = (d.to - d.from) / pace, q = smooth(6, 15, long), most = d.kind === "stones" ? 12 : 11, want = 4 + (most - 4) * q, far = Math.min(want, ...[0, 1.5, 3, 4.5].map((t) => free(Math.min(us + this.on + t * v + (t ? 2 : 0), d.to + 22), this.side, most)));
      // (once it must come in, because the other side is near, it comes in for good)
      if (far < 0.75 * want && them > d.mid) this.back = true;
      if (far > 2 && !this.back) (right = this.side * far), /* (behind them all the same, and behind us if need be: over the stones we wait for them, and were level with them for 20 s) */ (on = q * Math.max(-10, them - us - 1.4 * far)), (up = -0.9 * q), (beside = q);
    } else if (played) {
      (this.shot = undefined), (this.quiet = 0);
      if (this.hand === played && this.kept > 5) (this.hand = -played), (this.kept = 0);
      const far = great ? free(us + this.on, this.hand, 4.5) : 0;
      if ((this.raised = far > (this.raised ? 2 : 3))) (on = them - 14 - us), (right = this.hand * far), (up = 6.8 - high);
    } else {
      const next = decks?.find((q) => q.to - q.from > 12 && q.from > them)?.from ?? 1e9;
      this.quiet += dt;
      let s = this.shot;
      // (it is on its way back when it ends, and that takes some seconds: before a bridge it is back)
      if (s && (them > s.to - 2 * v || them > next - 9 * v - 6)) this.shot = s = undefined;
      if (!s && scout && v > 0.6 && (this.asked += dt) > 0.7 && this.quiet > 11) {
        this.asked = 0;
        const plain = PLAIN[this.nth % PLAIN.length];
        for (const o of scout.from(them, pace, plain, open, this.nth % 2 ? 1 : -1)) {
          const k = KINDS[o.kind], w = k.at.right;
          if (this.quiet < k.rest * (o.kind === this.last ? 1.7 : 1) || o.from + k.least * v > next - 9 * v - 6) continue;
          if ([0, 0.25, 0.5, 0.75, 1].some((t) => free(them + k.at.on + t * k.least * v, o.side, w) < k.room * w)) continue;
          this.shot = s = o; this.last = o.kind; this.tight = 0; if (PLAIN.includes(o.kind)) this.nth++;
          break;
        }
        // (where this one does not go, another may)
        if (!s && this.quiet > 40) this.nth++;
      }
      if (s) {
        const k = KINDS[s.kind], wide = k.at.right + 0.5 * Math.abs(k.drift.right), p = Math.max(-0.5, Math.min(0.5, (them - s.from) / Math.max(1, s.to - s.from) - 0.5)), far = Math.min(...[0, 1.5, 3, 4.5].map((t) => free(us + this.on + t * v, s!.side, wide)));
        // (it asks as it goes; and where it gets narrow for a while, that is the end of it)
        this.tight = far < k.room * k.at.right ? this.tight + dt : 0;
        if (this.tight > 0.4) this.shot = undefined;
        else (this.quiet = 0), (on = them + k.at.on + k.drift.on * p - us), (right = s.side * Math.max(2, Math.min(far, k.at.right + k.drift.right * p))), (up = k.at.up + k.drift.up * p - high), (beside = 1), (look = { on: k.look.on, right: k.look.right * s.side, up: k.look.up });
      }
    }
    // (from straight behind each would hide the next: a step to the side, wherever there is room; and where a tree is in the way on that side, to the other, and there for a while)
    if (!right) {
      if (Math.abs(this.right) > 3) this.hand = Math.sign(this.right);
      const wide = (s: number) => Math.min(free(us + this.on, s, 4.5), free(us + this.on + 3 * v, s, 4.5)) > 2.9, here = wide(this.hand);
      if (!here && this.kept > 12 && wide(-this.hand)) (this.hand *= -1), (this.kept = 0);
      if (here || !this.kept) right = this.hand * 2.6;
    }
    this.kept += dt;
    // nobody walks into the camera: on whichever side of them it is, there it stays until they are past, and leaves them room. (It stood 2.6 m beside the way, and whoever came toward us went by at 2.8 to 4.1 m: a head filled the picture; 20261228, 10.19 km, and, waiting, 20261231, 8.91 km)
    const by = folk.filter((q) => q.on - this.on > -2.5 && q.on - this.on < 8 + 5.5 * (v + 1.5) && Math.abs(q.right) < 9).sort((a, b) => a.right - a.room - b.right + b.room);
    for (let i = 0; i < by.length; ) {
      let low = by[i].right - by[i].room, high = by[i].right + by[i].room, first = by[i].on - this.on;
      for (i++; i < by.length && by[i].right - by[i].room < high; i++) (high = Math.max(high, by[i].right + by[i].room)), (first = Math.min(first, by[i].on - this.on));
      // (between them and the middle of the way, where there is always room, or beyond them, if it is there already and there is room all along to where we meet; never from the one to the other through them, but while they are some way off)
      const m = us + this.on, meet = Math.max(0, first) * (v / (v + 1.5)), room1 = (side: number, x: number) => Math.min(...[0, 0.5, 1].map((k) => free(m + k * meet, side, x))),
        left = Math.abs(low) < Math.abs(high), inner = left ? low : high, outer = left ? high : low, sign = left ? 1 : -1, out = Math.abs(outer), wide = Math.sign(outer) === sign ? room1(sign, Math.min(9, out)) : 0, far = (this.right - (low + high) / 2) * sign;
      if (far > 0.6 ? wide > out - 0.5 || first < 2.4 * (v + 1.5) : far > 0 && wide > out - 0.3 && first < 1.2 * (v + 1.5)) right = sign * Math.max(sign * right, Math.min(out, Math.max(wide, sign * this.right)));
      else right = sign * Math.min(sign * right, sign * inner < 1.2 || room1(Math.sign(inner), Math.abs(inner)) >= Math.abs(inner) - 0.3 ? sign * inner : 1);
    }
    const w = 0.55 + 0.07 * Math.min(8, v), to = [on, right, up, look.on, look.right, look.up], now = [this.on, this.right, this.up, this.look.on, this.look.right, this.look.up];
    for (let i = 0; i < 6; i++) (this.v[i] += (w * w * (to[i] - now[i]) - 2 * w * this.v[i]) * dt), (now[i] += this.v[i] * dt);
    [this.on, this.right, this.up] = now;
    this.look = { on: now[3], right: now[4], up: now[5] };
    this.beside += (beside - this.beside) * (1 - Math.exp(-dt * w));
  }
  private x = 0;
  private z = 0;
  private vx = 0;
  private vz = 0;
  /** That as so many metres east and north of a place of the way; eased once more, for in a bend "beside the way" swings round with it. */
  over(dt: number, at: Way, s: number): [number, number] {
    const [x, z] = at(s), [px, pz] = at(s + this.on), [dx, dz] = along(at, s + this.on, 8), w = 2.4,
      // (and where the way all but turns about, there is no side: it stays behind them)
      [ax, az] = at(s - 12), [bx, bz] = at(s + 12), straight = smooth(0.35, 0.85, Math.hypot(bx - ax, bz - az) / 24), right = this.right * (this.beside > 0.05 ? 1 : straight), to = [px - x + dz * right, pz - z - dx * right];
    if (dt > 0) {
      this.vx += (w * w * Math.max(-6, Math.min(6, to[0] - this.x)) - 2 * w * this.vx) * dt;
      this.vz += (w * w * Math.max(-6, Math.min(6, to[1] - this.z)) - 2 * w * this.vz) * dt;
      this.x += this.vx * dt;
      this.z += this.vz * dt;
    }
    return Math.abs(this.x) + Math.abs(this.z) < 1e-3 && !this.right && !this.on ? [0, 0] : [this.x, this.z];
  }
  /** Whether it has been told to go higher, and that is not over yet. */
  get lifted() { return this.lift > 1e-3; }
  /** How far it will have gone to the side by itself in `t` seconds (m, east and north), besides what the way does. */
  drift(t: number): [number, number] { const k = Math.min(t, 1.6); return [this.vx * k, this.vz * k]; }
  private lift = 0;
  private lifts = 0;
  /** How much higher than it is told it goes, for the land under it comes up: `need` is how much higher the land there and where it will be in the next seconds asks for. (Behind them, the walk itself sees to that. Low out over an island's edge, it was thrown up when it came back over the grass.) */
  over1(dt: number, need: number, v = 0): number {
    const w = 2.1 + 0.22 * Math.min(8, v), to = Math.max(0, need) * smooth(0.05, 0.35, Math.hypot(this.x, this.z)), n = Math.max(1, Math.ceil(dt * 60));
    // (one metre beside the way it is over the land there as much as at three: it was told of a lip 3 m high, rose by a sixth of that, and was thrown up the rest in one picture, by the plain floor in `pose`; 20261230, 11.039 km, 6x)
    // (never at once: a wall seen ahead for a moment, over an island's edge at 6x, threw it 5 m up and down again within half a second)
    for (let i = 0; i < n; i++) (this.lifts += Math.max(-14, Math.min(14, w * w * (to - this.lift) - 2 * w * this.lifts)) * (dt / n)), (this.lift = Math.max(0, this.lift + this.lifts * (dt / n)));
    return this.lift;
  }
  /** The place it looks at, when the middle of the three is at metre `mid` of the way. */
  aim(at: Way, mid: number, tread: (s: number) => number): [number, number, number] {
    const [x, z] = at(mid), [dx, dz] = along(at, mid, 12), [px, pz] = at(mid + this.look.on), [ex, ez] = along(at, mid + 0.5 * this.look.on, 12), o = this.look;
    return [(px + x + dx * o.on) / 2 + ez * o.right, 0.5 * (tread(mid) + tread(mid + o.on)) + o.up, (pz + z + dz * o.on) / 2 - ex * o.right];
  }
}

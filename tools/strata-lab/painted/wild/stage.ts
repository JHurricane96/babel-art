// The stage: it plays, where we walk, what the scout has planned for the day (kinds.ts, `Planned`; scenes/). Everybody who takes part stands there from the time the place is still far off, grazes and lives on; and as we come, the scene
// begins so much before the place from which it is seen best that its best moment falls there: at 1x some steps before, at 6x a hundred metres or more. Whoever goes faster than `FASTEST` sees only the herds. Once begun it plays on, whatever
// we do, and ends by itself; not begun, it waits. Nobody is ever taken away in view.
import { hash2 } from "../../vista/common";
import { Watch } from "../shots";
import { clamp } from "./steered";
import { BUILDS } from "./builds";
import type { Actor, Place, Planned, Played, Scene } from "./kinds";

/** How much goes on, for all of it at once: 1 is something every 400 m or so. */
export const BUSY = 1;
/** Beyond that pace none begins (m/s: 6x is 5, 30x is 25). */
const FASTEST = 9,
  /** From so far off on they stand there (m along the way), besides what the scene itself needs to be begun in time. */
  AHEAD = 420,
  /** A scene is seen best from so many times as far before it as it lies to the side: some 30 degrees off the way, where the three and it are in one picture. */
  BACK = 1.35,
  /** From so near on they move (m). */
  WAKE = 210,
  /** How well a scene must be seen from the way to be played at all (0 to some 1.2: room, view, nothing before it). */
  FAIR = 0.3,
  /** So long before it begins one lives that has been rehearsed (s); and at a walk, where we come near them so slowly that one would see them stand like stones. */
  WAIT = 6,
  WAIT1 = 110,
  /** So long is looked for a place in a picture (ms), one step at least (`much`: after a jump, or when something great is near). */
  LOOK = 0.8;
/** A place that was gone through. */
interface Tried { p: Planned; worth: number; says: string; /** From where on the way it would be seen better (m of ours). */ want: number }
/** Which square of six metres a place lies in (`Planned.runs`). */
const square = (x: number, z: number) => Math.round(x / 6) * 1000003 + Math.round(z / 6);
/** We, as the herds know us (herds.ts, `Walker`). `of`: which metre of the way a metre of the day's road is; `mark`: the other way round. */
export interface Goer { now: number; x: number; z: number; yaw: number; along: number; long: number; at: (s: number) => [number, number]; going: number; want?: number; would?: number; /** How long we shall take from one metre of our way to another (s). */ takes?: (from: number, to: number) => number; /** Whether the three would stop there (m of the road). */ stays?: (m: number) => boolean; half: number; of?: (m: number) => number; mark?: (s: number) => number }
/** What the stage needs of the herds. */
export interface House {
  place: Place;
  /** Are these kinds made? (If not, they are asked for.) */
  ready: (kinds: string[]) => boolean;
  /** Is there room for so many kinds more? */
  room: (kinds: number) => boolean;
  /** Whether a place is seen from another, over the land. */
  sees: (x0: number, z0: number, x: number, z: number) => boolean;
  /** How much of the way from one place to another no tree stands over (0 to 1). */
  open: (x0: number, z0: number, x: number, z: number) => number;
  /** Whether such an animal lives there. */
  lives: (kind: string, x: number, z: number) => boolean;
  bring: (o: Show, soft: boolean) => void;
  /** Where else the grass is kept short: about low ones that belong to no scene (x, z, how far round, by how much). */
  lawns?: () => [number, number, number, number][];
  /** Whether somebody stands there who belongs to no scene. */
  others?: (x: number, z: number, r: number) => boolean;
}
/** One that is on: its animals stand there. */
export interface Show {
  p: Planned;
  scene: Scene;
  play: Played;
  id: string;
  since: number;
  /** When it began; and so long we have stood and looked at the place without that. */
  begun?: number;
  stood: number;
  /** Which herds about it have run from it. */
  stirred?: Set<object>;
  /** We are past, and it never was the time for it. */
  missed?: boolean;
  /** When and why it began, for whoever tests. */
  note?: string;
  /** They live and move: only from near enough to be seen at it (`WAKE`), or once it has begun. Till then they stand as they are, some three points high. */
  awake?: boolean;
  /** Where to look: `about`, followed softly. */
  eye?: { x: number; z: number; vx: number; vz: number };
  /** How far from there nine of ten are (m), and when that was asked. */
  wide?: { at: number; m: number };
  /** It has been gone through beforehand: then they live for as long before it begins as they did there (s), or it goes another way. */
  as?: number;
  /** The road and ourselves, as they were when it was gone through beforehand. */
  run?: Run;
  /** When we shall be there, as it was last asked. */
  till?: { on: number; t: number; now: number; v?: number };
  /** So long we have stood since it was put there (s). */
  idle?: number;
  /** The herds have let them go. */
  over?: boolean;
}
/** What the camera and the three are told of a scene: where it is now (`y` over the ground there), what it is worth (0 to 1), whether one should stop for it, and by the page's clock when it began, when its best moment is and when it is over. `view`: the metre of
 * the way from which it is seen best. Not begun: `best` is when it would be if we went on so. */
export interface Sight { id: string; scene: string; size: Planned["size"]; x: number; y: number; z: number; worth: number; stop: boolean; view: number; begun?: number; best: number; ends: number; /** From its beginning to its best (s). */ lead: number; /** How far from there those are who take part (m; nine of ten), once it has begun. */ wide: number }
const turned = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** The scenes call them by the names they had before the artist made them anew (builds.ts knows both). */
export const PLAYED: Record<string, string> = { "red-fox": "fox", "brown-hare": "hare", "wild-boar": "boar", "wild-piglet": "piglet" }, played = (k: string) => PLAYED[k] ?? k;
/** Who is lost in high grass, and a speck from thirty metres: they play nearer to us, where it is kept short (`mown`); and it is short where others play whom it would hide to the belly. */
const LOW = /^(heron|egret|hare|fox|marmot|meerkat|prairie-dog|otter|beaver|peacock|peahen|owl|lynx|caracal|jackal|coyote|piglet|monkey|panda|badger|squirrel|crab)$/, /* (one alone, spotted or the colour of the land) */ CAT = /^(puma|leopard|jaguar|snow-leopard|cheetah)$/, SHORT = /^(vulture|eagle|boar|warthog|wolf|hyena|sheep|goat|goat-tawny|gazelle|pronghorn|ibex|bighorn|puma|leopard|jaguar|snow-leopard|cheetah|ostrich|crane|pelican)$/;
const HUNTER = /^(bear-white|wolf|lion|lioness|cheetah|leopard|snow-leopard|puma|jaguar|tiger|hyena|coyote|jackal|bear|lynx|caracal|red-fox|fox)$/;
const ANYWHERE = /^(hind|stag|horse-bay|ibex|sheep|boar|piglet)$/;
const nearest = (s: Scene, cast?: readonly (readonly [string, ...unknown[]])[]) => (typeof s.near === "function" ? s.near((cast ?? []) as [string, number][]) : s.near);
const tiny = (s?: Scene, cast?: readonly (readonly [string, ...unknown[]])[]) => !!s && s.size !== "great" && !s.near && (LOW.test(cast?.[0]?.[0] ?? "") || (cast?.length === 1 && CAT.test(cast[0][0]))), mows = (p: Planned) => p.size !== "great" && p.cast.some(([k]) => LOW.test(k) || SHORT.test(k) || CUB.test(k));
/** Whom high grass hides altogether. (Two cubs at 17 and 18 m were not to be seen at all; 29 December 2026.) */
export const lowly = (kind: string) => LOW.test(played(kind)) || CUB.test(kind);
const CUB = /-(cub|pup|kit)$/;
/** Bodies somebody changes into while a scene plays. */
const WEARS: Record<string, string[]> = { peacock: ["peacock-dance"], vulture: ["vulture-flying", "gazelle"], eagle: ["eagle-flying"], crane: ["crane-dancing"] };
/** Its own clock (pack.ts, `t`): it goes on only while it lives. (One that has none is as old as one likes.) */
/** What a scene is told of the road and of us, gone through beforehand and in earnest. */
export interface Run { now: number; place: Place; play?: Played; real?: boolean; /** Somebody had to make way for us. */ met?: boolean; /** The road there, and when we come along it to be where: that may be known better before they begin (`finer`). */ way: Way; us: Us }
type Way = [number, number, number][];
interface Us { on: number; v: number; wait: number; best: number; walks: number }
const clockOf = (o: Played) => (o as { t?: number }).t ?? 1e9;
/** Let one begin at a second of its own clock that is yet to come, at most so soon (s); false: it has no such clock, or it is past that. */
const dueAt = (o: Played, at: number, soon: number) => { const t = clockOf(o); if (t > at || (soon && t < at - 2 * soon)) return false; (o as { due?: number }).due = at; return true; };
export class Stage {
  /** The day's own, sorted by where they are; and those that were asked for by hand. */
  private planned: Planned[] = [];
  on: Show[] = [];
  /** Put on once already on this walk; or when it was last asked whether the place will do (after a jump the land is not all there yet). */
  private had = new Map<Planned, number>();
  /** As they were planned, before a place was found for them, and for which pace that was (m/s). */
  private first = new Map<Planned, { p: Planned; goes: number }>();
  /** At most so many animals in one scene (a phone: 24). */
  most = 48;
  /** None at all. */
  off = false;
  /** Where the day has none of its own: scenes to be put by hand as we go, by name; and how far apart (m). */
  hand: string[] = [];
  /** Only where nothing that can be played is planned near by; else beside it, too. */
  fills = true;
  every = 420 / BUSY;
  private thought = new Set<number>();
  constructor(readonly scenes: Record<string, Scene>, private house: House) {}
  /** Which scene plays what is planned: by its name, or by what the scout calls it; and only if it knows all who take part. */
  private whose = new Map<Planned, Scene | undefined>();
  private of(p: Planned): Scene | undefined {
    if (!this.whose.has(p)) {
      const s = this.scenes[p.scene] ?? Object.values(this.scenes).find((s) => s.as === p.scene && s.cast.some((c) => p.cast.every(([k]) => c.some(([q]) => q === k))));
      // (a hare has no such body yet; then somebody else's scene comes there, `byHand`)
      this.whose.set(p, s && (s.clips || p.cast.every(([k, n]) => !n || BUILDS[k])) ? s : undefined);
    }
    return this.whose.get(p);
  }
  /** `sure`: it stands where it is to stand; else the best place about there is looked for as we come. */
  plan(l: Planned[], sure = false) { const own = l.map((p) => ({ ...p, cast: p.cast.filter(([, n]) => n > 0).map(([k, n]): [string, number] => [played(k.replace(/-lying$/, "")), n]) })); if (sure) for (const p of own) this.placed.add(p); this.planned = [...this.planned, ...own].sort((a, b) => a.s - b.s); }
  private placed = new WeakSet<Planned>();
  get all(): readonly Planned[] { return this.planned; }
  /** We are somewhere else: whoever stood there is gone, and may stand there again. */
  clear() { (this.finer = undefined), (this.on = []), (this.mown = []), this.had.clear(), (this.search = this.next = undefined); }
  /** Who is put there next, and is not ready yet. */
  private next?: { p: Planned; o: Show };
  /** Whether a scene has that place for itself: no herd is put there, and none runs there. */
  holds(x: number, z: number, r: number, but?: Planned) {
    if (this.off) return false;
    for (const p of this.planned) { if (p === but || (but && p.seed === but.seed && p.scene === but.scene) || Math.abs(p.x - x) > 160 + r) continue; const s = this.of(p); if (s && Math.hypot(p.x - x, p.z - z) < s.room + r) return true;
      // (and all the way they run: horses galloped through a flock of sheep; 20261229, 33.76 km)
      if (s && p.runs) for (let n = Math.ceil(Math.min(r, 18) / 6), i = -n; i <= n; i++) for (let j = -n; j <= n; j++) if (p.runs.has(square(x + 6 * i, z + 6 * j))) return true; }
    return false;
  }
  /** Whether they run within some ten metres of there (as they did when it was gone through). */
  course(p: Planned, x: number, z: number) { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if (p.runs?.has(square(x + 6 * i, z + 6 * j))) return true; return false; }
  /** From where on the way it is seen best: before it lies too far to the side, and where nothing stands between. */
  private view(p: Planned, w: Goer) {
    if (p.on !== undefined) { const s = this.metre(p.s, w); return { s, off: p.off ?? 18, on: this.metre(p.on, w) }; }
    const s = this.metre(p.s, w), [x, z] = w.at(s), off = p.off ?? Math.hypot(p.x - x, p.z - z), from = this.metre(p.seen[0], w), to = this.metre(p.seen[1], w), on = s - this.before(this.of(p), off, p.cast, p.toward);
    return { s, off, on: Math.min(s - 6, from + 6 < to ? clamp(on, from + 4, Math.max(from + 4, to - 2)) : on) };
  }
  /** (A great one goes on over all the land before us: that is seen from nearer by, or they are specks.) */
  private back(scene?: Scene) { return scene?.size === "great" ? 1.2 : BACK; }
  /** So far before the place it is seen from (m): the small ones from nearer by, or the grass hides them. */
  private before(scene: Scene | undefined, off: number, cast?: readonly (readonly [string, ...unknown[]])[], toward?: boolean) { const little = tiny(scene, cast), back = little ? 1.1 : this.back(scene);
    // (a phone held upright sees half as much to the sides, and the camera turns only so far: there from farther off, where it lies less aside)
    // (and at a walk a great one from further off: we stand and look at it, and it does not always go where it went when it was gone through)
    return clamp((off / Math.tan(Math.min(Math.atan(1 / back), 0.95 * this.half + 0.17))) * (scene?.size === "great" && (this.gets() < 3 || /* (and what comes toward us is beside us soon after) */ toward) ? 1.4 : 1), little ? 8 : 13, 90); }
  /** How long till we are there (s): as steep and winding as the way is (asked twice a second). By our pace alone we were 15 m past a hunt, or as much short of it. */
  private till(o: Show, on: number, w: Goer, v: number) {
    const c = o.till, far = on - w.along; if (!w.takes || far < 0 || far > 400) return far / v;
    if (c && c.on === on && c.v === w.want && w.now >= c.now && w.now - c.now < 0.5) return c.t - (w.now - c.now);
    const t = w.takes(w.along, on); o.till = { on, t, now: w.now, v: w.want }; return t;
  }
  /** Whether we shall stop for it: not on a bridge, nor in a storm. (One went on past a hunt one was thought to stand still for.) */
  private stays(p: Planned) { return !!p.stop && this.gets() < FASTEST && this.may(p.on ?? p.s - 25); }
  private may: (m: number) => boolean = () => true;
  /** So long of the time to its best moment we get on (s): for some we stop and look a little before it. (Not all of it is counted on, for now and then we do not stop.) */
  private walks(scene: Scene, p?: Planned) { return scene.best - (p && this.stays(p) ? 0.85 * Math.max(0, Watch.early(this.gets()) - 0.8) : 0); }
  private half = 0.63;
  private metre(m: number, w: Goer) { return w.of ? w.of(m) : m; }
  step(w: Goer, dt: number) {
    if (this.off) return;
    (this.along = w.along), (this.now = w.now), (this.half = w.half), (this.goer = w), (this.wants = w.want || w.would || 0);
    if (w.long > 60) this.searching(w), this.byHand(w);
    const v = Math.max(w.going, w.want ?? 0), quick = v > FASTEST;
    // -- who is put there
    this.waits = false;
    if (w.long > 60 && !this.next) for (const p of this.planned) {
      const scene = this.of(p), s = this.metre(p.s, w);
      if (!scene || (this.had.get(p) ?? -1e9) > w.now - 1.5 || s < w.along + 25) continue;
      if (s > w.along + 1200) break;
      // (their bodies are made meanwhile)
      const made = s > w.along + 900 || this.house.ready(p.cast.flatMap(([k]) => [k, ...(scene.clips ? (WEARS[k] ?? []) : [])]).map((k) => drawn(scene, k)));
      const far = s - w.along, soon = Math.max(AHEAD, 1.25 * scene.best * Math.min(v, FASTEST) + 170);
      if (far > soon + (scene.size === "great" ? 230 : 170) || Math.hypot(p.x - w.x, p.z - w.z) > 730) continue;
      // (found for another pace: anew. A place for walkers, come to at 6x, was 86 m off at its best)
      const was = this.first.get(p), goes = Math.max(1, w.going, w.want ?? 0, w.want ? 0 : (w.would ?? 0));
      if (was && this.placed.has(p) && far > 60 && Math.abs(Math.log(goes / was.goes)) > 0.7) { for (const k of Object.keys(p)) if (!(k in was.p)) delete (p as unknown as Record<string, unknown>)[k]; Object.assign(p, was.p), this.placed.delete(p); continue; }
      if (!this.placed.has(p)) {
        // (no place for it anywhere there: if the land is all there, never)
        if (!this.search) this.had.set(p, w.now), (this.hurry = far < 380 && (scene.size === "great" || !!p.stop)), (this.search = { g: this.seek(scene, s, w, p.seed, p), found: (q) => { this.said.set(p, this.why); if (!this.first.has(p)) this.first.set(p, { p: { ...p }, goes }); else this.first.get(p)!.goes = goes; if (q) Object.assign(p, q), this.placed.add(p), this.had.delete(p); else { const again = s - this.along > 260; this.had.set(p, again ? this.now + 6 : 1e9); if (!again) this.tells?.(`left out: ${p.scene} (${p.cast.map(([k, n]) => `${n} ${k}`).join(", ")}) at ${(p.s / 1000).toFixed(2)} km: ${this.why}`); } } });
        continue;
      }
      if (far > soon || !made || !this.house.room(p.cast.length)) { if (!made && far < 260 && (scene.size === "great" || p.stop)) this.waits = true; continue; }
      const of = this.fitted(p, scene);
      if (scene.needs(of, this.house.place) <= 0) { this.had.set(p, w.now); continue; }
      // (nobody comes in view near by: there was no room for them till now, or their place was found late. Out of view, behind a hill, they may still. Right after a jump all comes at once)
      const d = Math.hypot(p.x - w.x, p.z - w.z);
      if (d < 240 && w.now - this.landed > (d < 110 ? 0.3 : 5) && Math.abs(turned(Math.atan2(p.x - w.x, p.z - w.z) - w.yaw)) < w.half + 0.15 && this.house.sees(w.x, w.z, p.x, p.z)) { this.had.set(p, w.now); continue; }
      this.had.set(p, 1e9);
      let play: Played;
      // (a scene that cannot be made with these: then without it, and the walk goes on)
      const run = p.again?.(); if (run) (run.real = true), (run.now = w.now);
      try { play = scene.make(of, run?.place ?? this.house.place, w.now); if (run) run.play = play; } catch (e) { console.warn(`${p.scene} at ${Math.round(p.s)} m:`, e); continue; }
      // (whoever it brings that the cast does not name, a dancing crane for a crane: not before all are made, or they would never be drawn)
      if (!this.house.ready([...new Set(play.animals.map((a) => drawn(scene, a.kind)))])) { if (w.now > this.landed) this.had.set(p, w.now); else (this.waits = true), this.had.delete(p); continue; }
      this.next = { p, o: { p: of, scene, play, id: `scene:${p.scene}:${Math.round(p.s)}`, since: w.now, stood: 0, run } };
      break; // (one a step)
    }
    // (far off they get ready a little in every step; near by, after a jump, at once)
    if (this.next) {
      const { p, o } = this.next, d = Math.hypot(p.x - w.x, p.z - w.z);
      if (!o.play.readies || o.play.readies(d < 220 ? 1e9 : 0.7)) (this.next = undefined), (o.since = w.now), this.on.push(o), this.refine(o, p), this.house.bring(o, d > 40), (mows(p) || p.spot) && (this.mow(), this.bares(p, o.scene, w));
    }
    // (where to look, `about`: it leaps from the whole herd to the one that is run down; the eye goes over)
    for (const o of this.on) {
      const a = o.play.about?.() ?? o.play.home, e = (o.eye ??= { x: a.x, z: a.z, vx: 0, vz: 0 }), t = Math.min(dt, 0.1), W = 2.4;
      for (const [q, vq] of [["x", "vx"], ["z", "vz"]] as const) { const to = e[q] + e[vq] * t, far = clamp(a[q] - to, -14, 14); (e[q] = to + far * Math.min(1, 2 * W * t)), (e[vq] += far * W * W * t); }
      if (o.begun !== undefined && !(w.now - (o.wide?.at ?? -1e9) < 0.25 && w.now >= o.wide!.at)) { const l = o.play.animals.map((b) => Math.hypot(b.end.x - e.x, b.end.z - e.z)).sort((p, q) => p - q); o.wide = { at: w.now, m: l[Math.ceil(0.9 * l.length) - 1] ?? 0 }; }
    }
    for (const o of this.on) if (!o.awake) {
      const d = Math.hypot(o.p.x - w.x, o.p.z - w.z);
      // (at 1x they would stand like that for minutes, and be seen to)
      const u = v > 0.3 || (o.idle = (o.idle ?? 0) + dt) > 3 ? v : (w.would ?? 0), best = this.walks(o.scene, o.p); // (we stand for a moment only, after a jump)
      if (o.p.off !== undefined && u > 0.3 && u < FASTEST && d > 45) { const left = this.till(o, this.view(o.p, w).on, w, Math.max(0.6, this.pace, v > 0.3 ? 0 : 0.87 * u)) - best, as = o.p.lived ?? WAIT; if (left < as && this.finer?.o === o) this.refined(); else if (left < as) (o.awake = true), (o.as = Math.max(0.5, Math.min(as, left + (u < 3 ? 6 : 0)))); }
      else o.awake = d < WAKE + o.scene.room;
      if (o.begun !== undefined) o.awake = true;
      // (only so many round places are kept short at once, the nearest: said again when we are near)
      if (o.awake && this.mown.length) this.changed?.();
    }
    // (how fast we really get on: uphill and in bends it is less than was asked for, and a hunt began five seconds too early)
    const want = w.want ?? w.going; if (want !== this.asked || w.going < 0.6 * want) (this.asked = want), (this.pace = 0.87 * Math.max(want, w.going)); else this.pace += (w.going - this.pace) * Math.min(1, dt / 6);
    const g = Math.max(0.2, this.pace);
    // -- whether it is time
    for (const o of this.on) if (o.begun === undefined && !o.over && !quick && w.now - o.since > 1.2) {
      const { s, off, on } = this.view(o.p, w), far = Math.hypot(o.p.x - w.x, o.p.z - w.z), aside = Math.abs(turned(Math.atan2(o.p.x - w.x, o.p.z - w.z) - w.yaw)), best = o.scene.best, on1 = this.walks(o.scene, o.p);
      if (w.long > 60 && v > 0.2) {
        o.stood = 0;
        // (what is left to go till its best moment; and how far it would lie before us then, if it began now)
        const left = on - w.along, till = this.till(o, on, w, g), then = s - on + g * (till - on1);
        if (o.as === undefined ? till > on1 : clockOf(o.play) < o.as - 0.1 ? till > (g < 3 ? 0.4 : 0.92) * on1 : till > 1.1 * on1 + (g < 3 ? 12 / g : 0)) continue;
        if (!o.missed) o.note = `begun ${Math.round(left)} m before the place, ${till.toFixed(1)} s at ${g.toFixed(1)} m/s (now ${w.going.toFixed(1)}), its best after ${best} s, lived ${clockOf(o.play).toFixed(1)} s${o.as === undefined ? "" : ` of ${o.as.toFixed(1)}`}`;
        // (we came to it late, by a jump or because we went too fast till now: if enough of it is seen, still; else they graze on)
        if (then < (o.scene.size === "great" || o.p.stop ? 0.2 : 0.45) * (s - on)) { if (!o.missed) this.tells?.(`too late: ${o.id}, ${o.note}`); o.missed = true; continue; }
      } else {
        // (we stand: after a while, if we look that way and are near enough)
        o.stood = far < Math.min(45 + 5 * o.scene.room, /* (a hunt began two hundred metres off, because the three stood a moment) */ 85) && aside < w.half + 0.1 ? o.stood + dt : 0;
        if (o.stood < 4) continue;
      }
      (o.missed = false), (o.begun = w.now); if (o.as === undefined || !dueAt(o.play, o.as, 0.1)) o.play.begin(w.now);
    }
    if (this.on.some((o) => o.over)) (this.on = this.on.filter((o) => !o.over)), this.mown.length && this.mow();
  }
  /** Where the grass is short for the small ones: round places, as the ground birds have them (life.ts). It is so from before one sees it till they are gone. */
  mown: [number, number, number, number][] = [];
  /** Told when that changes; and where no flowers, bushes or stones are to stand, for they hide them as well (`gently`: it may be seen). */
  changed?: () => void;
  clears?: (at: [number, number, number][], gently: boolean) => void;
  /** Round about them, and before them as we see them. */
  private bares(p: Planned, scene: Scene, w: Goer) {
    // (a hunt: all the way it runs, as it was rehearsed, and before that as we see it from where it is at its best. In few pieces, for only so many are kept)
    if (p.spot) {
      const [x, z] = p.spot, on = Math.max(0, this.view(p, w).on), l = Math.hypot(x - p.x, z - p.z), at: [number, number, number][] = [], n = Math.min(6, Math.ceil(l / 11)); for (let k = 0; k <= n; k++) at.push([p.x + ((x - p.x) * k) / Math.max(1, n), p.z + ((z - p.z) * k) / Math.max(1, n), 7 + 2 * Math.sin(p.seed + 2.4 * k)]);
      for (const e of [on - 10, on + 6]) { const [a, b] = w.at(Math.max(0, e)), d = Math.hypot(a - x, b - z); for (let q = 11; q < d - 7; q += 8) at.push([x + ((a - x) * q) / d, z + ((b - z) * q) / d, 4.2]); }
      return this.clears?.(at.slice(0, 18), Math.hypot(p.x - w.x, p.z - w.z) < 260);
    }
    const r = Math.min(9, 3 + 0.5 * scene.room), [a, b] = w.at(Math.max(0, this.view(p, w).on)), l = Math.hypot(a - p.x, b - p.z) || 1;
    this.clears?.([[p.x, p.z, r], ...[r + 2, r + 6].filter((d) => d < l - 6).map((d): [number, number, number] => [p.x + ((a - p.x) * d) / l, p.z + ((b - p.z) * d) / l, 2.6])], Math.hypot(p.x - w.x, p.z - w.z) < 260);
  }
  mow() {
    this.mown = (this.house.lawns?.() ?? []).concat(this.on.filter((o) => mows(o.p)).flatMap(({ p, scene }): [number, number, number, number][] => { const r = Math.min(13, 6 + 0.6 * scene.room), a = p.face + 0.7; return [[p.x, p.z, r, 0.84], [p.x + 0.6 * r * Math.sin(a), p.z + 0.6 * r * Math.cos(a), 0.7 * r, 0.8]]; }), /* (and where a hunt is at its best, and before that: a jaguar and its tapir ran unseen through a green meadow, 41 m off) */ this.on.flatMap(({ p }): [number, number, number, number][] => (p.spot && p.cast.some(([k]) => HUNTER.test(k)) ? [[p.spot[0], p.spot[1], 13, 0.72], [0.55 * p.spot[0] + 0.45 * p.x, 0.55 * p.spot[1] + 0.45 * p.z, 11, 0.62]] : [])));
    this.changed?.();
  }
  /** Not more of them than there may be: of each kind so many fewer, but one. */
  private fitted(p: Planned, scene: Scene): Planned {
    const n = p.cast.reduce((a, [, k]) => a + k, 0), least = (kind: string) => scene.cast.map((c) => c.find(([k]) => k === kind)?.[1] ?? 1).reduce((a, b) => Math.min(a, b), 99);
    return n <= this.most ? p : { ...p, cast: p.cast.map(([k, m]): [string, number] => [k, Math.max(Math.min(m, least(k)), Math.floor((m * this.most) / n))]) };
  }
  /** A storm comes, or they are no longer wanted: they are off as they would be. */
  away(now: number) { for (const o of this.on) o.play.leave(now); }
  /** What is to be looked at just now, from a little before it begins till it is all but over, as long as it does not lie too far to the side of the way (`az`). */
  look(w: Goer, az: number): Sight | undefined {
    // (what one stops for comes before all else, from some seconds before one does: a hare beside the way took the look, and one walked past a hunt)
    const l = this.sights(w).filter((o) => (o.begun !== undefined ? w.now < o.ends - 3 : o.best - w.now < o.lead + 1.5) && Math.abs(turned(Math.atan2(o.x - w.x, o.z - w.z) - az)) < 1.35 && this.house.sees(w.x, w.z, o.x, o.z));
    return l.find((o) => o.stop && o.begun !== undefined && w.now > o.best - 7 && w.now < o.best + 5) ?? l[0];
  }
  /** Something great is to come on the next `far` metres, or goes on: then nobody stops for a mere view before it. (They stood at a viewpoint, looking to the left, while a hunt went by a hundred metres before them on the right; 20261229, 5.92 km.) */
  comes(w: Goer, far: number) {
    const great = (p: Planned) => !!p.stop && !!this.of(p); if (this.off) return false;
    return this.on.some((o) => great(o.p) && !o.over && !o.missed && (o.begun !== undefined ? w.now < o.begun + o.scene.best + 6 : this.view(o.p, w).on > w.along && this.view(o.p, w).on < w.along + far))
      || this.planned.some((p) => great(p) && !this.on.some((o) => o.p === p) && (this.had.get(p) ?? 0) < 1e9 && this.metre(p.s, w) > w.along + 30 && this.metre(p.s, w) < w.along + far);
  }
  /** What there is to be looked at now, or before long; the nearest to its time first. */
  sights(w: Goer): Sight[] {
    const v = Math.max(0.3, w.going, w.want ?? 0);
    return this.on.filter((o) => !o.over && !o.missed && (o.begun !== undefined || v < FASTEST) && o.play.done(w.now) < 1).map((o): Sight => {
      const { on } = this.view(o.p, w), home = o.eye ?? o.play.home, begun = o.begun, best = begun !== undefined ? begun + o.scene.best : w.now + Math.max(o.scene.best, (on - w.along) / v);
      return { id: o.id, scene: o.scene.name, lead: o.scene.best, size: o.scene.size, x: home.x, y: this.house.place.height(home.x, home.z), z: home.z, worth: o.p.worth, stop: !!o.p.stop, view: on, begun, best, ends: best - o.scene.best + (o.scene.long[0] + o.scene.long[1]) / 2, wide: o.wide?.m ?? 0 };
    }).sort((a, b) => a.best - b.best);
  }
  private larger(p: Planned, scene: Scene): Planned {
    type Cast = readonly (readonly [string, ...unknown[]])[];
    // (the day names the hunter first, the scene last)
    const hunter = (c: Cast) => (c.find(([k]) => HUNTER.test(k)) ?? c[c.length - 1])[0], prey = (c: Cast) => c.filter(([k]) => k !== hunter(c)), small = (c: Cast) => prey(c).every(([k]) => LOW.test(k));
    if (scene.size !== "great" || !scene.goes || p.cast.length < 2 || !small(p.cast)) return p;
    const who = hunter(p.cast), all = scene.cast.filter((c) => !small(c) && c.every(([k]) => BUILDS[k] && this.house.lives(k, p.x, p.z))), same = all.filter((c) => hunter(c) === who),
      // (or, if nobody larger is at home there, somebody who may pass anywhere)
      any = scene.cast.filter((c) => hunter(c) === who && !small(c) && prey(c).every(([k]) => BUILDS[k] && ANYWHERE.test(k))), of = same.length ? same : all.length ? all : any.length ? any : /* (a fox has nothing larger: then who hunts there besides) */ scene.cast.filter((c) => !small(c) && this.house.lives(hunter(c), p.x, p.z) && prey(c).every(([k]) => BUILDS[k] && ANYWHERE.test(k)));
    return of.length ? { ...p, cast: of[p.seed % of.length].map(([k, a, b], i): [string, number] => [k, a + Math.floor((b - a + 0.99) * (((p.seed >> i) % 7) / 7))]) } : p;
  }
  /** Looks for the place where a scene stands best about a metre of the way: open, seen, with room, and near enough to be large in the picture. A try at a time (`next`), as many as there is time for; `best` when it is `done`. (The scout knows the land, but no
   * tree, rock or house, and puts the great ones up to 330 m off, where a stag is three points high.) */
  private *seek(scene: Scene, s0: number, w: Goer, seed: number, was?: Planned): Generator<undefined, Planned | undefined> {
    // (a hunt for hares is a hunt for nothing, for one does not see them: the same hunter after somebody larger who lives there, or another one)
    if (was) was = this.larger(was, scene);
    // (their bodies take a second or two to be made: begun with now, or they come too late for a place that was found just in time)
    if (was) this.house.ready([...new Set(was.cast.map(([k]) => drawn(scene, k)))]);
    const few = was?.cast ?? scene.cast[0].map(([kind, n]): [string, number] => [kind, n]);
    const { place, sees } = this.house, great = scene.size === "great", m = w.mark ?? ((q: number) => q), little = tiny(scene, few), /* (near enough to be large, and so far off that they have their room beside the road) */ least = nearest(scene, few) ?? Math.max(little ? 6.5 : 10, Math.min(16, 0.5 * scene.room * (little ? 0.6 : 1) + /* (a large herd stands about it on all sides) */ 0.6 * Math.max(0, few.reduce((v, c) => v + c[1], 0) - 6))), R = (i: number) => { const v = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453; return v - Math.floor(v); };
    // (the great ones are what one goes for: if there is no good place near where it was planned, one is looked for on 500 m of the way and farther from it, and the best there is will do)
    const must = !!was && (great || !!was.stop || !!scene.goes), fair = must ? 0.1 : FAIR;
    // (not so near that there is no time left for it: after a jump, or when we go fast)
    const span = was ? 80 : 60, need = this.along + this.gets() * (this.walks(scene, was) + /* (and time to go through it beforehand: `spare`) */ (this.gets() > 3 ? 6.5 : 2)) + this.before(scene, least + 6, few), lowest = Math.max(this.along + 30, need < s0 + (must ? 200 : 0.6 * span) ? need : 0);
    let most = 0; const good: [v: number, p: Planned][] = [], no = { tried: 0, unseen: 0, taken: 0, unfit: 0, hidden: 0 };
    for (let k = 0; k < 90 || (must && k < 240 && (most < FAIR || good.length < 5)); k++, yield) {
      const wide = k < 90 ? 1 : 3; no.tried++;
      const lo = Math.max(lowest, s0 - span * wide), hi = Math.max(s0 + span * wide, lo + 20), s = clamp(lo + R(k) * (hi - lo), this.along + 30, w.long - 30), side = was && R(k + 100) < 0.8 ? was.side : R(k + 100) < 0.5 ? -1 : 1, off = least + (little ? 5 * R(k + 200) : ((great ? 16 : 13) + 10 * (wide - 1)) * R(k + 200) ** 1.4), goes = typeof scene.goes === "function" ? scene.goes(was?.cast ?? []) : (scene.goes ?? 0), toward = !!scene.either && k % 2 === 1, on1 = toward ? -1 : 1, /* (the way it runs: ours, or toward us) */ [x0, z0] = w.at(clamp(s - on1 * (2 + goes), 0, w.long)), [x1, z1] = w.at(s + on1 * 2), l = on1 * (Math.hypot(x1 - x0, z1 - z0) || 1), [xm, zm] = goes ? [x0, z0] : [(x0 + x1) / 2, (z0 + z1) / 2], x = xm + ((z1 - z0) / l) * off * side, z = zm - ((x1 - x0) / l) * off * side,
        [vx, vz] = w.at(Math.max(0, s - this.before(scene, off, few, toward))),
        // (turned so that it is seen from the side it asks to be seen from)
        face = goes ? Math.atan2(x1 - x0, z1 - z0) + 0.3 * (R(k + 400) - 0.5) : Math.atan2(vx - x, vz - z) - (scene.from ?? 6.283 * R(k + 300)) + 0.4 * (R(k + 400) - 0.5),
        tx = x + Math.sin(face) * goes, tz = z + Math.cos(face) * goes,
        eyes = [110, 80, 55, 35, 18].map((b) => w.at(Math.max(0, s - b))), see = eyes.filter(([a, b]) => sees(a, b, tx, tz) && (!goes || sees(a, b, x, z))).length / eyes.length;
      if (see < (wide > 1 ? 0.4 : 0.6)) { no.unseen++; continue; }
      if (this.holds(x, z, 60, was)) { no.taken++; continue; }
      const casts = scene.cast.filter((c) => c.every(([q]) => this.house.lives(q, x, z))), who = casts.length ? casts : scene.cast,
        cast = was?.cast ?? who[Math.floor(R(1) * who.length)].map(([kind, a, b], i): [string, number] => [kind, a + Math.floor((b - a + 0.99) * R(i + 7))]).filter(([, n]) => n > 0),
        p: Planned = { ends: "", worth: 0.7, seed: seed % 100003, ...was, scene: scene.name, size: scene.size, s: m(s), x, z, face, side: side as 1 | -1, cast, toward, on: undefined, again: undefined, lived: undefined, runs: undefined, ...(goes ? { spot: [tx, tz] as [number, number] } : {}), seen: [m(Math.max(0, s - (see > 0.9 ? 130 : 70))), m(Math.min(w.long, s + 20))] },
        // (and where the way bends off just then, it would lie beside the picture)
        [ax, az] = w.at(Math.max(0, s - this.before(scene, off, few, toward) + 7)), /* (where it is at its best, not where it begins: a hunt begins behind us) */ aside = Math.abs(turned(Math.atan2(tx - vx, tz - vz) - Math.atan2(ax - vx, az - vz))),
        fit = scene.needs(p, place), /* (horses grazed through somebody who sat there; 20261229, 33.8 km) */ alone = this.house.others?.(x, z, Math.max(4, 0.7 * scene.room)) ? 0.4 : 1, fine = fit * alone * see * Math.max(0.3, 1.25 - (off - least) / 45) * clamp(1 - (aside - 0.5) / 0.5, 0.05, 1);
      // (trees between us and it, on the last of the way there: they hide more than the land does)
      const v = fine > 0.5 * most ? fine * [eyes[1], eyes[2], eyes[3]].reduce((a, [q, r]) => a + this.house.open(q, r, tx, tz) ** 3 / 3, 0) : 0;
      if (fit <= 0) no.unfit++; else if (v < FAIR) no.hidden++;
      if (v > 0.35 * most) good.push([v, p]), (most = Math.max(most, v));
    }
    // (rather none than one that nobody sees)
    this.why = `of ${no.tried} places ${no.unseen} not seen from the way, ${no.taken} taken, ${no.unfit} not fit for it, ${no.hidden} poorly seen; the best ${most.toFixed(2)}`;
    if (most < fair) return undefined;
    good.sort((a, b) => b[0] - a[0]);
    // (by turns one of each course, the best first: both are to be gone through)
    if (scene.either) { const l = [false, true].map((t) => good.filter(([, p]) => !!p.toward === t)), first = l[0][0]?.[0] >= (l[1][0]?.[0] ?? 0) ? 0 : 1; good.length = 0; for (let i = 0; i < Math.max(l[0].length, l[1].length); i++) for (const o of [l[first][i], l[1 - first][i]]) if (o) good.push(o); }
    if (!good.length || !(scene.goes || great)) return good[0]?.[1];
    if (this.spare(good[0][1], scene, w) < 0) return (this.why += `; no time to go through it (${this.spare(good[0][1], scene, w).toFixed(1)} s, ${(this.now - this.landed).toFixed(1)} s after a jump)`), good[0][1];
    // (a hunt runs where it likes, and the land has its say: so the great ones are gone through beforehand, unseen, and that one is taken whose best moment comes before us)
    let best: Planned | undefined, top = 0; const said = new Set<number>(); this.almost = undefined as Tried | undefined;
    for (const [v, p] of good) {
      if (said.size > (must && top < 0.25 ? 7 : 3) || top > 0.62 || (said.size && this.spare(p, scene, w) < 0)) break;
      // (another place, not the same one three steps on)
      const at = Math.round(p.s / 12) + 1e5 * p.side + (p.toward ? 3e5 : 0); if (said.has(at)) continue; said.add(at);
      for (let q: Planned = p, n = 0; n < 3; n++) {
        const it = this.rehearsed(q, scene, w); let u = it.next();
        // (no time left for it: the best so far, or the likeliest)
        while (!u.done) { if (this.spare(q, scene, w) < 0) return (this.why += `; no time for more${top > 0.05 || !this.almost ? "" : `, once through: ${this.almost.says}`}`), top > 0.05 ? best : this.rough(p, scene, w, this.almost); yield; u = it.next(); }
        const o = u.value; if (!o) break;
        this.why += `; gone through at ${Math.round(p.s)} m${p.toward ? ", toward us" : ""}: ${o.p.off?.toFixed(0)} m off, ${o.says}`;
        const worth = o.worth * (0.6 + (0.4 * v) / most); if (worth > top) (top = worth), (best = o.p);
        // (beyond, or on our road: all of it so much to the side; and what is left of that by turning them, for where they begin they need their room beside the road. Twice)
        if (o.worth > 0.62 || Math.abs(o.by) < 5) break;
        const shift = p.side * Math.max(p.side * o.by, Math.min(0, least - p.side * o.lies)), [on, to] = o.ran, long = Math.hypot(on, to), aim = clamp(to + o.by - shift, -0.95 * long, 0.95 * long),
          turn = Math.abs(o.by - shift) > 3 && long > 8 ? turned(Math.atan2(aim, Math.sign(on || 1) * Math.sqrt(long * long - aim * aim)) - Math.atan2(to, on)) : 0;
        // (all of it, or where there is no room for that some of it)
        const q0 = q, next = [[1, 1], [0, 1], [0.5, 0.5], [0, 0.5], [1, 0]].map(([a, b]) => ({ ...q0, x: q0.x + a * shift * o.right[0], z: q0.z + a * shift * o.right[1], face: q0.face + b * clamp(turn, -1.1, 1.1) })).find((q) => (q.x !== q0.x || q.face !== q0.face) && !this.holds(q.x, q.z, 60, was) && scene.needs(q, place) > 0);
        if (!next) break; q = next;
      }
    }
    return top > (must ? 0.12 : 0.25) ? best : undefined;
  }
  /** Why the place looked for last was taken, or none was; and of each scene. */
  why = "";
  said = new Map<Planned, string>();
  /** Told of each scene that is left out, or too late, and why (a trial page says it on the console). */
  tells?: (text: string) => void;
  /** How fast we shall get on till then (m/s). */
  private gets() { return Math.min(FASTEST, Math.max(this.pace, 0.87 * this.wants, 0.8)); }
  /** So long there is yet to look for a better place (s): they must stand there before we are so near that one would see them come (`step`), and have the time till their best. */
  private spare(p: Planned, scene: Scene, w: Goer) {
    const v = this.gets(), left = p.on === undefined ? this.left(p, w) - this.before(scene, p.off ?? 18, p.cast, p.toward) : this.metre(p.on, w) - this.along, far = Math.hypot(p.x - this.last[0], p.z - this.last[1]);
    // (gone through they are while they stand there, `finer`; gazelles that came five seconds after a jump were seen to come, 234 m off)
    if (this.hasty && far < 262) return -1;
    return Math.min(Math.max((far - 262) / v, 4.5 - (this.now - this.landed)), left / v - this.walks(scene, p) - (v > 3 ? 5 : 1.5));
  }
  /** Somebody great is still without a place, and near: a page that has not shown anything yet waits a little. */
  get urgent() { return this.waits || (!!this.search && this.hurry); }
  /** Its place is known, but their bodies are still being made. */
  private waits = false;
  /** It has waited long enough: whoever would be too near to come afterwards takes the best place found so far. */
  hastens(on: boolean) { this.hasty = on; }
  private hasty = false;
  /** So far it is till there (m), now, not when the search began. */
  private left(p: Planned, w: Goer) { return this.metre(p.s, w) - this.along; }
  private along = 0;
  private now = 0;
  private asked = -1;
  private pace = 1;
  /** The pace that is asked for; when we stand, the one we shall go on at (m/s). */
  private wants = 0;
  /** The road, and ourselves as we come along it to be `on` (m of the road) when it is at its best: so it is gone through beforehand (`rehearsed`), and so it is played. (Six centimetres of a step aside for the three, taken in one and not in the other, and three
   * seconds later the chase was twenty metres off.) Only if we are really somewhere else than that they look where we are. */
  private known(way: Way, us: Us) {
    const run: Run = { now: 0, place: this.house.place, way, us }, real = this.house.place.ours,
      by = (x: number, z: number, most: number) => { let d = most * most, k = -1; for (let i = 0; i < way.length; i++) { const e = (way[i][0] - x) ** 2 + (way[i][1] - z) ** 2; if (e < d) (d = e), (k = i); } return k; },
      // (so long till its best, by its own clock)
      left = () => { const o = run.play as { t?: number; b?: number } | undefined, t = o?.t ?? 0, b = o?.b ?? -1; return us.best - (b >= 0 ? b : t - us.wait); };
    run.place = { ...this.house.place,
      road: (x, z) => { const k = by(x, z, 16); if (k < 0) return 40; let d = 40; for (let i = Math.max(0, k - 1); i < Math.min(way.length - 1, k + 1); i++) { const [a, b] = way[i], ex = way[i + 1][0] - a, ez = way[i + 1][1] - b, f = clamp(((x - a) * ex + (z - b) * ez) / (ex * ex + ez * ez || 1), 0, 1); d = Math.min(d, Math.hypot(x - a - f * ex, z - b - f * ez)); } return d; },
      ours: (x, z, r, t1) => {
        const back = us.v * Math.max(0, left() - us.best + us.walks); if (run.real && Math.abs(us.on - back - this.mark) > 7 && real?.(x, z, r, t1)) return true;
        const k = by(x, z, r + 0.6); if (k < 0) return false; const at = us.on - back, dt = Math.max(0, t1 - run.now), q = way[k][2]; return q > at - 4 + 0.4 * us.v * dt && q < at + 25 + Math.max(3, 1.4 * us.v) * dt ? (run.met = true) : false; },
    };
    return { by, run };
  }
  private mark = 0;
  /** The best that was gone through once, and would have been again. */
  private almost?: Tried;
  /** From where we shall see it, how long we walk while it plays and how long they live before it (`spare`: and stand before that, s); the road there. (The road and the time may be given, `like`: they stand there already.) */
  private comesTo(p: Planned, scene: Scene, w: Goer, from?: number, spare = 2, like?: { way: Way; wait: number }) {
    const m = w.mark ?? ((q: number) => q), s0 = this.metre(p.s, w), on0 = from ?? s0 - this.before(scene, 18, p.cast, p.toward), v = this.gets(), walks = this.walks(scene, { ...p, on: m(on0) });
    const way: Way = like?.way ?? []; if (!like) for (let q = Math.max(0, s0 - 130); q <= Math.min(w.long, s0 + 110); q += 2.5) way.push([...w.at(q), m(q)]);
    return { m, s0, on0, v, walks, way, wait: like?.wait ?? clamp((on0 - this.along) / v - walks - spare, 1, v > 3 ? WAIT : WAIT1 * Math.min(1, 14 / p.cast.reduce((n, c) => n + c[1], 0))) };
  }
  /** There is no time to go through it before they must stand there: then it stands there, and is gone through while they stand (`finer`). On the laptop three cheetahs hunted a hundred and thirty metres off after a jump, for the run through was not done in time. */
  private rough(p: Planned, scene: Scene, w: Goer, once?: Tried): Planned {
    if (once) return { ...once.p, better: [once.want] };
    const { m, on0, v, walks, way, wait } = this.comesTo(p, scene, w, undefined, 14); return { ...p, on: m(on0), off: 18, lived: wait, again: () => this.known(way, { on: m(on0), v, wait, best: scene.best, walks }).run, better: [undefined] };
  }
  /** One that stands there and is gone through meanwhile. */
  private finer?: { o: Show; p: Planned; g: Generator<undefined, Tried | undefined>; book: { almost?: Tried }; ms: number };
  private refine(o: Show, p: Planned) {
    const run = o.run; if (!run || !p.better) return; const book: { almost?: Tried } = {}, { better, ...of } = p;
    this.finer = { o, p, book, ms: 0, g: this.rehearsed(of, o.scene, this.goer!, better[0], 0, { way: run.way, wait: run.us.wait }, book) };
  }
  private goer?: Goer;
  private turn = false;
  /** It is known now, or as well as there was time for: that is when it begins. */
  private refined(found?: Tried) {
    const f = this.finer!, { o, p } = f, once = f.book.almost, q = found && !(once && once.worth > found.worth) ? found : once; this.finer = undefined; if (!q || o.awake || o.begun !== undefined) return;
    const { on, off, spot, seen, runs, side, s, again, lived } = q.p, now = { on, off, spot, seen, runs, side, s, again, lived, better: undefined }; Object.assign(p, now); if (o.p !== p) Object.assign(o.p, now);
    const us = (again?.() as Run | undefined)?.us; if (us) Object.assign(o.run!.us, us); o.till = undefined; this.mow(); this.bares(o.p, o.scene, this.goer!);
    this.said.set(p, `${this.said.get(p) ?? ""}; gone through while they stood there${found ? "" : " (once, no time for more)"}, ${f.ms.toFixed(0)} ms: ${off?.toFixed(0)} m off, ${q.says}`);
  }
  /** Goes through a scene without anybody to see it, till its best moment: where that is then, and how well it is seen from the way (0 to 1). `by`: so far it would better lie to the `right` of the way; `lies`: so far to the right it began, and `ran`: how far along the way it went, and to the right (m). */
  private *rehearsed(p: Planned, scene: Scene, w: Goer, from?: number, again = 0, like?: { way: Way; wait: number }, book: { almost?: Tried } = this as unknown as { almost?: Tried }): Generator<undefined, (Tried & { by: number; right: [number, number]; ran: [number, number]; lies: number }) | undefined> {
    const { sees, open } = this.house, { m, s0, on0, v, walks, way, wait } = this.comesTo(p, scene, w, from, 2, like); let play: Played, t = 0, till = wait + scene.best;
    // (they keep off the road, and out of the way of the three and of us, who come along just then: gazelles gone through beforehand without that ran the other way in earnest. `Lane` knows neither so far ahead)
    const { by, run } = this.known(way, { on: m(on0), v, wait, best: scene.best, walks });
    try { play = run.play = scene.make(this.fitted(p, scene), run.place, 0); } catch { return undefined; }
    const runs = new Set<number>(), seen = (n: number) => { if (n % 12 === 0) for (const o of play.animals) { const m = o.at(t); runs.add(square(m.x, m.z)); } };
    while (play.readies && !play.readies(0.3)) yield;
    // (nobody sees them: no bones are worked out. Half the time, and they go where they went)
    for (const b of (play as { bodies?: { blind?: boolean }[] }).bodies ?? []) b.blind = true;
    dueAt(play, wait, 0); for (; clockOf(play) < wait && t < 3 * wait; t += 1 / 60, yield) (run.now = t), play.live(t), seen(6 + Math.round(t * 60));
    till = t + scene.best; if (clockOf(play) > 1e8) play.begin(t);
    let n = 0; for (const t0 = t; t < t0 + scene.best; t += 1 / 30, yield) (run.now = t), play.live(t), seen(n++);
    const a = { ...(play.about?.() ?? play.home) }, who: [number, number][][] = [t, t - 2].map((t1) => play.animals.map((o) => { const m = o.at(t1); return [m.x, m.z]; }));
    // (and a little later, for one looks on)
    for (const t0 = t; t < t0 + 3; t += 1 / 30, yield) (run.now = t), play.live(t), seen(n++);
    // (and on as they go then, for some seconds more)
    for (const o of play.animals) { const m = o.at(t), q = o.at(t - 0.5); if (Math.hypot(m.x - q.x, m.z - q.z) < 12) for (let k = 1; k < 14; k++) runs.add(square(m.x + k * (m.x - q.x), m.z + k * (m.z - q.z))); }
    who.push(play.animals.map((o) => { const m = o.at(t); return [m.x, m.z]; })); let s = s0, off = 1e9;
    for (let q = Math.max(0, s0 - 90); q <= Math.min(w.long, s0 + 90); q += 2) { const [x, z] = w.at(q), d = Math.hypot(a.x - x, a.z - z); if (d < off) (off = d), (s = q); }
    const [x0, z0] = w.at(Math.max(0, s - 2)), [x1, z1] = w.at(s + 2), l = Math.hypot(x1 - x0, z1 - z0) || 1, right: [number, number] = [(z1 - z0) / l, -(x1 - x0) / l], side = (a.x - (x0 + x1) / 2) * right[0] + (a.z - (z0 + z1) / 2) * right[1] < 0 ? -1 : 1,
      good = (nearest(scene, p.cast) ?? 14) + 4;
    // (how much of the picture is them, seen from there (%), at its best, two seconds before and three after: who has the land before them, or has run past us, is not seen at all, however well the place lies; and a wolf at seventy metres is a tenth of one at twenty. Of many some are asked. For some we stop then, for others we go on)
    const stays = this.stays({ ...p, on: m(on0) }), every = Math.max(1, Math.ceil(play.animals.length / 9)), fill = (on: number, nice: boolean, only?: readonly number[]) => who.map((l, k) => {
      const e = clamp(on + (k === 1 ? -(stays ? 0.3 : 2) : k === 2 && !stays ? 3 : 0) * v, 0, w.long), [q, r] = w.at(e), [ux, uz] = w.at(e + 7), to = Math.atan2(ux - q, uz - r); let sum = 0;
      for (let j = 0; j < (only ?? l).length; j += only ? 1 : every) { const i = only ? only[j] : j, [x, z] = l[i], /* (the three are to be in the picture as well: what lies farther aside is cut off, or was, till the look had come round. At a walk horses galloped past half outside it; 20261229, 0.17 and 33.7 km) */ in1 = clamp((this.half + 0.45 - Math.abs(turned(Math.atan2(x - q, z - r) - to))) / 0.45, 0, 1); if (!in1 || !sees(q, r, x, z)) continue; const h = (162 * play.animals[i].size) / Math.max(6, Math.hypot(x - q, z - r)); sum += in1 * (only ? 1 : every) * 0.0034 * h * h * (!nice || open(q, r, x, z) > 0.99 ? 1 : 0.2); }
      return sum; }), much = ([a, b, c]: number[]) => 0.45 * Math.sqrt(clamp(a / 1.2, 0, 1)) + 0.25 * Math.sqrt(clamp(b / 1.2, 0, 1)) + 0.3 * Math.sqrt(clamp(c / 0.8, 0, 1)),
      // (and one wants to see who hunts as well as whom: two dozen gazelles filled the picture, and the cheetah was a speck beside it)
      hunts = play.animals.flatMap((o, i) => (p.cast.length > 1 && scene.goes && HUNTER.test(o.kind) ? [i] : [])), seenBy = (on: number, nice: boolean) => { if (!hunts.length) return much(fill(on, nice));
        // (the one of them that is seen best, at each of the three moments: 0.17% is one that stands some 4% of the picture's height. All of them together were enough with six lions of 2%, and a bear that was beside the picture when it had them counted in full for being seen three seconds later; 20261229, 8.8 and 31.4 km)
        const [a, b, c] = hunts.map((i) => fill(on, nice, [i])).reduce((q, l) => q.map((v, k) => Math.max(v, l[k])), [0, 0, 0]).map((v) => Math.sqrt(clamp(v / 0.17, 0, 1))); /* (one with the other, not one for the other: ten horses filled the picture, and the puma behind them was 88 m off; 20261230, 2.4 km) */ return Math.sqrt(much(fill(on, nice)) * (0.6 * a + 0.15 * b + 0.25 * c)); };
    // (from where on the way that is most. Gazelles that came toward us were finest two seconds before their best, and past us at it)
    let want = /* (they stand there already, and have so long to live before it: not sooner) */ like ? on0 : s - this.before(scene, off, p.cast, p.toward), top = -1;
    for (const by of [0, -8, -16, -24, -32]) { const on = Math.min(s - 6, s - this.before(scene, off, p.cast, p.toward) + by); if ((by < 0 || like) && on - this.along < v * (this.walks(scene, p) + (like ? like.wait : v > 3 ? 3 : 1))) continue; const u = seenBy(on, false) - 0.002 * Math.abs(by); if (u > top + 0.01) (top = u), (want = on); yield; }
    // (it comes to its best elsewhere than we thought, and so shall we: once more, for they keep out of our way, and the gazelles ran elsewhere in earnest)
    // (unless none of them came near our road: then it is all one to them where we are)
    const apart = !run.met && who.every((l) => l.every(([x, z]) => run.place.road(x, z) > 7));
    const on = apart ? want : on0, eyes = [on, on + 7, on - 14].map((q) => w.at(Math.max(0, q))), see = eyes.filter(([x, z]) => sees(x, z, a.x, a.z)).length / 3, free = eyes.reduce((v, [x, z]) => v + open(x, z, a.x, a.z) ** 3 / 3, 0),
      // (and beside the picture nobody sees it, where the way bends off just then)
      [[vx, vz], [ux, uz]] = eyes, aside = Math.abs(turned(Math.atan2(a.x - vx, a.z - vz) - Math.atan2(ux - vx, uz - vz)));
    // (as we want it: on its own side of the way, some twenty metres off; and large enough: whoever stands there some 4% of the picture's height)
    const size = play.animals.reduce((q, b) => q + b.size, 0) / Math.max(1, play.animals.length), tall = /* (measured in the picture: wolves 54 m off 2.8%) */ (90 * size) / Math.hypot(a.x - vx, a.z - vz);
    const fills = fill(on, true), shown = seenBy(on, true), hunter = hunts.length ? `, who hunts ${fill(on, true, hunts).map((v) => v.toFixed(2)).join(", ")}%` : "";
    // (rather not where others stand already, or play)
    let met = 0; for (const c of runs) { const i = Math.round(c / 1000003), j = c - i * 1000003; if (this.house.others?.(6 * i, 6 * j, 4) || this.holds(6 * i, 6 * j, 1, p)) met++; }
    const worth = clamp(1 - 0.12 * met, 0.15, 1) * see * free * (0.1 + 0.9 * shown) * clamp(tall / 4, 0.15, 1) * clamp(1.2 - Math.abs(off - good) / 34, 0.02, 1) * clamp((off / good - 0.35) / 0.3, 0, 1) * clamp(1.45 - 1.1 * aside, 0.05, 1);
    const h = by(p.x, p.z, 90), ran: [number, number] = [(a.x - p.x) * -right[1] + (a.z - p.z) * right[0], (a.x - p.x) * right[0] + (a.z - p.z) * right[1]], lies = h < 0 ? p.side * 20 : (p.x - way[h][0]) * right[0] + (p.z - way[h][1]) * right[1];
    const says = `seen ${see.toFixed(2)}, nothing before it ${free.toFixed(2)}, ${fills.map((v) => v.toFixed(2)).join(", ")}% of the picture is them (at its best, 2 s before, 3 s after)${hunter}, ${tall.toFixed(1)}% high, ${Math.round(aside * 57.3)}° aside${met ? `, others in the way at ${met} of ${runs.size} squares` : ""}: ${worth.toFixed(2)}`;
    const found: Tried & { by: number; right: [number, number]; ran: [number, number]; lies: number } = { says, p: { ...p, runs, lived: wait, again: () => this.known(way, { on: m(on), v, wait, best: scene.best, walks }).run, s: m(s), on: m(on), side: side as 1 | -1, off, spot: [a.x, a.z], seen: [m(Math.max(0, s - 130)), m(Math.min(w.long, s + 20))] }, worth, by: p.side * good - side * off, right, ran, lies, want };
    // (and if there is no time for that, so: they stood 122 m off at a walk, for a finished run was thrown away)
    if (Math.abs(want - on0) > 4 && !apart && again < 2) { if (!book.almost || worth > book.almost.worth) book.almost = found; return yield* this.rehearsed(p, scene, w, want, again + 1, like, book); }
    return found;
  }
  /** The same at once: a scene put by hand; undefined if there is no such place. */
  find(name: string, s0: number, w: Goer, seed = Math.round(s0)): Planned | undefined {
    const scene = this.scenes[name], g = scene && this.seek(scene, s0, w, seed);
    for (let q = g?.next(); q; q = g!.next()) if (q.done) return q.value;
  }
  /** Who is looked for a place now, and what is to be done with it. */
  private from = "";
  private last: [number, number] = [1e9, 1e9];
  /** How long the search has taken so far. */
  private ms = 0;
  private pics = 0;
  /** Something great is nearer than one would like, and has no place yet. */
  private hurry = false;
  /** How long may be looked for a place in a picture when it is urgent (ms): a good deal while nothing is shown yet. */
  much?: () => number;
  /** When we came here by a jump. */
  private landed = -1e9;
  private search?: { g: Generator<undefined, Planned | undefined>; found: (p?: Planned) => void };
  private searching(w: Goer) {
    // (the way has been laid anew meanwhile, and its metres begin elsewhere: asked again)
    const [x, z] = w.at(0), from = `${x} ${z}`; if (from !== this.from) (this.from = from), (this.search = undefined);
    if (Math.hypot(w.x - this.last[0], w.z - this.last[1]) > 40) this.landed = w.now; this.last = [w.x, w.z]; this.may = w.stays ?? (() => true); this.mark = (w.mark ?? ((q: number) => q))(w.along);
    const t = performance.now();
    // (those who stand there already; and if somebody else is without a place yet, in turns)
    if (this.finer && !(this.search && (this.turn = !this.turn))) { const f = this.finer, { o } = f; if (o.awake || o.begun !== undefined || o.over || !this.on.includes(o)) this.finer = undefined; else { let q = f.g.next(); while (!q.done && performance.now() - t < (this.much?.() ?? 5)) q = f.g.next(); f.ms += performance.now() - t; if (q.done) this.refined(q.value); return; } }
    if (this.search) this.pics++;
    for (let i = 0, most = w.now - this.landed < 4 || this.hurry ? (this.much?.() ?? 5) : LOOK; this.search && (!i || performance.now() - t < most); i++) { const q = this.search.g.next(); if (!q.done) continue; const { found } = this.search; this.why += `; ${this.ms.toFixed(0)} ms of looking in ${this.pics} pictures`; (this.ms = this.pics = 0), (this.search = undefined), found(q.value); }
    this.ms += this.search ? performance.now() - t : 0;
  }
  private byHand(w: Goer) {
    if (!this.hand.length || this.search) return;
    // (by the metres of the day's road: so they lie where they lay when one comes back)
    const road = (q: number) => w.mark?.(q) ?? q;
    for (let i = Math.max(0, Math.floor(road(w.along + 90) / this.every)); ; i++) {
      const m = (i + 0.5) * this.every, s = this.metre(m, w);
      if (s > w.long - 60 || s > w.along + 420) return;
      if (this.thought.has(i)) continue;
      this.thought.add(i);
      if (this.fills && this.planned.some((p) => Math.abs(p.s - m) < 0.6 * this.every && this.of(p))) continue;
      const [x, z] = w.at(s), names = this.hand.filter((n) => this.scenes[n]?.cast.some((c) => c.every(([k]) => this.house.lives(k, x, z)))), name = names[Math.floor(hash2(i, names.length, 877) * names.length)], scene = name ? this.scenes[name] : undefined;
      if (scene) this.search = { g: this.seek(scene, s, w, 1000 + i), found: (p) => p && this.plan([p], true) };
      return; // (one a step)
    }
  }
}
/** By which name the card has one of a scene. */
export const drawn = (s: Scene, kind: string) => (s.clips && !(s.mixed && BUILDS[kind]) ? kind : `${kind}+`);
/** Those of one kind out of a scene, as the herds have them. */
export function part(o: Show, kind: string): { animals: Actor[]; home: { x: number; z: number }; live(now: number): void } {
  const animals = o.play.animals.filter((a) => a.kind === kind), home = { x: o.p.x, z: o.p.z };
  return { animals, home, live(now) { /* (who has not taken a step yet may not know where they stand, `end`) */ if (!o.awake) return; if (o.run) o.run.now = now; o.play.live(now); if (animals.length) (home.x = animals.reduce((m, a) => m + a.end.x, 0) / animals.length), (home.z = animals.reduce((m, a) => m + a.end.z, 0) / animals.length); } };
}

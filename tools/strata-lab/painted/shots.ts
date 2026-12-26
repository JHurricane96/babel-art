// The camera that goes with the three travellers: mostly behind them, and where the land has something to show, somewhere else. (The owner, 2026-12-26: "good camera angles next, before looking too closely at the new biomes"; the shots are those of the films
// they had seen the day before, `acts/`, chosen here by the land itself.) It looks some way ahead along the road (`Scout`) and takes a shot only when there is time for it at the pace we go: every shot comes and goes in a glide of some eight seconds, one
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
  // open land: along beside them
  side: { at: { on: -1.5, right: 9.5, up: 2.5 }, drift: { on: 6, right: 0, up: 0.2 }, look: { on: 1.6, right: 0, up: 1.5 }, room: 0.75, least: 13, most: 20, rest: 70 },
  // close behind them, low
  close: { at: { on: -8.2, right: 2.7, up: 2.8 }, drift: { on: 1, right: 0, up: 0 }, look: { on: 4, right: -0.6, up: 1.1 }, room: 0.5, least: 12, most: 20, rest: 70 },
  // further back and higher
  high: { at: { on: -14, right: 4.5, up: 6.8 }, drift: { on: -3, right: 0.8, up: 1.4 }, look: { on: 14, right: -2, up: 1 }, room: 0.6, least: 12, most: 20, rest: 70 },
};
const PLAIN = ["side", "close", "high"];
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
    if (plain !== "side") take(plain, turn, 1e4), take(plain, -turn, 1e4);
    else for (const s of (open(m) || turn) > 0 ? [-1, 1] : [1, -1]) take("side", s, this.runs(m, far, (k) => { const q = this.look(k).side[s]; return q.high < 0.5 && q.low > -2.5; }));
    return out;
  }
}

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
  land() { this.on = this.right = this.up = this.beside = this.x = this.z = this.vx = this.vz = this.lift = this.lifts = 0; this.v.fill(0); this.look = { on: 0, right: 0, up: 1.2 }; this.deck = this.shot = undefined; this.hand = 1; this.kept = 99; this.quiet = 9; }
  /** `us`, `them`: how far along the road we and the middle of them are (m); `v`: how fast we go; `free`: how far to a side (1: right) of a place of the road the camera may go without running into something (m); `open`: to which side of a place of the
   * road there is more to see. `high`: how high the walk has the camera over the road (m). */
  step(dt: number, us: number, them: number, v: number, decks: Deck[] | undefined, room: (m: number, side: number, most: number) => number, open: (m: number) => number, scout?: Scout, high = 4.6) {
    // (two metres of air between it and what stands there: beside the last gap of the islands it went by a rock with none, and sailed 27 m up over it)
    const free = (m: number, side: number, most: number) => Math.min(most, Math.max(0, room(m, side, most + 3) - 2));
    const early = 2.2 * v, d = decks?.find((q) => q.to - q.from > 12 && them > q.from - early && them < q.to - Math.min(4, 0.1 * (q.to - q.from))), pace = Math.max(0.5, v);
    if (d && d !== this.deck) (this.side = Math.abs(this.right) > 2 ? Math.sign(this.right) : -(open(d.mid) || 1)), (this.back = false);
    this.deck = d;
    let on = 0, right = 0, up = 0, beside = 0, look: Place = { on: 0, right: 0, up: 1.2 };
    // (beside a bridge, out over what it goes over, while they cross it. Whoever is over it in a few seconds stays behind, a little to the side: out and round and back again would be a fairground)
    if (d) {
      (this.shot = undefined), (this.quiet = 0);
      const long = (d.to - d.from) / pace, q = smooth(6, 15, long), most = d.kind === "stones" ? 16 : 13, want = 4 + (most - 4) * q, far = Math.min(want, ...[0, 1.5, 3, 4.5].map((t) => free(Math.min(us + this.on + t * v + (t ? 2 : 0), d.to + 22), this.side, most)));
      // (once it must come in, because the other side is near, it comes in for good)
      if (far < 0.75 * want && them > d.mid) this.back = true;
      if (far > 2 && !this.back) (right = this.side * far), (on = q * Math.max(0, them - us - 0.55 * far)), (up = -0.9 * q), (beside = q);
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
    const w = 2.1 + 0.22 * Math.min(8, v), to = Math.max(0, need) * smooth(0.6, 2.6, Math.hypot(this.x, this.z)), n = Math.max(1, Math.ceil(dt * 60));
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

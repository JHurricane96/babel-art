// What one looks at on the walk. Till 2026-12-25 the view kept to one of nine directions beside the way for at least nine seconds, whatever went by ("sometimes there are interesting things happening around and the camera
// frustratingly just focuses ahead of us instead of turning around, or in this case looking down the bridge", the owner). Now it turns to a thing betimes, follows it as one goes by, lets it go and rests ahead a while. How the
// head itself turns, gently and never fast, is `Gaze` in glide.ts. The page asks this, and `walk.mjs looks`, which walks whole days by arithmetic.
import { hash2, smooth } from "../vista/common";
import type { Deck } from "./decks";

/** Something worth a look: where it is (its middle, m in the world), what it is worth (1: a house), from how near to how far off (m). `id`: the same as long as it is the same thing. */
export interface Thing { id: string; x: number; y: number; z: number; worth: number; near: number; far: number }
/** Whoever looks: where the eye is, which way the way goes there (from north toward east), and how fast one goes (m/s). */
export interface Looker { x: number; y: number; z: number; az: number; v: number }
/** What the things built are worth, by kind, and from how far off. (Others: 1.2, 420 m.) */
const WORTH: Record<string, [number, number]> = { wayside: [0.9, 200], hamlet: [1.5, 480], village: [1.6, 600], lone: [1.1, 380], great: [1.8, 900], mark: [1.7, 700], bridge: [1.3, 170], skystone: [1.4, 1100], isle: [1.2, 650], trunk: [1.3, 160], ropebridge: [1.2, 160], boats: [1.1, 260] };
export const worthOf = (kind: string): [number, number] => WORTH[kind] ?? [1.2, 420];
/** So far to the side one turns at most (radians), and so fast a thing may go by that one can still follow it. */
const MOST = 1.3,
  FAST = 0.3,
  turned = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

export class Looks {
  /** What one looks at now, a thing or (`off`) only the land, so far to the side of the way; and since and until when. */
  at?: { s?: Thing; off: number; down?: number; since: number; until: number };
  /** Ahead till then; and when one last looked at something. */
  private free = 6;
  /** How much longer than else one looks ahead between two things: with the three before us it is them one goes behind, and a turn to the side is for now and then. */
  calm = 1;
  last = 0;
  /** When one last looked at a thing, and which way it lay. */
  private seen = new Map<string, [number, number]>();
  /** Its own time, by which one walks (s): the page's stands still when a check goes step by step. */
  now = 0;
  /** Somewhere else at once. */
  land() {
    (this.at = undefined), (this.free = this.now + 4), (this.last = this.now), this.seen.clear();
  }
  /** Something happens on the way before us (birds go up): the view lets go of what it looks at and comes back, and stays there for so long (s). */
  ahead(secs: number) {
    if (this.at?.s) this.seen.set(this.at.s.id, [this.now, 0]);
    (this.at = undefined), (this.free = Math.max(this.free, this.now + secs));
  }
  /** Something is played there (wild/stage.ts): that is what one looks at, whatever else there is, till it is said no more. */
  hold(s?: Thing) {
    if (s) this.at = { s, off: 0, since: this.held === s.id ? this.at?.since ?? this.now : this.now, until: 1e9 };
    else if (this.held && this.at?.s?.id === this.held) this.seen.set(this.held, [this.now, 0]), (this.at = undefined), (this.last = this.now), (this.free = this.now + 3);
    this.held = s?.id;
  }
  private held?: string;
  /** What a thing is worth just now: nothing if it cannot be looked at for a while, or was just now. */
  private value(s: Thing, w: Looker) {
    const dx = s.x - w.x, dz = s.z - w.z, d = Math.hypot(dx, dz), b = turned(Math.atan2(dx, dz) - w.az), aside = d * Math.abs(Math.sin(b)), on = d * Math.cos(b);
    // (after a good while straight ahead nothing that lies there will do)
    if (d < s.near || d > s.far || Math.abs(b) > 1.15 || (this.now - this.last > 30 && Math.abs(b) < 0.3)) return 0;
    const [when, how] = this.seen.get(s.id) ?? [-1e9, 0];
    if (this.now - when < 150 && (this.now - when < 22 || Math.abs(how - b) < 0.7)) return 0;
    // (how long one can look at it: till it lies too far to the side, or goes by too fast)
    const end = Math.max(aside / Math.tan(MOST), Math.sqrt(Math.max(0, (w.v * aside) / FAST - aside * aside))), t = (on - end) / Math.max(0.3, w.v);
    if (t < 2.6) return 0;
    // (what lies straight ahead is seen anyway; and what is far on can wait till one is nearer)
    // (nor is it looked at too soon: one had looked away again before one came by it. Something far off to the side, that will never be nearer, any time)
    const soon = Math.max(aside > 0.6 * s.far ? 0.8 : 0, Math.min(1, (15 / t) ** 1.6));
    // (and rather to the same side again than from one shoulder to the other)
    const over = Math.sign(b) !== this.side && this.now - this.last < 14 ? 0.7 : 1;
    return over * s.worth * smooth(0.06, 0.3, Math.max(aside / d, 0.12 * soon)) * Math.min(1, 0.5 + t / 12) * soon * (1 - 0.4 * (d / s.far) ** 2);
  }
  /** Every half second or so. `clear`: whether one sees it from here (asked only of those that are worth it); `land`: how much there is to see of the land itself so far to the side of the way (survey.ts, `score`; asked only when one
   * has looked ahead for long). */
  choose(w: Looker, things: Thing[], clear: (s: Thing) => boolean, land: (off: number) => number, /** To which side the land falls away right beside the way (1: the right, -1: the left, 0: to none; newlands.ts, `openSide`): there one looks out most of the time. */ open: 1 | -1 | 0 = 0) {
    if (this.at && !this.at.s) {
      if (this.now < this.at.until && (this.at.down === undefined || open === Math.sign(this.at.off)) && this.pick(w, things, clear, this.at.down === undefined ? 1.1 : 1.35) === undefined) return;
      (this.free = this.now + this.calm * (this.at.down === undefined ? 3 : 4.5)), (this.side = Math.sign(this.at.off)), (this.at = undefined), (this.last = this.now);
    } else if (this.at) {
      // (it may have moved)
      const now = things.find((s) => s.id === this.at!.s!.id);
      if (now) this.at.s = now;
      const { s, until } = this.at as { s: Thing; until: number }, dx = s.x - w.x, dz = s.z - w.z, d = Math.hypot(dx, dz), b = turned(Math.atan2(dx, dz) - w.az);
      if ((this.now < until || (Math.abs(b) > 0.25 && this.now < this.at.since + 19)) && Math.abs(b) < 1.45 && d > 0.6 * s.near && (w.v * Math.abs(Math.sin(b))) / d < 1.3 * FAST && (now || !/^live/.test(s.id))) return;
      this.seen.set(s.id, [this.now, b]);
      this.at = undefined;
      // (what lay almost ahead was no turning aside)
      if (Math.abs(b) > 0.25) this.last = this.now;
      this.free = this.now + this.calm * (4.5 + 4 * hash2(Math.floor(this.now), 7, 981));
      this.side = Math.sign(b);
    }
    if (this.now < this.free) return;
    // (the longer nothing was looked at, the sooner something small will do)
    const long = this.now - this.last, best = this.pick(w, things, clear, 0.62 - 0.4 * smooth(8, 45, long));
    if (open && !(best && best.worth > 1.3)) this.at = { off: open * (0.95 + 0.2 * hash2(Math.floor(this.now), 9, 981)), down: 0.2, since: this.now, until: this.now + 9 + 5 * hash2(Math.floor(this.now), 10, 981) };
    else if (best) this.at = { s: best, off: 0, since: this.now, until: this.now + Math.min(15, 5.5 + 5 * best.worth) };
    else if (long > 14 && Math.floor(this.now * 2) % 3 === 0) {
      // (nothing stands about: then to where the land opens, or rises, to the side)
      const ahead = land(0), all = [-1.05, -0.7, 0.7, 1.05].map((off) => ({ off, much: land(off) - 0.18 * Math.abs(off) - (Math.sign(off) === this.side ? 0.12 : 0) })), one = all.reduce((a, b) => (b.much > a.much ? b : a));
      if (one.much > ahead + 0.35 - 0.95 * smooth(14, 34, long) - 0.9 * smooth(38, 70, long)) (this.side = Math.sign(one.off)), (this.at = { off: one.off, since: this.now, until: this.now + 7 + 4 * hash2(Math.floor(this.now), 8, 981) });
    }
  }
  /** Which side one looked to last, only at the land. */
  private side = 0;
  /** The thing most worth it, if one is worth at least so much. */
  private pick(w: Looker, things: Thing[], clear: (s: Thing) => boolean, least: number) {
    return things.map((s): [number, Thing] => [this.value(s, w), s]).filter(([v]) => v > least).sort((a, b) => b[0] - a[0]).slice(0, 4).find(([, s]) => clear(s))?.[1];
  }
  /** Which way to look for that, and how much up or down (radians); a little ahead of where it lies, for the head comes after. */
  where(w: Looker): { yaw: number; pitch?: number } | undefined {
    if (!this.at) return undefined;
    const { s, off, down } = this.at;
    if (!s) return { yaw: w.az + off, pitch: down && -down };
    const dx = s.x - (w.x + Math.sin(w.az) * w.v), dz = s.z - (w.z + Math.cos(w.az) * w.v), b = turned(Math.atan2(dx, dz) - w.az);
    return { yaw: w.az + Math.max(-MOST, Math.min(MOST, b)), pitch: Math.max(-0.4, Math.min(0.3, 0.8 * Math.atan2(s.y - w.y, Math.hypot(dx, dz)))) };
  }
}
/** On a bridge one looks out and down into what it goes over: slowly over it, first to one side and then to the other; whoever is over it within some twenty seconds, to one side, and begins to turn before it. How far to the side of the way,
 * and how far down (radians), so many metres along the road at so many a second; nothing where it is not time yet, or over. `open`: to which side of a place there is more to see. */
export function overDeck(d: Deck, m: number, v: number, open: (x: number, z: number) => 1 | -1 | 0): { off: number; down: number } | undefined {
  const long = d.to - d.from, t = long / Math.max(0.5, v), quick = t < 22, u = (m - d.from) / long;
  if (m < d.from - (quick ? 4 * v : 0) || u > (quick ? 0.86 : 1)) return undefined;
  const [x, z] = d.line[d.line.length >> 1],
    side = open(x, z) || (hash2(Math.floor(Math.abs(d.line[0][0])), Math.floor(Math.abs(d.line[0][1])), 982) < 0.5 ? 1 : -1);
  // (the bridge itself stays at the picture's edge to begin with and again toward its end, or one would seem to float)
  if (quick) return { off: side * (0.68 + 0.4 * smooth(0.12, 0.3, u) * smooth(0.72, 0.52, u)), down: 0.3 };
  const one = smooth(0.06, 0.2, u) * smooth(0.5, 0.4, u), two = smooth(0.5, 0.64, u) * smooth(0.94, 0.84, u);
  return { off: side * 1.08 * (one - two), down: (0.22 + 0.14 * Math.max(one, two)) * smooth(0, 0.12, u) * smooth(1, 0.9, u) };
}

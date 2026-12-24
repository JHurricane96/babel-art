// How large the picture is drawn, on a machine that cannot draw it as large as the screen thirty times a second. One size is looked for and kept. (The owner, 2026-12-24: "on laptop sometimes
// the res flips between low and high". It went down when it was slow, up again ten seconds later to a little under what had been too much, and down again.) So: while one looks it only goes
// down, and only for what lasts; it goes up when the page is opened, before there is a picture, by how long a frame truly takes; and but once in a long visit.
// `sizer.mjs` feeds it frames and counts how often it changes.

/** What is kept of a graphics chip from one visit to the next: the size that held, and the smallest that did not, and when that was (ms). */
export interface Held {
  scale: number;
  failed?: number;
  when?: number;
}
export const LEAST = 0.35;
const /** So much is looked at in one go (ms, and frames): what is slow in its middle frame is slow. */
  WINDOW = 4000,
  FEW = 8,
  /** Over the time a frame may take by so much it is slow; by so much, much too slow. */
  SLOW = 1.13,
  BAD = 1.8,
  /** So many windows on end must be slow. */
  STRIKES = 3,
  /** What failed is tried again after so long (it may have been the machine's day). */
  FORGET = 3 * 864e5,
  /** On a wall the page runs for days: once in a visit, after so long without a slow window, it may go up to where it was. */
  LONG = 20 * 6e4;

export class Sizer {
  scale: number;
  /** The smallest size that was too much. */
  failed: number;
  private when: number;
  private took: number[] = [];
  private sum = 0;
  private strikes = 0;
  private easy = 0;
  private raised = false;
  /** What it came down from in this visit. */
  private above = 0;
  /** `every`: how long a frame may take (ms). `first`: the size to begin with where nothing is kept. */
  constructor(private every: number, held: Held | undefined, first: number, private now: () => number = Date.now) {
    this.scale = Math.min(1, Math.max(LEAST, held?.scale ?? first));
    const old = !held?.failed || this.now() - (held.when ?? 0) > FORGET;
    this.failed = old ? Infinity : held!.failed!;
    this.when = old ? 0 : held!.when!;
  }
  get held(): Held {
    return { scale: this.scale, ...(this.failed < Infinity ? { failed: this.failed, when: this.when } : {}) };
  }
  /** What a frame takes once the chip is awake (ms). `time`: some frames on end, waited for, and what one of them took. A chip that had nothing to do is slow at first: on the owner's laptop a frame took
   * 28 ms just after opening, and 12.8 on the walk (2026-12-24). So where the first times are long it is kept at it, a second or so, or until it is quick; where they are short nothing is waited for. */
  wake(time: () => number, clock: () => number = () => performance.now()): number {
    const began = clock();
    let best = time();
    while (best > this.every * 0.4 && clock() - began < 1200) {
      best = Math.min(best, time());
      // (so slow that no waking makes up for it: a phone is not kept waiting)
      if (best > this.every * 2.5 && clock() - began > 500) break;
    }
    return best;
  }
  /** Before the first picture: a frame of the present size takes so long, waited for to its end. Gives how long it will take at the size it settles on. (The part that does not go by the size is
   * reckoned with it: so it asks for less than it might have.) */
  open(cost: number): number {
    const at = (s: number) => cost * (s / this.scale) ** 2,
      most = Math.min(1, this.failed * 0.9);
    let to = this.scale;
    if (cost > this.every * 0.9) to = Math.max(LEAST, this.scale * Math.sqrt((this.every * 0.84) / cost));
    // (up only with much to spare: a place may ask for twice as much as another)
    else if (most > this.scale) to = Math.max(this.scale, Math.min(most, this.scale * Math.sqrt((this.every * 0.5) / cost)));
    const then = at(to);
    this.scale = to;
    return then;
  }
  /** A frame came so long after the last (ms). `passing`: something is going on that will soon be over, a place come to, its land being completed, the page looked at again: such frames say nothing.
   * True if the size is another now. */
  frame(took: number, passing: boolean): boolean {
    if (passing) return this.clear(), false;
    this.took.push(took);
    this.sum += took;
    if (this.sum < WINDOW || this.took.length < FEW) return false;
    const mid = this.took.sort((a, b) => a - b)[this.took.length >> 1],
      lasted = this.sum;
    this.clear();
    if (mid <= this.every * SLOW) {
      this.strikes = 0;
      this.easy += lasted;
      return false;
    }
    this.easy = 0;
    this.strikes++;
    if (this.scale <= LEAST + 0.005 || (this.strikes < STRIKES && mid < this.every * BAD)) return false;
    this.strikes = 0;
    this.failed = Math.min(this.failed, this.scale);
    this.when = this.now();
    this.above ||= this.scale;
    this.scale = Math.max(LEAST, this.scale * Math.min(0.88, Math.max(0.6, 0.97 * Math.sqrt(this.every / mid))));
    return true;
  }
  /** Whether it is time to time a frame to its end, for `again`: once in a visit, long after it went down. */
  get due() {
    return !this.raised && this.above > 0 && this.easy > LONG;
  }
  /** A frame takes so long just now, waited for to its end: is there room to go up again? True if the size is another now. */
  again(cost: number): boolean {
    this.raised = true;
    const to = Math.min(this.above * 0.95, this.scale * Math.sqrt((this.every * 0.55) / cost));
    if (to < this.scale * 1.1) return false;
    this.scale = to;
    return true;
  }
  private clear() {
    this.took = [];
    this.sum = 0;
  }
}

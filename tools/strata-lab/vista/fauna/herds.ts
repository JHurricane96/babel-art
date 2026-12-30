// Herds: where the day's deer live and what each is doing at any moment of the journey.
//
// Nothing here is simulated from the start of the day: the watcher can seek anywhere and run at up
// to 250x, so where a herd is at a moment is worked out from the seed, the land and the time
// (docs/strata-fauna.md, "three layers"):
//
//   1. Herds are laid out on a grid over the whole world, one chance a cell, more where the land
//      suits deer (land.liking), each with a home, a size and its animals.
//   2. A herd's day is a plan from dawn: graze at a spot for some minutes, amble to another spot in
//      its range, and so on, each spot picked from the seed where the land suits and the way there
//      is dry.
//   3. Its animals, near the camera, each graze, look up and take a few steps on their own around
//      the herd's place, and walk or run with it when it moves.
//
// The party's passing is the one thing that changes a herd's plan: when the party comes within the
// herd's flight distance the herd runs off away from it, stands and watches, then goes on grazing
// from there. That is found by looking back over the party's path (the walk behind the party never
// changes), so a seek finds the same herd in the same place doing the same thing.
//
// Times are the journey's clock: seconds since dawn, as the party walks (main.ts journeyClock).

/** What the herds ask of the land: heights, water, and how much deer like a spot (0 to 1). */
export interface FaunaLand {
  height(x: number, z: number): number;
  water(x: number, z: number): boolean;
  liking(x: number, z: number): number;
}
/** Where the party was at a time (seconds since dawn), for times up to now. */
export type PartyAt = (t: number) => { x: number; z: number };

/** One cell of the grid herds are laid out on (m). */
export const CELL = 420;
/** How far a herd strays from its home (m). */
const RANGE = 260;
/** Ambling between spots, and running (m/s). */
const AMBLE = 0.5,
  RUN = 9;
/** The step the party's path is looked over in (s). */
const SCAN = 2;
/** The party walks no faster than this (m/s; main.ts WALK, slower on slopes): while it is far from
 * a herd, the look over its path skips ahead by as long as it would take to come near. */
const PARTY_MAX = 1.5;
/** How far a herd's deer stand from its place (m): its spots must be dry this far round. */
const SPREAD = 13;

/** A seeded hash of integers in [0, 1). */
export function hash(a: number, b: number, c: number, d = 0) {
  let h = Math.imul(a | 0, 0x27d4eb2d) ^ Math.imul(b | 0, 0x165667b1) ^ Math.imul(c | 0, 0x9e3779b1) ^ Math.imul(d | 0, 0x85ebca77);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
const smooth = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
/** Getting up to speed, and slowing to a stop, at the start and end of a run (s). */
const RUN_UP = 0.8,
  RUN_DOWN = 2;
/** How long a run of L metres takes (s). */
const runTime = (L: number) => (L < 20 ? 1 + L / 4 : L / RUN + (RUN_UP + RUN_DOWN) / 2);
/** How far into a run of L metres a deer is, τ seconds in: up to RUN, on at it, then slowing. */
function runAlong(L: number, tau: number) {
  const T = runTime(L);
  if (tau >= T) return L;
  if (L < 20) return L * smooth(tau / T);
  if (tau < RUN_UP) return (RUN * tau * tau) / (2 * RUN_UP);
  if (tau < T - RUN_DOWN) return RUN * (tau - RUN_UP / 2);
  return L - (RUN * (T - tau) ** 2) / (2 * RUN_DOWN);
}
/** How long a herd takes to fall into file setting off, or to loosen at the end of a walk (s): slowly
 * enough that no deer drifts back while the herd goes on. */
const FORM = 30;

export type DeerKind = "hind" | "stag";
export interface Member {
  kind: DeerKind;
  /** Where it keeps in the herd when grazing (m from the herd's place). */
  ox: number;
  oz: number;
  /** Its own seed. */
  seed: number;
}
/** A stretch of a herd's day: amble from a to b over [t0, t1], then graze at b until t2. */
interface Leg {
  t0: number;
  t1: number;
  t2: number;
  ax: number;
  az: number;
  bx: number;
  bz: number;
}
/** A herd's plan from a start (dawn, or after it fled): its legs, made as far as they are needed. */
interface Plan {
  start: number;
  seed: number;
  legs: Leg[];
}
/** The herd ran from the party: the moment, where it ran from and to, and when it calmed. */
export interface Flight {
  t: number;
  /** The party when the herd took flight. */
  px: number;
  pz: number;
  ax: number;
  az: number;
  bx: number;
  bz: number;
  /** Running until tRun, standing and watching until tCalm. */
  tRun: number;
  tCalm: number;
  /** How the herd stood when it took flight (each deer starts its run from where it was). */
  was: Formation;
}
/** How a herd's deer stand round its place: loose (formed 0) or in file (1) along a heading. */
export interface Formation {
  heading: number;
  formed: number;
  /** How close they keep in file (1: as loose; running, closer). */
  tight: number;
}
export interface Herd {
  id: string;
  seed: number;
  home: [number, number];
  members: Member[];
  /** How near the party may come before it runs (m), and before it looks up. */
  flight: number;
  plans: Plan[];
  flights: Flight[];
  /** The journey time up to which the party's passing has been looked for. */
  checked: number;
}

/** What a herd is doing at a moment. */
export interface HerdState {
  x: number;
  z: number;
  /** The way it faces or goes (radians, as atan2(dx, dz)). */
  heading: number;
  mode: "graze" | "walk" | "run" | "watch";
  /** How far it has gone in this mode (m), for the stride; how far into the move (0 to 1). */
  dist: number;
  /** 0 grazing loose, 1 in file on the move (eases in and out of each move). */
  formed: number;
  /** For "watch": where the party is. */
  px?: number;
  pz?: number;
  /** For "run": how the herd stood when it took flight, and how far (0 to 1) into the file it has
   * closed up from there. */
  was?: Formation;
  closed?: number;
  /** For "walk": when the move began and ends; for "graze", when the herd stopped. */
  t0?: number;
  t1?: number;
}

export class Herds {
  private cells = new Map<string, Herd | null>();
  constructor(
    private seed: number,
    private land: FaunaLand,
  ) {}

  /** The herds whose homes are within r of (x, z). */
  near(x: number, z: number, r: number): Herd[] {
    const out: Herd[] = [],
      c0 = Math.floor((x - r - RANGE) / CELL),
      c1 = Math.floor((x + r + RANGE) / CELL),
      r0 = Math.floor((z - r - RANGE) / CELL),
      r1 = Math.floor((z + r + RANGE) / CELL);
    for (let cz = r0; cz <= r1; cz++)
      for (let cx = c0; cx <= c1; cx++) {
        const h = this.cell(cx, cz);
        if (h && Math.hypot(h.home[0] - x, h.home[1] - z) < r + RANGE) out.push(h);
      }
    return out;
  }

  /** The herd of a cell, if it has one (made once, from the seed and the land). */
  cell(cx: number, cz: number): Herd | null {
    const key = `${cx},${cz}`;
    if (this.cells.has(key)) return this.cells.get(key)!;
    const S = this.seed,
      hx = (cx + 0.15 + 0.7 * hash(S, cx, cz, 1)) * CELL,
      hz = (cz + 0.15 + 0.7 * hash(S, cx, cz, 2)) * CELL;
    // How much deer like the place: the home and a ring round it.
    let like = 0;
    if (this.dry(hx, hz))
      for (let k = 0; k < 7; k++) {
        const a = (k / 6) * Math.PI * 2,
          d = k ? 110 : 0;
        like += this.land.liking(hx + Math.sin(a) * d, hz + Math.cos(a) * d);
      }
    like /= 7;
    let herd: Herd | null = null;
    if (like > 0.2 && hash(S, cx, cz, 3) < 0.75 * like) {
      const seed = Math.floor(hash(S, cx, cz, 4) * 2 ** 31),
        stags = hash(seed, 1, 0) < 0.18,
        n = stags ? 1 + Math.floor(hash(seed, 2, 0) * 3) : 3 + Math.floor(hash(seed, 2, 0) * 7),
        stagIn = !stags && hash(seed, 3, 0) < 0.45,
        members: Member[] = [],
        R = 2 + 2.1 * Math.sqrt(n);
      // Spread loose, a few metres apart.
      for (let i = 0, tries = 0; members.length < n && tries < 200; tries++) {
        const a = hash(seed, 10, tries) * Math.PI * 2,
          d = R * Math.sqrt(hash(seed, 11, tries)),
          ox = Math.sin(a) * d,
          oz = Math.cos(a) * d;
        if (members.some((m) => Math.hypot(m.ox - ox, m.oz - oz) < 2.6)) continue;
        members.push({ kind: stags || (stagIn && i === 0) ? "stag" : "hind", ox, oz, seed: Math.floor(hash(seed, 12, tries) * 2 ** 31) });
        i++;
      }
      herd = {
        id: key,
        seed,
        home: [hx, hz],
        members,
        flight: 40 + 40 * hash(seed, 5, 0),
        plans: [{ start: 0, seed, legs: [] }],
        flights: [],
        checked: -1,
      };
    }
    this.cells.set(key, herd);
    return herd;
  }

  /** Is the ground dry all round a spot, as far as the herd spreads? */
  private dry(x: number, z: number) {
    if (this.land.water(x, z)) return false;
    for (let k = 0; k < 8; k++) if (this.land.water(x + Math.sin(k * 0.785) * SPREAD, z + Math.cos(k * 0.785) * SPREAD)) return false;
    return true;
  }

  /** Is the way from a to b dry and not too steep, every 12 m? */
  private clear(ax: number, az: number, bx: number, bz: number) {
    const L = Math.hypot(bx - ax, bz - az),
      n = Math.max(1, Math.ceil(L / 12));
    let h0 = this.land.height(ax, az);
    for (let k = 1; k <= n; k++) {
      const x = ax + ((bx - ax) * k) / n,
        z = az + ((bz - az) * k) / n,
        h = this.land.height(x, z);
      if (this.land.water(x, z) || Math.abs(h - h0) / (L / n) > 0.7) return false;
      h0 = h;
    }
    return true;
  }

  /** Make a plan's legs until they reach time t. */
  private extend(herd: Herd, plan: Plan, from: [number, number], t: number) {
    const L = plan.legs;
    if (!L.length) {
      // The first leg: grazing where it starts, for a while.
      L.push({ t0: plan.start, t1: plan.start, t2: plan.start + 200 + 900 * hash(plan.seed, 20, 0), ax: from[0], az: from[1], bx: from[0], bz: from[1] });
    }
    while (L[L.length - 1].t2 < t) {
      const k = L.length,
        p = L[k - 1];
      let bx = p.bx,
        bz = p.bz;
      for (let tries = 0; tries < 6; tries++) {
        const a = hash(plan.seed, 21, k, tries) * Math.PI * 2,
          d = 40 + 150 * hash(plan.seed, 22, k, tries);
        let x = p.bx + Math.sin(a) * d,
          z = p.bz + Math.cos(a) * d;
        // Back toward home when it would stray too far.
        const hx = x - herd.home[0],
          hz = z - herd.home[1],
          hd = Math.hypot(hx, hz);
        if (hd > RANGE) (x = herd.home[0] + (hx / hd) * RANGE * 0.8), (z = herd.home[1] + (hz / hd) * RANGE * 0.8);
        if (this.land.liking(x, z) < 0.25 || !this.dry(x, z) || !this.clear(p.bx, p.bz, x, z)) continue;
        bx = x;
        bz = z;
        break;
      }
      const walk = Math.hypot(bx - p.bx, bz - p.bz) / AMBLE,
        t0 = p.t2,
        t1 = t0 + walk;
      L.push({ t0, t1, t2: t1 + 240 + 900 * hash(plan.seed, 23, k), ax: p.bx, az: p.bz, bx, bz });
    }
  }

  /** Where a plan has the herd at time t. */
  private planAt(herd: Herd, plan: Plan, from: [number, number], t: number): HerdState {
    this.extend(herd, plan, from, t);
    const L = plan.legs;
    let lo = 0,
      hi = L.length - 1;
    while (lo < hi) {
      const m = (lo + hi + 1) >> 1;
      if (L[m].t0 <= t) lo = m;
      else hi = m - 1;
    }
    const g = L[lo],
      dx = g.bx - g.ax,
      dz = g.bz - g.az,
      len = Math.hypot(dx, dz),
      // (Facing the way it last went; at the very start, a way of its own.)
      heading = len > 0.1 ? Math.atan2(dx, dz) : lo > 0 ? Math.atan2(L[lo - 1].bx - L[lo - 1].ax, L[lo - 1].bz - L[lo - 1].az) : hash(plan.seed, 24, 0) * Math.PI * 2;
    if (t < g.t1 && len > 0.1) {
      const u = (t - g.t0) / (g.t1 - g.t0);
      // (Into file at the start of a move and out of it at the end.)
      const formed = Math.min(smooth((t - g.t0) / FORM), smooth((g.t1 - t) / FORM));
      return { x: g.ax + dx * u, z: g.az + dz * u, heading, mode: "walk", dist: len * u, formed, t0: g.t0, t1: g.t1 };
    }
    return { x: g.bx, z: g.bz, heading, mode: "graze", dist: 0, formed: 0, t1: g.t1 };
  }

  /** Where the herd would be at t were the party not to come near again. */
  private calmAt(herd: Herd, t: number): HerdState {
    let i = herd.flights.length;
    while (i > 0 && herd.flights[i - 1].t > t) i--;
    if (i === 0) return this.planAt(herd, herd.plans[0], herd.home, t);
    const f = herd.flights[i - 1];
    if (t < f.tRun) {
      const dx = f.bx - f.ax,
        dz = f.bz - f.az,
        L = Math.hypot(dx, dz),
        d = runAlong(L, t - f.t),
        u = L > 0 ? d / L : 1;
      return { x: f.ax + dx * u, z: f.az + dz * u, heading: Math.atan2(dx, dz), mode: "run", dist: d, formed: smooth((f.tRun - t) / 3), was: f.was, closed: smooth((t - f.t) / 2.5) };
    }
    if (t < f.tCalm) return { x: f.bx, z: f.bz, heading: Math.atan2(f.px - f.bx, f.pz - f.bz), mode: "watch", dist: 0, formed: 0, px: f.px, pz: f.pz };
    while (herd.plans.length <= i) herd.plans.push({ start: herd.flights[herd.plans.length - 1].tCalm, seed: Math.floor(hash(herd.seed, 30, herd.plans.length) * 2 ** 31), legs: [] });
    return this.planAt(herd, herd.plans[i], [f.bx, f.bz], t);
  }

  /** Look over the party's path up to t for its coming near enough to put the herd to flight. The
   * look steps on whole multiples of SCAN, and skips only moments when the party cannot be near, so
   * a seek from dawn finds the same flights as walking there (and is quick: the party is far from
   * most herds most of the day). */
  private check(herd: Herd, t: number, party: PartyAt) {
    for (let u = Math.ceil(Math.max(0, herd.checked) / SCAN) * SCAN; u <= t; ) {
      const last = herd.flights[herd.flights.length - 1];
      if (last && u < last.tCalm) {
        u = Math.max(u + SCAN, Math.ceil(last.tCalm / SCAN) * SCAN);
        continue;
      }
      const p = party(u),
        h = this.calmAt(herd, u),
        d = Math.hypot(h.x - p.x, h.z - p.z);
      if (d > herd.flight) {
        // (Calm, a herd ambles at AMBLE at most: they cannot meet sooner than this.)
        u += SCAN * Math.max(1, Math.floor((d - herd.flight) / ((PARTY_MAX + AMBLE) * SCAN)));
        continue;
      }
      // Away from the party, turned aside where the way is wet or steep.
      const away = Math.atan2(h.x - p.x, h.z - p.z),
        run = 150 + 120 * hash(herd.seed, 40, herd.flights.length);
      let bx = h.x,
        bz = h.z;
      for (const turn of [0, 0.5, -0.5, 1, -1, 1.5, -1.5]) {
        const a = away + turn,
          x = h.x + Math.sin(a) * run,
          z = h.z + Math.cos(a) * run;
        if (this.dry(x, z) && this.clear(h.x, h.z, x, z)) {
          bx = x;
          bz = z;
          break;
        }
      }
      const tRun = u + runTime(Math.hypot(bx - h.x, bz - h.z));
      const was = { heading: h.heading, formed: h.formed, tight: tightOf(h.mode) };
      herd.flights.push({ t: u, px: p.x, pz: p.z, ax: h.x, az: h.z, bx, bz, tRun, tCalm: tRun + 40 + 50 * hash(herd.seed, 41, herd.flights.length), was });
      herd.plans.length = Math.min(herd.plans.length, herd.flights.length);
      u += SCAN;
    }
    herd.checked = Math.max(herd.checked, t);
  }

  /** What the herd is doing at journey time t, the party having walked its path up to then. */
  at(herd: Herd, t: number, party: PartyAt): HerdState {
    // A seek back: flights after t never happened yet (they are found again on the way).
    if (herd.flights.length && herd.flights[herd.flights.length - 1].t > t) {
      herd.flights = herd.flights.filter((f) => f.t <= t);
      herd.plans.length = Math.min(herd.plans.length, herd.flights.length + 1);
      herd.checked = Math.min(herd.checked, t);
    }
    if (herd.checked < t) this.check(herd, t, party);
    const h = this.calmAt(herd, t);
    if (h.mode === "graze") {
      // The party near, but not yet near enough to run: heads up, watching it.
      const p = party(t),
        d = Math.hypot(h.x - p.x, h.z - p.z);
      if (d < herd.flight * 1.7) return { ...h, mode: "watch", heading: Math.atan2(p.x - h.x, p.z - h.z), px: p.x, pz: p.z };
    }
    return h;
  }
}

/** What one animal is doing: where, which way it faces, its pose and the frame of it. */
export interface AnimalState {
  x: number;
  z: number;
  heading: number;
  pose: "walk" | "run" | "graze" | "stand";
  frame: number;
}
/** Each 7 s an animal grazing may take a few steps (1 in 8), or lift its head (1 in 5). */
const SLOT = 7,
  STEP_S = 3,
  WANDER_MAX = 24;

/** Where a member of a grazing herd has wandered to by time t: its place in the herd, moved by its
 * last few steps, and whether it is stepping now. */
function wander(m: Member, t: number) {
  const k = Math.floor(t / SLOT),
    off = (j: number): [number, number] => {
      // The place after the step in slot j (a few metres from its own place in the herd).
      const a = hash(m.seed, 50, j) * Math.PI * 2,
        d = 1 + 2.5 * hash(m.seed, 51, j);
      return [m.ox + Math.sin(a) * d, m.oz + Math.cos(a) * d];
    },
    // (1 slot in 8, and at least one in WANDER_MAX, so the last step is never far back.)
    steps = (j: number) => hash(m.seed, 52, j) < 0.125 || (j + m.seed) % WANDER_MAX === 0;
  // The last step before this slot.
  let j = k - 1;
  while (!steps(j)) j--;
  const before = off(j);
  if (!steps(k)) return { x: before[0], z: before[1], step: false, dir: Math.atan2(before[0] - m.ox, before[1] - m.oz), u: 0, since: j * SLOT + STEP_S };
  const to = off(k),
    u = smooth((t - k * SLOT) / STEP_S);
  return { x: before[0] + (to[0] - before[0]) * u, z: before[1] + (to[1] - before[1]) * u, step: u > 0 && u < 1, dir: Math.atan2(to[0] - before[0], to[1] - before[1]), u, since: k * SLOT + STEP_S };
}

/** How close a herd keeps in file: running, closer than walking. */
const tightOf = (mode: HerdState["mode"]) => (mode === "run" ? 0.45 : 0.7);

/** A deer's place in file (m from the herd's place): closer along the way the herd goes and closer
 * still abreast; running, strung out behind the leader too. */
function file(m: Member, i: number, heading: number, tight: number): [number, number] {
  const sh = Math.sin(heading),
    ch = Math.cos(heading),
    along = (m.oz * ch + m.ox * sh) * tight - (tight < 0.6 ? i * 0.8 : 0),
    across = (m.ox * ch - m.oz * sh) * tight * 0.6;
  return [across * ch + along * sh, -across * sh + along * ch];
}
/** A deer's place in a formation, wandered to w when loose. */
function placeIn(m: Member, i: number, f: Formation, w: { x: number; z: number }): [number, number] {
  const [fx, fz] = file(m, i, f.heading, f.tight);
  return [w.x + (fx - w.x) * f.formed, w.z + (fz - w.z) * f.formed];
}

/** One animal of a herd at time t, from what the herd is doing. */
export function animalAt(m: Member, i: number, h: HerdState, t: number): AnimalState {
  let w = wander(m, t);
  if (h.mode === "walk" && h.t0 !== undefined && h.t1 !== undefined && h.t1 > h.t0) {
    // Walking with the herd, no steps of its own: from where it had wandered when the herd set off
    // to where it will have wandered by the end, slowly.
    const a = wander(m, h.t0),
      b = wander(m, h.t1),
      u = smooth((t - h.t0) / (h.t1 - h.t0));
    w = { ...w, x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u };
  }
  let [ox, oz] = placeIn(m, i, { heading: h.heading, formed: h.formed, tight: tightOf(h.mode) }, w);
  if (h.mode === "run" && h.was) {
    // From where it stood when the herd took flight, closing up into the running file, and loosening
    // again as the run ends.
    const [sx, sz] = placeIn(m, i, h.was, w),
      [fx, fz] = file(m, i, h.heading, tightOf("run")),
      c = h.closed ?? 1,
      cx = sx + (fx - sx) * c,
      cz = sz + (fz - sz) * c;
    ox = w.x + (cx - w.x) * h.formed;
    oz = w.z + (cz - w.z) * h.formed;
  }
  const x = h.x + ox,
    z = h.z + oz;
  if (h.mode === "walk") return { x, z, heading: h.heading, pose: "walk", frame: Math.floor((h.dist + (m.seed % 7) * 0.13) / 0.42) & 3 };
  if (h.mode === "run") return { x, z, heading: h.heading, pose: "run", frame: Math.floor((h.dist + (m.seed % 5) * 0.37) / 0.9) & 3 };
  if (h.mode === "watch" && !w.step) {
    const px = h.px ?? x,
      pz = h.pz ?? z;
    return { x, z, heading: Math.atan2(px - x, pz - z), pose: "stand", frame: 0 };
  }
  if (w.step) return { x, z, heading: w.dir, pose: "walk", frame: Math.floor(w.u * 7) & 3 };
  const look = hash(m.seed, 54, Math.floor(t / SLOT)) < 0.2,
    // (Facing the way the herd came, unless it has stepped on its own since the herd stopped: its
    // last step ended after that.)
    heading = h.mode === "graze" && h.t1 !== undefined && w.since <= h.t1 ? h.heading : w.dir;
  return { x, z, heading, pose: look ? "stand" : "graze", frame: 0 };
}

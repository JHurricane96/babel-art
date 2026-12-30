// Herds on the walk: which animals live where, where along the way they stand, and what they do when we come. How each of them moves is herd.ts's, how they are drawn
// beasts.ts's. Every few hundred metres of the way has a place for a herd, chosen before it can be seen: open ground beside the way, where one looks at it for a while in
// coming nearer.
import type * as THREE from "three";
import { ZONE, BIOMES } from "../../../engine/strata/biomes";
import { hash2 } from "../vista/common";
import { Band, Cast, type Seen } from "./beasts";
import { Herd } from "./herd";
import type { Moment } from "./herd";
import { PEOPLE, type Poses } from "./poses";
import { DEEP, lies, stands } from "./shallows";
import { Gait, Lane, type Over } from "./lane";
import type { Passer } from "./shots";
import { snowy } from "./motes";
import { SIZE } from "./wild/builds";
import { Thrown, earthy } from "./wild/thrown";
import { PLAYED, type Show, Stage, drawn, lowly, part } from "./wild/stage";
import { SCENES } from "./wild/scenes";
import { Wayfarer } from "./wayfarer";
import { BATHING, BEAVERS, BOAT, BOAT2, BUFFALO, CARAVAN, CROCODILES, DOGTEAM, EGRETS, FLAMINGOS, GIRAFFES, type Group, HAULER, HERONS, HIPPOS, OTTERS, PELICANS, groupsOf } from "./wild/who";

export type { Group };

/** How much larger than life each is drawn (the owner: small animals must be seen; trees here are smaller than life, too). */
const LARGE: Record<string, number> = { ...SIZE, hyena: 1.4, jackal: 1.6, coyote: 1.6, warthog: 1.45, rhino: 1.1, hippo: 1.15, moose: 1.25, "moose-cow": 1.25, vulture: 1.5, "vulture-flying": 1.5, eagle: 1.6, "eagle-flying": 1.6, ostrich: 1.2, "ostrich-hen": 1.2, crocodile: 1.35, monkey: 1.7, "monkey-sitting": 1.7, owl: 1.8, pelican: 1.45, "pelican-flying": 1.45, yak: 1.3, tapir: 1.45, panda: 1.5, otter: 2, beaver: 2, meerkat: 2, marmot: 2, "prairie-dog": 2, peacock: 1.5, "peacock-dance": 1.5, peahen: 1.5, buffalo: 1.3, "buffalo-egret": 1.3, egret: 1.5, bison: 1.2, pronghorn: 1.55, gazelle: 1.6, wildebeest: 1.35, zebra: 1.35, stag: 1.45, hind: 1.4, caribou: 1.4, ibex: 1.6, camel: 1.2, "camel-rider": 1.2, "camel-rider-2": 1.2, "camel-pack": 1.2, "camel-pack-pale": 1.2, "camel-pack-dark": 1.2, "folk-leader": 1.2, dogteam: 1.15, "folk-hauler": 1.2, oryx: 1.4, muskox: 1.3, fox: 1.8, hare: 2.1, boar: 1.35, piglet: 1.6, "red-fox": 1.8, "brown-hare": 2.1, "wild-boar": 1.35, "wild-piglet": 1.6, heron: 1.6, seal: 1.3, "seal-pale": 1.3, flamingo: 1.6, sheep: 1.35, "sheep-brown": 1.35, goat: 1.35, "goat-tawny": 1.35, cow: 1.15, "cow-pied": 1.15, donkey: 1.2, "donkey-pack": 1.2, hen: 1.9, "hen-pale": 1.9, cock: 1.9, elephant: 1.1, giraffe: 1.05, bear: 1.45, "bear-white": 1.45, "bear-white-cub": 1.45, wolf: 1.7, "horse-bay": 1.35, "horse-dun": 1.35, "horse-grey": 1.35, "horse-black": 1.35, walker: 1.12 };
const large = (kind0: string, kind = kind0.replace("-lying", "")) => LARGE[kind] ?? LARGE[kind.replace(/\d+$/, "")] ?? 1.3;
/** A herd: kinds and how many of each, and how close they keep (m, for the first). */
/** Where the waders by the water are flamingos as often as herons. */
/** Where what stands level is lava, and nothing wades. */
const DRY = new Set(BIOMES.flatMap((b, i) => (b.name === "Fire land" ? [i] : [])));
export const HOT = new Set<number>([ZONE.SAVANNA, ZONE.DESERT, ZONE.MEDITERRANEAN, ZONE.SALT_FLAT, ZONE.MONSOON]);
/** Open land, where one sees far. */
const WIDE = new Set(BIOMES.flatMap((b, i) => ([ZONE.SAVANNA, ZONE.STEPPE, ZONE.TUNDRA].some((z) => z === b.zone) || ["Prairie", "Golden plains", "Grass steppe", "Sagebrush", "Gravel plain"].includes(b.name) ? [i] : [])));
/** Those that go by, and do not stand about; and who comes in their place where one of them was met but now, or finds no way. */
const GOERS = new Set<Group>([CARAVAN, DOGTEAM, HAULER, BOAT, BOAT2]),
  BOATS = new Set<Group>([BOAT, BOAT2]),
  INSTEAD = (g: Group): Group => (BOATS.has(g) ? HERONS : g === CARAVAN ? [["oryx", 5, 11]] : [["seal", 3, 6], ["seal-pale", 2, 4]]);

/** The herds a kind of animal comes in, and the countries they live in. */
export function herdsOf(kind: string): { group?: Group; biomes: number[] } {
  const at = BIOMES.map((_, b) => groupsOf(b).find((g) => g[0][0] === kind) ?? groupsOf(b).find((g) => g.some((k) => k[0] === kind)));
  return { group: at.find(Boolean), biomes: at.flatMap((g, b) => (g ? [b] : [])) };
}
/** What it asks of the page. */
export interface Ground {
  origin: { x: number; z: number };
  height: (x: number, z: number) => number;
  /** How deep the water is there (m; `height` tells its surface). */
  deep: (x: number, z: number) => number;
  /** The biome there (255: water, or too far off to say). */
  kind: (x: number, z: number) => number;
  /** Whether there is only a film of water, that one walks through. */
  film: (x: number, z: number) => boolean;
  /** Whether that is in a rice field's water. */
  field: (x: number, z: number) => boolean;
  /** The level (m) of the film that somebody at a place is mirrored in, for us: where they stand, or on the way from there to us. */
  pool: (x: number, z: number) => number | undefined;
  /** Whether there is any round about. */
  filmy: () => boolean;
  /** The country we are in. */
  here: () => number;
  crowns: (x: number, z: number, r: number) => number;
  /** The same of what stands low: rocks, bushes, reeds. */
  low: (x: number, z: number, r: number) => number;
  /** How high the top of what is built there is (works.ts). */
  built: (x: number, z: number, r: number) => number;
  /** How high one treads there, which on a bridge is not the ground; and how far to the side of the way people may go at a place along it (0: not at all). */
  tread: (x: number, z: number) => number;
  narrow: (s: number, side: number) => number;
  /** Whether there are only stones to leap on at a place along the way: nobody but the party goes there. */
  leaps: (s: number) => boolean;
  /** Whether a place lies beyond the edge of a floating island, where the land still tells its height for some metres (../vista/aloft.ts, LEDGE): nobody stands there. */
  ledge: (x: number, z: number) => boolean;
  /** What is built here just now, and who is about there. */
  homes: () => { x: number; z: number; r: number; folk: { kind: string; x: number; z: number; fx: number; fz: number }[]; flocks: { group: Group; x: number; z: number; ux: number; uz: number; along: number; across: number }[] }[];
}
export interface Walker {
  now: number;
  x: number;
  z: number;
  yaw: number;
  /** Metres along the way, how long that is, and a place on it. */
  along: number;
  long: number;
  at: (s: number) => [number, number];
  going: number;
  /** How fast we are to go: what is set, while we walk. */
  want?: number;
  /** Half the angle seen (radians). */
  half: number;
  /** Which metre of the day's road a metre of the way is, and the other way round. */
  mark?: (s: number) => number;
  of?: (m: number) => number;
}
/** What keeps together: a herd, or people on their way. */
interface Company {
  animals: { at(t: number): Moment; size: number; end: { x: number; z: number }; see?(on: boolean): void }[];
  home: { x: number; z: number };
  live(now: number): void;
  run?(dx: number, dz: number, now: number): boolean;
}
/** One of the party that walks before us (party.ts), who go where the walk itself has them. */
export interface Mate { kind: string; size: number; at(t: number): Moment }
class Member implements Company {
  animals: Company["animals"];
  home = { x: 0, z: 0 };
  constructor(o: Mate, size: number, now: number) { (this.animals = [{ size, end: this.home, at: o.at }]), this.live(now); }
  live(now: number) { const m = this.animals[0].at(now); (this.home.x = m.x), (this.home.z = m.z); }
}
/** A line over the land, and how far along it each point lies (m). */
interface Track {
  pts: [number, number][];
  cum: number[];
  /** Where on it is what we look at. */
  mid: number;
}
/** Those of one kind who go in single file along a track, each so far behind the first of all. Where it ends they come to a stand, one behind the other, and wait. */
class File implements Company {
  animals: Company["animals"];
  home = { x: 0, z: 0 };
  constructor(track: Track, /** Of the whole file, which may be of several kinds, the first of it first; and where it goes over the way. */ readonly line: Gait[], readonly over: Over[], stride: number, private members: { nth: number; size: number; phase: number }[]) {
    const { pts, cum } = track,
      end = cum[cum.length - 1] - 6,
      at = (m: number): [number, number] => {
        const s = Math.min(cum[cum.length - 1] - 0.01, Math.max(0, m));
        let a = 0,
          b = cum.length - 1;
        while (b - a > 1) cum[(a + b) >> 1] <= s ? (a = (a + b) >> 1) : (b = (a + b) >> 1);
        const u = (s - cum[a]) / (cum[a + 1] - cum[a]);
        return [pts[a][0] + (pts[a + 1][0] - pts[a][0]) * u, pts[a][1] + (pts[a + 1][1] - pts[a][1]) * u];
      };
    this.animals = members.map(({ nth, size, phase }) => ({ size, end: { x: 0, z: 0 }, at: (t: number): Moment => {
      // (the last few metres ever slower)
      const g = line[nth],
        // (those behind come to a stand as far behind as they set out)
        whole = end - (line[0].start - g.start),
        m = g.at + g.v * g.k * (t - g.now),
        slow = m > whole - 3 ? Math.exp(-(m - whole + 3) / 3) : 1,
        s = slow < 1 ? whole - 3 * slow : m,
        [ax, az] = at(s - 1.6 * size),
        [bx, bz] = at(s + 1.6 * size),
        l = Math.hypot(bx - ax, bz - az) || 1,
        on = slow * smooth(0, 0.7, g.k);
      return { x: (ax + bx) / 2, z: (az + bz) / 2, dx: (bx - ax) / l, dz: (bz - az) / l, v: g.v * slow * g.k, clip: 0, u: phase + s / (stride * size), to: on < 1 ? [3, 1, 1 - on] : undefined };
    } }));
    this.live(line[0].now);
  }
  live(now: number) {
    for (const g of this.line) g.live(now);
    this.animals.forEach((a) => { const m = a.at(now); (a.end.x = m.x), (a.end.z = m.z); });
    const mid = this.animals[Math.floor(this.animals.length / 2)].end;
    (this.home.x = mid.x), (this.home.z = mid.z);
  }
}
/** Beasts that lie at rest, two or three steps apart, chewing, each at its own time; they stay when somebody comes by. */
export class Resting implements Company {
  animals: Company["animals"];
  constructor(public home: { x: number; z: number }, seed: number, n: number, size: number, apart: number, free: (x: number, z: number) => boolean) {
    const R = (i: number) => hash2(seed, i, 829),
      at: [number, number][] = [],
      // (out of the wind, all more or less one way)
      a0 = 6.283 * R(0);
    for (let k = 0; k < 60 && at.length < n; k++) {
      const a = 6.283 * R(k * 2 + 1),
        r = apart * Math.sqrt(n) * 0.8 * Math.sqrt(R(k * 2 + 2)),
        x = home.x + Math.cos(a) * r,
        z = home.z + Math.sin(a) * r;
      if (free(x, z) && !at.some(([b, c]) => Math.hypot(b - x, c - z) < apart * 0.8)) at.push([x, z]);
    }
    this.animals = at.map(([x, z], i) => {
      const a = a0 + 1.1 * (R(200 + i) - 0.5);
      return { size: size * (0.93 + 0.12 * R(230 + i)), end: { x, z }, at: (t) => ({ x, z, dx: Math.sin(a), dz: Math.cos(a), v: 0, clip: 2, u: t / 6 + R(260 + i) }) };
    });
  }
  live() {}
}
/** Somebody at work where they are, round after round; now and then they stop, and look up for a while. */
class Busy implements Company {
  animals: Company["animals"];
  constructor(public home: { x: number; z: number }, dx: number, dz: number, size: number, who: number, secs: number) {
    this.animals = [{ size, end: home, at: (t) => {
      const k = Math.sin(t * 0.11 + who * 40) + 0.6 * Math.sin(t * 0.063 + who * 90),
        up = Math.min(1, Math.max(0, (k - 1) * 3));
      return { x: home.x, z: home.z, dx, dz, v: 0, clip: 2, u: t / secs + who, to: up > 0 ? [3, 1, up * up * (3 - 2 * up)] : undefined };
    } }];
  }
  live() {}
}
/** People who stand and look out over the land; now and then one looks up. */
class Watcher implements Company {
  animals: Company["animals"];
  constructor(public home: { x: number; z: number }, face: number, size: number, who: number) {
    const dx = Math.sin(face),
      dz = Math.cos(face);
    this.animals = [{ size, end: home, at: (t) => {
      const k = Math.sin(t * 0.13 + who * 40) + 0.6 * Math.sin(t * 0.071 + who * 90),
        up = Math.min(1, Math.max(0, (k - 0.35) * 2.2));
      return { x: home.x, z: home.z, dx, dz, v: 0, clip: 2, u: t / 9 + who, to: up > 0 ? [3, 1, up * up * (3 - 2 * up)] : undefined };
    } }];
  }
  live() {}
}
interface Stand {
  /** Whose hamlet it is, of those who live in one. */
  of?: object;
  /** Which place along the way it belongs to (-1: before us as we came). */
  site: number;
  s: number;
  herd: Company;
  band: Band;
  kind: string;
  who: number[];
  /** When it came, and when it began to go. */
  since: number;
  until?: number;
  next: number;
  /** Drawn already dissolved at first, or there at once. */
  soft: boolean;
  /** Till when it runs from a scene (page's clock): then it may cross where those of the scene run. */
  flees?: { till: number; /** Which ways it has not tried yet, the best first. */ ways?: { a: number; l: number; n: number }[]; /** From whom. */ of?: Show };
  /** They are to be off, and look for a way: which one is next; and when none would do, till when they are not asked again. */
  bolts?: { k: number; way: (k: number) => number; till?: number };
  /** The grass is kept short there for them, or it would hide them (x, z, how far round, by how much). */
  lawn?: [number, number, number, number];
  /** They take part in a scene (wild/stage.ts). */
  show?: Show;
  /** Where they were when that was last asked (page's clock), and how far round anything of them may be seen, or its shadow; and that none of it is in the picture. */
  lies?: { at: number; x: number; y: number; z: number; r: number };
  rests?: boolean;
}
/** (One was met every four to ten minutes: four fifths of a walk had nothing alive or built in the picture, `walk.mjs dull`, and the owner saw "nothing here except grass and trees", 2026-12-23.) */
const smooth = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const EVERY = 115,
  AHEAD = 330,
  /** (Each kind beside the way takes one, and each person at work: scenes and people first, herds far off only while enough are left.) */
  BANDS = 56;
export class Herds {
  bands = Array.from({ length: BANDS }, () => new Band());
  all: Stand[] = [];
  on = true;
  private casts = new Map<string, Cast | Promise<Cast>>();
  /** Made, and not on the card yet: one picture a step, or all at once while the page loads (nothing steps then). */
  private waiting: { cast: Cast; left: THREE.Texture[] }[] = [];
  private done = new Set<number>();
  private n = 0;
  /** Where the grass is short for low ones has changed. */
  private mows = false;
  /** `get`: has the worker make a kind's poses; `upload`: puts a picture on the card. */
  constructor(private g: Ground, private get: (kind: string) => Promise<Poses>, private upload: (t: THREE.Texture) => void) {
    for (const b of this.bands) (b.filmy = g.filmy), (b.pool = g.pool);
  }
  /** What they throw up in it: snow, dust, water. */
  thrown = new Thrown();
  /** What is played beside the way: who takes part is one of `all`, a stand for each kind. */
  stage: Stage = new Stage(SCENES, {
    place: {
      height: (x, z) => this.g.height(x, z),
      // (a rice field or a flat is a hand deep, whatever the land has under it: peacocks and herons stood five metres down in there, 20261229, 23.75 km)
      deep: (x, z) => (this.g.kind(x, z) !== 255 ? 0 : this.g.film(x, z) ? 0.1 : this.g.deep(x, z)),
      free: (x, z, r) => this.free(x, z) && !this.g.field(x, z) && !(this.g.built(x, z, r + 0.5) > this.g.height(x, z) + 0.5) && !(r > 2.2 && this.g.crowns(x, z, r)) && !(this.g.low(x, z, 0.4) > this.g.height(x, z) + 0.7) && !this.g.homes().some((o) => Math.hypot(o.x - x, o.z - z) < Math.max(24, o.r) + r),
      // (`Lane` knows it for some hundred metres before us, and to 16 m from it)
      road: (x, z) => { const s = this.lane.by(x, z, 16); if (s === undefined || !this.way) return 40; let d = 40; for (let q = s - 6; q <= s + 6; q += 1.5) { const [a, b] = this.way.at(q); d = Math.min(d, Math.hypot(a - x, b - z)); } return d; },
      ours: (x, z, r, t) => this.lane.ours(x, z, r, t),
      gaits: (kind) => { const c = this.casts.get(kind); if (!(c instanceof Cast)) throw new Error(`${kind} is not made yet`); return { ...c.of.gaits, size: large(kind), front: c.of.form[0] }; },
    },
    ready: (kinds) => kinds.map((k) => this.want(k)).every(Boolean),
    room: (n) => this.spare().length >= n + 1,
    sees: (a, b, x, z) => this.seen(a, b, x, z),
    open: (a, b, x, z) => {
      const n = Math.max(2, Math.round(Math.hypot(x - a, z - b) / 5)), y0 = this.g.height(a, b) + 3, y1 = this.g.height(x, z) + 0.9; let k = 0, wall = false;
      // (over a bush near us one looks; a boulder before them hides them)
      for (let i = 1; i <= n; i++) { const u = a + ((x - a) * i) / n, v = b + ((z - b) * i) / n; const y = y0 + ((y1 - y0) * i) / n; if (this.g.built(u, v, 0.5) > y) wall = true; else if (!this.g.crowns(u, v, 1.6) && !(this.g.low(u, v, 0.6) > y)) k++; }
      // (a tower or a house hides all of them, not a part)
      return (k / n) * (wall ? 0.3 : 1);
    },
    lawns: () => this.all.flatMap((h) => (h.lawn ? [h.lawn] : [])),
    lives: (kind, x, z) => groupsOf(this.g.film(x, z) ? this.g.here() : this.g.kind(x, z)).some((g) => g.some(([k]) => (PLAYED[k] ?? k) === kind)),
    others: (x, z, r) => this.all.some((s) => !s.show && s.until === undefined && Math.abs(s.herd.home.x - x) < 60 && s.herd.animals.some((a) => Math.hypot(a.end.x - x, a.end.z - z) < r)),
    bring: (o, soft) => {
      for (const kind of new Set(o.play.animals.map((a) => a.kind))) {
        const cast = this.want(drawn(o.scene, kind)), band = this.free1(), herd = part(o, kind);
        if (!cast || !band) continue;
        band.take(cast);
        this.all.push({ site: -5, s: this.way?.of?.(o.p.s) ?? o.p.s, herd, band, kind, who: herd.animals.map((_, i) => hash2(o.p.seed + kind.length, i, 919)), since: o.since, next: Infinity, soft: soft && this.met1, show: o });
      }
    },
  });
  /** Whether nothing that is built stands there, nor within `r` metres: no wall, no tower, and no place where one is to stand that is not made yet. (Hinds, monkeys and half an elephant stood in the walls of a lost city; 20261229, 24.6 to 25.1 km.) */
  private unbuilt = (x: number, z: number, r: number) => !(this.g.built(x, z, r) > this.g.height(x, z) + 0.5);
  /** Whether an animal can stand there: dry, not steep, no tree. */
  free = (x: number, z: number) => {
    const { height, kind, crowns } = this.g;
    if ((kind(x, z) === 255 && !this.g.film(x, z)) || this.g.ledge(x, z)) return false;
    const h = height(x, z),
      sx = height(x + 2, z) - height(x - 2, z),
      sz = height(x, z + 2) - height(x, z - 2);
    return sx * sx + sz * sz < 3.4 && h > 0.5 && !crowns(x, z, 2.2);
  };
  /** Whether a place is a rock that stands by itself, with a drop on every side: no herd gets there. (Sixteen horses grazed on the one in the canyon that a rope bridge leads to, 2026-12-25.) */
  private aloft = (x: number, z: number) => {
    const h = this.g.height(x, z);
    return Array.from({ length: 12 }, (_, k) => k * 0.5236).every((a) => [30, 45, 60, 75, 95, 120].some((r) => this.g.height(x + r * Math.cos(a), z + r * Math.sin(a)) < h - 20));
  };
  /** Whether somebody can stand there and all about it within `r` metres is ground, no more than a step lower or higher: not at the edge of a cliff, nor over it. (Three stood on a cliff path and looked out, the third over the edge and
   * laid flat along the rock, 2026-12-25; and four over the sea of cloud.) */
  private firm = (x: number, z: number, r: number) => {
    const h = this.g.height(x, z);
    return !this.g.ledge(x, z) && [r / 2, r].every((d) => Array.from({ length: 8 }, (_, k) => k * 0.785).every((a) => Math.abs(this.g.height(x + d * Math.cos(a), z + d * Math.sin(a)) - h) < 0.35 + 0.75 * d));
  };
  /** Whether there is no rice field's water within `r` metres: whoever looks out over the fields stands on a bank. (Four stood in the middle of one beside the road's new dry bank, 2026-12-25.) */
  private dry = (x: number, z: number, r: number) => !this.g.field(x, z) && [0.5 * r, r].every((d) => Array.from({ length: 8 }, (_, k) => k * 0.785).every((a) => !this.g.field(x + d * Math.cos(a), z + d * Math.sin(a))));
  /** Where a wader stands: dry, with water within a few steps. */
  private shore = (x: number, z: number) => {
    const { kind, height } = this.g;
    if (kind(x, z) === 255 || DRY.has(kind(x, z))) return false;
    for (let k = 0; k < 8; k++) {
      const a = x + Math.cos(k * 0.785) * 2.8,
        b = z + Math.sin(k * 0.785) * 2.8;
      if (kind(a, b) === 255 && Math.abs(height(a, b) - height(x, z)) < 1.2) return true;
    }
    return false;
  };
  /** Egrets: on the bank or in the shallows. */
  private wades = (x: number, z: number) => this.shore(x, z) || (this.shoal(x, z) && this.g.deep(x, z) < 0.6);
  /** Where flamingos stand: in the shallows, a few steps from the bank. */
  private shoal = (x: number, z: number) => {
    const { kind, height } = this.g;
    if (kind(x, z) !== 255) return false;
    for (let k = 0; k < 8; k++) {
      const a = x + Math.cos(k * 0.785) * 6.5,
        b = z + Math.sin(k * 0.785) * 6.5;
      if (kind(a, b) !== 255 && !DRY.has(kind(a, b)) && height(a, b) - height(x, z) < 1) return true;
    }
    return false;
  };
  private water = { wet: (x: number, z: number) => this.g.kind(x, z) === 255, deep: (x: number, z: number) => this.g.deep(x, z) };
  /** Where a buffalo stands, and where it lies (shallows.ts). */
  private ford = (x: number, z: number) => stands(this.water, x, z) && !this.g.crowns(x, z, 3);
  private bath = (x: number, z: number) => lies(this.water, x, z) && !this.g.crowns(x, z, 3);
  /** (Its feet are on the bed; where that lies a little deeper it stands higher than its feet.) */
  private belly = (x: number, z: number) => this.g.height(x, z) - (this.g.kind(x, z) === 255 ? Math.min(DEEP.stands, this.g.deep(x, z)) : 0);
  private couch = (x: number, z: number) => this.g.height(x, z) - (this.g.kind(x, z) === 255 ? Math.min(DEEP.lies, this.g.deep(x, z)) : 0);
  /** (In the water they stand a little under it.) */
  private sunk = (x: number, z: number) => this.g.height(x, z) - (this.g.kind(x, z) === 255 ? 0.16 : 0);
  /** Have a kind made ready. */
  want(kind: string): Cast | undefined {
    const c = this.casts.get(kind);
    if (c instanceof Cast) return c;
    if (!c)
      this.casts.set(
        kind,
        this.get(kind).then((p) => {
          const cast = new Cast(p, /^(walker|party|folk-(?!hauler|poler))/.test(kind));
          this.waiting.push({ cast, left: [...cast.tex] });
          return cast;
        }),
      );
    return undefined;
  }
  private load(all = false) {
    while (this.waiting.length) {
      const w = this.waiting[0],
        t = w.left.shift();
      if (t) this.upload(t);
      if (!w.left.length) this.casts.set(w.cast.of.kind, w.cast), this.waiting.shift();
      if (!all) return;
    }
  }
  /** All that these biomes' herds need, to be waited for while the page loads. */
  async forBiomes(biomes: number[]) {
    const kinds = new Set(this.on ? biomes.flatMap(groupsOf).flatMap((g) => g.map((k) => k[0])) : []);
    if (!kinds.size) kinds.add("gazelle"); // (one there must be: its shaders are made before anything is shown)
    // (and the people, who stand there when we arrive, not a second later)
    if (this.on) for (const k of [...PEOPLE, ...this.first]) kinds.add(k);
    await Promise.all([...kinds].map((k) => (this.want(k), this.casts.get(k))));
    this.load(true);
    return [...kinds];
  }
  /** One of a kind before the camera, so that what draws them is made ready while the page loads; without a kind, none any more. */
  warm(kind?: string) {
    const b = this.bands[0],
      c = kind && this.casts.get(kind);
    if (c instanceof Cast) b.take(c);
    b.g.instanceCount = c ? 1 : 0;
    b.mesh.visible = !!c;
  }
  /** We are somewhere else. */
  /** Who is to stand before us where we are put next ("show me"), if not whoever lives there. */
  wanted?: Group;
  /** Are those by the water? */
  wade = false;
  /** Have a kind made, and wait for it. */
  ask = async (kind: string) => void (this.want(kind), await this.casts.get(kind));
  /** There has been a picture of where we are: whoever joins from now on comes softly, however near. (They came at once where they were near and in view, that is, just where it is seen) */
  met1 = false;
  clear() {
    this.met1 = false;
    this.lane.clear();
    this.stage.clear();
    for (const s of this.all) s.band.tell([], 0, this.g.origin, this.g.height);
    this.all = [];
    this.done.clear();
    this.met = 60;
    this.train = -1e9;
  }
  /** Whether a place can be seen from another (over the land; trees are not asked). */
  private seen(x0: number, z0: number, x: number, z: number, up = 1.4) {
    const { height } = this.g,
      a = height(x0, z0) + 4.2,
      b = height(x, z) + up;
    for (let k = 1; k < 14; k++) {
      const u = k / 14;
      if (height(x0 + (x - x0) * u, z0 + (z - z0) * u) > a + (b - a) * u) return false;
    }
    return true;
  }
  /** How good a place is for a herd that is `wide` metres across: open, near enough to level, seen from where we come. 0: not at all. */
  /** How good a place is for a herd, 0 to 1. (Asked for some forty places in one step where a herd is to stand: so no more is asked of a place than it takes to know that it will not do.) */
  private worth(x: number, z: number, wide: number, from: [number, number][]) {
    let ok = 0;
    if (this.stage.holds(x, z, 25)) return 0;
    for (let k = 0; k < 9; k++) if (this.free(x + (k ? Math.cos(k * 0.785) * wide * 0.7 : 0), z + (k ? Math.sin(k * 0.785) * wide * 0.7 : 0)) && this.unbuilt(x + (k ? Math.cos(k * 0.785) * wide * 0.7 : 0), z + (k ? Math.sin(k * 0.785) * wide * 0.7 : 0), 1)) ok++; else if (k - ok > 2) return 0;
    const see = from.filter(([a, b]) => this.seen(a, b, x, z)).length / from.length;
    return see < 0.5 ? 0 : (ok / 9) * (0.4 + 0.6 * see);
  }
  private put(groups: Group, x: number, z: number, s: number, site: number, now: number, soft: boolean, seed: number, free0 = this.free) {
    if (this.aloft(x, z) || this.stage.holds(x, z, 12)) return false;
    let k = 0;
    for (const [kind, least, most] of groups) {
      const cast = this.want(kind),
        band = this.free1();
      if (!cast || !band) continue;
      const R = (i: number) => hash2(seed, i + 40 * k, 733),
        size = large(kind),
        // (who lives at a door may stand under the eaves there; and who runs from a scene may cross where it runs)
        flees: Stand["flees"] & {} = { till: -1e9 },
        over = (x: number, z: number) => free0(x, z) && (free0 !== this.free || this.unbuilt(x, z, 0.4 * size + 0.5)) && (this.clock < flees.till || !this.stage.holds(x, z, 4)),
        n = least + Math.floor((most - least + 0.99) * R(1)),
        apart = ({ lioness: 3, lion: 3.6, "lion-cub": 1.2, hyena: 2.4, warthog: 1.9, rhino: 5, hippo: 3.6, moose: 4.6, "moose-cow": 4.6, ostrich: 3, "ostrich-hen": 3, vulture: 1.7, monkey: 1.5, "monkey-sitting": 1.5, pelican: 1.5, yak: 3.2, meerkat: 0.7, marmot: 1.1, "prairie-dog": 0.8, peahen: 1.6, "caribou-calf": 2, "muskox-calf": 2, crocodile: 4.2, "lioness-lying": 2.6, "lion-lying": 2.8, buffalo: 4.4, "buffalo-egret": 4.4, "buffalo-lying": 4.2, egret: 3.4, bison: 3.3, camel: 4.2, oryx: 2.8, muskox: 2.6, ibex: 2.5, gazelle: 2.5, "brown-hare": 1.8, "wild-piglet": 0.75, "red-fox": 3, heron: 4, flamingo: 0.85, elephant: 5.4, giraffe: 6.5, bear: 3.4, "bear-white": 3.4, "bear-white-cub": 1.4, wolf: 2.4, sheep: 1.25, "sheep-brown": 1.25, goat: 1.6, "goat-tawny": 1.6, cow: 2.8, "cow-pied": 2.8, hen: 0.55, "hen-pale": 0.55, cock: 0.55 }[kind.replace(/(-pale|-pack)*-lying$/, "")] ?? 3) * size,
        // (nobody grazes on the way, or so near it that whoever goes there goes through their neck or tail)
        off1 = 3.2 + 1.1 * size,
        free = (x: number, z: number) => over(x, z) && this.lane.by(x, z, off1) === undefined,
        a = R(2) * 6.283,
        // (the second kind stands beside the first, some among them)
        off = k ? (/-(calf|cub)$/.test(kind) ? apart : apart * 3.2) : 0,
        home = { x: x + Math.cos(a) * off, z: z + Math.sin(a) * off },
        herd = kind.endsWith("-lying") ? new Resting(home, seed * 7 + k, n, size, apart, kind === "buffalo-lying" ? this.bath : free) : new Herd(seed * 7 + k, n, cast.of.gaits, size, home.x, home.z, { free, over, ours: (x, z, t) => this.lane.ours(x, z, 1.4 + 1.1 * size, t) }, now, apart);
      if (herd.animals.length < Math.min(3, least) || !herd.animals.length) continue;
      band.take(cast);
      this.all.push({ site, s, herd, band, kind, who: herd.animals.map((_, i) => hash2(seed, i, 919)), since: now, next: now + 20 + 50 * R(3), soft, flees });
      // (it stays where they were put: it would be seen to grow, if it went with them)
      if (lowly(kind)) { const [hx, hz] = ["x", "z"].map((q) => herd.animals.reduce((m, o) => m + o.end[q as "x" | "z"], 0) / herd.animals.length); (this.all[this.all.length - 1].lawn = [hx, hz, Math.min(13, 4 + Math.max(...herd.animals.map((o) => Math.hypot(o.end.x - hx, o.end.z - hz)))), 0.82]), (this.mows = true); }
      k++;
    }
    return k > 0;
  }
  /** A band nobody has. (While the three are not there yet, as many as they need are kept for them: they only come when there are three.) */
  private spare = (own = false) => this.bands.filter((b) => !this.all.some((q) => q.band === b)).slice(own || !this.party || this.all.some((h) => h.herd instanceof Member && h.until === undefined) ? 0 : this.party.length);
  private free1 = (own = false): Band | undefined => this.spare(own)[0];
  /** A crest for a caravan, seen side on from where we come (`eyes`: there, and as we go on), `yaw` being the way we go: it follows what stands up from the land beside it, turns wide and is nowhere steep. */
  private crest(eyes: [number, number][], yaw: number, seed: number, near = 28, far = 78, /** Not a crest but the levellest way across, all but straight. */ level = false): Track | undefined {
    const { height } = this.g,
      R = (i: number) => hash2(seed, i, 787),
      STEP = 4,
      [ex, ez] = eyes[0],
      // (round what is built, not through it)
      built = this.g.homes(),
      free = (x: number, z: number) => this.free(x, z) && !built.some((o) => Math.hypot(o.x - x, o.z - z) < Math.max(15, o.r));
    let best: Track | undefined,
      most = 0;
    for (let k = 0; k < 40; k++) {
      const a = yaw + (R(k) - 0.5) * 0.6,
        d = near + (far - near) * R(k + 40),
        x0 = ex + Math.sin(a) * d,
        z0 = ez + Math.cos(a) * d,
        // (across the view, a little toward us or away)
        go = yaw + (R(k + 80) < 0.5 ? 1 : -1) * (1.57 + (R(k + 120) - 0.5) * 1.3);
      if (!free(x0, z0)) continue;
      const half = (h0: number, n: number) => {
        const out: [number, number][] = [];
        let [x, z, h] = [x0, z0, h0];
        for (let i = 0; i < n; i++) {
          const y = height(x, z);
          let to = h,
            top = -1e9;
          for (const t of [0, -0.07, 0.07, -0.14, 0.14]) {
            const x1 = x + Math.sin(h + t) * 9,
              z1 = z + Math.cos(h + t) * 9,
              v = level ? -Math.abs(height(x1, z1) - y) - 6 * Math.abs(t) : height(x1, z1) - 9 * Math.abs(t) - Math.max(0, Math.abs(height(x1, z1) - y) - 2) * 2;
            if (v > top) (top = v), (to = h + t);
          }
          h = to;
          x += Math.sin(h) * STEP;
          z += Math.cos(h) * STEP;
          if (!free(x, z)) break;
          out.push([x, z]);
        }
        return out;
      };
      const on = half(go, 46),
        back = half(go + Math.PI, 26);
      if (on.length < 30 || back.length < 16) continue;
      const mid = back.length;
      let pts: [number, number][] = [...back.reverse(), [x0, z0], ...on];
      for (let n = 0; n < 3; n++) pts = pts.map((q, i) => (i && i < pts.length - 1 ? [(pts[i - 1][0] + 2 * q[0] + pts[i + 1][0]) / 4, (pts[i - 1][1] + 2 * q[1] + pts[i + 1][1]) / 4] : q));
      // (how much of the middle of it is seen, how far it stands up from the land on both sides, how steep it is at worst)
      let see = 0,
        up = 0,
        steep = 0,
        n = 0;
      for (let i = 6; i < pts.length - 6; i += 4) {
        const [x, z] = pts[i],
          [x1, z1] = pts[i + 1],
          l = Math.hypot(x1 - x, z1 - z) || 1,
          nx = ((z1 - z) / l) * 12,
          nz = (-(x1 - x) / l) * 12,
          y = height(x, z);
        steep = Math.max(steep, Math.abs(height(x1, z1) - y) / l);
        up += Math.min(4, y - (height(x + nx, z + nz) + height(x - nx, z - nz)) / 2);
        see += eyes.filter(([a, b]) => this.seen(a, b, x, z)).length / eyes.length;
        n++;
      }
      const v = steep > (level ? 0.12 : 0.42) || see < 0.6 * n ? 0 : (see / n) * (level ? 1.2 - 5 * steep : 1 + 0.5 * Math.max(-1, up / n)) * (1.25 - Math.abs(d - 46) / 80) * (1.2 - Math.abs(a - yaw));
      if (v > most) {
        most = v;
        const cum = [0];
        for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
        best = { pts, cum, mid: cum[mid] };
      }
    }
    return best;
  }
  /** Where along the way the last of those that go by was: one is enough for a good while. */
  private train = -1e9;
  /** One that crosses the ice before us, as it comes along: a dog team, or somebody with a sled on a rope. */
  private crossing(kind: string, eyes: [number, number][], yaw: number, s: number, site: number, now: number, soft: boolean, seed: number) {
    const track = this.crest(eyes, yaw, seed, 26, 74, true),
      band = this.free1();
    if (!track || !band) return false;
    const cast = this.want(kind)!,
      { stride, seconds } = cast.of.gaits.walk,
      size = large(kind),
      u = hash2(seed, 1, 811),
      file = this.file(track, now, (stride / seconds) * size, soft ? 8 : track.mid - 12, [0], 4, 5);
    if (!file) return false;
    band.take(cast);
    this.all.push({ site, s, herd: new File(track, file.line, file.over, stride, [{ nth: 0, size, phase: u }]), band, kind, who: [u], since: now, next: Infinity, soft });
    this.train = s;
    return true;
  }
  /** The way we go, by its metres (for `rowing`: no boat comes over it, or under its planks). */
  private way?: Walker;
  /** A boat on open water beside the way, coming toward us or going where we go, in a long bend: nowhere near a bank, a tree's roots or a hut. */
  private rowing(kind: string, eyes: [number, number][], yaw: number, s: number, site: number, now: number, soft: boolean, seed: number) {
    const cast = this.want(kind),
      band = this.free1();
    if (!cast || !band) return false;
    const R = (i: number) => hash2(seed, i, 853),
      STEP = 4,
      [ex, ez] = eyes[0],
      built = this.g.homes(),
      road = this.way ? Array.from({ length: 60 }, (_, i) => this.way!.at(Math.min(this.way!.long, Math.max(0, s - 240 + 8 * i)))) : [],
      open = (x: number, z: number) => {
        const wet = (a: number, b: number) => this.g.kind(a, b) === 255 && !this.g.film(a, b);
        if (!wet(x, z) || this.g.crowns(x, z, 8.5)) return false;
        for (let k = 0; k < 8; k++) if (!wet(x + Math.cos(k * 0.785) * 5, z + Math.sin(k * 0.785) * 5)) return false;
        return !built.some((o) => Math.hypot(o.x - x, o.z - z) < 12) && !road.some(([a, b]) => Math.hypot(a - x, b - z) < 10) && !this.all.some((q) => q.kind.startsWith("folk-poler") && Math.hypot(q.herd.home.x - x, q.herd.home.z - z) < 14);
      };
    let best: Track | undefined,
      most = 0;
    for (let k = 0; k < 60; k++) {
      const on = 30 + 110 * R(k),
        side = (R(k + 60) < 0.5 ? -1 : 1) * (13 + 45 * R(k + 120) ** 1.3),
        x0 = ex + Math.sin(yaw) * on + Math.cos(yaw) * side,
        z0 = ez + Math.cos(yaw) * on - Math.sin(yaw) * side;
      if (!open(x0, z0)) continue;
      const go = yaw + (R(k + 180) < 0.65 ? Math.PI : 0) + (R(k + 240) - 0.5) * 1.1,
        bend = (R(k + 300) - 0.5) * 0.03,
        half = (h: number, by: number, n: number) => {
          const l: [number, number][] = [];
          for (let [i, x, z] = [0, x0, z0]; i < n; i++, h += by) {
            (x += Math.sin(h) * STEP), (z += Math.cos(h) * STEP);
            if (!open(x, z)) break;
            l.push([x, z]);
          }
          return l;
        },
        back = half(go + Math.PI, -bend, 9),
        fore = half(go, bend, 40);
      if (fore.length < 14) continue;
      const v = Math.min(30, fore.length) * (1.3 - Math.abs(side) / 90) * (eyes.some(([a, b]) => this.seen(a, b, x0, z0)) ? 1 : 0.2);
      if (v <= most) continue;
      most = v;
      const pts = [...back.slice().reverse(), [x0, z0] as [number, number], ...fore],
        cum = pts.map((_, i) => i * STEP);
      best = { pts, cum, mid: cum[back.length] };
    }
    if (!best) return false;
    const { stride, seconds } = cast.of.gaits.walk,
      size = large(kind);
    band.take(cast);
    this.all.push({ site, s, herd: new File(best, [new Gait(now, (stride / seconds) * size, Math.max(4, best.mid))], [], stride, [{ nth: 0, size, phase: R(700) }]), band, kind, who: [R(701)], since: now, next: Infinity, soft });
    return true;
  }
  /** Those that go their way by themselves: whether this is such a group, and they found one. */
  private goers(g: Group, eyes: [number, number][], yaw: number, s: number, site: number, now: number, soft: boolean, seed: number) {
    if (BOATS.has(g)) return this.rowing(g[0][0], eyes, yaw, s, site, now, soft, seed);
    return g === CARAVAN ? this.caravan(eyes, yaw, s, site, now, soft, seed) : this.crossing(g[0][0], eyes, yaw, s, site, now, soft, seed);
  }
  /** The way, for those who live beside it. */
  private lane = new Lane();
  /** How a file goes along a track (`backs`: how far each of it is behind the first): nobody of it stands on the way as it sets out, and before the way (nearer to it than `room` m) they wait for us if they would not be over it in time. None, if there is no place for it. */
  private file(track: Track, now: number, v: number, start: number, backs: number[], least: number, room: number) {
    const over: Over[] = [], all = track.cum[track.cum.length - 1];
    for (let m = 0, i = 0; m < all; m += 1.5) {
      while (i < track.cum.length - 2 && track.cum[i + 1] < m) i++;
      const u = (m - track.cum[i]) / (track.cum[i + 1] - track.cum[i]), [ax, az] = track.pts[i], [bx, bz] = track.pts[i + 1], s = this.lane.by(ax + (bx - ax) * u, az + (bz - az) * u, room), o = over[over.length - 1];
      if (s === undefined) continue;
      if (o && m - o[1] < 6) (o[1] = m), (o[2] = Math.min(o[2], s)), (o[3] = Math.max(o[3], s));
      else over.push([m, m, s, s]);
    }
    // (whoever sets out on the way while we are far off has long left it when we come)
    const from = over.every(([, , s0]) => s0 > (this.way?.along ?? 0) + 90) ? start : Gait.from(start, backs, over, least, 0.8 * all);
    return from === undefined ? undefined : { line: backs.map((o, i) => new Gait(now, v, from - o, i ? o - backs[i - 1] : 0)), over };
  }
  /** A caravan over a crest: someone on foot, a rider, five to eight laden camels, a rider last, no two gaps alike. */
  private caravan(eyes: [number, number][], yaw: number, s: number, site: number, now: number, soft: boolean, seed: number) {
    const track = this.crest(eyes, yaw, seed);
    if (!track) return false;
    const R = (i: number) => hash2(seed, i, 797),
      n = 5 + Math.floor(3.9 * R(1)),
      line = ["folk-leader", "camel-rider", ...Array.from({ length: n }, (_, i) => ["camel-pack", "camel-pack-pale", "camel-pack-dark"][Math.floor(2.99 * hash2(seed + 3, i, 797))]), "camel-rider-2"],
      size = large("camel"),
      v = 1.02 * size;
    let back = 0;
    const of = new Map<string, { nth: number; size: number; phase: number }[]>(), backs: number[] = [];
    line.forEach((kind, i) => {
      if (i) back += (i === 1 ? 5.4 : 4.6 + 2.6 * R(20 + i)) * size;
      backs.push(back);
      (of.get(kind) ?? of.set(kind, []).get(kind)!).push({ nth: i, size: size * (kind === "folk-leader" ? 1 : 0.95 + 0.1 * R(40 + i)), phase: R(60 + i) });
    });
    if (this.spare().length < of.size) return false;
    // (all of them before us, if they are there as we come: else on their way to where we look)
    const start = Math.min(soft ? back + 6 : Math.max(back + 6, track.mid + 0.4 * back), track.cum[track.cum.length - 1] * 0.7),
      file = this.file(track, now, v, start, backs, back + 3, 1.8 + 1.9 * size);
    if (!file) return false;
    for (const [kind, members] of of) {
      const cast = this.want(kind)!,
        band = this.free1()!;
      band.take(cast);
      this.all.push({ site, s, herd: new File(track, file.line, file.over, cast.of.gaits.walk.stride, members), band, kind, who: members.map((m) => m.phase), since: now, next: Infinity, soft });
    }
    this.train = s;
    return true;
  }
  /** Whether people may be sent to a place of the way: there is room beside it there, and a little before and after. */
  private open(w: Walker, s: number) {
    // (and it is not the last of a bridge: there is ground beside that, too, but whoever begins there is on it already, does not wait before it, and went straight through the three; 20270103, 18.13 km, the tester, 2026-12-29)
    return [-14, -6, 0, 6, 14].every((q) => [1, -1].every((side) => { const k = this.g.narrow(s + q, side); return k >= 0.55 || (k >= 0.3 && this.foot(w.at, s + q, 1.8 * side)); }));
  }
  /** Can somebody stand so far to the right of the way at a place of it: on ground about as high as the way itself? (On a bridge it is what they go on that counts, and beside that there is none.) */
  private foot(at: (s: number) => [number, number], s: number, off: number) {
    const [ax, az] = at(s - 2.5), [bx, bz] = at(s + 2.5), [x, z] = at(s), l = Math.hypot(bx - ax, bz - az) || 1, X = x + ((bz - az) / l) * off, Z = z - ((bx - ax) / l) * off;
    return Math.abs(this.g.height(X, Z) - this.g.tread(x, z)) < 1 && !this.g.ledge(X, Z);
  }
  /** Who is on the way, or stands beside it, in the next metres (`far`), for the camera: how far on from us, how far to the right of the way, and how much room they want (m). Not beasts on the run. */
  passers(far: number): Passer[] {
    const w = this.way, out: Passer[] = [];
    if (!w || w.long <= 60) return out;
    for (const h of this.all) {
      if (h.herd instanceof Member || h.until !== undefined || Math.hypot(h.herd.home.x - w.x, h.herd.home.z - w.z) > far + 40) continue;
      for (const a of h.herd.animals) {
        const { x, z, v } = a.at(w.now);
        if (Math.hypot(x - w.x, z - w.z) > far + 12 || (v > 3 && h.herd.run)) continue;
        const s = this.lane.by(x, z, 9);
        if (s === undefined || s > w.along + far || s < w.along - 14) continue;
        const [ax, az] = w.at(s - 2), [bx, bz] = w.at(s + 2), [cx, cz] = w.at(s), l = Math.hypot(bx - ax, bz - az) || 1, dx = (bx - ax) / l, dz = (bz - az) / l;
        out.push({ on: s - w.along + (x - cx) * dx + (z - cz) * dz, right: (x - cx) * dz - (z - cz) * dx, room: /^(folk|walker)/.test(h.kind) ? 1.9 : 1.3 + 1.6 * a.size });
      }
    }
    return out;
  }
  /** People on the way: one to four of them, coming toward us or going where we go, a few steps apart. */
  private travellers(w: Walker, s: number, seed: number, soft: boolean) {
    const R = (k: number) => hash2(seed, k, 641),
      n = 1 + Math.floor(3.4 * R(1) ** 1.4),
      ahead = R(2) < 0.35,
      v = (ahead ? 1 : -1) * (1.02 + 0.2 * R(3)) * large("walker"),
      first = Math.floor(6 * R(4)),
      who = Array.from({ length: n }, (_, i) => PEOPLE[(first + i) % PEOPLE.length]);
    if (!who.map((k) => this.want(k)).every(Boolean)) return false;
    who.forEach((kind, i) => {
      const cast = this.want(kind)!,
        band = this.free1();
      if (!band) return;
      band.take(cast);
      const at = s - Math.sign(v) * i * (1.5 + 1.1 * R(10 + i)),
        herd = new Wayfarer(w.at, at, w.now, v, cast.of.gaits.walk.stride, (2.8 + 1.3 * R(20 + i)) * (ahead ? 1 : -1), large(kind) * (0.94 + 0.12 * R(30 + i)), R(40 + i), this.g.narrow, Math.abs(at - s), (m, off) => this.foot(w.at, m, off));
      this.all.push({ site: -2, s: at, herd, band, kind, who: [R(50 + i)], since: w.now, next: Infinity, soft });
    });
    return true;
  }
  /** Who walks before us now (party.ts); nobody: `undefined`. And whose poses the page waits for as it loads, so that they are there from the first step. */
  party?: Mate[];
  first: string[] = [];
  /** How far along the way the next people are met. */
  private met = 60;
  step(w: Walker, dt: number) {
    if (!this.on) {
      if (this.all.length) this.clear();
      return;
    }
    const { now } = w;
    this.way = w;
    this.lane.tell(w);
    this.load();
    this.stage.step(w, dt);
    this.stirs(now);
    // -- who comes
    const pick = (biome: number, r: number) => {
        const g = groupsOf(biome);
        return g.length ? g[Math.floor(r * g.length * 0.999)] : undefined;
      },
      ready = (g: Group) => g.map((k) => this.want(k[0])).every(Boolean);
    if (!this.done.has(-1)) {
      // where we have been put: one in the picture before us, not too far off
      const biome = this.g.film(w.x, w.z) ? this.g.here() : this.g.kind(w.x, w.z),
        g = this.wanted ?? pick(biome, hash2(Math.floor(w.x), Math.floor(w.z), 71));
      if (!g || ready(g)) {
        this.done.add(-1);
        let best: [number, number] | undefined,
          most = 0;
        // (waders: where the water is nearest to what we look at)
        const by = this.wanted && this.wade ? (g![0][0] === "flamingo" ? this.shoal : this.shore) : undefined;
        for (let i = 0; g && i < (by ? 400 : this.wanted ? 160 : 60); i++) {
          // (what was asked for, in the middle of the picture, if there is room)
          if (i === 60 && best) break;
          const mid = this.wanted && i < 60,
            a = w.yaw + (hash2(i, 5, 71) - 0.5) * (mid ? 0.8 : 1.5) * w.half,
            // (small ones from near by)
            small = !!this.wanted && ["red-fox", "brown-hare", "wild-boar"].includes(this.wanted[0][0]),
            d = by ? 9 + 34 * hash2(i, 6, 71) : small ? 11 + 16 * hash2(i, 6, 71) : (this.wanted ? 24 : 36) + (mid ? 46 : 80) * hash2(i, 6, 71),
            x = w.x + Math.sin(a) * d,
            z = w.z + Math.cos(a) * d,
            v = by ? (by(x, z) && this.seen(w.x, w.z, x, z) ? 1.4 - Math.abs(d - 17) / 60 : 0) : this.worth(x, z, small ? 4 : 9, [[w.x, w.z]]) * (1.3 - Math.abs(d - (small ? 15 : this.wanted ? 38 : 52)) / 90) * (this.wanted ? 1 : 0.75 + 0.5 * Math.min(1, Math.abs(a - w.yaw) / (0.5 * w.half)));
          if (v > most) (most = v), (best = [x, z]);
        }
        if (g && GOERS.has(g)) this.goers(g, [[w.x, w.z]], w.yaw, w.along, -1, now, this.met1, Math.floor(w.x) % 9001) || (best && this.put(INSTEAD(g), best[0], best[1], w.along, -1, now, this.met1, Math.floor(w.x) % 9001));
        else if (g && best) this.put(g, best[0], best[1], w.along, -1, now, this.met1, Math.floor(w.x) % 9001, by);
        this.wanted = undefined;
      }
    }
    if (!this.done.has(-2)) {
      // and as often as not a party on the ground before us, looking out
      const n = 3 + (hash2(Math.floor(w.x), 9, 73) < 0.5 ? 1 : 0),
        first = Math.floor(6 * hash2(Math.floor(w.x), 8, 73)),
        who = Array.from({ length: n }, (_, i) => PEOPLE[(first + i) % PEOPLE.length]);
      // (not where the three stand already, nor where they will: at 30x nobody sees them, and as soon as one went slower they stood in the midst of four others; the tester, 2026-12-27)
      if (this.party || this.first.length || hash2(Math.floor(w.x), Math.floor(w.z), 73) > 0.62) this.done.add(-2);
      else if (who.map((k) => this.want(k)).every(Boolean)) {
        this.done.add(-2);
        const here = this.g.height(w.x, w.z);
        let best: [number, number, number] | undefined,
          most = 0.2;
        for (let i = 0; i < 70; i++) {
          const side = hash2(i, 3, 73) < 0.5 ? -1 : 1,
            a = w.yaw + side * w.half * (0.35 + 0.4 * hash2(i, 5, 73)),
            d = 12 + 15 * hash2(i, 6, 73),
            x = w.x + Math.sin(a) * d,
            z = w.z + Math.cos(a) * d,
            // (on ground that stands up from what lies behind it, so that they are seen against the view)
            up = this.g.height(x, z),
            // (and all of them in the picture: not under its lower edge, where the land falls away before us)
            v = !this.free(x, z) || !this.free(x + 2, z + 1) || !this.firm(x, z, 3.2) || !this.dry(x, z, 3.2) || this.g.crowns(x, z, 5) > 0 || (here + 4.6 - up) / d > 0.3 || !this.seen(w.x, w.z, x, z, 0.8) || this.stage.holds(x, z, 6) ? 0 : 1 + 0.09 * Math.max(-6, Math.min(3, up - here)) + 0.05 * Math.min(8, up - this.g.height(w.x + Math.sin(a) * (d + 30), w.z + Math.cos(a) * (d + 30))) - this.all.filter((h) => Math.hypot(h.herd.home.x - x, h.herd.home.z - z) < 14).length;
          if (v > most) (most = v), (best = [x, z, side]);
        }
        if (best)
          who.forEach((kind, i) => {
            const band = this.free1();
            if (!band) return;
            band.take(this.want(kind)!);
            const q = (k: number) => hash2(first * 7 + i, k, 751),
              // (two and two, loosely, across the way they look)
              u = (i - (n - 1) / 2) * 1.35 + 0.5 * (q(1) - 0.5),
              v = 1.1 * (q(2) - 0.5),
              c = Math.cos(w.yaw),
              s = Math.sin(w.yaw),
              home = { x: best![0] + c * u + s * v, z: best![1] - s * u + c * v };
            this.all.push({ site: -2, s: w.along, herd: new Watcher(home, w.yaw + 0.5 * (q(3) - 0.5) - 0.12 * best![2], large(kind) * (0.93 + 0.14 * q(4)), q(5)), band, kind, who: [q(6)], since: now, next: Infinity, soft: this.met1 });
          });
      }
    }
    if (w.long > 60) {
      // along the way: the next place that has not been thought about
      const last = Math.floor((w.along + AHEAD) / EVERY);
      for (let i = Math.max(0, Math.floor((w.along + 70) / EVERY)); i <= last; i++) {
        if (this.done.has(i)) continue;
        const R = (k: number) => hash2(Math.floor(w.at(0)[0]) + i * 13, k, 977),
          s0 = (i + 0.15 + 0.7 * R(0)) * EVERY;
        if (s0 > w.long - 30) break;
        const [px, pz] = w.at(s0),
          biome = this.g.film(px, pz) ? this.g.here() : this.g.kind(px, pz),
          g0 = R(1) < 0.94 ? pick(biome, R(2)) : undefined,
          g: Group | undefined = g0 && GOERS.has(g0) && !BOATS.has(g0) && s0 - this.train < 700 ? INSTEAD(g0) : g0;
        // (is there water beside the way? Then herons, whatever else there is)
        let bank: [number, number, number] | undefined;
        for (let k = 0; k < 26 && !bank; k++) {
          const s = Math.max(w.along + 40, s0 + (R(130 + k) - 0.5) * EVERY),
            [x0, z0] = w.at(s),
            a = 6.283 * R(160 + k),
            d = 12 + 50 * R(190 + k);
          if (this.shore(x0 + Math.cos(a) * d, z0 + Math.sin(a) * d)) bank = [x0 + Math.cos(a) * d, z0 + Math.sin(a) * d, s];
        }
        // (flamingos: from the bank out into the shallows)
        let waders = HERONS;
        if (bank && HOT.has(BIOMES[biome]?.zone ?? -1) && R(220) < 0.6) {
          const [bx, bz, bs] = bank;
          for (let k = 0; k < 8 && waders === HERONS; k++) {
            const x = bx + Math.cos(k * 0.785) * 4.5,
              z = bz + Math.sin(k * 0.785) * 4.5;
            if (this.shoal(x, z)) (waders = R(223) < 0.3 ? PELICANS : FLAMINGOS), (bank = [x, z, bs]);
          }
        }
        if (bank && waders === HERONS) {
          const zone: number = BIOMES[biome]?.zone ?? -1, r = R(224);
          if (HOT.has(zone)) waders = r < 0.3 ? CROCODILES : r < 0.6 && zone === ZONE.SAVANNA ? HIPPOS : HERONS;
          else if (zone !== ZONE.TUNDRA && zone !== ZONE.ICE && zone !== ZONE.DESERT) waders = r < 0.22 ? OTTERS : r < 0.4 && (zone === ZONE.BOREAL || zone === ZONE.CONTINENTAL) ? BEAVERS : HERONS;
        }
        // (the flooded forest has its own)
        if (BIOMES[biome]?.name === "Flooded forest") {
          let at: [number, number, number] | undefined;
          // (buffalo stand where the way's own bank goes down into the water as a flat beach, a few steps to the side)
          const down = R(222) < 0.35, ok = down ? this.bath : this.ford;
          if (R(221) < 0.6)
            for (let k = 0; k < 80 && !at; k++) {
              const s = Math.max(w.along + 40, s0 + (R(230 + k) - 0.5) * EVERY), [x0, z0] = w.at(s), [x1, z1] = w.at(s + 4), l = Math.hypot(x1 - x0, z1 - z0) || 1, d = (k % 2 ? 1 : -1) * (6 + (k < 40 ? 6 : 11) * R(320 + k)), x = x0 + ((z1 - z0) / l) * d, z = z0 - ((x1 - x0) / l) * d;
              if (ok(x, z)) at = [x, z, s];
            }
          if (at) (bank = at), (waders = down ? BATHING : BUFFALO);
          else if (bank && waders === HERONS) waders = EGRETS;
        }
        // (open land has a second herd, farther off: grass to the sky with one herd on it looks empty)
        const g1 = this.stage.most > 24 && WIDE.has(biome) && R(240) < 0.6 ? pick(biome, R(241)) : undefined, far = g1 && !GOERS.has(g1) && g1[0][2] >= 9 ? g1 : undefined;
        if ((g && !ready(g)) || (bank && !ready(waders)) || (far && !ready(far))) break; // (its kinds are being made)
        this.done.add(i);
        if (bank) this.put(waders, bank[0], bank[1], bank[2], i, now, this.met1 || Math.hypot(bank[0] - w.x, bank[1] - w.z) > 90 || !this.inView(w, bank[0], bank[1]), i * 37 + 5, waders === FLAMINGOS || waders === PELICANS ? this.shoal : waders === BUFFALO || waders === BATHING ? this.ford : waders === EGRETS ? this.wades : this.shore);
        if (far && this.spare().length > 22) {
          let best: [number, number] | undefined, most = 0;
          for (let k = 0; k < 14; k++) {
            const [x0, z0] = w.at(s0 - 2), [x1, z1] = w.at(s0 + 2), l = Math.hypot(x1 - x0, z1 - z0) || 1, off = (R(250 + k) < 0.5 ? -1 : 1) * (75 + 115 * R(270 + k)), x = x0 + ((z1 - z0) / l) * off, z = z0 - ((x1 - x0) / l) * off;
            if (most >= 1) break; // (none is better)
            const v = this.worth(x, z, 14, [w.at(Math.max(0, s0 - 160)), w.at(Math.max(0, s0 - 80)), w.at(s0)]);
            if (v > most) (most = v), (best = [x, z]);
          }
          if (best) this.put(far, best[0], best[1], s0, i, now, this.met1 || Math.hypot(best[0] - w.x, best[1] - w.z) > 90, i * 41 + 11);
        }
        if (!g) continue;
        if (GOERS.has(g)) {
          const from = [110, 75, 40].map((b) => w.at(Math.max(w.along, s0 - b))),
            [ax, az] = from[0],
            [bx, bz] = w.at(s0);
          if (this.goers(g, from, Math.atan2(bx - ax, bz - az), s0, i, now, true, i * 31 + (Math.floor(px) % 997))) break;
          continue;
        }
        let best: [number, number, number] | undefined,
          most = 0;
        for (let k = 0; k < 26; k++) {
          const s = Math.min(w.long, Math.max(w.along + 60, s0 + (R(10 + k) - 0.5) * 120)),
            [x0, z0] = w.at(s - 2),
            [x1, z1] = w.at(s + 2),
            l = Math.hypot(x1 - x0, z1 - z0) || 1,
            // (mostly near enough to look at; beside the way, not on it)
            off = (R(50 + k) < 0.5 ? -1 : 1) * (16 + 34 * R(90 + k) ** 1.3),
            x = x0 + ((z1 - z0) / l) * off,
            z = z0 - ((x1 - x0) / l) * off,
            near = 1.2 - Math.abs(off) / 90,
            v = near > most ? this.worth(x, z, 9, [w.at(Math.max(0, s - 110)), w.at(Math.max(0, s - 60)), w.at(Math.max(0, s - 25))]) * near : 0;
          if (v > most) (most = v), (best = [x, z, s]);
        }
        if (best) this.put(g, best[0], best[1], best[2], i, now, this.met1 || Math.hypot(best[0] - w.x, best[1] - w.z) > 90 || !this.inView(w, best[0], best[1]), i * 31 + (Math.floor(px) % 997));
        break; // (one a frame)
      }
    }
    // -- people, every half kilometre or so
    if (w.long > 200 && w.going > 0.3 && w.along > this.met && w.along + 190 < w.long && w.going < 14) {
      const n = Math.floor(this.met);
      // (nobody comes to be on a bridge, or right before one: the three might be there before they are off it)
      // (nor to where one cannot step aside, such as the bank through the rice)
      if (!this.open(w, w.along + 150)) this.met = w.along + 12;
      else if (this.g.leaps(w.along + 150) || this.travellers(w, w.along + 150, n, true)) this.met = w.along + 150 + 190 * hash2(n, 9, 643);
    }
    // -- what they do
    // who lives in what is built near by
    if (this.n % 20 === 3)
      for (const o of this.g.homes()) {
        // (asked for as soon as it stands, which is long before one sees who is there)
        const made = [...o.folk.map((f) => f.kind), ...o.flocks.flatMap((f) => f.group.map(([k]) => k))].map((k) => this.want(k)).every(Boolean);
        if (!made || !(o.folk.length + o.flocks.length) || Math.hypot(o.x - w.x, o.z - w.z) > 300 || this.all.some((h) => h.of === o)) continue;
        o.folk.forEach((f, i) => {
          const band = this.free1();
          if (!band) return;
          band.take(this.want(f.kind)!);
          const q = hash2(Math.floor(f.x * 7), Math.floor(f.z * 7), 757);
          this.all.push({ of: o, site: -3, s: Infinity, herd: new Busy({ x: f.x, z: f.z }, f.fx, f.fz, large("walker") * (0.96 + 0.08 * q), q, 6), band, kind: f.kind, who: [q], since: now, next: Infinity, /* (once there is a picture nobody is there from one frame to the next, however near: somebody sat 21 m off at once, 20261231, 20.65 km; the tester) */ soft: this.met1 || Math.hypot(f.x - w.x, f.z - w.z) > 40 || i > 9 });
        });
        // their animals, which keep to their field, or their door, and run from nobody
        for (const f of o.flocks) {
          const n0 = this.all.length;
          this.put(f.group, f.x, f.z, Infinity, -3, now, true, Math.floor(Math.abs(f.x * 3 + f.z * 7)) % 9001, (x, z) => {
            const a = (x - f.x) * f.ux + (z - f.z) * f.uz,
              b = (x - f.x) * f.uz - (z - f.z) * f.ux;
            return Math.abs(a) < f.along && Math.abs(b) < f.across && this.free(x, z);
          });
          for (const h of this.all.slice(n0)) (h.of = o), (h.next = Infinity);
        }
      }
    if (this.party && !this.all.some((h) => h.herd instanceof Member) && this.party.every((o) => this.want(o.kind)) && this.bands.filter((b) => !this.all.some((q) => q.band === b)).length >= this.party.length)
      for (const o of this.party) {
        const band = this.free1(true)!;
        band.take(this.want(o.kind)!);
        this.all.push({ site: -9, s: w.along, herd: new Member(o, o.size, now), band, kind: o.kind, who: [hash2(this.all.length, 5, 727)], since: now, next: Infinity, soft: this.met1 });
      }
    const kept: Stand[] = [];
    for (const h of this.all) {
      if (h.herd instanceof Wayfarer) {
        if ((h.s = h.herd.s), this.g.leaps(h.s)) h.until ??= now;
        // (the three go some 9 m before us, the first of them up to 20)
        if (now - h.herd.asked > 0.25) (h.herd.asked = now), this.party ? h.herd.heed(w.along - 3, w.along + 20) : (h.herd.stop = undefined);
      }
      if (h.herd instanceof File && now - h.herd.line[0].asked > 0.25) (h.herd.line[0].asked = now), Gait.heed(h.herd.line, h.herd.over, w.along - 3, w.along + (this.party ? 20 : 3), Math.max(w.going, w.want ?? 0));
      if (h.herd instanceof Member && ((h.s = w.along), !this.party)) h.until ??= now;
      const d = Math.hypot(h.herd.home.x - w.x, h.herd.home.z - w.z),
        behind = h.s < w.along - 90 && !this.inView(w, h.herd.home.x, h.herd.home.z) && !(h.show && h.herd.animals.some((a) => this.inView(w, a.end.x, a.end.z)));
      if (h.until === undefined && (d > 620 || (behind && d > 90))) h.until = now;
      if (h.until !== undefined && now - h.until > 1.5) {
        h.band.tell([], now, this.g.origin, this.g.height);
        if (h.lawn) (h.lawn = undefined), (this.mows = true);
        if (h.show && !this.all.some((q) => q !== h && q.show === h.show && (q.until === undefined || now - q.until <= 1.5))) h.show.over = true;
        continue;
      }
      kept.push(h);
      if (d > 300 && this.n % 4) continue;
      if (!h.herd.run) {
        h.herd.live(now);
        continue;
      }
      if (h.bolts) this.bolts(h, now);
      else if (now > h.next && d < 260) {
        h.next = now + 30 + 60 * hash2(Math.floor(now * 10), h.site, 53);
        const near = h.herd.animals.reduce((m, a) => Math.min(m, Math.hypot(a.end.x - w.x, a.end.z - w.z)), 1e9);
        // of themselves, or because we have come close: off, across our way as often as not
        if (near < 95) this.off(h, w, hash2(Math.floor(now), h.site, 59) < 0.5);
      } else if (!h.of && w.going > 0.5 && w.going < 14 && h.herd.animals.some((a) => Math.hypot(a.end.x - w.x, a.end.z - w.z) < 11 + 4 * large(h.kind))) this.off(h, w, false);
      h.herd.live(now);
    }
    this.all = kept;
    if (this.mows) (this.mows = false), this.stage.mow();
    this.n++;
    void dt;
  }
  /** Where a storm that is coming goes to (radians, from north toward east): nobody then runs toward it, whatever made them run. (The first film of it: horses shied from us, straight at the dark.) */
  storm?: number;
  private before(h: Stand, w: Walker, to: number) {
    for (let k = 0; k < 9; k++) {
      const a = to + (k % 2 ? 1 : -1) * 0.17 * Math.ceil(k / 2), l = 84 + 24 * hash2(k, h.site, 73);
      if (h.herd.run!(Math.sin(a) * l, Math.cos(a) * l, w.now)) return (h.next = w.now + 90), true;
    }
    return false;
  }
  /** A hunt or a gallop comes by: the herds near it run from it, each once. (They went on grazing beside a stampede.) */
  private stirs(now: number) {
    this.clock = now;
    // (one way a step, two herds at most: who could not get away asked sixteen at once, again and again, and one step in twenty was 11 ms long)
    let tries = 2;
    for (const o of this.stage.on) {
      if (o.begun === undefined || o.over || !o.scene.goes || now < o.begun + 0.35 * o.scene.best || now > o.begun + o.scene.best + 9) continue;
      const at = o.play.about?.() ?? o.play.home;
      for (const h of this.all) {
        const dx = h.herd.home.x - at.x, dz = h.herd.home.z - at.z, d = Math.hypot(dx, dz);
        // (later only who stands where they are yet to run)
        if (d > 70 || h.show || h.of || !h.herd.run || o.stirred?.has(h) || tries < 1 || (now > o.begun + o.scene.best + 2 && !this.stage.course(o.p, h.herd.home.x, h.herd.home.z))) continue;
        const from = Math.atan2(dx, dz);
        // (away from it, but not the way it goes: a coyote that ran straight before the horses was run over)
        const ways = h.flees?.ways?.length && h.flees.of === o ? h.flees.ways : Array.from({ length: 16 }, (_, k) => { const a = from + k * 0.3927, l = 45 + 30 * hash2(k, h.site, 61); let n = 1.6 * (1 - Math.cos(a - from)); for (let q = 6; q <= l; q += 6) if (this.stage.course(o.p, h.herd.home.x + Math.sin(a) * q, h.herd.home.z + Math.cos(a) * q)) n++; return { a, l, n }; }).sort((x, y) => x.n - y.n);
        // (who cannot get away now is asked again, all round)
        const { a, l } = ways.shift()!; tries--;
        if (h.flees) (h.flees.till = now + 14), (h.flees.ways = ways), (h.flees.of = o);
        if (h.herd.run(Math.sin(a) * l, Math.cos(a) * l, now)) (h.next = now + 60), (o.stirred ??= new Set()).add(h), h.flees && (h.flees.ways = undefined);
      }
    }
  }
  private clock = 0;
  /** Away with them, some sixty metres or more: across before us, or away from us. */
  off(h: Stand, w: Walker, across: boolean) {
    if (!h.herd.run) return false;
    if (this.storm !== undefined) return this.before(h, w, this.storm);
    if (h.bolts) return false;
    const from = Math.atan2(h.herd.home.x - w.x, h.herd.home.z - w.z),
      side = Math.sin(from - w.yaw) > 0 ? -1 : 1;
    h.bolts = { k: 0, way: (k) => (across ? w.yaw + side * (1.35 - 0.1 * k) : from + (k % 2 ? 1 : -1) * 0.22 * Math.ceil(k / 2)) };
    return this.bolts(h, w.now);
  }
  /** One way a step, till one will do; who finds none is asked again after a while. (All nine in one step, and that in every step while we stood near who could not get away: ten milliseconds each time.) */
  private bolts(h: Stand, now: number) {
    const q = h.bolts!, { k } = q;
    if (k > 8) { if (now > q.till! || now < q.till! - 9) h.bolts = undefined; return false; }
    const a = q.way(k), l = 62 + 34 * hash2(k, h.site, 61);
    if (h.herd.run!(Math.sin(a) * l, Math.cos(a) * l, now)) return (h.bolts = undefined), (h.next = now + 35 + 40 * hash2(k, h.site, 67)), true;
    if (++q.k > 8) q.till = now + 1.5;
    return false;
  }
  /** A storm goes `to` there (radians, from north toward east): all that run free run before it, away from it, herd after herd and as often as it takes until the rain is there. */
  flee(w: Walker, to: number) {
    this.stage.away(w.now);
    for (const h of this.all) {
      if (!h.herd.run || h.of || h.until !== undefined || w.now < (this.fled.get(h) ?? 0)) continue;
      if (!this.fled.has(h)) { this.fled.set(h, w.now + 4 * hash2(h.site, 3, 71)); continue; }
      this.fled.set(h, w.now + (this.before(h, w, to) ? 8 : 2)), (h.next = w.now + 90);
    }
  }
  private fled = new WeakMap<Stand, number>();
  private inView(w: Walker, x: number, z: number) {
    const a = Math.atan2(x - w.x, z - w.z) - w.yaw;
    return Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < w.half + 0.12;
  }
  /** Tell the card (each frame that is drawn). `near`: whether anything about a place, so far round, may be seen, or its shadow. (All of them were told and worked out in each picture, up to 620 m off and behind us: two thirds of what the animals cost.) */
  tell(now: number, near?: (x: number, y: number, z: number, r: number) => boolean) {
    this.thrown.tell(this.stage.on.flatMap((o) => o.play.marks?.(now) ?? []), this.g.origin, this.g.height, /* (where the land is not laid yet it has no kind: 255) */ (x, z) => { const b = BIOMES[this.g.kind(x, z)]; return !!b && snowy(b); }, (x, z) => earthy((BIOMES[this.g.kind(x, z)] ?? BIOMES[0]).earth));
    for (const h of this.all) {
      if (near && !(h.herd instanceof Member)) {
        let q = h.lies;
        if (!q || now - q.at > 0.25 || now < q.at) {
          const l = h.herd.animals.map((a) => (h.show ? a.end : a.at(now))), x = l.reduce((s, m) => s + m.x, 0) / l.length, z = l.reduce((s, m) => s + m.z, 0) / l.length;
          // (a quarter of a second at a gallop, and the longest shadows)
          q = h.lies = { at: now, x, y: this.g.height(x, z), z, r: l.reduce((r, m) => Math.max(r, Math.hypot(m.x - x, m.z - z)), 0) + 30 + 10 * h.band.reach(h.herd.animals.reduce((s, a) => Math.max(s, a.size), 0)) };
        }
        const rests = !near(q.x, q.y, q.z, q.r);
        if (rests !== !!h.rests) { h.rests = rests; for (const a of h.herd.animals) a.see?.(!rests); }
        if (rests) { h.band.rest(); continue; }
      }
      const come = h.soft ? 1 - Math.min(1, (now - h.since) / 3) : 0,
        go = h.until === undefined ? 0 : Math.min(1, (now - h.until) / 1.5),
        fade = Math.max(come, go);
      h.band.tell(h.herd.animals.map((a, i): Seen => ({ at: (t) => a.at(t), size: a.size, who: h.who[i], fade })), now, this.g.origin, h.herd instanceof Wayfarer || h.herd instanceof Member ? this.g.tread : h.kind === "flamingo" || h.kind === "pelican" || h.kind === "egret" ? this.sunk : h.kind === "buffalo-lying" ? this.couch : h.kind.startsWith("buffalo") ? this.belly : this.g.height);
    }
  }
}

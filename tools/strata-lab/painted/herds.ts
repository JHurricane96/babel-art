// Herds on the walk: which animals live where, where along the way they stand, and what they do when we come. How each of them moves is herd.ts's, how they are drawn
// beasts.ts's. Every few hundred metres of the way has a place for a herd, chosen before it can be seen: open ground beside the way, where one looks at it for a while in
// coming nearer.
import type * as THREE from "three";
import { ZONE, BIOMES } from "../../../engine/strata/biomes";
import { BEASTS } from "../concept/models/painted-beasts";
import { hash2 } from "../vista/common";
import { Band, Cast, type Seen } from "./beasts";
import { Herd } from "./herd";
import type { Poses } from "./poses";

/** How much larger than life each is drawn (the owner: small animals must be seen; trees here are smaller than life, too). */
const LARGE: Record<string, number> = { bison: 1.2, pronghorn: 1.55, gazelle: 1.6, wildebeest: 1.35, zebra: 1.35, stag: 1.45, hind: 1.4, caribou: 1.4, ibex: 1.6, camel: 1.2 };
/** A herd: kinds and how many of each, and how close they keep (m, for the first). */
type Group = [string, number, number][];
const DEER: Group = [["stag", 1, 1], ["hind", 5, 9]],
  BY: Record<string, Group[]> = {
    caribou: [[["caribou", 14, 30]]],
    deer: [DEER, DEER, [["stag", 2, 3]]],
    ibex: [[["ibex", 5, 13]]],
    bison: [[["bison", 9, 24]]],
    prairie: [[["bison", 9, 24]], [["pronghorn", 6, 16]], [["bison", 8, 16], ["pronghorn", 4, 8]]],
    sage: [[["pronghorn", 6, 18]], [["bison", 7, 14]]],
    camel: [[["camel", 4, 9]]],
    dry: [[["gazelle", 8, 20]], [["camel", 4, 9]]],
    savanna: [[["wildebeest", 12, 26], ["zebra", 5, 10]], [["zebra", 7, 14]], [["gazelle", 10, 26]], [["wildebeest", 14, 30]], [["gazelle", 8, 14], ["zebra", 4, 8]]],
    gazelle: [[["gazelle", 8, 20]]],
  },
  /** By biome, or by its climate; "": none. */
  WHO: Record<string, string> = {
    "Bog": "caribou", "Pine and lichen woodland": "caribou", "Fen and reedbed": "deer", "Sea cliffs and coastal grass": "ibex", "Prairie": "prairie", "Dense scrub": "ibex", "Bare limestone and herbs": "ibex", "Oleander gully": "ibex", "Steppe in flower": "sage",
    "Grass steppe": "bison", "Sagebrush": "sage", "Salt steppe": "gazelle", "Silt bluffs and ravines": "sage", "Riverside poplars": "bison", "Dune sea": "camel", "Rocky desert": "ibex", "Gravel plain": "dry", "Slickrock canyons": "ibex", "Badlands": "ibex", "Salt pan": "",
    "Dry wash with acacias": "dry", "Oasis": "camel", "Gallery forest": "", "Bamboo thickets": "deer", "Ice sheet": "", "Frozen coast": "",
  },
  ZONES: Partial<Record<number, string>> = { [ZONE.TUNDRA]: "caribou", [ZONE.BOREAL]: "deer", [ZONE.ALPINE]: "ibex", [ZONE.OCEANIC]: "deer", [ZONE.CONTINENTAL]: "deer", [ZONE.MEDITERRANEAN]: "deer", [ZONE.SAVANNA]: "savanna", [ZONE.MONSOON]: "deer", [ZONE.ICE]: "" };
export const groupsOf = (biome: number): Group[] => BY[WHO[BIOMES[biome]?.name ?? ""] ?? ZONES[BIOMES[biome]?.zone ?? -1] ?? ""] ?? [];

/** What it asks of the page. */
export interface Ground {
  origin: { x: number; z: number };
  height: (x: number, z: number) => number;
  /** The biome there (255: water, or too far off to say). */
  kind: (x: number, z: number) => number;
  crowns: (x: number, z: number, r: number) => number;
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
  /** Half the angle seen (radians). */
  half: number;
}
interface Stand {
  /** Which place along the way it belongs to (-1: before us as we came). */
  site: number;
  s: number;
  herd: Herd;
  band: Band;
  kind: string;
  who: number[];
  /** When it came, and when it began to go. */
  since: number;
  until?: number;
  next: number;
  /** Drawn already dissolved at first, or there at once. */
  soft: boolean;
}
const EVERY = 230,
  AHEAD = 430,
  BANDS = 7;
export class Herds {
  bands = Array.from({ length: BANDS }, () => new Band());
  all: Stand[] = [];
  on = true;
  private casts = new Map<string, Cast | Promise<Cast>>();
  /** Made, and not on the card yet: one picture a step, or all at once while the page loads (nothing steps then). */
  private waiting: { cast: Cast; left: THREE.Texture[] }[] = [];
  private done = new Set<number>();
  private n = 0;
  /** `get`: has the worker make a kind's poses; `upload`: puts a picture on the card. */
  constructor(private g: Ground, private get: (kind: string) => Promise<Poses>, private upload: (t: THREE.Texture) => void) {}
  /** Whether an animal can stand there: dry, not steep, no tree. */
  free = (x: number, z: number) => {
    const { height, kind, crowns } = this.g;
    if (kind(x, z) === 255) return false;
    const h = height(x, z),
      sx = height(x + 2, z) - height(x - 2, z),
      sz = height(x, z + 2) - height(x, z - 2);
    return sx * sx + sz * sz < 3.4 && h > 0.5 && !crowns(x, z, 2.2);
  };
  /** Have a kind made ready. */
  want(kind: string): Cast | undefined {
    const c = this.casts.get(kind);
    if (c instanceof Cast) return c;
    if (!c)
      this.casts.set(
        kind,
        this.get(kind).then((p) => {
          const cast = new Cast(p);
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
  clear() {
    for (const s of this.all) s.band.tell([], 0, this.g.origin, this.g.height);
    this.all = [];
    this.done.clear();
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
  private worth(x: number, z: number, wide: number, from: [number, number][]) {
    let ok = 0;
    for (let k = 0; k < 9; k++) if (this.free(x + (k ? Math.cos(k * 0.785) * wide * 0.7 : 0), z + (k ? Math.sin(k * 0.785) * wide * 0.7 : 0))) ok++;
    if (ok < 6) return 0;
    const see = from.filter(([a, b]) => this.seen(a, b, x, z)).length / from.length;
    return see < 0.5 ? 0 : (ok / 9) * (0.4 + 0.6 * see);
  }
  private put(groups: Group, x: number, z: number, s: number, site: number, now: number, soft: boolean, seed: number) {
    let k = 0;
    for (const [kind, least, most] of groups) {
      const cast = this.want(kind),
        band = this.bands.find((b) => !this.all.some((q) => q.band === b));
      if (!cast || !band) continue;
      const R = (i: number) => hash2(seed, i + 40 * k, 733),
        size = LARGE[kind],
        n = least + Math.floor((most - least + 0.99) * R(1)),
        apart = (kind === "bison" ? 3.3 : kind === "camel" ? 4.2 : kind === "ibex" || kind === "gazelle" ? 2.5 : 3) * size,
        a = R(2) * 6.283,
        // (the second kind stands beside the first, some among them)
        off = k ? apart * 3.2 : 0,
        herd = new Herd(seed * 7 + k, n, BEASTS[kind], size, x + Math.cos(a) * off, z + Math.sin(a) * off, { free: this.free }, now, apart);
      if (herd.animals.length < Math.min(3, least)) continue;
      band.take(cast);
      this.all.push({ site, s, herd, band, kind, who: herd.animals.map((_, i) => hash2(seed, i, 919)), since: now, next: now + 20 + 50 * R(3), soft });
      k++;
    }
    return k > 0;
  }
  step(w: Walker, dt: number) {
    if (!this.on) {
      if (this.all.length) this.clear();
      return;
    }
    const { now } = w;
    this.load();
    // -- who comes
    const pick = (biome: number, r: number) => {
        const g = groupsOf(biome);
        return g.length ? g[Math.floor(r * g.length * 0.999)] : undefined;
      },
      ready = (g: Group) => g.map((k) => this.want(k[0])).every(Boolean);
    if (!this.done.has(-1)) {
      // where we have been put: one in the picture before us, not too far off
      const biome = this.g.kind(w.x, w.z),
        g = pick(biome, hash2(Math.floor(w.x), Math.floor(w.z), 71));
      if (!g || ready(g)) {
        this.done.add(-1);
        let best: [number, number] | undefined,
          most = 0;
        for (let i = 0; g && i < 60; i++) {
          const a = w.yaw + (hash2(i, 5, 71) - 0.5) * 1.5 * w.half,
            d = 24 + 80 * hash2(i, 6, 71),
            x = w.x + Math.sin(a) * d,
            z = w.z + Math.cos(a) * d,
            v = this.worth(x, z, 9, [[w.x, w.z]]) * (1.25 - d / 130) * (0.75 + 0.5 * Math.min(1, Math.abs(a - w.yaw) / (0.5 * w.half)));
          if (v > most) (most = v), (best = [x, z]);
        }
        if (g && best) this.put(g, best[0], best[1], w.along, -1, now, false, Math.floor(w.x) % 9001);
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
          biome = this.g.kind(px, pz),
          g = R(1) < 0.72 ? pick(biome, R(2)) : undefined;
        if (g && !ready(g)) break; // (its kinds are being made)
        this.done.add(i);
        if (!g) continue;
        let best: [number, number, number] | undefined,
          most = 0;
        for (let k = 0; k < 26; k++) {
          const s = Math.min(w.long, Math.max(w.along + 60, s0 + (R(10 + k) - 0.5) * 120)),
            [x0, z0] = w.at(s - 2),
            [x1, z1] = w.at(s + 2),
            l = Math.hypot(x1 - x0, z1 - z0) || 1,
            // (mostly near enough to look at; beside the way, not on it)
            off = (R(50 + k) < 0.5 ? -1 : 1) * (15 + 38 * R(90 + k) ** 1.3),
            x = x0 + ((z1 - z0) / l) * off,
            z = z0 - ((x1 - x0) / l) * off,
            v = this.worth(x, z, 9, [w.at(Math.max(0, s - 110)), w.at(Math.max(0, s - 60)), w.at(Math.max(0, s - 25))]) * (1.2 - Math.abs(off) / 90);
          if (v > most) (most = v), (best = [x, z, s]);
        }
        if (best) this.put(g, best[0], best[1], best[2], i, now, Math.hypot(best[0] - w.x, best[1] - w.z) > 90 || !this.inView(w, best[0], best[1]), i * 31 + (Math.floor(px) % 997));
        break; // (one a frame)
      }
    }
    // -- what they do
    const kept: Stand[] = [];
    for (const h of this.all) {
      const d = Math.hypot(h.herd.home.x - w.x, h.herd.home.z - w.z),
        behind = h.s < w.along - 90 && !this.inView(w, h.herd.home.x, h.herd.home.z);
      if (h.until === undefined && (d > 620 || (behind && d > 90))) h.until = now;
      if (h.until !== undefined && now - h.until > 1.5) {
        h.band.tell([], now, this.g.origin, this.g.height);
        continue;
      }
      kept.push(h);
      if (d > 300 && this.n % 4) continue;
      if (now > h.next && d < 260) {
        h.next = now + 30 + 60 * hash2(Math.floor(now * 10), h.site, 53);
        const near = h.herd.animals.reduce((m, a) => Math.min(m, Math.hypot(a.end.x - w.x, a.end.z - w.z)), 1e9);
        // of themselves, or because we have come close: off, across our way as often as not
        if (near < 95) this.off(h, w, hash2(Math.floor(now), h.site, 59) < 0.5);
      } else if (w.going > 0.5 && w.going < 14 && h.herd.animals.some((a) => Math.hypot(a.end.x - w.x, a.end.z - w.z) < 11 + 4 * LARGE[h.kind])) this.off(h, w, false);
      h.herd.live(now);
    }
    this.all = kept;
    this.n++;
    void dt;
  }
  /** Away with them, some sixty metres or more: across before us, or away from us. */
  off(h: Stand, w: Walker, across: boolean) {
    const from = Math.atan2(h.herd.home.x - w.x, h.herd.home.z - w.z),
      side = Math.sin(from - w.yaw) > 0 ? -1 : 1;
    for (let k = 0; k < 9; k++) {
      const a = (across ? w.yaw + side * (1.35 - 0.1 * k) : from + (k % 2 ? 1 : -1) * 0.22 * Math.ceil(k / 2)),
        l = 62 + 34 * hash2(k, h.site, 61);
      if (h.herd.run(Math.sin(a) * l, Math.cos(a) * l, w.now)) return (h.next = w.now + 35 + 40 * hash2(k, h.site, 67)), true;
    }
    return false;
  }
  private inView(w: Walker, x: number, z: number) {
    const a = Math.atan2(x - w.x, z - w.z) - w.yaw;
    return Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < w.half + 0.12;
  }
  /** Tell the card (each frame that is drawn). */
  tell(now: number) {
    for (const h of this.all) {
      const come = h.soft ? 1 - Math.min(1, (now - h.since) / 3) : 0,
        go = h.until === undefined ? 0 : Math.min(1, (now - h.until) / 1.5),
        fade = Math.max(come, go);
      h.band.tell(h.herd.animals.map((a, i): Seen => ({ at: (t) => a.at(t), size: a.size, who: h.who[i], fade })), now, this.g.origin, this.g.height);
    }
  }
}

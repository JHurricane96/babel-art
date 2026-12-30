// What stands low on the painted land: shrubs, rocks, flowers, reeds, dead wood, the artist's (../concept/models/painted-*.ts), placed by the
// world's own rules (which bush grows in which biome: vista/common.ts; which rock lies where: its map), but sparser than Vista's and put
// together: a species keeps to patches of its own, with open ground between; rocks lie in small groups, a big one and what came off it.
import { BIOMES, ZONE } from "../../../engine/strata/biomes";
import { ROCKS as BEDROCK } from "../../../engine/strata/world2d";
import { BUSHES_OF, BUSH_KINDS, type GridSpec, KIND, LITHOLOGIES, LITHOLOGY_OF_ROCK, hash2, smooth, vnoise } from "../vista/common";
import { biomeAt, rockAt } from "../vista/land";

const BUSHES = [...BUSH_KINDS.map((b) => b.name), "heather", "fern"],
  HEIGHT: Record<string, [number, number]> = { ...Object.fromEntries(BUSH_KINDS.map((b) => [b.name, b.h ?? (b.name === "rosette" ? [0.5, 1.1] : [0.4, 1])])), heather: [0.25, 0.6], fern: [0.5, 1.2] },
  ROLES = ["stone", "boulder", "slab", "rubble", "erratic", "outcrop"] as const,
  TALL: Record<(typeof ROLES)[number], [number, number]> = { stone: [0.25, 0.6], boulder: [0.8, 2.1], slab: [0.4, 0.9], rubble: [0.45, 0.9], erratic: [2, 3.4], outcrop: [2.6, 5.5] };
/** What else lies and grows about (painted-ground.ts), and the flowers, each in these colours. */
const ABOUT = ["reed", "sedge", "cushion", "log", "stump", "driftwood", "cobbles"],
  FLOWERS = ["daisy", "spike", "umbel", "cup"],
  BLOOMS = ["#f4efe2", "#f0c531", "#8a58b8", "#4f74d6", "#dc72a8", "#d2432f", "#e58a34"];
/** Kinds of low thing are numbered on from the trees: bushes from 100, rocks from 200 (a role in each stone), the rest from 300, flowers from 320. */
export const LOW_NAMES: Record<number, string> = Object.fromEntries([...BUSHES.map((n, i) => [100 + i, n]), ...ROLES.flatMap((r, i) => LITHOLOGIES.map((l, j) => [200 + i * LITHOLOGIES.length + j, `${r}-${l}`])), ...ABOUT.map((n, i) => [300 + i, n]), ...FLOWERS.flatMap((n, i) => BLOOMS.map((_, j) => [320 + i * BLOOMS.length + j, n]))]);
const about = (name: string) => 300 + ABOUT.indexOf(name);
export const bloomOf = (kind: number) => (kind >= 320 ? BLOOMS[(kind - 320) % BLOOMS.length] : undefined);
/** Stone, tinted by its bedrock; what does not bend in the wind; and what is as large as it is made (its height says little of it). */
export const isRock = (kind: number) => (kind >= 200 && kind < 300) || kind === about("cobbles"),
  isStill = (kind: number) => isRock(kind) || ["cushion", "log", "stump", "driftwood"].some((n) => kind === about(n)),
  asMade = (kind: number) => ["log", "driftwood", "stump", "cobbles", "cushion"].some((n) => kind === about(n));
/** The flowers of a climate, by how often. */
const forms = (z: number): string[] =>
  z === ZONE.ALPINE || z === ZONE.TUNDRA ? ["daisy", "spike", "daisy"] : z === ZONE.BOREAL ? ["spike", "daisy", "umbel"] : z === ZONE.OCEANIC || z === ZONE.CONTINENTAL ? ["daisy", "umbel", "spike", "cup"] : z === ZONE.MEDITERRANEAN || z === ZONE.STEPPE ? ["cup", "spike", "cup", "daisy"] : z === ZONE.SAVANNA || z === ZONE.DESERT ? ["cup", "daisy"] : ["spike", "cup", "daisy"];
/** Which of the colours is nearest to one. */
const nearest = (hex: string) => {
  const c = (h: string) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16)),
    a = c(hex);
  return BLOOMS.map((b, i) => [c(b).reduce((s, v, k) => s + (v - a[k]) ** 2, 0), i]).sort((p, q) => p[0] - q[0])[0][1];
};
/** Habits of each: a rock turns up a few at a time, a bush in dozens. */
export const LOW_SEEDS = 4;

const OF_ZONE: Record<number, string> = { [ZONE.TUNDRA]: "dwarf-birch", [ZONE.BOREAL]: "bilberry", [ZONE.ALPINE]: "mountain-pine", [ZONE.OCEANIC]: "hazel", [ZONE.CONTINENTAL]: "hawthorn", [ZONE.MEDITERRANEAN]: "mastic", [ZONE.STEPPE]: "rabbitbrush", [ZONE.DESERT]: "creosote", [ZONE.SAVANNA]: "thornbush", [ZONE.MONSOON]: "lantana", [ZONE.RAINFOREST]: "aroid" },
  grows = new Map<number, { kind: number; name: string; w: number; seed: number }[]>();
const BARE = new Set(BIOMES.flatMap((b, i) => (["Fire land", "Mirror flats", "Blue ice", "Sand dunes", "Glowing caves"].includes(b.name) ? [i] : [])));
/** The bushes of a biome, with weights. */
function bushesOf(b: number) {
  let l = grows.get(b);
  if (!l) {
    const look = BIOMES[b],
      e = (BUSHES_OF[look.name] ?? look.bushes).split(",").map((s) => s.trim().split(" ")).filter((s) => s[0]).map(([n, w]) => ({ name: n === "bush" ? OF_ZONE[look.zone] : n, w: Number(w ?? 1) })).filter((s) => BUSHES.includes(s.name)),
      sum = e.reduce((a, s) => a + s.w, 0) || 1;
    grows.set(b, (l = e.map((s) => ({ ...s, w: s.w / sum, kind: 100 + BUSHES.indexOf(s.name), seed: 300 + 2 * BUSHES.indexOf(s.name) }))));
  }
  return l;
}

/** Everything low in a band of the fine grid, as the trees are given (x, height of its foot, z, how tall, kind, which one), within `reach` m of the grid's
 * middle: further off it would not be drawn before the grid is laid anew. For a rock `which` also says which bedrock it is of (100 a step). */
export function lowIn(s: GridSpec, r0: number, r1: number, h: Float32Array, kinds: Uint8Array, nrm: Uint8Array, wade: number, clear: (x: number, z: number, r: number) => boolean, reach = 820): number[] {
  const out: number[] = [],
    n = s.n,
    mid = (n * s.cell) / 2,
    at = (x: number, z: number) => Math.min(r1 - r0 - 1, Math.max(0, Math.round((z - s.z0) / s.cell) - r0)) * n + Math.min(n - 1, Math.max(0, Math.round((x - s.x0) / s.cell))),
    /** How steep it is there (the rise over 8 m each way, inside the band). */
    steep = (x: number, z: number) => Math.hypot(h[at(x + 4, z)] - h[at(x - 4, z)], (h[at(x, z + 4)] - h[at(x, z - 4)]) * 1) / 8,
    put = (x: number, z: number, tall: number, kind: number, which: number, wet = false) => {
      if (!inside(x, z)) return;
      // (reeds and what drifts ashore: not by lava, on salt or on the ice)
      if ((kind === about("reed") || kind === about("sedge") || kind === about("driftwood")) && BARE.has(biomeAt(x, z))) return;
      const i = at(x, z);
      if ((!wet && kinds[i * 2 + 1] === 255) || !clear(x, z, asMade(kind) ? 4 : 2.2 + 0.7 * tall)) return;
      if (wet) {
        // (in the water: from its bed)
        const deep = kinds[i * 2 + 1] === 255 ? (nrm[i * 4 + 2] / 255) * wade : 0;
        if (deep > 0.7) return;
        out.push(x, h[i] - deep - 0.05, z, tall + deep, kind, which);
        return;
      }
      if (kind >= 300) return void out.push(x, h[i] - 0.05 - steep(x, z) * (asMade(kind) ? 0.5 : 0.15), z, tall, kind, which);
      // (a rock is sunk by an eighth of it, and on a slope as deep as its lower edge would stand out)
      out.push(x, h[i] - (isRock(kind) ? tall * (0.125 + 0.55 * Math.min(0.9, steep(x, z))) : 0.04), z, tall, kind, which);
    },
    inside = (x: number, z: number) => Math.abs(x - s.x0 - mid) < reach && Math.abs(z - s.z0 - mid) < reach && z >= s.z0 + r0 * s.cell && z < s.z0 + r1 * s.cell;
  // Bushes: on cells of 4 m of the world
  const C = 4,
    /** Every cell of the world of a size that touches the band, or comes within `m` metres of it (what it holds may reach over). */
    cells = (size: number, f: (c: number, r: number) => void, m = 0) => {
      for (let r = Math.floor((s.z0 + r0 * s.cell - m) / size); r * size < s.z0 + r1 * s.cell + m; r++) {
        if (Math.abs(r * size - s.z0 - mid) > reach + size) continue;
        for (let c = Math.floor((s.x0 + mid - reach) / size); c * size < s.x0 + mid + reach; c++) f(c, r);
      }
    };
  cells(C, (c, r) => {
    const x = (c + hash2(c, r, 311)) * C,
      z = (r + hash2(c, r, 312)) * C;
    if (!inside(x, z)) return;
    const i = at(x, z),
      b = kinds[i * 2 + 1],
      k = kinds[i * 2];
    if (b === 255 || k === KIND.ROCK || k === KIND.SCREE || k === KIND.SNOW || k === KIND.PATH || k === KIND.SAND) return;
    const S = BIOMES[b].shrubs;
    // (on the golden plains there are thickets in place of bushes: lands.ts)
    if (S <= 0 || BIOMES[b].name === "Golden plains") return;
    // whose patch is this?
    let best: ReturnType<typeof bushesOf>[number] | undefined,
      most = 0;
    for (const e of bushesOf(b)) {
      const v = (0.72 * vnoise(x / 47, z / 47, e.seed) + 0.28 * vnoise(x / 13, z / 13, e.seed + 1)) * (0.75 + 0.5 * Math.sqrt(e.w));
      if (v > most) (most = v), (best = e);
    }
    if (!best) return;
    const core = smooth(0.5, 0.78, most),
      [h0, h1] = HEIGHT[best.name],
      low = h1 < 1.4,
      p = Math.min(low ? 0.75 : 0.42, 0.1 + 5 * S) * core + 0.012;
    if (hash2(c, r, 313) >= p || steep(x, z) > 0.85) return;
    // (smaller toward the edge of the patch; the low ones two or three together)
    for (let j = 0; j < (low ? 1 + Math.floor(2.4 * hash2(c, r, 314)) : 1); j++) {
      const a = 6.283 * hash2(c, r, 320 + j),
        d = j * (0.8 + hash2(c, r, 330 + j)),
        t = h0 + (h1 - h0) * hash2(c, r, 340 + j) * (0.45 + 0.55 * core);
      put(x + Math.cos(a) * d, z + Math.sin(a) * d, t, best.kind, Math.floor(hash2(c, r, 350 + j) * LOW_SEEDS));
    }
  });
  // Rocks: a group to a cell of 34 m, where there is one
  const D = 34;
  cells(D, (c, r) => {
    const x = (c + 0.15 + 0.7 * hash2(c, r, 411)) * D,
      z = (r + 0.15 + 0.7 * hash2(c, r, 412)) * D;
    if (!inside(x, z)) return;
    const i = at(x, z),
      b = kinds[i * 2 + 1],
      k = kinds[i * 2];
    if (b === 255) return;
    // (none in the caves: they came in the colour of the ridge outside, white on dark)
    if (BIOMES[b].name === "Glowing caves") return;
    const look = BIOMES[b],
      bare = k === KIND.ROCK || k === KIND.SCREE,
      shore = k === KIND.SHORE,
      up = steep(x, z),
      // (rocky stretches and stretches without any)
      stony = smooth(0.45, 0.72, vnoise(x / 230, z / 230, 415)),
      p = (bare ? 0.35 : shore ? 0.5 : 0.05 + Math.min(0.35, look.boulders * 22) + 0.25 * smooth(0.25, 0.6, up)) * (0.12 + stony);
    if (hash2(c, r, 413) >= p) return;
    const bed = rockAt(x, z, 0),
      j = LITHOLOGIES.indexOf(LITHOLOGY_OF_ROCK[BEDROCK[bed].name]),
      R = (q: number) => hash2(c, r, 420 + q),
      lay = (role: (typeof ROLES)[number], px: number, pz: number, q: number) => {
        const [a, d] = TALL[role];
        const tall = a + (d - a) * R(q) ** 1.6;
        // (nor pebbles where the grass stands higher than they do)
        if (tall < 0.42 && k <= KIND.CONIFER && look.tall > 4 && look.tufts > 0.7) return;
        put(px, pz, tall, 200 + ROLES.indexOf(role) * LITHOLOGIES.length + j, Math.floor(R(q + 1) * LOW_SEEDS) + 100 * bed);
      },
      pick = R(0),
      big = shore || up > 0.7 ? (pick < 0.4 ? "boulder" : "rubble") : pick < 0.5 ? "boulder" : pick < 0.72 ? "slab" : pick < 0.86 ? "outcrop" : pick < 0.93 ? "erratic" : "rubble";
    lay(big, x, z, 1);
    const more = 2 + Math.floor(4 * R(3)),
      a0 = 6.283 * R(4);
    for (let q = 0; q < more; q++) {
      const a = a0 + (R(10 + q * 4) - 0.5) * 3.4,
        d = (big === "outcrop" ? 4 : 1.8) + 6.5 * R(11 + q * 4) ** 1.5;
      lay(R(12 + q * 4) < 0.3 ? "boulder" : R(12 + q * 4) < 0.45 ? "slab" : "stone", x + Math.cos(a) * d, z + Math.sin(a) * d, 13 + q * 4);
    }
  });
  // Flowers: drifts, each of one kind and colour, thick in the middle and frayed; in a cell of 56 m, where there is one
  const E = 56;
  cells(E, (c, r) => {
    const R = (q: number) => hash2(c, r, 600 + q),
      x = (c + 0.2 + 0.6 * R(0)) * E,
      z = (r + 0.2 + 0.6 * R(1)) * E;
    const b = biomeAt(x, z),
      look = BIOMES[b];
    if (look.flowers <= 0 || R(2) > Math.min(0.75, 0.16 + 7 * look.flowers)) return;
    const f = forms(look.zone),
      form = FLOWERS.indexOf(f[Math.floor(R(3) * f.length)]),
      colour = R(4) < 0.55 ? nearest(look.bloom) : Math.floor(R(5) * BLOOMS.length),
      n = Math.round((60 + 80 * R(6)) * (0.7 + Math.min(0.8, 5 * look.flowers))),
      [long, wide, turn] = [4 + 5 * R(7), 2 + 2.4 * R(8), 6.283 * R(9)];
    for (let q = 0; q < n; q++) {
      const a = 6.283 * hash2(c * 97 + q, r, 611),
        d = Math.sqrt(-0.7 * Math.log(1 - 0.97 * hash2(c * 97 + q, r, 612))),
        u = Math.cos(a) * d * long,
        v = Math.sin(a) * d * wide + 0.9 * Math.sin(u * 0.7),
        px = x + u * Math.cos(turn) - v * Math.sin(turn),
        pz = z + u * Math.sin(turn) + v * Math.cos(turn);
      if (!inside(px, pz)) continue;
      const k = kinds[at(px, pz) * 2];
      if (k === KIND.ROCK || k === KIND.SCREE || k === KIND.SNOW || k === KIND.SHORE) continue;
      put(px, pz, (0.62 + 0.4 * hash2(c * 97 + q, r, 613)) * (form === 1 ? 1.35 : 1), 320 + form * BLOOMS.length + colour, Math.floor(LOW_SEEDS * hash2(c * 97 + q, r, 614)));
    }
  }, 18);
  // By the water: beds of reeds where the country has them, rushes, river stones; and here and there driftwood
  cells(1.6, (c, r) => {
    const x = (c + hash2(c, r, 701)) * 1.6,
      z = (r + hash2(c, r, 702)) * 1.6;
    if (!inside(x, z)) return;
    const i = at(x, z),
      wet = kinds[i * 2 + 1] === 255;
    if (!wet && kinds[i * 2] !== KIND.SHORE) return;
    // (how near the water's edge: some cell within 3 m that is the other)
    let edge = false;
    for (const [u, v] of [[3, 0], [-3, 0], [0, 3], [0, -3]]) if ((kinds[at(x + u, z + v) * 2 + 1] === 255) !== wet) edge = true;
    if (!edge) return;
    const reeds = BIOMES[wet ? biomeAt(x, z) : kinds[i * 2 + 1]].reeds,
      bed = vnoise(x / 26, z / 26, 703) + 0.3 * (vnoise(x / 7, z / 7, 704) - 0.5),
      p = hash2(c, r, 705);
    if (bed > 0.74 - 0.34 * Math.min(1, reeds)) {
      if (p < 0.62) put(x, z, 1.7 + 1.2 * hash2(c, r, 706), about("reed"), Math.floor(LOW_SEEDS * hash2(c, r, 707)), true);
    } else if (!wet && p < 0.1 + 0.12 * reeds) put(x, z, 0.45 + 0.45 * hash2(c, r, 706), about("sedge"), Math.floor(LOW_SEEDS * hash2(c, r, 707)));
    else if (!wet && bed < 0.42 && p > 0.965) put(x, z, 0.8 + 0.5 * hash2(c, r, 706), about("cobbles"), Math.floor(LOW_SEEDS * hash2(c, r, 707)) + 100 * rockAt(x, z, 0));
    else if (!wet && p > 0.9965) put(x, z, 0.85 + 0.4 * hash2(c, r, 706), about("driftwood"), Math.floor(LOW_SEEDS * hash2(c, r, 707)));
  });
  // In the woods: a fallen trunk, a stump; on high bare ground, cushions; in bogs, rushes
  cells(9, (c, r) => {
    const x = (c + hash2(c, r, 801)) * 9,
      z = (r + hash2(c, r, 802)) * 9;
    if (!inside(x, z)) return;
    const i = at(x, z),
      b = kinds[i * 2 + 1],
      k = kinds[i * 2];
    if (b === 255) return;
    const look = BIOMES[b],
      p = hash2(c, r, 803),
      which = Math.floor(LOW_SEEDS * hash2(c, r, 804));
    if ((k === KIND.FOREST || k === KIND.CONIFER) && steep(x, z) < 0.4) {
      // (none in the tall grass of the plains: half hidden, it looked like a dark slab afloat)
      if (p < 0.028 && look.name !== "Golden plains") put(x, z, 0.85 + 0.35 * hash2(c, r, 805), about("log"), which);
      else if (p < 0.05) put(x, z, 0.8 + 0.5 * hash2(c, r, 805), about("stump"), which);
    } else if ((look.zone === ZONE.ALPINE || look.zone === ZONE.TUNDRA) && look.tall <= 3 && look.name !== "High peaks" && // (that lies under snow)
      p < 0.35 * smooth(0.45, 0.7, vnoise(x / 38, z / 38, 806))) put(x, z, 0.8 + 0.6 * hash2(c, r, 805), about("cushion"), which);
    else if (look.reeds > 0.3 && p < 0.3 * look.reeds * smooth(0.52, 0.72, vnoise(x / 30, z / 30, 807)))
      for (let j = 0; j < 4; j++) put(x + 3 * (hash2(c, r, 810 + j) - 0.5), z + 3 * (hash2(c, r, 820 + j) - 0.5), 0.45 + 0.5 * hash2(c, r, 830 + j), about("sedge"), Math.floor(LOW_SEEDS * hash2(c, r, 840 + j)));
  }, 3);
  return out;
}
/** The colours of the bedrocks as they look in the light (the map's own are too dark or too bright for that), for the page to tint rocks with. */
export const BED_COLOURS = ["#6f6c76", "#a6918c", "#57545c", "#b2aa98", "#b6b09a", "#6c707c", "#b8956a", "#8c7e70", "#a4644a", "#c8a474", "#4c4846", "#968a7c", "#93979b", "#c8c4be", "#9a9182"];

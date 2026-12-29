// The light of a country. The hour says how high the sun stands and what weather there is (day.ts); this says what the same hour looks like in a desert, in a rainforest, on
// the tundra: the sky's colour, how much cloud, how thick the air is and of what colour, how strong the colours are. Mixed into the hour's look, so that dawn stays dawn, and gone
// over from one to the next slowly while walking.
import * as THREE from "three";
import { BIOMES, ZONE } from "../../../engine/strata/biomes";
import type { Weather } from "./air";

/** Colours the hour's own are drawn toward (their lightness stays the hour's, times `gain`), by how much; and numbers its own are multiplied by, or that are added (`clouds`). */
export interface Clime {
  top: string;
  low: string;
  haze: string;
  sun: string;
  up: string;
  down: string;
  /** How far each goes toward them (0 to 1): sky; haze; sun; what the sky and the land send back. */
  k: [number, number, number, number];
  /** Lighter or darker than the hour's: sky above, sky low. */
  gain: [number, number];
  /** What clouds are drawn toward, by as much as the sky. */
  cloud: string;
  clouds: number;
  /** How high up the sky has gone over into its colour above (air.ts, `band`): low, and the picture shows it blue. */
  band: number;
  dense: number;
  /** How far on one looks for the lowest land that haze lies on (m): mist that lies low lies on what is here, not on the sea behind the next hill. */
  reach: number;
  /** Mist that lies on the ground, some ten metres deep, whatever the hour (0 to 1). */
  mist: number;
  fall: number;
  start: number;
  sat: number;
  con: number;
  power: number;
  /** How much light the sky and the land send back. */
  fill: number;
  wind: number;
  /** What deep water looks like where it is clear and one sees into it, and how much it is so (0: it only gives back the sky). */
  water: string;
  clear: number;
  /** How many hours earlier lamps are lit here: a gorge lies in the shade long before evening. */
  dusk: number;
}
const PLAIN: Clime = { water: "#1c9c80", clear: 0, dusk: 0, top: "#2f6ea8", low: "#bcd3d8", haze: "#9fbccf", sun: "#ffe6bc", up: "#94b6e0", down: "#8a7a54", k: [0, 0, 0, 0], gain: [1, 1], cloud: "#fff6e6", clouds: 0, band: 0.75, dense: 1, reach: 6000, mist: 0, fall: 1, start: 1, sat: 1, con: 1, power: 1, fill: 1, wind: 1 },
  c = (o: Partial<Clime>): Clime => ({ ...PLAIN, ...o });
export const CLIMES: Record<string, Clime> = {
  plain: PLAIN,
  // a hard deep sky over a band of dust
  desert: c({ top: "#1f5fb0", low: "#f0b878", haze: "#e2a26c", sun: "#ffe9c4", up: "#a8b8d8", down: "#c98a55", cloud: "#ffe4c4", k: [0.85, 0.8, 0.5, 0.6], gain: [0.9, 1.02], clouds: -0.42, dense: 2.6, fall: 0.6, start: 1.1, sat: 1.1, con: 1.07, power: 1.08, wind: 0.7 }),
  savanna: c({ top: "#3a8ccc", low: "#f6d58c", haze: "#e4c07c", sun: "#ffe2a4", up: "#a4bcd8", down: "#b08c4a", cloud: "#fff0cc", k: [0.72, 0.7, 0.45, 0.5], gain: [1.0, 1.05], clouds: -0.16, dense: 2.2, fall: 0.55, start: 1.1, sat: 1.08, con: 1.03, power: 1.04, wind: 0.9 }),
  south: c({ top: "#1468cc", low: "#9fd4f0", haze: "#a8d4ee", sun: "#fffaf0", up: "#a4c8f0", down: "#b09a6c", cloud: "#ffffff", k: [0.85, 0.7, 0.5, 0.45], gain: [0.92, 0.98], clouds: -0.36, dense: 0.9, fall: 1, start: 1.2, sat: 1.08, con: 1.08, power: 1.1, wind: 0.8 }),
  steppe: c({ top: "#2474cc", low: "#c4e0ee", haze: "#c4d6cc", sun: "#fff2cc", up: "#9cc0e8", down: "#a09458", cloud: "#ffffff", k: [0.75, 0.6, 0.4, 0.45], gain: [0.94, 0.98], clouds: -0.1, dense: 1, fall: 1, start: 1, sat: 1.05, con: 1.05, power: 1.05, wind: 1.6 }),
  // wet air that stands between the trees, and light that comes from everywhere
  jungle: c({ top: "#5f9c94", low: "#d4e8b8", haze: "#a2cc9c", sun: "#fff0b4", up: "#98d29a", down: "#4f7a3c", cloud: "#e4f0d4", k: [0.85, 0.9, 0.45, 0.7], gain: [1.05, 1.02], clouds: 0.14, dense: 8, fall: 0.17, start: 0.4, sat: 1.14, con: 0.97, power: 0.9, wind: 0.5 }),
  monsoon: c({ top: "#4f94a0", low: "#e8e2b0", haze: "#c2d09a", sun: "#ffeaac", up: "#a0ccac", down: "#7c7440", cloud: "#f4ecc8", k: [0.78, 0.78, 0.42, 0.6], gain: [1.0, 1.04], clouds: 0.1, dense: 4.4, fall: 0.3, start: 0.6, sat: 1.1, con: 1, power: 0.96, wind: 0.8 }),
  mild: c({ top: "#4888b4", low: "#cfe0dc", haze: "#a4c4c8", sun: "#fff0d0", up: "#a0c0d8", down: "#74804c", cloud: "#eef2f0", k: [0.65, 0.65, 0.35, 0.45], gain: [1.0, 0.98], clouds: 0.1, dense: 2.8, fall: 0.35, start: 0.7, sat: 1.03, con: 1, power: 0.96, wind: 1.05 }),
  golden: c({ top: "#3a78b4", low: "#f4d49c", haze: "#dcc08c", sun: "#ffd488", up: "#9cb4d4", down: "#a07038", cloud: "#ffeccc", k: [0.6, 0.72, 0.6, 0.5], gain: [0.98, 1.02], clouds: -0.08, dense: 2.4, fall: 0.4, start: 0.8, sat: 1.1, con: 1.04, power: 1, wind: 0.8 }),
  north: c({ top: "#345f90", low: "#c4d4d0", haze: "#88a6ae", sun: "#ffe8c0", up: "#7ca4c8", down: "#4c6448", cloud: "#dfe6e4", k: [0.75, 0.75, 0.35, 0.6], gain: [0.86, 0.9], clouds: 0.06, dense: 4, fall: 0.24, start: 0.55, sat: 0.96, con: 1.05, power: 0.93, wind: 0.8 }),
  tundra: c({ top: "#7c98bc", low: "#f0d4c8", haze: "#d0c8d4", sun: "#ffe6cc", up: "#b0bcdc", down: "#8c7c74", cloud: "#f4e6e4", k: [0.82, 0.8, 0.55, 0.6], gain: [1.02, 1.02], clouds: 0.04, dense: 2.2, fall: 0.5, start: 0.7, sat: 0.97, con: 1, power: 0.95, wind: 1.8 }),
  peaks: c({ top: "#0c44a0", low: "#8cc0f0", haze: "#8cb4ec", sun: "#fffaf0", up: "#84acf0", down: "#848c74", cloud: "#ffffff", k: [0.88, 0.75, 0.5, 0.55], gain: [0.76, 0.86], clouds: -0.18, dense: 0.9, fall: 1, start: 1, sat: 1.05, con: 1.09, power: 1.12, wind: 1.4 }),
  ice: c({ top: "#4486d0", low: "#dcecfa", haze: "#cfe2f6", sun: "#fff6ee", up: "#a4c8f4", down: "#b4c4d4", cloud: "#f4f8ff", k: [0.8, 0.8, 0.55, 0.7], gain: [0.98, 1.05], clouds: -0.12, dense: 3, fall: 0.45, start: 0.6, sat: 0.96, con: 0.98, power: 0.98, wind: 1.7 }),
};
// the regions' (regions.ts), each a light of its own
Object.assign(CLIMES, {
  dunes: c({ top: "#1c5cb8", low: "#f8cf94", haze: "#eeb878", sun: "#ffdfa8", up: "#9cb4e0", down: "#d8964c", cloud: "#ffeed4", k: [0.9, 0.85, 0.6, 0.6], gain: [0.86, 1.04], clouds: -0.6, dense: 1.6, fall: 0.6, start: 1, sat: 1.12, con: 1.08, power: 1.12, wind: 1.3 }),
  redrock: c({ top: "#0f52b4", low: "#a8cdee", haze: "#c8b4c0", sun: "#ffe2b8", up: "#8fb0ec", down: "#c8623a", cloud: "#ffffff", k: [0.92, 0.8, 0.5, 0.6], gain: [0.78, 0.94], clouds: -0.16, dense: 0.7, fall: 1, start: 1.4, sat: 1.14, con: 1.12, power: 1.14 }),
  mirror: c({ top: "#2f7ce0", low: "#ffd8dc", haze: "#ecd4e4", sun: "#fff2e4", up: "#b8d0f4", down: "#e8dcd8", cloud: "#ffffff", k: [0.88, 0.9, 0.6, 0.65], gain: [0.88, 1.08], clouds: 0.2, dense: 0.8, fall: 0.8, start: 1, sat: 1.12, con: 1.06, power: 1.06, wind: 0.25 }),
  gold: c({ top: "#2f86d8", low: "#ffe6ac", haze: "#ecd09c", sun: "#ffd890", up: "#a4c0e4", down: "#c0923c", cloud: "#ffffff", k: [0.88, 0.8, 0.6, 0.55], gain: [0.9, 1.06], clouds: -0.04, dense: 0.9, fall: 0.5, start: 1, sat: 1.03, con: 1.06, power: 1 }),
  jade: c({ top: "#6cb0a8", low: "#e4f0c8", haze: "#b4dcb4", sun: "#fff2c0", up: "#a4dcac", down: "#5a8c48", cloud: "#f0f6e4", k: [0.85, 0.9, 0.55, 0.65], gain: [1.05, 1.06], clouds: 0.06, dense: 6, fall: 0.24, start: 0.6, sat: 1.12, con: 1, power: 0.98, wind: 0.6 }),
  silver: c({ top: "#7cacd0", low: "#f6f0dc", haze: "#d4e4dc", sun: "#fff0cc", up: "#b4d0e4", down: "#7ca04c", cloud: "#ffffff", k: [0.82, 0.86, 0.5, 0.55], gain: [1.06, 1.08], clouds: 0.08, dense: 2.6, fall: 0.35, start: 0.8, sat: 1.1, con: 1.02 }),
  ember: c({ top: "#4a3c4c", low: "#d4784c", haze: "#7c5450", sun: "#ffb888", up: "#8c7c9c", down: "#6c3428", cloud: "#8c6c68", k: [0.95, 0.95, 0.85, 0.85], gain: [0.5, 0.78], clouds: 0.2, dense: 3, fall: 0.5, start: 0.8, sat: 1.05, con: 1.1, power: 0.9, fill: 1.7, wind: 1.2 }),
  cyan: c({ top: "#2c7cd4", low: "#d8f0fc", haze: "#c0e0f8", sun: "#fff4ec", up: "#8cc4fc", down: "#a8d4f0", cloud: "#ffffff", k: [0.9, 0.88, 0.6, 0.8], gain: [0.9, 1.06], clouds: -0.2, dense: 1.4, fall: 0.6, start: 0.8, sat: 1.12, con: 1.04, power: 1.04 }),
  bright: c({ top: "#2c84dc", low: "#cce8f8", haze: "#c4def0", sun: "#fff6dc", up: "#a4ccf4", down: "#a0a068", cloud: "#ffffff", k: [0.85, 0.75, 0.5, 0.5], gain: [0.98, 1.04], clouds: 0.04, dense: 1, fall: 1, start: 1.2, sat: 1.02, con: 1.06, power: 1 }),
  moss: c({ top: "#8cb09c", low: "#e8ecc0", haze: "#b8cc94", sun: "#fff0b0", up: "#a4cc9c", down: "#4c6c34", cloud: "#eef2d8", k: [0.88, 0.9, 0.7, 0.75], gain: [1.06, 1.04], clouds: 0.1, dense: 11, fall: 0.2, start: 0.3, sat: 1.08, con: 1.02, power: 1.3, fill: 1.7, wind: 0.5 }),
  crimson: c({ top: "#4c94cc", low: "#ffdca8", haze: "#ecc4a0", sun: "#ffcc84", up: "#a4bcdc", down: "#a85c30", cloud: "#fff0d8", k: [0.75, 0.8, 0.65, 0.55], gain: [1, 1.05], clouds: -0.04, dense: 2.4, fall: 0.4, start: 0.8, sat: 1.12, con: 1.05, power: 1.04, wind: 0.6 }),
  // the new ones' (concept/stage/recipes/four-lands.md)
  coast: c({ top: "#2f78c8", low: "#cfe4ee", haze: "#d2e2ec", sun: "#fff0d0", up: "#a0c0ec", down: "#d0c4a8", cloud: "#ffffff", k: [0.85, 0.75, 0.5, 0.5], gain: [0.94, 1.04], clouds: 0.04, dense: 1.1, fall: 0.8, start: 1.1, sat: 1.04, con: 1.08, power: 1.06, wind: 1.7 }),
  canyon: c({ dusk: 2, top: "#4f86c8", low: "#f3e2c8", haze: "#a9b3dc", sun: "#ffd79a", up: "#aab2d8", down: "#b98f8a", cloud: "#fff4e2", k: [0.88, 0.82, 0.65, 0.4], gain: [0.88, 1.04], clouds: -0.2, band: 0.42, dense: 3.2, fall: 0.32, start: 1.1, sat: 1.02, con: 1.08, power: 1.12, fill: 1.22, wind: 0.8 }),
  moor: c({ top: "#6c84a8", low: "#ffdcb8", haze: "#d4c0c0", sun: "#ffc890", up: "#a8b0dc", down: "#8c7464", cloud: "#fbf0e4", k: [0.8, 0.85, 0.7, 0.6], gain: [0.96, 1.02], clouds: 0.14, dense: 22, reach: 500, mist: 1, fall: 0.055, start: 0.35, sat: 0.98, con: 1.04, power: 1.02, wind: 0.9 }),
  flood: c({ water: "#2c8d78", clear: 1, top: "#5fa8e0", low: "#e4f4e4", haze: "#cdeadc", sun: "#fff0c0", up: "#b8e0d8", down: "#8cc0a0", cloud: "#ffffff", k: [0.8, 0.85, 0.55, 0.65], gain: [1.04, 1.06], clouds: -0.22, band: 0.42, dense: 4, fall: 0.25, start: 0.7, sat: 1.06, con: 1.02, power: 1.08, fill: 1.32, wind: 0.5 }),
  // under the ground: no sky to speak of, what light there is comes blue from above and violet from the floor; lamps burn all day
  cave: c({ top: "#081433", low: "#2f62a4", haze: "#22508e", sun: "#fff0c8", up: "#4f98dc", down: "#9a6ae0", cloud: "#10264c", k: [0.97, 0.9, 0.5, 0.9], gain: [0.05, 0.16], clouds: -1, dense: 1.6, fall: 0.6, start: 0.6, sat: 0.96, con: 1.06, power: 1.25, fill: 0.62, wind: 0.25, water: "#0a2c68", clear: 0.92, dusk: 14 }),
  aloft: c({ top: "#3a6cc0", low: "#ffe6cc", haze: "#c4cdec", sun: "#ffd8a4", up: "#9cb4ec", down: "#e8ccb8", cloud: "#fff8ec", k: [0.88, 0.82, 0.6, 0.6], gain: [0.92, 1.04], clouds: -0.28, band: 0.38, dense: 4, reach: 700, fall: 0.3, start: 1, sat: 1.04, con: 1.07, power: 1.1, fill: 1.12, wind: 1.1 }),
} satisfies Record<string, Clime>);
const OF: Record<number, string> = {
    [ZONE.SALT_FLAT]: "desert", [ZONE.ICE]: "ice", [ZONE.TUNDRA]: "tundra", [ZONE.BOREAL]: "north", [ZONE.ALPINE]: "peaks", [ZONE.OCEANIC]: "mild", [ZONE.CONTINENTAL]: "golden", [ZONE.MEDITERRANEAN]: "south", [ZONE.STEPPE]: "steppe", [ZONE.DESERT]: "desert",
    [ZONE.SAVANNA]: "savanna", [ZONE.MONSOON]: "monsoon", [ZONE.RAINFOREST]: "jungle",
  },
  /** Some have a light other than their climate's. */
  OWN: Record<string, string> = { "Sand dunes": "dunes", "Red rock towers": "redrock", "Mirror flats": "mirror", "Golden plains": "gold", "Jungle towers": "jade", "Rice terraces": "silver", "Fire land": "ember", "Blue ice": "cyan", "Poppy hills": "bright", "Lavender hills": "bright", "Mustard hills": "bright", "Green hills": "bright", "Giant forest": "moss", "Red maple lakes": "crimson", "High peaks": "peaks", "High meadows": "peaks", "Cavern woods": "aloft", "Glowing caves": "cave", "Sea cliffs": "coast", "Tidal sand": "coast", "Fjord": "coast", "Great canyon": "canyon", "Canyon gardens": "canyon", "Misty moor": "moor", "Flooded forest": "flood", "Water meadows": "flood", "Floating islands": "aloft", "Cloud valley": "aloft", "Temperate rainforest": "jungle", "Oasis": "dunes", "Prairie": "steppe", "Gallery forest": "monsoon" };
export const climeOf = (biome: number) => OWN[BIOMES[biome]?.name ?? ""] ?? OF[BIOMES[biome]?.zone ?? -1] ?? "plain";

const a = new THREE.Color(),
  light = (x: THREE.Color) => 0.2126 * x.r + 0.7152 * x.g + 0.0722 * x.b;
/** A colour drawn toward another by k, as light as it was, times `gain`. */
function toward(from: THREE.ColorRepresentation, to: THREE.Color, k: number, gain = 1) {
  const x = new THREE.Color(from),
    l = light(x);
  a.copy(to).multiplyScalar(l / Math.max(1e-4, light(to)));
  // (what is bright stays within what a colour can be)
  const m = Math.max(a.r, a.g, a.b, 1);
  a.multiplyScalar(1 / m);
  return x.lerp(a, k).multiplyScalar(1 + (gain - 1));
}
type Mix = Record<"top" | "low" | "haze" | "sun" | "up" | "down" | "cloud" | "water", THREE.Color> & Omit<Clime, "top" | "low" | "haze" | "sun" | "up" | "down" | "cloud" | "water">;
const HUES = ["top", "low", "haze", "sun", "up", "down", "cloud"] as const,
  NUMS = ["clouds", "band", "dense", "reach", "mist", "fall", "start", "sat", "con", "power", "fill", "wind", "clear", "dusk"] as const;
const ready = (o: Clime): Mix => ({ ...o, k: [...o.k], gain: [...o.gain], ...Object.fromEntries([...HUES, "water" as const].map((h) => [h, new THREE.Color(o[h])])) }) as unknown as Mix;
/** Where we are between countries: goes over to the one we walk in. */
export class Air {
  now = ready(PLAIN);
  private to = "plain";
  on = true;
  /** `t`: how much of the way over it goes (1: at once). */
  go(biome: number, t: number) {
    if (biome !== 255) this.to = this.on ? climeOf(biome) : "plain";
    const b = CLIMES[this.to],
      n = this.now;
    if (t <= 0) return;
    // (a tint is told by its colour and by how much there is of it: what there is none of has no say in the colour)
    const own = (h: (typeof HUES)[number]) => ({ top: 0, low: 0, cloud: 0, haze: 1, sun: 2, up: 3, down: 3 })[h];
    for (const h of HUES) {
      const i = own(h),
        kb = b.k[i] * t,
        ka = n.k[i] * (1 - t);
      if (kb + ka > 1e-5) n[h].lerp(a.set(b[h]), kb / (kb + ka));
    }
    if (b.clear * t + n.clear * (1 - t) > 1e-5) n.water.lerp(a.set(b.water), (b.clear * t) / (b.clear * t + n.clear * (1 - t)));
    for (let i = 0; i < 4; i++) n.k[i] += (b.k[i] - n.k[i]) * t;
    for (let i = 0; i < 2; i++) n.gain[i] += (b.gain[i] - n.gain[i]) * t;
    for (const q of NUMS) n[q] += (b[q] - n[q]) * t;
  }
  /** The hour's look, here. `storm` (0 to 1): a storm brings its own light, whatever the country. */
  over(w: Weather, storm = 0): Weather {
    const n = this.now,
      s = 1 - 0.65 * storm,
      [sky, haze, sun, amb] = n.k.map((k) => k * s),
      m = (v: number) => 1 + (v - 1) * s,
      low = (v: number, to: number) => v + (to - v) * n.mist * s;
    return {
      ...w,
      sun: { ...w.sun, color: toward(w.sun.color, n.sun, sun), power: w.sun.power * m(n.power) },
      sky: { ...w.sky, top: toward(w.sky.top, n.top, sky, m(n.gain[0])), low: toward(w.sky.low, n.low, sky, m(n.gain[1])), cloud: toward(w.sky.cloud, n.cloud, sky * 0.7), clouds: Math.max(0.12, Math.min(0.9, w.sky.clouds + n.clouds * s)), band: 0.75 + (n.band - 0.75) * s },
      ambient: { ...w.ambient, power: w.ambient.power * m(n.fill), sky: toward(w.ambient.sky, n.up, amb), ground: toward(w.ambient.ground, n.down, amb) },
      air: { color: toward(w.air.color, n.haze, haze), glow: toward(w.air.glow, n.haze, haze * 0.4), density: low(w.air.density * m(n.dense), 0.0052), fall: low(w.air.fall * m(n.fall), 9), start: low(w.air.start * m(n.start), 14) },
      grade: { ...w.grade, saturation: w.grade.saturation * m(n.sat), contrast: w.grade.contrast * m(n.con) },
      wind: Math.min(1.2, w.wind * m(n.wind)),
    };
  }
}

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
  clouds: number;
  dense: number;
  fall: number;
  start: number;
  sat: number;
  con: number;
  power: number;
  wind: number;
}
const PLAIN: Clime = { top: "#2f6ea8", low: "#bcd3d8", haze: "#9fbccf", sun: "#ffe6bc", up: "#94b6e0", down: "#8a7a54", k: [0, 0, 0, 0], gain: [1, 1], clouds: 0, dense: 1, fall: 1, start: 1, sat: 1, con: 1, power: 1, wind: 1 },
  c = (o: Partial<Clime>): Clime => ({ ...PLAIN, ...o });
export const CLIMES: Record<string, Clime> = {
  plain: PLAIN,
  // a hard deep sky over a band of dust
  desert: c({ top: "#1f63b4", low: "#f2c48a", haze: "#e4b07c", sun: "#fff0d2", up: "#a8b8d8", down: "#c98a55", k: [0.62, 0.66, 0.4, 0.5], gain: [0.95, 1.08], clouds: -0.24, dense: 2.1, fall: 0.6, start: 1.4, sat: 1.06, con: 1.05, power: 1.06, wind: 0.7 }),
  savanna: c({ top: "#3d8ac4", low: "#f5dca0", haze: "#e2c690", sun: "#ffe9b8", up: "#a4bcd8", down: "#b08c4a", k: [0.5, 0.5, 0.35, 0.4], gain: [1.04, 1.08], clouds: 0.02, dense: 1.7, fall: 0.55, start: 1.2, sat: 1.05, con: 1.02, power: 1.03, wind: 0.9 }),
  south: c({ top: "#1a6cc8", low: "#d3ebf2", haze: "#bcdcee", sun: "#fffaf0", up: "#a4c8f0", down: "#b09a6c", k: [0.6, 0.55, 0.45, 0.35], gain: [1.02, 1.1], clouds: -0.18, dense: 0.8, fall: 1, start: 1.2, sat: 1.05, con: 1.06, power: 1.08, wind: 0.8 }),
  steppe: c({ top: "#2a78c6", low: "#e8ecd0", haze: "#cdd6bc", sun: "#fff2cc", up: "#9cc0e8", down: "#a09458", k: [0.5, 0.5, 0.35, 0.35], gain: [1.03, 1.08], clouds: 0.06, dense: 1, fall: 1, start: 1, sat: 1.03, con: 1.03, power: 1.04, wind: 1.5 }),
  // wet air that stands between the trees, and light that comes from everywhere
  jungle: c({ top: "#6fa3a4", low: "#e2ecd2", haze: "#b4d2ba", sun: "#fff4cc", up: "#a6d2ae", down: "#5f7a44", k: [0.62, 0.75, 0.35, 0.55], gain: [1.12, 1.1], clouds: 0.12, dense: 5.5, fall: 0.2, start: 0.5, sat: 1.1, con: 0.98, power: 0.92, wind: 0.5 }),
  monsoon: c({ top: "#5c96a8", low: "#ecead0", haze: "#c9d4b4", sun: "#fff0c0", up: "#a8ccb8", down: "#7c7440", k: [0.55, 0.62, 0.35, 0.45], gain: [1.08, 1.1], clouds: 0.12, dense: 3.2, fall: 0.35, start: 0.7, sat: 1.07, con: 1, power: 0.97, wind: 0.8 }),
  mild: c({ top: "#4a8cba", low: "#dbe6e2", haze: "#b2cad0", sun: "#fff0d0", up: "#a0c0d8", down: "#74804c", k: [0.45, 0.5, 0.3, 0.35], gain: [1.05, 1.05], clouds: 0.09, dense: 2.2, fall: 0.4, start: 0.8, sat: 1.02, con: 1, power: 0.97, wind: 1.05 }),
  golden: c({ top: "#3f7cb4", low: "#f0dcb4", haze: "#d2c4a4", sun: "#ffe0a4", up: "#9cb4d4", down: "#947440", k: [0.35, 0.5, 0.45, 0.35], gain: [1.02, 1.05], clouds: 0, dense: 1.8, fall: 0.45, start: 0.9, sat: 1.07, con: 1.03, power: 1, wind: 0.8 }),
  north: c({ top: "#3a6a98", low: "#d2dcd4", haze: "#9cb2b8", sun: "#ffecca", up: "#8cacc8", down: "#56684c", k: [0.5, 0.55, 0.3, 0.45], gain: [0.94, 0.97], clouds: 0.05, dense: 3, fall: 0.3, start: 0.7, sat: 0.96, con: 1.03, power: 0.95, wind: 0.8 }),
  tundra: c({ top: "#7a9cb8", low: "#eee2d4", haze: "#ccd2da", sun: "#fff0dc", up: "#b0c2d8", down: "#8c8470", k: [0.6, 0.6, 0.45, 0.5], gain: [1.12, 1.06], clouds: 0.07, dense: 1.8, fall: 0.6, start: 0.8, sat: 0.9, con: 0.99, power: 0.95, wind: 1.7 }),
  peaks: c({ top: "#124c9c", low: "#c0daee", haze: "#a2c0e4", sun: "#fffaf0", up: "#8cb0ec", down: "#848c74", k: [0.62, 0.5, 0.45, 0.4], gain: [0.86, 1.02], clouds: -0.02, dense: 0.9, fall: 1, start: 1, sat: 1.02, con: 1.07, power: 1.08, wind: 1.3 }),
  ice: c({ top: "#4d8ac8", low: "#e6f0f6", haze: "#d8e6f2", sun: "#fffaf4", up: "#aecbec", down: "#b4c4d4", k: [0.6, 0.6, 0.5, 0.6], gain: [1.05, 1.1], clouds: -0.04, dense: 2.4, fall: 0.5, start: 0.8, sat: 0.94, con: 0.98, power: 0.98, wind: 1.6 }),
};
const OF: Record<number, string> = {
    [ZONE.SALT_FLAT]: "desert", [ZONE.ICE]: "ice", [ZONE.TUNDRA]: "tundra", [ZONE.BOREAL]: "north", [ZONE.ALPINE]: "peaks", [ZONE.OCEANIC]: "mild", [ZONE.CONTINENTAL]: "golden", [ZONE.MEDITERRANEAN]: "south", [ZONE.STEPPE]: "steppe", [ZONE.DESERT]: "desert",
    [ZONE.SAVANNA]: "savanna", [ZONE.MONSOON]: "monsoon", [ZONE.RAINFOREST]: "jungle",
  },
  /** Some have a light other than their climate's. */
  OWN: Record<string, string> = { "Temperate rainforest": "jungle", "Oasis": "savanna", "Prairie": "steppe", "Gallery forest": "monsoon" };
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
type Mix = Record<"top" | "low" | "haze" | "sun" | "up" | "down", THREE.Color> & Omit<Clime, "top" | "low" | "haze" | "sun" | "up" | "down">;
const HUES = ["top", "low", "haze", "sun", "up", "down"] as const,
  NUMS = ["clouds", "dense", "fall", "start", "sat", "con", "power", "wind"] as const;
const ready = (o: Clime): Mix => ({ ...o, k: [...o.k], gain: [...o.gain], ...Object.fromEntries(HUES.map((h) => [h, new THREE.Color(o[h])])) }) as unknown as Mix;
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
    const own = (h: (typeof HUES)[number]) => ({ top: 0, low: 0, haze: 1, sun: 2, up: 3, down: 3 })[h];
    for (const h of HUES) {
      const i = own(h),
        kb = b.k[i] * t,
        ka = n.k[i] * (1 - t);
      if (kb + ka > 1e-5) n[h].lerp(a.set(b[h]), kb / (kb + ka));
    }
    for (let i = 0; i < 4; i++) n.k[i] += (b.k[i] - n.k[i]) * t;
    for (let i = 0; i < 2; i++) n.gain[i] += (b.gain[i] - n.gain[i]) * t;
    for (const q of NUMS) n[q] += (b[q] - n[q]) * t;
  }
  /** The hour's look, here. `storm` (0 to 1): a storm brings its own light, whatever the country. */
  over(w: Weather, storm = 0): Weather {
    const n = this.now,
      s = 1 - 0.65 * storm,
      [sky, haze, sun, amb] = n.k.map((k) => k * s),
      m = (v: number) => 1 + (v - 1) * s;
    return {
      ...w,
      sun: { ...w.sun, color: toward(w.sun.color, n.sun, sun), power: w.sun.power * m(n.power) },
      sky: { ...w.sky, top: toward(w.sky.top, n.top, sky, m(n.gain[0])), low: toward(w.sky.low, n.low, sky, m(n.gain[1])), clouds: Math.max(0.12, Math.min(0.9, w.sky.clouds + n.clouds * s)) },
      ambient: { ...w.ambient, sky: toward(w.ambient.sky, n.up, amb), ground: toward(w.ambient.ground, n.down, amb) },
      air: { color: toward(w.air.color, n.haze, haze), glow: toward(w.air.glow, n.haze, haze * 0.4), density: w.air.density * m(n.dense), fall: w.air.fall * m(n.fall), start: w.air.start * m(n.start) },
      grade: { ...w.grade, saturation: w.grade.saturation * m(n.sat), contrast: w.grade.contrast * m(n.con) },
      wind: Math.min(1.2, w.wind * m(n.wind)),
    };
  }
}

// The day's light: what an hour looks like, what weather comes when, and how the walk goes through it. A day's walk runs from first light to
// dusk; what weather passes, and at what hour, is the day's own (its seed). Everything changes slowly and only by mixing, so that nothing jumps.
import * as THREE from "three";
import { hash2 } from "../vista/common";
import type { Weather } from "./air";

/** Cloud shadows are laid out by their size and carried along by their speed: were those to change, all of them would rush over the land. */
const patches = (cover: number) => ({ size: 480, cover, speed: 18 });
const HOURS: [number, Weather][] = [
  [5.9, {
    name: "Dawn",
    sun: { off: 216, el: 8, color: "#ffb288", power: 3.6 },
    patches: patches(0.36),
    sky: { top: "#5f7fa8", low: "#f3c9a8", cloud: "#ffd9c2", shade: "#8e8fb0", clouds: 0.46 },
    ambient: { sky: "#93a3cc", ground: "#7c6a5c", power: 1.75 },
    air: { color: "#b7b3c6", glow: "#ffcf9f", density: 0.0011, fall: 95, start: 30 },
    grade: { contrast: 1.04, saturation: 1.06, shadows: "#dcdcff", lights: "#fff0e0", vignette: 0.26 },
    wind: 0.3,
  }],
  [8.4, {
    name: "Morning",
    sun: { off: 216, el: 21, color: "#ffdba4", power: 5 },
    patches: patches(0.4),
    sky: { top: "#3f78b0", low: "#cfdcd4", cloud: "#fff3de", shade: "#9db0c4", clouds: 0.48 },
    ambient: { sky: "#93b2da", ground: "#857654", power: 1.45 },
    air: { color: "#a9c0cc", glow: "#f2dcb4", density: 0.00018, fall: 520, start: 70 },
    grade: { contrast: 1.07, saturation: 1.12, shadows: "#e0e8ff", lights: "#fff6e6", vignette: 0.24 },
    wind: 0.45,
  }],
  [12.6, {
    name: "Noon",
    sun: { off: 232, el: 50, color: "#fff6e4", power: 5.5 },
    patches: patches(0.47),
    sky: { top: "#2566a6", low: "#b5d2dc", cloud: "#ffffff", shade: "#8aa4bf", clouds: 0.6 },
    ambient: { sky: "#9cc0ea", ground: "#8f8058", power: 1.6 },
    air: { color: "#a4c2d4", glow: "#e6e6da", density: 0.00012, fall: 1200, start: 120 },
    grade: { contrast: 1.08, saturation: 1.16, shadows: "#e0ecff", lights: "#fffdf4", vignette: 0.2 },
    wind: 0.5,
  }],
  [15.6, {
    name: "Afternoon",
    sun: { off: 232, el: 31, color: "#ffe6bc", power: 5.4 },
    patches: patches(0.44),
    sky: { top: "#2f6ea8", low: "#bcd3d8", cloud: "#fff6e6", shade: "#93a8be", clouds: 0.52 },
    ambient: { sky: "#94b6e0", ground: "#8a7a54", power: 1.5 },
    air: { color: "#9fbccf", glow: "#e8dcc0", density: 0.00011, fall: 1100, start: 90 },
    grade: { contrast: 1.07, saturation: 1.12, shadows: "#e2ecff", lights: "#fffaee", vignette: 0.24 },
    wind: 0.55,
  }],
  [18, {
    name: "Evening",
    sun: { off: 216, el: 13, color: "#ffae62", power: 5.7 },
    patches: patches(0.4),
    sky: { top: "#3c5a8a", low: "#f6c58c", cloud: "#ffcf9a", shade: "#8a7c98", clouds: 0.5 },
    ambient: { sky: "#8c97c0", ground: "#8a6a4a", power: 1.4 },
    air: { color: "#c0a592", glow: "#ffb870", density: 0.0002, fall: 700, start: 60 },
    grade: { contrast: 1.1, saturation: 1.16, shadows: "#d6dcff", lights: "#fff0d8", vignette: 0.3 },
    wind: 0.35,
  }],
  [19.8, {
    name: "Dusk",
    sun: { off: 200, el: 6, color: "#ff8a5a", power: 1.9 },
    patches: patches(0.3),
    sky: { top: "#26335f", low: "#dc8f70", cloud: "#cf918a", shade: "#4c4a74", clouds: 0.44 },
    ambient: { sky: "#7080bc", ground: "#4e4a5c", power: 1.75 },
    air: { color: "#6c6c98", glow: "#e08a60", density: 0.0004, fall: 220, start: 40 },
    grade: { contrast: 1.05, saturation: 1.08, shadows: "#ccd4ff", lights: "#ffe8dc", vignette: 0.32 },
    wind: 0.25,
  }],
];
const STORM: Weather = {
    name: "Storm",
    sun: { off: 216, el: 17, color: "#ffc88c", power: 5.2 },
    patches: patches(0.62),
    sky: { top: "#2a4460", low: "#a5a896", cloud: "#8f9aa4", shade: "#4c5c6e", clouds: 0.5 },
    storm: { off: -7, far: 9, top: 5.8, base: 0.98, under0: 0.5, sun: "#d9a873", sky: "#62758f", under: "#1b2a3b", rain: "#465664", pace: 5, px: 640, ends: 1 },
    ambient: { sky: "#7d95b8", ground: "#7a6a4a", power: 1.15 },
    air: { color: "#5f7384", glow: "#a8a08c", density: 0.0002, fall: 700, start: 70 },
    grade: { contrast: 1.09, saturation: 1.1, shadows: "#dfe8ff", lights: "#fff4e2", vignette: 0.3 },
    wind: 1,
  },
  GREY: Weather = {
    name: "Overcast",
    sun: { off: 232, el: 34, color: "#fff0d8", power: 3.4 },
    patches: patches(0.6),
    sky: { top: "#7f91a2", low: "#c9ccc6", cloud: "#c3cad0", shade: "#7b8896", clouds: 0.84 },
    ambient: { sky: "#a9b8c6", ground: "#80786a", power: 1.95 },
    air: { color: "#a9b4ba", glow: "#d6d2c2", density: 0.00026, fall: 420, start: 60 },
    grade: { contrast: 1.05, saturation: 1.02, shadows: "#e4eaf4", lights: "#fffaf0", vignette: 0.26 },
    wind: 0.7,
  };
const c0 = new THREE.Color(),
  colour = (a: THREE.ColorRepresentation, b: THREE.ColorRepresentation, t: number) => new THREE.Color(a).lerp(c0.set(b), t),
  num = (a: number, b: number, t: number) => a + (b - a) * t;
/** One look going over into another. */
export function between(a: Weather, b: Weather, t: number): Weather {
  if (t <= 0) return a;
  const mix = <T extends object>(p: T, q: T): T => Object.fromEntries(Object.entries(p).map(([k, v]) => [k, typeof v === "number" ? num(v, (q as any)[k], t) : colour(v, (q as any)[k], t)])) as T;
  return { name: t < 0.5 ? a.name : b.name, sun: mix(a.sun, b.sun), patches: mix(a.patches, b.patches), sky: mix(a.sky, b.sky), ambient: mix(a.ambient, b.ambient), air: mix(a.air, b.air), grade: mix(a.grade, b.grade), wind: num(a.wind, b.wind, t), storm: a.storm ?? b.storm };
}
const ease = (t: number) => t * t * (3 - 2 * t);
export interface Moment { hour: number; look: Weather; /** How much of the storm stands in the sky, 0 to 1. */ storm: number }
/** The light of a day, by how far through it one is (0 first light, 1 nightfall). */
export function daylight(seed: number, /** Nothing comes over it, neither a storm nor a grey spell. */ calm = false) {
  const h = (k: number) => hash2(seed % 100000, k, 401),
    // most days have a storm somewhere past noon; some a grey spell in the other half
    events: { look: Weather; hour: number; wide: number }[] = [];
  if (h(1) < 0.75 && !calm) events.push({ look: STORM, hour: 13.2 + 3.6 * h(2), wide: 1.7 });
  if (!calm && (h(3) < 0.5 || !events.length)) events.push({ look: GREY, hour: 9 + 2 * h(4), wide: 1.3 });
  const at = (hour: number): Moment => {
    let i = 0;
    while (i < HOURS.length - 2 && HOURS[i + 1][0] < hour) i++;
    const [[h0, a], [h1, b]] = [HOURS[i], HOURS[i + 1]];
    let look = between(a, b, ease(Math.min(1, Math.max(0, (hour - h0) / (h1 - h0))))),
      storm = 0;
    for (const e of events) {
      const k = ease(Math.min(1, Math.max(0, 1.6 * (1 - Math.abs(hour - e.hour) / e.wide))));
      look = between(look, e.look, k);
      if (e.look === STORM) storm = k;
    }
    return { hour, look, storm };
  };
  return {
    events,
    // (a calm one, which shows the new countries, ends at six: its last lies in a gorge, and is to be seen)
    at: (through: number) => at(5.9 + (calm ? 12 : 13.9) * Math.min(1, Math.max(0, through))),
    /** One look held still. */
    fixed: (name: string): Moment => ({ hour: 12, look: name === "storm" ? STORM : name === "grey" ? GREY : HOURS.find(([, w]) => w.name.toLowerCase() === name)![1], storm: name === "storm" ? 1 : 0 }),
  };
}
export const clock = (hour: number) => `${Math.floor(hour)}:${String(Math.floor((hour % 1) * 6) * 10).padStart(2, "0")}`;

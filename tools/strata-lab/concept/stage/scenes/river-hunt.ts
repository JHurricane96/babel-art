// A hunt at a river. Morning in a deep gorge: all of it in blue shade but for one blade of sun that falls through a gap in the
// wall onto the ford. Long-horned antelopes pour across; the last of them goes up in one great leap, and the striped cat
// springs after it out of the shade. White birds go up through the light. Everything moves slowly, as in a held breath.
// The camera is by the water, looking up the gorge (-z); the river comes down toward it.
import type { Cast, Stage, V3 } from "../stage";
import { CLIPS, EGRET, FLANK, STRIPES, beasts, cat, egret, oryx, type Now } from "../beasts";
import { cloths, grasses, type Tuft } from "../flow";
import { KINDS, tree } from "../kit";
import { fall, mist, spray, wakes, type Hit } from "../river";
import { route } from "./storm";
import { clamp, hex, lerp, mix, norm, rng, smooth, tone } from "../../models/mesh";
import { vnoise } from "../../../vista/common";

const n01 = (x: number, z: number, k: number) => vnoise(x + 5000, z + 5000, k),
  TAU = Math.PI * 2,
  gauss = (x: number, s: number) => Math.exp(-((x / s) ** 2));

// ---- The gorge.
/** The middle of the river, and half its width. */
const mid = (z: number) => -3.5 - 7 * smooth(-30, -80, z) + 6 * smooth(-85, -190, z) + 1.6 * Math.sin(z / 13),
  half = (z: number) => lerp(14, 8, smooth(-35, -80, z)) + 7 * smooth(-150, -185, z);
const FALL = -196, LEDGE: V3 = [-23.4, 17.4, -42.5];
/** How far the foot of the wall stands back from the water: the herd comes down a side valley on the right and goes up one on the left. */
const foot = (z: number, right: boolean) => (right ? 7 + 34 * gauss(z + 46, 17) + 5 * smooth(-20, 0, z) : 5 + 30 * gauss(z + 17, 11) + 6 * gauss(z + 75, 14)) + 9 * smooth(-150, -190, z);
const y = (x: number, z: number): number => {
  const c = mid(z), right = x > c, d = Math.abs(x - c) - half(z), n1 = n01(x / 23, z / 23, 3) - 0.5, n2 = n01(x / 7, z / 7, 4) - 0.5, n3 = n01(x / 2.3, z / 2.3, 5) - 0.5;
  // the bed, shallow at the ford
  let g = -0.3 - 0.5 * smooth(0, -9, d) * (1 - 0.7 * gauss(z + 14, 10)) + 0.34 * n2 + 0.16 * n3;
  if (d > -2) g = lerp(g, 0.25 + 0.075 * d + 0.35 * n2 + 0.12 * n3, smooth(-2, 1.6, d + 1.4 * n2));
  // the wall: buttresses and gullies, going up in steps
  const but = Math.abs(n01(z / 27 + (right ? 40 : 0), 7, 6) - 0.5) * 2, t = d - foot(z, right) + 13 * n1 + 5 * n2 + 0.9 * n3 - 9 * (1 - but) ** 2 + 4;
  if (t > -6) {
    const top = lerp(64, 98, n01(x / 60, z / 60, 9)) * (right ? 1.06 : 0.94), k = top / 80;
    g += k * (2.2 * smooth(-6, 0, t) + 15 * smooth(0, 3.2, t) + 3.5 * smooth(3.2, 7.5, t) + 21 * smooth(7.5, 11, t) + 4 * smooth(11, 17, t) + 27 * smooth(17, 21.5, t) + 7 * smooth(21.5, 33, t) + 12 * smooth(33, 37, t)) + 0.12 * Math.max(0, t - 40);
  }
  // a ledge for the four to stand on
  g = lerp(g, LEDGE[1], smooth(4.4, 2.6, Math.hypot((x - LEDGE[0]) * 0.8, z - LEDGE[2])));
  // the fall, and the higher valley behind it; then the mountains
  const back = -z + FALL + 7 * n1 + 3 * n2 + 0.0 * x;
  if (back > -4) g += 34 * smooth(0, 3, back) + 7 * smooth(8, 60, back);
  const r = -z;
  if (r > 420) g += smooth(420, 1500, r) * (120 + 420 * Math.max(0, 1 - Math.abs(x + 150 - 0.06 * r) / 900) * (0.55 + 0.9 * Math.abs(n01(x / 260, z / 260, 11) - 0.5) * 2) + 150 * Math.abs(n01(x / 90, z / 90, 12) - 0.5));
  return g;
};
const BEDS = ["#a9a69b", "#bcb6a6", "#93958f", "#c6bfae", "#87908f", "#b2ab9d"];

// ---- The light: a blade of sun on the ford, another up the gorge by the fall.
const SUN = { az: 104, el: 43 }, rad = Math.PI / 180,
  S: V3 = [Math.sin(SUN.az * rad) * Math.cos(SUN.el * rad), Math.sin(SUN.el * rad), -Math.cos(SUN.az * rad) * Math.cos(SUN.el * rad)],
  GATES: [number, number, number, number, number, number][] = [[-3.4, -15.5, 7.0, 8, -12, 1.8], [-30, -86, 9, 11, 10, 4], [-41.2, -46.6, 4.6, 3.6, 0, 1.3], [-4, -186, 40, 30, 0, 9], [0, -1300, 1500, 1000, 0, 60]];
/** 1 where the sun gets in. */
const lightAt = (p: V3) => {
  const q = [p[0] - (S[0] / S[1]) * p[1], p[2] - (S[2] / S[1]) * p[1]];
  return GATES.reduce((m, [x, z, a, b, turn, s]) => {
    const [c, e] = [Math.cos(turn * rad), Math.sin(turn * rad)], [u, v] = [q[0] - x, q[1] - z], d = Math.max(Math.abs(u * c + v * e) - a, Math.abs(v * c - u * e) - b);
    return Math.max(m, 1 - smooth(-s, s, d));
  }, 0);
};

// ---- When: slow, and slowest at the spring. (Seconds of the film into seconds of the world.)
const SECS = 12.2, HIGH = 3.5; // the world's second at which the leap is highest
const PACE: [number, number][] = [[0, 0.8], [3, 0.8], [4.8, 0.2], [7.2, 0.2], [8.5, 0.5], [SECS, 0.55]];
const clock = (t: number) => {
  let s = 0;
  for (let i = 0; i < PACE.length - 1; i++) {
    const [a, u] = PACE[i], [b, v] = PACE[i + 1];
    if (t <= a) break;
    const e = Math.min(t, b), w = u + ((v - u) * (e - a)) / (b - a);
    s += ((u + w) / 2) * (e - a);
  }
  return s + Math.max(0, t - SECS) * 0.5 + Math.min(0, t) * 0.5;
};

// ---- Who runs where. All of them go from the right of the picture to the left, and a little toward us.
const LEVEL = 0,
  WAY: [number, number][] = [[62, -64], [44, -52], [30, -42], [19, -33], [8, -26], [-4, -21], [-16, -18], [-28, -17], [-42, -19], [-60, -26]],
  way = route(WAY),
  floor = (x: number, z: number) => Math.max(y(x, z), LEVEL - 0.42);
const NH = 26, H = rng(21),
  EACH = Array.from({ length: NH }, (_, i) => ({ s: 58 - i * 1.05 + 3 * (H() - 0.5), r: (H() - 0.5) * 7, v: 12.4 + 0.9 * (H() - 0.5), k: H(), stride: 4.7 + 0.5 * (H() - 0.5), wob: H() * TAU, size: 0.92 + 0.16 * H() }));
const herdAt = (i: number, t: number): Now => {
  const h = EACH[i], s = h.s + h.v * t, spot = (d: number) => way(s + d, h.r + 0.7 * Math.sin((s + d) / 9 + h.wob)), [x, z] = spot(0), [ax, az] = spot(-0.7), [bx, bz] = spot(0.7), u = h.k + (h.v * t) / h.stride;
  if (s < 0.8 || s > 150) return { p: [x, 0, z], go: [-1, 0, 0], clip: 0, u: 0, gone: true };
  // (each stride is a bound)
  return { p: [x, floor(x, z) + 0.2 * Math.max(0, Math.sin((u - 0.72) * TAU)), z], go: norm([bx - ax, 0.6 * (floor(bx, bz) - floor(ax, az)), bz - az]), clip: 0, u };
};
/** The last antelope and the cat go along ways of their own; each leaves the ground at \`off\` and comes down at \`on\`. */
interface Flight { way: ReturnType<typeof route>; s0: number; v: number; stride: number; off: number; on: number; high: number; k: number; stop?: number }
const HERO: Flight = { way: route([[40, -40], [26, -29], [14, -20.5], [4, -14.6], [-3, -11.8], [-11, -10.6], [-22, -13], [-38, -19]]), s0: 0, v: 9.6, stride: 4.6, off: HIGH - 0.5, on: HIGH + 0.52, high: 1.75, k: 0.3 },
  CAT: Flight = { way: route([[42, -36], [28, -26], [16, -18.6], [6, -14.4], [-1, -12.2], [-6, -11.2], [-14, -11]]), s0: 0, v: 9.9, stride: 4.4, off: HIGH - 0.34, on: HIGH + 0.4, high: 1.0, k: 0.1, stop: 1.5 };
/** Set out so that each is at x at the leap's height. */
for (const [f, x] of [[HERO, -3.1], [CAT, 0.75]] as const) {
  let s = 0;
  while (f.way(s, 0)[0] > x) s += 0.05;
  f.s0 = s - f.v * HIGH;
}
const gone = (f: Flight, t: number) => (f.stop && t > f.on ? f.s0 + f.v * f.on + (f.v * (1 - Math.exp(-(t - f.on) * 5))) / 5 + 0.3 * (t - f.on) : f.s0 + f.v * t);
const flightAt = (f: Flight) => (_i: number, t: number): Now => {
  const s = gone(f, t), [x, z] = f.way(s, 0), [ax, az] = f.way(s - 0.6, 0), [bx, bz] = f.way(s + 0.6, 0), u = (t - f.off) / (f.on - f.off), up = u > 0 && u < 1 ? f.high * 4 * u * (1 - u) : 0,
    run = f.k + (f.s0 + f.v * t) / f.stride, base = floor(x, z);
  const go = norm([bx - ax, 0, bz - az]), p: V3 = [x, base + up, z];
  if (s < 0.5) return { p, go, clip: 0, u: 0, gone: true };
  if (f.stop && t > f.on) {
    // down into the water, up again, and on at a walk
    const since = t - f.on, dip = -0.3 * Math.sin(Math.min(1, since / 0.9) * Math.PI);
    return { p: [x, base + dip, z], go, clip: 1, u: 1, to: [2, 0.35 * since, smooth(0.05, 0.7, since)] };
  }
  // from its stride into the leap and out of it again
  const inn = smooth(-0.16, 0.06, t - f.off), out = f.stop ? 0 : smooth(-0.04, 0.2, t - f.on);
  return { p, go, clip: 0, u: run, to: [1, clamp(u), inn * (1 - out)] };
};
const heroAt = flightAt(HERO), catAt = flightAt(CAT);

// ---- Where feet strike the water. Found once, by going through the whole film.
const HITS: Hit[] = [], SOFT: { at: V3; t: number; size: number; rise: number; go: [number, number]; strength: number }[] = [];
{
  const strike = (at: (i: number, t: number) => Now, i: number, times: number[], hard: number) => {
    let was = at(i, -1.5);
    for (let t = -1.48; t < clock(SECS) + 0.3; t += 0.02) {
      const a = at(i, t);
      if (!a.gone && !was.gone && a.clip === 0 && !((a.to?.[2] ?? 0) > 0.5))
        for (const [j, k] of times.entries())
          if (Math.floor(a.u - k) !== Math.floor(was.u - k)) {
            const f = j < times.length / 2 ? -0.35 : 0.55, x = a.p[0] + a.go[0] * f, z = a.p[2] + a.go[2] * f, v = Math.hypot(a.p[0] - was.p[0], a.p[2] - was.p[2]) / 0.02;
            if (y(x, z) < LEVEL - 0.02) HITS.push({ at: [x, LEVEL, z], t, go: [a.go[0] * v, a.go[2] * v], hard: hard * (0.75 + 0.5 * ((Math.abs(x * 7.3 + z * 3.1) % 1))) });
          }
      was = a;
    }
  };
  for (let i = 0; i < NH; i++) strike(herdAt, i, [0.05, 0.46], 0.9);
  strike(heroAt, 0, [0.05, 0.46], 1.1);
  strike(catAt, 0, [0.04, 0.5], 1.25);
  const big = (f: Flight, t: number, hard: number, ahead: number, n: number, from = 0) => {
    for (let j = 0; j < n; j++) {
      const s = gone(f, t) + from + ahead * (j / Math.max(1, n - 1) - 0.3), [x, z] = f.way(s, 0.35 * (j % 2 ? 1 : -1)), [bx, bz] = f.way(s + 0.5, 0), l = Math.hypot(bx - x, bz - z);
      HITS.push({ at: [x, LEVEL, z], t: t + 0.035 * j, go: [((bx - x) / l) * f.v * 0.7, ((bz - z) / l) * f.v * 0.7], hard });
    }
  };
  big(HERO, HERO.off - 0.02, 1.7, 0.6, 2);
  big(HERO, HERO.on - 0.08, 1.3, 0.4, 2, 0.7);
  big(HERO, HERO.on, 1.8, 1.2, 3);
  big(CAT, CAT.off - 0.02, 1.5, 0.6, 2);
  big(CAT, CAT.on - 0.13, 1.7, 0.5, 2, 1.15); // its fore paws, then all of it
  big(CAT, CAT.on - 0.04, 2.3, 1.7, 5, 0.6);
  for (const h of HITS) if (h.hard > 0.8) SOFT.push({ at: [h.at[0], h.at[1] + 0.35, h.at[2]], t: h.t + 0.08, size: 1.0 * Math.sqrt(h.hard), rise: 0.5 * h.hard, go: h.go, strength: 0.34 });
}

// ---- White birds: they stand in the shallows up the river, and go up as the herd comes through.
const NB = 30, B = rng(9),
  BIRDS = Array.from({ length: NB }, (_, i) => ({ x: lerp(-15, 6, (i + B()) / 30), z: lerp(-24, -50, B()), off: 0.9 + 1.7 * B() + 0.02 * i, turn: (i * 2.399 + 0.5 * B()) % TAU, side: B() < 0.7 ? 1 : -1, beat: 2.3 + 0.5 * B(), k: B(), wide: 5 + 13 * B(), climb: 1.9 + 3.6 * B(), size: 1.35 + 0.35 * B() }));
const birdAt = (i: number, t: number): Now => {
  const b = BIRDS[i], pos = (t: number): V3 => {
    // up in a widening turn, in the blade of light
    const s = Math.max(0, t - b.off), a = b.turn + b.side * 0.62 * s, w = b.wide * (1 - Math.exp(-s * 0.55)), dx = Math.cos(a) * w - Math.cos(b.turn) * w * Math.exp(-s), dz = Math.sin(a) * w * 0.8 - Math.sin(b.turn) * w * 0.8 * Math.exp(-s);
    return [b.x + dx - 0.6 * s, Math.max(y(b.x, b.z), -0.1) + 0.75 + b.climb * (s - 0.8 * (1 - Math.exp(-s * 1.25))) + 0.1 * Math.sin(s * b.beat * TAU), b.z + dz + 0.9 * s];
  }, p = pos(t), q = pos(t + 0.06), d: V3 = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], on = smooth(-0.05, 0.12, t - b.off), v = Math.hypot(d[0], d[2]);
  const go = v < 1e-4 ? ([Math.cos(b.turn), 0, Math.sin(b.turn)] as V3) : norm([d[0], clamp(d[1], -v * 0.7, v * 0.7), d[2]]);
  return on <= 0 ? { p: [p[0], p[1] - 0.75, p[2]], go: [Math.cos(b.turn), 0, Math.sin(b.turn)], clip: 1, u: b.k } : { p, go, clip: 0, u: b.k + t * b.beat };
};

// ---- The four, high on a ledge of the left wall.
const WHO = [{ coat: "#7a2c20", cloak: "#c63a22", head: "hood", staff: 1 }, { coat: "#6a5228", cloak: "#dca02c", head: "hood", staff: 0 }, { coat: "#2c4460", cloak: "#2f6c9c", head: "bare", staff: 0 }, { coat: "#38502c", cloak: "#4c7c40", head: "hood", staff: 1 }];

const EYE: V3 = [0.6, 1.3, -1.7];
const camera = (t: number) => {
  const e = smooth(0, SECS, t), up = smooth(6.8, SECS, t);
  return { at: [EYE[0] - 1.5 * e, EYE[1] + 0.25 * e + 0.5 * up, EYE[2] - 0.8 * e] as V3, look: [EYE[0] - 2.6 - 1.6 * e, EYE[1] + 2.9 + 0.4 * up, EYE[2] - 20] as V3 };
};

const moss = hex("#5c6e48"), dry = hex("#8d8a5e"), gravel = hex("#8f8c84"), wet = hex("#5d6260"), rock = hex("#a5a196");
/** Where each of them stands. */
const stand = (i: number): V3 => [LEDGE[0] - 0.9 + 1.05 * i, LEDGE[1], LEDGE[2] + 2.0 - 0.35 * i - 0.5 * (i % 2)];
function flows(s: Cast) {
  const R = rng(4), tufts: Tuft[] = [];
  for (let i = 0; i < 90000 && tufts.length < 9000; i++) {
    const a = lerp(-0.95, 0.85, R()), r = Math.sqrt(lerp(4, 95 * 95, R() ** 1.7)), x = EYE[0] + Math.sin(a) * r, z = EYE[2] - Math.cos(a) * r, h = s.ground(x, z), e = 0.5, sx = (s.ground(x + e, z) - s.ground(x - e, z)) / (2 * e), sz = (s.ground(x, z + e) - s.ground(x, z - e)) / (2 * e);
    if (h < 0.5 || Math.hypot(sx, sz) > 0.7 || n01(x / 6, z / 6, 14) < 0.42 - 0.1 * smooth(1, 3, h)) continue;
    const c = tone(mix(moss, dry, n01(x / 5, z / 5, 15)), 0.8 + 0.4 * R());
    tufts.push({ p: [x, h, z], slope: [sx, sz], h: 0.5 * (0.6 + 0.9 * n01(x / 4, z / 4, 16)), c: c.map((v) => v ** 2.2) as V3, plume: 0.35 * Math.max(0, n01(x / 5, z / 5, 5) * 1.7 - 0.8) });
  }
  return [
    cloths(WHO.map((w, i) => { const p = stand(i); return { at: [p[0], p[1] + 1.65, p[2]] as V3, turn: -50 + 14 * i, colour: w.cloak, long: 0.95, top: 0.5, hem: 1.0, seed: 0.2 + 0.23 * i }; })),
    grasses(tufts, { blades: 12, seg: 3, wide: 0.35, seed: 1, thick: 0.014 }),
    beasts({ clips: CLIPS, make: oryx(1), tints: Array.from({ length: NH }, (_, i) => ["#ffffff", "#e6dccb", "#d2c6b4", "#f4efe6"][i % 4]), sizes: EACH.map((e) => e.size), tint: FLANK(false), at: herdAt }),
    beasts({ clips: CLIPS, make: oryx(2), tints: ["#ffffff"], sizes: [1.12], tint: FLANK(true), at: heroAt }),
    beasts({ clips: CLIPS, make: cat(2), tints: ["#ffffff"], sizes: [1.12], tint: STRIPES, at: catAt }),
    beasts({ clips: EGRET, make: egret(1), tints: Array(NB).fill("#ffffff"), sizes: BIRDS.map((b) => b.size), at: birdAt, swing: 0, thin: true, smear: 0.5 }),
    spray({ hits: HITS, each: 95, most: 26000, colour: "#bccbd2" }),
    wakes({ hits: HITS, most: 900, colour: "#b4c8cc", v: [0.25, 1.1] }),
    mist({ from: SOFT, dark: "#6d8aa4", bright: "#e6ebea", light: lightAt, life: 1.5 }),
    fall({ top: [mid(FALL) + 0, 35.5, FALL + 1], foot: [mid(FALL), 0, FALL + 5], wide: 13, along: [1, 0], strands: 26, colour: "#f4f8fb", deep: "#8fb0c4", seed: 3, out: 2.2 }),
    mist({ from: Array.from({ length: 9 }, (_, i) => ({ at: [mid(FALL) + 2.2 * (i - 4), 1.5, FALL + 8] as V3, every: 0.7, size: 6, rise: 9, strength: 0.3 })), dark: "#8fabc2", bright: "#fbf1dc", light: lightAt, life: 5 }),
  ];
}

const scene: Stage = {
  name: "A hunt at the river",
  camera: { ...camera(0), fov: 43 },
  sun: { ...SUN, color: "#ffe2b4", power: 7.2, reach: 34, centre: [-3, 0, -18], gates: { at: GATES, rest: 0 } },
  sky: { top: "#5b8fc4", low: "#dfe6e4", glow: "#fff0d0", glowPower: 0.35, clouds: 0.42, cloudColor: "#fff6e6", cloudShade: "#b7c6d6" },
  ambient: { sky: "#86a9d6", ground: "#5a6a70", power: 1.65 },
  air: { color: "#93b2cf", glow: "#f3e2c2", density: 0.0021, base: 0, fall: 130, start: 12, sky: 0.12, shafts: 0.02, spread: 0.3, skyLit: 0 },
  water: { level: LEVEL, shallow: "#5f9a92", deep: "#1d5560", ripple: 0.7, size: 250, grade: 1.7, foam: 0.95, river: { v: [0.25, 1.5], white: (x, z) => clamp(0.16 + 0.75 * smooth(0.55, 0.8, n01(x / 5, z / 7, 33)) * smooth(-70, -30, z) + 0.5 * smooth(-60, -90, z) + 0.7 * smooth(-165, -188, z)) } },
  ground: { y, far: 3200, grain: 0.7, fine: [16, 215, 0.3], beds: { colours: BEDS, thick: 5.5, from: 0.36, reach: 420, wild: true },
    colour: (x, z, h, sl) => {
      const n = n01(x / 3, z / 3, 41);
      let c = mix(gravel, wet, smooth(0.55, 0.05, h));
      c = mix(c, tone(gravel, 1.2), 0.5 * smooth(0.55, 0.8, n) * smooth(0.1, 0.4, h));
      c = mix(c, mix(moss, dry, n01(x / 9, z / 9, 42)), smooth(0.45, 1.1, h + 0.8 * (n01(x / 6, z / 6, 14) - 0.4)));
      c = mix(c, rock, smooth(0.5, 0.95, sl));
      return z < -420 ? mix(mix(hex("#7d6f6c"), hex("#62727a"), smooth(0.3, 0.7, n01(x / 120, z / 60, 43))), hex("#ccd4da"), smooth(300, 400, h + 160 * (n01(x / 70, z / 70, 44) - 0.5)) * smooth(1.5, 0.7, sl)) : c;
    } },
  bloom: 0.8,
  ao: 1,
  grade: { exposure: 1.05, saturation: 1.06, contrast: 1.12, shadows: "#e4ecff", lights: "#fff6e6", vignette: 0.3 },
  build(s) {
    const R = rng(8);
    // stones in the river and along it
    for (const [x, z, k] of [[-10.6, -6.2, 1.5], [-8.9, -5.1, 0.8], [5.4, -6.4, 1.1], [7.2, -8.6, 2.1], [6.1, -4.4, 0.6], [11.5, -17.5, 3.0], [13.6, -15.2, 1.8], [-13.5, -24.5, 2.0], [2.4, -30, 1.7], [-9, -36, 1.9]] as const) s.model("rock", Math.round(x * 7 + z * 3 + 300), { rock: "limestone", size: k * 1.5, moss: 0.35, detail: 2 }, { x, z, y: Math.max(y(x, z), -0.35), turn: R() * 360, tag: "rocks" });
    // trees where the walls have a ledge, and by the water
    for (let i = 0, made = 0; i < 9000 && made < 150; i++) {
      const x = lerp(-75, 75, R()), z = lerp(-30, -330, R()), h = y(x, z), e = 1.2, sl = Math.hypot(y(x + e, z) - y(x - e, z), y(x, z + e) - y(x, z - e)) / (2 * e);
      if (h < 3.5 || sl > 1.25 || R() > 0.45 + 0.5 * smooth(20, 40, h) || Math.hypot(x - LEDGE[0], z - LEDGE[2]) < 6) continue;
      const d = Math.hypot(x, z), kind = R() < 0.6 ? "pine" : R() < 0.6 ? "larch" : "birch";
      s.add(tree(KINDS[kind], i + 500, Math.max(40, d), { h: lerp(3.5, 8, R()) * (sl > 0.7 ? 0.7 : 1), leaf: kind === "pine" ? ["#1f3a34", "#33564a", "#4c7258"] : kind === "larch" ? ["#7a6a2c", "#a08c3c", "#bfa850"] : ["#5e7434", "#86984a"] }), { at: [x, h - 0.2, z], turn: R() * 360, shadow: false, tag: "trees" });
      made++;
    }
    // the four look down from their ledge, by a pine
    s.add(tree(KINDS.pine, 14, 30, { h: 8, leaf: ["#1f3a34", "#33564a", "#4c7258", "#6a8a60"] }), { at: [LEDGE[0] - 2.4, LEDGE[1] - 0.2, LEDGE[2] - 1.2], turn: 30, lean: [6, 8], tag: "pine" });
    WHO.forEach((w, i) => s.model("walker", 1 + i, { detail: 1, gait: "stand", cloak: 0, pack: 1, lantern: 0, scarf: 0, coat: w.coat, head: w.head, staff: w.staff }, { x: stand(i)[0], y: stand(i)[1], z: stand(i)[2], turn: -50 + 14 * i, scale: 1.15, tag: "party" }));
  },
  flows,
  film: { secs: SECS, camera, clock, wind: 0.5, blow: [-0.5, 0.86] },
};
export default scene;

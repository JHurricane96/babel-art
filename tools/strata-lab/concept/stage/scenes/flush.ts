// Birds that go up from a meadow as someone comes walking (the owner, 2026-12-24, about the live walk: "it looks like they're flying out of the ground"). One small piece of country and nothing else in it, seen as the walk sees: from 4.6 m, going on at 1.4 m a second.
// The birds are the walk's own (../../painted), told the same things it tells them; so what is mended here is mended there.
//   --view=close  among them, from a hide: how they feed, seen from 8 m; then someone comes, and they go
//   --view=near   three or four of them large, from one place: how their heads, necks and tails go
//   --view=walk-bare, close-bare  the same without grass and trees: quick to draw, to look at the birds alone
//   --view=past   those that only fly past (../../painted/life.ts): swallows, geese, starlings, a kite
//   --view=now    as it was on 2026-12-24 (only at the commit that says so)
import type { Cast, Stage, V3 } from "../stage";
import { grasses, type Live, type Tuft } from "../flow";
import { lit as stageLit } from "../stage";
import { dressed } from "../trees";
import { bush } from "../trees";
import { MODELS } from "../../models/index";
import { clamp, hex, lerp, mix, rng, smooth, tone } from "../../models/mesh";
import { vnoise } from "../../../vista/common";
import { Life, type Here } from "../../../painted/life";
import { GroundBirds } from "../../../painted/groundbirds";
import { BIOMES } from "../../../../../engine/strata/biomes";

const n01 = (x: number, z: number, k: number) => vnoise(x + 6000, z + 6000, k), TAU = Math.PI * 2, SECS = 24, PACE = 1.4, EYE_UP = 4.6;
/** The land (some metres over the sea, or the walk sends no birds up): long swells, a path worn into it, and by the path a place that is grazed short. North is -z; we go north. */
const path = (z: number) => 2.2 * Math.sin(z / 17 + 0.6) + 5 * Math.sin(z / 61) - 1.2, BARE = { x: 6.5, z: -21, rx: 8.5, rz: 6 }, NEXT = { x: 3.5, z: -49, rx: 11, rz: 6.5 };
const y = (x: number, z: number) => { const r = Math.hypot(x, z); return 6 + 3.2 * (n01(x / 60, z / 60, 21) - 0.5) + 0.7 * (n01(x / 17, z / 17, 22) - 0.5) + 0.12 * (n01(x / 3, z / 3, 23) - 0.5) - 0.16 * smooth(1.5, 0.5, Math.abs(x - path(z))) + smooth(170, 700, r) * (14 + 60 * n01(x / 240, z / 240, 24)) + smooth(700, 2000, r) * 190 * n01(x / 900 + 3, z / 900, 25) ** 1.6; };
/** How open the ground is (1: bare or grazed; 0: deep grass). */
const open = (x: number, z: number) => Math.max(...[BARE, NEXT].map((q) => smooth(1.35, 0.75, Math.hypot((x - q.x) / q.rx, (z - q.z) / q.rz) + 0.5 * (n01(x / 3, z / 3, 26) - 0.5))), smooth(1.9, 0.9, Math.abs(x - path(z)) + 0.8 * (n01(x / 2, z / 2, 27) - 0.5)));
const G = [hex("#6f8f3e"), hex("#93a94c"), hex("#b9b45e"), hex("#55753a")], EARTH = hex("#a98a62"), SHORT = hex("#8da257");
const hue = (x: number, z: number): V3 => { const a = n01(x / 22, z / 22, 28), b = n01(x / 6, z / 6, 29); return mix(mix(mix(G[0], G[1], smooth(0.3, 0.7, a)), G[2], 0.7 * smooth(0.55, 0.8, b)), G[3], 0.7 * smooth(0.6, 0.85, n01(x / 13 + 50, z / 13, 30))); };
const walk = (t: number): V3 => { const z = 13 - PACE * t, x = path(z); return [x, y(x, z) + EYE_UP, z]; };
const camera = (t: number) => { const at = walk(t), yaw = 0.09 * Math.sin(t * 0.21 + 0.4) + 0.06; return { at, look: [at[0] + 20 * Math.sin(yaw), at[1] - 2.3, at[2] - 20 * Math.cos(yaw)] as V3 }; };
const TREES: [string, number, number, number, number][] = [["oak", 3, 25, -52, 14], ["birch", 5, -21, -44, 11], ["oak", 8, -58, -118, 17], ["poplar", 4, 74, -150, 20], ["oak", 11, 96, -168, 15], ["birch", 9, -18, -165, 13]];
/** What the walk tells its birds (there z grows to the north, and heights are the land's). */
const here = (t: number): Here => { const p = walk(t), c = camera(t); return { now: t, x: p[0], z: -p[2], yaw: Math.atan2(c.look[0] - p[0], -(c.look[2] - p[2])), going: PACE, way: 0, biome: MEADOW, hour: 9.5, origin: { x: 0, z: 0 }, height: (x, z) => y(x, -z), crowns: (x, z, r) => TREES.reduce((m, [, , tx, tz, th]) => (Math.hypot(tx - x, tz + z) < r + 0.42 * th ? Math.max(m, y(tx, tz) + th) : m), 0), open: (x, z) => open(x, -z) }; };
const MEADOW = Math.max(0, BIOMES.findIndex((b) => /meadow|pasture|downs/i.test(b.name)));

/** The walk's birds, stepped as the walk steps them, 30 times a second from some while before; a film may ask for any moment. */
function birds(sends: { t: number; n: number; habit?: "stream" | "skein" | "circle"; which?: string }[]): Live {
  const life = new Life(stageLit); let at = 1e9;
  const back = () => { life.clear(-6); (life as unknown as { next: Record<string, number> }).next = { stream: 1e9, skein: 1e9, circle: 1e9, flush: 1e9 }; at = -6; };
  return { meshes: life.flocks.map((f) => f.mesh), tick(t) { if (t < at - 1e-6 || at > 1e8) back(); while (at < t - 1e-6) { const was = at; at = Math.min(t, at + 1 / 30); for (const q of sends) if (was < q.t && at >= q.t) { (life as unknown as { n: number }).n = q.n; const h = q.habit ?? "flush"; life.come(h, { ...here(at), hour: 8 }, q.which); (life as unknown as { next: Record<string, number> }).next[h] = 1e9; } life.step(here(at)); } } };
}

/** The new ones: they come over from the left and settle on the first open place before the film is two seconds old; the rest they do by themselves. */
function grounded(close = false): Live {
  const flock = new GroundBirds(7, stageLit); let at = 1e9;
  return { meshes: [flock.mesh], tick(t) { if (t < at - 1e-6 || at > 1e8) { flock.clear(); at = -9; const h = here(at); (flock as unknown as { last: number }).last = 0; flock.come(h, "lapwing", 13, { x: BARE.x, z: -BARE.z }, { x: -62, z: 58 }, -8); } while (at < t - 1e-6) { at = Math.min(t, at + 1 / 30); flock.step(close ? { ...here(0), now: at, x: BARE.x - 4, z: -BARE.z - (at < 9 ? 60 : 12) } : here(at)); } } };
}
/** Three or four of them, large: to see how they move. */
const near = (_: number) => { const at: V3 = [BARE.x - 5.5, y(BARE.x - 5.5, BARE.z + 6.5) + 1.3, BARE.z + 6.5]; return { at, look: [BARE.x - 2.4, y(BARE.x, BARE.z) + 0.35, BARE.z] as V3 }; };
const hide = (t: number) => { const at: V3 = [BARE.x - 3.2 + 0.03 * t, y(BARE.x - 3.2, BARE.z + 8.6) + 1.7, BARE.z + 8.6]; return { at, look: [BARE.x - 0.2 - 8.5 * smooth(9.9, 12.1, t), y(BARE.x, BARE.z) + 0.55 + 3.1 * smooth(9.5, 11.7, t), BARE.z - 3 * smooth(10.5, 12.3, t)] as V3 }; }; // (then it turns with them)

const scene = (asked: string): Stage => {
  const bare = asked.endsWith("-bare"), view = asked.replace("-bare", "");
  const start = camera(0);
  return {
    name: "Birds that go up",
    camera: view === "near" ? { ...near(4), fov: 24 } : view === "close" ? { ...hide(4), fov: 34 } : { ...camera(2), fov: 45 },
    sun: { az: -62, el: 27, color: "#ffe2b4", power: 6.2, reach: 62, centre: [0, 0, -22] },
    sky: { top: "#4f86cf", low: "#dfe6e2", glow: "#ffe9c4", glowPower: 0.45, clouds: 0.42, cloudColor: "#fffaf0", cloudShade: "#b3bfd6" },
    ambient: { sky: "#a9c2ee", ground: "#8f9a5e", power: 1.9 },
    air: { color: "#c9d8e6", glow: "#ffe9c8", density: 0.0009, base: 0, fall: 120, start: 40, sky: 0.05 },
    ground: { y, far: 3200, sheen: 0.55, grain: 0.7, fine: [120, 700, 4], wide: view === "close" || view === "near" ? 0.9 : 0.2,
      colour: (x, z, h) => { const c = hue(x, z), o = Math.hypot(x, z) < 90 ? open(x, z) : 0, far = smooth(300, 1500, Math.hypot(x, z)), e = mix(tone(SHORT, 0.85 + 0.3 * n01(x / 1.7, z / 1.7, 31)), EARTH, smooth(0.42, 0.68, n01(x / 2.4, z / 2.4, 32) + 0.35 * smooth(1.1, 0.4, Math.abs(x - path(z))))); return mix(mix(tone(c, 0.86 + 0.28 * n01(x / 3, z / 3, 33)), e, o), mix(hex("#5f7d4a"), hex("#7f93a0"), smooth(30, 160, h)), far); } },
    grade: { exposure: 1, saturation: 1.1, contrast: 1.05, shadows: "#e6ecfa", lights: "#fff8e8", vignette: 0.22 }, bloom: 0.7,
    build(s) { if (!bare) country(s); },
    flows(s) { return [...(bare ? [] : meadow(s, view)), view === "past" ? birds([{ t: 0, n: 2, habit: "stream", which: "swallow" }, { t: 0.1, n: 5, habit: "skein", which: "goose" }, { t: 5, n: 6, habit: "stream", which: "starling" }, { t: 0.2, n: 7, habit: "circle", which: "kite" }]) : view === "now" ? birds([{ t: 2.2, n: 4 }, { t: 8, n: 9 }]) : grounded(view === "close" || view === "near")]; },
    film: { secs: view === "now" ? 13 : view === "past" ? 12 : view === "close" ? 14 : SECS, camera: view === "near" ? near : view === "close" ? hide : camera, wind: 0.45, blow: [0.9, 0.3] },
  };
  void start;
};
function meadow(s: Cast, view: string): Live[] {
  const R = rng(4), long: Tuft[] = [], short: Tuft[] = [], bloom: Tuft[] = [], put = (l: Tuft[], x: number, z: number, h: number, c: V3) => l.push({ p: [x, s.ground(x, z), z], slope: [0, 0], h, c: c.map((v) => v ** 2.2) as V3, plume: 0 });
  for (let i = 0; i < 260000 && long.length < 33000; i++) {
    const u = R() ** 0.62, z = 10 - 78 * u, x = path(z) + (R() - 0.5) * (24 + 84 * u), o = open(x, z), c = tone(hue(x, z), 0.8 + 0.5 * R()); if (R() < 0.35 && u > 0.6) continue;
    if (view === "close" && Math.hypot(x - hide(0).at[0], z - hide(0).at[2]) < 3.4) continue;
    if (o > 0.55) { if (short.length < 5200 && n01(x / 2.4, z / 2.4, 32) < 0.6 && Math.abs(x - path(z)) > 0.7) put(short, x, z, 0.07 + 0.08 * R(), tone(mix(c, SHORT, 0.6), 1.05)); continue; }
    const h = (0.34 + 0.34 * n01(x / 5, z / 5, 34)) * (1 - 0.6 * smooth(0.1, 0.55, o)); put(long, x, z, h, c);
    if (n01(x / 5, z / 5, 35) > 0.6 && R() < 0.1) put(bloom, x, z, h * 1.15, hex(["#f1ead6", "#e9c84e", "#c8b6e4"][Math.floor(n01(x / 14, z / 14, 36) * 2.99)]));
  }
  return [grasses(long, { blades: 8, seg: 3, wide: 0.3, seed: 1, thick: 0.02, shadow: false }), grasses(short, { blades: 7, seg: 2, wide: 0.2, seed: 2, thick: 0.02, shadow: false }), grasses(bloom, { blades: 5, seg: 3, wide: 0.2, seed: 3, thick: 0.045, shadow: false })];
}
function country(s: Cast) {
  const tree = (kind: string, seed: number, x: number, z: number, h: number) => { const d = Math.hypot(x, z), parts = [MODELS[`painted-${kind}`](seed, { h, detail: d < 90 ? 2 : 1 })].flat(); for (const m of d < 120 ? dressed(parts, { seed: seed + 1, dist: d, full: 1.25 }) : parts) s.add(m, { at: [x, y(x, z) - 0.2, z], tree: { moss: 0.4 }, tag: "trees", shadow: d < 140 }); };
  for (const q of TREES) tree(...q);
  const R = rng(9); for (let i = 0; i < 34; i++) { const u = i / 34, x = -90 + 200 * u, z = -128 - 26 * Math.sin(u * 5) - 8 * R(); for (const m of bush(i + 3, 3 + 2.6 * R(), [["#44602f", "#5f7f3c", "#8aa04e"], ["#54682f", "#7d8c40", "#b0a854"]][i % 2], 130)) s.add(m, { at: [x, y(x, z) - 0.3, z], turn: 360 * R(), tag: "hedge", shadow: false }); }
  for (const [x, z, k] of [[BARE.x + 6.6, BARE.z - 3.2, 0.9], [BARE.x + 8.2, BARE.z - 2.2, 0.5], [-7.5, -8, 0.55]]) for (const q of [MODELS["painted-boulder-granite"](Math.round(x * 7 + 80), { detail: 2 })].flat()) s.add(q, { at: [x, y(x, z) - 0.15 * k, z], scale: k, turn: 40 * x, tag: "rocks" });
}
void clamp, void TAU, void lerp;
export default scene;

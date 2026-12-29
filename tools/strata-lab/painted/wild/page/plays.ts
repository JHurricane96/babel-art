// What there is to see on the plain stage: the scenes, and each animal's movements one after another.
import { Body, type Is } from "../body";
import { BUILDS, SIZE } from "../builds";
import type { Place, Planned, Played } from "../kinds";
import { SCENES } from "../scenes";
import type { Look, Shown } from "./stage";
export interface Play { /** Its name in the page's address. */ id: string; name: string; group: string; look: Look; /** What it is called just now (for one that shows several things). */ says?(t: number): string; make(seed: number): Playing }
export interface Playing { shown: Shown[]; live(t: number): void; about?(t: number): { x: number; z: number; r: number }; marks?: Played["marks"]; says?(t: number): string; long: number }
const flat: Place = { height: () => 0, deep: () => 0, free: () => true, road: () => 200 };
const shownOf = (a: { kind: string; size: number; at: Shown["at"] }): Shown => ({ kind: a.kind, build: BUILDS[a.kind], size: a.size, at: a.at });
/** A scene of the world, on the plain stage: it waits a little, then begins. */
const scene = (id: string, name: string, title: string, look: Look, cast: Planned["cast"], ends: string, wait = 2): Play => ({ id, name: title, group: "Scenes", look, make: (seed) => { const S = SCENES[name], s = S.make({ scene: name, size: S.size, s: 0, x: 0, z: 0, face: 0.4, side: 1, cast, ends, seed, seen: [0, 0], worth: 1 }, flat, 0) as Played & { about?(t: number): { x: number; z: number; r: number }; says?(t: number): string }; return { shown: s.animals.map(shownOf), live: (t) => { if (t > wait) s.begin(t); s.live(t); }, about: s.about?.bind(s), says: s.says?.bind(s), marks: s.marks?.bind(s), long: S.long[1] + wait }; } });
/** One after another: how long each (s), what it is called, what is told to the body. */
type Turn = [secs: number, says: string, tell: (b: Body, t: number, first: boolean) => void];
const goes = (v: (b: Body) => number, is: Is = "goes", turn = 0) => (b: Body, _t: number, first: boolean) => { if (first) (b.is = is), (b.eyes = undefined), b.rest(false); b.go(v(b), b.yaw + turn); };
const MOVES: Turn[] = [
  [3, "Walk", goes((b) => b.walks)], [3, "Trot", goes((b) => Math.min(b.runs * 0.55, b.walks * 2.6))], [4, "Gallop", goes((b) => b.runs)], [3, "Turn at a gallop", goes((b) => b.runs * 0.95, "goes", 0.5)], [2.4, "Leap", (b, t, first) => { if (first) (b.is = "goes"), b.go(b.runs * 0.85, b.yaw); if (t > 0.5 && t < 0.52) b.leap(5, 0.42); }], [2.6, "Stop", goes(() => 0)], [3, "Look about", (b, t, first) => { if (first) b.is = "looks"; b.go(0); b.eyes = { x: b.x + 9 * Math.sin(b.yaw + (t < 1.5 ? 1 : -0.9)), z: b.z + 9 * Math.cos(b.yaw + (t < 1.5 ? 1 : -0.9)) }; }], [4, "Turn on the spot", goes(() => 0, "goes", 0.35)], [5, "Feed", (b, t, first) => { if (first) (b.is = b.kind === "wolf" ? "sniffs" : "grazes"), (b.eyes = undefined); b.go(t > 2 && t < 3.2 ? 0.5 : 0, b.yaw); }], [6.5, "Lie down and get up", (b, t, first) => { if (first) b.is = "goes"; b.go(0, b.yaw); b.rest(t < 3.8); }],
], WOLF: Turn[] = [[4, "Stalk", goes((b) => b.walks * 0.8, "stalks")], [4, "Howl", goes(() => 0, "howls")]], BULL: Turn[] = [[3, "Charge", goes((b) => b.runs * 1.05, "charges")]];
const moves = (kind: string, title: string, look: Look): Play => ({ id: kind, name: title, group: "Movements", look, make: () => {
  const list = [...MOVES.slice(0, -1), ...(kind === "wolf" ? WOLF : kind === "muskox" || kind === "caribou" ? BULL : []), MOVES[MOVES.length - 1]], b = new Body(kind, BUILDS[kind], SIZE[kind] ?? 1.3, 0, 0, Math.PI / 2, () => 0, 3), long = list.reduce((s, q) => s + q[0], 0), which = (t: number): [number, number] => { let u = Math.max(0, t) % long; for (let i = 0; i < list.length; i++) { if (u < list[i][0]) return [i, u]; u -= list[i][0]; } return [0, 0]; }; b.start(); let was = -1;
  return { shown: [shownOf({ kind, size: b.size, at: (t) => b.at(t - 0.05) })], live: (t) => { while (b.t < t) { const [i, u] = which(b.t); list[i][2](b, u, i !== was); was = i; b.step(); } }, about: () => ({ ...b.mid, r: 2.1 * b.four.rig.leg * b.size + 0.6 }), says: (t) => list[which(t)[0]][1], long };
} });
export const PLAYS: Play[] = [
  scene("hunt-missed", "hunt", "Wolves hunt caribou: it gets away", "snow", [["caribou", 13], ["wolf", 5]], "missed"), scene("hunt-caught", "hunt", "Wolves hunt caribou: they catch one", "snow", [["caribou", 12], ["wolf", 5]], "caught"),
  scene("ring", "ring", "Musk oxen close a ring around their young", "snow", [["muskox", 9], ["muskox-calf", 3], ["wolf", 5]], ""),
  scene("rivals-stag", "rivals", "Two stags", "grass", [["stag", 2], ["hind", 5]], "first won"), scene("rivals-muskox", "rivals", "Two musk oxen", "snow", [["muskox", 5]], ""), scene("rivals-ibex", "rivals", "Two ibex", "grass", [["ibex", 6]], ""), scene("rivals-horse", "rivals", "Two stallions", "grass", [["horse-black", 1], ["horse-bay", 4]], ""), scene("rivals-bison", "rivals", "Two bison", "grass", [["bison", 5]], ""), scene("rivals-caribou", "rivals", "Two caribou", "snow", [["caribou", 6]], ""),
  moves("wolf", "Wolf", "snow"), moves("caribou", "Caribou", "snow"), moves("muskox", "Musk ox", "snow"), moves("horse-bay", "Horse", "grass"), moves("ibex", "Ibex", "grass"), moves("elephant", "Elephant", "sand"), moves("bear", "Bear", "grass"), moves("giraffe", "Giraffe", "sand"), moves("camel", "Camel", "sand"),
];
/** The one of that number, ready to be asked for a moment: for films and looks. */
export const played = (i: number, seed = 1) => PLAYS[i].make(seed);

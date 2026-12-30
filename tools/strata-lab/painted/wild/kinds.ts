// What the parts of the animals' lives agree on (docs/strata-animals.md): the day they live through (day.ts), what of it will be seen from the road (scout.ts), the scenes that are played (scenes/), and the stage that
// plays them where we walk (stage.ts). Types only. Whoever needs something else here says so to the others first.
// Two clocks: `hour` is the day's, and goes by the place on the road (at 17.6 km it is 10:50 whatever the pace); `now` and `t` are seconds, as everywhere on the page. Metres of the world: x east, z north. `s`: metres along the day's road.
import type { Run } from "./stage";
import type { Moment } from "../herd";

/** What a group is about at an hour of its day. */
export type Doing = "graze" | "rest" | "drink" | "bathe" | "trek" | "watch" | "hunt" | "feed" | "flee" | "court" | "fight" | "shelter";
/** Those of one kind, or of several that go together, who live through the day as one. */
export interface Group {
  id: number;
  /** As `Herds` names them (herds.ts, `BY`): kind and how many. */
  of: [kind: string, n: number][];
  /** Where they are at which hour, what they do, and how hungry, thirsty, hot, tired and afraid they are (0 to 1); straight on between two. Sorted by hour. */
  track: { hour: number; x: number; z: number; doing: Doing; needs: [food: number, water: number, heat: number, rest: number, fear: number] }[];
}
/** Something that came about between two groups, or within one, on that day. */
export interface Meeting {
  hour: number;
  x: number;
  z: number;
  who: number[];
  /** "hunt", "rivals", "waterhole", "crossing", "ring"... : what kind of scene could show it. */
  what: string;
  /** How it ended, in that day's own reckoning: "missed", "caught", "driven off", "first won"... */
  ends: string;
}
/** Weather that is a cause as hunger is: from hour to hour, where along the road. */
export interface Weather { from: number; to: number; s: [number, number]; is: "rain" | "storm" | "mist" | "heat" | "wind" | "snow" }
export interface Life { day: number; groups: Group[]; meets: Meeting[]; weather: Weather[] }

/** How large a scene is: by how much time and room it takes, and how far off it is seen. */
export type Size = "small" | "middle" | "great";
/** A scene that will be seen from the road: chosen by the scout out of what came about, and put where it is seen best. It lies in the day's file, sorted by `s`; at most 60 KB a day. */
export interface Planned {
  scene: string;
  size: Size;
  /** Beside which metre of the road its middle lies, where that is in the world, and which way it goes (radians, from north toward east); to which side of the road (1: right). */
  s: number;
  x: number;
  z: number;
  face: number;
  side: 1 | -1;
  cast: [kind: string, n: number][];
  ends: string;
  seed: number;
  /** From which metre of the road to which it can be seen, nothing standing in between. */
  seen: [from: number, to: number];
  /** So far from the road it is at its best moment (m), if that has been tried (stage.ts); else as far as its middle. */
  off?: number;
  /** From which metre of the road it is seen best, if it has been gone through beforehand. */
  on?: number;
  /** Where that is then, if it has been tried: no bushes stand on the way there, nor before it. */
  spot?: [x: number, z: number];
  /** It runs toward us, not the way we go. */
  toward?: boolean;
  /** So long they lived before it began when it was gone through beforehand (s): the same in earnest, or they stand elsewhere by then. */
  lived?: number;
  /** Where they ran then, in squares of six metres (`square`): nobody else is to stand there. */
  runs?: Set<number>;
  /** What it was told of the road and of us then (stage.ts, `known`). */
  again?: () => Run;
  /** It was put there before it could be gone through, or gone through again from where it would be seen better (m of our way): that is done while they stand there (stage.ts, `finer`). */
  better?: [from?: number];
  /** How much it is worth looking at (0 to 1): the camera and the three go by it. */
  worth: number;
  /** The three stop and watch, at a pace at which they can. */
  stop?: boolean;
}

/** What a scene asks of the place. */
export interface Place {
  height: (x: number, z: number) => number;
  /** How deep water stands there (m; 0: none). */
  deep: (x: number, z: number) => number;
  /** Nothing stands there within so many metres: no tree, rock, house, road. */
  free: (x: number, z: number, r: number) => boolean;
  /** Metres to the day's road. */
  road: (x: number, z: number) => number;
  /** May we, or the three who walk before us, be within `r` metres of that place at that moment? Whoever crosses the road asks before. (On the page only: the scout does not know when we come.) */
  ours?: (x: number, z: number, r: number, t: number) => boolean;
  /** How a kind goes (its stride in metres, before its size, and how long that takes), how large the page has it, and how far before its middle its nose is. (On the page only.) */
  gaits?: (kind: string) => { walk: { stride: number; seconds: number }; run: { stride: number; seconds: number }; size: number; front: number };
}
export interface Actor {
  kind: string;
  size: number;
  /** Where it is, which way it goes and how its body is, at any moment of the last half minute and a little after now. */
  at(t: number): Moment;
  /** Where it will be when it is done with what it is at (for whoever plans round it). */
  end: { x: number; z: number };
  /** Whether it may be seen just now: while it is not, its bones are not worked out. */
  see?(on: boolean): void;
}
/** A scene as it is played. It is what `Company` is to herds.ts, with a few things more. */
export interface Played {
  animals: Actor[];
  home: { x: number; z: number };
  live(now: number): void;
  /** Before anybody sees it, it has still something to go through (they lie down, they take their places): so many ms of that now; true when it is ready. Whoever does not ask gets all of it at once with the first `live` or `at`. */
  readies?(ms: number): boolean;
  /** Its first part goes on (they graze, they eye each other) until this is said: we have come near enough for the rest of it. */
  begin(now: number): void;
  /** How far on it is: 0 before `begin`, 1 when it is over and they only live on. */
  done(now: number): number;
  /** We are gone, or it is no longer wanted: they go off as they would, and are out of the way by the moment that comes back. Never at once. */
  leave(now: number): number;
  /** Where to look just now, and how much room that takes (m): those it is about. */
  about?(): { x: number; z: number; r: number; /** So high over the ground (m; nothing: on it). */ y?: number };
  /** Dust, water, snow thrown up; what lies there afterwards: where, what, how much (0 to 1). */
  marks?(now: number): { is: "dust" | "splash" | "snow" | "carcass" | "tracks"; x: number; z: number; r: number; much: number; /** So high over the ground (m), if not on it: water or dust thrown over a back, that comes down from there. */ up?: number }[];
}
export interface Scene {
  name: string;
  size: Size;
  /** Who can play it: kinds and from how many to how many. */
  cast: [kind: string, least: number, most: number][][];
  /** How much level, open room it takes round its middle (m), and which way it is best seen from (radians from its `face`; undefined: any). */
  room: number;
  from?: number;
  /** What of the scout's it plays (ways.ts, `DOES`), if that has another name than its own. */
  as?: string;
  /** Its animals go by the clips of beasts.ts; else they hang on the skeleton (rig.ts), and the card has them as `wolf+`. */
  clips?: boolean;
  /** Birds by their clips, and beside them others that hang on the skeleton. */
  mixed?: boolean;
  /** How far along its `face` it has gone by its best moment (m): it is put so much before the place, and goes the way we go. `either`: or so much beyond it, and comes toward us: whichever is seen better when it is gone through beforehand. */
  either?: boolean;
  /** (see `either`) */
  goes?: number | ((cast: [string, number][]) => number);
  /** Its middle lies no nearer to the road than that (m). */
  near?: number | ((cast: [kind: string, n: number][]) => number);
  /** From `begin` to its end (s): the shortest and longest; and when its best moment comes. */
  long: [number, number];
  best: number;
  /** Is the place good for it? 0: no; 1: as good as can be. */
  needs(p: Planned, g: Place): number;
  make(p: Planned, g: Place, now: number): Played;
}

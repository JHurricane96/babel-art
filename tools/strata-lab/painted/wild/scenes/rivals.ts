// Two of a kind measure themselves against each other, each kind in its own way (`HOW`): stags walk side by side and lock antlers, musk oxen and bison run at each other, ibex rise on their hind legs and come down brow on brow, horses rear and strike, giraffes swing their necks. The others of the herd graze on, or look. At last one gives way and is chased off a few lengths; the other stands there, head high.
// Nothing of it is fixed: how often they meet, who pushes whom how far, and who gives up comes from the strength of the two and the seed.
import { clamp } from "../../motion/steer/gaits";
import type { Body } from "../body";
import { BUILDS, SIZE } from "../builds";
import type { Place, Planned, Scene } from "../kinds";
import { type Mind, type P2, Scene0, near, sm } from "../pack";
type Way = "lock" | "run" | "rear" | "strike" | "necks";
/** How a kind does it; from how far they come at each other (m); how often, at least and at most; how far apart their shoulders are when their brows meet (m of their own size, from one to the other). */
const HOW: Record<string, { way: Way; from: number; often: [number, number]; gap: number; walk?: boolean; /** How long they stay up (s). */ hold?: number; /** How far apart their hips are while they are up (m of their own size, beside what their bodies lean). */ up?: number }> = {
  stag: { way: "lock", from: 3, often: [2, 3], gap: 2.05, walk: true }, caribou: { way: "lock", from: 3, often: [2, 4], gap: 2.0 }, oryx: { way: "lock", from: 3, often: [2, 4], gap: 1.9 }, gazelle: { way: "lock", from: 2.5, often: [2, 4], gap: 1.5 }, pronghorn: { way: "lock", from: 2.5, often: [2, 3], gap: 1.6 }, wildebeest: { way: "lock", from: 3, often: [2, 3], gap: 1.9 },
  bison: { way: "run", from: 8, often: [2, 3], gap: 2.15 }, muskox: { way: "run", from: 15, often: [2, 4], gap: 1.76 }, buffalo: { way: "run", from: 7, often: [2, 3], gap: 2.1 },
  ibex: { way: "rear", from: 3.2, often: [3, 5], gap: 1.5 }, bighorn: { way: "run", from: 11, often: [2, 4], gap: 1.6 }, goat: { way: "rear", from: 2.6, often: [3, 4], gap: 1.35 },
  "horse-bay": { way: "strike", from: 2.2, often: [2, 4], gap: 1.9 }, "horse-dun": { way: "strike", from: 2.2, often: [2, 4], gap: 1.9 }, "horse-black": { way: "strike", from: 2.2, often: [2, 4], gap: 1.9 }, "horse-grey": { way: "strike", from: 2.2, often: [2, 4], gap: 1.9 }, zebra: { way: "strike", from: 2, often: [2, 4], gap: 1.7 },
  bear: { way: "strike", from: 1.3, often: [2, 3], gap: 0.98, hold: 2.4, up: 0.35 }, "bear-white": { way: "strike", from: 1.3, often: [2, 4], gap: 1.05, hold: 2.4, up: 0.35 }, "bear-white-cub": { way: "strike", from: 1.2, often: [3, 5], gap: 0.9, hold: 1.7, up: 0.3 },
  moose: { way: "lock", from: 3, often: [2, 3], gap: 2.2, walk: true }, yak: { way: "run", from: 7, often: [2, 3], gap: 2 }, rhino: { way: "run", from: 6, often: [2, 3], gap: 2.3 }, warthog: { way: "run", from: 5, often: [2, 4], gap: 1.15 }, hippo: { way: "run", from: 4, often: [2, 3], gap: 2 },
  panda: { way: "strike", from: 1, often: [2, 4], gap: 0.95, hold: 2, up: 0.32 }, hare: { way: "strike", from: 0.4, often: [3, 6], gap: 0.36, hold: 1.1, up: 0.13 }, fox: { way: "strike", from: 0.5, often: [2, 3], gap: 0.6, hold: 0.8, up: 0.2 }, boar: { way: "run", from: 4, often: [2, 4], gap: 1.3 }, marmot: { way: "strike", from: 0.5, often: [3, 6], gap: 0.42, hold: 1.4, up: 0.12 }, "prairie-dog": { way: "strike", from: 0.4, often: [3, 5], gap: 0.32, hold: 1.2, up: 0.1 },
  elephant: { way: "lock", from: 4, often: [2, 3], gap: 3.3 }, camel: { way: "lock", from: 2.5, often: [2, 4], gap: 2.5 },
  giraffe: { way: "necks", from: 2.2, often: [4, 7], gap: 1.2 },
};
(HOW["brown-hare"] = HOW.hare), (HOW["red-fox"] = HOW.fox), (HOW["wild-boar"] = HOW.boar);
const FEMALE = /hind|ewe|calf|cow|hen/;
type Part = "wait" | "meet" | "beside" | "face" | "apart" | "come" | "push" | "rest" | "chase" | "after";
class Rivals extends Scene0 {
  long: number; two: [Body, Body]; others: { b: Body; home: P2; next: number; way: number }[] = []; private how; private part1: Part = "wait"; private since = 0; private round = 0; private rounds: number; private strong: [number, number]; private loser = -1; private touched = false; private mid: P2; private axis: number; private back = 1; private gave = -1; private swings: [number, number] = [0, 0]; private bout = 2.5;
  constructor(p: Planned, g: Place) {
    super(p, g); const R = this.R, males = p.cast.filter((c) => HOW[c[0]] && !FEMALE.test(c[0])), kind = males[0]?.[0] ?? "stag", other = males[1]?.[0] ?? kind; this.how = HOW[kind]; this.throws = /muskox|caribou/.test(kind) ? "snow" : "dust"; const [a, z] = this.how.often; this.rounds = a + Math.floor(R() * (z - a + 1)); this.axis = p.face; this.mid = [p.x, p.z];
    const s = SIZE[kind] ?? 1.3, far = this.how.from * 0.5 + 6; this.two = [0, 1].map((i) => { const b = this.add(i ? other : kind, BUILDS[i ? other : kind], s * (0.98 + 0.08 * R()), this.spot((i ? 1 : -1) * far, (i ? 1 : -1) * 2.5), this.axis + (i ? Math.PI : 0) + (i ? 0.5 : -0.4)); b.four.able = { push: 5, brake: 8, lean: 0.9 }; b.four.eager = 0.7; return b; }) as [Body, Body];
    this.strong = [0.5 + 0.5 * R(), 0.5 + 0.5 * R()]; if (p.ends === "first won") this.strong = [1, 0.7]; if (p.ends === "second won") this.strong = [0.7, 1];
    // the rest of the herd, off to one side or round about, never in the way
    const rest = p.cast.flatMap(([k, n]) => Array<string>(n).fill(k)); let used = 0; for (const k of rest) { if (k === kind || k === other) if (used++ < 2) continue; let at: P2 = [0, 0]; for (let q = 0; q < 50; q++) { const u = R() * 6.283, d = 9 + 9 * R(); at = this.spot(Math.cos(u) * d * 1.15, Math.sin(u) * d); if (Math.abs(this.from(...at)[1]) > 6 && this.others.every((o) => Math.hypot(o.home[0] - at[0], o.home[1] - at[1]) > 4 - q * 0.04)) break; } const b = this.add(k, BUILDS[k], (SIZE[k] ?? 1.3) * (0.9 + 0.12 * R()), at, R() * 6.283); b.is = "grazes"; this.others.push({ b, home: at, next: R() * 6, way: 9 }); }
    this.long = 16 + this.rounds * (this.how.way === "run" ? 8 : 5.5) + (this.how.walk ? 7 : 0);
  }
  story() { return `${this.how.way}, ${this.round} of ${this.rounds} rounds, ${this.loser < 0 ? "nobody" : this.loser ? "the second" : "the first"} gave way at ${this.gave.toFixed(1)}`; }
  about() { const [a, b] = this.two, d = Math.hypot(a.x - b.x, a.z - b.z); return { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, r: clamp(d * 0.6 + 2.2 * a.four.rig.leg * a.size, 3.5, 15) }; }
  says() { const w = this.how.way, k = this.part1; return k === "wait" || k === "meet" ? "They eye each other" : k === "beside" ? "Side by side, to see who is the larger" : k === "push" ? (w === "lock" ? "Antlers locked" : w === "run" ? "Brow against brow" : w === "strike" ? "Up, and strike" : w === "necks" ? "Neck against neck" : "Down, brow on brow") : k === "apart" ? "They step back" : k === "chase" ? "One gives way" : k === "after" ? "The other has won" : w === "run" ? "They run at each other" : w === "rear" ? "They rise" : "They come together"; }
  private to(k: Part) { this.part1 = k; this.since = 0; this.touched = false; }
  step(dt: number) {
    const { b: t, R, how: H } = this, [a, b] = this.two; this.since += dt; const u = this.since, dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 1, ab = Math.atan2(dx, dz), ba = ab + Math.PI, gap = (H.gap * (a.size + b.size)) / 2;
    if (t >= (H.walk ? 0 : 1.6) && this.part1 === "wait") this.to("meet");
    const face = (v: number, limit = 0.5) => { for (const [q, w] of [[a, ab], [b, ba]] as const) q.go(Math.abs(near(q.yaw, w)) < limit ? v : Math.min(v, 0.4), w); };
    const both = (is: Body["is"]) => { a.is = b.is = is; a.eyes = b.mid; b.eyes = a.mid; }, spent = () => this.round >= this.rounds;
    // (while they are up against each other nobody pushes them apart)
    a.seeks = b; b.seeks = a; a.passes = H.way === "strike" && (this.part1 === "push" || a.busy) ? b : undefined;
    switch (this.part1) {
      case "wait": both("looks"); a.go(0, a.yaw); b.go(0, b.yaw); break;
      case "meet": both("proud"); face(d > gap + H.from + 1 ? a.walks * 1.1 : 0); if (d < gap + H.from + 1.2 && Math.abs(near(a.yaw, ab)) < 0.4 && Math.abs(near(b.yaw, ba)) < 0.4) this.to(H.walk ? "beside" : H.way === "run" ? "apart" : "face"); break;
      // side by side along the same line, a length apart, heads high, each with an eye on the other; then they turn in
      case "beside": { both("proud"); const w = this.axis + Math.PI / 2, side = 2.6 * a.size, m: P2 = [(a.x + b.x) / 2, (a.z + b.z) / 2]; [a, b].forEach((q, i) => { const s = i ? 1 : -1, ox = Math.sin(this.axis) * s * side * 0.5, oz = Math.cos(this.axis) * s * side * 0.5, tx = m[0] + ox + Math.sin(w) * 3.5, tz = m[1] + oz + Math.cos(w) * 3.5; q.go(q.walks * 0.95, Math.atan2(tx - q.x, tz - q.z)); }); if (u > 4.2) this.to("face"); break; }
      case "face": both("butts"); a.strain = b.strain = 0; face(0); if (Math.abs(near(a.yaw, ab)) < 0.2 && Math.abs(near(b.yaw, ba)) < 0.2 && u > 0.9) this.to("come"); break;
      case "apart": { // back, or round and away, to come again from farther off
        const far = gap + H.from, away = H.way === "run" && H.from > 9; if (away) { both(u < 0.5 ? "shakes" : "goes"); a.eyes = b.eyes = undefined; if (d < far * 0.92) { a.go(a.walks * 2, a.x === b.x ? a.yaw : ba); b.go(b.walks * 2, ab); } else { both("butts"); face(0, 0.2); if (Math.abs(near(a.yaw, ab)) < 0.12 && Math.abs(near(b.yaw, ba)) < 0.12 && a.v < 0.1 && b.v < 0.1) this.to("come"); } }
        else { both(H.way === "strike" ? "proud" : "butts"); a.strain = b.strain = 0; const v = d < far ? -0.9 : 0; a.go(v, ab); b.go(v, ba); if (d >= far - 0.1 || u > 3.5) this.to("come"); } break; }
      case "come": {
        if (H.way === "rear" || H.way === "strike") { // both up on their hind legs, and down (or on) against each other
          both(H.way === "strike" ? "proud" : "butts"); const on = Math.max(0, (d - gap) / 2); if (d > gap + (H.way === "strike" ? 0.5 : 1.7)) { face(0.9); break; } if (u < 0.35) { face(0, 0.5); break; } if (!a.busy && !b.busy && !this.touched) { const hit = () => { if (this.touched) return; this.touched = true; if (H.way === "rear") { a.jolt(0.8); b.jolt(0.8); this.puff((a.x + b.x) / 2, (a.z + b.z) / 2, 0.4, 0.8); } }; const late = 0.12 * R(), D = a.four.D * a.size, cl = H.way === "strike" ? clamp((d - ((H.up ?? 0.95) * a.size - 0.76 * D)) / 2, 0, 0.95 * a.size) : 0; a.rears(H.way === "strike" ? 52 : 46, (H.way === "strike" ? (H.hold ?? 0.8) : 0.3) + late, H.way === "strike" ? 0 : on, hit, cl); b.rears(H.way === "strike" ? 48 : 44, (H.way === "strike" ? (H.hold ?? 0.8) : 0.3) + late, H.way === "strike" ? 0 : on, hit, cl); this.round++; this.to("push"); } break; }
        if (H.way === "necks") { this.bout = 0; this.to("push"); break; }
        both(H.way === "run" ? "charges" : "butts"); const v = H.way === "run" ? Math.min(a.runs * 0.95, 1.2 + 4.2 * u) : 1.5; face(v, 0.7); if (d < gap + 1.9 && H.way === "run") both("butts");
        if (d < gap + (a.v + b.v) * 0.035) { const hard = (a.v + b.v) / 10; a.jolt(clamp(hard, 0.15, 1.3)); b.jolt(clamp(hard, 0.15, 1.3)); if (hard > 0.3) for (let k = 0; k < 4; k++) this.puff((a.x + b.x) / 2 + (R() - 0.5), (a.z + b.z) / 2 + (R() - 0.5), 0.35 + 0.3 * hard, 0.8); this.round++; this.bout = (H.way === "run" ? 1.1 : 2.6) + 2 * R(); this.to("push"); } if (u > 9) this.to("push"); break; }
      case "push": {
        if (H.way === "necks") { this.necks(u); break; }
        if (H.way === "rear" || H.way === "strike") { both(H.way === "strike" ? "proud" : "butts"); if (!a.busy && !b.busy && u > 0.5) this.over() ? 0 : this.to("apart"); break; }
        // head to head: one gives ground, then the other, by what strength they have left and how it surges
        both("butts"); const s = (this.strong[0] * (0.7 + 0.5 * Math.sin(u * 2.1 + 1.3 * this.round)) - this.strong[1] * (0.7 + 0.5 * Math.sin(u * 1.7 + 2.9 + this.round))) * 1.5, off = (d - gap) * 2.2, grow = sm(0, 0.5, u); a.strain = clamp(0.55 + 0.4 * s) * grow; b.strain = clamp(0.55 - 0.4 * s) * grow; const swing = 0.16 * Math.sin(u * 1.3 + this.round) * grow; a.go(s * grow + off, ab + swing); b.go(-s * grow + off, ba + swing); if (Math.abs(s) > 0.8 && R() < 0.05) { const l = s > 0 ? b : a; this.puff(l.mid.x, l.mid.z, 0.22, 0.5); }
        if (u > this.bout) { a.strain = b.strain = 0; this.over() ? 0 : this.to("apart"); } break; }
      case "chase": { const l = this.two[this.loser], w = this.two[1 - this.loser], away = Math.atan2(l.x - w.x, l.z - w.z); l.is = "goes"; l.eyes = undefined; w.eyes = undefined; const back = near(l.yaw, away); l.go(Math.abs(back) > 1.4 && u < 1.2 ? 0.9 : l.runs * (u < 4 ? 0.9 : 0.5), away + 0.25 * Math.sin(u)); w.is = "charges"; w.go(u < 0.5 ? 0.6 : u < 2.6 ? clamp(l.v + (d - gap - 0.9 * w.size) * 1.6, 0, w.runs * 0.72) : 0, away); if (u > 3) this.to("after"); break; }
      case "after": { const l = this.two[this.loser], w = this.two[1 - this.loser]; w.go(0, w.yaw); w.eyes = undefined; w.is = u < 1 ? "proud" : u < 5 && /stag|caribou|lion|bison/.test(w.kind) ? "roars" : u < 9 ? "proud" : "grazes"; const far = Math.hypot(l.x - w.x, l.z - w.z); l.is = u < 5 || far < 22 ? "goes" : "looks"; l.eyes = l.is === "looks" ? w.mid : undefined; l.go(far < 24 ? l.walks * (far < 13 ? 2.6 : 1.1) : 0, Math.atan2(l.x - w.x, l.z - w.z)); break; }
    }
    this.flock(this.others.map((o) => o.b), (q, i): Mind => { const o = this.others[i], me = q.mid, [w, e] = [a, b].map((x): [Body, number] => [x, Math.hypot(x.x - me.x, x.z - me.z)]).sort((x, y) => x[1] - y[1])[0]; if (e < 4.5) { q.is = "goes"; q.eyes = undefined; return { vx: ((me.x - w.x) / e) * 2.4, vz: ((me.z - w.z) / e) * 2.4, most: 2.6, herd: 0, room: 2 }; } if (this.t > o.next) { o.next = this.t + 3 + 6 * R(); o.way = R() < (t > 0 ? 0.5 : 0.25) ? 9 : q.yaw + (R() - 0.5) * 1.6; } if (o.way === 9) { q.is = "looks"; q.eyes = e < 30 ? w.mid : undefined; return { vx: 0, vz: 0, most: 0, herd: 0, room: 1.5 }; } q.is = "grazes"; q.eyes = undefined; const v = o.next - this.t > 1.8 && o.next - this.t < 3 ? 0.5 : 0; return { vx: Math.sin(o.way) * v, vz: Math.cos(o.way) * v, most: 0.6, herd: 0, room: 2.4 }; }, 30);
  }
  /** Has one of them had enough? */
  private over() { if (this.round < this.rounds) return false; this.loser = this.strong[0] * (0.9 + 0.2 * this.R()) < this.strong[1] ? 0 : 1; if (this.p.ends === "first won") this.loser = 1; if (this.p.ends === "second won") this.loser = 0; this.gave = this.b; this.to("chase"); return true; }
  /** Giraffes: side by side, looking the same way, leaning on each other; one draws its long neck back and swings it round against the other's, then the other does. */
  private necks(u: number) {
    const [a, b] = this.two, way = this.axis + Math.PI / 2, S = Math.sin(way), C = Math.cos(way), apart = (a.wide + b.wide) * 1.12, mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2, on = (b.x - a.x) * C - (b.z - a.z) * S > 0 ? 1 : -1; let near1 = true;
    [a, b].forEach((q, i) => { const s = (i ? 1 : -1) * on, tx = mx + (C * s * apart) / 2, tz = mz - (S * s * apart) / 2, e = Math.hypot(tx - q.x, tz - q.z); q.beside = -s as 1 | -1; q.is = "necks"; q.eyes = undefined; if (e > 0.6) near1 = near1 && e < 1.1; q.go(e > 0.5 ? Math.min(1.3, 0.3 + e) : 0, e > 0.9 ? Math.atan2(tx - q.x, tz - q.z) : way); if (Math.abs(near(q.yaw, way)) > 0.4) near1 = false; });
    if (!near1 && u < 7) { a.swing = b.swing = 0; this.since = Math.min(u, 6.9); this.bout = u; return; }
    // (who swings: in turn, the stronger one a little more often)
    const w = u - this.bout, T = 2.7, n = Math.floor(w / T), f = (w / T) % 1, who = n % 2 ? b : a, other = who === a ? b : a; who.swing = f < 0.42 ? -sm(0, 0.36, f) : f < 0.62 ? -1 + 2 * sm(0.42, 0.55, f) : 1 - sm(0.66, 0.95, f); other.swing = f > 0.52 && f < 0.8 ? -0.5 * Math.sin(((f - 0.52) / 0.28) * Math.PI) : 0; if (f > 0.55 && this.swings[0] !== n + 1) { this.swings[0] = n + 1; other.jolt(0.25); } if (n >= this.rounds) { a.swing = b.swing = 0; this.round = this.rounds; this.over(); }
  }
}
const kinds = Object.keys(HOW).filter((k) => !k.startsWith("horse") && !/panda|marmot|prairie|bear|hare|fox/.test(k));
export const rivals: Scene = {
  name: "rivals", size: "middle", cast: [[["stag", 2, 2], ["hind", 3, 6]], ...kinds.filter((k) => k !== "stag").map((k): [string, number, number][] => [[k, 3, 7]]), [["horse-bay", 3, 6], ["horse-dun", 1, 3]]], room: 26, long: [20, 45], best: 9.5,
  needs: (p, g) => { let bad = 0; const h0 = g.height(p.x, p.z); for (let i = 0; i < 14; i++) { const a = i * 2.4, r = 14 * Math.sqrt((i + 0.5) / 14), x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r; if (g.deep(x, z) > 0.1 || !g.free(x, z, 1.5) || Math.abs(g.height(x, z) - h0) > 0.35 * r + 0.8) bad++; } return clamp(1 - bad / 3); },
  make: (p, g, now) => { const s = new Rivals(p, g); s.live(now); return s; },
};

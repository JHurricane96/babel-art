// At the water: a long drink in a row with one that keeps watch; a giraffe that spreads its legs for it; elephants that wade in, spray themselves and each other, and throw dust over their backs on dry land; buffalo that lie in it to their necks; a herd that crosses a river, one after another, the first of them unwilling.
// The scene looks for the water itself, round the place it was given: where the bank runs, how deep it is, and how far the other side is.
import { clamp, lerp } from "../../motion/steer/gaits";
import type { Body } from "../body";
import { BUILDS, SIZE } from "../builds";
import type { Place, Planned, Scene, Size } from "../kinds";
import { type Mind, type P2, Scene0, near, sm } from "../pack";
interface One { b: Body; i: number; /** Where it belongs, and which way it looks there. */ to: P2; yaw: number; k: number; t0: number }
/** The nearest water: a place on its edge, and which way is in (radians); and how far it is to the other side that way (m; up to `far`). */
export function shoreOf(g: Place, x: number, z: number, far = 45, way?: number): { x: number; z: number; in: number; wide: number } | undefined {
  let best: { x: number; z: number; in: number; d: number } | undefined; const inside = g.deep(x, z) > 0.05;
  for (let i = 0; i < 28; i++) { const a = (i / 28) * 6.283; for (let d = 1; d < far; d += 1) { const px = x + Math.sin(a) * d, pz = z + Math.cos(a) * d; if (g.deep(px, pz) > 0.05 !== inside) { const w = d * (way === undefined ? 1 : 1 + 0.6 * Math.abs(near(way, inside ? a + Math.PI : a))); if (!best || w < best.d) best = { x: px, z: pz, in: inside ? a + Math.PI : a, d: w }; break; } } }
  if (!best) return undefined;
  // (straight in is toward where most of the water round about lies)
  let nx = 0, nz = 0; for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.283, r = 5; if (g.deep(best.x + Math.sin(a) * r, best.z + Math.cos(a) * r) > 0.05) (nx += Math.sin(a)), (nz += Math.cos(a)); } const n = Math.hypot(nx, nz) > 0.5 ? Math.atan2(nx, nz) : best.in; let wide = 0; for (let d = 1; d < 90; d++) { if (g.deep(best.x + Math.sin(n) * (d + 1), best.z + Math.cos(n) * (d + 1)) <= 0.03) break; wide = d; } return { x: best.x, z: best.z, in: n, wide };
}
/** Where the water begins on a line across its edge (m, 0: about there): looked for from there on, not from far behind, where another water may lie. */
export function edgeOf(deep: (d: number) => number): number { let d = 0; if (deep(0) > 0.04) { while (d > -9 && deep(d) > 0.04) d -= 0.25; return d + 0.25; } while (d < 9 && deep(d) <= 0.04) d += 0.25; return d; }
interface Act { size: Size; long: [number, number]; best: number; room: number; cast: [string, number, number][][]; water: boolean; says: (s: Water) => string }
export const ACTS: Record<string, Act> = {
  "a long drink": { size: "middle", long: [24, 38], best: 12, room: 17, water: true, says: (s) => (s.b < 5 ? "Down to the water" : "All in a row, and one keeps watch"), cast: [[["zebra", 5, 9]], [["wildebeest", 6, 12]], [["camel", 4, 8]], [["oryx", 4, 9]], [["horse-bay", 4, 7], ["horse-dun", 1, 3]], [["bison", 5, 9]], [["elephant", 4, 7]], [["hind", 4, 8]], [["gazelle", 6, 12]], [["rhino", 2, 4]], [["moose", 1, 1], ["moose-cow", 1, 2]], [["warthog", 3, 6]], [["yak", 5, 9]], [["tapir", 2, 3]]] },
  "spread to drink": { size: "small", long: [18, 28], best: 7, room: 15, water: true, says: () => "Legs apart, and down", cast: [[["giraffe", 2, 5]]] },
  bathing: { size: "middle", long: [30, 46], best: 15, room: 20, water: true, says: () => "In, and water over their backs", cast: [[["elephant", 4, 8]], [["buffalo", 4, 8]], [["hippo", 4, 8]], [["rhino", 2, 3]]] },
  "dust bath": { size: "middle", long: [20, 32], best: 6, room: 12, water: false, says: () => "Dust over their backs", cast: [[["elephant", 3, 7]]] },
  "wade and feed": { size: "small", long: [22, 32], best: 11, room: 14, water: true, says: () => "Head under, for what grows down there", cast: [[["moose", 1, 1], ["moose-cow", 1, 2]], [["moose-cow", 1, 2]], [["tapir", 1, 2]]] },
  crossing: { size: "great", long: [34, 55], best: 14, room: 34, water: true, says: (s) => (s.b < s.first ? "Nobody wants to be the first" : "One goes, and all go"), cast: [[["wildebeest", 12, 20]], [["zebra", 8, 14]], [["caribou", 10, 18]], [["bison", 8, 14]], [["elephant", 4, 8]], [["horse-bay", 6, 10], ["horse-dun", 2, 4]]] },
};
class Water extends Scene0 {
  long: number; all: One[] = []; first = 1e9; private readonly act: Act; private s?: { x: number; z: number; in: number; wide: number }; private back = false; private readonly turned: number; private rows = 0;
  constructor(p: Planned, g: Place) {
    super(p, g); const R = this.R, A = (this.act = ACTS[p.scene]); this.wades = 3; this.throws = "dust"; this.long = A.long[0] + (A.long[1] - A.long[0]) * R(); this.s = A.water ? shoreOf(g, p.x, p.z, 45, p.scene === "crossing" ? p.face : undefined) : undefined; this.turned = p.ends === "turned back" ? 0.45 : 9; const s = this.s, cast = p.cast.flatMap(([k, n]) => (BUILDS[k] ? Array<string>(n).fill(k) : [])), n = cast.length, cross = p.scene === "crossing"; let i = 0;
    const S = s ? Math.sin(s.in) : Math.sin(p.face), C = s ? Math.cos(s.in) : Math.cos(p.face), X = s?.x ?? p.x, Z = s?.z ?? p.z, spots: P2[] = [];
    for (const k of cast) {
      const size = (SIZE[k] ?? 1.35) * (0.9 + 0.14 * R()), wide = Math.max(1.7, 2.6 * size * Math.max(...BUILDS[k].trunk.map((q) => q[2]))), side = (i - (n - 1) / 2) * wide, deep = cross ? 9 + 13 * R() : s ? (p.scene === "bathing" || p.scene === "wade and feed" ? 4 + 4 * R() : 9 + 7 * R()) : 0; let at: P2 = [0, 0]; for (let q = 0; q < 50; q++) { const back = deep * (1 - q / 75); const u = s ? (cross ? (R() - 0.5) * (9 + n) : side * (k === "elephant" ? 2 : 1.2) + (R() - 0.5) * 3) : (R() - 0.5) * (6 + 2 * n), v = s ? -(back + (R() - 0.5) * 4) : (R() - 0.5) * (5 + 1.6 * n); at = [X + S * v + C * u, Z + C * v - S * u]; if (g.road(at[0], at[1]) > 4.2 + size && spots.every((o) => Math.hypot(o[0] - at[0], o[1] - at[1]) > (k === "elephant" ? 5 : 3.4) - q * 0.05)) break; } spots.push(at);
      const b = this.add(k, BUILDS[k], size, at, (s ? s.in : p.face) + (R() - 0.5) * (cross ? 0.9 : 2.4)); b.is = "grazes"; b.four.able = { push: 5, brake: 8, lean: 0.9 }; b.four.eager = 0.8; this.all.push({ b, i: i++, to: at, yaw: b.yaw, k: 0, t0: -1 });
    }
    // where each stands at the edge, muzzle over the water; the last one stays back and keeps watch
    // (who bathes goes to where it is deep enough for it, the nearest such place that nobody else has: a row of them fits no bay)
    const bath = !!s && (p.scene === "bathing" || p.scene === "wade and feed"), pool: [x: number, z: number, deep: number][] = [], had: P2[] = []; if (bath) for (let u = -13; u <= 13; u += 1.1) for (let v = -3; v <= 18; v += 0.9) { const x = X + S * v + C * u, z = Z + C * v - S * u, d = g.deep(x, z); if (d > 0.22) pool.push([x, z, d]); }
    if (s && !cross) this.all.forEach((o, j) => { const b = o.b, w = Math.max(1.75, 2.35 * b.wide + 0.35), u = (j - (n - 1) / 2) * w; if (j === n - 1 && n > 3 && p.scene === "a long drink") { o.to = [X - S * 6 + C * (u - w), Z - C * 6 - S * (u - w)]; o.yaw = s.in + Math.PI * 0.8; o.k = 9; return; } let d = edgeOf((q) => g.deep(X + S * q + C * u, Z + C * q - S * u)); if (p.scene === "bathing" || p.scene === "wade and feed") { const deep = (b.kind === "buffalo" ? 0.62 : p.scene === "bathing" ? 0.4 : 0.36) * b.four.rig.leg * b.size * (0.8 + 0.4 * R()); let best: P2 | undefined, least = 1e9; for (const [x, z, q0] of pool) { /* (it is its chest that comes to stand there: under its middle it is to be deep, too, or it lies with the belly on the bank) */ const q = Math.min(q0, g.deep(x - S * 0.5 * b.long, z - C * 0.5 * b.long)), v = 0.35 * Math.hypot(x - b.x, z - b.z) + (q < deep ? 9 * (1 - q / deep) : 2.5 * Math.min(2, q / deep - 1)) + (had.some((h) => Math.hypot(h[0] - x, h[1] - z) < 0.75 * b.long + 1.3 * b.wide) ? 40 : 0); if (v < least) (least = v), (best = [x, z]); } if (best && least < 40) { had.push(best); o.to = best; o.yaw = s.in + (p.scene === "bathing" ? (R() - 0.5) * 2.2 : (R() - 0.5) * 0.6); return; } d += 1; } else d -= b.kind === "elephant" ? 1.5 * b.size : b.reaches - 0.32; o.to = [X + S * d + C * u, Z + C * d - S * u]; o.yaw = s.in + (p.scene === "bathing" ? (R() - 0.5) * 2.2 : (R() - 0.5) * 0.16); });
  }
  story() { return `${this.p.scene}, ${this.s ? `water ${this.s.wide} m wide` : this.act.water ? "NO WATER" : "dry"}`; }
  about() { const x = this.all.reduce((s, o) => s + o.b.x, 0) / this.all.length, z = this.all.reduce((s, o) => s + o.b.z, 0) / this.all.length; return { x, z, r: clamp(Math.max(...this.all.map((o) => Math.hypot(o.b.x - x, o.b.z - z))) * 0.8 + 1.7 * this.all[0].b.four.rig.leg * this.all[0].b.size, 5, 24) }; }
  says() { return this.b < 0 ? "" : this.act.says(this); }
  /** In the water it splashes where feet come down. */
  private wet(b: Body, much = 1) { const d = this.g.deep(b.x, b.z); if (d > 0.08 && b.v > 0.5 && this.R() < 0.05 + 0.03 * b.v) this.splash(b.x + (this.R() - 0.5) * b.long, b.z + (this.R() - 0.5) * b.long, (0.25 + 0.06 * b.v) * much, 0.4 + 0.06 * b.v); }
  /** Trunk to the water or the dust, up, and over the back it goes. */
  private showers(o: One, t: number, wet: boolean) {
    const b = o.b, round = 5.2 + 1.4 * Math.sin(o.i * 4.1), u = (t + o.i * 1.9) % round, S = Math.sin(b.lie), C = Math.cos(b.lie); b.is = u < 2.2 ? "looks" : "proud"; b.noseSide = 14 * Math.sin(o.i * 2.7);
    if (u < 1.7) b.nosing = [-74, -92, -100 + 14 * Math.sin(t * 5), -70 + 20 * Math.sin(t * 5)]; else if (u < 2.3) b.nosing = [-60, -100, -150, -200]; else if (u < 4) b.nosing = [28, 82, 140, 172]; else b.nosing = [-60, -84, -96, -84];
    if (u > 2.75 && u < 3.7 && this.R() < 0.4) { const back = (this.R() - 0.3) * b.long * 1.1, m = b.mid; const q = { x: m.x - S * back + (this.R() - 0.5), z: m.z - C * back + (this.R() - 0.5) }; wet ? this.splash(q.x, q.z, 0.35, 0.75, 2.5 * b.size) : this.puff(q.x, q.z, 0.45, 0.8, 2.4 * b.size); }
  }
  step() {
    const { b: t, R, p } = this; if (t < 0) { this.graze(); return; } if (p.scene === "crossing") return this.cross(t);
    if (p.scene === "dust bath") { this.all.forEach((o) => { o.b.go(0); this.showers(o, t, false); }); return; }
    const leaves = this.long - 5;
    this.all.forEach((o) => {
      const b = o.b, d = Math.hypot(o.to[0] - b.x, o.to[1] - b.z), aim = Math.atan2(o.to[0] - b.x, o.to[1] - b.z), start = 0.3 + 0.55 * o.i + 0.3 * Math.sin(o.i * 5.3); b.eyes = undefined; this.wet(b); if (t < start) { b.go(0); b.is = "looks"; return; }
      if (o.t0 < 0) { const v = b.walks * (p.scene === "bathing" ? 1.45 : d > 6 ? 1.35 : 1); if (d > 0.45) { b.is = "goes"; b.go(Math.min(v, 0.45 + d), aim); if (t > start + 22) o.t0 = t; return; } b.go(0, o.yaw); b.is = "looks"; if (Math.abs(near(b.yaw, o.yaw)) < 0.25 && b.v < 0.1) o.t0 = t; return; }
      const u = t - o.t0; b.go(0, o.yaw);
      if (o.k === 9) { b.is = "looks"; const a = o.yaw + 1.1 * Math.sin(t * 0.45), S = Math.sin(a), C = Math.cos(a); b.eyes = { x: b.x + S * 20, z: b.z + C * 20 }; return; }
      if (p.scene === "bathing") { if (b.kind === "elephant") this.showers(o, u, true); else { b.rest(u > 0.6 + (o.i % 3)); if (!b.lying) b.is = "looks"; } return; }
      if (p.scene === "wade and feed") { const w = (u + o.i * 2.3) % 6.5; b.water = 0.2 * b.four.rig.leg; b.is = w < 4 ? "drinks" : "looks"; if (w > 4 && w < 4.6 && R() < 0.4) this.splash(b.x + Math.sin(b.yaw) * b.reaches * 1.1, b.z + Math.cos(b.yaw) * b.reaches * 1.1, 0.14, 0.5, 0.9 * b.size); return; }
      if (t > leaves + 0.6 * o.i) { b.is = "looks"; return; }
      if (b.kind === "elephant") { const w = (u + o.i) % 4.6; b.is = "looks"; b.nosing = w < 2 ? [-66, -86, -98, -92] : w < 3.9 ? [-78, -128, -205, -285] : [-72, -92, -100, -90]; if (w > 0.8 && w < 1.8 && R() < 0.05) this.splash(b.x + Math.sin(b.yaw) * 1.9 * b.size, b.z + Math.cos(b.yaw) * 1.9 * b.size, 0.18, 0.35); return; }
      // down to it; and now and then a head comes up, dripping, and looks
      const up = Math.sin(u * 0.62 + o.i * 2.2) > 0.86 && u > 5; b.is = up ? "looks" : "drinks"; if (!up && u > 1.6 && R() < 0.02) this.splash(b.x + Math.sin(b.yaw) * b.reaches, b.z + Math.cos(b.yaw) * b.reaches, 0.12, 0.3);
    });
  }
  private graze() { for (const o of this.all) { const b = o.b; b.is = b.kind === "elephant" ? "looks" : Math.sin(this.t * 0.3 + o.i * 2.3) > 0.55 ? "looks" : "grazes"; b.go(0); if (b.kind === "elephant") { const w = (this.t + o.i * 1.3) % 5; b.nosing = w < 2 ? [-80, -94, -100, -70] : w < 3.6 ? [-78, -128, -205, -285] : [-78, -90, -96, -80]; } } }
  /** Over the river: they crowd at the edge; one goes in; the others pour after it, in to their chests, up the far bank, and off. */
  private cross(t: number) {
    const s = this.s; if (!s) return this.graze(); const S = Math.sin(s.in), C = Math.cos(s.in), wide = s.wide, along = (b: Body): P2 => { const dx = b.x - s.x, dz = b.z - s.z; return [S * dx + C * dz, C * dx - S * dz]; }, R = this.R; if (this.first > 1e8) this.first = 6 + 4 * R(); if (!this.rows) { this.rows = 1; [...this.all].sort((a, b) => along(b.b)[0] - along(a.b)[0]).forEach((o, i) => { o.t0 = this.first + (i === 0 ? 0 : 1.6 + i * (0.55 + 0.25 * R())); }); }
    if (!this.back && t > this.first + this.turned * 14) this.back = true;
    this.flock(this.all.map((o) => o.b), (b, i): Mind => {
      const o = this.all[i], [on, side] = along(b), deep = this.g.deep(b.x, b.z), wadesIn = clamp(deep / (0.6 * b.four.rig.leg * b.size)); this.wet(b, 1.3); b.eyes = undefined;
      if (t < o.t0) { const v = t < 0.4 + 0.2 * o.i || on > -2.6 - 0.5 * (i % 4) ? 0 : b.walks * 1.3; b.is = v ? "goes" : Math.sin(t * 1.3 + i * 2) > 0.3 ? "looks" : "sniffs"; const a = Math.atan2(S - C * side * 0.05, C + S * side * 0.05); return { vx: Math.sin(a) * v, vz: Math.cos(a) * v, most: v, herd: 0.1, room: 2.2 }; }
      if (this.back && on < wide * 0.5) { b.is = "goes"; const v = b.runs * 0.8; return on < -12 ? { vx: 0, vz: 0, most: 0, herd: 0, room: 2 } : { vx: -S * v, vz: -C * v, most: v, herd: 0.2, room: 2.6 }; }
      if (o.k === 0 && on > -3 && !b.busy && deep < 0.05 && b.v > b.walks) { o.k = 1; if (R() < 0.6 && b.kind !== "elephant") b.leap(3, 0.45, () => { for (let k = 0; k < 4; k++) this.splash(b.x + (R() - 0.5) * 2, b.z + (R() - 0.5) * 2, 0.5 + 0.4 * R(), 0.9); }); }
      const out = on > wide + 1, far = on > wide + 14 + (i % 5) * 1.6, v = far ? 0 : out ? b.runs * 0.62 : lerp(b.runs * 0.85, Math.max(b.walks * 1.5, b.runs * 0.4), wadesIn), a = Math.atan2(S - C * clamp(side * 0.03, -0.3, 0.3), C + S * clamp(side * 0.03, -0.3, 0.3)); if (far && o.k < 5) { o.k = 5; o.t0 = -1; b.is = "shakes"; o.yaw = t; } if (o.k === 5 && t > o.yaw + 1.2) b.is = i % 2 ? "looks" : "grazes"; if (v) b.is = "goes"; else return { vx: 0, vz: 0, most: 0, herd: 0, room: 2 }; if (wadesIn > 0.5) (b.is = "proud"); return { vx: Math.sin(a) * v, vz: Math.cos(a) * v, most: v, herd: 0.35, room: 2.7 };
    }, 1e9); void sm;
  }
}
/** Every act as a scene of its own. */
export const waters: Record<string, Scene> = Object.fromEntries(Object.entries(ACTS).map(([name, A]) => [name, {
  name, size: A.size, cast: A.cast, room: A.room, long: A.long, best: A.best,
  needs: (p, g) => { if (!A.water) return g.free(p.x, p.z, 6) ? 1 : 0; const s = shoreOf(g, p.x, p.z, 45, name === "crossing" ? p.face : undefined); if (!s || g.road(s.x, s.z) < 7) return 0; if (name === "crossing" && (s.wide > 60 || s.wide < 4)) return 0; /* (who wants to lie in it needs a pool as deep as their knees at least) */ if ((name === "bathing" || name === "wade and feed") && ![3, 5, 7, 9, 11].some((d) => g.deep(s.x + Math.sin(s.in) * d, s.z + Math.cos(s.in) * d) > 0.4)) return 0; let bad = 0; const S = Math.sin(s.in), C = Math.cos(s.in); for (let i = -3; i <= 3; i++) { const x = s.x - S * 7 + C * i * 3, z = s.z - C * 7 - S * i * 3; if (!g.free(x, z, 1.5) || g.road(x, z) < 6 || Math.abs(g.height(x, z) - g.height(s.x, s.z)) > 3 || g.deep(x, z) > 0.1) bad++; if (g.deep(s.x + S * 1.5 + C * i * 2, s.z + C * 1.5 - S * i * 2) < 0.03) bad++; } /* (the water near where it is looked for, or it plays far off) */ return clamp(1 - bad / 7) * clamp(1.3 - Math.hypot(s.x - p.x, s.z - p.z) / 18, 0.12, 1); },
  make: (p, g, now) => { const s = new Water(p, g); s.live(now); return s; },
} satisfies Scene]));

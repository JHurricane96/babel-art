// Wolves hunt: they come up low, one of the herd lifts its head, for a moment all stand; then the rush, the herd splits round them, one is cut off and turned again and again. Mostly it gets away and they stand and pant; sometimes a wolf has it by the haunch, it goes down in a cloud of snow, and they feed while the rest of the herd looks back from far off.
// Nobody follows a track: the wolves see where the herd is and where it will be, the herd sees the wolves; the seed says who is slow, who is keen, and how it ends.
import { clamp, lerp } from "../../motion/steer/gaits";
import type { Body } from "../body";
import { BUILDS, SIZE } from "../builds";
import type { Place, Planned, Scene } from "../kinds";
import { type Mind, type P2, Scene0, near, sm } from "../pack";
const ROOM = 78;
/** How each hunts: how fast at first (of its gallop) and how soon it tires (of it, a second), how long it keeps it up (s), how near it comes unseen (m), when it has made up its mind which one (s into the run), how long it runs into the herd first (s), how often it springs. Wolves run them down together; cats are fast and soon spent. */
const HUNTERS: Record<string, { v: number; tires: number; long: number; near: number; from: number; picks: number; splits: number; tries: [number, number]; cat?: boolean }> = {
  wolf: { v: 1.2, tires: 0.012, long: 19, near: 17, from: 36, picks: 3.4, splits: 2.1, tries: [2, 4.2] },
  lioness: { v: 1.42, tires: 0.03, long: 9, near: 11.5, from: 24, picks: 1.4, splits: 0.6, tries: [1, 2.6], cat: true }, lion: { v: 1.32, tires: 0.035, long: 7, near: 12, from: 22, picks: 1.4, splits: 0.5, tries: [1, 2.2], cat: true },
  tiger: { v: 1.45, tires: 0.035, long: 8, near: 10, from: 24, picks: 0.8, splits: 0.2, tries: [1, 2], cat: true }, leopard: { v: 1.5, tires: 0.04, long: 7, near: 9, from: 22, picks: 0.6, splits: 0.2, tries: [1, 2], cat: true }, "snow-leopard": { v: 1.5, tires: 0.04, long: 8, near: 9, from: 22, picks: 0.6, splits: 0.2, tries: [1, 2.5], cat: true }, jaguar: { v: 1.4, tires: 0.04, long: 6, near: 8, from: 20, picks: 0.5, splits: 0.1, tries: [1, 2], cat: true },
  cheetah: { v: 1.5, tires: 0.015, long: 11, near: 18, from: 29, picks: 0.8, splits: 0.1, tries: [1, 3], cat: true }, puma: { v: 1.5, tires: 0.04, long: 8, near: 10, from: 24, picks: 0.7, splits: 0.2, tries: [1, 2.4], cat: true },
  hyena: { v: 1.22, tires: 0.009, long: 19, near: 18, from: 34, picks: 3, splits: 1.6, tries: [2, 4] }, coyote: { v: 1.25, tires: 0.014, long: 13, near: 15, from: 30, picks: 1.8, splits: 1, tries: [1, 3] }, jackal: { v: 1.3, tires: 0.016, long: 12, near: 14, from: 28, picks: 1.6, splits: 0.8, tries: [1, 3] },
  lynx: { v: 1.5, tires: 0.04, long: 7, near: 8, from: 20, picks: 0.6, splits: 0.2, tries: [1, 2], cat: true }, caracal: { v: 1.55, tires: 0.04, long: 7, near: 8, from: 20, picks: 0.6, splits: 0.2, tries: [1, 2], cat: true }, fox: { v: 1.35, tires: 0.02, long: 9, near: 9, from: 20, picks: 0.5, splits: 0.1, tries: [1, 3] },
  bear: { v: 1.15, tires: 0.02, long: 9, near: 18, from: 34, picks: 1.5, splits: 0.6, tries: [1, 1.9] }, "bear-white": { v: 1.1, tires: 0.02, long: 8, near: 16, from: 32, picks: 1.5, splits: 0.6, tries: [1, 1.9] },
};
HUNTERS["red-fox"] = HUNTERS.fox;
const HERD_FIRST = /^(caribou|stag|hind)$/;
type Mood = "grazes" | "looks" | "flees" | "settles";
class Hunt extends Scene0 {
  shy = 8;
  long: number; prey: Body[] = []; wolves: Body[] = []; private mood: { is: Mood; since: number; fear: number; next: number; /** When it takes fright. */ alarm: number; slow: number; jink: number; way: number; home: P2 }[] = []; private role: { side: number; lag: number; tired: number; tried: number; done: boolean }[] = [];
  private caught: boolean; private told = -1; private bolted = -1; private one?: Body; private split = 0; private over = -1; private tries = 0; private last = -9; private readonly most: number; private readonly how: (typeof HUNTERS)[string]; private kill?: Body;
  constructor(p: Planned, g: Place) {
    super(p, g); const R = this.R; this.caught = p.ends === "caught" || (p.ends !== "missed" && R() < 0.25); const hunter = p.cast.find((c) => HUNTERS[c[0]]) ?? p.cast[0], h = (this.how = HUNTERS[hunter[0]] ?? HUNTERS.coyote); this.most = Math.floor(h.tries[0] + (h.tries[1] - h.tries[0]) * R()); this.long = 27 + h.long; if (!p.cast.some((c) => HERD_FIRST.test(c[0]))) this.throws = "dust";
    const [herd, pack] = [p.cast.filter((c) => c !== hunter && BUILDS[c[0]]), hunter[1]], spots: P2[] = [];
    for (const [kind, n] of herd) for (let i = 0; i < n; i++) { let at: P2 = [0, 0]; for (let k = 0; k < 40; k++) { const a = R() * 6.283, d = Math.sqrt(R()); at = [d * Math.cos(a) * 13, d * Math.sin(a) * 9]; if (spots.every((q) => Math.hypot(q[0] - at[0], q[1] - at[1]) > 3.3 - k * 0.03)) break; } spots.push(at); const b = this.add(kind, BUILDS[kind], (SIZE[kind] ?? 1.35) * (0.86 + 0.2 * R()), this.spot(...at), p.face + (R() - 0.5) * 4); b.four.able = { push: 6, brake: 8, lean: 0.95 }; b.four.eager = 1; b.is = "grazes"; this.prey.push(b); this.mood.push({ is: "grazes", since: -9, fear: 0, next: R() * 6, alarm: 1e9, slow: 0.93 + 0.12 * R(), jink: 0, way: 0, home: this.spot(...at) }); }
    for (let i = 0; i < pack; i++) { const u = pack > 1 ? i / (pack - 1) - 0.5 : 0, w = this.add(hunter[0], BUILDS[hunter[0]], (SIZE[hunter[0]] ?? 1.35) * (0.92 + 0.14 * R()), this.spot(-h.from * (h.cat && pack === 1 ? 0.86 : 1) - 5 * Math.cos(u * 4) - 2 * R(), u * 24 + 3 * (R() - 0.5)), p.face + 0.3 * (R() - 0.5) - u * 0.4); w.four.able = { push: 7, brake: 9, lean: h.cat ? 1.35 : 1 }; w.four.eager = 1; w.rest(true); this.wolves.push(w); this.role.push({ side: u * 2, lag: 0.5 * R() + 0.25 * Math.abs(u), tired: 0, tried: -9, done: false }); }
    // (they have lain there for a while when we come)
    this.before = this.lain();
  }
  /** Which way the open line lies from there: on along the way the scene faces, and back to it, if they have got far to one side. (So the chase comes past us, as the stage lays it, and does not run out behind the hills.) */
  private line(at: { x: number; z: number }, hard: number) { return this.p.face - clamp(this.from(at.x, at.z)[1] * hard, -1.1, 1.1); }
  private *lain(): Generator<undefined, void> { for (let i = 0; i < 200; i++, yield) for (const w of this.wolves) w.step(); for (const w of this.wolves) w.t = 0, w.start(); }
  /** How it went, in words (for the checks). */ story() { const s = (t: number) => t.toFixed(1); return `heads up at ${s(this.told)}, off at ${s(this.bolted)}, one cut off at ${s(this.split)}, sprung at ${this.tries} times, ${this.kill ? "caught" : this.over >= 0 ? `given up at ${s(this.over)}` : "nothing"}`; }
  /** What it is about just now: the herd and those who come; then the one they are after. */
  about(): { x: number; z: number; r: number } { const W = this.wolves, all = this.bolted < 0 ? [...this.prey, ...W] : this.kill ? [this.kill, ...W] : this.one && this.over < 0 ? [this.one, ...W.filter((w) => Math.hypot(w.x - this.one!.x, w.z - this.one!.z) < 26), ...this.prey.filter((h) => Math.hypot(h.x - this.one!.x, h.z - this.one!.z) < 14)] : this.over >= 0 && this.b < this.over + 9 ? [...W, this.one!] : this.over >= 0 ? W : [...W, ...this.prey]; let [a, b, c, d] = [1e9, -1e9, 1e9, -1e9]; for (const q of all) (a = Math.min(a, q.x)), (b = Math.max(b, q.x)), (c = Math.min(c, q.z)), (d = Math.max(d, q.z)); return { x: (a + b) / 2, z: (c + d) / 2, r: clamp(Math.hypot(b - a, d - c) / 2 + 2, 6, 26) }; }
  says() { const t = this.b; return t < 0 ? "They graze" : this.told < 0 ? (this.how.cat ? "Low through the grass" : "They come up low") : this.bolted < 0 ? "A head goes up" : !this.one ? "The rush" : this.kill ? "They have it" : this.over >= 0 ? "It gets away" : "One is cut off"; }
  private nearest(b: { x: number; z: number }, of: Body[]): [Body | undefined, number] { let best: Body | undefined, d = 1e9; for (const o of of) { if (o.down) continue; const m = o.mid, e = Math.hypot(m.x - b.x, m.z - b.z); if (e < d) (d = e), (best = o); } return [best, d]; }
  step() {
    const { b: t, R } = this, H = this.prey, W = this.wolves, live = H.filter((h) => !h.down); let cx = 0, cz = 0; for (const h of live) (cx += h.x / live.length), (cz += h.z / live.length);
    // ---- The herd.
    if (t >= 0 && this.told < 0) { let who = -1, d = 1e9; H.forEach((h, i) => { const e = this.nearest(h, W)[1]; if (e < d) (d = e), (who = i); }); if ((d < this.how.near && t > 7.5) || t > 9.5 + (this.how.cat ? 1 : 0)) { this.told = t; const w = this.mood[who], at = H[who].mid; this.mood.forEach((m, i) => { const q = H[i].mid; m.alarm = t + (m === w ? 0 : 0.35 + Math.hypot(q.x - at.x, q.z - at.z) / 24 + 0.25 * R()); }); } }
    if (this.told >= 0 && this.bolted < 0 && t > this.told + 1.35) this.bolted = t;
    const run = this.bolted < 0 ? -1 : t - this.bolted;
    this.flock(H, (h, i): Mind => {
      const m = this.mood[i], me = h.mid, [w, d] = this.nearest(me, W); m.since += 1 / 60;
      if (this.bolted < 0) {
        if (this.told >= 0 && t >= m.alarm && m.is !== "looks") (m.is = "looks"), (m.since = 0);
        if (m.is === "looks") { h.is = "looks"; h.eyes = w?.mid; return { vx: 0, vz: 0, most: 0, herd: 0, room: 0 }; }
        // grazing: a step or two now and then, a head up now and then
        if (this.t > m.next) { m.next = this.t + 2.5 + 5 * R(); m.way = R() < 0.3 ? 9 : near(0, h.yaw + (R() - 0.5) * 1.6); if (Math.hypot(me.x - m.home[0], me.z - m.home[1]) > 4) m.way = Math.atan2(m.home[0] - me.x, m.home[1] - me.z); }
        if (m.way === 9 || (this.told < 0 && t < 0 && m.next - this.t > 6)) { h.is = "looks"; h.eyes = undefined; return { vx: 0, vz: 0, most: 0, herd: 0, room: 1.8 }; }
        h.is = "grazes"; h.eyes = undefined; const go = m.next - this.t > 1.6 && m.next - this.t < 3.4 ? 0.55 : 0; return { vx: Math.sin(m.way) * go, vz: Math.cos(m.way) * go, most: 0.7, herd: 0, room: 2.6 };
      }
      // it flees: from every wolf near by, the nearest most
      if (run < (m.alarm - this.told) * 0.55) return { vx: 0, vz: 0, most: 0, herd: 0, room: 0 };
      let fx = 0, fz = 0; for (const o of W) { const q = o.mid, dx = me.x - q.x - Math.sin(o.yaw) * o.v * 0.35, dz = me.z - q.z - Math.cos(o.yaw) * o.v * 0.35, e = Math.hypot(dx, dz) || 1; if (e < 45 && !this.role[W.indexOf(o)].done) { const k = (1 - e / 45) ** 2 / e; (fx += dx * k), (fz += dz * k); } }
      const chased = h === this.one, near1 = this.kill ? Math.hypot(me.x - this.kill.x, me.z - this.kill.z) : 99, scared = (this.over >= 0 ? sm(34, 14, d) : sm(48, 26, d)) + (chased && this.over < 0 ? 1 : 0) + (near1 < 30 ? 0.6 : 0); m.fear += (clamp(scared) - m.fear) * (clamp(scared) > m.fear ? 0.2 : 0.006);
      if (this.kill && near1 < 40) { const k = 0.4 / near1; (fx += ((me.x - this.kill.x) / near1) * k * 10 * 0.1), (fz += ((me.z - this.kill.z) / near1) * k); }
      h.eyes = undefined; const most = h.runs * 1.17 * m.slow;
      if (m.fear > 0.24) {
        m.is = "flees"; m.since = 0; h.is = "goes"; const l = Math.hypot(fx, fz); let a = l > 1e-4 ? Math.atan2(fx, fz) : h.yaw; if (run < 1.2) a = this.p.face + near(this.p.face, a) * 0.5;
        // one that is cut off turns sharply as a wolf comes up to it; they are lighter on their feet than who chases them
        if (chased) { m.jink -= 1 / 60; if (d < 4.6 && m.jink < -0.7 && w && !h.busy) { const off = this.from(me.x, me.z)[1], /* (away from the hunter; but who is far beside the run already, back toward it: else it ends out of sight) */ s = Math.abs(off) > 5 ? -Math.sign(off) : near(w.yaw, Math.atan2(me.x - w.x, me.z - w.z)) > 0 ? 1 : -1; m.jink = 0.75; m.way = h.yaw + s * (0.9 + 0.7 * R()); this.puff(h.x, h.z, 0.5, 0.8); if (R() < 0.3 && this.clear(h, 5.5)) h.leap(5.5, 0.55); } if (m.jink > 0) a = m.way; else { a = h.yaw + clamp(near(h.yaw, a), -0.7, 0.7); a += 0.6 * near(a, this.line(me, 0.08)); } h.four.able.lean = m.jink > 0 ? 1.35 : 0.95; }
        if (!chased && run > 1.2) a += 0.3 * near(a, this.line(me, 0.03));
        const v = most * lerp(0.62, 1, clamp(m.fear * 1.3)) * (chased ? (this.caught ? /* (it tires) */ Math.min(this.tries >= this.most ? 0.9 : 1, 1 - 0.2 * sm(0.3, 0.8, run / this.how.long)) : 1) : lerp(0.7, 0.96, sm(2.5, 6.5, run))); return { vx: Math.sin(a) * v, vz: Math.cos(a) * v, most: v, herd: chased ? 0 : 0.8, room: chased ? 2 : 3.1 };
      }
      // it is over for this one: it falls into a trot to the others, stands, looks back, and grazes again
      m.is = "settles"; const dx = cx - me.x, dz = cz - me.z, far = Math.hypot(dx, dz), v = far > 13 ? h.walks * 2.2 : m.since < 2.4 + m.slow ? h.walks * 1.6 : 0, out = Math.hypot(me.x - this.home.x, me.z - this.home.z) > ROOM * 0.9 ? 1 : 0;
      if (v === 0) { h.is = m.since < 9 + 60 * (m.slow - 0.93) ? "looks" : "grazes"; h.eyes = h.is === "looks" ? w?.mid : undefined; return { vx: 0, vz: 0, most: 0, herd: 0, room: 1.7 }; } h.is = "goes"; const a = far > 13 ? Math.atan2(dx, dz) : out ? Math.atan2(this.home.x - me.x, this.home.z - me.z) : h.yaw; return { vx: Math.sin(a) * v, vz: Math.cos(a) * v, most: v, herd: 0.4, room: 2.8 };
    }, ROOM);
    // ---- The wolves.
    if (run > this.how.picks && !this.one) { let best = -1e9; H.forEach((h, i) => { const m = h.mid, [, d] = this.nearest(m, W), edge = Math.hypot(m.x - cx, m.z - cz), s = -d * 0.5 + edge * 0.35 - this.mood[i].slow * 30; if (s > best) (best = s), (this.one = h); }); this.split = this.b; }
    if (this.one && this.over < 0 && this.kill === undefined && run > this.how.long + 3 * (this.most - 1) + (this.caught ? 9 : 0)) this.over = t;
    W.forEach((w, i) => {
      w.seeks = this.kill ?? this.one;
      const r = this.role[i], me = w.mid, S = Math.sin(this.p.face), C = Math.cos(this.p.face); if (t < 0) return;
      if (this.bolted < 0) {
        // up, and low toward them, in a bow whose ends go round; still whenever a head is up near by
        if (t < 0.4 + r.lag * 2) return; w.rest(false); if (w.lying) return; const [h, d] = this.nearest(me, H), seen = H.some((q) => q.is === "looks" && this.told < 0 && Math.hypot(q.x - me.x, q.z - me.z) < 32 && Math.abs(near(q.yaw, Math.atan2(me.x - q.x, me.z - q.z))) < 1.3), tx = cx - S * 9 * (1 - Math.abs(r.side) * 1.1) + C * r.side * 17, tz = cz - C * 9 * (1 - Math.abs(r.side) * 1.1) - S * r.side * 17; w.is = "stalks"; w.eyes = h?.mid; const v = this.told >= 0 || d < 0.85 * this.how.near ? 0 : (this.how.cat ? 0.75 : 1) * (seen ? (this.how.cat ? 0 : 0.7) : d > 24 ? 3.2 : 2.1); w.go(v, Math.atan2(tx - me.x, tz - me.z)); return;
      }
      const one = this.one; w.eyes = undefined;
      if (this.over >= 0 || r.done) {
        // it got away: they fall out of the run one after another, stand and pant, look after it, and go off in a file
        r.tired += 1 / 60; r.done = true; if (r.tired < 0.5 + r.lag) { w.go(w.v * 0.97, w.yaw); return; }
        if (r.tired < 7 + 2 * i) { const stop = r.tired > 1.6 + r.lag * 2; w.is = stop ? "pants" : "goes"; w.eyes = stop ? (r.tired % 5 > 3 ? one?.mid : { x: cx, z: cz }) : undefined; w.go(stop ? 0 : w.walks * 1.3, w.yaw); return; }
        const lead = W[(i + W.length - 1) % W.length], off = this.spot(-95, -20 + 8 * r.side); w.is = "goes"; const to = i === 0 ? off : ([lead.x - Math.sin(lead.yaw) * 3.4, lead.z - Math.cos(lead.yaw) * 3.4] as P2), far = Math.hypot(to[0] - w.x, to[1] - w.z); w.go(i === 0 ? w.walks * 1.9 : clamp(far * 0.9, 0, w.walks * 3), Math.atan2(to[0] - w.x, to[1] - w.z)); return;
      }
      if (this.kill) {
        // they come round it and feed; one looks up now and then
        const k = this.kill, m = k.mid, a = k.lie + (i / W.length) * 6.283 + 0.5, out = k.wide * 0.9 + 0.95 * w.long + (k.long * 0.55 + 0.1) * Math.abs(Math.cos(a - k.lie)), x = m.x + Math.sin(a) * out, z = m.z + Math.cos(a) * out, far = Math.hypot(x - w.x, z - w.z); if (far > 0.55 || w.v > 1.4) { w.is = "goes"; w.go(Math.min(w.runs, far * 1.6 + 0.3), Math.atan2(x - w.x, z - w.z)); } else { w.go(0, Math.atan2(m.x - w.x, m.z - w.z)); w.is = (this.t * 0.13 + r.lag * 3) % 1 > 0.82 ? "looks" : "feeds"; } return;
      }
      w.is = "goes"; if (run < r.lag * 0.7) return; const fresh = this.how.v - this.how.tires * run - 0.05 * Math.abs(r.side), v = w.runs * fresh;
      if (!one || t - this.split < this.how.splits + 0.8 * Math.abs(r.side)) { // into the middle of them, where they are thickest, and so in two they go
        const x = cx + S * 3 + C * r.side * 4, z = cz + C * 3 - S * r.side * 4; w.go(v, Math.atan2(x - me.x, z - me.z)); return; }
      const o = one.mid, d = Math.hypot(o.x - w.x, o.z - w.z), lead = clamp(d / 9, 0, 1.1), rank = W.filter((q) => q !== w && Math.hypot(q.x - o.x, q.z - o.z) < d).length, side = r.side >= 0 ? 1 : -1, wide = rank === 0 ? 0 : (2.5 + 1.6 * rank) * side * sm(2, 9, d), sx = Math.sin(one.yaw), sz = Math.cos(one.yaw), x = o.x + sx * one.v * lead + sz * wide, z = o.z + sz * one.v * lead - sx * wide; let a = Math.atan2(x - w.x, z - w.z);
      // (not through each other)
      for (const q of W) if (q !== w) { const dx = w.x - q.x, dz = w.z - q.z, e = Math.hypot(dx, dz); if (e < 2.6) a += clamp(near(a, Math.atan2(dx, dz)), -1, 1) * (1 - e / 2.6) * 0.8; }
      w.go(rank < 2 && this.tries < this.most + 1 && d < (this.how.cat ? 40 : 22) ? clamp(one.v + 0.9 + 0.12 * d, v * 0.8, w.runs * Math.max(1.36, this.how.v)) : v, a);
      // near enough: it springs. The first ones miss; the last has hold of it, if it is to be so
      const aim = Math.abs(near(w.yaw, Math.atan2(o.x + sx * one.v * 0.35 - w.x, o.z + sz * one.v * 0.35 - w.z)));
      if (rank === 0 && d < 3.6 && aim < 0.5 && t - r.tried > 2 && t - this.last > 1.7 && !w.busy && !one.busy) { r.tried = this.last = t; this.tries++; const last = this.caught && this.tries > this.most; if (last) w.passes = one; w.leap(Math.max(3.2, w.v * 0.5), last ? 0.55 : 0.42, () => { this.puff(w.x, w.z, 0.7, 0.9); if (last && !this.kill) w.passes = undefined; }, false, last ? { body: one, hits: () => { one.fall(near(w.yaw, Math.atan2(one.x - w.x, one.z - w.z)) > 0 ? 1 : -1); this.kill = one; for (let k = 0; k < 12; k++) this.puff(one.x + Math.sin(one.yaw) * k * 0.4 + (R() - 0.5) * 2.4, one.z + Math.cos(one.yaw) * k * 0.4 + (R() - 0.5) * 2.4, 0.35 + 0.4 * R(), 0.8); } } : undefined); if (!last && this.tries >= this.most && !this.caught) this.over = t + 0.8; }
    });
    if (this.kill && !this.kill.lying && this.kill.v > 0.6) { const k = this.kill; if (R() < 0.4) this.puff(k.x + 2 * (R() - 0.5), k.z + 2 * (R() - 0.5), 0.3 + 0.35 * R(), 0.8); }
    if (this.gone) for (const b of this.bodies) if (!b.down) { /* they go on as they do: whoever is out of sight is taken away by the stage */ }
  }
}
/** So far they have run by the best moment (m). */
const goes = (cast: [string, number][]) => { const k = cast.map((c) => c[0]).join(" "); return /coyote|jackal|hyena/.test(k) ? 42 : /horse|cheetah|gazelle/.test(k) ? 34 : /sheep|goat|boar|tapir/.test(k) ? 16 : 25; };
export const hunt: Scene = {
  name: "hunt", size: "great", cast: [[["caribou", 9, 18], ["wolf", 3, 6]], [["hind", 7, 12], ["wolf", 3, 5]], [["zebra", 7, 12], ["lioness", 2, 4]], [["wildebeest", 9, 16], ["lioness", 2, 4]], [["gazelle", 8, 16], ["cheetah", 1, 1]], [["ibex", 6, 11], ["snow-leopard", 1, 1]], [["hind", 5, 9], ["tiger", 1, 1]], [["bison", 8, 14], ["wolf", 4, 6]], [["wildebeest", 9, 15], ["hyena", 3, 6]], [["pronghorn", 7, 12], ["coyote", 2, 4]], [["gazelle", 7, 12], ["jackal", 2, 3]], [["sheep", 7, 12], ["wolf", 2, 4]], [["ibex", 5, 10], ["puma", 1, 1]], [["horse-bay", 5, 10], ["puma", 1, 1]], [["hind", 5, 9], ["bear", 1, 1]], [["ibex", 5, 9], ["bear", 1, 1]], [["hind", 3, 7], ["lynx", 1, 1]], [["hare", 1, 4], ["fox", 1, 1]], [["hare", 2, 4], ["lynx", 1, 1]], [["boar", 1, 3], ["piglet", 3, 6], ["wolf", 3, 5]], [["tapir", 1, 3], ["jaguar", 1, 1]], [["gazelle", 5, 10], ["leopard", 1, 1]], [["gazelle", 3, 8], ["caracal", 1, 1]], [["caribou", 6, 12], ["bear-white", 1, 1]], [["hind", 5, 9], ["leopard", 1, 1]], [["boar", 1, 3], ["piglet", 2, 5], ["tiger", 1, 1]], [["ibex", 6, 11], ["wolf", 3, 5]], [["goat", 5, 9], ["wolf", 2, 4]]], room: ROOM, from: Math.PI / 2, /* (the cats that lie in wait spring near by; a cheetah and the dogs run it down) */ goes, /* (toward us they come larger and larger, and it is caught beside us; the way we go all of them are seen from behind, and longer) */ either: true, long: [38, 55], /* (they keep off our road by themselves (`shy`), so it may be near; hares and piglets are nothing from farther off) */ near: (cast) => (cast.some(([k]) => /hare/.test(k)) ? 10 : cast.some(([k]) => /piglet|cheetah/.test(k)) ? 13 : 16), best: 16,
  // (they go round trees and stones by themselves: what it takes is a stretch before them where one can run, not a bare plain all about. A wide one is better)
  needs: (p, g) => { const S = Math.sin(p.face), C = Math.cos(p.face), h0 = g.height(p.x, p.z), long = goes(p.cast); let bad = 0; for (let i = 0; i < 26; i++) { const a = i * 2.4, r = Math.sqrt((i + 0.5) / 26), on = 0.45 * long + Math.cos(a) * r * (17 + 0.6 * long), side = Math.sin(a) * r * 24, x = p.x + S * on + C * side, z = p.z + C * on - S * side, d = Math.hypot(on, side); if (g.deep(x, z) > 0.25) bad += 1.3; else if (!g.free(x, z, 1.2)) bad += 0.7; else if (Math.abs(g.height(x, z) - h0) > 0.32 * d + 2) bad++; } for (let on = 0; on <= 56; on += 7) for (const side of [-12, 0, 12]) { const x = p.x + S * on + C * side, z = p.z + C * on - S * side, y = g.height(x, z); /* (no cliff) */ if (Math.max(Math.abs(g.height(x + 3, z) - y), Math.abs(g.height(x, z + 3) - y)) > 3.6) return 0; } const u = 1 - bad / 26; return u < 0.5 ? 0 : clamp((u - 0.4) / 0.4); },
  make: (p, g, now) => { const s = new Hunt(p, g); s.live(now); return s; },
};

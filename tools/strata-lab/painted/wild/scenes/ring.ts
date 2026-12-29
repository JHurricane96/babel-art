// Musk oxen and wolves: they graze with their calves among them; wolves come trotting; heads go up, all run together, turn about, and stand shoulder to shoulder, horns out, the calves behind them. The wolves go round and round and look for a gap; one darts in, a bull shoots out at it with its head down and it springs aside. At last a bull goes for them in earnest, and they trot off.
import { clamp } from "../../motion/steer/gaits";
import type { Body } from "../body";
import { BUILDS, SIZE } from "../builds";
import type { Place, Planned, Scene } from "../kinds";
import { type Mind, type P2, Scene0, near, sm } from "../pack";
const ROOM = 48;
interface Ox { b: Body; home: P2; next: number; way: number; /** Where in the ring (radians). */ slot: number; there: boolean; /** Out at a wolf: since when, at which, how far it goes. */ out?: { t: number; at: Body; far: number; from: P2; back: boolean }; alarm: number }
interface Hunter { b: Body; round: number; turn: 1 | -1; far: number; next: number; /** In at them: since when; away again. */ dart: number; fled: number; lag: number }
class Ring extends Scene0 {
  shy = 8;
  long: number; oxen: Ox[] = []; calves: Ox[] = []; wolves: Hunter[] = []; private told = -1; private shut = -1; private darts = 0; private last = 0; private over = -1; private c: P2; private hips: number; private readonly most: number; private loose = -1; private routs = 0;
  constructor(p: Planned, g: Place) {
    super(p, g); const R = this.R; this.most = 3 + Math.floor(R() * 3); this.long = 50; this.c = [p.x, p.z]; const adult = p.cast.find((c) => !/calf|wolf|lion|hyena/.test(c[0]))!, young = p.cast.find((c) => /calf/.test(c[0])), hunt = p.cast.find((c) => /wolf|lion|hyena/.test(c[0]))!, spots: P2[] = [];
    const spot = (a: number, b: number, apart: number): P2 => { let at: P2 = [0, 0]; for (let k = 0; k < 40; k++) { const q = R() * 6.283, d = Math.sqrt(R()); at = [d * Math.cos(q) * a, d * Math.sin(q) * b]; if (spots.every((s) => Math.hypot(s[0] - at[0], s[1] - at[1]) > apart - k * 0.03)) break; } spots.push(at); return this.spot(...at); };
    for (let i = 0; i < adult[1]; i++) { const at = spot(11, 8, 4), b = this.add(adult[0], BUILDS[adult[0]], SIZE[adult[0]] * (0.88 + 0.2 * R()), at, R() * 6.283); b.is = "grazes"; b.four.able = { push: 5, brake: 7, lean: 0.8 }; b.four.eager = 1; this.oxen.push({ b, home: at, next: R() * 5, way: 9, slot: 0, there: false, alarm: 1e9 }); }
    for (let i = 0; i < (young?.[1] ?? 0); i++) { const m = this.oxen[(i * 2) % this.oxen.length], at: P2 = [m.home[0] + 1.9 * Math.cos(m.b.yaw), m.home[1] - 1.9 * Math.sin(m.b.yaw)], b = this.add(young![0], BUILDS[young![0]], SIZE[young![0]] * (0.92 + 0.12 * R()), at, m.b.yaw + 0.5 * (R() - 0.5)); b.four.able = { push: 6, brake: 8, lean: 0.9 }; b.four.eager = 1; this.calves.push({ b, home: at, next: R() * 4, way: 9, slot: i, there: false, alarm: 1e9 }); }
    const s = R() < 0.5 ? 1 : -1; for (let i = 0; i < hunt[1]; i++) { const at = this.spot(-40 - 3.4 * i, 6 * s + (R() - 0.5)), b = this.add(hunt[0], BUILDS[hunt[0]], SIZE[hunt[0]] * (0.92 + 0.14 * R()), at, p.face); b.is = "looks"; b.four.able = { push: 7, brake: 9, lean: 1 }; b.four.eager = 0.4; this.wolves.push({ b, round: 0, turn: s as 1 | -1, far: 8 + 1.4 * R(), next: 0, dart: -1, fled: -1, lag: 0.35 * i }); }
    // (so wide that all stand shoulder to shoulder and the calves have room behind them)
    const o = this.oxen[0].b; this.hips = Math.max(1.5 + 0.35 * this.calves.length, (this.oxen.length * 2.2 * o.wide) / 6.283 - 0.3);
  }
  story() { return `heads up at ${this.told.toFixed(1)}, shut at ${this.shut.toFixed(1)}, ${this.darts} went in, ${this.routs} times a bull came out, off at ${this.over.toFixed(1)}`; }
  about() { const t = this.b, W = this.wolves.map((w) => w.b), near1 = t > 1.5 && (this.over < 0 || t < this.over + 5) ? W : t < 0 ? [] : []; let r = 11; for (const w of near1) r = Math.max(r, Math.min(17, Math.hypot(w.x - this.c[0], w.z - this.c[1]) * 0.9 + 1.5)); return { x: this.c[0], z: this.c[1], r: this.shut > 0 && this.over < 0 ? Math.min(r, 12.5) : r }; }
  says() { const t = this.b; return t < 0 ? "They graze" : this.told < 0 ? "Wolves come" : this.shut < 0 ? "All run together" : this.over < 0 ? (this.oxen.some((o) => o.out && !o.out.back) ? "A bull goes out at them" : "The ring stands") : this.loose < 0 ? "The wolves give up" : "They graze again"; }
  private place(o: Ox): P2 { const r = this.hips + o.b.long; return [this.c[0] + Math.sin(o.slot) * r, this.c[1] + Math.cos(o.slot) * r]; }
  step() {
    const { b: t, R } = this, O = this.oxen, W = this.wolves, [cx, cz] = this.c, closest = (x: number, z: number): [Hunter, number] => W.reduce<[Hunter, number]>((m, w) => { const d = Math.hypot(w.b.x - x, w.b.z - z); return d < m[1] ? [w, d] : m; }, [W[0], 1e9]);
    if (t >= 0 && this.told < 0) { const d = closest(cx, cz)[1]; if (d < 27) { this.told = t; const [w] = closest(cx, cz), wx = w.b.x, wz = w.b.z; for (const o of [...O, ...this.calves]) o.alarm = t + Math.hypot(o.b.x - wx, o.b.z - wz) / 22 - 0.7 + 0.35 * R();
      // where they come together: in the middle of them, and each has the place it is nearest to
      const m = O.reduce((a, o) => [a[0] + o.b.x / O.length, a[1] + o.b.z / O.length], [0, 0]); this.c = [m[0], m[1]]; const S = [...O].sort((a, b) => Math.atan2(a.b.x - m[0], a.b.z - m[1]) - Math.atan2(b.b.x - m[0], b.b.z - m[1])), n = S.length; let best = 0, least = 1e9; const from = Math.atan2(S[0].b.x - m[0], S[0].b.z - m[1]); for (let k = 0; k < 12; k++) { const a = (k / 12) * (6.283 / n); let sum = 0; S.forEach((o, i) => (sum += Math.abs(near(Math.atan2(o.b.x - m[0], o.b.z - m[1]), from + a + (i / n) * 6.283)))); if (sum < least) (least = sum), (best = a); } S.forEach((o, i) => (o.slot = from + best + (i / n) * 6.283)); } }
    if (this.told >= 0 && this.shut < 0 && (O.filter((o) => o.there).length >= O.length - 1 || t > this.told + 11)) (this.shut = t), (this.last = t);
    if (this.over >= 0 && this.loose < 0 && (t > this.over + 9 || closest(cx, cz)[1] > 34)) { this.loose = t; for (const o of [...O, ...this.calves]) (o.next = this.t + 1.5 + 5 * R()), (o.home = [cx + Math.sin(o.slot) * (6 + 5 * R()), cz + Math.cos(o.slot) * (6 + 5 * R())]), (o.there = false); }
    // ---- The herd.
    const grazing = (o: Ox, apart = 2.6): Mind => { const b = o.b, me = b.mid; if (this.t > o.next) { o.next = this.t + 3 + 5 * R(); o.way = R() < 0.3 ? 9 : b.yaw + (R() - 0.5) * 1.6; if (Math.hypot(me.x - o.home[0], me.z - o.home[1]) > 3) o.way = Math.atan2(o.home[0] - me.x, o.home[1] - me.z); } const far = Math.hypot(me.x - o.home[0], me.z - o.home[1]); b.eyes = undefined; if (o.way === 9) { b.is = "looks"; return { vx: 0, vz: 0, most: 0, herd: 0, room: 1.5 }; } if (this.loose >= 0 && far > 3 && t < this.loose + 12) { b.is = "goes"; const a = Math.atan2(o.home[0] - me.x, o.home[1] - me.z), v = this.t < o.next - 6 ? 0 : b.walks * 0.8; return { vx: Math.sin(a) * v, vz: Math.cos(a) * v, most: v, herd: 0, room: apart }; } b.is = "grazes"; const v = o.next - this.t > 1.8 && o.next - this.t < 3.2 ? 0.5 : 0; return { vx: Math.sin(o.way) * v, vz: Math.cos(o.way) * v, most: 0.6, herd: 0, room: apart }; };
    const wild = this.told < 0 || (this.loose >= 0 && t > this.loose);
    if (wild) this.flock([...O, ...this.calves].map((o) => o.b), (_b, i) => grazing(i < O.length ? O[i] : this.calves[i - O.length], i < O.length ? 2.8 : 1.6), ROOM);
    else {
      for (const o of O) {
        const b = o.b, [w] = closest(b.x, b.z); if (t < o.alarm) { b.go(0); continue; } if (t < o.alarm + 0.6 && !o.there) { b.is = "looks"; b.eyes = w.b.mid; b.go(0); continue; }
        if (o.out) { // out at it, head down, a few lengths and no farther: then it stands, tosses its head, and goes back into its place
          const q = o.out; b.seeks = q.back ? undefined : q.at; const gone = Math.hypot(b.x - q.from[0], b.z - q.from[1]); if (!q.back) { b.is = "charges"; b.eyes = q.at.mid; const a = Math.atan2(q.at.x - b.x, q.at.z - b.z); b.go(gone < q.far ? b.runs * 1.12 : 0, gone < q.far ? b.yaw + clamp(near(b.yaw, a), -0.8, 0.8) : b.yaw); if (gone < q.far * 0.9 && R() < 0.12) this.puff(b.x, b.z, 0.35, 0.7); if (gone >= q.far && b.v < 0.25 && t > q.t + 1.6 + q.far * 0.18) q.back = true; continue; }
          b.is = "goes"; b.eyes = undefined; }
        const [px, pz] = this.place(o), d = Math.hypot(px - b.x, pz - b.z); let aim = Math.atan2(px - b.x, pz - b.z);
        // (back to its place round the others, not through them)
        if (o.out) { const a = Math.atan2(b.x - cx, b.z - cz), off = near(a, o.slot), r = this.hips + b.long + 2; if (Math.abs(off) > 0.45 && Math.hypot(b.x - cx, b.z - cz) > this.hips + b.long) { const q = a + clamp(off, -0.6, 0.6); aim = Math.atan2(cx + Math.sin(q) * r - b.x, cz + Math.cos(q) * r - b.z); } }
        if (!o.there) { b.is = d > 2.5 ? "goes" : "looks"; b.eyes = d > 2.5 ? undefined : w.b.mid; if (d < 0.75) { b.go(0, o.slot); if (Math.abs(near(b.yaw, o.slot)) < 0.45) (o.there = true), (o.out = undefined); } else b.go(clamp(d * 1.5, 0.9, o.out ? b.walks * 1.7 : b.runs * 0.92), aim); }
        else { b.is = "looks"; const mine = near(o.slot, Math.atan2(w.b.x - cx, w.b.z - cz)); b.eyes = w.b.mid; b.go(d > 1.1 ? 0.6 : 0, d > 1.1 ? aim : o.slot + clamp(mine, -0.28, 0.28)); }
      }
      this.calves.forEach((o, i) => { const b = o.b, n = this.calves.length, a = (i / n) * 6.283 + 0.6, r = n > 1 ? this.hips * 0.42 : 0, px = cx + Math.sin(a) * r + Math.sin(a + 1.6) * 0.3, pz = cz + Math.cos(a) * r + Math.cos(a + 1.6) * 0.3, [w] = closest(cx, cz); if (t < o.alarm) return b.go(0); const d = Math.hypot(px - b.x, pz - b.z); b.is = d > 1 ? "goes" : "looks"; b.eyes = d > 1 ? undefined : w.b.mid; b.go(d > 0.45 ? clamp(d * 1.4, 0.5, b.runs) : 0, d > 0.45 ? Math.atan2(px - b.x, pz - b.z) : a + 0.4 * Math.sin(t * 0.4 + i)); });
    }
    // ---- The wolves.
    if (this.shut >= 0 && this.over < 0 && t > this.last + 2.4 && !W.some((w) => w.dart >= 0) && !O.some((o) => o.out && !o.out.back)) { this.last = t; const last = this.darts >= this.most, w = W[Math.floor(R() * W.length)]; if (last) { // one bull has had enough: it comes out for good, and they go
        const o = O.reduce((m, q) => (Math.abs(near(q.slot, Math.atan2(w.b.x - cx, w.b.z - cz))) < Math.abs(near(m.slot, Math.atan2(w.b.x - cx, w.b.z - cz))) ? q : m)); if (o.there) { o.out = { t, at: w.b, far: 11 + 4 * R(), from: [o.b.x, o.b.z], back: false }; o.there = false; this.over = t + 0.7; this.routs++; for (const q of W) q.fled = t + 0.1 + 0.5 * R(); } } else (w.dart = t), this.darts++; }
    W.forEach((w, i) => {
      const b = w.b, dx = b.x - cx, dz = b.z - cz, far = Math.hypot(dx, dz), a = Math.atan2(dx, dz); if (t < 0) return b.go(0); b.eyes = undefined;
      if (this.over >= 0 && t > w.fled + 1.3) { // off, one behind the other, one or two of them looking back
        const s = near(this.p.face, a) > 0 ? 1 : -1, lead = W[i - 1]?.b, to: P2 = i === 0 ? this.spot(60, s * 70) : [lead.x - Math.sin(lead.yaw) * 3.4, lead.z - Math.cos(lead.yaw) * 3.4], d = Math.hypot(to[0] - b.x, to[1] - b.z); b.is = "goes"; let q = Math.atan2(to[0] - b.x, to[1] - b.z); if (far < 13) q = a + clamp(near(a, q), -1.1, 1.1); if (t % 6 > 4.6 && i % 2) b.eyes = { x: cx, z: cz }; const hot = O.some((o) => o.out && !o.out.back && Math.hypot(o.b.x - b.x, o.b.z - b.z) < 7); b.go(hot ? b.runs * 1.15 : i === 0 ? b.walks * 2.1 : clamp(d * 0.9, 0.5, b.walks * 3.4), q); return; }
      const bull = O.find((o) => o.out && !o.out.back && Math.hypot(o.b.x - b.x, o.b.z - b.z) < 7.5); if (bull && w.fled < 0) { w.fled = t; w.dart = -1; const s = near(bull.b.yaw, Math.atan2(b.x - bull.b.x, b.z - bull.b.z)) > 0 ? 1 : -1; b.go(b.runs, bull.b.yaw + s * 0.9); if (Math.abs(near(b.yaw, a)) < 1.3 && this.clear(b, 3)) b.leap(3, 0.35); this.puff(b.x, b.z, 0.4, 0.8); }
      if (w.fled >= 0 && (t < w.fled + 1.4 || far < w.far - 1.5)) { b.is = "goes"; const q = bull ? Math.atan2(b.x - bull.b.x, b.z - bull.b.z) : a; const to = a + clamp(near(a, q), -0.8, 0.8) + 0.4 * w.turn; /* (round on its hind legs first, and then away) */ b.go(Math.abs(near(b.yaw, to)) > 1.1 ? 1.6 : b.runs * (far > w.far + 4 ? 0.5 : 1.05), to); if (t > w.fled + 1.4 && far > w.far - 1.5) w.fled = -1; return; } if (this.over < 0) w.fled = -1;
      if (this.told < 0 || far > 17) { const v = t < w.lag ? 0 : b.walks * 2.4, s = Math.atan2(cx - b.x + Math.cos(a) * 9 * w.turn, cz - b.z - Math.sin(a) * 9 * w.turn); b.is = v ? "goes" : "looks"; b.go(v, s); return; }
      if (w.dart >= 0) { // in, low, at a gap; and out again before the horns
        const o = O.reduce((m, q) => (Math.hypot(q.b.x - b.x, q.b.z - b.z) < Math.hypot(m.b.x - b.x, m.b.z - b.z) ? q : m)), d = Math.hypot(o.b.x - b.x, o.b.z - b.z); b.is = "stalks"; b.go(b.runs * clamp((far - this.hips - 2) * 0.16, 0.3, 0.85), a + Math.PI + 0.12 * w.turn); if (d < 6.2 && o.there && !O.some((q) => q.out)) { o.out = { t, at: b, far: 2.6 + 3 * R(), from: [o.b.x, o.b.z], back: false }; o.there = false; this.routs++; } if (d < 4.7 || t > w.dart + 3) (w.dart = -1), (w.fled = t); return; }
      // round them at a trot, stopping now and then to look; whoever comes too near the one before it slows down
      if (this.t > w.next) { w.next = this.t + 2.5 + 4 * R(); w.round = R() < 0.3 ? 0 : 1; if (R() < 0.12) w.turn = -w.turn as 1 | -1; }
      const ahead = W.some((q) => q !== w && Math.hypot(q.b.x - b.x, q.b.z - b.z) < 3.4 && near(a, Math.atan2(q.b.x - cx, q.b.z - cz)) * w.turn > 0), v = this.shut < 0 ? b.walks * 2 : w.round === 0 ? 0 : b.walks * (ahead ? 0.9 : 2.1), tang = a + w.turn * (Math.PI / 2 + clamp((far - w.far) * 0.28, -0.9, 0.9)); b.is = v ? "goes" : i % 2 ? "stalks" : "looks"; b.eyes = { x: cx, z: cz }; b.go(v, v ? tang : a + Math.PI + 0.5 * w.turn);
    }); void sm;
  }
}
export const ring: Scene = {
  name: "ring", size: "great", cast: [[["muskox", 7, 11], ["muskox-calf", 1, 3], ["wolf", 4, 6]]], room: ROOM, near: 24, long: [42, 60], best: 14,
  needs: (p, g) => { let bad = 0; const h0 = g.height(p.x, p.z); for (let i = 0; i < 20; i++) { const a = i * 2.4, r = 0.55 * ROOM * Math.sqrt((i + 0.5) / 20), x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r; if (g.deep(x, z) > 0.2 || !g.free(x, z, 1.2) || Math.abs(g.height(x, z) - h0) > 0.28 * r + 1.6) bad++; } const u = 1 - bad / 20; return u < 0.6 ? 0 : Math.min(1, (u - 0.45) / 0.4); },
  make: (p, g, now) => { const s = new Ring(p, g); s.live(now); return s; },
};

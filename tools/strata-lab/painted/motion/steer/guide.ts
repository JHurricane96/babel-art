// Somebody who goes along a way by themselves: at a wished pace, over gaps from stone to stone, to a stand where they are told to, and turned toward what there is to see. It steers a mover (mover.ts) as a person at the keys would, sixty times a second.
// (Until 2026-12-26 recorded steps were chosen one after the other, and one saw the seams.) Lengths in metres of a body 1.75 m tall; `size` says how many metres of the world that is: somebody larger moves more slowly, by the root of their size.
import { type Arm, BODY, type Gap, type Joint, type Pose, type V3 } from "../stride";
import { Drawn } from "./drawn";
import { clamp, lerp, soft } from "./gaits";
import { reaches, upward } from "./leap";
import { Mover, turned } from "./mover";
type M3 = [V3, V3, V3];
const TICK = 1 / 60, RAD = Math.PI / 180, add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k], dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = (a: V3): V3 => mul(a, 1 / (Math.hypot(...a) || 1)), cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], near = (a: number, b: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a));
const by = (r: M3, v: V3): V3 => [0, 1, 2].map((i) => r[0][i] * v[0] + r[1][i] * v[1] + r[2][i] * v[2]) as V3, blend = (a: M3, b: M3, k: number): M3 => { const x = add(mul(a[0], 1 - k), mul(b[0], k)), y = unit(add(mul(a[1], 1 - k), mul(b[1], k))), u = unit(sub(x, mul(y, dot(x, y)))); return [u, y, cross(u, y)]; };
/** How strong a leap a gap takes, and how fast one has to be for it (m/s). */
const asks = (g: Gap) => { const D = Math.hypot(g.b.x - g.a.x, g.b.z - g.a.z), much = clamp((D - 0.9) / 2.2, 0.12, 1), F = 0.2 * upward(much) + 0.02; return { D, much, need: clamp((D - 0.42 - reaches(2, much)) / F, 1, 4.8) }; };
export class Guide {
  readonly slow: number; readonly m: Mover; private shown: Drawn; private t0 = 0; private began = false;
  /** How far along the way they are; the gaps that are still to come; where each foot has come down. */
  s = 0; gaps: Gap[] = []; contacts: { x: number; z: number; foot: 0 | 1 }[] = [];
  /** How careful they go: stooped, and with bent knees (0 to 1). */ careful = 0;
  may?: (g: Gap) => 0 | 1 | 2;
  face?: (t: number) => number | undefined;
  /** Where along the way they are to come to a stand, if they are to. */ until?: () => number | undefined;
  gaze?: (t: number) => { much: number; right: number; up: number } | undefined;
  arms?: (t: number, side: "right" | "left") => { much: number; arm: Arm } | undefined;
  grip?: (t: number, side: "right" | "left") => { much: number; at: V3 } | undefined;
  /** How surely one is told to go on (for `still`). */ private asks = 0; private over?: Gap; private set?: 0 | 1; private metres: { t: number; s: number }[] = [];
  constructor(readonly seed: number, readonly size: number, private ground: (x: number, z: number) => number, private at: (s: number) => [number, number], public lane: (s: number) => number = () => 0) { this.slow = Math.sqrt(size); this.m = new Mover((x, z) => this.ground(x, z), seed); this.shown = new Drawn(this.m); this.shown.keeps = 1.6; }
  get v() { return this.m.v; }
  /** They stand, and are not about to go. */
  get still() { return this.m.rests && !this.m.leaping && this.asks < 0.06; }
  private place(s: number): { x: number; z: number; yaw: number } { const [ax, az] = this.at(s - 0.5), [bx, bz] = this.at(s + 0.5), [x, z] = this.at(s), yaw = Math.atan2(bx - ax + 1e-9, bz - az), l = this.lane(s), turn = Math.atan2(this.lane(s + 0.4) - this.lane(s - 0.4), 0.8); return { x: x + Math.cos(yaw) * l, z: z - Math.sin(yaw) * l, yaw: yaw + turn }; }
  /** They are there at once (a moment of the world, `t`), and stand. */
  begin(t: number, s: number) { const p = this.place(s); this.s = s; this.t0 = t - this.m.t * this.slow; this.m.aim = undefined; this.over = this.set = undefined; this.m.gather = 0; this.m.put(p.x, p.z, p.yaw); this.shown.fresh(); this.metres = [{ t: t - 1, s }, { t, s }]; this.contacts = []; this.kept = []; this.began = true; }
  private own(t: number) { return (t - this.t0) / this.slow; }
  metre(t: number) { const M = this.metres; let i = M.length - 1; while (i > 1 && M[i - 1].t > t) i--; const a = M[i - 1], b = M[i]; return a && b && b.t > a.t ? a.s + (b.s - a.s) * clamp((t - a.t) / (b.t - a.t)) : this.s; }
  /** Reckons on until every moment up to `t` is known. */
  plan(t: number, want: (t: number, s: number) => number) { if (!this.began) this.begin(t, this.s); for (let i = 0; i < 4000 && this.shown.known < this.own(t); i++) this.tick(want); while (this.metres.length > 200 && this.metres[2].t < t - 2) this.metres.shift(); while (this.contacts.length > 60) this.contacts.shift(); }
  private tick(want: (t: number, s: number) => number) {
    const m = this.m, t = this.t0 + m.t * this.slow; while (this.gaps.length && !this.over && this.gaps[0].s1 <= this.s) this.gaps.shift();
    const g = this.gaps[0], /* (in real metres: the way's own are stretched where it bends toward the edge) */ left = g ? (g.s0 - this.s < 9 && !this.over ? this.toEdge(g) : g.s0 - this.s) : Infinity, /* (whoever is too near the edge to stop goes on) */ may = g && left < 6 ? (this.sure === g ? 2 : (this.may?.(g) ?? 2)) : 2, u = this.until?.(); let v = Math.max(0, want(t + 0.2 * this.slow, this.s)) * this.slow, rest = u === undefined ? Infinity : u - this.s;
    if (g && may && left < 0.476 * m.v + 0.85) this.sure = g;
    if (g && !may) rest = Math.min(rest, left - /* (as far back as it takes to run up) */ clamp(0.62 * asks(g).need, 0.35, Math.max(0.35, g.before - 0.35)));
    // (coming to a stand takes half a second and more: mover.ts)
    const stops = rest < 0.476 * m.v + 0.057 * Math.max(0, m.a) + (m.rests ? 0.22 : 0.02); if (rest < 5) v = stops ? 0 : clamp(0.9 + 0.9 * rest, 0, Math.max(v, 0.9)); this.asks = v; m.aim = undefined; m.quick = 1; const held = !this.over && this.set !== undefined && !m.feet[this.set].down; if (!this.over && !held) this.set = undefined; else if (this.over && !m.leaping && this.set !== undefined && m.t > this.since + 0.72) (this.over = this.set = undefined), this.gaps.shift(); let gather = 0.3 * this.careful, yaw: number;
    if (this.over) { yaw = this.over.yaw; if (!m.leaping && this.set === undefined) { this.over = undefined; this.gaps.shift(); } }
    else if (g && may && v > 0 && left < 8) {
      // the gap: how strong a leap it takes, how fast one has to be for it, and which footfall is the last before it
      const { D, much, need } = asks(g), most = Math.max(need, (D - 0.5) / 0.34); if (left < 0.6 + 1.5 * need) v = Math.max(v, need + 0.15); if (left < Math.max(3.6, 1.8 + 1.4 * m.v)) v = Math.min(v, most, need + 0.8);
      const T = m.stride, falls = ([0, 1] as const).flatMap((f) => [0, 1, 2].map((k) => ({ f, t: m.comes(f) + k * T }))).filter((q) => q.t > 0.03).sort((a, b) => a.t - b.t).slice(0, 5).map((q) => { const go = 0.5 * (m.v + Math.min(v, m.v + 1.5 * q.t)) * q.t; return { ...q, go, off: left - go - m.ahead }; });
      /* (a foot can be set farther ahead than it would come, but one that comes down under the body has no time to push) */ const bad = (q: { off: number }) => (q.off < 0 ? (-1.5 - 0.35 * m.v) * q.off : q.off); let best = falls[0]; for (const q of falls) if (bad(q) < bad(best) - 0.02) best = q; if (best !== falls[0] && falls[0].off < 0.12) best = falls[0];
      if (left < 1.6 + 1.3 * m.v) { const r = clamp((left - m.ahead) / Math.max(0.1, best.go), 0.5, 1.8); v *= clamp(r ** 0.6, 0.74, 1.3); m.quick = clamp(r ** -0.5, 0.82, 1.24); } if (best.t < 0.5) gather = Math.max(gather, much > 0.2 ? 0.35 + 0.65 * much : 0);
      // (once a foot is on its way there it stays with it)
      if (held) m.aim = { f: this.set!, x: g.a.x, z: g.a.z };
      else if (best === falls[0] && !m.feet[best.f].down && best.t < 0.62 && !m.rests) { const k = best.f; m.aim = { f: k, x: g.a.x, z: g.a.z }; if (this.set !== k) this.set = k; }
      yaw = Math.atan2(g.a.x - m.x, g.a.z - m.z); if (left < 0.8) yaw = near(yaw, g.yaw) * 0.5 + yaw * 0.5; if (left < 0.45) yaw = g.yaw; if (left > 2) yaw = this.ahead();
      this.leaping = { much, g };
    } else yaw = this.ahead();
    if (v < 0.05 && m.v < 0.3) { const f = this.face?.(t); yaw = f ?? this.place(this.s).yaw; if (m.rests && Math.abs(near(m.yaw, yaw) - m.yaw) < 0.12) yaw = m.yaw; }
    m.gather = gather; const was = [m.feet[0].down, m.feet[1].down], x = m.x, z = m.z, p = this.place(this.s); this.shown.step(TICK, { v, yaw });
    for (const f of [0, 1] as const) if (m.feet[f].down && !was[f]) {
      this.contacts.push({ x: m.feet[f].x, z: m.feet[f].z, foot: f }); if (this.set === f && this.leaping && !this.over) { m.aim = undefined; m.leap(this.leaping.much, this.leaping.g.b); this.over = this.leaping.g; this.since = m.t; } }
    if (this.set !== undefined && this.over && m.leaping) this.set = undefined;
    { const c = Math.cos(p.yaw), s = Math.sin(p.yaw); void x, z; this.s += clamp((m.x - p.x) * s + (m.z - p.z) * c, -0.1, 0.4); } this.metres.push({ t: this.t0 + m.t * this.slow, s: this.s });
  }
  /** A gap they will leap over whatever comes. */ private sure?: Gap;
  private toEdge(g: Gap) { const x = g.a.x - this.m.x, z = g.a.z - this.m.z, d = Math.hypot(x, z), on = Math.sin(g.yaw) * x + Math.cos(g.yaw) * z; return on < 0 ? on : lerp(on, d, soft(0.5, 1.6, d)); }
  private since = 0; private leaping?: { much: number; g: Gap };
  /** Toward the way a little ahead of them. */
  private ahead() { const m = this.m, q = this.place(this.s + 0.6 + 0.4 * m.v), dx = q.x - m.x, dz = q.z - m.z; return Math.hypot(dx, dz) > 0.2 ? Math.atan2(dx, dz) : q.yaw; }
  /** Where the hips are; which way they go. */
  hips(t: number): V3 { const o = this.raw(t); return [o.at[0], o.at[1] + BODY.stand, o.at[2]]; }
  heading(t: number) { return this.raw(t).yaw; }
  private kept: { t: number; o: Pose }[] = [];
  private raw(t: number): Pose { const was = this.kept.find((q) => q.t === t); if (was) return was.o; const o = this.shown.pose(this.own(t)); if (this.own(t) > this.shown.known + 1e-6) return o; this.kept.push({ t, o }); if (this.kept.length > 12) this.kept.shift(); return o; }
  forget() { this.kept = []; }
  /** Every joint at a moment; and what head and hands do beside: look at something, point, take hold. */
  pose(t: number): Pose {
    const o = this.raw(t), look = this.gaze?.(t); let head = o.head; if (look && look.much > 0.001) { const r = head.r as M3, a = Math.atan2(r[0][2], r[0][0]), b = Math.asin(clamp(r[0][1], -1, 1)), k = look.much; head = { p: head.p, r: turned((a + (look.right - a) * k) / RAD, -(b + (look.up - b) * k) / RAD, Math.asin(clamp(r[1][2], -1, 1)) / RAD) }; }
    const upper = [...o.upper] as [Joint, Joint], fore = [...o.fore] as [Joint, Joint];
    for (const f of [0, 1] as const) {
      const side = f ? "left" : "right", own = this.arms?.(t, side), hold = this.grip?.(t, side), z = f ? -1 : 1, sp = upper[f].p, C = o.chest.r as M3;
      if (own && own.much > 0.001) { const [up, out, bend] = own.arm, d = unit([Math.sin(up * RAD), -Math.cos(up * RAD) * Math.cos(out * RAD), z * Math.sin(out * RAD)]), x0: V3 = unit([1, 0, -z * 0.3]), xu = unit(sub(x0, mul(d, dot(x0, d)))), fd = unit(add(mul(d, Math.cos(bend * RAD)), mul(xu, Math.sin(bend * RAD)))), frame = (q: V3, x: V3): M3 => { const y = mul(unit(by(C, q)), -1), u = unit(by(C, x)); return [u, y, cross(u, y)]; }, U = blend(upper[f].r as M3, frame(d, xu), own.much), W = blend(fore[f].r as M3, frame(fd, sub(mul(xu, Math.cos(bend * RAD)), mul(d, Math.sin(bend * RAD)))), own.much); upper[f] = { p: sp, r: U }; fore[f] = { p: add(sp, by(U, [0, -BODY.upper, 0])), r: W }; }
      if (hold && hold.much > 0.001) {
        // (the hand is there: elbow down and out)
        const A = BODY.upper, B = BODY.fore, now = add(fore[f].p, by(fore[f].r as M3, [0, -B, 0])), k = soft(0, 1, hold.much), e = sub(add(mul(now, 1 - k), mul(hold.at, k)), sp), l = clamp(Math.hypot(...e), 0.12, (A + B) * 0.985), n = unit(e), was = sub(fore[f].p, sp), pole0 = add(mul(unit(was), 1 - k), mul(unit([-0.35, -0.75, z * 0.55]), k)), pole = unit(sub(pole0, mul(n, dot(pole0, n)))), c = clamp((A * A + l * l - B * B) / (2 * A * l), -1, 1), ud = add(mul(n, c), mul(pole, Math.sqrt(1 - c * c))), el = add(sp, mul(ud, A)), fd = unit(sub(add(sp, mul(n, l)), el)), axis = unit(cross(ud, fd)), hung = (q: V3): M3 => { const y = mul(q, -1); return [unit(cross(y, axis)), y, axis]; };
        upper[f] = { p: sp, r: k < 1 ? blend(upper[f].r as M3, hung(ud), k) : hung(ud) }; fore[f] = { p: el, r: k < 1 ? blend(fore[f].r as M3, hung(fd), k) : hung(fd) };
      }
    }
    return { ...o, head, upper, fore };
  }
}

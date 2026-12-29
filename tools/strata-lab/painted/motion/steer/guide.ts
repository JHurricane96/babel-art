// Somebody who goes along a way by themselves: at a wished pace, over gaps from stone to stone, to a stand where they are told to, and turned toward what there is to see. It steers a mover (mover.ts) as a person at the keys would, sixty times a second.
// (Until 2026-12-26 recorded steps were chosen one after the other, and one saw the seams.) Lengths in metres of a body 1.75 m tall; `size` says how many metres of the world that is: somebody larger moves more slowly, by the root of their size.
import { type Arm, BODY, type Gap, type Joint, type Pose, type V3 } from "../stride";
import { Drawn } from "./drawn";
import { clamp, lerp, soft } from "./gaits";
import { over, reaches, upward } from "./leap";
import { Mover, turned } from "./mover";
type M3 = [V3, V3, V3];
/** So far before and after a place it is asked which way the way goes there (m of the body). */
const TURN = 2.2;
const TICK = 1 / 60, RAD = Math.PI / 180, add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k], dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = (a: V3): V3 => mul(a, 1 / (Math.hypot(a[0], a[1], a[2]) || 1)), cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], near = (a: number, b: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a));
const by = (r: M3, v: V3): V3 => [r[0][0] * v[0] + r[1][0] * v[1] + r[2][0] * v[2], r[0][1] * v[0] + r[1][1] * v[1] + r[2][1] * v[2], r[0][2] * v[0] + r[1][2] * v[1] + r[2][2] * v[2]], blend = (a: M3, b: M3, k: number): M3 => { const x = add(mul(a[0], 1 - k), mul(b[0], k)), y = unit(add(mul(a[1], 1 - k), mul(b[1], k))), u = unit(sub(x, mul(y, dot(x, y)))); return [u, y, cross(u, y)]; };
/** How strong a leap a gap takes, and how fast one has to be for it (m/s). */
const asks = (g: Gap, pull: number) => { const D = Math.hypot(g.b.x - g.a.x, g.b.z - g.a.z), much = clamp((D - 0.8) / 1.7, 0.1, 1), rise = g.b.y - g.a.y, up = over(upward(much, pull), rise, pull), F = (1.04 * up + Math.sqrt(Math.max(0.5, up * up - 2 * pull * rise))) / pull; /* (the push itself adds to the speed) */ return { D, much, need: clamp((D - 0.42 - reaches(3, much)) / F - 0.3 - 0.6 * much, 1, 4.6) }; };
export class Guide {
  readonly slow: number; readonly m: Mover; private shown: Drawn; private t0 = 0; private began = false;
  /** How far along the way they are; the gaps that are still to come; where each foot has come down. */
  s = 0; gaps: Gap[] = []; contacts: { x: number; z: number; yaw: number; foot: 0 | 1 }[] = [];
  /** Told of each landing: when, where (body metres), how hard, which way they go. */ landed?: (t: number, x: number, y: number, z: number, much: number, yaw: number) => void;
  /** How careful they go: stooped, and with bent knees (0 to 1). */ careful = 0;
  may?: (g: Gap) => 0 | 1 | 2;
  face?: (t: number) => number | undefined;
  /** Where along the way they are to come to a stand, if they are to. */ until?: () => number | undefined;
  gaze?: (t: number) => { much: number; right: number; up: number } | undefined;
  arms?: (t: number, side: "right" | "left") => { much: number; arm: Arm } | undefined;
  /** `ahead`: how far ahead of the hips the hand is as it swings by itself. */ grip?: (t: number, side: "right" | "left", ahead: number) => { much: number; at: V3 } | undefined;
  /** How surely one is told to go on (for `still`). */ private asks = 0; private over?: Gap; private set?: 0 | 1; private metres: { t: number; s: number }[] = [];
  constructor(readonly seed: number, readonly size: number, private ground: (x: number, z: number) => number, private at: (s: number) => [number, number], public lane: (s: number) => number = () => 0) { this.slow = Math.sqrt(size); this.m = new Mover((x, z) => this.ground(x, z), seed); /* (half as fine as for the keys: nobody sees it, and there are three) */ this.m.struck = (x, y, z, much) => this.landed?.(this.t0 + this.m.t * this.slow, x, y, z, much, this.m.yaw); this.m.fine = 120; this.m.pull = 9.81 * size * 1.15; this.shown = new Drawn(this.m); this.shown.keeps = 1.6; }
  get v() { return this.m.v; }
  /** They stand, and are not about to go. */
  get still() { return this.m.rests && !this.m.leaping && this.asks < 0.06; }
  /** Where they are to be at a metre of the way, and which way they go there. (Beside the way round a sharp bend the next place lay behind them, on the inner side of it, for what is beside turned within a metre: one of the three went round and round it, we waited for him, and the walk
   * crawled for as long as one looked on: the tester, 2026-12-27, great canyon of 31 December. So the side turns over some metres, but not by a gap, where every step counts.) */
  private place(s: number): { x: number; z: number; yaw: number } {
    const g = this.gaps[0], l = this.lane(s), r = !g || this.over ? (this.over ? 0.5 : TURN) : clamp(g.s0 - s - 3, 0.5, TURN), [ax, az] = this.at(s - r), [bx, bz] = this.at(s + r), [x, z] = this.at(s), yaw = Math.atan2(bx - ax + 1e-9, bz - az), turn = Math.atan2(this.lane(s + 0.4) - this.lane(s - 0.4), 0.8);
    return { x: x + Math.cos(yaw) * l, z: z - Math.sin(yaw) * l, yaw: yaw + turn };
  }
  /** So far before a gap one stands who is to leap over it. */
  runUp(g: Gap) { return clamp(0.62 * asks(g, this.m.pull).need, 0.35, Math.max(0.35, g.before - 0.35)); }
  /** They are there at once (a moment of the world, `t`), and stand. */
  begin(t: number, s: number) { const p = this.place(s); this.s = s; this.t0 = t - this.m.t * this.slow; this.m.aim = undefined; this.over = this.set = this.last = this.sure = undefined; this.m.level = undefined; this.m.gather = 0; this.m.put(p.x, p.z, p.yaw); this.shown.fresh(); this.metres = [{ t: t - 1, s }, { t, s }]; this.contacts = []; this.kept = []; this.began = true; }
  private own(t: number) { return (t - this.t0) / this.slow; }
  metre(t: number) { const M = this.metres; let i = M.length - 1; while (i > 1 && M[i - 1].t > t) i--; const a = M[i - 1], b = M[i]; return a && b && b.t > a.t ? a.s + (b.s - a.s) * clamp((t - a.t) / (b.t - a.t)) : this.s; }
  /** Reckons on until every moment up to `t` is known. */
  plan(t: number, want: (t: number, s: number) => number) { if (!this.began) this.begin(t, this.s); for (let i = 0; i < 4000 && this.shown.known < this.own(t); i++) this.tick(want); while (this.metres.length > 200 && this.metres[2].t < t - 2) this.metres.shift(); while (this.contacts.length > 60) this.contacts.shift(); }
  private tick(want: (t: number, s: number) => number) {
    const m = this.m, t = this.t0 + m.t * this.slow; while (this.gaps.length && !this.over && this.gaps[0].s1 <= this.s) this.gaps.shift();
    const g = this.gaps[0], /* (in real metres: the way's own are stretched where it bends toward the edge) */ left = g ? (g.s0 - this.s < 9 && !this.over ? this.toEdge(g) : g.s0 - this.s) : Infinity, /* (whoever is too near the edge to stop goes on) */ may = g && left < 6 ? (this.sure === g ? 2 : (this.may?.(g) ?? 2)) : 2, u = this.until?.(); let v = Math.max(0, want(t + 0.2 * this.slow, this.s)) * this.slow, rest = u === undefined ? Infinity : u - this.s;
    if (g && may && left < 0.476 * m.v + 0.85) this.sure = g;
    if (g && !may) rest = Math.min(rest, left - this.runUp(g));
    else if (g && this.sure === g && !this.over) (v = Math.max(v, asks(g, m.pull).need)), (rest = Infinity);
    // (coming to a stand takes half a second and more: mover.ts)
    const stops = rest < 0.476 * m.v + 0.057 * Math.max(0, m.a) + (m.rests ? 0.22 : 0.02); if (rest < 5) v = stops ? 0 : clamp(0.9 + 0.9 * rest, 0, Math.max(v, 0.9)); { const l = this.last; m.level = g && !this.over && left < 1.4 + 0.45 * m.v ? g.a.y : l && this.s < l.s1 + 1.2 ? l.b.y : undefined; }
    this.asks = v; m.aim = undefined; m.quick = 1; m.eager = 1; if (!this.over) this.set = undefined; else if (this.over && !m.leaping && this.set !== undefined && m.t > this.since + 0.72) (this.over = this.set = undefined), this.gaps.shift(); let gather = 0.07 * this.careful, yaw: number;
    if (this.over) { yaw = this.over.yaw; if (!m.leaping && this.set === undefined) { this.over = undefined; this.gaps.shift(); } }
    else if (g && may && v > 0 && left < 8) {
      // the gap: how strong a leap it takes, how fast one has to be for it, and which footfall is the last before it
      const { much, need } = asks(g, m.pull), most = need + 1; m.eager = 1.3; if (left < 0.6 + 1.5 * need) v = Math.max(v, need + 0.15); if (left < Math.max(3.6, 1.8 + 1.4 * m.v)) v = Math.min(v, most, need + 0.8);
      // so many steps are left to the edge, all as long as each other and as near as can be to their own: quicker or slower ones make up for the rest
      const ux = Math.sin(g.yaw), uz = Math.cos(g.yaw), to = (q: { x: number; z: number }) => ux * (g.a.x - q.x) + uz * (g.a.z - q.z), was = this.contacts[this.contacts.length - 1], stood = m.rests ? undefined : was, R = stood ? to(stood) : left, own = Math.max(0.42, 0.5 * m.g.T * Math.max(m.v, 0.75 * Math.min(v, m.v + 0.9)));
      if (stood && R < 0.36 * own && /* (whoever has stepped a little past it leaps from there) */ R > -0.42 && m.feet[was.foot].down) this.go(g, much);
      else if (R < 4.6 * own) {
        const n = this.steps && this.steps.g === g && this.steps.of === was ? this.steps.n : Math.max(1, Math.round(R / own)), L = R / n, f = (m.rests || !was ? undefined : 1 - was.foot) as 0 | 1 | undefined; this.steps = { g, of: was, n }; m.quick = clamp((0.5 * m.g.T * Math.max(0.5, m.v)) / L, 0.76, 1.5);
        if (f !== undefined && !m.feet[f].down) { const k = R - L, nx = uz, nz = -ux, side = (f ? -0.045 : 0.045) + (nx * (m.x - g.a.x) + nz * (m.z - g.a.z)) * ((n - 1) / n); m.aim = { f, x: g.a.x - ux * k + nx * side, z: g.a.z - uz * k + nz * side }; if (n === 1) this.set = f; }
        if (n <= 2) gather = Math.max(gather, n === 1 ? 0.45 + 0.55 * much : 0.15 + 0.35 * much);
      }
      yaw = Math.atan2(g.a.x - m.x, g.a.z - m.z); if (left < 0.8) yaw = near(yaw, g.yaw) * 0.5 + yaw * 0.5; if (left < 0.45) yaw = g.yaw; if (left > 2) yaw = this.ahead();
      this.leaping = { much, g };
    } else yaw = this.ahead();
    if (v < 0.05 && m.v < 0.3) { const f = this.face?.(t); yaw = f ?? this.place(this.s).yaw; if (m.rests && Math.abs(near(m.yaw, yaw) - m.yaw) < 0.12) yaw = m.yaw; }
    m.gather = gather; const was = [m.feet[0].down, m.feet[1].down], x = m.x, z = m.z, p = this.place(this.s); this.shown.step(TICK, { v, yaw });
    for (const f of [0, 1] as const) if (m.feet[f].down && !was[f]) {
      this.contacts.push({ x: m.feet[f].x, z: m.feet[f].z, yaw: m.feet[f].yaw, foot: f }); if (this.set === f && this.leaping && !this.over) this.go(this.leaping.g, this.leaping.much); }
    if (this.set !== undefined && this.over && m.leaping) this.set = undefined;
    { const c = Math.cos(p.yaw), s = Math.sin(p.yaw); void x, z; /* (whoever goes gets on, whichever way they are turned: nobody goes round and round a place) */ const least = !g && !this.over && m.v > 0.4 && v > 0.4 && Math.hypot(m.x - p.x, m.z - p.z) < 2.5 ? 0.2 * m.v * TICK : -0.1; this.s += clamp((m.x - p.x) * s + (m.z - p.z) * c, least, 0.4); } this.metres.push({ t: this.t0 + m.t * this.slow, s: this.s });
  }
  /** A gap they will leap over whatever comes. */ private sure?: Gap;
  private toEdge(g: Gap) { const x = g.a.x - this.m.x, z = g.a.z - this.m.z, d = Math.hypot(x, z), on = Math.sin(g.yaw) * x + Math.cos(g.yaw) * z; return on < 0 ? on : lerp(on, d, soft(0.5, 1.6, d)); }
  private go(g: Gap, much: number) { const m = this.m; m.aim = undefined; m.leap(much, g.b); this.over = this.last = g; this.since = m.t; this.set ??= 0; }
  /** How many steps are left to an edge, counted at each footfall. */
  private steps?: { g: Gap; of: { x: number; z: number; foot: 0 | 1 } | undefined; n: number };
  /** The gap they have leapt over last. */ private last?: Gap;
  private since = 0; private leaping?: { much: number; g: Gap };
  /** Toward the way a little ahead of them. */
  private ahead() { const m = this.m, q = this.place(this.s + 0.6 + 0.4 * m.v), dx = q.x - m.x, dz = q.z - m.z; return Math.hypot(dx, dz) > 0.2 ? Math.atan2(dx, dz) : q.yaw; }
  /** Where the hips are; which way they go. */
  hips(t: number): V3 { const at = this.kept.find((q) => q.t === t)?.o.at ?? this.shown.where(this.own(t)); return [at[0], at[1] + BODY.stand, at[2]]; }
  heading(t: number) { return this.raw(t).yaw; }
  private kept: { t: number; o: Pose }[] = [];
  private raw(t: number): Pose { const was = this.kept.find((q) => q.t === t); if (was) return was.o; const o = this.shown.pose(this.own(t)); if (this.own(t) > this.shown.known + 1e-6) return o; this.kept.push({ t, o }); if (this.kept.length > 12) this.kept.shift(); return o; }
  forget() { this.kept = []; }
  /** Every joint at a moment; and what head and hands do beside: look at something, point, take hold. */
  pose(t: number): Pose {
    const o = this.raw(t), look = this.gaze?.(t); let head = o.head; if (look && look.much > 0.001) { const r = head.r as M3, a = Math.atan2(r[0][2], r[0][0]), b = Math.asin(clamp(r[0][1], -1, 1)), k = look.much; head = { p: head.p, r: turned((a + (look.right - a) * k) / RAD, -(b + (look.up - b) * k) / RAD, Math.asin(clamp(r[1][2], -1, 1)) / RAD) }; }
    const upper = [...o.upper] as [Joint, Joint], fore = [...o.fore] as [Joint, Joint];
    for (const f of [0, 1] as const) {
      const side = f ? "left" : "right", own = this.arms?.(t, side), hold = this.grip?.(t, side, add(o.fore[f].p, by(o.fore[f].r as M3, [0, -BODY.fore, 0]))[0]), z = f ? -1 : 1, sp = upper[f].p, C = o.chest.r as M3;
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

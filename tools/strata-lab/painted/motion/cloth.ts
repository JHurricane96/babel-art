// The cloaks of the travellers, as cloth (cut and coloured by the artist: ../../concept/models/cloaks.ts). The owner, 2026-12-26: "I'd like them to have cloaks so they can flutter."
// A net of points in the world: threads that hold when they are pulled and give way when they are pushed together, a weight, the air that every bit of it has to push aside (so that it comes after the body, fills, and beats), and the body under it: trunk, arms and legs
// push it out and carry it along. Nobody says what it should look like.
// Lengths are those of a body 1.75 m tall, times the world's seconds. `step` takes it on to a moment, `at` says how it lies, seen from the body, at one just gone by.
import { COAT, LOOSE } from "../../concept/models/cloaks";
import { BODY, type Pose, type V3 } from "./stride";
/** What is needed of a cloak (cloaks.ts, `cloakOf`). */
export interface Cut { cols: number; rows: number; rest: number[]; cut: number[]; across: number[]; down: number[]; held: number[]; /** Points that lie under a hood (skin.ts, `lidOf`). */ lid?: number[]; weight: number; /** What hangs at the hip, as bars: from, to (as `rest`), how thick. */ bags: number[]; broad: number }
/** The hips are so high in `rest`. */
const HIPS = 0.9, H = 1 / 180, TURNS = 3, KEEP = 1 / 60;
const GAP = 0.018, /** So far off the coat the cloth may be under a hood, whose collar lies 36 mm off it and more. */ LID = 0.028;
const BARS = 11;
/** Where the body is at a moment, in the world: three frames of the trunk (where, and where its x, y and z go: twelve numbers each), then bars (from, to, how thick: seven each). */
type Shape = Float64Array;
function shapeOf(o: Pose, bags: number[], to: Shape): Shape {
  const s = Math.sin(o.yaw), c = Math.cos(o.yaw), turn = (v: V3, k: number, w = 1) => { to[k] = s * v[0] + c * v[2] + w * o.at[0]; to[k + 1] = v[1] + w * o.at[1]; to[k + 2] = c * v[0] - s * v[2] + w * o.at[2]; };
  [o.pelvis, o.waist, o.chest].forEach((j, i) => { turn(j.p, i * 12); for (let a = 0; a < 3; a++) turn(j.r[a], i * 12 + 3 + a * 3, 0); });
  let k = 36; const bar = (p: V3, q: V3, r: number) => { turn(p, k), turn(q, k + 3), (to[k + 6] = r), (k += 7); }, on = (j: { p: V3; r: [V3, V3, V3] }, x: number, y: number, z: number): V3 => [0, 1, 2].map((a) => j.p[a] + j.r[0][a] * x + j.r[1][a] * y + j.r[2][a] * z) as V3;
  for (const f of [0, 1]) { const e = f ? -1 : 1; bar(on(o.chest, 0, BODY.shoulder[1] - BODY.chest + 0.03, 0.03 * e), o.upper[f].p, LOOSE.shoulder), bar(o.upper[f].p, o.fore[f].p, LOOSE.upper), bar(o.fore[f].p, on(o.fore[f], 0, -0.36, 0), LOOSE.fore), bar(o.thigh[f].p, o.shin[f].p, LOOSE.thigh), bar(o.shin[f].p, on(o.shin[f], 0, -0.34, 0), LOOSE.shin); }
  for (let i = 0; i < bags.length; i += 7) bar(on(o.pelvis, bags[i], bags[i + 1] - HIPS, bags[i + 2]), on(o.pelvis, bags[i + 3], bags[i + 4] - HIPS, bags[i + 5]), bags[i + 6]);
  return to;
}
/** So much further of a cloak is to be reckoned: from when, how long, in what air, and how the body is at its end. */
interface Part { t: number; long: number; wind: V3; shape: Shape }
/** What a worker is asked for: to go on with a cloak, from how it lies here where that is not where the worker left it; and what comes back: how it lay at each moment. (`nth`: since it was last put on somebody anew.) */
export interface Errand { type: "cloth"; who: number; nth: number; from?: { cut: Cut; size: number; seed: number; now: number; P: Float64Array; Q: Float64Array; is: Float64Array }; parts: Part[] }
export interface Done { who: number; nth: number; kept: { t: number; P: Float64Array }[]; Q: Float64Array; is: Float64Array }
const there = new Map<number, Cloth>();
/** In the worker: an errand done. */
export function sewn(e: Errand): Done {
  if (e.from) { const f = e.from, c = new Cloth(f.cut, f.size, f.seed); c.take(f.now, f.P, f.Q, f.is), there.set(e.who, c); }
  return there.get(e.who)!.run(e);
}
export class Cloth {
  readonly n: number; private P: Float64Array; private Q: Float64Array; private F: Float64Array; private A: Int32Array; private B: Int32Array; private L: Float64Array; private pull: Float64Array; private push: Float64Array; private far: Float64Array; private top: Int32Array; private fast: Uint8Array; /** The square of the length from which on a thread does nothing. */ private slack: Float64Array; /** Round each bar the box that nothing is out of and yet touches it. */ private box = new Float64Array(0); private lid: Uint8Array; private local: Float64Array;
  /** Until when it is reckoned. */
  now = NaN; private due = 0; private kept: { t: number; P: Float64Array }[] = []; private was: Shape; private is: Shape; private mid: Shape;
  /** Air against a bit of cloth: how much its square of speed moves it. */
  private air: number;
  constructor(readonly cut: Cut, readonly size: number, private seed: number) {
    const { cols: C, rows: R } = cut, N = (this.n = C * R), a: number[] = [], b: number[] = [], l: number[] = [], u: number[] = [], v: number[] = []; (this.P = new Float64Array(N * 3)), (this.Q = new Float64Array(N * 3)), (this.F = new Float64Array(N * 3)), (this.fast = new Uint8Array(N)), (this.air = (0.6 * 1.15 * size) / (0.46 * cut.weight)); for (const k of cut.held) this.fast[k] = 1; this.lid = new Uint8Array(N); for (const k of cut.lid ?? []) this.lid[k] = 1;
    const tie = (i: number, j: number, i2: number, j2: number, long: number, pull: number, push: number) => { if (i2 < 0 || i2 >= C || j2 >= R) return; a.push(j * C + i), b.push(j2 * C + i2), l.push(long), u.push(pull), v.push(push); }, flat = (p: number, q: number) => Math.hypot(cut.cut[p * 2] - cut.cut[q * 2], cut.cut[p * 2 + 1] - cut.cut[q * 2 + 1]);
    for (let j = 0; j < R; j++) {
      for (let i = 0; i < C; i++) if (j) tie(i, j - 1, i, j, cut.down[(j - 1) * C + i], 1, 0.35);
      for (let i = 0; i + 1 < C; i++) tie(i, j, i + 1, j, cut.across[j * C + i], 1, 0.03);
      for (let i = 0; i < C; i++) { const p = j * C + i; if (j + 1 < R) { if (i + 1 < C) tie(i, j, i + 1, j + 1, flat(p, p + C + 1), 0.25, 0.006); if (i) tie(i, j, i - 1, j + 1, flat(p, p + C - 1), 0.25, 0.006); } if (i + 2 < C) tie(i, j, i + 2, j, cut.across[p] + cut.across[p + 1], 0, 0.012); if (j + 2 < R) tie(i, j, i, j + 2, cut.down[p] + cut.down[p + C], 0, 0.12); }
    }
    (this.A = Int32Array.from(a)), (this.B = Int32Array.from(b)), (this.L = Float64Array.from(l)), (this.pull = Float64Array.from(u)), (this.push = Float64Array.from(v));
    this.slack = Float64Array.from(l, (x, q) => (u[q] ? Infinity : x * x * (1 + 1e-9)));
    // nothing gets further from what holds it than the cloth is long
    (this.far = new Float64Array(N)), (this.top = new Int32Array(N)); for (let i = 0; i < C; i++) { let hold = i, d = 0; for (let j = 0; j < R; j++) { const p = j * C + i; if (j) d += cut.down[p - C]; if (this.fast[p]) (hold = p), (d = 0); (this.top[p] = hold), (this.far[p] = d * 1.02); } }
    this.local = Float64Array.from(cut.rest, (x, k) => (k % 3 === 1 ? x - HIPS - BODY.chest : x)); const m = 36 + (BARS - 1 + Math.ceil(cut.bags.length / 7)) * 7; (this.was = new Float64Array(m)), (this.is = new Float64Array(m)), (this.mid = new Float64Array(m));
  }
  /** It hangs on somebody at once, as on one who stands. */
  seat(t: number, o: Pose) { shapeOf(o, this.cut.bags, this.is); const S = this.is, L = this.local, P = this.P; for (let k = 0; k < this.n * 3; k += 3) for (let e = 0; e < 3; e++) P[k + e] = S[24 + e] + S[27 + e] * L[k] + S[30 + e] * L[k + 1] + S[33 + e] * L[k + 2]; this.Q.set(P); this.now = t; this.due = 0; this.kept = [{ t, P: P.slice() }]; }
  /** Whoever wears it is somewhere else at once: it hangs on them anew. */
  lost() { this.now = NaN; }
  /** Up to when it is known how it lies. */
  get known() { return this.kept.length ? this.kept[this.kept.length - 1].t : NaN; }
  take(now: number, P: Float64Array, Q: Float64Array, is: Float64Array) { (this.now = now), this.P.set(P), this.Q.set(Q), this.is.set(is), (this.kept = [{ t: now, P: this.P.slice() }]); }
  run(e: Errand): Done { this.kept = []; for (const p of e.parts) this.part(p); return { who: e.who, nth: e.nth, kept: this.kept, Q: this.Q.slice(), is: this.is.slice() }; }
  private nth = 0; private lent = false;
  /** As `step`, but reckoned by somebody else, who is some moments ahead of what is drawn (`to`), so that nobody waits. Only where it hangs on somebody anew it is reckoned here, at once. */
  ahead(to: number, who: number, pose: (t: number) => Pose, wind: (t: number) => V3, send: (e: Errand) => void, most = 0.5) {
    if (!(this.now <= to) || to - this.now > most) { this.step(to, pose, wind, most); this.lent = false; }
    let from: Errand["from"]; if (!this.lent) (this.lent = true), this.nth++, (from = { cut: this.cut, size: this.size, seed: this.seed, now: this.now, P: this.P.slice(), Q: this.Q.slice(), is: this.is.slice() });
    const parts: Part[] = []; while (this.now < to - 1e-6) { const long = Math.min(KEEP, to - this.now), t = this.now; parts.push({ t, long, wind: wind(t), shape: shapeOf(pose(t + long), this.cut.bags, new Float64Array(this.is.length)) }); this.now = t + long; }
    if (from || parts.length) send({ type: "cloth", who, nth: this.nth, from, parts });
  }
  /** It has come. */
  came(d: Done) { if (!this.lent || d.nth !== this.nth || !d.kept.length) return; this.kept.push(...d.kept); while (this.kept.length > 40) this.kept.shift(); this.P.set(this.kept[this.kept.length - 1].P), this.Q.set(d.Q), this.is.set(d.is); }
  /** On to a moment. `pose`: how the body is at any moment till then; `wind`: how the air goes there (m/s of the body's metres, east, up, north). After a long pause it is only the last of it that is reckoned. */
  step(to: number, pose: (t: number) => Pose, wind: (t: number) => V3, most = 0.5) {
    // (somebody else has reckoned it till now: from where that is known)
    if (this.lent) (this.lent = false), (this.now += this.known - this.now); // (nowhere, where it is lost)
    if (!(this.now <= to) || to - this.now > 4) this.seat(to - most, pose(to - most)); if (to - this.now > most) { const o = pose(to - most); this.seat(to - most, o); }
    while (this.now < to - 1e-6) {
      const long = Math.min(KEEP, to - this.now), t = this.now; this.part({ t, long, wind: wind(t), shape: shapeOf(pose(t + long), this.cut.bags, this.was) }); while (this.kept.length > 26) this.kept.shift();
    }
  }
  private part({ t, long, wind, shape }: Part) {
    const n = Math.max(1, Math.round(long / H)), h = long / n; if (shape === this.was) [this.was, this.is] = [this.is, this.was]; else this.was.set(this.is), this.is.set(shape);
    for (let i = 1; i <= n; i++) { const k = i / n; for (let q = 0; q < this.mid.length; q++) this.mid[q] = this.was[q] + (this.is[q] - this.was[q]) * k; this.move(h, t + i * h, wind, 1 / n); }
    this.now = t + long; this.kept.push({ t: this.now, P: this.P.slice() });
  }
  private move(h: number, t: number, wind: V3, part: number) {
    const { P, Q, F, A, B, L, pull, push, slack, fast, local, cut } = this, S = this.mid, C = cut.cols, R = cut.rows, N3 = this.n * 3, V = this.is, W = this.was; F.fill(0);
    // what holds it goes with the chest
    for (let q = 0; q < cut.held.length; q++) { const k = cut.held[q] * 3; for (let e = 0; e < 3; e++) (Q[k + e] = P[k + e]), (P[k + e] = S[24 + e] + S[27 + e] * local[k] + S[30 + e] * local[k + 1] + S[33 + e] * local[k + 2]); }
    // the air
    const rx = wind[0] - (V[24] - W[24]) * part / h, rz = wind[2] - (V[26] - W[26]) * part / h, U = Math.hypot(rx, rz), beat = this.air * U * U * 0.3, k1 = 2 * Math.PI / 0.52, k2 = 2 * Math.PI / 0.3;
    for (let j = 0; j + 1 < R; j++) for (let i = 0; i + 1 < C; i++) {
      const a = (j * C + i) * 3, b = a + 3, d = a + C * 3, c = d + 3, ux = P[c] - P[a], uy = P[c + 1] - P[a + 1], uz = P[c + 2] - P[a + 2], vx = P[d] - P[b], vy = P[d + 1] - P[b + 1], vz = P[d + 2] - P[b + 2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; (nx /= l), (ny /= l), (nz /= l);
      const wx = wind[0] - (P[a] + P[c] - Q[a] - Q[c]) / (2 * h), wy = wind[1] - (P[a + 1] + P[c + 1] - Q[a + 1] - Q[c + 1]) / (2 * h), wz = wind[2] - (P[a + 2] + P[c + 2] - Q[a + 2] - Q[c + 2]) / (2 * h), across = wx * nx + wy * ny + wz * nz, all = Math.sqrt(wx * wx + wy * wy + wz * wz);
      // (never more than stops it against the air within a step; and the air itself comes in waves that run down along the cloth)
      const s = this.far[j * C + i], u = i / (C - 1), run = 0.65 * U * t, g = Math.min(1, s / 0.6) * (0.6 * Math.sin(k1 * (s - run) + 5.3 * u + this.seed) + 0.4 * Math.sin(k2 * (s - run) - 7.1 * u + 2.3 * this.seed)), f = Math.max(-0.5 / h, Math.min(0.5 / h, this.air * all)) * across + beat * g;
      const ox = 0.25 * f * nx, oy = 0.25 * f * ny, oz = 0.25 * f * nz;
      (F[a] += ox), (F[a + 1] += oy), (F[a + 2] += oz), (F[b] += ox), (F[b + 1] += oy), (F[b + 2] += oz), (F[c] += ox), (F[c + 1] += oy), (F[c + 2] += oz), (F[d] += ox), (F[d + 1] += oy), (F[d + 2] += oz);
    }
    const fall = 9.81 / this.size, keep = 1 - 0.25 * h;
    for (let k = 0; k < N3; k += 3) { if (fast[k / 3]) continue; for (let e = 0; e < 3; e++) { const p = P[k + e], v = (p - Q[k + e]) * keep; (Q[k + e] = p), (P[k + e] = p + v + (F[k + e] - (e === 1 ? fall : 0)) * h * h); } }
    for (let n = 0; n < TURNS; n++) {
      for (let q = 0; q < A.length; q++) {
        const a = A[q] * 3, b = B[q] * 3, dx = P[b] - P[a], dy = P[b + 1] - P[a + 1], dz = P[b + 2] - P[a + 2], r2 = dx * dx + dy * dy + dz * dz; /* (slack, and holds nothing when it is pulled) */ if (r2 > slack[q]) continue; const r = Math.sqrt(r2) || 1e-9, over = r - L[q], s = over > 0 ? pull[q] : push[q]; if (!s) continue; const wa = fast[A[q]] ? 0 : 1, wb = fast[B[q]] ? 0 : 1; if (!(wa + wb)) continue;
        const g = ((over / r) * s) / (wa + wb), ga = g * wa, gb = g * wb; (P[a] += dx * ga), (P[a + 1] += dy * ga), (P[a + 2] += dz * ga), (P[b] -= dx * gb), (P[b + 1] -= dy * gb), (P[b + 2] -= dz * gb);
      }
      for (let i = C; i < this.n; i++) { if (fast[i]) continue; const a = this.top[i] * 3, k = i * 3, dx = P[k] - P[a], dy = P[k + 1] - P[a + 1], dz = P[k + 2] - P[a + 2], r2 = dx * dx + dy * dy + dz * dz, m = this.far[i]; if (r2 > m * m) { const g = m / Math.sqrt(r2); (P[k] = P[a] + dx * g), (P[k + 1] = P[a + 1] + dy * g), (P[k + 2] = P[a + 2] + dz * g); } }
      if (n !== TURNS - 2) this.out(part);
    }
  }
  /** Out of the body, and a little along with it. */
  private out(part: number) {
    const { P, Q, fast, lid, cut } = this, S = this.mid, V = this.is, W = this.was, RUB = 0.1;
    // (most points are far from most bars: which, is asked first, and changes nothing in what comes out)
    if (this.box.length !== S.length) this.box = new Float64Array(S.length); const X = this.box;
    for (let o = 36; o < S.length; o += 7) { const m = S[o + 6] + GAP + 1e-6; for (let e = 0; e < 3; e++) { const a = S[o + e], b = S[o + 3 + e]; (X[o + e] = Math.min(a, b) - m), (X[o + 3 + e] = Math.max(a, b) + m); } }
    for (let i = cut.cols; i < this.n; i++) {
      if (fast[i]) continue; const k = i * 3; let x = P[k], y = P[k + 1], z = P[k + 2], mx = 0, my = 0, mz = 0, hit = false;
      // the trunk: seen from the part of it that is as high as the point
      for (let f = 2; f >= 0; f--) {
        const o = f * 12, gx = x - S[o], gy = y - S[o + 1], gz = z - S[o + 2], ly = gx * S[o + 6] + gy * S[o + 7] + gz * S[o + 8]; if (f && ly < 0) continue; const h = ly + (f === 2 ? BODY.chest : f ? BODY.waist : 0); if (h < COAT[0][0] || h > 0.62) break;
        let e = 0; while (e < COAT.length - 2 && h > COAT[e + 1][0]) e++; const a = COAT[e], b = COAT[e + 1], t = Math.max(0, Math.min(1, (h - a[0]) / (b[0] - a[0]))), m = a[1] + (b[1] - a[1]) * t, lx = gx * S[o + 3] + gy * S[o + 4] + gz * S[o + 5] - m, lz = gx * S[o + 9] + gy * S[o + 10] + gz * S[o + 11], dx = a[2] + (b[2] - a[2]) * t + GAP, dz = (a[3] + (b[3] - a[3]) * t) * cut.broad + GAP, q = (lx / dx) ** 2 + (lz / dz) ** 2;
        if (q < 1 && q > 1e-9) { const g = 1 / Math.sqrt(q) - 1, ax = lx * g, az = lz * g; (x += S[o + 3] * ax + S[o + 9] * az), (y += S[o + 4] * ax + S[o + 10] * az), (z += S[o + 5] * ax + S[o + 11] * az), (mx = V[o] - W[o]), (my = V[o + 1] - W[o + 1]), (mz = V[o + 2] - W[o + 2]), (hit = true); }
        else if (lid[i]) {
          const high = h - (cut.rest[k + 1] - HIPS) - 0.006; if (high > 0) (x -= S[o + 6] * high), (y -= S[o + 7] * high), (z -= S[o + 8] * high), (mx = V[o] - W[o]), (my = V[o + 1] - W[o + 1]), (mz = V[o + 2] - W[o + 2]), (hit = true);
          const more = LID - GAP, q = (lx / (dx + more)) ** 2 + (lz / (dz + more)) ** 2; if (q > 1) { const g = 1 / Math.sqrt(q) - 1, ax = lx * g, az = lz * g; (x += S[o + 3] * ax + S[o + 9] * az), (y += S[o + 4] * ax + S[o + 10] * az), (z += S[o + 5] * ax + S[o + 11] * az), (mx = V[o] - W[o]), (my = V[o + 1] - W[o + 1]), (mz = V[o + 2] - W[o + 2]), (hit = true); } }
        break;
      }
      for (let o = 36; o < S.length; o += 7) {
        if (x < X[o] || x > X[o + 3] || z < X[o + 2] || z > X[o + 5] || y < X[o + 1] || y > X[o + 4]) continue;
        const ex = S[o + 3] - S[o], ey = S[o + 4] - S[o + 1], ez = S[o + 5] - S[o + 2], gx = x - S[o], gy = y - S[o + 1], gz = z - S[o + 2], r = S[o + 6] + GAP, t = Math.max(0, Math.min(1, (gx * ex + gy * ey + gz * ez) / (ex * ex + ey * ey + ez * ez || 1))), dx = gx - ex * t, dy = gy - ey * t, dz = gz - ez * t, l2 = dx * dx + dy * dy + dz * dz;
        if (l2 < r * r && l2 > 1e-12) { const g = r / Math.sqrt(l2) - 1; (x += dx * g), (y += dy * g), (z += dz * g), (hit = true); const w = 1 - t; (mx = (V[o] - W[o]) * w + (V[o + 3] - W[o + 3]) * t), (my = (V[o + 1] - W[o + 1]) * w + (V[o + 4] - W[o + 4]) * t), (mz = (V[o + 2] - W[o + 2]) * w + (V[o + 5] - W[o + 5]) * t); }
      }
      if (hit) { (Q[k] += (x - mx * part - Q[k]) * RUB), (Q[k + 1] += (y - my * part - Q[k + 1]) * RUB), (Q[k + 2] += (z - mz * part - Q[k + 2]) * RUB), (P[k] = x), (P[k + 1] = y), (P[k + 2] = z); }
    }
  }
  /** How it lies at a moment of the last quarter of a second, seen from the body as it is then (x ahead, y up, z to the right). */
  at(t: number, o: Pose, to = new Float32Array(this.n * 3)): Float32Array {
    const K = this.kept; let i = K.length - 1; while (i > 0 && K[i - 1].t >= t) i--; const b = K[i], a = K[Math.max(0, i - 1)], k = b && a && b.t > a.t ? Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t))) : 1, s = Math.sin(o.yaw), c = Math.cos(o.yaw); if (!b) return to;
    for (let q = 0; q < this.n * 3; q += 3) { const x = a.P[q] + (b.P[q] - a.P[q]) * k - o.at[0], y = a.P[q + 1] + (b.P[q + 1] - a.P[q + 1]) * k - o.at[1], z = a.P[q + 2] + (b.P[q + 2] - a.P[q + 2]) * k - o.at[2]; (to[q] = s * x + c * z), (to[q + 1] = y), (to[q + 2] = c * x - s * z); } return to;
  }
  /** How much longer than cut its threads are now, at the most and on average (for a check). */
  get stretched(): [number, number] { let m = 0, s = 0, n = 0; for (let q = 0; q < this.A.length; q++) { if (this.pull[q] < 1) continue; const a = this.A[q] * 3, b = this.B[q] * 3, r = Math.hypot(this.P[a] - this.P[b], this.P[a + 1] - this.P[b + 1], this.P[a + 2] - this.P[b + 2]) / this.L[q] - 1; (m = Math.max(m, r)), (s += Math.max(0, r)), n++; } return [m, s / n]; }
}
/** The air round somebody who goes toward `heading`: mostly against them, now more from one side, now from the other, in gusts; `much`: how windy it is (1: a fresh day). Metres of a body `size` times ours, a second. */
export function breeze(t: number, heading: number, size: number, much = 1): V3 {
  const g = 0.55 + 0.28 * Math.sin(t * 0.61 + 1.3 * Math.sin(t * 0.23)) + 0.17 * Math.sin(t * 1.7 + 2 * Math.sin(t * 0.41)), a = heading + Math.PI + 0.85 * Math.sin(t * 0.13 + 0.7) + 0.35 * Math.sin(t * 0.47), v = (much * (1.1 + 3.1 * Math.max(0, g) ** 1.5)) / size; return [v * Math.sin(a), 0.16 * v * Math.sin(t * 0.9), v * Math.cos(a)];
}

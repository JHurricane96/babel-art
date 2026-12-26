// The recordings of real people that our travellers move by (people/make.py says which, and where they come from), made ready to be put together step by step.
// Every recording is taken apart into where the body goes (an even way from one footfall to the next, and an even turning) and what it does on it: how the hips sway and rise against that way, how each part is turned, how an ankle moves against the place its foot stands on.
// The first is ours to choose, the second is left as it was. A recording's own axes: x ahead, y up, z to the right; a heading grows to the right. Time in its own pictures.
import type { V3 } from "./stride";
export const DT = 0.03, PARTS = ["pelvis", "waist", "chest", "head", "thigh0", "thigh1", "shin0", "shin1", "foot0", "foot1", "toe0", "toe1", "upper0", "upper1", "fore0", "fore1"] as const;
const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const soft = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * t * (t * (6 * t - 15) + 10); };
export const near = (a: number, b: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a));
/** The path of least jerk from a place, a speed and an acceleration to others, `h` later; at `t` from its beginning. */
export function quint(h: number, p0: number, v0: number, p1: number, v1: number, t: number) { const d = p1 - p0 - v0 * h, v = (v1 - v0) * h, u = t / h, u3 = u * u * u; return p0 + v0 * t + u3 * (10 * d - 4 * v + u * (-15 * d + 7 * v) + u * u * (6 * d - 3 * v)); }
export interface Knot { t: number; x: number; z: number; /** It stands still there. */ rests?: boolean }
export interface Way { t: number; yaw: number; /** They stood then: no turn from before goes on, nor does one begin sooner. */ still?: boolean }
/** An even way through knots, never faster at one than the ways before and after it allow (or it would swing back). */
export function wayAt(O: Knot[], t: number): [number, number] {
  let i = 0; while (i < O.length - 2 && t > O[i + 1].t) i++; const a = O[i], b = O[Math.min(O.length - 1, i + 1)], h = b.t - a.t;
  const slope = (j: number): [number, number] => { const o = O[j], p = O[Math.max(0, j - 1)], q = O[Math.min(O.length - 1, j + 1)], h0 = o.t - p.t, h1 = q.t - o.t; if (o.rests) return [0, 0]; if (h0 <= 0 || h1 <= 0) return h0 + h1 > 0 ? [(q.x - p.x) / (q.t - p.t), (q.z - p.z) / (q.t - p.t)] : [0, 0]; const of = (k: "x" | "z") => (((o[k] - p[k]) / h0) * h1 + ((q[k] - o[k]) / h1) * h0) / (h0 + h1), x = of("x"), z = of("z"), v = Math.hypot(x, z), most = Math.min((2.2 * Math.hypot(o.x - p.x, o.z - p.z)) / h0, (2.2 * Math.hypot(q.x - o.x, q.z - o.z)) / h1), k = v > most ? most / v : 1; return [x * k, z * k]; };
  if (h <= 0) return [b.x, b.z]; const u = slope(i), v = slope(i + 1); if (t >= b.t) return [b.x + v[0] * (t - b.t), b.z + v[1] * (t - b.t)]; if (t <= a.t) return [a.x + u[0] * (t - a.t), a.z + u[1] * (t - a.t)]; return [quint(h, a.x, u[0], b.x, v[0], t - a.t), quint(h, a.z, u[1], b.z, v[1], t - a.t)];
}
/** An even turning through knots; over a long rest it comes only shortly before the next. */
export function headAt(Y: Way[], t: number, long: number): number {
  let i = 0; while (i < Y.length - 2 && t > Y[i + 1].t) i++; const a = Y[i], b = Y[Math.min(Y.length - 1, i + 1)], h = b.t - a.t; if (a === b || t >= b.t) return b.yaw; if (t <= a.t) return a.yaw; if (h > long) return lerp(a.yaw, b.yaw, soft(b.t - long, b.t, t));
  const at = (j: number) => { const p = Y[j - 1], q = Y[j + 1]; return p && q && !Y[j].still && Y[j].t - p.t <= long && q.t - Y[j].t <= long ? (q.yaw - p.yaw) / (q.t - p.t) : 0; }, u = (t - a.t) / h, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * a.yaw + (u3 - 2 * u2 + u) * h * at(i) + (3 * u2 - 2 * u3) * b.yaw + (u3 - u2) * h * at(i + 1);
}
/** What carries a foot, by how far it is from its last place to its next (0 to 1): the last place, the next, and between them the body (or a longer step than the recorded one would tear the leg out behind). */
export function held(u: number): [number, number, number] { const a = 1 - soft(0, 0.62, u), b = soft(0.42, 1, u); return [a, b, 1 - a - b]; }
export interface Touch { foot: 0 | 1; on: number; off: number; x: number; z: number; yaw: number }
/** What a body does at a moment, whoever's way it goes: hips against the way (ahead, up from the ground, right); sixteen turns (w x y z) against the heading, but feet and toes against the way their own foot is set; ankles against what carries them (`held`), in that foot's way of pointing; and how many places each foot has stood on so far (2.4: from its second to its third, .4 of the way). */
export interface Doing { hips: Float64Array; q: Float64Array; ankle: Float64Array; gone: [number, number] }
export const doing = (): Doing => ({ hips: new Float64Array(3), q: new Float64Array(64), ankle: new Float64Array(6), gone: [0, 0] });
const LONG = 0.8 / DT;
export class Clip {
  knots: Knot[] = []; ways: Way[] = [];
  /** From which picture on somebody who stood sets off; and from which on somebody who came to a stand stands. */
  sets = 0; stands: number;
  private hips: Float32Array; private q: Float32Array; private ankle: Float32Array;
  /** The footfalls, and those just before and after the recording, as they must have been. */
  private feet: [Touch[], Touch[]] = [[], []];
  constructor(readonly name: string, readonly what: string, readonly who: string, readonly n: number, readonly touches: Touch[], raw: Int16Array, at: number) {
    const H = new Float32Array(n * 3), Q = new Float32Array(n * 64), A = new Float32Array(n * 6), yaw = new Float32Array(n);
    for (let i = 0; i < n; i++) { const o = at + i * 57; for (let j = 0; j < 3; j++) H[i * 3 + j] = (raw[o + j] / 32767) * 16; for (let b = 0; b < 16; b++) { const [x, y, z] = [0, 1, 2].map((j) => raw[o + 3 + b * 3 + j] / 32767); Q.set([Math.sqrt(Math.max(0, 1 - x * x - y * y - z * z)), x, y, z], (i * 16 + b) * 4); } for (let j = 0; j < 6; j++) A[i * 6 + j] = (raw[o + 51 + j] / 32767) * 16; const w = Q[i * 64], x = Q[i * 64 + 1], y = Q[i * 64 + 2], z = Q[i * 64 + 3], a = Math.atan2(2 * (x * z - w * y), 1 - 2 * (y * y + z * z)); yaw[i] = i ? near(yaw[i - 1], a) : a; }
    const fast = (i: number) => { const a = Math.max(0, i - 2), b = Math.min(n - 1, i + 2); return Math.hypot(H[b * 3] - H[a * 3], H[b * 3 + 2] - H[a * 3 + 2]) / ((b - a) * DT); }, mean = (i: number) => { let s = 0, k = 0; for (let j = Math.max(0, i - 6); j <= Math.min(n - 1, i + 6); j++) (s += yaw[j]), k++; return s / k; };
    while (this.sets < n - 1 && fast(this.sets) < 0.1) this.sets++; this.sets = Math.max(0, this.sets - 5); let e = n - 1; while (e > 0 && fast(e) < 0.12) e--; this.stands = Math.min(n - 1, e + 4);
    const rests = what === "idle", first = touches.filter((c) => c.on === 0); if (rests) { const m = first.length === 2 ? { x: (first[0].x + first[1].x) / 2, z: (first[0].z + first[1].z) / 2 } : { x: H[0], z: H[2] }; this.knots = [{ t: 0, ...m, rests: true }, { t: n, ...m, rests: true }]; this.ways = [{ t: 0, yaw: mean(0) }]; }
    else {
      const add = (i: number, r = false) => { const o = this.knots[this.knots.length - 1]; if (o && i - o.t < 1) return; this.knots.push({ t: i, x: H[i * 3], z: H[i * 3 + 2], rests: r }), this.ways.push({ t: i, yaw: mean(i) }); }; const slow = fast(1) < 0.15; add(slow ? this.sets : 0, slow); for (const c of touches) if (c.on > this.knots[0].t) add(c.on); fast(n - 2) < 0.15 && this.stands > this.knots[this.knots.length - 1].t + 1 ? add(this.stands, true) : add(n - 1);
    }
    for (const f of [0, 1] as const) this.feet[f] = touches.filter((c) => c.foot === f);
    if (!rests && touches.length > 1) for (const f of [0, 1] as const) {
      const mine = this.feet[f], other = this.feet[1 - f], b = mine[0], a = other.find((c) => c.on < b?.on) ?? other[0], y = mine[mine.length - 1], x = [...other].reverse().find((c) => c.on > y?.on);
      if (b && a && b.on > 2 && a !== b) { const by = Math.max(6, b.on - a.on); mine.unshift({ foot: f, on: b.on - 2 * by, off: Math.min(b.on - 5, b.on - 2 * by + Math.max(4, a.off - a.on)), x: 2 * a.x - b.x, z: 2 * a.z - b.z, yaw: b.yaw }); }
      if (y && x && y.off < n - 1) { const by = Math.max(6, x.on - y.on); mine.push({ foot: f, on: x.on + by, off: x.on + by + (y.off - y.on), x: 2 * x.x - y.x, z: 2 * x.z - y.z, yaw: y.yaw }); } else if (y && !x && y.off < n - 1) mine.push({ ...y, on: n + 6, off: n + 12, x: y.x + 2 * (H[(n - 1) * 3] - H[y.off * 3]), z: y.z });
    }
    this.hips = new Float32Array(n * 3), this.q = Q, this.ankle = new Float32Array(n * 6);
    for (let i = 0; i < n; i++) {
      const [x, z] = wayAt(this.knots, i), h = headAt(this.ways, i, LONG), c = Math.cos(h), s = Math.sin(h), dx = H[i * 3] - x, dz = H[i * 3 + 2] - z; this.hips.set([c * dx + s * dz, H[i * 3 + 1], c * dz - s * dx], i * 3);
      for (const f of [0, 1] as const) {
        const L = this.feet[f]; let j = 0; while (j < L.length - 1 && L[j + 1].on <= i) j++; const p = L[j], nx = L[j + 1], u = p && nx && i >= p.on ? clamp((i - p.off) / (nx.on - p.off)) : 0, [ha, hb, hc] = held(u), nn = nx ?? p, X = p ? ha * p.x + hb * nn.x + hc * x : A[i * 6 + f * 3], Z = p ? ha * p.z + hb * nn.z + hc * z : A[i * 6 + f * 3 + 2], w = p ? lerp(p.yaw, near(p.yaw, nn.yaw), soft(0, 1, u)) : h, cw = Math.cos(w), sw = Math.sin(w), ax = A[i * 6 + f * 3] - X, az = A[i * 6 + f * 3 + 2] - Z;
        this.ankle.set([cw * ax + sw * az, A[i * 6 + f * 3 + 1], cw * az - sw * ax], i * 6 + f * 3); for (const b of [8 + f, 10 + f]) turnBack(Q, (i * 16 + b) * 4, w);
      }
      for (let b = 0; b < 16; b++) if (b < 8 || b > 11) turnBack(Q, (i * 16 + b) * 4, h);
    }
    // (a turn and its opposite signs are the same: the ones nearest to the picture before)
    for (let i = 64; i < Q.length; i += 4) if (Q[i] * Q[i - 64] + Q[i + 1] * Q[i - 63] + Q[i + 2] * Q[i - 62] + Q[i + 3] * Q[i - 61] < 0) for (let j = 0; j < 4; j++) Q[i + j] *= -1;
  }
  /** How many places a foot has stood on at a picture. */
  count(foot: 0 | 1, i: number) { const L = this.feet[foot]; let j = 0; while (j < L.length - 1 && L[j + 1].on <= i + 1e-6) j++; const p = L[j], n = L[j + 1]; return j + (p && n && i >= p.on ? clamp((i - p.off) / (n.on - p.off)) : 0); }
  /** How many places a foot has stood on with footfall `j`. */
  counted(foot: 0 | 1, j: number) { const L = this.feet[foot]; let k = 0; L.forEach((c, i) => { const n = this.touches.indexOf(c); if (n >= 0 && n <= j) k = i; }); return k; }
  /** How it is at a picture (or between two: evenly through the ones about it); mirrored: right for left. */
  at(i: number, mirror: boolean, o: Doing): Doing {
    i = clamp(i, 0, this.n - 1); const b0 = Math.min(this.n - 2, Math.floor(i)), k = i - b0, a0 = Math.max(0, b0 - 1), c0 = b0 + 1, d0 = Math.min(this.n - 1, b0 + 2), m = mirror ? -1 : 1, k2 = k * k, k3 = k2 * k, wa = -0.5 * k3 + k2 - 0.5 * k, wb = 1.5 * k3 - 2.5 * k2 + 1, wc = -1.5 * k3 + 2 * k2 + 0.5 * k, wd = 0.5 * k3 - 0.5 * k2, of = (F: Float32Array, n: number, j: number) => wa * F[a0 * n + j] + wb * F[b0 * n + j] + wc * F[c0 * n + j] + wd * F[d0 * n + j];
    for (let j = 0; j < 3; j++) o.hips[j] = of(this.hips, 3, j) * (j === 2 ? m : 1);
    for (const f of [0, 1] as const) { const g = (mirror ? 1 - f : f) as 0 | 1; for (let j = 0; j < 3; j++) o.ankle[f * 3 + j] = of(this.ankle, 6, g * 3 + j) * (j === 2 ? m : 1); o.gone[f] = this.count(g, i); }
    for (let b = 0; b < 16; b++) { const c = mirror && b > 3 ? b ^ 1 : b; let s = 0; for (let j = 0; j < 4; j++) { const v = of(this.q, 64, c * 4 + j); (o.q[b * 4 + j] = v), (s += v * v); } s = 1 / Math.sqrt(s); for (let j = 0; j < 4; j++) o.q[b * 4 + j] *= s; if (mirror) (o.q[b * 4 + 1] *= -1), (o.q[b * 4 + 2] *= -1); }
    return o;
  }
  /** Where a foot is set against the way at the moment it touches: ahead, right, and how it points. */
  set(j: number, mirror: boolean): [number, number, number] { const c = this.touches[j], [x, z] = wayAt(this.knots, c.on), h = headAt(this.ways, c.on, LONG), s = Math.sin(h), k = Math.cos(h), m = mirror ? -1 : 1; return [k * (c.x - x) + s * (c.z - z), m * (k * (c.z - z) - s * (c.x - x)), m * (near(h, c.yaw) - h)]; }
  /** How far it goes from one picture to another. */
  far(a: number, b: number) { const [x0, z0] = wayAt(this.knots, a), [x1, z1] = wayAt(this.knots, b); return Math.hypot(x1 - x0, z1 - z0); }
  /** How much it turns from one picture to another. */
  turns(a: number, b: number, mirror: boolean) { return (headAt(this.ways, b, LONG) - headAt(this.ways, a, LONG)) * (mirror ? -1 : 1); }
}
/** A turn (w x y z, at `o`) as seen by somebody who points `h` to the right. */
function turnBack(Q: Float32Array, o: number, h: number) { const c = Math.cos(h / 2), s = Math.sin(h / 2), [w, x, y, z] = [Q[o], Q[o + 1], Q[o + 2], Q[o + 3]]; Q[o] = c * w - s * y; Q[o + 1] = c * x + s * z; Q[o + 2] = c * y + s * w; Q[o + 3] = c * z - s * x; }
/** Where a turn puts x, y and z. */
export function rows(q: ArrayLike<number>, o: number): [V3, V3, V3] { const w = q[o], x = q[o + 1], y = q[o + 2], z = q[o + 3]; return [[1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w)], [2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w)], [2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)]]; }
/** `k` of `b` into `a`. */
export function mixed(a: Doing, b: Doing, k: number): Doing {
  for (let j = 0; j < 3; j++) a.hips[j] += (b.hips[j] - a.hips[j]) * k; for (let j = 0; j < 6; j++) a.ankle[j] += (b.ankle[j] - a.ankle[j]) * k; for (const f of [0, 1]) a.gone[f] += (b.gone[f] - a.gone[f]) * k;
  for (let i = 0; i < 64; i += 4) { const d = a.q[i] * b.q[i] + a.q[i + 1] * b.q[i + 1] + a.q[i + 2] * b.q[i + 2] + a.q[i + 3] * b.q[i + 3] < 0 ? -k : k; let s = 0; for (let j = i; j < i + 4; j++) { a.q[j] = a.q[j] * (1 - k) + b.q[j] * d; s += a.q[j] * a.q[j]; } s = 1 / Math.sqrt(s); for (let j = i; j < i + 4; j++) a.q[j] *= s; } return a;
}
export function unpack(b: ArrayBuffer): Clip[] {
  const n = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))) as { clips: { name: string; what: string; who: string; n: number; touches: number[][] }[] }, raw = new Int16Array(b, 4 + n); let at = 0;
  return h.clips.map((c) => { const o = new Clip(c.name, c.what, c.who, c.n, c.touches.map(([foot, on, off, x, z, yaw]) => ({ foot: foot as 0 | 1, on, off, x, z, yaw })), raw, at); at += c.n * 57; return o; });
}

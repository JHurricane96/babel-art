// Many who are steered at once: what a scene needs beside its story. Its own clock, everybody's steps, room between bodies, and how a herd goes together (each looks at its neighbours, at what it fears, and at the edge of the room it has).
import type { Build } from "../../concept/models/beast-kit";
import { clamp } from "../motion/steer/gaits";
import { Body, TICK } from "./body";
import type { Actor, Place, Planned, Played } from "./kinds";
import { rng } from "../../concept/models/mesh";
export const near = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), sm = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export type P2 = [number, number];
/** Which way the road lies from a place (radians from north toward east): who wants to be seen turns there. */
export function toRoad(g: Place, x: number, z: number): number { let sx = 0, sz = 0; for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, d = g.road(x + 6 * Math.sin(a), z + 6 * Math.cos(a)); (sx -= Math.sin(a) * d), (sz -= Math.cos(a) * d); } return Math.atan2(sx, sz); }
/** How far two bodies are from each other (m; each a line from hips to shoulders and somewhat beyond, without its breadth), and which way that is from the first to the second. `later`: in so many seconds, if both go on as they do. */
export function apart(a: Body, b: Body, later = 0): { d: number; x: number; z: number } {
  const A = a.mid, C = b.mid, ax = Math.sin(a.lie), az = Math.cos(a.lie), bx = Math.sin(b.lie), bz = Math.cos(b.lie), la = 0.62 * a.long, lb = 0.62 * b.long, rx = C.x - A.x + later * (Math.sin(b.yaw) * b.v - Math.sin(a.yaw) * a.v), rz = C.z - A.z + later * (Math.cos(b.yaw) * b.v - Math.cos(a.yaw) * a.v), c = ax * bx + az * bz, ar = ax * rx + az * rz, br = bx * rx + bz * rz, q = 1 - c * c;
  let s = q > 1e-4 ? clamp((ar - c * br) / q, -la, la) : 0; const t = clamp(c * s - br, -lb, lb); s = clamp(ar + c * t, -la, la); let x = rx + bx * t - ax * s, z = rz + bz * t - az * s; const d = Math.hypot(x, z);
  // (one across the other: aside, to where the other's middle is)
  if (d < 0.03) { const k = rx * az - rz * ax >= 0 ? 1 : -1; (x = az * k), (z = -ax * k); } else (x /= d), (z /= d); return { d, x, z };
}
/** What one of a herd wants just now (m/s, world), and how much of its mind it has for the others. */
export interface Mind { vx: number; vz: number; /** So fast at most. */ most: number; /** How near it keeps to the others, and goes their way (0 to 1). */ herd: number; /** Room it keeps from others (m from middle to middle). */ room: number }
/** The scenes' common ground: a clock of their own that never runs behind by more than it can catch up with (after a pause they go on where they were), and everybody's steps in it. */
export abstract class Scene0 implements Played {
  bodies: Body[] = []; animals: Actor[] = []; home: { x: number; z: number }; /** Seconds since it was made, and since it began (-1: not yet). */ t = 0; b = -1; protected R: () => number; private shift?: number; private left = 0; protected gone = false;
  constructor(readonly p: Planned, readonly g: Place) { this.home = { x: p.x, z: p.z }; this.R = rng((p.seed >>> 0) || 1); }
  /** A place of the scene's own: ahead (the way it faces) and to its right (m). */ spot(on: number, right: number): P2 { const s = Math.sin(this.p.face), c = Math.cos(this.p.face); return [this.p.x + s * on + c * right, this.p.z + c * on - s * right]; }
  /** And back: how far ahead and how far right somebody is. */ from(x: number, z: number): P2 { const s = Math.sin(this.p.face), c = Math.cos(this.p.face), dx = x - this.p.x, dz = z - this.p.z; return [s * dx + c * dz, c * dx - s * dz]; }
  /** The same place, or one nearer to the middle, if that one lies over a cliff's edge, off an island, in a tree, or on our road (so far from it, m). */
  /** Whether our road runs between two places. */
  private between(a: P2, b: P2) { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4); for (let i = 1; i < n; i++) if (this.g.road(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n) < 2.6) return true; return false; }
  protected firm(at: P2, off = 4.6): P2 { const g = this.g, [x0, z0] = [this.p.x, this.p.z], y0 = g.height(x0, z0); let [x, z] = at; for (let i = 0; i < 9; i++) { const d = Math.hypot(x - x0, z - z0); if (Math.abs(g.height(x, z) - y0) < 1.2 + 0.75 * d && !this.sheer(x, z) && this.open(x, z, 0.7) && g.road(x, z) > off && !this.between([x0, z0], [x, z])) break; (x = x0 + (x - x0) * 0.78), (z = z0 + (z - z0) * 0.78); } return [x, z]; }
  protected add(kind: string, build: Build, size: number, at0: P2, yaw: number): Body { const at = this.firm(at0, 3.6 + size), seed = 1 + this.R() * 99, stands = (p: P2) => new Body(kind, build, size, p[0], p[1], yaw, (x, z) => { const d = this.g.deep(x, z); return this.g.height(x, z) - Math.min(d > 0 ? d : 0, 0.74 * build.hind.at[1] * size); }, seed); let b = stands(at); /* (nobody is put inside another: a step aside, farther and farther round) */ for (let k = 1; k < 14 && this.bodies.some((o) => apart(o, b).d < o.wide + b.wide + 0.1); k++) { const a = k * 2.4, d = 0.45 * b.long * Math.sqrt(k); b = stands(this.firm([at[0] + Math.sin(a) * d, at[1] + Math.cos(a) * d], 3.6 + size)); } b.start(); b.lands = (x, z, v) => { if (v > 3.2 && this.R() < 0.55) this.puff(x, z, 0.13 * size * (0.6 + 0.6 * this.R()) * (0.5 + v / 12), 0.35 + v / 22); }; this.bodies.push(b); this.animals.push({ kind, size, at: (t) => { if (this.before) this.readies(1e9); return b.at(this.own(t) - 0.05); }, end: b.end }); return b; }
  /** From the page's time to the scene's. */ private own(t: number) { return t - (this.shift ?? t); }
  /** What they go through before anybody sees them: some hundred steps for all of them, up to 70 ms, and that in one go was a picture that came late (2026-12-29). A bit at a time, while the place is still far off. */ protected before?: Generator<undefined, void>;
  readies(ms: number) { for (const t = performance.now(); this.before; ) { if (this.before.next().done) this.before = undefined; else if (performance.now() - t > ms) return false; } return true; }
  live(now: number) { this.shift ??= now; let to = this.own(now); if (to - this.t > 0.5) (this.shift += to - this.t - 0.05), (to = this.own(now)); if (this.t < to) this.readies(1e9); while (this.t < to) { if (this.due !== undefined && this.t > this.due - 1e-6) this.begin(now); this.t += TICK; if (this.b >= 0) this.b += TICK; this.step(TICK); this.dodge(); this.feel(now); for (const b of this.bodies) b.step(); this.part(); for (const b of this.bodies) b.holds(); } }
  /** Nobody is in the way of a leap so far ahead (m). */
  clear(b: Body, far: number) { const m = b.mid, S = Math.sin(b.yaw), C = Math.cos(b.yaw); return /* (nor onto our road) */ [0.5, 1, 1.5].every((k) => this.g.road(m.x + S * far * k, m.z + C * far * k) > 3.5) && this.bodies.every((o) => { if (o === b || o === b.seeks) return true; const q = o.mid, dx = q.x - m.x + Math.sin(o.yaw) * o.v * 0.3, dz = q.z - m.z + Math.cos(o.yaw) * o.v * 0.3, on = dx * S + dz * C, off = Math.abs(dx * C - dz * S); return on < -b.long * 0.5 || on > far + b.long + o.long || off > b.wide + o.wide + o.long * 0.4; }); }
  /** Nobody runs into another: each looks a second ahead where the two will be nearest, and bends to the free side, or slows down behind one that is slower. */
  private dodge() {
    const B = this.bodies; for (let i = 0; i < B.length; i++) { const b = B[i], w = b.four.wish; if (b.down || b.busy || (b.v < 0.9 && w.v < 0.5)) { b.aside *= 0.9; b.slows = 1; continue; } if ((this.n + i) % 3 === 0) { const m = b.mid, S = Math.sin(b.yaw), C = Math.cos(b.yaw), v = Math.max(b.v, 0.6 * w.v * Math.sqrt(b.size)); let by = 0, slow = 1;
      for (const o of B) { if (o === b || b.seeks === o || b.passes === o || o.passes === b) continue; const q = o.mid, dx = q.x - m.x, dz = q.z - m.z, far = Math.hypot(dx, dz); if (far > 3 + v * 1.1) continue; const wx = Math.sin(o.yaw) * o.v - S * v, wz = Math.cos(o.yaw) * o.v - C * v, ww = wx * wx + wz * wz, t = ww > 0.04 ? clamp(-(dx * wx + dz * wz) / ww, 0, 1) : 0, nx = dx + wx * t, nz = dz + wz * t, d = Math.hypot(nx, nz), need = b.wide + o.wide + 0.3 * (b.long + o.long) + 0.12; if (d > need || dx * S + dz * C < -0.4 * b.long) continue; const k = (1 - d / need) * (1 - 0.6 * t), right = nx * C - nz * S; by -= (Math.abs(right) < 0.05 ? (i % 2 ? 1 : -1) : Math.sign(right)) * k * 1.7; if (dx * S + dz * C > 0 && far < need * 1.35 && o.v < v) slow = Math.min(slow, clamp(0.35 + o.v / Math.max(0.5, v))); }
      b.aside += (clamp(by, -1.15, 1.15) - b.aside) * 0.45; b.slows = slow; } w.yaw += b.aside; w.v *= b.slows; }
  }
  /** What stands in the way of somebody who goes: a tree, a rock, deep water, or one of us. Each feels a second and more ahead, ten times a second, and bends to where it is free, or slows down. */ private cells = new Map<number, boolean>(); private bent = new Map<Body, { by: number; slow: number }>(); /** They may go so deep (m). */ wades = 0.12; private n = 0;
  /** The edge of a cliff, or of an island in the air: nobody goes over it. */ private sheer(x: number, z: number) { const h = this.g.height, y = h(x, z); return Math.max(Math.abs(h(x + 1.6, z) - y), Math.abs(h(x - 1.6, z) - y), Math.abs(h(x, z + 1.6) - y), Math.abs(h(x, z - 1.6) - y)) > 2.3; }
  /** Free to go there. (The page calls no water free, for it asks for herds on dry land: whoever was to bathe shied at the edge, and most of eight hippos stood on the grass; 20261229, 14.2 km. For those who go into it only what is too deep for them is not.) */
  protected open(x: number, z: number, r: number) { return (this.wades > 1 && this.g.deep(x, z) > 0.02) || this.g.free(x, z, r); }
  private taken(x: number, z: number): boolean { const i = Math.round(x / 2), j = Math.round(z / 2), k = i * 100003 + j; let y = this.cells.get(k); if (y === undefined) this.cells.set(k, (y = !this.open(i * 2, j * 2, 1.5) || this.g.deep(i * 2, j * 2) > this.wades || this.sheer(i * 2, j * 2))); return y; }
  /** So near to our road nobody goes (m): wild ones keep off it, whether we are there just now or not. */ shy = 4.4;
  /** Who turns round near our road does it on the side away from it, though that be the longer way. */
  private around(b: Body, yaw: number, go: number) { const g = this.g; if (g.road(b.x, b.z) > 3 + 1.3 * go) return yaw; const a = near(b.yaw, toRoad(g, b.x, b.z)), d = near(b.yaw, yaw); return a * d > 0 && Math.abs(a) < Math.abs(d) - 0.05 ? b.yaw - Math.sign(d) * 1.5 : yaw; }
  private feel(now: number) { const g = this.g as Place & { ours?(x: number, z: number, r: number, t: number): boolean }, n = ++this.n; this.bodies.forEach((b, i) => { const w = b.four.wish, v = w.v * Math.sqrt(b.size); if (b.down || b.busy || v < 0.4) return; let q = this.bent.get(b); if (!q || (n + i) % 6 === 0) { const go = Math.max(b.v, v * 0.6), near1 = !!g.ours && g.road(b.x, b.z) < 40, room = 3.5 + 0.45 * go, bad = (a: number) => { for (const s of [0.45, 0.9, 1.5]) { const x = b.x + Math.sin(a) * (go * s + 0.8), z = b.z + Math.cos(a) * (go * s + 0.8); if (this.taken(x, z) || (near1 && g.ours!(x, z, room, now + s))) return s; } return 0; }, first = bad(w.yaw); q = { by: 0, slow: 1 };
      // (who has got too near to it goes off it, at once and by the shortest way)
      /* (along our road, and away from it) */ const [ax, az] = this.along(b.x, b.z, Math.sin(w.yaw) * go, Math.cos(w.yaw) * go), way = near(w.yaw, Math.atan2(ax, az));
      if (Math.abs(way) > 0.05 && !this.taken(b.x + 0.09 * go * ax, b.z + 0.09 * go * az)) q.by = way; else if (first) { const was = this.bent.get(b)?.by ?? 0, s = was ? Math.sign(was) : Math.sin(b.yaw - w.yaw) >= 0 ? 1 : -1; let best = 0; for (const o of [0.35, 0.7, 1.1, 1.6, 2.2]) { if (!bad(w.yaw + s * o)) { best = s * o; break; } if (!bad(w.yaw - s * o)) { best = -s * o; break; } } q = best ? { by: best, slow: first < 0.6 ? 0.7 : 1 } : { by: Math.PI * 0.8 * s, slow: first < 0.6 ? 0.15 : 0.4 }; } this.bent.set(b, q); } w.yaw = this.around(b, w.yaw + q.by, Math.max(b.v, v)); w.v *= q.slow; }); }
  /** (From here on with chances of its own: so it goes as it was rehearsed, however long they grazed before.) */
  begin(_now: number) { this.due = undefined; if (this.b < 0) (this.b = 0), (this.R = rng(((this.p.seed ^ 0x2f6e2b1) >>> 0) || 7)); }
  /** Begins at this second of its own clock, to the tick, as when it was rehearsed (stage.ts; a tick later, and a cheetah's hunt ran 25 m further on). */ due?: number;
  abstract step(dt: number): void; abstract long: number;
  done(_now: number) { return this.b < 0 ? 0 : clamp(this.b / this.long); }
  leave(now: number) { this.gone = true; return now + (this.left ||= 12); }
  /** What is thrown up here: snow, or dust. */ throws: "snow" | "dust" = "snow"; private puffs: { t: number; x: number; z: number; r: number; much: number; up: number; is?: "splash" }[] = []; protected lying: ReturnType<NonNullable<Played["marks"]>> = [];
  /** Something is thrown up: so wide at first (m), and so much of it (0 to 1). It spreads and settles within two seconds. */
  puff(x: number, z: number, r: number, much: number, up = 0) { this.puffs.push({ t: this.t, x, z, r, much, up }); if (this.puffs.length > 90) this.puffs.shift(); }
  /** The same of water. */ splash(x: number, z: number, r: number, much: number, up = 0) { this.puffs.push({ t: this.t, x, z, r, much, up, is: "splash" }); if (this.puffs.length > 90) this.puffs.shift(); }
  marks(now: number) { const t = this.own(now); this.puffs = this.puffs.filter((q) => t - q.t < 2); return [...this.lying, ...this.puffs.filter((q) => q.t <= t).map((q) => { const u = (t - q.t) / 2; const wet = q.is === "splash"; return { is: q.is ?? this.throws, x: q.x, z: q.z, r: q.r * (1 + (wet ? 1.1 : 1.9) * Math.sqrt(u)), much: q.much * (1 - u) ** (wet ? 2.6 : 1.6) * sm(0, 0.04, u), ...(q.up ? { up: Math.max(0, q.up - (wet ? 9 : 1.2) * u * u) } : {}) }; })]; }
  /** Two bodies are not in one place: whoever comes too near another is pushed off it, a little in each step, so that they shoulder past each other. */
  private part() { const B = this.bodies; for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) { const a = B[i], b = B[j]; if (a.passes === b || b.passes === a) continue; const A = a.mid, C = b.mid; if ((C.x - A.x) ** 2 + (C.z - A.z) ** 2 > 30) continue;
    // (now, and as it will be in a moment if both go on so: they give way before they touch)
    const n = apart(a, b), s = apart(a, b, 0.18), room = a.wide + b.wide, over = Math.max(room - n.d, 0.8 * (room - s.d)); if (over <= 0) continue; const w = room - n.d > 0 ? n : s, k = Math.min(0.055 + 0.3 * Math.max(0, over - 0.2), over * 0.24), m = a.heavy + b.heavy, wa = b.down ? 1 : a.down ? 0 : b.heavy / m; a.shove(-w.x * k * wa, -w.z * k * wa); b.shove(w.x * k * (1 - wa), w.z * k * (1 - wa)); } }
  /** They go together: each as it wants, held to its neighbours and off them, and inside the room there is. */
  /** Who comes near our road bends along it and away from it, the more the nearer it is: the same pace, another way. */
  protected along(x: number, z: number, vx: number, vz: number): [number, number] {
    const s = Math.hypot(vx, vz), g = this.g, far = this.shy + 7; if (s < 0.3) return [vx, vz]; let d = 99, at = 0; for (const t of [0, 0.6, 1.2]) { const q = g.road(x + vx * t, z + vz * t); if (q < d) (d = q), (at = t); } if (d >= far) return [vx, vz];
    const t = g.road(x, z) < 16 ? 0 : at * 0.5, a = toRoad(g, x + vx * t, z + vz * t), S = Math.sin(a), C = Math.cos(a), k = clamp((1.25 * (far - d)) / 7), to = vx * S + vz * C; if (to > 0) (vx -= S * to * k), (vz -= C * to * k); /* (outward only who is really too near: a whole herd that was pushed out from fifteen metres on ran off across the land) */ const o = 0.5 * k * clamp((this.shy + 2.5 - d) / 3); (vx -= S * s * o), (vz -= C * s * o); const n = Math.hypot(vx, vz) || 1; return [(vx * s) / n, (vz * s) / n];
  }
  protected flock(H: Body[], mind: (b: Body, i: number) => Mind, room: number) {
    const V = H.map((b) => { const m = b.mid; return { x: m.x, z: m.z, vx: Math.sin(b.yaw) * b.v, vz: Math.cos(b.yaw) * b.v }; });
    H.forEach((b, i) => {
      if (b.down) return; const m = mind(b, i), me = V[i]; let [vx, vz] = [m.vx, m.vz], cx = 0, cz = 0, ax = 0, az = 0, n = 0, sx = 0, sz = 0;
      for (let j = 0; j < H.length; j++) if (j !== i && !H[j].down) { const o = V[j], dx = o.x - me.x, dz = o.z - me.z, d = Math.hypot(dx, dz) || 0.1; if (d < 16) { const w = 1 / (1 + d * 0.25); (cx += dx * w), (cz += dz * w), (ax += o.vx * w), (az += o.vz * w), (n += w); } 
        // (room: as it is now, and as it will be in half a second if both go on so)
        for (const f of [0, 0.5]) { const px = dx + (o.vx - me.vx) * f, pz = dz + (o.vz - me.vz) * f, e = Math.hypot(px, pz) || 0.1; if (e < m.room) { const k = ((m.room - e) / m.room) ** 1.5 / e; (sx -= px * k), (sz -= pz * k); } } }
      if (n) { const q = m.herd, fast = Math.hypot(vx, vz); (vx = vx * (1 - 0.55 * q) + (ax / n) * 0.55 * q + clamp(cx / n / 6, -1, 1) * q * fast * 0.45), (vz = vz * (1 - 0.55 * q) + (az / n) * 0.55 * q + clamp(cz / n / 6, -1, 1) * q * fast * 0.45); }
      const fast = Math.max(0.6, Math.hypot(vx, vz)); (vx += sx * fast * 1.5), (vz += sz * fast * 1.5);
      // (the edge of the room: they bend along it, the way they are going already)
      { const dx = me.x - this.home.x, dz = me.z - this.home.z, d = Math.hypot(dx, dz) || 1, k = sm(room * 0.62, room, d); if (k > 0) { const out = (vx * dx + vz * dz) / d, s = Math.hypot(vx, vz), turn = me.vx * dz - me.vz * dx > 0 ? 1 : -1; if (out > -0.2 * s) (vx += (-dx / d) * k * s * 0.9 + (dz / d) * turn * k * s * 0.6), (vz += (-dz / d) * k * s * 0.9 - (dx / d) * turn * k * s * 0.6); } }
      // (and our road: the whole herd bends along it, long before anybody is there)
      [vx, vz] = this.along(me.x, me.z, vx, vz);
      const v = Math.min(m.most, Math.hypot(vx, vz)); if (v < 0.12) b.go(0); else b.go(v, Math.atan2(vx, vz));
    });
  }
}

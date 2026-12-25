// The camera of the travellers' films (walk.mjs film --act=acts/rig.js,acts/NAME.js): told by keys, beside the way and the three who walk on it, in metres of the world (x east, y up, z north).
// A key: [second, { on, right, up }, { on, right, up }]: where the camera is and what it looks at, both so many metres farther along the way than the middle of the three, to its right, and over it. Between two keys
// it glides, gently off and gently on; nothing is ever cut. `hold`: a place of the way (m) from which `on` is counted in place of the three (a view stays where it is while they walk through it).
const ease = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * t * (t * (6 * t - 15) + 10); }, step = (a, b, x) => ease((x - a) / (b - a)), mixd = (a, b, k) => a + (b - a) * k;
const three = () => { const m = [0, 1, 2].map((i) => P.mate(i)); return { x: (m[0].x + m[1].x + m[2].x) / 3, z: (m[0].z + m[1].z + m[2].z) / 3 }; };
/** Which way the way goes there, over some metres of it. */
const heads = (s, r = 14) => { let x = 0, z = 0; for (const q of [0.4, 0.7, 1]) { const a = P.way(s - r * q), b = P.way(s + r * q), l = Math.hypot(b.x - a.x, b.z - a.z) || 1; (x += (b.x - a.x) / l), (z += (b.z - a.z) / l); } const l = Math.hypot(x, z); return [x / l, z / l]; };
const beside = (s, o, high) => { const p = P.way(s + o.on), [dx, dz] = heads(s + 0.5 * o.on), q = P.way(s); return { x: mixd(p.x, q.x + dx * o.on, 0.5) + dz * o.right, z: mixd(p.z, q.z + dz * o.on, 0.5) - dx * o.right, y: (high ?? mixd(p.y, q.y, 0.5)) + o.up }; };
const last = {};
/** What moves in bends and steps comes evenly: a critically damped spring for each number. */
const evenly = (name, v, dt, w) => { const o = (last[name] ??= { x: v, v: 0 }); if (Math.abs(v - o.x) > 60) (o.x = v), (o.v = 0); const n = Math.max(1, Math.ceil(dt * 120)); for (let i = 0; i < n; i++) (o.v += (w * w * (v - o.x) - 2 * w * o.v) * (dt / n)), (o.x += (o.v * dt) / n); return o.x; };
/** The three go as `goes(t)` says (m/s), from `s0` (metres of the way) on, whatever the walk under the camera does; the walk follows them, so that the land is there. */
const s00 = P.where().along, lead = P.party.constructor.lead, staged = (goes, s0 = s00 + 14) => { const own = P.party.constructor.prototype.step; let S = s0, first = true; P.party.staged = true; P.party.step = function (now, dt, us, going, end, st) { const v = goes(clock.t); S = Math.max(S, this.s - 1) + v * dt; if (first) this.land(), (first = false); own.call(this, now, dt, S - lead(v), v, end, st); }; };
const clock = { t: -5 };
const camera = (keys, { hold, soft = 2.2, over = 1.7 } = {}) => (t, dt) => {
  clock.t = t; let i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
  const a = keys[i], b = keys[Math.min(keys.length - 1, i + 1)], k = b === a ? 0 : ease((t - a[0]) / (b[0] - a[0])), at = (n) => ({ on: mixd(a[n].on, b[n].on, k), right: mixd(a[n].right, b[n].right, k), up: mixd(a[n].up, b[n].up, k) });
  // (the middle of the three, along the way)
  const s = hold ?? P.mid(), p = beside(s, at(1)), q = beside(s, at(2)), w = soft, d = dt || 1 / 30, c = { x: evenly("x", p.x, d, w), y: evenly("y", p.y, d, w), z: evenly("z", p.z, d, w) }, g = { x: evenly("gx", q.x, d, w), y: evenly("gy", q.y, d, w), z: evenly("gz", q.z, d, w) };
  c.y = Math.max(c.y, evenly("floor", P.height(c.x, c.z) + over, d, 3));
  return { ...c, yaw: Math.atan2(g.x - c.x, g.z - c.z), pitch: Math.atan2(g.y - c.y, Math.hypot(g.x - c.x, g.z - c.z)) };
};
/** Nobody else about: for a close look at the three alone. */
const alone = () => { for (const h of P.herds.all) if (h.site !== -9) h.until ??= P.time() - 9; };

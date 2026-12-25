// 12.83 32 The same at 30x: the camera lifts off, passes over the three and flies on; at the next great place they sit and wait, get up and walk on before us.
// (it takes three seconds to come up to 40 m/s, 30x, and three and a half to come down from it)
const T0 = 4, T1 = 21.5, UP = 3, DOWN = 3.5, V = 40, speed = (t) => V * step(T0, T0 + UP, t) * (1 - step(T1 - DOWN, T1, t)), far = V * (T1 - T0 - (UP + DOWN) / 2);
const start = s00 + 14 - 2.3, wait = s00 + 14 + far + 1.35 * 9 + 2, own = P.party.constructor.prototype.step; let S = s00 + 14, there = false, gone = 0; P.party.staged = true;
// (over they go to the next place only when we have long passed them)
P.party.step = function (now, dt, us, going, end, st) { const t = clock.t; if (!there && t > 10) { there = true; S = wait; this.was = []; this.s = S; this.v = 0; this.resting = true; this.down = this.down.map(() => now - 9); } if (t > 23.5) this.resting = false; const v = there ? (t > 23.5 ? 1.35 : 0) : 1.35; S = Math.max(S, this.s - 1) + (this.seated ? 0 : v * dt); own.call(this, now, dt, S - lead(v), v, end, st); };
return (t, dt) => {
  clock.t = t; const d = dt || 1 / 30; gone += speed(t) * d; P.walk(true, Math.max(1, speed(t) / 1.35));
  const s = start + 1.35 * (Math.min(t, T0) + 5) + gone + 1.35 * Math.max(0, t - 27.5) * step(27, 29.5, t), h = step(T0 - 0.5, T0 + 5, t) * (1 - step(T1 - 6, T1 + 0.5, t)), p = beside(s, { on: -9.5, right: 2.6, up: 3.4 + 24 * h }), q = beside(s, { on: 12 + 110 * h, right: 0, up: 1.3 - 2 * h });
  const c = { x: evenly("x", p.x, d, 3), y: evenly("y", p.y, d, 1.6), z: evenly("z", p.z, d, 3) }, g = { x: evenly("gx", q.x, d, 3), y: evenly("gy", q.y, d, 1.6), z: evenly("gz", q.z, d, 3) }; c.y = Math.max(c.y, evenly("floor", P.height(c.x, c.z) + 1.9, d, 2.5));
  return { ...c, yaw: Math.atan2(g.x - c.x, g.z - c.z), pitch: Math.atan2(g.y - c.y, Math.hypot(g.x - c.x, g.z - c.z)) };
};

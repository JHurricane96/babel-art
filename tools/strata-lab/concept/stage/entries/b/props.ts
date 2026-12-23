// Things people (and others) have made, for the entry scene.
import { Mesh, tube, rng, hex, add, sub, mul, norm, mix, lerp, clamp, tone, blob, grow, n3, poly, box, lathe, stick, rotY, frame, cross, TAU, type V3, type Limb, type MeshData } from "./kit";
import { PAL, ramp, flakes, type Pal } from "./trees";

const W = { plank: hex("#9a6a3e"), dark: hex("#54382a"), roof: hex("#c4502c"), roof2: hex("#2f8078"), door: hex("#2c7f88"), cream: hex("#ecdcb4"), rope: hex("#c8b078"), stone: hex("#9a9a90"), stoneD: hex("#74766e"), moss: hex("#6a8a3a") };
export const GLOW = { warm: [0.62, 0.36, 0.1] as V3, lamp: [0.75, 0.42, 0.12] as V3, cyan: [0.2, 0.62, 0.7] as V3, pale: [0.5, 0.7, 0.62] as V3 };
export type Lamp = { at: V3; color: string; power: number; reach?: number };

// ---- the great tree, with a house in it. Front is +z.
const RT: [number, number][] = [[-1.2, 4.9], [-0.3, 4.3], [0.6, 3.6], [1.6, 3.1], [3, 2.8], [5, 2.6], [7.5, 2.45], [10, 2.4], [12.5, 2.55], [14.5, 2.9]];
export function rAt(y: number) {
  for (let i = 0; i + 1 < RT.length; i++) if (y <= RT[i + 1][0]) return lerp(RT[i][1], RT[i + 1][1], clamp((y - RT[i][0]) / (RT[i + 1][0] - RT[i][0])));
  return RT[RT.length - 1][1];
}
const on = (az: number, y: number, out = 0): V3 => [Math.sin(az) * (rAt(y) + out), y, Math.cos(az) * (rAt(y) + out)];
const yawOf = (az: number) => az - Math.PI / 2; // box x along the radius

export function lantern(m: Mesh, e: Mesh, p: V3, s = 1, col: V3 = GLOW.lamp) {
  lathe(e, p, [[0.07 * s, -0.2 * s], [0.17 * s, -0.08 * s], [0.17 * s, 0.08 * s], [0.07 * s, 0.2 * s]], 6, () => col);
  lathe(m, p, [[0.09 * s, 0.2 * s], [0.02, 0.3 * s]], 6, () => W.dark);
  lathe(m, p, [[0.03, -0.3 * s], [0.09 * s, -0.2 * s]], 6, () => W.dark);
}
function windowAt(m: Mesh, e: Mesh, az: number, y: number, r = 0.45, flowers?: V3) {
  const f = frame(on(az, y, 0.04), az, 0, 0); // local z points out
  const ring = (rr: number, z: number) => Array.from({ length: 10 }, (_, k) => f([Math.cos((k / 10) * TAU) * rr, Math.sin((k / 10) * TAU) * rr, z]));
  poly(m, ring(r * 1.3, 0.0), W.dark);
  poly(e, ring(r, 0.05), GLOW.warm);
  for (const [a, b] of [[[-r, 0, 0.08], [r, 0, 0.08]], [[0, -r, 0.08], [0, r, 0.08]]] as [V3, V3][]) stick(m, f(a), f(b), 0.035, W.dark, 4);
  poly(m, [f([-r * 1.35, r * 1.3, 0]), f([r * 1.35, r * 1.3, 0]), f([r * 1.35, r * 1.02, 0.5]), f([-r * 1.35, r * 1.02, 0.5])], W.roof2);
  if (flowers) {
    box(m, f([0, -r * 1.45, 0.18]), [r * 2.2, 0.2, 0.3], W.plank, { yaw: az });
    for (let k = 0; k < 7; k++) blob(m, f([(k / 6 - 0.5) * r * 2, -r * 1.45 + 0.3 + (k % 2) * 0.06, 0.2]), 0.1, () => (k % 3 ? flowers : hex("#5f9a3c")), { lvl: 0, rough: 0, facet: 0.6 });
  }
}

export function greatTree(seed: number): { meshes: MeshData[]; lamps: Lamp[]; balcony: V3; chimney: V3 } {
  const rnd = rng(seed), b = new Mesh("bark"), f = new Mesh("foliage", true), m = new Mesh("solid"), e = new Mesh("emissive"), lamps: Lamp[] = [];
  const base = hex("#5e4534");
  const col = (_i: number, _k: number, p: V3): V3 => {
    const n = n3(p[0] * 1.1, p[1] * 0.35, p[2] * 1.1, seed), mo = n3(p[0] * 0.5, p[1] * 0.4, p[2] * 0.5, seed + 4);
    let c = tone(base, 0.72 + 0.55 * n);
    c = mix(c, hex("#6c8c38"), clamp((0.5 - mo) * 5) * clamp(1.15 - p[1] / 7) * 0.85);
    return c;
  };
  // the stem, in many short rings so the colour can change up it
  const trunk: Limb = { p: [], r: [], w: [] };
  for (let y = -1.2; y <= 14.6; y += 0.7) { trunk.p.push([Math.sin(y * 0.3) * 0.15, y, Math.cos(y * 0.23) * 0.12]); trunk.r.push(rAt(y)); trunk.w.push(0); }
  const ridge = (p: V3) => n3(Math.atan2(p[0], p[2]) * 5.5, p[1] * 0.16, 0, seed + 2) * 0.7 + n3(Math.atan2(p[0], p[2]) * 13, p[1] * 0.4, 3, seed + 5) * 0.3;
  const tcol = (i: number, k: number, p: V3): V3 => tone(col(i, k, p), 0.55 + 0.75 * ridge(p));
  tube(b, trunk, 32, tcol, { lobes: (i) => Math.max(0, 0.3 - i * 0.07), relief: (_i, _k, p) => 0.95 + 0.13 * ridge(p) });
  // knots and a hollow
  for (const [az, y, r] of [[-0.35, 6.9, 0.55], [0.9, 7.2, 0.4], [-1.1, 4.2, 0.5], [0.3, 11.6, 0.6], [1.5, 3.2, 0.45]] as [number, number, number][]) blob(b, on(az, y, -r * 0.45), [r, r * 1.2, r], (_u, p) => tone(base, 0.7 + 0.4 * n3(p[0] * 2, p[1] * 2, p[2] * 2, 3)), { lvl: 2, rough: 0.3, facet: 0.2, seed: y });
  // roots that walk out into the water
  for (let i = 0; i < 9; i++) {
    const az = (i / 9) * TAU + 0.45 + rnd() * 0.3, L = 4 + rnd() * 3.5;
    if (Math.abs(Math.atan2(Math.sin(az), Math.cos(az))) < 0.5) continue;
    tube(b, grow(rnd, [Math.sin(az) * 3.2, 1.1 + rnd() * 0.5, Math.cos(az) * 3.2], [Math.sin(az), -0.25, Math.cos(az)], L, 0.6 + rnd() * 0.25, 0.12, 6, { bend: [0, -0.75, 0], wob: 0.35 }), 6, col);
  }
  // limbs and crown
  const K = { pal: [hex("#9a5c14"), hex("#e39a1c"), hex("#ffd648")] as Pal, nc: [0, 17, 0] as V3 };
  const leaf = (c: V3, R: number, fl = 0.62, pal = K.pal) => {
    const j = rnd() * 100, sh = (rnd() - 0.5) * 0.3;
    blob(f, c, [R, R * fl, R], (u, p) => ramp(pal, clamp(u[1] * 0.42 + 0.48 + sh + (n3(p[0] * 0.5, p[1] * 0.5, p[2] * 0.5, j) - 0.5) * 0.5)), { seed: j, rough: 0.26, freq: 1.9, lvl: 3, facet: 0.45, nc: K.nc, nb: 0.5, flat: 0.5, turn: rnd() * 6, open: (u) => clamp(0.6 + 0.4 * (u[1] * 0.5 + 0.5)) });
    flakes(f, c, [R, R * fl, R], 420, (t) => ramp(pal, clamp(t + sh)), K.nc, rnd, 0.5);
  };
  const tips: V3[] = [];
  const NL = 7;
  for (let i = 0; i < NL; i++) {
    const az = (i / NL) * TAU + 0.5 + (rnd() - 0.5) * 0.4, el = 0.35 + rnd() * 0.45, L = 10 + rnd() * 5;
    const l = grow(rnd, [Math.sin(az) * 1.3, 13 + (i % 3) * 0.6, Math.cos(az) * 1.3], [Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)], L, 1.0, 0.22, 7, { bend: [0, 0.55, 0], wob: 0.3 });
    tube(b, l, 8, col);
    const R = 4.2 + rnd() * 2;
    leaf(add(l.p[7], [0, R * 0.2, 0]), R);
    tips.push(l.p[4], l.p[6]);
    const l2 = grow(rnd, l.p[3], [Math.sin(az + 0.9) * 0.8, 0.5, Math.cos(az + 0.9) * 0.8], L * 0.55, 0.5, 0.12, 5, { bend: [0, 0.3, 0], wob: 0.3 });
    tube(b, l2, 6, col);
    leaf(add(l2.p[5], [0, 0.6, 0]), 3 + rnd() * 1.4);
    tips.push(l2.p[3]);
    if (i % 2 === 0) leaf(add(l.p[5], [0, 2.4, 0]), 3.4 + rnd());
  }
  for (let i = 0; i < 4; i++) leaf([(rnd() - 0.5) * 7, 23 + rnd() * 4, (rnd() - 0.5) * 7], 5 + rnd() * 1.5);
  // ---- the door, in a porch
  {
    const z0 = rAt(1.2) - 0.5;
    box(m, [0, 0.55, z0 + 0.7], [2.1, 2.5, 1.9], W.plank);
    for (const sx of [-1, 1]) poly(m, [[sx * 1.4, 3.0, z0 - 0.4], [sx * 1.4, 3.0, z0 + 1.95], [0, 4.0, z0 + 1.95], [0, 4.0, z0 - 0.4]], [tone(W.roof, 1.05), W.roof, tone(W.roof, 0.9), tone(W.roof, 0.95)]);
    poly(m, [[-1.05, 3.05, z0 + 1.66], [1.05, 3.05, z0 + 1.66], [0, 3.8, z0 + 1.66]], W.cream);
    poly(m, [[-0.55, 0.6, z0 + 1.67], [0.55, 0.6, z0 + 1.67], [0.55, 2.3, z0 + 1.67], [0.32, 2.62, z0 + 1.67], [-0.32, 2.62, z0 + 1.67], [-0.55, 2.3, z0 + 1.67]], W.door);
    poly(e, Array.from({ length: 8 }, (_, k) => [Math.cos((k / 8) * TAU) * 0.2, 1.95 + Math.sin((k / 8) * TAU) * 0.2, z0 + 1.7] as V3), GLOW.warm);
    for (let k = 0; k < 4; k++) box(m, [0.1 * k - 0.1, 0.42 - k * 0.24, z0 + 2.0 + k * 0.62], [2.3 - k * 0.2, 0.24, 0.8], tone(W.stone, 1 - k * 0.04), { yaw: (k - 1.5) * 0.08 });
    lantern(m, e, [1.35, 2.3, z0 + 1.75], 1.1);
    stick(m, [1.05, 2.75, z0 + 1.5], [1.4, 2.75, z0 + 1.8], 0.03, W.dark, 4);
    lamps.push({ at: [1.3, 2.2, z0 + 2.4], color: "#ffa850", power: 26, reach: 16 });
  }
  // ---- the stair across the front, up to the left
  const N = 31, railA: V3[] = [];
  for (let i = 0; i <= N; i++) {
    const az = 1.55 - (3.2 * i) / N, y = 0.5 + (6.5 * i) / N, p = on(az, y, 0.5);
    box(m, [p[0], y, p[2]], [1.25, 0.09, 0.52], i % 2 ? W.plank : tone(W.plank, 0.88), { yaw: yawOf(az) });
    const q = on(az, y, 1.08);
    if (i % 3 === 0) { stick(m, q, add(q, [0, 0.95, 0]), 0.035, W.dark, 4); stick(m, on(az, y - 0.05, -0.1), add(q, [0, -0.02, 0]), 0.04, W.dark, 4); }
    railA.push(add(q, [0, 0.95, 0]));
  }
  tube(m, { p: railA, r: railA.map(() => 0.04), w: railA.map(() => 0) }, 4, () => W.dark);
  // ---- the balcony on the left, where the stair lands and the bridge leaves
  const by = 7.0, a0 = -2.5, a1 = -1.35, railB: V3[] = [];
  for (let k = 0; k < 10; k++) {
    const az = lerp(a0, a1, k / 9), az2 = lerp(a0, a1, (k + 1) / 9);
    if (k < 9) poly(m, [on(az, by, -0.1), on(az, by, 1.9), on(az2, by, 1.9), on(az2, by, -0.1)], k % 2 ? W.plank : tone(W.plank, 0.86));
    if (k < 9) poly(m, [on(az, by - 0.14, 1.9), on(az2, by - 0.14, 1.9), on(az2, by, 1.9), on(az, by, 1.9)], W.dark);
    const q = on(az, by, 1.85);
    if (k !== 4 && k !== 5) { stick(m, q, add(q, [0, 0.95, 0]), 0.04, W.dark, 4); }
    railB.push(add(q, [0, 0.95, 0]));
    if (k % 3 === 0) stick(m, on(az, by - 1.6, 0), add(q, [0, -0.1, 0]), 0.06, W.dark, 4);
  }
  for (const seg of [railB.slice(0, 5), railB.slice(5)]) tube(m, { p: seg, r: seg.map(() => 0.04), w: seg.map(() => 0) }, 4, () => W.dark);
  windowAt(m, e, -1.9, by + 1.2, 0.5);
  lantern(m, e, add(on(-1.45, by + 2.0, 1.2), [0, 0, 0]), 1.2);
  lamps.push({ at: on(-1.5, by + 1.8, 1.6), color: "#ffa850", power: 18, reach: 14 });
  // ---- windows
  windowAt(m, e, 0.62, 4.5, 0.46, hex("#e84a5a"));
  windowAt(m, e, -0.78, 2.7, 0.4);
  windowAt(m, e, 0.12, 9.1, 0.5, hex("#f2c230"));
  windowAt(m, e, -0.62, 10.7, 0.4);
  windowAt(m, e, -0.05, 5.6, 0.34);
  lamps.push({ at: on(0.62, 4.4, 1.2), color: "#ffa850", power: 10, reach: 10 }, { at: on(0.1, 9, 1.2), color: "#ffa850", power: 10, reach: 10 });
  // ---- a cabin high on the right, on its own deck
  {
    const az = 1.05, y = 9.6, f2 = frame(on(az, y, 0.9), az, 0, 0), yaw = az;
    const P = (p: V3) => f2(p);
    box(m, P([0, -0.16, 0]), [3.4, 0.16, 3.0], W.dark, { yaw });
    box(m, P([0, 0, -0.1]), [2.6, 2.0, 2.3], W.cream, { yaw });
    for (const sx of [-1, 1]) poly(m, [P([sx * 1.75, 1.85, -1.5]), P([sx * 1.75, 1.85, 1.5]), P([0, 3.5, 1.5]), P([0, 3.5, -1.5])], [tone(W.roof, 1.1), W.roof, tone(W.roof, 0.85), tone(W.roof, 0.95)]);
    poly(m, [P([-1.3, 2.0, 1.06]), P([1.3, 2.0, 1.06]), P([0, 3.25, 1.06])], W.cream);
    poly(e, [P([-0.4, 0.7, 1.07]), P([0.4, 0.7, 1.07]), P([0.4, 1.5, 1.07]), P([-0.4, 1.5, 1.07])], GLOW.warm);
    stick(m, P([0, 0.7, 1.09]), P([0, 1.5, 1.09]), 0.03, W.dark, 4);
    stick(m, P([-0.4, 1.1, 1.09]), P([0.4, 1.1, 1.09]), 0.03, W.dark, 4);
    poly(e, [P([-1.31, 0.8, -0.3]), P([-1.31, 0.8, 0.4]), P([-1.31, 1.5, 0.4]), P([-1.31, 1.5, -0.3])], GLOW.warm);
    for (const [sx, sz] of [[-1.5, 1.3], [1.5, 1.3], [1.5, -1.2]]) stick(m, P([sx, -0.2, sz]), P([sx * 0.2, -3.2, -0.9]), 0.07, W.dark, 4);
    stick(m, P([0.75, 2.6, -0.3]), P([0.75, 4.3, -0.3]), 0.13, W.stoneD, 5);
    lamps.push({ at: P([0, 1.2, 2.2]), color: "#ffa850", power: 12, reach: 10 });
  }
  const chimney = frame(on(1.05, 9.6, 0.9), 1.05)([0.75, 4.4, -0.3]);
  // ---- lanterns hung from the limbs, and shelf fungus, and ivy
  let k = 0;
  for (const t of tips) {
    if (k++ % 2 || t[2] < -2) continue;
    const drop = 2.5 + rnd() * 3.5, p: V3 = [t[0], t[1] - drop, t[2]];
    stick(m, t, add(p, [0, 0.3, 0]), 0.015, W.dark, 3);
    lantern(m, e, p, 1.3 + rnd() * 0.5, k % 4 === 1 ? ([0.8, 0.3, 0.14] as V3) : GLOW.lamp);
    if (k % 4 === 1) lamps.push({ at: p, color: "#ffa850", power: 9, reach: 12 });
  }
  for (let i = 0; i < 9; i++) {
    const az = -1.2 + rnd() * 2.6, y = 1.5 + rnd() * 9, p = on(az, y, -0.05), s = 0.3 + rnd() * 0.35;
    lathe(m, p, [[0.02, -0.12 * s], [s, 0], [s * 0.6, 0.12 * s], [0.02, 0.16 * s]], 7, (i2) => (i2 === 1 ? hex("#f0e4c4") : hex("#d89a4a")), { arc: [0, Math.PI], f: (q) => add(p, rotY(q, az)) });
  }
  for (let i = 0; i < 16; i++) {
    const az = 0.7 + rnd() * (TAU - 1.4), y = -0.2 + rnd() * 2.2, R = 0.5 + rnd() * 0.6;
    blob(f, on(az, y, 0.1), [R, R * 0.7, R], (u) => ramp(PAL.oak, clamp(0.5 + u[1] * 0.4)), { lvl: 1, rough: 0.3, facet: 0.5, seed: i, open: () => 0.8 });
  }
  return { meshes: [b.done(true), f.done(), m.done(), e.done()], lamps, balcony: on(-1.95, by, 1.9), chimney };
}

/** A rope bridge between two points (world), sagging. */
export function ropeBridge(a: V3, b: V3, sag: number, seed: number): MeshData[] {
  const m = new Mesh("solid"), e = new Mesh("emissive"), rnd = rng(seed), d = sub(b, a), L = Math.hypot(d[0], d[2]), n = Math.round(L / 0.5), yaw = Math.atan2(-d[2], d[0]);
  const side: V3 = norm([d[2], 0, -d[0]]), at = (t: number): V3 => [a[0] + d[0] * t, a[1] + d[1] * t - sag * 4 * t * (1 - t), a[2] + d[2] * t];
  const rails: V3[][] = [[], []];
  for (let i = 0; i <= n; i++) {
    const t = i / n, p = at(t), miss = rnd() < 0.06 && i > 3 && i < n - 3;
    if (!miss) box(m, add(p, [0, (rnd() - 0.5) * 0.04, 0]), [0.34, 0.06, 1.15], i % 2 ? W.plank : tone(W.plank, 0.82), { yaw: yaw + (rnd() - 0.5) * 0.12 });
    for (const s of [0, 1]) {
      const q = add(add(p, mul(side, (s ? 1 : -1) * 0.6)), [0, 1.0 + 0.25 * Math.cos((t - 0.5) * Math.PI) * 0 - 0.0, 0]);
      rails[s].push(q);
      if (i % 3 === 0) stick(m, add(p, mul(side, (s ? 1 : -1) * 0.57)), q, 0.022, W.rope, 3);
    }
  }
  for (const r of rails) tube(m, { p: r, r: r.map(() => 0.035), w: r.map(() => 0) }, 4, () => W.rope);
  for (const t of [0.24, 0.5, 0.76]) {
    const p = add(at(t), [0, -0.75, 0]);
    stick(m, at(t), add(p, [0, 0.3, 0]), 0.015, W.dark, 3);
    lathe(e, p, [[0.06, -0.2], [0.17, -0.08], [0.17, 0.08], [0.06, 0.2]], 6, () => GLOW.lamp);
  }
  // bunting on one rail
  const cols = [hex("#d8402c"), hex("#f0c030"), hex("#3a8fa0"), hex("#f4ead0")];
  for (let i = 1; i < n - 1; i += 2) {
    const p = rails[1][i], q = rails[1][i + 1], mid = add(mul(add(p, q), 0.5), [0, -0.42, 0]);
    poly(m, [add(p, [0, -0.04, 0]), add(q, [0, -0.04, 0]), mid], cols[(i >> 1) % 4]);
  }
  return [m.done(), e.done()];
}

/** A deck round a stem at height y, with a rail and a small round hut. */
export function treeDeck(y: number, r: number, seed: number): MeshData[] {
  const m = new Mesh("solid"), e = new Mesh("emissive"), n = 12;
  for (let k = 0; k < n; k++) {
    const a = (k / n) * TAU, a2 = ((k + 1) / n) * TAU, P = (aa: number, rr: number, yy = y): V3 => [Math.cos(aa) * rr, yy, Math.sin(aa) * rr];
    poly(m, [P(a, 0.2), P(a, r), P(a2, r), P(a2, 0.2)], k % 2 ? W.plank : tone(W.plank, 0.85));
    poly(m, [P(a, r, y - 0.15), P(a2, r, y - 0.15), P(a2, r), P(a, r)], W.dark);
    stick(m, P(a, r - 0.05), P(a, r - 0.05, y + 0.95), 0.04, W.dark, 4);
    stick(m, P(a, r - 0.05, y + 0.95), P(a2, r - 0.05, y + 0.95), 0.035, W.dark, 4);
    if (k % 3 === 0) stick(m, P(a, 0.45, y - 1.8), P(a, r - 0.1, y - 0.1), 0.06, W.dark, 4);
  }
  // hut on the far half
  lathe(m, [0.0, y, -1.0], [[1.25, 0], [1.25, 1.7]], 8, (i, k) => tone(W.cream, 0.9 + (k % 2) * 0.08));
  lathe(m, [0.0, y, -1.0], [[1.75, 1.6], [0.05, 3.4]], 8, (i, k) => tone(W.roof2, 0.9 + (k % 2) * 0.15));
  poly(e, [[-0.3, y + 0.6, 0.27], [0.3, y + 0.6, 0.27], [0.3, y + 1.3, 0.27], [-0.3, y + 1.3, 0.27]], GLOW.warm);
  return [m.done(), e.done()];
}

/** Stepping stone. */
export function stone(seed: number, r: number, h = 0.3): MeshData {
  const m = new Mesh("solid"), rnd = rng(seed), g = 0.85 + rnd() * 0.25;
  blob(m, [0, 0, 0], [r, h, r * (0.8 + rnd() * 0.3)], (u) => (u[1] > 0.55 && rnd() < 0.5 ? mix(W.stone, W.moss, 0.7) : tone(u[1] > 0.3 ? W.stone : W.stoneD, g * (0.9 + rnd() * 0.2))), { lvl: 1, rough: 0.25, facet: 1, seed, turn: rnd() * 6 });
  return m.done();
}
/** A boulder. */
export function boulder(seed: number, r: number, moss = 0.5): MeshData {
  const m = new Mesh("solid"), rnd = rng(seed), base = mix(W.stone, hex("#8a8478"), rnd());
  blob(m, [0, r * 0.3, 0], [r, r * (0.55 + rnd() * 0.3), r * (0.7 + rnd() * 0.4)], (u, p) => (u[1] > 0.45 && n3(p[0] * 2, p[1], p[2] * 2, seed) < moss ? tone(W.moss, 0.8 + rnd() * 0.4) : tone(base, 0.75 + 0.2 * u[1] + rnd() * 0.25)), { lvl: 1, rough: 0.45, freq: 1.2, facet: 1, seed, turn: rnd() * 6 });
  return m.done();
}

/** An old bridge of one arch over the stream, along x, its far end fallen. */
export function oldBridge(seed: number): MeshData[] {
  const m = new Mesh("solid"), f = new Mesh("foliage", true), rnd = rng(seed), span = 4.2, rise = 3.3, wid = 2.6;
  const sc = () => tone(mix(W.stone, hex("#b0a890"), rnd() * 0.6), 0.8 + rnd() * 0.3);
  const n = 13;
  for (let i = 0; i < n; i++) {
    const a = Math.PI * (i + 0.5) / n, x = -Math.cos(a) * (span + 0.4), y = Math.sin(a) * (rise + 0.2);
    box(m, [x, y - 0.35, 0], [1.15, 0.75, wid + 0.2], sc(), { roll: a - Math.PI / 2, top: 0.92 });
  }
  // deck and walls in blocks, the right end broken away
  for (let x = -8.5; x < 6.3; x += 1.1) {
    const top = rise + 0.95 - Math.abs(x) * 0.13 - (x > 0 ? x * 0.02 : 0), bot = Math.abs(x) < span ? Math.sqrt(Math.max(0, 1 - (x / span) ** 2)) * rise + 0.3 : -1.2;
    if (x > 4.6 && rnd() < 0.6) continue;
    box(m, [x + (rnd() - 0.5) * 0.06, bot, 0], [1.12, Math.max(0.3, top - bot), wid], sc());
    for (const s of [-1, 1]) if (!(x > 2.5 && rnd() < 0.55)) box(m, [x, top, s * (wid / 2 - 0.2)], [1.0, 0.5 + rnd() * 0.12, 0.38], sc());
  }
  for (let i = 0; i < 7; i++) box(m, [6 + rnd() * 3.5, -0.8 + rnd() * 0.5, (rnd() - 0.5) * 4], [0.9, 0.7, 0.8], sc(), { yaw: rnd() * 3, roll: rnd() * 0.8 });
  for (let i = 0; i < 12; i++) {
    const x = -8 + rnd() * 13, R = 0.5 + rnd() * 0.7;
    blob(f, [x, rise + 0.9 - Math.abs(x) * 0.13 - rnd() * 1.6, (rnd() < 0.5 ? -1 : 1) * (wid / 2 + 0.1)], [R, R * 0.8, R * 0.5], (u) => ramp(PAL.oak, clamp(0.5 + u[1] * 0.45)), { lvl: 1, rough: 0.3, facet: 0.5, seed: i });
  }
  return [m.done(), f.done()];
}

/** A ring of standing stones with marks that glow; one lies fallen. */
export function stoneRing(seed: number, R = 5.5): { meshes: MeshData[] } {
  const m = new Mesh("solid"), e = new Mesh("emissive"), rnd = rng(seed), n = 9, grey = hex("#8c9088");
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + rnd() * 0.15, h = 3.0 + rnd() * 2.2, c: V3 = [Math.cos(a) * R, -0.4, Math.sin(a) * R], g = tone(grey, 0.8 + rnd() * 0.3), fallen = i === 6;
    const yaw = -a + Math.PI / 2 + (rnd() - 0.5) * 0.3, roll = fallen ? 1.35 : (rnd() - 0.5) * 0.3, pitch = (rnd() - 0.5) * 0.2, wx = 0.55 + rnd() * 0.3, wz = 0.3 + rnd() * 0.12;
    const fr = frame(c, yaw, pitch, roll);
    const mm = new Mesh("solid");
    blob(mm, [0, h * 0.45, 0], [wx, h * 0.6, wz], (u, p) => (u[1] > 0.75 ? mix(g, W.moss, 0.7) : tone(g, 0.8 + 0.35 * n3(p[0] * 1.5, p[1] * 1.5, p[2] * 1.5, i))), { lvl: 1, rough: 0.16, freq: 1.3, facet: 1, seed: i * 3.7 });
    const d = mm.done();
    { // move it into place
      const P = d.positions, Nn = d.normals!, o = fr([0, 0, 0]);
      for (let k = 0; k < P.length; k += 3) { const q = fr([P[k], P[k + 1], P[k + 2]]), nn = fr([Nn[k], Nn[k + 1], Nn[k + 2]]); m.v(q, [d.colors[k], d.colors[k + 1], d.colors[k + 2]], [nn[0] - o[0], nn[1] - o[1], nn[2] - o[2]]); }
      const base = m.pos.length / 3 - P.length / 3;
      for (let k = 0; k < d.indices!.length; k += 3) m.tri(base + d.indices![k], base + d.indices![k + 1], base + d.indices![k + 2]);
    }
    if (fallen) continue;
    // a mark on the faces: bars that shorten, a diamond over them
    const y0 = h * 0.42, bars = 2 + (i % 3);
    for (const sgn of [1, -1]) {
      const z = sgn * wz * 1.08;
      for (let k = 0; k < bars; k++) { const w = 0.24 - k * 0.06, y = y0 + k * 0.2; poly(e, [fr([-w, y, z]), fr([w, y, z]), fr([w, y + 0.07, z]), fr([-w, y + 0.07, z])], GLOW.cyan); }
      const yd = y0 + bars * 0.2 + 0.18;
      poly(e, [fr([0, yd - 0.14, z]), fr([0.1, yd, z]), fr([0, yd + 0.14, z]), fr([-0.1, yd, z])], GLOW.cyan);
    }
  }
  // stones that hang in the air over the middle
  for (let i = 0; i < 6; i++) {
    const a = rnd() * TAU, d = rnd() * 2.2, y = 2.2 + i * 1.25 + rnd() * 0.5, r = 0.95 - i * 0.1;
    blob(m, [Math.cos(a) * d, y, Math.sin(a) * d], [r, r * 1.25, r * 0.85], (u) => (u[1] > 0.5 ? mix(grey, W.moss, 0.6) : tone(grey, 0.7 + rnd() * 0.3)), { lvl: 1, rough: 0.4, facet: 1, seed: i + 3 });
    blob(e, [Math.cos(a) * d, y - r * 1.35, Math.sin(a) * d], 0.14, () => GLOW.cyan, { lvl: 0, rough: 0 });
  }
  lathe(e, [0, 0.12, 0], [[0.9, 0], [1.15, 0]], 16, () => [0.1, 0.34, 0.4]);
  return { meshes: [m.done(), e.done()] };
}

/** A lantern on a post. */
export function postLamp(h = 1.7): MeshData[] {
  const m = new Mesh("solid"), e = new Mesh("emissive");
  stick(m, [0, -0.3, 0], [0.05, h, 0], 0.045, W.dark, 5);
  stick(m, [0.05, h - 0.05, 0], [0.42, h + 0.05, 0], 0.03, W.dark, 4);
  lantern(m, e, [0.4, h - 0.3, 0], 0.9);
  return [m.done(), e.done()];
}

/** A small boat, along x. */
export function boat(col: V3): MeshData[] {
  const m = new Mesh("solid"), e = new Mesh("emissive"), L = 1.9;
  const sec = (t: number): V3[] => { const w = 0.62 * Math.sin(Math.PI * clamp(0.12 + t * 0.76)) ** 0.7, x = (t - 0.5) * 2 * L, up = 0.25 * (2 * t - 1) ** 2; return [[x, 0.42 + up, -w], [x, 0.05, -w * 0.55], [x, 0.05, w * 0.55], [x, 0.42 + up, w]]; };
  const n = 8;
  for (let i = 0; i < n; i++) {
    const A = sec(i / n), B = sec((i + 1) / n);
    for (let k = 0; k < 3; k++) poly(m, [A[k], A[k + 1], B[k + 1], B[k]], k === 1 ? tone(col, 0.6) : k === 0 ? col : tone(col, 0.85));
  }
  for (const t of [0.3, 0.62]) { const A = sec(t); poly(m, [add(A[0], [0, -0.1, 0]), add(A[3], [0, -0.1, 0]), add(A[3], [0.28, -0.1, 0]), add(A[0], [0.28, -0.1, 0])], W.plank); }
  stick(m, [L * 0.8, 0.5, 0], [L * 0.8, 1.35, 0], 0.03, W.dark, 4);
  lathe(e, [L * 0.8, 1.2, 0.14], [[0.05, -0.14], [0.11, 0], [0.05, 0.14]], 6, () => GLOW.lamp);
  return [m.done(), e.done()];
}

/** A mushroom. */
export function mushroom(seed: number, h: number, cap: V3, spots?: V3, glow = false): MeshData[] {
  const m = new Mesh("solid"), e = new Mesh("emissive"), rnd = rng(seed), r = h * (0.45 + rnd() * 0.25), lean: V3 = [(rnd() - 0.5) * 0.3 * h, 0, (rnd() - 0.5) * 0.3 * h];
  const f = (p: V3): V3 => add(p, mul(lean, (p[1] / h) ** 2));
  lathe(m, [0, 0, 0], [[r * 0.24, -0.1], [r * 0.16, h * 0.5], [r * 0.14, h * 0.88]], 6, () => hex("#efe6d0"), { f });
  lathe(glow ? e : m, [0, 0, 0], [[r * 1.0, h * 0.78], [r * 0.95, h * 0.86], [r * 0.62, h * 1.02], [r * 0.2, h * 1.1], [0.01, h * 1.11]], 9, (i, k) => (glow ? cap : spots && (i + k * 2 + (seed % 3)) % 5 === 0 ? spots : tone(cap, 0.85 + 0.1 * i)), { f });
  lathe(m, [0, 0, 0], [[r * 0.14, h * 0.8], [r * 1.0, h * 0.78]], 9, () => (glow ? tone(cap, 0.5) : hex("#e8d8b8")), { f });
  return [m.done(), e.done()];
}

/** A stone lantern by the path. */
export function shrine(): MeshData[] {
  const m = new Mesh("solid"), e = new Mesh("emissive");
  lathe(m, [0, 0, 0], [[0.42, -0.2], [0.36, 0.2], [0.16, 0.3], [0.14, 0.95], [0.34, 1.05], [0.34, 1.12]], 6, (i) => tone(W.stone, 0.85 + (i % 2) * 0.12));
  lathe(e, [0, 0, 0], [[0.2, 1.14], [0.2, 1.46]], 6, () => GLOW.warm);
  for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; stick(m, [Math.cos(a) * 0.24, 1.12, Math.sin(a) * 0.24], [Math.cos(a) * 0.24, 1.5, Math.sin(a) * 0.24], 0.035, W.stoneD, 4); }
  lathe(m, [0, 0, 0], [[0.56, 1.48], [0.2, 1.74], [0.06, 1.95]], 6, (i) => (i === 0 ? mix(W.stone, W.moss, 0.6) : W.stoneD));
  return [m.done(), e.done()];
}

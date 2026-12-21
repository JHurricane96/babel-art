// The big one-off things of the forest pictures, to stand anywhere: the hollow oak people live in, the
// strider, and the tall trees of the flooded wood. Each is built round its own foot and then put.
import type { Cast, Put, V3 } from "./stage";
import { KINDS, ball, bird, box, cone, leaf, leaves, loft, onSphere, ramp, tree } from "./kit";
import { Mesh, add, along, at as limbAt, clamp, hex, lerp, mix, mul, norm, smooth, tone, tube } from "../models/mesh";
import type { Limb } from "../models/mesh";
import { vnoise } from "../../vista/common";

type Rand = () => number;
export interface Spot {
  x: number;
  z: number;
  /** Degrees about y. */
  turn?: number;
  scale?: number;
  /** Its foot's height, if not the ground's. */
  y?: number;
}
/** From round a thing's own foot to the stage and back. */
const placed = (s: Cast, o: Spot) => {
  const k = o.scale ?? 1,
    t = ((o.turn ?? 0) * Math.PI) / 180,
    at: V3 = [o.x, o.y ?? s.ground(o.x, o.z), o.z],
    world = ([x, y, z]: V3): V3 => [at[0] + k * (x * Math.cos(t) + z * Math.sin(t)), at[1] + k * y, at[2] + k * (z * Math.cos(t) - x * Math.sin(t))];
  return {
    at,
    world,
    put: { at, turn: o.turn ?? 0, scale: k } as Put,
    /** How far the ground lies above the foot, there. */
    lie: (x: number, z: number) => {
      const w = world([x, 0, z]);
      return (s.ground(w[0], w[2]) - at[1]) / k;
    },
  };
};

/** The hollow oak, 20 m tall: door toward +z, a gallery with a stair, windows, lamps in its limbs. */
export function hollowOak(s: Cast, spot: Spot, R: Rand) {
  const p = placed(s, spot),
    lamps: V3[] = [],
    wood = new Mesh("bark"),
    fol = new Mesh("foliage", true),
    made = new Mesh("solid"),
    glow = new Mesh("emissive");
  {
    // ---- The oak
    const bark = ["#33281f", "#5a4836", "#7c6448"].map(hex),
      moss = hex("#6f7c34"),
      skin = (i: number, k: number, p: V3): V3 => {
        const n = 0.5 + 0.5 * Math.sin(k * 2.4 + Math.sin(p[1] * 1.1 + k) * 1.4 + p[1] * 0.4),
          m = vnoise(p[0] * 0.9 + 50, p[1] * 0.7 + p[2] * 0.9 + 50, 5);
        return mix(ramp(bark, n), moss, 0.75 * smooth(0.52, 0.72, m) * smooth(9, 1, p[1]) + (i < 0 ? 1 : 0));
      };
    const N = 16,
      H = 10.5,
      trunk: Limb = { p: [], r: [], w: [] };
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      trunk.p.push([0.7 * Math.sin(u * 3.2), u * H - 0.8, 0.35 * Math.sin(u * 4 + 1)]);
      trunk.r.push(2.55 - 0.75 * smooth(0, 0.45, u) + 0.55 * smooth(0.65, 1, u) + 1.5 * Math.exp(-u * H * 0.9));
      trunk.w.push(0);
    }
    tube(wood, trunk, 44, skin, { relief: (i, k, p) => 1 + 0.07 * Math.sin(k * 1.43 + Math.sin(p[1] * 0.8) * 1.2) + 0.05 * Math.sin(k * 0.57 + p[1] * 0.5) + 0.05 * (vnoise(k * 0.7 + 9, p[1] * 1.3 + 9, 3) - 0.5) });
    // (Roots, over the ground and into it.)
    for (let k = 0; k < 11; k++) {
      const a = 2.2 + (k / 10) * (6.283 - 1.0) + (R() - 0.5) * 0.2,
        L = 4.2 + 4 * R(),
        l: Limb = { p: [], r: [], w: [] };
      let aa = a;
      for (let j = 0; j <= 9; j++) {
        const u = j / 9,
          d = 1.7 + L * u;
        aa += (R() - 0.5) * 0.2;
        const x = Math.cos(aa) * d,
          z = Math.sin(aa) * d;
        l.p.push([x, p.lie(x, z) + 1.25 * (1 - u) ** 2.6 + 0.16 * (1 - u) - 0.35 * u ** 3, z]);
        l.r.push(0.62 * (1 - u) ** 0.8 + 0.06);
        l.w.push(0);
      }
      tube(wood, l, 10, skin);
    }
    // (Limbs: long, low and crooked, forking twice.)
    const crown: { p: V3; r: number }[] = [],
      heart: V3 = [0, 13, 0];
    const grow = (from: V3, dir: V3, L: number, r: number, depth: number, sag: number) => {
      const l: Limb = { p: [from], r: [r], w: [0] };
      let d = dir,
        p = from;
      const n = 9;
      for (let j = 1; j <= n; j++) {
        d = norm(add(d, add(mul(onSphere(R), 0.27), [0, sag / n, 0])));
        p = add(p, mul(d, L / n));
        l.p.push(p);
        l.r.push(r * (1 - 0.72 * (j / n) ** 0.9) + 0.015);
        l.w.push(0);
      }
      tube(wood, l, depth ? 9 : 16, skin, { relief: (_, k, q) => 1 + 0.08 * Math.sin(k * 1.9 + q[0] + q[1]) });
      if (depth < 2) {
        const kids = depth ? 3 : 4;
        for (let k = 0; k < kids; k++) {
          const q = limbAt(l, 0.42 + (0.55 * (k + 0.4 * R())) / kids);
          grow(q.p, norm(add(add(q.t, mul(onSphere(R), 0.85)), [0, 0.22, 0])), L * (0.55 - 0.05 * k), q.r * 0.68, depth + 1, 0.5);
        }
      }
      if (depth) crown.push({ p, r: (depth === 1 ? 1.75 : 1.45) * (0.75 + 0.5 * R()) });
      return l;
    };
    const arms: Limb[] = [];
    const limbs: [number, number, number, number, number, number][] = [[200, 14, 11.5, 0.92, 5.6, 0.25], [342, 16, 11, 0.86, 6.2, 0.35], [80, 24, 9, 0.8, 6.8, 0.4], [150, 34, 9.5, 0.78, 8.2, 0.3], [25, 38, 9, 0.75, 8.6, 0.3], [270, 32, 9, 0.8, 7.8, 0.4], [110, 62, 8, 0.72, 9.4, 0.2], [310, 60, 8, 0.7, 9.3, 0.2]];
    for (const [az, el, L, r, hh, sag] of limbs) {
      const a = (az * Math.PI) / 180,
        e = (el * Math.PI) / 180,
        q = limbAt(trunk, (hh + 0.8) / H);
      arms.push(grow(along(q.p, [Math.cos(a), 0, Math.sin(a)], q.r * 0.55), [Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)], L, r, 0, sag));
    }
    const cols = ["#4a2a1a", "#8c4a1c", "#c87a28", "#e8aa44"].map(hex),
      green = ["#26341e", "#4a5c26", "#86883a", "#c0a648"].map(hex);
    crown.forEach(({ p, r }, i) => leaves(fol, p, [r * 1.15, r * 0.62, r * 1.15], { size: 0.17, cols: vnoise(p[0] / 5 + 9, p[2] / 5 + p[1] / 6 + 9, 6) > 0.5 ? cols : green, R, heart, cover: 1.05, low: 6, top: 19, accent: hex("#f0c060"), accentShare: i % 3 ? 0.03 : 0.1 }));
    s.add([wood.done(true)], { ...p.put, tag: "oak" });
    s.add(fol.done(), { ...p.put, tag: "oak" });
    const W = (q: V3) => q;
    // ---- The house in it: a door, windows, a gallery with a stair, a chimney.
    const face = (az: number, hh: number, out = 0): { p: V3; n: V3; u: V3 } => {
      const a = (az * Math.PI) / 180,
        q = limbAt(trunk, (hh + 0.8) / H),
        n: V3 = [Math.cos(a), 0, Math.sin(a)];
      return { p: along([q.p[0], hh, q.p[2]], n, q.r * 1.07 + out), n, u: [-Math.sin(a), 0, Math.cos(a)] };
    };
    const pane = (az: number, hh: number, w: number, h: number, arch: number, warm = "#ffa63c", out = 0.1) => {
      const f = face(az, hh, out),
        pts: [number, number][] = [[-w, -h], [w, -h], [w, h * (1 - arch)]];
      for (let k = 1; k < 8; k++) pts.push([w * Math.cos((k / 8) * Math.PI), h * (1 - arch) + h * arch * 2 * Math.sin((k / 8) * Math.PI) * 0.5 + 0]);
      pts.push([-w, h * (1 - arch)]);
      const at = ([a, b]: [number, number], o: number): V3 => W(along(add(f.p, [0, b, 0]), f.u, a, f.n, o));
      const c = glow.v(at([0, 0], 0.06), hex(warm), f.n),
        ids = pts.map((q) => glow.v(at(q, 0.06), tone(hex(warm), 0.78 + 0.2 * (q[1] / h)), f.n));
      ids.forEach((v, i) => glow.tri(c, v, ids[(i + 1) % ids.length]));
      const ring = [...pts, pts[0]].map((q) => at([q[0] * 1.06, q[1] * 1.04], 0.08));
      tube(made, { p: ring, r: ring.map(() => 0.085), w: ring.map(() => 0) }, 6, () => hex("#6a4a30"));
      if (w > 0.25) {
        tube(made, { p: [at([0, -h], 0.12), at([0, h], 0.12)], r: [0.03, 0.03], w: [0, 0] }, 5, () => hex("#5a3c26"));
        if (hh > 3) tube(made, { p: [at([-w, 0], 0.12), at([w, 0], 0.12)], r: [0.03, 0.03], w: [0, 0] }, 5, () => hex("#5a3c26"));
      }
    };
    pane(100, 1.5, 0.62, 1.15, 0.45, "#ff9830", 0.62);
    // (A porch cut into the bark round the door.)
    for (const sg of [1, -1]) {
      const f = face(100, 1.5, 0);
      tube(made, { p: [0.2, 1.4, 2.5, 3.0].map((yy, i) => W(add([f.p[0], yy, f.p[2]], along([0, 0, 0], f.u, sg * (0.86 - 0.05 * i - (i === 3 ? 0.35 : 0)), f.n, 0.62 - 0.1 * i)))), r: [0.24, 0.2, 0.17, 0.15], w: [0, 0, 0, 0] }, 9, () => hex("#4c3828"));
    }
    pane(62, 4.6, 0.36, 0.5, 0.6);
    pane(128, 5.0, 0.4, 0.55, 0.6);
    pane(95, 7.7, 0.34, 0.42, 0.7);
    pane(140, 7.2, 0.26, 0.34, 0.7, "#ffa63c", 0.25);
    // (The gallery: planks half way round at 3.4 m, a rail, brackets, and steps down to the left.)
    const plank = (az: number, hh: number, rad: number, w = 0.42) => {
      const f = face(az, hh, 0);
      box(made, W(along([f.p[0], hh, f.p[2]], f.n, rad * 0.5)), [rad, 0.09, w], tone(hex("#8a6642"), 0.8 + 0.4 * R()), Math.atan2(-f.n[2], f.n[0]));
    };
    const rail: V3[] = [];
    for (let k = 0; k <= 30; k++) {
      const az = 28 + k * 4.4,
        f = face(az, 3.35, 1.45);
      plank(az, 3.35, 1.7, 0.27);
      if (k % 5 === 0) {
        tube(made, { p: [W([f.p[0], 3.35, f.p[2]]), W([f.p[0], 4.35, f.p[2]])], r: [0.05, 0.045], w: [0, 0] }, 6, () => hex("#6e4e32"));
        const g = face(az, 2.1, -0.1);
        tube(made, { p: [W(g.p), W([f.p[0], 3.3, f.p[2]])], r: [0.08, 0.06], w: [0, 0] }, 6, () => hex("#5e4229"));
      }
      rail.push(W([f.p[0], 4.33, f.p[2]]));
    }
    tube(made, { p: rail, r: rail.map(() => 0.05), w: rail.map(() => 0) }, 6, () => hex("#8a6642"));
    for (let k = 0; k < 15; k++) plank(162 + k * 4.2, 3.2 - k * 0.235, 1.35, 0.4);
    // (The chimney.)
    const ch = W([1.0, 9.6, 1.9]);
    tube(made, { p: [ch, add(ch, [0.35, 0.7, 0.5]), add(ch, [0.4, 2.1, 0.55])], r: [0.24, 0.22, 0.2], w: [0, 0, 0] }, 9, () => hex("#7a6a5e"));
    cone(made, add(ch, [0.4, 2.2, 0.55]), 0.38, add(ch, [0.4, 2.6, 0.55]), hex("#5a4c44"), 9);
    // ---- Lamps hung from the limbs.
    const hang = (l: Limb, u: number, drop: number, size: number, c = "#ffb44a") => {
      const q = W(limbAt(l, u).p),
        e: V3 = [q[0], q[1] - drop, q[2]];
      tube(made, { p: [q, e], r: [0.012, 0.012], w: [0, 0] }, 4, () => hex("#2c2420"));
      ball(glow, [e[0], e[1] - size, e[2]], [size * 0.82, size, size * 0.82], hex(c), 10);
      cone(made, [e[0], e[1] - size * 0.35, e[2]], size * 1.0, [e[0], e[1] + size * 0.3, e[2]], hex("#3a2c22"), 8);
      lamps.push(p.world(e));
    };
    [[0, 0.5, 2.2, 0.24], [0, 0.72, 1.4, 0.19], [0, 0.9, 2.6, 0.22], [1, 0.42, 1.6, 0.2], [1, 0.6, 2.5, 0.25], [1, 0.82, 1.5, 0.19], [1, 0.95, 2.6, 0.17], [2, 0.5, 2.3, 0.23], [2, 0.75, 3.2, 0.2], [3, 0.6, 3.1, 0.18], [4, 0.6, 2.6, 0.2], [2, 0.92, 1.8, 0.18]].forEach(([i, u, d, z]) => hang(arms[i], u, d, z));
    s.add(made.done(), { ...p.put, tag: "house" });
    s.add(glow.done(), { ...p.put, tag: "lights" });
    return { arms, face, lamps, world: p.world };
  }
}

/** The bark of the flooded wood's trees, and of what walks among them. */
const bark = ["#2c2a22", "#54503e", "#847a5c"].map(hex),
  moss = hex("#6c8438"),
  skin = (_: number, k: number, p: V3): V3 => mix(ramp(bark, 0.5 + 0.5 * Math.sin(k * 2.7 + Math.sin(p[1] * 0.9 + k) * 1.7)), moss, 0.85 * smooth(0.5, 0.7, vnoise(p[0] * 0.8 + 40, p[1] * 0.45 + p[2] * 0.7 + 40, 5) + 0.25 * smooth(2.5, 0, p[1])));

/** The strider, 21 m to the top of the wood on its back; it faces -x. */
export function strider(s: Cast, spot: Spot, R: Rand) {
  const p = placed(s, { ...spot, y: spot.y ?? 0 });
  {
    // ---- The strider. Legs like trunks, a back like a hill with a wood of its own.
    const b = new Mesh("bark"),
      bf = new Mesh("foliage", true),
      eyes = new Mesh("emissive"),
      hips: [V3, V3, V3][] = [
        [[-4.2, 13.2, 1.3], [-5.4, 7.6, 2.3], [-4.6, 0, 2.7]],
        [[-3.6, 13.2, -1.4], [-2.2, 7.4, -2.4], [-3.0, 0, -2.8]],
        [[3.8, 13.4, 1.4], [5.6, 7.9, 2.2], [4.2, 0, 2.6]],
        [[4.4, 13.4, -1.3], [4.0, 7.6, -2.3], [6.4, 0, -2.6]],
      ];
    for (const [h, k, f] of hips) {
      const g = p.lie(f[0], f[2]),
        l: Limb = { p: [], r: [], w: [] };
      for (let i = 0; i <= 18; i++) {
        const t = i / 18,
          pt: V3 = [0, 1, 2].map((q) => (1 - t) ** 2 * h[q] + 2 * t * (1 - t) * (2 * k[q] - (h[q] + (q === 1 ? g : f[q])) / 2) + t * t * (q === 1 ? g - 0.3 : f[q])) as V3;
        l.p.push(pt);
        l.r.push(lerp(0.95, 0.36, smooth(0, 0.45, t)) + 0.2 * Math.exp(-(((t - 0.5) / 0.06) ** 2)) + 0.55 * smooth(0.88, 1, t));
        l.w.push(0);
      }
      tube(b, l, 18, skin, { relief: (_, q, p) => 1 + 0.1 * Math.sin(q * 1.9 + Math.sin(p[1] * 0.8) * 1.4) });
      for (let q = 0; q < 5; q++) {
        const a = (q / 5) * 6.28 + R();
        tube(b, { p: [[f[0], g + 0.4, f[2]], [f[0] + Math.cos(a) * 1.0, g + 0.28, f[2] + Math.sin(a) * 1.0], [f[0] + Math.cos(a) * 1.9, g - 0.1, f[2] + Math.sin(a) * 1.9]], r: [0.35, 0.26, 0.06], w: [0, 0, 0] }, 8, skin);
      }
      for (let q = 0; q < 26; q++) {
        const e = limbAt(l, 0.05 + 0.5 * R()),
          L = 0.6 + 2.4 * R();
        for (let j = 0; j < L / 0.16; j++) leaf(bf, [e.p[0] + Math.cos(q) * e.r, e.p[1] - j * 0.16, e.p[2] + Math.sin(q) * e.r], norm([Math.cos(q), 0.2, Math.sin(q)]), norm([Math.cos(q), 0.6, Math.sin(q)]), 0.13, tone(hex("#7a9440"), 0.8 + 0.4 * R()), 0.8, R, 0.5);
      }
    }
    const hull = (u: number): [number, number, number] => [lerp(-6.2, 6.6, u), 14.2 + 0.9 * Math.sin(u * 3.1) - 0.3 * u, 2.9 * Math.sin(Math.PI * clamp(u * 0.94 + 0.03)) ** 0.6];
    loft(b, Array.from({ length: 12 }, (_, i) => { const [x, h, r] = hull(i / 11); return [x, h, 0, r] as [number, number, number, number]; }), (_, k) => tone(ramp(bark, 0.5 + 0.4 * Math.sin(k * 1.9)), 0.9), 22);
    for (let k = 0; k < 60; k++) {
      const u = R(),
        [x, h, r] = hull(u),
        a = -0.35 + (Math.PI + 0.7) * R(),
        rr = 1.0 + 0.9 * R();
      leaves(bf, [x, h + Math.sin(a) * r * 0.92, Math.cos(a) * r * 0.95], [rr, rr * 0.5, rr], { size: 0.15, cols: ["#3c5a24", "#64842e", "#98a83e", "#ccc860"].map(hex), R, heart: [x, h, 0], cover: 0.95, low: 12, top: 18 });
    }
    // (What hangs from it.)
    for (let k = 0; k < 170; k++) {
      const [x, h, r] = hull(R()),
        side = R() < 0.6 ? 1 : -1,
        z = side * r * (0.75 + 0.25 * R()),
        L = 1 + 4.2 * R() ** 1.6,
        c = hex(R() < 0.75 ? "#7c9440" : "#c8a048");
      for (let j = 0; j < L / 0.17; j++) leaf(bf, [x + 0.1 * Math.sin(j * 0.4 + k), h - r * 0.45 - j * 0.17, z + 0.1 * Math.cos(j * 0.5 + k)], norm([R() - 0.5, 0.2, side]), norm([0, 0.5, side]), 0.14, tone(c, 0.75 + 0.45 * R()), 0.8, R, 0.45);
    }
    // (The neck comes down in a long curve; the face is smooth and pale, like peeled wood.)
    const neck: [number, number, number, number][] = [[-5, 14.6, 0.2, 1.7], [-7.6, 15.6, 0.6, 1.15], [-10.2, 15.0, 1.2, 0.85], [-12.2, 12.6, 1.9, 0.68], [-13.2, 9.8, 2.5, 0.58], [-13.8, 7.6, 3.0, 0.56]];
    loft(b, neck, (_, k) => ramp(bark, 0.5 + 0.45 * Math.sin(k * 2.3)), 16);
    for (let k = 0; k < 120; k++) {
      const i = R() * (neck.length - 1.6),
        q = neck[Math.floor(i)],
        w = neck[Math.floor(i) + 1],
        t = i % 1,
        c: V3 = [lerp(q[0], w[0], t), lerp(q[1], w[1], t), lerp(q[2], w[2], t)],
        L = 0.6 + 2.6 * R() ** 1.5,
        side = (R() - 0.5) * 1.6;
      for (let j = 0; j < L / 0.16; j++) leaf(bf, [c[0] + 0.3 * (R() - 0.5), c[1] - 0.2 - j * 0.16, c[2] + side], norm([-0.5, 0.2, side]), norm([-0.3, 0.6, side]), 0.12, tone(hex("#7c9440"), 0.75 + 0.45 * R()), 0.8, R, 0.45);
    }
    const pale = hex("#e2d6b4"),
      face: [number, number, number, number][] = [[-13.7, 8.3, 2.9, 0.5], [-14.1, 7.5, 3.1, 0.78], [-14.7, 6.6, 3.35, 0.72], [-15.3, 5.7, 3.6, 0.5], [-15.75, 5.0, 3.8, 0.3], [-15.9, 4.75, 3.85, 0.1]];
    loft(b, face, (u, k) => tone(pale, 0.92 + 0.08 * Math.sin(k * 3 + u * 9)), 18);
    for (const [dx, dz] of [[-0.35, 0.62], [-0.62, -0.3]]) ball(eyes, [-14.55 + dx, 6.95, 3.3 + dz], [0.13, 0.17, 0.13], hex("#fff0b0"), 9);
    // (Branches for antlers, with leaves still on.)
    for (const sg of [1, -1])
      for (let k = 0; k < 4; k++) {
        const o: V3 = [-13.8, 8.3 - k * 0.1, 3 + sg * 0.35],
          l: Limb = { p: [o], r: [0.17 - k * 0.025], w: [0] };
        let d: V3 = norm([-0.35 + k * 0.32, 0.9, sg * (0.4 + k * 0.22)]),
          tip = o;
        for (let j = 1; j <= 6; j++) {
          d = norm(add(d, mul(onSphere(R), 0.3)));
          tip = add(tip, mul(d, 0.52));
          l.p.push(tip);
          l.r.push(l.r[0] * (1 - j / 6.4));
          l.w.push(0);
          if (j > 2) leaves(bf, add(tip, mul(onSphere(R), 0.25)), [0.32, 0.2, 0.32], { size: 0.12, cols: ["#a84a20", "#dc8a30", "#f4c860"].map(hex), R, cover: 0.7 });
        }
        tube(b, l, 7, () => hex("#8a7a58"));
      }
    s.add([b.done(), bf.done(), eyes.done()], { ...p.put, tag: "strider" });
    // (The wood on its back.)
    ([["pine", 0.28, 0.6, 6.5], ["maple", 0.45, -0.5, 4.6], ["birch", 0.58, 0.7, 6], ["larch", 0.7, -0.4, 6.5], ["cherry", 0.82, 0.4, 3.8], ["blue", 0.38, -0.9, 5], ["rowan", 0.17, 0.2, 3.2]] as [string, number, number, number][]).forEach(([k, u, dz, h], i) => {
      const [x, hh, r] = hull(u);
      s.add(tree(KINDS[k], 700 + i, s.dist(p.at[0], p.at[2]) + 6, { h }), { ...p.put, at: p.world([x, hh + r * 0.86, dz]), tag: "strider" });
    });
    for (let k = 0; k < 15; k++) {
      const a = k * 0.55;
      s.add(bird("#2f3a34", 1.3, Math.sin(k * 2.1)), { at: p.world([2 + Math.cos(a) * (7 + 3 * R()), 19 + 3.5 * R(), Math.sin(a) * 6]), turn: (-a * 180) / Math.PI - 90, tag: "birds" });
    }
  }
}

/** A tall tree of the flooded wood: a bare stem with roots in the water and a broken, many-masted crown. */
export function tallTree(s: Cast, spot: Spot, R: Rand, o: { h: number; r: number }) {
  const { x, z } = spot,
    d = s.dist(x, z),
    g = s.ground(x, z),
    a = R() * 6.28,
    wood = new Mesh("bark"),
    fol = new Mesh("foliage", true),
    l: Limb = { p: [], r: [], w: [] },
    lean = 0.02 + 0.08 * R();
  for (let i = 0; i <= 12; i++) {
    const u = i / 12;
    l.p.push([x + Math.cos(a) * (u * u * lean * o.h + 0.3 * Math.sin(u * 9)), g - 0.6 + u * o.h * 0.9, z + Math.sin(a) * (u * u * lean * o.h + 0.3 * Math.sin(u * 7))]);
    l.r.push(o.r * (1 - 0.6 * u) * (1 + 1.2 * Math.exp(-u * o.h * 0.7)));
    l.w.push(0);
  }
  tube(wood, l, d < 45 ? 20 : 9, skin);
  if (d < 90)
    for (let k = 0; k < 6; k++) {
      const b = (k / 6) * 6.28 + R(),
        q: Limb = { p: [], r: [], w: [] };
      for (let j = 0; j <= 5; j++) {
        const u = j / 5,
          e = o.r * 0.8 + u * o.r * (3 + 2 * R()),
          xx = x + Math.cos(b + u * 0.4) * e,
          zz = z + Math.sin(b + u * 0.4) * e;
        q.p.push([xx, s.ground(xx, zz) + o.r * 1.1 * (1 - u) ** 2.4 - 0.25 * u, zz]);
        q.r.push(o.r * 0.34 * (1 - u) + 0.04);
        q.w.push(0);
      }
      tube(wood, q, 7, skin);
    }
  // Boughs from the upper half, each ending in its own mass of leaves; the lowest reach furthest.
  const autumn = R() < 0.5,
    cols = (autumn ? ["#6a4a1c", "#a8702a", "#d8a040", "#f0c868"] : ["#33501f", "#5a7c2c", "#8ca43c", "#c4c860"]).map(hex),
    heart: V3 = limbAt(l, 0.85).p,
    n = 7 + Math.floor(3 * R());
  for (let k = 0; k < n; k++) {
    const t = 0.52 + 0.46 * (k / (n - 1)),
      q = limbAt(l, t),
      b = k * 2.4 + R(),
      L = o.h * lerp(0.26, 0.1, (t - 0.52) / 0.46) * (0.75 + 0.5 * R()),
      dir = norm([Math.cos(b), 0.35 + 0.5 * R(), Math.sin(b)]),
      m = along(q.p, dir, L * 0.55, [0, 1, 0], 0.03 * o.h),
      e = along(q.p, dir, L, [0, 1, 0], 0.02 * o.h),
      rr = o.h * lerp(0.115, 0.08, k / n) * (0.8 + 0.5 * R());
    tube(wood, { p: [q.p, m, e], r: [q.r * 0.5, q.r * 0.32, 0.05], w: [0, 0, 0] }, 6, skin);
    leaves(fol, e, [rr * 1.15, rr * 0.62, rr * 1.15], { size: Math.max(0.17, d * 0.0031), cols, R, heart, cover: 0.95, low: g + o.h * 0.5, top: g + o.h * 1.05 });
    if (R() < 0.7) leaves(fol, along(m, [0, 1, 0], rr * 0.4), [rr * 0.7, rr * 0.42, rr * 0.7], { size: Math.max(0.17, d * 0.0031), cols, R, heart, cover: 0.9, low: g + o.h * 0.5, top: g + o.h * 1.05 });
  }
  s.add([wood.done(), fol.done()], { tag: "tall trees" });
}

/** A rope bridge between two points (its ends stand at them), sagging by `sag`. */
export function ropeBridge(s: Cast, a: V3, b: V3, sag: number, R: Rand) {
  const m = new Mesh("solid"),
    L = Math.hypot(b[0] - a[0], b[2] - a[2]),
    side = norm([-(b[2] - a[2]), 0, b[0] - a[0]]),
    turn = Math.atan2(-(b[2] - a[2]), b[0] - a[0]),
    deck = (u: number): V3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u) - sag * 4 * u * (1 - u), lerp(a[2], b[2], u)],
    n = Math.round(L / 0.42),
    rope = hex("#cbb48c");
  for (let i = 0; i <= n; i++) {
    const p = deck(i / n),
      q = deck(Math.min(1, (i + 1) / n));
    if (R() > 0.04) box(m, p, [0.32, 0.07, 1.5 + 0.15 * R()], tone(hex("#a07c54"), 0.75 + 0.45 * R()), turn + (R() - 0.5) * 0.08, i < n ? Math.atan2(q[1] - p[1], L / n) : 0);
    if (i % 5 === 0) for (const e of [0.75, -0.75]) tube(m, { p: [along(p, side, e), along(p, side, e, [0, 1, 0], 1.05)], r: [0.02, 0.02], w: [0, 0] }, 4, () => rope);
  }
  for (const e of [0.75, -0.75]) {
    const p = Array.from({ length: 25 }, (_, i) => along(deck(i / 24), side, e, [0, 1, 0], 1.05 + 0.5 * Math.abs(i / 12 - 1) ** 4));
    tube(m, { p, r: p.map(() => 0.045), w: p.map(() => 0) }, 5, () => rope);
    for (const c of [a, b]) tube(m, { p: [along(c, side, e * 1.07, [0, 1, 0], -1), along(c, side, e * 1.07, [0, 1, 0], 1.9)], r: [0.16, 0.12], w: [0, 0] }, 7, () => hex("#6a4c34"), { capColour: hex("#b89468") });
  }
  s.add(m.done(), { tag: "rope bridge" });
}

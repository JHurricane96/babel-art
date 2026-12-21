// The flat forest as crafted artwork: dusk, one enormous hollow oak that people live in, lamps in its
// limbs, a pool that doubles it, and everything on its way there.
import type { Stage, V3 } from "../stage";
import { KINDS, animals, ball, box, cone, grass, leaf, leaves, loft, onSphere, ramp, tree, walker } from "../kit";
import { Mesh, add, along, at as limbAt, clamp, cross, hex, lerp, mix, mul, norm, rng, smooth, tone, tube } from "../../models/mesh";
import type { Limb } from "../../models/mesh";
import { vnoise } from "../../../vista/common";

const OAK: V3 = [5, 0, -15];
/** The pool in front of the oak: metres outside its bank. */
const shore = (x: number, z: number) => {
  const a = Math.atan2(z - 1.5, x + 3);
  return Math.hypot((x + 3) / 1.75, z - 1.5) - 4.6 - 0.9 * Math.sin(a * 3 + 1) - 0.5 * Math.sin(a * 5);
};
const y = (x: number, z: number) => {
  const b = shore(x, z),
    mound = 1.7 * Math.exp(-((x - OAK[0]) ** 2 + (z - OAK[2]) ** 2) / 90);
  return lerp(-1.3, 0.12 + (vnoise(x / 11, z / 11, 1) - 0.35) * 1.1 * smooth(0, 6, b) + mound, smooth(-1.6, 0.9, b));
};
const colour = (x: number, z: number): V3 => {
  const n = vnoise(x / 6, z / 6, 7),
    b = shore(x, z),
    d = Math.hypot(x - OAK[0], z - OAK[2]);
  let c = mix(hex("#4f6a3c"), hex("#7a7a3c"), smooth(0.3, 0.75, n));
  c = mix(c, hex("#b0703a"), 0.75 * smooth(13, 4, d + 5 * (n - 0.5)));
  const p = Math.abs(x - 5.5 - 6.5 * smooth(-10, 8, z) - 1.2 * Math.sin(z * 0.35)) + (vnoise(x, z, 9) - 0.5) * 0.7;
  if (z > -11) c = mix(c, hex("#c09c6c"), 0.9 * smooth(1.25, 0.6, p));
  return mix(c, hex("#3c4434"), smooth(1.1, 0, b));
};
const pathX = (z: number) => 5.5 + 6.5 * smooth(-10, 8, z) + 1.2 * Math.sin(z * 0.35);

const lampSpots: V3[] = [];
const scene: Stage = {
  name: "The hollow oak",
  camera: { at: [-2.5, 2.3, 15.5], look: [1.6, 5.4, -12], fov: 47 },
  sun: { az: 322, el: 9, color: "#ff9a5c", power: 3.6, reach: 48, centre: [2, 4, -10] },
  sky: { top: "#27406e", low: "#f0a27c", glow: "#ffb070", glowPower: 0.9, clouds: 0.5, cloudColor: "#ffb894", cloudShade: "#6a5a88", stars: 0.5 },
  ambient: { sky: "#6f8fd8", ground: "#4a4258", power: 1.5 },
  air: { color: "#5f78a8", glow: "#ffb088", density: 0.013, fall: 11, start: 9, shafts: 0.006 },
  water: { level: -0.2, shallow: "#3f6470", deep: "#122a3c", ripple: 0.2, size: 70, foam: 0.12 },
  ground: { y, colour: (x, z) => colour(x, z), far: 420, grain: 0.9 },
  lamps: [
    { at: [4.4, 2.6, -8.6], color: "#ffa040", power: 60, reach: 22 },
    { at: [7.4, 6.6, -10.8], color: "#ffb050", power: 40, reach: 18 },
    { at: [-3.5, 5.6, -9.5], color: "#ffb050", power: 34, reach: 16 },
    { at: [13.5, 5.4, -10.5], color: "#ffb050", power: 34, reach: 16 },
    { at: [-9.6, 0.6, -3.5], color: "#66e0e8", power: 18, reach: 12 },
  ],
  grade: { exposure: 1.12, saturation: 1.14, contrast: 1.07, shadows: "#e2e8ff", lights: "#fff4e6", vignette: 0.42 },
  bloom: 1.1,
  build(s) {
    const R = rng(77),
      wood = new Mesh("bark"),
      fol = new Mesh("foliage", true),
      made = new Mesh("solid"),
      glow = new Mesh("emissive");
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
        l.p.push([x, s.ground(OAK[0] + x, OAK[2] + z) - s.ground(OAK[0], OAK[2]) + 1.25 * (1 - u) ** 2.6 + 0.16 * (1 - u) - 0.35 * u ** 3, z]);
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
    s.add([wood.done(true)], { at: [OAK[0], s.ground(OAK[0], OAK[2]), OAK[2]], tag: "oak" });
    s.add(fol.done(), { at: [OAK[0], s.ground(OAK[0], OAK[2]), OAK[2]] });
    const base = s.ground(OAK[0], OAK[2]),
      W = (p: V3): V3 => [p[0] + OAK[0], p[1] + base, p[2] + OAK[2]];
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
      lampSpots.push(e);
    };
    [[0, 0.5, 2.2, 0.24], [0, 0.72, 1.4, 0.19], [0, 0.9, 2.6, 0.22], [1, 0.42, 1.6, 0.2], [1, 0.6, 2.5, 0.25], [1, 0.82, 1.5, 0.19], [1, 0.95, 2.6, 0.17], [2, 0.5, 2.3, 0.23], [2, 0.75, 3.2, 0.2], [3, 0.6, 3.1, 0.18], [4, 0.6, 2.6, 0.2], [2, 0.92, 1.8, 0.18]].forEach(([i, u, d, z]) => hang(arms[i], u, d, z));
    s.add(made.done(), { tag: "house" });
    s.add(glow.done(), { tag: "lights" });
    // ---- The wood round it: many kinds, closing in at the sides, open behind the oak to the light.
    const near: [string, number, number, number, number][] = [["birch", -13.5, -6, 12, 1], ["birch", -15.2, -8.5, 13.5, 2], ["birch", -12, -10.5, 11, 3], ["maple", -9, -17, 7, 4], ["pine", -19, -20, 16, 5], ["blue", 17.5, -7, 11, 6], ["rowan", 14.5, 2.5, 5, 7], ["willow", -11.5, 3.5, 7.4, 8], ["beech", 22, -16, 14, 9], ["larch", 16.5, -26, 15, 10], ["dead", -22, -8, 10, 11], ["cherry", -4.5, -26, 7, 12], ["pine", 27, -28, 18, 13], ["birch", 11, -33, 13, 14], ["maple", 24, -6, 8, 15], ["larch", -14, -34, 16, 16], ["beech", -27, -30, 14, 17], ["blue", -7, -44, 13, 18]];
    for (const [k, x, z, h, sd] of near) s.add(tree(KINDS[k], sd + 300, s.dist(x, z), { h }), { at: [x, s.ground(x, z), z], tag: "wood" });
    const names = ["birch", "pine", "larch", "beech", "blue", "maple", "poplar", "dead"];
    for (let k = 0, n = 0; k < 900 && n < 60; k++) {
      const z = -38 - 110 * R(),
        x = (R() - 0.5) * (70 + -z * 1.1);
      if (Math.abs(x + 8 + z * 0.12) < 5 + -z * 0.03) continue;
      n++;
      const K = names[Math.floor(R() * names.length)];
      s.add(tree(KINDS[K], k + 900, s.dist(x, z), { h: lerp(KINDS[K].h[0], KINDS[K].h[1], R()) * 1.3 }), { at: [x, s.ground(x, z), z] });
    }
    // ---- The floor.
    const cl = (x: number, z: number) => Math.hypot(x - OAK[0], z - OAK[2]);
    grass(s, 11, 42000, { x: [-26, 26], z: [-34, 15] }, (x, z, q) => {
      const b = shore(x, z);
      if (b < 0 || Math.abs(x - pathX(z)) < 0.9 || cl(x, z) < 4) return null;
      const reed = b < 0.7 && q() < 0.7 && x < 1;
      return { c: mix(colour(x, z), hex(reed ? "#9aa060" : "#8a9a4c"), 0.4), h: reed ? 0.95 : 0.14 + 0.3 * vnoise(x / 3, z / 3, 31), dense: reed ? 1 : 0.35 + 0.65 * vnoise(x / 4, z / 4, 33), flower: vnoise(x / 5, z / 5, 35) > 0.62 && q() < 0.25 ? "#c8b4f0" : undefined };
    }, 48);
    for (let k = 0; k < 46; k++) {
      const x = -20 + 40 * R(),
        z = -14 + 24 * R();
      if (shore(x, z) < 0.6 || Math.abs(x - pathX(z)) < 1.5 || cl(x, z) < 5) continue;
      s.model("fern", k, { size: 0.5 + 0.5 * R(), season: R() * 0.8, detail: 2 }, { x, z, turn: R() * 360 });
    }
    ([["rock", -8.2, -4.4, 2.2], ["rock", -9.6, -3.2, 1.3], ["rock", 3.6, 5.4, 1.4], ["rock", 13, -3, 1.8]] as [string, number, number, number][]).forEach(([m, x, z, size], i) => s.model(m, i + 2, { rock: "granite", size, moss: 0.8, detail: 2 }, { x, z, turn: i * 77 }));
    s.model("log", 4, { length: 7, girth: 0.42, roots: 1, detail: 2 }, { x: -9.5, z: 8.2, turn: -24 });
    // Mushrooms with light in them, on the shaded side.
    const cap = new Mesh("emissive"),
      stem = new Mesh("solid");
    for (let k = 0; k < 42; k++) {
      const a = R() * 6.283,
        r = 2.6 * R() ** 0.6,
        x = -9.6 + Math.cos(a) * r * 1.3,
        z = -3.6 + Math.sin(a) * r,
        g = s.ground(x, z),
        h = 0.14 + 0.5 * R() ** 2;
      if (shore(x, z) < 0.1) continue;
      tube(stem, { p: [[x, g - 0.05, z], [x + 0.03, g + h, z]], r: [h * 0.12, h * 0.09], w: [0, 0] }, 6, () => hex("#c8e4e0"));
      ball(cap, [x + 0.03, g + h, z], [h * 0.52, h * 0.3, h * 0.52], (d) => tone(hex(d[1] > 0 ? "#2f98a8" : "#6ae4e4"), 0.55), 9);
    }
    s.add([stem.done(), cap.done()], { tag: "mushrooms" });
    // Lights adrift: warm over the water, cold by the mushrooms.
    const flies = new Mesh("emissive");
    for (let k = 0; k < 130; k++) {
      const cold = k % 4 === 0,
        x = cold ? -9 + (R() - 0.5) * 9 : -10 + 26 * R(),
        z = cold ? -4 + (R() - 0.5) * 7 : -11 + 16 * R(),
        g = Math.max(-0.2, s.ground(x, z)) + 0.35 + 3.4 * R() ** 1.7;
      ball(flies, [x, g, z], 0.022 + 0.02 * R(), hex(cold ? "#78e8f0" : "#ffd070"), 5);
    }
    s.add(flies.done(), { tag: "fireflies" });
    // ---- Who is there: walkers coming home along the path, one on the gallery, a deer at the water.
    (["#c04028", "#2f6a92", "#d8a02c"] as string[]).forEach((cloak, i) => {
      const z = -7.4 + i * 2.7,
        x = pathX(z);
      s.add(walker(i + 3, { cloak, staff: i === 0, light: i === 1, step: i % 2 ? 0.24 : -0.22 }), { at: [x, s.ground(x, z), z], turn: 100 - i * 6, tag: "walkers" });
    });
    const g1 = face(70, 3.35, 0.9);
    s.add(walker(9, { cloak: "#8a4a7a", pack: false, step: 0.03 }), { at: W([g1.p[0], 3.4, g1.p[2]]), turn: -70, scale: 0.95, tag: "someone home" });
    s.model("deer", 2, { sex: "stag", gait: "alert", detail: 2 }, { x: -7.2, z: -7.4, turn: -30, tag: "stag" });
    s.model("deer", 5, { sex: "hind", gait: "graze", detail: 2 }, { x: -5.6, z: -5.2, turn: 260, tag: "hind" });
    s.model("deer", 7, { sex: "fawn", gait: "stand", detail: 2 }, { x: -7.4, z: -5.4, turn: 300, tag: "fawn" });
    s.add(animals.heron(1), { at: [1.6, -0.45, -1.4], turn: 200, scale: 1.05, tag: "heron" });
    s.add(animals.fox(1), { at: [2.6, s.ground(2.6, 7.4), 7.4], turn: 65, scale: 1.1, tag: "fox" });
    const o = W(limbAt(arms[0], 0.63).p);
    s.add(animals.owl(1), { at: [o[0], o[1] + 0.3, o[2]], turn: -85, scale: 1.5, tag: "owl" });
    void clamp, cross, loft, leaf;
  },
};
export default scene;

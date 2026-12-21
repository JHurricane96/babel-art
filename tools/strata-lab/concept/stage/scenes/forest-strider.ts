// The flat forest with something in it: a still, flooded wood at first light, and some of the trunks
// are legs.
import type { Stage, V3 } from "../stage";
import { KINDS, animals, ball, bird, grass, leaf, leaves, loft, onSphere, ramp, tree, walker } from "../kit";
import { Mesh, add, along, at as limbAt, clamp, cross, hex, lerp, mix, mul, norm, rng, smooth, tone, tube } from "../../models/mesh";
import type { Limb } from "../../models/mesh";
import { vnoise } from "../../../vista/common";

const y = (x: number, z: number) => {
  const isle = vnoise(x / 9, z / 13, 1) * 0.65 + vnoise(x / 3.4, z / 4.6, 2) * 0.35,
    near = 0.5 * smooth(6, 15, z) + 0.6 * Math.exp(-((x + 9) ** 2 + (z + 9) ** 2) / 26);
  return (isle - 0.56 + near) * 1.5;
};
const colour = (x: number, z: number, h: number): V3 => {
  const n = vnoise(x / 2.4, z / 2.4, 7),
    c = mix(mix(hex("#5c7a3a"), hex("#8c8a3e"), n), hex("#b0602c"), 0.7 * smooth(0.5, 0.75, vnoise(x / 5, z / 5, 8)));
  return h < 0.06 ? mix(c, hex("#3e4434"), 0.7) : c;
};
const BEAST: V3 = [9, 0, -31];
const scene: Stage = {
  name: "Some of the trunks are legs",
  camera: { at: [-3, 1.75, 17], look: [1.5, 6.6, -20], fov: 52 },
  sun: { az: 14, el: 20, color: "#ffe2a4", power: 5.2, reach: 62, centre: [2, 6, -20] },
  sky: { top: "#7fb4b4", low: "#ffeec2", glow: "#fff0c0", glowPower: 0.8 },
  ambient: { sky: "#9cc8d4", ground: "#6c7458", power: 1.6 },
  air: { color: "#8cc0b8", glow: "#ffeeb8", density: 0.0145, fall: 34, start: 13, shafts: 0.0115 },
  water: { level: 0, shallow: "#5c8474", deep: "#1c4440", ripple: 0.14, size: 130, foam: 0.1 },
  ground: { y, colour, far: 260, grain: 0.9 },
  grade: { exposure: 0.95, saturation: 1.16, contrast: 1.1, shadows: "#dcecf4", lights: "#fff8e8", vignette: 0.4 },
  bloom: 0.9,
  build(s) {
    const R = rng(31),
      bark = ["#2c2a22", "#54503e", "#847a5c"].map(hex),
      moss = hex("#6c8438"),
      skin = (_: number, k: number, p: V3): V3 => mix(ramp(bark, 0.5 + 0.5 * Math.sin(k * 2.7 + Math.sin(p[1] * 0.9 + k) * 1.7)), moss, 0.85 * smooth(0.5, 0.7, vnoise(p[0] * 0.8 + 40, p[1] * 0.45 + p[2] * 0.7 + 40, 5) + 0.25 * smooth(2.5, 0, p[1])));
    // ---- The trunks: few, tall, each with its own roots and lean; crowns high overhead.
    const wood = new Mesh("bark"),
      fol = new Mesh("foliage", true),
      put: [number, number][] = [[BEAST[0], BEAST[2]]];
    const trunk = (x: number, z: number, r: number, h: number) => {
      put.push([x, z]);
      const g = s.ground(x, z),
        a = R() * 6.28,
        l: Limb = { p: [], r: [], w: [] };
      for (let i = 0; i <= 12; i++) {
        const u = i / 12;
        l.p.push([x + Math.cos(a) * (u * u * 2.2 + 0.25 * Math.sin(u * 9)), g - 0.6 + u * h, z + Math.sin(a) * (u * u * 2.2 + 0.25 * Math.sin(u * 7))]);
        l.r.push(r * (1 - 0.5 * u) * (1 + 1.1 * Math.exp(-u * h * 0.9)));
        l.w.push(0);
      }
      const near = s.dist(x, z) < 40;
      tube(wood, l, near ? 22 : 10, skin, { relief: (_, k, p) => 1 + 0.08 * Math.sin(k * 1.7 + Math.sin(p[1] * 0.7) * 1.5) });
      if (near)
        for (let k = 0; k < 6; k++) {
          const b = (k / 6) * 6.28 + R(),
            q: Limb = { p: [], r: [], w: [] };
          for (let j = 0; j <= 6; j++) {
            const u = j / 6,
              d = r * 0.8 + u * r * (3 + 2 * R()),
              xx = x + Math.cos(b + u * 0.4) * d,
              zz = z + Math.sin(b + u * 0.4) * d;
            q.p.push([xx, s.ground(xx, zz) + r * 1.1 * (1 - u) ** 2.4 - 0.25 * u, zz]);
            q.r.push(r * 0.34 * (1 - u) + 0.04);
            q.w.push(0);
          }
          tube(wood, q, 8, skin);
        }
      // (Broken stubs, and a spray of young leaves low on the stem.)
      for (let k = 0; k < 4; k++) {
        const q = limbAt(l, 0.2 + 0.5 * R()),
          d = norm([R() - 0.5, 0.25 + 0.3 * R(), R() - 0.5]),
          L = 0.8 + 2.2 * R();
        tube(wood, { p: [q.p, along(q.p, d, L * 0.6), along(along(q.p, d, L), [0, 1, 0], 0.3)], r: [q.r * 0.3, q.r * 0.18, 0.02], w: [0, 0, 0] }, 6, skin);
        if (R() < 0.55) leaves(fol, along(along(q.p, d, L), [0, 1, 0], 0.3), [0.7 + 0.5 * R(), 0.35, 0.7 + 0.5 * R()], { size: Math.max(0.09, s.dist(x, z) * 0.0032), cols: ["#5a7a2c", "#90a83c", "#d0c858"].map(hex), R, cover: 0.7 });
      }
      for (let k = 0; k < 3; k++) {
        const q = limbAt(l, 0.86 + 0.14 * R()).p,
          rr = 2.6 + 2.4 * R();
        leaves(fol, [q[0] + (R() - 0.5) * 7, q[1] + R() * 2, q[2] + (R() - 0.5) * 7], [rr, rr * 0.45, rr], { size: Math.max(0.2, s.dist(x, z) * 0.005), cols: (k % 2 ? ["#3c5a28", "#6c8a34", "#b8b850"] : ["#6a4a1c", "#b0782c", "#e4b04c"]).map(hex), R, cover: 0.75 });
      }
    };
    ([[-11.5, 3, 0.95, 25], [12.5, 2.5, 1.15, 26], [-19.5, -9, 0.8, 24], [-15, -21, 0.85, 26], [19, -15, 0.8, 24], [24, -32, 0.75, 27]] as [number, number, number, number][]).forEach(([x, z, r, h]) => trunk(x, z, r, h));
    for (let k = 0; k < 4000 && put.length < 74; k++) {
      const z = -18 - 110 * R() ** 0.9,
        x = (R() - 0.5) * (44 + -z * 1.25);
      // (Nothing stands behind the strider, near enough to be taken for part of it.)
      const bear = (x + 3) / (17 - z);
      if ((bear > -0.12 && bear < 0.4 && z > -92 && z < -10) || Math.hypot((x - BEAST[0]) / 1.5, z - BEAST[2]) < 11 || Math.abs(x - 1 + z * -0.02) < 4.5 + z * -0.02 || put.some(([a, b]) => Math.hypot(a - x, b - z) < 7.5)) continue;
      trunk(x, z, 0.35 + 0.6 * R(), 22 + 8 * R());
    }
    s.add([wood.done(), fol.done()], { tag: "trunks" });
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
      const g = s.ground(BEAST[0] + f[0], BEAST[2] + f[2]),
        l: Limb = { p: [], r: [], w: [] };
      for (let i = 0; i <= 18; i++) {
        const t = i / 18,
          p: V3 = [0, 1, 2].map((q) => (1 - t) ** 2 * h[q] + 2 * t * (1 - t) * (2 * k[q] - (h[q] + (q === 1 ? g : f[q])) / 2) + t * t * (q === 1 ? g - 0.3 : f[q])) as V3;
        l.p.push(p);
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
          p = o;
        for (let j = 1; j <= 6; j++) {
          d = norm(add(d, mul(onSphere(R), 0.3)));
          p = add(p, mul(d, 0.52));
          l.p.push(p);
          l.r.push(l.r[0] * (1 - j / 6.4));
          l.w.push(0);
          if (j > 2) leaves(bf, add(p, mul(onSphere(R), 0.25)), [0.32, 0.2, 0.32], { size: 0.12, cols: ["#a84a20", "#dc8a30", "#f4c860"].map(hex), R, cover: 0.7 });
        }
        tube(b, l, 7, () => hex("#8a7a58"));
      }
    s.add([b.done(), bf.done(), eyes.done()], { at: BEAST, tag: "strider" });
    // (The wood on its back.)
    ([["pine", 0.28, 0.6, 6.5], ["maple", 0.45, -0.5, 4.6], ["birch", 0.58, 0.7, 6], ["larch", 0.7, -0.4, 6.5], ["cherry", 0.82, 0.4, 3.8], ["blue", 0.38, -0.9, 5], ["rowan", 0.17, 0.2, 3.2]] as [string, number, number, number][]).forEach(([k, u, dz, h], i) => {
      const [x, hh, r] = hull(u);
      s.add(tree(KINDS[k], 700 + i, 50, { h }), { at: [BEAST[0] + x, hh + r * 0.86, BEAST[2] + dz], tag: "strider" });
    });
    for (let k = 0; k < 15; k++) {
      const a = k * 0.55;
      s.add(bird("#2f3a34", 1.3, Math.sin(k * 2.1)), { at: [BEAST[0] + 2 + Math.cos(a) * (7 + 3 * R()), 19 + 3.5 * R(), BEAST[2] + Math.sin(a) * 6], turn: (-a * 180) / Math.PI - 90, tag: "birds" });
    }
    const motes0 = new Mesh("emissive");
    // ---- Who meets it: three walkers stopped on an islet, one holding up a lamp; deer that are not afraid.
    ([[-9.6, -8.6, "#d2442a", true, 8], [-10.9, -8.0, "#2f6c98", false, -6], [-8.6, -7.2, "#e2a62e", false, 14]] as [number, number, string, boolean, number][]).forEach(([x, z, cloak, light, t], i) => s.add(walker(i + 2, { cloak, light, staff: i === 1, step: 0.05, look: 1 }), { at: [x, Math.max(0.02, s.ground(x, z)), z], turn: 50 + t, scale: 1.25, tag: "walkers" }));
    ball(motes0, [-10.9 + 0.55, Math.max(0.02, s.ground(-10.9, -8)) + 2.55, -8.35], 0.16, hex("#ffc860"), 9);
    s.add(motes0.done(), { tag: "walkers" });
    ([[3.5, -11, "stag", "alert", 120], [6.3, -13.5, "hind", "graze", 200], [5.2, -9.5, "fawn", "stand", 160], [9.4, -11.8, "hind", "walk", 170]] as [number, number, string, string, number][]).forEach(([x, z, sex, gait, turn], i) => s.model("deer", i + 3, { sex, gait, phase: 0.3 * i, detail: 2 }, { x, z, y: Math.max(-0.12, s.ground(x, z)), turn, scale: 1.1, tag: "deer" }));
    s.add(animals.heron(1), { at: [0.6, -0.2, 4.4], turn: 150, scale: 1.15, tag: "heron" });
    s.add(animals.hare(1), { at: [-5.6, s.ground(-5.6, 11), 11], turn: 40, scale: 1.2, tag: "hare" });
    // ---- The floor: ferns, reeds, leaves on the water, motes in the light.
    for (let k = 0; k < 90; k++) {
      const x = -22 + 44 * R(),
        z = -26 + 40 * R();
      if (s.ground(x, z) < 0.15 || z > 8) continue;
      s.model("fern", k, { size: 0.45 + 0.5 * R(), season: R() * 0.7, detail: 2 }, { x, z, turn: 360 * R() });
    }
    s.model("log", 3, { length: 8, girth: 0.45, roots: 1, detail: 2 }, { x: 6.8, z: 4.6, turn: 160 });
    grass(s, 9, 36000, { x: [-26, 26], z: [-34, 15] }, (x, z, q) => {
      const h = s.ground(x, z);
      if (h < -0.12) return null;
      const reed = h < 0.08 && q() < 0.35;
      return { c: tone(mix(colour(x, z, 1), hex("#b8b468"), 0.6), 1.25), h: reed ? 0.9 : 0.12 + 0.25 * vnoise(x / 3, z / 3, 31), dense: reed ? 0.6 : 0.5, flower: vnoise(x / 4, z / 4, 35) > 0.64 && q() < 0.25 ? "#fff0d8" : undefined };
    }, 46);
    const fl = new Mesh("foliage", true),
      motes = new Mesh("emissive"),
      K = ["#c85a24", "#e09a34", "#f0c858", "#a83c20"].map(hex);
    for (let k = 0; k < 1500; k++) {
      const z = 14 - 42 * R(),
        x = (R() - 0.5) * (18 + (17 - z) * 1.3),
        d = Math.hypot(x + 3, z - 17);
      if (vnoise(x / 4, z / 4, 60) < 0.42) continue;
      leaf(fl, [x, Math.max(0.012, s.ground(x, z) + 0.03), z], [0, 1, 0], [0, 1, 0], Math.max(0.045, d * 0.0024), K[Math.floor(R() * 4)], 1, R, 0.7);
    }
    for (let k = 0; k < 110; k++) ball(motes, [-14 + 28 * R(), 0.6 + 7 * R(), -24 + 34 * R()], 0.014 + 0.014 * R(), hex("#c8b070"), 5);
    s.add([fl.done(), motes.done()]);
    void cross;
  },
};
export default scene;

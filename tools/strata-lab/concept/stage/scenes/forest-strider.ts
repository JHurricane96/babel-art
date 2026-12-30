// The flat forest with something in it: a still, flooded wood at first light, and some of the trunks
// are legs.
import type { Stage, V3 } from "../stage";
import { animals, ball, grass, leaf, leaves, ramp, walker } from "../kit";
import { strider } from "../places";
import { Mesh, add, along, at as limbAt, hex, mix, norm, rng, smooth, tone, tube } from "../../models/mesh";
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
    strider(s, { x: BEAST[0], z: BEAST[2] }, R);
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
  },
};
export default scene;

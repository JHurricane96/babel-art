// The flat forest as crafted artwork: dusk, one enormous hollow oak that people live in, lamps in its
// limbs, a pool that doubles it, and everything on its way there.
import type { Stage, V3 } from "../stage";
import { KINDS, animals, ball, grass, tree, walker } from "../kit";
import { hollowOak } from "../places";
import { Mesh, add, along, at as limbAt, hex, lerp, mix, rng, smooth, tone, tube } from "../../models/mesh";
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
    const R = rng(77);
    const { arms, face, world: W } = hollowOak(s, { x: OAK[0], z: OAK[2] }, R);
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
  },
};
export default scene;

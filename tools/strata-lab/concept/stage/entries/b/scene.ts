// The entry: a pool in an open wood late in the day, and the tree that someone lives in.
import type { Stage, Cast } from "../../stage";
import { groundY, groundColour, shore, WATER, ISLE } from "./land";
import { PAL, BARK, broadleaf, pine, conifer, birch, willow, poplar, snag, bush, ramp, spray, type TreeOpt } from "./trees";
import { Mesh, rng, hex, add, mul, mix, tone, clamp, blob, poly, box, stick, lathe, rotY, n3, TAU, type V3, type MeshData } from "./kit";
import { greatTree, ropeBridge, treeDeck, stone, boulder, oldBridge, stoneRing, boat, mushroom, shrine, postLamp, lantern, GLOW, type Lamp } from "./props";
import { MODELS } from "../../../models/index";
import { heron, walker, fox, bird, duck, owl, hare, butterfly, kingfisher } from "./fauna";

const CAM: V3 = [2, 3.5, 35];
const KIND: Record<string, (seed: number, o: TreeOpt) => MeshData[]> = { broadleaf, pine, conifer, birch, willow, poplar, snag, bush };
type T = [kind: string, x: number, z: number, o?: TreeOpt & { turn?: number; scale?: number; seed?: number }];
const RING: [number, number] = [-10.5, -24];
const DECK: V3 = [-13, 7.6, -13];
const TREES: T[] = [
  // the frame
  ["broadleaf", -2.7, 28.2, { h: 21, r: 0.8, spread: 10, pal: PAL.deep, limbs: 5, trunk: 0.5, blobR: 4.4, seed: 3 }],
  ["birch", 11.6, 20.6, { h: 10.5, stems: 2, pal: PAL.lime, leafy: 85 }],
  // round the pool
  ["willow", -17.5, 9.5, { h: 10 }],
  ["pine", DECK[0], DECK[2], { h: 26, r: 0.62, lean: 0.0 }],
  ["broadleaf", -27, -20, { h: 11, pal: PAL.red, spread: 6.5, trunk: 0.3, bark: BARK.dark, flatness: 0.6 }],
  ["birch", -20, 1, { h: 13, stems: 2, pal: PAL.gold }],
  ["conifer", -27, -4, { h: 20 }],
  ["broadleaf", -17.5, -9, { h: 8.5, pal: PAL.amber, spread: 5, trunk: 0.32, bark: BARK.dark, flatness: 0.62 }],
  ["conifer", -29, -11, { h: 15, pal: PAL.blue }],
  // right of the great tree
  ["conifer", 20, -14, { h: 24 }],
  ["conifer", 24, -8, { h: 17, pal: PAL.blue }],
  ["broadleaf", 21, 4, { h: 15, pal: PAL.deep, bark: BARK.grey }],
  ["broadleaf", 27, -3, { h: 13, pal: PAL.olive }],
  ["birch", 17, -7, { h: 11, stems: 2, pal: PAL.rose, bark: hex("#c8b8b0") }],
  // behind
  ["pine", 6.5, -29, { h: 23 }],
  ["pine", 11, -36, { h: 27 }],
  ["birch", -22, -34, { h: 14, stems: 3, pal: PAL.gold }],
  ["broadleaf", -6, -46, { h: 17, pal: PAL.lime, bark: BARK.grey }],
  ["conifer", -32, -34, { h: 26 }],
  ["conifer", -36, -28, { h: 19, pal: PAL.blue }],
  ["broadleaf", 18, -42, { h: 19, pal: PAL.oak }],
  ["poplar", 9, -54, { h: 24, pal: PAL.gold }],
  ["poplar", 12.5, -58, { h: 20, pal: PAL.amber }],
  ["snag", -19, -27, { h: 12 }],
  ["broadleaf", 28, -30, { h: 22, pal: PAL.deep }],
  ["pine", -24, -58, { h: 26 }],
  ["broadleaf", -38, -52, { h: 20, pal: PAL.oak }],
  ["broadleaf", 3, -72, { h: 16, pal: PAL.rose, bark: BARK.dark }],
  ["conifer", 24, -62, { h: 28 }],
  ["conifer", -12, -80, { h: 30 }],
  ["broadleaf", -46, -30, { h: 24, pal: PAL.deep }],
  ["broadleaf", 38, -16, { h: 22, pal: PAL.deep }],
];
const HERO = greatTree(11), HERO_TURN = -9.5;
const heroW = (p: V3): V3 => { const q = rotY(p, (HERO_TURN * Math.PI) / 180); return [q[0] + ISLE[0], q[1] + groundY(ISLE[0], ISLE[1]) - 0.1, q[2] + ISLE[1]]; };
const STONES: [number, number][] = [[7.7, 20.6], [7.0, 19.1], [7.6, 17.6], [8.3, 16.2], [7.9, 14.7], [7.1, 13.4], [7.4, 12.0], [8.1, 10.8], [7.8, 9.7]];

/** Walk from (x,z) along (dx,dz) until the bed is `deep` under the water. */
function wade(x: number, z: number, dx: number, dz: number, deep: number): [number, number] {
  for (let i = 0; i < 400; i++) { if (groundY(x, z) < WATER - deep) break; x += dx * 0.05; z += dz * 0.05; }
  return [x, z];
}

function build(s: Cast) {
  const rnd = rng(7), G = (x: number, z: number) => s.ground(x, z);
  TREES.forEach(([kind, x, z, o], i) => s.add(KIND[kind](o?.seed ?? i * 13 + 5, o ?? {}), { at: [x, G(x, z), z], turn: o?.turn ?? rnd() * 360, scale: o?.scale ?? 1 }));
  // a far wall of wood, with a gap to the sky
  for (let i = 0; i < 70; i++) {
    const a = -1.25 + (2.5 * i) / 69 + (rnd() - 0.5) * 0.03, d = 95 + rnd() * 70, x = 2 + Math.sin(a) * d, z = 34 - Math.cos(a) * d;
    const k = ["broadleaf", "conifer", "pine", "poplar", "broadleaf"][Math.floor(rnd() * 5)], pals = [PAL.oak, PAL.deep, PAL.teal, PAL.olive, PAL.gold, PAL.blue, PAL.lime], pal = pals[Math.floor(rnd() * pals.length)], h = 18 + rnd() * 14;
    if (Math.abs(a + 0.2) < 0.1 && d < 150) continue;
    s.add(KIND[k](1000 + i, { h, pal }), { at: [x, G(x, z), z], turn: rnd() * 360 });
  }
  // the great tree and what hangs off it
  s.add(HERO.meshes, { at: [ISLE[0], G(ISLE[0], ISLE[1]) - 0.1, ISLE[1]], turn: HERO_TURN, tag: "house" });
  s.add(treeDeck(DECK[1], 2.3, 2), { at: [DECK[0], G(DECK[0], DECK[2]), DECK[2]], turn: 200 });
  s.add(ropeBridge(heroW(HERO.balcony), [DECK[0] + 2.2, G(DECK[0], DECK[2]) + DECK[1], DECK[2] + 0.9], 1.7, 4), { tag: "bridge" });
  // stepping stones, the walker, the lantern by the path
  STONES.forEach(([x, z], i) => s.add(stone(i + 1, 0.55 + (i % 3) * 0.08), { at: [x, WATER - 0.08, z] }));
  s.add(walker(hex("#cf3a2c")), { at: [STONES[3][0], WATER + 0.2, STONES[3][1]], turn: 100, tag: "walker" });
  s.add(shrine(), { at: [9.3, G(9.3, 22.3), 22.3], turn: 20 });
  // someone at home
  s.add(walker(hex("#3a78a8"), { hat: hex("#f0e8d8"), staff: false, wave: true, pack: false }), { at: heroW(add(HERO.balcony, [0.45, 0, 0.2])), turn: 250, scale: 0.95, tag: "host" });
  // the boat and a jetty on the island
  {
    const m = new Mesh("solid");
    for (let i = 0; i < 7; i++) { const x = 2.9 - i * 0.42, z = 7.3 + i * 0.34; box(m, [x, WATER + 0.28, z], [0.4, 0.07, 1.3], i % 2 ? hex("#9a6a3e") : hex("#845a34"), { yaw: 0.68 }); if (i % 3 === 0) for (const sd of [-0.55, 0.55]) stick(m, [x + sd * 0.63, WATER - 1, z + sd * 0.78], [x + sd * 0.63, WATER + 0.55, z + sd * 0.78], 0.06, hex("#54382a"), 5); }
    s.add(m.done());
    s.add(boat(hex("#2f8a94")), { at: [2.6, WATER - 0.12, 9.6], turn: 28, tag: "boat" });
    // someone fishing off the end
    const fx = 0.5, fz = 9.25;
    s.add(walker(hex("#e0a030"), { hat: hex("#d8c890"), staff: false, pack: false, sit: true }), { at: [fx, WATER - 0.02, fz], turn: 215, scale: 0.95, tag: "fisher" });
    const rod = new Mesh("solid");
    stick(rod, [fx - 0.15, WATER + 0.85, fz + 0.1], [fx - 1.7, WATER + 2.0, fz + 1.5], 0.014, hex("#6a4a2c"), 3);
    stick(rod, [fx - 1.7, WATER + 2.0, fz + 1.5], [fx - 1.75, WATER + 0.02, fz + 1.6], 0.005, hex("#e8e0d0"), 3);
    blob(rod, [fx - 1.75, WATER + 0.03, fz + 1.6], 0.04, () => hex("#e03a2c"), { lvl: 0, rough: 0 });
    s.add(rod.done());
  }
  // the heron
  {
    const [x, z] = wade(-2.2, 23.5, 0.1, -1, 0.32);
    s.add(heron(), { at: [x, G(x, z), z], turn: 12, scale: 1.36, tag: "heron" });
  }
  s.add(fox(), { at: [3.3, G(3.2, 22.6) + 0.42, 22.7], turn: 160, scale: 1.15, tag: "fox" });
  // deer come to drink
  {
    const [x, z] = wade(-16, -2.5, 1, 0.05, 0.03);
    s.model("deer", 1, { sex: "hind", gait: "graze", detail: 2 }, { x: x - 0.9, z, turn: 8, tag: "deer" });
    {
      // a pale stag that is not quite of this wood
      const ms = MODELS.deer(2, { sex: "stag", gait: "alert", detail: 2 }) as MeshData[];
      for (const d of ms) for (let k = 0; k < d.colors.length; k += 3) { const l = 0.45 + 1.1 * (d.colors[k] * 0.4 + d.colors[k + 1] * 0.4 + d.colors[k + 2] * 0.2); d.colors[k] = clamp(0.74 * l + 0.1); d.colors[k + 1] = clamp(0.86 * l + 0.1); d.colors[k + 2] = clamp(0.9 * l + 0.1); }
      s.add(ms, { at: [17.2, G(17.2, 1.5), 1.5], turn: 195, scale: 1.12, tag: "stag" });
      const e = new Mesh("emissive");
      for (let i = 0; i < 12; i++) blob(e, [17.2 + (rnd() - 0.5) * 3.4, 0.6 + rnd() * 2.6, 1.5 + (rnd() - 0.5) * 3], 0.03 + rnd() * 0.04, () => GLOW.cyan, { lvl: 0, rough: 0 });
      s.add(e.done());
    }
    s.model("deer", 5, { sex: "hind", gait: "stand", detail: 2 }, { x: x - 2.6, z: z - 3.2, turn: -20, tag: "deer" });
    s.model("deer", 3, { sex: "fawn", gait: "stand", detail: 2 }, { x: x - 2.4, z: z + 1.8, turn: 40, tag: "deer" });
  }
  // ducks
  [[-4.5, 9.5, 1], [-5.3, 9.8, 0.55], [-5.8, 9.5, 0.55], [-6.3, 9.9, 0.55], [-6.9, 9.7, 0.55]].forEach(([x, z, sc], i) => s.add(duck(sc, i ? hex("#d8c070") : hex("#8a6a48"), i ? hex("#c8a850") : hex("#2c6a4a")), { at: [x, WATER, z], turn: -15 + i * 7 }));
  // birds crossing the light
  for (let i = 0; i < 11; i++) {
    const t = i / 10, x = -15 + i * 1.75 + Math.sin(i * 5) * 0.7, y = 9.6 + t * t * 6.5 + Math.sin(i * 3.1) * 0.7, z = -12 + Math.cos(i * 2.7) * 2.5;
    s.add(bird(hex("#fbf7ee"), Math.sin(i * 2.2), hex("#e0dcd0")), { at: [x, y, z], turn: -20 + Math.sin(i) * 10, lean: [0, 10 + t * 14], scale: 1.9 });
  }
  // boughs that hang into the picture
  s.add(spray(3, { pal: PAL.lime, L: 3.0 }), { at: [7.6, 8.1, 29.2], turn: 165 });
  s.add(spray(4, { pal: PAL.gold, L: 2.4 }), { at: [7.9, 7.4, 28.2], turn: 215 });
  s.add(spray(5, { pal: PAL.oak, L: 3.2 }), { at: [-2.2, 7.4, 29], turn: 20 });
  s.add(spray(6, { pal: PAL.lime, L: 2.6 }), { at: [-2.4, 7.0, 28.2], turn: -15 });
  // lanterns on posts along the far bank, and one hung in the near tree
  [[-12.9, 6.4, 20], [-12.3, -4.5, -30], [-8.4, -15.2, 60], [-5.4, -31, 100], [6.2, -39, 200], [10.5, -49, 150]].forEach(([x, z, t]) => s.add(postLamp(1.8), { at: [x, G(x, z), z], turn: t }));
  {
    const m = new Mesh("solid"), e = new Mesh("emissive");
    stick(m, [-1.5, 9.5, 27.9], [-1.5, 6.6, 27.9], 0.012, hex("#3a2c26"), 3);
    lantern(m, e, [-1.5, 6.3, 27.9], 0.6);
    s.add([m.done(), e.done()]);
  }
  for (let i = 0; i < 14; i++) s.add(butterfly([hex("#f8f4e4"), hex("#f2c63a"), hex("#6ab0e8"), hex("#f08a4a")][i % 4], 0.3 + rnd() * 1.2), { at: [-5 + rnd() * 17, 0.6 + rnd() * 1.5, 21.5 + rnd() * 4.5], turn: rnd() * 360, lean: [rnd() * 30, rnd() * 30], scale: 1.3 });
  {
    const m = new Mesh("solid");
    stick(m, [-5.6, WATER - 0.6, 19.9], [-5.3, WATER + 1.25, 20.0], 0.02, hex("#6a5a44"), 4, 0.012);
    stick(m, [-5.42, WATER + 0.7, 19.96], [-4.9, WATER + 1.0, 20.1], 0.012, hex("#6a5a44"), 3, 0.006);
    s.add(m.done());
    s.add(kingfisher(), { at: [-5.3, WATER + 1.25, 20.0], turn: -20, scale: 1.4 });
  }
  [[-7, 1.3, 14, 30, 0.6], [-3.5, 2.2, 6, -10, -0.5], [-9.5, 3.1, 2, 60, 0.9]].forEach(([x, y, z, t, fl]) => s.add(bird(hex("#27405c"), fl, hex("#1c2c40")), { at: [x, y, z], turn: t, lean: [0, 18], scale: 0.75 }));
  s.add(owl(), { at: add(heroW(HERO.balcony), [-0.9, 0.97, 0.9]), turn: -70, scale: 1.3 });
  // the old bridge, the stone ring, the lights that come from it
  s.add(oldBridge(5), { at: [0.5, WATER - 0.1, -34.5], turn: -25, tag: "oldbridge" });
  s.add(stoneRing(8).meshes, { at: [RING[0], G(RING[0], RING[1]) + 0.1, RING[1]], tag: "ring" });
  {
    const e = new Mesh("emissive");
    for (let i = 0; i < 46; i++) {
      const t = i / 45, x = RING[0] + t * (3 - RING[0]) + Math.sin(t * 7) * 3.2, z = RING[1] + t * (12 - RING[1]) + Math.cos(t * 5) * 2.5, y = 1.2 + 2.6 * Math.sin(t * 9 + 1) ** 2 + (1 - t) * 3;
      blob(e, [x, y, z], 0.05 + 0.09 * n3(i * 3.3, 0, 0, 1), () => GLOW.cyan, { lvl: 0, rough: 0 });
    }
    // fireflies in the near shade
    for (let i = 0; i < 40; i++) blob(e, [-6 + rnd() * 16, 0.4 + rnd() * 2.2, 21.5 + rnd() * 5], 0.012 + rnd() * 0.012, () => [0.8, 0.7, 0.25], { lvl: 0, rough: 0 });
    s.add(e.done());
  }
  s.model("skystone", 4, { size: 26, fall: 1, detail: 1 }, { x: -78, z: -380, y: 96, turn: 40 });
  // boulders and mushrooms
  [[3.2, 22.6, 0.8], [-6.5, 21.8, 1.2], [-8.2, 22.6, 0.7], [12.4, 10.5, 0.9], [-11, 9, 1.1], [4.2, 9.2, 0.6], [-9.5, -6, 0.9], [9.8, 23.4, 0.5]].forEach(([x, z, r], i) => s.add(boulder(i + 20, r, 0.6), { at: [x, G(x, z) - r * 0.25, z] }));
  [[6.7, 24.2, 0.5, 0], [7.1, 24.5, 0.32, 0], [6.4, 24.6, 0.22, 0], [3.9, 23.3, 0.3, 1], [-5.4, 22.9, 0.42, 1], [-5.0, 23.3, 0.25, 1], [10.1, 22.8, 0.36, 2]].forEach(([x, z, h, k], i) =>
    s.add(mushroom(i + 2, h, k === 0 ? hex("#d84a2c") : k === 1 ? hex("#e8a83c") : hex("#8a5aa8"), k === 0 ? hex("#f8f0e0") : undefined), { at: [x, G(x, z), z] }));
  // glowing ones on the island's roots
  for (let i = 0; i < 9; i++) { const a = 0.2 + rnd() * 2.6, d = 4.6 + rnd() * 1.2, x = ISLE[0] + Math.cos(a) * d, z = ISLE[1] + Math.sin(a) * d; s.add(mushroom(i + 40, 0.18 + rnd() * 0.2, GLOW.pale, undefined, true), { at: [x, Math.max(G(x, z), WATER) + 0.02, z] }); }
  // ---- small growth
  const fol = new Mesh("foliage", true), sol = new Mesh("solid");
  const blade = (p: V3, h: number, w: number, lean: V3, c0: V3, c1: V3) => {
    const n: V3 = [lean[0] * 0.6, 1, lean[2] * 0.6], a = fol.v([p[0] - w, p[1], p[2]], c0, n, 0, 0.7), b = fol.v([p[0] + w, p[1], p[2] + w * 0.4], c0, n, 0, 0.7), c = fol.v([p[0] + lean[0] * h, p[1] + h, p[2] + lean[2] * h], c1, n, 1, 1);
    fol.tri(a, b, c);
  };
  const gcol = [hex("#33682e"), hex("#58902f"), hex("#8db43c"), hex("#bccd54")];
  // grass, thicker near the eye
  for (let i = 0; i < 9000; i++) {
    const near = i < 5500, x = near ? -8 + rnd() * 22 : -34 + rnd() * 70, z = near ? 19 + rnd() * 9 : -50 + rnd() * 70;
    const sh = shore(x, z);
    if (sh < 1.03 && Math.hypot(x - ISLE[0], z - ISLE[1]) > 5) continue;
    const y = G(x, z);
    if (y < WATER + 0.03) continue;
    const pn = n3(x * 0.55, 0, z * 0.55, 3) * 0.75 + rnd() * 0.25, k = pn < 0.42 ? 0 : pn < 0.66 ? 1 : 2, hh = ((near ? 0.14 : 0.3) + rnd() * (near ? 0.26 : 0.45)) * (0.7 + pn);
    if (near && y > WATER + 0.3 && rnd() < 0.012) { const h2 = 0.7 + rnd() * 0.5, l: V3 = [(rnd() - 0.5) * 0.25, 0, (rnd() - 0.5) * 0.25]; stick(sol, [x, y, z], [x + l[0], y + h2, z + l[2]], 0.006, hex("#a8a050"), 3); blob(sol, [x + l[0] * 1.05, y + h2 + 0.05, z + l[2] * 1.05], [0.025, 0.09, 0.025], () => hex("#e0c878"), { lvl: 0, rough: 0 }); }
    for (let j = 0; j < 5; j++) blade([x + (rnd() - 0.5) * 0.3, y - 0.02, z + (rnd() - 0.5) * 0.3], hh * (0.6 + rnd() * 0.6), near ? 0.022 : 0.05, [(rnd() - 0.5) * 0.7, 0, (rnd() - 0.5) * 0.7], gcol[k], gcol[k + 1]);
  }
  // reeds and cattails where it is shallow
  const reedAt = (cx: number, cz: number, R: number, n: number) => {
    for (let i = 0; i < n; i++) {
      const x = cx + (rnd() - 0.5) * R * 2, z = cz + (rnd() - 0.5) * R, y = G(x, z);
      if (y > WATER + 0.25 || y < WATER - 0.5) continue;
      const h = 1.1 + rnd() * 1.1, b = Math.max(y, WATER - 0.05);
      for (let j = 0; j < 3; j++) blade([x + (rnd() - 0.5) * 0.15, b, z + (rnd() - 0.5) * 0.15], h * (0.7 + rnd() * 0.4), 0.03, [(rnd() - 0.5) * 0.35, 0, (rnd() - 0.5) * 0.35], hex("#4c7a34"), hex("#a8c050"));
      if (rnd() < 0.2) { const l: V3 = [(rnd() - 0.5) * 0.12, 0, (rnd() - 0.5) * 0.12]; stick(sol, [x, b, z], [x + l[0] * h, b + h * 1.05, z + l[2] * h], 0.01, hex("#7a8a40"), 3); stick(sol, [x + l[0] * h * 0.9, b + h * 0.94, z + l[2] * h * 0.9], [x + l[0] * h, b + h * 1.05, z + l[2] * h], 0.022, hex("#7a4e2a"), 5); }
    }
  };
  reedAt(-7.5, 22.2, 2.0, 80); reedAt(5.2, 22.4, 0.8, 30); reedAt(11.5, 9.5, 2, 60); reedAt(-12.5, 9, 2.0, 60); reedAt(2.4, 1.5, 1.5, 40); reedAt(-9, -8, 2, 50); reedAt(11.5, 3, 1.5, 40);
  // lily pads, some in flower
  for (let i = 0; i < 150; i++) {
    const c = [[-1.5, 16.5, 3.2], [3.5, 13, 2.5], [-6, 12, 3], [10.5, 14, 2], [-3, 4, 3], [1.5, 19.3, 1.6]][i % 6], a = rnd() * TAU, d = Math.sqrt(rnd()) * c[2], x = c[0] + Math.cos(a) * d * 1.4, z = c[1] + Math.sin(a) * d * 0.8;
    if (G(x, z) > WATER - 0.12) continue;
    if (STONES.some(([sx, sz]) => Math.hypot(x - sx, z - sz) < 1.0)) continue;
    const r = 0.16 + rnd() * 0.2, a0 = rnd() * TAU, col = tone(mix(hex("#4f8a3c"), hex("#86ac44"), rnd()), 0.9 + rnd() * 0.2), y = WATER + 0.012 + rnd() * 0.004;
    poly(fol, Array.from({ length: 9 }, (_, k) => (k === 0 ? [x, y, z] : [x + Math.cos(a0 + (k / 9) * TAU * 0.93) * r, y, z + Math.sin(a0 + (k / 9) * TAU * 0.93) * r]) as V3), col, [0, 1, 0]);
    if (rnd() < 0.22) {
      const pc = rnd() < 0.5 ? hex("#fbeef0") : hex("#f4a0b8");
      for (let k = 0; k < 7; k++) { const b = (k / 7) * TAU; poly(sol, [[x + Math.cos(b - 0.35) * 0.03, y + 0.02, z + Math.sin(b - 0.35) * 0.03], [x + Math.cos(b + 0.35) * 0.03, y + 0.02, z + Math.sin(b + 0.35) * 0.03], [x + Math.cos(b) * 0.13, y + 0.1, z + Math.sin(b) * 0.13]], pc); }
      blob(sol, [x, y + 0.05, z], 0.03, () => hex("#f4c830"), { lvl: 0, rough: 0 });
    }
  }
  // flowers in drifts
  const drift = (cx: number, cz: number, R: number, n: number, col: V3, h = 0.35) => {
    for (let i = 0; i < n; i++) {
      const a = rnd() * TAU, d = Math.sqrt(rnd()) * R, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d * 0.7, y = G(x, z);
      if (y < WATER + 0.05) continue;
      const hh = h * (0.6 + rnd() * 0.7);
      stick(sol, [x, y, z], [x, y + hh, z], 0.008, hex("#5a8a34"), 3);
      blob(sol, [x, y + hh, z], 0.028 + rnd() * 0.02, () => tone(col, 0.85 + rnd() * 0.3), { lvl: 0, rough: 0, facet: 0.5 });
    }
  };
  drift(1.5, 23.6, 1.6, 60, hex("#f8f4e4")); drift(-4.6, 24, 1.4, 50, hex("#f2c63a")); drift(8.4, 24.6, 1.2, 40, hex("#e870a0")); drift(11, 21.5, 1.2, 40, hex("#f8f4e4"));
  drift(19, -3, 7, 500, hex("#7a70e0"), 0.45); drift(-18, 6, 4, 160, hex("#f2c63a"), 0.5); drift(-13, -6, 3, 120, hex("#f8f4e4"), 0.5); drift(14, 12, 2, 80, hex("#e870a0"), 0.5);
  s.add([fol.done(), sol.done()]);
  // bushes and ferns
  [[13.2, 9.6, 1.3, PAL.oak, "#f4ead8"], [-17.5, 9.5, 1.6, PAL.deep, "#e86a9a"], [-21, -6, 1.5, PAL.olive, ""], [15.5, 1, 1.4, PAL.lime, ""], [-9, -18, 1.3, PAL.oak, "#f2c63a"], [5, -22, 1.5, PAL.deep, ""], [16, -22, 1.8, PAL.oak, ""], [-18, -22, 1.4, PAL.amber, ""], [12.6, 22.6, 0.9, PAL.deep, "#e86a9a"], [-7.6, 24.3, 0.8, PAL.oak, ""]].forEach(([x, z, sz, pal, fl], i) =>
    s.add(bush(i + 60, { h: sz as number, pal: pal as typeof PAL.oak, flower: fl ? hex(fl as string) : undefined }), { at: [x as number, G(x as number, z as number) - 0.1, z as number], turn: i * 70 }));
  [[4.4, 24.3, 0.9], [-1.2, 24.6, 1.0], [8.9, 25.2, 1.1], [-6.9, 23.6, 0.8], [11.6, 23.6, 0.9], [14, 7, 1], [-16, 2, 1.1], [-12, -9, 1], ].forEach(([x, z, sz], i) => s.model("fern", i + 3, { size: sz, detail: 2, season: 0.05 }, { x, z, turn: i * 77 }));
  s.model("log", 4, { length: 4.5, girth: 0.32, detail: 2 }, { x: -9.5, z: 23.8, turn: 25 });
  s.add(hare(), { at: [-1.9, G(-1.9, 24.9), 24.9], turn: -35, scale: 1.25, tag: "hare" });
  // foxgloves by the eye
  {
    const m = new Mesh("solid");
    const fox1 = (x: number, z: number, h: number, col: V3) => {
      const y = G(x, z), lx = (rnd() - 0.5) * 0.25, lz = (rnd() - 0.5) * 0.25;
      stick(m, [x, y, z], [x + lx, y + h, z + lz], 0.014, hex("#5a8a34"), 4, 0.006);
      for (let k = 0; k < 13; k++) { const t = 0.4 + (0.6 * k) / 13, a = k * 2.4, r = 0.085 * (1.25 - t); blob(m, [x + lx * t + Math.cos(a) * r * 0.9, y + h * t, z + lz * t + Math.sin(a) * r * 0.9], [r * 0.75, r * 1.1, r * 0.75], () => tone(mix(col, hex("#f6e4ec"), t > 0.9 ? 0.6 : (k % 3) * 0.12), 0.9 + rnd() * 0.2), { lvl: 0, rough: 0, facet: 0.5 }); }
    };
    [[-3.6, 25.6, 1.45], [-3.1, 26.1, 1.15], [-4.0, 26.3, 1.6], [-2.8, 25.3, 0.95], [0.4, 26.4, 1.15], [0.9, 26.0, 0.9], [11.0, 24.2, 1.2], [11.5, 24.8, 0.95]].forEach(([x, z, h], i) => fox1(x, z, h, i % 3 === 1 ? hex("#fbf0f6") : hex("#f070b8")));
    s.add(m.done());
  }
}

const LAMPS: Lamp[] = HERO.lamps.map((l) => ({ ...l, at: heroW(l.at) }));
LAMPS.push({ at: [16.6, 1.9, 2.6], color: "#8fe0f0", power: 16, reach: 9 }, { at: [-1.2, 6.2, 28.6], color: "#ffa850", power: 9, reach: 9 }, { at: [0.5, 4.5, 32.5], color: "#b8d0e8", power: 38, reach: 16 }, { at: [9.3, 1.3, 22.3], color: "#ffa850", power: 5, reach: 8 }, { at: [RING[0], 3, RING[1]], color: "#58d8f0", power: 40, reach: 22 });

const scene: Stage = {
  name: "Entry",
  camera: { at: CAM, look: [3, 5.9, -10], fov: 44 },
  sun: { az: -32, el: 27, color: "#ffd49a", power: 5.2, reach: 75, centre: [0, 0, -12] },
  sky: { top: "#5d95c4", low: "#f4d6a4", glow: "#ffd090", glowPower: 1.2, clouds: 0.45, cloudColor: "#fff2dc", cloudShade: "#d8b8a8" },
  ambient: { sky: "#9db8e0", ground: "#6a7a48", power: 1.5 },
  air: { color: "#c4d4d0", glow: "#ffd898", density: 0.004, fall: 40, start: 14, shafts: 0.012 },
  water: { level: WATER, shallow: "#6a9a86", deep: "#1e4a4e", ripple: 0.3, foam: 0.25 },
  ground: { y: groundY, colour: (x, z, y) => groundColour(x, z, y), far: 500, grain: 0.8 },
  lamps: LAMPS,
  grade: { exposure: 0.96, contrast: 1.1, saturation: 1.14, shadows: "#e2eaff", lights: "#fff6e6", vignette: 0.32 },
  build,
};
export default scene;

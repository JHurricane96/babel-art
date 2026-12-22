// A day's real land, painted: nothing here is composed by hand. The land, its water, its ground and where its trees
// stand come from the generated world, as Vista has them; the storm scene's sky, light, grass, herd and party are put
// into it by rule. To see what the port (docs/strata-painted-vista.md) has to work with.
//
//   film.mjs scenes/real.ts OUT.mp4 --look=paint --view=YYYYMMDD:X:Z:AZ     (../../views.ts lists places with a view)
import type { Stage, V3 } from "../stage";
import { cloths, dust, grasses, herd, lightning, type Tuft } from "../flow";
import { MODELS } from "../../models/index";
import { clamp, hex, lerp, mix, rng, smooth, tone } from "../../models/mesh";
import { BIOMES } from "../../../../../engine/strata/biomes";
import { generateWorld } from "../../../../../engine/strata/world2d";
import { G, GK, biomeAt, ground, groundKind, kindOf, landFromWorld, rockAt, setLand } from "../../../vista/land";
import { treeAtCell } from "../../../vista/grids";
import { KIND, TREE_KINDS, hash2, vnoise } from "../../../vista/common";
import storm, { COATS, N, route, running, strike } from "./storm";

/** What Vista's trees are among the concept models. */
const AS: Record<string, string> = { "stone-pine": "pine", acacia: "pine", juniper: "rowan", cypress: "poplar", olive: "rowan", palm: "birch", "fan-palm": "rowan", baobab: "oak", "joshua-tree": "rowan", "tree-fern": "rowan", banana: "rowan" };

export default (view: string): Stage => {
  const [seed, OX, OZ, az] = (view || "20261222:29336:61336:70").split(":").map(Number);
  setLand(landFromWorld(generateWorld(seed, { n: 512 })));
  const Y0 = ground(OX, OZ),
    a = (az * Math.PI) / 180,
    go: [number, number] = [Math.sin(a), -Math.cos(a)],
    right: [number, number] = [Math.cos(a), Math.sin(a)],
    /** `f` metres ahead of the camera, `r` to its right. */
    at = (f: number, r: number): [number, number] => [go[0] * f + right[0] * r, go[1] * f + right[1] * r],
    y = (x: number, z: number) => ground(x + OX, z + OZ) - Y0,
    slopeAt = (x: number, z: number, e = 2) => Math.hypot(y(x + e, z) - y(x - e, z), y(x, z + e) - y(x, z - e)) / (2 * e),
    kind = (x: number, z: number, h: number, sl: number) => groundKind(x + OX, z + OZ, h + Y0, sl, biomeAt(x + OX, z + OZ))[0],
    colour = (x: number, z: number, h: number, sl: number): V3 => {
      const b = BIOMES[biomeAt(x + OX, z + OZ)],
        k = kind(x, z, h, sl),
        grass = hex(b.grass),
        earth = hex(b.earth);
      let c: V3;
      if (k === KIND.SNOW) c = hex("#e8eef2");
      else if (k === KIND.ROCK) c = mix(hex("#8d8074"), earth, 0.35);
      else if (k === KIND.SCREE) c = mix(hex("#a49a8c"), earth, 0.3);
      else if (k === KIND.SAND || k === KIND.SHORE) c = hex("#c8b688");
      else if (k === KIND.FOREST || k === KIND.CONIFER) c = mix(grass, hex(b.leaf), 0.5);
      else if (k === KIND.RIVER || k === KIND.LAKE) c = tone(earth, 0.7);
      else c = mix(grass, hex("#a8a060"), k === KIND.ALPINE ? 0.35 : 0.1);
      return tone(mix(c, earth, 0.4 * smooth(0.55, 0.8, vnoise(x / 40 + 900, z / 40 + 900, 5))), 0.88 + 0.26 * vnoise(x / 60 + 900, z / 60 + 900, 3));
    },
    rock = tone(hex(["#a8755a", "#b89a78", "#b8b0a0", "#6a6460", "#8a8078"][rockAt(OX, OZ) % 5] ?? "#a8755a"), 1),
    // the four stand on the highest ground near by on the left, the herd comes up from in front and goes by on the right
    stand = Array.from({ length: 60 }, (_, i) => at(19 + (i % 6) * 2, -8 - Math.floor(i / 6) * 0.9)).sort((p, q) => y(...q) - y(...p))[0],
    WAY = ([[420, -160], [330, -120], [240, -60], [170, -10], [110, 10], [66, 9], [40, 4], [25, 4], [14, 9], [4, 20], [-14, 44], [-50, 80]] as [number, number][]).map(([f, r]) => at(f, r)),
    way = route(WAY),
    // how far below us the land under the storm lies (km)
    deep = clamp([2000, 3000, 4000, 5000].reduce((m, f) => Math.min(m, y(...at(f, -300))), 0) / -1000, 0, 0.7),
    late = 566 - 452,
    horses = running(y, way, late),
    who = storm.flash!;
  return {
    ...storm,
    name: `Real land, ${view}`,
    camera: { at: [0, 4.6, 0], look: [go[0] * 60, 4.6 - 1.5, go[1] * 60], fov: 45 },
    sun: { ...storm.sun, az: az + 216, centre: [...at(36, 0), 0].slice(0, 1).concat([0, at(36, 0)[1]]) as V3, patches: { size: 420, cover: 0.48, speed: 26, clear: [...at(90, 0), 190] as V3, seed: 2.5 } },
    sky: { ...storm.sky, storm: { ...storm.sky.storm!, top: 5.8 - deep, base: 0.98 - deep, under0: deep + 0.4, az: az - 7, lit: { az: az + 122, el: 22 }, view: { az: az + 2, wide: 116, low: -2, high: 50 } } },
    air: { ...storm.air, base: -200, fall: 900, density: 0.00014 },
    water: { ...storm.water!, level: -1000, at: (x, z) => (ground(x + OX, z + OZ), G.level > -1e8 ? G.level - Y0 : -1e4), size: 3000, grade: 1.6 },
    ground: { y, colour, far: 6000, sheen: 0.5, grain: 0.8, beds: { colours: [0.86, 1.05, 0.78, 1.12, 0.92, 1].map((k) => "#" + tone(rock, k).map((v) => Math.round(v * 255).toString(16).padStart(2, "0")).join("")), thick: 9, from: 0.36, reach: 2500 } },
    flash: { ...who, az: az + 6 },
    build(s) {
      let made = 0;
      const reach = 620;
      for (let i = -reach / 2; i < reach / 2; i++)
        for (let j = -reach / 2; j < reach / 2; j++) {
          const wc = Math.floor(OX / 2) + i, wr = Math.floor(OZ / 2) + j, x = wc * 2 + 1 - OX, z = wr * 2 + 1 - OZ, f = x * go[0] + z * go[1], r = Math.abs(x * right[0] + z * right[1]), d = Math.hypot(x, z);
          if (f < 14 || r > f * 0.95 + 10 || d > reach || hash2(wc, wr, 11) >= 0.24) continue;
          // a tenth of the trees near by, more far off, where they are woods and not trunks in the way
          if (hash2(wc, wr, 77) > lerp(0.05, 0.3, smooth(60, 420, d))) continue;
          const h = ground(x + OX, z + OZ), wet = G.level > h, sl = slopeAt(x, z), b = biomeAt(x + OX, z + OZ), k = kindOf(x + OX, z + OZ, h, sl, b);
          if (wet || sl > 0.9) continue;
          const t = treeAtCell(wc, wr, x + OX, z + OZ, h, sl, b, k, GK.forest, GK.edge, 2);
          if (!t) continue;
          const kd = TREE_KINDS[t[4]].name, name = MODELS[kd] ? kd : (AS[kd] ?? "oak");
          s.model(name, made % 23, { detail: d < 60 ? 1 : 0, age: 0.35 + 0.5 * hash2(wc, wr, 78), crowd: 0.2 }, { x: t[0] - OX, z: t[2] - OZ, y: t[1] - Y0, scale: 0.8, turn: 360 * hash2(wc, wr, 79), shadow: d < 160, tag: "trees" });
          made++;
        }
      [["#7a2c20", 62], ["#6a5228", 84], ["#2c4460", 74], ["#38502c", 50]].forEach(([coat, turn], i) => {
        const [x, z] = [stand[0] + right[0] * 1.35 * (i - 1.5) + go[0] * (i % 2), stand[1] + right[1] * 1.35 * (i - 1.5) + go[1] * (i % 2)];
        s.model("walker", 1 + i, { detail: 2, gait: "stand", cloak: 0, pack: 1, lantern: 0, scarf: 0, coat, head: i === 2 ? "bare" : "hood", staff: i % 3 ? 0 : 1 }, { x, z, turn: Number(turn) - az, tag: "party" });
      });
    },
    flows(s) {
      const R = rng(4),
        tufts = (n: number, r0: number, r1: number, h: number): Tuft[] => {
          const out: Tuft[] = [];
          for (let tries = 0; out.length < n && tries < n * 6; tries++) {
            const u = a + lerp(-0.95, 0.95, R()), r = Math.sqrt(lerp(r0 * r0, r1 * r1, R())), x = Math.sin(u) * r, z = -Math.cos(u) * r, gy = y(x, z), sl = slopeAt(x, z), k = kind(x, z, gy, sl), e = 0.6;
            if (G.level > gy + Y0 || k === KIND.ROCK || k === KIND.SCREE || k === KIND.SNOW || k === KIND.SAND || k === KIND.SHORE || k === KIND.RIVER || k === KIND.LAKE || sl > 0.9) continue;
            const c = colour(x, z, gy, sl);
            out.push({ p: [x, gy, z], slope: [(s.ground(x + e, z) - s.ground(x - e, z)) / (2 * e), (s.ground(x, z + e) - s.ground(x, z - e)) / (2 * e)], h: h * (0.55 + 0.8 * vnoise(x / 9 + 900, z / 9 + 900, 6)), c: c.map((v) => clamp(v * 1.05) ** 2.2) as V3, plume: 0.55 * Math.max(0, vnoise(x / 13 + 900, z / 10 + 900, 5) * 1.7 - 0.8) });
          }
          return out;
        },
        cloak = ["#c63a22", "#dca02c", "#2f6c9c", "#4c7c40"],
        far = (f: number, r: number, h: number): V3 => { const [x, z] = at(f, r); return [x, h, z]; };
      return [
        grasses(tufts(5200, 1.2, 21, 0.55), { blades: 16, seg: 4, wide: 0.32, seed: 1 }),
        grasses(tufts(11000, 19, 70, 0.58), { blades: 9, seg: 3, wide: 0.5, seed: 2, thick: 0.02 }),
        grasses(tufts(15000, 66, 215, 0.6), { blades: 6, seg: 2, wide: 1.2, seed: 3, thick: 0.03, shadow: false }),
        herd({ coats: Array.from({ length: N }, (_, i) => COATS[Math.floor(rng(i + 40)() * COATS.length)]), at: horses, near: 60 }),
        dust({ n: N, at: horses, colour: "#b39a72", reach: 210, strength: 0.4, size: 1.25 }),
        cloths(cloak.map((c, i) => { const [x, z] = [stand[0] + right[0] * 1.35 * (i - 1.5) + go[0] * (i % 2), stand[1] + right[1] * 1.35 * (i - 1.5) + go[1] * (i % 2)]; return { at: [x, y(x, z) + 1.44, z] as V3, turn: [62, 84, 74, 50][i] - az, colour: c, long: 1.35, top: 0.46, hem: 1.25, seed: 0.2 + 0.23 * i }; })),
        lightning({ from: far(3300, 420, 900), to: far(3300, 330, -100), wide: 4, seed: 5, on: (t) => strike(t, 4.4) }),
      ];
    },
    moving: undefined,
    film: { secs: 10, wind: 1, blow: [-right[0] * 0.84 - go[0] * 0.54, -right[1] * 0.84 - go[1] * 0.54], camera: (t) => ({ at: [0, 4.6 + 0.2 * t, 0], look: [go[0] * 60, 3.1 + 0.2 * t, go[1] * 60] }) },
  };
};

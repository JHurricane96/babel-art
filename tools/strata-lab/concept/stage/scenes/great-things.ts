// Six of a kind of each land's great thing (models/painted-*.ts), side by side, each with another seed: --view=NAME, or --view=NAME:SEED for one by itself, near by, or --view=NAME:s0,s1,s2,s3,s4,s5.
import type { Stage } from "../stage";
import { MODELS } from "../../models/index";
import { springFoot } from "../../models/painted-fire";
import { stairFoot } from "../../models/painted-rice";
import { towerFoot } from "../../models/painted-salt";
import { highFoot } from "../../models/painted-high";
import { bridgeFoot, pileFoot } from "../../models/painted-stonelands";
import { fallFoot } from "../../models/painted-maple";
import { cityFoot } from "../../models/painted-lostcity";
import { farmFoot } from "../../models/painted-hillfarm";

/** Its foot, its ground's colours, the light it is shown in, how far it is turned, and what small things stand about it. */
const KINDS: Record<string, { foot: (seed: number) => { r: number; h: number }; ground: [string, string]; az: number; el: number; turn: number; lit?: number; low?: string }> = {
  springs: { foot: springFoot, ground: ["#4a4038", "#6e6152"], az: 215, el: 34, turn: 60 },
  lanternsteps: { foot: stairFoot, ground: ["#5d7a34", "#7d9444"], az: 215, el: 32, turn: 90, lit: 0.8 },
  salttower: { foot: towerFoot, ground: ["#cfcac4", "#e2ddd6"], az: 225, el: 26, turn: 70, lit: 0.6 },
  highhouse: { foot: highFoot, ground: ["#7a7f5c", "#8f8d78"], az: 215, el: 34, turn: 80, lit: 0.5 },
  rockbridge: { foot: bridgeFoot, ground: ["#a8643c", "#bd7c4e"], az: 230, el: 30, turn: 70 },
  boulderpile: { foot: pileFoot, ground: ["#b39a50", "#c9b163"], az: 225, el: 28, turn: 60 },
  fallsteps: { foot: fallFoot, ground: ["#8a6a34", "#a5803c"], az: 200, el: 36, turn: 90 },
  lostcity: { foot: cityFoot, ground: ["#46602c", "#5f7836"], az: 220, el: 36, turn: 60 },
  hillfarm: { foot: farmFoot, ground: ["#7f9444", "#9aa850"], az: 220, el: 30, turn: 65, lit: 0.25 },
};
export default (view: string): Stage => {
  const [name, list] = (view || "springs").split(":"), K = KINDS[name], seeds = list ? list.split(",").map(Number) : [0, 1, 2, 3, 4, 5], one = seeds.length === 1,
    F = seeds.map((s) => K.foot(s)), gap = Math.max(...F.map((f) => f.r)) * 2.05 + 3, tall = Math.max(...F.map((f) => f.h)),
    cols = one ? 1 : 3, rows = Math.ceil(seeds.length / cols), wide = cols * gap, up = tall * 0.75,
    // the back row stands on a rise, so that it is seen over the front one
    y = (_x: number, z: number) => (rows < 2 ? 0 : up * Math.min(1, Math.max(0, (-z - gap * 0.15) / (gap * 0.55))) ** 2 * (3 - 2 * Math.min(1, Math.max(0, (-z - gap * 0.15) / (gap * 0.55))))),
    fov = 26, need = Math.max(wide / (16 / 9), (up + tall) * 1.25) * (one ? 0.85 : 1.02), dist = need / 2 / Math.tan((fov * Math.PI) / 360) + gap * 0.5;
  return {
    name,
    camera: { at: [0, up * 0.5 + tall * (one ? 0.55 : 1.15), dist], look: [0, (rows < 2 ? 0 : up * 0.5) + tall * (one ? 0.45 : 0.4), 0], fov, near: 2 },
    sun: { az: K.az, el: K.el, color: "#ffeccb", power: 4, reach: Math.max(wide, gap * 2) * 0.75, centre: [0, 0, 0] },
    sky: { top: "#6a9cd4", low: "#e4e6e0", clouds: 0.3 },
    ambient: { sky: "#b4cdf0", ground: K.ground[0], power: 1.5 },
    air: { color: "#dfe3e2", density: 0.0004 },
    ground: { y, colour: (x: number, z: number) => (Math.sin(x * 0.9 + 3 * Math.sin(z * 0.37)) + Math.sin(z * 0.83 + x * 0.31) + 0.8 * Math.sin(x * 0.17 + z * 0.11) > 0.3 ? K.ground[0] : K.ground[1]) },
    build(s) {
      seeds.forEach((seed, i) => { const c = i % cols, r = Math.floor(i / cols), x = (c - (cols - 1) / 2) * gap, z = one ? 0 : r === 0 ? gap * 0.5 : -gap * 0.72; 
        // (water that falls says with its colours how it runs, for the page's own shader: here it is only white where it is torn, and green where it is whole)
        const made = [MODELS[`painted-${name}`](seed, { detail: 2, lit: K.lit ?? 0 })].flat().map((m) => (m.kind !== "water" ? m : { ...m, kind: "solid" as const, colors: m.colors.map((_, j) => [0.62, 0.74, 0.74][j % 3] + [0.32, 0.22, 0.22][j % 3] * Math.min(1, 1.6 * (m.wind?.[Math.floor(j / 3)] ?? 0) + 0.5 * Math.abs(Math.sin(m.colors[Math.floor(j / 3) * 3] * 23 + Math.floor(j / 3)))) ) }));
        s.add(made, { at: [x, y(x, z), z], turn: -K.turn + (one ? 0 : 14 * Math.sin(seed * 5)), tag: `${name} ${seed}` }); });
    },
  };
};

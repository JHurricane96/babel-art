// Six of a kind of each land's great thing (models/painted-*.ts), side by side, each with another seed: --view=NAME, or --view=NAME:SEED for one by itself, near by, or --view=NAME:s0,s1,s2,s3,s4,s5.
import type { Stage } from "../stage";
import { MODELS } from "../../models/index";
import type { MeshData } from "../../models/types";
import { springFoot } from "../../models/painted-fire";
import { stairFoot } from "../../models/painted-rice";
import { towerFoot } from "../../models/painted-salt";
import { highFoot } from "../../models/painted-high";
import { bridgeFoot, pileFoot } from "../../models/painted-stonelands";
import { fallFoot } from "../../models/painted-maple";
import { cityFoot } from "../../models/painted-lostcity";
import { farmFoot } from "../../models/painted-hillfarm";

/** Its foot, its ground's colours, the light it is shown in, how far it is turned, and what small things stand about it. */
const KINDS: Record<string, { foot: (seed: number) => { r: number; h: number }; ground: [string, string]; az: number; el: number; turn: number; lit?: number; up?: number; tight?: number; row?: number; gap?: number }> = {
  springs: { foot: springFoot, ground: ["#4a4038", "#6e6152"], az: 215, el: 34, turn: 60, up: 0.36, tight: 0.88 },
  lanternsteps: { foot: stairFoot, ground: ["#5d7a34", "#7d9444"], az: 215, el: 32, turn: 72, lit: 0.8, tight: 0.86 },
  salttower: { foot: towerFoot, ground: ["#cfcac4", "#e2ddd6"], az: 225, el: 26, turn: 70, lit: 0.6, row: 6, gap: 0.42, up: 0.03, tight: 0.86 },
  highhouse: { foot: highFoot, ground: ["#7a7f5c", "#8f8d78"], az: 215, el: 34, turn: 80, lit: 0.5 },
  rockbridge: { foot: bridgeFoot, ground: ["#a8643c", "#bd7c4e"], az: 230, el: 30, turn: 70 },
  boulderpile: { foot: pileFoot, ground: ["#b39a50", "#c9b163"], az: 225, el: 28, turn: 60 },
  fallsteps: { foot: fallFoot, ground: ["#8a6a34", "#a5803c"], az: 215, el: 36, turn: 82, tight: 0.93, up: 0.16 },
  lostcity: { foot: cityFoot, ground: ["#46602c", "#5f7836"], az: 220, el: 36, turn: 60 },
  hillfarm: { foot: farmFoot, ground: ["#7f9444", "#9aa850"], az: 220, el: 30, turn: 65, lit: 0.25 },
};
/** Water that falls says with its colours how it runs, for the page's own shader. A still has no such shader: here it is cut into threads, white where it is torn and green where it is whole, open between them. */
const threads = (m: MeshData): MeshData => {
  const pos: number[] = [], col: number[] = [], nor: number[] = [], idx = m.indices ?? Uint32Array.from({ length: m.positions.length / 3 }, (_, i) => i), back = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  type P = [number, number, number, number, number]; // where, how far across, how torn
  const put = (t: P[], wide: number, depth: number) => {
    let e = 0, long = 0; for (let k = 0; k < 3; k++) { const a = t[k], b = t[(k + 1) % 3], d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); if (d > long) long = d, e = k; }
    if (depth && long > 0.22) { const a = t[e], b = t[(e + 1) % 3], c = t[(e + 2) % 3], q = a.map((v, k) => (v + b[k]) / 2) as P; put([a, q, c], wide, depth - 1), put([q, b, c], wide, depth - 1); return; }
    const [x, y, z, u, w] = [0, 1, 2, 3, 4].map((k) => (t[0][k] + t[1][k] + t[2][k]) / 3), s = u * wide, v = 0.5 + 0.3 * Math.sin(s * 2.3 + 0.5 * Math.sin(y * 0.6 + x)) + 0.25 * Math.sin(s * 5.9 + 0.7 * Math.sin(y * 0.9)) + 0.2 * Math.sin(s * 13 + y * 0.5);
    if (v < 0.3 + 0.12 * w) return; const f = Math.min(1, 0.35 + 0.65 * w + 0.35 * (v - 0.6)); for (const p of t) pos.push(p[0], p[1], p[2]), col.push(0.56 + 0.4 * f, 0.72 + 0.24 * f, 0.73 + 0.23 * f), nor.push(0.3, 0.9, 0.2); void z;
  };
  for (let i = 0; i < idx.length; i += 3) put([0, 1, 2].map((k) => { const v = idx[i + k]; return [m.positions[v * 3], m.positions[v * 3 + 1], m.positions[v * 3 + 2], back(m.colors[v * 3]), m.wind?.[v] ?? 0] as P; }), 32 * back(m.colors[idx[i] * 3 + 1]), 9);
  return { positions: Float32Array.from(pos), colors: Float32Array.from(col), normals: Float32Array.from(nor), kind: "solid" };
};
export default (view: string): Stage => {
  const [name, list] = (view || "springs").split(":"), K = KINDS[name], seeds = list ? list.split(",").map(Number) : [0, 1, 2, 3, 4, 5], one = seeds.length === 1,
    F = seeds.map((s) => K.foot(s)), tall0 = Math.max(...F.map((f) => f.h)), gap = Math.max(Math.max(...F.map((f) => f.r)) * (name === "lanternsteps" ? 1.35 : name === "salttower" ? 1 : name === "springs" ? 1.6 : 1.9) + 3, tall0 * (K.gap ?? 0.55)), tall = tall0,
    cols = one ? 1 : (K.row ?? 3), rows = Math.ceil(seeds.length / cols), wide = cols * gap, up = tall * 0.6,
    // the back row stands on a rise, so that it is seen over the front one
    y = (_x: number, z: number) => { const t = Math.min(1, Math.max(0, (-z - gap * 0.02) / (gap * 0.42))); return rows < 2 ? 0 : up * t * t * (3 - 2 * t); },
    fov = 26, need = Math.max(wide / (16 / 9), (up + tall) * 1.25) * (one ? 0.85 : 1.02), dist = need / 2 / Math.tan((fov * Math.PI) / 360) + gap * 0.5;
  // (--view=NAME:SEED:near : by itself as somebody passing sees it, from 3 m above the ground, a little to one side)
  const near = view.split(":")[2] === "near", from = near ? F[0].r + Math.max(9, tall * 0.55) : 0;
  return {
    name,
    camera: near ? { at: [from * 0.42, 3, from * 0.91], look: [0, Math.min(tall * 0.42, from * 0.42), 0], fov: 55, near: 0.5 } : { at: [0, up * 0.5 + tall * (one || rows < 2 ? 0.55 : 1.15) + dist * (K.up ?? 0.12), dist * (K.tight ?? 1)], look: [0, (rows < 2 ? 0 : up * 0.35) + tall * 0.42, 0], fov, near: 2 },
    sun: { az: K.az, el: K.el, color: "#ffeccb", power: 4, reach: Math.max(wide, gap * 2) * 0.75, centre: [0, 0, 0] },
    sky: { top: "#6a9cd4", low: "#e4e6e0", clouds: 0.3 },
    ambient: { sky: "#b4cdf0", ground: K.ground[0], power: 1.5 },
    air: { color: "#dfe3e2", density: 0.0004 },
    ground: { y, colour: (x: number, z: number) => { const w = 0.5 + 0.22 * Math.sin(x * 0.19 + 1.7 * Math.sin(z * 0.11)) + 0.18 * Math.sin(z * 0.31 + x * 0.12) + 0.14 * Math.sin(x * 0.83 + z * 0.57), [p, q] = K.ground.map((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255)); return [0, 1, 2].map((i) => p[i] + (q[i] - p[i]) * Math.max(0, Math.min(1, w))) as [number, number, number]; } },
    build(s) {
      seeds.forEach((seed, i) => { const c = i % cols, r = Math.floor(i / cols), x = (c - (cols - 1) / 2) * gap, z = one || rows < 2 ? 0 : r === 0 ? gap * 0.5 : -gap * 0.98; 
        const made = [MODELS[`painted-${name}`](seed, { detail: 2, lit: K.lit ?? 0 })].flat().map((m) => (m.kind === "water" ? threads(m) : m));
        s.add(made, { at: [x, y(x, z), z], turn: -K.turn + (one ? 0 : 14 * Math.sin(seed * 5)), tag: `${name} ${seed}` }); });
    },
  };
};

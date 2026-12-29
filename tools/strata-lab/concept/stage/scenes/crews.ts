// People at work together (models/painted-crews.ts): --view=planters:SEED on a flooded terrace, --view=salt:SEED among heaps, blocks and a cart; :SEED:0.25 a quarter round later.
import type { Stage } from "../stage";
import { MODELS } from "../../models/index";
import { BEASTS } from "../../models/painted-beasts";
import { planters, saltcrew } from "../../models/painted-crews";
import { h1 } from "../../models/painted-kit";

export default (view: string): Stage => {
  const [what, s0, later] = (view || "planters:0").split(":"), seed = +(s0 ?? 0), rice = what === "planters", spots = [{ u: 0, v: 0, r: 2.2, size: 1.1 }, { u: 1.5, v: 7, r: 1.8, size: 0.9 }], hands = rice ? planters(seed) : saltcrew(seed, {}, spots),
    ground = rice ? ["#6f8f8c", "#8fa9a2"] : ["#d5d0ca", "#ebe6df"], wide = rice ? 17 : 24;
  return {
    name: what,
    camera: { at: rice ? [9, 4.2, 9] : [15, 6.5, 14], look: [0, 0.6, 0.5], fov: 40, near: 0.3 },
    sun: { az: 225, el: 30, color: "#ffeccb", power: 4, reach: wide, centre: [0, 0, 0] },
    sky: { top: "#6a9cd4", low: "#e4e6e0", clouds: 0.3 },
    ambient: { sky: "#b4cdf0", ground: ground[0], power: 1.5 },
    air: { color: "#dfe3e2", density: 0.0004 },
    ground: { y: () => 0, colour: (x: number, z: number) => { const w = 0.5 + 0.3 * Math.sin(z * 0.7 + 0.6 * Math.sin(x * 0.4)) + 0.2 * Math.sin(x * 0.31 + z * 0.23), [p, q] = ground.map((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255)); return [0, 1, 2].map((i) => p[i] + (q[i] - p[i]) * Math.max(0, Math.min(1, w))) as [number, number, number]; } },
    build(s) {
      hands.forEach((h, i) => { const beast = BEASTS[h.kind]; s.add([beast.pose("graze", (h.at + +(later ?? 0)) % 1, 2).mesh], { at: [h.u, rice ? -0.14 : 0, h.v], turn: (h.turn * 180) / Math.PI, tag: `${h.kind} ${i}` }); });
      if (rice) {
        // what they have set out so far, in rows before them (they go backward)
        const pos: number[] = [], col: number[] = [], nor: number[] = []; for (let r = 0; r < 34; r++) for (let q = -44; q < 44; q++) { const u = 1.05 + r * 0.24 + 0.05 * h1(q * 3.1 + r), v = q * 0.22 + 0.05 * h1(q + r * 7.7); for (let b = 0; b < 4; b++) { const a = h1(q * 1.7 + r * 3.3 + b) * 6.283, t = 0.17 + 0.1 * h1(q + r + b * 5.1); pos.push(u - 0.01, 0, v, u + 0.01, 0, v, u + 0.05 * Math.cos(a), t, v + 0.05 * Math.sin(a)); for (const e of [0.7, 0.7, 1.1]) col.push(0.49 * e, 0.62 * e, 0.2 * e), nor.push(0, 1, 0); } }
        s.add([{ positions: Float32Array.from(pos), colors: Float32Array.from(col), normals: Float32Array.from(nor), kind: "foliage" }], { at: [0, 0, 0], turn: 0, tag: "rice" });
      } else {
        spots.forEach((p, i) => s.add([MODELS["painted-saltheaps"](seed * 3 + i, { detail: 2, n: 1, size: p.size })].flat(), { at: [p.u, 0, p.v], turn: 40 * i, tag: `heap ${i}` }));
        s.add([MODELS["painted-saltcart"](seed, { detail: 2 })].flat(), { at: [-3, 0, -6.5], turn: 25, tag: "cart" }), s.add([MODELS["painted-saltblocks"](seed, { detail: 2 })].flat(), { at: [-6, 0, 2.5], turn: 70, tag: "blocks" });
      }
    },
  };
};

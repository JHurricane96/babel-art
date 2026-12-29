// A storyboard in six frames: the party of four goes over a rope bridge, then a line of stones that hang free, and stands before the great island (docs/strata-floating-islands.md, "The travellers, and the camera with them").
//   --view=b1 .. b6   one frame each; what happens in it, how far off the camera is and what one sees at 30x: recipes/isles-party.md
import type { Stage, V3 } from "../stage";
import { topOf } from "../isles";
import { apart, type Shot } from "./isles-awe";

const add = (a: V3, x: number, y: number, z: number): V3 => [a[0] + x, a[1] + y, a[2] + z];
type Make = NonNullable<Parameters<typeof apart>[0]>;
const SHOTS: Record<string, Make> = {
  // 1. Behind them, a little above: they come over the first island, and there it stands.
  b1: ({ land, bridge }): Shot => ({ name: "1", eye: add(land(-3, 9), 0, 4.6, 3), look: add(bridge(0.5), 3, 9, -20), fov: 50, four: ({ land: L }) => [["guide", L(1.8, -9.5), 78, {}], ["old", L(0.2, -6.4), 74, {}], ["bearer", L(1.6, -3), 80, {}], ["child", L(-4.4, -7.4), 40, { leap: false }]] }),
  // 2. From the side: the bridge gives under them; the child has run ahead and hangs on the rope.
  b2: ({ bridge }): Shot => ({ name: "2", eye: add(bridge(0.5), -21, 2.2, 7), look: add(bridge(0.5), 0, 0.2, 0), fov: 48, four: ({ bridge: B }) => [["child", B(0.86), 88, {}], ["guide", B(0.62), 88, {}], ["old", B(0.42), 88, {}], ["bearer", B(0.2), 88, {}]] }),
  // 3. The leap: the camera beside them, a little below, so that the child flies against the sky.
  b3: ({ stones }): Shot => { const a = stones[1].at, b = stones[2].at, m: V3 = [(a[0] + b[0]) / 2, Math.max(a[1], b[1]), (a[2] + b[2]) / 2]; return { name: "3", eye: add(m, -9.5, 0.5, 5.4), look: add(m, 0.6, 1.5, 0), fov: 50, four: ({ on, dirTo, half }) => [["child", half(1, 1.9, 0.5), dirTo(1, 2), { leap: true }], ["guide", on(3, 0, 0), dirTo(3, 2), { stand: true }], ["bearer", on(1, 0.2, 0.4), dirTo(1, 2), {}], ["old", on(0, 0.6, -2.6), dirTo(0, 1), { stand: true }]] }; },
  // 4. The old one waits at the edge for the guide's hand; the bearer looks back.
  b4: ({ stones }): Shot => { const a = stones[1].at, b = stones[2].at; return { name: "4", eye: add(a, 5.2, 3.2, 6.2), look: add([(a[0] + b[0]) / 2, a[1], (a[2] + b[2]) / 2], -0.4, 1, -1), fov: 48, four: ({ on, dirTo }) => [["old", on(1, 0.1, -0.7), dirTo(1, 2), { stand: true }], ["guide", on(2, 0, 0.5), dirTo(2, 1), { stand: true }], ["bearer", on(3, 0, 0), dirTo(3, 1), { stand: true }], ["child", on(5, 0, 0), dirTo(5, 7), { stand: true }]] }; },
  // 5. Before the great island: they are small, it fills the picture.
  b5: ({ stones }): Shot => { let i = stones.findIndex((o) => o.at[2] < 440); if (i < 0) i = stones.length - 1; const a = stones[i].at, w = stones[i].r / 3.4; return { name: "5", eye: [a[0] - 5, topOf(stones[i], 0, 0) + 3.6, a[2] + 17], look: [a[0] + 66, a[1] + 54, a[2] - 170], fov: 66, four: ({ on }) => [["guide", on(i, -0.7 * w, -0.8 * w), 66, { stand: true }], ["old", on(i, 0.7 * w, 0.2), 64, { stand: true }], ["bearer", on(i, -2 * w, 0.4), 62, { stand: true }], ["child", on(i, 1.7 * w, -1.1 * w), 70, { stand: true }]] }; },
  // 6. At 30x: one passes high over the stones; the four sit at the next great place already, waiting.
  b6: ({ stones }): Shot => { const k = 15, a = stones[k].at; return { name: "6", eye: add(a, -13, 11, 27), look: add(a, 9, 5, -20), fov: 60, four: ({ on }) => [["guide", on(k + 1, 0, 0), 74, { stand: true }], ["old", on(k, 0.5, 0), 76, { stand: true }], ["bearer", on(k, -0.9, 0.3), 70, { stand: true }], ["child", on(k + 2, 0, 0), 70, { stand: true }]] }; },
};
export default (view: string): Stage => { const v = apart(SHOTS[view.replace("-film", "")] ?? SHOTS.b1); return { name: `The party of four, ${view}`, ...v.stage, build: v.build, flows: v.flows }; };

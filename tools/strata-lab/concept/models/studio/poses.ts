// The grazing animals' poses in strips, drawn in Node (no browser), and what a picture would not show: that every pose
// has the same points, that a foot on the ground stays where it was put and is on the ground, that near, middle and far
// are one outline, that they are light enough.
//
//   npx tsx tools/strata-lab/concept/models/studio/poses.ts OUT.png [bison gazelle] [--px=230] [--clip=run] [--detail=2]
//
// With no picture ("") it only checks. Rows: walk, run, graze and the head going up; then near, middle, far from the side,
// from in front and from behind.
import { writeFileSync } from "node:fs";
import { BEASTS, CLIPS, beastBudget, type ClipName } from "../painted-beasts";
import { clamp, type V3 } from "../mesh";
import { png, shot, srgb } from "./draw";

const args = process.argv.slice(2),
  opt = (k: string, d: string) => args.find((a) => a.startsWith(`--${k}=`))?.split("=")[1] ?? d,
  [out, ...asked] = args.filter((a) => !a.startsWith("--")),
  names = asked.length ? asked : Object.keys(BEASTS),
  PX = +opt("px", "230"),
  DETAIL = +opt("detail", "2"),
  only = opt("clip", ""),
  SUN: V3 = [-0.55, 0.62, 0.56],
  COLS = 8,
  CH = Math.round(PX * 0.8);
/** (what swims lies under y 0, out of the picture: it is lifted into it) */
const lifted = <M extends { positions: Float32Array }>(m: M, b: { middle: number; front: number; rear: number }) => (b.middle < 0 ? { ...m, positions: m.positions.map((v, i) => (i % 3 === 1 ? v - b.middle + 0.5 * (b.front - b.rear) : v)) } : m);
let bad = 0;
const fault = (s: string) => (bad++, console.log("  FAULT " + s));
for (const name of names) {
  const b = BEASTS[name],
    tris: number[] = [];
  for (const detail of [0, 1, 2]) {
    let points = 0;
    for (const [c, k] of Object.entries(CLIPS) as [ClipName, (typeof CLIPS)[ClipName]][]) {
      let short = 0,
        low = 0;
      for (let i = 0; i < k.poses; i++) {
        const p = b.pose(c, k.loop ? i / k.poses : i / (k.poses - 1), detail),
          P = p.mesh.positions,
          n = P.length / 3;
        points ||= n;
        if (n !== points || p.flow.length !== n * 2) fault(`${name} ${c} ${i}: ${n} points, not ${points}`);
        if (P.some((v) => !Number.isFinite(v)) || p.mesh.normals!.some((v) => !Number.isFinite(v))) fault(`${name} ${c} ${i}: a bad number`);
        for (let q = 1; q < P.length; q += 3) low = Math.min(low, P[q]);
        short = Math.max(short, p.short);
        tris[detail] = p.mesh.indices!.length / 3;
      }
      if (short > 0.012 * Math.abs(b.middle)) fault(`${name} ${c}: a foot that should be down is ${(short * 100).toFixed(1)} cm off its place`);
      if (low < -0.035 * b.middle - 0.01 - ((b as { under?: number }).under ?? 0)) fault(`${name} ${c}: ${(-low * 100).toFixed(1)} cm under the ground`);
    }
    const most = (b.budget ?? beastBudget)[detail];
    if (tris[detail] > most) fault(`${name}: ${tris[detail]} triangles, over ${most}`);
  }
  // how much of each outline is within a fiftieth of the other's, from three sides
  const share = [1, 0].map((d) => {
    let ok = 0,
      all = 0;
    for (const turn of [0, 0.7, 1.5]) {
      const [a, z] = [d + 1, d].map((q) => shot([lifted(b.pose("walk", 0.1, q).mesh, b)], 200, 160, Math.min(130 / (b.front - b.rear), b.middle < 0 ? 999 : 145 / b.top), turn, SUN).z.map((v) => (v > -1e8 ? 1 : 0))),
        near = (m: Float32Array, i: number) => {
          for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) if (m[i + y * 200 + x]) return 1;
          return 0;
        };
      for (let i = 0; i < a.length; i++) (all += a[i] + z[i]), (ok += (a[i] ? near(z, i) : 0) + (z[i] ? near(a, i) : 0));
    }
    return ok / all;
  });
  if (share[0] < 0.97) fault(`${name}: near and middle differ (${share[0].toFixed(2)})`);
  if (share[1] < 0.95) fault(`${name}: middle and far differ (${share[1].toFixed(2)})`);
  console.log(`${name.padEnd(12)} triangles far/mid/near ${tris.join(" ")}   outline shared ${share.map((v) => v.toFixed(2)).join(" ")}   nose ${b.front.toFixed(2)} rump ${b.rear.toFixed(2)}`);
}
if (out) {
  const rows = only ? 2 : 6,
    W = PX * COLS,
    H = CH * rows * names.length,
    img = new Uint8Array(W * H * 3);
  names.forEach((name, ni) => {
    const b = BEASTS[name],
      long = 2 * Math.max(b.front, -b.rear) + 0.1 * b.top,
      ppm = Math.min((PX * 0.8) / long, (CH * 0.88) / b.top);
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < COLS; c++) {
        const clip = (only || (["walk", "run", "graze", "raise"] as const)[r]) as ClipName,
          views = r > 3 || (only && r > 1),
          u = CLIPS[clip ?? "walk"]?.loop === false ? c / (COLS - 1) : (c + (only ? r * COLS : 0)) / (COLS * (only ? 2 : 1)),
          pose = views ? b.pose((["walk", "graze"] as const)[r - 4], 0.1, c < 6 ? 2 - (c % 3) : 2) : b.pose(clip, u, DETAIL),
          turn = views ? [0.6, 0.6, 0.6, -0.9, -0.9, -0.9, 1.45, -1.6][c] : 0,
          k = 2,
          q = shot([pose.mesh], PX * k, CH * k, ppm * k * (views ? 0.95 : 1), turn, SUN);
        for (let y = 0; y < CH; y++)
          for (let x = 0; x < PX; x++) {
            const at = (((ni * rows + r) * CH + y) * W + c * PX + x) * 3,
              ground = y > CH - 8,
              sum = [0, 0, 0];
            for (const [a, z] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
              const i = (y * k + z) * PX * k + x * k + a;
              for (let e = 0; e < 3; e++) sum[e] += q.z[i] > -1e8 ? srgb(clamp(q.rgb[i * 3 + e])) * 255 : (ground ? [138, 134, 84] : [186, 194, 190])[e];
            }
            for (let e = 0; e < 3; e++) img[at + e] = sum[e] / 4;
          }
      }
  });
  writeFileSync(out, png(img, W, H));
}
console.log(bad ? `${bad} faults` : "every pose has the same points, feet stay where they are put, all within their triangles");
process.exit(bad ? 1 : 0);

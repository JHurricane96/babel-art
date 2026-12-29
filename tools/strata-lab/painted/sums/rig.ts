// @ts-nocheck (runs in Node, whose types this project does not have)
// The skeleton of the animals (wild/rig.ts) against the artist's own poses: hung on its bones, is every point of a body where the kit puts it when it builds that pose anew? `npx tsx sums/rig.ts [wolf caribou ...]`: how far off, on average and at most (cm of the animal's own size), and where.
import { CLIPS, build, poseAt } from "../../concept/models/beast-kit";
import { FAR_BEASTS } from "../../concept/models/painted-beasts-far";
import { GREAT_BEASTS } from "../../concept/models/painted-beasts-great";
import { WASTE_BEASTS } from "../../concept/models/painted-beasts-waste";
import { BONES, fromKit, matrices, rigOf, skinOf } from "../wild/rig";
const ALL = { ...FAR_BEASTS, ...GREAT_BEASTS, ...WASTE_BEASTS }, names = process.argv.slice(2).filter((n) => ALL[n]); let bad = 0;
for (const name of names.length ? names : Object.keys(ALL)) {
  const b = ALL[name], detail = 1, sk = skinOf(b, detail), R = rigOf(b), P = sk.mesh.positions, n = P.length / 3, out = [];
  for (const clip of ["walk", "run", "graze", "raise"]) {
    let sum = 0, count = 0, most = 0, where = ""; const per = BONES.map(() => [0, 0]);
    for (let q = 0; q < 8; q++) {
      const u = q / 8, pose = poseAt({ ...b, rests: false }, clip, u), M = matrices(R, fromKit(R, pose)), Q = build({ ...b, rests: false }, pose, detail).mesh.positions;
      for (let i = 0; i < n; i++) { const v = [0, 0, 0]; for (let j = 0; j < 4; j++) { const w = sk.part[i * 4 + j], m = sk.bone[i * 4 + j] * 12; if (w) for (let e = 0; e < 3; e++) v[e] += w * (M[m + e * 4] * P[i * 3] + M[m + e * 4 + 1] * P[i * 3 + 1] + M[m + e * 4 + 2] * P[i * 3 + 2] + M[m + e * 4 + 3]); } const d = Math.hypot(v[0] - Q[i * 3], v[1] - Q[i * 3 + 1], v[2] - Q[i * 3 + 2]), k = sk.bone[i * 4]; (sum += d), count++, (per[k][0] += d), per[k][1]++; if (d > most) (most = d), (where = `${BONES[k]} at ${u}`); }
    }
    const worst = per.map(([s, c], k) => [c ? s / c : 0, BONES[k]]).sort((x, y) => y[0] - x[0]).slice(0, 3).map(([x, k]) => `${k} ${(100 * x).toFixed(1)}`); out.push(`${clip} ${((100 * sum) / count).toFixed(1)} / ${(100 * most).toFixed(0)} (${where}; ${worst.join(", ")})`); if (sum / count > 0.03 * R.leg) bad++;
  }
  console.log(`${name}, ${n} points, legs ${(100 * R.leg).toFixed(0)} cm: ${out.join(" | ")}`);
}
process.exit(bad ? 1 : 0);

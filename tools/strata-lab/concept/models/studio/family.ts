// A whole family side by side at one scale, a person beside them: standing, at a run, at rest, in colour and in outline.
//
//   npx tsx tools/strata-lab/concept/models/studio/family.ts OUT.png lion lioness ... [--ppm=150] [--detail=2] [--rows=stand,run,walk,low,rest] [--turn=0] [--wide=2600] [--person=folk-shepherd] [--outline]
import { writeFileSync } from "node:fs";
import { BEASTS, type ClipName } from "../painted-beasts";
import { clamp, type V3 } from "../mesh";
import { png, shot, srgb } from "./draw";

const args = process.argv.slice(2),
  opt = (k: string, d: string) => args.find((a) => a.startsWith(`--${k}=`))?.split("=")[1] ?? d,
  [out, ...names] = args.filter((a) => !a.startsWith("--")),
  K = 2,
  PPM = +opt("ppm", "150"),
  D = +opt("detail", "2"),
  TURN = +opt("turn", "0"),
  rows = opt("rows", "stand,run,rest").split(","),
  person = opt("person", "folk-shepherd"),
  both = args.includes("--outline"),
  SUN: V3 = [-0.55, 0.62, 0.56],
  SKY = [186, 194, 190],
  LAND = [138, 134, 84];
const HOW: Record<string, [ClipName, number, string?]> = { stand: ["raise", 1], run: ["run", 0.36], reach: ["run", 0.9], walk: ["walk", 0.1], low: ["graze", 0], rest: ["graze", 0, "-lying"] };
type Cell = { w: number; mid: number; h: number; q: ReturnType<typeof shot> };
const cells = rows.map((r) =>
  [person, ...names].map((name): Cell => {
    const [clip, u, lying = ""] = HOW[r],
      b = name === person ? BEASTS[name] : (BEASTS[name + lying] ?? BEASTS[name]),
      mesh = (name === person ? b.pose("raise", 1, D) : b.pose(clip, u, D)).mesh,
      P = mesh.positions;
    let [x0, x1, y1] = [9, -9, 0];
    for (let i = 0; i < P.length; i += 3) {
      const x = P[i] * Math.cos(TURN) - P[i + 2] * Math.sin(TURN);
      (x0 = Math.min(x0, x)), (x1 = Math.max(x1, x)), (y1 = Math.max(y1, P[i + 1]));
    }
    const half = Math.max(-x0, x1) + 0.04,
      w = Math.ceil(half * 2 * PPM * K),
      h = Math.ceil((y1 + 0.1) * PPM * K);
    return { w, h, mid: ((x0 + x1) / 2 + half) * PPM * K, q: shot([mesh], w, h, PPM * K, TURN, SUN), x0, x1 } as Cell & { x0: number; x1: number };
  }),
) as (Cell & { x0: number; x1: number })[][];
const GAP = 0.16 * PPM * K,
  // each has the place its longest pose takes, so that one stands under the other
  place = [person, ...names].map((_, i) => Math.max(...cells.map((r) => (r[i].x1 - r[i].x0) * PPM * K)) + GAP),
  limit = +opt("wide", "2600") * K;
// broken into lines where it gets too wide
const lines: number[][] = [[]];
let x = GAP;
place.forEach((w, i) => (x + w > limit && ((x = GAP + place[0]), lines.push([0])), lines[lines.length - 1].push(i), (x += w)));
const W = Math.ceil(Math.max(...lines.map((l) => l.reduce((a, i) => a + place[i], GAP))) / K) * K,
  strips = lines.flatMap((l) => cells.flatMap((r) => (both ? [false, true] : [false]).map((black) => ({ l, r, black, h: Math.ceil((Math.max(...l.map((i) => r[i].h)) + 0.22 * PPM * K) / K) * K })))),
  H = strips.reduce((a, s) => a + s.h, 0),
  big = new Float32Array(W * H * 3);
let y0 = 0;
for (const s of strips) {
  const foot = y0 + s.h - Math.round(0.1 * PPM * K);
  for (let y = y0; y < y0 + s.h; y++) for (let i = 0; i < W; i++) big.set(y >= foot && !s.black ? LAND : s.black ? [226, 224, 216] : SKY, (y * W + i) * 3);
  let at = GAP / 2;
  for (const i of s.l) {
    const c = s.r[i],
      left = Math.round(at + place[i] / 2 - c.mid),
      up = foot + 6 - c.h;
    for (let y = 0; y < c.h; y++)
      for (let e = 0; e < c.w; e++) {
        const j = y * c.w + e,
          X = left + e,
          Y = up + y;
        if (c.q.z[j] < -1e8 || X < 0 || X >= W || Y < 0) continue;
        for (let v = 0; v < 3; v++) big[(Y * W + X) * 3 + v] = s.black ? 34 : srgb(clamp(c.q.rgb[j * 3 + v])) * 255;
      }
    at += place[i];
  }
  y0 += s.h;
}
const [w, h] = [W / K, H / K],
  img = new Uint8Array(w * h * 3);
for (let y = 0; y < h; y++)
  for (let i = 0; i < w; i++)
    for (let v = 0; v < 3; v++) {
      let sum = 0;
      for (let a = 0; a < K; a++) for (let b = 0; b < K; b++) sum += big[((y * K + a) * W + i * K + b) * 3 + v];
      img[(y * w + i) * 3 + v] = sum / K / K;
    }
writeFileSync(out, png(img, w, h));
console.log(`${out}: ${w} x ${h}`);

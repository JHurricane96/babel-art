// One animal in the poses asked for, large, from the sides asked for (Node, no browser).
//   npx tsx tools/strata-lab/concept/models/studio/look.ts OUT.png NAME raise:1:-20 raise:1:90:10 walk:0.3:30 (clip, how far, turned, seen from how far above) [--px=520] [--scale=200] [--detail=2]
import { writeFileSync } from "node:fs";
import { BEASTS, type ClipName } from "../painted-beasts";
import { clamp } from "../mesh";
import { png, shot, srgb } from "./draw";
const [out, name, ...rest] = process.argv.slice(2), opt = (k: string, d: number) => +(rest.find((a) => a.startsWith(`--${k}=`))?.split("=")[1] ?? d), asks = rest.filter((a) => !a.startsWith("--")),
  PX = opt("px", 520), H = Math.round(PX * 0.85), COLS = Math.min(asks.length, 4), ROWS = Math.ceil(asks.length / COLS), im = new Uint8Array(PX * COLS * H * ROWS * 3);
asks.forEach((q, n) => {
  // (drawn twice as large and drawn together, so that thin things are not lost; the light always comes from before it, a little to the side)
  const [clip, u, turn, down] = q.split(":"), s = shot([BEASTS[name].pose(clip as ClipName, +u, opt("detail", 2)).mesh], PX * 2, H * 2, opt("scale", 200) * 2, (+turn * Math.PI) / 180, [-0.35, 0.62, 0.7], ((+down || 0) * Math.PI) / 180);
  for (let y = 0; y < H; y++) for (let x = 0; x < PX; x++) for (let c = 0; c < 3; c++) {
    let v = 0;
    for (const k of [0, 1, PX * 2, PX * 2 + 1]) { const i = y * 2 * PX * 2 + x * 2 + k; v += s.z[i] > -1e8 ? srgb(clamp(s.rgb[i * 3 + c])) * 255 : [186, 194, 190][c]; }
    im[((Math.floor(n / COLS) * H + y) * PX * COLS + (n % COLS) * PX + x) * 3 + c] = v / 4;
  }
});
writeFileSync(out, png(im, PX * COLS, H * ROWS));

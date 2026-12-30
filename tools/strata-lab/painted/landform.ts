// @ts-nocheck (runs in Node, whose types this project does not have)
// The regions' shapes (regions.ts), each by itself, seen from walking height: in seconds, with no page and no graphics. Light and shade only.
//   npx tsx painted/landform.ts OUT.png ["Sand dunes,Blue ice"] [--n=3 places each] [--up=4]
import { execFileSync } from "node:child_process";
import { BIOMES } from "../../../engine/strata/biomes";
import { REGIONS, alone } from "./regions";

const out = process.argv[2],
  names = (process.argv[3] && !process.argv[3].startsWith("--") ? process.argv[3].split(",") : REGIONS.map((r) => r.name)),
  arg = (k: string, d: number) => Number(process.argv.find((a) => a.startsWith(`--${k}=`))?.split("=")[1] ?? d),
  per = arg("n", 3),
  W = 560,
  H = 300,
  img = Buffer.alloc(W * per * H * names.length * 3),
  rgb = (h: string) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16));
names.forEach((name, row) => {
  const at = alone(name),
    b = BIOMES.find((q) => q.name === REGIONS.find((r) => r.name === name)!.biomes[0])!,
    ground = rgb(b.ground === "sand" ? b.earth : b.ground === "snow" ? "#e9eff6" : b.grass),
    rock = rgb({ "Red rock towers": "#b5502c", "Blue ice": "#7fb8dc", "High peaks": "#6a6c78", "Fire land": "#3a3236" }[name] ?? "#a8a294");
  for (let col = 0; col < per; col++) {
    // from low, open ground, turned to where the most stands up
    let best = -1e9, ex = 0, ez = 0, yaw = 0;
    for (let k = 0; k < 420; k++) {
      const x = 9000 + col * 5300 + ((k * 7919) % 2600), z = 4000 + ((k * 104729) % 2600), o = at(x, z);
      if (o.level > o.h) continue;
      const a = (k * 2.4) % 6.2832;
      let v = -Math.max(0, o.h) * 0.4;
      for (let q = -2; q <= 2; q++) for (const d of [25, 60, 120, 220, 380, 600, 900]) { const h = (at(x + Math.sin(a + q * 0.2) * d, z + Math.cos(a + q * 0.2) * d).h - o.h) / d; v += d < 200 ? -Math.max(0, h - 0.07) * 160 : Math.min(0.26, h) * 60 * (q ? 1 : 0.6); }
      if (v > best) (best = v), (ex = x), (ez = z), (yaw = a);
    }
    const eye = Math.max(at(ex, ez).h, at(ex, ez).level) + arg("up", 4), f = W / 2 / Math.tan(0.62);
    for (let i = 0; i < W; i++) {
      const a = yaw + Math.atan((i - W / 2) / f), c = Math.cos(a - yaw), sx = Math.sin(a), sz = Math.cos(a);
      let y = H;
      for (let d = 1.5; d < 6000 && y > 0; d *= 1.006) {
        const x = ex + (sx * d) / c, z = ez + (sz * d) / c, o = at(x, z), wet = o.level > o.h, h = wet ? o.level : o.h,
          v = Math.round(H * 0.56 - ((h - eye) / d) * f);
        if (v >= y) continue;
        const e = Math.max(0.8, d * 0.004), hx = (at(x + e, z).h - at(x - e, z).h) / (2 * e), hz = (at(x, z + e).h - at(x, z - e).h) / (2 * e), l = Math.hypot(hx, 1, hz),
          sun = Math.max(0, (-hx * -0.62 + 0.5 + -hz * 0.6) / l), slope = Math.hypot(hx, hz),
          k = Math.min(1, Math.max(0, (slope - 0.75) * 3)) * (name === "Sand dunes" ? 0 : name === "Jungle towers" ? 0.55 : 1),
          C = wet ? (o.lava ? [255, 120, 30] : [150, 185, 215]) : [0, 1, 2].map((q) => (ground[q] * (1 - k) + rock[q] * k) * (0.4 + 0.85 * sun)),
          air = 1 - Math.exp(-d / 3200), sky = [196, 214, 230];
        for (let p = Math.max(0, v); p < y; p++) for (let q = 0; q < 3; q++) img[((row * H + p) * W * per + col * W + i) * 3 + q] = Math.min(255, C[q] * (1 - air) + sky[q] * air);
        y = Math.max(0, v);
      }
      for (let p = 0; p < y; p++) for (let q = 0; q < 3; q++) img[((row * H + p) * W * per + col * W + i) * 3 + q] = [140, 176, 214][q] + (p / H) * [70, 50, 24][q];
    }
  }
});
execFileSync("python3", ["-c", "import sys; from PIL import Image; w,h,o=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3]; Image.frombytes('RGB',(w,h),sys.stdin.buffer.read()).save(o)", String(W * per), String(H * names.length), out], { input: img, maxBuffer: 1e9 });
console.log(names.join(", "));

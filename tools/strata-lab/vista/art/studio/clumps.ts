// Foliage clumps drawn by hand, pixel by pixel, to be placed on a tree's limbs by the generator.
// Each is a grid of shade indices: . empty, 1 darkest .. 6 lightest. The light comes from the upper
// left. Every clump: a lit rim along its upper left, two or three rounded bunches inside it, each lit
// on its own upper left with a shadow under it, the lower right in shade, and leaf points breaking
// the outline (never a smooth curve). Shown at 1x and 8x.
//
//   npx tsx tools/strata-lab/vista/art/studio/clumps.ts OUT.png
import { png } from "../../harness/lib.mjs";

export const CLUMPS: Record<string, string[]> = {
  small: [
    "...55.6...",
    ".556655...",
    "5665545.5.",
    "55444435..",
    "4544334...",
    ".4433332..",
    "443232322.",
    ".33.22221.",
    "..2.2.1...",
  ],
  mid: [
    "......5.56........",
    "...5.566655.56....",
    "..5566655455665...",
    ".55665444345554...",
    "556554433344443.5.",
    ".5544333443344444.",
    "554433356555433...",
    ".4433356665544332.",
    "4433345554433332..",
    ".433344443333222..",
    "..3332333322221.2.",
    ".33.22222222211...",
    "...2.2.1222.1.....",
    "......1..1........",
  ],
  large: [
    "...........56.5................",
    ".......5.5566656.55............",
    ".....556656666555665.5.........",
    "....55666554455544566555.......",
    "...5566544444444443555665......",
    "..556544433333444433444455.6...",
    ".55654433334444333333344555....",
    "..554433345666554333334444.....",
    ".55443334566665544333333444....",
    "5544333456665554443333334444...",
    ".5443334555544443333332333444..",
    "..4433344444443333322222333433.",
    ".44333344443333222222222233333.",
    "443333233333332222.2222223333..",
    ".4333222333332222...222222233..",
    "..3332222222221122.22222122222.",
    ".332.2222122211111.12221111222.",
    "..2..12221.1211.1...1221.1121..",
    "......1.1...1........1....1....",
  ],
};

// A green ramp, darkest to lightest: shadows toward blue-green, lights toward yellow.
const RAMP = ["#1e3a2e", "#2c5236", "#3f6c39", "#5a8a3c", "#7fa843", "#b0c95e"];
const BG = "#c4cbbb";
const hex = (c: string) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];

/** One leaf bunch, drawn by hand: a lit top arc, a body, a darker belly, and two leaf points hanging
 * beneath. Values are offsets from the bunch's tone (0 its own tone, +1 lighter, -1 darker). */
export const BUNCH = [
  "..++..",
  ".+00+.",
  "+0000-",
  ".0-0-.",
  "..-.-.",
];

/** A clump of bunches in overlapping rows, like scales: the back (top) rows first, each row offset
 * half a bunch from the one above; a bunch's tone from where it sits (upper left lit, lower right in
 * shade). `w` x `h` in bunches. Returns a shade grid (0 empty, 1..6). */
export function composeClump(cols: number, rows: number, seed = 1): number[][] {
  let r = seed;
  const rnd = () => ((r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  const bw = 4,
    bh = 3,
    W = cols * bw + 4,
    H = rows * bh + 4,
    g: number[][] = Array.from({ length: H }, () => Array(W).fill(0));
  for (let row = 0; row < rows; row++) {
    // (Rounded: rows narrower at the top and bottom.)
    const v = (row + 0.5) / rows - 0.5,
      span = Math.max(1, Math.round(cols * Math.sqrt(Math.max(0.15, 1 - 4 * v * v)))),
      off = (cols - span) * bw * 0.5 + (row % 2 ? bw / 2 : 0);
    for (let k = 0; k < span; k++) {
      const u = (k + 0.5) / span - 0.5,
        // Tone: lit toward the upper left, in shade toward the lower right, a little scatter.
        tone = Math.max(1, Math.min(5, Math.round(3.6 - u * 2.2 - v * 2.6 + (rnd() - 0.5) * 0.8))),
        x0 = Math.round(off + k * bw + (rnd() - 0.5)),
        y0 = row * bh;
      BUNCH.forEach((line, y) =>
        [...line].forEach((ch, x) => {
          if (ch === ".") return;
          const t = tone + (ch === "+" ? 1 : ch === "-" ? -1 : 0);
          if (g[y0 + y]?.[x0 + x] !== undefined) g[y0 + y][x0 + x] = Math.max(1, Math.min(6, t));
        }),
      );
    }
  }
  return g;
}

/** A clump the classic way: a disc in shade, a smaller disc of mid tone set toward the light inside
 * it, a smaller lit disc further in, a highlight fleck or two on that; its outline broken by leaf
 * points (a pixel added or taken where a hash says). Many such, overlapping back to front, make a
 * mass with crisp shapes of tone and no banding. */
export function discClump(g: number[][], cx: number, cy: number, r: number, tone: number, seed: number) {
  const h = (a: number, b: number) => {
    let n = (a * 374761393 + b * 668265263 + seed * 2246822519) | 0;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };
  const disc = (ox: number, oy: number, rr: number, t: number, rough: number) => {
    for (let y = Math.floor(cy + oy - rr - 1); y <= cy + oy + rr + 1; y++)
      for (let x = Math.floor(cx + ox - rr - 1); x <= cx + ox + rr + 1; x++) {
        const d = Math.hypot(x + 0.5 - cx - ox, (y + 0.5 - cy - oy) * 1.15);
        // Leaf points: the rim wanders by a pixel, more along the bottom.
        const edge = rr + (h(x, y) - 0.5) * rough * (y > cy + oy ? 1.6 : 1);
        if (d <= edge && g[y]?.[x] !== undefined) g[y][x] = Math.max(1, Math.min(6, t));
      }
  };
  // Its edge on the shaded side, a pixel darker than the body: where it lies over clumps behind,
  // the two read apart.
  disc(0.6, 0.6, r + 0.4, tone - 2, 1.6);
  disc(0, 0, r, tone - 1, 1.6);
  disc(-r * 0.22, -r * 0.25, r * 0.72, tone, 1.2);
  disc(-r * 0.4, -r * 0.45, r * 0.38, tone + 1, 0.8);
  if (r >= 4) disc(-r * 0.5, -r * 0.55, 0.9, tone + 2, 0);
}

/** A mass of disc clumps: big ones behind, smaller in front and round the rim. */
export function discMass(w: number, h: number, seed: number) {
  let s0 = seed;
  const rnd = () => ((s0 = (s0 * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  const g: number[][] = Array.from({ length: h }, () => Array(w).fill(0)),
    cx = w / 2,
    cy = h / 2,
    n = Math.round((w * h) / 30),
    list = Array.from({ length: n }, () => {
      const a = rnd() * Math.PI * 2,
        t = Math.sqrt(rnd()) * 0.8;
      return { x: cx + Math.cos(a) * t * (w / 2 - 3), y: cy + Math.sin(a) * t * (h / 2 - 3), r: 2.5 + rnd() * Math.min(w, h) * 0.12 };
    }).sort((a, b) => a.y - b.y);
  for (const c of list) {
    const u = (c.x - cx) / (w / 2),
      v = (c.y - cy) / (h / 2);
    discClump(g, c.x, c.y, c.r, Math.round(4 - u * 0.9 - v * 1.3), Math.round(c.x * 31 + c.y * 7));
  }
  return g;
}

if (process.argv[1]?.endsWith("clumps.ts")) {
  const outFile = process.argv[2] ?? "/tmp/clumps.png",
    grids = [discMass(14, 12, 3), discMass(22, 18, 7), discMass(40, 30, 11)].map((g) => g.map((row) => row.map((v) => (v ? String(v) : ".")).join(""))),
    pad = 3,
    w = grids.reduce((s, g) => s + g[0].length + pad, pad),
    h = Math.max(...grids.map((g) => g.length)) + pad * 2,
    rgba = new Uint8ClampedArray(w * h * 4);
  const bg = hex(BG);
  for (let i = 0; i < w * h; i++) rgba.set([...bg, 255], i * 4);
  let x0 = pad;
  for (const g of grids) {
    const y0 = h - pad - g.length;
    g.forEach((row, y) =>
      [...row].forEach((ch, x) => {
        if (ch === ".") return;
        rgba.set([...hex(RAMP[Number(ch) - 1]), 255], ((y0 + y) * w + x0 + x) * 4);
      }),
    );
    x0 += g[0].length + pad;
  }
  // 1x and 8x, side by side in one file: the 1x copy top left.
  const S = 8,
    W = w * S + w + 4,
    Hh = h * S,
    out = new Uint8ClampedArray(W * Hh * 4);
  for (let i = 0; i < W * Hh; i++) out.set([...bg, 255], i * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const c = rgba.subarray((y * w + x) * 4, (y * w + x) * 4 + 4);
      out.set(c, (y * W + x) * 4);
      for (let dy = 0; dy < S; dy++) for (let dx = 0; dx < S; dx++) out.set(c, ((y * S + dy) * W + w + 4 + x * S + dx) * 4);
    }
  console.log(png(outFile, W, Hh, out, 1));
}


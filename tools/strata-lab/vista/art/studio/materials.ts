// A material sheet: simple shapes (a sphere, a cylinder), each surface made by texture and light
// alone: foliage, needles, bark, stone, moss, sand. The shapes stay plain; every pixel's tone comes
// from the material's relief lit by one sun, cut into a hand-set ramp (lights warm, shadows cool).
// Shown at 1x and 5x.
//
//   npx tsx tools/strata-lab/vista/art/studio/materials.ts OUT.png
import { png } from "../../harness/lib.mjs";

type V3 = [number, number, number];
const norm = (v: V3): V3 => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
// The sun: upper left, toward us (x right, y up, z toward the viewer).
const SUN = norm([-0.55, 0.62, 0.56]);

// ---- noise ----
function hash3(x: number, y: number, z: number, s: number) {
  let n = (x * 374761393 + y * 668265263 + z * 1440662683 + s * 2246822519) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
const fade = (t: number) => t * t * (3 - 2 * t);
function value3(x: number, y: number, z: number, s: number) {
  const X = Math.floor(x),
    Y = Math.floor(y),
    Z = Math.floor(z),
    fx = fade(x - X),
    fy = fade(y - Y),
    fz = fade(z - Z),
    L = (a: number, b: number, t: number) => a + (b - a) * t,
    h = (i: number, j: number, k: number) => hash3(X + i, Y + j, Z + k, s);
  return L(L(L(h(0, 0, 0), h(1, 0, 0), fx), L(h(0, 1, 0), h(1, 1, 0), fx), fy), L(L(h(0, 0, 1), h(1, 0, 1), fx), L(h(0, 1, 1), h(1, 1, 1), fx), fy), fz);
}
function fbm(p: V3, s: number, oct = 3) {
  let a = 0.5,
    f = 1,
    t = 0;
  for (let o = 0; o < oct; o++) (t += a * value3(p[0] * f, p[1] * f, p[2] * f, s + o)), (a *= 0.5), (f *= 2.03);
  return t / (1 - Math.pow(0.5, oct));
}
/** Cells: the nearest and second-nearest feature points, and the nearest's centre and id. */
function cells(p: V3, s: number) {
  const X = Math.floor(p[0]),
    Y = Math.floor(p[1]),
    Z = Math.floor(p[2]);
  let f1 = 9,
    f2 = 9,
    c: V3 = [0, 0, 0],
    id = 0;
  for (let k = -1; k <= 1; k++)
    for (let j = -1; j <= 1; j++)
      for (let i = -1; i <= 1; i++) {
        const q: V3 = [X + i + hash3(X + i, Y + j, Z + k, s), Y + j + hash3(X + i, Y + j, Z + k, s + 1), Z + k + hash3(X + i, Y + j, Z + k, s + 2)],
          d = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
        if (d < f1) (f2 = f1), (f1 = d), (c = q), (id = hash3(X + i, Y + j, Z + k, s + 3));
        else if (d < f2) f2 = d;
      }
  return { f1, f2, c, id };
}

// ---- ramps: darkest to lightest, by hand ----
const hex = (c: string) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
const RAMPS: Record<string, string[]> = {
  foliage: ["#142a26", "#1f3d2e", "#2e5534", "#446f37", "#5f8a39", "#82a63f", "#adc457"],
  needles: ["#0f2324", "#17332f", "#22463a", "#305a42", "#43714a", "#5d8a52", "#82a663"],
  bark: ["#1d1617", "#2f2420", "#47362b", "#614a36", "#7b6143", "#977b55", "#b49a6c"],
  stone: ["#232631", "#353846", "#4b4e5a", "#646670", "#7f7f86", "#9c9a9c", "#bdb8b1"],
  moss: ["#1b2c1c", "#2a4122", "#3d5a27", "#56742b", "#729032", "#93ab3f", "#b9c65a"],
  sand: ["#5b4432", "#77593c", "#937246", "#ad8c53", "#c4a464", "#d9bd7b", "#ecd79a"],
};

/** A material: given the point on the surface (in px, 3D), the surface normal, and a seed, the normal
 * to light (the surface bent by the material's relief), a darkening for crevices (0..1), and a tone
 * nudge (in shades). */
type Mat = (p: V3, n: V3, s: number) => { n: V3; ao: number; nudge: number };
const MATS: Record<string, Mat> = {
  // Foliage: clusters (cells about 5 px), each a little dome lit by itself and by the whole form;
  // between clusters, dark gaps.
  foliage(p, n, s) {
    const q: V3 = [p[0] / 4.2, p[1] / 3.6, p[2] / 4.2],
      c = cells(q, s),
      bulge = norm([q[0] - c.c[0], q[1] - c.c[1], q[2] - c.c[2]]),
      // The cluster's own dome, tipped toward the form's normal.
      m = norm([n[0] + bulge[0] * 0.9, n[1] + bulge[1] * 0.9 - 0.15, n[2] + bulge[2] * 0.9]),
      gap = Math.max(0, 1 - (c.f2 - c.f1) / 0.18);
    return { n: m, ao: gap * 0.9, nudge: (c.id - 0.5) * 0.7 };
  },
  // Needles: sprays stretched sideways and drooping, layered like tiers.
  needles(p, n, s) {
    const q: V3 = [p[0] / 6, p[1] / 2.2, p[2] / 6],
      c = cells(q, s),
      t = norm([0, q[1] - c.c[1], 0.4]),
      m = norm([n[0] * 0.8, n[1] * 0.5 + t[1] * 0.8 - 0.1, n[2] + 0.2]),
      gap = Math.max(0, 1 - (c.f2 - c.f1) / 0.14),
      streak = fbm([p[0] * 0.9, p[1] * 0.25, p[2] * 0.9], s + 4, 2);
    return { n: m, ao: gap * 0.8, nudge: (streak - 0.5) * 1.6 + (c.id - 0.5) * 0.6 };
  },
  // Bark: vertical ridges, wandering, broken across now and then; furrows dark, ridge tops lit.
  bark(p, n, s) {
    const warp = fbm([p[0] * 0.08, p[1] * 0.05, p[2] * 0.08], s, 2) * 6,
      a = Math.atan2(p[2], p[0]) * 9 + warp,
      ridge = Math.abs(Math.sin(a)),
      brk = fbm([p[0] * 0.2, p[1] * 0.35, p[2] * 0.2], s + 9, 2),
      h = ridge * (brk > 0.62 ? 0.4 : 1),
      // Tilt the normal across the ridge: its slopes face either side.
      slope = Math.cos(a) * Math.sign(Math.sin(a)) * 0.5,
      tx: V3 = norm([-n[2], 0, n[0]]),
      m = norm([n[0] + tx[0] * slope, n[1], n[2] + tx[2] * slope]);
    return { n: m, ao: (1 - h) * 0.85, nudge: (fbm([p[0] * 0.5, p[1] * 0.12, p[2] * 0.5], s + 2, 2) - 0.5) * 1.2 };
  },
  // Stone: broad facets (each cell a flat face, tilted its own way), cracks where they meet, a
  // fine speckle on the faces.
  stone(p, n, s) {
    const q: V3 = [p[0] / 9, p[1] / 9, p[2] / 9],
      c = cells(q, s),
      tilt: V3 = [(hash3(Math.round(c.c[0] * 99), 1, 2, s) - 0.5) * 0.9, (hash3(Math.round(c.c[1] * 99), 3, 4, s) - 0.5) * 0.9, 0],
      m = norm([n[0] + tilt[0], n[1] + tilt[1], n[2]]),
      crack = Math.max(0, 1 - (c.f2 - c.f1) / 0.05),
      speck = hash3(Math.round(p[0]), Math.round(p[1]), Math.round(p[2]), s + 7);
    return { n: m, ao: crack, nudge: (c.id - 0.5) * 0.8 + (speck > 0.92 ? 0.8 : speck < 0.06 ? -0.8 : 0) };
  },
  // Moss: soft, fine bumps; a few brighter tufts catching the light.
  moss(p, n, s) {
    const e = 0.7,
      f = (x: number, y: number, z: number) => fbm([x / 2.5, y / 2.5, z / 2.5], s, 3),
      h0 = f(p[0], p[1], p[2]),
      gx = f(p[0] + e, p[1], p[2]) - h0,
      gy = f(p[0], p[1] + e, p[2]) - h0,
      m = norm([n[0] - gx * 3, n[1] - gy * 3, n[2]]),
      tuft = cells([p[0] / 3, p[1] / 3, p[2] / 3], s + 5);
    return { n: m, ao: (1 - h0) * 0.5, nudge: tuft.f1 < 0.22 && tuft.id > 0.6 ? 1 : 0 };
  },
  // Sand: ripples across, bent by the wind, and a fine grain.
  sand(p, n, s) {
    const w = fbm([p[0] * 0.05, p[1] * 0.05, p[2] * 0.05], s, 2) * 8,
      a = (p[1] + w) * 0.9,
      slope = Math.cos(a) * 0.45,
      m = norm([n[0], n[1] + slope, n[2]]),
      grain = hash3(Math.round(p[0]), Math.round(p[1]), Math.round(p[2]), s + 3);
    return { n: m, ao: 0, nudge: grain > 0.9 ? 0.7 : grain < 0.08 ? -0.7 : 0 };
  },
};

/** Light a material on a shape; returns shade indices (0 empty, 1..7). */
function render(kind: "sphere" | "cylinder", W: number, H: number, mat: Mat, seed: number) {
  const out = new Uint8Array(W * H),
    R = Math.min(W, H) / 2 - 1;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const px = x + 0.5 - W / 2,
        py = -(y + 0.5 - H / 2);
      let n: V3, p: V3;
      if (kind === "sphere") {
        const d = Math.hypot(px, py);
        if (d > R) continue;
        const z = Math.sqrt(R * R - d * d);
        n = [px / R, py / R, z / R];
        p = [px, py, z];
      } else {
        const r = W / 2 - 1;
        if (Math.abs(px) > r) continue;
        const z = Math.sqrt(r * r - px * px);
        n = [px / r, 0, z / r];
        p = [px, py, z];
      }
      const m = mat(p, n, seed),
        // Form shadow: the whole shape's own light, then the material's relief, then its crevices.
        l = 0.22 + 0.78 * Math.max(0, dot(m.n, SUN)) * (0.6 + 0.4 * Math.max(0, dot(n, SUN) + 0.4)) - m.ao * 0.28,
        v = l * 6.2 + m.nudge;
      out[y * W + x] = Math.max(1, Math.min(7, Math.round(v + 0.5)));
    }
  // Lone pixels take their neighbours' shade: shapes of tone, not grain.
  const res = out.slice();
  for (let y = 1; y < H - 1; y++)
    for (let x = 1; x < W - 1; x++) {
      const i = y * W + x;
      if (!out[i]) continue;
      const nb = [out[i - 1], out[i + 1], out[i - W], out[i + W]].filter((v) => v);
      if (nb.length === 4 && nb.every((v) => v !== out[i]) && nb.every((v) => v === nb[0])) res[i] = nb[0];
    }
  return res;
}

if (process.argv[1]?.endsWith("materials.ts")) {
  const outFile = process.argv[2] ?? "/tmp/materials.png",
    S = 5,
    sw = 60,
    cw = 30,
    ch = 60,
    names = Object.keys(MATS),
    small = sw + cw + 12,
    W = small + 6 + (sw + cw + 4) * S,
    rowH = ch * S + 8,
    H = names.length * rowH,
    img = new Uint8ClampedArray(W * H * 4),
    bg = hex("#c4cbbb");
  for (let i = 0; i < W * H; i++) img.set([...bg, 255], i * 4);
  names.forEach((name, r) => {
    const ramp = RAMPS[name].map(hex),
      shapes: [Uint8Array, number, number, number][] = [
        [render("sphere", sw, sw, MATS[name], 7 + r), sw, sw, 0],
        [render("cylinder", cw, ch, MATS[name], 7 + r), cw, ch, sw + 4],
      ];
    for (const [g, w, h, ox] of shapes)
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const v = g[y * w + x];
          if (!v) continue;
          const c = [...ramp[v - 1], 255],
            y0 = r * rowH + 4 + (ch - h);
          img.set(c, ((y0 + y) * W + 4 + ox + x) * 4);
          for (let dy = 0; dy < S; dy++) for (let dx = 0; dx < S; dx++) img.set(c, ((r * rowH + 4 + (ch - h) * S + y * S + dy) * W + small + 6 + ox * S + x * S + dx) * 4);
        }
  });
  console.log(png(outFile, W, H, img, 1));
}

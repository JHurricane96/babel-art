// A material sheet: simple shapes (a sphere, a cylinder), each surface made by texture and light
// alone: foliage, needles, bark, stone, moss, sand. The shapes stay plain; every pixel's tone comes
// from the material's relief lit by one sun, cut into a hand-set ramp (lights warm, shadows cool).
// Shown at 1x and 5x.
//
//   npx tsx tools/strata-lab/vista/art/studio/materials.ts OUT.png
import { png } from "../../harness/lib.mjs";

export type V3 = [number, number, number];
export const norm = (v: V3): V3 => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
// The sun: upper left, toward us (x right, y up, z toward the viewer).
export const SUN = norm([-0.55, 0.62, 0.56]);

// ---- noise ----
export function hash3(x: number, y: number, z: number, s: number) {
  let n = (x * 374761393 + y * 668265263 + z * 1440662683 + s * 2246822519) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
const fade = (t: number) => t * t * (3 - 2 * t);
export function value3(x: number, y: number, z: number, s: number) {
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
export function fbm(p: V3, s: number, oct = 3) {
  let a = 0.5,
    f = 1,
    t = 0;
  for (let o = 0; o < oct; o++) (t += a * value3(p[0] * f, p[1] * f, p[2] * f, s + o)), (a *= 0.5), (f *= 2.03);
  return t / (1 - Math.pow(0.5, oct));
}
/** Cells: the nearest and second-nearest feature points, and the nearest's centre and id. */
export function cells(p: V3, s: number) {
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
export const hex = (c: string) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
export const RAMPS: Record<string, string[]> = {
  // (Hue shifted: shadows toward teal, lights toward yellow.)
  foliage: ["#0e2130", "#16373a", "#22503d", "#3a6a3b", "#5a863b", "#83a145", "#b3bd6c"],
  needles: ["#0b1d26", "#122f31", "#1c4438", "#2b5a3d", "#427343", "#618c4b", "#8faa5d"],
  bark: ["#1d1617", "#2f2420", "#47362b", "#614a36", "#7b6143", "#977b55", "#b49a6c"],
  stone: ["#232631", "#353846", "#4b4e5a", "#646670", "#7f7f86", "#9c9a9c", "#bdb8b1"],
  moss: ["#1b2c1c", "#2a4122", "#3d5a27", "#56742b", "#729032", "#93ab3f", "#b9c65a"],
  sand: ["#5b4432", "#77593c", "#937246", "#ad8c53", "#c4a464", "#d9bd7b", "#ecd79a"],
  // Birch: chalk white, cool grey in shade; its marks near black.
  birch: ["#1e1d22", "#3b3a42", "#6e6d76", "#9d9ca2", "#c3c1c0", "#dddad2", "#f1eee3"],
  // Beech: smooth silver-grey, faintly green in shade.
  beech: ["#1f2224", "#33393a", "#4a514e", "#62695f", "#7f8475", "#9fa08f", "#c0bda9"],
  // Pine: grey-brown low down, warm orange high up (the ramp runs dark to the orange).
  pine: ["#231915", "#3d2a20", "#5b3c28", "#7c5131", "#9c6a3b", "#bb8449", "#d6a25f"],
  // Light, yellow-green leaves (birch, poplar).
  foliageLight: ["#142a2e", "#1d4239", "#2e5b3b", "#48763b", "#6a923e", "#8fac4c", "#b8c46e"],
  // Deep, glossy green (beech).
  foliageDeep: ["#0b1d2b", "#123236", "#1b483a", "#2b613a", "#457b3a", "#6a9741", "#9cb565"],
};

/** A material: given the point on the surface (in px, 3D), the surface normal, and a seed, the normal
 * to light (the surface bent by the material's relief), a darkening for crevices (0..1), and a tone
 * nudge (in shades). */
export type Mat = (p: V3, n: V3, s: number) => { n: V3; ao: number; nudge: number };
export const MATS: Record<string, Mat> = {
  // Foliage: clusters (cells about 5 px), each a little dome lit by itself and by the whole form;
  // between clusters, dark gaps.
  foliage(p, n, s) {
    // Leaf clumps, each shaded in three clean tones from its own roundness: a lit crescent toward the
    // sun, its body, a shadow crescent away from it; a dark seam where clumps meet. No grain: the
    // form's light sets the tone, the clumps break it into deliberate shapes.
    const big = fbm([p[0] * 0.05, p[1] * 0.05, p[2] * 0.05], s + 21, 2) > 0.5,
      k = big ? 16 : 11,
      q: V3 = [p[0] / k, p[1] / (k * 0.85), p[2] / k],
      c = cells(q, s + (big ? 31 : 0)),
      dome = norm([q[0] - c.c[0], q[1] - c.c[1], q[2] - c.c[2] + 0.3]),
      d = dome[0] * SUN[0] + dome[1] * SUN[1],
      // How the crown itself faces the sun here: crescents of light only where it is lit.
      lit = n[0] * SUN[0] + n[1] * SUN[1] + n[2] * SUN[2],
      // The dark pocket only under a clump (its side away from the sun), not round all of it.
      seam = c.f2 - c.f1 < 0.12 && d < 0,
      term = seam ? -1.2 : d > 0.45 && lit > 0.25 ? 1 : d < -0.4 ? -1 : 0;
    return { n, ao: 0, nudge: term };
  },
  // Needles: sprays (cells stretched sideways), each a drooping shelf: its top lit, its underside
  // dark, its lower edge ragged with hanging needles; short needle strokes across it lean out and
  // down. Sprays overlap irregularly, so there are no continuous bands.
  needles(p, n, s) {
    const side = Math.sign(p[0]) || 1,
      q: V3 = [p[0] / 7, (p[1] + Math.abs(p[0]) * 0.3) / 3.2, p[2] / 7],
      c = cells(q, s),
      // Where in its spray, top (1) to bottom (0), the bottom edge ragged.
      dy = q[1] - c.c[1] + (value3(p[0] * 0.8, p[1] * 0.4, p[2] * 0.8, s + 6) - 0.5) * 0.35,
      tilt = Math.max(-1, Math.min(1, dy * 2.2)),
      u = p[0] * 0.75 - side * p[1] * 0.75,
      v = p[0] * 0.75 + side * p[1] * 0.75,
      stroke = value3(u * 1.2, v * 0.3, p[2] * 0.5, s + 4),
      m = norm([n[0], n[1] * 0.6 + tilt * 0.7, n[2]]),
      gap = Math.max(0, 1 - (c.f2 - c.f1) / 0.12);
    return { n: m, ao: gap * 0.8, nudge: (stroke - 0.5) * 1.6 };
  },
  // Bark: vertical ridges, wandering, broken across now and then; furrows dark, ridge tops lit.
  // Birch: white, with dark horizontal lenticels and black patches that grow toward the foot.
  birch(p, n, s) {
    const len = value3(p[0] * 0.25, p[1] * 1.6, p[2] * 0.25, s),
      foot = Math.max(0, 1 - p[1] / 40),
      patch = fbm([p[0] * 0.15, p[1] * 0.18, p[2] * 0.15], s + 3, 2);
    let nudge = 0;
    if (len > 0.7) nudge = -3; // a lenticel: a short dark dash across the trunk
    if (patch < 0.3 + 0.45 * foot) nudge = -4; // dark rough bark, mostly low down
    return { n, ao: 0, nudge };
  },
  // Beech: smooth, a faint mottle and the odd horizontal ring.
  beech(p, n, s) {
    const m = fbm([p[0] * 0.12, p[1] * 0.08, p[2] * 0.12], s, 2),
      ring = value3(p[0] * 0.3, p[1] * 0.9, p[2] * 0.3, s + 5) > 0.82;
    // (Vertical streaks of lichen and the odd dark scar: smooth, but not a plain cylinder.)
    const streak = value3(p[0] * 0.9, p[1] * 0.06, p[2] * 0.9, s + 8);
    // (And the bole's slight flutes: shallow ridges running up it.)
    const flute = Math.sin(Math.atan2(n[0], n[2]) * 7 + value3(p[1] * 0.05, 0, 0, s) * 3) * 0.6;
    return { n: norm([n[0] + flute * 0.25, n[1], n[2]]), ao: 0, nudge: (m - 0.5) * 2.4 + (streak - 0.5) * 1.6 - (ring ? 1.4 : 0) };
  },
  // Pine: plates of bark separated by dark seams, warmer and smoother up the trunk.
  pine(p, n, s) {
    const c = cells([p[0] / 4, p[1] / 7, p[2] / 4], s),
      seam = c.f2 - c.f1 < 0.12,
      up = Math.min(1, p[1] / 70);
    return { n, ao: seam ? 0.9 * (1 - up * 0.6) : 0, nudge: (c.id - 0.5) * 1.2 + up * 1.4 - 0.6 };
  },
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
      tilt: V3 = [(hash3(Math.round(c.c[0] * 99), 1, 2, s) - 0.5) * 0.55, (hash3(Math.round(c.c[1] * 99), 3, 4, s) - 0.5) * 0.55, 0],
      m = norm([n[0] + tilt[0], n[1] + tilt[1], n[2]]),
      crack = Math.max(0, 1 - (c.f2 - c.f1) / 0.05),
      // Just below a crack its lower face's edge catches the light: a lit lip.
      below = cells([q[0], q[1] + 0.09, q[2]], s),
      lip = crack === 0 && below.f2 - below.f1 < 0.05 ? 0.9 : 0,
      mottle = fbm([p[0] * 0.25, p[1] * 0.25, p[2] * 0.25], s + 3, 2),
      speck = hash3(Math.round(p[0]), Math.round(p[1]), Math.round(p[2]), s + 7);
    // Each facet's rim: toward the light lit, away from it dark (the facet stands proud).
    const rim = c.f2 - c.f1 < 0.24 && crack === 0,
      toC: V3 = [c.c[0] - q[0], c.c[1] - q[1], 0],
      litRim = rim && toC[0] * SUN[0] + toC[1] * SUN[1] < 0;
    return {
      n: m,
      ao: crack,
      nudge: (c.id - 0.5) * 0.3 + (mottle - 0.5) * 0.35 + lip * 0.6 + (rim ? (litRim ? 0.9 : -0.9) : 0) + 0 * speck,
    };
  },
  // Moss: soft, fine bumps; a few brighter tufts catching the light.
  moss(p, n, s) {
    const e = 0.7,
      f = (x: number, y: number, z: number) => fbm([x / 2.5, y / 2.5, z / 2.5], s, 3),
      h0 = f(p[0], p[1], p[2]),
      gx = f(p[0] + e, p[1], p[2]) - h0,
      gy = f(p[0], p[1] + e, p[2]) - h0,
      tuft = cells([p[0] / 4, p[1] / 3.5, p[2] / 4], s + 5),
      dome = norm([p[0] / 4 - tuft.c[0], p[1] / 3.5 - tuft.c[1], p[2] / 4 - tuft.c[2]]),
      // Soft tufts, each a low mound with its own light, the fine fuzz on top of them.
      m = norm([n[0] * 1.6 + dome[0] * 0.5 - gx * 1.5, n[1] * 1.6 + dome[1] * 0.5 - gy * 1.5, n[2] * 1.6 + dome[2] * 0.5]);
    return { n: m, ao: Math.max(0, 1 - (tuft.f2 - tuft.f1) / 0.12) * 0.5, nudge: 0 };
  },
  // Sand: ripples across, bent by the wind, and a fine grain.
  sand(p, n, s) {
    const w = fbm([p[0] * 0.06, p[1] * 0.04, p[2] * 0.06], s, 2) * 14 + p[0] * 0.25,
      // Ripples: a long gentle side facing the wind, a short steep lee; spacing wanders.
      per = 5 + 2 * fbm([p[0] * 0.03, 0, p[2] * 0.03], s + 1, 1),
      f = ((((p[1] + w) / per) % 1) + 1) % 1,
      slope = f < 0.7 ? 0.12 : f < 0.8 ? 0.45 : -0.28,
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
        // The form's own light, from the plain shape.
        // (Light wrapped a little past the terminator, so light turns to shadow over a band.)
        wrap = (d: number) => Math.pow(Math.max(0, (d + 0.35) / 1.35), 1.2),
        form = 0.22 + 0.78 * wrap(dot(n, SUN)),
        // How much the material's detail shows: most in the half-lights, less in full light and
        // least in deep shadow (detail as strong in shadow as in light flattens the form).
        amt = 0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, Math.max(0, form))),
        relief = 0.22 + 0.78 * wrap(dot(m.n, SUN)),
        l = form + (relief - form) * amt - m.ao * 0.28 * amt,
        v = l * 6.2 + m.nudge * amt;
      out[y * W + x] = Math.max(1, Math.min(7, Math.round(v + 0.5)));
    }
  // Lone pixels take their neighbours' shade: shapes of tone, not grain.
  const res = out.slice();
  for (let y = 1; y < H - 1; y++)
    for (let x = 1; x < W - 1; x++) {
      const i = y * W + x;
      if (!out[i]) continue;
      const nb = [out[i - 1], out[i + 1], out[i - W], out[i + W]].filter((v) => v);
      if (nb.length < 4 || nb.some((v) => v === out[i])) continue;
      const counts = new Map<number, number>();
      for (const v of nb) counts.set(v, (counts.get(v) ?? 0) + 1);
      const [best, k] = [...counts].sort((a, b) => b[1] - a[1])[0];
      if (k >= 3) res[i] = best;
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

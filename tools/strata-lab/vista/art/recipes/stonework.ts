// Rocks, painted pixel by pixel (no kit forms): stone, boulder, slab, rubble, erratic, outcrop.
//
//   blocks   A rock is one or more blocks, each cut by flat faces as stone breaks. A face is never
//            one flat fill: its edges are worn round (the light turns over them, no line is drawn),
//            and its surface is rough at the scale of a few pixels, so the light breaks into two or
//            three tones across it, following the form.
//   edges    No edge is ruled: the outline and the joins between faces wander by a pixel or two.
//   shade    One light, as the trees have it. A face turned from it is in shade with light thrown
//            back into it, never black. Black is kept for cracks, and for where one block stands in
//            front of another or in its cast shade.
//   beds     Slabs and outcrops are bedded: grooves along the bedding, a dark line with a lit lip,
//            broken here and there.
//
// In index mode green carries how far each pixel faces the sky (Vista dusts rocks by it), as the
// kit's rocks did. Sizes are in design pixels of H / 128.
import { M } from "../../../../../engine/strata/world";
import { type Img, isIndexMode, useRamps } from "../../draw";
import { rng } from "../kit";
import { PROPOSED } from "./bough";
import { rampHex } from "../palette";

type V3 = [number, number, number];
interface Plane {
  n: V3;
  d: number;
}
interface Block {
  planes: Plane[];
  box: [number, number, number, number]; // what it can cover: x from, to; y from, to (about the foot, y up)
  bed?: [number, number, number]; // the bedding's normal in the picture (x, y up) and its spacing, px
}
const norm = (v: V3): V3 => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const LIGHT = norm([-0.45, 0.75, 0.48]); // x right, y UP, z toward the viewer
// (A hash in whole-number arithmetic: this is asked for dozens of times a pixel.)
const h3 = (x: number, y: number, z: number, s: number) => {
  let n = (x * 374761393 + y * 668265263 + z * 1440662683 + s * 1274126177) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  n = Math.imul(n ^ (n >>> 15), 2246822519);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** Smooth noise in space, 0..1. (No helpers made inside it: it runs several times a pixel.) */
function noise3(x: number, y: number, z: number, s: number) {
  const xi = Math.floor(x),
    yi = Math.floor(y),
    zi = Math.floor(z),
    fx = x - xi,
    fy = y - yi,
    fz = z - zi,
    ux = fx * fx * (3 - 2 * fx),
    uy = fy * fy * (3 - 2 * fy),
    uz = fz * fz * (3 - 2 * fz);
  return mix(
    mix(mix(h3(xi, yi, zi, s), h3(xi + 1, yi, zi, s), ux), mix(h3(xi, yi + 1, zi, s), h3(xi + 1, yi + 1, zi, s), ux), uy),
    mix(mix(h3(xi, yi, zi + 1, s), h3(xi + 1, yi, zi + 1, s), ux), mix(h3(xi, yi + 1, zi + 1, s), h3(xi + 1, yi + 1, zi + 1, s), ux), uy),
    uz,
  );
}

/** A block: flat faces cut round an ellipsoid at c with radii r, and its twin faces at the back.
 * `top`: a flat top, tilted by that much. `keen`: 0 worn round .. 1 freshly broken (fewer, bolder faces). */
function block(R: () => number, c: V3, r: V3, faces: number, o: { top?: number; bed?: [number, number, number]; side?: number; ramp?: number; fit?: boolean } = {}): Block {
  const planes: Plane[] = [],
    add = (n: V3, k: number) => planes.push({ n, d: Math.hypot(n[0] * r[0], n[1] * r[1], n[2] * r[2]) * k + n[0] * c[0] + n[1] * c[1] + n[2] * c[2] });
  if (o.top !== undefined) add(norm([o.top, 1, 0.12]), 0.74);
  for (let k = 0; k < faces; k++) {
    const up = 0.12 + R() * 0.88,
      t = R() * Math.PI * 2,
      s = Math.sqrt(Math.max(0, 1 - up * up)),
      n = norm([s * Math.cos(t), up, s * Math.sin(t) * 0.8 + 0.35]),
      reach = 0.78 + 0.2 * R();
    add(n, reach);
    add([n[0], n[1], -n[2]], reach);
  }
  // (The sides that close it off lean in by `side`. Standing nearly upright on a tall block they
  // are a straight wall with a square corner at the ground; `ramp` gives one side a slope that
  // runs down into the ground instead, as the end of a bed of rock does.)
  const sd = o.side ?? 0.3;
  for (const n0 of [[1, sd, 0.05], [-1, sd, 0.05], [0, 1, 0.05], [0, 0.3, 1], [0, 0.3, -1]] as V3[]) add(norm(n0), 1.1);
  if (o.ramp) add(norm([o.ramp * 0.78, 0.7, 0.1]), 0.8);
  const b: Block = { planes, bed: o.bed, box: [c[0] - r[0] * 1.2, c[0] + r[0] * 1.2, 0, c[1] + r[1] * 1.2] };
  // (That box is a guess, and a tall block's leaning sides run out past it near the ground: the
  // painter then stops at the box, which shows as a straight upright wall. `fit` measures how far
  // the block really runs. Only the outcrop asks for it so far: the other kinds' drawings were
  // approved as the guess painted them.)
  if (o.fit) {
    const lim = Math.max(r[0], r[1]) * 4;
    for (let y = 0.5; y < b.box[3]; y += Math.max(1, r[1] / 24)) {
      while (b.box[0] > c[0] - lim && hit(b, b.box[0], y)) b.box[0] -= 1;
      while (b.box[1] < c[0] + lim && hit(b, b.box[1], y)) b.box[1] += 1;
    }
  }
  return b;
}

/** Is the place (x, y) inside a block's outline, and how near the viewer is its surface there? */
function hit(b: Block, x: number, y: number) {
  let z1 = 1e9,
    zin = -1e9;
  for (const P of b.planes) {
    const v = P.d - P.n[0] * x - P.n[1] * y;
    if (P.n[2] > 1e-6) z1 = Math.min(z1, v / P.n[2]);
    else if (P.n[2] < -1e-6) zin = Math.max(zin, v / P.n[2]);
    else if (v < 0) return false;
  }
  return z1 >= zin;
}
/** How tall the blocks stand (looked for from the top down, every other column: cheap). */
function topOf(blocks: Block[], H: number) {
  const x0 = Math.min(...blocks.map((b) => b.box[0])),
    x1 = Math.max(...blocks.map((b) => b.box[1]));
  for (let y = Math.max(...blocks.map((b) => b.box[3])); y > 0; y -= 1) for (let x = x0; x <= x1; x += 3) for (const b of blocks) if (y <= b.box[3] && x >= b.box[0] && x <= b.box[1] && hit(b, x, y)) return y;
  return H;
}

/** Paint the blocks into a picture W x H with the foot at column ox on the bottom row. */
function paint(blocks: Block[], W: number, H: number, ox: number, seed: number, u: number, phase: number) {
  const N = W * H,
    zb = new Float32Array(N).fill(-1e9),
    id = new Int16Array(N).fill(-1),
    nx = new Float32Array(N),
    ny = new Float32Array(N),
    nz = new Float32Array(N),
    hh = new Float32Array(N),
    // (Edges wander: the place looked up is a pixel or two off, differently all over. Worked out
    // once a pixel, when first wanted.)
    wx = new Float32Array(N).fill(NaN),
    wy = new Float32Array(N);
  blocks.forEach((b, bi) => {
    const m = 3 * u,
      pxa = Math.max(0, Math.floor(b.box[0] - m + ox)),
      pxb = Math.min(W - 1, Math.ceil(b.box[1] + m + ox)),
      pya = Math.max(0, Math.floor(H - 1 - b.box[3] - m));
    for (let py = pya; py < H; py++) {
      const y = H - 1 - py + 0.5;
      for (let px = pxa; px <= pxb; px++) {
        const x = px - ox + 0.5,
          i0 = py * W + px;
        if (wx[i0] !== wx[i0]) (wx[i0] = (noise3(x / (6 * u), y / (6 * u), 0, seed) - 0.5) * 3 * u), (wy[i0] = (noise3(x / (6 * u), y / (6 * u), 9, seed) - 0.5) * 3 * u);
        const xw = x + wx[i0],
          yw = y + wy[i0];
        let z1 = 1e9,
          z2 = 1e9,
          p1 = -1,
          p2 = -1,
          zin = -1e9,
          ok = true;
        for (let k = 0; k < b.planes.length; k++) {
          const P = b.planes[k],
            v = P.d - P.n[0] * xw - P.n[1] * yw;
          if (P.n[2] > 1e-6) {
            const z = v / P.n[2];
            if (z < z1) (z2 = z1), (p2 = p1), (z1 = z), (p1 = k);
            else if (z < z2) (z2 = z), (p2 = k);
          } else if (P.n[2] < -1e-6) {
            const z = v / P.n[2];
            if (z > zin) zin = z;
          } else if (v < 0) {
            ok = false;
            break;
          }
        }
        const i = py * W + px;
        if (!ok || z1 < zin || z1 <= zb[i]) continue;
        // Worn edges: near where two faces meet, the surface turns from one to the other.
        const w = p2 < 0 ? 0 : clamp(1 - (z2 - z1) / (2.0 * u)) * 0.5,
          a = b.planes[p1].n,
          c = p2 < 0 ? a : b.planes[p2].n,
          m0 = a[0] + (c[0] - a[0]) * w,
          m1 = a[1] + (c[1] - a[1]) * w,
          m2 = a[2] + (c[2] - a[2]) * w,
          ml = Math.hypot(m0, m1, m2) || 1;
        zb[i] = z1;
        id[i] = bi;
        nx[i] = m0 / ml;
        ny[i] = m1 / ml;
        nz[i] = m2 / ml;
      }
    }
  });
  // Its roughness: lumps a few pixels across and finer grain on them, fixed to the stone. (Once a
  // pixel, for the block seen there.)
  for (let py = 0; py < H; py++)
    for (let px = 0; px < W; px++) {
      const i = py * W + px,
        bi = id[i];
      if (bi < 0) continue;
      const b = blocks[bi],
        x = px - ox + 0.5,
        y = H - 1 - py + 0.5,
        z1 = zb[i];
      // (Lumps first, grain second and slight: grain alone is sandpaper.)
      let h = (noise3(x / (12 * u), y / (12 * u), z1 / (12 * u), seed + bi) - 0.5) * 4.2 * u + (noise3(x / (5 * u), y / (5 * u), z1 / (5 * u), seed + 7) - 0.5) * 1.5 * u + (noise3(x / (2.2 * u), y / (2.2 * u), z1 / (2.2 * u), seed + 13) - 0.5) * 0.35 * u;
      // (Chips: a small dent here and there, its wall toward the light in shade.)
      const cx = Math.floor(x / (13 * u)),
        cy = Math.floor(y / (13 * u)),
        qx = (cx + 0.25 + 0.5 * h3(cx, cy, bi, seed + 21)) * 13 * u,
        qy = (cy + 0.25 + 0.5 * h3(cx, cy, bi, seed + 22)) * 13 * u,
        qr = (1.2 + 1.8 * h3(cx, cy, bi, seed + 23)) * u,
        qd = Math.hypot(x - qx, (y - qy) * 1.4);
      if (h3(cx, cy, bi, seed + 24) < 0.3 && qd < qr) h -= 1.6 * u * (1 - qd / qr);
      if (b.bed) {
        // Bedding: grooves along the beds. Beds are of unequal thickness (each groove sits off
        // its even place, and some are missing altogether), a groove is deeper or shallower than
        // the next, and each breaks off in places. Evenly spaced, they are ruled lines.
        const sb = (x * b.bed[0] + y * b.bed[1] + (noise3(x / (20 * u), y / (20 * u), 0, seed + 3) - 0.5) * 6 * u) / b.bed[2],
          kb = Math.round(sb),
          at = kb + (h3(kb, bi, 0, seed + 31) - 0.5) * 0.8;
        if (Math.abs(sb - at) < (0.8 * u) / b.bed[2] + 0.012 && h3(kb, bi, 1, seed + 32) > 0.38 && noise3(x / (14 * u), kb * 3.3, bi, seed + 5) > 0.3) h -= (0.9 + 1.5 * h3(kb, bi, 2, seed + 33)) * u;
      }
      hh[i] = h;
    }
  const tone = new Uint8Array(N),
    up = new Uint8Array(N);
  let top = 0;
  for (let py = 0; py < H; py++)
    for (let px = 0; px < W; px++) {
      const i = py * W + px;
      if (id[i] < 0) continue;
      const y = H - 1 - py + 0.5;
      top = Math.max(top, y + 0.5);
      const me = id[i],
        hr = px + 1 < W && id[i + 1] === me ? hh[i + 1] : hh[i],
        hl = px > 0 && id[i - 1] === me ? hh[i - 1] : hh[i],
        hu = py > 0 && id[i - W] === me ? hh[i - W] : hh[i],
        hd = py + 1 < H && id[i + W] === me ? hh[i + W] : hh[i],
        ax = nx[i] - (hr - hl) * 0.425,
        ay = ny[i] - (hu - hd) * 0.425, // y up
        al = Math.hypot(ax, ay, nz[i]) || 1,
        n1 = ay / al,
        l = (ax * LIGHT[0] + ay * LIGHT[1] + nz[i] * LIGHT[2]) / al;
      // In the light, or turned from it with light thrown back from the ground and sky.
      let lum = l > 0 ? 0.24 + 0.78 * Math.pow(l, 1.05) : 0.24 + 0.1 * l + 0.07 * Math.max(0, n1);
      // (Each face a shade its own: stone is not one colour through.)
      lum += (h3(id[i] * 7.1, Math.round(nx[i] * 9), Math.round(ny[i] * 9), seed) - 0.5) * 0.07;
      // Cast shade: toward the light, is something nearer in the way?
      let shaded = false;
      for (let k = 1; k <= 8 && !shaded; k++) {
        const sx = Math.round(px + LIGHT[0] * k * 1.7 * u),
          sy = Math.round(py - LIGHT[1] * k * 1.7 * u);
        if (sx < 0 || sy < 0 || sx >= W || sy >= H) break;
        const j = sy * W + sx;
        if (id[j] >= 0 && id[j] !== id[i] && zb[j] > zb[i] + LIGHT[2] * k * 1.7 * u + 1.2 * u) shaded = true;
      }
      if (shaded) lum = Math.min(lum, 0.3) - 0.06;
      // Where a nearer block stands right against this one: a dark seam.
      let seam = false;
      for (let q = 0; q < 4; q++) {
        const j = q === 0 ? i - 1 : q === 1 ? i + 1 : q === 2 ? i - W : i + W;
        if (j >= 0 && j < N && id[j] >= 0 && id[j] !== me && zb[j] > zb[i] + 1.5 * u) seam = true;
      }
      if (seam) lum -= 0.16;
      // The ground: damp and dark where the stone meets it.
      // (Measured from the foot, plus a fixed offset: the picture's width must not move it.)
      lum -= 0.14 * clamp(1 - y / ((2.5 + 3 * noise3((px - ox + phase) / (5 * u), 0, 0, seed + 11)) * u));
      tone[i] = clamp(Math.round(1 + lum * 5.3), seam || shaded ? 1 : 2, 6);
      up[i] = Math.round(Math.max(0, n1) * 255);
    }
  return { tone, up, id, top };
}

/** Cracks: a few dark lines wandering down a block from high on it, each its own length, one
 * sometimes forking; the edge below each catches the light. */
function cracks(tone: Uint8Array, id: Int16Array, W: number, H: number, R: () => number, u: number, n: number) {
  const cells: number[] = [];
  for (let i = 0; i < tone.length; i++) if (tone[i] >= 3 && Math.floor(i / W) < H * 0.6) cells.push(i);
  const run = (i0: number, len: number, fork: boolean) => {
    let i = i0,
      dx = R() < 0.5 ? -1 : 1;
    const who = id[i0];
    for (let s = 0; s < len; s++) {
      if (i < 0 || i >= tone.length || id[i] !== who) break;
      for (let w = 0; w < Math.max(1, Math.round(u)); w++) {
        if (id[i + w] !== who) continue;
        tone[i + w] = Math.max(1, Math.min(tone[i + w] - 2, 2));
        const lip = i + w + W + (dx > 0 ? 1 : -1);
        if (lip < tone.length && id[lip] === who && tone[lip] >= 3) tone[lip] = Math.min(6, tone[lip] + 1);
      }
      if (fork && s === Math.floor(len * 0.4)) run(i + W - dx, Math.round(len * 0.4), false);
      if (R() < 0.14) dx = -dx;
      i += W + (R() < 0.42 ? dx : 0);
    }
  };
  for (let k = 0; k < n && cells.length; k++) run(cells[Math.floor(R() * cells.length)], Math.round((14 + R() * 30) * u), R() < 0.5);
}

type Kind = "stone" | "boulder" | "slab" | "rubble" | "erratic" | "outcrop";
/** The blocks of a rock H px tall, about its foot (x right, y up, z toward the viewer). */
function build(kind: Kind, H: number, R: () => number): { blocks: Block[]; wide: number; cracks: number } {
  const blocks: Block[] = [],
    one = (x: number, y: number, z: number, r: V3, faces: number, o: { top?: number; bed?: [number, number, number]; side?: number; ramp?: number; fit?: boolean } = {}) => void blocks.push(block(R, [x, y, z], r, faces, PROPOSED.rockFit ? { ...o, fit: true } : o)),
    // (A small stone at the foot, half in the ground.)
    foot = (x: number, s: number) => one(x, s * 0.35, H * 0.3 + s, [s, s * (0.7 + 0.2 * R()), s * 0.8], 9);
  if (kind === "stone" || kind === "boulder") {
    const round = kind === "boulder",
      rx = H * (round ? 0.7 + 0.25 * R() : 0.85 + 0.3 * R());
    one(0, H * 0.42, 0, [rx, H * 0.58, H * 0.7], round ? 24 : 17, R() < 0.3 ? { top: (R() - 0.5) * 0.4 } : {});
    // (Part of it broken away and lying against it, or a second stone beside it.)
    if (R() < 0.7) {
      const sd = R() < 0.5 ? -1 : 1,
        s = rx * (0.32 + 0.2 * R());
      one(sd * rx * (0.72 + 0.2 * R()), s * 0.5, H * 0.25, [s, s * (0.75 + 0.3 * R()), s * 0.85], 11);
    }
    if (R() < 0.5) foot((R() < 0.5 ? -1 : 1) * rx * (0.9 + 0.3 * R()), H * (0.08 + 0.06 * R()));
    return { blocks, wide: rx * 1.5, cracks: 1 + Math.floor(R() * 2) };
  }
  if (kind === "slab") {
    const rx = H * (1.5 + 0.6 * R()),
      tilt = (R() - 0.5) * 0.22,
      bed: [number, number, number] = [-tilt, 1, H * (0.2 + 0.08 * R())];
    one(0, H * 0.5, 0, [rx, H * 0.72, H * 0.9], 9, { top: tilt, bed });
    // (A piece of it broken off an end, tipped; a thinner bed showing under the other end.)
    const sd = R() < 0.5 ? -1 : 1,
      s = rx * (0.24 + 0.1 * R());
    one(sd * rx * (0.9 + 0.12 * R()), H * 0.28, H * 0.2, [s, H * 0.42, s * 0.8], 8, { top: -sd * (0.3 + 0.3 * R()), bed: [sd * 0.4, 1, bed[2]] });
    if (R() < 0.6) one(-sd * rx * (0.8 + 0.2 * R()), H * 0.16, H * 0.5, [rx * 0.3, H * 0.26, H * 0.5], 8, { top: tilt, bed });
    if (R() < 0.6) foot((R() - 0.5) * rx, H * (0.1 + 0.06 * R()));
    return { blocks, wide: rx * 1.45, cracks: 1 + Math.floor(R() * 2) };
  }
  if (kind === "rubble") {
    const nb = 3 + Math.floor(R() * 2),
      span = H * (0.9 + 0.35 * R()),
      xs: number[] = [],
      // (Which way the heap is highest: not always the same side.)
      hi = Math.floor(R() * (nb - 1));
    for (let k = 0; k < nb; k++) {
      const x = ((k + 0.5) / nb - 0.5) * 2 * span + (R() - 0.5) * H * 0.15,
        s = H * (0.28 + 0.16 * R());
      xs.push(x);
      one(x, s * 0.5, (k % 2 ? 0.12 : -0.2) * H, [s, s * (0.75 + 0.35 * R()), s * 0.85], 9 + Math.floor(R() * 4), R() < 0.4 ? { top: (R() - 0.5) * 0.7 } : {});
    }
    const s = H * (0.25 + 0.1 * R());
    one((xs[hi] + xs[hi + 1]) / 2 + (R() - 0.5) * H * 0.12, H * 0.94 - s * 0.85, 0.05 * H, [s, s * (0.8 + 0.25 * R()), s * 0.85], 10, { top: (R() - 0.5) * 0.6 });
    if (nb > 3 && R() < 0.7) one((xs[(hi + 2) % (nb - 1)] + xs[((hi + 2) % (nb - 1)) + 1]) / 2, H * 0.5, 0.15 * H, [H * 0.2, H * 0.17, H * 0.18], 9);
    for (let k = 0, n = 2 + Math.floor(R() * 3); k < n; k++) foot((R() < 0.5 ? -1 : 1) * span * (0.45 + 0.8 * R()), H * (0.08 + 0.08 * R()));
    return { blocks, wide: span * 1.75, cracks: 2 };
  }
  if (kind === "erratic") {
    const rx = H * (0.4 + 0.12 * R()),
      lean = (R() - 0.5) * 0.14 * H;
    one(lean, H * 0.46, 0, [rx, H * 0.6, rx * 0.95], 20, R() < 0.4 ? { top: (R() - 0.5) * 0.5 } : {});
    // (A shoulder low on one side, as if it had split; stones at its foot.)
    const sd = R() < 0.5 ? -1 : 1,
      s = rx * (0.5 + 0.2 * R());
    one(sd * rx * (0.75 + 0.15 * R()), s * 0.7, rx * 0.35, [s, s * (1.0 + 0.3 * R()), s * 0.8], 12);
    foot(-sd * rx * (0.95 + 0.3 * R()), rx * (0.2 + 0.14 * R()));
    if (R() < 0.5) foot(sd * rx * (1.3 + 0.3 * R()), rx * (0.15 + 0.1 * R()));
    return { blocks, wide: rx * 2.2, cracks: 2 };
  }
  // An outcrop: beds of rock standing out of the ground, all dipping one way, stepping up to the
  // tallest; broken pieces at their feet.
  const n = 3 + Math.floor(R() * 3),
    dip = (R() < 0.5 ? -1 : 1) * (0.25 + 0.35 * R()),
    peak = dip > 0 ? n - 1 - Math.floor(R() * 2) : Math.floor(R() * 2),
    pitch = H * (0.36 + 0.07 * R());
  for (let k = 0; k < n; k++) {
    const far = Math.abs(k - peak) / Math.max(1, n - 1),
      tall = H * (1 - 0.62 * far - (k === peak ? 0 : 0.1 * R())),
      x = (k - (n - 1) / 2) * pitch + (R() - 0.5) * H * 0.07;
    one(x, tall * 0.5, (k % 2 ? 0.12 : -0.12) * H, [pitch * (0.62 + 0.22 * R()), tall * 0.7, H * (0.4 + 0.15 * R())], 8, { top: dip, bed: [-dip, 1, H * (0.1 + 0.05 * R())], fit: true });
  }
  for (let k = 0, m = 2 + Math.floor(R() * 3); k < m; k++) foot((R() - 0.5) * 2 * pitch * (n / 2 + 0.35), H * (0.07 + 0.07 * R()));
  return { blocks, wide: pitch * (n / 2 + 0.9), cracks: 3 + Math.floor(R() * 2) };
}

/** A rock of a kind, H px tall. */
export function rockOf(kind: Kind, H: number, seed: number, o: { color?: string } = {}): Img {
  const R = rng(seed * 83 + kind.length * 7 + 5),
    u = H / 128,
    made = build(kind, H, R);
  // Stand the full height: scaled about its foot until its top is at the picture's top.
  const k = clamp((H - 1) / Math.max(1, topOf(made.blocks, H)), 0.75, 1.3);
  for (const b of made.blocks) {
    for (const p of b.planes) p.d *= k;
    b.box = [b.box[0] * k, b.box[1] * k, 0, b.box[3] * k];
  }
  // The picture as wide as the blocks reach, once scaled, and a little over for their wandering
  // edges. (Sized from a guess, it cut wide rocks off along its side: a straight wall and a square
  // corner where the stone should have run on.)
  const reach = Math.max(...made.blocks.map((b) => Math.max(-b.box[0], b.box[1]))),
    W = 2 * Math.ceil(reach + 5 * u) + 8,
    ox = Math.floor(W / 2),
    P = paint(made.blocks, W, H, ox, seed, u, Math.ceil(made.wide * 1.3 + 6 * u) + 4);
  cracks(P.tone, P.id, W, H, R, u, made.cracks);
  const ramp = rampHex(o.color ?? "#8c7e70"),
    ramps = { [M.ROCK]: ramp };
  useRamps(ramps);
  let x0 = W,
    x1 = -1,
    y0 = H;
  for (let i = 0; i < W * H; i++)
    if (P.tone[i]) {
      const x = i % W,
        y = (i - x) / W;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
    }
  if (x1 < 0) return { w: 1, h: 1, ax: 0, ay: 1, data: new Uint8ClampedArray(4) };
  const w = x1 - x0 + 1,
    h = H - y0,
    data = new Uint8ClampedArray(w * h * 4),
    index = isIndexMode();
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y + y0) * W + x + x0,
        q = (y * w + x) * 4;
      if (!P.tone[i]) continue;
      if (index) (data[q] = M.ROCK * 8 + P.tone[i]), (data[q + 1] = P.up[i]), (data[q + 3] = 255);
      else data.set([ramp[P.tone[i] - 1][0] * 255, ramp[P.tone[i] - 1][1] * 255, ramp[P.tone[i] - 1][2] * 255, 255], q);
    }
  return { w, h, ax: ox - x0, ay: h, data };
}

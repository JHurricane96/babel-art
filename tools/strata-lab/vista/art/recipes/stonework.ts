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
  joints?: Joint[];
  hasTop?: boolean; // its first face is a flat top
  c: V3; // its middle and radii
  r: V3;
  group?: number; // blocks of one group are one stone: no dark line is drawn where they join
}
/** A break through a block: a flat cut in space, so its line bends over the faces as a real one
 * does. The stone stands a little proud on one side of it. */
interface Joint {
  n: V3;
  d: number;
  step: number;
}
/** How the second painter works a rock (see `paint`). The first painter is kept, bit for bit, for
 * the kinds approved as it drew them. */
interface Style {
  worn: number; // how far from a join between faces the surface turns, design px
  round: number; // how far its faces are bowed, 0 flat .. 1 a ball: a big flat face is a panel
  step: number; // how far one bed stands in or out from the next, design px
  rough: number; // how rough its faces are, 1 = ordinary
  speck?: number; // crystals: single pixels a tone down or up, scattered (granite)
  pits?: number; // how often a face is pitted, 0..1 (default 0.2; limestone: more)
  facet?: number; // how far one face's tone stands from the next (default 0.07; sharp dark stone: more)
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
function block(R: () => number, c: V3, r: V3, faces: number, o: { top?: number; bed?: [number, number, number]; side?: number; ramp?: number; fit?: boolean; joints?: number; group?: number; prism?: number; under?: number } = {}): Block {
  const planes: Plane[] = [],
    add = (n: V3, k: number) => planes.push({ n, d: Math.hypot(n[0] * r[0], n[1] * r[1], n[2] * r[2]) * k + n[0] * c[0] + n[1] * c[1] + n[2] * c[2] });
  if (o.top !== undefined) add(norm([o.top, 1, 0.12]), 0.74);
  // (`prism`: a column of that many upright sides, as basalt cools. `under`: an underside that far
  // below its middle, in radii: without one a block runs down to the ground, and cannot overhang.)
  if (o.prism) {
    const t0 = R() * Math.PI;
    for (let k = 0; k < o.prism; k++) add(norm([Math.cos(t0 + (k / o.prism) * Math.PI * 2), 0.012, Math.sin(t0 + (k / o.prism) * Math.PI * 2)]), 0.95);
  }
  if (o.under !== undefined) add(norm([0, -1, 0.22]), o.under);
  for (let k = 0; k < (o.prism ? 0 : faces); k++) {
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
  const b: Block = { planes, bed: o.bed, hasTop: o.top !== undefined, c: [c[0], c[1], c[2]], r: [r[0], r[1], r[2]], group: o.group, box: [c[0] - r[0] * 1.2, c[0] + r[0] * 1.2, 0, c[1] + r[1] * 1.2] };
  // Breaks through it, each a cut in space through somewhere near its middle.
  for (let k = 0; k < (o.joints ?? 0); k++) {
    const t = R() * Math.PI * 2,
      n = norm([Math.cos(t), (R() - 0.5) * 0.9, Math.sin(t) * 0.6]),
      at: V3 = [c[0] + (R() - 0.5) * r[0] * 1.1, c[1] + (R() - 0.3) * r[1] * 0.7, c[2] + r[2] * 0.6];
    (b.joints ??= []).push({ n, d: n[0] * at[0] + n[1] * at[1] + n[2] * at[2], step: (R() - 0.5) * 1.6 });
  }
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

/** Which bed of a bedded block the place (x, y) is in, and how far it is from the nearest parting
 * between beds (in beds; left in `bedD`, with the parting's number in `bedK`). Beds are of unequal
 * thickness: each parting sits off its even place. */
let bedD = 0,
  bedK = 0;
function bedOf(bed: [number, number, number], bi: number, x: number, y: number, seed: number, u: number) {
  const sb = (x * bed[0] + y * bed[1] + (noise3(x / (20 * u), y / (20 * u), 0, seed + 3) - 0.5) * 6 * u) / bed[2];
  bedK = Math.round(sb);
  bedD = sb - (bedK + (h3(bedK, bi, 0, seed + 31) - 0.5) * 0.8);
  return bedD > 0 ? bedK : bedK - 1;
}

/** Paint the blocks into a picture W x H with the foot at column ox on the bottom row. */
function paint(blocks: Block[], W: number, H: number, ox: number, seed: number, u: number, phase: number, st?: Style) {
  const N = W * H,
    face = new Int16Array(st ? N : 0),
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
    // (How far past its box a block may be painted: as far as its edges wander.)
    const m = (st ? 9 : 3) * u,
      pxa = Math.max(0, Math.floor(b.box[0] - m + ox)),
      pxb = Math.min(W - 1, Math.ceil(b.box[1] + m + ox)),
      pya = Math.max(0, Math.floor(H - 1 - b.box[3] - m));
    for (let py = pya; py < H; py++) {
      const y = H - 1 - py + 0.5;
      for (let px = pxa; px <= pxb; px++) {
        const x = px - ox + 0.5,
          i0 = py * W + px;
        if (wx[i0] !== wx[i0]) {
          (wx[i0] = (noise3(x / (6 * u), y / (6 * u), 0, seed) - 0.5) * 3 * u), (wy[i0] = (noise3(x / (6 * u), y / (6 * u), 9, seed) - 0.5) * 3 * u);
          // (And a slower wander over that, so a long edge bows and is not ruled.)
          if (st) (wx[i0] += (noise3(x / (27 * u), y / (27 * u), 4, seed) - 0.5) * 6 * u), (wy[i0] += (noise3(x / (27 * u), y / (27 * u), 14, seed) - 0.5) * 6 * u);
        }
        let xw = x + wx[i0],
          yw = y + wy[i0];
        // Beds stand in or out from one another: each is looked up a little along the bedding, so
        // the outline steps where a parting meets it and a bed has a thickness.
        if (st && b.bed) {
          const sh = (h3(bedOf(b.bed, bi, x, y, seed, u), bi, 6, seed + 41) - 0.5) * st.step * u * Math.min(1, (b.r[1] / (0.7 * H)) ** 2);
          (xw += b.bed[1] * sh), (yw -= b.bed[0] * sh);
        }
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
        const w = p2 < 0 ? 0 : clamp(1 - (z2 - z1) / ((st ? st.worn : 2.0) * u)) * 0.5,
          a = b.planes[p1].n,
          c = p2 < 0 ? a : b.planes[p2].n,
          m0 = a[0] + (c[0] - a[0]) * w,
          m1 = a[1] + (c[1] - a[1]) * w,
          m2 = a[2] + (c[2] - a[2]) * w,
          ml = Math.hypot(m0, m1, m2) || 1;
        zb[i] = z1;
        id[i] = bi;
        if (st) face[i] = p1;
        nx[i] = m0 / ml;
        ny[i] = m1 / ml;
        nz[i] = m2 / ml;
        if (st && st.round) {
          // (Bowed: the face turns a little toward the way out from the block's middle.)
          const e0 = (xw - b.c[0]) / (b.r[0] * b.r[0]),
            e1 = (yw - b.c[1]) / (b.r[1] * b.r[1]),
            e2 = (z1 - b.c[2]) / (b.r[2] * b.r[2]),
            el = (Math.hypot(e0, e1, e2) || 1) / st.round,
            q0 = nx[i] * (1 - st.round) + e0 / el,
            q1 = ny[i] * (1 - st.round) + e1 / el,
            q2 = nz[i] * (1 - st.round) + e2 / el,
            ql = Math.hypot(q0, q1, q2) || 1;
          (nx[i] = q0 / ql), (ny[i] = q1 / ql), (nz[i] = q2 / ql);
        }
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
      if (st) {
        hh[i] = relief2(b, bi, face[i], x, y, z1, seed, u, st);
        continue;
      }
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
    up = new Uint8Array(N),
    grp = blocks.map((b, k) => b.group ?? k);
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
      if (st) {
        // The face keeps its own tone: its roughness turns the light a little either way but
        // never puts lit spots on a face in shade (that is camouflage, not stone). A face in
        // shade is lighter toward the ground, where light comes back up off it.
        const l0 = nx[i] * LIGHT[0] + ny[i] * LIGHT[1] + nz[i] * LIGHT[2],
          le = l0 + clamp(l - l0, -0.5, 0.17);
        lum = le > 0 ? 0.28 + 0.74 * Math.pow(le, 1.05) : 0.28 + 0.12 * le + 0.05 * Math.max(0, n1);
        if (l0 <= 0.12) lum += 0.1 * clamp(1 - y / (0.6 * H)) * clamp(1 - l0 / 0.12);
      }
      // (Each face a shade its own: stone is not one colour through.)
      lum += (h3(id[i] * 7.1, Math.round(nx[i] * 9), Math.round(ny[i] * 9), seed) - 0.5) * (st?.facet ?? 0.07);
      if (st?.speck) {
        // (In drifts, thick here and thin there, as crystals lie in the rock: the same count
        // everywhere is salt and pepper shaken over it.)
        const sp = h3(px - ox, py, 3, seed + 77),
          dr = clamp(noise3((px - ox) / (9 * u), py / (6 * u), 5, seed + 78) * 2.2 - 0.55);
        if (sp < 0.015 + 0.11 * dr) lum -= st.speck;
        else if (sp > 0.985 - 0.07 * dr) lum += st.speck * 0.7;
      }
      // Cast shade: toward the light, is something nearer in the way?
      let shaded = false;
      for (let k = 1; k <= 8 && !shaded; k++) {
        const sx = Math.round(px + LIGHT[0] * k * 1.7 * u),
          sy = Math.round(py - LIGHT[1] * k * 1.7 * u);
        if (sx < 0 || sy < 0 || sx >= W || sy >= H) break;
        const j = sy * W + sx;
        if (id[j] >= 0 && id[j] !== id[i] && zb[j] > zb[i] + LIGHT[2] * k * 1.7 * u + 1.2 * u) shaded = true;
        // (One stone's own shoulder casts none: the turn of its surface is shade enough, and a
        // dark gap behind a shoulder is a doorway.)
        if (shaded && st && grp[id[j]] === grp[me]) shaded = false;
      }
      // (Second painter: cast shade is a tone under the shade of a face turned away, no more. Laid
      // in at the darkest tone it was a flat cold panel with a hard edge.)
      if (shaded) lum = st ? Math.min(lum, 0.33) - 0.03 : Math.min(lum, 0.3) - 0.06;
      // Close under a nearer block the light is shut out: darker the more of them stand round.
      if (st) {
        let shut = 0;
        for (let q = 0; q < 8; q++) {
          const r = Math.max(2, Math.round((q < 4 ? 2.2 : 4) * u)),
            j = i + (q % 4 === 0 ? -r : q % 4 === 1 ? r : q % 4 === 2 ? -r * W : r * W),
            jx = px + (q % 4 === 0 ? -r : q % 4 === 1 ? r : 0);
          if (j >= 0 && j < N && jx >= 0 && jx < W && id[j] >= 0 && grp[id[j]] !== grp[me] && zb[j] > zb[i] + 1.5 * u) shut++;
        }
        lum -= 0.04 * shut;
      }
      // Where a nearer block stands right against this one: a dark seam.
      let seam = false;
      for (let q = 0; q < 4; q++) {
        const j = q === 0 ? i - 1 : q === 1 ? i + 1 : q === 2 ? i - W : i + W;
        if (j >= 0 && j < N && id[j] >= 0 && id[j] !== me && zb[j] > zb[i] + 1.5 * u && (!st || grp[id[j]] !== grp[me])) seam = true;
      }
      if (seam) lum -= 0.16;
      // The ground: damp and dark where the stone meets it.
      // (Measured from the foot, plus a fixed offset: the picture's width must not move it.)
      lum -= 0.14 * clamp(1 - y / ((2.5 + 3 * noise3((px - ox + phase) / (5 * u), 0, 0, seed + 11)) * u));
      tone[i] = clamp(Math.round(1 + lum * 5.3), seam || (shaded && !st) ? 1 : 2, 6);
      up[i] = Math.round(Math.max(0, n1) * 255);
    }
  return { tone, up, id, top };
}

/** The second painter's roughness, at a place on a block's face.
 *
 * The first painter put one mottle on every face (lumps a few pixels across, all as strong as one
 * another), and every reviewer read it as a print laid over the rock. Here a face is quiet: a slow
 * swell that shifts its tone across its breadth, lumps that are faint on most faces and stronger
 * on a few (each face its own), and the marks that say stone: chips, partings between beds as
 * steps with a lit or shaded riser, and breaks that run through the block. */
function relief2(b: Block, bi: number, f: number, x: number, y: number, z1: number, seed: number, u: number, st: Style) {
  const top = b.hasTop && f === 0,
    rough = st.rough * (top ? 0.35 : 0.4 + 0.85 * h3(bi, f, 0, seed + 51));
  let h =
    (noise3(x / (30 * u), y / (30 * u), z1 / (30 * u), seed + bi + 40) - 0.5) * 5 * u +
    (noise3(x / (12 * u), y / (12 * u), z1 / (12 * u), seed + bi) - 0.5) * 2.6 * u * rough +
    (noise3(x / (5 * u), y / (5 * u), z1 / (5 * u), seed + 7) - 0.5) * 1.1 * u * rough +
    (noise3(x / (2.2 * u), y / (2.2 * u), z1 / (2.2 * u), seed + 13) - 0.5) * 0.3 * u;
  // (Chips: a small dent here and there, its wall toward the light in shade.)
  const cx = Math.floor(x / (15 * u)),
    cy = Math.floor(y / (15 * u)),
    qx = (cx + 0.25 + 0.5 * h3(cx, cy, bi, seed + 21)) * 15 * u,
    qy = (cy + 0.25 + 0.5 * h3(cx, cy, bi, seed + 22)) * 15 * u,
    qr = (1.4 + 2.2 * h3(cx, cy, bi, seed + 23)) * u,
    qd = Math.hypot(x - qx, (y - qy) * 1.4);
  if (h3(cx, cy, bi, seed + 24) < (st.pits ?? 0.2) && qd < qr) h -= 1.7 * u * (1 - qd / qr);
  if (b.bed) {
    // Beds: each stands a little in or out from the next (a step at the parting, lit or in
    // shade as it faces), and at some partings there is a groove besides, broken along its run.
    const j = bedOf(b.bed, bi, x, y, seed, u),
      d = bedD,
      kb = bedK,
      wide = (1.3 * u) / b.bed[2],
      e0 = (h3(kb - 1, bi, 5, seed + 34) - 0.5) * 3.2 * u,
      e1 = (h3(kb, bi, 5, seed + 34) - 0.5) * 3.2 * u,
      t = clamp((d / wide + 1) / 2);
    h += Math.abs(d) < wide ? e0 + (e1 - e0) * t * t * (3 - 2 * t) : j === kb ? e1 : e0;
    if (Math.abs(d) < Math.max(0.6 * u, 0.55) / b.bed[2] + 0.008 && h3(kb, bi, 1, seed + 32) > 0.45 && noise3(x / (14 * u), kb * 3.3, bi, seed + 5) > 0.34) h -= (0.6 + 1.0 * h3(kb, bi, 2, seed + 33)) * u;
  }
  if (b.joints)
    for (let q = 0; q < b.joints.length; q++) {
      // (It wanders as it goes: a ruled line is a saw cut.)
      const J = b.joints[q],
        d = J.n[0] * x + J.n[1] * y + J.n[2] * z1 - J.d + (noise3(x / (11 * u), y / (11 * u), q * 3.1 + bi, seed + 62) - 0.5) * 7 * u + (noise3(x / (4 * u), y / (4 * u), q * 3.1 + bi, seed + 63) - 0.5) * 2 * u;
      if (d > 0) h += J.step * u;
      // (Open along part of its run only: a break that crosses the whole block cuts it in two.)
      // (Not deep: at 1.6 its shaded wall fell two and three tones under a lit face, a black hair
      // on the stone, darker than the breaks that are only a step. The owner's note of 18 Dec.)
      if (Math.abs(d) < Math.max(0.75 * u, 0.6) && noise3(x / (40 * u), y / (40 * u), q * 7.7 + bi, seed + 61) > 0.4) h -= 0.85 * u;
    }
  return h;
}

/** Cracks: a few lines wandering down a block from high on it, each its own length, one sometimes
 * forking; the edge below each catches the light. A crack is a tone or two under the face it
 * crosses and no more. (Laid in at one near-black tone whatever the face, a hairline on a lit
 * face stood three and four tones under the stone round it, darker than any break or seam on the
 * rock: the owner's note of 18 Dec.) */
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
        tone[i + w] = Math.min(tone[i + w], Math.max(2, tone[i + w] - (tone[i + w] >= 5 ? 2 : 1)));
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
function build(kind: Kind, H: number, R: () => number, v2: boolean): { blocks: Block[]; wide: number; cracks: number } {
  type Opt = { top?: number; bed?: [number, number, number]; side?: number; ramp?: number; fit?: boolean; joints?: number; group?: number };
  const blocks: Block[] = [],
    one = (x: number, y: number, z: number, r: V3, faces: number, o: Opt = {}) => void blocks.push(block(R, [x, y, z], r, faces, v2 || PROPOSED.rockFit ? { ...o, fit: true } : o)),
    // (Second painter: stones lying at the foot, most of each in the ground, its sides sloping.)
    // (And pebbles along the base, so it is not one ruled line.)
    pebbles = (span: number, n: number) => {
      for (let k = 0; k < n; k++) scree((R() - 0.5) * 2 * span, H * (0.025 + 0.035 * R()));
    },
    scree = (x: number, s: number) => one(x, s * 0.12, H * 1.1 + s, [s * (1 + 0.5 * R()), s * (0.6 + 0.3 * R()), s * 0.8], 8 + Math.floor(R() * 4), { side: 0.8, top: (R() - 0.5) * 0.8 }),
    // (A small stone at the foot, half in the ground.)
    foot = (x: number, s: number) => one(x, s * 0.35, H * 0.3 + s, [s, s * (0.7 + 0.2 * R()), s * 0.8], 9);
  if (v2 && (kind === "stone" || kind === "boulder")) {
    const round = kind === "boulder",
      habit = R(),
      sd = R() < 0.5 ? -1 : 1;
    let rx = H * (round ? 0.62 + 0.2 * R() : 0.8 + 0.3 * R());
    if (round) {
      // A boulder: one worn mass, with a shoulder or two swelling out of it (smaller forms on the
      // big one), so its face is not one blank dome.
      one(0, H * 0.42, 0, [rx, H * 0.58, H * 0.7], 22, { side: 0.7, joints: R() < 0.6 ? 1 : 0 });
      const n = 1 + Math.floor(R() * 2);
      for (let k = 0; k < n; k++) {
        const s = rx * (0.42 + 0.2 * R()),
          a = k === 0 ? sd : -sd;
        one(a * rx * (0.5 + 0.3 * R()), s * (0.4 + 0.35 * R()), H * 0.26 + R() * H * 0.1, [s * (1.1 + 0.3 * R()), s * (0.65 + 0.25 * R()), s * 0.9], 14, { side: 0.8, group: 0 });
      }
    } else if (habit < 0.4) {
      // A stone as it broke: a block with a sloping top.
      one(0, H * 0.42, 0, [rx, H * 0.58, H * 0.7], 12 + Math.floor(R() * 6), { top: (R() - 0.5) * 0.7, side: 0.55 + 0.3 * R(), joints: 1 });
    } else if (habit < 0.7) {
      // Split in two: the halves lean apart, a dark gap between.
      rx *= 0.62;
      const gap = rx * (0.5 + 0.1 * R());
      one(-gap, H * 0.42, sd * H * 0.06, [rx, H * 0.58, H * 0.6], 13, { side: 0.5, top: 0.25 + 0.2 * R() });
      one(gap * (1 + 0.2 * R()), H * (0.3 + 0.08 * R()), -sd * H * 0.06, [rx * (0.8 + 0.2 * R()), H * (0.42 + 0.1 * R()), H * 0.55], 13, { side: 0.5, top: -0.2 - 0.25 * R() });
      rx /= 0.62;
    } else {
      // Low and long, one end higher: a wedge.
      rx *= 1.15;
      one(0, H * 0.4, 0, [rx, H * 0.6, H * 0.7], 15, { top: sd * (0.3 + 0.25 * R()), side: 0.8, joints: 1 });
      const s = rx * (0.26 + 0.1 * R());
      one(sd * rx * (0.75 + 0.2 * R()), s * 0.35, H * 0.3, [s * 1.2, s * (0.6 + 0.25 * R()), s * 0.9], 8, { side: 0.6, top: -sd * (0.2 + 0.5 * R()) });
    }
    // Stones fallen from it, lying at its foot.
    for (let k = 0, n = 1 + Math.floor(R() * 3); k < n; k++) scree((R() < 0.5 ? -1 : 1) * rx * (0.8 + 0.4 * R()), H * (0.035 + 0.05 * R()));
    pebbles(rx * 1.05, 2 + Math.floor(R() * 3));
    return { blocks, wide: rx * 1.5, cracks: 0 };
  }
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
  if (v2 && kind === "slab") {
    // A slab: thick beds lying nearly flat, the upper ones broken back from the lower so the end
    // steps down; a piece fallen off an end.
    const rx = H * (1.45 + 0.6 * R()),
      tilt = (R() - 0.5) * 0.24,
      sd = R() < 0.5 ? -1 : 1,
      bed: [number, number, number] = [-tilt, 1, H * (0.17 + 0.09 * R())];
    one(0, H * 0.5, 0, [rx, H * 0.72, H * 0.9], 9, { top: tilt, bed, side: 0.45, joints: 1 });
    // (The lower bed, running on past the end of the upper ones.)
    one(-sd * rx * (0.55 + 0.25 * R()), H * 0.14, H * 0.42, [rx * (0.5 + 0.15 * R()), H * (0.24 + 0.1 * R()), H * 0.55], 8, { top: tilt, bed, side: 0.5 });
    const s = rx * (0.2 + 0.1 * R());
    one(sd * rx * (0.92 + 0.12 * R()), H * 0.22, H * 0.25, [s, H * (0.3 + 0.12 * R()), s * 0.8], 8, { top: -sd * (0.35 + 0.3 * R()), bed: [sd * 0.45, 1, bed[2]], side: 0.5 });
    for (let k = 0, n = 1 + Math.floor(R() * 3); k < n; k++) scree((R() < 0.5 ? -1 : 1) * rx * (0.6 + 0.5 * R()), H * (0.04 + 0.06 * R()));
    pebbles(rx * 1.05, 3 + Math.floor(R() * 3));
    return { blocks, wide: rx * 1.45, cracks: 0 };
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
    one(x, tall * 0.5, (k % 2 ? 0.12 : -0.12) * H, [pitch * (0.62 + 0.22 * R()), tall * 0.7, H * (0.4 + 0.15 * R())], 8, { top: dip, bed: [-dip, 1, H * (0.1 + 0.05 * R())], fit: true, joints: v2 ? 1 : 0 });
  }
  for (let k = 0, m = 2 + Math.floor(R() * 3); k < m; k++) (v2 ? scree : foot)((R() - 0.5) * 2 * pitch * (n / 2 + 0.35), H * (v2 ? 0.035 + 0.06 * R() : 0.07 + 0.07 * R()));
  if (v2) pebbles(pitch * (n / 2 + 0.3), 2 + Math.floor(R() * 3));
  return { blocks, wide: pitch * (n / 2 + 0.9), cracks: v2 ? 0 : 3 + Math.floor(R() * 2) };
}

export type Lith = "granite" | "sandstone" | "limestone" | "basalt" | "shale";
/** How each kind of rock is worked, and the colour it is shown in when no place gives one. */
const LITH: Record<Lith, { style: Style; color: string }> = {
  granite: { style: { worn: 7, rough: 0.75, round: 0.55, step: 0, speck: 0.14 }, color: "#a6958e" },
  sandstone: { style: { worn: 5, rough: 0.9, round: 0.2, step: 5 }, color: "#b8956a" },
  limestone: { style: { worn: 3, rough: 0.8, round: 0.1, step: 1.6, pits: 0.45 }, color: "#aca690" },
  basalt: { style: { worn: 1.3, rough: 0.6, round: 0.02, step: 0, facet: 0.16 }, color: "#5b5860" },
  shale: { style: { worn: 1.8, rough: 0.8, round: 0.05, step: 7 }, color: "#6c707c" },
};

/**
 * A rock of a kind of stone: the shape it takes comes from what it is made of.
 *
 *   granite    worn round: core stones, whalebacks, tors of stacked pillows; speckled.
 *   sandstone  blocky and bedded, its edges soft: ledges stepping back, a mushroom rock.
 *   limestone  pale: blocks cut by upright joints and fluted by rain, a pavement of clints.
 *   basalt     dark and sharp: columns of many sides, standing in ranks or fallen.
 *   shale      thin plates: stacked, slipped, upended, a heap of flakes.
 */
function buildLith(kind: Kind, lith: Lith, H: number, R: () => number): { blocks: Block[]; wide: number; cracks: number } {
  type Opt = Parameters<typeof block>[4];
  const blocks: Block[] = [],
    one = (x: number, y: number, z: number, r: V3, faces: number, o: Opt = {}) => void blocks.push(block(R, [x, y, z], r, faces, { ...o, fit: true })),
    sd = R() < 0.5 ? -1 : 1,
    fl = (n: number) => Math.floor(R() * n),
    done = (wide: number) => ({ blocks, wide, cracks: 0 });
  if (lith === "granite") {
    const scree = (x: number, s: number) => one(x, s * 0.2, H * 1.1 + s, [s * (1 + 0.4 * R()), s * (0.7 + 0.25 * R()), s * 0.8], 14, { side: 0.9 }),
      litter = (span: number, n: number) => {
        for (let k = 0; k < n; k++) scree((R() - 0.5) * 2 * span, H * (0.03 + 0.05 * R()));
      };
    if (kind === "stone") {
      // Cobbles: one worn round, another against it.
      const rx = H * (0.7 + 0.25 * R());
      one(0, H * 0.42, 0, [rx, H * 0.58, H * 0.7], 20, { side: 0.85 });
      if (R() < 0.65) {
        const q = rx * (0.4 + 0.2 * R());
        one(sd * rx * (0.85 + 0.2 * R()), q * 0.45, H * 0.25, [q, q * 0.78, q * 0.9], 14, { side: 0.85 });
      }
      litter(rx * 1.1, 2 + fl(3));
      return done(rx * 1.6);
    }
    if (kind === "boulder") {
      // A core stone: one great round mass with a shoulder, a break through it, a smaller
      // boulder beside it.
      const rx = H * (0.64 + 0.18 * R());
      one(0, H * 0.42, 0, [rx, H * 0.58, H * 0.7], 26, { side: 0.8, joints: 1 });
      one(sd * rx * (0.55 + 0.15 * R()), H * 0.26, H * 0.26, [rx * 0.52, H * 0.36, H * 0.45], 16, { side: 0.85, group: 0 });
      if (R() < 0.7) {
        const q = rx * (0.34 + 0.16 * R());
        one(-sd * rx * (0.95 + 0.15 * R()), q * 0.5, H * 0.2, [q, q * 0.8, q * 0.9], 16, { side: 0.85 });
      }
      litter(rx * 1.2, 2 + fl(3));
      return done(rx * 1.7);
    }
    if (kind === "slab") {
      // A whaleback: a low smooth back of bare rock, sheets of it parting along curved breaks.
      const rx = H * (1.5 + 0.5 * R());
      one(0, H * 0.36, 0, [rx, H * 0.66, H * 0.9], 22, { side: 1.0, joints: 2 });
      one(sd * rx * (0.6 + 0.15 * R()), H * 0.16, H * 0.45, [rx * 0.45, H * 0.3, H * 0.5], 14, { side: 1.0, group: 0 });
      if (R() < 0.6) one(-sd * rx * (0.5 + 0.3 * R()), H * 0.12, H * 0.6, [rx * 0.3, H * 0.22, H * 0.4], 12, { side: 1.0, group: 0 });
      litter(rx * 1.05, 3 + fl(3));
      return done(rx * 1.45);
    }
    if (kind === "rubble") {
      // Round boulders heaped, one on the others.
      const nb = 3 + fl(2),
        span = H * (0.9 + 0.3 * R()),
        xs: number[] = [],
        hi = fl(nb - 1);
      for (let k = 0; k < nb; k++) {
        const x = ((k + 0.5) / nb - 0.5) * 2 * span + (R() - 0.5) * H * 0.15,
          q = H * (0.3 + 0.16 * R());
        xs.push(x);
        one(x, q * 0.5, (k % 2 ? 0.12 : -0.2) * H, [q, q * (0.8 + 0.25 * R()), q * 0.85], 18, { side: 0.85 });
      }
      const q = H * (0.27 + 0.1 * R());
      one((xs[hi] + xs[hi + 1]) / 2 + (R() - 0.5) * H * 0.1, H * 0.95 - q * 0.85, 0.05 * H, [q, q * (0.85 + 0.2 * R()), q * 0.85], 18, { side: 0.85 });
      litter(span * 1.2, 3 + fl(3));
      return done(span * 1.75);
    }
    if (kind === "erratic") {
      // A perched boulder: one great round stone, wider than tall, left by the ice on two or
      // three smaller ones, dark under its belly where it does not touch.
      // (Till 18 Dec it was one egg standing on end, and was taken for a haystack.)
      const rx = H * (0.5 + 0.08 * R()),
        ry = H * (0.36 + 0.05 * R()),
        lean = (R() - 0.5) * 0.1 * H,
        // (The stones under it nearly as wide as it is, and it sunk a little between them: with
        // small ones and a deep overhang it was a mushroom.)
        q1 = H * (0.3 + 0.05 * R()),
        q2 = H * (0.24 + 0.05 * R());
      one(-sd * rx * (0.5 + 0.1 * R()), q1 * 0.55, 0.1 * H, [q1 * (1.25 + 0.3 * R()), q1 * 0.8, q1], 16, { side: 0.85 });
      one(sd * rx * (0.56 + 0.12 * R()), q2 * 0.55, 0.14 * H, [q2 * (1.25 + 0.3 * R()), q2 * 0.8, q2], 14, { side: 0.85 });
      one(lean, H - ry * 1.02, 0, [rx * 0.92, ry, rx * 0.8], 26, { side: 0.75, joints: 1, under: 0.9 });
      if (R() < 0.6) {
        const q = H * (0.12 + 0.06 * R());
        one(sd * rx * (1.1 + 0.15 * R()), q * 0.5, 0.2 * H, [q * 1.2, q * 0.8, q], 12, { side: 0.85 });
      }
      litter(rx * 1.3, 2 + fl(3));
      return done(rx * 1.6);
    }
    // A tor: stacks of worn blocks like pillows, the stacks of different heights, a dark crack
    // between each block and the next.
    const ns = 2 + fl(2),
      pitch = H * (0.5 + 0.1 * R()),
      peak = fl(ns);
    for (let k = 0; k < ns; k++) {
      const x = (k - (ns - 1) / 2) * pitch + (R() - 0.5) * H * 0.06,
        tall = H * (k === peak ? 1 : 0.45 + 0.3 * R()),
        n = Math.max(2, Math.round((tall / H) * (3 + R())));
      let y = 0;
      for (let j = 0; j < n; j++) {
        const th = (tall / n) * (j === n - 1 ? 1 : 0.8 + 0.4 * R()),
          w = pitch * (0.62 + 0.2 * R()) * (1 - 0.1 * j);
        one(x + (R() - 0.5) * 0.14 * pitch, y + th * 0.5, (k % 2 ? 0.1 : -0.1) * H - j * 0.02 * H, [w, th * 0.6, H * (0.42 - 0.03 * j)], 16, { side: 0.85, under: j ? 0.8 : undefined });
        y += th * 0.9;
      }
    }
    litter(pitch * (ns / 2 + 0.4), 3 + fl(3));
    return done(pitch * (ns / 2 + 0.9));
  }
  if (lith === "sandstone") {
    const tilt = (R() - 0.5) * 0.2,
      scree = (x: number, s: number) => one(x, s * 0.15, H * 1.1 + s, [s * (1.1 + 0.4 * R()), s * (0.6 + 0.25 * R()), s * 0.8], 7, { side: 0.7, top: (R() - 0.5) * 0.5 }),
      litter = (span: number, n: number) => {
        for (let k = 0; k < n; k++) scree((R() - 0.5) * 2 * span, H * (0.03 + 0.05 * R()));
      },
      // (A fallen block: bedded its own way, as it came to rest.)
      fallen = (x: number, s: number, z: number) => {
        const t = (R() - 0.5) * 1.0;
        one(x, s * 0.45, z, [s, s * (0.7 + 0.2 * R()), s * 0.85], 7, { top: t, bed: [-t, 1, s * (0.34 + 0.1 * R())], side: 0.5 });
      };
    if (kind === "stone") {
      const rx = H * (0.85 + 0.25 * R());
      one(0, H * 0.42, 0, [rx, H * 0.58, H * 0.7], 8, { top: tilt * 1.5, bed: [-tilt * 1.5, 1, H * (0.26 + 0.08 * R())], side: 0.5 });
      if (R() < 0.6) fallen(sd * rx * (0.9 + 0.15 * R()), rx * (0.3 + 0.12 * R()), H * 0.25);
      litter(rx * 1.1, 2 + fl(3));
      return done(rx * 1.6);
    }
    if (kind === "boulder") {
      // A block off a ledge: square, bedded, its corners gone soft.
      const rx = H * (0.7 + 0.2 * R());
      one(0, H * 0.42, 0, [rx, H * 0.58, H * 0.7], 10, { top: tilt * 1.5, bed: [-tilt * 1.5, 1, H * (0.17 + 0.07 * R())], side: 0.42, joints: 1 });
      fallen(sd * rx * (0.95 + 0.15 * R()), rx * (0.36 + 0.14 * R()), H * 0.22);
      litter(rx * 1.2, 2 + fl(3));
      return done(rx * 1.7);
    }
    if (kind === "slab") {
      // A ledge of thin beds, the upper ones broken back from the lower: steps.
      const rx = H * (1.45 + 0.55 * R()),
        bed: [number, number, number] = [-tilt, 1, H * (0.12 + 0.05 * R())];
      one(0, H * 0.5, 0, [rx, H * 0.72, H * 0.9], 8, { top: tilt, bed, side: 0.42, joints: 1 });
      one(-sd * rx * (0.5 + 0.25 * R()), H * 0.2, H * 0.42, [rx * (0.55 + 0.15 * R()), H * 0.32, H * 0.55], 7, { top: tilt, bed, side: 0.45 });
      one(sd * rx * (0.55 + 0.25 * R()), H * 0.09, H * 0.62, [rx * (0.45 + 0.15 * R()), H * 0.16, H * 0.4], 7, { top: tilt, bed, side: 0.5 });
      litter(rx * 1.05, 3 + fl(3));
      return done(rx * 1.45);
    }
    if (kind === "rubble") {
      const nb = 3 + fl(2),
        span = H * (0.95 + 0.3 * R()),
        xs: number[] = [],
        hi = fl(nb - 1);
      for (let k = 0; k < nb; k++) {
        const x = ((k + 0.5) / nb - 0.5) * 2 * span + (R() - 0.5) * H * 0.15;
        xs.push(x);
        fallen(x, H * (0.3 + 0.16 * R()), (k % 2 ? 0.12 : -0.2) * H);
      }
      const q = H * (0.26 + 0.1 * R()),
        t = (R() - 0.5) * 0.8;
      one((xs[hi] + xs[hi + 1]) / 2, H * 0.95 - q * 0.8, 0.05 * H, [q * 1.1, q * 0.8, q * 0.85], 7, { top: t, bed: [-t, 1, q * 0.4], side: 0.5, under: 0.9 });
      litter(span * 1.2, 3 + fl(3));
      return done(span * 1.75);
    }
    if (kind === "erratic") {
      // A mushroom rock: a hard cap bed on a stem the wind has cut in under it.
      const rx = H * (0.46 + 0.1 * R()),
        lean = (R() - 0.5) * 0.1 * H,
        capY = H * (0.56 + 0.08 * R()),
        bed: [number, number, number] = [-tilt, 1, H * (0.1 + 0.04 * R())];
      if (R() < 0.4) {
        one(lean * 0.3, capY * 0.5, -0.04 * H, [rx * (0.5 + 0.12 * R()), capY * 0.75, rx * 0.5], 9, { bed, side: 0.12 });
        one(lean, capY + (H - capY) * 0.42, 0, [rx, (H - capY) * 0.78, rx * 0.8], 9, { top: tilt, bed, side: 0.5, under: 0.62 });
      } else {
        // (More often a pillar: a stack of beds, the harder ones standing proud of the softer.)
        const n = 3 + fl(2);
        let y = 0;
        for (let j = 0; j < n; j++) {
          const th = (H / n) * (0.8 + 0.4 * R()),
            w = rx * (0.62 + 0.3 * R()) * (1 - 0.07 * j);
          one(lean * (j / n) + (R() - 0.5) * 0.08 * rx, y + th * 0.5, -0.02 * j * H, [w, th * 0.72, rx * 0.75], 8, { top: tilt, bed: [-tilt, 1, th * (0.3 + 0.15 * R())], side: 0.16 + 0.2 * R(), under: j ? 0.8 : undefined });
          y += th * 0.93;
        }
      }
      fallen(sd * rx * (1.05 + 0.2 * R()), rx * (0.3 + 0.12 * R()), H * 0.3);
      litter(rx * 1.5, 2 + fl(3));
      return done(rx * 2.2);
    }
    // Ledges: thick level beds stepping back and up, each shorter than the one it stands on,
    // their ends broken square; blocks fallen at the foot.
    const n = 3 + fl(2),
      base = H * (0.95 + 0.25 * R());
    let y = 0,
      x = 0,
      w = base;
    for (let j = 0; j < n; j++) {
      const th = (H / n) * (0.8 + 0.4 * R());
      one(x, y + th * 0.45, (0.3 - 0.14 * j) * H, [w, th * 0.75, H * (0.5 - 0.06 * j)], 7, { top: tilt, bed: [-tilt, 1, th * (0.36 + 0.14 * R())], side: 0.22 + 0.2 * R(), joints: 1 });
      y += th;
      const cut = w * (0.14 + 0.2 * R());
      x += sd * cut * (0.3 + 0.7 * R());
      w -= cut;
    }
    fallen(-sd * base * (0.95 + 0.15 * R()), H * (0.14 + 0.06 * R()), H * 0.5);
    if (R() < 0.6) fallen(sd * base * (0.8 + 0.3 * R()), H * (0.1 + 0.05 * R()), H * 0.55);
    litter(base * 1.1, 3 + fl(3));
    return done(base * 1.35);
  }
  if (lith === "limestone") {
    // (Flutes: rain has cut runnels straight down its faces. They are drawn as beds stood on end.)
    const flute = (k = 1): [number, number, number] => [1, (R() - 0.5) * 0.34, H * (0.12 + 0.12 * R()) * k],
      scree = (x: number, s: number) => one(x, s * 0.15, H * 1.1 + s, [s * (1 + 0.4 * R()), s * (0.6 + 0.3 * R()), s * 0.8], 7, { side: 0.6, top: (R() - 0.5) * 0.7 }),
      litter = (span: number, n: number) => {
        for (let k = 0; k < n; k++) scree((R() - 0.5) * 2 * span, H * (0.03 + 0.05 * R()));
      },
      // (A clint: a flat-topped block, its sides upright.)
      clint = (x: number, w: number, top: number, z: number, fluted = true) => one(x, top * 0.5, z, [w, top * 0.68, H * 0.5], 2, { top: (R() - 0.5) * 0.1, side: 0.05 + 0.08 * R(), bed: fluted ? flute() : undefined, joints: R() < 0.4 ? 1 : 0 });
    if (kind === "stone") {
      const rx = H * (0.8 + 0.25 * R());
      one(0, H * 0.42, 0, [rx, H * 0.58, H * 0.7], 9, { top: (R() - 0.5) * 0.4, side: 0.4, joints: 1 });
      if (R() < 0.6) {
        const q = rx * (0.32 + 0.14 * R());
        one(sd * rx * (0.9 + 0.15 * R()), q * 0.45, H * 0.25, [q, q * 0.75, q * 0.85], 7, { top: (R() - 0.5) * 0.6, side: 0.5 });
      }
      litter(rx * 1.1, 2 + fl(3));
      return done(rx * 1.6);
    }
    if (kind === "boulder") {
      // A block off a scar: square, pale, runnels down its face.
      const rx = H * (0.66 + 0.2 * R());
      one(0, H * 0.42, 0, [rx, H * 0.58, H * 0.7], 9, { top: (R() - 0.5) * 0.3, side: 0.3, bed: flute(), joints: 1 });
      const q = rx * (0.36 + 0.14 * R());
      one(sd * rx * (0.95 + 0.15 * R()), q * 0.45, H * 0.22, [q, q * 0.8, q * 0.85], 7, { top: -sd * (0.2 + 0.4 * R()), side: 0.4 });
      litter(rx * 1.2, 2 + fl(3));
      return done(rx * 1.7);
    }
    if (kind === "slab") {
      // A pavement: flat-topped clints in a row, the grikes between them dark and deep.
      const n = 2 + fl(2),
        span = H * (2.0 + 0.6 * R());
      let x = -span;
      for (let k = 0; k < n; k++) {
        const w = ((2 * span) / n) * (0.7 + 0.6 * R()) * 0.5;
        x += w;
        clint(x, w * 0.8, H * (0.82 + 0.18 * R()), (k % 2 ? 0.06 : -0.06) * H, false);
        x += w;
      }
      litter(span * 1.05, 3 + fl(3));
      return done(span * 1.2);
    }
    if (kind === "rubble") {
      const nb = 3 + fl(2),
        span = H * (0.95 + 0.3 * R()),
        xs: number[] = [],
        hi = fl(nb - 1);
      for (let k = 0; k < nb; k++) {
        const x = ((k + 0.5) / nb - 0.5) * 2 * span + (R() - 0.5) * H * 0.15,
          q = H * (0.3 + 0.16 * R());
        xs.push(x);
        one(x, q * 0.5, (k % 2 ? 0.12 : -0.2) * H, [q, q * (0.75 + 0.3 * R()), q * 0.85], 7, { top: (R() - 0.5) * 0.8, side: 0.4 });
      }
      const q = H * (0.26 + 0.1 * R());
      one((xs[hi] + xs[hi + 1]) / 2, H * 0.95 - q * 0.8, 0.05 * H, [q, q * 0.8, q * 0.85], 7, { top: (R() - 0.5) * 0.7, side: 0.4, under: 0.9 });
      litter(span * 1.2, 3 + fl(3));
      return done(span * 1.75);
    }
    if (kind === "erratic") {
      // A standing block, fluted from its top down.
      const rx = H * (0.36 + 0.1 * R());
      one((R() - 0.5) * 0.08 * H, H * 0.46, 0, [rx, H * 0.6, rx * 0.9], 8, { top: sd * (0.15 + 0.3 * R()), side: 0.14, bed: flute(0.8), joints: 1 });
      const q = rx * (0.5 + 0.2 * R());
      one(sd * rx * (1.0 + 0.2 * R()), q * 0.5, rx * 0.3, [q, q * (0.8 + 0.3 * R()), q * 0.8], 7, { top: -sd * 0.4, side: 0.3 });
      litter(rx * 1.6, 2 + fl(3));
      return done(rx * 2.3);
    }
    // A scar: two thick beds, each a row of square blocks parted by upright joints, the upper
    // set back and shorter; runnels down their faces.
    const span = H * (1.0 + 0.3 * R()),
      h1 = H * (0.5 + 0.1 * R());
    for (const [y0, y1, a, b, z] of [[0, h1, -span, span, 0.2 * H], [h1 * 0.96, H, -span * (0.75 - 0.3 * R()) + sd * span * 0.15, span * (0.75 - 0.3 * R()) + sd * span * 0.15, -0.1 * H]] as number[][]) {
      const n = Math.max(2, Math.round((b - a) / (H * (0.42 + 0.2 * R()))));
      let x = a;
      for (let k = 0; k < n; k++) {
        // (No two blocks of a width or a height, their tops tilted this way and that, some of
        // their sides leaning: a row of equal uprights is a row of tombstones.)
        const w = ((b - a) / n) * (0.55 + 0.9 * R()) * 0.5,
          th = (y1 - y0) * (0.72 + 0.28 * R());
        x += w;
        one(x, y0 + th * 0.5, z + (k % 2 ? 0.05 : -0.05) * H, [w * 0.93, th * 0.68, H * 0.5], 6, { top: (R() - 0.5) * 0.5, side: 0.06 + 0.2 * R(), bed: R() < 0.6 ? flute() : undefined, joints: R() < 0.5 ? 1 : 0 });
        x += w;
      }
    }
    litter(span * 1.1, 3 + fl(3));
    return done(span * 1.3);
  }
  if (lith === "basalt") {
    // (A column: many-sided, its sides upright, its top broken across.)
    const col = (x: number, tall: number, w: number, z: number) => one(x, tall * 0.556, z, [w, tall * 0.6, w * 0.95], 0, { prism: R() < 0.7 ? 6 : 5, top: (R() - 0.5) * 0.36, side: 0.02 }),
      chip = (x: number, s: number, z = H * 1.1 + s) => one(x, s * 0.2, z, [s * (1 + 0.4 * R()), s * (0.65 + 0.3 * R()), s * 0.8], 5, { side: 0.5, top: (R() - 0.5) * 0.9 }),
      litter = (span: number, n: number) => {
        for (let k = 0; k < n; k++) chip((R() - 0.5) * 2 * span, H * (0.03 + 0.05 * R()));
      },
      angular = (x: number, s: number, z: number, o: Opt = {}) => one(x, s * 0.5, z, [s, s * (0.75 + 0.3 * R()), s * 0.85], 6, { top: (R() - 0.5) * 0.9, side: 0.35, ...o });
    if (kind === "stone") {
      const rx = H * (0.75 + 0.25 * R());
      one(0, H * 0.42, 0, [rx, H * 0.58, H * 0.7], 6, { top: (R() - 0.5) * 0.6, side: 0.35 });
      if (R() < 0.6) angular(sd * rx * (0.9 + 0.15 * R()), rx * (0.3 + 0.14 * R()), H * 0.25);
      litter(rx * 1.1, 2 + fl(3));
      return done(rx * 1.6);
    }
    if (kind === "boulder") {
      // A length of column, fallen, and a block beside it: all flat faces and sharp corners.
      const rx = H * (0.62 + 0.18 * R());
      one(0, H * 0.42, 0, [rx, H * 0.58, H * 0.7], 7, { top: (R() - 0.5) * 0.5, side: 0.3, joints: 1 });
      angular(sd * rx * (0.95 + 0.15 * R()), rx * (0.36 + 0.14 * R()), H * 0.22);
      if (R() < 0.5) angular(-sd * rx * (1.0 + 0.2 * R()), rx * (0.22 + 0.1 * R()), H * 0.3);
      litter(rx * 1.2, 2 + fl(3));
      return done(rx * 1.7);
    }
    if (kind === "slab") {
      // A causeway: the stumps of columns side by side, no two tops level.
      const n = 6 + fl(4),
        span = H * (1.4 + 0.5 * R());
      for (let k = 0; k < n; k++) {
        const w = (span / n) * (1.05 + 0.3 * R());
        col(((k + 0.5) / n - 0.5) * 2 * span + (R() - 0.5) * w * 0.3, H * (0.5 + 0.5 * R()), w, (k % 2 ? 0.1 : -0.08) * H + (R() - 0.5) * 0.06 * H);
      }
      litter(span * 1.1, 3 + fl(3));
      return done(span * 1.25);
    }
    if (kind === "rubble") {
      const nb = 4 + fl(2),
        span = H * (0.95 + 0.3 * R()),
        xs: number[] = [],
        hi = fl(nb - 1);
      for (let k = 0; k < nb; k++) {
        const x = ((k + 0.5) / nb - 0.5) * 2 * span + (R() - 0.5) * H * 0.15;
        xs.push(x);
        angular(x, H * (0.27 + 0.16 * R()), (k % 2 ? 0.12 : -0.2) * H);
      }
      const q = H * (0.25 + 0.1 * R());
      one((xs[hi] + xs[hi + 1]) / 2, H * 0.95 - q * 0.8, 0.05 * H, [q, q * 0.8, q * 0.85], 6, { top: (R() - 0.5) * 0.9, side: 0.35, under: 0.9 });
      litter(span * 1.2, 3 + fl(3));
      return done(span * 1.75);
    }
    if (kind === "erratic") {
      // A stand of three or four columns left when the rest fell.
      const n = 3 + fl(2),
        w = H * (0.15 + 0.04 * R()),
        peak = fl(n);
      for (let k = 0; k < n; k++) col((k - (n - 1) / 2) * w * 1.7 + (R() - 0.5) * w * 0.3, H * (k === peak ? 1 : 0.45 + 0.4 * R()), w * (0.9 + 0.25 * R()), (k % 2 ? 0.08 : -0.06) * H);
      angular(sd * w * (n * 0.85 + 0.8), H * (0.1 + 0.05 * R()), H * 0.3);
      litter(w * n * 1.3, 3 + fl(3));
      return done(w * n * 1.5);
    }
    // Columns in a rank, stepping up to the tallest and down again, a second rank behind;
    // broken lengths at their feet.
    const n = 7 + fl(4),
      w = H * (0.12 + 0.03 * R()),
      peak = (0.25 + 0.5 * R()) * (n - 1);
    for (let k = 0; k < n; k++) {
      const far = Math.abs(k - peak) / n,
        x = (k - (n - 1) / 2) * w * 1.75 + (R() - 0.5) * w * 0.3;
      col(x + w * 0.8, H * Math.max(0.3, 0.92 - 1.0 * far + 0.14 * R()), w * (0.9 + 0.2 * R()), -0.2 * H);
      col(x, H * Math.max(0.2, (k === Math.round(peak) ? 1 : 0.8 - 1.3 * far) - 0.14 * R()), w * (0.9 + 0.25 * R()), (k % 2 ? 0.08 : -0.04) * H);
    }
    for (let k = 0, m = 2 + fl(3); k < m; k++) angular((R() - 0.5) * n * w * 1.9, H * (0.06 + 0.05 * R()), H * 0.4);
    litter(n * w, 3 + fl(3));
    return done(n * w * 1.1);
  }
  // Shale: thin plates.
  // (A plate: a thin slab lying at a tilt, split along its length into thinner leaves.)
  const plate = (x: number, y0: number, th: number, w: number, t: number, z: number, o: Opt = {}) => one(x, y0 + th * 0.45, z, [w, th * 0.75, H * 0.42], 5, { top: t, bed: [-t, 1, th * (0.3 + 0.12 * R())], side: 0.3 + 0.3 * R(), ...o }),
    flake = (x: number, s: number, z = H * 1.1 + s) => one(x, s * 0.14, z, [s * (1.3 + 0.6 * R()), s * (0.4 + 0.2 * R()), s * 0.8], 5, { side: 0.5, top: (R() - 0.5) * 0.9 }),
    litter = (span: number, n: number) => {
      for (let k = 0; k < n; k++) flake((R() - 0.5) * 2 * span, H * (0.03 + 0.05 * R()));
    },
    tilt = (R() - 0.5) * 0.3;
  if (kind === "stone") {
    // Two or three plates, one slipped off the other.
    const rx = H * (0.85 + 0.3 * R()),
      n = 2 + fl(2);
    let y = 0;
    for (let j = 0; j < n; j++) {
      const th = (H / n) * (0.8 + 0.4 * R());
      plate(sd * j * rx * (0.12 + 0.12 * R()), y, th, rx * (1 - 0.16 * j), tilt + (R() - 0.5) * 0.12, (0.2 - 0.12 * j) * H);
      y += th * 0.92;
    }
    litter(rx * 1.1, 3 + fl(3));
    return done(rx * 1.6);
  }
  if (kind === "boulder") {
    // A block of many thin beds, its edges splintered; plates off it lying against its foot.
    const rx = H * (0.7 + 0.2 * R());
    one(0, H * 0.42, 0, [rx, H * 0.58, H * 0.7], 8, { top: tilt * 1.4, bed: [-tilt * 1.4, 1, H * (0.065 + 0.03 * R())], side: 0.38, joints: 2 });
    plate(sd * rx * (0.9 + 0.2 * R()), 0, H * (0.16 + 0.08 * R()), rx * (0.4 + 0.15 * R()), -sd * (0.3 + 0.4 * R()), H * 0.3);
    if (R() < 0.6) plate(-sd * rx * (0.95 + 0.2 * R()), 0, H * (0.1 + 0.06 * R()), rx * (0.3 + 0.12 * R()), sd * (0.2 + 0.4 * R()), H * 0.34);
    litter(rx * 1.2, 3 + fl(3));
    return done(rx * 1.7);
  }
  if (kind === "slab") {
    // Plates stacked like slipped cards, each shorter than the one under it.
    const rx = H * (1.4 + 0.5 * R()),
      n = 3 + fl(3);
    let y = 0,
      x = 0,
      w = rx;
    for (let j = 0; j < n; j++) {
      const th = (H / n) * (0.75 + 0.5 * R());
      plate(x, y, th, w, tilt * 0.6 + (R() - 0.5) * 0.06, (0.3 - 0.12 * j) * H, { joints: 1 });
      y += th * 0.94;
      const cut = w * (0.1 + 0.2 * R());
      x += sd * cut * (0.4 + 0.6 * R()) * (R() < 0.8 ? 1 : -1);
      w -= cut;
    }
    litter(rx * 1.05, 4 + fl(3));
    return done(rx * 1.45);
  }
  if (kind === "rubble") {
    // A heap of flakes lying all ways.
    const nb = 6 + fl(4),
      span = H * (0.95 + 0.3 * R());
    plate(0, 0, H * 0.3, span * 0.62, (R() - 0.5) * 0.2, -0.3 * H);
    for (let k = 0; k < nb; k++) {
      const a = ((k + 0.5) / nb - 0.5) * 2,
        q = H * (0.3 + 0.2 * R()),
        y0 = H * Math.max(0, 0.62 * (1 - Math.abs(a) * 1.15)) * (0.5 + 0.5 * R());
      plate(a * span + (R() - 0.5) * H * 0.12, y0, H * (0.14 + 0.1 * R()), q, (R() - 0.5) * 1.1, (k % 3) * 0.14 * H - y0 * 0.6, { under: y0 > 0.05 * H ? 0.85 : undefined });
    }
    litter(span * 1.2, 4 + fl(4));
    return done(span * 1.75);
  }
  if (kind === "erratic") {
    // A slab stood on end, its leaves upright, a second leaning on it.
    const rx = H * (0.26 + 0.08 * R()),
      lean = sd * (0.1 + 0.16 * R());
    one(0, H * 0.46, 0, [rx, H * 0.6, rx * 1.2], 6, { top: sd * (0.4 + 0.4 * R()), bed: [1, lean, H * (0.06 + 0.03 * R())], side: 0.1, joints: 1 });
    one(sd * rx * (1.3 + 0.3 * R()), H * 0.26, rx * 0.4, [rx * 0.7, H * (0.34 + 0.1 * R()), rx], 6, { top: -sd * (0.5 + 0.4 * R()), bed: [1, -lean * 2, H * 0.06], side: 0.25 });
    for (let k = 0, m = 2 + fl(2); k < m; k++) plate((R() - 0.5) * rx * 4, 0, H * (0.05 + 0.04 * R()), rx * (0.5 + 0.4 * R()), (R() - 0.5) * 0.6, H * 0.5);
    litter(rx * 2.4, 3 + fl(3));
    return done(rx * 3.2);
  }
  // Fins: thin beds on edge, all dipping steeply one way, their tops splintered, stepping up to
  // the tallest; flakes shed down the dip.
  const n = 5 + fl(3),
    dip = sd * (0.5 + 0.35 * R()),
    peak = dip > 0 ? n - 1 - fl(2) : fl(2),
    pitch = H * (0.22 + 0.05 * R());
  for (let k = 0; k < n; k++) {
    const far = Math.abs(k - peak) / Math.max(1, n - 1),
      tall = H * (1 - 0.66 * far - (k === peak ? 0 : 0.12 * R())),
      x = (k - (n - 1) / 2) * pitch + (R() - 0.5) * H * 0.05;
    one(x, tall * 0.5, (k % 2 ? 0.12 : -0.12) * H, [pitch * (0.6 + 0.25 * R()), tall * 0.7, H * (0.4 + 0.15 * R())], 6, { top: dip, bed: [-dip, 1, H * (0.045 + 0.025 * R())], joints: 1 });
  }
  for (let k = 0, m = 2 + fl(3); k < m; k++) plate((R() - 0.5) * 2 * pitch * (n / 2 + 0.4), 0, H * (0.05 + 0.04 * R()), H * (0.12 + 0.1 * R()), (R() - 0.5) * 0.7, H * 0.5);
  litter(pitch * (n / 2 + 0.3), 4 + fl(3));
  return done(pitch * (n / 2 + 0.9));
}

const STYLES: Partial<Record<Kind, Style>> = {
  stone: { worn: 3.5, rough: 1, round: 0.22, step: 0 },
  boulder: { worn: 6, rough: 0.8, round: 0.5, step: 0 },
  slab: { worn: 2.6, rough: 0.9, round: 0.08, step: 9 },
  outcrop: { worn: 3, rough: 1, round: 0.12, step: 4.5 },
};

/** A rock of a kind, H px tall. */
export function rockOf(kind: Kind, H: number, seed: number, o: { color?: string; lith?: Lith } = {}): Img {
  const R = rng(seed * 83 + kind.length * 7 + 5 + (o.lith ? (o.lith.length * 31 + o.lith.charCodeAt(0)) * 131 : 0)),
    u = H / 128,
    // (The second painter: the kinds not yet approved. Rubble and erratic were approved as the
    // first drew them, and keep it unless the owner takes the proposal.)
    st: Style | undefined = o.lith ? LITH[o.lith].style : (STYLES[kind] ?? (PROPOSED.rocks2 ? { worn: 3, rough: 1, round: 0.2, step: 0 } : undefined)),
    made = o.lith ? buildLith(kind, o.lith, H, R) : build(kind, H, R, !!st);
  // Stand the full height: scaled about its foot until its top is at the picture's top.
  const k = clamp((H - 1) / Math.max(1, topOf(made.blocks, H)), 0.75, 1.3);
  for (const b of made.blocks) {
    for (const p of b.planes) p.d *= k;
    b.box = [b.box[0] * k, b.box[1] * k, 0, b.box[3] * k];
    for (const J of b.joints ?? []) J.d *= k;
    (b.c = [b.c[0] * k, b.c[1] * k, b.c[2] * k]), (b.r = [b.r[0] * k, b.r[1] * k, b.r[2] * k]);
  }
  // The picture as wide as the blocks reach, once scaled, and a little over for their wandering
  // edges. (Sized from a guess, it cut wide rocks off along its side: a straight wall and a square
  // corner where the stone should have run on.)
  const reach = Math.max(...made.blocks.map((b) => Math.max(-b.box[0], b.box[1]))),
    W = 2 * Math.ceil(reach + (st ? 11 : 5) * u) + 8,
    ox = Math.floor(W / 2),
    P = paint(made.blocks, W, H, ox, seed, u, Math.ceil(made.wide * 1.3 + 6 * u) + 4, st);
  if (made.cracks) cracks(P.tone, P.id, W, H, R, u, made.cracks);
  const ramp = rampHex(o.color ?? (o.lith ? LITH[o.lith].color : "#8c7e70")),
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

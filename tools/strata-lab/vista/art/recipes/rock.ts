// A rock: low and part sunk in the ground, quiet (lit softer than plants, so it never outshouts
// them). Built from flat faces cut round an ellipsoid, as stone breaks, with a smaller stone or two
// grown against it; a crack or two. The direction sets the cut: A many faces (a worn, rounded
// block), B few and bold faces, C very many (a smooth pebble). Each seed: its own outline and faces.
import { M } from "../../../../../engine/strata/world";
import { Form, type Mark, type V3, hash, norm, rng } from "../kit";
import { rampHex } from "../palette";
import { style } from "../style";
import { unitFor } from "./common";

/** Flat faces round an ellipsoid at (0, cy, z0), radii r: `n` planes plus a flat bottom. */
function stone(f: Form, R: () => number, x0: number, cy: number, z0: number, r: V3, n: number, g: number, top?: number) {
  const planes: { n: V3; d: number }[] = [];
  // (A flat top, tilted by `top`: a slab, or a bed of rock standing on end.)
  if (top !== undefined) {
    const nn = norm([top, 1, 0.12]);
    planes.push({ n: nn, d: Math.hypot(nn[0] * r[0], nn[1] * r[1], nn[2] * r[2]) * 0.74 + nn[0] * x0 + nn[1] * cy + nn[2] * z0 });
  }
  for (let k = 0; k < n; k++) {
    // Faces turned mostly up and toward the viewer (those are the ones seen).
    // (Every face leans back at least a little: a face standing upright makes a wall at the ground.)
    const uu = 0.2 + R() * 0.85,
      t = R() * Math.PI * 2,
      s = Math.sqrt(Math.max(0, 1 - uu * uu)),
      nn = norm([s * Math.cos(t), uu, s * Math.sin(t) * 0.8 + 0.35]),
      reach = Math.hypot(nn[0] * r[0], nn[1] * r[1], nn[2] * r[2]) * (0.8 + 0.18 * R());
    planes.push({ n: nn, d: reach + nn[0] * x0 + nn[1] * cy + nn[2] * z0 });
    // Its twin at the back, so the stone is closed all round (and its outline cut by both).
    const bn: V3 = [nn[0], nn[1], -nn[2]];
    planes.push({ n: bn, d: reach + bn[0] * x0 + bn[1] * cy + bn[2] * z0 });
  }
  // A box round it at 1.2 radii, so a few bold faces never run off far, and the flat bottom.
  for (const [n0, k] of [[[1, 0.35, 0], 0], [[-1, 0.35, 0], 0], [[0, 1, 0], 1], [[0, 0.3, 1], 2], [[0, 0.3, -1], 2]] as [V3, number][]) {
    const n = norm(n0),
      reach = Math.hypot(n[0] * r[0], n[1] * r[1], n[2] * r[2]) * 1.15;
    void k;
    planes.push({ n, d: reach + n[0] * x0 + n[1] * cy + n[2] * z0 });
  }
  planes.push({ n: [0, -1, 0], d: 0 });
  f.block(planes, M.ROCK, { group: g, bounds: [x0 - r[0] * 1.6, x0 + r[0] * 1.6, -1, cy + r[1] * 1.3] });
}

/** Cracks: a few dark lines `u` px wide wandering down from high on the stone, each with a lit lip
 * on the side below it (the far edge of a crack catches the light). */
const cracks =
  (u: number, n: number): Mark =>
  (f, shade, _l, seed) => {
    const R = rng(seed * 41 + 3),
      cells: number[] = [];
    for (let i = 0; i < shade.length; i++) if (f.mat[i] === M.ROCK && f.n[i * 3 + 1] > 0.2) cells.push(i);
    for (let k = 0; k < n && cells.length; k++) {
      let i = cells[Math.floor(R() * cells.length)],
        dx = R() < 0.5 ? -1 : 1;
      const len = (8 + Math.floor(R() * 10)) * u;
      for (let s = 0; s < len; s++) {
        if (f.mat[i] !== M.ROCK) break;
        for (let w = 0; w < u; w++) {
          const j = i + w;
          if (f.mat[j] === M.ROCK) shade[j] = Math.max(1, Math.min(shade[j] - 2, 3));
          const lip = j + f.w * u + 1;
          if (lip < shade.length && f.mat[lip] === M.ROCK && shade[lip] >= 3) shade[lip] = Math.min(6, shade[lip] + 1);
        }
        if (hash(i, s, seed) < 0.3) dx = -dx;
        i += f.w + (hash(s, i, seed) < 0.55 ? dx : 0);
      }
    }
  };

/** Pits and chips: small dents two units across, dark on the side toward the light (its wall in
 * shadow) and lit on the far side, on the stone's upper faces. */
const pits =
  (u: number, n: number): Mark =>
  (f, shade, light, seed) => {
    const R = rng(seed * 59 + 11),
      cells: number[] = [];
    for (let i = 0; i < shade.length; i++) if (f.mat[i] === M.ROCK && f.n[i * 3 + 1] > 0 && shade[i] >= 3) cells.push(i);
    const lx = light.dir[0] < 0 ? -1 : 1,
      r = Math.max(1, u);
    for (let k = 0; k < n && cells.length; k++) {
      const c = cells[Math.floor(R() * cells.length)],
        cx = c % f.w,
        cy = Math.floor(c / f.w),
        rr = r * (1 + Math.floor(R() * 2));
      for (let y = -rr; y <= rr; y++)
        for (let x = -rr - 1; x <= rr + 1; x++) {
          const d = (x * x) / ((rr + 1) * (rr + 1)) + (y * y) / (rr * rr);
          if (d > 1) continue;
          const i = (cy + y) * f.w + cx + x;
          if (i < 0 || i >= shade.length || f.mat[i] !== M.ROCK) continue;
          // The wall facing the light is in shadow (dark); the far wall catches it (light).
          const side = x * lx + y;
          shade[i] = side < 0 ? Math.max(1, shade[i] - 2) : side > rr * 0.6 ? Math.min(6, shade[i] + 1) : Math.max(1, shade[i] - 1);
        }
    }
  };

export function rock(H: number, seed: number, o: { color?: string; wide?: number } = {}) {
  const S = style(),
    R = rng(seed * 19 + 1),
    f = new Form(Math.ceil(H * 4.4) + 8, Math.ceil(H * 1.4) + 8, Math.ceil(H * 2.2) + 4, Math.ceil(H * 1.4) + 5),
    u = unitFor(H),
    rx = H * (0.8 + 0.25 * R()) * (o.wide ?? 1),
    ry = H * 0.5,
    rz = H * 0.7,
    cy = H * 0.4,
    faces = S.key === "b" ? 11 : S.key === "a" ? 11 : 22,
    g = f.group([0, cy, 0], [rx, ry, rz], S.key === "c" ? 0.5 : 0.85, 0.2);
  stone(f, R, 0, cy, 0, [rx, ry, rz], faces, g);
  // A smaller stone or two against it.
  const n = R() < 0.3 ? 0 : 1 + Math.floor(R() * 2);
  for (let k = 0; k < n; k++) {
    const side = k % 2 ? 1 : -1,
      sr = rx * (0.3 + 0.15 * R());
    stone(f, R, side * rx * (0.75 + 0.2 * R()), sr * 0.45, rz * 0.35, [sr, sr * 0.7, sr * 0.8], Math.max(6, faces - 4), f.group([side * rx * 0.8, sr * 0.45, rz * 0.35], [sr, sr * 0.7, sr * 0.8], 0.85, 0.2));
  }
  return finish(f, H, seed, u, o.color);
}

/** Cut at the ground and shade: mottling and bedding, cracks and pits, lit ridges, dark crevices. */
function finish(f: Form, H: number, seed: number, u: number, color?: string) {
  const S = style(),
    o = { color };
  f.cutBelow(0);
  const L = S.light;
  return f.draw(
    { [M.ROCK]: rampHex(o.color ?? "#8c7e70") },
    {
      seed,
      unit: u,
      clusters: S.key === "b" ? [] : [M.ROCK],
      marks: { [M.ROCK]: (f, sh, l, sd) => (cracks(u, S.key === "c" ? 1 : 2)(f, sh, l, sd), pits(u, Math.round(2 + H / 48))(f, sh, l, sd)) },
      // (Soft: a face turned from the light is in shade, never a black hole in the stone.)
      light: { dir: L.dir, ambient: L.ambient + 0.24, direct: L.direct * 0.64 },
      // Mottling in clusters, bedding along the stone, each face its own tone; lit ridges, dark
      // crevices, darker at the ground.
      tex: {
        [M.ROCK]: [
          { scale: [10, 7], amp: S.key === "c" ? 0.05 : 0.065, oct: 3 },
          { scale: [22, 3], amp: S.key === "c" ? 0.03 : 0.05, oct: 2, seed: 7 },
        ],
      },
      tone: { [M.ROCK]: S.key === "c" ? 0.04 : 0.07 },
      cavity: { [M.ROCK]: 2 },
      // (No lit line along every edge: on flat faces that is a wire frame.)
      ridges: [],
      contact: [4, 0.14],
    },
  );
}

/** A slab: a wide flat stone lying on the ground, its top a little tilted, an edge broken off. */
export function slab(H: number, seed: number, o: { color?: string } = {}) {
  const S = style(),
    R = rng(seed * 61 + 5),
    f = new Form(Math.ceil(H * 6.4) + 8, Math.ceil(H * 1.4) + 8, Math.ceil(H * 3.2) + 4, Math.ceil(H * 1.4) + 5),
    u = unitFor(H),
    rx = H * (1.5 + 0.6 * R()),
    tilt = (R() - 0.5) * 0.24,
    faces = S.key === "c" ? 14 : 8;
  stone(f, R, 0, H * 0.46, 0, [rx, H * 0.7, H * 0.9], faces, f.group([0, H * 0.4, 0], [rx, H * 0.6, H * 0.9], 0.85, 0.2), tilt);
  if (R() < 0.7) {
    const side = R() < 0.5 ? -1 : 1,
      sr = rx * (0.22 + 0.12 * R());
    stone(f, R, side * rx * (0.85 + 0.15 * R()), H * 0.22, H * 0.3, [sr, H * 0.34, sr * 0.7], 7, f.group([side * rx * 0.9, H * 0.22, H * 0.3], [sr, H * 0.34, sr * 0.7], 0.85, 0.2), -tilt);
  }
  return finish(f, H, seed, u, o.color);
}

/** Rubble: a heap of broken stones, the big ones under, one or two lying on them, small ones
 * fallen to the front and sides. */
export function rubble(H: number, seed: number, o: { color?: string } = {}) {
  const S = style(),
    R = rng(seed * 67 + 9),
    f = new Form(Math.ceil(H * 4.4) + 8, Math.ceil(H * 1.4) + 8, Math.ceil(H * 2.2) + 4, Math.ceil(H * 1.4) + 5),
    u = unitFor(H),
    faces = S.key === "c" ? 14 : 8,
    put = (x: number, cy: number, z: number, sr: number, squash: number, top?: number) => stone(f, R, x, cy, z, [sr, sr * squash, sr * 0.85], faces, f.group([x, cy, z], [sr, sr * squash, sr * 0.85], 0.85, 0.2), top);
  // The base: three or four, shoulder to shoulder.
  const nb = 3 + Math.floor(R() * 2),
    span = H * (0.95 + 0.3 * R()),
    xs: number[] = [];
  for (let k = 0; k < nb; k++) {
    const x = ((k + 0.5) / nb - 0.5) * 2 * span + (R() - 0.5) * H * 0.15,
      sr = H * (0.3 + 0.14 * R());
    xs.push(x);
    put(x, sr * 0.5, (k % 2 ? 0.1 : -0.2) * H, sr, 0.8 + 0.25 * R(), R() < 0.4 ? (R() - 0.5) * 0.5 : undefined);
  }
  // On them: one high, perhaps another lower.
  const hi = Math.floor(R() * (nb - 1)),
    sr = H * (0.26 + 0.08 * R());
  put((xs[hi] + xs[hi + 1]) / 2 + (R() - 0.5) * H * 0.1, H * 0.92 - sr * 0.8, 0, sr, 0.85, (R() - 0.5) * 0.5);
  if (nb > 3 && R() < 0.6) put((xs[(hi + 2) % (nb - 1)] + xs[((hi + 2) % (nb - 1)) + 1]) / 2, H * 0.52, 0.1 * H, H * 0.2, 0.8);
  // Fallen: small, in front and at the ends.
  for (let k = 0, n = 2 + Math.floor(R() * 3); k < n; k++) {
    const s2 = H * (0.1 + 0.08 * R());
    put((R() < 0.5 ? -1 : 1) * span * (0.5 + 0.75 * R()), s2 * 0.5, H * (0.35 + 0.2 * R()), s2, 0.75 + 0.2 * R());
  }
  return finish(f, H, seed, u, o.color);
}

/** An erratic: one great boulder left standing, taller than it is wide, worn round, with a
 * shoulder low on one side. */
export function erratic(H: number, seed: number, o: { color?: string } = {}) {
  const S = style(),
    R = rng(seed * 71 + 3),
    f = new Form(Math.ceil(H * 2.6) + 8, Math.ceil(H * 1.4) + 8, Math.ceil(H * 1.3) + 4, Math.ceil(H * 1.4) + 5),
    u = unitFor(H),
    rx = H * (0.4 + 0.1 * R()),
    lean = (R() - 0.5) * 0.3,
    faces = S.key === "c" ? 24 : 15;
  stone(f, R, 0, H * 0.46, 0, [rx, H * 0.56, rx * 0.9], faces, f.group([0, H * 0.46, 0], [rx, H * 0.56, rx * 0.9], 0.85, 0.2), R() < 0.5 ? lean : undefined);
  const side = R() < 0.5 ? -1 : 1,
    sr = rx * (0.45 + 0.2 * R());
  stone(f, R, side * rx * (0.8 + 0.15 * R()), sr * 0.6, rx * 0.3, [sr, sr * 0.9, sr * 0.8], 10, f.group([side * rx * 0.85, sr * 0.6, rx * 0.3], [sr, sr * 0.9, sr * 0.8], 0.85, 0.2));
  if (R() < 0.5) {
    const s2 = rx * (0.2 + 0.12 * R());
    stone(f, R, -side * rx * (0.95 + 0.2 * R()), s2 * 0.5, rx * 0.4, [s2, s2 * 0.75, s2 * 0.8], 8, f.group([-side * rx, s2 * 0.5, rx * 0.4], [s2, s2 * 0.75, s2 * 0.8], 0.85, 0.2));
  }
  return finish(f, H, seed, u, o.color);
}

/** An outcrop: bedrock breaking the ground in tilted beds, three to five blocks side by side, all
 * leaning one way, their tops stepping up to the tallest; broken pieces at their feet. */
export function outcrop(H: number, seed: number, o: { color?: string } = {}) {
  const S = style(),
    R = rng(seed * 73 + 7),
    f = new Form(Math.ceil(H * 3.6) + 8, Math.ceil(H * 1.4) + 8, Math.ceil(H * 1.8) + 4, Math.ceil(H * 1.4) + 5),
    u = unitFor(H),
    n = 3 + Math.floor(R() * 3),
    dip = (R() < 0.5 ? -1 : 1) * (0.25 + 0.35 * R()),
    peak = dip > 0 ? n - 1 - Math.floor(R() * 2) : Math.floor(R() * 2),
    faces = S.key === "c" ? 12 : 7,
    pitch = H * (0.36 + 0.06 * R());
  for (let k = 0; k < n; k++) {
    const far = Math.abs(k - peak) / Math.max(1, n - 1),
      tall = H * (0.99 - 0.62 * far - 0.1 * R() * (k === peak ? 0 : 1)),
      x = (k - (n - 1) / 2) * pitch + (R() - 0.5) * H * 0.06,
      r: V3 = [pitch * (0.62 + 0.2 * R()), tall * 0.68, H * (0.4 + 0.15 * R())],
      z = (k % 2 ? 0.12 : -0.12) * H;
    stone(f, R, x, tall * 0.5, z, r, faces, f.group([x, tall * 0.5, z], r, 0.85, 0.2), dip);
  }
  for (let k = 0, m = 1 + Math.floor(R() * 3); k < m; k++) {
    const s2 = H * (0.09 + 0.07 * R()),
      x = (R() - 0.5) * 2 * pitch * (n / 2 + 0.3);
    stone(f, R, x, s2 * 0.5, H * 0.45, [s2, s2 * 0.75, s2 * 0.8], 7, f.group([x, s2 * 0.5, H * 0.45], [s2, s2 * 0.75, s2 * 0.8], 0.85, 0.2));
  }
  return finish(f, H, seed, u, o.color);
}

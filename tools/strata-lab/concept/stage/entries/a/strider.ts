// The strider: a slow, long-legged thing that lives in the wood and is half wood itself. Its legs
// pass for trunks, its feet for roots, and a small garden grows on its back. Built facing -x.
import { Buf, Clay, type V3, type Rnd, along, ball, clamp, col, cross, curve, curve1, jit, leaf, mix, mul, n3, norm, over, pipe, pick, ramp, rng, skin, smooth, strand, sub, vnoise } from "./kit";
import type { MeshData } from "../../../models/types";

const SLATE = col("#7f9291"),
  SLATE_D = col("#4c5f62"),
  PALE = col("#e6d9b2"),
  MOSS = col("#7f9a34"),
  MOSS_D = col("#4b6428"),
  BARK = col("#75695a");

export type Pose = { legs: { hip: V3; knee: V3; hock: V3; foot: V3 }[]; neck: V3[]; head: { nape: V3; nose: V3 } };
export const POSE: Pose = {
  legs: [
    { hip: [-2.4, 8.7, 1.15], knee: [-3.3, 5.0, 1.75], hock: [-3.0, 1.5, 1.95], foot: [-3.2, -0.5, 1.95] },
    { hip: [-2.2, 8.7, -1.15], knee: [-2.1, 5.0, -1.6], hock: [-1.5, 1.5, -1.7], foot: [-1.6, -0.5, -1.7] },
    { hip: [2.5, 8.8, 1.1], knee: [2.0, 5.7, 1.6], hock: [3.35, 2.9, 1.7], foot: [2.9, -0.5, 1.75] },
    { hip: [2.7, 8.8, -1.1], knee: [2.9, 5.7, -1.5], hock: [4.5, 3.0, -1.6], foot: [4.5, -0.5, -1.65] },
  ],
  neck: [[-2.0, 9.6, 0], [-3.9, 11.1, 0.1], [-6.0, 12.0, 0.35], [-8.0, 11.5, 0.7], [-9.2, 9.7, 1.1], [-9.35, 7.4, 1.45], [-9.0, 5.3, 1.75], [-9.65, 3.8, 1.95]],
  head: { nape: [-9.75, 3.55, 1.98], nose: [-11.45, 2.35, 2.2] },
};

/** Another, a long way off, reaching up into a crown. */
export const REACHING: Pose = {
  legs: [
    { hip: [-2.4, 8.7, 1.15], knee: [-4.3, 5.4, 1.5], hock: [-4.6, 2.0, 1.6], foot: [-5.2, -0.5, 1.6] },
    { hip: [-2.2, 8.7, -1.15], knee: [-1.6, 5.0, -1.5], hock: [-0.5, 1.6, -1.6], foot: [-0.2, -0.5, -1.6] },
    { hip: [2.5, 8.8, 1.1], knee: [1.2, 5.9, 1.5], hock: [2.0, 2.9, 1.6], foot: [1.2, -0.5, 1.6] },
    { hip: [2.7, 8.8, -1.1], knee: [3.4, 5.8, -1.5], hock: [5.3, 3.2, -1.6], foot: [5.9, -0.5, -1.6] },
  ],
  neck: [[-2.0, 9.6, 0], [-3.6, 11.2, 0], [-4.7, 13.2, 0.1], [-5.0, 15.4, 0.1], [-5.2, 17.4, 0], [-5.9, 18.9, 0], [-6.9, 19.6, 0], [-7.6, 19.75, 0]],
  head: { nape: [-7.8, 19.75, 0], nose: [-9.7, 20.15, 0] },
};
export function strider(seed: number, detail = 1, pose = POSE): { meshes: MeshData[]; back: V3[]; eye: V3 } {
  const r = rng(seed),
    k = new Clay(),
    out: MeshData[] = [];
  // the body: a long barrel, high at the shoulder, with a slung belly
  k.egg([0.1, 9.0, 0], [3.5, 1.85, 1.75], SLATE);
  k.egg([-1.9, 9.45, 0], [1.9, 1.75, 1.6], SLATE, 1.2);
  k.egg([2.4, 9.2, 0], [1.7, 1.6, 1.55], SLATE, 1.2);
  k.egg([0.2, 8.1, 0], [2.4, 1.2, 1.3], SLATE, 1.0);
  // the neck, over and down
  const nk = curve(pose.neck, 5),
    nr = curve1([1.75, 1.35, 1.04, 0.86, 0.74, 0.65, 0.6, 0.6], 5);
  k.chain(nk, nr, SLATE, 1.3, 0.12);
  // legs
  for (const [i, l] of pose.legs.entries()) {
    const hind = i > 1,
      ps = curve([l.hip, l.knee, l.hock, l.foot], 6),
      rs = curve1(hind ? [1.05, 0.6, 0.44, 0.5] : [0.95, 0.56, 0.42, 0.5], 6);
    k.chain(ps, rs, SLATE, 0.9, 0.1);
    k.egg(l.knee, [0.68, 0.74, 0.66], SLATE, 0.5);
    k.egg(l.hock, [0.5, 0.52, 0.5], SLATE, 0.4);
    // feet like the foot of a tree: toes that run out as roots
    for (let t = 0; t < 7; t++) {
      const a = (t / 7) * 6.283 + i + jit(r, 0.25),
        L = 0.9 + r() * 0.8,
        p = (q: number, y: number): V3 => [l.foot[0] + Math.cos(a) * q, l.foot[1] + y, l.foot[2] + Math.sin(a) * q];
      k.chain([p(0.12, 1.25), p(0.5, 0.42), p(L, 0.02), p(L * 1.45, -0.32)], [0.24, 0.27, 0.18, 0.08], SLATE, 0.45, 0.1);
    }
  }
  // the head
  const { nape, nose } = pose.head,
    f = norm(sub(nose, nape)),
    side = norm(cross(f, [0, 1, 0])),
    up = cross(side, f),
    H = (a: number, u: number, s: number): V3 => along(nape, f, a, up, u, side, s);
  k.egg(H(0.25, 0.1, 0), [0.98, 0.78, 0.74], SLATE, 0.6, f, up);
  k.cone(H(0.6, 0.0, 0), H(1.75, -0.12, 0), 0.62, 0.43, SLATE, 0.5);
  k.egg(H(1.85, -0.08, 0), [0.46, 0.47, 0.52], PALE, 0.35, f, up);
  k.cone(H(0.5, -0.42, 0), H(1.75, -0.42, 0), 0.38, 0.27, PALE, 0.25);
  for (const s of [-1, 1]) {
    k.egg(H(0.62, 0.34, s * 0.5), [0.3, 0.2, 0.2], SLATE, 0.25, f, up); // brow
    k.egg(H(0.95, -0.02, s * 0.5), [0.36, 0.24, 0.14], SLATE, 0.25, f, up); // cheek
    k.egg(H(2.2, 0.12, s * 0.22), [0.09, 0.05, 0.07], SLATE_D, 0.05, f, up).cut(); // nostril
    k.cone(H(1.0, -0.36, s * 0.6), H(2.05, -0.32, s * 0.42), 0.02, 0.035, SLATE_D, 0.03).cut(); // the line of the mouth
  }
  const ridge = (x: number, y: number, z: number) => {
    // bark: long ridges that run with the limb, deeper low on the legs
    const low = smooth(9.5, 3, y) * (x > -6 ? 1 : 0),
      a = vnoise(x * 5 + z * 1.2, z * 5 - x * 1.2 + y * 0.55, 3) - 0.5,
      b = vnoise(x * 2 + 7, z * 2 + y * 0.35, 9) - 0.5;
    return (0.02 + 0.075 * low) * a * 2 + 0.05 * b + 0.018 * (vnoise(x * 3.1 + y * 5, z * 3.1 + y * 1.3, 5) - 0.5);
  };
  /** How far along the neck, and round it. */
  const onNeck = (x: number, y: number, z: number): [number, number] | null => {
    if (x > -3.4) return null;
    let b = 1e9,
      j = 0;
    for (let i = 0; i < nk.length; i++) {
      const d = (nk[i][0] - x) ** 2 + (nk[i][1] - y) ** 2 + (nk[i][2] - z) ** 2;
      if (d < b) (b = d), (j = i);
    }
    const t = norm(sub(nk[Math.min(nk.length - 1, j + 1)], nk[Math.max(0, j - 1)])),
      d: V3 = [x - nk[j][0], y - nk[j][1], z - nk[j][2]],
      n = norm(cross(t, [0, 0, 1]));
    return [j * 0.62 + d[0] * t[0] + d[1] * t[1] + d[2] * t[2], Math.atan2(d[2], d[0] * n[0] + d[1] * n[1] + d[2] * n[2])];
  };
  const groove = (x: number, y: number, z: number) => {
    const q = onNeck(x, y, z);
    if (q) return vnoise(Math.cos(q[1]) * 3.2 + 9, Math.sin(q[1]) * 3.2 + q[0] * 0.5, 15) * 0.6 + 0.4 * vnoise(Math.cos(q[1]) * 7 + 9, Math.sin(q[1]) * 7 + q[0] * 0.9, 16);
    if (y > 7.6) return vnoise(x * 0.8, y * 3.4 + z * 2, 17) * 0.6 + 0.4 * vnoise(x * 1.7, y * 7 + z * 4, 18);
    return vnoise(x * 3.4 + 1.3 * z, z * 3.4 + y * 0.35, 19) * 0.6 + 0.4 * vnoise(x * 7, z * 7 + y * 0.8, 20);
  };
  const lichen = (p: V3) => smooth(0.62, 0.66, n3(p, 3.4, 8)) * smooth(0.45, 0.6, n3(p, 0.7, 12));
  const s = detail > 0.7 ? 0.105 : 0.2;
  const hide = skin(
    (x, y, z) => {
      const d = k.at(x, y, z);
      // (the head is drawn by the finer mesh below: here it is kept just inside it)
      const in_ = detail > 0.7 ? 0.11 * smooth(nape[0] + 0.7, nape[0] + 0.3, x) * smooth(nape[1] + 0.75, nape[1] + 0.4, y) : 0;
      return Math.abs(d) > 0.4 ? d : d + in_ + (1 - in_ * 9) * (ridge(x, y, z) - 0.09 * (groove(x, y, z) - 0.5));
    },
    [-10.6, -1.0, -3.6],
    [7.4, Math.max(12.9, nape[1] + 1.6), 4.2],
    s,
    (p, n) => {
      let c = k.colour(...p);
      c = mix(c, SLATE_D, 0.8 * smooth(0.55, 0.3, groove(...p)));
      c = mix(c, col("#b3bdae"), 0.35 * smooth(0.55, 0.75, groove(...p)));
      c = mix(c, BARK, 0.75 * smooth(8.0, 2.5, p[1]) * (p[0] > -6 ? 1 : 0));
      // paler under the throat and belly
      c = mix(c, PALE, 0.5 * smooth(-0.15, -0.85, n[1]) * smooth(5, 8, p[1]));
      // moss on whatever faces up
      const m = smooth(0.15, 0.62, n[1] + 0.55 * (n3(p, 0.8, 4) - 0.5) + (p[0] > -6 ? 0.1 : -0.12));
      c = mix(c, mix(MOSS_D, MOSS, n3(p, 1.6, 6)), m * 0.95);
      c = mix(c, col("#aebfa0"), 0.55 * lichen(p) * (1 - m));
      return mul(c, 0.86 + 0.28 * n3(p, 3.1, 7));
    },
    "solid",
    0.05,
  );
  // (the head comes out of the finer mesh below)
  out.push(hide);
  let face: MeshData | null = null;
  if (detail > 0.7) {
    const lo: V3 = [nose[0] - 0.9, nose[1] - 1.0, nose[2] - 1.6],
      hi: V3 = [nape[0] + 0.75, nape[1] + 0.75, nape[2] + 1.4];
    face = skin(
        (x, y, z) => k.at(x, y, z) + 0.4 * ridge(x, y, z) - 0.012,
        lo,
        hi,
        0.045,
        (p, n) => {
          let c = k.colour(...p);
          const d = p[0] - nape[0];
          c = mix(c, SLATE_D, 0.35 * smooth(0.45, 0.7, n3(p, 1.9, 2)) * (c[0] > 0.6 ? 0.3 : 1));
          c = mix(c, PALE, 0.65 * smooth(-0.1, -0.8, n[1]));
          const m = smooth(0.5, 0.85, n[1] + 0.5 * (n3(p, 1.4, 4) - 0.5)) * smooth(-1.1, -0.2, d);
          c = mix(c, mix(MOSS_D, MOSS, n3(p, 2.6, 6)), m);
          // a pale mask round each eye, a dark blaze down the nose
          const e = Math.min(...[-1, 1].map((q) => Math.hypot(...sub(p, H(0.8, 0.12, q * 0.6)))));
          c = mix(c, PALE, 0.75 * smooth(0.5, 0.3, e));
          c = mix(c, SLATE_D, 0.55 * smooth(0.3, 0.12, Math.abs(p[2] - nape[2] + 0.13 * d)) * smooth(0.2, 0.7, n[1]) * smooth(-1.7, -1.2, d));
          return mul(c, 0.9 + 0.2 * n3(p, 4.1, 7));
        },
        "solid",
        0.03,
      );
    out.push(face);
  }
  // eyes: dark, wet, half under the lid, with a warm light in them
  const eyes = new Buf(),
    glint = new Buf("emissive");
  let eye: V3 = nape;
  for (const sd of [-1, 1]) {
    const c = H(0.78, 0.17, sd * 0.6);
    if (sd > 0) eye = c;
    ball(eyes, c, 0.2, col("#e9d9a0"), 16);
    ball(eyes, H(0.8, 0.165, sd * 0.648), 0.172, col("#1a1410"), 16);
    ball(glint, H(0.88, 0.245, sd * 0.8), 0.036, col("#fff2d0"), 8);
    ball(glint, H(0.79, 0.09, sd * 0.812), 0.018, col("#ffcf80"), 6);
    // lid and lashes
    const lid = new Buf();
    pipe(lid, curve([H(0.52, 0.18, sd * 0.68), H(0.66, 0.33, sd * 0.74), H(0.86, 0.35, sd * 0.74), H(1.02, 0.22, sd * 0.68)], 4), curve1([0.03, 0.06, 0.06, 0.03], 4), 7, () => SLATE_D);
    out.push(lid.done());
  }
  out.push(eyes.done(), glint.done());
  // ears: long, like dock leaves
  const ears = new Buf("foliage");
  for (const sd of [-1, 1]) {
    const root = H(-0.15, 0.42, sd * 0.6),
      ps = curve([root, along(root, side, sd * 0.55, up, 0.32, f, -0.25), along(root, side, sd * 1.1, up, 0.12, f, -0.5), along(root, side, sd * 1.45, up, -0.42, f, -0.66)], 6),
      W = [0.12, 0.2, 0.3, 0.37, 0.4, 0.41, 0.4, 0.38, 0.35, 0.31, 0.27, 0.23, 0.19, 0.15, 0.11, 0.08, 0.05, 0.02, 0.0];
    let last: number[] = [];
    ps.forEach((p, i) => {
      const t = norm(sub(ps[Math.min(ps.length - 1, i + 1)], ps[Math.max(0, i - 1)])),
        w = norm(cross(t, along([0, 0, 0], f, 1, up, 0.5))),
        n = norm(cross(w, t)),
        row = [-1, -0.5, 0, 0.5, 1].map((q) => ears.v(along(p, w, q * W[i] * 0.9, n, -0.14 * q * q), mix(q === 0 ? col("#9aa75c") : SLATE, col("#c98f7a"), 0.45 * (1 - Math.abs(q)) * smooth(0, 6, i)), n[1] < 0 ? mul(n, -1) : n, 1));
      if (i) for (let q = 0; q < 4; q++) ears.quad(last[q], last[q + 1], row[q + 1], row[q]);
      last = row;
    });
  }
  out.push(ears.done());
  // horns: two living twigs
  const horn = new Buf("bark"),
    sprout = new Buf("foliage");
  for (const sd of [-1, 1]) {
    const a = H(0.0, 0.68, sd * 0.28),
      tip = along(a, up, 1.25, side, sd * 0.42, f, -0.75),
      ps = curve([a, along(a, up, 0.55, side, sd * 0.05, f, -0.12), along(a, up, 0.95, side, sd * 0.3, f, -0.3), tip], 5);
    pipe(horn, ps, curve1([0.12, 0.085, 0.06, 0.025], 5), 7, (t) => mix(col("#7a6248"), col("#b59a6a"), t));
    for (const [at, dir] of [[8, 1], [11, -1]] as const) {
      const e = along(ps[at], up, 0.32, side, sd * dir * 0.3, f, 0.22 * dir);
      pipe(horn, [ps[at], mix(ps[at], e, 0.5), e], [0.05, 0.035, 0.015], 5, () => col("#8d7550"));
      for (let i = 0; i < 5; i++) leaf(sprout, along(e, up, jit(r, 0.05)), norm([jit(r, 1), 0.5 + r(), jit(r, 1)]), [0, 1, 0.2], 0.26, 0.15, pick(r, ["#e8b33a", "#cfc24a", "#e08a30"].map(col)));
    }
    for (let i = 0; i < 7; i++) leaf(sprout, along(tip, up, jit(r, 0.12)), norm([jit(r, 1), 0.4 + r(), jit(r, 1)]), [0, 1, 0.2], 0.28, 0.16, pick(r, ["#e8b33a", "#cfc24a", "#e08a30"].map(col)));
  }
  out.push(horn.done(), sprout.done());
  // moss that hangs: along the neck, the belly, the backs of the legs, a beard
  const hang = new Buf("foliage"),
    greens = ["#4d6a2a", "#6f8a30", "#9aa83e", "#b9b856"].map(col),
    greys = ["#5b7260", "#7f9674", "#a7b58c"].map(col),
    many = detail > 0.7 ? 1 : 0.3;
  over(hide, 5200 * many, r, (p, n) => {
    if (n[1] > 0.2 || p[1] < 3.4) return;
    const neck = p[0] < -3.2,
      belly = !neck && p[1] > 7.2;
    const thick = vnoise(p[0] * 1.3 + 3, p[2] * 1.3 + p[1] * 0.8, 5);
    if (thick < (neck ? 0.42 : belly ? 0.3 : 0.55)) return;
    const under = smooth(0.2, -0.9, n[1]),
      L = (neck ? 0.35 + 1.0 * under : belly ? 0.35 + 1.2 * under : 0.3) * (0.5 + thick) * (0.6 + 0.8 * r()) * (neck && p[0] < -9 && p[1] < 5 ? 0.5 : 1);
    if (r() < 0.32 + 0.5 * under) strand(hang, p, L, n, r() < 0.55 ? greens : greys, r, 0.15, 0.085, 0.3);
  });
  for (let i = 0; i < 90 * many; i++) {
    const a = 0.3 + r() * 1.35,
      p = H(a, -0.68 + 0.1 * a, jit(r, 0.28));
    strand(hang, p, (0.35 + 0.65 * r()) * (1.5 - 0.6 * a), [0, 0, 1], greys, r, 0.13, 0.07, 0.28);
  }
  // a shaggy hide: strokes that lie the way it would shed rain
  const hideC = ["#46585b", "#647a7b", "#84978f", "#a9b39c", "#c9c7a6"].map(col);
  over(hide, 56000 * many, r, (p, n) => {
    if (p[1] < 0.35 || (n[1] > 0.62 && n3(p, 0.8, 4) > 0.42) || (p[0] < -8.9 && p[1] < 4.4)) return;
    const leg = p[1] < 7.2 && p[0] > -6,
      q = onNeck(...p),
      j = q ? Math.max(1, Math.min(nk.length - 2, Math.round(q[0] / 0.62))) : 0,
      t: V3 = q ? norm(sub(nk[j + 1], nk[j - 1])) : leg ? [0, -1, 0] : norm([0.55, -0.8, 0]),
      d0 = norm([t[0] + jit(r, 0.28), t[1] - 0.35 + jit(r, 0.2), t[2] + jit(r, 0.28)]),
      k0 = n[0] * d0[0] + n[1] * d0[1] + n[2] * d0[2],
      d = norm(along(d0, n, 0.1 - k0)),
      g = groove(...p),
      wet = leg ? smooth(2.6, 1.2, p[1] + 1.2 * (n3(p, 1.1, 14) - 0.5)) : 0,
      L = (leg ? 0.26 : 0.4) * (0.6 + 0.8 * r()) * (1 - 0.4 * wet),
      warm = leg ? 0.65 * smooth(7.2, 3, p[1]) : 0,
      c = ramp(hideC, 0.42 + 0.95 * (g - 0.5) + jit(r, 0.2) + 0.12 * n[1] - (n[1] < -0.5 ? 0.12 : 0));
    leaf(hang, along(p, n, 0.012), d, n, L, 0.055 + 0.03 * r(), mix(mix(c, col("#8a7a62"), warm), ramp(greens, 0.1 + 0.6 * r()), wet * 0.85), 0.7, 1.12);
  });
  if (face)
    over(face, 15000, r, (p, n) => {
      const q = sub(p, nape),
        a = q[0] * f[0] + q[1] * f[1] + q[2] * f[2],
        e = Math.min(...[-1, 1].map((z) => Math.hypot(...sub(p, H(0.8, 0.16, z * 0.62)))));
      if (a > 1.45 + 0.2 * r() || a < -0.5 || e < 0.27 || n[1] < -0.75) return;
      const d0 = norm([-f[0] + jit(r, 0.25), -f[1] - 0.75 + jit(r, 0.2), -f[2] + jit(r, 0.25)]),
        k0 = n[0] * d0[0] + n[1] * d0[1] + n[2] * d0[2],
        d = norm(along(d0, n, 0.08 - k0)),
        mask = smooth(0.52, 0.32, e),
        blaze = smooth(0.32, 0.1, Math.abs(q[2] + 0.13 * q[0])) * smooth(0.1, 0.6, n[1]);
      let c = ramp(hideC, 0.5 + jit(r, 0.26) + 0.15 * n[1]);
      c = mix(c, PALE, 0.8 * mask + 0.5 * smooth(-0.1, -0.7, n[1]));
      c = mix(c, hideC[0], 0.6 * blaze);
      leaf(hang, along(p, n, 0.004), d, n, 0.13 * (0.7 + 0.7 * r()) * (1 - 0.45 * smooth(0.9, 1.5, a)), 0.03, c, 0.75, 1.1);
    });
  // the mouth, a little pleased
  const lip = new Buf();
  for (const sd of [-1, 1])
    pipe(lip, curve([H(2.29, -0.3, sd * 0.05), H(2.16, -0.33, sd * 0.33), H(1.85, -0.36, sd * 0.5), H(1.5, -0.33, sd * 0.52), H(1.28, -0.22, sd * 0.54)], 5), curve1([0.02, 0.026, 0.026, 0.022, 0.008], 5), 6, () => col("#5a4a42"));
  if (detail > 0.7) out.push(lip.done());
  // a mane down the back of the neck, and creepers trailing off it
  for (let i = 0; i < 2300 * many; i++) {
    const t = 0.08 + 0.86 * r(),
      j = Math.min(nk.length - 2, Math.floor(t * (nk.length - 1))),
      c0 = mix(nk[j], nk[j + 1], t * (nk.length - 1) - j),
      tt = norm(sub(nk[j + 1], nk[j])),
      n = norm(cross(tt, [0, 0, 1])),
      nb = n[1] < 0 || (Math.abs(n[1]) < 0.3 && n[0] > 0) ? mul(n, -1) : n,
      a = jit(r, 0.75),
      d = norm(along([0, 0, 0], nb, Math.cos(a), [0, 0, 1], Math.sin(a))),
      p = along(c0, d, nr[j] * 0.97),
      L = 0.3 + 0.55 * r();
    leaf(hang, p, norm([d[0] * 0.75 - tt[0] * 0.1 + tt[0] * 0.6 + jit(r, 0.3), d[1] * 0.75 + tt[1] * 0.6 - 0.35 + jit(r, 0.2), d[2] * 0.8 + jit(r, 0.35)]), norm([d[0], d[1] + 0.3, d[2]]), L, 0.075, ramp(greens, 0.2 + 0.7 * r()), 0.85);
  }
  for (let i = 0; i < 46 * many; i++) {
    const x = -7.6 + 10.2 * r(),
      zz = (r() < 0.75 ? 1 : -1) * (1.0 + 0.5 * r());
    let y = 12.6;
    while (y > 8.6 && k.at(x, y, zz * (x < -3 ? 0.5 : 1)) > 0) y -= 0.05;
    if (y <= 8.6) continue;
    strand(hang, [x, y + 0.02, zz * (x < -3 ? 0.5 : 1) + 0.12 * Math.sign(zz)], 1.0 + 2.4 * r() ** 1.6, [0, 0.2, Math.sign(zz)], r() < 0.25 ? ["#8a3a2a", "#c8642e", "#e8a040"].map(col) : greens, r, 0.17, 0.12, 0.6);
  }
  // what the village has hung on it: a garland, with ribbons and small bells
  const gar = new Buf(),
    rib = new Buf("foliage"),
    gj = 21,
    gc = nk[gj],
    gt = norm(sub(nk[gj + 1], nk[gj - 1])),
    gx = norm(cross(gt, [0, 0, 1])),
    gz = cross(gx, gt),
    loop = Array.from({ length: 41 }, (_, i) => {
      const a = (i / 40) * Math.PI * 2;
      return along(along(gc, gx, Math.cos(a) * (nr[gj] + 0.13), gz, Math.sin(a) * (nr[gj] + 0.13)), [0, 1, 0], -0.12 * Math.sin(a) ** 2);
    });
  pipe(gar, loop, loop.map(() => 0.055), 7, (t) => (Math.floor(t * 80) % 2 ? col("#d8b878") : col("#a8804a")));
  loop.forEach((p, i) => {
    const o = norm(sub(p, gc));
    if (i % 2 === 0) for (let q = 0; q < 6; q++) leaf(rib, along(p, o, 0.05), norm(along(mul(o, 0.6), [Math.cos(q), Math.sin(q * 1.7), Math.sin(q)], 0.8)), o, 0.2, 0.13, pick(r, ["#fff1d8", "#f2a8b8", "#e2563a", "#f3c74a", "#8fae4a"].map(col)));
    if (i % 3 === 1) {
      const c = pick(r, ["#d8452f", "#f0b63a", "#f4ead2", "#3f8a94", "#c96a8a"].map(col)),
        L = 0.7 + 0.8 * r(),
        w = 0.055,
        s2 = norm(cross(o, [0, 1, 0]));
      let l0 = -1,
        l1 = -1;
      for (let q = 0; q <= 8; q++) {
        const e = along(along(p, o, 0.06 + 0.05 * Math.sin(q * 0.9 + i)), [0, 1, 0], (-L * q) / 8, s2, 0.07 * Math.sin(q * 0.8 + i * 2)),
          a = rib.v(along(e, s2, w), c, o),
          b = rib.v(along(e, s2, -w), c, o);
        if (l0 >= 0) rib.quad(l0, l1, b, a);
        l0 = a;
        l1 = b;
      }
    }
    if (i % 5 === 2) ball(gar, along(along(p, o, 0.07), [0, 1, 0], -0.17), [0.085, 0.1, 0.085], col("#e8b445"), 10);
  });
  out.push(gar.done(), rib.done());
  // the turf along the back and the top of the neck
  over(hide, 26000 * many, r, (p, n) => {
    if (n[1] < 0.28 || p[1] < 4.2) return;
    if (n3(p, 0.8, 4) < 0.36) return;
    const long = r() < 0.12;
    leaf(hang, p, norm([n[0] * 0.8 + jit(r, 0.6), n[1] * 0.7 + 0.25, n[2] * 0.8 + jit(r, 0.6)]), n, (long ? 0.42 : 0.2) * (0.7 + 0.6 * r()), long ? 0.06 : 0.1, ramp(greens, 0.3 + 0.55 * r()), 0.6 + 0.4 * n[1]);
    if (r() < 0.02) {
      const c = pick(r, ["#fff4d8", "#f3c0d0", "#f6d860", "#c9b6ee"].map(col));
      for (let q = 0; q < 5; q++) leaf(hang, along(p, n, 0.18), norm([Math.cos(q * 1.257), 0.5, Math.sin(q * 1.257)]), n, 0.11, 0.08, c);
    }
  });
  out.push(hang.done());
  // a tail: a hank of roots
  const tail = new Buf("bark");
  for (let i = 0; i < 9; i++) pipe(tail, curve([[4.0, 9.5 + jit(r, 0.2), jit(r, 0.2)], [4.8, 8.9, jit(r, 0.3)], [5.1 + jit(r, 0.2), 7.6, jit(r, 0.4)], [4.9 + jit(r, 0.5), 5.8 + jit(r, 0.8), jit(r, 0.7)]], 5), curve1([0.16, 0.12, 0.08, 0.015], 5), 6, (t) => mix(SLATE_D, col("#9a8a5e"), t));
  out.push(tail.done());
  // places on its back where things can stand
  const back: V3[] = [];
  for (const [x, z] of [[-1.9, 0.25], [0.3, -0.35], [1.7, 0.5], [2.9, -0.2], [-0.8, 0.7], [0.9, 0.75], [-3.0, -0.2]]) {
    let y = 13;
    while (y > 8 && k.at(x, y, z) > 0) y -= 0.04;
    back.push([x, y - 0.03, z]);
  }
  void clamp;
  return { meshes: out, back, eye };
}

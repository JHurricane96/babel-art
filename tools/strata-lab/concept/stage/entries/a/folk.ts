// Who is here: people, animals, and the small folk of the wood. Each is sculpted for its one place
// in the picture and faces +x until it is turned.
import { Buf, Clay, type Rnd, type V3, TAU, add, along, ball, box, clay, col, cross, curve, curve1, lathe, leaf, mix, mul, norm, pick, pipe, ramp, rng } from "./kit";
import type { MeshData } from "../../../models/types";

const SKIN = ["#e8b48c", "#b97a52", "#8a5638", "#f0c6a2", "#d49a6e"].map(col);

export type Person = {
  h?: number;
  skin?: number;
  hair?: string;
  coat: string;
  legs?: string;
  boots?: string;
  long?: number; // hem height, share of the whole
  hat?: "none" | "wide" | "hood" | "bobble" | "cap" | "bun";
  hatC?: string;
  scarf?: string;
  pack?: string;
  /** Hands, in body units (1 = the person's height), x forward, z to their right. */
  hands?: [V3, V3];
  step?: number; // feet apart, forward
  look?: number; // head tilt up, radians
  bow?: number; // lean forward
  sit?: boolean;
  cell?: number;
};
/** A small person, about four heads tall. Returns the hands' places too. */
export function person(seed: number, o: Person): { meshes: MeshData[]; hands: [V3, V3] } {
  const r = rng(seed),
    H = o.h ?? 1.6,
    k = new Clay(),
    u = (x: number, y: number, z: number): V3 => [x * H, y * H, z * H],
    skinC = SKIN[(o.skin ?? 0) % SKIN.length],
    legs = col(o.legs ?? "#4a4450"),
    boots = col(o.boots ?? "#5a3a26"),
    coat = col(o.coat),
    st = o.step ?? 0.05,
    bow = o.bow ?? 0,
    hem = o.long ?? 0.3,
    up = (y: number) => bow * Math.max(0, y - 0.35);
  if (o.sit) {
    for (const s of [-1, 1]) {
      k.cone(u(0, 0.12, s * 0.07), u(0.22, 0.14, s * 0.08), 0.065 * H, 0.055 * H, legs, 0.01);
      k.cone(u(0.22, 0.14, s * 0.08), u(0.27, -0.06, s * 0.08), 0.05 * H, 0.042 * H, legs, 0.02);
      k.egg(u(0.3, -0.08, s * 0.08), u(0.08, 0.04, 0.045), boots, 0.01);
    }
  } else
    for (const s of [-1, 1]) {
      const fx = s * st;
      k.cone(u(0, 0.36, s * 0.06), u(fx * 0.6 + 0.01, 0.19, s * 0.07), 0.065 * H, 0.052 * H, legs, 0.01);
      k.cone(u(fx * 0.6 + 0.01, 0.19, s * 0.07), u(fx, 0.06, s * 0.075), 0.052 * H, 0.05 * H, legs, 0.02);
      k.cone(u(fx, 0.13, s * 0.075), u(fx, 0.045, s * 0.075), 0.058 * H, 0.056 * H, boots, 0.005);
      k.egg(u(fx + 0.045, 0.038, s * 0.078), u(0.09, 0.042, 0.05), boots, 0.02 * H);
    }
  const y0 = o.sit ? 0.1 : 0;
  const base = o.sit ? 0.12 : hem;
  // the coat: a bell from the neck to the hem
  k.cone(u(up(0.7), 0.7 - y0 * 0.5, 0), u(-0.005, base + 0.05, 0), 0.085 * H, 0.16 * H, coat, 0.01);
  k.egg(u(-0.005, base + 0.035, 0), u(0.175, 0.05, 0.175), mul(coat, 0.82), 0.02 * H);
  k.egg(u(up(0.66), 0.665 - y0 * 0.5, 0), u(0.09, 0.07, 0.125), coat, 0.03 * H);
  const sh = 0.665 - y0 * 0.5,
    hands = o.hands ?? [[0.05, 0.36, -0.2], [0.05, 0.36, 0.2]];
  const out: [V3, V3] = [u(...hands[0]), u(...hands[1])];
  hands.forEach((h, i) => {
    const s = i ? 1 : -1,
      a: V3 = [up(0.66), sh, s * 0.105],
      m = add(mix(a, h, 0.5), [-0.02, -0.035, s * 0.03]);
    k.cone(u(...a), u(...m), 0.05 * H, 0.046 * H, coat, 0.02 * H);
    k.cone(u(...m), u(...mix(m, h, 0.8)), 0.046 * H, 0.05 * H, coat, 0.01);
    k.egg(u(...h), 0.036 * H, skinC, 0.008);
  });
  // the head
  const hx = up(0.85) + 0.01,
    hy = 0.835 - y0 * 0.5,
    t = o.look ?? 0,
    F: V3 = [Math.cos(t), Math.sin(t), 0],
    U: V3 = [-Math.sin(t), Math.cos(t), 0],
    P = (f: number, q: number, z: number): V3 => {
      const v = along([hx, hy, 0], F, f, U, q);
      return u(v[0], v[1], z);
    };
  k.cone(u(up(0.7), 0.7 - y0 * 0.5, 0), P(0, -0.05, 0), 0.045 * H, 0.045 * H, skinC, 0.01);
  k.egg(P(0.005, 0, 0), u(0.112, 0.118, 0.108), skinC, 0.01, F, U);
  k.egg(P(0.113, -0.015, 0), 0.017 * H, mix(skinC, col("#e07a5a"), 0.3), 0.015 * H);
  const hair = col(o.hair ?? "#3a2618"),
    hatC = col(o.hatC ?? o.coat),
    hat = o.hat ?? "none";
  if (hat !== "hood") {
    k.egg(P(-0.03, 0.028, 0), u(0.112, 0.112, 0.121), hair, 0.008, F, U);
    k.egg(P(-0.045, -0.05, 0), u(0.085, 0.07, 0.112), hair, 0.03 * H, F, U);
    k.egg(P(0.06, 0.085, 0.02), u(0.07, 0.034, 0.085), hair, 0.02 * H, F, U);
  }
  if (hat === "bun") k.egg(P(-0.07, 0.13, 0), 0.052 * H, hair, 0.01);
  if (hat === "wide") {
    k.egg(P(-0.01, 0.07, 0), u(0.23, 0.02, 0.23), hatC, 0.01, F, U);
    k.egg(P(-0.015, 0.105, 0), u(0.105, 0.075, 0.105), hatC, 0.02 * H, F, U);
  }
  if (hat === "bobble" || hat === "cap") {
    k.egg(P(-0.02, 0.065, 0), u(0.12, 0.092, 0.122), hatC, 0.005, F, U);
    k.egg(P(-0.012, 0.035, 0), u(0.128, 0.028, 0.13), mix(hatC, [1, 1, 1], 0.35), 0.005, F, U);
    if (hat === "bobble") k.egg(P(-0.035, 0.175, 0), 0.04 * H, col("#fff2dc"), 0.004);
    else k.egg(P(0.1, 0.045, 0), u(0.075, 0.014, 0.08), hatC, 0.01, F, U);
  }
  if (hat === "hood") {
    k.egg(P(-0.025, 0.012, 0), u(0.135, 0.14, 0.132), hatC, 0.005, F, U);
    k.cone(P(-0.06, 0.08, 0), P(-0.17, 0.13, 0), 0.075 * H, 0.012 * H, hatC, 0.05 * H);
    k.egg(P(0.1, -0.012, 0), u(0.085, 0.088, 0.083), skinC, 0.01, F, U).cut();
    k.egg(P(0.028, -0.012, 0), u(0.082, 0.09, 0.085), skinC, 0.004, F, U);
  }
  if (o.scarf) {
    k.egg(u(up(0.73), 0.735 - y0 * 0.5, 0), u(0.095, 0.04, 0.1), o.scarf, 0.008);
    k.chain(curve([u(up(0.7) - 0.08, 0.73 - y0 * 0.5, 0.03), u(-0.17, 0.72, 0.05), u(-0.28, 0.66, 0.04), u(-0.38, 0.69, 0.06)], 3), curve1([0.026, 0.03, 0.03, 0.02].map((q) => q * H), 3), o.scarf, 0.01);
  }
  if (o.pack) {
    k.egg(u(-0.14, 0.55, 0), u(0.075, 0.12, 0.1), o.pack, 0.006);
    k.cone(u(-0.15, 0.69, -0.12), u(-0.15, 0.69, 0.12), 0.036 * H, 0.036 * H, "#8fa3a0", 0.004);
  }
  const m = clay(k, u(-0.45, -0.16, -0.42), u(0.62, 1.1, 0.42), o.cell ?? 0.021 * (H / 1.25));
  const e = new Buf();
  for (const s of [-1, 1]) ball(e, P(0.102, 0.012, s * 0.044), [0.009 * H, 0.016 * H, 0.011 * H], col("#231712"), 8);
  void r;
  return { meshes: [m, e.done()], hands: out };
}

/** A lantern hung from `p`: the light in it is its own mesh. */
export function lantern(p: V3, s = 1, c = "#ffb347", glow = 1): MeshData[] {
  const b = new Buf(),
    g = new Buf("emissive"),
    iron = col("#3a332c"),
    y = p[1] - 0.09 * s;
  pipe(b, [p, [p[0], y, p[2]]], [0.008 * s, 0.008 * s], 4, () => iron);
  lathe(b, [p[0], y - 0.06 * s, p[2]], [[0.085 * s, 0], [0.07 * s, 0.02 * s], [0.02 * s, 0.06 * s], [0.004, 0.065 * s]], 8, () => iron);
  lathe(b, [p[0], y - 0.27 * s, p[2]], [[0.0, 0], [0.07 * s, 0.0], [0.07 * s, 0.025 * s], [0.0, 0.03 * s]], 8, () => iron);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + 0.4,
      q: V3 = [p[0] + Math.cos(a) * 0.066 * s, 0, p[2] + Math.sin(a) * 0.066 * s];
    pipe(b, [[q[0], y - 0.25 * s, q[2]], [q[0], y - 0.05 * s, q[2]]], [0.006 * s, 0.006 * s], 4, () => iron);
  }
  ball(g, [p[0], y - 0.15 * s, p[2]], [0.052 * s, 0.085 * s, 0.052 * s], mul(col(c), 0.55 + 0.45 * glow), 10);
  return [b.done(), g.done()];
}

export function dog(): MeshData[] {
  const k = new Clay(),
    W = "#f2e6d0",
    B = "#b06a34";
  // sitting, looking up
  k.egg([-0.05, 0.2, 0], [0.15, 0.17, 0.12], W);
  k.cone([-0.02, 0.22, 0], [0.09, 0.42, 0], 0.12, 0.085, W, 0.05);
  k.egg([-0.1, 0.25, 0], [0.12, 0.13, 0.115], B, 0.04);
  for (const s of [-1, 1]) {
    k.cone([0.08, 0.3, s * 0.055], [0.12, 0.03, s * 0.06], 0.04, 0.03, W, 0.03);
    k.egg([0.15, 0.025, s * 0.06], [0.05, 0.026, 0.034], W, 0.01);
    k.egg([-0.06, 0.09, s * 0.1], [0.1, 0.085, 0.05], W, 0.03);
    k.egg([0.05, 0.03, s * 0.12], [0.07, 0.03, 0.035], W, 0.02);
  }
  const f: V3 = norm([1, 0.35, 0]),
    u: V3 = [-f[1], f[0], 0],
    P = (a: number, b: number, z: number): V3 => [0.11 + f[0] * a + u[0] * b, 0.49 + f[1] * a + u[1] * b, z];
  k.egg(P(0, 0, 0), [0.1, 0.09, 0.09], W, 0.03, f, u);
  k.cone(P(0.05, -0.02, 0), P(0.16, -0.025, 0), 0.05, 0.036, W, 0.02);
  k.egg(P(0.195, -0.008, 0), 0.02, "#2a1c18", 0.004);
  for (const s of [-1, 1]) {
    k.egg(P(0.02, 0.03, s * 0.05), [0.06, 0.06, 0.045], B, 0.01, f, u);
    k.cone(P(-0.03, 0.07, s * 0.075), P(-0.07, 0.0, s * 0.125), 0.034, 0.02, B, 0.01);
    k.egg(P(0.082, 0.028, s * 0.046), 0.013, "#1d1310", 0.002);
  }
  k.chain(curve([[-0.17, 0.12, 0], [-0.27, 0.13, 0.03], [-0.33, 0.24, 0.05]], 4), curve1([0.04, 0.034, 0.018], 4), B, 0.03);
  k.cone([0.085, 0.4, -0.04], [0.085, 0.4, 0.04], 0.088, 0.088, "#3c7f8c", 0.002);
  return [clay(k, [-0.42, -0.02, -0.22], [0.4, 0.72, 0.22], 0.012)];
}

export function fox(): MeshData[] {
  const k = new Clay(),
    O = "#d9702a",
    W = "#f6ead6",
    D = "#3a2420";
  // standing, one paw up, head turned to look
  k.egg([0, 0.42, 0], [0.3, 0.125, 0.11], O);
  k.egg([0.2, 0.44, 0], [0.14, 0.135, 0.11], O, 0.06);
  k.egg([0.27, 0.42, 0], [0.1, 0.12, 0.09], W, 0.05);
  const legs: [V3, V3, V3][] = [
    [[0.2, 0.36, 0.07], [0.3, 0.24, 0.07], [0.25, 0.12, 0.07]],
    [[0.18, 0.36, -0.07], [0.19, 0.18, -0.07], [0.19, 0.03, -0.07]],
    [[-0.2, 0.38, 0.07], [-0.16, 0.22, 0.075], [-0.24, 0.03, 0.075]],
    [[-0.22, 0.38, -0.07], [-0.24, 0.22, -0.07], [-0.32, 0.03, -0.07]],
  ];
  for (const [a, b, c] of legs) {
    k.cone(a, b, 0.065, 0.038, O, 0.04);
    k.cone(b, c, 0.034, 0.026, D, 0.015);
    k.egg(add(c, [0.02, -0.005, 0]), [0.04, 0.022, 0.026], D, 0.01);
  }
  k.chain(curve([[-0.27, 0.44, 0], [-0.45, 0.4, 0.02], [-0.66, 0.42, 0.06], [-0.84, 0.54, 0.1]], 4), curve1([0.05, 0.095, 0.11, 0.05], 4), O, 0.05);
  k.egg([-0.88, 0.57, 0.11], [0.08, 0.065, 0.06], W, 0.05);
  // the head, turned toward us
  const f = norm([0.8, 0.04, -0.6]),
    s0 = norm(cross(f, [0, 1, 0])),
    u = cross(s0, f),
    P = (a: number, b: number, z: number): V3 => along([0.33, 0.62, -0.02], f, a, u, b, s0, z);
  k.cone([0.24, 0.48, 0], P(-0.02, -0.02, 0), 0.1, 0.075, O, 0.05);
  k.egg(P(0, 0, 0), [0.1, 0.088, 0.118], O, 0.03, f, u);
  k.cone(P(0.05, -0.03, 0), P(0.185, -0.055, 0), 0.055, 0.02, O, 0.03);
  k.egg(P(0.2, -0.05, 0), 0.019, D, 0.004);
  for (const s of [-1, 1]) {
    k.egg(P(0.05, -0.052, s * 0.062), [0.075, 0.03, 0.04], W, 0.03, f, u);
    k.cone(P(-0.02, 0.05, s * 0.07), P(-0.03, 0.15, s * 0.112), 0.05, 0.008, O, 0.012);
    k.cone(P(0.012, 0.075, s * 0.08), P(-0.006, 0.13, s * 0.105), 0.024, 0.006, W, 0.004);
    k.egg(P(-0.03, 0.152, s * 0.113), 0.016, D, 0.012);
    k.egg(P(0.09, 0.012, s * 0.052), [0.012, 0.017, 0.013], "#160d0a", 0.002);
  }
  k.cone(P(0.1, -0.075, 0), P(0.165, -0.075, 0), 0.026, 0.014, W, 0.008);
  return [clay(k, [-1.02, -0.02, -0.25], [0.66, 0.9, 0.32], 0.014)];
}

export function heron(): MeshData[] {
  const k = new Clay(),
    G = "#a3aaa8",
    W = "#eef0ea",
    D = "#2c3440";
  k.egg([0, 0.92, 0], [0.32, 0.15, 0.13], G, 0, norm([1, 0.28, 0]), norm([-0.28, 1, 0]));
  k.cone([-0.2, 0.88, 0], [-0.46, 0.76, 0], 0.09, 0.03, mul(col(G), 0.75), 0.06);
  k.chain(curve([[0.22, 1.0, 0], [0.36, 1.14, 0], [0.27, 1.34, 0], [0.3, 1.52, 0], [0.42, 1.58, 0]], 5), curve1([0.09, 0.05, 0.036, 0.036, 0.045], 5), W, 0.06, 0.01);
  k.egg([0.44, 1.585, 0], [0.075, 0.045, 0.042], W, 0.02);
  k.cone([0.5, 1.58, 0], [0.76, 1.53, 0], 0.024, 0.005, "#e39a3a", 0.005);
  k.cone([0.42, 1.615, 0], [0.18, 1.63, 0], 0.022, 0.004, D, 0.01);
  k.cone([0.03, 0.82, 0.05], [0.05, 0.42, 0.05], 0.03, 0.016, "#c98a4a", 0.02);
  k.cone([0.05, 0.42, 0.05], [0.0, -0.4, 0.05], 0.016, 0.014, "#c98a4a", 0.005);
  k.cone([0.03, 0.82, -0.05], [0.12, 0.6, -0.05], 0.03, 0.016, "#c98a4a", 0.02);
  k.cone([0.12, 0.6, -0.05], [0.0, 0.38, -0.05], 0.016, 0.012, "#c98a4a", 0.005);
  k.egg([0.475, 1.598, 0.036], 0.01, "#15100c", 0.001);
  return [clay(k, [-0.55, -0.45, -0.2], [0.82, 1.72, 0.2], 0.013)];
}

export function duck(small = false, drake = false): MeshData[] {
  const k = new Clay(),
    B = small ? "#ecd06a" : drake ? "#b9b2a2" : "#9a7550",
    h = small ? "#e2c050" : drake ? "#1f6a4e" : "#7d5a3a";
  k.egg([0, 0.05, 0], [0.22, 0.1, 0.12], B);
  k.cone([-0.15, 0.08, 0], [-0.27, 0.15, 0], 0.07, 0.02, mul(col(B), 0.7), 0.05);
  k.egg([0.12, 0.06, 0], [0.11, 0.1, 0.1], drake ? "#6e3a28" : B, 0.05);
  k.cone([0.15, 0.1, 0], [0.19, 0.24, 0], small ? 0.06 : 0.05, 0.05, h, 0.03);
  k.egg([0.21, 0.26, 0], small ? [0.08, 0.075, 0.07] : [0.072, 0.06, 0.055], h, 0.02);
  k.cone([0.26, 0.25, 0], [0.35, 0.235, 0], 0.026, 0.018, "#e5a13a", 0.008);
  for (const s of [-1, 1]) {
    k.egg([-0.04, 0.1, s * 0.09], [0.15, 0.06, 0.045], mul(col(B), 0.86), 0.01);
    k.egg([0.245, 0.275, s * 0.045], 0.01, "#15100c", 0.001);
  }
  return [clay(k, [-0.32, -0.08, -0.17], [0.4, 0.36, 0.17], 0.012)];
}

export function frog(): MeshData[] {
  const k = new Clay(),
    G = "#6f9a3a",
    W = "#dfe0a8";
  k.cone([-0.09, 0.05, 0], [0.05, 0.1, 0], 0.055, 0.06, G);
  k.egg([0.05, 0.075, 0], [0.06, 0.045, 0.06], W, 0.02);
  k.egg([0.085, 0.125, 0], [0.06, 0.04, 0.062], G, 0.02);
  for (const s of [-1, 1]) {
    k.egg([0.085, 0.165, s * 0.038], 0.024, G, 0.012);
    k.egg([0.098, 0.17, s * 0.05], 0.016, "#1a140c", 0.001);
    k.egg([-0.06, 0.05, s * 0.07], [0.075, 0.04, 0.032], G, 0.015);
    k.egg([0.0, 0.012, s * 0.09], [0.06, 0.012, 0.025], G, 0.008);
    k.cone([0.05, 0.07, s * 0.05], [0.085, 0.012, s * 0.07], 0.02, 0.013, G, 0.01);
  }
  return [clay(k, [-0.18, -0.02, -0.14], [0.18, 0.22, 0.14], 0.008)];
}

export function owl(): MeshData[] {
  const k = new Clay();
  k.egg([0, 0.24, 0], [0.14, 0.22, 0.15], "#b59468");
  k.egg([0.05, 0.22, 0], [0.11, 0.17, 0.11], "#f0dfc0", 0.02);
  k.egg([0.0, 0.47, 0], [0.13, 0.12, 0.15], "#a5845a", 0.03);
  for (const s of [-1, 1]) {
    k.egg([0.085, 0.48, s * 0.06], [0.05, 0.065, 0.062], "#f4e8d0", 0.006);
    k.egg([0.125, 0.48, s * 0.055], [0.02, 0.028, 0.028], "#1c130e", 0.002);
    k.cone([-0.01, 0.56, s * 0.09], [-0.02, 0.65, s * 0.12], 0.035, 0.008, "#7d5f3c", 0.02);
    k.egg([-0.03, 0.24, s * 0.12], [0.1, 0.19, 0.05], "#7d5f3c", 0.02);
  }
  k.cone([0.13, 0.45, 0], [0.15, 0.41, 0], 0.018, 0.006, "#dba23c", 0.004);
  return [clay(k, [-0.2, -0.02, -0.22], [0.2, 0.7, 0.22], 0.014)];
}

/** A bird on the wing: `flap` -1 down to 1 up. */
export function bird(b: Buf, p: V3, a: number, s: number, flap: number, c: V3) {
  const f: V3 = [Math.cos(a), 0.05, -Math.sin(a)],
    q: V3 = [Math.sin(a), 0, Math.cos(a)],
    P = (x: number, y: number, z: number) => along(p, f, x * s, [0, 1, 0], y * s, q, z * s),
    n: V3 = [0, 1, 0.2];
  const T = (x: V3, y: V3, z: V3, k = 1) => b.tri(b.v(x, mul(c, k), n), b.v(y, mul(c, k), n), b.v(z, mul(c, k), n));
  T(P(0.5, 0, 0), P(-0.45, 0.02, 0.1), P(-0.45, 0.02, -0.1), 0.9);
  T(P(-0.35, 0.02, 0), P(-0.75, 0.02, 0.14), P(-0.75, 0.02, -0.14), 0.8);
  T(P(0.5, 0, 0), P(0, -0.12, 0), P(-0.45, 0.02, 0), 0.8);
  for (const z of [-1, 1]) {
    T(P(0.28, 0.03, z * 0.05), P(-0.18, 0.03, z * 0.05), P(0.1, 0.42 * flap, z * 0.62));
    T(P(-0.18, 0.03, z * 0.05), P(0.1, 0.42 * flap, z * 0.62), P(-0.16, 0.4 * flap, z * 0.6));
    T(P(0.1, 0.42 * flap, z * 0.62), P(-0.16, 0.4 * flap, z * 0.6), P(-0.28, 0.3 * flap, z * 1.25), 0.85);
  }
}

/** One of the small folk: a seed with legs, a face, a hat of whatever it found, and something to carry. */
export function mote(seed: number, hat: "acorn" | "toadstool" | "leaf" | "husk" | "bell" | "snail", body: string, o: { step?: number; arm?: V3; look?: number } = {}): { meshes: MeshData[]; hand: V3 } {
  const r = rng(seed),
    k = new Clay(),
    B = col(body),
    st = o.step ?? 0.05,
    arm = o.arm ?? [0.12, 0.2, 0.12];
  k.egg([0, 0.19, 0], [0.105, 0.125, 0.105], B);
  for (const s of [-1, 1]) {
    k.cone([0, 0.1, s * 0.045], [s * st, 0.02, s * 0.05], 0.028, 0.022, mul(B, 0.7), 0.02);
    k.egg([s * st + 0.015, 0.014, s * 0.05], [0.035, 0.016, 0.022], mul(B, 0.55), 0.008);
  }
  k.cone([0.03, 0.2, 0.09], arm, 0.02, 0.016, mul(B, 0.75), 0.015);
  k.cone([0.0, 0.2, -0.09], [0.06, 0.12, -0.15], 0.02, 0.016, mul(B, 0.75), 0.015);
  k.egg([0.055, 0.2, 0], [0.062, 0.068, 0.078], mix(B, col("#fff1d6"), 0.72), 0.01);
  const m = [clay(k, [-0.2, -0.02, -0.22], [0.26, 0.36, 0.26], 0.011)],
    b = new Buf(),
    f = new Buf("foliage"),
    c: V3 = [-0.005, 0.27, 0];
  for (const s of [-1, 1]) ball(b, [0.113, 0.215, s * 0.032], [0.008, 0.014, 0.011], col("#20140f"), 7);
  if (hat === "acorn") {
    lathe(b, c, [[0.125, -0.01], [0.128, 0.02], [0.105, 0.062], [0.05, 0.088], [0.014, 0.095], [0.013, 0.14], [0.004, 0.142]], 18, (t, a) => mix(col("#6a4526"), col("#b98a4e"), (Math.sin(a * 100) * Math.sin(t * 40) + 1) / 2));
  } else if (hat === "toadstool") {
    lathe(b, c, [[0.0, -0.005], [0.17, 0.0], [0.178, 0.02], [0.15, 0.07], [0.085, 0.115], [0.0, 0.13]], 20, (t) => (t < 0.3 ? col("#f3e3c8") : col("#cf3b2c")));
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4,
        q = 0.05 + 0.1 * r();
      ball(b, [c[0] + Math.cos(a) * q, c[1] + 0.122 - q * q * 3.3, c[2] + Math.sin(a) * q], [0.017, 0.01, 0.017], col("#fff3e0"), 6);
    }
  } else if (hat === "leaf") {
    for (let i = 0; i < 7; i++) leaf(f, [c[0], c[1] + 0.05, c[2]], norm([Math.cos(i * 0.9), -0.35, Math.sin(i * 0.9)]), [0, 1, 0], 0.21, 0.13, pick(r, ["#e2a032", "#d2662a", "#efc552"].map(col)));
    pipe(b, [[c[0], c[1] + 0.04, c[2]], [c[0] - 0.02, c[1] + 0.13, c[2] + 0.01]], [0.009, 0.005], 5, () => col("#7a4a24"));
  } else if (hat === "husk") {
    ball(b, [c[0], c[1] - 0.005, c[2]], [0.122, 0.07, 0.122], col("#7f9a3a"), 14);
    for (let i = 0; i < 46; i++) {
      const y = r(),
        a = r() * TAU,
        h = Math.sqrt(1 - y * y),
        d: V3 = [Math.cos(a) * h, y, Math.sin(a) * h],
        p = add(c, [d[0] * 0.118, d[1] * 0.068, d[2] * 0.118]);
      pipe(b, [p, along(p, d, 0.05)], [0.007, 0.001], 3, () => col("#b9c45e"));
    }
  } else if (hat === "bell") {
    lathe(b, [c[0], c[1] - 0.01, c[2]], [[0.15, -0.005], [0.115, 0.025], [0.095, 0.09], [0.05, 0.135], [0.01, 0.145], [0.008, 0.19]], 18, (t) => ramp(["#c9b6ee", "#8d72cf", "#5e4aa0"].map(col), t), (a) => 1 + 0.07 * Math.cos(a * 6));
  } else {
    const ps: V3[] = [],
      rs: number[] = [];
    for (let i = 0; i < 34; i++) {
      const a = i * 0.42,
        q = 0.085 * (1 - i / 36);
      ps.push([c[0] - 0.01 + Math.cos(a) * q, c[1] + 0.045 + Math.sin(a) * q, c[2] + 0.02 - 0.0025 * i]);
      rs.push(0.05 * (1 - i / 38));
    }
    pipe(b, ps, rs, 9, (t) => mix(col("#d9a877"), col("#7a4a34"), (Math.sin(t * 60) + 1) / 2));
  }
  return { meshes: [...m, b.done(), f.done()], hand: arm };
}

/** A rowing boat, bow to +x. */
export function boat(): MeshData[] {
  const b = new Buf(),
    L = 1.75,
    W = (t: number) => 0.62 * Math.sin(Math.PI * Math.min(1, 0.16 + 0.84 * (1 - Math.abs(t) ** 2.4)) * 0.5) * (1 - Math.abs(t) ** 6 * 0.85),
    top = (t: number) => 0.36 + 0.24 * t * t + (t > 0 ? 0.12 * t ** 3 : 0),
    strakes = 5;
  for (let s = 0; s < strakes; s++) for (const z of [-1, 1]) for (const inner of [0, 1]) {
    let last: [number, number] | null = null;
    for (let i = 0; i <= 20; i++) {
      const t = -1 + i / 10,
        q = (u: number, o: number): V3 => {
          const a = (u * Math.PI) / 2;
          return [t * L * (0.92 + 0.08 * u), -0.1 + (top(t) + 0.1) * (1 - Math.cos(a)) ** 0.8, z * (W(t) * Math.sin(a) + o)];
        },
        lo = q(s / strakes, inner ? -0.03 : 0),
        hi = q((s + 1) / strakes, inner ? -0.03 : 0.018),
        c = mul(mix(col("#3f7f86"), col("#d9cba6"), s === strakes - 1 ? 1 : 0), (inner ? 0.7 : 0.88) + 0.05 * (s % 2) * 2),
        n: V3 = norm([0, inner ? 0.4 : -0.1 + s * 0.05, z * (inner ? -1 : 1)]),
        row: [number, number] = [b.v(lo, inner ? col("#9a7448") : c, n), b.v(hi, inner ? col("#a9824f") : c, n)];
      if (last) b.quad(last[0], row[0], row[1], last[1]);
      last = row;
    }
  }
  for (const x of [-0.95, 0, 0.9]) box(b, [x, 0.27, 0], [0.13, 0.02, W(x / L) * 0.86], col("#b98f58"));
  return [b.done()];
}

export type { Rnd };

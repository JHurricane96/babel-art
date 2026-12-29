// People. A walker is posed by rule like the animals: `gait` says what the legs are doing, `arms` what
// the hands are doing, and `phase` (0 to 1) where they are in it. Far off, what tells one from another
// is large: the colour of the coat, a pack, a staff, a hat or a hood. Near, it is the clothes: cloth is
// a sheet with folds in it, and collars, cuffs, belts and boots are made as separate things. There
// are no features on a face, by the owner's rule: it is a plain shape in shade.

import { Mesh, type V3, UP, add, along, clamp, cross, dot, hex, lerp, mix, mul, norm, rng, smooth, sub, tone, tube } from "./mesh";
import { type Ring, loft, reach, setFine } from "./creature";
import { basket } from "./boat";
import { box, drift, face as flatFace, pole, site } from "./build";
import { hash, num } from "./tree";
import type { MeshData, Model, Params } from "./types";

/** The four walkers of the owner's pictures are told apart by these. */
const COATS: Record<string, string> = { red: "#a5372b", blue: "#34578d", yellow: "#c9992b", green: "#4b6f37" };

/**
 * A walker, about 1.7 m, facing +x. `gait` "stand", "walk" (one stride of 1 m to a phase of 0 to 1)
 * or "sit" (on something `seat` metres high, 0.45 if not given); `arms` "down", "mend" (both hands up
 * in front, working), "haul" (pulling a rope hand over hand, leaning back) or "carry" (a basket in
 * front; `load` 0 for empty hands): `grips` below says where the hands are; `look` "up", "down" or
 * -1 to 1; `coat` "red", "blue", "yellow", "green" or "#rrggbb"; `pack`, `staff`, `lantern` 1 or 0
 * (pack and staff by seed if not given; the lantern's flame is its own mesh of kind "emissive");
 * `head` "hood", "hat", "cap" or "bare"; `cloak` 1 or 0 (by seed if not given): a cloak to mid-calf
 * that flares and swings with the stride, with the arms inside it unless they are busy; `scarf`,
 * `beard`, `apron` 1 or 0 (scarf and beard by seed); `trim` "#rrggbb": fur of that colour round the hood, at
 * the cuffs and the hem, and a coat that has seen years of use.
 */
export const walker: Model = (seed, P): MeshData[] => person(seed, P).out;

/** Where the same walker's two hands close, in its own frame: for a rope, a net or a rail put in them. */
export const grips = (seed: number, P: Params): V3[] => person(seed, { ...P, detail: 0 }).hands;

/**
 * How someone at work holds themselves (painted-folk.ts). In metres of a body 1.75 m tall: x ahead, y up, z to
 * their right. Left and right come as pairs, the right first.
 */
export interface Stance {
  /** For one who sits on the ground: the coat lies over no more of the legs than this (m from the hips); all of them, if not given. */
  lap?: number;
  hip: V3;
  /** How far the back is bent over (radians, at the shoulders), and which way the head tips from upright: down is more. */
  bend: number;
  head: number;
  /** How far the shoulders and the head are turned to the right (radians). */
  turn: number;
  face: number;
  /** The ankles, and how far each foot is tipped toe down (radians). */
  feet: [V3, V3];
  toes: [number, number];
  /** Where each hand closes. */
  hands: [V3, V3];
  /** How far each hand is closed: 1.6 (if not given) a fist round something, 0.45 hanging open. The points stay the same ones, so that one can go over into the other. */
  curl?: [number, number];
}
export interface Worker {
  stance: Stance;
  /** The head beside a grown one's (1): a child's is larger for its height. */
  headed?: number;
  /** A direction the arms never point in. */
  across?: V3;
  /** What they carry or work with. */
  more?(m: Mesh, k: Held): void;
}
export interface Held {
  detail: number;
  /** A place in their frame, scaled to their size; and one u metres up the spine from the hips. */
  at(x: number, y: number, z: number): V3;
  spine(u: number, x?: number, z?: number): V3;
  hands: V3[];
  size: number;
}
/** Someone at work, and how far a foot or a hand is from where it was meant to be (m). */
export const worker = (seed: number, P: Params, w: Worker): { mesh: MeshData; short: number } => {
  const o = person(seed, P, w);
  return { mesh: o.out[0], short: o.short };
};

/** A sheet of cloth: a grid over u and v (0 to 1), lit by its own folds. `out` is roughly which way it faces. */
function sheet(m: Mesh, nu: number, nv: number, p: (u: number, v: number) => V3, col: (u: number, v: number) => V3, out: (u: number, v: number) => V3, closed = true) {
  const id: number[][] = [],
    eu = 0.5 / nu,
    ev = 0.5 / nv,
    lo = (x: number) => (closed ? x : clamp(x));
  for (let j = 0; j <= nv; j++) {
    id.push([]);
    for (let i = 0; i < (closed ? nu : nu + 1); i++) {
      const u = i / nu,
        v = j / nv,
        o = out(u, v),
        g = cross(sub(p(lo(u + eu), v), p(lo(u - eu), v)), sub(p(u, clamp(v + ev)), p(u, clamp(v - ev))));
      let n = Math.hypot(...g) < 1e-9 ? norm(o) : norm(g);
      if (dot(n, o) < 0) n = mul(n, -1);
      id[j].push(m.v(p(u, v), col(u, v), n, 0, 1));
    }
  }
  const w = id[0].length;
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) m.quad(id[j][i], id[j][(i + 1) % w], id[j + 1][(i + 1) % w], id[j + 1][i]);
}

/** A smooth curve through rows of numbers; t from 0 to 1 over all of them. */
function through(rows: number[][]): (t: number) => number[] {
  return (t) => {
    const x = clamp(t) * (rows.length - 1),
      i = Math.min(rows.length - 2, Math.floor(x)),
      f = x - i,
      G = (k: number) => rows[clamp(k, 0, rows.length - 1)],
      [a, b, c, d] = [G(i - 1), G(i), G(i + 1), G(i + 2)];
    return b.map((_, q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * f + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * f * f + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * f * f * f));
  };
}

function person(seed: number, P: Params, W?: Worker): { out: MeshData[]; hands: V3[]; short: number } {
  const S = W?.stance;
  let short = 0;
  const R = rng(seed),
    detail = clamp(Math.round(num(P, "detail", 1)), 0, 2),
    fine = detail === 2,
    sides = [5, 7, 10][detail];
  // everything the seed decides, drawn in a fixed order
  const r = Array.from({ length: 20 }, () => R());
  const k = num(P, "height", 1.62 + 0.2 * r[0]) / 1.75,
    names = Object.keys(COATS),
    coatName = typeof P.coat === "string" ? P.coat : names[Math.floor(r[1] * 4)],
    coat = hex(coatName.startsWith("#") ? coatName : (COATS[coatName] ?? COATS.red)),
    skin = mix(hex("#e2b896"), hex("#8c5c3e"), r[2]),
    hair = mix(hex("#2a2019"), hex("#9a7444"), r[3] * r[3]),
    // a skirt to the calf, of its own colour, under a bodice (and another under it)
    skirt = P.skirt ? hex(String(P.skirt)) : null,
    trousers = skirt ? tone(skirt, 0.92) : P.trousers ? hex(String(P.trousers)) : mix(hex("#473d35"), hex("#6d5e4b"), r[4]),
    boot = hex("#35271e"),
    leather = mix(hex("#7a5a3a"), hex("#5e4630"), r[5]),
    blanket = mix(hex("#7d8a8c"), hex("#b89a5a"), r[6]),
    kerchief = P.kerchief ? hex(String(P.kerchief)) : null,
    wool = kerchief ?? [hex("#8a3f33"), hex("#c2b48f"), hex("#46606b"), hex("#7d7a4a"), hex("#5b4a5c")][Math.floor(r[13] * 5)],
    flag = (name: string, d: boolean) => (P[name] === undefined ? d : Number(P[name]) > 0),
    task = P.arms === "mend" || P.arms === "haul" || P.arms === "carry" ? P.arms : "down",
    busy = task !== "down" || !!S,
    pack = flag("pack", r[7] < 0.7),
    lantern = flag("lantern", false) && !busy,
    staff = flag("staff", r[8] < 0.4) && !busy,
    cloak = flag("cloak", r[12] < 0.6),
    headKind = typeof P.head === "string" ? P.head : r[9] < 0.45 ? "hood" : r[9] < 0.75 ? "hat" : "bare",
    hood = headKind === "hood",
    scarf = flag("scarf", r[14] < 0.45) && !hood,
    beard = flag("beard", r[15] < 0.35),
    apron = flag("apron", false) && !cloak,
    hat = P.brim ? hex(String(P.brim)) : mix(hex("#5a4a38"), hex("#c7ad6c"), r[10] < 0.5 ? 0 : 1),
    look = S ? 0 : P.look === "up" ? 0.7 : P.look === "down" ? -0.7 : clamp(num(P, "look", task === "mend" ? -0.3 : 0), -1, 1);
  const gait = P.gait === "walk" || P.gait === "sit" ? P.gait : "stand",
    walk = gait === "walk",
    sit = gait === "sit",
    pull = task === "haul" && gait === "stand",
    ph = ((num(P, "phase", r[11]) % 1) + 1) % 1,
    w2 = ph * 6.283;

  setFine(detail);
  const m = new Mesh("solid"),
    glow = new Mesh("emissive");
  const seat = num(P, "seat", 0.45),
    hipY = S ? S.hip[1] : sit ? seat + 0.09 : walk ? 0.875 - 0.025 * Math.cos(2 * w2) : pull ? 0.84 : 0.9, // highest over the standing leg, which is then nearly straight
    lean = S ? 0 : walk ? 0.07 : sit ? (task === "mend" ? 0.12 : 0.05) : pull ? -0.2 - 0.05 * Math.sin(w2) : task === "mend" ? 0.06 : 0.015;
  const P3 = (x: number, y: number, z = 0): V3 => [x * k, y * k, z * k],
    /** A place u metres up the spine from the hips. */
    bent = S && spineOf(S, W?.headed ?? 1),
    sp = (u: number, x = 0, z = 0): V3 => (bent ? P3(...bent(u, x, z)) : P3(u * lean + x, hipY + u, z)),
    ring = (c: V3, w: number, h: number, col?: V3): Ring => ({ c, w: w * k, h: h * k, col }),
    plain = (c: V3) => (_i: number, _a: number, own: V3) => own ?? c,
    Z: V3 = [0, 0, 1],
    /** Cloth is never one flat colour: it is worn, and the weave catches light unevenly. */
    fur = P.trim ? hex(String(P.trim)) : null,
    worn = (c0: V3, a: number, y: number, c = fur ? used(c0, a, y) : c0) => (detail === 0 ? c : tone(c, 0.93 + 0.14 * drift(seed + 3, a * 9, y * 14) + (fine ? 0.05 * (hash(seed, Math.round(a * 90), Math.round(y * 90)) - 0.5) : 0))),
    strap = (pts: V3[], w: number, c: V3) => tube(m, { p: pts, r: pts.map(() => w * k), w: pts.map(() => 0) }, fine ? 5 : 3, () => c, {});

  /** Darker and dirtier toward the hem, rubbed pale at the shoulders, and no two hides of it quite alike. */
  function used(c: V3, a: number, y: number): V3 {
    const patch = drift(seed + 31, a * 2.3, y * 3.1) - 0.5;
    return tone(mix(mix(c, hex("#4a4036"), 0.55 * smooth(0.02, -0.5, y + 0.12 * patch)), hex("#a8997f"), 0.26 * smooth(0.3, 0.5, y + 0.2 * patch)), 1 + 0.26 * patch);
  }
  /** A roll of fur along a line: thick, and uneven. */
  function ruff(pts: V3[], w: number) {
    tube(m, { p: pts, r: pts.map((_, i) => w * k * (0.84 + 0.4 * hash(seed, i, 7))), w: pts.map(() => 0) }, fine ? 7 : 4, (i) => tone(fur!, 0.82 + 0.3 * hash(seed, Math.round(i * 7), 11)), {});
  }
  // legs: the feet are placed, the knees solved
  let kneeX = 0; // how far forward a knee comes: a cloak hangs over it
  const shins: [number, number][] = []; // places down both legs, from the hips
  const high = flag("high", r[16] < 0.55); // sea boots to below the knee, the tops turned down
  for (let i = 0; i < 2; i++) {
    const sd = i ? -1 : 1,
      z = sd * 0.095;
    let fx = i ? -0.05 : 0.06,
      fy = 0.08;
    if (S) [fx, fy] = S.feet[i];
    else if (sit) fx = 0.4 + (i ? 0.05 : -0.03);
    else if (pull) fx = i ? 0.02 : 0.3;
    else if (walk) {
      const p = (ph + i * 0.5) % 1,
        duty = 0.6;
      if (p < duty) fx = lerp(0.3, -0.3, p / duty);
      else {
        const s = (p - duty) / (1 - duty),
          e = s * s * (3 - 2 * s);
        fx = lerp(-0.3, 0.3, e);
        fy = 0.08 + 0.09 * Math.sin(Math.PI * s);
      }
    }
    const hipX = S ? S.hip[0] : 0,
      leg = reach([hipX, hipY], [fx, fy], 0.42, 0.41, 1),
      zf = S ? S.feet[i][2] : z * (busy && !walk && !sit ? 1.35 : 1),
      hip = P3(hipX, hipY, S ? S.hip[2] + z : z),
      kn = P3(leg.mid[0], leg.mid[1], lerp(z, zf, 0.5)),
      an = P3(leg.end[0], leg.end[1], zf);
    kneeX = Math.max(kneeX, leg.mid[0]);
    if (S) {
      short = Math.max(short, k * Math.hypot(leg.end[0] - fx, leg.end[1] - fy));
      for (let q = 0; q <= 16; q++) {
        const [a, b, t] = q < 8 ? [[hipX, hipY], leg.mid, q / 8] : [leg.mid, leg.end, q / 8 - 1];
        shins.push([lerp(a[0], b[0], t) - hipX, lerp(a[1], b[1], t) - hipY]);
      }
    }
    if (detail === 0) loft(m, [ring(hip, 0.082, 0.088), ring(kn, 0.06, 0.064), ring(an, 0.046, 0.05)], sides, Z, plain(trousers), trousers);
    else limb(m, [hip, kn, an], [0.084 * k, 0.062 * k, 0.04 * k], fine ? (S ? 12 : 22) : 6, fine ? (S ? 10 : 14) : 7, Z, seed + i, 0.05, (v, q) => worn(tone(trousers, 0.9 + 0.25 * q), v * 3, i));
    const [ax, ay] = leg.end,
      [ct, st] = S ? [Math.cos(S.toes[i]), Math.sin(S.toes[i])] : [1, 0],
      /** A place on the foot, from the ankle. */
      F = (x: number, y: number): V3 => (S ? P3(ax + x * ct + y * st, ay + y * ct - x * st, zf) : P3(ax + x, ay + y, zf));
    loft(m, [ring(F(-0.075, -0.03), 0.042, 0.045), ring(F(0.02, -0.022), 0.052, 0.055), ring(F(0.12, -0.045), 0.05, 0.034), ring(F(0.18, -0.052), 0.036, 0.024)], sides, UP, plain(boot), boot);
    if (detail > 0) {
      const top = high ? 0.62 : 0.24, // where the boot ends, up the shin
        B = add(an, mul(sub(kn, an), top)),
        C = add(an, mul(sub(kn, an), top + (high ? 0.16 : 0.08))),
        rb = high ? 0.079 : 0.069;
      limb(m, [add(an, [0, -0.03 * k, 0]), mix(an, B, 0.5), B], [0.056 * k, 0.064 * k, rb * k], fine ? (S ? 6 : 14) : 3, fine ? (S ? 10 : 14) : 7, Z, seed + 9 + i, 0.045, (v, q) => tone(boot, 0.9 + 0.35 * q + 0.15 * v));
      loft(m, [ring(B, rb - 0.004, rb - 0.004, tone(boot, 0.8)), ring(mix(B, C, 0.1), rb + 0.012, rb + 0.012), ring(C, rb + 0.008, rb + 0.008), ring(mix(B, C, 1.12), rb - 0.012, rb - 0.012, tone(boot, 0.5))], sides, Z, plain(tone(leather, 0.85)), tone(leather, 0.85));
      // the sole and its heel
      const sole = tone(boot, 0.55);
      loft(m, [ring(F(-0.02, -0.068), 0.034, 0.011), ring(F(0.05, -0.068), 0.047, 0.011), ring(F(0.13, -0.069), 0.048, 0.01), ring(F(0.187, -0.069), 0.032, 0.009)], sides, UP, plain(sole), sole);
      loft(m, [ring(F(-0.112, -0.062), 0.036, 0.016), ring(F(-0.07, -0.062), 0.042, 0.016), ring(F(-0.03, -0.062), 0.04, 0.016)], sides, UP, plain(sole), sole);
    }
  }

  // the coat or the cloak: the largest patch of colour, and what tells one walker from another.
  // Rows from the hem up: height, middle, half-depth, half-width, and how deep the folds are
  const swing = walk ? 0.03 * Math.sin(2 * w2) : 0,
    trail = walk ? -0.07 + 0.05 * Math.sin(2 * w2) : -0.02,
    sway = walk ? 0.03 * Math.sin(w2) : 0,
    open = walk ? 0.05 + 0.04 * Math.abs(Math.cos(w2 - 0.3)) : pull ? 0.07 : 0,
    // the cloth is pushed out by the knee that swings forward
    over = walk || pull ? Math.max(0, kneeX + 0.1 - (trail * 0.45 + open * 0.5 - 0.3 * lean + 0.235 + open * 0.9)) : 0;
  const shove = Math.max(0, kneeX + 0.085 - (0.165 + swing + open * 0.5));
  const upper = [
      [0.04, -0.01, 0.2, 0.262, 0.07],
      [0.3, -0.01, 0.172, 0.25, 0.035],
      [0.44, -0.005, 0.152, 0.246, 0.012],
      [0.51, 0, 0.125, 0.2, 0],
      [0.56, 0, 0.09, 0.12, 0],
      [0.6, 0, 0.068, 0.072, 0],
    ],
    coatTop = [
      [0.02, 0, 0.15, 0.188, 0.03],
      [0.15, 0, 0.142, 0.19, 0.035],
      [0.3, 0.004, 0.146, 0.206, 0.025],
      [0.43, 0.002, 0.136, 0.226, 0.01],
      [0.5, 0, 0.122, 0.204, 0],
      [0.55, 0, 0.09, 0.13, 0],
      [0.6, 0, 0.066, 0.07, 0],
    ];
  /** Cloth that hangs from the hips goes round both legs, wherever they are: a row of it, y metres above the hips. */
  const round = (y: number, x: number, d: number, w: number, f: number) => {
    let [a, b] = [x - d, x + d];
    for (const [px, py] of shins) {
      if (S?.lap !== undefined && Math.hypot(px, py) > S.lap) continue;
      const far = 0.085 - 0.9 * Math.abs(py - y);
      (a = Math.min(a, px - far)), (b = Math.max(b, px + far));
    }
    return [y, (a + b) / 2, ((b - a) / 2) * (b - a > 2 * d + 1e-6 ? 1.05 : 1), w, f];
  };
  const rows = S
    ? sit
      ? skirt
        ? [[-0.38, 0.17, 0.36, 0.25, 0.1], [-0.2, 0.17, 0.355, 0.262, 0.09], [-0.03, 0.165, 0.35, 0.262, 0.05], [0.07, 0.135, 0.31, 0.25, 0.04], [0.12, 0.05, 0.2, 0.215, 0.04], [0.17, 0.005, 0.148, 0.192, 0.03], ...coatTop.slice(2)]
        : [[-0.1, 0.12, 0.27, 0.25, 0.09], [-0.04, 0.1, 0.25, 0.245, 0.07], ...coatTop]
      : skirt
        ? [round(-0.63, -0.01, 0.25, 0.3, 0.15), round(-0.44, -0.005, 0.235, 0.285, 0.14), round(-0.24, 0, 0.195, 0.255, 0.1), round(-0.09, 0, 0.165, 0.215, 0.06), round(0.02, 0, 0.15, 0.188, 0.03), ...coatTop.slice(1)]
        : P.jacket
          ? [round(-0.1, 0, 0.158, 0.2, 0.03), round(-0.04, 0, 0.154, 0.194, 0.03), round(0.02, 0, 0.15, 0.188, 0.03), ...coatTop.slice(1)]
          : [round(-0.28, -0.005, 0.185, 0.235, 0.09), round(-0.13, 0, 0.168, 0.22, 0.07), round(0.02, 0, 0.15, 0.188, 0.03), ...coatTop.slice(1)]
    : cloak
    ? sit
      ? [[-0.3, 0.17, 0.4, 0.3, 0.1], [-0.14, 0.16, 0.41, 0.31, 0.09], [0.0, 0.14, 0.38, 0.3, 0.06], [0.07, 0.07, 0.29, 0.285, 0.05], [0.14, 0.01, 0.2, 0.265, 0.045], ...upper.slice(1)]
      : [
          [-0.62, trail + open * 0.5 + over * 0.35, 0.28 + open + over * 0.35, 0.36, 0.17],
          [-0.45, trail * 0.75 + open * 0.5 + over * 0.45, 0.262 + open * 0.95 + over * 0.45, 0.345, 0.16],
          [-0.22, trail * 0.35 + open * 0.4 + over * 0.45, 0.232 + open * 0.8 + over * 0.45, 0.305, 0.12],
          ...upper,
        ]
    : sit
      ? [[-0.1, 0.12, 0.27, 0.25, 0.09], [-0.04, 0.1, 0.25, 0.245, 0.07], ...coatTop]
      : [
          [-0.42, -0.02 + swing - (walk ? 0.03 : 0) + (pull ? 0.05 : 0) + shove * 0.5, 0.215 + open * 0.5 + shove * 0.5, 0.262, 0.11],
          [-0.22, -0.005 + (pull ? 0.02 : 0) + shove * 0.3, 0.19 + open * 0.3 + shove * 0.3, 0.236, 0.09],
          ...coatTop,
        ];
  const body = through(rows),
    nf = detail === 2 ? 13 : 6, // folds round the hem
    f1 = r[17] * 6.283,
    f2 = r[18] * 6.283,
    /** 0 in the bottom of a fold, 1 on its ridge. */
    pleat = (a: number, y: number) => {
      const s = Math.sin(nf * a + f1 + 0.8 * Math.sin(2 * a + f2) + (walk ? 1.2 * (0.3 - y) : 0.3 * y));
      return Math.pow(0.5 + 0.5 * s, 1.4);
    },
    // seated, the cloth ends on the seat behind and falls over the knees in front
    drop = (a: number, y: number) => (sit && y < 0 ? lerp(Math.max(y, cloak || skirt ? -0.1 : y), y, skirt ? smooth(-0.2, 0.4, Math.cos(a)) : smooth(0.35, 0.9, Math.cos(a))) : y),
    waist = sit && skirt ? 0.165 : 0.05, // where the belt is
    skin3 = (a: number, v: number, o = 0): V3 => {
      const [y, x, d, w, f] = body(v),
        q = (1 + f * (pleat(a, y) - 0.45)) * 1,
        rag = v < 0.001 ? 0.012 * Math.sin(5 * a + f2) : 0,
        [ca, sa] = [Math.cos(a), Math.sin(a)];
      return sp(drop(a, y) + rag, x + (d * q + o) * ca, (w * q + o) * sa + sway * clamp((0.1 - y) / 0.7));
    },
    // (one who is one of a village has a card's worth of triangles, not a portrait's)
    nu = [7, 18, S ? 40 : 66][detail],
    nv = [S ? 6 : 4, 9, S ? 20 : 30][detail],
    dye = (y: number) => (skirt && y < waist - 0.005 ? skirt : coat),
    lift = (v: number) => body(v)[0];
  sheet(
    m,
    nu,
    nv,
    (u, v) => skin3(u * 6.283, v),
    (u, v) => {
      const [y, , , , f] = body(v),
        a = u * 6.283,
        hem = v < 0.04 ? 0.82 : 1;
      return worn(tone(dye(y), (1 - 2.7 * f * (0.62 - pleat(a, y))) * hem * (0.94 + 0.08 * smooth(-0.5, 0.4, y))), u * 3, y);
    },
    // (bent double, a back faces the sky and not backward: out is away from the spine)
    (u, v) => { if ((S?.bend ?? 0) < 0.9) return [Math.cos(u * 6.283), 0.25, Math.sin(u * 6.283)]; const [y, x] = body(v); return norm(sub(skin3(u * 6.283, v), sp(y, x, 0))); },
  );
  // the dark inside, seen under the hem
  {
    const ps = Array.from({ length: nu }, (_, i) => add(skin3((i / nu) * 6.283, 0.03, -0.012), [0, 0.012, 0])),
      c = ps.reduce((a, b) => add(a, mul(b, 1 / nu)), [0, 0.02, 0] as V3),
      dk = tone(dye(-1), 0.3);
    for (let i = 0; i < nu; i++) flatFace(m, [c, ps[i], ps[(i + 1) % nu]], [0, -1, 0], dk);
  }
  const vAt = (y: number) => {
    // the row at a height above the hips
    let a = 0,
      b = 1;
    for (let q = 0; q < 14; q++) lift((a + b) / 2) < y ? (a = (a + b) / 2) : (b = (a + b) / 2);
    return (a + b) / 2;
  };
  /** A line drawn on the coat at angle a, between two heights. */
  const seam = (a: number, y0: number, y1: number, w: number, c: V3, n = fine ? 18 : 5) => strap(Array.from({ length: n + 1 }, (_, i) => skin3(a, lerp(vAt(y0), vAt(y1), i / n), 0.004)), w, c);
  if (fur) {
    const n = [7, 14, 32][detail];
    ruff(Array.from({ length: n + 1 }, (_, i) => skin3(((i % n) / n) * 6.283, 0.02, 0.004)), 0.03);
  }
  if (detail > 0) {
    const y0 = rows[0][0];
    if (cloak) {
      // the two edges of the cloak down the front, and the clasp
      seam(0.05, y0, 0.5, 0.009, tone(coat, 1.22));
      if (fine) seam(-0.04, y0, 0.5, 0.007, tone(coat, 0.45));
      if (fine) strap(Array.from({ length: nu + 1 }, (_, i) => skin3((i / nu) * 6.283, 0.006, 0.002)), 0.011, tone(coat, 0.8));
      const c = skin3(0, vAt(0.49), 0.012);
      pole(m, c, add(c, [0.014 * k, 0.004, 0]), 0.024 * k, 0.02 * k, hex("#a88b4e"), 8);
    } else {
      seam(0.1, skirt ? 0.06 : y0, 0.52, 0.008, tone(coat, 0.55));
      // buttons, a belt with its buckle, pocket flaps
      for (const y of fine ? (sit || skirt ? [0.42, 0.3, 0.18] : [0.42, 0.3, 0.18, -0.06, -0.18]) : [0.36, 0.2]) {
        const c = skin3(0.02, vAt(y), 0.002);
        pole(m, c, add(c, [0.012 * k, 0, 0]), 0.014 * k, 0.012 * k, hex("#b09a68"), 6);
      }
      const bv = vAt(waist),
        dv = vAt(waist + 0.024) - bv,
        belt = tone(leather, 0.72);
      if (!sit || fine) sheet(m, nu, 3, (u, v) => skin3(u * 6.283, bv + (v * 2 - 1) * dv, 0.012 - 0.008 * Math.abs(v * 2 - 1)), () => belt, (u) => [Math.cos(u * 6.283), 0, Math.sin(u * 6.283)]);
      const b = skin3(0, bv, 0.016);
      box(m, b, [0.004 * k, 0, 0], [0, 0.028 * k, 0], [0, 0, 0.026 * k], hex("#a88b4e"));
      if (fine && !sit && !skirt)
        for (const s of [-1, 1]) {
          const [p, q, u, w] = [skin3(s * 0.62, vAt(-0.08), 0.012), skin3(s * 1.12, vAt(-0.08), 0.012), skin3(s * 1.12, vAt(-0.14), 0.02), skin3(s * 0.62, vAt(-0.14), 0.02)],
            n = norm([Math.cos(0.87), 0, s * Math.sin(0.87)]);
          flatFace(m, [p, q, u, w], n, tone(coat, 1.12));
          strap([w, u], 0.006, tone(coat, 0.5));
        }
      if (apron) {
        // a canvas apron, tied at the back
        const a1 = 0.95,
          cv = hex("#a89a80");
        sheet(m, fine ? (S ? 10 : 16) : 5, fine ? (S ? 12 : 16) : 5, (u, v) => skin3(lerp(-a1, a1, u) * lerp(1, 0.62, smooth(0.5, 0.95, v)), lerp(vAt(y0 + 0.03), vAt(0.4), v), 0.022), (u, v) => worn(tone(cv, 0.8 + 0.25 * drift(seed + 8, u * 4, v * 5)), u, v), (u) => [1, 0, lerp(-a1, a1, u)], false);
        for (const s of [-1, 1]) seam(s * 0.55, 0.38, 0.52, 0.009, tone(cv, 0.8), 5);
      }
      if (!hood && !scarf && !(S && skirt)) {
        // the collar stands up round the neck and lies open in front
        const cu = (u: number, v: number, o: number): V3 => {
          const a = lerp(0.42, 5.863, u),
            rr = 0.076 + 0.045 * v + 0.01 * Math.sin(3 * a);
          return sp(0.535 + 0.095 * v * (0.8 + 0.2 * -Math.cos(a)), (rr + 0.006 + o) * Math.cos(a) - 0.004, (rr + 0.012 + o) * Math.sin(a));
        };
        for (const o of [0, -0.012]) sheet(m, fine ? 26 : 9, fine ? 5 : 2, (u, v) => cu(u, v, o), (u, v) => worn(tone(coat, o ? 0.6 : 0.95 + 0.2 * v), u, v), (u) => { const a = lerp(0.42, 5.863, u); return mul((S?.bend ?? 0) < 0.9 ? [Math.cos(a), 0, Math.sin(a)] : norm(sub(cu(u, 0.5, 0), sp(0.58, 0, 0))), o ? -1 : 1); }, false);
        if (fine) strap(Array.from({ length: 17 }, (_, i) => cu(i / 16, 1, -0.006)), 0.008, tone(coat, 1.15));
      }
    }
  }

  // the head: a plain egg with no features, in the shadow of a hood or a brim; hair, a beard
  const tilt = (y: number) => look * -0.32 * (y - 0.6), // looking up tips the crown back
    egg = through([
      [0.59, 0.03, 0.02, 0.016],
      [0.603, 0.03, 0.062, 0.05],
      [0.65, 0.018, 0.092, 0.072],
      [0.71, 0.008, 0.108, 0.086],
      [0.77, 0.0, 0.115, 0.093],
      [0.825, -0.004, 0.104, 0.086],
      [0.866, -0.008, 0.07, 0.06],
      [0.884, -0.01, 0.012, 0.012],
    ]),
    shade = tone(skin, hood ? 0.42 : headKind === "hat" ? 0.68 : 0.88),
    skull = (a: number, v: number, o = 0): V3 => {
      const [y, x, d, w] = egg(v);
      return sp(y, x + tilt(y) + (d + o) * Math.cos(a), (w + o) * Math.sin(a));
    };
  loft(m, [ring(sp(0.52), 0.062, 0.062), ring(sp(0.6, 0.004), 0.054, 0.056), ring(sp(0.66, 0.006 + tilt(0.66)), 0.052, 0.054)], sides, [1, 0, 0], plain(tone(shade, 0.85)), shade);
  const brow = headKind === "bare" ? 0.79 : 0.87,
    isFace = (a: number, y: number) => (S && !hood && (y < 0.625 || (Math.cos(a) > -0.3 && y < 0.7))) || (Math.cos(a) > 0.28 + 0.5 * smooth(0.72, 0.6, y) * 0 && y < brow - 0.03 * (1 - Math.cos(a)));
  sheet(
    m,
    [7, 12, S ? 24 : 34][detail],
    [5, 7, S ? 14 : 20][detail],
    (u, v) => {
      const a = u * 6.283,
        y = egg(v)[0];
      return skull(a, v, isFace(a, y) || detail === 0 ? 0 : 0.007 + 0.004 * Math.sin(a * 23));
    },
    (u, v) => {
      const a = u * 6.283,
        y = egg(v)[0];
      // under a brim the light comes up from below: darkest at the brow
      return isFace(a, y) ? tone(shade, headKind === "bare" ? 1 : 1.12 - 0.3 * smooth(0.64, 0.82, y)) : tone(hair, 0.85 + 0.3 * (0.5 + 0.5 * Math.sin(a * 23)));
    },
    (u, v) => [Math.cos(u * 6.283), (v - 0.5) * 1.6, Math.sin(u * 6.283)],
  );
  if (beard && detail > 0 && !hood) {
    const full = 0.6 + 0.6 * r[19],
      lk = through([[0.7, 0.012, 0.106, 0.088], [0.655, 0.024, 0.104, 0.084], [0.61, 0.034, 0.094, 0.07], [0.57 - 0.03 * full, 0.045, 0.062, 0.046], [0.545 - 0.05 * full, 0.05, 0.012, 0.012]]);
    sheet(
      m,
      fine ? (S ? 16 : 26) : 8,
      fine ? (S ? 8 : 12) : 4,
      (u, v) => {
        const a = lerp(-1.75, 1.75, u),
          [y, x, d, w] = lk(v),
          g = fine ? 0.004 * Math.sin(a * 19 + v * 5) : 0;
        return sp(y, x + tilt(y) + (d + g) * Math.cos(a), (w + g) * Math.sin(a));
      },
      (u, v) => tone(hair, (0.95 + 0.35 * v) * (0.85 + 0.3 * (0.5 + 0.5 * Math.sin(lerp(-1.75, 1.75, u) * 19 + v * 5)))),
      (u, v) => [Math.cos(lerp(-1.75, 1.75, u)), -0.5 * v, Math.sin(lerp(-1.75, 1.75, u))],
      false,
    );
  }
  if (hood) {
    // one piece of cloth from the crown to a cape on the shoulders, open round the face. The last
    // number is how far round from the back it comes: to pi where it closes in front
    const co = cloak ? 0.014 : 0.012,
      top = cloak ? upper : coatTop,
      sh = through(top),
      at = (y: number) => {
        let a = 0,
          b = 1;
        for (let q = 0; q < 12; q++) sh((a + b) / 2)[0] < y ? (a = (a + b) / 2) : (b = (a + b) / 2);
        return sh(a);
      },
      [s1, s2] = [at(0.45), at(0.36)],
      H = through([
        [0.909, -0.03, 0.0005, 0.0005, 3.14],
        [0.899, -0.032, 0.066, 0.052, 3.14],
        [0.862, -0.036, 0.13, 0.099, 2.72],
        [0.8, -0.042, 0.158, 0.124, 2.12],
        [0.725, -0.045, 0.16, 0.129, 1.98],
        [0.65, -0.036, 0.143, 0.12, 2.08],
        [0.59, -0.02, 0.122, 0.114, 2.7],
        [0.535, -0.012, 0.138, 0.168, 3.14],
        [0.45, s1[1], s1[2] + co, s1[3] + co, 3.14],
        [0.37, s2[1], s2[2] + co * 1.7, s2[3] + co * 1.6, 3.14],
      ]),
      cap = (u: number, v: number, o = 0): V3 => {
        const [y, x, d, w, phi] = H(v),
          a = 3.1416 + (u * 2 - 1) * Math.min(3.1416, phi),
          back = Math.max(0, -Math.cos(a)),
          // it is loose: it falls in a soft point behind, gathers at the neck, and folds over the shoulders
          g = Math.pow(back, 4) * Math.exp(-Math.pow((y - 0.8) / 0.075, 2)),
          neck = Math.exp(-Math.pow((y - 0.6) / 0.05, 2)),
          rip = detail > 0 ? 0.012 * neck * Math.sin(y * 95 + 2.4 * Math.cos(a)) + 0.012 * smooth(0.55, 0.4, y) * Math.sin(7 * a + f1) : 0;
        return sp(y - 0.035 * g, x + tilt(Math.max(0.6, y)) - 0.09 * g + (d + o + rip) * Math.cos(a), (w + o + rip) * Math.sin(a));
      },
      cc = (u: number, v: number) => {
        const [y, , , , phi] = H(v),
          a = 3.1416 + (u * 2 - 1) * Math.min(3.1416, phi),
          neck = Math.exp(-Math.pow((y - 0.6) / 0.05, 2));
        return worn(tone(coat, 0.97 - 0.13 * neck * (1 - Math.sin(y * 95 + 2.4 * Math.cos(a))) + 0.09 * smooth(0.55, 0.4, y) * Math.sin(7 * a + f1)), u * 2, y);
      },
      way = (s: number) => (u: number, v: number): V3 => {
        const a = 3.1416 + (u * 2 - 1) * Math.min(3.1416, H(v)[4]);
        return mul([Math.cos(a), v < 0.15 ? 2 : 0.2, Math.sin(a)], s);
      },
      hu = [9, 16, 44][detail],
      hv = [7, 11, 34][detail];
    sheet(m, hu, hv, cap, cc, way(1), false);
    sheet(m, hu, hv, (u, v) => cap(u, v, -0.012), () => tone(coat, 0.3), way(-1), false);
    if (fur && !detail) ruff([0.62, 0.42, 0.22].map((v) => cap(0, v, 0)).concat([0.22, 0.42, 0.62].map((v) => cap(1, v, 0))), 0.034);
    if (detail > 0) {
      // the rolled edge round the face, and the cape's hem
      const rim: V3[] = [],
        n = fine ? 16 : 6;
      for (let i = 0; i <= n; i++) rim.push(cap(0, lerp(0.2, 0.7, i / n), -0.004));
      const other = rim.map((_, i) => cap(1, lerp(0.2, 0.7, i / n), -0.004));
      if (fur) ruff([...rim.slice().reverse(), ...other], 0.034);
      else strap([...rim.slice().reverse(), ...other], 0.012, tone(coat, 1.12));
      const q = fine ? 40 : 14;
      strap(Array.from({ length: q + 1 }, (_, i) => cap(i / q, 1, 0)), 0.009, tone(coat, 0.72));
    }
  }
  const hx = -0.004 + tilt(0.85);
  if (headKind === "hat") {
    const slope = look * 0.35,
      by = (x: number) => 0.822 + slope * x,
      band = tone(hat, 0.5),
      // (a planter's: one wide cone from the rim to the top, laid in rings of leaf over a frame)
      cone = (a: number, q: number): V3 => sp(by(0) + lerp(0.2, -0.015, q) - 0.012 * Math.sin(Math.PI * q) + 0.5 * slope * q * Math.cos(a), hx + 0.265 * q * Math.cos(a), 0.265 * q * Math.sin(a));
    if (P.cone) {
      const n = [8, 14, 30][detail], k = [2, 4, 14][detail], mid = mix(cone(0, 1), cone(Math.PI, 1), 0.5), top = norm(sub(cone(0, 0), mid)), out = (u: number): V3 => norm(add(top, norm(sub(cone(u * 6.283, 1), mid))));
      sheet(m, n, k, (u, v) => cone(u * 6.283, 0.01 + 0.99 * v), (u, v) => tone(worn(hat, u * 2, v), (v > 0.94 ? 0.78 : 1) * (0.94 + 0.1 * Math.abs(Math.sin(v * 21))) * (1 + 0.05 * Math.sin(u * 6.283 * 13))), out);
      sheet(m, n, [2, 3, 5][detail], (u, v) => along(cone(u * 6.283, 0.03 + 0.965 * v), top, -0.009), () => tone(hat, 0.45), () => [-top[0], -top[1], -top[2]]);
    } else if (detail === 0) loft(m, [ring(sp(0.812, hx), 0.235, 0.235), ring(sp(0.832, hx), 0.112, 0.118), ring(sp(0.925, hx - 0.01), 0.05, 0.05)], sides, [1, 0, 0], plain(hat), hat);
    else {
      const n = fine ? (S ? 24 : 40) : 14,
        // the brim dips and lifts, the crown is pinched in front
        rim = (a: number, q: number): V3 => {
          const rr = lerp(0.108, 0.24, q),
            x = rr * Math.cos(a) * 1.06;
          return sp(by(x) + 0.022 * q * q * Math.sin(2 * a + f1) - 0.03 * q * q * Math.cos(a), hx + x, rr * Math.sin(a) * 0.96);
        };
      sheet(m, n, fine ? 6 : 2, (u, v) => add(rim(u * 6.283, v), [0, 0.006, 0]), (u, v) => worn(tone(hat, 0.95 + 0.12 * v), u * 2, v), () => UP);
      sheet(m, n, fine ? 4 : 1, (u, v) => rim(u * 6.283, v), () => tone(hat, 0.5), () => [0, -1, 0]);
      strap(Array.from({ length: n + 1 }, (_, i) => rim((i / n) * 6.283, 1)), 0.007, tone(hat, 0.75));
      const crown = through([[0, 0.112, 0.118], [0.03, 0.109, 0.115], [0.07, 0.1, 0.108], [0.103, 0.09, 0.096], [0.112, 0.05, 0.055], [0.1, 0.008, 0.008]]);
      sheet(
        m,
        n,
        fine ? (S ? 9 : 14) : 5,
        (u, v) => {
          const a = u * 6.283,
            [y, w, d] = crown(v),
            pinch = 1 - 0.2 * smooth(0.03, 0.1, y) * Math.exp(-Math.pow((Math.abs(((a + 3.1416) % 6.283) - 3.1416) - 0.75) / 0.4, 2));
          return sp(by(0) + y + slope * d * Math.cos(a) * 0.8, hx - 0.006 + d * Math.cos(a) * pinch, w * Math.sin(a) * pinch);
        },
        (u, v) => (crown(v)[0] < 0.034 && v < 0.4 ? band : worn(hat, u * 2, v)),
        (u, v) => [Math.cos(u * 6.283), v * 1.5, Math.sin(u * 6.283)],
      );
    }
  } else if (kerchief) {
    // a cloth over the hair, tied behind: its edge goes from the brow down over the ears to the nape
    const y0 = (a: number) => lerp(0.625, 0.815, smooth(-0.35, 0.75, Math.cos(a))),
      K = (u: number, v: number): V3 => {
        const a = u * 6.283,
          y = lerp(y0(a), 0.884, v),
          back = Math.max(0, -Math.cos(a));
        let [p, q] = [0, 1];
        for (let i = 0; i < 12; i++) egg((p + q) / 2)[0] < y ? (p = (p + q) / 2) : (q = (p + q) / 2);
        const [, x, d, w] = egg(p),
          loose = (0.014 + 0.02 * back * (1 - v)) * (1 - v ** 6) - 0.011 * v ** 6 + (fine ? 0.004 * Math.sin(a * 9 + v * 4) * (1 - v) : 0);
        return sp(y + 0.016 * v, x + (d + loose) * Math.cos(a), (w + loose) * Math.sin(a));
      },
      ways = (u: number, v: number): V3 => [Math.cos(u * 6.283), v * 1.6, Math.sin(u * 6.283)];
    sheet(m, [7, 14, 28][detail], [3, 5, 10][detail], K, (u, v) => worn(tone(kerchief, v < 0.06 ? 0.75 : 0.94 + 0.1 * Math.sin(u * 40) * (1 - v)), u * 2, v), ways);
    if (detail > 0)
      for (const s of [-1, 1]) {
        // its two ends come from under its own hem at the nape, wherever the head is, and hang from there
        const knot = K(0.5, 0.12),
          from = sp(0.64, -0.135, 0),
          E = (u: number, v: number): V3 => add(knot, sub(sp(0.64 - 0.17 * v, -0.135 + 0.012 * smooth(0, 0.3, 0.3 - v) - 0.03 * v + 0.012 * Math.sin(v * 7), s * (0.012 + 0.045 * v) + (u - 0.5) * lerp(0.02, 0.07, v)), from));
        sheet(m, 2, fine ? 6 : 2, E, (_u, v) => tone(kerchief, 0.7 + 0.25 * v), () => [-1, 0.1, 0], false);
      }
  } else if (headKind === "cap") {
    // a knitted cap: ribs, and a turned-up edge
    const rib = (a: number) => (fine ? 0.004 * Math.sin(a * 22) : 0),
      Q = through([[0.775, 0.104, 0.126], [0.78, 0.112, 0.134], [0.825, 0.111, 0.132], [0.832, 0.1, 0.122], [0.875, 0.088, 0.108], [0.915, 0.055, 0.07], [0.925, 0.008, 0.01]]);
    sheet(m, fine ? 66 : 12, fine ? 16 : 6, (u, v) => { const a = u * 6.283, [y, w, d] = Q(v); return sp(y - 0.018 * Math.cos(a) * -1, -0.004 + tilt(y) + (d + rib(a)) * Math.cos(a), (w + rib(a)) * Math.sin(a)); }, (u, v) => tone(wool, (0.86 + 0.28 * (0.5 + 0.5 * Math.sin(u * 6.283 * 22))) * (v < 0.4 ? 1.08 : 1)), (u, v) => [Math.cos(u * 6.283), v * 1.4, Math.sin(u * 6.283)]);
  }
  if (scarf && detail > 0) {
    // two turns of wool and a loose end
    for (const [y, rr, th] of [[0.565, 0.106, 0.034], [0.605, 0.094, 0.03]] as const) {
      const n = fine ? 22 : 9;
      strap(Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * 6.283; return sp(y + 0.012 * Math.cos(a + 1) - 0.012 * Math.cos(a), (rr + 0.012) * Math.cos(a), (rr + 0.018) * Math.sin(a)); }), th, tone(wool, y < 0.6 ? 0.92 : 1.05));
    }
    const s = r[19] < 0.5 ? -1 : 1,
      E = (v: number, z: number): V3 => { const q = skin3(s * (0.42 + 0.1 * v) + z, vAt(lerp(0.53, 0.2, v)), 0.02 + 0.012 * Math.sin(v * 5)); return q; };
    sheet(m, 4, fine ? 12 : 4, (u, v) => E(v, (u - 0.5) * 0.4), (u, v) => tone(wool, (v > 0.8 && v < 0.9 ? 0.7 : 1) * (0.9 + 0.15 * Math.sin(u * 20))), () => [1, 0, s * 0.3], false);
  }

  // arms: they swing against the legs, hold what is carried, or are at work in front
  const hands: V3[] = [],
    ref = W?.across ?? Z;
  /** An arm in its sleeve, from the shoulder over the elbow to the wrist, and its hand. */
  const sleeve = (i: number, top: V3, el: V3, hd: V3, holds: boolean, curl = holds ? 1.6 : 0.55) => {
    const d = norm(sub(hd, el));
    if (detail === 0) loft(m, [ring(top, 0.056, 0.058), ring(el, 0.05, 0.05), ring(hd, 0.042, 0.042, fur ?? undefined)], sides, ref, plain(coat), coat);
    else {
      limb(m, [top, el, hd], [0.068 * k, 0.057 * k, 0.05 * k], fine ? (S ? 15 : 26) : 6, fine ? (S ? 11 : 16) : 7, ref, seed + 20 + i, 0.09, (v, q) => worn(tone(coat, 0.84 + 0.28 * q), v * 3, 5 + i), true);
      // a turned-back cuff
      const c0 = along(hd, d, -0.075 * k),
        c1 = along(hd, d, 0.004 * k);
      if (fur) loft(m, [ring(c0, 0.05, 0.05, tone(fur, 0.7)), ring(along(c0, d, 0.012), 0.068, 0.068), ring(along(c1, d, -0.02), 0.072, 0.072), ring(along(c1, d, 0.012), 0.046, 0.046, tone(fur, 0.6))], sides, ref, (_i, a, c) => tone(c, 0.9 + 0.2 * hash(seed, Math.round(a * 40), 3)), fur);
      else loft(m, [ring(c0, 0.05, 0.05, tone(coat, 0.6)), ring(along(c0, d, 0.006), 0.06, 0.06), ring(c1, 0.059, 0.059), ring(along(c1, d, 0.008), 0.042, 0.042, tone(coat, 0.35))], sides, ref, plain(tone(coat, 1.12)), tone(coat, 1.12));
    }
    hand(m, hd, d, i ? -1 : 1, curl, k, tone(skin, 0.92), detail);
  };
  let staffHand: [number, number] | null = null,
    lampHand: [number, number] | null = null;
  for (let i = 0; i < 2; i++) {
    const sd = i ? -1 : 1,
      a: [number, number] = [0.465 * lean, hipY + 0.465];
    let t: [number, number] = [a[0] + 0.05, a[1] - 0.54],
      zHand = sd * 0.25;
    if (S) {
      const arm = armOf(S, bent!, i);
      short = Math.max(short, arm.short * k);
      hands.push(P3(...arm.grip));
      sleeve(i, P3(...arm.top), P3(...arm.elbow), P3(...arm.wrist), true, S.curl?.[i]);
      continue;
    }
    if (sit) t = [a[0] + 0.3, hipY + 0.1];
    else if (walk) {
      const c = Math.cos(w2 + i * Math.PI);
      t = [a[0] - 0.22 * c + 0.03, a[1] - 0.52 + 0.05 * Math.abs(c)];
    }
    if (task === "mend") {
      // one hand holds the mesh, the other draws the needle through
      const s = Math.sin(w2);
      t = i ? [a[0] + 0.37 + 0.03 * s, a[1] + 0.02 + 0.07 * s] : [a[0] + 0.36, a[1] - 0.09];
      zHand = sd * (i ? 0.1 + 0.05 * (1 - s) * 0.5 : 0.1);
    } else if (task === "haul") {
      // hand over hand along a rope that comes in at chest height
      const s = 0.5 + 0.5 * Math.cos(w2 + i * Math.PI);
      t = [a[0] + lerp(0.24, 0.52, s), a[1] - lerp(0.22, 0.1, s)];
      zHand = sd * 0.045;
    } else if (task === "carry") {
      t = [a[0] + 0.33, a[1] - 0.33 + (walk ? 0.01 * Math.cos(2 * w2) : 0)];
      zHand = sd * 0.2;
    }
    if (staff && i === 1) {
      t = [a[0] + 0.27 + (walk ? 0.04 * Math.sin(w2) : 0), a[1] - 0.27];
      zHand = sd * 0.3;
      staffHand = t;
    }
    if (lantern && i === 0) {
      t = [a[0] + 0.36, a[1] - 0.2 + (walk ? 0.012 * Math.cos(2 * w2) : 0)];
      zHand = sd * 0.3;
      lampHand = t;
    }
    const arm = reach(a, t, 0.29, 0.275, -1),
      flare = busy ? 0.235 : 0.222,
      top = P3(a[0] - 0.012, a[1] + 0.004, sd * 0.172),
      el = P3(arm.mid[0], arm.mid[1], sd * lerp(flare, Math.abs(zHand), busy ? 0.35 : 0.5) + (busy ? sd * 0.03 : 0)),
      hd = P3(arm.end[0], arm.end[1], zHand),
      d = norm(sub(hd, el)),
      grip = along(hd, d, 0.06 * k);
    hands.push(grip);
    // under a cloak an arm shows only when it carries something
    if (cloak && !busy && !(staff && i === 1) && !(lantern && i === 0)) continue;
    sleeve(i, top, el, hd, busy || (staff && i === 1) || (lantern && i === 0));
  }

  if (task === "carry" && num(P, "load", 1) > 0) {
    const s = site(seed + 5, rng(seed + 5), detail, 0),
      c = mul(add(hands[0], hands[1]), 0.5);
    s.m = m;
    basket(s, [c[0] + 0.02 * k, c[1] - 0.13 * k, c[2]], 0.2 * k, 0.24 * k);
  }
  if (pack) {
    const px = (cloak ? -0.045 : -0.01) - (hood ? 0.015 : 0); // a pack rides outside a cloak
    loft(m, [ring(sp(0.06, -0.22 + px), 0.14, 0.085), ring(sp(0.18, -0.245 + px), 0.16, 0.105), ring(sp(0.4, -0.24 + px), 0.155, 0.1), ring(sp(0.5, -0.215 + px), 0.1, 0.06)], sides, [1, 0, 0], (i, a, own) => worn(tone(own ?? leather, i === 2 && a > 0.5 ? 0.82 : 1), a, i), leather);
    // a rolled blanket across the top, tied
    loft(m, [ring(sp(0.56, -0.23 + px, -0.19), 0.062, 0.062), ring(sp(0.56, -0.23 + px, 0), 0.066, 0.066), ring(sp(0.56, -0.23 + px, 0.19), 0.062, 0.062)], Math.max(5, sides - 2), UP, (_i, a) => tone(blanket, 1 + 0.1 * Math.sin(a * 6.283 * 3)), blanket);
    if (detail > 0) {
      const dk = tone(leather, 0.6);
      for (const z of [-0.09, 0.09]) {
        const q = fine ? 12 : 6;
        strap(Array.from({ length: q + 1 }, (_, i) => { const a = (i / q) * 6.283; return sp(0.56 + 0.068 * Math.sin(a), -0.23 + px + 0.068 * Math.cos(a), z); }), 0.009, dk);
        // the straps of the flap, and those over the shoulders
        strap([sp(0.5, -0.29 + px, z), sp(0.42, -0.345 + px, z), sp(0.28, -0.35 + px, z)], 0.011, dk);
        if (fine) box(m, sp(0.3, -0.355 + px, z), [0.005 * k, 0, 0], [0, 0.018 * k, 0], [0, 0, 0.018 * k], hex("#a88b4e"));
        if (!hood) strap([sp(0.47, -0.16 + px, z), skin3(3.1416 - Math.sign(z) * 0.55, vAt(0.5), 0.01), skin3(Math.sign(z) * 1.25, vAt(0.5), 0.014), skin3(Math.sign(z) * 0.72, vAt(0.4), 0.014), skin3(Math.sign(z) * 0.8, vAt(0.25), 0.014), skin3(Math.sign(z) * 1.3, vAt(0.16), 0.012)], 0.014, dk);
      }
      if (fine) strap(Array.from({ length: 13 }, (_, i) => sp(0.36 - 0.03 * Math.sin((i / 12) * 3.1416), -0.24 + px - 0.107 * Math.sin((i / 12) * 3.1416), 0.158 * Math.cos((i / 12) * 3.1416))), 0.008, dk);
    }
  }
  if (staffHand) {
    const wood = hex("#7b6248"),
      [x, y] = staffHand;
    tube(m, { p: [P3(x + 0.1, 0.01, -0.3), P3(x + 0.01, y, -0.3), P3(x - 0.05, y + 0.5, -0.3)], r: [0.017 * k, 0.017 * k, 0.021 * k], w: [0, 0, 0] }, fine ? 5 : 4, () => wood, {});
  }
  if (lampHand) {
    const [x, y] = lampHand,
      iron = hex("#2b2622"),
      L = (y0: number, y1: number, w: number, mesh: Mesh, c: V3) => loft(mesh, [ring(P3(x + 0.06, y - y0, 0.3), w, w), ring(P3(x + 0.06, y - y1, 0.3), w, w)], Math.max(4, sides - 3), [1, 0, 0], plain(c), c);
    L(0.03, 0.09, 0.012, m, iron); // the ring it hangs by
    L(0.09, 0.115, 0.066, m, iron);
    L(0.115, 0.255, 0.056, glow, hex("#ffae45")); // a warm flame, large enough to read from 20 m
    L(0.255, 0.275, 0.066, m, iron);
  }
  if (W) setFine(1);
  W?.more?.(m, { detail, at: P3, spine: sp, hands, size: k });
  return { out: lampHand ? [m.done(), glow.done()] : [m.done()], hands, short };
}

/** The spine of a stance: a place u metres up it from the hips, x ahead of it and z to the right. */
function spineOf(S: Stance, headed: number): (u: number, x: number, z: number) => V3 {
  const lean = (u: number) => (u < 0 ? 0.5 * S.bend * smooth(-0.25, 0, u) : lerp(lerp(0.5, 1.12, clamp(u / 0.5)) * S.bend, S.head, smooth(0.5, 0.64, u))),
    N = 60,
    line: [number, number][] = [[S.hip[0], S.hip[1]]];
  for (let i = 0; i < N; i++) {
    const a = lean(((i + 0.5) / N) * 1.2);
    line.push([line[i][0] + (Math.sin(a) * 1.2) / N, line[i][1] + (Math.cos(a) * 1.2) / N]);
  }
  return (u, x, z) => {
    const g = lerp(1, headed, smooth(0.55, 0.62, u)),
      v = u > 0.58 ? 0.58 + (u - 0.58) * headed : u,
      q = clamp(v / 1.2) * N,
      i = Math.min(N - 1, Math.floor(q)),
      c = v < 0 ? [S.hip[0], S.hip[1] + v] : [lerp(line[i][0], line[i + 1][0], q - i), lerp(line[i][1], line[i + 1][1], q - i)],
      a = lean(v),
      t = lerp(S.turn * smooth(-0.1, 0.4, v), S.face, smooth(0.5, 0.64, v)),
      ahead = x * g * Math.cos(a);
    return [c[0] + ahead * Math.cos(t) - z * g * Math.sin(t), c[1] - x * g * Math.sin(a), S.hip[2] + z * g * Math.cos(t) + ahead * Math.sin(t)];
  };
}

/** An arm of a stance: the elbow hangs back and out from the line between the shoulder and what the hand holds. */
function armOf(S: Stance, spine: (u: number, x: number, z: number) => V3, i: number) {
  const sd = i ? -1 : 1,
    top = spine(0.469, -0.012, sd * 0.172),
    way = sub(S.hands[i], top),
    far = Math.hypot(...way),
    [l1, l2] = [0.29, 0.335], // to the middle of the hand
    d = clamp(far, 0.09, (l1 + l2) * 0.995),
    n = norm(way),
    pole: V3 = [-0.45, -0.8, sd * 0.4],
    side = norm(along(pole, n, -dot(pole, n))),
    u = (l1 * l1 - l2 * l2 + d * d) / (2 * d),
    elbow = along(top, n, u, side, Math.sqrt(Math.max(0, l1 * l1 - u * u))),
    grip = along(top, n, d);
  return { top, elbow, grip, wrist: mix(elbow, grip, 0.275 / l2), short: Math.abs(far - d) };
}

/**
 * A sleeve or a trouser leg: a tube of cloth from joint to joint, with creases that bunch at the
 * bend and above the cuff. `col` gets the way along (0 to 1) and how proud the cloth is (0 to 1).
 */
function limb(m: Mesh, j: [V3, V3, V3], rad: [number, number, number], nv: number, nu: number, ref: V3, seed: number, crease: number, col: (v: number, q: number) => V3, sleeve = false) {
  const at = (v: number): V3 => {
      // the joint is rounded: a curve that leaves the straight lines a little before it
      const e = 0.16;
      if (v < 0.5 - e) return mix(j[0], j[1], v * 2);
      if (v > 0.5 + e) return mix(j[1], j[2], v * 2 - 1);
      const t = (v - 0.5 + e) / (2 * e),
        a = mix(j[0], j[1], 1 - 2 * e),
        b = mix(j[1], j[2], 2 * e);
      return mix(mix(a, j[1], t), mix(j[1], b, t), t);
    },
    bent = 1 - Math.max(0, dot(norm(sub(j[1], j[0])), norm(sub(j[2], j[1])))),
    q = (u: number, v: number) => {
      const a = u * 6.283,
        w = 0.35 + (0.7 + 1.5 * bent) * Math.exp(-Math.pow((v - 0.5) / 0.13, 2)) + 0.8 * smooth(0.72, 0.95, v);
      return clamp(0.5 + 0.5 * w * Math.sin(v * 46 + 1.9 * Math.sin(a + seed) + seed * 1.7) * (0.6 + 0.4 * Math.cos(a * 2 + seed)), 0, 1);
    },
    p = (u: number, v: number): V3 => {
      const c = at(v),
        t = norm(sub(at(clamp(v + 0.02)), at(clamp(v - 0.02)))),
        s = norm(cross(t, ref)),
        w = cross(s, t),
        a = u * 6.283,
        rr = (v < 0.5 ? lerp(rad[0], rad[1], v * 2) : lerp(rad[1], rad[2], v * 2 - 1)) * (1 + (nv > 8 ? 2 * crease * (q(u, v) - 0.5) : 0)) * (sleeve ? 0.4 + 0.6 * Math.sqrt(smooth(-0.02, 0.16, v)) : 1);
      return along(c, s, rr * Math.cos(a), w, rr * Math.sin(a));
    };
  sheet(m, nu, nv, p, (u, v) => col(v, nv > 8 ? q(u, v) : 0.5), (u, v) => sub(p(u, v), at(v)));
}

/** A hand past the cuff, its fingers curled by `curl` radians: a mitten shape, and fingers where it is seen near. */
export function hand(m: Mesh, at: V3, d: V3, sd: number, curl: number, k: number, c: V3, detail: number) {
  const W: V3 = norm(cross(d, UP)),
    s = Math.hypot(...cross(d, UP)) < 0.2 ? ([1, 0, 0] as V3) : W,
    up = norm(cross(s, d)),
    ring = (x: number, w: number, h: number): Ring => ({ c: along(at, d, x * k), w: w * k, h: h * k });
  if (detail < 2) {
    loft(m, [ring(-0.01, 0.03, 0.03), ring(0.04, 0.042, 0.034), ring(0.085, 0.024, 0.02)], 5, up, (_i, _a, o) => o, c);
    return;
  }
  loft(m, [ring(-0.02, 0.026, 0.022), ring(0.02, 0.036, 0.02), ring(0.066, 0.041, 0.018), ring(0.078, 0.036, 0.013)], 7, up, (_i, _a, o) => o, c);
  const turn = (v: V3, w: V3, a: number): V3 => norm(along([0, 0, 0], v, Math.cos(a), w, Math.sin(a)));
  for (let f = 0; f < 4; f++) {
    // fingers close toward the palm, which faces down
    const o = (f - 1.5) * 0.0195,
      ln = [0.034, 0.038, 0.036, 0.029][f],
      a0 = along(along(at, d, 0.07 * k), s, o * k),
      d1 = turn(d, mul(up, -1), curl * 0.5),
      a1 = along(a0, d1, ln * k),
      d2 = turn(d, mul(up, -1), curl * 1.35),
      a2 = along(a1, d2, ln * 0.85 * k);
    tube(m, { p: [a0, a1, a2, along(a2, d2, 0.005 * k)], r: [0.011 * k, 0.0105 * k, 0.0095 * k, 0.004 * k], w: [0, 0, 0, 0] }, 6, () => tone(c, 0.94 + 0.05 * f), {});
  }
  const t0 = along(along(at, d, 0.02 * k), s, -sd * 0.03 * k),
    t1 = along(along(t0, d, 0.034 * k), s, -sd * 0.022 * k, up, -0.012 * k),
    t2 = along(along(t1, d, 0.03 * k), s, sd * 0.004 * k, up, -0.02 * curl * k);
  tube(m, { p: [t0, t1, t2, along(t2, norm(sub(t2, t1)), 0.006 * k)], r: [0.014 * k, 0.0125 * k, 0.011 * k, 0.005 * k], w: [0, 0, 0, 0] }, 6, () => c, {});
}

// A sled drawn over the ice by five dogs, someone standing on its runners: the one thing here that is many beasts in one, so
// that the lines between them hold. The dogs are the wolf's build, smaller, in coats of their own, their tails up over their backs.
//
//   walk   a trot, the sled and its driver behind      run     a gallop, the driver crouched
//   graze  they lie in the snow and look about         raise   they get up, one after another
import { type Build, type ClipName, type Posed, add, build, each, frame, poseAt } from "./beast-kit";
import { type Doing, type Folk, beats, plain, pose as posed, wave } from "./painted-folk";
import { WOLF } from "./painted-beasts-great";
import { sized } from "./painted-beasts-far";
import { sled } from "./painted-sled";
import { Mesh, type V3, clamp, hex, lerp, mix, smooth, tone, tube } from "./mesh";
import type { MeshData } from "./types";

const K = 0.8,
  LINE = hex("#5d5145"),
  RED = hex("#a83e2c");
/** Back, side, and the pale of face, belly and legs. */
const COATS: [V3, V3, V3][] = [
  [hex("#33363d"), hex("#7f8388"), hex("#ddd8cd")],
  [hex("#7d4f30"), hex("#b57c50"), hex("#ead9bf")],
  [hex("#26272b"), hex("#3f4147"), hex("#cfc8bb")],
  [hex("#a99674"), hex("#cdbd9e"), hex("#eee5d3")],
  [hex("#40434b"), hex("#77797d"), hex("#e4e0d6")],
];
const dog = ([dark, side, pale]: [V3, V3, V3], rests: boolean, i: number): Build => {
  const b = sized(WOLF, K),
    // (each carries its head in its own way)
    [neck, nose] = [[2, 3], [-7, 5], [5, -4], [-3, -6], [9, 0]][i],
    // (as pale as the belly, they were lost against the snow)
    leg = mix(side, pale, 0.3);
  return {
    ...b,
    coat: side,
    under: pale,
    pale: [-0.25, -0.65],
    melt: undefined,
    trunk: b.trunk.map(([x, y, w, u, d]) => [x, y, w * 1.06, u, d * 0.96]),
    head: b.head.map(([x, y, w, u, d, c], i) => [x * 0.92, y, w * 1.04, u, d, i > 4 ? c : i > 2 ? mix(side, pale, 0.5) : undefined]),
    hind: { ...b.hind, low: leg, hoof: tone(leg, 0.8) },
    fore: { ...b.fore, low: leg, hoof: tone(leg, 0.8) },
    mark: (x, up, c) => mix(c, dark, 0.95 * smooth(0, 0.5, up + 0.1 * Math.sin(x * 21))),
    nape: (s, up, c) => mix(c, dark, 0.9 * smooth(0.05, 0.6, up) * smooth(1.15, 0.6, s)),
    face: (s, up, c) => mix(mix(c, dark, 0.9 * smooth(0.05, 0.6, up) * smooth(0.13, 0.06, s)), pale, 0.85 * smooth(0.1, -0.35, up)),
    carry: { walk: [24 + neck, -14 + nose], run: [12 + 0.6 * neck, -10 + nose], look: [52 + 0.7 * neck, -8 + nose], graze: -56, stoop: 0 },
    // a trot: the far hind goes with the near fore
    walk: { stride: 0.68, lift: 0.1, seconds: 0.31, land: [0, 0.5, 0.5, 0], fold: [0.5, 0.75] },
    run: { ...b.run, stride: 2.05, seconds: 0.4 },
    tall: -0.014,
    crouch: 0,
    rests,
    more(k) {
      const d = k.detail;
      for (const s of [1, -1]) k.rod([k.H(-0.02, 0.05, 0.04 * s), k.H(-0.035, 0.09, 0.046 * s), k.H(-0.035, 0.132, 0.044 * s)], [0.028, 0.022, 0.002], (i) => tone(dark, i ? 1 : 1.3));
      // the tail curls up over the back, pale underneath; lying down, it is round beside them
      const up = smooth(0.17, 0.48, k.B(-0.4, 0.5)[1]),
        T = ([[-0.4, 0.565, 0], [-0.52, 0.66, 0.01], [-0.5, 0.8, 0.03], [-0.36, 0.83, 0.05], [-0.27, 0.75, 0.06]] as V3[]).map((p, i) => mix(add(k.B(-0.4, 0.56), [[0, 0, 0], [-0.13, -0.07, 0.05], [-0.13, -0.13, 0.17], [-0.01, -0.15, 0.24], [0.1, -0.16, 0.25]][i] as V3), k.B(p[0], p[1] + 0.02 * k.pose.tail, p[2]), up));
      k.rod(T, [0.036, 0.05, 0.062, 0.055, 0.008], (i) => (i > 2 ? pale : mix(dark, side, 0.2)));
      // the harness: a red band round the chest, another along to the tail
      for (const x of d ? [0.06, 0.2] : [0.13]) {
        const n = [5, 8, 12][d];
        k.rod(Array.from({ length: n + 1 }, (_, i) => { const a = -0.5 + (i / n) * (Math.PI + 1); return k.on(x, Math.sin(a) > 0 ? Math.sin(a) : Math.sin(a) * 0.9, Math.cos(a) >= 0 ? 1 : -1, 0.008); }), Array.from({ length: n + 1 }, () => [0.02, 0.014, 0.012][d]), RED);
      }
      if (d) each([6, 12, 26][d], (t, i) => k.lock(k.N(lerp(-0.1, 0.9, t), i % 2 ? 0.07 : -0.09, 0.07 * Math.sin(i * 2.4)), [-0.7, i % 2 ? 0.1 : -0.8, 0.2 * Math.sin(i)], 0.07, 0.02, i % 2 ? tone(dark, 1.2) : pale, 0.02));
    },
  };
};
/** Where each dog runs (x, z), its coat, and how far on in its stride it is: a tenth of it lies between any two, in the trot as in the gallop. */
const TEAM: [number, number, number, number][] = [
  [1.05, 0.42, 0, 0],
  [1.0, -0.42, 1, 0.42],
  [2.42, 0.4, 2, 0.21],
  [2.36, -0.41, 3, 0.61],
  [3.75, 0, 4, 0.82],
];
/** Where in the round of lying each begins (all of these with its head straight, as when it starts to get up). */
const LIES = [0, 7, 2, 11, 6].map((x) => x / 12);
const DOGS = COATS.map((c, i) => [dog(c, false, i), dog(c, true, i)]);

/** On the runners behind, both hands on the bow, the knees giving. */
const HANDS: [V3, V3] = [[0.5, 1.0, 0.21], [0.5, 1.0, -0.21]];
const driver: Folk = {
  seed: 9,
  tall: 1.72,
  wears: { ...plain, head: "hood", high: 1, coat: "#a87331", trousers: "#6a563f", trim: "#d3c7b0" },
  walk: [0, 1],
  run: [0, 1],
  look: { hip: [0, 0.945, 0], bend: 0.16, head: -0.08, turn: 0, face: 0.1, feet: [[0.04, 0.18, 0.3], [-0.04, 0.18, -0.3]], toes: [0, 0], hands: HANDS },
  at(clip, u): Doing {
    const low = clip === "run" ? 1 : 0,
      give = low ? 0.022 * wave(u) : 0.012 * wave(2 * u);
    if (clip === "graze") return { ...this.look, hip: [0, 0.945, beats(u, [0, 0, 0, 0.02, 0.02, 0.02, 0.02, 0.02, -0.01, 0, 0, 0])], bend: beats(u, [0.18, 0.18, 0.18, 0.14, 0.2, 0.2, 0.2, 0.2, 0.18, 0.18, 0.18, 0.18]), head: 0.02, face: beats(u, [0, 0, 0, 0.7, 0.7, 0.7, 0, 0, 0, -0.4, -0.4, 0]) };
    return { ...this.look, hip: [-0.02 - 0.1 * low, 0.93 - 0.08 * low + give, 0], bend: 0.2 + 0.24 * low, head: 0.05 + 0.08 * low, face: 0.08 * wave(u) };
  },
};

function pose(clip: ClipName, u: number, detail: number): Posed {
  const parts: MeshData[] = [],
    flow: number[] = [],
    ropes = new Mesh("solid", true),
    fine = Math.max(0, detail - 1);
  let short = 0;
  const take = (m: MeshData, by: V3, fl?: ArrayLike<number>) => {
      for (let i = 0; i < m.positions.length; i += 3) for (let e = 0; e < 3; e++) m.positions[i + e] += by[e];
      parts.push(m);
      for (let i = 0; i < (m.positions.length / 3) * 2; i++) flow.push(fl ? fl[i] : 0);
    },
    cord = (a: V3, b: V3, sag: number, n = 4) => {
      const p = Array.from({ length: n + 1 }, (_, i): V3 => { const q = mix(a, b, i / n); return [q[0], Math.max(0.015, q[1] - sag * Math.sin((Math.PI * i) / n)), q[2]]; });
      tube(ropes, { p, r: p.map(() => [0.016, 0.012, 0.009][detail]), w: p.map(() => 0) }, 3, () => LINE, {});
    },
    // how far the line has gone slack
    slack = clip === "graze" ? 1 : clip === "raise" ? 1 - smooth(0.4, 0.95, u) : 0,
    BOW: V3 = [-0.42, 0.42, 0],
    knots = [BOW, [1.0, 0.44, 0], [2.4, 0.46, 0], [3.4, 0.48, 0]].map((p, i): V3 => [p[0], lerp(p[1], i ? 0.05 : p[1], slack), 0]);
  TEAM.forEach(([x, z, coat, on], i) => {
    const lies = clip === "graze" || clip === "raise",
      b = DOGS[coat][lies ? 1 : 0],
      // (the one in front is up first)
      // (lying, each begins with its head straight, as they are when they start to get up)
      t = clip === "raise" ? clamp(1.45 * u - 0.09 * (4 - i)) : lies ? (u + LIES[i]) % 1 : (u + on) % 1,
      p = poseAt(b, clip, t),
      o = build(b, p, fine),
      tug = frame(b, p).B(-0.36, 0.6);
    short = Math.max(short, o.short);
    take(o.mesh, [x, 0, z], o.flow);
    const at: V3 = [x + tug[0], tug[1], z + tug[2]];
    cord(knots[Math.floor(i / 2)], at, 0.1 * slack);
    // from the collar in to the line
    if (detail && i < 4) cord([x + 0.32, lerp(0.5, 0.24, slack), z * 0.86], knots[Math.floor(i / 2) + 1], 0.02, 2);
  });
  for (let i = 1; i < 3; i++) cord(knots[i - 1], knots[i], 0.12 * slack);
  // the sled runs in its own tracks; its load is lashed under a red cloth
  const Y = { m: new Mesh("solid"), glow: new Mesh("emissive", true), leaf: new Mesh("foliage"), detail, lit: 0, ph: 1 },
    jolt = clip === "walk" ? 0.004 * wave(2 * u) : clip === "run" ? 0.007 * wave(u, 0.3) : 0;
  sled(Y, (x, y, z) => [x - 1.95, y + (y > 0.2 ? jolt : 0), z], 2.6, { cloth: hex("#7d6347"), stripe: hex("#b09a78"), high: 0.42, from: -0.3, to: 0.42, clean: true }, 3);
  const s = Y.m.done(),
    n = s.normals!;
  // (its light comes from all round, off the snow: see painted-sled.ts)
  for (let i = 0; i < n.length; i += 3) { const l = Math.hypot(n[i], n[i + 1] + 0.7, n[i + 2]) || 1; (n[i] /= l), (n[i + 1] = (n[i + 1] + 0.7) / l), (n[i + 2] /= l); }
  take(s, [0, 0, 0]);
  // the runners go on behind, for the driver to stand on
  for (const z of [0.31, -0.31]) tube(ropes, { p: [[-3.98, 0.075, z], [-3.6, 0.062, z], [-3.15, 0.055, z]], r: [0.03, 0.036, 0.036], w: [0, 0, 0] }, 4, () => hex("#9c8260"), {});
  const man = posed(driver, clip, u, fine);
  short = Math.max(short, man.short);
  take(man.mesh, [-3.68, jolt, 0]);
  take(ropes.done(true), [0, 0, 0]);
  // all of it in one
  const N = parts.reduce((a, m) => a + m.positions.length, 0),
    I = parts.reduce((a, m) => a + m.indices!.length, 0),
    mesh = { positions: new Float32Array(N), normals: new Float32Array(N), colors: new Float32Array(N), indices: new Uint32Array(I), kind: "solid" as const };
  let v = 0,
    t = 0;
  for (const m of parts) {
    mesh.positions.set(m.positions, v), mesh.normals.set(m.normals!, v), mesh.colors.set(m.colors, v);
    m.indices!.forEach((x, i) => (mesh.indices[t + i] = x + v / 3));
    (v += m.positions.length), (t += m.indices!.length);
  }
  return { mesh, flow: Float32Array.from(flow), short };
}
export const TEAMS = {
  dogteam: { walk: DOGS[0][0].walk, run: DOGS[0][0].run, front: 4.5, rear: -4, middle: 0.75, head: 3.9, top: 1.9, budget: [6500, 9500, 26000], pose },
};

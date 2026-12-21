// Where everything stands. The camera is at the origin and looks toward -z.
import type { Cast } from "../../stage";
import { boat, bird, dog, duck, fox, frog, heron, lantern, mote, owl, person } from "./folk";
import { blade, boulder, fallen, fern, flower, lily, litter, mossed, reeds, toadstool, tuft } from "./floor";
import { Buf, type V3, TAU, add, along, ball, clumps, col, curve, jit, leaf, lerp, mix, mul, norm, pick, pipe, ramp, rng, smooth, vnoise } from "./kit";
import { LEVEL, carpets, path, shade, shore, y as ground } from "./land";
import { REACHING, strider } from "./strider";
import { LEAVES as L, type Leaf, bones, broad, last, padPine, tiered } from "./trees";
import { Works } from "./village";

const rot = (p: V3, deg: number): V3 => {
  const a = (deg * Math.PI) / 180;
  return [p[0] * Math.cos(a) + p[2] * Math.sin(a), p[1], -p[0] * Math.sin(a) + p[2] * Math.cos(a)];
};
const HERO: V3 = [-11, 0, -30];

export function build(s: Cast) {
  const r = rng(77),
    all: { x: number; z: number; r: number }[] = [],
    leafOf: Leaf[] = [];
  const tree = (m: ReturnType<typeof broad>, x: number, z: number, o: { turn?: number; r?: number; tag?: string; leaf?: Leaf; tint?: string; far?: boolean } = {}) => {
    s.add(m, { at: [x, s.ground(x, z), z], turn: o.turn ?? 0, tag: o.tag, tint: o.tint, shadow: !o.far });
    if (o.leaf) all.push({ x, z, r: o.r ?? 4 }), leafOf.push(o.leaf);
  };

  // ---- the strider
  const S = { at: [7.6, -0.75, -27.5] as V3, turn: 20, scale: 0.86 },
    st = strider(3),
    onS = (p: V3): V3 => add(rot(mul(p, S.scale), S.turn), S.at);
  s.add(st.meshes, { ...S, tag: "strider" });
  const far = strider(8, 0.5, REACHING),
    F = { at: [13.4, -0.3, -86] as V3, turn: 8, scale: 0.72 };
  s.add(far.meshes, { ...F, tag: "far", shadow: false });
  s.add(broad(47, { h: 2.6, r: 0.09, bark: "dark", limbs: 7, reach: 1.3, rise: 0.4, puff: [0.8, 0.55, 0.8], leaves: { cs: L.amber, leaf: 0.3, per: 30 } }), { at: add(rot(mul(far.back[1], F.scale), F.turn), F.at), shadow: false });
  const gard = [
    broad(41, { h: 2.0, r: 0.075, bark: "silver", limbs: 7, reach: 0.75, rise: 0.4, bare: 0.62, bend: 0.12, puff: [0.38, 0.26, 0.38], leaves: { cs: L.crimson, leaf: 0.13, per: 150 } }),
    tiered(42, { h: 2.5, r: 0.07, w: 0.7, tiers: 11, cs: L.teal, bare: 0.12, spray: 4 }),
    broad(43, { h: 2.1, r: 0.05, bark: "birch", limbs: 8, reach: 0.55, rise: 0.6, puff: [0.3, 0.3, 0.3], crown: "column", leaves: { cs: L.gold, leaf: 0.1, per: 160, core: 0 } }),
    tiered(44, { h: 1.6, r: 0.05, w: 0.55, tiers: 8, cs: L.deep, bare: 0.1, spray: 4 }),
    broad(45, { h: 0.9, r: 0.04, bark: "oak", limbs: 5, reach: 0.5, rise: 0.4, puff: [0.35, 0.26, 0.35], leaves: { cs: L.lime, leaf: 0.11, per: 150 } }),
    broad(46, { h: 1.2, r: 0.05, bark: "oak", limbs: 6, reach: 0.6, rise: 0.3, puff: [0.36, 0.25, 0.36], leaves: { cs: L.amber, leaf: 0.12, per: 150 } }),
  ];
  gard.forEach((g, i) => s.add(g, { at: onS(st.back[i]), turn: i * 70, scale: 1.35, lean: [jit(r, 7), jit(r, 7)] }));
  const bf = new Buf("foliage");
  for (let i = 0; i < 22; i++) {
    const b = pick(r, st.back);
    fern(bf, onS([b[0] + jit(r, 0.5), b[1] - 0.05, b[2] + 0.35 + jit(r, 0.35)]), r, 0.4 + 0.3 * r(), undefined, 7);
  }

  // ---- the great oak and the house in it
  const who = (p: ReturnType<typeof person>, at: V3, turn: number, tag?: string) => s.add(p.meshes, { at, turn, tag });
  const heroM = broad(1, { h: 14, r: 1.65, bark: "oak", limbs: 11, reach: 7, rise: 0.3, forks: 3, puff: [2.1, 1.35, 2.1], bare: 0.56, crown: "dome", leaves: { cs: L.moss, leaf: 0.23, per: 54 }, flare: 1.0, ivy: 1.2, turned: [L.gold, 0.2] }),
    tr = last.tr,
    rad = last.rad,
    trunk = (y: number) => {
      const j = ((y + 0.5) / 14.5) * (tr.length - 1),
        i = Math.max(0, Math.min(tr.length - 2, Math.floor(j)));
      return { c: mix(tr[i], tr[i + 1], j - i), r: lerp(rad[i], rad[i + 1], j - i) };
    };
  const hy = s.ground(HERO[0], HERO[2]);
  s.add(heroM, { at: [HERO[0], hy, HERO[2]], tag: "oak" });
  const v = new Works(5),
    V = (y: number): V3 => add(trunk(y).c, [HERO[0], hy, HERO[2]]),
    D = 4.7,
    dk = V(D),
    dr = trunk(D).r;
  v.deck(dk, dr, dr + 1.7, -0.75, 3.0, { gap: [-0.35, 0.1] });
  const pol = (c: V3, a: number, q: number, y = 0): V3 => [c[0] + Math.cos(a) * q, c[1] + y, c[2] + Math.sin(a) * q];
  v.hut(pol(dk, 1.05, dr + 1.75, 0.04), 1.2, 1.75, { roof: ["#b5523a", "#c96a44", "#9d4636", "#d58a52"], windows: [[1.75, 0.3], [0.35, 0.26], [2.7, 0.22]], door: 0.95 + 1.9, doorC: "#2f7480", pitch: 1.75, tip: [0.25, 0, 0.1], chimney: 3.6 });
  const up = V(8.6),
    ur = trunk(8.6).r;
  v.deck(up, ur, ur + 1.2, 1.2, 3.9, {});
  v.hut(pol(up, 2.55, ur + 1.25, 0.04), 0.88, 1.4, { roof: ["#3f7a80", "#5a9490", "#2f6270", "#7fa99a"], wall: "#d9c79a", windows: [[1.9, 0.22], [1.0, 0.2]], pitch: 2.0, tip: [-0.2, 0, 0.2] });
  v.stairs([HERO[0] + trunk(2).c[0], hy, HERO[2] + trunk(2).c[2]], (y) => trunk(y).r, 0.25, D, 4.6, 2.35);
  {
    // the door at the foot
    const a = 1.05,
      n: V3 = [Math.cos(a), 0, Math.sin(a)],
      f = pol(V(0.3), a, trunk(0.6).r * 1.3);
    v.door([f[0], hy + 0.1, f[2]], n, 0.55, 1.95, "#b04a34", true);
    const sill: V3 = [f[0] + n[0] * 0.3, hy + 0.2, f[2] + n[2] * 0.3];
    who(person(6, { h: 1.5, coat: "#5b7f4a", long: 0.14, hat: "bun", hair: "#b9b0a4", scarf: "#d9694a", hands: [[0.16, 0.5, -0.14], [0.2, 0.86, 0.2]], skin: 3 }), [sill[0] + 0.12, sill[1], sill[2]], -38, "door");
    v.window(pol(V(2.75), a + 0.25, trunk(2.75).r * 1.06), [Math.cos(a + 0.25), 0.05, Math.sin(a + 0.25)], 0.27);
    v.window(pol(V(6.9), 0.55, trunk(6.9).r * 1.05), [Math.cos(0.55), 0.05, Math.sin(0.55)], 0.24);
    for (const [q, w, h] of [[0.35, 0.85, 0.16], [0.75, 1.05, 0.06]]) s.add(boulder(60 + h * 100, [w, 0.2, 0.42], "#a39c88", 0.25, 0.05), { at: [f[0] + n[0] * q, hy + h - 0.02, f[2] + n[2] * q], turn: 90 - (a * 180) / Math.PI });
    v.lantern(add(f, [0.75, 2.05, 0.3]), 1.6);
    v.beam(add(f, [0.3, 2.15, -0.3]), add(f, [0.8, 2.07, 0.32]), 0.03);
  }
  // the second tree, far over the water, and the bridge to it
  const T2: V3 = [11.6, 0, -48];
  tree(broad(6, { h: 8, r: 0.6, bark: "pine", limbs: 8, reach: 2, rise: 0.3, puff: [1.2, 0.8, 1.2], bare: 0.75, leaves: { cs: L.deep, leaf: 0.25, per: 30 }, flare: 0.7, bend: 0.03 }), T2[0], T2[2], { r: 5 });
  v.deck([T2[0], 5.6, T2[2]], 0.7, 1.9, 1.4, 4.4);
  const br = v.bridge(pol(dk, -0.15, dr + 1.6), [T2[0] - 1.6, 5.6, T2[2] + 0.9], 1.5);
  v.string(add(br[0], [0, 2.1, 0]), add(br[br.length - 1], [0, 2.1, 0]), 1.5, 12, 1.5);
  const A = pol(dk, 1.6, dr + 1.6, 0),
    hang = V(8.0);
  void A, hang;
  // the jetty
  const jy = 0.2,
    J0: V3 = [-5.2, 0, -21.2],
    J1: V3 = [-1.75, 0, -21.9];
  v.jetty(J0, J1, 0.62, jy, ground);
  // lanterns along the way down to it
  const posts: V3[] = [[-7.7, 0, -26.2], [-6.9, 0, -22.6], [-4.7, 0, -20.3]].map((p) => [p[0], ground(p[0], p[2]), p[2]] as V3);
  posts.forEach((p, i) => {
    v.beam(p, add(p, [0.05, 2.3, 0]), 0.055);
    v.beam(add(p, [0, 2.2, 0]), add(p, [0.42, 2.32, 0.05]), 0.035);
    v.lantern(add(p, [0.4, 2.3, 0.05]), 1.5);
    if (i) v.rope(add(posts[i - 1], [0.05, 2.28, 0]), add(p, [0.05, 2.28, 0]), 0.35, 0.013);
  });
  s.add(v.done(), { tag: "works" });

  // ---- people
  const child: V3 = [-2.45, jy + 0.03, -21.75],
    kid = person(1, { h: 1.42, coat: "#d23c28", long: 0.36, legs: "#3a3f55", boots: "#6a452c", hair: "#2c1c14", scarf: "#f3e6c8", pack: "#d9a13a", hands: [[0.2, 0.53, -0.15], [0.36, 0.8, 0.06]], look: 0.35, step: 0.05, cell: 0.017 });
  who(kid, child, 14, "child");
  const hand = (k: ReturnType<typeof person>, i: number, at: V3, turn: number) => add(rot(k.hands[i], turn), at);
  const lh = hand(kid, 0, child, 14);
  s.add(lantern(add(lh, [0.02, -0.02, 0]), 1.35), {});
  const gift = new Buf("foliage"),
    gh = hand(kid, 1, child, 14);
  for (let i = 0; i < 26; i++) leaf(gift, add(gh, [0.02 + 0.016 * i, 0.02 + 0.006 * i, jit(r, 0.03)]), norm([0.7, 0.6 + jit(r, 0.8), jit(r, 1)]), [0, 1, 0.2], 0.13, 0.07, pick(r, L.lime), 1);
  s.add(gift.done());
  s.add(dog(), { at: [-3.45, jy + 0.03, -21.4], turn: 12, scale: 1.2, tag: "dog" });
  // on the bridge: one with a basket, one leaning to look
  const bp = (t: number) => br[Math.round(t * (br.length - 1))];
  who(person(2, { h: 1.7, coat: "#3f6f86", long: 0.22, hat: "wide", hatC: "#e2c078", pack: "#a9743c", legs: "#5a4a3a", hands: [[0.12, 0.5, -0.2], [0.1, 0.56, 0.24]], step: 0.11, skin: 2 }), add(bp(0.27), [0, 0.03, 0]), 46, "crossing");
  who(person(3, { h: 1.2, coat: "#e0a53a", long: 0.34, hat: "bobble", hatC: "#5f8f8a", hands: [[0.22, 0.7, -0.1], [0.3, 0.75, 0.12]], bow: 0.2, skin: 4 }), add(bp(0.7), [0.1, 0.03, 0.15]), 215, "crossing");
  // on the deck, watching
  who(person(4, { h: 1.65, coat: "#7a4a78", long: 0.12, hat: "bun", hair: "#d8d2c8", hands: [[0.2, 0.58, -0.14], [0.2, 0.58, 0.16]], skin: 1 }), add(pol(dk, 0.35, dr + 1.15), [0, 0.02, 0]), -10, "deck");
  // the boat under the strider
  const bo: V3 = [3.7, LEVEL - 0.02, -33.5];
  s.add(boat(), { at: bo, turn: -24, scale: 1.15, tag: "boat" });
  const rower = person(5, { h: 1.6, coat: "#2f6a74", hat: "wide", hatC: "#c9803f", sit: true, look: 0.7, hands: [[0.16, 0.72, -0.12], [0.2, 0.42, 0.2]], skin: 0 });
  who(rower, add(bo, [-0.2, 0.42, 0]), -24, "boat");
  s.add(lantern(add(bo, [1.35, 1.25, 0.6]), 1.7));
  const bw = new Buf();
  pipe(bw, [add(bo, [1.45, 0.4, 0.65]), add(bo, [1.4, 1.3, 0.62])], [0.025, 0.02], 5, () => col("#6a4a30"));
  s.add(bw.done());

  // ---- animals
  const deer = (seed: number, sex: string, gait: string, x: number, z: number, turn: number, phase = 0.3) => s.model("deer", seed, { sex, gait, phase, detail: 2 }, { x, z, turn, tag: "deer" });
  deer(1, "stag", "alert", -7.9, -37.5, -10);
  deer(2, "hind", "graze", -5.75, -35.5, -25);
  deer(3, "fawn", "stand", -6.75, -34.6, 25);
  const rock = boulder(21, [0.85, 0.55, 0.6], "#8d8f84", 0.75, 0.045),
    ra: V3 = [7.15, ground(7.15, -16.4), -16.4],
    rm = new Buf("foliage");
  s.add(rock, { at: ra });
  mossed(rm, rock, 2600, r, (p) => add(p, ra));
  s.add(rm.done());
  s.add(fox(), { at: [7.2, ground(7.15, -16.4) + 0.5, -16.4], turn: 196, scale: 1.12, tag: "fox" });
  s.add(heron(), { at: [5.6, LEVEL - 0.05, -19.2], turn: 205, tag: "heron" });
  const D0: V3 = [-0.2, LEVEL, -15.2];
  s.add(duck(), { at: D0, turn: 155, scale: 1.1, tag: "ducks" });
  s.add(duck(false, true), { at: add(D0, [1.1, 0, -1.7]), turn: 160, scale: 1.1, tag: "ducks" });
  for (let i = 0; i < 5; i++) s.add(duck(true), { at: add(D0, [0.55 + 0.32 * i + jit(r, 0.06), 0, 0.16 * i + jit(r, 0.12)]), turn: 155 + jit(r, 22), scale: 0.5, tag: "ducks" });
  const fl = new Buf("foliage");
  for (let i = 0; i < 13; i++) {
    const a = 0.25 + i * 0.13;
    bird(fl, [lerp(-0.5, 6.4, i / 12) + jit(r, 0.7), 16.6 + 1.6 * Math.sin(a * 2.2) + jit(r, 0.6), -40 + jit(r, 3)], 0.35 + jit(r, 0.25), 0.5 + 0.12 * r(), jit(r, 1), col("#465258"));
  }

  s.add(owl(), { at: [-6.0, 8.93, -25.5], turn: -75, scale: 1.45, tag: "owl" });
  // butterflies over the flowers
  const bfly = new Buf("foliage");
  for (const [x, y, z, c, a, f] of [[-4.35, 1.35, -12.1, "#f4d35e", 0.6, 0.7], [0.75, 0.75, -12.6, "#f7efe0", 2.4, 0.35], [-0.35, 0.95, -12.3, "#ef8a4a", 1.2, 0.9], [3.9, 0.75, -13.6, "#8fc7e8", 2.9, 0.5], [6.1, 1.5, -15.2, "#f4d35e", 0.2, 0.6]] as const) {
    const d: V3 = [Math.cos(a), 0.25, -Math.sin(a)],
      q: V3 = [Math.sin(a), 0, Math.cos(a)];
    for (const sd of [-1, 1])
      for (const [fw, L, w] of [[0.55, 0.115, 0.1], [-0.6, 0.085, 0.08]]) leaf(bfly, [x, y, z], norm(along(mul(q, sd * Math.cos(f)), [0, 1, 0], Math.sin(f), d, fw)), norm(along([0, 1, 0], q, -sd * 0.5)), L, w, col(c), 1, 0.7);
    pipe(bfly, [along([x, y, z], d, -0.05), along([x, y, z], d, 0.05)], [0.007, 0.007], 4, () => col("#2a211c"));
  }
  s.add(bfly.done());

  // ---- the small folk on the fallen trunk
  const lg: V3 = [-3.2, 0, -12.4],
    lt = -7;
  s.add(fallen(4, 5.2, 0.36), { at: [lg[0], ground(lg[0], lg[2]) - 0.05, lg[2]], turn: lt });
  const cast: [Parameters<typeof mote>[1], string, V3, number][] = [
    ["acorn", "#c98a4a", [0.13, 0.34, 0.1], 0.06],
    ["toadstool", "#e6cfa6", [0.12, 0.2, 0.13], -0.05],
    ["leaf", "#8fae5a", [0.08, 0.36, 0.12], 0.04],
    ["husk", "#a56a3e", [0.12, 0.18, 0.13], 0.05],
    ["bell", "#cdd7a2", [0.13, 0.32, 0.1], -0.06],
    ["snail", "#b98f6a", [0.12, 0.2, 0.13], 0.05],
  ];
  const seeds: [V3, V3][] = [];
  const carry = new Buf(),
    carryG = new Buf("emissive");
  cast.forEach(([hat, body, arm, step], i) => {
    const x = [2.2, 1.45, 0.45, -0.1, -1.15, -2.2][i],
      p = add(rot([x, 0, 0.02], lt), [lg[0], ground(lg[0], lg[2]) + 0.52 - 0.02 * x, lg[2]]),
      m = mote(i + 1, hat, body, { arm, step }),
      sc = 1.28 + jit(r, 0.16),
      t = lt - 30 + jit(r, 16);
    s.add(m.meshes, { at: p, turn: t, scale: sc, tag: "motes" });
    const h = add(rot(mul(m.hand, sc), t), p);
    if (i % 2 === 0) {
      // a glowing seed on a stem
      const e = add(h, [0.1, 0.2, 0.02]);
      pipe(carry, curve([add(h, [-0.02, -0.12, 0]), h, add(h, [0.05, 0.17, 0.01]), e], 3), Array(10).fill(0.008), 4, () => col("#7a8a4a"));
      seeds.push([add(e, [0.01, -0.05, 0]), i === 2 ? [0.2, 1, 0.75] : [1, 0.66, 0.2]]);
      ball(carryG, add(e, [0.01, -0.05, 0]), 0.055, mul(col(["#ffa82e", "#3fdcae", "#ffb43c"][i / 2]), 0.34), 12);
    }
  });
  s.add([carry.done(), carryG.done()]);

  // ---- trees
  const T = tree;
  T(broad(4, { h: 6.5, r: 0.42, bark: "oak", limbs: 9, reach: 3.4, rise: 0.5, puff: [1.3, 0.8, 1.3], weep: 4.6, lean: [-1.2, 0, 0.6], leaves: { cs: L.willow, leaf: 0.17, per: 40, core: 0 } }), 13.6, -18.8, { leaf: "lime", r: 4 });
  T(broad(3, { h: 12, r: 0.2, bark: "birch", stems: 3, limbs: 18, reach: 2.2, rise: 0.6, puff: [0.75, 0.75, 0.75], crown: "column", leaves: { cs: L.gold, leaf: 0.17, per: 44, core: 0 }, flare: 0.4 }), 16, -37, { leaf: "gold", r: 4.5 });
  T(broad(2, { h: 8, r: 0.3, bark: "dark", limbs: 11, reach: 3.4, rise: 0.3, puff: [1.2, 0.75, 1.2], leaves: { cs: L.crimson, leaf: 0.22, per: 46 } }), 12.8, -46, { leaf: "crimson", r: 5 });
  T(broad(9, { h: 3.6, r: 0.13, bark: "dark", limbs: 9, reach: 1.8, rise: 0.5, puff: [0.7, 0.5, 0.7], leaves: { cs: L.blush, leaf: 0.15, per: 150, core: 0 } }), 11.6, -25.5, { leaf: "blush", r: 2.5 });
  T(bones(7, { h: 12, r: 0.5 }), 20.5, -46);
  T(tiered(5, { h: 21, r: 0.45, w: 3.8, tiers: 21, cs: L.teal, detail: 0.7 }), 0.5, -60, { leaf: "teal", r: 4 });
  T(tiered(8, { h: 24, r: 0.45, w: 2.9, tiers: 24, cs: L.gold, droop: 0.6, detail: 0.7 }), 17.5, -66, { leaf: "gold", r: 5 });
  T(broad(12, { h: 5.2, r: 0.2, bark: "dark", limbs: 10, reach: 2.6, rise: 0.25, puff: [1.0, 0.55, 1.0], crown: "tiers", leaves: { cs: L.wine, leaf: 0.18, per: 50 } }), -17.5, -31, { leaf: "wine", r: 3.5 });
  T(padPine(16, { h: 14, r: 0.45, pads: 8, w: 3.2, cs: L.teal, lean: [2, 0, 0], detail: 0.8 }), -24, -46, { leaf: "teal", r: 4 });
  T(broad(14, { h: 9, r: 0.22, bark: "silver", limbs: 12, reach: 2.6, rise: 0.7, puff: [0.9, 0.9, 0.9], crown: "column", leaves: { cs: L.amber, leaf: 0.18, per: 40, core: 0.4 } }), -14, -52, { leaf: "amber", r: 4 });
  // the giants behind, half gone in the mist
  T(broad(21, { h: 27, r: 1.1, bark: "beech", limbs: 14, reach: 9, rise: 0.4, puff: [3.2, 2.2, 3.2], bare: 0.55, crown: "dome", leaves: { cs: L.gold, leaf: 0.45, per: 12 }, detail: 0.8 }), -8, -78, { leaf: "gold", r: 10, far: true });
  T(broad(22, { h: 30, r: 1.3, bark: "oak", limbs: 14, reach: 10, rise: 0.4, puff: [3.4, 2.2, 3.4], bare: 0.6, crown: "dome", leaves: { cs: L.moss, leaf: 0.45, per: 12 }, detail: 0.8 }), 46, -80, { leaf: "moss", r: 10, far: true });
  T(padPine(23, { h: 31, r: 0.9, pads: 11, w: 6, cs: L.deep, detail: 0.6 }), -26, -70, { leaf: "deep", r: 8, far: true });
  T(tiered(24, { h: 34, r: 0.7, w: 5, tiers: 26, cs: L.deep, bare: 0.35, detail: 0.5 }), 1.5, -100, { leaf: "deep", r: 6, far: true });
  T(broad(25, { h: 24, r: 0.8, bark: "beech", limbs: 13, reach: 7, rise: 0.5, puff: [2.6, 2, 2.6], bare: 0.5, leaves: { cs: L.amber, leaf: 0.45, per: 11 }, detail: 0.8 }), -19, -98, { leaf: "amber", r: 9, far: true });
  T(padPine(26, { h: 28, r: 0.8, pads: 10, w: 5.5, cs: L.teal, lean: [-3, 0, 0], detail: 0.6 }), 40, -70, { leaf: "teal", r: 8, far: true });
  T(tiered(27, { h: 30, r: 0.6, w: 4.4, tiers: 24, cs: L.teal, bare: 0.3, detail: 0.5 }), -34, -92, { leaf: "teal", r: 6, far: true });
  T(tiered(28, { h: 27, r: 0.6, w: 4.2, tiers: 22, cs: L.gold, bare: 0.25, detail: 0.5, droop: 0.6 }), 36, -98, { leaf: "gold", r: 6, far: true });

  // far off: many kinds, thin in the mist, so that the flat ground has no edge
  const kinds: Leaf[] = ["gold", "moss", "teal", "amber", "deep", "lime", "crimson", "wine"];
  for (let i = 0; i < 44; i++) {
    const z = -84 - 70 * r(),
      x = lerp(-0.62, 0.62, (i + r()) / 44) * -z,
      k = kinds[Math.floor(r() * 8)],
      h = 9 + 15 * r(),
      sd = 300 + i;
    // keep the light clear where the story is, and round the far strider
    const q = x / -z;
    if ((q > 0.02 && q < 0.21) || (q > -0.22 && q < 0.03 && (z > -112 || i % 2))) continue;
    const m =
      i % 4 === 0
        ? tiered(sd, { h: h * 1.25, r: 0.35, w: h * (0.13 + 0.1 * r()), tiers: 15, cs: L[k === "wine" ? "deep" : k], bare: 0.1 + 0.25 * r(), detail: 0.3, spray: 3, droop: 0.2 + 0.5 * r() })
        : i % 4 === 1
          ? padPine(sd, { h: h * 1.1, r: 0.35, pads: 6, w: 3 + 2 * r(), cs: L[k === "crimson" ? "teal" : k], lean: [jit(r, 3), 0, 0], detail: 0.35 })
          : broad(sd, { h, r: 0.25 + 0.3 * r(), bark: pick(r, ["oak", "beech", "birch", "dark", "silver"]), limbs: 8, reach: 2.5 + 3 * r(), rise: 0.2 + 0.5 * r(), puff: [1.6 + r(), 1.1 + r(), 1.6 + r()], crown: pick(r, ["round", "dome", "column", "fan"]), bare: 0.25 + 0.4 * r(), leaves: { cs: L[k], leaf: 0.5, per: 9 }, detail: 0.6 });
    s.add(m, { at: [x, -0.1, z], shadow: false });
  }
  // brakes of low growth between
  const bush = new Buf("foliage"),
    far2 = new Buf("foliage");
  const low = (b: Buf, x: number, z: number, R: number, k: Leaf, lf: number, per: number) => {
    const ps = Array.from({ length: 5 + Math.floor(r() * 4) }, () => {
      const q = R * (0.35 + 0.35 * r()),
        a = r() * TAU,
        d = R * 0.75 * Math.sqrt(r()),
        X = x + Math.cos(a) * d * 1.3,
        Z = z + Math.sin(a) * d;
      return { c: [X, ground(X, Z) + q * 0.55 + (R - d) * 0.35, Z] as V3, r: [q, q * 0.8, q] as V3 };
    });
    clumps(b, ps, { cs: L[k], leaf: lf, per }, r);
  };
  for (let i = 0; i < 70; i++) {
    const z = -56 - 80 * r(),
      x = jit(r, 0.6) * -z;
    if (shore(x, z) < 2 || (x / -z > 0.05 && x / -z < 0.2 && z > -90) || (x / -z > -0.2 && x / -z < 0 && z > -95)) continue;
    low(far2, x, z, 1 + 2 * r(), kinds[Math.floor(r() * 8)], 0.4, 8);
  }
  for (const [x, z, R, k] of [[-14.6, -24.4, 1.1, "amber"], [14.2, -30.5, 1.5, "deep"], [11.8, -21.6, 0.9, "amber"], [0.2, -40.5, 1.2, "lime"], [10.8, -38.5, 1.3, "blush"], [-12.6, -42, 1.7, "teal"], [17, -26, 1.6, "crimson"]] as const) low(bush, x, z, R, k, 0.15, 70);
  s.add(bush.done());
  s.add(far2.done(), { shadow: false });

  // ---- the floor
  const g = new Buf("foliage"),
    w = new Buf(),
    gl = new Buf("emissive"),
    /** Where a place falls in the picture: 0 to 1 across, 0 to 1 down. */
    seen = (p: V3): [number, number] => [0.5 + (0.9437 * p[0]) / (-1 - p[2]), 0.606 - (p[1] - 2.6) / ((-1 - p[2]) * 0.6886)],
    inFrame = (x: number, z: number, m = 1.15) => z < -8.5 && Math.abs(x) < -z * 0.53 * m + 1;
  let n = 0;
  for (let i = 0; i < 90000 && n < 34000; i++) {
    // more of it near
    const z = -9 - 62 * r() ** 2.1,
      x = jit(r, 1) * (-z * 0.62 + 1),
      sh = shore(x, z);
    if (sh < 0.25 || path(x, z) < 0.12) continue;
    const pat = vnoise(x / 3.1, z / 3.1, 41),
      d = -z;
    if (r() > 0.25 + 0.9 * smooth(0.3, 0.65, pat)) continue;
    const h = (0.13 + 0.3 * smooth(0.45, 0.85, pat) * (0.4 + r())) * (1 + 0.012 * d) * (sh < 1.2 ? 1.35 : 1) * (z > -12.9 && x < 1 ? 0.55 : 1);
    tuft(g, [x, ground(x, z), z], r, h, d < 24 ? 7 : 4, 0.35 + 0.45 * vnoise(x / 5, z / 5, 42) + 0.1 * r(), 0.1 + 0.004 * d, shade(x, z));
    n++;
  }
  // flowers, in drifts of one kind
  const drifts: [number, number, number, number, string, "daisy" | "bell" | "spike" | "umbel", number][] = [
    [-6.6, -15.2, 1.5, 34, "#fff3dc", "daisy", 0.34],
    [-5.2, -18.4, 1.1, 20, "#f2b63c", "daisy", 0.36],
    [9.2, -15.8, 1.2, 16, "#b58ad6", "spike", 0.75],
    [-8.6, -19.5, 1.3, 15, "#d86aa0", "spike", 0.85],
    [-12.8, -24.5, 1.6, 22, "#fff0e0", "umbel", 0.7],
    [7.2, -14.4, 0.9, 16, "#7f8ee0", "bell", 0.4],
    [-1.6, -26.5, 1.8, 26, "#f6e27a", "daisy", 0.4],
    [-5.8, -30, 2.4, 26, "#e8a0b8", "spike", 0.75],
    [13, -22, 2, 20, "#fff3dc", "umbel", 0.75],
  ];
  for (const [x0, z0, q, k, c, kind, h] of drifts)
    for (let i = 0; i < k; i++) {
      const a = r() * TAU,
        e = q * Math.sqrt(r()),
        x = x0 + Math.cos(a) * e * 1.4,
        z = z0 + Math.sin(a) * e;
      if (shore(x, z) < 0.3 || path(x, z) < 0.1) continue;
      flower(g, [x, ground(x, z), z], r, h * (0.75 + 0.5 * r()), mix(col(c), [1, 1, 1], 0.15 * r()), kind);
    }
  for (let i = 0; i < 74; i++) {
    const x = -5.6 + 4.6 * r(),
      z = -11.12 - 0.93 * r();
    flower(g, [x, ground(x, z), z], r, 0.26 + 0.2 * r(), mix(col("#6f7fe6"), col("#c08ae6"), r()), "bell");
  }
  // ferns
  for (const [x, z, k] of [[-7.0, -13.2, 0.8], [8.9, -17.4, 0.8], [10.2, -19, 1], [7.0, -15.3, 0.6], [-13.8, -26, 1.1], [-7.8, -28.5, 0.8], [-14.5, -28, 1.2], [9.3, -14.2, 0.9], [-0.9, -11.4, 0.55], [-3.5, -11.75, 0.5], [-1.9, -11.65, 0.45], [-5.3, -11.6, 0.45], [-4.75, -11.5, 0.4], [12.4, -23.4, 1], [-9.9, -17, 0.9], [-3.4, -28.8, 0.8], [-2.2, -31, 0.9]] as const)
    if (shore(x, z) > 0.1) fern(g, [x, ground(x, z), z], r, k * (0.9 + 0.2 * r()), z > -13.8 && x < 0 ? (r() < 0.25 ? ["#5f4a24", "#94682e", "#b98a44"] : ["#234a3a", "#386a48", "#5f8a50"]).map(col) : r() < 0.3 ? ["#7a5a24", "#c08a34", "#e6bf5a"].map(col) : undefined, 9 + Math.floor(r() * 4));
  // reeds at the water's edge
  for (let i = 0; i < 900; i++) {
    const z = -9.5 - 50 * r() ** 1.5,
      x = jit(r, 1) * (-z * 0.6),
      q = shore(x, z);
    if (q > 0.35 || q < -0.7 || vnoise(x / 2.4, z / 2.4, 51) < 0.6 || !inFrame(x, z)) continue;
    if (z > -19.3 && Math.abs(seen([x, 0, z])[0] - 0.79) < 0.045) continue;
    if (Math.hypot(x + 2.5, z + 21.5) < 3.2 || (x < 2.5 && z > -16 && r() < 0.6)) continue;
    reeds(g, [x, Math.max(ground(x, z), LEVEL - 0.4), z], r, 9, 0.75 + 0.5 * r(), 0.35, 0.3 + 0.5 * vnoise(x / 3, z / 3, 52));
  }
  // flags in the near corner, dark against the water
  for (const [x, z, k] of [[5.35, -11.5, 34], [4.75, -11.25, 18], [5.9, -12.1, 26]] as const) {
    for (let i = 0; i < k; i++) {
      const c = ramp(["#1f4636", "#33664a", "#5f8f56"].map(col), r()),
        a = r() * TAU,
        q = 0.3 * Math.sqrt(r());
      blade(g, [x + Math.cos(a) * q, LEVEL - 0.25, z + Math.sin(a) * q], 0.75 + 0.55 * r(), 0.026, a, 0.12 + 0.35 * r() ** 2, mul(c, 0.6), c, 0.7);
    }
    for (let i = 0; i < k / 5; i++) {
      const p: V3 = [x + jit(r, 0.3), LEVEL + 0.72 + 0.4 * r(), z + jit(r, 0.2)],
        c = pick(r, ["#f0c23a", "#f0c23a", "#7f6fd8"].map(col));
      pipe(g, [[p[0] - 0.04, LEVEL - 0.2, p[2]], p], [0.012, 0.009], 4, () => col("#4f7a48"));
      for (let j = 0; j < 3; j++) {
        const a = j * 2.094 + i;
        leaf(g, p, norm([Math.cos(a), -0.35, Math.sin(a)]), norm([Math.cos(a) * 0.4, 1, Math.sin(a) * 0.4]), 0.13, 0.09, c, 1, 1.15);
        leaf(g, p, norm([Math.cos(a + 1.05) * 0.4, 1, Math.sin(a + 1.05) * 0.4]), norm([Math.cos(a), 0.2, Math.sin(a)]), 0.1, 0.05, mix(c, [1, 1, 1], 0.2), 1, 1.1);
      }
    }
  }
  // lilies
  for (const [x0, z0, k, q] of [[-0.9, -12.6, 12, 1.0], [2.6, -12.2, 10, 1.1], [4.2, -14.6, 9, 1.0], [-1.2, -18.2, 9, 0.9], [2.7, -23.5, 8, 1.2], [1.4, -28.8, 10, 1.6], [7.6, -21.8, 9, 1.1]] as const)
    for (let i = 0; i < k; i++) {
      const a = r() * TAU,
        e = q * Math.sqrt(r()) * 1.3,
        x = x0 + Math.cos(a) * e * 1.3,
        z = z0 + Math.sin(a) * e;
      if (shore(x, z) > -0.45) continue;
      lily(g, x, z, LEVEL + 0.004 * i, r, 0.14 + 0.2 * r(), r() < 0.26 ? pick(r, ["#eec9c4", "#e08a9e", "#e6b0c0"]) : undefined);
    }
  lily(g, 1.95, -12.9, LEVEL + 0.05, r, 0.4);
  s.add(frog(), { at: [1.98, LEVEL + 0.06, -12.9], turn: -40, scale: 1.25, tag: "frog" });
  // toadstools
  const red = col("#cf3f2c"),
    tan = col("#c98f5a"),
    ivory = col("#e9dcc0"),
    blue = col("#6f8fc0");
  for (const [x, z, h, R, c, glow, sp] of [[-5.3, -13.2, 0.42, 0.24, red, 0, 1], [-5.0, -13.5, 0.27, 0.16, red, 0, 1], [-5.6, -13.45, 0.2, 0.12, red, 0, 1], [8.5, -15.4, 0.55, 0.33, blue, 1, 0], [8.95, -15.1, 0.36, 0.22, blue, 1, 0], [8.15, -14.9, 0.25, 0.15, blue, 1, 0], [9.4, -15.6, 0.7, 0.36, blue, 1, 0], [-8.4, -30.4, 0.8, 0.5, tan, 0, 0], [-7.9, -30.9, 0.55, 0.36, tan, 0, 0], [-14.1, -26.9, 1.3, 0.75, ivory, 1, 0], [-14.9, -26.3, 0.9, 0.5, ivory, 1, 0], [-13.4, -26.4, 0.6, 0.36, ivory, 1, 0], [-4.4, -11.8, 0.42, 0.2, blue, 1, 0], [-4.12, -11.7, 0.3, 0.14, blue, 1, 0], [-4.66, -11.7, 0.24, 0.11, blue, 1, 0], [-2.75, -11.75, 0.3, 0.15, red, 0, 1], [-2.5, -11.65, 0.2, 0.1, red, 0, 1], [-1.7, -12.0, 0.22, 0.13, tan, 0, 0], [-1.5, -12.15, 0.15, 0.09, tan, 0, 0]] as [number, number, number, number, V3, number, number][])
    toadstool(w, glow ? gl : null, [x, ground(x, z), z], r, h, R, c, { spots: !!sp });
  // stones
  for (const [i, [x, z, a, b, c, m]] of ([[-0.6, -10.9, 0.55, 0.35, 0.45, 0.7], [10.6, -16.4, 1.1, 0.9, 0.9, 0.75], [-3.9, -24.6, 0.8, 0.5, 0.6, 0.7], [-3.0, -25.2, 0.45, 0.3, 0.4, 0.5], [12.4, -28.5, 1.4, 1.1, 1.1, 0.8], [2.2, -39.5, 0.9, 0.55, 0.8, 0.6], [-7.2, -14.2, 0.5, 0.35, 0.45, 0.8]] as const).entries())
    s.add(boulder(i + 3, [a, b, c], ["#7f8786", "#8d8a7e", "#76808a"][i % 3], m, Math.max(0.035, a * 0.07)), { at: [x, Math.max(ground(x, z), LEVEL - 0.15), z], turn: i * 67 });
  // leaves under each tree in its own colour, a few on the water
  const fallenLeaves = new Buf("foliage"),
    drop = (x: number, z: number, k: Leaf, s0 = 0.15) => {
      const sh = shore(x, z);
      if (!inFrame(x, z)) return;
      const wet = sh < 0.05;
      if (!wet && sh < 0.25) return;
      litter(fallenLeaves, [x, wet ? LEVEL + 0.022 : ground(x, z) + 0.02 + 0.2 * r() ** 2, z], r, s0 * (0.8 + 0.5 * r()), ramp(L[k], 0.4 + 0.55 * r()));
    };
  for (const t of [...all, { x: HERO[0], z: HERO[2], r: 9 }].map((t, i) => ({ ...t, k: leafOf[i] ?? "gold" }))) {
    if (t.z < -60) continue;
    for (let i = 0; i < 130 + 60 * t.r; i++) {
      const a = r() * TAU,
        d = t.r * 1.5 * r() ** 0.6;
      drop(t.x + Math.cos(a) * d, t.z + Math.sin(a) * d, t.k as Leaf, 0.17);
    }
  }
  for (let i = 0; i < 420; i++) {
    const x = -6.6 + 6.2 * r(),
      z = -11.05 - 1.25 * r();
    if (shore(x, z) > 0.2) litter(fallenLeaves, [x, ground(x, z) + 0.12 + 0.15 * r(), z], r, 0.1 + 0.05 * r(), ramp(L[pick(r, ["gold", "amber", "crimson", "gold"] as Leaf[])], 0.4 + 0.5 * r()));
  }
  for (let i = 0; i < 420; i++) drop(-6.6 + 6.4 * r(), -11.4 - 6 * r() ** 2, pick(r, ["gold", "amber", "crimson", "gold", "lime"] as Leaf[]), 0.12);
  for (let i = 0; i < 260; i++) drop(jit(r, 1) * 9, -11.5 - 24 * r(), pick(r, ["gold", "amber", "crimson", "lime"] as Leaf[]), 0.11);
  s.add(fallenLeaves.done());
  void carpets;

  // ---- rings on the water: where it drips from the chin, round the legs, behind the ducks
  const rg = new Buf("foliage"),
    ring = (x: number, z: number, R: number, w: number, k = 1, a0 = 0, a1 = TAU) => {
      let p0 = -1,
        p1 = -1;
      for (let i = 0; i <= 48; i++) {
        const a = lerp(a0, a1, i / 48),
          e = w * (0.4 + 0.6 * vnoise(a * 2.2 + R * 7, R * 3, 8)),
          c: V3 = mul(col("#eef0dc"), k * (0.75 + 0.35 * vnoise(a * 3, R, 9))),
          q0 = rg.v([x + Math.cos(a) * (R - e), LEVEL + 0.02, z + Math.sin(a) * (R - e)], c, [0, 1, 0]),
          q1 = rg.v([x + Math.cos(a) * (R + e), LEVEL + 0.02, z + Math.sin(a) * (R + e)], c, [0, 1, 0]);
        if (p0 >= 0) rg.quad(p0, q0, q1, p1);
        p0 = q0;
        p1 = q1;
      }
    };
  const chin = onS([-11.2, 0, 2.2]);
  for (const [i, R] of [0.18, 0.42, 0.74, 1.12].entries()) ring(chin[0], chin[2] + 0.1, R, 0.026, 1 - 0.14 * i);
  for (const f of [[-3.2, 1.95], [-1.6, -1.7], [2.9, 1.75], [4.5, -1.65]]) {
    const c = onS([f[0], 0, f[1]]);
    for (const [i, R] of [1.15, 1.6, 2.2].entries()) ring(c[0], c[2], R, 0.03, 0.8 - 0.15 * i);
  }
  ring(5.6, -19.2, 0.28, 0.018, 0.9);
  ring(5.6, -19.2, 0.52, 0.018, 0.7);
  for (const [i, R] of [0.5, 0.85, 1.3].entries()) ring(D0[0] + 0.1, D0[2], R, 0.016, 0.8 - 0.15 * i, -1.0, 1.0);
  s.add(rg.done(), { shadow: false });

  // ---- shafts of light through the crowns
  const bm = new Buf("beam"),
    az = (-7 * Math.PI) / 180,
    el = (21 * Math.PI) / 180,
    down: V3 = [-Math.sin(az) * Math.cos(el), -Math.sin(el), Math.cos(az) * Math.cos(el)];
  for (const [x, y0, z, L0, w, k] of [[-13.5, 13, -34, 30, 0.5, 0.45], [-10.4, 13.5, -36, 32, 0.3, 0.8], [-8.4, 14, -38, 33, 0.7, 0.9], [-6.2, 14, -40, 30, 0.35, 0.8], [-4.4, 14.5, -42, 30, 0.7, 0.7], [15.5, 15, -34, 33, 0.8, 0.5]]) {
    const a: V3 = [x, y0, z],
      side: V3 = [1, 0, 0],
      N = 10;
    let l: number[] = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N,
        p = along(a, down, L0 * t),
        f = Math.sin(Math.PI * Math.min(1, t * 1.02)) ** 0.7 * k * 0.1,
        row = [-1, -0.7, -0.35, 0, 0.35, 0.7, 1].map((q) => {
          const e = f * Math.cos((q * Math.PI) / 2) ** 2 * 3.6;
          return bm.v(along(p, side, q * w * 1.7 * (0.7 + 0.7 * t)), [e, 0.82 * e, 0.5 * e], [0, 0, 1]);
        });
      if (i) for (let q = 0; q < 6; q++) bm.quad(l[q], l[q + 1], row[q + 1], row[q]);
      l = row;
    }
  }
  // a soft bloom round every small light
  const halo = (p: V3, R: number, c: V3, k: number) => {
    const m = bm.v(p, mul(c, k), [0, 0, 1]);
    let l = -1,
      l2 = -1;
    for (let i = 0; i <= 24; i++) {
      const a = (i / 24) * TAU,
        d: V3 = [Math.cos(a), Math.sin(a), 0],
        e = bm.v(along(p, d, R * 0.4), mul(c, k * 0.32), [0, 0, 1]),
        o = bm.v(along(p, d, R), [0, 0, 0], [0, 0, 1]);
      if (l >= 0) bm.tri(m, l, e), bm.quad(l, l2, o, e);
      l = e;
      l2 = o;
    }
  };
  const WARM: V3 = [1, 0.62, 0.24];
  for (const [p, q] of v.lights) halo(add(p, [0, 0, 0.12]), 0.42 * q, WARM, 0.55);
  halo(add(lh, [0.02, -0.3, 0.15]), 0.75, WARM, 0.6);
  halo(add(bo, [1.35, 0.84, 0.75]), 0.8, WARM, 0.55);
  for (const [p, c] of seeds) halo(add(p, [0, 0, 0.08]), 0.27, c, 0.75);
  // smoke from the chimney
  {
    const c = add(pol(dk, 1.05, dr + 1.75, 0), pol([0, 0, 0], 3.6, 0.9, 3.9)),
      ps = curve([c, add(c, [0.3, 0.8, 0]), add(c, [0.95, 1.5, 0.2]), add(c, [1.5, 2.3, 0.3]), add(c, [2.6, 2.9, 0.4]), add(c, [4.2, 3.5, 0.6])], 7);
    let l: number[] = [];
    ps.forEach((p, i) => {
      const t = i / (ps.length - 1),
        k = 0.17 * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.9)) * (0.75 + 0.4 * vnoise(t * 7, 3, 5)),
        row = [-1, -0.4, 0.3, 1].map((q) => bm.v(add(p, [q * (0.12 + 0.5 * t), q * 0.1 * t, 0]), Math.abs(q) === 1 ? [0, 0, 0] : [k ** 0.6, k ** 0.6 * 0.98, k ** 0.6 * 0.95], [0, 0, 1]));
      if (i) for (let q = 0; q < 3; q++) bm.quad(l[q], l[q + 1], row[q + 1], row[q]);
      l = row;
    });
  }
  s.add(bm.done());

  // ---- in the air: leaves coming down, and lights that are nobody's
  const airy = new Buf("foliage");
  for (let i = 0; i < 130; i++) {
    const z = -12 - 34 * r(),
      x = jit(r, 1) * -z * 0.55;
    const y = 0.6 + 12 * r(),
      [sx, sy] = seen([x, y, z]);
    // (none over a face)
    if ((sx > 0.29 && sx < 0.58 && sy > 0.54 && sy < 0.8) || (sx > 0.76 && sy > 0.69)) continue;
    litter(airy, [x, y, z], r, 0.13 + 0.05 * r(), pick(r, ["#e8ae34", "#d9662a", "#f1cf5a", "#c23a30", "#b9bf4e"].map(col)), false);
  }
  for (let i = 0; i < 34; i++) {
    const z = -11.5 - 26 * r() ** 1.3,
      x = jit(r, 1) * -z * 0.53,
      R = 0.01 + 0.016 * r() ** 2;
    ball(gl, [x, ground(x, z) + 0.4 + 2.6 * r() ** 1.5, z], R * (1 - z * 0.03), mul(col(pick(r, ["#ffc850", "#ffb040", "#ffd878"])), 0.34), 6);
  }
  s.add([bf.done(), fl.done(), g.done(), w.done(), gl.done(), airy.done()]);
  void along, ramp, norm;
}

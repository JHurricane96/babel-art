// Animals and people for the entry scene. Each faces +x, feet at the origin.
import { Mesh, tube, rng, hex, add, sub, mul, norm, mix, lerp, clamp, tone, blob, n3, poly, box, lathe, stick, frame, TAU, type V3, type MeshData } from "./kit";
import { GLOW } from "./props";

const limb = (m: Mesh, pts: V3[], r: number[], col: V3 | ((i: number) => V3), sides = 6) => tube(m, { p: pts, r, w: pts.map(() => 0) }, sides, (i) => (typeof col === "function" ? col(i) : col), { capStart: true });

/** A heron, wading. About 1.5 m to the crown. */
export function heron(): MeshData[] {
  const m = new Mesh("solid"), slate = hex("#8296ac"), pale = hex("#e4e8ea"), dark = hex("#39424e"), bill = hex("#f0b030"), leg = hex("#6a6048");
  // body, tipped up at the front
  blob(m, [0, 0.9, 0], [0.4, 0.2, 0.17], (u) => (u[1] < -0.3 ? mix(slate, pale, 0.6) : u[0] < -0.5 ? dark : tone(slate, 0.9 + 0.2 * u[1])), { lvl: 2, rough: 0.05, facet: 0.35, turn: 0 });
  // folded wing and the dark tail tips
  for (const s of [-1, 1]) {
    poly(m, [[0.22, 1.02, s * 0.15], [-0.25, 0.98, s * 0.19], [-0.62, 0.74, s * 0.08], [-0.1, 0.8, s * 0.19]], [tone(slate, 0.85), tone(slate, 0.8), dark, tone(slate, 0.7)]);
  }
  poly(m, [[-0.3, 0.92, 0.1], [-0.3, 0.92, -0.1], [-0.68, 0.72, 0]], dark);
  // breast plumes
  for (let k = 0; k < 5; k++) poly(m, [[0.3, 0.92, (k - 2) * 0.05], [0.26, 0.86, (k - 2) * 0.05 + 0.03], [0.3 - k * 0.01, 0.62, (k - 2) * 0.04]], pale);
  // neck, an S
  limb(m, [[0.26, 0.96, 0], [0.42, 1.08, 0], [0.44, 1.24, 0], [0.33, 1.36, 0], [0.3, 1.5, 0], [0.38, 1.6, 0], [0.47, 1.63, 0]], [0.085, 0.07, 0.055, 0.05, 0.048, 0.05, 0.055], (i) => (i < 2 ? mix(slate, pale, 0.5) : pale), 7);
  blob(m, [0.5, 1.64, 0], [0.1, 0.065, 0.058], (u) => (u[1] > 0.35 && u[0] < 0.6 ? dark : pale), { lvl: 1, rough: 0, facet: 0.3 });
  limb(m, [[0.56, 1.645, 0], [0.74, 1.625, 0], [0.9, 1.6, 0]], [0.04, 0.026, 0.004], bill, 5);
  limb(m, [[0.47, 1.69, 0], [0.3, 1.66, 0], [0.16, 1.58, 0]], [0.016, 0.014, 0.004], dark, 4);
  // legs: one straight, one lifted a little
  limb(m, [[-0.02, 0.8, 0.06], [0.0, 0.42, 0.06], [-0.02, -0.1, 0.06]], [0.03, 0.02, 0.018], leg, 4);
  limb(m, [[0.04, 0.8, -0.06], [0.13, 0.5, -0.06], [0.05, 0.1, -0.06], [0.12, 0.02, -0.06]], [0.03, 0.02, 0.018, 0.012], leg, 4);
  return [m.done()];
}

/** A walker in a cloak and a wide hat, a pack on the back and a lantern on a staff. `arm` raises a hand. */
export function walker(cloak: V3, o: { hat?: V3; staff?: boolean; wave?: boolean; sit?: boolean; pack?: boolean } = {}): MeshData[] {
  const m = new Mesh("solid"), e = new Mesh("emissive"), skin = hex("#e0a878"), dark = hex("#3a2c2a"), straw = o.hat ?? hex("#ecd690");
  const sit = !!o.sit, hip = sit ? 0.42 : 0.86;
  if (sit) {
    limb(m, [[0, hip, 0.09], [0.4, hip + 0.02, 0.1], [0.44, hip - 0.42, 0.1]], [0.085, 0.07, 0.06], dark, 5);
    limb(m, [[0, hip, -0.09], [0.4, hip + 0.02, -0.1], [0.46, hip - 0.38, -0.1]], [0.085, 0.07, 0.06], dark, 5);
  } else {
    limb(m, [[0, hip, 0.09], [0.16, 0.45, 0.09], [0.22, 0.04, 0.09], [0.34, 0.03, 0.09]], [0.09, 0.07, 0.06, 0.05], dark, 5);
    limb(m, [[0, hip, -0.09], [-0.1, 0.45, -0.09], [-0.3, 0.1, -0.09], [-0.2, 0.02, -0.09]], [0.09, 0.07, 0.06, 0.05], dark, 5);
  }
  // cloak
  lathe(m, [0, 0, 0], [[0.36, hip - 0.38], [0.3, hip + 0.1], [0.22, hip + 0.42], [0.17, hip + 0.62], [0.09, hip + 0.7]], 8, (i, k) => tone(cloak, 0.82 + 0.12 * (k % 2) + 0.06 * i), { wob: (i, k) => (i === 0 ? 0.9 + 0.25 * ((k * 7) % 3) / 2 : 1), f: (p) => [p[0] - (hip + 0.5 - p[1]) * 0.12, sit && p[1] < hip ? hip : p[1], p[2]] });
  blob(m, [0.03, hip + 0.82, 0], 0.125, () => skin, { lvl: 1, rough: 0, facet: 0.3 });
  lathe(m, [0.02, hip + 0.9, 0], [[0.4, 0], [0.16, 0.12], [0.02, 0.24]], 9, (i, k) => tone(straw, 0.85 + 0.15 * (k % 2)));
  if (o.pack ?? true) {
    box(m, [-0.26, hip + 0.1, 0], [0.24, 0.46, 0.36], hex("#7a5a34"));
    lathe(m, [0, 0, 0], [[0.11, -0.24], [0.11, 0.24]], 6, () => hex("#4a7a86"), { f: (p) => [-0.26 + p[0], hip + 0.66 + p[2], p[1]], capTop: hex("#3a6a76"), capBot: hex("#3a6a76") });
  }
  // arms
  if (o.wave) limb(m, [[0.05, hip + 0.6, 0.18], [0.16, hip + 0.78, 0.3], [0.2, hip + 1.08, 0.34]], [0.055, 0.045, 0.04], cloak, 5);
  if (o.staff ?? true) {
    limb(m, [[0.05, hip + 0.58, -0.18], [0.22, hip + 0.4, -0.25], [0.36, hip + 0.5, -0.27]], [0.055, 0.045, 0.04], cloak, 5);
    stick(m, [0.42, 0, -0.27], [0.34, 2.05, -0.27], 0.022, hex("#6a4a2c"), 4);
    stick(m, [0.34, 2.03, -0.27], [0.56, 2.08, -0.27], 0.016, hex("#6a4a2c"), 4);
    lathe(e, [0.55, 1.86, -0.27], [[0.04, -0.11], [0.085, -0.04], [0.085, 0.05], [0.04, 0.11]], 6, () => GLOW.lamp);
  }
  return [m.done(), e.done()];
}

/** A fox, sitting, looking along +x. */
export function fox(): MeshData[] {
  const m = new Mesh("solid"), red = hex("#d8682a"), white = hex("#f4ead8"), dark = hex("#3a2a26");
  // haunches and chest
  blob(m, [-0.12, 0.2, 0], [0.22, 0.2, 0.17], () => red, { lvl: 1, rough: 0.05, facet: 0.4 });
  limb(m, [[-0.1, 0.24, 0], [0.04, 0.4, 0], [0.12, 0.56, 0]], [0.17, 0.14, 0.1], (i) => red, 7);
  poly(m, [[0.19, 0.56, 0.06], [0.19, 0.56, -0.06], [0.14, 0.2, -0.08], [0.14, 0.2, 0.08]], white);
  // front legs
  for (const s of [-1, 1]) limb(m, [[0.12, 0.4, s * 0.07], [0.16, 0.18, s * 0.07], [0.17, 0, s * 0.07], [0.23, 0, s * 0.07]], [0.05, 0.035, 0.03, 0.025], (i) => (i > 1 ? dark : red), 5);
  // head
  blob(m, [0.2, 0.68, 0], [0.11, 0.095, 0.105], (u) => (u[1] < -0.3 ? white : red), { lvl: 1, rough: 0, facet: 0.4 });
  limb(m, [[0.26, 0.66, 0], [0.36, 0.63, 0], [0.4, 0.62, 0]], [0.055, 0.03, 0.012], (i) => (i > 1 ? dark : white), 5);
  for (const s of [-1, 1]) poly(m, [[0.15, 0.74, s * 0.04], [0.2, 0.75, s * 0.1], [0.16, 0.9, s * 0.085]], s > 0 ? red : tone(red, 0.8));
  // tail, curled round
  limb(m, [[-0.28, 0.12, 0], [-0.42, 0.1, 0.12], [-0.4, 0.1, 0.3], [-0.24, 0.08, 0.4], [-0.1, 0.07, 0.42]], [0.07, 0.1, 0.11, 0.09, 0.02], (i) => (i > 2 ? white : red), 6);
  return [m.done()];
}

/** A bird on the wing; `flap` -1 wings down to 1 up. Span about 1 m. */
export function bird(col: V3, flap: number, tip: V3 = col): MeshData[] {
  const m = new Mesh("solid");
  blob(m, [0, 0, 0], [0.22, 0.07, 0.07], () => col, { lvl: 0, rough: 0, facet: 0.5 });
  for (const s of [-1, 1]) {
    poly(m, [[0.1, 0.02, 0], [-0.1, 0.02, 0], [-0.08, 0.02 + flap * 0.16, s * 0.3], [0.08, 0.02 + flap * 0.16, s * 0.3]], col);
    poly(m, [[0.08, 0.02 + flap * 0.16, s * 0.3], [-0.08, 0.02 + flap * 0.16, s * 0.3], [-0.06, 0.02 + flap * 0.12, s * 0.58]], tip);
  }
  poly(m, [[-0.2, 0, 0.03], [-0.2, 0, -0.03], [-0.36, 0.01, 0]], tip);
  return [m.done()];
}

/** A duck on the water; small ones follow. */
export function duck(s = 1, body: V3 = hex("#8a6a48"), head: V3 = hex("#2c6a4a")): MeshData[] {
  const m = new Mesh("solid");
  blob(m, [0, 0.07 * s, 0], [0.2 * s, 0.1 * s, 0.12 * s], (u) => (u[0] < -0.6 ? tone(body, 0.6) : body), { lvl: 1, rough: 0, facet: 0.4, flat: 0.5 });
  limb(m, [[0.13 * s, 0.1 * s, 0], [0.17 * s, 0.22 * s, 0]], [0.045 * s, 0.04 * s], head, 5);
  blob(m, [0.18 * s, 0.25 * s, 0], 0.06 * s, () => head, { lvl: 0, rough: 0 });
  limb(m, [[0.22 * s, 0.245 * s, 0], [0.3 * s, 0.235 * s, 0]], [0.025 * s, 0.012 * s], hex("#e8b030"), 4);
  poly(m, [[-0.16 * s, 0.1 * s, 0.05 * s], [-0.16 * s, 0.1 * s, -0.05 * s], [-0.27 * s, 0.17 * s, 0]], tone(body, 0.7));
  return [m.done()];
}

/** An owl, sitting. */
export function owl(): MeshData[] {
  const m = new Mesh("solid"), br = hex("#8a6a4a"), pale = hex("#e8dcc0");
  blob(m, [0, 0.2, 0], [0.13, 0.2, 0.13], (u) => (u[0] > 0.4 ? pale : br), { lvl: 1, rough: 0, facet: 0.4 });
  blob(m, [0.01, 0.44, 0], [0.12, 0.1, 0.13], (u) => (u[0] > 0.5 ? pale : br), { lvl: 1, rough: 0, facet: 0.4 });
  for (const s of [-1, 1]) { poly(m, [[0.0, 0.5, s * 0.05], [0.02, 0.5, s * 0.12], [0.0, 0.6, s * 0.11]], br); blob(m, [0.115, 0.46, s * 0.05], 0.022, () => hex("#f0b020"), { lvl: 0, rough: 0 }); }
  return [m.done()];
}

/** A hare, sitting up. */
export function hare(): MeshData[] {
  const m = new Mesh("solid"), c = hex("#a88c68");
  blob(m, [0, 0.14, 0], [0.17, 0.14, 0.11], () => c, { lvl: 1, rough: 0, facet: 0.4 });
  blob(m, [0.12, 0.3, 0], [0.08, 0.075, 0.065], () => c, { lvl: 1, rough: 0, facet: 0.4 });
  for (const s of [-1, 1]) limb(m, [[0.1, 0.34, s * 0.03], [0.07, 0.5, s * 0.045], [0.05, 0.6, s * 0.04]], [0.022, 0.028, 0.008], tone(c, 0.9), 4);
  blob(m, [-0.17, 0.12, 0], 0.045, () => hex("#f4ead8"), { lvl: 0, rough: 0 });
  return [m.done()];
}

/** A butterfly, wings half up. */
export function butterfly(col: V3, up: number): MeshData[] {
  const m = new Mesh("solid");
  for (const s of [-1, 1]) { poly(m, [[0, 0, 0], [0.05, up * 0.05, s * 0.06], [-0.01, up * 0.06, s * 0.07]], col); poly(m, [[0, 0, 0], [-0.045, up * 0.035, s * 0.05], [-0.01, up * 0.06, s * 0.07]], tone(col, 0.8)); }
  return [m.done()];
}
/** A kingfisher, perched. */
export function kingfisher(): MeshData[] {
  const m = new Mesh("solid"), blue = hex("#1c8ac8"), or = hex("#f08a2c");
  blob(m, [0, 0.07, 0], [0.055, 0.075, 0.05], (u) => (u[0] > 0.2 ? or : blue), { lvl: 1, rough: 0, facet: 0.4 });
  blob(m, [0.02, 0.17, 0], [0.05, 0.042, 0.042], (u) => (u[1] < -0.2 && u[0] > 0 ? hex("#f4ead8") : blue), { lvl: 1, rough: 0, facet: 0.4 });
  limb(m, [[0.06, 0.17, 0], [0.16, 0.165, 0]], [0.016, 0.003], hex("#2a2a30"), 4);
  poly(m, [[-0.03, 0.04, 0.02], [-0.03, 0.04, -0.02], [-0.09, -0.03, 0]], blue);
  return [m.done()];
}

// The young of those that keep them in the middle of the herd: a caribou's calf, and the musk ox's. Not small copies: their
// legs are long, their bodies slight, their heads short and large for them, and they have no horns yet. (beast-kit.ts)
import { hex, lerp, mix, smooth, tone, type V3 } from "./mesh";
import { each, ears, tail, type Build, type Leg, type Slice } from "./beast-kit";
import { FAR_BEASTS, sized } from "./painted-beasts-far";
import { WASTE_BEASTS } from "./painted-beasts-waste";

/** `k` as large; its legs `legs` times as long for that, its body `slim` as thick, its head `big` times as large and `short` as long. */
export function young(b: Build, k: number, o: { legs: number; slim: number; big: number; short: number }, own: Partial<Build>): Build {
  const c = sized(b, k),
    up = c.hind.at[1] * (o.legs - 1),
    leg = (l: Leg): Leg => ({ ...l, at: [l.at[0], l.at[1] + up], len: l.len.map((v) => v * (1 + up / l.at[1])) as Leg["len"], r: l.r.map(([a, d], i): [number, number] => (i < 2 ? [a * o.slim, d * o.slim] : [a, d])) });
  return {
    ...c,
    trunk: c.trunk.map(([x, y, w, u, d, col]): Slice => [x, y + up, w * o.slim, u * lerp(1, o.slim, 0.6), d * o.slim, col]),
    hind: leg(c.hind),
    fore: leg(c.fore),
    neck: { ...c.neck, at: [c.neck.at[0], c.neck.at[1] + up], r: c.neck.r.map(([s, off, w, u, d, col]): Slice => [s, off, w * o.slim, u * o.slim, d * o.slim, col]) },
    head: c.head.map(([f, u, w, a, d, col]): Slice => [f * o.big * o.short, u * o.big, w * o.big, a * o.big, d * o.big, col]),
    // (quicker on its feet than its mother)
    walk: { ...c.walk, seconds: b.walk.seconds * Math.sqrt(k * o.legs) },
    run: { ...c.run, seconds: b.run.seconds * Math.sqrt(k * o.legs) },
    ...own,
  };
}

// ---- The caribou's calf, 0.72 m at the shoulder: red brown, darker down the back, pale about the nose and the belly.
const CC = { coat: hex("#7a604b"), pale: hex("#b09f89"), dark: hex("#4d3f36") },
  plain = (r: Slice[], c: V3) => r.map((s): Slice => [s[0], s[1], s[2], s[3], s[4], c]),
  face = (r: Slice[], c: V3, end: V3) => r.map((s, i): Slice => [s[0], s[1], s[2], s[3], s[4], i > r.length - 3 ? end : c]),
  calf0 = young(FAR_BEASTS.caribou, 0.55, { legs: 1.14, slim: 0.76, big: 1.16, short: 0.8 }, {}),
  CALF: Build = {
    ...calf0,
    coat: CC.coat,
    under: CC.pale,
    trunk: plain(calf0.trunk, CC.coat),
    mark: (_x, up, own) => mix(own, CC.dark, 0.5 * smooth(0.6, 0.95, up)),
    neck: { ...calf0.neck, lie: 26, r: plain(calf0.neck.r, CC.coat).map((s): Slice => [s[0], s[1], s[2] * 0.86, s[3] * 0.84, s[4] * 0.7, s[5]]) },
    head: face(calf0.head, CC.coat, CC.dark),
    hind: { ...calf0.hind, low: tone(CC.coat, 0.8) },
    fore: { ...calf0.fore, low: tone(CC.coat, 0.8) },
    carry: { walk: [30, -30], run: [26, -22], look: [54, -16], graze: -66, stoop: 5 },
    melt: 0.07,
    more(k) {
      ears(k, -0.02, 0.028, 0.034, 0.1, 0.022, CC.coat, 0.04);
      tail(k, calf0.trunk[1][0], calf0.trunk[1][1] + 0.04, 0.08, 0.016, CC.coat, CC.pale, 0.2, 0.04);
    },
  };

// ---- The musk ox's calf, 0.7 m: a round dark ball of wool on legs that show, a pale saddle just begun, no horns.
const MC = { coat: hex("#4a3b30"), warm: hex("#6e5742"), leg: hex("#a59077") },
  calf1 = young(WASTE_BEASTS.muskox, 0.54, { legs: 1.14, slim: 0.86, big: 1.12, short: 0.64 }, {}),
  MCALF: Build = {
    ...calf1,
    coat: MC.coat,
    under: tone(MC.coat, 0.85),
    trunk: calf1.trunk.map(([x, y, w, u, d]): Slice => [x, y, w, u, d * 0.72]),
    mark: (x, up, own) => mix(own, MC.warm, 0.75 * smooth(0.1, 0.8, up + 0.12 * Math.sin(x * 37))),
    shag: () => 0.02,
    neck: { ...calf1.neck, r: calf1.neck.r.map(([s, o, w, u, d]): Slice => [s, o, w * 0.95, u, d * 0.72]) },
    hind: { ...calf1.hind, low: MC.leg },
    fore: { ...calf1.fore, low: MC.leg },
    carry: { walk: [4, -40], run: [6, -30], look: [24, -26], graze: -72, stoop: 5 },
    more(k) {
      ears(k, -0.03, 0.02, 0.075, 0.075, 0.024, MC.coat, 0.2);
      // wool standing off it all round, longest low down
      each([14, 40, 110][k.detail], (t, i) => {
        const up = lerp(0.8, -0.85, (i * 0.618) % 1);
        k.lock(k.on(lerp(-0.44, 0.36, t), up, i % 2 ? 1 : -1, -0.02), [-0.6, -0.7, (i % 2 ? 1 : -1) * 0.35], 0.09 + 0.05 * k.R(), [0.05, 0.034, 0.024][k.detail], tone(mix(MC.coat, MC.warm, 0.6 * smooth(-0.2, 0.7, up)), 0.85 + 0.35 * k.R()), 0.04, 0.3);
      });
      each([4, 12, 30][k.detail], (t, i) => k.lock(k.N(lerp(-0.1, 0.9, t), lerp(0.09, 0.04, t), 0.07 * (i % 2 ? 1 : -1)), [-0.5, -0.4, (i % 2 ? 1 : -1) * 0.5], 0.1 + 0.03 * k.R(), [0.045, 0.034, 0.024][k.detail], tone(MC.coat, 0.85 + 0.35 * k.R()), 0.04, 0.4));
    },
  };
export const YOUNG: Record<string, Build> = { "caribou-calf": CALF, "muskox-calf": MCALF };

// What stands in the great canyon, scene by scene, told in each scene's own metres (lands/canyon.ts): `s` metres into the land, `d` metres toward the gorge. The road takes it up as it does all marks (../marks.ts).
import type { Params } from "../../concept/models/types";
import { hash2 } from "../../vista/common";
import { type Piece, ROPE } from "../marks";
import { CAN, canyonWay, handAt, overhangAt, rimAt, springGreen, springRun, townStep } from "./canyon";

/** Where the canyon's own models are told from (../canyon.ts): metres in, metres toward the gorge, height over the rim. */
export const SITS = {
  town: (): [number, number, number] => [CAN.town!.at, -20, CAN.bench + 20],
  roof: (): [number, number, number] => [...overhangAt(0, 40), CAN.cave!.roof],
  spring: (): [number, number, number] => [CAN.spring!.at, -60, CAN.bench],
};
const sits = (model: string, [s, d, h]: readonly [number, number, number]): Piece => ({ model, s, d, to: "world", at: "rim", up: h - canyonWay(s) });
/** The colours of what is built of clay. */
const EARTH = ["#efdcb4", "#e2bf92", "#f2e2c2", "#d9a987"];
/** What lies or stands on a ledge beside the path: metres on, metres toward the gorge (less than 0: by the wall), turned how, how large. */
const RESTS: [string, number, number, number, number, Params?][][] = [
  [["shrine", 0, -8.4, 0, 1.2], ["folk-sit", 4.6, -7.6, 0.4, 1]],
  [["ledgejuniper", 0, -10, 0, 1, { h: 5.4 }]],
  [["cairn", 0, 7.4, 0, 1.2]],
  [["handcart", 0, -7.4, 0.3, 1.1], ["crates", 3.4, -8.4, 1, 1], ["folk-tea", -3.6, -7.8, 0.3, 1]],
  [["polelantern", 0, -7.4, 0, 1, { lit: 1 }], ["pots", 2.4, -8.2, 0.7, 1.1]],
  [["ledgejuniper", 0, 8, 0, 1, { h: 4 }], ["folk-sit-2", 4, 6.8, 3.2, 1]],
  [["ruin", 0, -13, 0.4, 0.8]],
];
export function canyonMarks(): Piece[][] {
  const C = CAN, { lookout: O, bones: B, spring: P, town: T, cave: V, green: G } = C, out: Piece[][] = [];
  if (B) out.push([{ model: "giantbones", seed: B.seed, params: { wall: 0 }, s: B.at, d: -17.2, up: -0.4 },
    // (its wall's face lies 1.5 m behind its middle; one sees it from the bench. And who digs them out)
    { model: "folk-hoe", s: B.at - 11, d: -7.5, round: 2.4 }, { model: "folk-hoe-2", s: B.at + 5, d: -8.5, round: 1.7 }, { model: "folk-pails", s: B.at + 15, d: -6, round: 0.4 }]);
  // (a village on top of the rock the river goes round: houses close together about its head, and some along its neck; each on level ground, a stone's throw from the edge)
  if (C.bend?.kind === "village") {
    const E = C.bend, head = rimAt(E.at) + E.out, l: Piece[] = []; for (let i = 0; i < 160 && l.length < 26; i++) { const v = i < 90 ? (hash2(i, 1, 685 + C.n) - 0.5) * 1.3 * E.thick : 40 + 150 * hash2(i, 1, 685 + C.n), a = (hash2(i, 2, 685 + C.n) - 0.5) * (v > 40 ? 0.95 : 1.3) * E.thick; if (v < 0 && Math.hypot(a, v) > 0.68 * E.thick) continue; const s = E.at + a, d = head + v; if (l.some((o) => Math.hypot(o.s - s, o.d - d) < 15)) continue; const tower = hash2(i, 3, 685 + C.n) < 0.2; l.push(tower ? { model: "beehive", seed: 5, s, d, to: "out", size: 2.6 } : { model: "mudhouse", seed: i % 5, params: { lit: 1, earth: EARTH[i % 4] }, s, d, to: "out", round: Math.PI + 0.6 * (hash2(i, 4, 685 + C.n) - 0.5), size: 1.6 + 0.5 * hash2(i, 5, 685 + C.n) }); }
    out.push(l.filter((p) => p.d < head + 0.2 * E.thick), l.filter((p) => p.d >= head + 0.2 * E.thick));
  }
  // (houses at both heads of the bridge over the inner gorge, lamps by its posts, flags over the way, somebody who sells tea)
  const X = C.crossing; if (X?.kind === "village") for (const k of [-1, 1]) {
    const h = handAt(X.at + k * 60), at = (a: number) => X.at + k * (X.gap + a), l: Piece[] = ([[17, 15], [33, 27], [21, -17], [38, -14], [52, 17], [30, -34], [58, -27]] as const).map(([a, d], i): Piece => { const da = 4 * (hash2(i, k + 2, 686 + C.n) - 0.5); return i === 4 && k > 0 ? { model: "beehive", seed: 5, s: at(a), d: d + da, to: "out", size: 1.6 } : { model: "mudhouse", seed: (i + (k > 0 ? 2 : 0)) % 5, params: { lit: 1, earth: EARTH[(i + 1) % 4] }, s: at(a + da), d, to: "out", round: (d > 0 ? Math.PI : 0) + 0.3 * (hash2(i, k + 5, 686 + C.n) - 0.5), size: 1.15 }; });
    out.push(l, [...[9, 31, 54].map((a, i): Piece => ({ model: "polelantern", seed: i, params: { lit: 1 }, s: at(a), d: i % 2 ? -5.4 : 5.4, to: "out", round: i % 2 ? 0 : Math.PI })), { model: "flagline", seed: k + 1, params: { span: 23, sag: 0.08 }, s: at(26), d: 0, to: "out", up: 9.4 }, { model: "stall", seed: k + 1, s: at(24), d: 8.6 * h, to: "out", round: h > 0 ? Math.PI : 0, size: 1.15 }, { model: "folk-tea", s: at(44), d: 7.6, to: "out", round: 2 }, { model: "folk-pails", s: at(36), d: -7.2, to: "out", round: 1 }]);
  }
  // (from the rim over to a piece of the plain that was left standing)
  if (O) out.push(...[-1, 1].map((k): Piece[] => { const { span, sag, up, out } = ROPE(rimAt(O.at + k * O.by), O.gap); return [{ model: "ropebridge", seed: 0, params: { span, sag }, up, s: O.at + k * O.by, d: out(0), to: "out", at: "rim" }]; }),
    [{ model: "cairn", seed: 2, s: O.at + 0.3 * O.by, d: rimAt(O.at + 0.3 * O.by) + O.gap + 1.6 * O.thick, size: 1.4 }]);
  // (standing stones of the canyon's own beds, on the plain across from the rim. Models, not land)
  for (const q of C.stones) for (const p of q.stones) out.push([{ model: "rocktower", seed: p.seed, s: p.s, d: p.u, round: p.round, size: p.size }]);
  for (const q of C.rests) out.push(RESTS[q.kind].map(([model, ds, d, round, size, params]): Piece => ({ model, seed: q.seed, params, s: q.at + ds, d, to: "out", round, size })));
  if (P) {
    const s = (ds: number) => P.at + P.k * ds, houses = [P.house, ...(P.hut ? [P.hut] : [])],
      // (bananas on the garden steps, by the water and away from it, never in it nor by the house)
      garden = Array.from({ length: 90 }, (_, i): [number, number] => [(-0.88 + 1.76 * hash2(i, 1, 671 + C.n)) * P.half, -20 + (P.back + 38) * hash2(i, 2, 671 + C.n)]).filter(([a, d]) => springGreen(s(a), d * P.hand, a, d) > 0.6 && Math.abs(a - springRun(d)) > 5 && houses.every((h, k) => Math.hypot(a - h[0], d - h[1]) > 11 - 2 * k)).slice(0, 26);
    out.push([sits("canyonfalls", SITS.spring()), sits("canyonbrow", SITS.spring()), ...P.palms.map(([a, d], i): Piece => ({ model: "onetree", seed: i, params: { kind: "palm", h: 9 + 5 * hash2(i, 4, 671 + C.n) }, s: s(a), d, round: i * 2 })), ...garden.map(([a, d], i): Piece => ({ model: "onetree", seed: i % 6, params: { kind: "banana", h: 2.4 + 2 * hash2(i, 3, 671 + C.n) }, s: s(a), d, round: i })),
      ...houses.map(([a, d], i): Piece => ({ model: "mudhouse", seed: (2 + 3 * i + C.n / 1000) % 6, params: { lit: P.lit }, s: s(a), d, to: "out", round: 0.3 - 0.7 * i })),
      ...(P.lit ? [["folk-hoe", 10, 9, 1.1], ["folk-hoe-2", -9, -8, 2.4], ["folk-pails", 13, 4, 0.2]] as const : []).map(([model, a, d, round]): Piece => ({ model, s: s(P.house[0] + a), d: Math.min(-22, P.house[1] + d), round }))]);
  }
  // the town in the near wall, through which one walks: its roof and its walls; the houses on the street and on the step behind them, by halves; what hangs out over the drop; what goes on there
  if (T) {
    const s = (ds: number) => T.at + T.k * ds, h = T.half, shut = (ds: number) => Math.abs(ds - T.pier[0]) < 11, step = (ds: number) => townStep(ds) - 2.4,
      houses = T.houses.map((q): Piece => (q.seed < 0 ? { model: "beehive", seed: 5, s: s(q.ds), d: q.u, to: "out", size: q.size } : { model: "mudhouse", seed: q.seed, params: { lit: T.lived ? 1 : 0, earth: EARTH[q.earth] }, s: s(q.ds), d: q.u, to: "out", round: q.round, size: q.size })),
      along = (n: number, k: number, reach = 0.82) => Array.from({ length: n }, (_, i) => h * reach * (-1 + (2 * (i + 0.2 + 0.6 * hash2(i, k, 683 + C.n))) / n)).filter((ds) => !shut(ds));
    out.push([sits("townvault", SITS.town()), sits("townwork", SITS.town())], ...[-1, 1].map((k) => houses.filter((p) => Math.sign(p.s - T.at + 0.01) === k)));
    if (T.lived) {
      out.push(...T.gaps.map(([ds], i): Piece[] => [{ model: "hoist", seed: 1 + i, params: { drop: 18 + 14 * hash2(i, 9, 683 + C.n) }, s: s(ds), d: T.edge + 3, to: "out", foot: 4.5 }]),
        [...along(3, 1, 0.55).map((ds, i): Piece => ({ model: "flagline", seed: i, params: { span: 19 + 2 * i, sag: 0.08 }, s: s(ds), d: -3.5, to: "out", round: 0.16 * (i - 1), up: 11.2 + 0.7 * i })), ...along(5, 2).map((ds, i): Piece => ({ model: "polelantern", seed: i, params: { lit: 1 }, s: s(ds), d: i % 2 ? 6.2 : -7.4, to: "out", round: i % 2 ? Math.PI : 0 })), ...along(4, 3, 0.5).map((ds, i): Piece => ({ model: "polelantern", seed: i + 2, params: { lit: 1 }, s: s(ds), d: step(ds), to: "out" }))],
        // (who is about, and what stands on the street: out of the middle of the way, and off the stairs' feet)
        along(10, 4).map((ds, i): Piece => ({ model: ["folk-tea", "folk-sit", "folk-pails", "folk-child", "folk-child-2", "folk-well", "folk-pails-2", "folk-sit-2"][i % 8], s: s(ds), d: i % 8 === 7 ? 3.9 : -7.2 - 1.4 * hash2(i, 5, 683 + C.n), to: "out", round: i % 8 === 7 ? 3.2 : 6.28 * hash2(i, 6, 683 + C.n) })),
        along(7, 7).map((ds, i): Piece => ({ model: ["stall", "pots", "crates", "handcart", "pots", "stall", "crates"][i], seed: i, s: s(ds), d: -8.4, to: "out", round: [0, 1, 0.4, 1.3, 2, 0, 0.2][i], size: 1.15 })));
    }
  }
  // (the dwellings under the long overhang in the far wall, seen from the path across the gorge; lights in every one, for they are 380 m away and more)
  if (V) out.push([sits("canyonroof", SITS.roof()), ...(V.lived ? [sits("canyonlights", SITS.roof())] : []), ...V.houses.map(({ ds, q, w, h, round }, i): Piece => { const [s, d] = overhangAt(ds, q); return round ? { model: "beehive", seed: 5, s, d, to: "out", round: Math.PI, size: h / 4.4 } : { model: "mudhouse", seed: h > 8 ? 2 : i % 5, params: { lit: V.lived ? 1 : 0, earth: EARTH[i % 3] }, s, d, to: "out", round: Math.PI + 0.24 * (hash2(i, 5, 671 + C.n) - 0.5), size: Math.max(w / 6, h / 8) }; })]);
  // (houses down on the green floor, by the river: a dry place each, looked for along it)
  if (G) { const l: Piece[] = []; for (let i = 0; i < 40 && l.length < G.houses; i++) { const s = G.at + G.half * 0.7 * (2 * hash2(i, 1, 684 + C.n) - 1), hand = handAt(s), a = 100 + 460 * hash2(i, 2, 684 + C.n), q = C.run.off(s, a * hand); if (q > 48 && q < G.broad - 14 && l.every((o) => Math.hypot(o.s - s, o.d - a) > 16)) l.push({ model: "mudhouse", seed: i % 5, params: { lit: 1, earth: EARTH[i % 4] }, s, d: a, to: "out", round: 6.28 * hash2(i, 3, 684 + C.n), size: 1.2 }); } if (l.length) out.push(l); }
  return out;
}

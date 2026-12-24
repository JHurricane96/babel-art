// "Show me": where on the day's way a thing can be looked at. The worker looks for a place that suits it (its own country, room for it, nothing in between) and says where
// to stand and which way to look; the page goes there. Asked again, it goes to the next.
import { BIOMES } from "../../../engine/strata/biomes";
import { type Journey, cumulativeOf, pointAt, refine } from "../vista/journey";
import { G, biomeAt, ground } from "../vista/land";
import { belongs, site } from "./sites";
import { type Spot, look, score } from "./survey";

const SHORE = 0.45,
  EYE = 4.6;
/** The day's way as it is walked, made once: its points, how far along each is, and the same on the journey as planned. */
let day: { of: number; p: [number, number][]; cum: number[]; at: number[] } | undefined;
function fine(j: Journey, total: number) {
  if (day?.of === j.coarse[1][0]) return day;
  const p: [number, number][] = [j.coarse[0]],
    at = [0];
  for (let c = 0; c < total; c += 2500) {
    const to = Math.min(total, c + 2500),
      // (wading where there is no other way, as the walk does: without that nothing was found beyond the first such place)
      w = refine(j, ...p[p.length - 1], to, SHORE) ?? refine(j, ...p[p.length - 1], to, SHORE, true);
    if (!w || w.length < 2) continue;
    w.slice(1).forEach((q, i) => (p.push(q), at.push(c + ((to - c) * (i + 1)) / (w.length - 1))));
  }
  return (day = { of: j.coarse[1][0], p, cum: cumulativeOf(p), at });
}
const wet = (x: number, z: number) => {
  const h = ground(x, z);
  return G.level > h;
};
/** Whether a place at a height is seen from another, over the land. */
function sees(x0: number, z0: number, x: number, z: number, top: number) {
  const y = ground(x0, z0) + EYE;
  for (let i = 1; i < 16; i++) if (ground(x0 + ((x - x0) * i) / 16, z0 + ((z - z0) * i) / 16) > y + ((top - y) * i) / 16) return false;
  return true;
}
/** Whether a house stands between a place and another. */
function behind([ax, az]: [number, number], [bx, bz]: [number, number], houses: [number, number, number][]) {
  const l = Math.hypot(bx - ax, bz - az);
  return houses.some(([x, z, r]) => {
    const u = Math.min(1, Math.max(0, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / (l * l)));
    // (a house is longer than it is wide)
    return r > 3 && Math.hypot(bx - x, bz - z) > r - 0.5 && Math.hypot(ax + (bx - ax) * u - x, az + (bz - az) * u - z) < Math.min(r + 1, Math.hypot(bx - x, bz - z) - 0.3);
  });
}
export interface Shown {
  spot: Spot;
  /** Something built: the stretch of way it stands by, which one, of what kind, how far along from where we stand. */
  built?: { way: [number, number][]; seed: number; kind: string; s: number };
  /** Metres along the day's way, to go on from. */
  s: number;
}
/** What is looked for. `kind`: something built, as `site` takes it, and what must turn on it; `biomes`: any of these countries; `bank`: water near by; `stream`: the way goes over one. */
export interface Wanted {
  kind?: string;
  turns?: boolean;
  /** A kind of animal they must keep. */
  flock?: string;
  biomes?: number[];
  bank?: boolean;
  stream?: boolean;
  /** High over low land. */
  over?: boolean;
}
export function show(j: Journey, total: number, o: Wanted, after: number): Shown | undefined {
  const D = fine(j, total),
    all = D.cum[D.cum.length - 1],
    on = (s: number) => pointAt(D.p, D.cum, Math.max(0, Math.min(all, s))),
    coarseAt = (s: number) => {
      let i = 0;
      while (i + 1 < D.cum.length && D.cum[i + 1] < s) i++;
      return D.at[i];
    },
    stand = (s: number, az: number): Spot => {
      const [x, z] = on(s);
      return { at: coarseAt(s), x, z, az, staged: false, biome: biomeAt(x, z), score: 0 };
    },
    step = o.stream ? 3 : 90,
    // (a little further on than the last one; round to the beginning after the end)
    // (and the first time not at dawn, when little can be made out)
    from = after < 0 ? all * 0.17 : after + 700;
  for (let d = 0; d < all - 700; d += step) {
    const s = 100 + ((from - 100 + d) % (all - 700)),
      [x, z] = on(s),
      biome = biomeAt(x, z);
    if (o.biomes && !o.biomes.includes(biome)) continue;
    if (o.stream) {
      if (!wet(x, z) || wet(...on(s - 3))) continue;
      const [a, b] = on(s - 42);
      // (as wide as a bridge is built: works.ts)
      let w = 0;
      while (w < 46 && wet(...on(s + w))) w += 2;
      if (wet(a, b) || w < 4 || w >= 44) continue;
      return { spot: stand(s - 42, Math.atan2(x - a, z - b)), s };
    }
    if (o.kind) {
      if (!belongs(o.kind, biome)) continue;
      for (const seed of [1, 2, 3, 4, 5].map((k) => 1 + ((Math.floor(Math.abs(x * 3.1 + z * 1.7)) * k) % 60000))) {
        const way = Array.from({ length: 31 }, (_, i) => on(s + (i - 15) * 6)),
          it = site(way, seed, o.kind, true);
        if (!it || (o.turns !== undefined && o.turns !== it.turns.length > 0)) continue;
        const kept = o.flock ? it.flocks.find((f) => f.group.some(([k]) => k.startsWith(o.flock!))) : undefined;
        if (o.flock && !kept) continue;
        // from where is it seen best? Round about it, near enough, on dry ground, nothing in between, with land to look at behind it; a mill from before its sails or its wheel
        const t = it.turns[0],
          [tx, tz] = kept ? [kept.x, kept.z] : t ? [it.x + t.at[0], it.z - t.at[2]] : [it.x, it.z],
          low = ground(tx, tz),
          // (boats lie low, under the bank)
          top = it.floats ? it.y + 40 : o.kind === "boats" && !t ? Math.max(low, G.level) + 0.8 : low + 5,
          near = kept ? (o.flock === "hen" ? 9 : 21) : it.floats ? 95 : t ? 30 : o.kind.startsWith("wayside") ? 15 : o.kind === "boats" ? 26 : Math.min(62, 0.7 * it.r + 22);
        let best = -1e9,
          from: [number, number] = [0, 0];
        for (let k = 0; k < 60; k++) {
          const a = (k % 20) * 0.314,
            d = near * [1, 1.25, 0.85][Math.floor(k / 20)],
            p: [number, number] = [tx + Math.sin(a) * d, tz + Math.cos(a) * d];
          if (wet(...p) || it.clear.some(([u, v, r]) => Math.hypot(u - p[0], v - p[1]) < r + (kept ? 2.5 : 7)) || !sees(...p, tx, tz, top) || (kept && behind(p, [tx, tz], it.clear))) continue;
          const v = look(ground, ...p, a + Math.PI),
            w = score(v) - (v.face > 0.3 ? 6 : 0) + (t && !kept ? 2.2 * (Math.sin(a) * t.axis[0] - Math.cos(a) * t.axis[2]) : 0) - 0.05 * Math.abs(ground(...p) - ground(tx, tz));
          if (w > best) (best = w), (from = p);
        }
        if (best < -3) continue;
        return { spot: { at: coarseAt(s), x: from[0], z: from[1], az: Math.atan2(tx - from[0], tz - from[1]), staged: false, biome: biomeAt(...from), score: 0 }, built: { way, seed, kind: o.kind, s: 0 }, s };
      }
      continue;
    }
    // open ground before us, and as much of a view as there is; by the water if it is to be by the water
    let best = -1e9,
      az = 0;
    if (wet(x, z)) continue;
    for (let k = 0; k < 16; k++) {
      const a = k * 0.3927,
        at = (d: number, off = 0): [number, number] => [x + Math.sin(a + off) * d, z + Math.cos(a + off) * d];
      if (o.bank && ![18, 30, 42].some((d) => !wet(...at(d)) && wet(...at(d + 9)))) continue;
      const low = o.over ? Math.min(...[800, 1500, 2400, 3500, 5000].map((d) => ground(...at(d)))) : 0;
      if (o.over && ground(x, z) - low < 140) continue;
      if (!o.over && !o.bank && ![30, 50, 70].every((d) => [-0.25, 0.25].every((e) => !wet(...at(d, e)) && Math.abs(ground(...at(d, e)) - ground(...at(d - 8, e))) < 3.2))) continue;
      if (!o.over && !sees(x, z, ...at(55), ground(...at(55)) + 1.5)) continue;
      const l = look(ground, x, z, a),
        v = score(l) - (l.face > (o.over ? 0.05 : 0.3) ? 5 : 0) + (o.over ? (ground(x, z) - low) / 200 : 0);
      if (v > best) (best = v), (az = a);
    }
    if (best > 0.6) return { spot: stand(s, az), s };
  }
  return undefined;
}
/** The countries the day goes through, each with how much of the way is in it (m); and which of the things one may ask for could be met in them. */
export function countries(j: Journey, total: number, wants: Wanted[]): { countries: [number, number][]; met: boolean[] } {
  const n = new Map<number, number>();
  for (let s = 0; s < total; s += 100) {
    const b = biomeAt(...pointAt(j.coarse, j.coarseAt, s));
    if (BIOMES[b]) n.set(b, (n.get(b) ?? 0) + 100);
  }
  const l = [...n].filter(([, m]) => m >= 300);
  return { countries: l, met: wants.map((o) => (o.biomes ? l.some(([b]) => o.biomes!.includes(b)) : !o.kind || l.some(([b]) => belongs(o.kind!, b)))) };
}

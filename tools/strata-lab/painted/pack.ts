// A day's world, packed small, so that it can lie beside the page and need not be made there (worlds.mjs): the heights to 1.6 cm, each number told by how far it is from what the
// ones before it lead one to expect. Deflated, a day is some 0.4 MB. A world made in the browser goes through the same rounding (`settled`), so that the land is the same to the last
// bit however one came by it.
import type { LandData } from "../vista/land";
import type { Doing, Life, Planned } from "./wild/kinds";
import { type Plot, type Road, shut, unshut } from "./road";
import type { Spot } from "./survey";

/** The world, and the views of its default walk (worker.ts, `places`). */
export interface Day {
  land: LandData;
  spots: Spot[];
  /** Its road and what is built along it. */
  road?: Road;
  plots?: Plot[];
  /** What will be seen of its animals along the road, by the metre of it (wild/scout.ts); and those that live near it at the hour we are there (wild/plan.ts, `shown`). */
  scenes?: Planned[];
  life?: Life;
  /** How long its walk is (m), as the hours go by it. */
  long?: number;
}
const DOING: Doing[] = ["graze", "rest", "drink", "bathe", "trek", "watch", "hunt", "feed", "flee", "court", "fight", "shelter"],
  /** A group's day as a row of whole numbers, each point told by how far it is from the one before. */
  short = (l: Life) => ({ ...l, groups: l.groups.map((g) => [g.id, g.of, g.track.flatMap((q, i) => { const p = g.track[i - 1] ?? { hour: 0, x: 0, z: 0 }; return [Math.round(q.hour * 1000) - Math.round(p.hour * 1000), Math.round(q.x) - Math.round(p.x), Math.round(q.z) - Math.round(p.z), DOING.indexOf(q.doing), Number(q.needs.map((v) => Math.min(9, Math.round(v * 9))).join(""))]; })]) }),
  unshort = (l: ReturnType<typeof short>): Life => ({ ...l, groups: l.groups.map((q) => { const [id, of, n] = q as [number, [string, number][], number[]], track: Life["groups"][number]["track"] = []; let h = 0, x = 0, z = 0; for (let i = 0; i < n.length; i += 5) (h += n[i]), (x += n[i + 1]), (z += n[i + 2]), track.push({ hour: h / 1000, x, z, doing: DOING[n[i + 3]], needs: [...String(n[i + 4]).padStart(5, "0")].map((c) => Number(c) / 9) as [number, number, number, number, number] }); return { id, of, track }; }) });
/** The floats: the smallest difference that is kept, and whether there are places without a value (-1e9). */
const FLOATS = { h: [1 / 64, false], wet: [1 / 64, true], rough: [1 / 4096, false] } as const,
  BYTES = ["sea", "biome", "zone", "rock", "region"] as const,
  /** Of the way's points and of the rivers (m). */
  FINE = 1 / 16,
  LEVEL = 1 / 64;
type Floats = keyof typeof FLOATS;

/** Whole numbers in three planes of bytes, the low ones first: small ones, of either sign, leave the other two all but empty. */
function planes(d: Int32Array): Uint8Array {
  const n = d.length,
    out = new Uint8Array(3 * n);
  for (let i = 0; i < n; i++) {
    const z = d[i] < 0 ? -2 * d[i] - 1 : 2 * d[i];
    if (z >= 1 << 24) throw new Error("a day's world has numbers too large to pack");
    (out[i] = z & 255), (out[n + i] = (z >> 8) & 255), (out[2 * n + i] = z >> 16);
  }
  return out;
}
function whole(b: Uint8Array): Int32Array {
  const n = b.length / 3,
    d = new Int32Array(n);
  for (let i = 0; i < n; i++) {
    const z = b[i] | (b[n + i] << 8) | (b[2 * n + i] << 16);
    d[i] = z & 1 ? -((z + 1) >> 1) : z >> 1;
  }
  return d;
}
/** What a cell's neighbours lead one to expect of it: a plane through three of them; or, where the values lie in steps, as the one before. */
const expected = (q: Int32Array, i: number, n: number, steps: boolean) => {
  const x = i % n;
  return x && i >= n && !steps ? q[i - 1] + q[i - n] - q[i - n - 1] : x ? q[i - 1] : i >= n ? q[i - n] : 0;
};
/** The rivers' pieces, seven numbers each, column by column. A piece begins as a rule where the last ended. */
const column = (q: Int32Array[], c: number, i: number) => (c < 2 ? (i ? q[c + 2][i - 1] : 0) : c < 4 ? q[c - 2][i] : c === 4 ? (i ? q[5][i - 1] : 0) : c === 5 ? q[4][i] : i ? q[6][i - 1] : 0),
  unit = (c: number) => (c < 4 ? FINE : LEVEL);

export function pack(d: Day): Uint8Array {
  const { land: L, spots } = d,
    n = L.n,
    parts: Uint8Array[] = [];
  for (const k of Object.keys(FLOATS) as Floats[]) {
    const [step, holes] = FLOATS[k],
      a = L[k],
      q = new Int32Array(a.length),
      e = new Int32Array(a.length);
    for (let i = 0; i < a.length; i++) (q[i] = holes ? (a[i] < -1e8 ? 0 : Math.round(a[i] / step) + 65536) : Math.round(a[i] / step)), (e[i] = q[i] - expected(q, i, n, holes));
    parts.push(planes(e));
  }
  for (const k of BYTES) parts.push(L[k] ?? new Uint8Array(0));
  const R = L.rivers,
    m = R.length / 7,
    q = Array.from({ length: 7 }, (_, c) => Int32Array.from({ length: m }, (_, i) => Math.round(R[i * 7 + c] / unit(c))));
  for (let c = 0; c < 7; c++) parts.push(planes(q[c].map((v, i) => v - column(q, c, i))));
  const way = L.route?.coarse ?? [],
    w = [0, 1].map((c) => Int32Array.from(way, (p) => Math.round(p[c] / FINE)));
  for (const a of w) parts.push(planes(a.map((v, i) => v - (i > 1 ? 2 * a[i - 1] - a[i - 2] : i ? a[i - 1] : 0))));
  const head = new TextEncoder().encode(JSON.stringify({ seed: L.seed, n, cell: L.cell, places: L.places, climbs: L.climbs, gorge: L.gorge, dams: L.dams, eased: L.eased, scores: L.scores, route: L.route && { from: L.route.from, parts: L.route.parts, ...(L.route.led && { led: L.route.led }) }, spots, road: d.road && shut(d.road), plots: d.plots, scenes: d.scenes, life: d.life && short(d.life), long: d.long, sizes: parts.map((p) => p.length) })),
    out = new Uint8Array(4 + head.length + parts.reduce((s, p) => s + p.length, 0));
  new DataView(out.buffer).setUint32(0, head.length);
  out.set(head, 4);
  parts.reduce((o, p) => (out.set(p, o), o + p.length), 4 + head.length);
  return out;
}
export function unpack(b: Uint8Array): Day {
  const size = new DataView(b.buffer, b.byteOffset).getUint32(0),
    { seed, n, cell, places, climbs, gorge, dams, eased, scores, route, spots, road, plots, scenes, life, long, sizes } = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + size)));
  let o = 4 + size,
    k = 0;
  const next = () => b.subarray(o, (o += sizes[k++])),
    land = { seed, n, cell, places, ...(climbs?.length && { climbs }), ...(gorge && { gorge }), ...(dams?.length && { dams }), ...(eased?.length && { eased }), ...(scores && { scores }) } as LandData;
  for (const f of Object.keys(FLOATS) as Floats[]) {
    const [step, holes] = FLOATS[f],
      q = whole(next()),
      a = new Float32Array(q.length);
    for (let i = 0; i < q.length; i++) (q[i] += expected(q, i, n, holes)), (a[i] = holes ? (q[i] ? (q[i] - 65536) * step : -1e9) : q[i] * step);
    land[f] = a;
  }
  for (const f of BYTES) {
    const a = next().slice();
    if (a.length) land[f] = a;
  }
  const q = Array.from({ length: 7 }, () => whole(next())),
    m = q[0].length;
  land.rivers = new Float32Array(m * 7);
  // (each column leans on others of its own piece and of the one before)
  for (let i = 0; i < m; i++) for (let c = 0; c < 7; c++) land.rivers[i * 7 + c] = (q[c][i] += column(q, c, i)) * unit(c);
  const w = [whole(next()), whole(next())];
  for (const a of w) for (let i = 1; i < a.length; i++) a[i] += i > 1 ? 2 * a[i - 1] - a[i - 2] : a[i - 1];
  if (route) {
    const coarse = Array.from(w[0], (x, i) => [x * FINE, w[1][i] * FINE] as [number, number]),
      coarseAt = [0];
    for (let i = 1; i < coarse.length; i++) coarseAt.push(coarseAt[i - 1] + Math.hypot(coarse[i][0] - coarse[i - 1][0], coarse[i][1] - coarse[i - 1][1]));
    land.route = { ...route, coarse, coarseAt };
  }
  return { land, spots, road: road && unshut(road), plots, ...(scenes && { scenes }), ...(life && { life: unshort(life) }), ...(long && { long }) };
}
/** A world as it would come out of its file. */
export const settled = (land: LandData): LandData => unpack(pack({ land, spots: [] })).land;

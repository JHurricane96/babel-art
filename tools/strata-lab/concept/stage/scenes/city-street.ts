// Inside the city (city.ts, from its own street): broad steps climb between tall houses, a runnel of
// water beside them; on the right the houses open on the plain far below; over the end of the street
// hangs the summit that came loose. This is the street the walk would take, up and round the hill.
import type { Cast, Stage, V3 } from "../stage";
import { KINDS, tree } from "../kit";
import { Mason, STONE, TILE } from "../city";
import { block, frame, gull } from "../harbour";
import { MODELS } from "../../models/index";
import { Mesh, add, along, clamp, cross, hex, lerp, mix, norm, rng, smooth, tone, tube } from "../../models/mesh";
import { vnoise } from "../../../vista/common";

const n01 = (x: number, z: number, k: number) => vnoise(x + 4000, z + 4000, k),
  TAU = Math.PI * 2,
  UP: V3 = [0, 1, 0];
/** The middle of the street, by how far along it (d, metres; the camera stands at -9). */
const mid = (d: number) => 1.6 * Math.sin(d / 17) - 0.0042 * Math.max(0, d - 18) ** 2 * 0.9;
const HALF = 3.3;
/** Flights of eight steps between landings that slope a little. */
const RUN = 4.1, REST = 3.4, RISE = 1.3, EASE = 0.13;
const PITCH = RUN + REST;
const level = (d: number) => {
  const k = Math.floor(d / PITCH), u = d - k * PITCH;
  return k * (RISE + EASE) + (u < RUN ? (RISE / 8) * (Math.floor((u / RUN) * 8) + 1) : RISE + (EASE * (u - RUN)) / REST);
};
const slope = (d: number) => ((RISE + EASE) / PITCH) * d + 0.5;
/** The street's own axes at d. */
const axes = (d: number) => {
  const go = norm([mid(d + 0.5) - mid(d - 0.5), 0, -1]);
  return { p: [mid(d), 0, -d] as V3, go, right: cross(go, UP) };
};
/** A point `r` to the right of the street's middle at d, `h` above it. */
const at = (d: number, r: number, h = 0, base = level(d)): V3 => {
  const a = axes(d);
  return [a.p[0] + a.right[0] * r, base + h, a.p[2] + a.right[2] * r];
};
const EYE: V3 = [0.9, level(-9) + 4.3, 9];

// ---- The land: only what shows beyond the wall. The plain is 60 m below.
function y(x: number, z: number): number {
  const d = -z, r = x - mid(clamp(d, -20, 90));
  const D = Math.hypot(x, z);
  let h = lerp(slope(clamp(d, -20, 90)) - 1.4, -13 + 0.12 * clamp(d, -40, 120), smooth(3.6, 5, r));
  h = lerp(h, -62 + 3 * n01(x / 90, z / 90, 11), smooth(40, 190, r + 0.25 * Math.max(0, d - 60)));
  if (r < -4) h += 0.22 * Math.min(60, -r - 4);
  const far = smooth(620, 1500, D);
  if (far > 0) {
    let v = 0, a = 1, f = 1 / 520, w = 1;
    for (let i = 0; i < 8; i++) { const n = (1 - Math.abs(2 * n01(x * f + i * 7 + 3, z * f, 14 + i) - 1)) ** 2 * w; v += n * a; w = clamp(n * 1.8); a *= 0.52; f *= 2.05; }
    h += far * 330 * v;
  }
  return h;
}
const FIELDS = ["#c9a24a", "#d8b45c", "#7f8f42", "#b98f3e", "#95994c", "#6f8440"].map(hex);
const colour = (x: number, z: number, h: number, sl: number): V3 => {
  const u = x * 0.94 + z * 0.34 + 14 * n01(x / 60, z / 60, 21), v = z * 0.94 - x * 0.34,
    i = Math.floor(u / 62), j = Math.floor(v / 44), e = Math.min(u - i * 62, (i + 1) * 62 - u, v - j * 44, (j + 1) * 44 - v);
  let c = mix(hex("#4f6030"), FIELDS[Math.floor(n01(i * 3.7, j * 5.3, 23) * 5.99)], smooth(1.5, 4, e));
  c = mix(mix(hex("#4b5a34"), hex("#6d6f42"), n01(x / 9, z / 9, 32)), c, smooth(110, 190, Math.hypot(x, z)));
  c = mix(c, hex("#5f7050"), smooth(560, 900, Math.hypot(x, z)));
  const bed = h / 24 + 1.6 * n01(x / 260, z / 260, 36);
  c = mix(c, tone(mix(hex("#7c7f88"), hex("#a39f9a"), n01(Math.floor(bed) * 3.3, 5, 38)), 1 - 0.2 * smooth(0.7, 1, bed - Math.floor(bed))), smooth(0.4, 0.8, sl));
  if (Math.abs(x - mid(clamp(-z, -20, 90))) < 6) return hex("#4a4334");
  return tone(c, 0.9 + 0.2 * n01(x / 5, z / 5, 31));
};

const L = -HALF - 0.6, Rr = HALF + 0.5, gut: [number, number] = [-2.55, -2.1];
/** Steps and landings, stone by stone. */
function paving(M: Mason) {
  const m = M.stone, R = M.R;
  const slab = (d0: number, d1: number, r0: number, r1: number, top: (d: number) => number, c: V3) => {
    const g = 0.012 + 0.012 * R(), P = (d: number, r: number, dy: number): V3 => at(d, r, 0, top(d) + dy), t = 0.02 * (R() - 0.5), b = 0.035,
      q = [P(d0 + g, r0 + g, t), P(d0 + g, r1 - g, -t), P(d1 - g, r1 - g, t), P(d1 - g, r0 + g, -t)],
      // the edges are worn round
      i = [P(d0 + g + b, r0 + g + b, t + 0.018), P(d0 + g + b, r1 - g - b, -t + 0.018), P(d1 - g - b, r1 - g - b, t + 0.018), P(d1 - g - b, r0 + g + b, -t + 0.018)];
    M.quad(i, [tone(c, 1.03), c, tone(c, 0.98), tone(c, 1.02)], UP);
    for (let k = 0; k < 4; k++) M.quad([q[k], q[(k + 1) % 4], i[(k + 1) % 4], i[k]], tone(c, k === 0 ? 1.12 : 0.86));
    // its front
    M.quad([add(q[0], [0, -0.34, 0]), add(q[1], [0, -0.34, 0]), q[1], q[0]], [tone(c, 0.55), tone(c, 0.55), tone(c, 0.92), tone(c, 0.92)]);
  };
  const shade = (d: number, r: number) => {
    // paler where feet go, dark and mossy by the walls
    const worn = smooth(HALF, 1.2, Math.abs(r - 0.4 * Math.sin(d / 9))), moss = smooth(HALF - 0.9, HALF, Math.abs(r)) * n01(d / 1.3, r, 61);
    return mix(tone(mix(M.pick(STONE), hex("#a89c8c"), 0.45), lerp(0.78, 1.05, worn) * (0.86 + 0.24 * R())), hex("#6d7444"), 0.65 * moss);
  };
  for (let k = -2; k < 11; k++) {
    const d0 = k * PITCH;
    for (let i = 0; i < 8; i++) {
      const a = d0 + (i / 8) * RUN, b = d0 + ((i + 1) / 8) * RUN, h = level(a + 0.01);
      for (const [lo, hi] of [[L, gut[0]], [gut[1], Rr]]) {
        let r = lo;
        while (r < hi - 0.05) {
          const w = Math.min(hi - r, lerp(0.8, 1.7, R())), e = hi - r - w < 0.4 ? hi - r : w;
          slab(a, b + 0.03, r, r + e, () => h + 0.012 * (R() - 0.5), shade(a, r + e / 2));
          r += e;
        }
      }
    }
    // the landing: flags in rows
    let a = d0 + RUN;
    while (a < d0 + PITCH - 0.05) {
      const dd = Math.min(d0 + PITCH - a, lerp(0.5, 0.75, R())), b = d0 + PITCH - a - dd < 0.3 ? d0 + PITCH : a + dd;
      for (const [lo, hi] of [[L, gut[0]], [gut[1], Rr]]) {
        let r = lo;
        while (r < hi - 0.05) {
          const w = Math.min(hi - r, lerp(0.5, 1.05, R())), e = hi - r - w < 0.3 ? hi - r : w;
          slab(a, b, r, r + e, (d) => level(clamp(d, d0 + RUN + 0.01, d0 + PITCH - 0.01)), shade(a, r + e / 2));
          r += e;
        }
      }
      a = b;
    }
    // the gutter's sides
    for (let j = 0; j < 64; j++) {
      const a0 = d0 + (j / 64) * PITCH, a1 = d0 + ((j + 1) / 64) * PITCH;
      for (const r of gut) M.quad([at(a0, r, 0, level(a0) - 0.5), at(a1, r, 0, level(a0) - 0.5), at(a1, r, 0, level(a0) + 0.02), at(a0, r, 0, level(a0) + 0.02)], tone(hex("#6f6a5c"), 0.8), mulSide(a0, r === gut[0] ? 1 : -1));
    }
  }
  void m;
}
/** The water in it, `t` seconds in. */
function runnel(W: Mesh, t: number) {
  for (let k = -2; k < 11; k++) {
    const d0 = k * PITCH;
    // the runnel: water that slides down in long leaps, a third of a metre under the kerb. One smooth
    // sheet: threads down each slide, white where it lands, dark and still in between
    const f = (u: number) => d0 + u * PITCH,
      wy = (d: number) => { const u = (d - d0) / RUN; return k * (RISE + EASE) - 0.14 + (u < 1 ? RISE * (Math.floor(u * 4) / 4 + smooth(0, 0.3, u * 4 - Math.floor(u * 4)) / 4) : RISE + EASE * ((d - d0 - RUN) / REST)); },
      along = 150, wide = 12, v: number[] = [];
    for (let j = 0; j <= along; j++) {
      const d = f((j / along) * 0.9999), u = ((d - d0) / RUN) * 4, w = u < 4 ? u - Math.floor(u) : 0.9,
        slide = smooth(0, 0.05, w) * (1 - smooth(0.26, 0.38, w)), foot = u < 4.6 ? smooth(0.7, 1, w) : 0, dy = (wy(d + 0.02) - wy(d - 0.02)) / 0.04, go = axes(d).go;
      for (let q = 0; q <= wide; q++) {
        const r = lerp(gut[0], gut[1], q / wide), thread = n01(q * 1.7, d * 0.7 + t * 0.9, 62), fleck = n01(r * 14, d * 5 + t * 4, 63),
          c = mix(mix(hex("#34525a"), hex("#5b7f86"), 0.6 * thread), hex("#dfe9e6"), clamp(slide * smooth(0.35, 0.8, thread) * 0.75 + foot * smooth(0.3, 0.7, fleck) * 0.7)),
          p = at(d, r, 0, wy(d) + 0.012 * (thread - 0.5) * slide);
        v.push(W.v(p, c, norm([-go[0] * dy + 0.12 * (thread - 0.5), 1, -go[2] * dy])));
      }
    }
    for (let j = 0; j < along; j++) {
      const a0 = f(j / along), a1 = f((j + 1) / along);
      for (let q = 0; q < wide; q++) { const i = j * (wide + 1) + q; W.quad(v[i], v[i + 1], v[i + wide + 2], v[i + wide + 1]); }
    }
  }
}
const mulSide = (d: number, k: number): V3 => { const r = axes(d).right; return [r[0] * k, 0, r[2] * k]; };

/** What the houses are, in order from the camera's end: width, floors, and what the artist's model takes. */
type Lot = { w: number; floors: number; p?: Record<string, string | number> };
const LEFT: Lot[] = [
  { w: 5.6, floors: 3, p: { gable: "side", wall: "#d9b48a" } },
  { w: 5.0, floors: 4, p: { gable: "front", wall: "#e6d6b6", shop: 1 } },
  { w: 6.2, floors: 3, p: { gable: "side", wall: "#cf9a78", jut: 1 } },
  { w: 4.6, floors: 4, p: { gable: "front", wall: "#eadfc6" } },
  { w: 5.8, floors: 3, p: { gable: "side", wall: "#d8bd8e", shop: 1 } },
  { w: 5.2, floors: 4, p: { gable: "side", wall: "#dcae94" } },
  { w: 6.0, floors: 3, p: { gable: "front", wall: "#e8dabc", jut: 1 } },
  { w: 5.0, floors: 4, p: { gable: "side", wall: "#d2b080" } },
  { w: 6.0, floors: 3, p: { gable: "front", wall: "#e0c8a6" } },
  { w: 5.4, floors: 4, p: { gable: "side", wall: "#d6a888" } },
  { w: 6.0, floors: 3, p: { gable: "front", wall: "#eadfc6" } },
];
const RIGHT: Lot[] = [
  { w: 5.8, floors: 3, p: { gable: "front", wall: "#d9ae88" } },
  { w: 5.0, floors: 3, p: { gable: "side", wall: "#eadfc6", jut: 1 } },
  { w: 6.0, floors: 3, p: { gable: "front", wall: "#cfa678" } },
  { w: 5.6, floors: 4, p: { gable: "side", wall: "#e4d4b4" } },
  { w: 6.0, floors: 3, p: { gable: "front", wall: "#dcb896" } },
  { w: 6.0, floors: 3, p: { gable: "side", wall: "#e4d4b4" } },
];
/** Where the right side opens on the plain: from and to, metres along. */
const GAP: [number, number] = [-12, 17.5];

function build(s: Cast) {
  const R = rng(11), M = new Mason(21), F = new Mason(22);
  paving(M);

  // ---- The two rows of houses.
  const deg = 180 / Math.PI;
  const row = (lots: Lot[], from: number, side: -1 | 1, seed: number) => {
    let d = from;
    lots.forEach((o, i) => {
      const m = d + o.w / 2, a = axes(m), r = side * (HALF + 0.42), p = at(m, r, 0, level(d + 0.05)),
        out: V3 = [a.right[0] * -side, 0, a.right[2] * -side], far = Math.hypot(p[0] - EYE[0], p[2] - EYE[2]);
      if (MODELS.townhouse) s.model("townhouse", seed + i, { wide: o.w, deep: 7, floors: o.floors, lit: 0.18, detail: far < 30 ? 2 : 1, ...o.p }, { x: p[0], z: p[2], y: p[1], turn: Math.atan2(-out[2], out[0]) * deg, tag: side < 0 ? "left row" : "right row" });
      else M.house(along(p, out, -3.5), Math.atan2(out[0], out[2]) * deg, o.w, 7, o.floors * 3, { wall: hex(String(o.p?.wall ?? "#e6d6b6")), gable: o.p?.gable === "front" });
      d += o.w;
    });
    return d;
  };
  row(LEFT, -12, -1, 300);
  row(RIGHT, GAP[1] + 6.2, 1, 400);
  // the first on the right looks back down the street, over the wall
  const cp = at(GAP[1], HALF + 0.42 + 3.4, 0, level(GAP[1])), cg = axes(GAP[1]).go;
  s.model("townhouse", 455, { wide: 6.8, deep: 6.2, floors: 3, gable: "front", jut: 0, shop: 0, wall: "#e2c39a", lit: 0.3, detail: 2 }, { x: cp[0], z: cp[2], y: cp[1], turn: Math.atan2(cg[2], -cg[0]) * deg, tag: "right row" });
  // what the right row stands on, down to the turn below
  for (let d = GAP[1]; d < 62; d += 3) for (let j = 0; j < 9; j++) for (const [r0, r1, n] of [[11, 11, 1], [3.6, 11, 0]]) {
    if (!n && d > GAP[1]) continue;
    const q = n ? [at(d, r0, 0, 0), at(d + 3, r0, 0, 0)] : [at(d, r0, 0, 0), at(d, r1, 0, 0)], y0 = level(d) - 16 + j * 1.75, y1 = y0 + 1.75;
    const p: V3[] = [[q[0][0], y0, q[0][2]], [q[1][0], y0, q[1][2]], [q[1][0], y1, q[1][2]], [q[0][0], y1, q[0][2]]];
    M.quad(p, p.map((v) => M.rock(v, 0.95)), n ? axes(d).right : ([0, 0, 1] as V3));
  }

  // ---- The wall at the drop: a low parapet, stepping with the street, piers with stone balls.
  for (let d = GAP[0]; d < GAP[1] - 0.1; d += 0.75) {
    const h = level(Math.floor(d / PITCH) * PITCH + (d - Math.floor(d / PITCH) * PITCH < RUN ? RUN * 0.5 : RUN + 0.1)), a = axes(d + 0.37), p = at(d + 0.37, HALF + 0.55, 0, 0);
    block(M.stone, [p[0], h - 0.9, p[2]], [0.365, 1.55, 0.24], M.rock([p[0] * 3, h, p[2] * 3], 0.98), a.go);
    block(M.stone, [p[0], h + 0.72, p[2]], [0.375, 0.09, 0.33], tone(hex("#e2d6bc"), 0.9 + 0.16 * M.R()), a.go);
  }
  for (const d of [-5.5, 2.0, 9.6, GAP[1] - 0.4]) {
    const p = at(d, HALF + 0.55), a = axes(d);
    block(M.stone, [p[0], p[1] + 0.2, p[2]], [0.34, 1.2, 0.34], tone(hex("#d8caac"), 1), a.go);
    block(M.stone, [p[0], p[1] + 1.47, p[2]], [0.42, 0.08, 0.42], hex("#e8dcc2"), a.go);
    tube(M.stone, { p: [0, 1, 2, 3, 4, 5, 6].map((i) => [p[0], p[1] + 1.55 + 0.27 * (1 - Math.cos((i / 6) * Math.PI)), p[2]] as V3), r: [0, 1, 2, 3, 4, 5, 6].map((i) => Math.max(0.01, 0.27 * Math.sin((i / 6) * Math.PI))), w: Array(7).fill(0) }, 14, () => hex("#ddd0b2"));
  }

  // ---- A house built over the street.
  const B = 37, b = axes(B), bp = at(B, 0), f = frame([bp[0], level(B - 2), bp[2]], Math.atan2(-b.go[0], -b.go[2]) * deg);
  for (const [z, n] of [[2, f.z], [-2, [-f.z[0], 0, -f.z[2]] as V3]] as [number, V3][]) {
    const N = 16, half = HALF + 0.6, foot = 2.6, top = 11.5, rad = half - 0.45,
      arc = (x: number) => foot + 0.3 + Math.sqrt(Math.max(0, 1 - (x / rad) ** 2)) * 2.9;
    for (let i = 0; i < N; i++) {
      const x0 = -rad + (i / N) * 2 * rad, x1 = -rad + ((i + 1) / N) * 2 * rad;
      for (let j = 0; j < 6; j++) {
        const p = [[x0, 0], [x1, 0], [x1, 1], [x0, 1]].map(([x, u]) => f.at(x, lerp(arc(x), top, (j + u) / 6), z));
        M.quad(p, p.map((q) => mix(M.rock(q, 1), hex("#e6d2ae"), smooth(5.8, 6.4, q[1] - f.o[1]) * 0.9)), n);
      }
      // the arch's stones
      const a0 = (i / N) * Math.PI, a1 = ((i + 1) / N) * Math.PI, V = (a: number, k: number) => f.at(-Math.cos(a) * rad * k, foot + 0.3 + Math.sin(a) * 2.9 * k, z + n[2] * 0 + (z > 0 ? 0.09 : -0.09));
      M.quad([V(a0, 1), V(a1, 1), V(a1, 1.14), V(a0, 1.14)], tone(hex("#e8dcc0"), 0.86 + 0.2 * M.R()), n);
      if (z > 0) M.quad([f.at(x0, arc(x0), 2), f.at(x1, arc(x1), 2), f.at(x1, arc(x1), -2), f.at(x0, arc(x0), -2)], tone(STONE[1], 0.62), [0, -1, 0]);
    }
    for (const e of [-1, 1]) for (let j = 0; j < 9; j++) { const q = [[rad, 0], [half + 0.4, 0], [half + 0.4, 1], [rad, 1]].map(([x, u]) => f.at(e * x, lerp(-1.5, top, (j + u) / 9), z)); M.quad(q, q.map((p) => M.rock(p, 1)), n); }
    for (const x of [-2.3, 0, 2.3]) { M.arch(f.at(x, 7.4, z), n, 0.55, 2.2, { lit: z > 0 ? 0.7 : 0, ring: hex("#eadfc8") }); block(M.stone, f.at(x, 7.3, z + (z > 0 ? 0.12 : -0.12)), [0.8, 0.08, 0.16], hex("#eadfc8"), f.x); }
  }
  for (const e of [-1, 1]) for (let j = 0; j < 9; j++) {
    const w0 = j / 9, w1 = (j + 1) / 9, P = (u: number, x: number) => f.at(x, 11.5 + 2.9 * u - 0.1, e * 2.7 * (1 - u));
    for (let i = 0; i < 14; i++) { const x0 = -4.4 + (i / 14) * 8.8, x1 = -4.4 + ((i + 1) / 14) * 8.8, c = tone(mix(M.pick(TILE), hex("#8f4a34"), 0.4 * M.R()), 0.82 + 0.3 * M.R()); M.quad([along(P(w0, x0), UP, 0.1), along(P(w0, x1), UP, 0.1), P(w1, x1), P(w1, x0)], c, norm(f.dir(0, 2.7, e * 2.9))); }
  }

  for (const e of [-1, 1]) for (const [h, z, w] of [[11.32, 2.3, 0.34], [11.1, 2.12, 0.2]]) block(M.stone, f.at(0, h, e * z), [4.35, 0.12, w], hex("#e2d4b6"), f.x);

  // ---- The end of the street: a gate tower, and the city piled up behind it.
  const E = at(71, -1.5);
  M.tower([E[0] + 2, E[1] - 2, E[2] - 6], -12, 3.3, 27, { top: "wall" });
  for (let k = 0; k < 9; k++) for (let i = 0; i < 13; i++) {
    const x = -78 + i * 9.5 + 5 * (R() - 0.5) + (k % 2) * 4.5, z = -84 - k * 11, w = lerp(6, 9, R());
    F.house([x, 12 + k * 5.4 + 3 * n01(x / 20, k, 71), z], 10 * (R() - 0.5), w, 7.5, lerp(8, 13, R()), { far: k > 2 });
  }
  F.hall([-46, 52, -168], 11, 19);
  for (const [x, z, h, w, t] of [[26, -118, 34, 2.8, "spire"], [-24, -128, 38, 2.6, "wall"], [10, -170, 34, 2.4, "wall"], [-58, -120, 26, 2.4, "spire"]] as [number, number, number, number, "spire" | "wall"][]) F.tower([x, 26 + 0.45 * (-z - 100), z], 8, w, h, { top: t });

  // ---- The loose summit over it, on its chains.
  s.add(M.loose(rock, 35, 54, { rise: 0.24 }), { tag: "loose summit" });
  for (const [x, z, h, k] of [[-23, 8, 11, 1], [-17, 16, 8, 2], [19, 12, 11, 3], [25, 3, 9, 4], [-5, 21, 7, 5], [10, 20, 7, 6]]) s.add(tree(KINDS.oak, k + 300, 160, { h, leaf: ["#26402a", "#3b5a2e", "#5c7636"] }), { at: add(rock, [x, 8.4 * (1 - Math.hypot(x, z) / 35) - 0.4, z]), tag: "loose summit" });
  M.hall(add(rock, [-5, 2.6, 21]), 6, 11);
  M.tower(add(rock, [7, 1.6, 25]), 10, 1.9, 18, { top: "spire", roof: hex("#6f9c8a") });
  M.tower(add(rock, [-16, 2, 20]), 0, 1.8, 13, { top: "dome", roof: hex("#7fae98") });
  M.chain([-24, 80, -128], add(rock, [-20, -20, 13]), 5, 3.4);
  M.chain([10, 88, -170], add(rock, [12, -32, 10]), 3, 3.4);
  M.chain([26, 72, -118], add(rock, [26, -15, 14]), 6, 3.4);

  // ---- Below the wall: the next turn's roofs, and the aqueduct going off over the plain.
  const below: [number, number][] = [];
  for (let i = 0; i < 400 && below.length < 30; i++) {
    const x = 12.5 + 50 * R(), z = 6 - 84 * R();
    if (below.some(([a, b]) => Math.hypot(a - x, b - z) < 8.2)) continue;
    below.push([x, z]);
    const h = 6 + 2.5 * R(), top = EYE[1] - 0.6 - 0.09 * x - 1.6 * R();
    F.house([x, top - h - 3, z], -75 + 40 * (R() - 0.5), 6 + 2.5 * R(), 7, h);
  }
  s.add(F.done(), { tag: "city" });
  M.aqueduct([70, 3, -400], [640, 3, -120], y, 25, 3.6);
  s.add(M.done(), { tag: "street" });

  // ---- A tree at the wall.
  const tp = at(14.2, 6.4);
  s.model("pine", 8, { detail: 2, age: 0.75 }, { x: tp[0], z: tp[2], y: -7, scale: 0.5, turn: 150, tint: "#d2cabf", tag: "tree" });
  extras(s);
}
/** The loose summit. */
const rock: V3 = [17, 137, -200];
/** Who and what is on the move, `t` seconds in. */
function moving(s: Cast, t: number) {
  const W = new Mesh("water", true), deg = 180 / Math.PI;
  runnel(W, t);
  s.add(W.done(), { tag: "runnel" });
  // `pace`, metres a second up the street (down, below 0): a stride is a metre, two steps of the flight
  const who = (seed: number, d0: number, r: number, turn: number, p: Record<string, string | number>, pace = 0) => {
    const d = d0 + pace * t, k = Math.floor(d / PITCH), u = d - k * PITCH,
      up = pace ? k * (RISE + EASE) + (u < RUN ? (RISE * u) / RUN + (RISE / 16) * smooth(0, 0.5, u) * (1 - smooth(RUN - 0.5, RUN, u)) : RISE + (EASE * (u - RUN)) / REST) : level(d),
      q = at(d, r, 0, up);
    s.model("walker", seed, { detail: 2, ...p, phase: (((Number(p.phase ?? 0) + Math.abs(pace) * t) % 1) + 1) % 1 }, { x: q[0], z: q[2], y: q[1], turn: turn - Math.atan2(axes(d).go[0], -axes(d).go[2]) * deg, tag: "people" });
  };
  // the four, climbing (turn 180 faces up the street)
  who(1, 2.6, 0.9, 176, { gait: "walk", phase: 0.05, coat: "#54844a", head: "hat", cloak: 1, pack: 1, staff: 1, lantern: 0 }, 0.8);
  who(2, 6.6, -0.5, 184, { gait: "walk", phase: 0.55, coat: "#e6aa2e", head: "hood", cloak: 1, pack: 1, staff: 0, lantern: 0 }, 0.78);
  who(3, 10.4, 0.8, 180, { gait: "walk", phase: 0.3, coat: "#2f6ea0", head: "hat", cloak: 1, pack: 1, staff: 0, lantern: 0 }, 0.8);
  who(4, 16.2, -1.1, 180, { gait: "walk", phase: 0.8, coat: "#d0402a", head: "hood", cloak: 1, pack: 1, staff: 1, lantern: 0 }, 0.82);
  // the town's people, in quieter colours
  who(15, 24, 1.6, -8, { gait: "walk", phase: 0.4, arms: "carry", coat: "#8a7a62", head: "cap", cloak: 0, pack: 0, staff: 0 }, -0.6);
  who(16, 29, -1.0, 12, { gait: "walk", phase: 0.1, coat: "#6f7f86", head: "bare", cloak: 0, pack: 0, staff: 0 }, -0.7);
  who(17, 12.2, 2.75, 96, { gait: "stand", coat: "#7c6a58", head: "bare", cloak: 0, pack: 0, staff: 0, apron: 1 });
  // gulls round the loose summit
  const g = new Mesh("solid", true), R = rng(77);
  for (let i = 0; i < 22; i++) {
    const r = 50 + 34 * R(), a = R() * TAU + (t * 9) / r, h = -60 + 60 * R(), dive = 0.1 * (R() - 0.5), beat = R() * TAU, glide = R();
    gull(g, add(rock, [Math.sin(a) * r, h + dive * 6 * Math.sin(t * 0.5 + beat), Math.cos(a) * r]), [Math.cos(a), dive, -Math.sin(a)], 3.4, Math.sin(beat + t * 9) * smooth(0.25, 0.6, 0.5 + 0.5 * Math.sin(t * 0.7 + glide * TAU)) + 0.15, 0.5);
  }
  s.add(g.done(), { tag: "birds" });
}
/** The artist's small street things. */
function extras(s: Cast) {
  const put = (name: string, seed: number, d: number, r: number, turn: number, p: Record<string, string | number> = {}, h = 0) => {
    if (!MODELS[name]) return;
    const q = at(d, r, h);
    s.model(name, seed, { detail: 2, ...p }, { x: q[0], z: q[2], y: q[1], turn: turn - (Math.atan2(axes(d).go[0], -axes(d).go[2]) * 180) / Math.PI, tag: name });
  };
  for (const [d, r, h] of [[4.8, -1, 3.2], [15.5, -1, 3.3], [27, -1, 3.2], [23, 1, 3.1]]) put("lamp", d, d, r * (HALF + 0.4), r < 0 ? 0 : 180, {}, h);
  put("pots", 1, 5.6, -2.95, 0, { n: 4 });
  put("pots", 2, 13.0, -2.95, 0, { n: 3 });
  put("pots", 3, 20.6, 2.8, 180, { n: 4 });
  put("fountain", 1, 21.4, -HALF - 0.35, 0);
  put("stall", 1, 13.2, 2.6, 180);
  put("handcart", 1, 5.4, 2.5, 100);
}

const scene: Stage = {
  name: "Inside the city",
  camera: { at: EYE, look: [0.6, EYE[1] + 25, -84], fov: 53 },
  sun: { az: 78, el: 27, color: "#ffd6a0", power: 6.6, reach: 62, centre: [0, 8, -28], disc: 0 },
  sky: { top: "#3d6f9e", low: "#b9cdd4", clouds: 0.4, cloudColor: "#f4eadb", cloudShade: "#9fb0c0", heaps: 0.3, heapsAt: 23 },
  ambient: { sky: "#9dbbe2", ground: "#b08a62", power: 1.55 },
  air: { color: "#a9bfcc", glow: "#ffe6c0", density: 0.00075, base: -60, fall: 90, start: 40, shafts: 0, sky: 0.15 },
  ground: { y, colour, far: 3000, grain: 0.7, fine: [560, 1500, 6] },
  grade: { exposure: 1.0, saturation: 1.08, contrast: 1.07, shadows: "#e2e9ff", lights: "#fff7ea", vignette: 0.3 },
  bloom: 0.8,
  build,
  moving,
  // Up the street behind the walkers, swinging a little toward the open side: near things slide past far ones.
  film: {
    secs: 8,
    wind: 0.8,
    camera: (t) => {
      const u = smooth(-1.2, 9.2, t), d = -9 + 5.2 * u;
      return { at: [0.9 + 0.7 * u, EYE[1] + 5.2 * 0.19 * u - 0.5 * u, -d], look: [0.6 + 7 * u, EYE[1] + 26.5 + 4.5 * u, -84] };
    },
  },
};
/** For another picture of the same street (scenes/lands-d.ts). */
export { at as streetAt, axes as streetAxes, y as streetGround, colour as streetColour };
export default scene;

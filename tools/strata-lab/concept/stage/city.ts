// What a hill city is built of: one street wound up a hill in a spiral, held by a wall of arches, with
// houses against the wall above; towers, domes, an aqueduct, chains. World coordinates, into one Mason.
import type { MeshData } from "../models/types";
import type { V3 } from "./stage";
import { block, frame, type Frame } from "./harbour";
import { Mesh, add, along, cross, hex, lerp, mix, mul, norm, rng, smooth, sub, tone, tube } from "../models/mesh";
import { vnoise } from "../../vista/common";

const TAU = Math.PI * 2,
  UP: V3 = [0, 1, 0],
  noise = (x: number, y: number, k: number) => vnoise(x + 1000, y + 1000, k);
export const STONE = ["#dccbaa", "#cdb993", "#e6d9bd", "#c4ae88", "#d5c19c"].map(hex);
export const PLASTER = ["#eadfc6", "#dfcfae", "#d9c19a", "#f0e8d6", "#d2b991", "#dcae94"].map(hex);
export const TILE = ["#b0563a", "#a24a34", "#bb6644", "#96483a", "#ad6148"].map(hex);
const COPPER = ["#6f9c8a", "#7fae98", "#5f8a7c"].map(hex),
  DARK = hex("#3a3431"),
  GOLD = hex("#e0b04a");

export interface Hill {
  /** The hill's middle. */
  c: V3;
  /** Where the street starts, radians from +z toward +x. */
  a0: number;
  turns: number;
  /** The outer and inner radius of the street, and its height at the bottom and the top. */
  r: [number, number];
  h: [number, number];
  /** How far the middle has moved by the top (steep on that side, long terraces on the other). */
  shift?: [number, number];
}
/** The spiral: the place of the street's outer edge after `t` turns. */
export const spiral = (o: Hill) => {
  const s = (a: number) => 1 + 0.09 * Math.sin(2 * a + 0.7) + 0.05 * Math.sin(3 * a + 2.1),
    R = (t: number) => (o.r[1] + (o.r[0] - o.r[1]) * Math.max(0, 1 - t / o.turns) ** 1.12) * (1 + 0.075 * (noise(t * 2.7, 5, 81) - 0.5) + 0.03 * (noise(t * 9, 5, 82) - 0.5)),
    H = (t: number) => o.h[0] + (o.h[1] - o.h[0]) * (t / o.turns) ** 0.94,
    ang = (t: number) => o.a0 + t * TAU,
    dir = (t: number): V3 => [Math.sin(ang(t)), 0, Math.cos(ang(t))],
    mid = (t: number): [number, number] => [o.c[0] + ((o.shift?.[0] ?? 0) * t) / o.turns, o.c[2] + ((o.shift?.[1] ?? 0) * t) / o.turns];
  return {
    R: (t: number) => R(t) * s(ang(t)),
    H,
    ang,
    dir,
    /** A point `out` metres outside the edge, `up` above the street. */
    at: (t: number, out = 0, up = 0): V3 => {
      const d = dir(t),
        r = R(t) * s(ang(t)) + out,
        m = mid(t);
      return [m[0] + d[0] * r, o.c[1] + H(t) + up, m[1] + d[2] * r];
    },
    mid,
    /** How deep the terrace is at t: from its edge in to the next wall. */
    gap: (t: number) => {
      if (t + 1 > o.turns) return R(t) * s(ang(t)) - o.r[1] * 0.6;
      const d = dir(t), a = mid(t), b = mid(t + 1);
      return (a[0] - b[0]) * d[0] + (a[1] - b[1]) * d[2] + (R(t) - R(t + 1)) * s(ang(t));
    },
    /** The turn (between k and k + 1) whose angle is `a`. */
    turnAt: (a: number, k: number) => k + ((((a - o.a0) / TAU) % 1) + 1) % 1,
  };
};

export class Mason {
  stone = new Mesh("solid", true);
  lit = new Mesh("emissive", true);
  fall = new Mesh("water", true);
  air = new Mesh("solid", true);
  R: () => number;
  constructor(seed: number) {
    this.R = rng(seed);
  }
  done(): MeshData[] {
    return [this.stone.done(), this.lit.done(), this.fall.done(), { ...this.air.done(), kind: "beam" as never }];
  }
  pick<T>(a: T[]) {
    return a[Math.min(a.length - 1, Math.floor(this.R() * a.length))];
  }
  quad(p: V3[], c: V3 | V3[], n?: V3, m = this.stone) {
    const q = n ?? norm(cross(sub(p[1], p[0]), sub(p[3], p[1]))),
      v = p.map((x, i) => m.v(x, Array.isArray(c[0]) ? (c as V3[])[i] : (c as V3), q));
    m.quad(v[0], v[1], v[2], v[3]);
  }
  /** Stone's colour at a place: courses, stains, warmer and cooler patches. */
  rock(p: V3, k = 1): V3 {
    const x = p[0] * 0.7 + p[2] * 0.7;
    let c = mix(STONE[Math.floor(noise(x / 7, p[1] / 4, 71) * 4.99)], STONE[Math.floor(noise(x / 2.2, p[1] / 1.1, 72) * 4.99)], 0.5);
    c = mix(c, hex("#8e8468"), 0.5 * smooth(0.55, 0.85, noise(x / 3, p[1] / 14, 73)));
    return tone(c, k * (0.9 + 0.2 * noise(x * 1.3, p[1] * 1.1, 74)));
  }
  /** An arch cut in a wall: a dark opening in a ring of paler stone. Foot, way out, half width, height to its top. */
  arch(p: V3, n: V3, w: number, h: number, o: { c?: V3; ring?: V3 | null; lit?: number; /** How far the wall leans back, per metre up. */ back?: number } = {}) {
    const s = cross(UP, n),
      V = along(UP, n, -(o.back ?? 0)),
      N = 8,
      rim = (q: number, out: number) => {
        const a: V3[] = [along(along(p, s, -w * q), n, out)];
        for (let i = 0; i <= N; i++) {
          const t = Math.PI * (1 - i / N);
          a.push(along(along(p, s, Math.cos(t) * w * q, V, h - w + Math.sin(t) * w * q), n, out));
        }
        a.push(along(along(p, s, w * q), n, out));
        return a;
      },
      inn = rim(1, 0.06),
      m = o.lit && this.R() < o.lit ? this.lit : this.stone,
      dark = m === this.lit ? hex("#c8803a") : (o.c ?? DARK),
      mid = m.v(along(p, V, h * 0.5, n, 0.06), dark, n),
      v = inn.map((x) => m.v(x, m === this.lit ? dark : mix(dark, hex("#6b5a48"), 0.7 * smooth(0.5, 0, (x[1] - p[1]) / h)), n));
    for (let i = 0; i < v.length; i++) m.tri(mid, v[i], v[(i + 1) % v.length]);
    if (o.ring !== null) {
      const out = rim(1.22, 0.16),
        c = o.ring ?? hex("#ece0c6");
      for (let i = 1; i < inn.length; i++) this.quad([inn[i - 1], inn[i], out[i], out[i - 1]], tone(c, 0.92 + 0.12 * (i % 2)), n);
    }
  }
  /** The street's wall and paving, from its foot to its top. `skip`: turns where something else stands. */
  street(o: Hill, ground: (x: number, z: number) => number, seen: (p: V3) => boolean) {
    const S = spiral(o),
      m = this.stone,
      /** Where the hill's own rock stands bare instead of a wall. */
      bare = (t: number) => smooth(0.56, 0.62, noise(S.ang(t) * 1.7 + 3, Math.floor(t) * 7.7, 83)) * smooth(0.5, 0.9, t);
    let t = 0,
      n = 0;
    while (t < o.turns) {
      const step = 2.6 / (S.R(t) * TAU),
        t1 = Math.min(o.turns, t + step),
        mid = (t + t1) / 2,
        d = S.dir(mid),
        top = S.at(mid);
      if (seen(top)) {
        const foot = t >= 1 ? S.at(mid - 1)[1] : Math.min(ground(top[0] + d[0] * 2, top[2] + d[2] * 2), top[1]) - 1,
          hh = top[1] - foot,
          rows = Math.max(2, Math.round(hh / 1.5)),
          b = bare(mid),
          P = (u: number, j: number): V3 => {
            const f = j / rows,
              y = lerp(foot, S.at(u)[1], f),
              g = S.ang(u) * S.R(u),
              k = bare(u) * smooth(1, 0.86, f),
              q = S.at(u, 0.07 * hh * (1 - f) + k * (1.2 * (1 - f) + 4.6 * noise(g * 0.09, y * 0.1, 84) + 2.1 * noise(Math.floor(g / 2.3 + 3 * noise(y / 3, 1, 88)) * 3.1, Math.floor(y / 1.6) * 5.3, 85)));
            return [q[0], y, q[2]];
          };
        if (b > 0.03) {
          const nu = 4,
            nv = rows * 3;
          for (let i = 0; i < nu; i++)
            for (let j = 0; j < nv; j++) {
              const u0 = lerp(t, t1, i / nu),
                u1 = lerp(t, t1, (i + 1) / nu),
                p = [P(u0, j / 3), P(u1, j / 3), P(u1, (j + 1) / 3), P(u0, (j + 1) / 3)],
                x = p[0],
                bed = Math.floor(x[1] / 1.6 + 0.6 * noise(x[0] / 9, x[2] / 9, 89)),
                c = ["#b8a88a", "#988a72", "#c8b998", "#877c6a", "#a99a7e"].map(hex)[Math.floor(noise(bed * 3.3, 4, 86) * 4.99)],
                moss = (q: V3) => 0.85 * smooth(0.56, 0.74, noise(q[0] * 0.17, q[1] * 0.2 + q[2] * 0.17, 87) + 0.12 * (noise(q[0] * 0.9, q[1] * 0.9 + q[2], 80) - 0.5));
              const g = S.ang(u0) * S.R(u0),
                cell = noise(Math.floor(g / 2.3 + 3 * noise(x[1] / 3, 1, 88)) * 3.1, bed * 5.3, 85);
              const k0 = tone(mix(this.rock(x), c, smooth(0, 0.3, b)), 0.8 + 0.3 * cell);
              this.quad(p, p.map((q) => mix(k0, hex("#66753a"), moss(q))));
            }
        } else
          for (let j = 0; j < rows; j++) {
            const p = [P(t, j), P(t1, j), P(t1, j + 1), P(t, j + 1)];
            this.quad(p, p.map((x) => this.rock(x, 0.8 + 0.2 * smooth(0, 0.35, (x[1] - foot) / hh))), d);
          }
        // the paving, in to the next wall
        const inn = Math.min(30, S.gap(mid)),
          pv = [S.at(t), S.at(t1), S.at(t1, -inn), S.at(t, -inn)];
        this.quad(pv, tone(hex("#bba98a"), 0.88 + 0.2 * this.R()), UP);
        // the parapet and its string course
        const e = [S.at(t, 0.05), S.at(t1, 0.05)],
          k = tone(hex("#eadec4"), 0.92 + 0.1 * this.R());
        this.quad([e[0], e[1], add(e[1], [0, 1.1, 0]), add(e[0], [0, 1.1, 0])], k, d);
        this.quad([add(e[0], [0, 1.1, 0]), add(e[1], [0, 1.1, 0]), S.at(t1, -0.5, 1.1), S.at(t, -0.5, 1.1)], tone(k, 1.05), UP);
        const c0 = S.at(mid, 0.12, -0.35);
        block(m, c0, [1.35, 0.17, 0.28], tone(k, 0.98), cross(UP, d));
        if (t < 1 && n % 1 === 0) block(m, S.at(mid, -0.22, 1.55), [0.62, 0.5, 0.28], k, cross(UP, d));
        // buttresses, and a tall arch between each two
        if (bare(mid) > 0.02) {
          // (nothing built against it)
        } else if (n % 3 === 0 && hh > 4) {
          const b = S.at(mid, 0.07 * hh * 0.5 + 0.15);
          block(m, [b[0], (foot + top[1] - 0.9) / 2, b[2]], [0.6, (hh - 0.9) / 2, 0.07 * hh * 0.5 + 0.55], this.rock(b, 1.06), cross(UP, d));
        } else if (n % 3 === 1 && hh > 6) {
          const u = mid + step / 2,
            q = S.at(u, 0.07 * hh + 0.22),
            ah = hh * (0.5 + 0.12 * noise(n / 5, 3, 75));
          this.arch([q[0], foot + 0.2, q[2]], S.dir(u), 2, ah, { back: 0.07 });
          if (hh > 11) for (const x of [-1.1, 1.1]) this.arch(along([S.at(u, 0.07 * hh * 0.24 + 0.12)[0], foot + ah + 1.4, S.at(u, 0.07 * hh * 0.24 + 0.12)[2]], cross(UP, S.dir(u)), x), S.dir(u), 0.42, 1.7, { ring: null, lit: 0.18 });
        }
      }
      t = t1;
      n++;
    }
  }
  /** A town house: its foot, the way its front looks (degrees), width, depth, height to the eaves. */
  house(at: V3, turn: number, w: number, d: number, h: number, o: { wall?: V3; roof?: V3; gable?: boolean; lit?: number; far?: boolean } = {}) {
    const f = frame(at, turn),
      m = this.stone,
      wall = tone(o.wall ?? this.pick(PLASTER), 0.9 + 0.16 * this.R()),
      roof = o.roof ?? this.pick(TILE),
      gable = o.gable ?? this.R() < 0.45,
      rise = (gable ? w : d) * lerp(0.34, 0.5, this.R()),
      over = 0.45,
      half = (gable ? w : d) / 2,
      long = (gable ? d : w) / 2,
      sides: [V3, V3, number, number, boolean][] = [
        [f.z, f.x, d / 2, w / 2, gable],
        [f.x, mul(f.z, -1), w / 2, d / 2, !gable],
        [mul(f.x, -1), f.z, w / 2, d / 2, !gable],
      ];
    for (const [n, a, out, L, peak] of sides) {
      const c = along(at, n, out),
        q = (u: number, y: number) => along(along(c, a, u), UP, y);
      this.quad([q(-L, -1.5), q(L, -1.5), q(L, h), q(-L, h)], [tone(wall, 0.72), tone(wall, 0.72), wall, wall], n);
      if (peak) {
        const v = [q(-L, h), q(L, h), q(0, h + rise)].map((p) => m.v(p, wall, n));
        m.tri(v[0], v[1], v[2]);
      }
      // windows, floor by floor
      const floors = Math.max(1, Math.round(h / 3)),
        cols = Math.max(1, Math.round((2 * L) / 2.1)),
        front = n === f.z;
      for (let j = 0; j < floors; j++)
        for (let i = 0; i < cols; i++) {
          const u = ((i + 0.5) / cols) * 2 * L - L,
            y = ((j + 0.55) / floors) * h;
          if (front && j === 0 && i === Math.floor(cols / 2)) {
            this.arch(along(q(u, 0), n, 0.02), n, 0.62, 2.3, { ring: null, c: this.pick(["#4a3a2c", "#3f5a56", "#5a3328"].map(hex)) });
            continue;
          }
          if (this.R() < 0.12) continue;
          const L2 = this.R() < (o.lit ?? 0.05) ? this.lit : m,
            ww = 0.42,
            wh = j === floors - 1 ? 0.55 : 0.72,
            p = along(q(u, y), n, 0.05),
            c0 = L2 === m ? tone(DARK, 0.8 + 0.5 * this.R()) : hex("#d08a3c");
          this.quad([along(along(p, a, -ww), UP, -wh), along(along(p, a, ww), UP, -wh), along(along(p, a, ww), UP, wh), along(along(p, a, -ww), UP, wh)], c0, n, L2);
          if (!o.far) this.quad([along(along(p, a, -ww * 1.35), UP, -wh - 0.2), along(along(p, a, ww * 1.35), UP, -wh - 0.2), along(along(p, a, ww * 1.35), UP, -wh), along(along(p, a, -ww * 1.35), UP, -wh)], tone(wall, 1.15), n);
        }
      if (peak && rise > 1.8) this.quad([[-0.32, 0.5], [0.32, 0.5], [0.32, 1.3], [-0.32, 1.3]].map(([u, y]) => along(q(u, h + y), n, 0.05)), DARK, n);
    }
    // the roof, in courses
    const rows = o.far ? 3 : 6,
      A = (u: number, s: number, t: number): V3 => {
        const x = s * (half + over) * (1 - t),
          y = h + rise * t - (over * rise) / half * (1 - t);
        return gable ? f.at(x, y, u * (long + 0.35)) : f.at(u * (long + 0.35), y, x);
      };
    for (const s of [-1, 1]) {
      const n = norm(gable ? f.dir(s * rise, half, 0) : f.dir(0, half, s * rise));
      for (let j = 0; j < rows; j++) {
        const t0 = j / rows,
          t1 = (j + 1) / rows,
          cols = o.far ? 2 : 5;
        for (let i = 0; i < cols; i++) {
          const u0 = (i / cols) * 2 - 1,
            u1 = ((i + 1) / cols) * 2 - 1,
            k = tone(mix(roof, this.pick(TILE), 0.35 * this.R()), 0.86 + 0.26 * this.R()),
            p = [A(u0, s, t0), A(u1, s, t0), A(u1, s, t1), A(u0, s, t1)];
          p[0] = along(p[0], n, 0.09);
          p[1] = along(p[1], n, 0.09);
          this.quad(p, [k, k, tone(k, 0.82), tone(k, 0.82)], n);
        }
      }
      const e = [A(-1, s, 0), A(1, s, 0)],
        out = gable ? mul(f.x, s) : mul(f.z, s);
      this.quad([along(e[0], UP, -0.22), along(e[1], UP, -0.22), along(e[1], n, 0.09), along(e[0], n, 0.09)], tone(roof, 0.5), out);
    }
    if (this.R() < 0.75) block(m, f.at((this.R() - 0.5) * w * 0.6, h + rise * 0.8, -d * 0.2), [0.35, 1.3, 0.35], this.rock(at, 0.9), f.x);
    return f;
  }
  /** A tower: square, with a belfry of arches and a pointed roof (or battlements). */
  tower(at: V3, turn: number, w: number, h: number, o: { top?: "spire" | "wall" | "dome"; roof?: V3; round?: boolean } = {}) {
    const f = frame(at, turn),
      m = this.stone,
      top = o.top ?? "spire",
      roof = o.roof ?? this.pick(TILE);
    if (o.round) {
      const n = Math.round(h / 1.5),
        p = Array.from({ length: n + 1 }, (_, i) => along(at, UP, (i / n) * h - 1));
      tube(m, { p, r: p.map((_, i) => w * (1.08 - 0.08 * Math.min(1, i / 4))), w: p.map(() => 0) }, 18, (_i, _k, q) => this.rock(q));
      tube(m, { p: [along(at, UP, h - 2), along(at, UP, h - 1), along(at, UP, h + 0.4)], r: [w, w * 1.16, w * 1.16], w: [0, 0, 0] }, 18, () => hex("#e6d9bd"), { capColour: hex("#a89878") });
      if (top === "wall") for (let i = 0; i < 9; i++) block(m, add(at, [Math.cos((i / 9) * TAU) * w * 1.06, h + 0.9, Math.sin((i / 9) * TAU) * w * 1.06]), [0.5, 0.6, 0.3], hex("#e2d5b8"), [-Math.sin((i / 9) * TAU), 0, Math.cos((i / 9) * TAU)]);
      else tube(m, { p: [along(at, UP, h + 0.3), along(at, UP, h + w * 1.3), along(at, UP, h + w * 3.1)], r: [w * 1.3, w * 0.66, 0.01], w: [0, 0, 0] }, 18, (i, k) => tone(roof, 0.86 + 0.2 * ((k * 7 + i * 3) % 5) * 0.25), { capStart: true });
      return;
    }
    const rows = Math.round(h / 1.6);
    for (const [n, a] of [[f.z, f.x], [f.x, mul(f.z, -1)], [mul(f.x, -1), f.z]] as [V3, V3][]) {
      const q = (u: number, y: number) => along(along(along(at, n, w), a, u), UP, y);
      for (let j = 0; j < rows; j++) {
        const y0 = (j / rows) * h - (j ? 0 : 1.5),
          y1 = ((j + 1) / rows) * h,
          p = [q(-w, y0), q(w, y0), q(w, y1), q(-w, y1)];
        this.quad(p, p.map((x) => this.rock(x)), n);
      }
      for (const u of [-0.42, 0.42]) this.arch(along(q(u * w, h - w * 1.75), n, 0), n, w * 0.25, w * 1.25);
      for (let y = h * 0.2; y < h - w * 3; y += 6.5) this.arch(along(q(0, y), n, 0), n, 0.4, 1.9, { ring: null, lit: 0.15 });
    }
    for (const y of [h - w * 2.1, h * 0.5]) block(m, along(at, UP, y), [w + 0.22, 0.2, w + 0.22], hex("#ece0c6"), f.x);
    block(m, along(at, UP, h + 0.2), [w + 0.4, 0.3, w + 0.4], hex("#ece0c6"), f.x);
    if (top === "wall") for (const x of [-1, -0.33, 0.33, 1]) for (const z of [-1, 1]) for (const g of [[x, z], [z, x]]) block(m, f.at(g[0] * w * 1.05, h + 0.95, g[1] * w * 1.05), [0.42, 0.55, 0.42], hex("#e6d9bd"), f.x);
    else if (top === "dome") this.dome(along(at, UP, h + 0.4), w * 0.95, 1.2, roof);
    else {
      const e = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => f.at(x * (w + 0.5), h + 0.4, z * (w + 0.5))),
        tip = along(at, UP, h + w * 3.2);
      for (let i = 0; i < 4; i++) {
        const a = e[i],
          b = e[(i + 1) % 4],
          rowsR = 7;
        for (let j = 0; j < rowsR; j++) {
          const p = [mix(a, tip, j / rowsR), mix(b, tip, j / rowsR), mix(b, tip, (j + 1) / rowsR), mix(a, tip, (j + 1) / rowsR)],
            c = sub(mix(a, b, 0.5), at);
          this.quad(p, tone(roof, 0.86 + 0.24 * this.R()), norm([c[0], w * 0.6, c[2]]));
        }
      }
      tube(m, { p: [tip, along(tip, UP, w * 0.7)], r: [0.09, 0.02], w: [0, 0] }, 5, () => GOLD);
    }
  }
  /** A ribbed dome with a lantern on top. */
  dome(at: V3, r: number, tall = 1.05, col = COPPER[0]) {
    const N = 12,
      p = Array.from({ length: N + 1 }, (_, i) => along(at, UP, Math.sin((i / N) * Math.PI * 0.485) * r * tall)),
      rr = p.map((_, i) => Math.cos((i / N) * Math.PI * 0.485) * r);
    tube(this.stone, { p, r: rr, w: p.map(() => 0) }, 32, (i, k, q) => tone(mix(col, COPPER[(k >> 2) % 3], 0.3), (k % 4 === 0 ? 1.18 : 0.92) + 0.12 * noise(q[0], q[1] + q[2], 76)), { relief: (_i, k) => (k % 4 === 0 ? 1.025 : 1) });
    const t = p[N];
    tube(this.stone, { p: [along(t, UP, -0.3), along(t, UP, r * 0.24)], r: [r * 0.13, r * 0.13], w: [0, 0] }, 10, () => hex("#efe6d0"));
    tube(this.stone, { p: [along(t, UP, r * 0.24), along(t, UP, r * 0.34), along(t, UP, r * 0.62)], r: [r * 0.17, r * 0.12, 0.01], w: [0, 0, 0] }, 10, () => GOLD, { capStart: true });
  }
  /** A great round hall: arcaded drum, dome. */
  hall(at: V3, r: number, h: number) {
    const n = Math.round(h / 1.4),
      p = Array.from({ length: n + 1 }, (_, i) => along(at, UP, (i / n) * h - 1));
    tube(this.stone, { p, r: p.map(() => r), w: p.map(() => 0) }, 36, (_i, _k, q) => this.rock(q, 1.04));
    for (const [y, w] of [[h * 0.52, 0.35], [h - 0.8, 0.6]]) tube(this.stone, { p: [along(at, UP, y), along(at, UP, y + 0.6)], r: [r + w, r + w], w: [0, 0] }, 36, () => hex("#efe4ca"), { capStart: true, capColour: hex("#d8c8a6") });
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * TAU,
        d: V3 = [Math.sin(a), 0, Math.cos(a)];
      this.arch(along(along(at, d, r - 0.03), UP, 0.4), d, r * 0.105, h * 0.42);
      this.arch(along(along(at, d, r - 0.03), UP, h * 0.58), d, r * 0.07, h * 0.3, { lit: 0.12 });
      block(this.stone, along(along(at, [Math.sin(a + TAU / 36), 0, Math.cos(a + TAU / 36)], r + 0.1), UP, h * 0.47), [0.32, h * 0.47, 0.3], hex("#eadec4"), [Math.cos(a + TAU / 36), 0, -Math.sin(a + TAU / 36)]);
    }
    this.dome(along(at, UP, h - 0.4), r * 0.93, 1.02);
  }
  /** Two storeys of arches carrying water from a to b (their heights are the channel's). */
  aqueduct(a: V3, b: V3, ground: (x: number, z: number) => number, bay = 13, w = 2.1) {
    const L = Math.hypot(b[0] - a[0], b[2] - a[2]),
      n = Math.round(L / bay),
      d = norm([b[0] - a[0], 0, b[2] - a[2]]),
      s = cross(UP, d),
      B = L / n,
      m = this.stone,
      storey = (i: number, top: number, foot0: number, foot1: number, pier: number) => {
        // one bay: the wall over an arch, in strips, on both faces; and the arch's underside
        const N = 14,
          r = B / 2 - pier,
          at = (u: number): V3 => along([a[0], 0, a[2]], d, i * B + u),
          open = (u: number) => {
            const x = u - B / 2;
            return Math.abs(x) >= r ? null : Math.max(lerp(foot0, foot1, u / B), top - 1.6 - r + Math.sqrt(r * r - x * x));
          };
        for (let j = 0; j < N; j++) {
          const u0 = pier + (j / N) * 2 * r,
            u1 = pier + ((j + 1) / N) * 2 * r,
            y0 = open(u0 + 0.001) ?? top,
            y1 = open(u1 - 0.001) ?? top;
          for (const e of [-1, 1]) {
            const o = mul(s, e * w),
              p = [add(at(u0), add(o, [0, y0, 0])), add(at(u1), add(o, [0, y1, 0])), add(at(u1), add(o, [0, top, 0])), add(at(u0), add(o, [0, top, 0]))];
            this.quad(p, p.map((x) => this.rock(x)), mul(s, e));
          }
          this.quad([along(add(at(u0), [0, y0, 0]), s, -w), along(add(at(u1), [0, y1, 0]), s, -w), along(add(at(u1), [0, y1, 0]), s, w), along(add(at(u0), [0, y0, 0]), s, w)], tone(STONE[1], 0.7), norm([d[0] * (B / 2 - (u0 + u1) / 2), -r * 0.5, d[2] * (B / 2 - (u0 + u1) / 2)]));
        }
      };
    for (let i = 0; i <= n; i++) {
      const q = along([a[0], 0, a[2]], d, i * B),
        top = lerp(a[1], b[1], i / n),
        g = ground(q[0], q[2]) - 1,
        rows = Math.max(1, Math.round((top - g) / 3));
      for (let j = 0; j < rows; j++) {
        const y0 = lerp(g, top, j / rows),
          y1 = lerp(g, top, (j + 1) / rows);
        block(m, [q[0], (y0 + y1) / 2, q[2]], [1.55, (y1 - y0) / 2, w + (y1 < top * 0.55 ? 0.7 : 0.25)], tone(hex("#d6c6a4"), 0.95 + 0.08 * this.R()), d);
      }
      if (i === n) break;
      const q1 = along([a[0], 0, a[2]], d, (i + 1) * B),
        t1 = lerp(a[1], b[1], (i + 0.5) / n);
      storey(i, t1, t1 * 0.56, t1 * 0.56, 1.5);
      if (t1 * 0.56 - Math.max(g, ground(q1[0], q1[2])) > 8) storey(i, t1 * 0.56, g, ground(q1[0], q1[2]) - 1, 1.5);
      const mid = along([a[0], t1, a[2]], d, (i + 0.5) * B);
      block(m, along(mid, UP, 0.5), [B / 2, 0.55, w + 0.45], hex("#e8dcc0"), d);
    }
  }
  /** A gatehouse: two square towers, a hall between them over a deep arch. */
  gate(at: V3, turn: number) {
    const f = frame(at, turn);
    for (const e of [-1, 1]) this.tower(f.at(e * 8.2, 0, 1), turn, 3.6, 25, { top: "wall" });
    for (const [n, z] of [[f.z, 3.6]] as [V3, number][]) {
      const q = (u: number, y: number) => f.at(u, y, z);
      for (let j = 0; j < 12; j++) {
        const p = [q(-5, j * 1.45 - 1), q(5, j * 1.45 - 1), q(5, j * 1.45 + 0.45), q(-5, j * 1.45 + 0.45)];
        this.quad(p, p.map((x) => this.rock(x, 1.04)), n);
      }
      this.arch(q(0, 0), n, 2.9, 8.6);
      this.arch(q(0, 0), n, 2.4, 8, { ring: null, c: hex("#2a2523") });
      for (const u of [-3.2, -1.05, 1.05, 3.2]) this.arch(q(u, 11), n, 0.55, 2.6, { lit: 0.5 });
      block(this.stone, f.at(0, 9.9, z), [5, 0.22, 0.3], hex("#efe4ca"), f.x);
      block(this.stone, f.at(0, 16.6, z - 1.4), [5.2, 0.4, 2], hex("#efe4ca"), f.x);
      for (let i = 0; i < 6; i++) block(this.stone, f.at(-4.4 + i * 1.76, 17.4, z + 0.3), [0.5, 0.55, 0.32], hex("#e6d9bd"), f.x);
    }
  }
  /** A piece of a hill, loose in the air: its flat top at `at`, rock in level beds and blocks below, drawn
   * in to a few hanging points. `n`, how finely it is cut; `k`, which rock (any number). */
  loose(at: V3, r: number, depth: number, o: { n?: number; k?: number; /** How high its top swells, in radii. */ rise?: number } = {}) {
    const m = new Mesh("solid", true),
      N = o.n ?? 230,
      J = Math.round(N * 0.6),
      z = (o.k ?? 0) * 3.7,
      thick = depth / 12,
      rows: number[][] = [];
    for (let j = 0; j <= J; j++) {
      const v = j / J,
        row: number[] = [];
      for (let i = 0; i <= N; i++) {
        const a = (i / N) * TAU,
          cx = Math.cos(a),
          sx = Math.sin(a),
          y = v * depth * (0.66 + 0.68 * noise(cx * 1.2 + 2 + z, sx * 1.2 + 2, 93)),
          bb = y / thick + 0.5 * noise(cx * 1.5 + 4 + z, sx * 1.5 + 4, 94),
          bed = Math.floor(bb),
          cells = Math.max(5, Math.round((13 + 5 * noise(bed * 7.1, z, 95)) * (1 - 0.55 * v))),
          cell = Math.floor((a / TAU) * cells + noise(bed * 3.1, z + 5, 95)) % cells,
          cut = noise(bed * 3.7 + z, cell * 5.1, 96),
          big = noise(cx * 1.5 + 5 + z, sx * 1.5 + 5, 91),
          lobe = noise(cx * 2.6 + 12 + z, sx * 2.6 + 12, 92),
          edge = smooth(0, 0.05, v),
          prof = (1 - v) ** 0.72 * (0.78 + 0.42 * big) * lerp(1, 0.55 + 0.9 * lobe, v) + edge * (1 - v) ** 0.5 * (0.17 * (cut - 0.5) - 0.05 * smooth(0.75, 1, bb - bed)) + 0.03 * (noise(cx * 16 + 30, sx * 16 + y * 0.5, 97) - 0.5) * edge,
          rr = r * Math.max(j === J ? 0 : 0.012, prof),
          tint = Math.floor(noise(bed * 3.3 + z, 7, 98) * 4.99),
          c = mix(["#cdbb98", "#b0a184", "#ddcca6", "#a0927a", "#bfae8c"].map(hex)[tint], hex("#64733a"), 0.9 * smooth(0.16, 0.02, v + 0.14 * (noise(cx * 8 + 30 + z, sx * 8, 99) - 0.5)));
        row.push(m.v([at[0] + sx * rr + 0.1 * v * depth, at[1] - y, at[2] + cx * rr], tone(c, (0.82 + 0.34 * noise(bed * 9.1, cell * 7.7 + z, 90)) * lerp(1.05, 0.72, v)), [sx, -0.25, cx]));
      }
      if (j) for (let i = 0; i < N; i++) m.quad(rows[j - 1][i], rows[j - 1][i + 1], row[i + 1], row[i]);
      rows.push(row);
    }
    // the turf on top
    const mid = m.v(add(at, [0, r * (o.rise ?? 0.05), 0]), hex("#7c8c42"), UP),
      ring = Array.from({ length: N + 1 }, (_, i) => m.v(add([m.pos[rows[0][i] * 3], m.pos[rows[0][i] * 3 + 1], m.pos[rows[0][i] * 3 + 2]], [0, r * 0.004, 0]), hex("#6f8038"), UP));
    for (let i = 0; i < N; i++) m.tri(mid, ring[i], ring[i + 1]);
    return m.done(true);
  }
  /** A chain from a to b, sagging: links turned a quarter each. */
  chain(a: V3, b: V3, sag: number, link: number) {
    const L = Math.hypot(...sub(b, a)),
      n = Math.round(L / (link * 0.74)),
      P = (u: number): V3 => add(mix(a, b, u), [0, -sag * 4 * u * (1 - u), 0]),
      iron = hex("#5a544f");
    for (let i = 0; i < n; i++) {
      const p = P((i + 0.5) / n),
        t = norm(sub(P((i + 1) / n), P(i / n))),
        x = norm(cross(t, Math.abs(t[1]) > 0.95 ? [1, 0, 0] : UP)),
        y = cross(t, x),
        s = i % 2 ? x : y,
        ring = Array.from({ length: 17 }, (_, k) => {
          const g = (k / 16) * TAU,
            c = Math.cos(g),
            q = Math.sin(g);
          return along(along(p, t, Math.sign(c) * Math.abs(c) ** 0.7 * link * 0.5), s, Math.sign(q) * Math.abs(q) ** 0.8 * link * 0.27);
        });
      tube(this.stone, { p: ring, r: ring.map(() => link * 0.085), w: ring.map(() => 0) }, 7, () => tone(mix(iron, hex("#8a5a3c"), 0.35 * this.R()), 0.9 + 0.2 * this.R()));
    }
  }
  /** Falling water: strands from the lip down to y, ragged at the sides, with mist at its foot (`eye`,
   * who it is for). `out`, how far it has leapt by the bottom. */
  cascade(lip: V3, n: V3, w: number, y: number, out: number, eye: V3) {
    const s = cross(UP, n),
      N = Math.max(5, Math.round((lip[1] - y) / 0.9)),
      K = 18;
    for (const [lay, off, need] of [[0, 0, 0.2], [1, 0.35, 0.56]]) {
      const rows: { i: number; g: number }[][] = [];
      for (let j = 0; j <= N; j++) {
        const t = j / N,
          Y = lerp(lip[1], y, t),
          row: { i: number; g: number }[] = [];
        for (let k = 0; k <= K; k++) {
          const u = (k / K) * 2 - 1,
            g = 0.62 * noise(u * w * 2.3 + lip[0] + lay * 9, Y * 0.07 + lay * 4, 77) + 0.38 * noise(u * w * 5 + lay * 7, Y * 0.3 + lip[2], 78),
            p = along(along([lip[0], Y, lip[2]], n, 0.25 + off + out * Math.sqrt(t) + 0.5 * g * t), s, u * w * (0.86 + 0.3 * t));
          row.push({ i: this.fall.v(p, mix(hex("#5f8496"), hex("#e2eef0"), clamp01(-0.25 + 1.7 * g + 0.25 * t)), n), g: g + 0.35 * (1 - Math.abs(u) ** 3) });
        }
        if (j) for (let k = 0; k < K; k++) if (rows[j - 1][k].g + row[k + 1].g > 2 * (need + 0.16 * (1 - t * 0.5))) this.fall.quad(rows[j - 1][k].i, rows[j - 1][k + 1].i, row[k + 1].i, row[k].i);
        rows.push(row);
      }
    }
    const foot = along([lip[0], y, lip[2]], n, out + 0.6);
    for (let i = 0; i < 9; i++) this.puff(add(foot, [(this.R() - 0.5) * w * 2.6, w * (0.2 + 0.7 * this.R()), (this.R() - 0.5) * w * 1.6]), w * (0.7 + 0.8 * this.R()), eye, 0.09);
  }
  /** A soft round of mist, facing `eye`. */
  puff(c: V3, r: number, eye: V3, k: number) {
    const n = norm(sub(eye, c)),
      a = norm(cross(UP, n)),
      b = cross(n, a),
      o = this.air.v(c, [k, k, k * 0.97], n),
      e = Array.from({ length: 14 }, (_, j) => this.air.v(along(c, a, Math.cos((j / 14) * TAU) * r, b, Math.sin((j / 14) * TAU) * r * 0.8), [0, 0, 0], n));
    e.forEach((_, j) => this.air.tri(o, e[j], e[(j + 1) % 14]));
  }
}
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
export type { Frame };

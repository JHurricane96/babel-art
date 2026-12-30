// What a fishing village is built of: cabins of salt-silvered boards and shingles, decks on posts,
// stairs, lashings, washing and pennants in the wind, nets, racks of fish, boats under sail, gulls,
// smoke, and one very large animal. All of it goes in world coordinates into one Yard.
import type { MeshData } from "../models/types";
import type { V3 } from "./stage";
import { ball, loft } from "./kit";
import { Mesh, add, along, cross, hex, lerp, mix, mul, norm, rng, smooth, sub, tone, tube } from "../models/mesh";
import { vnoise } from "../../vista/common";

const TAU = Math.PI * 2,
  UP: V3 = [0, 1, 0],
  deg = Math.PI / 180;
export const SILVER = ["#9a9184", "#ada18d", "#857a6c", "#bcae95", "#756b61", "#a08a6a"].map(hex);
const ROPE = hex("#c4ae82");
/** A place with its own axes: x to its right, z to its front, y up. */
export interface Frame { o: V3; x: V3; z: V3; at: (x: number, y: number, z: number) => V3; dir: (x: number, y: number, z: number) => V3 }
export const frame = (o: V3, turn: number, lean = 0): Frame => {
  const t = turn * deg,
    z: V3 = [Math.sin(t), 0, Math.cos(t)],
    x = norm([Math.cos(t), lean, -Math.sin(t)] as V3),
    u = cross(z, x);
  return { o, x, z, at: (a, b, c) => along(along(o, x, a), u, b, z, c), dir: (a, b, c) => along(along([0, 0, 0], x, a), u, b, z, c) };
};
/** A box by its middle and half sizes, with its own axes. */
export function block(m: Mesh, c: V3, h: V3, col: V3, ax: V3 = [1, 0, 0], ay: V3 = UP) {
  const az = cross(ax, ay),
    e = [ax, ay, az];
  for (let d = 0; d < 3; d++)
    for (const s of [-1, 1]) {
      const n = mul(e[d], s),
        u = e[(d + 1) % 3],
        w = e[(d + 2) % 3],
        hu = h[(d + 1) % 3],
        hw = h[(d + 2) % 3],
        k = along(c, n, h[d]),
        q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => m.v(along(k, u, a * hu, w, b * hw), col, n));
      m.quad(q[0], q[1], q[2], q[3]);
    }
}
export interface Cabin {
  at: V3;
  turn: number;
  /** Width along its front, depth, height of the walls, height of the roof over them. */
  w: number;
  d: number;
  h: number;
  rise: number;
  /** The ridge runs front to back (a gable to the front) or along the front. */
  gable?: boolean;
  /** Boards upright. */
  upright?: boolean;
  wall?: string[];
  roof?: string[];
  trim?: string;
  door?: string | null;
  /** Windows on the front and on each side: how far along (-1 to 1), how far up (0 to 1), size. */
  windows?: { side: "front" | "left" | "right" | "back"; u: number; v: number; s?: number; lit?: boolean; shutters?: string }[];
  chimney?: [number, number];
  /** 2 near, 1, 0 far. */
  detail?: number;
  /** Grain on its front boards, for one right by the camera. */
  fine?: boolean;
  over?: number;
  lean?: number;
}
export class Yard {
  wood = new Mesh("solid", true);
  cloth = new Mesh("foliage", true);
  lit = new Mesh("emissive", true);
  air = new Mesh("solid", true);
  R: () => number;
  constructor(
    seed: number,
    public wind: V3 = [-0.8, 0, 0.6],
  ) {
    this.R = rng(seed);
  }
  done(): MeshData[] {
    return [this.wood.done(), this.cloth.done(), this.lit.done(), { ...this.air.done(), kind: "beam" as never }];
  }
  pick<T>(a: T[]) {
    return a[Math.min(a.length - 1, Math.floor(this.R() * a.length))];
  }
  old(k = 1) {
    return tone(this.pick(SILVER), k * (0.86 + 0.28 * this.R()));
  }
  pole(a: V3, b: V3, r: number, c = this.old(0.9), sides = 7) {
    const q = along(mix(a, b, 0.5), [this.R() - 0.5, 0, this.R() - 0.5], r * 0.5);
    tube(this.wood, { p: [a, q, b], r: [r * 1.05, r, r * 0.92], w: [0, 0, 0] }, sides, () => c, { capColour: tone(c, 1.2) });
  }
  rope(a: V3, b: V3, sag = 0, r = 0.02, n = 10, c = ROPE): V3[] {
    const p = Array.from({ length: n + 1 }, (_, i) => add(mix(a, b, i / n), [0, -sag * 4 * (i / n) * (1 - i / n), 0]));
    tube(this.wood, { p, r: p.map(() => r), w: p.map(() => 0) }, 4, () => c);
    return p;
  }
  /** Rope wound round something round. */
  lash(c: V3, t: V3, r: number, turns = 6, g = 0.055) {
    const a = norm(cross(t, Math.abs(t[1]) < 0.9 ? UP : [1, 0, 0])),
      b = cross(t, a);
    for (let i = 0; i < turns; i++) {
      const h = (i - turns / 2) * g * 1.9 + 0.03 * (this.R() - 0.5),
        p = Array.from({ length: 21 }, (_, k) => along(along(c, t, h + 0.05 * Math.sin((k / 20) * TAU + i)), a, Math.cos((k / 20) * TAU) * r, b, Math.sin((k / 20) * TAU) * r)),
        k = tone(ROPE, 0.75 + 0.3 * this.R());
      tube(this.wood, { p, r: p.map(() => g), w: p.map(() => 0) }, 5, () => k);
    }
  }
  /** The face of a weathered board: grain, a split, nails. Middle, long way, short way, out, half sizes. */
  grain(c: V3, u: V3, v: V3, n: V3, hu: number, hv: number, col: V3, nails = true) {
    const nu = Math.max(2, Math.ceil(hu / 0.09)),
      nv = 7,
      s = this.R() * 500,
      split = this.R() < 0.4 ? this.R() * 2 - 1 : 9,
      rows: number[][] = [];
    for (let i = 0; i <= nu; i++) {
      const a = (i / nu) * 2 - 1,
        row: number[] = [];
      for (let j = 0; j <= nv; j++) {
        const b = (j / nv) * 2 - 1,
          g = vnoise(a * hu * 1.1 + s, b * hv * 26 + s, 3),
          f = vnoise(a * hu * 5 + s, b * hv * 60 + s, 4),
          k = (0.72 + 0.38 * g + 0.2 * f) * (Math.abs(b) > 0.95 ? 0.7 : 1) * (Math.abs(b - split) < 0.2 && a > 0.1 + 0.4 * g ? 0.55 : 1);
        row.push(this.wood.v(along(along(along(c, u, a * hu), v, b * hv), n, 0.004), tone(col, k), n));
      }
      if (i) for (let j = 0; j < nv; j++) this.wood.quad(rows[i - 1][j], rows[i - 1][j + 1], row[j + 1], row[j]);
      rows.push(row);
    }
    if (nails) for (const a of [-1, 1]) for (const b of [-0.45, 0.45]) block(this.wood, along(along(along(c, u, a * (hu - 0.07)), v, b * hv), n, 0.006), mul([1, 1, 1], 0.011), hex("#4a3a30"), u, n);
  }
  /** A deck of planks: its middle (at the top of the planks), its size, rails on the sides named (f b l r). */
  deck(at: V3, turn: number, w: number, d: number, o: { rails?: string; bed?: (x: number, z: number) => number; post?: number; gap?: [string, number, number]; fine?: boolean } = {}) {
    const f = frame(at, turn),
      n = Math.round(w / 0.24);
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n - 0.5) * w;
      if (this.R() <= 0.012 && !o.fine) continue;
      const c = f.at(x, -0.03 + 0.012 * this.R(), 0.06 * (this.R() - 0.5)),
        hz = d / 2 + 0.07 * this.R(),
        k = this.old(1.02);
      block(this.wood, c, [(w / n) * 0.46, 0.03, hz], k, f.x);
      if (o.fine) this.grain(add(c, [0, 0.03, 0]), f.z, f.x, UP, hz, (w / n) * 0.46, k);
    }
    for (const z of [-0.42, 0, 0.42]) block(this.wood, f.at(0, -0.15, z * d), [w / 2 + 0.1, 0.09, 0.07], this.old(0.72), f.x);
    const rail = (a: V3, b: V3, gap?: [number, number]) => {
      const L = Math.hypot(b[0] - a[0], b[2] - a[2]),
        k = Math.max(1, Math.round(L / 1.3));
      for (let i = 0; i <= k; i++) {
        const u = i / k,
          p = mix(a, b, u);
        if (gap && u > gap[0] && u < gap[1]) continue;
        this.pole(add(p, [0, -0.25, 0]), add(p, [0, 1.02 + 0.06 * this.R(), 0]), 0.05);
        if (i < k && !(gap && (i + 1) / k > gap[0] && (i + 1) / k < gap[1])) {
          const q = mix(a, b, (i + 1) / k);
          this.pole(add(p, [0, 0.96, 0]), add(q, [0, 0.96, 0]), 0.045);
          this.pole(add(p, [0, 0.5, 0]), add(q, [0, 0.48, 0]), 0.032);
        }
      }
    };
    const e = { x: w / 2 - 0.08, z: d / 2 - 0.08 },
      g = (s: string): [number, number] | undefined => (o.gap?.[0] === s ? [o.gap[1], o.gap[2]] : undefined);
    if (o.rails?.includes("f")) rail(f.at(-e.x, 0, e.z), f.at(e.x, 0, e.z), g("f"));
    if (o.rails?.includes("b")) rail(f.at(-e.x, 0, -e.z), f.at(e.x, 0, -e.z), g("b"));
    if (o.rails?.includes("l")) rail(f.at(-e.x, 0, -e.z), f.at(-e.x, 0, e.z), g("l"));
    if (o.rails?.includes("r")) rail(f.at(e.x, 0, -e.z), f.at(e.x, 0, e.z), g("r"));
    if (o.bed) {
      const nx = Math.max(1, Math.round(w / 3)),
        nz = Math.max(1, Math.round(d / 3)),
        feet: V3[][] = [];
      for (let i = 0; i <= nx; i++) {
        feet.push([]);
        for (let j = 0; j <= nz; j++) {
          const p = f.at((i / nx - 0.5) * (w - 0.4), -0.1, (j / nz - 0.5) * (d - 0.4)),
            b = o.bed(p[0], p[2]) - 0.4,
            q: V3 = [p[0] + 0.25 * (this.R() - 0.5), b, p[2] + 0.25 * (this.R() - 0.5)];
          feet[i].push(q);
          if (b < p[1]) this.post(q, p, o.post ?? 0.14);
          if (i && p[1] - Math.max(0, b) > 1.8) this.pole([lerp(q[0], p[0], 0.4), Math.max(0.5, b + 0.6), lerp(q[2], p[2], 0.4)], f.at(((i - 1) / nx - 0.5) * (w - 0.4), -0.25, (j / nz - 0.5) * (d - 0.4)), 0.06);
        }
      }
    }
    return f;
  }
  /** A post standing in the sea: dark and weedy to the tide line. */
  post(a: V3, b: V3, r: number) {
    const c = this.old(0.86),
      n = 9,
      p = Array.from({ length: n }, (_, i) => mix(a, b, i / (n - 1)));
    tube(this.wood, { p, r: p.map(() => r), w: p.map(() => 0) }, 7, (i, k, q) => mix(hex("#38402f"), c, smooth(0.35, 0.95, q[1] + 0.25 * Math.sin(k * 2.1))), { capColour: tone(c, 1.2) });
  }
  /** A flight of steps from a up to b. */
  stair(a: V3, b: V3, w = 0.9, rail = true) {
    const run = Math.hypot(b[0] - a[0], b[2] - a[2]),
      n = Math.max(2, Math.round(Math.abs(b[1] - a[1]) / 0.24)),
      d = norm([b[0] - a[0], 0, b[2] - a[2]]),
      s = cross(UP, d);
    for (let i = 0; i <= n; i++) block(this.wood, add(mix(a, b, i / n), [0, -0.03, 0]), [w / 2, 0.03, Math.max(0.13, (run / n) * 0.55)], this.old(1.05), s);
    for (const e of [-1, 1]) {
      this.pole(along(a, s, (e * w) / 2, UP, -0.12), along(b, s, (e * w) / 2, UP, -0.12), 0.055);
      if (!rail) continue;
      for (const u of [0.04, 0.5, 0.96]) this.pole(along(mix(a, b, u), s, (e * w) / 2), along(mix(a, b, u), s, (e * w) / 2, UP, 0.95), 0.036);
      this.pole(along(a, s, (e * w) / 2, UP, 0.92), along(b, s, (e * w) / 2, UP, 0.92), 0.034);
    }
  }
  ladder(a: V3, b: V3, s: V3) {
    for (const e of [-0.22, 0.22]) this.pole(along(a, s, e), along(b, s, e), 0.035);
    const n = Math.round(Math.hypot(...sub(b, a)) / 0.32);
    for (let i = 1; i < n; i++) this.pole(along(mix(a, b, i / n), s, -0.25), along(mix(a, b, i / n), s, 0.25), 0.024);
  }

  /** A cabin. Returns where its chimney ends, for smoke. */
  cabin(o: Cabin): V3 | null {
    const D = o.detail ?? 2,
      f = frame(o.at, o.turn, o.lean ?? 0),
      m = this.wood,
      up = f.dir(0, 1, 0),
      walls = (o.wall ?? ["#9a9184", "#ada18d", "#857a6c", "#bcae95"]).map(hex),
      roofs = (o.roof ?? ["#6d7078", "#7d7f84", "#5c6068", "#8b8780"]).map(hex),
      trim = hex(o.trim ?? "#d8d0bc"),
      over = o.over ?? 0.45,
      board = [0.6, 0.34, 0.2][D],
      hw = o.w / 2,
      hd = o.d / 2,
      seed = this.R() * 99;
    /** The four walls: middle, way out, way along, half length, and whether it ends in a gable. */
    const sides: Record<string, { c: (u: number, h: number) => V3; n: V3; a: V3; L: number; peak: boolean }> = {
      front: { c: (u, h) => f.at(u, h, hd), n: f.z, a: f.x, L: hw, peak: !!o.gable },
      back: { c: (u, h) => f.at(-u, h, -hd), n: mul(f.z, -1), a: mul(f.x, -1), L: hw, peak: !!o.gable },
      right: { c: (u, h) => f.at(hw, h, -u), n: f.x, a: mul(f.z, -1), L: hd, peak: !o.gable },
      left: { c: (u, h) => f.at(-hw, h, u), n: mul(f.x, -1), a: f.z, L: hd, peak: !o.gable },
    };
    const paint = (u: number, h: number) => tone(mix(this.pick(walls), hex("#5f6a48"), 0.45 * smooth(0.5, 0.1, h) * this.R()), (0.86 + 0.26 * this.R()) * (0.8 + 0.2 * smooth(0, 1.2, h)) * (1 - 0.1 * vnoise(u + seed, h, 7)));
    for (const s of Object.values(sides)) {
      const top = s.peak ? o.h + o.rise - 0.1 : o.h - 0.16;
      if (o.upright) {
        const n = Math.round((2 * s.L) / (board * 1.1));
        for (let i = 0; i < n; i++) {
          const u = ((i + 0.5) / n) * 2 - 1,
            H = s.peak ? o.h + o.rise * (1 - Math.abs(u)) - 0.04 : top,
            low = -0.06 * this.R();
          block(m, along(s.c(u * s.L, (H + low) / 2), s.n, 0.02 * this.R()), [(s.L / n) * 0.96, (H - low) / 2, 0.04], paint(u, 1), s.a, up);
          if (D > 1 && i) block(m, along(s.c((u - 1 / n) * s.L, H / 2 - 0.05), s.n, 0.045), [0.022, H / 2 - 0.05, 0.015], paint(u, 1), s.a, up);
        }
      } else
        for (let h = 0; h < top - 0.02; h += board) {
          const half = s.peak && h + board / 2 > o.h ? s.L * (1 - (h + board / 2 + 0.1 - o.h) / o.rise) : s.L;
          if (half < 0.06) continue;
          const cut = D > 0 && this.R() < 0.7 ? (this.R() - 0.5) * 1.2 * half : half;
          for (const [a, b] of [[-half, cut], [cut, half]]) if (b - a > 0.05) {
            const c = along(s.c((a + b) / 2, h + board / 2), s.n, 0.03 * this.R()),
              k = paint(a, h);
            block(m, c, [(b - a) / 2 - 0.006, board * 0.49, 0.04], k, s.a, up);
            if (o.fine && s === sides.front) this.grain(along(c, s.n, 0.04), s.a, up, s.n, (b - a) / 2 - 0.006, board * 0.49, k);
          }
        }
    }
    for (const x of [-1, 1]) for (const z of [-1, 1]) block(m, f.at(x * hw, o.h / 2 - 0.09, z * hd), [0.09, o.h / 2 - 0.09, 0.09], mix(this.old(0.8), trim, 0.35), f.x, up);
    // the roof: two slopes of shingles, each its own, the ridge a little sunk
    const long = o.gable ? hd : hw,
      half = (o.gable ? hw : hd) + over,
      eave = o.h - (over * o.rise) / (o.gable ? hw : hd),
      ridge = o.h + o.rise,
      sag = (u: number) => -0.1 * (1 - u * u) - 0.05 * Math.sin(u * 5 + seed),
      R0 = long + over * 0.8,
      at = (u: number, t: number, s: number): V3 => {
        const h = lerp(eave, ridge, t) + sag(u) * t,
          q = s * half * (1 - t);
        return o.gable ? f.at(q, h, u * R0) : f.at(u * R0, h, q);
      },
      S = [0.55, 0.34, 0.21][D],
      rows = Math.max(3, Math.round(Math.hypot(half, ridge - eave) / S)),
      n = Math.max(3, Math.round((2 * R0) / (S * 1.15)));
    for (const s of [-1, 1]) {
      const out = norm(o.gable ? f.dir(s * (ridge - eave), half, 0) : f.dir(0, half, s * (ridge - eave)));
      for (let j = 0; j < rows; j++)
        for (let i = 0; i < n; i++) {
          const u0 = ((i + (j % 2) * 0.5) / n) * 2 - 1,
            u1 = Math.min(1, u0 + (2 / n) * (0.9 + 0.08 * this.R())),
            t0 = j / rows - 0.016 * this.R(),
            t1 = Math.min(1, (j + 1.5) / rows);
          if (this.R() < 0.006) continue;
          const lift = 0.035 + 0.035 * this.R(),
            a = along(at(u0, t0, s), out, lift),
            b = along(at(u1, t0, s), out, lift),
            moss = smooth(0.56, 0.78, vnoise(u0 * long * 0.8 + seed, j * S * 0.7 + s * 9, 4)),
            k = tone(mix(mix(this.pick(roofs), hex("#6c7346"), 0.72 * moss * (0.6 + 0.4 * this.R())), hex("#b08c4c"), 0.3 * smooth(0.7, 0.85, vnoise(u0 * long * 2 + seed, j * S * 2, 5))), 0.84 + 0.32 * this.R()),
            q = [m.v(a, tone(k, 1.08), out), m.v(b, tone(k, 1.08), out), m.v(at(u1, t1, s), tone(k, 0.8), out), m.v(at(u0, t1, s), tone(k, 0.8), out)];
          m.quad(q[0], q[1], q[2], q[3]);
          const e = norm(o.gable ? f.dir(s, -0.4, 0) : f.dir(0, -0.4, s)),
            l = [m.v(a, tone(k, 0.55), e), m.v(b, tone(k, 0.55), e), m.v(along(b, out, -0.05), tone(k, 0.5), e), m.v(along(a, out, -0.05), tone(k, 0.5), e)];
          m.quad(l[0], l[1], l[2], l[3]);
        }
      // the boards under it, and along its gable ends
      for (let i = 0; i < 12; i++) {
        const u = (k: number) => ((i + k) / 12) * 2 - 1,
          v = [at(u(0), 0, s), at(u(1), 0, s), at(u(1), 1, s), at(u(0), 1, s)].map((p) => m.v(along(p, out, -0.05), tone(SILVER[4], 0.55), mul(out, -1)));
        m.quad(v[0], v[1], v[2], v[3]);
        const q = [at(u(0), 0, s), at(u(1), 0, s), at(u(1), 1, s), at(u(0), 1, s)].map((p) => m.v(along(p, out, -0.03), tone(SILVER[4], 0.5), out));
        m.quad(q[0], q[1], q[2], q[3]);
      }
      for (const u of [-1, 1]) {
        const a = at(u, -0.02, s),
          b = at(u, 1, s),
          l = norm(sub(b, a));
        block(m, along(mix(a, b, 0.5), out, 0.02), [Math.hypot(...sub(b, a)) / 2 + 0.05, 0.1, 0.035], mix(trim, this.old(), 0.3), l, out);
      }
    }
    const rp = Array.from({ length: 13 }, (_, i) => add(at((i / 6 - 1) * 1.02, 1, 1), [0, 0.05, 0]));
    tube(m, { p: rp, r: rp.map(() => 0.08), w: rp.map(() => 0) }, 7, () => this.old(0.8), { capColour: SILVER[5] });
    // door and windows
    const pane = (q: { c: (u: number, h: number) => V3; n: V3; a: V3; L: number }, u: number, h: number, s: number, lit: boolean, shut?: string) => {
      const c = along(q.c(u, h), q.n, 0.06);
      block(lit ? this.lit : m, c, [s * 0.42, s * 0.5, 0.012], lit ? hex("#d08a3a") : mix(hex("#2b3a44"), hex("#6d8798"), 0.35 * this.R()), q.a, up);
      for (const [x, y, w, k] of [[0, 0.55, 0.52, 0.055], [0, -0.55, 0.56, 0.06], [-0.47, 0, 0.05, 0.6], [0.47, 0, 0.05, 0.6], [0, 0, 0.022, 0.5], [0, 0.08, 0.42, 0.022]]) block(m, along(along(c, q.a, x * s, up, y * s), q.n, 0.025), [w * s, k * s, 0.035], trim, q.a, up);
      if (shut) for (const e of [-1, 1]) block(m, along(along(c, q.a, e * s * 0.8), q.n, 0.03), [s * 0.25, s * 0.56, 0.025], tone(hex(shut), 0.85 + 0.25 * this.R()), norm(along(q.a, q.n, 0.18 * e * (0.5 + this.R()))), up);
    };
    if (o.door !== null) {
      const q = sides.front,
        u = o.windows?.some((w) => w.side === "front" && Math.abs(w.u) < 0.25) ? -0.55 * hw : 0,
        c = along(q.c(u, 0.98), q.n, 0.06);
      block(m, c, [0.44, 0.98, 0.03], hex(o.door ?? "#4c7f86"), q.a, up);
      for (let i = -1; i <= 1; i++) block(m, along(c, q.a, i * 0.22, q.n, 0.03), [0.012, 0.95, 0.008], tone(hex(o.door ?? "#4c7f86"), 0.6), q.a, up);
      for (const [x, y, w, k] of [[-0.5, 0, 0.06, 1.05], [0.5, 0, 0.06, 1.05], [0, 1.04, 0.6, 0.07]]) block(m, along(along(c, q.a, x, up, y), q.n, 0.02), [w, k, 0.05], trim, q.a, up);
      block(m, along(q.c(u, -0.02), q.n, 0.3), [0.6, 0.05, 0.28], this.old(), q.a, up);
    }
    for (const w of o.windows ?? []) pane(sides[w.side], w.u * sides[w.side].L, w.v * o.h, w.s ?? 0.75, !!w.lit, w.shutters);
    if (!o.chimney) return null;
    const [cx, cz] = o.chimney,
      top = ridge + 0.75,
      base = o.h * 0.6;
    for (let h = base; h < top; h += 0.24) {
      const t = 0.24 * (this.R() - 0.5);
      block(m, f.at(cx * hw, h + 0.12, cz * hd), [0.32 + 0.03 * this.R(), 0.125, 0.3 + 0.03 * this.R()], tone(this.pick(["#8f8a84", "#a39b8e", "#77747a"].map(hex)), 0.85 + 0.3 * this.R()), norm(along(f.x, f.z, t * 0.2)), up);
    }
    block(m, f.at(cx * hw, top + 0.05, cz * hd), [0.4, 0.06, 0.38], hex("#6f6c6a"), f.x, up);
    return f.at(cx * hw, top + 0.15, cz * hd);
  }
  /** Smoke from a chimney, bent over by the wind: pale discs, added to what is behind. */
  smoke(p: V3, L: number, eye: V3, k = 0.16) {
    for (let i = 0; i < 26; i++) {
      const t = (i + this.R()) / 26,
        c = add(along(p, this.wind, L * t ** 1.25), [0.4 * t * L * 0.12 * Math.sin(t * 9), 0.2 + L * 0.2 * Math.sqrt(t) + 0.3 * Math.sin(t * 11 + i), 0.3 * Math.sin(i * 2.3)]),
        r = 0.22 + L * 0.13 * t,
        n = norm(sub(eye, c)),
        a = norm(cross(UP, n)),
        b = cross(n, a),
        q = k * (1 - t) ** 1.2 * smooth(0, 0.05, t),
        o = this.air.v(c, [q, q, q], n);
      let last = -1;
      for (let j = 0; j <= 12; j++) {
        const w = r * (0.8 + 0.4 * vnoise(j * 0.9 + i * 3, i, 9)),
          e = this.air.v(along(c, a, Math.cos((j / 12) * TAU) * w, b, Math.sin((j / 12) * TAU) * w), [0, 0, 0], n);
        if (last >= 0) this.air.tri(o, last, e);
        last = e;
      }
    }
  }
  /** Cloth held along a line at its top, blowing: `L` its length, `lift` 0 hanging to 1 straight out. */
  sheet(a: V3, b: V3, L: number, col: V3, lift: number, o: { taper?: number; stripe?: V3; nx?: number; ny?: number } = {}) {
    const nx = o.nx ?? 5,
      ny = o.ny ?? 7,
      ph = this.R() * 9,
      along0 = norm(sub(b, a)),
      rows: number[][] = [],
      down = norm(along(mul(UP, -(1 - lift)), this.wind, lift + 0.15)),
      n = norm(cross(along0, down)),
      face = n[2] < 0 ? mul(n, -1) : n;
    for (let j = 0; j <= ny; j++) {
      const t = j / ny,
        row: number[] = [];
      for (let i = 0; i <= nx; i++) {
        const u = i / nx,
          w = lerp(1, o.taper ?? 1, t),
          p = mix(a, b, 0.5 + (u - 0.5) * w),
          rip = 0.11 * L * t * Math.sin(t * 7 + u * 2.2 + ph) * (0.4 + lift),
          q = add(along(along(p, down, L * t), n, rip), [0, -0.12 * L * t * t * lift, 0]),
          c = o.stripe && (i + 0.5) / nx > 0.34 && (i + 0.5) / nx < 0.7 ? o.stripe : col;
        row.push(this.cloth.v(q, tone(c, 0.92 + 0.14 * Math.cos(t * 7 + u * 2.2 + ph)), norm(along(face, down, -0.5 * Math.cos(t * 7 + u * 2.2 + ph) * (0.4 + lift))), 1, 1));
      }
      if (j) for (let i = 0; i < nx; i++) this.cloth.quad(rows[j - 1][i], rows[j - 1][i + 1], row[i + 1], row[i]);
      rows.push(row);
    }
  }
  washing(a: V3, b: V3, sag: number, cols: string[], lift = 0.5) {
    const p = this.rope(a, b, sag, 0.012, 24),
      n = cols.length;
    cols.forEach((c, i) => {
      const u = (i + 0.2 + 0.2 * this.R()) / n,
        w = Math.min(0.72 / n, 0.09) * (0.8 + 0.4 * this.R()) * 24,
        k = Math.min(23, Math.round(u * 24)),
        q = p[k],
        d = norm(sub(p[k + 1], p[k]));
      this.sheet(q, along(q, d, Math.max(0.35, (w * Math.hypot(...sub(b, a))) / 24)), 0.6 + 0.7 * this.R(), hex(c), lift * (0.8 + 0.4 * this.R()));
    });
  }
  /** A pennant: a long tongue of cloth from a pole's top. */
  pennant(p: V3, L: number, w: number, c: string) {
    this.sheet(add(p, [0, w / 2, 0]), add(p, [0, -w / 2, 0]), L, hex(c), 0.93, { taper: 0.12, nx: 2, ny: 16 });
  }
  /** A net hung along a line, with corks. */
  net(a: V3, b: V3, drop: number, c = "#a08a58", cell = 0.24, corks = "#d8642c") {
    const L = Math.hypot(...sub(b, a)),
      nx = Math.round(L / cell),
      ny = Math.round(drop / cell),
      col = hex(c),
      side = norm(cross(norm(sub(b, a)), UP)),
      ph = this.R() * 9,
      P = (i: number, j: number): V3 => {
        const u = i / nx,
          t = j / ny,
          top = add(mix(a, b, u), [0, -0.5 * u * (1 - u), 0]);
        return along(along(top, UP, -drop * t * (0.85 + 0.25 * Math.sin(u * 9 + ph))), side, 0.16 * Math.sin(u * 14 + ph) * t + 0.25 * t * t, this.wind, 0.3 * t);
      };
    // cords running down each way, whole from edge to edge
    for (const way of [1, -1])
      for (let i0 = -ny; i0 <= nx + ny; i0 += 2) {
        const p: V3[] = [];
        for (let j = 0; j <= ny; j++) if (i0 + way * j >= 0 && i0 + way * j <= nx) p.push(P(i0 + way * j, j));
        if (p.length > 1) tube(this.wood, { p, r: p.map(() => 0.011), w: p.map(() => 0) }, 4, () => tone(col, 0.85 + 0.3 * this.R()));
      }
    for (let i = 0; i < nx; i++) tube(this.wood, { p: [P(i, 0), P(i + 1, 0)], r: [0.018, 0.018], w: [0, 0] }, 4, () => ROPE);
    for (let i = 0; i <= nx; i += 3) ball(this.wood, P(i, 0), [0.07, 0.05, 0.07], tone(hex(corks), 0.85 + 0.3 * this.R()), 7);
  }
  fish(p: V3, d: V3, L: number, c = hex("#a9b8c0"), side: V3 = Math.abs(d[1]) > 0.8 ? [1, 0, 0] : UP) {
    const s = norm(cross(d, side)),
      n = cross(s, d),
      k = tone(c, 0.8 + 0.35 * this.R()),
      belly = hex("#e6e4da"),
      ring = [[0, 0.01, 0.01], [0.1, 0.075, 0.045], [0.3, 0.115, 0.06], [0.55, 0.085, 0.045], [0.78, 0.035, 0.02], [0.84, 0.03, 0.012]].map(([t, h, w]) => Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * TAU,
          o = along(mul(s, Math.cos(a) * h), n, Math.sin(a) * w);
        return this.wood.v(along(add(p, mul(o, L)), d, t * L), mix(belly, k, smooth(-0.5, 0.4, Math.cos(a))), norm(along(mul(s, Math.cos(a) / h), n, Math.sin(a) / w)));
      }));
    for (let i = 1; i < ring.length; i++) for (let j = 0; j < 8; j++) this.wood.quad(ring[i - 1][j], ring[i - 1][(j + 1) % 8], ring[i][(j + 1) % 8], ring[i][j]);
    for (const f of [1, -1]) {
      const t = [[0.8, 0], [1, 0.13], [0.94, 0], [1, -0.13]].map(([a, b]) => this.wood.v(along(along(along(p, d, a * L), s, b * L), n, f * 0.003), tone(k, 0.8), mul(n, f)));
      this.wood.quad(t[0], t[1], t[2], t[3]);
    }
  }
  /** Poles with fish hung to dry. */
  rack(at: V3, turn: number, L: number, H = 1.7, rows = 3) {
    const f = frame(at, turn);
    for (const x of [-1, 0, 1]) for (const z of [-1, 1]) this.pole(f.at((x * L) / 2, -0.1, z * 0.55), f.at((x * L) / 2, H + 0.12, -z * 0.06), 0.04);
    for (let j = 0; j < rows; j++) {
      const h = H * (1 - j * 0.3),
        z = 0.55 * (1 - h / H) * (j % 2 ? 1 : -1);
      this.pole(f.at(-L / 2 - 0.15, h, z), f.at(L / 2 + 0.15, h, z), 0.024);
      for (let x = -L / 2 + 0.12; x < L / 2; x += 0.13 + 0.04 * this.R()) this.fish(f.at(x, h - 0.02, z), norm(along([0, -1, 0], this.wind, 0.1 + 0.12 * this.R())), 0.34 + 0.12 * this.R(), this.R() < 0.3 ? hex("#c8a27a") : hex("#aebac0"));
    }
  }
  barrel(p: V3, r = 0.32, h = 0.85, c?: V3) {
    const k = c ?? this.old(0.95);
    tube(this.wood, { p: [0, 0.12, 0.14, 0.5, 0.86, 0.88, 1].map((t) => add(p, [0, t * h, 0]) as V3), r: [0.84, 0.94, 0.95, 1.04, 0.95, 0.94, 0.84].map((q) => q * r), w: [0, 0, 0, 0, 0, 0, 0] }, 14, (i, s) => (i === 1 || i === 5 ? hex("#4f4a48") : tone(k, 0.86 + 0.24 * ((s * 7) % 3) * 0.5)), { capColour: tone(k, 0.8) });
  }
  crate(p: V3, turn: number, s: V3, fish = 0) {
    const f = frame(p, turn);
    for (let j = 0; j < 3; j++) {
      const h = (j + 0.5) * (s[1] / 3);
      for (const e of [-1, 1]) {
        block(this.wood, f.at(0, h, (e * s[2]) / 2), [s[0] / 2, (s[1] / 3) * 0.42, 0.018], this.old(1.05), f.x);
        block(this.wood, f.at((e * s[0]) / 2, h, 0), [0.018, (s[1] / 3) * 0.42, s[2] / 2], this.old(1.05), f.x);
      }
    }
    block(this.wood, f.at(0, 0.04, 0), [s[0] / 2, 0.02, s[2] / 2], this.old(0.6), f.x);
    for (let i = 0; i < fish; i++) this.fish(f.at((((i % 7) + 0.5) / 7 - 0.5) * s[0] * 0.86, s[1] * (0.86 + 0.1 * Math.floor(i / 7)), (i % 2 ? 0.2 : -0.2) + 0.05 * (this.R() - 0.5)), f.dir(0.3 * (this.R() - 0.5), 0.03, i % 2 ? -1 : 1), 0.42);
  }
  basket(p: V3, r = 0.3, fish = 14) {
    const n = 11,
      h = Array.from({ length: n }, (_, i) => (i / (n - 1)) * 0.42);
    tube(this.wood, { p: h.map((y) => add(p, [0, y, 0]) as V3), r: h.map((y, i) => r * (0.72 + 0.34 * Math.sin((y / 0.42) * 1.5)) * (i > 8 ? 1.05 : 1)), w: h.map(() => 0) }, 26, (i, k) => tone(hex("#a88250"), i > 8 ? 0.7 : 0.72 + 0.4 * ((i + (k >> 1)) % 2)), { capColour: hex("#54422e") });
    const t0 = this.R() * TAU;
    for (let i = 0; i < fish; i++) {
      const a = t0 + 0.5 * (this.R() - 0.5) + (i % 3 === 2 ? 1.1 : 0),
        q = ((i % 7) / 6 - 0.5) * 1.5 * r,
        d: V3 = norm([Math.cos(a), 0.06 * (this.R() - 0.5), Math.sin(a)]);
      this.fish(add(p, [-d[2] * q - d[0] * 0.2, 0.42 + 0.035 * Math.floor(i / 5), d[0] * q - d[2] * 0.2]), d, 0.4);
    }
  }
  coil(p: V3, r = 0.3, n = 4) {
    for (let i = 0; i < n * 2; i++) {
      const q = r * (1 - 0.19 * (i % n)) * (i < n ? 1 : 0.96),
        ox = 0.03 * (this.R() - 0.5),
        c = Array.from({ length: 25 }, (_, k) => add(p, [ox + Math.cos((k / 24) * TAU) * q, 0.04 + (i < n ? 0 : 0.06) + 0.012 * Math.sin(k * 0.8 + i), Math.sin((k / 24) * TAU) * q]) as V3);
      tube(this.wood, { p: c, r: c.map(() => 0.034), w: c.map(() => 0) }, 5, () => tone(ROPE, 0.85 + 0.2 * (i % 2)));
    }
  }
  buoys(p: V3, n: number, cs = ["#c4502e", "#ddd5c0", "#4a7a80", "#c0a070"]) {
    for (let i = 0; i < n; i++) ball(this.wood, add(p, [0.16 * (this.R() - 0.5), -0.2 * i, 0.12 * (this.R() - 0.5)]), [0.095, 0.12, 0.095], tone(hex(this.pick(cs)), 0.9 + 0.2 * this.R()), 9);
  }
  lantern(p: V3, k = 1) {
    ball(this.lit, p, [0.09 * k, 0.12 * k, 0.09 * k], hex("#d89a4a"), 8);
    for (const h of [-0.15, 0.15]) block(this.wood, add(p, [0, h * k, 0]), [0.1 * k, 0.02 * k, 0.1 * k], hex("#3c3a3a"));
  }

  oar(a: V3, b: V3) {
    this.pole(a, b, 0.032, tone(SILVER[5], 1.05));
    const d = norm(sub(b, a)),
      s = norm(cross(d, Math.abs(d[1]) > 0.9 ? [0, 0, 1] : UP));
    block(this.wood, along(b, d, -0.34), [0.1, 0.4, 0.014], hex("#c8532e"), s, d);
  }
  /** A light on a rock: a white tower with two red bands, a gallery and its lamp. */
  light(p: V3, H: number) {
    const r = H * 0.14,
      n = 24;
    tube(this.wood, { p: Array.from({ length: n + 1 }, (_, i) => add(p, [0, (i / n) * H, 0]) as V3), r: Array.from({ length: n + 1 }, (_, i) => r * (1 - 0.42 * (i / n) ** 0.8)), w: Array(n + 1).fill(0) }, 18, (i) => ((i > 6 && i < 11) || (i > 15 && i < 20) ? hex("#b8432c") : hex("#ece6d6")));
    tube(this.wood, { p: [add(p, [0, H, 0]), add(p, [0, H + 0.4, 0])], r: [r * 0.95, r * 0.95], w: [0, 0] }, 18, () => hex("#4c4a4a"), { capStart: true });
    tube(this.lit, { p: [add(p, [0, H + 0.4, 0]), add(p, [0, H * 1.16, 0])], r: [r * 0.5, r * 0.5], w: [0, 0] }, 12, () => hex("#ffdf9a"));
    tube(this.wood, { p: [add(p, [0, H * 1.16, 0]), add(p, [0, H * 1.27, 0])], r: [r * 0.66, 0.01], w: [0, 0] }, 14, () => hex("#b8432c"), { capStart: true });
  }

  /** A boat. Its bow points along +x of its frame. Returns the frame, on the water line. */
  boat(o: { at: V3; turn: number; L: number; hull: string; stripe?: string; sail?: string; sail2?: string; set?: number; roll?: number; mast?: number; detail?: number; nets?: boolean; emblem?: string }) {
    const f = frame(o.at, o.turn, 0),
      m = this.wood,
      H = o.L / 2,
      B = o.L * 0.17,
      roll = (o.roll ?? 0) * deg,
      at = (x: number, h: number, z: number) => f.at(x, h * Math.cos(roll) - z * Math.sin(roll) + 0.02 * x, z * Math.cos(roll) + h * Math.sin(roll)),
      W = (t: number) => B * Math.max(0.02, 1 - Math.abs(t) ** 2.6) ** 0.72,
      top = (t: number) => o.L * (0.085 + 0.075 * t * t + (t > 0 ? 0.05 * t ** 3 : 0)),
      strakes = 7,
      N = (o.detail ?? 2) > 1 ? 26 : 14,
      hull = hex(o.hull),
      stripe = hex(o.stripe ?? "#e8dfc8");
    for (let s = 0; s < strakes; s++) for (const z of [-1, 1]) for (const inn of [0, 1]) {
      let last: number[] | null = null;
      for (let i = 0; i <= N; i++) {
        const t = -1 + (2 * i) / N,
          q = (u: number, d: number): V3 => {
            const a = (u * Math.PI) / 2;
            return at(t * H * (0.9 + 0.1 * u), -o.L * 0.05 + (top(t) + o.L * 0.05) * (1 - Math.cos(a)) ** 0.75, z * (W(t) * Math.sin(a) ** 0.8 + d));
          },
          n = norm(f.dir(t * 0.4, inn ? 0.5 : 0.1 - 0.4 * (1 - s / strakes), z * (inn ? -1 : 1))),
          wear = vnoise(t * 6 + o.L, s * 1.3 + z, 8),
          c = inn ? tone(SILVER[5], 0.8 + 0.1 * (s % 2)) : tone(mix(s === strakes - 1 ? stripe : hull, SILVER[1], 0.55 * smooth(0.55, 0.75, wear)), 0.86 + 0.12 * (s % 2)),
          row = [m.v(q(s / strakes, inn ? -0.035 : 0), tone(c, 0.82), n), m.v(q((s + 1) / strakes, inn ? -0.035 : 0.022), c, n)];
        if (last) m.quad(last[0], row[0], row[1], last[1]);
        last = row;
      }
    }
    for (const z of [-1, 1]) {
      const p = Array.from({ length: 17 }, (_, i) => at((-1 + i / 8) * H, top(-1 + i / 8) + 0.02, z * W(-1 + i / 8)));
      tube(m, { p, r: p.map(() => 0.045), w: p.map(() => 0) }, 5, () => tone(SILVER[5], 0.9));
    }
    this.pole(at(H * 0.9, -o.L * 0.04, 0), at(H * 1.05, top(1) + 0.35, 0), 0.07, tone(SILVER[5], 0.8));
    this.pole(at(-H * 0.9, -o.L * 0.04, 0), at(-H * 1.03, top(-1) + 0.2, 0), 0.07, tone(SILVER[5], 0.8));
    for (const t of [-0.62, -0.28, 0.12, 0.5]) block(m, at(t * H, top(t) * 0.72, 0), [0.14, 0.025, W(t) * 0.94], this.old(), f.x);
    // (A floor, so that no sea shows inside.)
    for (let i = -6; i < 6; i++) block(m, at(((i + 0.5) / 7) * H, top(0) * 0.22, 0), [H / 14, 0.02, W((i + 0.5) / 7) * 0.72], this.old(0.6), f.x);
    if (o.nets) for (let i = 0; i < 26; i++) ball(m, at((-0.45 + 0.28 * this.R()) * H, top(0) * (0.5 + 0.35 * this.R()), (this.R() - 0.5) * B * 1.1), [0.24, 0.13, 0.22], tone(this.pick(["#8f7b4c", "#4c7a78", "#a08a58", "#c8582c"].map(hex)), 0.7 + 0.4 * this.R()), 6);
    if (o.sail) {
      const T = o.mast ?? o.L * 1.02,
        mx = 0.16 * H,
        foot = at(mx, 0.05, 0),
        head = at(mx - 0.25, T, 0),
        w = o.L * 0.36,
        lo = o.L * 0.24,
        c1 = hex(o.sail),
        c2 = hex(o.sail2 ?? o.sail),
        g = o.emblem ? 170 : 16,
        rows: number[][] = [],
        /** Across the boat, u from -1 to 1; up it, t from 0 to 1; belly forward. */
        P = (u: number, t: number): V3 => {
          const half = w * lerp(1.12, 0.8, t),
            z = u * half + 0.12 * w * (1 - t),
            h = lerp(lo, T * 0.97, t) + 0.16 * w * u * t + 0.1 * o.L * u * u * (1 - t) * 0.35,
            b = 0.34 * w * Math.max(0, 1 - u * u) ** 0.8 * Math.max(0, Math.sin(Math.PI * (0.12 + 0.8 * t))) ** 0.8;
          return at(mx + 0.18 + b * (o.set ?? 1), h, z);
        };
      this.pole(foot, head, 0.085, tone(SILVER[5], 0.95), 8);
      for (let j = 0; j <= g; j++) {
        const row: number[] = [];
        for (let i = 0; i <= g; i++) {
          const u = (i / g) * 2 - 1,
            t = j / g,
            e = 0.02,
            n = norm(cross(sub(P(u + e, t), P(u - e, t)), sub(P(u, t + e), P(u, t - e)))),
            band = Math.floor(t * 5.001);
          let c = tone(mix(band % 2 ? c2 : c1, hex("#efe3c4"), 0.25 * smooth(0.6, 0.8, vnoise(u * 3 + o.L, t * 4, 12))), 0.9 + 0.16 * vnoise(u * 9, t * 2, 13) - (o.emblem ? (Math.abs(((i / g) * 6 + 0.5) % 1 - 0.5) < 0.03 ? 0.1 : 0) : i % 4 === 0 ? 0.07 : 0));
          if (o.emblem) {
            // nested ribs over a line of sea
            const ex = u * w,
              ey = (t - 0.42) * (T * 0.97 - lo),
              r = Math.hypot(ex, ey * 0.86) / (w * 0.62),
              soft = (d: number, half: number) => smooth(half + 0.012, half - 0.012, d),
              ring = ey > 0 ? Math.max(...[1, 0.72, 0.45].map((q) => soft(Math.abs(r - q), 0.055 * (0.5 + 0.5 * smooth(0, 0.5, ey / w))))) * smooth(0.055, 0.08, Math.abs(ex) / w + (ey > 0.3 * w ? 0 : 1)) : soft(Math.abs(ey / w + 0.12 + 0.03 * Math.sin((ex / w) * 14)), 0.035) * smooth(0.73, 0.71, Math.abs(ex) / w);
            c = mix(c, hex(o.emblem), ring * (0.9 - 0.4 * smooth(0.5, 0.75, vnoise(u * 14, t * 14, 14))));
          }
          row.push(this.cloth.v(P(u, t), c, n[0] * f.x[0] + n[2] * f.x[2] < 0 ? mul(n, -1) : n, 1, 1));
        }
        if (j) for (let i = 0; i < g; i++) this.cloth.quad(rows[j - 1][i], rows[j - 1][i + 1], row[i + 1], row[i]);
        rows.push(row);
      }
      this.pole(P(-1.06, 1.01), P(1.06, 1.01), 0.06, tone(SILVER[5], 0.9));
      this.rope(P(-1, 0), at(-0.55 * H, top(0.5), -W(0.55)), 0.1);
      this.rope(P(1, 0), at(-0.55 * H, top(0.5), W(0.55)), 0.1);
      this.rope(head, at(H, top(1), 0), 0, 0.016);
      this.rope(head, at(-H * 0.95, top(1), 0), 0, 0.016);
      this.pennant(add(head, [0, 0.35, 0]), o.L * 0.36, 0.3, o.stripe ?? "#d8542c");
    }
    return { ...f, on: at, top };
  }
  /** Broken water: a boat's bow wave and wake. Its bow, the way it goes, how far back, half its beam. */
  foam(p: V3, d: V3, L: number, w: number, k = 1) {
    const s = cross(UP, d);
    for (let i = 0; i < 700 * k; i++) {
      const t = this.R() ** 1.5,
        e = this.R() < 0.5 ? -1 : 1,
        side = w * (1.06 * Math.min(1, t * 5) ** 0.6 + 1.1 * t) * (1 + 0.16 * this.R()) - 0.5 * w * t * this.R() ** 2,
        q = along(along(p, d, -L * t), s, e * side),
        lift = 0.34 * w * Math.exp(-t * 14) * this.R(),
        r = (0.05 + 0.16 * this.R()) * (1 - 0.6 * t),
        a = this.R() * TAU,
        c = tone(hex("#f4f8f6"), 0.9 + 0.1 * this.R()),
        v = [0, 2.1, 4.2].map((b) => this.wood.v([q[0] + Math.cos(a + b) * r * 1.6, 0.04 + lift + 0.03 * this.R(), q[2] + Math.sin(a + b) * r * 0.8], c, UP));
      this.wood.tri(v[0], v[1], v[2]);
    }
  }
}

/** A gull on the wing, nose along d. `beat` -1 wings down to 1 up; `bank` turns it over. */
export function gull(m: Mesh, p: V3, d: V3, span: number, beat: number, bank = 0) {
  const f = norm(d),
    s0 = norm(cross(UP, f)),
    u0 = cross(f, s0),
    s = norm(along(mul(s0, Math.cos(bank)), u0, Math.sin(bank))),
    u = cross(f, s),
    k = span / 1.3,
    at = (x: number, y: number, z: number) => along(along(p, f, x * k), u, y * k, s, z * k),
    white = hex("#f8f8f4"),
    grey = hex("#a9b4bc"),
    black = hex("#2c2e33");
  tube(m, { p: [0.27, 0.22, 0.12, 0, -0.14, -0.26].map((x) => at(x, x > 0.15 ? 0.015 : 0, 0)), r: [0.012, 0.045, 0.062, 0.075, 0.05, 0.012].map((q) => q * k), w: [0, 0, 0, 0, 0, 0] }, 7, () => white);
  tube(m, { p: [at(0.27, 0.01, 0), at(0.335, -0.004, 0)], r: [0.013 * k, 0.003], w: [0, 0] }, 4, () => hex("#e0a030"));
  const tail = [at(-0.2, 0.01, 0.03), at(-0.2, 0.01, -0.03), at(-0.37, 0, -0.08), at(-0.37, 0, 0.08)].map((q) => m.v(q, white, u));
  m.quad(tail[0], tail[1], tail[2], tail[3]);
  for (const e of [-1, 1]) {
    const a1 = 0.55 * beat + 0.12,
      a2 = 0.05 * beat - 0.22 * (1 - Math.abs(beat)) + 0.3 * beat,
      z1 = 0.05 + 0.24 * Math.cos(a1),
      y1 = 0.03 + 0.24 * Math.sin(a1),
      z2 = z1 + 0.36 * Math.cos(a2),
      y2 = y1 + 0.36 * Math.sin(a2),
      line = [[0.09, -0.07, 0.03, 0.05], [0.13, -0.04, y1, z1], [0.06, -0.05, lerp(y1, y2, 0.55), lerp(z1, z2, 0.55)], [-0.09, -0.11, y2, z2]];
    let last: number[] | null = null;
    line.forEach(([a, b, yy, zz], i) => {
      const c = i === 3 ? black : i === 2 ? mix(grey, black, 0.25) : grey,
        row = [m.v(at(a, yy, e * zz), i === 3 ? black : mix(c, white, 0.35), u), m.v(at(b, yy - 0.004, e * zz), i === 3 ? black : white, u)];
      if (last) m.quad(last[0], row[0], row[1], last[1]);
      last = row;
    });
  }
}
/** A gull at rest on something, facing `turn`. */
export function perched(m: Mesh, p: V3, turn: number, k = 1) {
  const f = frame(p, turn),
    q = (x: number, y: number, r: number): [number, number, number, number] => [...f.at(0, y * k, x * k), r * k] as [number, number, number, number];
  loft(m, [q(-0.24, 0.2, 0.012), q(-0.12, 0.2, 0.05), q(0.02, 0.2, 0.085), q(0.12, 0.25, 0.07), q(0.17, 0.33, 0.05), q(0.2, 0.39, 0.055), q(0.25, 0.4, 0.03)], (s, _k, up) => (s < 0.62 && up > 0.0 ? (s < 0.14 ? hex("#2c2e33") : hex("#a9b4bc")) : hex("#f6f6f0")), 9);
  tube(m, { p: [f.at(0, 0.395 * k, 0.26 * k), f.at(0, 0.38 * k, 0.34 * k)], r: [0.016 * k, 0.004], w: [0, 0] }, 5, () => hex("#e0a030"));
  for (const e of [-0.03, 0.03]) tube(m, { p: [f.at(e * k, 0, 0.03 * k), f.at(e * k, 0.14 * k, 0.03 * k)], r: [0.008 * k, 0.008 * k], w: [0, 0] }, 4, () => hex("#d8a24a"));
}
/** A dolphin in the air, `L` long, going `turn`; `t` 0 coming out to 1 going in. */
export function dolphin(m: Mesh, at: V3, turn: number, L: number, t: number) {
  const f = frame(at, turn),
    a = lerp(0.75, -0.75, t),
    W = (x: number, y: number, z = 0): V3 => {
      const yy = y - 0.42 * x * x;
      return f.at(z * L, (yy * Math.cos(a) + x * Math.sin(a)) * L, (x * Math.cos(a) - yy * Math.sin(a)) * L);
    },
    q = (x: number, y: number, r: number): [number, number, number, number] => [...W(x, y), r * L] as [number, number, number, number],
    top = hex("#4a5e70"),
    low = hex("#dfe3de");
  loft(m, [q(-0.47, 0, 0.012), q(-0.36, 0, 0.03), q(-0.18, 0, 0.075), q(0.05, 0, 0.1), q(0.24, 0, 0.085), q(0.36, 0, 0.06), q(0.41, -0.012, 0.026), q(0.49, -0.018, 0.012)], (_s, _k, up) => mix(low, top, smooth(-0.045 * L, 0.0, up)), 14);
  const fin = (p: V3[], n: V3) => {
    const v = p.map((x) => m.v(x, top, n));
    for (let i = 1; i < v.length - 1; i++) m.tri(v[0], v[i], v[i + 1]);
    const w = p.map((x) => m.v(along(x, n, -0.004), top, mul(n, -1)));
    for (let i = 1; i < w.length - 1; i++) m.tri(w[0], w[i], w[i + 1]);
  };
  fin([W(0.06, 0.09), W(-0.04, 0.16), W(-0.11, 0.2), W(-0.09, 0.13), W(-0.07, 0.085)], f.x);
  for (const e of [-1, 1]) {
    fin([W(-0.44, 0.005), W(-0.5, 0.005, e * 0.08), W(-0.57, 0.005, e * 0.14), W(-0.53, 0.005, e * 0.05), W(-0.5, 0.005, 0)], f.dir(0, 1, 0));
    fin([W(0.2, -0.05, e * 0.07), W(0.12, -0.12, e * 0.13), W(0.04, -0.16, e * 0.16), W(0.1, -0.07, e * 0.08)], f.dir(e * 0.6, 0.6, 0));
  }
}
/** Drops thrown up from the water about p. */
export function splash(m: Mesh, p: V3, r: number, h: number, n: number, R: () => number, go: V3 = [0, 0, 0]) {
  for (let i = 0; i < n; i++) {
    const a = R() * TAU,
      q = r * Math.sqrt(R()),
      y = h * R() ** 1.8 * (1 - 0.6 * (q / r));
    ball(m, add(p, [Math.cos(a) * q + go[0] * y, y, Math.sin(a) * q + go[2] * y]), r * (0.012 + 0.05 * R() ** 3), hex("#f6fbfb"), 5);
  }
}
/** One of the living giants, leaping: about `L` long, seen from its side, rising toward `turn`. */
export function giant(at: V3, turn: number, L: number): MeshData[] {
  const m = new Mesh("solid", true),
    f = frame(at, turn),
    q = (x: number, y: number) => f.at(x * L, y * L, 0),
    P = (x: number, y: number, r: number): [number, number, number, number] => [...q(x, y), r * L] as [number, number, number, number],
    top = hex("#22344a"),
    under = hex("#e4e4da");
  loft(m, [P(-0.3, -0.16, 0.1), P(-0.16, 0.06, 0.125), P(0.0, 0.25, 0.135), P(0.17, 0.4, 0.125), P(0.32, 0.5, 0.1), P(0.44, 0.55, 0.07), P(0.52, 0.56, 0.03)], (s, k, up) => tone(mix(under, top, smooth(-0.045 * L, 0.02 * L, up)), s > 0.45 && up < 0 && k % 2 ? 0.72 : 1), 44);
  for (const e of [-1, 1]) {
    // a flipper, long as a wing
    const a = add(q(0.12, 0.33), mul(f.z, e * 0.09 * L)),
      b = add(q(e > 0 ? -0.02 : 0.08, e > 0 ? 0.13 : 0.3), mul(f.z, e * 0.36 * L));
    tube(m, { p: [a, mix(a, b, 0.5), b], r: [0.04 * L, 0.034 * L, 0.002], w: [0, 0, 0] }, 7, () => mix(top, under, 0.3));
  }
  const R = rng(4),
    spray = new Mesh("solid", true);
  for (let i = 0; i < 3800; i++) {
    const a = R() * TAU,
      r = L * (0.1 + 0.32 * R() ** 1.5),
      h = L * 0.24 * R() ** 2 * (1 - (r / L - 0.1) * 1.4),
      c = add(f.at(-0.18 * L, 0, 0), [Math.cos(a) * r, Math.max(0, h) + 0.2, Math.sin(a) * r * 0.5]);
    ball(spray, c, L * (0.0012 + 0.0075 * R() ** 4), hex("#ffffff"), 5);
  }
  for (let i = 0; i < 500; i++) {
    const t = R(),
      c = q(lerp(-0.2, 0.42, t), lerp(-0.04, 0.42, t) - 0.12 * R());
    ball(spray, add(c, mul(f.z, (R() - 0.5) * 0.2 * L)), L * (0.001 + 0.003 * R()), hex("#ffffff"), 5);
  }
  return [m.done(), spray.done()];
}

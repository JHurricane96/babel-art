// What people have built here: a house in a tree, a rope bridge, a jetty, lanterns.
import { Buf, type Rnd, type V3, TAU, add, along, ball, box, clamp, col, cross, curve, jit, lathe, leaf, lerp, mix, mul, norm, pick, pipe, ramp, rng, smooth, sub, vnoise, yaw } from "./kit";
import type { MeshData } from "../../../models/types";
import { lantern } from "./folk";

const WOOD = ["#8a6640", "#a37c4e", "#75553a", "#b08c5c", "#6a5040"].map(col),
  ROPE = col("#c9ad78"),
  LIT = col("#ffb54a");
export class Works {
  wood = new Buf();
  glow = new Buf("emissive");
  leafy = new Buf("foliage");
  extra: MeshData[] = [];
  /** Where the lanterns burn, and how big they are. */
  lights: [V3, number][] = [];
  r: Rnd;
  constructor(seed: number) {
    this.r = rng(seed);
  }
  done() {
    return [this.wood.done(), this.glow.done(), this.leafy.done(), ...this.extra];
  }
  beam(a: V3, b: V3, r: number, c = pick(this.r, WOOD), sides = 6) {
    pipe(this.wood, [a, mix(a, b, 0.5), b], [r, r * 0.95, r], sides, () => c, { cap: mul(c, 1.15) });
  }
  plank(c: V3, h: V3, a: number, tone = 1) {
    const [ax] = yaw(a);
    box(this.wood, c, h, mul(pick(this.r, WOOD), tone * (0.9 + 0.2 * this.r())), ax);
  }
  rope(a: V3, b: V3, sag: number, r = 0.018, n = 12): V3[] {
    const ps = Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n,
        p = mix(a, b, t);
      return [p[0], p[1] - sag * 4 * t * (1 - t), p[2]] as V3;
    });
    pipe(this.wood, ps, ps.map(() => r), 5, () => ROPE);
    return ps;
  }
  lantern(p: V3, s = 1, c = "#ffb347") {
    this.extra.push(...lantern(p, s, c));
    this.lights.push([add(p, [0, -0.24 * s, 0]), s]);
  }
  /** Lanterns on a line. */
  string(a: V3, b: V3, sag: number, n: number, s = 0.8, cs = ["#ffb347", "#ff9a4a", "#ffd27a"]) {
    const ps = this.rope(a, b, sag, 0.012, n * 2);
    for (let i = 1; i < ps.length - 1; i += 2) this.lantern(ps[i], s * (0.85 + 0.3 * this.r()), pick(this.r, cs));
  }
  /** Washing on a line. */
  washing(a: V3, b: V3, sag: number, cs: string[]) {
    const ps = this.rope(a, b, sag, 0.01, 24),
      d = norm(sub(b, a)),
      n = norm(cross(d, [0, 1, 0]));
    cs.forEach((h, i) => {
      const t = (i + 0.6) / (cs.length + 0.2),
        w = (0.3 + 0.18 * this.r()) * 0.5,
        H = 0.42 + 0.35 * this.r(),
        q = ps[Math.round(t * 24)],
        c = col(h),
        rows: number[][] = [];
      for (let j = 0; j <= 4; j++) {
        const row: number[] = [];
        for (let k = 0; k <= 4; k++) {
          const u = (k / 4 - 0.5) * 2;
          row.push(this.leafy.v(along([q[0], q[1] - (j / 4) * H, q[2]], d, u * w * (1 + 0.06 * j), n, 0.05 * j * Math.sin(k * 1.5 + i)), mul(c, 0.92 + 0.08 * Math.cos(k * 1.5 + i)), n, 1));
        }
        if (j) for (let k = 0; k < 4; k++) this.leafy.quad(rows[j - 1][k], rows[j - 1][k + 1], row[k + 1], row[k]);
        rows.push(row);
      }
    });
  }
  /** A round roof of shingles. */
  roof(c: V3, R: number, H: number, cs: V3[], o: { bend?: number; moss?: number; tip?: V3 } = {}) {
    const rows = Math.max(6, Math.round(H / 0.2)),
      tip = o.tip ?? [0, 0, 0],
      at = (t: number, a: number): V3 => {
        const r = R * (1 - t) * (1 - (o.bend ?? 0.22) * Math.sin(Math.PI * t));
        return [c[0] + Math.cos(a) * r + tip[0] * t * t, c[1] + H * t, c[2] + Math.sin(a) * r + tip[2] * t * t];
      };
    for (let j = 0; j < rows; j++) {
      const t = j / rows,
        t1 = Math.min(1, (j + 1.45) / rows),
        n = Math.max(6, Math.round((TAU * R * (1 - t)) / 0.24));
      for (let i = 0; i < n; i++) {
        const a0 = ((i + (j % 2) * 0.5) / n) * TAU,
          a1 = a0 + (TAU / n) * 0.94,
          am = (a0 + a1) / 2,
          out: V3 = norm([Math.cos(am) * H, R, Math.sin(am) * H]),
          lift = 0.03 + 0.03 * this.r(),
          A = along(at(t - 0.02 * this.r(), a0), out, lift),
          B = along(at(t - 0.02 * this.r(), a1), out, lift),
          C = at(t1, a1),
          D = at(t1, a0),
          m = smooth(0.5, 0.72, vnoise(am * 2.3 + c[0], t * 5, 4)) * (o.moss ?? 0.5),
          k = mix(mul(pick(this.r, cs), 0.88 + 0.24 * this.r()), col("#7f9238"), m);
        const v = [A, B, C, D].map((p, q) => this.wood.v(p, mul(k, q < 2 ? 1.08 : 0.8), out));
        this.wood.quad(v[0], v[1], v[2], v[3]);
        const lip = along(A, out, -0.05),
          lip2 = along(B, out, -0.05);
        this.wood.face([A, B, lip2, lip], mul(k, 0.55));
      }
    }
    // under the eaves
    lathe(this.wood, c, [[R * 0.98, 0.0], [R * 0.6, 0.05], [0, 0.1]], 20, () => mul(WOOD[2], 0.6));
    this.beam(along(at(1, 0), [0, 1, 0], -0.1), along(at(1, 0), [0, 1, 0], 0.35), 0.035);
  }
  /** A round window on a wall whose outward way is `n`. */
  window(p: V3, n: V3, r: number, tall = 1, frame = WOOD[2]) {
    const s = norm(cross(n, [0, 1, 0])),
      P = (a: number, q: number, o: number) => along(p, s, Math.cos(a) * r * q, [0, 1, 0], Math.sin(a) * r * q * tall, n, o),
      N = 18,
      m = this.glow.v(along(p, n, 0.02), mul(LIT, 0.8), n);
    let last = -1;
    for (let i = 0; i <= N; i++) {
      const e = this.glow.v(P((i / N) * TAU, 1, 0.02), mul(LIT, 0.5), n);
      if (last >= 0) this.glow.tri(m, last, e);
      last = e;
    }
    const ring = Array.from({ length: N + 1 }, (_, i) => P((i / N) * TAU, 1.05, 0.03));
    pipe(this.wood, ring, ring.map(() => r * 0.16), 6, () => frame);
    pipe(this.wood, [P(Math.PI / 2, 1, 0.04), P(-Math.PI / 2, 1, 0.04)], [r * 0.07, r * 0.07], 4, () => frame);
    pipe(this.wood, [P(0, 1, 0.04), P(Math.PI, 1, 0.04)], [r * 0.07, r * 0.07], 4, () => frame);
  }
  /** An arched door in a frame; light round the edges of it if `ajar`. */
  door(p: V3, n: V3, w: number, h: number, c: string, open = false) {
    const s = norm(cross(n, [0, 1, 0])),
      arch = (q: number, o: number) => {
        const ps: V3[] = [along(p, s, -w * q, n, o)];
        for (let i = 0; i <= 10; i++) {
          const a = Math.PI - (i / 10) * Math.PI;
          ps.push(along(p, s, Math.cos(a) * w * q, [0, 1, 0], h - w + Math.sin(a) * w * q, n, o));
        }
        ps.push(along(p, s, w * q, n, o));
        return ps;
      },
      fill = (b: Buf, k: V3, q: number, o: number) => {
        const ps = arch(q, o),
          m = b.v(along(p, [0, 1, 0], h * 0.45, n, o), k, n),
          v = ps.map((x) => b.v(x, k, n));
        for (let i = 0; i < v.length; i++) b.tri(m, v[i], v[(i + 1) % v.length]);
      };
    fill(open ? this.glow : this.wood, open ? mul(LIT, 0.42) : col(c), 1, 0.03);
    const f = arch(1.08, 0.05);
    pipe(this.wood, f, f.map(() => w * 0.15), 6, () => WOOD[4]);
    if (!open) {
      for (const q of [-0.5, 0, 0.5]) pipe(this.wood, [along(p, s, q * w, n, 0.045), along(p, s, q * w, [0, 1, 0], h - w * 0.35, n, 0.045)], [0.012, 0.012], 4, () => mul(col(c), 0.6));
      ball(this.wood, along(p, s, w * 0.6, [0, 1, 0], h * 0.45, n, 0.09), 0.045, col("#e2b04a"), 8);
    }
  }
  /** A round hut: walls, a door or windows where asked, a shingled roof, a chimney. */
  hut(c: V3, R: number, H: number, o: { roof: string[]; wall?: string; windows: [number, number][]; door?: number; doorC?: string; pitch?: number; tip?: V3; chimney?: number }) {
    const wall = col(o.wall ?? "#e6d3a8");
    lathe(this.wood, c, [[R * 0.9, -0.12], [R * 1.02, 0], [R, 0.05], [R * 1.03, H * 0.5], [R * 0.98, H]], 28, (t, a) => mul(mix(wall, col("#9b7a4e"), t < 0.3 ? 0.8 : 0.35 * smooth(0.55, 0.75, vnoise(a * 9, t * 4, 3))), 0.94 + 0.12 * vnoise(a * 40, t * 3, 6)));
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU + 0.2;
      this.beam([c[0] + Math.cos(a) * R * 1.03, c[1] - 0.05, c[2] + Math.sin(a) * R * 1.03], [c[0] + Math.cos(a) * R * 1.0, c[1] + H, c[2] + Math.sin(a) * R * 1.0], 0.055, WOOD[4]);
    }
    const on = (a: number, y: number): [V3, V3] => [[c[0] + Math.cos(a) * R * 1.05, c[1] + y, c[2] + Math.sin(a) * R * 1.05], [Math.cos(a), 0, Math.sin(a)]];
    for (const [a, r] of o.windows) {
      const [p, n] = on(a, H * 0.56);
      this.window(p, n, r);
      // a box of flowers under it
      const s: V3 = [-n[2], 0, n[0]],
        q = along(p, n, 0.1, [0, 1, 0], -r * 1.45);
      box(this.wood, q, [r * 1.05, 0.065, 0.085], WOOD[2], s);
      for (let i = 0; i < 90; i++) {
        const u = jit(this.r, r * 1.1),
          e = along(q, s, u, [0, 1, 0], 0.05 + 0.1 * this.r(), n, jit(this.r, 0.09)),
          bloom = i % 3 === 0;
        leaf(this.leafy, e, norm([jit(this.r, 1) + n[0] * 0.5, bloom ? 0.5 : jit(this.r, 0.8), jit(this.r, 1) + n[2] * 0.5]), norm(along(n, [0, 1, 0], 0.7)), bloom ? 0.1 : 0.14, bloom ? 0.09 : 0.07, bloom ? pick(this.r, ["#e2452f", "#f6e4d0", "#f08aa0"].map(col)) : mul(col("#5f8f3a"), 0.8 + 0.5 * this.r()));
      }
    }
    if (o.door !== undefined) this.door(on(o.door, 0.02)[0], on(o.door, 0)[1], 0.36, 1.45, o.doorC ?? "#3c7f8c");
    this.roof([c[0], c[1] + H - 0.08, c[2]], R * 1.5, R * (o.pitch ?? 1.6), o.roof.map(col), { tip: o.tip });
    if (o.chimney !== undefined) {
      const a = o.chimney,
        q: V3 = [c[0] + Math.cos(a) * R * 0.75, c[1] + H + 0.3, c[2] + Math.sin(a) * R * 0.75];
      for (let j = 0; j < 7; j++) lathe(this.wood, [q[0], q[1] + j * 0.2, q[2]], [[0.17, 0], [0.18, 0.02], [0.18, 0.18], [0.16, 0.2]], 9, () => mul(col("#9a9284"), 0.8 + 0.35 * this.r()));
      lathe(this.wood, [q[0], q[1] + 1.4, q[2]], [[0.21, 0], [0.21, 0.08], [0.12, 0.09]], 9, () => col("#6d675e"));
    }
  }
  /** A round deck about a trunk, from angle a0 to a1, with a rail; brackets below. */
  deck(c: V3, r0: number, r1: number, a0: number, a1: number, o: { rail?: boolean; gap?: [number, number] } = {}) {
    const n = Math.round(((a1 - a0) * r1) / 0.24);
    for (let i = 0; i < n; i++) {
      const a = lerp(a0, a1, (i + 0.5) / n),
        k = mul(pick(this.r, WOOD), 0.95 + 0.2 * this.r()),
        q = r1 + jit(this.r, 0.05),
        w = ((a1 - a0) / n) * 0.47,
        P = (rr: number, aa: number, y: number): V3 => [c[0] + Math.cos(aa) * rr, c[1] + y, c[2] + Math.sin(aa) * rr];
      this.wood.face([P(r0, a - w, 0), P(q, a - w, 0), P(q, a + w, 0), P(r0, a + w, 0)], k, true);
      this.wood.face([P(r0, a - w, -0.07), P(q, a - w, -0.07), P(q, a + w, -0.07), P(r0, a + w, -0.07)], mul(k, 0.6));
      this.wood.face([P(q, a - w, 0), P(q, a + w, 0), P(q, a + w, -0.08), P(q, a - w, -0.08)], mul(k, 0.85));
    }
    const m = Math.max(2, Math.round(((a1 - a0) * r1) / 1.15));
    let last: V3 | null = null;
    for (let i = 0; i <= m; i++) {
      const a = lerp(a0, a1, i / m),
        d: V3 = [Math.cos(a), 0, Math.sin(a)],
        e = along(c, d, r1 - 0.12, [0, 1, 0], -0.08);
      this.beam(along(c, d, r0 * 0.96, [0, 1, 0], -1.5), e, 0.07);
      this.beam(along(c, d, r0 * 0.9, [0, 1, 0], -0.13), along(e, d, 0.05), 0.075);
      if (o.rail !== false) {
        const open = o.gap && a > o.gap[0] && a < o.gap[1],
          top = along(c, d, r1 - 0.1, [0, 1, 0], 0.95);
        this.beam(along(c, d, r1 - 0.1), top, 0.045);
        if (last && !open) {
          for (const y of [0, -0.42]) this.rope(add(last, [0, y - 0.04, 0]), add(top, [0, y - 0.04, 0]), 0.05, 0.022, 5);
        }
        last = top;
      }
    }
  }
  /** Steps winding up a trunk. */
  stairs(c: V3, rad: (y: number) => number, y0: number, y1: number, a0: number, a1: number, w = 0.95) {
    const n = Math.round((y1 - y0) / 0.24);
    let last: V3 | null = null;
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        a = lerp(a0, a1, t),
        yy = lerp(y0, y1, t),
        r0 = rad(yy) * 0.9,
        r1 = rad(yy) + w,
        d: V3 = [Math.cos(a), 0, Math.sin(a)],
        q: V3 = [-d[2], 0, d[0]],
        mid = along([c[0], yy, c[2]], d, (r0 + r1) / 2);
      box(this.wood, mid, [(r1 - r0) / 2, 0.035, 0.17], mul(pick(this.r, WOOD), 1.05 + 0.2 * this.r()), d);
      if (i % 3 === 0) {
        const f = along([c[0], yy, c[2]], d, r1 - 0.08),
          top = add(f, [0, 0.9, 0]);
        this.beam(add(f, [0, -0.1, 0]), top, 0.035);
        if (last) this.rope(last, top, 0.06, 0.02, 5);
        last = top;
      }
      void q;
    }
  }
  /** A rope bridge; returns the deck's middle line. */
  bridge(a: V3, b: V3, sag: number, w = 0.5): V3[] {
    const L = Math.hypot(b[0] - a[0], b[2] - a[2]),
      n = Math.round(L / 0.27),
      d = norm([b[0] - a[0], 0, b[2] - a[2]]),
      s: V3 = [-d[2], 0, d[0]],
      P = (t: number): V3 => {
        const p = mix(a, b, t);
        return [p[0], p[1] - sag * 4 * t * (1 - t), p[2]];
      },
      line: V3[] = [];
    for (let i = 0; i <= n; i++) {
      const p = P(i / n);
      line.push(p);
      if (this.r() < 0.03) continue;
      box(this.wood, add(p, [0, jit(this.r, 0.015), 0]), [w * (0.95 + 0.1 * this.r()), 0.025, 0.1], mul(pick(this.r, WOOD), 0.95 + 0.25 * this.r()), s);
    }
    for (const z of [-1, 1]) {
      const low = line.map((p) => along(p, s, z * w * 0.92, [0, 1, 0], -0.04)),
        hi = line.map((p, i) => along(p, s, z * w * 1.12, [0, 1, 0], 0.85 + 0.15 * (2 * (i / n) - 1) ** 2));
      pipe(this.wood, low, low.map(() => 0.028), 5, () => ROPE);
      pipe(this.wood, hi, hi.map(() => 0.03), 5, () => ROPE);
      for (let i = 2; i < n; i += 4) {
        pipe(this.wood, [low[i], hi[i]], [0.013, 0.013], 4, () => ROPE);
        if (i + 4 < n) pipe(this.wood, [low[i], hi[Math.min(n, i + 4)]], [0.009, 0.009], 3, () => mul(ROPE, 0.85));
      }
    }
    return line;
  }
  /** Planks on posts, from a to b at height y. */
  jetty(a: V3, b: V3, w: number, y: number, bed: (x: number, z: number) => number) {
    const L = Math.hypot(b[0] - a[0], b[2] - a[2]),
      d = norm([b[0] - a[0], 0, b[2] - a[2]]),
      s: V3 = [-d[2], 0, d[0]],
      n = Math.round(L / 0.2);
    for (let i = 0; i < n; i++) {
      const p = along([a[0], y, a[2]], d, (i + 0.5) * (L / n)),
        k = mul(pick(this.r, WOOD), 0.95 + 0.3 * this.r());
      box(this.wood, along(p, s, jit(this.r, 0.05), [0, 1, 0], jit(this.r, 0.008)), [w * (0.95 + 0.12 * this.r()), 0.028, (L / n) * 0.44], k, s);
    }
    for (const z of [-1, 1]) this.beam(along([a[0], y - 0.09, a[2]], s, z * w * 0.7), along([b[0], y - 0.09, b[2]], s, z * w * 0.7), 0.05);
    for (let i = 0; i <= 3; i++)
      for (const z of [-1, 1]) {
        const p = along([a[0], 0, a[2]], d, (i / 3) * (L - 0.15) + 0.08, s, z * w * 0.95),
          top = y + (i === 3 ? 0.5 : 0.1 + 0.2 * this.r());
        this.beam([p[0], bed(p[0], p[2]) - 0.2, p[2]], [p[0] + jit(this.r, 0.03), top, p[2] + jit(this.r, 0.03)], 0.065, mix(WOOD[4], col("#5e6b3a"), 0.3));
      }
  }
}
void clamp, ramp;

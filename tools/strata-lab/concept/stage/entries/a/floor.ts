// The floor of the wood: grass, ferns, flowers, reeds, lilies, mushrooms, stones, dead wood, leaves.
import { Buf, type Rnd, type V3, TAU, add, along, ball, clamp, col, cross, curve, curve1, jit, lathe, leaf, lerp, mix, mul, n3, norm, over, pick, pipe, ramp, rng, skin, smooth, vnoise } from "./kit";
import type { MeshData } from "../../../models/types";

const cs = (...h: string[]) => h.map(col);
const GRASS = cs("#3a5636", "#567a3c", "#7f9a48", "#b4b866"),
  UPV: V3 = [0, 1, 0];

export function blade(b: Buf, p: V3, h: number, w: number, a: number, bend: number, c0: V3, c1: V3, open = 1) {
  const d: V3 = [Math.cos(a), 0, Math.sin(a)],
    s: V3 = [-d[2], 0, d[0]],
    m = along(p, UPV, h * 0.55, d, bend * h * 0.25),
    t = along(p, UPV, h * (1 - 0.25 * bend), d, bend * h * 0.8),
    n = norm([d[0] * 0.25, 1, d[2] * 0.25 + 0.15]);
  const A = b.v(along(p, s, w), c0, n, 0.55 * open),
    B = b.v(along(p, s, -w), c0, n, 0.55 * open),
    C = b.v(along(m, s, w * 0.7), mix(c0, c1, 0.6), n, 0.85 * open),
    D = b.v(along(m, s, -w * 0.7), mix(c0, c1, 0.6), n, 0.85 * open),
    E = b.v(t, c1, n, open);
  b.quad(A, B, D, C);
  b.tri(C, D, E);
}
export function tuft(b: Buf, p: V3, r: Rnd, h: number, n: number, tone: number, spread = 0.12, shade = 1) {
  for (let i = 0; i < n; i++) {
    const a = r() * TAU,
      q = spread * Math.sqrt(r()),
      c = mul(mix(ramp(GRASS, clamp(tone + jit(r, 0.18))), col("#3f6a5c"), 0.6 * (1 - shade)), 0.72 + 0.28 * shade);
    blade(b, add(p, [Math.cos(a) * q, -0.02, Math.sin(a) * q]), h * (0.6 + 0.7 * r()), 0.012 + 0.012 * h, r() * TAU, 0.3 + 0.8 * r(), mul(c, 0.6), c, 0.45 + 0.55 * shade);
  }
}
export function fern(b: Buf, p: V3, r: Rnd, size: number, cs0 = cs("#2f5a2c", "#5a8a34", "#9ab848"), n = 9) {
  const a0 = r() * TAU;
  for (let i = 0; i < n; i++) {
    const a = a0 + (i / n) * TAU + jit(r, 0.25),
      L = size * (0.75 + 0.4 * r()),
      d: V3 = [Math.cos(a), 0, Math.sin(a)],
      s: V3 = [-d[2], 0, d[0]],
      lift = 0.75 + 0.35 * r(),
      P = (t: number): V3 => along(p, d, L * 0.95 * t ** 1.15, UPV, L * lift * (Math.sin(t * 2.35) * 0.78)),
      m = 15;
    pipe(b, [P(0), P(0.3), P(0.6), P(0.98)], [0.012, 0.01, 0.007, 0.003], 3, () => col("#7a6a34"));
    for (let k = 2; k <= m; k++) {
      const t = k / m,
        q = P(t),
        w = L * 0.3 * Math.sin(Math.PI * clamp(0.1 + 0.9 * t) ** 0.8) + 0.02,
        n0 = norm([d[0] * 0.5, 1, d[2] * 0.5]);
      for (const z of [-1, 1]) leaf(b, q, norm(along(mul(d, 0.45), s, z, UPV, -0.22)), n0, w, (L / m) * 1.05, ramp(cs0, 0.25 + 0.55 * t + jit(r, 0.12)), 0.6 + 0.4 * t);
    }
  }
}
export function flower(b: Buf, p: V3, r: Rnd, h: number, c: V3, kind: "daisy" | "bell" | "spike" | "umbel") {
  const top: V3 = add(p, [jit(r, 0.06), h, jit(r, 0.06)]);
  pipe(b, [p, mix(p, top, 0.5), top], [0.008, 0.007, 0.005], 3, () => col("#5e7d30"));
  leaf(b, add(p, [0, h * 0.2, 0]), norm([jit(r, 1), 0.6, jit(r, 1)]), UPV, h * 0.4, 0.05, col("#5a8230"));
  if (kind === "daisy") {
    for (let i = 0; i < 7; i++) leaf(b, top, norm([Math.cos(i * 0.898), 0.25, Math.sin(i * 0.898)]), UPV, 0.075, 0.05, c);
    ball(b, top, [0.022, 0.016, 0.022], col("#f0b83a"), 6);
  } else if (kind === "spike") {
    for (let i = 0; i < 18; i++) {
      const t = i / 18,
        a = i * 2.4;
      leaf(b, [lerp(p[0], top[0], 0.45 + 0.55 * t), p[1] + h * (0.42 + 0.6 * t), lerp(p[2], top[2], 0.45 + 0.55 * t)], norm([Math.cos(a), -0.4, Math.sin(a)]), norm([Math.cos(a), 0.6, Math.sin(a)]), 0.095 * (1.15 - 0.7 * t), 0.062 * (1.1 - 0.6 * t), mix(c, [1, 1, 1], 0.15 * r()));
    }
  } else if (kind === "bell") {
    for (let i = 0; i < 4; i++) {
      const a = i * 1.7 + r();
      lathe(b, add(top, [Math.cos(a) * 0.05, -0.06 - i * 0.045, Math.sin(a) * 0.05]), [[0.035, 0], [0.024, 0.02], [0.018, 0.045], [0.004, 0.056]], 7, (t) => mul(c, 0.8 + 0.3 * t));
    }
  } else
    for (let i = 0; i < 16; i++) {
      const a = i * 2.4,
        q = 0.11 * Math.sqrt(i / 16),
        e = add(top, [Math.cos(a) * q, 0.07 - q * 0.3, Math.sin(a) * q]);
      if (i % 3 === 0) pipe(b, [top, e], [0.004, 0.003], 3, () => col("#7d9a40"));
      ball(b, e, [0.02, 0.012, 0.02], c, 5);
    }
}
export function reeds(b: Buf, p: V3, r: Rnd, n: number, h: number, w = 0.5, tone = 0.5) {
  for (let i = 0; i < n; i++) {
    const a = r() * TAU,
      q = w * Math.sqrt(r()),
      f: V3 = add(p, [Math.cos(a) * q, -0.1, Math.sin(a) * q]),
      c = ramp(cs("#3f6334", "#6f8c3c", "#b3b058", "#dcc77e"), clamp(tone + jit(r, 0.28))),
      hh = h * (0.6 + 0.6 * r());
    blade(b, f, hh, 0.018 + 0.006 * h, a + jit(r, 1), 0.15 + 0.5 * r() ** 2, mul(c, 0.6), c);
    if (r() < 0.12) {
      const t: V3 = add(f, [jit(r, 0.08), hh * 1.08, jit(r, 0.08)]);
      pipe(b, [f, t], [0.015, 0.011], 4, () => col("#8f9a50"));
      pipe(b, [add(t, [0, -0.22, 0]), add(t, [0, -0.2, 0]), add(t, [0, -0.03, 0]), t], [0.012, 0.03, 0.03, 0.01], 7, () => col("#6d4428"));
    }
  }
}
export function lily(b: Buf, x: number, z: number, y: number, r: Rnd, R: number, bloom?: string) {
  const a0 = r() * TAU,
    c = ramp(cs("#2f5a40", "#4f7a44", "#86924a"), r()),
    m = b.v([x, y + 0.012, z], mul(c, 0.85), UPV);
  let last = -1;
  for (let i = 0; i <= 18; i++) {
    const a = a0 + 0.22 + (i / 18) * (TAU - 0.44),
      q = R * (0.95 + 0.06 * Math.sin(i * 2.1)),
      e = b.v([x + Math.cos(a) * q, y + 0.018 + 0.012 * Math.sin(i * 1.7), z + Math.sin(a) * q], mix(c, col("#b3683a"), 0.25 * r()), UPV);
    if (last >= 0) b.tri(m, last, e);
    last = e;
  }
  if (bloom) {
    const k = col(bloom);
    for (let ring = 0; ring < 3; ring++) for (let i = 0; i < 8; i++) {
      const a = i * (TAU / 8) + ring * 0.4,
        up = 0.25 + ring * 0.55;
      leaf(b, [x, y + 0.03, z], norm([Math.cos(a), up, Math.sin(a)]), norm([-Math.cos(a) * up, 1, -Math.sin(a) * up]), 0.19 - ring * 0.03, 0.09, mix(k, [1, 1, 1], 0.2 * ring));
    }
    ball(b, [x, y + 0.08, z], 0.03, col("#f4c23e"), 7);
  }
}
/** Toadstools: `glow` lights their gills. */
export function toadstool(b: Buf, g: Buf | null, p: V3, r: Rnd, h: number, R: number, cap: V3, o: { spots?: boolean; tall?: number } = {}) {
  const lean: V3 = [jit(r, 0.14) * h, 0, jit(r, 0.14) * h],
    top: V3 = [p[0] + lean[0], p[1] + h, p[2] + lean[2]],
    k = o.tall ?? 0.55;
  pipe(b, curve([add(p, [0, -0.05, 0]), [p[0] + lean[0] * 0.2, p[1] + h * 0.45, p[2] + lean[2] * 0.2], top], 4), curve1([R * 0.26, R * 0.17, R * 0.15], 4), 10, (t) => mix(col("#e4d6b8"), col("#fbf3df"), t));
  lathe(b, top, [[R, -R * 0.12], [R * 1.02, -R * 0.02], [R * 0.9, R * k * 0.42], [R * 0.6, R * k * 0.8], [R * 0.25, R * k * 0.98], [0.001, R * k]], 22, (t, a) => mix(mul(cap, 0.92), mix(cap, [1, 0.95, 0.8], 0.25), t + 0.2 * Math.sin(a * 30)), (a) => 1 + 0.04 * Math.sin(a * 5 + h * 9));
  lathe(g ?? b, top, [[R * 0.14, -R * 0.02], [R * 0.6, R * 0.0], [R * 0.985, -R * 0.125]], 22, (_t, a) => (g ? mul(col("#8fe8d0"), 0.16 + 0.06 * Math.sin(a * 160)) : mul(col("#efe0c2"), 0.85 + 0.15 * Math.sin(a * 160))));
  if (o.spots)
    for (let i = 0; i < 14; i++) {
      const a = i * 2.4 + r(),
        q = Math.sqrt((i + 0.4) / 15) * 0.88,
        y = k * Math.sqrt(Math.max(0, 1 - q * q)) * 0.98;
      ball(b, add(top, [Math.cos(a) * q * R, y * R, Math.sin(a) * q * R]), [R * 0.075, R * 0.03, R * 0.075], col("#fff4e0"), 6);
    }
}
/** A boulder with moss on it. */
export function boulder(seed: number, R: V3, c = "#7f8786", moss = 0.6, cell = 0.06): MeshData {
  const s = seed * 3.7,
    A = col(c),
    f = (x: number, y: number, z: number) => {
      const u = x / R[0],
        v = y / R[1],
        w = z / R[2],
        q = Math.pow(Math.abs(u) ** 3 + Math.abs(v) ** 3 + Math.abs(w) ** 3, 1 / 3);
      return (q - 0.86 - 0.34 * (n3([x / R[0] + s, y / R[1], z / R[2] - s], 1.3, 3) - 0.5) - 0.07 * (n3([x + s, y, z], 5 / R[0], 4) - 0.5)) * Math.min(...R);
    };
  return skin(f, [-R[0] * 1.3, -R[1] * 0.5, -R[2] * 1.3], [R[0] * 1.3, R[1] * 1.3, R[2] * 1.3], cell, (p, n) => {
    const m = moss * smooth(0.25, 0.7, n[1] + 0.8 * (n3([p[0] + s, p[1], p[2]], 1.4, 5) - 0.5)),
      base = mul(mix(A, col("#b8b09a"), 0.5 * smooth(0.55, 0.75, n3([p[0], p[1] + s, p[2]], 2.2, 8))), 0.85 + 0.3 * n3(p, 3.3, 2));
    return mix(base, mix(col("#4d6a2a"), col("#98a840"), n3(p, 2.6, 7)), m);
  });
}
/** A fallen trunk along x, mossed on top, broken at both ends. */
export function fallen(seed: number, L: number, R: number): MeshData[] {
  const b = new Buf("bark"),
    f = new Buf("foliage"),
    r = rng(seed),
    ps = curve([[-L / 2, R * 0.6, 0], [-L / 6, R * 0.66, 0.12], [L / 5, R * 0.6, -0.05], [L / 2, R * 0.85, 0.1]], 10),
    rs = ps.map((_, i) => R * (1.06 - 0.3 * (i / (ps.length - 1)))),
    k = (t: number, a: number, p: V3, n: V3) => {
      const m = smooth(-0.05, 0.55, n[1] + 0.7 * (n3(p, 1.8, seed) - 0.5));
      return mix(mix(col("#5a4534"), col("#8d7458"), vnoise(a * 20, t * 6, 3)), mix(col("#55752c"), col("#a4b044"), n3(p, 3, 5)), m);
    };
  pipe(b, ps, rs, 30, k, { relief: (t, a) => 1 + 0.1 * (vnoise(a * 24, t * L * 0.9, seed) - 0.5) * 2, cap: col("#a5845c") });
  // the open end: a dark hollow in a pale rim
  const e = ps[0],
    ring = (q: number, x: number, c: V3) => Array.from({ length: 31 }, (_, i) => b.v([e[0] + x, e[1] + Math.sin((i / 30) * TAU) * rs[0] * q, e[2] + Math.cos((i / 30) * TAU) * rs[0] * q], c, [-1, 0, 0])),
    A = ring(1.02, 0, col("#a27e52")),
    B = ring(0.76, 0.02, col("#d0a76c")),
    C = ring(0.7, 0.5, col("#1f1712")),
    m = b.v([e[0] + 0.6, e[1], e[2]], col("#120d0a"), [-1, 0, 0]);
  for (let i = 0; i < 30; i++) {
    b.quad(A[i], A[i + 1], B[i + 1], B[i]);
    b.quad(B[i], B[i + 1], C[i + 1], C[i]);
    b.tri(C[i], C[i + 1], m);
  }
  const E = ps[ps.length - 1],
    Rr = rs[rs.length - 1],
    ax = norm([E[0] - ps[ps.length - 3][0], E[1] - ps[ps.length - 3][1], E[2] - ps[ps.length - 3][2]]),
    az = norm(cross(ax, [0, 1, 0])),
    ay = cross(az, ax);
  let l2: number[] = [];
  for (let k = 0; k <= 22; k++) {
    const q = k / 22,
      cc = k >= 21 ? col("#4a382a") : mix(mix(col("#d9b27c"), col("#b98a54"), q), col("#8d6238"), k % 2 ? 0.55 : 0),
      row = Array.from({ length: 41 }, (_, i) => {
        const a = (i / 40) * TAU,
          w = Rr * q * (0.97 + 0.05 * Math.sin(a * 3 + 1) * q);
        return b.v(along(along(E, ax, 0.015), ay, Math.sin(a) * w, az, Math.cos(a) * w), mul(cc, 0.94 + 0.1 * vnoise(i * 0.6, k * 0.3, 7)), ax);
      });
    if (k) for (let i = 0; i < 40; i++) b.quad(l2[i], l2[i + 1], row[i + 1], row[i]);
    l2 = row;
  }
  // moss, small ferns, brackets
  for (let i = 0; i < 2600 * L * 0.25; i++) {
    const t = r(),
      j = t * (ps.length - 1),
      c = mix(ps[Math.floor(j)], ps[Math.min(ps.length - 1, Math.floor(j) + 1)], j % 1),
      a = jit(r, 1.25),
      n: V3 = [0, Math.cos(a), Math.sin(a)],
      p = along(c, n, lerp(rs[0], rs[rs.length - 1], t) * 1.0);
    if (n3(p, 1.8, seed) + 0.4 * n[1] < 0.6) continue;
    leaf(f, p, norm([jit(r, 1), n[1] * 0.9, n[2] * 0.8 + jit(r, 0.7)]), n, 0.07 + 0.05 * r(), 0.025, ramp(GRASS, 0.35 + 0.5 * r()), 0.8);
  }
  for (let i = 0; i < 9; i++) {
    const t = 0.15 + 0.7 * r(),
      c = ps[Math.round(t * (ps.length - 1))],
      R2 = 0.09 + 0.1 * r(),
      p = add(c, [0, -0.02 + jit(r, R * 0.35), R * 0.93]);
    ball(b, p, [R2, R2 * 0.28, R2 * 0.8], (n) => mix(col("#e8c892"), col("#b0673a"), clamp(0.5 + n[1] * 0.6)), 12);
  }
  return [b.done(), f.done()];
}
/** One dead leaf, on the ground or falling: an oval with a point, a stalk, and a curl. */
export function litter(b: Buf, p: V3, r: Rnd, s: number, c: V3, flat = true) {
  const a = r() * TAU,
    d = norm([Math.cos(a), flat ? 0.05 + 0.2 * r() : jit(r, 1), Math.sin(a)]),
    n0 = flat ? norm([jit(r, 0.35), 1, jit(r, 0.35)]) : norm([jit(r, 1), 0.6, jit(r, 1)]),
    q = norm(cross(d, n0)),
    n = cross(q, d),
    w = 0.26 + 0.1 * r(),
    curl = 0.12 + 0.3 * r(),
    P = (t: number, u: number): V3 => along(p, d, (t - 0.5) * s, q, u * w * s, n, s * curl * (Math.abs(u) * 0.5 + (t - 0.5) ** 2 * 1.2)),
    up: V3 = n[1] < 0 ? mul(n, -1) : n,
    rim = [[0, 0], [0.14, 0.62], [0.34, 1], [0.58, 0.86], [0.82, 0.42], [1, 0], [0.82, -0.42], [0.58, -0.86], [0.34, -1], [0.14, -0.62]].map(([t, u]) => b.v(P(t, u), mul(c, 0.9 + 0.14 * t), up)),
    m = b.v(P(0.45, 0), mul(c, 0.82), up);
  for (let i = 0; i < 10; i++) b.tri(m, rim[i], rim[(i + 1) % 10]);
  const e = along(p, d, -0.78 * s, n, 0.08 * s);
  b.tri(rim[0], b.v(e, mul(c, 0.6), up), b.v(along(e, q, 0.03 * s), mul(c, 0.6), up));
}
/** Moss and short grass on whatever faces up. */
export function mossed(b: Buf, m: MeshData, n: number, r: Rnd, put: (p: V3) => V3) {
  over(m, n, r, (p, nn) => {
    if (nn[1] < 0.45 || n3(p, 1.6, 9) < 0.42) return;
    leaf(b, put(p), norm([nn[0] + jit(r, 0.8), nn[1] * 0.8 + 0.2, nn[2] + jit(r, 0.8)]), nn, 0.06 + 0.07 * r(), 0.028, ramp(GRASS, 0.3 + 0.6 * r()), 0.8);
  });
}

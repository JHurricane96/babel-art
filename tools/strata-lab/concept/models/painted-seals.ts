// Seals on the ice: long, heavy, small headed. They lie; now and then one lifts itself to look about. Posed as the beasts are, with
// the same clips, so the card draws them the same way: `graze` is lying (breathing, a head put down again, a flipper that scratches),
// `raise` ends with chest and tail up, `walk` and `run` are the hitching along on the belly that they do on land. No faces.
import { Mesh, clamp, hex, lerp, mix, norm, rng, smooth, sub, tone, type V3 } from "./mesh";
import { add, skins, type ClipName, type Posed, type Ring } from "./beast-kit";

const TAU = Math.PI * 2,
  DEG = Math.PI / 180;
interface Seal {
  back: V3;
  side: V3;
  belly: V3;
  /** Degrees it lies over on its side. */
  roll: number;
  size: number;
  /** A dark head and a dark band down each flank, meeting over the shoulders. */
  harp?: V3;
}
const SEALS: Record<string, Seal> = {
  seal: { back: hex("#4a4d52"), side: hex("#6d6e6f"), belly: hex("#aea79a"), roll: 14, size: 1 },
  "seal-pale": { back: hex("#a9a294"), side: hex("#bdb5a5"), belly: hex("#d6cfc0"), roll: -40, size: 0.93, harp: hex("#2f2c2b") },
};
/** From its tail to its nose: how far along (m), half width, up, down. */
const FORM: [number, number, number, number][] = [
  [0, 0.085, 0.06, 0.055],
  [0.14, 0.12, 0.095, 0.085],
  [0.42, 0.22, 0.19, 0.16],
  [0.8, 0.33, 0.29, 0.23],
  [1.2, 0.385, 0.345, 0.265],
  [1.55, 0.37, 0.33, 0.255],
  [1.85, 0.3, 0.275, 0.22],
  [2.05, 0.205, 0.195, 0.175],
  [2.18, 0.152, 0.15, 0.14],
  [2.3, 0.155, 0.152, 0.135],
  [2.4, 0.135, 0.12, 0.112],
  [2.47, 0.088, 0.07, 0.078],
  [2.51, 0.04, 0.034, 0.04],
];
const bump = (u: number, at: number, wide: number) => Math.max(0, 1 - ((u - at) / wide) ** 2) ** 2;
function lie(b: Seal, clip: ClipName, u: number, detail: number): Posed {
  const w = u * TAU,
    m = new Mesh("solid", true),
    flow: number[] = [],
    { hull, seen, sheet } = skins(m, flow, rng(11), detail);
  // degrees its chest, its head and its tail are up; how far over; where it looks; how it hitches along
  let [chest, head, tail, roll, turn, hitch, breath, scratch] = [3, -5, 3, b.roll, 0, 0, 0, 0];
  if (clip === "graze") {
    breath = Math.sin(w * 2);
    const up = bump(u, 0.36, 0.15);
    (chest += 9 * up), (head += 14 * up), (turn = 16 * up * Math.sin((u - 0.36) * 9)), (scratch = bump(u, 0.76, 0.12) * Math.sin(w * 9)), (tail += 6 * bump(u, 0.6, 0.12));
  } else if (clip === "raise") {
    const t = smooth(0, 0.85, u),
      late = smooth(0.25, 1, u);
    (chest = lerp(chest, 42, t)), (head = lerp(head, -6, late)), (tail = lerp(tail, 30, late)), (roll *= 1 - t), (turn = 14 * late);
  } else {
    const k = clip === "run" ? 1.5 : 1;
    (hitch = 0.11 * k), (chest = 14 + 9 * k * Math.sin(w)), (head = 2 - 5 * Math.sin(w - 0.5)), (tail = 11 + 7 * k * Math.sin(w + 2.4)), (roll = 0);
  }
  const K = b.size,
    F = FORM.map(([s, ...r]) => [s, ...r].map((x) => x * K)),
    mid = 1.05 * K,
    steps = 64,
    long = F[F.length - 1][0],
    // its spine as it bends: up in front of its middle and behind it
    lean = (s: number) => (s > mid ? chest * smooth(mid, 1.85 * K, s) + head * smooth(1.95 * K, 2.3 * K, s) : -tail * smooth(0.75 * K, 0.1 * K, s)) * DEG,
    yaw = (s: number) => turn * DEG * smooth(1.6 * K, 2.35 * K, s),
    line: V3[] = [[0, 0, 0]];
  for (let i = 1; i <= steps; i++) {
    const s = ((i - 0.5) / steps) * long,
      d = long / steps;
    line.push(add(line[i - 1], [Math.cos(lean(s)) * Math.cos(yaw(s)) * d, Math.sin(lean(s)) * d, Math.cos(lean(s)) * Math.sin(yaw(s)) * d]));
  }
  const on = (s: number): V3 => {
      const q = clamp(s / long) * steps,
        i = Math.min(steps - 1, Math.floor(q));
      return mix(line[i], line[i + 1], q - i);
    },
    base = on(mid),
    ro = roll * DEG,
    size = (s: number, k: number) => {
      let i = 0;
      while (i < F.length - 2 && F[i + 1][0] < s) i++;
      return lerp(F[i][k], F[i + 1][k], clamp((s - F[i][0]) / (F[i + 1][0] - F[i][0])));
    },
    /** Its middle at a place along it, and its up and its side there. */
    at = (s: number) => {
      const a = lean(s),
        y = yaw(s),
        p = sub(on(s), base),
        over = ro * smooth(2.5 * K, 1.7 * K, s),
        up0: V3 = [-Math.sin(a) * Math.cos(y), Math.cos(a), -Math.sin(a) * Math.sin(y)],
        s0: V3 = [-Math.sin(y), 0, Math.cos(y)],
        [wd, dn] = [size(s, 1), size(s, 3)],
        rest = Math.hypot(wd * Math.sin(over), dn * Math.cos(over)) * 1.03;
      return {
        c: [p[0] - 0.12 * K, rest + p[1] + hitch * bump(s / long, 0.5 + 0.16 * Math.sin(w + 1), 0.42) * (1 + Math.sin(w)), p[2]] as V3,
        u: add(add([0, 0, 0], up0, Math.cos(over)), s0, Math.sin(over)),
        s: add(add([0, 0, 0], s0, Math.cos(over)), up0, -Math.sin(over)),
      };
    },
    rings: Ring[] = F.map(([s, wd, up, dn]) => {
      const f = at(s),
        big = 1 + 0.022 * breath * bump(s / long, 0.58, 0.34);
      return { ...f, w: wd * big, up: up * big, down: dn, col: b.side };
    }),
    coat = (t: number, up: number, own: V3) => {
      // dark along the back, pale below; where they meet it runs in long flecks
      const e = 0.2 * Math.sin(t * 41 + 3 * Math.sin(up * 5)) + 0.13 * Math.sin(t * 87 + up * 9),
        c = mix(mix(own, b.back, 0.95 * smooth(0.02, 0.62, up + e)), b.belly, 0.95 * smooth(-0.05, -0.5, up + 0.8 * e));
      const own2 = tone(c, 1 + 0.05 * Math.sin(t * 63 + up * 4));
      if (b.harp) {
        const at = lerp(0.12, 0.86, smooth(0.2, 0.7, t)),
          band = smooth(0.3, 0.16, Math.abs(up - at) + 0.3 * e) * smooth(0.16, 0.26, t) * smooth(0.78, 0.7, t);
        return mix(own2, b.harp, Math.max(0.94 * band, 0.94 * smooth(0.865, 0.9, t + 0.03 * e)));
      }
      return mix(own2, tone(b.back, 0.55), 0.8 * smooth(0.975, 1, t));
    };
  hull(rings, [10, 14, 20][detail], (t, up, own) => coat(t, up, own));
  seen(0, 0.5);
  // its fore flippers: flat to its sides as it lies, out and down when it holds itself up
  const stand = clip === "graze" ? 0 : clip === "raise" ? smooth(0, 0.8, u) : 1;
  for (const f of [1, -1]) {
    const r = at(1.72 * K),
      root = add(add(r.c, r.s, f * size(1.72 * K, 1) * 0.9), r.u, -0.08 * K),
      b0 = at(1.36 * K),
      flat = add(add(b0.c, b0.s, f * size(1.36 * K, 1) * 1.03), b0.u, -0.05 * K),
      wave = f > 0 ? 0.1 * scratch : 0,
      // (on the side it lies on it is flat on the ice)
      tip: V3 = [lerp(flat[0], root[0] - 0.1 * K, stand), Math.max(0.035, lerp(flat[1] + wave, 0.035, stand)), lerp(flat[2], root[2] + f * 0.24 * K, stand) + f * wave * K],
      n = [2, 3, 5][detail],
      rows = [-1, -0.33, 0.33, 1].filter((_, i) => detail || i % 3 === 0).map((q) =>
        Array.from({ length: n + 1 }, (_, i): V3 => {
          const t = i / n,
            c = mix(root, tip, t);
          return [c[0] + q * 0.075 * K * (1 - 0.35 * t) + 0.05 * K * t * (1 - Math.abs(q)) * -1, Math.max(0.02, c[1] + 0.03 * K * Math.sin(Math.PI * t) - 0.03 * q * (1 - stand) * K), c[2]];
        }),
      );
    sheet(rows, 0.025 * K, (out) => tone(b.back, 0.95 - 0.12 * out));
  }
  // and its hind ones, one against the other, spread a little at their ends
  for (const f of [1, -1]) {
    const a = at(0),
      away = norm(sub(at(0).c, at(0.25 * K).c)),
      n = [2, 3, 5][detail],
      rows = [-1, -0.4, 0.4, 1].filter((_, i) => detail || i % 3 === 0).map((q) =>
        Array.from({ length: n + 1 }, (_, i): V3 => {
          const t = i / n,
            c = add(add(add(a.c, away, (0.36 * t - 0.03) * K * (1 - 0.12 * q * q)), a.u, q * lerp(0.04, 0.125, t) * K), a.s, f * lerp(0.035, 0.07, t) * K);
          return [c[0], Math.max(0.02, c[1]), c[2]];
        }),
      );
    sheet(rows, 0.02 * K, (out) => tone(b.back, 0.98 - 0.18 * out));
  }
  return { mesh: m.done(true), flow: Float32Array.from(flow), short: 0 };
}
/** Triangles, far, middle and near. */
export const sealBudget = [420, 1000, 2600];
export const SEALING = Object.fromEntries(
  Object.entries(SEALS).map(([name, b]) => {
    const ends = (P: ArrayLike<number>, k: number) => { let [l, h] = [9, -9]; for (let i = k; i < P.length; i += 3) (l = Math.min(l, P[i])), (h = Math.max(h, P[i])); return [l, h]; },
      [rear, front] = ends(lie(b, "graze", 0, 0).mesh.positions, 0);
    return [name, { walk: { stride: 0.42 * b.size, seconds: 1.3 }, run: { stride: 0.75 * b.size, seconds: 0.75 }, front, rear, middle: 0.27 * b.size, head: front - 0.4, top: ends(lie(b, "raise", 1, 0).mesh.positions, 1)[1], budget: sealBudget, pose: (clip: ClipName, u: number, detail: number) => lie(b, clip, u, detail) }];
  }),
);

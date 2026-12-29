// Three answers to "the blue ice is too plain" (the owner, 2026-12-23), each with a light of its own (recipes/ice.md).
//   --view=beneath  a low afternoon sun: clear black ice; something very large goes by under a small party with a sled
//   --view=waves    sunrise: a storm that froze as it broke; the light comes through its crests
//   --view=ship     night: a ship held fast, northern lights over it and in the ice
import type { Cast, Stage, V3 } from "../stage";
import type { Live } from "../flow";
import { clearIce, slab } from "../ice";
import { chaff } from "../flow";
import { mist } from "../river";
import { halos } from "../night";
import { Mesh, clamp, hex, lerp, mix, norm, rng, smooth, tone } from "../../models/mesh";
import type { MeshData } from "../../models/types";
import { vnoise } from "../../../vista/common";

const n01 = (x: number, z: number, k: number) => vnoise(x + 6000, z + 6000, k), TAU = Math.PI * 2, rad = Math.PI / 180;
const sunOf = (az: number, el: number): V3 => [Math.sin(az * rad) * Math.cos(el * rad), Math.sin(el * rad), -Math.cos(az * rad) * Math.cos(el * rad)];
interface View { stage: Omit<Stage, "build" | "name">; build: (s: Cast) => void; flows?: (s: Cast) => Live[]; name: string }
const SNOW = hex("#eef3fa"), CLEAR = hex("#0c3140"), COATS = ["#c63a22", "#dca02c", "#2f6c9c", "#7d2b5c", "#4c7c40"];
/** Slabs heaped along a line, where two fields of ice were pressed together: large ones on end, small ones round them. */
function heaped(s: Cast, line: [number, number][], o: { seed: number; every: number; big: [number, number]; y: (x: number, z: number) => number; core?: string; wide?: number; skip?: (x: number, z: number) => boolean }) {
  const R = rng(o.seed); let at = 0;
  for (let i = 0; i < line.length - 1; i++) { const [a, b] = [line[i], line[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), dir = Math.atan2(b[1] - a[1], b[0] - a[0]) / rad;
    for (; at < L; at += o.every * (0.6 + 0.8 * R())) { const w = at / L, grow = 0.35 + 1.0 * n01((a[0] + b[0] * w) / 14, (a[1] + b[1] * w) / 14, o.seed), off = (R() + R() - 1) * (o.wide ?? 5), x = lerp(a[0], b[0], w) - Math.sin(dir * rad) * off, z = lerp(a[1], b[1], w) + Math.cos(dir * rad) * off; if (o.skip?.(x, z)) continue;
      const size = lerp(o.big[0], o.big[1], R() ** 1.6) * grow, k = Math.max(0.4, 1 - Math.abs(off) / 7), tilt = (R() < 0.62 ? 38 + 42 * R() : 8 + 20 * R()) * k;
      for (const m of slab(Math.floor(R() * 9999), size, 0.16 * size + 0.12, { core: o.core, snow: R() < 0.6 ? 0.8 : 0 })) s.add(m, { at: [x, o.y(x, z) + size * 0.3 * Math.sin(tilt * rad) + 0.05, z], turn: -dir + (R() < 0.8 ? 0 : 180) + 70 * (R() - 0.5), lean: [(R() - 0.5) * 34, tilt], tag: "slabs" }); }
    at -= L; }
}
/** A party on foot with a sled that dogs pull, going the way `turn` says. */
function party(s: Cast, at: [number, number], turn: number, y: (x: number, z: number) => number, k = 1.15, dogs = ["#d8d2c8", "#fffaf0", "#b8a890", "#e8dcc8"], lamps = false, apart = 1.45) {
  const c = Math.cos(turn * rad), n = -Math.sin(turn * rad), put = (f: number, side: number): [number, number] => [at[0] + c * f - n * side, at[1] + n * f + c * side], R = rng(4);
  for (let i = 0; i < 8; i++) { const [x, z] = put(3.2 + apart * (Math.floor(i / 2) + (apart > 2 && i % 2 ? 0.5 : 0)) * k, (i % 2 ? 0.48 : -0.48) * k); s.model("fox", 20 + i, { gait: "trot", phase: R(), detail: 2 }, { x, z, y: y(x, z), turn: turn + 6 * (R() - 0.5), scale: 1.9 * k, tint: dogs[i % 4], tag: "dogs" }); }
  const m = new Mesh("solid"), bx = (c0: V3, h: V3, col: V3) => { for (const [a, b, d] of [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 1, 0], [0, 0, -1]], [[0, 0, 1], [0, 1, 0], [-1, 0, 0]], [[0, 0, -1], [0, 1, 0], [1, 0, 0]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, -1, 0], [0, 0, 1], [-1, 0, 0]]] as V3[][]) { const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => m.v([0, 1, 2].map((i) => c0[i] + h[i] * (a[i] + b[i] * u + d[i] * v)) as V3, col, a)); m.quad(q[0], q[1], q[2], q[3]); } };
  const W = hex("#7a4f30"); for (const z of [0.36, -0.36]) bx([0, 0.06, z], [1.5, 0.05, 0.035], W), bx([-1.2, 0.6, z], [0.03, 0.5, 0.03], W); bx([0.1, 0.32, 0], [1.25, 0.04, 0.4], W); for (const [x, y0, h, col] of [[0.7, 0.55, 0.2, "#b9a27a"], [0.1, 0.62, 0.27, "#a83a26"], [-0.55, 0.58, 0.23, "#8a6a4a"]] as const) bx([x, y0, 0], [0.27, h, 0.35], hex(col));
  s.add(m.done(), { at: [at[0], y(at[0], at[1]), at[1]], turn, scale: k, tag: "sled" });
  for (const [i, [f, side]] of [[-2, 0.1], [0.4, 1.5], [-3.9, -1.0], [-5.6, 0.6]].entries()) { const [x, z] = put(f * k, side * k); s.model("walker", 31 + i, { detail: 2, gait: "walk", phase: R(), cloak: 1, pack: i % 2, lantern: lamps && i % 2 ? 1 : 0, scarf: 1, coat: COATS[i % 5], head: "hood", staff: i === 1 ? 1 : 0, look: 0.05 }, { x, z, y: y(x, z), turn, scale: k, tag: "people" }); }
}

// ---- 1. What passes beneath.
function beneath(): View {
  const SUN = { az: -38, el: 15 }, eye: V3 = [0, 45, 34], look: V3 = [2, 14, -52], AT: [number, number] = [4, -42], LONG = 66, GO = 141 * rad, // (the way it swims)
    /** Snow that reaches out from the ridge on our left, to where they stand. */
    tongue = (x: number, z: number) => { const u = clamp((x + 62) / 60), zc = lerp(2, -21, smooth(0, 0.8, u)) + 3 * Math.sin(u * 7), w = (9.5 - 5.5 * u) * (0.55 + 0.9 * n01(x / 6, z / 9, 9)), d = Math.hypot(z - zc, 1.1 * Math.max(0, x + 3)); return 0.8 * smooth(w + 1.6, w - 1.6, d); },
    drift = (x: number, z: number) => smooth(0.5, 0.72, 0.62 * n01((x + 0.5 * z) / 26, (z - 0.5 * x) / 74, 3) + 0.26 * n01((x + 0.5 * z) / 8, (z - 0.5 * x) / 23, 4) + 0.12 * n01(x / 3, z / 3, 5) + 0.16 * smooth(60, 260, Math.hypot(x, z)) - 0.42 * Math.exp(-(((x - AT[0]) / 46) ** 2 + ((z - AT[1] - 6) / 36) ** 2)) + tongue(x, z)),
    ridgeA: [number, number][] = [[-70, 10], [-48, -10], [-40, -34], [-52, -62], [-46, -96], [-20, -130], [10, -150], [60, -190], [130, -260]], ridgeB: [number, number][] = [[62, 12], [58, -14], [70, -48], [96, -76], [150, -100]],
    hills = (x: number, z: number) => { const r = Math.hypot(x, z); return r < 900 ? 0 : smooth(900, 1500, r) * Math.max(0, 300 * (1 - Math.abs(n01(x / 420, z / 420, 41) - 0.5) * 2) ** 1.7 + 110 * n01(x / 130, z / 130, 42) - 60); },
    // (bergs that were caught when it froze: steep sides, flat tops a little askew)
    BERGS = [[-210, -330, 62, 34, 0.4], [140, -470, 86, 46, -0.3], [330, -360, 50, 26, 0.7], [-60, -760, 120, 70, 0.1], [-420, -620, 90, 52, 1.1]], berg = (x: number, z: number) => { let h = 0; for (const [bx, bz, r, H, a] of BERGS) { const u = (x - bx) * Math.cos(a) + (z - bz) * Math.sin(a), v = -(x - bx) * Math.sin(a) + (z - bz) * Math.cos(a), d = Math.hypot(u / r, v / (0.62 * r)) + 0.36 * (n01(x / (r * 0.34), z / (r * 0.34), 44) - 0.5) + 0.1 * (n01(x / 9, z / 9, 45) - 0.5); if (d < 1.1) h = Math.max(h, H * (1 + 0.32 * (u / r) + 0.14 * (n01(x / 24, z / 24, 46) - 0.5)) * smooth(1.0, 0.86, d) + 0.16 * H * smooth(1.1, 1.0, d)); } return h; },
    y = (x: number, z: number) => 0.32 * drift(x, z) + 0.05 * (n01(x / 5, z / 5, 6) - 0.5) + hills(x, z) + berg(x, z);
  const cs = Math.cos(GO), sn = Math.sin(GO);
  return { name: "What passes beneath",
    stage: {
      camera: { at: eye, look, fov: 50 }, sun: { ...SUN, color: "#ffd9a2", power: 5.2, reach: 130, centre: [0, 0, -50] },
      sky: { top: "#3c78b4", low: "#f3dcc4", glow: "#ffd9a0", glowPower: 0.8, clouds: 0.25, cloudColor: "#fff0dc", cloudShade: "#c0b4cc" }, ambient: { sky: "#7ea6e0", ground: "#8fb6cc", power: 1.25 },
      air: { color: "#c0d0e4", glow: "#ffdfb4", density: 0.0006, base: 0, fall: 80, start: 60, sky: 0.1 },
      ground: { y, far: 2600, fine: [250, 1500, 4.5], grain: 0.2, colour: (x, z, h, sl) => (Math.hypot(x, z) < 900 && h > 1 ? mix(SNOW, mix(hex("#4fb0cc"), hex("#a6e2ea"), n01(x / 9 + h / 3, h / 5, 47)), smooth(0.5, 1.2, sl)) : h > 6 ? mix(hex("#7f93b4"), SNOW, smooth(20, 160, h + 60 * (n01(x / 60, z / 60, 43) - 0.5))) : mix(CLEAR, SNOW, smooth(0.4, 0.58, drift(x, z) + 0.12 * (n01(x / 1.1 + z / 2.4, z / 3.2, 7) - 0.5)))),
        paint: clearIce({ sky: "#f0d8bc", high: "#4a86c0", sun: sunOf(SUN.az, SUN.el), sunColour: "#ffcf94",
          decl: `// a great body from above: how far along it (0 its nose, 1 its tail), how far to its side, in its own lengths
            float half1(float u){ return u < 0.0 || u > 1.0 ? 0.0 : 0.112 * pow(clamp(u / 0.3, 0.0, 1.0), 0.42) * (1.0 - smoothstep(0.3, 0.96, u) * 0.9); }
            vec3 body(vec2 q){ q -= vec2(${AT[0].toFixed(1)}, ${AT[1].toFixed(1)}); q = vec2(q.x * ${cs.toFixed(4)} + q.y * ${(-sn).toFixed(4)}, q.x * ${sn.toFixed(4)} + q.y * ${cs.toFixed(4)}) / ${LONG.toFixed(1)}; float u = 0.5 - q.x, v = q.y - 0.045 * sin(u * 4.6 - 0.6); return vec3(u, v, half1(u)); }`,
          beneath: `{ vec3 b = body(q); float u = b.x, v = b.y, s = abs(v), soft = 0.011;
            float trunk = 1.0 - smoothstep(b.z - soft, b.z + soft, s); trunk *= step(-0.02, u) * step(u, 0.955);
            // its long flippers, laid back; its tail, wide and notched
            vec2 f = vec2(u - 0.27, s - 0.08), fd = normalize(vec2(0.62, 0.78)); float fa = dot(f, fd), fo = dot(f, vec2(-fd.y, fd.x)) + 0.35 * fa * fa * 2.0; float fin = (1.0 - smoothstep(-soft, soft, abs(fo) - 0.03 * (1.0 - 0.6 * fa / 0.26))) * step(-0.02, fa) * (1.0 - smoothstep(0.23, 0.265, fa));
            float tu = u - 0.945; float back1 = 0.05 + 0.02 * s / 0.14 - 0.035 * exp(-s * s / 0.0004), front1 = -0.03 + 0.42 * s; float tail = smoothstep(front1 - soft, front1 + soft, tu) * (1.0 - smoothstep(back1 - soft, back1 + soft + 0.0, tu - 0.18 * s)) * (1.0 - smoothstep(0.125, 0.14, s));
            float all = max(trunk, max(fin * 0.9, tail)), round1 = trunk > 0.0 ? sqrt(max(0.0, 1.0 - pow(s / max(b.z, 1e-3), 2.0))) : 0.62;
            // the light that comes down to it lies on its back; pale scars and spots; darkness under it
            float dark = 1.0 - smoothstep(0.0, 0.05, s - b.z - 0.0); vec3 skin = mix(vec3(0.02, 0.13, 0.17), vec3(0.17, 0.5, 0.52), pow(round1, 1.4) * (0.62 + 0.5 * fbm(vec2(u * 26.0, v * 40.0)))); skin += vec3(0.16, 0.26, 0.25) * smoothstep(0.66, 0.78, vn(vec2(u * 60.0, v * 60.0))) * round1; skin *= 0.75 + 0.5 * smoothstep(0.012, 0.0, abs(v)) * step(0.2, u);
            deep = mix(deep * (1.0 - 0.35 * dark * (1.0 - all)), skin, 0.86 * all); }` }) },
      grade: { exposure: 0.98, saturation: 1.1, contrast: 1.08, shadows: "#dfeaff", lights: "#fff6e8", vignette: 0.28 }, bloom: 0.9,
      film: { secs: 12, camera: () => ({ at: eye, look }), wind: 0.5, blow: [0.9, 0.3] },
    },
    build(s) {
      party(s, [-13, -20.8], 168, y, 1.5);
      heaped(s, ridgeA, { seed: 5, every: 0.62, big: [1.2, 6.5], y, wide: 6 }), heaped(s, ridgeB, { seed: 8, every: 0.75, big: [1.2, 6], y, wide: 5 });
    },
    flows: () => [chaff({ n: 260, at: [0, 6, -20], box: [50, 12, 40], colour: "#ffffff", size: 0.04 })] };
}

// ---- 2. The storm that froze.
/** A wave that breaks, turned to ice: `along` it (0 to 1), how high, how far it leans over. A sheet from its back over the crest and down inside its curl; spray hangs from its lip as icicles. */
function breaker(o: { seed: number; at: (u: number) => V3; go: (u: number) => [number, number]; high: (u: number) => number; curl: (u: number) => number; n?: number; /** Its far end (u = 1) is broken off and shows. */ end?: boolean; /** Where we stand and where the sun is: its light comes through where the ice is thin. */ eye: V3; sun: V3 }): MeshData[] {
  const m = new Mesh("foliage"), glow = new Mesh("beam" as never), gl: number[][] = [], R = rng(o.seed), U = o.n ?? 120, V = 50, DEEP = hex("#1c7690"), MID = hex("#3fb2be"), THIN = hex("#a8efe2"), WHITE = hex("#f4fafb"), ids: number[][] = [], tips: { p: V3; d: V3; w: number }[] = [];
  // its shape across, for a height of 1: [toward where it breaks, up], from its back round the lip and down the face
  const prof = (v: number, c: number): [number, number] => {
    const r = 0.13 + 0.13 * c, xs = 1.2 + 1.5 * c, turn = (72 + 74 * c) * rad, lipX = (a: number) => -0.2 + r * xs * Math.sin(a), lipY = (a: number) => 0.98 - r * (1 - Math.cos(a)) - 0.1 * c * Math.sin(Math.min(a, 1.5708));
    if (v < 0.42) { const s = v / 0.42; return [-2.3 + 2.1 * s, 0.98 * smooth(0, 1, s) ** 1.15]; }
    if (v < 0.66) { const a = ((v - 0.42) / 0.24) * turn; return [lipX(a), lipY(a)]; }
    // (from the lip's edge back in under it, down the hollow and out along the foot)
    const s = (v - 0.66) / 0.34, x0 = lipX(turn), y0 = lipY(turn), q1: [number, number] = [-0.52 - 0.25 * c, y0 + 0.16 * c], q2: [number, number] = [-0.5 - 0.1 * c, 0.02], q3: [number, number] = [0.85, -0.1], w = [(1 - s) ** 3, 3 * s * (1 - s) ** 2, 3 * s * s * (1 - s), s ** 3]; return [w[0] * x0 + w[1] * q1[0] + w[2] * q2[0] + w[3] * q3[0], w[0] * y0 + w[1] * q1[1] + w[2] * q2[1] + w[3] * q3[1]];
  };
  const P = (u: number, v: number): V3 => { const h = o.high(u), c = o.curl(u), [a, b] = prof(v, c), p = o.at(u), g = o.go(u), rib = 0.045 * h * (n01(u * 60, v * 3, o.seed) - 0.5) * smooth(0.45, 0.8, v) + 0.03 * h * (n01(u * 24, v * 7, o.seed + 1) - 0.5); return [p[0] + g[0] * (a * h + rib), p[1] + b * h + rib * 0.6, p[2] + g[1] * (a * h + rib)]; };
  for (let i = 0; i <= U; i++) { const u = i / U, c1 = o.curl(u); ids.push(Array.from({ length: V + 1 }, (_, j) => { const v = j / V, p = P(u, v), a = P(Math.min(1, u + 0.004), v), a0 = P(Math.max(0, u - 0.004), v), b = P(u, Math.min(1, v + 0.01)), b0 = P(u, Math.max(0, v - 0.01)); const e: V3 = [a[0] - a0[0], a[1] - a0[1], a[2] - a0[2]], f: V3 = [b[0] - b0[0], b[1] - b0[1], b[2] - b0[2]], n = norm([e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]), up = v < 0.4 ? (n[1] < 0 ? -1 : 1) : 0, N: V3 = up ? [n[0] * up, n[1] * up, n[2] * up] : n,
        streak = n01(u * 90, v * 2.2, o.seed + 2), top = Math.exp(-(((v - 0.5) / 0.15) ** 2)), low = smooth(0.72, 1, v), snow = smooth(0.36, 0.1, v) * 0.95 + smooth(0.52, 0.78, streak) * smooth(0.5, 0.62, v) * (1 - low) * 0.5 + top * smooth(0.45, 0.8, n01(u * 40, v * 5, o.seed + 3)) * 0.8;
      const dim = 1 - 0.22 * c1 * smooth(0.6, 0.72, v) * smooth(1.02, 0.86, v); return m.v(p, tone(mix(mix(mix(MID, DEEP, low * 0.95 + 0.35 * smooth(0.62, 0.25, streak)), THIN, 0.85 * top), WHITE, clamp(snow)), dim), N); }));
    gl.push(Array.from({ length: V + 1 }, (_, j) => { const v = j / V, p = P(u, v), d = norm([p[0] - o.eye[0], p[1] - o.eye[1], p[2] - o.eye[2]]), mu = Math.max(0, d[0] * o.sun[0] + d[1] * o.sun[1] + d[2] * o.sun[2]), thin = smooth(0.4, 0.5, v) * smooth(0.98, 0.6, v), g = thin * (0.24 * mu ** 2 + 0.7 * mu ** 10 + 0.5 * mu ** 60) * (0.55 + 0.75 * n01(u * 70, v * 3, o.seed + 7)); return glow.v([p[0] - d[0] * 0.12, p[1] - d[1] * 0.12, p[2] - d[2] * 0.12], mix([0, 0, 0], mix(hex("#1fa89a"), hex("#f0ffd0"), clamp(0.9 * mu ** 60 * thin)), clamp(g)), [0, 1, 0]); })); const c = o.curl(u); if (c > 0.2) for (let k = 0; k < 3; k++) tips.push({ p: P(clamp(u + (R() - 0.5) / U), 0.5 + 0.13 * R()), d: [o.go(u)[0], 0, o.go(u)[1]], w: o.high(u) * (0.035 + 0.12 * R() * R()) * c }); }
  for (let i = 0; i < U; i++) for (let j = 0; j < V; j++) m.quad(ids[i][j], ids[i + 1][j], ids[i + 1][j + 1], ids[i][j + 1]), j > V * 0.38 && glow.quad(gl[i][j], gl[i + 1][j], gl[i + 1][j + 1], gl[i][j + 1]);
  // fingers of spray that reach out from its lip and bend down
  for (const q of tips) { const L = q.w * (1.5 + 1.6 * R()), n = 5, S = 5, r0 = q.w * 0.3, out = 0.35 + 0.75 * R(), side = 0.5 * (R() - 0.5); let was: number[] = []; for (let k = 0; k <= S; k++) { const t = k / S, c: V3 = [q.p[0] + (q.d[0] * out - q.d[2] * side) * L * (t - 0.25 * t * t), q.p[1] + 0.08 * q.w - L * (0.15 * t + 0.95 * t * t), q.p[2] + (q.d[2] * out + q.d[0] * side) * L * (t - 0.25 * t * t)], r = r0 * (1 - t) ** 0.8 + 0.01, ring = Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU, e: V3 = [Math.cos(a), 0.5 * Math.sin(a), Math.sin(a)]; return m.v([c[0] + e[0] * r, c[1] + e[1] * r, c[2] + e[2] * r], mix(THIN, WHITE, 0.25 + 0.75 * t), norm(e)); }); if (k) for (let i = 0; i < n; i++) m.quad(was[i], was[(i + 1) % n], ring[(i + 1) % n], ring[i]); was = ring; } }
  // where it was broken off one looks at its section: old ice, in layers
  if (o.end) { const row = (v: number, k: number) => { const p = P(1, v); const w = k / 28, lay = n01(w * 9 + 0.8 * n01(v * 5, 2, o.seed), v * 3, o.seed + 4), vein = (a: number, b: number, q: number) => { const e = n01(a, b, q); return smooth(0.045, 0.0, Math.abs(e - 0.5)); }, cut = Math.max(vein(w * 5 + v * 9, v * 14, o.seed + 5), 0.7 * vein(w * 11, v * 22 + w * 6, o.seed + 6)); return m.v(p, mix(mix(mix(DEEP, MID, smooth(0.25, 0.75, lay)), hex("#d8f2f4"), 0.62 * cut), THIN,  0.55 * smooth(0.25, 0.5, v) * smooth(0.75, 0.55, v)), norm([o.at(1)[0] - o.at(0.98)[0], 0, o.at(1)[2] - o.at(0.98)[2]])); }, H = V / 2, K = 28; let was: number[] = []; for (let j = 0; j <= H; j++) { const a = P(1, j / V), b = P(1, 1 - j / V), ring = Array.from({ length: K + 1 }, (_, k) => { const w = k / K, id = row(lerp(j / V, 1 - j / V, w), k); [0, 1, 2].forEach((q) => (m.pos[id * 3 + q] = lerp(a[q], b[q], w))); return id; }); if (j) for (let k = 0; k < K; k++) m.quad(was[k], was[k + 1], ring[k + 1], ring[k]); was = ring; } }
  return [m.done(), glow.done()];
}
function waves(): View {
  const SUN = { az: -12, el: 4.6 }, SD = sunOf(-12, 4.6), eye: V3 = [8, 3.6, 34], look: V3 = [9.5, 11, -40];
  // the swell: rows of steep hills of ice, one behind the other, each with its own bend; and the great breakers on them
  const line = (pts: [number, number][]) => (u: number): V3 => { const t = u * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(t)), f = t - i, g = (k: number) => pts[clamp(k, 0, pts.length - 1)], c = (j: 0 | 1) => { const [a, b, d, e] = [g(i - 1)[j], g(i)[j], g(i + 1)[j], g(i + 2)[j]]; return 0.5 * (2 * b + (d - a) * f + (2 * a - 5 * b + 4 * d - e) * f * f + (3 * b - a - 3 * d + e) * f ** 3); }; return [c(0), -0.6, c(1)]; },
    toward = (at: (u: number) => V3, side: number) => (u: number): [number, number] => { const a = at(Math.max(0, u - 0.01)), b = at(Math.min(1, u + 0.01)), l = Math.hypot(b[0] - a[0], b[2] - a[2]); return [(-(b[2] - a[2]) / l) * side, ((b[0] - a[0]) / l) * side]; },
    A = line([[-160, -56], [-114, -80], [-70, -98], [-28, -106], [10, -94], [34, -68], [41, -38], [35, -12]]), B = line([[-130, -26], [-100, -40], [-72, -44], [-50, -38], [-37, -24]]), C = line([[-60, -210], [-16, -196], [26, -214], [70, -252], [120, -270]]), D = line([[-190, -300], [-120, -330], [-40, -330], [50, -372], [150, -390], [240, -380]]),
    far = (x: number, z: number) => { const r = Math.hypot(x, z - 26); return smooth(190, 340, r) * Math.max(0, 15 * (1 - Math.abs(n01((x + 0.4 * z) / 130, (z - 0.2 * x) / 46, 51) - 0.5) * 2) ** 2.2 + 3 * n01(x / 24, z / 14, 52) - 3); },
    y = (x: number, z: number) => 0.7 * (n01(x / 16, z / 22, 53) - 0.5) + 0.25 * (n01(x / 4, z / 7, 54) - 0.5) + far(x, z), clear = (x: number, z: number) => smooth(0.49, 0.46, 0.7 * n01((x - 0.3 * z) / 9, (z + 0.3 * x) / 30, 55) + 0.3 * n01(x / 3, z / 6, 56));
  return { name: "The storm that froze",
    stage: {
      camera: { at: eye, look, fov: 50 }, sun: { ...SUN, color: "#ffc58a", power: 7.5, reach: 120, centre: [0, 6, -50], disc: 1.3 },
      sky: { top: "#5a78c8", low: "#ffd2b0", glow: "#ffb878", glowPower: 1.0, clouds: 0.34, cloudColor: "#ffdcc0", cloudShade: "#b692b4" }, ambient: { sky: "#a2aed4", ground: "#b4b4c8", power: 1.4 },
      air: { color: "#c4b4cc", glow: "#ffc896", density: 0.0016, base: 0, fall: 40, start: 40, sky: 0.12, shafts: 0.0008, focus: 4 },
      ground: { y, far: 1600, fine: [150, 700, 2.4], grain: 0.2, colour: (x, z, h, sl) => mix(mix(SNOW, CLEAR, clear(x, z) * smooth(260, 60, Math.hypot(x, z))), hex("#3f9fb4"), 0.8 * smooth(0.35, 0.9, sl)),
        paint: clearIce({ sky: "#ffd0ac", high: "#6a86cc", sun: sunOf(SUN.az, SUN.el), sunColour: "#ffbe80" }) },
      grade: { exposure: 0.98, saturation: 1.08, contrast: 1.08, shadows: "#e0e6ff", lights: "#fff4e6", vignette: 0.3 }, bloom: 1.0,
      film: { secs: 12, camera: () => ({ at: eye, look }), wind: 0.6, blow: [0.9, 0.3] },
    },
    build(s) {
      const bulge = (u: number, k: number, a: number) => smooth(0, 0.12, u) * smooth(1, 0.8, u) * (0.72 + 0.5 * n01(u * 5.2, k, 57)) * a;
      s.add(breaker({ eye, sun: SD, seed: 1, at: A, go: toward(A, 1), high: (u) => lerp(8, 28, smooth(0.0, 0.95, u)) * (0.92 + 0.16 * n01(u * 5, 1, 57)), curl: (u) => smooth(0.2, 0.85, u), n: 260, end: true }), { tag: "waveA" });
      s.add(breaker({ eye, sun: SD, seed: 2, at: B, go: toward(B, 1), high: (u) => 2 + 8.5 * smooth(0, 0.9, u), curl: (u) => 0.85 * smooth(0.2, 0.8, u), end: true }), { tag: "waveB" });
      s.add(breaker({ eye, sun: SD, seed: 3, at: C, go: toward(C, -1), high: (u) => 3 + bulge(u, 3, 19), curl: (u) => 0.6 * smooth(0.1, 0.4, u) * smooth(1, 0.6, u) }), { tag: "waveC" });
      s.add(breaker({ eye, sun: SD, seed: 4, at: D, go: toward(D, -1), high: (u) => 4 + bulge(u, 4, 26), curl: (u) => 0.7 * smooth(0.1, 0.4, u) * smooth(1, 0.6, u) }), { tag: "waveD" });
      party(s, [4.5, -10], 14, y, 1.3, ["#8c8078", "#c0b0a0", "#5c5454", "#a08c78"], false, 2.7);
      const R = rng(12); for (const [i, [x, z, L]] of [[17.5, 14, 3.4], [20, 11.5, 2.2], [15.4, 10.6, 1.4], [-13, 12, 2.4], [-15.6, 9.4, 1.5]].entries()) for (const m of slab(700 + i, L, 0.22 * L, { snow: i % 2 ? 0.8 : 0 })) s.add(m, { at: [x, y(x, z) + 0.22 * L, z], turn: 50 * i, lean: [14 - 9 * i, 30 - 12 * i], tag: "slabs" });
      for (let i = 0; i < 46; i++) { const u = R(), a = A(u), g = toward(A, 1)(u), f = 13 + 9 * R(), x = a[0] + g[0] * f, z = a[2] + g[1] * f; if (Math.hypot(x - eye[0], z - eye[2]) < 9) continue; for (const m of slab(300 + i, 0.8 + 3 * R() ** 2, 0.5 + 0.5 * R(), { snow: R() < 0.5 ? 0.8 : 0 })) s.add(m, { at: [x, y(x, z) + 0.15, z], turn: R() * 360, lean: [40 * (R() - 0.5), 50 * (R() - 0.3)], tag: "slabs" }); }
    },
    flows: () => [chaff({ n: 420, at: [0, 7, -8], box: [40, 12, 40], colour: "#fff0e0", size: 0.03 })] };
}

// ---- 3. Held fast, night.
/** A ship of three masts, `L` long, its sails furled, frozen in: lamps behind its stern windows, ice on its yards. */
function ship(L: number): MeshData[] {
  const m = new Mesh("solid"), e = new Mesh("emissive"), R = rng(3), N = 40, M = 11, k = L / 34, OAK = hex("#6a4632"), TAR = hex("#33262a"), OCHRE = hex("#b07a3c"), RED = hex("#8c3428"), ICE = hex("#dfeefa"), pt = (u: number, v: number, side: number): V3 => { // (u: 0 stern, 1 bow; v: 0 keel, 1 rail)
      const x = (u - 0.46) * L, full = Math.sin(Math.PI * Math.min(1, u * 0.86 + 0.17)) ** 0.55 * (u > 0.72 ? 1 - ((u - 0.72) / 0.28) ** 2.2 : 1), sheer = 1.4 * k * (2 * u - 0.95) ** 2 + (u < 0.24 ? 2.0 * k * smooth(0.24, 0.2, u) : 0), h = lerp(-1.6 * k, 4.4 * k + sheer, v), w = 4.2 * k * full * (0.18 + 0.82 * Math.sin(Math.min(1, v * 1.25) * 1.5708) ** 0.7) * (1 - 0.13 * smooth(0.65, 1, v)); return [x + (u > 0.9 ? 1.6 * k * v * (u - 0.9) * 10 : 0), h, w * side]; };
  for (const side of [1, -1]) { const ids = Array.from({ length: N + 1 }, (_, i) => Array.from({ length: M * 2 + 1 }, (_, j) => { const u = i / N, v = j / (M * 2), p = pt(u, v, side), a = pt(Math.min(1, u + 0.01), v, side), b = pt(Math.max(0, u - 0.01), v, side), c = pt(u, Math.min(1, v + 0.02), side), d = pt(u, Math.max(0, v - 0.02), side), s1: V3 = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], s2: V3 = [c[0] - d[0], c[1] - d[1], c[2] - d[2]]; let n = norm([s1[1] * s2[2] - s1[2] * s2[1], s1[2] * s2[0] - s1[0] * s2[2], s1[0] * s2[1] - s1[1] * s2[0]]); if (n[2] * side < 0) n = [-n[0], -n[1], -n[2]]; const col = v < 0.42 ? mix(TAR, ICE, 0.5 * smooth(0.4, 0.2, v)) : v > 0.72 && v < 0.8 ? OCHRE : v > 0.93 ? RED : OAK; return m.v(p, tone(col, (j % 2 ? 0.78 : 1.08) * (0.86 + 0.28 * n01(u * 30, v * 9, 81))), n); }));
    for (let i = 0; i < N; i++) for (let j = 0; j < M * 2; j++) m.quad(ids[i][j], ids[i + 1][j], ids[i + 1][j + 1], ids[i][j + 1]);
    // ports along its side, a few with a lamp behind
    for (let i = 0; i < 9; i++) { const u = 0.27 + i * 0.062, on = [1, 2, 5, 6].includes(i), q = [[-0.008, 0.62], [0.008, 0.62], [0.008, 0.685], [-0.008, 0.685]].map(([a, b]) => { const p = pt(u + a, b, side); return (on ? e : m).v([p[0], p[1], p[2] + 0.05 * side], on ? hex("#e88a34") : hex("#1c1416"), [0, 0, side]); }); (on ? e : m).quad(q[0], q[1], q[2], q[3]); } }
  // the deck, under snow; the flat stern with its two rows of windows
  const deck = Array.from({ length: N + 1 }, (_, i) => [1, -1].map((s) => { const p = pt(i / N, 0.9, s); return m.v([p[0], p[1], p[2] * 0.98], ICE, [0, 1, 0]); })); for (let i = 0; i < N; i++) m.quad(deck[i][0], deck[i + 1][0], deck[i + 1][1], deck[i][1]);
  const st = Array.from({ length: 15 }, (_, j) => [-1, 1].map((s) => { const p = pt(0, j / 14, s); return m.v([p[0], p[1], p[2]], j > 11 ? RED : OAK, [-1, 0, 0]); })); for (let j = 0; j < 14; j++) m.quad(st[j][0], st[j][1], st[j + 1][1], st[j + 1][0]);
  for (const [v, n] of [[0.66, 5], [0.84, 5]] as const) for (let i = 0; i < n; i++) { const p = pt(0, v, 1), z = ((i + 0.5) / n - 0.5) * 1.7 * p[2], a = 0.12 * p[2], q = [[-a, -0.42 * k], [a, -0.42 * k], [a, 0.42 * k], [-a, 0.42 * k]].map(([b, c]) => e.v([p[0] - 0.06, p[1] + c, z + b], hex("#c4742c"), [-1, 0, 0])); e.quad(q[0], q[1], q[2], q[3]); }
  const pole = (a: V3, b: V3, r0: number, r1: number, col: V3, n = 7) => { const d = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), s = norm(Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [d[2], 0, -d[0]]), t: V3 = [d[1] * s[2] - d[2] * s[1], d[2] * s[0] - d[0] * s[2], d[0] * s[1] - d[1] * s[0]], ring = (c: V3, r: number) => Array.from({ length: n }, (_, i) => { const w = (i / n) * TAU, q: V3 = [s[0] * Math.cos(w) + t[0] * Math.sin(w), s[1] * Math.cos(w) + t[1] * Math.sin(w), s[2] * Math.cos(w) + t[2] * Math.sin(w)]; return m.v([c[0] + q[0] * r, c[1] + q[1] * r, c[2] + q[2] * r], q[1] > 0.55 && n > 4 ? ICE : col, q); }), A1 = ring(a, r0), B1 = ring(b, r1); for (let i = 0; i < n; i++) m.quad(A1[i], A1[(i + 1) % n], B1[(i + 1) % n], B1[i]); };
  const MASTS = [[-9.4, 19, 0.24], [0.8, 25, 0.3], [10.2, 21.5, 0.27]].map(([x, h, r]) => [x * k, h * k, r * k]), ROPE = hex("#5a5058");
  for (const [x, h, r] of MASTS) { pole([x, 3 * k, 0], [x - 0.02 * h, h, 0], r, r * 0.4, hex("#5e4434")); for (const [f, w] of [[0.42, 6.4], [0.64, 5], [0.83, 3.4]]) { const yy = h * f, W = w * k, xx = x - 0.02 * yy, ti = 0.05 * (R() - 0.5) * W; pole([xx + 0.3 * k, yy - ti, -W], [xx + 0.3 * k, yy + ti, W], 0.11 * k, 0.11 * k, hex("#4c382e")); // the sail, rolled up under its yard, sagging between its ties; ice hangs from it
        const S = 22; let was: number[] = []; for (let i = 0; i <= S; i++) { const s = (i / S - 0.5) * 2, rr = k * (0.34 * (1 - Math.abs(s) ** 3 * 0.75)) * (i % 4 === 0 ? 0.62 : 1), c: V3 = [xx + 0.36 * k, yy + ti * s - 0.2 * k - rr * 0.4, s * W * 0.93], ring = Array.from({ length: 7 }, (_, j) => { const a = (j / 7) * TAU; return m.v([c[0] + Math.cos(a) * rr, c[1] + Math.sin(a) * rr, c[2]], mix(hex("#a89a94"), ICE, smooth(0.1, 0.8, Math.sin(a))), [Math.cos(a), Math.sin(a), 0]); }); if (i) for (let j = 0; j < 7; j++) m.quad(was[j], was[(j + 1) % 7], ring[(j + 1) % 7], ring[j]); was = ring; if (R() < 0.8) pole([c[0], c[1] - rr * 0.7, c[2]], [c[0], c[1] - rr - (0.4 + 1.5 * R() ** 2) * k, c[2]], 0.05 * k, 0.005, ICE, 4); } }
    for (const side of [1, -1]) for (const d of [-1.6, -0.6, 0.5, 1.5]) pole([x + d * k, 4.7 * k, 3.6 * k * side], [x - 0.012 * h, h * 0.63, 0.1 * side], 0.028 * k, 0.02 * k, ROPE, 3); }
  pole([15.5 * k, 5.6 * k, 0], [24 * k, 9.4 * k, 0], 0.24 * k, 0.1 * k, hex("#5e4434")); const tops = MASTS.map(([x, h]): V3 => [x - 0.02 * h, h * 0.96, 0]); pole(tops[0], tops[1], 0.02 * k, 0.02 * k, ROPE, 3), pole(tops[1], tops[2], 0.02 * k, 0.02 * k, ROPE, 3), pole(tops[2], [23.6 * k, 9.2 * k, 0], 0.02 * k, 0.02 * k, ROPE, 3), pole([tops[2][0], tops[2][1] * 0.66, 0], [20 * k, 7.6 * k, 0], 0.02 * k, 0.02 * k, ROPE, 3);
  return [m.done(), e.done()];
}
/** A long thin crack over clear ice, that forks: a strip that lies on it. */
function cracks(seed: number, from: [number, number][], y: number): MeshData {
  const m = new Mesh("solid"), R = rng(seed), C = hex("#8fc4cc"), run = (x: number, z: number, a: number, w: number, n: number) => { let was: number[] | null = null; for (let i = 0; i < n; i++) { const ww = w * (0.35 + 0.9 * R()) * (1 - (i / n) ** 3), c = [-Math.sin(a) * ww, Math.cos(a) * ww], row = [m.v([x + c[0], y, z + c[1]], C, [0, 1, 0]), m.v([x - c[0], y, z - c[1]], C, [0, 1, 0])]; if (was) m.quad(was[0], was[1], row[1], row[0]); was = row; if (w > 0.02 && R() < 0.09) run(x, z, a + (R() < 0.5 ? 1 : -1) * (0.5 + 0.6 * R()), w * 0.55, Math.floor(n * 0.5)); a += 1.0 * (R() - 0.5) * (R() < 0.3 ? 1.3 : 0.4); const L = 0.4 + 1.1 * R(); (x += Math.cos(a) * L), (z += Math.sin(a) * L); } };
  for (const [i, [x, z]] of from.entries()) run(x, z, [-1.2, -2.2, -0.5, -1.7, 2.9, -2.8][i % 6], 0.028, 95);
  return m.done();
}
function held(): View {
  const eye: V3 = [-9, 2.5, 31], look: V3 = [1.5, 10.2, -20], AT: [number, number] = [10, -19], LONG = 36, TURN = 27, th = TURN * rad, onShip = (x: number, z: number): [number, number] => { const dx = x - AT[0], dz = z - AT[1]; return [dx * Math.cos(th) - dz * Math.sin(th), dx * Math.sin(th) + dz * Math.cos(th)]; },
    snow = (x: number, z: number) => { const [u, v] = onShip(x, z), hull = Math.hypot(u / 21, v / 7.5); return Math.max(smooth(0.5, 0.62, 0.7 * n01((x + 0.6 * z) / 12, (z - 0.6 * x) / 40, 61) + 0.3 * n01(x / 3.5, z / 6, 62) - 0.2 * Math.exp(-(((x + 5) / 15) ** 2 + ((z - 8) / 17) ** 2)) + 0.14 * smooth(70, 200, Math.hypot(x, z))), smooth(1.5, 1.05, hull + 0.3 * (n01(x / 4, z / 4, 63) - 0.5))); },
    hills = (x: number, z: number) => { const r = Math.hypot(x, z); return r < 420 ? 0 : smooth(420, 800, r) * Math.max(0, 190 * (1 - Math.abs(n01(x / 260, z / 260, 64) - 0.5) * 2) ** 1.8 + 60 * n01(x / 80, z / 80, 65) - 40); },
    y = (x: number, z: number) => { const s = snow(x, z), [u, v] = onShip(x, z), hull = Math.hypot(u / 20, v / 6.6); return lerp(-0.4, 0.14 + 0.12 * n01(x / 3, z / 5, 66), s) + 1.3 * smooth(1.4, 0.8, hull) * (0.6 + 0.8 * n01(x / 3, z / 3, 67)) + hills(x, z); };
  const LIT = [-4.2, 1.4, 5.5] as V3;
  return { name: "Held fast",
    stage: {
      camera: { at: eye, look, fov: 48 }, sun: { az: 105, el: 30, color: "#9cc0e8", power: 0.9, reach: 60, centre: [6, 6, -16] },
      sky: { top: "#071428", low: "#1c3c56", stars: 1.0, aurora: { power: () => 1.35, low: "#4ff0a8", high: "#9a5ae8" } }, ambient: { sky: "#4a86a4", ground: "#22384c", power: 0.75 }, fills: [{ az: -10, el: 55, color: "#5ae8b0", power: 0.4 }],
      air: { color: "#17384e", density: 0.0007, base: 0, fall: 160, start: 40, sky: 0.08 },
      water: { level: 0, shallow: "#10303e", deep: "#08202e", ripple: 0.05, size: 420, grade: 2, foam: 0, breeze: 0, rings: 0 },
      lamps: [{ at: LIT, color: "#ff9a4a", power: 26, reach: 26 }, { at: [AT[0] - 0.55 * LONG * Math.cos(th) * 0.95, 5.5, AT[1] + 0.55 * LONG * Math.sin(th) * 0.95], color: "#ff9a4a", power: 60, reach: 26 }, { at: [AT[0] - 2, 4, AT[1] + 9], color: "#ff9a4a", power: 24, reach: 20 }],
      ground: { y, far: 1500, fine: [380, 860, 4], grain: 0.3, colour: (x, z, h, sl) => (h > 8 ? mix(hex("#5c6f8c"), SNOW, smooth(1.4, 0.7, sl)) : SNOW) },
      grade: { exposure: 1.5, saturation: 1.06, contrast: 1.08, shadows: "#d6ecff", lights: "#fff2e0", vignette: 0.34 }, bloom: 1.25, ao: 0.8,
      film: { secs: 12, camera: () => ({ at: eye, look }), wind: 0.25, blow: [0.9, 0.3] },
    },
    build(s) {
      s.add(ship(LONG), { at: [AT[0], 0.6, AT[1]], turn: TURN, lean: [11, 3.5], tag: "ship" });
      s.add(cracks(5, [[-14, 26], [-2, 22], [6, 14], [-20, 6], [14, 6], [-30, -10]], 0.012), { shadow: false, tag: "cracks" });
      const rim = Array.from({ length: 26 }, (_, i): [number, number] => { const a = (i / 25) * TAU, u = Math.cos(a) * 21.5, v = Math.sin(a) * 6.4; return [AT[0] + u * Math.cos(th) + v * Math.sin(th), AT[1] - u * Math.sin(th) + v * Math.cos(th)]; });
      heaped(s, rim, { seed: 9, every: 0.85, big: [0.9, 4.4], y, wide: 2.4 }), heaped(s, [[-60, -30], [-34, -40], [-14, -52], [20, -66], [60, -62], [100, -80]], { seed: 10, every: 1, big: [1, 4.5], y, wide: 4 });
      party(s, [-6.6, 6.2], 32, y, 1.15, ["#b8b0a8", "#e0d8cc", "#8a8078", "#c8b8a4"], true);
    },
    flows: () => [halos({ n: 2, colour: "#ff9a4a", at: (i) => ({ p: [[AT[0] - 17.5 * Math.cos(th), 5.4, AT[1] + 17.5 * Math.sin(th)] as V3, LIT][i], r: [7, 3][i], k: 0.07 }) }), chaff({ n: 160, at: [0, 5, 6], box: [24, 8, 24], colour: "#d8f0f4", size: 0.018 })] };
}

const VIEWS: Record<string, () => View> = { beneath, waves, ship: held };
const scene = (view: string): Stage => { const v = (VIEWS[view] ?? beneath)(); return { name: v.name, ...v.stage, build: v.build, flows: v.flows }; };
export default scene;
void clamp; void TAU; void tone; void norm; void mist;

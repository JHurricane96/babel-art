// A river of small birds: thousands that fly as one along a way, as starlings do, twisting and flashing pale as they bank. And
// the leaves they lift. All of it is worked out on the graphics card from the moment alone (flow.ts), so a film can start anywhere.
import * as THREE from "three";
import { clamp, lerp, rng, type V3 } from "../models/mesh";
import { EYE, flowing, type Live } from "./flow";
import { blade } from "./leaves";
import { lin } from "./stage";

/** A smooth way through the air: `w` how wide the flock is there (m). */
export type Way = { p: V3; w: number }[];
/** Points along it, evenly spaced, and how long it is. */
export function along(way: Way, n = 1024) {
  const pts: { p: V3; w: number; s: number }[] = [];
  for (let i = 0; i < way.length - 1; i++)
    for (let k = 0; k < 40; k++) {
      const t = k / 40, q = (j: number) => way[clamp(j, 0, way.length - 1)], [a, b, c, d] = [q(i - 1), q(i), q(i + 1), q(i + 2)],
        f = (g: (e: Way[0]) => number) => 0.5 * (2 * g(b) + (g(c) - g(a)) * t + (2 * g(a) - 5 * g(b) + 4 * g(c) - g(d)) * t * t + (3 * g(b) - g(a) - 3 * g(c) + g(d)) * t ** 3),
        p: V3 = [f((e) => e.p[0]), f((e) => e.p[1]), f((e) => e.p[2])], l = pts[pts.length - 1];
      pts.push({ p, w: f((e) => e.w), s: l ? l.s + Math.hypot(p[0] - l.p[0], p[1] - l.p[1], p[2] - l.p[2]) : 0 });
    }
  const long = pts[pts.length - 1].s, at = (s: number): { p: V3; w: number } => {
    let lo = 0, hi = pts.length - 2;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (pts[m].s <= s) lo = m; else hi = m - 1; }
    const a = pts[lo], b = pts[lo + 1], t = clamp((s - a.s) / Math.max(1e-6, b.s - a.s));
    return { p: [0, 1, 2].map((i) => lerp(a.p[i], b.p[i], t)) as V3, w: lerp(a.w, b.w, t) };
  };
  return { long, at, table: Array.from({ length: n }, (_, i) => at((i / (n - 1)) * long)) };
}

/** For a page that walks: `from` is added to every place (its origin moves; metres), and `lit` puts the page's own sun on things. A flock's
 * `sent` (metres added to `head`) can be set as the page goes on, to send the same birds along the same way again. */
interface Elsewhere {
  from?: { value: THREE.Vector3 };
  lit?: Parameters<typeof flowing>[1]["lit"];
}
/** `n` birds strung out over `span` metres, the first of them `head` metres along the way at 0 s, at `speed` metres a second. */
export function flock(o: { way: ReturnType<typeof along>; n: number; span: number; head: number; speed: number; size: number; back: string; belly: string; floor: number; seed?: number; sent?: { value: number } } & Elsewhere): Live {
  const R = rng(o.seed ?? 5), N = o.way.table.length,
    tex = new THREE.DataTexture(Float32Array.from(o.way.table.flatMap((q) => [...q.p, q.w])), N, 1, THREE.RGBAFormat, THREE.FloatType),
    pos: number[] = [], part: number[] = [], idx: number[] = [],
    v = (x: number, y: number, z: number, wing: number, side: number) => (pos.push(x, y, z), part.push(wing, side), pos.length / 3 - 1);
  tex.needsUpdate = true;
  // the body, nose to +x, a metre long; the tail forked; the wings, each an arm and a swept hand
  const rings: [number, number][] = [[0.5, 0.012], [0.4, 0.07], [0.22, 0.1], [0, 0.105], [-0.2, 0.07], [-0.32, 0.03]], S = 6,
    ids = rings.map(([x, r]) => Array.from({ length: S }, (_, k) => v(x, r * Math.sin((k / S) * 6.283), r * Math.cos((k / S) * 6.283), 0, 0)));
  for (let i = 1; i < rings.length; i++) for (let k = 0; k < S; k++) idx.push(ids[i - 1][k], ids[i - 1][(k + 1) % S], ids[i][(k + 1) % S], ids[i - 1][k], ids[i][(k + 1) % S], ids[i][k]);
  for (const z of [1, -1]) idx.push(v(-0.25, 0.02, 0.05 * z, 0, 0), v(-0.72, 0, 0.17 * z, 0, 0), v(-0.42, 0.01, 0, 0, 0));
  for (const z of [1, -1]) {
    const L: [number, number, number][] = [[0.2, 0.0, 0.07], [0.27, 0.36, 0], [0.14, 0.72, 0], [-0.22, 1.08, 0], [-0.08, 0.62, 0], [-0.1, 0.3, 0], [-0.14, 0.0, 0.05]], q = L.map(([x, w, y]) => v(x, y * 0.4, 0, w, z));
    idx.push(q[0], q[1], q[5], q[0], q[5], q[6], q[1], q[2], q[4], q[1], q[4], q[5], q[2], q[3], q[4]);
  }
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("wing", new THREE.Float32BufferAttribute(part, 2));
  g.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(pos.length).fill(1), 3));
  g.setIndex(idx);
  // (thickest a third of the way back, with a thin head and a long ragged tail)
  g.setAttribute("who", new THREE.InstancedBufferAttribute(Float32Array.from(Array.from({ length: o.n }, () => {
    const u = R(), d = u < 0.12 ? 0.12 * R() ** 0.6 : 0.1 + 0.9 * (0.5 * (R() + R())) ** 1.25;
    return [o.head - d * o.span, R(), R(), R()];
  }).flat()), 4));
  g.instanceCount = o.n;
  const [a, b] = [lin(o.back), lin(o.belly)], C = (c: THREE.Color) => `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`,
    mesh = flowing(g, {
      smear: 0.8,
      leafy: "0.9",
      lit: o.lit,
      uniforms: { wayT: { value: tex }, sent: o.sent ?? { value: 0 }, from: o.from ?? { value: new THREE.Vector3() } },
      decl: `attribute vec4 who; attribute vec2 wing; uniform highp sampler2D wayT; uniform float sent; uniform vec3 from; varying float vBack;
        vec4 wayAt(float s){ float u = clamp(s / ${o.way.long.toFixed(3)}, 0.0, 1.0) * ${(N - 1).toFixed(1)}; int i = int(u); return mix(texelFetch(wayT, ivec2(i, 0), 0), texelFetch(wayT, ivec2(min(i + 1, ${N - 1}), 0), 0), fract(u)); }
        float alongAt(float T){ return who.x + sent + ${o.speed.toFixed(3)} * T + 0.9 * sin(T * 0.8 + who.w * 40.0); }
        // the flock is a band more than a tube: it twists as it goes, swells and is drawn in, and waves run down it
        vec3 birdAt(float T){ float s = alongAt(T); vec4 w = wayAt(s); vec3 t = normalize(wayAt(s + 1.0).xyz - wayAt(s - 1.0).xyz + vec3(0.0, 0.0, 1e-5)), r = normalize(cross(t, vec3(0.0, 1.0, 0.0))), u = cross(r, t);
          float an = who.z * 6.2832 + 0.35 * sin(T * 1.3 + who.w * 60.0), tw = s * 0.075 + 0.7 * sin(T * 0.6 + s * 0.03), rad = sqrt(who.y) * w.w * (0.55 + 0.9 * vn3(vec3(s * 0.16 - T * 0.5, floor(who.z * 3.0) * 7.0, T * 0.2)));
          vec2 c = vec2(cos(an) * 1.35, sin(an) * 0.42) * rad; c = mat2(cos(tw), sin(tw), -sin(tw), cos(tw)) * c; c.y += 0.45 * w.w * sin(s * 0.32 - T * 2.6);
          vec3 p = w.xyz + r * c.x + u * c.y + 0.22 * vec3(sin(T * 3.7 + who.w * 51.0), sin(T * 4.3 + who.w * 77.0), sin(T * 3.1 + who.w * 93.0)); p.y = max(p.y, ${o.floor.toFixed(2)} + 0.7 * who.y); return p + from; }
        void whole(float T, vec3 q, out vec3 p, out vec3 n){ float s = alongAt(T), live = smoothstep(0.0, 3.0, s) * smoothstep(${o.way.long.toFixed(2)}, ${(o.way.long - 3).toFixed(2)}, s); vec3 c = birdAt(T), f = normalize(birdAt(T + 0.05) - c + vec3(1e-5, 0.0, 0.0));
          // they bank together, so that pale and dark run down the flock
          float roll = 1.0 * sin(s * 0.27 - T * 3.4 + who.w * 1.6) + 0.5 * sin(s * 0.11 + T * 1.7); vec3 r = normalize(cross(f, vec3(0.0, 1.0, 0.0))), u = cross(r, f); vec3 r2 = r * cos(roll) + u * sin(roll), u2 = cross(r2, f);
          float w = T * (19.0 + 5.0 * who.w) + who.w * 90.0, rest = smoothstep(0.1, 0.5, sin(T * 2.3 + who.w * 30.0)), up = mix(0.85 * sin(w), 0.22, rest), hand = mix(0.85 * sin(w - 0.9), 0.05, rest);
          float a1 = min(wing.x, 0.42), a2 = max(0.0, wing.x - 0.42); vec3 l = vec3(q.x - 0.12 * a2 * (1.0 - cos(hand)), q.y + a1 * sin(up) + a2 * sin(hand), q.z + wing.y * (a1 * cos(up) + a2 * cos(hand)));
          float k = ${o.size.toFixed(3)} * (0.85 + 0.35 * who.w) * live; p = c + (f * l.x + u2 * l.y + r2 * l.z) * k; n = wing.x > 0.0 ? u2 : normalize(f * 0.1 + u2 * q.y + r2 * q.z); }`,
      pose: `float k = deform > 0.0 ? clamp(0.45 - position.x + 0.55 * wing.x * wing.x, 0.0, 1.4) : 0.0; whole(T - 0.05 * deform * sqrt(pace) * k, position, p, n); wetK = deform > 0.0 ? smoothstep(0.35, 1.0, k) : 1.0; a = position + who.w * 31.0;`,
      // blue above, pale below
      tint: `{ float s = alongAt(windT), under = position.y < -0.03 ? 1.0 : 0.0; if (wing.x > 0.0) { vec3 P, M; whole(windT, position, P, M); under = dot(M, cameraPosition - P) < 0.0 ? 1.0 : 0.0; } vColor.rgb = mix(${C(a)} * (0.75 + 0.5 * who.w), ${C(b)}, under); }`,
    });
  return { meshes: [mesh] };
}

/** Leaves on the ground that a passing flock lifts: each goes up at its moment, along with it or round a middle, and flutters down. */
export function lifted(o: { leaves: { at: V3; t: number; go: V3; high: number; far: number; round?: [number, number]; turns?: number; c: V3 }[]; size: number; floor: number }): Live {
  const g = new THREE.InstancedBufferGeometry(), R = rng(31), L = o.leaves;
  blade(g);
  const put = (name: string, k: number, f: (l: (typeof L)[0]) => number[]) => g.setAttribute(name, new THREE.InstancedBufferAttribute(Float32Array.from(L.flatMap(f)), k));
  put("from", 4, (l) => [...l.at, l.t]);
  put("go", 4, (l) => [l.go[0], l.go[2], l.high, l.far]);
  put("ring", 4, (l) => [l.round?.[0] ?? 0, l.round?.[1] ?? 0, l.round ? (l.turns ?? 1) : 0, R()]);
  put("hue", 3, (l) => l.c.map((v) => v ** 2.2));
  g.instanceCount = L.length;
  const mesh = flowing(g, {
    shadow: false,
    leafy: "1.0",
    smear: 0.5,
    uniforms: { eyeAt: EYE },
    decl: `attribute vec4 from, go, ring; attribute vec3 hue; uniform vec3 eyeAt;
      vec3 leafAt(float T){ float age = max(0.0, T - from.w), id = ring.w * 40.0, on = 1.0 - exp(-1.3 * age), up = go.z * (1.0 - exp(-1.5 * age)), fall = 0.62 * max(0.0, age - 0.7) + 0.05 * max(0.0, age - 0.7) * age, h = max(0.0, up - fall), air = smoothstep(0.0, 0.25, h);
        vec3 p = vec3(from.x, from.y, from.z);
        if (ring.z != 0.0) { vec2 d = from.xz - ring.xy; float t = ring.z * 6.2832 * (1.0 - exp(-0.55 * age)), r = 1.0 + 0.25 * on; p.xz = ring.xy + mat2(cos(t), sin(t), -sin(t), cos(t)) * d * r; } else p.xz += go.xy * go.w * on;
        p.y += h; p += air * vec3(0.35 * sin(T * 2.1 + id) + 0.1 * sin(T * 5.3 + id * 2.0), 0.12 * sin(T * 3.3 + id * 3.0), 0.35 * cos(T * 1.8 + id * 1.7)); return p; }`,
    pose: `vec3 c = leafAt(T); float age = max(0.0, T - from.w), id = ring.w * 40.0, live = smoothstep(0.02, 0.4, c.y - from.y), t = id * 3.0 + live * (T * (3.0 + 4.0 * ring.w)), s = ${o.size.toFixed(3)} * (0.7 + 0.7 * ring.w) * smoothstep(1.6, 4.5, distance(c, eyeAt));
      vec3 l = normalize(vec3(cos(id), 0.9 * live * sin(t), sin(id))), m = normalize(cross(l, vec3(0.2 * live * cos(t * 0.7), 1.0, 0.3 * live * sin(t * 1.1)))); p = c + (l * position.x + m * position.z + cross(m, l) * position.y) * s; n = normalize(vec3(0.0, 1.0, 0.0) + 0.4 * live * cross(m, l)); p.y += 0.02; a = position + id;`,
    tint: "vColor.rgb = color * hue * (0.8 + 0.4 * ring.w);",
  });
  return { meshes: [mesh] };
}

// Gulls at the edge of a cliff. They do not circle: they hang. The wind that comes in from the sea goes up along the wall, and they stand in it, all facing it, nearly still beside whoever walks there: they tilt, of a
// sudden slide a few metres to the side, drop a little and are lifted again; then one tips over a wing and slides away down along the wall. (The concept session's advice, 2026-12-25; no steep dives, for the owner once
// said that birds that dive look as if they were dying; and few of them, for twice it was "too many birds".)
// A company of them: some sit on the turf at the edge. As one comes near they get up, turn into the wind, take two steps, open their wings and are lifted off backwards, over the edge, without a beat. Some come up from below
// the edge meanwhile. And some small ones glide far below, over the water.
// One company is one draw call. The card is told once for each bird where it sits, where it will hang and when it does what; all else is worked out in the shader from the time alone.
import * as THREE from "three";
import { hash2 } from "../vista/common";
import { lerp } from "../concept/models/mesh";
import { EYE, flowing } from "../concept/stage/flow";
import { lit } from "./air";
import type { P2 } from "./groundbirds";
import type { Here } from "./life";

/** Length (m, larger than life, to be seen; the wings are 2.3 times that); most of them near by, and far below. */
const SIZE = 0.92, NEAR = 7, FAR = 8, MOST = NEAR + FAR,
  /** How long before it is lifted it begins to move (s); half a wing, in lengths of the bird; how fast they slide away (m/s). */
  WAKES = 2.6, WING = 1.13, FAST = 12.5,
  /** How much of the view's rising they go along with. */
  LIFT = 0.92;

/** A gull 1 long, bill to +x. `part`: 0 body, 1 wing, 2 neck and head, 3 leg, 4 tail, 5 bill, 6 eye. `wing`: on a wing how far out (0 to 1), and which side; on the neck how much it goes with the head; on a leg how far down, and
 * which side; on the tail which side. A wing's points: x along the bird, y nothing, z how far back from its front edge (0 to 1). */
function shape(g: THREE.InstancedBufferGeometry) {
  const pos: number[] = [], wing: number[] = [], part: number[] = [], nor: number[] = [], idx: number[] = [], S = 9;
  const v = (x: number, y: number, z: number, p: number, w = 0, side = 0, n: [number, number, number] = [0, 1, 0]) => (pos.push(x, y, z), wing.push(w, side), part.push(p), nor.push(...n), part.length - 1);
  const tube = (rings: [x: number, y: number, r: number, w?: number][], p: number, s = S) => { const ids = rings.map(([x, y, r, w]) => Array.from({ length: s }, (_, k) => { const a = (k / s) * Math.PI * 2; return v(x, y + r * Math.sin(a), r * 0.9 * Math.cos(a), p, w ?? 0, 0, [0, Math.sin(a), Math.cos(a)]); })); for (let i = 1; i < rings.length; i++) for (let k = 0; k < s; k++) { const [a, b, c, d] = [ids[i - 1][k], ids[i - 1][(k + 1) % s], ids[i][(k + 1) % s], ids[i][k]]; idx.push(a, b, c, a, c, d); } };
  // a heavy chest, slim behind
  tube([[0.27, 0.05, 0.05], [0.21, 0.025, 0.09], [0.11, 0, 0.117], [0, -0.004, 0.115], [-0.12, 0.008, 0.094], [-0.24, 0.022, 0.062], [-0.35, 0.034, 0.026]], 0);
  tube([[0.17, 0.04, 0.078, 0], [0.24, 0.072, 0.065, 0.35], [0.3, 0.1, 0.06, 0.8], [0.35, 0.112, 0.062, 1], [0.4, 0.106, 0.05, 1], [0.43, 0.098, 0.024, 1]], 2);
  tube([[0.415, 0.099, 0.021, 1], [0.47, 0.096, 0.017, 1], [0.505, 0.082, 0.004, 1]], 5, 4);
  for (const z of [1, -1]) { const e = [[0.378, 0.128], [0.392, 0.12], [0.378, 0.112], [0.364, 0.12]].map(([x, y]) => v(x, y, 0.052 * z, 6, 1, z, [0, 0.3, z])); idx.push(e[0], e[1], e[2], e[0], e[2], e[3]); }
  // a short tail, a fan
  for (let k = 0; k < 8; k++) { const q = (j: number) => (j / 8 - 0.5) * 2, a = q(k), b = q(k + 1), end = (s: number) => -0.545 + 0.03 * s * s; idx.push(v(-0.27, 0.03, a * 0.05, 4, 0, a), v(end(a), 0.026, a * 0.1, 4, 1, a), v(end(b), 0.026, b * 0.1, 4, 1, b)), idx.push(v(-0.27, 0.03, a * 0.05, 4, 0, a), v(end(b), 0.026, b * 0.1, 4, 1, b), v(-0.27, 0.03, b * 0.05, 4, 0, b)); }
  // broad to the wrist, which stands forward; narrow and pointed from there
  const at = (L: [number, number][], u: number) => { let i = 0; while (i < L.length - 2 && L[i + 1][0] < u) i++; const [a, b] = [L[i], L[i + 1]], q = Math.min(1, Math.max(0, (u - a[0]) / (b[0] - a[0]))), s = q * q * (3 - 2 * q); return a[1] + (b[1] - a[1]) * (0.5 * q + 0.5 * s); };
  const lead: [number, number][] = [[0, 0.15], [0.2, 0.215], [0.4, 0.27], [0.5, 0.255], [0.7, 0.14], [0.88, -0.02], [1, -0.2]], trail: [number, number][] = [[0, -0.2], [0.2, -0.155], [0.4, -0.085], [0.55, -0.075], [0.75, -0.125], [0.9, -0.2], [1, -0.235]], OUT = [0, 0.1, 0.2, 0.3, 0.38, 0.44, 0.52, 0.6, 0.68, 0.745, 0.785, 0.85, 0.91, 0.955, 1], K = 5;
  for (const z of [1, -1]) {
    const ids = OUT.map((u) => { const a = at(lead, u), b = at(trail, u); return Array.from({ length: K + 1 }, (_, k) => v(a + (b - a) * (k / K), 0, k / K, 1, Math.max(u, 1e-4), z)); });
    for (let i = 1; i < OUT.length; i++) for (let k = 0; k < K; k++) idx.push(ids[i - 1][k], ids[i][k], ids[i][k + 1], ids[i - 1][k], ids[i][k + 1], ids[i - 1][k + 1]);
    // (a leg: three thin sides, from the hip to the foot; a web between three toes)
    const ring = (w: number, r: number) => [0, 1, 2].map((k) => v(r * Math.cos(k * 2.094), 0, r * Math.sin(k * 2.094), 3, w, z)), R = [ring(0, 0.018), ring(0.5, 0.01), ring(1, 0.009)];
    for (let i = 0; i < 2; i++) for (let k = 0; k < 3; k++) idx.push(R[i][k], R[i][(k + 1) % 3], R[i + 1][(k + 1) % 3], R[i][k], R[i + 1][(k + 1) % 3], R[i + 1][k]);
    idx.push(v(-0.015, 0.004, 0, 3, 1, z), v(0.085, 0.004, 0.042, 3, 1, z), v(0.085, 0.004, -0.042, 3, 1, z));
  }
  const put = (n: string, a: number[], k: number) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k));
  put("position", pos, 3), put("normal", nor, 3), put("wing", wing, 2), put("part", part, 1), put("color", new Array(pos.length).fill(1), 3), g.setIndex(idx);
}

export class Gulls {
  mesh: THREE.Mesh;
  private g = new THREE.InstancedBufferGeometry();
  /** Where it sits (from `base`), and when it is lifted off, or comes up from below; where it hangs, and when it goes; what it is (0: it sits first, 1: it comes from below, 2: far below), which way it looks as it sits, whether it lies there, how much higher the ground is two steps on. */
  private a = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4);
  private b = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4);
  private c = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4);
  u = {
    /** How many; the water's height (from `base`); size; how much higher they hang because the view has risen (m). */
    flock: { value: new THREE.Vector4(0, -40, SIZE, 0) },
    base: { value: new THREE.Vector3() },
    /** Which way they face, away from the land, and which way they leave along it (x, z on the card). */
    face: { value: new THREE.Vector2(1, 0) }, off: { value: new THREE.Vector2(0, 1) }, away: { value: new THREE.Vector2(-1, 0) },
    backC: { value: new THREE.Color("#93a0ae") }, darkC: { value: new THREE.Color("#2b2f37") }, whiteC: { value: new THREE.Color("#f3f0e8") }, billC: { value: new THREE.Color("#e2a92c") }, legC: { value: new THREE.Color("#c99a80") },
    eyeAt: EYE,
  };
  state: "away" | "here" = "away";
  /** The middle of the company (the world's metres), and when the next may be looked for. */
  at: P2 = { x: 0, z: 0 };
  next = 4;
  private n = 0;
  private no = 0;
  private way = { x: 0, z: 1 };
  private over = 1e9;
  constructor(private seed: number, sun = lit) {
    shape(this.g);
    this.g.setAttribute("who", new THREE.InstancedBufferAttribute(Float32Array.from({ length: MOST * 4 }, (_, i) => hash2(i, seed, 641)), 4));
    this.g.setAttribute("ga", this.a), this.g.setAttribute("gb", this.b), this.g.setAttribute("gc", this.c);
    this.g.instanceCount = 0;
    this.mesh = flowing(this.g, {
      lit: sun, leafy: "0.55", smear: 0.15, uniforms: this.u,
      decl: `attribute vec4 who, ga, gb, gc; attribute vec2 wing; attribute float part; uniform vec4 flock; uniform vec3 base, eyeAt, backC, darkC, whiteC, billC, legC; uniform vec2 face, off, away;
        const vec3 UP = vec3(0.0, 1.0, 0.0);
        float h1(float x) { return fract(sin(x * 57.31 + who.x * 311.7 + who.w * 74.7) * 43758.5453); }
        float turn(float a, float b, float k) { return a + (mod(b - a + 9.42478, 6.28318) - 3.14159) * k; }
        /** Hanging: a little forward and back all the while; now and then a drop, of a sudden, and slowly lifted again; now and then a slide to the side. Stillness between, no two alike. x forward, y up, z to its right. */
        vec3 sway(float T) {
          float per = 5.0 + 4.5 * who.y, c = T / per + who.z * 9.0 + 40.0, i = floor(c), x = fract(c) * per, t0 = 0.5 + 1.8 * h1(i + 0.3), side = mix(h1(i * 1.7 - 1.7) - 0.5, h1(i * 1.7) - 0.5, smoothstep(t0, t0 + 1.3 + h1(i + 0.6), x)) * 4.4;
          float p2 = 6.5 + 6.0 * who.w, c2 = T / p2 + who.x * 7.0 + 30.0, i2 = floor(c2), x2 = fract(c2) * p2, s0 = 0.6 + 1.6 * h1(i2 + 0.2), drop = (0.3 + 0.9 * h1(i2 + 0.8)) * (smoothstep(s0, s0 + 0.8, x2) - smoothstep(s0 + 1.0, s0 + 3.6, x2));
          return vec3(0.45 * sin(T * 0.31 + who.y * 20.0) + 0.2 * sin(T * 0.83 + who.x * 9.0), 0.05 * sin(T * 1.7 + who.z * 30.0) + 0.025 * sin(T * 3.1 + who.w * 50.0) - drop, side); }
        /** When it is off the ground, or has come; when it goes. */
        float lifts() { return 4.4 + 1.4 * who.y + 0.17 * flock.w; }
        vec3 hangs(float T) {
          vec3 f0 = vec3(face.x, 0.0, face.y), o0 = vec3(off.x, 0.0, off.y), w0 = vec3(away.x, 0.0, away.y), h = gb.xyz + UP * flock.w * (0.88 + 0.24 * who.x) - o0 * min(flock.w * 0.55, 18.0), s = sway(T), own = f0 * s.x + UP * s.y + cross(f0, UP) * s.z; float t = T - ga.w;
          if (gc.x < 0.5) { // the wind takes it off the turf: straight up at first, a little back, then out over the edge
            vec3 p = ga.xyz + (f0 * 0.34 * flock.z + UP * gc.w) * smoothstep(-1.3, -0.5, t); if (t <= 0.0) return p; float D = lifts(), q = min(t / D, 1.0); q = q * q * (3.0 - 2.0 * q); float m = 1.0 - q;
            return m * m * m * p + 3.0 * m * m * q * (p + UP * 2.1 - f0 * 0.7) + 3.0 * m * q * q * (mix(p, h, 0.75) + UP * 1.2 - f0 * 0.5) + q * q * q * h + own * smoothstep(0.35 * D, 1.1 * D, t); }
          // up from below the edge, against the wind, slower and slower, till it stands
          float q = clamp(t / (8.5 + 2.0 * who.y), 0.0, 1.0), e = 1.0 - (1.0 - q) * (1.0 - q); vec3 c = h + w0 * (32.0 + 14.0 * who.z) * (1.0 - e) + o0 * (10.0 + 6.0 * who.x) * smoothstep(1.0, 0.42, q) - UP * min(17.0, 0.6 * (h.y - flock.y)) * smoothstep(0.86, 0.0, q); /* (it is up before it comes in over the edge) */ return c + own * smoothstep(0.55, 1.1, t / (8.5 + 2.0 * who.y)); }
        vec3 birdAt(float T) {
          vec3 o0 = vec3(off.x, 0.0, off.y), w0 = vec3(away.x, 0.0, away.y);
          if (gc.x > 1.5) { float R = 15.0 + 24.0 * who.x, an = (who.z > 0.5 ? 1.0 : -1.0) * T * (7.5 + 2.0 * who.y) / R + who.w * 6.2832; return base + gb.xyz + w0 * (cos(an) * R * 1.7 + 14.0 * sin(T * 0.043 + who.y * 9.0)) + o0 * (sin(an) * R + 9.0 * sin(T * 0.031 + who.x * 9.0)) + UP * 2.2 * sin(T * 0.17 + who.x * 9.0); }
          float g = T - gb.w; vec3 c = base + hangs(g < 0.0 ? T : gb.w + 0.8 * (1.0 - exp(-g / 0.8))); if (g <= 0.0) return c;
          // over a wing, round and down along the wall, and out over the water; the lower, the flatter
          float s = ${FAST.toFixed(1)} * (g - 1.7 * (1.0 - exp(-g / 1.7))), u = min(s / 34.8, 1.0), more = max(s - 34.8, 0.0), K = max(4.0, gb.y + flock.w - flock.y - 12.0 - 9.0 * who.x); vec3 B = o0 * 6.0 - UP * 1.5, C = o0 * 10.0 + w0 * 16.0 - UP * 7.0;
          return c + 2.0 * (1.0 - u) * u * B + u * u * C + normalize(o0 * 4.0 + w0 * 16.0) * more + o0 * 0.0016 * more * more - UP * K * (1.0 - exp(-0.316 * more / K)); }
        void whole(float T, vec3 q, vec3 qn, float late, out vec3 p, out vec3 n) {
          bool sat = gc.x < 0.5, low = gc.x > 1.5; float t = T - ga.w, g = low ? -1.0 : T - gb.w, side = wing.y, S = flock.z * (0.93 + 0.14 * who.w);
          vec3 is[4]; for (int i = 0; i < 4; i++) is[i] = birdAt(T + (i == 0 ? 0.0 : i == 1 ? -0.22 : i == 2 ? 0.22 : 0.04)); vec3 c = is[0], v = (is[2] - is[1]) / 0.44, acc = (is[2] + is[1] - 2.0 * c) / 0.0484, f0 = vec3(face.x, 0.0, face.y);
          float still = sat ? smoothstep(0.02, -0.05, t) : 0.0, goes = low ? 1.0 : g > 0.0 ? smoothstep(0.35, 1.7, g) : sat ? 0.0 : smoothstep(0.92, 0.5, t / (8.5 + 2.0 * who.y));
          // which way it looks: on the ground its own way, till it turns into the wind
          float to = atan(f0.z, f0.x), yaw = sat ? turn(gc.y, to, smoothstep(-2.05, -1.4, t)) : to + 0.07 * sin(T * 0.4 + who.x * 9.0); vec3 sit = vec3(cos(yaw), 0.0, sin(yaw)), f = normalize(mix(sit, normalize(v + 1e-4 * sit), goes) + 1e-4 * sit), r = normalize(cross(f, UP));
          // it tilts to slide, and tips over to go
          float over = g > 0.0 ? smoothstep(0.0, 0.75, g) * smoothstep(3.6, 1.7, g) : 0.0, roll = (1.0 - still) * (-0.6 * sin(clamp(2.4 * dot(acc, r) / 9.8, -1.5, 1.5)) * (1.0 - 0.7 * over) + 0.05 * sin(T * 2.1 + who.y * 40.0) + 0.03 * sin(T * 4.7 + who.z * 40.0) - 0.95 * over * sign(dot(vec3(off.x, 0.0, off.y), cross(f0, UP))));
          float opened = sat ? smoothstep(-0.62, -0.1, t) : 1.0, fresh = sat ? smoothstep(-0.55, -0.15, t) * smoothstep(1.7, 0.2, t) : 0.0, rise = clamp(0.55 * v.y, -1.0, 1.0) * (1.0 - goes);
          float lift = still * 0.14 + (1.0 - still) * (0.1 * (1.0 - goes) + 0.12 * rise + 0.16 * fresh); vec3 u0 = cross(r, f), f2 = f * cos(lift) + u0 * sin(lift), u = cross(r, f2), r2 = r * cos(roll) + u * sin(roll), u2 = cross(r2, f2);
          float near = max(S, 0.0048 * distance(c, eyeAt)), k = near * (low ? smoothstep(ga.w, ga.w + 5.0, T) * smoothstep(gb.w + 5.0, gb.w, T) : g > 0.0 ? smoothstep(23.0, 18.0, g) : sat ? 1.0 : smoothstep(0.0, 1.6, t));
          // it stands on its legs, or lies in the grass till it is woken; its body goes up and down a little with its steps
          float tall = gc.z > 0.5 ? smoothstep(-2.6, -2.15, t) : 1.0, on = sat ? smoothstep(0.5, 0.0, t) : 0.0, step1 = smoothstep(-1.3, -0.9, t), step2 = smoothstep(-0.9, -0.5, t), pace1 = sat ? 4.0 * (step1 * (1.0 - step1) + step2 * (1.0 - step2)) : 0.0; vec3 ground = c; if (sat) c.y += on * k * (mix(0.085, 0.29, tall) - 0.018 * pace1 - 0.035 * smoothstep(-0.45, -0.1, t) * still);
          vec3 l = q; n = f2 * qn.x + u2 * qn.y + r2 * qn.z;
          if (part > 0.5 && part < 1.5) { // a wing: up to the wrist, and flat or a little down from there. Drawn in as it drops, spread as it is lifted
            float span = wing.x * ${WING}, arm = min(span, 0.47), hand = max(0.0, span - 0.47), bend = clamp(0.36 - 0.4 * rise + 0.3 * over + 0.2 * goes, 0.0, 1.0), gust = 0.5 + 0.5 * sin(T * 0.9 + who.z * 17.0), raise = 0.55 * sin(3.14159 * opened) + 0.3 * fresh,
              w = T * 9.5 * (0.95 + 0.1 * who.w), beats = (low || goes > 0.5 && g < 0.0) ? smoothstep(0.72, 0.82, sin(T * 0.55 + who.w * 30.0)) : 0.0,
              a1 = 0.33 + 0.12 * bend + 0.09 * rise + raise + 0.55 * beats * sin(w) + side * 0.05 * sin(T * 1.3 + who.y * 60.0), a2 = -0.13 - 0.14 * bend + 0.16 * rise + 0.8 * raise + 0.65 * beats * sin(w - 0.8) + 0.028 * gust * sin(T * 21.0 + who.x * 9.0 + side) * wing.x, sweep = 0.12 + 0.55 * bend;
            vec3 wide = vec3(q.x + 0.2 * bend * arm - hand * sin(sweep) - 0.012, 0.045 + arm * sin(a1) + hand * sin(a2) + 0.05 * q.z * (1.0 - q.z) * (1.0 - wing.x), side * (0.055 + arm * cos(a1) + hand * cos(a2) * cos(sweep)));
            // shut: laid round its side, the dark ends over the tail, one across the other
            float x = wing.x < 0.4 ? 0.17 - 0.95 * wing.x : -0.21 - 0.56 * (wing.x - 0.4), R = mix(0.122, 0.03, smoothstep(0.05, -0.36, x)), a = mix(1.25, -0.35, q.z) * (1.0 - 0.55 * smoothstep(-0.25, -0.5, x)) + 0.2; vec3 shut = vec3(x - 0.05 * q.z, mix(0.012, 0.05, smoothstep(0.0, -0.4, x)) + R * sin(a), side * (R * cos(a) - 0.02 * smoothstep(-0.35, -0.5, x)));
            l = mix(shut, wide, opened); l.y += 0.12 * sin(3.14159 * opened) * wing.x; float el = wing.x < 0.42 ? a1 : a2; n = normalize(mix(u2 * sin(a) + r2 * side * cos(a), u2 * cos(el) - r2 * side * sin(el), opened)); }
          else if (part > 1.5 && part < 2.5 || part > 4.5) { // the head keeps level whatever the body does; it looks about in quick turns, down at the water, back at whoever comes
            float per = 0.62 + 0.3 * who.w, z = T * per + who.x * 7.0, i = floor(z), at = 0.55 * h1(i + 0.77), q1 = smoothstep(at, at + 0.11, fract(z)), l0 = h1(i - 0.7), l1 = h1(i + 0.3), hy = mix(l0 < 0.35 ? 0.0 : sin(l0 * 40.0), l1 < 0.35 ? 0.0 : sin(l1 * 40.0), q1) * mix(0.75, 1.05, still) * (1.0 - over), hp = mix(l0, l1, q1) * -0.4 * (1.0 - still) - lift - 0.1 * goes; hy *= sat ? smoothstep(-2.2, -2.5, t) + smoothstep(2.0, 3.0, t) : 1.0;
            float m = wing.x, up = still * (0.055 + 0.03 * tall) * m, hr = -0.85 * roll * m; vec3 h = l - vec3(0.2, 0.05, 0.0); hp *= m, hy *= m; h.yz = vec2(h.y * cos(hr) + h.z * sin(hr), h.z * cos(hr) - h.y * sin(hr)); h.xy = vec2(h.x * cos(hp) - h.y * sin(hp), h.x * sin(hp) + h.y * cos(hp)); h.xz = vec2(h.x * cos(hy) - h.z * sin(hy), h.x * sin(hy) + h.z * cos(hy)); l = h + vec3(0.2 - 0.75 * up, 0.05 + up, 0.0); }
          else if (part > 3.5 && part < 4.5) { float fan = (1.0 - still) * (0.45 + 0.5 * fresh + 0.35 * abs(rise) + 0.3 * over), tw = clamp(-0.8 * roll, -0.5, 0.5) * wing.x; l.z += wing.y * wing.x * 0.17 * fan; l.x += 0.06 * fan * wing.y * wing.y * wing.x; l.y += l.z * sin(tw) - 0.05 * fan * wing.x * (0.5 + fresh); n = u2; }
          p = c + (f2 * l.x + u2 * l.y + r2 * l.z) * k;
          if (part > 2.5 && part < 3.5) { // legs: under it on the ground, one foot after the other; hanging as it is lifted, and drawn up under its tail a moment later
            float legs = sat ? smoothstep(1.5, 0.5, t) : 0.0, hang = sat ? smoothstep(-0.02, 0.25, t) : 1.0, foot1 = (side > 0.0 ? step1 : step2), up1 = 4.0 * foot1 * (1.0 - foot1); vec3 hip = c + (f2 * -0.03 - u2 * 0.08 + r2 * 0.045 * side) * k, foot = sat ? base + ga.xyz + (vec3(face.x, 0.0, face.y) * 0.34 * flock.z + UP * gc.w) * foot1 + (r * 0.05 * side + sit * 0.01 + UP * 0.05 * up1) * k : hip, loose = c + (f2 * -0.07 - u2 * 0.26 + r2 * 0.05 * side) * k, tuck = c + (f2 * -(0.08 + 0.2 * wing.x) - u2 * (0.075 - 0.04 * wing.x) + r2 * 0.03 * side) * k; foot = mix(foot, loose, hang);
            p = mix(tuck, mix(hip, foot, wing.x) - sit * k * 0.03 * sin(3.14159 * wing.x), legs * tall) + (sit * q.x + r * q.z + UP * q.y) * k * legs * tall; n = normalize(sit * 0.3 + UP * 0.6); }
          n = normalize(n + vec3(0.0, 0.25, 0.0)); }`,
      // what moves of a sudden is drawn out behind it: the ends of the wings and the tail are where they were a moment ago (the wings thrown open; tipping over)
      pose: `if (float(gl_InstanceID) >= flock.x) { p = vec3(0.0, -1e5, 0.0); return; }
        float t = T - ga.w, g = T - gb.w, quick = gc.x > 1.5 ? 0.0 : max(gc.x < 0.5 ? smoothstep(-0.6, -0.35, t) * smoothstep(1.1, 0.1, t) : 0.0, smoothstep(0.1, 0.7, g) * (0.45 + 0.55 * smoothstep(4.0, 2.0, g))), far = part > 0.5 && part < 1.5 ? wing.x * (0.45 + 0.55 * position.z) : part > 3.5 && part < 4.5 ? 0.5 * wing.x : part < 0.5 ? 0.3 * smoothstep(0.1, -0.35, position.x) : 0.0, k = deform > 0.0 ? quick * far : 0.0;
        whole(T - 0.09 * deform * sqrt(clamp(pace, 0.0, 1.0)) * k, position, normal, 0.0, p, n); wetK = 0.75 * smoothstep(0.25, 0.9, k); a = (part > 0.5 && part < 1.5 ? vec3(position.x, position.z * 0.2, wing.x * wing.y) : position) + who.w * 31.0;`,
      tint: `{ vec3 c = whiteC; bool shutNow = gc.x < 0.5 && windT < ga.w - 0.35;
        if (part > 0.5 && part < 1.5) { vec3 P, M; whole(windT, position, normal, 0.0, P, M); float below = shutNow ? 0.0 : smoothstep(0.2, -0.2, dot(M, normalize(eyeAt - P))), u = wing.x, z = position.z; /* (seen edge on it is half of each) */
          vec3 top = mix(backC * (0.94 + 0.12 * who.x), whiteC, max(smoothstep(0.72, 0.9, z) * smoothstep(0.8, 0.7, u), 0.7 * smoothstep(0.12, 0.0, z) * smoothstep(0.75, 0.6, u))), under = mix(whiteC * 0.97, backC * 1.15, 0.3 * smoothstep(0.45, 0.75, u) + 0.2 * z); /* (black at the very ends only, and white beyond it: with a quarter of the wing black, over dark water it looked cut off at the wrist) */
          top = mix(top, darkC, smoothstep(0.86, 0.905, u)), under = mix(under, darkC * 1.6, smoothstep(0.92, 0.95, u)); c = mix(mix(top, under, below), whiteC, 0.9 * smoothstep(0.96, 0.995, u)); }
        else if (part > 4.5) c = part > 5.5 ? darkC : billC; else if (part > 2.5 && part < 3.5) c = legC;
        else if (part < 0.5) c = mix(whiteC, backC, smoothstep(0.25, 0.6, normal.y) * smoothstep(0.24, 0.16, position.x) * smoothstep(-0.3, -0.2, position.x));
        vColor.rgb = c; }`,
    });
    this.mesh.visible = false;
  }
  /** Drawn while the page loads, so that its shaders are made. */
  warm(on: boolean) { this.g.instanceCount = on ? 1 : 0; }
  clear(now = 0) { this.state = "away"; this.next = now + 2; this.mesh.visible = false; this.g.instanceCount = 0; }
  moved(by: THREE.Vector3) { this.u.base.value.sub(by); }

  /** Where the turf ends beside a place, to one side of the way there: how far off (m), if it falls away steeply and deep within `far`. */
  private static edge(h: Here, p: P2, s: P2, far: number): number | null {
    let was = h.height(p.x, p.z); const y0 = was; if (y0 < 14) return null;
    for (let q = 1; q <= far; q++) { const y = h.height(p.x + s.x * q, p.z + s.z * q); if (was - y > 1.1 && was - h.height(p.x + s.x * (q + 8), p.z + s.z * (q + 8)) > 14) return q - 1; if (y > y0 + 2.5 || y < y0 - 9) return null; was = y; }
    return null;
  }
  /** Look for an edge about `ahead` metres on, and put a company there. `up`: all of them come from below (nobody has gone there yet to put them up). */
  private place(h: Here, ahead: number, least: number, most: number, up: boolean): boolean {
    const on = (d: number): P2 => { if (h.on) { const [x, z] = h.on(d); return { x, z }; } return { x: h.x + Math.sin(h.way) * d, z: h.z + Math.cos(h.way) * d }; }, p = on(ahead), q = on(ahead + 4), L = Math.hypot(q.x - p.x, q.z - p.z);
    if (!(L > 0.5)) return false;
    const way = { x: (q.x - p.x) / L, z: (q.z - p.z) / L }; let side = 0, wide = 1e9;
    for (const s of [1, -1]) { const e = Gulls.edge(h, p, { x: way.z * s, z: -way.x * s }, 36); if (e !== null && e < wide) (wide = e), (side = s); }
    if (!side) return false;
    const out = { x: way.z * side, z: -way.x * side }, no = ++this.no, R = (k: number) => hash2(no * 53 + k, this.seed, 651), sea = Math.max(0, Math.min(...[50, 90, 140].map((d) => h.height(p.x + out.x * d, p.z + out.z * d)))),
      // along the way from the middle, and out from the way: where that is in the world
      at = (a: number, o: number): P2 => ({ x: p.x + way.x * a + out.x * o, z: p.z + way.z * a + out.z * o }), y0 = h.height(p.x + out.x * (wide - 1), p.z + out.z * (wide - 1));
    if (h.lives && !h.lives(p.x, p.z)) return false;
    // which way they can leave: along the wall and out, with nothing in the way
    let go: P2 | null = null; for (const k of [0.15, 0.5, 1, 2]) { const l = Math.hypot(1, k), w = { x: (way.x + out.x * k) / l, z: (way.z + out.z * k) / l }; if ([0, 12, 30, 60, 100, 150, 200].every((d, i) => { const m = at(0, wide + 6 + 10); return h.height(m.x + w.x * d + out.x * 0.25 * d, m.z + w.z * d + out.z * 0.25 * d) < y0 - Math.min(9 + 0.3 * d, y0 - sea - 6) - (i ? 2 : 1); })) { go = w; break; } }
    if (!go) return false;
    const card = (v: P2, u: THREE.Vector2) => { const l = Math.hypot(v.x, v.z); u.set(v.x / l, -v.z / l); }, turnTo = { x: out.x * 0.5 - way.x * 0.87, z: out.z * 0.5 - way.z * 0.87 };
    card(turnTo, this.u.face.value), card(out, this.u.off.value), card(go, this.u.away.value);
    const o = { x: p.x + out.x * wide, z: p.z + out.z * wide }; this.u.base.value.set(o.x - h.origin.x, y0, -(o.z - h.origin.z));
    const near = Math.min(NEAR, least + Math.floor((most - least + 1) * R(1))), sits = up ? 0 : Math.max(2, Math.round(near * (0.5 + 0.25 * R(2)))), far = 5 + Math.floor(4 * R(3)), rel = (w: P2, y: number): [number, number, number] => [w.x - o.x, y - y0, -(w.z - o.z)];
    // where they hang: some metres from each other, at the height of one's eyes and a little over, none in a row. Where the way lies well back from the edge, over the turf too, for what hangs 35 m to the side is
    // out of the picture before it is large enough to be seen: from some 8 m beside the way, and most of them a little further on
    const inner = wide > 11 ? Math.max(7.5, wide * 0.34) - wide : 1;
    const hung: [number, number, number][] = []; for (let i = 0; i < near; i++) { let best: [number, number, number] = [0, 6, 2], score = -1; for (let k = 0; k < 24; k++) { const c: [number, number, number] = [-9 + (wide > 11 ? 30 : 20) * R(100 + i * 31 + k), lerp(8, inner, R(400 + i * 31 + k) ** 0.8), 2 + 3.4 * R(700 + i * 31 + k)], s = Math.min(wide > 11 ? 12 : 9, ...hung.map((g) => Math.hypot(g[0] - c[0], 0.8 * (g[1] - c[1]), 1.3 * (g[2] - c[2])))); if (s > score) (score = s), (best = c); } hung.push(best); }
    const sat: P2[] = [];
    for (let i = 0; i < near; i++) {
      let seat: P2 = { x: 0, z: 0 }, score = -1; if (i < sits) for (let k = 0; k < 30; k++) { const a = -7 + (wide > 11 ? 22 : 14) * R(1000 + i * 37 + k), w = at(a, 0), e = Gulls.edge(h, w, out, wide + 12); if (e === null) continue; const s = at(a, Math.max(wide > 11 ? 7 : 2, e - 0.5 - (wide > 11 ? -0.9 * inner : 2.6) * R(1400 + i * 37 + k))), d = Math.min(wide > 11 ? 5 : 3.4, ...sat.map((g) => Math.hypot(g.x - s.x, g.z - s.z))); if (d > score) (score = d), (seat = s); }
      const sitter = i < sits && score > 0.9, e = Gulls.edge(h, at(hung[i][0], 0), out, wide + 14) ?? wide, H = at(hung[i][0], e + hung[i][1]), yh = h.height(at(hung[i][0], e - 0.5).x, at(hung[i][0], e - 0.5).z);
      if (sitter) { sat.push(seat); const y = h.height(seat.x, seat.z), f = { x: turnTo.x * 0.34, z: turnTo.z * 0.34 }; this.a.setXYZW(i, ...rel(seat, y), 1e6), this.c.setXYZW(i, 0, 6.283 * R(40 + i), R(60 + i) < 0.4 ? 1 : 0, h.height(seat.x + f.x, seat.z + f.z) - y); } else this.a.setXYZW(i, 0, 0, 0, 1e6), this.c.setXYZW(i, 1, 0, 0, 0);
      this.b.setXYZW(i, ...rel(H, yh + hung[i][2]), 1e6);
    }
    for (let i = 0; i < far; i++) { const w = at(-30 + 110 * R(80 + i), wide + 45 + 80 * R(90 + i)); this.a.setXYZW(near + i, 0, 0, 0, h.now + 2 * R(95 + i)), this.b.setXYZW(near + i, ...rel(w, sea + 7 + 14 * R(110 + i)), 1e6), this.c.setXYZW(near + i, 2, 0, 0, 0); }
    this.a.needsUpdate = this.b.needsUpdate = this.c.needsUpdate = true; this.n = near; this.way = way; this.at = o; this.over = 1e9; this.state = "here";
    this.u.flock.value.set(near + far, sea - y0, SIZE, LIFT * (h.up ?? 0)); this.g.instanceCount = near + far; this.mesh.visible = true;
    return true;
  }
  /** `every`: how long till the next company (s); `least`, `most`: how many hang there; `atOnce`: near by and now, for a check. */
  step(h: Here, every: number, least: number, most: number, atOnce = false) {
    const R = (k: number) => hash2(this.no * 59 + k, this.seed, 652);
    if (this.state === "away") {
      if (h.now < this.next || !(every > 0)) return; this.next = h.now + 1.1;
      const still = h.going < 0.2, ahead = atOnce ? 34 : still ? 4 + 10 * hash2(Math.floor(h.now), 3, 653) : 205 + 50 * hash2(Math.floor(h.now), 3, 653);
      if (h.going < 14) this.place(h, ahead, least, most, still && !atOnce); return;
    }
    // (when the view rises over the land, they are lifted with it and hang nearer, for up there no edge keeps them away: before one's eyes, not at the feet of one who stands 30 m up)
    const w = LIFT * (h.up ?? 0); this.u.flock.value.w = w;
    // how far on they are, along the way there
    const on = (this.at.x - h.x) * this.way.x + (this.at.z - h.z) * this.way.z, d = Math.hypot(this.at.x - h.x, this.at.z - h.z); let left = 0, new1 = false, turnOf = 0;
    for (let i = 0; i < this.n; i++) {
      const sitter = this.c.getX(i) < 0.5, up = this.a.getW(i), gone = this.b.getW(i);
      if (up > 1e5) { // those that sit: while they are still well in the picture, one after another; the others come up a little before. (When the view stands high they are up by the time one could see them)
        const a = -(this.a.getX(i) * -this.way.x + this.a.getZ(i) * this.way.z), near = on + a; if (sitter ? near < 28 + 2.8 * h.going + 1.4 * w : on < 40 + 12 * h.going) this.a.setW(i, h.now + (sitter ? WAKES + 2.2 * R(20 + i) : 5 * R(30 + i))), (new1 = true); left++;
      } else if (gone > 1e5) { // and they go one by one: the first while one looks on and is near, the last when one is past
        const there = h.now - up - (sitter ? 5 : 9), stays = 7 + 6.5 * turnOf + 5 * R(50 + i); turnOf++; if (there > stays * (h.going < 0.2 ? 2 : on < 9 + 2.5 * h.going - 6 * turnOf ? 1 : 5) || (there > 0 && on < -16 - 5 * turnOf - 2 * h.going)) this.b.setW(i, h.now + 0.3 + 1.6 * R(70 + i)), (new1 = true); left++;
      } else { turnOf++; if (h.now < gone + 24) left++; }
    }
    if (d > 420 || (on < -130 && d > 150)) left = 0;
    if (!left && this.over > 1e8) { this.over = h.now + 5.5; for (let i = this.n; i < this.u.flock.value.x; i++) this.b.setW(i, h.now); new1 = true; }
    if (new1) this.a.needsUpdate = this.b.needsUpdate = true;
    if (h.now > this.over) this.clear(h.now), (this.next = h.now + every * (0.6 + 0.8 * R(5)));
  }
}

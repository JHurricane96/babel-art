// Birds that live on the ground: a loose flock that comes down out of the air onto open ground, feeds there, hops about, looks up when someone comes near, goes up one after another, swings round and settles again farther on.
// Nobody ever sees one appear: the first time they come flying from far off. (Before, on 2026-12-24, they were sent flying out of the bare soil: "it looks like they're flying out of the ground".)
// One flock is one draw call. Where each bird sits is told to the card once for each flight (two short lists); everything it does there, on its way and at the end of it is worked out in the shader from the time alone.
import * as THREE from "three";
import { hash2 } from "../vista/common";
import { EYE, flowing } from "../concept/stage/flow";
import { lit } from "./air";
import type { Here } from "./life";

export interface Sitter { /** Length, m (larger than life, to be seen). */ size: number; beat: number; glide: number; /** Breadth and length of its wings. */ chord: number; span: number; speed: number; back: string; belly: string; /** The end of its wings, and its head. */ dark: string; crest?: boolean }
export const SITTERS: Record<string, Sitter> = {
  /** Meadows and wet land: dark above, white below, broad round wings: it flickers black and white, and is seen from far off. */
  lapwing: { size: 0.86, beat: 15, glide: 0.12, chord: 1.45, span: 0.96, speed: 9, back: "#4c5a5c", belly: "#f8f4ea", dark: "#1f2226", crest: true },
  finch: { size: 0.6, beat: 23, glide: 0.3, chord: 1.25, span: 0.8, speed: 9, back: "#8a6a4c", belly: "#ead9bd", dark: "#453a34" },
  /** Dry country. */
  sandgrouse: { size: 0.8, beat: 19, glide: 0.1, chord: 1.2, span: 0.92, speed: 11, back: "#b08a58", belly: "#e8cfa2", dark: "#4a3828" },
};
const MOST = 18, TA = 0.55, TB = 0.9;
type P2 = { x: number; z: number };

/** A bird 1 long, nose to +x, its feet 0.27 under its middle. `part`: 0 body, 1 wing, 2 head, 3 leg, 4 tail, 5 crest. */
function shape(g: THREE.InstancedBufferGeometry) {
  const pos: number[] = [], wing: number[] = [], part: number[] = [], nor: number[] = [], idx: number[] = [], S = 7;
  const v = (x: number, y: number, z: number, p: number, w = 0, side = 0, n: [number, number, number] = [0, 1, 0]) => (pos.push(x, y, z), wing.push(w, side), part.push(p), nor.push(...n), part.length - 1);
  const tube = (rings: [number, number, number][], p: number) => { const ids = rings.map(([x, y, r]) => Array.from({ length: S }, (_, k) => { const a = (k / S) * Math.PI * 2; return v(x, y + r * Math.sin(a), r * 0.92 * Math.cos(a), p, 0, 0, [0, Math.sin(a), Math.cos(a)]); })); for (let i = 1; i < rings.length; i++) for (let k = 0; k < S; k++) { const [a, b, c, d] = [ids[i - 1][k], ids[i - 1][(k + 1) % S], ids[i][(k + 1) % S], ids[i][k]]; idx.push(a, b, c, a, c, d); } };
  tube([[0.3, 0.05, 0.035], [0.24, 0.03, 0.09], [0.12, 0, 0.125], [-0.04, -0.005, 0.13], [-0.2, 0.01, 0.095], [-0.36, 0.03, 0.035]], 0);
  tube([[0.21, 0.05, 0.055], [0.28, 0.1, 0.075], [0.35, 0.125, 0.072], [0.405, 0.12, 0.035], [0.5, 0.1, 0.004]], 2);
  for (const z of [1, -1]) idx.push(v(-0.26, 0.03, 0.035 * z, 4), v(-0.62, 0.02, 0.1 * z, 4), v(-0.6, 0.025, 0, 4)), idx.push(v(-0.26, 0.03, 0.035 * z, 4), v(-0.6, 0.025, 0, 4), v(-0.26, 0.04, 0, 4));
  idx.push(v(0.3, 0.17, 0, 5), v(0.35, 0.185, 0, 5), v(0.14, 0.28, 0, 5));
  for (const z of [1, -1]) { // (a wing: an arm and a broad hand, rounded at its end)
    const L: [number, number][] = [[0.17, 0], [0.2, 0.34], [0.17, 0.66], [0.06, 0.95], [-0.08, 1.02], [-0.17, 0.88], [-0.17, 0.62], [-0.16, 0.32], [-0.17, 0]], q = L.map(([x, w]) => v(x, 0.02, 0, 1, Math.max(w, 1e-4), z));
    for (const [a, b, c] of [[0, 1, 7], [0, 7, 8], [1, 2, 6], [1, 6, 7], [2, 3, 5], [2, 5, 6], [3, 4, 5]]) idx.push(q[a], q[b], q[c]);
    const t = 0.014, x = -0.02; idx.push(v(x - t, -0.09, 0.05 * z, 3), v(x + t, -0.09, 0.05 * z, 3), v(x + t, -0.27, 0.055 * z, 3)), idx.push(v(x - t, -0.09, 0.05 * z, 3), v(x + t, -0.27, 0.055 * z, 3), v(x - t, -0.27, 0.055 * z, 3)), idx.push(v(x - 0.03, -0.268, 0.055 * z, 3), v(x + 0.1, -0.268, 0.055 * z + 0.035, 3), v(x + 0.1, -0.268, 0.055 * z - 0.035, 3));
  }
  const put = (n: string, a: number[], k: number) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k));
  put("position", pos, 3), put("normal", nor, 3), put("wing", wing, 2), put("part", part, 1), put("color", new Array(pos.length).fill(1), 3), g.setIndex(idx);
}

export class GroundBirds {
  mesh: THREE.Mesh;
  private g = new THREE.InstancedBufferGeometry();
  private a = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4);
  private b = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4);
  u = {
    way: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) },
    /** Speed, when they are startled, how long the way is, how many. */
    fly: { value: new THREE.Vector4(9, 1e6, 1, 0) },
    /** Size, beats, gliding; 1: they set out in the air. */
    bird: { value: new THREE.Vector4(0.6, 20, 0.2, 0) },
    /** Breadth and length of wing; 1: they come down at the end; crest. */
    form: { value: new THREE.Vector4(1, 1, 1, 0) },
    baseA: { value: new THREE.Vector3() },
    baseB: { value: new THREE.Vector3() },
    backC: { value: new THREE.Color() },
    bellyC: { value: new THREE.Color() },
    darkC: { value: new THREE.Color() },
    eyeAt: EYE,
  };
  state: "away" | "flying" | "down" = "away";
  /** Where they are, or are going (the world's metres), when they will all be down, how often they have been put up, and what they are. */
  at: P2 = { x: 0, z: 0 };
  downAt = 0;
  rounds = 0;
  kind = "lapwing";
  private n = 0;
  private last = 0;
  constructor(seed: number, sun = lit) {
    shape(this.g);
    this.g.setAttribute("who", new THREE.InstancedBufferAttribute(Float32Array.from({ length: MOST * 4 }, (_, i) => hash2(i, seed, 541)), 4));
    this.g.setAttribute("seatA", this.a), this.g.setAttribute("seatB", this.b);
    this.g.instanceCount = 0;
    this.mesh = flowing(this.g, {
      lit: sun, leafy: "0.55", smear: 0.35, uniforms: this.u,
      decl: `attribute vec4 who, seatA, seatB; attribute vec2 wing; attribute float part; uniform vec4 way[8], fly, bird, form; uniform vec3 baseA, baseB, eyeAt, backC, bellyC, darkC;
        const float PI2 = 6.28318;
        float h1(float x) { return fract(sin(x * 57.31 + who.x * 311.7 + who.w * 74.7) * 43758.5453); }
        float turn(float a, float b, float k) { return a + (mod(b - a + 9.42478, PI2) - 3.14159) * k; }
        vec4 wayAt(float s) { float u = clamp(s / fly.z, 0.0, 1.0) * 5.0 + 1.0; int i = int(min(floor(u), 5.0)); float t = u - float(i); vec4 a = way[i - 1], b = way[i], c = way[i + 1], d = way[i + 2];
          return 0.5 * (2.0 * b + (c - a) * t + (2.0 * a - 5.0 * b + 4.0 * c - d) * t * t + (3.0 * b - a - 3.0 * c + d) * t * t * t); }
        // how long it is in the air; how far it has come t seconds after it left: it gathers speed, and at the end it brakes
        float lasts() { return fly.z / fly.x + (bird.w > 0.5 ? 0.0 : ${TA.toFixed(2)}) + ${TB.toFixed(2)}; }
        float slow(float t, float k) { t = max(t, 0.0); return t - k * (1.0 - exp(-t / k)); }
        float along2(float t) { float D = lasts(), go = bird.w > 0.5 ? max(t, 0.0) : slow(t, ${TA.toFixed(2)}); return form.z > 0.5 && t > 0.5 * D ? fly.z - fly.x * slow(D - t, ${TB.toFixed(2)}) : fly.x * go; }
        float left() { return fly.y + seatA.w; }
        /** On the ground: from one small place to the next in a few hops, and between them it pecks, or stands and looks. xy: where, from its seat; z: how high the hop is; w: which way it faces. e: how far it bows (peck), and how it turns its head. */
        vec2 spot(float i) { return vec2(h1(i * 1.7) - 0.5, h1(i * 2.3 + 5.0) - 0.5) * 1.5 * bird.x; }
        vec4 busy(float T, out vec2 e) { float per = 2.4 + 2.0 * who.y, c = T / per + who.z * 9.0 + 40.0, i = floor(c), u = fract(c), hop = 0.5 / per, go = smoothstep(1.0 - hop, 1.0, u); vec2 p0 = spot(i - 1.0), p1 = spot(i), p2 = spot(i + 1.0); vec2 d0 = p1 - p0, d1 = p2 - p1;
          float y0 = atan(d0.y, d0.x), y1 = atan(d1.y, d1.x), pecks = h1(i + 0.5) < 0.72 ? 1.0 : 0.0, win = smoothstep(0.08, 0.16, u) * smoothstep(1.0 - hop - 0.14, 1.0 - hop - 0.24, u);
          e.x = pecks * win * pow(0.5 - 0.5 * cos(T * (6.5 + 2.5 * who.x)), 0.55); e.y = (1.0 - pecks) * win * 0.9 * sin(floor(T * 1.3 + who.x * 7.0) * 2.4);
          return vec4(mix(p1, p2, go), abs(sin(go * 6.28318)) * 0.16 * bird.x, turn(y0, y1, smoothstep(1.0 - hop - 0.16, 1.0 - hop, u))); }
        // it has seen someone: it stands still, tall, and turns to go
        float startled() { return fly.y - 0.15 + 0.5 * who.w * min(1.0, seatA.w); }
        vec3 lies(float T, out vec4 b, out vec2 e, out float calm) { float t = T - left(), D = lasts(); if (form.z > 0.5 && t > 0.5 * D) { b = busy(T, e); calm = smoothstep(0.35, 1.3, t - D); return baseB + seatB.xyz + vec3(b.x, 0.0, b.y) * calm; } b = busy(min(T, startled()), e); calm = 1.0; return baseA + seatA.xyz + vec3(b.x, 0.0, b.y); }
        vec3 birdAt(float T) {
          float t = T - left(), s = along2(t), D = lasts(), rem = D - t; vec4 w = wayAt(s), g; vec2 e; float calm; vec3 seat = lies(T, g, e, calm); if (bird.w < 0.5 && t <= 0.0 || form.z > 0.5 && rem <= 0.0) return seat;
          vec3 d = normalize(wayAt(s + 1.0).xyz - wayAt(s - 1.0).xyz + vec3(0.0, 0.0, 1e-5)), r = normalize(cross(d, vec3(0.0, 1.0, 0.0))), u = cross(r, d);
          float an = who.z * PI2 + 0.35 * sin(T * 1.1 + who.w * 60.0), rad = sqrt(who.y) * w.w * (0.8 + 0.3 * sin(s * 0.13 - T * 0.7)), k1 = bird.w > 0.5 ? 1.0 : smoothstep(0.0, 17.0, s), k2 = form.z > 0.5 ? smoothstep(fly.z - 19.0, fly.z, s) : 0.0;
          vec3 band = r * cos(an) * rad * 1.35 + u * (0.25 + 0.5 * abs(sin(an))) * rad, o = mix(k2 > 0.0 ? band : mix(seat - wayAt(0.0).xyz, band, k1), seat - wayAt(fly.z).xyz, k2);
          // it springs steeply off, and comes down the last of it steeply too
          float up = bird.w > 0.5 ? 0.0 : 1.5 * (1.0 - exp(-3.2 * max(t, 0.0))) * exp(-0.4 * max(t, 0.0)), dn = form.z > 0.5 ? 0.9 * (1.0 - exp(-2.0 * max(rem, 0.0))) * exp(-0.45 * max(rem, 0.0)) : 0.0;
          return w.xyz + o + vec3(0.0, up * (1.0 - k2) + dn * k2, 0.0) + 0.12 * bird.x * min(1.0, min(max(t, 0.0), max(rem, 0.0))) * vec3(sin(T * 3.7 + who.w * 51.0), sin(T * 4.3 + who.w * 77.0), sin(T * 3.1 + who.w * 93.0)); }
        void whole(float T, vec3 q, vec3 qn, out vec3 p, out vec3 n) {
          float t = T - left(), D = lasts(), rem = D - t, lands = form.z; vec4 g; vec2 e; float calm; lies(T, g, e, calm); vec3 c = birdAt(T);
          bool after = lands > 0.5 && t > 0.5 * D; float air = (bird.w > 0.5 ? 1.0 : smoothstep(0.0, 0.2, t)) * (lands > 0.5 ? smoothstep(0.0, 0.3, rem) : 1.0), tall = after ? 1.0 - calm : smoothstep(startled(), startled() + 0.22, T);
          vec3 v = birdAt(T + 0.05) - birdAt(T - 0.03), gone = after ? wayAt(fly.z).xyz - wayAt(fly.z - 6.0).xyz : wayAt(5.0).xyz - wayAt(0.0).xyz; float flat1 = atan(gone.z, gone.x), yaw = after ? turn(flat1, g.w, calm) : turn(g.w, flat1 + 0.9 * (who.x - 0.5), smoothstep(0.0, 0.3, T - startled())); vec3 sit = vec3(cos(yaw), 0.0, sin(yaw)), f = normalize(mix(sit, normalize(v + 1e-5 * sit), air) + 1e-4 * sit), r = normalize(cross(f, vec3(0.0, 1.0, 0.0)));
          vec3 v2 = normalize(birdAt(T + 0.45) - birdAt(T + 0.4) + 1e-5 * sit); float roll = air * clamp(-2.2 * dot(v2 - normalize(v + 1e-5 * sit), r), -0.9, 0.9);
          // how it holds itself: level in the air, thrown up as it leaves, reared back as it lands; on the ground a little up, tall when it is wary, down to peck
          float leave = bird.w > 0.5 ? 0.0 : smoothstep(-0.12, 0.05, t) * exp(-2.4 * max(t, 0.0)), rear = lands > 0.5 ? smoothstep(1.0, 0.2, rem) * smoothstep(-0.25, 0.0, rem) : 0.0, still = 1.0 - air, bow = still * (1.0 - tall) * e.x, lift = 0.55 * leave * air + 0.9 * rear + still * (0.3 + 0.4 * tall - 0.9 * bow);
          vec3 u0 = cross(r, f), f2 = f * cos(lift) + u0 * sin(lift), u = cross(r, f2), r2 = r * cos(roll) + u * sin(roll), u2 = cross(r2, f2);
          // the wings: shut along its sides, thrown open as it springs, beating hard at first; shut again a moment after it is down
          float shut = (bird.w > 0.5 ? 0.0 : smoothstep(0.03, -0.07, t)) + (lands > 0.5 ? smoothstep(-0.08, -0.4, rem) : 0.0); shut = clamp(shut, 0.0, 1.0);
          float hard = max(leave, rear), w = T * bird.y * (1.0 + 0.14 * who.w) + who.w * 90.0, rest = smoothstep(1.0 - 2.0 * bird.z, 1.4 - 2.0 * bird.z, sin(T * 2.1 + who.w * 30.0)) * (1.0 - hard), big = 0.8 + 0.45 * hard, a = mix(big * sin(w) + 0.22, 0.14, rest), hand = mix(1.15 * big * sin(w - 1.0) + 0.12, 0.04, rest);
          vec3 l = q; if (part > 0.5 && part < 1.5) { float x = 0.02 + q.x * form.x, span = wing.x * form.y, a1 = min(span, 0.4), a2 = max(0.0, span - 0.4); vec3 wide = vec3(x + 0.06 - 0.16 * a2 * (1.0 - cos(hand)) - 0.1 * hard * span, 0.05 + a1 * sin(a) + a2 * sin(hand), wing.y * (0.06 + a1 * cos(a) + a2 * cos(hand))), closed = vec3(0.15 + 0.35 * q.x - 0.6 * wing.x, 0.075 + 0.3 * q.x - 0.035 * wing.x, wing.y * (0.118 - 0.07 * wing.x)); l = mix(wide, closed, shut); }
          if (part > 1.5 && part < 2.5 || part > 4.5) { if (part > 4.5 && form.w < 0.5) l = vec3(0.28, 0.1, 0.0); float hp = still * (-0.2 - 0.3 * tall - 0.75 * bow) - 0.8 * rear - 0.45 * leave * air, hy = still * (1.0 - tall) * e.y; vec2 h = l.xy - vec2(0.2, 0.05); h = mat2(cos(hp), sin(hp), -sin(hp), cos(hp)) * h; l = vec3(0.2 + h.x * cos(hy) + 0.03 * bow, 0.05 + h.y + still * 0.055 * tall, l.z + h.x * sin(hy)); }
          if (part > 2.5 && part < 3.5) { float legs = max(still, max(smoothstep(0.3, 0.1, t) * step(bird.w, 0.5), smoothstep(0.7, 0.35, rem) * lands)); l = mix(vec3(-0.12 + 0.3 * q.y, -0.075, q.z * 0.6), q, legs); if (still > 0.0) { vec2 h = l.xy; float b = -lift * still; l.xy = mix(l.xy, vec2(0.0, -0.09) + mat2(cos(b), sin(b), -sin(b), cos(b)) * (h - vec2(0.0, -0.09)), still); } }
          if (part > 3.5 && part < 4.5) l.z *= 1.0 + 1.6 * hard;
          float live = (bird.w > 0.5 ? smoothstep(0.0, 5.0, t) : 1.0) * (lands > 0.5 ? 1.0 : smoothstep(fly.z, fly.z - 30.0, along2(t))), k = max(bird.x, 0.0105 * distance(c, eyeAt)) * (0.9 + 0.2 * who.w) * live;
          c.y += still * (0.27 * k + g.z * calm * (after ? 1.0 : 1.0 - tall)) + (1.0 - still) * 0.27 * k * max(smoothstep(0.35, 0.0, t) * step(bird.w, 0.5), smoothstep(0.35, 0.0, rem) * lands) - 0.07 * k * smoothstep(-0.16, -0.05, t) * smoothstep(0.04, -0.04, t) * step(bird.w, 0.5);
          p = c + (f2 * l.x + u2 * l.y + r2 * l.z) * k; n = part > 0.5 && part < 1.5 ? normalize(mix(u2, normalize(u2 * 0.6 + r2 * wing.y), shut)) : normalize(f2 * qn.x + u2 * qn.y + r2 * qn.z); }`,
      pose: `if (float(gl_InstanceID) >= fly.w) { p = vec3(0.0, -1e5, 0.0); return; } float air = step(0.15, T - left()) * step(0.4, form.z > 0.5 ? lasts() - T + left() : 1.0), k = deform > 0.0 ? air * clamp(0.4 - position.x + 0.5 * wing.x * wing.x, 0.0, 1.3) : 0.0; whole(T - 0.045 * deform * sqrt(pace) * k, position, normal, p, n); wetK = deform > 0.0 ? smoothstep(0.35, 1.0, k) : 1.0; a = position + who.w * 31.0;`,
      tint: `{ vec3 c = backC * (0.85 + 0.35 * who.w); if (part < 0.5) { c = mix(c, bellyC, smoothstep(0.055, 0.0, position.y)); c = mix(c, darkC, smoothstep(0.17, 0.21, position.x) * smoothstep(-0.08, -0.03, position.y)); } else if (part < 1.5) { vec3 P, M; whole(windT, position, normal, P, M); float tip = smoothstep(0.5, 0.62, wing.x); if (dot(M, eyeAt - P) * 1.0 < 0.0) c = mix(bellyC, darkC, tip); else c = mix(c, darkC, tip); } else if (part < 2.5) c = mix(position.y < 0.085 ? bellyC : darkC, darkC, smoothstep(0.37, 0.42, position.x)); else if (part < 3.5) c = darkC * 1.3; else if (part < 4.5) c = mix(bellyC, darkC, smoothstep(-0.5, -0.56, position.x)); else c = darkC; vColor.rgb = c; }`,
    });
    this.mesh.visible = false;
  }
  clear() { this.state = "away"; this.mesh.visible = false; this.g.instanceCount = 0; }
  moved(by: THREE.Vector3) { for (const w of this.u.way.value) (w.x -= by.x), (w.y -= by.y), (w.z -= by.z); this.u.baseA.value.sub(by), this.u.baseB.value.sub(by); }

  /** Seats for the flock round a place: a loose crowd, none on top of another, each at the ground's own height there. */
  private seats(h: Here, at: P2, base: THREE.Vector3, into: THREE.InstancedBufferAttribute, wide: number) {
    const y0 = h.height(at.x, at.z), got: P2[] = []; base.set(at.x - h.origin.x, y0, -(at.z - h.origin.z));
    for (let i = 0; i < this.n; i++) { let best: P2 = { x: 0, z: 0 }, score = -1e9; for (let k = 0; k < 14; k++) { const a = hash2(i * 31 + k, this.last, 551) * Math.PI * 2, r = wide * Math.sqrt(hash2(i * 31 + k, this.last, 552)), p = { x: Math.cos(a) * r * 1.5, z: Math.sin(a) * r }, far = Math.min(1.6, ...got.map((g) => Math.hypot(g.x - p.x, g.z - p.z))), s = far + 1.4 * (h.open?.(at.x + p.x, at.z + p.z) ?? 0.5); if (s > score) (score = s), (best = p); } got.push(best); into.setXYZ(i, best.x, h.height(at.x + best.x, at.z + best.z) - y0, -best.z); }
    this.last++; into.needsUpdate = true;
  }
  /** A place to come down: open ground, not steep, above the water, clear of trees; between `near` and `far` metres from `from`, within `wide` radians of a direction (0 north, clockwise). */
  static place(h: Here, from: P2, dir: number, wide: number, near: number, far: number, seed: number): P2 | null {
    let best: P2 | null = null, score = 0.35;
    for (let k = 0; k < 40; k++) { const a = dir + wide * (2 * hash2(k, seed, 561) - 1), d = near + (far - near) * hash2(k, seed, 562), p = { x: from.x + Math.sin(a) * d, z: from.z + Math.cos(a) * d }, y = h.height(p.x, p.z); if (y < 0.6 || h.crowns(p.x, p.z, 6) > 0) continue; const slope = Math.hypot(h.height(p.x + 3, p.z) - y, h.height(p.x, p.z + 3) - y) / 3; if (slope > 0.32) continue; let o = 0; for (const [u, v] of [[0, 0], [2.5, 0], [-2.5, 0], [0, 2], [0, -2]]) o += (h.open?.(p.x + u, p.z + v) ?? 0.4) / 5; const s = o - 0.6 * slope; if (s > score) (score = s), (best = p); }
    return best;
  }
  /** How wide to swing out, and to which side (`side` if both are as good), so that no trees stand in the way. */
  private round(h: Here, a: P2, b: P2, side: number, high: number) { const L = Math.hypot(b.x - a.x, b.z - a.z) || 1; let best = side * 15, cost = 1e9; [15, 9, 21, -15, -9, -21, 3].forEach((k, i) => { let c = 0.4 * i; for (let j = 1; j < 12; j++) { const u = j / 12, w = Math.sin(Math.PI * u) ** 0.9 * k * side, x = a.x + (b.x - a.x) * u + ((b.z - a.z) / L) * w, z = a.z + (b.z - a.z) * u - ((b.x - a.x) / L) * w, t = h.crowns(x, z, 7); if (t > 0) c += Math.max(0, t + 1.5 - h.height(x, z) - high * Math.min(1, 1.6 * Math.sin(Math.PI * u))); } if (c < cost) (cost = c), (best = k * side); }); return best; }
  /** Send them: from their seats (or out of the air, `from` far off) to seats round `to`; with no `to` they fly off and are gone far away. */
  private go(h: Here, from: P2, to: P2 | null, away: number, swing: number, high: number, air: boolean) {
    const b = SITTERS[this.kind], end = to ?? { x: from.x + Math.sin(away) * 170, z: from.z + Math.cos(away) * 170 }, dx = end.x - from.x, dz = end.z - from.z, L = Math.hypot(dx, dz) || 1, sx = dz / L, sz = -dx / L, W = this.u.way.value, put = (i: number, x: number, z: number, y: number, w: number) => W[i].set(x - h.origin.x, y, -(z - h.origin.z), w);
    for (let i = 1; i <= 6; i++) { const u = (i - 1) / 5, bow = Math.sin(Math.PI * u) ** 0.9 * swing, x = from.x + dx * u + sx * bow, z = from.z + dz * u + sz * bow, g = h.height(x, z), c = h.crowns(x, z, 12), up = i === 1 && !air ? 0 : i === 6 && to ? 0 : high * [air ? 1.1 : 0, 0.8, 1, 0.95, 0.62, to ? 0 : 1.2][i - 1]; put(i, x, z, Math.max(g + up, c > 0 ? c + 2 : -1e9), 2.6 + 1.2 * Math.sin(Math.PI * u)); }
    W[0].copy(W[1]).multiplyScalar(2).sub(W[2]), (W[0].w = W[1].w); if (!air) W[0].y = W[1].y - 0.2 * high; W[7].copy(W[6]).multiplyScalar(2).sub(W[5]), (W[7].w = W[6].w); if (to) W[7].y = W[6].y - 0.1 * high;
    let long = 0; for (let i = 1; i < 6; i++) long += Math.hypot(W[i + 1].x - W[i].x, W[i + 1].y - W[i].y, W[i + 1].z - W[i].z);
    if (to) this.seats(h, to, this.u.baseB.value, this.b, 2.6);
    let latest = 0; for (let i = 0; i < this.n; i++) latest = Math.max(latest, this.a.getW(i));
    this.u.fly.value.set(b.speed, h.now, long, this.n), this.u.bird.value.set(b.size, b.beat, b.glide, air ? 1 : 0), this.u.form.value.set(b.chord, b.span, to ? 1 : 0, b.crest ? 1 : 0), this.u.backC.value.set(b.back), this.u.bellyC.value.set(b.belly), this.u.darkC.value.set(b.dark);
    this.state = "flying"; this.at = end; this.downAt = h.now + latest + long / b.speed + TA + TB; this.g.instanceCount = this.n; this.mesh.visible = true;
  }
  /** They come: out of the air from far off, down to a place ahead. */
  come(h: Here, kind: string, n: number, to: P2, from: P2, swing: number) { this.kind = kind; this.n = Math.min(MOST, n); this.rounds = 0; for (let i = 0; i < this.n; i++) this.a.setXYZW(i, 0, 0, 0, 1.6 * hash2(i, this.last, 571)); this.a.needsUpdate = true; this.go(h, from, to, 0, swing, 9, true); }
  step(h: Here) {
    if (this.state === "away") return;
    if (this.state === "flying") {
      if (h.now < this.downAt + (this.u.form.value.z ? 1.5 : 0)) return;
      if (!this.u.form.value.z) return this.clear();
      // all are down and at ease: where they came down is where they sit
      this.a.array.set(this.b.array); for (let i = 0; i < this.n; i++) this.a.setW(i, 0); this.a.needsUpdate = true; this.u.baseA.value.copy(this.u.baseB.value); this.u.bird.value.w = 0; this.u.fly.value.y = 1e6; this.state = "down";
    }
    const d = Math.hypot(this.at.x - h.x, this.at.z - h.z), wary = 15 + 5 * hash2(this.last, 3, 581) + 1.7 * h.going, ahead = (this.at.x - h.x) * Math.sin(h.way) + (this.at.z - h.z) * Math.cos(h.way);
    if (d > 190 || (ahead < -60 && d > 90)) return this.clear(); if (d > wary) return;
    // someone is too near. The nearest go first, the rest within a second or so, one or two late
    const o = this.u.baseA.value; let first = 1e9; const far = Array.from({ length: this.n }, (_, i) => { const q = Math.hypot(this.a.getX(i) + o.x + h.origin.x - h.x, -(this.a.getZ(i) + o.z) + h.origin.z - h.z); first = Math.min(first, q); return q; });
    far.forEach((q, i) => this.a.setW(i, 0.62 + 0.13 * (q - first) + 0.4 * hash2(i, this.last, 572) ** 2 + (hash2(i, this.last, 573) > 0.88 ? 0.7 : 0))), (this.a.needsUpdate = true);
    this.rounds++; const side = (this.at.x - h.x) * Math.cos(h.way) - (this.at.z - h.z) * Math.sin(h.way) >= 0 ? 1 : -1, quick = h.going > 5, to = quick || this.rounds > 3 ? null : GroundBirds.place(h, h, h.way + side * 0.12, 0.42, 44, 68, this.last * 7 + 1);
    this.go(h, this.at, to, h.way + side * (quick ? 1.5 : 0.7), to ? this.round(h, this.at, to, side, 7.5) : side * 10, to ? 7.5 : 12, false);
  }
}

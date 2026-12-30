// Birds that live on the ground: a loose flock that comes down out of the air onto open ground, feeds there, hops about, looks up when someone comes near, goes up one after another, swings round and settles again farther on.
// Nobody ever sees one appear: the first time they come flying from far off. (Before, on 2026-12-24, they were sent flying out of the bare soil: "it looks like they're flying out of the ground".)
// One flock is one draw call. Where each bird sits is told to the card once for each flight (two short lists); everything it does there, on its way and at the end of it is worked out in the shader from the time alone.
import * as THREE from "three";
import { hash2 } from "../vista/common";
import { EYE, flowing } from "../concept/stage/flow";
import { lit } from "./air";
import type { Here } from "./life";

export interface Sitter { /** Length, m (larger than life, to be seen). */ size: number; beat: number; glide: number; /** Breadth and length of its wings. */ chord: number; span: number; speed: number; back: string; belly: string; /** The end of its wings, and its head. */ dark: string; /** A plover: it has a crest, and runs where others hop. */ crest?: boolean }
export const SITTERS: Record<string, Sitter> = {
  /** Meadows and wet land: dark above, white below, broad round wings: it flickers black and white, and is seen from far off. */
  lapwing: { size: 0.86, beat: 16, glide: 0.12, chord: 1.0, span: 1.06, speed: 9.5, back: "#2f8f8a", belly: "#fffaf0", dark: "#121a33", crest: true },
  finch: { size: 0.6, beat: 23, glide: 0.3, chord: 1.25, span: 0.8, speed: 9, back: "#8a6a4c", belly: "#ead9bd", dark: "#453a34" },
  /** Dry country. */
  sandgrouse: { size: 0.8, beat: 19, glide: 0.1, chord: 1.2, span: 0.92, speed: 11, back: "#b08a58", belly: "#e8cfa2", dark: "#4a3828" },
};
/** How far a bird is drawn out as it leaves: 1 was "closer but a bit too dramatic", at 0.3 the strokes "seem completely gone" (the owner, 2026-12-24, both). */
const DRAWN = 0.6;
/**
 * The strokes that a wing leaves: how `long`, and the `ink` one at its end shorter than the others; how much each beat `keeps` of the one before, up to which beat (`gone`); how far round the beat they
 * are drawn (`sweep`), how far in the wing itself is `pushed`; how `wide`, how `thick`, how they `taper`; the `tongues` of the wing's hind edge; the `body`'s own. Halfway between whole wings pulled out
 * ("a bit too in-your-face") and a ragged edge ("too subtle"): "something where you can clearly see and appreciate the deformation" (the owner, 2026-12-25). With 1, 0.14, 0.66, 4.5, 2.3, 0.66, 0.2, 0.8, 0.74,
 * 0.3, 0.4 it is the subtle one.
 */
const HALF = { long: 1.75, ink: -0.14, keeps: 0.83, sweep: 3.1, gone: 5.4, pushed: 1, wide: 0.32, tongues: 0.65, body: 0.48, thick: 0.95, taper: 0.7 }, f = (x: number) => x.toFixed(3);
/** How slowly they gather speed and brake (s). (At 0.3 they left at three times the pull of the earth and stood a metre up after a fifth of a second: "airborne immediately without regard for physics".) */
const MOST = 18, TA = 1.15, TB = 0.9;
export type P2 = { x: number; z: number };
/** How far to the side they are, `u` of the way along: out quickly at first, straight across the view of whoever put them up (flying away, nobody would see how long they are drawn out). */
const bow = (u: number) => Math.sin(Math.PI * u ** 0.62);

/** A bird 1 long, nose to +x, its feet 0.27 under its middle. `part`: 0 body, 1 wing, 2 neck and head, 3 leg, 4 tail, 5 crest, 6 the stroke its body leaves, 7 the stroke of a wing. `wing`: on a wing how far out, and which side; on the neck how much it goes with the head (0 at its root); on a leg how far down (0 hip, 1 foot), and which side; on a stroke how far back (0 at the bird, 1 at its end), and which wing. A stroke's `position.z` is how far across it is, -1 to 1; a wing's is four lines of the brush, and `position.x` says which. 8: what its feet throw up.
 * Fine along the wings' hind edges and round the body: there the brush draws it out in streaks. */
function shape(g: THREE.InstancedBufferGeometry) {
  const pos: number[] = [], wing: number[] = [], part: number[] = [], nor: number[] = [], idx: number[] = [], S = 8;
  const v = (x: number, y: number, z: number, p: number, w = 0, side = 0, n: [number, number, number] = [0, 1, 0]) => (pos.push(x, y, z), wing.push(w, side), part.push(p), nor.push(...n), part.length - 1);
  const tube = (rings: [number, number, number, number?][], p: number) => { const ids = rings.map(([x, y, r, w]) => Array.from({ length: S }, (_, k) => { const a = (k / S) * Math.PI * 2; return v(x, y + r * Math.sin(a), r * 0.92 * Math.cos(a), p, w ?? 0, 0, [0, Math.sin(a), Math.cos(a)]); })); for (let i = 1; i < rings.length; i++) for (let k = 0; k < S; k++) { const [a, b, c, d] = [ids[i - 1][k], ids[i - 1][(k + 1) % S], ids[i][(k + 1) % S], ids[i][k]]; idx.push(a, b, c, a, c, d); } };
  tube([[0.3, 0.05, 0.035], [0.24, 0.03, 0.09], [0.12, 0, 0.125], [-0.04, -0.005, 0.13], [-0.14, 0, 0.115], [-0.24, 0.015, 0.082], [-0.36, 0.03, 0.03]], 0);
  tube([[0.17, 0.03, 0.075, 0], [0.225, 0.06, 0.062, 0.25], [0.27, 0.09, 0.06, 0.6], [0.31, 0.115, 0.07, 1], [0.355, 0.125, 0.069, 1], [0.4, 0.12, 0.036, 1], [0.5, 0.1, 0.004, 1]], 2);
  for (let k = 0; k < 6; k++) { const a = (k / 6 - 0.5) * 0.36, b = ((k + 1) / 6 - 0.5) * 0.36; idx.push(v(-0.26, 0.03, a * 0.2, 4), v(-0.6, 0.02, a * 0.62, 4), v(-0.6, 0.02, b * 0.62, 4)), idx.push(v(-0.26, 0.03, a * 0.2, 4), v(-0.6, 0.02, b * 0.62, 4), v(-0.26, 0.03, b * 0.2, 4)); }
  idx.push(v(0.3, 0.17, 0, 5, 1), v(0.35, 0.185, 0, 5, 1), v(0.15, 0.265, 0, 5, 1));
  const at = (L: number[], u: number) => { const q = u * (L.length - 1), i = Math.min(L.length - 2, Math.floor(q)); return L[i] + (L[i + 1] - L[i]) * (q - i); };
  for (const z of [1, -1]) {
    const lead = [0.19, 0.25, 0.25, 0.18, 0.03, -0.22], trail = [-0.27, -0.23, -0.2, -0.2, -0.24, -0.29], N = 14, K = 4, ids: number[][] = [];
    for (let i = 0; i <= N; i++) { const u = i / N, a = at(lead, u), b = at(trail, u); ids.push(Array.from({ length: K + 1 }, (_, k) => v(a + (b - a) * (k / K), 0.02, 0, 1, Math.max(1.02 * u, 1e-4), z))); }
    for (let i = 0; i < N; i++) for (let k = 0; k < K; k++) idx.push(ids[i][k], ids[i + 1][k], ids[i + 1][k + 1], ids[i][k], ids[i + 1][k + 1], ids[i][k + 1]);
    // (a leg: three thin sides, from the hip to the joint that bends back, and to the foot; two toes)
    const ring = (w: number, r: number) => [0, 1, 2].map((k) => v(r * Math.cos(k * 2.094), 0, r * Math.sin(k * 2.094), 3, w, z)), R = [ring(0, 0.026), ring(0.5, 0.012), ring(1, 0.011)];
    for (let i = 0; i < 2; i++) for (let k = 0; k < 3; k++) idx.push(R[i][k], R[i][(k + 1) % 3], R[i + 1][(k + 1) % 3], R[i][k], R[i + 1][(k + 1) % 3], R[i + 1][k]);
    idx.push(v(-0.03, 0.004, 0, 3, 1, z), v(0.1, 0.004, 0.035, 3, 1, z), v(0.1, 0.004, -0.035, 3, 1, z));
  }
  // the strokes: strips laid along the way the bird, or the end of its wing, has just come
  const strip = (p: number, side: number, long: number, across: number, which = 0) => { const ids = Array.from({ length: long + 1 }, (_, i) => Array.from({ length: across + 1 }, (_, k) => v(which, 0, (2 * k) / across - 1, p, i / long, side))); for (let i = 0; i < long; i++) for (let k = 0; k < across; k++) idx.push(ids[i][k], ids[i + 1][k], ids[i + 1][k + 1], ids[i][k], ids[i + 1][k + 1], ids[i][k + 1]); };
  strip(6, 0, 16, 4); for (const z of [1, -1]) for (let k = 0; k < 4; k++) strip(7, z, 12, 1, k);
  for (let k = 0; k < 4; k++) { const q = [[-1, -1], [1, -0.6], [0.8, 1], [-0.7, 0.7]].map(([x, z]) => v(x, 0, z, 8, k)); idx.push(q[0], q[1], q[2], q[0], q[2], q[3]); }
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
    /** Breadth and length of wing; 1: they come down at the end; 1: a plover's ways (a crest, and it runs; others hop). */
    form: { value: new THREE.Vector4(1, 1, 1, 0) },
    /** To which side they lean as they go up: 1 to their left, -1 to their right (0 not). */
    lean: { value: 0 },
    /** How the ground rises to +x and to +z, where they sit and where they go. */
    slope: { value: new THREE.Vector4() },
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
  /** Whether they come down at the end of their way, or are going for good. */
  get stays() { return this.u.form.value.z > 0.5; }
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
      lit: sun, leafy: "0.55", smear: 0.15, uniforms: this.u,
      decl: `attribute vec4 who, seatA, seatB; attribute vec2 wing; attribute float part; uniform vec4 way[8], fly, bird, form, slope; uniform float lean; uniform vec3 baseA, baseB, eyeAt, backC, bellyC, darkC;
        const float PI2 = 6.28318; float pt; vec2 wg;
        // what one bird is about at one moment (now1() sets it, once for each point: these long sums must not be done over and over): where from its seat, how it holds itself, how much and how far it steps, how fast it runs, how suddenly it moves, how settled it is; whether it is past the half of its way; where it sat
        vec4 gB, gE; float lag1, trot, steps, quick, calm; vec2 going; bool after; vec3 seat0;
        float h1(float x) { return fract(sin(x * 57.31 + who.x * 311.7 + who.w * 74.7) * 43758.5453); }
        float turn(float a, float b, float k) { return a + (mod(b - a + 9.42478, PI2) - 3.14159) * k; }
        vec4 wayAt(float s) { float u = clamp(s / fly.z, 0.0, 1.0) * 5.0 + 1.0; int i = int(min(floor(u), 5.0)); float t = u - float(i); vec4 a = way[i - 1], b = way[i], c = way[i + 1], d = way[i + 2];
          return 0.5 * (2.0 * b + (c - a) * t + (2.0 * a - 5.0 * b + 4.0 * c - d) * t * t + (3.0 * b - a - 3.0 * c + d) * t * t * t); }
        // how long it is in the air; how far it has come t seconds after it left: it gathers speed, and at the end it brakes
        float lasts() { return fly.z / fly.x + (bird.w > 0.5 ? 0.0 : ${TA.toFixed(2)}) + ${TB.toFixed(2)}; }
        float slow(float t, float k) { t = max(t, 0.0); return t - k * (1.0 - exp(-t / k)); }
        float along2(float t) { float D = lasts(), go = bird.w > 0.5 ? max(t, 0.0) : slow(t, ${TA.toFixed(2)}); return form.z > 0.5 ? mix(fly.x * go, fly.z - fly.x * slow(D - t, ${TB.toFixed(2)}), smoothstep(0.35, 0.65, t / D)) : fly.x * go; }
        float left() { return fly.y + seatA.w; }
        // the beat of its wings, t seconds after it left: they are thrown up while it still stands; the first strokes are slower and deeper than those in flight. At PI / 2 they are at the top, and go down till 3 PI / 2
        float rate() { return bird.y * (1.0 + 0.14 * who.w); }
        float beat(float t) { float q = max(t + 0.08, 0.0); return 1.5708 + rate() * (q - 0.19 * (1.0 - exp(-q / 0.6))); }
        /** On the ground: from one small place to the next in a quick run (or hops), and stop; between them it feeds, or stands and looks. Each of these is short and sudden, with stillness in between: nothing swings.
         * Gives xy: where, from its seat; z: how high a hop is; w: which way it faces. e: how far it leans down; the jab of its beak; how its head is turned; how far into its run it is (steps), 0 when it stands. */
        vec2 spot(float i) { return vec2(h1(i * 1.7) - 0.5, h1(i * 2.3 + 5.0) - 0.5) * 1.15 * bird.x; }
        // the head goes up a little first; then down, one to three jabs, none as long after the last as the one before; then up, a little too far, and still
        vec2 bout(float x, float k) { float n = 1.0 + floor(h1(k + 0.13) * 2.99), jab = 0.0, last = 0.24; for (int j = 0; j < 3; j++) { if (float(j) >= n) break; float d = x - last; jab = max(jab, smoothstep(-0.08, 0.0, d) * (1.0 - smoothstep(0.03, 0.15, d)) * (0.7 + 0.3 * h1(k + float(j) + 0.51))); last += 0.21 + 0.2 * h1(k + float(j) + 0.71); }
          float o = x - last; return vec2(smoothstep(0.0, 0.18, x) * (1.0 - smoothstep(-0.02, 0.17, o)) - 0.16 * smoothstep(-0.1, -0.02, x) * smoothstep(0.08, 0.0, x) - 0.2 * smoothstep(0.08, 0.19, o) * (1.0 - smoothstep(0.2, 0.46, o)), jab); }
        /** Which way it looks, time number g: about one time in three straight on, and stays so. */
        float looks(float g) { return h1(g + 0.3) < 0.22 ? 0.0 : sin(g * 2.4 + who.y * 9.0); }
        vec4 busy(float T, out vec4 e) { going = vec2(0.0);
          float per = 3.1 + 2.2 * who.y, c = T / per + who.z * 9.0 + 40.0, i = floor(c), x = fract(c) * per, go; vec2 p0 = spot(i - 1.0), p1 = spot(i), p2 = spot(i + 1.0), d0 = p1 - p0, d1 = p2 - p1; float run = 0.3 + 0.32 * length(d1) / bird.x; go = smoothstep(per - run, per, x);
          float y0 = atan(d0.y, d0.x), y1 = atan(d1.y, d1.x), s0 = 0.24 + 0.35 * h1(i + 0.1), by = mod(y1 - y0 + 9.42478, PI2) - 3.14159, much = abs(by) / 3.14159, t0 = per - run - 0.22 - 0.55 * much, round1 = smoothstep(t0, per - run + 0.04, x);
          e = vec4(0.0); for (int j = 0; j < 2; j++) if (j == 0 ? h1(i + 0.5) < 0.82 : per > 4.3 && h1(i + 0.9) > 0.4) { vec2 b = bout(x - s0 - 1.5 * float(j), i + 0.37 * float(j)); if (j == 0 || abs(b.x) > abs(e.x)) e.xy = b; }
          // it looks about, no two looks as long as each other; and before it turns to go somewhere, its head has turned there
          float q = T * (1.1 + 0.6 * who.w) + who.x * 7.0, g0 = floor(q), at = 0.62 * h1(g0 + 0.77), a = looks(g0 - 1.0), b1 = looks(g0), f = fract(q) - at; e.z = (mix(a, b1, smoothstep(0.0, 0.2, f)) + 0.1 * (b1 - a) * smoothstep(0.1, 0.2, f) * smoothstep(0.38, 0.2, f)) * 0.85 * (1.0 - clamp(e.x, 0.0, 1.0)) * smoothstep(t0, t0 - 0.2, x);
          e.z += clamp(by * 0.6, -0.95, 0.95) * smoothstep(t0 - 0.15, t0 + 0.06, x) * (1.0 - smoothstep(0.25, 1.0, round1));
          // its steps: as it runs, and small ones as it turns round where it stands
          if (form.w > 0.5) { steps = go > 0.0 ? go * max(1.0, floor(length(d1) / (0.26 * bird.x) + 0.5)) : round1 * (1.0 + floor(much * 3.0)); trot = go > 0.0 ? smoothstep(0.0, 0.12, go) * smoothstep(1.0, 0.86, go) : 0.6 * smoothstep(0.0, 0.2, round1) * smoothstep(1.0, 0.8, round1) * smoothstep(0.08, 0.25, much); } else trot = steps = 0.0;
          float fr = clamp((x - per + run) / run, 0.0, 1.0); going = d1 * 6.0 * fr * (1.0 - fr) / run; quick = 0.35 * length(going) / bird.x + 2.2 * much * round1 * (1.0 - round1);
          return vec4(mix(p1, p2, go), form.w > 0.5 ? 0.0 : abs(sin(go * 6.28318)) * 0.16 * bird.x, y0 + by * round1); }
        // it has seen someone: it stands still, tall, and turns to go
        float startled() { return fly.y + 0.35 * who.w * min(1.0, seatA.w); }
        void now1(float T) { float t = T - left(), D = lasts(); after = form.z > 0.5 && t > 0.5 * D; gB = busy(after ? T : min(T, startled()), gE); calm = 1.0; seat0 = baseA + seatA.xyz; if (after) calm = smoothstep(0.3, 1.15, t - D); else seat0 += vec3(gB.x, dot(slope.xy, gB.xy), gB.y); }
        /** Where it is in the air, and where it sits before and after that (now1 must have been asked first). */
        vec3 birdAt(float T) { // (what is asked for at several moments is asked for in a loop, here and below: each call is a copy of all it calls, and with some 250 of wayAt the four programs took longer to be made than all the page's others)
          float t = T - left(), s = along2(t), D = lasts(), rem = D - t; vec4 by[3]; for (int i = 0; i < 3; i++) by[i] = wayAt(s + float(i - 1)); vec4 w = by[1]; vec3 seat1 = baseB + seatB.xyz; if (bird.w < 0.5 && t <= 0.0) return seat0; if (form.z > 0.5 && rem <= 0.0) return seat1;
          vec3 d = normalize(by[2].xyz - by[0].xyz + vec3(0.0, 0.0, 1e-5)), r = normalize(cross(d, vec3(0.0, 1.0, 0.0))), u = cross(r, d);
          float an = who.z * PI2 + 0.35 * sin(T * 1.1 + who.w * 60.0), rad = 1.3 * sqrt(who.y) * w.w * (0.8 + 0.3 * sin(s * 0.13 - T * 0.7)), k1 = bird.w > 0.5 ? 1.0 : smoothstep(0.0, 13.0, s), k2 = form.z > 0.5 ? smoothstep(fly.z - 19.0, fly.z, s) : 0.0;
          vec3 o1 = r * (who.x - 0.5) * 0.9 * s * exp(-s / 16.0) * (1.0 - bird.w), band = o1 + r * cos(an) * rad * 1.35 + u * (0.95 * abs(sin(an)) + 0.05) * rad, o = mix(k2 > 0.0 ? band : mix(seat0 - way[1].xyz + o1, band, k1), seat1 - way[6].xyz, k2);
          // its legs throw it off the ground, then its wings lift it, stroke by stroke: up with each beat down, a little sag between; and it comes down the last of the way steeply too
          float q = max(t, 0.0), up = bird.w > 0.5 ? 0.0 : 1.15 * q * exp(-1.7 * q) + 1.9 * (1.0 - (1.0 + 2.6 * q) * exp(-2.6 * q)) * exp(-0.3 * q) + 0.085 * bird.x * cos(beat(t)) * smoothstep(0.05, 0.35, q) * exp(-0.8 * q), dn = form.z > 0.5 ? 0.9 * (1.0 - exp(-2.0 * max(rem, 0.0))) * exp(-0.45 * max(rem, 0.0)) : 0.0;
          return w.xyz + o + vec3(0.0, up * (1.0 - k2) + dn * k2, 0.0) + 0.12 * bird.x * min(1.0, min(max(t, 0.0), max(rem, 0.0))) * vec3(sin(T * 3.7 + who.w * 51.0), sin(T * 4.3 + who.w * 77.0), sin(T * 3.1 + who.w * 93.0)); }
        /** 1 while it is on the ground. */
        float grip(float T) { float t = T - left(); return max(bird.w > 0.5 ? 0.0 : smoothstep(0.02, -0.4, t), form.z > 0.5 ? smoothstep(0.0, 0.25, t - lasts()) : 0.0); }
        /** On the ground it does nothing all of a piece: the beak goes first, the neck is drawn after it, then the back, and the tail comes last (s, how long each point is behind). So a peck runs down through it, and it bends as it turns. */
        float after1() { if (part > 2.5 && part < 3.5) return 0.05 * (1.0 - wing.x); if (part > 1.5 && part < 2.5) return 0.05 * (1.0 - wing.x) + 0.02 * smoothstep(0.42, 0.28, position.x) * wing.x; if (part > 4.5) return 0.02 + 0.07 * smoothstep(0.32, 0.15, position.x);
          float x = part > 0.5 && part < 1.5 ? 0.15 + 0.35 * position.x - 0.6 * wing.x : position.x; return 0.05 + 0.1 * (0.17 - x) + 0.05 * smoothstep(-0.28, -0.6, x); }
        /** One point of it: as it holds itself at T, where it was late seconds before that (the brush pulls it out behind). In the air how it holds itself must hardly be late, or a wing would be in two beats at once. */
        void whole(float T, float late, vec3 q, vec3 qn, out vec3 p, out vec3 n) {
          now1(T); vec4 g = gB, e = gE; float runs = trot, stepped = steps, t = T - left(), D = lasts(), rem = D - t, lands = form.z, up0 = step(bird.w, 0.5);
          float air = (up0 < 0.5 ? 1.0 : smoothstep(0.0, 0.3, t)) * (lands > 0.5 ? smoothstep(0.0, 0.3, rem) : 1.0), still = 1.0 - air, tall = after ? 1.0 - calm : smoothstep(startled(), startled() + 0.2, T); e *= after ? calm : 1.0 - tall; runs *= after ? calm : 1.0 - tall;
          // (down, it runs the last bit to where it will feed)
          float dirB = g.w; if (after && calm < 1.0) { float far = length(g.xy); if (far > 0.12 * bird.x) { dirB = atan(g.y, g.x); if (form.w > 0.5) { runs = max(runs, smoothstep(0.0, 0.1, calm) * smoothstep(1.0, 0.9, calm)); stepped = calm * max(1.0, floor(far / (0.26 * bird.x) + 0.5)); } } }
          vec3 is[5]; for (int i = 0; i < 5; i++) is[i] = birdAt(T + (i == 0 ? -late : i == 1 ? -0.03 : i == 2 ? 0.05 : i == 3 ? 0.4 : 0.45));
          vec3 c = is[0], v = is[2] - is[1], gone = wayAt(after ? fly.z - 6.0 : 5.0).xyz; gone = after ? way[6].xyz - gone : gone - way[1].xyz; float flat1 = atan(gone.z, gone.x), yaw = after ? turn(turn(flat1, dirB, smoothstep(0.0, 0.35, calm)), g.w, smoothstep(0.7, 1.0, calm)) : turn(g.w, flat1 + 0.9 * (who.x - 0.5), smoothstep(0.1, 0.55, T - startled())); vec3 sit = vec3(cos(yaw), 0.0, sin(yaw)), f = normalize(mix(sit, normalize(v * vec3(1.0, mix(1.0, 0.55, up0 * exp(-0.9 * max(t, 0.0))), 1.0) + 0.02 * up0 * exp(-3.0 * max(t, 0.0)) * sit + 1e-5 * sit), up0 > 0.5 ? smoothstep(0.0, 0.45, t) * air : air) + 1e-4 * sit), r = normalize(cross(f, vec3(0.0, 1.0, 0.0)));
          vec3 v2 = normalize(is[4] - is[3] + 1e-5 * sit); float come = along2(t), own = t - 0.3 * who.w, first = lean == 0.0 ? 0.0 : smoothstep(0.1, 0.5, own) * smoothstep(1.75, 1.15, own), later = lean == 0.0 ? 1.0 : smoothstep(1.2, 1.9, own),
            // (they lean toward whoever put them up and show their backs; then they turn away, and the white runs down the flock)
            roll = air * (0.95 * lean * first + later * (clamp(-2.0 * dot(v2 - normalize(v + 1e-5 * sit), r), -0.45, 0.45) + 0.45 * sin(come * 0.26 - T * 2.4 + who.w * 1.2) * smoothstep(3.0, 9.0, come) * smoothstep(0.6, 1.6, rem)));
          // springing (the crouch, then the leap), landing, running; how it holds its body
          float crouch = up0 * smoothstep(-0.62, -0.36, t) * smoothstep(0.0, -0.18, t), push = up0 * smoothstep(-0.18, 0.02, t), leave = up0 * smoothstep(-0.5, -0.14, t) * exp(-1.1 * max(t, 0.0)), rear = lands > 0.5 ? smoothstep(1.0, 0.2, rem) * smoothstep(-0.25, 0.0, rem) : 0.0, press = lands * smoothstep(0.05, -0.07, rem) * smoothstep(-0.5, -0.09, rem);
          float lift = 0.32 * leave * air + 0.9 * rear + still * (0.17 + (0.1 + 0.16 * who.y) * tall * (1.0 - push) - 0.32 * e.x - 0.12 * runs - 0.2 * crouch + 0.3 * push - 0.22 * press);
          vec3 u0 = cross(r, f), f2 = f * cos(lift) + u0 * sin(lift), u = cross(r, f2), r2 = r * cos(roll) + u * sin(roll), u2 = cross(r2, f2);
          // the wings: shut along its sides, thrown open as it springs, beating hard at first; shut again a moment after it is down
          float shut = clamp(up0 * smoothstep(-0.12, -0.5, t) + (lands > 0.5 ? smoothstep(-0.08, -0.34, rem) : 0.0), 0.0, 1.0), hard = max(leave, rear), w = up0 > 0.5 ? beat(t) : T * rate() + who.w * 90.0, rest = smoothstep(1.0 - 2.0 * bird.z, 1.4 - 2.0 * bird.z, sin(T * 2.1 + who.w * 30.0)) * (1.0 - hard), clap = up0 * step(0.8, who.z) * smoothstep(-0.3, 0.0, t) * smoothstep(0.75, 0.45, t), big = 0.52 + 0.55 * hard + 0.22 * clap;
          vec3 l = q; if (pt > 0.5 && pt < 1.5) { float span = wg.x * form.y, y = 0.05, z = 0.06, sweep = 0.0; const float SEG = 0.2; for (int i = 0; i < 6; i++) { float fi = float(i), du = clamp(span - fi * SEG, 0.0, SEG), an = mix(big * (0.72 + 0.1 * fi) * sin(w - 0.27 * fi) + 0.22 + 0.16 * clap - 0.05 * fi, 0.2 - 0.07 * fi, rest); y += du * sin(an); z += du * cos(an); sweep += du * fi * 0.07 * (1.0 - cos(an)); }
            vec3 wide = vec3(0.02 + q.x * form.x - sweep - 0.12 * hard * span, y, wg.y * z), closed = vec3(0.15 + 0.35 * q.x - 0.6 * wg.x, 0.075 + 0.3 * q.x - 0.035 * wg.x, wg.y * (0.118 - 0.07 * wg.x)); l = mix(wide, closed, shut); }
          // the neck bends along its length and reaches; the head keeps level whatever the body does, but for the jab
          if (pt > 1.5 && pt < 2.5 || pt > 4.5) { if (pt > 4.5 && form.w < 0.5) l = vec3(0.28, 0.1, 0.0); float level = still * (0.05 * tall - 0.55 * e.x - 0.2 * e.y) - 0.25 * rear, hp = (level - lift) * mix(0.75, 1.0, still) * wg.x, reach = still * (0.05 * tall + 0.02 * e.x + 0.02 * e.y) * wg.x; vec2 h = l.xy - vec2(0.17, 0.03); h = mat2(cos(hp), sin(hp), -sin(hp), cos(hp)) * h; vec2 to = normalize(vec2(1.0, 0.5 + 1.3 * tall - 1.7 * e.x - 1.6 * e.y)); float hy = still * e.z * wg.x; l = vec3(0.17 + h.x * mix(1.0, cos(hy), 0.6) + to.x * reach, 0.03 + h.y + to.y * reach, l.z + (h.x - 0.1) * sin(hy) * wg.x); }
          if (pt > 3.5 && pt < 4.5) l.z *= 1.0 + 1.6 * hard;
          // it is drawn out along its leap, and thinner for it
          float leap = up0 * smoothstep(-0.12, 0.12, t) * exp(-1.5 * max(t, 0.0)) * min(1.0, deform); if (pt < 0.5 || pt > 1.5) l.x *= 1.0 + ${(HALF.body * DRAWN).toFixed(3)} * leap; if (pt < 0.5) l.yz *= 1.0 - 0.24 * leap;
          float live = (up0 < 0.5 ? smoothstep(0.0, 5.0, t) : 1.0) * (lands > 0.5 ? 1.0 : smoothstep(fly.z, fly.z - 30.0, come)), k = max(bird.x, 0.0105 * distance(c, eyeAt)) * (0.9 + 0.2 * who.w) * live;
          // it stands on its legs, which give: it leans from the hips, not from its middle, sits back as it leans, and sinks before it springs
          float on = still + (1.0 - still) * max(up0 * smoothstep(1.0, 0.0, t), smoothstep(0.35, 0.0, rem) * lands), sink = 0.035 * max(e.x, 0.0) + 0.012 * e.y + 0.13 * crouch - 0.05 * push + 0.09 * press + 0.02 * runs * abs(sin(stepped * 3.14159)) - 0.02 * tall; vec2 hip = vec2(-0.07, -0.05), hr = vec2(hip.x * cos(lift) - hip.y * sin(lift), hip.x * sin(lift) + hip.y * cos(lift));
          if (after) c += vec3(g.x, dot(slope.zw, g.xy), g.y) * calm; if (after ? rem <= 0.0 : t <= 0.0) c += vec3(going.x, 0.0, going.y) * 0.3 * lag1 * (after ? calm : 1.0 - tall); c.y += (still * g.z * calm * (after ? 1.0 : 1.0 - tall)) + on * 0.27 * k; vec3 foot0 = c - vec3(0.0, 0.27 * k, 0.0); c += still * k * (f * (hip.x - hr.x - 0.045 * max(e.x, 0.0)) + vec3(0.0, hip.y - hr.y - sink, 0.0));
          if (pt > 2.5 && pt < 3.5) { // a leg: its hip goes with the body, its foot stays where it was set down, and the joint between bends back by what is left over
            float legs = max(still, max(up0 * smoothstep(0.3, 0.12, t), smoothstep(0.7, 0.35, rem) * lands)), st = 3.14159 * stepped + (wg.y > 0.0 ? 0.0 : 3.14159), sw = runs * sin(st); vec3 hipP = c + (f2 * hip.x + u2 * (hip.y - 0.03) + r2 * 0.052 * wg.y) * k, footP = foot0 + (sit * (-0.03 + 0.035 * wg.y * (who.x > 0.5 ? 1.0 : -1.0) * (1.0 - runs) + 0.12 * sw) + r * 0.055 * wg.y + vec3(0.0, 0.055 * runs * max(0.0, cos(st)), 0.0)) * k, tuck = c + (f2 * (-0.1 - 0.26 * wg.x) - u2 * (0.075 + 0.17 * wg.x * up0 * smoothstep(1.0, 0.35, t)) + r2 * 0.04 * wg.y) * k, m = mix(hipP, footP, wg.x) - sit * k * (0.035 + 0.9 * sink) * sin(3.14159 * wg.x);
            p = mix(tuck, m, legs) + (sit * q.x + r * q.z + vec3(0.0, q.y, 0.0)) * k; n = normalize(sit * 0.3 + vec3(0.0, 0.6, 0.0)); return; }
          p = c + (f2 * l.x + u2 * l.y + r2 * l.z) * k; if (still > 0.0 && (pt > 1.5 && pt < 2.5)) p.y = max(p.y, mix(-1e3, foot0.y + dot(after ? slope.zw : slope.xy, p.xz - foot0.xz) + 0.004 * k, step(0.999, still))); /* (whatever the ground does, no beak goes into it) */ n = pt > 0.5 && pt < 1.5 ? normalize(mix(u2, normalize(u2 * 0.6 + r2 * wg.y), shut)) : normalize(f2 * qn.x + u2 * qn.y + r2 * qn.z + vec3(0.0, 0.45, 0.0)); }
        /** 1 as it leaves, 0 when it is well on its way. */
        float fresh(float t) { return bird.w > 0.5 ? 0.0 : smoothstep(0.0, 0.15, t) * smoothstep(1.7, 0.6, t); }
        /** How long the stroke of a wing is, s: only while it goes down, most in the middle of that and drawn in before it is up again; no longer than the wing itself. The first beat has all of it, the next two less and less, and then there is only a trace of it. */
        float swept(float t) { float b = beat(t) - 1.5708, ph = mod(b, PI2), nth = floor(b / PI2), much = bird.w > 0.5 ? 0.0 : nth < 4.5 ? ${f(HALF.long)} * pow(${f(HALF.keeps)}, nth) : 0.0; return max(much * min(ph, ${f(HALF.sweep)}) / (rate() * (1.0 - 0.32 * exp(-max(t, 0.0) / 0.6))), 0.036) * smoothstep(${f(HALF.gone)}, 3.0, ph); }
        /** 1 as its legs push it off. */
        float push(float t) { return bird.w > 0.5 ? 0.0 : smoothstep(0.0, 0.12, t) * smoothstep(${f(HALF.pushed)}, 0.32, t); }
        /** How long the stroke of its body is, s: once, as it leaves the ground, about as long as itself; hardly any in flight, none on the ground. */
        float strokes(float T) { float t = T - left(), rem = form.z > 0.5 ? lasts() - t : 9.0; return deform <= 0.0 || t <= 0.0 && bird.w < 0.5 ? 0.0 : deform * sqrt(clamp(pace, 0.0, 1.0)) * (0.03 + ${(0.46 * DRAWN).toFixed(3)} * push(t)) * (0.8 + 0.5 * smoothstep(7.0, 18.0, distance(wayAt(along2(t)).xyz, eyeAt))) * smoothstep(0.15, 0.9, rem) * (bird.w > 0.5 ? smoothstep(0.0, 1.0, t) : 1.0); }
        /** Its body drawn out into a stroke along the way it has just come. It begins inside it, as broad as it is there, and ends in the marks of the bristles. */
        void stroke(float T, float L, out vec3 p, out vec3 n) { now1(T); float u = wing.x, x = position.z, own = h1(part + 0.7); float late = L * u * (1.0 + 0.16 * x * (own - 0.5)), k = 0.0; vec3 m, m2;
          for (int i = 0; i < 3; i++) { float Ti = T - (i == 0 ? 0.0 : i == 1 ? late : late + 0.02); vec3 b = birdAt(Ti); if (i == 0) k = max(bird.x, 0.0105 * distance(b, eyeAt)) * (0.9 + 0.2 * who.w); else { b.y += bird.w > 0.5 ? 0.0 : 0.27 * k * smoothstep(1.0, 0.0, Ti - left()); if (i == 1) m = b; else m2 = b; } }
          vec3 d = normalize(m - m2 + vec3(0.0, 1e-5, 0.0)), e = normalize(eyeAt - m), s = normalize(cross(d, e) + 1e-4); s *= s.y < 0.0 ? -1.0 : 1.0; float w = 0.13 * k * smoothstep(0.0, 0.1, L) * mix((1.0 + 0.55 * sin(3.14159 * min(1.0, u * 1.5))) * (1.0 - 0.62 * u), ${f(HALF.thick)} - ${f(HALF.taper)} * u, push(T - left())); p = m + s * x * w; n = normalize(0.5 * s * x + 0.5 * e + vec3(0.0, 0.6, 0.0)); }
        /** How far the brush pulls each point of it, s: more the farther back it lies, in streaks, most as it leaves the ground, and by its speed after that; nothing of a bird that stands. */
        float pulledBy(float T, out float wet) { float t = T - left(), rem = form.z > 0.5 ? lasts() - t : 9.0, go = step(0.0, t) * smoothstep(0.1, 0.6, rem); wet = 0.0; if (deform <= 0.0 || go <= 0.0 || part > 2.5 && part < 3.5) return 0.0;
          float leap = bird.w > 0.5 ? 0.0 : smoothstep(0.0, 0.12, t) * exp(-1.1 * t), back = part > 0.5 && part < 1.5 ? smoothstep(0.12, -0.2, position.x) * (0.45 + 0.55 * wing.x) : part > 3.5 && part < 4.5 ? smoothstep(-0.2, -0.6, position.x) : part < 0.5 ? smoothstep(0.16, -0.36, position.x) * 0.8 : 0.0;
          float line = part > 3.5 ? position.z * 60.0 : atan(position.y, position.z) * 2.2, s = 0.62 * h1(floor(line)) + 0.38 * h1(floor(line * 2.0) + 0.5), streak = smoothstep(0.25, 0.85, s), k = back * (0.3 + 1.1 * streak * streak);
          // (a wing stays a wing, as long as it is: only a soft tongue or two of its hind edge hangs back. What is drawn out is paint, and hangs from it)
          if (part > 0.5 && part < 1.5) { float m = 0.5 + 0.5 * sin(wing.x * (7.0 + 4.0 * who.y) + who.z * 9.0 + wing.y * 1.7); k = back * (0.04 + ${f(HALF.tongues)} * m * m * m * smoothstep(0.96, 0.72, wing.x)); /* (none at its very end: there it was a spike beside the tip) */ }
          wet = go * smoothstep(0.12, 0.75, k) * leap * (part > 0.5 && part < 1.5 ? 0.45 : 0.8); return go * deform * sqrt(clamp(pace, 0.0, 1.0)) * k * (0.03 + 0.13 * leap); }`,
      pulls: true,
      pose: `if (float(gl_InstanceID) >= fly.w) { p = vec3(0.0, -1e5, 0.0); return; }
        pt = part; wg = wing; lag1 = 0.0; wetK = 0.0; float held = grip(T), late = 0.0, at = T, u = wing.x; vec3 q = position, qn = normal;
        if (part > 5.5) { // the strokes: lying in the bird, unseen, when there is nothing to draw
          if (part > 7.5) { // three or four grains and bits of straw that its feet throw up: gone in half a second
            now1(T); float t = T - left(), go = bird.w > 0.5 ? 0.0 : clamp(t + 0.03, 0.0, 0.6), o = h1(u + 3.3), w = PI2 * h1(u + 7.1), r = 0.02 * bird.x * (0.6 + 0.9 * o) * step(0.001, go) * smoothstep(0.55, 0.35, go); n = vec3(0.0, 1.0, 0.0); p = seat0 + vec3(cos(w), 0.0, sin(w)) * (0.05 + (0.5 + 0.7 * o) * go) + vec3(0.0, max(0.0, (1.5 + 0.9 * h1(u + 1.9)) * go - 4.9 * go * go) - 0.01, 0.0) + r * vec3(q.x * 1.6, q.z * sin(9.0 * go + 6.0 * o), q.z * cos(9.0 * go + 6.0 * o)); a = q * 0.1; return; }
          float L = strokes(T), t0 = T - left(), ph = mod(beat(t0) - 1.5708, PI2), own = h1(part + position.x * 1.3 + wing.y * 3.0 + 0.7);
          if (part < 6.5 && held <= 0.0 && L > 0.0) { wetK = 0.05 + (0.2 + 0.75 * u) * push(t0); stroke(T, L, p, n); a = vec3(u * 1.2, position.z * 0.1, 0.3) + who.w * 31.0; return; }
          qn = vec3(0.0, 1.0, 0.0);
          if (part < 6.5) { // on the ground: the arc its head has just gone through, as broad as the head itself; it is there only while the head is quick, and runs up into it as it stops
            float y = 0.5 + 0.5 * position.z; at = T - 0.08 * deform * u * (0.75 + 0.5 * h1(floor(y * 4.0) + 0.7)); pt = 2.0; wg = vec2(1.0, 0.0); q = mix(vec3(0.285, 0.172, 0.0), vec3(0.43, 0.108, 0.0), mix(y, 0.45, 0.55 * u)); wetK = 0.05 + 0.95 * u; a = vec3(u * 0.5, y * 0.12, 0.9) + who.w * 31.0; }
          else if (L > 0.0) { // paint that hangs from a wing's hind edge: four lines of the brush, one to a stretch of it, each along the arc its own stretch has just swung through. Together they are as broad as the wing where they begin; then there is sky between them, and each thins out to nothing. (As one strip it was a second wing, and with both the bird had the crescent of a swallow.)
            now1(T); vec3 v = birdAt(T + 0.05) - birdAt(T - 0.03), side = normalize(cross(v + vec3(1e-4, 0.0, 0.0), vec3(0.0, 1.0, 0.0))); float hither = smoothstep(-0.35, 0.35, wing.y * dot(side, normalize(eyeAt - birdAt(T)))), thin = mix(0.66, ${f(HALF.wide)}, smoothstep(0.05, 0.75, u)) * (1.0 - 0.9 * smoothstep(0.6, 1.0, u)), y = clamp((position.x + 0.5 + thin * position.z + 0.18 * (own - 0.5) * u) / 4.0, 0.0, 1.0);
            at = T - deform * sqrt(clamp(pace, 0.0, 1.0)) * swept(t0) * mix(0.35, 1.0, hither) * u * (0.72 + 0.34 * own + (${f(HALF.ink)}) * step(2.5, position.x)); pt = 1.0; wg = vec2(mix(0.26, 1.02, y), wing.y); q = vec3(-0.14 - 0.12 * smoothstep(0.5, 1.0, wg.x), 0.02, 0.0); a = vec3(u * 1.2, y * 0.26, 0.7 + wing.y) + who.w * 31.0; wetK = 0.03 + 0.6 * u * u * smoothstep(0.4, 1.2, ph) * smoothstep(3.8, 2.8, ph); }
          else { pt = 0.0; wg = vec2(0.0); q = vec3(0.0); a = q; } }
        else { late = pulledBy(T, wetK); a = (part > 0.5 && part < 1.5 ? vec3(position.x, 0.02, wing.x * wing.y) : position) + who.w * 31.0; if (deform > 0.0) lag1 = 0.85 * deform * held * after1(); at = T - lag1 - min(late, 0.035); late = max(0.0, late - 0.035); }
        whole(at, late, q, qn, p, n);
        if (part < 5.5) wetK = max(wetK, held * 0.35 * smoothstep(0.3, 1.1, quick) * smoothstep(0.04, 0.1, lag1)); else if (part > 6.5) n = normalize(0.35 * n * sign(n.y + 1e-3) + vec3(0.0, 0.8, 0.0) + 0.3 * normalize(eyeAt - p)); /* (paint is dull: it does not shine as a wing does) */ else n = normalize(eyeAt - p);
        pt = part; wg = wing;`,
      tint: `{ float below = 0.0; /* (how far one sees the underside: seen edge on it is half of each, or a whole flock would change colour between two frames) */ if (part > 0.5 && part < 1.5) { vec3 P, M, q = position; pt = 1.0; wg = wing; lag1 = 0.0; whole(windT, 0.0, q, vec3(0.0, 1.0, 0.0), P, M); below = grip(windT) > 0.6 ? 0.0 : smoothstep(0.2, -0.2, dot(M, normalize(eyeAt - P))); pt = part; wg = wing; } vec3 c = backC * (0.85 + 0.35 * who.w); if (part < 0.5) { c = mix(c, bellyC, smoothstep(0.02, -0.04, position.y)); c = mix(c, darkC, smoothstep(0.17, 0.21, position.x) * smoothstep(-0.08, -0.03, position.y)); } else if (part < 1.5) { float tip = smoothstep(0.68, 0.9, wing.x); c = mix(mix(c, darkC, tip), mix(mix(bellyC, c, 0.4), darkC, max(tip, 0.9 * smoothstep(0.0, -0.11, position.x) * smoothstep(0.12, 0.35, wing.x))), below); /* (feathers: a line between each two, and the hind edge paler) */ c *= 1.0 - 0.2 * step(0.5, fract(wing.x / 1.02 * 7.0 + 0.01)) * smoothstep(0.12, -0.05, position.x); c = mix(c, bellyC, 0.22 * smoothstep(-0.1, -0.17, position.x) * (1.0 - tip)); } else if (part < 2.5) c = mix(position.y < 0.085 ? bellyC : darkC, darkC, smoothstep(0.37, 0.42, position.x)); else if (part < 3.5) c = darkC * 1.3; else if (part < 4.5) c = mix(c, mix(bellyC, darkC, smoothstep(-0.49, -0.55, position.x)), smoothstep(-0.36, -0.44, position.x)); else if (part < 5.5) c = darkC; else if (part < 6.5) c = grip(windT) > 0.0 ? mix(darkC, bellyC, 0.25 * step(0.35, position.z) * step(position.z, 0.7)) : mix(bellyC, position.z > 0.6 ? darkC : c, step(-0.3, position.z)); else if (part < 7.5) c = position.x > 2.5 ? darkC : mix(c, bellyC, position.x > 0.5 ? (position.x > 1.5 ? 1.0 : 0.35) * smoothstep(0.05, 0.55, wing.x) : 0.4 * smoothstep(0.35, 1.0, wing.x)); /* (each begins in the colour of the stretch it comes off and runs out into its own: ink at the end, white from under the wing, its back's by the body. White from the start, it was a panel set into the wing) */ else c = mix(backC, vec3(0.5, 0.36, 0.16), 0.75) * (0.7 + 0.6 * h1(wing.x + 0.4)); vColor.rgb = c * (1.0 + 0.3 * smoothstep(0.35, 0.8, min(c.r, c.b))); }`,
    });
    this.mesh.visible = false;
  }
  /** Drawn while the page loads, so that its shaders are made. */
  warm(on: boolean) { this.g.instanceCount = on ? 1 : 0; }
  clear() { this.state = "away"; this.mesh.visible = false; this.g.instanceCount = 0; }
  moved(by: THREE.Vector3) { for (const w of this.u.way.value) (w.x -= by.x), (w.y -= by.y), (w.z -= by.z); this.u.baseA.value.sub(by), this.u.baseB.value.sub(by); }

  /** Seats for the flock round a place: a loose crowd, none on top of another, each at the ground's own height there. */
  private seats(h: Here, at: P2, base: THREE.Vector3, into: THREE.InstancedBufferAttribute, wide: number) {
    const y0 = h.height(at.x, at.z), got: P2[] = []; base.set(at.x - h.origin.x, y0, -(at.z - h.origin.z));
    for (let i = 0; i < this.n; i++) { let best: P2 = { x: 0, z: 0 }, score = -1e9; for (let k = 0; k < 40; k++) { const a = hash2(i * 31 + k, this.last, 551) * Math.PI * 2, r = wide * Math.sqrt(hash2(i * 31 + k, this.last, 552)), p = { x: Math.cos(a) * r * 1.5, z: Math.sin(a) * r }, far = Math.min(2.1, ...got.map((g) => Math.hypot(g.x - p.x, g.z - p.z))), s = far + 1.4 * (h.open?.(at.x + p.x, at.z + p.z) ?? 0.5); if (s > score) (score = s), (best = p); } got.push(best); into.setXYZ(i, best.x, h.height(at.x + best.x, at.z + best.z) - y0, -best.z); }
    const S = this.u.slope.value, sx = (h.height(at.x + 1.5, at.z) - h.height(at.x - 1.5, at.z)) / 3, sz = -(h.height(at.x, at.z + 1.5) - h.height(at.x, at.z - 1.5)) / 3; (S.z = sx), (S.w = sz);
    this.last++; into.needsUpdate = true;
  }
  /** A place to come down: open ground, not steep, above the water, clear of trees; between `near` and `far` metres from `from`, within `wide` radians of a direction (0 north, clockwise). */
  static place(h: Here, from: P2, dir: number, wide: number, near: number, far: number, seed: number): P2 | null {
    let best: P2 | null = null, score = 0.35;
    for (let k = 0; k < 40; k++) { const a = dir + wide * (2 * hash2(k, seed, 561) - 1), d = near + (far - near) * hash2(k, seed, 562), p = { x: from.x + Math.sin(a) * d, z: from.z + Math.cos(a) * d }, y = h.height(p.x, p.z); if (y < 0.6 || h.crowns(p.x, p.z, 6) > 0 || h.lives?.(p.x, p.z) === false) continue; const slope = Math.hypot(h.height(p.x + 3, p.z) - y, h.height(p.x, p.z + 3) - y) / 3; if (slope > 0.32) continue; let o = 0; for (const [u, v] of [[0, 0], [2.5, 0], [-2.5, 0], [0, 2], [0, -2]]) o += (h.open?.(p.x + u, p.z + v) ?? 0.4) / 5; const s = o - 0.6 * slope; if (s > score) (score = s), (best = p); }
    return best;
  }
  /** How wide to swing out, and to which side (`side` if both are as good), so that no trees stand in the way. */
  private round(h: Here, a: P2, b: P2, side: number, high: number) { const L = Math.hypot(b.x - a.x, b.z - a.z) || 1; let best = side * 12, cost = 1e9; [12, 8, 17, -12, -8, -17, 3].forEach((k, i) => { let c = 0.4 * i; for (let j = 1; j < 12; j++) { const u = j / 12, w = bow(u) * k * side, v = u ** 1.3, x = a.x + (b.x - a.x) * v + ((b.z - a.z) / L) * w, z = a.z + (b.z - a.z) * v - ((b.x - a.x) / L) * w, t = h.crowns(x, z, 7); if (t > 0) c += Math.max(0, t + 1.5 - h.height(x, z) - high * Math.min(1, 1.6 * Math.sin(Math.PI * u))); } if (c < cost) (cost = c), (best = k * side); }); return best; }
  /** Send them: from their seats (or out of the air, `from` far off) to seats round `to`; with no `to` they fly off and are gone far away. */
  private go(h: Here, from: P2, to: P2 | null, away: number, swing: number, high: number, air: boolean) {
    // (going for good, not over a country where they do not live, if there is another way)
    if (!to && h.lives) away += [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3].find((k) => [30, 70, 120, 170].every((d) => h.lives!(from.x + Math.sin(away + k) * d, from.z + Math.cos(away + k) * d))) ?? 0;
    const b = SITTERS[this.kind], end = to ?? { x: from.x + Math.sin(away) * 170, z: from.z + Math.cos(away) * 170 }, dx = end.x - from.x, dz = end.z - from.z, L = Math.hypot(dx, dz) || 1, sx = dz / L, sz = -dx / L, W = this.u.way.value, put = (i: number, x: number, z: number, y: number, w: number) => W[i].set(x - h.origin.x, y, -(z - h.origin.z), w);
    for (let i = 1; i <= 6; i++) { const u = (i - 1) / 5, b1 = (air ? Math.sin(Math.PI * u) ** 0.9 : bow(u)) * swing, on = air ? u : u ** 1.3, x = from.x + dx * on + sx * b1, z = from.z + dz * on + sz * b1, g = h.height(x, z), c = h.crowns(x, z, 5), up = i === 1 && !air ? 0 : i === 6 && to ? 0 : high * [air ? 1.1 : 0, 0.8, 1, 0.95, 0.62, to ? 0 : 1.2][i - 1]; put(i, x, z, Math.max(g + up, c > 0 ? c + 2 : -1e9), (air ? 2.6 : 4.7) + 1.3 * Math.sin(Math.PI * u)); }
    // (and never through a hill between two of these points: by the curve they fly, the points it hangs from are lifted, but not where they sit)
    const ends = () => { W[0].copy(W[1]).multiplyScalar(2).sub(W[2]), (W[0].w = W[1].w); if (!air) W[0].y = W[1].y - 0.2 * high; W[7].copy(W[6]).multiplyScalar(2).sub(W[5]), (W[7].w = W[6].w); if (to) W[7].y = W[6].y - 0.1 * high; };
    ends();
    for (let k = 0; k < 4; k++) for (let i = 1; i < 6; i++) for (const t of [0.2, 0.4, 0.6, 0.8]) {
      const at = (q: "x" | "y" | "z") => { const [A, B, C, D] = [W[i - 1][q], W[i][q], W[i + 1][q], W[i + 2][q]]; return 0.5 * (2 * B + (C - A) * t + (2 * A - 5 * B + 4 * C - D) * t * t + (3 * B - A - 3 * C + D) * t ** 3); },
        need = h.height(at("x") + h.origin.x, h.origin.z - at("z")) + (i === 1 || i === 5 ? 0.3 : 1) - at("y");
      if (need > 0) { if (i > 1 || air) W[i].y += need; if (i < 5 || !to) W[i + 1].y += need; ends(); }
    }
    let long = 0; for (let i = 1; i < 6; i++) long += Math.hypot(W[i + 1].x - W[i].x, W[i + 1].y - W[i].y, W[i + 1].z - W[i].z);
    if (to) this.seats(h, to, this.u.baseB.value, this.b, 2.6);
    let latest = 0; for (let i = 0; i < this.n; i++) latest = Math.max(latest, this.a.getW(i));
    (this.u.lean.value = air ? 0 : swing < 0 ? 1 : -1), this.u.fly.value.set(b.speed, h.now, long, this.n), this.u.bird.value.set(b.size, b.beat, b.glide, air ? 1 : 0), this.u.form.value.set(b.chord, b.span, to ? 1 : 0, b.crest ? 1 : 0), this.u.backC.value.set(b.back), this.u.bellyC.value.set(b.belly), this.u.darkC.value.set(b.dark);
    this.state = "flying"; this.at = end; this.downAt = h.now + latest + long / b.speed + TA + TB; this.g.instanceCount = this.n; this.mesh.visible = true;
  }
  /** They come: out of the air from far off, down to a place ahead. `swing`: how far they swing out (m); 1 or -1: to that side, clear of the trees. */
  come(h: Here, kind: string, n: number, to: P2, from: P2, swing: number) { this.kind = kind; this.n = Math.min(MOST, n); this.rounds = 0; for (let i = 0; i < this.n; i++) this.a.setXYZW(i, 0, 0, 0, 1.6 * hash2(i, this.last, 571)); this.a.needsUpdate = true; this.go(h, from, to, 0, Math.abs(swing) > 1 ? swing : this.round(h, from, to, swing, 9), 9, true); }
  step(h: Here) {
    if (this.state === "away") return;
    if (this.state === "flying") {
      if (h.now < this.downAt + (this.u.form.value.z ? 1.5 : 0)) return;
      if (!this.u.form.value.z) return this.clear();
      // all are down and at ease: where they came down is where they sit
      this.a.array.set(this.b.array); for (let i = 0; i < this.n; i++) this.a.setW(i, 0); this.a.needsUpdate = true; this.u.baseA.value.copy(this.u.baseB.value); this.u.slope.value.x = this.u.slope.value.z, this.u.slope.value.y = this.u.slope.value.w; this.u.bird.value.w = 0; this.u.fly.value.y = 1e6; this.state = "down";
    }
    const d = Math.hypot(this.at.x - h.x, this.at.z - h.z), wary = 15 + 5 * hash2(this.last, 3, 581) + 1.7 * h.going, ahead = (this.at.x - h.x) * Math.sin(h.way) + (this.at.z - h.z) * Math.cos(h.way);
    if (d > 190 || (ahead < -60 && d > 90)) return this.clear(); if (d > wary) return;
    // someone is too near. The nearest go first, the rest within a second or so, one or two late
    const o = this.u.baseA.value; let first = 1e9; const far = Array.from({ length: this.n }, (_, i) => { const q = Math.hypot(this.a.getX(i) + o.x + h.origin.x - h.x, -(this.a.getZ(i) + o.z) + h.origin.z - h.z); first = Math.min(first, q); return q; });
    far.forEach((q, i) => this.a.setW(i, 0.95 + 0.19 * (q - first) + 0.55 * hash2(i, this.last, 572) ** 2 + (hash2(i, this.last, 573) > 0.9 ? 0.6 : 0))), (this.a.needsUpdate = true);
    this.rounds++; const side = (this.at.x - h.x) * Math.cos(h.way) - (this.at.z - h.z) * Math.sin(h.way) >= 0 ? 1 : -1, quick = h.going > 5, to = quick || this.rounds > 3 ? null : h.hop ? h.hop() : GroundBirds.place(h, h, h.way + side * 0.1, 0.42, 36, 56, this.last * 7 + 1);
    this.go(h, this.at, to, h.way + side * (quick ? 1.5 : 0.7), to ? this.round(h, this.at, to, -side, 3.9) : -side * 12, to ? 3.9 : 9, false);
  }
}

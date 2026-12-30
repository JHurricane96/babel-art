// A lizard on a rock, seen from above its back, which is where a lizard looks like one: a wide jaw on a narrow neck, a dark collar, legs out to its
// sides with their toes spread, a tail longer than itself. It lies still, turns its head, is off in a dash with its whole body swinging from side to side,
// freezes in the middle of a stride, and is off again. Its feet stay where they are put (steps.ts). It is made about 1.5 long, snout to tail's end. No eyes.
import { Mesh, clamp, hex, lerp, mix, norm, smooth, sub, tone, type V3 } from "../models/mesh";
import { loft, setFine, type Ring } from "../models/creature";
import { shape, type Build, type Shape } from "./beasts";
import { strides, through, type Hold, type Knot, type Way } from "./steps";

const TAU = Math.PI * 2;
export interface Basking {
  /** How far along its way it is (m), and how it holds its head: turned (radians, + to its right) and raised. */
  s: (t: number) => number;
  turn: (t: number) => number;
  raise: (t: number) => number;
  /** Where its feet are over the ground of its own frame: near and far hind, near and far fore. */
  phase: (t: number) => number;
  size: number;
  /** Its colours: body, its pale marks, head, collar. */
  dress: [string, string, string, string];
}
const LEGS = { hind: { at: [-0.13, 0], z: 0.23 / 0.72 }, fore: { at: [0.25, 0], z: 0.2 / 0.72 } } as unknown as Build,
  STRIDE = 0.6, cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
/** `s`: knots of how far along `way` it is; `land(x, z)`: the rock's height. */
export function basker(o: { way: Way; land: (x: number, z: number) => number; s: Knot[]; turn: Knot[]; raise: Knot[]; size: number; dress: Basking["dress"]; from: number; to: number; phase0?: number }) {
  const s = through(o.s), turn = through(o.turn), raise = through(o.raise), st = strides(LEGS, o.size, { stride: () => STRIDE * o.size, duty: 0.56, offs: [0, 0.5, 0.52, 0.02], lift: [0.05, 0.05], before: [0, 0] }, s, o.from, o.to, o.phase0 ?? 0.2),
    // how far its feet have gone round when it lies still says how it lies: a stride that is not finished
    speed = (t: number) => Math.abs(s(t + 0.03) - s(t - 0.03)) / 0.06,
    root = (t: number): { p: V3; go: V3; up: V3 } => {
      const d = s(t), [x, z] = o.way.at(d), [gx, gz] = o.way.go(d), e = 0.16 * o.size, h = (a: number, b: number) => o.land(x + gx * a - gz * b, z + gz * a + gx * b),
        // (it lies on the rock under all of it)
        up: V3 = (() => { const f = (h(e * 1.6, 0) - h(-e * 1.6, 0)) / (3.2 * e), r = (h(0, e) - h(0, -e)) / (2 * e); return norm([-(f * gx - r * gz), 1, -(f * gz + r * gx)]); })(), flat: V3 = [gx, 0, gz], go = norm(add(flat, up, -dot(flat, up)));
      return { p: [x, (h(0, 0) * 2 + h(e, 0) + h(-e, 0)) / 4, z], go, up };
    },
    own = (P: V3, t: number): V3 => { const { p, go, up } = root(t), side = cross(go, up), r = sub(P, p); return [dot(r, go) / o.size, dot(r, up) / o.size, dot(r, side) / o.size]; },
    place = (h: Hold): V3 => { const [x, z] = o.way.at(h.s), [gx, gz] = o.way.go(h.s), a = x - gz * h.side, b = z + gx * h.side; return [a, o.land(a, b), b]; },
    feet = st.holds.map((l) => l.map((h) => ({ ...h, p: place(h) }))),
    foot = (k: number, t: number): V3 => {
      const l = feet[k];
      let i = l.length - 1;
      while (i > 0 && l[i].on > t) i--;
      if (t <= l[i].off || i === l.length - 1) return own(l[i].p, t);
      const a = own(l[i].p, t), b = own(l[i + 1].p, t), u = clamp((t - l[i].off) / (l[i + 1].on - l[i].off)), e = u * u * (3 - 2 * u);
      return [lerp(a[0], b[0], e), lerp(a[1], b[1], e) + 0.055 * Math.sin(Math.PI * u) ** 1.3, lerp(a[2], b[2], e) + 0.03 * Math.sin(Math.PI * u) * (k % 2 ? -1 : 1)];
    };
  const pose = (t: number, detail: number): Shape => {
    setFine(detail);
    const m = new Mesh("solid", true), [body, marks, face, collar] = o.dress.map(hex), v = speed(t) / o.size, run = smooth(0.15, 1.6, v), w = st.phase(t) * TAU, A = lerp(0.3, 0.46, run), breath = 1 + 0.05 * Math.sin(t * 5.2) * (1 - run), hd = turn(t), hr = raise(t),
      // which way its middle line goes at a place along it: the shoulders one way as the hips go the other; the tail follows in a wave
      line = (x: number) => { const front = clamp(x / 0.2, -1, 1); let a = A * Math.cos(w) * front * 0.62; if (x > 0.2) a = lerp(a, -0.25 * a, smooth(0.2, 0.3, x)) + hd * smooth(0.19, 0.27, x); if (x < -0.2) { const k = -0.2 - x; a += lerp(0.55 * Math.sin(k * 3.4 + 0.6) * 0.8, 0.4 * Math.sin(k * 5.2 - w + 1.2), run) * smooth(0, 0.35, k) + (A * Math.cos(w) * 0.62 - 0.0) * smooth(0, 0.3, k) * 0.9; } return a; },
      D = 0.02, ahead: [number, number][] = [[0, 0]], behind: [number, number][] = [[0, 0]];
    for (let i = 0; i < 24; i++) { const a = line((i + 0.5) * D), q = ahead[i]; ahead.push([q[0] + D * Math.cos(a), q[1] + D * Math.sin(a)]); }
    for (let i = 0; i < 60; i++) { const a = line(-(i + 0.5) * D), q = behind[i]; behind.push([q[0] - D * Math.cos(a), q[1] - D * Math.sin(a)]); }
    // (it is no stick: its tail drags over an edge behind it, and its neck gives to the rock before it)
    const R = root(t), S = cross(R.go, R.up), lies = [...behind].reverse().concat(ahead.slice(1)).map(([x, z]) => { const P = add(add(R.p, R.go, x * o.size), S, z * o.size); return clamp((dot(sub([P[0], o.land(P[0], P[2]), P[2]], R.p), R.up) / o.size) * (x > 0 ? 0.75 : 1), -0.7, 0.25); }), eased = lies.map((_, i) => { let s = 0, w = 0; for (let j = -6; j <= 6; j++) { const g = 7 - Math.abs(j); (s += g * lies[clamp(i + j, 0, lies.length - 1)]), (w += g); } return s / w; }), sag = (x: number) => { const q = clamp(x / D + behind.length - 1, 0, eased.length - 1.001), i = Math.floor(q); return lerp(eased[i], eased[i + 1], q - i) * smooth(0.06, 0.26, Math.abs(x)); };
    const lift = lerp(0.05, 0.078, run), up = (x: number) => sag(x) + (x > 0 ? lift + hr * smooth(0.05, 0.36, x) : lerp(lift, 0.016, smooth(-0.16, -0.62, x))), at = (x: number, y = 0, z = 0): V3 => { const l = x >= 0 ? ahead : behind, q = Math.abs(x) / D, i = Math.min(l.length - 2, Math.floor(q)), u = q - i, a = line(x); return [lerp(l[i][0], l[i + 1][0], u) - Math.sin(a) * z, up(x) + y, lerp(l[i][1], l[i + 1][1], u) + Math.cos(a) * z]; },
      wide = through([[-1.12, 0.004, 0], [-0.9, 0.013], [-0.6, 0.026], [-0.4, 0.038], [-0.27, 0.052], [-0.2, 0.066], [-0.1, 0.09], [0.0, 0.098], [0.1, 0.086], [0.17, 0.07], [0.21, 0.058], [0.24, 0.066], [0.275, 0.084], [0.31, 0.072], [0.35, 0.053], [0.39, 0.035], [0.412, 0.022], [0.422, 0.006, 0]]),
      places = [0.422, 0.412, 0.385, 0.345, 0.305, 0.272, 0.245, 0.225, 0.208, 0.195, 0.182, 0.165, ...Array.from({ length: 13 }, (_, i) => 0.13 - 0.027 * i), ...Array.from({ length: 13 }, (_, i) => -0.23 - 0.06 * i), -1.03, -1.12];
    const rings = places.map((x, i): Ring => {
      const b = wide(x) * (x < 0.15 && x > -0.2 ? breath : 1), j = i - 12, c = x > 0.235 ? mix(mix(body, face, 0.62), face, smooth(0.28, 0.4, x)) : x > 0.215 ? mix(body, face, 0.4) : x > 0.2 ? collar : x > 0.19 ? marks : x > 0.175 ? collar : x > -0.21 ? (j % 3 === 1 ? mix(body, marks, 0.42) : tone(body, j % 3 === 2 ? 0.86 : 1)) : tone(mix(body, face, 0.55 * smooth(-0.45, -1.0, x)), i % 2 ? 1.06 : 0.8);
      return { c: at(x), w: b, h: Math.max(0.006, b * (x > 0.23 ? 0.58 : x > -0.2 ? 0.52 : 0.85)), col: c };
    });
    loft(m, rings, 9, [0, 1, 0], (i, a, c) => (a > 0.56 && a < 0.94 ? mix(c, marks, 0.7) : a > 0.42 || a < 0.08 ? (places[i] > 0.23 && places[i] < 0.4 ? mix(c, collar, 0.7) : tone(c, 0.86)) : c), body);
    // ---- The legs: a joint at its side, a knee or an elbow up and out, and a foot flat on the rock.
    for (let k = 0; k < 4; k++) {
      const hind = k < 2, side = k % 2 ? -1 : 1, x = hind ? -0.165 : 0.155, j = at(x, 0.004, side * (hind ? 0.05 : 0.052)), f0 = foot(k, t), f: V3 = [f0[0], f0[1] + 0.014, f0[2]], [l1, l2] = hind ? [0.15, 0.155] : [0.125, 0.125], r0 = sub(f, j), far = Math.hypot(...r0), r = clamp(far, 0.06, (l1 + l2) * 0.985), u = norm(r0), pole = norm([hind ? 0.75 : -0.8, 0.95, side * 0.55]), n = norm(add(pole, u, -dot(pole, u))),
        c = (l1 * l1 + r * r - l2 * l2) / (2 * r), h = Math.sqrt(Math.max(0, l1 * l1 - c * c)), knee = add(add(j, u, c), n, h), end = add(j, u, r), lean = line(x), skin = mix(body, face, hind ? 0.12 : 0.35), th = hind ? 0.036 : 0.029;
      loft(m, [{ c: at(x, 0.0, side * 0.02), w: th * 1.15, h: th * 1.15 }, { c: mix(j, knee, 0.45), w: th, h: th * 1.05 }, { c: knee, w: th * 0.74, h: th * 0.74 }, { c: mix(knee, end, 0.55), w: th * 0.66, h: th * 0.62 }, { c: end, w: th * 0.6, h: th * 0.5 }, { c: add(end, [Math.cos(lean) * 0.03, -0.006, Math.sin(lean) * 0.03 + side * 0.012]), w: th * 0.7, h: th * 0.32 }], 6, [0.1, 1, 0.1], (_i, a, q) => (a > 0.55 && a < 0.95 ? mix(q, marks, 0.45) : q), skin);
      // its toes, spread; the fourth of a hind foot the longest
      for (let q = 0; q < 5; q++) {
        const a = lean + side * lerp(-0.55, hind ? 1.75 : 1.45, q / 4), L = (hind ? [0.05, 0.075, 0.1, 0.115, 0.075] : [0.05, 0.068, 0.076, 0.07, 0.05])[q], d: V3 = [Math.cos(a), 0, Math.sin(a)], p0 = add(end, d, 0.008), e = add(p0, d, L), s0: V3 = [-d[2], 0, d[0]], b = 0.0125, y = end[1] - 0.008, c0 = m.v([p0[0] + s0[0] * b, y + 0.012, p0[2] + s0[2] * b], skin, [0, 1, 0]), c1 = m.v([p0[0] - s0[0] * b, y + 0.012, p0[2] - s0[2] * b], skin, [0, 1, 0]), c2 = m.v([lerp(p0[0], e[0], 0.6) + s0[0] * b * 0.8, y + 0.012, lerp(p0[2], e[2], 0.6) + s0[2] * b * 0.8], skin, [0, 1, 0]), c3 = m.v([lerp(p0[0], e[0], 0.6) - s0[0] * b * 0.8, y + 0.012, lerp(p0[2], e[2], 0.6) - s0[2] * b * 0.8], skin, [0, 1, 0]), c4 = m.v([e[0], y, e[2]], tone(skin, 0.6), [0, 1, 0]);
        m.tri(c0, c1, c2), m.tri(c1, c3, c2), m.tri(c2, c3, c4);
      }
    }
    return shape([m.done()]);
  };
  return { pose, root, foot, phase: st.phase, size: o.size };
}
/** Many poses where much happens and few where it lies still: how far through its clip it is at a moment, and the other way round. `busy`: from when to when. */
export function paced(from: number, to: number, busy: [number, number][], quick = 40, slow = 7) {
  const cuts = [from, ...busy.flat().filter((t) => t > from && t < to), to], parts = cuts.slice(1).map((b, i) => ({ a: cuts[i], b, r: busy.some(([p, q]) => cuts[i] >= p - 1e-6 && b <= q + 1e-6) ? quick : slow })), total = parts.reduce((s, p) => s + (p.b - p.a) * p.r, 0);
  return {
    poses: Math.ceil(total) + 1,
    u: (t: number) => { let n = 0; for (const p of parts) { if (t < p.b) return clamp((n + Math.max(0, t - p.a) * p.r) / total); n += (p.b - p.a) * p.r; } return 1; },
    t: (u: number) => { let n = u * total; for (const p of parts) { const w = (p.b - p.a) * p.r; if (n <= w) return p.a + n / p.r; n -= w; } return to; },
  };
}

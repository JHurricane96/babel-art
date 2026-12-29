// The light in the glowing caves (caves.ts), as the concept session painted it (its recipes/road-height.md, the owner's yes of 2026-12-25): one ray of day through the hole in the roof on to the island; toadstools as high as houses that
// give a blue-green light; lamps along the causeway; points of light in the vault, seams of it between the layers of the walls; and what glows in the lake. No sun comes in here, so none of the page's own light does for it. All of it is laid over the
// finished picture, by how far off each point is (air.ts, `Develop`): that lights rock, water and people alike, and costs nothing where there is no cave.
import * as THREE from "three";
import { type V3, smooth } from "../concept/models/mesh";
import { CAVE, caveLine, hallAt } from "./caves";
import { placed } from "./regions";

const LAND = "Glowing caves";
const CYAN: V3 = [0.1, 0.95, 0.85], WARM: V3 = [1, 0.56, 0.2], DAY: V3 = [1, 0.88, 0.62], MOST = 44,
  /** Where one is inside: so many circles along the way through, metres into the country, to the side, how wide, how high over the lake; close together in the passages, further apart in the halls. */
  ROOMS = 28, rooms = (): [number, number, number, number][] => {
    const step = (s: number) => { const h = hallAt(s); return h && h.W > 40 ? 58 : 27; }; let n = 0; for (let s = CAVE.mouth + 34; s < CAVE.out - 24; s += step(s)) n++;
    const k = Math.max(1, n / (ROOMS - 1)), out: [number, number, number, number][] = []; for (let s = CAVE.mouth + 34; out.length < ROOMS; s += k * step(s)) { const q = Math.min(s, CAVE.out - 24), h = hallAt(q); out.push(h && h.W > 26 ? [q, h.h.d, h.W + 24, h.h.high + 18] : [q, caveLine(q), 36, 34]); } return out;
  };
/** All of it in the world (x east, z north; m), told once the land is there: where the hole is and which way the day falls through it, how high the lake stands, and each light: its place, how far it reaches (m), its colour, and how much of
 * it hangs in the air. */
export interface CaveLight { x: number; z: number; hole: number; down: V3; level: number; turn: number; /** How far off the hole the road goes in and comes out. */ ends: [number, number]; rooms: [x: number, z: number, wide: number, high: number][]; all: { x: number; y: number; z: number; r: number; c: V3; air: number }[] }
export function caveLight(ground: (x: number, z: number) => number): CaveLight | undefined {
  if (!placed(LAND, 0, 0)) return;
  const mid = placed(LAND, CAVE.mid, CAVE.hd), way = placed(LAND, 700, 0), foot = placed(LAND, CAVE.mid + CAVE.foot[0], CAVE.hd + CAVE.foot[1]), in1 = placed(LAND, CAVE.mouth, 0), out1 = placed(LAND, CAVE.out, 0);
  if (!mid || !way || !foot || !in1 || !out1) return;
  const zero = ground(way.x, way.z) - 0.1, level = zero + CAVE.lake, hole = zero + CAVE.great.high + 5, all: CaveLight["all"] = [], a: V3 = [foot.x - mid.x, zero + 3 - hole, foot.z - mid.z], l = Math.hypot(...a),
    put = (s: number, d: number, up: number, r: number, c: V3, k: number, air: number, onWater = false) => { const p = placed(LAND, s, d); if (p) all.push({ x: p.x, z: p.z, y: (onWater ? level : ground(p.x, p.z)) + up, r, c: [c[0] * k, c[1] * k, c[2] * k], air }); };
  for (const { s, d, h, wet } of CAVE.caps) put(s, d, 0.62 * h, 7 + 1.7 * h, CYAN, 0.9, 0.05, wet);
  for (const { s, d } of CAVE.lamps) put(s, d, 3.6, 12, WARM, 2.0, 0.02);
  for (const [s, d] of CAVE.huts) put(s, d, 4, 9, WARM, 0.7, 0.016, true);
  // (what the lit island throws back into the hall)
  put(CAVE.mid + CAVE.foot[0], CAVE.hd + CAVE.foot[1], 9, 34, DAY, 0.42, 0.02);
  return { x: mid.x, z: mid.z, hole, down: [a[0] / l, a[1] / l, a[2] / l], level, turn: Math.atan2(-(out1.z - in1.z), out1.x - in1.x), ends: [Math.hypot(mid.x - in1.x, mid.z - in1.z), Math.hypot(out1.x - mid.x, out1.z - mid.z)], rooms: rooms().map(([s, d, wide, high]) => { const p = placed(LAND, s, d) ?? mid; return [p.x, p.z, wide, high]; }), all: all.slice(0, MOST) };
}
/** The same for the painter, in the picture's own directions (z south), told from where it counts from. */
export const CAVES = { cvHole: { value: new THREE.Vector4(0, 0, 0, 1) }, cvDown: { value: new THREE.Vector3(0, -1, 0) }, cvL: { value: Array.from({ length: MOST }, () => new THREE.Vector4()) }, cvC: { value: Array.from({ length: MOST }, () => new THREE.Vector4()) }, cvN: { value: 0 }, cvR: { value: Array.from({ length: ROOMS }, () => new THREE.Vector4()) }, cvEnds: { value: new THREE.Vector2(480, 480) }, cvSea: { value: new THREE.Vector4() } };
/** Each frame: `here` is where the picture counts from (air.ts, `AIR.here`), `x`, `z` where we are in the world. */
export function caveGlow(o: CaveLight | undefined, here: THREE.Vector2, x: number, z: number, time: number, cam: THREE.Camera) {
  const far = o ? Math.hypot(x - o.x, z - o.z) : 1e9, end = o ? Math.max(820, ...o.ends) : 0, on = 1 - smooth(end + 330, end + 680, far);
  CAVES.cvSea.value.w = on;
  if (!o || on <= 0) return;
  const X = (v: number) => v - here.x, Z = (v: number) => 131072 - v - here.y;
  CAVES.cvHole.value.set(X(o.x), o.hole, Z(o.z), CAVE.hole), CAVES.cvDown.value.set(o.down[0], o.down[1], -o.down[2]), CAVES.cvSea.value.set(o.level, time, o.turn, on), CAVES.cvEnds.value.set(...o.ends);
  o.rooms.forEach(([x0, z0, wide, high], i) => CAVES.cvR.value[i].set(X(x0), Z(z0), wide, high));
  // (a light that lies behind us by more than it reaches, and its likeness in the lake too, is not asked at every point: half of them, as a rule)
  cam.updateMatrixWorld(); const m = cam.matrixWorld.elements; let n = 0;
  for (const q of o.all) {
    const ahead = -m[8] * (X(q.x) - m[12]) - m[10] * (Z(q.z) - m[14]), k = on * smooth(-6.5 * q.r, -5.2 * q.r, ahead + Math.max(-m[9] * (q.y - m[13]), -m[9] * (2 * o.level - q.y - m[13])));
    if (k > 0) CAVES.cvL.value[n].set(X(q.x), q.y, Z(q.z), q.r), CAVES.cvC.value[n++].set(q.c[0] * k, q.c[1] * k, q.c[2] * k, q.air);
  }
  CAVES.cvN.value = n;
}
/** For the last step before the brushes: `caves` gives back a point with that light on it, and leaves in `cvAir` what of it hangs in the air on the way there. `n`: which way the surface looks. It needs `vn3`. */
export const CAVEGLOW = `uniform vec4 cvHole, cvSea, cvL[${MOST}], cvC[${MOST}], cvR[${ROOMS}]; uniform vec3 cvDown; uniform vec2 cvEnds; uniform int cvN; vec3 cvAir = vec3(0.0);
  float cvThrough(float b, float h, float len) { return (atan((len - b) / h) + atan(b / h)) / h; }
  float cvInside(vec3 p) { float y = p.y - cvSea.x, o = 0.0; for (int i = 0; i < ${ROOMS}; i++) { vec4 q = cvR[i]; o = max(o, smoothstep(0.0, 4.0, q.z - distance(p.xz, q.xy)) * smoothstep(0.0, 5.0, q.w - y)); } return o * cvSea.w; }
  vec3 caves(vec3 c, vec3 p, vec3 eye, vec3 ray, float len, bool sky, vec3 n, float point) {
    float y = p.y - cvSea.x, T = cvSea.y, m = max(c.r, max(c.g, c.b)), R = cvHole.w; vec3 H = cvHole.xyz, w = p - H; bool wet = !sky && abs(y) < 0.12 && n.y > 0.9;
    vec3 own = mix(vec3(0.42, 0.36, 0.56), c / (m + 1e-3), 0.55 * smoothstep(0.004, 0.05, m)) * 0.55, on = vec3(0.0), day = vec3(0.0), hue = c / (m + 0.06) * 0.75, back = vec3(0.0), mir = vec3(0.0, 1.0, 0.0);
    float calm = 1.0 / (1.0 + len / 90.0); if (wet) { vec2 q = w.xz; mir = normalize(vec3(0.16 * calm * (vn3(vec3(q / 1.1, 0.7 * T)) - 0.5), 1.0, 0.16 * calm * (vn3(vec3(q / 1.1 + 40.0, 0.7 * T)) - 0.5))); mir = reflect(ray, mir); mir.y = abs(mir.y); }
    // the rock: laid down in layers, some darker, some lighter, with lumps and a grain, which the lights then pick out (each size of them only while it is wider than a point of the picture). Roof and walls are two shapes, and are one
    // rock by this; what stands before it (toadstools) keeps its own colour
    float in1 = sky ? 0.0 : cvInside(p), far1 = dot(w.xz, vec2(cos(cvSea.z), sin(cvSea.z))), over = sky ? 0.0 : (1.0 - in1) * 0.75 * cvSea.w * smoothstep(3.4, 5.6, y) * smoothstep(-2.0, -12.0, max(far1 - cvEnds.y, -far1 - cvEnds.x)) * (1.0 - smoothstep(420.0, 620.0, length(w.xz - far1 * vec2(cos(cvSea.z), sin(cvSea.z))))), rock = wet ? 0.0 : in1 * smoothstep(3.4, 5.6, y), lay = 0.0, id = 0.0, flat1 = wet ? 0.0 : in1 * smoothstep(0.25, 0.5, n.y) * smoothstep(5.0, 3.0, y), stone = 1.0;
    if (rock + flat1 + over > 0.0) {
      float k9 = 1.0 - smoothstep(1.5, 4.0, point), k3 = 1.0 - smoothstep(0.5, 1.6, point), k1 = 1.0 - smoothstep(0.12, 0.4, point);
      vec3 q = w / vec3(3.3, 1.9, 3.3), g = vec3(vn3(q), vn3(q + 17.0), vn3(q + 31.0)) - 0.5, g1 = vec3(vn3(w / vec3(0.8, 0.45, 0.8) + 3.0), 0.0, vn3(w / vec3(0.8, 0.45, 0.8) + 23.0)) - vec3(0.5, 0.0, 0.5); float g9 = vn3(w / vec3(11.0, 8.0, 11.0) + 71.0) - 0.5;
      for (int i = 0; i < cvN; i++) stone *= mix(1.0, smoothstep(0.2, 0.42, distance(cvL[i].xyz, p) / cvL[i].w), step(cvC[i].r, cvC[i].g));
      n = normalize(mix(n, vec3(0.0, 1.0, 0.0), 0.6 * flat1) + rock * stone * (1.6 * k3 * g + 1.0 * k1 * g1) + flat1 * (0.5 * k3 * g + 0.5 * k1 * g1));
      if (rock + over > 0.0) {
        float r1 = rock + over; lay = y / 3.7 + 2.6 * vn3(w / vec3(31.0, 24.0, 31.0) + 5.0) + 0.7 * vn3(w / vec3(7.0, 9.0, 7.0) + 11.0); id = floor(lay); lay -= id;
        float up = 1.0 - smoothstep(0.55, 0.95, abs(n.y)); vec2 tone = fract(sin(vec2(id, id + 1.0) * 12.9898) * 43758.5453);
        c = mix(c, mix(vec3(0.005, 0.015, 0.062), vec3(0.02, 0.009, 0.058), smoothstep(0.42, 0.66, vn3(w / 53.0 + 13.0))) * (0.75 + 0.5 * n.y * n.y), 0.9 * rock * stone * (1.0 - smoothstep(0.2, 0.5, m)));
        c *= max(0.15, 1.0 + r1 * (1.25 * up * (mix(tone.x, tone.y, smoothstep(0.78, 1.0, lay)) - 0.5) - 0.5 * up * (1.0 - smoothstep(0.0, 0.16, min(lay, 1.0 - lay))) + 1.0 * k9 * g9 + 1.1 * k3 * g.y + 1.2 * k1 * g1.x));
      }
      // (and the floor: trodden, and violet)
      if (flat1 > 0.0) c = mix(c, dot(c, vec3(0.3, 0.4, 0.3)) * vec3(1.25, 0.72, 1.9), 0.75 * flat1) * (1.0 + flat1 * (0.8 * k9 * g9 + 0.9 * k3 * g.x + 0.9 * k1 * g1.z));
      own = mix(own, mix(vec3(0.19, 0.18, 0.32), vec3(0.3, 0.21, 0.34), flat1), 0.75 * max(rock * stone, flat1));
    }
    for (int i = 0; i < cvN; i++) {
      vec3 E = cvL[i].xyz - eye; float r = cvL[i].w, b = dot(E, ray), h2 = max(0.0, dot(E, E) - b * b); vec3 C = cvC[i].rgb;
      cvAir += C * cvC[i].w * cvThrough(b, sqrt(h2 + 0.02 * r * r + 0.5), len) * (1.0 - smoothstep(3.0 * r, 5.0 * r, sqrt(h2)));
      if (sky) continue;
      vec3 L = cvL[i].xyz - p; float d2 = dot(L, L), d = sqrt(d2);
      if (d < 5.0 * r) on += C * (0.4 + 0.75 * max(0.0, dot(n, L) / d)) / (1.0 + 4.0 * d2 / (r * r)) * (1.0 - smoothstep(2.6 * r, 5.0 * r, d));
      // (and in the lake each stands on its head, broken by what ripples there are)
      if (wet) { float t = max(0.0, dot(L, mir)); vec3 q = L - mir * t; q.y *= 0.3; back += C * exp(-dot(q, q) / (0.0035 * r * r + 0.0002 * t * t)); }
    }
    // the ray: a round shaft that leans a little, brightest at its top, in strands
    { vec3 e = eye - H, r1 = ray - cvDown * dot(ray, cvDown), e1 = e - cvDown * dot(e, cvDown); float a = sqrt(max(dot(r1, r1), 1e-4)), b = dot(r1, e1), t0 = -b / (a * a), h2 = max(0.0, dot(e1, e1) - b * b / (a * a)), q = 0.66 * R, sum = 0.0;
      if (h2 < 9.0 * q * q) sum = 1.77 * q / a * exp(-h2 / (q * q)) * (tanh(clamp(1.2 * (len - t0) * a / q, -9.0, 9.0)) + tanh(clamp(1.2 * t0 * a / q, -9.0, 9.0)));
      if (sum > 0.0) { vec3 at1 = e + ray * clamp(t0, 0.0, len); float down = dot(at1, cvDown); at1 -= cvDown * down; sum = min(sum, 9.0 * R); cvAir += cvSea.w * vec3(1.0, 0.88, 0.62) * (1.0 - exp(-0.017 * sum)) * (0.42 + 1.0 * vn3(vec3(at1.xz / 2.6, 3.0 + 0.05 * T)) * vn3(vec3(at1.xz / 6.0, 9.0 + 0.03 * T)) * 1.6) * mix(1.0, 0.3, smoothstep(0.0, 62.0, down)) * smoothstep(-60.0, 10.0, down); }
      // the hole itself, and the air round it
      float b2 = dot(-e, ray), g2 = max(0.0, dot(e, e) - b2 * b2), up = ray.y > 0.001 && eye.y < H.y ? length((e + ray * (-e.y / ray.y)).xz) / R : 9.0;
      if (sky) c = mix(mix(c, mix(vec3(0.5, 0.62, 0.74), vec3(0.16, 0.34, 0.72), smoothstep(0.0, 0.5, ray.y)), cvSea.w * 0.9 * (1.0 - smoothstep(400.0, 500.0, length(e.xz)))), vec3(2.6, 2.3, 1.7), cvSea.w * (1.0 - smoothstep(1.0, 1.5, up)));
      cvAir += cvSea.w * vec3(1.0, 0.86, 0.6) * (0.3 * exp(-g2 / (2.2 * R * R)) + 0.1 * exp(-g2 / (14.0 * R * R))) * smoothstep(0.75, 1.0, len / max(b2, 1.0)) * smoothstep(0.0, 0.7, b2 / max(length(e), 1.0)) * step(e.y, 0.0); /* (none toward where the hole is not: cut off there at once it drew a straight slanting edge across the whole picture for whoever stood under it, 3 January 2027) */ }
    if (!sky) {
      float lean = dot(w, cvDown); vec3 off = w - cvDown * lean; day += cvSea.w * vec3(1.0, 0.87, 0.6) * 1.35 * (1.0 - smoothstep(0.72 * R, 1.06 * R, length(off))) * (0.55 + 0.5 * max(0.0, dot(n, -cvDown))) * step(-2.0, lean);
      day += cvSea.w * vec3(1.0, 0.87, 0.62) * 1.5 * smoothstep(-5.0, 8.0, w.y) * (1.0 - smoothstep(1.2 * R, 2.6 * R, length(w.xz)));
      on *= max(in1, 1.0 - smoothstep(4.0, 20.0, y)); // (the lamps' light does not go through the ridge)
      if (wet) {
        float fr = 0.1 + 0.9 * pow(1.0 - max(-ray.y, 0.0), 4.0); c += back * fr * 1.5;
        // small life in the lake, that shines where the water has carried it together: long winding bands, broken up by the ripples
        vec2 q = w.xz + 9.0 * (vec2(vn3(vec3(w.xz / 23.0, 0.02 * T)), vn3(vec3(w.xz / 23.0 + 50.0, 0.02 * T))) - 0.5); float v = abs(vn3(vec3(q / 64.0, 5.5)) - 0.5), band = 1.0 - smoothstep(0.0, 0.05, v), gl = vn3(vec3(q / vec2(1.5, 1.5), 0.5 * T)) * vn3(vec3(q / 0.6, 9.0 + 0.7 * T));
        c += in1 * vec3(0.05, 0.8, 0.72) * band * smoothstep(0.35, 0.62, vn3(vec3(q / 38.0, 8.5))) * (0.3 + 2.2 * smoothstep(0.12, 0.5, gl) * calm + 0.5 * (1.0 - calm));
      } else {
        // a seam of it where the water touches the rock
        if (y > -0.05 && y < 0.7) c += in1 * vec3(0.02, 0.27, 0.29) * (1.0 - smoothstep(0.03, 0.42, y)) * smoothstep(0.38, 0.7, vn3(w / 13.0 + 80.0)) * (0.15 + 1.3 * vn3(w / 1.7)) * min(1.0, 0.35 / point);
        // where two layers meet, here and there, something shines out: blue-green in one place, violet in another; and in the vault points, as of glow-worms (no smaller than a point of the picture, but fainter then)
        if (rock > 0.0) { float where = vn3(w / 41.0 + 9.0), wide = 0.012 + 0.05 * vn3(w / 2.7 + 40.0) * vn3(w / 0.9 + 44.0) + 0.9 * point / 3.7, v = min(lay, 1.0 - lay), pick = fract(sin((id + step(0.5, lay)) * 78.233) * 43758.5453);
          c += in1 * rock * mix(vec3(0.04, 0.62, 0.7), vec3(0.4, 0.2, 0.95), smoothstep(0.42, 0.58, vn3(w / 60.0 + 31.0))) * smoothstep(0.42, 0.62, where) * step(pick, 0.4) * (1.0 - smoothstep(0.45, 0.85, abs(n.y))) * ((1.0 - smoothstep(0.2 * wide, wide, v)) * min(1.0, 0.03 / wide) * 0.9 * smoothstep(0.42, 0.72, vn3(w / vec3(4.0, 9.0, 4.0) + 60.0)) * (0.3 + 1.2 * vn3(w / 0.7 + 90.0)) + 0.03 * (1.0 - smoothstep(0.0, 0.35, v)));
          if (y > 11.0) { vec3 g = w / 3.6, at1 = floor(g), o = fract(sin(vec3(dot(at1, vec3(127.1, 311.7, 74.7)), dot(at1, vec3(269.5, 183.3, 246.1)), dot(at1, vec3(113.5, 271.9, 124.6)))) * 43758.5453); float sz = max(0.2, 1.3 * point) / 3.6, d = length(g - at1 - 0.5 - 0.5 * (o - 0.5));
            c += in1 * vec3(0.35, 0.95, 1.0) * 2.4 * step(0.6 - 0.55 * smoothstep(0.4, 0.62, where), o.x * 0.99) * (1.0 - smoothstep(0.45 * sz, sz, d)) * min(1.0, 0.007 / (sz * sz)) * (0.6 + 0.4 * sin(0.5 * T + 40.0 * o.y)) * smoothstep(11.0, 16.0, y) * smoothstep(38.0, 48.0, length(w.xz)); } }
      }
      c += (own * on + hue * day) * (wet ? 0.1 : 1.0);
    }
    return c; }`;

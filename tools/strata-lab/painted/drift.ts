// Sand that the wind takes along over the dunes (the owner, 2026-12-24: "don't see the sand streams in desert"; and on dabs that crossed the air by us: "weird spots flying across the sand").
// Low ribbons of it, long and thin, run with the wind close over the ground. All of them follow the same bends, which lie in the land and shift slowly, so they snake, and neighbours go alike; they
// lie together in broad bands, with bare sand between. Where the ground falls away under one, behind a crest, it goes on through the air: so the crests smoke. There are always some, and more where a
// gust goes over. A tint on the ground alone was not seen: from eye height a stream two metres wide is a hand high at sixty metres.
// Three sizes, one to a range: what is far off is broader and longer. Each keeps to a square that goes along with us, and is not there at its edges; none is drawn close by the eye.
import * as THREE from "three";
import { AIR, GUST } from "../concept/stage/wind";
import { SKY } from "./air";
import { LAND, READ } from "./ground";
import { GUSTS, NEARBY } from "./gusts";

/** How many; the square they keep to (m); how long and how high one is (m); how fast it goes (m/s); from where to where it comes up with distance (m). */
const RANGES = [
    { n: 460, box: 130, long: 24, high: 0.7, speed: 6.5, from: [5, 11] },
    { n: 420, box: 520, long: 80, high: 2.2, speed: 11, from: [45, 90] },
    { n: 400, box: 2100, long: 270, high: 7, speed: 21, from: [190, 340] },
  ],
  HOUSES = 16,
  LONG = 26,
  ACROSS = 4;
const list = (f: (r: (typeof RANGES)[number]) => number) => RANGES.map((r) => f(r).toFixed(2)).join(", ");
export class Drift {
  mesh: THREE.Mesh;
  on = true;
  private g = new THREE.InstancedBufferGeometry();
  /** How much of it there is where we are (0 to 1), and how far each range has gone (m, wrapped). */
  private much = 0;
  private warming = false;
  private u = { went: { value: RANGES.map(() => new THREE.Vector2()) }, much: { value: 0 }, houses: { value: Array.from({ length: HOUSES }, () => new THREE.Vector3(0, 0, -1)) } };
  constructor(private lite = false) {
    const pos: number[] = [],
      idx: number[] = [];
    for (let i = 0; i <= LONG; i++) for (let k = 0; k <= ACROSS; k++) pos.push(i / LONG, k / ACROSS, 0);
    for (let i = 0; i < LONG; i++) for (let k = 0; k < ACROSS; k++) { const a = i * (ACROSS + 1) + k; idx.push(a, a + ACROSS + 1, a + ACROSS + 2, a, a + ACROSS + 2, a + 1); }
    this.g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)), this.g.setIndex(idx);
    let a = 11;
    const R = () => ((a = (a * 16807) % 2147483647), a / 2147483647),
      who: number[] = [];
    // (the far ones first: they are drawn from the back)
    for (const r of [2, 1, 0]) for (let i = 0; i < Math.round(RANGES[r].n * (lite ? 0.5 : 1)); i++) who.push(R(), R(), R(), r);
    this.g.setAttribute("who", new THREE.InstancedBufferAttribute(Float32Array.from(who), 4));
    this.g.instanceCount = who.length / 4;
    this.mesh = new THREE.Mesh(
      this.g,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: { ...AIR, ...LAND, ...GUSTS, ...this.u, low: SKY.low, top: SKY.top, sc: SKY.sc, sd: SKY.sd },
        vertexShader: `${READ} ${GUST} ${NEARBY} attribute vec4 who; uniform vec2 went[3]; uniform float much; uniform vec3 sd, houses[${HOUSES}]; varying vec4 q; varying vec3 at; varying float how, id, part, air, thin, sunny, sky, flat2; varying vec3 hue;
          float ground(vec2 p) { return landH(vec2(p.x, -p.y)); }
          vec4 hues = vec4(0.0);
          /** Is there sand in dunes? (And of what colour.) */
          float dune1(vec2 s) { vec2 p = vec2(s.x, -s.y); bool a = within(g0, p), b = within(g1, p); vec4 g = a ? g0 : b ? g1 : g2; ivec2 o = clamp(ivec2(floor((p - g.xy) / g.z + 0.5)), ivec2(0), ivec2(int(g.w) - 1)); int k = int((a ? texelFetch(k0, o, 0) : b ? texelFetch(k1, o, 0) : texelFetch(k2, o, 0)).g * 255.0 + 0.5); if (k == 255) return 0.0; float z = biome(k, 9).z; hues += vec4(mix(biome(k, 2).rgb, biome(k, 4).rgb, 0.5), 1.0) * step(0.5, z); return z; }
          /** (And all round: the edge of a country is drawn ragged, metres from where it is in the grid, and none is to cross the green of an oasis.) */
          float dune(vec2 s) { float d = 0.0; for (int k = 0; k < 8; k++) { float a = 0.6 + 1.9635 * float(k); d += dune1(s + (k < 4 ? 5.0 : 11.0) * vec2(cos(a), sin(a))); } return smoothstep(0.5, 1.0, 0.125 * d); }
          void main() {
            int r = int(who.w + 0.5); float B = float[3](${list((r) => r.box)})[r], L = float[3](${list((r) => r.long)})[r] * (0.6 + 0.8 * who.y), H = float[3](${list((r) => r.high)})[r] * (0.6 + 0.8 * fract(who.y * 7.7)), s = float[3](1.0, 3.4, 11.0)[r], n0 = float[3](${list((r) => r.from[0])})[r], n1 = float[3](${list((r) => r.from[1])})[r], t = windT, u = position.x, v = position.y;
            vec2 cam = cameraPosition.xz + mod(here, B), side = vec2(-blow.y, blow.x), h = cameraPosition.xz + mod(who.xz * B + went[r] - cam, B) - 0.5 * B, p, w; // (looked at along the wind they lie nearly end on: there they are longer, and thin, and run together far off; as wide as the others they were smudges)
            float side0 = smoothstep(0.12, 0.6, abs(dot(normalize(h - blow * 0.5 * L - cameraPosition.xz + 1e-3), side))); L *= mix(2.4, 1.0, side0); p = h - blow * u * L; w = p + here;
            // the bends lie in the land and shift slowly; what goes along them snakes (where one looks along the wind they are drawn together: there they bend only as much as makes a snake of them, by how high the eye is and how far off they are. More made hooks and letters, less made rays of light. How long a bend is may not depend on the view: al counts from tens of kilometres away, so the least turn threw all of them metres to the side, in every frame)
            float al = dot(w, blow) / s, ac = dot(w, side) / s; float high = max(1.5, cameraPosition.y - ground(cameraPosition.xz)); p += side * s * max(clamp(3.5 * high / length(p - cameraPosition.xz + 1e-3), 0.03, 1.0), smoothstep(0.45, 0.95, abs(dot(normalize(p - cameraPosition.xz + 1e-3), side)))) * (5.5 * (vn3(vec3((al - 0.6 * t) / 17.0, ac / 34.0, 61.0 + 0.03 * t)) - 0.5) + mix(2.4, 1.5, side0) * (mix(vn3(vec3((al - 1.4 * t) / 9.0, ac / 15.0, 67.0 + 0.1 * t)), vn3(vec3((al - 1.4 * t) / 6.0, ac / 15.0, 67.0 + 0.1 * t)), side0) - 0.5));
            // over a crest it goes straight on, and comes down slowly
            float g = ground(p), y = g; for (int k = 1; k < 5; k++) { float b = s * 2.6 * float(k * k); y = max(y, ground(p - blow * b) - 0.15 * b - 0.0016 * b * b / s); } // (down a gentle slope it stays on the ground: only a crest throws it off)
            // (is it seen before the sky, or does land rise behind it? Before the sky a crest smokes; before land what is in the air does not spread, and soon thins out: there it was a shelf)
            vec3 e1 = cameraPosition - vec3(p.x, y, p.y); float before = smoothstep(-0.04, 0.015, -normalize(e1).y); vec2 on = normalize(-e1.xz + 1e-3); for (int k = 1; k < 5; k++) { float b = s * 5.0 * float(k * k); before *= smoothstep(0.03, -0.01, (ground(p + on * b) - y) / b + e1.y / length(e1.xz + 1e-3)); }
            y = mix(g, y, before); // (seen before land it does not leave the ground at all: a stream that went on over a slope was taken for one that floats)
            float fly = y - g, loose = smoothstep(0.2 * H, 2.0 * H, fly), rise = (y - ground(p - blow * 3.0 * s)) / (3.0 * s);
            vec3 c = vec3(p.x, y, p.y), e = cameraPosition - c, d = normalize(vec3(blow.x, clamp(rise, -0.5, 0.5), blow.y)), a = cross(d, normalize(e)); float end = length(a); a *= a.y < 0.0 ? -1.0 : 1.0; a = normalize(a + vec3(0.0, 1e-3, 0.0)); // (end: 0 where one looks along it)
            float wide = H * 1.5 * (0.16 + 0.84 * smoothstep(0.0, 0.42, u) * smoothstep(1.0, 0.6, u)) * (1.0 + 1.2 * loose * before * smoothstep(0.15, 0.6, end)) * mix(mix(1.0, 3.4, max(before, 1.0 - loose)), 1.0, a.y) * mix(0.16 + 0.22 * fract(who.y * 31.7), 1.0, side0) * mix(0.5, 1.0, smoothstep(8.0, 40.0, length(e.xz)));
            at = c + a * wide * (v - 0.5) + vec3(0.0, 0.5 * wide * a.y + 0.04 * s, 0.0);
            // (Looked down on, it lies on the ground, all of its breadth, as broad as it takes to look as high as the strip that stands. Standing, a strip a metre high slides over the ground behind it as one goes by: "it looks like it's floating a bit above the ground", the owner, 2026-12-25. Only far off, where one sees along the ground, does it stand: what lies there is not seen. By how one looks at the ground itself and not by the level: on a slope that falls away from the eye it was hairlines, and they shimmered)
            float m = 2.0 + 1.3 * s; vec3 n = normalize(vec3(ground(p - vec2(m, 0.0)) - ground(p + vec2(m, 0.0)), 2.0 * m, ground(p - vec2(0.0, m)) - ground(p + vec2(0.0, m)))); float lay = smoothstep(0.02, 0.07, dot(n, normalize(e))) * (1.0 - loose * before); vec2 off = side * (dot(side, e.xz) > 0.0 ? -1.0 : 1.0) * wide / max(dot(vec3(side.x, -dot(n.xz, side) / n.y, side.y) * (dot(side, e.xz) > 0.0 ? -1.0 : 1.0), a), 0.12), pl = p + off * (v - 0.5); at = mix(at, vec3(pl.x, ground(pl) + 0.05 * min(s, 2.0), pl.y), lay);
            float whole, far = length(e.xz), band = smoothstep(0.2, 0.46, vn3(vec3((mix(dot(h - blow * 0.5 * L + here, blow) / s, al, side0) - 2.0 * t) / 60.0, ac / 17.0, 71.0 + 0.02 * t))) /* (one that lies along the view has it as a whole: else it was cut into dabs) */, G = gustsAt(p).x / max(gust, 0.05);
            float fold = (ground(p + blow * 7.0 * s) + ground(p - blow * 7.0 * s) - 2.0 * g) / (7.0 * s);
            whole = much * smoothstep(0.5 * B, 0.36 * B, length(h - cameraPosition.xz)); how = whole * dune(p) * (0.04 + 0.96 * band) * (0.5 + 0.5 * smoothstep(0.2, 0.8, G)) * smoothstep(n0, n1, far) * mix(smoothstep(0.015, 0.09, end), smoothstep(0.2, 0.5, end), smoothstep(30.0, 9.0, far)) * smoothstep(mix(9.0, 4.5, before) * H, mix(2.0, 0.6, before) * H, fly) * (1.0 - loose * before * smoothstep(0.75, 0.35, end)) * (1.0 - 0.85 * (1.0 - before) * smoothstep(0.8 * H, 3.0 * H, fly)) * smoothstep(0.26, 0.08, fold) * mix(smoothstep(-0.28, -0.12, fold), 1.0, before); // (in a hollow it settles, and on a ridge that is not seen before the sky: there a ribbon was folded like a tick, or a roof) // (near by, none that comes at us. Behind a crest it thins out soon: carried on over the whole valley it was a scarf in the sky)
            // (none over the walls of a house: one was seen through)
            for (int k = 0; k < ${HOUSES}; k++) if (houses[k].z > 0.0) how *= smoothstep(1.0, 4.5, distance(p + here, houses[k].xy) - houses[k].z);
            thin = 1.0 - side0; sky = before; how *= mix(1.0, smoothstep(18.0, 75.0, far), thin); // (one that runs straight away from us near by was a hair on the picture)
            // (on the side of a dune that lies in its own shade it is in the shade too; there it glowed)
            sunny = max(0.3 * loose, pow(clamp(dot(n, sd) / (0.9 * max(sd.y, 0.12)), 0.0, 1.0), 1.4));
            // (and in the shadow that a dune throws over it)
            float flat1 = max(length(sd.xz), 1e-3), open1 = 1.0; for (int k = 1; k < 5; k++) { float b = 5.0 * float(k * k); open1 = min(open1, smoothstep(-0.03, 0.03, sd.y / flat1 - (ground(p + sd.xz / flat1 * b) - y - 0.5 * wide) / b)); } sunny *= open1;
            q = vec4(u * L / s, v, a.y * (1.0 - 0.75 * lay), wide / s); flat2 = lay; part = u; air = loose; id = who.x * 40.0 + who.z * 17.0; hue = hues.rgb / max(hues.a, 1.0); hue /= max(max(hue.r, max(hue.g, hue.b)), 1e-3); gl_Position = whole < 0.004 ? vec4(0.0, 0.0, 9.0, 1.0) : // (all of it or nothing: a ribbon of which single points were left out ended square)
               projectionMatrix * viewMatrix * vec4(at, 1.0); }`,
        fragmentShader: `uniform float windT; uniform vec3 low, top, sc, sd; uniform highp sampler3D rough; varying vec4 q; varying vec3 at; varying float how, id, part, air, thin, sunny, sky, flat2; varying vec3 hue;
          float vn3(vec3 p){ vec3 i = floor(p), f = p - i; return texture(rough, (i + f*f*(3.0-2.0*f) + 0.5) / 64.0).r; }
          void main() { // threads that run along it, and puffs that run along it faster still: by these one sees it go; it is thickest low down, and its upper hem is in wisps
            float v = q.y, x = q.x + 2.5 * windT, w = v * q.w, th = 0.3 * vn3(vec3(x / 6.0, w / 0.5, id)) + 0.38 * vn3(vec3(x / 3.6, w / 0.2, id + 9.0)) + 0.32 * vn3(vec3(x / 2.4, w / 0.085, id + 19.0)),
              body = mix(smoothstep(0.12, 0.42, v) * smoothstep(1.0, 0.72, v), smoothstep(0.0, mix(0.05, 0.4, smoothstep(0.0, 0.4, air)), v) * pow(1.0 - v, 0.7) * 1.15, q.z), ends = smoothstep(0.0, 0.6, part) * smoothstep(1.0, 0.5, part);
            // (behind a crest it is in the air, and more of a veil than of threads)
            // (its ends and hems do not fade as a whole: fewer and fewer of its threads go on)
            float near = smoothstep(9.0, 42.0, distance(at, cameraPosition)), less = 0.3 + mix(0.03, 0.0, near) + 0.4 * (1.0 - body * ends), k = min(0.8, how * mix(0.6, 1.0, sunny) * (1.0 - 0.5 * thin * (0.4 + 1.2 * vn3(vec3(x / 9.0, 0.5, id + 39.0)))) * mix(0.52 + 0.83 * smoothstep(0.3, 0.66, vn3(vec3((q.x + 6.0 * windT) / 5.5, 0.3 * w, id + 49.0))), 0.42 + 0.3 * smoothstep(0.2, 0.8, vn3(vec3((q.x + 6.0 * windT) / 16.0, 0.5, id + 49.0))), thin) * (1.0 - 0.45 * thin) * smoothstep(0.0, 0.5, body * ends) * mix(0.95, 1.12, near) * mix(mix(0.17, 0.26, near), 1.0, smoothstep(less - 0.12 * thin, less + mix(0.2, 0.5, max(air, thin)), mix(th, 0.5 + 0.8 * (vn3(vec3(x / 13.0, w / 1.6, id + 29.0)) - 0.5) + 0.35 * (th - 0.5), air)))); vec3 dir = normalize(at - cameraPosition); float into = pow(max(0.0, dot(dir, sd)), 5.0); k *= 1.0 + 0.7 * air * sky; /* (what is in the air shows before the sky; before a slope it was a scarf, and a shelf: there it does not spread, and thins out where it leaves the ground: how, above) */ if (k + 0.05 * how < 0.006) discard;
            // (before the sky it is darker than what is behind it, unless the sun shines through it)
            vec3 lit = (mix(low, top, 0.4) * 0.6 + sc * (0.32 + 0.3 * into) * mix(0.12, 1.0, max(sunny, 0.85 * air * sky))) * mix(hue, vec3(1.0), max(0.5 * air * sky, mix(0.2, 0.42, smoothstep(0.1, 0.6, v)))) * mix(1.0, 1.12, smoothstep(0.1, 0.6, v)) * mix(vec3(1.0), vec3(0.86, 0.7, 0.55), 0.5 * sky * (1.0 - into));
            // (its shadow on the ground, along its lower hem: on pale sand it is seen by that)
            float under = smoothstep(0.0, 0.07, v) * smoothstep(0.42, 0.12, v) * (1.0 - air) * sunny * (1.0 - 0.7 * thin) * (1.0 - 0.8 * flat2) /* (under what lies there is none: by it the stream was lifted off the ground) */, ks = mix(0.3, 0.6, near) * under * ends * min(1.0, how) * smoothstep(0.26, 0.54, th); lit = mix(lit, (mix(low, top, 0.6) * 0.42 + sc * 0.05) * vec3(0.92, 0.62, 0.42), ks / (ks + k + 1e-3)); k = max(k, ks); gl_FragColor = vec4(lit, k); }`,
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 13;
    this.mesh.visible = false;
  }
  /** Drawn while the page loads, so that its shader is made. */
  warm(on: boolean) {
    this.warming = on;
    if (on) this.mesh.visible = true;
  }
  /** The houses that stand about: x, z in the world, how far round (m); the nearest first. (131072: as `here` has it, main.ts.) */
  about(l: number[][]) {
    this.u.houses.value.forEach((v, i) => (l[i] ? v.set(l[i][0], 131072 - l[i][1], l[i][2]) : v.set(0, 0, -1)));
  }
  /** A frame. `dunes`: whether there are any within sight; `storm`: 0 to 1 (then rain or dust has the air). */
  step(dt: number, dunes: boolean, atOnce = false) {
    const to = this.on && dunes ? 1 : 0;
    this.much = atOnce ? to : this.much + (to - this.much) * (1 - Math.exp(-dt / 2.5));
    this.u.much.value = this.much * (0.75 + 0.35 * Math.min(1, 1.6 * AIR.gust.value));
    this.mesh.visible = this.warming || this.much > 0.01;
    const w = AIR.blow.value,
      wrap = (v: number, by: number) => ((v % by) + by) % by;
    // (never quite still: even in a calm hour a little goes)
    RANGES.forEach((r, i) => { const o = this.u.went.value[i], go = r.speed * (0.7 + 0.6 * AIR.gust.value) * dt; o.set(wrap(o.x + w.x * go, r.box), wrap(o.y + w.y * go, r.box)); });
  }
}

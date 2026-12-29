// Sand that the wind takes along over the dunes (the owner, 2026-12-24: "don't see the sand streams in desert"; and on dabs that crossed the air by us: "weird spots flying across the sand").
// On the ground it is the ground's own paint: streams.ts. Here is what leaves the ground: where a stream comes to a dune's crest, what it carries blows off, spreads, sinks on the sheltered side and is gone after some metres.
// The crests are looked for in the land itself, along the wind that made the dunes, a few metres apart, and joined to lines. Out of each line grows one thin veil, its lower edge on the ground, and in it the ground's own streams run on: so nothing here
// begins but at a crest, at the end of a stream. (Until 2026-12-28 all of it was ribbons, each a piece of its own that went along over the land, by the wind of the hour: "I get the impression they start and end nowhere", the owner. Puffs that came off
// the crests one by one were no better: where only the strongest of them was seen it hung in the sky as a dab.)
// Two sizes: near by, and, larger, what is seen of the crests far off.
import * as THREE from "three";
import { AIR, GUST } from "../concept/stage/wind";
import { SKY } from "./air";
import { LAND, READ } from "./ground";
import { DUNE_WIND, ROUND, SAND, SIZES, SPEEDS, STREAMS } from "./streams";

/** `out`, `high`: how far such a veil reaches from the crest, and how high (m); `apart`: how far from one point of a crest to the next (m); from where to where it is there (m: come, there, there, gone); how many stretches at most. */
const RANGES = [
    { out: 7, high: 1.5, apart: 3.5, seen: [3, 9, 110, 170], most: 500 },
    { out: 26, high: 5.5, apart: 12, seen: [110, 170, 900, 1300], most: 1500 },
  ],
  /** From the crest outward (0 to 1). */
  ROWS = [0, 0.08, 0.2, 0.38, 0.64, 1],
  /** Along the wind the land is asked cell by cell (m), at steps so wide (m). A crest is where it falls by more than this, over so many metres. */
  CELL = 80,
  STEP = 5,
  FALLS = 0.2,
  OVER = 10,
  /** So much of the search for them in one frame: a cell that is known counts one, a new one twelve. */
  ENOUGH = 1500;
const W = [DUNE_WIND[0], -DUNE_WIND[1]]; // (x, and north)
/** The land: how high it lies; whether there are dunes (or it is too far off to say: then the shader asks), and whether it is laid in full there. */
export type Grounds = { height(x: number, z: number): number; dune(x: number, z: number): boolean; fine(x: number, z: number): boolean };
/** Where a dune's crest lies in a cell of the wind's own grid, `i` along it and `j` across, if there is one: x, z in the world, and how sharply the land falls behind it. */
export function crestIn(land: Grounds, i: number, j: number, apart: number): [number, number, number] | null {
  const c = j * apart,
    at = (a: number): [number, number] => [a * W[0] - c * W[1], a * W[1] + c * W[0]],
    h = (a: number) => land.height(...at(a)),
    n = CELL / STEP,
    hs = Array.from({ length: n + 2 }, (_, k) => h(i * CELL + (k - 1) * STEP));
  let best = -1;
  for (let k = 1; k <= n; k++) if (hs[k] > hs[k - 1] && hs[k] >= hs[k + 1] && (best < 0 || hs[k] > hs[best])) best = k;
  if (best < 0) return null;
  let a = i * CELL + (best - 1) * STEP,
    top = hs[best];
  for (let s = STEP / 2; s > 0.4; s /= 2) for (const b of [a - s, a + s]) { const y = h(b); if (y > top) (top = y), (a = b); }
  const falls = (top - h(a + OVER)) / OVER,
    [x, z] = at(a);
  return falls > FALLS && land.dune(x, z) ? [x, z, falls] : null;
}
/** How much blows off at a point of a crest: less toward the end of its line, and where the land hardly falls behind it. (0 to 1) */
const comes = (p: Point) => Math.min(1, p.end / 4) * Math.min(1, Math.max(0, (p.falls - 0.14) / 0.2));
type Point = { x: number; z: number; al: number; falls: number; end: number; next?: Point; before?: Point };
export class Drift {
  mesh: THREE.Mesh;
  on = true;
  /** How many stretches of crests there are now, for the checks. */
  stretches = 0;
  private g = new THREE.InstancedBufferGeometry();
  /** A stretch of a crest: its two ends (x, and north, from `shift`); and how much comes off at each, and of which range it is. */
  private ends!: THREE.InstancedBufferAttribute;
  private much2!: THREE.InstancedBufferAttribute;
  private much = 0;
  private warming = false;
  private houses: number[][] = [];
  /** What is known of each cell, and whether from the land laid in full (what was found in its rough shape is looked at again); and from where the points in the buffer are counted. */
  private known = RANGES.map(() => new Map<number, { i: number; j: number; crest: [number, number, number] | null; fine: boolean }>());
  private from = [0, 0];
  private laid = [1e9, 1e9];
  private laying?: Generator<void>;
  private u = { much: { value: 0 }, shift: { value: new THREE.Vector2() } };
  constructor() {
    const pos: number[] = [],
      idx: number[] = [];
    // (two veils to a stretch: one that rises, one that sinks behind the crest; seen from any side one of them is seen broad)
    for (const k of [0, 1]) { const n = pos.length / 3; for (const u of ROWS) pos.push(0, u, k, 1, u, k); for (let i = 0; i < ROWS.length - 1; i++) { const a = n + 2 * i; idx.push(a, a + 1, a + 3, a, a + 3, a + 2); } }
    this.g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)), this.g.setIndex(idx);
    const most = RANGES.reduce((n, r) => n + r.most, 0);
    for (const k of ["ends", "much2"] as const) this.g.setAttribute(k, (this[k] = new THREE.InstancedBufferAttribute(new Float32Array(4 * most), 4).setUsage(THREE.DynamicDrawUsage)));
    this.g.instanceCount = 1;
    this.mesh = new THREE.Mesh(
      this.g,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: { ...AIR, ...LAND, ...SAND, ...this.u, low: SKY.low, top: SKY.top, sc: SKY.sc, sd: SKY.sd },
        vertexShader: `${READ} ${GUST} ${STREAMS} attribute vec4 ends, much2; uniform float much; uniform vec2 shift; uniform vec3 sd; varying vec4 from; varying float k, sunny, z, reach; varying vec3 at, hue;
          void main() {
            bool wide = much2.z > 0.5; float u = position.y; z = wide ? ${SIZES[1]}.0 : 1.0; reach = wide ? ${RANGES[1].out}.0 : ${RANGES[0].out}.0; float high = wide ? ${RANGES[1].high} : ${RANGES[0].high};
            vec2 c = mix(ends.xy, ends.zw, position.x) + shift; float y = landH(c), far = distance(vec3(c.x, y, -c.y), cameraPosition), out1 = position.z < 0.5 ? 0.55 : 1.0;
            // the one rises as it goes out, the other goes straight on and sinks
            at = vec3(c.x, y - 0.03 * high, -c.y) + vec3(duneWind.x, 0.0, -duneWind.y) * reach * out1 * u + vec3(0.0, high * (position.z < 0.5 ? 1.25 * u - 0.25 * u * u : 0.5 * u - 0.95 * u * u), 0.0);
            k = much * mix(much2.x, much2.y, position.x) * (wide ? smoothstep(${RANGES[1].seen[0]}.0, ${RANGES[1].seen[1]}.0, far) * (1.0 - smoothstep(${RANGES[1].seen[2]}.0, ${RANGES[1].seen[3]}.0, far)) : smoothstep(${RANGES[0].seen[0]}.0, ${RANGES[0].seen[1]}.0, far) * (1.0 - smoothstep(${RANGES[0].seen[2]}.0, ${RANGES[0].seen[3]}.0, far)));
            from = vec4(c + world.xy, u, position.z);
            float flat1 = max(length(sd.xz), 1e-3), open1 = 1.0; for (int i = 1; i < 4; i++) { float b = 9.0 * float(i * i); open1 = min(open1, smoothstep(-0.03, 0.03, sd.y / flat1 - (landH(c + vec2(sd.x, -sd.z) / flat1 * b) - y - 0.5 * high) / b)); } sunny = open1;
            int kind = int((within(g1, c) ? texelFetch(k1, clamp(ivec2(floor((c - g1.xy) / g1.z + 0.5)), ivec2(0), ivec2(int(g1.w) - 1)), 0) : texelFetch(k2, clamp(ivec2(floor((c - g2.xy) / g2.z + 0.5)), ivec2(0), ivec2(int(g2.w) - 1)), 0)).g * 255.0 + 0.5); hue = mix(biome(kind, 2).rgb, biome(kind, 4).rgb, 0.5); hue /= max(max(hue.r, max(hue.g, hue.b)), 1e-3); k *= step(0.5, biome(kind, 9).z);
            gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0); }`,
        fragmentShader: `${GUST} ${STREAMS} uniform vec3 low, top, sc, sd; varying vec4 from; varying float k, sunny, z, reach; varying vec3 at, hue;
          void main() { // what the ground's streams bring to this point of the crest, and further out what they brought a moment ago: the more there was, the further out it is seen
            if (k < 0.003) discard;
            float u = from.z, brings = streamsOf(from.xy + duneWind * 0.8 * reach * u, z, (z > 1.5 ? sandy[2] / ${SIZES[1]}.0 : sandy[1]), 0.3, 0.0), wisp = vn3(vec3((dot(from.xy, duneWind) + reach * u) / z / 3.0 - (z > 1.5 ? sandy[2] / ${SIZES[1]}.0 : sandy[1]) * 0.25, dot(from.xy, vec2(-duneWind.y, duneWind.x)) / z / 0.7, 7.0 * u + 13.0 * from.w)),
              o = k * fieldAt(from.xy) * smoothstep(0.55 * u, 0.3 + 0.75 * u, 1.3 * brings + 0.35 * wisp) * pow(max(0.0, 1.0 - u), 1.6) * 0.55; if (o < 0.004) discard;
            float into = pow(max(0.0, dot(normalize(at - cameraPosition), sd)), 5.0);
            gl_FragColor = vec4((mix(low, top, 0.4) * 0.6 + sc * (0.32 + 0.35 * into) * mix(0.12, 1.0, sunny)) * mix(hue, vec3(1.0), 0.35), o); }`,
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
  /** The houses that stand about: x, z in the world, how far round (m). None of it goes through a wall. */
  about(l: number[][]) {
    this.houses = l;
  }
  /** The crests round a place in the world. What was found stays; what is left far behind is forgotten. A little of it a frame (`yield`), and what is drawn changes only at the end of it: all in one frame it took up to 18 ms on the owner's laptop,
      every 12 m. (By how much is done, not by how long it took: so a film is the same on any machine.) */
  private *lay(x: number, z: number, land: Grounds): Generator<void> {
    const found: [Point, number][] = [];
    let work = 0;
    for (const [m, r] of RANGES.entries()) {
      const known = this.known[m],
        far = r.seen[3] + 25, // (some more: by the time it is drawn we have gone on)
        al = x * W[0] + z * W[1],
        ac = -x * W[1] + z * W[0],
        lines = new Map<number, Point[]>();
      for (const [key, k] of known) { if (Math.abs((k.i + 0.5) * CELL - al) > far + 2 * CELL || Math.abs(k.j * r.apart - ac) > far + 60) known.delete(key); if ((work += 0.3) > ENOUGH) (work = 0), yield; }
      for (let j = Math.ceil((ac - far) / r.apart); j * r.apart < ac + far; j++) {
        const row: Point[] = [];
        for (let i = Math.floor((al - far) / CELL); i <= Math.floor((al + far) / CELL); i++) {
          const key = i * 1e6 + j, mid = (i + 0.5) * CELL, cross = j * r.apart;
          let k = known.get(key);
          if (!k?.fine) { const fine = [-0.5, 0.5].every((e) => land.fine((mid + e * CELL) * W[0] - cross * W[1], (mid + e * CELL) * W[1] + cross * W[0])); if (!k || fine) known.set(key, (k = { i, j, crest: crestIn(land, i, j, r.apart), fine })), (work += 12); }
          const c = k.crest;
          if (c && !this.houses.some((h) => Math.hypot(h[0] - c[0], h[1] - c[1]) < h[2] + 6)) row.push({ x: c[0], z: c[1], al: c[0] * W[0] + c[1] * W[1], falls: c[2], end: 0 });
          if (++work > ENOUGH) (work = 0), yield;
        }
        lines.set(j, row);
      }
      // each point to the one beside it, if the crest goes on there; toward where a line of them ends there comes off less and less
      for (const [j, row] of lines) { for (const p of row) { const q = (lines.get(j + 1) ?? []).filter((q) => !q.before).sort((a, b) => Math.abs(a.al - p.al) - Math.abs(b.al - p.al))[0]; if (q && Math.abs(q.al - p.al) < 2.2 * r.apart) (p.next = q), (q.before = p); } if ((work += 4 * row.length) > ENOUGH) (work = 0), yield; }
      const all = [...lines.values()].flat();
      for (const p of all) p.end = p.next && p.before ? 9 : 0;
      for (let k = 0; k < 5; k++) for (const p of all) p.end = Math.min(p.end, (p.next?.end ?? 0) + 1, (p.before?.end ?? 0) + 1);
      const own = all.filter((p) => p.next && comes(p) + comes(p.next) > 0 && Math.hypot(p.x - x, p.z - z) < far);
      if (own.length > r.most) own.sort((p, q) => Math.hypot(p.x - x, p.z - z) - Math.hypot(q.x - x, q.z - z)), (own.length = r.most);
      for (const p of own) found.push([p, m]);
      (work = 0), yield;
    }
    const ends = this.ends.array as Float32Array,
      much = this.much2.array as Float32Array;
    found.forEach(([p, m], n) => (ends.set([p.x - x, p.z - z, p.next!.x - x, p.next!.z - z], 4 * n), much.set([comes(p), comes(p.next!), m, 0], 4 * n)));
    this.from = [x, z];
    this.stretches = found.length;
    this.g.instanceCount = Math.max(1, found.length);
    this.ends.needsUpdate = this.much2.needsUpdate = true;
  }
  /** A frame. `dunes`: whether there are any within sight; x, z: where we are in the world, and `origin`, where the scene counts from. */
  step(dt: number, dunes: boolean, atOnce: boolean, x: number, z: number, origin: { x: number; z: number }, land: Grounds) {
    const to = this.on && dunes ? 1 : 0;
    this.much = atOnce ? to : this.much + (to - this.much) * (1 - Math.exp(-dt / 2.5));
    this.u.much.value = this.much * (0.75 + 0.35 * Math.min(1, 1.6 * AIR.gust.value));
    this.mesh.visible = this.warming || (this.much > 0.01 && this.stretches > 0);
    if (this.much > 0.01) {
      const gone = Math.hypot(x - this.laid[0], z - this.laid[1]), whole = gone > 12 && (atOnce || (gone > 200 && this.much > 0.3)); // (after a jump: all of it at once)
      if (whole || (gone > 12 && !this.laying)) (this.laid = [x, z]), (this.laying = this.lay(x, z, land));
      if (this.laying) { let r = this.laying.next(); while (whole && !r.done) r = this.laying.next(); if (r.done) this.laying = undefined; }
      this.mesh.visible = this.stretches > 0 || this.warming;
    }
    this.u.shift.value.set(this.from[0] - origin.x, this.from[1] - origin.z);
    // (never quite still: even in a calm hour a little goes)
    const go = SAND.sandy.value;
    go[0] = this.u.much.value;
    SPEEDS.forEach((v, i) => (go[i + 1] = (go[i + 1] + v * (0.7 + 0.6 * AIR.gust.value) * dt) % (ROUND * SIZES[i])));
  }
}

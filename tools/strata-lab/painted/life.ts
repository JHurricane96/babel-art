// Life on the walk, so far its birds: small flocks that stream past, geese that cross high in a V, one or two birds of prey that circle, and birds
// that go up out of the grass before us. The bird and the way it flies are the concept session's (../concept/stage/flock.ts); here the way is told to
// the card in numbers, not written into the shader, so that a flock can be sent anywhere at any moment without a hitch. A few flocks are kept, and sent
// again and again. What comes, and how often, goes by the country (`LIVES`).
import * as THREE from "three";
import { hash2 } from "../vista/common";
import { EYE, flowing } from "../concept/stage/flow";
import { lit } from "./air";
import { GroundBirds, type P2 } from "./groundbirds";
import { Gulls } from "./gulls";
import { REGIONS, regionOf } from "./regions";

const MOST = 56,
  C = (h: string) => new THREE.Color(h);
type Habit = "stream" | "skein" | "circle" | "feed" | "hang";
const FORM: Record<Habit, number> = { stream: 0, skein: 1, circle: 2, feed: 3, hang: 3 };
/** A bird: length (m, larger than life, to be seen), beats, how much of the time it glides (0 to 1), neck, breadth and length of wing, back and belly. */
interface Bird { size: number; beat: number; glide: number; neck: number; chord: number; span: number; back: string; belly: string; /** How dark the ends of its wings are (0: as the rest; 1: black). */ tips?: number }
const BIRDS: Record<string, Bird> = {
  swallow: { size: 0.66, beat: 19, glide: 0.35, neck: 0, chord: 1, span: 1, back: "#3f5f86", belly: "#e3ddd0" },
  finch: { size: 0.56, beat: 24, glide: 0.45, neck: 0, chord: 1.25, span: 0.8, back: "#6f6350", belly: "#e4dcc6" },
  starling: { size: 0.62, beat: 22, glide: 0.25, neck: 0, chord: 1.15, span: 0.9, back: "#2c2f3a", belly: "#6a6470" },
  parakeet: { size: 0.72, beat: 20, glide: 0.25, neck: 0.1, chord: 1.1, span: 0.9, back: "#4f9a3a", belly: "#e2c548" },
  egret: { size: 1.6, beat: 6.5, glide: 0.3, neck: 0.55, chord: 1.35, span: 1.15, back: "#f2efe6", belly: "#ffffff" },
  goose: { size: 2, beat: 7.5, glide: 0.08, neck: 0.9, chord: 1.15, span: 1.05, back: "#5c554c", belly: "#d8cfbe" },
  crane: { size: 2.4, beat: 5.5, glide: 0.2, neck: 1.1, chord: 1.2, span: 1.2, back: "#a9b0b6", belly: "#e6e6e2" },
  eagle: { size: 2, beat: 4, glide: 0.93, neck: 0.1, chord: 2, span: 1.3, back: "#453a30", belly: "#8f8270" },
  gull: { size: 1.15, beat: 6.5, glide: 0.7, neck: 0.08, chord: 1.05, span: 1.2, back: "#74818f", belly: "#f6f4ee", tips: 1 },
  kite: { size: 1.8, beat: 5, glide: 0.88, neck: 0.05, chord: 1.6, span: 1.25, back: "#7a4d38", belly: "#b8a590" },
};

/** Which birds a country has: for each way of coming, the bird, how often (s, on the walk), and the fewest and most of them. Each country has its own, so that they help to tell it; over the bare
 * ones the sky is empty (the owner, 2026-12-24: "Birds should be biome specific. seems a bit weird to see birds flying in desert"). A country not named here is an error. */
const LIVES: Record<string, Partial<Record<Habit, [bird: string, every: number, least: number, most: number]>>> = {
  "Sand dunes": {},
  "Mirror flats": {},
  "Fire land": {},
  "Blue ice": {},
  "Red rock towers": { circle: ["eagle", 170, 1, 1] },
  "High peaks": { circle: ["eagle", 75, 1, 2] },
  "Golden plains": { circle: ["kite", 80, 1, 3], stream: ["starling", 60, 30, 54], feed: ["lapwing", 60, 9, 16] },
  "Flower hills": { stream: ["swallow", 42, 14, 34], feed: ["lapwing", 60, 9, 16] },
  "Rice terraces": { skein: ["egret", 65, 5, 13], stream: ["swallow", 80, 12, 24] },
  "Jungle towers": { stream: ["parakeet", 38, 16, 36] },
  "Giant forest": { stream: ["finch", 70, 16, 34] },
  "Red maple lakes": { skein: ["goose", 60, 7, 17] },
  // (gulls.ts: some hang in the wind at the edge; and now and then a few more go by)
  "Sea cliffs": { hang: ["gull", 45, 3, 6], stream: ["gull", 150, 8, 12] },
  "Great canyon": { circle: ["eagle", 55, 1, 3] },
  "Misty moor": { skein: ["crane", 80, 3, 9] },
  "Flooded forest": { skein: ["egret", 55, 4, 10], stream: ["parakeet", 60, 6, 14] },
  "Floating islands": { circle: ["eagle", 60, 1, 2] },
  "Glowing caves": { stream: ["swallow", 70, 10, 20] },
  "High pass": { circle: ["eagle", 50, 1, 3] },
};
for (const r of REGIONS) if (!LIVES[r.name]) throw new Error(`which birds has ${r.name}?`);
/** The birds of a biome (none where it is no country of the walk). */
export const birdsOf = (biome: number) => LIVES[REGIONS[regionOf(biome)]?.name ?? ""] ?? {};

/** Where a way is, `t` (0 to 1) from its point i to the next, as the card works it out. */
const curve = (w: THREE.Vector4[], i: number, t: number) => {
  const g = (k: "x" | "y" | "z") => 0.5 * (2 * w[i][k] + (w[i + 1][k] - w[i - 1][k]) * t + (2 * w[i - 1][k] - 5 * w[i][k] + 4 * w[i + 1][k] - w[i + 2][k]) * t * t + (3 * w[i][k] - w[i - 1][k] - 3 * w[i + 1][k] + w[i + 2][k]) * t ** 3);
  return { x: g("x"), y: g("y"), z: g("z") };
};
/** One flock on the card. */
class Flock {
  mesh: THREE.Mesh;
  g = new THREE.InstancedBufferGeometry();
  u = {
    way: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) },
    /** Speed, when it set out, how long its way is (m; for those that circle: how long they stay, s), which habit. */
    fly: { value: new THREE.Vector4(10, -1e6, 1, 0) },
    /** Size, beats, gliding, neck. */
    bird: { value: new THREE.Vector4(0.4, 20, 0.3, 0) },
    /** Breadth and length of wing, how far the flock is strung out (m), and its number. */
    more: { value: new THREE.Vector4(1, 1, 20, 1) },
    backC: { value: new THREE.Color() },
    bellyC: { value: new THREE.Color() },
    /** How black the ends of the wings are (large birds; 0: only darker than the rest). */
    tips: { value: 0 },
    eyeAt: EYE,
  };
  until = -1e6;
  constructor(seed: number, /** How the sun is put on it (a scene of the concept stage has its own). */ sun = lit) {
    shape(this.g);
    this.g.setAttribute("who", new THREE.InstancedBufferAttribute(Float32Array.from({ length: MOST * 4 }, (_, i) => hash2(i, seed, 501)), 4));
    this.g.instanceCount = 0;
    this.mesh = flowing(this.g, {
      lit: sun,
      leafy: "0.9",
      smear: 0.4, // (more, and each drags a pale copy of itself as large as it is)
      uniforms: this.u,
      decl: `attribute vec4 who; attribute vec2 wing; uniform vec4 way[8], fly, bird, more; uniform vec3 backC, bellyC, eyeAt; uniform float tips;
        vec4 wayAt(float s) { float u = clamp(s / fly.z, 0.0, 1.0) * 5.0 + 1.0; int i = int(min(floor(u), 5.0)); float t = u - float(i); vec4 a = way[i - 1], b = way[i], c = way[i + 1], d = way[i + 2];
          return 0.5 * (2.0 * b + (c - a) * t + (2.0 * a - 5.0 * b + 4.0 * c - d) * t * t + (3.0 * b - a - 3.0 * c + d) * t * t * t); }
        // how far along its way: strung out behind the first; in a V, by its place in it; out of the grass, one after another
        float alongAt(float T) { float t = T - fly.y; if (fly.w > 2.5) return max(0.0, (t - 1.5 * who.x) * fly.x * smoothstep(0.0, 1.6, t - 1.5 * who.x)); if (fly.w > 0.5) return t * fly.x - ceil(float(gl_InstanceID) * 0.5) * 1.5 * bird.x + 0.5 * sin(T * 0.4 + who.w * 40.0);
          return t * fly.x - (0.3 * who.x + 0.7 * who.x * who.x) * more.z + 0.9 * sin(T * 0.8 + who.w * 40.0); }
        vec3 birdAt(float T) {
          if (fly.w > 1.5 && fly.w < 2.5) { float r = way[1].w * (0.75 + 0.5 * who.x), an = who.y * 6.2832 + fly.x * T / r, t = T - fly.y, i = max(0.0, 1.0 - t / 24.0), o = max(0.0, 1.0 - (fly.z - t) / 24.0);
            // (it comes gliding from far off, circles, and leaves again)
            return way[1].xyz + (way[2].xyz - way[1].xyz) * i * i + (way[3].xyz - way[1].xyz) * o * o + vec3(cos(an) * r + 5.0 * sin(T * 0.05 + who.z * 9.0), 3.0 * sin(T * 0.11 + who.w * 9.0) + 9.0 * (who.z - 0.5), sin(an) * r); }
          float s = alongAt(T); vec4 w = wayAt(s); vec3 t = normalize(wayAt(s + 1.0).xyz - wayAt(s - 1.0).xyz + vec3(0.0, 0.0, 1e-5)), r = normalize(cross(t, vec3(0.0, 1.0, 0.0))), u = cross(r, t);
          if (fly.w > 0.5 && fly.w < 1.5) { float id = float(gl_InstanceID), side = mod(id, 2.0) * 2.0 - 1.0; return w.xyz + r * side * (ceil(id * 0.5) * 1.25 * bird.x + 0.3 * sin(T * 0.5 + who.w * 30.0)) + u * (0.35 * sin(T * 0.7 + who.z * 30.0) - 0.05 * id); }
          // a band more than a tube, that twists as it goes, swells and is drawn in
          float open = fly.w > 2.5 ? smoothstep(0.0, 45.0, s) + 0.12 : 1.0, an = who.z * 6.2832 + 0.35 * sin(T * 1.3 + who.w * 60.0), tw = s * 0.06 + 0.7 * sin(T * 0.6 + s * 0.03), rad = sqrt(who.y) * w.w * open * (0.7 + 0.5 * sin(s * 0.13 - T * 0.8));
          vec2 c = vec2(cos(an) * 1.35, sin(an) * 0.5) * rad; if (fly.w < 0.5) { c = mat2(cos(tw), sin(tw), -sin(tw), cos(tw)) * c; c.y += 0.35 * w.w * sin(s * 0.25 - T * 2.2); } else c.y = abs(c.y);
          return w.xyz + r * c.x + u * c.y + 0.2 * bird.x * vec3(sin(T * 3.7 + who.w * 51.0), sin(T * 4.3 + who.w * 77.0), sin(T * 3.1 + who.w * 93.0)); }
        void whole(float T, vec3 q, out vec3 p, out vec3 n) {
          float s = alongAt(T), live = fly.w > 1.5 && fly.w < 2.5 ? smoothstep(0.0, 9.0, T - fly.y) * smoothstep(fly.z, fly.z - 9.0, T - fly.y) : smoothstep(0.0, fly.w > 2.5 ? 1.5 : 8.0, s) * smoothstep(fly.z, fly.z - 12.0, s); vec3 c = birdAt(T), f = normalize(birdAt(T + 0.06) - c + vec3(1e-5, 0.0, 0.0)), f2 = normalize(birdAt(T + 0.5) - birdAt(T + 0.44) + vec3(1e-5, 0.0, 0.0)), r = normalize(cross(f, vec3(0.0, 1.0, 0.0)));
          // it leans into its turns; a stream leans together, so that pale and dark run down it
          float roll = clamp(-2.4 * dot(f2 - f, r), -0.9, 0.9) + (fly.w < 0.5 ? 0.7 * sin(s * 0.22 - T * 3.0 + who.w * 1.6) : 0.0); vec3 u = cross(r, f), r2 = r * cos(roll) + u * sin(roll), u2 = cross(r2, f);
          float w = T * bird.y * (1.0 + 0.2 * who.w) + who.w * 90.0, rest = bird.z > 0.8 ? smoothstep(-0.75, -0.55, sin(T * 0.35 + who.w * 30.0)) : smoothstep(1.0 - 2.0 * bird.z, 1.4 - 2.0 * bird.z, sin(T * 2.1 + who.w * 30.0)), up = mix(0.8 * sin(w + 0.3 * cos(w)), 0.16, rest), hand = mix(0.8 * sin(w - 0.9 + 0.3 * cos(w - 0.9)), 0.06, rest); c.y += (bird.x > 1.0 ? 0.075 : 0.03) * bird.x * cos(w) * (1.0 - rest); // (each beat lifts it a little)
         
          q.x = q.x > 0.2 && wing.x <= 0.0 ? 0.2 + (q.x - 0.2) * (1.0 + 2.2 * bird.w) : wing.x > 0.0 ? 0.05 + (q.x - 0.05) * more.x : q.x; float span = wing.x * more.y, a1 = min(span, 0.42), a2 = max(0.0, span - 0.42);
          vec3 l = vec3(q.x - 0.12 * a2 * (1.0 - cos(hand)), q.y + a1 * sin(up) + a2 * sin(hand), q.z + wing.y * (a1 * cos(up) + a2 * cos(hand)));
          float k = max(bird.x, (bird.x > 1.0 ? 0.013 : 0.0095) * distance(c, eyeAt)) * (0.88 + 0.24 * who.w) * live; p = c + (f * l.x + u2 * l.y + r2 * l.z) * k; n = wing.x > 0.0 ? u2 : normalize(f * 0.1 + u2 * q.y + r2 * q.z); }`,
      pose: `if (float(gl_InstanceID) >= more.w) { p = vec3(0.0, -1e5, 0.0); return; } float k = deform > 0.0 ? clamp(0.45 - position.x + 0.55 * wing.x * wing.x, 0.0, 1.4) : 0.0; whole(T - 0.05 * deform * sqrt(pace) * k, position, p, n); wetK = deform > 0.0 ? smoothstep(0.35, 1.0, k) : 1.0; a = position + who.w * 31.0;`,
      tint: `{ float under = position.y < -0.03 ? 1.0 : 0.0; if (wing.x > 0.0) { vec3 P, M; whole(windT, position, P, M); under = smoothstep(0.2, -0.2, dot(M, normalize(eyeAt - P))); } /* (seen edge on it is half of each, or a stream changes colour between two frames) */ vColor.rgb = mix(backC * (0.8 + 0.45 * who.w), bellyC, under) * (wing.x > 0.8 && bird.x > 1.0 ? mix(0.35, 0.2, tips) : 1.0); }`,
    });
    this.mesh.visible = false;
  }
  send(habit: Habit, b: Bird, way: THREE.Vector4[], n: number, speed: number, now: number, strung: number, stays = 0) {
    let long = 0;
    for (let i = 1; i < 6; i++) long += Math.hypot(way[i + 1].x - way[i].x, way[i + 1].y - way[i].y, way[i + 1].z - way[i].z);
    way.forEach((w, i) => this.u.way.value[i].copy(w));
    this.u.fly.value.set(speed, now, stays || long, FORM[habit]);
    this.u.bird.value.set(b.size, b.beat, b.glide, b.neck);
    this.u.more.value.set(b.chord, b.span, strung, n);
    this.u.backC.value.copy(C(b.back));
    this.u.bellyC.value.copy(C(b.belly));
    this.u.tips.value = b.tips ?? 0;
    this.g.instanceCount = n;
    this.until = now + (stays || (long + strung + 20) / speed);
    this.mesh.visible = true;
  }
}
/** A bird a metre long, nose to +x: body, forked tail, and wings, each an arm and a swept hand (`wing`: how far out, and which side). */
function shape(g: THREE.InstancedBufferGeometry) {
  const pos: number[] = [],
    part: number[] = [],
    idx: number[] = [],
    v = (x: number, y: number, z: number, wing: number, side: number) => (pos.push(x, y, z), part.push(wing, side), pos.length / 3 - 1),
    rings: [number, number][] = [[0.5, 0.012], [0.4, 0.07], [0.22, 0.1], [0, 0.105], [-0.2, 0.07], [-0.32, 0.03]],
    S = 6,
    ids = rings.map(([x, r]) => Array.from({ length: S }, (_, k) => v(x, r * Math.sin((k / S) * 6.283), r * Math.cos((k / S) * 6.283), 0, 0)));
  for (let i = 1; i < rings.length; i++) for (let k = 0; k < S; k++) idx.push(ids[i - 1][k], ids[i - 1][(k + 1) % S], ids[i][(k + 1) % S], ids[i - 1][k], ids[i][(k + 1) % S], ids[i][k]);
  for (const z of [1, -1]) idx.push(v(-0.25, 0.02, 0.05 * z, 0, 0), v(-0.72, 0, 0.17 * z, 0, 0), v(-0.42, 0.01, 0, 0, 0));
  for (const z of [1, -1]) {
    const L: [number, number, number][] = [[0.2, 0.0, 0.07], [0.27, 0.36, 0], [0.14, 0.72, 0], [-0.22, 1.08, 0], [-0.08, 0.62, 0], [-0.1, 0.3, 0], [-0.14, 0.0, 0.05]],
      q = L.map(([x, w, y]) => v(x, y * 0.4, 0, Math.max(w, 1e-4), z));
    idx.push(q[0], q[1], q[5], q[0], q[5], q[6], q[1], q[2], q[4], q[1], q[4], q[5], q[2], q[3], q[4]);
  }
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(new Float32Array(pos.length).fill(0.57), 3));
  g.setAttribute("wing", new THREE.Float32BufferAttribute(part, 2));
  g.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(pos.length).fill(1), 3));
  g.setIndex(idx);
}

/** What the birds are told each frame: the time; where we are in the world and which way we look; how fast and which way we go; and the country. */
export interface Here {
  now: number;
  x: number;
  z: number;
  yaw: number;
  going: number;
  way: number;
  biome: number;
  hour: number;
  origin: { x: number; z: number };
  /** How much higher than a walker's eye the view has risen (m). */
  up?: number;
  height: (x: number, z: number) => number;
  /** How high the trees stand near a place. */
  crowns: (x: number, z: number, r: number) => number;
  /** The biome there (255: water, or too far off to say). */
  kind?: (x: number, z: number) => number;
  /** How open the ground is (1: bare or grazed short, a small bird is seen on it; 0: it is hidden by what grows there). */
  open?: (x: number, z: number) => number;
  /** Whether those that are asked for live there (life.ts sets it). */
  lives?: (x: number, z: number) => boolean;
  /** Where those that feed go next when we come too near, if that is settled (life.ts sets it; null: away, for good). */
  hop?: () => { x: number; z: number } | null;
  /** While we walk: where we shall be in so many metres. */
  on?: (d: number) => [number, number];
  /** A storm comes from there (radians, from north toward east): who flies now flies before it, away from it. */
  from?: number;
  /** It pours: nobody flies. */
  hush?: boolean;
}
export class Life {
  flocks: Flock[];
  /** Those that come down and feed (groundbirds.ts). */
  ground: GroundBirds;
  /** Those that hang in the wind at the edge of a cliff (gulls.ts). */
  gulls: Gulls;
  /** Where the grass is short because birds feed there: x, z, how far round (m), by how much; and who is told when that changes. */
  grazed: [number, number, number, number][] = [];
  changed?: () => void;
  constructor(sun = lit) {
    this.ground = new GroundBirds(7, sun);
    this.gulls = new Gulls(11, sun);
    this.flocks = [1, 2, 3, 4, 5].map((s) => new Flock(s, sun));
  }
  /** When the next of each habit may come. */
  private next: Record<Habit, number> = { stream: 6, skein: 3, circle: 0, feed: 6, hang: 1e9 };
  private n = 0;
  /** For checks: the birds of a biome; what was sent, and when. */
  lives = birdsOf;
  sent: { habit: Habit; bird: string; n: number; at: number }[] = [];
  /** We are somewhere else: nothing that was in the air is here. */
  clear(now: number) {
    for (const f of this.flocks) (f.until = -1e6), (f.mesh.visible = false), (f.g.instanceCount = 0);
    this.next = { stream: now + 5, skein: now + 2, circle: now, feed: now + 3, hang: 1e9 };
    this.gulls.clear(now), this.ground.clear(), (this.plan = null), this.graze([]);
  }
  moved(by: THREE.Vector3) {
    this.ground.moved(by), this.gulls.moved(by);
    for (const f of this.flocks) for (const w of f.u.way.value) (w.x -= by.x), (w.y -= by.y), (w.z -= by.z);
  }
  /** All that is to be in the scene. */
  get meshes() {
    return [...this.flocks.map((f) => f.mesh), this.ground.mesh, this.gulls.mesh];
  }
  private graze(l: Life["grazed"]) {
    if (l.length === this.grazed.length && l.every((q, i) => q === this.grazed[i])) return;
    (this.grazed = l), this.changed?.();
  }
  /** Where they are to come down, and where they go on to from there, a hop at a time, when we come too near. Deep grass would hide them, so it is short in those places; and as no grass may change in sight, all are
   * chosen while they lie beyond the last of the blades (plants.ts, RINGS: 235 m; even at 200 m its going short showed). It grows again when we are well past. */
  private plan: { bird: string; n: number; spots: P2[]; here: boolean } | null = null;
  /** (`atOnce`: near by and now, for a check.) */
  private settle(h: Here, bird: string, least: number, most: number, R: (k: number) => number, atOnce: boolean) {
    if (this.ground.state !== "away" || h.going > 9 || (this.plan && !atOnce)) return;
    const l = this.living(h, bird),
      n = least + Math.floor((most - least + 1) * R(9)),
      // (by the way we shall go, or we should pass most of them too far off to put them up)
      by = (d: number, k: number) => { const [x, z] = h.on!(d); return GroundBirds.place(l, { x, z }, 0, Math.PI, 4, 14, this.n * 7 + 3 + k); };
    let first: P2 | null = null,
      on = 256;
    if (atOnce || !h.on) first = GroundBirds.place(l, h, h.way, atOnce ? 0.34 : 0.3, atOnce ? 50 + 5 * h.going : 246, atOnce ? 78 + 7 * h.going : 280, this.n * 7 + 3);
    else for (let k = 0; k < 4 && !first; k++, on += 15) (first = by(on, k)), first && Math.hypot(first.x - h.x, first.z - h.z) < 246 && (first = null);
    if (!first) return void (this.next.feed = h.now + 4);
    const spots = [first],
      side = (first.x - h.x) * Math.cos(h.way) - (first.z - h.z) * Math.sin(h.way) >= 0 ? 1 : -1;
    for (let k = 1; k < (h.going > 5 ? 1 : 4); k++) {
      const p = h.on && !atOnce ? by(on + 46 * k, 11 * k) : GroundBirds.place(l, spots[k - 1], h.way + side * 0.1, 0.42, 36, 56, this.n * 7 + 11 * k);
      if (!p || Math.hypot(p.x - spots[k - 1].x, p.z - spots[k - 1].z) < 26) break;
      spots.push(p);
    }
    this.plan = { bird, n, spots, here: false };
    if (atOnce) this.send(h);
  }
  /** Can they come down there, as we go now? */
  private fits(h: Here, p: P2, least: number) {
    const d = Math.hypot(p.x - h.x, p.z - h.z);
    return d > least && (p.x - h.x) * Math.sin(h.way) + (p.z - h.z) * Math.cos(h.way) > 0.72 * d && !(h.crowns(p.x, p.z, 6) > 0);
  }
  /** They set out behind us and to the side, so nobody sees them appear. */
  private send(h: Here) {
    const { bird, n, spots } = this.plan!,
      side = hash2(this.n, 2, 513) < 0.5 ? -1 : 1,
      [s, c] = [Math.sin(h.way), Math.cos(h.way)];
    this.plan!.here = true;
    this.ground.come(this.living(h, bird), bird, n, spots.shift()!, { x: h.x - 45 * s + side * 60 * c, z: h.z - 45 * c - side * 60 * s }, -side);
    this.sent.push({ habit: "feed", bird, n, at: h.now });
  }
  /** They come when we are near enough to the place to see them there; not at all if our way has turned from it. */
  private wait(h: Here) {
    const p = this.plan;
    if (!p) return;
    if (p.here) return void (this.ground.state === "away" && (this.plan = null));
    const [a] = p.spots;
    if (h.going > 9 || !this.fits(h, a, 30) || Math.hypot(a.x - h.x, a.z - h.z) > 340) return void ((this.plan = null), (this.next.feed = h.now + 4));
    if (Math.hypot(a.x - h.x, a.z - h.z) < 64 + 6 * h.going) this.send(h);
  }
  private hop = (h: Here) => () => {
    const p = this.plan!.spots.shift();
    return p && this.fits(h, p, 34) ? p : null;
  };
  private living = (h: Here, bird: string): Here => ({ ...h, lives: (x, z) => { const k = h.kind?.(x, z) ?? 255; return k === 255 || Object.values(birdsOf(k)).some((o) => o[0] === bird); } });
  step(h: Here) {
    this.wait(h);
    const hang = birdsOf(h.biome).hang;
    this.gulls.step(hang ? this.living(h, hang[0]) : h, hang?.[1] ?? 0, hang?.[2] ?? 0, hang?.[3] ?? 0);
    this.ground.step({ ...this.living(h, this.ground.kind), hop: this.plan ? this.hop(h) : undefined });
    // (short round where they are, or will be; what lies behind us grows again, unseen)
    const { state, at, stays } = this.ground,
      kept = this.grazed.filter((q) => Math.hypot(q[0] - h.x, q[1] - h.z) < 420 && (q[0] - h.x) * Math.sin(h.way) + (q[1] - h.z) * Math.cos(h.way) > -25);
    for (const p of [...(state !== "away" && stays ? [at] : []), ...(this.plan?.spots ?? [])]) if (!kept.some((q) => Math.hypot(q[0] - p.x, q[1] - p.z) < 0.1)) {
      // (two rounds that run into one another, or it looks cut out with a pair of compasses)
      const R = (k: number) => hash2(Math.floor(p.x * 3) % 9973, Math.floor(p.z * 3) % 9973, 580 + k), a = R(1) * Math.PI * 2, d = 4.5 + 2.5 * R(2);
      kept.push([p.x, p.z, 8 + 1.5 * R(3), 0.84], [p.x + Math.sin(a) * d, p.z + Math.cos(a) * d, 5 + 2 * R(4), 0.8]);
    }
    this.graze(kept);
    for (const f of this.flocks) if (f.mesh.visible && h.now > f.until) (f.mesh.visible = false), (f.g.instanceCount = 0);
    if (!h.hush) for (const habit of ["circle", "skein", "stream", "feed"] as Habit[]) if (h.now >= this.next[habit]) return void this.come(habit, h);
  }
  /** Birds before a storm that comes from `h.from`: a stream of those that live here, or a skein. */
  before(h: Here) {
    const own = birdsOf(h.biome), habit = own.stream && h.going <= 16 ? "stream" : "skein";
    if (own[habit]) this.come(habit, h, own[habit]![0]);
  }
  come(habit: Habit, h: Here, which?: string) {
    const R = (k: number) => hash2(Math.floor(h.x) % 9973, this.n * 37 + k, 511),
      f = this.flocks.find((q) => !q.mesh.visible),
      own = birdsOf(h.biome)[habit];
    this.n++;
    // (none here: asked again soon, for the next country may have some)
    this.next[habit] = h.now + (own ? own[1] * (0.6 + 0.8 * R(0)) : 5);
    if (!f || !(own || which)) return;
    // (fast walkers leave the small ones behind; and geese fly in the morning and the evening rather than at noon)
    if (h.going > 16 && habit !== "skein" && habit !== "circle") return;
    if (!which && habit === "skein" && h.hour >= 9 && h.hour <= 17 && R(3) < 0.35) return;
    if (habit === "feed") return this.settle(h, which ?? own![0], own?.[2] ?? 10, own?.[3] ?? 16, R, !!which);
    const bird = which ?? own![0],
      b = BIRDS[bird],
      [least, most] = own?.[0] === bird ? [own[2], own[3]] : { stream: [24, 54], skein: [7, 17], circle: [1, 2], feed: [10, 18], hang: [3, 6] }[habit],
      n = Math.min(MOST, least + Math.floor((most - least + 1) * R(habit === "circle" ? 8 : 9))),
      side = h.from !== undefined ? (Math.sin(h.from - h.yaw) < 0 ? -1 : 1) : R(2) < 0.5 ? -1 : 1,
      // (a stream of finches goes between the trunks, under the crowns: over a forest nobody would see it)
      amid = bird === "finch" && habit === "stream";
    const speed = { stream: 12.5, skein: 13, circle: 9, feed: 9, hang: 9 }[habit],
      /** A place `d` m off, `a` round from the way we look, from where we shall be in `t` seconds. */
      at = (a: number, d: number, t: number) => ({ x: h.x + Math.sin(h.way) * h.going * t + Math.sin(h.yaw + a) * d, z: h.z + Math.cos(h.way) * h.going * t + Math.cos(h.yaw + a) * d }),
      put = (p: { x: number; z: number }, up: number, w: number) => new THREE.Vector4(p.x - h.origin.x, up, -(p.z - h.origin.z), w),
      eye = h.height(h.x, h.z) + 4.6,
      /** So high that at `d` m off it stands `up` (radians) over the horizon: birds are placed by where they are in the picture, against the sky or by its edge. */
      sky = (d: number, up: number) => eye + d * Math.tan(up),
      over = (p: { x: number; z: number }, clear: number) => {
        const g = h.height(p.x, p.z),
          c = amid ? 0 : h.crowns(p.x, p.z, 14);
        return Math.max(g + clear, c > 0 ? c + 2 : 0);
      };
    let pts: THREE.Vector4[];
    if (habit === "circle") {
      const d = 75 + 45 * R(5),
        p = at(side * (0.08 + 0.3 * R(4)), d, 10),
        c = put(p, Math.max(over(p, 14), sky(d, 0.14 + 0.08 * R(6))), 12 + 10 * R(7));
      // where it comes from and where it goes: farther out, so high that no land stands between
      const off = (a: number) => {
        const q = at(a, d + 280, 10),
          e = put(q, c.y + 30, 1);
        for (let k = 1; k <= 8; k++) {
          const u = k / 8,
            y = over({ x: p.x + (q.x - p.x) * u, z: p.z + (q.z - p.z) * u }, 10);
          e.y = Math.max(e.y, c.y + (y - c.y) / u);
        }
        return e;
      };
      pts = [c, c, off(side * 0.7), off(-side * 0.9), c, c, c, c];
    } else {
      if (habit === "skein") {
        // from one side far off to the other, over our heads or before us, high
        const up = 0.15 + 0.1 * R(4),
          d = 70 + 50 * R(5);
        pts = Array.from({ length: 8 }, (_, i) => {
          const u = (i - 1) / 5,
            a = side * (1.25 - 2.5 * u),
            far = d / Math.max(0.32, Math.cos(a)),
            p = at(a, far, 14);
          return put(p, Math.max(sky(d, up), over(p, 18)) + 5 * u, 1);
        });
      } else {
        const d = 17 + 17 * R(4),
          low = 3 + 3 * R(5),
          up = 0.02 + 0.09 * R(16);
        pts = Array.from({ length: 8 }, (_, i) => {
          const u = (i - 1) / 5,
            a = side * (1.15 - 2.3 * u),
            far = (d / Math.max(0.3, Math.cos(a))) * (1 + 0.3 * Math.sin(i * 2.1 + 6 * R(6))),
            p = at(a, far, 9);
          return put(p, Math.max(over(p, low), sky(far, up + 0.05 * Math.sin(i * 1.7 + 6 * R(7)))), 1.5 + 1.2 * R(8 + i));
        });
      }
      // (never through the land between two points, by the same curve as it flies)
      for (let k = 0; k < 5; k++)
        for (let i = 1; i < 6; i++)
          for (let t = 0; t <= 1; t += 0.125) {
            const m = curve(pts, i, t),
              need = over({ x: m.x + h.origin.x, z: h.origin.z - m.z }, 3) - m.y;
            if (need > 0) (pts[i].y += need), (pts[i + 1].y += need);
          }
      // (among steep towers that is not always enough: then not this way, and soon another)
      for (let i = 1; i < 6; i++)
        for (let t = 0; t <= 1; t += 0.0625) {
          const m = curve(pts, i, t);
          if (m.y - h.height(m.x + h.origin.x, h.origin.z - m.z) < 1.5) return void (this.next[habit] = h.now + 6);
        }
    }
    // over land where it does not live it does not go: a flock of the next country's is not seen over the dunes
    const strange = (q: { x: number; z: number }) => {
      const k = h.kind?.(q.x + h.origin.x, h.origin.z - q.z) ?? 255;
      return k !== 255 && !Object.values(birdsOf(k)).some((o) => o[0] === bird);
    };
    for (let i = 1; !which && i < 6; i++)
      for (let t = 0; t <= 1; t += 0.125) if (strange(habit === "circle" ? pts[1].clone().lerp(pts[i < 3 ? 2 : 3], t) : curve(pts, i, t))) return void (this.next[habit] = h.now + 8);
    f.send(habit, b, pts, n, speed, h.now, { stream: 26, skein: 24, circle: 0, feed: 0, hang: 0 }[habit], habit === "circle" ? 80 : 0);
    this.sent.push({ habit, bird, n, at: h.now });
  }
}

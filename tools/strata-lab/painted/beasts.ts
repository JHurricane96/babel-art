// The artist's grazing animals (../concept/models/painted-beasts.ts) on the card: every pose of a kind lies in a picture, and each animal of a band says which moment of
// which clip it is in, and may be on its way from one into another. (After ../concept/stage/beasts.ts, whose numbers are written into its shader: here they are told to it, so
// that all kinds share one, and one can come while we walk without a stop.)
import * as THREE from "three";
import { APART, EYE, PULLED, flowing } from "../concept/stage/flow";
import { type Figure, lit, skylit } from "./air";
import type { Moment } from "./herd";
import { mirrored } from "./mirror";
import { GRAIN, thinning } from "./plants";
import { type Poses, TABLE, W } from "./poses";
import { POSED, Posed, flowPicture } from "./posed";
import { COUNT as WILD } from "./wild/rig";

/** A kind made ready for the card. */
export class Cast {
  tex: [THREE.DataTexture, THREE.DataTexture];
  form: THREE.Vector4;
  /** Its points' `flow`, as a picture (posed.ts); made when first asked for. */
  get flow() { return (this.flow1 ??= flowPicture(this.of.flow)); }
  private flow1?: THREE.DataTexture;
  /** `upright`: it stands so on whatever slope, as people do. */
  constructor(public of: Poses, readonly upright = false) {
    const make = (d: Uint16Array | Uint8Array, t: THREE.TextureDataType) => {
        const x = new THREE.DataTexture(d as Uint8Array<ArrayBuffer>, W, d.length / 4 / W, THREE.RGBAFormat, t);
        x.needsUpdate = true;
        return x;
      };
    this.tex = [make(of.p, THREE.HalfFloatType), make(of.f, THREE.UnsignedByteType)];
    this.form = new THREE.Vector4(...of.form);
  }
}
/** All the poses of a picture, where they are worked out once (`Band.once`). */
export const posed = new Posed();
const PER = { s0: 4, s1: 4, s2: 4, q0: 4, q2: 4, second: 4, hue: 3, mine: 4, fade: 1, pool: 2 },
  /** The most in one band. */
  MOST = 40;
/** Where one is and what it does: as its herd says, with its size, its tint, a number of its own, and how far it is dissolved. */
export interface Seen {
  at: (t: number) => Moment;
  size: number;
  who: number;
  fade: number;
}
/** Who comes, or goes, does so by dissolving, as trees do. (They were only painted wetter for three seconds, and stood there, or were gone, from one frame to the next.) */
function dissolving<M extends THREE.Material>(m: M): M {
  lit(m);
  const was = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    was.call(m, sh, r);
    skylit(sh);
    if (!sh.fragmentShader.includes("void main() {")) throw new Error("three's Lambert shader begins another way now");
    sh.fragmentShader = sh.fragmentShader.replace("void main() {", GRAIN);
  };
  return m;
}
/** Of how many bones one of the three is (an animal of the scenes: `WILD`, wild/rig.ts; three rows of its own for each of a band); and what the bands without any have in the place of their picture. */
const JOINTS = 17, /** A cloak's net is at most so many rows (motion/cloth.ts). (It was 17, and the longer cloaks have 18 and 20: their hems were drawn at the neck, a sheet of cloth over the hood. The owner saw it, 2026-12-26: "the cape clipping through at the neck".) */ ROWS = 24, NONE = new THREE.DataTexture(new Float32Array(4), 1, 1, THREE.RGBAFormat, THREE.FloatType); NONE.needsUpdate = true;
export class Band implements Figure {
  g = new THREE.InstancedBufferGeometry();
  mesh: THREE.Mesh;
  /** The same, upside down in the film of water they stand in or behind; `filmy` says whether there is any round about. */
  mirror: THREE.Mesh;
  filmy?: () => boolean;
  /** The level of the film of water that somebody there is seen in from where we are (undefined: none). */
  pool?: (x: number, z: number) => number | undefined;
  /** For each, at which it is turned over now, and how much of that there is (0 to 1): it goes over to another softly. */
  private pools: { level: number; share: number }[] = [];
  private then = 0;
  /** The same for the picture of the shadows beyond the sharp ones (air.ts, `figure`); and the ball they are all in, from the origin. */
  shade: THREE.Mesh;
  ball = new THREE.Sphere();
  /** How far any of its kind reaches from where it stands (m, before its size; with some room for how it moves). */
  private large = 0;
  cast?: Cast;
  private u = { poseP: { value: null as THREE.Texture | null }, poseN: { value: null as THREE.Texture | null }, points: { value: 1 }, boned: { value: 0 }, bones: { value: NONE as THREE.Texture | null }, net: { value: new THREE.Vector2(1, 1) }, form: { value: new THREE.Vector4(1, -1, 1, 1) }, eyeAt: EYE };
  constructor() {
    const g = this.g;
    for (const [k, c] of Object.entries(PER)) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(MOST * c), c).setUsage(THREE.DynamicDrawUsage));
    for (const [k, c] of [["position", 3], ["color", 3], ["flow", 2]] as const) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(9), c));
    g.setIndex([0, 1, 2]);
    g.instanceCount = 0;
    const full = this.made({
      decl: `attribute vec4 s0, s1, s2, q0, q2, second, mine; attribute vec3 hue; attribute vec2 flow; attribute float fade; varying vec2 vFade; uniform highp sampler2D poseP, poseN; uniform highp sampler2D bones; uniform int points, boned; uniform vec2 net; uniform vec4 form; uniform vec3 eyeAt;
        // (near by it is drawn out by less, and not torn: a horse that galloped past us 8 m off had holes in its flank, and one saw its inside; 30 December 2026, 2.4 km. From some 30 m on, for a beast of common size, all of it)
        float off1(){ return boned == 1 ? 1.0 : smoothstep(12.0, 30.0, distance(s0.xyz, eyeAt) / mine.y); }
        vec4 raw(highp sampler2D s, int k){ int i = k * points + gl_VertexID; return texelFetch(s, ivec2(i % ${W}, i / ${W}), 0); }
        vec3 turned(vec4 q, vec3 v){ return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
        vec3 key(highp sampler2D s, int k){ int i = k * points + gl_VertexID; return texelFetch(s, ivec2(i % ${W}, i / ${W}), 0).xyz; }
        // a clip's poses: where they start, how many, and whether they go round
        ivec3 clipOf(int k){ ${TABLE.map((c, k) => `if (k == ${k}) return ivec3(${c.base}, ${c.poses}, ${c.loop ? 1 : 0});`).join(" ")} return ivec3(0, 1, 0); }
        int nth(ivec3 c, int i){ return c.x + (c.z == 1 ? (i + 4 * c.y) % c.y : clamp(i, 0, c.y - 1)); }
        void clipAt(int k, float u, out vec3 v, out vec3 m){ ivec3 c = clipOf(k); u = c.z == 1 ? fract(u) * float(c.y) : clamp(u, 0.0, 1.0) * float(c.y - 1); int i = int(floor(u)); float f = u - float(i);
          vec4 w = vec4(f * (-0.5 + f * (1.0 - 0.5 * f)), 1.0 + f * f * (-2.5 + 1.5 * f), f * (0.5 + f * (2.0 - 1.5 * f)), f * f * (-0.5 + 0.5 * f));
          v = w.x * key(poseP, nth(c, i - 1)) + w.y * key(poseP, nth(c, i)) + w.z * key(poseP, nth(c, i + 1)) + w.w * key(poseP, nth(c, i + 2)); m = mix(key(poseN, nth(c, i)), key(poseN, nth(c, i + 1)), f) * 2.0 - 1.0; }
        float phaseAt(float t){ return s0.w * (0.5 * (1.0 - t) * (2.0 - t)) + s1.w * (t * (2.0 - t)) + s2.w * (0.5 * t * (t - 1.0)); }
        // (their cloak: a net of points under the bones in the same picture, for each of the three moments; between them it is curved)
        void clothed(vec2 g, float side, vec3 at, out vec3 v, out vec3 m){ vec2 c = min(floor(g), net - 2.0), f = g - c; ivec2 top = ivec2(net) - 1; vec3 U = vec3(0.0), V = U; v = U;
          vec4 a = vec4(f.x * (-0.5 + f.x * (1.0 - 0.5 * f.x)), 1.0 + f.x * f.x * (-2.5 + 1.5 * f.x), f.x * (0.5 + f.x * (2.0 - 1.5 * f.x)), f.x * f.x * (-0.5 + 0.5 * f.x)), b = vec4(f.y * (-0.5 + f.y * (1.0 - 0.5 * f.y)), 1.0 + f.y * f.y * (-2.5 + 1.5 * f.y), f.y * (0.5 + f.y * (2.0 - 1.5 * f.y)), f.y * f.y * (-0.5 + 0.5 * f.y)),
            da = vec4(-0.5 + f.x * (2.0 - 1.5 * f.x), f.x * (-5.0 + 4.5 * f.x), 0.5 + f.x * (4.0 - 4.5 * f.x), f.x * (-1.0 + 1.5 * f.x)), db = vec4(-0.5 + f.y * (2.0 - 1.5 * f.y), f.y * (-5.0 + 4.5 * f.y), 0.5 + f.y * (4.0 - 4.5 * f.y), f.y * (-1.0 + 1.5 * f.y));
          for (int j = 0; j < 4; j++) for (int i = 0; i < 4; i++) { ivec2 k = clamp(ivec2(c) + ivec2(i - 1, j - 1), ivec2(0), top); vec3 q = at.x * texelFetch(bones, k + ivec2(0, 3), 0).xyz + at.y * texelFetch(bones, k + ivec2(0, ${3 + ROWS}), 0).xyz + at.z * texelFetch(bones, k + ivec2(0, ${3 + 2 * ROWS}), 0).xyz; v += a[i] * b[j] * q; U += da[i] * b[j] * q; V += a[i] * db[j] * q; }
          vec3 o = cross(V, U); float l = length(o); m = l > 1e-9 ? o * (side / l) : vec3(-side, 0.0, 0.0); v += 0.003 * m; }
        // (somebody on a skeleton: motion/skin.ts. The bones at a moment lie between where they are now, one step ago and two)
        void hung(float t, out vec3 v, out vec3 m){ t = clamp(t, -0.5, 2.6); /* (after a long pause between two pictures "was" lies far back, and the body grew to the size of the land) */ vec3 p = key(poseP, 0), q = key(poseN, 0) * 2.0 - 1.0, at = vec3(0.5 * (1.0 - t) * (2.0 - t), t * (2.0 - t), 0.5 * t * (t - 1.0)); ivec4 b = ivec4(raw(poseN, 1) * 255.0 + 0.5); vec4 much = raw(poseN, 2); if (b.x == 255) { clothed(floor(much.xy * 255.0 + 0.5) / float(b.y), b.z == 1 ? -1.0 : 1.0, at, v, m); return; } much /= dot(much, vec4(1.0)); vec4 X = vec4(0.0), Y = X, Z = X;
          for (int j = 0; j < 4; j++) { if (much[j] <= 0.0) continue; for (int k = 0; k < 3; k++) { float w = much[j] * at[k]; ivec2 c = ivec2(b[j] * 3, boned == 2 ? 3 * gl_InstanceID + k : k); X += w * texelFetch(bones, c, 0); Y += w * texelFetch(bones, c + ivec2(1, 0), 0); Z += w * texelFetch(bones, c + ivec2(2, 0), 0); } }
          v = vec3(dot(X, vec4(p, 1.0)), dot(Y, vec4(p, 1.0)), dot(Z, vec4(p, 1.0))); m = normalize(vec3(dot(X.xyz, q), dot(Y.xyz, q), dot(Z.xyz, q))); }
        void body(float t, out vec3 v, out vec3 m){ if (boned > 0) hung(t, v, m); if (boned == 1) return; float T = windT - t * ${APART.toFixed(3)}; if (boned == 0) clipAt(int(mine.z + 0.5), phaseAt(t), v, m); vec2 b = mix(second.xz, second.yw, 0.5 * t); if (boned == 0 && b.y > 0.0) { vec3 v2, m2; clipAt(int(mine.w + 0.5), b.x, v2, m2); v = mix(v, v2, min(b.y, 1.0)); m = mix(m, m2, min(b.y, 1.0)); }
          m = normalize(m); float s = flow.x, d = flow.y * 6.2832, e = mine.x * 40.0, wild = 0.35 + 0.65 * clamp(length(s0.xyz - s2.xyz) / 0.5, 0.0, 1.0);
          v += wild * s * vec3(0.04 * sin(T * 12.0 - s * 5.0 + d), 0.13 * sin(T * 10.5 - s * 5.0 + d * 0.3 + e) + 0.05 * sin(T * 19.0 - s * 9.0 + d * 2.0), 0.17 * sin(T * 8.5 - s * 4.5 + d * 0.4 + e) + 0.06 * sin(T * 17.0 - s * 9.0 + d * 3.0));
          v.x -= smear * s * s * 0.16 * wild * (0.3 + 1.2 * fract(flow.y * 37.0)); }
        ${PULLED({ front: "form.x", back: "form.y", mid: "form.z", head: "form.w", far: "1.00", wet: [3, 9], slow: [2, 8], share: "(boned == 1 ? 0.42 * (1.0 - 0.75 * smoothstep(1.3, 1.5, rest.y)) * smoothstep(0.03, 0.5, rest.y) : mix(0.41, 1.0, off1()))" /* (somebody who runs is not torn: head and boots keep their shape, the coat and the cloak are drawn out a little) */ })}`,
      pose: `a = key(poseP, 0) + mine.x * 37.0; pulled(was, mine.y, a - mine.x * 37.0, mine.x, flow, p, n); wetK *= off1(); /* (no wetter for it: wet paint tears open, and while a herd came its bodies were hollow, with only their outlines there: the owner, 2026-12-24) */ vFade = vec2(1.0 - fade, 0.0);`,
    });
    (this.mesh = full.mesh), (this.mirror = full.mirror), (this.shade = full.shade), (this.full = { ...full });
  }
  /** What it is drawn with, by the shader that says where each point of it is. */
  private made(o: { decl: string; pose: string }, uniforms: Record<string, THREE.IUniform> = this.u) {
    const g = this.g,
      mesh = flowing(g, {
        ...o,
        lit: dissolving,
        smear: 0.75,
        pulls: true,
        uniforms,
        tint: "vColor.rgb = color * hue * (0.86 + 0.22 * vn3(position * 3.1 + mine.x * 50.0) + 0.1 * vn3(position * 9.0 + mine.x * 50.0));",
      });
    if (mesh.customDepthMaterial) thinning(mesh.customDepthMaterial);
    mesh.visible = false;
    const mirror = mirrored(mesh),
      facing = mesh.userData.facing as THREE.ShaderMaterial,
      [decl, rest] = facing.vertexShader.split("varying vec3 vn; void main()");
    if (!rest) throw new Error("flowing's shaders are put together another way now");
    const shade = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, blending: THREE.NoBlending, uniforms: facing.uniforms, vertexShader: `${decl} varying float z; void main(){ vec3 p, n, a; pose(false, p, n, a); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); z = gl_Position.z * 0.5 + 0.5; }`, fragmentShader: `varying float z; ${GRAIN} gl_FragColor = vec4(z, 0.0, 0.0, 1.0); }` }));
    shade.frustumCulled = false;
    const m = mesh.userData.moves as THREE.ShaderMaterial;
    return { mesh, mirror, shade, pose: decl, has: [mesh.material, mesh.customDepthMaterial, facing, m, mirror.material, mirror.userData.facing, shade.material] };
  }
  private full: { pose: string; has: unknown[] };
  private once?: unknown[];
  /** Its poses are worked out once a picture (posed.ts), or by each who draws it. */
  single(on: boolean) {
    if (on && !this.once) {
      const at = posed.add(this.g, this.full.pose, (this.full.has[2] as THREE.ShaderMaterial).uniforms, () => this.cast?.of.n ?? 0, Object.defineProperty({ value: null as THREE.Texture | null }, "value", { get: () => this.cast?.flow ?? null }));
      this.once = this.made({
        decl: `attribute vec4 s0, mine; attribute vec3 hue; attribute float fade; varying vec2 vFade; uniform highp sampler2D poseP; uniform int points; ${POSED}`,
        pose: `ivec2 o1 = posedOf(points); vec4 c1 = was ? texelFetch(posedQ, o1, 0) : texelFetch(posedP, o1, 0); p = c1.xyz; wetK = c1.w; n = texelFetch(posedN, o1, 0).xyz; a = texelFetch(poseP, ivec2(gl_VertexID % ${W}, gl_VertexID / ${W}), 0).xyz + mine.x * 37.0; vFade = vec2(1.0 - fade, 0.0);`,
      }, { ...this.u, ...posed.uniforms, posedAt: at }).has;
    }
    const [main, depth, facing, moves, mirror, mirrorFacing, shade] = (on ? this.once! : this.full.has) as THREE.Material[];
    (this.mesh.material = main), (this.mesh.customDepthMaterial = depth), Object.assign(this.mesh.userData, { facing, moves });
    (this.mirror.material = mirror), (this.mirror.userData.facing = mirrorFacing), (this.shade.material = shade);
  }
  private upright = false;
  private frame?: THREE.DataTexture;
  /** The bones of all of them, for so many: three rows for each. */
  private rows?: THREE.DataTexture;
  private herd(n: number) {
    if (this.rows?.image.height !== 3 * n) this.rows?.dispose(), (this.rows = new THREE.DataTexture(new Float32Array(WILD * 3 * 3 * n * 4), WILD * 3, 3 * n, THREE.RGBAFormat, THREE.FloatType));
    this.rows.needsUpdate = true;
    return (this.u.bones.value = this.rows), this.rows;
  }
  take(c: Cast) {
    this.cast = c;
    this.upright = c.upright;
    const o = c.of;
    this.g.setAttribute("position", new THREE.BufferAttribute(o.pos, 3));
    this.g.setAttribute("color", new THREE.BufferAttribute(o.col, 3));
    this.g.setAttribute("flow", new THREE.BufferAttribute(o.flow, 2));
    this.g.setIndex(new THREE.BufferAttribute(o.idx, 1));
    (this.u.poseP.value = c.tex[0]), (this.u.poseN.value = c.tex[1]);
    this.u.points.value = o.n;
    const wild = !!o.boned && o.kind.endsWith("+");
    this.u.boned.value = wild ? 2 : o.boned ? 1 : 0;
    if (o.boned && !wild && !this.frame) this.frame = new THREE.DataTexture(new Float32Array(JOINTS * 3 * (3 + 3 * ROWS) * 4), JOINTS * 3, 3 + 3 * ROWS, THREE.RGBAFormat, THREE.FloatType);
    if (o.cloak) { if (o.cloak.rows > ROWS || o.cloak.cols > JOINTS * 3) throw new Error(`a cloak of ${o.cloak.cols} by ${o.cloak.rows} points: there is room for ${JOINTS * 3} by ${ROWS}`); this.u.net.value.set(o.cloak.cols, o.cloak.rows); }
    this.u.bones.value = o.boned && !wild ? this.frame! : NONE;
    this.large = 0;
    for (let i = 0; i < o.pos.length; i += 3) this.large = Math.max(this.large, 1.25 * Math.hypot(o.pos[i], o.pos[i + 1], o.pos[i + 2]));
    this.u.form.value.copy(c.form);
  }
  /** None of them is anywhere near the picture: nothing of them is worked out, nor drawn (posed.ts goes by how many there are). */
  rest() { this.g.instanceCount = 0; this.mesh.visible = this.mirror.visible = false; if (this.pools.length) this.pools = []; }
  /** How far one of such a size reaches from where it stands (m). */
  reach(size: number) { return this.large * size; }
  private M = new THREE.Matrix4();
  private Q = new THREE.Quaternion();
  private X = new THREE.Vector3();
  private Y = new THREE.Vector3();
  private Z = new THREE.Vector3();
  /** How it stands on the land: along its slope, and half over with it to the side. */
  private stand(m: Moment, size: number, height: (x: number, z: number) => number, out: number[]) {
    const l = 0.75 * size,
      up = (height(m.x + m.dx * l, m.z + m.dz * l) - height(m.x - m.dx * l, m.z - m.dz * l)) / (2 * l),
      over = (height(m.x + m.dz * 0.4, m.z - m.dx * 0.4) - height(m.x - m.dz * 0.4, m.z + m.dx * 0.4)) / 0.8;
    // (the scene's z goes south; and somebody who walks uphill leans into it a little)
    this.X.set(m.dx, this.upright ? 0.12 * Math.max(-0.7, Math.min(0.7, up)) : Math.max(-0.7, Math.min(0.7, up)), -m.dz).normalize();
    this.Y.set(this.upright ? 0 : -0.5 * over * m.dz, 1, this.upright ? 0 : -0.5 * over * m.dx);
    this.Z.crossVectors(this.X, this.Y).normalize();
    this.Y.crossVectors(this.Z, this.X);
    // (a bird in the air lies as it flies, whatever the land does under it)
    if (m.tip !== undefined) { const c = Math.cos(m.tip), l = m.lean ?? 0; this.X.set(m.dx * c, Math.sin(m.tip), -m.dz * c); this.Z.set(m.dz, 0, m.dx); this.Y.crossVectors(this.Z, this.X); const y = this.Y.clone(), z = this.Z.clone(); this.Y.copy(y).multiplyScalar(Math.cos(l)).addScaledVector(z, Math.sin(l)); this.Z.copy(z).multiplyScalar(Math.cos(l)).addScaledVector(y, -Math.sin(l)); }
    this.Q.setFromRotationMatrix(this.M.makeBasis(this.X, this.Y, this.Z)).toArray(out);
    return out;
  }
  private qa = [0, 0, 0, 1];
  private qe = [0, 0, 0, 1];
  /** Tell the card where they all are. */
  tell(all: Seen[], now: number, origin: { x: number; z: number }, height: (x: number, z: number) => number) {
    const A = (k: string) => (this.g.getAttribute(k) as THREE.InstancedBufferAttribute).array as Float32Array,
      n = Math.min(MOST, all.length),
      arr = { s0: A("s0"), s1: A("s1"), s2: A("s2"), q0: A("q0"), q2: A("q2"), second: A("second"), hue: A("hue"), mine: A("mine"), fade: A("fade"), pool: A("pool") };
    const lo = [1e9, 1e9, 1e9],
      hi = [-1e9, -1e9, -1e9];
    let k = 0,
      wide = 0;
    const wet = !!this.filmy?.(),
      by = Math.min(0.1, Math.max(0, now - this.then));
    this.then = now;
    if (this.pools.length !== n) this.pools = [];
    for (let i = 0; i < n; i++) {
      const o = all[i];
      if (o.fade >= 1) continue;
      const a = o.at(now),
        b = o.at(now - APART),
        e = o.at(now - 2 * APART),
        // (two clips at most, the same two at all three moments: a moment that was in only one of them has none of the other)
        other = a.to?.[0] ?? (e.clip !== a.clip ? e.clip : e.to?.[0]),
        part = (s: Moment, c: number | undefined): [number, number] | undefined => (s.clip === c ? [s.u, 1 - (s.to && s.to[0] !== c ? s.to[2] : 0)] : s.to?.[0] === c ? [s.to![1], s.to![2]] : undefined),
        of = (s: Moment, c: number) => part(s, c)?.[0] ?? part(a, c)?.[0] ?? part(b, c)?.[0] ?? part(e, c)?.[0] ?? 0,
        loop = (c: number) => TABLE[c].loop,
        w1 = loop(a.clip) ? Math.floor(a.u) : 0,
        w2 = other !== undefined && loop(other) ? Math.floor(of(a, other)) : 0,
        share = (s: Moment) => {
          const m = part(s, a.clip)?.[1] ?? 0,
            q = part(s, other)?.[1] ?? 0;
          return m + q > 0 ? q / (m + q) : 0;
        };
      const flat = a.bones ? () => 0 : height;
      this.stand(a, o.size, flat, this.qa);
      this.stand(e, o.size, flat, this.qe);
      if (a.bones && this.u.boned.value === 2) for (const [j, s] of [a, b, e].entries()) (this.herd(n).image.data as unknown as Float32Array).set(s.bones!, (k * 3 + j) * WILD * 12);
      else if (a.bones && this.frame) { [a, b, e].forEach((s, j) => { const F = this.frame!.image.data as unknown as Float32Array, n = this.cast?.of.cloak; F.set(s.bones!, j * JOINTS * 12); if (n && s.cloth) for (let r = 0, q = 0; r < n.rows; r++) for (let c = 0, k = ((3 + j * ROWS + r) * JOINTS * 3) * 4; c < n.cols; c++, k += 4) (F[k] = s.cloth[q++]), (F[k + 1] = s.cloth[q++]), (F[k + 2] = s.cloth[q++]); }); this.frame.needsUpdate = true; }
      const same = this.qa.reduce((s, v, j) => s + v * this.qe[j], 0) < 0 ? -1 : 1;
      for (const [to, s] of [[arr.s0, a], [arr.s1, b], [arr.s2, e]] as const) (to[k * 4] = s.x - origin.x), (to[k * 4 + 1] = s.y ?? height(s.x, s.z)), (to[k * 4 + 2] = origin.z - s.z), (to[k * 4 + 3] = of(s, a.clip) - w1);
      for (let j = 0; j < 4; j++) (arr.q0[k * 4 + j] = this.qa[j]), (arr.q2[k * 4 + j] = this.qe[j] * same);
      arr.second.set(other === undefined ? [0, 0, 0, 0] : [of(a, other) - w2, of(e, other) - w2, share(a), share(e)], k * 4);
      const h = 0.9 + 0.2 * ((o.who * 7.31) % 1);
      arr.hue.set([h, h * (0.97 + 0.05 * ((o.who * 3.7) % 1)), h * (0.95 + 0.07 * ((o.who * 5.3) % 1))], k * 3);
      arr.mine.set([o.who, o.size, a.clip, other ?? 0], k * 4);
      arr.fade[k] = o.fade;
      const at = wet ? this.pool?.(a.x, a.z) : undefined,
        w = (this.pools[i] ??= { level: at ?? 0, share: at === undefined ? 0 : 1 });
      if (at !== undefined && w.share <= 0) w.level = at;
      w.share = Math.min(1, Math.max(0, w.share + (at !== undefined && Math.abs(at - w.level) < 0.02 ? by : -by)));
      (arr.pool[k * 2] = w.level), (arr.pool[k * 2 + 1] = w.share);
      wide = Math.max(wide, o.size);
      for (let j = 0; j < 3; j++) (lo[j] = Math.min(lo[j], arr.s0[k * 4 + j])), (hi[j] = Math.max(hi[j], arr.s0[k * 4 + j]));
      k++;
    }
    this.g.instanceCount = k;
    if (k) this.ball.center.set((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2), (this.ball.radius = Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2 + this.large * wide);
    this.mesh.visible = k > 0;
    this.mirror.visible = k > 0 && !!this.filmy?.();
    if (k)
      for (const [name, c] of Object.entries(PER)) {
        const x = this.g.getAttribute(name) as THREE.InstancedBufferAttribute;
        x.clearUpdateRanges();
        x.addUpdateRange(0, k * c);
        x.needsUpdate = true;
      }
  }
}

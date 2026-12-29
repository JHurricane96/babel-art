// Animals near enough to look at, moving on the graphics card. A beast has clips (a stride that goes round, a leap that is
// done once), each a row of poses with the same points; every one of a herd says which moment of which clip it is in, and
// may be on its way from one clip into another. Two are built here from their bones: a long-horned antelope and a big
// striped cat. Any model whose points keep their number can be one (a bird, by its wingbeat). No faces.
import * as THREE from "three";
import { Mesh, along, clamp, cross, hex, lerp, mix, norm, rng, smooth, sub, tone, type V3 } from "../models/mesh";
import { loft, setFine, type Ring } from "../models/creature";
import type { MeshData } from "../models/types";
import { APART, PULLED, flowing, type Live } from "./flow";
import { lin } from "./stage";

const deg = Math.PI / 180,
  TAU = Math.PI * 2;

// ---- The herd on the card.
export interface Clip {
  poses: number;
  /** Goes round and round (a stride), or is done once (a leap). */
  loop: boolean;
}
export interface Now {
  /** Where its origin is (the ground under it), which way it goes, and which way its back is. */
  p: V3;
  go: V3;
  up?: V3;
  /** Which clip, and how far through it (a loop: any number; once: 0 to 1). */
  clip: number;
  u: number;
  /** On its way into another clip: that clip, how far through, and how much of it there is (0 to 1). */
  to?: [number, number, number];
  /** Not there. */
  gone?: boolean;
  /** Breaking up into bristle marks (0 whole, 1 all gone). */
  fade?: number;
}
/** Points, normals and colours of all of a pose; `flow`: how far each point is along something that streams (a tail, hair;
 * metres), and a number of its own. */
export interface Shape {
  p: number[];
  n: number[];
  c: number[];
  i: number[];
  flow: number[];
}
export const shape = (parts: MeshData[], flows?: (number[] | undefined)[]): Shape => {
  const o: Shape = { p: [], n: [], c: [], i: [], flow: [] };
  parts.forEach((d, k) => {
    const at = o.p.length / 3,
      nv = d.positions.length / 3;
    for (const v of d.positions) o.p.push(v);
    for (const v of d.normals!) o.n.push(v);
    for (const v of d.colors) o.c.push(v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    for (const v of d.indices ?? Array.from({ length: nv }, (_, i) => i)) o.i.push(at + v);
    const f = flows?.[k];
    for (let i = 0; i < nv * 2; i++) o.flow.push(f?.[i] ?? 0);
  });
  return o;
};
export function beasts(o: { clips: Clip[]; make: (clip: number, u: number) => Shape; tints: string[]; sizes?: number[]; at: (i: number, t: number) => Now; smear?: number; /** It casts none (high birds). */ shadow?: boolean; /** Small and close to the ground: no dark in its corners. */ open?: boolean; /** How much of the pull it takes (1): less for small stiff things. */ pull?: number; /** From what speed on it leaves a trail, and at what speed a full one (m/s). Without it, always a full one. */ wet?: [number, number]; /** From what speed on it is pulled at all, and when fully (m/s); and how quick what it does by itself must be to be drawn out (flow.ts, `PULLED`). */ slow?: [number, number]; acts?: [number, number]; /** Its nose, its rump and the height of its middle, where its head begins (m), for pulling it out of shape. */ front?: number; rear?: number; middle?: number; head?: number; /** It is thin, and lets light through (wings): lit the same on both sides. */ thin?: boolean; /** How far its hair and tail swing (1). */ swing?: number; /** Made of light: how bright. Its colour is then `tint`'s alone. */ glow?: number; /** GLSL that changes vColor.rgb; it has \`position\` (in the first pose) and \`who\` (0 to 1). */ tint?: string }): Live {
  const n = o.tints.length,
    R = rng(77),
    who = o.tints.map(() => R()),
    all = o.clips.flatMap((c, k) => Array.from({ length: c.poses }, (_, i): [number, number] => [k, i / (c.loop ? c.poses : c.poses - 1)])),
    first = o.make(...all[0]),
    base = o.clips.map((_, k) => o.clips.slice(0, k).reduce((s, c) => s + c.poses, 0)),
    nv = first.p.length / 3,
    W = 2048,
    H = Math.ceil((nv * all.length) / W),
    drawn = { p: new Float32Array(W * H * 4), n: new Float32Array(W * H * 4) };
  // (each pose is put away as it is made: a long act has hundreds, and all of them at once would fill the memory)
  all.forEach((q, k) => {
    const m = k ? o.make(...q) : first;
    if (m.p.length !== nv * 3) throw new Error("a beast's poses must have the same points");
    for (let i = 0; i < nv; i++) for (let j = 0; j < 3; j++) (drawn.p[(k * nv + i) * 4 + j] = m.p[i * 3 + j]), (drawn.n[(k * nv + i) * 4 + j] = m.n[i * 3 + j]);
  });
  const tex = (what: "p" | "n") => {
      const d = drawn[what];
      const t = new THREE.DataTexture(d, W, H, THREE.RGBAFormat, THREE.FloatType);
      t.needsUpdate = true;
      return t;
    },
    g = new THREE.InstancedBufferGeometry(),
    per = { s0: 4, s1: 4, s2: 4, q0: 4, q2: 4, second: 4, hue: 3, mine: 4, fade: 1 };
  g.setAttribute("position", new THREE.Float32BufferAttribute(first.p, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(first.c, 3));
  g.setAttribute("flow", new THREE.Float32BufferAttribute(first.flow, 2));
  g.setIndex(first.i);
  for (const [k, c] of Object.entries(per)) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(n * c), c).setUsage(THREE.DynamicDrawUsage));
  const mesh = flowing(g, {
    smear: o.smear ?? 0.75,
    glow: o.glow,
    shadow: !o.glow && o.shadow !== false,
    open: o.open,
    pulls: !o.thin, // (a wing would be torn to scraps)
    leafy: o.thin ? "0.85" : undefined,
    uniforms: { poseP: { value: tex("p") }, poseN: { value: tex("n") } },
    decl: `attribute vec4 s0, s1, s2, q0, q2, second, mine; attribute vec3 hue; attribute vec2 flow; attribute float fade; uniform highp sampler2D poseP, poseN;
      vec3 turned(vec4 q, vec3 v){ return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
      vec3 key(highp sampler2D s, int k){ int i = k * ${nv} + gl_VertexID; return texelFetch(s, ivec2(i % ${W}, i / ${W}), 0).xyz; }
      // a clip's poses: where they start, how many, and whether they go round
      ivec3 clipOf(int k){ ${o.clips.map((c, k) => `if (k == ${k}) return ivec3(${base[k]}, ${c.poses}, ${c.loop ? 1 : 0});`).join(" ")} return ivec3(0, 1, 0); }
      int nth(ivec3 c, int i){ return c.x + (c.z == 1 ? (i + 4 * c.y) % c.y : clamp(i, 0, c.y - 1)); }
      void clipAt(int k, float u, out vec3 v, out vec3 m){ ivec3 c = clipOf(k); u = c.z == 1 ? fract(u) * float(c.y) : clamp(u, 0.0, 1.0) * float(c.y - 1); int i = int(floor(u)); float f = u - float(i);
        vec4 w = vec4(f * (-0.5 + f * (1.0 - 0.5 * f)), 1.0 + f * f * (-2.5 + 1.5 * f), f * (0.5 + f * (2.0 - 1.5 * f)), f * f * (-0.5 + 0.5 * f));
        v = w.x * key(poseP, nth(c, i - 1)) + w.y * key(poseP, nth(c, i)) + w.z * key(poseP, nth(c, i + 1)) + w.w * key(poseP, nth(c, i + 2)); m = mix(key(poseN, nth(c, i)), key(poseN, nth(c, i + 1)), f); }
      // (second: how far through the clip it is going into, now and two steps ago, and how much of it there is then)
      float phaseAt(float t){ return s0.w * (0.5 * (1.0 - t) * (2.0 - t)) + s1.w * (t * (2.0 - t)) + s2.w * (0.5 * t * (t - 1.0)); }
      void body(float t, out vec3 v, out vec3 m){ float T = windT - t * ${APART.toFixed(3)}; clipAt(int(mine.z + 0.5), phaseAt(t), v, m); vec2 b = mix(second.xz, second.yw, 0.5 * t); if (b.y > 0.0) { vec3 v2, m2; clipAt(int(mine.w + 0.5), b.x, v2, m2); v = mix(v, v2, min(b.y, 1.0)); m = mix(m, m2, min(b.y, 1.0)); }
      m = normalize(m);
      float s = flow.x, d = flow.y * 6.2832, e = mine.x * 40.0;
      v += ${(o.swing ?? 1).toFixed(2)} * s * vec3(0.04 * sin(T * 12.0 - s * 5.0 + d), 0.13 * sin(T * 10.5 - s * 5.0 + d * 0.3 + e) + 0.05 * sin(T * 19.0 - s * 9.0 + d * 2.0), 0.17 * sin(T * 8.5 - s * 4.5 + d * 0.4 + e) + 0.06 * sin(T * 17.0 - s * 9.0 + d * 3.0));
      v.x -= smear * s * s * 0.16 * (0.3 + 1.2 * fract(flow.y * 37.0)); }
      ${PULLED({ front: o.front ?? 0.9, back: o.rear ?? -0.85, mid: o.middle ?? 1.0, head: o.head ?? 0.86, far: o.wet || o.pull !== undefined ? (o.pull ?? 1).toFixed(2) : "0.8 + 0.35 * sin(6.2832 * phaseAt(t) - 1.2)", wet: o.wet, slow: o.slow, acts: o.acts })}`,
    pose: `a = key(poseP, 0) + mine.x * 37.0; pulled(was, mine.y, a - mine.x * 37.0, mine.x, flow, p, n); wetK = max(wetK, 1.5 * fade);`,
    tint: o.glow ? `{ vec3 P, M, A; pose(false, P, M, A); float who = mine.x, rim = clamp(1.0 - abs(dot(normalize(M), normalize(cameraPosition - P))), 0.0, 1.0); /* (a hair under 0 by rounding, and pow makes it a white spot) */ ${o.tint ?? "vColor.rgb = hue;"} }` : `vColor.rgb = color * hue * (0.86 + 0.22 * vn3(position * 3.1 + mine.x * 50.0) + 0.1 * vn3(position * 9.0 + mine.x * 50.0)); { float who = mine.x; ${o.tint ?? ""} }`,
  });
  mesh.userData.herd = { ...o, drawn: drawn.p, points: nv, base }; // (for smooth.ts, which looks for snaps)
  const M = new THREE.Matrix4(),
    Q = new THREE.Quaternion(),
    [X, Y, Z] = [0, 1, 2].map(() => new THREE.Vector3()),
    set = (s: Now) => {
      X.set(...s.go).normalize();
      Y.set(...(s.up ?? [0, 1, 0]));
      Z.crossVectors(X, Y).normalize();
      Y.crossVectors(Z, X);
      return Q.setFromRotationMatrix(M.makeBasis(X, Y, Z)).toArray();
    },
    A = (k: string) => g.getAttribute(k) as THREE.InstancedBufferAttribute,
    hues = o.tints.map((c) => lin(c).toArray());
  return {
    meshes: [mesh],
    tick(t) {
      let k = 0;
      for (let i = 0; i < n; i++) {
        const a = o.at(i, t);
        if (a.gone) continue;
        const [b, e] = [1, 2].map((j) => o.at(i, t - j * APART)).map((s) => (s.gone ? a : s)),
          // (two clips at most, the same two at all three moments: a moment that was in only one of them has none of the other)
          other = a.to?.[0] ?? (e.clip !== a.clip ? e.clip : e.to?.[0]),
          part = (s: Now, c: number | undefined): [number, number] | undefined => (s.clip === c ? [s.u, 1 - (s.to && s.to[0] !== c ? s.to[2] : 0)] : s.to?.[0] === c ? [s.to![1], s.to![2]] : undefined),
          of = (s: Now, c: number) => part(s, c)?.[0] ?? part(a, c)?.[0] ?? part(b, c)?.[0] ?? part(e, c)?.[0] ?? 0,
          whole = o.clips[a.clip].loop ? Math.floor(a.u) : 0, whole2 = other !== undefined && o.clips[other].loop ? Math.floor(of(a, other)) : 0, phase = (s: Now) => of(s, a.clip) - whole, second = (s: Now) => of(s, other!) - whole2, share = (s: Now) => { const m = part(s, a.clip)?.[1] ?? 0, k = part(s, other)?.[1] ?? 0; return m + k > 0 ? k / (m + k) : 0; }, qa = set(a), qe = set(e), same = qa[0] * qe[0] + qa[1] * qe[1] + qa[2] * qe[2] + qa[3] * qe[3] < 0 ? -1 : 1;
        const put = (name: string, v: number[]) => (A(name).array as Float32Array).set(v, k * v.length);
        put("s0", [...a.p, phase(a)]);
        put("s1", [...b.p, phase(b)]);
        put("s2", [...e.p, phase(e)]);
        put("q0", qa);
        put("q2", qe.map((v) => v * same));
        put("second", other === undefined ? [0, 0, 0, 0] : [second(a), second(e), share(a), share(e)]);
        put("fade", [a.fade ?? 0]);
        put("hue", hues[i]);
        put("mine", [who[i], o.sizes?.[i] ?? 1, a.clip, other ?? 0]);
        k++;
      }
      g.instanceCount = k;
      mesh.visible = k > 0;
      for (const name of Object.keys(per)) A(name).needsUpdate = true;
    },
  };
}

// ---- Bones.
/** A curve through values at given places; round and round, or held at its ends. */
export const curve = (at: number[], v: number[], loop: boolean) => (p0: number) => {
  const n = at.length,
    p = loop ? ((p0 % 1) + 1) % 1 : clamp(p0, at[0], at[n - 1]),
    k = (i: number): [number, number] => (loop ? [at[((i % n) + n) % n] + Math.floor(i / n), v[((i % n) + n) % n]] : [at[clamp(i, 0, n - 1)] + (i < 0 ? -0.2 : i >= n ? 0.2 : 0), v[clamp(i, 0, n - 1)]]);
  let i = 0;
  while (i < n - (loop ? 0 : 2) && k(i + 1)[0] <= p) i++;
  if (k(i)[0] > p) i--;
  const [a, b, c, d] = [k(i - 1), k(i), k(i + 1), k(i + 2)],
    h = c[0] - b[0],
    t = (p - b[0]) / h,
    m0 = ((c[1] - a[1]) / (c[0] - a[0])) * h,
    m1 = ((d[1] - b[1]) / (d[0] - b[0])) * h;
  return b[1] * (1 + 2 * t) * (1 - t) ** 2 + m0 * t * (1 - t) ** 2 + c[1] * t * t * (3 - 2 * t) + m1 * t * t * (t - 1);
};
/** How a beast holds itself. Degrees; a leg's bones, from the top down, lean forward of hanging straight. */
export interface Pose {
  /** Nose up, and metres its middle is lifted. */
  pitch: number;
  rise: number;
  /** Its back: rounded up (gathered) or hollowed (stretched out). */
  arch: number;
  /** Near and far hind leg, near and far fore leg. */
  legs: [number[], number[], number[], number[]];
  /** Its ears: laid back (0) to up (1); its tail: streaming behind it (0) to up over its back (1). For those that have such. */
  ears?: number;
  curl?: number;
  /** How far to its side each foot is set from under its joint (m; + is the beast's own right). */
  aside?: number[];
  /** Its neck raised from how it is carried, its head from its neck, its tail from level. */
  neck: number;
  head: number;
  tail: number;
}
export interface Build {
  /** Height of its back's middle line; where hips and shoulders are along it. */
  back: number;
  hip: number;
  shoulder: number;
  /** x, off the middle line, half width, half height, colour. */
  trunk: [number, number, number, number, V3?][];
  coat: V3;
  belly: V3;
  legs: V3;
  /** Lengths and widths of the bones, and how wide apart its legs are. */
  hind: { len: number[]; at: [number, number]; z: number; r: [number, number][]; muscle: [number, number] };
  fore: { len: number[]; at: [number, number]; z: number; r: [number, number][]; muscle: [number, number] };
  neck: { from: V3; to: V3; r: [number, number, V3?][] };
  /** Along the head, up, half width, half height, colour. */
  head: [number, number, number, number, V3?][];
  tilt: number;
  more?: (k: { solid: Mesh; hair: Mesh; lock: Lock; H: (f: number, up: number, z?: number) => V3; N: (t: number, up: number, z?: number) => V3; B: (x: number, y: number, z?: number) => V3; pose: Pose; R: () => number; flow: number[]; sides: number }) => void;
}
/** How much of the trunk's lean each bone of a leg takes. */
export const SWUNG = [1, 0.8, 0.5, 0.3];
export type Lock = (p: (s: number) => V3, wide: number, face: V3, swing: number, c: V3) => void;

/** Where a place on its trunk is in a pose (`B`), and how far its back leans there (radians). */
export function bones(b: Build, pose: Pick<Pose, "pitch" | "arch" | "rise">) {
  const bend = pose.arch * deg,
    mid = (b.hip + b.shoulder) / 2,
    half = (b.shoulder - b.hip) / 2,
    cp = Math.cos(pose.pitch * deg),
    sp = Math.sin(pose.pitch * deg),
    /** How far the back leans at a place along it (radians). */
    lean = (x: number) => -bend * clamp((x - mid) / half, -1.25, 1.25),
    turn = (x: number, y: number, z: number): V3 => [x * cp - (y - b.back) * sp, b.back + x * sp + (y - b.back) * cp + pose.rise, z],
    B = (x: number, y: number, z = 0): V3 => {
      const u = clamp((x - mid) / half, -1.25, 1.25),
        over = x - mid - u * half,
        a = lean(x),
        // the middle line, bowed; then off it at right angles
        lx = mid + half * u * (1 - (bend * bend * u * u) / 6) + over * Math.cos(a),
        ly = b.back - (half * bend * u * u) / 2 + (half * bend) / 4 + over * Math.sin(a),
        up = y - b.back;
      return turn(lx - Math.sin(a) * up, ly + Math.cos(a) * up, z);
    };
  return { B, lean };
}

export function beast(b: Build, pose: Pose, detail: number): Shape {
  const m = new Mesh("solid", true),
    sides = [6, 9, 13][detail],
    R = rng(5);
  setFine(detail);
  const { B, lean } = bones(b, pose),
    skin = (_i: number, a: number, own: V3): V3 => mix(own, b.belly, 0.85 * smooth(0.58, 0.68, a) * smooth(0.92, 0.82, a)),
    plain = (_i: number, _a: number, own: V3) => own;
  loft(m, b.trunk.map(([x, y, w, h, col]) => ({ c: B(x, b.back + y), w, h, col })), sides, [0, 1, 0], skin, b.coat);
  // ---- The neck, and the head on it.
  const root = B(...b.neck.from),
    lie = Math.atan2(b.neck.to[1] - b.neck.from[1], b.neck.to[0] - b.neck.from[0]) + pose.neck * deg + 0.55 * (pose.pitch * deg + lean(b.neck.from[0])),
    long = Math.hypot(b.neck.to[0] - b.neck.from[0], b.neck.to[1] - b.neck.from[1]),
    first = pose.pitch * deg + lean(b.neck.from[0]) + 0.35,
    N = (t: number, up: number, z = 0): V3 => {
      // it leaves the chest forward and bends to where it is carried
      const a = lerp(lerp(first, lie, 0.5), lie, t),
        s = t * long;
      return [root[0] + Math.cos(a) * s - Math.sin(a) * up, root[1] + Math.sin(a) * s + Math.cos(a) * up, z];
    },
    nl = b.neck.r.length - 1;
  loft(m, b.neck.r.map(([w, h, col], i) => ({ c: N((i / nl) * 1.12 - 0.12, 0), w, h, col })), sides, norm([-Math.sin(lie), Math.cos(lie), 0]), skin, b.coat);
  const top = N(1, 0),
    ha = b.tilt * deg + pose.head * deg + 0.6 * (lie - Math.atan2(b.neck.to[1] - b.neck.from[1], b.neck.to[0] - b.neck.from[0])),
    H = (f: number, up: number, z = 0): V3 => [top[0] + Math.cos(ha) * f - Math.sin(ha) * up, top[1] + Math.sin(ha) * f + Math.cos(ha) * up, z];
  loft(m, b.head.map(([f, u, w, h, col]) => ({ c: H(f, u), w, h, col })), Math.max(6, sides - 2), [-Math.sin(ha), Math.cos(ha), 0], plain, b.coat);
  // ---- The legs.
  const down = (a: number): V3 => [Math.sin(a), -Math.cos(a), 0];
  for (const [k, side] of [[0, 1], [1, -1], [2, 1], [3, -1]] as const) {
    const L = k < 2 ? b.hind : b.fore,
      z = L.z * side,
      swing = pose.pitch * deg + lean(L.at[0]),
      j: V3[] = [B(L.at[0], L.at[1], z)];
    L.len.forEach((l, i) => j.push(along(j[i], down(pose.legs[k][i] * deg + swing * SWUNG[i]), l)));
    if (pose.aside) j.forEach((q, i) => (q[2] += (pose.aside![k] * i) / 4));
    const out = (p: V3, d: number): V3 => [p[0], p[1], p[2] + d * side],
      rings: Ring[] = [
        { c: B(L.at[0] - 0.01, L.at[1] + 0.2, z * 0.6), w: L.muscle[0] * 0.5, h: L.muscle[1] * 0.45 },
        { c: B(L.at[0], L.at[1] + 0.08, z * 0.9), w: L.muscle[0], h: L.muscle[1] * 0.9 },
        { c: out(mix(j[0], j[1], 0.4), 0.012), w: L.muscle[0] * 0.98, h: L.muscle[1] },
      ];
    for (let i = 1; i < j.length; i++) {
      const [w, h] = L.r[i - 1],
        c = i < 2 ? undefined : b.legs;
      rings.push({ c: j[i], w, h, col: c });
      if (i < j.length - 1) {
        const [w2, h2] = L.r[i];
        rings.push({ c: mix(j[i], j[i + 1], 0.42), w: lerp(w, w2, 0.5) * 0.92, h: lerp(h, h2, 0.5) * 0.95, col: i < 2 ? mix(b.coat, b.legs, 0.5) : b.legs });
      }
    }
    // (rounded off at the toe; its width is across the beast whichever way the bone points)
    const last = rings[rings.length - 1], toe = norm(sub(j[4], j[3]));
    rings.push({ ...last, c: along(j[4], toe, last.h * 0.55), w: last.w * 0.8, h: last.h * 0.7 }, { ...last, c: along(j[4], toe, last.h * 0.8), w: last.w * 0.3, h: last.h * 0.25 });
    loft(m, rings.map((r) => ({ ...r, w: r.h, h: r.w })), Math.max(5, sides - 3), [0, 0, 1], plain, b.coat);
  }
  const hair = new Mesh("solid", true),
    flow: number[] = [],
    solidFlow = new Array((m.pos.length / 3) * 2).fill(0) as number[],
    seg = [3, 5, 8][detail],
    lock: Lock = (p, wide, face, swing, c) => {
      const row: [number, number][] = [],
        id = R();
      for (let i = 0; i <= seg; i++) {
        const s = i / seg,
          q = p(s),
          t = norm(sub(p(s + 0.02), p(s - 0.02))),
          e = norm(cross(t, face)),
          wd = wide * (0.7 + 0.9 * s * (1 - s)) * (1 - smooth(0.55, 1, s) * 0.93),
          n = norm(along(face, [0, 1, 0], 0.5)),
          col = tone(c, 0.82 + 0.36 * s);
        row.push([hair.v(along(q, e, wd), col, norm(along(n, e, 0.5)), 0, 1), hair.v(along(q, e, -wd), col, norm(along(n, e, -0.5)), 0, 1)]);
        flow.push(s * swing, id, s * swing, id);
      }
      for (let i = 0; i < seg; i++) hair.quad(row[i][0], row[i][1], row[i + 1][1], row[i + 1][0]);
    };
  const solid = new Mesh("solid", true);
  const more: number[] = [];
  b.more?.({ solid, hair, lock, H, N, B, pose, R, flow: more, sides });
  while (more.length < (solid.pos.length / 3) * 2) more.push(0, 0);
  return shape([m.done(), solid.done(), hair.done()], [solidFlow, more, flow]);
}

// ---- A long-horned antelope, 1.25 m at the shoulder: pale, russet at the neck, horns swept back over it.
const PALE = hex("#cbbfa9"), RUSSET = hex("#6c5048"), CHALK = hex("#f2eee4"), UMBER = hex("#43342e"), HORN = hex("#3b332f");
export const ORYX: Build = {
  back: 1.0, hip: -0.52, shoulder: 0.4,
  trunk: [
    [-0.76, 0.08, 0.03, 0.05], [-0.72, 0.07, 0.1, 0.12], [-0.6, 0.045, 0.155, 0.18], [-0.42, 0.035, 0.16, 0.18], [-0.18, 0.01, 0.17, 0.19],
    [0.08, -0.025, 0.18, 0.24], [0.28, -0.01, 0.165, 0.27], [0.42, 0.02, 0.14, 0.25, mix(PALE, RUSSET, 0.55)], [0.54, 0.04, 0.105, 0.18, RUSSET], [0.61, 0.05, 0.04, 0.07, RUSSET],
  ],
  coat: PALE, belly: CHALK, legs: mix(PALE, UMBER, 0.28),
  hind: { len: [0.31, 0.35, 0.32, 0.15], at: [-0.47, 0.98], z: 0.115, r: [[0.075, 0.125], [0.036, 0.055], [0.03, 0.038], [0.04, 0.05]], muscle: [0.088, 0.165] },
  fore: { len: [0.24, 0.33, 0.26, 0.14], at: [0.42, 0.98], z: 0.1, r: [[0.062, 0.095], [0.036, 0.044], [0.03, 0.036], [0.038, 0.048]], muscle: [0.068, 0.125] },
  neck: { from: [0.38, 1.1, 0], to: [0.86, 1.6, 0], r: [[0.1, 0.19, mix(PALE, RUSSET, 0.75)], [0.105, 0.19, RUSSET], [0.085, 0.145, RUSSET], [0.066, 0.108, RUSSET], [0.055, 0.086, mix(RUSSET, PALE, 0.35)]] },
  head: [[-0.07, 0, 0.04, 0.055], [0, 0.005, 0.062, 0.08], [0.1, -0.012, 0.062, 0.082, mix(CHALK, UMBER, 0.3)], [0.22, -0.016, 0.048, 0.06, mix(CHALK, UMBER, 0.65)], [0.33, -0.016, 0.038, 0.045, CHALK], [0.41, -0.02, 0.033, 0.037, CHALK], [0.44, -0.022, 0.013, 0.017, UMBER]],
  tilt: -34,
  more({ solid, lock, H, N, B, pose, R, flow, sides }) {
    for (const z of [1, -1]) {
      const n0 = solid.pos.length / 3;
      while (flow.length < n0 * 2) flow.push(0, 0);
      // the horns: up from the brow, and back in one long curve
      const pts = Array.from({ length: 9 }, (_, i) => i / 8).map((s): Ring => ({ c: H(0.03 - 0.62 * s - 0.5 * s * s, 0.07 + 0.66 * s - 0.12 * s * s - 0.28 * s ** 3, z * (0.03 + 0.14 * s ** 1.4)), w: lerp(0.03, 0.006, s), h: lerp(0.036, 0.007, s) }));
      loft(solid, pts, Math.max(5, sides - 5), [0, 0, 1], (i, _a, own) => tone(own, i % 2 ? 1.25 : 0.9), HORN);
      const root = H(0.03, 0.07);
      for (let i = n0; i < solid.pos.length / 3; i++) flow.push(0, -clamp(Math.hypot(solid.pos[i * 3] - root[0], solid.pos[i * 3 + 1] - root[1]) / 1.1, 0.01, 1));
      const a = H(-0.03, 0.055, 0.055 * z), e = H(-0.13, 0.1, 0.2 * z);
      loft(solid, [{ c: a, w: 0.018, h: 0.026 }, { c: mix(a, e, 0.5), w: 0.026, h: 0.04 }, { c: e, w: 0.004, h: 0.005, col: UMBER }], 6, [0, 1, 0], (_i, _a, own) => own, PALE);
    }
    const a = (pose.tail - 12) * deg;
    for (let i = 0; i < 16; i++) {
      const L = 0.62 * (0.75 + 0.4 * R()), out = (R() - 0.5) * 0.22, z = (R() - 0.5) * 0.03, late = i < 5 ? 0 : 0.42, W = 0.016 + 0.022 * R();
      lock((s0) => { const s = late + s0 * (1 - late); return along(B(-0.74, 1.12, z), [-Math.cos(a), Math.sin(a), 0], L * s, [0, -1, 0], L * 0.42 * s * s, [0, 0, 1], L * out * s); }, W, norm([0.2, 0.5 * (R() - 0.5), i % 2 ? 1 : -1]), L * 0.8, i < 5 ? PALE : UMBER);
    }
    // a short mane, and the fringe under its throat
    for (let i = 0; i < 26; i++) {
      const t = 0.1 + 0.85 * R(), under = i % 3 === 0, L = under ? 0.2 : 0.13 + 0.1 * R(), out = (R() - 0.5) * 0.4;
      lock((s) => along(N(t, under ? -0.14 + 0.05 * t : 0.15 - 0.06 * t, (R() - 0.5) * 0), [-1, 0, 0], L * s * (under ? 0.8 : 0.7), [0, 1, 0], L * (under ? -0.8 * s : 0.75 * s - 0.5 * s * s), [0, 0, 1], L * out * s), 0.02, norm([0.1, 0.1, i % 2 ? 1 : -1]), L * 0.6, under ? mix(RUSSET, CHALK, 0.25) : tone(RUSSET, 0.65));
    }
  },
};

// ---- A stag: the antelope's frame, deeper in the neck, with a mane under it and wide antlers that branch.
const STAG: Build = {
  ...ORYX,
  neck: { ...ORYX.neck, r: ORYX.neck.r.map(([w, h, c]) => [w * 1.12, h * 1.18, c]) },
  more({ solid, lock, H, N, B, pose, R, flow, sides }) {
    const twig = (a: V3, b: V3, c: V3, r: number, s0: number, s1: number) => {
      const n0 = solid.pos.length / 3;
      while (flow.length < n0 * 2) flow.push(0, 0);
      loft(solid, [{ c: a, w: r, h: r }, { c: b, w: r * 0.8, h: r * 0.8 }, { c: c, w: r * 0.2, h: r * 0.2 }], Math.max(4, sides - 7), [0, 0, 1], (_i, _a, own) => own, HORN);
      for (let i = n0; i < solid.pos.length / 3; i++) flow.push(0, -lerp(s0, s1, 0.5));
    };
    for (const z of [1, -1]) {
      const at = (s: number): V3 => H(-0.02 - 1.0 * s + 0.62 * s * s, 0.08 + 1.0 * s, z * (0.05 + 0.52 * Math.sin(s * 1.9) * 0.9)), n0 = solid.pos.length / 3;
      while (flow.length < n0 * 2) flow.push(0, 0);
      loft(solid, Array.from({ length: 8 }, (_, i): Ring => ({ c: at(i / 7), w: lerp(0.036, 0.008, i / 7), h: lerp(0.036, 0.008, i / 7) })), Math.max(5, sides - 6), [0, 0, 1], (_i, _a, own) => own, HORN);
      for (let i = n0; i < solid.pos.length / 3; i++) flow.push(0, -0.45);
      for (const [s, L, up] of [[0.1, 0.3, 0.25], [0.3, 0.34, 0.45], [0.52, 0.36, 0.7], [0.72, 0.32, 0.95], [0.88, 0.22, 1.3]] as const) {
        const a = at(s), f = sub(H(1, 0), H(0, 0)), u = sub(H(0, 1), H(0, 0)), d = norm(add3(f, u, up, z * 0.25));
        twig(a, along(a, d, L * 0.55, u, L * 0.1), along(a, d, L, u, L * 0.34), 0.021, s, s);
      }
      const e = H(-0.03, 0.055, 0.055 * z), t = H(-0.12, 0.09, 0.2 * z);
      loft(solid, [{ c: e, w: 0.018, h: 0.026 }, { c: mix(e, t, 0.5), w: 0.026, h: 0.04 }, { c: t, w: 0.004, h: 0.005 }], 6, [0, 1, 0], (_i, _a, own) => own, PALE);
    }
    // hair that streams: a short tail, a crest, and the mane under its throat
    const a = (pose.tail - 6) * deg;
    for (let i = 0; i < 12; i++) { const L = 0.5 * (0.7 + 0.5 * R()), z = (R() - 0.5) * 0.03, out = (R() - 0.5) * 0.3; lock((s) => along(B(-0.74, 1.12, z), [-Math.cos(a), Math.sin(a), 0], L * s, [0, -1, 0], L * 0.2 * s * s, [0, 0, 1], L * out * s), 0.03, norm([0.2, 0.3, i % 2 ? 1 : -1]), L, PALE); }
    for (let i = 0; i < 44; i++) { const t = 0.05 + 0.85 * R(), under = i % 2 === 0, L = under ? 0.42 : 0.26, out = (R() - 0.5) * 0.4; lock((s) => along(N(t, under ? -0.15 + 0.05 * t : 0.16 - 0.06 * t), [-1, 0, 0], L * s * 0.9, [0, 1, 0], L * (under ? -0.5 * s : 0.5 * s - 0.4 * s * s), [0, 0, 1], L * out * s), 0.03, norm([0.1, 0.1, i % 4 < 2 ? 1 : -1]), L * 0.9, PALE); }
  },
};
const add3 = (f: V3, u: V3, up: number, z: number): V3 => [f[0] + u[0] * up, f[1] + u[1] * up, f[2] + u[2] * up + z];

// ---- A big striped cat, 1.05 m at the shoulder, long and low, with a ruff at its neck and a long ringed tail.
const RUST = hex("#8c674c"), CREAM = hex("#d6cbb6"), BLACK = hex("#241b1a");
export const CAT: Build = {
  back: 0.84, hip: -0.66, shoulder: 0.46,
  trunk: [
    [-0.9, 0.02, 0.05, 0.07], [-0.84, 0.02, 0.12, 0.14], [-0.7, 0.02, 0.165, 0.195], [-0.48, 0.02, 0.155, 0.17], [-0.22, 0.0, 0.155, 0.17],
    [0.06, -0.03, 0.185, 0.23], [0.3, -0.03, 0.21, 0.28], [0.5, 0.0, 0.195, 0.275], [0.66, 0.03, 0.14, 0.2], [0.75, 0.04, 0.05, 0.08],
  ],
  coat: RUST, belly: CREAM, legs: mix(RUST, CREAM, 0.18),
  hind: { len: [0.34, 0.35, 0.24, 0.17], at: [-0.63, 0.82], z: 0.125, r: [[0.09, 0.14], [0.052, 0.072], [0.052, 0.058], [0.062, 0.06]], muscle: [0.115, 0.185] },
  fore: { len: [0.29, 0.31, 0.15, 0.16], at: [0.5, 0.86], z: 0.13, r: [[0.085, 0.12], [0.064, 0.075], [0.062, 0.066], [0.066, 0.06]], muscle: [0.115, 0.18] },
  neck: { from: [0.48, 0.92, 0], to: [0.94, 1.06, 0], r: [[0.15, 0.2], [0.17, 0.21], [0.16, 0.185], [0.14, 0.16], [0.13, 0.15]] },
  head: [[-0.15, -0.01, 0.1, 0.12], [-0.05, 0.035, 0.17, 0.18], [0.05, 0.045, 0.18, 0.178], [0.13, 0.025, 0.155, 0.158], [0.175, -0.022, 0.12, 0.12, mix(RUST, CREAM, 0.35)], [0.23, -0.045, 0.11, 0.1, mix(RUST, CREAM, 0.5)], [0.275, -0.045, 0.092, 0.08, mix(RUST, CREAM, 0.45)], [0.3, -0.03, 0.04, 0.036, tone(RUST, 0.55)]],
  tilt: -14,
  more({ solid, lock, H, N, B, pose, R, flow, sides }) {
    for (const z of [1, -1]) {
      const a = H(-0.03, 0.17, 0.1 * z), e = H(-0.06, 0.262, 0.15 * z);
      loft(solid, [{ c: a, w: 0.066, h: 0.045 }, { c: mix(a, e, 0.6), w: 0.066, h: 0.036, col: tone(RUST, 0.7) }, { c: e, w: 0.042, h: 0.02, col: BLACK }], 7, [1, 0, 0], (_i, _a, own) => own, tone(RUST, 0.8));
    }
    // the tail
    const n0 = solid.pos.length / 3, a = pose.tail * deg, long = 1.2, K = 12;
    while (flow.length < n0 * 2) flow.push(0, 0);
    loft(solid, Array.from({ length: K }, (_, i): Ring => {
      const s = i / (K - 1), r = lerp(0.052, 0.042, s) * (s > 0.97 ? 0.4 : 1);
      return { c: along(B(-0.86, 0.9), [-Math.cos(a), Math.sin(a), 0], long * s, [0, 1, 0], -0.16 * Math.sin(s * 3.3) + 0.5 * s * s * Math.max(0, 1 - Math.abs(pose.tail) / 60)), w: r, h: r, col: i > 3 && i % 2 ? BLACK : mix(RUST, CREAM, 0.15) };
    }), Math.max(6, sides - 4), [0, 1, 0], (_i, _a, own) => own, RUST);
    const n1 = solid.pos.length / 3, root = B(-0.86, 0.9);
    for (let i = n0; i < n1; i++) flow.push(clamp(Math.hypot(solid.pos[i * 3] - root[0], solid.pos[i * 3 + 1] - root[1]) - 0.1, 0, 1.3) * 0.9, 0.37);
    // the ruff
    for (let i = 0; i < 120; i++) {
      const t = 0.3 + 0.8 * R(), w = R() * TAU, L = 0.26 + 0.2 * R(), y = Math.sin(w), z = Math.cos(w), pale = y < -0.2;
      lock((s) => { const q = N(t - (L * s) / 0.48, y * (0.185 + 0.11 * s), z * (0.16 + 0.1 * s)); return along(q, [0, 1, 0], -0.1 * L * s * s); }, 0.034, norm([0.25, y, z]), L * 0.55, pale ? tone(CREAM, 0.85 + 0.15 * R()) : R() < 0.3 ? BLACK : tone(RUST, 0.7 + 0.45 * R()));
    }
  },
};

// ---- How they move. Phases of a leg's own stride: 0 is when it lands.
const P8 = [0, 0.11, 0.22, 0.35, 0.5, 0.65, 0.8, 0.92],
  loops = (rows: number[][]) => rows.map((v) => curve(P8, v, true));
const RUN = {
  // after the horse's, with the antelope's higher bound
  oryx: {
    hind: loops([[50, 28, -6, -22, 8, 48, 64, 60], [-10, -32, -46, -72, -74, -46, -20, -10], [26, 4, -40, -74, -56, -6, 32, 38], [40, 50, -30, -110, -96, -28, 30, 44]]),
    fore: loops([[20, 0, -24, -14, 10, 30, 36, 30], [36, 4, -32, -28, 16, 60, 66, 50], [32, 0, -40, -110, -112, -56, 10, 40], [44, 52, -20, -145, -150, -90, 4, 48]]),
  },
  cat: {
    hind: loops([[62, 34, -8, -38, -22, 26, 64, 70], [-4, -24, -42, -66, -84, -62, -22, -2], [42, 18, -34, -78, -76, -20, 34, 48], [78, 78, 6, -96, -96, -30, 46, 74]]),
    fore: loops([[38, 2, -30, -30, 0, 30, 54, 52], [38, 0, -40, -74, -46, 28, 74, 58], [38, 5, -52, -132, -126, -26, 62, 52], [82, 80, -26, -155, -150, -48, 74, 86]]),
  },
};
const LAND = { oryx: [0, 0.1, 0.4, 0.52], cat: [0, 0.09, 0.46, 0.56] };
/** At the gallop, `p` through its stride. */
export const gallop = (of: "oryx" | "cat") => (p: number): Pose => {
  const w = p * TAU, cat = of === "cat", [a, b, c, d] = LAND[of], leg = (k: "hind" | "fore", ph: number) => RUN[of][k].map((f) => f(ph));
  return {
    pitch: (cat ? 6 : 6) * Math.sin(w - 0.5 - 0.42 * TAU), rise: (cat ? 0.07 : 0.1) * Math.sin(w - 1.9 - 0.5 * TAU) + (cat ? -0.02 : 0.02),
    arch: cat ? 4 + 25 * Math.cos(w - 0.93 * TAU) : 1 + 8 * Math.cos(w - 0.92 * TAU),
    legs: [leg("hind", p - a), leg("hind", p - b), leg("fore", p - c), leg("fore", p - d)],
    neck: cat ? -4 + 7 * Math.sin(w - 0.25 * TAU) : -14 + 7 * Math.sin(w - 0.25 * TAU), head: cat ? 6 * Math.cos(w) : 10 - 6 * Math.sin(w - 0.25 * TAU), tail: cat ? 14 - 16 * Math.sin(w - 0.1 * TAU) : 18,
  };
};
/** A walk, its body low: through water it pushes. */
export const walk = (of: "oryx" | "cat") => (p: number): Pose => {
  const leg = (k: "hind" | "fore", ph0: number) => {
    const ph = ((ph0 % 1) + 1) % 1, s = ph < 0.62 ? 1 - 2 * (ph / 0.62) : -Math.cos(((ph - 0.62) / 0.38) * Math.PI), lift = ph < 0.62 ? 0 : Math.sin(((ph - 0.62) / 0.38) * Math.PI);
    return k === "hind" ? [24 + 22 * s + 16 * lift, -26 + 14 * s - 22 * lift, 10 + 16 * s - 30 * lift, (of === "cat" ? 74 : 20) - 60 * lift + 8 * s] : [2 + 18 * s + 12 * lift, -2 + 22 * s - 18 * lift, 2 + 20 * s - 60 * lift, (of === "cat" ? 74 : 16) - 80 * lift + 8 * s];
  };
  return { pitch: 0, rise: -0.02 + 0.012 * Math.cos(2 * p * TAU), arch: 3, legs: [leg("hind", p), leg("hind", p + 0.5), leg("fore", p + 0.25), leg("fore", p + 0.75)], neck: of === "cat" ? 8 + 3 * Math.sin(2 * p * TAU) : 0, head: of === "cat" ? -4 : 0, tail: of === "cat" ? -38 : -70 };
};
/** Keys of something done once. */
const once = (at: number[], rows: { pitch: number[]; rise?: number[]; arch: number[]; hind: number[][]; fore: number[][]; neck: number[]; head: number[]; tail: number[] }, apart: [number, number]) => {
  const c = (v: number[] | undefined) => (v ? curve(at, v, false) : () => 0), h = rows.hind.map(c), f = rows.fore.map(c), [p, r, a, n, d, t] = [rows.pitch, rows.rise, rows.arch, rows.neck, rows.head, rows.tail].map(c);
  return (u: number): Pose => ({ pitch: p(u), rise: r(u), arch: a(u), legs: [h.map((g) => g(u)), h.map((g) => g(u - apart[0])), f.map((g) => g(u)), f.map((g) => g(u - apart[1]))], neck: n(u), head: d(u), tail: t(u) });
};
const U = [0, 0.16, 0.36, 0.56, 0.78, 1];
/** A high leap: off its hind legs, folded in the air, down on its fore legs. The way up and over is the scene's. */
export const leap = once(U, {
  pitch: [14, 27, 17, 2, -14, -20], arch: [2, -7, -4, 4, 2, -4],
  hind: [[30, -28, -46, -30, 6, 28], [-24, -44, -84, -104, -84, -40], [0, -36, -70, -66, -30, 10], [30, -50, -120, -120, -70, 10]],
  fore: [[6, 24, 38, 40, 40, 24], [10, 34, 62, 70, 62, 38], [-60, -104, -112, -92, -10, 34], [-80, -150, -160, -140, -30, 40]],
  neck: [6, 4, -4, -10, -4, 6], head: [4, 0, -2, 0, 8, 14], tail: [24, 40, 34, 26, 40, 50],
}, [0.05, 0.07]);
/** The cat's spring: gathered, let go, at full stretch with its fore paws out, and down into the water. */
const spring = once(U, {
  pitch: [5, 13, 9, 1, -10, -16], arch: [20, -14, -18, -12, 4, 22],
  hind: [[60, -10, -44, -48, -10, 46], [-10, -42, -66, -78, -70, -20], [36, -34, -76, -84, -50, 26], [74, 0, -96, -104, -60, 50]],
  fore: [[20, 58, 80, 74, 52, 26], [10, 62, 92, 88, 62, 34], [-40, 40, 96, 96, 70, 36], [-60, 40, 112, 120, 96, 74]],
  neck: [-4, -6, -10, -6, -6, -10], head: [2, -4, -8, -6, 2, 8], tail: [10, -6, -8, 6, 34, 46],
}, [0.05, 0.05]);

/** Clips: 0 the gallop, 1 the leap (the antelope's) or the spring (the cat's), 2 the walk. */
export const CLIPS: Clip[] = [{ poses: 24, loop: true }, { poses: 21, loop: false }, { poses: 16, loop: true }];
export const stag = (detail: number) => (clip: number, u: number) => beast(STAG, [gallop("oryx"), leap, walk("oryx")][clip](u), detail);
export const oryx = (detail: number) => (clip: number, u: number) => beast(ORYX, [gallop("oryx"), leap, walk("oryx")][clip](u), detail);
export const cat = (detail: number) => (clip: number, u: number) => beast(CAT, [gallop("cat"), spring, walk("cat")][clip](u), detail);
/** The antelope's markings: a dark line along its flank over a white belly, and a flush of russet on back and haunch. */
export const FLANK = (line: boolean) => `{ vec3 q = position; float body = step(0.3, color.r) * smoothstep(-0.8, -0.62, q.x) * smoothstep(0.5, 0.3, q.x), wob = 0.03 * sin(q.x * 9.0) + 0.05 * (vn3(q * 5.0) - 0.5), v = q.y - 0.93 - wob - 0.06 * q.x;
  vColor.rgb = mix(vColor.rgb, vec3(0.17, 0.085, 0.052) * hue, body * 0.85 * smoothstep(0.03, 0.22, v) * (0.75 + 0.3 * vn3(q * 3.4 + 7.0))); vColor.rgb = mix(vColor.rgb, vec3(0.055, 0.035, 0.028), ${line ? 1 : 0}.0 * body * 0.85 * smoothstep(0.1, 0.02, abs(v + 0.01)) * smoothstep(0.72, 0.8, q.y)); }`;
/** The cat's stripes: broken bars across it, closer on the legs. */
export const STRIPES = `{ vec3 q = position; float wob = 2.6 * vn3(q * vec3(3.0, 3.6, 3.0) + 4.0), body = smoothstep(-1.05, -0.8, q.x) * smoothstep(0.95, 0.72, q.x), bar = sin(q.x * 34.0 + wob * 2.2 + 3.0 * abs(q.y - 0.95)), br = vn3(vec3(q.x * 5.0, q.y * 7.0, q.z * 7.0) + 9.0);
  float up = smoothstep(0.42, 0.72, q.y), k = body * up * smoothstep(0.15, 0.55, bar) * smoothstep(0.22, 0.42, br); vColor.rgb = mix(vColor.rgb, vec3(0.012, 0.009, 0.010), 0.97 * k * step(0.06, color.r) * (1.0 - smoothstep(0.55, 0.75, color.b))); }`;

/** A white wading bird, body at the origin, wings 1.5 m across. Clip 0: a wingbeat; clip 1: standing, wings shut (its feet 0.75 m below). */
export const EGRET: Clip[] = [{ poses: 16, loop: true }, { poses: 1, loop: true }];
export const egret = (detail: number) => (clip: number, u: number): Shape => {
  const m = new Mesh("solid", true), stand = clip === 1, w = u * TAU, white = hex("#f1f1ec"), shade = hex("#dde3e6"), dark = hex("#4a4640"), bill = hex("#b99a4c"), own = (_i: number, _a: number, c: V3) => c;
  setFine(detail);
  const beat = Math.sin(w), lift = stand ? 0 : -0.05 * beat, T = (x: number, y: number, z = 0): V3 => (stand ? [x * 0.75 - y * 0.6, x * 0.6 + y * 0.8, z] : [x, y + lift, z]);
  loft(m, [[-0.34, 0.0, 0.02, 0.012], [-0.24, 0, 0.055, 0.03], [-0.1, 0, 0.075, 0.07], [0.06, 0.0, 0.08, 0.085], [0.18, 0.01, 0.05, 0.055], [0.23, 0.015, 0.02, 0.025]].map(([x, y, a, b]) => ({ c: T(x, y), w: a, h: b, col: white })), 8, [0, 1, 0], own, white);
  const neck: V3[] = stand ? [[0.14, 0.14, 0], [0.2, 0.26, 0], [0.13, 0.38, 0], [0.15, 0.5, 0], [0.22, 0.56, 0], [0.3, 0.55, 0], [0.45, 0.52, 0]] : [[0.18, 0.0, 0], [0.27, -0.035, 0], [0.27, 0.05, 0], [0.32, 0.075, 0], [0.38, 0.07, 0], [0.44, 0.06, 0], [0.57, 0.045, 0]].map(([a, b, c]) => [a, b + lift, c]);
  loft(m, neck.map((c, i) => ({ c, w: [0.04, 0.032, 0.026, 0.026, 0.03, 0.014, 0.003][i], h: [0.05, 0.036, 0.028, 0.028, 0.032, 0.014, 0.003][i], col: i > 4 ? bill : white })), 6, [0, 0, 1], own, white);
  for (const z of [1, -1]) {
    const leg: V3[] = stand ? [[0, -0.05, 0.03 * z], [0.03, -0.4, 0.03 * z], [0, -0.75, 0.03 * z]] : [[-0.24, 0, 0.02 * z], [-0.45, 0.0, 0.02 * z], [-0.68, -0.01, 0.02 * z]].map(([a, b, c]) => [a, b + lift, c] as V3);
    loft(m, leg.map((c) => ({ c, w: 0.011, h: 0.011, col: dark })), 4, [1, 0.3, 0], own, dark);
    // the wing: arm and hand, the hand late behind the arm; drawn in on the way up
    const a1 = 0.62 * beat + 0.12, a2 = 0.62 * beat + 0.75 * Math.sin(w - 1.0) - 0.1, fold = 0.5 + 0.5 * Math.cos(w), L1 = 0.32, L2 = 0.46 * (1 - 0.18 * Math.max(0, -fold)), S = 8, C = 3, ids: number[][] = [];
    for (let i = 0; i <= S; i++) {
      const s = i / S, arm = Math.min(1, s / 0.42), hand = Math.max(0, (s - 0.42) / 0.58), out = 0.05 + L1 * arm * Math.cos(a1) + L2 * hand * Math.cos(a2), up = 0.035 + L1 * arm * Math.sin(a1) + L2 * hand * Math.sin(a2),
        sweep = 0.07 * arm - 0.15 * hand * hand, chord = lerp(0.24, 0.2, arm) * (1 - 0.72 * hand ** 1.8), row: number[] = [];
      for (let j = 0; j <= C; j++) {
        const t = j / C, tilt = 0.12 * Math.cos(w) * (0.3 + hand), p: V3 = stand ? T(0.1 - 0.42 * s - 0.03 * t, 0.075 - 0.09 * t - 0.03 * s, z * (0.06 + 0.02 * Math.sin(s * 3) - 0.02 * t * s)) : [0.09 + sweep - chord * t, up + lift + 0.03 * Math.sin(t * 3) + tilt * t * chord * 4, z * out];
        const nn: V3 = stand ? [0, 0.5, z] : norm([0, 1, -0.5 * z * Math.sin(hand ? a2 : a1)]); // (a white wing lets the light through: it is lit the same on both sides)
        row.push(m.v(p, mix(white, shade, 0.7 * t * t + 0.2 * hand), nn, 0, 1));
      }
      ids.push(row);
    }
    for (let i = 0; i < S; i++) for (let j = 0; j < C; j++) z > 0 === !stand ? m.quad(ids[i][j], ids[i + 1][j], ids[i + 1][j + 1], ids[i][j + 1]) : m.quad(ids[i][j], ids[i][j + 1], ids[i + 1][j + 1], ids[i + 1][j]);
  }
  return shape([m.done()]);
};

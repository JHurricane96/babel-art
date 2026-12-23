// Something large with bones (a giant, a whale, a great ray): what it is made of stays as it was built, and the graphics card carries each point along with the bones it hangs on. So it can have a wood on its
// back and moss under its belly, and moving it costs next to nothing. What hangs on it swings after it, like a rope (`hang`); what stands on it whips back a little (`stand`).
import * as THREE from "three";
import type { MeshData } from "../models/types";
import { clamp, norm, type V3 } from "../models/mesh";
import { flowing, type Live } from "./flow";

/** A place on it, which way the bone goes there and which way is up from it. */
export interface Joint { p: V3; x: V3; y: V3 }
/** Which two joints a point hangs on, and how much on the second. */
export type Bind = (p: V3) => [number, number, number];
/** A part of it. `hang`: how far below (m, +) or above (-) the place where it is fixed a point is. `stirs`: how much its leaves move in the air (m). */
export interface Piece { mesh: MeshData; bind: Bind; hang?: (p: V3) => number; stirs?: number }

const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const M4 = (j: Joint) => { const x = norm(j.x), z = norm(cross(x, j.y)), y = cross(z, x); return new THREE.Matrix4().set(x[0], y[0], z[0], j.p[0], x[1], y[1], z[1], j.p[1], x[2], y[2], z[2], j.p[2], 0, 0, 0, 1); };

/** Points along a row of joints: each to the two it lies between. `first`: the row's first joint. */
export const chain = (rest: Joint[], first: number, n: number): Bind => (p) => {
  let best = 1e9, at: [number, number, number] = [first, first, 0];
  for (let i = first; i < first + n - 1; i++) {
    const a = rest[i].p, b = rest[i + 1].p, d = sub(b, a), l2 = dot(d, d), u = clamp(dot(sub(p, a), d) / l2), q = sub(p, [a[0] + d[0] * u, a[1] + d[1] * u, a[2] + d[2] * u]), r = dot(q, q);
    if (r < best) (best = r), (at = [i, i + 1, u]);
  }
  return at;
};

export interface Rigged {
  rest: Joint[];
  /** Where its joints are at a moment (as many as `rest`). */
  at: (t: number) => Joint[];
  /** How far what hangs from a joint has swung there (m, for a metre of it; world), if it hangs. */
  swing?: (joint: number, t: number) => V3;
  /** How hard its leaves tremble at a moment (0 to 1). */
  shiver?: (t: number) => number;
  solid: Piece[];
  leaves?: Piece[];
  /** Leaves let this much light through them. */
  thin?: string;
  shadow?: boolean;
  smear?: number;
  tint?: string;
}
export function rigged(o: Rigged): Live {
  const N = o.rest.length, inv = o.rest.map((j) => M4(j).invert()), now = o.rest.map(() => new THREE.Matrix4()), was = o.rest.map(() => new THREE.Matrix4()), sNow = o.rest.map(() => new THREE.Vector3()), sWas = o.rest.map(() => new THREE.Vector3()), shiver = { value: 0 },
    uniforms = { bones: { value: now }, bonesWas: { value: was }, swings: { value: sNow }, swingsWas: { value: sWas }, shiver },
    set = (t: number, m: THREE.Matrix4[], s: THREE.Vector3[]) => o.at(t).forEach((j, i) => { m[i].copy(M4(j)).multiply(inv[i]); if (o.swing) s[i].set(...o.swing(i, t)); }),
    made = (list: Piece[], leafy?: string) => {
      const pos: number[] = [], nor: number[] = [], col: number[] = [], joint: number[] = [], hang: number[] = [], idx: number[] = [];
      for (const q of list) {
        const base = pos.length / 3, d = q.mesh, n = d.positions.length / 3;
        for (let i = 0; i < n; i++) { const p: V3 = [d.positions[i * 3], d.positions[i * 3 + 1], d.positions[i * 3 + 2]]; pos.push(...p); joint.push(...q.bind(p)); hang.push(q.hang?.(p) ?? 0, q.stirs ?? 0); }
        for (const v of d.normals!) nor.push(v);
        // (colours are given as they look; light is worked out in linear)
        for (const v of d.colors) col.push(v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
        for (const v of d.indices!) idx.push(base + v);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)), g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)), g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)), g.setAttribute("joint", new THREE.Float32BufferAttribute(joint, 3)), g.setAttribute("hang", new THREE.Float32BufferAttribute(hang, 2));
      g.setIndex(idx);
      return flowing(g, {
        leafy, shadow: o.shadow, smear: o.smear ?? 0, uniforms,
        decl: `attribute vec3 joint; attribute vec2 hang; uniform mat4 bones[${N}]; uniform mat4 bonesWas[${N}]; uniform vec3 swings[${N}]; uniform vec3 swingsWas[${N}]; uniform float shiver;
          mat4 boneAt(bool was, int i){ return was ? bonesWas[i] : bones[i]; } vec3 swingAt(bool was, int i){ return was ? swingsWas[i] : swings[i]; }`,
        pose: `int i = int(joint.x + 0.5), j = int(joint.y + 0.5); mat4 A = boneAt(was, i), B = boneAt(was, j); vec4 r = vec4(position, 1.0); p = mix((A * r).xyz, (B * r).xyz, joint.z); n = normalize(mix(mat3(A) * normal, mat3(B) * normal, joint.z));
          // (a rope hangs straight down whatever it hangs on, and its end swings the most)
          if (hang.x != 0.0) { vec3 w = mix(swingAt(was, i), swingAt(was, j), joint.z); float h = abs(hang.x); w = w * h * min(1.0, 0.35 + 0.22 * h) * (hang.x > 0.0 ? 1.0 : -0.32); p += w - vec3(0.0, sign(hang.x) * min(0.5 * dot(w, w) / max(h, 0.3), 0.6 * h), 0.0); }
          if (hang.y > 0.0) { float g = gustAt(p.xz, T); vec3 q = position * 1.7; p += hang.y * (0.25 + 0.75 * g + 1.6 * shiver) * vec3(sin(T * 3.1 + q.y * 1.3 + q.x), 0.6 * sin(T * 3.7 + q.x * 1.7 + q.z), sin(T * 2.7 + q.z * 1.9 + q.y)) * (hang.x > 0.0 ? 0.4 + 0.3 * hang.x : 1.0); }
          a = position;`,
        tint: o.tint ?? "vColor.rgb = color * (0.84 + 0.24 * vn3(position * 1.7) + 0.12 * vn3(position * 5.3));",
      });
    },
    meshes = [made(o.solid), ...(o.leaves?.length ? [made(o.leaves, o.thin ?? "0.55")] : [])];
  return { meshes, tick(t, back) { set(t, now, sNow), set(t - back, was, sWas), (shiver.value = o.shiver?.(t) ?? 0); } };
}

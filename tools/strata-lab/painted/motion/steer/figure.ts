// The bare figure for looking at movement (the owner, 2026-12-26: "stick with that and iterate quickly"; and no "buff form factors"): a lean grown man of a few smooth skins, each drawn over the bones anew for every picture, so that no joint shows a seam. The shoes are what check.ts measures.
import * as THREE from "three";
import { BODY, type Joint, type Pose, type V3 } from "../stride";
type Ring = { c: V3; x: V3; z: V3; a: number; b: number; back?: number };
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k], dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = (a: V3): V3 => mul(a, 1 / (Math.hypot(...a) || 1)), cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], mix = (a: V3, b: V3, k: number): V3 => add(mul(a, 1 - k), mul(b, k)), soft = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** A skin over rings, closed at both ends. */
class Skin {
  readonly mesh: THREE.Mesh; private pos: Float32Array; private g = new THREE.BufferGeometry();
  constructor(readonly rings: number, readonly round: number, mat: THREE.Material) {
    const n = rings * round + 2, idx: number[] = []; this.pos = new Float32Array(n * 3); for (let i = 0; i + 1 < rings; i++) for (let j = 0; j < round; j++) { const a = i * round + j, b = i * round + ((j + 1) % round); idx.push(a, a + round, b, b, a + round, b + round); }
    for (let j = 0; j < round; j++) { const b = (j + 1) % round, l = (rings - 1) * round; idx.push(n - 2, j, b, n - 1, l + b, l + j); } this.g.setAttribute("position", new THREE.BufferAttribute(this.pos, 3)); this.g.setIndex(idx); this.mesh = new THREE.Mesh(this.g, mat); this.mesh.frustumCulled = false; this.mesh.castShadow = this.mesh.receiveShadow = true;
  }
  /** Rings and the two ends, in the body's own frame; `to` brings a place into the scene. */
  draw(R: Ring[], first: V3, last: V3, to: (v: V3) => V3) {
    const P = this.pos, N = this.round, put = (i: number, v: V3) => { const w = to(v); (P[i * 3] = w[0]), (P[i * 3 + 1] = w[1]), (P[i * 3 + 2] = w[2]); };
    R.forEach((r, i) => { for (let j = 0; j < N; j++) { const t = (j / N) * 2 * Math.PI, c = Math.cos(t), s = Math.sin(t); put(i * N + j, add(r.c, add(mul(r.x, c * (c < 0 && r.back !== undefined ? r.back : r.a)), mul(r.z, s * r.b)))); } }); put(R.length * N, first), put(R.length * N + 1, last); this.g.attributes.position.needsUpdate = true; this.g.computeVertexNormals();
  }
}
/** A limb of two bones as one soft tube: rings along it, bent round at the middle joint. */
function limb(A: V3, B: V3, C: V3, ahead: V3, widths: [number, number, number?][], bend: number): Ring[] {
  const l1 = Math.hypot(...sub(B, A)), l2 = Math.hypot(...sub(C, B)), d1 = unit(sub(B, A)), d2 = unit(sub(C, B)), L = l1 + l2, at = (s: number): V3 => (s < l1 - bend ? add(A, mul(d1, s)) : s > l1 + bend ? add(B, mul(d2, s - l1)) : (() => { const u = (s - l1 + bend) / (2 * bend), p = add(B, mul(d1, -bend)), q = add(B, mul(d2, bend)); return add(add(mul(p, (1 - u) ** 2), mul(B, 2 * u * (1 - u))), mul(q, u * u)); })());
  return widths.map(([u, w, deep]) => { const s = u * L, t = unit(mix(d1, d2, soft(l1 - bend, l1 + bend, s))), z = unit(cross(ahead, t)), x = cross(t, z); return { c: at(s), x: mul(x, 1), z, a: deep ?? w, b: w }; });
}
// how wide the lean limbs are, along them
const LEG: [number, number, number?][] = [[0.0, 0.07, 0.076], [0.06, 0.073, 0.08], [0.14, 0.07, 0.076], [0.24, 0.063, 0.068], [0.34, 0.056, 0.06], [0.42, 0.049, 0.053], [0.47, 0.047, 0.051], [0.505, 0.0455, 0.0505], [0.54, 0.044, 0.047], [0.59, 0.045, 0.047], [0.65, 0.046, 0.05], [0.72, 0.043, 0.047], [0.8, 0.036, 0.039], [0.88, 0.031, 0.033], [0.95, 0.03, 0.033], [1.0, 0.031, 0.036]], ARM: [number, number, number?][] = [[-0.07, 0.02], [-0.055, 0.033], [-0.03, 0.043], [0.0, 0.0475], [0.05, 0.045], [0.13, 0.04], [0.24, 0.036], [0.36, 0.0325], [0.44, 0.031], [0.5, 0.031], [0.56, 0.031], [0.64, 0.03], [0.74, 0.026], [0.84, 0.0215], [0.9, 0.0205]];
// the trunk: height over the hips, how far ahead, behind and aside
const TRUNK: [number, number, number, number][] = [[-0.115, 0.05, 0.055, 0.08], [-0.095, 0.078, 0.09, 0.13], [-0.05, 0.092, 0.11, 0.163], [0, 0.093, 0.112, 0.168], [0.05, 0.09, 0.1, 0.156], [0.1, 0.086, 0.087, 0.14], [0.15, 0.084, 0.08, 0.128], [0.2, 0.087, 0.082, 0.13], [0.26, 0.094, 0.088, 0.14], [0.32, 0.1, 0.094, 0.152], [0.38, 0.101, 0.099, 0.164], [0.425, 0.092, 0.096, 0.172], [0.455, 0.078, 0.087, 0.166], [0.478, 0.066, 0.076, 0.142], [0.497, 0.057, 0.067, 0.108], [0.517, 0.052, 0.06, 0.077], [0.54, 0.05, 0.056, 0.061], [0.575, 0.049, 0.053, 0.055], [0.61, 0.049, 0.052, 0.054]];
export class Figure {
  readonly group = new THREE.Group(); private skins: Record<string, Skin> = {}; private head: THREE.Mesh; size = 1;
  constructor(scene: THREE.Scene, colour = "#b9663f", other = "#8f4a2c", shoe = "#4a3b34") {
    const mat = (c: string) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.82, metalness: 0 }), A = mat(colour), B = mat(other), S = mat(shoe), S2 = mat("#3a2e29"), make = (k: string, rings: number, round: number, m: THREE.Material) => { this.skins[k] = new Skin(rings, round, m); this.group.add(this.skins[k].mesh); };
    make("trunk", TRUNK.length, 28, A); for (const f of [0, 1]) make(`leg${f}`, LEG.length, 20, f ? B : A), make(`arm${f}`, ARM.length, 16, f ? B : A), make(`hand${f}`, 6, 12, f ? B : A), make(`shoe${f}`, 15, 16, f ? S2 : S);
    const h = new THREE.SphereGeometry(1, 32, 24), P = h.getAttribute("position"); for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), jaw = y < 0 ? 1 - 0.16 * y * y : 1; P.setXYZ(i, x * 0.093 * jaw + (y < 0 ? 0.008 * -y : -0.004 * y), y * 0.115, z * 0.077 * (y < 0 ? 1 - 0.2 * y * y : 1)); } h.computeVertexNormals(); this.head = new THREE.Mesh(h, A); this.head.castShadow = true; this.head.matrixAutoUpdate = false; this.head.frustumCulled = false; this.group.add(this.head); scene.add(this.group);
  }
  show(o: Pose) {
    const s = Math.sin(o.yaw), c = Math.cos(o.yaw), K = this.size, turn = (v: V3): V3 => [s * v[0] + c * v[2], v[1], -(c * v[0] - s * v[2])], to = (v: V3): V3 => { const t = turn(v); return [(o.at[0] + t[0]) * K, (o.at[1] + t[1]) * K, (-o.at[2] + t[2]) * K]; }, on = (j: Joint, x: number, y: number, z: number): V3 => add(j.p, add(mul(j.r[0], x), add(mul(j.r[1], y), mul(j.r[2], z))));
    // the trunk: each ring goes with the hips, the waist, the chest and the neck, by how high it is
    const J: [Joint, number][] = [[o.pelvis, 0], [o.waist, BODY.waist], [o.chest, BODY.chest], [o.head, BODY.neck]], rings = TRUNK.map(([h, a, b, w]): Ring => { const k = [0, soft(0.0, 0.17, h), soft(0.17, 0.35, h), soft(0.52, 0.62, h)], W = [1 - k[1], k[1] * (1 - k[2]), k[2] * (1 - k[3]), k[3]]; let p: V3 = [0, 0, 0], x: V3 = [0, 0, 0], z: V3 = [0, 0, 0]; J.forEach(([j, y], i) => { p = add(p, mul(on(j, 0, h - y, 0), W[i])), (x = add(x, mul(j.r[0], W[i]))), (z = add(z, mul(j.r[2], W[i]))); }); return { c: p, x: unit(x), z: unit(z), a, back: b, b: w }; });
    this.skins.trunk.draw(rings, on(o.pelvis, 0, -0.125, 0), on(o.head, 0, 0.06, 0), to);
    { const j = o.head, X = turn(j.r[0]), Y = turn(j.r[1]), Z = turn(j.r[2]), p = to(on(j, 0.018, 0.138, 0)); this.head.matrix.set(X[0] * K, Y[0] * K, Z[0] * K, p[0], X[1] * K, Y[1] * K, Z[1] * K, p[1], X[2] * K, Y[2] * K, Z[2] * K, p[2], 0, 0, 0, 1); }
    for (const f of [0, 1] as const) {
      const hip = o.thigh[f].p, knee = o.shin[f].p, ank = o.foot[f].p, L = limb(add(hip, mul(o.thigh[f].r[1], 0.02)), knee, ank, unit(add(o.thigh[f].r[0], o.shin[f].r[0])), LEG, 0.085); this.skins[`leg${f}`].draw(L, add(hip, mul(o.thigh[f].r[1], 0.06)), add(ank, mul(o.shin[f].r[1], -0.01)), to);
      const sh = o.upper[f].p, el = o.fore[f].p, wr = on(o.fore[f], 0, -0.255, 0), A = limb(add(sh, mul(o.upper[f].r[1], 0.005)), el, add(el, mul(sub(wr, el), 1.1)), unit(add(o.upper[f].r[0], o.fore[f].r[0])), ARM, 0.055); this.skins[`arm${f}`].draw(A, add(sh, mul(o.upper[f].r[1], 0.05)), wr, to);
      const F = o.fore[f], H: [number, number, number, number][] = [[-0.235, 0.0215, 0.019, 0], [-0.262, 0.026, 0.0165, 0.002], [-0.3, 0.034, 0.0165, 0.006], [-0.34, 0.032, 0.0155, 0.012], [-0.378, 0.026, 0.0135, 0.022], [-0.405, 0.016, 0.0095, 0.032]]; this.skins[`hand${f}`].draw(H.map(([y, a, b, x]) => ({ c: on(F, x, y, 0), x: F.r[0], z: F.r[2], a, b })), on(F, 0, -0.22, 0), on(F, 0.036, -0.415, 0), to);
      // the shoe: slices from heel to toe; those beyond the ball go with the toes
      const q = o.foot[f], T = o.toe[f], G = 0.069, slice: [x: number, top: number, wide: number, low: number][] = [[-0.062, -0.046, 0.022, 0], [-0.056, -0.022, 0.031, 0], [-0.035, 0.004, 0.036, 0], [-0.01, 0.022, 0.037, 0], [0.015, 0.018, 0.036, 0], [0.04, -0.002, 0.036, 0], [0.065, -0.018, 0.039, 0], [0.09, -0.031, 0.043, 0], [0.115, -0.04, 0.045, 0], [0.135, -0.045, 0.045, 0], [0.155, -0.048, 0.043, 0], [0.175, -0.051, 0.039, 0], [0.19, -0.054, 0.032, 0.001], [0.2, -0.058, 0.023, 0.003], [0.207, -0.064, 0.012, 0.007]];
      const R = slice.map(([x, top, w, low]): Ring => { const k = soft(BODY.ball - 0.028, BODY.ball + 0.028, x), y0 = -BODY.ankle + low, mid = (top + y0) / 2, half = (top - y0) / 2, a = on(q, x, mid, 0), b = on(T, x - BODY.ball, mid + G, 0), up = unit(mix(q.r[1], T.r[1], k)), side = unit(mix(q.r[2], T.r[2], k)); return { c: mix(a, b, k), x: up, z: side, a: half, b: w }; });
      this.shoe(this.skins[`shoe${f}`], R, on(q, -0.0635, -0.062, 0), on(T, 0.0735, -0.0015, 0), to);
    }
  }
  /** Flat below: a slice is a rounded box rather than an oval. */
  private shoe(k: Skin, R: Ring[], a: V3, b: V3, to: (v: V3) => V3) { const n = k.round, S = R.map((r) => ({ ...r })); k.draw(S, a, b, to); const P = k.mesh.geometry.getAttribute("position") as THREE.BufferAttribute; S.forEach((r, i) => { for (let j = 0; j < n; j++) { const t = (j / n) * 2 * Math.PI, c = Math.cos(t), s = Math.sin(t), e = (v: number, q: number) => Math.sign(v) * Math.abs(v) ** q, y = c < 0 ? -1 * Math.min(1, Math.abs(c) * 3.2) ** 0.8 : e(c, 0.8), z = c < 0 ? e(s, 0.35) : e(s, 0.9), w = to(add(r.c, add(mul(r.x, y * r.a), mul(r.z, z * r.b)))); P.setXYZ(i * n + j, ...w); } }); k.mesh.geometry.computeVertexNormals(); }
}
export const frame = { add, sub, mul, dot, unit };

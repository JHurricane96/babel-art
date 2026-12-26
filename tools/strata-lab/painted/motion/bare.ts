// Bare figures, for looking at the movement alone (the owner, 2026-12-26: "animate some skeletons in a very barebones setup so you can iterate quickly"): the bones of a pose as plain rounded limbs with a grown man's proportions, no clothes, no cloth; and beside them somebody who is moved only by what is published about how adults walk.
import * as THREE from "three";
import { ADULT } from "./adult";
import { BODY, type Pose, type V3 } from "./stride";
type M3 = [V3, V3, V3];
const still: M3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
/** A limb: thick at its top, thinner at its end; from its joint down (-y) or, for the trunk, up. */
function limb(l: number, r0: number, r1: number, swell = 0.12, flat = 1) {
  const pts: THREE.Vector2[] = [], n = 14; for (let i = 0; i <= 6; i++) { const a = (Math.PI / 2) * (1 - i / 6); pts.push(new THREE.Vector2(r0 * Math.cos(a), r0 * Math.sin(a) * 0.9)); }
  for (let i = 1; i < n; i++) { const k = i / n, r = r0 + (r1 - r0) * k; pts.push(new THREE.Vector2(r * (1 + swell * Math.sin(Math.PI * Math.min(1, k * 1.5))), -l * k)); } for (let i = 0; i <= 6; i++) { const a = (-Math.PI / 2) * (i / 6); pts.push(new THREE.Vector2(r1 * Math.cos(a), -l + r1 * Math.sin(a) * 0.9)); }
  const g = new THREE.LatheGeometry(pts.reverse(), 20); g.scale(1, 1, flat); return g;
}
function block(rings: [y: number, x: number, d: number, w: number][]) { // rings of an oval: height, middle ahead, half as deep, half as wide
  const pos: number[] = [], idx: number[] = [], N = 24; rings.forEach(([y, x, d, w]) => { for (let i = 0; i < N; i++) { const a = (i / N) * 2 * Math.PI; pos.push(x + d * Math.cos(a), y, w * Math.sin(a)); } }); for (let j = 0; j + 1 < rings.length; j++) for (let i = 0; i < N; i++) { const a = j * N + i, b = j * N + ((i + 1) % N); idx.push(a, a + N, b, b, a + N, b + N); }
  for (const [j, up] of [[0, false], [rings.length - 1, true]] as const) { const c = pos.length / 3; pos.push(rings[j][1], rings[j][0], 0); for (let i = 0; i < N; i++) { const a = j * N + i, b = j * N + ((i + 1) % N); up ? idx.push(a, c, b) : idx.push(a, b, c); } } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
export class Bare {
  private parts: { m: THREE.Mesh; of: (o: Pose) => { p: V3; r: M3 } }[] = [];
  constructor(scene: THREE.Scene, readonly size: number, colour: string, other = colour) {
    const mat = (c: string) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, side: THREE.DoubleSide }), A = mat(colour), B = mat(other), add = (g: THREE.BufferGeometry, m: THREE.Material, of: (o: Pose) => { p: V3; r: M3 }) => { const x = new THREE.Mesh(g, m); x.matrixAutoUpdate = false; x.frustumCulled = false; x.castShadow = true; scene.add(x); this.parts.push({ m: x, of }); };
    add(block([[-0.11, 0, 0.05, 0.07], [-0.07, 0, 0.1, 0.15], [0, 0, 0.115, 0.165], [0.07, 0, 0.1, 0.15], [0.14, 0.005, 0.09, 0.135]]), A, (o) => o.pelvis); add(block([[-0.03, 0.005, 0.088, 0.133], [0.06, 0.005, 0.09, 0.135], [0.13, 0.005, 0.092, 0.142], [0.17, 0.005, 0.085, 0.13]]), A, (o) => o.waist);
    add(block([[-0.03, 0.005, 0.1, 0.152], [0.05, 0.01, 0.118, 0.172], [0.12, 0.008, 0.12, 0.185], [0.175, 0, 0.1, 0.18], [0.215, -0.005, 0.07, 0.12], [0.24, -0.005, 0.055, 0.06], [0.3, 0.005, 0.05, 0.052]]), A, (o) => o.chest);
    add(block([[0.0, 0.0, 0.048, 0.05], [0.04, 0.012, 0.055, 0.052], [0.075, 0.025, 0.08, 0.06], [0.12, 0.02, 0.095, 0.072], [0.17, 0.012, 0.1, 0.077], [0.215, 0.008, 0.09, 0.07], [0.245, 0.004, 0.055, 0.045]]), A, (o) => o.head);
    for (const f of [0, 1] as const) {
      const M = f ? B : A; add(limb(BODY.thigh, 0.082, 0.052), M, (o) => o.thigh[f]); add(limb(BODY.shin, 0.052, 0.034, 0.22), M, (o) => o.shin[f]); add(limb(BODY.upper, 0.056, 0.038), M, (o) => o.upper[f]); add(limb(0.255, 0.039, 0.026, 0.14), M, (o) => o.fore[f]);
      add(limb(0.12, 0.03, 0.022, 0.25, 0.8).translate(0, -0.265, 0), M, (o) => o.fore[f]);
      const foot = new THREE.BoxGeometry(0.215, 0.05, 0.085, 6, 2, 2).translate(0.04, -0.054, 0), P = foot.getAttribute("position"); for (let i = 0; i < P.count; i++) if (P.getY(i) > -0.05) P.setY(i, -0.054 + (P.getX(i) < 0.02 ? 0.055 : 0.055 - 0.42 * (P.getX(i) - 0.02))), P.setZ(i, P.getZ(i) * 0.8); foot.computeVertexNormals(); add(foot, M, (o) => o.foot[f]); add(new THREE.BoxGeometry(0.075, 0.024, 0.085).translate(0.036, 0.001, 0), M, (o) => o.toe[f]);
    }
  }
  show(o: Pose, x = 0, z = 0) {
    const s = Math.sin(o.yaw), c = Math.cos(o.yaw), k = this.size, turn = (v: V3): V3 => [s * v[0] + c * v[2], v[1], -(c * v[0] - s * v[2])];
    for (const { m, of } of this.parts) { const { p, r } = of(o), P = turn(p), X = turn(r[0]), Y = turn(r[1]), Z = turn(r[2]); m.matrix.set(X[0] * k, Y[0] * k, Z[0] * k, (o.at[0] + P[0]) * k + x, X[1] * k, Y[1] * k, Z[1] * k, (o.at[1] + P[1]) * k, X[2] * k, Y[2] * k, Z[2] * k, (-o.at[2] + P[2]) * k + z, 0, 0, 0, 1); }
  }
}
/** Somebody who walks as is measured on adults, and in no other way: every angle from the published curves, the body carried over the foot that stands. `T`: how long a stride lasts (s). */
export function measured(T: number) {
  const FOOT = [20, 9, 1, 0, 0, 0, 0, -1, -4, -10, -19, -33, -50, -58, -46, -28, -12, 2, 13, 20], cur = (L: number[], u: number) => { const n = L.length, x = (((u % 1) + 1) % 1) * n, i = Math.floor(x), f = x - i, q = (k: number) => L[(i + k + n) % n]; return q(0) + 0.5 * f * (q(1) - q(-1) + f * (2 * q(-1) - 5 * q(0) + 4 * q(1) - q(2) + f * (3 * (q(0) - q(1)) + q(2) - q(-1)))); }, D = Math.PI / 180;
  const about = (a: number): M3 => [[Math.cos(a), Math.sin(a), 0], [-Math.sin(a), Math.cos(a), 0], [0, 0, 1]], yawed = (r: M3, w: number): M3 => r.map((v) => [Math.cos(w) * v[0] - Math.sin(w) * v[2], v[1], Math.sin(w) * v[0] + Math.cos(w) * v[2]]) as M3, down = (r: M3, l: number): V3 => [-r[1][0] * l, -r[1][1] * l, -r[1][2] * l], add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const limbs = (u: number) => [0, 1].map((f) => { const p = u + f * 0.5, th = cur(ADULT.walk.thigh, p) * D, kn = cur(ADULT.walk.knee, p) * D, tr = about(th), sr = about(th - kn), fr = about(cur(FOOT, p) * D), hip: V3 = [0, 0, f ? -BODY.hip : BODY.hip], knee = add(hip, down(tr, BODY.thigh)), ank = add(knee, down(sr, BODY.shin)), heel = add(ank, [-fr[0][0] * BODY.heel - fr[1][0] * BODY.ankle, -fr[0][1] * BODY.heel - fr[1][1] * BODY.ankle, 0]), ball = add(ank, [fr[0][0] * BODY.ball - fr[1][0] * BODY.ankle, fr[0][1] * BODY.ball - fr[1][1] * BODY.ankle, 0]); return { tr, sr, fr, hip, knee, ank, heel, ball, p: ((p % 1) + 1) % 1 }; });
  // the way: whichever foot stands, stays
  const N = 240, go = [0]; for (let i = 1; i <= N; i++) { const a = limbs((i - 1) / N), b = limbs(i / N); let s = 0, w = 0; for (const f of [0, 1]) { const p = a[f].p, k = p < 0.6 ? Math.min(1, p / 0.05, (0.6 - p) / 0.1) : 0, q = p < 0.12 ? "heel" : "ball"; s += k * (a[f][q][0] - b[f][q][0]); w += k; } go.push(go[i - 1] + (w > 0 ? s / w : go[i - 1] - (go[i - 2] ?? 0))); }
  const stride = go[N];
  return { stride, speed: stride / T, pose(t: number): Pose { const u = t / T, L = limbs(u), x = (((u % 1) + 1) % 1) * N, i = Math.min(N - 1, Math.floor(x)), along = Math.floor(u) * stride + go[i] + (go[i + 1] - go[i]) * (x - i), low = Math.min(...L.flatMap((l) => [l.heel[1], l.ball[1]])), S = (k: number) => Math.sin(2 * Math.PI * (u - k)), w = 4 * D * S(-0.2), P: V3 = [0, BODY.stand, 0], up = (q: V3) => add(q, P), wp: V3 = [0, BODY.stand + BODY.waist, 0], ch = yawed(about(-3 * D), -w), cp: V3 = [0, BODY.stand + BODY.chest, 0], J = (p: V3, r: M3) => ({ p, r }), arm = (f: number) => { const a = (-3 - 14 * Math.cos(2 * Math.PI * (u + f * 0.5 - 0.04))) * D, e = (24 - 9 * Math.cos(2 * Math.PI * (u + f * 0.5 - 0.02))) * D, s = f ? -1 : 1, sh = add(cp, [BODY.shoulder[0], BODY.shoulder[1] - BODY.chest, s * BODY.shoulder[2]]), ur = about(a), el = add(sh, down(ur, BODY.upper)); return { u: J(sh, ur), f: J(el, about(a + e)) }; }, A = [arm(0), arm(1)];
    return { at: [0, -low - BODY.stand, along], yaw: 0, pelvis: J(P, yawed(still, w)), waist: J(wp, still), chest: J(cp, ch), head: J([0.012, BODY.stand + BODY.neck, 0], still), pack: J(cp, ch), thigh: [J(up(L[0].hip), L[0].tr), J(up(L[1].hip), L[1].tr)], shin: [J(up(L[0].knee), L[0].sr), J(up(L[1].knee), L[1].sr)], foot: [J(up(L[0].ank), L[0].fr), J(up(L[1].ank), L[1].fr)], toe: L.map((l) => J(up(add(l.ank, [l.fr[0][0] * BODY.ball - l.fr[1][0] * 0.069, l.fr[0][1] * BODY.ball - l.fr[1][1] * 0.069, 0])), l.p > 0.4 && l.p < 0.64 ? still : l.fr)), upper: [A[0].u, A[1].u], fore: [A[0].f, A[1].f], told: { thigh: [0, 0], knee: [0, 0], tilt: [0, 0] } } as unknown as Pose; } };
}

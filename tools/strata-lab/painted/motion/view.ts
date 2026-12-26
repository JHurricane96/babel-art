// A look at how they move, by itself: `node motion/view.mjs OUT --what=run`. Runs in a browser; `show(list, t, cam)` draws.
import * as THREE from "three";
import { bonesOf, skinOf } from "./skin";
import { PARTY, Party } from "../party";
import { unpack } from "./people";
import { Cloth, breeze } from "./cloth";
import { Bare, measured } from "./bare";
import { Drawn } from "./steer/drawn";
import { Figure } from "./steer/figure";
import { Mover } from "./steer/mover";
import { Walker } from "./body";
import { Goer, People } from "./goer";
const canvas = document.createElement("canvas"), R = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true }), S = new THREE.Scene(), C = new THREE.PerspectiveCamera(24, 2, 0.1, 200); document.body.append(canvas);
S.background = new THREE.Color("#cfd8dc"); S.add(new THREE.HemisphereLight("#ffffff", "#8a8070", 2.2)); const sun = new THREE.DirectionalLight("#fff2dd", 2.4); sun.position.set(3, 6, 4); S.add(sun);
const grid = new THREE.GridHelper(400, 400, "#7a8a6a", "#a9b59a"); S.add(grid); const floor = new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: "#b9c4a4" })); floor.position.y = -0.004; S.add(floor);
const K = 1.3;
class Shown { mesh: THREE.Mesh; skin; cloth: Cloth; wind = 1;
  constructor(public w: Pick<Walker, "pose" | "size">, name: string, detail = 2) { this.skin = skinOf(name, detail); this.cloth = new Cloth(this.skin.cloak, w.size, name.length); const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(this.skin.n * 3), 3)); g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(this.skin.n * 3), 3)); g.setAttribute("color", new THREE.BufferAttribute(this.skin.col, 3)); g.setIndex(new THREE.BufferAttribute(this.skin.idx, 1)); this.mesh = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.FrontSide })); this.mesh.frustumCulled = false; S.add(this.mesh); }
  at(t: number) { const o = this.w.pose(t), B = bonesOf(o), k = this.skin, P = this.mesh.geometry.getAttribute("position") as THREE.BufferAttribute, Q = this.mesh.geometry.getAttribute("normal") as THREE.BufferAttribute, p = P.array as Float32Array, q = Q.array as Float32Array, s = Math.sin(o.yaw), c = Math.cos(o.yaw), z = this.w.size;
    this.cloth.step(t, (u) => this.w.pose(u), (u) => breeze(u, o.yaw, z, this.wind)); const L = this.cloth.at(t, o), [nc, nr] = [k.cloak.cols, k.cloak.rows], cr = (f: number) => [f * (-0.5 + f * (1 - 0.5 * f)), 1 + f * f * (-2.5 + 1.5 * f), f * (0.5 + f * (2 - 1.5 * f)), f * f * (-0.5 + 0.5 * f)], dr = (f: number) => [-0.5 + f * (2 - 1.5 * f), f * (-5 + 4.5 * f), 0.5 + f * (4 - 4.5 * f), f * (-1 + 1.5 * f)];
    for (let i = 0; i < k.n; i++) { let x = 0, y = 0, r = 0, a = 0, b = 0, e = 0;
      if (i < k.boned) for (let j = 0; j < 4; j++) { const w = k.part[i * 4 + j]; if (!w) continue; const m = k.bone[i * 4 + j] * 12, X = k.pos[i * 3], Y = k.pos[i * 3 + 1], Z = k.pos[i * 3 + 2], N = [k.nor[i * 3], k.nor[i * 3 + 1], k.nor[i * 3 + 2]]; x += w * (B[m] * X + B[m + 1] * Y + B[m + 2] * Z + B[m + 3]); y += w * (B[m + 4] * X + B[m + 5] * Y + B[m + 6] * Z + B[m + 7]); r += w * (B[m + 8] * X + B[m + 9] * Y + B[m + 10] * Z + B[m + 11]); a += w * (B[m] * N[0] + B[m + 1] * N[1] + B[m + 2] * N[2]); b += w * (B[m + 4] * N[0] + B[m + 5] * N[1] + B[m + 6] * N[2]); e += w * (B[m + 8] * N[0] + B[m + 9] * N[1] + B[m + 10] * N[2]); }
      else {
        const fine = k.bone[i * 4 + 1], u = k.part[i * 4] / fine, v = k.part[i * 4 + 1] / fine, gu = Math.min(nc - 2, Math.floor(u)), gv = Math.min(nr - 2, Math.floor(v)), wu = cr(u - gu), wv = cr(v - gv), du = dr(u - gu), dv = dr(v - gv), U = [0, 0, 0], V = [0, 0, 0], A = [0, 0, 0];
        for (let g = 0; g < 4; g++) for (let h = 0; h < 4; h++) { const n = (Math.max(0, Math.min(nr - 1, gv + g - 1)) * nc + Math.max(0, Math.min(nc - 1, gu + h - 1))) * 3; for (let d = 0; d < 3; d++) (A[d] += wu[h] * wv[g] * L[n + d]), (U[d] += du[h] * wv[g] * L[n + d]), (V[d] += wu[h] * dv[g] * L[n + d]); }
        const f = k.bone[i * 4 + 2] ? -1 : 1; let n0 = V[1] * U[2] - V[2] * U[1], n1 = V[2] * U[0] - V[0] * U[2], n2 = V[0] * U[1] - V[1] * U[0]; const l = Math.hypot(n0, n1, n2) || 1; (n0 *= f / l), (n1 *= f / l), (n2 *= f / l); (x = A[0] + 0.003 * n0), (y = A[1] + 0.003 * n1), (r = A[2] + 0.003 * n2), (a = n0), (b = n1), (e = n2);
      }
      // (the scene's z goes south)
      p[i * 3] = (o.at[0] + s * x + c * r) * z; p[i * 3 + 1] = (o.at[1] + y) * z; p[i * 3 + 2] = -(o.at[2] + c * x - s * r) * z; q[i * 3] = s * a + c * e; q[i * 3 + 1] = b; q[i * 3 + 2] = -(c * a - s * e); }
    P.needsUpdate = Q.needsUpdate = true; return o; } }
Object.assign(window, { Drawn, Figure, Mover, Bare, measured, Cloth, breeze, unpack, Body: Walker, Going: Goer, People, floor, grid, THREE, S, C, R, canvas, Shown, Walker, Goer, PARTY, Party, K, size(w: number, h: number) { R.setSize(w, h, false); C.aspect = w / h; C.updateProjectionMatrix(); }, look(from: [number, number, number], to: [number, number, number], fov = 24) { C.fov = fov; C.position.set(...from); C.lookAt(...to); C.updateProjectionMatrix(); }, draw() { R.render(S, C); } }); export type { Manner };

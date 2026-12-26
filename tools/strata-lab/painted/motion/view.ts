// A look at how they move, by itself: `node motion/view.mjs OUT --what=run`. Runs in a browser; `show(list, t, cam)` draws.
import * as THREE from "three";
import { Goer, PLAIN, type Manner, Walker } from "./stride";
import { bonesOf, skinOf } from "./skin";
import { PARTY, Party } from "../party";
import { unpack } from "./people";
import { Walker as Body } from "./body";
import { Goer as Going, People } from "./goer";
const canvas = document.createElement("canvas"), R = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true }), S = new THREE.Scene(), C = new THREE.PerspectiveCamera(24, 2, 0.1, 200); document.body.append(canvas);
S.background = new THREE.Color("#cfd8dc"); S.add(new THREE.HemisphereLight("#ffffff", "#8a8070", 2.2)); const sun = new THREE.DirectionalLight("#fff2dd", 2.4); sun.position.set(3, 6, 4); S.add(sun);
const grid = new THREE.GridHelper(400, 400, "#7a8a6a", "#a9b59a"); S.add(grid); const floor = new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: "#b9c4a4" })); floor.position.y = -0.004; S.add(floor);
const K = 1.3;
class Shown { mesh: THREE.Mesh; skin; constructor(public w: Pick<Walker, "pose" | "size">, name: string, detail = 2) { this.skin = skinOf(name, detail); const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(this.skin.pos), 3)); g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(this.skin.nor), 3)); g.setAttribute("color", new THREE.BufferAttribute(this.skin.col.map((v) => (v <= 0.04 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)), 3)); g.setIndex(new THREE.BufferAttribute(this.skin.idx, 1)); this.mesh = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); this.mesh.frustumCulled = false; S.add(this.mesh); }
  at(t: number) { const o = this.w.pose(t), B = bonesOf(o), k = this.skin, P = this.mesh.geometry.getAttribute("position") as THREE.BufferAttribute, Q = this.mesh.geometry.getAttribute("normal") as THREE.BufferAttribute, p = P.array as Float32Array, q = Q.array as Float32Array, s = Math.sin(o.yaw), c = Math.cos(o.yaw), z = this.w.size;
    for (let i = 0; i < k.n; i++) { let x = 0, y = 0, r = 0, a = 0, b = 0, e = 0; for (let j = 0; j < 4; j++) { const w = k.part[i * 4 + j]; if (!w) continue; const m = k.bone[i * 4 + j] * 12, X = k.pos[i * 3], Y = k.pos[i * 3 + 1], Z = k.pos[i * 3 + 2], U = k.nor[i * 3], V = k.nor[i * 3 + 1], W = k.nor[i * 3 + 2]; x += w * (B[m] * X + B[m + 1] * Y + B[m + 2] * Z + B[m + 3]); y += w * (B[m + 4] * X + B[m + 5] * Y + B[m + 6] * Z + B[m + 7]); r += w * (B[m + 8] * X + B[m + 9] * Y + B[m + 10] * Z + B[m + 11]); a += w * (B[m] * U + B[m + 1] * V + B[m + 2] * W); b += w * (B[m + 4] * U + B[m + 5] * V + B[m + 6] * W); e += w * (B[m + 8] * U + B[m + 9] * V + B[m + 10] * W); }
      // (the scene's z goes south)
      p[i * 3] = (o.at[0] + s * x + c * r) * z; p[i * 3 + 1] = (o.at[1] + y) * z; p[i * 3 + 2] = -(o.at[2] + c * x - s * r) * z; q[i * 3] = s * a + c * e; q[i * 3 + 1] = b; q[i * 3 + 2] = -(c * a - s * e); }
    P.needsUpdate = Q.needsUpdate = true; return o; } }
Object.assign(window, { unpack, Body, Going, People, floor, grid, THREE, S, C, R, canvas, Shown, Walker, Goer, PLAIN, PARTY, Party, K, size(w: number, h: number) { R.setSize(w, h, false); C.aspect = w / h; C.updateProjectionMatrix(); }, look(from: [number, number, number], to: [number, number, number], fov = 24) { C.fov = fov; C.position.set(...from); C.lookAt(...to); C.updateProjectionMatrix(); }, draw() { R.render(S, C); } }); export type { Manner };

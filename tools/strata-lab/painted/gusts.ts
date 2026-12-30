// The gusts round us, worked out once a frame: a map of how hard the wind blows at each place, now and half a second ago (trees lean a little late). Every blade of
// grass and every leaf used to work it out for itself, from four looks into a block of noise; most of a small machine's time went there. Further off than the map
// reaches, whoever asks still does.
import * as THREE from "three";
import { AIR, GUST } from "../concept/stage/wind";
import { Pass } from "./air";

/** `gustBox`: where the map begins (from the origin: x, and z south), and one over how far it goes. */
export const GUSTS = { gustMap: { value: null as THREE.Texture | null }, gustBox: { value: new THREE.Vector4(1e9, 1e9, 0, 0) } };
/** For a shader that has GUST: how hard it blows at a place in the scene (x, z) now, and half a second ago. */
export const NEARBY = `uniform sampler2D gustMap; uniform vec4 gustBox;
vec2 gustsAt(vec2 p) { vec2 u = (p - gustBox.xy) * gustBox.z; if (u.x > 0.004 && u.y > 0.004 && u.x < 0.996 && u.y < 0.996) return texture(gustMap, u).rg; return vec2(gustAt(p, windT), gustAt(p, windT - 0.5)); }`;
export class Gusts {
  private to?: THREE.WebGLRenderTarget;
  private pass = new Pass(
    `out vec4 o; in vec2 vUv; uniform vec4 box; ${GUST} void main() { vec2 p = box.xy + vUv / box.z; o = vec4(gustAt(p, windT), gustAt(p, windT - 0.5), 0.0, 1.0); }`,
    { ...AIR, box: GUSTS.gustBox },
    { glslVersion: THREE.GLSL3 },
  );
  /** `reach`: how far (m) from us it is to tell. */
  draw(r: THREE.WebGLRenderer, eye: THREE.Vector3, reach: number) {
    // (a metre to a point: the smallest gusts are two or three across)
    const n = reach > 140 ? 512 : 256,
      cell = (2 * reach) / n,
      whole = (v: number, o: number) => Math.floor((v + o) / cell) * cell - o;
    if (this.to?.width !== n) {
      this.to?.dispose();
      this.to = new THREE.WebGLRenderTarget(n, n, { type: THREE.HalfFloatType, format: THREE.RGFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
      GUSTS.gustMap.value = this.to.texture;
    }
    // (on whole steps in the world, so that it does not crawl under what reads it)
    GUSTS.gustBox.value.set(whole(eye.x - reach, AIR.here.value.x), whole(eye.z - reach, AIR.here.value.y), 1 / (2 * reach), 0);
    this.pass.run(r, this.to);
    r.setRenderTarget(null);
  }
}

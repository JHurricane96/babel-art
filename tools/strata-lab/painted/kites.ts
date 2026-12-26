// The kites over the town (concept/models/painted-kite.ts says what they look like and where they are at any moment). Each is tied to a post (`kitepost`, which a site has among its parts), and it goes with the wind that the clouds
// and the grass have. There are few of them, a few hundred points each, so they are worked out here and not on the card: a tenth of a millisecond a frame, and nothing at all where none is within sight.
import * as THREE from "three";
import { type Kite, POST_HIGH, kite } from "../concept/models/painted-kite";
import { EYE, flowing } from "../concept/stage/flow";
import { AIR } from "../concept/stage/wind";
import { lit } from "./air";

/** Where the post of one stands, from its site's middle (as the card has it: x, up, z); which it is, how long its string is (m), how large it is. */
export interface Tied { at: [number, number, number]; seed: number; long: number; size: number }
/** Something built, and where its middle stands on the card (works.ts). */
interface Built { site: { x: number; z: number; kites?: Tied[] }; u: { siteAt: { value: THREE.Vector3 } } }
interface Up { key: string; detail: number; k: Kite; mesh: THREE.Mesh; base: { value: THREE.Vector3 } }
/** As far as this they are drawn (m); from here on nearer, finer. */
const FAR = 1100, FINER = [230, 80];

export class Kites {
  group = new THREE.Group();
  on = true;
  private up: Up[] = [];
  private dummy?: Up;
  constructor(private sun = lit) {}
  private shape(o: Tied, detail: number): { k: Kite; g: THREE.BufferGeometry } {
    const k = kite(o.seed, { detail, long: o.long, size: o.size, to: Math.atan2(AIR.blow.value.y, AIR.blow.value.x), tied: POST_HIGH * o.size }), g = new THREE.BufferGeometry(), rest = new Float32Array(k.points * 3), nor = new Float32Array(k.points * 3);
    k.pose(0, rest, nor);
    for (const [n, a] of [["position", rest.slice()], ["before", rest.slice()], ["normal", nor]] as const) g.setAttribute(n, new THREE.BufferAttribute(a, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute("rest", new THREE.BufferAttribute(rest, 3)), g.setAttribute("color", new THREE.BufferAttribute(k.colors, 3)), g.setAttribute("open", new THREE.BufferAttribute(k.open, 1)), g.setIndex(new THREE.BufferAttribute(k.index, 1));
    return { k, g };
  }
  private made(key: string, o: Tied, detail: number): Up {
    const { k, g } = this.shape(o, detail), base = { value: new THREE.Vector3() };
    // (its points are written anew each frame; where they were in the last one the brushes ask)
    return { key, detail, k, base, mesh: flowing(g, { lit: this.sun, leafy: "0.55", uniforms: { base }, decl: "attribute vec3 before, rest; uniform vec3 base;", pose: "p = base + (was ? before : position); n = normal; a = rest;" }) };
  }
  private gone(u: Up) { this.group.remove(u.mesh), u.mesh.geometry.dispose(); for (const m of [u.mesh.material, u.mesh.customDepthMaterial, u.mesh.userData.facing, u.mesh.userData.moves] as (THREE.Material | undefined)[]) m?.dispose(); }
  /** While the page loads: something to make the shaders for (and then, without it, no more). */
  warm(on: boolean) { if (on && !this.dummy) this.group.add((this.dummy = this.made("", { at: [0, 0, 0], seed: 0, long: 1, size: 0.001 }, 0)).mesh); else if (!on && this.dummy) this.gone(this.dummy), (this.dummy = undefined); }
  step(all: readonly Built[]) {
    const e = EYE.value, next: Up[] = [], was = this.up;
    if (this.on) for (const { site, u: { siteAt } } of all) for (let i = 0; i < (site.kites?.length ?? 0); i++) {
      const o = site.kites![i], x = siteAt.value.x + o.at[0], y = siteAt.value.y + o.at[1], z = siteAt.value.z + o.at[2], d = Math.hypot(x - e.x, y + 0.7 * o.long - e.y, z - e.z); if (d > FAR) continue;
      const key = `${site.x.toFixed(1)}:${site.z.toFixed(1)}:${i}`; let u = was.find((w) => w.key === key);
      // (a little further out before it is made plainer again, or it would change to and fro at the very distance)
      const have = u?.detail ?? -1, detail = d < FINER[1] * (have === 2 ? 1.15 : 1) ? 2 : d < FINER[0] * (have >= 1 ? 1.15 : 1) ? 1 : 0;
      if (!u) u = this.made(key, o, detail); else if (have !== detail) { const { k, g } = this.shape(o, detail); u.mesh.geometry.dispose(), (u.mesh.geometry = g), (u.k = k), (u.detail = detail); }
      const a = u.mesh.geometry.attributes as Record<string, THREE.BufferAttribute>; u.base.value.set(x, y, z);
      const fresh = have !== detail; if (!fresh) (a.before.array as Float32Array).set(a.position.array as Float32Array);
      u.k.pose(AIR.windT.value, a.position.array as Float32Array, a.normal.array as Float32Array, [e.x - x, e.y - y, e.z - z]); if (fresh) (a.before.array as Float32Array).set(a.position.array as Float32Array);
      a.position.needsUpdate = a.before.needsUpdate = a.normal.needsUpdate = true;
      next.push(u);
    }
    for (const u of was) if (!next.includes(u)) this.gone(u);
    for (const u of next) if (!u.mesh.parent) this.group.add(u.mesh);
    this.up = next;
  }
}

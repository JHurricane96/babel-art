// The bands along the fields' edges (rims.ts), as they are drawn: squares of the land round us, asked of the workers while they are still some way off, painted by the land's own shader. The land leaves out what lies under them as
// far as all of them are there (`edged`), and they rise out of it over the last third of that way.
import * as THREE from "three";
import { LAND } from "./ground";
import type { Rim } from "./rims";

const SIZE = 32,
  /** As far as they are drawn (m); and near by with more points along and across. */
  FAR = 96,
  FINE = 24;
interface Square { mesh?: THREE.Mesh; at?: THREE.InstancedBufferAttribute; x: number; z: number; fine: boolean; asked: boolean; here: boolean; next?: boolean }
export class Edges {
  private all = new Map<string, Square>();
  private reach = 0;
  private was?: [number, number];
  private of = -1;
  /** How many triangles they have. */
  drawn = 0;
  constructor(private land: THREE.Mesh, private ask: (x0: number, z0: number, size: number, fine: boolean, stale: () => boolean) => Promise<Rim | undefined>, /** Whether any field may lie there at all. */ private any: (x: number, z: number, size: number) => boolean) {}
  /** `x`, `z`: where we are (world). `origin`: the scene's. The faster we go, the further ahead it is asked for. */
  aim(x: number, z: number, origin: { x: number; z: number }, dt: number, changes: number) {
    const go = dt > 0 && this.was ? Math.min(60, Math.hypot(x - this.was[0], z - this.was[1]) / dt) : 0;
    this.was = [x, z];
    // (another laying of the land may know of fields where the last had not come to yet)
    if (changes !== this.of) { this.of = changes; for (const s of this.all.values()) if (!s.mesh && !s.asked) s.here = false; }
    const ahead = FAR + 24 + Math.min(90, 1.5 * go), wanted = new Set<string>();
    let ready = FAR;
    for (let c = Math.floor((x - ahead) / SIZE); c <= (x + ahead) / SIZE; c++)
      for (let r = Math.floor((z - ahead) / SIZE); r <= (z + ahead) / SIZE; r++) {
        const x0 = c * SIZE, z0 = r * SIZE, off = Math.hypot(Math.max(x0 - x, 0, x - x0 - SIZE), Math.max(z0 - z, 0, z - z0 - SIZE));
        if (off > ahead) continue;
        const key = `${c},${r}`, fine = off < FINE;
        wanted.add(key);
        let s = this.all.get(key);
        if (!s) this.all.set(key, (s = { x: x0, z: z0, fine, asked: false, here: false }));
        if (!s.asked && (!s.here || (fine && !s.fine))) this.get(key, s, fine);
        if (!s.here) ready = Math.min(ready, off);
      }
    for (const [key, s] of this.all) if (!wanted.has(key)) this.drop(s), this.all.delete(key);
    // (it widens unhurried, and is never wider than what is there)
    this.reach = Math.min(ready, this.reach + 40 * dt);
    LAND.edged.value.set(x - origin.x, z - origin.z, this.reach, 0);
    this.drawn = 0;
    for (const s of this.all.values())
      if (s.mesh) {
        s.at!.setXYZW(0, s.x + SIZE / 2 - origin.x, s.z + SIZE / 2 - origin.z, 1, -2), (s.at!.needsUpdate = true);
        s.mesh.visible = Math.hypot(Math.max(s.x - x, 0, x - s.x - SIZE), Math.max(s.z - z, 0, z - s.z - SIZE)) < this.reach;
        if (s.mesh.visible) this.drawn += s.mesh.geometry.index!.count / 3;
      }
  }
  /** For a check: whether any is still to come. */
  busy = () => [...this.all.values()].some((s) => s.asked);
  /** For a still picture: at once as wide as what is there. */
  settle() { this.reach = FAR; }
  /** The land is another one, or lies elsewhere. */
  clear() { for (const s of this.all.values()) this.drop(s); this.all.clear(); this.reach = LAND.edged.value.z = 0; }
  private drop(s: Square) { if (s.mesh) this.land.remove(s.mesh), s.mesh.geometry.dispose(); s.mesh = undefined; }
  private get(key: string, s: Square, fine: boolean) {
    if (!this.any(s.x, s.z, SIZE)) return void (s.here = true), void (s.fine = true);
    s.asked = true;
    this.ask(s.x, s.z, SIZE, fine, () => this.all.get(key) !== s).then((b) => {
      s.asked = false;
      if (this.all.get(key) !== s) return;
      this.drop(s);
      (s.here = true), (s.fine = fine);
      if (!b) return void (s.fine = true);
      const g = new THREE.InstancedBufferGeometry();
      s.at = new THREE.InstancedBufferAttribute(new Float32Array(4), 4);
      g.setAttribute("position", new THREE.BufferAttribute(b.pos, 3));
      g.setAttribute("rimN", new THREE.BufferAttribute(b.nor, 4, true));
      g.setAttribute("patchAt", s.at);
      g.setIndex(new THREE.BufferAttribute(b.idx, 1));
      g.instanceCount = 1;
      s.mesh = new THREE.Mesh(g, this.land.material);
      (s.mesh.frustumCulled = false), (s.mesh.receiveShadow = true), (s.mesh.renderOrder = 6.9); // (before the land, so that what lies under it need not be painted)
      this.land.add(s.mesh);
    }, () => (s.asked = false));
  }
}

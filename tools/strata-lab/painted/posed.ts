// The poses of people and animals, worked out once a picture. Where a point of them is takes long to say: it lies between four moments of a clip or hangs on four bones, is drawn out behind by its speed, and so is looked up three times over.
// It was asked in the sharp shadows, the far ones, the picture, its reflection, and twice in what tells the brushes how things move: some fifteen times for each corner of each triangle. That last step alone was 16 to 23 of a phone's 100 to 136 ms.
// So first every point of every one of them is put into a picture of its own, one after another: where it is, which way it faces, and where it was a frame ago. All who draw them read it there.
import * as THREE from "three";

/** So many points to a row. */
const WIDE = 1024;
/** What a shader says to read a point (`posedAt` begins at the band's own first one): in the place of what works it out. */
export const POSED = `uniform highp sampler2D posedP, posedN, posedQ; uniform int posedAt;
  ivec2 posedOf(int n){ int i = posedAt + gl_InstanceID * n + gl_VertexID; return ivec2(i % ${WIDE}, i / ${WIDE}); }`;
/** One who has poses: her points, how many there are, and how many like her. */
export interface Poser { points: THREE.Points; n: () => number; many: () => number; at: THREE.IUniform<number> }

export class Posed {
  private t = new THREE.WebGLRenderTarget(WIDE, 64, { count: 3, type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false, depthBuffer: false });
  private scene = Object.assign(new THREE.Scene(), { name: "poses" });
  private cam = new THREE.Camera();
  private all: Poser[] = [];
  readonly uniforms = { posedP: { value: this.t.textures[0] as THREE.Texture }, posedN: { value: this.t.textures[1] as THREE.Texture }, posedQ: { value: this.t.textures[2] as THREE.Texture } };
  /** `pose`: the shader's own text, with `pose(was, p, n, a)`. */
  add(g: THREE.InstancedBufferGeometry, pose: string, uniforms: Record<string, THREE.IUniform>, n: () => number): THREE.IUniform<number> {
    const at = { value: 0 },
      own = new THREE.InstancedBufferGeometry(),
      m = new THREE.ShaderMaterial({
        glslVersion: THREE.GLSL3, blending: THREE.NoBlending, depthTest: false, depthWrite: false,
        uniforms: { ...uniforms, posedAt: at, posedHigh: this.high },
        vertexShader: `${pose} uniform int posedAt, posedHigh; flat out vec4 oP, oN, oQ;
          void main(){ vec3 p, n, a, q, m, b; pose(false, p, n, a); oP = vec4(p, wetK); oN = vec4(n, 0.0); pose(true, q, m, b); oQ = vec4(q, 0.0);
            int i = posedAt + gl_InstanceID * points + gl_VertexID; gl_PointSize = 1.0; gl_Position = vec4((vec2(i % ${WIDE}, i / ${WIDE}) + 0.5) / vec2(${WIDE}.0, float(posedHigh)) * 2.0 - 1.0, 0.0, 1.0); }`,
        fragmentShader: "precision highp float; flat in vec4 oP, oN, oQ; layout(location = 0) out vec4 o0; layout(location = 1) out vec4 o1; layout(location = 2) out vec4 o2; void main(){ o0 = oP; o1 = oN; o2 = oQ; }",
      }),
      points = new THREE.Points(own, m);
    points.frustumCulled = false;
    // (the band's own points and places, without the triangles: so each point comes once)
    points.userData.of = g;
    this.scene.add(points);
    this.all.push({ points, n, many: () => g.instanceCount, at });
    return at;
  }
  /** While the page loads: what its shader is to be made for. */
  foreseen(f: (o: THREE.Points, s: THREE.Scene, c: THREE.Camera, to: THREE.WebGLRenderTarget) => void) {
    if (this.all.length) f(this.all[0].points, this.scene, this.cam, this.t);
  }
  private high = { value: 64 };
  /** Work them out, for this picture: after all have been told where they are, and before anything draws them. */
  run(r: THREE.WebGLRenderer) {
    let i = 0;
    for (const p of this.all) {
      const k = p.many(), n = p.n();
      if (!(p.points.visible = k > 0)) continue;
      const own = p.points.geometry as THREE.InstancedBufferGeometry, of = p.points.userData.of as THREE.InstancedBufferGeometry;
      if (own.attributes.position !== of.attributes.position) for (const [name, a] of Object.entries(of.attributes)) own.setAttribute(name, a);
      own.instanceCount = k;
      own.setDrawRange(0, n);
      p.at.value = i;
      i += k * n;
    }
    if (!i) return;
    const rows = Math.ceil(i / WIDE);
    if (rows > this.t.height) this.t.setSize(WIDE, (this.high.value = 32 * Math.ceil((rows * 1.25) / 32)));
    const to = r.getRenderTarget(), dirty = r.shadowMap.needsUpdate, clear = r.autoClear;
    r.shadowMap.needsUpdate = r.autoClear = false;
    r.setRenderTarget(this.t);
    r.render(this.scene, this.cam);
    r.setRenderTarget(to);
    (r.shadowMap.needsUpdate = dirty), (r.autoClear = clear);
  }
}

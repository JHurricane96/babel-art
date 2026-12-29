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
export interface Poser { points: THREE.Points; fields: THREE.Mesh; n: () => number; many: () => number; at: THREE.IUniform<number> }

/** What each one of them has of its own, that its poses hang on. */
const EACH = ["s0", "s1", "s2", "q0", "q2", "second", "mine", "fade"];
/** One of them as the rows its points fill: what is left of the first row, the whole ones, and the start of the last. Each point of the picture there is one of hers, and works itself out. */
function field(pose: string, uniforms: Record<string, THREE.IUniform>) {
  const swap = (s: string, a: string, b: string) => { if (!s.includes(a)) throw new Error(`the poses' shader has no ${a}`); return s.replaceAll(a, b); },
    attrs = "attribute vec4 s0, s1, s2, q0, q2, second, mine; attribute vec3 hue; attribute vec2 flow; attribute float fade; varying vec2 vFade;",
    seven = EACH.slice(0, 7),
    text = swap(swap(pose, attrs, `flat in vec4 ${seven.map((k) => "o_" + k).join(", ")}; flat in float o_fade; ${EACH.map((k) => `\n#define ${k} o_${k}`).join("")}\nvec2 flow, vFade; int nthP;`), "gl_VertexID", "nthP").replaceAll("gl_InstanceID", "nthO") /* (which of them: a herd on skeletons has the bones of all in one picture) */,
    g = new THREE.InstancedBufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([0, 1, 2].flatMap((k) => [k, 0, 0, k, 1, 0, k, 1, 1, k, 0, 0, k, 1, 1, k, 0, 1]), 3));
  const o = new THREE.Mesh(g, new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, blending: THREE.NoBlending, depthTest: false, depthWrite: false, side: THREE.DoubleSide, uniforms,
    vertexShader: `attribute vec4 ${seven.join(", ")}; attribute float fade; flat out vec4 ${seven.map((k) => "o_" + k).join(", ")}; flat out float o_fade; flat out int first, nthO; uniform int points, posedAt, posedHigh;
      void main(){ ${EACH.map((k) => `o_${k} = ${k};`).join(" ")} nthO = gl_InstanceID; first = posedAt + gl_InstanceID * points; int last = first + points - 1, a = first / ${WIDE}, b = last / ${WIDE}, k = int(position.x + 0.5); ivec4 r = ivec4(0);
        if (k == 0) r = ivec4(first % ${WIDE}, a, a == b ? last % ${WIDE} + 1 : ${WIDE}, a + 1); else if (k == 1 && b > a + 1) r = ivec4(0, a + 1, ${WIDE}, b); else if (k == 2 && b > a) r = ivec4(0, b, last % ${WIDE} + 1, b + 1);
        gl_Position = vec4(mix(vec2(r.xy), vec2(r.zw), position.yz) / vec2(${WIDE}.0, float(posedHigh)) * 2.0 - 1.0, 0.0, 1.0); }`,
    fragmentShader: `precision highp float; precision highp int; flat in int first, nthO; ${text} uniform highp sampler2D flowOf; layout(location = 0) out vec4 o0; layout(location = 1) out vec4 o1; layout(location = 2) out vec4 o2;
      void main(){ nthP = int(gl_FragCoord.y) * ${WIDE} + int(gl_FragCoord.x) - first; flow = texelFetch(flowOf, ivec2(nthP % ${WIDE}, nthP / ${WIDE}), 0).xy; vec3 p, n, a, q, m, b; pose(false, p, n, a); o0 = vec4(p, wetK); o1 = vec4(n, 0.0); pose(true, q, m, b); o2 = vec4(q, 0.0); }`,
  }));
  o.frustumCulled = false;
  return o;
}
/** A corner's `flow` as such a picture. */
export function flowPicture(flow: Float32Array) {
  const n = flow.length / 2, d = new Float32Array(WIDE * Math.ceil(n / WIDE) * 4);
  for (let i = 0; i < n; i++) (d[i * 4] = flow[i * 2]), (d[i * 4 + 1] = flow[i * 2 + 1]);
  const t = new THREE.DataTexture(d, WIDE, Math.ceil(n / WIDE), THREE.RGBAFormat, THREE.FloatType);
  t.needsUpdate = true;
  return t;
}

export class Posed {
  private t = new THREE.WebGLRenderTarget(WIDE, 64, { count: 3, type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false, depthBuffer: false });
  private scene = Object.assign(new THREE.Scene(), { name: "poses" });
  private cam = new THREE.Camera();
  private all: Poser[] = [];
  readonly uniforms = { posedP: { value: this.t.textures[0] as THREE.Texture }, posedN: { value: this.t.textures[1] as THREE.Texture }, posedQ: { value: this.t.textures[2] as THREE.Texture } };
  /** Each point by itself in the picture (true), or as corners are worked out (false)? A chip that draws in tiles may work a corner out once for each of them, and once before to see where it goes; a point of the picture it works out once. */
  byPoint = false;
  /** `pose`: the shader's own text, with `pose(was, p, n, a)`; `flow`: what each corner has of that name, as a picture. */
  add(g: THREE.InstancedBufferGeometry, pose: string, uniforms: Record<string, THREE.IUniform>, n: () => number, flow: THREE.IUniform<THREE.Texture | null>): THREE.IUniform<number> {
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
    const fields = field(pose, { ...uniforms, posedAt: at, posedHigh: this.high, flowOf: flow });
    fields.userData.of = g;
    this.scene.add(fields);
    this.all.push({ points, fields, n, many: () => g.instanceCount, at });
    return at;
  }
  /** While the page loads: what its shader is to be made for. */
  foreseen(f: (o: THREE.Points | THREE.Mesh, s: THREE.Scene, c: THREE.Camera, to: THREE.WebGLRenderTarget) => void) {
    if (this.all.length) f(this.byPoint ? this.all[0].fields : this.all[0].points, this.scene, this.cam, this.t);
  }
  private high = { value: 64 };
  /** Work them out, for this picture: after all have been told where they are, and before anything draws them. */
  run(r: THREE.WebGLRenderer) {
    let i = 0;
    for (const p of this.all) {
      const k = p.many(), n = p.n();
      p.points.visible = k > 0 && !this.byPoint;
      p.fields.visible = k > 0 && this.byPoint;
      if (!k) continue;
      const as = this.byPoint ? p.fields : p.points, own = as.geometry as THREE.InstancedBufferGeometry, of = as.userData.of as THREE.InstancedBufferGeometry;
      if (this.byPoint) for (const name of EACH) own.attributes[name] ?? own.setAttribute(name, of.attributes[name]);
      else if (own.attributes.position !== of.attributes.position) for (const [name, a] of Object.entries(of.attributes)) own.setAttribute(name, a);
      own.instanceCount = k;
      if (!this.byPoint) own.setDrawRange(0, n);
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

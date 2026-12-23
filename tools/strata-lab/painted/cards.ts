// Trees and low things far off, on a small screen: each a flat picture of itself that faces us, two triangles where the far version has 230. At 324 lines a tree of ten metres
// is five points high at 600 m, and a chip lights at least four points for every triangle that touches one: a wood of 4,000 far trees was a million triangles, and every point
// of it was lit many times over (Adreno 640, 2026-12-23). The pictures are taken when a kind has been made: its colours, which way it faces and how open it is to the sky, so
// that the day's light falls on it as on the rest.
import * as THREE from "three";
import { EYE, flowing } from "../concept/stage/flow";
import { VN3 } from "../concept/stage/wind";

const SLOT = 64,
  ACROSS = 32,
  DOWN = 32,
  /** From how many sides each is taken (over half a turn: from behind it is the other way round), next to each other. */
  SIDES = 8,
  /** Points round each that stay empty, so that the next one does not show at its edge when it is drawn small; and how much smaller it may be drawn (halvings). */
  ROOM = 3,
  LEAST = 3;
/** Where a kind's pictures are, and what they show: half their width, and from where to where up (of a tree 1 high). */
export interface Slot { u: number; v: number; wide: number; low: number; high: number }
/** Whose pictures they are: whether any of it is to be seen now, and how to tell it that they are gone. */
export interface Owner { seen: () => boolean; lost: () => void }
export class Pictures {
  private to = new THREE.WebGLRenderTarget(SLOT * ACROSS, SLOT * DOWN, { count: 2, generateMipmaps: false, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
  private owners: (Owner | undefined)[] = Array((ACROSS * DOWN) / SIDES).fill(undefined);
  private next = 0;
  private begun = false;
  private stale = false;
  private scene = new THREE.Scene();
  private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -8, 8);
  private m = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    side: THREE.DoubleSide,
    vertexShader: "in vec3 color; in vec4 more; out vec3 c, n; out float o; void main() { c = color; n = mat3(modelMatrix) * normal; o = more.z; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    // (times how much there is, which is all or nothing here, so that what is empty does not darken the edges when it is drawn smaller. Colours by their roots: they are dark, and there are but 256 steps)
    fragmentShader: "in vec3 c, n; in float o; layout(location = 0) out vec4 o0; layout(location = 1) out vec4 o1; void main() { o0 = vec4(sqrt(c), 1.0); o1 = vec4(normalize(n) * 0.5 + 0.5, o); }",
  });
  constructor(private r: THREE.WebGLRenderer) {}
  get colour() {
    return this.to.textures[0];
  }
  get faces() {
    return this.to.textures[1];
  }
  /** Take pictures of a shape, from its sides. If there is no room left, in the place of one that is not to be seen; nothing if there is none. */
  take(g: THREE.BufferGeometry, owner: Owner): Slot | undefined {
    const O = this.owners;
    let at = -1;
    for (let i = 0; i < O.length && at < 0; i++) {
      const q = (this.next + i) % O.length;
      if (!O[q] || !O[q]!.seen()) at = q;
    }
    if (at < 0) return undefined;
    O[at]?.lost();
    O[at] = owner;
    this.next = (at + 1) % O.length;
    const P = g.getAttribute("position").array,
      x = (at * SIDES) % ACROSS,
      y = Math.floor((at * SIDES) / ACROSS);
    let wide = 0.0001, low = 0, high = 0.01;
    for (let i = 0; i < P.length; i += 3) (wide = Math.max(wide, P[i] * P[i] + P[i + 2] * P[i + 2])), (low = Math.min(low, P[i + 1])), (high = Math.max(high, P[i + 1]));
    wide = Math.sqrt(wide);
    const mesh = new THREE.Mesh(new THREE.BufferGeometry(), this.m),
      r = this.r,
      to = this.to,
      was = { to: r.getRenderTarget(), clear: r.autoClear, dirty: r.shadowMap.needsUpdate, colour: r.getClearColor(new THREE.Color()), alpha: r.getClearAlpha() };
    for (const k of ["position", "normal", "color", "more"]) mesh.geometry.setAttribute(k, g.getAttribute(k));
    mesh.geometry.setIndex(g.index);
    mesh.frustumCulled = false;
    this.scene.add(mesh);
    Object.assign(this.cam, { left: -wide, right: wide, top: high, bottom: low });
    this.cam.updateProjectionMatrix();
    r.shadowMap.needsUpdate = false;
    r.autoClear = false;
    r.setClearColor(0, 0);
    const box = (x: number, y: number, w: number, h: number) => (to.viewport.set(x, y, w, h), to.scissor.copy(to.viewport), (to.scissorTest = true), r.setRenderTarget(to));
    if (!this.begun) (this.begun = true), box(0, 0, SLOT * ACROSS, SLOT * DOWN), r.clear();
    // (another's may have been here, and its depths)
    box(x * SLOT, y * SLOT, SLOT * SIDES, SLOT), r.clear();
    for (let k = 0; k < SIDES; k++) {
      mesh.rotation.y = (-k * Math.PI) / SIDES;
      box((x + k) * SLOT + ROOM, y * SLOT + ROOM, SLOT - 2 * ROOM, SLOT - 2 * ROOM);
      r.render(this.scene, this.cam);
    }
    this.scene.remove(mesh);
    r.setClearColor(was.colour, was.alpha);
    r.setRenderTarget(was.to);
    r.autoClear = was.clear;
    r.shadowMap.needsUpdate = was.dirty;
    this.stale = true;
    return { u: (x * SLOT + ROOM) / (SLOT * ACROSS), v: (y * SLOT + ROOM) / (SLOT * DOWN), wide, low, high };
  }
  /** Some have been taken: make them ready to be drawn smaller, all at once. */
  done() {
    if (!this.stale) return;
    this.stale = false;
    const gl = this.r.getContext() as WebGL2RenderingContext;
    for (const t of this.to.textures) {
      this.r.state.bindTexture(gl.TEXTURE_2D, (this.r.properties.get(t) as { __webglTexture: WebGLTexture }).__webglTexture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, LEAST);
      gl.generateMipmap(gl.TEXTURE_2D);
    }
    this.r.state.unbindTexture();
  }
}
const SIZE = `vec2(${((SLOT - 2 * ROOM) / (SLOT * ACROSS)).toFixed(6)}, ${((SLOT - 2 * ROOM) / (SLOT * DOWN)).toFixed(6)})`;
/** How many points of the picture make a unit at a distance of 1 (main.ts, `resize`). */
export const LINES = { value: 1 };
/** How much finer than the points of the screen a picture is read (halvings), and how much harder its edge is made. */
export const CRISP = { value: new THREE.Vector2(1, 1.6) };
/** All of one wood's (or of what stands low): one draw. */
export class Cards {
  mesh: THREE.Mesh;
  band = new THREE.Vector4();
  /** The way to the sun. */
  sun = { value: new THREE.Vector3(0, 1, 0) };
  /** Whether a point of the picture has several samples. */
  private many = { value: 1 };
  private g = new THREE.InstancedBufferGeometry();
  private room = 0;
  n = 0;
  constructor(
    public pics: Pictures,
    fading: <M extends THREE.Material>(m: M) => M,
  ) {
    const g = this.g;
    g.setAttribute("position", new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(12).fill(1), 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.instanceCount = 0;
    this.mesh = flowing(g, {
      leafy: "1.0",
      shadow: false,
      uniforms: { eyeAt: EYE, band: { value: this.band }, cardC: { value: pics.colour }, cardN: { value: pics.faces }, lines: LINES, crisp: CRISP, toSun: this.sun, many: this.many },
      // card: its pictures' place, half their width, its foot; how: its top, its own line (Wood's `turn.w`), and how the wind moves it (0: not); turn: how it stands
      decl: `attribute vec4 stand, card; attribute vec3 how, hue; attribute vec2 turn; uniform vec4 band; uniform vec3 eyeAt; uniform float lines; uniform vec2 crisp; uniform vec3 toSun; varying vec2 vFade; varying vec3 vCard, vFace, vOut; varying vec2 vOn;`,
      pose: `vec3 f = vec3(eyeAt.x - stand.x, 0.0, eyeAt.z - stand.z); float d = length(f); f /= max(d, 0.01); vec3 r = vec3(f.z, 0.0, -f.x); float y = mix(card.w, how.x, position.y), h = clamp(y, 0.0, 1.25);
        // (which of its sides we see: the fragments choose)
        vFace = vec3(f.x, f.z, atan(turn.x * f.x - turn.y * f.z, turn.y * f.x + turn.x * f.z) * ${(SIDES / Math.PI).toFixed(6)}); vOn = vec2(position.x, position.y);
        n = f; a = stand.xyz + (r * position.x * card.z + vec3(0.0, y, 0.0)) * stand.w; p = a;
        // (it leans as the far versions of trees do, plants.ts, AFAR)
        if (how.z > 0.0) { float H = stand.w, top = 0.075 * H * h * sqrt(h), swing = sin(6.2832 / (1.5 + 0.095 * H) * T + how.z * 6.2832), front = vn3(vec3((dot(stand.xz + here, blow) - (T - 0.5) * 15.0) / 21.0, dot(stand.xz + here, vec2(-blow.y, blow.x)) / 52.0, T * 0.06 + 3.0)), g = gust * (0.12 + 0.72 * smoothstep(0.24, 0.78, front));
          p.xz += blow * top * (g * (0.7 + 0.42 * swing) + 0.12 * gust * swing); }
        vFade = vec2(smoothstep(band.x, band.y, d / how.y), smoothstep(band.z, band.w, d / (band.w > 1400.0 ? 1.0 : how.y)));
        vCard = vec3(card.xy, clamp(log2(${(SLOT - 2 * ROOM).toFixed(1)} * max(d, 1.0) / (lines * stand.w * (how.x - card.w))) - crisp.x, 0.0, ${LEAST.toFixed(1)})); vOut = toSun * card.z * stand.w * 1.1;`,
      tint: "vColor.rgb = hue;",
      lit: (m) => {
        fading(m);
        const was = m.onBeforeCompile;
        // (as much of a point as its picture covers, by samples: a thin trunk is faint, and not here and there. Its edge is made harder than the picture has it, which is read between its points: a tree would be stouter than it is)
        m.alphaToCoverage = true;
        m.onBeforeCompile = (sh, r) => {
          was.call(m, sh, r);
          // Shadows fall on the side of it that is to the sun, not on the middle of it, where the picture stands: there it would be in its own
          if (!sh.vertexShader.includes("#include <worldpos_vertex>")) throw new Error("three's shader has no place in the world");
          sh.vertexShader = sh.vertexShader.replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\n#ifdef USE_SHADOWMAP\n worldPosition.xyz += vOut;\n#endif");
          const swap = (a: string, b: string) => {
            if (!sh.fragmentShader.includes(a)) throw new Error(`the stage's leaves are lit another way now: no ${a}`);
            sh.fragmentShader = sh.fragmentShader.replace(a, b);
          };
          swap("varying float vOpen;", "float vOpen = 1.0; uniform sampler2D cardC, cardN; uniform float many; uniform vec2 crisp; varying vec3 vCard, vFace, vOut; varying vec2 vOn;");
          swap("* vViewPosition );\n", "* vViewPosition + vOut );\n");
          // (what is dissolving is left out first; then where there is nothing of it: with but one sample by a grain, or thin crowns would be gone when they are drawn small)
          swap("|| grain < vFade.y) discard;", `|| grain < vFade.y) discard;
 // (it goes over from one of its sides to the next by the grain too, over a tenth of the way: else it would turn in one frame as we go past it)
 float side = floor(vFace.z + 0.5 + 0.1 * (grain - 0.5)), round1 = 1.0; if (side < 0.0) { side += ${SIDES.toFixed(1)}; round1 = -1.0; } if (side > ${(SIDES - 0.5).toFixed(1)}) { side -= ${SIDES.toFixed(1)}; round1 = -round1; }
 vec2 at4 = vCard.xy + vec2(side * ${(1 / ACROSS).toFixed(6)}, 0.0) + vec2(0.5 + 0.5 * vOn.x * round1, vOn.y) * ${SIZE}; vec4 c4 = textureLod(cardC, at4, vCard.z); if (c4.a < mix(0.3 + 0.35 * grain, 0.1, many)) discard; vec4 n4 = textureLod(cardN, at4, vCard.z); vec3 leaf = c4.rgb / c4.a, own = n4.rgb / c4.a * 2.0 - 1.0; leaf *= leaf; vOpen = n4.a / c4.a; c4.a = clamp((c4.a - 0.5) * crisp.y + 0.5, 0.0, 1.0); own.x *= round1; own = vec3(vFace.y * own.x + vFace.x * own.z, own.y, -vFace.x * own.x + vFace.y * own.z);`);
          swap("normalize( vNormal )", "normalize( ( viewMatrix * vec4( own, 0.0 ) ).xyz )");
          swap("#include <color_fragment>", "#include <color_fragment>\n diffuseColor.rgb *= leaf; diffuseColor.a = c4.a;");
        };
        return m;
      },
    });
    delete this.mesh.userData.moves;
    this.mesh.castShadow = false;
    this.mesh.onBeforeRender = (r) => void (this.many.value = r.getRenderTarget()?.samples ? 1 : 0);
  }
  /** Fill it with so many, as `put` says of each: where it stands (4), its pictures and shape (4), how (3), how it is turned (2), its hue (3). */
  tell(n: number, put: (stand: Float32Array, card: Float32Array, how: Float32Array, turn: Float32Array, hue: Float32Array) => void) {
    const g = this.g;
    this.n = n;
    if (n > this.room) {
      this.room = Math.ceil(n * 1.4) + 64;
      (g as { _maxInstanceCount?: number })._maxInstanceCount = undefined;
      for (const [name, c] of [["stand", 4], ["card", 4], ["how", 3], ["turn", 2], ["hue", 3]] as const) g.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(this.room * c), c).setUsage(THREE.DynamicDrawUsage));
    }
    g.instanceCount = n;
    this.mesh.visible = n > 0;
    if (!n) return;
    const at = ["stand", "card", "how", "turn", "hue"].map((k) => g.getAttribute(k) as THREE.InstancedBufferAttribute);
    const [a, b, c, d, e] = at.map((x) => x.array as Float32Array);
    put(a, b, c, d, e);
    for (const x of at) this.sent(x, n);
  }
  private sent(x: THREE.InstancedBufferAttribute, n: number) {
    x.clearUpdateRanges();
    x.addUpdateRange(0, n * x.itemSize);
    x.needsUpdate = true;
  }
  /** The origin has moved by so much. */
  moved(dx: number, dz: number) {
    if (!this.n) return;
    const x = this.g.getAttribute("stand") as THREE.InstancedBufferAttribute,
      A = x.array as Float32Array;
    for (let a = 0; a < this.n * 4; a += 4) (A[a] -= dx), (A[a + 2] += dz);
    this.sent(x, this.n);
  }
}
void VN3;

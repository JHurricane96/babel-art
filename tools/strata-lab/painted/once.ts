// The ground painted once for each point of the picture. Its triangles are often smaller than a point, and each point has four samples: a chip works out the colour anew for every triangle that touches one, for squares of two by
// two points at a time. On a phone that was some six times the work (the ground was 100 of 234 ms, its shape alone 6). So first only its shape is drawn: where in the world each point lies. Then the paint is worked out for that,
// once. And then the shape again, into the picture, with its samples: each takes the paint of its own point, or, along an edge, of that neighbour which lies as far off as it does itself.
import * as THREE from "three";

const swap = (s: string, a: string, b: string) => {
  if (!s.includes(a)) throw new Error(`the ground's shader has no ${a.slice(0, 60)}`);
  return s.replace(a, b);
};
export class Once {
  /** Where each point lies: x, height, z; and how much the height changes from one point to the next, with what kind of patch it is (`KINDS`). */
  private where = new THREE.WebGLRenderTarget(1, 1, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false });
  /** Its colour in this light; and how far off it is (m; 0: no ground there). */
  private paint = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false, depthBuffer: false });
  private shape: THREE.ShaderMaterial;
  /** What the ground is drawn with in the picture. */
  taking: THREE.ShaderMaterial;
  private shapes = Object.assign(new THREE.Scene(), { name: "ground: where each point lies" });
  private quad: THREE.Mesh;
  private room = Object.assign(new THREE.Scene(), { name: "ground: its paint" });
  /** `land`: the vertex shader's `placed()`; `gives`: how it gives way in depth; `full`: the ground's own material, all of it. */
  constructor(land: string, gives: string, uniforms: Record<string, THREE.IUniform>, full: THREE.Material) {
    const vertexShader = `${land}void main() { vec3 transformed = placed(); vAt = transformed; vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0); gl_Position = projectionMatrix * mvPosition;${gives} }`;
    this.shape = new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader: "varying vec3 vAt; varying float vBed, vBelow; void main() { gl_FragColor = vec4(vAt, 8192.0 * (1.0 + step(0.5, vBed) + 2.0 * step(0.5, vBelow)) + min(fwidth(vAt.y), 8000.0)); }" });
    this.taking = new THREE.ShaderMaterial({
      uniforms: { ...uniforms, paintT: { value: this.paint.texture } },
      vertexShader,
      fragmentShader: `uniform sampler2D paintT; varying vec3 vAt;
        void main() { ivec2 p = ivec2(gl_FragCoord.xy), most = textureSize(paintT, 0) - 1; float d = distance(vAt, cameraPosition); vec4 c = texelFetch(paintT, p, 0); float off = c.a > 0.0 ? abs(c.a - d) : 1e9;
          if (off > 0.2 + 0.03 * d) for (int k = 0; k < 24; k++) { int i = k < 8 ? (k < 4 ? k : k + 1) : 0; ivec2 e = k < 8 ? ivec2(i % 3 - 1, i / 3 - 1) : ivec2(0); if (k >= 8) { if (off < 1e8) break; int j = k - 8; e = j < 5 ? ivec2(j - 2, -2) : j < 10 ? ivec2(j - 7, 2) : j < 13 ? ivec2(-2, j - 11) : ivec2(2, j - 14); }
            vec4 q = texelFetch(paintT, clamp(p + e, ivec2(0), most), 0); float o = q.a > 0.0 ? abs(q.a - d) : 1e9; if (o < off) { off = o; c = q; } }
          gl_FragColor = vec4(c.rgb, 1.0); }`,
    });
    const was = full.onBeforeCompile;
    full.onBeforeCompile = (sh, r) => {
      was.call(full, sh, r);
      sh.uniforms.whereT = { value: this.where.texture };
      sh.vertexShader = "void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }";
      let f = sh.fragmentShader;
      // (what came from the triangles comes from that picture)
      f = swap(f, "varying float vBelow; varying vec4 vRim;", "float vBelow, yWide; vec4 vRim = vec4(0.0); uniform highp sampler2D whereT;");
      f = swap(f, "varying vec2 vP2; varying vec3 vAt;", "vec2 vP2; vec3 vAt;");
      f = swap(f, "varying float vBed;", "float vBed;");
      f = swap(f, "varying vec3 vViewPosition;", "vec3 vViewPosition;");
      f = swap(f, "fwidth(vAt.y)", "yWide");
      f = swap(f, "#include <shadowmap_pars_fragment>", swap(THREE.ShaderChunk.shadowmap_pars_fragment, "varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];", "vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ]; uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];"));
      f = swap(f, "void main() {", `void main() {
        vec4 at1 = texelFetch(whereT, ivec2(gl_FragCoord.xy), 0); if (at1.w < 8192.0) { gl_FragColor = vec4(0.0); return; }
        float kind1 = floor(at1.w / 8192.0) - 1.0; yWide = mod(at1.w, 8192.0); vBed = mod(kind1, 2.0); vBelow = step(2.0, kind1); vAt = at1.xyz; vP2 = vec2(vAt.x, -vAt.z); vViewPosition = -(viewMatrix * vec4(vAt, 1.0)).xyz;
        #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
          for (int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i++) vDirectionalShadowCoord[i] = directionalShadowMatrix[i] * vec4(vAt.x, vAt.y + directionalLightShadows[i].shadowNormalBias, vAt.z, 1.0);
        #endif`);
      sh.fragmentShader = swap(f, "#include <dithering_fragment>", "#include <dithering_fragment>\n gl_FragColor.a = max(0.01, length(vViewPosition));");
    };
    full.customProgramCacheKey = () => "ground once";
    full.depthTest = full.depthWrite = false;
    full.blending = THREE.NoBlending;
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), full);
    this.quad.frustumCulled = false;
    this.quad.receiveShadow = true;
  }
  /** Before the picture is drawn: work out the paint of the ground (`ground`: its meshes), in the light of `lights`, for a picture of so many points. */
  run(r: THREE.WebGLRenderer, scene: THREE.Scene, cam: THREE.Camera, ground: THREE.Mesh[], lights: THREE.Object3D[], w: number, h: number) {
    this.where.setSize(w, h), this.paint.setSize(w, h);
    scene.updateMatrixWorld();
    const seen = ground.filter((m) => m.visible),
      to = r.getRenderTarget(),
      sharp = r.shadowMap.render,
      clear = r.getClearColor(new THREE.Color()),
      alpha = r.getClearAlpha();
    // (borrowed: they belong to the scene)
    this.shapes.children = seen;
    this.room.children = [this.quad, ...lights];
    this.shapes.matrixWorldAutoUpdate = this.room.matrixWorldAutoUpdate = false;
    r.setClearColor(0, 0);
    const kept = seen.map((m) => [m.material, m.children] as const);
    for (const m of seen) (m.material = this.shape), (m.children = []);
    const dirty = r.shadowMap.needsUpdate;
    try {
      r.shadowMap.needsUpdate = false;
      r.setRenderTarget(this.where);
      r.render(this.shapes, cam);
      seen.forEach((m, i) => ([m.material, m.children] = kept[i]));
      // (the sun's sharp shadows are drawn now, for the ground needs them first: of all that is in the scene)
      r.shadowMap.needsUpdate = dirty;
      r.shadowMap.render = (l, _, c) => sharp.call(r.shadowMap, l, scene, c);
      r.setRenderTarget(this.paint);
      r.render(this.room, cam);
    } finally {
      seen.forEach((m, i) => ([m.material, m.children] = kept[i]));
      this.shapes.children = this.room.children = [];
      r.shadowMap.render = sharp;
      r.setClearColor(clear, alpha);
      r.setRenderTarget(to);
    }
  }
}

// Things that move on the graphics card: a herd at the gallop, grass in the gusts, cloth, whatever a scene writes a
// `pose` for. The points stay where they were made; a few lines of shader say where each is at any moment. So
// moving them costs the processor next to nothing, and where each point was a frame ago is known too: brushes and
// steadying follow it (looks.ts).
import * as THREE from "three";
import { rng, type V3 } from "../models/mesh";
import { horse } from "./horse";
import { leafMaterial, lin, lit as stageLit } from "./stage";
import { AIR, GUST, VN3 } from "./wind";

/** Something that moves by itself: its meshes, and what to set for the moment `t`, `back` seconds after the last one. */
export interface Live {
  meshes: THREE.Mesh[];
  tick?: (t: number, back: number, eye: THREE.Vector3) => void;
}

/** Where a thing is pulled out of shape and the paint is wet, its ends break up into the marks of the bristles, and what is behind
 * shows between them (looks.ts, `washed`, runs them on into the wash). `q` is where the paint belongs, `pull` how far it is pulled. */
const BROKEN = `void broken(vec3 q, float pull){ if (deform <= 0.0 || smear <= 0.0) return; float fine = fwidth(q.y * 22.0) + fwidth(q.z * 22.0), br = 0.62 * vn3(vec3(q.x * 1.3, q.y * 22.0, q.z * 22.0)) + 0.38 * vn3(vec3(q.x * 2.6 + 5.0, q.y * 51.0, q.z * 51.0)); if (br < 0.66 * smoothstep(0.12, 0.85, pull) * (1.0 - smoothstep(0.5, 1.4, fine)) + 2.2 * max(0.0, pull - 1.0)) discard; }`; // (over 1 it is going altogether)
/** The materials of a thing that flows. `pose` is the inside of a shader function that sets p (where a point is, in
 * the world), n (which way it faces) and a (where it would be if nothing had moved it: the paint's grain keeps to
 * that); it is given T, the time, and `was`, whether that is the last frame's. `tint` sets vColor (linear). */
export function flowing(g: THREE.BufferGeometry, o: { decl?: string; pose: string; tint?: string; leafy?: string; glow?: number; shadow?: boolean; /** Without the dark that lies in corners (as leaves are). */ open?: boolean; /** How much of its colour it leaves behind it when it is painted wet (looks.ts, `Wet`; 0). */ smear?: number; /** It is pulled out of shape by its speed (`wetK` says how far each point is). */ pulls?: boolean; /** How the sun is put on it, for a page with a sun of its own (the stage's). */ lit?: typeof stageLit; uniforms?: Record<string, THREE.IUniform> }) {
  const u = { ...AIR, ...o.uniforms },
    lit = o.lit ?? stageLit,
    decl = `${GUST}\n${o.decl ?? ""}\nvoid pose(bool was, out vec3 p, out vec3 n, out vec3 a) { float T = was ? wasT : windT; p = vec3(0.0); n = vec3(0.0, 1.0, 0.0); a = p; ${o.pose} }\n`,
    put = <M extends THREE.Material>(m: M, normals: boolean): M => {
      const was = m.onBeforeCompile;
      m.onBeforeCompile = (s, r) => {
        was.call(m, s, r);
        Object.assign(s.uniforms, u);
        let v = s.vertexShader;
        const swap = (a: string, b: string) => {
          if (!v.includes(a)) throw new Error(`three's shader has no ${a}`);
          v = v.replace(a, b);
        };
        if (normals) {
          swap("#include <beginnormal_vertex>", `vec3 flowP, objectNormal, flowA; pose(false, flowP, objectNormal, flowA);${o.pulls ? " vPaintAt = flowA; vPull = wetK;" : ""}`);
          if (o.pulls) s.fragmentShader = s.fragmentShader.replace("void main() {", `varying vec3 vPaintAt; varying float vPull; ${BROKEN}\nvoid main() { broken(vPaintAt, vPull);`);
          if (o.tint) swap("#include <color_vertex>", o.tint);
          swap("#include <begin_vertex>", "vec3 transformed = flowP;");
        } else {
          const lights = !!o.glow && v.includes("#include <color_vertex>");
          swap("#include <begin_vertex>", `vec3 transformed, flowN, flowA; pose(false, transformed, flowN, flowA);${lights && o.pulls ? " vPaintAt = flowA; vPull = wetK;" : ""}`);
          if (lights && o.tint) swap("#include <color_vertex>", o.tint);
          if (lights && o.pulls) (v = `varying vec3 vPaintAt; varying float vPull;\n${v}`), (s.fragmentShader = s.fragmentShader.replace("void main() {", `varying vec3 vPaintAt; varying float vPull; ${VN3} uniform float deform, smear; ${BROKEN}\nvoid main() { broken(vPaintAt, vPull);`));
        }
        s.vertexShader = (normals && o.pulls ? "varying vec3 vPaintAt; varying float vPull;\n" : "") + decl + v;
      };
      m.customProgramCacheKey = () => decl + (o.tint ?? "") + (o.leafy ?? "") + (o.pulls ? "pulls" : "");
      return m;
    },
    main = o.glow
      ? put(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, color: new THREE.Color(o.glow, o.glow, o.glow) }), false)
      : put(lit(o.leafy ? leafMaterial(o.leafy) : new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })), true),
    mesh = new THREE.Mesh(g, main);
  mesh.frustumCulled = false;
  mesh.castShadow = o.shadow !== false;
  mesh.receiveShadow = !o.glow;
  mesh.customDepthMaterial = put(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }), false);
  mesh.userData.facing = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: u, vertexShader: `${decl} varying vec3 vn; void main(){ vec3 p, n, a; pose(false, p, n, a); vn = n; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`, fragmentShader: `varying vec3 vn; void main(){ gl_FragColor = vec4(normalize(vn) * 0.5 + 0.5, ${o.leafy || o.open ? "0.0" : "1.0"}); }` });
  mesh.userData.moves = moves(decl + "void at(bool was, out vec3 p, out vec3 a){ vec3 n; pose(was, p, n, a); }", u, o.smear, o.pulls);
  return mesh;
}
/** Says where each point of a thing was a frame ago (looks.ts, `motion`). `head` has `at(was, p, a)`. */
export function moves(head: string, u: Record<string, THREE.IUniform>, smear = 0, pulls = false) {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    glslVersion: THREE.GLSL3,
    blending: THREE.NoBlending,
    uniforms: { ...u, wasPV: { value: new THREE.Matrix4() }, dep: { value: null }, px: { value: new THREE.Vector2() }, nf: { value: new THREE.Vector2() }, back: { value: 1 / 30 } },
    vertexShader: `${head} uniform mat4 wasPV; out vec4 vNow, vThen, vStill; out vec3 vShift, vAt; out float vWet; void main(){ vec3 p, a, q, b; at(false, p, a); vAt = a; vWet = clamp(wetK, 0.0, 1.0); at(true, q, b); vShift = p - a; vNow = projectionMatrix * viewMatrix * vec4(p, 1.0); vStill = projectionMatrix * viewMatrix * vec4(q, 1.0); vThen = wasPV * vec4(q, 1.0); gl_Position = vNow; }`,
    fragmentShader: `uniform sampler2D dep; uniform vec2 px, nf; uniform float back; in vec4 vNow, vThen, vStill; in vec3 vShift, vAt; in float vWet; ${pulls ? `uniform float deform, smear; ${VN3} ${BROKEN}` : ""} layout(location = 0) out vec4 o0; layout(location = 1) out vec4 o1;
      void main(){ ${pulls ? "broken(vAt, vWet);" : ""} float D = texture(dep, gl_FragCoord.xy * px).r, there = nf.x * nf.y / (nf.y - D * (nf.y - nf.x)); if (vNow.w > there * 1.03 + 0.15) discard;
        vec2 n = vNow.xy / vNow.w; o0 = vec4(0.5 * (vThen.xy / vThen.w - n), 0.5 * (n - vStill.xy / vStill.w) / back); o1 = vec4(vShift, ${smear > 0 ? `0.72 + ${(0.28 * smear).toFixed(3)} * vWet` : "0.5"}); }`,
  });
}

const attr = (a: Float32Array, n: number) => new THREE.InstancedBufferAttribute(a, n).setUsage(THREE.DynamicDrawUsage);
const QUAT = "vec3 turned(vec4 q, vec3 v){ return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }";

/** Seconds between the three moments at which it is told where each of a herd is: now, and twice before. */
export const APART = 0.06;
/** A beast pulled out of shape by its own speed (`AIR.deform`: 0 not, 1, 2 a lot), as animators draw a fast thing: no copy
 * of it is left behind, but every point of it is drawn where it was a moment ago, the longer ago the more it lies on the
 * trailing side. So a flank draws out in streaks, a leg bends into the arc it is swinging through, and the whole is longer
 * and leaner. Most when it is stretched out in its stride, least as it gathers; less in slow motion.
 * The scene writes \`body(t, v, m)\`: point and normal in its own frame, \`t\` steps of APART ago. */
const num = (v: number | string, k = 1) => (typeof v === "number" ? (v * k).toFixed(2) : k === 1 ? v : `${v} * ${k}`);
/** (`front`, `back`, `mid`, `head` in metres, or the names of uniforms that hold them.) */
export const PULLED = (o: { front: number | string; back: number | string; mid: number | string; /** Where its head begins: that keeps its shape. */ head: number | string; /** From what speed on it is pulled at all, and at what speed fully (m/s; without it, always fully). */ slow?: [number, number]; far: string; /** From what speed on it leaves a trail, and at what speed a full one (m/s; without it, always a full one). */ wet?: [number, number]; /** However slowly it goes: what of it moves quickly by itself (a head thrown up, a hoe that comes down) is drawn out a little along its arc. From how quick on, and when fully, in heights of its middle a second: a grazing head is 0.3, one that comes up 2 to 3. */ acts?: [number, number]; /** How much of all that a point does (GLSL, 0 to 1, by `rest`, where it is in the body at rest). */ share?: string }) => `
  vec4 along3(float t){ return s0 * (0.5 * (1.0 - t) * (2.0 - t)) + s1 * (t * (2.0 - t)) + s2 * (0.5 * t * (t - 1.0)); }
  void stand(float t, float size, out vec3 p, out vec3 n){ vec3 v, m; body(t, v, m); vec4 q = normalize(mix(q0, q2, 0.5 * t)); p = along3(t).xyz + turned(q, v * size); n = turned(q, m); }
  void pulled(bool was, float size, vec3 rest, float who, vec2 hair, out vec3 p, out vec3 n){
    float t = was ? (windT - wasT) / ${APART.toFixed(3)} : 0.0; stand(t, size, p, n);
    if (deform > 0.0) {
      vec3 q, m; stand(t + 0.35, size, q, m); vec3 d = p - q; float went = length(d); d /= max(went, 1e-4);
      float face = dot(normalize(n), d), trail = smoothstep(-0.1, -0.9, face), lead = smoothstep(0.5, 1.0, face),
        // streaks: the marks of the brush it is pulled by, some long, most short
        s = 0.6 * vn3(vec3(rest.x * 0.7, rest.y * 9.0, rest.z * 9.0 + who * 40.0)) + 0.4 * vn3(vec3(rest.x * 1.2 + 7.0, rest.y * 23.0, rest.z * 23.0 + who * 40.0)), streak = smoothstep(0.34, 0.74, s),
        long1 = smoothstep(${num(o.front)}, ${num(o.back)}, rest.x), ${/* (a thing with no middle height, a bird on the wing, has no legs: dividing by it is undefined, and some drivers then draw nothing) */ typeof o.mid === "number" && o.mid <= 0.02 ? "limb = 0.0, low = 0.0" : `limb = smoothstep(${num(o.mid, 0.78)}, ${num(o.mid, 0.5)}, rest.y), low = clamp(1.0 - rest.y / (${num(o.mid, 0.78)}), 0.0, 1.0)`}, head = smoothstep(${typeof o.head === "number" ? (o.head - 0.06).toFixed(2) : `${o.head} - 0.06`}, ${typeof o.head === "number" ? (o.head + 0.08).toFixed(2) : `${o.head} + 0.08`}, rest.x);
      // (a leg trails behind its own top, as a whole, and only a little of it is drawn out; a head keeps its shape; hair goes by its length, and thin hard things, whose hair.y is under 0, whip back as one)
      float k = 0.34 * long1 + 0.5 * low + trail * (0.1 + 0.9 * streak * streak) * mix(1.0, 0.42, limb) * (1.0 - 0.85 * head) - 0.1 * lead * (1.0 - limb) * (1.0 - head);
      if (hair.x > 0.0) k = 0.34 * long1 + 0.6 * hair.x * (0.35 + 1.2 * s); bool rod = hair.y < 0.0 && hair.y > -0.1; if (rod) k = 0.34 * long1 + 0.5 * low; else if (hair.y < 0.0) k = -0.55 * hair.y * hair.y; // (a horn or a handle, as thin as it is, stays as thick as it is)${o.share ? `\n      float mine1 = ${o.share}; k *= mine1;` : ""}
      // (hair and tails keep most of themselves, or they are gone; so do legs: the marks of the brush lie along the body, and cut a leg into rings; in slow motion there is less of all of it)
      wetK = smoothstep(0.12, 0.62, k) * (hair.x > 0.0 ? 0.62 : 1.0 - 0.72 * limb) * sqrt(clamp(pace, 0.0, 1.0))${o.wet ? ` * clamp((length(along3(0.0).xyz - along3(2.0).xyz) / ${(2 * 0.06).toFixed(2)} - ${o.wet[0].toFixed(2)}) / ${(o.wet[1] - o.wet[0]).toFixed(2)}, 0.0, 1.0)` : ""};
      float L = deform * 0.075 * sqrt(clamp(pace, 0.0, 1.0)) * (${o.far}) / ${APART.toFixed(3)}${o.slow ? ` * clamp((length(along3(0.0).xyz - along3(2.0).xyz) / ${(2 * APART).toFixed(2)} - ${o.slow[0].toFixed(2)}) / ${(o.slow[1] - o.slow[0]).toFixed(2)}, 0.0, 1.0)` : ""};
${o.acts ? `
      // (its own movement where it stands; one that runs has the trail above, and its legs would fall to pieces with both: each point is the later the quicker it moves, so that a neck or a handle bends into its arc, up to a twentieth of a second; and of what is thick, the side that comes last stays back, in a few broad streaks; not of a head, which goes as one)
      vec3 own = d * went - (along3(t).xyz - along3(t + 0.35).xyz); float act = smoothstep(${num(o.acts[0])}, ${num(o.acts[1])}, length(own) / (0.35 * ${APART.toFixed(3)} * size * ${num(o.mid)})) * (rod ? 0.5 : mix(0.35 + 0.65 * trail * (0.4 + 0.6 * streak), 0.5, head)) * (1.0 - smoothstep(0.6, 2.0, length(along3(0.0).xyz - along3(2.0).xyz) / ${(2 * APART).toFixed(2)})); L *= k; k = 1.0; if (hair.y >= 0.0 || rod) L = max(L, 0.9 * deform * act); if (!rod) wetK = max(wetK, 0.4 * (act - 0.35));` : ""}
      vec3 there; stand(t + clamp(k * L, -0.4, 2.6), size, there, m); p = there;
      // what it gains in length it loses in depth
      float lean = clamp(0.055 * deform * went / 0.25, 0.0, 0.16) * (1.0 - limb)${o.share ? " * mine1" : ""}; vec4 c = along3(t); p.y = mix(p.y, c.y + ${num(o.mid)} * size, lean);
    } }`;

/** Where one of a herd is at a moment: its feet, the way it goes, the ground's slope there, and its stride (any number; a whole one is a stride). */
export interface Step {
  p: V3;
  go: V3;
  up: V3;
  phase: number;
}
export interface Coat {
  coat: string;
  dark: string;
  hair: string;
  size?: number;
}
/** Horses at the gallop. Those nearer than `near` metres are drawn fine. */
export function herd(o: { coats: Coat[]; at: (i: number, t: number) => Step; near?: number }): Live {
  const POSES = 24,
    n = o.coats.length,
    R = rng(31),
    seeds = o.coats.map(() => R()),
    sets = [2, 1].map((detail) => {
      const made = Array.from({ length: POSES }, (_, i) => horse(i / POSES, detail));
      const part = (hair: boolean) => {
        const of = (k: number) => (hair ? made[k].hair : made[k].body),
          nv = of(0).positions.length / 3,
          W = 2048,
          H = Math.ceil((nv * POSES) / W),
          tex = (what: "positions" | "normals") => {
            const d = new Float32Array(W * H * 4);
            for (let k = 0; k < POSES; k++) {
              const s = of(k)[what]!;
              for (let i = 0; i < nv; i++) for (let j = 0; j < 3; j++) d[(k * nv + i) * 4 + j] = s[i * 3 + j];
            }
            const t = new THREE.DataTexture(d, W, H, THREE.RGBAFormat, THREE.FloatType);
            t.needsUpdate = true;
            return t;
          },
          g = new THREE.InstancedBufferGeometry();
        g.setAttribute("position", new THREE.BufferAttribute(of(0).positions, 3));
        g.setAttribute("color", new THREE.BufferAttribute(of(0).colors, 3));
        if (hair) g.setAttribute("flow", new THREE.BufferAttribute(made[0].flow, 2));
        g.setIndex(new THREE.BufferAttribute(of(0).indices!, 1));
        const per = { s0: 4, s1: 4, s2: 4, q0: 4, q2: 4, coat: 4, dark: 4, mane: 3 };
        for (const [k, c] of Object.entries(per)) g.setAttribute(k, attr(new Float32Array(n * c), c));
        const mesh = flowing(g, {
          smear: 0.75,
          pulls: true,
          uniforms: { poseP: { value: tex("positions") }, poseN: { value: tex("normals") } },
          decl: `attribute vec4 s0, s1, s2, q0, q2, coat, dark; attribute vec3 mane; ${hair ? "attribute vec2 flow;" : ""} uniform highp sampler2D poseP, poseN; ${QUAT}
            vec3 key(highp sampler2D s, int k){ int i = ((k + ${POSES * 2}) % ${POSES}) * ${nv} + gl_VertexID; return texelFetch(s, ivec2(i % ${W}, i / ${W}), 0).xyz; }
            float phaseAt(float t){ return s0.w * (0.5 * (1.0 - t) * (2.0 - t)) + s1.w * (t * (2.0 - t)) + s2.w * (0.5 * t * (t - 1.0)); }
            void body(float t, out vec3 v, out vec3 n){ float T = windT - t * ${APART.toFixed(3)}; float u = fract(phaseAt(t)) * ${POSES}.0, f = fract(u); int i = int(u);
            vec4 c = vec4(f * (-0.5 + f * (1.0 - 0.5 * f)), 1.0 + f * f * (-2.5 + 1.5 * f), f * (0.5 + f * (2.0 - 1.5 * f)), f * f * (-0.5 + 0.5 * f));
            v = c.x * key(poseP, i - 1) + c.y * key(poseP, i) + c.z * key(poseP, i + 1) + c.w * key(poseP, i + 2);
            n = mix(key(poseN, i), key(poseN, i + 1), f); vec3 a = key(poseP, 0) + coat.w * 37.0;
            ${hair ? `float s = flow.x, d = flow.y * 6.2832, e = coat.w * 40.0;
            v += s * vec3(0.05 * sin(T * 12.0 - s * 5.0 + d), 0.17 * sin(T * 12.5 - s * 6.0 + d * 0.35 + e) + 0.07 * sin(T * 21.0 - s * 11.0 + d * 2.0), 0.2 * sin(T * 9.5 - s * 5.0 + d * 0.5 + e) + 0.09 * sin(T * 19.0 - s * 10.0 + d * 3.0));` : ""}
            ${hair ? "v.x -= smear * s * s * (a.x - coat.w * 37.0 < -0.8 ? 0.42 : 0.1) * (0.3 + 1.2 * fract(flow.y * 37.0));" : "{ float b = max(0.0, -n.x), k = vn3(vec3(a.y * 11.0, a.z * 11.0, coat.w * 60.0)); v.x -= (deform > 0.0 ? 0.0 : smear) * 0.8 * b * b * k * k * k * smoothstep(0.75, 0.35, a.x - coat.w * 37.0); }"}
            }
            ${PULLED({ front: 1.1, back: -0.95, mid: 1.25, head: 1.12, far: "0.55 + 0.75 * (0.5 - 0.5 * cos(6.2832 * (phaseAt(t) - 0.86)))" })}`,
          pose: `a = key(poseP, 0) + coat.w * 37.0; pulled(was, dark.w, a - coat.w * 37.0, coat.w, ${hair ? "flow" : "vec2(0.0)"}, p, n);`,
          tint: `{ float k = color.r * 2.0 * (color.b > 0.5 ? 1.0 : (0.62 + 0.5 * vn3(position * 2.6 + coat.w * 50.0) + 0.16 * vn3(position * 7.0 + coat.w * 50.0)) * mix(0.55, 1.1, smoothstep(0.85, 1.45, position.y))); vColor.rgb = color.b > 0.5 ? mane * k : mix(coat.rgb, dark.rgb, color.g) * k; }`,
        });
        return { mesh, g };
      };
      return [part(false), part(true)];
    });
  const m = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    X = new THREE.Vector3(),
    Y = new THREE.Vector3(),
    Z = new THREE.Vector3(),
    colours = o.coats.map((c) => [lin(c.coat), lin(c.dark), lin(c.hair)].map((v) => [v.r, v.g, v.b])),
    set = (s: Step) => {
      X.set(...s.go).normalize();
      Y.set(...s.up);
      Z.crossVectors(X, Y).normalize();
      Y.crossVectors(Z, X);
      return q.setFromRotationMatrix(m.makeBasis(X, Y, Z));
    };
  return {
    meshes: sets.flat().map((p) => p.mesh),
    tick(t, _back, eye) {
      const count = [0, 0];
      for (let i = 0; i < n; i++) {
        const a = o.at(i, t),
          b = o.at(i, t - APART),
          e = o.at(i, t - 2 * APART),
          whole = Math.floor(a.phase),
          d = Math.hypot(a.p[0] - eye.x, a.p[1] - eye.y, a.p[2] - eye.z),
          k = d < (o.near ?? 45) ? 0 : 1,
          at = count[k]++,
          qa = set(a).toArray(),
          qb = set(e).toArray(),
          same = qa[0] * qb[0] + qa[1] * qb[1] + qa[2] * qb[2] + qa[3] * qb[3] < 0 ? -1 : 1;
        for (const { g } of sets[k]) {
          const put = (name: string, v: number[]) => (g.getAttribute(name).array as Float32Array).set(v, at * v.length);
          put("s0", [...a.p, a.phase - whole]);
          put("s1", [...b.p, b.phase - whole]);
          put("s2", [...e.p, e.phase - whole]);
          put("q0", qa);
          put("q2", qb.map((v) => v * same));
          put("coat", [...colours[i][0], seeds[i]]);
          put("dark", [...colours[i][1], o.coats[i].size ?? 1]);
          put("mane", colours[i][2]);
        }
      }
      sets.forEach((s, k) =>
        s.forEach(({ g, mesh }) => {
          g.instanceCount = count[k];
          mesh.visible = count[k] > 0;
          for (const a of ["s0", "s1", "s2", "q0", "q2", "coat", "dark", "mane"]) g.getAttribute(a).needsUpdate = true;
        }),
      );
    },
  };
}

/** One tuft of grass: where, how tall, its colour, and how much of it is feather grass (0 to 1). */
export interface Tuft {
  p: V3;
  /** The ground's slope there (rise per metre along x and z). */
  slope: [number, number];
  h: number;
  c: V3;
  plume: number;
}
/** Grass that bends in the gusts, `blades` to a tuft, each of `seg` pieces, tufts `wide` across. */
export function grasses(tufts: Tuft[], o: { blades: number; seg: number; wide: number; seed: number; thick?: number; shadow?: boolean }): Live {
  const R = rng(o.seed),
    g = new THREE.InstancedBufferGeometry(),
    blade: number[] = [],
    root: number[] = [],
    idx: number[] = [];
  for (let b = 0; b < o.blades; b++) {
    const r = Math.sqrt(R()) * o.wide,
      a = R() * 6.2832,
      id = R();
    for (let i = 0; i <= o.seg; i++)
      for (const side of i === o.seg ? [0] : [-1, 1]) {
        blade.push(side, i / o.seg, id);
        root.push(Math.cos(a) * r, Math.sin(a) * r, (b % 5) / 5);
      }
    const v = b * (2 * o.seg + 1);
    for (let i = 0; i < o.seg - 1; i++) idx.push(v + 2 * i, v + 2 * i + 1, v + 2 * i + 3, v + 2 * i, v + 2 * i + 3, v + 2 * i + 2);
    idx.push(v + 2 * o.seg - 2, v + 2 * o.seg - 1, v + 2 * o.seg);
  }
  g.setAttribute("position", new THREE.Float32BufferAttribute(root, 3));
  g.setAttribute("blade", new THREE.Float32BufferAttribute(blade, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(root.length).fill(1), 3));
  g.setIndex(idx);
  const n = tufts.length,
    A = new Float32Array(n * 4),
    B = new Float32Array(n * 4),
    C = new Float32Array(n * 3);
  tufts.forEach((t, i) => {
    A.set([...t.p, t.h], i * 4);
    B.set([...t.slope, t.plume, R()], i * 4);
    C.set(t.c, i * 3);
  });
  g.setAttribute("tuft", new THREE.InstancedBufferAttribute(A, 4));
  g.setAttribute("more", new THREE.InstancedBufferAttribute(B, 4));
  g.setAttribute("hue", new THREE.InstancedBufferAttribute(C, 3));
  g.instanceCount = n;
  const mesh = flowing(g, {
    shadow: o.shadow,
    leafy: "vGrass",
    uniforms: { eyeAt: EYE },
    decl: `attribute vec4 tuft, more; attribute vec3 blade, hue; uniform vec3 eyeAt; varying float vGrass;`,
    pose: `float c = cos(more.w * 6.2832), s = sin(more.w * 6.2832), v = blade.y, id = fract(blade.z + more.w * 7.13); vec2 at = mat2(c, s, -s, c) * position.xy;
      vec3 r = vec3(tuft.x + at.x, tuft.y + dot(at, more.xy) - 0.03, tuft.z + at.y); float plume = step(position.z + 0.02, more.z), h = tuft.w * (0.55 + 0.7 * id) * (1.0 + 0.3 * plume);
      float g = gustAt(r.xz, T), fl = id * 40.0 + r.x * 1.7; vec2 rest = vec2(cos(id * 91.0), sin(id * 91.0)) * (0.28 + 0.25 * fract(id * 13.0));
      vec2 b = rest * (1.0 - 0.6 * min(g, 1.0)) + blow * g * (1.5 + 0.5 * plume) + vec2(-blow.y, blow.x) * 0.16 * g * sin(T * 7.0 + fl) + blow * 0.12 * g * sin(T * 11.0 + fl * 1.7);
      float th = max(length(b), 0.02); vec2 d = b / th; float ang = th * v, along = h * (1.0 - cos(ang)) / th, up = h * sin(ang) / th;
      vec3 q = r + vec3(d.x * along, up, d.y * along), tan1 = vec3(d.x * sin(ang), cos(ang), d.y * sin(ang)), toEye = normalize(eyeAt - q), side = normalize(cross(tan1, toEye) + 0.001);
      float far = distance(eyeAt, q), wide = max(${(o.thick ?? 0.012).toFixed(4)}, far * 0.0011) * (plume > 0.5 ? mix(0.6, 1.15, smoothstep(0.45, 0.65, v)) : 1.0 - 0.55 * v);
      p = q + side * blade.x * wide; n = normalize(vec3(-d.x * 0.35 * sin(ang), 1.0, -d.y * 0.35 * sin(ang)) + 0.3 * toEye); a = r + vec3(0.0, h * v, 0.0); vGrass = mix(0.2, 1.0, smoothstep(0.0, 0.8, v));`,
    tint: `{ float v = blade.y, plume = step(position.z + 0.02, more.z), g = gustAt(tuft.xz, windT); vec3 c = hue * (0.82 + 0.4 * fract(blade.z * 7.7 + more.w)); c = mix(c * 0.42, c * 1.15, smoothstep(0.0, 0.85, v)); c = mix(c, vec3(0.5, 0.41, 0.29), plume * smoothstep(0.4, 0.7, v) * 0.75); vColor.rgb = c * (0.74 + 0.66 * v * smoothstep(0.25, 0.95, g)); }`,
  });
  return { meshes: [mesh] };
}
/** Where the camera is, for blades that turn their flat side to it. */
export const EYE = { value: new THREE.Vector3() };

/** A piece of cloth held along one edge: a cloak, a scarf. It hangs from `at`, behind someone who faces `turn`
 * degrees (0 is +x, as the models), and the wind takes it. */
export interface Cloth {
  at: V3;
  turn: number;
  colour: string;
  /** Metres: how long, how wide where it is held and at the hem. */
  long: number;
  top: number;
  hem: number;
  seed: number;
}
export function cloths(list: Cloth[]): Live {
  const U = 12,
    V = 22,
    g = new THREE.InstancedBufferGeometry(),
    uv: number[] = [],
    idx: number[] = [],
    n = list.length;
  for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) uv.push(i / U - 0.5, j / V, 0);
  for (let j = 0; j < V; j++)
    for (let i = 0; i < U; i++) {
      const a = j * (U + 1) + i;
      idx.push(a, a + 1, a + U + 2, a, a + U + 2, a + U + 1);
    }
  g.setAttribute("position", new THREE.Float32BufferAttribute(uv, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(uv.length).fill(1), 3));
  g.setIndex(idx);
  const put = (name: string, k: number, f: (c: Cloth) => number[]) => g.setAttribute(name, new THREE.InstancedBufferAttribute(Float32Array.from(list.flatMap(f)), k));
  put("hung", 4, (c) => [...c.at, (c.turn * Math.PI) / 180]);
  put("cut", 4, (c) => [c.long, c.top, c.hem, c.seed]);
  put("hue", 3, (c) => lin(c.colour).toArray());
  g.instanceCount = n;
  const mesh = flowing(g, {
    smear: 1,
    pulls: true,
    decl: `attribute vec4 hung, cut; attribute vec3 hue;
      vec3 sheet(vec2 q, float T) {
        vec3 f = vec3(cos(hung.w), 0.0, -sin(hung.w)), r = vec3(sin(hung.w), 0.0, cos(hung.w)); float g = clamp(0.35 + 0.75 * gustAt(hung.xz - blow * 0.8 * q.y, T - 0.08 * q.y), 0.0, 1.15), a = cut.w * 9.0;
        vec3 w = normalize(vec3(blow.x, 0.1 + 0.1 * sin(T * 2.1 + a), blow.y)), c = hung.xyz - f * 0.13 * cos(q.x * 2.6) * min(1.0, cut.y * 3.0);
        // hung from the shoulders, then more and more along the wind
        const int N = 7; for (int i = 0; i < N; i++) { float s = q.y * (float(i) + 0.5) / float(N); c += normalize(mix(vec3(-f.x * 0.25, -1.0, -f.z * 0.25), w, clamp(g * (0.35 + 1.15 * s), 0.0, 0.97))) * cut.x * q.y / float(N); }
        // (painted wet, its hem runs out in strands)
        c += w * (deform > 0.0 ? 0.3 : 1.0) * smear * cut.x * 0.55 * q.y * q.y * q.y * vn3(vec3(q.x * 15.0, a, 0.5));
        if (deform > 0.0) { float tongue = vn3(vec3(q.x * 9.0 + 3.0, a, T * 0.35)); c += w * deform * cut.x * g * q.y * q.y * (0.22 + 1.5 * tongue * tongue * q.y); }
        vec3 across = normalize(mix(r, normalize(vec3(-w.z, 0.25, w.x)) * sign(dot(r, vec3(-w.z, 0.0, w.x)) + 0.001), 0.6 * q.y)), out1 = normalize(cross(across, w));
        float wave = sin(q.y * 7.5 - T * 9.0 + a + q.x * 2.2) * 0.1 + sin(q.y * 14.0 - T * 15.0 + a * 2.0 - q.x * 5.0) * 0.045 + 0.035 * sin(q.x * 21.0 + a) * (1.0 - 0.5 * q.y);
        return c + across * q.x * mix(cut.y, cut.z, smoothstep(0.0, 0.9, q.y)) + out1 * wave * q.y * (0.4 + g) * cut.x; }`,
    pose: `wetK = deform > 0.0 ? smoothstep(0.4, 1.05, position.y) : 1.0; p = sheet(position.xy, T); n = normalize(cross(sheet(position.xy + vec2(0.02, 0.0), T) - p, sheet(position.xy + vec2(0.0, 0.02), T) - p)); a = vec3(position.y * cut.x, position.x * 1.4 + cut.w * 5.0, 0.0);`,
    tint: `vColor.rgb = hue * (0.78 + 0.3 * position.y + 0.12 * sin(position.x * 21.0 + cut.w * 9.0));`,
  });
  return { meshes: [mesh] };
}

/** Seeds and scraps of straw going by on the wind, in a box round `at` (half sizes `box`). */
export function chaff(o: { n: number; at: V3; box: V3; colour: string; size: number }): Live {
  const g = new THREE.InstancedBufferGeometry(),
    R = rng(12);
  g.setAttribute("position", new THREE.Float32BufferAttribute([-1, 0, 0, 0, -1, 0, 1, 0, 0, 0, 1, 0], 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(12).fill(1), 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute("seedAt", new THREE.InstancedBufferAttribute(Float32Array.from({ length: o.n * 4 }, () => R()), 4));
  g.instanceCount = o.n;
  const c = lin(o.colour);
  const mesh = flowing(g, {
    shadow: false,
    uniforms: { boxAt: { value: new THREE.Vector3(...o.at) }, boxOf: { value: new THREE.Vector3(...o.box) }, eyeAt: EYE },
    decl: "attribute vec4 seedAt; uniform vec3 boxAt, boxOf, eyeAt;",
    // (it comes round again at the far side of the box: where it was is reckoned from the same round)
    pose: `float v = 7.0 + 6.0 * seedAt.w; vec2 q = seedAt.xz * 2.0 * boxOf.xz, go = q + blow * v * windT, turns = floor(go / (2.0 * boxOf.xz)); vec2 here = q + blow * v * T - turns * 2.0 * boxOf.xz - boxOf.xz;
      float k = seedAt.w * 40.0, hgt = seedAt.y * seedAt.y * 2.0 * boxOf.y; vec3 c = boxAt + vec3(here.x, hgt + 0.35 * sin(T * 2.3 + k) + 0.15 * sin(T * 5.1 + k * 2.0), here.y + 0.4 * sin(T * 1.7 + k * 3.0));
      float s = ${o.size.toFixed(4)} * (0.5 + seedAt.w) * smoothstep(2.5, 6.0, distance(c, eyeAt)), t = T * (3.0 + 5.0 * seedAt.x) + k; vec3 l = normalize(vec3(blow.x, 0.35 * sin(t), blow.y)), m = normalize(vec3(-blow.y * cos(t), sin(t), blow.x * cos(t)));
      p = c + l * position.x * s * 1.7 + m * position.y * s * 0.55; n = normalize(cross(l, m) + vec3(0.0, 0.8, 0.0)); a = position;`,
    tint: `vColor.rgb = vec3(${[c.r, c.g, c.b].map((v) => v.toFixed(4)).join(", ")}) * (0.7 + 0.6 * seedAt.y);`,
  });
  return { meshes: [mesh] };
}

/** Lightning: a forked line of light from one place to another, seen while `on(t)` is over nothing. */
export function lightning(o: { from: V3; to: V3; wide: number; seed: number; on: (t: number) => number }): Live {
  const R = rng(o.seed),
    pos: number[] = [],
    idx: number[] = [],
    line = (a: V3, b: V3, wide: number, depth: number) => {
      const N = 10 * 2 ** Math.max(0, 2 - depth),
        L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
        p: V3[] = [a];
      let [ox, oy] = [0, 0];
      for (let i = 1; i <= N; i++) {
        const t = i / N;
        ox = (ox + (R() - 0.5) * 0.11 * L) * 0.9;
        oy = (R() - 0.5) * 0.04 * L;
        const hold = depth ? 1 : Math.sin(Math.PI * Math.min(1, t * 1.05)) * 0.7 + 0.1;
        p.push([a[0] + (b[0] - a[0]) * t + ox * hold, a[1] + (b[1] - a[1]) * t + (i < N ? oy : 0), a[2] + (b[2] - a[2]) * t]);
      }
      p.forEach((q, i) => {
        const w = wide * (1 - (0.75 * i) / N) * (depth ? 1 : 1.15);
        pos.push(q[0] - w, q[1], q[2], q[0] + w, q[1], q[2]);
        const v = pos.length / 3 - 4;
        if (i) idx.push(v, v + 1, v + 3, v, v + 3, v + 2);
        if (i > 1 && i < N * 0.85 && depth < 2 && R() < (depth ? 0.12 : 0.2)) {
          const s = R() < 0.5 ? -1 : 1,
            l = L * (0.1 + 0.2 * R()) * (1 - i / N + 0.3);
          line(q, [q[0] + s * l * (0.25 + 0.4 * R()), q[1] - l * (0.6 + 0.4 * R()), q[2]], w * 0.45, depth + 1);
        }
      });
    };
  line(o.from, o.to, o.wide, 0);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  const m = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }),
    mesh = new THREE.Mesh(g, m);
  mesh.frustumCulled = false;
  return {
    meshes: [mesh],
    tick(t) {
      const k = o.on(t);
      mesh.visible = k > 0.04;
      m.color.setRGB(9 * k, 10 * k, 14 * k);
    },
  };
}

/** Dust that something heavy knocks out of the ground: a low ring of it that spreads, thickest the way it is thrown (`go`, m/s), and is soon gone. `hard`: 0 to 1. From the moment alone. */
export function knocks(o: { hits: { at: V3; t: number; go: [number, number]; hard: number }[]; colour: string; size?: number; strength?: number; life?: number }): Live {
  const N = 9, life = o.life ?? 1.0, most = 400, g = new THREE.InstancedBufferGeometry(), own = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4).setUsage(THREE.DynamicDrawUsage), look = new THREE.InstancedBufferAttribute(new Float32Array(most * 2), 2).setUsage(THREE.DynamicDrawUsage), R = rng(41), puffs = o.hits.flatMap((h) => Array.from({ length: N }, () => { const a = R() * 6.283, v = (0.5 + 1.3 * R()) * h.hard; return { h, x: Math.cos(a) * v + h.go[0] * (0.25 + 0.6 * R()), z: Math.sin(a) * v + h.go[1] * (0.25 + 0.6 * R()), up: 0.25 + 0.9 * R() * h.hard, r: R(), late: 0.03 * R() }; }));
  g.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute("puff", own);
  g.setAttribute("look", look);
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...AIR, c: { value: lin(o.colour) } },
    vertexShader: `attribute vec4 puff; attribute vec2 look; varying vec2 q; varying vec2 l; void main(){ q = position.xy; l = look; vec4 v = viewMatrix * vec4(puff.xyz, 1.0); v.xy += position.xy * puff.w; gl_Position = projectionMatrix * v; }`,
    fragmentShader: `varying vec2 q, l; uniform vec3 c; ${GUST} void main(){ float n = vn3(vec3(q * 1.5 + l.y * 31.0, l.y * 17.0)); float a = smoothstep(1.0, 0.1, length(q) + 0.8 * (n - 0.35)) * l.x; if (a < 0.004) discard; gl_FragColor = vec4(c * (0.8 + 0.3 * q.y + 0.35 * (n - 0.5)), a); }` }));
  mesh.frustumCulled = false;
  mesh.renderOrder = 4;
  return { meshes: [mesh], tick(t) {
    let k = 0;
    const [bx, bz] = AIR.blow.value.toArray();
    for (const p of puffs) {
      const a = t - p.h.t - p.late, u = a / (life * (0.6 + 0.6 * p.r));
      if (a <= 0 || u >= 1 || k >= most) continue;
      // (thrown out fast, and stopped by the air at once)
      const far = 0.24 * (1 - Math.exp(-a / 0.24)), drift = 0.9 * a * a;
      (own.array as Float32Array).set([p.h.at[0] + p.x * far * 1.6 + bx * drift, p.h.at[1] + 0.05 + p.up * far * 1.5 + 0.12 * a, p.h.at[2] + p.z * far * 1.6 + bz * drift, (o.size ?? 0.3) * (0.35 + 1.15 * Math.sqrt(u)) * (0.65 + 0.6 * p.r) * (0.6 + 0.4 * p.h.hard)], k * 4);
      (look.array as Float32Array).set([(o.strength ?? 0.5) * p.h.hard * Math.min(1, a / 0.04) * (1 - u) ** 1.5, p.r], k++ * 2);
    }
    g.instanceCount = k;
    mesh.visible = k > 0;
    own.needsUpdate = look.needsUpdate = true;
  } };
}

/** Dust and chaff thrown up behind a herd: soft puffs that swell, rise and go off on the wind. Nothing is
 * remembered from frame to frame, so a film can start anywhere. */
export function dust(o: { n: number; at: (i: number, t: number) => { p: V3; go: V3 }; colour: string; reach: number; life?: number; every?: number; size?: number; strength?: number }): Live {
  const life = o.life ?? 1.9,
    every = o.every ?? 0.24,
    most = 1400,
    g = new THREE.InstancedBufferGeometry(),
    puff = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4).setUsage(THREE.DynamicDrawUsage),
    look = new THREE.InstancedBufferAttribute(new Float32Array(most * 2), 2).setUsage(THREE.DynamicDrawUsage),
    hash = (a: number, b: number) => {
      const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
      return s - Math.floor(s);
    };
  g.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute("puff", puff);
  g.setAttribute("look", look);
  const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: { ...AIR, c: { value: lin(o.colour) } },
      vertexShader: `attribute vec4 puff; attribute vec2 look; varying vec2 q; varying vec2 l; void main(){ q = position.xy; l = look; vec4 v = viewMatrix * vec4(puff.xyz, 1.0); v.xy += position.xy * puff.w; gl_Position = projectionMatrix * v; }`,
      fragmentShader: `varying vec2 q, l; uniform vec3 c; ${GUST} void main(){ float n = vn3(vec3(q * 1.7 + l.y * 31.0, l.y * 17.0 + windT * 0.5)); float a = smoothstep(1.0, 0.15, length(q) + 0.75 * (n - 0.35)) * l.x; if (a < 0.004) discard; gl_FragColor = vec4(c * (0.8 + 0.35 * q.y + 0.3 * (n - 0.5)), a); }`,
    }),
    mesh = new THREE.Mesh(g, m);
  mesh.frustumCulled = false;
  mesh.renderOrder = 4;
  return {
    meshes: [mesh],
    tick(t, _back, eye) {
      let k = 0;
      const [bx, bz] = AIR.blow.value.toArray(),
        all: { d: number; v: number[]; l: number[] }[] = [];
      for (let i = 0; i < o.n; i++) {
        const here = o.at(i, t).p;
        if (Math.hypot(here[0] - eye.x, here[2] - eye.z) > o.reach) continue;
        const off = hash(i, 3) * every;
        for (let j = Math.ceil((t - life - off) / every); j * every + off <= t; j++) {
          const born = j * every + off,
            age = t - born,
            u = age / life,
            h = o.at(i, born),
            r = hash(i, j),
            r2 = hash(j, i + 9),
            drift = 3.2 * age + 1.4 * age * age,
            x = h.p[0] - h.go[0] * 0.8 + (r - 0.5) * 1.2 + h.go[0] * 2.4 * (1 - Math.exp(-age * 2)) + bx * drift,
            z = h.p[2] - h.go[2] * 0.8 + (r2 - 0.5) * 1.2 + h.go[2] * 2.4 * (1 - Math.exp(-age * 2)) + bz * drift,
            y1 = h.p[1] + 0.25 + (0.5 + 0.9 * r) * (1 - Math.exp(-age * 1.6)) + 0.12 * drift,
            d = Math.hypot(x - eye.x, y1 - eye.y, z - eye.z);
          if (d < 4) continue;
          all.push({ d, v: [x, y1, z, (o.size ?? 1) * (0.35 + 1.25 * Math.sqrt(u)) * (0.7 + 0.6 * r2)], l: [(o.strength ?? 0.3) * Math.min(1, u * 8) * (1 - u) ** 1.4 * Math.min(1, (d - 4) / 20), r] });
        }
      }
      all.sort((a, b) => b.d - a.d);
      for (const a of all.slice(-most)) (puff.array as Float32Array).set(a.v, k * 4), (look.array as Float32Array).set(a.l, k++ * 2);
      g.instanceCount = k;
      mesh.visible = k > 0;
      puff.needsUpdate = look.needsUpdate = true;
    },
  };
}

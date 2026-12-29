// A light shower: soft grey light and thin rain over a kilometre or two of the road, for the peacocks to dance in, for the bison to shake off (docs/strata-animals.md, "Weather takes part"). The day's file says where (`life.weather`, wild/day.ts, `weatherOf`); there are one to three a day, none on some.
// It goes by the metre and not by a clock: whoever stands still in it stands in rain, whoever comes back finds it there. Nothing of the thunderstorm (squall.ts) is in it: no front, no cloud of its own, no lightning.
import * as THREE from "three";
import { FALL } from "../concept/stage/stormbody";
import { AIR } from "../concept/stage/wind";
import { rng } from "../concept/models/mesh";
import type { Weather } from "./air";
import { between } from "./day";
import type { Life } from "./wild/kinds";

/** Over how many metres it begins and ends. */
const EDGE = 220;
const sm = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** How much of it there is at a metre of the road (0 to 1): it swells and thins a little on the way. */
export const wetAt = (l: Life["weather"], s: number) => l.reduce((m, w) => (w.is === "rain" ? Math.max(m, sm(w.s[0], w.s[0] + EDGE, s) * (1 - sm(w.s[1] - EDGE, w.s[1], s)) * (0.8 + 0.2 * Math.sin(s / 95))) : m), 0);

export class Shower {
  /** How much of it there is where we are, by and by (0 to 1). */
  much = 0;
  group = new THREE.Group();
  private how = { much: { value: 0 }, colour: { value: new THREE.Color("#c2c9c8") } };
  constructor(lite: boolean) {
    for (const [n, reach, long, thin] of lite ? [[1700, 14, 0.42, 0.85], [3400, 50, 0.8, 0.95]] : [[4800, 16, 0.42, 0.7], [11000, 62, 0.85, 0.8]]) this.group.add(this.drops(n, reach, long, thin));
    this.group.visible = false;
  }
  /** `to`: how much of it there is to be. */
  step(dt: number, to: number, at = false) {
    this.much = at || Math.abs(to - this.much) < 0.002 ? to : this.much + (to - this.much) * (1 - Math.exp(-dt / 2.5));
    this.how.much.value = this.much;
    this.group.visible = this.much > 0;
  }
  /** The light under it: a thin grey sky, the sun behind it, the far off pale. Never wholly grey: the day's own light comes through. */
  over(look: Weather, grey: Weather): Weather {
    if (!this.much) return look;
    const w = between(look, grey, 0.7 * this.much);
    return { ...w, name: look.name, air: { ...w.air, density: Math.max(w.air.density, w.air.density + (0.00042 - w.air.density) * 0.6 * this.much) } };
  }
  /** (Its two programs, made while the page loads.) */
  warm(on: boolean) { this.group.visible = on || this.much > 0; }
  /** Strokes in a box that goes with us, each at its own place in the world: walking through them one passes them. How many of them there are goes by `much`, one by one, and none fades. */
  private drops(n: number, reach: number, long: number, thin: number) {
    const R = rng(71 + n), g = new THREE.InstancedBufferGeometry(), f = (v: number) => v.toFixed(4), Y = Math.min(40, reach * 0.9);
    g.setAttribute("position", new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)), g.setIndex([0, 1, 2, 0, 2, 3]), g.setAttribute("who", new THREE.InstancedBufferAttribute(Float32Array.from({ length: n * 4 }, () => R()), 4)), (g.instanceCount = n);
    const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...AIR, ...this.how },
      vertexShader: `uniform float windT, much; attribute vec4 who; varying float a, pale;
      void main() { float k = 0.8 + 0.3 * who.w; vec3 v = vec3(${f(FALL.side * 0.22)}, ${f(-FALL.down * 0.78)}, ${f(FALL.along)}) * k, e = cameraPosition, b = vec3(${f(2 * reach)}, ${f(Y)}, ${f(2 * reach)}), c = mod(who.xyz * b + v * windT - e + b * 0.5, b) - b * 0.5;
        vec3 dir = normalize(v), side = normalize(cross(dir, normalize(c))); float far = length(c);
        a = step(fract(who.w * 7.31) + 0.01, much) * step(${f(reach < 40 ? 1.8 : 16)}, far) * step(far, ${f(reach)}); vec3 p = e + c + (dir * position.y * ${f(long)} * k + side * position.x * (${f(0.001 * thin)} + ${f(0.0004 * thin)} * far)) * a; pale = smoothstep(${f(reach * 0.95)}, ${f(reach * 0.1)}, far); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
      fragmentShader: "uniform vec3 colour; varying float a, pale; void main() { if (a < 0.5) discard; gl_FragColor = vec4(colour * mix(0.72, 0.95, pale), 1.0); }" }));
    (mesh.frustumCulled = false), (mesh.renderOrder = 14);
    return mesh;
  }
}

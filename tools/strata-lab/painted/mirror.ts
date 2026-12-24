// What stands in a film of water (salt flats, paddies) seen in it upside down. The water shows only the sky by its own shader, so people and animals in it looked as if they
// stood on concrete. Each band of figures is drawn a second time, upside down; a point of it counts only where the line from the eye to it goes through the film,
// lies in the picture where the water is, and has the colour the water would have if it showed this instead of the sky.
// The film is not level: on the mirror flats it can fall two metres in fifty. So each point is turned over at the height of the water where it is seen in it, some way toward us, and not where the
// figure stands: by that, five camels 50 m off had no reflection, for it lay under the nearer water, while walkers at 17 m had theirs (the owner, 2026-12-24).
import * as THREE from "three";
import { AIR, VN3 } from "../concept/stage/wind";
import { SKY } from "./air";
import { LAND, READ, groundShader } from "./ground";

/** `mesh`: made by `flowing` (its `facing` material has the pose), with `s0` (where each stands), `color` and `hue`. */
export function mirrored(mesh: THREE.Mesh): THREE.Mesh {
  const facing = mesh.userData.facing as THREE.ShaderMaterial,
    [decl, rest] = facing.vertexShader.split("varying vec3 vn; void main()");
  if (!rest) throw new Error("flowing's shaders are put together another way now");
  const made = (out: string) =>
      new THREE.ShaderMaterial({
        side: THREE.DoubleSide,
        vertexColors: true, // (or there is no `color`)
        uniforms: { ...facing.uniforms, ...AIR, ...LAND, ...groundShader.uniforms, low: SKY.low, top: SKY.top, sd: SKY.sd, sc: SKY.sc },
        vertexShader: `${decl} ${READ} varying vec3 vN, vW, vCol; varying float vH, vGone;
          void main(){ vec3 p, n, a; vGone = fade; pose(false, p, n, a);
            // (where on the way from us to it the water shows it: as steep down from the eye as up again to the point)
            vec2 e = vec2(cameraPosition.x, -cameraPosition.z), to = vec2(p.x, -p.z) - e; float s = 1.0; vH = landH(e + to);
            for (int i = 0; i < 6; i++) { float a1 = cameraPosition.y - vH, b1 = max(p.y - vH, 0.0); s = a1 > 0.05 ? a1 / (a1 + b1) : 1.0; vH = mix(vH, landH(e + to * s), i < 3 ? 1.0 : 0.6); }
            float up = p.y - vH; vN = n; vCol = color * hue;
            // (the water is never quite still)
            p.x += 0.03 * min(up, 2.5) * sin(p.y * 8.0 + windT * 1.7 + s0.x); p.y = vH - up; vW = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
        fragmentShader: `${READ} ${VN3} ${groundShader.code} uniform mat4 projectionMatrix; uniform vec3 low, top, sd, sc; varying vec3 vN, vW, vCol; varying float vH, vGone;
          void main(){ if (vW.y > vH || cameraPosition.y < vH + 0.1) discard;
            vec3 r = vW - cameraPosition, g = cameraPosition + r * (cameraPosition.y - vH) / (cameraPosition.y - vW.y); vec2 q = vec2(g.x, -g.z);
            if (!within(g0, q) || bedAt(q).y < 0.01) discard;
            // It is there wherever the water shows it, near the figure or not; and it goes softly: with the figure itself, where the water was not found (it lies otherwise than was reckoned with), and toward
            // the end of what is known of it. (A whole herd had none till one of them came within 5 m of the film, and then all had: the owner, 2026-12-24.)
            { vec2 e = min(q - g0.xy, g0.xy + g0.z * g0.w - q); float gone = max(max(vGone, smoothstep(0.2, 0.55, abs(landH(q) - vH))), 1.0 - smoothstep(4.0, 60.0, min(e.x, e.y))); if (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) < gone) discard; } g = cameraPosition + r * (cameraPosition.y - max(landH(q), vH)) / (cameraPosition.y - vW.y); vec4 st, how; float hot; ownAt(q, st, how, hot); if (glass < 0.5) discard;
            // (a little nearer than the water, or it would be in it; and what lies deeper gives way to what does not)
            vec4 at = projectionMatrix * viewMatrix * vec4(mix(g, cameraPosition, 0.03 - 0.015 * clamp(length(vW - g) / 60.0, 0.0, 1.0)), 1.0); gl_FragDepth = 0.5 + 0.5 * at.z / at.w;
            ${out} }`,
      }),
    m = new THREE.Mesh(
      mesh.geometry,
      made(`float fr = 0.06 + 0.94 * pow(1.0 - max(-normalize(r).y, 0.0), 4.0); fr = 0.5 + 0.5 * fr; vec3 n = normalize(vN), sky = mix(low, top, 0.4), seen = vCol * (sky * (0.45 + 0.25 * n.y) + sc * 0.75 * max(dot(n, sd), 0.0));
        gl_FragColor = vec4(mix(sky * 0.16, seen, fr), 1.0);`),
    );
  // (to the brushes it is water: level, with no lines of its own)
  m.userData.facing = made("gl_FragColor = vec4(0.5, 1.0, 0.5, 1.0);");
  m.frustumCulled = false;
  m.renderOrder = 8.5; // (after the water, before the sky)
  m.visible = false;
  return m;
}

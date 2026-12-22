// Things that bend in the wind. A model gives each vertex a wind weight; the stage turns it into how
// many metres that vertex may move (attribute `wind`), and every material that draws it bends it the
// same way, so that shadows and drawn lines keep to the leaves. No wind (`gust` 0) leaves all as it is.

/** Shared by every material: seconds, and how hard it blows (0 to 1). */
export const AIR = { windT: { value: 0 }, gust: { value: 0 } };

export const SWAY = `attribute float wind; uniform float windT, gust;
vec3 sway(vec3 p) {
  if (gust <= 0.0 || wind <= 0.0) return vec3(0.0);
  float a = dot(p.xz, vec2(0.80, 0.60)), g = 0.55 + 0.30 * sin(a * 0.11 - windT * 0.9) + 0.15 * sin(a * 0.31 - windT * 1.7 + 2.0);
  float s = g * (0.55 + 0.45 * sin(windT * 1.9 + a * 0.45 + p.y * 0.25));
  vec3 f = vec3(sin(windT * 5.1 + p.x * 2.1 + p.y * 1.3), 0.6 * sin(windT * 4.3 + p.z * 2.4 + p.x), sin(windT * 4.7 + p.z * 1.9 - p.y * 1.7));
  return wind * gust * (vec3(0.80, -0.12, 0.60) * s + 0.16 * g * f);
}
`;

interface Shader {
  uniforms: Record<string, unknown>;
  vertexShader: string;
}
/** Make one of three's own materials bend. */
export function bend<M extends { onBeforeCompile: (s: never, r: never) => void }>(m: M): M {
  const was = m.onBeforeCompile;
  m.onBeforeCompile = ((s: Shader, r: never) => {
    was.call(m, s as never, r);
    Object.assign(s.uniforms, AIR);
    s.vertexShader = SWAY + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\ntransformed += sway(position);");
  }) as M["onBeforeCompile"];
  return m;
}

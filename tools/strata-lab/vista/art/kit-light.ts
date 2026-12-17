// The light's type and a vector helper, apart from kit.ts so style.ts can use them without a cycle.
export type V3 = [number, number, number];
export const norm = (v: V3): V3 => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
/** The light: where it comes from (toward it, in the sprite's space), and how much is ambient and
 * how much direct. Sprites are drawn lit from the upper left; the engine mirrors them when the
 * sun is on the other side. */
export interface Light {
  dir: V3;
  ambient: number;
  direct: number;
}

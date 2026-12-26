// A body that hangs on a skeleton: the artist's model, made once with its arms and legs apart, and for each of its points which bones it goes with and how much. (stride.ts says where the bones are.)
import { MEN, STOOD, cloakMesh, cloakOf, travellerOf } from "../../concept/models/travellers";
import { BAGS, bagAt, girth } from "../../concept/models/cloaks";
import type { Cut } from "./cloth";
import { type Joint, type Pose, type V3 } from "./stride";
export const BONES = ["pelvis", "waist", "chest", "head", "pack", "thigh0", "thigh1", "shin0", "shin1", "foot0", "foot1", "toe0", "toe1", "upper0", "upper1", "fore0", "fore1"] as const;
const N = (b: (typeof BONES)[number]) => BONES.indexOf(b);
const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], norm = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const along = (d: V3, h: V3 = [0, 0, 1]): [V3, V3, V3] => { const y: V3 = [-d[0], -d[1], -d[2]], q = dot(h, y), z = norm([h[0] - y[0] * q, h[1] - y[1] * q, h[2] - y[2] * q]); return [cross(y, z), y, z]; }, STILL: [V3, V3, V3] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
export interface Skin { pos: Float32Array; nor: Float32Array; col: Float32Array; idx: Uint32Array; /** For each point four bones, and how much of each. */ bone: Uint8Array; part: Float32Array; n: number; /** So many of the points hang on bones; the others are the cloak's: `bone` is CLOAK, then into how many each square of it is cut, and 1 if it is the inside; `part` says which of those it is (of the way across, of the way down). */ boned: number; cloak: Cut }
export const CLOAK = 255;
/** Where the bones are while it is hung up. */
const hung = BONES.map((n): Joint => { const j = STOOD[n === "pack" ? "chest" : n]; return { p: j.p, r: j.d ? along(j.d) : STILL }; });
const mixed = (a: number, b: number, t: number) => { const k = Math.max(0, Math.min(1, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
/** How low the hood lies on somebody's cloak (metres over the hips), at an angle round them (radians from ahead): the edge of its collar if it is worn, or its bag on their back (as the artist draws them: travellers.ts, `cowl` and `wound`). */
export function hemOf(name: string, a: number): number {
  const o = MEN[name].has.hood, co = Math.cos(a), si = Math.abs(Math.sin(a)); if (o.up) return 0.515 - (0.04 + o.cape) * (1 - 0.85 * si ** 3) - 0.02 * Math.max(0, -co) - 0.012 * Math.max(0, co) + 0.012 * si;
  const q = Math.max(0, Math.min(1, (Math.abs(a) - 0.72) / (2 * Math.PI - 1.44))), bag = mixed(0.16, 0.44, q) * mixed(0.84, 0.56, q) * (0.115 + o.peak); return 0.515 + 0.045 * mixed(0.12, 0.35, Math.min(q, 1 - q)) - 0.82 * bag - (0.028 + bag);
}
/** The points of a cloak that lie under the hood, and those just below it: they stay near the coat, so that the cloth comes out from under it and never through it (the owner, 2026-12-26: "the cape clipping through at the neck when fluttering"). */
function lidOf(name: string, rest: number[], cols: number, broad: number): number[] {
  // (so far over the hood's edge a point hangs; the first row that hangs well below it is the last. Not on the shoulders, where the cloak lies over the arms)
  const over = (k: number) => { const h = rest[k * 3 + 1] - 0.9, [m, d, w] = girth(h); return h - hemOf(name, Math.atan2(rest[k * 3 + 2] / (w * broad), (rest[k * 3] - m) / d)); }, off = (k: number) => { const [m, d, w] = girth(rest[k * 3 + 1] - 0.9), x = rest[k * 3] - m, z = rest[k * 3 + 2], a = Math.atan2(z, x); return Math.hypot(x, z) - 1 / Math.hypot(Math.cos(a) / d, Math.sin(a) / (w * broad)); }, l: number[] = []; for (let k = 0; k < rest.length / 3; k++) if (off(k) < 0.05 && (over(k) > -0.03 || (k >= cols && over(k - cols) > -0.03))) l.push(k); return l;
}
/** What the cloth needs to know of a cloak, and of the bag under it. */
export function cutOf(name: string, broad = 1): Cut {
  const c = cloakOf(name), bags = BAGS[name].flatMap((b) => { const { c: m, w } = bagAt(b, broad), l = b.w - 0.3 * b.d; return [-0.75, 0, 0.75].flatMap((e) => [m[0] - w[0] * l, m[1] + e * b.h, m[2] - w[2] * l, m[0] + w[0] * l, m[1] + e * b.h, m[2] + w[2] * l, b.d + 0.01]); }); return { cols: c.cols, rows: c.rows, rest: c.rest, cut: c.cut, across: c.across, down: c.down, held: c.held, lid: lidOf(name, c.rest, c.cols, broad), edged: MEN[name].has.clasp === "pin", weight: c.weight, bags, broad };
}
export function skinOf(name: string, detail: number): Skin {
  const { mesh, bones, bone: on, part: share } = travellerOf(name, detail), broad = MEN[name].broad,
    FINE = detail > 1 ? 3 : 2, cl = cloakOf(name), sheet = cloakMesh(cl, FINE), m = mesh.positions.length / 3, n = m + sheet.positions.length / 3, both = (a: ArrayLike<number>, b: ArrayLike<number>) => { const o = new Float32Array(a.length + b.length); o.set(a), o.set(b, a.length); return o; }, pos = both(mesh.positions, sheet.positions), bone = new Uint8Array(n * 4), part = new Float32Array(n * 4);
  { const wide = (cl.cols - 1) * FINE + 1, one = wide * ((cl.rows - 1) * FINE + 1); for (let i = m; i < n; i++) { const k = (i - m) % one; bone.set([CLOAK, FINE, i - m >= one ? 1 : 0, 0], i * 4), part.set([k % wide, Math.floor(k / wide), 0, 0], i * 4); } }
  for (let i = 0; i < m * 4; i++) (bone[i] = N(bones[on[i]])), (part[i] = share[i]);
  return { pos, nor: both(mesh.normals!, sheet.normals!), col: both(mesh.colors, sheet.colors), idx: Uint32Array.from([...mesh.indices!, ...Array.from(sheet.indices!, (k) => k + m)]), bone, part, n, boned: m, cloak: cutOf(name, broad) };
}
/** The bones at a moment, as they move the points of the body that was hung up: twelve numbers each, three rows of a turn and a shift (into the body's own frame: x ahead, y up, z to the right). */
export function bonesOf(o: Pose, to = new Float32Array(BONES.length * 12), at = 0): Float32Array {
  const list: Joint[] = [o.pelvis, o.waist, o.chest, o.head, o.pack, ...o.thigh, ...o.shin, ...o.foot, ...o.toe, ...o.upper, ...o.fore];
  list.forEach((j, b) => { const h = hung[b]; for (let r = 0; r < 3; r++) { let shift = j.p[r]; for (let c = 0; c < 3; c++) { let v = 0; for (let k = 0; k < 3; k++) v += j.r[k][r] * h.r[k][c]; to[at + b * 12 + r * 4 + c] = v; shift -= v * h.p[c]; } to[at + b * 12 + r * 4 + 3] = shift; } });
  return to;
}

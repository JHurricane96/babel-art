// A body that hangs on a skeleton: the artist's model, made once with its arms and legs apart, and for each of its points which bones it goes with and how much. (stride.ts says where the bones are.)
import { reach } from "../../concept/models/creature";
import { cloakMesh, cloakOf, partyBody } from "../../concept/models/painted-party";
import { BAGS, bagAt } from "../../concept/models/cloaks";
import type { Cut } from "./cloth";
import { BODY, type Joint, type Pose, type V3 } from "./stride";
export const BONES = ["pelvis", "waist", "chest", "head", "pack", "thigh0", "thigh1", "shin0", "shin1", "foot0", "foot1", "toe0", "toe1", "upper0", "upper1", "fore0", "fore1"] as const;
const N = (b: (typeof BONES)[number]) => BONES.indexOf(b);
const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], norm = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const along = (d: V3, h: V3 = [0, 0, 1]): [V3, V3, V3] => { const y: V3 = [-d[0], -d[1], -d[2]], q = dot(h, y), z = norm([h[0] - y[0] * q, h[1] - y[1] * q, h[2] - y[2] * q]); return [cross(y, z), y, z]; }, STILL: [V3, V3, V3] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
/** How it stands while it is hung up: the legs a little apart, the arms well out to the sides. */
const HIP = 0.9, APART = 0.2, REACH = 0.62, OUT: V3 = [0, -0.42, 0.9075];
export interface Skin { pos: Float32Array; nor: Float32Array; col: Float32Array; idx: Uint32Array; /** For each point four bones, and how much of each. */ bone: Uint8Array; part: Float32Array; n: number; /** So many of the points hang on bones; the others are the cloak's: `bone` is CLOAK, then into how many each square of it is cut, and 1 if it is the inside; `part` says which of those it is (of the way across, of the way down). */ boned: number; cloak: Cut }
export const CLOAK = 255;
/** Where the bones are while it is hung up. */
const hung = (() => {
  const J: Joint[] = [], put = (b: (typeof BONES)[number], p: V3, r = STILL) => (J[N(b)] = { p, r }); put("pelvis", [0, HIP, 0]), put("waist", [0, HIP + BODY.waist, 0]), put("chest", [0, HIP + BODY.chest, 0]), put("head", [0, HIP + BODY.neck, 0]), put("pack", [0, HIP + BODY.chest, 0]);
  for (const f of [0, 1] as const) {
    const s = f ? -1 : 1, leg = reach([0, HIP], [0, BODY.ankle], BODY.thigh, BODY.shin, 1), h: V3 = [0, HIP, s * BODY.hip], k: V3 = [leg.mid[0], leg.mid[1], s * (BODY.hip + APART) * 0.5], a: V3 = [leg.end[0], leg.end[1], s * APART], sh: V3 = [BODY.shoulder[0], HIP + BODY.shoulder[1], s * BODY.shoulder[2]], d: V3 = [OUT[0], OUT[1], s * OUT[2]], e: V3 = [sh[0] + d[0] * BODY.upper, sh[1] + d[1] * BODY.upper, sh[2] + d[2] * BODY.upper];
    put(`thigh${f}`, h, along(norm(sub(k, h)))), put(`shin${f}`, k, along(norm(sub(a, k)))), put(`foot${f}`, a), put(`toe${f}`, [a[0] + BODY.ball, a[1] - 0.069, a[2]]), put(`upper${f}`, sh, along(d)), put(`fore${f}`, e, along(d));
  }
  return J;
})();
/** What the cloth needs to know of a cloak, and of the bag under it. */
export function cutOf(name: string, broad = 1): Cut {
  const c = cloakOf(name), bags = BAGS[name].flatMap((b) => { const { c: m, w } = bagAt(b, broad), l = b.w - 0.3 * b.d; return [-0.75, 0, 0.75].flatMap((e) => [m[0] - w[0] * l, m[1] + e * b.h, m[2] - w[2] * l, m[0] + w[0] * l, m[1] + e * b.h, m[2] + w[2] * l, b.d + 0.01]); }); return { cols: c.cols, rows: c.rows, rest: c.rest, cut: c.cut, across: c.across, down: c.down, held: c.held, weight: c.weight, bags, broad };
}
export function skinOf(name: string, detail: number): Skin {
  const arm = (s: number): V3 => [BODY.shoulder[0] + OUT[0] * REACH, HIP + BODY.shoulder[1] + OUT[1] * REACH, s * (BODY.shoulder[2] + OUT[2] * REACH)],
    { mesh, packed, broad, hang } = partyBody(name, detail, { hip: [0, HIP, 0], bend: 0, head: 0, turn: 0, face: 0, feet: [[0, BODY.ankle, APART], [0, BODY.ankle, -APART]], toes: [0, 0], hands: [arm(1), arm(-1)] }),
    FINE = detail > 1 ? 3 : 2, cl = cloakOf(name), sheet = cloakMesh(cl, FINE), m = mesh.positions.length / 3, n = m + sheet.positions.length / 3, both = (a: ArrayLike<number>, b: ArrayLike<number>) => { const o = new Float32Array(a.length + b.length); o.set(a), o.set(b, a.length); return o; }, pos = both(mesh.positions, sheet.positions), bone = new Uint8Array(n * 4), part = new Float32Array(n * 4);
  { const wide = (cl.cols - 1) * FINE + 1, one = wide * ((cl.rows - 1) * FINE + 1); for (let i = m; i < n; i++) { const k = (i - m) % one; bone.set([CLOAK, FINE, i - m >= one ? 1 : 0, 0], i * 4), part.set([k % wide, Math.floor(k / wide), 0, 0], i * 4); } }
  for (let i = 0; i < m; i++) {
    const p: V3 = [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]], w: [number, number][] = [], f = p[2] < 0 ? 1 : 0, s = f ? -1 : 1, u = p[1] - HIP, sh = hung[N(`upper${f}`)].p, d: V3 = [OUT[0], OUT[1], s * OUT[2]], q = sub(p, sh), l = dot(q, d), off = Math.hypot(...sub(q, [d[0] * l, d[1] * l, d[2] * l]));
    // up the back
    const back = (v: number): [number, number][] => { const a = smooth(0.02, 0.17, v), b = smooth(0.17, 0.34, v), c = smooth(0.5, 0.6, v); return [[N("pelvis"), 1 - a], [N("waist"), a * (1 - b)], [N("chest"), b * (1 - c)], [N("head"), c]]; };
    if (i >= packed) { let on = hang[0]?.bone ?? "chest"; for (const h of hang) if (i >= h.from) on = h.bone; if (on === "back") w.push(...back(u)); else w.push([N(on), 1]); }
    else if (l > -0.02 && off < 0.125 && Math.abs(p[2]) > BODY.shoulder[2] - 0.02) { const a = smooth(-0.02, 0.1, l), b = smooth(BODY.upper - 0.06, BODY.upper + 0.06, l); w.push([N("chest"), 1 - a], [N(`upper${f}`), a * (1 - b)], [N(`fore${f}`), a * b]); }
    else if (u < 0.03) {
      const h = hung[N(`thigh${f}`)].p, k = hung[N(`shin${f}`)].p, a = hung[N(`foot${f}`)].p, t = smooth(0.05, -0.11, u) * smooth(-0.012, 0.03, s * p[2] + 0.02), b = smooth(k[1] + 0.065, k[1] - 0.065, p[1]), c = Math.max(smooth(a[1] + 0.045, a[1] - 0.01, p[1]), p[1] < 0.12 ? smooth(0.05, 0.08, p[0]) : 0), e = c * smooth(BODY.ball - 0.02, BODY.ball + 0.025, p[0]); void h;
      w.push([N("pelvis"), 1 - t], [N(`thigh${f}`), t * (1 - b)], [N(`shin${f}`), t * b * (1 - c)], [N(`foot${f}`), t * b * (c - e)], [N(`toe${f}`), t * b * e]);
    } else { w.push(...back(u)); if (broad !== 1) pos[i * 3 + 2] *= broad; }
    const top = w.sort((x, y) => y[1] - x[1]).slice(0, 4), all = top.reduce((x, y) => x + y[1], 0) || 1; top.forEach(([b, k], j) => ((bone[i * 4 + j] = b), (part[i * 4 + j] = k / all)));
  }
  return { pos, nor: both(mesh.normals!, sheet.normals!), col: both(mesh.colors, sheet.colors), idx: Uint32Array.from([...mesh.indices!, ...Array.from(sheet.indices!, (k) => k + m)]), bone, part, n, boned: m, cloak: cutOf(name, broad) };
}
/** The bones at a moment, as they move the points of the body that was hung up: twelve numbers each, three rows of a turn and a shift (into the body's own frame: x ahead, y up, z to the right). */
export function bonesOf(o: Pose, to = new Float32Array(BONES.length * 12), at = 0): Float32Array {
  const list: Joint[] = [o.pelvis, o.waist, o.chest, o.head, o.pack, ...o.thigh, ...o.shin, ...o.foot, ...o.toe, ...o.upper, ...o.fore];
  list.forEach((j, b) => { const h = hung[b]; for (let r = 0; r < 3; r++) { let shift = j.p[r]; for (let c = 0; c < 3; c++) { let v = 0; for (let k = 0; k < 3; k++) v += j.r[k][r] * h.r[k][c]; to[at + b * 12 + r * 4 + c] = v; shift -= v * h.p[c]; } to[at + b * 12 + r * 4 + 3] = shift; } });
  return to;
}

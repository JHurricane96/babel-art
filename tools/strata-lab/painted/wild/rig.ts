// One skeleton for all that go on four legs, taken from the numbers the artist builds them with (../../concept/models/beast-kit.ts, `Build`): where its joints are, how long its bones; and for every point of its mesh how much it goes with which bone.
// So nothing of a body has to be made again, and what one kind learns to do, all can. (sums/rig.ts holds it against the artist's own poses: walking, running, grazing, looking up.)
// Metres of its own size; x ahead, y up, z to its right (as the kit has them), the ground at 0.
import { type Build, type Kit, type Ring, build, frame, poseAt } from "../../concept/models/beast-kit";
import type { MeshData } from "../../concept/models/types";
export type V3 = [number, number, number];
/** Rows: where a bone's own x, y and z go. */
export type M3 = [V3, V3, V3];
/** Where a bone is and how it is turned. */
export interface Joint { p: V3; r: M3 }
/** The trunk in three (over the hind legs, in the middle, over the fore), the neck in four, the head; each leg's four bones (near and far hind, near and far fore: thigh, shank, cannon, foot); the tail in four; and two places on the neck where hair hangs that keeps hanging, whichever way the neck goes; and an elephant's trunk in four (who has none: they lie on the head, and nothing holds on to them). */
export const BONES = ["rump", "loin", "chest", "neck0", "neck1", "neck2", "neck3", "head", ...[0, 1, 2, 3].flatMap((i) => ["thigh", "shank", "cannon", "foot"].map((n) => `${n}${i}`)), "tail0", "tail1", "tail2", "tail3", "hair0", "hair1", "trunk0", "trunk1", "trunk2", "trunk3"] as const;
export const COUNT = BONES.length, [RUMP, LOIN, CHEST, NECK, HEAD, LEGS, TAIL, HAIR, TRUNK] = [0, 1, 2, 3, 7, 8, 24, 28, 30];
const DEG = Math.PI / 180, clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = (a: V3): V3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** A turn applied to something. */
export const by = (r: M3, v: V3): V3 => [r[0][0] * v[0] + r[1][0] * v[1] + r[2][0] * v[2], r[0][1] * v[0] + r[1][1] * v[1] + r[2][1] * v[2], r[0][2] * v[0] + r[1][2] * v[1] + r[2][2] * v[2]];
/** Turned to the side (`yaw`: toward its right), up (`pitch`), over to its right (`roll`): radians. */
export function turned(pitch: number, yaw = 0, roll = 0): M3 {
  const [cp, sp, cy, sy, cr, sr] = [Math.cos(pitch), Math.sin(pitch), Math.cos(yaw), Math.sin(yaw), Math.cos(roll), Math.sin(roll)], x: V3 = [cp * cy, sp, cp * sy], u: V3 = [-sp * cy, cp, -sp * sy], s: V3 = [-sy, 0, cy];
  return [x, [u[0] * cr + s[0] * sr, u[1] * cr + s[1] * sr, u[2] * cr + s[2] * sr], [s[0] * cr - u[0] * sr, s[1] * cr - u[1] * sr, s[2] * cr - u[2] * sr]];
}
/** A bone that points from one place to another, its own y (down along it, as it hangs: `-y`) that way, and its z as near as can be to `side`. */
export function pointing(from: V3, to: V3, side: V3): M3 { const y = unit(sub(from, to)), z = unit(add(side, y, -dot(side, y))); return [cross(y, z), y, z]; }

/** What is known of a kind: its numbers, taken from what the artist built it with. */
export interface Rig {
  b: Build;
  /** Height of the line its trunk is turned about; its three places along it. */
  back: number; at: [number, number, number];
  /** Where every bone is as it stands (rest). */
  rest: Joint[];
  /** From the root of its tail to the tip, and where that is. */
  tail: { at: V3; long: number; /** Its four bones, end to end, as it is hung up; and how far back it lies then (radians: 0 hangs, a quarter turn is straight back). */ bones?: V3[]; back: number; /** A cat's long tail is hung up straight out behind it, or its end would lie on the ground: how it hangs then, each quarter (radians back from straight down). */ hang?: number[]; /** How far each of the four has to turn to be in line with the whole (radians). */ bent?: number[] };
  /** An elephant's trunk as it is hung up: where it begins, seen from the head, and each quarter's length and lean (radians up from level). */
  nose?: { at: V3; long: number[]; lean: number[] };
  /** The length of its hind legs, for all that goes by its size. */
  leg: number;
}
const rigs = new WeakMap<Build, Rig>();
/** Its joints as the kit has them in one of its own poses. */
type Pose = ReturnType<typeof poseAt>;
export function rigOf(b: Build): Rig {
  const was = rigs.get(b); if (was) return was;
  const R: Rig = { b, back: (b.hind.at[1] + b.fore.at[1]) / 2 + 0.1, at: [b.hind.at[0], (b.hind.at[0] + b.fore.at[0]) / 2, b.fore.at[0]], rest: [], tail: { at: [b.trunk[0][0], b.trunk[0][1], 0], long: 0.3, back: 0.32 }, leg: b.hind.at[1] };
  R.rest = fromKit(R, standing(b)); rigs.set(b, R); return R;
}
const cat = (b: Build) => b.lies === "sphinx";
/** As it stands with its head up, its legs straight under it: what it is hung up in. */
export function standing(b: Build): Pose { const p = poseAt({ ...b, rests: false }, "raise", 1); return { ...p, pitch: 0, rise: 0, bow: 0, neck: b.neck.lie + 0.5 * (b.carry.walk[0] - b.neck.lie), nose: b.carry.walk[1], ...(cat(b) ? { tail: 1 } : {}), feet: p.feet.map((f, i) => ({ ...f, x: (i < 2 ? 0.02 : 0.01) * b.hind.at[1], lean: 24 })) }; }
/** Where a leg's joints are, from its top and where its foot is to be: hip, stifle, hock, fetlock, toe; or shoulder, elbow, knee, fetlock, toe. As the kit bends them (thigh and cannon keep an angle between them; the knee folds the fore leg back), but in room, not only seen from the side: `side` is where the leg's own right is.
 * `lean`: how far its last bone leans ahead (degrees; as the kit has it, before `Leg.lean`), `fold`: how folded it is. */
export function legOf(b: Build, hind: boolean, top: V3, toe: V3, lean: number, fold: number, side: V3, ahead: V3): V3[] {
  const l = hind ? b.hind : b.fore, up: V3 = cross(side, ahead), [a, B, c, d] = l.len, le = lean * (l.lean ?? 1) * DEG, end: V3 = add(add([0, 0, 0], ahead, Math.sin(le)), up, -Math.cos(le)), fet = add(toe, end, -d), way = sub(fet, top);
  // in the plane through the top and the fetlock that holds what is ahead of it
  const far = Math.hypot(...way) || 1e-6, n = unit(way), e = unit(add(ahead, n, -dot(ahead, n)));
  const reach = (l1: number, l2: number, bend: number, r: number): [number, number] => { const m = clamp(r, Math.abs(l1 - l2) + 0.02, (l1 + l2) * 0.995), u = (l1 * l1 - l2 * l2 + m * m) / (2 * m); return [u, bend * Math.sqrt(Math.max(0, l1 * l1 - u * u))]; }, at = (o: V3, u: number, h: number): V3 => add(add(o, n, u), e, h);
  if (hind) {
    const k = ((l.hock ?? -22) + 20 * fold) * DEG, long = Math.sqrt(a * a + c * c + 2 * a * c * Math.cos(k)), off = Math.atan2(c * Math.sin(k), a + c * Math.cos(k)), m = clamp(far, Math.abs(long - B) + 0.02, (long + B) * 0.995), [u, h] = reach(long, B, 1, far), th = Math.atan2(h, u) - off, cn = th + k;
    const stifle = at(top, a * Math.cos(th), a * Math.sin(th)), f = at(top, m, 0), hock = at(f, -c * Math.cos(cn), -c * Math.sin(cn)); return [top, stifle, hock, f, add(f, end, d)];
  }
  const bend = (4 + 118 * fold) * DEG, low = Math.sqrt(B * B + c * c + 2 * B * c * Math.cos(bend)), m = clamp(far, Math.abs(a - low) + 0.02, (a + low) * 0.995), [u, h] = reach(a, low, -1, far), elbow = at(top, u, h), f = at(top, m, 0), w = unit(sub(f, elbow)), v = unit(add(e, w, -dot(e, w))), long = Math.hypot(...sub(f, elbow)), q = (B * B - c * c + long * long) / (2 * long), g = Math.sqrt(Math.max(0, B * B - q * q));
  return [top, elbow, add(add(elbow, w, q), v, g), f, add(f, end, d)];
}
/** The four bones of a leg from its joints. */
export const bonesOfLeg = (j: V3[], side: V3): Joint[] => [0, 1, 2, 3].map((k) => ({ p: j[k], r: pointing(j[k], j[k + 1], side) }));
/** Where hair hangs from a neck: from under its lower and its upper half, upright. */
export const hangs = (b: Build, J: Joint[], /** Blown back by how it runs: how far (m). */ blown: V3 = [0, 0, 0]): Joint[] => [1, 2].map((k) => { const under = b.neck.r.reduce((a, q) => (Math.abs(q[0] - k / 3) < Math.abs(a[0] - k / 3) ? q : a))[4]; const a = J[NECK + k].r[0], l = Math.hypot(a[0], a[2]) || 1, yaw = Math.atan2(a[2] / l, Math.max(0.2, a[0] / l)); return { p: add(add(J[NECK + k].p, J[NECK + k].r[1], -0.85 * under), by(turned(0, yaw), blown)), r: turned(0, yaw) }; });
/** The tail's four bones, end to end from its root, each turned as told. As it is hung up it falls a little back. */
export const tailed = (R: Rig, root: V3, r: [M3, M3, M3, M3]): Joint[] => { let p = root; return r.map((q, k) => { const j = { p, r: q }; p = add(p, by(q, R.tail.bones?.[k] ?? [-0.08 * R.tail.long, -0.24 * R.tail.long, 0])); return j; }); };
/** How far the tail is turned up from how it is hung, to be so high (0: as it hangs, 1: near straight out). One that lies straight back already hardly rises. */
export const lifted = (R: Rig, high: number) => R.tail.hang ? 0 : -Math.max(0, clamp(high) * 62 * DEG + 0.24 - Math.max(0.24, R.tail.back));
/** The trunk's four bones, from where the head is and how each quarter leans (radians up from level, seen from the side) and is turned aside. */
export function nosed(R: Rig, head: Joint, lean?: number[], aside = 0): Joint[] { if (!R.nose) return [head, head, head, head]; const yaw = Math.atan2(head.r[0][2], head.r[0][0]); let p = add(head.p, by(head.r, R.nose.at)); return R.nose.long.map((l, k) => { const r = turned((lean ?? R.nose!.lean)[k], yaw + aside * (k + 1) * 0.25), j = { p, r }; p = add(p, r[0], l); return j; }); }
/** All bones in one of the kit's own poses. */
export function fromKit(R: Rig, p: Pose): Joint[] {
  const { b } = R, F = frame(b, p), J: Joint[] = [], side: V3 = [0, 0, 1], ahead: V3 = [1, 0, 0];
  for (const x of R.at) J.push({ p: F.B(x, R.back), r: turned(F.leanAt(x)) });
  for (const s of [0, 1 / 3, 2 / 3, 1]) { const q = F.onNeck(s); J.push({ p: q.c, r: q.ax as M3 }); }
  J.push({ p: F.H(0, 0), r: F.hx as M3 });
  for (let i = 0; i < 4; i++) {
    const hind = i < 2, l = hind ? b.hind : b.fore, s = i % 2 ? -1 : 1, f = p.feet[i], give = (hind ? 0.06 : 0.2) * f.x, t = F.B(l.at[0] + give, l.at[1]), z = l.z * s;
    // (the kit bends a leg as seen from the side, and spreads it after)
    const j = legOf(b, hind, [t[0], t[1], 0], [l.at[0] + f.x + (hind ? -0.04 : 0.03) * l.at[1], f.y, 0], f.lean, f.fold, side, ahead).map((q, k): V3 => [q[0], q[1], ([0.72, 0.96, 1, 1, 1][k] * z) + (f.out ?? 0) * [0, 0.6, 1, 1, 1][k] * s]);
    J.push(...bonesOfLeg(j, side));
  }
  const out = lifted(R, p.tail), root = F.B(R.tail.at[0], R.tail.at[1]), r = turned(out); J.push(...tailed(R, root, [r, r, r, r])); J.push(...hangs(b, J)); J.push(...nosed(R, J[HEAD]));
  return J;
}
/** What the card is told (three rows of four for each bone): from where a point is as it is hung up to where it is now. */
export function matrices(R: Rig, J: Joint[], to: Float32Array<ArrayBuffer> = new Float32Array(COUNT * 12)): Float32Array<ArrayBuffer> {
  for (let k = 0; k < COUNT; k++) {
    const a = R.rest[k], q = J[k]; for (let i = 0; i < 3; i++) { let t = q.p[i]; for (let j = 0; j < 3; j++) { const m = q.r[0][i] * a.r[0][j] + q.r[1][i] * a.r[1][j] + q.r[2][i] * a.r[2][j]; (to[k * 12 + i * 4 + j] = m), (t -= m * a.p[j]); } to[k * 12 + i * 4 + 3] = t; }
  }
  return to;
}

export interface Skin { mesh: MeshData; flow: Float32Array; /** For each point four bones, and how much of each (0 to 1, together 1). */ bone: Uint8Array; part: Float32Array }
type Part = [bone: number, much: number][];
/** The mesh as it is hung up, and with which bones each of its points goes. The points come in the order the kit makes them: trunk, neck, head, legs; then what the artist adds (`more`), which says by itself where it holds on. */
export function skinOf(b: Build, detail: number): Skin {
  const R = rigOf(b), parts: Part[] = [], [r0, r1, r2] = R.at, two = (a: number, z: number, k: number): Part => (k <= 0 ? [[a, 1]] : k >= 1 ? [[z, 1]] : [[a, 1 - k], [z, k]]), ease = (k: number) => { const t = clamp(k); return t * t * (3 - 2 * t); };
  // (between two places on the trunk softly; the kit bends it in one curve)
  const trunk = (x: number): Part => (x < r1 ? two(RUMP, LOIN, (x - r0) / (r1 - r0)) : two(LOIN, CHEST, (x - r1) / (r2 - r1))), neck = (s: number): Part => { const u = clamp(s) * 3, i = Math.min(2, Math.floor(u)); return two(NECK + i, NECK + i + 1, u - i); }, head: Part = [[HEAD, 1]], mixed = (a: Part, z: Part, k: number): Part => { const m = new Map<number, number>(); for (const [q, w] of a) m.set(q, (m.get(q) ?? 0) + w * (1 - k)); for (const [q, w] of z) m.set(q, (m.get(q) ?? 0) + w * k); return [...m]; };
  // (the small ones have the far one's few rings in the middle version, too: `light` in the kit, which counts the same way)
  const thin = b.light && detail === 1 ? 0 : detail, SIDES = [7, 11, 16][thin], FINE = [1, 2, 3][thin], hull = (given: Part[], sides: number, fine: number) => { const n = (given.length - 1) * fine; for (let k = 0; k <= n; k++) { const i = Math.min(given.length - 2, Math.floor(k / fine)), w = mixed(given[i], given[i + 1], k / fine - i); for (let j = 0; j < sides; j++) parts.push(w); } parts.push(given[0], given[given.length - 1]); };
  hull(b.trunk.map((q) => trunk(q[0])), b.round ? b.round[detail].length * 2 : SIDES, (b.fine ?? [1, 2, 4])[thin]);
  // (where it leaves the trunk the neck goes half with it)
  hull(b.neck.r.map((q) => (q[0] < 0 ? mixed(neck(0), trunk(b.neck.at[0]), ease(-q[0] / 0.2) * 0.6) : neck(q[0]))), SIDES, b.nape ? (b.fine ?? [1, 2, 4])[thin] : FINE);
  hull(b.head.map(() => head), Math.max(6, SIDES - 3), b.face ? (thin < detail ? 2 : [1, 3, 6][detail]) : FINE);
  for (let i = 0; i < 4; i++) {
    const l = i < 2 ? b.hind : b.fore, B = trunk(l.at[0] + (i < 2 ? -0.03 : -0.05) * l.at[1]), L = LEGS + i * 4, T: Part = [[L, 1]], S: Part = [[L + 1, 1]], C: Part = [[L + 2, 1]], E: Part = [[L + 3, 1]];
    hull([B, mixed(T, B, 0.35), T, mixed(T, S, 0.5), S, mixed(S, C, 0.5), C, C, mixed(C, E, 0.5), E, E, E], [5, 7, 10][thin], b.limb ? [1, 3, 4][thin] : thin ? 2 : 1);
  }
  const J0 = fromKit(R, standing(b));
  // ---- What the artist adds: every point it asks for says what it holds on to.
  const skins = parts.length; type Held = { p: V3; w: Part }; let now: Held[] = [], all: Held[] = [], rooted: Held | undefined, begun = false; const tails: { w: Part; p: V3 }[] = [], note = (p: V3, w: Part): V3 => { if (!begun) (now = []), (begun = true); const h = { p, w }; now.push(h), all.push(h); return p; };
  const nearest = (L: Held[], p: V3) => { let best = L[0], d = 1e9; for (const h of L) { const e = Math.hypot(...sub(h.p, p)); if (e < d) (d = e), (best = h); } return { best, d }; };
  // (a tail is a root on the rump, and points of its own that hang from there)
  const held = (p: V3): Part => { const near = nearest(now.length ? now : all, p); if (near.d > 1e-4 && rooted && p[0] < r0 && Math.abs(p[2]) < 0.35 * R.leg && nearest(all, p).d > 1e-4 && Math.hypot(...sub(p, rooted.p)) < Math.max(1.4 * R.leg, 1.15 * (b.tail?.long ?? 0)) && near.best.p[0] < r0) { const w = [...rooted.w]; tails.push({ w, p }); return w; } return near.best?.w ?? trunk(p[0]); };
  const spy = (k: Kit): Kit => ({
    ...k, B: (x, y, z) => { const p = k.B(x, y, z), h = note(p, trunk(x)); if (x < r0 && Math.abs(z ?? 0) < 1e-6) rooted = now[now.length - 1]; return h; }, on: (x, up, side, off) => note(k.on(x, up, side, off), trunk(x)), N: (s, up, z) => note(k.N(s, up, z), neck(s)), H: (f, up, z) => note(k.H(f, up, z), head),
    rod: (pts, rs, c, swing, sides = [4, 5, 7][thin]) => {
      // (what begins at the head, as thick as an arm, and hangs a metre down from there is a trunk)
      const n = pts.length - 1, H = J0[HEAD]; /* (by its own legs, not by the metre: a calf's was no trunk to it, and never moved) */ const tall = b.hind.at[1]; if (n > 4 && pts[0][1] - pts[n][1] > 0.5 * tall && rs[0] > 0.06 * tall && Math.hypot(...sub(pts[0], H.p)) < 0.72 * tall) { const at = (s: number): V3 => { const u = clamp(s) * n, i = Math.min(n - 1, Math.floor(u)); return add(pts[i], sub(pts[i + 1], pts[i]), u - i); }, q = [0, 0.25, 0.5, 0.75, 1].map(at), d = sub(q[0], H.p), t = (v: V3): V3 => [dot(H.r[0], v), dot(H.r[1], v), dot(H.r[2], v)]; R.nose = { at: t(d), long: [0, 1, 2, 3].map((k) => Math.hypot(...sub(q[k + 1], q[k]))), lean: [0, 1, 2, 3].map((k) => Math.atan2(q[k + 1][1] - q[k][1], q[k + 1][0] - q[k][0])) }; R.rest = fromKit(R, standing(b)); pts.forEach((_p, i) => { const s = (i / n) * 4 - 0.5, k = Math.max(0, Math.min(2, Math.floor(s))), w = i === 0 ? ([[HEAD, 0.5], [TRUNK, 0.5]] as Part) : two(TRUNK + k, TRUNK + k + 1, ease(s - k)); for (let j = 0; j < sides; j++) parts.push(w); }); begun = false; k.rod(pts, rs, c, swing, sides); return; }
      for (const p of pts) { const w = held(p); for (let j = 0; j < sides; j++) parts.push(w); } begun = false; k.rod(pts, rs, c, swing, sides); },
    lock: (root, way, long, thick, c, swing, fall) => {
      // (a lock that falls straight down from the neck goes on hanging; one that lies along it goes with it)
      const w = held(root), n = [2, 3, 4][thin], up = w[0][0] >= NECK && w[0][0] < HEAD, down = up && -way[1] / Math.hypot(...way) > 0.8 && long > 0.1, h: Part = down ? two(HAIR, HAIR + 1, w.reduce((a, [q, m]) => a + (q - NECK) * m, 0) - 1) : w;
      for (let i = 0; i <= n; i++) { const q = down ? mixed(w, h, ease((i / n) * 1.6)) : w; for (let j = 0; j < 3; j++) parts.push(q); } begun = false; k.lock(root, way, long, thick, c, swing, fall); },
    sheet: (rows, thick, c, swing) => { for (let f = 0; f < 2; f++) for (const row of rows) for (const p of row) parts.push(held(p)); begun = false; k.sheet(rows, thick, c, swing); },
  });
  const made = build({ ...b, rests: false, more: (k) => b.more(spy(k)) }, standing(b), detail), n = made.mesh.positions.length / 3;
  // (dabs of paint lie on the skin: each of their points goes with the four points of it that it lies on)
  if (made.stuck) { const { first, on, share } = made.stuck; if (first !== skins) throw new Error(`the dabs begin at ${first}, and the skin ends at ${skins}`); const dabs: Part[] = []; for (let i = 0; i < on.length; i += 4) { const m = new Map<number, number>(); for (let j = 0; j < 4; j++) for (const [q, w] of parts[on[i + j]]) m.set(q, (m.get(q) ?? 0) + w * share[i + j]); dabs.push([...m]); } parts.splice(skins, 0, ...dabs); }
  if (parts.length !== n) throw new Error(`the kit makes ${n} points now, and the skeleton knows of ${parts.length}`);
  if (rooted) { const root = rooted.p, long = tails.reduce((m, q) => Math.max(m, Math.hypot(...sub(q.p, root))), 0); if (long > 0.02) { R.tail.at = root; R.tail.long = long; { const at = [0.25, 0.5, 0.75, 1].map((s) => { let n = 0, q: V3 = [0, 0, 0]; for (const w of [0.09, 0.2, 0.4]) { for (const t of tails) if (Math.abs(Math.hypot(...sub(t.p, root)) / long - s) < w) (q = add(q, t.p)), n++; if (n) break; } return n ? ([q[0] / n, q[1] / n, 0] as V3) : add(root, [-0.32, -0.95, 0], s * long); }), tip = sub(at[3], root); R.tail.bones = at.map((q, k) => sub(q, k ? at[k - 1] : root)); R.tail.back = Math.atan2(-tip[0], -tip[1]); if (cat(b)) R.tail.hang = [0.36, 0.52, 0.98, 1.42]; R.tail.bent = R.tail.bones.map((v) => Math.atan2(-v[0], -v[1]) - R.tail.back); } const now = new Map<Part, Part>(); for (const q of tails) { const s = Math.hypot(...sub(q.p, root)) / long; now.set(q.w, mixed(((u: number) => { const i = Math.min(2, Math.floor(u)); return two(TAIL + i, TAIL + i + 1, ease(u - i)); })(clamp(s * 4 - 0.5, 0, 3)), rooted.w, 0.7 * (1 - ease(s / 0.18)))); } parts.forEach((w, j) => (parts[j] = now.get(w) ?? w)); R.rest = fromKit(R, standing(b)); } }
  const bone = new Uint8Array(n * 4), part = new Float32Array(n * 4); parts.forEach((w, i) => { const s = [...w].sort((x, y) => y[1] - x[1]).slice(0, 4), t = s.reduce((x, q) => x + q[1], 0); s.forEach(([q, m], j) => ((bone[i * 4 + j] = q), (part[i * 4 + j] = m / t))); });
  return { mesh: made.mesh, flow: made.flow, bone, part };
}
export type { Ring };

// What all of the travellers' movement is told in: the body's measures, its joints, a gap to leap over. (Here every joint was once reckoned by formula, 2026-12-25 to -26; now they move as recordings of real people do: people.ts, body.ts, goer.ts.)
// Lengths are those of a body 1.75 m tall ("body metres"); `size` says how many metres of the world that is. Somebody larger moves more slowly, by the root of their size, as large bodies do.
// Directions: x east, y up, z north; a heading of 0 looks north, and grows toward east. In the body's own frame: x ahead, y up, z to the right.
export type V3 = [number, number, number];
/** The body: hip joints to the side of the hips' middle, thigh, shin, how high the ankle stands, from the ankle back to the heel and ahead to the ball of the foot; the shoulders; the arm. (concept/models/people.ts) */
export const BODY = { hip: 0.095, thigh: 0.42, shin: 0.41, ankle: 0.08, heel: 0.07, ball: 0.125, stand: 0.888, shoulder: [-0.012, 0.469, 0.172] as V3, upper: 0.29, fore: 0.335, waist: 0.12, chest: 0.3, neck: 0.53 };
/** Every joint at a moment, in the body's own frame about `at` (on the ground under the hips' middle as somebody stands, in body metres of the world) and `yaw`. Rows of a turn: where the body's x, y and z go. */
export interface Joint { p: V3; r: [V3, V3, V3] }
export interface Pose { at: V3; yaw: number; pelvis: Joint; waist: Joint; chest: Joint; head: Joint; thigh: [Joint, Joint]; shin: [Joint, Joint]; foot: [Joint, Joint]; toe: [Joint, Joint]; upper: [Joint, Joint]; fore: [Joint, Joint]; pack: Joint; /** Degrees, for whoever checks: thigh, knee, and the foot's tilt. */ told: { thigh: [number, number]; knee: [number, number]; tilt: [number, number] } }
/** An arm: the shoulder's swing ahead and out to the side, the elbow's bend, and the forearm's turn inward (degrees). */
export type Arm = [number, number, number, number];
/** A gap on the way: where one leaps off and where one comes down (the ankles), at which metre of the way each is, and which way one looks. */
export interface Gap { s0: number; s1: number; a: { x: number; y: number; z: number }; b: { x: number; y: number; z: number }; yaw: number; /** Whether there is room to run up to it, and to run on after it (body metres of ground before and after). */ before: number; after: number }

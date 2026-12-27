// Floating islands one can walk on (docs/strata-islands.md): where they are, how far their edge reaches and how high the ground is on them. A country tells them (Shaper.tops in land.ts; ../painted/regions.ts). The land says
// the ground and the country on top of one only to who asks from there (`onTop`): the fine land, what grows and what is built. The middle and the far land go on telling what lies below.

/** So far beyond its edge the fine land still tells the island's height (m, straight out from its middle), that no point of its top is mixed with the land below. */
export const LEDGE = 9;
/** The mark of a cell of the fine land that is an island's: the country's number with this added (there are fewer than 100 countries); and where water stands on it, whose cells have 255 there, the same added to their kind. */
export const ALOFT = 128;
const TAU = 2 * Math.PI,
  N = 720;
export class Top {
  /** How far out its edge is, all round; from its middle at angles i / N of a turn, from east toward south. (South, for the models' z goes there.) */
  private rims = new Float32Array(N + 1);
  /** How much nearer the edge is than it is straight out from the middle, for it runs aslant to that (0 to 1). */
  private slant = new Float32Array(N + 1);
  /** How far from its middle the fine land may be its own (m). */
  readonly reach: number;
  /** `edge`: points along its edge, in order all round (world, so many that they lie closer than a degree or so); `ground`: how high it is at a place, and how high water stands there (or -1e9). */
  constructor(readonly x: number, readonly z: number, /** What country it is. */ readonly biome: number, edge: [number, number][], readonly ground: (this: Top, x: number, z: number) => { h: number; level: number }, /** Whether the way goes over it; which way it lies there (east, north); what the island is; and a place in its own measure: metres along that way from its middle, and beside it. */ readonly trodden: boolean, readonly along: [number, number], readonly kind: string, readonly local: (x: number, z: number) => [number, number], /** The country a place on it is painted and planted as, where that is another than its own. */ readonly land?: (x: number, z: number) => number | undefined) {
    // Straight out from its middle, as far as the edge ever goes there. (Its points were put in order of their angle: where it bends back, so that a line from the middle meets it three times, near and far ones took turns
    // and stood out as needles up to 190 m long. The artist's, 2026-12-25.)
    const l = edge.map(([a, b]): [number, number] => [a - x, z - b]);
    l.forEach(([u, v], k) => {
      const [p, q] = l[(k + 1) % l.length], a = Math.atan2(v, u), turn = Math.atan2(u * q - v * p, u * p + v * q), from = Math.min(a, a + turn), to = Math.max(a, a + turn), way = u * (q - v) - v * (p - u);
      for (let i = Math.ceil((from / TAU) * N); i <= (to / TAU) * N; i++) {
        const c = Math.cos((i / N) * TAU), s = Math.sin((i / N) * TAU), across = c * (q - v) - s * (p - u), r = Math.abs(across) > 1e-9 ? way / across : Math.hypot(u, v), n = ((i % N) + N) % N;
        if (r > this.rims[n] && r < 1.01 * Math.max(Math.hypot(u, v), Math.hypot(p, q))) this.rims[n] = r;
      }
    });
    // (a bay that goes in behind a corner is filled so far that its side is seen from the middle, if aslant)
    const fall = Math.exp((-3.5 * TAU) / N);
    for (const d of [1, -1]) for (let k = 0; k < 2 * N; k++) { const i = (((d * k) % N) + N) % N, j = (i + d + N) % N; this.rims[j] = Math.max(this.rims[j], fall * this.rims[i]); }
    this.rims[N] = this.rims[0];
    for (let i = 0; i <= N; i++) {
      const a = this.rims[(i + N - 2) % N], b = this.rims[(i + 2) % N], r = this.rims[i], d = (b - a) / ((4 / N) * TAU);
      this.slant[i] = Math.max(0.3, r / Math.hypot(r, d));
    }
    this.reach = this.rims.reduce((a, r, i) => Math.max(a, r + LEDGE / this.slant[i]), 0) + 1;
  }
  /** How far out its edge is at an angle (from east toward south). */
  rim(a: number) {
    const u = ((((a / TAU) % 1) + 1) % 1) * N, i = Math.floor(u);
    return this.rims[i] + (this.rims[i + 1] - this.rims[i]) * (u - i);
  }
  /** How far a place is inside its edge (m; less than 0: outside; right near the edge, and further in at least the right order). */
  inside(x: number, z: number) {
    // (nearly every point of the land asks all of them, and lies far from most: that must cost nothing)
    const u = x - this.x, v = this.z - z, far = this.reach;
    if (u > far || u < -far || v > far || v < -far) return -1e9;
    const d = Math.hypot(u, v);
    if (d > far) return -1e9;
    const a = Math.atan2(v, u);
    return (this.rim(a) - d) * this.slant[Math.round((((a / TAU) % 1) + 1) * N) % N];
  }
}

// Animals of the warm forests and their water: the crocodile and the monkey (a langur). Built and posed as the others are (beast-kit.ts).
import { clamp, hex, lerp, mix, smooth, sub, tone, type V3 } from "./mesh";
import { add, each, type Build, type Slice } from "./beast-kit";

const DEG = Math.PI / 180,
  h1 = (n: number) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

// ---- The crocodile, 4 m: a low log with a saw along its back; legs out to the side, a tail as long as the rest. In `graze` it lies on its belly.
const CR = { coat: hex("#514f3e"), dark: hex("#33322a"), under: hex("#a29a7c"), leg: hex("#4a4838") };
const CROC: Build = {
  melt: 0.05,
  coat: CR.coat,
  under: CR.under,
  pale: [-0.5, -0.8],
  trunk: ([[-0.86, 0.36, 0.05, 0.06, 0.06], [-0.78, 0.36, 0.13, 0.12, 0.12], [-0.58, 0.36, 0.2, 0.14, 0.15], [-0.25, 0.36, 0.265, 0.155, 0.18], [0.1, 0.36, 0.275, 0.155, 0.185], [0.42, 0.36, 0.235, 0.15, 0.16], [0.64, 0.36, 0.17, 0.125, 0.13], [0.74, 0.36, 0.06, 0.06, 0.06]] as Slice[]),
  // bars over the back, faint
  mark: (x, up, own) => mix(own, CR.dark, 0.55 * smooth(0.1, 0.6, Math.sin(x * 21)) * smooth(-0.3, 0.3, up)),
  hind: { at: [-0.62, 0.33], z: 0.3, len: [0.17, 0.16, 0.07, 0.09], r: [[0.075, 0.1], [0.06, 0.07], [0.043, 0.05], [0.04, 0.044], [0.05, 0.05], [0.07, 0.085]], low: CR.leg, hoof: CR.dark, hock: -20, lean: 1.4 },
  fore: { at: [0.46, 0.32], z: 0.27, len: [0.13, 0.14, 0.05, 0.08], r: [[0.06, 0.075], [0.048, 0.054], [0.037, 0.042], [0.035, 0.038], [0.045, 0.045], [0.062, 0.075]], low: CR.leg, hoof: CR.dark, lean: 1.4 },
  neck: { at: [0.62, 0.36], long: 0.3, lie: 0, r: [[-0.9, 0, 0.17, 0.11, 0.12], [-0.2, 0, 0.19, 0.13, 0.135], [0.4, 0, 0.172, 0.11, 0.12], [1, 0, 0.16, 0.085, 0.09]] },
  // broad at the jaw, long and flat, a knob at the nose
  head: [[-0.1, 0, 0.1, 0.06, 0.07], [0, 0.005, 0.175, 0.09, 0.095], [0.12, 0.005, 0.16, 0.088, 0.085], [0.24, -0.012, 0.13, 0.066, 0.078], [0.38, -0.024, 0.108, 0.05, 0.066], [0.5, -0.028, 0.098, 0.046, 0.06], [0.58, -0.024, 0.094, 0.058, 0.056], [0.625, -0.03, 0.06, 0.036, 0.04]],
  carry: { walk: [4, -4], run: [6, -4], look: [10, 4], graze: -4, stoop: 0, feed: [0, 0], tug: 0 },
  walk: { stride: 0.42, lift: 0.07, seconds: 1.2, land: [0, 0.5, 0.5, 0] },
  run: { stride: 0.62, lift: 0.1, seconds: 0.5, amble: true, rock: 1.5, rise: 0.02, bow: 0 },
  rests: true,
  tucks: false,
  more(k) {
    const n = [6, 11, 20][k.detail],
      long = 1.95,
      low = k.B(0, 0.36)[1],
      sway = clamp(k.pose.tail, -0.14, 0.14) / 0.06,
      r = (t: number) => lerp(0.145, 0.018, t ** 0.85),
      at = (t: number): V3 => {
        const q = k.B(-0.74 - long * t, 0.36);
        // it goes from side to side behind the body as the legs go, and comes down to the ground
        return [q[0], Math.max(r(t) * 0.95 + 0.01, lerp(low, 0.08, smooth(0, 0.55, t))), 0.16 * t * Math.sin(t * 4.2) + 0.1 * sway * Math.sin(t * 3.4) * t ** 0.5];
      };
    k.rod(Array.from({ length: n + 1 }, (_, i) => at(i / n)), Array.from({ length: n + 1 }, (_, i) => r(i / n)), (i) => mix(CR.coat, CR.dark, 0.5 * smooth(0, 0.6, Math.sin(i * [2.5, 2.5, 1.25][k.detail]))), 0.05, [5, 7, 9][k.detail]);
    // the saw: two rows of plates over the back that run into one along the tail, highest there
    for (const s of [1, -1]) each([5, 10, 17][k.detail], (t) => { const x = lerp(0.5, -0.8, t); k.rod([k.on(x + 0.045, 0.9, s, -0.01), k.on(x - 0.01, 0.92, s, 0.018), k.on(x - 0.045, 0.9, s, -0.01)], [0.03, 0.022, 0.024], tone(CR.dark, 1.15), 0, 3); });
    each([6, 12, 22][k.detail], (t) => { const u = lerp(0.03, 0.9, t), q = at(u), h = 0.02 + 0.035 * Math.sin(Math.PI * Math.min(1, u * 1.4)); k.rod([add(q, [0.05, r(u) * 0.8, 0]), add(q, [-0.03, r(u) + h, 0]), add(q, [-0.05, r(u) * 0.8, 0])], [0.02, 0.014, 0.018], tone(CR.dark, 1.1), 0, 3); });
    // the ridges over its eyes, which with its nose are what shows of it in the water
    for (const s of [1, -1]) k.rod([k.H(0.06, 0.07, 0.085 * s), k.H(0.12, 0.115, 0.085 * s), k.H(0.2, 0.055, 0.075 * s)], [0.03, 0.036, 0.02], tone(CR.coat, 0.85));
  },
};

// ---- The langur, 0.5 m at the shoulder: silver grey and slim, long arms and legs, black face and hands in a pale ruff, a tail longer than itself carried up and over.
const MK = { coat: hex("#9a9184"), pale: hex("#c3baa8"), black: hex("#2d2927"), back: hex("#7d7468") };
const MONKEY: Build = {
  melt: 0.045,
  coat: MK.coat,
  under: MK.pale,
  pale: [-0.1, -0.7],
  trunk: ([[-0.3, 0.5, 0.025, 0.035, 0.035], [-0.27, 0.5, 0.075, 0.075, 0.075], [-0.17, 0.5, 0.088, 0.083, 0.088], [-0.03, 0.49, 0.083, 0.076, 0.085], [0.1, 0.475, 0.09, 0.083, 0.1], [0.19, 0.475, 0.08, 0.08, 0.09], [0.245, 0.48, 0.03, 0.035, 0.04]] as Slice[]),
  shag: () => 0.005,
  mark: (_x, up, own) => mix(own, MK.back, 0.6 * smooth(0.2, 0.9, up)),
  limb: (t, own) => mix(own, MK.black, smooth(0.66, 0.78, t)),
  hind: { at: [-0.21, 0.48], z: 0.07, len: [0.21, 0.2, 0.06, 0.09], r: [[0.055, 0.085], [0.036, 0.046], [0.022, 0.027], [0.021, 0.024], [0.023, 0.025], [0.024, 0.038]], low: MK.coat, hoof: MK.black, hock: -12, lean: 1.8 },
  fore: { at: [0.17, 0.44], z: 0.068, len: [0.195, 0.205, 0.045, 0.07], r: [[0.045, 0.06], [0.032, 0.037], [0.021, 0.024], [0.02, 0.022], [0.021, 0.023], [0.023, 0.034]], low: MK.coat, hoof: MK.black, lean: 1.8 },
  neck: { at: [0.17, 0.5], long: 0.15, lie: 30, r: [[-0.3, 0, 0.065, 0.07, 0.085], [0.4, 0, 0.062, 0.062, 0.068], [1, 0, 0.055, 0.053, 0.056]] },
  head: [[-0.06, 0.01, 0.035, 0.04, 0.035], [-0.01, 0.024, 0.074, 0.066, 0.062], [0.04, 0.02, 0.07, 0.06, 0.062], [0.07, 0.008, 0.05, 0.045, 0.05, MK.black], [0.098, -0.008, 0.033, 0.03, 0.036, MK.black], [0.118, -0.018, 0.02, 0.017, 0.022, MK.black]],
  carry: { walk: [40, -14], run: [24, -8], look: [58, -4], graze: -56, stoop: 11, tug: 10 },
  walk: { stride: 0.47, lift: 0.07, seconds: 0.75 },
  run: { stride: 1.75, lift: 0.17, seconds: 0.42, rock: 9, rise: 0.08, bow: 24 },
  tall: 0,
  crouch: 0.05,
  more(k) {
    // the pale hair that stands round its face
    each([8, 20, 46][k.detail], (_t, i) => {
      const a = i * 2.4,
        [c, s] = [Math.cos(a), Math.sin(a)];
      k.lock(k.H(0.03 - 0.03 * h1(i), 0.02 + 0.045 * s, 0.05 * c), sub(k.H(-0.03, 0.02 + 0.11 * s, 0.12 * c), k.H(0.035, 0.02 + 0.045 * s, 0.05 * c)), 0.045 + 0.02 * k.R(), [0.03, 0.022, 0.014][k.detail], tone(MK.pale, 0.85 + 0.25 * k.R()), 0.005);
    });
    // up from the rump, back and over; streaming behind when it runs
    const n = [6, 11, 20][k.detail],
      long = 0.92,
      run = smooth(0.3, 0.7, k.pose.tail),
      side = run < 0.5 ? k.pose.tail : 0;
    const pts: V3[] = [k.B(-0.28, 0.53)];
    for (let i = 1; i <= n; i++) {
      const t = (i - 0.5) / n,
        a = lerp(lerp(118, 74, smooth(0, 0.35, t)) + 175 * smooth(0.25, 1, t), 158 + 40 * Math.sin(4 * t), run) * DEG,
        q = pts[i - 1];
      pts.push([q[0] + (Math.cos(a) * long) / n, Math.max(0.025, q[1] + (Math.sin(a) * long) / n), q[2] + (side * 2.4 * t * long) / n]);
    }
    k.rod(pts, pts.map((_, i) => 0.0185 * (i > n - 2 ? 1.15 : 1) * (i === n ? 0.4 : 1)), (i) => mix(MK.back, MK.pale, smooth(0.8, 1, i / n)), 0.2, [4, 5, 7][k.detail]);
  },
};
export const WARM_BEASTS: Record<string, Build> = { crocodile: CROC, monkey: MONKEY, "monkey-sitting": { ...MONKEY, sits: 0.27 } };

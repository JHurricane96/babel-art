// The block of cloud a thunderstorm is made of (stormbody.ts), and the light in it: coarse cells that go with the storm. No three.js here, so that a worker can fill it (the painted page; in a film it is filled in every frame).
import { rng } from "../models/mesh";

/** What the filling needs to know of the storm: how low it hangs and how high it goes (m), in how many seconds it grows, how fast it climbs (m/s). */
export interface Filling { base: number; top: number; grows?: number; climb?: number; seed?: number }
/** A heap: how far ahead of the front line (behind it: less than 0), how far to the side, how high its middle is, how large (m). */
export interface Heap { u: number; w: number; y: number; r: number; /** Its height for its breadth. */ flat: number; /** It climbs: the height it climbs through (m), and where it is in that at first (0 to 1). */ high?: number; from?: number; /** Under this it is cut off flat. */ foot?: number; /** It is of the ice at the top. */ ice?: boolean }
const clamp = (v: number) => Math.max(0, Math.min(1, v)), sm = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** The front line bends back toward its ends. */
export const bow = (w: number) => -(w * w) / 26000;

/** The heaps of the storm and of the clouds round it. The storm is a line that goes on to both sides, tallest before us; before it the clouds grow larger and closer the nearer they are to it; behind it lies what it has left. */
function heapsOf(o: Filling): Heap[] {
  const R = rng(o.seed ?? 3), H: Heap[] = [], B = o.base, span = o.top - B, W = 5700;
  // towers: how far back, to the side, how wide, how high (of all it reaches)
  const T: [number, number, number, number][] = [[-1050, -350, 820, 1], [-1450, 900, 700, 0.94], [-1000, 1850, 560, 0.7], [-1050, -1800, 600, 0.8], [-1100, 2850, 560, 0.62], [-1100, -2950, 560, 0.6], [-520, -1050, 380, 0.42], [-500, 500, 400, 0.5], [-560, 1500, 330, 0.36], [-1200, 3900, 620, 0.74], [-1300, -4050, 640, 0.7], [-1250, 5000, 520, 0.5], [-1200, -5050, 520, 0.52]];
  for (const [u, w, wd, k] of T) { const high = span * k, n = Math.round(high / (wd * 0.17)); for (let i = 0; i < n; i++) { const a = i * 2.4 + R(), q = 0.72 * Math.sqrt(R()); H.push({ u: u + Math.cos(a) * q * wd, w: w + Math.sin(a) * q * wd, y: B + 60, r: wd * (0.98 - 0.5 * q + 0.16 * R()), flat: 0.8, high, from: (i + 0.6 * R()) / n }); } }
  // what they stand in: a bank of heaps, higher in the middle
  for (let i = 0; i < 84; i++) { const w = (((i * 0.618) % 1) - 0.5) * 2 * W, e = 1 - 0.7 * (Math.abs(w) / W); H.push({ u: bow(w) * 0.7 - 500 - 1200 * ((i * 0.7549) % 1), w, y: B + 260 + 820 * e * R(), r: 380 + 200 * R(), flat: 0.85 }); }
  // the shelf, in two lips, not alike along its length; and torn cloud under it and before it
  for (let w = -W; w < W; w += 190) { const j = 70 * (R() - 0.5), e = 0.72 + 0.28 * Math.sin(w / 900 + 1) * Math.sin(w / 370); H.push({ u: bow(w) + 240 + j + 90 * Math.sin(w / 640), w, y: B - 70 + 34 * Math.sin(w / 800), r: (290 + 90 * R()) * e, flat: 0.36 }, { u: bow(w) - 60 + j, w: w + 90, y: B + 150, r: 400 + 110 * R(), flat: 0.5 }); }
  for (let i = 0; i < 90; i++) { const w = (R() - 0.5) * 2 * W; H.push({ u: bow(w) + 700 - 1500 * R(), w, y: B - 30 - 110 * R(), r: 150 + 200 * R(), flat: 0.36 }); }
  // the ceiling, ragged toward its back
  for (let u = -350; u > -2500; u -= 390) for (let w = -W; w < W; w += 430) { if (u < -1700 && R() < 0.35) continue; H.push({ u: bow(w) * 0.8 + u + 160 * (R() - 0.5), w: w + 160 * (R() - 0.5), y: B + 170 + 60 * R(), r: 430 + 150 * R(), flat: 0.44 }); }
  // the ice: from the towers' tops, streamed out to one side by the wind up there
  for (let i = 0; i < 115; i++) { const a = i * 2.39996, q = Math.sqrt((i + 0.5) / 115), u = -1300 + Math.cos(a) * q * (Math.cos(a) > 0 ? 1900 : 2700), w = Math.sin(a) * q * (Math.sin(a) > 0 ? 2600 : 5200) - 250, far = Math.max(0, -Math.sin(a)) * q; H.push({ u: u * (1 - 0.25 * far), w, y: o.top - 90 + 90 * q + 110 * far, r: 900 - 240 * q, flat: 0.34 - 0.17 * q - 0.06 * far, ice: true }); }
  // the clouds of the day before it: small and apart far off, large and nearly joined where it comes; and behind it, breaking up. All flat at the foot
  const cloud = (u: number, w: number, s: number, foot: number, n = 8) => { for (let j = 0; j < n; j++) { const a = j * 2.4 + R(), q = Math.sqrt((j + 0.2) / n); H.push({ u: u + Math.cos(a) * q * s * 1.4, w: w + Math.sin(a) * q * s * 2, y: foot + s * (0.75 - 0.5 * q) * (0.6 + 0.6 * R()), r: s * (0.95 - 0.4 * q), flat: 0.8, foot }); } };
  for (let i = 0; i < 92; i++) { const t = ((i * 0.618) % 1) ** 1.3, w = (((i * 0.7549) % 1) - 0.5) * 2 * W; cloud(850 + 7400 * t, w, lerpN(400, 190, t ** 0.7) * (0.65 + 0.6 * R()), B * (1.1 + 0.14 * R())); }
  for (let i = 0; i < 52; i++) { const t = (i * 0.618) % 1, w = (((i * 0.7549) % 1) - 0.5) * 2 * W; cloud(-2700 - 5500 * t, w, lerpN(380, 200, t) * (0.7 + 0.6 * R()), B * (1.12 + 0.2 * R())); }
  return H;
}
const lerpN = (a: number, b: number, t: number) => a + (b - a) * t;


/** The block: cells along, up and across; how large a cell is (m); where it begins. */
export const NU = 172, NY = 58, NW = 116, CU = 100, CY = 74, U0 = -8600, W0 = -5800;
/** The filler of one storm: call it with the seconds, and it gives the cells (how thick, sun, sky, how far it climbs; the same array every time). `sun`: the way to the sun as the storm sees it (ahead, up, to the side). */
export function filler(o: Filling, sun3: [number, number, number]) {
  const heaps = heapsOf(o), y0 = o.base - 380, inv = new Float32Array(NU * NY * NW), kind = new Float32Array(NU * NY * NW), all = new Float32Array(NU * NY * NW), out = new Uint8Array(NU * NY * NW * 4);
  /** Put the heaps into the block as they are at `t` seconds, and let the light down through it. */
  return (t: number): Uint8Array => {
    const B1 = o.base, grown = 0.66 + 0.34 * sm(0, o.grows ?? 13, t), v = o.climb ?? 75, spread = 0.78 + 0.22 * sm(-2, (o.grows ?? 13) + 5, t), lid = B1 + (o.top - o.base) * (0.76 + 0.24 * sm(0, o.grows ?? 13, t)); inv.fill(1), kind.fill(0), all.fill(0);
    for (const h of heaps) {
      let { u, w, y, r } = h; const up = h.high !== undefined ? 1 : 0;
      if (up) { const H = h.high! * grown, s = (h.from! + (v * t) / H) % 1, wide = 0.86 + 0.34 * s * s; y += s * H, (r *= sm(0, 0.12, s) * (1 - 0.75 * sm(0.86, 1, s)) * (1.08 - 0.2 * Math.sin(Math.PI * s))), (r *= wide); if (r < 40) continue; }
      if (h.ice) (u = -1100 + (u + 1100) * spread), (w *= spread), (y = lid + (y - o.top));
      const R = r * 1.25, a0 = Math.max(1, Math.ceil((u - R - U0) / CU)), a1 = Math.min(NU - 2, Math.floor((u + R - U0) / CU)), b0 = Math.max(1, Math.ceil((y - R * h.flat - y0) / CY)), b1 = Math.min(NY - 2, Math.floor((y + R * h.flat - y0) / CY)), c0 = Math.max(1, Math.ceil((w - R - W0) / CU)), c1 = Math.min(NW - 2, Math.floor((w + R - W0) / CU));
      for (let c = c0; c <= c1; c++) { const dw = (W0 + c * CU - w) / r, w2 = dw * dw; for (let b = b0; b <= b1; b++) { const yy = y0 + b * CY, dy = (yy - y) / (r * h.flat), y2 = w2 + dy * dy, cut = h.foot === undefined ? (h.ice ? 1 : sm(lid + 210, lid + 40, yy)) : sm(h.foot - 45, h.foot + 45, yy); if (y2 > 1.5625 || !cut) continue; const row = (c * NY + b) * NU; for (let a = a0; a <= a1; a++) { const du = (U0 + a * CU - u) / r, e = y2 + du * du; if (e > 1.5625) continue; const k = sm(1.25, 0.3, Math.sqrt(e)) * cut, i = row + a; inv[i] *= 1 - 0.96 * k; all[i] += k; if (up) kind[i] += k; } } }
    }
    // light: from the top down, each layer from the one above it, toward the sun and straight up
    const [su, sy, sw] = sun3, L = CY / sy, ku = ((su / sy) * CY) / CU, kw = ((sw / sy) * CY) / CU, iu = Math.floor(ku), iw = Math.floor(kw), fu = ku - iu, fw = kw - iw, thick = (i: number) => sm(0.34, 0.85, 1 - inv[i]), sun = new Float32Array(NU * NW).fill(1), sky = new Float32Array(NU * NW).fill(1), s2 = new Float32Array(NU * NW), k2 = new Float32Array(NU * NW), den = new Float32Array(NU * NW), den1 = new Float32Array(NU * NW);
    for (let b = NY - 1; b >= 0; b--) {
      for (let c = 0; c < NW; c++) for (let a = 0; a < NU; a++) den[c * NU + a] = thick((c * NY + b) * NU + a);
      const at = (f: Float32Array, a: number, c: number, no: number) => (a < 0 || c < 0 || a >= NU || c >= NW ? no : f[c * NU + a]), soft = (f: Float32Array, a: number, c: number, no: number) => (at(f, a, c, no) * (1 - fu) + at(f, a + 1, c, no) * fu) * (1 - fw) + (at(f, a, c + 1, no) * (1 - fu) + at(f, a + 1, c + 1, no) * fu) * fw;
      for (let c = 0; c < NW; c++) for (let a = 0; a < NU; a++) { const i = c * NU + a, d = den[i], j = ((c * NY + b) * NU + a) * 4, up = b === NY - 1 ? 1 : soft(sun, a + iu, c + iw, 1), du = b === NY - 1 ? 0 : soft(den1, a + iu, c + iw, 0); s2[i] = up * Math.exp((-0.5 * (d + du) * L) / 520); const m = 0.4 * sky[i] + 0.15 * (at(sky, a - 2, c, 1) + at(sky, a + 2, c, 1) + at(sky, a, c - 2, 1) + at(sky, a, c + 2, 1)); k2[i] = m * Math.exp((-d * CY) / 640); const f = j / 4; (out[j] = 255 * (1 - inv[f])), (out[j + 1] = 255 * s2[i]), (out[j + 2] = 255 * k2[i]), (out[j + 3] = all[f] > 0 ? (255 * kind[f]) / all[f] : 0); }
      sun.set(s2), sky.set(k2), den1.set(den);
    }
    return out;
  };
}

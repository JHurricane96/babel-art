// A sprite as Vista shows it at a height, in Node: the way pack.ts makes it (drawn at that size; or
// one big drawing shrunk by whole rows and columns; or, at 12 px and under, made by area from the
// smallest of those), then coloured from its ramps. The studio's sheets and dioramas use this so
// what is judged is what the wall shows, not the drawing at each size.
import { type Img, indexMode, lastRamps } from "../../draw";
import { colsFor, cut, kept, orderOf } from "../../grow";
import { SMALL, areaShrink, planOf } from "../../pack";
import type { SlotDef } from "../../sprites";

/** Colour an image drawn in index mode (red: material x 8 + shade) from its ramps. */
export function colour(im: Img, ramps: Record<number, number[][]>): Img {
  const data = new Uint8ClampedArray(im.w * im.h * 4),
    first = Object.values(ramps)[0];
  for (let k = 0; k < im.w * im.h; k++) {
    if (!im.data[k * 4 + 3]) continue;
    const v = im.data[k * 4],
      ramp = ramps[v >> 3] ?? first,
      // (A drawing that recorded no ramps: show its shades in grey rather than fail.)
      c = ramp ? ramp[Math.max(0, (v & 7) - 1)] : [((v & 7) / 7) * 0.8, ((v & 7) / 7) * 0.8, ((v & 7) / 7) * 0.8];
    data.set([c[0] * 255, c[1] * 255, c[2] * 255, 255], k * 4);
  }
  return { ...im, data };
}

const cache = new Map<string, { src: Img; ramps: Record<number, number[][]>; order: ReturnType<typeof orderOf> }>();
/** The sprite of slot def (seed as Vista gives it) as Vista shows it H px tall. */
export function shown(def: SlotDef, seed: number, H: number): Img {
  const plan = planOf(def),
    drawIdx = (h: number) => {
      indexMode(true);
      const im = def.draw(h, seed),
        ramps = { ...(lastRamps() ?? {}) };
      indexMode(false);
      return { im, ramps };
    };
  // Strokes drawn at every size (and the people): as drawn.
  if (plan.direct || (plan.E > SMALL && H <= plan.E)) {
    if (H > SMALL || plan.direct) {
      const { im, ramps } = drawIdx(H);
      return colour(im, ramps);
    }
    const { im, ramps } = drawIdx(SMALL + 1);
    return colour(areaShrink(im, H, SMALL + 1) as unknown as Img, ramps);
  }
  // Strokes past the last size drawn: that drawing grown by whole rows and columns.
  if (plan.E > SMALL && H > plan.E) {
    const { im, ramps } = drawIdx(plan.E),
      k = Math.min(H, plan.K) / plan.E,
      w = Math.round(im.w * k),
      h = Math.round(im.h * k),
      data = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const o = (Math.floor(y / k) * im.w + Math.floor(x / k)) * 4;
        data.set(im.data.subarray(o, o + 4), (y * w + x) * 4);
      }
    return colour({ w, h, ax: Math.round(im.ax * k), ay: Math.round(im.ay * k), data }, ramps);
  }
  // One big drawing (K px, standing for N), shrunk by rows and columns; or, for a recipe that asks
  // for several heights (its `sizes`), each height from the smallest drawing at least that tall.
  const from = (h: number) => {
    const S = plan.sizes ? (plan.sizes.find((s) => s >= h) ?? plan.sizes[plan.sizes.length - 1]) : plan.E > SMALL ? plan.E : plan.K,
      key = `${def.name}:${seed}:${S}`;
    let c = cache.get(key);
    if (!c) {
      const { im, ramps } = drawIdx(S);
      c = { src: im, ramps, order: orderOf(im) };
      cache.set(key, c);
    }
    const N = plan.sizes ? S : plan.E > SMALL ? plan.E : plan.N,
      r = Math.min(c.src.h, Math.max(1, Math.round((c.src.h / N) * h))),
      k = kept(c.src, c.order, r, colsFor(c.src, r));
    return { im: cut(c.src, k.rows, k.cols), ramps: c.ramps };
  };
  if (H > SMALL) {
    const a = from(Math.min(H, plan.K));
    return colour(a.im, a.ramps);
  }
  const a = from(SMALL + 1);
  return colour(areaShrink(a.im, H, SMALL + 1) as unknown as Img, a.ramps);
}

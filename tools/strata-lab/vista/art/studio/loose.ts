// Parts of a sprite not joined to the part standing on the ground (8-connected), for the
// connected check and the studio. A floating kind need only be one piece.
import type { Img } from "../../draw";

/** Parts not joined to the one at the foot: [pixels, x, y] of each, largest first. */
export function loose(im: Img, floats = false, min = 1): [number, number, number][] {
  const { w, h } = im,
    on = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && im.data[(y * w + x) * 4 + 3] > 0,
    seen = new Int32Array(w * h).fill(-1),
    parts: { n: number; x: number; y: number; ground: boolean }[] = [];
  for (let y0 = 0; y0 < h; y0++)
    for (let x0 = 0; x0 < w; x0++) {
      if (!on(x0, y0) || seen[y0 * w + x0] >= 0) continue;
      const id = parts.length,
        p = { n: 0, x: x0, y: y0, ground: false },
        stack = [y0 * w + x0];
      seen[y0 * w + x0] = id;
      while (stack.length) {
        const i = stack.pop()!,
          x = i % w,
          y = (i - x) / w;
        p.n++;
        // Standing on the ground: its lowest rows (the foot's row and the one above).
        if (y >= im.ay - 2) p.ground = true;
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++) {
            const X = x + dx,
              Y = y + dy;
            if (on(X, Y) && seen[Y * w + X] < 0) (seen[Y * w + X] = id), stack.push(Y * w + X);
          }
      }
      parts.push(p);
    }
  // (A floating kind need not touch the ground: everything but its largest part is loose.)
  const big = floats ? parts.reduce((a, b) => (b.n > a.n ? b : a), parts[0]) : null;
  return parts.filter((p) => (floats ? p !== big : !p.ground) && p.n >= min).sort((a, b) => b.n - a.n).map((p) => [p.n, p.x, p.y]);
}


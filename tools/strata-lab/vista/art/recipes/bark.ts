// Bark by species: the grain laid into the light before it is cut (so furrows and plates form
// clusters of tone that follow the light round the trunk), and marks drawn after it.
import { M } from "../../../../../engine/strata/world";
import { type Mark, type Tex, hash, noise, rng } from "../kit";

export type BarkKind = "furrow" | "smooth" | "birch" | "plates" | "fissure";

/** The grain of a bark, in units. */
export function barkTex(kind: BarkKind): Tex[] {
  switch (kind) {
    case "furrow":
      // Deep vertical furrows, ridges between them broken into lengths.
      return [
        { scale: [1.4, 7], amp: 0.16, oct: 2 },
        { scale: [4, 2.5], amp: 0.05, oct: 1, seed: 5 },
      ];
    case "fissure":
      return [{ scale: [2, 5], amp: 0.11, oct: 2 }];
    case "plates":
      // Broad plates, each its own tone.
      return [
        { scale: [3.5, 4.5], amp: 0.14, oct: 1 },
        { scale: [1.5, 2], amp: 0.05, oct: 1, seed: 4 },
      ];
    case "smooth":
      return [{ scale: [10, 6], amp: 0.05, oct: 2 }];
    case "birch":
      return [{ scale: [8, 4], amp: 0.04, oct: 1 }];
  }
}

/** Marks for a bark: furrow lines, plate edges, birch's lenticels and dark foot, a few knots. */
/** The colour of a bark's dark marks (birch), drawn as CAP. */
export const BARK_DARK = "#4a4440";
export function barkMarks(kind: BarkKind, u: number, H: number): Mark {
  return (f, shade, light, seed) => {
    const R = rng(seed * 61 + 5),
      W = M.WOOD;
    void light;
    for (let i = 0; i < shade.length; i++) {
      if (f.mat[i] !== W) continue;
      const [x, y] = f.xy(i);
      if (kind === "furrow" || kind === "fissure") {
        // A dark furrow line where the grain is lowest: thin and broken.
        const g = noise(x / (1.4 * u), y / (7 * u), seed);
        if (g < (kind === "furrow" ? 0.22 : 0.16)) shade[i] = Math.max(1, Math.min(shade[i] - 1, 3));
      } else if (kind === "plates") {
        // Plate edges: where the plate noise steps, a dark line; lit just below it.
        const a = Math.floor(noise(x / (3.5 * u), y / (4.5 * u), seed + 9) * 4),
          b = Math.floor(noise(x / (3.5 * u), (y + u) / (4.5 * u), seed + 9) * 4);
        if (a !== b) shade[i] = Math.max(1, shade[i] - 2);
      } else if (kind === "birch") {
        // The foot gone dark and rough, in tongues reaching up.
        // Solid at the ground, breaking up into patches higher.
        const k = y / (H * 0.04),
          patch = noise(x / (1.5 * u), y / (2.5 * u), seed + 2);
        if (k < 1 && patch > 0.4 + 0.5 * k) (f.mat[i] = M.CAP), (shade[i] = Math.max(1, Math.min(shade[i], 4)));
      }
    }
    if (kind === "birch") {
      // Lenticels: short dark dashes across the white, some with a lit lip under.
      const cells: number[] = [];
      for (let i = 0; i < shade.length; i++) if (f.mat[i] === W && f.n[i * 3 + 2] > 0.3) cells.push(i);
      const n = Math.round(cells.length / (u * u * 7));
      for (let k = 0; k < n; k++) {
        const c = cells[Math.floor(R() * cells.length)],
          len = Math.round(u * (0.8 + R() * R() * 5));
        for (let d = 0; d < len; d++)
          for (let t = 0; t < Math.max(1, Math.round(u * 0.6)); t++) {
            const j = c + d + t * f.w;
            // (Dark marks on white bark are their own material: a white's shades never reach them.)
            if (j < shade.length && f.mat[j] === W) (f.mat[j] = M.CAP), (shade[j] = hash(j, k, seed) < 0.7 ? 2 : 3);
          }
      }
    }
    // Knots: a few dark ovals with a lit rim on the lower side, where a branch was shed.
    const knots = kind === "smooth" || kind === "birch" ? 2 : 1;
    const cells: number[] = [];
    for (let i = 0; i < shade.length; i++) if (f.mat[i] === W && f.n[i * 3 + 2] > 0.6) cells.push(i);
    for (let k = 0; k < knots && cells.length > 50; k++) {
      const c = cells[Math.floor(R() * cells.length)],
        r = Math.max(1, Math.round(u * (0.5 + 0.6 * R()))),
        cx = c % f.w,
        cy = Math.floor(c / f.w);
      for (let y = -r - 1; y <= r + 1; y++)
        for (let x = -r; x <= r; x++) {
          const d = (x * x) / (r * r) + (y * y) / ((r + 1) * (r + 1));
          const j = (cy + y) * f.w + cx + x;
          if (d > 1 || j < 0 || j >= shade.length || f.mat[j] !== W) continue;
          // A dark eye, its upper lip shaded, its lower lip catching the light: a soft scar, not a hole.
          shade[j] = d < 0.4 ? Math.max(1, shade[j] - 2) : y > 0 ? Math.min(6, shade[j] + 1) : Math.max(1, shade[j] - 1);
        }
    }
  };
}

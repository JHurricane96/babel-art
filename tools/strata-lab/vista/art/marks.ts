// Marks: texture laid on after the light, at a fixed size in pixels (a leaf cluster is a few pixels
// across whether the tree is 20 px tall or 300), each lit the way the light falls: brighter on the
// side toward it, darker on the side away. Each changes shades only on its own material.
import { type Form, type Light, type Mark, hash } from "./kit";

/** Leaf clusters, `size` px across, about one per `spacing` px, brighter toward the light. */
export const leaves =
  (material: number, size = 3, spacing = 5): Mark =>
  (f, shade, light, seed) => {
    const lx = light.dir[0],
      ly = -light.dir[1];
    for (let cy = 0; cy < f.h; cy += spacing)
      for (let cx = 0; cx < f.w; cx += spacing) {
        // One cluster per cell, at a seeded place in it.
        const px = cx + Math.floor(hash(cx, cy, seed) * spacing),
          py = cy + Math.floor(hash(cy, cx, seed + 1) * spacing),
          c = py * f.w + px;
        if (px >= f.w || py >= f.h || f.mat[c] !== material) continue;
        const r = size / 2;
        for (let y = -Math.ceil(r); y <= Math.ceil(r); y++)
          for (let x = -Math.ceil(r); x <= Math.ceil(r); x++) {
            if (x * x + y * y > r * r + 0.5) continue;
            const i = (py + y) * f.w + px + x;
            if (px + x < 0 || px + x >= f.w || py + y < 0 || py + y >= f.h || f.mat[i] !== material) continue;
            const side = x * lx + y * ly;
            if (side > 0.5) shade[i] = Math.min(6, shade[i] + 1);
            else if (side < -0.5) shade[i] = Math.max(1, shade[i] - 1);
          }
      }
  };

/** Bark: short dark furrows along the trunk, `gap` px apart, a lit edge between them. */
export const bark =
  (material: number, gap = 3): Mark =>
  (f, shade, _light: Light, seed) => {
    for (let i = 0; i < shade.length; i++) {
      if (f.mat[i] !== material) continue;
      const x = i % f.w,
        y = Math.floor(i / f.w),
        h = hash(Math.floor(x / gap), Math.floor(y / (gap * 2)), seed);
      if (x % gap === 0 && h < 0.6) shade[i] = Math.max(1, shade[i] - 1);
    }
  };

/** Grain on stone: sparse specks two pixels long, light on top, dark below. */
export const grain =
  (material: number, every = 40): Mark =>
  (f: Form, shade, _light, seed) => {
    for (let i = 0; i < shade.length; i++) {
      if (f.mat[i] !== material) continue;
      const x = i % f.w,
        y = Math.floor(i / f.w);
      if (hash(Math.floor(x / 2), y, seed) * every >= 1) continue;
      const up = hash(x, y, seed + 3) < 0.5;
      shade[i] = up ? Math.min(6, shade[i] + 1) : Math.max(1, shade[i] - 1);
    }
  };

/** Bark in proportion (for big drawings): furrows `u` px wide about every 3.5 units across the
 * wood, broken into plates a few units tall, each furrow a shade down. */
export const plates =
  (material: number, u: number): Mark =>
  (f, shade, _light, seed) => {
    const gap = Math.max(3, Math.round(u * 3.5));
    for (let i = 0; i < shade.length; i++) {
      if (f.mat[i] !== material || shade[i] < 2) continue;
      const x = i % f.w,
        y = Math.floor(i / f.w),
        seg = Math.floor(y / (u * 7) + hash(Math.floor(x / gap), 0, seed) * 3),
        off = Math.floor(hash(seg, Math.floor(x / gap), seed + 5) * gap * 0.5);
      if ((x + off) % gap < Math.max(1, Math.round(u * 0.75)) && hash(seg, Math.floor((x + off) / gap), seed + 9) < 0.75) shade[i] = Math.max(1, shade[i] - 1);
    }
  };

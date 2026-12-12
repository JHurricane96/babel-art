# Pixel lint: numbers for what makes pixel art read as noise, blobs or flat fill, so a sprite can be
# checked against reference art before anyone looks at it. Works on art at any display scale (finds
# the pixel grid), with or without a plain background.
#
#   python3 -I tools/strata-lab/vista/art/studio/lint.py IMAGE [IMAGE ...] [--crop=x0,y0,x1,y1]
#
# For each image, over the sprite's pixels (background removed):
#   scale      the display scale found (screen px per art pixel)
#   colours    distinct colours used
#   single%    pixels that are a cluster of 1 (same colour, 4-connected): speckle
#   tiny%      pixels in clusters of 1-3: noise / dither when high
#   mid%       pixels in clusters of 4-40: deliberate small shapes (detail)
#   big%       pixels in clusters over 40: flat fill when high
#   maxflat%   the largest single cluster's share
#   range      luminance spread (5th to 95th percentile, 0-255): contrast
#   steps      distinct luminance levels in use (palette depth)
#   light      mean luminance upper-left half minus lower-right half: is the light consistent
import sys
from collections import Counter

from PIL import Image


def lum(c):
    return 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]


def find_scale(im):
    """The art's pixel grid: (scale, x offset, y offset), scale possibly fractional (art shown at a
    non-whole size, as thumbnails are). Edges in the art fall on grid lines, so the grid is where
    colour changes concentrate. (1, 0, 0) when no grid stands out."""
    import numpy as np

    a = np.asarray(im).astype(float)
    out = []
    for axis in (1, 0):
        g = np.abs(np.diff(a, axis=axis)).sum(2).sum(1 - axis)
        cands = []
        for s in np.arange(1.5, 12.01, 0.02):
            top = (0.0, 0.0)
            for o in np.arange(0, s, 0.25):
                idx = np.clip(np.round(np.arange(o, len(g) - 1, s)).astype(int), 0, len(g) - 1)
                score = g[idx].mean() / (g.mean() + 1e-9)
                top = max(top, (score, o))
            cands.append((top[0], s, top[1]))
        # (A multiple of the true grid scores as well as the grid itself: take the finest grid that
        # scores near the best.)
        m = max(c[0] for c in cands)
        best = min((c for c in cands if c[0] >= 0.93 * m), key=lambda c: c[1])
        out.append(best)
    (sx_, s, ox), (sy_, s2, oy) = out
    if min(sx_, sy_) < 1.15:
        return 1.0, 0.0, 0.0
    return (s + s2) / 2, ox, oy


def quantize(img, k=24):
    return img.convert("RGB").quantize(colors=k, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert("RGB")


def lint(path, crop=None):
    im = Image.open(path).convert("RGB")
    if crop:
        im = im.crop(crop)
    s, ox, oy = find_scale(im)
    if s > 1:
        # Sample each art pixel at its centre (the grid lines sit at o + k*s, edges between pixels).
        src = im.load()
        w, h = int((im.size[0] - ox) // s), int((im.size[1] - oy) // s)
        small = Image.new("RGB", (w, h))
        dst = small.load()
        for y in range(h):
            for x in range(w):
                dst[x, y] = src[min(im.size[0] - 1, int(ox + (x + 0.5) * s)), min(im.size[1] - 1, int(oy + (y + 0.5) * s))]
    else:
        small, w, h = im, im.size[0], im.size[1]
    # jpeg-safe: snap to a modest palette.
    small = quantize(small)
    px = small.load()
    # Background: the most common colour on the border, if it fills most of the border.
    border = [px[x, 0] for x in range(w)] + [px[x, h - 1] for x in range(w)] + [px[0, y] for y in range(h)] + [px[w - 1, y] for y in range(h)]
    bg, cnt = Counter(border).most_common(1)[0]
    has_bg = cnt > 0.6 * len(border)
    on = [[(px[x, y] != bg) if has_bg else True for x in range(w)] for y in range(h)]
    seen = [[False] * w for _ in range(h)]
    sizes = []
    for y in range(h):
        for x in range(w):
            if not on[y][x] or seen[y][x]:
                continue
            c = px[x, y]
            st = [(x, y)]
            seen[y][x] = True
            n = 0
            while st:
                cx, cy = st.pop()
                n += 1
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    X, Y = cx + dx, cy + dy
                    if 0 <= X < w and 0 <= Y < h and on[Y][X] and not seen[Y][X] and px[X, Y] == c:
                        seen[Y][X] = True
                        st.append((X, Y))
            sizes.append(n)
    total = sum(sizes) or 1
    share = lambda lo, hi: 100 * sum(n for n in sizes if lo <= n <= hi) / total
    lums = sorted(lum(px[x, y]) for y in range(h) for x in range(w) if on[y][x])
    q = lambda f: lums[min(len(lums) - 1, int(f * len(lums)))] if lums else 0
    cols = Counter(px[x, y] for y in range(h) for x in range(w) if on[y][x])
    ys = [y for y in range(h) for x in range(w) if on[y][x]]
    xs = [x for y in range(h) for x in range(w) if on[y][x]]
    cx, cy = (sum(xs) / len(xs), sum(ys) / len(ys)) if xs else (0, 0)
    ul = [lum(px[x, y]) for y in range(h) for x in range(w) if on[y][x] and (x - cx) + (y - cy) < 0]
    lr = [lum(px[x, y]) for y in range(h) for x in range(w) if on[y][x] and (x - cx) + (y - cy) > 0]
    light = (sum(ul) / len(ul) if ul else 0) - (sum(lr) / len(lr) if lr else 0)
    return {
        "scale": round(s, 2),
        "size": f"{w}x{h}",
        "colours": sum(1 for c, n in cols.items() if n >= 3),
        "single%": share(1, 1),
        "tiny%": share(1, 3),
        "mid%": share(4, 40),
        "big%": share(41, 10**9),
        "maxflat%": 100 * max(sizes) / total if sizes else 0,
        "range": q(0.95) - q(0.05),
        "steps": len({round(lum(c) / 8) for c, n in cols.items() if n >= 3}),
        "light": light,
    }


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    crop = next((tuple(int(v) for v in a.split("=")[1].split(",")) for a in sys.argv[1:] if a.startswith("--crop=")), None)
    keys = ["scale", "size", "colours", "single%", "tiny%", "mid%", "big%", "maxflat%", "range", "steps", "light"]
    print("image".ljust(28) + "".join(k.rjust(9) for k in keys))
    for a in args:
        r = lint(a, crop)
        print(a.split("/")[-1][:27].ljust(28) + "".join((f"{r[k]:.1f}" if isinstance(r[k], float) else str(r[k])).rjust(9) for k in keys))

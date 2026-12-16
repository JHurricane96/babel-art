// A tree with no balls in it. (Every earlier study built the crown from round lumps and shaded each
// like a ball: a head of broccoli. This one has a different building block.)
//
//   boughs   The crown is a stack of flat, irregular layers of leaves, each on its own limb or twig:
//            arched on top, ragged underneath, drooping at the outer end. No layer is shaded as a
//            round thing. A layer is read by its lit top, its dark underside, and the shade it casts
//            on the layer below.
//   light    One light over the whole crown decides how bright a bough can get; within a bough the
//            light simply climbs from its underside to its top.
//   texture  Small leaf dabs of two to four pixels. Tones meet by scatter (light dabs thinning out
//            over the dark), never along a smooth contour; the same dabs serrate every edge.
//   shape    A wide crown that holds its limbs inside it, with gaps to the sky and to the wood;
//            a slim, dark, leaning trunk.
//
//   npx tsx tools/strata-lab/vista/art/studio/bough.ts OUT.png [--h=128] [--scale=4] [--seeds=1,2,3]
import { png } from "../../harness/lib.mjs";

type V3 = [number, number, number];
type P2 = [number, number];
const norm = (v: V3): V3 => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const hex = (h: string) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const rng = (seed: number) => {
  let s = (seed * 9301 + 49297) | 0;
  return () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
};
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
/** Smooth noise along a line, 0..1. */
const vn = (x: number) => {
  const i = Math.floor(x),
    f = x - i,
    h = (n: number) => {
      const s = Math.sin(n * 127.1 + 31.7) * 43758.5453;
      return s - Math.floor(s);
    },
    t = f * f * (3 - 2 * f);
  return h(i) * (1 - t) + h(i + 1) * t;
};

// Screen space: x right, y DOWN, z toward the viewer. The sun is high, to the left, a little in front.
const SUN = norm([-0.45, -0.75, 0.48]);

// Deep, cool greens; the light warms only at the very top of the ramp.
export const LEAVES = ["#0a181d", "#0f2826", "#16392c", "#1f4d31", "#2c6336", "#3f7a3b", "#5a9143", "#7ea84f", "#a5bd62"];
export const TIMBER = ["#120a12", "#22121c", "#361d24", "#4c2c2a", "#653e2f", "#805436", "#9b6d42"];

type Bough = { x: number; y: number; z: number; w: number; h: number; tilt: number; s: number };
type Seg = { a: P2; b: P2; ra: number; rb: number; s0: number; z: number; root?: boolean };

export function boughTree(H: number, seed: number) {
  const R = rng(seed),
    W = Math.round(H * 1.6),
    cx = W / 2,
    u1 = H / 128,
    shade = new Uint8Array(W * H), // 0 = empty, else 1 + index
    kind = new Uint8Array(W * H), // 1 leaf, 2 wood
    owner = new Int16Array(W * H).fill(-1);

  // ---------- structure ----------
  const segs: Seg[] = [],
    boughs: Bough[] = [],
    tw = (0.029 + 0.007 * R()) * H, // slim: a thick pale stalk under a crown is a vegetable
    lean = (R() < 0.5 ? -1 : 1) * (0.04 + 0.06 * R()) * H,
    foot: P2 = [cx - lean * 0.6, H * 0.94],
    fork: P2 = [cx + lean * 0.4, (0.66 + 0.04 * R()) * H];
  const curve = (p0: P2, c: P2, p1: P2, n: number, r0: number, r1: number, z: number, s0 = 0) => {
    let prev = p0,
      s = s0;
    for (let i = 1; i <= n; i++) {
      const t = i / n,
        q: P2 = [(1 - t) ** 2 * p0[0] + 2 * t * (1 - t) * c[0] + t * t * p1[0], (1 - t) ** 2 * p0[1] + 2 * t * (1 - t) * c[1] + t * t * p1[1]];
      segs.push({ a: prev, b: q, ra: r0 + (r1 - r0) * ((i - 1) / n), rb: r0 + (r1 - r0) * t, s0: s, z });
      s += Math.hypot(q[0] - prev[0], q[1] - prev[1]);
      prev = q;
    }
  };
  const at = (p0: P2, c: P2, p1: P2, t: number): P2 => [(1 - t) ** 2 * p0[0] + 2 * t * (1 - t) * c[0] + t * t * p1[0], (1 - t) ** 2 * p0[1] + 2 * t * (1 - t) * c[1] + t * t * p1[1]];
  // The trunk: a spreading foot, then one slim curve up to the fork.
  segs.push({ a: [foot[0], H + tw], b: foot, ra: tw * 1.9, rb: tw * 1.2, s0: 0, z: -9, root: true });
  for (const sd of [-1, 1]) segs.push({ a: [foot[0] + sd * tw * 0.5, H * 0.95], b: [foot[0] + sd * tw * (2.6 + R()), H + tw * 0.3], ra: tw * 0.8, rb: tw * 0.4, s0: 0, z: -9 });
  curve(foot, [cx + lean, H * 0.82], fork, 6, tw * 1.2, tw * 0.85, -9, H * 0.06);
  // The leader: the trunk carries on up into the crown, thinning. Limbs leave it at different
  // heights (a fan from one point is an umbrella, not a tree).
  const tip: P2 = [cx + lean * 0.1 + (R() - 0.5) * 0.06 * H, (0.36 + 0.05 * R()) * H],
    bend: P2 = [fork[0] - lean * 1.1, (fork[1] + tip[1]) / 2];
  curve(fork, bend, tip, 5, tw * 0.85, tw * 0.3, -8, H * 0.4);
  // Limbs: each runs out before it climbs; a bough at its end, one part-way along, one on a twig.
  const addBough = (x: number, y: number, z: number, a: number, big = 1) => {
    boughs.push({ x, y, z, w: (0.105 + 0.07 * R()) * H * big, h: (0.055 + 0.032 * R()) * H * big, tilt: 0.3 * Math.sin(a) + (R() - 0.5) * 0.15, s: R() * 50 });
    return boughs.length - 1;
  };
  const nL = 5 + Math.floor(R() * 2);
  for (let i = 0; i < nL; i++) {
    const t = i / (nL - 1),
      // (Alternating sides up the leader: the lowest limbs reach furthest and flattest.)
      up = (i + 0.3 * R()) / nL, // 0 at the fork, toward 1 at the leader's tip
      o = at(fork, bend, tip, up * 0.85),
      a = (i % 2 ? 1 : -1) * (1.25 - 0.75 * up + (R() - 0.5) * 0.25), // from straight up: left is negative
      len = (0.3 + 0.08 * R()) * H * (1 - 0.45 * up),
      end: P2 = [o[0] + Math.sin(a) * len, o[1] - Math.cos(a) * len * 0.8 - 0.05 * H],
      ctl: P2 = [o[0] + Math.sin(a) * len * 0.55, o[1] - Math.cos(a) * len * 0.2 - 0.01 * H],
      z = (i % 2 ? 0.6 : -0.6) * (0.4 + 0.6 * R());
    addBough(end[0], end[1] - 0.02 * H, z, a);
    const mid = at(o, ctl, end, 0.6);
    addBough(mid[0] + (R() - 0.5) * 0.05 * H, mid[1] - 0.05 * H, z + 0.3 * (R() - 0.3), a, 0.9);
    curve(o, ctl, end, 5, tw * (0.55 - 0.2 * up), tw * 0.2, z - 0.05);
    // A twig off the limb, with its own bough.
    const b = a + (R() < 0.5 ? -1 : 1) * (0.5 + 0.5 * R()),
      tl = (0.1 + 0.07 * R()) * H,
      te: P2 = [mid[0] + Math.sin(b) * tl, mid[1] - Math.cos(b) * tl * 0.8 - 0.02 * H],
      tz = z + (R() - 0.5) * 0.6;
    addBough(te[0], te[1] - 0.015 * H, tz, b, 0.8);
    curve(mid, [(mid[0] + te[0]) / 2, mid[1] - 0.01 * H], te, 3, tw * 0.26, tw * 0.15, Math.min(z, tz) - 0.05);
  }
  // Boughs crowning the top, on twigs from the fork's upper limbs.
  const nT = 3 + Math.floor(R() * 2);
  for (let i = 0; i < nT; i++) {
    const x = tip[0] + ((i + 0.5) / nT - 0.5) * 0.4 * H + (R() - 0.5) * 0.06 * H,
      y = tip[1] - (0.1 + 0.08 * R()) * H + Math.abs(x - tip[0]) * 0.3,
      z = 0.2 + 0.8 * R();
    addBough(x, y, z, (x - tip[0]) / (0.4 * H), 1.05);
    curve(tip, [(tip[0] + x) / 2, tip[1] - 0.04 * H], [x, y + 0.02 * H], 3, tw * 0.3, tw * 0.14, -0.9);
  }
  // Air between the layers: two boughs lying nearly on top of each other are eased apart, one up
  // and one down, so the crown keeps gaps to the sky and never closes into one solid dome.
  for (let pass = 0; pass < 4; pass++)
    for (let i = 0; i < boughs.length; i++)
      for (let j = i + 1; j < boughs.length; j++) {
        const p = boughs[i],
          q = boughs[j],
          dx = Math.abs(p.x - q.x) / ((p.w + q.w) * 0.5),
          dy = (p.y - q.y) / ((p.h + q.h) * 0.75);
        if (dx > 0.8 || Math.abs(dy) > 1) continue;
        const push = (1 - Math.abs(dy)) * (1 - dx / 0.8) * 0.35 * (p.h + q.h) * 0.5 * (dy >= 0 ? 1 : -1);
        p.y += push;
        q.y -= push;
      }
  // Keep the crown in the picture.
  for (const b of boughs) {
    b.y = Math.max(b.y, b.h + 6 * u1);
    b.x = clamp(b.x, b.w + 5 * u1, W - b.w - 5 * u1);
  }

  // The crown as a whole, for its light.
  const x0 = Math.min(...boughs.map((b) => b.x - b.w)),
    x1 = Math.max(...boughs.map((b) => b.x + b.w)),
    y0 = Math.min(...boughs.map((b) => b.y - b.h)),
    y1 = Math.max(...boughs.map((b) => b.y + b.h)),
    C: P2 = [(x0 + x1) / 2, (y0 + y1) / 2],
    CR: P2 = [(x1 - x0) / 2, (y1 - y0) / 2];
  const crownLight = (x: number, y: number) => {
    const gx = (x - C[0]) / CR[0],
      gy = (y - C[1]) / CR[1];
    return clamp((dot(norm([gx, gy, Math.sqrt(Math.max(0.05, 1 - Math.min(1, gx * gx + gy * gy)))]), SUN) + 0.35) / 1.3);
  };

  // ---------- a bough's shape ----------
  /** A bough's top and underside at a place along it, and the picture point for a local one. */
  const profile = (b: Bough, lx: number) => {
    const q = clamp(Math.abs(lx) / b.w);
    return {
      // (Flat across the middle and broken into small rises: never one smooth arch.)
      top: b.h * Math.pow(1 - q * q * q, 0.5) * (0.55 + 0.4 * vn(lx / (b.w * 0.5) + b.s) + 0.3 * vn(lx / (b.w * 0.17) + b.s + 4)),
      bot: -b.h * 0.38 * Math.pow(1 - q * q, 0.4) * (0.5 + 0.9 * vn(lx / (b.w * 0.28) + b.s + 9)),
    };
  };
  const world = (b: Bough, lx: number, ly: number): P2 => [b.x + lx * Math.cos(b.tilt) + ly * Math.sin(b.tilt), b.y + lx * Math.sin(b.tilt) - ly * Math.cos(b.tilt)];

  /** Where a point sits in a bough: along it (-1..1), and from its underside (0) to its top (1). */
  const place = (b: Bough, x: number, y: number) => {
    const dx = x - b.x,
      dy = y - b.y,
      ct = Math.cos(b.tilt),
      st = Math.sin(b.tilt),
      lx = dx * ct + dy * st,
      ly = dx * st - dy * ct, // up is positive
      { top, bot } = profile(b, lx);
    return { u: lx / b.w, f: (ly - bot) / Math.max(0.5, top - bot), in: Math.abs(lx) < b.w && ly < top && ly > bot };
  };

  // ---------- painting ----------
  const N = LEAVES.length;
  const paintBough = (b: Bough, bi: number) => {
    const m = Math.ceil(Math.max(b.w, b.h) + 4 * u1),
      back = b.z < -0.2 ? 0.7 : 0; // boughs on the far side of the crown sit in its shade
    // Its shade on whatever is already there below it (other boughs, the wood): this, and not a
    // highlight, is what separates one layer from the next.
    for (let y = Math.floor(b.y - m); y <= b.y + m + b.h * 1.2; y++)
      for (let x = Math.floor(b.x - m); x <= b.x + m + 3 * u1; x++) {
        if (x < 0 || y < 0 || x >= W || y >= H) continue;
        const i = y * W + x;
        if (!shade[i] || owner[i] === bi || place(b, x + 0.5, y + 0.5).in) continue;
        const k = (place(b, x + 0.5 - 1 * u1, y + 0.5 - b.h * 0.5).in ? 1 : 0) + (place(b, x + 0.5 - 2 * u1, y + 0.5 - b.h * 1.0).in ? 1 : 0);
        if (k) shade[i] = Math.max(1, shade[i] - k);
      }
    // Its dark: the underside and the gaps between its leaves.
    for (let y = Math.floor(b.y - m); y <= b.y + m; y++)
      for (let x = Math.floor(b.x - m); x <= b.x + m; x++) {
        if (x < 0 || y < 0 || x >= W || y >= H || !place(b, x + 0.5, y + 0.5).in) continue;
        const i = y * W + x;
        // (It climbs with the leaves, a tone or two under them: between lit leaves the gaps are
        // dim, not black. Black holes in the light read as speckle.)
        const c = crownLight(x + 0.5, y + 0.5),
          f = clamp(place(b, x + 0.5, y + 0.5).f);
        shade[i] = 1 + clamp(Math.round(1.0 + 2.2 * c - back + (1.5 + 3.6 * c) * Math.pow(f, 0.7) - 1.6), 0, N - 1);
        kind[i] = 1;
        owner[i] = bi;
      }
    // Its leaves: small dabs, thick toward the top and thinning toward the underside, brighter as
    // they climb. Laid from the underside up, so the upper ones overlap.
    const g = 2.3 * u1,
      bs = Math.max(1, Math.round(u1)),
      dabs: { x: number; y: number; f: number; u: number }[] = [];
    for (let y = b.y - m; y <= b.y + m; y += g)
      for (let x = b.x - m; x <= b.x + m; x += g) {
        const px = x + (R() - 0.5) * g,
          py = y + (R() - 0.5) * g,
          p = place(b, px, py);
        if (Math.abs(p.u) > 1.06 || p.f < -0.12 || p.f > 1.18) continue;
        if (R() > clamp((p.f + 0.12) / 0.3)) continue;
        dabs.push({ x: px, y: py, f: p.f, u: p.u });
      }
    dabs.sort((p, q) => p.f - q.f);
    // Sprigs: twig ends standing out of the bough's top and ends, a few leaves on each. They break
    // its outline into points, so no bough is a smooth pad.
    const nS = 4 + Math.floor(R() * 4);
    for (let k = 0; k < nS; k++) {
      const lx = (R() < 0.5 ? -1 : 1) * (0.25 + 0.75 * Math.sqrt(R())) * b.w * 0.95,
        pr = profile(b, lx),
        ang = (lx / b.w) * 1.1 + (R() - 0.5) * 0.6, // leaning outward
        len = (2.5 + 3.5 * R()) * u1;
      for (let t = 0; t <= 1.001; t += 1 / Math.max(1, Math.round(len / (1.6 * u1)))) {
        const [wx, wy] = world(b, lx + Math.sin(ang) * len * t, pr.top - 0.5 * u1 + Math.cos(ang) * len * t);
        dabs.push({ x: wx, y: wy, f: 1 - 0.25 * t, u: lx / b.w });
      }
    }
    // Drips: a few leaves hanging below the underside, so it is a fringe and not a cut edge.
    const nD = 3 + Math.floor(R() * 3);
    for (let k = 0; k < nD; k++) {
      const lx = (R() * 2 - 1) * b.w * 0.85,
        pr = profile(b, lx),
        len = (2 + 3 * R()) * u1;
      for (let t = 0; t <= 1.001; t += 1 / Math.max(1, Math.round(len / (1.6 * u1)))) {
        const [wx, wy] = world(b, lx, pr.bot - len * t);
        dabs.unshift({ x: wx, y: wy, f: 0.12, u: lx / b.w });
      }
    }
    for (const d of dabs) {
      const c = crownLight(d.x, d.y),
        // (Leaves vary most where the light is; the underside is quiet.)
        tone = 1.0 + 2.2 * c - back + (1.5 + 3.6 * c) * Math.pow(clamp(d.f), 0.7) + (R() - 0.5) * (0.25 + 0.75 * clamp(d.f)),
        sd = d.u >= 0 ? 1 : -1, // leaves hang outward
        stamp = [
          [[0, 0], [1, 0]],
          [[0, 0], [0, 1]],
          [[0, 0], [1, 0], [0, 1]],
          [[0, 0], [1, 0], [1, 1]],
          [[0, 0], [sd, 1]],
          [[0, 0], [sd, 1], [sd, 2]],
          [[0, 0], [1, 0], [sd > 0 ? 1 : 0, 1]],
        ][Math.floor(R() * 7)],
        v = 1 + clamp(Math.round(tone), 0, N - 1);
      for (const [ox, oy] of stamp)
        for (let by = 0; by < bs; by++)
          for (let bx = 0; bx < bs; bx++) {
            const xi = Math.round(d.x) + ox * bs + bx,
              yi = Math.round(d.y) + oy * bs + by;
            if (xi < 0 || yi < 0 || xi >= W || yi >= H) continue;
            shade[yi * W + xi] = v;
            kind[yi * W + xi] = 1;
            owner[yi * W + xi] = bi;
          }
    }
  };
  const paintSeg = (S: Seg) => {
    const ax = S.a[0],
      ay = S.a[1],
      bx = S.b[0],
      by = S.b[1],
      len = Math.hypot(bx - ax, by - ay) || 1,
      ux = (bx - ax) / len,
      uy = (by - ay) / len,
      rm = Math.max(S.ra, S.rb) + 1,
      WN = TIMBER.length;
    for (let y = Math.floor(Math.min(ay, by) - rm); y <= Math.max(ay, by) + rm; y++)
      for (let x = Math.floor(Math.min(ax, bx) - rm); x <= Math.max(ax, bx) + rm; x++) {
        if (x < 0 || y < 0 || x >= W || y >= H) continue;
        const px = x + 0.5 - ax,
          py = y + 0.5 - ay,
          t = clamp((px * ux + py * uy) / len),
          r = Math.max(0.6, S.ra + (S.rb - S.ra) * t),
          ox = px - ux * len * t,
          oy = py - uy * len * t,
          d = Math.hypot(ox, oy);
        if (d >= r) continue;
        const u = (ox * -uy + oy * ux) / r,
          n = norm([-uy * u, ux * u, Math.sqrt(Math.max(0, 1 - u * u))]),
          along = (S.s0 + len * t) / u1,
          // The grain runs along the limb and winds slowly round it: dark furrows, a lit ridge by each.
          g0 = Math.sin(u * 3.4 + along * 0.2 + seed + 1.2 * Math.sin(along * 0.09)),
          grain = r > 2.2 * u1 ? (Math.abs(g0) < 0.2 ? -1.3 : g0 > 0.78 ? 0.6 : 0) : 0,
          toe = S.root && t < 0.5 && Math.abs(Math.sin(u * 4.5 + seed)) < 0.25 ? -1.3 : 0,
          inside = y + 0.5 < y1 ? 0.22 : 0, // within the crown the wood is in its shade
          l = clamp((dot(n, SUN) + 0.35) / 1.3) * 0.72 - inside;
        shade[y * W + x] = 1 + clamp(Math.round(0.5 + l * (WN - 1.5) + grain + toe), 0, WN - 1);
        kind[y * W + x] = 2;
        owner[y * W + x] = -1;
      }
  };
  // Back to front: the trunk, then each limb just before the bough it carries.
  const order: ({ z: number; bi: number } | { z: number; seg: Seg })[] = [...boughs.map((b, bi) => ({ z: b.z, bi })), ...segs.map((seg) => ({ z: seg.z, seg }))];
  order.sort((a, b) => a.z - b.z);
  for (const o of order) "seg" in o ? paintSeg(o.seg) : paintBough(boughs[o.bi], o.bi);

  // One piece: anything not joined to the tree is dropped.
  const comp = new Int32Array(W * H).fill(-1),
    sizes: number[] = [];
  for (let i0 = 0; i0 < W * H; i0++) {
    if (!shade[i0] || comp[i0] >= 0) continue;
    const id = sizes.length,
      stack = [i0];
    comp[i0] = id;
    let n = 0;
    while (stack.length) {
      const i = stack.pop()!,
        x = i % W,
        y = (i - x) / W;
      n++;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx,
            yy = y + dy,
            j = yy * W + xx;
          if (xx < 0 || yy < 0 || xx >= W || yy >= H || !shade[j] || comp[j] >= 0) continue;
          comp[j] = id;
          stack.push(j);
        }
    }
    sizes.push(n);
  }
  const main = sizes.indexOf(Math.max(...sizes));
  for (let i = 0; i < W * H; i++) if (shade[i] && comp[i] !== main) (shade[i] = 0), (kind[i] = 0);
  return { W, H, shade, kind };
}

if (process.argv[1]?.endsWith("bough.ts")) {
  const args = process.argv.slice(2),
    arg = (n: string, d: string) => args.find((a) => a.startsWith(`--${n}=`))?.split("=")[1] ?? d,
    outFile = args.find((a) => !a.startsWith("--")) ?? "/tmp/bough.png",
    H = Number(arg("h", "128")),
    S = Number(arg("scale", "4")),
    trees = arg("seeds", "1,2,3").split(",").map((s) => boughTree(H, Number(s))),
    cw = trees[0].W + 6,
    Wt = cw * trees.length * S,
    Ht = (H + 6) * S,
    img = new Uint8ClampedArray(Wt * Ht * 4),
    bg = hex(arg("bg", "#9fb4c4"));
  for (let i = 0; i < Wt * Ht; i++) img.set([...bg, 255], i * 4);
  trees.forEach((t, k) => {
    for (let y = 0; y < t.H; y++)
      for (let x = 0; x < t.W; x++) {
        const v = t.shade[y * t.W + x];
        if (!v) continue;
        const c = [...hex((t.kind[y * t.W + x] === 2 ? TIMBER : LEAVES)[v - 1]), 255];
        for (let dy = 0; dy < S; dy++) for (let dx = 0; dx < S; dx++) img.set(c, (((y + 3) * S + dy) * Wt + (k * cw + 3 + x) * S + dx) * 4);
      }
  });
  console.log(png(outFile, Wt, Ht, img, 1));
}

// Broadleaf trees by species. A trunk flared at the foot divides into limbs that each carry a lobe
// of leaf clusters, all lit together as one crown (form.group), so the light agrees from clump to
// clump. Each seed takes a habit (how the tree has grown: round, tall, spreading, leaning, twin-
// stemmed, vase), drawn from its species' likely habits, and its own fork, lean, lobes and gaps;
// the species sets the bark, the trunk's girth, the size and looseness of its clusters.
import { M } from "../../../../../engine/strata/world";
import { Form, type V3, hash, rng } from "../kit";
import { rampHex } from "../palette";
import { style } from "../style";
import { BARK_DARK, type BarkKind, barkMarks, barkTex } from "./bark";
import { cluster, limb, unitFor } from "./common";

export type Habit = "round" | "oval" | "spread" | "lean" | "twin" | "vase" | "column";
export interface Broad {
  /** Habits and how likely each is. */
  habits: Partial<Record<Habit, number>>;
  bark: BarkKind;
  /** Trunk girth (share of H), cluster size (share of H), clusters per lobe, looseness (0 to 1). */
  girth: number;
  leafSize: number;
  per: number;
  loose: number;
  /** How far the crown's clusters droop (birch), 0 to 1. */
  droop?: number;
  leaf: string;
  wood: string;
}

export const BROAD: Record<string, Broad> = {
  oak: { habits: { spread: 3, round: 2, lean: 2, twin: 1 }, bark: "furrow", girth: 0.05, leafSize: 0.06, per: 5, loose: 0.3, leaf: "#4a7428", wood: "#5a4636" },
  beech: { habits: { oval: 3, round: 2, twin: 1, vase: 1 }, bark: "smooth", girth: 0.04, leafSize: 0.055, per: 5, loose: 0.15, leaf: "#5d8a2e", wood: "#8a8478" },
  maple: { habits: { round: 3, oval: 1, lean: 1, vase: 1 }, bark: "fissure", girth: 0.042, leafSize: 0.06, per: 5, loose: 0.2, leaf: "#527c2a", wood: "#5e4c3e" },
  birch: { habits: { oval: 3, lean: 2, twin: 2 }, bark: "birch", girth: 0.038, leafSize: 0.05, per: 5, loose: 0.45, droop: 0.6, leaf: "#86a23e", wood: "#e4e0d4" },
  poplar: { habits: { column: 1 }, bark: "fissure", girth: 0.035, leafSize: 0.052, per: 5, loose: 0.2, leaf: "#5e8a30", wood: "#8a8478" },
};

function pick(R: () => number, h: Partial<Record<Habit, number>>): Habit {
  const e = Object.entries(h) as [Habit, number][],
    t = e.reduce((a, [, w]) => a + w, 0);
  let r = R() * t;
  for (const [k, w] of e) if ((r -= w) <= 0) return k;
  return e[0][0];
}

export function broadleaf(H: number, seed: number, o: { species?: string; leaf?: string; wood?: string } = {}) {
  const S = style(),
    sp = BROAD[o.species ?? "oak"] ?? BROAD.oak,
    { open, slender } = S.shape,
    R = rng(seed * 7 + 3),
    habit = pick(R, sp.habits),
    f = Form.forHeight(H, 1.8),
    u = unitFor(H),
    // (A direction's openness opens each species in proportion: a dense beech stays dense.)
    loose = Math.min(sp.droop ? 0.5 : 1, sp.loose + open * 0.4 * Math.min(1, sp.loose * 2)),
    side = R() < 0.5 ? -1 : 1;
  // The crown's envelope and the fork, by habit.
  let rx = 0.36 * H,
    ry = 0.33 * H,
    cy = 0.64 * H,
    forkY = H * (0.26 + 0.14 * R()),
    lean = (R() - 0.5) * 0.08 * H;
  if (habit === "oval") (rx = 0.27 * H), (ry = 0.38 * H), (cy = 0.6 * H);
  if (habit === "spread") (rx = 0.47 * H), (ry = 0.27 * H), (cy = 0.68 * H), (forkY = H * (0.2 + 0.1 * R()));
  if (habit === "lean") (lean = side * H * (0.1 + 0.06 * R())), (rx = 0.33 * H);
  if (habit === "vase") (rx = 0.4 * H), (ry = 0.3 * H), (cy = 0.68 * H), (forkY = H * 0.22);
  if (habit === "column") (rx = 0.13 * H), (ry = 0.44 * H), (cy = 0.54 * H), (forkY = H * 0.14);
  if (habit === "twin") (rx = 0.42 * H), (forkY = H * 0.02);
  rx *= (0.88 + 0.24 * R()) / slender;
  const c: V3 = [lean, cy, 0],
    r: V3 = [rx, ry, Math.min(rx, 0.32 * H)],
    crown = f.group([c[0], c[1], 0], [r[0] * 1.05, r[1] * 1.05, r[2]], S.key === "b" ? 0.2 : S.key === "c" ? 0.45 : 0.25 + 0.15 * R(), 0.45 + 0.2 * R()),
    tr = H * sp.girth * (0.85 + 0.3 * R()) * (S.key === "c" ? 0.8 : 1);
  // (Thinner limbs break when the drawing is shrunk, and whole crowns come loose; this can come down
  // if the shrink learns to keep sprites in one piece.)
  f.minR = u * 1.5;
  // Trunks: one, or two from the foot; each flared by roots.
  const forks: V3[] = [];
  const stems = habit === "twin" ? 2 : 1,
    // Twins share a foot and part a little above it.
    split = H * (0.06 + 0.06 * R());
  if (stems === 2) f.tube([0, 0, 0], [0, split, 0], tr * 1.25, tr * 1.1, M.WOOD);
  for (let k = 0; k < stems; k++) {
    const sx = stems === 1 ? 0 : (k ? 1 : -1) * tr * 0.45,
      top: V3 = [lean * 0.6 + (stems === 1 ? 0 : (k ? 1 : -1) * rx * (sp.droop ? 0.22 : 0.35)), stems === 1 ? forkY : H * (0.35 + 0.1 * R()), (R() - 0.5) * tr];
    limb(f, [sx, stems === 1 ? 0 : split * 0.7, 0], top, tr * (stems === 1 ? 1.1 : 0.85), tr * 0.7, 0.03 * (R() - 0.3));
    forks.push(top);
  }
  for (const s of [-1, 1]) f.tube([s * tr * (1.25 + 0.3 * R()), 0, s * tr * 0.2], [s * tr * 0.15, H * (0.03 + 0.02 * R()), 0], tr * 0.42, tr * 0.72, M.WOOD);
  // Lobes over the crown.
  const n = Math.round(9 + 4 * (1 - loose) + R() * 4) + (habit === "column" ? 4 : 0),
    lobes: V3[] = [];
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2 + R() * 0.7,
      rad = 0.5 + 0.45 * Math.sqrt(R()),
      // A leaning tree's crown is fuller on the side it leans to.
      bias = habit === "lean" ? side * 0.25 * r[0] : 0,
      x = c[0] + bias + Math.cos(a) * r[0] * rad,
      y = c[1] + Math.max(-0.5, Math.sin(a)) * r[1] * rad * 0.95,
      z = (R() - 0.4) * r[2] * 1.1;
    lobes.push([x, y, z]);
  }
  lobes.push([c[0] + (R() - 0.5) * r[0] * 0.3, c[1] + r[1] * 0.6, 0], [c[0], c[1] - r[1] * 0.05, r[2] * 0.55]);
  // A column (poplar) is leafy all the way up its trunk, in front of it: the trunk shows only below.
  if (habit === "column") for (let k = 0; k < 7; k++) lobes.push([c[0] + (R() - 0.5) * r[0] * 0.5, c[1] - r[1] * 0.85 + (k / 6) * r[1] * 1.7, r[2] * (0.6 + 0.3 * R())]);
  // Open crowns (birch) reach down to the forks, so the crown never hangs apart from its trunk.
  if (sp.droop) for (const fk of forks) lobes.push([fk[0], fk[1] + H * 0.05, fk[2] + r[2] * 0.2]);
  // The middle filled from the front (a crown is a volume, not a ring), less so when loose.
  const inner = 3 + Math.round(3 * (1 - loose));
  for (let k = 0; k < inner; k++) {
    const a = R() * Math.PI * 2,
      d = 0.45 * Math.sqrt(R());
    lobes.push([c[0] + Math.cos(a) * r[0] * d, c[1] + Math.sin(a) * r[1] * d, r[2] * (0.45 + 0.3 * R())]);
  }
  const firstLimb = f.count;
  // Limbs from the nearest fork to each lobe, bowed (an oak's crooked), thinner as they go.
  for (const L of lobes) {
    const fk = forks.reduce((a, b) => (Math.abs(b[0] - L[0]) < Math.abs(a[0] - L[0]) ? b : a)),
      // (Dense crowns hide their limbs: they end well inside the lobe.)
      // Every limb ends inside its lobe's clusters, a little below their middle: never short of
      // them (clusters floating) nor past them (a bare stub).
      end: V3 = [L[0], L[1] - H * sp.leafSize * 0.3, L[2] * 0.8],
      bow = (habit === "vase" ? 0.05 : 0.12) + 0.12 * R();
    if (sp.bark === "furrow" && R() < 0.6) {
      // A crook: the limb turns once on its way.
      const mid: V3 = [(fk[0] + end[0]) / 2 + (R() - 0.5) * H * 0.08, (fk[1] + end[1]) / 2 + (R() - 0.3) * H * 0.05, (fk[2] + end[2]) / 2];
      limb(f, fk, mid, tr * 0.55, tr * 0.38, bow);
      limb(f, mid, end, tr * 0.38, tr * 0.18, bow * 0.5);
    } else limb(f, fk, end, tr * (sp.droop ? 0.4 : 0.55), tr * 0.2, bow);
  }
  // A birch is white only on its trunk: its limbs are dark grey (drawn as CAP, a darker bark).
  if (sp.bark === "birch")
    // (White near the trunk, darkening only a little way out along each limb.)
    for (let i = 0; i < f.mat.length; i++) {
      if (f.mat[i] !== M.WOOD || f.piece[i] < firstLimb) continue;
      const [x, y] = f.xy(i),
        near = Math.min(...forks.map((fk) => Math.hypot(x - fk[0], y - fk[1])));
      if (near > H * (0.07 + 0.04 * hash(f.piece[i], 1, seed))) f.mat[i] = M.CAP;
    }
  // The clusters of each lobe; drooping ones (birch) hang below the lobe.
  const rs = H * sp.leafSize * (S.key === "c" ? 0.85 : S.key === "b" ? 1.15 : 1),
    per = sp.per + (S.key === "b" ? -1 : 0);
  lobes.forEach((L, k) => {
    // (Drooping species hang their clusters from the limb's end, a little lower, and cover it.)
    const hang: V3 = sp.droop ? [L[0], L[1] - rs * sp.droop * 0.15, L[2] + rs * 0.3] : L;
    cluster(f, hang, per + Math.floor(R() * 2), rs * (0.8 + 0.4 * R()) * (1.15 - loose * 0.3), H * 0.07 * (1 + loose * 0.5), crown, seed * 101 + k, {
      ragged: S.key === "b" ? 0.28 : 0.14,
      flat: sp.droop ? 1.1 : 0.85,
      bumps: u * (S.key === "b" ? 4 : 3),
      tufts: S.key === "b" ? 1 : 2,
    });
  });
  // Drooping crowns (birch): a small leafy knot right on each fork, joining crown and trunk even
  // when the tree is drawn a few dozen pixels tall.
  if (sp.droop) for (const fk of forks) f.blob([fk[0], fk[1] + H * 0.01, fk[2] + tr], [H * 0.045, H * 0.075, H * 0.04], M.LEAF, { group: crown, ragged: 0.15, seed: seed + 5, bumps: u * 3 });
  return f.draw(
    { [M.WOOD]: rampHex(o.wood ?? sp.wood), [M.LEAF]: rampHex(o.leaf ?? sp.leaf), [M.CAP]: rampHex(BARK_DARK) },
    {
      seed,
      unit: u,
      smooth: [M.LEAF],
      marks: { [M.WOOD]: barkMarks(sp.bark, u, H) },
      shadows: Math.round(H * 0.2),
      tex: { [M.WOOD]: barkTex(sp.bark) },
      tone: { [M.LEAF]: 0.05 },
      cavity: { [M.WOOD]: 1 },
      contact: [3, 0.12],
    },
  );
}

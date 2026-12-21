// People. A walker is posed by rule like the animals: `gait` says what they are doing and `phase`
// (0 to 1) where they are in the stride. They are usually seen small and from behind, so what tells
// one from another is large: the colour of the coat, a pack, a staff, a hat or a hood.

import { Mesh, type V3, UP, clamp, hex, lerp, mix, norm, rng, sub, tone, tube } from "./mesh";
import { type Ring, loft, reach, setFine } from "./creature";
import { num } from "./tree";
import type { MeshData, Model } from "./types";

/** The four walkers of the owner's pictures are told apart by these. */
const COATS: Record<string, string> = { red: "#a5372b", blue: "#34578d", yellow: "#c9992b", green: "#4b6f37" };

/**
 * A walker, about 1.7 m, facing +x. `gait` "stand", "walk" (one stride of 1 m to a phase of 0 to 1)
 * or "sit" (on something `seat` metres high, 0.45 if not given); `look` "up", "down" or -1 to 1;
 * `coat` "red", "blue", "yellow", "green" or "#rrggbb"; `pack`, `staff`, `lantern` 1 or 0 (pack and
 * staff by seed if not given; the lantern's flame is its own mesh of kind "emissive"); `head`
 * "hood", "hat" or "bare"; `cloak` 1 or 0 (by seed if not given): a cloak to mid-calf that flares
 * and swings with the stride, one strong shape of one colour, with the arms inside it unless they
 * carry something.
 */
export const walker: Model = (seed, P): MeshData[] => {
  const R = rng(seed),
    detail = clamp(Math.round(num(P, "detail", 1)), 0, 2),
    sides = [5, 7, 10][detail];
  // everything the seed decides, drawn in a fixed order
  const r = Array.from({ length: 13 }, () => R());
  const k = num(P, "height", 1.62 + 0.2 * r[0]) / 1.75,
    names = Object.keys(COATS),
    coatName = typeof P.coat === "string" ? P.coat : names[Math.floor(r[1] * 4)],
    coat = hex(coatName.startsWith("#") ? coatName : (COATS[coatName] ?? COATS.red)),
    skin = mix(hex("#e2b896"), hex("#8c5c3e"), r[2]),
    hair = mix(hex("#2a2019"), hex("#9a7444"), r[3] * r[3]),
    trousers = mix(hex("#473d35"), hex("#6d5e4b"), r[4]),
    boot = hex("#35271e"),
    leather = mix(hex("#7a5a3a"), hex("#5e4630"), r[5]),
    blanket = mix(hex("#7d8a8c"), hex("#b89a5a"), r[6]),
    flag = (name: string, d: boolean) => (P[name] === undefined ? d : Number(P[name]) > 0),
    pack = flag("pack", r[7] < 0.7),
    lantern = flag("lantern", false),
    staff = flag("staff", r[8] < 0.4),
    cloak = flag("cloak", r[12] < 0.6),
    headKind = typeof P.head === "string" ? P.head : r[9] < 0.45 ? "hood" : r[9] < 0.75 ? "hat" : "bare",
    hat = mix(hex("#5a4a38"), hex("#c7ad6c"), r[10] < 0.5 ? 0 : 1),
    look = P.look === "up" ? 0.7 : P.look === "down" ? -0.7 : clamp(num(P, "look", 0), -1, 1);
  const gait = P.gait === "walk" || P.gait === "sit" ? P.gait : "stand",
    walk = gait === "walk",
    sit = gait === "sit",
    ph = ((num(P, "phase", r[11]) % 1) + 1) % 1,
    w2 = ph * 6.283;

  setFine(detail);
  const m = new Mesh("solid"),
    glow = new Mesh("emissive");
  const hipY = sit ? num(P, "seat", 0.45) + 0.09 : walk ? 0.875 - 0.025 * Math.cos(2 * w2) : 0.9, // highest over the standing leg, which is then nearly straight
    lean = walk ? 0.07 : sit ? 0.05 : 0.015;
  const P3 = (x: number, y: number, z = 0): V3 => [x * k, y * k, z * k],
    /** A place u metres up the spine from the hips. */
    sp = (u: number, x = 0, z = 0): V3 => P3(u * lean + x, hipY + u, z),
    ring = (c: V3, w: number, h: number, col?: V3): Ring => ({ c, w: w * k, h: h * k, col }),
    plain = (c: V3) => (_i: number, _a: number, own: V3) => own ?? c,
    Z: V3 = [0, 0, 1];

  // legs: the feet are placed, the knees solved
  let kneeX = 0; // how far forward a knee comes: a cloak hangs over it
  for (let i = 0; i < 2; i++) {
    const sd = i ? -1 : 1,
      z = sd * 0.095;
    let fx = i ? -0.05 : 0.06,
      fy = 0.08;
    if (sit) fx = 0.4 + (i ? 0.05 : -0.03);
    else if (walk) {
      const p = (ph + i * 0.5) % 1,
        duty = 0.6;
      if (p < duty) fx = lerp(0.3, -0.3, p / duty);
      else {
        const s = (p - duty) / (1 - duty),
          e = s * s * (3 - 2 * s);
        fx = lerp(-0.3, 0.3, e);
        fy = 0.08 + 0.09 * Math.sin(Math.PI * s);
      }
    }
    const leg = reach([0, hipY], [fx, fy], 0.42, 0.41, 1);
    kneeX = Math.max(kneeX, leg.mid[0]);
    loft(m, [ring(P3(0, hipY, z), 0.082, 0.088), ring(P3(leg.mid[0], leg.mid[1], z), 0.06, 0.064), ring(P3(leg.end[0], leg.end[1], z), 0.046, 0.05)], sides, Z, plain(trousers), trousers);
    const [ax, ay] = leg.end;
    loft(m, [ring(P3(ax - 0.075, ay - 0.03, z), 0.042, 0.045), ring(P3(ax + 0.02, ay - 0.03, z), 0.05, 0.05), ring(P3(ax + 0.17, ay - 0.05, z), 0.044, 0.03)], sides, UP, plain(boot), boot);
  }

  // the coat: the largest patch of colour, and what tells one walker from another
  const fold = (i: number, a: number, own: V3) => tone(own ?? coat, 1 + 0.08 * Math.sin(a * 6.283 * 5 + seed) * (i < 2 ? 1 : 0.3) - (a > 0.55 && a < 0.95 ? 0.04 : 0)),
    belt = mix(coat, hex("#2a1f18"), 0.55),
    swing = walk ? 0.03 * Math.sin(2 * w2) : 0;
  let body: Ring[];
  if (cloak) {
    // the hem trails and sways with the stride, and opens when the legs are apart
    const trail = walk ? -0.07 + 0.05 * Math.sin(2 * w2) : -0.02,
      sway = walk ? 0.03 * Math.sin(w2) : 0,
      open = walk ? 0.05 + 0.04 * Math.abs(Math.cos(w2 - 0.3)) : 0,
      // the cloth is pushed out by the knee that swings forward
      over = walk ? Math.max(0, kneeX + 0.1 - (trail * 0.45 + open * 0.5 - 0.3 * lean + 0.235 + open * 0.9)) : 0;
    body = sit
      ? [ring(sp(-0.3, 0.2), 0.33, 0.3), ring(sp(-0.07, 0.1), 0.32, 0.31), ring(sp(0.04, 0.02), 0.27, 0.22)]
      : [ring(sp(-0.6, trail + open * 0.5 + over * 0.35, sway), 0.37, 0.28 + open + over * 0.35), ring(sp(-0.56, trail * 0.9 + open * 0.5 + over * 0.4, sway), 0.365, 0.275 + open + over * 0.4), ring(sp(-0.3, trail * 0.45 + open * 0.5 + over * 0.5, sway * 0.4), 0.31, 0.235 + open * 0.9 + over * 0.5), ring(sp(0.04, -0.01), 0.265, 0.2)];
    body.push(ring(sp(0.3, -0.01), 0.25, 0.175), ring(sp(0.45, -0.005), 0.245, 0.155), ring(sp(0.52), 0.2, 0.13), ring(sp(0.57), 0.12, 0.095), ring(sp(0.61), 0.07, 0.065));
  } else {
    body = sit
      ? [ring(sp(-0.07, 0.1), 0.25, 0.27), ring(sp(0.03, 0.03), 0.21, 0.18, belt)]
      : [ring(sp(-0.4, -0.04 + swing - (walk ? 0.03 : 0)), 0.25, 0.2), ring(sp(-0.2, -0.015), 0.23, 0.18), ring(sp(0.04), 0.19, 0.15, belt)];
    // the shoulders slope into the neck, and the sleeves start inside them
    body.push(ring(sp(0.3), 0.2, 0.14), ring(sp(0.43), 0.222, 0.132), ring(sp(0.5), 0.205, 0.125), ring(sp(0.555), 0.13, 0.1), ring(sp(0.61), 0.07, 0.065, headKind === "hood" ? coat : skin));
  }
  loft(m, body, sides, [1, 0, 0], fold, coat);

  // the head: a face in front, and hair, a hood or a hat
  const hood = headKind === "hood",
    hs = hood ? 1.36 : 1.2,
    hu = (u: number) => 0.6 + (u - 0.6) * 1.17, // the head is a fifth bigger than life: it is what is looked at
    tilt = (t: number) => -look * 0.075 * t,
    face = (i: number, a: number) => i >= 1 && i <= 2 && a > (hood ? 0.09 : 0.06) && a < (hood ? 0.41 : 0.44);
  // no features: a plain shape, in the shadow of a hood or a brim
  const shade = tone(skin, hood ? 0.42 : headKind === "hat" ? 0.68 : 0.88);
  const head: Ring[] = [
    [0.6, 0.05, 0.055],
    [0.665, 0.076, 0.09],
    [0.74, 0.086, 0.1],
    [0.81, 0.076, 0.092],
    [0.857, 0.036, 0.046],
  ].map(([u, w, h], i) => ring(sp(hu(u) + (i > 2 ? look * 0.012 : 0), 0.012 + tilt((u - 0.6) / 0.26)), w * hs, h * hs));
  loft(m, head, sides, [1, 0, 0], (i, a) => (face(i, a) ? shade : hood ? tone(coat, 0.92) : hair), hair);
  // a hood is loose: it stands off the back of the head and falls in a fold to the shoulders, so
  // that from behind it is a hood and not a bald head of the cloak's colour
  if (hood) loft(m, [ring(sp(hu(0.84), -0.05 + tilt(0.8)), 0.07, 0.06), ring(sp(hu(0.79), -0.1 + tilt(0.7)), 0.125, 0.085), ring(sp(hu(0.7), -0.135 + tilt(0.4)), 0.15, 0.08, tone(coat, 0.9)), ring(sp(0.6, -0.125), 0.17, 0.075, tone(coat, 0.84)), ring(sp(0.5, -0.1), 0.15, 0.05, tone(coat, 0.8))], sides, [1, 0, 0], plain(coat), coat);
  if (hood) loft(m, [ring(sp(hu(0.8), -0.1 + tilt(0.7)), 0.07, 0.07, coat), ring(sp(hu(0.74), -0.2 + tilt(0.7)), 0.026, 0.026, tone(coat, 0.85))], Math.max(4, sides - 3), UP, plain(coat), coat);
  if (headKind === "hat") {
    const hx = 0.012 + tilt(0.85);
    loft(m, [ring(sp(hu(0.812), hx), 0.235, 0.235), ring(sp(hu(0.826), hx), 0.225, 0.225), ring(sp(hu(0.832), hx), 0.112, 0.118), ring(sp(hu(0.91), hx - 0.01), 0.082, 0.088), ring(sp(hu(0.925), hx - 0.01), 0.035, 0.035)], sides, [1, 0, 0], plain(hat), hat);
  }

  // arms: they swing against the legs, or hold what is carried
  let staffHand: [number, number] | null = null,
    lampHand: [number, number] | null = null;
  for (let i = 0; i < 2; i++) {
    const sd = i ? -1 : 1,
      a: [number, number] = [0.47 * lean, hipY + 0.47];
    let t: [number, number] = [a[0] + 0.05, a[1] - 0.54],
      zHand = sd * 0.25;
    if (sit) t = [a[0] + 0.3, hipY + 0.1];
    else if (walk) {
      const c = Math.cos(w2 + i * Math.PI);
      t = [a[0] - 0.22 * c + 0.03, a[1] - 0.52 + 0.05 * Math.abs(c)];
    }
    if (staff && i === 1) {
      t = [a[0] + 0.27 + (walk ? 0.04 * Math.sin(w2) : 0), a[1] - 0.27];
      zHand = sd * 0.3;
      staffHand = t;
    }
    if (lantern && i === 0) {
      t = [a[0] + 0.36, a[1] - 0.2 + (walk ? 0.012 * Math.cos(2 * w2) : 0)];
      zHand = sd * 0.3;
      lampHand = t;
    }
    // under a cloak an arm shows only when it carries something
    if (cloak && !(staff && i === 1) && !(lantern && i === 0)) continue;
    const arm = reach(a, t, 0.29, 0.275, -1),
      el = P3(arm.mid[0], arm.mid[1], lerp(sd * 0.215, zHand, 0.5)),
      hd = P3(arm.end[0], arm.end[1], zHand),
      d = norm(sub(hd, el));
    loft(m, [ring(P3(a[0], a[1] - 0.015, sd * 0.172), 0.052, 0.054), ring(el, 0.046, 0.046), ring(hd, 0.038, 0.038)], sides, Z, fold, coat);
    loft(m, [ring([hd[0] - d[0] * 0.01 * k, hd[1] - d[1] * 0.01 * k, hd[2]], 0.03, 0.03), ring([hd[0] + d[0] * 0.04 * k, hd[1] + d[1] * 0.04 * k, hd[2]], 0.04, 0.036), ring([hd[0] + d[0] * 0.085 * k, hd[1] + d[1] * 0.085 * k, hd[2]], 0.022, 0.02)], Math.max(4, sides - 3), Z, plain(skin), skin);
  }

  if (pack) {
    const px = cloak ? -0.035 : 0; // a pack rides outside a cloak
    loft(m, [ring(sp(0.06, -0.22 + px), 0.14, 0.085), ring(sp(0.18, -0.245 + px), 0.16, 0.105), ring(sp(0.4, -0.24 + px), 0.155, 0.1), ring(sp(0.5, -0.215 + px), 0.1, 0.06)], sides, [1, 0, 0], (i, a, own) => tone(own ?? leather, i === 2 && a > 0.5 ? 0.82 : 1), leather);
    // a rolled blanket across the top
    loft(m, [ring(sp(0.56, -0.23 + px, -0.19), 0.062, 0.062), ring(sp(0.56, -0.23 + px, 0), 0.066, 0.066), ring(sp(0.56, -0.23 + px, 0.19), 0.062, 0.062)], Math.max(5, sides - 2), UP, (_i, a) => tone(blanket, 1 + 0.1 * Math.sin(a * 6.283 * 3)), blanket);
  }
  if (staffHand) {
    const wood = hex("#7b6248"),
      [hx, hy] = staffHand;
    tube(m, { p: [P3(hx + 0.1, 0.01, -0.3), P3(hx + 0.01, hy, -0.3), P3(hx - 0.05, hy + 0.5, -0.3)], r: [0.017 * k, 0.017 * k, 0.021 * k], w: [0, 0, 0] }, detail === 2 ? 5 : 4, () => wood, {});
  }
  if (lampHand) {
    const [hx, hy] = lampHand,
      iron = hex("#2b2622"),
      L = (y0: number, y1: number, w: number, mesh: Mesh, c: V3) => loft(mesh, [ring(P3(hx + 0.03, hy - y0, 0.3), w, w), ring(P3(hx + 0.03, hy - y1, 0.3), w, w)], Math.max(4, sides - 3), [1, 0, 0], plain(c), c);
    L(0.03, 0.09, 0.012, m, iron); // the ring it hangs by
    L(0.09, 0.115, 0.066, m, iron);
    L(0.115, 0.255, 0.056, glow, hex("#ffae45")); // a warm flame, large enough to read from 20 m
    L(0.255, 0.275, 0.066, m, iron);
  }
  return lampHand ? [m.done(), glow.done()] : [m.done()];
};

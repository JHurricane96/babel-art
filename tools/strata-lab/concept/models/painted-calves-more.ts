// The young of the grazing animals (`KIND-calf`): not their mothers made smaller. Long legs with thick joints, a slight body with a straight back, a short face, great ears, no horns; many
// in another coat than hers, and what hangs on her (a hump, a mane, a skirt of hair, a beard) not yet grown. (Elephant, giraffe, rhino, hippo, fawn, bison and zebra: painted-calves.ts.)
import { hex, lerp, mix, smooth, sub, tone, type V3 } from "./mesh";
import { add, each, ears, tail, type Build, type Kit, type Slice } from "./beast-kit";
import { young } from "./painted-young";

const h1 = (n: number) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
interface Child {
  /** How large it is for its mother, how much longer its legs are for that, how slight its body, how large its head and how short its face. */
  k?: number;
  legs?: number;
  slim?: number;
  big?: number;
  short?: number;
  /** How far its back is a straight line (0: hers, 1: no hump at all). */
  flat?: number;
  /** Its own coat, if it is not hers: body, back, belly, legs; its muzzle. */
  coat?: { body: V3; back: V3; belly: V3; leg: V3; nose?: V3; face?: V3 };
  /** Ears: how long (shares of its height), how broad for that, how far they hang (as `ears`). */
  ear?: [number, number, number];
  /** Its tail: a thin one with a tuft, a brush of soft hair, a stub that stands up, or wool that hangs. */
  tail?: "tuft" | "brush" | "stub" | "wool";
  /** A short mane on end, and its colour. */
  mane?: V3;
  /** Soft hair that hangs from its sides: how long (shares of its height); a tuft where the hump will be. `shag`: how rough its coat is all over. */
  wool?: number;
  tuft?: boolean;
  shag?: number;
  /** How thick its knees and hocks are for a grown one's; how far a join is hidden (shares of its height). */
  knob?: number;
  melt?: number;
}
function child(b: Build, o: Child): Build {
  const
    k = o.k ?? 0.52,
    [big, short, slim] = [o.big ?? 1.12, o.short ?? 0.8, o.slim ?? 0.78],
    c = young(b, k, { legs: o.legs ?? 1.2, slim, big, short }, {}),
    S = c.hind.at[1],
    T = c.trunk,
    [r, w] = [2, T.length - 3],
    top = (s: Slice) => s[1] + s[3],
    // from over the hip to the withers
    line = (x: number) => lerp(top(T[r]), Math.min(top(T[w]), top(T[r]) + 0.05 * S), (x - T[r][0]) / (T[w][0] - T[r][0])),
    C = o.coat,
    own = (s: Slice): Slice => [s[0], s[1], s[2], s[3], s[4], C ? undefined : s[5]],
    trunk = T.map((s, i): Slice => { const at = own(s); return i < r || i > w ? [at[0], at[1], at[2], Math.min(at[3], Math.max(0.3 * at[3], line(at[0]) - at[1])) * (o.flat ? 1 : 0) + at[3] * (o.flat ? 0 : 1), at[4], at[5]] : [at[0], at[1], at[2], lerp(at[3], Math.max(0.02 * S, line(at[0]) - at[1]), o.flat ?? 0), at[4], at[5]]; }),
    // (thick joints on thin legs)
    knob = o.knob ?? 1.2,
    leg = (l: Build["hind"]): Build["hind"] => ({ ...l, low: C ? C.leg : l.low, r: l.r.map(([a, d], i): [number, number] => (i === 2 ? [a * knob, d * knob] : i === 4 ? [a * 1.1, d * 1.1] : i === 3 ? [a * 0.88, d * 0.88] : i === 1 ? [a * 0.94, d * 0.94] : [a, d])), knob: 0.8 }),
    n = c.head.length,
    coat = C?.body ?? b.coat,
    dark = C?.back ?? mix(b.coat, hex("#2b2522"), 0.35),
    [long, broad, hang] = o.ear ?? [0.17, 0.24, 0.04];
  return {
    ...c,
    coat,
    under: C?.belly ?? b.under,
    melt: (o.melt ?? 0.1) * S,
    trunk,
    hind: leg(c.hind),
    fore: leg(c.fore),
    // (hers are told by places on her, in metres)
    mark: C ? (_x, up, was) => mix(was, C.back, 0.6 * smooth(0.45, 0.95, up)) : b.mark && ((x, up, was, d) => b.mark!(x / k, up, was, d)),
    nape: C ? undefined : b.nape,
    limb: C ? undefined : b.limb,
    face: C ? undefined : b.face && ((f, up, was) => b.face!(f / (k * big * short), up, was)),
    shag: o.shag ? () => o.shag! * S : undefined,
    neck: { ...c.neck, long: c.neck.long * 0.94, r: c.neck.r.map(([s, off, x, up, down, col]): Slice => [s, off, x * lerp(1.08, 0.9, smooth(-0.1, 0.6, s)), up * lerp(1.06, 0.84, smooth(-0.1, 0.6, s)), down * lerp(1, 0.74, smooth(-0.1, 0.6, s)), C ? undefined : col]) },
    head: c.head.map((s, i): Slice => (C ? [s[0], s[1], s[2], s[3], s[4], i > n - 3 ? (C.nose ?? tone(C.back, 0.55)) : i > 1 ? C.face : undefined] : s)),
    more(q) {
      const [, , hw, hu] = c.head[1],
        rump = trunk[1],
        m = q.detail;
      ears(q, -0.02 * S, hu * 0.45, hw * 0.72, long * S, long * S * broad, tone(coat, 0.92), hang);
      if (o.mane) each([5, 12, 28][m], (t, i) => q.lock(q.N(lerp(0.02, 1.02, t), c.neck.r[2][3] * 0.62, 0.02 * S * (h1(i) - 0.5)), sub(q.N(t - 0.12, 0.3 * S), q.N(t, 0)), S * 0.075 * (0.8 + 0.4 * h1(i + 4)), S * [0.034, 0.024, 0.016][m], tone(o.mane!, 0.85 + 0.35 * h1(i + 7)), 0.01 * S));
      // soft hair that hangs from the middle of its sides down
      if (o.wool)
        each([10, 26, 70][m], (t, i) => {
          const up = lerp(0.1, -0.8, (i * 0.618) % 1),
            s = i % 2 ? 1 : -1;
          q.lock(q.on(lerp(trunk[1][0] + 0.06 * S, trunk[w][0], t), up, s, -0.045 * S), [-0.18, -1, s * 0.12], (o.wool! + 0.045) * S * (0.75 + 0.5 * h1(i + 2)), S * [0.085, 0.062, 0.046][m], tone(mix(coat, dark, 0.5 * h1(i + 9)), 0.9 + 0.2 * h1(i + 5)), 0.03 * S, 0.1);
        });
      // the beginning of a hump
      if (o.tuft) each([4, 9, 20][m], (t, i) => q.lock(q.on(lerp(-0.13, 0.13, t) * S, 0.96, i % 2 ? 1 : -1, -0.03 * S), [-0.5 - 0.3 * h1(i), 0.75, (h1(i + 3) - 0.5) * 0.9], S * (0.13 - 0.12 * Math.abs(t - 0.5)), S * [0.07, 0.05, 0.034][m], tone(dark, 0.9 + 0.25 * h1(i + 5)), 0.02 * S, 0.5));
      back(q, o.tail ?? "tuft", rump[0], rump[1] + 0.45 * rump[3], S, coat, C ? C.back : b.under, dark);
    },
  };
}
/** Its tail. */
function back(q: Kit, kind: NonNullable<Child["tail"]>, x: number, y: number, S: number, coat: V3, tip: V3, dark: V3) {
  const m = q.detail;
  if (kind === "tuft") return tail(q, x, y, 0.42 * S, 0.02 * S, coat, dark, 0.7, 0.09 * S);
  if (kind === "stub") {
    const a = q.B(x, y),
      up = lerp(0.25, 1, smooth(0.2, 0.7, q.pose.tail));
    q.rod([a, add(a, [-0.06 * S, 0.05 * S * up, 0]), add(a, [-0.1 * S, 0.13 * S * up, 0])], [0.036 * S, 0.034 * S, 0.008 * S], (i) => mix(coat, tip, 0.3 * i));
    return;
  }
  const long = (kind === "wool" ? 0.36 : 0.44) * S,
    out = lerp(0.22, 1.15, Math.min(1, Math.max(0, q.pose.tail))),
    root = q.B(x, y),
    side = q.pose.tail < 0.5 ? q.pose.tail : 0,
    at = (s: number): V3 => { const a = out + 0.5 * (1 - smooth(0, 0.4, s)); return [root[0] - Math.sin(a) * long * s, root[1] - Math.cos(a) * long * s, root[2] + 1.4 * side * long * s * s]; },
    thick = (kind === "wool" ? 0.048 : 0.036) * S;
  q.rod([0, 0.3, 0.6, 0.85, 1].map(at), [0.7, 1, 1.05, 0.8, 0.2].map((v) => v * thick), (i) => mix(kind === "wool" ? coat : dark, coat, i ? 0 : 0.6), 0.3 * long);
  each([4, 9, 20][m], (t, i) => q.lock(at(lerp(0.05, 0.85, t)), add(sub(at(lerp(0.05, 0.85, t) + 0.1), at(lerp(0.05, 0.85, t))), [0, 0, 1], 0.5 * thick * (h1(i) - 0.5)), long * 0.26, thick * [0.8, 0.6, 0.42][m], tone(kind === "wool" ? coat : dark, 0.88 + 0.3 * h1(i + 3)), 0.3 * long));
}

const RUST = { body: hex("#6f5745"), back: hex("#59463a"), belly: hex("#836d5b"), leg: hex("#7a6350"), nose: hex("#4a382e") },
  foal = (dark: string, mane = dark): Child => ({ k: 0.56, legs: 1.3, slim: 0.72, big: 1.02, short: 0.84, ear: [0.15, 0.27, -0.3], tail: "brush", mane: hex(mane), knob: 1.26 });
const CHILDREN: Record<string, Child> = {
    // all leg, rusty, a short face with the lip only begun
    "moose-cow": { k: 0.5, legs: 1.32, slim: 0.72, big: 1.12, short: 0.72, flat: 0.8, coat: RUST, ear: [0.2, 0.27, -0.22], tail: "stub", melt: 0.2 },
    // woolly, its hump a tuft of hair
    camel: { k: 0.52, legs: 1.24, slim: 0.72, big: 1.1, short: 0.78, flat: 0.72, coat: { body: hex("#a18c70"), back: hex("#8b765c"), belly: hex("#ab987e"), leg: hex("#a08b70"), nose: hex("#6f5f4e") }, ear: [0.09, 0.42, 0], tail: "tuft", tuft: true, melt: 0.14 },
    "horse-bay": foal("#2f2624"),
    "horse-dun": foal("#40362d"),
    "horse-grey": foal("#5d5a57"),
    "horse-black": foal("#1f1c1c"),
    donkey: { k: 0.56, legs: 1.22, slim: 0.8, big: 1.12, short: 0.8, ear: [0.29, 0.21, -0.36], tail: "tuft", mane: hex("#4c443d") },
    cow: { k: 0.54, legs: 1.2, slim: 0.78, big: 1.08, short: 0.8, flat: 0.5, ear: [0.18, 0.32, 0.16], tail: "tuft" },
    "cow-pied": { k: 0.54, legs: 1.2, slim: 0.78, big: 1.08, short: 0.8, flat: 0.5, ear: [0.18, 0.32, 0.16], tail: "tuft" },
    buffalo: { k: 0.52, legs: 1.2, slim: 0.8, big: 1.1, short: 0.8, flat: 0.5, coat: { body: hex("#77695b"), back: hex("#5f544a"), belly: hex("#857767"), leg: hex("#6d6054"), nose: hex("#38322f") }, ear: [0.22, 0.34, 0.24], tail: "tuft" },
    // a ball of dark wool
    yak: { k: 0.52, legs: 1.16, slim: 0.86, big: 1.1, short: 0.76, flat: 0.8, coat: { body: hex("#463a32"), back: hex("#5a4a3e"), belly: hex("#3c322b"), leg: hex("#4a3f36"), nose: hex("#978b7c") }, ear: [0.15, 0.3, 0.2], tail: "brush", wool: 0.16, shag: 0.02 },
    // fawn colored, only the face dark
    wildebeest: { k: 0.54, legs: 1.28, slim: 0.74, big: 1.06, short: 0.78, flat: 0.6, coat: { body: hex("#94795b"), back: hex("#806750"), belly: hex("#a8917a"), leg: hex("#967d62"), nose: hex("#2b2523"), face: hex("#413731") }, ear: [0.18, 0.24, 0.06], tail: "tuft", mane: hex("#4b3e35") },
    // sandy all over: its marks come later
    oryx: { k: 0.52, legs: 1.24, slim: 0.76, big: 1.08, short: 0.8, coat: { body: hex("#a78f70"), back: hex("#957d60"), belly: hex("#bda98d"), leg: hex("#a88f72"), nose: hex("#4a3b31") }, ear: [0.18, 0.3, 0.06], tail: "tuft" },
    // tight wool, thick legs, a long tail
    sheep: { k: 0.56, legs: 1.34, slim: 0.74, big: 1.14, short: 0.82, flat: 0.5, ear: [0.2, 0.3, 0.3], tail: "wool", shag: 0.024 },
    "sheep-brown": { k: 0.56, legs: 1.34, slim: 0.74, big: 1.14, short: 0.82, flat: 0.5, ear: [0.2, 0.3, 0.3], tail: "wool", shag: 0.024 },
    goat: { k: 0.54, legs: 1.24, slim: 0.78, big: 1.14, short: 0.78, ear: [0.21, 0.27, 0.22], tail: "stub", melt: 0.2 },
    "goat-tawny": { k: 0.54, legs: 1.24, slim: 0.78, big: 1.14, short: 0.78, ear: [0.21, 0.27, 0.22], tail: "stub", melt: 0.2 },
    gazelle: { k: 0.54, legs: 1.2, slim: 0.78, big: 1.12, short: 0.8, ear: [0.2, 0.24, -0.08], tail: "stub" },
    pronghorn: { k: 0.54, legs: 1.22, slim: 0.78, big: 1.12, short: 0.8, ear: [0.18, 0.26, -0.06], tail: "stub" },
    ibex: { k: 0.52, legs: 1.18, slim: 0.8, big: 1.14, short: 0.76, ear: [0.17, 0.27, 0.02], tail: "stub" },
    "bighorn-ewe": { k: 0.54, legs: 1.2, slim: 0.8, big: 1.12, short: 0.78, ear: [0.15, 0.27, 0.06], tail: "stub", shag: 0.006 },
};
/** The calves of those among the grown that have one here, by their mothers' names (`KIND-calf`). */
export const moreCalves = (grown: Record<string, Build>): Record<string, Build> => Object.fromEntries(Object.entries(CHILDREN).map(([name, o]) => [`${name}-calf`, child(grown[name], o)]));

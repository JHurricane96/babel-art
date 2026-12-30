// The painted land's grazing animals: the steppe's and the savanna's here, those of the woods, the north, the mountains and
// the desert in painted-beasts-far.ts. How they are built and move is in beast-kit.ts.
import { moreCalves } from "./painted-calves-more";
import { WET_BEASTS } from "./painted-beasts-wet";
import { clamp, hex, lerp, mix, rng, smooth, sub, tone, type V3 } from "./mesh";
import { add, build, each, ears, frame, poseAt, soft, tail, throat, type Build, type ClipName, type Posed, type Slice } from "./beast-kit";
import { FAR_BEASTS } from "./painted-beasts-far";
import { GREAT_BEASTS } from "./painted-beasts-great";
import { HORSES } from "./painted-horses";
import { FOLK } from "./painted-folk";
import { WASTE_BEASTS } from "./painted-beasts-waste";
import { FAR_FOLK } from "./painted-folk-far";
import { LAND_FOLK } from "./painted-folk-lands";
import { WELL_FOLK } from "./painted-well";
import { TEAMS } from "./painted-team";
import { CARAVAN } from "./painted-caravan";
import { TAME_BEASTS } from "./painted-tame";
import { CATS } from "./painted-cats";
import { LITTLE_BEASTS } from "./painted-beasts-little";
import { SMALL_BEASTS } from "./painted-beasts-small";
import { WARM_BEASTS } from "./painted-beasts-warm";
import { MORE_BEASTS } from "./painted-beasts-more";
import { calves } from "./painted-calves";
import { YOUNG } from "./painted-young";
import { SWIMMERS } from "./painted-swimmers";
import { SEALING } from "./painted-seals";
import { WADING } from "./painted-waders";
import { PEAFOWL } from "./painted-peafowl";
export { CLIPS, beastBudget, type Clip, type ClipName, type Posed } from "./beast-kit";

// ---- The steppe's: the bison, 1.8 m at the hump, tawny over the shoulder and near black at the head.
const HORN = hex("#3a332f"),
  BI = { coat: hex("#4b4039"), cape: hex("#6f6254"), dark: hex("#2f2a29"), beard: hex("#262221") };
const BISON_NECK: Slice[] = [[-0.2, 0, 0.24, 0.3, 0.32, BI.dark], [0.2, 0, 0.3, 0.3, 0.38, BI.dark], [0.62, 0.01, 0.26, 0.26, 0.33, BI.dark], [1, 0, 0.21, 0.23, 0.26, BI.dark]];
const BISON: Build = {
  coat: BI.coat,
  under: hex("#352d2a"),
  trunk: [
    [-1.12, 1.24, 0.05, 0.07, 0.1],
    [-1.05, 1.22, 0.2, 0.2, 0.26],
    [-0.84, 1.2, 0.3, 0.28, 0.36],
    [-0.5, 1.18, 0.35, 0.33, 0.42],
    [-0.14, 1.14, 0.41, 0.46, 0.46],
    [0.16, 1.13, 0.43, 0.6, 0.5],
    [0.42, 1.13, 0.41, 0.69, 0.53],
    [0.64, 1.12, 0.36, 0.6, 0.52],
    [0.84, 1.08, 0.27, 0.43, 0.42, BI.dark],
    [1, 1.04, 0.13, 0.22, 0.24, BI.dark],
  ],
  shag: (x) => 0.004 + 0.02 * smooth(-0.3, 0, x),
  // the cape: from behind the hump, slanting forward and ragged down its side, to where the mane begins
  mark: (x, up, own) => {
    const edge = -0.16 + 0.3 * smooth(0.6, -0.7, up) + 0.05 * Math.sin(up * 17) + 0.03 * Math.sin(up * 41),
      cape = mix(tone(BI.cape, 1.06), BI.coat, 0.55 * smooth(0.2, -0.7, up));
    return mix(mix(own, cape, smooth(edge - 0.05, edge + 0.05, x)), BI.dark, Math.max(smooth(0.5, 0.78, x + 0.12 * Math.max(0, -up)), 0.85 * smooth(-0.35, -0.8, up) * smooth(-0.1, 0.3, x)));
  },
  hind: { at: [-0.8, 1.08], z: 0.2, len: [0.37, 0.4, 0.31, 0.13], r: [[0.16, 0.27], [0.115, 0.165], [0.056, 0.082], [0.044, 0.054], [0.056, 0.062], [0.07, 0.078]], low: tone(BI.dark, 1.1), hoof: hex("#1f1a18") },
  fore: { at: [0.5, 0.9], z: 0.19, len: [0.27, 0.35, 0.22, 0.12], r: [[0.15, 0.25], [0.115, 0.15], [0.07, 0.078], [0.048, 0.056], [0.058, 0.064], [0.072, 0.08]], low: BI.dark, hoof: hex("#1f1a18") },
  neck: { at: [0.62, 1.14], long: 0.56, lie: -8, r: BISON_NECK },
  head: [
    [-0.16, 0.02, 0.12, 0.16, 0.16, BI.beard],
    [-0.02, 0.04, 0.21, 0.23, 0.22, BI.beard],
    [0.14, 0.03, 0.215, 0.2, 0.21, BI.dark],
    [0.3, 0, 0.165, 0.145, 0.16, BI.dark],
    [0.44, -0.02, 0.125, 0.105, 0.115, mix(BI.dark, BI.coat, 0.4)],
    [0.54, -0.03, 0.115, 0.09, 0.09, hex("#241c1a")],
    [0.58, -0.03, 0.06, 0.05, 0.05, hex("#1d1716")],
  ],
  carry: { walk: [-22, -58], run: [-16, -46], look: [2, -40], graze: -74, stoop: 1.6 },
  walk: { stride: 1.3, lift: 0.12, seconds: 1.6 },
  run: { stride: 3.4, lift: 0.34, seconds: 0.62, rock: 6, rise: 0.06, bow: 5 },
  more(k) {
    for (const s of [1, -1]) {
      // horns: out from the brow and up
      const at = (t: number) => k.H(-0.03 - 0.03 * t, 0.12 + 0.02 * t + 0.25 * t * t, (0.17 + 0.2 * Math.sin(t * 1.9)) * s);
      k.rod([at(0), at(0.3), at(0.6), at(0.85), at(1)], [0.048, 0.043, 0.033, 0.018, 0.005], (i) => tone(HORN, i < 2 ? 1.25 : 0.8));
      // the hair of its fore legs
      each([4, 9, 18][k.detail], (t, i) => {
        const x = 0.42 + 0.2 * ((i * 0.618) % 1);
        k.lock(k.B(x, 0.93 - 0.12 * t, (0.17 + 0.07 * k.R()) * s), [-0.05 + 0.1 * k.R(), -1, 0.08 * s], 0.28 + 0.12 * k.R(), [0.06, 0.05, 0.036][k.detail], soft(tone(BI.dark, 0.95 + 0.2 * k.R()), BI.dark, [0.3, -0.2, s]), 0.08);
      });
    }
    ears(k, -0.06, 0.06, 0.19, 0.15, 0.036, BI.dark, 0.35);
    // the cap between its horns, the beard, and the mane down its throat and chest
    each([4, 9, 20][k.detail], (t) => k.lock(k.H(-0.1 + 0.16 * k.R(), 0.2, 0.3 * (t - 0.5)), k.H(1, 0.35 + 0.5 * k.R(), t - 0.5).map((v, i) => v - k.H(0, 0, 0)[i]) as V3, 0.13 + 0.08 * k.R(), 0.045, tone(BI.beard, 0.9 + 0.5 * k.R()), 0.03));
    each([5, 11, 24][k.detail], (t) => k.lock(k.H(0.05 + 0.24 * k.R(), -0.1, 0.2 * (t - 0.5)), [-0.15, -1, 0.15 * (t - 0.5)], 0.2 + 0.12 * k.R(), [0.06, 0.05, 0.034][k.detail], soft(tone(BI.beard, 0.85 + 0.25 * k.R()), BI.dark, [0.3, -0.5, 1.6 * (t - 0.5)]), 0.2));
    throat(k, BISON_NECK, [-0.1, 0.95], [8, 24, 48][k.detail], 0.34, [0.08, 0.055, 0.036][k.detail], BI.dark, BI.dark, 0.14);
    // the cape's ragged edge, lying close
    each([8, 24, 60][k.detail], (t, i) => {
      const s = i % 2 ? 1 : -1,
        a = lerp(0.55, -0.5, (t + k.R() * 0.05) ** 0.9),
        up = Math.sin(a),
        x = -0.1 + 0.3 * smooth(0.6, -0.7, up) + 0.16 * (k.R() - 0.3);
      k.lock(k.B(x + 0.05, 1.135 + (up > 0 ? 0.47 : 0.45) * up, 0.385 * Math.cos(a) * (1 - 0.16 * Math.max(0, up)) * s), [-1, -0.7 - 0.5 * (1 - up), 0.03 * s], 0.2 + 0.08 * k.R(), [0.07, 0.054, 0.04][k.detail], soft(tone(mix(BI.cape, BI.coat, 0.08 + 0.45 * smooth(0.2, -0.6, up)), 0.98 + 0.1 * k.R()), mix(BI.cape, BI.coat, 0.3), [0, 0.6 * up, Math.cos(a) * s]), 0.02, 0.15);
    });
    tail(k, -1.1, 1.32, 0.55, 0.026, BI.coat, BI.dark, 0.72, 0.17);
  },
};

// ---- The pronghorn, 0.95 m at the shoulder: buff, with white far up its flanks, white bars on its throat, short black horns.
const PG = { coat: hex("#8f7a63"), white: hex("#dcd6c8"), dark: hex("#2d2726") };
const PRONGHORN: Build = {
  coat: PG.coat,
  under: PG.white,
  pale: [-0.12, -0.3],
  round: [[60, 5, -22, -70], [66, 34, 6, -8, -22, -72], [80, 56, 32, 10, -6, -19, -40, -66, -84]],
  trunk: [
    [-0.63, 0.86, 0.03, 0.05, 0.06, PG.white],
    [-0.59, 0.86, 0.105, 0.1, 0.13, PG.white],
    [-0.47, 0.85, 0.15, 0.13, 0.17, mix(PG.coat, PG.white, 0.3)],
    [-0.25, 0.83, 0.158, 0.125, 0.16],
    [-0.02, 0.81, 0.172, 0.135, 0.2],
    [0.2, 0.81, 0.175, 0.15, 0.235],
    [0.36, 0.82, 0.15, 0.15, 0.215],
    [0.48, 0.83, 0.1, 0.11, 0.15],
    [0.55, 0.83, 0.035, 0.05, 0.06],
  ],
  nape: (s, up, own) => mix(own, PG.white, smooth(0.15, -0.15, up) * Math.max(smooth(0.09, 0.05, Math.abs(s - 0.34)), smooth(0.09, 0.05, Math.abs(s - 0.68)))),
  hind: { at: [-0.41, 0.83], z: 0.1, len: [0.24, 0.29, 0.285, 0.11], r: [[0.092, 0.16], [0.062, 0.09], [0.029, 0.044], [0.0205, 0.026], [0.026, 0.031], [0.028, 0.037]], low: mix(PG.coat, PG.white, 0.3), hoof: hex("#262120") },
  fore: { at: [0.33, 0.745], z: 0.088, len: [0.19, 0.27, 0.245, 0.105], r: [[0.075, 0.125], [0.055, 0.074], [0.027, 0.033], [0.02, 0.024], [0.025, 0.029], [0.028, 0.036]], low: mix(PG.coat, PG.white, 0.3), hoof: hex("#262120") },
  neck: { at: [0.36, 0.87], long: 0.5, lie: 30, r: [[-0.16, -0.01, 0.09, 0.09, 0.12], [0.15, 0, 0.095, 0.12, 0.135], [0.45, 0, 0.074, 0.088, 0.1], [0.75, 0, 0.061, 0.07, 0.078], [1, 0, 0.055, 0.062, 0.064]] },
  head: [
    [-0.06, 0.005, 0.036, 0.042, 0.05],
    [0, 0.014, 0.06, 0.066, 0.07],
    [0.08, 0.004, 0.06, 0.062, 0.074, mix(PG.coat, PG.white, 0.2)],
    [0.165, -0.012, 0.043, 0.044, 0.052, mix(PG.coat, PG.dark, 0.5)],
    [0.24, -0.02, 0.034, 0.032, 0.036, PG.dark],
    [0.28, -0.022, 0.028, 0.025, 0.026, PG.dark],
    [0.292, -0.022, 0.012, 0.011, 0.011, PG.dark],
  ],
  carry: { walk: [44, -30], run: [32, -20], look: [64, -18], graze: -66, stoop: 4 },
  walk: { stride: 0.9, lift: 0.09, seconds: 1.05 },
  run: { stride: 3.4, lift: 0.28, seconds: 0.42, rock: 6, rise: 0.09, bow: 12 },
  more(k) {
    for (const s of [1, -1]) {
      const at = (t: number) => k.H(0.035 - 0.02 * t - 0.09 * t ** 3, 0.05 + 0.25 * t - 0.03 * t ** 3, (0.036 + 0.05 * Math.sin(t * 2)) * s);
      k.rod([at(0), at(0.3), at(0.6), at(0.85), at(1)], [0.021, 0.022, 0.018, 0.011, 0.003], PG.dark);
      k.rod([at(0.42), add(at(0.55), sub(k.H(1, 0), k.H(0, 0)), 0.05), add(at(0.72), sub(k.H(1, 0), k.H(0, 0)), 0.07)], [0.016, 0.012, 0.002], PG.dark);
    }
    ears(k, -0.03, 0.045, 0.04, 0.15, 0.026, PG.coat, -0.05);
    // the short dark mane, and a rump of long white hair
    each([4, 9, 18][k.detail], (t) => k.lock(k.N(0.08 + 0.85 * t, lerp(0.1, 0.055, t)), sub(k.N(t - 0.4, 0.3), k.N(t, 0)), 0.075 + 0.03 * k.R(), 0.02, mix(PG.coat, PG.dark, 0.6), 0.02));
    tail(k, -0.61, 0.92, 0.13, 0.018, PG.white, PG.white, 0.2, 0.07);
  },
};

// ---- The savanna's: a gazelle, 0.9 m at the shoulder, fawn over white with a dark band between, and ringed horns.
const GZ = { coat: hex("#a08360"), white: hex("#e4ddce"), band: hex("#2f2725"), horn: hex("#2e2928") };
const GAZELLE: Build = {
  coat: GZ.coat,
  under: GZ.white,
  pale: [-0.42, -0.54],
  round: [[55, 6, -24, -36, -75], [62, 28, 2, -8, -24, -34, -74], [80, 54, 28, 4, -5, -14, -25, -33, -56, -82]],
  trunk: [
    [-0.55, 0.795, 0.025, 0.04, 0.05, GZ.white],
    [-0.52, 0.79, 0.085, 0.085, 0.11, GZ.white],
    [-0.42, 0.78, 0.125, 0.12, 0.15, mix(GZ.coat, GZ.white, 0.15)],
    [-0.22, 0.765, 0.126, 0.112, 0.12],
    [-0.02, 0.75, 0.138, 0.115, 0.165],
    [0.18, 0.745, 0.146, 0.135, 0.212],
    [0.32, 0.75, 0.13, 0.14, 0.205],
    [0.43, 0.76, 0.09, 0.1, 0.14],
    [0.49, 0.765, 0.03, 0.04, 0.06],
  ],
  mark: (x, up, own) => mix(own, GZ.band, smooth(-0.5, -0.43, up) * smooth(-0.07, -0.1, up) * smooth(-0.44, -0.3, x) * smooth(0.4, 0.28, x)),
  hind: { at: [-0.37, 0.76], z: 0.085, len: [0.215, 0.27, 0.26, 0.1], r: [[0.075, 0.135], [0.05, 0.076], [0.024, 0.038], [0.0175, 0.022], [0.022, 0.026], [0.024, 0.032]], low: mix(GZ.coat, GZ.white, 0.3), hoof: hex("#2a2220") },
  fore: { at: [0.3, 0.69], z: 0.075, len: [0.17, 0.25, 0.23, 0.095], r: [[0.06, 0.1], [0.045, 0.06], [0.023, 0.028], [0.017, 0.02], [0.021, 0.025], [0.024, 0.031]], low: mix(GZ.coat, GZ.white, 0.3), hoof: hex("#2a2220") },
  neck: { at: [0.33, 0.79], long: 0.5, lie: 32, r: [[-0.16, -0.01, 0.075, 0.075, 0.1], [0.15, 0, 0.076, 0.1, 0.115], [0.45, 0, 0.056, 0.068, 0.078], [0.75, 0, 0.046, 0.055, 0.058], [1, 0, 0.043, 0.05, 0.05]] },
  head: [
    [-0.05, 0.005, 0.03, 0.035, 0.04],
    [0.0, 0.012, 0.05, 0.055, 0.058],
    [0.07, 0.004, 0.05, 0.053, 0.062],
    [0.145, -0.012, 0.036, 0.036, 0.042, mix(GZ.coat, GZ.white, 0.45)],
    [0.21, -0.018, 0.027, 0.026, 0.028, GZ.white],
    [0.245, -0.02, 0.022, 0.02, 0.02, GZ.band],
    [0.255, -0.02, 0.01, 0.009, 0.009, GZ.band],
  ],
  carry: { walk: [48, -28], run: [38, -20], look: [70, -16], graze: -66, stoop: 4.5 },
  walk: { stride: 0.82, lift: 0.085, seconds: 1 },
  run: { stride: 3.1, lift: 0.28, seconds: 0.4, rock: 6, rise: 0.09, bow: 12 },
  more(k) {
    for (const s of [1, -1]) {
      const at = (t: number) => k.H(0.02 - 0.2 * t + 0.1 * t ** 3, 0.045 + 0.3 * t, (0.024 + 0.075 * Math.sin(t * 2.3)) * s);
      k.rod(Array.from({ length: 7 }, (_, i) => at(i / 6)), [0.0165, 0.016, 0.0145, 0.013, 0.01, 0.007, 0.002], (i) => tone(GZ.horn, i % 2 ? 1.35 : 0.85));
      // the dark line from eye to muzzle
      k.rod([k.H(0.05, 0.012, 0.045 * s), k.H(0.12, -0.004, 0.038 * s), k.H(0.19, -0.014, 0.026 * s)], [0.009, 0.011, 0.006], GZ.band);
    }
    ears(k, -0.03, 0.035, 0.035, 0.15, 0.023, mix(GZ.coat, GZ.white, 0.2), -0.12);
    tail(k, -0.54, 0.84, 0.17, 0.012, GZ.coat, GZ.band, 0.3, 0.07);
  },
};

// ---- The wildebeest, 1.35 m at the shoulder and lower behind: slate, with a black mane and face, a pale beard, dark bars at the shoulder.
const WB = { coat: hex("#665f59"), dark: hex("#2b2727"), face: hex("#262323"), beard: hex("#a39a88") };
const GNU_NECK: Slice[] = [[-0.16, 0, 0.12, 0.13, 0.2], [0.2, 0, 0.122, 0.17, 0.215], [0.5, 0, 0.1, 0.14, 0.165], [0.8, 0, 0.085, 0.11, 0.125], [1, 0, 0.078, 0.1, 0.105]];
const WILDEBEEST: Build = {
  coat: WB.coat,
  under: hex("#4a4441"),
  trunk: [
    [-0.86, 1.02, 0.04, 0.06, 0.08],
    [-0.8, 1.01, 0.14, 0.15, 0.19],
    [-0.64, 1.0, 0.195, 0.19, 0.25],
    [-0.36, 0.99, 0.205, 0.21, 0.28],
    [-0.06, 1.0, 0.225, 0.25, 0.33],
    [0.22, 1.02, 0.23, 0.315, 0.385],
    [0.42, 1.04, 0.2, 0.33, 0.38],
    [0.58, 1.04, 0.14, 0.23, 0.28],
    [0.67, 1.03, 0.05, 0.09, 0.11],
  ],
  mark: (x, up, own) => mix(own, WB.dark, 0.6 * smooth(-0.12, 0.12, x) * smooth(0.1, 0.6, Math.sin(x * 44 + 1.2 * up)) * smooth(-0.75, -0.3, up)),
  nape: (s, up, own) => mix(own, WB.dark, Math.max(0.6 * smooth(0.1, 0.6, Math.sin(s * 23 + 1)) * smooth(-0.6, 0, up), smooth(0.6, 1, s))),
  hind: { at: [-0.6, 0.985], z: 0.13, len: [0.3, 0.35, 0.33, 0.13], r: [[0.115, 0.2], [0.08, 0.12], [0.038, 0.058], [0.028, 0.034], [0.036, 0.042], [0.044, 0.054]], low: tone(WB.coat, 0.72), hoof: hex("#1f1c1b") },
  fore: { at: [0.4, 0.865], z: 0.12, len: [0.24, 0.33, 0.25, 0.12], r: [[0.1, 0.17], [0.075, 0.1], [0.038, 0.044], [0.028, 0.032], [0.036, 0.04], [0.044, 0.052]], low: tone(WB.coat, 0.72), hoof: hex("#1f1c1b") },
  neck: { at: [0.48, 1.13], long: 0.54, lie: 10, r: GNU_NECK },
  head: [
    [-0.08, 0.01, 0.05, 0.07, 0.08, WB.dark],
    [0, 0.02, 0.09, 0.1, 0.105, WB.dark],
    [0.1, 0.01, 0.088, 0.085, 0.1, WB.face],
    [0.24, 0, 0.064, 0.072, 0.074, WB.face],
    [0.36, -0.005, 0.058, 0.06, 0.058, WB.face],
    [0.44, -0.01, 0.06, 0.05, 0.05, tone(WB.face, 0.85)],
    [0.465, -0.01, 0.03, 0.026, 0.026, tone(WB.face, 0.8)],
  ],
  carry: { walk: [6, -56], run: [0, -44], look: [30, -40], graze: -74, stoop: 2.5 },
  walk: { stride: 1.15, lift: 0.11, seconds: 1.35 },
  run: { stride: 3.3, lift: 0.3, seconds: 0.5, rock: 6, rise: 0.08, bow: 7 },
  more(k) {
    for (const s of [1, -1]) {
      // horns: out and down from a heavy boss, then up and in
      const at = (t: number) => k.H(-0.01 - 0.05 * t, 0.105 - 0.08 * Math.sin(t * 3) + 0.17 * t ** 3, (0.02 + 0.33 * Math.sin(t * 2.1)) * s);
      k.rod([0, 0.18, 0.36, 0.54, 0.72, 0.88, 1].map(at), [0.044, 0.041, 0.034, 0.028, 0.02, 0.012, 0.003], (i) => tone(hex("#4a423c"), i < 3 ? 1 : 0.75));
    }
    ears(k, -0.05, 0.03, 0.08, 0.17, 0.028, tone(WB.coat, 0.8), 0.3);
    each([7, 22, 56][k.detail], (t, i) => k.lock(k.N(lerp(-0.12, 1, t), lerp(0.13, 0.085, t), 0.035 * (i % 2 ? 1 : -1)), [-0.3 + 0.3 * k.R(), i % 4 ? -0.5 : 0.4, (i % 2 ? 1 : -1) * 0.55], 0.16 + 0.11 * k.R(), [0.05, 0.034, 0.028][k.detail], tone(WB.dark, 0.85 + 0.25 * k.R()), 0.12, 0.7));
    throat(k, GNU_NECK, [0.1, 0.97], [7, 22, 64][k.detail], 0.29, [0.046, 0.03, 0.019][k.detail], WB.beard, mix(WB.beard, WB.dark, 0.4), 0.14);
    tail(k, -0.85, 1.1, 0.72, 0.022, WB.coat, WB.dark, 0.35, 0.2);
  },
};

// ---- The zebra, 1.3 m at the shoulder: bold bars, upright on the shoulder and leaning over to lie along the haunch.
const ZB = { pale: hex("#aca497"), dark: hex("#2b2624") },
  bars = (phase: number, own: V3, k = 1) => mix(own, ZB.dark, k * smooth(-0.12, 0.22, Math.sin(phase)));
const ZEBRA: Build = {
  coat: ZB.pale,
  under: tone(ZB.pale, 1.06),
  fine: [3, 4, 7],
  trunk: [
    [-0.86, 1.11, 0.04, 0.06, 0.08],
    [-0.8, 1.1, 0.145, 0.16, 0.2],
    [-0.64, 1.09, 0.215, 0.225, 0.27],
    [-0.36, 1.065, 0.215, 0.2, 0.28],
    [-0.06, 1.045, 0.235, 0.21, 0.32],
    [0.22, 1.045, 0.225, 0.25, 0.335],
    [0.42, 1.06, 0.19, 0.27, 0.315],
    [0.56, 1.07, 0.13, 0.19, 0.235],
    [0.64, 1.06, 0.05, 0.08, 0.1],
  ],
  mark: (x, up, own) => bars((x + 0.12 * up * smooth(0, -0.6, x) - 0.2 * up * smooth(-0.2, -0.8, x)) * 35, own, smooth(-1, -0.72, up)),
  nape: (s, _up, own) => bars(s * 20 + 1, own),
  limb: (t, own) => (t < 0.93 ? bars(t * 62 - 1.6, own, 1 - 0.4 * smooth(0.6, 0.9, t)) : own),
  // narrow bars slanting back over the cheek, closing up into the dark nose
  face: (s, up, own) => mix(bars((s - 0.035 * up) * 92, ZB.pale, 0.95), own, smooth(0.24, 0.37, s)),
  hind: { at: [-0.62, 1.03], z: 0.13, len: [0.32, 0.37, 0.31, 0.13], r: [[0.12, 0.215], [0.083, 0.125], [0.041, 0.06], [0.03, 0.036], [0.038, 0.045], [0.046, 0.056]], low: tone(ZB.pale, 0.94), hoof: hex("#262120") },
  fore: { at: [0.4, 0.905], z: 0.12, len: [0.25, 0.35, 0.24, 0.12], r: [[0.1, 0.175], [0.074, 0.105], [0.041, 0.047], [0.03, 0.034], [0.037, 0.043], [0.046, 0.054]], low: tone(ZB.pale, 0.94), hoof: hex("#262120") },
  neck: { at: [0.46, 1.2], long: 0.58, lie: 34, r: [[-0.14, 0, 0.1, 0.12, 0.18], [0.2, 0, 0.108, 0.165, 0.185], [0.5, 0, 0.086, 0.14, 0.145], [0.8, 0, 0.068, 0.112, 0.112], [1, 0, 0.06, 0.1, 0.092]] },
  head: [
    [-0.08, 0, 0.045, 0.07, 0.07],
    [0, 0, 0.077, 0.1, 0.112, mix(ZB.pale, ZB.dark, 0.42)],
    [0.11, 0, 0.088, 0.085, 0.135, mix(ZB.pale, ZB.dark, 0.48)],
    [0.24, 0, 0.068, 0.07, 0.095, mix(ZB.pale, ZB.dark, 0.6)],
    [0.36, 0, 0.054, 0.06, 0.068, mix(ZB.pale, ZB.dark, 0.75)],
    [0.45, 0, 0.055, 0.052, 0.06, ZB.dark],
    [0.49, 0, 0.03, 0.026, 0.03, ZB.dark],
  ],
  carry: { walk: [36, -40], run: [28, -28], look: [54, -34], graze: -72, stoop: 3.5 },
  walk: { stride: 1.2, lift: 0.1, seconds: 1.3 },
  run: { stride: 3.5, lift: 0.32, seconds: 0.5, rock: 5.5, rise: 0.08, bow: 7 },
  more(k) {
    ears(k, -0.03, 0.085, 0.045, 0.16, 0.034, mix(ZB.pale, ZB.dark, 0.35), -0.32);
    // the mane stands up, barred as the neck is
    const n = [8, 18, 44][k.detail];
    each(n, (t) => {
      const s = lerp(0.02, 1.06, t);
      k.lock(k.N(s, lerp(0.12, 0.08, s), 0.012 * (k.R() - 0.5)), sub(k.N(s - 0.16, 0.4), k.N(s, 0)), 0.12 + 0.02 * k.R(), [0.05, 0.034, 0.024][k.detail], bars(s * 20 + 1, tone(ZB.pale, 0.95)), 0.02);
    });
    tail(k, -0.85, 1.24, 0.62, 0.02, tone(ZB.pale, 0.9), ZB.dark, 0.5, 0.2);
  },
};

export interface Beast {
  /** Metres it goes in one round of its walk and its run, and the seconds that takes at its own pace. */
  walk: { stride: number; seconds: number };
  run: { stride: number; seconds: number };
  /** Its nose, its rump, the height of its middle, and where its head begins (m), standing. */
  front: number;
  rear: number;
  middle: number;
  head: number;
  /** The highest point of it, looking up (m). */
  top: number;
  /** Its own triangles, if fewer than `beastBudget`. */
  budget?: number[];
  pose(clip: ClipName, u: number, detail: number): Posed;
}
const GROWN: Record<string, Build> = { bison: BISON, pronghorn: PRONGHORN, gazelle: GAZELLE, wildebeest: WILDEBEEST, zebra: ZEBRA, ...HORSES, ...FAR_BEASTS, ...WASTE_BEASTS, ...GREAT_BEASTS, ...TAME_BEASTS, ...WET_BEASTS, ...CARAVAN, ...YOUNG, ...CATS, ...MORE_BEASTS, ...WARM_BEASTS, ...SMALL_BEASTS, ...LITTLE_BEASTS };
export const STANDING: Record<string, Build> = { ...GROWN, ...calves(GROWN), ...moreCalves(GROWN) };
/** Those that lie down where the others graze. */
const RESTING = ["camel", "camel-pale", "camel-pack", "camel-pack-pale", "camel-pack-dark", "cow", "cow-pied", "sheep", "bison", "wildebeest", "hind", "caribou", "oryx", "muskox", "buffalo", "hyena", "moose-cow", "yak", ...Object.keys(CATS)];
const BUILDS: Record<string, Build> = { ...STANDING, ...Object.fromEntries(RESTING.map((name) => [name + "-lying", { ...STANDING[name], rests: true }])) };
export const BEASTS: Record<string, Beast> = Object.fromEntries(
  Object.entries(BUILDS).map(([name, b]) => {
    const F = frame(b, poseAt(b, "walk", 0)),
      up = frame(b, poseAt(b, "raise", 1)),
      nose = F.H(b.head[b.head.length - 1][0], 0);
    return [name, { walk: b.walk, run: b.run, front: nose[0], rear: b.trunk[0][0], middle: (b.trunk[3][1] + b.trunk[4][1]) / 2, head: F.H(0, 0)[0], top: Math.max(up.H(0, 0.3)[1], ...b.trunk.map((r) => r[1] + r[3])), pose: (clip: ClipName, u: number, detail: number) => build(b, poseAt(b, clip, u), detail) }];
  }),
);
Object.assign(BEASTS, SWIMMERS, WADING, PEAFOWL, FOLK, FAR_FOLK, LAND_FOLK, WELL_FOLK, SEALING, TEAMS);

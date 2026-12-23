// Colours for sprites: how a base colour becomes a material's six shades (1 darkest, 6 lightest).
// Every sprite ramp in Vista comes from here, the colours of places too (a species' leaves, a
// biome's grass, the bedrock under a rock), so this is where the palette's character is set: how far
// shadows turn cool and lights turn warm, how wide the range is.
//
// The ramp follows the direction in force (style.ts): in OKLab, each shade moves in lightness from
// the base, toward the direction's cool hue on the way down and its warm hue on the way up, with
// chroma eased off at both ends so darks don't go muddy and lights don't go neon.
import { hex, rampOf } from "../color";
import { style } from "./style";

const toLin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toSrgb = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
function oklab([r0, g0, b0]: number[]) {
  const r = toLin(r0),
    g = toLin(g0),
    b = toLin(b0),
    l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b),
    m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b),
    s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
function srgb(L: number, a: number, b: number) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3,
    m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3,
    s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map((v) =>
    toSrgb(Math.min(1, Math.max(0, v))),
  );
}

let newRamps = false;
/** Use the direction's ramps (the studio, Vista's ?art); until a direction is approved, Vista's own
 * world keeps the ramp it has always used (color.ts rampOf). */
export const useStyleRamps = (on: boolean) => void (newRamps = on);

export function spriteRamp(base: number[]): number[][] {
  if (!newRamps) return rampOf(base);
  const { ramp: R } = style(),
    [L, a, b] = oklab(base),
    out: number[][] = [];
  for (let k = 0; k < 6; k++) {
    // t from -1 (darkest) to 1 (lightest); the base sits between shades 3 and 4.
    const t = (k - 2.5) / 2.5,
      down = Math.max(0, -t),
      up = Math.max(0, t),
      // Lightness moves faster near the ends (so the middle shades stay close to the base).
      dL = -R.dark * down ** 1.2 + R.light * up ** 1.2 + R.lift,
      ch = t < 0 ? R.chroma[1] + (R.chroma[0] - R.chroma[1]) * down : R.chroma[1] + (R.chroma[2] - R.chroma[1]) * up,
      La = Math.min(0.97, Math.max(0.1, L + dL));
    out.push(srgb(La, a * ch + R.cool[0] * down + R.warm[0] * up, b * ch + R.cool[1] * down + R.warm[1] * up));
  }
  return out;
}
/** A ramp from a colour written as #rrggbb. */
export const rampHex = (c: string) => spriteRamp(hex(c));

let rockTies = false;
/** Use `rockColour` (the studio, Vista's ?art). Off, Vista's rocks keep the colours they have: the
 * rocks in the world were approved in those, and a change to them is the owner's to take. */
export const useRockColour = (on: boolean) => void (rockTies = on);
/** How each kind of stone weathers: the colour its older faces turn toward, and how far. */
const WEATHERS: Record<string, [string, number]> = {
  granite: ["#8a7c70", 0.3], // greyed and iron-stained
  sandstone: ["#8a5a3c", 0.28], // desert varnish: darker and redder
  limestone: ["#9a9c98", 0.34], // fresh it is cream; rain turns it grey
  basalt: ["#6a5648", 0.3], // rusts brown
  shale: ["#7a6c5a", 0.26], // ochre along its partings
};
const mixHex = (a: string, b: string, t: number) => {
  const A = oklab(hex(a)),
    B = oklab(hex(b)),
    c = srgb(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t);
  return "#" + c.map((v) => Math.round(v * 255).toString(16).padStart(2, "0")).join("");
};
/**
 * The two colours a rock is drawn in where it lies (each rock takes one): its bedrock's own colour
 * tied a little toward the earth of its biome, as dust and staining tie a rock to its ground, and
 * that colour weathered as its kind of stone weathers. Lightness is the bedrock's: only the hue
 * leans, so a pale limestone stays pale on dark earth.
 */
export function rockColour(bedrock: { name: string; hex: string; lithology: string }, place: { biome: string; zone: number; grass: string; earth: string; ground: string }): [string, string] | undefined {
  if (!rockTies) return undefined;
  const own = oklab(hex(bedrock.hex)),
    earth = oklab(hex(place.earth)),
    t = 0.16,
    tied = srgb(own[0], own[1] + (earth[1] - own[1]) * t, own[2] + (earth[2] - own[2]) * t),
    fresh = "#" + tied.map((v) => Math.round(v * 255).toString(16).padStart(2, "0")).join(""),
    [to, far] = WEATHERS[bedrock.lithology] ?? WEATHERS.granite;
  return [fresh, mixHex(fresh, to, far)];
}

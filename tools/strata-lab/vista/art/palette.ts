// Colours for sprites: how a base colour becomes a material's six shades (1 darkest, 6 lightest).
// Every sprite ramp in Vista comes from here, the colours of places too (a species' leaves, a
// biome's grass, the bedrock under a rock), so this is where the palette's character is set: how far
// shadows turn cool and lights turn warm, how wide the range is.
//
// For now it is the ramp Vista has always used (color.ts rampOf), so nothing changes until it does.
import { hex, rampOf } from "../color";

export const spriteRamp = (base: number[]): number[][] => rampOf(base);
/** A ramp from a colour written as #rrggbb. */
export const rampHex = (c: string) => spriteRamp(hex(c));

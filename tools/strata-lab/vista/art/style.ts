// The style directions under exploration. Each is one set of choices that every recipe follows:
// how a colour becomes its shades (palette.ts), how light is cut into shades, the outline rule,
// the marks laid on clusters, and the shape language (proportions, how open or full a form is).
//
// One direction is in force at a time. The studio picks it with ART_STYLE=a|b|c in the
// environment; Vista uses DEFAULT (edit it to walk-check another direction in the sprite lab).
import { type Light, norm } from "./kit-light";

export type StyleKey = "a" | "b" | "c";
export interface Style {
  key: StyleKey;
  name: string;
  /** How a base colour becomes six shades (palette.ts). */
  ramp: {
    /** How far the darkest and lightest shades move in lightness (OKLab L). */
    dark: number;
    light: number;
    /** Lift of every shade's lightness. */
    lift: number;
    /** OKLab (a, b) added at the darkest shade (cool) and at the lightest (warm). */
    cool: [number, number];
    warm: [number, number];
    /** Chroma kept at the darkest, the middle and the lightest shades. */
    chroma: [number, number, number];
  };
  light: Light;
  /** Light (0 to about 1.1) to shade: the light at which each of shades 2 to 6 begins. */
  bands: [number, number, number, number, number];
  /** The outline rule: none; ink (a dark line round the form, heavier away from the light). */
  outline: "none" | "ink";
  /** Clusters: lit lip toward the light (+), shadow under the cluster above (-), in shades. */
  lip: number;
  under: number;
  /** A lit rim along the silhouette on the side toward the light (shades added). */
  rim: number;
  /** Shape language: how full or open forms are, how slender, how rounded. */
  shape: { open: number; slender: number; round: number };
}

export const STYLES: Record<StyleKey, Style> = {
  // A. Clustered and soft: no outlines; shadows a little cool, lights a little warm; one light
  // over the whole form broken into clusters, each with a lit lip and a shadow under it; round,
  // sturdy shapes.
  a: {
    key: "a",
    name: "Clustered and soft",
    ramp: { dark: 0.2, light: 0.15, lift: 0, cool: [0.012, -0.05], warm: [-0.006, 0.045], chroma: [0.85, 1.1, 0.85] },
    light: { dir: norm([-0.62, 0.62, 0.48]), ambient: 0.3, direct: 0.8 },
    bands: [0.26, 0.4, 0.55, 0.72, 0.9],
    outline: "none",
    lip: 1,
    under: 1,
    rim: 0,
    shape: { open: 0.25, slender: 1, round: 1 },
  },
  // B. Strong edges: a coloured ink line round each form and under its clusters, heavier on the
  // shadow side; four flat bands with strong contrast; marks as strokes; upright, stylised build.
  b: {
    key: "b",
    name: "Strong edges",
    ramp: { dark: 0.25, light: 0.16, lift: 0, cool: [0.025, -0.07], warm: [-0.004, 0.05], chroma: [1.05, 1.15, 0.8] },
    light: { dir: norm([-0.7, 0.55, 0.45]), ambient: 0.28, direct: 0.85 },
    bands: [0.16, 0.32, 0.56, 0.84, 1.0],
    outline: "ink",
    lip: 1,
    under: 2,
    rim: 0,
    shape: { open: 0.15, slender: 1.15, round: 0.4 },
  },
  // C. Light and airy: bright and low in contrast; shadows tinted toward the sky so they sit in the
  // haze; a lit rim on the side toward the light; fine shapes and loose, open crowns.
  c: {
    key: "c",
    name: "Light and airy",
    ramp: { dark: 0.13, light: 0.13, lift: 0.05, cool: [-0.018, -0.04], warm: [0.002, 0.04], chroma: [0.75, 0.95, 0.7] },
    light: { dir: norm([-0.55, 0.7, 0.45]), ambient: 0.42, direct: 0.7 },
    bands: [0.2, 0.42, 0.58, 0.74, 0.92],
    outline: "none",
    lip: 1,
    under: 0,
    rim: 1,
    shape: { open: 0.5, slender: 0.88, round: 0.8 },
  },
};

const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.ART_STYLE;
/** The direction Vista uses (the studio's ART_STYLE overrides it). */
export const DEFAULT: StyleKey = "a";
let current: Style = STYLES[(env as StyleKey) in STYLES ? (env as StyleKey) : DEFAULT];
export const style = () => current;
export const setStyle = (k: StyleKey) => void (current = STYLES[k]);

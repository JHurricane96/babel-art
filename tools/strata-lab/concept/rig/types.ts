// The concept rig's interface (README.md): models as code, scenes as JSON.

/** A mesh in metres, y up, its foot at the origin, facing +x. `colors` are base colours, rgb 0 to 1
 * per vertex, with no light painted in (the rig lights it). `wind` is 0 to 1 per vertex: how much
 * the wind moves it (0 at a trunk's foot, about 1 at leaf tips). Normals are computed if missing. */
export interface MeshData {
  positions: Float32Array;
  colors: Float32Array;
  indices?: Uint32Array;
  normals?: Float32Array;
  kind?: "solid" | "foliage" | "bark" | "water" | "emissive" | "pool";
  wind?: Float32Array;
}
/** A model: code that makes a mesh (or several, one per material kind) from a seed and params. */
export type Model = (seed: number, params: Record<string, number | string>) => MeshData | MeshData[];

/** One thing placed in a scene. `y` defaults to the ground there; `turn` is degrees about y; `lean`
 * degrees toward x and z; `tint` multiplies its colours. */
export interface Instance {
  model: string;
  x: number;
  z: number;
  y?: number;
  scale?: number;
  turn?: number;
  lean?: [number, number];
  seed?: number;
  params?: Record<string, number | string>;
  tint?: string;
}
/** Things placed by rule round a point: a village's houses, a herd, a flock. */
export interface Group {
  kind: "village" | "herd" | "flock" | "party" | "skystone" | "gap" | "floor";
  x: number;
  z: number;
  n?: number;
  radius?: number;
  y?: number;
  seed?: number;
  /** For a party, which way it walks (degrees). */
  heading?: number;
}
export interface Scene {
  name: string;
  /** The world the land comes from (the Atlas: engine/strata/world2d.ts). */
  world: { seed: number; n?: number };
  camera: { x: number; z: number; up: number; yaw: number; pitch: number; fov: number };
  /** The sun: azimuth (degrees, as camera yaw: 0 toward +z), elevation (degrees). */
  sun: {
    azimuth: number;
    elevation: number;
    color?: string;
    intensity?: number;
    /** How far shadows are cast (m, half the square they cover; default 1300): less is sharper. */
    reach?: number;
    /** Light scattered in the air, in shafts where a canopy breaks it (0, none, by default; 0.01 or
     * so in a wood). */
    shafts?: number;
  };
  /** `light` and `bounce`: how strong the sky's light is, and the colour the ground throws back. */
  sky?: { zenith?: string; horizon?: string; haze?: number; light?: number; bounce?: string };
  /** Trees grown by the land's own rules round the camera (Vista's treeAtCell), out to `far` m,
   * none within `clear` m of the camera. `mixed`: a share of trees in woods made younger (poles and
   * young trees among the grown), for stands of every age. `wild` (0 to 1): woods as they grow when
   * left alone: gaps where trees came down, younger trees in patches, a few dead and standing. `only`: every tree
   * in woods of this one kind. */
  trees?: { near?: number; far?: number; clear?: number; mixed?: number; wild?: number; only?: string };
  /** Tone mapping exposure (default 1.35). */
  exposure?: number;
  instances?: Instance[];
  groups?: Group[];
}

// The interface between the concept models (this folder) and the concept rig (../rig).
//
// A model is code: given a seed and a few parameters it returns one or more meshes. Metres, y up,
// the foot at the origin, facing +x. Colours are the surface's own colour only (sRGB, 0 to 1): no
// light is painted in, the rig lights the scene.

export type MeshKind = "solid" | "foliage" | "bark" | "water" | "emissive" | /** Water that stands: its color is that of its bed and its depth; whoever draws it may lay the sky in it. */ "pool";

export type MeshData = {
  positions: Float32Array; // xyz per vertex, metres
  colors: Float32Array; // rgb per vertex, sRGB 0-1, base colour only
  indices?: Uint32Array; // triangles; without it, every three vertices are one
  normals?: Float32Array; // xyz per vertex; see README: foliage normals are meant to be used
  kind?: MeshKind;
  wind?: Float32Array; // 0-1 per vertex: how far the wind moves it (0 at a trunk's foot, 1 at leaf tips)
  // Extra, optional: how open to the sky the vertex is, 0 (buried in the crown) to 1 (outside).
  // Not light: geometry the rig can use for cheap ambient shading if it has no other.
  open?: Float32Array;
  // Extra, optional: which corner of a spray of leaves the vertex is. 0: not one. Else 4 * id + 1 (left at its foot), 2 (its tip)
  // or 3 (right at its foot), id 0 to 62: a renderer may cut such a triangle into the leaves of a spray near by (README, "Sprays").
  cut?: Uint8Array;
};

export type Params = Record<string, number | string>;
export type Model = (seed: number, params: Params) => MeshData | MeshData[];

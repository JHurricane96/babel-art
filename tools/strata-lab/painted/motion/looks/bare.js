// The bare walk, for the owner (2026-12-26): `node motion/view.mjs OUT.mp4 --js=motion/looks/bare.js --part=0..2 --secs=8 --fps=60 --w=1600 --h=900`.
// 0: one of the three in profile beside somebody moved only by the published measurements; 1: all three from the front and from the side; 2: from standing to walking and back to standing.
const PART = Number(window.PART ?? 0), SZ = 1.31, H = 1.09, T0 = 6, ref = measured(1), LOOK = [["r", 3, "#c4603d", "#a04c30"], ["o", 4, "#c9982f", "#a67c25"], ["b", 5, "#3f7f98", "#316579"]];
const sun = S.children.find((q) => q.isDirectionalLight); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 30 }); sun.shadow.bias = -0.0006; sun.shadow.camera.updateProjectionMatrix(); S.add(sun.target); floor.receiveShadow = true;
S.background = new THREE.Color("#dfe3e2"); S.fog = new THREE.Fog("#dfe3e2", 22, 60); floor.material.color.set("#c9ccc4"); S.remove(grid); const lines = new THREE.GridHelper(200, 200, "#a7aca3", "#b4b9b0"); S.add(lines); floor.position.y = -0.02;
const three = LOOK.map(([own, seed, a, b], i) => { const w = new Body(seed, SZ, () => 0), g = new Going(w, PEOPLE, (s) => [0, s], own), V = H / w.slow; if (PART < 2) g.begin(0, 0, V); else g.begin(0, 0); return { w, g, V, b: new Bare(S, SZ, a, b), last: 0, i }; }), he = new Bare(S, SZ, "#8d959b", "#737c83");
const V = three[0].V, at = (m, t) => { const want = (t) => { const u = t - T0 - [0, 0.45, 0.8][m.i]; return PART < 2 ? V : u < 0.8 || u > 6 ? 0 : V; }; for (; m.last < t; m.last += 1 / 60) m.g.plan(m.last + 0.03, want), m.w.pose(m.last); m.g.plan(t + 0.03, want); return m.w.pose(t); }, he0 = measured(ref.stride / V);
let z0 = null, zs = 0, seen = 0; three.forEach((m) => (m.off = PART < 2 ? at(m, T0).at[2] : 0));
return (t0) => {
  const t = t0 + T0, along = PART < 2 ? V * t0 : 0; let mid = 0;
  three.forEach((m, i) => { if (PART === 0 && i) return m.b.show(at(m, 0.1), 500, 0); const o = at(m, t); if (PART === 2) { mid += o.at[2] / 3; } else { o.at = [o.at[0], o.at[1], o.at[2] - m.off]; } m.b.show(o, PART === 0 ? 0 : PART === 1 ? (i - 1) * 1.5 : (i - 1) * 0.9, PART === 0 ? 0.95 : PART === 2 ? (i - 1) * 1.75 : 0); });
  if (PART === 0) { const r = he0.pose(t0); r.at = [0, r.at[1], r.at[2]]; he.show(r, 0, -1.15); } else he.show(he0.pose(0), 500, 0);
  if (z0 === null) (z0 = mid), (zs = mid); const z = -(PART < 2 ? along : (() => { zs += (mid - zs) * (1 - Math.exp(-(t0 - seen) * 3.2)); seen = t0; return zs; })()) * SZ;
  sun.position.set(4, 9, z - 5); sun.target.position.set(0, 0, z);
  if (PART === 0) look([13, 1.55, z], [0, 1.12, z], 14.5); else if (PART === 1) { const k = Math.min(1, Math.max(0, (t0 - 3.2) / 2.6)), e = k * k * (3 - 2 * k), a = -Math.PI / 2 + 0.12 + e * 1.35, d = 13; look([d * Math.cos(a) * 1, 1.75, z + d * Math.sin(a)], [0, 1.1, z], 18); } else look([13, 1.8, z - 1.5], [0, 1.1, z], 19);
};

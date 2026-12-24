// A question for walk.mjs ask (put by run.mjs, which sets O): on a long unbroken walk, does anything JUMP that ought to glide: the light, the haze, the sky, the camera? And does the camera go into the land?
// The page alone, with nothing to hold it against, and nothing drawn: every number that the shaders are given for light, sky, haze and wind, and where the camera stands and looks, is read off in every frame. A LEAP is a change from one frame
// to the next that is `times` as large as any other within a third of a second on either side, and larger than `least` of what that number has been through (a turn: than 0.1 degrees; the camera: than 2 cm).
// Lightning is sudden on purpose and is not read. What is only reckoned while a picture is drawn is not seen: northern lights, the ring round the sun, falling things, the sea of cloud; nor what is wrong but steady.
// at (km), secs, pace, up; plant: {frame: [what, by how much]} with what = hemi | sun | az | camera, to see that it is not blind; turn: turn the head by so much a second
const o = { at: [10], secs: 120, pace: 6, up: undefined, times: 6, least: 0.004, plant: {}, turn: 0, tell: 14, ...O };
const { light, grids, cam } = P.parts, rest = () => new Promise((f) => setTimeout(f, 0)), dt = 1 / 30, out = [], deg = 180 / Math.PI;
// (by its own holder, for many materials share one; those that say where the origin, a grid or a picture lies are looked at only for whether they change with the origin)
const PLACES = /^(here|eyeAt|gustBox|g[0-9]|k[0-9]|h[0-9]|n[0-9]|layer|woodM|woodP|went|goes|stand|be|floor0|box|gap|deepAt|map.*|.*Matrix|.*matrix|windT|wasT|smear|deform|change|band|bend.*|change.*|boneTexture|figureM|morph.*)$/;
const holders = () => { const m = new Map(); let s = light.sun; while (s.parent) s = s.parent; for (const root of [s, P.parts.sky?.mesh, P.parts.sky].filter((x) => x?.traverse)) root.traverse((x) => { for (const M of [x.material].flat()) for (const [k, u] of Object.entries(M?.uniforms ?? {})) if (u && !m.has(u) && !PLACES.test(k)) m.set(u, k); }); return m; };
const nums = (v) => (typeof v === "number" ? [v] : v?.isColor ? [v.r, v.g, v.b] : v?.isVector2 ? [v.x, v.y] : v?.isVector3 ? [v.x, v.y, v.z] : v?.isVector4 ? [v.x, v.y, v.z, v.w] : undefined);
for (const km of [o.at].flat()) {
  const t0 = performance.now(); await go(km); P.quiet(true); if (o.up !== undefined) P.eye.up = o.up; P.walk(true, o.pace);
  for (let k = 0; k < 90; k++) { P.step(dt); P.pose(dt); if (k % 3 === 0 || P.busy()) await rest(); }
  const H = holders(), rows = new Map(), frames = Math.round(o.secs / dt), put = (n, k, v) => { let r = rows.get(n); if (!r) rows.set(n, (r = new Float64Array(frames).fill(NaN))); r[k] = v; }, when = [], moved = [], seen = {}; let or = { ...P.origin() }, low = [1e9, 0], names = [];
  for (let k = 0; k < frames; k++) {
    P.step(dt); if (o.turn) P.look((o.turn * dt) / deg);
    const plant = o.plant[k]; let undo; P.pose(dt);
    if (plant) { const [w, by] = plant; if (w === "hemi") light.hemi.intensity *= 1 + by; if (w === "sun") light.sun.color.multiplyScalar(1 + by); if (w === "camera") cam.position.y += by; if (w === "az") { cam.rotateY(by / deg); cam.updateMatrixWorld(); } }
    const O1 = P.origin(), w = P.where(), e = cam.matrixWorld.elements, x = cam.position.x + O1.x, z = -cam.position.z + O1.z, y = cam.position.y;
    if (O1.x !== or.x || O1.z !== or.z) moved.push(k), (or = { ...O1 });
    // (rises over the land under it; how near)
    const over = y - grids.height(x, z); if (over < low[0]) low = [over, k, w.day];
    put("camera x", k, x); put("camera height", k, y); put("camera z", k, z); put("camera turned (deg)", k, Math.atan2(-e[8], -e[10]) * deg); put("camera tilted (deg)", k, Math.asin(Math.max(-1, Math.min(1, -e[9]))) * deg); put("camera fov", k, cam.fov);
    put("sun x", k, light.dir.x); put("sun y", k, light.dir.y); put("sun z", k, light.dir.z); put("sun power", k, light.sun.intensity); put("sky's light", k, light.hemi.intensity);
    for (const [n, c] of [["sun's colour", light.sun.color], ["sky's light, colour", light.hemi.color], ["ground's light, colour", light.hemi.groundColor]]) nums(c).forEach((v, i) => put(`${n} ${i}`, k, v));
    for (const [u, n] of H) nums(u.value)?.forEach((v, i) => put(`${n}.${i}`, k, v));
    when.push(w.day); const pl = document.getElementById("place").textContent; if (pl !== names.at(-1)?.[1]) names.push([w.day, pl]);
    if (k % 3 === 0 || P.busy()) await rest();
  }
  const leaps = [];
  for (const [n, r] of rows) {
    let lo = Infinity, hi = -Infinity; for (const v of r) if (v < lo) lo = v; else if (v > hi) hi = v; const span = Math.max(hi - lo, Math.abs(hi) * 0.25), cams = n.startsWith("camera"), ang = /deg/.test(n), d = (k) => { let q = r[k] - r[k - 1]; if (ang && n.includes("turned")) q -= Math.round(q / 360) * 360; return q; };
    // (the change of the change, for what moves evenly; a wrapped or stepped number tells itself by coming again and again)
    for (let k = 2; k < frames - 1; k++) { const a = Math.abs(d(k) - d(k - 1)); const floor = ang ? 0.1 : cams ? 0.02 : span * o.least; if (!(a > floor)) continue; let most = 0; for (let q = Math.max(2, k - 10); q <= Math.min(frames - 1, k + 10); q++) if (Math.abs(q - k) > 1) most = Math.max(most, Math.abs(d(q) - d(q - 1))); if (a > o.times * most && Math.abs(d(k)) >= Math.abs(d(k + 1))) leaps.push([a / (cams ? (ang ? 1 : 0.2) : span), n, k, r[k - 1], r[k]]); }
  }
  leaps.sort((a, b) => b[0] - a[0]); const at1 = new Map(); for (const l of leaps) at1.set(l[2], [...(at1.get(l[2]) ?? []), l]);
  out.push(`${km} km, ${o.pace}x, ${o.secs} s, ${((when.at(-1) - when[0]) / 1000).toFixed(2)} km walked, ${rows.size} numbers read in ${frames} frames, origin moved ${moved.length} times; ${names.map(([a, b]) => `${(a / 1000).toFixed(1)}: ${b}`).join(" | ")}; ${((performance.now() - t0) / 1000).toFixed(0)} s`);
  out.push(`   the camera at least ${low[0].toFixed(2)} m over the land (${(low[2] / 1000).toFixed(3)} km)${low[0] < 1 ? " TOO LOW" : ""}; frames with a leap: ${at1.size}`);
  for (const [k, l] of [...at1].slice(0, o.tell)) out.push(`   ${(k * dt).toFixed(2)} s, frame ${k}, ${(when[k] / 1000).toFixed(3)} km${moved.some((m) => Math.abs(m - k) < 2) ? ", AS THE ORIGIN MOVES" : ""}: ${l.slice(0, 5).map(([, n, , a, b]) => `${n} ${a.toPrecision(5)} -> ${b.toPrecision(5)}`).join("; ")}${l.length > 5 ? `; and ${l.length - 5} more` : ""}`);
  P.quiet(false);
}
return out.join("\n");

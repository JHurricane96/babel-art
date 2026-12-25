// A question for walk.mjs ask (put by run.mjs, which sets O): on a long unbroken walk, does anything JUMP that ought to glide: the light, the haze, the sky, the camera? And does the camera go into the land?
// The page alone, with nothing to hold it against, and nothing drawn: every number that the shaders are given for light, sky, haze and wind, and where the camera stands and looks, is read off in every frame. A LEAP is a change from one frame
// to the next that is `times` as large as any other within a third of a second on either side, and larger than `least` of what that number has been through (a turn: than 0.1 degrees; the camera: than 2 cm).
// (A hundredth is some 2 of the 255 steps of a screen. Where two countries meet the light goes now toward one, now the other: changes of its pace, a thousandth or so a frame, that nobody sees.)
// And does the camera go through a trunk (nearer than `trunk` m to a stem, below its top) or through a wall of something built (its way from frame to frame cuts one of its triangles)? Crowns are not told apart from trunks: only stems count.
// Lightning is sudden on purpose and is not read. What is only reckoned while a picture is drawn is not seen: northern lights, the ring round the sun, falling things, the sea of cloud; nor what is wrong but steady.
// at (km), secs, pace, up; plant: {frame: [what, by how much]} with what = hemi | sun | az | camera, to see that it is not blind; turn: turn the head by so much a second
const o = { at: [10], secs: 120, pace: 6, up: undefined, times: 6, least: 0.01, plant: {}, turn: 0, tell: 14, trunk: 0.5, ...O };
const { light, grids, cam } = P.parts, rest = () => new Promise((f) => setTimeout(f, 0)), dt = 1 / 30, out = [], deg = 180 / Math.PI;
// (by its own holder, for many materials share one; those that say where the origin, a grid or a picture lies are looked at only for whether they change with the origin)
const PLACES = /^(here|eyeAt|gustBox|g[0-9]|k[0-9]|h[0-9]|n[0-9]|layer|woodM|woodP|went|goes|stand|be|floor0|box|gap|deepAt|map.*|.*Matrix|.*matrix|windT|wasT|smear|points|world|deform|change|band|bend.*|change.*|boneTexture|figureM|morph.*)$/;
const holders = () => { const m = new Map(); let s = light.sun; while (s.parent) s = s.parent; for (const root of [s, P.parts.sky?.mesh, P.parts.sky].filter((x) => x?.traverse)) root.traverse((x) => { for (const M of [x.material].flat()) for (const [k, u] of Object.entries(M?.uniforms ?? {})) if (u && !m.has(u) && !PLACES.test(k)) m.set(u, k); }); return m; };
const nums = (v) => (typeof v === "number" ? [v] : v?.isColor ? [v.r, v.g, v.b] : v?.isVector2 ? [v.x, v.y] : v?.isVector3 ? [v.x, v.y, v.z] : v?.isVector4 ? [v.x, v.y, v.z, v.w] : undefined);
const tile = () => 64, cuts = ({ pos: p, idx: t }, a, b) => { const lo = [0, 1, 2].map((i) => Math.min(a[i], b[i])), hi = [0, 1, 2].map((i) => Math.max(a[i], b[i])), d = [0, 1, 2].map((i) => b[i] - a[i]); for (let k = 0; k < t.length; k += 3) { const A = t[k] * 3, B = t[k + 1] * 3, C = t[k + 2] * 3; let off = false; for (let i = 0; i < 3 && !off; i++) off = Math.max(p[A + i], p[B + i], p[C + i]) < lo[i] || Math.min(p[A + i], p[B + i], p[C + i]) > hi[i]; if (off) continue;
  const e = [0, 1, 2].map((i) => p[B + i] - p[A + i]), f = [0, 1, 2].map((i) => p[C + i] - p[A + i]), h = [d[1] * f[2] - d[2] * f[1], d[2] * f[0] - d[0] * f[2], d[0] * f[1] - d[1] * f[0]], q = e[0] * h[0] + e[1] * h[1] + e[2] * h[2]; if (Math.abs(q) < 1e-9) continue; const s = [0, 1, 2].map((i) => a[i] - p[A + i]), u = (s[0] * h[0] + s[1] * h[1] + s[2] * h[2]) / q; if (u < 0 || u > 1) continue; const g = [s[1] * e[2] - s[2] * e[1], s[2] * e[0] - s[0] * e[2], s[0] * e[1] - s[1] * e[0]], v = (d[0] * g[0] + d[1] * g[1] + d[2] * g[2]) / q; if (v < 0 || u + v > 1) continue; const w = (f[0] * g[0] + f[1] * g[1] + f[2] * g[2]) / q; if (w >= 0 && w <= 1) return true; } return false; };
let near1;
for (const km of [o.at].flat()) {
  near1 = 99;
  const t0 = performance.now(); await go(km); P.quiet(true); if (o.up !== undefined) P.eye.up = o.up; P.walk(true, o.pace);
  for (let k = 0; k < 90; k++) { P.step(dt); P.pose(dt); if (k % 3 === 0 || P.busy()) await rest(); }
  const H = holders(), rows = new Map(), frames = Math.round(o.secs / dt), put = (n, k, v) => { let r = rows.get(n); if (!r) rows.set(n, (r = new Float64Array(frames).fill(NaN))); r[k] = v; }, when = [], overs = [], moved = [], seen = {}; let or = { ...P.origin() }, low = [1e9, 0], names = [], stems = new Map(), walls = new Map(), proven = new Map(), last;
  for (let k = 0; k < frames; k++) {
    P.step(dt); if (o.turn) P.look((o.turn * dt) / deg);
    const plant = o.plant[k]; let undo; P.pose(dt);
    if (plant) { const [w, by] = plant; if (w === "hemi") light.hemi.intensity *= 1 + by; if (w === "sun") light.sun.color.multiplyScalar(1 + by); if (w === "camera") cam.position.y += by; if (w === "az") { cam.rotateY(by / deg); cam.updateMatrixWorld(); } }
    const O1 = P.origin(), w = P.where(), e = cam.matrixWorld.elements, x = cam.position.x + O1.x, z = -cam.position.z + O1.z, y = cam.position.y;
    if (O1.x !== or.x || O1.z !== or.z) moved.push(k), (or = { ...O1 });
    // (rises over the land under it; how near)
    const over = y - grids.height(x, z); if (over < low[0]) low = [over, k, w.day]; overs.push([over, y, w.going, cam.rotation && Math.asin(Math.max(-1, Math.min(1, -e[9]))) * deg, w.end - w.along]);
    { const W = P.wood(), T = W.T, i0 = Math.floor(x / tile()), j0 = Math.floor(z / tile()); for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 1; j <= j0 + 1; j++) for (const q of W.tiles.get(i * 4096 + j) ?? []) { const d = Math.hypot(T[q * 6] - x, T[q * 6 + 2] - z), n = `${T[q * 6].toFixed(1)},${T[q * 6 + 2].toFixed(1)}`; near1 = Math.min(near1, y < T[q * 6 + 1] + T[q * 6 + 3] ? d : 99); if (d < o.trunk && y < T[q * 6 + 1] + T[q * 6 + 3] && !stems.has(n)) stems.set(n, [w.day, d, T[q * 6 + 3], T[q * 6 + 4]]); } }
    for (const b of P.works.all) { const s = b.site ?? b, t = s.near; if (!t?.pos || Math.hypot(s.x - x, s.z - z) > s.r + 20) continue; if (!proven.has(s)) proven.set(s, [1, 2, 4, 8].some((h) => cuts(t, [-s.r, h, 0.3], [s.r, h, -0.3]) || cuts(t, [0.3, h, -s.r], [-0.3, h, s.r]))); seen[s.kind] = Math.min(seen[s.kind] ?? 1e9, Math.hypot(s.x - x, s.z - z) - s.r); const p1 = [x - s.x, y - s.y, -(z - s.z)], p0 = last && [last[0] - s.x, last[1] - s.y, -(last[2] - s.z)]; if (p0 && !walls.has(s) && cuts(t, p0, p1)) walls.set(s, w.day); }
    last = [x, y, z];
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
  out.push(`${km} km, ${o.pace}x, ${o.secs} s, ${((when.at(-1) - when[0]) / 1000).toFixed(2)} km walked, ${rows.size} numbers read in ${frames} frames, origin moved ${moved.length} times; ${[...new Set(names.map(([, b]) => b.split(",")[0]))].join(", ")}; ${((performance.now() - t0) / 1000).toFixed(0)} s`);
  out.push(`   the camera at least ${low[0].toFixed(2)} m over the land (${(low[2] / 1000).toFixed(3)} km)${low[0] < 1 ? " TOO LOW" : ""}; frames with a leap: ${at1.size}; nearest stem ${near1.toFixed(1)} m, through ${stems.size}${[...stems.values()].slice(0, 6).map(([a, b, c, d]) => ` [${(a / 1000).toFixed(3)} km, ${b.toFixed(2)} m, kind ${d}, ${c.toFixed(0)} m high]`).join("")}; built things passed: ${Object.entries(seen).map(([a, b]) => `${a} ${b.toFixed(0)} m`).join(", ") || "none"}; (a line right through the middle meets a wall in ${[...proven.values()].filter(Boolean).length} of ${proven.size}); through walls ${walls.size}${[...walls].map(([s, a]) => ` [${s.kind}, ${(a / 1000).toFixed(3)} km]`).join("")}`);
  // (hops: the camera more than `hop` m higher or lower than half a second before)
  const hops = []; for (let k = 15; k < overs.length; k++) { const r = overs[k][1] - overs[k - 15][1]; if (Math.abs(r) > (o.hop ?? 5)) { const h = hops.at(-1); if (h && k - h[1] < 45) { h[1] = k; if (Math.abs(r) > Math.abs(h[2])) h[2] = r; } else hops.push([k, k, r]); } }
  out.push(`   hops, over ${o.hop ?? 5} m up or down within half a second: ${hops.length}${hops.map(([a, , r]) => { const w = rows.get("camera x")[a], v = rows.get("camera z")[a]; return ` [${(when[a] / 1000).toFixed(3)} km, ${r.toFixed(1)} m, x ${w.toFixed(0)}, z ${v.toFixed(0)}]`; }).join("")}`);
  // (jolts, told by their size alone: how much the camera's climb changes from one frame to the next. The rule for leaps above wants one frame that stands out over a third of a second round it, and lost every jolt that lasts
  // some frames or is followed by another: on 1dde7ca, 2026-12-25, it told two of six on two days, and "the one of its kind in 74 km" had been said on the strength of it)
  const jolts = []; let hard = 0; for (let k = 2; k < overs.length; k++) { const y = (i) => overs[i][1], a = y(k) - 2 * y(k - 1) + y(k - 2); if (Math.abs(a) > (o.jolt ?? 0.05)) { hard++; const h = jolts.at(-1); if (h && k - h[1] < 30) { h[1] = k; if (Math.abs(a) > Math.abs(h[2])) (h[2] = a), (h[3] = k); } else jolts.push([k, k, a, k]); } }
  out.push(`   JOLTS, the climb changed by more than ${100 * (o.jolt ?? 0.05)} cm from one frame to the next: ${jolts.length} places, ${hard} frames${jolts.map(([, , a, k]) => ` [${(when[k] / 1000).toFixed(3)} km, ${(100 * a).toFixed(0)} cm, ${overs[k][0].toFixed(1)} m over the land]`).join("")}`);
  // (how it came to be so low: every third of a second round it: over the land / height / speed m/s / looking up by / way left)
  if (low[0] < 2.5) out.push(`   round its lowest: ${Array.from({ length: 15 }, (_, i) => low[1] + (i - 9) * 10).filter((k) => overs[k]).map((k) => `${((k - low[1]) * dt).toFixed(1)} s: ${overs[k][0].toFixed(1)} / ${overs[k][1].toFixed(1)} / ${overs[k][2].toFixed(1)} / ${overs[k][3].toFixed(0)} / ${overs[k][4].toFixed(0)}`).join("; ")}; below 3 m in ${overs.filter((q) => q[0] < 3).length} frames`);
  for (const [k, l] of [...at1].slice(0, o.tell)) out.push(`   ${(k * dt).toFixed(2)} s, frame ${k}, ${(when[k] / 1000).toFixed(3)} km${moved.some((m) => Math.abs(m - k) < 2) ? ", AS THE ORIGIN MOVES" : ""}: ${l.slice(0, 5).map(([, n, , a, b]) => `${n} ${a.toPrecision(5)} -> ${b.toPrecision(5)}`).join("; ")}${l.length > 5 ? `; and ${l.length - 5} more` : ""}`);
  P.quiet(false);
}
return out.join("\n");

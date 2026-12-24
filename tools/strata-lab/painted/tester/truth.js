// A question for walk.mjs ask (put by run.mjs, which sets O). THE test for what pops: it knows no fault by name.
// A: a stretch of the walk, stepped at 30 a second as the page goes (its own choices, its own lateness), a picture kept `hz` times a second. B: the same stretch gone over again, camera by camera and at the same moment, as it
// ought to be: every tree and bush in its finest version, every shadow from a sharp picture (three rings: by our feet the page's own map in its finest place, to 200 m and to 650 m one of 8192 points each), nothing left out behind hills, nothing late. D = A - B is what the page's shortcuts show.
// Then every point of the world that is seen (by B's depth) is followed from picture to picture: where D changes by more than `least` of 255 within 0.1, 0.3, 0.5 or 1 s, something came, went or changed at once. The camera's motion,
// what slides past, the light and the hour are in both, and fall out. Patches that hang together, in place and time, are one pop.
// Left out, and so NOT seen: animals, people, birds, falling leaves (off), wind (stands still), the brushes (the picture they start from is compared), what is further off than 650 m, and grass that both have alike.
// O: at (km), pace, up, pitch, turn (a step), yaw (looking there, in the world) or aside (so far from the way one goes), secs, stand (s before it sets off), lead (s before the first picture), whole (wait till all is made first), hz, further (the page's detail, 1 to 2.6), rings (each: to so far off (m), judged with a map of so many metres to each side; 0: the page's own), plant (a list of faults put in on purpose, below), same (B with none of the truth in it: must find nothing).
const o = { at: 10.8, pace: 6, up: 1.7, pitch: undefined, turn: 0, secs: 4, lead: 0, stand: 1.5, whole: false, hz: 10, further: 2.4, rings: [[45, 0], [200, 320], [650, 900]], map: 8192, least: 11, cells: 5, plant: [], same: false, loud: false, pics: 6, more: 0, real: false, ...O };
const rest = (n = 0) => new Promise((f) => setTimeout(f, n)), dt = 1 / 30, every = Math.round(30 / o.hz), C = 8, log = [], say = (s) => log.push(s), took = {}, mark = (n, t) => { took[n] = Math.round((took[n] ?? 0) + performance.now() - t); tell(n); }, tell = (s) => o.loud && console.error(`truth: ${s}, ${((performance.now() - began) / 1000).toFixed(1)} s`), began = performance.now();
const R = P.renderer, gl = R.getContext(), light = P.parts.light, cam = P.parts.cam, dev = P.parts.dev(), wood = P.wood(), low = P.low();
// (as the day's bar takes one there: nothing is waited for but what the page itself waits for. `go`, which the other looks use, has every shape made and all land laid first, and hid what comes late: both of the owner's films)
let t0 = performance.now(); if (o.whole) await go(o.at); else { const m = o.at * 1000; void P.seek(m); for (let k = 0; k < 60000; k++) { await rest(5); if (P.ready() && P.aim() === undefined && Math.abs(P.where().day - m) < 120) break; } } mark("go", t0);
P.herds.on = false; if (P.sea) P.sea.on = false; const birds = []; for (const v of Object.values(P.life ?? {}).flat(2)) for (const m of [v, v?.mesh, v?.group]) if (m?.isObject3D) birds.push(m), (m.visible = false); wood.leaves.mesh.visible = false; for (const b of P.herds.bands ?? []) b.mesh.visible = false;
P.quiet(true); // (no brushes from here on; the picture before them only when `dev.quiet` is off)
wood.setFine(1); for (const w of [wood, low]) w.roomy(o.further);
const anew = (w) => (w.anew ? w.anew() : ((w.was.x = 1e9), (w.job = undefined)));
const T0 = 40, W = dev.out.width, H = dev.out.height, X = Math.floor(W / C), Y = Math.floor(H / C), V3 = cam.position.constructor, M4 = cam.matrixWorld.constructor;
// ---- a picture, and how far off what it shows is: for each cell of 8 points its middle, its nearest and its farthest
const sh = (t, s) => { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(h)); return h; }, pr = gl.createProgram();
gl.attachShader(pr, sh(gl.VERTEX_SHADER, `#version 300 es\nvoid main(){ vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0); gl_Position = vec4(p, 0.0, 1.0); }`));
gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, `#version 300 es\nprecision highp float; uniform highp sampler2D d; out vec4 o; void main(){ ivec2 c = ivec2(gl_FragCoord.xy) * ${C}; float a = 1.0, b = 0.0; for (int y = 0; y < ${C}; y++) for (int x = 0; x < ${C}; x++) { float v = texelFetch(d, c + ivec2(x, y), 0).r; a = min(a, v); b = max(b, v); } o = vec4(texelFetch(d, c + ${C / 2}, 0).r, a, b, 1.0); }`));
gl.linkProgram(pr); gl.getExtension("EXT_color_buffer_float");
const tex = gl.createTexture(), fb = gl.createFramebuffer(), vao = gl.createVertexArray(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, X, Y); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); R.resetState();
const depth = () => { const t = R.properties.get(dev.main.depthTexture).__webglTexture, z = new Float32Array(X * Y * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, X, Y); for (const s of [gl.DEPTH_TEST, gl.BLEND, gl.SCISSOR_TEST, gl.CULL_FACE, gl.STENCIL_TEST]) gl.disable(s); gl.colorMask(true, true, true, true); gl.useProgram(pr); gl.bindVertexArray(vao);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.bindSampler(0, null); gl.uniform1i(gl.getUniformLocation(pr, "d"), 0); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readPixels(0, 0, X, Y, gl.RGBA, gl.FLOAT, z); R.resetState(); return z; };
const px = new Uint8Array(W * H * 4), cv = (w, h) => { const q = document.createElement("canvas"); q.width = w; q.height = h; return q; }, full = cv(W, H), fg = full.getContext("2d");
const grab = async () => { R.readRenderTargetPixels(dev.out, 0, 0, W, H, px); const low3 = new Float32Array(X * Y * 3);
  for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) { let r = 0, g = 0, b = 0; for (let j = 0; j < C; j++) for (let i = 0, k = ((y * C + j) * W + x * C) * 4; i < C; i++, k += 4) (r += px[k]), (g += px[k + 1]), (b += px[k + 2]); const n = (y * X + x) * 3, s = C * C; (low3[n] = r / s), (low3[n + 1] = g / s), (low3[n + 2] = b / s); }
  const im = fg.createImageData(W, H); for (let y = 0; y < H; y++) im.data.set(px.subarray(y * W * 4, (y + 1) * W * 4), (H - 1 - y) * W * 4); fg.putImageData(im, 0, 0); return { c: low3, jpg: new Blob([Uint8Array.from(atob(full.toDataURL("image/jpeg", 0.85).split(",")[1]), (c) => c.charCodeAt(0))]) }; };
const still = (d) => P.set({ time: T0 - d }); // (each picture is of one and the same moment: wind, water and clouds stand)
// ---- faults put in on purpose, each at its own second of the stretch: what a page might do wrong, not how this looks for it
const PLANTS = {
  hide: (on) => (low.group.visible = !on), // everything low is gone
  trees: (on) => (wood.group.visible = !on),
  shadow: (on) => (light.sun.castShadow = !on), // no sharp shadows
  far: (on) => (light.noWood = on), // no far ones
  coarse: (on) => { wood.roomy(on ? 0.35 : o.further); }, // plain versions too near by
  land: (on) => (P.parts.land.group ?? P.parts.land.mesh ?? {}).position?.setY(on ? 0.4 : 0), // the ground a little up
  grass: (on) => (P.parts.grass.group.visible = !on),
  reach: (on) => P.sharp?.(on ? 25 : 80),
};
const planted = o.plant.map((p) => ({ secs: 0.6, ...p })), act = (p, on) => (p.do ? Function("P", "on", "keep", p.do)(P, on, (p.keep ??= {})) : PLANTS[p.what](on)); // (`do`: code of somebody else's, told P, on or off, and an object of its own to keep things in; `blind`: nothing is said of it)
// ---- A: as the page goes
P.eye.up = o.up; const setOff = Math.round((o.stand - o.lead) * 30), poses = [], A = [], turned = () => { if (o.yaw !== undefined) P.eye.yaw = o.yaw; if (o.aside) P.eye.yaw += o.aside; if (o.pitch !== undefined) P.eye.pitch = o.pitch; if (o.turn) P.eye.yaw += o.turn * (poses.turn = (poses.turn ?? 0) + 1); }, N = Math.round(o.secs * 30), lead = Math.round(o.lead * 30);
t0 = performance.now(); let clock = performance.now();
for (let k = -lead; k <= N; k++) {
  if (k === Math.max(-lead, setOff)) P.walk(true, o.pace); // (stood for so long, then set off)
  P.step(dt); turned(); still(dt); const on = k >= 0 && k % every === 0; for (const p of planted) { const now = k / 30 >= p.at && k / 30 < p.at + p.secs; if (now !== !!p.on) act(p, (p.on = now)); }
  for (const m of birds) m.visible = false; dev.quiet = !on; P.draw(dt);
  if (on) { const w = P.where(), g = P.origin(); poses.push({ t: k / 30, x: w.x, z: w.z, day: w.day, yaw: P.eye.yaw, pitch: P.eye.pitch, up: P.eye.up, y: cam.position.y, dir: light.dir.clone() }); A.push(await grab()); tell(`A ${A.length}`); }
  clock += 1000 * dt; await rest(o.real ? Math.max(0, clock - performance.now()) : 0); if (clock < performance.now() - 100) clock = performance.now();
}
for (const p of planted) if (p.on) act(p, false);
P.walk(false, o.pace); mark("A", t0); const name = document.getElementById("place").textContent;
// ---- B: the same, as it ought to be
t0 = performance.now(); const keep = [...low.reach], deep = light.sun.shadow.camera, sh0 = { z: [deep.near, deep.far], near: light.near, map: light.sun.shadow.mapSize.x, ahead: light.ahead, fine: light.fine };
if (!o.same) { P.horizon.on = false; for (const w of [wood, low]) w.allCast = true; low.reach[2] = Math.max(low.reach[2], 512); wood.roomy(Math.max(3.6, o.further)); low.roomy(Math.max(8, o.further));
  light.noWood = true; /* (what lies beyond `near` is not judged) */ }
const B = [], set = (p) => { const g = P.origin(); P.eye.x = p.x - g.x; P.eye.z = p.z - g.z; P.eye.yaw = p.yaw; P.eye.pitch = p.pitch; P.eye.up = p.up; cam.position.y = p.y; P.say(p.day); light.dir.copy(p.dir); }, idle = () => !wood.job && !low.job && (!o.same || (!light.drawing && !light.job));
// (the shapes that the finer choice asks for are made first)
for (let k = 0; k < 4000; k++) { set(poses[k % 2 ? poses.length - 1 : 0]); if (k % 20 === 0) for (const w of [wood, low]) anew(w); P.step(0); const w = P.waits(); if (k > 60 && !w.queue && !w.busy && !w.arrived && !w.chores) break; await rest(w.busy ? 5 : 0); } mark("shapes", t0); t0 = performance.now();
const rings = o.same ? [[650, 0]] : o.rings, IMG = rings.map(() => []); /* (one after another over all the pictures; how far off things are is told by the first) */
const map = (near) => { const m = light.sun.shadow, own = !near; m.mapSize.set(own ? sh0.map : o.map, own ? sh0.map : o.map); m.map?.dispose(); m.map = null; light.fine = own ? sh0.fine : o.map; light.ahead = own ? sh0.ahead : 0.6; [deep.near, deep.far] = own ? sh0.z : [sh0.z[0] - 1200, sh0.z[1] + 1200]; if (P.sharp) P.sharp(near || sh0.near); else { light.reach?.(near || sh0.near); deep.updateProjectionMatrix(); } };
// (what is built throws its shadow however far off it stands itself: a floating rock's lies a hundred metres and more from it, and the page had dropped it by how far off the rock was)
const built = o.same ? [] : (P.works.all ?? []).flatMap((q) => [q.near, q.far, ...(q.turns ?? [])]).filter(Boolean), were = built.map((m) => [m.castShadow, m.frustumCulled]);
for (const m of built) (m.castShadow = true), (m.frustumCulled = false);
for (const [r, [, near]] of rings.entries()) { if (!o.same) map(near);
for (const p of poses) { set(p); for (const w of [wood, low]) anew(w); dev.quiet = true; let k = 0; do { still(2); cam.position.y = p.y; P.draw(2); light.dir.copy(p.dir); } while (++k < 150 && !(k > 2 && idle())); /* (with time going on: what fades in would never be there) */ dev.quiet = false; cam.position.y = p.y; still(0); P.draw(0);
  const g = P.origin(), im = await grab(); IMG[r].push(im); if (r) { await rest(); continue; } const z = depth(); B.push({ ...im, z, vp: new M4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), iv: new M4().multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse), eye: cam.position.clone(), gx: g.x, gz: g.z }); tell(`B ${B.length}, ${k} times`); await rest(); } }
mark("B", t0);
// (as it was, for the next stretch)
if (!o.same) { P.horizon.on = true; for (const w of [wood, low]) w.allCast = false; low.reach[2] = keep[2]; light.noWood = false; map(0); built.forEach((m, i) => ([m.castShadow, m.frustumCulled] = were[i])); } P.say();
// ---- D, followed from picture to picture
t0 = performance.now(); const n = poses.length, Ds = IMG.map((l) => A.map((a, i) => a.c.map((v, k) => v - l[i].c[k]))), D = Ds[Math.min(1, Ds.length - 1)], ring = (m) => { const k = rings.findIndex(([to]) => m <= to); return k < 0 ? rings.length - 1 : k; }, e = cam.projectionMatrix.elements, dist = (d) => e[14] / (2 * d - 1 + e[10]), v = new V3();
const pts = B.map((b) => { const p = new Float32Array(X * Y * 4); for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) { const i = y * X + x, d = b.z[i * 4]; if (d >= 1) { p[i * 4 + 3] = 1e9; continue; } v.set(((x + 0.5) / X) * 2 - 1, ((y + 0.5) / Y) * 2 - 1, d * 2 - 1).applyMatrix4(b.iv); p[i * 4] = v.x + b.gx; p[i * 4 + 1] = v.y; p[i * 4 + 2] = v.z - b.gz; p[i * 4 + 3] = dist(d); } return p; });
const spans = [0.1, 0.3, 0.5, 1].map((s) => Math.max(1, Math.round(s * o.hz))).filter((s, i, a) => a.indexOf(s) === i), hot = Array.from({ length: n }, () => new Map()); let judged = 0;
for (let j = 1; j < n; j++) for (let y = 1; y < Y - 1; y++) for (let x = 1; x < X - 1; x++) {
  const c = y * X + x, q = pts[j], far = q[c * 4 + 3]; if (far > rings.at(-1)[0]) continue; judged++;
  const E = Ds[ring(far)]; for (const s of spans) { const i = j - s; if (i < 0) break; const b = B[i]; v.set(q[c * 4] - b.gx, q[c * 4 + 1], q[c * 4 + 2] + b.gz); const m = b.vp.elements, w = m[3] * v.x + m[7] * v.y + m[11] * v.z + m[15]; if (w < 0.5) break; v.applyMatrix4(b.vp);
    const u = ((v.x + 1) / 2) * X - 0.5, r = ((v.y + 1) / 2) * Y - 0.5; if (u < 1 || r < 1 || u > X - 3 || r > Y - 3) break; const ci = Math.round(r) * X + Math.round(u); if (dist(b.z[ci * 4 + 1]) > w * 1.05 || dist(Math.min(b.z[ci * 4 + 2], 0.999999)) < w * 0.95) continue; // (hidden then)
    // (the least change to any of the four cells round it: half a cell's slip of a strong edge is not a change)
    let least = 1e9, sign = 0; for (let k = 0; k < 9; k++) { const a = (Math.round(r) + ((k / 3) | 0) - 1) * X + Math.round(u) + (k % 3) - 1; let d = 0, l = 0; for (let h = 0; h < 3; h++) { const f = E[j][c * 3 + h] - E[i][a * 3 + h]; d += f * f * [0.3, 0.6, 0.1][h]; l += f * [0.3, 0.6, 0.1][h]; } d = Math.sqrt(d); if (d < least) (least = d), (sign = l); }
    if (least > o.least) { const h = hot[j].get(c); if (!h || least > h[0]) hot[j].set(c, [least, s, sign]); } } }
// ---- what hangs together in place and time is one pop
const pops = []; for (let j = 0; j < n; j++) for (const c0 of [...hot[j].keys()]) { if (!hot[j].has(c0)) continue; const got = [], st = [[j, c0, hot[j].get(c0)]]; hot[j].delete(c0);
  while (st.length) { const a = st.pop(); got.push(a); const [f, c] = a, x = c % X, y = (c / X) | 0; for (let g = Math.max(0, f - 1); g <= Math.min(n - 1, f + 1); g++) for (let q = -2; q < 3; q++) for (let p = -2; p < 3; p++) { const k = (y + q) * X + x + p; if (x + p >= 0 && x + p < X && hot[g].has(k)) st.push([g, k, hot[g].get(k)]), hot[g].delete(k); } }
  const per = new Map(); for (const g of got) per.set(g[0], [...(per.get(g[0]) ?? []), g]); const [f, most] = [...per].sort((a, b) => b[1].reduce((s, g) => s + g[2][0], 0) - a[1].reduce((s, g) => s + g[2][0], 0))[0]; if (most.length < o.cells) continue;
  const xs = most.map((g) => g[1] % X), ys = most.map((g) => (g[1] / X) | 0), mid = most[most.length >> 1][1]; pops.push({ f, from: Math.min(...per.keys()), to: Math.max(...per.keys()), n: most.length, by: most.reduce((s, g) => s + g[2][0], 0) / most.length, s: most[most.length >> 1][2][1], up: most.filter((g) => g[2][2] > 0).length / most.length, x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys), far: pts[f][mid * 4 + 3], at: most }); }
pops.sort((a, b) => b.n * b.by - a.n * a.by); mark("D", t0);
const mean = D.map((d) => d.reduce((s, q) => s + Math.abs(q), 0) / d.length), share = (100 * pops.reduce((s, p) => s + p.at.length, 0)) / Math.max(1, judged);
say(`${o.name ? `[${o.name}] ` : ""}${name}, ${o.at} km, ${o.pace}x, ${o.up} m up${o.pitch !== undefined ? `, looking ${o.pitch}` : ""}, detail ${o.further}${o.same ? ", B with none of the truth" : ""}: ${pops.length} pops in ${o.secs} s, ${((pops.length * 60) / o.secs).toFixed(0)} a minute; ${pops.filter((p) => p.n >= 25).length} of them large; ${share.toFixed(2)}% of what was judged; A and B differ by ${(mean.reduce((s, q) => s + q, 0) / n).toFixed(1)} of 255 (${Math.min(...mean).toFixed(1)} to ${Math.max(...mean).toFixed(1)}); ${n} pictures of ${W}x${H}, ${((100 * judged) / (n * X * Y)).toFixed(0)}% judged; ms: ${JSON.stringify(took)}`);
for (const p of planted) if (!p.blind) say(`   planted: ${p.what} from ${p.at} s for ${p.secs} s`);
if (o.only) { const [t0, t1, d0, d1] = o.only; pops.splice(0, pops.length, ...pops.filter((p) => poses[p.f].t >= t0 && poses[p.f].t <= t1 && p.far >= d0 && p.far <= d1)); } // (`only`: shown and told are those from so many seconds to so many, and from so far to so far)
for (const p of pops.slice(0, 14)) say(`   ${poses[p.f].t.toFixed(2)} s, ${(poses[p.f].day / 1000).toFixed(3)} km: ${p.n} cells by ${p.by.toFixed(0)}, ${(p.up * 100).toFixed(0)}% lighter, within ${(p.s / o.hz).toFixed(1)} s, ${p.far.toFixed(0)} m off, at ${Math.round((100 * (p.x0 + p.x1)) / 2 / X)}% across ${Math.round((100 * (p.y0 + p.y1)) / 2 / Y)}% up; from ${poses[p.from].t.toFixed(1)} to ${poses[p.to].t.toFixed(1)} s`);
// ---- to look at: for each of the worst the whole picture with what changed framed, and close by, about the same point of the world: the page before and after, and what it ought to have been, before and after
const close = (p) => { const i = p.f - p.s, cx = ((p.x0 + p.x1 + 1) / 2) * C, cy = H - ((p.y0 + p.y1 + 1) / 2) * C, side = Math.min(H, Math.max(150, 1.5 * C * Math.max(p.x1 - p.x0 + 1, p.y1 - p.y0 + 1))), m = p.at[p.at.length >> 1][1], q = pts[p.f], b = B[i]; v.set(q[m * 4] - b.gx, q[m * 4 + 1], q[m * 4 + 2] + b.gz).applyMatrix4(b.vp);
  const bx = cx + ((v.x + 1) / 2) * W - ((m % X) + 0.5) * C, by = cy + (1 - (v.y + 1) / 2) * H - (H - (((m / X) | 0) + 0.5) * C); return [[A[i].jpg, bx, by], [A[p.f].jpg, cx, cy], [IMG[ring(p.far)][i].jpg, bx, by], [IMG[ring(p.far)][p.f].jpg, cx, cy]].map(([blob, x, y]) => [blob, Math.max(0, Math.min(W - side, x - side / 2)), Math.max(0, Math.min(H - side, y - side / 2)), side]); };
const text = (g, t, x, y) => { g.font = "14px sans-serif"; g.fillStyle = "rgba(0,0,0,.65)"; g.fillRect(x, y, g.measureText(t).width + 8, 18); g.fillStyle = "#fff"; g.fillText(t, x + 4, y + 13); }, put = async (g, [blob, l, t, side], x, y, z) => { const im = await createImageBitmap(blob); g.drawImage(im, l, t, side, side, x, y, z, z); im.close(); }, told = (p) => `${(poses[p.f].day / 1000).toFixed(3)} km ${poses[p.f].t.toFixed(1)} s: ${p.n} by ${p.by.toFixed(0)}, ${p.far.toFixed(0)} m`, key = o.name ?? "pops";
if (pops.length && o.pics) { const top = pops.slice(0, o.pics), w = 640, h = Math.round((w * H) / W), z = h, s = cv(w + 4 * (z + 4), top.length * (h + 4)), g = s.getContext("2d");
  for (const [r, p] of top.entries()) { const y0 = r * (h + 4), im = await createImageBitmap(A[p.f].jpg); g.drawImage(im, 0, y0, w, h); im.close(); g.strokeStyle = "#f0f"; g.strokeRect((p.x0 * C * w) / W - 4, y0 + ((H - (p.y1 + 1) * C) * w) / W - 4, ((p.x1 - p.x0 + 1) * C * w) / W + 8, ((p.y1 - p.y0 + 1) * C * w) / W + 8); text(g, told(p), 0, y0);
    for (const [k, c] of close(p).entries()) await put(g, c, w + 4 + k * (z + 4), y0, z), text(g, ["page, before", `page, ${(p.s / o.hz).toFixed(1)} s on`, "ought, before", "ought, then"][k], w + 4 + k * (z + 4), y0); }
  window.pictures[key] = s.toDataURL("image/jpeg", 0.8).split(",")[1]; }
// (the next ones, close by only: page before, page then, ought before, ought then; two to a row)
if (pops.length > o.pics && o.more) { const some = pops.slice(o.pics, o.pics + o.more), z = 220, s = cv(8 * z + 12, Math.ceil(some.length / 2) * (z + 4)), g = s.getContext("2d"); for (const [r, p] of some.entries()) { const x0 = (r % 2) * (4 * z + 12), y0 = (r >> 1) * (z + 4); for (const [k, c] of close(p).entries()) await put(g, c, x0 + k * z, y0, z); text(g, `${told(p)}, ${(p.s / o.hz).toFixed(1)} s`, x0, y0); } window.pictures[`${key}-more`] = s.toDataURL("image/jpeg", 0.8).split(",")[1]; }
say(`DATA ${JSON.stringify({ id: o.name, at: o.at, pace: o.pace, up: o.up, pitch: o.pitch, turn: o.turn, further: o.further, secs: o.secs, name, share: +share.toFixed(3), count: pops.length, large: pops.filter((p) => p.n >= 25).length, pops: pops.slice(0, 20).map((p) => [+(poses[p.f].day / 1000).toFixed(3), +poses[p.f].t.toFixed(2), p.n, Math.round(p.by), p.s / o.hz, Math.round(p.far)]) })}`);
return log.join("\n");

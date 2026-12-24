// A question for walk.mjs ask (put by run.mjs, which sets O; without further= in --with): the page moves the distance at which trees change their versions by 1.2% every 0.4 s, up to 2.6 times as far, in its own loop only.
// Standing still, wind and beasts still, that and nothing else is done: does it show? "on":false: the same without it. It says what changes at each step and keeps the worst; and the first and the last picture.
const o = { at: 10.5, steps: 30, per: 3, lead: 2, on: true, turn: 0, ...O };
const c = document.getElementById("view"), rest = () => new Promise((f) => setTimeout(f, 0)), W = c.width, H = c.height, B = 8, X = W >> 3, Y = H >> 3, t = document.createElement("canvas"), g = t.getContext("2d", { willReadFrequently: true }), out = [], worst = []; t.width = W; t.height = H;
await go(o.at); P.herds.on = false; P.herds.clear(); P.wood().leaves.mesh.visible = false;
const gl = P.renderer.getContext(), G = P.governor, get = gl.getParameter.bind(gl); G.ext = { TIME_ELAPSED_EXT: 1, GPU_DISJOINT_EXT: -77 };
gl.getQueryParameter = (q, p) => (p === gl.QUERY_RESULT_AVAILABLE ? true : 8e6); gl.getParameter = (p) => (p === -77 ? false : get(p)); gl.deleteQuery = () => {};
for (let k = 0; k < o.lead * 30; k++) { P.quiet(k % 10 !== 0); P.step(1 / 30); P.draw(1 / 30); P.quiet(false); if (P.busy() || k % 3 === 0) await rest(); }
P.calm(true); const yaw = P.eye.yaw + o.turn, frame = (dt) => { P.step(0); P.eye.yaw = yaw; P.draw(dt); };
for (let k = 0; k < 8; k++) frame(0.13), await rest();
const grab = () => { g.drawImage(c, 0, 0); return g.getImageData(0, 0, W, H).data; }, copy = () => { const q = document.createElement("canvas"); q.width = W; q.height = H; q.getContext("2d").drawImage(c, 0, 0); return q; };
const from = P.room().further, first = copy(), a0 = grab(); let was = a0, wasPic = first;
const hits = (a, b) => { const d = []; for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) { let s = 0; for (let j = 0; j < B; j++) for (let i = 0; i < B; i++) { const k = ((y * B + j) * W + x * B + i) * 4; s += Math.abs(a[k] - b[k]) + Math.abs(a[k + 1] - b[k + 1]) + Math.abs(a[k + 2] - b[k + 2]); } if (s / 192 > 8) d.push([x, y, s / 192]); } return d; };
for (let n = 0; n < o.steps; n++) { if (o.on) (G.asked = {}), G.look(); for (let q = 0; q < o.per; q++) { frame(0.133); await rest(); const now = grab(), pic = copy(), d = hits(was, now); if (d.length) { worst.push([n, q, d.length, Math.round(Math.max(...d.map((v) => v[2]))), wasPic, pic]); worst.sort((p, r) => r[2] - p[2]); worst.length = Math.min(3, worst.length); out.push(`${n}.${q} x${P.room().further.toFixed(2)}: ${d.length} patches`); } was = now; wasPic = pic; } }
const end = copy(), all = hits(a0, was), s = document.createElement("canvas"); s.width = 2 * W + 4; s.height = (H + 4) * (1 + worst.length); const e = s.getContext("2d"); [[first, end], ...worst.map((w) => [w[4], w[5]])].forEach(([p, q], i) => { e.drawImage(p, 0, i * (H + 4)); e.drawImage(q, W + 4, i * (H + 4)); });
window.pictures.governor = s.toDataURL("image/jpeg", 0.85).split(",")[1];
return `${document.getElementById("place").textContent}, ${o.on ? "with" : "WITHOUT"} it: from ${from.toFixed(2)} to ${P.room().further.toFixed(2)} in ${o.steps} steps; ${((100 * all.length) / X / Y).toFixed(1)}% of the picture is another at the end; by step: ${out.join("; ") || "nothing"}`;

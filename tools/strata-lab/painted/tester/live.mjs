// The page as the owner has it: no ?hold, no further=, its own loop, its own choice of detail, from the moment it opens. It is only watched: after each of its frames the canvas is copied small, ten times a second.
// Then every patch of a picture is looked for in the next one, a little to each side (so that the walk itself is taken out), and what cannot be found again came, went or changed at once.
//   node tools/strata-lab/painted/tester/live.mjs --seed=20261224 '--do=[["wait",20],["seek",9500],["wait",8],["walk",1,60]]' --out=x            (real time: only on a real card, so on the render desk:)
//   node tools/render-machine/laptop/pack.mjs JOB.txt tools/strata-lab/painted/tester/live.mjs ...the same words
// Here, in software: --slow=90 makes the page's clock go 90 times as slow, so that its loop sees full speed; its workers are then far too quick, so what comes LATE for want of time does not show here. --cost=8: what the card's
// clock would say of a frame (ms). --do=["high",60,-0.35] after a ["seek",m]: the eye 60 m up, looking down so far, and the walk (30x) judged as seen on the ground (below). --view=1505x769: the window (the laptop's, at 1.5 points to a point).
// --strip=0.45 --stripw=640 --walkonly: the strip closer and larger, of the walk alone.
// Results: OUT-events.jpg (the worst moments, five pictures each: two before, three from it on), OUT-strip.jpg (every so many seconds), and what the page was doing.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { LAUNCH } from "../../vista/harness/lib.mjs";
const HERE = dirname(fileURLToPath(import.meta.url)), args = process.argv.slice(2), opt = (k, d) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d, dir = mkdtempSync(join(tmpdir(), "live-")), seed = opt("seed", "20261224"), slow = Number(opt("slow", 1)),
  [width, height] = opt("view", "1505x769").split("x").map(Number), todo = JSON.parse(opt("do", '[["wait",10],["walk",1,20]]'));
execFileSync("node", [join(HERE, "../build.mjs"), join(dir, "p.html"), "--standalone"]);
const said = execFileSync("node", [join(HERE, "../worlds.mjs"), join(tmpdir(), "painted-worlds"), `--from=${seed}`, "--days=1"], { encoding: "utf8" }), day = readFileSync(join(said.trim().split("\n").pop().replace(/: \d+ days?,.*/, ""), `${seed}.bin`)).toString("base64");
const browser = await createRequire(import.meta.url)("playwright").chromium.launch(LAUNCH), page = await browser.newPage({ viewport: { width, height } });
page.on("pageerror", (e) => console.error("page error:", e.message.slice(0, 400)));
await page.addInitScript((d) => void (window.paintedDay = d), day);
await page.addInitScript(({ slow, cost, every }) => {
  const raf = window.requestAnimationFrame.bind(window), now = performance.now.bind(performance), T = window.TAPE = { on: false, frames: [], every, now };
  if (slow > 1) {
    performance.now = () => now() / slow;
    // (the card's own clock, as the laptop's would say it)
    const P = WebGL2RenderingContext.prototype, was = {}; for (const k of ["getExtension", "getParameter", "createQuery", "beginQuery", "endQuery", "deleteQuery", "getQueryParameter"]) was[k] = P[k];
    P.getExtension = function (n) { return n === "EXT_disjoint_timer_query_webgl2" ? { TIME_ELAPSED_EXT: -71, GPU_DISJOINT_EXT: -72 } : was.getExtension.call(this, n); };
    P.getParameter = function (p) { return p === -72 ? false : was.getParameter.call(this, p); }; P.beginQuery = function (t, q) { if (t !== -71) was.beginQuery.call(this, t, q); }; P.endQuery = function (t) { if (t !== -71) was.endQuery.call(this, t); };
    P.getQueryParameter = function (q, p) { return p === this.QUERY_RESULT_AVAILABLE ? true : cost * 1e6; };
  }
  // (the page's own loop rests when its tab is out of view, and the desk's tab often is: twice a look came back with no pictures. The desk gives frames all the same, so in them the page is told that it is seen. T.unseen: how many.)
  const seen = Object.getOwnPropertyDescriptor(Document.prototype, "hidden").get; let inside = false; Object.defineProperty(document, "hidden", { configurable: true, get: () => !inside && seen.call(document) }); T.unseen = 0; T.count = 0;
  const plain = (g) => (...a) => { const w = inside; inside = false; try { return g(...a); } finally { inside = w; } }, late = window.setTimeout; window.setTimeout = plain((...a) => late.apply(window, a)); // (but the desk's own clocks are told the truth: they go another way then)
  window.requestAnimationFrame = plain((f) => raf((t) => { T.count++; if (seen.call(document)) T.unseen++; inside = true; try { f(slow > 1 ? t / slow : t); T.after?.(); } finally { inside = false; } }));
}, { slow, cost: Number(opt("cost", 8)), every: Number(opt("every", 100)) });
const t0 = Date.now(); await page.goto(`file://${join(dir, "p.html")}?seed=${seed}`);
const wait = (f, a, timeout = 600000) => page.waitForFunction(f, a, { timeout, polling: 100 });
await wait(() => !!(window.painted && document.getElementById("view"))); // (yes or no: a canvas cannot be handed over by the desk's page)
await page.evaluate((WIDE) => {
  const T = window.TAPE, c = document.getElementById("view"), q = document.createElement("canvas"), g = q.getContext("2d"); let last = -1e9, tick = -1;
  T.w = WIDE; T.all = []; T.after = () => {
    const P = painted, t = performance.now(); if (!P.ready() || !T.on || t - last < T.every - 8) return; const n = P.still().ticks; if (n === tick) return; tick = n; last = t;
    const h = Math.round((WIDE * c.height) / c.width) & ~7; if (q.height !== h || q.width !== WIDE) (q.width = WIDE), (q.height = h); g.drawImage(c, 0, 0, WIDE, h);
    const r = P.room?.() ?? {}, w = P.where(), s = P.stats(), O = P.origin(), k = P.parts.cam, a = k.position, gx = Math.sin(P.eye.yaw), gz = Math.cos(P.eye.yaw), f = { t, cam: [a.x + O.x, a.y, a.z - O.z], q: k.quaternion.toArray(), tan: Math.tan((k.fov * Math.PI) / 360), wide: c.width / c.height, ground: P.parts.grids.height(w.x + gx * 90, w.z + gz * 90), h, km: w.day / 1000, yaw: w.yaw, up: w.up, further: r.further ?? 0, cost: r.cost ?? 0, size: `${s.size.w}x${s.size.h}`, trees: s.trees?.join("/"), low: s.low?.join("/"), herds: P.herds.all.length, built: P.works.all.length, land: P.lies?.() ?? "", late: !!P.completing?.(), notes: P.notes.length };
    T.all.push(f); q.toBlob((b) => (f.blob = b), "image/jpeg", 0.8);
  };
  // which point of the ground each cell of 8 points shows, in every picture not yet told (the line of sight followed to the land's own height)
  T.ground = () => { const H = painted.parts.grids, C = 8, X = WIDE / C; for (const f of T.all) { if (!f.q || f.pts) continue; const Y = Math.floor(f.h / C), [x, y, z, w] = f.q; f.pts = []; for (let r = 0; r < Y; r++) for (let c = 0; c < X; c++) {
    const v = [(((c + 0.5) / X) * 2 - 1) * f.tan * f.wide, (1 - ((r + 0.5) / Y) * 2) * f.tan, -1], l = Math.hypot(...v), a = v.map((n) => n / l), tx = 2 * (y * a[2] - z * a[1]), ty = 2 * (z * a[0] - x * a[2]), tz = 2 * (x * a[1] - y * a[0]), d = [a[0] + w * tx + y * tz - z * ty, a[1] + w * ty + z * tx - x * tz, a[2] + w * tz + x * ty - y * tx];
    const over = (k) => f.cam[1] + d[1] * k - H.height(f.cam[0] + d[0] * k, -(f.cam[2] + d[2] * k)); let lo = 2, hi = 0; for (let k = 4; k < 500; k += Math.max(2, k * 0.06)) { if (over(k) < 0) { hi = k; break; } lo = k; } if (!hi) { f.pts.push(null); continue; } for (let i = 0; i < 7; i++) { const m = (lo + hi) / 2; if (over(m) < 0) hi = m; else lo = m; } f.pts.push([f.cam[0] + d[0] * hi, f.cam[1] + d[1] * hi, f.cam[2] + d[2] * hi, hi]); } } };
  T.on = true;
}, Number(opt("wide", 640)));
await wait(() => painted.ready()); console.log("ready", ((Date.now() - t0) / 1000).toFixed(0), "s", await page.evaluate(() => `${painted.info()}; ${JSON.stringify(painted.room?.() ?? "")}; canvas ${document.getElementById("view").width}x${document.getElementById("view").height}, ${document.getElementById("place").textContent}`));
const until = async (s) => { const from = await page.evaluate(() => performance.now()); await wait(([f, s]) => performance.now() - f > s * 1000, [from, s], s * 1000 * slow * 3 + 60000); };
for (const [what, a, b] of todo) {
  await page.evaluate((m) => TAPE.all.push({ mark: m, t: performance.now() }), `${what} ${a ?? ""}${b ? ` ${b} s` : ""}`);
  if (what === "wait") await until(a);
  if (what === "seek") { await page.evaluate((m) => void painted.seek(m), a); await until(0.3); await wait((m) => !!(painted.ready() && document.getElementById("loading").hidden && Math.abs(painted.where().day - m) < 80 && !painted.aim?.()), a, 60000); await until(0.5); /* there, and not only asked for */ }
  // (as the owner looks: up by the E key, the view drawn down by the mouse, which is held)
  if (what === "high") await page.evaluate(([up, pitch]) => { painted.eye.up = up; clearInterval(window.HELD); const c = document.getElementById("view"), e = (n, y) => c.dispatchEvent(new PointerEvent(n, { clientX: 300, clientY: y, pointerId: 1, bubbles: true, isPrimary: true, button: 0, buttons: 1 })); c.setPointerCapture = () => {}; let y = 300; e("pointerdown", y); window.HELD = setInterval(() => { const d = pitch - painted.eye.pitch; if (Math.abs(d) > 0.01) { y += Math.max(-40, Math.min(40, d * 300)); e("pointermove", y); } else e("pointermove", y); }, 60); }, [a, b ?? -0.35]);
  if (what === "walk") { await page.evaluate((p) => painted.walk(true, p), a); await until(b); await page.evaluate((p) => painted.walk(false, p), a); if (todo.some((d) => d[0] === "high")) await page.evaluate(() => TAPE.ground()); /* while that land is still there */ }
}
const HIGH = todo.some((d) => d[0] === "high"), r = await page.evaluate(async ({ most, strip, stripw, from, high, lag }) => {
  if (high) {
    // From high up and fast: points of the ground itself (the land's own height) followed from picture to picture. One counts when it was steady for a fifth of a second, is steady again for a fifth, and between the two, a third of a
    // second apart, became lighter or darker by more than 14 of 255: broad shadows that go or come. (Before this it took all it saw for flat ground, and a rock wall sliding past for 18% of change.) The last line is the first place again with a shadow of ours planted half way, 24 m across: it must be found.
    TAPE.on = false; clearInterval(window.HELD); await new Promise((f) => setTimeout(f, 500));
    const W = TAPE.w, C = 8, X = W / C, out = [], rows = [], tape = TAPE.all, cv = (w, h) => { const q = document.createElement("canvas"); q.width = w; q.height = h; return q; }, small = cv(X, 8), g = small.getContext("2d", { willReadFrequently: true });
    const turn = (q, v, back) => { const [x, y, z, w] = back ? [-q[0], -q[1], -q[2], q[3]] : q, tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]); return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx]; };
    const parts = []; let name = "", walking = false, up = false; for (const f of tape) { if (f.mark) { if (/^seek/.test(f.mark)) (name = f.mark), (up = false); if (/^high/.test(f.mark)) up = true; walking = /^walk/.test(f.mark); if (walking) parts.push({ name, up, f: [] }); } else if (walking && f.blob) parts.at(-1).f.push(f); }
    out.push(`${TAPE.unseen} of ${TAPE.count} frames out of view; ${tape.filter((f) => f.blob).length} pictures kept; ${parts.map((p) => `${p.name}: ${p.f.length}`).join(", ")}`); // (a look that finds nothing to look at must say so)
    const judged = parts.filter((p) => p.up && p.f.length > 8); if (judged[0]) judged.push({ ...judged[0], name: `a planted shadow, ${judged[0].name}`, plant: true });
    for (const p of judged) {
      const F = p.f, Y = Math.floor(F[0].h / C), sums = []; small.height = Y; for (const f of F) { const b = await createImageBitmap(f.blob); g.imageSmoothingQuality = "high"; g.drawImage(b, 0, 0, W, Y * C, 0, 0, X, Y); b.close(); f.low = g.getImageData(0, 0, X, Y).data; }
      const V = (h, p) => { const v = turn(h.q, [p[0] - h.cam[0], p[1] - h.cam[1], p[2] - h.cam[2]], true); if (v[2] > -1) return; const u = ((v[0] / -v[2] / (h.tan * h.wide) + 1) / 2) * X - 0.5, w = ((1 - v[1] / -v[2] / h.tan) / 2) * Y - 0.5; if (u < 1 || w < 1 || u > X - 3 || w > Y - 3) return;
        const o = h.pts[Math.round(w) * X + Math.round(u)]; return o && Math.abs(o[3] / Math.hypot(p[0] - h.cam[0], p[1] - h.cam[1], p[2] - h.cam[2]) - 1) < 0.12 ? [u, w] : undefined; }; // (where a point of the ground is in a picture, if no hill hides it)
      const L = (d, x, y) => { const i = (y * X + x) * 4; return 0.3 * d[i] + 0.6 * d[i + 1] + 0.1 * d[i + 2]; }, at = (h, [u, w]) => { const x = Math.floor(u), y = Math.floor(w), a = u - x, b = w - y; return (L(h.low, x, y) * (1 - a) + L(h.low, x + 1, y) * a) * (1 - b) + (L(h.low, x, y + 1) * (1 - a) + L(h.low, x + 1, y + 1) * a) * b; };
      if (p.plant) { const mid = F[F.length >> 1], c = mid.pts[Math.round(Y * 0.7) * X + (X >> 1)]; if (c) for (const h of F) if (h.t >= mid.t) for (let i = 0; i < h.pts.length; i++) { const o = h.pts[i]; if (o && Math.hypot(o[0] - c[0], o[2] - c[2]) < 12) for (let j = 0; j < 3; j++) h.low[i * 4 + j] *= 0.6; } }
      const near = (t) => F.reduce((b, h, i) => (Math.abs(h.t - t) < Math.abs(F[b].t - t) ? i : b), 0);
      for (let n = 0; n < F.length; n++) {
        const t = F[n].t; if (t - F[0].t < lag / 2 + 200 || F.at(-1).t - t < lag / 2 + 200) continue; const B = [200, 100, 0].map((d) => near(t - lag / 2 - d)), A = [0, 100, 200].map((d) => near(t + lag / 2 + d)), hot = []; let all = 0;
        for (let y = 1; y < Y - 1; y++) for (let x = 1; x < X - 1; x++) {
          const p = F[A[0]].pts[y * X + x]; if (!p || p[3] > 450) continue; const s = []; for (const i of [...B, ...A]) { const v = V(F[i], p); if (!v) break; s.push([at(F[i], v), v]); } if (s.length < 6) continue; const l = s.map((v) => v[0]), span = (a) => Math.max(...a) - Math.min(...a); if (span(l.slice(0, 3)) > 9 || span(l.slice(3)) > 9) continue; all++;
          const d = l[3] - l[2]; if (Math.abs(d) < 14) continue; const [u, w] = s[2][1]; let best = 1e9; for (let b = -1; b <= 2; b++) for (let a = -1; a <= 2; a++) best = Math.min(best, Math.abs(l[3] - L(F[B[2]].low, Math.floor(u) + a, Math.floor(w) + b))); if (best > 10) hot.push([x, y, d]); }
        if (all > 150) sums.push({ m: B[2], n: A[0], hot, all, share: hot.length / all, sum: hot.reduce((s, h) => s + Math.abs(h[2]), 0) / all });
      }
      if (!sums.length) { out.push(`${p.name}: nothing to compare`); continue; }
      const mean = (k) => sums.reduce((s, q) => s + q[k], 0) / sums.length, worst = [...sums].sort((a, b) => b.sum - a.sum)[0]; if (!p.plant) rows.push([p, worst, V]);
      out.push(`${p.name}: ${F.length} pictures in ${((F.at(-1).t - F[0].t) / 1000).toFixed(1)} s, ${F[0].km.toFixed(2)} to ${F.at(-1).km.toFixed(2)} km, eye ${F.at(-1).up.toFixed(0)} m up; points of the ground, steady before and after, that changed within a third of a second: ${(100 * mean("share")).toFixed(2)}% on average, ${(100 * worst.share).toFixed(1)}% at worst (${F[worst.n].km.toFixed(2)} km, ${worst.hot.length} of ${worst.all}; ${worst.hot.filter((h) => h[2] > 0).length} lighter); judged ${((100 * mean("all")) / (X * Y)).toFixed(0)}% of the picture; detail x${(F[0].further ?? 0).toFixed(2)} to x${(F.at(-1).further ?? 0).toFixed(2)}, ${F[0].size}`);
    }
    // for the eye: 0.9, 0.6 and 0.3 s before, each laid on the ground as the last one sees it; the last one; and it again, marked. (What stands up from the ground is torn in the first three: look at the ground.)
    if (rows.length) { const H = rows[0][0].f[0].h, s = cv(5 * W, rows.length * (H + 4)), e = s.getContext("2d"), Y = Math.floor(H / C); e.font = "16px sans-serif"; for (const [r, [p, q, V]] of rows.entries()) { const y0 = r * (H + 4), F = p.f, n = Math.max(q.n, F.findIndex((h) => h.t > F[0].t + 950)), f = F[n], ib = await createImageBitmap(f.blob); e.drawImage(ib, 3 * W, y0); e.drawImage(ib, 4 * W, y0);
        for (const [k, back] of [900, 600, 300].entries()) { const a = F.reduce((b, h) => (Math.abs(h.t - f.t + back) < Math.abs(b.t - f.t + back) ? h : b)), ia = await createImageBitmap(a.blob);
          for (let i = 0; i < f.pts.length; i++) { const v = f.pts[i] && V(a, f.pts[i]); if (v) e.drawImage(ia, Math.max(0, v[0] * C), Math.max(0, v[1] * C), C, C, k * W + (i % X) * C, y0 + Math.floor(i / X) * C, C, C); } e.fillStyle = "#fff"; e.fillText(`${((f.t - a.t) / 1000).toFixed(2)} s before`, k * W + 4, y0 + (k ? 16 : 34)); }
        for (const [x, y, d] of q.hot) (e.strokeStyle = d > 0 ? "#fff" : "#00f"), e.strokeRect(4 * W + x * C + 1, y0 + y * C + 1, C - 2, C - 2);
        e.fillStyle = "#fff"; e.fillText(`${p.name}: ${f.km.toFixed(2)} km, ${(100 * q.share).toFixed(1)}%`, 4, y0 + 16); } window.EVENTS = s.toDataURL("image/jpeg", 0.75).split(",")[1]; }
    return { out, events: window.EVENTS };
  }
  TAPE.on = false; await new Promise((f) => setTimeout(f, 500));
  const F = TAPE.all.filter((f) => f.blob), marks = TAPE.all.filter((f) => f.mark), W = TAPE.w, B = 16, cv = (w, h) => { const q = document.createElement("canvas"); q.width = w; q.height = h; return q; }, out = [], ev = [], load = async (f) => { const b = await createImageBitmap(f.blob), q = cv(W, f.h); q.getContext("2d", { willReadFrequently: true }).drawImage(b, 0, 0); b.close(); return q; };
  const lum = (q) => { const d = q.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, q.width, q.height).data, l = new Float32Array(q.width * q.height * 3); for (let i = 0, k = 0; i < d.length; i += 4) (l[k++] = d[i]), (l[k++] = d[i + 1]), (l[k++] = d[i + 2]); return l; };
  let a, prev = [];
  for (let n = 0; n < F.length; n++) {
    const f = F[n], b = lum(await load(f)), H = f.h, X = W / B, Y = Math.floor(H / B), res = new Float32Array(X * Y);
    if (a && a.length === b.length && f.t - F[n - 1].t < 400 && Math.abs(f.km - F[n - 1].km) < 0.05) {
      // (each patch of the picture before, looked for in this one, up to 6 points to each side; every other point of it)
      for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) {
        let best = 1e9; const px = x * B, py = y * B, at = (dx, dy, cap) => { if (px + dx < 0 || py + dy < 0 || px + dx + B > W || py + dy + B > H) return 1e9; let s = 0; for (let j = 0; j < B; j += 2) { for (let i = 0; i < B; i += 2) { const p = ((py + j) * W + px + i) * 3, q = ((py + dy + j) * W + px + dx + i) * 3; s += Math.abs(a[p] - b[q]) + Math.abs(a[p + 1] - b[q + 1]) + Math.abs(a[p + 2] - b[q + 2]); } if (s > cap) return s; } return s; };
        best = at(0, 0, 1e9); if (best > 192 * 5) for (let r = 1; r <= 6; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (Math.max(Math.abs(dx), Math.abs(dy)) === r) best = Math.min(best, at(dx, dy, best)); res[y * X + x] = best / 192;
      }
      prev.push({ n, res, X, Y });
    }
    a = b; if (n % 20 === 0) await new Promise((r) => setTimeout(r, 0));
  }
  // what is much more than is usual at that place in the frames round about (the middle one of six)
  for (let i = 0; i < prev.length; i++) { const p = prev[i], near = prev.slice(Math.max(0, i - 4), i).concat(prev.slice(i + 1, i + 5)).filter((q) => q.res.length === p.res.length); if (near.length < 3) continue; const hot = []; for (let k = 0; k < p.res.length; k++) { if (p.res[k] < 7) continue; const u = near.map((q) => q.res[k]).sort((x, y) => x - y)[near.length >> 1]; if (p.res[k] > u * 1.8 + 3) hot.push([k % p.X, Math.floor(k / p.X), p.res[k] - u]); } if (hot.length) ev.push({ n: p.n, hot, score: hot.reduce((s, h) => s + h[2], 0) }); }
  const per = {}; for (const e of ev) { const s = Math.floor(F[e.n].t / 5000) * 5; (per[s] ??= [0, 0]); per[s][0]++; per[s][1] += e.score; }
  const top = []; for (const e of [...ev].sort((x, y) => y.score - x.score)) { if (top.every((t) => Math.abs(t.n - e.n) > 4)) top.push(e); if (top.length >= most) break; }
  top.sort((x, y) => x.n - y.n);
  if (top.length) { const w = 400, h = Math.round((w * F[top[0].n].h) / W), s = cv(5 * w, top.length * (h + 4)), g = s.getContext("2d"); g.font = "13px sans-serif"; for (const [r, e] of top.entries()) for (let i = 0; i < 5; i++) { const f = F[e.n - 2 + i]; if (!f) continue; g.drawImage(await load(f), i * w, r * (h + 4), w, h); if (i === 2) { g.strokeStyle = "#f0f"; for (const [x, y] of e.hot) g.strokeRect((x * B * w) / W, r * (h + 4) + (y * B * w) / W, (B * w) / W, (B * w) / W); } g.fillStyle = "rgba(0,0,0,.65)"; g.fillRect(i * w, r * (h + 4), i ? 70 : 250, 17); g.fillStyle = "#fff"; g.fillText(i ? `${(f.t / 1000).toFixed(2)}` : `${(f.t / 1000).toFixed(2)} s, ${f.km.toFixed(2)} km, x${f.further.toFixed(2)}, ${Math.round(e.score)}`, i * w + 4, r * (h + 4) + 13); } window.EVENTS = s.toDataURL("image/jpeg", 0.8).split(",")[1]; }
  { const pick = []; let at = -1e9; const t1 = from ? (marks.find((m) => /^walk/.test(m.mark))?.t ?? 0) - 400 : 0; for (const f of F) if (f.t >= t1 && f.t - at > strip * 1000 - 20) pick.push(f), (at = f.t); const w = stripw, h = Math.round((w * F[0].h) / W), s = cv(5 * w, Math.ceil(pick.length / 5) * (h + 3)), g = s.getContext("2d"); g.font = "13px sans-serif"; for (const [i, f] of pick.entries()) { const x = (i % 5) * w, y = Math.floor(i / 5) * (h + 3); g.drawImage(await load(f), x, y, w, h); g.fillStyle = "rgba(0,0,0,.65)"; g.fillRect(x, y, 150, 17); g.fillStyle = "#fff"; g.fillText(`${(f.t / 1000).toFixed(1)} s ${f.km.toFixed(2)} x${f.further.toFixed(2)}`, x + 4, y + 13); } window.STRIP = s.toDataURL("image/jpeg", 0.75).split(",")[1]; }
  out.push(`${F.length} pictures in ${((F.at(-1).t - F[0].t) / 1000).toFixed(0)} s, ${ev.length} with something that came or changed at once`); out.push(`did: ${marks.map((m) => `${(m.t / 1000).toFixed(1)} s ${m.mark}`).join(", ")}`); out.push(`by five seconds, how many and how much: ${Object.entries(per).map(([s, [n, v]]) => `${s}: ${n}/${Math.round(v)}`).join(", ")}`);
  for (const e of top) { const f = F[e.n], g = F[e.n - 1], d = ["further", "size", "trees", "low", "herds", "built", "land", "late", "notes"].filter((k) => f[k] !== g[k]).map((k) => `${k} ${typeof g[k] === "number" ? +g[k].toFixed(3) : g[k]} > ${typeof f[k] === "number" ? +f[k].toFixed(3) : f[k]}`); out.push(`  ${(f.t / 1000).toFixed(2)} s, ${f.km.toFixed(3)} km: ${e.hot.length} patches, ${Math.round(e.score)}; meanwhile ${d.join("; ") || "nothing told"}`); }
  const u = F.filter((f, i) => i % Math.max(1, Math.floor(F.length / 14)) === 0); out.push(`detail and size on the way: ${u.map((f) => `${(f.t / 1000).toFixed(0)} s x${f.further.toFixed(2)} ${f.cost.toFixed(1)} ms ${f.size}`).join(", ")}`);
  return { out, events: window.EVENTS, strip: window.STRIP };
}, { most: Number(opt("most", 14)), strip: Number(opt("strip", 6)), stripw: Number(opt("stripw", 320)), from: args.includes("--walkonly"), high: HIGH, lag: Number(opt("lag", 330)) });
for (const l of r.out) console.log(l);
if (r.events) writeFileSync(`${opt("out", "live")}-events.jpg`, Buffer.from(r.events, "base64")); if (r.strip) writeFileSync(`${opt("out", "live")}-strip.jpg`, Buffer.from(r.strip, "base64"));
await browser.close(); console.log("in all", ((Date.now() - t0) / 1000).toFixed(0), "s");

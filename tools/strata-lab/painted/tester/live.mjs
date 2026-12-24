// The page as the owner has it: no ?hold, no further=, its own loop, its own choice of detail, from the moment it opens. It is only watched: after each of its frames the canvas is copied small, ten times a second.
// Then every patch of a picture is looked for in the next one, a little to each side (so that the walk itself is taken out), and what cannot be found again came, went or changed at once.
//   node tools/strata-lab/painted/tester/live.mjs --seed=20261224 '--do=[["wait",20],["seek",9500],["wait",8],["walk",1,60]]' --out=x            (real time: only on a real card, so on the render desk:)
//   node tools/render-machine/laptop/pack.mjs JOB.txt tools/strata-lab/painted/tester/live.mjs ...the same words
// Here, in software: --slow=90 makes the page's clock go 90 times as slow, so that its loop sees full speed; its workers are then far too quick, so what comes LATE for want of time does not show here. --cost=8: what the card's
// clock would say of a frame (ms). --view=1505x769: the window (the laptop's, at 1.5 points to a point).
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
  window.requestAnimationFrame = (f) => raf((t) => { f(slow > 1 ? t / slow : t); T.after?.(); });
}, { slow, cost: Number(opt("cost", 8)), every: Number(opt("every", 100)) });
const t0 = Date.now(); await page.goto(`file://${join(dir, "p.html")}?seed=${seed}`);
const wait = (f, a, timeout = 600000) => page.waitForFunction(f, a, { timeout, polling: 100 });
await wait(() => !!(window.painted && document.getElementById("view"))); // (yes or no: a canvas cannot be handed over by the desk's page)
await page.evaluate((WIDE) => {
  const T = window.TAPE, c = document.getElementById("view"), q = document.createElement("canvas"), g = q.getContext("2d"); let last = -1e9, tick = -1;
  T.w = WIDE; T.all = []; T.after = () => {
    const P = painted, t = performance.now(); if (!P.ready() || !T.on || t - last < T.every - 8) return; const n = P.still().ticks; if (n === tick) return; tick = n; last = t;
    const h = Math.round((WIDE * c.height) / c.width) & ~7; if (q.height !== h || q.width !== WIDE) (q.width = WIDE), (q.height = h); g.drawImage(c, 0, 0, WIDE, h);
    const r = P.room(), w = P.where(), s = P.stats(), f = { t, h, km: w.day / 1000, yaw: w.yaw, up: w.up, further: r.further, cost: r.cost, size: `${s.size.w}x${s.size.h}`, trees: s.trees?.join("/"), low: s.low?.join("/"), herds: P.herds.all.length, built: P.works.all.length, land: P.lies(), late: !!P.completing(), notes: P.notes.length };
    T.all.push(f); q.toBlob((b) => (f.blob = b), "image/jpeg", 0.8);
  }; T.on = true;
}, Number(opt("wide", 640)));
await wait(() => painted.ready()); console.log("ready", ((Date.now() - t0) / 1000).toFixed(0), "s", await page.evaluate(() => `${painted.info()}; ${JSON.stringify(painted.room())}; canvas ${document.getElementById("view").width}x${document.getElementById("view").height}, ${document.getElementById("place").textContent}`));
const until = async (s) => { const from = await page.evaluate(() => performance.now()); await wait(([f, s]) => performance.now() - f > s * 1000, [from, s], s * 1000 * slow * 3 + 60000); };
for (const [what, a, b] of todo) {
  await page.evaluate((m) => TAPE.all.push({ mark: m, t: performance.now() }), `${what} ${a ?? ""}${b ? ` ${b} s` : ""}`);
  if (what === "wait") await until(a);
  if (what === "seek") { await page.evaluate((m) => void painted.seek(m), a); await until(0.3); await wait(() => !!(painted.ready() && document.getElementById("loading").hidden)); }
  if (what === "walk") { await page.evaluate((p) => painted.walk(true, p), a); await until(b); await page.evaluate((p) => painted.walk(false, p), a); }
}
const r = await page.evaluate(async ({ most, strip }) => {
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
  { const pick = []; let at = -1e9; for (const f of F) if (f.t - at > strip * 1000) pick.push(f), (at = f.t); const w = 320, h = Math.round((w * F[0].h) / W), s = cv(5 * w, Math.ceil(pick.length / 5) * (h + 3)), g = s.getContext("2d"); g.font = "13px sans-serif"; for (const [i, f] of pick.entries()) { const x = (i % 5) * w, y = Math.floor(i / 5) * (h + 3); g.drawImage(await load(f), x, y, w, h); g.fillStyle = "rgba(0,0,0,.65)"; g.fillRect(x, y, 150, 17); g.fillStyle = "#fff"; g.fillText(`${(f.t / 1000).toFixed(1)} s ${f.km.toFixed(2)} x${f.further.toFixed(2)}`, x + 4, y + 13); } window.STRIP = s.toDataURL("image/jpeg", 0.75).split(",")[1]; }
  out.push(`${F.length} pictures in ${((F.at(-1).t - F[0].t) / 1000).toFixed(0)} s, ${ev.length} with something that came or changed at once`); out.push(`did: ${marks.map((m) => `${(m.t / 1000).toFixed(1)} s ${m.mark}`).join(", ")}`); out.push(`by five seconds, how many and how much: ${Object.entries(per).map(([s, [n, v]]) => `${s}: ${n}/${Math.round(v)}`).join(", ")}`);
  for (const e of top) { const f = F[e.n], g = F[e.n - 1], d = ["further", "size", "trees", "low", "herds", "built", "land", "late", "notes"].filter((k) => f[k] !== g[k]).map((k) => `${k} ${typeof g[k] === "number" ? +g[k].toFixed(3) : g[k]} > ${typeof f[k] === "number" ? +f[k].toFixed(3) : f[k]}`); out.push(`  ${(f.t / 1000).toFixed(2)} s, ${f.km.toFixed(3)} km: ${e.hot.length} patches, ${Math.round(e.score)}; meanwhile ${d.join("; ") || "nothing told"}`); }
  const u = F.filter((f, i) => i % Math.max(1, Math.floor(F.length / 14)) === 0); out.push(`detail and size on the way: ${u.map((f) => `${(f.t / 1000).toFixed(0)} s x${f.further.toFixed(2)} ${f.cost.toFixed(1)} ms ${f.size}`).join(", ")}`);
  return { out, events: window.EVENTS, strip: window.STRIP };
}, { most: Number(opt("most", 14)), strip: Number(opt("strip", 6)) });
for (const l of r.out) console.log(l);
if (r.events) writeFileSync(`${opt("out", "live")}-events.jpg`, Buffer.from(r.events, "base64")); writeFileSync(`${opt("out", "live")}-strip.jpg`, Buffer.from(r.strip, "base64"));
await browser.close(); console.log("in all", ((Date.now() - t0) / 1000).toFixed(0), "s");

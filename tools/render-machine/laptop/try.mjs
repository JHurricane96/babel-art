// The page with a stand-in for claude.ai's database and storage, in a browser here: does it take a job, draw it and hand over what it made?
//   node tools/render-machine/laptop/try.mjs OUTDIR JOB.txt [JOB.txt...] [--w=1400] [--h=900] [--hidden] [--pause] [--timed] [--deaf] [--clear] [--shut]       (JOB: what pack.mjs made)
// --hidden: as if the page were out of view, with timers that go once a second and no animation frames.
// --pause: pause once for 5 s in the middle of the first job, and see that it stands still and then goes on (--timed: as a speed test, that begins again).
// --deaf: the database tells nothing after the beginning, a job is added later, and the first try to fetch its code fails: it is found and drawn all the same.
// --clear: finished jobs marked `clear` go by themselves, with their files, and no others.
// --shut: from the start no file can be read, as after some hours in one tab; two minutes later they can: the job waits, and is drawn then. A job whose file is really gone fails.
// Draws in software, so give it small jobs. The jobs' files, their words and pictures of the page go into OUTDIR.
import { createServer } from "node:http";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { basename, dirname, extname, join } from "node:path";
import { fileURLToPath } from "node:url";
const HERE = dirname(fileURLToPath(import.meta.url)), args = process.argv.slice(2), opt = (k, d) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d, [out, ...files] = args.filter((a) => !a.startsWith("--")),
  blobs = new Map(files.map((f, i) => [`code${i}`, { type: "text/plain", data: readFileSync(f) }])), TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".jpg": "image/jpeg" };
mkdirSync(out, { recursive: true });
const gone = [], began = Date.now();
const claude = `{
  const docs = new Map(${JSON.stringify([...files.map((f, i) => [`jobs/${i}`, { title: `Try ${basename(f, ".txt")}`, code: `code${i}`, minutes: 9, by: "a session", timed: args.includes("--timed"), at: `2026-01-01T00:00:0${i}Z` }]), ["presets/a", { title: "Speed on four screens", note: "The walk at 3840x2160, about 2 minutes", code: "code0", order: 1 }]])}), subs = [];
  const snap = (id, d) => ({ id, exists: !!d, data: () => d, metadata: { fromCache: false } }), list = (c) => ({ docs: [...docs].filter(([p]) => p.startsWith(c + "/")).map(([p, d]) => snap(p.split("/")[1], d)), metadata: { fromCache: false } }), deaf = ${args.includes('--deaf')}, tell = () => deaf || subs.forEach(([c, f]) => setTimeout(() => f(list(c)), 5));
  const doc = (p) => ({ get: async () => snap(p, docs.get(p)), set: async (d) => (docs.set(p, structuredClone(d)), tell()), update: async (d) => { if (!docs.has(p)) throw { code: "invalid_argument" }; docs.set(p, { ...docs.get(p), ...structuredClone(d) }); tell(); }, delete: async () => (docs.delete(p), tell()), acquire: async () => ({ acquired: true }) });
  const db = { doc, collection: (c) => ({ where: (k, _, v) => ({ get: async () => ({ docs: list(c).docs.filter((d) => d.data()[k] === v) }) }), onSnapshot: (f) => (subs.push([c, f]), setTimeout(() => f(list(c)), 50)) }) };
  const assets = { upload: async (b, o) => { const id = await (await fetch("/_up?type=" + encodeURIComponent(o.type), { method: "POST", body: b })).text(); return { id, sizeBytes: b.size, contentType: o.type }; }, delete: async (id) => (await fetch("/_gone?id=" + id), { deleted: true }), list: async () => ({ assets: [], usage: { files: 1, bytes: 950e6, maxFiles: 5000, maxBytes: 1073741824 } }) };
  window.__docs = docs; window.claude = { use: async (n) => ({ db, assets })[n] ?? null };
}`;
const server = createServer(async (q, r) => {
  const p = new URL(q.url, "http://x"), at = p.pathname === "/" ? "/index.html" : p.pathname;
  if (at === "/_up") { const c = []; for await (const x of q) c.push(x); const id = `made${blobs.size}`; blobs.set(id, { type: p.searchParams.get("type"), data: Buffer.concat(c) }); return r.end(id); }
  if (at === "/_gone") { gone.push(p.searchParams.get("id")); return r.end(); }
  if (at.startsWith("/_blob/") && args.includes("--shut") && Date.now() - began < 45000) return r.writeHead(404).end();
  if (at.startsWith("/_blob/")) { const b = blobs.get(at.slice(7)); if (!b) return r.writeHead(404).end(); return r.setHeader("content-type", b.type).end(b.data); }
  try { let d = readFileSync(join(HERE, at)); if (at === "/index.html") d = String(d).replace("<head>", `<head><script>${claude}</script>`); r.setHeader("content-type", TYPES[extname(at)] ?? "text/plain").end(d); } catch { r.writeHead(404).end(); }
});
await new Promise((f) => server.listen(0, "127.0.0.1", f));
const { chromium } = createRequire(import.meta.url)("playwright"), browser = await chromium.launch({ channel: "chromium", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), page = await browser.newPage({ viewport: { width: Number(opt("w", 1400)), height: Number(opt("h", 900)) } });
page.on("pageerror", (e) => console.log("PAGE ERROR", e.message)); page.on("console", (m) => m.type() === "error" && console.log("console:", m.text().slice(0, 300)));
if (args.includes("--hidden")) await page.addInitScript(() => { const s = window.setTimeout; window.setTimeout = (f, ms, ...a) => s(f, Math.max(1000, ms || 0), ...a); window.requestAnimationFrame = () => 0; Object.defineProperty(Document.prototype, "hidden", { get: () => true }); });
await page.goto(`http://127.0.0.1:${server.address().port}/`);
await page.waitForTimeout(600); await page.screenshot({ path: join(out, "1-before.png") });
await page.click("#power");
if (args.includes("--deaf")) {
  await page.waitForTimeout(1000);
  await page.evaluate(() => { const was = window.fetch; let n = 0; window.fetch = (u, o) => (String(u).startsWith("/_blob/code") && !n++ ? Promise.reject(new TypeError("Failed to fetch")) : was(u, o)); __docs.set("jobs/late", { title: "Late", code: "code0", minutes: 5, status: "waiting", at: "2020" }); window.__late = Date.now(); });
}
if (args.includes("--shut")) {
  await page.waitForTimeout(12000);
  console.log("shut:", await page.evaluate(() => JSON.stringify([__docs.get("jobs/0").status, __docs.get("jobs/0").tries, __docs.get("desk/now").shut, document.getElementById("state").textContent])));
  await page.evaluate(() => __docs.set("jobs/lost", { title: "Its file is gone", code: "nowhere", minutes: 5, status: "waiting", at: "2027" }));
}
let shot = 0;
for (const t = Date.now(); Date.now() - t < 9 * 60e3; ) {
  await page.waitForTimeout(1000);
  const s = await page.evaluate(() => [...__docs].filter(([p]) => p.startsWith("jobs/")).map(([, d]) => d));
  if (args.includes("--pause") && !shot && (await page.evaluate(() => Number(/^(\d+) of/.exec(document.getElementById("note").textContent)?.[1] ?? 0))) > 1) {
    const at = () => page.evaluate(() => `${document.getElementById("note").textContent} | ${document.getElementById("state").textContent.slice(0, 60)} | ${document.getElementById("power").textContent}`);
    await page.click("#power"); await page.waitForTimeout(1500); console.log("paused:", await at()); await page.waitForTimeout(5000); console.log("5 s on:", await at()); await page.screenshot({ path: join(out, "2-paused.png") }); await page.click("#power"); await page.waitForTimeout(700); console.log("resumed:", await at());
    shot = 1;
  }
  if (!shot && s.some((d) => d.now > 1)) (shot = 1), await page.screenshot({ path: join(out, "2-drawing.png") });
  if (s.every((d) => ["done", "failed", "stopped"].includes(d.status))) break;
}
if (args.includes("--clear")) {
  await page.evaluate(() => { const j = (x) => ({ status: "done", minutes: 5, at: "2026-01-02", ...x }), r = (id) => [{ id, name: id + ".png", type: "image/png", bytes: 1 }];
    for (const [k, v] of Object.entries({ spent: j({ code: "own1", results: r("res1"), clear: true }), shares: j({ code: "shared", results: r("res2"), clear: true }), keeps: j({ code: "shared", results: r("res3") }), button: j({ code: "code0", results: r("res4"), clear: true }), waits: j({ code: "own5", status: "paused-elsewhere", clear: true }), failed: j({ code: "own6", status: "failed", clear: true }) })) __docs.set("jobs/" + k, v);
    window.claude.use("db").then((db) => db.doc("jobs/keeps").update({})); });
  await page.waitForTimeout(12000);
  console.log("files gone:", gone.sort().join(" "), "| jobs left:", (await page.evaluate(() => [...__docs.keys()].filter((k) => k.startsWith("jobs/")).sort().join(" "))), "|", await page.evaluate(() => document.getElementById("foot").textContent.slice(0, 90)));
}
await page.waitForTimeout(500); await page.screenshot({ path: join(out, "3-after.png"), fullPage: true });
for (const [p, d] of await page.evaluate(() => [...__docs].filter(([p]) => p.startsWith("jobs/")))) {
  console.log(`== ${p} ${d.title}: ${d.status} ${d.error} in ${d.secs} s\n${(d.log ?? "").trim().slice(-1500)}`);
  for (const f of (d.results ?? []).filter((f) => blobs.has(f.id))) writeFileSync(join(out, f.name), blobs.get(f.id).data), console.log(`   ${f.name} ${f.type} ${f.bytes}`);
}
await browser.close(); server.close(); process.exit();

// The page with a stand-in for claude.ai's database and storage, in a browser here: does it take a job, draw it and hand over what it made?
//   node tools/render-machine/laptop/try.mjs OUTDIR JOB.txt [JOB.txt...] [--w=1400] [--h=900] [--hidden] [--pause] [--timed] [--deaf] [--clear] [--shut] [--shared] [--parts] [--full] [--alone]       (JOB: what pack.mjs made)
// --hidden: as if the page were out of view, with timers that go once a second and no animation frames.
// --pause: pause once for 5 s in the middle of the first job, and see that it stands still and then goes on (--timed: as a speed test, that begins again).
// --deaf: the database tells nothing after the beginning, a job is added later, and the first try to fetch its code fails: it is found and drawn all the same.
// --clear: finished jobs marked `clear` go by themselves, with their files, and no others.
// --shut: from the start no file can be read, as after some hours in one tab; two minutes later they can: the job waits, and is drawn then. A job whose file is really gone fails.
// --shared: another tab draws heavily, first before the job and then in the middle of it: it waits, begins, is held, and goes on once the other is gone. (With --timed it is not held, but marked.)
// --parts: the jobs come in parts through the database (pack.mjs made them beside JOB.txt), and once the page is loaded no file can be read any more, its own neither.
// --full: the storage is full till a job marked `clear` has gone, which is there from the beginning: what the job made is kept all the same, and the other goes while it is drawn.
// --alone: a program in parts goes when it has been without a job for long: one whose job never came (9 s here) and, sooner, one whose job was deleted by hand (2.5 s); not one that is used, nor one there is no line about. A job that is marked
//   `clear` while it waits is not drawn, and goes.
// Draws in software, so give it small jobs. The jobs' files, their words and pictures of the page go into OUTDIR.
import { createServer } from "node:http";
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { basename, dirname, extname, join } from "node:path";
import { fileURLToPath } from "node:url";
const HERE = dirname(fileURLToPath(import.meta.url)), args = process.argv.slice(2), opt = (k, d) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d, [out, ...files] = args.filter((a) => !a.startsWith("--")),
  blobs = new Map(files.map((f, i) => [`code${i}`, { type: "text/plain", data: readFileSync(f) }])), TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".jpg": "image/jpeg" };
mkdirSync(out, { recursive: true });
const gone = [], refused = [], began = Date.now();
const parts = args.includes("--parts") ? files.map((f) => readdirSync(`${f}.parts`).filter((n) => /^\d/.test(n)).map((_, i) => JSON.parse(readFileSync(`${f}.parts/${i}.json`)))) : null;
let loaded = false;
const claude = `{
  const docs = new Map(${JSON.stringify([...files.map((f, i) => [`jobs/${i}`, { title: `Try ${basename(f, ".txt")}`, ...(parts ? { parts: parts[i].length, packed: `p${i}` } : { code: `code${i}` }), minutes: 9, by: "a session", timed: args.includes("--timed"), at: `2026-01-01T00:00:0${i}Z` }]), ...(parts ?? []).flatMap((p, i) => p.map((d, k) => [`code/p${i}-${k}`, d])), ...(args.includes("--full") ? [["jobs/old", { title: "Old", status: "done", code: "own", minutes: 5, at: "2025", results: [], clear: true }]] : []), ["presets/a", { title: "Speed on four screens", note: "The walk at 3840x2160, about 2 minutes", code: "code0", order: 1 }]])}), subs = [];
  const snap = (id, d) => ({ id, exists: !!d, data: () => d, metadata: { fromCache: false } }), list = (c) => ({ docs: [...docs].filter(([p]) => p.startsWith(c + "/")).map(([p, d]) => snap(p.split("/")[1], d)), metadata: { fromCache: false } }), deaf = ${args.includes('--deaf')}, tell = () => deaf || subs.forEach(([c, f]) => setTimeout(() => f(list(c)), 5));
  const doc = (p) => ({ get: async () => snap(p, docs.get(p)), set: async (d) => (docs.set(p, structuredClone(d)), tell()), update: async (d) => { if (!docs.has(p)) throw { code: "invalid_argument" }; docs.set(p, { ...docs.get(p), ...structuredClone(d) }); tell(); }, delete: async () => (docs.delete(p), tell()), acquire: async () => ({ acquired: true }) });
  const db = { doc, collection: (c) => ({ get: async () => list(c), where: (k, _, v) => ({ get: async () => ({ docs: list(c).docs.filter((d) => d.data()[k] === v), metadata: { fromCache: false } }) }), onSnapshot: (f) => (subs.push([c, f]), setTimeout(() => f(list(c)), 50)) }) };
  const assets = { upload: async (b, o) => { if (${args.includes("--full")} && docs.has("jobs/old")) { window.__refused = (window.__refused ?? 0) + 1; throw { code: "quota_or_state", message: "full" }; } const id = await (await fetch("/_up?type=" + encodeURIComponent(o.type), { method: "POST", body: b })).text(); return { id, sizeBytes: b.size, contentType: o.type }; }, delete: async (id) => (await fetch("/_gone?id=" + id), { deleted: true }), list: async () => ({ assets: [], usage: { files: 1, bytes: 950e6, maxFiles: 5000, maxBytes: 1073741824 } }) };
  window.__docs = docs; window.claude = { use: async (n) => ({ db, assets })[n] ?? null };
}`;
const server = createServer(async (q, r) => {
  const p = new URL(q.url, "http://x"), at = p.pathname === "/" ? "/index.html" : p.pathname;
  if (at === "/_up") { const c = []; for await (const x of q) c.push(x); const id = `made${blobs.size}`; blobs.set(id, { type: p.searchParams.get("type"), data: Buffer.concat(c) }); return r.end(id); }
  if (parts && loaded && !at.startsWith("/_up") && !at.startsWith("/_gone")) return refused.push(at), r.writeHead(404).end();
  if (at === "/_gone") { gone.push(p.searchParams.get("id")); return r.end(); }
  if (at.startsWith("/_blob/") && args.includes("--shut") && Date.now() - began < 80000) return r.writeHead(404).end();
  if (at.startsWith("/_blob/")) { const b = blobs.get(at.slice(7)); if (!b) return r.writeHead(404).end(); return r.setHeader("content-type", b.type).end(b.data); }
  try { let d = readFileSync(join(HERE, at)); if (at === "/desk.js" && args.includes("--shared")) d = String(d).replace("LOOK = 20000, CALM = 10000", "LOOK = 1500, CALM = 1000"); if (at === "/desk.js" && args.includes("--alone")) { const t = String(d); d = t.replace("ALONE = 864e5, LEFT = 72e5, TIDY = 600000", "ALONE = 9000, LEFT = 2500, TIDY = 1000"); if (d === t) throw new Error("ALONE is written otherwise now"); } if (at === "/index.html") d = String(d).replace("<head>", `<head><script>${claude}</script>`); r.setHeader("content-type", TYPES[extname(at)] ?? "text/plain").end(d); } catch { r.writeHead(404).end(); }
});
await new Promise((f) => server.listen(0, "127.0.0.1", f));
const { chromium } = createRequire(import.meta.url)("playwright"), browser = await chromium.launch({ channel: "chromium", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), page = await browser.newPage({ viewport: { width: Number(opt("w", 1400)), height: Number(opt("h", 900)) } });
page.on("pageerror", (e) => console.log("PAGE ERROR", e.message)); page.on("console", (m) => m.type() === "error" && console.log("console:", m.text().slice(0, 300)));
if (args.includes("--hidden")) await page.addInitScript(() => { const s = window.setTimeout; window.setTimeout = (f, ms, ...a) => s(f, Math.max(1000, ms || 0), ...a); window.requestAnimationFrame = () => 0; Object.defineProperty(Document.prototype, "hidden", { get: () => true }); });
await page.goto(`http://127.0.0.1:${server.address().port}/`);
await page.waitForTimeout(600); await page.screenshot({ path: join(out, "1-before.png") });
const says = () => page.evaluate(() => { const j = __docs.get("jobs/0"); return `${j.status} ${document.getElementById("note").textContent.slice(0, 30)} | ${document.getElementById("state").textContent.slice(0, 60)} | elsewhere ${__docs.get("desk/now")?.elsewhere}`; }),
  other = async () => { const p = await browser.newPage(); await p.setContent("<canvas width=1920 height=1080>"); await p.evaluate(() => {
    const gl = document.querySelector("canvas").getContext("webgl2"), p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, "#version 300 es\nvoid main(){gl_Position=vec4(vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.,0.,1.);}"], [gl.FRAGMENT_SHADER, "#version 300 es\nprecision highp float;out vec4 o;void main(){float a=gl_FragCoord.x*.001;for(int i=0;i<4;i++)a=sin(a*1.7+gl_FragCoord.y);o=vec4(a);}"]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(p, x); }
    gl.linkProgram(p); gl.useProgram(p); const go = () => { gl.drawArrays(gl.TRIANGLES, 0, 3); gl.flush(); setTimeout(go, 16); }; go(); }); return p; };
let tab = args.includes("--shared") && !args.includes("--timed") ? await other() : null;
loaded = true;
await page.click("#power");
if (args.includes("--shared")) {
  if (tab) { await page.waitForTimeout(5000); console.log("another at the card:", await says()); await tab.close(); console.log("(it goes)"); }
  for (let i = 0; i < 100 && !(await page.evaluate(() => Number(/^(\d+) of/.exec(document.getElementById("note").textContent)?.[1] ?? 0) > 20)); i++) await page.waitForTimeout(100);
  console.log("begun:", await says()); tab = await other();
  await page.waitForTimeout(6000); console.log("another again:", await says()); await page.waitForTimeout(2500); console.log("2.5 s on:", await says()); await page.screenshot({ path: join(out, "2-shared.png") });
  if (!args.includes("--timed")) { await tab.close(); console.log("(it goes)"); }
}
if (args.includes("--deaf")) {
  await page.waitForTimeout(1000);
  await page.evaluate(() => { const was = window.fetch; let n = 0; window.fetch = (u, o) => (String(u).startsWith("/_blob/code") && !n++ ? Promise.reject(new TypeError("Failed to fetch")) : was(u, o)); __docs.set("jobs/late", { title: "Late", code: "code0", minutes: 5, status: "waiting", at: "2020" }); window.__late = Date.now(); });
}
if (args.includes("--shut")) {
  await page.waitForTimeout(12000);
  console.log("shut:", await page.evaluate(() => JSON.stringify([__docs.get("jobs/0").status, __docs.get("jobs/0").tries, __docs.get("desk/now").shut, document.getElementById("state").textContent])));
  // One that comes in parts is drawn meanwhile.
  const own = readdirSync(`${files[0]}.parts`).filter((n) => /^\d/.test(n)).map((_, i) => JSON.parse(readFileSync(`${files[0]}.parts/${i}.json`)));
  await page.evaluate((own) => { own.forEach((d, i) => __docs.set(`code/own-${i}`, d)); __docs.set("jobs/in-parts", { title: "In parts", parts: own.length, packed: "own", minutes: 5, status: "waiting", at: "2027" }); }, own);
  await page.waitForTimeout(12000);
  console.log("meanwhile:", await page.evaluate(() => JSON.stringify([__docs.get("jobs/in-parts").status, __docs.get("jobs/0").status, __docs.get("desk/now").shut, document.getElementById("state").textContent])));
  await page.waitForFunction(() => __docs.get("jobs/0").why || __docs.get("jobs/0").status !== "waiting", null, { timeout: 90000 }); console.log("it says why it waits:", await page.evaluate(() => __docs.get("jobs/0").why));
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
    for (const [k, v] of Object.entries({ spent: j({ code: "own1", results: r("res1"), clear: true }), shares: j({ code: "shared", results: r("res2"), clear: true }), keeps: j({ code: "shared", results: r("res3") }), button: j({ code: "code0", results: r("res4"), clear: true }), waits: j({ code: "own5", status: "paused-elsewhere", clear: true }), failed: j({ code: "own6", status: "failed", clear: true }), pieces: j({ parts: 2, packed: "z1", clear: true }), piecesShare: j({ parts: 1, packed: "z2", clear: true }), piecesKeep: j({ parts: 1, packed: "z2" }) })) __docs.set("jobs/" + k, v);
    for (const k of ["z1-0", "z1-1", "z2-0"]) __docs.set("code/" + k, { d: "" });
    window.claude.use("db").then((db) => db.doc("jobs/keeps").update({})); });
  await page.waitForTimeout(12000);
  console.log("files gone:", gone.sort().join(" "), "| jobs left:", (await page.evaluate(() => [...__docs.keys()].filter((k) => /^(jobs|code)/.test(k)).sort().join(" "))), "|", await page.evaluate(() => document.getElementById("foot").textContent.slice(0, 90)));
}
if (args.includes("--alone")) {
  const left = () => page.evaluate(() => [...__docs.keys()].filter((k) => /^(jobs|code|programs)/.test(k)).sort().join(" "));
  await page.evaluate(() => {
    const job = (packed, x) => ({ title: packed, status: "done", minutes: 5, parts: 2, packed, at: "2026-12-30", results: [], ...x });
    for (const h of ["never", "byhand", "used", "old", "late", "back"]) for (const i of [0, 1]) __docs.set(`code/${h}-${i}`, { d: "" });
    for (const h of ["never", "used", "late"]) __docs.set(`programs/${h}`, { at: "2026-12-30", parts: 2, what: h }); // (none for "old", nor for those whose jobs tell)
    __docs.set("jobs/20261230-used", job("used")); __docs.set("jobs/20261230-byhand", job("byhand")); __docs.set("jobs/20261201-before", job("old")); __docs.set("jobs/20261230-back", job("back", { status: "waiting", clear: true }));
    window.claude.use("db").then((db) => db.doc("jobs/20261230-used").update({}));
  });
  await page.waitForTimeout(4000); console.log("4 s on:", await left());
  await page.evaluate(() => window.claude.use("db").then(async (db) => { await db.doc("jobs/20261230-byhand").delete(); await db.doc("jobs/20261201-before").delete(); await db.doc("jobs/20261230-late").set({ title: "late", status: "done", minutes: 5, parts: 2, packed: "late", at: "2026-12-30", results: [] }); }));
  console.log("two jobs deleted by hand, one come late:", await left());
  await page.waitForTimeout(4000); console.log("4 s on:", await left());
  await page.waitForTimeout(6000); console.log("6 s on:", await left());
}
await page.waitForTimeout(500); await page.screenshot({ path: join(out, "3-after.png"), fullPage: true });
for (const [p, d] of await page.evaluate(() => [...__docs].filter(([p]) => p.startsWith("jobs/")))) {
  console.log(`== ${p} ${d.title}: ${d.status} ${d.error} in ${d.secs} s${d.shared ? ", shared" : ""}, late % ${d.late}\n${(d.log ?? "").trim().slice(-1500)}`);
  for (const f of (d.results ?? []).filter((f) => blobs.has(f.id))) writeFileSync(join(out, f.name), blobs.get(f.id).data), console.log(`   ${f.name} ${f.type} ${f.bytes}`);
}
if (args.includes("--full")) console.log("refused for want of room:", await page.evaluate(() => window.__refused ?? 0), "| files gone:", gone.join(" "), "| still there:", await page.evaluate(() => [...__docs.keys()].filter((k) => k.startsWith("jobs/")).join(" ")));
if (parts) console.log("asked for and refused:", [...new Set(refused)].join(" ") || "nothing", "| the code still kept:", await page.evaluate(() => [...__docs.keys()].filter((k) => k.startsWith("code/")).length), "parts");
await browser.close(); server.close(); process.exit();

// The page kept open, for questions: to start it anew for each took a minute, and one look seldom answers one.
//   node warm.mjs open [--name=A] [--seed=YYYYMMDD] [--w=960 --h=540] [--lite] [--with=&more=of&the=address]     stays; run it in the background, one to a version of the code
//   node warm.mjs do FILE.js [--name=A] [--out=PREFIX]     runs that code in the page and says what it returns (-: code from the standard input)
//   node warm.mjs close [--name=A]
// The code is the body of an async function. P is `painted`; `await shot("name")` keeps a picture (PREFIX-name.png), `await shot("name", { x, y, w, h, k })` a part of it, k times as large;
// `await go(km)` stands at a place; `await walk(seconds, pace)` walks on without drawing.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import http from "node:http";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { LAUNCH } from "../vista/harness/lib.mjs";
const HERE = dirname(fileURLToPath(import.meta.url)),
  [what, file] = process.argv.slice(2).filter((a) => !a.startsWith("--")),
  opt = (k, d) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d,
  at = join(tmpdir(), `painted-warm-${opt("name", "A")}`);
if (what === "open") {
  const dir = mkdtempSync(join(tmpdir(), "painted-")), seed = opt("seed", "20261223");
  execFileSync("node", [join(HERE, "build.mjs"), join(dir, "p.html"), "--standalone", "--test"]);
  const said = execFileSync("node", [join(HERE, "worlds.mjs"), join(tmpdir(), "painted-worlds"), `--from=${seed}`, "--days=1"], { encoding: "utf8" }),
    day = readFileSync(join(said.trim().split("\n").pop().replace(/: \d+ days?,.*/, ""), `${seed}.bin`)).toString("base64"),
    browser = await createRequire(import.meta.url)("playwright").chromium.launch(LAUNCH),
    page = await browser.newPage({ viewport: { width: 1280, height: 760 } }),
    wrong = [];
  await page.addInitScript((d) => void (window.paintedDay = d), day);
  page.on("pageerror", (e) => wrong.push(e.message.slice(0, 600)));
  page.on("console", (m) => m.type() === "error" && wrong.push(m.text().slice(0, 800)));
  await page.goto(`file://${join(dir, "p.html")}?hold&w=${opt("w", 960)}&h=${opt("h", 540)}&seed=${seed}${process.argv.includes("--lite") ? "&lite" : ""}${opt("with", "")}`);
  await page.waitForFunction(() => window.painted?.ready() || /wrong/.test(document.getElementById("loading").textContent), null, { timeout: 240000, polling: 250 });
  await page.evaluate(() => {
    const P = painted, rest = () => new Promise((f) => setTimeout(f, 4)), c = document.getElementById("view");
    window.pictures = {};
    window.go = async (km) => { await P.stand(km * 1000); for (let k = 0; P.busy() && k < 4000; k++) P.step(0), await rest(); P.settle(); return P.where(); };
    window.walk = async (s, pace = 1) => { P.walk(true, pace); for (let i = 0; i < s * 30; i++) { P.step(1 / 30); P.pose(1 / 30); while (P.busy()) P.step(0), await rest(); } P.walk(false, pace); return P.where(); };
    window.shot = async (name, o) => {
      P.settle(); for (let k = 0; k < 4; k++) P.draw(0);
      const { x = 0, y = 0, w = c.width, h = c.height, k = 1 } = o ?? {}, t = document.createElement("canvas"); t.width = w * k; t.height = h * k;
      const g = t.getContext("2d"); g.drawImage(c, x, y, w, h, 0, 0, w * k, h * k); window.pictures[name] = t.toDataURL("image/png").split(",")[1];
    };
  });
  const server = http.createServer(async (q, r) => {
    let code = ""; for await (const d of q) code += d;
    if (q.url === "/close") { r.end("{}"); await browser.close(); rmSync(dir, { recursive: true, force: true }); process.exit(0); }
    const t = Date.now(); let o;
    try { o = await page.evaluate(async (code) => { window.pictures = {}; const f = Object.getPrototypeOf(async function () {}).constructor; return { said: await new f("P", code)(painted), pictures: window.pictures }; }, code); } catch (e) { o = { error: String(e.message).slice(0, 1500) }; }
    r.end(JSON.stringify({ ...o, wrong: wrong.splice(0), ms: Date.now() - t }));
  });
  server.listen(0, "127.0.0.1", () => (writeFileSync(at, String(server.address().port)), console.log("open")));
} else {
  const body = what === "close" ? "" : readFileSync(file === "-" ? 0 : file, "utf8"),
    o = await new Promise((ok, no) => { const q = http.request({ host: "127.0.0.1", port: Number(readFileSync(at, "utf8")), method: "POST", path: `/${what}`, timeout: 0 }, async (r) => { let s = ""; for await (const d of r) s += d; ok(JSON.parse(s)); }); q.on("error", no); q.end(body); });
  if (what === "close") process.exit(0);
  for (const [n, b] of Object.entries(o.pictures ?? {})) writeFileSync(`${opt("out", join(tmpdir(), "warm"))}-${n}.png`, Buffer.from(b, "base64"));
  if (o.error) console.error("wrong:", o.error);
  for (const w of o.wrong) console.error("the page:", w);
  if (o.said !== undefined && o.said !== null) console.log(typeof o.said === "string" ? o.said : JSON.stringify(o.said, null, 1));
  console.log(`(${(o.ms / 1000).toFixed(1)} s)`);
  process.exitCode = o.error ? 1 : 0;
}

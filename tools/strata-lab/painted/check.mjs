// Look at the painted page from outside: draw one or more places at given sizes, or time it.
//   node check.mjs OUT [--seed=YYYYMMDD] [--place=N,M] [--w=960] [--h=540] [--weather=storm] [--smear=0] [--t=5] [--frames=3] [--az=degrees to turn] [--time]
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { LAUNCH } from "../vista/harness/lib.mjs";
const HERE = dirname(fileURLToPath(import.meta.url)),
  args = process.argv.slice(2),
  opt = (k, d) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d,
  out = args.find((a) => !a.startsWith("--")) ?? "painted",
  dir = mkdtempSync(join(tmpdir(), "painted-")),
  t0 = Date.now(),
  since = () => `${((Date.now() - t0) / 1000).toFixed(0)} s`;
execFileSync("node", [join(HERE, "build.mjs"), join(dir, "p.html"), "--standalone"]);
const browser = await createRequire(import.meta.url)("playwright").chromium.launch(LAUNCH);
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 760 } });
  page.on("pageerror", (e) => console.error("page error:", e.message.slice(0, 600)));
  page.on("console", (m) => m.type() === "error" && console.error(m.text().slice(0, 1600)));
  const first = opt("place", "");
  await page.goto(`file://${join(dir, "p.html")}?hold&w=${opt("w", 960)}&h=${opt("h", 540)}&seed=${opt("seed", "20261223")}${first ? `&place=${first.split(",")[0]}` : ""}`);
  await page.waitForFunction(() => window.painted?.ready() || /wrong/.test(document.getElementById("loading").textContent), null, { timeout: 240000, polling: 250 });
  console.log(await page.evaluate(() => document.getElementById("loading").textContent || JSON.stringify(painted.marks)), "on", await page.evaluate(() => painted.info()));
  console.log((await page.evaluate(() => painted.places())).map((p, i) => `${i}: ${p.name} ${(p.at / 1000).toFixed(1)} km${p.staged ? " (staged)" : ""}`).join("; "));
  await page.evaluate((o) => painted.set(o), { weather: opt("weather", "storm"), smear: Number(opt("smear", 0)) });
  if (args.includes("--time"))
    for (const [w, h] of [[1920, 1080], [2560, 1440], [3840, 2160], [2688, 1512]]) {
      const ms = await page.evaluate(async ([w, h]) => {
        painted.size(w, h);
        const gl = painted.renderer.getContext(), px = new Uint8Array(4), done = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
        for (let i = 0; i < 6; i++) painted.draw(1 / 60);
        done();
        const all = [];
        for (let k = 0; k < 7; k++) { const t = performance.now(); for (let i = 0; i < 20; i++) { painted.eye.x += 0.02; painted.draw(1 / 60); } done(); all.push((performance.now() - t) / 20); }
        return all.sort((a, b) => a - b)[3];
      }, [w, h]);
      console.log(`${w}x${h}: ${ms.toFixed(1)} ms = ${(1000 / ms).toFixed(0)} a second`);
    }
  else
    for (const [k, p] of (first || "").split(",").entries()) {
      if (k) await page.evaluate((p) => painted.go(p), Number(p));
      const png = await page.evaluate(([t, n, az]) => {
        painted.set({ time: t - n / 30 });
        painted.eye.yaw += (az * Math.PI) / 180;
        for (let i = 0; i < n; i++) painted.draw(1 / 30);
        return document.getElementById("view").toDataURL("image/png");
      }, [Number(opt("t", 5)), Number(opt("frames", 3)), Number(opt("az", 0))]);
      writeFileSync(`${out}-${p || "best"}.png`, Buffer.from(png.split(",")[1], "base64"));
      console.log(`${out}-${p || "best"}.png`, JSON.stringify(await page.evaluate(() => painted.stats())), since());
    }
} finally {
  await browser.close();
  rmSync(dir, { recursive: true });
}

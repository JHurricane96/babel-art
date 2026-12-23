// A browser that stays open between runs, drawing in software with Mesa (no graphics card): the shaders it has once made
// ready stay so, which is most of the wait for a still. In a script, in place of chromium.launch(LAUNCH):
//
//   import { warm } from "../../../render-machine/warm.mjs";
//   const browser = await warm();      // .close() closes this script's pages; the browser stays
//
// The first call starts it (and installs Mesa's EGL, in a fresh container); half an hour after the last it ends.
//   node tools/render-machine/warm.mjs stop      ends it now
import { execSync, spawn } from "node:child_process";
import { existsSync, readFileSync, rmSync, utimesSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
const ME = fileURLToPath(import.meta.url),
  NOTE = join(tmpdir(), "strata-warm.json"), // where it listens; its date is when it was last asked for
  IDLE = 30 * 60e3,
  MESA = "/usr/share/glvnd/egl_vendor.d/50_mesa.json",
  { chromium } = createRequire(import.meta.url)("playwright"),
  note = () => (existsSync(NOTE) ? JSON.parse(readFileSync(NOTE, "utf8")) : null);

export async function warm() {
  for (let i = 0, asked = false; i < 240; i++) {
    const n = note();
    if (n)
      try {
        const b = await chromium.connect(n.ws, { timeout: 5000 });
        utimesSync(NOTE, new Date(), new Date());
        return b;
      } catch {
        rmSync(NOTE, { force: true }); // (it is gone)
      }
    if (!asked) (asked = true), spawn(process.execPath, [ME, "serve"], { detached: true, stdio: "ignore" }).unref();
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error("the browser that stays open did not start: try node tools/render-machine/warm.mjs serve, to see why");
}

if (process.argv[1] === ME) {
  if (process.argv[2] === "serve") {
    if (!existsSync(MESA))
      try {
        execSync("apt-get update -q && apt-get install -yq libegl-mesa0 libegl1", { stdio: "inherit" });
      } catch {
        console.error("Mesa could not be installed: drawing with SwiftShader, slower");
      }
    const args = existsSync(MESA) ? ["--ignore-gpu-blocklist", "--enable-gpu", "--use-gl=angle", "--use-angle=gl-egl"] : ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
      s = await chromium.launchServer({ args, channel: "chromium", host: "127.0.0.1" }),
      end = async () => (rmSync(NOTE, { force: true }), await s.close(), process.exit());
    if (note()) await s.close(), process.exit(); // (another was quicker)
    writeFileSync(NOTE, JSON.stringify({ ws: s.wsEndpoint(), pid: process.pid }));
    process.on("SIGTERM", end);
    setInterval(() => (!existsSync(NOTE) || Date.now() - statSync(NOTE).mtimeMs > IDLE) && end(), 60e3);
  } else if (process.argv[2] === "stop") {
    const n = note();
    if (n) process.kill(n.pid, "SIGTERM");
    console.log(n ? "ended" : "it was not on");
  }
}

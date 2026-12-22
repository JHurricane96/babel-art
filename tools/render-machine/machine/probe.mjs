// How can this machine draw, and how fast? Draws one scene each way and says with what, and how long it took.
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const stage = join(dirname(fileURLToPath(import.meta.url)), "../../strata-lab/concept/stage");
for (const [cmd, ...a] of [["nvidia-smi"], ["sh", "-c", "vulkaninfo --summary 2>&1 | grep -E 'deviceName|driverInfo'"]]) console.log(spawnSync(cmd, a, { encoding: "utf8" }).stdout ?? `no ${cmd}`);
for (const gl of process.env.VISTA_GL ? ["vulkan", "egl", "gpu"] : [""]) {
  const t = Date.now(),
    r = spawnSync(process.execPath, [join(stage, "film.mjs"), join(stage, "scenes/city-street.ts"), `out/${gl || "software"}.mp4`, "--w=1920", "--h=1080", "--secs=1", "--look=ink"], { encoding: "utf8", env: { ...process.env, VISTA_GL: gl }, timeout: 300e3 });
  console.log(`== ${gl || "software"}: ${((Date.now() - t) / 1000).toFixed(0)} s\n${r.stdout}${r.stderr.slice(0, 1500)}`);
}

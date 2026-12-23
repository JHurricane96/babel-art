// How fast several scenes draw live, in one job of the drawing machine: node lives.mjs NAME NAME ... -- [live.mjs's options]. One that fails does not stop the others.
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const HERE = dirname(fileURLToPath(import.meta.url)), all = process.argv.slice(2), cut = all.indexOf("--"), names = cut < 0 ? all : all.slice(0, cut), rest = cut < 0 ? [] : all.slice(cut + 1);
for (const n of names) {
  const [scene, view] = n.split(":");
  console.log(`== ${n}`);
  const r = spawnSync("node", [join(HERE, "live.mjs"), join(HERE, "scenes", `${scene}.ts`), ...(view ? [`--view=${view}`] : []), ...rest], { encoding: "utf8" });
  console.log((r.stdout + r.stderr).trim().slice(0, 3000));
}

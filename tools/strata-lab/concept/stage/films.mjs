// Several films in one go, for the drawing machine (one job, one wait):
//   node tools/strata-lab/concept/stage/films.mjs mist coast night-lake:herd -- --w=1920 --h=1080 --fps=30
// Each is SCENE or SCENE:VIEW, drawn painted into out/SCENE[-VIEW].mp4. One that fails is said so, and the rest go on.
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const HERE = dirname(fileURLToPath(import.meta.url)), a = process.argv.slice(2), k = a.indexOf("--"), names = k < 0 ? a : a.slice(0, k), rest = k < 0 ? [] : a.slice(k + 1);
let bad = 0;
for (const n of names) {
  const [scene, view] = n.split(":"), t = Date.now(), r = spawnSync("node", [join(HERE, "film.mjs"), join(HERE, "scenes", `${scene}.ts`), `out/${n.replace(":", "-")}.mp4`, "--look=paint", ...(view ? [`--view=${view}`] : []), ...rest], { stdio: "inherit" });
  console.log(`${n}: ${r.status === 0 ? "done" : "FAILED"} in ${((Date.now() - t) / 1000).toFixed(0)} s`);
  if (r.status) bad++;
}
process.exit(bad ? 1 : 0);

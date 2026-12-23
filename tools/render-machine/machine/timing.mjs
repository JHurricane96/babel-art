// How long the same pictures take on this machine: whole stills, starting to finished file, and frames of a film.
import { spawnSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const stage = join(dirname(fileURLToPath(import.meta.url)), "../../strata-lab/concept/stage"),
  scene = join(stage, "scenes/city-street.ts"),
  want = process.argv.slice(2); // still, film, ink, paint: all of them if none is named
mkdirSync("out", { recursive: true });
const run = (what, args) => {
  const t = Date.now(),
    r = spawnSync(process.execPath, args, { encoding: "utf8", timeout: 600e3 });
  console.log(`== ${what}: ${((Date.now() - t) / 1000).toFixed(1)} s in all\n${r.stdout}${r.stderr.slice(0, 800)}`);
};
for (const look of ["ink", "paint"]) {
  if (want.length && want.some((x) => x === "ink" || x === "paint") && !want.includes(look)) continue;
  if (!want.length || want.includes("still")) run(`still, 1600x1040, ${look}`, [join(stage, "shoot.mjs"), scene, `out/still-${look}.png`, `--look=${look}`]);
  if (!want.length || want.includes("film")) run(`film, 1920x1080, 3 frames, ${look}`, [join(stage, "film.mjs"), scene, `out/film-${look}.mp4`, `--look=${look}`, "--w=1920", "--h=1080", "--fps=30", "--secs=0.1", "--jobs=1"]);
}

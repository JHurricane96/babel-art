// The hash of the code that makes a day's land and finds its views, and of the script that writes them to files. A land that was kept, in the browser or beside the page, is only believed by the code that made it.
import { build } from "esbuild";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
// (With the countries' shapes: the views are looked for on them. Left out till 2026-12-24, so views chosen on another ground were kept.)
export async function landCode() {
  const land = await build({
    bundle: true, format: "esm", target: "es2022", minify: false, minifyWhitespace: true, minifySyntax: true, write: false, legalComments: "none", logLevel: "error",
    stdin: {
      contents: 'export { generateWorld } from "../../../engine/strata/world2d"; export { landFromWorld, setLand } from "../vista/land"; export { countries, shapeOf } from "./regions"; export { wild, shown } from "./wild/plan"; export { begin, spots } from "./survey"; export { firstTo, plots, road } from "./road"; export { climb } from "./climb"; export { pack, unpack } from "./pack";',
      resolveDir: dirname(fileURLToPath(import.meta.url)),
      loader: "ts",
    },
  });
  return createHash("sha256").update((process.env.LANDS ?? "") + land.outputFiles[0].text + readFileSync(fileURLToPath(new URL("worlds.mjs", import.meta.url)), "utf8")).digest("hex").slice(0, 16);
}

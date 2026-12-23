// Build the speed test page: node tools/strata-lab/concept/live/build.mjs OUTDIR
// Writes page.html and bench.js; publish them with a poster.jpg (a 16:9 picture) beside them.
import { build } from "esbuild";
import { copyFileSync, mkdirSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const HERE = dirname(fileURLToPath(import.meta.url)),
  out = resolve(process.argv[2] ?? "dist/strata-speed");
mkdirSync(out, { recursive: true });
await build({ entryPoints: [join(HERE, "bench.ts")], outfile: join(out, "bench.js"), bundle: true, minify: true, format: "iife", globalName: "Bench", target: "es2022", logLevel: "error" });
copyFileSync(join(HERE, "page.html"), join(out, "page.html"));
console.log(`${out}: bench.js ${(statSync(join(out, "bench.js")).size / 1024).toFixed(0)} KB`);

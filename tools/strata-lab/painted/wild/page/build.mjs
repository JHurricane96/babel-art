// The animals' page as one file: node wild/page/build.mjs OUT.html
import { build } from "esbuild";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url)), made = new Date().toISOString().slice(0, 16), r = await build({ entryPoints: [join(here, "page.ts")], bundle: true, minify: true, format: "iife", target: "es2022", write: false, logLevel: "error", define: { __MADE__: JSON.stringify(made) } });
writeFileSync(process.argv[2], readFileSync(join(here, "page.html"), "utf8").replace("/*PAGE*/", () => r.outputFiles[0].text.replace(/<\/script/g, "<\\/script"))); console.log(process.argv[2], made);

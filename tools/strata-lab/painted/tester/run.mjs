// The tester's looks, here or packed for the render desk:
//   node tools/strata-lab/painted/tester/run.mjs LOOK '{"at":[10.3],"pace":1}' [--pack=JOB.txt] [walk.mjs's own words: --w=960 --h=540 --seed= --patient --with=&further=1 --out=PATH]
// (In a list for fan.mjs, which takes no quotes inside a word: {~at~:[[36,6,500]]}.)
// LOOK is a file beside this one (sweep, ...), whose head says what it does. It is put to the page by `walk.mjs ask`.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const HERE = dirname(fileURLToPath(import.meta.url)), [look, o = "{}", ...rest] = process.argv.slice(2), js = join(mkdtempSync(join(tmpdir(), "look-")), `${look}.js`), pack = rest.find((a) => a.startsWith("--pack="))?.slice(7);
writeFileSync(js, `const O = ${JSON.stringify(JSON.parse(o.replaceAll("~", '"')))};\n${readFileSync(join(HERE, `${look}.js`), "utf8")}`);
execFileSync("node", [...(pack ? [join(HERE, "../../../render-machine/laptop/pack.mjs"), pack] : []), join(HERE, "../walk.mjs"), "ask", `--js=${js}`, "--patient", ...rest.filter((a) => !a.startsWith("--pack="))], { stdio: "inherit" });

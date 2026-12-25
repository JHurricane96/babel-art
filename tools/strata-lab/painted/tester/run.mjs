// The tester's looks, here or packed for the render desk:
//   node tools/strata-lab/painted/tester/run.mjs LOOK '{"at":[10.3],"pace":1}' [--pack=JOB.txt] [walk.mjs's own words: --w=960 --h=540 --seed= --patient --with=&further=1 --out=PATH]
//   --root=FOLDER: the version to be looked at lies there (another checkout), and not here.
// (truth: the page is opened at detail 1, whatever `further` asks for after the jump, unless `open` names another: then the page knows it beforehand and waits for those shapes, as it does for the owner)
// (`fine=1`, from the second programmer, 2026-12-24: the page draws finer trees farther out the higher its picture is; without it a picture of 540 lines has coarser trees than the owner's)
// LOOK is a file beside this one (sweep, ...), whose head says what it does. It is put to the page by `walk.mjs ask`.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const HERE = dirname(fileURLToPath(import.meta.url)), [look, o = "{}", ...rest] = process.argv.slice(2), js = join(mkdtempSync(join(tmpdir(), "look-")), `${look}.js`), pack = rest.find((a) => a.startsWith("--pack="))?.slice(7), root = rest.find((a) => a.startsWith("--root="))?.slice(7) ?? join(HERE, "../../../..");
const asked = JSON.parse(o), code = readFileSync(join(HERE, `${look}.js`), "utf8"); // (a list of options: one after another in the same page)
writeFileSync(js, Array.isArray(asked) ? `const said = []; for (const O of ${JSON.stringify(asked)}) { try { said.push(await (async () => {\n${code}\n})()); } catch (e) { said.push("FAILED " + JSON.stringify(O) + ": " + e.stack); } }\nreturn said.join("\\n");` : `const O = ${JSON.stringify(asked)};\n${code}`);
execFileSync("node", [...(pack ? [join(root, "tools/render-machine/laptop/pack.mjs"), pack] : []), join(root, "tools/strata-lab/painted/walk.mjs"), "ask", `--js=${js}`, ...(process.argv.includes("--swap") ? [] : ["--patient"]), ...(look === "truth" && !rest.some((a) => a.startsWith("--with=")) ? [`--with=&further=${[asked].flat()[0]?.open ?? 1}&fine=1&sketch${[asked].flat()[0]?.air ? "" : "&without=motes"}`] : []), ...rest.filter((a) => !/^--(pack|root)=/.test(a))], { stdio: "inherit" });

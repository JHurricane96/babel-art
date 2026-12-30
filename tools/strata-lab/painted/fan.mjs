// A list of checks shared out over GitHub's machines (twenty at a time, in software), one to each:
//   node tools/strata-lab/painted/fan.mjs OUT LIST.txt [--of=COMMIT]
// LIST.txt: a line for each, as after `node tools/strata-lab/painted/`, e.g.  walk.mjs astray --draw=7 --n=2 --part=3 --of=20
// (LANDS=new before a line: on the trial day with the new countries, ../painted/regions.ts)
// Their words come to OUT/N.txt, with the picture of any that is given --out=NAME.jpg. The branch one is on is pushed as it is; --of: another version is looked at, with the checks of this branch. It goes the way
// of tools/render-machine/github/film.sh (its workflow, its draft release); one at a time from one branch.
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "../../.."), args = process.argv.slice(2), opt = (k, d) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d, plain = args.filter((a) => !a.startsWith("--"));
if (plain[0] === "part") {
  // (there: one of them. part.sh wants a film at --file, and gets a packet)
  const n = Math.round(Number(opt("n"))), dir = mkdtempSync(join(tmpdir(), "fan-")), line = JSON.parse(Buffer.from(opt("list"), "base64").toString())[n], [script, ...rest] = line.replace(/^LANDS=(\w+) +/, (_, l) => ((process.env.LANDS = l), "")).match(/"[^"]*"|\S+/g).map((w) => w.replaceAll('"', ""));
  const said = spawnSync("node", [join(HERE, script), ...rest.map((w) => (w.startsWith("--out=") ? `--out=${join(dir, w.slice(6))}` : w)), ...(existsSync("../tools/strata-lab/painted/fan.mjs") ? ["--root=."] : [])], { encoding: "utf8", maxBuffer: 2 ** 28, timeout: 1000e3 });
  writeFileSync(join(dir, "said.txt"), `$ ${line}\n${said.stdout}${said.stderr}${said.error ? `\n${said.error.message}` : ""}\nended with ${said.status}\n`);
  execFileSync("tar", ["-czf", resolve(opt("file")), "-C", dir, "."]);
} else {
  const [out, file] = plain, T0 = Date.now(), R = "repos/jhurricane96/babel-art", git = (...a) => execFileSync("git", ["-C", ROOT, ...a], { encoding: "utf8" }).trim(), gh = (...a) => execFileSync("gh", ["api", ...a], { encoding: "utf8", maxBuffer: 2 ** 28 }), rest = (s) => execFileSync("sleep", [String(s)]), since = () => `${((Date.now() - T0) / 1000).toFixed(0)} s`;
  const list = readFileSync(file, "utf8").split("\n").map((l) => l.trim()).filter((l) => l && !l.startsWith("#")), branch = git("branch", "--show-current"), job = join(ROOT, "tools/render-machine/github/job.json"), of = opt("of", "") && git("rev-parse", `${opt("of")}^{commit}`);
  if (!branch.startsWith("claude/")) throw new Error("only from a branch whose name begins with claude/");
  if (list.length > 20) throw new Error("twenty at a time");
  const before = of ? "../" : "", run = [`${before}tools/strata-lab/painted/fan.mjs`, "part", "--n={from}", "--file={out}", `--list=${Buffer.from(JSON.stringify(list)).toString("base64")}`];
  // (film.yml counts in frames: one a second, a second to a part, so that {from} is the part's number)
  writeFileSync(job, JSON.stringify({ at: new Date().toISOString(), parts: list.length, frames: list.length, fps: 1, limit: 1100, commit: of, run }, null, 1));
  git("add", job);
  git("commit", "-q", "-m", `[film] ${list.length} checks on the machines of GitHub`, "--", job);
  git("push", "-q", "origin", `HEAD:${branch}`);
  const sha = git("rev-parse", "HEAD");
  let id = "";
  for (let k = 0; k < 40 && !id; k++) rest(3), (id = gh(`${R}/actions/runs?head_sha=${sha}&per_page=20`, "--jq", '[.workflow_runs[] | select(.name == "Film")][0].id // empty').trim());
  if (!id) throw new Error("GitHub did not start it: is .github/workflows/film.yml on this branch?");
  console.log(`run ${id}, ${list.length} machines`);
  for (let said = 0; ; ) {
    rest(8);
    let jobs; try { jobs = JSON.parse(gh(`${R}/actions/runs/${id}/jobs?per_page=100`)).jobs.filter((j) => /^part/.test(j.name)); } catch { continue; }
    const done = jobs.filter((j) => j.status === "completed").length;
    if (done > said) (said = done), console.log(`${done} of ${list.length}, ${since()}`);
    if (jobs.length && done >= list.length) break;
  }
  const release = JSON.parse(gh(`${R}/releases?per_page=100`)).find((r) => r.tag_name === `film-${sha}`), files = JSON.parse(gh(`${R}/releases/${release.id}/assets?per_page=100`));
  mkdirSync(out, { recursive: true });
  for (const f of files) {
    const n = /part-(\d+)/.exec(f.name)[1], dir = mkdtempSync(join(tmpdir(), "fan-"));
    writeFileSync(join(dir, "p.tgz"), execFileSync("gh", ["api", "-H", "Accept: application/octet-stream", `${R}/releases/assets/${f.id}`], { maxBuffer: 2 ** 30 }));
    execFileSync("tar", ["-xzf", join(dir, "p.tgz"), "-C", dir]);
    for (const g of readdirSync(dir)) if (g !== "p.tgz") writeFileSync(join(out, g === "said.txt" ? `${n}.txt` : `${n}-${g}`), readFileSync(join(dir, g)));
    rmSync(dir, { recursive: true });
  }
  // (they are here: the run may end, and its last step deletes the draft)
  try { gh("-X", "POST", `${R}/actions/runs/${id}/cancel`); } catch { console.log("the draft release goes away in ten minutes"); }
  list.forEach((l, n) => { const f = join(out, `${n}.txt`), t = existsSync(f) ? readFileSync(f, "utf8") : "nothing came back\n"; console.log(`== ${n} ${l}\n${t.split("\n").filter((q) => /^(BAD|ok|nothing|page error|Error)/.test(q) || /ended with [^0]/.test(q)).map((q) => q.slice(0, 260)).slice(0, 12).join("\n")}`); });
  console.log(since());
}

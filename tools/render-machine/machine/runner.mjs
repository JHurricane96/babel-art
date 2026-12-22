// The drawing machine's work (../README.md). It watches this branch: every jobs/NAME.json it has not done yet
// it does, and puts what came of it in the bucket under NAME/: the files, log.txt and, last, done.json.
//
//   { "run": ["tools/strata-lab/concept/stage/film.mjs", "SCENE.ts", "out/street.mp4", "--look=ink"], "env": { "VISTA_GL": "vulkan" }, "minutes": 30 }
//
// `run` is a script of this repo and what to call it with; what it writes in out/ is handed over. After half
// an hour with nothing to do it ends, and the machine turns itself off.
import { execFileSync, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, extname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url)),
  ROOT = join(HERE, "../../.."),
  JOBS = join(HERE, "../jobs"),
  OUT = join(ROOT, "out"),
  DONE = join(homedir(), "done.json"),
  { STRATA_BUCKET: bucket, STRATA_BRANCH: branch } = process.env,
  META = process.env.STRATA_META ?? "http://metadata.google.internal",
  STORE = process.env.STRATA_STORE ?? "https://storage.googleapis.com",
  IDLE = Number(process.env.STRATA_IDLE ?? 30 * 60e3),
  WAIT = Number(process.env.STRATA_WAIT ?? 20e3),
  TYPES = { ".mp4": "video/mp4", ".png": "image/png", ".jpg": "image/jpeg", ".json": "application/json", ".txt": "text/plain; charset=utf-8" },
  git = (...a) => execFileSync("git", ["-C", ROOT, ...a], { encoding: "utf8", timeout: 120e3 }).trim(),
  sleep = (ms) => new Promise((r) => setTimeout(r, ms)),
  hash = (s) => createHash("sha256").update(s).digest("hex").slice(0, 12),
  me = hash(readFileSync(fileURLToPath(import.meta.url)));

async function put(name, body) {
  const t = await (await fetch(`${META}/computeMetadata/v1/instance/service-accounts/default/token`, { headers: { "Metadata-Flavor": "Google" } })).json(),
    r = await fetch(`${STORE}/upload/storage/v1/b/${bucket}/o?uploadType=media&name=${encodeURIComponent(name)}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${t.access_token}`, "Content-Type": TYPES[extname(name)] ?? "application/octet-stream", "Cache-Control": "no-store" },
      body,
    });
  if (!r.ok) throw new Error(`could not store ${name}: ${r.status} ${(await r.text()).slice(0, 300)}`);
}

/** Run one job, say how it is getting on every 20 s, and hand over what it made. */
async function work(name, job) {
  const t0 = Date.now(),
    log = [`${new Date().toISOString()} ${job.run.join(" ")}\n`],
    say = () => put(`${name}/log.txt`, log.join("").slice(-200000)).catch((e) => console.error(e.message));
  rmSync(OUT, { recursive: true, force: true });
  mkdirSync(OUT, { recursive: true });
  await say();
  const beat = setInterval(say, 20e3),
    code = await new Promise((done) => {
      const p = spawn(process.execPath, job.run, { cwd: ROOT, env: { ...process.env, ...job.env }, detached: true }),
        end = setTimeout(() => (log.push(`\nstopped: ${job.minutes ?? 60} minutes are up\n`), process.kill(-p.pid, "SIGKILL")), (job.minutes ?? 60) * 60e3);
      for (const s of [p.stdout, p.stderr]) s.on("data", (d) => log.push(String(d)));
      p.on("error", (e) => (log.push(`${e.message}\n`), clearTimeout(end), done(-1)));
      p.on("close", (c) => (clearTimeout(end), done(c ?? -1)));
    });
  clearInterval(beat);
  const files = readdirSync(OUT, { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile())
    .map((f) => relative(OUT, join(f.parentPath, f.name)));
  for (const f of files) await put(`${name}/${f}`, readFileSync(join(OUT, f)));
  await say();
  await put(`${name}/done.json`, JSON.stringify({ code, files, secs: Math.round((Date.now() - t0) / 1000), commit: git("rev-parse", "--short", "HEAD") }));
  console.log(`${name}: ${code === 0 ? "done" : `failed (${code})`}, ${files.length} files, ${Math.round((Date.now() - t0) / 1000)} s`);
}

let last = Date.now();
for (;;) {
  try {
    git("fetch", "-q", "origin", branch);
    if (git("rev-parse", "HEAD") !== git("rev-parse", "FETCH_HEAD")) {
      const lock = () => hash(readFileSync(join(ROOT, "package-lock.json"))),
        was = lock();
      git("reset", "-q", "--hard", "FETCH_HEAD");
      if (lock() !== was) execFileSync("npm", ["ci", "--no-audit", "--no-fund"], { cwd: ROOT, stdio: "inherit" });
    }
  } catch (e) {
    console.error(e.message); // (the network comes and goes)
  }
  if (hash(readFileSync(fileURLToPath(import.meta.url))) !== me) process.exit(75); // started again as it now is
  const done = existsSync(DONE) ? JSON.parse(readFileSync(DONE, "utf8")) : {};
  for (const f of existsSync(JOBS) ? readdirSync(JOBS).filter((x) => x.endsWith(".json")).sort() : []) {
    const name = f.slice(0, -5),
      text = readFileSync(join(JOBS, f), "utf8");
    if (done[name] === hash(text)) continue;
    done[name] = hash(text); // (once, even if it goes wrong: change the job to try again)
    writeFileSync(DONE, JSON.stringify(done));
    try {
      await work(name, JSON.parse(text));
    } catch (e) {
      console.error(`${name}: ${e.message}`);
      await put(`${name}/done.json`, JSON.stringify({ code: -1, error: e.message })).catch(() => {});
    }
    last = Date.now();
    break; // look at the branch again before the next
  }
  if (Date.now() - last > IDLE) process.exit(0);
  if (Date.now() - last > 1000) await sleep(WAIT);
}

// The trial on many cores (../cores.sh): films one stage film over and over in software, split in other ways, and puts
// each film, its time and its log in the bucket under cores/. It takes a copy of the stage (STAGE_ROOT) and changes that copy (PATCHES).
import { execFileSync, spawn } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { cpus } from "node:os";
import { dirname, extname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url)),
  ROOT = process.env.STAGE_ROOT,
  STAGE = "tools/strata-lab/concept/stage",
  OUT = join(ROOT, "out"),
  bucket = process.env.STRATA_BUCKET,
  META = process.env.STRATA_META ?? "http://metadata.google.internal",
  STORE = process.env.STRATA_STORE ?? "https://storage.googleapis.com",
  UNTIL = Date.now() + Number(process.env.STRATA_MINUTES ?? 55) * 60e3,
  TYPES = { ".mp4": "video/mp4", ".png": "image/png", ".json": "application/json", ".txt": "text/plain; charset=utf-8" },
  film = (scene, browsers, threads, lead, more = {}) => ({ name: `${scene}-${more.cores ?? "all"}cores-${browsers}x${threads}-lead${lead}${more.tag ?? ""}`, threads, ...more, run: [`${STAGE}/film.mjs`, `${STAGE}/scenes/${scene}.ts`, "OUT.mp4", "--look=paint", "--w=1920", "--h=1080", "--fps=30", `--jobs=${browsers}`, `--lead=${lead}`, ...(more.args ?? [])] }),
  still = (scene, t, tag) => ({ name: `still-${scene}-${tag}`, minutes: 3, run: [`${STAGE}/at.mjs`, `${STAGE}/scenes/${scene}.ts`, "OUT", String(t)] }),
  n = cpus().length,
  // The most telling first: it may run out of time.
  PLAN = process.env.STRATA_PLAN
    ? JSON.parse(process.env.STRATA_PLAN).map(([f, ...a]) => ({ film, still })[f](...a))
    : [
        film("mist", Math.floor(n / 4), 4, 12),
        film("mist", Math.floor(n / 2), 2, 12),
        still("mist", 9, "first"),
        still("mist", 9.5, "again"),
        film("mist", 8, 4, 12, { cores: 32 }),
        film("coast", Math.floor(n / 4), 4, 12),
        film("mist", Math.floor(n / 4), 4, 36),
        film("mist", Math.floor(n / 4), 4, 12, { tag: "-draft", args: ["--draft"] }),
      ],
  // What the stage does not have yet. Each has to be found, or nothing is run: a trial of something else would mislead.
  PATCHES = [
    ["film.mjs", "smear ? Math.ceil(1.2 * fps)", 'smear ? Number(opt("lead", Math.ceil(1.2 * fps)))'],
    ["film.mjs", '["-c:v", "libx264", "-preset", card', '["-threads", "2", "-c:v", "libx264", "-preset", card'], // (of its own accord each would take a hundred)
    ["flow.ts", "limb = smoothstep(${(o.mid * 0.78).toFixed(2)}, ${(o.mid * 0.5).toFixed(2)}, rest.y), low = clamp(1.0 - rest.y / ${(o.mid * 0.78).toFixed(2)}, 0.0, 1.0)", '${o.mid > 0 ? `limb = smoothstep(${(o.mid * 0.78).toFixed(2)}, ${(o.mid * 0.5).toFixed(2)}, rest.y), low = clamp(1.0 - rest.y / ${(o.mid * 0.78).toFixed(2)}, 0.0, 1.0)` : "limb = 0.0, low = 0.0"}'],
    ["scenes/mist.ts", "l.reduce((m, [a, b]) => Math.min(m, Math.hypot(a - x, b - z)), 99);", "{ let m = 9801; for (const q of l) { const a = q[0] - x, b = q[1] - z, d = a * a + b * b; if (d < m) m = d; } return Math.sqrt(m); };"],
    ["at.mjs", 'await createRequire(import.meta.url)("playwright").chromium.launch(LAUNCH)', "await warm()"],
    ["at.mjs", 'import { LAUNCH } from "../../vista/harness/lib.mjs";', 'import { warm } from "../../../render-machine/warm.mjs";'],
  ];

async function put(name, body) {
  for (let i = 0; ; i++)
    try {
      const t = await (await fetch(`${META}/computeMetadata/v1/instance/service-accounts/default/token`, { headers: { "Metadata-Flavor": "Google" } })).json(),
        r = await fetch(`${STORE}/upload/storage/v1/b/${bucket}/o?uploadType=media&name=${encodeURIComponent(`cores/${name}`)}`, { method: "POST", headers: { Authorization: `Bearer ${t.access_token}`, "Content-Type": TYPES[extname(name)] ?? "application/octet-stream", "Cache-Control": "no-store" }, body });
      if (r.ok) return;
      throw new Error(`${r.status} ${(await r.text()).slice(0, 200)}`);
    } catch (e) {
      if (i === 3) return console.error(`could not store ${name}: ${e.message}`);
      await new Promise((r) => setTimeout(r, 2000 * (i + 1)));
    }
}
/** So many of the machine's processors, both halves of each core: as a machine of that size would have them. */
function some(count) {
  const taken = new Set();
  for (let c = 0; c < n && taken.size < count; c++) {
    const f = `/sys/devices/system/cpu/cpu${c}/topology/thread_siblings_list`;
    for (const part of (existsSync(f) ? readFileSync(f, "utf8").trim() : String(c)).split(",")) for (let [a, b = a] = part.split("-").map(Number); a <= b; a++) if (taken.size < count) taken.add(a);
  }
  return [...taken].join(",");
}

const all = [],
  tell = (o) => (all.push(o), console.log(JSON.stringify(o)), put("results.json", JSON.stringify(all, null, 1)));
try {
  mkdirSync(join(ROOT, "tools/render-machine"), { recursive: true });
  copyFileSync(join(HERE, "../warm.mjs"), join(ROOT, "tools/render-machine/warm.mjs"));
  for (const [f, was, is] of PATCHES) {
    const p = join(ROOT, STAGE, f), s = readFileSync(p, "utf8");
    if (s.includes(is)) continue;
    if (s.split(was).length !== 2) throw new Error(`${f} is not as expected: ${was.slice(0, 60)}`);
    writeFileSync(p, s.replace(was, () => is));
  }
  await tell({ processors: n, kind: cpus()[0].model, memory: execFileSync("free", ["-g"]).toString().split("\n")[1].split(/\s+/)[1] + " GB", commit: execFileSync("git", ["-C", ROOT, "rev-parse", "--short", "HEAD"]).toString().trim(), some32: some(32) });
  for (const job of PLAN) {
    const left = (UNTIL - Date.now()) / 60e3;
    if (left < 2) { await tell({ name: job.name, skipped: "out of time" }); continue; }
    rmSync(OUT, { recursive: true, force: true });
    mkdirSync(OUT, { recursive: true });
    const t0 = Date.now(), log = [], busy = () => { const [, ...v] = readFileSync("/proc/stat", "utf8").split("\n")[0].trim().split(/\s+/).map(Number); return [v.reduce((a, x) => a + x, 0), v[3] + v[4]]; }, b0 = busy();
    let most = 0;
    const watch = setInterval(() => { const m = readFileSync("/proc/meminfo", "utf8"), g = (k) => Number(m.match(new RegExp(`${k}:\\s+(\\d+)`))[1]) / 1e6; most = Math.max(most, g("MemTotal") - g("MemAvailable")); }, 1000),
      cmd = [process.execPath, ...job.run.map((a) => a.replace(/^OUT/, `out/${job.name}`))], [exe, ...args] = job.cores && job.cores < n ? ["taskset", "-c", some(job.cores), ...cmd] : cmd,
      code = await new Promise((done) => {
        const p = spawn(exe, args, { cwd: ROOT, env: { ...process.env, VISTA_GL: "egl", ...(job.threads ? { LP_NUM_THREADS: String(job.threads) } : {}) }, detached: true }),
          end = setTimeout(() => { log.push("\nstopped: too long\n"); try { process.kill(-p.pid, "SIGTERM"); } catch {} setTimeout(() => { try { process.kill(-p.pid, "SIGKILL"); } catch {} }, 5000); }, Math.min(job.minutes ?? 15, left) * 60e3);
        for (const s of [p.stdout, p.stderr]) s.on("data", (d) => log.push(String(d)));
        p.on("error", (e) => (log.push(e.message), clearTimeout(end), done(-1)));
        p.on("close", (c) => (clearTimeout(end), done(c ?? -1)));
      }),
      b1 = busy();
    clearInterval(watch);
    await tell({ name: job.name, code, secs: Math.round((Date.now() - t0) / 1000), busy: `${Math.round(100 * (1 - (b1[1] - b0[1]) / (b1[0] - b0[0])))}% of all processors`, memory: `${most.toFixed(0)} GB at most`, said: log.join("").trim().slice(-1200) });
    for (const f of readdirSync(OUT)) await put(f, readFileSync(join(OUT, f)));
  }
} catch (e) {
  await tell({ error: String(e.stack ?? e).slice(0, 1500) });
}
try { execFileSync(process.execPath, [join(ROOT, "tools/render-machine/warm.mjs"), "stop"]); } catch {}
await put("done.json", JSON.stringify({ at: new Date().toISOString() }));

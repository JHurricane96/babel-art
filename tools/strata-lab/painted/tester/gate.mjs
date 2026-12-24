// The gate: `truth.js` on stretches of the walk drawn at random, never the same twice unless the same --draw is given, and one figure for a version: visible pops for each minute of walking.
//   node tools/strata-lab/painted/tester/gate.mjs run --draw=NUMBER [--part=0 --parts=1] [--each=2] [--root=FOLDER OF THE VERSION] [--days=20261224] [--dry] [--out=FILE.tgz]        some stretches, here
//   node tools/strata-lab/painted/tester/gate.mjs pack JOB.txt --draw=NUMBER --first=0 [--each=5 --of=60 --size=2367x1208 --root= --days=]       the first (second, ...) five of them as a job for the desk; what it logs goes into DIR/*.txt
//   node tools/strata-lab/painted/tester/gate.mjs tell DIR                          the figure of what was fetched into DIR (fan.sh), by country, with its spread, and which pictures to look at first
// The same --draw gives every version the same stretches, so that they can be held against each other. `run` puts its words and pictures into one packed file.
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const HERE = dirname(fileURLToPath(import.meta.url)), [what, dir] = process.argv.slice(2), opt = (k, d) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const rng = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** The n-th stretch of a draw. The day is cut in as many lengths as there are stretches, one in each, so that no country is left out. */
export function stretch(draw, n, all, days) {
  const r = rng(draw * 7919 + n * 104729), pick = (a) => a[Math.floor(r() * a.length)]; for (let i = 0; i < 5; i++) r();
  // (as the page is used, the lead, 2026-12-24: about half with its own camera left alone, a quarter raised by hand to 30 to 60 m and looking down, the rest dragged about; a man's eye, 1.7 m, for a few only)
  const at = +(0.4 + ((n + r()) / all) * 36.5).toFixed(3), [pace, secs] = pick([[1, 4], [6, 4], [6, 4], [6, 4], [30, 4], [30, 4], [30, 4]]), use = ["own", "raised", "own", "dragged", "own", "raised", "own", "dragged", "own", "low"][n % 10], further = pick([1, 1.6, 2.4]);
  const view = use === "raised" ? { up: pick([30, 45, 60]), pitch: pick([-0.1, -0.3, -0.5]), aside: r() < 0.5 ? +((r() - 0.5) * 2).toFixed(2) : 0 } : use === "dragged" ? { own: true, turn: pick([-1, 1]) * pick([0.006, 0.012]), aside: +((r() - 0.5) * 3).toFixed(2) } : use === "low" ? { up: 1.7 } : { own: true };
  return { day: pick(days), o: { at, pace, secs, use, ...view, further, open: further, stand: pick([0.5, 1, 2.5]), build: r() < 0.25 ? [{ kind: "skystone", on: Math.round(60 + 260 * r()), seed: 1 + Math.floor(5e4 * r()), soft: r() < 0.5 }] : [] } };
}
if (what === "run") {
  const draw = Number(opt("draw")), part = Math.round(Number(opt("part", 0))), parts = Number(opt("parts", 1)), each = Number(opt("each", 2)), root = resolve(opt("root", join(HERE, "../../../.."))), days = opt("days", "20261224").split(","), out = mkdtempSync(join(tmpdir(), "gate-")), size = opt("size", "960x540").split("x"), limit = Number(opt("limit", 1100)), t0 = Date.now(), list = opt("list") && JSON.parse(readFileSync(join(HERE, opt("list")), "utf8")); // (--list=trial/again.json, a file beside this one: these stretches, [{name, at, ...}], and none drawn)
  for (let i = 0; i < each; i++) {
    const n = part + i * parts; if (list && !list[n]) continue; const s = list ? { day: list[n].day ?? days[0], o: list[n] } : stretch(draw, n, parts * each, days), name = list?.[n].name ?? `s${String(n).padStart(3, "0")}`; if (process.argv.includes("--dry")) { console.log(name, JSON.stringify(s)); continue; }
    const left = limit - (Date.now() - t0) / 1000; if (i && left < 200) { writeFileSync(join(out, `${name}.txt`), `not done: no time left\n${JSON.stringify(s)}`); continue; }
    const r = spawnSync("node", [join(HERE, "run.mjs"), "truth", JSON.stringify(s.o), `--root=${root}`, `--w=${size[0]}`, `--h=${size[1]}`, `--seed=${s.day}`, `--out=${join(out, name)}`], { encoding: "utf8", timeout: left * 1000, killSignal: "SIGKILL", maxBuffer: 2 ** 28 });
    writeFileSync(join(out, `${name}.txt`), `${JSON.stringify(s)}\n${r.stdout ?? ""}\n${(r.stderr ?? "").slice(-3000)}${r.error ? `\nnot done: ${r.error.message}` : ""}`); console.log(name, `${((Date.now() - t0) / 1000).toFixed(0)} s`, (r.stdout ?? "").split("\n").find((l) => / pops in /.test(l)) ?? `FAILED ${(r.stderr ?? "").slice(-400)}`);
  }
  if (opt("out")) execFileSync("tar", ["-czf", resolve(opt("out")), "-C", out, "."]);
}
if (what === "pack") { // for the render desk, on a real card and in real time, so that what comes late shows: --of=5 stretches in all, from --first=0, --each=5 to a job
  const n0 = Number(opt("first", 0)), each = Number(opt("each", 5)), all = Number(opt("of", 60)), root = resolve(opt("root", join(HERE, "../../../.."))), days = opt("days", "20261224").split(","), size = opt("size", "2367x1208").split("x"), out = opt("out", `gate-${n0}`);
  const list = Array.from({ length: each }, (_, i) => { const s = stretch(Number(opt("draw")), (n0 + i * Math.floor(all / each)) % all, all, [days[n0 % days.length]]); return { ...s.o, name: `s${String((n0 + i * Math.floor(all / each)) % all).padStart(3, "0")}`, real: true, pics: 4 }; });
  execFileSync("node", [join(HERE, "run.mjs"), "truth", JSON.stringify(list), `--root=${root}`, `--w=${size[0]}`, `--h=${size[1]}`, `--seed=${days[n0 % days.length]}`, `--out=${out}`, `--pack=${resolve(dir)}`], { stdio: ["ignore", "ignore", "inherit"] }); console.log(list.map((o) => `${o.name} ${o.at} km ${o.pace}x ${o.up} m`).join("; "));
}
if (what === "tell") {
  const all = [], bad = []; for (const f of readdirSync(dir, { recursive: true }).filter((f) => f.endsWith(".txt"))) { const t = readFileSync(join(dir, f), "utf8"), d = t.split("\n").filter((l) => l.startsWith("DATA ")); for (const l of d) { const q = JSON.parse(l.slice(5).replace(/ \d+ s$/, "")); { // (left out, on every version alike: marks in the sky, where a storm's clouds drift a little otherwise in the truth, and in the flats that mirror it; and a stretch into which a rock was hung that comes in over 4 s, as it should)
        const soft = /"build":\[\{[^\]]*"soft":true/.test(t.split("\n")[0]), ok = (p) => p[5] < 649 && !/^Mirror flats/.test(q.name) && !soft, listed = q.pops.slice(0, q.clear ?? 0); q.raw = q.clear; q.left = listed.filter((p) => !ok(p)).length; q.clear = Math.max(0, (q.clear ?? 0) - q.left); q.out = soft || /^Mirror flats/.test(q.name); q.pops = q.pops.filter(ok); } if (!q.out) all.push({ f: q.id ? `${f.replace(".txt", "")} ${q.id}` : f, ...q }); } if (!d.length) bad.push(`${f}: ${t.split("\n").filter(Boolean).pop()?.slice(0, 160)}`); }
  const rate = (l) => (60 * l.reduce((s, q) => s + (q.clear ?? 0), 0)) / Math.max(1e-9, l.reduce((s, q) => s + q.secs, 0)), r = rng(1), tries = Array.from({ length: 1000 }, () => rate(all.map(() => all[Math.floor(r() * all.length)]))).sort((a, b) => a - b);
  console.log(`${rate(all).toFixed(1)} clear marks for each minute of walking (without sky, mirror flats and hung rocks that come in softly) (from ${tries[25]?.toFixed(1)} to ${tries[975]?.toFixed(1)}, 19 times in 20), in ${all.length} stretches, ${all.reduce((s, q) => s + q.secs, 0)} s; all marks, leaves that differ all the time with them: ${((60 * all.reduce((s, q) => s + q.count, 0)) / Math.max(1, all.reduce((s, q) => s + q.secs, 0))).toFixed(1)}; large ones (25 cells and more) ${((60 * all.reduce((s, q) => s + q.large, 0)) / Math.max(1, all.reduce((s, q) => s + q.secs, 0))).toFixed(1)}`);
  const by = (n, k) => { const g = new Map(); for (const q of all) g.set(k(q), [...(g.get(k(q)) ?? []), q]); console.log(`${n}: ${[...g].map(([k, l]) => [k, rate(l), l.length]).sort((a, b) => b[1] - a[1]).map(([k, v, n]) => `${k} ${v.toFixed(0)} (${n})`).join(", ")}`); };
  by("by country", (q) => q.name.split(",")[0]); by("by use", (q) => q.use ?? "?"); by("by pace", (q) => `${q.pace}x`); by("by height", (q) => `${q.up} m`); by("by detail", (q) => q.further);
  console.log("to look at first:"); for (const q of all.flatMap((q) => q.pops.map((p) => [q, p])).sort((a, b) => b[1][2] * b[1][3] - a[1][2] * a[1][3]).slice(0, 20)) console.log(`  ${q[0].f.replace(".txt", "")}: ${q[1][0]} km, ${q[0].pace}x, ${q[0].up} m up: ${q[1][2]} cells by ${q[1][3]} within ${q[1][4]} s, ${q[1][5]} m off`);
  if (bad.length) console.log(`NOT DONE, ${bad.length}:\n  ${bad.join("\n  ")}`);
}

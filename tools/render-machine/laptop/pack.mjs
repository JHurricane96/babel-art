// Pack a script of ours that drives a browser (walk.mjs, at.mjs, live.mjs, film.mjs here) with its page and all it needs, so that it runs on
// the owner's laptop, in the page that is left open there (README.md):
//
//   node tools/render-machine/laptop/pack.mjs OUT.txt [--secs=20] [--mbps=8] SCRIPT ARGS...         the same words as after `node`
//   e.g.  pack.mjs /tmp/job.txt tools/strata-lab/painted/walk.mjs time --w=3840 --h=2160 --place=5 --s=25
//         pack.mjs /tmp/job.txt tools/strata-lab/concept/stage/at.mjs tools/strata-lab/concept/stage/scenes/mist.ts out/mist 9
//         pack.mjs /tmp/job.txt --secs=8 tools/strata-lab/painted/walk.mjs film --at=28.3 --s=8 --w=1920 --h=1080 --out=walk.mp4
//
// It runs the script here as far as its first page (what it asks of Node till then is kept, keep.mjs), and bundles it once more for the
// browser (stand-ins.js). It opens local pages only; ffmpeg only makes a film out of pictures. --secs: how long a film will be, to tell how far it is.
// A film has 16 Mbit/s at 1920x1080 however long it is; what is more than 28 MB goes on in a further file, and they join as they are (the job's log says how). --mbps: another rate.
import { build } from "esbuild";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { gzipSync } from "node:zlib";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const HERE = dirname(fileURLToPath(import.meta.url)),
  ROOT = join(HERE, "../../.."),
  [out, ...rest] = process.argv.slice(2),
  own = {};
while (/^--(secs|mbps)=/.test(rest[0] ?? "")) { const [k, v] = rest.shift().slice(2).split("="); own[k] = Number(v) || undefined; }
const { secs, mbps } = own,
  [script, ...args] = rest;
if (!out || !script) throw new Error("pack.mjs OUT.txt [--secs=] SCRIPT ARGS...");
const file = resolve(script),
  dir = mkdtempSync(join(ROOT, "node_modules", ".desk-")), // (there, so that what it imports is found)
  /** Everything that is Node's, or drives a browser, comes from `by`. */
  instead = (by) => ({
    name: "stand-ins",
    setup(b) {
      b.onResolve({ filter: /^(node:.*|esbuild|playwright)$|render-machine\/warm\.mjs$/ }, (a) => (a.importer === by || a.importer.endsWith("mp4-muxer.mjs") ? { path: a.path, external: true } : { path: by }));
    },
  }),
  bundle = (by, platform) =>
    build({
      stdin: { contents: `import { finish } from ${JSON.stringify(by)};\nimport ${JSON.stringify(file)};\nfinish();`, resolveDir: HERE },
      bundle: true, write: false, format: "esm", target: "esnext", platform, logLevel: "error", define: { "import.meta.url": JSON.stringify(`file://${file}`) }, inject: [join(HERE, platform === "node" ? "globals-node.js" : "globals.js")], plugins: [instead(by)],
    }).then((r) => r.outputFiles[0].text);
try {
  writeFileSync(join(dir, "keep.mjs"), await bundle(join(HERE, "keep.mjs"), "node"));
  execFileSync("node", [join(dir, "keep.mjs"), ...args], { cwd: ROOT, stdio: ["ignore", "inherit", "inherit"], env: { ...process.env, VISTA_GL: "gpu", DESK_KEEP: join(dir, "kept.json") } });
  const kept = JSON.parse(readFileSync(join(dir, "kept.json"), "utf8")),
    inPage = (await build({ entryPoints: [join(HERE, "in-page.js")], bundle: true, write: false, format: "iife", minify: true, target: "es2022", logLevel: "error" })).outputFiles[0].text,
    safe = (s) => s.replace(/<\/script/gi, "<\\/script").replace(/<!--/g, "<\\!--"),
    job = { script: file, args, secs, mbps, ...kept, inPage: safe(inPage) },
    // (JSON inside a script: no < in it, or a page kept in it would end it)
    html = `<!doctype html><meta charset="utf-8"><style>html,body{margin:0;background:#000}</style><body><script>window.JOB = ${JSON.stringify(job).replace(/</g, "\\u003c")};</script><script type="module">${safe(await bundle(join(HERE, "stand-ins.js"), "browser"))}</script>`;
  writeFileSync(out, html);
  // The same in parts for the page's database (a document holds 256 KiB, a call of db_write_files 960), named by what is in it.
  const gz = gzipSync(html, { level: 9 }), packed = createHash("sha256").update(html).digest("hex").slice(0, 16), at = resolve(`${out}.parts`), n = Math.ceil(gz.length / 180000);
  rmSync(at, { recursive: true, force: true }); mkdirSync(at, { recursive: true });
  for (let i = 0; i < n; i++) writeFileSync(join(at, `${i}.json`), JSON.stringify({ d: gz.subarray(i * 180000, (i + 1) * 180000).toString("base64") }));
  // (and a line of its own that says there is such a program, so that the page can take it away when it has been a day without a job)
  writeFileSync(join(at, "program.json"), JSON.stringify({ at: new Date().toISOString(), parts: n, what: `${basename(script)} ${args.join(" ")}`.slice(0, 300) }));
  console.log(`${out}: ${(html.length / 1e6).toFixed(1)} MB, ${basename(script)} ${args.join(" ")}\n  in parts: packed: "${packed}", parts: ${n}   (db_write_files, op set, no more than four parts a call: programs/${packed} from ${join(at, "program.json")} with the first call; code/${packed}-0 from ${join(at, "0.json")}${n > 1 ? ` ... code/${packed}-${n - 1} from ${n - 1}.json` : ""})`);
  if (secs) {
    const n = (k, d) => Number(args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3)) || d, rate = mbps ?? 16 * Math.sqrt((n("w", 1920) * n("h", 1080)) / (1920 * 1080)), mb = (rate * secs) / 8;
    console.log(`  the film: ${rate.toFixed(0)} Mbit/s, some ${mb.toFixed(0)} MB, so ${Math.ceil(mb / 28)} file(s); see that the desk has room (desk/now: usedMB of ofMB)`);
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}

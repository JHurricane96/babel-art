// How the three move, drawn by itself without the world, in seconds: node motion/view.mjs OUT --js=FILE.js [--secs=4 --fps=30 --w=960 --h=400 --part=0 (told to the file as PART)] [--strip=12: that many moments side by side instead of a film]. The file's text gets everything of view.ts and returns `(t) => void`, which places the camera and tells who is where.
import { build } from "esbuild";
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const here = dirname(fileURLToPath(import.meta.url)), [out, ...args] = process.argv.slice(2), opt = (k, d) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d, dir = mkdtempSync(join(tmpdir(), "view-")), W = Number(opt("w", 960)), H = Number(opt("h", 400)), fps = Number(opt("fps", 30)), from = Number(opt("from", 0)), secs = Number(opt("secs", 4)), strip = Number(opt("strip", 0)), cols = Number(opt("cols", 6));
await build({ entryPoints: [join(here, "view.ts")], bundle: true, format: "iife", outfile: join(dir, "v.js"), logLevel: "error" }); writeFileSync(join(dir, "v.html"), `<body style="margin:0"><script src="v.js"></script>`);
const b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }), p = await b.newPage(); p.on("pageerror", (e) => console.log("page:", e.message)); await p.goto(`file://${join(dir, "v.html")}`);
await p.evaluate(([w, h, js, b, part]) => { const s = atob(b), u = Uint8Array.from(s, (c) => c.charCodeAt(0)); window.PEOPLE = new People(unpack(u.buffer)); size(w, h); window.PART = part; window.play = new Function(js)(); }, [W, H, readFileSync(opt("js"), "utf8"), readFileSync(join(here, "people/people.bin")).toString("base64"), opt("part", 0)]);
if (strip) { const png = await p.evaluate(([n, cols, from, secs, W, H]) => { const s = document.createElement("canvas"), rows = Math.ceil(n / cols); s.width = W * cols; s.height = H * rows; const g = s.getContext("2d"); for (let i = 0; i < n; i++) { play(from + (secs * i) / n); draw(); g.drawImage(canvas, (i % cols) * W, Math.floor(i / cols) * H); } return s.toDataURL("image/png").split(",")[1]; }, [strip, cols, from, secs, W, H]); writeFileSync(out, Buffer.from(png, "base64")); }
else { const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(fps), "-c:v", "mjpeg", "-i", "-", "-c:v", "libx264", "-crf", "18", "-pix_fmt", "yuv420p", "-movflags", "+faststart", out], { stdio: ["pipe", "inherit", "inherit"] }), end = new Promise((r) => ff.on("close", r)); for (let i = 0; i < secs * fps; i++) { const j = await p.evaluate((t) => { play(t); draw(); return canvas.toDataURL("image/jpeg", 0.93).split(",")[1]; }, from + i / fps); ff.stdin.write(Buffer.from(j, "base64")) || (await new Promise((r) => ff.stdin.once("drain", r))); } ff.stdin.end(); await end; }
await b.close();

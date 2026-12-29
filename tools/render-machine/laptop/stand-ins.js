// What a script of ours that drives a browser from Node finds, instead of Node and Playwright, when it runs in a page on the laptop
// (pack.mjs). What it asked of Node before it opened its first page was asked when it was packed, and is given back in the same order
// (JOB.said); after that, files it writes are handed over as results, and ffmpeg is the browser's own video encoder.
import { film as makeFilm } from "./video.js";
const JOB = window.JOB,
  up = (m, move) => parent.postMessage({ desk: 1, ...m }, "*", move);
let opened = false;
const said = [...JOB.said];
/** What Node said to this then; undefined once the first page is open. */
const then = (f) => {
  if (opened) return { live: true };
  const s = said.shift();
  if (!s || s.f !== f) throw new Error(`packed otherwise than it runs: ${f} asked, ${s?.f ?? "nothing"} kept`);
  if (s.error) throw Object.assign(new Error(s.error), { code: s.code });
  return { value: s.b64 !== undefined ? Buffer.from(s.b64, "base64") : s.value };
};
const no = (what) => {
  throw new Error(`${what} is not to be had on the laptop`);
};

// ---- Buffer, process, console
export class Buffer extends Uint8Array {
  static from(x, how) {
    if (typeof x === "string") {
      if (how === "base64") {
        const s = atob(x), b = new Buffer(s.length);
        for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
        return b;
      }
      return new Buffer(new TextEncoder().encode(x));
    }
    return new Buffer(x);
  }
  static alloc = (n) => new Buffer(n);
  static concat(l) {
    const b = new Buffer(l.reduce((n, x) => n + x.length, 0));
    l.reduce((o, x) => (b.set(x, o), o + x.length), 0);
    return b;
  }
  toString(how) {
    if (how !== "base64") return new TextDecoder().decode(this);
    let s = "";
    for (let i = 0; i < this.length; i += 32768) s += String.fromCharCode(...this.subarray(i, i + 32768));
    return btoa(s);
  }
}
class Exit extends Error {}
export const process = { argv: ["node", JOB.script, ...JOB.args], env: { VISTA_GL: "gpu" }, execPath: "node", pid: 1, exitCode: 0, on: () => process, exit: (c = 0) => ((process.exitCode = c), finish(), Promise.reject(new Exit("exit"))), stdout: { write: (t) => up({ type: "log", text: String(t) }) }, cwd: () => "/" };
const show = (x) => (typeof x === "string" ? x : x instanceof Error ? x.stack : JSON.stringify(x));
for (const k of ["log", "error", "warn", "info"]) console[k] = (...a) => up({ type: "log", text: a.map(show).join(" ") + "\n" });
let over = false;
export function finish(error) {
  if (over) return;
  over = true;
  // (files may still be on their way)
  Promise.all(making).finally(() => up({ type: "done", ok: !error && !process.exitCode, error }));
}
const making = [];
addEventListener("error", (e) => (console.error(e.error ?? e.message), finish(String(e.error?.message ?? e.message))));
addEventListener("unhandledrejection", (e) => e.reason instanceof Exit || (console.error(e.reason), finish(String(e.reason?.message ?? e.reason))));

// ---- node:path, node:url, node:os, node:module
const tidy = (p) => {
  const out = [];
  for (const s of p.split("/")) s === ".." ? out.pop() : s && s !== "." && out.push(s);
  return (p.startsWith("/") ? "/" : "") + out.join("/");
};
export const join = (...a) => tidy(a.filter(Boolean).join("/")),
  resolve = (...a) => tidy(a.reduce((p, x) => (x.startsWith("/") ? x : `${p}/${x}`), "/")),
  dirname = (p) => p.replace(/\/[^/]*$/, "") || "/",
  basename = (p, e = "") => p.replace(/.*\//, "").replace(new RegExp(`${e.replace(".", "\\.")}$`), ""),
  extname = (p) => /\.[^./]*$/.exec(p)?.[0] ?? "",
  relative = (a, b) => b.replace(a, "").replace(/^\//, ""),
  fileURLToPath = (u) => String(u).replace("file://", ""),
  pathToFileURL = (p) => new URL(`file://${p}`),
  tmpdir = () => "/tmp",
  homedir = () => "/home",
  availableParallelism = () => navigator.hardwareConcurrency,
  cpus = () => Array.from({ length: navigator.hardwareConcurrency }, () => ({ model: "" })),
  createRequire = () => (what) => (what === "playwright" ? { chromium } : no(what));

// ---- node:fs: before the first page as it was; after it, what is written is a result
const TYPES = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", mp4: "video/mp4", json: "application/json", csv: "text/csv", txt: "text/plain", md: "text/markdown" },
  written = new Map();
const fs = (f, live) => (...a) => {
  const t = then(f);
  return t.live ? live(...a) : t.value;
};
export const existsSync = fs("existsSync", (p) => written.has(p)),
  readFileSync = fs("readFileSync", (p) => written.get(p) ?? no(`the file ${p}`)),
  readdirSync = fs("readdirSync", () => []),
  statSync = fs("statSync", (p) => ({ size: written.get(p)?.length ?? 0, mtimeMs: 0 })),
  mkdtempSync = fs("mkdtempSync", (p) => `${p}x`),
  mkdirSync = fs("mkdirSync", () => undefined),
  rmSync = fs("rmSync", () => undefined),
  symlinkSync = fs("symlinkSync", () => undefined),
  copyFileSync = fs("copyFileSync", () => undefined),
  utimesSync = fs("utimesSync", () => undefined),
  unlinkSync = fs("unlinkSync", () => undefined),
  appendFileSync = fs("appendFileSync", () => undefined),
  writeFileSync = fs("writeFileSync", (p, data) => {
    written.set(p, typeof data === "string" ? Buffer.from(data) : data);
    up({ type: "file", name: basename(p), blob: new Blob([data], { type: TYPES[extname(p).slice(1).toLowerCase()] ?? "text/plain" }) });
  });

// ---- node:child_process: ffmpeg, to make a film of pictures and to look at it again small and grey (walk.mjs film)
const grey = new Map();
export const execFileSync = (cmd, args = []) => {
    const t = then("execFileSync");
    if (!t.live) return t.value;
    const file = args[args.indexOf("-i") + 1];
    if (cmd === "ffmpeg" && args.includes("rawvideo") && grey.has(file)) return Buffer.concat(grey.get(file));
    no(`${cmd} ${args.join(" ").slice(0, 100)}`);
  },
  execSync = () => then("execSync").value ?? no("a shell"),
  spawnSync = () => then("spawnSync").value ?? { status: 1 },
  spawn = (cmd, args) => {
    if (cmd !== "ffmpeg" || !args.includes("image2pipe")) no(cmd);
    const file = args.at(-1), fps = Number(args[args.indexOf("-framerate") + 1]), small = Object.assign(document.createElement("canvas"), { width: 96, height: 54 }), g = small.getContext("2d", { willReadFrequently: true }), rows = [], on = {};
    grey.set(file, rows);
    let f, chain = Promise.resolve(), n = 0;
    const add = async (jpeg) => {
      const b = await createImageBitmap(new Blob([jpeg], { type: "image/jpeg" }));
      f ??= await makeFilm({ w: b.width & ~1, h: b.height & ~1, fps, name: basename(file), secs: JOB.secs ?? 20, mbps: JOB.mbps });
      await f.add(b);
      g.drawImage(b, 0, 0, 96, 54);
      b.close();
      const d = g.getImageData(0, 0, 96, 54).data, r = new Buffer(96 * 54);
      for (let i = 0; i < r.length; i++) r[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2];
      rows.push(r);
      up({ type: "progress", now: ++n, of: JOB.secs ? Math.round(JOB.secs * fps) : 0 });
    };
    return {
      stdin: { write: (j) => ((chain = chain.then(() => add(j))), true), end: () => (chain = chain.then(() => f?.end()).then(() => on.close?.(0))), once: (_, r) => r() },
      on(what, r) { on[what] = r; return this; },
    };
  };
export const deflateSync = () => no("zlib"), crc32 = () => no("zlib"), createHash = () => no("node:crypto"), createServer = () => no("a server");

// ---- esbuild: what it built is in the page already
export const build = async () => then("build").value ?? no("esbuild");

// ---- Playwright: a page is a frame in this one
let ids = 0;
class Page {
  #on = {};
  #asked = new Map();
  #scripts = [];
  #size = { width: 1280, height: 760 };
  constructor(o) {
    if (o?.viewport) this.#size = o.viewport;
  }
  on(what, f) { (this.#on[what] ??= []).push(f); return this; }
  setDefaultTimeout() {}
  async setViewportSize(s) { this.#size = s; if (this.frame) Object.assign(this.frame.style, { width: `${s.width}px`, height: `${s.height}px` }); }
  async addInitScript(f, arg) { this.#scripts.push(typeof f === "function" ? `(${f})(${JSON.stringify(arg) ?? ""})` : String(f)); }
  async goto(url) {
    opened = true;
    const [, path, query = "", hash = ""] = /^file:\/\/([^?#]*)(\?[^#]*)?(#.*)?$/.exec(url) ?? [], html = JOB.pages[path];
    if (html === undefined) no(url.slice(0, 200));
    this.frame?.remove();
    const f = (this.frame = document.createElement("iframe"));
    Object.assign(f.style, { width: `${this.#size.width}px`, height: `${this.#size.height}px`, border: 0, display: "block" });
    const ready = new Promise((ok) => {
      this.hear = (e) => {
        if (e.source !== f.contentWindow || !e.data?.desk) return;
        const m = e.data;
        if (m.type === "empty") f.contentWindow.postMessage({ desk: "page", html: html.replace(/<head>|<meta charset="?utf-8"?>/i, (x) => `${x}<script>${JOB.inPage}</script>${this.#scripts.map((s) => `<script>${s.replace(/<\/script/gi, "<\\/script")}</script>`).join("")}`) + `<script>parent.postMessage({desk:1,type:"written"},"*")</script>` }, "*");
        else if (m.type === "written") ok();
        else if (m.type === "answer") (m.error ? this.#asked.get(m.id)?.no(new Error(m.error)) : this.#asked.get(m.id)?.ok(m.value)), this.#asked.delete(m.id);
        else if (m.type === "pageerror") (this.#on.pageerror ?? [(x) => console.error("page error:", x.message)]).forEach((g) => g(new Error(m.text)));
        else if (m.type === "console") this.#on.console?.forEach((g) => g({ type: () => m.kind, text: () => m.text }));
        else up(m);
      };
      addEventListener("message", this.hear);
    });
    document.body.append(f);
    // (the desk keeps run.html: after some hours out of view it may not be read any more, desk.js)
    if (!parent.deskRun) f.src = `run.html${query}${hash}`;
    else { const d = f.contentDocument; d.open(); d.write(`<script>history.replaceState(null, "", ${JSON.stringify(`run.html${query}${hash}`).replace(/</g, "\\u003c")})<\/script>${parent.deskRun}`); d.close(); }
    await ready;
  }
  evaluate(f, arg) {
    const id = ++ids;
    return new Promise((ok, no) => {
      this.#asked.set(id, { ok, no });
      this.frame.contentWindow.postMessage({ desk: "ask", id, src: typeof f === "function" ? String(f) : `() => (${f})`, arg }, "*");
    });
  }
  async waitForFunction(f, arg, { timeout = 30000, polling = 100 } = {}) {
    // (held, for the owner's sake, for a quarter of an hour, it has not waited a quarter of an hour: of each turn no more than two seconds count)
    for (let waited = 0, last = performance.now(); ; ) {
      if (await this.evaluate(f, arg)) return;
      waited += Math.min(2000, performance.now() - last); last = performance.now();
      if (timeout && waited > timeout) throw new Error(`waited ${timeout / 1000} s for ${String(f).slice(0, 100)}`);
      await new Promise((r) => setTimeout(r, typeof polling === "number" ? polling : 50));
    }
  }
  waitForTimeout = (ms) => new Promise((r) => setTimeout(r, ms));
  async close() { this.frame?.remove(); removeEventListener("message", this.hear); }
}
const browser = { newPage: async (o) => new Page(o), newContext: async (o) => ({ newPage: async () => new Page(o), close: async () => {} }), close: async () => {}, version: () => navigator.userAgent };
export const chromium = { launch: async () => browser, executablePath: () => "chrome" },
  warm = async () => browser;
export default { join, resolve, dirname, basename, extname, existsSync, readFileSync, writeFileSync };

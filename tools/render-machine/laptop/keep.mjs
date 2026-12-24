// The same names as stand-ins.js, in Node, while a job is packed (pack.mjs): the script really asks Node, and what it is told is kept, up to
// the moment it opens its first page. Then that page is kept too, and it ends.
import * as cp from "node:child_process";
import * as F from "node:fs";
import { createRequire as real } from "node:module";
import * as esbuild from "esbuild";
export { Buffer } from "node:buffer";
export { basename, dirname, extname, join, relative, resolve } from "node:path";
export { fileURLToPath, pathToFileURL } from "node:url";
export { availableParallelism, cpus, homedir, tmpdir } from "node:os";
export { crc32, deflateSync } from "node:zlib";
export { createHash } from "node:crypto";
export { createServer } from "node:http";
const said = [],
  keep = (f, g) => (...a) => {
    try {
      const value = g(...a);
      said.push(value instanceof Uint8Array ? { f, b64: Buffer.from(value).toString("base64") } : { f, value: f === "statSync" ? { size: value.size, mtimeMs: value.mtimeMs } : f === "spawnSync" ? { status: value.status } : value });
      return value;
    } catch (e) {
      said.push({ f, error: String(e.message).slice(0, 500), code: e.code });
      throw e;
    }
  };
export const existsSync = keep("existsSync", F.existsSync), readFileSync = keep("readFileSync", F.readFileSync), readdirSync = keep("readdirSync", F.readdirSync), statSync = keep("statSync", F.statSync), mkdtempSync = keep("mkdtempSync", F.mkdtempSync),
  mkdirSync = keep("mkdirSync", (...a) => void F.mkdirSync(...a)), rmSync = keep("rmSync", (...a) => void F.rmSync(...a)), symlinkSync = keep("symlinkSync", (...a) => void F.symlinkSync(...a)), copyFileSync = keep("copyFileSync", (...a) => void F.copyFileSync(...a)),
  utimesSync = keep("utimesSync", (...a) => void F.utimesSync(...a)), unlinkSync = keep("unlinkSync", (...a) => void F.unlinkSync(...a)), appendFileSync = keep("appendFileSync", (...a) => void F.appendFileSync(...a)), writeFileSync = keep("writeFileSync", (...a) => void F.writeFileSync(...a)),
  execFileSync = keep("execFileSync", cp.execFileSync), execSync = keep("execSync", cp.execSync), spawnSync = keep("spawnSync", cp.spawnSync),
  spawn = () => { throw new Error("a program started before the first page cannot be packed"); },
  build = async (o) => {
    const r = await esbuild.build(o);
    said.push({ f: "build", value: { outputFiles: (r.outputFiles ?? []).map((x) => ({ path: x.path, text: "" })) } }); // (its text is in the page)
    return r;
  };
const scripts = [],
  page = {
    on: () => page, setDefaultTimeout() {}, setViewportSize: async () => {}, addInitScript: async () => {},
    async goto(url) {
      const path = /^file:\/\/([^?#]*)/.exec(url)?.[1];
      if (!path) throw new Error(`only a file can be packed, not ${url.slice(0, 100)}`);
      F.writeFileSync(process.env.DESK_KEEP, JSON.stringify({ said, pages: { [path]: F.readFileSync(path, "utf8") } }));
      process.exit(0);
    },
  },
  browser = { newPage: async () => page, newContext: async () => ({ newPage: async () => page }), close: async () => {} };
export const chromium = { launch: async () => browser, executablePath: () => "chrome" }, warm = async () => browser,
  createRequire = (u) => (what) => (what === "playwright" ? { chromium } : real(u)(what));
export const process = globalThis.process, finish = () => { console.error("it opened no page"); globalThis.process.exit(1); };

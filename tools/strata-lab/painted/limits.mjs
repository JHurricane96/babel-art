// Will every graphics chip take the page's drawing programs? WebGL promises 16 textures to the pixel stage of a program, 16 to its corner stage and 32 to both, and Direct3D,
// which draws for every browser on Windows, gives no more. The machines we check on give 32, so nothing here shows it when a program asks for too many: on Windows
// it is then not drawn at all (the ground was missing on the owner's laptop, 2026-12-23). So: count. Each stage of each program is linked with a bare partner, and the driver asked
// which textures are left in use.
//   node limits.mjs [PAGE.html] [--lite: as a phone draws it]   about half a minute; without a page it builds one
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { LAUNCH } from "../vista/harness/lib.mjs";
const HERE = dirname(fileURLToPath(import.meta.url)),
  dir = mkdtempSync(join(tmpdir(), "limits-")),
  lite = process.argv.includes("--lite"),
  given = process.argv.slice(2).find((a) => !a.startsWith("--")),
  file = given ? resolve(given) : join(dir, "p.html");
if (!given) execFileSync("node", [join(HERE, "build.mjs"), file, "--standalone"]);
const browser = await createRequire(import.meta.url)("playwright").chromium.launch(LAUNCH);
let bad = 0;
try {
  const page = await browser.newPage();
  await page.addInitScript(() => {
    window.programs = [];
    const P = WebGL2RenderingContext.prototype,
      attach = P.attachShader,
      link = P.linkProgram,
      on = new Map(),
      count = (g, vs, fs) => {
        const q = g.createProgram();
        for (const [t, s] of [[g.VERTEX_SHADER, vs], [g.FRAGMENT_SHADER, fs]]) {
          const h = g.createShader(t);
          g.shaderSource(h, s), g.compileShader(h);
          if (!g.getShaderParameter(h, g.COMPILE_STATUS)) return { why: g.getShaderInfoLog(h).slice(0, 160) };
          attach.call(g, q, h);
        }
        link.call(g, q);
        if (!g.getProgramParameter(q, g.LINK_STATUS)) return { why: g.getProgramInfoLog(q).slice(0, 160) };
        const names = [];
        let n = 0;
        for (let i = 0; i < g.getProgramParameter(q, g.ACTIVE_UNIFORMS); i++) {
          const u = g.getActiveUniform(q, i);
          if ([g.SAMPLER_2D, g.SAMPLER_3D, g.SAMPLER_2D_ARRAY, g.SAMPLER_2D_SHADOW, g.SAMPLER_CUBE].includes(u.type)) (n += u.size), names.push(u.name);
        }
        g.deleteProgram(q);
        return { n, names };
      };
    P.attachShader = function (q, s) {
      (on.get(q) ?? on.set(q, []).get(q)).push(s);
      return attach.call(this, q, s);
    };
    P.linkProgram = function (q) {
      const src = {};
      for (const s of on.get(q) ?? []) src[this.getShaderParameter(s, this.SHADER_TYPE) === this.FRAGMENT_SHADER ? "fs" : "vs"] = this.getShaderSource(s);
      const { vs, fs } = src,
        outs = new Map();
      // (what the pixel stage wants from the other, given it with nothing behind it)
      for (const m of fs.replace(/(#define|\/\/)[^\n]*/g, "").matchAll(/(\bflat\s+)?(?:\bvarying|\bin)\s+(?:highp |mediump |lowp )?(float|vec[234]|mat[34])\s+([^;(){}]+);/g)) for (const v of m[3].split(",")) if (!/\[\s*0\s*\]/.test(v)) outs.set(v.trim(), [m[1] ? "flat " : "", m[2]]);
      const bare = `#version 300 es\nprecision highp float;\n${[...outs].map(([v, [how, t]]) => `${how}out ${t} ${v};`).join("\n")}\nvoid main() { gl_Position = vec4(0.0); }`;
      window.programs.push({
        pixel: count(this, bare, fs),
        corner: count(this, vs, "#version 300 es\nprecision highp float; out vec4 o; void main() { o = vec4(1.0); }"),
        what: /float rocky/.test(fs) ? (/varying vec2 vRun/.test(fs) ? "water" : "land") : /cardC/.test(fs) ? "a far tree's picture" : /vFade/.test(fs) ? "a tree" : /vGrass/.test(fs) ? "grass" : /heaps/.test(fs) ? "the storm" : "another",
      });
      return link.call(this, q);
    };
  });
  await page.goto(`file://${file}?hold&w=240&h=330&seed=20261222&place=5${lite ? "&lite" : ""}`);
  await page.waitForFunction(() => window.painted?.ready() || /wrong/.test(document.getElementById("loading")?.textContent ?? ""), null, { timeout: 240000, polling: 250 });
  const r = await page.evaluate(() => (painted.draw(0), window.programs)),
    uncounted = r.filter((p) => p.pixel.why || p.corner.why);
  for (const p of r) if ((p.pixel.n ?? 0) > 16 || (p.corner.n ?? 0) > 16 || (p.pixel.n ?? 0) + (p.corner.n ?? 0) > 32) bad++, console.log(`BAD  ${p.what}: ${p.pixel.n} textures for a pixel, ${p.corner.n} for a corner (${p.pixel.names.join(" ")})`);
  const most = r.reduce((a, p) => ((p.pixel.n ?? 0) > (a.pixel.n ?? 0) ? p : a));
  if (lite && !r.some((p) => /picture/.test(p.what))) bad++, console.log("BAD  no far tree's picture among them");
  if (!bad) console.log(`ok   ${r.length} programs; the most a pixel reads is ${most.pixel.n} textures, in ${most.what} (16 allowed), a corner ${Math.max(...r.map((p) => p.corner.n ?? 0))}`);
  // (one that could not be counted might be the one: say so, and which textures it names)
  for (const p of uncounted) (bad++, console.log)(`BAD  does not compile: ${p.what}: ${(p.pixel.why ?? p.corner.why).replace(/\s+/g, " ").slice(0, 140)}`);
} finally {
  await browser.close();
  rmSync(dir, { recursive: true, force: true });
}
process.exit(bad ? 1 : 0);

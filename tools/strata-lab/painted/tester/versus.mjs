// One page of two versions, which asks of both by turns what a whole picture costs (whole.js): old, new, old, new. For the owner's phone, where nothing of ours runs unless they press it, and which slows as it grows hot, so that two tests one after another say nothing.
//   node tools/strata-lab/painted/tester/versus.mjs OLD-ROOT NEW-ROOT OUT.html --day=YYYYMMDD [--places=4] [--rounds=2] [--then=FILE: a trial (trial.ts) asked of the new one at the end] [--quick] [--seed-only: no address of ours in it, to try here: it starts by itself]
// (Each version runs in a frame of its own that is there only while it is asked, so that the phone never holds two. What it finds is kept in the page's database under `tests`, `what: "versus"`, after every turn.)
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const HERE = dirname(fileURLToPath(import.meta.url)), [oldRoot, newRoot, out] = process.argv.slice(2).filter((a) => !a.startsWith("--")), opt = (k, d) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d, dir = mkdtempSync(join(tmpdir(), "versus-"));
const page = (root, name) => { const f = join(dir, `${name}.html`); execFileSync("node", [join(resolve(root), "tools/strata-lab/painted/build.mjs"), f, "--standalone", `--day=${opt("day", "20261230")}`], { stdio: ["ignore", "ignore", "inherit"] }); return readFileSync(f).toString("base64"); };
const commit = (root) => execFileSync("git", ["-C", root, "rev-parse", "--short", "HEAD"], { encoding: "utf8" }).trim();
// What is put at the end of a version's page: it waits till that is up, asks, and tells the page round it.
const asked = (does) => Buffer.from(`<script>(async () => { const wait = (ms) => new Promise((f) => setTimeout(f, ms)), tell = (m) => parent.postMessage(JSON.parse(JSON.stringify(m)), "*"), say = (t) => tell({ say: t }), t0 = performance.now(); ${process.argv.includes("--quick") ? "globalThis.heatQuick = true; " : ""}try { let P; while (!((P = globalThis.painted) && P.ready?.())) await wait(200); const ready = Math.round((performance.now() - t0) / 1000); ${does} P.renderer.forceContextLoss?.(); } catch (e) { tell({ failed: String(e?.stack ?? e).slice(0, 400) }); } })();</script>`).toString("base64");
const WHOLE = `const WHOLE = async (P, O) => { ${readFileSync(join(HERE, "whole.js"), "utf8")} }; tell({ done: { ready, graphics: P.info?.(), ...JSON.parse(await WHOLE(P, { n: ${opt("places", 4)}, warm: ${opt("warm", 40)}, each: ${opt("each", 50)}, say: (k) => say("place " + k) })) } });`;
const THEN = opt("then", "") && `const THEN = (() => { ${readFileSync(resolve(opt("then", "")), "utf8").replace("export default", "return")} })(); await THEN(P, say, async (o) => (tell({ keep: o }), true)); tell({ done: {} });`;
writeFileSync(out, `<title>Vista: today's and tonight's on this phone</title>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<style>:root { color-scheme: dark; } html, body { height: 100%; margin: 0; background: #14171a; color: #ece6d8; font: 15px/1.45 system-ui, sans-serif; } body { display: flex; flex-direction: column; } #room { flex: 1; min-height: 0; } iframe { width: 100%; height: 100%; border: 0; display: block; }
#bar { padding: 12px 16px calc(12px + env(safe-area-inset-bottom)); display: flex; gap: 12px; align-items: center; } #say { flex: 1; min-width: 0; } button { font: inherit; padding: 10px 18px; border-radius: 8px; border: 1px solid #e8b35e; background: none; color: inherit; } button[hidden] { display: none; }</style>
<div id="room"></div><div id="bar"><div id="say" role="status">Draws both versions by turns, some ${opt("minutes", 7)} minutes. Please keep this page open and the screen on.</div><button id="go">Start</button></div>
<script type="text/plain" id="old">${page(oldRoot, "old")}</script><script type="text/plain" id="new">${page(newRoot, "new")}</script>
<script type="text/plain" id="whole">${asked(WHOLE)}</script>${opt("then", "") ? `<script type="text/plain" id="then">${asked(THEN)}</script>` : ""}
<script>
const $ = (id) => document.getElementById(id), say = (t) => void ($("say").textContent = t), rest = (ms) => new Promise((f) => setTimeout(f, ms)), text = (id) => new TextDecoder().decode(Uint8Array.from(atob($(id).textContent), (c) => c.charCodeAt(0)));
const began = Date.now(), out = { what: "versus", old: "${commit(oldRoot)}", new: "${commit(newRoot)}", day: ${opt("day", "20261230")}, turns: [], agent: navigator.userAgent, screen: [innerWidth, innerHeight, devicePixelRatio] };
const keep = async (o = out, k = 0) => { try { const db = await Promise.race([window.claude?.use?.("db"), rest(8000)]); if (db) return await db.doc("tests/" + (began + k)).set({ ...o, at: new Date().toISOString() }), true; } catch (e) { console.warn(e); } return false; };
// (by messages only: where this page is shown, a frame in it may be as closed to it as a stranger's)
function ask(which, what, name) {
  const f = document.createElement("iframe"); let first = 0, saved = false;
  return new Promise((ok, no) => {
    const late = (s, why) => (clearTimeout(first), (first = setTimeout(() => no(new Error(why)), s * 1000))), hear = async (e) => { if (e.source !== f.contentWindow) return; const m = e.data; if (m?.say) say(m.say.startsWith("Testing") || m.say.startsWith("Saved") || m.say.startsWith("Not saved") ? m.say : name + ", " + m.say), late(240, "silent for four minutes"); else if (m?.keep) saved = await keep(m.keep, 1); else if (m?.done) ok({ ...m.done, saved }); else if (m?.failed) no(new Error(m.failed)); };
    addEventListener("message", hear); late(300, "not ready after five minutes"); f.srcdoc = text(which) + text(what); $("room").replaceChildren(f);
  }).finally(() => (clearTimeout(first), f.remove()));
}
$("go").onclick = async () => { $("go").hidden = true; const awake = await navigator.wakeLock?.request?.("screen").catch(() => undefined), n = ${opt("rounds", 2)} * 2, all = n + ${+!!opt("then", "")}; let saved = false;
  for (let k = 0; k < n; k++) { const name = "Part " + (k + 1) + " of " + all, which = k % 2 ? "new" : "old"; say(name + ", getting ready"); try { out.turns.push({ which, ...(await ask(which, "whole", name)) }); } catch (e) { out.turns.push({ which, failed: String(e) }); } saved = await keep(); await rest(1500); }
  if (all > n) { const name = "Part " + all + " of " + all; say(name + ", getting ready"); try { const a = await ask("new", "then", name); out.then = a.saved ? "saved" : "not saved"; } catch (e) { out.then = String(e); } saved = await keep(); }
  const mean = (w) => { const l = out.turns.filter((t) => t.which === w && t.mid); return l.length ? (l.reduce((s, t) => s + t.mid, 0) / l.length).toFixed(0) + " ms a picture" : "did not run"; };
  say((saved ? "Saved. " : "Done, but NOT saved: a picture of this line helps. ") + "Today's version " + mean("old") + ", tonight's " + mean("new") + "."); void awake?.release?.(); window.done = out; };
${process.argv.includes("--seed-only") ? '$("go").click();' : ""}
</script>
`);
console.log(`${out}: ${(readFileSync(out).length / 1e6).toFixed(1)} MB; old ${commit(oldRoot)}, new ${commit(newRoot)}`);

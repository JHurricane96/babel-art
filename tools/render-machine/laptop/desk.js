{
const $ = (id) => document.getElementById(id), el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter((k) => k != null)); return e; };
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
// (told to Claude with the rest, so that it can see when a new version of this page has come to a computer)
const APP = 11, LOADED = new Date().toISOString(), LOG = 100000, blob = (id) => "/_blob/" + id;
/** When this tab was last in view: its leave to read files lasts some three hours from then (`reach`), and new versions of the page come only then. */
let seen = document.hidden ? null : LOADED;
document.addEventListener("visibilitychange", () => { seen = new Date().toISOString(); if (db) beat(); });
const came = new Map(); // (which job came first: what the senders write as their time is not to be relied on)
let me = store.get("desk-me"); if (!me) store.set("desk-me", (me = "d" + Math.random().toString(36).slice(2, 12)));
let db = null, assets = null, jobs = [], presets = [], ready = false, presetsKnown = false, room = null, asking = false, slowly = 0, on = false, used = !!store.get("desk-used"), run = null, shown = null, trying = false, shut = null, elsewhere = false, before = [], told = "";

// ---- Time. Out of view, a page's own timers go once a minute at last, and what the database has to tell comes as late; a worker's go on.
const waits = new Map(); let clock = null, ticks = 0;
try {
  clock = new Worker(URL.createObjectURL(new Blob(["onmessage = ({ data: [id, ms] }) => setTimeout(() => postMessage(id), ms);"], { type: "text/javascript" })));
  clock.onmessage = ({ data: id }) => { const f = waits.get(id); waits.delete(id); f?.(); };
  clock.onerror = () => { clock = null; for (const f of waits.values()) setTimeout(f, 0); waits.clear(); };
} catch {}
const later = (f, ms) => { if (!clock) return void setTimeout(f, ms); const id = ++ticks; waits.set(id, f); clock.postMessage([id, ms]); };
const sleep = (ms) => new Promise((f) => later(f, ms)), every = (ms, f) => { let on = true; const go = () => { if (!on) return; f(); later(go, ms); }; later(go, ms); return () => (on = false); };

// ---- This computer
const card = (() => {
  try {
    const gl = document.createElement("canvas").getContext("webgl2", { powerPreference: "high-performance" });
    if (!gl) return "";
    const x = gl.getExtension("WEBGL_debug_renderer_info"), name = String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return name;
  } catch { return ""; }
})();
const cardName = /ANGLE \([^,]*, ([^,(]*)/.exec(card)?.[1].trim() || card || "none found", slow = !card || /swiftshader|llvmpipe|intel|basic render/i.test(card);
const device = () => ({ id: me, card, browser: navigator.userAgent, processors: navigator.hardwareConcurrency ?? 0, screen: `${screen.width}x${screen.height} at ${devicePixelRatio}` });

// ---- Does somebody else draw on this card? Whoever plays with Vista here is not to be disturbed. Nothing tells one page of another, but the card answers a tiny question late while it has another's picture in hand:
// on the owner's laptop (2026-12-24) free one in ten took more than 1.2 ms; with another picture of 9 ms, 58 times a second, one in four more than 4.9. (How long a fixed picture takes says nothing: a rested card is six times slower.)
const LOOK = 20000, CALM = 10000; // (how often a job is held to ask, and how often it is asked whether the card is free again: three times in a row)
let pixel = null, best = Infinity;
function question() {
  if (pixel && !pixel.gl.isContextLost()) return pixel;
  const gl = Object.assign(document.createElement("canvas"), { width: 16, height: 16 }).getContext("webgl2", { powerPreference: "high-performance", antialias: false });
  return (pixel = gl && { gl, to: new Uint8Array(4), n: 0 });
}
/** Of thirty questions, how many are answered late. */
async function late() {
  const q = question(), took = [];
  if (!q) return 0;
  for (let i = 0; i < 31; i++) {
    const t = performance.now();
    q.gl.clearColor((q.n++ % 7) / 7, 0, 0, 1); q.gl.clear(q.gl.COLOR_BUFFER_BIT); q.gl.readPixels(0, 0, 1, 1, q.gl.RGBA, q.gl.UNSIGNED_BYTE, q.to);
    if (i) took.push(performance.now() - t);
    await sleep(6);
  }
  best = Math.min(best, took.slice().sort((a, b) => a - b)[15]);
  return took.filter((t) => t > Math.min(4, Math.max(2, 3 * best))).length / took.length;
}
/** Three times within three seconds: once may be chance, or the card putting away what the last job left. `seen` keeps the first answer, for the job's document. */
async function taken(seen = []) {
  for (let i = 0; i < 3; i++) { if (i) await sleep(1000); const l = await late(); if (!i) seen.push(Math.round(l * 100)); if (l < 0.25) return false; }
  return true;
}

// ---- What it says
const mins = (s) => (s < 90 ? `${Math.round(s)} s` : `${(s / 60).toFixed(1).replace(/\.0$/, "")} min`);
const say = (t) => { if (t !== told) $("state").textContent = told = t; };
function state() {
  if (!db) return;
  $("power").disabled = !ready; $("power").textContent = on ? "Pause" : run ? "Resume" : used ? "Resume" : "Use this computer"; $("power").classList.toggle("go", !on);
  const waiting = jobs.filter((j) => j.status === "waiting").length, else_ = jobs.find((j) => j.status === "running" && j.device?.id !== me);
  say(on && elsewhere ? "Waiting, since something else is using your graphics card. It goes on by itself soon after" : on && shut && !run && !jobs.some(can) ? "This page can no longer read its files, only jobs sent another way. Load it again, and it goes on by itself" : run ? (on ? `Drawing on ${cardName}` : "Paused: your graphics card is free. The job goes on from the same frame when you press Resume") : on ? (jobs.some(can) ? "Starting the next job…" : `Ready for jobs, on ${cardName}`) : else_ ? "Another computer is drawing" : used ? `Paused${waiting ? `, ${waiting} waiting` : ""}` : waiting ? `${waiting} ${waiting === 1 ? "job is" : "jobs are"} waiting for a computer` : "No jobs waiting");
  $("foot").textContent = (room ? `Storage: ${room.usedMB} of ${room.ofMB} MB used${room.usedMB > 0.85 * room.ofMB ? ", nearly full: delete what is done and not needed" : ""}. ` : "") + (slow ? `This browser draws with: ${cardName}. That is not a fast card. On a laptop with two, set the browser to “High performance” in Windows (Settings, System, Display, Graphics) and start it again. ` : "") + (on ? "Keep the laptop plugged in and set not to sleep (this page cannot keep it awake), and leave this tab open. It draws in the background too, but speed tests count only while you can see it." : "");
}
const line = (j) => ({ waiting: j.by ? `sent by ${j.by}` : "waiting", running: run?.id === j.id && run.since && !run.asked ? "paused" : "being drawn", done: `${j.faults ? "found faults, " : ""}${mins(j.secs ?? 0)}${j.results?.length ? `, ${j.results.length} ${j.results.length === 1 ? "file" : "files"}` : ""}`, failed: "failed", stopped: "stopped" })[j.status] ?? j.status;
function lists() {
  const row = (j) => {
    const b = el("button", { className: "job", onclick: () => show(j.id) }, j.title || j.id, el("small", {}, j.status === "failed" || j.status === "stopped" || j.faults ? el("b", { className: "bad" }, line(j)) : line(j)));
    b.setAttribute("aria-current", String(shown === j.id));
    const x = el("button", { textContent: "Remove", onclick: () => sure(x, "Remove?", () => remove([j])) });
    return el("li", {}, b, j.status === "running" ? null : x);
  };
  const w = jobs.filter((j) => j.status === "waiting" || j.status === "running"), d = jobs.filter((j) => j.status !== "waiting" && j.status !== "running").reverse();
  $("waiting").replaceChildren(...(w.length ? w.map(row) : [el("li", { className: "quiet" }, "No jobs")]));
  $("done").replaceChildren(...(d.length ? d.map(row) : [el("li", { className: "quiet" }, "Nothing yet")]));
  $("clear").hidden = !d.length;
}
/** Ask by the button itself: a second press within four seconds does it. */
function sure(b, ask, f) {
  if (b.dataset.sure) return f();
  const was = b.textContent; b.dataset.sure = 1; b.textContent = ask;
  setTimeout(() => { delete b.dataset.sure; b.textContent = was; }, 4000);
}

// ---- The stage: what is being drawn, or what a job made
const stage = $("stage"), poster = stage.firstElementChild;
const fit = () => { if (run?.frame) run.frame.style.transform = `scale(${Math.min(stage.clientWidth / 1280, stage.clientHeight / 760)})`; };
const watch = new ResizeObserver(fit); watch.observe(stage);
const media = (r) => (r.type.startsWith("video/") ? el("video", { src: blob(r.id), controls: true, playsInline: true, loop: true }) : r.type.startsWith("image/") ? el("img", { src: blob(r.id), alt: r.name }) : null);
function put(r) { for (const e of [...stage.children]) if (e !== run?.frame && e !== poster) e.remove(); const m = r && media(r); poster.hidden = !!m || !!(run && shown === run.id); if (m) stage.append(m); if (run?.frame) run.frame.style.visibility = shown === run.id ? "visible" : "hidden"; }
function show(id) {
  shown = id;
  const j = jobs.find((x) => x.id === id), live = run && run.id === id;
  $("made").replaceChildren(); $("acts").replaceChildren(); $("bar").firstElementChild.style.width = live ? $("bar").firstElementChild.style.width : 0;
  if (!j) { $("title").textContent = "Nothing is being drawn"; $("log").textContent = ""; put(null); return lists(); }
  $("title").textContent = j.title || j.id;
  $("note").textContent = live ? (run.of ? `${run.now} of ${run.of}` : "Getting ready…") : [line(j), j.error, j.device?.card && j.status !== "waiting" ? `on ${/ANGLE \([^,]*, ([^,(]*)/.exec(j.device.card)?.[1].trim() ?? j.device.card}` : "", j.unseen || j.paused || j.shared ? `it was ${[j.paused && "paused", j.unseen && "out of view", j.shared && "sharing the card with something else"].filter(Boolean).join(" and ")} for a while, so do not go by its times` : ""].filter(Boolean).join("; ");
  $("log").textContent = live ? run.log : j.log ?? "";
  if (live) $("acts").append(el("button", { textContent: "Stop this job", onclick: () => end("stopped") }));
  else if (j.status !== "waiting" && j.status !== "running") $("acts").append(el("button", { textContent: "Run it again", onclick: () => add(j) }));
  const files = live ? run.results : j.results ?? [], seen = files.filter((r) => /^(video|image)\//.test(r.type));
  put(live ? null : seen[0]);
  if (files.length > 1 || (files.length && !seen.length)) $("made").append(...files.map((r) => { const m = media(r); if (m) m.controls = false; return el("button", { onclick: () => (m ? put(r) : read(r)) }, m, el("span", {}, r.name)); }));
  lists();
}
async function read(r) { try { $("log").textContent = await (await fetch(blob(r.id))).text(); } catch { $("log").textContent = `${r.name} could not be read.`; } }

// ---- Jobs
const ref = (id) => db.doc(`jobs/${id}`), partsOf = (j) => Array.from({ length: j.parts ?? 0 }, (_, i) => `code/${j.packed}-${i}`);
const add = (from) => { const { title, code, parts, packed, minutes, timed } = from, id = `${new Date().toISOString().replace(/\D/g, "").slice(0, 14)}-${Math.random().toString(36).slice(2, 6)}`; return ref(id).set({ title, ...(parts ? { parts, packed } : { code }), minutes: minutes ?? 20, timed: !!timed, by: "you", at: new Date().toISOString(), status: "waiting" }).then(() => show(id)).catch((e) => say(`That job could not be added: ${e.message ?? e.code}`)); };
/** Take jobs away with their files, but no file that another job or a button still uses. The files go first: a job whose files could not all go stays, to be tried again. */
async function remove(list) {
  if (!assets || !presetsKnown || !ready) return false;
  const gone = new Set(list.map((j) => j.id)), filesOf = (j) => [j.code, ...partsOf(j), j.parts && `programs/${j.packed}`, ...(j.results ?? []).map((r) => r.id)].filter(Boolean);
  let all = true;
  for (const j of list) {
    // (asked for each anew: a job may have come meanwhile that uses the same)
    const used = new Set([...jobs.filter((x) => !gone.has(x.id)), ...presets].flatMap(filesOf));
    try {
      for (const id of new Set(filesOf(j))) if (!used.has(id)) await (/^(code|programs)\//.test(id) ? db.doc(id).delete() : assets.delete(id));
      await ref(j.id).delete();
      jobs = jobs.filter((x) => x.id !== j.id);
    } catch (e) { all = false; say(`Not removed: ${e.message ?? e.code}`); if (e.code === "rate_limited" || e.code === "resource_exhausted") break; }
  }
  if (gone.has(shown) && !jobs.some((j) => j.id === shown)) show(null);
  await storage(); beat();
  return all;
}
/** Jobs whose senders have marked them `clear: true` (they have what they wanted of them) go by themselves, some at a time, and not the one that is being looked at. While others are drawn, too: it costs the card nothing, and
 *  when jobs came one upon another there was no "between" for an hour, and the storage ran full (2026-12-25). Only beside a speed test it waits, unless there is little room left. One that still waits is taken back so (`can`). */
let sweeping = null, rest = 0;
const tight = () => room && room.usedMB > 0.8 * room.ofMB;
function sweep(now = false) {
  if (sweeping || !on || !presetsKnown || !ready || (!now && performance.now() < rest) || (run?.job.timed && !tight() && !now)) return sweeping;
  const spent = jobs.filter((j) => j.clear === true && ["waiting", "done", "failed", "stopped"].includes(j.status) && j.id !== shown && j.id !== run?.id).slice(0, 5);
  if (!spent.length) return null;
  return (sweeping = remove(spent).then((all) => { if (!all) rest = performance.now() + 60000; }).catch(() => {}).finally(() => (sweeping = null)));
}
/** A program that came in parts goes with the last job that used it (`remove`). But a job's document may have been deleted by hand, or none ever came: then it goes two hours after its job went, or after a day if it never had one (its job may still come). What programs there are says
 *  `programs/HASH` { at, parts, what, and here `job`: one that used it }, which pack.mjs makes and which is sent with the parts (to look through `code` itself would mean to load it all); if it was not sent, it is written here from the job. Programs from before
 *  2026-12-29 10:00 UTC have none and are not touched: whether they may go is for people to say. Since when a program is without a job is kept here, not read from `at`: it may have been packed long before it was sent. */
const ALONE = 864e5, LEFT = 72e5, TIDY = 600000;
const known = async (id, j) => { if (!j.parts || id < "20261229-10") return; const d = db.doc(`programs/${j.packed}`), is = await d.get(); if (!is.exists) await d.set({ at: new Date().toISOString(), parts: j.parts, what: j.title ?? id, job: id }); else if (!is.data().job) await d.update({ job: id }); };
let tidying = false;
async function tidy() {
  if (tidying || !on || !ready || !presetsKnown || sweeping || run?.job.timed) return;
  tidying = true;
  try {
    for (const j of jobs) await known(j.id, j);
    const s = await Promise.race([db.collection("programs").get(), sleep(15000)]);
    if (s && !s.metadata.fromCache) {
      const was = JSON.parse(store.get("desk-alone") ?? "{}"), alone = {};
      for (const d of s.docs) {
        const { at, parts, job } = d.data(), key = `${d.id} ${at}`;
        if ([...jobs, ...presets].some((j) => j.packed === d.id)) continue;
        alone[key] = was[key] ?? Date.now();
        if (Date.now() - alone[key] < (job ? LEFT : ALONE)) continue;
        // (asked for anew: what this page was told of the jobs may be minutes old)
        const users = await Promise.race([db.collection("jobs").where("packed", "==", d.id).get(), sleep(15000)]);
        if (!users || users.metadata.fromCache || users.docs.length) continue;
        for (const p of [...partsOf({ packed: d.id, parts }), `programs/${d.id}`]) await db.doc(p).delete();
        delete alone[key];
      }
      store.set("desk-alone", JSON.stringify(alone));
    }
  } catch {} // (next time)
  tidying = false;
}
every(TIDY, tidy);
/** How much of the storage is used, for the page and, in desk/now, for Claude. */
async function storage() { try { const { usage } = await assets.list(); room = { usedMB: Math.round(usage.bytes / 1e6), ofMB: Math.round(usage.maxBytes / 1e6) }; state(); } catch {} }
$("clear").onclick = () => sure($("clear"), "Press again to delete them all", () => void remove(jobs.filter((j) => j.status !== "waiting" && j.status !== "running")));
const line_up = () => { for (const j of jobs) if (j.status === "waiting" && !came.has(j.id)) came.set(j.id, Date.now()); };
/** Ask for jobs that wait, rather than be told. */
async function ask() {
  if (!on || run || trying || !ready || asking || elsewhere) return;
  asking = true;
  try {
    const s = await Promise.race([db.collection("jobs").where("status", "==", "waiting").get(), sleep(15000)]);
    if (s?.docs.length) {
      const got = new Map(s.docs.map((d) => [d.id, { id: d.id, ...d.data() }]));
      jobs = [...jobs.filter((j) => !got.has(j.id)), ...got.values()].sort((a, b) => String(a.at ?? a.id).localeCompare(String(b.at ?? b.id)));
      line_up(); lists(); state(); next();
    }
    slowly = 0;
  } catch (e) { slowly = e.code === "resource_exhausted" ? 12 : 3; }
  asking = false;
}
async function next() {
  if (!on || run || trying || !ready || !assets || elsewhere || !jobs.some(can)) return;
  trying = true;
  try {
    if (await taken((before = []))) { elsewhere = true; state(); beat(); }
    if (on && !elsewhere) for (const j of jobs.filter(can).sort((a, b) => (came.get(a.id) ?? 0) - (came.get(b.id) ?? 0))) {
      if (!(await ref(j.id).acquire({ holder: me, ttlMs: 60000 })).acquired) continue;
      const now = (await ref(j.id).get()).data();
      if (!now || (now.status ?? "waiting") !== "waiting" || now.clear === true) continue;
      await begin(j.id, now);
      break;
    }
  } catch (e) { say(`A job could not be started: ${e.message ?? e.code}`); later(next, 15000); }
  trying = false;
}
/** What a frame begins with (run.html), kept from when this page was loaded: later it may not be read any more. The jobs' own frames take it from here as well (stand-ins.js). */
(async () => { for (let i = 0; !window.deskRun && i < 50; i++) { try { const a = await fetch("run.html"); if (a.ok) window.deskRun = await a.text(); } catch {} if (!window.deskRun) await sleep(3000); } })();
function fill(frame) {
  if (!window.deskRun) return void (frame.src = "run.html");
  const d = frame.contentDocument;
  d.open(); d.write(`<script>history.replaceState(null, "", "run.html")</script>${window.deskRun}`); d.close();
}
/** A job's page: from the database, in parts (pack.mjs), which can be read as long as this tab is open; or a file. */
async function page(job) {
  if (!job.parts) { const a = await fetch(blob(job.code)); if (!a.ok) throw new Error(String(a.status)); return a.text(); }
  const all = [];
  for (const p of partsOf(job)) { const d = await db.doc(p).get(); if (!d.exists) throw new Error(`${p} is not there`); all.push(Uint8Array.from(atob(d.data().d), (c) => c.charCodeAt(0))); }
  return new Response(new Blob(all).stream().pipeThrough(new DecompressionStream("gzip"))).text();
}
/** What the server answers for a file that is certainly there (a button's), and for a part of this page. claude.ai lets a tab read its files for some three hours after it was last in view; after that each is "404",
 *  though the list of jobs and the keeping of results go on, and jobs that came in parts are drawn as ever. Only the owner can help, by looking at the tab or loading it anew. */
const answer = async (url) => { const c = new AbortController(); try { return (await Promise.race([fetch(url, { cache: "no-store", signal: c.signal }), sleep(20000)]))?.status ?? 0; } catch { return 0; } finally { c.abort(); } };
const reach = async () => ({ file: presets[0]?.code ? await answer(blob(presets[0].code)) : 200, page: await answer("run.html") });
/** No file can be read: the job goes back into the line as it was, and until files can be read again only those are taken that came in parts. */
async function hold(r, how) {
  if (r.over) return;
  r.over = true; r.lease?.(); r.frame?.remove(); shut = how;
  for (let i = 0; i < 5; i++) try { await ref(r.id).update({ status: "waiting", tries: r.job.tries ?? 0, now: 0, of: 0, log: "", error: "" }); break; } catch { await sleep(4000); }
  const j = jobs.find((x) => x.id === r.id); if (j) j.status = "waiting";
  run = null; if (shown === r.id) show(null);
  state(); beat(); later(ask, 300);
}
const can = (j) => j.status === "waiting" && j.clear !== true && (!shut || !!j.parts);
every(60000, async () => { if (!shut) return; const how = await reach(); if (how.file === 200) { shut = null; state(); beat(); ask(); } else if (how.file !== shut.file || how.page !== shut.page) { shut = how; beat(); }
  if (shut) for (const j of jobs) if (j.status === "waiting" && !can(j) && j.clear !== true && !j.why) { j.why = "files cannot be read now: send it in parts (packed, parts), or wait until the owner looks at the page"; ref(j.id).update({ why: j.why }).catch(() => {}); }
});
async function begin(id, job) {
  const r = (run = { id, job, log: "", results: [], files: Promise.resolve(), now: 0, of: 0, t0: performance.now(), unseen: document.hidden, note: 0, rest: 0, late: [...before] });
  await ref(id).update({ status: "running", started: new Date().toISOString(), device: device(), tries: (job.tries ?? 0) + 1, error: "", why: "", log: "", results: [] });
  shown = id; state(); beat(); known(id, job).catch(() => {});
  let html;
  // (a laptop's network comes and goes)
  for (let i = 0; html === undefined; i++) {
    try { html = await page(job); }
    catch (e) { if (run !== r) return; if (!job.parts && (i === 2 || i === 7)) { const how = await reach(); if (run !== r) return; if (how.file !== 200) return hold(r, how); } if (i === 7) return end("failed", `its code could not be fetched in eight tries (${e.message})`); r.log += `its code could not be fetched (${e.message}): again\n`; await sleep(2000 + 2000 * i); }
    if (run !== r) return;
  }
  r.html = html;
  r.lease = every(25000, () => {
    if (worked(r) > (job.minutes ?? 20) * 60) return void end("failed", `it was not through after ${job.minutes ?? 20} minutes`);
    ref(id).acquire({ holder: me, ttlMs: 60000 }).catch(() => {}); tell(); });
  r.frame = el("iframe", { title: "What is being drawn" }); Object.assign(r.frame.style, { width: "1280px", height: "760px" });
  stage.append(r.frame); fill(r.frame); fit(); show(id);
}
/** Hold the job for half a second now and then, and see whether somebody else is at the card. Not a speed test: it is asked after that. */
every(LOOK, async () => {
  const r = run;
  if (!r?.frame || !on || r.over || r.since || r.job.timed || elsewhere) return;
  r.asked = true; still(r);
  await sleep(200);
  const is = await taken(r.late);
  r.asked = false;
  if (run !== r || r.over || !on) return;
  if (is) { elsewhere = r.shared = true; state(); lists(); beat(); } else resume();
});
let calm = 0;
every(CALM, async () => {
  if (!elsewhere) return;
  if (on && (run || jobs.some(can))) { calm = (await late()) < 0.25 ? calm + 1 : 0; if (calm < 3 || !elsewhere) return; }
  calm = 0; elsewhere = false; if (run && on) resume();
  state(); lists(); beat(); ask();
});
/** Seconds it has been at it, without the pauses. */
const worked = (r) => (performance.now() - r.t0 - r.rest - (r.since ? performance.now() - r.since : 0)) / 1000;
/** How far the running job is, for Claude to read: only when there is something new. */
function tell() { const r = run; if (!r) return; const s = `${r.now}/${r.of} ${r.log.length}`; if (s === r.said) return; r.said = s; r.writing = (r.writing ?? Promise.resolve()).then(() => run === r && ref(r.id).update({ now: r.now, of: r.of, log: r.log.slice(-LOG) })).catch(() => {}); }
const TYPES = /^(image\/(png|jpeg|gif|webp)|video\/(mp4|webm)|text\/(csv|markdown|plain)|application\/json)$/;
async function keep(r, name, b) {
  const type = TYPES.test(b.type) ? b.type : "text/plain";
  for (let i = 0; ; i++)
    try { const a = await assets.upload(b, { type }); r.results.push({ name: String(name).slice(0, 120), id: a.id, bytes: a.sizeBytes, type }); if (run === r && shown === r.id) show(r.id); return; }
    catch (e) {
      // (full: make room and try again, rather than lose a film)
      if (e.code === "quota_or_state" && i < 6) { r.log += `(the storage is full: making room for ${name})\n`; await sweep(true); await sleep(3000); continue; }
      if (i < 3 && (e.code === "store_unavailable" || e.code === "rate_limited" || e.code === "upstream_error")) { await sleep(3000 * (i + 1)); continue; } r.log += `\n${name} could not be kept: ${e.message ?? e.code}\n`; r.lost = e.code === "quota_or_state" ? `the storage is full: ${name} could not be kept` : `${name} could not be kept`; return; }
}
addEventListener("message", (e) => {
  const r = run, m = e.data;
  if (!r?.frame || e.source !== r.frame.contentWindow || !m?.desk) return;
  if (m.type === "empty") { if (r.html) r.frame.contentWindow.postMessage({ desk: "page", html: r.html }, "*"); r.html = null; }
  else if (m.type === "log" || m.type === "pageerror") { r.log = (r.log + (m.type === "log" ? m.text : `page error: ${m.text}\n`)).slice(-LOG * 2); if (shown === r.id) { const p = $("log"), low = p.scrollHeight - p.scrollTop - p.clientHeight < 40; p.textContent = r.log; if (low) p.scrollTop = p.scrollHeight; } }
  else if (m.type === "progress") { r.now = m.now; r.of = m.of; if (shown === r.id && performance.now() - r.note > 200) { r.note = performance.now(); $("bar").firstElementChild.style.width = m.of ? `${(100 * m.now) / m.of}%` : 0; $("note").textContent = m.of ? `${m.now} of ${m.of}` : `${m.now}`; } }
  else if (m.type === "file" && m.blob instanceof Blob) r.files = r.files.then(() => keep(r, m.name, m.blob));
  else if (m.type === "done") r.files.then(() => end(m.error || r.lost ? "failed" : "done", m.error ? String(m.error).slice(0, 500) : r.lost, !m.ok));
});
async function end(status, error = "", faults = false) {
  const r = run; if (!r || r.over) return;
  const secs = Math.round(worked(r) * 10) / 10; r.over = true; r.lease?.(); r.frame?.remove();
  await r.files; await r.writing;
  if (r.job.timed && status !== "stopped") { await sleep(300); if (await taken(r.late)) r.shared = true; }
  const said = { status, error: error ?? "", ended: new Date().toISOString(), secs, paused: !!r.paused, log: r.log.slice(-LOG), results: r.results, unseen: r.unseen, shared: !!r.shared, late: r.late.slice(-60), faults };
  for (let i = 0; i < 5; i++) try { await ref(r.id).update(said); break; } catch { await sleep(4000); }
  const j = jobs.find((x) => x.id === r.id); if (j) Object.assign(j, said);
  run = null; if (shown === r.id) show(r.id);
  state(); later(ask, 300); await storage(); beat();
}
document.addEventListener("visibilitychange", () => { if (run && document.hidden) run.unseen = true; });

// ---- On and off. `desk/now` tells Claude whether a computer is there: written when something changes, and every three minutes
const beat = () => db.doc("desk/now").set({ app: APP, on, paused: used && !on, doing: run?.id ?? "", shut, elsewhere, loaded: LOADED, seen: document.hidden ? seen : new Date().toISOString(), ...room, at: new Date().toISOString(), ...device() }).catch(() => {});
$("power").onclick = () => { on = !on; used = true; store.set("desk-used", "1"); store.set("desk-on", on ? "1" : ""); elsewhere = false; calm = 0; if (run) on ? resume() : pause(); state(); beat(); if (on) again(); next(); };
/** Hold the running job between two frames. A speed test is put back in the line instead: it would measure the pause. */
function pause() {
  const r = run; r.paused = true;
  if (r.job.timed) { r.over = true; r.lease?.(); r.frame?.remove(); run = null; ref(r.id).update({ status: "waiting", tries: r.job.tries ?? 0, now: 0, of: 0, log: "" }).catch(() => {}); return show(null); }
  still(r);
}
const still = (r) => { r.since ||= performance.now(); r.frame?.contentWindow.postMessage({ desk: "pause", on: true }, "*"); };
function resume() { const r = run; if (r.since) r.rest += performance.now() - r.since; r.since = 0; r.frame?.contentWindow.postMessage({ desk: "pause", on: false }, "*"); }
/** Jobs this computer had begun when its page was closed or loaded anew: once more, but not for ever. */
function again() { for (const j of jobs) if (j.status === "running" && j.device?.id === me && run?.id !== j.id) ref(j.id).update((j.tries ?? 1) < 5 ? { status: "waiting" } : { status: "failed", error: "the page was closed while it was being drawn" }).catch(() => {}); }
every(180000, () => { if (on && db) beat(); });
let turn = 0; every(5000, async () => { if (slowly && ++turn % slowly) return; await ask(); sweep(); });

(async () => {
  const wait = setTimeout(() => say("Still connecting. This page works when it is opened on claude.ai by its owner."), 10000);
  [db, assets] = await Promise.all([window.claude?.use?.("db") ?? null, window.claude?.use?.("assets") ?? null]);
  if (!db) { clearTimeout(wait); return say("The list of jobs cannot be reached here. Open this page on claude.ai, signed in as its owner."); }
  if (!assets) say("Only the owner of this page can draw with it.");
  db.collection("presets").onSnapshot((s) => {
    if (!s.metadata.fromCache) presetsKnown = true;
    presets = s.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    $("now").hidden = !presets.length || !assets;
    $("presets").replaceChildren(...presets.map((p) => el("button", { onclick: () => add(p) }, p.title, p.note ? el("small", {}, p.note) : null)));
  }, () => {});
  db.collection("jobs").onSnapshot((s) => {
    const first = !ready;
    if (!s.metadata.fromCache) { clearTimeout(wait); ready = !!assets; }
    jobs = s.docs.map((d) => ({ id: d.id, ...d.data(), status: d.data().status ?? "waiting" })).sort((a, b) => String(a.at ?? a.id).localeCompare(String(b.at ?? b.id)));
    line_up();
    if (first && ready) { on = store.get("desk-on") === "1"; if (on) again(); storage().then(() => on && beat()); }
    if (shown && !(run && run.id === shown)) show(shown); else lists();
    state(); next();
  }, (e) => { clearTimeout(wait); say(`The list of jobs stopped answering (${e.code}). Load the page again.`); });
})();
}

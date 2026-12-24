// Goes into every page that a job opens on the laptop (pack.mjs), before anything of its own: takes what the job's script asks of the
// page (page.evaluate), and gives it `desk`: log, file (hand over a result) and film (make a video on the graphics card).
import { film } from "./video.js";
const up = (m) => parent.postMessage({ desk: 1, ...m }, "*"),
  asked = new Map();
window.__deskRun = async (id, f) => {
  try {
    const value = await f(asked.get(id));
    up({ type: "answer", id, value });
  } catch (e) {
    up({ type: "answer", id, error: String(e?.stack ?? e) });
  } finally {
    asked.delete(id);
  }
};
addEventListener("message", (e) => {
  if (e.source !== parent || e.data?.desk !== "ask") return;
  asked.set(e.data.id, e.data.arg);
  // (as a script of the page: a page of claude.ai may not use eval)
  const s = document.createElement("script");
  s.textContent = `__deskRun(${Number(e.data.id)}, (${e.data.src}))`;
  document.documentElement.append(s);
  s.remove();
});
addEventListener("error", (e) => up({ type: "pageerror", text: String(e.error?.stack ?? e.message) }));
addEventListener("unhandledrejection", (e) => up({ type: "pageerror", text: String(e.reason?.stack ?? e.reason) }));
for (const k of ["error", "warn"]) {
  const was = console[k].bind(console);
  console[k] = (...a) => (was(...a), up({ type: "console", kind: k === "warn" ? "warning" : k, text: a.map(String).join(" ").slice(0, 4000) }));
}

window.desk = { film, log: (...a) => up({ type: "log", text: a.join(" ") }), progress: (now, of) => up({ type: "progress", now, of }), file: (name, blob) => up({ type: "file", name, blob }) };

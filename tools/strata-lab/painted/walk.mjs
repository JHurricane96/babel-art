// Does the painted walk go on without a hitch? From outside, on one day's world:
//   way     walks by arithmetic (nothing drawn): how high the camera stands, how it turns, whether the land is always there in time
//   seams   draws the frame before and after each change-over (a grid laid anew, the origin moved) with nothing else moved: they must be the same
//   pops    at places along the walk, the wood as chosen 7 m back against the wood as chosen here, with nothing else moved: a tree that
//           changes its version, or comes in far off, must hardly show (where one does, or over --show=0.5: OUT-popN-was.png, -now.png)
//   look    walks without drawing and draws a picture every so often, to look at (--out=PATH, --every=1000 m, --n=9)
//   time    walks in real time, drawing: how long each frame takes, and which are late (only means something on a real card)
//   node walk.mjs way|seams|pops|look|time... [--seed=YYYYMMDD] [--place=N] [--pace=6] [--km=3] [--w=] [--h=] [--s=60] [--out=PATH]
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { LAUNCH } from "../vista/harness/lib.mjs";
const HERE = dirname(fileURLToPath(import.meta.url)),
  args = process.argv.slice(2),
  opt = (k, d) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d,
  what = args.filter((a) => !a.startsWith("--")),
  dir = mkdtempSync(join(tmpdir(), "painted-")),
  t0 = Date.now(),
  since = () => `${((Date.now() - t0) / 1000).toFixed(0)} s`;
execFileSync("node", [join(HERE, "build.mjs"), join(dir, "p.html"), "--standalone"]);
const browser = await createRequire(import.meta.url)("playwright").chromium.launch(LAUNCH);
let bad = 0;
const tell = (ok, t) => (console.log(`${ok ? "ok  " : "BAD "} ${t}`), ok || bad++);
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 760 } });
  page.on("pageerror", (e) => (bad++, console.error("page error:", e.message.slice(0, 600))));
  page.on("console", (m) => m.type() === "error" && (bad++, console.error(m.text().slice(0, 1600))));
  await page.goto(`file://${join(dir, "p.html")}?hold&w=${opt("w", what.includes("time") ? 1920 : 480)}&h=${opt("h", what.includes("time") ? 1080 : 270)}&seed=${opt("seed", "20261223")}&place=${opt("place", 1)}`);
  await page.waitForFunction(() => window.painted?.ready() || /wrong/.test(document.getElementById("loading").textContent), null, { timeout: 240000, polling: 250 });
  console.log(await page.evaluate(() => document.getElementById("loading").textContent || JSON.stringify(painted.marks)), "on", await page.evaluate(() => painted.info()), since());
  const pace = Number(opt("pace", 6));
  if (what.includes("way")) {
    const r = await page.evaluate(async ([pace, km, lean]) => {
      const dt = 1 / 30, P = painted, o = { frames: 0, low: 99, lowAt: 0, high: 0, turn: 0, turnAt: 0, tilt: 0, jump: 0, jumpAt: 0, seen: 0, shut: 0, worth: 0, room: 9e9, off: 0, waited: 0, sums: 0 }, rest = () => new Promise((f) => setTimeout(f, 4));
      P.lean.on = lean;
      P.walk(true, pace);
      P.pose(0);
      let w = P.where(), prev = w;
      const end = w.along + km * 1000;
      for (; w.along < end && o.frames < 400000; o.frames++) {
        P.step(dt);
        P.pose(dt);
        // (time stands still while the workers work: whether they are quick enough is asked of their own times below)
        while (P.busy()) { P.step(0); await rest(); }
        w = P.where();
        if (w.up < o.low) (o.low = w.up), (o.lowAt = w.day);
        o.high = Math.max(o.high, w.up);
        const t = Math.abs(Math.atan2(Math.sin(w.yaw - prev.yaw), Math.cos(w.yaw - prev.yaw))) / dt, j = Math.hypot(w.x - prev.x, w.z - prev.z) / dt;
        if (t > o.turn) (o.turn = t), (o.turnAt = w.day);
        o.tilt = Math.max(o.tilt, Math.abs(w.pitch - prev.pitch) / dt);
        if (j > o.jump) (o.jump = j), (o.jumpAt = w.day);
        if (o.frames % 30 === 0) { const v = P.view(); o.seen++; if (v.face > 0.3) o.shut++; o.worth += v.below + 0.35 * Math.min(4, v.ridges); }
        o.room = Math.min(o.room, w.room);
        o.off = Math.max(o.off, w.off);
        prev = w;
      }
      o.waited = P.notes.filter((n) => n.what === "waiting").length;
      o.laid = P.notes.filter((n) => n.what === "fine" || n.what === "middle").map((n) => [n.what, Math.round(n.ms)]);
      o.origins = P.notes.filter((n) => n.what === "origin").length;
      return o;
    }, [pace, Number(opt("km", 3)), !args.includes("--ahead")]);
    const deg = (a) => ((a * 180) / Math.PI).toFixed(1), v = 1.35 * pace;
    console.log(`walked ${opt("km", 3)} km at ${pace}x in ${r.frames} steps, ${r.laid.length} layings, ${r.origins} moves of the origin, ${since()}`);
    tell(r.low > 1.6, `camera never lower than ${r.low.toFixed(1)} m over the ground (at ${(r.lowAt / 1000).toFixed(2)} km), at most ${r.high.toFixed(1)}`);
    tell(r.turn < 0.24, `turns at most ${deg(r.turn)} degrees a second (at ${(r.turnAt / 1000).toFixed(2)} km), tilts at most ${deg(r.tilt)}`);
    tell(r.jump < v * 1.6 + 2, `moves at most ${r.jump.toFixed(1)} m/s (at ${(r.jumpAt / 1000).toFixed(2)} km), ${r.off.toFixed(1)} m off the way`);
    console.log(`     a slope close by fills the view ${((100 * r.shut) / r.seen).toFixed(0)}% of the time; what is to be seen is worth ${(r.worth / r.seen).toFixed(2)} (--ahead: with the head kept to the way)`);
    tell(r.room > 1100, `fine land always reaches ${Math.round(r.room)} m or more`);
    tell(!r.waited, `waited for land in ${r.waited} steps`);
    const fine = r.laid.filter((l) => l[0] === "fine").map((l) => l[1]), most = Math.max(0, ...fine);
    tell(most / 1000 < 384 / v, `a laying takes at most ${(most / 1000).toFixed(1)} s here; at this pace there are ${(384 / v).toFixed(0)} s between them`);
  }
  if (what.includes("seams")) {
    const r = await page.evaluate(async () => {
      const P = painted, c = document.getElementById("view"), t = document.createElement("canvas"), rest = () => new Promise((f) => setTimeout(f, 4));
      t.width = c.width; t.height = c.height;
      const g = t.getContext("2d", { willReadFrequently: true }),
        shot = () => (g.drawImage(c, 0, 0), g.getImageData(0, 0, t.width, t.height).data),
        apart = (a, b) => { let s = 0, m = 0, n = 0; for (let i = 0; i < a.length; i++) if (i % 4 < 3) { const d = Math.abs(a[i] - b[i]); s += d; if (d > m) m = d; if (d > 24) n++; } return { mean: +(s / a.length / 0.75).toFixed(3), most: m, over: +((100 * n) / a.length / 0.75).toFixed(3) }; },
        settle = () => { for (let i = 0; i < 5; i++) P.draw(0); return shot(); }, out = {}, keep = {};
      // walk on a little, so that a new laying and a new origin lie elsewhere than the old ones
      P.walk(true, 6);
      for (let i = 0; i < 30 * 45; i++) { P.step(1 / 30); P.pose(1 / 30); while (P.busy()) { P.step(0); await rest(); } }
      P.walk(false);
      P.set({ time: 5 });
      let a = settle();
      out["nothing"] = apart(a, (P.draw(0), shot()));
      keep.a = c.toDataURL();
      const o = P.origin();
      P.reorigin(1);
      P.draw(0);
      out["origin moved " + Math.round(Math.hypot(P.origin().x - o.x, P.origin().z - o.z)) + " m"] = apart(a, shot());
      keep.origin = c.toDataURL();
      out["the same, settled"] = apart(a, settle());
      a = settle();
      for (const gi of [0, 1]) {
        const p = P.lay(gi);
        let on = true; p.then(() => (on = false));
        while (on) { P.step(0); await rest(); }
        P.draw(0);
        out[gi ? "middle grid laid" : "fine grid laid"] = apart(a, shot());
        keep["grid" + gi] = c.toDataURL();
        a = settle();
      }
      // (what an ordinary step of the walk changes, to hold them against)
      P.walk(true, 6);
      for (let i = 0; i < 12; i++) P.step(1 / 30), P.draw(1 / 30);
      a = shot(); P.step(1 / 30); P.draw(1 / 30);
      out["an ordinary step"] = apart(a, shot());
      return { out, keep };
    });
    const step = r.out["an ordinary step"];
    for (const [k, v] of Object.entries(r.out)) tell(k === "an ordinary step" || v.mean < Math.max(0.35, step.mean * 0.6), `${k}: mean ${v.mean} of 255, most ${v.most}, ${v.over}% of it by more than 24`);
    if (opt("out", "")) for (const [k, u] of Object.entries(r.keep)) writeFileSync(`${opt("out")}-${k}.png`, Buffer.from(u.split(",")[1], "base64"));
    console.log(since());
  }
  if (what.includes("look") || what.includes("pops")) {
    const r = await page.evaluate(async ([every, n, look, pops, pace, show]) => {
      const P = painted, c = document.getElementById("view"), rest = () => new Promise((f) => setTimeout(f, 4)), out = [], t = document.createElement("canvas");
      t.width = c.width; t.height = c.height;
      const g = t.getContext("2d", { willReadFrequently: true }), shot = () => (g.drawImage(c, 0, 0), g.getImageData(0, 0, t.width, t.height).data);
      P.walk(true, pace);
      for (let i = 0; i < n; i++) {
        const to = P.where().along + every;
        while (P.where().along < to) { P.step(1 / 30); P.pose(1 / 30); while (P.busy()) { P.step(0); await rest(); } }
        const o = { km: P.where().day / 1000, trees: 0 };
        if (look) { for (let k = 0; k < 3; k++) P.draw(1 / 30); o.png = c.toDataURL(); }
        if (pops) {
          P.draw(0);
          P.wood().held = true;
          const from = P.where().along;
          while (P.where().along < from + 7.5) P.step(1 / 30), P.pose(1 / 30);
          for (let k = 0; k < 4; k++) P.draw(0);
          const a = shot().slice(), d0 = P.wood().drawn.slice(), was = c.toDataURL();
          P.wood().held = false;
          P.draw(0); P.draw(0); P.draw(0);
          const b = shot(), W = t.width, B = 8, m = new Map();
          let sum = 0, big = 0;
          for (let j = 0; j < a.length; j += 4) { const d = (Math.abs(a[j] - b[j]) + Math.abs(a[j + 1] - b[j + 1]) + Math.abs(a[j + 2] - b[j + 2])) / 3; sum += d; if (d > 20) { const p = j / 4, q = Math.floor((p % W) / B) + 1000 * Math.floor(p / W / B); m.set(q, (m.get(q) ?? 0) + 1); } }
          let at = 0;
          for (const [q, v] of m) if (v > big) (big = v), (at = q);
          if (big / (B * B) >= show) (o.was = was), (o.now = c.toDataURL());
          o.pop = { mean: sum / (a.length / 4), px: [...m.values()].reduce((x, y) => x + y, 0), block: big / (B * B), at: [(at % 1000) * B, Math.floor(at / 1000) * B], from: d0, to: P.wood().drawn.slice() };
        }
        out.push(o);
      }
      return out;
    }, [Number(opt("every", 1000)), Number(opt("n", 9)), what.includes("look"), what.includes("pops"), pace, Number(opt("show", 0.5))]);
    for (const [i, o] of r.entries()) {
      for (const k of ["was", "now"]) if (o[k]) writeFileSync(`${opt("out", "walk")}-pop${i}-${k}.png`, Buffer.from(o[k].split(",")[1], "base64"));
      if (o.png) writeFileSync(`${opt("out", "walk")}-${i}.png`, Buffer.from(o.png.split(",")[1], "base64"));
      if (o.pop) tell(o.pop.block < 0.5, `${o.km.toFixed(2)} km: the wood chosen anew changes ${o.pop.px} pixels by more than 20, at most ${(o.pop.block * 100).toFixed(0)}% of any 8 x 8 of them (at ${o.pop.at.join(", ")}); mean ${o.pop.mean.toFixed(3)}; trees near/middle/far ${o.pop.from.join("/")} to ${o.pop.to.join("/")}`);
    }
    console.log(since());
  }
  if (what.includes("time")) {
    const r = await page.evaluate(async ([pace, s]) => {
      const P = painted, gl = P.renderer.getContext(), px = new Uint8Array(4), all = [], n0 = P.notes.length;
      P.walk(true, pace);
      for (let i = 0; i < 40; i++) P.step(1 / 60), P.draw(1 / 60);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); // (the card has caught up)
      const until = performance.now() + s * 1000;
      let last = performance.now();
      while (performance.now() < until) {
        const t = performance.now(), dt = Math.min(0.1, (t - last) / 1000); last = t;
        const n = P.notes.length, c = P.busy();
        P.step(dt); const t1 = performance.now(); P.draw(dt); const t2 = performance.now(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const t3 = performance.now();
        all.push([t3 - t, t1 - t, t2 - t1, t3 - t2, c ? 1 : 0, P.notes.slice(n).map((x) => x.what).join("+")]);
        await new Promise((f) => setTimeout(f, 0));
      }
      return { all, notes: P.notes.slice(n0), where: P.where() };
    }, [pace, Number(opt("s", 60))]);
    const T = r.all.map((f) => f[0]), q = (a, k) => [...a].sort((x, y) => x - y)[Math.floor((a.length - 1) * k)] ?? 0, f1 = (x) => x.toFixed(1);
    console.log(`${T.length} frames at ${opt("w", 1920)}x${opt("h", 1080)}, ${pace}x, ${Math.round(r.where.along)} m walked: half take ${f1(q(T, 0.5))} ms, 99 in 100 under ${f1(q(T, 0.99))}, the longest ${f1(q(T, 1))}`);
    console.log(`  while land is made: half ${f1(q(r.all.filter((f) => f[4]).map((f) => f[0]), 0.5))}, longest ${f1(q(r.all.filter((f) => f[4]).map((f) => f[0]), 1))}; the layings: ${r.notes.filter((n) => n.ms).map((n) => `${n.what} ${(n.ms / 1000).toFixed(1)} s`).join(", ") || "none"}`);
    console.log("  the longest (all: step, draw, card):", [...r.all].map((f, i) => [i, ...f]).sort((a, b) => b[1] - a[1]).slice(0, 8).map((f) => `#${f[0]} ${f1(f[1])}: ${f1(f[2])}, ${f1(f[3])}, ${f1(f[4])}${f[6] ? ` (${f[6]})` : f[5] ? " (making)" : ""}`).join("; "));
    tell(q(T, 1) < 33.4, `no frame takes longer than a thirtieth of a second (${T.filter((t) => t > 33.4).length} do)`);
  }
} finally {
  await browser.close();
  rmSync(dir, { recursive: true });
}
process.exitCode = bad ? 1 : 0;

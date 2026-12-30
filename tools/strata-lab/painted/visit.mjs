// The painted page as a visitor has it: its own loop running, on a phone-shaped and a wide window, looked round, walked, paused,
// its weather and its place changed. Says what went wrong, and leaves a picture of each.
//   node visit.mjs OUT [--seed=YYYYMMDD] [--only=wide|phone] [--test: the test page, and something chosen from its "Show me"]
//     [--pause: only the space bar and Stop all]
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { LAUNCH } from "../vista/harness/lib.mjs";
const args = process.argv.slice(2),
  out = args.find((a) => !a.startsWith("--")) ?? "visit",
  seed = args.find((a) => a.startsWith("--seed="))?.slice(7) ?? "20261223",
  dir = mkdtempSync(join(tmpdir(), "painted-")),
  wait = (ms) => new Promise((f) => setTimeout(f, ms));
execFileSync("node", [join(dirname(fileURLToPath(import.meta.url)), "build.mjs"), join(dir, "p.html"), "--standalone", ...(args.includes("--test") ? ["--test"] : [])]);
let bad = 0;
const visit = async (w, h, touch) => {
  const browser = await createRequire(import.meta.url)("playwright").chromium.launch(LAUNCH),
    wrong = [],
    t0 = Date.now(),
    steps = [],
    done = (t) => steps.push(`${t} ${((Date.now() - t0) / 1000).toFixed(0)} s`),
    must = (ok, t) => ok || wrong.push(t);
  try {
    const p = await (await browser.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch })).newPage();
    p.on("pageerror", (e) => wrong.push(e.message));
    p.on("console", (m) => m.type() === "error" && wrong.push(m.text().slice(0, 300)));
    await p.goto(`file://${join(dir, "p.html")}?seed=${seed}&scale=0.35`);
    await p.waitForFunction(() => painted.ready(), null, { timeout: 150000 });
    done("ready");
    // (a click where the button is, at once: the usual way waits for several frames first, seconds each in software)
    const press = async (sel) => {
      // (a mouse that comes there wakes the bar, which hides when it has been still for a while)
      if (!touch) { const [x, y] = await p.evaluate((q) => { const r = document.querySelector(q).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, sel); await p.mouse.move(x - 3, y); await p.mouse.move(x, y); }
      const [x, y, own] = await p.evaluate((q) => { const e = document.querySelector(q), r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2; return [x, y, document.elementFromPoint(x, y) === e]; }, sel);
      must(own, `${sel} cannot be reached`);
      await p.mouse.click(x, y);
    };
    const at = () => p.evaluate(() => ({ ...painted.where(), says: document.getElementById("walk").textContent, wide: document.documentElement.scrollWidth, note: document.getElementById("loading").textContent, place: document.getElementById("place").textContent }));
    const a = await at();
    await p.mouse.move(w / 2, h / 3);
    await p.mouse.down();
    await p.mouse.move(w / 2 + 120, h / 3, { steps: 1 });
    await p.mouse.up();
    await wait(1200);
    const b = await at();
    must(Math.abs(b.yaw - a.yaw) > 0.05, "dragging does not turn the view");
    must(b.along === a.along, "it walks without being asked");
    // the space bar walks and stands still, also just after a button was clicked; "Stop all" stops all work, and a key, or any button, goes on with it
    {
      const now = () => p.evaluate(() => ({ ...painted.still(), says: document.getElementById("walk").textContent, all: document.getElementById("freeze").textContent }));
      await press('[data-pace="1"]');
      await p.keyboard.press("Space");
      const s1 = await now();
      must(s1.walking && s1.says === "Pause", `the space bar does not walk (the button says ${s1.says})`);
      await p.keyboard.press("Space");
      must(!(await now()).walking, "the space bar does not stop the walk");
      await p.keyboard.press("Space");
      await press("#freeze");
      await p.waitForFunction(() => painted.still().busy === 0, null, { timeout: 20000 }).catch(() => must(false, "the workers go on after Stop all"));
      const s2 = await now();
      await wait(2500);
      const s3 = await now();
      must(s3.frozen && s3.ticks === s2.ticks && s3.busy === 0, `Stop all does not stop all (${s3.ticks - s2.ticks} frames in 2.5 s, ${s3.busy} workers busy)`);
      must(s3.all === "Resume" && s3.says === "Walk", `after Stop all the buttons say ${s3.all} and ${s3.says}`);
      if (args.includes("--pause")) await p.screenshot({ path: `${out}-stopped-${w}.png` });
      await p.keyboard.press("Space");
      await p.waitForFunction((t) => painted.still().ticks > t, s3.ticks, { timeout: 20000 }).catch(() => must(false, "it does not go on after Stop all"));
      const s4 = await now();
      must(!s4.frozen && s4.walking && s4.all === "Stop all", "after Stop all it does not walk on as it did");
      await press("#freeze");
      await press("#walk");
      await wait(1500);
      must((await now()).walking, "Walk does not walk on after Stop all");
      await press("#walk");
      await wait(500);
      must(!(await now()).walking, "Pause does not stop the walk");
      done("space bar, stop all");
    }
    if (args.includes("--pause")) return void console.log(`${wrong.length ? "BAD " : "ok  "} ${w}x${h}: the space bar, and Stop all${wrong.length ? `: ${wrong.join(" | ")}` : ""} (${steps.join(", ")})`);
    await press("#walk");
    await press('[data-pace="30"]');
    await wait(7000);
    const c = await at();
    done("walked");
    must(c.along > b.along + 1 && c.says === "Pause", `Walk does not walk (${(c.along - b.along).toFixed(1)} m, the button says ${c.says})`);
    await press("#walk");
    await wait(5000);
    const d = await at();
    await wait(1000);
    const e = await at();
    must(e.along === d.along && e.says === "Walk", "Pause does not stop");
    await press('[data-weather="noon"]');
    await wait(1500);
    must((await p.getAttribute('[data-weather="noon"]', "aria-pressed")) === "true", "the weather's button does not show it is on");
    done("weather");
    await press("#next");
    await p.waitForFunction(() => painted.ready(), null, { timeout: 60000 });
    await wait(2500);
    const f = await at();
    done("next place");
    must(f.place !== a.place, "the next place is not another place");
    must(f.wide <= w, `the page is ${f.wide} px wide in ${w}`);
    must(!/wrong/.test(f.note), f.note);
    // the day's bar: on by a step, then a drag along it, which says what lies there and loads nothing till it is let go
    const day = () => p.evaluate(() => painted.day()), d0 = await day();
    await press('[data-by="100"]');
    await p.waitForFunction(() => painted.aim() === undefined, null, { timeout: 60000 });
    const d1 = await day();
    must(Math.abs(d1 - d0 - 100) < 5, `+100 m went on by ${(d1 - d0).toFixed(0)} m`);
    const [left, top, long, whole] = await p.evaluate(() => { const r = document.getElementById("day").getBoundingClientRect(); return [r.left, r.top + r.height / 2, r.width, Number(document.getElementById("day").getAttribute("aria-valuemax"))]; });
    await p.mouse.move(left + long * 0.8, top);
    await p.mouse.down();
    await p.mouse.move(left + long * 0.4, top - 30, { steps: 3 });
    const told = await p.evaluate(() => { const o = document.querySelector("#day output"), r = o.getBoundingClientRect(); return { text: o.textContent, seen: !o.hidden && r.left >= 0 && r.right <= innerWidth && r.top > 0, still: painted.aim() === undefined }; });
    must(told.seen && told.still && /, \d+\.\d km/.test(told.text), `while dragging the bar it says "${told.text}"${told.still ? "" : ", and is on its way already"}`);
    await p.mouse.up();
    await p.waitForFunction(() => painted.aim() === undefined && painted.ready(), null, { timeout: 90000 });
    const d2 = await day(), says = await p.getAttribute("#day", "aria-valuetext");
    must(Math.abs(d2 - whole * 0.4) < 40, `let go at ${(whole * 0.4 / 1000).toFixed(2)} km, came to ${(d2 / 1000).toFixed(2)}`);
    await wait(1500);
    must((await at()).place.split(",")[0] === says.split(",")[0], `the bar says ${says}, the page ${(await at()).place}`);
    if (!touch) {
      // (over the picture where there is a mouse: gone when that is still, there when it moves)
      await p.waitForFunction(() => getComputedStyle(document.querySelector(".seek")).opacity === "0", null, { timeout: 15000 }).catch(() => wrong.push("the day's bar stays over the picture"));
      await p.mouse.move(w / 2, h / 2);
      await p.waitForFunction(() => getComputedStyle(document.querySelector(".seek")).opacity === "1", null, { timeout: 15000 }).catch(() => wrong.push("the day's bar does not come back"));
    }
    done(`bar, to ${says}`);
    if (args.includes("--test")) {
      // (a keyboard's or a phone's way of choosing comes to the same)
      const shown = await p.evaluate(() => { const r = document.getElementById("show").getBoundingClientRect(); return r.width > 60 && r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; });
      must(shown, "the list of things to see is not wholly on the screen");
      await p.selectOption("#show", { label: "Windmill" });
      await p.waitForFunction(() => !painted.ready(), null, { timeout: 20000 });
      await p.waitForFunction(() => painted.ready(), null, { timeout: 90000 });
      await p.waitForFunction(() => painted.works.all.some((w) => w.turns.length), null, { timeout: 40000 }).catch(() => 0);
      await wait(2500);
      const g = await p.evaluate(() => ({ mill: painted.works.all.some((w) => w.turns.length), place: document.getElementById("place").textContent, more: document.querySelector("#show + button").disabled }));
      must(g.mill && !g.more, `asked for a windmill, came to ${g.place}`);
      must((await at()).wide <= w, "the page is wider than the screen now");
      done("windmill");
    }
    await p.screenshot({ path: `${out}-${w}.png` });
    console.log(`${wrong.length ? "BAD " : "ok  "} ${w}x${h}: turned ${(((b.yaw - a.yaw) * 180) / Math.PI).toFixed(0)} degrees, walked ${(c.along - b.along).toFixed(0)} m in 7 s, from ${a.place} to ${f.place}${wrong.length ? `: ${wrong.join(" | ")}` : ""} (${steps.join(", ")})`);
  } catch (e) {
    wrong.push(e.message);
    console.log(`BAD  ${w}x${h}: ${e.message.split("\n")[0]}; ${wrong.join(" | ")} (${steps.join(", ")})`);
  } finally {
    await browser.close();
  }
  bad += wrong.length;
};
const only = args.find((a) => a.startsWith("--only="))?.slice(7);
await Promise.all([only !== "wide" && visit(390, 780, true), only !== "phone" && visit(1280, 720, false)]);
rmSync(dir, { recursive: true });
process.exitCode = bad ? 1 : 0;

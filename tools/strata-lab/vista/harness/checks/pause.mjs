// Pause and play (the world; nothing drawn): in each mode, taken with its button (so the camera
// glides to the new view), at 1x, 6x and 30x, the page paused a moment into the glide, half way
// and after it, a second of paused frames stepped, then played on for a second. Flags the camera
// **lost** (not a number: the frame is blank, white, from then on; in Trail paused mid-glide the
// glide's speed limit was 0 / 0), the camera **moving while paused**, and the page cutting to a
// lost camera's view ("camera lost", the page's own safety net: something still lost it).
// About 15 s once warm.
//
//   run.mjs pause [seed=20261127] [from=3000]
export const page = (args) => `world:${args.seed ?? 20261127}`;

export default async ({ page, args, log }) => {
  const from = Number(args.from ?? 3000),
    bad = [];
  let n = 0;
  for (const speed of [1, 6, 30])
    for (const mode of ["trail", "follow", "turn", "auto"])
      for (const after of [2, 60, 300]) {
        const r = await page.evaluate(
          async ([from, speed, mode, after]) => {
            const v = window.vista,
              finite = (c) => [c.x, c.y, c.z, c.yaw].every(Number.isFinite);
            v.paused = false;
            v.speed = speed;
            v.setMode("auto");
            v.setS(from);
            while (v.building) await new Promise((r) => setTimeout(r, 100));
            for (let k = 0; k < 30; k++) v.step(1 / 30, false);
            // (Another mode from Auto, or Auto from Trail: a glide either way.)
            if (mode === "auto") document.querySelector('[data-mode="trail"]').click();
            for (let k = 0; k < (mode === "auto" ? 60 : 0); k++) v.step(1 / 30, false);
            document.querySelector(`[data-mode="${mode}"]`).click();
            for (let k = 0; k < after; k++) v.step(1 / 30, false);
            v.cuts();
            v.paused = true;
            const at = { ...v.state().cam };
            let moved = 0,
              lost = false;
            for (let k = 0; k < 30; k++) {
              v.step(1 / 30, false);
              const c = v.state().cam;
              lost ||= !finite(c);
              if (finite(c)) moved = Math.max(moved, Math.hypot(c.x - at.x, c.y - at.y, c.z - at.z));
            }
            v.paused = false;
            for (let k = 0; k < 30; k++) {
              v.step(1 / 30, false);
              lost ||= !finite(v.state().cam);
            }
            const safety = v.cuts().filter((c) => c.why === "camera lost").length;
            return { lost, moved, safety };
          },
          [from, speed, mode, after],
        );
        n++;
        const why = [r.lost && "camera lost", r.moved > 0.01 && `moved ${r.moved.toFixed(2)} m while paused`, r.safety && `the page cut to a lost camera's view ${r.safety}x`].filter(Boolean);
        if (why.length) bad.push(`${speed}x ${mode}, paused ${(after / 30).toFixed(1)} s into the glide: ${why.join(", ")}`);
      }
  log(`${n} pauses (1x, 6x, 30x; Trail, Follow, Turn, Auto; a moment, half way and after a glide): ${bad.length} bad`);
  for (const b of bad) log(`  ${b}`);
  return { ok: bad.length === 0, pauses: n, bad };
};

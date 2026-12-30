// The camera inside the land: nothing drawn, every frame of stretches of the walk at several
// speeds and in each camera mode, and in the seconds after seeks. The terrain is clipped 1 m in
// front of the camera (render.ts NEAR); where the ground as drawn (the terrain's patches,
// vista.groundUnder) stands above that plane, the rows below the ground's line there look into the
// land: a hole, or the land seen from underneath. Per frame, for 9 columns across the frame, the
// rows of the frame that do; flags any frame with a row or more, and the camera itself below the
// ground. Reports each run's frames, how many look into the land, in how many spells, the worst
// (rows, and how deep the camera is), where (m along the walk), and in which mode.
//
//   run.mjs underground [seed=20261127] [from=0] [runs=1:auto:400,6:auto:3000,30:auto:4000,100:auto:6000,6:trail:1500,6:follow:1500] [seeks=8]
//   (each run speed:mode:metres, from where the last ended; seeks of 2 km, 10 s watched after each)
export const page = (args) => `world:${args.seed ?? 20261127}`;

export default async ({ page, args, log }) => {
  const runs = String(args.runs ?? "1:auto:400,6:auto:3000,30:auto:4000,100:auto:6000,6:trail:1500,6:follow:1500")
      .split(",")
      .map((r) => r.split(":"))
      .map(([sp, mode, m]) => ({ speed: Number(sp), mode, dist: Number(m) })),
    seeks = Number(args.seeks ?? 8),
    t0 = Date.now(),
    results = [];
  await page.evaluate((from) => {
    const v = window.vista;
    v.paused = false;
    v.setMode("auto");
    v.setS(from);
  }, Number(args.from ?? 0));
  await page.waitForFunction(() => !window.vista.building, null, { timeout: 0, polling: 200 });
  // One frame stepped and measured, n times: [s, mode, rows inside the land (worst column), the
  // camera's height over the ground under it].
  const stepFrames = (n) =>
    page.evaluate((n) => {
      const v = window.vista,
        W = 980,
        H = 637,
        NEAR = 1,
        out = [];
      for (let f = 0; f < n; f++) {
        v.step(1 / 30, false);
        const c = v.camera(),
          fx = Math.sin(c.yaw),
          fz = Math.cos(c.yaw),
          rx = Math.cos(c.yaw),
          rz = -Math.sin(c.yaw),
          pts = [c.x, c.z];
        for (let k = 0; k <= 8; k++) {
          const l = ((k / 8 - 0.5) * W * NEAR) / c.F;
          pts.push(c.x + fx * NEAR + rx * l, c.z + fz * NEAR + rz * l);
        }
        const g = v.groundUnder(pts),
          h = (i) => (Number.isFinite(g[i * 2]) && g[i * 2 + 1] > 0 ? g[i * 2] : v.groundAt(pts[i * 2], pts[i * 2 + 1])[0]);
        let rows = 0;
        for (let i = 1; i <= 9; i++) rows = Math.max(rows, H - c.hz + ((h(i) - c.y) * c.F) / NEAR);
        const st = v.state();
        out.push([st.s, st.current, Math.max(0, Math.min(H, rows)), c.y - h(0)]);
      }
      return { out, building: !!v.building };
    }, n);
  const run = async (label, frames0, until) => {
    const ev = [];
    let frames = 0,
      bad = 0,
      spells = 0,
      inSpell = false,
      worst = null,
      stuck = 0,
      s0 = null,
      last = null;
    for (;;) {
      const r = await stepFrames(30);
      for (const [s, mode, rows, above] of r.out) {
        frames++;
        s0 ??= s;
        const inside = rows >= 1 || above < 0;
        if (inside) {
          bad++;
          if (!inSpell) {
            spells++;
            if (ev.length < 12) ev.push({ s: Math.round(s), mode, rows: Math.round(rows), above: +above.toFixed(2), frames: 1 });
          } else if (ev.length && ev[ev.length - 1].s !== undefined && spells <= 12) {
            const e = ev[ev.length - 1];
            e.frames++;
            e.rows = Math.max(e.rows, Math.round(rows));
            e.above = Math.min(e.above, +above.toFixed(2));
          }
          if (!worst || rows > worst.rows || (above < 0 && above < worst.above)) worst = { s: Math.round(s), mode, rows: Math.round(rows), above: +above.toFixed(2) };
        }
        inSpell = inside;
      }
      const s = r.out[r.out.length - 1][0];
      if (last !== null && Math.abs(s - last) < 0.01) {
        if (++stuck > 300) break;
        await new Promise((ok) => setTimeout(ok, 200));
      } else stuck = 0;
      last = s;
      if (until(s - s0, frames)) break;
    }
    results.push({ label, frames, bad, spells, worst });
    log(`${label.padEnd(22)} ${String(frames).padStart(6)} frames: ${bad} into the land (${spells} spells)${worst ? `, worst ${worst.rows} rows${worst.above < 0 ? `, camera ${-worst.above} m under the ground` : ""} at ${worst.s} m (${worst.mode})` : ""}`);
    for (const e of ev) log(`    ${String(e.s).padStart(6)} m  ${e.mode.padEnd(7)} ${String(e.frames).padStart(4)} frames, up to ${e.rows} rows, camera ${e.above} m over the ground`);
  };
  for (const { speed, mode, dist } of runs) {
    await page.evaluate(([speed, mode]) => {
      window.vista.speed = speed;
      window.vista.setMode(mode);
    }, [speed, mode]);
    await run(`${speed}x ${mode} ${dist} m`, 0, (m) => m >= dist);
  }
  for (let k = 0; k < seeks; k++) {
    await page.evaluate(() => {
      const v = window.vista;
      v.speed = 6;
      v.setMode("auto");
      v.setS(v.state().s + 2000);
    });
    await run(`seek ${k + 1} (6x auto)`, 0, (m, frames) => frames >= 300 * 6 / 6 && m > 30);
  }
  const bad = results.reduce((a, r) => a + r.bad, 0),
    frames = results.reduce((a, r) => a + r.frames, 0);
  log(`\n${frames} frames in ${((Date.now() - t0) / 1000).toFixed(0)} s: ${bad} look into the land`);
  return { ok: bad === 0, frames, bad, runs: results };
};

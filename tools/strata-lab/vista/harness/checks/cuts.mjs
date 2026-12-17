// The camera's cuts and jumps along a stretch of the walk (the world; nothing drawn): the walk
// stepped a frame at a time (1/30 s at the given speed) from `from` for `dist` metres, as a viewer
// would watch it at that speed, with Auto choosing the shots. Counts, per minute watched:
//   cuts     the camera cutting to another view, by why (see cut in main.ts)
//   jumps    the camera moving or turning faster than a glide in one frame without a cut: over
//            `move` m (beyond the party's own step) or `turn` degrees
//   whips    the camera turning over 30 degrees within a second watched, without a cut
// and the shortest and median time between cuts (s watched). Flags cuts closer together than
// `gap` s (the director holds a shot 20 s, or 12 s where it shows poorly), and any jump or whip.
// About 20 s for 3 km at 6x. The first run after the page loads differs a little from the next
// (the land is built at other moments as the party waits for it).
//
//   run.mjs cuts [seed=20261127] [from=0] [dist=4000] [speed=6] [mode=auto] [move=1.5] [turn=1.5]
//                [gap=12] [show=20]
export const page = (args) => `world:${args.seed ?? 20261127}`;

export default async ({ page, args, log }) => {
  const from = Number(args.from ?? 0),
    dist = Number(args.dist ?? 4000),
    speed = Number(args.speed ?? 6),
    mode = args.mode ?? "auto",
    move = Number(args.move ?? 1.5),
    turn = (Number(args.turn ?? 1.5) * Math.PI) / 180,
    gap = Number(args.gap ?? 12);
  await page.evaluate(([from, speed, mode]) => {
    const v = window.vista;
    v.paused = false;
    v.speed = speed;
    v.setMode(mode);
    v.setS(from);
  }, [from, speed, mode]);
  await page.waitForFunction(() => !window.vista.building, null, { timeout: 0, polling: 200 });
  // (A second to settle: the cut on arriving is not counted.)
  await page.evaluate(() => {
    for (let k = 0; k < 30; k++) window.vista.step(1 / 30, false);
    window.vista.cuts();
  });
  const start = await page.evaluate(() => window.vista.state().s),
    events = [],
    yaws = [];
  let frames = 0,
    stuck = 0;
  for (;;) {
    // A second's frames at a time; where the party waits at the edge of the land built so far, a
    // moment for the workers.
    const r = await page.evaluate(
      ([move, turn]) => {
        const v = window.vista,
          out = [];
        let prev = v.state();
        for (let k = 0; k < 30; k++) {
          v.step(1 / 30, false);
          const now = v.state(),
            cuts = v.cuts(),
            c = now.cam,
            p = prev.cam,
            ds = now.s - prev.s,
            moved = Math.hypot(c.x - p.x, c.y - p.y, c.z - p.z),
            d = Math.atan2(Math.sin(c.yaw - p.yaw), Math.cos(c.yaw - p.yaw)),
            // (How it moved: along the way it looks, across, and up.)
            fwd = (c.x - p.x) * Math.sin(c.yaw) + (c.z - p.z) * Math.cos(c.yaw),
            side = (c.x - p.x) * Math.cos(c.yaw) - (c.z - p.z) * Math.sin(c.yaw);
          out.push({ s: now.s, walked: ds > 0, yaw: c.yaw, cut: cuts.map((x) => x.why), shot: now.current, moved, ds, d, fwd, side, up: c.y - p.y, jump: !cuts.length && (moved - Math.abs(ds) > move || Math.abs(d) > turn) });
          prev = now;
        }
        return out;
      },
      [move, turn],
    );
    for (const f of r) {
      if (!f.walked && !f.cut.length) continue;
      frames++;
      yaws.push({ t: frames / 30, yaw: f.yaw, cut: f.cut.length > 0 });
      for (const why of f.cut) events.push({ t: frames / 30, s: f.s, kind: "cut", why, shot: f.shot });
      if (f.jump) events.push({ t: frames / 30, s: f.s, kind: "jump", why: `${f.moved.toFixed(1)} m (on ${f.fwd.toFixed(1)}, across ${f.side.toFixed(1)}, up ${f.up.toFixed(1)}), turned ${((f.d * 180) / Math.PI).toFixed(1)} deg`, shot: f.shot });
    }
    const s = r[r.length - 1].s;
    if (s - start >= dist) break;
    if (!r.some((f) => f.walked)) {
      if (++stuck > 600) throw new Error(`the party waited 2 min at ${s.toFixed(0)} m`);
      await new Promise((res) => setTimeout(res, 200));
    } else stuck = 0;
  }
  // Whips: over 30 degrees turned within a second, no cut in it (counted once a second at most).
  let whips = 0,
    lastWhip = -1e9;
  for (let i = 0, j = 0; i < yaws.length; i++) {
    while (yaws[i].t - yaws[j].t > 1) j++;
    let sum = 0,
      cut = false;
    for (let k = j + 1; k <= i; k++) {
      cut ||= yaws[k].cut;
      sum += Math.atan2(Math.sin(yaws[k].yaw - yaws[k - 1].yaw), Math.cos(yaws[k].yaw - yaws[k - 1].yaw));
    }
    if (!cut && Math.abs(sum) > Math.PI / 6 && yaws[i].t - lastWhip > 1) {
      whips++;
      lastWhip = yaws[i].t;
      events.push({ t: yaws[i].t, s: null, kind: "whip", why: `${((sum * 180) / Math.PI).toFixed(0)} deg in 1 s` });
    }
  }
  events.sort((a, b) => a.t - b.t);
  const mins = frames / 30 / 60,
    cuts = events.filter((e) => e.kind === "cut"),
    jumps = events.filter((e) => e.kind === "jump"),
    byWhy = {};
  for (const c of cuts) byWhy[c.why] = (byWhy[c.why] ?? 0) + 1;
  const gaps = cuts.slice(1).map((c, i) => c.t - cuts[i].t).sort((a, b) => a - b),
    close = gaps.filter((g) => g < gap).length;
  log(`${(dist / 1000).toFixed(1)} km from ${from} m at ${speed}x (${mode}): ${(mins * 60).toFixed(0)} s watched`);
  log(`  cuts ${cuts.length} (${(cuts.length / mins).toFixed(1)} a minute): ${Object.entries(byWhy).map(([k, n]) => `${k} ${n}`).join(", ") || "none"}`);
  if (gaps.length) log(`  between cuts: shortest ${gaps[0].toFixed(1)} s, median ${gaps[gaps.length >> 1].toFixed(1)} s; ${close} under ${gap} s`);
  log(`  jumps ${jumps.length} (${(jumps.length / mins).toFixed(1)} a minute), whips ${whips} (${(whips / mins).toFixed(1)} a minute)`);
  for (const e of events.slice(0, Number(args.show ?? 20))) log(`    ${e.t.toFixed(1).padStart(6)} s  ${e.s === null ? "" : `${e.s.toFixed(0)} m`.padEnd(8)} ${e.kind.padEnd(5)} ${e.why}${e.shot ? ` (${e.shot})` : ""}`);
  return { ok: close === 0 && jumps.length === 0 && whips === 0, secs: +(mins * 60).toFixed(0), cuts: cuts.length, perMin: +(cuts.length / mins).toFixed(1), close, jumps: jumps.length, whips, byWhy };
};

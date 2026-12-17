// The camera's views, cuts and jumps along a stretch of the walk (the world; nothing drawn): the walk
// stepped a frame at a time (1/30 s at the given speed) from `from` for `dist` metres, as a viewer
// would watch it at that speed, with Auto choosing the shots. Counts, per minute watched:
//   views    the director (or Auto) taking another view, the camera gliding there, by why (see
//            newView in main.ts)
//   cuts     the camera jumping to another view without a glide (see cut: only a seek or arriving
//            somewhere new should, and those are not counted here)
//   jumps    the camera moving or turning faster than a glide in one frame without a cut: over
//            `move` m (beyond the party's own step) or `turn` degrees
//   through  a glide to a new view passing through trees or land: in the 10 s watched after the
//            view is taken, what the camera shows (each half second) has crowns filling over 40% of
//            the frame in coarse pixels, something big fading by the camera, land over 55% of the
//            frame within 40 m, or the party out of frame or hidden (over 60%), on the way but not
//            in the view it settles on (its last second: a poor view to arrive at is the camera
//            check's business)
//   whips    the camera turning over 30 degrees within a second watched, without a cut
// and the shortest and median time between new views (s watched), and what made each view the
// camera left poor (party hidden, no sky...; "fine" when it was not). Flags views closer together
// than `gap` s (the director holds a view 20 s, or 12 s where it shows poorly), more than `rate` new
// views a minute (default 2, at 6x or slower: through a wood that hid the party from nearly every
// spot, the director took one every 12 s), and any cut, jump, whip or glide through trees or land. Also says how fast the fastest glide went (m/s watched, beyond the
// party's own walking, and degrees a second).
// About 20 s for 3 km at 6x. The first run after the page loads differs a little from the next
// (the land is built at other moments as the party waits for it).
//
//   run.mjs cuts [seed=20261127] [from=0] [dist=4000] [speed=6] [mode=auto] [move=3] [turn=1.5]
//                [gap=12] [rate=2] [show=20]
export const page = (args) => `world:${args.seed ?? 20261127}`;

export default async ({ page, args, log }) => {
  const from = Number(args.from ?? 0),
    dist = Number(args.dist ?? 4000),
    speed = Number(args.speed ?? 6),
    mode = args.mode ?? "auto",
    move = Number(args.move ?? 3),
    turn = (Number(args.turn ?? 1.5) * Math.PI) / 180,
    gap = Number(args.gap ?? 12),
    rate = Number(args.rate ?? (speed <= 6 ? 2 : Infinity));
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
    yaws = [],
    speeds = [];
  let frames = 0,
    stuck = 0,
    // (Frames left to look at after a new view, and the view looked at.)
    gliding = 0,
    glideOf = null;
  for (;;) {
    // A second's frames at a time; where the party waits at the edge of the land built so far, a
    // moment for the workers.
    const r = await page.evaluate(
      ([move, turn, gliding]) => {
        const v = window.vista,
          out = [];
        let prev = v.state();
        for (let k = 0; k < 30; k++) {
          v.step(1 / 30, false);
          // (While gliding to a new view: what the camera shows, each half second.)
          const seen = gliding > 0 && gliding-- % 15 === 0 ? v.cameraReport(false) : null;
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
          const jumped = cuts.filter((x) => !x.glide);
          const viewed = cuts.filter((x) => x.glide).map((x) => ({ why: x.why, left: x.left ?? "", missed: x.missed ?? 0 }));
          if (viewed.length) gliding = 300;
          out.push({ s: now.s, walked: ds > 0, yaw: c.yaw, cut: jumped.map((x) => x.why), view: viewed, seen, shot: now.current, moved, ds, d, fwd, side, up: c.y - p.y, jump: !jumped.length && (moved - Math.abs(ds) > move || Math.abs(d) > turn) });
          prev = now;
        }
        return { out, gliding };
      },
      [move, turn, gliding],
    ).then((x) => ((gliding = x.gliding), x.out));
    for (const f of r) {
      if (!f.walked && !f.cut.length && !f.view.length) continue;
      frames++;
      yaws.push({ t: frames / 30, yaw: f.yaw, cut: f.cut.length > 0 });
      for (const why of f.cut) events.push({ t: frames / 30, s: f.s, kind: "cut", why, shot: f.shot });
      for (const { why, left, missed } of f.view) events.push((glideOf = { t: frames / 30, s: f.s, kind: "view", why, left, missed, shot: f.shot, seen: [], through: [] }));
      // (What it showed on the way there.)
      const st = f.seen;
      if (st && glideOf) glideOf.seen.push([st.crowded > 0.4 && "crowns", st.nearBig > 0 && "fading", st.nearLand > 0.55 && "land", st.partyIn < 0.5 && "party out", st.hidden > 0.6 && "party hidden"].filter(Boolean));
      speeds.push({ m: Math.max(0, f.moved - Math.abs(f.ds)), d: f.d, s: f.s, shot: f.shot, fwd: f.fwd, side: f.side, up: f.up });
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
  // (Through: seen on the way, not in the view settled on.)
  for (const e of events)
    if (e.kind === "view") {
      const end = new Set(e.seen.slice(-2).flat());
      for (const w of e.seen.slice(0, -2).flat()) if (!end.has(w) && !e.through.includes(w)) e.through.push(w);
    }
  // The fastest glide: the most the camera moved (beyond the party's walking) and turned in any
  // second watched.
  let fastM = 0,
    fastD = 0,
    fastAt = null;
  for (let i = 30; i < speeds.length; i++) {
    let m = 0,
      d = 0;
    for (let k = i - 30; k < i; k++) {
      m += speeds[k].m;
      d += speeds[k].d;
    }
    if (m > fastM) {
      let fw = 0,
        sd = 0,
        up = 0;
      for (let k = i - 30; k < i; k++) (fw += speeds[k].fwd), (sd += speeds[k].side), (up += speeds[k].up);
      fastAt = `at ${speeds[i].s.toFixed(0)} m (${speeds[i].shot}: on ${fw.toFixed(0)}, across ${sd.toFixed(0)}, up ${up.toFixed(0)} m)`;
    }
    fastM = Math.max(fastM, m);
    fastD = Math.max(fastD, Math.abs((d * 180) / Math.PI));
  }
  const through = events.filter((e) => e.kind === "view" && e.through.length);
  const mins = frames / 30 / 60,
    cuts = events.filter((e) => e.kind === "cut"),
    views = events.filter((e) => e.kind === "view"),
    jumps = events.filter((e) => e.kind === "jump"),
    byWhy = {};
  for (const c of views) byWhy[c.why] = (byWhy[c.why] ?? 0) + 1;
  // (What made the view left poor, when it was.)
  const byLeft = {};
  for (const c of views) for (const w of c.left ? c.left.split(", ") : ["fine"]) byLeft[w] = (byLeft[w] ?? 0) + 1;
  const changes = events.filter((e) => e.kind !== "jump" && e.kind !== "whip"),
    gaps = changes.slice(1).map((c, i) => c.t - changes[i].t).sort((a, b) => a - b),
    close = gaps.filter((g) => g < gap).length;
  log(`${(dist / 1000).toFixed(1)} km from ${from} m at ${speed}x (${mode}): ${(mins * 60).toFixed(0)} s watched`);
  log(`  new views ${views.length} (${(views.length / mins).toFixed(1)} a minute): ${Object.entries(byWhy).map(([k, n]) => `${k} ${n}`).join(", ") || "none"}; cuts ${cuts.length}${cuts.length ? ` (${cuts.map((c) => c.why).join(", ")})` : ""}`);
  if (views.length) log(`  the views left: ${Object.entries(byLeft).map(([k, n]) => `${k} ${n}`).join(", ")}`);
  if (gaps.length) log(`  between views: shortest ${gaps[0].toFixed(1)} s, median ${gaps[gaps.length >> 1].toFixed(1)} s; ${close} under ${gap} s`);
  log(`  jumps ${jumps.length} (${(jumps.length / mins).toFixed(1)} a minute), whips ${whips} (${(whips / mins).toFixed(1)} a minute); the fastest glide ${fastM.toFixed(0)} m/s ${fastAt ?? ""} and ${fastD.toFixed(0)} degrees/s watched`);
  log(`  glides through: ${through.length} of ${views.length}${through.length ? ` (${through.map((e) => `${e.s.toFixed(0)} m ${e.why}: ${e.through.join(", ")}`).join("; ")})` : ""}`);
  for (const e of events.slice(0, Number(args.show ?? 20))) log(`    ${e.t.toFixed(1).padStart(6)} s  ${e.s === null ? "" : `${e.s.toFixed(0)} m`.padEnd(8)} ${e.kind.padEnd(5)} ${e.why}${e.shot ? ` (${e.shot})` : ""}${e.left ? ` [left: ${e.left}]` : ""}${e.missed ? ` (held x${2 ** e.missed})` : ""}${e.through?.length ? `, through ${e.through.join(", ")}` : ""}`);
  if (views.length / mins > rate) log(`  RESTLESS: ${(views.length / mins).toFixed(1)} new views a minute (over ${rate})`);
  return { ok: close === 0 && views.length / mins <= rate && cuts.length === 0 && jumps.length === 0 && whips === 0 && through.length === 0, secs: +(mins * 60).toFixed(0), views: views.length, perMin: +(views.length / mins).toFixed(1), cuts: cuts.length, close, jumps: jumps.length, whips, through: through.length, byLeft, fastest: { m: +fastM.toFixed(1), deg: +fastD.toFixed(1) }, byWhy };
};

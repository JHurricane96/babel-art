// Size pops in the world: walk on from `at` metres and, frame by frame, measure every ground-cover
// sprite (or tree) as drawn (the ID pass, vista.idFrame: the pixels it covers, behind what stands in
// front of it). A pop: one that changes height (or width) by 2 px and a fifth or more from one frame
// to the next when its distance hardly changed. Each is put down to what changed with it:
//   parts   it went from being drawn whole to in parts (near the camera), or back
//   ground  the ground as drawn under it moved (the terrain's patches changing detail) by 1 px or more
//   front   only its foot end changed, its top stayed: something in front of it (moving across it
//           faster, being nearer) covers more or less of it; not a pop
//   behind  drawn alone (vista.idSolo: the land, and no other sprite) it is no smaller than it
//           showed in either frame (its distance hardly changed, so alone it is the same size in
//           both): only how much of it a neighbour, the party or a tree covers changed; not a pop
//   land    partly behind the land (drawn alone with no land at all, it is bigger), and only a row
//           more or less of it shows at either end: the land's edge is smooth and the sprite on
//           whole pixels, so as the camera moves it steps behind the land a row at a time; not a pop
//   edge    it touches the frame's edge in either frame: going out of the frame, or coming in
//   other   none of those: the sprite itself
// Only the frames measured are drawn (vista.step(dt, false) between), so it runs at a few frames a
// second under software GL.
//
//   run.mjs pops at=1620 [frames=150] [mode=auto] [speed=1] [list=1 (0 trees)] [show=12]
export default async ({ page, args, log }) => {
  const at = Number(args.at ?? 1620),
    frames = Number(args.frames ?? 150),
    list = Number(args.list ?? 1);
  await page.evaluate(([at, mode, speed]) => {
    const v = window.vista;
    v.paused = false;
    v.speed = speed;
    v.setMode(mode);
    v.setS(at);
    v.coverNow();
  }, [at, String(args.mode ?? "auto"), Number(args.speed ?? 1)]);
  // (A seek far off builds the land there first.)
  await page.waitForFunction(() => !window.vista.building, null, { timeout: 0, polling: 200 });
  await page.evaluate(() => {
    for (let k = 0; k < 8; k++) window.vista.step(1 / 30, false);
  });
  await page.evaluate((list) => {
    window.__pops = { prev: new Map(), ev: [], tracked: 0, ground: 0, list, names: window.vista.slotNames() };
  }, list);
  for (let f = 0; f < frames; f += 10)
    await page.evaluate(([f0, n]) => {
      const v = window.vista,
        P = window.__pops;
      for (let f = f0; f < f0 + n; f++) {
        v.step(1 / 30, false);
        const r = v.idFrame(P.list),
          { cam, F } = r,
          fx = Math.sin(cam.yaw),
          fz = Math.cos(cam.yaw),
          pts = [];
        for (const s of r.seen) pts.push(s.x, s.z);
        const g = v.groundUnder(pts),
          now = new Map();
        r.seen.forEach((s, j) => {
          const vz = (s.x - cam.x) * fx + (s.z - cam.z) * fz,
            want = (s.h * F) / vz,
            buried = ((g[j * 2] - s.y) * F) / vz,
            key = `${s.x.toFixed(2)},${s.z.toFixed(2)},${s.slot}`,
            cur = { h: s.bottom - s.top + 1, w: s.right - s.left + 1, n: s.n, top: s.top, bottom: s.bottom, left: s.left, right: s.right, want, vz, buried, sp: g[j * 2 + 1], parts: s.parts };
          now.set(key, cur);
          const p = P.prev.get(key);
          if (!p) return;
          P.tracked++;
          if (want >= 2 && Math.abs(buried - p.buried) >= 1) P.ground++;
          const dh = cur.h - p.h,
            dw = cur.w - p.w,
            still = Math.abs(want - p.want) < Math.max(0.6, 0.05 * want);
          if (!still || !((Math.abs(dh) >= 2 && Math.abs(dh) / Math.max(cur.h, p.h) >= 0.2) || (Math.abs(dw) >= 3 && Math.abs(dw) / Math.max(cur.w, p.w) >= 0.25))) return;
          const atEdge = (q) => q.top <= 0 || q.bottom >= 636 || q.left <= 0 || q.right >= 979;
          let cause = atEdge(p) || atEdge(cur) ? "edge" : p.parts !== cur.parts ? "parts" : Math.abs(buried - p.buried) >= 1 ? "ground" : Math.abs(cur.top - p.top) <= 1 && cur.bottom !== p.bottom ? "front" : "other",
            solo = null;
          // (Alone, no smaller than it showed in either frame: what covers it changed.)
          if (cause === "other" && P.list === 1) {
            const a = v.idSolo(s.x, s.z, s.slot);
            if (a) {
              const ah = a.bottom - a.top + 1,
                aw = a.right - a.left + 1,
                within = (q) => q.h <= ah + Math.max(1, 0.1 * ah) && q.w <= aw + Math.max(1, 0.1 * aw);
              solo = `${ah}x${aw}`;
              if (within(p) && within(cur)) cause = "behind";
              // (Partly behind the land, a row more or less of it showing: the land's edge is drawn
              // smooth and the sprite on whole pixels, so as the camera moves it steps behind the
              // land a row at a time.)
              else if (a.whole && a.whole.bottom - a.whole.top > a.bottom - a.top && Math.abs(cur.top - p.top) <= 1 && Math.abs(cur.bottom - p.bottom) <= 1) cause = "land";
            }
          }
          P.ev.push({ f, name: P.names[s.slot], cause, solo, dist: Math.round(vz), want: +want.toFixed(1), h: `${p.h}->${cur.h}`, w: `${p.w}->${cur.w}`, top: `${p.top}->${cur.top}`, bottom: `${p.bottom}->${cur.bottom}`, buried: `${p.buried.toFixed(1)}->${buried.toFixed(1)} px`, patch: `${p.sp}->${cur.sp} m` });
        });
        P.prev = now;
      }
    }, [f, Math.min(10, frames - f)]);
  const P = await page.evaluate(() => {
    const P = window.__pops;
    return { ev: P.ev, tracked: P.tracked, ground: P.ground, s: Math.round(window.vista.state().s) };
  });
  const by = {},
    causes = {};
  for (const e of P.ev) {
    by[`${e.cause} ${e.name}`] = (by[`${e.cause} ${e.name}`] ?? 0) + 1;
    causes[e.cause] = (causes[e.cause] ?? 0) + 1;
  }
  const notPop = (c) => c === "front" || c === "behind" || c === "land" || c === "edge",
    pops = P.ev.filter((e) => !notPop(e.cause));
  log(`from ${at} m to ${P.s} m, ${frames} frames, ${P.tracked} sprite-frames: ${pops.length} pops (and ${(causes.front ?? 0) + (causes.behind ?? 0)} changes from what stands in front, ${causes.land ?? 0} a row behind the land, ${causes.edge ?? 0} at the frame's edge); the ground under a sprite 2 px or taller moved 1 px or more ${P.ground} times`);
  log(`by cause: ${JSON.stringify(causes)}`);
  if (pops.length) log(`pops by cause and sprite: ${JSON.stringify(Object.fromEntries(Object.entries(by).filter(([k]) => !notPop(k.split(" ")[0]))))}`);
  for (const e of pops.slice(0, args.show ?? 12)) log(`  ${JSON.stringify(e)}`);
  return { ok: pops.length === 0, pops: pops.length, front: causes.front ?? 0, behind: causes.behind ?? 0, land: causes.land ?? 0, edge: causes.edge ?? 0 };
};

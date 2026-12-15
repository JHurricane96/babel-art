// The camera along the journey (the world; nothing drawn, about two seconds a place): at places
// spread along the walk and at each stop, whether the camera shows what it should, as a viewer
// would see it walking on there: 5 s to settle after arriving, then what it shows each second for
// 5 s more. Flags (for 3 or more of those 5 seconds):
//   party    less than half of the party in frame
//   hidden   more than half of the party hidden from the camera by trees or the land
//   no sky   under 5% of the frame is sky above the land's skyline (looking into the land)
//   near     over 55% of the frame is land within 40 m (a slope in the face)
//   fading   something over 120 px tall near enough to the camera to be fading (see-through)
//   crowded  over half the frame filled by trees near enough to be blown up past their tallest
//            drawing (crowns in the camera's face)
//   rocks    a rock in frame near enough to be blown up past one and a half times its biggest
//            drawing (in big, coarse pixels)
// and
//   jitter   the camera turning back and forth from frame to frame (more than 3 reversals of
//            over 0.3 degrees a frame in the 10 s walked)
//   arrival  the first view, 0.7 s after arriving (as the lookbook shoots it, and as a viewer
//            sees it after Go to or a seek): the party hidden or out of frame, or no sky
//
//   run.mjs camera [seed=20261127] [from=0] [to=24000] [every=600] [stops=1] [show=12] [why=1]
//                  [mode=auto|follow|trail]
// (why=1: for each flagged place, what the other shot would show, and the scores Auto weighed.)
export const page = (args) => `world:${args.seed ?? 20261127}`;

export default async ({ page, args, log }) => {
  const from = Number(args.from ?? 0),
    to = Number(args.to ?? 24000),
    every = Number(args.every ?? 600),
    spots = [];
  for (let v = from; v <= to; v += every) spots.push({ kind: "s", v });
  if (args.stops ?? 1) {
    const n = await page.evaluate(() => window.vista.places.length);
    for (let i = 0; i < n; i++) spots.push({ kind: "stop", v: i });
  }
  const rows = [];
  const mode = args.mode ?? "auto";
  for (const sp of spots) {
    await page.evaluate(([sp, mode]) => {
      const v = window.vista;
      v.paused = false;
      v.speed = 1;
      v.setMode(mode);
      if (sp.kind === "stop") v.jump(sp.v);
      else v.setS(sp.v);
      v.coverNow();
    }, [sp, mode]);
    await page.waitForFunction(() => !window.vista.building, null, { timeout: 0, polling: 200 });
    // Ten seconds of walking, as a viewer would see it.
    const r = await page.evaluate(() => {
      const v = window.vista,
        seen = [];
      let last = null,
        lastD = 0,
        flips = 0,
        first = null;
      for (let k = 1; k <= 300; k++) {
        v.step(1 / 30, false);
        if (k === 21) first = v.cameraReport(false);
        if (k > 150 && k % 30 === 0 && k < 300) seen.push(v.cameraReport(false));
        const yaw = v.state().cam.yaw;
        if (last !== null) {
          const d = Math.atan2(Math.sin(yaw - last), Math.cos(yaw - last));
          if (Math.abs(d) > 0.005 && Math.abs(lastD) > 0.005 && Math.sign(d) !== Math.sign(lastD)) flips++;
          if (Math.abs(d) > 0.005) lastD = d;
        }
        last = yaw;
      }
      seen.push(v.cameraReport());
      // (Each measure: its mean over the five seconds, and in how many it was poor.)
      const r = { ...seen[4], flips, poor: {} };
      for (const [k, bad] of [["partyIn", (x) => x < 0.5], ["hidden", (x) => x > 0.5], ["sky", (x) => x < 0.05], ["nearLand", (x) => x > 0.55], ["nearBig", (x) => x > 0], ["crowded", (x) => x > 0.5], ["blown", (x) => x > 0]]) {
        r[k] = seen.reduce((a, x) => a + x[k], 0) / seen.length;
        r.poor[k] = seen.filter((x) => bad(x[k])).length;
      }
      r.shots = [...new Set(seen.map((x) => x.shot))].join("/");
      r.first = first;
      return r;
    });
    r.at = sp.kind === "stop" ? `stop ${sp.v + 1}` : `${sp.v} m`;
    r.flags = [r.poor.partyIn >= 3 && "party", r.poor.hidden >= 3 && "hidden", r.poor.sky >= 3 && "no sky", r.poor.nearLand >= 3 && "near", r.poor.nearBig >= 3 && "fading", r.poor.crowded >= 3 && "crowded", r.poor.blown >= 3 && "rocks", r.flips > 3 && "jitter", (r.first.partyIn < 0.5 || r.first.hidden > 0.5 || r.first.sky < 0.05) && "arrival"].filter(Boolean);
    rows.push(r);
  }
  if (args.why) log(`choosing (ms, mean of ${rows.length}): follow ${(rows.reduce((a, r) => a + r.ms[0], 0) / rows.length).toFixed(1)}, trail ${(rows.reduce((a, r) => a + r.ms[1], 0) / rows.length).toFixed(1)}`);
  const count = (f) => rows.filter((r) => r.flags.includes(f)).length,
    pct = (k) => `${k}/${rows.length}`,
    bad = rows.filter((r) => r.flags.length);
  log(`${rows.length} places: party out of frame ${pct(count("party"))}, hidden ${pct(count("hidden"))}, no sky ${pct(count("no sky"))}, land in the face ${pct(count("near"))}, something fading ${pct(count("fading"))}, crowns in the face ${pct(count("crowded"))}, rocks blown up ${pct(count("rocks"))}, jitter ${pct(count("jitter"))}, poor on arrival ${pct(count("arrival"))}; ${bad.length} with any`);
  const byShot = {};
  for (const r of bad) byShot[r.shots] = (byShot[r.shots] ?? 0) + 1;
  log(`flagged by shot: ${JSON.stringify(byShot)}`);
  for (const r of bad.slice(0, args.show ?? 12))
    log(`  ${r.at.padEnd(9)} ${r.shots.padEnd(12)} ${r.flags.join(", ").padEnd(24)} party ${r.partyIn.toFixed(2)} hidden ${r.hidden.toFixed(2)} sky ${r.sky.toFixed(2)} near ${r.nearLand.toFixed(2)} trees ${r.crowded.toFixed(2)} ${r.blown ? `rocks blown up ${r.blown.toFixed(1)} ` : ""}${r.nearBig ? `fading ${r.nearBig.toFixed(1)} (${r.biggest} px)` : ""}${r.flips > 3 ? ` turned back and forth ${r.flips} times` : ""}${r.flags.includes("arrival") ? ` (on arrival: ${r.first.shot}, party ${r.first.partyIn.toFixed(2)} hidden ${r.first.hidden.toFixed(2)} sky ${r.first.sky.toFixed(2)})` : ""} ${r.place}`);
  if (args.why)
    for (const r of bad.slice(0, args.show ?? 12))
      log(`  ${r.at.padEnd(9)} the other shot: party ${r.other.partyIn.toFixed(2)} hidden ${r.other.hidden.toFixed(2)} sky ${r.other.sky.toFixed(2)} near ${r.other.nearLand.toFixed(2)} fading ${r.other.nearBig}; scores follow ${r.followScore.toFixed(2)} trail ${r.trailScore.toFixed(2)}`);
  return { ok: bad.length === 0, places: rows.length, flagged: bad.length };
};

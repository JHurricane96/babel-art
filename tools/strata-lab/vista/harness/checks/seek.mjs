// Seek (nothing drawn): how long the page holds its last frame after a seek, while the workers build
// the land there. Seeks 2 km at a time, each from where the last left off, and moves the page on at
// real-time pace (a frame every 33 ms) until the land there is built, as the lookbook's seek strip
// does. About every other 2 km seek stays inside the fine grid and is quick; the others are the wait
// a viewer sees. Then a burst of seeks a moment apart, as a viewer scrubbing makes, and the wait
// after the last. Times depend on the machine: compare runs made on the same one, old code against new
// (a worktree with its own VISTA_HARNESS).
//
//   run.mjs seek [seed=YYYYMMDD] [n=8] [max=8]     (max: flag a wait longer than this, in s)
export const page = (args) => (args.seed ? `world:${args.seed}` : "world");
export default async ({ page, args, log }) => {
  const n = Number(args.n ?? 8),
    max = Number(args.max ?? 8),
    times = [];
  await page.evaluate(() => {
    const v = window.vista;
    v.setMode("auto");
    v.speed = 1;
    v.jump(0);
  });
  await page.waitForFunction(() => !window.vista.building, null, { timeout: 0, polling: 200 });
  const frame = async () => {
    const t1 = Date.now();
    await page.evaluate(() => window.vista.step(1 / 30, false));
    await new Promise((r) => setTimeout(r, Math.max(0, 33 - (Date.now() - t1))));
  };
  // (5 s of play first: just after the page loads, its workers are still busy with the rest of
  // the land and the cover. And one seek not counted: the first after a jump also waits on what
  // the jump left building.)
  for (let k = 0; k < 150; k++) await frame();
  for (let k = 0; k <= n; k++) {
    await page.evaluate(() => window.vista.setS(window.vista.state().s + 2000));
    const t0 = Date.now();
    await page.evaluate(() => window.vista.step(1 / 30, false));
    while ((await page.evaluate(() => window.vista.state().arriving)) && Date.now() - t0 < 60000) await frame();
    const t = (Date.now() - t0) / 1000;
    if (k > 0) times.push(t);
    log(`  seek ${k}${k ? "" : " (not counted)"}: ${t.toFixed(2)} s`);
  }
  // A burst, as the lookbook's seek strip and a viewer scrubbing make: seeks 0.1, 0.5, 1 and 2 s
  // apart, then the time from the last until the land there is built.
  let burst = 0;
  for (const gap of [0.1, 0.5, 1, 2, -1]) {
    await page.evaluate(() => window.vista.setS(window.vista.state().s + 2000));
    const t0 = Date.now();
    await page.evaluate(() => window.vista.step(1 / 30, false));
    if (gap >= 0) {
      for (let k = 0; k < Math.round(gap * 30); k++) await frame();
      continue;
    }
    while ((await page.evaluate(() => window.vista.state().arriving)) && Date.now() - t0 < 60000) await frame();
    burst = (Date.now() - t0) / 1000;
  }
  log(`after a burst of 5 seeks (0.1, 0.5, 1 and 2 s apart), the last waited ${burst.toFixed(2)} s`);
  const waits = times.filter((t) => t > 1),
    mean = waits.length ? waits.reduce((a, b) => a + b) / waits.length : 0,
    worst = Math.max(0, ...times);
  log(`${n} seeks of 2 km: ${waits.length} waited for the land, ${mean.toFixed(2)} s on average, the longest ${worst.toFixed(2)} s`);
  return { ok: Math.max(worst, burst) <= max, seeks: n, waits: waits.length, mean: +mean.toFixed(2), worst: +worst.toFixed(2), burst: +burst.toFixed(2) };
};

// Shores (the land alone: nothing drawn, so it is quick). Each map cell of lake or sea holds its
// water over the ground for a cell round it; where that reach ends, the land must stand above the
// water. Transects from water cells out across that edge, sampled every metre, count walls of water
// (water, then land below that water's level with none over it: lakes and the sea, and rivers apart)
// and steps in the dry land (a jump of 0.2 m or more within a centimetre, which no slope makes; a
// step down into water is a bank, and so is the river's from its floodplain into its channel).
//
//   run.mjs shores [seed=YYYYMMDD] [cells=300] [show=8]
export const page = (args) => (args.seed ? `world:${args.seed}` : "world");
export default async ({ page, args, log }) => {
  const r = await page.evaluate(([max, show]) => {
    const v = window.vista,
      L = v.land(),
      n = L.n,
      cell = L.cell,
      W = L.wet,
      wet = (i, j) => W[j * n + i] > -1e8,
      at = (u, w) => v.groundAt((u + 0.5) * cell, (n - w - 0.5) * cell),
      E = 4,
      shore = [];
    for (let j = E; j < n - E; j++)
      for (let i = E; i < n - E; i++) if (wet(i, j) && (!wet(i + 1, j) || !wet(i - 1, j) || !wet(i, j + 1) || !wet(i, j - 1))) shore.push([i, j]);
    const stride = Math.max(1, shore.length / max),
      walls = [],
      riverWalls = [],
      steps = [];
    let transects = 0;
    for (let q = 0; q < shore.length; q += stride) {
      const [i, j] = shore[Math.floor(q)];
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        if (wet(i + di, j + dj)) continue;
        for (const o of [-0.9, -0.45, 0, 0.45, 0.9]) {
          transects++;
          let prev = null;
          for (let t = 0.3; t <= 1.9; t += 1 / cell) {
            const u = i + di * t + dj * o,
              w = j + dj * t + di * o,
              [h, lv, kind, edge] = at(u, w),
              cur = { u, w, h, lv, kind, edge };
            if (prev) {
              const pw = prev.lv > prev.h,
                cw = lv > h;
              if (pw !== cw) {
                const [a, b] = pw ? [prev, cur] : [cur, prev];
                if (a.lv - b.h > 0.3) (a.kind === 3 ? riverWalls : walls).push({ x: (b.u + 0.5) * cell, z: (n - b.w - 0.5) * cell, m: a.lv - b.h });
              }
              if (Math.abs(h - prev.h) > 0.5 && !kind && !prev.kind && Math.abs(edge) > 1.5 && Math.abs(prev.edge) > 1.5) {
                let big = 0,
                  ph = prev.h;
                for (let k = 1; k <= 100; k++) {
                  const uu = prev.u + ((u - prev.u) * k) / 100,
                    ww = prev.w + ((w - prev.w) * k) / 100,
                    hh = at(uu, ww)[0];
                  big = Math.max(big, Math.abs(hh - ph));
                  ph = hh;
                }
                if (big > 0.2) steps.push({ x: (u + 0.5) * cell, z: (n - w - 0.5) * cell, m: big });
              }
            }
            prev = cur;
          }
        }
      }
    }
    const top = (A) => A.sort((a, b) => b.m - a.m).slice(0, show).map((e) => `${e.x.toFixed(0)},${e.z.toFixed(0)} ${e.m.toFixed(1)} m`);
    const most = (A) => (A.length ? Math.max(...A.map((e) => e.m)) : 0);
    return { shoreCells: shore.length, sampled: Math.ceil(shore.length / stride), transects, walls: walls.length, wallMax: most(walls), riverWalls: riverWalls.length, riverWallMax: most(riverWalls), steps: steps.length, stepMax: most(steps), worstWalls: top(walls), worstRiverWalls: top(riverWalls), worstSteps: top(steps) };
  }, [Number(args.cells ?? 300), Number(args.show ?? 8)]);
  log(`${r.sampled} of ${r.shoreCells} shore cells, ${r.transects} transects: ${r.walls} walls of lake or sea (highest ${r.wallMax.toFixed(1)} m), ${r.riverWalls} of river (highest ${r.riverWallMax.toFixed(1)} m), ${r.steps} steps in the dry land (biggest ${r.stepMax.toFixed(1)} m)`);
  for (const s of r.worstWalls) log(`  wall ${s}`);
  for (const s of r.worstRiverWalls) log(`  river wall ${s}`);
  for (const s of r.worstSteps) log(`  step ${s}`);
  return { ok: r.walls === 0 && r.riverWalls === 0 && r.steps === 0, ...r };
};

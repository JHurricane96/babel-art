// Sprites blinking in or out as the walk goes on (the world; nothing drawn). The walk is stepped a
// frame at a time (1/30 s at `speed`, default 6x) from `from` for `dist` metres, Auto choosing the
// shots, as a viewer would watch it. Whenever the trees or the cover handed to the GPU change (trees
// culled again, cover tiles made, a fine grid swapped in), every sprite in the old list and the new
// is projected with the camera of that frame as the sprite shader does it: its height in pixels
// and its fades (by the camera, far off, and the cover only near tiles hold). Shown: that height
// times its fade, `min` px (default 2) or more, on screen, its middle not behind the land (a ray
// from the camera). Then:
//   in     shown, in the new list and not the old: it appears at once
//   out    shown in the old list, not in the new: it vanishes at once
//   moved  in both, but its foot or height moved a pixel or more, or its fade changed by `min`
//          px or more (made again from other land, or by other rules)
// Each is put down to:
//   grid   a fine grid has been swapped in since the old list (trees come from the fine grid, and
//          cover tiles that now lie in it are made again)
//   cull   (trees) the trees culled again for the view: its 128 m bucket came into view or left
//   tile   (cover) its whole 32 m tile came or went: a tile in view made late, or left out while
//          far tiles are made, or the tiles the view needs changing
//   regrid (cover) its tile in both lists, made first from the land's coarse kinds (beyond the
//          fine grid, at speed) and again from the fine grid once it came
//   edge   (cover) its tile is in both lists but changed, and it is about where tiles turn from
//          near (all their cover) to far (only what stands FAR_COVER_H tall): near and far
//          tiles disagree
//   remade (cover) its tile in both lists but changed, away from that line
// Counted per minute watched, by list, kind, cause, size and distance; the biggest are listed with
// where they were. Flags any `flag` px (default 3) or more. Cover only near tiles hold fades out
// by 525 m and is not shown beyond, so a near tile turning far drops nothing that shows.
// It starts with no cover tiles made (vista.forgetCover), as a page just opened, so a second run over
// the same stretch shows what the first did. About a minute for 3 km at 6x.
//
//   run.mjs blinks [seed=20261127] [from=0] [dist=3000] [speed=6] [mode=auto] [min=2] [flag=3]
//                  [show=16]
export const page = (args) => `world:${args.seed ?? 20261127}`;

export default async ({ page, args, log }) => {
  const from = Number(args.from ?? 0),
    dist = Number(args.dist ?? 3000),
    speed = Number(args.speed ?? 6),
    mode = args.mode ?? "auto",
    min = Number(args.min ?? 2),
    flag = Number(args.flag ?? 3),
    show = Number(args.show ?? 16);
  await page.evaluate(([from, speed, mode]) => {
    const v = window.vista;
    v.paused = false;
    v.speed = speed;
    v.setMode(mode);
    v.setS(from);
  }, [from, speed, mode]);
  await page.waitForFunction(() => !window.vista.building, null, { timeout: 0, polling: 200 });
  await page.evaluate(([min]) => {
    const v = window.vista;
    for (let k = 0; k < 30; k++) v.step(1 / 30, false);
    // (No tiles kept from an earlier run over the same stretch: they would be ready at once.)
    v.forgetCover();
    for (let k = 0; k < 2; k++) v.step(1 / 30, false);
    const d = v.drawn();
    window.__bl = {
      min,
      names: v.slotNames(),
      trees: d.trees.slice(),
      treesRef: d.trees,
      treesSwaps: d.fineSwaps,
      cover: d.cover.slice(),
      coverRef: d.cover,
      coarse: new Set(),
      coverSwaps: d.fineSwaps,
      ev: [],
      hidden: 0,
      changes: [0, 0],
      frame: 0,
    };
  }, [min]);
  const start = await page.evaluate(() => window.vista.state().s);
  let frames = 0,
    stuck = 0,
    lastS = start;
  const t0 = Date.now();
  for (;;) {
    const r = await page.evaluate(() => {
      const v = window.vista,
        B = window.__bl,
        W = 980,
        H = 637;
      // As the sprite shader: where it is on screen, its height in pixels, and its fade.
      const proj = (a, i, c, F, fades) => {
        const dx = a[i] - c.x,
          dz = a[i + 2] - c.z,
          fx = Math.sin(c.yaw),
          fz = Math.cos(c.yaw),
          vz = dx * fx + dz * fz;
        const [near, fade, far] = fades;
        if (vz < 1.5 || vz > far) return null;
        const want = (a[i + 3] * F) / vz,
          flags = a[i + 5],
          top = (flags & 4) === 4;
        if (want < 1 && !top) return null;
        const sx = W / 2 + (F * (dx * fz - dz * fx)) / vz,
          foot = c.hz - (F * (a[i + 1] - c.y)) / vz;
        if (sx < -want * 0.6 || sx > W + want * 0.6 || foot < 0 || foot - want > H) return null;
        const cl = (t) => Math.max(0, Math.min(1, t));
        let vis = cl((want - 1) / 2) * cl((vz - near) / fade) * cl((far - vz) / (far * 0.15));
        if (flags & 16384) vis *= cl((525 - Math.hypot(dx, dz)) / 100);
        if (top) vis = 1;
        return { vz, want, foot, sx, vis, seen: want * vis };
      };
      // Its middle behind the land, as seen from the camera?
      const behind = (a, i, c) => {
        const x = a[i],
          y = a[i + 1] + a[i + 3] / 2,
          z = a[i + 2];
        for (let k = 1; k < 40; k++) {
          const t = k / 40,
            px = c.x + (x - c.x) * t,
            pz = c.z + (z - c.z) * t,
            py = c.y + (y - c.y) * t;
          if (v.groundAt(px, pz)[0] > py + 0.2) return true;
        }
        return false;
      };
      const key = (a, i) => `${a[i]},${a[i + 2]},${a[i + 4]}`;
      // The tiles of a cover list made from the land's coarse kinds.
      const coarseOf = (a, d) => {
        const out = new Set(),
          seen = new Set();
        for (let i = 0; i < a.length; i += 6) {
          const tx = Math.floor(a[i] / 32),
            tz = Math.floor(a[i + 2] / 32),
            t = tz * 100000 + tx;
          if (seen.has(t)) continue;
          seen.add(t);
          if (!d.madeFine(tx, tz)) out.add(t);
        }
        return out;
      };
      const compare = (list, old, now, d, swapped) => {
        const c = d.cam,
          F = d.F,
          fades = list === 0 ? d.treeFades : d.coverFades,
          // Every sprite of each list on screen (any size), by where it stands and what it is.
          onScreen = (a) => {
            const m = new Map();
            for (let i = 0; i < a.length; i += 6) {
              const p = proj(a, i, c, F, fades);
              if (p) m.set(key(a, i), [i, p]);
            }
            return m;
          },
          A = onScreen(old),
          N = onScreen(now),
          tileOf = (a, i) => Math.floor(a[i + 2] / 32) * 100000 + Math.floor(a[i] / 32),
          tilesA = new Set(),
          tilesN = new Set();
        if (list === 1) {
          for (let i = 0; i < old.length; i += 6) tilesA.add(tileOf(old, i));
          for (let i = 0; i < now.length; i += 6) tilesN.add(tileOf(now, i));
        }
        const cause = (a, i) => {
          if (swapped) return "grid";
          if (list === 0) return "cull";
          const t = tileOf(a, i);
          if (!tilesA.has(t) || !tilesN.has(t)) return "tile";
          if (B.coarse.has(t) && d.madeFine(Math.floor(a[i] / 32), Math.floor(a[i + 2] / 32))) return "regrid";
          const mx = (Math.floor(a[i] / 32) + 0.5) * 32,
            mz = (Math.floor(a[i + 2] / 32) + 0.5) * 32;
          return Math.abs(Math.hypot(mx - c.x, mz - c.z) - 32 - 560) < 48 ? "edge" : "remade";
        };
        const found = [];
        const note = (type, a, i, p, extra) => {
          if (behind(a, i, c)) {
            B.hidden++;
            return;
          }
          found.push({ type, list, cause: cause(a, i), kind: B.names[a[i + 4]], x: a[i], z: a[i + 2], h: a[i + 3], vz: p.vz, px: p.seen, sx: p.sx, foot: p.foot, ...extra });
        };
        for (const [k, [i, p]] of A) if (p.seen >= B.min && !N.has(k)) note("out", old, i, p);
        for (const [k, [i, p]] of N) {
          if (!A.has(k)) {
            if (p.seen >= B.min) note("in", now, i, p);
            continue;
          }
          const [j, q] = A.get(k);
          if (Math.max(p.seen, q.seen) < B.min) continue;
          const dFoot = p.foot - q.foot,
            dH = p.want - q.want,
            dSeen = p.seen - q.seen;
          if (Math.abs(dFoot) >= 1 || Math.abs(dH) >= Math.max(1, 0.2 * p.want) || Math.abs(dSeen) >= B.min)
            note("moved", now, i, { ...p, seen: Math.max(p.seen, q.seen) }, { dFoot: +dFoot.toFixed(1), dH: +dH.toFixed(1), dSeen: +dSeen.toFixed(1), was: B.names[old[j + 4]] });
        }
        return found;
      };
      let moved = 0;
      const s0 = v.state().s;
      for (let f = 0; f < 30; f++) {
        v.step(1 / 30, false);
        B.frame++;
        const d = v.drawn(),
          at = v.state().s;
        if (d.trees !== B.treesRef) {
          B.changes[0]++;
          for (const e of compare(0, B.trees, d.trees, d, d.fineSwaps !== B.treesSwaps)) B.ev.push({ ...e, s: at, frame: B.frame });
          B.trees = d.trees.slice();
          B.treesRef = d.trees;
          B.treesSwaps = d.fineSwaps;
        }
        if (d.cover !== B.coverRef) {
          B.changes[1]++;
          for (const e of compare(1, B.cover, d.cover, d, d.fineSwaps !== B.coverSwaps)) B.ev.push({ ...e, s: at, frame: B.frame, farLeft: d.farLeft, stale: d.stale });
          B.cover = d.cover.slice();
          B.coverRef = d.cover;
          B.coarse = coarseOf(d.cover, d);
          B.coverSwaps = d.fineSwaps;
        }
      }
      moved = v.state().s - s0;
      return { s: v.state().s, moved, building: !!v.building };
    });
    frames += 30;
    if (r.moved < 0.01) {
      // (The party waits at the edge of the land built so far: a moment for the workers.)
      if (++stuck > 600) break;
      await new Promise((ok) => setTimeout(ok, 200));
    } else stuck = 0;
    lastS = r.s;
    if (r.s - start >= dist || r.s < start - 1) break;
  }
  const out = await page.evaluate(() => ({ ev: window.__bl.ev, hidden: window.__bl.hidden, changes: window.__bl.changes }));
  const minutes = frames / 30 / 60,
    ev = out.ev,
    by = (f) => {
      const m = new Map();
      for (const e of ev) m.set(f(e), (m.get(f(e)) ?? 0) + 1);
      return [...m].sort((a, b) => b[1] - a[1]);
    },
    band = (vz) => (vz < 150 ? "<150m" : vz < 560 ? "150-560m" : vz < 1000 ? "560-1000m" : ">1000m"),
    size = (px) => (px < 3 ? "2-3px" : px < 6 ? "3-6px" : px < 12 ? "6-12px" : "12px+"),
    fmt = (m) => m.map(([k, n]) => `${k} ${n} (${(n / minutes).toFixed(1)}/min)`).join(", ");
  log(`blinks: ${(lastS - start).toFixed(0)} m from ${start.toFixed(0)} at ${speed}x, ${minutes.toFixed(1)} min watched, ${frames} frames in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  log(`  lists made: trees ${out.changes[0]}, cover ${out.changes[1]}; behind the land (not counted): ${out.hidden}`);
  log(`  ${ev.length} blinks of ${min} px or more (${(ev.length / minutes).toFixed(1)}/min)`);
  if (ev.length) {
    log(`  by what:   ${fmt(by((e) => `${e.list ? "cover" : "trees"} ${e.type}`))}`);
    log(`  by cause:  ${fmt(by((e) => `${e.list ? "cover" : "trees"} ${e.cause}`))}`);
    log(`  by size:   ${fmt(by((e) => size(e.px)))}`);
    log(`  by where:  ${fmt(by((e) => band(e.vz)))}`);
    log(`  by kind:   ${fmt(by((e) => e.kind.replace(/ \d+$/, "")).slice(0, 12))}`);
    // Events: the same frame and cause, counted together.
    const groups = new Map();
    for (const e of ev) {
      const k = `${e.frame} ${e.list} ${e.type} ${e.cause}`;
      const g = groups.get(k) ?? { ...e, n: 0, maxPx: 0 };
      g.n++;
      if (e.px > g.maxPx) Object.assign(g, { maxPx: e.px, kind: e.kind, vz: e.vz, sx: e.sx, foot: e.foot, dFoot: e.dFoot, dH: e.dH, was: e.was });
      groups.set(k, g);
    }
    const G = [...groups.values()].sort((a, b) => b.maxPx - a.maxPx);
    log(`  ${G.length} moments; the biggest:`);
    for (const g of G.slice(0, show))
      log(
        `    ${g.s.toFixed(0)} m (frame ${g.frame}): ${g.n} ${g.list ? "cover" : "trees"} ${g.type} (${g.cause}${g.farLeft ? ", far tiles left out" : ""}${g.stale ? `, ${g.stale} tiles stale` : ""}); biggest ${g.kind}${g.was && g.was !== g.kind ? ` (was ${g.was})` : ""} ${g.maxPx.toFixed(1)} px at ${g.vz.toFixed(0)} m, screen (${g.sx.toFixed(0)}, ${g.foot.toFixed(0)})${g.dFoot !== undefined ? ` foot ${g.dFoot} px, height ${g.dH} px` : ""}`,
      );
  }
  const big = ev.filter((e) => e.px >= flag);
  log(big.length ? `  FLAG: ${big.length} blinks of ${flag} px or more` : `  ok: none of ${flag} px or more`);
  return { ok: !big.length, count: ev.length, big: big.length, minutes };
};

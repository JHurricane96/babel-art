import test from "node:test";
import assert from "node:assert/strict";
import { CLASS_H, NC, drawSlots, slotDefs } from "../tools/strata-lab/vista/sprites.ts";
import { buildBand } from "../tools/strata-lab/vista/grids.ts";
import { FAR, FINE, KIND_COUNT, placeGrids } from "../tools/strata-lab/vista/common.ts";
import { G, ground, landFromWorld, setLand } from "../tools/strata-lab/vista/land.ts";
import { BIOMES, generateWorld } from "../engine/strata/world2d.ts";

test("vista sprites draw at every size class, growing with the class", () => {
  const defs = slotDefs();
  assert.equal(CLASS_H.length, NC);
  for (const { slot, imgs } of drawSlots(0, defs.length)) {
    const d = defs[slot];
    assert.equal(imgs.length, d.maxClass + 1, d.name);
    for (const im of imgs) {
      assert.ok(im.w > 0 && im.h > 0 && im.data.length === im.w * im.h * 4, `${d.name}: an image`);
      assert.ok(im.ax >= 0 && im.ax <= im.w && im.ay >= 0 && im.ay <= im.h + 1, `${d.name}: its foot inside it`);
    }
    if (d.name === "marker") continue;
    const big = imgs[imgs.length - 1].h,
      small = imgs[Math.min(2, imgs.length - 1)].h;
    assert.ok(big >= small, `${d.name}: bigger classes are bigger (${small} -> ${big})`);
    // A sprite fills roughly its class's height (people, trees and plants alike; a stag's antlers
    // and a deer mid-bound rise above the doe's head height deer are scaled by).
    const k = imgs.length - 1,
      over = d.name.startsWith("deer stag") ? 1.8 : 1.6;
    assert.ok(imgs[k].h >= CLASS_H[k] * 0.5 && imgs[k].h <= CLASS_H[k] * over, `${d.name}: ${imgs[k].h} px at class ${CLASS_H[k]}`);
  }
});

test("vista land from a generated world: heights, water, kinds and biomes, no trees on the road", () => {
  const w = generateWorld(20261126, { n: 128 }),
    L = landFromWorld(w);
  setLand(L);
  assert.ok(L.places.length >= 4, `${L.places.length} places to go`);
  assert.ok(L.rivers.length / 7 > 20, "rivers traced");
  const p = L.places[0];
  placeGrids(p.x, p.z, L.n * L.cell);
  // A straight walk across the middle of the fine grid.
  const mid = FINE.z0 + FINE.cell * FINE.n * 0.5,
    route = [[FINE.x0 + 300, mid], [FINE.x0 + FINE.cell * FINE.n - 300, mid]],
    r0 = Math.floor((mid - FINE.z0) / FINE.cell) - 8,
    band = buildBand(0, r0, r0 + 16, FINE, route);
  for (let i = 0; i < band.h.length; i++) {
    assert.ok(Number.isFinite(band.h[i]) && band.h[i] > -3000 && band.h[i] < 8000, `height ${band.h[i]}`);
    assert.ok(band.kind[i * 2] < KIND_COUNT, "a kind of ground");
    assert.ok(band.kind[i * 2 + 1] < BIOMES.length || band.kind[i * 2 + 1] === 255, "a biome");
  }
  const t = band.trees;
  for (let i = 0; i < t.length; i += 6)
    if (t[i] > route[0][0] && t[i] < route[1][0]) assert.ok(Math.abs(t[i + 2] - mid) > 4, `a tree stands on the road at ${t[i].toFixed(0)}, ${t[i + 2].toFixed(0)}`);
  // The far grid covers the whole world.
  assert.equal(FAR.x0, 0);
  assert.ok(Math.abs(FAR.cell * FAR.n - L.n * L.cell) < 1);
});

import { append, cumulativeOf, planJourney, refine } from "../tools/strata-lab/vista/journey.ts";

test("vista journey: a tour through the places round the water, walked out in stretches", () => {
  const w = generateWorld(20261126, { n: 128 }),
    L = landFromWorld(w);
  setLand(L);
  const j = planJourney(L);
  assert.ok(j.stops.length >= 4, `${j.stops.length} stops`);
  for (let i = 1; i < j.stops.length; i++) assert.ok(j.stops[i].at > j.stops[i - 1].at, "stops in order along the route");
  const total = j.coarseAt[j.coarseAt.length - 1];
  assert.ok(total > 20000, `${(total / 1000).toFixed(1)} km`);
  // The first 10 km walked out: round lakes and the sea, continuous.
  const walk = [];
  let cursor = 0;
  while (cursor < Math.min(total, 10000)) {
    const end = walk.length ? walk[walk.length - 1] : j.coarse[0],
      to = Math.min(total, cursor + 2500),
      more = refine(j, end[0], end[1], to);
    cursor = to;
    if (more) append(walk, more);
  }
  const cum = cumulativeOf(walk);
  assert.ok(cum[cum.length - 1] > 8000, `${cum[cum.length - 1]} m walked out`);
  let wet = 0;
  for (let i = 1; i < walk.length; i++) {
    assert.ok(cum[i] - cum[i - 1] < 40, `a gap of ${(cum[i] - cum[i - 1]).toFixed(0)} m in the walk`);
    const h = ground(walk[i][0], walk[i][1]);
    if (G.level > h && (G.lake || G.sea)) wet++;
  }
  assert.ok(wet === 0, `${wet} points of the walk in a lake or the sea`);
});

test("vista grids: trees hang on the world's cells, so a grid laid elsewhere grows the same ones", () => {
  const w = generateWorld(20261126, { n: 128 }),
    L = landFromWorld(w);
  setLand(L);
  const p = L.places[1],
    a = { x0: Math.round(p.x - 2000), z0: Math.round(p.z - 200), cell: 2, n: 2048 },
    b = { ...a, x0: a.x0 + 2 * 37 },
    key = (t, i) => `${t[i].toFixed(2)},${t[i + 2].toFixed(2)},${t[i + 3].toFixed(2)}`,
    ta = buildBand(0, 40, 80, a, []).trees,
    tb = buildBand(0, 40, 80, b, []).trees,
    inB = new Set();
  for (let i = 0; i < tb.length; i += 6) inB.add(key(tb, i));
  let shared = 0;
  for (let i = 0; i < ta.length; i += 6)
    if (ta[i] > b.x0 + 4 && ta[i] < a.x0 + a.cell * a.n - 4) {
      assert.ok(inB.has(key(ta, i)), `the tree at ${ta[i].toFixed(0)}, ${ta[i + 2].toFixed(0)} is not in the other placement`);
      shared++;
    }
  assert.ok(shared > 0 || ta.length === 0, "trees to compare");
});

import { assemble, packSlot, partAt, partH } from "../tools/strata-lab/vista/pack.ts";

test("vista packs: every height has an image, spans grow by whole rows, parts step a pixel at a time", () => {
  const defs = slotDefs();
  for (const name of ["oak 0", "spruce 1", "pine 2", "shrub", "grass", "boulder 0", "outcrop 2", "rubble 1", "heather 0", "sage 1", "rosette 2", "palm 0", "acacia 1", "willow 0", "joshua-tree 0", "snag 1", "tallgrass 0", "reed 1", "moss 1", "daisy 0", "cushion 1", "person 0 0 0"]) {
    const slot = defs.findIndex((d) => d.name === name),
      p = packSlot(slot, defs[slot]),
      pl = p.plan;
    // Exact images up to E, spans from E + 1 (each from the height after the last; a recipe drawn
    // at several sizes has one from each), parts from T, to K.
    assert.equal(p.exact.length, pl.E, `${name}: an image for each small height`);
    const first = p.spans[0],
      top = p.spans[p.spans.length - 1];
    for (let i = 1; i < p.spans.length; i++) assert.equal(p.spans[i].h0, p.spans[i - 1].h1 + 1, `${name}: span ${i} starts the height after the last ends`);
    if (pl.T) {
      assert.equal(first.h0, pl.E + 1);
      assert.equal(top.h1, pl.T - 1, `${name}: the spans run up to where parts take over`);
      assert.ok(p.parts.length > 10 && p.parts.length < 400, `${name}: ${p.parts.length} parts`);
    } else if (pl.K > pl.E) assert.deepEqual([first.h0, top.h1], [pl.E + 1, pl.K], `${name}: the spans run to K`);
    // A span: each height keeps every row it kept below, and rows in proportion to its height (the
    // drawing stands for a height whatever its own: a tree's, T px, where the parts take over;
    // anything else's, the span's last): a pixel more of sprite puts back about as many rows as the
    // drawing has per pixel (one, for a drawing as tall as it stands for).
    for (const sp of p.spans) {
      const k = sp.pic.h / (pl.T || sp.h1),
        rowsAt = (H) => {
          const o = (H - sp.h0) * 6;
          return new Set(sp.rows.subarray(sp.per[o], sp.per[o] + sp.per[o + 2]));
        };
      for (let H = sp.h0; H < sp.h1; H++) {
        const a = rowsAt(H),
          b = rowsAt(H + 1),
          more = b.size - a.size;
        assert.ok(more >= (k >= 1 ? 1 : 0) && more <= Math.ceil(k), `${name}: ${more} rows more at ${H + 1} px (${k.toFixed(2)} a pixel)`);
        assert.ok(Math.abs(b.size - k * (H + 1)) <= 1, `${name}: ${b.size} rows at ${H + 1} px`);
        for (const r of a) assert.ok(b.has(r), `${name}: row ${r} kept from ${H} to ${H + 1} px`);
      }
    }
    // Parts: one pixel more of tree moves each part at most a pixel and adds at most a row to it.
    for (const q of p.parts)
      for (let H = pl.T; H < pl.K; H++) {
        const h0 = partH(q.pic.h, H, pl.K),
          h1 = partH(q.pic.h, H + 1, pl.K);
        assert.ok(h1 - h0 === 0 || h1 - h0 === 1, `${name}: a part grows a row at a time`);
        assert.ok(Math.abs(partAt(q.cx, H + 1, pl.K) - partAt(q.cx, H, pl.K)) <= 1 && Math.abs(partAt(q.cy, H + 1, pl.K) - partAt(q.cy, H, pl.K)) <= 1, `${name}: a part moves a pixel at a time`);
      }
    // Where parts take over, they make the span's own drawing (so the hand-over changes nothing).
    if (pl.T) {
      const at = assemble(p.parts, pl.T, pl.K);
      assert.deepEqual([at.w, at.h], [top.pic.w, top.pic.h], `${name}: the same size at ${pl.T} px`);
      let diff = 0;
      for (let i = 0; i < at.w * at.h; i++) if (at.data[i * 4] !== top.pic.data[i * 4] || (at.data[i * 4 + 3] > 0) !== (top.pic.data[i * 4 + 3] > 0)) diff++;
      assert.equal(diff, 0, `${name}: the same pixels at ${pl.T} px`);
    }
  }
});

import { FORMAT, bytesOf, matches } from "../tools/strata-lab/vista/cache.ts";

test("vista saved land: only a record made by the same code, for the same day and size, is used", () => {
  const want = { format: FORMAT, code: "abc", seed: 20261126, n: 512 },
    value = { n: 512, h: new Float32Array(4) },
    rec = { kind: "land", ...want, made: 0, bytes: 16, value },
    valid = (v) => v?.n === 512;
  assert.ok(matches(rec, "land", want, valid));
  for (const [k, v] of [["format", FORMAT + 1], ["code", "abd"], ["seed", 20261127], ["n", 256], ["kind", "sprites"]])
    assert.ok(!matches({ ...rec, [k]: v }, "land", want, valid), `a different ${k} is not used`);
  assert.ok(!matches({ ...rec, value: { n: 256 } }, "land", want, valid), "a value of the wrong shape is not used");
  for (const junk of [null, undefined, 3, "land", {}]) assert.ok(!matches(junk, "land", want, valid));
  // Its size: the bytes in its typed arrays (each counted once).
  const a = new Uint8Array(10);
  assert.equal(bytesOf({ a, b: { c: new Float32Array(5), again: a }, n: 3 }), 30);
});

test("the three stop for what the animals play: once, a little before its best moment, never on a bridge, and go on when it is over", async () => {
  const { Watch } = await import("../tools/strata-lab/painted/shots.ts"), s = { id: "hunt/1", stop: true, begun: 100, best: 112, ends: 130 }, stands = (w, of, free = () => true, seen = () => true) => { const out = []; let was = false; for (let t = 95; t < 150; t += 1 / 30) { const now = w.step(t, 1.4, t >= 100 && seen(t) ? of : { ...of, begun: undefined }, free(t)); if (now !== was) out.push([now, t]), (was = now); } return out; };
  const w = new Watch(), a = stands(w, s);
  assert.equal(a.length, 2); assert.ok(a[0][0] && a[0][1] > 106 && a[0][1] < 111, `stood at ${a[0][1]}`); assert.ok(a[1][1] - a[0][1] <= Watch.HOLD + 0.1 && a[1][1] > 115, `on again at ${a[1][1]}`);
  assert.equal(stands(w, s).length, 0, "not twice for the same");
  assert.equal(stands(new Watch(), { ...s, stop: false }).length, 0);
  assert.equal(stands(new Watch(), s, () => false).length, 0, "not on a bridge");
  // (over early: they do not stand till the longest time is up)
  const e = stands(new Watch(), { ...s, ends: 118 }); assert.ok(e[1][1] < 115.2 && e[1][1] > 112);
  // (somebody else to look at, or it is gone for a second: they stand; for longer: they go on)
  const w2 = new Watch(); let on = 0; for (let t = 105; t < 125; t += 1 / 30) on += w2.step(t, 1.4, t > 112.5 && t < 113.3 ? undefined : s, true) ? 1 / 30 : 0; assert.ok(on > 11);
});

test("the lens draws in while they watch only as far as they and all of the scene stay in the picture, softly, and comes back to just what it was", async () => {
  const { Lens } = await import("../tools/strata-lab/painted/shots.ts"), deg = Math.PI / 180, up = 22.5 * deg, half = Math.atan(Math.tan(up) * (16 / 9));
  assert.equal(Lens.room(half, up, 0.2, 0.05, 0.25, 0.08), Lens.MOST, "a small scene close beside them: all the way");
  for (const [a, wide, feet, top] of [[0.9, 0.2, 0.4, 0.05], [0.2, 0.6, 0.3, 0.05], [1.2, 0.1, 0.3, 0], [0.3, 0.1, 0.6, 0]]) {
    const z = Lens.room(half, up, a, wide, feet, top), h = Math.atan(Math.tan(half) / z), v = Math.atan(Math.tan(up) / z);
    assert.ok(z >= 1 && z < Lens.MOST, `${z}`);
    if (z > 1) assert.ok(0.64 * a <= h && 0.36 * a + wide <= h && feet - top <= 2 * v, `they stay in it: ${[a, wide, feet, top]} at ${z}`);
  }
  assert.equal(Lens.room(10 * deg, 29 * deg, 0.4, 0.2, 0.3, 0.05), 1, "a phone held upright: not at all");
  const l = new Lens(); let was = 1, worst = 0; for (let t = 0; t < 6; t += 1 / 30) { const k = l.step(1 / 30, 1.4); (worst = Math.max(worst, Math.abs(k - was) * 30)), (was = k); assert.ok(k < 1.401); }
  assert.ok(was > 1.395 && worst < 0.36, `${was}, ${worst} a second`);
  for (let t = 0; t < 9; t += 1 / 30) l.step(1 / 30, 1); assert.equal(l.now, 1);
});

test("no giant's boughs hang where the eye goes along the way", async () => {
  const { REACH, fitting } = await import("../tools/strata-lab/painted/lands.ts"), { grown } = await import("../tools/strata-lab/painted/trees.ts"), { TREE_KINDS } = await import("../tools/strata-lab/vista/common.ts");
  for (const name of Object.keys(REACH)) {
    const kind = TREE_KINDS.findIndex((t) => t.name === name);
    for (let seed = 0; seed < 6; seed++) for (const tall of [30, 38, 44, 52, 63, 72]) {
      const { pos } = grown(kind, seed, 0); let most = 0;
      for (let v = 0; v < pos.length; v += 3) if (pos[v + 1] * tall > 3 && pos[v + 1] * tall < 8.5) most = Math.max(most, Math.hypot(pos[v], pos[v + 2]) * tall);
      assert.ok(most <= REACH[name] * tall + 0.3, `${name} ${seed} of ${tall} m: ${most.toFixed(1)}`);
    }
    const far = 19, h = fitting(kind, 63, (r) => r < far); assert.ok(h > 25 && 1.5 + REACH[name] * h < far, `${name}: ${h}`);
  }
  assert.equal(fitting(TREE_KINDS.findIndex((t) => t.name === "pine"), 63, () => false), 63);
});

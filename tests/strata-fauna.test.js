import test from "node:test";
import assert from "node:assert/strict";
import { Herds, animalAt } from "../tools/strata-lab/vista/fauna/herds.ts";
import { DEER_FACINGS, DEER_KINDS, DEER_POSES, deer } from "../tools/strata-lab/vista/fauna/deer.ts";

// A made-up land: gentle hills, a river (x in 1960..2040) and a lake (round 3000, 900), grass the
// deer like everywhere else. The party walks along z = 0 at 1.35 m/s from x = 0.
const RIVER = (x) => Math.abs(x - 2000) < 40,
  LAKE = (x, z) => Math.hypot(x - 3000, z - 900) < 250;
const land = {
  height: (x, z) => 20 * Math.sin(x / 300) * Math.cos(z / 410),
  water: (x, z) => RIVER(x) || LAKE(x, z),
  liking: (x, z) => (RIVER(x) || LAKE(x, z) ? 0 : 0.8),
};
const WALK = 1.35,
  party = (t) => ({ x: t * WALK, z: 0 });

function herdsAlong(H, x0, x1) {
  const seen = new Map();
  for (let x = x0; x <= x1; x += 200) for (const h of H.near(x, 0, 600)) seen.set(h.id, h);
  return [...seen.values()];
}

test("fauna: herds are laid out the same from the same seed, and differently from another", () => {
  const a = herdsAlong(new Herds(7, land), 0, 6000),
    b = herdsAlong(new Herds(7, land), 0, 6000),
    c = herdsAlong(new Herds(8, land), 0, 6000);
  assert.ok(a.length >= 5, `some herds (${a.length})`);
  assert.deepEqual(
    a.map((h) => [h.id, h.home, h.members.length]),
    b.map((h) => [h.id, h.home, h.members.length]),
  );
  assert.notDeepEqual(
    a.map((h) => h.home),
    c.map((h) => h.home),
  );
  for (const h of a) {
    assert.ok(h.members.length >= 1 && h.members.length <= 9, `${h.id}: ${h.members.length} deer`);
    assert.ok(!land.water(...h.home), `${h.id}: home on dry land`);
  }
});

test("fauna: no deer stands in water, moves impossibly fast or backwards, or jumps, over a walk past them", () => {
  const H = new Herds(11, land),
    herds = herdsAlong(H, 0, 5000),
    last = new Map();
  let fled = 0,
    wet = 0,
    backwards = 0,
    backAt = "",
    worst = 0,
    worstAt = "";
  // Walk the party past them at 1x (half-second steps, as a few frames would see it).
  for (let t = 0; t <= 5000 / WALK; t += 0.5) {
    const p = party(t);
    for (const h of herds) {
      if (Math.hypot(h.home[0] - p.x, h.home[1] - p.z) > 1500) continue;
      const st = H.at(h, t, party);
      h.members.forEach((m, i) => {
        const a = animalAt(m, i, st, t),
          key = `${h.id}:${i}`,
          was = last.get(key);
        if (land.water(a.x, a.z)) wet++;
        if (was && was.t === t - 0.5) {
          const v = Math.hypot(a.x - was.x, a.z - was.z) / 0.5;
          if (v > worst) (worst = v), (worstAt = `${key} at ${t} s (${was.mode} -> ${st.mode})`);
          // Moving, it faces the way it goes (within a right angle), before or after (it may turn as
          // it sets off or stops).
          const along = (hd) => (a.x - was.x) * Math.sin(hd) + (a.z - was.z) * Math.cos(hd);
          if (v > 0.3 && along(was.heading) < 0 && along(a.heading) < 0 && !backwards++) backAt = `${key} at ${t} s, ${st.mode} ${a.pose}, ${v.toFixed(2)} m/s`;
        }
        last.set(key, { x: a.x, z: a.z, t, mode: st.mode, heading: a.heading });
      });
    }
  }
  for (const h of herds) fled += h.flights.length;
  assert.equal(wet, 0, "deer in water");
  assert.equal(backwards, 0, `deer moving backwards (first: ${backAt})`);
  assert.ok(fled >= 1, "some herd ran from the party");
  // A deer runs at 9 m/s, and closes up into file as it goes: never much faster.
  assert.ok(worst < 14, `fastest deer ${worst.toFixed(1)} m/s (${worstAt})`);
});

test("fauna: a seek finds each herd where the walk left it", () => {
  const walked = new Herds(5, land),
    sought = new Herds(5, land),
    herds = herdsAlong(walked, 0, 4000);
  // Walk to each moment (2 s steps), then seek a fresh copy straight to it: the same states.
  for (let t = 0; t <= 3000; t += 2) for (const h of herds) walked.at(h, t, party);
  const seekHerds = new Map(herdsAlong(sought, 0, 4000).map((h) => [h.id, h]));
  for (const t of [3000]) {
    for (const h of herds) {
      const a = walked.at(h, t, party),
        b = sought.at(seekHerds.get(h.id), t, party);
      assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < 0.01 && a.mode === b.mode, `${h.id} at ${t}: walked ${a.mode} (${a.x.toFixed(1)}, ${a.z.toFixed(1)}), sought ${b.mode} (${b.x.toFixed(1)}, ${b.z.toFixed(1)})`);
    }
  }
  // And back: seeking to an earlier moment forgets the flights since.
  for (const h of herds) {
    const back = walked.at(h, 800, party),
      fresh = new Herds(5, land),
      fh = herdsAlong(fresh, 0, 4000).find((g) => g.id === h.id),
      want = fresh.at(fh, 800, party);
    assert.ok(Math.hypot(back.x - want.x, back.z - want.z) < 0.01, `${h.id}: back at 800 s`);
  }
});

test("fauna: every deer drawing is whole, and taller drawings for taller heights", () => {
  for (const kind of DEER_KINDS)
    for (const [pose, n] of DEER_POSES)
      for (let f = 0; f < n; f++)
        for (const fc of DEER_FACINGS) {
          let prev = 0;
          for (const H of [14, 20, 28, 40, 64]) {
            const im = deer(H, kind, pose, f, fc);
            assert.ok(im.w > 0 && im.h > 0, `${kind} ${pose} ${f} ${fc} at ${H}`);
            assert.ok(im.h >= prev, `${kind} ${pose} ${f} ${fc}: ${prev} then ${im.h} at ${H}`);
            prev = im.h;
          }
        }
});

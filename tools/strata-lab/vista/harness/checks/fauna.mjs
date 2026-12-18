// The deer (fauna/), as the walk passes herds (the world; a few frames drawn). From the start of
// the walk, the first `herds` places it passes a herd are each walked through at 1x, from 300 m
// before to 300 m after, a step of `dt` s at a time (nothing drawn), Auto choosing the shots. Every
// deer handed to the GPU is looked at each step:
//   float / sink  its foot over 0.15 m off the ground as drawn there (the terrain's patches)
//   wet           standing in a lake, the sea or a river's channel
//   fast          moving over 15 m/s (a deer runs at 9, closing up into file as it goes)
//   backwards     drawn side-on facing one way on screen while it moves the other way
//   sliding       moving over 1.5 m/s while drawn grazing or standing
// (these three on deer on screen and 4 px tall or more: smaller, a metre is a pixel or so)
//   blink         a deer 2 px tall or more there one step and gone the next (or the reverse)
//   in a tree     within 0.6 m of a tree's trunk (every 5th step)
// and how near the party comes to any deer (they should run first), how long deer show 6 px tall or
// more, and each herd's flights. Then a seek away and back: each deer must be where it was. Shots
// (drawn frames, deer at 2x beside each) of each herd when its deer first show 8 px tall, while
// running, and the nearest they show: of up to 4 moments they grow largest on screen, the one
// where the ID pass shows most of a deer (not behind trees or the land). In `out/fauna-TAG/`.
// About 30 s a herd.
//
//   run.mjs fauna [seed=20261127] [herds=3] [dt=0.2] [from=0] [tag=now] [shots=1]
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { png } from "../lib.mjs";

export const page = (args) => `world:${args.seed ?? 20261127}`;

const W = 980,
  H = 637;

export default async ({ page, args, log, out }) => {
  const nHerds = Number(args.herds ?? 3),
    dt = Number(args.dt ?? 0.2),
    tag = args.tag ?? "now",
    shots = String(args.shots ?? 1) !== "0",
    dir = out(`fauna-${tag}`);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  // Where the walk passes herds.
  const passes = await page.evaluate(
    ([from, n]) => {
      const v = window.vista,
        out = [];
      let at = from;
      while (out.length < n) {
        const h = v.herdAlong(at, 1);
        if (!h) break;
        if (!out.some((o) => o.herd === h.herd)) out.push(h);
        at = h.v + 700;
      }
      return out;
    },
    [Number(args.from ?? 0), nHerds],
  );
  log(`herds passed: ${passes.map((p) => `${p.herd} at ${p.v} m`).join(", ") || "none"}`);
  const flags = [],
    report = [],
    files = [];
  let shotN = 0;
  const shoot = async (name, note) => {
    const r = await page.evaluate(() => {
      const v = window.vista;
      v.step(0.001, true);
      const a = v.readArt(),
        st = v.state(),
        list = v.animals().list,
        cam = st.cam,
        sy = Math.sin(cam.yaw),
        cy = Math.cos(cam.yaw),
        F = 980 / 2 / Math.tan(Math.PI / 6),
        hz = Math.round(637 * 0.4),
        box = [1e9, 1e9, -1e9, -1e9];
      // (Where the deer are on screen: a box round them, to show at 2x.)
      for (const d of list) {
        const dep = (d.x - cam.x) * sy + (d.z - cam.z) * cy,
          lat = (d.x - cam.x) * cy - (d.z - cam.z) * sy;
        if (dep < 1) continue;
        const px = 490 + (lat * F) / dep,
          foot = hz + ((cam.y - d.y) * F) / dep,
          h = (1.5 * F) / dep;
        if (h < 3 || px < 0 || px >= 980 || foot >= 637 + h * 0.2 || foot - h < 0) continue;
        box[0] = Math.min(box[0], px - h);
        box[1] = Math.min(box[1], foot - h * 1.4);
        box[2] = Math.max(box[2], px + h);
        box[3] = Math.max(box[3], foot + h * 0.3);
      }
      let s = "";
      for (let i = 0; i < a.length; i += 8192) s += String.fromCharCode.apply(null, a.subarray(i, i + 8192));
      return { b64: btoa(s), s: Math.round(st.s), mode: st.current, box };
    });
    const raw = Buffer.from(r.b64, "base64"),
      img = new Uint8Array(W * H * 4);
    for (let y = 0; y < H; y++) img.set(raw.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4);
    const file = `${String(++shotN).padStart(2, "0")}-${name}.png`;
    png(`${dir}/${file}`, W, H, img, 1);
    files.push(`${file}: ${note} (walk at ${r.s} m, camera ${r.mode})`);
    const [x0, y0, x1, y1] = r.box;
    if (x1 > x0) {
      // The deer at 2x (at least 160 x 100 px of the frame round them).
      const cx = (x0 + x1) / 2,
        cy = (y0 + y1) / 2,
        bw = Math.min(W, Math.max(160, x1 - x0 + 40)),
        bh = Math.min(H, Math.max(100, y1 - y0 + 30)),
        bx = Math.round(Math.max(0, Math.min(W - bw, cx - bw / 2))),
        by = Math.round(Math.max(0, Math.min(H - bh, cy - bh / 2))),
        w = Math.round(bw),
        h = Math.round(bh),
        crop = new Uint8Array(w * h * 4);
      for (let y = 0; y < h; y++) crop.set(img.subarray(((by + y) * W + bx) * 4, ((by + y) * W + bx + w) * 4), y * w * 4);
      const zoom = file.replace(".png", "-deer.png");
      png(`${dir}/${zoom}`, w, h, crop, 2);
      files.push(`${zoom}: the deer in it at 2x (from ${bx}, ${by})`);
    }
  };
  const t0 = Date.now();
  for (const pass of passes) {
    const start = Math.max(0, pass.v - 300),
      end = pass.v + 300;
    await page.evaluate(([start]) => {
      const v = window.vista;
      v.paused = false;
      v.speed = 1;
      v.setMode("auto");
      v.setS(start);
    }, [start]);
    await page.waitForFunction(() => !window.vista.building, null, { timeout: 0, polling: 200 });
    await page.evaluate(() => {
      const v = window.vista;
      for (let k = 0; k < 10; k++) v.step(1 / 30, false);
      window.__fa = { last: new Map(), steps: 0, seen6: 0, near: Infinity, nearAt: null, fl: {}, biggest: 0, max: 0, ran: false, first8: false, sizes: [] };
    });
    let moments = { first: null, big: null, run: null },
      bigTries = 0,
      shown = null;
    for (;;) {
      const r = await page.evaluate(
        ([dt, end]) => {
          const v = window.vista,
            A = window.__fa,
            F = 980 / 2 / Math.tan(Math.PI / 6),
            flag = (kind, d, note) => {
              const f = (A.fl[kind] ??= { n: 0, ex: [] });
              f.n++;
              if (f.ex.length < 4) f.ex.push(`${d.id}:${d.i} ${d.kind} ${d.pose} at (${d.x.toFixed(0)}, ${d.z.toFixed(0)}), walk ${Math.round(v.state().s)} m: ${note}`);
            };
          let moment = null;
          for (let k = 0; k < 25; k++) {
            const t0 = v.animals().t;
            v.step(dt, false);
            const st = v.state(),
              { t, list } = v.animals(),
              cam = st.cam,
              sy = Math.sin(cam.yaw),
              cy = Math.cos(cam.yaw),
              party = v.routeAt(st.s),
              span = t - t0,
              now = new Map(),
              under = v.groundUnder(list.flatMap((d) => [d.x, d.z]));
            A.steps++;
            let seen6 = false,
              biggest = 0,
              running = false;
            list.forEach((d, j) => {
              const key = `${d.id}:${d.i}`,
                dep = (d.x - cam.x) * sy + (d.z - cam.z) * cy,
                lat = (d.x - cam.x) * cy - (d.z - cam.z) * sy,
                px = dep > 1 ? (1.5 * F) / dep : 0,
                onScreen = dep > 1 && Math.abs(lat * F) / dep < 490 + px,
                g = under[j * 2],
                [h, level, water, river] = v.groundAt(d.x, d.z),
                was = A.last.get(key);
              now.set(key, { ...d, px: onScreen ? px : 0 });
              // (Deer fade out within 6 m of the camera, gone by 3 m, as the page's list does.)
              if (onScreen && dep >= 6 && px >= 6) seen6 = true;
              if (onScreen && dep >= 6 && px > biggest) biggest = px;
              if (d.mode === "run" && onScreen && px >= 6) running = true;
              if (px >= 2 && onScreen && Number.isFinite(g) && Math.abs(d.y - g) > 0.15) flag(d.y > g ? "float" : "sink", d, `${Math.abs(d.y - g).toFixed(2)} m`);
              if (water && (level >= h || river < 0)) flag("wet", d, water === 3 ? "in a river" : "in a lake or the sea");
              const pd = Math.hypot(d.x - party.x, d.z - party.z);
              if (pd < A.near) (A.near = pd), (A.nearAt = `${key} ${d.mode} ${pd.toFixed(1)} m from the party, walk ${Math.round(st.s)} m`);
              if (was && span > 0) {
                const vx = (d.x - was.x) / span,
                  vz = (d.z - was.z) / span,
                  sp = Math.hypot(vx, vz);
                // (Motion on deer 4 px tall or more: smaller, half a metre is under a pixel. Moved
                // off a trunk (main.ts clearOfTrunks), a far deer stepping past one swings round it.)
                if (px >= 4 && onScreen && sp > 15) flag("fast", d, `${sp.toFixed(1)} m/s (${was.pose} -> ${d.pose})`);
                if (px >= 4 && onScreen && sp > 1.5 && (d.pose === "graze" || d.pose === "stand")) flag("sliding", d, `${sp.toFixed(1)} m/s drawn ${d.pose}`);
                // Side-on, moving across the view: facing the way it goes (mirrored: facing left).
                // Across its line of sight (off to the side of the view, that is not the camera's
                // left and right).
                const rx = d.x - cam.x,
                  rz = d.z - cam.z,
                  rd = Math.hypot(rx, rz) || 1,
                  across = (vx * rz - vz * rx) / rd;
                if (px >= 4 && d.fc === 0 && Math.abs(across) > 0.5 && (across < 0) !== (d.mirror === 1)) flag("backwards", d, `moving ${across > 0 ? "right" : "left"} at ${Math.abs(across).toFixed(1)} m/s, facing ${d.mirror ? "left" : "right"}`);
              }
              if (!was && A.steps > 1 && onScreen && px >= 2) flag("blink", d, `appeared ${px.toFixed(1)} px tall`);
            });
            for (const [key, d] of A.last) if (!now.has(key) && d.px >= 2) flag("blink", d, `vanished ${d.px.toFixed(1)} px tall`);
            // Standing in a tree's trunk (every 5th step: the trees in view, as culled for it).
            if (A.steps % 5 === 0) {
              const T = v.drawn().trees;
              for (const d of list) {
                const e = now.get(`${d.id}:${d.i}`);
                if (!e || e.px < 3) continue;
                for (let k = 0; k < T.length; k += 6)
                  if (Math.abs(T[k] - d.x) < 0.6 && Math.abs(T[k + 2] - d.z) < 0.6 && Math.hypot(T[k] - d.x, T[k + 2] - d.z) < 0.6) {
                    flag("in a tree", d, `${Math.hypot(T[k] - d.x, T[k + 2] - d.z).toFixed(2)} m from a trunk (${T[k + 3].toFixed(0)} m tree)`);
                    break;
                  }
              }
            }
            if (biggest >= 10) A.sizes.push([st.s, biggest]);
            A.last = now;
            if (seen6) A.seen6 += span;
            A.max = Math.max(A.max, biggest);
            if (biggest >= 8 && !A.first8) (A.first8 = true), (moment = moment ?? "first");
            if (running && !A.ran) (A.ran = true), (moment = moment ?? "run");
            if (biggest > A.biggest * 1.25 && biggest >= 12) (A.biggest = biggest), (moment = moment ?? "big");
            if (moment || st.s >= end) break;
          }
          return { s: v.state().s, moment, biggest: A.biggest };
        },
        [dt, end],
      );
      if (r.moment && shots && r.moment !== "big") {
        // (A shot when the deer first show and when they first run.)
        moments[r.moment] = r.s;
        await shoot(`${pass.herd.replace(",", "_")}-${r.moment}`, r.moment === "first" ? "the deer first 8 px tall" : "the herd running from the party");
      }
      if (r.moment === "big" && shots && bigTries < 4) {
        // The deer larger on screen than before: drawn, and as the ID pass, kept if more of a deer
        // shows than in the last kept (not behind trees or the land). (A seek back would not do:
        // the camera picks a fresh view after a seek.)
        bigTries++;
        const before = files.length;
        await shoot(`${pass.herd.replace(",", "_")}-near`, "NEAR");
        const seen = await page.evaluate(() => {
          const r = window.vista.idFrame(3).seen;
          return { n: r.reduce((a, d) => a + d.n, 0), most: r.reduce((a, d) => Math.max(a, d.n), 0), deer: r.length };
        });
        const made = files.splice(before);
        if (seen.most > (shown?.most ?? 0)) {
          for (const f of shown?.files ?? []) rmSync(`${dir}/${f.split(":")[0]}`, { force: true });
          made[0] = made[0].replace("NEAR", `the deer nearest as they show: ${seen.deer} showing, ${seen.n} px of them, the most of one ${seen.most} px, ${r.biggest.toFixed(0)} px tall`);
          shown = { ...seen, files: made };
        } else for (const f of made) rmSync(`${dir}/${f.split(":")[0]}`, { force: true });
      }
      if (r.s >= end) break;
    }
    if (shown) files.push(...shown.files);
    // Seek away and back: the same deer in the same places.
    const seek = await page.evaluate(async ([end]) => {
      const v = window.vista,
        snap = () => {
          v.step(0, false);
          return { s: v.state().s, list: v.animals().list.map((d) => ({ key: `${d.id}:${d.i}`, x: d.x, z: d.z, pose: d.pose })) };
        };
      v.setS(end);
      const a = snap();
      v.setS(end + 2500);
      return a;
    }, [end]);
    await page.waitForFunction(() => !window.vista.building, null, { timeout: 0, polling: 200 });
    await page.evaluate(([s]) => window.vista.setS(s), [seek.s]);
    await page.waitForFunction(() => !window.vista.building, null, { timeout: 0, polling: 200 });
    const back = await page.evaluate(() => {
      const v = window.vista;
      v.step(0, false);
      return { s: v.state().s, list: v.animals().list.map((d) => ({ key: `${d.id}:${d.i}`, x: d.x, z: d.z, pose: d.pose })) };
    });
    let moved = 0,
      worstMove = 0;
    if (Math.abs(back.s - seek.s) < 1e-6) {
      const at = new Map(back.list.map((d) => [d.key, d]));
      for (const d of seek.list) {
        const b = at.get(d.key),
          m = b ? Math.hypot(b.x - d.x, b.z - d.z) : Infinity;
        if (m > 0.05) moved++;
        worstMove = Math.max(worstMove, m);
      }
    }
    const A = await page.evaluate(() => {
      const A = window.__fa;
      return { steps: A.steps, seen6: A.seen6, near: A.near, nearAt: A.nearAt, fl: A.fl, biggest: A.max };
    });
    const herdInfo = await page.evaluate(([v]) => {
      const p = window.vista.routeAt(v);
      return window.vista.herds(p.x, p.z, 400);
    }, [pass.v]);
    const h = herdInfo.find((g) => g.id === pass.herd);
    const line = [
      `${pass.herd} (walk ${pass.v} m): ${h ? `${h.n} deer, flight ${h.flight.toFixed(0)} m, ran ${h.flights.length}x` : "?"}`,
      `  deer 6 px or taller for ${A.seen6.toFixed(0)} s, largest ${A.biggest.toFixed(0)} px; nearest the party: ${A.near === Infinity ? "-" : A.nearAt}`,
      ...(shown ? [`  as drawn, nearest: ${shown.deer} deer showing, the most of one ${shown.most} px`] : shots ? ["  as drawn: no deer showing at the moments they were largest on screen"] : []),
      `  seek away and back: ${Math.abs(back.s - seek.s) < 1e-6 ? `${moved} of ${seek.list.length} deer moved (most ${worstMove === Infinity ? "gone" : `${worstMove.toFixed(2)} m`})` : `landed at ${back.s.toFixed(1)}, not ${seek.s.toFixed(1)}: not compared`}`,
    ];
    for (const [kind, f] of Object.entries(A.fl)) {
      line.push(`  ${kind}: ${f.n}${f.ex.map((e) => `\n    ${e}`).join("")}`);
      flags.push(`${pass.herd} ${kind} ${f.n}`);
    }
    if (moved) flags.push(`${pass.herd} seek: ${moved} moved`);
    if (A.near < 20) flags.push(`${pass.herd}: a deer ${A.near.toFixed(1)} m from the party`);
    report.push(line.join("\n"));
    log(line.join("\n"));
  }
  writeFileSync(`${dir}/index.txt`, [`fauna check, seed ${args.seed ?? 20261127}`, ...report, "", "Shots:", ...files].join("\n") + "\n");
  log(`${files.length} pictures in ${dir} (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
  return { ok: flags.length === 0 && passes.length > 0, flags, herds: passes.length };
};

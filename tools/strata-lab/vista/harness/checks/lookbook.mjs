// Review shots: a pinned day's world (the same world every time, so rounds compare like with like),
// shot as a visitor sees it at each place on the journey, wide (the camera's own choice) and close
// behind the party. Then strips of frames in motion: walking (with the blocks that changed in a way
// no small shift explains outlined in red: pops, flicker), at 100x, and in the seconds after a seek
// (things missing or arriving late). Each shot whole (980 x 637, the wall's art pixels) and its
// foreground twice the size; a contact sheet; an index. What the tester
// (.claude/agents/vista-tester.md) looks at. Each round: the pinned day, and a fresh one
// (seed=<another day> stops=3), so nothing is tuned to the same frames.
//
//   run.mjs lookbook [seed=20261127] [stops=8] [strips=1] [tag=now]     -> OUT/lookbook-TAG/
//   run.mjs lookbook seed=20270102 places=1,4 strips=0    (only those places, numbered as the
//   page's journey has them: journey.ts --places lists them with their biomes)
//   ids=1: beside each shot, NN-name-ids.tsv: every tree and cover sprite in it, by name, with
//   its box on the shot, so a thing seen at a pixel can be named (one more frame drawn a shot);
//   ids=saguaro,barrel only those kinds; idsMin=16 the fewest pixels a sprite shows to be listed
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { png } from "../lib.mjs";

export const page = (args) => `world:${args.seed ?? 20261127}`;
const W = 980,
  H = 637,
  BS = 8,
  // The foreground: the middle half across, the lower half down.
  FG = [245, 318, 490, 319];
/** The 8 x 8 blocks (their top-left pixel index) whose change from `a` to `b` no whole-pixel shifts
 * of up to 4 across and 2 down or up explain, each row of the block shifted on its own (as the
 * ground moves under a camera walking forward: nearer rows further), and each pixel left let off
 * if its colour is next to where the shift puts it (the ground is drawn afresh at every pixel, so
 * a camera moving a fraction of a pixel redraws busy ground, a field of stones, a pixel off here
 * and there), with 12 or more of its 64 pixels left differing: pops, flicker, things appearing;
 * motion alone leaves few. */
function unexplainedBlocks(a, b) {
  const A = new Uint32Array(a.buffer, a.byteOffset, W * H),
    B = new Uint32Array(b.buffer, b.byteOffset, W * H),
    out = [];
  for (let by = 0; by + BS <= H; by += BS)
    for (let bx = 0; bx + BS <= W; bx += BS) {
      let left = 0;
      for (let y = 0; y < BS && left < 12; y++) {
        let best = BS,
          at = [0, 0];
        for (let sy = -2; sy <= 2 && best > 0; sy++)
          for (let sx = -4; sx <= 4 && best > 0; sx++) {
            if (bx + sx < 0 || by + y + sy < 0 || bx + sx + BS > W || by + y + sy >= H) continue;
            let m = 0;
            for (let x = 0; x < BS && m < best; x++) if (B[(by + y) * W + bx + x] !== A[(by + y + sy) * W + bx + x + sx]) m++;
            if (m < best) (best = m), (at = [sx, sy]);
          }
        // (What the best shift leaves: a pixel whose colour is a pixel off from where it puts it.)
        if (best > 0)
          for (let x = 0; x < BS; x++) {
            const v = B[(by + y) * W + bx + x],
              ax = bx + x + at[0],
              ay = by + y + at[1];
            if (v === A[ay * W + ax]) continue;
            let near = false;
            for (let dy = -1; dy <= 1 && !near; dy++)
              for (let dx = -1; dx <= 1 && !near; dx++) {
                const qx = ax + dx,
                  qy = ay + dy;
                if (qx >= 0 && qy >= 0 && qx < W && qy < H && A[qy * W + qx] === v) near = true;
              }
            if (!near) left++;
          }
      }
      const best = left;
      if (best >= 12) out.push(by * W + bx);
    }
  return out;
}
/** A red square round the block at pixel index `b`. */
function outline(img, b) {
  const bx = b % W,
    by = Math.floor(b / W);
  for (let k = 0; k < BS; k++)
    for (const [x, y] of [[bx + k, by], [bx + k, by + BS - 1], [bx, by + k], [bx + BS - 1, by + k]]) img.set([255, 0, 0, 255], (y * W + x) * 4);
}

export default async ({ page, args, log, out }) => {
  const tag = String(args.tag ?? "now"),
    dir = dirname(out(`lookbook-${tag}/x`)),
    shots = [];
  // (A fresh folder: a reused tag left an earlier round's shots beside this one's.)
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const settle = async () => {
    await page.waitForFunction(() => !window.vista.building, null, { timeout: 0, polling: 200 });
    await page.evaluate(() => {
      window.vista.coverNow();
      for (let k = 0; k < 20; k++) window.vista.step(1 / 30, false);
    });
  };
  let lastShown = null;
  const shoot = async (name, note0) => {
    const r = await page.evaluate(() => {
      const v = window.vista;
      v.step(1 / 30, true);
      const a = v.readArt();
      let s = "";
      for (let i = 0; i < a.length; i += 8192) s += String.fromCharCode.apply(null, a.subarray(i, i + 8192));
      return { b64: btoa(s), place: v.place, s: Math.round(v.state().s), mode: v.state().current, arriving: v.state().arriving };
    });
    // (Still building the land after a seek: the page holds its last frame, under a loading note.)
    const note = r.arriving ? `${note0}; the land there still being built: the page shows its last frame and "Building the land…"` : note0;
    const raw = Buffer.from(r.b64, "base64");
    let img = new Uint8Array(W * H * 4);
    for (let y = 0; y < H; y++) img.set(raw.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4);
    // (The page draws nothing then: what is on its canvas is whatever was drawn last, here the ID
    // pass of the shot before when ids=1, sprites in flat colours. A viewer sees the last frame
    // shown: the last shot's.)
    if (r.arriving && lastShown) img = lastShown.slice();
    else lastShown = img;
    const fg = new Uint8Array(FG[2] * FG[3] * 4);
    for (let y = 0; y < FG[3]; y++) fg.set(img.subarray(((FG[1] + y) * W + FG[0]) * 4, ((FG[1] + y) * W + FG[0] + FG[2]) * 4), y * FG[2] * 4);
    const file = `${String(shots.length + 1).padStart(2, "0")}-${name}.png`,
      zoom = file.replace(".png", "-near.png");
    png(`${dir}/${file}`, W, H, img, 1);
    png(`${dir}/${zoom}`, FG[2], FG[3], fg, 2);
    // (ids=1: what stands where in the shot, trees and ground cover, one sprite a line, the
    // largest first: its name, tree or cover, how far (m), how tall (m), its box on the shot (left,
    // top, right, bottom, in the shot's pixels) and how many pixels show. Only sprites showing
    // idsMin pixels or more (default 16); ids=saguaro,barrel keeps only those kinds. None for a
    // shot of the frame held while the land is built: nothing was drawn for it.)
    let ids;
    if (args.ids && !r.arriving) {
      ids = file.replace(".png", "-ids.tsv");
      const kinds = /^(1|true)$/.test(String(args.ids)) ? null : String(args.ids).split(","),
        min = Number(args.idsMin ?? 16);
      const seen = await page.evaluate(() => {
        const v = window.vista,
          names = v.slotNames(),
          out = [];
        for (const [list, kind] of [[0, "tree"], [1, "cover"]]) {
          const f = v.idFrame(list);
          for (const e of f.seen)
            out.push([names[e.slot], kind + (e.parts ? " (in parts)" : ""), Math.round(Math.hypot(e.x - f.cam.x, e.z - f.cam.z) * 10) / 10, Math.round(e.h * 100) / 100, `${e.left},${e.top},${e.right},${e.bottom}`, e.n]);
        }
        return out;
      });
      const rows = seen.filter((e) => e[5] >= min && (!kinds || kinds.some((k) => e[0].startsWith(k)))).sort((a, b) => b[5] - a[5]);
      writeFileSync(`${dir}/${ids}`, ["name\tkind\tdist m\theight m\tleft,top,right,bottom\tpixels", ...rows.map((e) => e.join("\t"))].join("\n") + "\n");
    }
    shots.push({ file, zoom, ids, name, note, biome: r.place, s: r.s, camera: r.mode, img });
    log(`${file}: ${r.place}, ${r.s} m, ${r.mode} (${note})`);
  };
  const places = await page.evaluate(() => {
    const v = window.vista;
    v.paused = false;
    v.speed = 1;
    return v.places;
  });
  const stops = Math.min(places.length, Number(args.stops ?? 8)),
    only = args.places ? String(args.places).split(",").map((n) => Number(n) - 1).filter((i) => i >= 0 && i < places.length) : null,
    which = only ?? [...Array(stops).keys()];
  for (const i of which) {
    await page.evaluate((i) => {
      window.vista.setMode("auto");
      window.vista.jump(i);
    }, i);
    await settle();
    // (Its name once the walk there is known: the ground the walk reaches there.)
    places[i] = await page.evaluate((i) => window.vista.places[i], i);
    await shoot(`place${i + 1}-wide`, `at ${places[i]}, the camera's own choice`);
    await page.evaluate(() => {
      window.vista.setMode("trail");
      for (let k = 0; k < 10; k++) window.vista.step(1 / 30, false);
    });
    await shoot(`place${i + 1}-close`, `at ${places[i]}, close behind the party`);
  }
  // Strips in motion. Walking: consecutive frames at 1x at two places, and the last with the
  // 8 x 8 blocks outlined that changed in a way no shift of up to 4 px across and 2 down explains.
  const strips = [];
  const strip = async (name, note, times, prep) => {
    await prep();
    const frames = [];
    let t = 0;
    for (const at of times) {
      await page.evaluate((dt) => {
        for (let k = 0; k < Math.round(dt * 30) - 1; k++) window.vista.step(1 / 30, false);
      }, at - t);
      t = at;
      await shoot(`${name}-${String(frames.length + 1)}`, `${note}, ${at.toFixed(2)} s in`);
      frames.push(shots[shots.length - 1]);
    }
    for (const f of frames) f.strip = name;
    strips.push({ name, note, frames: frames.map((f) => f.file) });
    return frames;
  };
  if (args.strips ?? 1) {
    for (const i of [which[0], which[2]].filter((i) => i !== undefined)) {
      const fr = await strip(`walk${i + 1}`, `walking at 1x at ${places[i]}`, [0.033, 0.067, 0.1, 0.133, 0.167, 0.2], async () => {
        await page.evaluate((i) => {
          window.vista.setMode("auto");
          window.vista.speed = 1;
          window.vista.jump(i);
        }, i);
        await settle();
      });
      // Where frame to frame change is not motion: outlined on the last frame.
      const last = Uint8Array.from(fr[fr.length - 1].img),
        flagged = new Set();
      for (let k = 1; k < fr.length; k++) for (const b of unexplainedBlocks(fr[k - 1].img, fr[k].img)) flagged.add(b);
      for (const b of flagged) outline(last, b);
      const file = fr[fr.length - 1].file.replace(".png", "-changes.png");
      png(`${dir}/${file}`, W, H, last, 1);
      strips[strips.length - 1].changes = { file, blocks: flagged.size };
      log(`${file}: ${flagged.size} blocks changed in a way no small shift explains`);
    }
    // At speed and after a seek, what a viewer sees depends on time: the workers build land at
    // their own pace, while a frame here takes seconds to draw. So the page is moved on at real-time
    // pace (a frame every 33 ms, not drawn) and only then drawn; and each time after a seek is a
    // seek of its own, 2 km further each time, so nothing comes from what an earlier one built.
    const play = async (seconds) => {
      for (let k = 0; k < Math.round(seconds * 30); k++) {
        const t0 = Date.now();
        await page.evaluate(() => window.vista.step(1 / 30, false));
        await new Promise((r) => setTimeout(r, Math.max(0, 33 - (Date.now() - t0))));
      }
    };
    const timed = async (name, note, times, start, onward = false) => {
      const frames = [];
      let total = 0;
      for (const [k, t] of times.entries()) {
        await start(k);
        // ("built": as soon as the land there is built, the first frame the page draws there.)
        if (t === "built") {
          const t0 = Date.now();
          while ((await page.evaluate(() => window.vista.state().arriving)) && Date.now() - t0 < 30000) await play(1 / 30);
          await shoot(`${name}-${k + 1}`, `${note}, as soon as the land there is built (${((Date.now() - t0) / 1000).toFixed(1)} s in)`);
          frames.push(shots[shots.length - 1]);
          continue;
        }
        await play(t);
        total = onward ? total + t : t;
        await shoot(`${name}-${k + 1}`, `${note}, ${total} s in (real time)`);
        frames.push(shots[shots.length - 1]);
      }
      for (const f of frames) f.strip = name;
      strips.push({ name, note, frames: frames.map((f) => f.file) });
    };
    await page.evaluate(() => {
      const v = window.vista;
      v.setMode("auto");
      v.speed = 1;
      v.jump(0);
    });
    await settle();
    // A second of play at 100x before each frame, each from where the last left off.
    await timed("fast", "walking at 100x", [1, 1, 1], async (k) => {
      if (k === 0) await page.evaluate(() => (window.vista.speed = 100));
    }, true);
    await page.evaluate(() => (window.vista.speed = 1));
    await timed("seek", "after a 2 km seek", [0.1, 0.5, 1, 2, "built"], async () => {
      await page.evaluate(() => window.vista.setS(window.vista.state().s + 2000));
    });
  }
  // Contact sheets, every shot at half size: the places three across (sheet.png), and each strip in
  // a row of its own (STRIP-strip.png).
  const halves = (list, cols, file) => {
    const tw = W / 2,
      th = Math.round(H / 2),
      pad = 4,
      rows = Math.ceil(list.length / cols),
      SW = cols * (tw + pad) + pad,
      SH = rows * (th + pad) + pad,
      sheet = new Uint8Array(SW * SH * 4).fill(30);
    list.forEach((sh, k) => {
      const x0 = pad + (k % cols) * (tw + pad),
        y0 = pad + Math.floor(k / cols) * (th + pad);
      for (let y = 0; y < th; y++)
        for (let x = 0; x < tw; x++) {
          const s = (y * 2 * W + x * 2) * 4;
          sheet.set([sh.img[s], sh.img[s + 1], sh.img[s + 2], 255], ((y0 + y) * SW + x0 + x) * 4);
        }
    });
    png(`${dir}/${file}`, SW, SH, sheet, 1);
  };
  halves(shots.filter((s) => !s.strip), 3, "sheet.png");
  for (const st of strips) halves(shots.filter((s) => s.strip === st.name), st.frames.length, `${st.name}-strip.png`);
  const index = shots.map(({ img, ...rest }) => rest);
  writeFileSync(`${dir}/index.json`, JSON.stringify({ seed: args.seed ?? 20261127, shots: index, strips }, null, 1));
  return { dir, shots: shots.length, sheet: `${dir}/sheet.png` };
};

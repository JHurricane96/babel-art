// Review shots: a pinned day's world (the same world every time, so rounds compare like with like),
// shot as a visitor sees it at each place on the journey, wide (the camera's own choice) and close
// behind the party, and while it walks at speed and just after a seek. Each shot whole (980 x 637,
// the wall's art pixels) and its foreground twice the size; a contact sheet of them all; an index.
// These are what the critic (.claude/agents/vista-critic.md) looks at.
//
//   run.mjs lookbook [seed=20261127] [stops=8] [tag=now]     -> OUT/lookbook-TAG/
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { png } from "../lib.mjs";

export const page = (args) => `world:${args.seed ?? 20261127}`;
const W = 980,
  H = 637,
  // The foreground: the middle half across, the lower half down.
  FG = [245, 318, 490, 319];

export default async ({ page, args, log, out }) => {
  const tag = String(args.tag ?? "now"),
    dir = dirname(out(`lookbook-${tag}/x`)),
    shots = [];
  mkdirSync(dir, { recursive: true });
  const settle = async () => {
    await page.waitForFunction(() => !window.vista.building, null, { timeout: 0, polling: 200 });
    await page.evaluate(() => {
      window.vista.coverNow();
      for (let k = 0; k < 20; k++) window.vista.step(1 / 30, false);
    });
  };
  const shoot = async (name, note) => {
    const r = await page.evaluate(() => {
      const v = window.vista;
      v.step(1 / 30, true);
      const a = v.readArt();
      let s = "";
      for (let i = 0; i < a.length; i += 8192) s += String.fromCharCode.apply(null, a.subarray(i, i + 8192));
      return { b64: btoa(s), place: v.place, s: Math.round(v.state().s), mode: v.state().current };
    });
    const raw = Buffer.from(r.b64, "base64"),
      img = new Uint8Array(W * H * 4);
    for (let y = 0; y < H; y++) img.set(raw.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4);
    const fg = new Uint8Array(FG[2] * FG[3] * 4);
    for (let y = 0; y < FG[3]; y++) fg.set(img.subarray(((FG[1] + y) * W + FG[0]) * 4, ((FG[1] + y) * W + FG[0] + FG[2]) * 4), y * FG[2] * 4);
    const file = `${String(shots.length + 1).padStart(2, "0")}-${name}.png`,
      zoom = file.replace(".png", "-near.png");
    png(`${dir}/${file}`, W, H, img, 1);
    png(`${dir}/${zoom}`, FG[2], FG[3], fg, 2);
    shots.push({ file, zoom, name, note, biome: r.place, s: r.s, camera: r.mode, img });
    log(`${file}: ${r.place}, ${r.s} m, ${r.mode} (${note})`);
  };
  const places = await page.evaluate(() => {
    const v = window.vista;
    v.paused = false;
    v.speed = 1;
    return v.places;
  });
  const stops = Math.min(places.length, Number(args.stops ?? 8));
  for (let i = 0; i < stops; i++) {
    await page.evaluate((i) => {
      window.vista.setMode("auto");
      window.vista.jump(i);
    }, i);
    await settle();
    await shoot(`place${i + 1}-wide`, `at ${places[i]}, the camera's own choice`);
    await page.evaluate(() => {
      window.vista.setMode("trail");
      for (let k = 0; k < 10; k++) window.vista.step(1 / 30, false);
    });
    await shoot(`place${i + 1}-close`, `at ${places[i]}, close behind the party`);
  }
  // Walking at 100x for 3 s, and the frame just after a 2 km seek.
  await page.evaluate(() => {
    const v = window.vista;
    v.setMode("auto");
    v.jump(0);
  });
  await settle();
  await page.evaluate(() => {
    const v = window.vista;
    v.speed = 100;
    for (let k = 0; k < 90; k++) v.step(1 / 30, false);
  });
  await shoot("fast", "walking at 100x for 3 s");
  await page.evaluate(() => {
    const v = window.vista;
    v.speed = 1;
    v.setS(v.state().s + 2000);
    for (let k = 0; k < 3; k++) v.step(1 / 30, false);
  });
  await page.waitForFunction(() => !window.vista.building, null, { timeout: 0, polling: 200 });
  await shoot("seek", "a tenth of a second after seeking 2 km on");
  // The contact sheet: every shot at half size, three across.
  const cols = 3,
    tw = W / 2,
    th = Math.round(H / 2),
    pad = 4,
    rows = Math.ceil(shots.length / cols),
    SW = cols * (tw + pad) + pad,
    SH = rows * (th + pad) + pad,
    sheet = new Uint8Array(SW * SH * 4).fill(30);
  shots.forEach((sh, k) => {
    const x0 = pad + (k % cols) * (tw + pad),
      y0 = pad + Math.floor(k / cols) * (th + pad);
    for (let y = 0; y < th; y++)
      for (let x = 0; x < tw; x++) {
        const s = ((y * 2) * W + x * 2) * 4;
        sheet.set([sh.img[s], sh.img[s + 1], sh.img[s + 2], 255], ((y0 + y) * SW + x0 + x) * 4);
      }
  });
  png(`${dir}/sheet.png`, SW, SH, sheet, 1);
  const index = shots.map(({ img, ...rest }) => rest);
  writeFileSync(`${dir}/index.json`, JSON.stringify({ seed: args.seed ?? 20261127, shots: index }, null, 1));
  return { dir, shots: shots.length, sheet: `${dir}/sheet.png` };
};

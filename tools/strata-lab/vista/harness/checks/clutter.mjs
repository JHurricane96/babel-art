// How busy each view is: at each place on the journey (wide, the camera's own choice, and close
// behind the party), every tree and cover sprite that shows, counted and its pixels summed, by kind
// (rocks, grasses, flowers, bushes, ferns, cacti, reeds, trees), from the ID pass (`vista.idFrame`):
// what shows, behind whatever stands in front of it. Specks (2 to 20 px) are counted apart: many
// of them read as noise. Nothing is drawn but the two ID passes a shot.
//
//   run.mjs clutter [seed=20261127] [stops=8] [places=1,4]
export const page = (args) => `world:${args.seed ?? 20261127}`;

const W = 980,
  H = 637,
  KINDS = ["grass", "alpine", "forest", "conifer", "rock", "scree", "snow", "river", "lake", "path", "shore", "sand"];
/** The group a sprite's name falls in. */
function group(name, list) {
  if (list === 0) return "tree";
  const n = name.toLowerCase();
  if (/^(stone|rubble|slab|boulder|erratic|outcrop|hoodoo|scree|crag)/.test(n)) return "rock";
  if (/^(grass|dry grass|tallgrass|sedge|moss)/.test(n)) return "grass";
  if (/^(daisy|umbel|spike|cup|cushion)/.test(n)) return "flower";
  if (/^fern/.test(n)) return "fern";
  if (/^reed/.test(n)) return "reed";
  if (/^(saguaro|barrel|pricklypear|prickly|cholla|ocotillo|agave|cactus)/.test(n)) return "cactus";
  return "bush";
}

export default async ({ page, args, log }) => {
  const rockOn = {};
  const settle = async () => {
    await page.waitForFunction(() => !window.vista.building, null, { timeout: 0, polling: 200 });
    await page.evaluate(() => {
      window.vista.coverNow();
      for (let k = 0; k < 20; k++) window.vista.step(1 / 30, false);
    });
  };
  const places = await page.evaluate(() => {
    const v = window.vista;
    v.paused = false;
    v.speed = 1;
    return v.places;
  });
  const stops = Math.min(places.length, Number(args.stops ?? 8)),
    only = args.places ? String(args.places).split(",").map((n) => Number(n) - 1) : null,
    which = only ?? [...Array(stops).keys()],
    groups = ["rock", "grass", "flower", "bush", "fern", "reed", "cactus", "tree"],
    rows = [];
  const measure = async (label) => {
    const r = await page.evaluate(() => {
      const v = window.vista,
        names = v.slotNames(),
        out = [];
      for (const list of [0, 1]) for (const e of v.idFrame(list).seen) out.push([names[e.slot], list, e.n, list === 1 ? v.kindAt(e.x, e.z)[0] : -1]);
      return { out, place: v.place };
    });
    const by = {};
    for (const g of groups) by[g] = { n: 0, px: 0, specks: 0 };
    const names = {};
    for (const [name, list, n, kd] of r.out) {
      if (n < 2) continue;
      const g = group(name, list);
      by[g].n++;
      by[g].px += n;
      if (n <= 20) by[g].specks++;
      if (g === "rock") rockOn[KINDS[kd] ?? "?"] = (rockOn[KINDS[kd] ?? "?"] ?? 0) + 1;
      const k = name.replace(/[ -]?\d+$/, "");
      names[k] = (names[k] ?? 0) + n;
    }
    const all = groups.reduce((a, g) => a + by[g].px, 0),
      top = Object.entries(names).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, n]) => `${k} ${((100 * n) / (W * H)).toFixed(1)}%`);
    rows.push({ label, place: r.place, by, all });
    log(
      `${label.padEnd(14)} ${String(r.place).slice(0, 30).padEnd(30)} sprites ${((100 * all) / (W * H)).toFixed(1).padStart(5)}% of frame | ` +
        groups.filter((g) => by[g].n).map((g) => `${g} ${by[g].n}/${((100 * by[g].px) / (W * H)).toFixed(1)}%/${by[g].specks}sp`).join("  "),
    );
    log(`${"".padEnd(14)} most pixels: ${top.join(", ")}`);
  };
  for (const i of which) {
    await page.evaluate((i) => {
      window.vista.setMode("auto");
      window.vista.jump(i);
    }, i);
    await settle();
    await measure(`place${i + 1}-wide`);
    await page.evaluate(() => {
      window.vista.setMode("trail");
      for (let k = 0; k < 10; k++) window.vista.step(1 / 30, false);
    });
    await measure(`place${i + 1}-close`);
  }
  // Totals: each group's share of the sprites showing, and of the specks.
  const tot = {};
  for (const g of groups) tot[g] = rows.reduce((a, r) => ({ n: a.n + r.by[g].n, px: a.px + r.by[g].px, specks: a.specks + r.by[g].specks }), { n: 0, px: 0, specks: 0 });
  const N = groups.reduce((a, g) => a + tot[g].n, 0),
    P = groups.reduce((a, g) => a + tot[g].px, 0),
    S = groups.reduce((a, g) => a + tot[g].specks, 0);
  log(`\nall shots: ${N} sprites showing (${S} of them specks of 2-20 px), ${((100 * P) / (W * H * rows.length)).toFixed(1)}% of the frames`);
  for (const g of groups) if (tot[g].n) log(`  ${g.padEnd(7)} ${String(tot[g].n).padStart(6)} sprites (${((100 * tot[g].n) / N).toFixed(0)}%), ${((100 * tot[g].px) / P).toFixed(0)}% of sprite pixels, ${tot[g].specks} specks`);
  log(`  rocks by the ground under them: ${Object.entries(rockOn).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(", ")}`);
  return { ok: true, shots: rows.length, sprites: N, specks: S, rocks: tot.rock };
};

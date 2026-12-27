// @ts-nocheck (runs in Node, whose types this project does not have)
// Does anybody on the road walk through the three on a bridge (the owner, 27 December 2026: "they just clip into each other and keep proceeding")? For every bridge of a day three people are sent as the page sends them (herds.ts, `travellers`: 150 m ahead of us, not to a bridge), so that
// they and the three would be on it at the same time, a little earlier and a little later: coming toward them at 1x and 6x, overtaken at 6x, and with the pace changed from 1x to 6x on the way. With the page's own rules, by arithmetic: how near does anybody come to one of the three?
// Under 0.75 m, middle to middle, they are in each other (people here are a third larger than life). `--old`: nobody waits; that has to fail. A bridge where nobody came near says nothing, and is counted.
// `--every=300`: not at the bridges but all along the road, so many metres apart (a path on a steep side has no room beside it either).
//   npx tsx tools/strata-lab/painted/sums/meet.ts DAY.bin ... [--every=M] [--part=0/4: a fourth of it, to run four side by side] [--old]      (a minute for a day with twelve bridges; days side by side)
import { pointAt } from "../../vista/journey"; import { G, ground, onTop } from "../../vista/land"; import { openDay } from "./opened"; import { dayOf, goes } from "../road"; import { footing, roomOn, shoulder } from "../decks"; import { stride } from "../glide"; import { Party } from "../party"; import { Wayfarer } from "../wayfarer";
const args = process.argv.slice(2).filter((v) => !v.startsWith("--")), old = process.argv.includes("--old"), DT = 1 / 20, NEAR = 0.75; let bad = 0;
for (const f of args) {
  const { road: R } = openDay(f), all = R.at.at(-1), onWay = (s) => pointAt(R.way, R.at, Math.max(0, Math.min(all, s))), kept = new Map(), at2 = (i, j) => { const k = i * 1e6 + j; let h = kept.get(k); if (h === undefined) kept.set(k, (h = Math.max(onTop(() => ground(i * 2, j * 2)), G.level))); return h; }, H = (x, z) => { const i = Math.floor(x / 2), j = Math.floor(z / 2), u = x / 2 - i, v = z / 2 - j; return (at2(i, j) * (1 - u) + at2(i + 1, j) * u) * (1 - v) + (at2(i, j + 1) * (1 - u) + at2(i + 1, j + 1) * u) * v; }, sides = new Map(), /* (as the page has it: main.ts, `herds`) */ narrow = (s, side) => Math.min(roomOn(R, s), shoulder(onWay, H, sides, s, side)), asked = { narrow, rope: () => 0, stones: () => undefined, tread: H };
  const under = (m) => { const [x, z] = onWay(m); return footing(R, m, x, z, H(x, z)); }, foot = (m, off) => { const [ax, az] = onWay(m - 2.5), [bx, bz] = onWay(m + 2.5), [x, z] = onWay(m), l = Math.hypot(bx - ax, bz - az) || 1; return Math.abs(H(x + ((bz - az) / l) * off, z - ((bx - ax) / l) * off) - under(m)) < 1; }; const every = Number((process.argv.find((v) => v.startsWith("--every=")) ?? "").slice(8)), decks = every ? Array.from({ length: Math.floor((all - 400) / every) }, (_, i) => ({ kind: "road", from: 250 + i * every, to: 250 + i * every })) : (R.decks ?? []).filter((d) => d.kind !== "stones"), worst = { d: 1e9 }; let runs = 0, met = 0, waits = 0, hits = [], long = 0;
  const [part, parts] = ((process.argv.find((v) => v.startsWith("--part=")) ?? "--part=0/1").slice(7)).split("/").map(Number);
  for (const [nth, deck] of decks.entries()) if (nth % parts === part) for (const [how, paces, before] of [["toward", [6, 6], 123], ["toward", [1, 1], 68], ["before", [6, 6], 187], ["toward", [1, 6], 100], ["before", [1, 6], 120]].slice(0, every ? 3 : 5)) for (const shift of every ? [0] : [-18, 0, 18]) {
    let along = (deck.from + deck.to) / 2 - before + shift, going = 1.35 * paces[0] * 0.7, t = 100, near = 1e9, at = 0, waited = 0; const start = along, sent = along + 150, them = new Party(onWay), v = (how === "before" ? 1 : -1) * 1.45;
    // (as the page: nobody is sent to a bridge, or right before one)
    if (start < 60 || sent > all - 60 || [-6, 0, 6, 14].some((q) => roomOn(R, sent + q) < 0.55)) continue;
    const people = [0, 1, 2].map((i) => new Wayfarer(onWay, sent - Math.sign(v) * i * 2, t, v, 1.4, (2.8 + 0.6 * i) * (how === "before" ? 1 : -1), 1.3, i / 3, narrow, i * 2, foot)); runs++;
    for (let k = 0; k < 110 / DT && along < deck.to + 60; k++) {
      t += DT; const pace = paces[along > start + 0.4 * before ? 1 : 0], most = 1.35 * pace, to = goes(R, along, stride((x, z) => footing(R, along, x, z, H(x, z)), onWay, along, going, most), most) * them.wait(along, going);
      going += (to - going) * (1 - Math.exp(-DT / 0.8)); along += going * DT; them.step(t, DT, along, going, all, asked);
      // (their bodies only when somebody is near)
      const mid = them.mid(), three = people.some((o) => Math.abs(o.s - mid) < 16) ? [0, 1, 2].map((i) => them.one(i, t)) : [];
      for (const o of people) { if (!old && k % 5 === 0) o.heed(along - 3, along + 20); o.live(t); const a = o.animals[0].at(t); if (a.v < 0.1) waited += DT / 3; for (const m of three) { const d = Math.hypot(a.x - m.x, a.z - m.z); if (d < near) (near = d), (at = along); } }
    }
    if (near < 12) met++; if (waited > 1) waits++, (long = Math.max(long, waited)); if (near < worst.d) (worst.d = near), (worst.s = `${how} at ${paces.join("x, then ")}x, ${deck.kind} at ${(dayOf(R, deck.from) / 1000).toFixed(2)} km`); if (near < NEAR) hits.push(`${(dayOf(R, at) / 1000).toFixed(2)} km ${how} ${paces.join("-")}x ${near.toFixed(2)} m`);
  }
  const ok = !hits.length && (!decks.length || met > runs / 2); if (!ok) bad++;
  console.log(`${ok ? "ok  " : "BAD "} ${f.slice(-12, -4)}: ${decks.length} ${every ? "places on the road" : "bridges"}, ${runs} meetings, ${met} within 12 m; somebody waits in ${waits}, ${long.toFixed(0)} s at the longest; ${decks.length ? `never nearer than ${worst.d.toFixed(2)} m (${worst.s})` : "nothing to meet on"}${hits.length ? `; ${hits.length} times through each other: ${hits.slice(0, 12).join("; ")}` : ""}`);
}
process.exit(bad ? 1 : 0);

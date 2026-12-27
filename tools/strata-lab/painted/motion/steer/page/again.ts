// A moment that was marked on the page (page.ts), once more: `npx tsx page/again.ts FILE.json [pictures before=12] [after=8]`, the document as the page saved it. Prints every picture's knees, thighs, feet and hips around that moment, and what they were told.
import { readFileSync } from "node:fs";
import { Drawn } from "../drawn";
import { Mover } from "../mover";
const d = JSON.parse(readFileSync(process.argv[2], "utf8")), m = new Mover().load(d.start), shown = new Drawn(m), from = +(process.argv[3] ?? 12), to = +(process.argv[4] ?? 8);
console.log(`"${d.what}" (${d.made}, saved ${d.saved})`);
(d.log as string).split(";").forEach((l, i) => { const [dt, v, yaw, leap, gather] = l.split(",").map(Number); if (i < d.from) return; m.gather = gather; if (leap) m.leap(leap); shown.step(dt / 1e6, { v, yaw }); if (i < d.moment - from || i > d.moment + to) return; const o = shown.pose(); console.log(i === d.moment ? ">" : " ", i, `${(dt / 1000).toFixed(1)} ms told ${v} m/s ${yaw.toFixed(2)}${leap ? ` LEAP ${leap}` : ""}${gather ? " gathers" : ""}, goes ${m.v.toFixed(2)}`, m.leaping ? "in a leap" : m.rests ? "stands" : m.runs > 0.5 ? "runs" : "walks", `knees ${o.told.knee.map((x) => x.toFixed(0))} thighs ${o.told.thigh.map((x) => x.toFixed(0))} feet ${o.told.tilt.map((x) => x.toFixed(0))} hips ${((o.at[1] + 0.928) * 100).toFixed(1)}`); });

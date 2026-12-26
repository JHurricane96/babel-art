// @ts-nocheck (runs in Node, whose types this project does not have)
// A day opened outside the page, for arithmetic on it: from its file beside the page (worlds.mjs), on the very land the page stands on. The countries' shapes are part of that (`shaped`): without them everything
// can be worked out just as well, and is wrong without saying so (2026-12-24: a map, the shares of what is built and the steepness of the lanes, all on land that no page shows).
// `walk.mjs sameland` holds it against the page. Node only.
import { execFile } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { inflateRawSync } from "node:zlib";
import { type Journey, pointAt } from "../../vista/journey";
import { onTop, setLand, shaped } from "../../vista/land";
import { type Day, unpack } from "../pack";
import { shapeOf, withTables } from "../regions";
import { clearOf, stretch } from "../road";
import { site } from "../sites";

/** The day's journey as the page has it, from where the day begins; and how far it goes (m). */
export interface Opened extends Day {
  journey: Journey;
  end: number;
}
/** The files of some days as this very code makes them (worlds.mjs; half a minute for one that is not there yet, all of them at once): with what is cut into the land when the road is known, the climbs, the gorge, the bank through the rice. Who
 * makes a day's land from its number alone sees none of that. */
export const madeDays = (days: (string | number)[]): Promise<string[]> => Promise.all(days.map((d) => new Promise<string>((ok, no) => execFile("node", [join(dirname(fileURLToPath(import.meta.url)), "../worlds.mjs"), join(tmpdir(), "painted-worlds"), `--from=${d}`, "--days=1"], { encoding: "utf8" }, (e, said) => (e ? no(e) : ok(`${said.trim().split("\n").pop()!.replace(/: \d+ days?,.*/, "")}/${d}.bin`))))));
/** `file`: OUT/worlds/<hash>/<day>.bin; or the folder OUT and the day. The land asked from then on (`ground`, `biomeAt`) is that day's. */
export function openDay(file: string, day?: string): Opened {
  if (day) {
    const all = readdirSync(`${file}/worlds`).filter((h) => readdirSync(`${file}/worlds/${h}`).includes(`${day}.bin`));
    if (all.length !== 1) throw new Error(`${all.length} worlds of ${day} in ${file}: name the file itself`);
    file = `${file}/worlds/${all[0]}/${day}.bin`;
  }
  const d = unpack(new Uint8Array(inflateRawSync(readFileSync(file)))),
    L = d.land,
    r = L.route!;
  setLand(L);
  if (L.region) withTables(L, L.region), shaped(shapeOf(L, L.region));
  const from = r.from ?? 0,
    k = Math.max(1, r.coarseAt.findIndex((s) => s > from)),
    journey: Journey = { coarse: [pointAt(r.coarse, r.coarseAt, from), ...r.coarse.slice(k)], coarseAt: [0, ...r.coarseAt.slice(k).map((s) => s - from)], stops: [] };
  return { ...d, journey, end: journey.coarseAt[journey.coarseAt.length - 1] };
}

/** What stands at one of a day's places, as the page has it built (worker.ts, `aloft`): what is on the floating islands stands on top of them. (Asked without that it stood 380 m lower, in the valley, and `touch` said nobody walks through anything there: a gate stood across the way with
 * its two pillars one behind the other, and the picture went black for four seconds. The tester, 2026-12-26.) */
export const siteOf = (R, q) => { const make = () => site(stretch(R, q.s), q.seed, q.as, false, q.nth, clearOf(R, q.s)); return /^(isle|ropes|stones)\b/.test(q.as ?? q.kind) ? make() : onTop(make); };

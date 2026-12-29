// @ts-nocheck (runs in Node, whose types this project does not have)
// What a day chooses by the shape of its land: its views, and from where the sun lights each. Both hang on a few test points and tip by a hand's breadth, and whatever moves the land may move them: hold what this says
// before a change against what it says after it (`diff`). Each line: the day, how far along (m), the sun's bearing to the view and how much higher it stands than the hour has it; its score, and the next best.
// (`sunny` and `sunFor` are main.ts's own, copied: a page cannot be asked here.)   npx tsx tools/strata-lab/painted/sums/chosen.ts 20261224 20261225 ...
import { generateWorld } from "../../../../engine/strata/world2d";
import { pointAt } from "../../vista/journey";
import { ground, setLand, shaped } from "../../vista/land";
import { countries, shapeOf } from "../regions";
import { spots } from "../survey";
import { daylight } from "../day";
const deg = Math.PI / 180;
function sunny(p, a, up) { let lit = 0, n = 0; for (const [d, r, k] of [[8, 0, 2], [20, 8, 2], [30, -12, 2], [60, 20, 2], [90, -30, 1.5], [150, 0, 1.5], [260, 70, 1], [260, -70, 1], [500, 0, 1], [900, 200, 1], [900, -200, 1], [1800, 0, 1]]) { const x = p.x + Math.sin(p.az) * d + Math.cos(p.az) * r, z = p.z + Math.cos(p.az) * d - Math.sin(p.az) * r, h = ground(x, z) + 1.5; let free = 1; for (let t = 12; t < 12000; t *= 1.25) if (ground(x + Math.sin(a) * t, z + Math.cos(a) * t) > h + up * t) (free = 0), (t = 1e9); lit += free * k; n += k; } return lit / n; }
function sunFor(p, el) { const az = p.az / deg, all = []; for (const off of [216, 232, 144, 128, 200, 160, 250, 110]) for (const up of [el, el + 6, el + 14, el + 24]) { const s = sunny(p, (az + off) * deg, Math.tan(up * deg)) - 0.0016 * Math.abs(off - 216) * (off < 180 ? 0.6 : 1) - 0.011 * (up - el); all.push([off, up - el, s]); } let best = [216, 0, -9]; for (const o of all) if (o[2] > best[2]) best = o; const next = all.filter((o) => o[0] !== best[0]).sort((a, b) => b[2] - a[2])[0]; return `${best[0]}+${best[1]} (${best[2].toFixed(3)}, next ${next[0]} ${next[2].toFixed(3)})`; }
for (const seed of process.argv.slice(2).map(Number)) { const w = generateWorld(seed, { n: 512 }), L = countries(w); setLand(L); shaped(shapeOf(L, L.region)); const j = L.route, all = j.coarseAt.at(-1), from = j.from, k = Math.max(1, j.coarseAt.findIndex((s) => s > from)), c = [pointAt(j.coarse, j.coarseAt, from), ...j.coarse.slice(k)], a = [0, ...j.coarseAt.slice(k).map((s) => s - from)], long = Math.min(40000, all - from), day = daylight(seed), S = spots((s) => pointAt(c, a, s), long), end = S.at(-1).at + 2000; for (const p of S) console.log(seed, p.at, sunFor(p, day.at(p.at / end).look.sun.el)); }

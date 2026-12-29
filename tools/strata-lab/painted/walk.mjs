// Does the painted walk go on without a hitch? From outside, on one day's world:
//   dull    how much of the walk has something alive or built in the picture, and the longest stretch without (nothing drawn; --km=8 --place=0 --least=0.03 of the picture's height)
//   way     walks by arithmetic (nothing drawn): how high the camera stands, how it turns, whether the land is always there in time
//   sameland  is what is worked out in Node, outside the page (sums/), on the very land the page stands on? Heights at 900 points, the day's road, and all that is built along it
//   seams   draws the frame before and after each change-over (a grid laid anew, the origin moved) with nothing else moved: they must be the same
//   pops    at places along the walk, the wood as chosen 7 m back against the wood as chosen here, with nothing else moved: a tree that
//           changes its version, or comes in far off, must hardly show (where one does, or over --show=0.5: OUT-popN-was.png, -now.png, and which it is)
//   hidden  is what is left out for being behind a hill hidden indeed? As it is against all of it, on foot and going up (--every=700 m, --n=8)
//   clouds  standing still: does the sky move evenly, a little every frame, or in steps? (--weather=storm,fair)
//   birds   each habit of theirs, drawn at three moments (--out=PATH), and whether they keep clear of the land (--at=KM,KM: standing there; without it where the day begins)
//   find    stand before the nearest of some kinds of low thing and draw it (--kinds=320-347,300 --back=11 --out=PATH)
//   light   does the day's light change without a jump? (--from= --to=, metres along the day; --n= frames)
//   land    is the shape of the land drawn exactly enough, and all of it, on a wall too: against a far more exact one
//   grass   the same, for the grass that grows as we come nearer: a second's walk of it, with nothing else moved
//   ask     puts any question to the page: --js=FILE (as warm.mjs takes it); on the owner's laptop, by the render desk, in seconds
//   onward  does anything come, go or change its shape at once? We go straight on and look all the while from where we began: whatever changes from frame to frame is a seam
//           (what only somebody behind us would see is left out of it: what dissolves right before us, blades of grass that turn to us, the back edge of the sharp shadows, and what drifts in the air. With --patient, as on the page)
//           (--back=3: from no more than 3 m behind the walker all the way, which is how to count what a walker sees)
//           (Without that it makes too much of what stands right by where it began: a bush 3 m off turns into its plainer version for a walker who is 12 m past it. At the maple lakes, 31.8 km, that is most of it)
//           (--at=km,... --pace=2 --far=40 --up=60 from above; --less=far,sharp,trees,low,grass,built to find out whose it is; --out=PATH: before and after of the largest)
//   shadows do they end some way round us, or change there? From 60 m up, what lies in shadow at each distance, against the same with sharp ones everywhere (--at=km,...; --out=PATH; --turn=radians)
//   kinds   is the same shadow another one further off? The same ground from 45 m up with each of the three kinds, the sharp and the two far pictures' (--at=km,...; --up=45 --turn=radians; --count: their triangles; --out=PATH: all three, and where they differ)
//   nearing THE GENERAL ONE FOR WHAT CHANGES ITS LOOK OR ITS SHADOW AT ONCE AS ONE COMES NEARER, whatever the reason: trees and bushes, one by one, held still in the picture while the walker comes from 900 m to 15 m
//           (--at=km,... --n=how many at each --of=names; --row: every step; --out=PATH: the three worst steps of each, before and after, and its whole way)
//   company do the animals' and people's shadows and reflections come and go with them, or change as we come nearer? One herd, seen as large from every distance: how much of the picture is its shadow
//           (the nearest herd on dry ground at --at=km,...), and how much its reflection for each point of itself (--film=km,...: the nearest in a film of water) (--out=PATH)
//   own     PLACES THAT JUMP IN THE WALKER'S OWN VIEW, on the page as it is, on its own way: the one to believe (--at=km,... --pace=1 --s=6 --patient; --long: two drawings a frame and not ten, nearly in real time, without saying whose it is; --out=PATH: the worst, before and after)
//   behind  walking on, or going up: does a tree or a bush come late from behind a hill, or for want of its shape? What is in plain sight and in no list (--at=km,... --ways=1,6,30,up7,up30 --s=8 --patient; --wrong=30: does it see a fault)
//   dome    does the ground's shading grow finer in a ring round us as we walk? (--at=km,...; the land alone)
//   look    walks without drawing and draws a picture every so often, to look at (--out=PATH, --every=1000 m, --n=9)
//   acts    films that are played (acts/*.js), one after the other: --names= --out=PREFIX
//   film    a film of the page (--out=FILE.mp4 --s=8 --from=METRES --pace=1 or --still, --rise to go up soon, --up=METRES to go that high and stay, or --day: the whole day from one place; --skip=SECONDS --lead=20 --crf=17: a stretch of a longer one); on the card, or small
//   test    the page's own speed test, as its button does it
//   versions  do trees and shrubs change over from one version to the next unseen? (--of=wood|low; --w=960; --still: without one becoming the next, to see that it can fail; --own: at this screen's own size and distances, as with --lite --w=288 --h=324, and not as large as with 1080 lines; --flat=1,0: there, far ones as pictures and as shapes; --pair=1: only that change; --round: they keep their distance, and we go round them by a degree at a time: does a picture turn at once?)
//   storm   the storm at places along the way (--at=km,...), looked at to the left, straight and to the right, on one sheet
//   book    the whole day on one sheet: --n=24 places evenly along the way (or --at=km,km), each at its own hour (or --weather=noon for all), named
//   sites   a hamlet, a lone house and floating rocks stood before us at places along the way (--at=km,...; --kinds=hamlet,lone,skystone), on one sheet
//   skies   which birds come in each country in twenty minutes of walking, and that none goes over a country where it does not live
//   herds   herds as they stand and as they run, at places along the way (--at=km,km...), on one sheet; and what all that costs the processor
//   parts   what each part of a frame costs (--w=480 --h=1000 for a phone's)
//   same    does a cheaper way draw the same picture? The same moments drawn each way (--ways="over=2 over=1", the first as it was; --places=1,5 or --at=km,km, --turn=degrees --weather=day,storm --w=3840 --h=2160
//           --out=PATH): mean difference and worst square of 1/60 of the width, against moving the camera by half a point; and how much each flickers on a walk (--with=&without=motes: what drifts in the air is never twice in the same place; --birds: with some in the air, which leave wet paint behind them; --still: no walk)
//           Is a phone's picture still the wall's? --against=PATH holds each way against the pictures another run left with --out=PATH: run it once without --lite, once with, at one size
//   mended  the land that was only sketched when we came is laid in full after that, the nearest first: how soon, and is it what a laying of all of it gives? (--places=2,5 --next: at the next place, laid beforehand)
//   turns   the view turned quickly, as with the mouse: is all that comes into the picture there in time, and its shadow? (--patient --at=27.7,13.6 --speeds=1,2,3, radians a second; nothing drawn)
//   replay  a recording of "Mark a problem" (recorder.ts) drawn again, by the version it was made with, beside what was seen: --record=DIR (record.json and its sheets) --out=PATH (--here: by the code as it is;
//           --full: at its own size, for a real card; --all: every frame drawn). Says what it was, what changed in it at once and where, and whether it does so here
//   costs   what keeping the last twelve seconds takes of a frame: with it and without, by turns (for a real card: --w=1920 --h=1080 --at=27.7)
//   record  makes such a recording, for a check of that (--at=27.7 --s=5 --pace=6 --out=DIR)
//   casters what throws a sharp shadow is only what can throw one into view: is the picture the same to the last point as with all of it? (--at=km,... --turns=0,1.6)
//   first   before the first picture of a place, the land that is not in view is only sketched, and laid in full behind it: is anything to be seen of that? (What drifts in the air is left out: it is never twice in the same place, and blown sand looked like a fault.) (--places=0,2,4,6; --parts: with what left out is it gone? --whole: all of the land from the start, to see what else changes)
//   lacks   the shapes of trees and bushes are made as one comes near them: walking on at once from a place just come to, is any late? (--places=2,5 --paces=6,30 --s=12)
//   still   what changes in a picture that is held still while the walker goes on: versions of trees, their shadows (--at=km,... --pace=30 --up=35 --pitch=-0.62 --out=X)? As one sees it who holds the ground still in a film
//   floor   how much of the ground in the walker's own picture goes light or dark within a third of a second, by how far off (--at=7.5,... --pace=30 --up=30 --out=X)? What a shadow's handover costs on the way there; `kinds` says what it is worth at the edge
//   blanks  while the wood is chosen anew, spread over frames as on the page (--patient --lite --pace=30): is every kind that stands far off drawn in every frame, as a shape or as a picture, and not as both? Nothing is drawn. (It found 26 that were not, in a page that hid the shapes too soon and had room for 8 kinds.)
//   hops    on and back along the day by the steps beside its bar (--places=2,4 --steps=100,-300,1000): is one where one asked to be, does what is laid afterwards show, and is it as it was where one has been?
//   triangles  how many triangles does a frame draw, and in what? No card needed. At places along the day (--at=km,km...; without it the day's places), as a phone has it with
//           --lite --w=288 --h=324. --walk=14: come there on foot, for so many seconds; --budget=800000: fails where the scene has more besides grass
//   echo    lines in the sky that follow a hard edge (a far ridge, a crown)? How uneven the sky is just outside the skyline, against further off, with each brush step left out in turn
//           (--show="Water mill" or --place=N, --w=960 --h=540, --out=PATH for the pictures; --few: only as it was and as it is)
//   passes  what each step of a frame costs, one by one, each done many times over (--sizes=3840x2160,1920x1080 --weather=day,storm --ways="over=2 over=1"; --show="Sea of cloud": before one of the things in the page's own list)
//   late    which frames take the processor long, and in what? Walks on (--pace=30 --lays=3 changes of land), with all its choosing and laying but no picture drawn (--drawn: with it, on the card) (--profile: by function)
//   jumps   how long a jump is waited for, and is anything missing after its first picture, or changes, wherever one turns? (--places=4,1,5 --look; on a real card for the times)
//   legs    the same for several stretches in one go, each frame a thirtieth of a second on (--legs=27.7x6,31.8x30 --s=20): one version against another, on a real card; 20.72x1-sand: without the sand on the wind, 14.2x1-birds: without the birds; --call=lapwing: these feed near by where they are to be compared
//   welcome does whoever lives at a place stand there in its first picture? At every place of the day: who is there at first, who joins later, and does anybody join at once and in full view (--patient --with=&sketch, as on the page)
//   decks   what the road goes over that is not the land, a trunk or a bridge: does the eye keep to it, at its height, slowly and without a jolt, at every pace and set down on it, and do people walk on it? By
//           arithmetic, without a page (--days=3 --paces=1,6,30; --blind: as if nobody asked for it, which has to fail)
//   looks   does the view turn to what one goes by and to where the land opens, or does it go straight ahead for minutes? By arithmetic (--days=1 --paces=1,6,30 --km=20 --ahead=150: the longest straight ahead, s; --blind)
//   leaps   the party over the stones in the air: do they stand and leap as they should, at every pace, and when we stop or change it? By arithmetic (--days=1)
//   party   the camera that goes with the four who walk before us (?party): is it ever thrown about, or near the land, and are they in the picture? By arithmetic (--days=1 --paces=1,3,6 --from=KM --to=KM of the way)
//   backs   does one walk into dead ends? How many metres of each day one goes back beside one's own way, by arithmetic, in seconds and without a page (--days=7 --most=300)
//   jolts   is the camera ever thrown up or down on the walk, and does the view ever turn by jerks? The whole road of so many days, frame by frame, by arithmetic with the page's own code, in seconds and without a page (--days=3 --paces=1,6,30 --starts=4: from so many places some metres apart)
//   stalls  does the page hold still for a moment while it lays the land after coming to a place? Its own work a frame, without the drawing, for so many seconds of a walk; what took long is named (--place=1 or --at=km --pace=6 --s=30; --most=100 ms). And is anything built made more than once?
//   ends    does the walk end where the bar does, and does "Walk" begin the day anew from there? Without drawing, some 20 s for each pace (--paces=1,6,30; LANDS=new for a trial day)
//   steep   does the road go up or down a wall anywhere? On the road itself and where people walk beside it, by arithmetic, some 15 s a day (--days=1 --most=0.7 --high=4; LANDS=new for a trial day)
//   roofs   does the view, however high it has risen, stay under the rock that hangs over the way: the tunnel of the glowing caves, the canyon's town? Walks and jumps on the page, held against the rock's own mesh (LANDS=new --seed=20261227 --with=&alone, and once more with --with=&party; --only=N: one of the walks)
//   time    walks in real time, drawing: how long each frame takes, and which are late (only means something on a real card)
//   node walk.mjs way|seams|pops|first|lacks|blanks|hidden|clouds|versions|storm|book|herds|sites|birds|skies|find|light|land|grass|look|film|parts|same|echo|triangles|passes|late|test|welcome|jolts|backs|looks|party|leaps|decks|stalls|ends|steep|roofs|time... [--seed=YYYYMMDD] [--place=N] [--pace=6] [--km=3] [--w=] [--h=] [--s=60] [--out=PATH] [--lite: as on a phone] [--patient: the choosing spread over frames, as on the page] [--as=COMMIT: the page as it was there, to measure what a change does]
import { execFileSync, spawn } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { LAUNCH } from "../vista/harness/lib.mjs";
import { ASTRAY, journeys } from "./astray.mjs";
import { FLOOR } from "./floor.mjs";
import { PAINTED, STILL } from "./still.mjs";
import { REMEMBER } from "./whole.mjs";
import { ASK, HELP } from "./help.mjs";
const HERE = dirname(fileURLToPath(import.meta.url)),
  args = process.argv.slice(2),
  opt = (k, d) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d,
  what = args.filter((a) => !a.startsWith("--")),
  dir = mkdtempSync(join(tmpdir(), "painted-")),
  t0 = Date.now(),
  since = () => `${((Date.now() - t0) / 1000).toFixed(0)} s`;
/** (--lands=new: as LANDS=new before the line, for where one can only say options: tools/render-machine/github) */
if (opt("lands", "")) process.env.LANDS = opt("lands");
/** (a name nobody knows opened the page, looked at nothing and ended well: "through" stood in the lists for hours like that, 2026-12-25) */
{
  const known = new Set([...readFileSync(fileURLToPath(import.meta.url), "utf8").matchAll(/what\.includes\("([a-z0-9-]+)"\)/g)].map((m) => m[1])), odd = what.filter((w) => !known.has(w));
  if (odd.length) {
    console.log(`BAD  no check is called ${odd.join(", ")}`);
    process.exit(2);
  }
}
/** (`film --path`; read before the first page opens, so that it is packed with a job for the laptop) */
const PATH = opt("path", "") ? JSON.parse(readFileSync(opt("path"), "utf8")) : null;
// (what is played, acts/*.js: read before the page is opened, or the owner's laptop does not have it)
const ACT = opt("act", "") ? opt("act").split(",").map((f) => readFileSync(resolve(f), "utf8")).join("\n") : null,
  ACTS = what.includes("acts") ? opt("names", "walk,bridge,stones,cliff,rest,herd,fast").split(",").map((name) => { const read = (n) => readFileSync(join(HERE, "acts", `${n}.js`), "utf8"), text = read(name), [, km, secs] = text.match(/^\/\/ ([\d.]+) ([\d.]+) /); return { name, km: Number(km), secs: Number(secs), text: `${read("rig")}\n${text}` }; }) : [];
let from = HERE, REC;
// (a recording drawn again: the day, the version and the page's options are the recording's)
if (what.includes("replay")) {
  const D = resolve(opt("record", "."));
  REC = JSON.parse(readFileSync(existsSync(join(D, "record.json")) ? join(D, "record.json") : D, "utf8"));
  if (!REC.columns) REC.columns = readFileSync(join(D, `${REC.columnsIn}.json`), "utf8");
  for (const k of ["columns", "notes", "pics", "airs"]) if (typeof REC[k] === "string") REC[k] = JSON.parse(REC[k]);
  REC.col = Object.fromEntries(REC.names.map((n, i) => [n, Array.isArray(REC.columns[i]) ? REC.columns[i] : Array(REC.frames).fill(REC.columns[i])]));
  REC.files = REC.sheets.map((id) => { const f = id && [`${id}.jpg`, `${id}.jpeg`, id].map((n) => join(D, n)).find((n) => existsSync(n)); return f ? `data:image/jpeg;base64,${readFileSync(f).toString("base64")}` : null; });
  const c = REC.col, was = new URLSearchParams(REC.once.options), full = args.includes("--full"), keep = ["storm", "smear", "clear", "new", "laid", "over"].filter((k) => was.has(k)).map((k) => `&${k}=${was.get(k)}`).join("");
  const tan = Math.tan((c.fov[0] * Math.PI) / 360), fine = Math.max(0.27, Math.min(1, Math.min(c.h[0], 1080) / (2 * tan) / 1303.7));
  args.push("--patient", `--seed=${REC.once.seed}`, `--w=${full ? c.w[0] : REC.sheet.w}`, `--h=${full ? c.h[0] : REC.sheet.h}`, `--with=&sketch&further=${c.further[0]}${full ? "" : `&fine=${fine.toFixed(4)}`}${keep}`, ...(REC.once.lite ? ["--lite"] : []));
  if (!opt("as", "") && !args.includes("--here")) {
    const v = REC.once.commit.replace("+", "");
    try { execFileSync("git", ["-C", HERE, "cat-file", "-e", `${v}:tools/strata-lab/painted/recorder.ts`], { stdio: "ignore" }); args.push(`--as=${v}`); } catch { console.log(`(its version, ${REC.once.commit}, is not here: drawn by the code as it is)`); }
  }
}
const QUESTION = opt("js", "") && readFileSync(opt("js"), "utf8");
// Kinds by their names, for `nearing`: trees from 0, what else stands or lies there from 400. (Read before there is a page: on the laptop there are no files.)
const text = (file) => (what.includes("nearing") ? readFileSync(join(HERE, file), "utf8") : ""),
  names = text("lands.ts"),
  LANDS = [...names.slice(names.indexOf("const NAMES"), names.indexOf("];", names.indexOf("const NAMES"))).matchAll(/"([a-z-]+)"/g)].map((q) => q[1]),
  KINDS = [...text("../vista/common.ts").matchAll(/\{ name: "([a-z-]+)", h: \[/g)].map((q) => q[1]),
  called = (k) => (k < 50 ? KINDS[k] : k >= 400 ? LANDS[k - 400] : `${k < 200 ? "bush" : k < 300 ? "rock" : k < 320 ? "ground" : "flower"}-${k}`) ?? `${k}`,
  wanted = opt("of", "").split(",").filter(Boolean).map((n) => (KINDS.includes(n) ? KINDS.indexOf(n) : LANDS.includes(n) ? 400 + LANDS.indexOf(n) : Number(n)));
// (--root=FOLDER: the page of another checkout, with the checks of this one)
if (opt("root", "")) from = join(resolve(opt("root")), "tools/strata-lab/painted");
if (opt("as", "")) {
  const root = join(HERE, "../../.."), old = join(dir, "old");
  mkdirSync(old);
  execFileSync("tar", ["-x", "-C", old], { input: execFileSync("git", ["-C", root, "archive", opt("as"), "tools/strata-lab", "engine"], { maxBuffer: 2 ** 30 }) });
  symlinkSync(join(root, "node_modules"), join(old, "node_modules"));
  from = join(old, "tools/strata-lab/painted");
  // (what a check reckons with and that version did not have yet goes along, to be used on that version's own land)
  for (const f of readdirSync(join(HERE, "sums"))) if (!existsSync(join(from, "sums", f))) copyFileSync(join(HERE, "sums", f), join(from, "sums", f));
}
execFileSync("node", [join(from, "build.mjs"), join(dir, "p.html"), "--standalone", ...(opt("trial", "") ? [`--trial=${opt("trial")}`] : []), ...(what.includes("show") || what.includes("astray") || opt("show") ? ["--test", ...(opt("diagnose") ? ["--diagnose"] : [])] : [])]);
// (the day's world is made once, and kept for the next check: it takes 12 s. --make: by the page itself)
let day = "";
if (existsSync(join(from, "worlds.mjs")) && !args.includes("--make") && !/make|land=old/.test(opt("with", ""))) {
  const seed = opt("seed", "20261223"), said = execFileSync("node", [join(from, "worlds.mjs"), join(tmpdir(), "painted-worlds"), `--from=${seed}`, "--days=1"], { encoding: "utf8" });
  day = readFileSync(join(said.trim().split("\n").pop().replace(/: \d+ days?,.*/, ""), `${seed}.bin`)).toString("base64");
}
// (on GitHub's machines the packages lie by the version that is looked at, not by these checks: fan.mjs --of)
const esbuild = () => createRequire(join(from, "build.mjs"))("esbuild");
if (what.includes("decks")) {
  // (what the road goes over that is not the land, by arithmetic with the page's own code: --days=3 --paces=1,6,30)
  const { build } = esbuild(), out = join(dir, "decks.mjs"), seed = opt("seed", "20261223"), days = Number(opt("days", 1)); let bad = 0, n = 0;
  await build({ stdin: { contents: 'export { decks } from "./sums/decks";', resolveDir: from, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: out, logLevel: "error" });
  const { decks } = await import(out), said = execFileSync("node", [join(from, "worlds.mjs"), join(tmpdir(), "painted-worlds"), `--from=${seed}`, `--days=${days}`], { encoding: "utf8" }), at = said.trim().split("\n").pop().replace(/: \d+ days?,.*/, ""), first = new Date(`${seed.slice(0, 4)}-${seed.slice(4, 6)}-${seed.slice(6)}T12:00:00Z`);
  for (let k = 0; k < days; k++) {
    const d = new Date(first.getTime() + k * 864e5), name = `${d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate()}`, all = decks(join(at, `${name}.bin`), opt("paces", "1,6,30").split(",").map(Number), args.includes("--blind"));
    if (!all.length) console.log(`     ${name}: no deck`);
    for (const q of all) { n++; console.log(`     ${name}: ${q.kind.split(":")[0]}, ${q.long.toFixed(0)} m long, at ${q.km.toFixed(2)} km of the day`); for (const [ok, text] of q.said) { if (!ok) bad++; console.log(`${ok ? "ok  " : "BAD "} ${text}`); } }
  }
  if (!n) bad++, console.log("BAD  no deck on any of these days");
  rmSync(dir, { recursive: true, force: true });
  process.exit(bad ? 1 : 0);
}
if (what.includes("touch")) {
  // (does the way, or the eye over it, go through anything that is built? By arithmetic, on the meshes themselves: --days=1)
  const { build } = esbuild(), out = join(dir, "touch.mjs"), seed = opt("seed", "20261223"), days = Number(opt("days", 1)); let bad = 0;
  await build({ stdin: { contents: 'export { touch } from "./sums/touch";', resolveDir: from, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: out, logLevel: "error" });
  // (three side by side: 77 s became 50, half of it the making of the day)
  const { execFile } = await import("node:child_process"), one = (file, i) => new Promise((yes, no) => execFile("node", ["-e", `import(${JSON.stringify("file://" + out)}).then((m) => console.log("=" + JSON.stringify(m.touch(${JSON.stringify(file)}, [${i}, 3]))))`], { maxBuffer: 1 << 26 }, (e, o) => (e ? no(e) : yes(JSON.parse(o.slice(o.lastIndexOf("\n=") + 1).replace(/^=/, "")))))), touch = async (file) => { const l = await Promise.all([0, 1, 2].map((i) => one(file, i))); return { n: l.reduce((a, q) => a + q.n, 0), found: l.flatMap((q) => q.found).sort((a, b) => a.km - b.km) }; }, said = execFileSync("node", [join(from, "worlds.mjs"), join(tmpdir(), "painted-worlds"), `--from=${seed}`, `--days=${days}`], { encoding: "utf8" }), at = said.trim().split("\n").pop().replace(/: \d+ days?,.*/, ""), first = new Date(`${seed.slice(0, 4)}-${seed.slice(4, 6)}-${seed.slice(6)}T12:00:00Z`);
  for (let k = 0; k < days; k++) {
    const d = new Date(first.getTime() + k * 864e5), name = `${d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate()}`, { n, found } = await touch(join(at, `${name}.bin`));
    for (const f of found) bad++, console.log(`BAD  ${name}, ${f.km.toFixed(3)} km: ${f.what} (${f.of}), ${f.off.toFixed(2)} m off, ${f.up.toFixed(1)} m up`);
    if (n && !found.length) console.log(`ok   ${name}: nobody goes through any of the ${n} things built beside the way`);
    if (!n) bad++, console.log(`BAD  ${name}: nothing built was found, so nothing was looked at`);
  }
  rmSync(dir, { recursive: true, force: true });
  process.exit(bad ? 1 : 0);
}
if (what.includes("steep")) {
  // (does the road go up or down a wall anywhere? By arithmetic, on the road itself and where people walk beside it: --days=1 --most=0.7: metres up for each metre on; --high=4: a step no higher than so many metres is told, and does not fail)
  const { build } = esbuild(), out = join(dir, "steep.mjs"), seed = opt("seed", "20261223"), days = Number(opt("days", 1)), most = Number(opt("most", 0.7)), high = Number(opt("high", 4)); let bad = 0;
  await build({ stdin: { contents: 'export { steep } from "./sums/steep";', resolveDir: from, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: out, logLevel: "error" });
  const { steep } = await import(`file://${out}`), said = execFileSync("node", [join(from, "worlds.mjs"), join(tmpdir(), "painted-worlds"), `--from=${seed}`, `--days=${days}`], { encoding: "utf8" }), at = said.trim().split("\n").pop().replace(/: \d+ days?,.*/, ""), first = new Date(`${seed.slice(0, 4)}-${seed.slice(4, 6)}-${seed.slice(6)}T12:00:00Z`);
  for (let k = 0; k < days; k++) {
    const d = new Date(first.getTime() + k * 864e5), name = `${d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate()}`, r = steep(join(at, `${name}.bin`), most), walls = r.found.filter((f) => f.high > high); if (walls.length) bad++;
    console.log(`${walls.length ? "BAD " : "ok  "} ${name}, ${r.km.toFixed(1)} km: ${walls.length ? `the road goes over ${walls.length} wall${walls.length > 1 ? "s" : ""}` : "no wall on the road"}; the steepest is ${r.worst.toFixed(2)} m up or down for each metre, at ${r.where.toFixed(3)} km`);
    for (const f of r.found) console.log(`       at ${f.km.toFixed(3)} km: ${f.high.toFixed(1)} m high, ${f.long.toFixed(0)} m long, ${f.most.toFixed(2)} at the steepest`);
  }
  rmSync(dir, { recursive: true, force: true });
  process.exit(bad ? 1 : 0);
}
if (what.includes("looks")) {
  // (does the view turn to what one goes by, and to where the land opens? By arithmetic: --days=1 --paces=1,6,30 --km=20 --ahead=150: longer than so many seconds straight ahead without a break fail (between walls there is nothing to the side); --blind: ahead only, which has to fail)
  const { build } = esbuild(), out = join(dir, "looks.mjs"), seed = opt("seed", "20261223"), days = Number(opt("days", 1)), most = Number(opt("ahead", 150)); let bad = 0;
  await build({ stdin: { contents: 'export { looks } from "./sums/looks";', resolveDir: from, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: out, logLevel: "error" });
  const { looks } = await import(out), said = execFileSync("node", [join(from, "worlds.mjs"), join(tmpdir(), "painted-worlds"), `--from=${seed}`, `--days=${days}`], { encoding: "utf8" }), at = said.trim().split("\n").pop().replace(/: \d+ days?,.*/, ""), first = new Date(`${seed.slice(0, 4)}-${seed.slice(4, 6)}-${seed.slice(6)}T12:00:00Z`);
  for (let k = 0; k < days; k++) {
    const d = new Date(first.getTime() + k * 864e5), name = `${d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate()}`;
    for (const r of looks(join(at, `${name}.bin`), opt("paces", "1,6,30").split(",").map(Number), args.includes("--blind"), Number(opt("km", 1e6)) * 1000)) {
      const ok = r.longest < most && r.hard < 2.5; if (!ok) bad++;
      console.log(`${ok ? "ok  " : "BAD "} ${name}, ${r.pace}x, ${r.km.toFixed(1)} km: turned to the side ${(100 * r.share).toFixed(0)}% of the time, straight ahead without a break ${r.longest.toFixed(0)} s at most (at ${r.where.toFixed(2)} km), by ${r.hard.toFixed(1)} degrees a second more or less from one frame to the next at most`);
    }
  }
  rmSync(dir, { recursive: true, force: true });
  process.exit(bad ? 1 : 0);
}
if (what.includes("party")) {
  // (the camera that goes with the four who walk before us, by arithmetic: is it ever thrown about, or near the land, and are they in the picture? --days=1 --paces=1,3,6 --from=KM --to=KM of the way; --blind: a camera that asks nobody for room, which has to fail)
  const { build } = esbuild(), out = join(dir, "party.mjs"), seed = opt("seed", "20261223"), days = Number(opt("days", 1)); let bad = 0;
  await build({ stdin: { contents: 'export { party } from "./sums/party";', resolveDir: from, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: out, logLevel: "error" });
  const { party } = await import(out), said = execFileSync("node", [join(from, "worlds.mjs"), join(tmpdir(), "painted-worlds"), `--from=${seed}`, `--days=${days}`], { encoding: "utf8" }), at = said.trim().split("\n").pop().replace(/: \d+ days?,.*/, ""), first = new Date(`${seed.slice(0, 4)}-${seed.slice(4, 6)}-${seed.slice(6)}T12:00:00Z`);
  for (let k = 0; k < days; k++) {
    const d = new Date(first.getTime() + k * 864e5), name = `${d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate()}`;
    for (const r of party(join(at, `${name}.bin`), opt("paces", "1,3,6").split(",").map(Number), Number(opt("from", 0)) * 1000, Number(opt("to", 1e6)) * 1000, args.includes("--blind"))) {
      const hits = r.touches.filter((q) => q.near < 0.9), ok = !r.jolts.length && r.seen > 0.97 && r.low > 1.95 && !hits.length && !r.turns.back && r.turns.side < 0.08 && r.stops.every((q) => q.held > 3); if (!ok) bad++;
      const pc = (v) => `${(100 * v).toFixed(1)}%`; console.log(`${ok ? "ok  " : "BAD "} ${name}, ${r.pace}x, ${r.km.toFixed(1)} km: the four are in the picture ${(100 * r.seen).toFixed(1)}% of the time${r.lost.length ? ` (not at ${r.lost.slice(0, 6).map((v) => v.toFixed(2)).join(", ")} km)` : ""}, hidden by land ${(100 * r.hid).toFixed(1)}%${r.hidden.length ? ` (${r.hidden.sort((a, b) => b.long - a.long).slice(0, 5).map((q) => `${q.day.toFixed(2)} km for ${q.long.toFixed(0)} m`).join(", ")})` : ""}; the camera is beside them for ${r.beside.toFixed(0)} s${r.low < 1e8 ? `, never nearer the land there than ${r.low.toFixed(1)} m (${r.lowAt.toFixed(2)} km)` : ""}, and goes ${r.fast.toFixed(1)} m/s at most; ${r.jolts.length} jolts${r.jolts.slice(0, 6).map((q) => `, at ${q.day.toFixed(3)} km by ${q.by.toFixed(1)} m/s in a frame`).join("")}; ${r.touches.length ? `nearest to what is built or hangs there: ${r.touches.slice(0, 3).map((q) => `${q.near.toFixed(1)} m from ${q.of.split(/[:,]/).slice(0, 2).join(" ").slice(0, 26)} at ${q.day.toFixed(2)} km`).join(", ")}` : "nothing built within 4 m"}`);
      console.log(`     as it goes it looks ahead ${pc(r.turns.ahead)} of the time (within 25 degrees), a little to the side ${pc(r.turns.some)}, to the side ${pc(r.turns.side)} (more than 50; ${r.long.toFixed(0)} s in one go at most, ${r.longAt.toFixed(2)} km), back ${pc(r.turns.back)}; ${r.stops.length} viewpoints${r.stops.map((q) => `, ${q.day.toFixed(2)} ${q.side > 0 ? "right" : "left"} ${q.off.toFixed(0)} degrees, ${q.miss.toFixed(0)} off the view at the best, held ${q.held.toFixed(0)} s, they are in it ${(100 * q.seen).toFixed(0)}%`).join("")}`);
      if (r.taken.length) console.log(`     ${r.taken.length} shots: ${r.taken.map((q) => `${q.day.toFixed(2)} ${q.kind} ${q.side > 0 ? "right" : "left"}, ${(q.long / (1.35 * r.pace)).toFixed(0)} s`).join("; ")}`);
    }
  }
  rmSync(dir, { recursive: true, force: true });
  process.exit(bad ? 1 : 0);
}
if (what.includes("leaps")) {
  // (the party over the stones that hang in the air, by arithmetic: over all of them at each pace, and stopping and changing pace wherever they are: --days=1; --blind: as before they were told of the stones, which has to fail)
  const { build } = esbuild(), out = join(dir, "leaps.mjs"), seed = opt("seed", "20261223"), days = Number(opt("days", 1)); let bad = 0;
  await build({ stdin: { contents: 'export { leaps } from "./sums/leaps";', resolveDir: from, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: out, logLevel: "error" });
  const { leaps } = await import(out), said = execFileSync("node", [join(from, "worlds.mjs"), join(tmpdir(), "painted-worlds"), `--from=${seed}`, `--days=${days}`], { encoding: "utf8" }), at = said.trim().split("\n").pop().replace(/: \d+ days?,.*/, ""), first = new Date(`${seed.slice(0, 4)}-${seed.slice(4, 6)}-${seed.slice(6)}T12:00:00Z`);
  for (let k = 0; k < days; k++) {
    const d = new Date(first.getTime() + k * 864e5), name = `${d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate()}`;
    const all = leaps(join(at, `${name}.bin`), { blind: args.includes("--blind") });
    if (!all.length) console.log(`ok   ${name}: no stones to leap over`);
    for (const r of all) { if (r.bad) bad++; console.log(`${r.bad ? "BAD " : "ok  "} ${name}, ${r.km} km, ${r.what}: ${`feet ${r.off.toFixed(2)} m off a stone at most${r.where ? ` (${r.where})` : ""}, ` + (r.places ? `${r.places} places${r.going ? `, ${r.going} STILL GOING (${r.goes})` : ""}` : `never nearer to each other than ${r.near.toFixed(2)} m, ${r.back} frames backward, turning by ${r.turn.toFixed(0)} degrees a second at most, up to ${r.behind.toFixed(1)} m from where they belong, one or the other stood for ${r.stood.toFixed(0)} s`)}; ${r.fast.toFixed(1)} m/s at most`); }
  }
  rmSync(dir, { recursive: true, force: true });
  process.exit(bad ? 1 : 0);
}
if (what.includes("backs")) {
  // (how much of a day one walks back beside one's own way, by arithmetic: --days=7 --most=300: more metres a day than that fail)
  const { build } = esbuild(), out = join(dir, "backs.mjs"), seed = opt("seed", "20261223"), days = Number(opt("days", 1)), most = Number(opt("most", 300)); let bad = 0, sum = 0;
  await build({ stdin: { contents: 'export { backs } from "./sums/backs";', resolveDir: from, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: out, logLevel: "error" });
  const { backs } = await import(out), said = execFileSync("node", [join(from, "worlds.mjs"), join(tmpdir(), "painted-worlds"), `--from=${seed}`, `--days=${days}`], { encoding: "utf8" }), at = said.trim().split("\n").pop().replace(/: \d+ days?,.*/, ""), first = new Date(`${seed.slice(0, 4)}-${seed.slice(4, 6)}-${seed.slice(6)}T12:00:00Z`);
  for (let k = 0; k < days; k++) {
    const d = new Date(first.getTime() + k * 864e5), name = `${d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate()}`, r = backs(join(at, `${name}.bin`)), own = r.found.filter((q) => !q.meant), m = own.reduce((a, q) => a + q.back, 0);
    sum += m; if (m > most) bad++;
    console.log(`${m > most ? "BAD " : "ok  "} ${name}: of ${r.km.toFixed(1)} km one walks ${m} m back beside one's own way, in ${own.length} places${own.map((q) => `\n        ${q.day.toFixed(2)} km of the day, ${q.land}: ${q.back} m, ${q.deep.toFixed(0)} m deep`).join("")}`);
  }
  console.log(`${(sum / days).toFixed(0)} m a day`);
  // (with `jolts` after it, in one line of the fixed list)
  if (!what.includes("jolts")) { rmSync(dir, { recursive: true, force: true }); process.exit(bad ? 1 : 0); }
  globalThis.worse = bad;
}
if (what.includes("jolts")) {
  // (the whole road of so many days, by arithmetic, with the page's own code: no page is opened. --days=3 --paces=1,6,30; --blind: with the look ahead and the turning as they were, which has to fail)
  const { build } = esbuild(), out = join(dir, "jolts.mjs"), seed = opt("seed", "20261223"), days = Number(opt("days", 1)), t0 = Date.now(); let bad = 0;
  await build({ stdin: { contents: 'export { jolts } from "./sums/jolts";', resolveDir: from, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: out, logLevel: "error" });
  const { jolts } = await import(out), said = execFileSync("node", [join(from, "worlds.mjs"), join(tmpdir(), "painted-worlds"), `--from=${seed}`, `--days=${days}`], { encoding: "utf8" }), at = said.trim().split("\n").pop().replace(/: \d+ days?,.*/, ""), first = new Date(`${seed.slice(0, 4)}-${seed.slice(4, 6)}-${seed.slice(6)}T12:00:00Z`);
  for (let k = 0; k < days; k++) {
    const d = new Date(first.getTime() + k * 864e5), name = `${d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate()}`;
    for (const r of jolts(join(at, `${name}.bin`), opt("paces", "1,6,30").split(",").map(Number), args.includes("--blind"), Number(opt("starts", 1)))) {
      if (r.found.length || r.jerks.length) bad++;
      console.log(`${r.found.length || r.jerks.length ? "BAD " : "ok  "} ${name}, ${r.pace}x, ${r.km.toFixed(1)} km${r.from ? `, begun ${r.from.toFixed(1)} m on` : ""}: ${r.found.length} jolts over 5 cm; it climbs or sinks ${(100 * r.step).toFixed(0)} cm a frame at most and is never nearer than ${r.over.toFixed(1)} m to the land${r.found.map((q) => `\n        ${q.day.toFixed(3)} km of the day (${q.way.toFixed(3)} of the way): ${q.cm.toFixed(0)} cm`).join("")}
      the view: ${r.jerks.length} jerks; it turns by ${r.turned.toFixed(1)} and tips by ${r.tipped.toFixed(1)} degrees a second at most, and by ${r.hard.toFixed(1)} more or less from one frame to the next${r.against.length ? `; it goes round the other way than the road at ${r.against.map((k) => k.toFixed(3)).join(", ")} km` : ""}${r.jerks.slice(0, 12).map((q) => `\n        ${q.day.toFixed(3)} km of the day (${q.way.toFixed(3)} of the way): by ${q.by.toFixed(1)}`).join("")}`);
    }
  }
  console.log(`${((Date.now() - t0) / 1000).toFixed(0)} s`);
  rmSync(dir, { recursive: true, force: true });
  process.exit(bad || globalThis.worse ? 1 : 0);
}
const browser = await createRequire(import.meta.url)("playwright").chromium.launch(LAUNCH);
let bad = 0;
const tell = (ok, t) => (console.log(`${ok ? "ok  " : "BAD "} ${t}`), ok || bad++);
/** Which functions of the page's own take the processor's time (--profile, with late, behind or ask): begun with the one, told with the other, by the frame or, without `frames`, in all. */
const profiler = async (page) => {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Profiler.enable"), await cdp.send("Profiler.setSamplingInterval", { interval: 200 }), await cdp.send("Profiler.start");
    return cdp;
  },
  functions = async (cdp, frames = 1) => {
  const { profile: P } = await cdp.send("Profiler.stop"), own = new Map(), at = new Map(P.nodes.map((n) => [n.id, n])), up = new Map();
  for (const n of P.nodes) for (const c of n.children ?? []) up.set(c, n.id);
  P.samples.forEach((id, k) => {
    const n = at.get(id), f = n.callFrame, name = `${f.functionName || "(no name)"} ${f.lineNumber + 1}:${f.columnNumber}`;
    if (/^\((idle|program|garbage)/.test(f.functionName) && !/garbage/.test(f.functionName)) return;
    const o = own.get(name) ?? own.set(name, { ms: 0, by: new Map() }).get(name), d = P.timeDeltas[k] / 1000, p = at.get(up.get(id))?.callFrame.functionName || "(no name)";
    o.ms += d; o.by.set(p, (o.by.get(p) ?? 0) + d);
  });
  console.log(`  by function, ms of its own${frames > 1 ? " a frame" : ""} (and who called it most):`);
  for (const [n, o] of [...own].sort((a, b) => b[1].ms - a[1].ms).slice(0, Number(opt("top", 28)))) console.log(`  ${(o.ms / frames).toFixed(2).padStart(6)}  ${n}  < ${[...o.by].sort((a, b) => b[1] - a[1]).slice(0, 2).map((e) => e[0]).join(", ")}`);
  };
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 760 } });
  if (day) await page.addInitScript((d) => void (window.paintedDay = d), day);
  page.on("pageerror", (e) => (bad++, console.error("page error:", e.message.slice(0, 600))));
  page.on("console", (m) => m.type() === "error" && (bad++, console.error(m.text().slice(0, 1600))));
  // (what the workers answer can be held back, for as long as a check wants: in software they are far quicker than the pictures, and nothing would ever seem to come late)
  await page.addInitScript(() => {
    const own = Object.getOwnPropertyDescriptor(Worker.prototype, "onmessage"), held = [];
    window.holdWorkers = (on) => { window.holding = on; if (!on) for (const f of held.splice(0)) f(); return held.length; };
    Object.defineProperty(Worker.prototype, "onmessage", { ...own, set(f) { own.set.call(this, f && ((e) => (window.holding ? held.push(() => f.call(this, e)) : f.call(this, e)))); } });
  });
  // (the finer trees as far off as on the owner's laptop, unless --with=&further= or &fine= says otherwise; without `fine` a small picture draws them in again, 480 points wide from 173 m to 90. At 1, where every check ran until 2026-12-24, the trees at the edge of the sharp shadows are of their middle version
  // already, and what 089fa3d did there and before our feet could not be seen in any of them)
  // (a film is drawn as the page draws: otherwise a new picture of the far shadows takes the place of the old one at once, about once a second toward evening at 6x, where the page lets it come in softly. The owner
  // was shown such a film on 2026-12-25 and saw "discrete steps" that the page does not have. Not with --skip: stretches filmed on several machines have to fit together, and patiently the camera stands a
  // little otherwise each time; nor with --glide, --quick or a --still)
  const own = what.includes("film") && !args.some((w) => /^--(skip|glide|quick|still)/.test(w));
  if (what.includes("film") && !own && !args.includes("--patient")) console.log("(drawn the check's way: far shadows change at once. For the page's own: --patient \"--with=&sketch\")");
  await page.goto(`file://${join(dir, "p.html")}?hold${(what.includes("first") && !args.includes("--whole")) || what.includes("hops") || what.includes("jumps") || what.includes("mended") || what.includes("record") || what.includes("lacks") || what.includes("astray") || what.includes("acts") || own ? "&sketch" : ""}${opt("with", "")}${args.includes("--lite") ? "" : ["further=2.4", "fine=1"].map((o) => (new RegExp(`&${o.split("=")[0]}=`).test(opt("with", "")) ? "" : `&${o}`)).join("")}${(what.includes("first") || what.includes("hops") || what.includes("onward") || what.includes("own") || what.includes("kinds") || what.includes("nearing")) && !/without=/.test(opt("with", "")) ? "&without=motes" : ""}&w=${opt("w", what.includes("time") || what.includes("film") ? 1920 : 480)}&h=${opt("h", what.includes("time") || what.includes("film") ? 1080 : 270)}&seed=${opt("seed", "20261223")}&place=${opt("place", 1)}${args.includes("--lite") ? "&lite" : ""}${args.includes("--patient") || what.includes("astray") || own ? "&patient" : ""}`);
  await page.waitForFunction(() => window.painted?.ready() || /wrong/.test(document.getElementById("loading").textContent), null, { timeout: 240000, polling: 250 });
  console.log(await page.evaluate(() => document.getElementById("loading").textContent || JSON.stringify(painted.marks)), "on", await page.evaluate(() => painted.info()), since());
  const pace = Number(opt("pace", 6));
  if (what.includes("way")) {
    // (--start=4.75: from that kilometre of the day, by the bar)
    const r = await page.evaluate(async ([pace, km, lean, start]) => {
      const dt = 1 / 30, P = painted, o = { frames: 0, low: 99, lowAt: 0, high: 0, turn: 0, turnAt: 0, tilt: 0, jump: 0, jumpAt: 0, seen: 0, shut: 0, worth: 0, room: 9e9, rose: 0, climb: 0, off: 0, waited: 0, sums: 0, hops: 0, hop: 0, hopAt: 0 }, Y = [], rest = () => new Promise((f) => setTimeout(f, 4));
      P.lean.on = lean;
      if (start >= 0) for (void P.seek(1000 * start); !(P.ready() && P.aim() === undefined && Math.abs(P.where().day - 1000 * start) < 200); ) await rest();
      P.walk(true, pace);
      P.pose(0);
      let w = P.where(), prev = w;
      const end = w.along + km * 1000;
      for (; w.along < end && o.frames < 400000; o.frames++) {
        P.step(dt);
        P.pose(dt);
        // (time stands still while the workers work: whether they are quick enough is asked of their own times below)
        while (P.busy()) { P.step(0); await rest(); }
        w = P.where();
        if (w.up < o.low) (o.low = w.up), (o.lowAt = w.day);
        o.high = Math.max(o.high, w.up);
        // (does the camera hop: how far is it off an even climb within two thirds of a second? The looks from above, that rise and sink by themselves, are left out)
        Y.push(P.parts.cam.position.y - P.rise.now); const m = Y.length - 1, d = m < 20 ? 0 : Math.abs(Y[m] - 2 * Y[m - 10] + Y[m - 20]);
        if (d > o.hop) (o.hop = d), (o.hopAt = w.day); if (d > 1.5 && !(o.last > m - 30)) o.hops++, (o.last = m);
        const t = Math.abs(Math.atan2(Math.sin(w.yaw - prev.yaw), Math.cos(w.yaw - prev.yaw))) / dt, j = Math.hypot(w.x - prev.x, w.z - prev.z) / dt;
        if (t > o.turn) (o.turn = t), (o.turnAt = w.day);
        o.tilt = Math.max(o.tilt, Math.abs(w.pitch - prev.pitch) / dt);
        if (j > o.jump) (o.jump = j), (o.jumpAt = w.day);
        if (o.frames % 30 === 0) { const v = P.view(); o.seen++; if (v.face > 0.3) o.shut++; o.worth += v.below + 0.35 * Math.min(4, v.ridges); }
        o.rose = Math.max(o.rose, P.rise.now); o.climb = Math.max(o.climb, Math.abs(P.rise.v)); if (P.rise.now > 6) o.aloft = (o.aloft ?? 0) + 1;
        o.room = Math.min(o.room, w.room);
        o.off = Math.max(o.off, w.off);
        prev = w;
      }
      o.waited = P.notes.filter((n) => n.what === "waiting").length;
      o.laid = P.notes.filter((n) => n.what === "fine" || n.what === "middle").map((n) => [n.what, Math.round(n.ms)]);
      o.origins = P.notes.filter((n) => n.what === "origin").length;
      return o;
    }, [pace, Number(opt("km", 3)), !args.includes("--ahead"), Number(opt("start", -1))]);
    const deg = (a) => ((a * 180) / Math.PI).toFixed(1), v = 1.35 * pace;
    console.log(`walked ${opt("km", 3)} km at ${pace}x in ${r.frames} steps, ${r.laid.length} layings, ${r.origins} moves of the origin, ${since()}`);
    tell(r.low > 1.6, `camera never lower than ${r.low.toFixed(1)} m over the ground (at ${(r.lowAt / 1000).toFixed(2)} km), at most ${r.high.toFixed(1)}`);
    tell(!r.hops, `hops ${r.hops} times; ${r.hop.toFixed(1)} m off an even climb within two thirds of a second at most (at ${(r.hopAt / 1000).toFixed(2)} km)`);
    tell(r.turn < 0.24, `turns at most ${deg(r.turn)} degrees a second (at ${(r.turnAt / 1000).toFixed(2)} km), tilts at most ${deg(r.tilt)}`);
    tell(r.jump < v * 1.6 + 2, `moves at most ${r.jump.toFixed(1)} m/s (at ${(r.jumpAt / 1000).toFixed(2)} km), ${r.off.toFixed(1)} m off the way`);
    console.log(`     a slope close by fills the view ${((100 * r.shut) / r.seen).toFixed(0)}% of the time; what is to be seen is worth ${(r.worth / r.seen).toFixed(2)} (--ahead: with the head kept to the way)`);
    tell(r.climb < 3, `rises ${r.rose.toFixed(0)} m at most, at ${r.climb.toFixed(1)} m/s at most, and is up ${((100 * (r.aloft ?? 0)) / r.frames).toFixed(0)}% of the time`);
    tell(r.room > 1100, `fine land always reaches ${Math.round(r.room)} m or more`);
    tell(!r.waited, `waited for land in ${r.waited} steps`);
    const fine = r.laid.filter((l) => l[0] === "fine").map((l) => l[1]), most = Math.max(0, ...fine);
    tell(most / 1000 < 384 / v, `a laying takes at most ${(most / 1000).toFixed(1)} s here; at this pace there are ${(384 / v).toFixed(0)} s between them`);
  }
  if (what.includes("sameland")) {
    // (a map and three figures were once worked out on land without the countries' shapes, and nothing said so: sums/opened.ts)
    const { build } = esbuild(), out = join(dir, "sums.mjs"), file = join(dir, "day.bin");
    await build({ stdin: { contents: 'export * from "./sums/opened"; export { G, ground } from "../vista/land"; export { firstTo, plots, road } from "./road"; export { shaped } from "../vista/land";', resolveDir: from, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: out, logLevel: "error" });
    writeFileSync(file, Buffer.from(day, "base64"));
    const sums = await import(out), d = sums.openDay(file), seed = Number(opt("seed", "20261223")), R = sums.road(d.journey, sums.firstTo(d.spots, d.end), d.spots.map(({ x, z, at }) => ({ x, z, at }))), Q = sums.plots(R, d.spots, seed);
    for (const place of opt("places", "0,2,4").split(",").map(Number)) {
      const p = await page.evaluate(async (place) => {
        const P = painted; await P.go(place); for (let k = 0; (P.completing() || P.busy()) && k < 60000; k++) { P.step(0); await new Promise((f) => setTimeout(f, 1)); }
        const pts = []; for (const gi of [0, 1, 2]) { const g = P.parts.grids.now[gi], s = g.spec; for (let k = 0; k < 300; k++) { const i = Math.floor((k * 0.6180339887 % 1) * s.n), j = Math.floor((k * 0.7548776662 % 1) * s.n); pts.push([gi, s.x0 + i * s.cell, s.z0 + j * s.cell, g.heights[j * s.n + i]]); } }
        return { pts, name: document.getElementById("place").textContent, road: P.road(), plots: P.works.plots };
      }, place);
      const off = () => { let most = 0, n = 0; for (const [, x, z, h] of p.pts) { const g = sums.ground(x, z), e = Math.abs(Math.max(g, sums.G.level) - h); if (e > 0.02) n++; most = Math.max(most, e); } return [n, most]; }, [n, most] = off(), flat = (v) => JSON.stringify(v, (k, u) => (u && typeof u === "object" && !Array.isArray(u) ? Object.fromEntries(Object.entries(u).filter(([, w]) => w !== undefined && w !== null).sort(([a], [b]) => (a < b ? -1 : 1))) : u));
      tell(n === 0 && flat(p.road) === flat(R) && flat(p.plots) === flat(Q), `${p.name}: ${n} of ${p.pts.length} heights differ by more than 2 cm (${most.toFixed(3)} m at most); the road is ${flat(p.road) === flat(R) ? "" : "NOT "}the same, ${p.plots.length} buildings here and ${Q.length} there, ${flat(p.plots) === flat(Q) ? "" : "NOT "}the same`);
    }
    // (and does this check see it, when the countries' shapes are left out?)
    if (args.includes("--wrong")) { sums.shaped(); const w = sums.road(d.journey, sums.firstTo(d.spots, d.end), d.spots); tell(JSON.stringify(w.way) !== JSON.stringify(R.way), "left without the countries' shapes on purpose: the road comes out as another"); }
    console.log(since());
  }
  // Every check but the first of a run gets the page as a visitor has it, and only a page that draws (whole.mjs).
  await page.evaluate(REMEMBER);
  let first = true;
  const whole = async (name) => {
    if (first) return void (first = false);
    const other = await page.evaluate((mend) => window.whole(mend), !args.includes("--as-left"));
    if (other < 0.02) tell(false, `${name}: the page does not draw any more after the checks before it (another in ${(100 * other).toFixed(1)}% of the picture, looking aside): what follows here says nothing`);
  };
  if (what.includes("seams")) {
    await whole("seams");
    const r = await page.evaluate(async () => {
      const P = painted, c = document.getElementById("view"), t = document.createElement("canvas"), rest = () => new Promise((f) => setTimeout(f, 4));
      t.width = c.width; t.height = c.height;
      const g = t.getContext("2d", { willReadFrequently: true }),
        shot = () => (g.drawImage(c, 0, 0), g.getImageData(0, 0, t.width, t.height).data),
        apart = (a, b) => { let s = 0, m = 0, n = 0; for (let i = 0; i < a.length; i++) if (i % 4 < 3) { const d = Math.abs(a[i] - b[i]); s += d; if (d > m) m = d; if (d > 24) n++; } return { mean: +(s / a.length / 0.75).toFixed(3), most: m, over: +((100 * n) / a.length / 0.75).toFixed(3) }; },
        settle = () => { for (let i = 0; i < 5; i++) P.draw(0); return shot(); }, out = {}, keep = {};
      // walk on a little, so that a new laying and a new origin lie elsewhere than the old ones
      P.walk(true, 6);
      for (let i = 0; i < 30 * 45; i++) { P.step(1 / 30); P.pose(1 / 30); while (P.busy()) { P.step(0); await rest(); } }
      P.walk(false);
      P.set({ time: 5 });
      // (with birds in the air)
      P.life.clear(5); P.life.come("stream", P.about()); P.life.come("circle", P.about()); P.set({ time: 9 });
      let a = settle();
      out["nothing"] = apart(a, (P.draw(0), shot()));
      keep.a = c.toDataURL();
      const o = P.origin();
      P.reorigin(1);
      P.draw(0);
      out["origin moved " + Math.round(Math.hypot(P.origin().x - o.x, P.origin().z - o.z)) + " m"] = apart(a, shot());
      keep.origin = c.toDataURL();
      out["the same, settled"] = apart(a, settle());
      a = settle();
      for (const gi of [0, 1]) {
        const p = P.lay(gi);
        let on = true; p.then(() => (on = false));
        while (on) { P.step(0); await rest(); }
        P.draw(0);
        out[gi ? "middle grid laid" : "fine grid laid"] = apart(a, shot());
        keep["grid" + gi] = c.toDataURL();
        a = settle();
      }
      // (the origin moves while something is being built, brought about on purpose: whatever was built stood by the old origin from then on, 2026-12-24, and villages went out of the picture)
      for (let i = 0; i < 400 && P.works.busy; i++) P.step(0), await rest();
      const W = P.works, had = W.all.length;
      W.next = 1;
      P.walk(true, 6); P.step(1 / 30); P.walk(false);
      if (W.busy) {
        a = settle();
        P.reorigin(1);
        for (let i = 0; i < 2000 && W.busy; i++) P.step(0), await rest();
        P.draw(0);
        if (W.all.length > had) (out["origin moved while something was being built"] = apart(a, shot())), (keep.built = c.toDataURL());
        a = settle();
      }
      // (what an ordinary step of the walk changes, to hold them against)
      P.walk(true, 6);
      for (let i = 0; i < 12; i++) P.step(1 / 30), P.draw(1 / 30);
      a = shot(); P.step(1 / 30); P.draw(1 / 30);
      out["an ordinary step"] = apart(a, shot());
      return { out, keep };
    });
    const step = r.out["an ordinary step"];
    for (const [k, v] of Object.entries(r.out)) tell(k === "an ordinary step" || v.mean < Math.max(0.35, step.mean * 0.6), `${k}: mean ${v.mean} of 255, most ${v.most}, ${v.over}% of it by more than 24`);
    if (opt("out", "")) for (const [k, u] of Object.entries(r.keep)) writeFileSync(`${opt("out")}-${k}.png`, Buffer.from(u.split(",")[1], "base64"));
    console.log(since());
  }
  if (what.includes("look") || what.includes("pops")) {
    const r = await page.evaluate(async ([every, n, look, pops, pace, show]) => {
      const P = painted, c = document.getElementById("view"), rest = () => new Promise((f) => setTimeout(f, 4)), out = [], t = document.createElement("canvas");
      t.width = c.width; t.height = c.height;
      const g = t.getContext("2d", { willReadFrequently: true }), shot = () => (g.drawImage(c, 0, 0), g.getImageData(0, 0, t.width, t.height).data);
      // which things make the difference? The lists as they are now, with some of what has come or gone put back as it was: by halves
      const lists = (w) => { const m = new Map(); for (const [id, k] of w.kinds) k.meshes.forEach((x, l) => x && (m.set(`${id} version ${l}`, x.list.slice()), x.cast && m.set(`${id} version ${l}'s shadow`, x.cast.list.slice()))); return m; },
        put = (w, m) => { for (const [id, k] of w.kinds) k.meshes.forEach((x, l) => { if (!x) return; x.list = m.get(`${id} version ${l}`) ?? []; w.tell(x, true); if (x.cast) (x.cast.list = m.get(`${id} version ${l}'s shadow`) ?? []), w.tell(x.cast, false); }); },
        apart = (a, b) => { let n = 0; for (let j = 0; j < a.length; j += 4) if (Math.abs(a[j] - b[j]) + Math.abs(a[j + 1] - b[j + 1]) + Math.abs(a[j + 2] - b[j + 2]) > 60) n++; return n; },
        who = (W, A, B, b, a) => {
          const said = [], V = P.where();
          W.forEach((w) => (w.held = true));
          W.forEach((w, t) => {
            const all = [], hunt = (some) => {
              if (!some.length || said.length > 9) return;
              const m = new Map([...B[t]].map(([k, v]) => [k, v.slice()]));
              for (const [k, q, how] of some) m.set(k, how === "gone" ? [...(m.get(k) ?? []), q] : (m.get(k) ?? []).filter((x) => x !== q));
              put(w, m); P.draw(0);
              const d = apart(b, shot());
              if (d < 8) return;
              if (some.length > 1) return hunt(some.slice(0, some.length >> 1)), hunt(some.slice(some.length >> 1));
              const [k, q, how] = some[0], ex = w.T[q * 6] - V.x, ez = w.T[q * 6 + 2] - V.z, e = Math.hypot(ex, ez), j = w.told[q * 9 + 4];
              said.push(`${t ? "low thing" : "tree"} ${k} has ${how}: ${d} pixels; ${e.toFixed(0)} m off (${(e / j).toFixed(0)} by its own measure), its foot ${(w.T[q * 6 + 1] - P.parts.cam.position.y).toFixed(0)} m from our eye, ${w.told[q * 9].toFixed(1)} m tall`);
            };
            for (const k of new Set([...A[t].keys(), ...B[t].keys()])) { const x = A[t].get(k) ?? [], y = B[t].get(k) ?? []; for (const q of x) if (!y.includes(q)) all.push([k, q, "gone"]); for (const q of y) if (!x.includes(q)) all.push([k, q, "come"]); }
            hunt(all); put(w, B[t]);
          });
          P.draw(0);
          said.push(`all of ${apart(a, b)}; drawn again as it is now, ${apart(b, shot())}`);
          P.parts.light.stale = true; P.draw(0);
          said.push(`with the far woods' shadows drawn anew, ${apart(b, shot())} from now, ${apart(a, shot())} from before`);
          W.forEach((w) => (w.held = false));
          return said;
        };
      P.walk(true, pace);
      for (let i = 0; i < n; i++) {
        const to = P.where().along + every;
        while (P.where().along < to) { P.step(1 / 30); P.pose(1 / 30); while (P.busy()) { P.step(0); await rest(); } }
        const o = { km: P.where().day / 1000, trees: 0 };
        if (look) { P.settle(); for (let k = 0; k < 3; k++) P.draw(1 / 30); o.png = c.toDataURL(); }
        if (pops) {
          P.settle();
          // (trees and low things are chosen in different frames)
          for (let k = 0; k < 3; k++) P.draw(0);
          P.wood().held = P.low().held = true;
          // (as long as the page would go by one choice: some 7 m, or till the view has turned by a tenth)
          const from = P.where().along, yaw = P.eye.yaw;
          while (P.where().along < from + 7.5 && Math.abs(Math.atan2(Math.sin(P.eye.yaw - yaw), Math.cos(P.eye.yaw - yaw))) < 0.1) P.step(1 / 30), P.pose(1 / 30);
          for (let k = 0; k < 4; k++) P.draw(0);
          const a = shot().slice(), d0 = P.wood().drawn.slice(), was = c.toDataURL(), W0 = [P.wood(), P.low()], L0 = W0.map(lists);
          P.wood().held = P.low().held = false;
          P.draw(0); P.draw(0); P.draw(0);
          const b = shot(), W = t.width, B = 8, m = new Map();
          let sum = 0, big = 0;
          for (let j = 0; j < a.length; j += 4) { const d = (Math.abs(a[j] - b[j]) + Math.abs(a[j + 1] - b[j + 1]) + Math.abs(a[j + 2] - b[j + 2])) / 3; sum += d; if (d > 20) { const p = j / 4, q = Math.floor((p % W) / B) + 1000 * Math.floor(p / W / B); m.set(q, (m.get(q) ?? 0) + 1); } }
          let at = 0;
          for (const [q, v] of m) if (v > big) (big = v), (at = q);
          if (big / (B * B) >= show) (o.was = was), (o.now = c.toDataURL()), (o.who = who(W0, L0, W0.map(lists), b, a));
          o.pop = { mean: sum / (a.length / 4), px: [...m.values()].reduce((x, y) => x + y, 0), block: big / (B * B), at: [(at % 1000) * B, Math.floor(at / 1000) * B], from: d0, to: P.wood().drawn.slice() };
        }
        out.push(o);
      }
      return out;
    }, [Number(opt("every", 1000)), Number(opt("n", 9)), what.includes("look"), what.includes("pops"), pace, Number(opt("show", 0.5))]);
    for (const [i, o] of r.entries()) {
      for (const k of ["was", "now"]) if (o[k]) writeFileSync(`${opt("out", "walk")}-pop${i}-${k}.png`, Buffer.from(o[k].split(",")[1], "base64"));
      if (o.png) writeFileSync(`${opt("out", "walk")}-${i}.png`, Buffer.from(o.png.split(",")[1], "base64"));
      if (o.pop) tell(o.pop.block < 0.5, `${o.km.toFixed(2)} km: the wood chosen anew changes ${o.pop.px} pixels by more than 20, at most ${(o.pop.block * 100).toFixed(0)}% of any 8 x 8 of them (at ${o.pop.at.join(", ")}); mean ${o.pop.mean.toFixed(3)}; trees near/middle/far ${o.pop.from.join("/")} to ${o.pop.to.join("/")}`);
      for (const t of o.who ?? []) console.log(`       ${t}`);
    }
    console.log(since());
  }
  if (what.includes("hidden")) {
    // walking and going up as the page does, a moment is drawn as it is, and again with nothing left out for being behind a hill: they must be the same
    const r = await page.evaluate(async ([every, n, pace, wrong]) => {
      // (does this check see a fault when there is one? With --wrong=30, things are taken for hidden though their tops stand 30 m over the hill)
      if (wrong) { const h = painted.horizon, was = h.hides.bind(h); h.hides = (x, z, r, top, stay) => was(x, z, r, top - wrong, stay); }
      const P = painted, c = document.getElementById("view"), rest = () => new Promise((f) => setTimeout(f, 4)), out = [], t = document.createElement("canvas");
      t.width = c.width; t.height = c.height;
      const g = t.getContext("2d", { willReadFrequently: true }), shot = () => (g.drawImage(c, 0, 0), g.getImageData(0, 0, t.width, t.height).data.slice());
      const on = async (m, seen) => { const to = P.where().along + m; for (let k = 0; P.where().along < to; k++) { P.step(1 / 30); if (seen && k % 10 === 0) P.draw(0); else P.pose(1 / 30); while (P.busy()) { P.step(0); await rest(); } } };
      P.walk(true, pace);
      for (let i = 0; i < n; i++) {
        await on(every);
        P.settle();
        P.draw(0);
        // (every other time as we go up: over the hill that hid them)
        const up = i % 2 === 1;
        if (up) Object.assign(P.rise, { to: P.rise.now > 12 ? P.rise.now + 14 : 26, t: -1e9 });
        for (let k = 0; k < 3; k++) {
          // (some metres on, on foot: that is where lists are oldest, and a rise steepest)
          P.walk(true, 1.35);
          await on(k ? 5.3 : 6.4, true);
          for (let q = 0; q < 3; q++) P.draw(0);
          const a = shot(), p1 = c.toDataURL(), d0 = P.wood().drawn[2] + P.low().drawn[2], l0 = P.parts.land.tell.drawn;
          P.whole(); 
          const d1 = P.wood().drawn[2] + P.low().drawn[2], l1 = P.parts.land.tell.drawn;
          for (let q = 0; q < 2; q++) P.whole();
          const b = shot(), W = t.width, B = 8, m = new Map();
          let px = 0, big = 0, at = 0;
          for (let j = 0; j < a.length; j += 4) if (Math.abs(a[j] - b[j]) + Math.abs(a[j + 1] - b[j + 1]) + Math.abs(a[j + 2] - b[j + 2]) > 45) { const p = j / 4, q = Math.floor((p % W) / B) + 1000 * Math.floor(p / W / B); px++; m.set(q, (m.get(q) ?? 0) + 1); }
          for (const [q, v] of m) if (v > big) (big = v), (at = q);
          out.push({ km: P.where().day / 1000, up: P.rise.now, v: P.rise.v, px, big: big / (B * B), at: [(at % 1000) * B, Math.floor(at / 1000) * B], trees: [d0, d1], land: [l0, l1], ...(big > 16 ? { a: p1, b: c.toDataURL() } : {}) });
        }
        if (up) Object.assign(P.rise, { to: 0, t: 0, stay: 1e9 });
        P.walk(true, pace);
      }
      return out;
    }, [Number(opt("every", 700)), Number(opt("n", 8)), pace, Number(opt("wrong", 0))]);
    for (const [i, o] of r.entries()) {
      for (const k of ["a", "b"]) if (o[k]) writeFileSync(`${opt("out", "walk")}-hid${i}-${k === "a" ? "as-it-is" : "all"}.png`, Buffer.from(o[k].split(",")[1], "base64"));
      tell(o.big < 0.3, `${o.km.toFixed(2)} km, ${o.up.toFixed(0)} m up${Math.abs(o.v) > 0.3 ? ` and going ${o.v > 0 ? "up" : "down"}` : ""}: ${o.trees[1] - o.trees[0]} of ${o.trees[1]} far things and ${o.land[1] - o.land[0]} of ${o.land[1]} squares of land left out; ${o.px} pixels differ, at most ${(o.big * 100).toFixed(0)}% of any 8 x 8 (at ${o.at.join(", ")})`);
    }
    console.log(since());
  }
  if (what.includes("clouds")) {
    // standing still, does the sky move evenly, a little every frame, everywhere in it? (Nothing else is drawn.) Its frames, and the picture's rows of blocks, one by one.
    for (const weather of opt("weather", "storm,fair").split(",")) {
      const r = await page.evaluate(async ([weather, n]) => {
        const P = painted, { land, grass, sky } = P.parts, c = document.getElementById("view"), t = document.createElement("canvas"), B = 12;
        for (const o of [land.mesh, land.water, grass.group, P.wood().group, P.low().group, ...(P.life.meshes ?? P.life.flocks.map((f) => f.mesh))]) o.visible = false;
        P.parts.cam.rotation.x = 0;
        P.set({ weather, time: 40 });
        t.width = Math.round(c.width / 2); t.height = Math.round(c.height / 2);
        const g = t.getContext("2d", { willReadFrequently: true }), shot = () => (g.drawImage(c, 0, 0, t.width, t.height), g.getImageData(0, 0, t.width, Math.round(t.height * 0.55)).data.slice());
        for (let k = 0; k < 20; k++) P.draw(1 / 30);
        let was = shot();
        const W = t.width, H = was.length / 4 / W, cols = Math.floor(W / B), rows = Math.floor(H / B), out = [];
        for (let k = 0; k < n; k++) {
          P.draw(1 / 30);
          const now = shot(), a = new Float32Array(cols * rows);
          for (let y = 0; y < rows * B; y++) for (let x = 0; x < cols * B; x++) { const j = (y * W + x) * 4; a[Math.floor(y / B) * cols + Math.floor(x / B)] += Math.abs(now[j] - was[j]) + Math.abs(now[j + 1] - was[j + 1]) + Math.abs(now[j + 2] - was[j + 2]); }
          out.push([...a].map((v) => v / 3 / B / B));
          was = now;
        }
        return { out, sky: sky.visible, storm: P.moment().storm };
      }, [weather, Number(opt("n", 24))]);
      // for each block of the sky: its largest change from one frame to the next, against what it changes by on the whole
      const n = r.out.length, blocks = r.out[0].map((_, b) => { const v = r.out.map((f) => f[b]), mean = v.reduce((x, y) => x + y, 0) / n; return { mean, jump: Math.max(...v) / Math.max(0.05, mean), still: v.filter((x) => x < 0.25 * mean).length / n }; }),
        moving = blocks.filter((b) => b.mean > 0.05), at = (k) => moving.map((b) => b.jump).sort((x, y) => x - y)[Math.floor((moving.length - 1) * k)] ?? 0, still = moving.reduce((x, b) => x + b.still, 0) / Math.max(1, moving.length);
      tell(at(0.95) < 3 && still < 0.15, `${weather} (storm ${r.storm.toFixed(1)}): ${moving.length} of ${blocks.length} blocks of the sky move; a block's largest step is ${at(0.5).toFixed(1)} times its mean (95 in 100: ${at(0.95).toFixed(1)}), and it stands still in ${(100 * still).toFixed(0)}% of the frames`);
    }
    console.log(since());
  }
  if (what.includes("versions")) {
    await whole("versions");
    // A row of the kinds that grow here, as large as on a screen of 1080 lines, and nothing else. They stand still and so do we; only the distances at which the versions change are moved, as if
    // we came from far off to near by. How much does each step change of what is seen of the trees? (A step is 4% of the way there.)
    for (const way of (opt("flat", "")).split(",")) for (const of of opt("of", "wood,low").split(",")) {
      const r = await page.evaluate(async ([of, still, own, pairs, flat, round]) => {
        if (flat !== undefined) painted.tune({ flat });
        const P = painted, W = of === "low" ? P.low() : P.wood(), O = of === "low" ? P.wood() : P.low(), { land, grass, cam } = P.parts, c = document.getElementById("view"), t = document.createElement("canvas"), out = [];
        t.width = c.width; t.height = c.height;
        const g = t.getContext("2d", { willReadFrequently: true }), had = [W.T, W.tiles, W.told, cam.fov, W.fine, W.further];
        for (const o of [land.mesh, land.water, grass.group, O.group, ...(P.life.meshes ?? P.life.flocks.map((f) => f.mesh))]) o.visible = false;
        if (!own) (cam.fov = (2 * Math.atan(((t.height / 1080) * Math.tan((45 * Math.PI) / 360))) * 180) / Math.PI), cam.updateProjectionMatrix();
        P.eye.pitch = 0; P.set({ weather: "noon", time: 40 }); P.draw(0);
        const kinds = [...new Set([...W.kinds].filter(([, k]) => k.meshes.filter(Boolean).length === 3).map(([id]) => Math.floor(id / W.seeds)))], at = cam.position.clone(), way = cam.getWorldDirection(at.clone()).setY(0).normalize();
        if (!own) W.setFine(1);
        const lines = own ? t.height / 2 / Math.tan((cam.fov * Math.PI) / 360) : 1303.7;
        const pic = () => { P.draw(0); g.drawImage(c, 0, 0); return g.getImageData(0, 0, t.width, t.height).data.slice(); };
        for (const pair of pairs) {
          W.roomy(had[5]);
          const far = own ? W.reach[pair] : (of === "low" ? [26, W.flatMesh ? 42 : 80] : [72, 260])[pair], tall = of === "low" ? 1.6 : 9, ppm = lines / far, n = Math.max(1, Math.min(14, Math.floor(t.width / ppm / tall / 0.95))), T = new Float32Array(n * 6);
          for (let i = 0; i < n; i++) {
            const q = ((i + 0.5) / n - 0.5) * (t.width / ppm), x = at.x + way.x * far - way.z * q, z = at.z + way.z * far + way.x * q;
            T.set([x + W.ox, at.y - Math.min(t.height / ppm / 2, tall * 0.6) , W.oz - z, tall, kinds[i % kinds.length], Math.floor(i / kinds.length)], i * 6);
          }
          const so = W.sorted(T);
          for (let i = 0; i < n; i++) (so.told[i * 9] = tall), (so.told[i * 9 + 4] = 1);
          W.plant(so);
          W.group.visible = false; const bare = pic(); W.group.visible = true;
          const steps = [], strip = document.createElement("canvas"), most = 1.75, least = pair ? 0.5 : 0.2; let was, worst = [0, 0]; W.roomy(had[5] / most); pic(); // (the last strokes follow what was there a frame ago)
          strip.width = t.width; strip.height = t.height * 5; const sg = strip.getContext("2d"), N = Math.round(Math.log(most / least) / 0.04);
          for (let k = 0; k <= N; k++) {
            const x = round ? 1.3 : most * Math.exp(-0.04 * k); // (how far off we are, against where the versions change)
            if (round) for (let i = 0; i < n; i++) (so.told[i * 9 + 1] = Math.cos(k * 0.0175)), (so.told[i * 9 + 2] = Math.sin(k * 0.0175));
            W.roomy(1 / x);
            if (still) for (const q of W.kinds.values()) for (const m of q.meshes) if (m) m.change.y = 0;
            if (round && !k) pic(); // (its own versions' strokes, not those of the distance before: that was the first degree's 10%)
            const now = pic();
            if (k % Math.ceil((N + 1) / 5) === 0) sg.drawImage(c, 0, Math.round(k / Math.ceil((N + 1) / 5)) * t.height);
            if (was) { let d = 0, on = 0; for (let j = 0; j < now.length; j += 4) for (let e = 0; e < 3; e++) (d += Math.abs(now[j + e] - was[j + e])), (on += Math.abs(now[j + e] - bare[j + e])); steps.push([round ? k : x, (100 * d) / on]); }
            was = now;
          }
          out.push({ pair, far, n, steps, strip: strip.toDataURL("image/png") });
        }
        W.roomy(had[5]); W.setFine(had[4]); W.plant({ trees: had[0], tiles: had[1], told: had[2] }); cam.fov = had[3]; cam.updateProjectionMatrix();
        for (const o of [land.mesh, land.water, grass.group, O.group]) o.visible = true;
        return { out, kinds };
      }, [of, args.includes("--still"), args.includes("--own"), opt("pair", "0,1").split(",").map(Number), way ? Number(way) : undefined, args.includes("--round")]);
      for (const o of r.out) {
        const v = o.steps.map((x) => x[1]), top = Math.max(...v), at = o.steps[v.indexOf(top)][0];
        tell(top < Number(opt("most", 9)), `${of}${way && (Number(way) ? ", far ones as pictures" : ", far ones as shapes")}, version ${o.pair} to ${o.pair + 1} at ${o.far.toFixed(0)} m (${o.n} of kinds ${r.kinds.slice(0, o.n)}): ${args.includes("--round") ? "a degree further round it" : "a step"} changes at most ${top.toFixed(1)}% of what is seen (at ${at.toFixed(2)}${args.includes("--round") ? " degrees" : " of the way"}), ${(v.reduce((a, b) => a + b, 0) / v.length).toFixed(1)}% on the whole; ${o.steps.filter((_, i) => i % 5 === 0).map((x) => `${x[0].toFixed(2)}: ${x[1].toFixed(1)}`).join(", ")}`);
        writeFileSync(`${opt("out", "/tmp/versions")}-${of}${way}-${o.pair}.png`, Buffer.from(o.strip.split(",")[1], "base64"));
      }
    }
    console.log(since());
  }
  if (what.includes("storm")) {
    const png = await page.evaluate(async (at) => {
      const P = painted, c = document.getElementById("view"), s = document.createElement("canvas"), g = s.getContext("2d");
      s.width = 3 * c.width; s.height = at.length * c.height;
      for (let i = 0; i < at.length; i++) {
        const b = await P.stand(at[i] * 1000), yaw = P.eye.yaw;
        P.set({ weather: "storm", time: 20 });
        for (let k = 0; k < 3; k++) { P.eye.yaw = yaw + (k - 1) * 0.5; for (let q = 0; q < 4; q++) P.draw(1 / 30); g.drawImage(c, k * c.width, i * c.height); }
        g.font = `${Math.round(c.height / 18)}px sans-serif`; g.fillStyle = "#fff"; g.fillText(`${at[i]} km ${b.biome}`, 8, i * c.height + c.height / 16);
      }
      return s.toDataURL("image/jpeg", 0.9);
    }, opt("at", "2,20,28").split(",").map(Number));
    writeFileSync(opt("out", "storm.jpg"), Buffer.from(png.split(",")[1], "base64"));
    console.log("storm", since());
  }
  if (what.includes("dull")) {
    // how much of the walk has something going on in the picture: a living thing at least --least=0.03 of its height tall, and not behind a hill; something built; a stretch with neither is dull
    // (--at=1.2: from there; --out=X: a picture, X-1.png and on, each time a great thing of the dunes or the ice first stands large in view, as a walker would see it)
    const r = await page.evaluate(async ([pace, km, least, at, shots]) => {
      if (at >= 0) await painted.stand(at * 1000);
      const met = new Set(), P = painted, rest = () => new Promise((f) => setTimeout(f, 0)), o = { great: 0, shots: [], n: 0, alive: 0, built: 0, dull: 0, long: 0, longAt: 0, kinds: {}, lands: {} }, tall = { elephant: 3.2, giraffe: 5, camel: 2.2, bison: 1.9, bear: 1.4, caribou: 1.6, stag: 1.9, hind: 1.4, zebra: 1.5, wildebeest: 1.5, fox: 0.6, hare: 0.5, boar: 0.9, piglet: 0.4, wolf: 0.9, ibex: 1.2, heron: 1.2, flamingo: 1.4, sheep: 0.9, goat: 0.9, hen: 0.4 }, H = 2 * Math.tan(Math.PI / 8), W = Math.atan((H / 2) * (16 / 9));
      P.walk(true, pace);
      let w = P.where(), last = w.along, dull = 0, from = 0, time = P.walker().now;
      const end = w.along + km * 1000;
      while (w.along < end) {
        // (nothing is drawn: the clock and the camera, which go on with each frame, are moved by hand)
        P.set({ time: (time += 1 / 15) });
        P.step(1 / 15);
        while (P.busy()) { P.step(0); await rest(); }
        P.pose(1 / 15);
        w = P.where();
        if (w.along - last < 10) continue;
        const step = w.along - last; last = w.along; o.n++;
        if (o.n % 8 === 0) await rest();
        const G = P.parts.grids, y = P.parts.cam.position.y, seen = (x, z, h, need) => {
          const dx = x - w.x, dz = z - w.z, d = Math.hypot(dx, dz), a = Math.atan2(Math.sin(Math.atan2(dx, dz) - w.yaw), Math.cos(Math.atan2(dx, dz) - w.yaw));
          if (d < 3 || Math.abs(a) > W || h / (d * H) < need) return false;
          const top = G.height(x, z) + h * 0.8;
          for (let i = 1; i < 14; i++) if (G.height(w.x + (dx * i) / 14, w.z + (dz * i) / 14) > y + ((top - y) * i) / 14) return false;
          return true;
        };
        let alive = false, built = false;
        const t = P.walker().now;
        for (const h of P.herds.all) { if (h.until !== undefined) continue; for (const an of h.herd.animals) { const p = an.at(t), k = h.kind.replace(/[-\d].*$/, ""); if (seen(p.x, p.z, (tall[k] ?? 1.75) * 1.3, least)) { alive = true; o.kinds[k] = (o.kinds[k] ?? 0) + 1; break; } } }
        let great;
        for (const { site: s } of P.works.all) if (seen(s.x, s.z, s.floats ? 60 : s.kind === "wayside" ? 3 : 6, least)) { built = true; if (s.kind === "great") great = s; }
        if (great) { o.great++; if (shots && !met.has(great) && seen(great.x, great.z, 6, 0.09)) { met.add(great); for (let k = 0; k < 3; k++) P.draw(0); o.shots.push([w.day / 1000, document.getElementById("view").toDataURL()]); } }
        if (o.n % 25 === 0) (o.said ??= []).push(`${(w.day / 1000).toFixed(1)} km ${P.herds.all.map((q) => `${q.herd.animals.length} ${q.kind}@${Math.round(Math.hypot(q.herd.home.x - w.x, q.herd.home.z - w.z))}`).join(", ")} | ${P.works.all.map((q) => `${q.site.kind}@${Math.round(Math.hypot(q.site.x - w.x, q.site.z - w.z))}`).join(", ")} | ${document.getElementById("loading").textContent}`);
        if (alive) o.alive++; if (built) o.built++;
        const name = document.getElementById("place").textContent.split(",")[0]; (o.lands[name] ??= [0, 0])[0]++; if (alive || built) o.lands[name][1]++;
        if (alive || built) dull = 0; else { if (!dull) from = w.day; dull += step; o.dull++; if (dull > o.long) (o.long = dull), (o.longAt = from); }
      }
      return o;
    }, [Number(opt("pace", 6)), Number(opt("km", 8)), Number(opt("least", 0.03)), Number(opt("at", -1)), !!opt("out", "")]);
    r.shots.forEach(([km, png], i) => { writeFileSync(`${opt("out")}-${i + 1}.png`, Buffer.from(png.split(",")[1], "base64")); console.log(`     ${opt("out")}-${i + 1}.png: ${km.toFixed(2)} km`); });
    const p = (k) => `${((100 * k) / r.n).toFixed(0)}%`;
    console.log(`${opt("km", 8)} km: something alive in the picture ${p(r.alive)} of the time, something built ${p(r.built)} (a great thing ${p(r.great)}), neither ${p(r.dull)}; the longest without either ${Math.round(r.long)} m, ${(r.long / 1.35 / 60).toFixed(0)} minutes at 1x (from ${(r.longAt / 1000).toFixed(1)} km)`);
    if (args.includes("--say")) for (const t of r.said ?? []) console.log("     " + t);
    console.log(`     what lives: ${Object.entries(r.kinds).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${p(n)}`).join(", ")}`);
    console.log(`     by country: ${Object.entries(r.lands).map(([k, [n, m]]) => `${k} ${((100 * m) / n).toFixed(0)}% of ${(n / 100).toFixed(1)} km`).join(", ")}; ${since()}`);
  }
  if (what.includes("book")) {
    const at0 = opt("at", "").split(",").filter(Boolean).map(Number), n = at0.length || Number(opt("n", 24)), cols = Number(opt("cols", 4)), png = await page.evaluate(async ([n, cols, weather, at0]) => {
      const P = painted, c = document.getElementById("view"), w = Math.round(c.width / 1), h = Math.round(c.height / 1), s = document.createElement("canvas"), g = s.getContext("2d"), long = P.long(), rest = () => new Promise((f) => setTimeout(f, 4));
      s.width = cols * w; s.height = Math.ceil(n / cols) * h;
      const skies = weather.split(",");
      if (weather) P.set({ weather: skies[0] });
      for (let i = 0; i < n; i++) {
        if (skies.length > 1) P.set({ weather: skies[i % skies.length] });
        const at = at0.length ? at0[i] * 1000 : Math.min(long - 50, (long * (i + 0.3)) / n), t0 = performance.now(), b = await P.stand(at), t1 = performance.now();
        let waits = 0;
        for (; P.busy() && waits < 4000; waits++) P.step(0), await rest();
        const t2 = performance.now();
        // (animals, people and houses come as the page runs)
        for (let k = 0; k < 160; k++) { P.step(1 / 30); if (k % 4 === 0 || P.busy()) await rest(); }
        P.set({ time: 20 + i });
        const t3 = performance.now();
        for (let k = 0; k < 4; k++) P.draw(1 / 30);
        const st = P.stats();
        (window.took ??= []).push(`${(at / 1000).toFixed(1)} ${b.biome}: stood after ${((t1 - t0) / 1000).toFixed(1)} s, land ${((t2 - t1) / 1000).toFixed(1)} (${waits} waits), 160 steps ${((t3 - t2) / 1000).toFixed(1)}, 4 frames ${((performance.now() - t3) / 1000).toFixed(1)}; ${(st.tris / 1e6).toFixed(2)} M triangles, trees ${st.trees}, low ${st.low}; ${P.herds.all.map((q) => q.kind).join(" ")}; ${P.works.all.map((q) => q.site.kind).join(" ")}`);
        const x = (i % cols) * w, y = Math.floor(i / cols) * h;
        g.drawImage(c, x, y, w, h);
        g.font = `${Math.round(h / 15)}px sans-serif`; g.fillStyle = "rgba(0,0,0,0.55)";
        const t = `${(at / 1000).toFixed(1)} km  ${b.biome}`; g.fillRect(x, y, g.measureText(t).width + 14, h / 11); g.fillStyle = "#fff"; g.fillText(t, x + 7, y + h / 14);
      }
      return s.toDataURL("image/jpeg", 0.88);
    }, [n, cols, opt("weather", ""), at0]);
    writeFileSync(opt("out", "book.jpg"), Buffer.from(png.split(",")[1], "base64"));
    for (const t of await page.evaluate(() => window.took)) console.log(t);
    console.log("book", since());
  }
  if (what.includes("show")) {
    // the test page's "Show me": each of --of=Elephants,Bridge,... (or all), on one sheet
    const r = await page.evaluate(async ([of, cols, w, h]) => {
      const P = painted, c = document.getElementById("view"), names = of.length ? of : P.sights(), s = document.createElement("canvas"), g = s.getContext("2d"), said = [], rest = () => new Promise((f) => setTimeout(f, 2));
      s.width = cols * w; s.height = Math.ceil(names.length / cols) * h;
      for (let i = 0; i < names.length; i++) {
        const t0 = performance.now();
        let done; P.show(names[i]).then((t) => (done = t ?? ""), (e) => (done = `BAD ${e.message}`));
        while (done === undefined) P.step(0), await rest();
        const took = performance.now() - t0;
        for (let k = 0; k < 40; k++) { P.step(1 / 30); if (k % 4 === 0 || P.busy()) await rest(); }
        // (who lives there may take some seconds more to be made)
        const lives = () => P.works.all.some((q) => q.site.folk.length) && !P.herds.all.some((q) => q.kind.startsWith("folk"));
        for (let k = 0; k < 600 && lives(); k++) { P.step(1 / 30); await new Promise((f) => setTimeout(f, 20)); }
        P.set({ time: P.walker().now + 6 }); P.step(1 / 30);
        for (let k = 0; k < 4; k++) P.draw(1 / 30);
        const x = (i % cols) * w, y = Math.floor(i / cols) * h, t = `${names[i]}: ${done}`;
        g.drawImage(c, x, y, w, h);
        g.font = `${Math.round(h / 20)}px sans-serif`; g.fillStyle = "rgba(0,0,0,0.55)"; g.fillRect(x, y, g.measureText(t).width + 14, h / 14); g.fillStyle = "#fff"; g.fillText(t, x + 7, y + h / 19);
        said.push(`${t} (${(took / 1000).toFixed(1)} s; herds ${P.herds.all.map((q) => `${q.herd.animals.length} ${q.kind}`).join(", ")}; built ${P.works.all.map((q) => q.site.kind).join(", ")})`);
      }
      return { said, png: s.toDataURL("image/jpeg", 0.9) };
    }, [opt("of", "").split(",").filter(Boolean), Number(opt("cols", 4)), Number(opt("w", 480)), Number(opt("h", 270))]);
    for (const t of r.said) tell(!/BAD/.test(t), t);
    writeFileSync(opt("out", "show.jpg"), Buffer.from(r.png.split(",")[1], "base64"));
    console.log("show", since());
  }
  if (what.includes("streams")) {
    // walk on from each --at=km until the way comes to a stream: 45 m and 14 m before it, on the bridge, and 12 m past it
    const r = await page.evaluate(async ([at, weather]) => {
      const P = painted, c = document.getElementById("view"), s = document.createElement("canvas"), g = s.getContext("2d"), said = [], rest = () => new Promise((f) => setTimeout(f, 2)), before = [45, 14, 0, -12];
      s.width = before.length * c.width; s.height = at.length * c.height;
      if (weather) P.set({ weather });
      for (let i = 0; i < at.length; i++) {
        await P.stand(at[i] * 1000);
        P.walk(true, 6);
        const find = () => P.works.all.find((w) => w.site.kind === "bridge" && w.s > P.where().along + 5), wade = () => { const W = P.walker(), [x, z] = W.at(W.along); return P.works.wet(x, z) && !P.works.all.some((w) => w.site.kind === "bridge" && Math.abs(w.s - W.along) < 40); }, to = P.where().along + 1500;
        let b;
        while (!(b = find()) && P.where().along < to && !wade()) { for (let k = 0; k < 20; k++) P.step(1 / 30), P.pose(1 / 30); while (P.busy()) P.step(0), await rest(); await rest(); }
        if (!b && !wade()) { said.push(`ok   from ${at[i]} km: no stream in 1.5 km (at ${(P.where().day / 1000).toFixed(2)})`); continue; }
        if (!b) { const W = P.walker(), on = (d) => P.works.wet(...W.at(W.along + d)); let u = 0, v = 0; while (on(u) && u > -99) u--; while (on(v) && v < 99) v++; said.push(`BAD  from ${at[i]} km: in the water at ${(P.where().day / 1000).toFixed(2)} km without a bridge, ${v - u - 1} m of it; bridges ${P.works.all.map((w) => `${w.site.kind} ${Math.round(w.s - W.along)}`).join(", ")}`); b = { s: W.along }; for (let q = 0; q < 4; q++) P.draw(1 / 30); g.drawImage(c, 0, i * c.height); continue; }
        for (let k = 0; k < before.length; k++) {
          while (P.where().along < b.s - before[k]) { P.step(1 / 60), P.pose(1 / 60); while (P.busy()) P.step(0), await rest(); }
          // (stepping alone does not move the clock, and what comes in from far off comes by the clock)
          P.set({ time: P.walker().now + 6 }); P.step(1 / 60);
          for (let q = 0; q < 4; q++) P.draw(1 / 30);
          g.drawImage(c, k * c.width, i * c.height);
          const W = P.where(), t = `${(W.day / 1000).toFixed(2)} km, ${before[k]} m before it, ${Math.round(((Math.atan2(b.site.x - W.x, b.site.z - W.z) - P.eye.yaw) * 57.3 + 540) % 360 - 180)} degrees off; eye ${W.up.toFixed(1)} m up`;
          g.font = `${Math.round(c.height / 20)}px sans-serif`; g.fillStyle = "rgba(0,0,0,0.55)"; g.fillRect(k * c.width, i * c.height, g.measureText(t).width + 14, c.height / 14); g.fillStyle = "#fff"; g.fillText(t, k * c.width + 7, i * c.height + c.height / 19);
        }
        said.push(`ok   from ${at[i]} km: a stream at ${(P.where().day / 1000 - 0.012).toFixed(2)} km, ${(b.site.near.idx.length / 3000).toFixed(1)}k triangles of bridge`);
      }
      return { said, png: s.toDataURL("image/jpeg", 0.9) };
    }, [opt("at", "8").split(",").map(Number), opt("weather", "")]);
    for (const t of r.said) console.log("  ", t);
    writeFileSync(opt("out", "streams.jpg"), Buffer.from(r.png.split(",")[1], "base64"));
    console.log("streams", since());
  }
  if (what.includes("sites")) {
    const r = await page.evaluate(async ([at, kinds, weather, off, face]) => {
      const P = painted, c = document.getElementById("view"), s = document.createElement("canvas"), g = s.getContext("2d"), said = [];
      s.width = kinds.length * c.width; s.height = at.length * c.height;
      P.herds.on = false;
      for (let i = 0; i < at.length; i++) {
        const b = await P.stand(at[i] * 1000);
        for (let k = 0; k < kinds.length; k++) {
          P.works.clear(); if (weather) P.set({ weather });
          const W = P.where(), a = P.eye.yaw, fx = Math.sin(a), fz = Math.cos(a), line = Array.from({ length: 31 }, (_, j) => [W.x + fx * off - fz * (j - 15) * 6, W.z + fz * off + fx * (j - 15) * 6]);
          let w; for (let seed = 1; seed < 12 && !w; seed++) { let got; P.works.add(line, 0, seed * 131 + i * 17 + k, P.walker().now, false, P.origin(), kinds[k]).then((v) => (got = [v])); while (!got) P.step(0), await new Promise((f) => setTimeout(f, 4)); w = got[0]; } // (it goes on to the card as the page runs)
          if (kinds[k] === "skystone") P.eye.pitch = 0.16; else P.eye.pitch = -0.05;
          const e0 = { x: P.eye.x, z: P.eye.z, yaw: P.eye.yaw };
          if (face && w) {
            // go up to it: before its sails or its wheel, or between it and the way
            const o = P.origin(), t = w.turns.length ? w.site.turns[0] : undefined, tx = w.site.x + (t ? t.at[0] : 0), tz = w.site.z - (t ? t.at[2] : 0), away = t ? Math.atan2(t.axis[0], -t.axis[2]) + 0.5 : Math.atan2(W.x - tx, W.z - tz);
            P.eye.x = tx + Math.sin(away) * face - o.x; P.eye.z = tz + Math.cos(away) * face - o.z; P.eye.yaw = away + Math.PI;
          }
          for (let q = 0; q < 4; q++) P.works.step({ ...P.walker(), long: 0 }, P.origin()), P.draw(1 / 30);
          g.drawImage(c, k * c.width, i * c.height);
          Object.assign(P.eye, e0);
          const t = `${at[i]} km ${b.biome}: ${w ? `${w.site.kind}, ${(w.site.near.idx.length / 3000).toFixed(0)}k and ${(w.site.far.idx.length / 3000).toFixed(0)}k triangles${w.turns.length ? ", a mill" : ""}` : `no room for a ${kinds[k]}`}`;
          said.push(t); g.font = `${Math.round(c.height / 20)}px sans-serif`; g.fillStyle = "rgba(0,0,0,0.55)"; g.fillRect(k * c.width, i * c.height, g.measureText(t).width + 14, c.height / 14); g.fillStyle = "#fff"; g.fillText(t, k * c.width + 7, i * c.height + c.height / 19);
        }
      }
      return { said, png: s.toDataURL("image/jpeg", 0.9) };
    }, [opt("at", "2,20,24,28,36").split(",").map(Number), opt("kinds", "hamlet,wayside,lone").split(","), opt("weather", ""), Number(opt("off", 62)), Number(opt("face", 0))]);
    for (const t of r.said) console.log("  ", t);
    writeFileSync(opt("out", "sites.jpg"), Buffer.from(r.png.split(",")[1], "base64"));
    console.log("sites", since());
  }
  if (what.includes("herds")) {
    const r = await page.evaluate(async ([at, weather, walkOn]) => {
      const P = painted, c = document.getElementById("view"), s = document.createElement("canvas"), g = s.getContext("2d"), rest = () => new Promise((f) => setTimeout(f, 4)), said = [], n = 3;
      s.width = n * c.width; s.height = at.length * c.height;
      P.set({ weather });
      const on = async (secs, draw) => { for (let k = 0; k < secs * 30; k++) P.step(1 / 30), P.draw(1 / 30); };
      for (let i = 0; i < at.length; i++) {
        const b = await P.stand(at[i] * 1000), y = i * c.height, put = (k, t) => { g.drawImage(c, k * c.width, y); g.font = `${Math.round(c.height / 16)}px sans-serif`; g.fillStyle = "rgba(0,0,0,0.55)"; g.fillRect(k * c.width, y, g.measureText(t).width + 14, c.height / 12); g.fillStyle = "#fff"; g.fillText(t, k * c.width + 7, y + c.height / 16); };
        for (let k = 0; k < 3000 && !P.herds.all.length; k++) { P.step(1 / 30); if (k % 10 === 0) await rest(); if (k > 60 && !P.busy()) break; }
        await on(2, true);
        const H = P.herds.all, W = P.where();
        put(0, `${at[i]} km ${b.biome}: ${H.map((h) => `${h.herd.animals.length} ${h.kind} ${Math.hypot(h.herd.home.x - W.x, h.herd.home.z - W.z).toFixed(0)} m`).join(", ") || "none"}`);
        said.push(`${at[i]} ${b.biome}: ${H.map((h) => `${h.herd.animals.length} ${h.kind}`).join(", ") || "none"}`);
        if (H[0]) { P.herds.off(H[0], P.walker(), true); }
        await on(3.2, true); put(1, "called away, 3 s on");
        P.walk(true, 6); for (let k = 0; k < 1500 && !P.herds.all.some((h) => h.site >= 0 && h.s - P.where().along < 55) && P.where().along < 420; k++) { P.step(1 / 30); if (k % 10 === 0) P.draw(1 / 3); if (k % 30 === 0) await rest(); }
        P.walk(true, 1); await on(1, true); put(2, `walked ${P.where().along.toFixed(0)} m: ${P.herds.all.map((h) => `${h.herd.animals.length} ${h.kind} ${(h.s - P.where().along).toFixed(0)} m on`).join(", ") || "none"}`);
        P.walk(false);
      }
      const t0 = performance.now(); let k = 0; const w = P.walker(); for (; k < 300; k++) P.herds.step({ ...w, now: w.now + k / 30 }, 1 / 30), P.herds.tell(w.now + k / 30);
      return { said, ms: (performance.now() - t0) / k, png: s.toDataURL("image/jpeg", 0.9) };
    }, [opt("at", "23.7,34,95.8,137,147.3,157.5,178.1,198.7").split(",").map(Number), opt("weather", "noon")]);
    for (const t of r.said) console.log("  ", t);
    console.log(`the last herds took ${r.ms.toFixed(2)} ms of the processor a frame`, since());
    writeFileSync(opt("out", "herds.jpg"), Buffer.from(r.png.split(",")[1], "base64"));
  }
  if (what.includes("skies")) {
    // in the middle of every country (--half=0 or 1: of every other one, to run two at once), twenty minutes of walking for the birds alone: which come, how often, and that no way of theirs lies over a country where they do not live (seconds, not hours: nothing is drawn)
    const r = await page.evaluate(async ([half]) => {
      const P = painted, L = P.life, seen = new Set(), out = [], cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3);
      const all = P.countries().sort((a, b) => b.to - b.from - (a.to - a.from)).filter((p) => !seen.has(p.name) && seen.add(p.name)).filter((_, i) => half < 0 || i % 2 === half);
      for (const p of all) {
        await P.stand((p.from + p.to) / 2);
        const h = P.about(), at = P.walker(), n0 = h.now, came = {}, wrong = []; let sent = 0, border = 0, short = [], nearest = 1e9;
        L.clear(n0); L.sent.length = 0;
        for (let t = 0; t < 1200; t += 0.5) {
          const s = (1.4 * t) % 280, [x, z] = at.at(at.along + s), [ax, az] = at.at(at.along + s + 4), way = Math.atan2(ax - x, az - z), b = P.parts.grids.kind(x, z);
          L.step({ ...h, now: n0 + t, x, z, way, yaw: way, going: 1.4, biome: b === 255 ? h.biome : b, on: (d) => at.at(at.along + s + d) });
          // (where they feed the grass is short: it may go short, or grow again, only where nobody sees it do so: beyond the last of the blades. The walk here jumps back every 280 m: then nothing is asked)
          if (s >= 0.7) for (const q of [...L.grazed.filter((q) => !short.includes(q)), ...short.filter((q) => !L.grazed.includes(q))]) { const d = Math.hypot(q[0] - x, q[1] - z); if ((q[0] - x) * Math.sin(way) + (q[1] - z) * Math.cos(way) > 0) { nearest = Math.min(nearest, d); if (d < 235) wrong.push(`grass that changes ${d.toFixed(0)} m before us`); } }
          short = L.grazed;
          while (sent < L.sent.length) {
            const q = L.sent[sent++], f = q.habit === "feed" ? L.ground : L.flocks.find((k) => k.mesh.visible && k.u.fly.value.y === q.at), w = f.u.way.value; came[`${q.bird} (${q.habit})`] = [...(came[`${q.bird} (${q.habit})`] ?? []), q.n];
            for (let i = 1; i < 6; i++) for (let k = 0; k <= 8; k++) {
              const g = (c) => (q.habit === "circle" ? w[1][c] + (w[i < 3 ? 2 : 3][c] - w[1][c]) * (k / 8) : cr(w[i - 1][c], w[i][c], w[i + 1][c], w[i + 2][c], k / 8)), over = P.parts.grids.kind(g("x") + h.origin.x, h.origin.z - g("z"));
              const y = g("y") - P.parts.grids.height(g("x") + h.origin.x, h.origin.z - g("z"));
              if (y < (q.habit === "feed" && i === 5 ? -1 : 1)) wrong.push(`${q.bird} ${y.toFixed(1)} m over the land`);
              if (over !== 255 && !Object.values(L.lives(over)).some((o) => o[0] === q.bird)) border++;
            }
          }
        }
        out.push({ name: p.name, came: Object.entries(came).map(([k, v]) => `${v.length} times ${Math.min(...v)} to ${Math.max(...v)} ${k}`), wrong, border, nearest });
        L.clear(P.about().now);
      }
      return out;
    }, [Number(opt("half", -1))]);
    for (const o of r) tell(!o.wrong.length && !o.border, `${o.name}: ${o.came.join(", ") || "no birds"}${o.nearest < 1e9 ? `; grass goes short ${o.nearest.toFixed(0)} m off at the nearest` : ""}${o.border ? `; ${o.border} points over a country where they do not live` : ""}${o.wrong.length ? `; ${o.wrong.length} wrong: ${o.wrong[0]}` : ""}`);
    console.log(since());
  }
  if (what.includes("birds")) {
    // each habit sent once, from where we stand; drawn at three moments of it; and that none of them goes through the land
    for (const km of opt("at", "").split(",")) {
    const r = await page.evaluate(async ([only, km]) => {
      const P = painted, c = document.getElementById("view"), out = [];
      if (km) await P.stand(Number(km) * 1000);
      const grid = P.parts.grids, o = P.origin();
      for (const [habit, bird] of [["stream"], ["skein"], ["circle"], ["feed", "lapwing"], ["stream", "parakeet"], ["skein", "egret"]].filter((h) => !only || only.split(",").includes(h[1] ?? h[0]))) {
        P.life.clear(P.about().now);
        P.life.come(habit, P.about(), bird);
        const f = habit === "feed" ? (P.life.ground.state === "away" ? undefined : P.life.ground) : P.life.flocks.find((q) => q.mesh.visible), s = P.life.sent[P.life.sent.length - 1];
        if (!f) { out.push({ habit, none: true }); continue; }
        const w = f.u.way.value.map((v) => ({ x: v.x, y: v.y, z: v.z })), t0 = P.about().now, long = f.u.fly.value.z / f.u.fly.value.x;
        let low = 1e9;
        const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3);
        if (habit !== "circle") for (let i = 1; i < 6; i++) for (let k = 0; k < 20; k++) { const g = (q) => cr(w[i - 1][q], w[i][q], w[i + 1][q], w[i + 2][q], k / 20); if (habit !== "feed" || i < 5) low = Math.min(low, g("y") - grid.height(g("x") + o.x, o.z - g("z"))); }
        const shots = [];
        for (const u of habit === "circle" ? [0.06, 0.4, 0.42] : habit === "feed" ? [0.6, 0.95, 1.6] : [0.38, 0.5, 0.62]) {
          const to = t0 + u * (habit === "circle" ? 75 : long + (habit === "stream" ? 1 : 0));
          P.set({ time: to - 2 / 30 });
          for (let k = 0; k < 2; k++) P.draw(1 / 30);
          shots.push(c.toDataURL());
        }
        out.push({ habit, bird: s.bird, n: s.n, low, long, shots });
      }
      return out;
    }, [opt("habit", ""), km]);
    for (const [i, o] of r.entries()) {
      if (o.none) { tell(true, `${km ? `${km} km, ` : ""}${o.habit}: none here`); continue; }
      o.shots.forEach((u, k) => writeFileSync(`${opt("out", "birds")}${km ? `-${km}km` : ""}-${i}-${k}.png`, Buffer.from(u.split(",")[1], "base64")));
      tell(o.low > 1.2, `${km ? `${km} km, ` : ""}${o.habit}: ${o.n} of ${o.bird}, ${o.long.toFixed(0)} s, never lower than ${o.low > 1e8 ? "-" : o.low.toFixed(1)} m over the land`);
    }
    }
    console.log(since());
  }
  if (what.includes("find")) {
    // go and stand before the nearest of some kinds of low thing (--kinds=320-347: flowers; 300 reed, 301 sedge, 302 cushion, 303 log, 304 stump, 305 driftwood, 306 cobbles; 100s bushes, 200s rocks)
    const r = await page.evaluate(async ([ranges, back]) => {
      const P = painted, c = document.getElementById("view"), W = P.low(), T = W.T, o = P.origin(), g = P.parts.grids, out = [];
      for (const [k0, k1] of ranges) {
        let best = -1, bd = 1e9, n = 0; const x0 = P.eye.x + o.x, z0 = P.eye.z + o.z;
        for (let i = 0; i < T.length; i += 6) if (T[i + 4] >= k0 && T[i + 4] <= k1) { n++; const d = Math.hypot(T[i] - x0, T[i + 2] - z0); if (d < bd) (bd = d), (best = i); }
        if (best < 0) { out.push({ k0, k1, n }); continue; }
        // from the side the sun is on
        const s = P.parts.light.dir, a = Math.atan2(s.x, -s.z) + 0.5, was = { ...P.eye };
        P.eye.x = T[best] + Math.sin(a) * back - o.x; P.eye.z = T[best + 2] + Math.cos(a) * back - o.z; P.eye.yaw = a + Math.PI; P.eye.pitch = -0.2; P.eye.up = 3.2;
        P.settle(); for (let i = 0; i < 4; i++) P.draw(1 / 30);
        out.push({ k0, k1, n, kind: T[best + 4], d: bd, png: c.toDataURL() });
        Object.assign(P.eye, was);
      }
      return out;
    }, [opt("kinds", "320-347").split(",").map((k) => { const [a, b] = k.split("-").map(Number); return [a, b ?? a]; }), Number(opt("back", 11))]);
    for (const o of r) { if (o.png) writeFileSync(`${opt("out", "find")}-${o.k0}.png`, Buffer.from(o.png.split(",")[1], "base64")); console.log(`${o.k0}-${o.k1}: ${o.n} on this land${o.png ? `, the nearest (${o.kind}) ${o.d.toFixed(0)} m off` : ""}`); }
    console.log(since());
  }
  if (what.includes("light")) {
    await whole("light");
    // standing still while the day goes by, four times as fast as at the fastest pace: no frame may change the picture much more than the others do
    const r = await page.evaluate(async ([from, to, n]) => {
      const P = painted, c = document.getElementById("view"), t = document.createElement("canvas"), all = [];
      t.width = 120; t.height = 68;
      const g = t.getContext("2d", { willReadFrequently: true }), shot = () => { g.drawImage(c, 0, 0, 120, 68); return g.getImageData(0, 0, 120, 68).data.slice(); };
      P.wood().group.visible = P.low().group.visible = P.parts.grass.group.visible = false;
      P.say(from);
      P.set({});
      for (let k = 0; k < 40; k++) P.step(1 / 30);
      for (let k = 0; k < 6; k++) P.draw(0);
      let a = shot(), sun = P.parts.light.dir.clone();
      for (let i = 1; i <= n; i++) {
        P.say(from + ((to - from) * i) / n);
        P.step(1 / 30); P.draw(0);
        const b = shot(); let s = 0; const d = [];
        for (let y = 0; y < 68; y += 4) for (let x = 0; x < 120; x += 4) { let v = 0; for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) { const q = ((y + j) * 120 + x + k) * 4; v += b[q] + b[q + 1] + b[q + 2] - a[q] - a[q + 1] - a[q + 2]; } v = Math.abs(v) / 48; d.push(v); s += v; }
        all.push({ mean: s / d.length, most: Math.max(...d), sun: (P.parts.light.dir.angleTo(sun) * 180) / Math.PI });
        a = b; sun = P.parts.light.dir.clone();
      }
      return { all, was: P.moment() };
    }, [Number(opt("from", 20000)), Number(opt("to", 20000 + 320)), Number(opt("n", 64))]);
    const m = r.all.map((f) => f.mean).sort((x, y) => x - y), mid = m[m.length >> 1], most = Math.max(...r.all.map((f) => f.most));
    tell(most < 5, `${opt("from", 20000)} to ${opt("to", 20320)} m, ${r.was.look} (storm ${r.was.storm.toFixed(2)}): a frame changes the picture by ${mid.toFixed(2)} of 255 on the whole, at most ${m[m.length - 1].toFixed(2)}, any patch at most ${most.toFixed(1)}; the sun by at most ${Math.max(...r.all.map((f) => f.sun)).toFixed(2)} degrees`);
    console.log(since());
  }
  if (what.includes("land")) {
    await whole("land");
    const r = await page.evaluate(async ([every, n]) => {
      const P = painted, L = P.parts.land.tell, c = document.getElementById("view"), rest = () => new Promise((f) => setTimeout(f, 4)), out = [], t = document.createElement("canvas"), px = L.px;
      t.width = c.width; t.height = c.height;
      const g = t.getContext("2d", { willReadFrequently: true }), shot = () => { for (let k = 0; k < 3; k++) P.draw(0); g.drawImage(c, 0, 0); return g.getImageData(0, 0, t.width, t.height).data; };
      // (by arithmetic: how many of the patches drawn are further from the grids' own heights than they may be, in points as `aim` counts them?)
      const astray = () => {
        const G = P.parts.grids, cam = P.parts.cam, A = P.parts.land.mesh.geometry.getAttribute("patchAt").array, px = Math.min(t.height, 1080) / 2 / Math.tan((cam.fov * Math.PI) / 360), eye = [cam.position.x, -cam.position.z];
        let over = 0, most = 0, asked = 0;
        for (let i = 0; i < L.drawn; i++) {
          const [x, z, s] = A.subarray(i * 4, i * 4 + 3), sp = s / (L.squares ?? 32), dist = Math.max(1, Math.hypot(Math.max(x - eye[0], 0, eye[0] - x - s), Math.max(z - eye[1], 0, eye[1] - z - s)));
          for (const gi of [0, 1]) {
            const { spec: q, heights: H } = G.now[gi], k = Math.round(sp / q.cell), c0 = Math.round((x + G.origin.x - q.x0) / q.cell), r0 = Math.round((z + G.origin.z - q.z0) / q.cell), m = Math.round(s / q.cell);
            if (k < 2 || k > 8 || c0 < 0 || r0 < 0 || c0 + m > q.n || r0 + m > q.n) continue;
            let e = 0; asked++; const across = (L.squares ?? 32) < 32; // (wade.ts, `cell`)
            for (let r = r0; r < r0 + m; r += k) for (let c = c0; c < c0 + m; c += k) {
              if (r + k >= q.n || c + k >= q.n || (r % 128) + k >= 128) continue; // (`coarser` leaves out a band's last rows, too)
              const a = H[r * q.n + c], b = H[r * q.n + c + k], d = H[(r + k) * q.n + c], f = H[(r + k) * q.n + c + k], g2 = across ? Math.hypot(1, (b - a + f - d) / (2 * k * q.cell), (d - a + f - b) / (2 * k * q.cell)) : 1;
              for (let y = 0; y < k; y++) for (let u = 0; u < k; u++) e = Math.max(e, (1 / g2) * Math.abs(H[(r + y) * q.n + c + u] - ((a * (k - u) + b * u) * (k - y) + (d * (k - u) + f * u) * y) / (k * k)));
            }
            const off = (e * px) / dist / L.px; if (off > 1.001) over++; if (off > most) most = off;
          }
        }
        return { over, most, asked };
      };
      P.walk(true, 6);
      P.wood().group.visible = P.low().group.visible = P.parts.grass.group.visible = false;
      for (let i = 0; i < n; i++) {
        const to = P.where().along + every;
        while (P.where().along < to) { P.step(1 / 30); P.pose(1 / 30); while (P.busy()) { P.step(0); await rest(); } }
        const a = shot().slice(), o = { km: P.where().day / 1000, drawn: L.drawn, wanted: L.wanted, ...astray() };
        // five times as exact, against what is drawn; and how many patches a wall of 1080 lines or more asks for
        L.px = px / 5; const b = shot(); o.exact = L.wanted; L.px = (px * t.height) / 1080; P.draw(0); o.wall = L.wanted; L.px = px;
        const B = Math.round(t.width / 60), d = [];
        for (let y = 0; y + B <= t.height; y += B) for (let x = 0; x + B <= t.width; x += B) { let s = 0; for (let v = 0; v < B; v++) for (let u = 0; u < B; u++) { const k = ((y + v) * t.width + x + u) * 4; s += b[k] + b[k + 1] + b[k + 2] - a[k] - a[k + 1] - a[k + 2]; } d.push(Math.abs(s) / (3 * B * B)); }
        o.worst = Math.max(...d); o.shows = d.filter((v) => v > 8).length / d.length; out.push(o);
      }
      return { out, room: 2600 };
    }, [Number(opt("every", 400)), Number(opt("n", 4))]);
    for (const o of r.out) tell(o.wall <= r.room && o.shows < 0.01 && !o.over, `${o.km.toFixed(2)} km: ${o.drawn} patches of land drawn, a wall asks for ${o.wall} (room for ${r.room}); against land five times as exact (${o.exact}) ${(100 * o.shows).toFixed(1)}% of the picture differs by more than 8 of 255, the worst patch by ${o.worst.toFixed(0)}; by arithmetic ${o.over} of ${o.asked} are further out than they may be, the worst ${o.most.toFixed(2)} times as far`);
    console.log(since());
  }
  if (what.includes("ask")) {
    await whole("ask");
    // any question: --js=FILE, code as warm.mjs takes it; pictures it keeps go to --out=PREFIX-name.png
    await page.evaluate(HELP);
    const cdp = args.includes("--profile") && (await profiler(page)), o = await page.evaluate(ASK, QUESTION);
    if (cdp) await functions(cdp);
    for (const [n, b] of Object.entries(o.pictures)) writeFileSync(`${opt("out", "ask")}-${n}.png`, Buffer.from(b, "base64"));
    console.log(typeof o.said === "string" ? o.said : JSON.stringify(o.said), since());
  }
  if (what.includes("astray")) {
    await whole("astray");
    // is any shadow on the ground that nothing throws, or is one missing (astray.mjs)? --go="Red maple lakes;Red maple lakes;10.7km;+160" [--pace=30] [--up=30], or journeys at random: --draw=K [--n=4], and
    // with --part=I --of=N the I-th N-th of them. --s=3 seconds each, a look every --look=10 frames; --out=NAME.jpg: the worst ones, beside the same moment with all shadows afresh
    const n = Number(opt("n", 4)), part = Math.floor(Number(opt("part", 0))), of = Number(opt("of", 1)),
      list = opt("draw", "") ? journeys(Number(opt("draw")), n * of).slice(part * n, (part + 1) * n) : opt("go", "Red maple lakes;Red maple lakes;Rice terraces;+160").split(";").map((go) => ({ go, pace: Number(opt("pace", 30)), up: Number(opt("up", 30)), turn: 0 }));
    const r = await page.evaluate(ASTRAY, [list, { secs: Number(opt("s", 3)), every: Number(opt("look", 10)), least: Number(opt("least", 14)), by: Number(opt("by", 13)), wait: Number(opt("wait", 2)) }]);
    for (const l of r.said) tell(!l.bad, l.text);
    for (const w of r.why) console.log(`   ${w}`);
    if (r.png && opt("out", "")) writeFileSync(opt("out"), Buffer.from(r.png, "base64"));
    console.log(since());
  }
  if (what.includes("floor")) {
    // how much of the ground in the walker's own picture goes light or dark within a third of a second (floor.mjs)? --at=7.5,10.8,34.3 [--pace=30] [--up=30] [--out=X: X-0.jpg ..., the ground at six moments]
    const r = await page.evaluate(FLOOR, [opt("at", "7.5").split(",").map(Number), { pace: Number(opt("pace", 30)), up: Number(opt("up", 30)), png: !!opt("out", "") }]);
    for (const o of r.out) tell(...o);
    r.shots.forEach((b, i) => writeFileSync(`${opt("out")}-${i}.jpg`, Buffer.from(b, "base64")));
    console.log(since());
  }
  if (what.includes("still")) {
    await whole("still");
    // what changes in a picture held still while the walker goes on (still.mjs)? --at=10.8,11.9 [--pace=30] [--up=35] [--pitch=-0.62] [--n=16: looks, 15 a second] [--out=X: X-0.jpg ...]
    // --painted: after the brushes, four times a third of a second [--most=1.5: so much of the picture may change in each, %, by more than 45 of 765]
    const o = { pace: Number(opt("pace", 30)), up: Number(opt("up", 35)), n: Number(opt("n", 16)), png: !!opt("out", ""), most: Number(opt("most", 1.5)) },
      r = await page.evaluate(args.includes("--painted") ? PAINTED : STILL, [opt("at", args.includes("--painted") ? "11.9" : "10.8").split(",").map(Number), { ...o, pitch: Number(opt("pitch", args.includes("--painted") ? -0.45 : -0.62)) }]);
    for (const o of r.out) tell(...o);
    r.shots.forEach((b, i) => writeFileSync(`${opt("out")}-${i}.jpg`, Buffer.from(b, "base64")));
    console.log(since());
  }
  if (what.includes("plots")) {
    await whole("plots");
    // a village clears its plots just as new land has come in (forced, for it is a matter of some tenths of a second): does every tree drawn go on standing where one of its kind grows, and do the plots stay clear?
    // The wood's lists were told to the card again by the numbers of the old trees, looked up among the new: 490 of 3820 stood in the wrong place until all was chosen anew (2026-12-24)
    await page.evaluate(HELP);
    for (const r of await page.evaluate(async (at) => {
      const P = painted, out = []; await P.stand(at * 1000); P.quiet(true); for (let k = 0; k < 4; k++) P.step(1 / 30), P.draw(1 / 30);
      for (const [name, W] of [["trees", P.wood()], ["low things", P.low()]]) {
        const key = (x, z, id) => `${Math.round(x * 4)},${Math.round(z * 4)},${id}`, n = W.T.length / 6, T = new Float32Array(W.T.length), w = P.walker(), near = [];
        const strays = () => { const s = new Set(); for (let i = 0; i < n; i++) s.add(key(W.T[i * 6], W.T[i * 6 + 2], W.told[i * 9 + 8])); let bad = 0, all = 0; for (const [id, k] of W.kinds) for (const z of k.meshes) for (const m of z ? [z, z.cast] : []) if (m?.list.length && m.mesh.visible) { const a = m.g.getAttribute("stand").array; for (let o = 0; o < m.list.length; o++) { all++; const x = a[o * 4] + W.ox, y = W.oz - a[o * 4 + 2]; if (![0, -0.25, 0.25].some((d) => [0, -0.25, 0.25].some((e) => s.has(key(x + d, y + e, id))))) bad++; } } return [bad, all]; };
        const on = (c) => { let k = 0; for (const l of W.tiles.values()) for (const q of l) if (Math.abs(W.T[q * 6] - c[0]) < c[2] && Math.abs(W.T[q * 6 + 2] - c[1]) < c[2] && W.told[q * 9 + 3] < 1) k++; return k; };
        // (the same trees in another order, as another laying of the land may bring them; one plot is cleared while that is made ready, and one when it has just been planted)
        for (let i = 0; i < n; i++) T.set(W.T.subarray((n - 1 - i) * 6, (n - i) * 6), i * 6);
        const so = W.sorted(T), first = strays();
        for (let i = 0; i < n; i++) { const d = Math.hypot(T[i * 6] - w.x, T[i * 6 + 2] - w.z); if (d < 200) near.push([d, T[i * 6], T[i * 6 + 2]]); }
        near.sort((a, b) => a[0] - b[0]); const A = [near[2][1], near[2][2], 9], B = [near[12][1], near[12][2], 9];
        W.clearing([A], false); W.plant(so); const back = on(A); W.clearing([B], true); const then = strays();
        out.push([first[0] + then[0] + back === 0, `${name}, ${at} km: ${then[0]} of ${then[1]} stand where none of their kind grows (${first[0]} before), ${back} on a plot that was clear`]);
        for (let k = 0; k < 300 && (W.again || W.job); k++) P.step(1 / 30), P.draw(1 / 30);
      }
      return out;
    }, Number(opt("at", 10.76)))) tell(...r);
    console.log(since());
  }
  if (what.includes("onward")) {
    await whole("onward");
    // does anything come, go or change its shape at once (the owner, 2026-12-24: "We cannot tolerate any of this popping as this is supposed to be art, it needs to be seamless")? We go straight on,
    // and look all the while from where we began: nothing moves in that picture, so whatever changes in it from one frame to the next is a seam. The wind, the clouds and the beasts stand still
    await page.evaluate(HELP);
    const r = await page.evaluate(async ([at, pace, far, up, show, without, back, least]) => {
      const P = painted, L = P.parts.light, out = [], c = document.getElementById("view"), rest = (n = 0) => new Promise((f) => setTimeout(f, n)), W = 640, H = Math.round((W * c.height) / c.width), B = 8, X = Math.floor(W / B), Y = Math.floor(H / B),
        t = document.createElement("canvas"), g = t.getContext("2d", { willReadFrequently: true });
      t.width = W; t.height = H;
      const grab = () => (g.drawImage(c, 0, 0, W, H), g.getImageData(0, 0, W, H).data), full = () => { const q = document.createElement("canvas"); q.width = c.width; q.height = c.height; q.getContext("2d").drawImage(c, 0, 0); return q; };
      P.herds.on = false; P.herds.clear(); P.life.next = { stream: 1e9, skein: 1e9, circle: 1e9, feed: 1e9 };
      for (const km of at) {
        await go(km); P.herds.clear(); for (const m of P.life.meshes ?? P.life.flocks.map((f) => f.mesh)) m.visible = false; P.wood().leaves.mesh.visible = false; P.calm(true);
        if (without.includes("far")) L.noWood = true; if (without.includes("sharp")) L.sun.castShadow = false; for (const [n, o] of [["trees", P.wood().group], ["low", P.low().group], ["grass", P.parts.grass.group], ["built", P.works.group]]) o.visible = !without.includes(n);
        const yaw = P.eye.yaw, pitch = up > 5 ? -0.4 : 0, frame = (dt) => { P.step(dt); P.eye.yaw = yaw; P.eye.pitch = pitch; P.draw(dt); };
        P.eye.up = up; for (let k = 0; k < 60; k++) frame(1 / 30), k % 4 || (await rest()); while (P.busy()) frame(0), await rest(4); for (let k = 0; k < 40; k++) frame(1 / 30), await rest();
        // (to look on from behind, all that stands about is chosen anew, spread over some frames: until that is done nothing is held against the picture. A bush's shadow came one frame late at 9.14 km of the trial day, in the first frame only, and is not there with this)
        P.watch(true); for (let k = 0; k < 8; k++) frame(0), await rest(); while (P.busy()) frame(0), await rest(4); frame(0); let was = grab(), shot = show && full(); const seams = [], dt = 1 / 30, v = 1.4 * pace, total = new Float32Array(X * Y); let use = L.woodAt.map((o) => o.use).join(), lists = [...[P.wood().was, P.low().was].map((o) => `${o.x} ${o.z}`), JSON.stringify(P.life.grazed ?? [])], n = 0, begun = 0, bolt = L.flash.intensity, bolts = 0;
        for (let m = 0; m < far; m += v * dt) {
          // (looked at from no further behind than that: what is seen is then what the walker sees, but for what lies beside us)
          if (back && m - begun > back) { begun = m; P.watch(false); P.watch(true); for (let k = 0; k < 3; k++) frame(0); was = grab().slice(); if (show) shot = full(); lists = [...[P.wood().was, P.low().was].map((o) => `${o.x} ${o.z}`), JSON.stringify(P.life.grazed ?? [])]; use = L.woodAt.map((o) => o.use).join(); }
          P.eye.x += Math.sin(yaw) * v * dt; P.eye.z += Math.cos(yaw) * v * dt; frame(dt); n++;
          // (lightning is meant to come at once)
          const lit = Math.abs(L.flash.intensity - bolt) > 0.004; bolt = L.flash.intensity; bolts += lit;
          const now = grab(), hit = []; let all = 0;
          for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) { let s = 0; for (let j = 0; j < B; j++) for (let i = 0; i < B; i++) { const k = ((y * B + j) * W + x * B + i) * 4; s += Math.abs(now[k] - was[k]) + Math.abs(now[k + 1] - was[k + 1]) + Math.abs(now[k + 2] - was[k + 2]); } s /= 3 * B * B; all += s; total[y * X + x] += lit ? 0 : s; if (s > 5) hit.push([x, y, s]); }
          const use1 = L.woodAt.map((o) => o.use).join(), lists1 = [...[P.wood().was, P.low().was].map((o) => `${o.x} ${o.z}`), JSON.stringify(P.life.grazed ?? [])];
          if (hit.length && !lit) {
            // (neighbours belong together)
            const left = new Map(hit.map((h) => [h[1] * X + h[0], h])), what = [use1 !== use && "far shadows anew", lists1[0] !== lists[0] && "trees chosen anew", lists1[1] !== lists[1] && "low things chosen anew", lists1[2] !== lists[2] && "grass laid short for the birds"].filter(Boolean).join(", ");
            while (left.size) { const [[k0, h0]] = left, q = [h0], part = []; left.delete(k0); while (q.length) { const h = q.pop(); part.push(h); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const k = (h[1] + j) * X + h[0] + i, e = left.get(k); if (e) left.delete(k), q.push(e); } }
              const xs = part.map((h) => h[0]), ys = part.map((h) => h[1]); seams.push({ m, n: part.length, s: Math.max(...part.map((h) => h[2])), x: Math.min(...xs) * B, y: Math.min(...ys) * B, w: (Math.max(...xs) - Math.min(...xs) + 1) * B, h: (Math.max(...ys) - Math.min(...ys) + 1) * B, what, frame: n }); }
          }
          if (show) { const big = seams.filter((q) => q.frame === n && q.n * q.s > least).sort((a, b) => b.n * b.s - a.n * a.s)[0], next = full();
            if (big && (out.pics ??= 0) < 14) { out.pics++; const k = c.width / W, pad = 60, x = Math.max(0, big.x * k - pad), y = Math.max(0, big.y * k - pad), w = Math.min(c.width - x, big.w * k + 2 * pad), h = Math.min(c.height - y, big.h * k + 2 * pad), q = document.createElement("canvas"); q.width = 2 * w + 8; q.height = h; const e = q.getContext("2d"); e.drawImage(shot, x, y, w, h, 0, 0, w, h); e.drawImage(next, x, y, w, h, w + 8, 0, w, h); big.url = q.toDataURL("image/png"); }
            shot = next; }
          was = now.slice ? now.slice() : now; use = use1; lists = lists1;
          await rest();
        }
        P.watch(false); P.calm(false); P.eye.up = 1.7; L.noWood = false; L.sun.castShadow = true;
        out.push({ km, name: document.getElementById("place").textContent, n, bolts, seams, moved: [...total].filter((v) => v > 12).length / total.length });
      }
      return out;
    }, [opt("at", "31.8,27.7,20.8,15.4").split(",").map(Number), Number(opt("pace", 2)), Number(opt("far", 40)), Number(opt("up", 1.7)), !!opt("out", ""), opt("less", "").split(","), Number(opt("back", 0)), Number(opt("least", 24))]);
    let pic = 0;
    for (const o of r) {
      const by = {}; for (const q of o.seams) { const e = (by[q.what || "by itself"] ??= [0, 0, 0]); e[0]++; e[1] = Math.max(e[1], q.n); e[2] = Math.max(e[2], q.s); }
      tell(!o.seams.length, `${o.name}: ${o.seams.length} seams, ${o.seams.reduce((a, q) => a + q.n, 0)} squares in all, in ${o.n} frames${o.bolts ? ` (${o.bolts} with lightning, left out)` : ""}, ${opt("far", 40)} m on${o.seams.length ? `: ${Object.entries(by).sort((a, b) => b[1][0] - a[1][0]).map(([k, [n, w, s]]) => `${n} ${k} (the largest ${w} squares, by ${s.toFixed(0)} of 255)`).join("; ")}` : ""}; ${(100 * o.moved).toFixed(1)}% of the picture changed in all`);
      for (const q of o.seams.sort((a, b) => b.n * b.s - a.n * a.s).slice(0, 8)) { console.log(`     at ${q.m.toFixed(1)} m: ${q.n} squares, by ${q.s.toFixed(0)}, ${q.w}x${q.h} at ${q.x},${q.y} of 640; ${q.what || "by itself"}`); if (q.url) writeFileSync(`${opt("out")}-seam${pic++}-${o.km}-${q.m.toFixed(1)}m.png`, Buffer.from(q.url.split(",")[1], "base64")); }
    }
    console.log(since());
  }
  if (what.includes("shadows")) {
    await whole("shadows");
    // do shadows end some way round us, or change there (the owner, 2026-12-24: "very obvious when taking an overhead shot and moving, the shadows are only rendered for objects within some
    // certain radius")? From 60 m up, what lies in shadow at each distance, as drawn, held against the same with sharp ones as far as 300 m, and against none
    await page.evaluate(HELP);
    const r = await page.evaluate(async ([at, show, turn]) => {
      const P = painted, L = P.parts.light, out = [], c = document.getElementById("view"), RING = [60, 100, 150, 200, 300, 450];
      for (const km of at) {
        await go(km); P.herds.on = false; P.herds.clear(); P.wood().leaves.mesh.visible = false;
        await aloft(60, -0.42, turn);
        const now = above(), url = show && c.toDataURL();
        L.noWood = true; L.sun.castShadow = false; const none = above(); L.noWood = false; L.sun.castShadow = true;
        P.sharp(300); above(); const all = above(), url2 = show && c.toDataURL(); P.sharp(); above();
        const tan = Math.tan((P.parts.cam.fov * Math.PI) / 360), w = c.width, h = c.height, a = RING.map(() => [0, 0, 0, 0]), l = (d, k) => 0.3 * d[k] + 0.6 * d[k + 1] + 0.1 * d[k + 2];
        for (let y = 0; y < h; y++) {
          const down = 0.42 - Math.atan((1 - (2 * (y + 0.5)) / h) * tan), d = down > 0.05 ? 62 / Math.tan(down) : 1e9, i = RING.findLastIndex((v) => v <= d);
          if (i < 0 || d > 700) continue;
          // (of what lies in shadow with sharp ones everywhere: how much light is left there, as drawn and as it should be)
          for (let x = 0; x < w; x++) { const k = (y * w + x) * 4, n = l(none, k), v = l(all, k), q = a[i]; q[0]++; if (v < n * 0.85) q[1]++, (q[2] += l(now, k) / n), (q[3] += v / n); }
        }
        out.push({ km, name: document.getElementById("place").textContent, url, url2, a: a.map((q, i) => ({ from: RING[i], n: q[0], share: q[1] / q[0], now: q[2] / q[1], whole: q[3] / q[1] })).filter((q) => q.n > w * 6 && q.share > 0.004) });
        P.eye.up = 1.7; P.wood().leaves.mesh.visible = true; P.herds.on = true;
      }
      return out;
    }, [opt("at", "31.8,15.4,21").split(",").map(Number), !!opt("out", ""), Number(opt("turn", 0))]);
    for (const [i, o] of r.entries()) {
      if (o.url) for (const [k, u] of [["drawn", o.url], ["sharp", o.url2]]) writeFileSync(`${opt("out")}-${i}-${k}.png`, Buffer.from(u.split(",")[1], "base64"));
      const p = (v) => `${(100 * v).toFixed(0)}%`, bad = o.a.filter((q) => q.now > q.whole + 0.05);
      tell(!bad.length, `${o.name}: from 60 m up, light left where there is shadow with sharp ones everywhere: ${o.a.map((q) => `from ${q.from} m ${p(q.now)}, should be ${p(q.whole)} (${(100 * q.share).toFixed(1)}% of the ground there)`).join("; ")}`);
    }
    console.log(since());
  }
  if (what.includes("kinds")) {
    await whole("kinds");
    // (three kinds of shadow follow on each other as one comes near: those of the further picture, of the nearer one, and the sharp ones. The same ground is drawn with each, from high up, where they lie open:
    // squares of 1/160 of the width that are another by over 10 of 255 will be seen to change when one gives way to the next. Birches threw whole ovals as far as 340 m, and thin ones
    // nearer. `shadows` holds only against each other how dark the ground is all in all, and found nothing. --up=45; --count: how many triangles each picture takes)
    await page.evaluate(HELP);
    const r = await page.evaluate(async ([at, up, show, count, turn]) => {
      const P = painted, L = P.parts.light, cam = P.parts.cam, dev = P.parts.dev(), R = P.renderer, W = dev.out.width, H = dev.out.height, B = Math.round(W / 160), X = Math.floor(W / B), Y = Math.floor(H / B), st = P.style(), paint = st.draw, out = [], rest = () => new Promise((f) => setTimeout(f, 0));
      P.herds.on = false; P.life.next = { stream: 1e9, skein: 1e9, circle: 1e9, flush: 1e9 };
      for (const km of at) {
        await go(km); P.herds.clear(); for (const f of P.life.flocks) f.mesh.visible = false; P.wood().leaves.mesh.visible = false; P.calm(true); st.draw = () => "";
        const yaw = P.eye.yaw + turn, fr = (dt = 0) => { P.eye.yaw = yaw; P.eye.pitch = -0.33; P.eye.up = up; P.draw(dt); }, take = () => { for (let i = 0; i < 4; i++) fr(); const f = new Uint8Array(W * H * 4); R.readRenderTargetPixels(dev.out, 0, 0, W, H, f); return f; };
        fr(9); fr(1); P.settle(); await rest();
        const M = R.properties.get(P.parts.land.mesh.material).uniforms.woodM.value, use = L.woodAt[0].use, V = cam.position.clone().constructor, full = take();
        P.sharp(1); const near = take(), keep = [M[0].clone(), M[1].clone()]; for (const m of [M[0], M[1]]) m.makeTranslation(9, 9, 0); const far = take(); keep.forEach((m, i) => M[i].copy(m)); P.sharp(); fr();
        // (only about where the one gives way to the other: close by the far ones are coarse, and never seen. By where the ground lies under a square, as if it were level)
        const c = L.gridAt.clone(), right = new V(0, 1, 0).cross(L.dir).normalize(), upw = L.dir.clone().cross(right), low = c.y, a = [["sharp ones by those of the nearer picture", full, near, 0, 0, 0], ["nearer picture's by the further one's", near, far, 0, 0, 0]], hit = [];
        for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) {
          const v = new V((2 * (x + 0.5)) / X - 1, (2 * (y + 0.5)) / Y - 1, 0.5).unproject(cam).sub(cam.position).normalize(); if (v.y > -0.03) continue;
          const g = v.multiplyScalar((low - cam.position.y) / v.y).add(cam.position), o = g.clone().sub(c), u = g.clone().applyMatrix4(keep[use]), e = 2 * Math.max(Math.abs(u.x - 0.5), Math.abs(u.y - 0.5)), h = Math.max(Math.abs(o.x), Math.abs(o.z), Math.abs(o.dot(right)), Math.abs(o.dot(upw))) / L.near, inn = [h > 0.6 && h < 0.99, h > 1 && e > 0.72 && e < 0.97];
          a.forEach((q, i) => { if (!inn[i]) return; let s = 0, t = 0; for (let j = 0; j < B; j++) for (let k = 0; k < B; k++) { const p = ((y * B + j) * W + x * B + k) * 4; s += 0.3 * q[1][p] + 0.6 * q[1][p + 1] + 0.1 * q[1][p + 2]; t += 0.3 * q[2][p] + 0.6 * q[2][p + 1] + 0.1 * q[2][p + 2]; } const d = (s - t) / B / B; q[3]++; if (d > 10) q[4]++; if (d < -10) q[5]++; if (Math.abs(d) > 10) hit.push([i, x, y, d]); });
        }
        const o = { km, name: document.getElementById("place").textContent, a: a.map((q) => [q[0], q[4] / q[3], q[5] / q[3]]) };
        if (count) { const e = { x: P.eye.x, z: P.eye.z }, tell = (w, r, half, tall, fine) => { let n = 0, t = 0; const box = { m: new V(e.x + Math.sin(yaw) * half * (half > 300 ? 0.85 : 0.6), low, -(e.z + Math.cos(yaw) * half * (half > 300 ? 0.85 : 0.6))), right, up: upw, half }; for (const l of w.shades(e, r, box, tall, fine)) for (const m of l) n += m.geometry.instanceCount, (t += (m.geometry.instanceCount * m.geometry.index.count) / 3); return `${n} of ${(t / 1e6).toFixed(2)} M`; }; o.count = `nearer, trees by last ${tell(P.wood(), 700, 230, 0, false)}, by middle ${tell(P.wood(), 700, 230, 0, true)}, low ${tell(P.low(), 420, 230, 0)}; further, trees by last ${tell(P.wood(), 1400, 620, 0, false)}, by middle ${tell(P.wood(), 1400, 620, 0, true)}, low over 1.3 m ${tell(P.low(), 600, 620, 1.3)}, all low ${tell(P.low(), 600, 620, 0)}`; }
        if (show) { const pic = (f) => { const c = document.createElement("canvas"), im = new ImageData(W, H); c.width = W; c.height = H; for (let y = 0; y < H; y++) for (let x = 0; x < W * 4; x++) im.data[y * W * 4 + x] = x % 4 === 3 ? 255 : f[(H - 1 - y) * W * 4 + x]; c.getContext("2d").putImageData(im, 0, 0); return c; }, c = document.createElement("canvas"); c.width = 2 * W; c.height = 2 * H; const g = c.getContext("2d"); [full, near, far, near].forEach((f, i) => { g.drawImage(pic(f), (i % 2) * W, (i >> 1) * H); g.fillStyle = "#fff"; g.font = "16px sans-serif"; g.fillText(["as it is", "the nearer picture alone", "the further picture alone", "where they are another: orange sharp, blue the two pictures"][i], (i % 2) * W + 8, (i >> 1) * H + 20); }); for (const [i, x, y] of hit) (g.strokeStyle = i ? "#04f" : "#f80"), g.strokeRect(W + x * B, H + H - (y + 1) * B, B, B); o.url = c.toDataURL("image/jpeg", 0.9); }
        out.push(o); P.calm(false); st.draw = paint; P.eye.up = 1.7; P.wood().leaves.mesh.visible = true;
      }
      return out;
    }, [opt("at", "31.8,27.7,20.8").split(",").map(Number), Number(opt("up", 45)), !!opt("out", ""), args.includes("--count"), Number(opt("turn", 0))]);
    for (const o of r) {
      tell(o.a.every((q) => q[1] + q[2] < 0.02), `${o.name}: ${o.a.map(([n, d, l]) => `${n}, ${(100 * (d + l)).toFixed(1)}% of the ground is another (${(100 * d).toFixed(1)}% darker, ${(100 * l).toFixed(1)}% lighter)`).join("; ")}`);
      if (o.count) console.log(`     throwers and triangles: ${o.count}`);
      if (o.url) writeFileSync(`${opt("out")}-${o.km}.jpg`, Buffer.from(o.url.split(",")[1], "base64"));
    }
    console.log(since());
  }
  if (what.includes("nearing")) {
    await whole("nearing");
    // (does anything change its look or its shadow at once as one comes nearer, whatever is behind it: a version of itself, a kind of shadow, an edge of something that goes with us? One thing after another is
    // looked at from one and the same spot, 60 m off and up, so that its picture stands still, while the walker comes from 900 m to 15 m in steps of 5%, and all is as it is for them there. What changes from
    // one step to the next is a handover, and how much of the thing and its shadow it takes says how rough. After the owner's two films of shadows that dissolve into others, 2026-12-24.
    // --at=km,...: at each the nearest of each kind that stands by itself on dry ground; --of=names; --n=how many; --out=PATH: each at its worst step, before and after, and the whole way)
    await page.evaluate(HELP);
    const r = await page.evaluate(async ([at, most, show, of]) => {
        const P = painted, L = P.parts.light, G = P.parts.grids, cam = P.parts.cam, dev = P.parts.dev(), R = P.renderer, scene = P.wood().group.parent, W = dev.out.width, H = dev.out.height, st = P.style(), paint = st.draw, out = [], V = cam.position.clone().constructor, rest = (n = 0) => new Promise((f) => setTimeout(f, n));
        { const set = L.set.bind(L); L.set = (w, sun, storm) => set({ ...w, wind: 0 }, sun, storm); }
        P.herds.on = false; P.life.next = { stream: 1e9, skein: 1e9, circle: 1e9, flush: 1e9 };
        for (const km of at) {
          await go(km); P.herds.clear(); for (const f of P.life.flocks) f.mesh.visible = false; P.wood().leaves.mesh.visible = false; P.calm(true); st.draw = () => ""; P.draw(0);
          const o = P.origin(), ex = P.eye.x + o.x, ez = P.eye.z + o.z, flat = Math.hypot(L.dir.x, L.dir.z), sx = -L.dir.x / flat, sz = L.dir.z / flat, len = Math.min(5, flat / L.dir.y), all = [];
          for (const [low, w] of [[0, P.wood()], [1, P.low()]]) for (let i = 0; i < w.T.length / 6; i++) { const x = w.T[i * 6], z = w.T[i * 6 + 2], d = Math.hypot(x - ex, z - ez); if (d < 900) all.push({ x, z, d, low, h: w.told[i * 9], k: w.T[i * 6 + 4] % 50 + (w.T[i * 6 + 4] >= 100 ? w.T[i * 6 + 4] - (w.T[i * 6 + 4] % 50) : 0) }); }
          const near = new Map(); for (const a of all) { const k = `${Math.floor(a.x / 40)} ${Math.floor(a.z / 40)}`; (near.get(k) ?? near.set(k, []).get(k)).push(a); }
          const by = (x, z, r) => { let n = 0; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const b of near.get(`${Math.floor(x / 40) + i} ${Math.floor(z / 40) + j}`) ?? []) if (b.h > 1 && Math.hypot(b.x - x, b.z - z) < r) n++; return n; }, pick = new Map();
          for (const a of all.sort((p, q) => p.d - q.d)) {
            const name = a.k; if (pick.has(name) || a.h < 0.8 || (of.length && !of.includes(name))) continue;
            const s = a.h * len; if (by(a.x, a.z, 3 + a.h * 0.4) > 1 || by(a.x + sx * s * 0.6, a.z + sz * s * 0.6, 3 + a.h * 0.4) > (s * 0.6 < 3 + a.h * 0.4 ? 1 : 0)) continue;
            if ([0, 0.3, 0.6, 0.9, 1.2].some((e) => G.film(a.x + sx * s * e, a.z + sz * s * e))) continue;
            pick.set(name, a); if (pick.size >= most) break;
          }
          for (const [name, a] of pick) {
            // (from the side, so that its shadow lies across the picture; the walker comes the same way, high enough to see it)
            const foot = G.height(a.x, a.z),
              // (behind a hill nobody sees it: a tree that comes out from there is no handover. So from that side from which it is hidden the least)
              open = (d, fx, fz) => { const y0 = G.height(a.x - fx * d, a.z - fz * d) + 2 + 0.12 * d, y1 = foot + 0.3; for (let t = 0.03; t < 0.97; t += Math.min(0.03, 6 / d)) if (G.height(a.x - fx * d * (1 - t), a.z - fz * d * (1 - t)) > y0 + (y1 - y0) * t) return false; return true; },
              sides = [90, -90, 65, -65, 115, -115].map((q) => Math.atan2(sx, sz) + (q * Math.PI) / 180), hid = (az) => { let n = 0; for (let d = 600; d > 15; d /= 1.05) n += +!open(d, Math.sin(az), Math.cos(az)); return n; }, seenBest = sides.map((az) => [hid(az), az]).sort((p, q) => p[0] - q[0])[0];
            if (seenBest[0] > 40) continue;
            const az = seenBest[1], fx = Math.sin(az), fz = Math.cos(az), size = a.h * (1 + len), D = Math.max(14, size * 1.5), steps = Math.ceil(Math.log(900 / 15) / Math.log(1.05)), pics = [], ds = [], fov = cam.fov;
            const put = (d) => { const q = P.origin(); P.eye.x = a.x - q.x - fx * d; P.eye.z = a.z - q.z - fz * d; P.eye.yaw = az; P.eye.up = 2 + 0.12 * d; P.eye.pitch = Math.atan2(foot - G.height(a.x - fx * d, a.z - fz * d) - P.eye.up, d); };
            const look = () => { const p = cam.position.clone(), q = cam.quaternion.clone(), u = P.origin(), cx = a.x + sx * a.h * len * 0.5, cz = a.z + sz * a.h * len * 0.5; cam.position.set(cx - fx * D * 0.8 - u.x, foot + D * 0.75, u.z - cz + fz * D * 0.8); cam.lookAt(cx - u.x, foot + a.h * 0.3, u.z - cz); cam.updateMatrixWorld(); const dirty = R.shadowMap.needsUpdate; R.shadowMap.needsUpdate = false; dev.run(R, scene, cam); R.shadowMap.needsUpdate = dirty; const f = new Uint8Array(W * H * 4); R.readRenderTargetPixels(dev.out, 0, 0, W, H, f); cam.position.copy(p); cam.quaternion.copy(q); cam.updateMatrixWorld(); const l = new Uint8Array(W * H); for (let i = 0; i < l.length; i++) l[i] = 0.3 * f[i * 4] + 0.6 * f[i * 4 + 1] + 0.1 * f[i * 4 + 2]; return [l, show && f]; };
            const clear = [];
            // (as sharp as the walker sees it from there, on 1080 lines: this picture is so many times as close)
            const soft = (l, d) => { const k = Math.min(24, Math.round((d * (H / 1080)) / D)); if (k < 2) return l; const m = new Uint8Array(l.length); for (let y = 0; y < H; y += k) for (let x = 0; x < W; x += k) { let v = 0, n = 0; for (let j = y; j < Math.min(H, y + k); j++) for (let i = x; i < Math.min(W, x + k); i++) (v += l[j * W + i]), n++; v /= n; for (let j = y; j < Math.min(H, y + k); j++) m.fill(v, j * W + x, j * W + Math.min(W, x + k)); } return m; };
            for (let i = 0; i <= steps; i++) { const d = 900 / 1.05 ** i; put(d); clear.push(open(d, fx, fz)); P.step(0); put(d); if (!i) for (let k = 0; k < 40 || (P.busy() && k < 400); k++) P.step(0), put(d), await rest(4); P.draw(0); put(d); P.draw(0); pics.push(look()); ds.push(d); if (i % 8 === 0) await rest(); }
            // (what is the thing and its shadow: what is another without them, near by or far off)
            const seen = [P.wood().group.visible, P.low().group.visible]; P.wood().group.visible = P.low().group.visible = false; const none = L.noWood, cast = L.sun.castShadow; L.noWood = true; L.sun.castShadow = false; P.draw(0); const bare = look()[0]; L.noWood = none; L.sun.castShadow = cast; [P.wood().group.visible, P.low().group.visible] = seen;
            let mine = 0; const last = pics[steps][0], half = pics[steps >> 1][0]; for (let i = 0; i < bare.length; i++) if (Math.abs(last[i] - bare[i]) > 12 || Math.abs(half[i] - bare[i]) > 12) mine++;
            const row = []; for (let i = 1; i <= steps; i++) { if (!clear[i] || !clear[i - 1]) continue; let n = 0; const [p, q] = [soft(pics[i - 1][0], ds[i]), soft(pics[i][0], ds[i])]; for (let j = 0; j < p.length; j++) if (Math.abs(p[j] - q[j]) > 12) n++; row.push([ds[i], n / Math.max(1, mine)]); }
            const e = { km, name, low: a.low, h: a.h, row, hid: clear.filter((q, i) => !q && ds[i] < 600).length, mine: mine / (W * H) };
            if (show) { const pic = (f) => { const c = document.createElement("canvas"), im = new ImageData(W, H); c.width = W; c.height = H; for (let y = 0; y < H; y++) for (let x = 0; x < W * 4; x++) im.data[y * W * 4 + x] = x % 4 === 3 ? 255 : f[(H - 1 - y) * W * 4 + x]; c.getContext("2d").putImageData(im, 0, 0); return c; }, worst = row.map((q) => [q[1], ds.indexOf(q[0])]).filter(([, i]) => ds[i] < 600).sort((p, q) => q[0] - p[0]).slice(0, 3), c = document.createElement("canvas"); c.width = 1920; c.height = 4 * 270; const g = c.getContext("2d"); g.font = "14px sans-serif"; const at1 = (f, x, y, t) => { g.drawImage(pic(f), x, y, 480, 270); g.fillStyle = "#fff"; g.fillText(t, x + 6, y + 16); }; worst.forEach(([v, i], k) => { at1(pics[i - 1][1], 0, k * 270, `${name}, ${ds[i - 1].toFixed(0)} m`); at1(pics[i][1], 480, k * 270, `${ds[i].toFixed(0)} m: ${(100 * v).toFixed(0)}% another`); }); const way = [600, 340, 200, 138, 115, 80, 50, 25]; way.forEach((d, k) => { const i = ds.findIndex((q) => q <= d); at1(pics[i][1], 960 + (k % 2) * 480, (k >> 1) * 270, `${ds[i].toFixed(0)} m`); }); e.url = c.toDataURL("image/jpeg", 0.9); }
            out.push(e); await rest();
          }
          P.calm(false); st.draw = paint; P.eye.up = 1.7; P.wood().leaves.mesh.visible = true;
        }
        return out;
      }, [opt("at", "10.8,34.3").split(",").map(Number), Number(opt("n", 5)), !!opt("out", ""), wanted]);
    for (const o of r) {
      o.name = called(o.name);
      // (further off than 600 m it is a few points high)
      const row = o.row.filter(([d]) => d < 600), worst = [...row].sort((a, b) => b[1] - a[1]).slice(0, 3);
      tell(worst[0][1] < 0.12, `${o.name}${o.low ? " (low)" : ""}, ${o.h.toFixed(1)} m, at ${o.km} km: the most of it and its shadow that is another 5% nearer: ${worst.map(([d, v]) => `${(100 * v).toFixed(0)}% at ${d.toFixed(0)} m`).join(", ")}`);
      if (args.includes("--row")) console.log(`     ${row.map(([d, v]) => `${d.toFixed(0)}:${(100 * v).toFixed(0)}`).join(" ")}`);
      if (o.url) writeFileSync(`${opt("out")}-${o.km}-${o.name}.jpg`, Buffer.from(o.url.split(",")[1], "base64"));
    }
    console.log(since());
  }
  if (what.includes("company")) {
    await whole("company");
    // (the owner, 2026-12-24: "You can see the shadow popping here it's very obvious with the animals on the left." They had none until they came into the square of the sharp ones, and no reflection where the film
    // rises toward us.) The herd stands still, and so do the wind and the light; we stand at several distances, and look at it through a glass, so that it is always as large
    await page.evaluate(HELP);
    const r = await page.evaluate(async ([dry, wet, show]) => {
      const P = painted, G = P.parts.grids, L = P.parts.light, R = P.renderer, cam = P.parts.cam, dev = P.parts.dev(), scene = P.wood().group.parent, bands = P.herds.bands, figures = L.figures, st = P.style(), paint = st.draw, W = dev.out.width, H = dev.out.height, out = [], rest = () => new Promise((f) => setTimeout(f, 0));
      for (const [km, film] of [...dry.map((k) => [k, false]), ...wet.map((k) => [k, true])]) {
        await go(km); for (let i = 0; i < 90; i++) P.step(1 / 30); P.settle(); P.calm(true); st.draw = () => ""; P.draw(0);
        const w = P.where(), o = P.origin(), yaw = w.yaw, name = document.getElementById("place").textContent, off = (h) => Math.hypot(h.herd.home.x - w.x, h.herd.home.z - w.z),
          h = P.herds.all.filter((h) => G.film(h.herd.home.x, h.herd.home.z) === film && h.herd.animals.length > 2 && off(h) < 300).sort((a, b) => off(a) - off(b))[0];
        if (!h) { out.push({ km, name, film }); P.calm(false); st.draw = paint; continue; }
        // (a film is seen from where we came to it, and no further off: who knows what lies there)
        const m = h.herd.home, D = off(h), to = film ? Math.atan2(m.x - w.x, m.z - w.z) : yaw, rows = [],
          look = (d) => { /* (twice: a phone draws its shadows every other frame) */ P.draw(0); P.draw(0); const fov = cam.fov, q = cam.quaternion.clone(); cam.fov = (2 * Math.atan(9 / d) * 180) / Math.PI; cam.updateProjectionMatrix(); cam.lookAt(m.x - o.x, G.height(m.x, m.z) + (film ? 0 : 1), o.z - m.z); cam.updateMatrixWorld(); R.shadowMap.needsUpdate = false; return () => { cam.fov = fov; cam.quaternion.copy(q); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); }; },
          grab = () => { dev.run(R, scene, cam); const f = new Uint8Array(W * H * 4); R.readRenderTargetPixels(dev.out, 0, 0, W, H, f); return f; },
          other = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 15) n++; return n; };
        for (const d of film ? [1, 0.85, 0.7, 0.55, 0.45].map((k) => D * k) : [250, 170, 135, 115, 90, 60]) {
          P.eye.x = m.x - o.x - Math.sin(to) * d; P.eye.z = m.z - o.z - Math.cos(to) * d; P.eye.yaw = to; P.eye.pitch = 0; P.eye.up = film ? 4.6 : 0.2 * d; P.draw(9);
          let back = look(d); const a = grab(); let part;
          if (film) {
            const seen = bands.map((b) => [b.mirror.visible, b.mesh.visible]);
            for (const b of bands) b.mirror.visible = false; const b1 = grab(); for (const b of bands) b.mesh.visible = false; const none = grab(); bands.forEach((b, i) => ([b.mirror.visible, b.mesh.visible] = seen[i]));
            back(); part = other(a, b1) / other(b1, none);
          } else {
            back(); if (figures) L.figures = []; for (const b of bands) b.mesh.castShadow = false; back = look(d); const b1 = grab(); back(); if (figures) L.figures = figures; for (const b of bands) b.mesh.castShadow = true;
            part = 0; for (let i = 0; i < a.length; i += 4) part += Math.max(0, b1[i] + b1[i + 1] + b1[i + 2] - a[i] - a[i + 1] - a[i + 2]); part /= 3 * 255;
          }
          const row = { d, part };
          if (show) { const c = document.createElement("canvas"), im = new ImageData(W, H); c.width = W; c.height = H; for (let y = 0; y < H; y++) for (let x = 0; x < W * 4; x++) im.data[y * W * 4 + x] = x % 4 === 3 ? 255 : a[(H - 1 - y) * W * 4 + x]; c.getContext("2d").putImageData(im, 0, 0); row.url = c.toDataURL("image/png"); }
          rows.push(row); await rest();
        }
        st.draw = paint; P.calm(false); P.eye.up = 1.7; out.push({ km, name, film, kind: h.kind, n: h.herd.animals.length, rows });
      }
      return out;
    }, [opt("at", "5").split(",").filter(Boolean).map(Number), opt("film", "9.6").split(",").filter(Boolean).map(Number), !!opt("out", "")]);
    for (const o of r) {
      if (!o.rows) { tell(false, `${o.name}, ${o.km} km: no herd ${o.film ? "in a film of water" : "on dry ground"} within 300 m, so nothing was looked at`); continue; }
      const v = o.rows.map((q) => q.part), most = Math.max(...v), least = Math.min(...v);
      if (!o.film && most < 10) { tell(false, `${o.name}, ${o.km} km: ${o.n} of ${o.kind} stand in the shade at every distance, so nothing was looked at`); continue; }
      tell(most > (o.film ? 0.3 : 10) && least > (o.film ? 0.7 : 0.5) * most, /* (how much of the ground under a herd is seen goes by the land, too: 0.62 for musk oxen on rough ice, with a low sun) */ `${o.name}: ${o.n} of ${o.kind}, ${o.film ? "their reflection for each point of themselves" : "how dark their shadows make the ground"}: ${o.rows.map((q) => `at ${q.d.toFixed(0)} m ${q.part.toFixed(o.film ? 2 : 0)}`).join(", ")}`);
      for (const q of o.rows) if (q.url) writeFileSync(`${opt("out")}-${o.km}-${q.d.toFixed(0)}m.png`, Buffer.from(q.url.split(",")[1], "base64"));
    }
    console.log(since());
  }
  if (what.includes("dome")) {
    await whole("dome");
    // does the ground's shading grow finer in a ring round us as we walk (the owner, 2026-12-24: "like shading grows in detail in a dome around where I'm standing")? The same picture, drawn as
    // if all lay 15% further off to whatever goes by distance, and as it is: by how much each patch of 12 points gains in contrast, of what a picture can show
    const r = await page.evaluate(async ([at, weather, show]) => {
      const P = painted, c = document.getElementById("view"), t = document.createElement("canvas"), out = [];
      t.width = c.width; t.height = c.height;
      const g = t.getContext("2d", { willReadFrequently: true }), shot = () => { P.settle(); for (let k = 0; k < 4; k++) P.draw(0); g.drawImage(c, 0, 0); return g.getImageData(0, 0, t.width, t.height).data; };
      for (const km of at) {
        await P.stand(km * 1000); if (weather) P.set({ weather });
        P.herds.on = false; P.herds.clear();
        for (const o of [P.parts.grass.group, P.wood().group, P.low().group, P.works.group]) o.visible = false;
        const B = 12, X = Math.floor(t.width / B), Y = Math.floor(t.height / B), rough = (d) => { const a = []; for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) { let s = 0, q = 0; for (let v = 0; v < B; v++) for (let u = 0; u < B; u++) { const k = ((y * B + v) * t.width + x * B + u) * 4, l = 0.3 * d[k] + 0.6 * d[k + 1] + 0.1 * d[k + 2]; s += l; q += l * l; } const n = B * B; a.push(Math.sqrt(Math.max(0, q / n - (s / n) ** 2))); } return a; };
        P.lens(1.15); const far = shot().slice(), url = show && c.toDataURL(); P.lens(1); const now = shot().slice(), a = rough(far), b = rough(now), d = b.map((v, i) => Math.abs(v - a[i])).sort((p, q) => q - p);
        let all = 0; for (let k = 0; k < now.length; k += 4) all += Math.abs(now[k + 1] - far[k + 1]);
        out.push({ km, name: document.getElementById("place").textContent, shows: d.filter((v) => v > 1.5).length / d.length, worst: d[Math.floor(d.length / 100)], all: all / (now.length / 4), url, now: show && c.toDataURL() });
      }
      return out;
    }, [opt("at", "1.9,34.3,24.3,38.5").split(",").map(Number), opt("weather", ""), !!opt("out", "")]);
    for (const [i, o] of r.entries()) {
      if (o.url) for (const [k, u] of [["far", o.url], ["now", o.now]]) writeFileSync(`${opt("out")}-${i}-${k}.png`, Buffer.from(u.split(",")[1], "base64"));
      tell(o.shows < 0.01, `${o.name}: 15% nearer, ${(100 * o.shows).toFixed(1)}% of the picture's patches change in contrast by more than 1.5 of 255, one in a hundred by ${o.worst.toFixed(1)}; the picture by ${o.all.toFixed(2)}`);
    }
    console.log(since());
  }
  if (what.includes("grass")) {
    await whole("grass");
    // (--at=4.3,17.7: at those places; else --n of them, --every metres from the last)
    const r = await page.evaluate(async ([every, n, show, at]) => {
      const P = painted, G = P.parts.grass, c = document.getElementById("view"), rest = () => new Promise((f) => setTimeout(f, 4)), out = [], t = document.createElement("canvas");
      t.width = c.width; t.height = c.height;
      const g = t.getContext("2d", { willReadFrequently: true }), shot = () => { P.settle(); for (let k = 0; k < 4; k++) P.draw(0); g.drawImage(c, 0, 0); return g.getImageData(0, 0, t.width, t.height).data; };
      P.walk(true, 6);
      for (let i = 0; i < (at.length || n); i++) {
        if (at.length) { await P.stand(at[i] * 1000); P.walk(true, 6); }
        const to = P.where().along + (at.length ? 40 : every);
        while (P.where().along < to) { P.step(1 / 30); P.pose(1 / 30); while (P.busy()) { P.step(0); await rest(); } }
        P.draw(0);
        const now = G.at.value.clone(), o = { km: P.where().day / 1000, tufts: G.tufts }, way = P.parts.cam.getWorldDirection(now.clone()).setY(0).normalize();
        // (a second's walk back; the tiles of both are drawn)
        G.held = true;
        G.at.value.copy(now).addScaledVector(way, -8);
        const a = shot().slice(), was = c.toDataURL();
        G.at.value.copy(now);
        const b = shot().slice();
        G.held = false;
        const seen = c.toDataURL();
        // and how light the meadow is against its ground alone, near and further off (the lower half of the picture, where there is grass)
        G.group.visible = false;
        const bare = shot();
        G.group.visible = true;
        o.tone = [[0.86, 1], [0.7, 0.86], [0.56, 0.7]].map(([y0, y1]) => { let p = 0, q = 0; for (let y = Math.floor(y0 * t.height); y < y1 * t.height; y++) for (let x = 0; x < t.width; x++) { const k = (y * t.width + x) * 4; p += b[k] + b[k + 1] + b[k + 2]; q += bare[k] + bare[k + 1] + bare[k + 2]; } return p / q - 1; });
        // by patches: that one blade stands where another stood does not show, but a patch turning paler, darker or thicker does
        const B = Math.round(t.width / 60), X = Math.floor(t.width / B), Y = Math.floor(t.height / B), d = [];
        for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) {
          const s = [0, 0, 0];
          for (let v = 0; v < B; v++) for (let u = 0; u < B; u++) { const k = ((y * B + v) * t.width + x * B + u) * 4; for (let q = 0; q < 3; q++) s[q] += b[k + q] - a[k + q]; }
          d.push(Math.max(...s.map(Math.abs)) / (B * B));
        }
        d.sort((p, q) => q - p);
        Object.assign(o, { worst: d[0], tenth: d[Math.floor(d.length / 100)], shows: d.filter((v) => v > 8).length / d.length });
        if (show) (o.was = was), (o.now = seen);
        out.push(o);
      }
      return out;
    }, [Number(opt("every", 300)), Number(opt("n", 4)), !!opt("out", ""), opt("at", "").split(",").filter(Boolean).map(Number)]);
    for (const [i, o] of r.entries()) {
      // (fire land and sand passed for as long as nobody noticed that nothing grows there)
      if (o.tone.every((v) => Math.abs(v) < 0.002)) { tell(false, `${o.km.toFixed(2)} km: no grass here, so this says nothing: choose another place`); continue; }
      for (const k of ["was", "now"]) if (o[k]) writeFileSync(`${opt("out")}-grass${i}-${k}.png`, Buffer.from(o[k].split(",")[1], "base64"));
      // (the grass the owner saw popping, 2026-12-22, had 1.3 to 14.6% and 31 to 98; under these limits it cannot be seen in two pictures side by side)
      tell(o.shows < 0.04 && o.worst < 22, `${o.km.toFixed(2)} km: a second's growing changes ${(100 * o.shows).toFixed(1)}% of the picture's patches (60 across) by more than 8 of 255, the worst by ${o.worst.toFixed(0)}, one in a hundred by ${o.tenth.toFixed(0)}; the meadow is ${o.tone.map((v) => `${v > 0 ? "+" : ""}${(100 * v).toFixed(0)}`).join(", ")}% lighter than its ground (near, further, far)`);
    }
    console.log(since());
  }
  if (what.includes("acts")) {
    await whole("acts");
    // films that are played (acts/*.js; their first line says where each is and how long), one after the other on one page: --names=walk,bridge,... (none: all) --out=PREFIX (PREFIX-walk.mp4 ...) --crf=17 --fps=30 (60: to judge how somebody moves)
    const F = Number(opt("fps", 30));
    for (const { name, km, secs, text } of ACTS) {
      const count = Math.round(secs * F), ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(F), "-c:v", "mjpeg", "-i", "-", "-c:v", "libx264", "-crf", opt("crf", "17"), "-preset", "medium", "-pix_fmt", "yuv420p", "-movflags", "+faststart", `${opt("out", "act")}-${name}.mp4`], { stdio: ["pipe", "inherit", "inherit"] }), ended = new Promise((f) => ff.on("close", f));
      await page.evaluate(async ([km, code]) => {
        const P = painted, rest = () => new Promise((f) => setTimeout(f, 3)); P.acted?.();
        await P.stand(km * 1000); while (P.busy()) P.step(0), await rest(); P.walk(true, 1);
        const own = P.step, play = await new (Object.getPrototypeOf(async () => {}).constructor)("P", code)(P), dev = P.parts.dev(), style = P.style(); let t = -5, us;
        P.step = (dt) => { if (us) Object.assign(P.eye, us); own(dt); t += dt; const e = P.eye, c = dt ? (P.cam1 = play(t, dt)) : P.cam1; us = { x: e.x, z: e.z, yaw: e.yaw, pitch: e.pitch }; c ? P.be({ further: 2.4, going: 1.35, ...c }) : P.be(); };
        P.acted = () => { P.step = own; P.be(); delete P.party.step; P.party.staged = false; P.party.look = undefined; };
        for (let i = 0; i < 150; i++) { P.step(1 / 30); if (i < 130) (dev.run = style.draw = () => {}), P.draw(1 / 30), delete dev.run, delete style.draw; else P.draw(1 / 30); while (P.busy()) { P.step(0); await rest(); } if (i % 5 === 0) await rest(); }
      }, [km, text]);
      // (and, to look at without fetching the films: sixteen moments of each on a sheet, PREFIX-NAME.png, and which frames differ from the one before by far more than their neighbours do)
      const steps = [];
      for (let i = 0; i < count; i += 10) {
        const part = await page.evaluate(async ([n, i, all, F]) => { const P = painted, c = document.getElementById("view"), out = [], S = (window.sheet1 = i ? window.sheet1 : Object.assign(document.createElement("canvas"), { width: 1920, height: 1080 })), T = (window.tiny1 = i ? window.tiny1 : Object.assign(document.createElement("canvas"), { width: 96, height: 54 })), tg = T.getContext("2d", { willReadFrequently: true }); for (let k = 0; k < n; k++) { P.step(1 / F); P.draw(1 / F); while (P.busy()) { P.step(0); await new Promise((f) => setTimeout(f, 3)); } tg.drawImage(c, 0, 0, 96, 54); const d = tg.getImageData(0, 0, 96, 54).data, was = i + k ? window.was1 : d; let m = 0; for (let j = 0; j < d.length; j++) m += Math.abs(d[j] - was[j]); window.was1 = d; (window.steps1 ??= []).push(m / (96 * 54 * 3)); const at = [...Array(16).keys()].findIndex((q) => Math.round((q * (all - 1)) / 15) === i + k); if (at >= 0) S.getContext("2d").drawImage(c, (at % 4) * 480, Math.floor(at / 4) * 270, 480, 270); out.push(c.toDataURL("image/jpeg", 0.95).split(",")[1]); await new Promise((f) => setTimeout(f, 0)); } const steps = window.steps1; window.steps1 = []; return { out, steps, sheet: i + n >= all ? S.toDataURL("image/png").split(",")[1] : undefined }; }, [Math.min(10, count - i), i, count, F]);
        steps.push(...part.steps); if (part.sheet) writeFileSync(`${opt("out", "act")}-${name}.png`, Buffer.from(part.sheet, "base64"));
        for (const j of part.out) ff.stdin.write(Buffer.from(j, "base64")) || (await new Promise((f) => ff.stdin.once("drain", f)));
      }
      ff.stdin.end(); await ended;
      const odd = steps.map((v, i) => { const l = steps.slice(Math.max(1, i - 12), i + 13).sort((a, b) => a - b), mid = l[l.length >> 1]; return v > 2.5 * mid + 0.5 ? `${(i / F).toFixed(1)} s (${v.toFixed(1)} among ${mid.toFixed(1)})` : ""; }).filter(Boolean);
      console.log(`${odd.length ? "look" : "ok  "} ${name}: ${odd.length ? `frames that stand out at ${odd.slice(0, 8).join(", ")}` : "no frame stands out"}`, since());
    }
  }
  if (what.includes("film")) {
    await whole("film");
    // in pieces of a few frames, each a JPEG, straight into the film.
    // --skip=SECONDS: only a stretch of a longer film, that many seconds into it (for films shared out over many machines, tools/render-machine/github): all is
    // done up to there but the painting. Then, as before any film, --lead frames (20) are painted and thrown away, for what remembers the frames before (the steadying, the wet paint)
    const fps = 30, count = Math.round(Number(opt("s", 8)) * fps), skip = Math.round(Number(opt("skip", 0)) * fps), lead = Number(opt("lead", 20)), file = opt("out", "walk.mp4"), ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(fps), "-c:v", "mjpeg", "-i", "-", "-c:v", "libx264", "-crf", opt("crf", "17"), "-preset", "medium", "-pix_fmt", "yuv420p", "-movflags", "+faststart", file], { stdio: ["pipe", "inherit", "inherit"] }), ended = new Promise((f) => ff.on("close", f));
    if (skip && args.includes("--day")) throw new Error("--day goes by the whole film: no --skip with it");
    mkdirSync(dirname(resolve(file)), { recursive: true });
    await page.evaluate(async ([from, pace, still, up, at, weather, show, before, lead, high, glide, all, path, act, skipped, call]) => {
      const P = painted, rest = () => new Promise((f) => setTimeout(f, 4));
      if (at >= 0) { await P.stand(at * 1000); for (let k = 0; P.busy() && k < 4000; k++) P.step(0), await rest(); }
      if (show) { let done; P.show(show).then(() => (done = true)); while (!done) P.step(0), await rest(); }
      if (weather) P.set({ weather });
      P.walk(!show, 6);
      from += at >= 0 ? P.where().along : 0;
      while (!show && P.where().along < from) { P.step(1 / 30); P.pose(1 / 30); while (P.busy()) { P.step(0); await rest(); } }
      P.walk(!still, pace);
      // (--act=FILE.js[,FILE.js...]: a film that is played: their text, one after the other, gets P and says what happens at `t` seconds into the film (less than 0 in the run-up): `return (t, dt) => ({ x, y, z, yaw, pitch } or nothing)`, where the camera then is, in the world's metres; the walk itself goes on
      // underneath as if it knew nothing of it. tools/strata-lab/painted/acts/)
      if (act) { const own = P.step, play = await new (Object.getPrototypeOf(async () => {}).constructor)("P", act)(P); let t = (skipped - before) / 30, us; P.step = (dt) => { if (us) Object.assign(P.eye, us); own(dt); t += dt; const e = P.eye, c = dt ? (P.cam1 = play(t, dt)) : P.cam1; us = { x: e.x, z: e.z, yaw: e.yaw, pitch: e.pitch }; c ? P.be({ further: 2.4, going: P.where().going ?? 1.15, ...c }) : P.be(); }; }
      // (--glide=11.7,12.33,-0.2: straight from one place of the day to another, so high (--up) and tilted so, in the time of the whole film with its run-up: two versions then have the very same camera. At 30x
      // the page's own turns part by a little from run to run, and one film laid against another shows that and nothing else)
      if (glide) {
        const [a, b, tilt] = glide, spots = [], far = (before / 30 + all) || 1; for (const km of [b, a]) { await P.stand(km * 1000); for (let k = 0; P.busy() && k < 4000; k++) P.step(0), await rest(); const o = P.origin(); spots.unshift({ x: P.eye.x + o.x, z: P.eye.z + o.z }); }
        if (weather) P.set({ weather });
        P.walk(true, pace); const [A, B] = spots, yaw = Math.atan2(B.x - A.x, B.z - A.z), own = P.step; let t = 0;
        P.step = (dt) => { own(dt); t += dt; const o = P.origin(), k = t / far, e = P.eye; e.x = A.x + (B.x - A.x) * k - o.x; e.z = A.z + (B.z - A.z) * k - o.z; e.yaw = yaw; e.pitch = tilt; e.up = high || 40; };
      }
      // (--path=FILE.json: the camera from point to point, evenly in time: [[x, y, z, yaw, pitch], ...] in the world's metres, so high above the sea. The very same in two versions, whatever the land does)
      if (path) { const own = P.step, day = at * 1000; let t = 0; P.step = (dt) => { own(dt); t += dt; const k = Math.min(0.99999, Math.max(0, (t - before / 30) / all)) * (path.length - 1), i = Math.floor(k), m = path[i].map((v, j) => v + (path[i + 1][j] - v) * (k - i)); P.be({ x: m[0], y: m[1], z: m[2], yaw: m[3], pitch: m[4], day, going: 1.35 * pace, further: 2.4 }); }; }
      if (up) (P.rise.t = 0), (P.rise.stay = 2);
      if (high) P.eye.up = high; // (not by `rise`: with the travelers there it goes down again by itself at a walk, and the film was one from the ground)
      if (call) P.life.clear(P.about().now), call === "feed" ? (P.life.next.feed = P.about().now) : P.life.come("feed", P.about(), call);
      // (a frame with nothing painted: the time, what drifts and what is chosen to be drawn go on as in any other)
      const dev = P.parts.dev(), style = P.style(), unpainted = () => { dev.run = style.draw = () => {}; P.draw(1 / 30); delete dev.run; delete style.draw; };
      // (a storm's sky takes a third of a second a frame without a card: while nothing is painted, only its clock goes on)
      for (let i = 0; i < before; i++) {
        P.step(1 / 30);
        const q = P.squall, skip = i < before - lead; /* (it comes up when we are under way and look along it: at the start the view turns, and it came from behind us) */ if (q?.running && weather === "storm" && i === 110) q.begin(P.eye.yaw, P.parts.light.dir, q.t); if (q && q.idle !== skip) { q.idle = skip; if (!skip) { const c = P.parts.cam.position; q.whole(c, P.under(), P.eye.yaw); } }
        skip ? unpainted() : P.draw(1 / 30);
        while (P.busy()) { P.step(0); await rest(); }
        if (i % 5 === 0) await rest();
      }
    }, [Number(opt("from", 0)), pace, args.includes("--still"), args.includes("--rise"), Number(opt("at", -1)), opt("weather", ""), opt("show", ""), 150 + skip, lead, Number(opt("up", 0)), opt("glide", "") ? opt("glide").split(",").map(Number) : null, count / fps, PATH, ACT, skip, opt("call", "")]);
    const wayRound = args.includes("--day") ? await page.evaluate(() => { const d = painted.round(118, 242); painted.say(0); painted.settle(); for (let k = 0; k < 12; k++) painted.draw(1 / 30); return d; }) : 0;
    for (let i = 0; i < count; i += 10) {
      const part = await page.evaluate(async ([n, i, all, whole]) => {
        const P = painted, c = document.getElementById("view"), out = [];
        for (let k = 0; k < n; k++) { if (whole) P.say((whole * (i + k)) / all), P.settle(); P.step(1 / 30); P.draw(1 / 30); while (P.busy()) { P.step(0); await new Promise((f) => setTimeout(f, 4)); } out.push(c.toDataURL("image/jpeg", 0.95).split(",")[1]); await new Promise((f) => setTimeout(f, 0)); }
        return out;
      }, [Math.min(10, count - i), i, count, wayRound]);
      for (const j of part) ff.stdin.write(Buffer.from(j, "base64")) || (await new Promise((f) => ff.stdin.once("drain", f)));
    }
    ff.stdin.end();
    await ended;
    console.log(file, since());
    // does anything leap from one frame to the next (woods gone, a house come)? Small grey pictures of all of them, each against the one before
    const W = 96, H = 54, raw = execFileSync("ffmpeg", ["-loglevel", "error", "-i", file, "-vf", `scale=${W}:${H},format=gray`, "-f", "rawvideo", "-"], { maxBuffer: 1 << 28 }), n = raw.length / (W * H), d = [];
    for (let i = 1; i < n; i++) { let s = 0; for (let k = 0; k < W * H; k++) s += Math.abs(raw[i * W * H + k] - raw[(i - 1) * W * H + k]); d.push(s / (W * H)); }
    const mid = [...d].sort((a, b) => a - b)[d.length >> 1] ?? 0, leaps = d.flatMap((v, i) => (v > 1.5 + 5 * mid && v > 3 * Math.max(d[i - 1] ?? 0, 0.2) ? [`${((i + 1) / fps).toFixed(1)} s (${v.toFixed(1)})`] : []));
    // (of a stretch it is only told: too short to say what is usual in it)
    tell(!leaps.length || opt("weather") === "storm" || args.some((a) => a.startsWith("--skip=")), `from one frame to the next the picture changes by ${mid.toFixed(2)} of 255 as a rule${leaps.length ? `; it leaps at ${leaps.slice(0, 8).join(", ")}${opt("weather") === "storm" ? " (lightning, if a flash)" : ""}` : ", and nowhere leaps"}`);
  }
  if (what.includes("test")) {
    // the page's own speed test (its button), and what it would keep
    console.log(await page.evaluate(async () => { await painted.test(); return document.getElementById("speed").textContent + "\n" + JSON.stringify(painted.tested); }), since());
  }
  if (what.includes("parts")) {
    await whole("parts");
    // what each part of a frame costs: the frame without it, against the whole (ms, and how many triangles are drawn in all passes)
    const r = await page.evaluate(async ([share]) => {
      const P = painted, gl = P.renderer.getContext(), px = new Uint8Array(4), L = P.parts.light, out = [], done = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      const run = (name) => {
        for (let i = 0; i < 6; i++) P.draw(1 / 30);
        done();
        const all = []; let cpu = 0;
        for (let k = 0; k < 9; k++) { const t = performance.now(); for (let i = 0; i < 8; i++) { const c = performance.now(); P.draw(1 / 30); cpu += performance.now() - c; } done(); all.push((performance.now() - t) / 8); }
        const s = P.stats(); out.push({ name, ms: all.sort((a, b) => a - b)[4], cpu: cpu / 72, tris: s.tris, calls: s.calls });
      };
      run("whole");
      const without = (name, off, on) => { off(); run("without " + name); on(); };
      const hide = (o) => [() => (o.visible = false), () => (o.visible = true)];
      without("grass", ...hide(P.parts.grass.group));
      without("trees", ...hide(P.wood().group));
      without("shrubs and rocks", ...hide(P.low().group));
      without("land", ...hide(P.parts.land.mesh));
      without("near shadows", () => (L.sun.castShadow = false), () => (L.sun.castShadow = true));
      const f = L.follow; without("far woods' shadows", () => (L.follow = function (e, w) { return f.call(this, e, w, false); }), () => (L.follow = f));
      const s = P.style(); if (s) { const m = s.mover.draw; without("the motion picture", () => (s.mover.draw = () => undefined), () => (s.mover.draw = m)); const d = s.draw; without("the brushes", () => (s.draw = () => ""), () => (s.draw = d)); }
      run("whole, again");
      return out;
    }, [1]);
    const w = r[0];
    for (const o of r) console.log(`${o.name.padEnd(30)} ${o.ms.toFixed(1).padStart(6)} ms (${(o.ms - w.ms).toFixed(1).padStart(5)}), of it the processor's ${o.cpu.toFixed(1)}; ${(o.tris / 1e6).toFixed(2)}M triangles, ${o.calls} calls`);
    console.log(since());
  }
  if (what.includes("same")) {
    await whole("same");
    const ways = opt("ways", "over=2 over=1").split(" "), out = opt("out", "");
    if (out) mkdirSync(dirname(resolve(out)), { recursive: true });
    for (const place of opt("at", opt("places", opt("place", "1"))).split(",")) {
      await page.evaluate(async ([p, at, turn]) => { await (at ? painted.stand(p * 1000) : painted.go(p)); painted.eye.yaw += (turn * Math.PI) / 180; }, [Number(place), !!opt("at", ""), Number(opt("turn", 0))]);
      for (const weather of opt("weather", "day").split(",")) {
        const held = opt("against", "") && `data:image/png;base64,${readFileSync(`${opt("against")}-${place}-${weather}-0.png`).toString("base64")}`;
        const r = await page.evaluate(async ([ways, weather, pics, birds, held, still]) => {
          const P = painted, c = document.getElementById("view"), [W, H] = [c.width, c.height], t = document.createElement("canvas");
          (t.width = W), (t.height = H);
          const g = t.getContext("2d", { willReadFrequently: true }), x0 = P.eye.x, z0 = P.eye.z, yaw = P.eye.yaw, res = [];
          P.set({ weather });
          // the same moment: twelve frames of a walk, come to a stop for the last six
          const at = (side) => { P.eye.x = x0; P.eye.z = z0; P.eye.yaw = yaw + side; if (birds) { P.life.clear(12); P.life.n = 1; /* (the same ones each time) */ for (const h of ["stream", "circle", "skein"]) P.life.come(h, { ...P.about(), now: 12 }, h === "skein" ? "goose" : undefined); } P.set({ time: 20 }); P.pose(1e3); P.parts.light.storm?.whole(P.renderer, 20); P.style().resize(W, H, true); for (let i = 0; i < 6; i++) P.draw(1 / 30); g.drawImage(c, 0, 0); return g.getImageData(0, 0, W, H).data; };
          const apart = (a, b) => { const n = 60, s = Math.ceil(W / n), m = Math.ceil(H / s), B = new Float64Array(n * m); let sum = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, d = Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]); sum += d; B[((y / s) | 0) * n + ((x / s) | 0)] += d; }
            let k = 0; for (let i = 0; i < B.length; i++) if (B[i] > B[k]) k = i; return { mean: sum / (3 * W * H), worst: B[k] / (3 * s * s), where: [((k % n) + 0.5) / n, (((k / n) | 0) + 0.5) / m] }; };
          const walks = () => { const s = P.style(), d = s.draw; let f = [0, 0]; s.draw = function (x, o) { return d.call(this, x, { ...o, flicker: true }); }; for (let i = 0; i < 12; i++) { P.eye.x = x0 + Math.sin(yaw) * 0.27 * i; P.eye.z = z0 + Math.cos(yaw) * 0.27 * i; P.draw(1 / 30); if (i > 5) f = f.map((v, k) => v + s.flicker[k] / 6); } s.draw = d; return f; };
          let first;
          if (held) { const im = new Image(); im.src = held; await im.decode(); if (im.width !== W || im.height !== H) throw new Error(`that picture is ${im.width}x${im.height}`); g.drawImage(im, 0, 0); first = g.getImageData(0, 0, W, H).data; }
          for (const [i, w] of ways.entries()) {
            P.tune(Object.fromEntries(w.split(",").map((o) => [o.split("=")[0], Number(o.split("=")[1])])));
            const a = at(0);
            res[i] = first ? apart(first, a) : {};
            if (pics) res[i].png = c.toDataURL("image/png");
            if (!first) (first = a), (res[i] = { ...apart(a, at((Math.atan(Math.tan(P.parts.cam.fov * Math.PI / 360) * W / H) / W))), png: res[i].png });
            res[i].flicker = still ? [0, 0] : walks();
          }
          P.eye.x = x0; P.eye.z = z0; P.eye.yaw = yaw;
          return res;
        }, [ways, weather, !!out, args.includes("--birds"), held, args.includes("--still")]);
        console.log(`place ${place}, ${weather} (${since()}):`);
        for (const [k, w] of ways.entries()) {
          const o = r[k];
          if (o.png) writeFileSync(`${out}-${place}-${weather}-${k}.png`, Buffer.from(o.png.split(",")[1], "base64"));
          console.log(`  ${w.padEnd(24)} ${k || held ? "" : "against itself half a point to the side: "}mean ${o.mean.toFixed(2)}, worst square ${o.worst.toFixed(1)} at ${o.where.map((v) => v.toFixed(2)).join(", ")}; walking it flickers ${o.flicker.map((v) => v.toFixed(2)).join(", steadied ")}`);
        }
      }
    }
  }
  if (what.includes("hops")) {
    await whole("hops");
    // (on and back by the buttons beside the day's bar: is one where one asked to be, and is anything to be seen of what is laid after that?)
    for (const place of opt("places", "2,4").split(",").map(Number)) {
      const rows = await page.evaluate(async ([place, steps]) => {
        const P = painted, c = document.getElementById("view"), t = document.createElement("canvas"), rest = () => new Promise((f) => setTimeout(f, 2)), [W, H] = [(t.width = c.width), (t.height = c.height)], g = t.getContext("2d", { willReadFrequently: true }), B = 16, rows = [];
        const pic = () => { const yaw = P.eye.yaw; P.set({ time: 20 }); P.eye.yaw = yaw; P.pose(1e3); P.style().resize(W, H, true); for (let i = 0; i < 6; i++) P.draw(1 / 30); g.drawImage(c, 0, 0); return g.getImageData(0, 0, W, H).data; },
          settle = async () => { for (let k = 0; (P.completing() || P.busy() || k < 200) && k < 20000; k++) { P.step(0); if (k % 4 === 0) await rest(); } };
        await P.go(place);
        await settle();
        // (onto the way: a place's own view may be a metre or two beside it)
        await P.seek(P.day());
        await settle();
        // (back where we have been it must look as it did, the light too)
        const been = new Map([[`${P.day().toFixed(0)} ${P.eye.yaw.toFixed(3)}`, pic()]]), start = c.toDataURL();
        for (const by of steps) {
          const to = P.day() + by, t0 = performance.now(), n = P.goings().length;
          await P.seek(to);
          const took = performance.now() - t0, last = P.goings().at(-1), off = P.day() - to, a = pic(), pa = c.toDataURL();
          await settle();
          const b = pic(), d = [];
          let sum = 0;
          for (let i = 0; i < a.length; i++) sum += Math.abs(a[i] - b[i]);
          for (let y = 0; y + B <= H; y += B) for (let u = 0; u + B <= W; u += B) { let s = 0; for (let v = 0; v < B; v++) for (let q = 0; q < B; q++) { const k = ((y + v) * W + u + q) * 4; s += b[k] + b[k + 1] + b[k + 2] - a[k] - a[k + 1] - a[k + 2]; } d.push([Math.abs(s) / (3 * B * B), u / W, y / H]); }
          d.sort((p, q) => q[0] - p[0]);
          const at = `${P.day().toFixed(0)} ${P.eye.yaw.toFixed(3)}`, was = been.get(at);
          let again;
          if (was) { again = 0; for (let i = 0; i < b.length; i++) again += Math.abs(was[i] - b[i]) / (3 * W * H); }
          been.set(at, b);
          rows.push({ again, by, off, took, hop: last.hop !== undefined && P.goings().length > n, km: P.day() / 1000, mean: sum / (3 * W * H), worst: d[0], shows: d.filter((v) => v[0] > 8).length / d.length, aim: P.aim(), pics: [pa, c.toDataURL(), start] });
        }
        return rows;
      }, [place, opt("steps", "100,100,-300,1000,-100").split(",").map(Number)]);
      rows.forEach((r, i) => {
        tell(!(r.again > 0.6) && Math.abs(r.off) < 25 && r.aim === undefined && r.shows < 0.002 && r.worst[0] < 14, `${r.by > 0 ? "+" : ""}${r.by} m to ${r.km.toFixed(2)} km (${r.off.toFixed(0)} m off): ${r.hop ? "a step" : "gone to as a place"}, ${(r.took / 1000).toFixed(1)} s; what is laid after changes the picture by ${r.mean.toFixed(2)} of 255, the worst patch by ${r.worst[0].toFixed(0)} (at ${r.worst.slice(1).map((v) => v.toFixed(2)).join(", ")})${r.again === undefined ? "" : `; ${r.again.toFixed(2)} from how it was here before`}`);
        if (opt("out", "")) r.pics.forEach((p, k) => writeFileSync(`${opt("out")}-${place}-${i}-${k}.png`, Buffer.from(p.split(",")[1], "base64")));
      });
    }
    console.log(since());
  }
  if (what.includes("mended")) {
    await whole("mended");
    // (what was only sketched for the first picture is laid in full where it lies, the nearest first: how soon, and is it then to the last bit what a laying of all of it gives, the picture behind us too?
    // --next: at the next place, that was laid beforehand)
    for (const place of opt("places", "2").split(",").map(Number)) {
      const r = await page.evaluate(async ([place, next]) => {
        const P = painted, G = P.parts.grids, c = document.getElementById("view"), t = document.createElement("canvas"), rest = () => new Promise((f) => setTimeout(f, 1)), [W, H] = [(t.width = c.width), (t.height = c.height)], g = t.getContext("2d", { willReadFrequently: true });
        const pic = () => { P.set({ time: 20 }); P.pose(1e3); P.style().resize(W, H, true); for (let i = 0; i < 6; i++) P.draw(0); g.drawImage(c, 0, 0); return g.getImageData(0, 0, W, H).data; };
        await P.go(place);
        let readied = 0;
        if (next) {
          P.quiet(true);
          const t0 = performance.now();
          while (!P.foreDone() && performance.now() - t0 < 100000) { P.step(1 / 30); await rest(); }
          readied = P.foreDone() ? performance.now() - t0 : -1;
          P.quiet(false);
          await P.go((place + 1) % P.places().length);
        }
        const t0 = performance.now(), row = Math.floor((P.where().z - G.now[0].spec.z0) / 256), at = {}, lies0 = P.lies();
        for (let k = 0; (P.completing() || P.busy()) && k < 30000; k++) {
          P.step(0); if (k % 3 === 0) await rest();
          const [f, m] = P.sketchy(), sec = (performance.now() - t0) / 1000;
          if (!at.by && !/1/.test(f.slice(Math.max(0, row - 1), row + 2))) at.by = sec;
          if (!at.fine && !/1/.test(f)) at.fine = sec;
          if (!at.all && !/1/.test(f + m)) at.all = sec;
        }
        at.end = (performance.now() - t0) / 1000;
        const yaw = P.eye.yaw, look = () => [0, 3.14, -1.6].map((a) => { P.eye.yaw = yaw + a; P.quiet(true); for (let i = 0; i < 60; i++) P.draw(0); P.quiet(false); const v = pic(); P.eye.yaw = yaw; return v; }),
          keep = () => [0, 1].map((gi) => ({ h: G.now[gi].heights.slice(), n: G.now[gi].nrm.slice(), k: G.now[gi].kinds.slice(), p: G.now[gi].pools.slice(), off: G.now[gi].off.map((o) => o.slice()), at: `${G.now[gi].spec.x0} ${G.now[gi].spec.z0}` })),
          stand = () => [P.wood(), P.low()].map((w) => { const s = new Set(); for (let i = 0; i < w.T.length; i += 6) s.add(Array.from(w.T.subarray(i, i + 6)).join()); return s; });
        P.parts.light.noWood = true;
        P.parts.light.turn(9); // (the hills' new shadows come in over three seconds)
        const a = keep(), A = stand(); for (let k = 0; k < 60; k++) P.step(0), await rest();
        // (as on a phone: what stands far off is drawn as pictures, and those are taken as they are first needed, one kind in a frame)
        if (P.wood().cards) for (let k = 0; k < 8; k++) look();
        const pa = look();
        // (where it lies, and not round where we stand: the middle land stays as it is when the next place is less than 5 km off, and was held against another square of land)
        for (const gi of [0, 1]) { const { x0, z0, cell, n } = G.now[gi].spec, p = P.lay(gi, x0 + (cell * n) / 2, z0 + (cell * n) / 2); let on = true; p.then(() => (on = false)); while (on) { P.step(0); await rest(); } }
        const b = keep(), B = stand(), pb = look();
        P.parts.light.noWood = false;
        const other = (x, y) => { let n = 0; for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) n++; return n; };
        return { km: P.day() / 1000, at, lies0, readied, same: a.map((q, i) => q.at === b[i].at), land: a.map((q, i) => ["h", "n", "k", "p"].map((k) => other(q[k], b[i][k])).concat(q.off.map((o, j) => other(o, b[i].off[j])))), stand: A.map((q, i) => [q.size, B[i].size, [...q].filter((k) => !B[i].has(k)).length]), pics: pa.map((v, i) => { let m = 0, n = 0; for (let k = 0; k < v.length; k++) { const d = Math.abs(v[k] - pb[i][k]); if (d > m) m = d; if (d > 8) n++; } return [m, n]; }) };
      }, [place, args.includes("--next")]);
      const sec = (v) => (v === undefined ? "at once" : `after ${v.toFixed(1)} s`);
      tell(r.same.every(Boolean) && r.land.flat().every((n) => !n) && r.stand.every(([a, b, c]) => a === b && !c) && r.pics.every(([, n]) => n === 0), `${r.km.toFixed(1)} km${r.readied ? ` (${r.readied > 0 ? `laid in full beforehand in ${(r.readied / 1000).toFixed(0)} s; on coming: ${r.lies0}` : "it was not laid in full beforehand"})` : ""}: the land within 256 m in full ${sec(r.at.by)}, all of the fine land ${sec(r.at.fine)}, the middle too ${sec(r.at.all)}, its hills' shadows after ${r.at.end.toFixed(1)}; against a laying of all of it: numbers that differ ${JSON.stringify(r.land)}, trees and low things ${JSON.stringify(r.stand)}, the picture ahead, behind and to the left ${JSON.stringify(r.pics)}`);
    }
    console.log(since());
  }
  if (what.includes("own")) {
    await whole("own");
    // (pops in the walker's own view, on the page as it is, walking its own way: at each step the new view is drawn with everything as it was a frame ago, and again as the page has it now. Whatever differs is
    // not the view: something came, went, or took another shape at once. `onward` looks on from behind, and has to switch off for that much of what can pop: the owner saw it, and that did not, 2026-12-24.
    // Whose it is: the same two pictures without sharp shadows, trees, low things, grass. The wind, the beasts, birds and what drifts in the air are still. --patient, as on the page; --pace= --s=seconds)
    const r = await page.evaluate(async ([at, pace, secs, show, long]) => {
      const P = painted, L = P.parts.light, cam = P.parts.cam, dev = P.parts.dev(), R = P.renderer, scene = P.wood().group.parent, W = dev.out.width, H = dev.out.height, st = P.style(), B = Math.round(W / 80), X = Math.floor(W / B), Y = Math.floor(H / B), rest = (ms) => new Promise((f) => setTimeout(f, ms)), out = [], shade = L.sun.shadow,
        ways = [["all", () => {}, () => {}], ["sharp", () => (shade.intensity = 0), () => (shade.intensity = 1)], ["trees", () => (P.wood().group.visible = false), () => (P.wood().group.visible = true)], ["low", () => (P.low().group.visible = false), () => (P.low().group.visible = true)], ["grass", () => (P.parts.grass.group.visible = false), () => (P.parts.grass.group.visible = true)]].slice(0, long ? 1 : 5),
        take = () => { const dirty = R.shadowMap.needsUpdate; R.shadowMap.needsUpdate = false; const o = ways.map(([, off, on]) => { off(); dev.run(R, scene, cam); on(); const f = new Uint8Array(W * H * 4); R.readRenderTargetPixels(dev.out, 0, 0, W, H, f); return f; }); R.shadowMap.needsUpdate = dirty; return o; },
        jumps = (a, b) => { const h = []; for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) { let s = 0; for (let j = 0; j < B; j++) for (let i = 0; i < B; i++) { const k = ((y * B + j) * W + x * B + i) * 4; s += Math.abs(a[k] - b[k]) + Math.abs(a[k + 1] - b[k + 1]) + Math.abs(a[k + 2] - b[k + 2]); } s /= 3 * B * B; if (s > 5) h.push([x, y, s]); } return h; },
        url = (f) => { const c = document.createElement("canvas"), im = new ImageData(W, H); c.width = W; c.height = H; for (let y = 0; y < H; y++) for (let x = 0; x < W * 4; x++) im.data[y * W * 4 + x] = x % 4 === 3 ? 255 : f[(H - 1 - y) * W * 4 + x]; c.getContext("2d").putImageData(im, 0, 0); return c; };
      // (no wind at all: a step sets it, and only a drawing stills it for a check, so that one of the two pictures had wind and the other none)
      { const set = L.set.bind(L); L.set = (w, sun, storm) => set({ ...w, wind: 0 }, sun, storm); }
      for (const km of at) {
        P.herds.on = false; await P.stand(km * 1000); P.herds.clear(); P.life.next = { stream: 1e9, skein: 1e9, circle: 1e9, flush: 1e9 }; for (const f of P.life.flocks) f.mesh.visible = false; P.wood().leaves.mesh.visible = false;
        for (let k = 0; (P.busy() || k < 60) && k < 6000; k++) P.step(0), await rest(1);
        P.calm(true); for (let k = 0; k < 6; k++) P.draw(1 / 30); st.was ??= st.draw; const paint = st.draw; st.draw = () => ""; P.walk(true, pace);
        for (let k = 0; k < 45; k++) { P.step(1 / 30); P.draw(1 / 30); await rest(4); }
        const o = { km, name: document.getElementById("place").textContent, frames: 0, skipped: 0, lit: 0, by: Object.fromEntries(ways.map(([n]) => [n, 0])), hit: 0, worst: [], each: [] }, from = P.where().day; let took = 0;
        for (let n = 0; n < secs * 30; n++) {
          const t = performance.now(), was = { ...P.origin() }, lists = [P.wood().was, P.low().was].map((q) => `${q.x} ${q.z}`).join(), use = L.woodAt.map((q) => q.use).join(), notes = P.notes.length;
          P.step(1 / 30); const now = P.origin();
          if (now.x !== was.x || now.z !== was.z) { P.draw(1 / 30); o.skipped++; continue; }
          const lit = L.flash.intensity; P.pose(1 / 30); const p = cam.position.clone(), q = cam.quaternion.clone(), a = take();
          P.draw(1 / 30); const p1 = cam.position.clone(), q1 = cam.quaternion.clone(); cam.position.copy(p); cam.quaternion.copy(q); cam.updateMatrixWorld(); const b = take(); cam.position.copy(p1); cam.quaternion.copy(q1); cam.updateMatrixWorld();
          // (lightning is meant to come at once)
          if (Math.abs(L.flash.intensity - lit) > 0.004) { o.lit++; continue; }
          const hits = ways.map(([n], i) => { const h = jumps(a[i], b[i]); o.by[n] += h.length; return h; }), h = hits[0]; o.frames++; o.each.push(h.length); if (h.length) o.hit++;
          if (h.length) { const why = [[P.wood().was, P.low().was].map((q) => `${q.x} ${q.z}`).join() !== lists && "chosen anew", L.woodAt.map((q) => q.use).join() !== use && "far shadows anew", ...P.notes.slice(notes).map((q) => q.what)].filter(Boolean).join("+");
            const e = { n: h.length, s: Math.max(...h.map((q) => q[2])), at: P.where().day, why, x: Math.min(...h.map((q) => q[0])), y: Math.min(...h.map((q) => q[1])), x1: Math.max(...h.map((q) => q[0])), y1: Math.max(...h.map((q) => q[1])), without: hits.slice(1).map((q) => q.length) };
            if (o.worst.length < 10 || e.n > o.worst[o.worst.length - 1].n) { if (show) { const [c, d] = [url(a[0]), url(b[0])], q = document.createElement("canvas"); q.width = 2 * W + 8; q.height = H; const g = q.getContext("2d"); g.drawImage(c, 0, 0); g.drawImage(d, W + 8, 0); g.strokeStyle = "red"; g.lineWidth = 2; for (const [x, y] of h) for (const z of [0, W + 8]) g.strokeRect(z + x * B, H - (y + 1) * B, B, B); e.url = q.toDataURL("image/jpeg", 0.85); } o.worst.push(e); o.worst.sort((i, j) => j.n - i.n); o.worst.length = Math.min(10, o.worst.length); } }
          took += performance.now() - t; await rest(Math.max(0, 33 - (performance.now() - t)));
        }
        P.walk(false); P.calm(false); st.draw = paint; o.gone = P.where().day - from; o.took = took / Math.max(1, o.frames); out.push(o);
      }
      return out;
    }, [opt("at", "11.3").split(",").map(Number), pace, Number(opt("s", 6)), !!opt("out", ""), args.includes("--long")]);
    for (const o of r) {
      const all = o.by.all;
      if (!(o.gone > 1)) tell(false, `${o.name}: it did not walk on (the day ends there?), so this says nothing: choose another place`); else tell(!all, `${o.name}, ${o.gone.toFixed(0)} m on at ${pace}x: ${all} squares of 1/80 of the width jump, in ${o.hit} of ${o.frames} frames${o.skipped ? ` (${o.skipped} not looked at)` : ""}${o.lit ? ` (and ${o.lit} with lightning, left out)` : ""}; ${o.took.toFixed(0)} ms a frame${all && o.by.sharp !== undefined ? `; without sharp shadows ${o.by.sharp}, without trees ${o.by.trees}, without low things ${o.by.low}, without grass ${o.by.grass}` : ""}`);
      for (const [i, e] of o.worst.entries()) { console.log(`     ${e.n} squares, by ${e.s.toFixed(0)} at most, at ${(e.at / 1000).toFixed(3)} km, x ${e.x}-${e.x1}, up ${e.y}-${e.y1}; ${e.without.length ? `without sharp, trees, low, grass: ${e.without.join(", ")}; ` : ""}${e.why || "by itself"}`); if (e.url) writeFileSync(`${opt("out")}-${o.km}-${i}.jpg`, Buffer.from(e.url.split(",")[1], "base64")); }
    }
    console.log(since());
  }
  if (what.includes("behind")) {
    await whole("behind");
    // (walking on, or going up as by the E key, does anything come late from behind a hill, or for want of its shape? What the eye has a clear line to and is in no list, frame by frame, and what should be
    // seen in full in a version that is not made yet. By count, nothing drawn, in time as it passes: --patient, as on the page. `--ways=1,6,30,up7,up30`: paces, and metres a second straight up. `--lay`: new land comes in
    // meanwhile; give it `--s=35` in software)
    for (const km of opt("at", "31.9,14.2,27.7").split(",").map(Number)) {
      const cdp = args.includes("--profile") && (await profiler(page));
      const r = await page.evaluate(async ([km, ways, secs, wrong, lay]) => {
        const P = painted, cam = P.parts.cam, e = P.eye, G = P.parts.grids, two = [["tree", P.wood()], ["low", P.low()]], out = [], rest = (ms) => new Promise((f) => setTimeout(f, ms)), TOLD = 9, tan = Math.tan(Math.atan(Math.tan((cam.fov * Math.PI) / 360) * cam.aspect)), PT = 1303.7 * P.fine();
        // (does it see a fault when there is one? --wrong=30: things are taken for hidden though their tops stand 30 m over the hill)
        if (wrong) { const h = P.horizon, was = h.hides.bind(h); h.hides = (x, z, r, top, stay) => was(x, z, r, top - wrong, stay); }
        for (const way of ways) {
          const up = way.startsWith("up") ? Number(way.slice(2)) : 0;
          e.up = 1.7; await P.stand(km * 1000);
          for (let k = 0; (P.busy() || k < 100) && k < 6000; k++) P.step(0), await rest(1);
          P.quiet(true); for (let k = 0; k < 40; k++) P.draw(0);
          if (!up) P.walk(true, Number(way));
          // (--lay: the fine land is laid anew meanwhile, some way on, and whatever stands is handed over with it. For a frame or some the lists then still number things as the old land did, while the new ones are being
          // made; what is drawn is as it was. So in those frames a thing is looked for by where it stands, in what is on the screen)
          let laid = lay ? 0 : -1; if (lay) { const w = P.where(); void P.lay(0, w.x + 420, w.z + 420).then(() => (laid = 1)); }
          const known = new Map(two.map(([name, w]) => [name, w.T])), at = (v) => Math.round(v * 2);
          const r = { way, handed: 0, frames: 0, late: 0, most: 0, tall: 0, what: "", lack: 0, lacks: 0, longest: 0 }, from = P.where().day, F = Math.round(up ? (58 / up + 1) * 30 : secs * 30);
          for (let f = 0; f < F; f++) {
            const t = performance.now();
            if (up) e.up = Math.min(60, e.up + up / 30);
            P.step(1 / 30); P.draw(1 / 30); r.longest = Math.max(r.longest, performance.now() - t); r.frames++;
            const X = e.x, Z = e.z, Y = cam.position.y, o = P.origin(), fx = Math.sin(e.yaw), fz = Math.cos(e.yaw); let n = 0;
            for (const [name, w] of two) {
              const have = new Set(), fresh = known.get(name) !== w.T; for (const k of w.kinds.values()) for (const m of k.meshes) for (const q of m?.list ?? []) have.add(q);
              if (fresh && !w.again && !w.job) known.set(name, w.T);
              const shown = fresh && (w.again || w.job) ? new Set() : undefined;
              if (shown) { r.handed++; for (const k of w.kinds.values()) for (const m of k.meshes) if (m && m.mesh.visible) { const A = m.g.getAttribute("stand").array; for (let i = 0; i < m.g.instanceCount * 4; i += 4) for (const p of [-0.1, 0.1]) for (const q of [-0.1, 0.1]) shown.add(`${at(A[i] + w.ox + p)} ${at(w.oz - A[i + 2] + q)}`); } }
              const far = name === "low" ? 120 : 1200;
              for (const list of w.tiles.values()) {
                const c = list[0]; if (c === undefined || Math.abs(w.T[c * 6] - w.ox - X) > far + 64 || Math.abs(w.T[c * 6 + 2] - w.oz - Z) > far + 64) continue;
                for (const q of list) {
                  if (shown ? shown.has(`${at(w.T[q * 6])} ${at(w.T[q * 6 + 2])}`) : have.has(q)) continue;
                  const x = w.T[q * 6] - w.ox - X, z = w.T[q * 6 + 2] - w.oz - Z, d = Math.hypot(x, z), a = x * fx + z * fz, h = w.told[q * TOLD];
                  if (d > far || d < 4 || a < 3 || Math.abs(x * fz - z * fx) > a * tan || !w.kinds.get(w.told[q * TOLD + 8])?.meshes.some(Boolean) || (name === "low" && d > w.reach[2] * w.told[q * TOLD + 4] * 0.6)) continue;
                  // (how much of it stands over what lies between, in points of the picture)
                  const top = (w.T[q * 6 + 1] + h - Y) / d, foot = (w.T[q * 6 + 1] - Y) / d; let ridge = -1e9;
                  if ((top - foot) * PT < 4) continue;
                  for (let s = 4; s < d * 0.985 && ridge < top; s += Math.max(2, s * 0.02)) ridge = Math.max(ridge, (G.height(X + o.x + (x * s) / d, Z + o.z + (z * s) / d) - Y) / s);
                  const seen = (top - Math.max(ridge, foot)) * PT; if (seen < 3) continue;
                  n++; if (seen > r.tall) (r.tall = seen), (r.what = `${name} ${w.T[q * 6 + 4]} at ${d.toFixed(0)} m, ${P.where().up.toFixed(0)} m up`);
                }
              }
            }
            if (n) r.late++, (r.most = Math.max(r.most, n));
            const lacks = P.wood().lacks + P.low().lacks; if (lacks) r.lack++, (r.lacks = Math.max(r.lacks, lacks));
            // (which, by its number, how many stand here, and which of its shapes and versions are not there; since when; and what is still being made)
            if (lacks && !r.missing) r.missing = `from frame ${f}: ` + two.flatMap(([n, w]) => { const here = new Map(), all = w.whole ? 2 : 3; for (let i = 4; i < w.T.length; i += 6) here.set(w.T[i], (here.get(w.T[i]) ?? 0) + 1); return [...here].flatMap(([k, c]) => { const no = []; for (let q = 0; q < w.seeds; q++) for (let l = 0; l < all; l++) if (!w.kinds.get(k * w.seeds + q)?.meshes[l]) no.push(`${q}/${l}`); return no.length ? [`${n} ${k}, ${c} of them, without ${no.length === w.seeds * all ? "any" : no.join(" ")}`] : []; }); }).join("; ") + `; waiting ${JSON.stringify(P.waits?.())}`;
            await rest(Math.max(0, 33 - (performance.now() - t)));
          }
          r.laid = laid; P.walk(false); P.quiet(false); e.up = 1.7; r.gone = P.where().day - from; out.push(r);
          while (laid === 0) P.step(0), await rest(2);
        }
        return { out, where: document.getElementById("place").textContent };
      }, [km, opt("ways", "1,6,30,up7,up30").split(","), Number(opt("s", 8)), Number(opt("wrong", 0)), args.includes("--lay")]);
      if (cdp) await functions(cdp);
      for (const o of r.out) if (!o.way.startsWith("up") && !(o.gone > 1)) tell(false, `${r.where}, ${km} km, on at ${o.way}x: it did not walk on (the day ends there?), so this says nothing: choose another place`); else tell(!o.late && !o.lack, `${r.where}, ${o.way.startsWith("up") ? `up by ${o.way.slice(2)} m a second` : `on at ${o.way}x, ${o.gone.toFixed(0)} m`}: in ${o.late} of ${o.frames} frames something in plain sight is in no list${o.late ? `, ${o.most} at most (the most to be seen ${o.tall.toFixed(0)} points: ${o.what})` : ""}; in ${o.lack} a shape was not made yet${o.lack ? `, ${o.lacks} at most (${o.missing})` : ""};${o.handed ? ` handed over to new land in ${o.handed} of them;` : ""}${o.laid === 0 ? " (the new land was not ready in this time: --s=30)" : ""} the longest frame took the processor ${o.longest.toFixed(1)} ms`);
    }
    console.log(since());
  }
  if (what.includes("turns")) {
    await whole("turns");
    // (the view turned quickly, as a drag of the mouse does it, on the spot: what should be in the picture, or throw a sharp shadow and stands in it, and is in no list, frame by frame? By count, nothing drawn.
    // It comes a frame or more late then, and pops in. Run with --patient, as on the page: without it all is chosen at once)
    if (!args.includes("--patient")) console.log("(without --patient nothing can come late)");
    for (const place of opt("at", "27.7,13.6").split(",").map(Number)) {
      const r = await page.evaluate(async ([km, speeds]) => {
        const P = painted, cam = P.parts.cam, e = P.eye, L = P.parts.light, two = [["trees", P.wood()], ["low", P.low()]], out = [], rest = (ms) => new Promise((f) => setTimeout(f, ms)), TOLD = 9;
        await P.stand(km * 1000);
        for (let k = 0; (P.busy() || k < 100) && k < 6000; k++) P.step(0), await rest(1);
        P.quiet(true);
        const half = Math.atan(Math.tan((cam.fov * Math.PI) / 360) * cam.aspect), tan = Math.tan(half), points = (h, d) => (h / d) * 1303.7 * P.fine(), sun = L.dir, flat = Math.hypot(sun.x, sun.z), sx = sun.x / flat, sz = -sun.z / flat, NEAR = L.near, yaw0 = e.yaw;
        for (const speed of speeds) {
          e.yaw = yaw0;
          for (const [, w] of two) w.again = true;
          for (let k = 0; k < 40; k++) P.draw(0);
          const r = { speed, frames: 0, late: 0, trees: 0, low: 0, tall: 0, near: 1e9, dark: 0, longest: 0 }, missing = new Map();
          for (let f = 0; f < Math.min(60, Math.round((3.1 / speed) * 30)); f++) {
            e.yaw += speed / 30;
            const t = performance.now(); P.draw(1 / 30); r.longest = Math.max(r.longest, performance.now() - t);
            await rest(8); r.frames++;
            const fx = Math.sin(e.yaw), fz = Math.cos(e.yaw), n = { trees: 0, low: 0 }; let dark = 0;
            for (const [name, w] of two) {
              const have = new Set(), cast = new Set();
              for (const k of w.kinds.values()) { for (const m of k.meshes) { for (const q of m?.list ?? []) have.add(q); for (const q of m?.cast?.list ?? []) cast.add(q); } for (const q of k.caster?.list ?? []) cast.add(q); }
              const far = name === "low" ? 120 : 900;
              for (const list of w.tiles.values()) for (const q of list) {
                const x = w.T[q * 6] - w.ox - e.x, z = w.T[q * 6 + 2] - w.oz - e.z, d = Math.hypot(x, z), a = x * fx + z * fz, h = w.told[q * TOLD];
                if (d > far || d < 4 || a < 3 || Math.abs(x * fz - z * fx) > a * tan) continue;
                // (what goes with the distance is no loss, nor what no shape is there for yet, nor what a hill hides)
                if (!w.kinds.get(w.told[q * TOLD + 8])?.meshes.some(Boolean) || (name === "low" && d > w.reach[2] * w.told[q * TOLD + 4] * 0.6)) continue;
                if (!have.has(q) && points(h, d) > 4 && !P.horizon.hides(x, z, 1, w.T[q * 6 + 1] + h, 0)) n[name]++, (r.tall = Math.max(r.tall, points(h, d))), (r.near = Math.min(r.near, d));
                const dx = x - fx * NEAR * 0.72, dz = z - fz * NEAR * 0.72;
                if (d < 80 && !cast.has(q) && Math.abs(dx * sz - dz * sx) < NEAR * 0.95 && Math.abs(dx * sx + dz * sz) * sun.y < NEAR * 0.8) dark++;
              }
            }
            if (n.trees + n.low + dark) r.late++;
            r.trees = Math.max(r.trees, n.trees); r.low = Math.max(r.low, n.low); r.dark = Math.max(r.dark, dark);
          }
          out.push(r);
        }
        e.yaw = yaw0;
        for (const [, w] of two) w.again = true;
        P.quiet(false);
        return { out, where: document.getElementById("place").textContent };
      }, [place, opt("speeds", "1,2,3").split(",").map(Number)]);
      for (const o of r.out) tell(!o.late, `${r.where}, turning by ${o.speed} a second: in ${o.late} of ${o.frames} frames something is missing${o.late ? `, at most ${o.trees} trees and ${o.low} low things in view (the tallest ${o.tall.toFixed(0)} points, the nearest ${o.near < 1e9 ? `${o.near.toFixed(0)} m off` : "none"}), and the sharp shadows of ${o.dark} that are` : ""}; the longest frame took the processor ${o.longest.toFixed(1)} ms`);
    }
    console.log(since());
  }
  if (what.includes("costs")) {
    await whole("costs");
    // (does what is always kept for "Mark a problem" cost anything? The walk with it and without, by turns, each frame waited for)
    const r = await page.evaluate(async ([at, n, turns]) => {
      const P = painted, gl = P.renderer.getContext(), px = new Uint8Array(4), done = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px), rest = () => new Promise((f) => setTimeout(f, 0)), on = [], off = [], own = [[], []];
      await P.stand(at * 1000);
      for (let k = 0; (P.completing() || P.busy()) && k < 9000; k++) P.step(0), await rest();
      P.walk(true, 6);
      let t0 = 1000;
      const frame = async (keep, into) => { const t = performance.now(); P.step(1 / 30); P.draw(1 / 30); if (keep) { const a = performance.now(), pics = P.recorder.taken().pics.at(-1)?.t; P.recorder.frame((t0 += 1000 / 30), 1 / 30, []); own[+(P.recorder.taken().pics.at(-1)?.t !== pics)].push(performance.now() - a); } done(); into?.push(performance.now() - t); await rest(); };
      for (let k = 0; k < n; k++) await frame(k % 2);
      for (let q = 0; q < turns * 2; q++) for (let k = 0; k < n; k++) await frame(q % 2, k > 3 ? (q % 2 ? on : off) : undefined);
      P.walk(false);
      const at1 = (l, k) => l.sort((a, b) => a - b)[Math.floor((l.length - 1) * k)] ?? 0;
      return { on: [0.5, 0.95, 0.99, 1].map((k) => at1(on, k)), off: [0.5, 0.95, 0.99, 1].map((k) => at1(off, k)), own: own.map((l) => [at1(l, 0.5), at1(l, 1), l.length]), n: on.length };
    }, [Number(opt("at", 27.7)), Number(opt("n", 60)), Number(opt("turns", 5))]);
    const l = (a) => a.map((v) => v.toFixed(1)).join(", ");
    tell(r.on[0] < r.off[0] + 0.5 && r.on[2] < r.off[2] + 3, `${opt("w", 480)}x${opt("h", 270)}, ${r.n} frames each way: half, 95 and 99 in 100, the longest: with the recording ${l(r.on)} ms, without ${l(r.off)}; its own work ${r.own[0][0].toFixed(2)} ms (${r.own[0][1].toFixed(1)} at most), where it keeps a picture ${r.own[1][0].toFixed(2)} (${r.own[1][1].toFixed(1)})`);
  }
  if (what.includes("record")) {
    // (a recording as the page makes it, for a check of `replay`: --at=27.7 --s=5 --pace=6 --out=DIR; --turn=0.5: turning meanwhile, radians a second)
    const r = await page.evaluate(async ([km, s, pace, turn, jump]) => {
      const P = painted, rest = () => new Promise((f) => setTimeout(f, 3));
      await P.stand(km * 1000);
      for (let k = 0; (P.completing() || P.busy()) && k < 9000; k++) P.step(0), await rest();
      P.walk(true, pace);
      let seen = P.notes.length;
      // (--jump=13.6: after a third of the time, there)
      for (let k = 0; k < s * 30; k++) { if (jump && k === s * 10) await P.stand(jump * 1000), P.walk(true, pace); P.step(1 / 30); if (turn) P.look(turn / 30); /* (a picture is kept of every third) */ P.quiet(k % 3 === 1); P.draw(1 / 30); P.recorder.frame(1000 + (k * 1000) / 30, 1 / 30, P.notes.slice(seen)); seen = P.notes.length; await rest(); }
      P.quiet(false); P.walk(false);
      const store = {}, files = [];
      window.claude = { use: async (n) => ({ db: { doc: (k) => ({ get: async () => ({ exists: false }), set: async (d) => void (store[k] = d), update: async () => {} }) }, assets: { upload: async (b) => { const u = await new Promise((f) => { const r = new FileReader(); r.onload = () => f(r.result); r.readAsDataURL(b); }); files.push(u); return { id: `sheet${files.length}` }; } } })[n] ?? null };
      P.recorder.mark();
      [...document.querySelectorAll("#rec button")].find((b) => b.textContent === "Send").click();
      for (let k = 0; !Object.keys(store).length && k < 400; k++) await new Promise((f) => setTimeout(f, 50));
      return { doc: Object.values(store)[0], files, said: document.querySelector("#rec p").textContent };
    }, [Number(opt("at", 27.7)), Number(opt("s", 5)), pace, Number(opt("turn", 0)), Number(opt("jump", 0))]);
    const D = resolve(opt("out", "record"));
    mkdirSync(D, { recursive: true });
    writeFileSync(join(D, "record.json"), JSON.stringify(r.doc));
    r.files.forEach((f, i) => writeFileSync(join(D, `sheet${i + 1}.jpg`), Buffer.from(f.split(",")[1], "base64")));
    tell(!!r.doc, `${JSON.parse(r.doc.pics).length} pictures and ${r.doc.frames} frames, ${(JSON.stringify(r.doc).length / 1024).toFixed(0)} KB of numbers, in ${D} (${r.said}) ${since()}`);
  }
  if (what.includes("replay")) {
    // (the same frames once more: where it stood, looked and how long each frame was, as recorded; the land is laid, and all that is chosen and arrives, by the page itself. Theirs above, ours below)
    const c = REC.col, last = c.t.length - 1, spot = REC.spot, m = spot ? Math.max(0, c.frame.indexOf(spot.frame)) : -1, ago = (k) => ((c.t[k] - c.t[m < 0 ? last : m]) / 1000).toFixed(1);
    console.log(`"${REC.text || "(nothing written)"}", ${REC.once.place}, seed ${REC.once.seed}, version ${REC.once.commit}, ${REC.once.card}; ${c.w[last]}x${c.h[last]}, ${REC.once.lite ? "as on a phone, " : ""}${c.walking[last] ? `walking at ${c.pace[last]}x` : "standing"}; ${last + 1} frames in ${((c.t[last] - c.t[0]) / 1000).toFixed(1)} s, the longest ${Math.max(...c.dt.map((_, k) => (k ? c.t[k] - c.t[k - 1] : 0))).toFixed(0)} ms${spot ? `; marked ${(spot.before / 1000).toFixed(1)} s before the end, at ${spot.u.toFixed(2)}, ${spot.v.toFixed(2)}` : "; no place marked"}`);
    for (const [f, w, ms] of REC.notes) if (Math.abs(ago(Math.max(0, c.frame.indexOf(f)))) < Number(opt("near", 12))) console.log(`  ${ago(Math.max(0, c.frame.indexOf(f)))} s: ${w}${ms ? ` (${ms} ms)` : ""}`);
    // what is not where and when, and changed in steps
    for (const k of ["scale", "gauge", "further", "w", "h", "weather", "originX", "originZ", "fineX", "fineZ", "middleX", "middleZ", "completing", "laying", "lacks", "farShadowA", "farShadowB"]) c[k]?.forEach((v, i) => i && v !== c[k][i - 1] && console.log(`  ${ago(i)} s: ${k} ${c[k][i - 1]} -> ${v}`));
    const range = [m < 0 ? 0 : Math.max(0, c.t.findIndex((t) => t >= c.t[m] - Number(opt("before", 4)) * 1000)), m < 0 ? last : c.t.findLastIndex((t) => t <= c.t[m] + Number(opt("after", 1.5)) * 1000)],
      r = await page.evaluate(HELP).then(() => page.evaluate(async ([c, pics, files, sheet, spot, notes, [a, z], all, airs]) => {
        const P = painted, view = document.getElementById("view"),
          W = sheet.w, H = sheet.h, sheets = await Promise.all(files.map(async (f) => { if (!f) return null; const im = new Image(); im.src = f; await im.decode(); return im; })), cut = (cell) => { const n = sheet.across * sheet.down, t = document.createElement("canvas"), im = sheets[Math.floor(cell / n)], q = cell % n; (t.width = W), (t.height = H); im && t.getContext("2d").drawImage(im, (q % sheet.across) * W, Math.floor(q / sheet.across) * H, W, H, 0, 0, W, H); return t; },
          shown = new Map(pics.map(([cell, f]) => [c.frame.indexOf(f), cell])), out = [];
        await again(c, notes, airs, [a, z], (k, o) => {
          const pic = shown.has(k) && k >= a;
          P.quiet(!all && !pic && !shown.has(k + 1)); P.draw(o.dt);
          if (pic) { const t = document.createElement("canvas"); (t.width = W), (t.height = H); t.getContext("2d").drawImage(view, 0, 0, W, H); out.push({ k, theirs: cut(shown.get(k)), ours: t }); }
        });
        // from one picture to the next: how much does each patch change, against what it does before and after? A pop stands out
        const X = 16, Y = Math.max(4, Math.round((X * H) / W)), data = (t) => t.getContext("2d").getImageData(0, 0, W, H).data, small = (d) => { const s = new Float32Array(X * Y * 3), bw = Math.floor(W / X), bh = Math.floor(H / Y); return { d, bw, bh, s }; };
        const steps = (key) => { const D = out.map((o) => small(data(o[key]))), n = D.length, by = Array.from({ length: X * Y }, () => new Float32Array(n)); for (let i = 1; i < n; i++) for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) { const { d: p, bw, bh } = D[i], q = D[i - 1].d; let s = 0; for (let v = 0; v < bh; v += 2) for (let u = 0; u < bw; u += 2) { const j = ((y * bh + v) * W + x * bw + u) * 4; s += Math.abs(p[j] - q[j]) + Math.abs(p[j + 1] - q[j + 1]) + Math.abs(p[j + 2] - q[j + 2]); } by[y * X + x][i] = s / ((bw * bh) / 4) / 3; }
          const found = []; by.forEach((l, b) => { for (let i = 1; i < n; i++) { const near = []; for (let j = Math.max(1, i - 5); j <= Math.min(n - 1, i + 5); j++) if (j !== i) near.push(l[j]); near.sort((p, q) => p - q); const usual = near[near.length >> 1] ?? 0; found.push({ i, k: out[i].k, over: l[i] - usual, usual, x: ((b % X) + 0.5) / X, y: (Math.floor(b / X) + 0.5) / Y }); } });
          return { found: found.sort((p, q) => q.over - p.over).slice(0, 5), at: spot ? Array.from(by[Math.min(Y - 1, Math.floor(spot.v * Y)) * X + Math.min(X - 1, Math.floor(spot.u * X))]) : [] }; };
        const theirs = steps("theirs"), ours = steps("ours"), apart = out.map((o) => { const p = data(o.theirs), q = data(o.ours); let s = 0; for (let i = 0; i < p.length; i += 4) s += Math.abs(p[i] - q[i]) + Math.abs(p[i + 1] - q[i + 1]) + Math.abs(p[i + 2] - q[i + 2]); return s / (3 * W * H); });
        // the sheet to look at: the moments round the marked one, or round the largest change
        const mid = spot ? out.findIndex((o) => c.frame[o.k] >= spot.frame) : theirs.found[0]?.i ?? out.length - 1, from = Math.max(0, Math.min(out.length - 6, (mid < 0 ? out.length - 1 : mid) - 3)), take = out.slice(from, from + 6), S = document.createElement("canvas"), g = S.getContext("2d"), at = spot ?? (theirs.found[0] && { u: theirs.found[0].x, v: theirs.found[0].y });
        const zw = Math.round(W / 4), zh = Math.round(H / 4), rows = 4;
        (S.width = take.length * W), (S.height = rows * H);
        take.forEach((o, i) => [o.theirs, o.ours].forEach((t, r) => { g.drawImage(t, i * W, r * H); if (at) { const x = Math.max(0, Math.min(W - zw, at.u * W - zw / 2)), y = Math.max(0, Math.min(H - zh, at.v * H - zh / 2)); g.imageSmoothingEnabled = false; g.drawImage(t, x, y, zw, zh, i * W, (2 + r) * H, W, H); g.strokeStyle = "#e8b35e"; g.lineWidth = 2; g.strokeRect(i * W + x, r * H + y, zw, zh); } }));
        return { theirs, ours, apart, n: out.length, ks: out.map((o) => o.k), sheet: S.toDataURL("image/jpeg", 0.9), took: take.map((o) => o.k) };
      }, [c, REC.pics, REC.files, REC.sheet, spot, REC.notes, range, args.includes("--all"), REC.airs]));
    for (const [who, o] of [["theirs", r.theirs], ["ours", r.ours]]) { console.log(`  what changes most at once in ${who} (patch, how much of 255 over what is usual there):`); for (const f of o.found) console.log(`    ${ago(f.k)} s at ${f.x.toFixed(2)}, ${f.y.toFixed(2)}: ${f.over.toFixed(1)} over ${f.usual.toFixed(1)}`); if (o.at.length) console.log(`    at the marked place, from picture to picture: ${o.at.map((v) => v.toFixed(1)).join(" ")}`); }
    const mean = r.apart.reduce((p, q) => p + q, 0) / r.apart.length, near = r.theirs.found[0] && r.ours.found.some((f) => Math.abs(f.i - r.theirs.found[0].i) < 3 && Math.hypot(f.x - r.theirs.found[0].x, f.y - r.theirs.found[0].y) < 0.15);
    console.log(`  ours against theirs: ${mean.toFixed(1)} of 255 apart in the mean, ${Math.max(...r.apart).toFixed(1)} at most; their largest change ${near ? "is in ours too" : "is NOT in ours"}`);
    if (opt("out", "")) writeFileSync(`${opt("out")}.jpg`, Buffer.from(r.sheet.split(",")[1], "base64")), console.log(`  ${opt("out")}.jpg: ${r.took.map((k) => `${ago(k)} s`).join(", ")}; theirs, ours, and the marked place of each four times as large`);
    console.log(since());
  }
  if (what.includes("casters")) {
    await whole("casters");
    // (what throws a sharp shadow is only what can throw one into view. Against all that stands in the square and round it: as chosen, then 7 m on and turned by 0.1 with the same lists, which is as long as they serve)
    for (const km of opt("at", "27.7,13.6,31.8").split(",").map(Number)) {
      const r = await page.evaluate(async ([km, turns]) => {
        const P = painted, c = document.getElementById("view"), t = document.createElement("canvas"), rest = () => new Promise((f) => setTimeout(f, 2)), [W, H] = [(t.width = c.width), (t.height = c.height)], g = t.getContext("2d", { willReadFrequently: true }), L = P.parts.light, cam = P.parts.cam, two = [P.wood(), P.low()], out = [];
        await P.stand(km * 1000);
        for (let k = 0; P.busy() && k < 4000; k++) P.step(0), await rest();
        const half = Math.atan(Math.tan((cam.fov * Math.PI) / 360) * cam.aspect), yaw0 = P.eye.yaw,
          pic = () => { P.set({ time: 20 }); P.pose(1e3); P.style().resize(W, H, true); for (let i = 0; i < 4; i++) P.draw(0); g.drawImage(c, 0, 0); return g.getImageData(0, 0, W, H).data; },
          count = () => two.reduce((s, w) => s + [...w.kinds.values()].reduce((s, k) => s + (k.caster?.list.length ? (k.caster.list.length * k.caster.g.index.count) / 3 : k.meshes.reduce((s, m) => s + (m?.cast ? (m.cast.list.length * m.cast.g.index.count) / 3 : 0), 0)), 0), 0);
        // (and the far shadows' two pictures: every point of them)
        const R = P.renderer, gl = R.getContext(), far = [true, true, false].map((all) => {
          for (const w of two) w.allCast = all;
          L.stale = true;
          const render = R.render; let tris = 0, sets = 0;
          R.render = function (...a) { const to = R.getRenderTarget(), t0 = R.info.autoReset ? 0 : R.info.render.triangles; render.apply(this, a); if (to === L.woods) (tris += R.info.render.triangles - t0), sets++; };
          P.quiet(false); P.draw(0); R.render = render;
          const N = L.woods.width, data = new Float32Array(N * N * 4);
          R.setRenderTarget(L.woods); gl.readPixels(0, 0, N, N, gl.RGBA, gl.FLOAT, data); R.setRenderTarget(null);
          return { tris, sets, data, use: [L.woodAt?.[0]?.use, L.woodAt?.[1]?.use], N };
        });
        // (they are drawn into two places by turns, and rounded a little otherwise in each: so the first and the third are held against each other)
        far.splice(1, 1);
        for (const w of two) w.allCast = false;
        let off = 0, some = 0, most = 0; const spots = []; { const N = far[0].N, w = N / 2, val = (f, i, x, y) => f.data[((i * w + y) * N + f.use[i] * w + x) * 4]; for (const i of [0, 1]) for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const a = val(far[0], i, x, y); const d = Math.abs(a - val(far[1], i, x, y)) * 5990; if (d > most) most = d; if (d > 0.05) off++, spots.push(`${i}:${x},${y} ${(a * 5990).toFixed(1)}/${(val(far[1], i, x, y) * 5990).toFixed(1)}`); if (a < 1) some++; } }
        out.push({ far: { tris: far.map((f) => f.tris), sets: far.map((f) => f.sets), off, some, most, spots: spots.filter((_, i) => i % Math.ceil(spots.length / 12) === 0), use: far.map((f) => f.use.join()) } });
        L.noWood = true;
        for (const turn of turns) {
          const at = { x: P.eye.x, z: P.eye.z, yaw: yaw0 + turn }, got = [];
          // (once before it counts: the first picture after a turn has things in it that are still on their way)
          for (const all of [true, true, false]) {
            Object.assign(P.eye, at); P.pose(1e3);
            for (const w of two) (w.held = false), (w.allCast = all), (w.was.x = P.eye.x), (w.was.z = P.eye.z), (w.was.y = cam.position.y), (w.was.yaw = at.yaw), w.all(half), (w.held = true);
            const tris = count(), pics = [pic()], keep = c.toDataURL();
            for (const [on, by] of [[7, 0.1]]) { P.eye.x = at.x + Math.sin(at.yaw + by * 12) * on; P.eye.z = at.z + Math.cos(at.yaw + by * 12) * on; P.eye.yaw = at.yaw + by; pics.push(pic()); }
            Object.assign(P.eye, at);
            got.push({ tris, pics, keep });
          }
          got.shift();
          for (const w of two) (w.held = false), (w.allCast = false), (w.again = true);
          const most = got[0].pics.map((a, i) => { const b = got[1].pics[i]; let m = 0, n = 0; for (let k = 0; k < a.length; k++) { const d = Math.abs(a[k] - b[k]); if (d > m) m = d; if (d > 2) n++; } let s = 0; for (let k = 0; k < a.length; k++) s += Math.abs(a[k] - b[k]); return [m, n, s / (3 * W * H)]; });
          out.push({ keep: got.map((q) => q.keep), turn, tris: got.map((q) => q.tris), most, sun: [Math.asin(L.dir.y) * 57.3, (((Math.atan2(L.dir.x, -L.dir.z) - at.yaw) * 57.3 + 900) % 360) - 180] });
        }
        P.eye.yaw = yaw0;
        L.noWood = false;
        return out;
      }, [km, opt("turns", "0,1.6").split(",").map(Number)]);
      if (opt("out", "")) r.slice(1).forEach((o) => o.keep.forEach((p, i) => writeFileSync(`${opt("out")}-${km}-${o.turn}-${i}.png`, Buffer.from(p.split(",")[1], "base64"))));
      { const { far } = r.shift(); tell(far.off === 0 && far.some > 0, `${km} km: ${Math.round(far.tris[1] / 1000)} thousand triangles in ${far.sets[1]} goes into the far shadows' two pictures, where all that stands round about would be ${Math.round(far.tris[0] / 1000)} in ${far.sets[0]}; ${far.off} of the ${far.some} points with something in them lie elsewhere by over 5 cm (${far.most.toFixed(3)} m at most)${far.off ? `: ${far.spots.join("; ")}` : ""}`); }
      for (const o of r) tell(o.most.every(([, n]) => n === 0), `${km} km, turned by ${o.turn}, the sun ${o.sun[0].toFixed(0)} degrees up and ${o.sun[1].toFixed(0)} from where we look: ${Math.round(o.tris[1] / 1000)} thousand triangles into the sharp shadows where all would be ${Math.round(o.tris[0] / 1000)}; the picture differs by ${o.most.map(([m, n]) => `${m} (${n} points)`).join(", ")} at most: as chosen, and 7 m on`);
    }
    console.log(since());
  }
  if (what.includes("first")) {
    // (the page is asked for the quick land of a visitor, which a check is spared otherwise)
    for (const place of opt("places", "0,2,4,6").split(",").map(Number)) {
      const r = await page.evaluate(async ([place, parts]) => {
        const P = painted, c = document.getElementById("view"), t = document.createElement("canvas"), rest = () => new Promise((f) => setTimeout(f, 2)), [W, H] = [(t.width = c.width), (t.height = c.height)], g = t.getContext("2d", { willReadFrequently: true });
        if (place >= P.places().length) return;
        await P.go(place);
        const x = P.eye.x, z = P.eye.z, yaw = P.eye.yaw, o0 = { ...P.where() }, pic = () => { P.set({ time: 20 }); P.eye.yaw = yaw; P.pose(1e3); P.style().resize(W, H, true); for (let i = 0; i < 6; i++) P.draw(1 / 30); g.drawImage(c, 0, 0); return g.getImageData(0, 0, W, H).data.slice(); };
        // (--parts: the same with each of these left out, to find what it is)
        const L = P.parts.light, PARTS = { "": () => {}, "the woods' far shadows": (on) => (L.noWood = !on), trees: (on) => (P.wood().group.visible = on), "low things": (on) => (P.low().group.visible = on), grass: (on) => (P.parts.grass.group.visible = on), "sharp shadows": (on) => (L.sun.castShadow = on) },
          each = () => (parts ? Object.entries(PARTS).map(([k, set]) => { set(false); const v = pic(); set(true); return [k, v]; }) : []), e0 = each();
        const state = () => { const l = P.parts.light; return `sun ${(Math.asin(l.dir.y) * 57.3).toFixed(2)} high, hills ${(l.marched.angleTo(l.dir) * 57.3).toFixed(2)} behind, layers ${l.shade} ${l.was}`; }, s0 = state();
        const a = pic(), s1 = state(), pa = c.toDataURL(), t0 = performance.now(), trees = P.wood().T.length / 6;
        let steps = 0;
        for (; (P.completing() || P.busy() || steps < 400) && steps < 20000; steps++) { P.step(0); if (steps % 4 === 0) await rest(); }
        const took = performance.now() - t0, e1 = each(), told = e1.map(([k, v], i) => { let s = 0; for (let j = 0; j < v.length; j++) s += Math.abs(v[j] - e0[i][1][j]); return `${k ? `without ${k}` : "with all"} ${(s / (3 * W * H)).toFixed(2)}`; }), b = pic(), B = Math.round(W / 60), d = [];
        let sum = 0;
        for (let i = 0; i < a.length; i++) sum += Math.abs(a[i] - b[i]);
        for (let y = 0; y + B <= H; y += B) for (let u = 0; u + B <= W; u += B) { let s = 0; for (let v = 0; v < B; v++) for (let q = 0; q < B; q++) { const k = ((y + v) * W + u + q) * 4; s += b[k] + b[k + 1] + b[k + 2] - a[k] - a[k + 1] - a[k + 2]; } d.push([Math.abs(s) / (3 * B * B), (u + B / 2) / W, (y + B / 2) / H]); }
        d.sort((p, q) => q[0] - p[0]);
        const sun = P.parts.light, ang = sun.marched.angleTo(sun.dir) * 57.3;
        return { state: [s0, s1, state()], ang, turned: P.parts.light.turned?.() ?? "", km: P.where().day / 1000, mean: sum / (3 * W * H), worst: d[0], shows: d.filter((v) => v[0] > 8).length / d.length, steps, took, trees: [trees, P.wood().T.length / 6], pics: [pa, c.toDataURL()], moved: Math.hypot(P.eye.x - x, P.eye.z - z), told };
      }, [place, args.includes("--parts")]);
      if (!r) continue;
      tell(r.shows < 0.002 && r.worst[0] < 14, `${r.km.toFixed(1)} km: when the whole land takes the place of the first, the picture changes by ${r.mean.toFixed(2)} of 255, the worst patch by ${r.worst[0].toFixed(0)} (at ${r.worst.slice(1).map((v) => v.toFixed(2)).join(", ")}), ${(100 * r.shows).toFixed(2)}% of them by more than 8; trees ${r.trees.join(", then ")}; laid in ${(r.took / 1000).toFixed(0)} s and ${r.steps} steps; ${args.includes("--whole") ? r.state.join(" | ") : ""}${r.told.length ? `; ${r.told.join(", ")}` : ""}`);
      if (opt("out", "")) r.pics.forEach((p, i) => writeFileSync(`${opt("out")}-${place}-${i}.png`, Buffer.from(p.split(",")[1], "base64")));
    }
    console.log(since());
  }
  if (what.includes("lacks")) {
    await whole("lacks");
    for (const [place, pace] of opt("places", "2,5").split(",").flatMap((p) => opt("paces", "6,30").split(",").map((q) => [Number(p), Number(q)]))) {
      const r = await page.evaluate(async ([place, pace, secs]) => {
        const P = painted, rest = (ms) => new Promise((f) => setTimeout(f, ms)), said = [];
        P.quiet(false);
        await P.go(place);
        P.quiet(true); P.walk(true, pace);
        let frames = 0, most = 0, lacking = 0; const t0 = performance.now(), from = P.where().along;
        // (in time as it passes: the workers are no quicker for a check)
        while (performance.now() - t0 < secs * 1000) {
          const t = performance.now(); P.step(1 / 30); P.pose(1 / 30); P.draw(1 / 30); frames++;
          const n = P.wood().lacks + P.low().lacks;
          if (n) { lacking++; most = Math.max(most, n); if (said.length < 4) said.push(`${n} after ${((t - t0) / 1000).toFixed(1)} s`); }
          await rest(Math.max(0, 33 - (performance.now() - t)));
        }
        P.walk(false); P.quiet(false);
        return { km: P.where().day / 1000, gone: P.where().along - from, frames, most, lacking, said, drawn: P.wood().drawn.concat(P.low().drawn) };
      }, [place, pace, Number(opt("s", 12))]);
      tell(!r.lacking, `on from place ${place} at ${pace}x for ${r.gone.toFixed(0)} m, as soon as it was there: ${r.lacking} of ${r.frames} frames lack a shape for something in view${r.lacking ? `, ${r.most} at most (${r.said.join(", ")})` : ""}`);
    }
    console.log(since());
  }
  if (what.includes("blanks")) {
    await whole("blanks");
    const r = await page.evaluate(async ([frames, pace]) => {
      const P = painted, rest = () => new Promise((f) => setTimeout(f, 0)), said = [], ways = [["tree", P.wood()], ["low thing", P.low()]], had = new Map();
      let kinds = 0, most = 0, taken = 0;
      P.quiet(true);
      P.walk(true, pace);
      const from = P.where().day;
      for (let i = 0; i < frames; i++) {
        P.step(1 / 30); P.pose(1 / 30); const n0 = ways.reduce((n, [, w]) => n + (w.cards?.pics.full[0] ?? 0), 0); P.draw(1 / 30);
        const n = ways.reduce((n, [, w]) => n + (w.cards?.pics.full[0] ?? 0), 0);
        if (n > n0) (taken += n - n0), (most = Math.max(most, n - n0));
        kinds = Math.max(kinds, ways.reduce((n, [, w]) => n + w.asPictures.size, 0));
        for (const [name, w] of ways) for (const [id, k] of w.kinds) {
          const m = k.meshes[2], now = !!m && (w.asPictures.has(k) || (m.mesh.visible && m.g.instanceCount > 0)), key = name + id;
          // (it was there a frame ago, and still is on the list: then it has to be seen, one way or the other, and not both)
          if (had.get(key) && (m.shown ?? m.list).length && !now) said.push(`${(P.where().day / 1000).toFixed(2)} km: ${name} ${id}, ${m.list.length} of them, not drawn at all`);
          if (m && w.asPictures.has(k) && m.mesh.visible && m.g.instanceCount) said.push(`${(P.where().day / 1000).toFixed(2)} km: ${name} ${id} drawn twice`);
          had.set(key, now);
        }
        if (i % 10 === 0 || P.busy()) await rest();
      }
      P.quiet(false); P.walk(false);
      return { said, kinds, most, taken, km: (P.where().day - from) / 1000 };
    }, [Number(opt("frames", 1500)), pace]);
    tell(!r.said.length && (!args.includes("--lite") || r.kinds > 0), `${r.km.toFixed(1)} km walked, every frame: no kind of tree or low thing is gone, or there twice, while the wood is chosen anew; up to ${r.kinds} kinds as pictures, ${r.taken} had theirs taken on the way, at most ${r.most} in a frame${r.said.length ? `: BAD ${r.said.length} times, ${r.said.slice(0, 5).join("; ")}` : ""} (${since()})`);
  }
  if (what.includes("nearing")) {
    await whole("nearing");
    // walk up to single bushes and stones and draw each at every distance, as large as it is there: a row for each (--at=km,km --many=5 --out=PATH)
    const r = await page.evaluate(async ([ats, many, low]) => {
      const P = painted, c = document.getElementById("view"), rest = () => new Promise((f) => setTimeout(f, 0)), D = [150, 110, 80, 62, 50, 42, 34, 28, 22, 17, 13], S = 150, s = document.createElement("canvas"), g = s.getContext("2d"), said = [];
      s.width = D.length * S; s.height = ats.length * many * S; g.fillStyle = "#000"; g.fillRect(0, 0, s.width, s.height); g.font = "13px sans-serif";
      let row = 0;
      for (const km of ats) {
        await P.stand(km * 1000);
        for (let k = 0; P.busy() && k < 4000; k++) P.step(0), await rest();
        P.lean.on = false; P.rise.on = false; P.walk(true, 6);
        const W = low ? P.low() : P.wood(), n = W.told.length / (W.T.length / 6), w0 = P.where(), pick = [];
        // things that stand 4 to 14 m beside the way, 160 to 190 m on
        const way = [];
        for (let a = 155; a < 200; a += 3) way.push(P.walker().at(w0.along + a));
        for (let q = 0; q < W.T.length / 6; q++) { const x = W.T[q * 6], z = W.T[q * 6 + 2]; if (Math.hypot(x - w0.x, z - w0.z) > 260) continue; const d = Math.min(...way.map(([a, b]) => Math.hypot(a - x, b - z))); if (d > 4 && d < 16 && !pick.some((p) => W.T[p * 6 + 4] === W.T[q * 6 + 4] && pick.filter((o) => W.T[o * 6 + 4] === W.T[q * 6 + 4]).length > 1)) pick.push(q); if (pick.length >= many) break; }
        const at = pick.map((q) => [W.T[q * 6], W.T[q * 6 + 1], W.T[q * 6 + 2], W.told[q * n], W.T[q * 6 + 4]]), next = at.map(() => 0);
        for (let i = 0; i < 12000 && next.some((k) => k < D.length); i++) {
          P.step(1 / 30); while (P.busy()) { P.step(0); await rest(); }
          P.pose(1 / 30);
          const w = P.where();
          let drawn = false;
          at.forEach(([x, y, z, h, kind], j) => {
            const d = Math.hypot(x - w.x, z - w.z), k = next[j];
            if (k >= D.length || d > D[k]) return;
            while (next[j] < D.length && d <= D[next[j]]) next[j]++;
            const col = next[j] - 1;
            if (!drawn) { for (let q = 0; q < 2; q++) P.draw(1 / 60); drawn = true; }
            const cam = P.parts.cam, o = P.origin(), v = cam.position.clone().set(x - o.x, y + h / 2, -(z - o.z)).project(cam), px = (v.x * 0.5 + 0.5) * c.width, py = (0.5 - v.y * 0.5) * c.height, size = Math.max(16, (h * 2.6 * c.height) / (2 * d * Math.tan((cam.fov * Math.PI) / 360)));
            if (v.z < 1 && Math.abs(v.x) < 1.1) g.drawImage(c, px - size / 2, py - size / 2, size, size, col * S, (row + j) * S, S - 2, S - 2);
            g.fillStyle = "#fff"; g.fillText(`${kind} ${h.toFixed(1)} m, at ${d.toFixed(0)}`, col * S + 4, (row + j) * S + 13);
          });
          if (i % 40 === 0) await rest();
        }
        P.walk(false); P.lean.on = P.rise.on = true;
        row += many;
      }
      return s.toDataURL("image/jpeg", 0.9);
    }, [opt("at", "16.9,24.7").split(",").map(Number), Number(opt("many", 5)), !args.includes("--trees")]);
    writeFileSync(opt("out", "nearing.jpg"), Buffer.from(r.split(",")[1], "base64"));
    console.log("nearing", since());
  }
  if (what.includes("stays")) {
    await whole("stays");
    // every tree, bush and stone in the picture, followed frame by frame: none may go while we come nearer, or be there all at once (--fps=17 --paces=1,6,30 --s=20 --at=km,km; --blind: every hundredth frame counts as if nothing were drawn, which has to fail)
    let bad = 0;
    for (const p of opt("paces", "1,6,30").split(",").map(Number)) {
      const r = await page.evaluate(async ([pace, fps, secs, at, blind]) => {
        const P = painted, rest = () => new Promise((f) => setTimeout(f, 0)), ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a || 1e-9))); return t * t * (3 - 2 * t); }, out = { frames: 0, followed: 0, gone: {}, came: {}, ways: [], km: 0, hidden: 0 },
          // (by how much the land stands over the line from the eye to a thing's top, at the most (m): more than 0 and it is behind a hill. The page leaves out what is, a tile of 64 m at a time, and that may come and go as it likes)
          over = (x, top, z) => { const e = P.parts.cam.position, o = P.origin(), ex = e.x + o.x, ez = o.z - e.z, n = Math.ceil(Math.hypot(x - ex, z - ez) / 1.5); let most = -1e9; for (let i = 2; i < n - 1; i++) { const k = i / n; most = Math.max(most, P.parts.grids.land(ex + (x - ex) * k, ez + (z - ez) * k) - (e.y + (top - e.y) * k)); } return most; };
        for (const km of at.length ? at : [undefined]) {
          if (km !== undefined) await P.stand(km * 1000);
          for (let k = 0; P.busy() && k < 4000; k++) P.step(0), await rest();
          P.quiet(true); P.walk(true, pace);
          const from = P.where().day, was = [new Map(), new Map()], names = ["tree", "low"];
          for (let i = 0; i < secs * fps; i++) {
            P.step(1 / fps); P.pose(1 / fps); P.draw(1 / fps); out.frames++;
            const w = P.where(), half = P.half ? P.half() : 0.6, fx = Math.sin(w.yaw), fz = Math.cos(w.yaw), tan = Math.tan(Math.min(1.3, half * 0.97));
            [P.wood(), P.low()].forEach((W, wi) => {
              const lists = new Map(), T = W.T, told = W.told, n = told.length / (T.length / 6);
              // (by place: a list's numbers go into the table it was chosen from, `of`. In the frame in which new land brings a new table the low plants are still drawn from the old one, for the trees were chosen in that frame; looked up in the new
              // table, up to 226 plants seemed to go and come at 30x, on machines slow enough at drawing)
              const placed = (A, q) => `${Math.round(A[q * 6] * 4)} ${Math.round(A[q * 6 + 2] * 4)} ${A[q * 6 + 4]}`;
              if (!(blind && i % 100 === 99)) for (const k of W.kinds.values()) k.meshes.forEach((m, lod) => { if (m) { const b = m.band, A = m.of ?? T; for (const q of m.list) { const at = placed(A, q); let l = lists.get(at); if (!l) lists.set(at, (l = [])); l.push(b); } } });
              const now = new Map(), far = W.reach[2] * (wi ? 0.7 : 0.16); // (trees further off are hidden and shown again by hills)
              const c0 = Math.floor((w.x - far) / 64);
              for (const [key, list] of W.tiles) for (const q of list) {
                const dx = T[q * 6] - w.x, dz = T[q * 6 + 2] - w.z;
                if (Math.abs(dx) > far || Math.abs(dz) > far) continue;
                const d = Math.hypot(dx, dz), f = dx * fx + dz * fz;
                if (d > far || f < 6 || Math.abs(dx * fz - dz * fx) > f * tan || !W.kinds.has(told[q * n + 8])) continue;
                const j = told[q * n + 4]; let shown = 0;
                const id = placed(T, q); for (const b of lists.get(id) ?? []) shown += ss(b.x, b.y, d / j) * (1 - ss(b.z, b.w, d / (b.w > 1400 ? 1 : j)));
                // (what gives way to something being built goes over some seconds)
                { const g = Math.floor(told[q * n + 3]); if (g) shown *= 1 - W.leaving.value.getComponent(g - 1); }
                const h = was[wi].get(id), high = told[q * n] / d * 480;
                // (how many points of 540 it is high; and for how many frames it has been in the picture)
                now.set(id, [shown, d, (h?.[2] ?? 0) + 1, high]);
                if (high < 5) continue;
                out.followed++;
                const say = (to) => { const g = Math.min(4, Math.floor(d / 20)) * 20; (to[`${names[wi]} at ${g}${g === 80 ? " m on" : `-${g + 20} m`}`] ??= [0, 0])[0]++; to[`${names[wi]} at ${g}${g === 80 ? " m on" : `-${g + 20} m`}`][1] = Math.max(to[`${names[wi]} at ${g}${g === 80 ? " m on" : `-${g + 20} m`}`][1], Math.round(high)); };
                const went = h && h[2] > 3 && h[0] > 0.8 && shown < 0.45, came = h && h[2] > 3 && h[0] < 0.2 && shown > 0.7;
                if (!went && !came) continue;
                const by = over(T[q * 6], T[q * 6 + 1] + told[q * n], T[q * 6 + 2]);
                if (by > 0.1) { out.hidden++; if (out.hidden < 4) out.ways.push(`${(w.day / 1000).toFixed(3)} km: ${names[wi]} ${went ? "gone" : "come"} at ${d.toFixed(0)} m, ${high.toFixed(0)} points high, behind a hill: the land stands ${by.toFixed(1)} m over the line to its top`); continue; }
                if (went) say(out.gone), out.ways.length < 9 && out.ways.push(`${(w.day / 1000).toFixed(3)} km: ${names[wi]} ${T[q * 6 + 4]} gone at ${d.toFixed(0)} m (${h[0].toFixed(2)} to ${shown.toFixed(2)}), in ${(lists.get(id) ?? []).length} lists; the line to its top is ${(-by).toFixed(1)} m clear of the land`);
                if (came) say(out.came);
              }
              // (what was in the picture and is not in the land any more)
              for (const [id, h] of was[wi]) if (!now.has(id) && h[0] > 0.8 && h[2] > 3 && h[3] > 5) {
                const [x, z] = id.split(" ").map(Number), dx = x / 4 - w.x, dz = z / 4 - w.z, d = Math.hypot(dx, dz), f = dx * fx + dz * fz;
                if (d < far * 0.95 && f > 9 && Math.abs(dx * fz - dz * fx) < f * tan * 0.9) { const g = "taken out of the land"; (out.gone[g] ??= [0, 0])[0]++; out.gone[g][1] = Math.max(out.gone[g][1], Math.round(h[3])); if (out.ways.length < 12) out.ways.push(`${(w.day / 1000).toFixed(3)} km: ${names[wi]} ${id.split(" ")[2]} taken out of the land at ${d.toFixed(0)} m`); }
              }
              was[wi] = now;
            });
            if (i % 5 === 0 || P.busy()) await rest();
          }
          P.walk(false); P.quiet(false); out.km += (P.where().day - from) / 1000;
        }
        return out;
      }, [p, Number(opt("fps", 17)), Number(opt("s", 20)), opt("at", "").split(",").filter(Boolean).map(Number), args.includes("--blind")]);
      const list = (o) => Object.entries(o).sort((a, b) => b[1][0] - a[1][0]).map(([k, [n, h]]) => `${n} ${k} (the largest ${h} points high)`).join(", ") || "none", n = Object.values(r.gone).reduce((a, x) => a + x[0], 0), m = Object.values(r.came).reduce((a, x) => a + x[0], 0);
      bad += n + m;
      tell(!(n + m), `${p}x, ${r.km.toFixed(1)} km, ${r.frames} frames, ${opt("fps", 17)} a second: gone while in the picture: ${list(r.gone)}; there all at once: ${list(r.came)}${r.hidden ? `; and ${r.hidden} went or came behind a hill, where nobody sees it` : ""}`);
      for (const t of r.ways) console.log(`     ${t}`);
    }
    console.log("stays", since());
  }
  if (what.includes("triangles")) {
    await whole("triangles");
    // (grass has a count of its own: most of its blades are not up yet and touch no point, and leaving it out saved an Adreno 640 nothing)
    const budget = Number(opt("budget", args.includes("--lite") ? 800000 : 0)),
      r = await page.evaluate(async ([at, walk, weather]) => {
        const P = painted, out = [], rest = () => new Promise((f) => setTimeout(f, 4)), L = P.parts, R = P.renderer;
        const places = at ? at.split(",").map(Number) : P.places().map((p) => p.at / 1000);
        for (const km of places) {
          await P.stand(km * 1000 - walk * 8.1);
          if (weather) P.set({ weather });
          for (let k = 0; P.busy() && k < 4000; k++) P.step(0), await rest();
          // (the last seconds on foot, as Test speed walks: the head turns to what there is to see, and that may be a wood)
          P.walk(walk > 0, 6);
          for (let k = 0; k < Math.max(45, walk * 30); k++) { P.step(1 / 30); P.pose(1 / 30); while (P.busy() && k % 5 === 0) { P.step(0); await rest(); } }
          P.walk(false);
          // (chosen anew as in a walk that was drawn all the way: with some metres to spare, and not with as many as after a leap)
          P.quiet(true); for (let k = 0; k < 3; k++) P.draw(0); for (const w of [P.wood(), P.low()]) w.again = true; for (let k = 0; k < 8; k++) P.draw(0); P.quiet(false);
          // (what is drawn is told by what is drawn: each shape's own count, in the scene's pass and in the shadows')
          const by = {}, shade = {}, info = R.info.render, direct = R.renderBufferDirect, main = P.parts.dev().main, of = new Map(), f1 = P.fine();
          const name = (g, n) => g.traverse((o) => of.set(o, n));
          name(L.grass.group, "grass"); name(L.land.mesh, "land"); name(L.land.water, "water"); name(L.sky, "sky"); name(P.works.group, "built");
          for (const b of P.herds.bands) name(b.mesh, "animals"); for (const m of P.life.meshes ?? P.life.flocks.map((f) => f.mesh)) name(m, "birds");
          for (const [w, n] of [[P.wood(), "trees"], [P.low(), "low"]]) if (w.cards) of.set(w.cards.mesh, `${n} as pictures`);
          for (const [w, n] of [[P.wood(), "trees"], [P.low(), "low"]]) for (const k of w.kinds.values()) k.caster && of.set(k.caster.mesh, `${n} for their shadows`), k.meshes.forEach((m, lod) => { if (!m) return; of.set(m.mesh, `${n} ${["near", "middle", "far", "tiny"][lod]}`); if (m.cast) of.set(m.cast.mesh, `${n} ${["near", "middle", "far", "tiny"][lod]}`); });
          R.renderBufferDirect = function (cam, scene, g, m, o, group) { const t0 = info.triangles; direct.call(this, cam, scene, g, m, o, group); const to = R.getRenderTarget(), n = of.get(o) ?? "other", d = info.triangles - t0; if (to === main) by[n] = (by[n] ?? 0) + d; else if (o.castShadow && to === L.light.sun.shadow.map) shade[n] = (shade[n] ?? 0) + d; };
          for (let k = 0; k < 2; k++) { for (const k in by) delete by[k]; for (const k in shade) delete shade[k]; P.draw(1 / 30); }
          R.renderBufferDirect = direct;
          // (the land by how far wrong its shape may be, in points: `aim`'s own rule)
          const landAt = {}, was = L.land.tell.px; for (const px of [1.3, 2, 3, 4]) { L.land.tell.px = px; P.draw(0); landAt[px] = L.land.tell.drawn; }
          // (and how long the processor takes to choose them, the best of twelve)
          const aim = L.land.aim; let took = 1e9; L.land.aim = (...a) => { const t = performance.now(), v = aim(...a); took = Math.min(took, performance.now() - t); return v; };
          P.quiet(true); for (let k = 0; k < 12; k++) { let best = took; took = 1e9; L.land.tell.px = was + k * 1e-6; P.draw(0); took = Math.min(k < 3 ? 1e9 : best, took); } P.quiet(false);
          L.land.aim = aim; L.land.tell.px = was;
          const n = {}; for (const [w, t] of [[P.wood(), "trees"], [P.low(), "low"]]) for (const k of w.kinds.values()) k.meshes.forEach((m, lod) => { if (m?.list.length) { const c = (n[`${t} ${["near", "middle", "far", "tiny"][lod]}`] ??= { n: 0, most: 0, least: 1e9 }); c.n += m.list.length; const q = (m.g.index?.count ?? 0) / 3; c.most = Math.max(c.most, q); c.least = Math.min(c.least, q); } });
          out.push({ km, where: document.getElementById("place").textContent, day: P.where().day, turned: P.lean.now, by, shade, n, fine: f1, took, each: (L.land.mesh.geometry.index.count / 3000).toFixed(1), pics: P.low().cards && [P.wood(), P.low()].map((w) => `${[...w.kinds.values()].filter((k) => k.meshes[2]?.list.length).length} (${w.cards.pics.full.join(" of ")})`), reach: [P.wood().reach, P.low().reach], landAt });
        }
        return out;
      }, [opt("at", ""), Number(opt("walk", 0)), opt("weather", "")]);
    for (const o of r) {
      const sum = (a) => Object.values(a).reduce((p, q) => p + q, 0), k = (v) => `${Math.round(v / 1000)}`, all = sum(o.by);
      console.log(`${(o.day / 1000).toFixed(2)} km, ${o.where}, the head turned by ${Math.round((o.turned * 180) / Math.PI)} degrees: ${k(all)} thousand in the scene, ${k(sum(o.shade))} into the shadows; trees change at ${o.reach[0].map((v) => Math.round(v)).join(", ")} m, low things at ${o.reach[1].map((v) => Math.round(v)).join(", ")}`);
      for (const n in o.shade) o.by[n] ??= 0;
      for (const [n, v] of Object.entries(o.by).sort((a, b) => b[1] - a[1])) if (v > 500 || o.shade[n] > 500) console.log(`    ${k(v).padStart(5)}  ${n}${o.n[n] ? `: ${o.n[n].n} of them, ${o.n[n].least} to ${o.n[n].most} each` : ""}${o.shade[n] ? ` (shadows ${k(o.shade[n])})` : ""}`);
      console.log(`    the land's patches (${o.each} thousand each) if its shape may be wrong by so many points: ${Object.entries(o.landAt).map(([p, n]) => `${p}: ${n}`).join(", ")}; ${o.took.toFixed(2)} ms to choose them`);
      if (o.pics) console.log(`    kinds far off (and of how many there are pictures, of so many as there is room for): trees ${o.pics[0]}, low things ${o.pics[1]}`);
      if (budget) tell(all - (o.by.grass ?? 0) <= budget && sum(o.shade) <= budget, `${o.km} km: ${k(all - (o.by.grass ?? 0))} thousand triangles in the scene besides grass, ${k(budget)} allowed; ${k(sum(o.shade))} into the shadows, as many allowed`);
    }
    console.log(since());
  }
  if (what.includes("echo")) {
    await whole("echo");
    const out = opt("out", "");
    if (out) mkdirSync(dirname(resolve(out)), { recursive: true });
    const r = await page.evaluate(async ([show, few]) => {
      const P = painted, c = document.getElementById("view"), [W, H] = [c.width, c.height], t = document.createElement("canvas"), g = t.getContext("2d", { willReadFrequently: true }), rest = () => new Promise((f) => setTimeout(f, 4));
      (t.width = W), (t.height = H);
      if (show) { let done; P.show(show).then(() => (done = true)); while (!done) P.step(0), await rest(); }
      const data = () => (g.drawImage(c, 0, 0), g.getImageData(0, 0, W, H).data);
      for (let i = 0; i < 3; i++) P.draw(1 / 30);
      const st = P.style().st, run = st.run, steady = P.style().steady;
      // where the sky is, from the depths
      const D = P.parts.dev().main.depthTexture;
      st.run("uniform sampler2D t; varying vec2 vUv; void main(){ gl_FragColor = vec4(vec3(step(1.0, texture2D(t, vUv).r)), 1.0); }", { t: D }, null);
      const mask = data(), sky = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) sky[i] = mask[i * 4] > 127 ? 1 : 0;
      // the skyline: in each column, the lowest place from which all above is sky
      const line = Array.from({ length: W }, (_, x) => { let y = 0; while (y < H && sky[y * W + x]) y++; return y; });
      // (a step left out hands on what it was given; shaders are kept by their text, so each kind of step has its own)
      const plain = (f) => `uniform sampler2D t; varying vec2 vUv; void main(){ gl_FragColor = texture2D(t, vUv); } // ${f.includes("pick(m0)") ? "patches" : "finish"}`;
      const cut = (has, from, to) => (f) => { if (!f.includes(has)) return f; if (!f.includes(from)) throw new Error("the brushes are written another way now: " + from); return f.replace(from, to); };
      const ways = {
        "as it was": "was",
        "as it is": [],
        "without the bristles' relief": [cut("float bite", "bite * (0.13 * (a - 0.5) + 0.09 * (dy - dx))", "0.0")],
        "without the edge drawn in": [cut("float bite", "0.8 * run.z * (2.0 * c - l - r)", "0.0")],
        "without the first patches": [(f, u) => (f.includes("pick(m0)") && u.R > 0 && !u.__second ? plain(f) : f)],
        "without either patches": [(f) => (f.includes("pick(m0)") ? plain(f) : f)],
        "without the steadying": "steady",
        "none of them": [(f) => (f.includes("pick(m0)") || f.includes("float bite") ? plain(f) : f)],
      }, said = {}, pics = {};
      for (const [name, how] of Object.entries(ways).slice(0, few ? 2 : 99)) {
        P.style().steady = how === "steady" ? undefined : steady;
        P.style().clear = how !== "was";
        let n = 0;
        st.run = function (f, u, to) { const second = f.includes("pick(m0)") && n++ % 2 === 1; if (Array.isArray(how)) for (const h of how) f = h(f, { ...u, __second: second }); return run.call(this, f, u, to); };
        P.set({ time: 20 }); P.style().resize(W, H, true);
        for (let i = 0; i < 3; i++) P.draw(1 / 30);
        const a = data(), k = H / 1080, L = (x, y) => { const i = (y * W + x) * 4; return 0.3 * a[i] + 0.59 * a[i + 1] + 0.11 * a[i + 2]; };
        // for each distance above the skyline: how far the sky is there from the mean of what lies a little nearer and a little further
        const far = Math.round(90 * k), step = Math.max(2, Math.round(6 * k)), sum = new Float64Array(far + 1), abs = new Float64Array(far + 1); let cols = 0;
        for (let x = 0; x < W; x++) { const y0 = line[x]; if (y0 < far + step + 2 || y0 > H - 2) continue; cols++; for (let d = step + 1; d <= far; d++) { const v = L(x, y0 - d) - 0.5 * (L(x, y0 - d - step) + L(x, y0 - d + step)); sum[d] += v; abs[d] += Math.abs(v); } }
        const mean = (A, a0, b0) => { let s = 0, n = 0; for (let d = Math.round(a0 * k); d < b0 * k; d++) (s += A[d] / cols), n++; return s / n; };
        said[name] = { near: mean(abs, 14, 40), off: mean(abs, 60, 90), line: Array.from(sum, (v) => +(v / cols).toFixed(2)).slice(step + 1), cols };
        pics[name] = c.toDataURL("image/png");
        await rest();
      }
      st.run = run; P.style().steady = steady;
      return { said, pics };
    }, [opt("show", ""), args.includes("--few")]);
    for (const [k, [name, o]] of Object.entries(r.said).entries()) {
      console.log(`${name.padEnd(30)} uneven by ${o.near.toFixed(2)} of 255 beside the skyline (14 to 40 points of 1080), ${o.off.toFixed(2)} further off (60 to 90); going up from it: ${o.line.slice(0, 24).join(" ")}`);
      if (out) writeFileSync(`${out}-${k}.png`, Buffer.from(r.pics[name].split(",")[1], "base64"));
    }
    console.log(since());
  }
  if (what.includes("passes") && opt("show", "")) await page.evaluate(async (show) => { let done; painted.show(show).then(() => (done = true)); while (!done) painted.step(0), await new Promise((f) => setTimeout(f, 4)); for (let i = 0; i < 90; i++) painted.step(1 / 30), painted.draw(1 / 30); }, opt("show"));
  if (what.includes("passes"))
    for (const size of opt("sizes", `${opt("w", 480)}x${opt("h", 270)}`).split(","))
      for (const [weather, way] of opt("weather", "day").split(",").flatMap((w) => opt("ways", "").split(" ").map((k) => [w, k]))) {
        const [w, h] = size.split("x").map(Number),
          r = await page.evaluate(async ([w, h, weather, times, tries, way, held]) => {
            painted.size(w, h);
            if (way) painted.tune(Object.fromEntries(way.split(",").map((o) => [o.split("=")[0], Number(o.split("=")[1])])));
            if (!held) painted.set({ weather });
            for (let k = 0; k < 4; k++) painted.draw(1 / 30);
            const o = await painted.passes({ times, tries });
            // (a check of the clouds in the valleys says whether there were any)
            return { ...o, sea: painted.parts.dev().last.m.uniforms.sea?.value.y ?? 0 };
          }, [w, h, weather, Number(opt("times", 4)), Number(opt("tries", 3)), way, !!opt("show", "")]),
          sum = r.steps.reduce((a, s) => a + s.ms, 0);
        console.log(`\n${size}, ${weather}${way && `, ${way}`}: a frame ${r.whole.toFixed(1)} ms; its ${r.steps.length} steps together ${sum.toFixed(1)}; to change pictures ${r.change.toFixed(3)} each${r.sea > 0.003 ? `; a sea of cloud (${r.sea.toFixed(2)})` : ""}`);
        for (const s of r.steps) console.log(`${s.ms.toFixed(2).padStart(8)}${s.give === undefined ? "" : ` ±${s.give.toFixed(2).padEnd(5)}`}  ${s.name.padEnd(34)} ${s.size.padEnd(32)} ${(s.tris / 1e6).toFixed(2).padStart(5)}M, ${s.calls} draws`);
        console.log(`          the scene without: ${Object.entries(r.sceneWithout).map(([k, v]) => `${k} ${v.toFixed(2)}`).join(", ")}`);
        console.log(since());
      }
  if (what.includes("late")) {
    await whole("late");
    // (--profile: and which functions it is that take the time, their own, of what is not waiting)
    const cdp = args.includes("--profile") && (await profiler(page));
    const r = await page.evaluate(async ([pace, lays, most, drawn]) => {
      const P = painted, L = P.parts, all = [], gl = P.renderer.getContext(), px = new Uint8Array(4), done = () => P.notes.filter((n) => n.what === "fine").length;
      let now = {}, deep = [];
      // (what a function calls that is timed itself is not counted as its own)
      const timed = (o, k, name) => { const f = o[k]; o[k] = function (...a) { const t = performance.now(); deep.push(0); try { return f.apply(this, a); } finally { const d = performance.now() - t; now[name] = (now[name] ?? 0) + d - deep.pop(); if (deep.length) deep[deep.length - 1] += d; } }; };
      timed(P.wood(), "see", "trees"); timed(P.low(), "see", "low things"); timed(L.land, "aim", "land"); timed(L.grass, "see", "grass"); timed(P.horizon, "look", "horizon"); timed(L.light, "follow", "far shadows"); timed(L.light, "set", "light"); timed(L.grids, "swap", "swap"); timed(L.grids, "fill", "fill"); timed(L.light, "hillsOf", "hills' shadows");
      for (const w of [P.wood(), P.low()]) timed(w, "plant", "plant"), timed(w, "sorted", "sorted"), timed(w, "from", "origin"), timed(w, "add", "a new shape");
      P.quiet(!drawn);
      if (drawn) timed(P.renderer, "render", "telling the card"), timed(P.style(), "draw", "brushes"), timed(L.dev(), "run", "develop");
      if (drawn) for (const [name, ks] of Object.entries({ "buffers sent": ["bufferData", "bufferSubData"], "pictures sent": ["texImage2D", "texSubImage2D"], "draws": ["drawElements", "drawElementsInstanced", "drawArraysInstanced"], "a shader": ["linkProgram", "getProgramParameter"] })) for (const k of ks) timed(gl, k, name);
      P.walk(true, pace);
      for (const k in P.jobs ?? {}) delete P.jobs[k];
      const n0 = done(), until = performance.now() + most * 1000;
      let least = 1e9;
      for (let i = 0; done() < n0 + lays && performance.now() < until; i++) {
        if (i % 30 === 0) least = Math.min(least, P.where().room);
        const n = P.notes.length; now = {};
        const t = performance.now(); P.step(1 / 30); const t1 = performance.now(); P.draw(1 / 30); const t2 = performance.now();
        if (drawn) gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
        if (i > 5) all.push({ ms: t2 - t, step: t1 - t, draw: t2 - t1, now, busy: P.busy(), what: P.notes.slice(n).map((x) => x.what).join("+") });
        await new Promise((f) => setTimeout(f, P.busy() ? 4 : 0));
      }
      // choosing the land's patches with nothing remembered, as in the frame new land comes in
      const G = L.grids, anew = [];
      for (let k = 0; k < 9; k++) { G.tops.clear(); G.changes++; now = {}; P.draw(0); anew.push(now.land); await new Promise((f) => setTimeout(f, 30)); }
      const at = L.land.mesh.geometry.getAttribute("patchAt").array, n = L.land.tell.drawn; let sum = 0;
      for (let i = 0; i < n * 4; i++) sum = (sum * 31 + Math.round(at[i])) % 1000003;
      P.quiet(false);
      return { all, along: P.where().along, anew: anew.sort((a, b) => a - b)[4], tell: { ...L.land.tell }, sum, jobs: P.jobs, room: least };
    }, [pace, Number(opt("lays", 3)), Number(opt("s", 70)), args.includes("--drawn")]);
    if (cdp) {
      await functions(cdp, r.all.length);
    }
    const T = r.all.map((f) => f.ms).sort((a, b) => a - b), q = (k) => T[Math.floor((T.length - 1) * k)].toFixed(1);
    console.log(`${T.length} frames, ${Math.round(r.along)} m, ${args.includes("--drawn") ? "" : "nothing drawn: "}the processor's half take ${q(0.5)} ms, 99 in 100 under ${q(0.99)}, the longest ${q(1)}`);
    console.log(`  the land's patches chosen anew: ${r.anew.toFixed(1)} ms (${r.tell.drawn} drawn, ${r.tell.hidden} hidden; which: ${r.sum})`);
    const line = (f) => console.log(`  ${f.ms.toFixed(1).padStart(6)} (step ${f.step.toFixed(1)}, draw ${f.draw.toFixed(1)}): ${Object.entries(f.now).filter((e) => e[1] > 0.3).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(", ")}${f.what && ` [${f.what}]`}`);
    console.log(`  asked of the workers (how many, and how long one took at most from being asked): ${Object.entries(r.jobs ?? {}).map(([k, v]) => `${k} ${v.n}, ${(v.most / 1000).toFixed(1)} s`).join("; ")}; the fine land always reached ${Math.round(r.room)} m`);
    for (const [k, busy] of [["land is being made", true], ["none is", false]]) { const t = r.all.filter((f) => f.busy === busy).map((f) => f.ms).sort((a, b) => a - b), at = (x) => (t[Math.floor((t.length - 1) * x)] ?? 0).toFixed(1); console.log(`  while ${k}: ${t.length} frames, half ${at(0.5)} ms, 99 in 100 under ${at(0.99)}, the longest ${at(1)}`); }
    console.log("  the frames in which land came in or the origin moved:");
    r.all.filter((f) => f.what).slice(0, 14).forEach(line);
    console.log("  the longest:");
    [...r.all].sort((a, b) => b.ms - a.ms).slice(0, 14).forEach(line);
    console.log(since());
  }
  if (what.includes("jumps")) {
    await whole("jumps");
    // (how long a jump is waited for, and what is missing or changes after its first picture, wherever one turns: --places=4,1,5,22.66km (a kilometre: as the day's bar takes one there) --look: with pictures all round, at once and when all is done. On a real card for the times)
    for (const place of opt("places", "4,1,5").split(",").map((v) => (v.endsWith("km") ? v : Number(v)))) {
      const r = await page.evaluate(async ([place, look, views]) => {
        const P = painted, c = document.getElementById("view"), t = document.createElement("canvas"), rest = () => new Promise((f) => setTimeout(f, 1)), [W, H] = [(t.width = c.width), (t.height = c.height)], g = t.getContext("2d", { willReadFrequently: true });
        const n0 = P.jobs.tree?.n ?? 0, w0 = ["band", "tree"].map((k) => P.jobs[k]?.work ?? 0);
        if (typeof place === "number") await P.go(place);
        else for (void P.seek(1000 * parseFloat(place)); !(P.ready() && P.aim() === undefined && Math.abs(P.where().day - 1000 * parseFloat(place)) < 120); ) await rest();
        // (what the workers have not answered by now stays away until all these pictures are taken: so what the first one lacks is seen, however slowly this machine draws)
        const pending = P.waits(); if (look) window.holdWorkers(true);
        // (the first second as it is shown, before anything else is asked of the page: a picture after so many frames; wind and water stand)
        const dev = P.parts.dev(), out = dev.out, clock = P.time?.() ?? 40, still = (d) => { P.set({ time: clock - d }); P.draw(d); }, grab = () => { const px = new Uint8Array(4 * out.width * out.height); P.renderer.readRenderTargetPixels(out, 0, 0, out.width, out.height, px); return px; }, early = [];
        if (look) { P.quiet(true); for (let i = 0; i <= 30; i++) { P.step(1 / 30); dev.quiet = ![0, 1, 3, 10, 30].includes(i); still(1 / 30); if (!dev.quiet) early.push([i, grab()]); await rest(); } dev.quiet = true; P.quiet(false); }
        const yaw = P.eye.yaw, trek = { ...P.goings().at(-1) }, shapes = (P.jobs.tree?.n ?? 0) - n0, work = ["band", "tree"].map((k, i) => ((P.jobs[k]?.work ?? 0) - w0[i]) / 1000), trees = P.wood().T.length / 6;
        const all = () => { P.parts.light.noWood = true; const v = views.map((a) => { P.eye.yaw = yaw + a; P.set({ time: clock }); P.quiet(true); for (const w of [P.wood(), P.low()]) w.again = true; for (let i = 0; i < 3 || (i < 40 && (P.wood().job || P.low().job)); i++) P.draw(0); P.quiet(false); P.pose(1e3); P.style().resize(W, H, true); for (let i = 0; i < 4; i++) P.draw(0); g.drawImage(c, 0, 0); return g.getImageData(0, 0, W, H).data; }); P.eye.yaw = yaw; P.parts.light.noWood = false; return v; };
        // (which shapes that are wanted, in any direction, at their distance, are not there)
        const lacks = () => [P.wood(), P.low()].map((w) => [...w.wanted(w.T, { x: P.where().x, z: P.where().z, yaw }, 3.2, 0, true)].filter(([k, u]) => u === 0 && !w.kinds.get(Math.floor(k / 3))?.meshes[k % 3]).length);
        const lack = lacks(), a = look && all(); if (look) window.holdWorkers(false); const t0 = performance.now();
        for (let k = 0; (P.completing() || P.busy()) && k < 30000; k++) { P.step(0); if (k % 3 === 0) await rest(); }
        const after = performance.now() - t0;
        P.parts.light.turn(9);
        let late = [];
        if (look) { P.quiet(true); dev.quiet = true; for (let i = 0; i < 60; i++) P.step(1 / 30), still(1 / 30); dev.quiet = false; still(1 / 30); const e = grab(); P.quiet(false); late = early.map(([i, v]) => { let s = 0, n = 0; for (let k = 0; k < v.length; k++) { const d = Math.abs(v[k] - e[k]); s += d; if (d > 24) n++; } return `${i}: ${(s / v.length).toFixed(2)} ${n}`; }); }
        const b = look && all();
        return { place, late, pending, km: P.day() / 1000, trek, shapes, work, lack, trees: [trees, P.wood().T.length / 6], after, off: a && a.map((v, i) => { let s = 0, m = 0, n = 0; for (let k = 0; k < v.length; k++) { const d = Math.abs(v[k] - b[i][k]); s += d; if (d > m) m = d; if (d > 24) n++; } return [+(s / (3 * W * H)).toFixed(2), m, n]; }) };
      }, [place, args.includes("--look"), opt("views", "0,0.8,1.6,2.4,3.14,-2.4,-1.6,-0.8").split(",").map(Number)]);
      const o = r.trek;
      tell(!r.lack[0] && !r.lack[1] && r.trees[0] === r.trees[1] && (!r.off || r.off.every(([m]) => m < 0.3)), `${r.km.toFixed(1)} km: land ${(o.land / 1000).toFixed(2)} s, shapes ${((o.shapes - o.land) / 1000).toFixed(2)}, light ${((o.lit - o.shapes) / 1000).toFixed(2)}, first picture ${((o.shown - (o.asked ?? o.lit)) / 1000).toFixed(2)}: ${(o.shown / 1000).toFixed(2)} s; ${r.shapes} shapes, work of the workers ${r.work[0].toFixed(1)} s for the land, ${r.work[1].toFixed(1)} for shapes; shapes missing all round ${r.lack.join(" and ")}; trees ${r.trees.join(", then ")}; all done ${(r.after / 1000).toFixed(1)} s later${r.off ? `; the picture all round, at once against then (mean, most, points by more than 24): ${r.off.map((v) => v.join(" ")).join("; ")}; while the workers' answers were held back (${JSON.stringify(r.pending)}), as shown after so many frames, against then (mean, numbers by more than 24): ${r.late.join("; ")}` : ""}`);
    }
    console.log(since());
  }
  if (what.includes("legs")) {
    await whole("legs");
    // (several stretches one after another, each as `time` walks: --legs=27.7x6,27.7x30: at so many km, at that pace, for --s seconds. For holding one version against another on a real card)
    for (const [km, by, less] of opt("legs", "27.7x6,27.7x30").split(",").map((l) => l.match(/^([\d.]+)x([\d.]+)(?:-(\w+))?$/)).map((m) => [Number(m[1]), Number(m[2]), m[3]])) {
      const r = await page.evaluate(async ([km, pace, s, less, lead, call]) => {
        const P = painted, gl = P.renderer.getContext(), px = new Uint8Array(4), done = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px), rest = () => new Promise((f) => setTimeout(f, 0)), all = [];
        // (what is left out is still there, but on a layer no camera sees)
        for (const [what, l] of [["sand", [P.parts.drift?.mesh]], ["birds", P.life.meshes ?? P.life.flocks.map((f) => f.mesh)]]) for (const m of l) m?.layers.set(what === less ? 31 : 0);
        P.walk(false);
        await P.stand(km * 1000);
        for (let k = 0; (P.completing?.() || P.busy()) && k < 20000; k++) P.step(0), await rest();
        P.walk(true, pace);
        if (call && P.life.lives && P.life.come) P.life.clear(P.about().now), call === "feed" ? (P.life.next.feed = P.about().now) : P.life.come("feed", P.about(), call);
        for (let i = 0; i < lead; i++) { P.step(1 / 30); P.draw(1 / 30); if (i % 10 === 9) done(), await rest(); }
        const until = performance.now() + s * 1000, a0 = P.where().along;
        // (each frame a thirtieth of a second on, however long it took: so both versions walk through the same)
        while (performance.now() < until) { const n = P.notes.length, t = performance.now(); P.step(1 / 30); const t1 = performance.now(); P.draw(1 / 30); const t2 = performance.now(); done(); const t3 = performance.now(); all.push([t3 - t, t1 - t, t2 - t1, t3 - t2, P.notes.slice(n).map((x) => x.what).join("+"), P.renderer.info.render.triangles]); await rest(); }
        P.walk(false);
        return { all, m: P.where().along - a0, where: document.getElementById("place").textContent, birds: (P.life.meshes ?? []).filter((m) => m.visible).length };
      }, [km, by, Number(opt("s", 20)), less, Number(opt("lead", 90)), opt("legs", "").includes(`${km}x${by}-birds`) && opt("call", "")]);
      const T = r.all.map((f) => f[0]).sort((a, b) => a - b), q = (k) => T[Math.floor((T.length - 1) * k)].toFixed(1), tri = r.all.map((f) => f[5]).sort((a, b) => a - b);
      console.log(`${r.where}, ${by}x${less ? ` without the ${less}` : ""}${r.birds ? ` (${r.birds} flocks about)` : ""}: ${T.length} frames, ${Math.round(r.m)} m: half ${q(0.5)}, 95 in 100 ${q(0.95)}, 99 ${q(0.99)}, longest ${q(1)}; over 33.4: ${T.filter((t) => t > 33.4).length}; triangles half ${(tri[tri.length >> 1] / 1e6).toFixed(1)} M, most ${(tri.at(-1) / 1e6).toFixed(1)}; the longest (step, draw, card): ${[...r.all].sort((a, b) => b[0] - a[0]).slice(0, 5).map((f) => `${f[0].toFixed(0)}: ${f.slice(1, 4).map((v) => v.toFixed(0)).join(" ")}${f[4] ? ` (${f[4].slice(0, 60)})` : ""}`).join("; ")}`);
    }
    console.log(since());
  }
  if (what.includes("welcome")) {
    // (the owner, 2026-12-24: nothing may pop. At none of sixteen places anybody stood in the first picture, and 42 herds and people came at once in full view after it, a frame later or as late as their shapes)
    const r = await page.evaluate(async () => {
      const P = painted, rest = (n) => new Promise((f) => setTimeout(f, n)), out = [];
      for (let i = 0; i < P.places().length; i++) {
        await P.go(i);
        const w = P.where(), yaw = P.eye.yaw, first = new Set(P.herds.all), told = (h) => { const [x, z] = [h.herd.home.x - w.x, h.herd.home.z - w.z], a = Math.atan2(x, z) - yaw, view = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.75; return { bad: view && !h.soft, text: `${h.herd.animals?.length ?? 1} ${h.kind} ${Math.round(Math.hypot(x, z))} m${view ? " in view" : ""}` }; };
        for (let k = 0; (P.completing() || P.busy() || k < 240) && k < 6000; k++) { P.step(k < 240 ? 1 / 30 : 0); await rest(k < 240 ? 8 : 1); }
        const later = P.herds.all.filter((h) => !first.has(h)).map(told);
        out.push({ km: w.day / 1000, first: [...first].map((h) => told(h).text), hard: later.filter((q) => q.bad).map((q) => q.text), soft: later.filter((q) => !q.bad).map((q) => q.text) });
      }
      return out;
    });
    for (const o of r) tell(!o.hard.length, `${o.km.toFixed(1)} km: there at first ${o.first.join(", ") || "nobody"}; at once in view after it ${o.hard.join(", ") || "nobody"}; softly, or out of view, ${o.soft.join(", ") || "nobody"}`);
    console.log(since());
  }
  if (what.includes("stalls")) {
    // (by the clock, but of the page's own work only, which hardly depends on the card. Of the parts, those within are named after what called them)
    const most = Number(opt("most", 100)),
      r = await page.evaluate(async ([place, pace, secs, most, at]) => {
        const P = painted, inside = [], out = []; let now = [];
        for (const [n, o] of Object.entries({ ...P.parts, wood: P.wood() })) if (o && typeof o === "object" && n !== "cam") for (const k of Object.getOwnPropertyNames(Object.getPrototypeOf(o))) {
          const f = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(o), k)?.value;
          if (typeof f !== "function" || k === "constructor") continue;
          o[k] = function (...a) { const t = performance.now(), d = inside.length; inside.push(k); try { return f.apply(this, a); } finally { inside.length = d; const ms = performance.now() - t; if (ms > most / 4) now.unshift(`${n}.${k} ${ms.toFixed(0)}`); } };
        }
        // (what is built must be made once: what is made, dropped and made again comes and goes 700 m off, and all far shadows are drawn anew each time)
        const made = new Map(), add = P.works.add; P.works.add = function (...a) { if (a[7]) made.set(a[7].s, (made.get(a[7].s) ?? 0) + 1); return add.apply(this, a); };
        await (at ? P.stand(at * 1000) : P.go(place)); made.clear(); P.walk(true, pace);
        const t0 = performance.now(); let n = 0, long = 0, whole = 0;
        while (performance.now() - t0 < secs * 1000) { now = []; const t = performance.now(); P.step(1 / 30); const ms = performance.now() - t; n++; long = Math.max(long, ms); if (ms > most) out.push(`${((t - t0) / 1000).toFixed(1)} s: ${ms.toFixed(0)} ms: ${now.join(", ") || "?"}`); if (!whole && !P.busy()) whole = t - t0; await new Promise((f) => setTimeout(f, 12)); }
        return { n, long, out, whole, again: [...made].filter(([, k]) => k > 1).map(([m, k]) => `${(m / 1000).toFixed(2)} km ${k} times`) };
      }, [Number(opt("place", 1)), Number(opt("pace", 6)), Number(opt("s", 30)), most, Number(opt("at", 0))]);
    tell(!r.out.length, `the page's own work takes at most ${r.long.toFixed(0)} ms a frame, in ${r.n} frames${r.whole ? `, all laid after ${(r.whole / 1000).toFixed(0)} s` : " (NOT ALL LAID YET: --s= longer)"}; over ${most}: ${r.out.join("; ") || "none"}`);
    tell(!r.again.length, `what is built is made once: ${r.again.length ? `made again and again: ${r.again.join(", ")}` : "nothing made twice"}`);
  }
  if (what.includes("roofs")) {
    const out = join(dir, "roofs.mjs"), day = String(opt("seed", "20261223"));
    await esbuild().build({ stdin: { contents: 'export { roofs, pierced } from "./sums/roofs";', resolveDir: from, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: out, logLevel: "error" });
    const { roofs, pierced } = await import(out), said = execFileSync("node", [join(from, "worlds.mjs"), join(tmpdir(), "painted-worlds"), `--from=${day}`, "--days=1"], { encoding: "utf8" }), all = roofs(join(said.trim().split("\n").pop().replace(/: \d+ days?,.*/, ""), `${day}.bin`));
    if (!all.length) tell(false, `no such rock on ${day}: a trial day has it (LANDS=new --seed=20261227)`);
    // (how fast, by hand so high, risen by itself so high, from so far before it, to so far behind its beginning or its end)
    const walks = [[1, 4.6, 28, -170, 60, 0], [6, 4.6, 28, -260, 0, 120], [6, 40, 0, -260, 0, 160], [30, 40, 0, -620, 0, 300], [30, 4.6, 0, -300, 0, 100]], only = opt("only", "");
    for (const r of all) {
      console.log(`     ${r.as}: ${(r.from / 1000).toFixed(2)} to ${(r.to / 1000).toFixed(2)} km, ${r.low.toFixed(1)} m high over the way at the lowest`);
      for (const [i, [pace, hand, risen, a, b, c]] of walks.entries()) {
        if (only !== "" && Number(only) !== i) continue;
        // (the canyon's town lies right before the day's end, where the walk halts)
        const { path, to, them } = await page.evaluate(async ([pace, hand, risen, from, to1]) => {
          const P = painted, to = Math.min(to1, P.long() - 6), out = [], dt = pace < 3 ? 1 / 10 : 1 / 30, t0 = performance.now();
          P.eye.up = hand; await P.stand(from); P.walk(true, pace); Object.assign(P.rise, { on: true, to: risen, now: risen, v: 0, t: 0, stay: 1e9 }); P.pose(2);
          for (let k = 0; P.day() < to && k < 9000 && performance.now() - t0 < 200000; ) { if (P.where().room < 320) { P.step(0); await new Promise((f) => setTimeout(f, 2)); continue; } P.step(dt); P.set({ time: P.time() + dt }); P.pose(dt); const w = P.where(); out.push([w.x, P.parts.cam.position.y, w.z, w.day, dt]); if (++k % 15 === 0) await new Promise((f) => setTimeout(f, 0)); }
          P.eye.up = 4.6; return { path: out, to, them: !!P.herds.party };
        }, [pace, hand, risen, r.from + a, c ? r.to + c : r.from + b]), got = pierced([r], path), v = path.map((q, k) => (k ? (q[1] - path[k - 1][1]) / q[4] : 0)), jerk = Math.max(...v.slice(2).map((w, k) => Math.abs(w - v[k + 1]))), done = path.at(-1)[3] >= to - 1;
        // (with the travellers along the camera has shots of its own, down to them and up again: how it moves is judged without them, --with=&alone)
        tell(!got.n && done && (them || jerk < 1 + 0.05 * pace), `${pace}x, ${hand > 5 ? `${hand} m up by hand` : risen ? `risen by itself, ${risen} m` : "at eye height"}, ${path.length} frames: ${got.n ? `in the rock or over it in ${got.n}, by ${got.most.toFixed(1)} m at ${(got.at / 1000).toFixed(3)} km` : `under it all the way, ${got.near.toFixed(1)} m at the nearest`}; it goes up or down by ${Math.max(...v.map(Math.abs)).toFixed(1)} m/s at most, and that changes by ${jerk.toFixed(2)} in a frame${done ? "" : " (NOT ALL OF IT WALKED)"}`);
      }
      if (only !== "") continue;
      const jumps = [];
      for (const k of [0.04, 0.25, 0.5, 0.75, 0.96]) jumps.push(...(await page.evaluate(async (at) => { const P = painted; P.eye.up = 40; P.walk(false, 1); await P.stand(at); P.pose(0); const w = P.where(), a = [[w.x, P.parts.cam.position.y, w.z, w.day, 0]]; P.eye.up = 4.6; return a; }, r.from + k * (r.to - r.from))));
      const got = pierced([r], jumps); tell(!got.n, `five jumps into it with the view 40 m up: ${got.n ? `in the rock ${got.n} times, by ${got.most.toFixed(1)} m at the most` : `under it each time, ${got.near.toFixed(1)} m at the nearest`}`);
    }
  }
  if (what.includes("ends")) {
    for (const pace of String(opt("paces", "1,6,30")).split(",").map(Number)) {
      const r = await page.evaluate(async (pace) => {
        const P = painted, rest = () => new Promise((f) => setTimeout(f, 1)), long = P.long(), v = 1.35 * pace;
        await P.stand(long - Math.max(12, 5 * v)); P.walk(true, pace);
        const at0 = P.day(); let most = 0, secs = 0, fastest = 0;
        // (so long that who does not stop goes well past it; what has to load meanwhile is waited for, and does not count)
        for (let k = 0, n = Math.round(25 / (1 / 30)); k < n; k++) { const w = P.where(); if (w.room < 320) { P.step(0); await rest(); if (++secs < 3000) k--; continue; } P.step(1 / 30); P.set({ time: P.time() + 1 / 30 }); fastest = Math.max(fastest, P.where().going); most = Math.max(most, P.day()); if (k % 10 === 0) await rest(); }
        const end = P.where(), still = P.still(), bar = Number(document.getElementById("day").getAttribute("aria-valuenow")), says = document.getElementById("walk").textContent;
        document.getElementById("walk").click(); let after = P.day(); const t = performance.now();
        while (performance.now() - t < 60000 && ((after = P.day()) > 500 || P.aim() !== undefined)) { P.step(1 / 30); await new Promise((f) => setTimeout(f, 20)); }
        return { long, at0, most, day: P.day(), end: end.day, going: end.going, walking: still.walking, says, bar, after, fastest };
      }, pace);
      const ok = Math.abs(r.end - r.long) < 3 && r.most < r.long + 1 && r.going < 0.01 && !r.walking && r.after < 500;
      tell(ok, `at ${pace}x from ${(r.at0 / 1000).toFixed(3)} km: the bar ends at ${(r.long / 1000).toFixed(3)} km, the walk ${r.walking ? `goes on past ${(r.end / 1000).toFixed(3)} km` : `ends at ${(r.end / 1000).toFixed(3)} km`} (${r.going.toFixed(2)} m/s then, ${r.fastest.toFixed(1)} at most; the button says ${r.says}); pressed again, one is at ${(r.after / 1000).toFixed(3)} km`);
    }
  }
  if (what.includes("time")) {
    const r = await page.evaluate(async ([pace, s]) => {
      const P = painted, gl = P.renderer.getContext(), px = new Uint8Array(4), all = [], n0 = P.notes.length;
      P.walk(true, pace);
      for (let i = 0; i < 40; i++) P.step(1 / 60), P.draw(1 / 60);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); // (the card has caught up)
      const until = performance.now() + s * 1000;
      let last = performance.now();
      while (performance.now() < until) {
        const t = performance.now(), dt = Math.min(0.1, (t - last) / 1000); last = t;
        const n = P.notes.length, c = P.busy();
        P.step(dt); const t1 = performance.now(); P.draw(dt); const t2 = performance.now(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const t3 = performance.now();
        all.push([t3 - t, t1 - t, t2 - t1, t3 - t2, c ? 1 : 0, P.notes.slice(n).map((x) => x.what).join("+")]);
        await new Promise((f) => setTimeout(f, 0));
      }
      return { all, notes: P.notes.slice(n0), where: P.where() };
    }, [pace, Number(opt("s", 60))]);
    const T = r.all.map((f) => f[0]), q = (a, k) => [...a].sort((x, y) => x - y)[Math.floor((a.length - 1) * k)] ?? 0, f1 = (x) => x.toFixed(1);
    console.log(`${T.length} frames at ${opt("w", 1920)}x${opt("h", 1080)}, ${pace}x, ${Math.round(r.where.along)} m walked: half take ${f1(q(T, 0.5))} ms, 99 in 100 under ${f1(q(T, 0.99))}, the longest ${f1(q(T, 1))}`);
    console.log(`  while land is made: half ${f1(q(r.all.filter((f) => f[4]).map((f) => f[0]), 0.5))}, longest ${f1(q(r.all.filter((f) => f[4]).map((f) => f[0]), 1))}; the layings: ${r.notes.filter((n) => n.ms).map((n) => `${n.what} ${(n.ms / 1000).toFixed(1)} s`).join(", ") || "none"}`);
    console.log(`  half of them: step ${f1(q(r.all.map((f) => f[1]), 0.5))}, draw ${f1(q(r.all.map((f) => f[2]), 0.5))}, card ${f1(q(r.all.map((f) => f[3]), 0.5))}; 95 in 100: ${[1, 2, 3].map((k) => f1(q(r.all.map((f) => f[k]), 0.95))).join(", ")}`);
    console.log("  the longest (all: step, draw, card):", [...r.all].map((f, i) => [i, ...f]).sort((a, b) => b[1] - a[1]).slice(0, 8).map((f) => `#${f[0]} ${f1(f[1])}: ${f1(f[2])}, ${f1(f[3])}, ${f1(f[4])}${f[6] ? ` (${f[6]})` : f[5] ? " (making)" : ""}`).join("; "));
    tell(q(T, 1) < 33.4, `no frame takes longer than a thirtieth of a second (${T.filter((t) => t > 33.4).length} do)`);
  }
} finally {
  await browser.close();
  rmSync(dir, { recursive: true });
}
process.exitCode = bad ? 1 : 0;

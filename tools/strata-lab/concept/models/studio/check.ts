// Checks every model, at every detail and a spread of ages and seeds, for the faults a picture
// would not show at once: bad numbers, triangles that point at vertices that are not there, a foot
// off the origin, wind weights out of range or a stem that moves at the ground, a far model that
// is too heavy. Prints the triangle counts and the time to make each.
//
//   npx tsx tools/strata-lab/concept/models/studio/check.ts            all, several at a time
//   npx tsx tools/strata-lab/concept/models/studio/check.ts oak deer   only these

import { spawn } from "node:child_process";
import { availableParallelism } from "node:os";
import { MODELS, type MeshData } from "../index";
import { bounds } from "../mesh";
import { PAINT_BUDGET } from "../painted";
import { BEASTS, beastBudget } from "../painted-beasts";
import { GROUND, groundBudget } from "../painted-ground";
import { LANDS, landBudget } from "../painted-lands";
import { ROCKS, rockBudget } from "../painted-rocks";
import { SHRUBS, shrubBudget } from "../painted-shrubs";

const BUDGET = [1500, 13500, 40000];
const ALOFT = ["skystone", "painted-hanggreen"]; // these hang in the air, or on a wall: the rules about the ground do not apply, and they carry trees
const OVER = ["painted-giant", "painted-ropebridge", "painted-edgehouse", "painted-washline", "painted-flagline"]; // these lie over a gorge: what hangs from them hangs below both rims
// the broadleaves are heavier than the conifers near the camera: their crowns are leaves all through
const ROOMY: Record<string, number> = { skystone: 3, willow: 2.4, beech: 2.4, oak: 2.4, maple: 2.2, poplar: 1.8, pine: 2.4, birch: 1.4, "ancient-oak": 3.6, house: 1.8, townhouse: 1.13 }; // triangles a model may have at detail 0, 1, 2
// what is painted has triangles of its own; that each is one thing at every distance is sheet.ts's to check
const isRock = (name: string) => name.slice(8) in ROCKS,
  isLow = (name: string) => name.startsWith("painted-") && (name.slice(8) in GROUND || name.slice(8) in LANDS);
const isBeast = (name: string) => name.slice(8) in BEASTS && name.startsWith("painted-");
const budget = (name: string, detail: number) => (isBeast(name) ? (BEASTS[name.slice(8)].budget ?? beastBudget)[detail] : isLow(name) ? (landBudget(name.slice(8)) ?? groundBudget(name.slice(8)))[detail] : isRock(name) ? rockBudget(name.split("-")[1], detail) : name.slice(8) in SHRUBS ? shrubBudget(name.slice(8))[detail] : name.startsWith("painted-") ? PAINT_BUDGET[detail] : BUDGET[detail] * (ROOMY[name] ?? 1));
let bad = 0;
const fail = (msg: string) => {
  bad++;
  console.log("  FAIL " + msg);
};
function scan(tag: string, meshes: MeshData[]): number {
  let tris = 0;
  for (const m of meshes) {
    const nv = m.positions.length / 3;
    if (m.colors.length !== nv * 3) fail(`${tag}: colours do not match vertices`);
    if (m.normals && m.normals.length !== nv * 3) fail(`${tag}: normals do not match vertices`);
    if (m.wind && m.wind.length !== nv) fail(`${tag}: wind does not match vertices`);
    for (const [what, arr] of [["positions", m.positions], ["colours", m.colors], ["normals", m.normals], ["wind", m.wind]] as const)
      if (arr) for (let i = 0; i < arr.length; i++) if (!Number.isFinite(arr[i])) return fail(`${tag}: ${what} holds a bad number at ${i}`), tris;
    for (let i = 0; i < m.colors.length; i++) if (m.colors[i] < 0 || m.colors[i] > 1) fail(`${tag}: a colour out of 0-1`);
    if (m.normals)
      for (let i = 0; i < nv; i++) {
        const l = Math.hypot(m.normals[i * 3], m.normals[i * 3 + 1], m.normals[i * 3 + 2]);
        if (Math.abs(l - 1) > 0.02) {
          fail(`${tag}: a normal of length ${l.toFixed(3)}`);
          break;
        }
      }
    if (m.indices) {
      if (m.indices.length % 3) fail(`${tag}: indices are not whole triangles`);
      for (let i = 0; i < m.indices.length; i++) if (m.indices[i] >= nv) return fail(`${tag}: an index past the last vertex`), tris;
      tris += m.indices.length / 3;
    } else tris += nv / 3;
    if (m.wind)
      for (let i = 0; i < nv; i++) {
        if (m.wind[i] < 0 || m.wind[i] > 1) fail(`${tag}: wind out of 0-1`);
        // nothing at the ground may move
        if (m.kind === "bark" && !ALOFT.some((a) => tag.startsWith(a)) && m.positions[i * 3 + 1] <= 0.01 && m.wind[i] > 0.001) fail(`${tag}: the stem moves at the ground`);
      }
    // foliage must not reach under the ground
    if (m.kind === "foliage" && ![...ALOFT, ...OVER].some((a) => tag.startsWith(a))) for (let i = 0; i < nv; i++) if (m.positions[i * 3 + 1] < -0.05) return fail(`${tag}: foliage under the ground`), tris;
  }
  return tris;
}
const asked = process.argv.slice(2),
  strange = asked.filter((n) => !MODELS[n]);
if (strange.length) {
  console.log(`no such model: ${strange.join(", ")}`);
  process.exit(1);
}
if (!asked.length) {
  // one process to a model, as many at once as there are cores; printed in order
  const names = Object.keys(MODELS),
    said: string[] = [];
  let next = 0,
    failed = 0;
  const worker = async () => {
    while (next < names.length) {
      const i = next++;
      said[i] = "";
      const code = await new Promise<number | null>((done) => {
        const c = spawn(process.execPath, [...process.execArgv, process.argv[1], names[i]], { stdio: ["ignore", "pipe", "inherit"] });
        c.stdout.on("data", (d) => (said[i] += d));
        c.on("close", done);
      });
      if (code !== 0) failed++;
    }
  };
  await Promise.all(Array.from({ length: Math.min(availableParallelism(), 8) }, worker));
  const lines = said.map((s) => s.split("\n"));
  console.log(lines[0][0]);
  for (const l of lines) console.log(l.slice(1, -2).join("\n"));
  console.log(failed ? `${failed} models FAILED` : `all ${names.length} models pass`);
  process.exit(failed ? 1 : 0);
}
// what a seed does not vary by itself, by seed
const POSES: Record<string, Record<string, number | string>[]> = {
  walker: [
    {},
    { gait: "walk", cloak: 1, head: "hood" },
    { gait: "sit", cloak: 1, head: "hood" },
    { gait: "sit", arms: "mend", head: "cap", cloak: 0 },
    { arms: "haul", cloak: 0, beard: 1 },
    { gait: "walk", arms: "carry", apron: 1, cloak: 0 },
    { arms: "mend", head: "hood", scarf: 1 },
    { gait: "walk", lantern: 1, staff: 1, pack: 1 },
  ],
  // (not the moment of a run when it is off the ground)
  ...Object.fromEntries(Object.keys(BEASTS).map((n) => [`painted-${n}`, [{ clip: "walk", phase: 0.1 }, { clip: "walk", phase: 0.6 }, { clip: "run", phase: 0.2 }, { clip: "run", phase: 0.45 }, { clip: "graze", phase: 0.8 }, { clip: "graze", phase: 0.3 }, { clip: "raise", phase: 0.5 }, { clip: "raise", phase: 1 }]])),
  boat: [{ kind: "skiff" }, { kind: "skiff", turned: 1 }, { kind: "lugger", sail: "set" }, { kind: "lugger", sail: "stowed" }, { kind: "punt" }],
  pots: [{ n: 1 }, { n: 3 }, { n: 7 }, { n: 5 }],
  handcart: [{ load: "sacks" }, { load: "barrels" }, { load: "crates" }, { load: "hay" }, { load: "none" }],
  lamp: [{}, { lit: 0 }, {}],
  townhouse: [{}, { gable: "front", shop: 1 }, { gable: "side", jut: 1 }, { floors: 4, wide: 7 }, { floors: 2, wide: 4, lit: 1 }, { gable: "front", jut: 1, shop: 1, lit: 0.4 }, {}, { shop: 1, wide: 7 }],
  house: ["cottage", "netloft", "stilt", "inn"].map((shape) => ({ shape, lit: 0.5 })),
};
console.log("model      detail  triangles (min-max over ages and seeds)   height m     ms each");
for (const [name, model] of asked.map((n) => [n, MODELS[n]] as const))
  for (const detail of [0, 1, 2]) {
    let lo = 1e9,
      hi = 0,
      hmin = 1e9,
      hmax = 0,
      ms = 0,
      n = 0;
    for (const age of [0.05, 0.3, 0.6, 1])
      for (const crowd of [0, 0.8])
        for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
          const t0 = performance.now();
          const r = model(seed, { age, crowd, detail, ...POSES[name]?.[(seed - 1) % POSES[name].length] });
          ms += performance.now() - t0;
          n++;
          const meshes: MeshData[] = Array.isArray(r) ? r : [r];
          const tag = `${name} seed ${seed} age ${age} crowd ${crowd} detail ${detail}`;
          const tris = scan(tag, meshes);
          const [bl, bh] = bounds(meshes);
          if (bl[1] > 0.06 && name !== "painted-hanggreen") fail(`${tag}: the foot is above the ground`);
          if (name.startsWith("painted-") && !isRock(name) && !isLow(name) && !isBeast(name)) {
            // some of these lean, or are combed to one side, by design: it is the foot that must be at the origin
            const x: number[] = [],
              z: number[] = [],
              slack = 0.05 * (bh[1] - bl[1]);
            for (const m of meshes) if (m.kind === "bark") for (let i = 0; i < m.positions.length; i += 3) if (m.positions[i + 1] < -0.1) x.push(m.positions[i]), z.push(m.positions[i + 2]);
            if (!x.length || [x, z].some((q) => Math.min(...q) > slack || Math.max(...q) < -slack)) fail(`${tag}: its foot is not at the origin`);
          } else if (name !== "jetty" && name !== "painted-boathouse" && name !== "painted-hanggreen" && name !== "painted-kite" && Math.hypot((bl[0] + bh[0]) / 2, (bl[2] + bh[2]) / 2) > Math.max(1.5, 0.35 * (bh[1] - bl[1]), 0.06 * (bh[0] - bl[0]))) fail(`${tag}: the model is far off its origin`);
          if (tris > budget(name, detail)) fail(`${tag}: ${tris} triangles, over ${budget(name, detail)}`);
          lo = Math.min(lo, tris);
          hi = Math.max(hi, tris);
          hmin = Math.min(hmin, bh[1]);
          hmax = Math.max(hmax, bh[1]);
        }
    console.log(`${name.padEnd(10)} ${detail}       ${String(lo).padStart(6)} - ${String(hi).padEnd(6)}                     ${hmin.toFixed(1).padStart(5)} - ${hmax.toFixed(1).padEnd(5)} ${(ms / n).toFixed(1).padStart(6)}`);
  }
console.log(bad ? `${bad} FAILED` : "all models pass");
process.exit(bad ? 1 : 0);

// Does any animal of a herd ever get into the water? Herds of several kinds beside a winding river, startled every way, for some minutes each. Arithmetic only, a few seconds:
//   npx tsx tools/strata-lab/painted/ford.ts
import { Herd } from "./herd";
import { kindOf } from "./poses";

declare const process: { exitCode?: number };
// (a river 25 m wide, some way to the east of them)
const wet = (x: number, z: number, off: number) => Math.abs(x - off - 6 * Math.sin(z * 0.05)) < 12.5;
let bad = 0,
  runs = 0;
for (const name of ["stag", "bison", "hare", "gazelle"].filter((k) => { try { return kindOf(k); } catch { return false; } })) {
  const gaits = kindOf(name);
  for (let seed = 1; seed <= 12; seed++) {
    const off = 26 + 2 * seed,
      h = new Herd(seed, 8, gaits, 1, 0, 0, { free: (x, z) => !wet(x, z, off) }, 0);
    let worst = 0,
      n = 0;
    for (let t = 0; t < 150; t += 0.1) {
      h.live(t);
      if (Math.abs((t % 14) - 6) < 0.05) runs += +h.run(Math.sin(seed + t) * 80, Math.cos(seed * 2 + t) * 80, t);
      for (const a of h.animals) {
        const p = a.at(t);
        // (its hooves may be wet: a metre and a half in is a mistake)
        if (wet(p.x, p.z, off) && wet(p.x + 1.5, p.z, off) && wet(p.x - 1.5, p.z, off)) n++, (worst = Math.max(worst, t));
      }
    }
    if (n) bad++, console.log(`BAD  ${name}, herd ${seed}: in the river for ${(n / 10).toFixed(1)} s in all, last at ${worst.toFixed(1)} s`);
  }
}
console.log(`${bad ? "BAD" : "ok "}  herds beside a river, ${runs} runs`);
if (bad || !runs) process.exitCode = 1;

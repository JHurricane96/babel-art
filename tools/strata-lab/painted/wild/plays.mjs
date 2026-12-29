// Which scenes are written, and which animals can play each (scenes/index.ts), as one small file for the scout: he plans nothing that nobody can play. The scenes themselves bring the drawing along, and the day's worker shall not.
//   npx tsx tools/strata-lab/painted/wild/plays.mjs     after a scene was written or can be played by others; check.ts says when it is due
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { kindOfName } from "./ways";
import { SCENES } from "./scenes/index";
export const now = () => Object.fromEntries(Object.entries(SCENES).map(([k, s]) => [k, [...new Set(s.cast.flat().map((c) => kindOfName(c[0])))].sort().join(" ")]).sort((a, b) => (a[0] < b[0] ? -1 : 1)));
if (process.argv[1] === fileURLToPath(import.meta.url))
  writeFileSync(join(dirname(fileURLToPath(import.meta.url)), "plays.ts"), `// Written by plays.mjs, never by hand: each scene there is, and who can play it.\nexport const PLAYS: Record<string, string> = ${JSON.stringify(now(), null, 2)};\n`);

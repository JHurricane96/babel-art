// Every body on the skeleton, in all three finenesses: does the skeleton (painted/wild/rig.ts) count the same points as the kit that makes the body (concept/models/beast-kit.ts)? If not, the page
// says nothing to the visitor and that animal is never seen: the fox, hare, boar and piglet on 29 December 2026.
import assert from "node:assert/strict";
import test from "node:test";
import { BUILDS } from "../tools/strata-lab/painted/wild/builds";
import { skinOf } from "../tools/strata-lab/painted/wild/rig";

test("every animal of the scenes hangs on the skeleton in all its finenesses", () => {
  const bad = [];
  for (const [name, build] of Object.entries(BUILDS)) for (const detail of [0, 1, 2]) try { skinOf(build, detail); } catch (e) { bad.push(`${name}, fineness ${detail}: ${e.message}`); }
  assert.deepEqual(bad, []);
});

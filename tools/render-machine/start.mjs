// Turn the drawing machine on, asking again until its zone has a graphics card free (README.md):
//   node tools/render-machine/start.mjs PROJECT ZONE [--minutes=100]
// For Claude's session, whose network adds the key. Push the jobs first: once on, it costs money.
import { execFileSync } from "node:child_process";
const [project, zone] = process.argv.slice(2),
  minutes = Number(process.argv.find((a) => a.startsWith("--minutes="))?.slice(10) ?? 100),
  at = `https://compute.googleapis.com/compute/v1/projects/${project}/zones/${zone}/`,
  sleep = (s) => new Promise((r) => setTimeout(r, s * 1000)),
  // (with curl: the session's network, which adds the key, is one that Node does not use by itself)
  ask = async (path, method = "GET") => {
    const [body, code] = execFileSync("curl", ["-sS", "-m", "60", "-X", method, ...(method === "POST" ? ["-d", ""] : []), "-w", "\n%{http_code}", at + path], { encoding: "utf8" }).split(/\n(?=\d+$)/),
      j = JSON.parse(body || "{}");
    if (code !== "200") throw new Error(`${code} ${j.error?.message ?? ""}`);
    return j;
  },
  t0 = Date.now(),
  gone = () => Math.round((Date.now() - t0) / 60e3);
for (let tries = 1; ; tries++) {
  try {
    const { status } = await ask("instances/strata-render?fields=status");
    if (status === "RUNNING") {
      console.log(`on, after ${tries - 1} tries and ${gone()} minutes`);
      break;
    }
    if (status === "TERMINATED") {
      let op = await ask("instances/strata-render/start", "POST");
      for (let i = 0; i < 40 && op.status !== "DONE"; i++) await sleep(3), (op = await ask(`operations/${op.name}`));
      const e = op.error?.errors?.[0];
      if (!e) continue; // (look whether it is on)
      // (QUOTA: the project's one card is in use for a moment, by the survey of which cards are free)
      if (!/EXHAUSTED|STOCKOUT|GPUS_ALL_REGIONS/.test(e.code + e.message)) throw Object.assign(new Error(`${e.code}: ${e.message}`), { final: true });
    }
  } catch (e) {
    if (e.final || /^40[0134]/.test(e.message)) throw e;
    console.error(e.message); // (the network comes and goes)
  }
  if (gone() >= minutes) {
    console.log(`no graphics card free there: ${tries} tries in ${gone()} minutes`);
    process.exit(2);
  }
  await sleep(45);
}

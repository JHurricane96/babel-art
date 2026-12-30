// Does the picture find one size and keep it (sizer.ts)? Machines made up of numbers: how long a frame takes them at each size, on a screen of 60 pictures a second, for as long as one looks.
// How often does the size change while one looks, does it ever go up and down, and does it end where thirty frames a second hold? --old: by the rule there was till 2026-12-24.
//   node sizer.mjs [--old] [--tell]
import { build } from "esbuild";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url)),
  CODE = `data:text/javascript;base64,${Buffer.from((await build({ entryPoints: [join(here, "sizer.ts")], bundle: true, format: "esm", write: false })).outputFiles[0].text).toString("base64")}`,
  { Sizer } = await import(CODE),
  EVERY = 1000 / 30, V = 1000 / 60, old = process.argv.includes("--old");
/** The rule there was: down when slow, up again after ten seconds to a little under what had been too much. */
class Old {
  constructor(first) { Object.assign(this, { scale: first, slow: 0, easy: 0, mean: EVERY, most: 1 }); }
  open(cost) { if (cost > 30) this.scale = Math.max(0.35, this.scale * Math.sqrt(28 / cost)); }
  frame(took) {
    this.mean += (Math.min(3000, took) - this.mean) * (took > 200 ? 0.3 : 0.05);
    this.slow = this.mean > EVERY * 1.13 ? this.slow + 1 : 0;
    this.easy = this.mean < EVERY * 1.03 ? this.easy + 1 : 0;
    if (this.slow > (this.mean > EVERY * 1.8 ? 12 : 45) && this.scale > 0.36) return (this.most = this.scale * 0.94), (this.scale = Math.max(0.35, this.scale * Math.min(0.82, Math.max(0.55, Math.sqrt(EVERY / this.mean))))), (this.slow = 0), (this.mean = EVERY), true;
    if (this.easy > 300 && this.scale < this.most) return (this.scale = Math.min(this.most, this.scale * 1.15)), (this.easy = 0), true;
    return false;
  }
}
let seed = 7;
const dice = () => ((seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) / 4294967296),
  /** `cost(s, t)`: a frame of size s takes so long (ms), t seconds after opening. `passing(t)`: is something going on then that will be over soon. */
  look = (cost, { secs = 300, first = 0.85, held, passing = () => false, noise = 0.06 } = {}) => {
    let at = 0;
    const z = old ? new Old(held?.scale ?? first) : new Sizer(EVERY, held, first, () => 1e12 + at);
    z.open(cost(z.scale, 0));
    const from = z.scale, sizes = [from];
    let ready = 0, shown = 0, late = 0, n = 0;
    while (at < secs * 1000) {
      // (a frame is begun when the last is shown, and shown at the screen's next turn after it is done, at the earliest after two)
      ready = Math.max(ready, shown) + cost(z.scale, at / 1000) * (1 + noise * (dice() + dice() - 1) * 2);
      const next = Math.max(shown + 2 * V, Math.ceil(ready / V - 1e-6) * V), took = next - shown;
      shown = at = next;
      if (at > (secs - 60) * 1000) n++, (late += took > EVERY * 1.3);
      if (z.frame(took, passing(at / 1000)) || (!old && z.due && z.again(cost(z.scale, at / 1000)))) sizes.push(z.scale);
    }
    return { sizes, late: late / n, held: old ? { scale: z.scale } : z.held };
  };
let bad = 0;
const tell = (what, r, most, more = "", holds = 0.35) => {
  const s = r.sizes, turns = s.filter((v, i) => i > 1 && Math.sign(s[i] - s[i - 1]) !== Math.sign(s[i - 1] - s[i - 2])).length, ok = s.length - 1 <= most && turns === 0 && (r.late < holds || s.at(-1) < 0.36);
  if (!ok) bad++;
  console.log(`${ok ? "ok  " : "BAD "} ${what}: ${s.length - 1} changes (${most} allowed), ${turns} times to and fro; ${s.length > 9 ? `${s.slice(0, 9).map((v) => v.toFixed(2)).join(" ")} …` : s.map((v) => v.toFixed(2)).join(" ")}; ${(100 * r.late).toFixed(0)}% of the last minute's frames late${more}`);
};
const by = (fixed, area) => (s) => fixed + area * s * s,
  slowly = (f, from, to, by) => (s, t) => f(s) * (t > from && t < to ? by : 1);
tell("a fast chip (6 ms at full size)", look(by(2, 4)), 0);
tell("a chip that just manages", look(by(6, 30)), 0);
tell("near the edge (33 ms at the first size), and noisy", look(by(8, 34), { noise: 0.2 }), 1);
tell("a little too slow (40 ms)", look(by(6, 47)), 0);
tell("a phone far too slow (90 ms at the least size)", look(by(60, 240), { first: 0.55 }), 0);
tell("a jump: one slow second, then as before", look(slowly(by(4, 24), 60, 61, 6)), 0);
tell("a jump: slow for 12 s while its land is laid, and told so", look(slowly(by(4, 24), 60, 72, 2.2), { passing: (t) => t > 60 && t < 76 }), 0);
tell("the way comes into a country that costs half as much again, for two minutes", look(slowly(by(6, 30), 60, 180, 1.55), { secs: 600 }), 2);
tell("ten countries in turn, each dearer or cheaper", look((s, t) => by(5, 26)(s) * [1, 1.5, 0.8, 1.7, 1, 1.3, 0.7, 1.6, 0.9, 1.2][Math.floor(t / 90) % 10], { secs: 1800 }), 3);
tell("the tab is looked at again: two slow seconds, three times", look((s, t) => by(4, 26)(s) * (t % 60 < 2 && t > 30 && t < 200 ? 5 : 1)), 0);
tell("another program works for three minutes", look(slowly(by(5, 26), 100, 280, 1.8), { secs: 900 }), 2, "");
{
  // a wall: the same, but looked at for a day; it may go up again, once
  const r = look(slowly(by(5, 20), 100, 280, 2.2), { secs: 7200 }), s = r.sizes, ups = s.filter((v, i) => i && v > s[i - 1]).length, ok = old || (ups <= 1 && s.length <= 5);
  if (!ok) bad++;
  console.log(`${ok ? "ok  " : "BAD "} a wall for two hours, slow for three minutes of it: ${s.map((v) => v.toFixed(2)).slice(0, 12).join(" ")}; ${ups} times up (1 allowed)`);
}
{
  // opened again and again: does it settle from visit to visit?
  let held, line = [];
  for (let k = 0; k < 8; k++) { const r = look(by(8, 36), { held, secs: 120, noise: 0.15 }); held = r.held; line.push(r.sizes.map((v) => v.toFixed(2)).join(">")); }
  const last = line.slice(-4), ok = last.every((l) => !l.includes(">")) && new Set(last).size === 1;
  if (!ok) bad++;
  console.log(`${ok ? "ok  " : "BAD "} opened eight times on a chip near the edge: ${line.join(", ")}`);
}
if (!old) {
  // a chip that is slow until it has been busy for a while: what is it taken to need, and how long does that take?
  for (const [what, cost, awake, slower, most, wait] of [["awake after 0.4 s, and 2.2 times as slow till then", 12.8, 400, 2.2, 13, 0.75], ["awake after 0.9 s", 12.8, 900, 2.2, 13, 1.4], ["awake at once, and quick", 6, 0, 1, 6.1, 0.05], ["a phone: 100 ms, whatever it does", 100, 0, 1, 101, 1.7]]) {
    let t = 0;
    const z = new Sizer(EVERY, undefined, 0.85, () => 1e12),
      got = z.wake(() => { let sum = 0; for (let k = 0; k < 5; k++) { const c = cost * (t < awake ? slower : 1); (t += c), (sum += c); } return sum / 5; }, () => t),
      ok = got <= most && t / 1000 <= wait;
    if (!ok) bad++;
    console.log(`${ok ? "ok  " : "BAD "} ${what}: taken for ${got.toFixed(1)} ms a frame (${cost} in truth), after ${(t / 1000).toFixed(2)} s`);
  }
}
if (!old) {
  // and if something else kept the card busy when the page was first opened, or it was hot (the owner's laptop, 2026-12-24: twice as long for the same picture within the hour)? How many visits till it is back
  // at what the card can do, and how often does a card waver that is on the edge? 300 of each, every look up to 12% out; the page looks up to three times, and the quickest counts, as in main.ts
  const visit = (held, empty, each, m, slow) => {
      const z = new Sizer(EVERY, held, 0.85, () => 1e12), off = () => slow * (1 + 0.24 * (dice() - 0.5));
      let t = (empty + each * m) * off(), e = Math.min(t, empty * off());
      for (let k = 0; k < 2 && !z.sure(t, e, m); k++) (t = Math.min(t, (empty + each * m) * off())), (e = Math.min(t, e, empty * off()));
      z.far(t, e, m);
      return z.held;
    }, AT = [6.7, 9.3, 3.1, 6.1, 9.3, 4.2], N = 300;
  for (const [slow, times] of [[1.35, 1], [2, 1], [2, 3]]) {
    let sum = 0, most = 0;
    for (let n = 0; n < N; n++) { let held, k = 0; for (let i = 0; i < times; i++) held = visit(held, 7.5, 0.76, 6.7, slow); while (held.reach !== 2.4 && k < 20) held = visit(held, 7.5, 0.76, AT[k++ % 6], 1); sum += k; most = Math.max(most, k); }
    const ok = sum / N < 3 && most < 12;
    if (!ok) bad++;
    console.log(`${ok ? "ok  " : "BAD "} the owner's laptop, ${slow} times as slow in its first ${times > 1 ? `${times} visits` : "visit"}: back at 2.4 after ${(sum / N).toFixed(1)} more, ${most} at most`);
  }
  for (const [what, empty, each] of [["the owner's laptop", 7.5, 0.76], ["one half as fast", 9, 1.05], ["one on the edge", 7.5, 1.12], ["a small box", 14, 1.7]]) {
    let n = 0; for (let i = 0; i < N; i++) { let held; for (let k = 0; k < 8; k++) { const was = held?.reach; held = visit(held, empty, each, AT[k % 6], 1); n += was !== undefined && was !== held.reach; } }
    const ok = n / N < 0.15;
    if (!ok) bad++;
    console.log(`${ok ? "ok  " : "BAD "} ${what}, opened eight times: another detail ${(n / N).toFixed(2)} times`);
  }
}
if (!old) {
  // how far off the finer trees begin (`far`): cards that take so long for nothing and for a million triangles, opened eight times, each time at another place (a frame there has so many million) and a little
  // quicker or slower than the last: is it the same each time, and does the giant forest hold with it?
  const { REACHES } = await import(CODE), AT = [6.7, 9.3, 3.1, 6.1, 9.3, 4.2, 6.7, 9.3];
  for (const [what, empty, each, want] of [["the owner's laptop (7.5 ms and 0.8, by its test of 2026-12-24)", 7.5, 0.8, 2.4], /* (1.6, or 2.4 on a lucky first visit: the giant forest holds with either) */ ["one half as fast", 9, 1.05, undefined], ["a small box", 14, 1.7, 1], ["a card twice as fast", 4, 0.4, 2.4], ["one on the edge", 7.5, 1.12, undefined]]) {
    let held; const got = [];
    for (const m of AT) { const z = new Sizer(EVERY, held, 0.85, () => 1e12), by = 1 + 0.24 * (dice() - 0.5); got.push(z.far((empty + each * m) * by, empty * (1 + 0.24 * (dice() - 0.5)), m)); held = z.held; }
    const changes = got.filter((v, i) => i && v !== got[i - 1]).length, forest = empty + each * REACHES.find(([f]) => f === got.at(-1))[1], ok = changes <= (want ? 0 : 1) && (!want || got[0] === want) && (forest < EVERY || got.at(-1) === 1);
    if (!ok) bad++;
    console.log(`${ok ? "ok  " : "BAD "} ${what}: ${got.join(" ")}; the giant forest would then take ${forest.toFixed(0)} ms`);
  }
}
// The owner's laptop on 26 December 2026, by their recording: something else had been on the card at noon, the page had gone down to 0.52 and kept that (`FORGET`: three days); at 23:00 a frame of that size took 7.6 ms. (`fixed`: the part that does not go by the size.)
{
  const NOW = 1e12, cost = (s, fixed = 4) => fixed + (7.6 - fixed) * (s / 0.516) ** 2, go = (held, load) => { const got = []; for (let k = 0; k < 4; k++) { const z = new Sizer(EVERY, held, 0.85, () => NOW); z.open(load * cost(z.scale)); got.push(z.scale); held = z.held; } return got; },
    back = go({ scale: 0.516, failed: 0.573, when: NOW - 4.2e7, reach: 2.4 }, 1), weak = go({ scale: 0.516, failed: 0.573, when: NOW - 4.2e7, reach: 1 }, 3);
  for (const [ok, what] of [[back[1] > 0.85 && back[3] > 0.95, `slow once for another's sake, then opened again: ${back.map((v) => v.toFixed(2)).join(" ")}`], [weak.every((v) => v < 0.573), `a card three times as slow, for which it truly was too much: ${weak.map((v) => v.toFixed(2)).join(" ")}`]]) { if (!ok) bad++; console.log(`${ok ? "ok  " : "BAD "} ${what}`); }
}
console.log(bad ? `BAD  ${bad}` : "ok   it finds one size and keeps it");
process.exit(bad ? 1 : 0);

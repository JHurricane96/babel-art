// A question for walk.mjs ask (put by run.mjs, which sets O): what would a picture cost without this or that, or with it less often? By the card's own clock, in blocks by turns (as it is, one change, as it is, the next change ...), each held against the blocks before and after it, for the laptop's card changes its speed by a third within minutes.
// It tells the most a change can bring, not how it looks: what is left out is simply left out. For the owner's question of 2026-12-30 (weaker hardware for the wall); goes with profile.js.
const o = { at: [], warm: 8, each: 40, pace: 1, only: undefined, ...O }, R = P.renderer, gl = R.getContext(), ext = gl.getExtension("EXT_disjoint_timer_query_webgl2"), rest = (t = 1) => new Promise((f) => setTimeout(f, t)), dev = P.parts.dev(), G = P.parts, mid = (l) => [...l].sort((a, b) => a - b)[l.length >> 1] ?? NaN;
const owner = new WeakMap(), own = (x, n) => x?.traverse?.((c) => owner.set(c, n)), of = (m) => { for (let p = m; p; p = p.parent) { const n = owner.get(p); if (n) return n; } }, names = () => { for (const b of P.herds.bands ?? []) own(b.group ?? b.mesh, "animals"); for (const h of P.herds.all) if (/^walker-/.test(h.kind)) own(h.band.group ?? h.band.mesh, "three"); };
let now = "", odd = false, phase = "";
const had = R.renderBufferDirect; R.renderBufferDirect = function (cam, s, g, m, ob, gr) {
  const t = R.getRenderTarget(), w = of(ob), live = w === "animals" || w === "three" || !!g.attributes?.s0;
  if (now === "no second drawing of what moves" && phase === "brushes" && (live || ob.userData.moves)) return;
  if (now === "the three: drawn once, no shadow of their own" && w === "three" && t !== dev.main) return;
  if (now === "no animals, no people" && (live || ob.userData.moves)) return;
  if (now === "no water" && ob.geometry?.attributes?.patchAt && ob !== G.land.mesh && t === dev.main && g !== G.land.mesh?.geometry) return;
  if (now === "wind map every other picture" && odd && t?.width === 512 && t?.height === 512) return;
  had.call(R, cam, s, g, m, ob, gr); };
const see = G.grass.see; G.grass.see = function (...a) { if (now === "grass chosen every other picture" && odd) return; return see.apply(this, a); };
const follow = G.light.follow; G.light.follow = function (...a) { if (now === "far shadows every other picture" && odd) return; return follow.apply(this, a); };
const run = dev.run; dev.run = function (...a) { phase = "scene"; const sm = R.shadowMap; if (now === "sharp shadows every other picture" && odd) sm.needsUpdate = false; run.apply(this, a); phase = "brushes"; };
const set = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(dev), "samples"), samples = (n) => (set?.set ? (dev.samples = n) : dev.sampled?.(n));
const all = ["no second drawing of what moves", "the three: drawn once, no shadow of their own", "no animals, no people", "sharp shadows every other picture", "far shadows every other picture", "grass chosen every other picture", "wind map every other picture", "no water", "edges smoothed twofold, not fourfold", "edges not smoothed"].filter((n) => !o.only || o.only.includes(n));
const out = [`clock ${!!ext}; samples can be set: ${!!set?.set}; ${JSON.stringify(P.room?.() ?? {})}`];
const block = async (n) => { now = n; samples(n === all.at(-1) ? 0 : n === "edges smoothed twofold, not fourfold" ? 2 : 4); const q = []; for (let k = 0; k < o.warm + o.each; k++) { odd = !odd; phase = "before"; await rest(); P.onward(1 / 30); P.set({ time: P.time() + 1 / 30 }); let a; if (k >= o.warm && ext) (a = gl.createQuery()), gl.beginQuery(ext.TIME_ELAPSED_EXT, a), q.push(a); P.draw(1 / 30); if (a) gl.endQuery(ext.TIME_ELAPSED_EXT); }
  for (let k = 0; k < 100 && q.length && !gl.getQueryParameter(q.at(-1), gl.QUERY_RESULT_AVAILABLE); k++) await rest(5); const l = q.map((a) => { const v = gl.getQueryParameter(a, gl.QUERY_RESULT) / 1e6; gl.deleteQuery(a); return v; }); return l.reduce((a, b) => a + b, 0) / Math.max(1, l.length); };
for (const km of o.at) { P.walk(false, o.pace); await P.stand(km * 1000); for (let k = 0; P.busy() && k < 9000; k++) P.step(0), await rest(); P.settle?.(); P.walk(true, o.pace); names(); for (let k = 0; k < 40; k++) P.onward(1 / 30), P.draw(1 / 30), await rest();
  const got = {}; let was = await block(""); const base = [was]; for (const n of all) { const v = await block(n), next = await block(""); got[n] = +(((was + next) / 2 - v) / ((was + next) / 2) * 100).toFixed(1); was = next; base.push(next); }
  out.push(JSON.stringify({ km, name: P.countries().find((c) => km * 1000 >= c.from && km * 1000 < c.to)?.name, whole: +mid(base).toFixed(2), from: +Math.min(...base).toFixed(2), to: +Math.max(...base).toFixed(2), saves: got })); }
now = ""; samples(4); R.renderBufferDirect = had; G.grass.see = see; G.light.follow = follow; dev.run = run; P.walk(false, o.pace); return out.join("\n");

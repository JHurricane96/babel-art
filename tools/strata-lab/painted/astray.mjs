// Is any shadow on the ground that nothing throws, or is one missing? A check that needs to know no cause (walk.mjs astray): on any journey, the ground as the page shades it is held against the same ground with
// every shadow taken afresh at that moment. It found on its first evening what five of us had looked for all day, 2026-12-24: whoever moves had shadows of their own by then, drawn with the camera of the woods'
// far shadows, and nobody put it back; with a village or a herd in sight whole hillsides lay under shadows of nothing. Every check we had switched the animals off. **This one keeps them.**
// Of what is drawn it needs the bare ground alone, so between two looks nothing is drawn but the far shadows' own pieces, one a frame as on the page: in software a frame takes a third of a second, a look six.

/** Journeys drawn at random, the same for the same `draw`: how one comes there, how fast and from how high one goes on. */
export function journeys(draw, n) {
  let s = Math.imul(draw + 1, 2654435761) >>> 0;
  const R = () => ((s = (Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9) >>> 0), (s ^ (s >>> 13)) >>> 0) / 4294967296,
    of = (l) => l[Math.floor(R() * l.length)],
    SIGHTS = ["Red maple lakes", "Rice terraces", "Giant forest", "Poppy hills", "Green hills", "Mustard hills", "Lavender hills", "High peaks", "Golden plains", "Jungle towers", "Village of stone houses", "Floating rocks", "Windmill", "Sheep", "Red deer", "Elephants", "Boats and jetty", "Log cabins"];
  return Array.from({ length: n }, (_, i) => ({ go: i && R() < 0.3 ? `${R() < 0.3 ? "-" : "+"}${Math.round(40 + 500 * R())}` : R() < 0.55 ? of(SIGHTS) : `${(1 + 36 * R()).toFixed(2)}km`, pace: of([2, 6, 30, 30]), up: of([1.7, 8, 30, 50]), turn: R() < 0.3 ? 0.35 * (R() - 0.5) : 0 }));
}
/** In the page. `go`: something out of the list "Show me", "10.7km" (the bar), "+160" (on from there, m); `least`: so many squares of 6 points, by over `by` of 255. */
export const ASTRAY = async ([list, { secs, every, least, by, wait }]) => {
  const P = painted, R = P.renderer, L = P.parts.light, G = P.parts.grids, cam = P.parts.cam, dev = P.parts.dev(), scene = P.wood().group.parent, V = cam.position.clone().constructor, st = P.style(),
    W = dev.out.width, H = dev.out.height, B = 6, X = Math.floor(W / B), Y = Math.floor(H / B), rest = (n) => new Promise((f) => setTimeout(f, n)), out = [], worst = [], uni = () => R.properties.get(P.parts.land.mesh.material).uniforms;
  st.draw = () => "";
  // (birds are too quick to be told apart from a fault)
  P.life.next = { stream: 1e9, skein: 1e9, circle: 1e9, flush: 1e9 };
  let args, quiet = true, sun = false, spare, fresh;
  const follow = L.follow, run = dev.run.bind(dev);
  L.follow = function (...a) { args = a; return follow.apply(this, a); };
  dev.run = (...a) => (quiet ? undefined : run(...a));
  Object.defineProperty(R.shadowMap, "needsUpdate", { configurable: true, get: () => sun, set() {} });
  // the ground alone: what stands on it is left out of the picture, but throws its shadow
  const bare = (f) => {
    const back = [];
    for (const g of [P.wood().group, P.low().group, P.works.group]) g.traverse((m) => {
      if (!m.isMesh) return;
      const { onBeforeRender: r, onBeforeShadow: h, geometry: q } = m, inst = q.isInstancedBufferGeometry;
      let n;
      const again = () => { if (n === undefined) return; inst ? (q.instanceCount = n) : q.setDrawRange(0, Infinity); n = undefined; };
      m.onBeforeShadow = function (...a) { again(); h.apply(this, a); };
      m.onBeforeRender = function (...a) { r.apply(this, a); if (n === undefined) n = inst ? q.instanceCount : 0; inst ? (q.instanceCount = 0) : q.setDrawRange(0, 0); };
      back.push(() => { (m.onBeforeRender = r), (m.onBeforeShadow = h), again(); });
    });
    const gone = [P.parts.grass.group, P.wood().leaves?.mesh, ...L.figures.map((q) => q.mesh)].filter(Boolean), was = gone.map((g) => g.visible);
    for (const g of gone) g.visible = false;
    quiet = false; f(); quiet = true;
    gone.forEach((g, i) => (g.visible = was[i])); for (const b of back) b();
  };
  const read = () => { run(R, scene, cam); const f = new Uint8Array(W * H * 4); R.readRenderTargetPixels(dev.out, 0, 0, W, H, f); return f; };
  const look = () => {
    let a, b, state; const u = uni();
    bare(() => {
      const fig = u.figIn.value.map((v) => v.clone());
      for (const v of u.figIn.value) v.set(2, 2, -1, -1);
      sun = true; a = read(); sun = false;
      state = L.woodAt.map((o, i) => { const [e, f] = args, r = i ? 620 * 0.85 : 230 * 0.6; return `the ${i ? "further" : "nearer"} picture ${Math.hypot(o.m.x - e.x - f.x * r, o.m.z - e.z - f.z * r).toFixed(0)} m old, the sun ${(o.dir.angleTo(L.dir) * 57.3).toFixed(1)} degrees on`; }).join(", ");
      // afresh, into a picture and by a camera of its own; and then all as it was
      const k = { woods: L.woods, job: L.job, woodAt: L.woodAt, woodCam: L.woodCam }, U = { woodT: u.woodT.value, M: u.woodM.value.map((m) => m.clone()), on: u.woodOn.value.clone(), into: u.woodIn.value.clone(), near: u.nearAt.value.clone() };
      if (spare?.width !== k.woods.width) (spare = k.woods.clone()), (spare.scissorTest = true);
      Object.assign(L, { woods: spare, job: undefined, woodCam: k.woodCam.clone(), woodAt: k.woodAt.map((o) => ({ m: o.m.clone().setX(1e9), dir: o.dir.clone(), use: 0, stale: true })) });
      u.woodT.value = spare.texture; u.woodOn.value.z = 0;
      const g = args.slice(); (g[5] = false), (g[6] = 1), (g[7] = false); follow.apply(L, g);
      u.nearAt.value.w = 0.001; // (all of it by the far pictures)
      b = read(); fresh = { M: u.woodM.value.map((m) => m.clone()), use: [u.woodOn.value.x, u.woodOn.value.y] };
      Object.assign(L, k); u.woodT.value = U.woodT; u.woodM.value.forEach((m, i) => m.copy(U.M[i])); u.woodOn.value.copy(U.on); u.woodIn.value.copy(U.into); u.nearAt.value.copy(U.near); u.figIn.value.forEach((v, i) => v.copy(fig[i]));
      R.setRenderTarget(null);
    });
    return { a, b, state };
  };
  const small = (f) => { const a = new Float32Array(X * Y); for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) { let s = 0; for (let j = 0; j < B; j++) for (let i = 0; i < B; i++) { const k = ((y * B + j) * W + x * B + i) * 4; s += 0.3 * f[k] + 0.6 * f[k + 1] + 0.1 * f[k + 2]; } a[y * X + x] = s / B / B; } return a; };
  const where = (x, y) => { const o = P.origin(), r = new V((2 * (x + 0.5)) / X - 1, (2 * (y + 0.5)) / Y - 1, 0.5).unproject(cam).sub(cam.position).normalize(); for (let t = 4; t < 420; t *= 1.03) { const a = r.clone().multiplyScalar(t).add(cam.position); if (G.height(a.x + o.x, o.z - a.z) > a.y) return [a.x + o.x, o.z - a.z, t]; } };
  // patches of the ground that are another, all darker or all lighter; not close by, where the sharp shadows have finer edges than the far ones they are held against
  const patches = (a, b) => {
    const d = a.map((v, i) => v - b[i]), seen = new Uint8Array(X * Y), l = [];
    for (let i = 0; i < X * Y; i++) {
      if (seen[i] || Math.abs(d[i]) < by) continue;
      const sg = Math.sign(d[i]), q = [i]; seen[i] = 1; let sum = 0, sx = 0, sy = 0;
      for (let k = 0; k < q.length; k++) { const j = q[k], x = j % X, y = (j - x) / X; (sum += Math.abs(d[j])), (sx += x), (sy += y); for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const p = x + u, r = y + v, n = r * X + p; if (p < 0 || r < 0 || p >= X || r >= Y || seen[n] || d[n] * sg < by) continue; seen[n] = 1; q.push(n); } }
      if (q.length < least) continue;
      const m = where(sx / q.length, sy / q.length) ?? where(q[0] % X, Math.floor(q[0] / X));
      // (nearer than 90 m a tree's sharp shadow still has its nearest version's own gaps of light: there it takes more)
      if (m && m[2] > 45 && q.length > (m[2] < 90 ? 4 : 1) * least) l.push({ n: q.length, by: (sg * sum) / q.length, x: sx / q.length, y: sy / q.length, at: m });
    }
    return l.sort((p, q) => q.n * Math.abs(q.by) - p.n * Math.abs(p.by));
  };
  // what throws a shadow on a place: a far picture itself tells how far toward the sun that hangs
  const thrower = (at, T, M, use) => {
    const o = P.origin(), y = G.height(at[0], at[1]), p = new V(at[0] - o.x, y, o.z - at[1]), w = T.width / 2;
    return [0, 1].map((i) => {
      const m = M[i * 2 + use[i]], q = p.clone().applyMatrix4(m), n = 3, f = new Float32Array((2 * n + 1) ** 2), name = i ? "further" : "nearer";
      if (Math.min(q.x, q.y) < 0.01 || Math.max(q.x, q.y) > 0.99) return `${name}: not in it`;
      R.readRenderTargetPixels(T, Math.floor((use[i] + q.x) * w) - n, Math.floor((i + q.y) * w) - n, 2 * n + 1, 2 * n + 1, f);
      const l = [...f].filter((d) => d < q.z - 6e-5).sort((a, b) => a - b);
      if (!l.length) return `${name}: nothing`;
      const r = new V(q.x, q.y, l[l.length >> 1]).applyMatrix4(m.clone().invert()), x = r.x + o.x, z = o.z - r.z, h = r.y - G.height(x, z), near = [];
      for (const w1 of [P.wood(), P.low()]) w1.standing(x, z, Math.max(4, h), (a, c, tall) => tall > 0.8 * h && near.push(tall));
      return `${name}: something ${h.toFixed(0)} m up at ${x.toFixed(0)},${z.toFixed(0)}${near.length || P.works.all.some((s) => Math.hypot(s.site.x - x, s.site.z - z) < s.site.r + 20) ? "" : ", WHERE NOTHING SO HIGH STANDS"}`;
    }).join("; ");
  };
  const pic = (f) => { const c = document.createElement("canvas"); (c.width = W), (c.height = H); const im = new ImageData(W, H); for (let y = 0; y < H; y++) for (let x = 0; x < W * 4; x++) im.data[y * W * 4 + x] = x % 4 === 3 ? 255 : f[(H - 1 - y) * W * 4 + x]; c.getContext("2d").putImageData(im, 0, 0); return c; };
  const till = async (p) => { let done = false, why; p.then(() => (done = true), (e) => ((done = true), (why = e.message))); for (let k = 0; k < 4000 && !done; k++) { P.step(1 / 33); if (k % 6 === 0) P.draw(6 / 33); await rest(8); } return why; };
  for (let k = 0; k < 400 && (!P.ready() || !P.sights().length); k++) await rest(50);
  // (a sight this day does not have: another one of its own instead, or nothing would have been looked at and it would have said ok, as on 2026-12-26)
  const there = P.sights(), named = (go) => /^([\d.]+km|[+-]\d+)$/.test(go) || there.includes(go) ? go : there[[...go].reduce((n, c) => n * 31 + c.charCodeAt(0) >>> 0, 7) % there.length];
  for (const { go: asked, pace, up, turn } of list) {
    const go = named(asked);
    const m = /^([\d.]+)km$/.exec(go), said = await till(m ? P.seek(m[1] * 1000) : /^[+-]\d+$/.test(go) ? P.seek(P.where().day + Number(go)) : P.show(go));
    if (said) { out.push({ go, bad: 0, text: `${go}: ${said}` }); continue; }
    for (let k = 0; k < wait * 33; k++) { P.step(1 / 33); if (k % 2 === 0) P.draw(2 / 33); await rest(8); }
    for (const f of P.life.flocks) f.mesh.visible = false;
    const seen = []; let looks = 0, who = 0;
    P.walk(true, pace);
    for (let i = 0; i <= secs * 33; i++) {
      const t = performance.now();
      P.eye.up = up; P.step(1 / 33); P.eye.up = up;
      if (up > 5) P.eye.pitch = -0.1;
      P.eye.yaw += turn * Math.sin(i / 20);
      P.draw(1 / 33);
      who = Math.max(who, L.figures.filter((q) => q.mesh.visible).length);
      if (i % every === 0) {
        looks++;
        const { a, b, state } = look(), h = patches(small(a), small(b))[0];
        if (h) { const w = { s: i / 33, h, v: h.n * Math.abs(h.by) }; seen.push(w); if (!worst.some((q) => q.go === go && q.v > w.v)) worst.push({ ...w, go, a, b, state, page: thrower(h.at, L.woods, uni().woodM.value, [uni().woodOn.value.x, uni().woodOn.value.y]), afresh: thrower(h.at, spare, fresh.M, fresh.use) }); }
      }
      await rest(Math.max(1, 30 - (performance.now() - t)));
    }
    P.walk(false);
    const say = (w) => `${w.s.toFixed(1)} s: ${w.h.by < 0 ? "a shadow of nothing" : "one missing"}, ${w.h.n} squares by ${Math.abs(w.h.by).toFixed(0)}, ${w.h.at[2].toFixed(0)} m off at ${w.h.at[0].toFixed(0)},${w.h.at[1].toFixed(0)}`;
    out.push({ go, bad: seen.length, text: `${go}, ${pace}x from ${up} m up (now ${(P.where().day / 1000).toFixed(2)} km, ${P.works.all.length} things built, ${who} beasts and people): ${seen.length} of ${looks} looks${seen.length ? `; ${seen.sort((p, q) => q.v - p.v).slice(0, 3).map(say).join("; ")}` : ""}` });
  }
  const last = [...new Set(worst.map((w) => w.go))].map((g) => worst.filter((w) => w.go === g).sort((p, q) => q.v - p.v)[0]).sort((p, q) => q.v - p.v).slice(0, 5), c = document.createElement("canvas"), g = c.getContext("2d");
  (c.width = 1280), (c.height = Math.max(1, last.length) * 400);
  last.forEach((w, i) => { const sw = W * 0.5, sh = sw * 0.625, x = Math.max(0, Math.min(W - sw, w.h.x * B - sw / 2)), y = Math.max(0, Math.min(H - sh, H - w.h.y * B - sh / 2)); [[w.a, "as the page shades it"], [w.b, "all shadows afresh"]].forEach(([f, t], k) => { g.drawImage(pic(f), x, y, sw, sh, k * 640, i * 400, 638, 398); (g.fillStyle = "#fff"), (g.font = "14px sans-serif"); g.fillText(`${w.go}, ${w.s.toFixed(1)} s on: ${t}`, k * 640 + 6, i * 400 + 16); }); });
  L.follow = follow;
  return { said: out, why: last.map((w) => `${w.go}, ${w.s.toFixed(1)} s: ${w.state}. On the page, ${w.page}. Afresh, ${w.afresh}`), png: last.length ? c.toDataURL("image/jpeg", 0.92).split(",")[1] : "" };
};

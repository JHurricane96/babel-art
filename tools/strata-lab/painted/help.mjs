// What a question put to the open page has at hand (warm.mjs, and walk.mjs ask): to go to a place, walk on, keep a picture, and hold one picture against another.
export const HELP = () => {
  const P = painted, rest = () => new Promise((f) => setTimeout(f, 4)), c = document.getElementById("view");
  window.pictures = {};
  window.go = async (km) => { await P.stand(km * 1000); for (let k = 0; P.busy() && k < 4000; k++) P.step(0), await rest(); P.settle(); return P.where(); };
  window.walk = async (s, pace = 1) => { P.walk(true, pace); for (let i = 0; i < s * 30; i++) { P.step(1 / 30); P.pose(1 / 30); while (P.busy()) P.step(0), await rest(); } P.walk(false, pace); return P.where(); };
  const t = document.createElement("canvas"), g = t.getContext("2d", { willReadFrequently: true }), B = 12, lum = (d, k) => 0.3 * d[k] + 0.6 * d[k + 1] + 0.1 * d[k + 2];
  t.width = c.width; t.height = c.height;
  // (the picture as numbers, when all is at rest)
  window.still = async (n = 3) => { for (let i = 0; i < n; i++) { P.step(0); while (P.busy()) P.step(0), await rest(); } P.settle(); for (let k = 0; k < 4; k++) P.draw(0); g.drawImage(c, 0, 0); return g.getImageData(0, 0, t.width, t.height).data.slice(); };
  // (of how many of its patches, 12 points across at 540 lines, the contrast or the tone is another: %)
  window.differ = (a, b) => { const S = Math.round((B * t.height) / 540), X = Math.floor(t.width / S), Y = Math.floor(t.height / S); let n = 0, m = 0; for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) { let s = 0, q = 0, s2 = 0, q2 = 0; for (let v = 0; v < S; v++) for (let u = 0; u < S; u++) { const k = ((y * S + v) * t.width + x * S + u) * 4, e = lum(a, k), o = lum(b, k); s += e; q += e * e; s2 += o; q2 += o * o; } const N = S * S; if (Math.abs(Math.sqrt(Math.max(0, q / N - (s / N) ** 2)) - Math.sqrt(Math.max(0, q2 / N - (s2 / N) ** 2))) > 2.5) n++; if (Math.abs(s - s2) / N > 6) m++; } return { contrast: +((100 * n) / (X * Y)).toFixed(1), tone: +((100 * m) / (X * Y)).toFixed(1) }; };
  // Up so many metres and looking so far down, as by the E key; and a picture from there (a step would look ahead again).
  window.aloft = async (up, pitch, turn = 0) => { P.eye.up = up; P.step(0); while (P.busy()) P.step(0), await rest(); const yaw = P.eye.yaw + turn, look = () => { P.eye.pitch = pitch; P.eye.yaw = yaw; }; for (let k = 0; k < 14; k++) look(), P.draw(0.4); P.settle(); window.above = () => { for (let k = 0; k < 4; k++) look(), P.draw(0); g.drawImage(c, 0, 0); return g.getImageData(0, 0, t.width, t.height).data.slice(); }; return P.parts.cam.position.y; };
  // (how light a picture is, from right before us to far off)
  window.light = (a) => [[0.88, 1], [0.74, 0.88], [0.62, 0.74], [0.52, 0.62]].map(([p, q]) => { let s = 0, n = 0; for (let y = Math.floor(p * t.height); y < q * t.height; y++) for (let x = 0; x < t.width; x++) (s += lum(a, (y * t.width + x) * 4)), n++; return s / n; });
  // A recording of "Mark a problem" once more (recorder.ts), in this page: opened for its day, with &patient&sketch and its size, `further` and options, as `walk.mjs replay` does.
  // `c`: its columns by name, each a list; `notes`, `airs`: as recorded; from frame `a` to `z` (rows). Goes there, has the same land laid, sets its light, and then for every frame takes the step it took and
  // stands and looks as it did; `each(k, o)` is to draw it (`P.draw(o.dt)`, once, or as often as is wanted with P.draw(0) after that).
  window.again = async (c, notes, airs, [a, z], each) => {
    const row = (k) => Object.fromEntries(Object.keys(c).map((n) => [n, c[n][k]])), WEATHERS = ["day", "dawn", "noon", "storm", "dusk"],
      // (whoever came to a place just then came to land that was still being laid: so do we)
      came = notes.filter((n) => n[1] === "came to a place").map((n) => c.frame.indexOf(n[0])).filter((k) => k >= 0 && k <= z).pop(), first = came ?? a, s = row(first);
    await P.go({ at: s.day, x: s.x, z: s.z, az: s.yaw, biome: P.parts.grids.kind(s.x, s.z), staged: false, score: 0 });
    if (came === undefined) {
      for (let k = 0; (P.completing() || P.busy()) && k < 20000; k++) P.step(0), await rest();
      for (const [gi, x, z] of [[0, s.fineX, s.fineZ], [1, s.middleX, s.middleZ]]) { const [x0, z0, span] = P.laidAt()[gi]; if (x0 !== x || z0 !== z) { let on = true; P.lay(gi, x + span / 2 + 1, z + span / 2 + 1).then(() => (on = false)); while (on) P.step(0), await rest(); } }
    }
    P.walk(!!s.walking, s.pace);
    P.be(s);
    P.lit({ weather: WEATHERS[s.weather], time: s.time - s.dt, skyAz: s.skyAz, sunAz: s.sunAz, sunEl: s.sunEl, air: (airs ?? []).filter((q) => c.frame.indexOf(q[0]) <= first).pop()?.[1] });
    for (let k = 0; k < 6; k++) P.draw(0);
    for (let k = first; k <= z; k++) {
      const o = row(k);
      if (k > first && o.walking !== c.walking[k - 1]) P.walk(!!o.walking, o.pace);
      P.step(o.dt); P.be(o);
      await each(k, o);
      await rest();
    }
    P.quiet(false); P.be();
    return first;
  };
  window.shot = async (name, o) => {
    P.settle(); for (let k = 0; k < 4; k++) P.draw(0);
    const { x = 0, y = 0, w = c.width, h = c.height, k = 1 } = o ?? {}, t = document.createElement("canvas"); t.width = w * k; t.height = h * k;
    const g = t.getContext("2d"); g.drawImage(c, x, y, w, h, 0, 0, w * k, h * k); window.pictures[name] = t.toDataURL("image/png").split(",")[1];
  };
};
/** Run code in the page: the body of an async function of P (`painted`). */
export const ASK = async (code) => { window.pictures = {}; const f = Object.getPrototypeOf(async function () {}).constructor; return { said: await new f("P", code)(painted), pictures: window.pictures }; };

// walk.mjs ask --js=tools/strata-lab/painted/wave.js --seed=20261224 [--patient "--with=&sketch&further=2.4&fine=1"] --w=1920 --h=980
// (which places, how many half metres of a walk, and what is switched off in turn: null for all of them)
const KMS = [14.2, 15.4], STEPS = 40, ONLY = null;
// how light does the same ground look from nearer and nearer? Points fixed on the meadow, looked at every half metre of a walk at eye level; the steps of each added up over the distance it lies off
const rest = (n) => new Promise((f) => setTimeout(f, n)), settle = async () => { while (P.busy()) { P.step(0); await rest(2); } }, out = [], dev = P.parts.dev(), R = P.renderer, W = dev.out.width, H = dev.out.height, cam = P.parts.cam, V = cam.position.clone().constructor, L = P.parts.light, G = P.parts.grids, T0 = Date.now();
P.life.next = { stream: 1e9, skein: 1e9, circle: 1e9, feed: 1e9 };
const all = { "as it is": [], "no grass": [P.parts.grass.group], "no low things": [P.low().group], "no trees": [P.wood().group] };
const f = new Uint8Array(W * H * 4), BIN = 4, FAR = 140;
for (const km of KMS) {
  await P.stand(km * 1000); await settle(); P.calm(true);
  for (const [name, hide] of Object.entries(all)) {
    if (ONLY && !ONLY.includes(name)) continue;
    await P.stand(km * 1000); await settle(); P.calm(true); P.walk(true, 1); for (let i = 0; i < 20; i++) { P.step(1 / 30); P.pose(1 / 30); }
    const o = P.origin(), X0 = P.eye.x + o.x, Z0 = P.eye.z + o.z, yaw = P.eye.yaw, pts = [];
    for (let d = 4; d < FAR + 12; d *= 1.018) for (let a = -0.42; a <= 0.42; a += 0.06) { const x = X0 + Math.sin(yaw + a) * d, z = Z0 + Math.cos(yaw + a) * d; pts.push({ x, z, y: G.height(x, z), last: 0, was: 0 }); }
    const sum = new Float64Array(FAR / BIN), num = new Float64Array(FAR / BIN), sat = new Float64Array(FAR / BIN), way = new Float64Array(FAR / BIN);
    for (const h of hide) h.visible = false;
    for (let s = 0; s < STEPS; s++) {
      for (let i = 0; i < 11; i++) { P.step(1 / 30); } await settle(); P.eye.yaw = yaw; P.draw(1 / 30); for (const h of hide) h.visible = false;
      R.readRenderTargetPixels(dev.out, 0, 0, W, H, f); cam.updateMatrixWorld(); const q = P.origin(), n = Math.max(1, Math.round(W / 480));
      for (const p of pts) {
        const v = new V(p.x - q.x, p.y + 0.25, q.z - p.z), d = v.distanceTo(cam.position), cx = cam.position.x + q.x, cz = q.z - cam.position.z, cy = cam.position.y; v.project(cam);
        let shut = false; for (let t = 0.1; t < 0.95 && !shut; t += 0.06) shut = G.height(cx + (p.x - cx) * t, cz + (p.z - cz) * t) > cy + (p.y + 0.25 - cy) * t + 0.05; if (shut) { p.last = 0; continue; } const px = Math.round(((v.x + 1) / 2) * W), py = Math.round(((v.y + 1) / 2) * H);
        if (v.z > 1 || px < 4 || py < 4 || px > W - 5 || py > H - 5) { p.last = 0; continue; }
        let r = 0, g = 0, b = 0, c = 0; for (let y = -n; y <= n; y++) for (let x = -2 * n; x <= 2 * n; x++) { const k = ((py + y) * W + px + x) * 4; r += f[k]; g += f[k + 1]; b += f[k + 2]; c++; }
        const l = (0.3 * r + 0.6 * g + 0.1 * b) / c + 1, u = (Math.max(r, g, b) - Math.min(r, g, b)) / Math.max(1, Math.max(r, g, b));
        if (p.last) { const m = Math.floor((d + p.d) / 2 / BIN); if (m < sum.length && p.d - d > 0.1) { sum[m] += Math.log(l / p.last); sat[m] += u - p.u; way[m] += p.d - d; num[m]++; } }
        p.last = l; p.d = d; p.u = u;
      }
    }
    for (const h of hide) h.visible = true; P.walk(false);
    // from far to near: how much lighter than at 120 m
    let acc = 0, su = 0; const line = []; for (let m = sum.length - 1; m >= 1; m--) if (num[m] > 20) { acc += (sum[m] / way[m]) * BIN; su += (sat[m] / way[m]) * BIN; line.push(`${m * BIN}: ${(100 * (Math.exp(acc) - 1)).toFixed(0)}/${(100 * su).toFixed(0)}`); }
    out.push(`${km} km ${document.getElementById("place").textContent}, ${name}: lighter by % (and more colourful by points) than far off, by distance (m): ${line.join("  ")}`);
  }
}
out.push(`${W}x${H}, ${((Date.now() - T0) / 1000).toFixed(0)} s`); return out.join("\n");

// What changes in the picture though nothing in it moves (walk.mjs still)? The walker goes on at a pace, and the versions of trees, their shadows and all else are chosen for where they are; but the picture is taken all the
// while from one place, where they are a third of the way in. So whatever becomes another in it is a handover. It is what one sees who holds the ground still in a film of the screen: the owner's of 2026-12-24, the maple lakes
// from 35 m up at 30x, where crowns and their shadows changed within a second. Wind, clouds, animals and falling leaves are off; the brushes are left out (the picture they start from is compared).
/** In the page. `list`: km of the day. In `n` looks, 15 a second. Gives how much changes, and the picture at four moments with, below, what is another between the first and the last. */
export const STILL = async ([list, { pace, up, pitch, n, png }]) => {
  const P = painted, R = P.renderer, L = P.parts.light, dev = P.parts.dev(), run = dev.run.bind(dev), st = P.style(), cam = P.parts.cam, scene = P.wood().group.parent, W = dev.out.width, H = dev.out.height, out = [], shots = [], dt = 1 / 15, B = 12, X = Math.floor(W / B), Y = Math.floor(H / B);
  st.draw = () => ""; dev.run = () => {}; P.life.next = { stream: 1e9, skein: 1e9, circle: 1e9, flush: 1e9 };
  for (const at of list) {
    await P.stand(at * 1000); P.herds.on = false; P.herds.clear(); for (const f of P.life.flocks) f.mesh.visible = false; P.wood().leaves.mesh.visible = false; P.calm(true);
    const w = P.walker(), yaw = w.yaw, fx = Math.sin(yaw), fz = Math.cos(yaw), go = pace * 1.4 * dt, pics = [], name = document.getElementById("place").textContent,
      put = (s) => { const o = P.origin(); P.eye.x = w.x + fx * s - o.x; P.eye.z = w.z + fz * s - o.z; P.eye.yaw = yaw; P.eye.up = up; P.eye.pitch = pitch; };
    put(Math.floor(n / 3) * go); P.step(1 / 300); put(Math.floor(n / 3) * go); P.draw(1);
    const o0 = P.origin(), fix = { x: cam.position.x + o0.x, y: cam.position.y, z: cam.position.z - o0.z, q: cam.quaternion.clone() };
    for (let k = 0; k < 2; k++) { put(0); P.step(1 / 300); put(0); P.draw(3); }
    for (let i = 0; i < n; i++) {
      put(i * go); P.step(1 / 300); put(i * go); L.stale = true; P.draw(1 / 300);
      const p = cam.position.clone(), q = cam.quaternion.clone(), o = P.origin(), f = new Uint8Array(W * H * 4);
      cam.position.set(fix.x - o.x, fix.y, fix.z + o.z); cam.quaternion.copy(fix.q); cam.updateMatrixWorld(); R.shadowMap.needsUpdate = true; run(R, scene, cam); R.readRenderTargetPixels(dev.out, 0, 0, W, H, f);
      cam.position.copy(p); cam.quaternion.copy(q); cam.updateMatrixWorld(); pics.push(f);
    }
    // (by patches of 12 points, so that the grain in which things dissolve does not count; the worst third of a second)
    const means = pics.map((f) => { const a = new Float32Array(X * Y); for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) { let s = 0; for (let j = 0; j < B; j++) for (let i = 0; i < B; i++) { const m = ((y * B + j) * W + x * B + i) * 4; s += 0.3 * f[m] + 0.6 * f[m + 1] + 0.1 * f[m + 2]; } a[y * X + x] = s / B / B; } return a; }),
      share = (a, b, by) => (100 * means[a].reduce((s, v, i) => s + (Math.abs(v - means[b][i]) > by), 0)) / X / Y;
    let worst = 0, when = 0;
    for (let i = 0; i + 5 < n; i++) { const v = share(i, i + 5, 11); if (v > worst) (worst = v), (when = i); }
    out.push([worst < 0.5, `${name}, ${at} km, ${pace}x, ${up} m up (trees change at ${P.wood().reach.slice(0, 2).map((r) => r.toFixed(0)).join(" and ")} m): of the picture held still ${worst.toFixed(2)}% another by over 11 of 255 within a third of a second at worst (from ${(when * dt).toFixed(2)} s on), ${share(0, n - 1, 11).toFixed(2)}% from first to last`]);
    if (!png) continue;
    const c = document.createElement("canvas"), g = c.getContext("2d"); c.width = 2 * W; c.height = 3 * H;
    const lay = (px, x, y, t) => { const im = new ImageData(W, H); px(im.data); g.putImageData(im, x * W, y * H); g.fillStyle = "#fff"; g.font = "16px sans-serif"; g.fillText(t, x * W + 6, y * H + 18); };
    [0, 1, 2, 3].forEach((j) => { const k = Math.round((j * (n - 1)) / 3), f = pics[k]; lay((d) => { for (let y = 0; y < H; y++) for (let x = 0; x < W * 4; x++) d[y * W * 4 + x] = x % 4 === 3 ? 255 : f[(H - 1 - y) * W * 4 + x]; }, j % 2, j >> 1, `${(k * dt).toFixed(2)} s`); });
    for (const [j, a, b] of [[0, 0, n - 1], [1, when, when + 5]]) lay((d) => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = means[b][Math.min(Y - 1, Math.floor((H - 1 - y) / B)) * X + Math.min(X - 1, Math.floor(x / B))] - means[a][Math.min(Y - 1, Math.floor((H - 1 - y) / B)) * X + Math.min(X - 1, Math.floor(x / B))], m = (y * W + x) * 4; d[m] = 60 + 6 * Math.max(0, v); d[m + 1] = 60; d[m + 2] = 60 + 6 * Math.max(0, -v); d[m + 3] = 255; } }, j, 2, `${(a * dt).toFixed(2)} to ${(b * dt).toFixed(2)} s: red lighter, blue darker`);
    shots.push(c.toDataURL("image/jpeg", 0.93).split(",")[1]);
  }
  return { out, shots };
};
/** The same after the brushes, which is what one sees: the walker goes on by a third of a second's way, four times. */
export const PAINTED = async ([list, { pace, up, pitch, png, most }]) => {
  const P = painted, view = document.getElementById("view"), W = view.width, H = view.height, out = [], shots = [], step = (pace * 1.4) / 3;
  P.life.next = { stream: 1e9, skein: 1e9, circle: 1e9, flush: 1e9 };
  for (const at of list) {
    await P.stand(at * 1000); P.herds.on = false; P.herds.clear(); for (const f of P.life.flocks) f.mesh.visible = false; P.wood().leaves.mesh.visible = false; P.calm(true);
    const w = P.walker(), fx = Math.sin(w.yaw), fz = Math.cos(w.yaw), name = document.getElementById("place").textContent, pics = [],
      put = (s) => { const o = P.origin(); P.eye.x = w.x + fx * s - o.x; P.eye.z = w.z + fz * s - o.z; P.eye.up = up; P.eye.pitch = pitch; P.eye.yaw = w.yaw; };
    // (looked at from where they are half way: `watch` in main.ts)
    put(2 * step); P.step(1 / 300); put(2 * step); P.draw(1); P.watch(true);
    for (let i = 0; i < 5; i++) {
      for (let k = 0; k < 2; k++) { put(i * step); P.step(1 / 300); put(i * step); P.draw(3); }
      const c = document.createElement("canvas"), g = c.getContext("2d", { willReadFrequently: true }); c.width = W; c.height = H; g.drawImage(view, 0, 0); pics.push([c, g.getImageData(0, 0, W, H).data]);
    }
    P.watch(false);
    const other = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 45) n++; return (100 * n) / W / H; },
      each = [1, 2, 3, 4].map((i) => other(pics[i - 1][1], pics[i][1])), mean = each.reduce((a, b) => a + b) / 4;
    out.push([mean < most, `${name}, ${at} km, ${pace}x, ${up} m up (trees change at ${P.wood().reach.slice(0, 2).map((r) => r.toFixed(0)).join(" and ")} m), painted, the picture held still: ${mean.toFixed(2)}% of it another in a third of a second (${each.map((v) => v.toFixed(2)).join(", ")}; ${most} allowed), ${other(pics[0][1], pics[4][1]).toFixed(2)}% from first to last`]);
    if (!png) continue;
    const c = document.createElement("canvas"), g = c.getContext("2d"); c.width = W; c.height = 3 * H; [0, 2, 4].forEach((k, j) => { g.drawImage(pics[k][0], 0, j * H); g.fillStyle = "#fff"; g.font = "16px sans-serif"; g.fillText(`${(k * step).toFixed(0)} m on`, 6, j * H + 18); }); shots.push(c.toDataURL("image/jpeg", 0.93).split(",")[1]);
  }
  return { out, shots };
};

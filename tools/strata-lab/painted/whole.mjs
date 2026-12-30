// The page as a visitor has it, before every check but the first of a run. A check switches off what would disturb it (the brushes, animals, birds, wind, sharp shadows), and not every one switched it on again:
// after `still` the page drew nothing at all any more, and `onward`, `grass`, `shadows`, `hops` and `own` held one standing picture against itself and said "ok" (2026-12-27; so did a round of 26 December,
// 18:48 UTC). So everything is put back here, in one place, and then the page has to prove that it draws: we look aside, and the picture has to be another.
/** In the page, when it is open and nothing has been switched off yet. */
export const REMEMBER = () => {
  const P = painted, dev = P.parts.dev(), st = P.style(), L = P.parts.light, S = P.renderer.shadowMap, own = (o, k) => (Object.hasOwn(o, k) ? { v: o[k] } : undefined), put = (o, k, was) => { delete o[k]; if (was) o[k] = was.v; },
    // (what checks lay over a function of the page is an entry of the thing itself: it is taken away, or set to what was there)
    laid = [[dev, "run"], [st, "draw"], [L, "set"], [L, "follow"], [L, "update"]].filter(([o]) => o).map(([o, k]) => [o, k, own(o, k)]), herds = P.herds.on, near = L.sun.castShadow, up = P.eye.up,
    seen = () => [P.wood().group, P.low().group, P.parts.grass.group, P.works.group, P.wood().leaves.mesh, ...(P.life.meshes ?? [])], shown = new Map(seen().map((o) => [o, o.visible]));
  // (`mend` false: all stays as the check before left it, to see that the proof below does fail then: --as-left)
  const mended = () => {
    P.walk(false); P.watch(false); P.be?.(); P.calm(false); P.quiet(false);
    // (and the light of the day, which `versions` leaves at noon: `own` after it held noon against the afternoon of another version, 2026-12-27)
    P.set({ weather: "day" });
    for (const [o, k, was] of laid) put(o, k, was);
    Object.defineProperty(S, "needsUpdate", { configurable: true, enumerable: true, writable: true, value: true });
    L.noWood = false; L.sun.castShadow = near; if (L.sun.shadow) L.sun.shadow.intensity = 1; P.herds.on = herds; P.eye.up = up; P.eye.pitch = 0;
    for (const [o, v] of shown) o.visible = v;
    P.life.clear(P.about().now); P.settle();
  };
  window.whole = (mend) => {
    if (mend) mended();
    // does it draw?
    const c = document.getElementById("view"), t = document.createElement("canvas"), g = t.getContext("2d", { willReadFrequently: true }), yaw = P.eye.yaw, W = 96, H = 54;
    t.width = W; t.height = H;
    const look = (a) => { for (let k = 0; k < 2; k++) (P.eye.yaw = yaw + a), P.draw(1 / 30); g.drawImage(c, 0, 0, W, H); return g.getImageData(0, 0, W, H).data.slice(); }, a = look(0), b = look(1.2); look(0);
    let n = 0; for (let i = 0; i < a.length; i += 4) n += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 6;
    return n / W / H;
  };
};

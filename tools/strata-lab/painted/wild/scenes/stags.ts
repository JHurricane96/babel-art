// Two stags: they eye each other over the grass, come nearer, walk side by side each to show the other how large he is, wheel round and lock antlers; they push, break apart and go at it again, till one is shoved back, turns and
// runs. The other goes a few steps after him and stands with his head up. The hinds graze by, look up when it cracks, and graze on. (Made to try the stage with the movements there are: ../stage.ts.)
import { Body, DT, Grazer, type Wish, chance, clamp, round, smooth, wrap } from "../steered";
import type { Place, Planned, Played, Scene } from "../kinds";

/** From `begin`: when they have eyed each other, when they wheel round, and when antlers meet. So it is always the same, wherever they grazed. */
const EYED = 1.8, WHEEL = 15.5, FACED = 17.6, HIT = 18.4,
  /** So far they walk side by side, and so far from each other (m). */
  LANE = 12, ABREAST = 1.95;
const dir = (a: number): [number, number] => [Math.sin(a), Math.cos(a)];
/** Where all of it takes place: the axis along which they push (`face`: it is best seen from the side), the way they walk before that, and where each stands at first. */
function plan(p: Planned) {
  const [ax, az] = dir(p.face), turn = p.seed % 2 ? 1 : -1, go = p.face + turn * 1.05, [gx, gz] = dir(go), sx = gz, sz = -gx,
    // (which of them ends on which end of the axis: the one on that side)
    right = sx * ax + sz * az > 0 ? 1 : -1, R = chance(p.seed * 7 + 1),
    first = [-1, 1].map((k) => { const back = LANE + 2.5 + 3 * R(), out = 6.5 + 2.5 * R(); return { x: p.x - gx * back + sx * k * out, z: p.z - gz * back + sz * k * out }; });
  /** How near a place is to where the two go before they meet (m). */
  const near = (x: number, z: number) => Math.min(...first.flatMap((q, i) => {
    const k = i ? 1 : -1, l: [number, number][] = [[q.x, q.z], ...[LANE, LANE / 2, 0].map((s): [number, number] => [p.x - gx * s + sx * k * ABREAST, p.z - gz * s + sz * k * ABREAST])];
    return l.slice(1).map(([bx, bz], j) => { const [ax, az] = l[j], u = clamp(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2), 0, 1); return Math.hypot(ax + (bx - ax) * u - x, az + (bz - az) * u - z); });
  }));
  return { ax, az, go, gx, gz, sx, sz, right, first, near };
}
/** Which way he can run from there: away from the road, over open ground, past the hinds. */
function away(p: Planned, g: Place, x: number, z: number, others: { x: number; z: number }[], a0: number, long = 58) {
  let best: number | undefined, most = 0;
  for (let k = 0; k < 24; k++) {
    const a = (k / 24) * 6.283, [dx, dz] = dir(a);
    let v = 1.4 + Math.cos(a - a0);
    for (let d = 3; d <= long && v > 0; d += 4) { const X = x + dx * d, Z = z + dz * d; if (!g.free(X, Z, 1.6) || g.road(X, Z) < 7) v = 0; else if (others.some((o) => Math.hypot(o.x - X, o.z - Z) < 5)) v *= 0.05; }
    v *= clamp((g.road(x + dx * long, z + dz * long) - g.road(x, z) + 30) / 60, 0.1, 1);
    if (v > most) (most = v), (best = a);
  }
  return best;
}
export const stags: Scene = {
  name: "stags", as: "rivals", clips: true,
  size: "middle",
  cast: [[["stag", 2, 2], ["hind", 0, 7]]],
  room: 20,
  from: Math.PI / 2,
  long: [36, 44],
  best: HIT + 1.6,
  needs(p, g) {
    if (g.road(p.x, p.z) < 11) return 0;
    const { gx, gz, sx, sz, first } = plan(p), h = g.height(p.x, p.z), ask: [number, number, number][] = [[p.x, p.z, 4], ...first.map((q): [number, number, number] => [q.x, q.z, 2.5])];
    for (let k = 0; k < 8; k++) ask.push([p.x + 5 * Math.cos(k * 0.785), p.z + 5 * Math.sin(k * 0.785), 2]);
    for (const s of [4, 8, LANE]) for (const k of [-1, 1]) ask.push([p.x - gx * s + sx * k * ABREAST, p.z - gz * s + sz * k * ABREAST, 1.8]);
    // (where they stand and go it must be free, and nearly level where they push)
    if (!ask.every(([x, z, r]) => g.free(x, z, r) && g.road(x, z) > 6)) return 0;
    const steep = ask.reduce((m, [x, z]) => Math.max(m, Math.abs(g.height(x, z) - h) / Math.max(4, Math.hypot(x - p.x, z - p.z))), 0);
    return away(p, g, p.x, p.z, [], p.face) === undefined ? 0 : clamp(1.3 - 4 * steep, 0, 1);
  },
  make(p, g, now): Played {
    const R = chance(p.seed), { go, gx, gz, sx, sz, right, first, near } = plan(p), kind = g.gaits!("stag"), many = p.cast.find(([k]) => k === "hind")?.[1] ?? 0,
      // (the lane may be walked to either end: A is the one on the left of it)
      two = first.map((q, i) => new Body("stag", kind.size * (0.98 + 0.08 * R()), kind, q.x, q.z, go + (i ? -1 : 1) * (0.5 + R()), now, R())),
      // Beyond them as one sees it from the road, or beside: never between us and them.
      hinds: Body[] = [], far = g.road(p.x, p.z);
    for (let k = 0; k < 400 && hinds.length < many; k++) {
      const a = 6.283 * R(), r = 9 + 11 * R(), x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r, G = g.gaits!("hind");
      if (g.road(x, z) < far + (k < 200 ? 3 : -2) || near(x, z) < 8 || !g.free(x, z, 1.8) || [...two, ...hinds].some((b) => Math.hypot(b.x - x, b.z - z) < 3.8)) continue;
      hinds.push(new Body("hind", G.size * (0.92 + 0.13 * R()), G, x, z, 6.283 * R(), now, R()));
    }
    const all = [...two, ...hinds], clear = (me: Body, wide: number) => (x: number, z: number) => g.free(x, z, 1.8) && g.road(x, z) > 6 && graze.every((o) => o.b === me || (!(o.goes && Math.hypot(o.b.x - x, o.b.z - z) < 14) && Math.hypot(o.goal[0] - x, o.goal[1] - z) > wide)),
      // (one at a time, of those near by)
      graze: Grazer[] = all.map((b, i) => new Grazer(b, chance(p.seed * 31 + i), { x: b.x, z: b.z }, i < 2 ? 1.6 : 2.4, i < 2 ? clear(b, 3.2) : (x, z) => near(x, z) > 7.5 && clear(b, 3.2)(x, z))),
      // Which of the two wins: as it was said to end, if it was.
      wins = /second/.test(p.ends) ? 1 : /first/.test(p.ends) ? 0 : R() < 0.5 ? 0 : 1, loses = 1 - wins,
      // They push for so long, break apart, and push again; the axis turns under them all the while.
      one = 4.2 + 1.8 * R(), apart = 1.5 + 0.5 * R(), two1 = 3.4 + 1.6 * R(), shove = 2.1, spin = (R() < 0.5 ? -1 : 1) * (0.1 + 0.08 * R()), ph = [6.283 * R(), 6.283 * R()],
      again = HIT + one + apart, last = again + two1, over = last + shove, reach = 1.84 * (two[0].size + two[1].size) - 0.85,
      pair = { x: p.x, z: p.z, a: p.face, push: 0, was: two.map((b) => ({ x: b.x, z: b.z, h: b.h, v: b.v })), set: false };
    let t0: number | undefined, gone: { to: [number, number]; from: number } | undefined, left: { to: [number, number]; till: number } | undefined;
    /** How much more than an antler's length is between them. */
    const gap = (t: number) => {
      const hit = (h: number, from: number) => (t < h ? from * (1 - clamp((t - h + 0.42) / 0.42, 0, 1) ** 2) : 0.16 * Math.exp(-6 * (t - h)) * Math.abs(Math.sin(11 * (t - h))));
      if (t < HIT + one) return hit(HIT, 1.25);
      if (t < again - 0.42) return 1.45 * smooth(HIT + one, HIT + one + 0.75, t);
      return hit(again, 1.45);
    };
    const step = (t: number) => {
      if (left) return all.forEach((b, i) => b.step(t < left!.till - 20 + 0.5 * ((i * 0.37) % 1) ? { head: 1, haste: true } : { to: round(b, [b.x + left!.to[0], b.z + left!.to[1]], all, 2.6), v: 0.75 * b.fast, haste: true }));
      const s = t0 === undefined ? -1 : t - t0, W: Wish[] = [];
      if (t0 !== undefined && s < over + 14 && gone === undefined) hinds.forEach((_, i) => { if (Math.abs(s - HIT) < DT / 2 + 1e-6 || Math.abs(s - again) < DT / 2 + 1e-6) graze[i + 2].heed(pair.x, pair.z, t + 0.15 + 0.9 * ((i * 0.37) % 1), t0! + over + 2 + 5 * ((i * 0.61) % 1)); });
      hinds.forEach((_, i) => (W[i + 2] = graze[i + 2].wish()));
      if (s < 0) two.forEach((_, i) => (W[i] = graze[i].wish()));
      else if (s < EYED) two.forEach((b, i) => { const o = two[1 - i], a = Math.atan2(o.x - b.x, o.z - b.z); W[i] = s < 0.35 * i ? graze[i].wish() : { face: Math.abs(wrap(a - b.h)) > 0.5 ? a : b.h, head: 1 }; });
      else if (s < WHEEL) {
        // side by side: each goes on along his own line toward where it ends, as fast as brings him there in time, and level with the other
        const at = two.map((b) => (b.x - p.x) * gx + (b.z - p.z) * gz), mid = (at[0] + at[1]) / 2, left = WHEEL - s;
        two.forEach((b, i) => {
          const k = i ? 1 : -1, off = (b.x - p.x) * sx + (b.z - p.z) * sz - k * ABREAST, ahead = Math.max(2.2, 2.4 * Math.abs(off)), v = clamp(-at[i] / Math.max(0.6, left) + 0.35 * clamp(mid - at[i], -1, 1), 0.55 * b.own, 1.35 * b.own);
          W[i] = { to: [p.x + gx * (at[i] + ahead) + sx * k * ABREAST, p.z + gz * (at[i] + ahead) + sz * k * ABREAST], v };
        });
      } else if (s < over) {
        if (!pair.set) (pair.set = true), (pair.was = two.map((b) => ({ x: b.x, z: b.z, h: b.h, v: b.v }))), (pair.x = (two[0].x + two[1].x) / 2), (pair.z = (two[0].z + two[1].z) / 2);
        const locked = s > HIT && s < HIT + one ? smooth(HIT, HIT + 0.5, s) * smooth(HIT + one, HIT + one - 0.4, s) : s > again ? smooth(again, again + 0.5, s) : 0, end = smooth(last, last + 0.7, s);
        // (they push each other to and fro, and in the end only one way)
        pair.push += (locked * (1 - end) * (0.42 * Math.sin(1.7 * s + ph[0]) + 0.3 * Math.sin(3.3 * s + ph[1])) + end * 1.9 * (wins ? -1 : 1) - 0.12 * pair.push * locked * (1 - end)) * DT;
        pair.a += locked * (1 - end) * spin * (1 + 0.7 * Math.sin(0.9 * s + ph[1])) * DT;
        const [dx, dz] = dir(pair.a), half = (reach + (s < FACED ? 1.25 : gap(s))) / 2, u = smooth(WHEEL, FACED, s), cx = pair.x + dx * right * pair.push, cz = pair.z + dz * right * pair.push;
        two.forEach((b, i) => {
          const k = (i ? 1 : -1) * right, X = cx + dx * k * half, Z = cz + dz * k * half, H = Math.atan2(-dx * k, -dz * k), was = pair.was[i],
            // (he comes out of his walk without a stop: at first he goes on as he went)
            on = 0.8 * was.v * (1 - Math.exp((WHEEL - s) / 0.8)), x0 = was.x + Math.sin(was.h) * on, z0 = was.z + Math.cos(was.h) * on,
            x = x0 + (X - x0) * u, z = z0 + (Z - z0) * u, h = was.h + wrap(H - was.h) * smooth(WHEEL, FACED - 0.2, s);
          const low = 0.33 + 0.07 * Math.sin(2.3 * s + 2 * i + ph[0]) * locked + (s > HIT + one + 0.3 && s < again - 0.7 ? 0.25 : 0);
          b.set(x, z, h, { head: s < FACED - 0.9 ? 1 : low, low: true, haste: s > FACED - 0.9 });
        });
        return hinds.forEach((b, i) => b.step(W[i + 2]));
      } else {
        const l = two[loses], w = two[wins];
        if (!gone) { const a = away(p, g, l.x, l.z, [...hinds, w], Math.atan2(l.x - w.x, l.z - w.z)) ?? Math.atan2(l.x - w.x, l.z - w.z), [dx, dz] = dir(a), d = 46 + 12 * R(); (gone = { to: [l.x + dx * d, l.z + dz * d], from: t }), (graze[loses].home = { x: gone.to[0], z: gone.to[1] }); }
        const since = t - gone.from, far = Math.hypot(gone.to[0] - l.x, gone.to[1] - l.z);
        W[loses] = far > 1.2 && since < 14 ? { to: round(l, gone.to, all.filter((b) => b !== l && (b !== w || since > 1))), v: 0.8 * l.fast, haste: since < 1.6 } : since < 15 ? { face: Math.atan2(w.x - l.x, w.z - l.z), head: 1 } : graze[loses].wish();
        // (a few steps after him, and there he stands)
        W[wins] = since < 0.45 ? { head: 0.5, haste: true } : since < 2.4 ? { to: [l.x, l.z], v: Math.min(2.4 * w.own, 1.5 * Math.max(0.3, Math.hypot(l.x - w.x, l.z - w.z) - 3.4)) } : since < 10 ? { face: Math.atan2(l.x - w.x, l.z - w.z), head: 1 } : ((graze[wins].home = since < 10.1 ? { x: w.x, z: w.z } : graze[wins].home), graze[wins].wish());
      }
      all.forEach((b, i) => b.step(W[i]));
    };
    const home = { x: p.x, z: p.z };
    return {
      animals: all,
      home,
      live(now) { while (all[0].due(now)) step(all[0].t); (home.x = all.reduce((m, b) => m + b.x, 0) / all.length), (home.z = all.reduce((m, b) => m + b.z, 0) / all.length); },
      // (at the next step that is to be taken: what is known already stays as it is)
      begin(now) { t0 ??= Math.max(now, all[0].t); },
      done: (now) => (t0 === undefined ? 0 : clamp((now - t0) / (over + 10), 0, 1)),
      leave(now) { if (!left) { const a = away(p, g, home.x, home.z, [], p.face, 90) ?? p.face, [dx, dz] = dir(a); left = { to: [90 * dx, 90 * dz], till: now + 20 }; } return left.till; },
    };
  },
};

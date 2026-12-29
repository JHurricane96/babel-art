// More of what happens at the water: two herds who come to it at once, and the larger has the first drink; elephants that drive lions from it; a bear that fishes, standing in the river; a tiger, an otter or a beaver that swims out and comes back; a crocodile that slides in.
import { clamp, lerp } from "../../motion/steer/gaits";
import type { Body } from "../body";
import { BUILDS, SIZE } from "../builds";
import type { Place, Planned, Scene, Size } from "../kinds";
import { type P2, Scene0, near, sm } from "../pack";
import { edgeOf, shoreOf } from "./water";
const HUNTS = /^(lion|lioness|lion-cub|tiger|leopard|jaguar|puma|cheetah|hyena|wolf|jackal|coyote|bear|bear-white)$/;
/** Those who go about together, whatever each of them is called. */
const family = (k: string) => (/^horse|donkey/.test(k) ? "horse" : /^lion/.test(k) ? "lion" : /^(stag|hind)/.test(k) ? "deer" : /^moose/.test(k) ? "moose" : /boar|piglet/.test(k) ? "boar" : /^buffalo/.test(k) ? "buffalo" : /^cow/.test(k) ? "cow" : k.replace(/-(calf|cub|ewe|brown|tawny)$/, ""));
const sized = (k: string) => (SIZE[k] ?? 1.35) * (BUILDS[k]?.hind.at[1] ?? 0);
/** By weight, not by height: a giraffe makes way for an elephant. */
const weighs = (k: string) => { const b = BUILDS[k]; return b ? ((SIZE[k] ?? 1.35) * Math.max(...b.trunk.map((q) => q[2]))) ** 2 * (SIZE[k] ?? 1.35) * Math.abs(b.fore.at[0] - b.hind.at[0]) : 0; };
/** The water's edge as the scene has it: `u` along it (to the right of who looks at the water), `v` into it. */
abstract class Shore extends Scene0 {
  s: { x: number; z: number; in: number; wide: number }; S: number; C: number;
  constructor(p: Planned, g: Place) { super(p, g); this.s = shoreOf(g, p.x, p.z, 45) ?? { x: p.x, z: p.z, in: p.face, wide: 0 }; this.S = Math.sin(this.s.in); this.C = Math.cos(this.s.in); this.throws = "dust"; this.wades = 3; }
  P(u: number, v: number): P2 { return [this.s.x + this.S * v + this.C * u, this.s.z + this.C * v - this.S * u]; }
  /** How far in (or back) the edge is there. */
  edge(u: number) { return edgeOf((d) => this.g.deep(...this.P(u, d))); }
  /** How far in it is so deep (m), or as deep as it gets. */
  till(u: number, deep: number, most = 14) { let d = this.edge(u); while (d < most && this.g.deep(...this.P(u, d + 0.5)) < deep && this.g.deep(...this.P(u, d + 1)) > 0.03) d += 0.5; return d; }
  protected make(k: string, u: number, v: number, yaw: number) { const b = this.add(k, BUILDS[k], (SIZE[k] ?? 1.35) * (0.92 + 0.13 * this.R()), this.P(u, v), yaw); b.four.able = { push: 6, brake: 8, lean: 1 }; b.four.eager = 0.8; b.is = "looks"; return b; }
  /** To there, slower as it comes near; how far it still is (m). */
  protected to(b: Body, at: P2, v: number, there = 0.4) { const d = Math.hypot(at[0] - b.x, at[1] - b.z); if (d > there) { b.is = "goes"; b.eyes = undefined; b.go(Math.min(v, 0.4 + 1.1 * d), Math.atan2(at[0] - b.x, at[1] - b.z)); } return d; }
  protected wet(b: Body, much = 1) { const d = this.g.deep(b.x, b.z); if (d > 0.08 && b.v > 0.4 && this.R() < 0.06 + 0.03 * b.v) this.splash(b.x + (this.R() - 0.5) * b.long, b.z + (this.R() - 0.5) * b.long, (0.22 + 0.05 * b.v) * much, 0.4 + 0.05 * b.v); }
  protected middle(l: Body[]) { const x = l.reduce((s, b) => s + b.x, 0) / l.length, z = l.reduce((s, b) => s + b.z, 0) / l.length; return { x, z }; }
}
interface One { b: Body; u: number; at: P2; i: number }
class Waterhole extends Shore {
  long: number; big: One[] = []; small: One[] = []; private hunts: boolean; private how: "shared" | "waits" | "leaves"; private charge = -1; private back = -1; private second: boolean; private gone1 = 0;
  constructor(p: Planned, g: Place) {
    super(p, g); const R = this.R, by = new Map<string, string[]>(); for (const [k, n] of p.cast) if (BUILDS[k]) for (let i = 0; i < n; i++) by.set(family(k), [...(by.get(family(k)) ?? []), k]); const l = [...by.values()].sort((a, b) => Math.max(...b.map(weighs)) - Math.max(...a.map(weighs))), first = l[0], other = (l[1] ?? []).slice(0, 9); first.sort((a, b) => weighs(b) - weighs(a));
    this.hunts = other.length > 0 && HUNTS.test(other[0]); this.how = this.hunts ? "leaves" : p.ends === "shared" ? "shared" : p.ends === "first waited" ? "waits" : "leaves"; this.second = this.hunts || R() < 0.4; this.long = this.how === "shared" ? 30 : this.second ? 44 : 38;
    const wide = (k: string) => Math.max(1.9, 2.5 * (SIZE[k] ?? 1.35) * Math.max(...BUILDS[k].trunk.map((q) => q[2])) + 0.5), row = (ks: string[], from: number, way: number) => { let u = from; return ks.map((k) => { const w = wide(k), at = u + (way * w) / 2; u += way * w; return at; }); }, us = row(first, 0.8, 1), ut = row(other, -0.8, -1);
    // (the large ones come down to it from the land; the others are there already, or, where they have to wait, the other way about)
    first.forEach((k, i) => { const there = this.how === "waits", v = there ? this.lip(k, us[i]) : -18 - 2.4 * sized(k) * (i % 2) - 1.5 * R(), b = this.make(k, there ? us[i] : us[i] * 1.05 + 4, v, this.s.in + (there ? 0 : (R() - 0.5) * 0.5)); this.big.push({ b, u: us[i], at: this.P(us[i], this.lip(k, us[i])), i }); });
    other.forEach((k, i) => { const wait = this.how === "waits", u = this.hunts ? ut[i] * 1.25 : ut[i], v = wait ? -19 - 2.6 * (i % 3) : this.hunts ? this.edge(u) - 3 - 1.6 * (i % 2) : this.lip(k, u), b = this.make(k, wait ? u - 5 : u, v, this.s.in + (this.hunts ? (R() - 0.5) * 2 : 0)); this.small.push({ b, u, at: this.P(u, wait ? this.lip(k, u) : v), i }); if (this.hunts) b.rest(true); });
    this.before = this.lain();
  }
  private *lain(): Generator<undefined, void> { if (this.hunts) for (let i = 0; i < 180; i++, yield) for (const o of this.small) o.b.step(); for (const o of this.small) o.b.start(); }
  /** Where it stands to drink: its muzzle over the water. */
  private lip(k: string, u: number) { const s = SIZE[k] ?? 1.35; return this.edge(u) - (/^elephant/.test(k) ? 1.5 * s : 1.25 * s * (BUILDS[k].fore.at[1] ?? 1)); }
  story() { return `${this.how}${this.hunts ? ", hunters" : ""}, charged at ${this.charge.toFixed(1)}${this.gone1 ? `, ${this.gone1} times` : ""}, water ${this.s.wide} m wide`; }
  about() { const near1 = [...this.big, ...this.small].map((o) => o.b), m = this.middle(near1); return { ...m, r: clamp(Math.max(...near1.map((b) => Math.hypot(b.x - m.x, b.z - m.z))) * 0.62 + 2.2, 6, 16) }; }
  says() { const t = this.b; return t < 0 ? "" : this.how === "shared" ? "Room for both" : this.how === "waits" ? (t < 15 ? "They wait till the large ones have drunk" : "Now it is their turn") : this.charge < 0 ? "The large ones come down to the water" : t < this.charge + 7 ? "Off with you" : "And drink"; }
  private drinks(o: One, t: number) { const b = o.b, d = this.to(b, o.at, b.walks * 1.15, 0.45); if (d > 0.45) return; b.go(0, this.s.in + 0.06 * Math.sin(o.i * 5)); b.is = (t + o.i * 3.1) % 11 < 8 ? "drinks" : "looks"; b.eyes = undefined; }
  step() {
    const { b: t, R } = this, lead = this.big[0], L = lead.b, foe = this.middle(this.small.map((o) => o.b)), far = (b: Body) => Math.hypot(b.x - foe.x, b.z - foe.z);
    if (t < 0) { for (const o of this.big) if (this.how === "waits") this.drinks(o, this.t); else (o.b.is = "looks"), o.b.go(0); for (const o of this.small) if (this.how === "waits") (o.b.is = "looks"), o.b.go(0); else if (this.hunts) (o.b.is = "looks"), o.b.go(0), o.b.rest(true); else this.drinks(o, this.t); return; }
    if (this.how === "shared") { for (const o of this.big) if (t > 0.4 * o.i) this.drinks(o, t); for (const o of this.small) this.drinks(o, t); return; }
    if (this.how === "waits") { // the others stand back, step from one foot to the other, and dare it when the large ones have turned away
      const off = t > 14; for (const o of this.big) { if (!off || t < 14 + 0.7 * o.i) this.drinks(o, t); else { const [x, z] = this.P(o.u + 9, -17 - 2 * (o.i % 3)); if (this.to(o.b, [x, z], o.b.walks * 1.2, 1) <= 1) (o.b.is = "grazes"), o.b.go(0); } }
      for (const o of this.small) { const b = o.b, hold = this.P(o.u * 0.9 - 2, -10.5 - 1.8 * (o.i % 3)); if (t < 16.5 + 0.5 * o.i) { if (this.to(b, hold, b.walks * 1.2, 0.7) <= 0.7) { b.is = "looks"; b.eyes = L.mid; b.go(0, Math.atan2(L.x - b.x, L.z - b.z)); } } else this.drinks(o, t); } return;
    }
    // -- the large ones come; the first of them goes for whoever is there, stops short of them, and stands
    const near1 = far(L), from = this.charge; if (from < 0 && near1 < 13) { this.charge = t; this.gone1++; } if (this.second && this.gone1 === 1 && t > from + 11 && from >= 0) { this.charge = t; this.gone1++; }
    const u = this.charge < 0 ? -1 : t - this.charge, rush = u >= 0 && u < 3.4 && near1 > 3.2 + L.long;
    for (const o of this.big) { const b = o.b, first = o === lead; if (first && u >= 0 && u < 5.5) { b.eyes = foe; if (rush) { b.is = "charges"; b.go(b.runs * 0.72, Math.atan2(foe.x - b.x, foe.z - b.z)); if (b.v > 3 && R() < 0.2) this.puff(b.x, b.z, 0.4 * b.size, 0.6); } else { b.is = /^elephant/.test(b.kind) ? "roars" : "proud"; b.nosing = [28, 60, 80, 96]; b.go(0, Math.atan2(foe.x - b.x, foe.z - b.z)); } continue; } b.nosing = [-78, -90, -96, -80]; if (t < 0.5 * o.i) { b.go(0); continue; } if (u >= 0 && u < 3 && !first) { b.is = "proud"; b.eyes = foe; b.go(0); continue; } this.drinks(o, t); }
    // -- and those go: up, a few lengths off at a run, and round to look; one of them comes back a little, till it is told again
    for (const o of this.small) { const b = o.b, m = b.mid, d = Math.hypot(m.x - L.x, m.z - L.z), wary = this.charge >= 0 && u > 0.12 * o.i; if (!wary && this.gone1 < 2 && this.back < 0) { if (this.hunts) { b.rest(near1 > 17); b.is = near1 < 24 ? "looks" : "looks"; b.eyes = L.mid; b.go(0); } else { if (near1 < 18) (b.is = "looks"), (b.eyes = L.mid), b.go(0); else this.drinks(o, t); } continue; }
      b.rest(false); if (b.lying) continue; const bold = this.hunts && this.second && this.gone1 === 1 && o.i < 2 && u > 6.5, v = bold ? -5.5 : -7.5 - (1.1 + 2.2 * b.wide) * (o.i % 3) - (this.gone1 > 1 ? 3 : 0), at = this.P((bold ? -8 - 2 * o.i : -16 - (this.gone1 > 1 ? 7 : 0) - (2.2 + b.long) * Math.floor(o.i / 3) - 1.2 * (o.i % 3)), v), run = d < 10 || u < 2.2 ? b.runs * 0.72 : bold ? b.walks : b.walks * 2.2; if (this.to(b, at, run, 0.9) <= 0.9) { b.is = this.hunts && (t + o.i * 2.3) % 7 < 1.6 ? "roars" : "looks"; b.eyes = L.mid; b.go(0, Math.atan2(L.x - b.x, L.z - b.z)); } else if (b.v > 3 && R() < 0.08) this.puff(b.x, b.z, 0.3, 0.5); if (this.hunts && d < 8 && b.is === "goes") b.eyes = L.mid; }
    void lerp;
  }
}
class Fishing extends Shore {
  long = 34; private all: { b: Body; u: number; home: number; k: number; next: number; does: "in" | "waits" | "springs" | "under" | "shakes" | "out" | "eats"; way: number }[] = []; private readonly caught: boolean;
  constructor(p: Planned, g: Place) { super(p, g); const ks = p.cast.flatMap(([k, n]) => (/^bear/.test(k) ? Array<string>(Math.min(n, 3)).fill(k) : [])); this.caught = p.ends !== "missed"; ks.forEach((k, i) => { const u = (i - (ks.length - 1) / 2) * 7, b = this.make(k, u + 2, this.edge(u) - 6 - 2 * i, this.s.in + 0.5 * (this.R() - 0.5)); this.all.push({ b, u, home: u, k: 0, next: 0, does: "in", way: this.s.in + (this.R() < 0.5 ? 1 : -1) * 1.6 }); }); }
  about() { const m = this.middle(this.all.map((o) => o.b)); return { ...m, r: 3.4 + 3.5 * (this.all.length - 1) }; }
  says() { const o = this.all[0]; return this.b < 0 ? "" : o.does === "in" ? "Into the river" : o.does === "waits" ? "It stands and looks into the water" : o.does === "springs" || o.does === "under" ? "There" : o.does === "shakes" ? "Nothing. It shakes itself" : "It has one, and carries it out"; }
  step() {
    const { b: t, R } = this; for (const o of this.all) { const b = o.b; this.wet(b); if (t < 0) { b.is = "sniffs"; b.go(0); continue; } const deep = 0.42 * b.four.rig.leg * b.size, to = (d: typeof o.does, s: number) => { o.does = d; o.next = t + s; };
      switch (o.does) {
        case "in": { b.eyes = undefined; if (o.k && Math.abs(this.g.deep(b.x, b.z) - deep) < 0.5 * deep) { to("waits", 1.5 + 2.5 * R()); break; } if (this.to(b, this.P(o.u, this.till(o.u, deep, 9)), b.walks * 1.15, 0.5) <= 0.5) { b.go(0, o.way); b.is = "sniffs"; if (Math.abs(near(b.yaw, o.way)) < 0.3) to("waits", 2 + 2 * R()); } break; }
        // (it follows with its nose what swims there)
        case "waits": { const a = o.way + 0.7 * Math.sin(t * 1.3 + o.u); b.eyes = { x: b.x + 3 * Math.sin(a), z: b.z + 3 * Math.cos(a), y: -4 }; b.is = "sniffs"; b.go(0, o.way + 0.35 * Math.sin(t * 0.7)); if (t > o.next) { b.dives = true; const x = b.x + Math.sin(b.yaw) * 1.7, z = b.z + Math.cos(b.yaw) * 1.7; if (b.leap(1.5 * b.size, 0.24 * b.size, () => { for (let i = 0; i < 9; i++) this.splash(x + (R() - 0.5) * 1.4, z + (R() - 0.5) * 1.4, 0.5 + 0.5 * R(), 0.95, 0.5 + R()); to("under", 0.9); })) (o.k++, to("springs", 9)); } break; }
        case "springs": b.go(0); break;
        case "under": b.dives = false; b.eyes = undefined; b.water = 0.5 * deep; b.is = "drinks"; b.go(0); if (R() < 0.2) this.splash(b.x + Math.sin(b.yaw) * b.long, b.z + Math.cos(b.yaw) * b.long, 0.4, 0.7, 0.3); if (t > o.next) { if (o.k >= 2 && this.caught && o === this.all[0]) to("out", 99); else to("shakes", 1.5); } break;
        case "shakes": b.is = "shakes"; b.go(0); if (R() < 0.35) this.splash(b.mid.x + (R() - 0.5) * 2, b.mid.z + (R() - 0.5) * 2, 0.3, 0.6, 1.1 * b.size); if (t > o.next) t > this.long - 9 && !this.caught ? to("out", 99) : /* (back to where it can stand, a little further along) */ (o.u = (b.x - this.s.x) * this.C - (b.z - this.s.z) * this.S, o.way = this.s.in + (Math.abs(o.u - o.home) > 2.2 ? -Math.sign(o.u - o.home) : R() < 0.5 ? 1 : -1) * 1.6, to("in", 0)); break;
        case "out": b.eyes = undefined; if (this.to(b, this.P(o.u + 1, this.edge(o.u + 1) - 4), b.walks * 1.2, 0.6) <= 0.6) to("eats", 99); break;
        default: b.go(0); b.is = this.caught ? "feeds" : "shakes"; if (!this.caught && t > this.long - 2) b.is = "looks"; } }
  }
}
class Swims extends Shore {
  long = 34; private all: { b: Body; path: P2[]; k: number; dry: number }[] = []; private readonly slides: boolean;
  constructor(p: Planned, g: Place) {
    super(p, g); const R = this.R; this.slides = p.scene === "slide in"; const ks = p.cast.flatMap(([k, n]) => (BUILDS[k] ? Array<string>(Math.min(n, 4)).fill(k) : [])); ks.forEach((k, i) => { const croc = k === "crocodile", u = (i - (ks.length - 1) / 2) * (croc ? 3.6 : 2.6), side = R() < 0.5 ? 1 : -1, out = Math.min(Math.max(3, this.s.wide - 3), croc ? 12 : 9 + 5 * R()), e = this.edge(u), b = this.make(k, u, e - (croc ? 1.6 : 5) - R(), this.s.in + (R() - 0.5) * 0.6);
      const path: P2[] = croc ? [this.P(u, e + 1.5), this.P(u + side * 2, e + out * 0.6), this.P(u + side * 9, e + out), this.P(u + side * 22, e + out)] : [this.P(u, e + 1), this.P(u + side * 1.5, e + out * 0.6), this.P(u + side * 6, e + out), this.P(u + side * 13, e + out * 0.8), this.P(u + side * 16, e + 1.5), this.P(u + side * 17, this.edge(u + side * 17) - 3.5)]; this.all.push({ b, path, k: 0, dry: -1 }); });
  }
  about() { const m = this.middle(this.all.map((o) => o.b)); return { ...m, r: 3 + 2.2 * this.all.length }; }
  says() { const o = this.all[0]; return this.b < 0 ? "" : this.slides ? (o.k < 1 ? "It lies there like a log" : "And slides in") : o.dry >= 0 ? "Out, and shakes the water off" : o.k < 1 ? "Into the water" : "It swims"; }
  step() {
    const { b: t, R } = this; this.all.forEach((o, i) => { const b = o.b, d = this.g.deep(b.x, b.z), floats = d > 0.5 * b.four.rig.leg * b.size; if (t < (this.slides ? 2.5 : 0) + 1.3 * i) { b.is = "looks"; b.go(0); return; }
      if (o.k >= o.path.length) { if (o.dry < 0) o.dry = t; b.go(0); b.is = t < o.dry + 1.8 ? "shakes" : "looks"; if (t < o.dry + 1.6 && R() < 0.3) this.splash(b.mid.x + (R() - 0.5), b.mid.z + (R() - 0.5), 0.25, 0.5, 0.7 * b.size); return; }
      const [x, z] = o.path[o.k], far = Math.hypot(x - b.x, z - b.z); if (far < 0.9 + 0.3 * b.v) { o.k++; return; } b.eyes = undefined; b.is = floats ? "swims" : "goes"; b.go(this.slides && o.k === 0 ? b.runs * 0.8 : floats ? Math.min(1.5, b.walks * 1.1) : b.walks * 1.3, Math.atan2(x - b.x, z - b.z)); if (floats) { if (R() < 0.16) this.splash(b.x + Math.sin(b.yaw) * 0.5 * b.long, b.z + Math.cos(b.yaw) * 0.5 * b.long, 0.28 * Math.sqrt(b.size * b.four.rig.leg), 0.32); } else this.wet(b); });
  }
}
const bank = (least = 0) => (p: Planned, g: Place) => { const s = shoreOf(g, p.x, p.z, 45); if (!s || s.wide < least || g.road(s.x, s.z) < 7) return 0; const S = Math.sin(s.in), C = Math.cos(s.in); let bad = 0; for (let i = -4; i <= 4; i++) for (const v of [-7, -14]) { const x = s.x + S * v + C * i * 3.2, z = s.z + C * v - S * i * 3.2; if (!g.free(x, z, 1.5) || g.road(x, z) < 5.5 || g.deep(x, z) > 0.1 || Math.abs(g.height(x, z) - g.height(s.x, s.z)) > 0.4 * -v + 0.6) bad += v === -7 ? 1 : 0.5; } return clamp(1 - bad / 7) * clamp(1.3 - Math.hypot(s.x - p.x, s.z - p.z) / 28, 0.12, 1); };
const small = (p: Planned, g: Place) => { const s = shoreOf(g, p.x, p.z, 45); return !s || s.wide < 5 || g.road(s.x, s.z) < 7 || /* (a strip between two waters is no bank) */ [2, 4, 6].some((v) => g.deep(s.x - Math.sin(s.in) * v, s.z - Math.cos(s.in) * v) > 0.05) ? 0 : /* (large ones are seen from farther off) */ clamp(1.3 - Math.hypot(s.x - p.x, s.z - p.z) / (/bear|tiger|jaguar/.test(p.cast[0]?.[0] ?? "") ? 32 : 18), 0.12, 1); };
const scene = (name: string, size: Size, C: new (p: Planned, g: Place) => Shore, cast: Scene["cast"], room: number, long: [number, number], best: number, needs: Scene["needs"]): [string, Scene] => [name, { name, size, cast, room, long, best, needs, make: (p, g, now) => { const s = new C(p, g) as Shore & { live(t: number): void }; s.live(now); return s as unknown as ReturnType<Scene["make"]>; } }];
const DRINKERS: [string, number, number][][] = [["zebra", 4, 7], ["wildebeest", 5, 8], ["gazelle", 5, 9], ["oryx", 4, 7], ["warthog", 3, 5], ["giraffe", 2, 3], ["buffalo", 3, 6]].map((q) => [q as [string, number, number]]);
export const shores: Record<string, Scene> = Object.fromEntries([
  scene("waterhole", "middle", Waterhole, [...DRINKERS.map((d): Scene["cast"][number] => [["elephant", 3, 6], ...d]), [["rhino", 1, 3], ["gazelle", 4, 8]], [["bison", 4, 7], ["pronghorn", 4, 8]], [["buffalo", 4, 7], ["warthog", 3, 5]], [["horse-bay", 3, 6], ["pronghorn", 4, 7]], [["camel", 3, 6], ["oryx", 4, 7]], [["muskox", 4, 7], ["caribou", 4, 8]], [["moose", 1, 1], ["moose-cow", 1, 2], ["hind", 4, 7]], [["yak", 4, 7], ["ibex", 4, 7]]], 24, [30, 44], 9, bank()),
  scene("driven from the water", "great", Waterhole, [[["elephant", 4, 8], ["lioness", 3, 5]], [["elephant", 4, 8], ["lion", 1, 1], ["lioness", 2, 4]], [["elephant", 4, 7], ["hyena", 3, 5]], [["buffalo", 6, 9], ["lioness", 2, 4]], [["rhino", 2, 3], ["lioness", 2, 3]]], 26, [40, 44], 9, bank()),
  scene("fishing", "middle", Fishing, [[["bear", 1, 3]]], 13, [30, 34], 14, small),
  scene("swim", "small", Swims, [[["tiger", 1, 1]], [["otter", 1, 3]], [["beaver", 1, 3]], [["jaguar", 1, 1]]], 13, [28, 34], 8, small),
  scene("slide in", "small", Swims, [[["crocodile", 1, 4]]], 12, [24, 34], 4, small),
]);

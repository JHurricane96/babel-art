// The day as a bar under the picture (the owner, 2026-12-24: "seek bar/rewind/fast forward by X seconds/meters would be useful"): its countries one after another, where we are in it, and
// wherever one lets go, there one is taken (main.ts, `seek`). While one drags it says what lies there, and nothing is loaded.
import { REGIONS } from "./regions";

/** What a country looks like from afar, dark enough for its name to be read on it. */
const COLOURS: Record<string, string> = {
  "Sand dunes": "#8a6433",
  "Red rock towers": "#8a4a36",
  "Mirror flats": "#676a86",
  "Golden plains": "#756a1c",
  "Jungle towers": "#1f6a4c",
  "Rice terraces": "#517427",
  "Fire land": "#7d241f",
  "Blue ice": "#35708f",
  "Flower hills": "#97406e",
  "Giant forest": "#2c5237",
  "Red maple lakes": "#a3431c",
  "High peaks": "#5b6474",
  "Sea cliffs": "#2f6f86",
  "Great canyon": "#9a6a5e",
  "Misty moor": "#5f4a5c",
  "Flooded forest": "#2f7a5e",
  "Floating islands": "#8a6cae",
  "High pass": "#4f7a68",
  "Glowing caves": "#4a4480",
};
/** One country's stretch of the day (m). */
export interface Stretch {
  region: number;
  from: number;
  to: number;
}
/** The countries along the day, by what lies underfoot every hundred metres; a scrap of one within another is not told. */
export function stretches(regionAt: (s: number) => number, total: number, least = 400): Stretch[] {
  const l: Stretch[] = [];
  for (let s = 0; s < total; s += 100) {
    const region = regionAt(s),
      last = l[l.length - 1];
    if (last && (last.region === region || region < 0)) last.to = Math.min(total, s + 100);
    else l.push({ region, from: s, to: Math.min(total, s + 100) });
  }
  const out: Stretch[] = [];
  for (const q of l) {
    const last = out[out.length - 1];
    if (last && (q.to - q.from < least || last.region === q.region)) last.to = q.to;
    else out.push({ ...q });
  }
  return out;
}
export class DayBar {
  private total = 1;
  private list: Stretch[] = [];
  private held: number | undefined;
  private at = 0;
  private here = document.createElement("i");
  private bubble: HTMLElement;
  /** `hour`: what time it is there, if the light goes by that. `go`: be taken there. */
  constructor(private e: HTMLElement, private hour: (at: number) => string, private go: (at: number) => void) {
    this.here.className = "here";
    this.bubble = document.createElement("output");
    this.bubble.hidden = true;
    e.append(this.here, this.bubble);
    const to = (ev: PointerEvent) => {
      const b = e.getBoundingClientRect();
      return Math.min(1, Math.max(0, (ev.clientX - b.left) / b.width)) * this.total;
    };
    e.addEventListener("pointerdown", (ev) => {
      if (!this.list.length || ev.button) return;
      e.setPointerCapture(ev.pointerId);
      this.hold(to(ev));
    });
    // (a mouse over it is told what lies there, too)
    e.addEventListener("pointermove", (ev) => (this.held !== undefined ? this.hold(to(ev)) : ev.pointerType === "mouse" && this.list.length && this.tell(to(ev))));
    e.addEventListener("pointerleave", () => this.held === undefined && (this.bubble.hidden = true));
    e.addEventListener("pointerup", (ev) => {
      if (this.held === undefined) return;
      this.hold(undefined);
      this.go(to(ev));
    });
    e.addEventListener("pointercancel", () => this.hold(undefined));
    // (the arrows turn the head elsewhere on the page)
    e.addEventListener("keydown", (ev) => {
      const by = { ArrowLeft: -100, ArrowDown: -100, ArrowRight: 100, ArrowUp: 100, PageDown: -1000, PageUp: 1000 }[ev.key],
        at = ev.key === "Home" ? 0 : ev.key === "End" ? this.total : by === undefined ? undefined : this.at + by;
      if (at === undefined) return;
      ev.preventDefault();
      ev.stopPropagation();
      this.go(Math.min(this.total, Math.max(0, at)));
    });
    new ResizeObserver(() => this.fit()).observe(e);
    // (it lies over the picture where there is a mouse: seen while that moves, and a while after)
    const app = e.closest(".app")!;
    let still = 0;
    const wake = () => {
      app.classList.remove("quiet");
      clearTimeout(still);
      still = window.setTimeout(() => (this.held === undefined ? app.classList.add("quiet") : wake()), 4000);
    };
    for (const n of ["pointermove", "pointerdown", "keydown"]) addEventListener(n, wake);
    wake();
  }
  /** What there is to be shown: known as soon as the day is. */
  set(list: Stretch[], total: number) {
    this.list = list;
    this.total = total;
    for (const q of Array.from(this.e.querySelectorAll("span"))) q.remove();
    this.here.before(
      ...list.map((q) => {
        const s = document.createElement("span"),
          name = this.name(q.region);
        s.style.cssText = `left:${(100 * q.from) / total}%;width:${(100 * (q.to - q.from)) / total}%;--of:${COLOURS[name] ?? "#4a5058"}`;
        s.append(Object.assign(document.createElement("b"), { textContent: name }));
        return s;
      }),
    );
    this.e.setAttribute("aria-valuemax", String(Math.round(total)));
    this.fit();
    this.show(this.at);
  }
  /** Where we are, or are being taken. */
  show(at: number) {
    this.at = at;
    if (this.held === undefined) this.mark(at);
    this.e.setAttribute("aria-valuenow", String(Math.round(at)));
    this.e.setAttribute("aria-valuetext", this.words(at));
  }
  private name = (region: number) => REGIONS[region]?.name ?? "";
  /** What the bar calls the country there. */
  land = (at: number) => this.name((this.list.find((q) => at < q.to) ?? this.list[this.list.length - 1])?.region ?? -1);
  private words(at: number) {
    const q = this.list.find((q) => at < q.to) ?? this.list[this.list.length - 1],
      hour = this.hour(at);
    return `${q ? `${this.name(q.region)}, ` : ""}${(at / 1000).toFixed(1)} km${hour ? `, ${hour}` : ""}`;
  }
  private mark(at: number) {
    this.here.style.left = `${(100 * at) / this.total}%`;
  }
  private hold(at: number | undefined) {
    this.held = at;
    this.e.classList.toggle("held", at !== undefined);
    if (at === undefined) return void (this.bubble.hidden = true);
    this.mark(at);
    this.tell(at);
  }
  private tell(at: number) {
    this.bubble.hidden = false;
    this.bubble.textContent = this.words(at);
    // (beside the thumb, never past the edge of the page)
    const w = this.e.clientWidth,
      half = this.bubble.offsetWidth / 2;
    this.bubble.style.left = `${Math.min(w - half, Math.max(half, (at / this.total) * w))}px`;
  }
  /** Names, where there is room for them. */
  private fit() {
    const all = Array.from(this.e.querySelectorAll<HTMLElement>("b"));
    for (const b of all) b.hidden = false;
    const tight = all.map((b) => b.scrollWidth > b.parentElement!.clientWidth - 8);
    all.forEach((b, i) => (b.hidden = tight[i]));
  }
}

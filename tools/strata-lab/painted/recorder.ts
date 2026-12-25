// "Mark a problem": the last twelve seconds of what was seen, for whoever is to find out what went wrong in them. (The owner, 2026-12-24, of things that pop in and that nobody here could find
// again: "Maybe some diagnostics recording viewer for me would help you".) The page keeps them in memory all the time, each frame's numbers and some ten small pictures a second; pressed, they are
// shown as a film, one goes to the moment and taps the place, and sends them or throws them away. Nothing leaves the page before that. Drawn again here by `walk.mjs replay`.

/** So long is kept (ms), and a picture every so often (ms). */
const KEPT = 12000,
  EVERY = 95,
  /** Pictures lie on sheets, so many across and down: as they are kept, so they are sent. */
  ACROSS = 4,
  DOWN = 5,
  SHEETS = 7,
  WIDE = 640;
/** One of the small pictures: where it lies (its place, counted through the sheets), and which frame it shows. */
interface Pic {
  cell: number;
  frame: number;
  t: number;
}
interface Host {
  canvas: HTMLCanvasElement;
  /** What each number of a frame is, in their order. */
  names: string[];
  row: () => number[];
  /** The light, as it is just now. */
  air: () => Record<string, unknown>;
  /** What is there for a while and goes again: herds, buildings, birds, and what to say of each. */
  things: () => [object, () => string][];
  /** What is known once: the day, the card, the version. */
  once: () => Record<string, unknown>;
  /** Stop everything while the recording is looked at; and go on. True if it did stop now. */
  still: (on: boolean) => boolean;
  say: (t: string) => void;
}
type Any = any;
const use = async (name: string, ms = 9000): Promise<Any> => Promise.race([(window as Any).claude?.use?.(name) ?? null, new Promise((f) => setTimeout(() => f(null), ms))]).catch(() => null),
  $ = (tag: string, at: Record<string, unknown> = {}, ...kids: (Node | string)[]) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(at)) k.startsWith("on") ? e.addEventListener(k.slice(2), v as EventListener) : e.setAttribute(k, String(v));
    e.append(...kids);
    return e;
  };

export class Recorder {
  private rows: { t: number; n: number[] }[] = [];
  private notes: { t: number; frame: number; what: string; ms: number }[] = [];
  private pics: Pic[] = [];
  private sheets: HTMLCanvasElement[] = [];
  private cell = 0;
  private cw = 0;
  private ch = 0;
  private count = 0;
  private open?: HTMLElement;
  private airs: { t: number; frame: number; air: Record<string, unknown> }[] = [];
  private there = new Map<object, string>();
  constructor(private host: Host) {}
  /** A frame has been drawn, just now (its picture is still there). `t`: ms, `dt`: s, as the frame was told; `what` happened in it. */
  frame(t: number, dt: number, what: { what: string; ms: number }[]) {
    const frame = this.count++;
    this.rows.push({ t, n: [frame, t, dt, ...this.host.row()] });
    for (const w of what) this.notes.push({ t, frame, what: w.what, ms: w.ms });
    const now = new Map<object, () => string>(this.host.things());
    for (const [o, say] of now) if (!this.there.has(o)) this.notes.push({ t, frame, what: `${this.rows.length < 2 ? "there" : "came"}: ${say()}`, ms: 0 }), this.there.set(o, say());
    for (const [o, was] of this.there) if (!now.has(o)) this.notes.push({ t, frame, what: `went: ${was} when it came`, ms: 0 }), this.there.delete(o);
    // (and at once where we have just come to)
    if (!this.airs.length || t - this.airs[this.airs.length - 1].t > 1500 || what.some((w) => w.what === "came to a place")) this.airs.push({ t, frame, air: this.host.air() });
    while (this.airs[0].t < t - KEPT - 1500) this.airs.shift();
    while (this.rows[0].t < t - KEPT) this.rows.shift();
    while (this.notes.length && this.notes[0].t < t - KEPT) this.notes.shift();
    const last = this.pics[this.pics.length - 1];
    if (last && t - last.t < EVERY) return;
    const { width: W, height: H } = this.host.canvas,
      cw = Math.min(WIDE, W),
      ch = Math.round((H * cw) / W);
    // (the window has another shape now: what was kept of the other is let go)
    if (!this.sheets.length || Math.abs(ch / cw - this.ch / this.cw) > 0.02) {
      (this.cw = cw), (this.ch = ch), (this.pics = []), (this.cell = 0);
      this.sheets = Array.from({ length: SHEETS }, () => Object.assign(document.createElement("canvas"), { width: cw * ACROSS, height: ch * DOWN }));
    }
    const n = ACROSS * DOWN,
      [x, y] = this.at(this.cell);
    this.sheets[Math.floor(this.cell / n)].getContext("2d", { alpha: false })!.drawImage(this.host.canvas, x, y, this.cw, this.ch);
    this.pics.push({ cell: this.cell, frame, t });
    this.cell = (this.cell + 1) % (n * SHEETS);
    while (this.pics.length > n * SHEETS - 1 || this.pics[0].t < t - KEPT) this.pics.shift();
  }
  private at(cell: number) {
    const k = cell % (ACROSS * DOWN);
    return [(k % ACROSS) * this.cw, Math.floor(k / ACROSS) * this.ch];
  }
  get on() {
    return !!this.open;
  }
  /** Show what was kept. */
  mark() {
    if (this.open) return;
    if (this.pics.length < 2) return this.host.say("Nothing is kept yet: a moment, please");
    const stopped = this.host.still(true),
      once = this.host.once(),
      { pics, sheets, cw, ch } = this,
      end = pics[pics.length - 1].t,
      n = ACROSS * DOWN,
      view = $("canvas", { width: cw, height: ch, "aria-label": "What was seen. Tap the place that is wrong." }) as HTMLCanvasElement,
      g = view.getContext("2d")!,
      bar = $("input", { type: "range", min: 0, max: pics.length - 1, step: 1, value: pics.length - 1, "aria-label": "The moment" }) as HTMLInputElement,
      when = $("output", {}),
      text = $("input", { type: "text", maxlength: 500, placeholder: "What is wrong? (if you like)", "aria-label": "What is wrong" }) as HTMLInputElement,
      say = $("p", { role: "status" }, "Go to the moment it happens, and tap the place in the picture."),
      cannot = $("p", { class: "cannot", role: "alert", hidden: "" });
    let i = pics.length - 1,
      spot: { pic: number; u: number; v: number } | undefined,
      playing = 0,
      from = 0,
      begun = 0,
      slow = 1,
      sent = false;
    const show = (k: number) => {
        i = Math.max(0, Math.min(pics.length - 1, k));
        const [x, y] = this.at(pics[i].cell);
        g.drawImage(sheets[Math.floor(pics[i].cell / n)], x, y, cw, ch, 0, 0, cw, ch);
        if (spot) {
          // (bright where it was tapped, fainter before and after)
          g.globalAlpha = spot.pic === i ? 1 : 0.35;
          for (const [wide, of] of [[cw / 90, "#14171a"], [cw / 200, "#e8b35e"]] as const) (g.lineWidth = wide), (g.strokeStyle = of), g.beginPath(), g.arc(spot.u * cw, spot.v * ch, cw / 22, 0, 7), g.stroke();
          g.globalAlpha = 1;
        }
        bar.value = String(i);
        when.textContent = i === pics.length - 1 ? "now" : `${((end - pics[i].t) / 1000).toFixed(1)} s before`;
      },
      stop = () => {
        cancelAnimationFrame(playing);
        playing = 0;
        for (const b of [play, slowly]) b.setAttribute("aria-pressed", "false");
      },
      run = (by: number, b: HTMLElement) => {
        const same = playing && slow === by;
        stop();
        if (same) return;
        slow = by;
        b.setAttribute("aria-pressed", "true");
        if (i >= pics.length - 1) i = 0;
        (from = pics[i].t), (begun = performance.now());
        const next = () => {
          const t = from + (performance.now() - begun) * slow;
          let k = i;
          while (k < pics.length - 1 && pics[k + 1].t <= t) k++;
          if (k !== i) show(k);
          if (k >= pics.length - 1) return stop();
          playing = requestAnimationFrame(next);
        };
        show(i);
        playing = requestAnimationFrame(next);
      },
      play: HTMLElement = $("button", { type: "button", "aria-pressed": "false", onclick: () => run(1, play) }, "Play"),
      slowly: HTMLElement = $("button", { type: "button", "aria-pressed": "false", onclick: () => run(0.25, slowly) }, "Slow"),
      close = () => {
        stop();
        this.open?.remove();
        this.open = undefined;
        // (begun anew: what comes after the stop does not follow on what was before it)
        (this.rows = []), (this.notes = []), (this.pics = []), (this.airs = []);
        if (stopped) this.host.still(false);
      },
      send: HTMLButtonElement = $("button", {
        type: "button",
        class: "main",
        onclick: async () => {
          if (sent) return close();
          stop();
          send.disabled = away.disabled = true;
          const ok = await this.send(once, text.value.trim(), spot && { ...spot, frame: pics[spot.pic].frame, before: Math.round(end - pics[spot.pic].t) }, (t) => (say.textContent = t)).catch((e) => ((say.textContent = `Not sent: ${e?.message ?? e?.code ?? e}. Try again.`), false));
          send.disabled = away.disabled = false;
          if (!ok) return;
          sent = true;
          send.textContent = "Back to the walk";
          away.remove();
        },
      }, "Send") as HTMLButtonElement,
      away = $("button", { type: "button", onclick: close }, "Throw away") as HTMLButtonElement;
    // (said before anything is sent, not after: on 2026-12-24 the owner marked two problems on a page that kept no pictures and could wake nobody)
    void this.able().then(({ db, assets, wakes }) => {
      const l = !db ? ["Nothing can be sent from this page. Open it on claude.ai, signed in."] : [assets ? "" : "This page cannot keep pictures: only the numbers are sent. Please say in words what you see.", wakes ? "" : "This page cannot wake us: what you send is kept, but nobody is told. Please tell the lead that it is there."];
      cannot.textContent = l.filter(Boolean).join(" ");
      cannot.hidden = !cannot.textContent;
      if (!db) send.disabled = true;
    });
    view.addEventListener("click", (e) => {
      if (sent) return;
      stop();
      const b = view.getBoundingClientRect(),
        // (the picture lies in the middle of its box, as large as it fits)
        k = Math.min(b.width / cw, b.height / ch),
        u = (e.clientX - b.left - (b.width - cw * k) / 2) / (cw * k),
        v = (e.clientY - b.top - (b.height - ch * k) / 2) / (ch * k);
      if (u < 0 || v < 0 || u > 1 || v > 1) return;
      spot = { pic: i, u: Math.round(u * 1e4) / 1e4, v: Math.round(v * 1e4) / 1e4 };
      show(i);
      say.textContent = "Marked. Tap again to move it. Then Send.";
    });
    bar.addEventListener("input", () => (stop(), show(Number(bar.value))));
    this.open = $("div", { id: "rec", role: "dialog", "aria-modal": "true", "aria-label": "Mark a problem" }, view, $("div", { class: "when" }, bar, when), $("div", { class: "row" }, play, slowly, $("button", { type: "button", "aria-label": "One picture back", onclick: () => (stop(), show(i - 1)) }, "◀"), $("button", { type: "button", "aria-label": "One picture on", onclick: () => (stop(), show(i + 1)) }, "▶"), text), cannot, say, $("div", { class: "row" }, send, away));
    // (the keys of the walk are not meant while this is open)
    for (const k of ["keydown", "keyup"]) this.open.addEventListener(k, (e) => (e.stopPropagation(), (e as KeyboardEvent).key === "Escape" && k === "keydown" && !send.disabled && close()));
    document.body.append(this.open);
    show(i);
    play.focus();
  }
  /** What is sent: the numbers as a document of the page's own store, the sheets of pictures beside it, as pictures. */
  private async send(once: Record<string, unknown>, text: string, spot: Record<string, number> | undefined, say: (t: string) => void) {
    say("Sending…");
    const { db, assets } = await this.able(true);
    if (!db) throw new Error("this page can only send when it is open on claude.ai, signed in");
    const ids: (string | null)[] = [];
    let lost = "";
    for (const [k, s] of this.sheets.entries()) {
      say(`Sending the pictures… ${k + 1} of ${this.sheets.length}`);
      const has = this.pics.some((p) => Math.floor(p.cell / (ACROSS * DOWN)) === k),
        blob = has && assets ? await new Promise<Blob | null>((f) => s.toBlob(f, "image/jpeg", 0.85)) : null;
      ids.push(blob ? await assets.upload(blob, { type: "image/jpeg" }).then((r: Any) => r.id, (e: Any) => ((lost = e?.code ?? "not taken"), null)) : null);
    }
    if (!assets) lost = "no place for pictures";
    const id = `${new Date().toISOString().replace(/[-:]/g, "").slice(0, 15)}-${Math.random().toString(36).slice(2, 6)}`,
      short = (v: number) => (Number.isFinite(v) ? Math.round(v * 1e4) / 1e4 : 0),
      names = ["frame", "t", "dt", ...this.host.names];
    say("Sending the numbers…");
    // (a column each, as text: some 400 frames of 50 numbers; what never changed is told once)
    const told = (l: number[]) => (l.every((v) => v === l[0]) ? l[0] : l),
      columns = JSON.stringify(names.map((_, c) => told(this.rows.map((r) => short(r.n[c]))))),
      record = {
        at: new Date().toISOString(),
        text,
        spot: spot ?? null,
        once,
        names,
        frames: this.rows.length,
        columns,
        notes: JSON.stringify(this.notes.map((q) => [q.frame, q.what, Math.round(q.ms)])),
        airs: JSON.stringify(this.airs.map((a) => [a.frame, a.air])),
        pics: JSON.stringify(this.pics.map((p) => [p.cell, p.frame])),
        sheets: ids,
        sheet: { w: this.cw, h: this.ch, across: ACROSS, down: DOWN },
        lost,
      };
    // (too much for one document? Then the numbers go beside the pictures)
    await db.doc(`records/${id}`).set(record).catch(async (e: Any) => {
      if (!assets) throw e;
      const f = await assets.upload(new Blob([columns], { type: "application/json" }), { type: "application/json" });
      await db.doc(`records/${id}`).set({ ...record, columns: null, columnsIn: f.id });
    });
    say("Kept. Waking us…");
    const rang = await this.ring(db).catch((e) => (console.warn("the bell", e), false));
    await db.doc(`records/${id}`).update({ rang: rang ? new Date().toISOString() : false }).catch(() => {});
    say(`${lost ? `Sent, but without its pictures (${lost}).` : "Sent."} ${rang === "direct" ? "It has reached us." : rang ? "We are woken within a minute." : "The bell did not ring, so nobody is woken: it is kept here. Please tell the lead that it is there."}`);
    return true;
  }
  /** What the page may do here: keep the numbers, keep pictures, wake somebody. Asked when a problem is marked, and once more, if something was missing, when it is sent. */
  private may?: Promise<{ db: Any; assets: Any; wakes: { mcp: Any; bell: Record<string, string> } | undefined }>;
  private async able(again = false) {
    const ask = async () => {
      const [db, assets, mcp] = await Promise.all([use("db"), use("assets"), use("mcp")]),
        s = db && mcp && (await db.doc("settings/bell").get().catch(() => undefined)),
        bell = s?.exists ? s.data() : undefined;
      return { db, assets, wakes: bell?.trigger ? { mcp, bell } : undefined };
    };
    const was = await (this.may ??= ask());
    return again && !(was.db && was.assets && was.wakes) ? await (this.may = ask()) : was;
  }
  /** Wake whoever looks at them, as the board does (tools/vista-board): each has a scheduled task bound to their own conversation. Run at once it is there within a second, but such a run has opened new conversations
   * that knew nothing (2026-12-24): so only where `settings/bell` names the conversation (`session`) it is to land in, without any text, and the answer is looked at. If it lands elsewhere, that is noted there and
   * never tried again. Otherwise the task is set to a time a few seconds on, and rings within a minute. */
  private async ring(db: Any): Promise<"direct" | "bell" | false> {
    const { wakes } = await this.able();
    if (!wakes) return false;
    const { mcp, bell } = wakes,
      call = (tool: string, more: Record<string, unknown>) => mcp.callTool("Claude Code Remote", tool, { trigger_id: bell.trigger, ...more }),
      tail = (v: unknown) => String(v ?? "").split("_").pop();
    if (bell.session && String(bell.direct) !== "false")
      try {
        const got = await call("fire_trigger", {}),
          at = tail(/session_id\\*"\s*:\s*\\*"(\w+)/.exec(JSON.stringify(got?.payload ?? got?.content ?? got ?? ""))?.[1]);
        if (at && at === tail(bell.session)) return "direct";
        await db.doc("settings/bell").update({ direct: false, why: `landed in ${at || "nobody knows where"}` }).catch(() => {});
      } catch (e) {
        console.warn("the bell, at once", e);
      }
    return (await call("update_trigger", { run_once_at: new Date(Date.now() + 5e3).toISOString(), enabled: true })) ? "bell" : false;
  }
  /** For a check: what would be sent, with its pictures, without sending it. */
  taken() {
    return { names: ["frame", "t", "dt", ...this.host.names], rows: this.rows.map((r) => r.n), notes: this.notes, pics: this.pics, sheets: this.sheets, w: this.cw, h: this.ch };
  }
}

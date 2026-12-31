# The picture of what profile.js told: one flame graph of a mean picture, the card's work and the page's own, side by side and to one scale; and a row of bars, the card's work place by place.
#   python3 -I flame.py ROWS.json CPU.json OUT-PREFIX      ROWS: the lines of profile.js as a list; CPU: a tree { name: [ms, { ... }] } of the page's own work (from `walk.mjs ask --profile`), its two trunks `step` and `draw` scaled to what the laptop took
import json, sys
from PIL import Image, ImageDraw, ImageFont
rows, cpu, out = json.load(open(sys.argv[1])), json.load(open(sys.argv[2])), sys.argv[3]
B = "/usr/share/fonts/truetype/dejavu/DejaVuSans"
f = lambda s, b=False: ImageFont.truetype(B + ("-Bold" if b else "") + ".ttf", s)
INK, PAPER, GREY = "#1c1f26", "#ffffff", "#5b6270"
COLOR = {"Shapes": "#3f7fb5", "Shadows": "#6b62a8", "Brush strokes": "#c8762b", "Air and finish": "#3b9a83", "Made ready": "#8a8f9c", "Drawing it": "#3f7fb5", "Walking on": "#c8762b"}
# (the order of `paint` in concept/stage/looks.ts)
STEP = {"0": "wet paint, gathered", "1": "wet paint, laid", "2": "how the hand wanders", "3": "bristle grain", "4": "which way the forms run 1", "5": "which way 2", "6": "which way 3", "7": "which way 4", "8": "strokes, first layer", "9": "strokes, second layer", "10": "bristles in the strokes", "11": "strokes laid down", "12": "steadying against flicker", "13": "to the screen"}
def place(k):
    a, _, b = k.partition("|")
    if a == "scene": return ("Shapes", {"other": "water", "animals and people": "animals, travelers"}.get(b, b))
    if a == "brushes": return ("Brush strokes", "movement (second drawing)") if "motion" in b else ("Brush strokes", STEP.get(b.split()[0], b))
    if a == "finish": return ("Air and finish", "light, air, color" if b.endswith(" 6") else "glow")
    if a == "sharp shadows": return ("Shadows", "near", {"animals and people": "animals, travelers", "other": "water"}.get(b, b))
    if a == "far shadows": return ("Shadows", "far")
    if a == "grass chosen": return ("Made ready", "which grass shows")
    return ("Made ready", "wind map, start")
def grow(t, path, v):
    n = t
    n[0] += v
    for p in path: n = n[1].setdefault(p, [0, {}]); n[0] += v
def small(n, least=0.13):
    """Many small ones of one parent as one."""
    few = [k for k, v in n[1].items() if v[0] < least and not v[1]]
    if len(few) > 1: n[1][f"{len(few)} small ones"] = [sum(n[1].pop(k)[0] for k in few), {}]
    for v in n[1].values(): small(v, least)
    return n
def card(rs):
    t = [0, {}]
    for r in rs:
        s = r["whole"][1] / sum(r["card"].values())
        for k, v in r["card"].items(): grow(t, place(k), v * s / len(rs))
    return t
def shade(c, k):
    r = [int(c[i:i + 2], 16) for i in (1, 3, 5)]
    return tuple(int(x + (255 - x) * k) for x in r)
def draw(d, n, name, x, y, scale, depth, c, H, least=0.0):
    w = n[0] * scale
    if w < 1.5: return
    if name is not None:
        d.rectangle([x, y, x + w - 2, y + H - 2], fill=shade(c, 0.0 if depth == 0 else 0.45 + 0.13 * min(depth - 1, 2)))
        t = f"{name}  {n[0]:.1f}" if n[0] >= 0.095 else name
        for s in (22, 19, 16):
            ft = f(s, depth == 0)
            if d.textlength(t, ft) < w - 12: d.text((x + 7, y + (H - s) / 2 - 3), t, PAPER if depth == 0 else INK, ft); break
        else:
            # (too narrow for its name: that stands upright below it, or above where something is hung below)
            if w >= 22:
                ft = f(19); L = int(d.textlength(t, ft)) + 6; tag = Image.new("RGBA", (L, 26), (255, 255, 255, 0)); ImageDraw.Draw(tag).text((2, 1), t, INK if n[1] == {} else PAPER, ft); tag = tag.rotate(-90, expand=True)
                if n[1] == {}: d._image.paste(tag, (int(x + w / 2 - 14), int(y + H + 4)), tag)
                else: d.text((x + 5, y + (H - 16) / 2 - 3), f"{n[0]:.1f}", PAPER if depth == 0 else INK, f(16, True))
                if depth == 0: d.text((x, y - 26), name, c, f(16, True))
    q = x
    for k, v in sorted(n[1].items(), key=lambda e: -e[1][0]):
        draw(d, v, k, q, y + (H if name is not None else 0), scale, 0 if name is None else depth + 1, COLOR.get(k, "#777777") if name is None else c, H); q += v[0] * scale
W, H = 2400, 54
t = small(card(rows)); small(cpu); top = max(t[0], cpu[0]); scale = (W - 80) / 13.5
im = Image.new("RGB", (W, 1330), PAPER); d = ImageDraw.Draw(im)
d.text((40, 24), "Where the time of one picture goes", INK, f(38, True))
d.text((40, 76), "Mean of twelve places on 29 December, on your laptop, at the size of a 4K wall. In thousandths of a second. Each row splits up the one above it.", GREY, f(22))
d.text((40, 126), f"The graphics card: {t[0]:.1f}", INK, f(28, True)); draw(d, t, None, 40, 184, scale, 0, "#777777", H)
d.text((40, 184 + 4 * H + 226), f"The page's own work, on the processor, at the same time: {cpu[0]:.1f}", INK, f(28, True)); y = 184 + 4 * H + 272; draw(d, cpu, None, 40, y, scale, 0, "#777777", H)
yy = 1330 - 58
for ms in range(0, 14, 2): x = 40 + ms * scale; d.line([x, yy - 12, x, yy], fill=GREY, width=2); d.text((x - 6, yy + 6), f"{ms}", GREY, f(20))
d.line([40, yy, W - 40, yy], fill=GREY, width=2)
im.save(out + "-flame.png")
P = sorted(rows, key=lambda r: -r["whole"][1]); RH = 58; im = Image.new("RGB", (W, 190 + RH * len(P) + 60), PAPER); d = ImageDraw.Draw(im)
d.text((40, 24), "The graphics card, place by place", INK, f(38, True)); X = 430; sc = (W - X - 120) / 16; q = X
for k in ["Shapes", "Shadows", "Brush strokes", "Air and finish", "Made ready"]: d.rectangle([q, 92, q + 26, 118], fill=COLOR[k]); d.text((q + 36, 90), k, INK, f(22)); q += 70 + d.textlength(k, f(22))
for i, r in enumerate(P):
    y = 140 + i * RH; c = card([r]); d.text((40, y + 12), f'{r["name"]}, {r["km"]} km', INK, f(22)); x = X
    for k in ["Shapes", "Shadows", "Brush strokes", "Air and finish", "Made ready"]:
        w = c[1].get(k, [0])[0] * sc; d.rectangle([x, y, x + w - 2, y + RH - 12], fill=COLOR[k]); v = c[1].get(k, [0])[0]
        if w > 50: d.text((x + 8, y + 11), f"{v:.1f}", PAPER, f(20, True))
        x += w
    d.text((x + 10, y + 11), f"{c[0]:.1f}", INK, f(22, True))
im.save(out + "-places.png"); print(json.dumps({k: round(v[0], 2) for k, v in t[1].items()}), round(t[0], 2))

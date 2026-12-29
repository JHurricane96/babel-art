# The animals' day as a short film on a map: herds as dots, hunters among them, water, the road, and where we are at that hour; and what we get to see. From what `check.ts --dump=FILE` writes.
#   python3 tools/strata-lab/painted/wild/map.py DUMP.json OUT.mp4 [--seconds=60] [--at=HOUR: one picture, OUT.png]        (needs Pillow, numpy and ffmpeg; about a minute)
import json, math, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont

args = [a for a in sys.argv[1:] if not a.startswith("--")]
opt = dict(a[2:].split("=") for a in sys.argv[1:] if a.startswith("--"))
D = json.load(open(args[0]))
W, H, FPS, SECONDS = 1600, 900, 24, float(opt.get("seconds", 60))
CELL, w, h = 40, D["w"], D["h"]
F = "/usr/share/fonts/opentype/inter/Inter-%s.otf"
font = lambda size, bold=False: ImageFont.truetype(F % ("SemiBold" if bold else "Regular"), size)
S, M, L = font(17), font(21, True), font(40, True)
# -- the land: by its kind, its light from the north-west
arr = lambda k, t=float: np.array(D[k], t).reshape(h, w)
high, kind, off, wood, biome = arr("high"), arr("is", int), arr("off"), arr("wood"), arr("biome", int)
TONE = {"Sand dunes": (222, 190, 138), "Oasis": (150, 170, 104), "Red rock towers": (201, 128, 92), "Mirror flats": (222, 220, 214), "Golden plains": (205, 180, 104), "Jungle towers": (104, 146, 92), "Rice terraces": (142, 172, 104), "Fire land": (112, 100, 100), "Blue ice": (208, 224, 234), "Poppy hills": (190, 150, 110), "Lavender hills": (168, 154, 182), "Mustard hills": (204, 188, 96), "Green hills": (146, 176, 108), "Giant forest": (92, 124, 92), "Red maple lakes": (186, 120, 88), "High peaks": (190, 194, 200), "High meadows": (156, 176, 126), "Sea cliffs": (156, 178, 122), "Tidal sand": (216, 202, 170), "Fjord": (128, 152, 126), "Great canyon": (208, 146, 106), "Canyon gardens": (140, 164, 104), "Misty moor": (150, 140, 118), "Flooded forest": (98, 130, 102), "Water meadows": (128, 162, 116), "Floating islands": (158, 184, 132), "Cloud valley": (222, 226, 230), "Cavern woods": (112, 142, 100), "Glowing caves": (92, 96, 120)}
tone = np.array([TONE.get(n, (172, 170, 136)) for n in D["names"]] + [(236, 233, 226)] * (256 - len(D["names"])), float)
gy, gx = np.gradient(high)
light = (1 - 0.2 * np.tanh((gx - gy) / 16))[..., None]
img = (0.55 * tone[biome] + 0.45 * np.array([232, 226, 210])) * light * (1 - 0.016 * wood[..., None])
img[(kind == 2) | (kind == 4)] = (112, 160, 188)
img[off > 3000] = (239, 236, 229)
land = Image.fromarray(np.clip(img[::-1], 0, 255).astype(np.uint8))
road = np.array(D["road"], float)  # x, z, hour
T0, T1 = road[0, 2], road[-1, 2]
SPAN = 7200.0  # metres across
K = W / SPAN
BIG = land.resize((int(w * CELL * K / 2), int(h * CELL * K / 2)), Image.BICUBIC)
names = {"deer": "deer", "stag": "deer", "hind": "deer", "bear-white": "white bears", "bear": "bears", "wolf": "wolves", "moose": "moose", "lynx": "lynx", "peacock": "peacocks", "salmon": "salmon", "fox": "foxes", "hare": "hares", "horse": "horses", "sheep": "sheep", "bison": "bison", "ibex": "ibex", "boar": "wild boar", "caribou": "caribou", "cow": "cattle", "buffalo": "buffalo", "oryx": "oryx", "wildebeest": "wildebeest", "muskox": "musk oxen", "flamingo": "flamingos", "puma": "pumas", "lion": "lions", "tiger": "tigers"}
many = lambda k: names.get(k, k.replace("-", " ") + ("s" if not k.endswith("s") else ""))
SAME = {"stag": "deer", "hind": "deer", "horse-bay": "horse", "horse-dun": "horse", "horse-grey": "horse", "horse-black": "horse", "cow-pied": "cow", "goat-tawny": "goat", "seal-pale": "seal", "lioness": "lion", "peahen": "peacock"}
SAY = {"hunt": "hunt", "ring": "a ring against", "rivals": "rivals", "howl": "howl", "in file": "in file", "crossing": "cross the water", "waterhole": "at the water", "bathing": "bathe", "at the kill": "at their catch", "gallop": "gallop", "dance": "dance", "dance in the rain": "dance in the rain", "in step": "march in step", "from the air": "strike from the air"}
def told(p):
    who = []
    for k, _ in p["cast"]:
        k = many(SAME.get(k, k))
        if k not in who: who.append(k)
    if p["scene"] == "hunt" and len(who) > 1: return f"{who[0]} hunt {who[1]}: {p['ends']}"
    if p["scene"] == "ring" and len(who) > 1: return f"{who[1]} close a ring against {who[0]}: {p['ends']}"
    if p["scene"] == "rivals": return f"{who[0]}, rivals: {p['ends']}"
    return f"{who[0]}: {SAY.get(p['scene'], p['scene'])}" + (f", {p['ends']}" if p["ends"] not in ("done", "fed") else "")
tracks = []
for g in D["groups"]:
    t = np.array([[q[0], q[1], q[2]] for q in g["track"]], float)
    tracks.append((g, t, [q[3] for q in g["track"]], sum(n for _, n in g["of"])))
# (a little smoother than we go, so that the map does not shake)
def where(hour): return np.array([np.interp(hour, road[:, 2], road[:, 0]), np.interp(hour, road[:, 2], road[:, 1])])
def eye(hour): return np.mean([where(np.clip(hour + d, T0, T1)) for d in np.linspace(-0.45, 0.55, 11)], axis=0)
INK, HERD, HUNTER, WE, PALE = (44, 42, 40), (58, 66, 84), (196, 44, 32), (250, 250, 246), (250, 247, 240)
plan = [dict(p, hour=float(np.interp(p["s"], np.arange(len(road)) * 50, road[:, 2]))) for p in D["planned"]]
cum = np.arange(len(road)) * 50 / 1000
def picture(hour):
    c = eye(hour)
    px = lambda x, z: (W / 2 + (x - c[0]) * K, H / 2 - (z - c[1]) * K)
    x0, y0 = (c[0] - D["x0"]) / (w * CELL) * BIG.width - W / 4, (1 - (c[1] - D["z0"]) / (h * CELL)) * BIG.height - H / 4
    im = BIG.crop((int(x0), int(y0), int(x0) + W // 2, int(y0) + H // 2)).resize((W, H), Image.BILINEAR) if 0 <= x0 and 0 <= y0 and x0 + W / 2 < BIG.width and y0 + H / 2 < BIG.height else None
    if im is None:
        im = Image.new("RGB", (W // 2, H // 2), (239, 236, 229)); im.paste(BIG, (-int(x0), -int(y0))); im = im.resize((W, H), Image.BILINEAR)
    d = ImageDraw.Draw(im, "RGBA")
    pts = [px(x, z) for x, z, _ in road[::2]]
    d.line(pts, fill=(250, 246, 236, 235), width=7, joint="curve"); d.line(pts, fill=(128, 98, 70, 255), width=3, joint="curve")
    for q in D["weather"]:
        if q["is"] == "rain" and q["from"] - 0.1 < hour < q["to"] + 0.1:
            r = [px(*road[min(len(road) - 1, max(0, int(s / 50)))][:2]) for s in np.linspace(q["s"][0], q["s"][1], 9)]
            for x, y in r: d.ellipse((x - 150, y - 150, x + 150, y + 150), fill=(92, 112, 140, 20))
    for g, t, doing, n in tracks:
        x, z = np.interp(hour, t[:, 0], t[:, 1]), np.interp(hour, t[:, 0], t[:, 2])
        X, Y = px(x, z)
        if not (-40 < X < W + 40 and -40 < Y < H + 40): continue
        i = max(0, int(np.searchsorted(t[:, 0], hour)) - 1); what = doing[i]
        r = 3.2 + 1.35 * math.sqrt(min(n, 30)); col = HUNTER if g["hunts"] else HERD
        tail = [px(np.interp(hour - k * 0.03, t[:, 0], t[:, 1]), np.interp(hour - k * 0.03, t[:, 0], t[:, 2])) for k in range(8)]
        d.line(tail, fill=col + (110,), width=3)
        d.ellipse((X - r - 1.5, Y - r - 1.5, X + r + 1.5, Y + r + 1.5), fill=PALE + (235,)); d.ellipse((X - r, Y - r, X + r, Y + r), fill=col + (255,))
        if what in ("hunt", "flee", "fight"): d.ellipse((X - r - 7, Y - r - 7, X + r + 7, Y + r + 7), outline=col + (230,), width=3)
        if math.hypot(X - W / 2, Y - H / 2) < 330: d.text((X + r + 5, Y - 11), many(g["kind"]), font=S, fill=INK + (225,), stroke_width=3, stroke_fill=PALE + (200,))
    # what we get to see: a ring where it is, a line from us; and in words, below
    now = where(hour); nx, ny = px(*now)
    seen = [p for p in plan if p["hour"] - 0.13 < hour < p["hour"] + 0.03]
    for p in seen:
        X, Y = px(p["x"], p["z"]); r = {"small": 11, "middle": 17, "great": 26}[p["size"]]
        d.line((nx, ny, X, Y), fill=(255, 255, 255, 200), width=3); d.ellipse((X - r, Y - r, X + r, Y + r), outline=(255, 255, 255, 255), width=5); d.ellipse((X - r, Y - r, X + r, Y + r), outline=(214, 142, 20, 255), width=3)
    d.ellipse((nx - 12, ny - 12, nx + 12, ny + 12), fill=(20, 20, 20, 255)); d.ellipse((nx - 8, ny - 8, nx + 8, ny + 8), fill=WE + (255,))
    # words
    km = np.interp(hour, road[:, 2], cum); c0 = (int((now[1] - D["z0"]) / CELL)) * w + int((now[0] - D["x0"]) / CELL)
    d.rounded_rectangle((28, 26, 470, 132), 14, fill=PALE + (232,)); d.text((48, 36), f"{int(hour)}:{int(hour % 1 * 60):02d}", font=L, fill=INK); d.text((48, 92), f"{D['names'][D['biome'][c0]]}, km {km:.1f}", font=M, fill=INK)
    last = [p for p in plan if p["hour"] - 0.13 < hour][-5:][::-1]
    d.rounded_rectangle((28, H - 226, 620, H - 28), 14, fill=PALE + (232,)); d.text((48, H - 214), "Seen from the road", font=M, fill=INK)
    for i, p in enumerate(last):
        d.text((48, H - 180 + 29 * i), ("●  " if p in seen else "    ") + told(p), font=S if p["size"] == "small" else font(17, True), fill=INK if p in seen else (118, 112, 104))
    d.rounded_rectangle((W - 300, 26, W - 28, 150), 14, fill=PALE + (232,))
    for i, (col, name) in enumerate([(HERD, "a herd (larger: more)"), (HUNTER, "hunters"), ((214, 142, 20), "a scene we pass"), ((20, 20, 20), "we are here")]):
        y = 48 + 26 * i; d.ellipse((W - 280, y - 7, W - 266, y + 7), fill=col + (255,)) if i != 2 else d.ellipse((W - 281, y - 8, W - 265, y + 8), outline=col + (255,), width=3); d.text((W - 254, y - 11), name, font=S, fill=INK)
    # the day so far
    a, b = 660, W - 40; y = H - 44
    d.rounded_rectangle((a - 24, H - 84, W - 28, H - 28), 14, fill=PALE + (232,)); d.line((a, y, b, y), fill=(168, 160, 148), width=4)
    X = lambda q: a + (b - a) * (q - T0) / (T1 - T0)
    for p in plan: q = {"small": 6, "middle": 12, "great": 20}[p["size"]]; d.line((X(p["hour"]), y - q, X(p["hour"]), y), fill=(214, 142, 20) if p["hour"] <= hour else (190, 180, 164), width=2 if p["size"] == "small" else 3)
    d.ellipse((X(hour) - 7, y - 7, X(hour) + 7, y + 7), fill=(20, 20, 20))
    return im
if "at" in opt: picture(float(opt["at"])).save(args[1]); sys.exit()
out = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-crf", "21", "-preset", "medium", "-pix_fmt", "yuv420p", "-movflags", "+faststart", args[1]], stdin=subprocess.PIPE)
n = int(SECONDS * FPS)
for i in range(n): out.stdin.write(picture(T0 + (T1 - T0) * i / (n - 1)).tobytes())
out.stdin.close(); out.wait()

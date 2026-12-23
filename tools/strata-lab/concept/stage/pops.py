# Does a PART of a film change all at once, between two frames? (jumps.py looks at the whole picture and misses it: a cloud that starts over in one corner.)
#   python3 pops.py FILM.mp4 [SHEET.png] [--cells=24x14] [--over=2.2]
# Each frame is compared with the one before, small, in cells; a cell's change is held against its own in the frames round it. What stands out twice or more, over a whole patch, is a pop. Things that fly past are listed too: look at the sheet.
import subprocess, sys
import numpy as np
a = sys.argv[1:]; film = a[0]; sheet = next((x for x in a[1:] if not x.startswith("--")), None); opt = lambda k, d: next((x.split("=")[1] for x in a if x.startswith(f"--{k}=")), d)
CX, CY = map(int, opt("cells", "24x14").split("x")); over = float(opt("over", 2.2)); W, H = CX * 12, CY * 12
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", film, "-vf", f"scale={W}:{H}:flags=area", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True).stdout
v = np.frombuffer(raw, np.uint8).reshape(-1, H, W, 3).astype(np.float32)
fps = eval(subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v", "-show_entries", "stream=r_frame_rate", "-of", "csv=p=0", film], capture_output=True, text=True).stdout.strip())
d = np.abs(v[1:] - v[:-1]).mean(3).reshape(len(v) - 1, CY, 12, CX, 12).mean((2, 4))  # frame, row, column
n = len(d); base = np.zeros_like(d)
for i in range(n):  # the most that is usual there: the third largest of the 5 frames before and after
    j = [k for k in range(max(0, i - 5), min(n, i + 6)) if k != i]; base[i] = np.sort(d[j], 0)[-3]
s = d / (base + 0.35); hot = (s > over) & (d > 0.9); found = []
for i in range(n):
    c = int(hot[i].sum())
    if c >= 2: ys, xs = np.nonzero(hot[i]); found.append((c * float(s[i][hot[i]].mean()), i + 1, c, xs.min(), xs.max(), ys.min(), ys.max(), float(d[i][hot[i]].mean())))
found.sort(reverse=True)
print(f"{len(v)} frames; frames in which a patch changes all at once: {len(found)}")
for f in found[:14]: print(f"  {f[1]:4d} ({f[1] / fps:6.2f} s): {f[2]} cells, across {100 * f[3] // CX}-{100 * (f[4] + 1) // CX}%, down {100 * f[5] // CY}-{100 * (f[6] + 1) // CY}%, by {f[7]:.1f} of 255")
if sheet and found:
    k = sorted(f[1] for f in found[:6]); sel = "+".join(f"eq(n\\,{i - 1})+eq(n\\,{i})" for i in k)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", film, "-vf", f"select='{sel}',scale=960:-1,tile=2x{len(k)}", "-frames:v", "1", "-vsync", "0", sheet])

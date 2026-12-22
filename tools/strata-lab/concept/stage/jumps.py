"""Does a film jump? jumps.py FILM.mp4 [SHEET.png]: how much each frame differs from the last, and those that stand out from
their neighbours (lightning and cuts will; joins between jobs, at thirds of the film, must not). SHEET: nine moments of it."""
import subprocess, sys
import numpy as np
film, W, H = sys.argv[1], 480, 270
raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", film, "-vf", f"scale={W}:{H}", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True, check=True).stdout
a = np.frombuffer(raw, np.uint8).reshape(-1, H, W, 3).astype(float)
d = abs(np.diff(a, axis=0)).mean((1, 2, 3))
near = np.array([np.median(d[max(0, i - 6): i + 7]) for i in range(len(d))])
print(f"{len(a)} frames; change a frame {np.median(d):.2f} (median), {d.max():.2f} (most), of 255")
print("frames that stand out:", ", ".join(f"{i + 1} ({d[i]:.1f} among {near[i]:.1f})" for i in range(len(d)) if d[i] > 1.35 * near[i] + 0.15) or "none")
if len(sys.argv) > 2:
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", film, "-vf", f"select='not(mod(n,{max(1, len(a) // 9)}))',scale=640:-1,tile=3x3", "-frames:v", "1", sys.argv[2]], check=True)

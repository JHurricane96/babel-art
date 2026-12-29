"""Does a film jump? jumps.py FILM.mp4 [SHEET.png]: how much each frame differs from the last, and those that stand out from
their neighbours (lightning and cuts will; joins between jobs, at thirds of the film, must not). SHEET: nine moments of it."""
import subprocess, sys
import numpy as np
film, W, H = sys.argv[1], 480, 270
# Frame by frame, never the whole film at once: 104 s as numbers are 10 GB.
ff = subprocess.Popen(["ffmpeg", "-loglevel", "error", "-i", film, "-vf", f"scale={W}:{H}", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE, bufsize=1 << 22)
d, last, size = [], None, W * H * 3
while len(raw := ff.stdout.read(size)) == size:
    now = np.frombuffer(raw, np.uint8).astype(np.int16)
    if last is not None:
        d.append(abs(now - last).mean())
    last = now
if ff.wait() or not d:
    sys.exit(f"{film} could not be read")
d, count = np.array(d), len(d) + 1
near = np.array([np.median(d[max(0, i - 6): i + 7]) for i in range(len(d))])
print(f"{count} frames; change a frame {np.median(d):.2f} (median), {d.max():.2f} (most), of 255")
print("frames that stand out:", ", ".join(f"{i + 1} ({d[i]:.1f} among {near[i]:.1f})" for i in range(len(d)) if d[i] > 1.35 * near[i] + 0.15) or "none")
if len(sys.argv) > 2:
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", film, "-vf", f"select='not(mod(n,{max(1, count // 9)}))',scale=640:-1,tile=3x3", "-frames:v", "1", sys.argv[2]], check=True)

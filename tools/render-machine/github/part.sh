#!/usr/bin/env bash
# One stretch of a film, on one of GitHub's machines (.github/workflows/film.yml): part.sh PART. What to film stands in job.json,
# which film.sh writes. It runs in the folder of the code that is filmed, and leaves out/part-PART.mp4 beside itself.
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd) PART=$1 T0=$SECONDS
want() { python3 -c 'import json,sys; v = json.load(open(sys.argv[1])).get(sys.argv[2], ""); print("\n".join(v) if isinstance(v, list) else v)' "$HERE/job.json" "$1"; }
PARTS=$(want parts) FRAMES=$(want frames) FPS=$(want fps)
A=$((PART * FRAMES / PARTS)) B=$(((PART + 1) * FRAMES / PARTS))
echo "== $(nproc) processors,$(grep -m1 'model name' /proc/cpuinfo | cut -d: -f2); frames $A to $B"
(sudo apt-get update -q && sudo apt-get install -yq ffmpeg libegl-mesa0 libegl1 libgl1-mesa-dri) >/dev/null &
npm ci --no-audit --no-fund >/dev/null &
(npm install -g playwright@1.63.0 && playwright install chromium) >/dev/null &
for j in $(jobs -p); do wait "$j"; done
echo "== installed after $((SECONDS - T0)) s"
mkdir -p "$HERE/out"
from=$(python3 -c "print($A / $FPS)") secs=$(python3 -c "print(($B - $A) / $FPS)")
mapfile -t RUN < <(want run)
RUN=("${RUN[@]//\{from\}/$from}") RUN=("${RUN[@]//\{secs\}/$secs}") RUN=("${RUN[@]//\{out\}/$HERE/out/part-$PART.mp4}")
NODE_PATH=$(npm root -g) VISTA_GL=egl node "${RUN[@]}"
echo "== filmed after $((SECONDS - T0)) s"

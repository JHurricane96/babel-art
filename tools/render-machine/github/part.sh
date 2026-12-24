#!/usr/bin/env bash
# One stretch of a film, on one of GitHub's machines (.github/workflows/film.yml): part.sh PART. What to film stands in job.json,
# which film.sh writes. It runs in the folder of the code that is filmed, and leaves out/part-PART.mp4 beside itself.
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd) PART=$1 T0=$SECONDS
want() { python3 -c 'import json,sys; v = json.load(open(sys.argv[1])).get(sys.argv[2], ""); print("\n".join(v) if isinstance(v, list) else v)' "$HERE/job.json" "$1"; }
PARTS=$(want parts) FRAMES=$(want frames) FPS=$(want fps)
A=$((PART * FRAMES / PARTS)) B=$(((PART + 1) * FRAMES / PARTS))
echo "== $(nproc) processors,$(grep -m1 'model name' /proc/cpuinfo | cut -d: -f2); frames $A to $B"
# SECONDS COMMAND...: a download that hangs is given up and tried again (one machine in twenty stood still so, 2026-12-24)
again() {
  local i
  for i in 1 2 3; do
    timeout -k 5 "$1" "${@:2}" && return
    echo "== after $((SECONDS - T0)) s, again (it hung or failed): ${*:2}" | cut -c1-200
  done
  return 1
}
# (sudo's own processes can only be stopped from within)
get_apt() { again 120 sudo timeout -k 5 100 bash -c 'dpkg --configure -a; apt-get update -q && apt-get install -yq ffmpeg libegl-mesa0 libegl1 libgl1-mesa-dri >/dev/null' >&2; }
get_browser() { again 60 npm install -g playwright@1.63.0 >&2 && again 90 playwright install chromium >&2; }
get_apt 2>&1 | grep -E "^==|^E:" &
again 90 npm ci --no-audit --no-fund 2>&1 | grep -E "^==|ERR" &
get_browser 2>&1 | grep -E "^==|rror" &
wait
command -v ffmpeg playwright >/dev/null && [ -d node_modules ] && [ -f /usr/share/glvnd/egl_vendor.d/50_mesa.json ] || { echo "== could not install"; exit 1; }
echo "== installed after $((SECONDS - T0)) s"
mkdir -p "$HERE/out"
from=$(python3 -c "print($A / $FPS)") secs=$(python3 -c "print(($B - $A) / $FPS)")
mapfile -t RUN < <(want run)
RUN=("${RUN[@]//\{from\}/$from}") RUN=("${RUN[@]//\{secs\}/$secs}") RUN=("${RUN[@]//\{out\}/$HERE/out/part-$PART.mp4}")
export VISTA_GL=egl NODE_PATH
NODE_PATH=$(npm root -g)
# (the slowest so far took five and a half minutes)
timeout -k 5 "$(want limit)" node "${RUN[@]}" || { echo "== after $((SECONDS - T0)) s, filming once more"; node "${RUN[@]}"; }
echo "== filmed after $((SECONDS - T0)) s"

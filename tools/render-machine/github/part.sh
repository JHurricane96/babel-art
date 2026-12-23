#!/usr/bin/env bash
# One stretch of a film, on one of GitHub's machines (.github/workflows/film.yml): part.sh PART. What to film stands in job.json.
# The machines and what they hand over are open to anyone (the repository is public), so the film goes out locked:
# films.pem locks it, and only who has the key can open it.
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd) PART=$1
want() { python3 -c 'import json,sys; print(json.load(open(sys.argv[1])).get(sys.argv[2], sys.argv[3]))' "$HERE/job.json" "$1" "${2:-}"; }
PARTS=$(want parts 20) FRAMES=$(want frames) FPS=$(want fps 30)
[ "$PART" -lt "$PARTS" ] || { echo "nothing for this one"; exit 0; }
A=$((PART * FRAMES / PARTS)) B=$(((PART + 1) * FRAMES / PARTS))
say() { echo "== $(date -u +%T) $*"; }
say "$(nproc) processors, $(grep -m1 'model name' /proc/cpuinfo | cut -d: -f2), $(free -g | awk 'NR==2{print $2}') GB; frames $A to $B"
t=$SECONDS
sudo apt-get update -q >/dev/null
sudo apt-get install -yq ffmpeg libegl-mesa0 libegl1 libgl1-mesa-dri >/dev/null &
(cd films && npm ci --no-audit --no-fund >/dev/null) &
(npm install -g playwright@1.63.0 >/dev/null && playwright install chromium >/dev/null) &
for j in $(jobs -p); do wait "$j"; done
say "installed in $((SECONDS - t)) s"
sudo sysctl -q kernel.apparmor_restrict_unprivileged_userns=0 || true
cd films
mkdir -p "$HERE/out"
SCENE=$(want scene)
export NODE_PATH VISTA_GL=egl
NODE_PATH=$(npm root -g)
FROM=$(python3 -c "print($A/$FPS)") SECS=$(python3 -c "print(($B-$A)/$FPS)")
mapfile -t MORE < <(python3 -c 'import json,sys; print("\n".join(json.load(open(sys.argv[1])).get("more", [])))' "$HERE/job.json")
node tools/strata-lab/concept/stage/film.mjs "tools/strata-lab/concept/stage/scenes/$SCENE.ts" "$HERE/out/part.mp4" --look=paint --w="$(want w 1920)" --h="$(want h 1080)" --fps="$FPS" --from="$FROM" --secs="$SECS" --jobs=1 --lead="$(want lead 0.4)" ${MORE[0]:+"${MORE[@]}"}
say "filmed"
openssl cms -encrypt -binary -stream -aes256 -outform DER -in "$HERE/out/part.mp4" -out "$HERE/out/part-$PART.cms" "$HERE/films.pem"
rm "$HERE/out/part.mp4"
ls -la "$HERE/out"

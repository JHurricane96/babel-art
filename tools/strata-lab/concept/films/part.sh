#!/usr/bin/env bash
# One stretch of one film, on one of GitHub's machines: part.sh FILM PART (of 20). What to film stands in job.json.
# The repository is public and so is what its machines hand over, so it goes out locked: films.pem locks it, and only who has the key can open it.
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd) ROOT=$(cd "$HERE/../../../.." && pwd) PART=$2 PARTS=20 FPS=30
read -r SCENE VIEW FRAMES LEAD < <(python3 -c 'import json,sys; j = json.load(open(sys.argv[1])); f = j["films"][int(sys.argv[2])]; print(f["scene"], f.get("view", "-"), f["frames"], j.get("lead", 0.8))' "$HERE/job.json" "$1")
A=$((PART * FRAMES / PARTS)) B=$(((PART + 1) * FRAMES / PARTS)) t=$SECONDS
echo "== $(date -u +%T) $SCENE $VIEW, frames $A to $B, $(nproc) processors"
sudo apt-get update -q >/dev/null
sudo apt-get install -yq ffmpeg libegl-mesa0 libegl1 libgl1-mesa-dri >/dev/null &
(cd "$ROOT" && npm ci --no-audit --no-fund >/dev/null) &
(npm install -g playwright@1.63.0 >/dev/null && playwright install chromium >/dev/null) &
for j in $(jobs -p); do wait "$j"; done
echo "== installed in $((SECONDS - t)) s"
sudo sysctl -q kernel.apparmor_restrict_unprivileged_userns=0 || true
cd "$ROOT" && mkdir -p "$HERE/out"
export NODE_PATH VISTA_GL=egl
NODE_PATH=$(npm root -g)
MORE=(); [ "$VIEW" = - ] || MORE+=("--view=$VIEW")
node tools/strata-lab/concept/stage/film.mjs "tools/strata-lab/concept/stage/scenes/$SCENE.ts" "$HERE/out/part.mp4" --look=paint --w=1920 --h=1080 --fps=$FPS --from="$(python3 -c "print($A/$FPS)")" --secs="$(python3 -c "print(($B-$A)/$FPS)")" --jobs=1 --lead="$LEAD" --crf=6 "${MORE[@]}"
openssl cms -encrypt -binary -stream -aes256 -outform DER -in "$HERE/out/part.mp4" -out "$HERE/out/part.cms" "$HERE/films.pem"
rm "$HERE/out/part.mp4"
echo "== $(date -u +%T) done in $((SECONDS - t)) s"

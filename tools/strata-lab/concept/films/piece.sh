#!/usr/bin/env bash
# Draw one piece here that a machine never delivered (some stand still while they install): piece.sh FILM PART, into ~/pieces. Needs Mesa (tools/render-machine/warm.mjs installs it); as long as there: 4 to 8 minutes.
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd) FPS=30; mkdir -p ~/pieces
read -r SCENE VIEW FRAMES LEAD < <(python3 -c 'import json,sys; j = json.load(open(sys.argv[1])); f = j["films"][int(sys.argv[2])]; print(f["scene"], f.get("view", "-"), f["frames"], j.get("lead", 0.8))' "$HERE/job.json" "$1")
A=$(($2 * FRAMES / 20)) B=$((($2 + 1) * FRAMES / 20)); MORE=(); [ "$VIEW" = - ] || MORE+=("--view=$VIEW")
VISTA_GL=egl node "$HERE/../stage/film.mjs" "$HERE/../stage/scenes/$SCENE.ts" ~/pieces/new-$1-$2.mp4 --look=paint --w=1920 --h=1080 --fps=$FPS --from="$(python3 -c "print($A/$FPS)")" --secs="$(python3 -c "print(($B-$A)/$FPS)")" --jobs=1 --lead="$LEAD" --crf=6 --cpu-video "${MORE[@]}"
mv ~/pieces/new-$1-$2.mp4 ~/pieces/$1-$2.mp4

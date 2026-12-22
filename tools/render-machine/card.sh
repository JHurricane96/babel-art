#!/usr/bin/env bash
# Work with the drawing machine from a Claude session (README.md):
#
#   card.sh state | ls | off                      is it on; what is in the bucket; turn it off (its card is then gone)
#   card.sh on                                    ask until it has a card (minutes to hours: run it in the background)
#   card.sh do NAME SAVE_AS SCRIPT ARGS...        push a job on this branch, wait, print its log, fetch what it made
#       e.g. card.sh do c03-hunt /path/hunt.mp4 tools/strata-lab/concept/stage/film.mjs SCENE.ts out/x.mp4 --look=paint
#       (SAVE_AS "-": fetch nothing.) NAME is new every time, and starts with c for the concept session's.
#   card.sh get NAME/FILE SAVE_AS                 fetch a file
#
# Where the machine is stands in ~/.strata, which is not in this repo (it is public): "PROJECT ZONE BUCKET" on one line.
set -euo pipefail
read -r P Z B < ~/.strata || { echo 'write "PROJECT ZONE BUCKET" to ~/.strata first (the owner or the lead session knows them)' >&2; exit 1; }
D=$(cd "$(dirname "$0")" && pwd) I=https://compute.googleapis.com/compute/v1/projects/$P/zones/$Z/instances/strata-render O=https://storage.googleapis.com/storage/v1/b/$B/o
quote() { python3 -c 'import sys,urllib.parse as u; print(u.quote(sys.argv[1],safe=""))' "$1"; }
ls_() { curl -sS "$O?fields=items(name,size,updated)" | python3 -c 'import json,sys
for i in json.load(sys.stdin).get("items",[]): print(i["updated"][5:16].replace("T"," "), i["size"].rjust(10), i["name"])'; }
get() { curl -sSf "$O/$(quote "$1")?alt=media" -o "$2"; }
case ${1:-} in
  state) curl -sS "$I?fields=status,lastStartTimestamp" ;;
  ls) ls_ ;;
  on) node "$D/start.mjs" "$P" "$Z" --minutes=115 ;;
  off) curl -sS -X POST -d '' "$I/stop" >/dev/null; echo "turning off" ;;
  get) get "$2" "$3" ;;
  do)
    N=$2 TO=$3; shift 3; cd "$D/../.."
    curl -sS "$I?fields=status" | grep -q RUNNING || echo "the machine is not on: card.sh on (the job waits for it)" >&2
    mkdir -p tools/render-machine/jobs; rm -f tools/render-machine/jobs/*.json # (what was asked before is done)
    python3 -c 'import json,sys; json.dump({"run":sys.argv[2:],"minutes":20,"env":{"VISTA_GL":"egl"}}, open(f"tools/render-machine/jobs/{sys.argv[1]}.json","w"))' "$N" "$@"
    git add -A tools; git commit -q -m "${MSG:-Drawing machine: $N}"; git push -q origin HEAD
    for _ in $(seq 1 200); do ls_ > /tmp/strata-ls; grep -q " $N/done.json" /tmp/strata-ls && break; sleep 5; done
    get "$N/log.txt" /tmp/strata-log && tail -8 /tmp/strata-log | cut -c1-600
    [ "$TO" = - ] || get "$(grep -o " $N/[^ ]*" /tmp/strata-ls | grep -v 'log.txt\|done.json' | head -1 | tr -d ' ')" "$TO" ;;
  *) sed -n '2,13p' "$0" ;;
esac

#!/usr/bin/env bash
# A film, drawn without a graphics card by up to 20 of GitHub's machines side by side (../README.md). From a session:
#
#   film.sh OUT.mp4 --secs=20 SCENE[:VIEW] [film.mjs's own options]        a scene of the concept stage, painted, 1920x1080, 30 a second
#   film.sh OUT.mp4 --secs=20 -- SCRIPT ARGS...                            anything that films a stretch by itself: {from} and {secs} stand
#                                                                          for where it begins and how long it is, {out} for the file:
#       film.sh OUT.mp4 --secs=12 -- tools/strata-lab/painted/walk.mjs film --at=28.3 --w=1920 --h=1080 --skip={from} --s={secs} --crf=6 --out={out}
#   Before the scene or the --:  --parts=20   --fps=30   --commit=SHA (film that code; otherwise this branch as it is committed)
#
# It commits and pushes job.json on this branch, waits, joins the stretches and tidies up. They lie in a draft release meanwhile,
# which only who may write to the repository can see.
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd) R=repos/jhurricane96/babel-art T0=$SECONDS
[ $# -ge 2 ] || { sed -n '2,13p' "$0"; exit 1; }
OUT=$(realpath -m "$1") SECS='' PARTS=20 FPS=30 COMMIT=''
shift
while [ $# -gt 0 ]; do
  case $1 in
    --secs=*) SECS=${1#*=} ;; --parts=*) PARTS=${1#*=} ;; --fps=*) FPS=${1#*=} ;; --commit=*) COMMIT=${1#*=} ;;
    --) shift; RUN=("$@"); break ;;
    *)
      S=tools/strata-lab/concept/stage SCENE=${1%%:*} VIEW=${1#*:}
      shift
      RUN=("$S/film.mjs" "$S/scenes/$SCENE.ts" '{out}' --look=paint --w=1920 --h=1080 "--fps=$FPS" '--from={from}' '--secs={secs}' --jobs=1 --lead=0.4 --crf=6)
      [ "$VIEW" = "$SCENE" ] || RUN+=("--view=$VIEW")
      # (film.mjs takes the first of two: what is asked for goes before what is usual)
      [ $# = 0 ] || RUN=("${RUN[@]:0:3}" "$@" "${RUN[@]:3}")
      break ;;
  esac
  shift
done
[ -n "$SECS" ] && [ -n "${RUN[*]:-}" ] && [ "$PARTS" -ge 1 ] && [ "$PARTS" -le 20 ] || { echo "say --secs= and what to film; --parts is 1 to 20" >&2; exit 1; }
cd "$HERE/../../.."
BRANCH=$(git branch --show-current)
[[ $BRANCH == claude/* ]] || { echo "only from a branch whose name begins with claude/" >&2; exit 1; }
[ -n "$COMMIT" ] || git diff --quiet HEAD || echo "(what is not committed is not filmed)" >&2
T=$(mktemp -d)
trap 'rm -rf "$T"' EXIT
N=$(python3 - "$HERE/job.json" "$PARTS" "$SECS" "$FPS" "$COMMIT" "${RUN[@]}" <<'P'
import json, sys
f, parts, secs, fps, commit, *run = sys.argv[1:]
frames = round(float(secs) * int(fps))
json.dump({"at": __import__("time").strftime("%F %T", __import__("time").gmtime()), "parts": min(int(parts), frames), "frames": frames, "fps": int(fps), "limit": 600, "commit": commit, "run": run}, open(f, "w"), indent=1)
print(min(int(parts), frames))
P
)
git add "$HERE/job.json"
git commit -q -m "[film] ${MSG:-on the machines of GitHub}" -- "$HERE/job.json" # (film.yml looks for the [film])
git push -q origin "HEAD:$BRANCH"
SHA=$(git rev-parse HEAD) RUNID=''
for _ in $(seq 30); do
  RUNID=$(gh api "$R/actions/runs?head_sha=$SHA&per_page=20" --jq '[.workflow_runs[] | select(.name == "Film")][0].id // empty')
  [ -z "$RUNID" ] || break
  sleep 3
done
[ -n "$RUNID" ] || { echo "GitHub did not start it: is .github/workflows/film.yml on this branch?" >&2; exit 1; }
echo "run $RUNID, $N machines"
# (the run itself goes on until the stretches are fetched: what counts is how those who draw are doing)
AGAIN='' SAID=0
while :; do
  sleep 6
  gh api "$R/actions/runs/$RUNID/jobs?per_page=100" --jq '.jobs[] | "\(.id) \(.status) \(.conclusion) \(.name)"' >"$T/jobs" 2>/dev/null || continue
  DONE=$(grep -c ' completed success part' "$T/jobs" || true) BAD=$(grep -E ' completed (failure|cancelled|timed_out) (part|open)' "$T/jobs" | head -1 | cut -d' ' -f1 || true)
  [ "$DONE" -lt "$N" ] || break
  if [ "$DONE" -gt "$SAID" ]; then SAID=$DONE; echo "$DONE of $N drawn, $((SECONDS - T0)) s"; fi
  # One that fails is tried once more, when the others are through.
  if [ -n "$BAD" ] && ! grep -qE ' (in_progress|queued|pending|waiting) ' "$T/jobs"; then
    gh api "$R/actions/jobs/$BAD/logs" 2>/dev/null | cut -c30- | grep -E '^== |rror' | tail -15 >&2 || true
    [ -z "$AGAIN" ] || { echo "it failed twice" >&2; exit 1; }
    AGAIN=1
    echo "one failed (its last words are above): tried once more" >&2
    gh api -X POST "$R/actions/runs/$RUNID/rerun-failed-jobs" >/dev/null
    sleep 15
  fi
done
echo "drawn after $((SECONDS - T0)) s"
ID=$(gh api "$R/releases?per_page=100" --jq ".[] | select(.tag_name == \"film-$SHA\") | .id" | head -1)
[ -n "$ID" ] || { echo "its draft release is not to be seen" >&2; exit 1; }
gh api "$R/releases/$ID/assets?per_page=100" --jq '.[] | "\(.id) \(.name)"' >"$T/list"
fetch() { local i; for i in 1 2 3 4; do gh api -H 'Accept: application/octet-stream' "$R/releases/assets/$1" >"$T/$2" 2>"$T/err" && [ -s "$T/$2" ] && return; sleep 3; done; cat "$T/err" >&2; return 1; }
while read -r id name; do fetch "$id" "$name" & done <"$T/list"
for j in $(jobs -p); do wait "$j"; done
for ((i = 0; i < N; i++)); do [ -s "$T/part-$i.mp4" ] || { echo "stretch $i is missing" >&2; exit 1; }; done
# (they are here: the run may end, and its last step deletes the draft)
gh api -X POST "$R/actions/runs/$RUNID/cancel" >/dev/null || echo "the draft release goes away in ten minutes" >&2
for ((i = 0; i < N; i++)); do echo "file '$T/part-$i.mp4'"; done >"$T/order"
mkdir -p "$(dirname "$OUT")"
ffmpeg -y -loglevel error -f concat -safe 0 -i "$T/order" -c:v libx264 -preset fast -crf 17 -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -movflags +faststart "$OUT"
echo "$OUT: $(ffprobe -v error -count_packets -select_streams v -show_entries stream=nb_read_packets -of csv=p=0 "$OUT") frames, $((SECONDS - T0)) s in all"

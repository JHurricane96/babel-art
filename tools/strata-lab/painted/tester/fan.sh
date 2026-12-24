#!/usr/bin/env bash
# The gate (gate.mjs) over twenty of GitHub's own machines side by side, in software: fan.sh DIR DRAW [COMMIT] [--parts=20] [--each=2] [--days=YYYYMMDD,...] [--list=FILE beside gate.mjs]
#   DIR: where words and pictures go; DRAW: a number, the same one for the versions that are to be held against each other; COMMIT: the version looked at (this branch, if none).
# One at a time from one branch. It goes the way of tools/render-machine/github/film.sh (its workflow, its draft release); only what the machines do, and what is done with it here, is another.
set -euo pipefail
ME=$(cd "$(dirname "$0")" && pwd) HERE=$(cd "$(dirname "$0")/../../../render-machine/github" && pwd) R=repos/jhurricane96/babel-art T0=$SECONDS
OUT=$(realpath -m "$1") DRAW=$2 PARTS=20 EACH=2 DAYS=20261224 LIST='' COMMIT='' FPS=30 SECS=''
shift 2
for a in "$@"; do case $a in --parts=*) PARTS=${a#*=} ;; --each=*) EACH=${a#*=} ;; --days=*) DAYS=${a#*=} ;; --list=*) LIST=$a ;; *) COMMIT=$(git rev-parse "$a^{commit}") ;; esac; done
cd "$HERE/../../.."
BRANCH=$(git branch --show-current)
[[ $BRANCH == claude/* ]] || { echo "only from a branch whose name begins with claude/" >&2; exit 1; }
# (part.sh fills in {from}, a stretch's first second: with one second to a part that is the part's number. In another version's folder these files lie one up.)
SECS=$PARTS G=tools/strata-lab/painted/tester/gate.mjs ROOT=.
[ -z "$COMMIT" ] || G=../$G
RUN=("$G" run "--draw=$DRAW" '--part={from}' "--parts=$PARTS" "--each=$EACH" "--days=$DAYS" --root=. --limit=1080 $LIST '--out={out}')
MSG="the gate, draw $DRAW"
T=$(mktemp -d)
trap 'rm -rf "$T"' EXIT
N=$(python3 - "$HERE/job.json" "$PARTS" "$SECS" "$FPS" "$COMMIT" "${RUN[@]}" <<'P'
import json, sys
f, parts, secs, fps, commit, *run = sys.argv[1:]
frames = round(float(secs) * int(fps))
json.dump({"at": __import__("time").strftime("%F %T", __import__("time").gmtime()), "parts": min(int(parts), frames), "frames": frames, "fps": int(fps), "limit": 1200, "commit": commit, "run": run}, open(f, "w"), indent=1)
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
mkdir -p "$OUT"
for ((i = 0; i < N; i++)); do mkdir -p "$OUT/$i"; tar -xzf "$T/part-$i.mp4" -C "$OUT/$i"; done
echo "$OUT: $((SECONDS - T0)) s in all"
node "$ME/gate.mjs" tell "$OUT"

#!/usr/bin/env bash
# Fetch a film that GitHub's machines made, join its pieces and encode it once: fetch.sh RUN FILM OUT.mp4 (FILM: its place in job.json, from 0; or "where": can this run's storage be reached?)
# A piece that a machine never delivered can be drawn here (piece.sh); it is taken from ~/pieces/FILM-PART.mp4 (empty that folder when job.json gets other films).
# The key that opens the pieces is not in the repository: ~/.strata-films-concept.key, or $FILMS_KEY.
set -euo pipefail
RUN=$1 FILM=$2 OUT=${3:-} KEY=${FILMS_KEY:-$HOME/.strata-films-concept.key} R=repos/jhurricane96/babel-art
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
for p in 1 2 3; do gh api "$R/actions/runs/$RUN/artifacts?per_page=100&page=$p" --jq '.artifacts[] | "\(.id) \(.name)"' >>"$T/all"; done
if [ "$FILM" = where ]; then read -r id _ < <(grep ' where$' "$T/all") || { echo "not yet"; exit 2; }; gh api "$R/actions/artifacts/$id/zip" >"$T/w.zip" 2>"$T/err" && python3 -I -c 'import sys,zipfile; zipfile.ZipFile(sys.argv[1]).read("here.txt")' "$T/w.zip" && echo reachable || { echo "out of reach: $(head -c 200 "$T/err")"; exit 1; }; exit; fi
for ((i = 0; i < 20; i++)); do [ -e "$HOME/pieces/$FILM-$i.mp4" ] && cp "$HOME/pieces/$FILM-$i.mp4" "$T/$i.mp4" || grep " film-$FILM-part-$i\$" "$T/all" >>"$T/list" || { echo "part $i is missing"; exit 2; }; done
get() { local i k=${2##*-}; for i in 1 2 3 4; do gh api "$R/actions/artifacts/$1/zip" >"$T/$k.zip" 2>"$T/$k.err" && python3 -I -c 'import sys,zipfile; open(sys.argv[2], "wb").write(zipfile.ZipFile(sys.argv[1]).read("part.cms"))' "$T/$k.zip" "$T/$k.cms" 2>>"$T/$k.err" && openssl cms -decrypt -binary -inform DER -in "$T/$k.cms" -inkey "$KEY" -out "$T/$k.mp4" && return; sleep 3; done; echo "part $k: $(head -c 300 "$T/$k.err")" >&2; return 1; }
while read -r id name; do get "$id" "$name" & done < <(cat "$T/list" 2>/dev/null)
for j in $(jobs -p); do wait "$j"; done
for ((i = 0; i < 20; i++)); do echo "file '$T/$i.mp4'"; done >"$T/order"
# (encoded each by itself and joined as they are, the pieces show a small step at every join)
ffmpeg -y -loglevel error -f concat -safe 0 -i "$T/order" -c:v libx264 -preset slow -crf 17 -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -movflags +faststart "$OUT"
echo "$OUT: $(ffprobe -v error -count_packets -select_streams v -show_entries stream=nb_read_packets,width,height,duration -of csv=p=0 "$OUT")"

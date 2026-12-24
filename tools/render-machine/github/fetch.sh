#!/usr/bin/env bash
# Fetch a film that GitHub's machines made (../README.md), and join it: fetch.sh RUN OUT.mp4
# The key that opens it is not in the repository: ~/.strata-films.key, or $FILMS_KEY.
set -euo pipefail
RUN=$1 OUT=$2 KEY=${FILMS_KEY:-$HOME/.strata-films.key} R=repos/jhurricane96/babel-art
T=$(mktemp -d)
trap 'rm -rf "$T"' EXIT
gh api "$R/actions/runs/$RUN/artifacts?per_page=100" --jq '.artifacts[] | "\(.id) \(.name)"' >"$T/list"
get() { # ID NAME (the storage it lies in fails now and then)
  local i
  for i in 1 2 3 4; do
    if gh api "$R/actions/artifacts/$1/zip" >"$T/$2.zip" 2>"$T/$2.err" && python3 -I -c 'import sys,zipfile; z = zipfile.ZipFile(sys.argv[1]); open(sys.argv[2], "wb").write(z.read(sys.argv[3]))' "$T/$2.zip" "$T/$2.cms" "$2.cms" 2>>"$T/$2.err"; then
      openssl cms -decrypt -binary -inform DER -in "$T/$2.cms" -inkey "$KEY" -out "$T/$2.mp4" && return
    fi
    sleep 3
  done
  echo "$2: $(head -c 300 "$T/$2.err")" >&2
  return 1
}
while read -r id name; do get "$id" "$name" & done <"$T/list"
for j in $(jobs -p); do wait "$j"; done
n=$(wc -l <"$T/list")
for ((i = 0; i < n; i++)); do echo "file '$T/part-$i.mp4'"; done >"$T/order"
ffmpeg -y -loglevel error -f concat -safe 0 -i "$T/order" -c copy -movflags +faststart "$OUT"
echo "$OUT: $n parts, $(ffprobe -v error -count_packets -select_streams v -show_entries stream=nb_read_packets,width,height,duration -of csv=p=0 "$OUT")"

#!/usr/bin/env bash
# Which graphics cards does Google have free, where, and how often? Runs on the little helper that ../survey.sh makes.
# Once an hour for a day it asks for one machine of each kind in some zones, and deletes what it gets at once. What
# happened goes into the bucket as survey/ROUND.txt: "time kind zone answer seconds", the answer one of got, full,
# busy (the project's one card is in use), quota (not allowed here), none (not sold here) or other.
# It stops after ROUNDS, or after MOST machines got: each costs a minute or two of a card, about 2 cents.
set -uo pipefail
export CLOUDSDK_CORE_DISABLE_PROMPTS=1 HOME=/root
ROUNDS=${ROUNDS:-24} MOST=${MOST:-200} EVERY=${EVERY:-3600} REST=${REST:-30} EACH=${EACH:-4}
DIR=${DIR:-/var/lib/strata-survey} PROBE=strata-survey-probe HOLD=5m
KINDS="l4 g4 t4"
mkdir -p "$DIR"
meta() { curl -fs -H 'Metadata-Flavor: Google' "http://metadata.google.internal/computeMetadata/v1/instance/$1"; }
B=$(meta attributes/strata-bucket)
store() { # FILE NAME (a name only once: it may add to the bucket, not change what is there)
  local t
  t=$(meta service-accounts/default/token | sed 's/.*"access_token":"\([^"]*\)".*/\1/')
  curl -fsS -o /dev/null -X POST -H "Authorization: Bearer $t" -H 'Content-Type: text/plain; charset=utf-8' --data-binary @"$1" \
    "https://storage.googleapis.com/upload/storage/v1/b/$B/o?uploadType=media&name=survey%2F$2"
}
flags() { # KIND: what to ask for
  case $1 in
    l4) echo "--machine-type=g2-standard-4 --boot-disk-type=pd-balanced" ;;
    g4) echo "--machine-type=g4-standard-6 --boot-disk-type=hyperdisk-balanced" ;; # an eighth of an RTX PRO 6000
    t4) echo "--machine-type=n1-standard-4 --accelerator=type=nvidia-tesla-t4,count=1 --boot-disk-type=pd-balanced" ;;
  esac
}
sold() { # KIND: the zones in America that have it
  if [ "$1" = t4 ]; then gcloud compute accelerator-types list --filter='name=nvidia-tesla-t4 AND zone~us-' --format='value(zone.basename())'
  else gcloud compute machine-types list --filter="name=$([ "$1" = l4 ] && echo g2-standard-4 || echo g4-standard-6) AND zone~us-" --format='value(zone.basename())'; fi
}
# What there is of ours with a card or a disk. (All zones: a probe must never be left behind.)
clean() {
  local n z
  gcloud compute instances list --filter="name=$PROBE" --format='value(name,zone.basename())' | while read -r n z; do
    gcloud compute instances delete "$n" --zone="$z" </dev/null || true
  done
}
answer() { # what went wrong, in a word
  case $1 in
    *EXHAUSTED* | *STOCKOUT* | *"enough resources"* | *"currently unavailable"*) echo full ;;
    *GPUS_ALL_REGIONS*) echo busy ;;
    *[Qq]uota*) echo quota ;;
    *"does not exist"* | *"not found"*) echo none ;;
    *) echo other ;;
  esac
}
ask() { # KIND ZONE
  local t=$SECONDS a err
  if [ -n "$(gcloud compute instances list --filter='name=strata-render AND status!=TERMINATED' --format='value(name)' 2>/dev/null)" ]; then
    a=busy err="the drawing machine is on"
  elif err=$(gcloud compute instances create $PROBE --zone="$2" $(flags "$1") --maintenance-policy=TERMINATE --no-restart-on-failure \
    --max-run-duration=$HOLD --instance-termination-action=DELETE --no-service-account --no-scopes --no-address \
    --image-family=debian-12 --image-project=debian-cloud --boot-disk-size=10GB 2>&1 >/dev/null); then
    a=got err= t=$((SECONDS - t))
    echo x >>"$DIR/got"
    printf '%s %s %s %s %s\n' "$(date -u +%FT%TZ)" "$1" "$2" $a "$t" | tee -a "$DIR/now"
    clean >/dev/null 2>&1
    return
  else
    a=$(answer "$err")
    [ "$a" = full ] || clean >/dev/null 2>&1
  fi
  printf '%s %s %s %s %s\n' "$(date -u +%FT%TZ)" "$1" "$2" "$a" $((SECONDS - t)) | tee -a "$DIR/now"
  printf '    %s\n' "$(tr '\n' ' ' <<<"$err" | cut -c1-600)" | tee -a "$DIR/now" # (Google's own words, whatever we made of them)
}

if [ ! -s "$DIR/plan" ]; then
  for k in $KINDS; do sold "$k" | sort -u | sed "s/^/$k /"; done >"$DIR/sold"
  # Some zones for each: those that sell most kinds first (there the disk could stay where it is), and of many regions.
  python3 - "$DIR/sold" "$EACH" >"$DIR/plan" <<'PY'
import sys
from collections import Counter
rows = [l.split() for l in open(sys.argv[1]) if len(l.split()) == 2]
kinds = Counter(z for _, z in rows)
for k in dict.fromkeys(k for k, _ in rows):
    left, took = [z for q, z in rows if q == k], []
    while left and len(took) < int(sys.argv[2]):
        z = min(left, key=lambda z: (z != "us-west4-c", sum(t[:-2] == z[:-2] for t in took), -kinds[z], z))
        left.remove(z); took.append(z)
    for z in took: print(k, z)
PY
  { echo "sold in:"; cat "$DIR/sold"; echo "asked in:"; cat "$DIR/plan"; } >"$DIR/what"
  store "$DIR/what" plan.txt || echo "could not store the plan" # (its log is on the serial port)
fi
[ -s "$DIR/plan" ] || { echo "nothing to ask for"; sleep 60; }

clean >/dev/null 2>&1
while :; do
  n=$(($(cat "$DIR/round" 2>/dev/null || echo 0) + 1)) t0=$SECONDS
  [ "$n" -le "$ROUNDS" ] && [ "$(cat "$DIR/got" 2>/dev/null | wc -l)" -lt "$MOST" ] && [ -s "$DIR/plan" ] || break
  echo "$n" >"$DIR/round"
  : >"$DIR/now"
  while read -r k z <&3; do
    [ "$(cat "$DIR/got" 2>/dev/null | wc -l)" -lt "$MOST" ] || break
    ask "$k" "$z"
    sleep "$REST" # (so that a session that wants the drawing machine gets its turn)
  done 3<"$DIR/plan"
  store "$DIR/now" "$(printf %02d "$n").txt" || echo "could not store round $n"
  left=$((EVERY - SECONDS + t0))
  [ "$n" -ge "$ROUNDS" ] || [ $left -le 0 ] || sleep $left
done
clean
date -u +%FT%TZ >"$DIR/end"
store "$DIR/end" done.txt
# Its work is done: it deletes itself.
gcloud compute instances delete "$(meta name)" --zone="$(meta zone | sed 's#.*/##')"

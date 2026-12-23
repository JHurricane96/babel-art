#!/usr/bin/env bash
# A trial: how fast do many processors, without a graphics card, make a film? (README.md) Run it in Cloud Shell, in the drawing
# machine's project. It makes one machine with 96 processors, which films the same scene in several ways, puts the films and
# times in the storage, and deletes itself. Google deletes it after 70 minutes whatever happens: at most about $5, once.
#   cores.sh         start it        cores.sh stop    end it early
#   CORES=32 in front: a smaller one, if Google does not allow the project 96
set -euo pipefail
export CLOUDSDK_CORE_DISABLE_PROMPTS=1
BRANCH=claude/strata-render-machine REPO=https://github.com/JHurricane96/babel-art.git
RAW=${RAW:-https://raw.githubusercontent.com/JHurricane96/babel-art/$BRANCH/tools/render-machine}
NAME=strata-cores CORES=${CORES:-96}
[[ $CORES =~ ^(32|48|96)$ ]] || { echo "CORES is 32, 48 or 96" >&2; exit 1; }
# Google's newest kind first; both have the 2 to 3 GB that each of up to 48 browsers needs.
KINDS="c4d-highcpu-$CORES:hyperdisk-balanced n2d-standard-$CORES:pd-balanced"
ZONES=$(echo us-central1-{a,b,c,f} us-east1-{b,c,d} us-east4-{a,b,c} us-west1-{a,b} us-west4-{a,b})
T=$(mktemp -d)
trap 'rm -rf "$T"' EXIT
n=0
# Google's tool asks once whether it can see who is signed in, and remembers a "no" for ten minutes: asked before the tap on
# Authorize, it stays signed out after it. So that is forgotten here.
forget() { rm -f "${CLOUDSDK_CONFIG:-$HOME/.config/gcloud}/gce"; }
forget
# WHAT COMMAND...: does it, and says how it went. What it printed is then in $OUT, what went wrong in $T/err.
try() {
  local what=$1
  shift
  n=$((n + 1))
  printf '[%d] %s ...' $n "$what"
  if OUT=$("$@" 2>"$T/err"); then printf ' ok\n'; else printf ' no\n'; return 1; fi
}
run() { # the same, but it has to work: tried a few times (what was only just made can take a moment to be known)
  local i=0 waits=0
  while :; do
    try "$@" && return
    if grep -q "active account" "$T/err"; then
      # Cloud Shell asks for a tap on Authorize when Google is first asked something, and that first try fails meanwhile.
      waits=$((waits + 1))
      [ $waits -le 18 ] || { printf '\nStill not signed in after three minutes. Type  gcloud auth login  and answer Y, then paste the line for this trial again.\n'; exit 1; }
      [ $waits -gt 1 ] || printf '\n    Tap Authorize if a box appears. This goes on by itself: leave it running.\n\n'
      sleep "${PAUSE:-10}"
      forget
      continue
    fi
    i=$((i + 1))
    [ $i -lt 4 ] || break
    sleep "${PAUSE:-8}"
  done
  printf '\nStopped. Show Claude this:\n%s\n' "$(cat "$T/err")"
  exit 1
}
P=$(gcloud config get-value project 2>/dev/null || true)
[ -n "$P" ] && [ "$P" != "(unset)" ] || { echo "Choose the drawing machine's project first:  gcloud config set project NAME"; exit 1; }
WHO=strata-render@$P.iam.gserviceaccount.com # the drawing machine's identity: it may write to that storage
echo "Project: $P"
run "Is there one already?" gcloud compute instances list --filter="name=$NAME" --format='value(zone.basename())'
Z=$OUT
if [ "${1:-}" = stop ]; then
  [ -n "$Z" ] || { echo "There is none. Nothing to do."; exit; }
  run "Deleting it" gcloud compute instances delete $NAME --zone="$Z"
  echo "Gone."
  exit
fi
[ -z "$Z" ] || { echo "It is running already, in $Z. Nothing more to do."; exit; }

run "Finding the results' storage" gcloud storage buckets list --filter='labels.for=strata-render' --format='value(name)'
B=$(head -1 <<<"$OUT")
[ -n "$B" ] || { echo "The drawing machine's storage is not in this project. Is $P the right one?"; exit 1; }
run "Asking how many processors Google allows" gcloud compute project-info describe --format=json
FREE=$(python3 -c 'import json,sys
q = next((q for q in json.load(sys.stdin).get("quotas", []) if q["metric"] == "CPUS_ALL_REGIONS"), None)
print(int(q["limit"] - q.get("usage", 0)) if q else 9999)' <<<"$OUT")
ask() {
  printf '\nGoogle allows this project %s more processors, and this needs %s. Ask once:\n' "$FREE" "$CORES"
  echo "1. Open https://console.cloud.google.com/iam-admin/quotas?project=$P"
  echo "2. In the filter box type:  CPUS (all regions)   and tick the row for Compute Engine."
  echo "3. Click Edit, type 104, and for the reason: Rendering short 3D animations for a personal art project."
  echo "The answer comes by email, sometimes at once. Then paste the same line again."
  [ "$FREE" -lt 32 ] || [ "$CORES" = 32 ] || echo "Or try a smaller one now: put  CORES=32  and a space in front of the line."
  exit 1
}
[ "$FREE" -ge "$CORES" ] || ask
run "Fetching what the machine does" curl -fsSL "$RAW/machine/cores-start.sh" -o "$T/start.sh"
# One new right, on this one machine: its own identity may delete it.
run "Looking for the right to delete itself" gcloud iam roles list --project="$P" --show-deleted --filter='name~strataCores$' --format='value(name,deleted)'
case $OUT in
  "") run "Making it" gcloud iam roles create strataCores --project="$P" --title="Strata: end the trial machine" --permissions=compute.instances.delete ;;
  *True*) run "Bringing it back" gcloud iam roles undelete strataCores --project="$P" ;;
esac
for K in $KINDS; do
  for A in $ZONES; do
    if try "Making it in $A (${K%:*})" gcloud compute instances create $NAME --zone="$A" --machine-type="${K%:*}" --boot-disk-type="${K#*:}" --boot-disk-size=30GB \
      --image-family=ubuntu-2404-lts-amd64 --image-project=ubuntu-os-cloud --max-run-duration=70m --instance-termination-action=DELETE \
      --service-account="$WHO" --scopes=https://www.googleapis.com/auth/devstorage.read_write,https://www.googleapis.com/auth/compute \
      --metadata="strata-bucket=$B,strata-branch=$BRANCH,strata-repo=$REPO" --metadata-from-file=startup-script="$T/start.sh"; then Z=$A; break 2; fi
    case $(cat "$T/err") in
      *ALL_REGIONS*) ask ;;
      *EXHAUSTED* | *STOCKOUT* | *"enough resources"* | *"currently unavailable"*) echo "      none free there just now" ;;
      *[Qq]uota*) echo "      not allowed there: $(grep -im1 quota "$T/err" | cut -c1-200)" ;;
      *"does not exist"* | *"not found"* | *"not supported"* | *"not available"*) echo "      not sold there" ;;
      *) printf '\nStopped. Show Claude this:\n%s\n' "$(cat "$T/err")"; exit 1 ;;
    esac
  done
done
[ -n "$Z" ] || { printf '\nNone could be made. Show Claude this:\n%s\n' "$(cat "$T/err")"; exit 1; }
# (Without this right it films all the same, and Google deletes it when its time is up.)
try "Letting it delete itself" gcloud compute instances add-iam-policy-binding $NAME --zone="$Z" --member="serviceAccount:$WHO" --role="projects/$P/roles/strataCores" || cut -c1-300 "$T/err"
printf '\nDone. It films by itself and is gone within 70 minutes. You can close this, and Claude reads the results.\n'

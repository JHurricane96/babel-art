#!/usr/bin/env bash
# Makes the drawing machine in your own Google Cloud project (README.md). Run it in Cloud Shell. Safe to
# run again: it carries on from where it stopped. It also makes the key that Claude gets, which can turn this
# one machine on and off and read its results, and nothing else.
set -euo pipefail
export CLOUDSDK_CORE_DISABLE_PROMPTS=1
BRANCH=${BRANCH:-claude/artwork-review-improvements-bkx0ia} # the branch whose jobs/ the machine does
REPO=${REPO:-https://github.com/JHurricane96/babel-art.git}
RAW=${RAW:-https://raw.githubusercontent.com/JHurricane96/babel-art/main/tools/render-machine}
NAME=strata-render
# CARD=no: no graphics card but 32 processors, slower at drawing but there when it is wanted (graphics cards often are not)
if [ "${CARD:-yes}" = no ]; then
  KIND=n2d-highcpu-32 CENTS=100
  ZONES=$(echo us-central1-{a,b,c,f} us-east1-{b,c,d} us-west1-{a,b,c} us-east4-{a,b,c})
else
  KIND=g2-standard-4 CENTS=71 # one NVIDIA L4, 4 processors
  ZONES=$(echo us-central1-{a,b,c,f} us-east1-{b,c,d} us-west1-{a,b,c} us-east4-{a,c} us-west4-{a,c} europe-west4-{a,b,c} europe-west1-{b,c})
fi
# LONG: the most hours it may be on in one go; IDLE: the minutes with nothing to do after which it turns itself off. (Off, it gives its graphics card back, and may wait hours
# for the next: longer costs a little more and waits less.) Both only count when the machine is made.
LONG=${LONG:-6} IDLE=${IDLE:-30}
[[ $LONG =~ ^[0-9]+$ && $IDLE =~ ^[0-9]+$ && $LONG -ge 1 && $LONG -le 24 ]] || { echo 'LONG is 1 to 24 (hours), IDLE a number of minutes' >&2; exit 1; }
WANTED=${HOURS:-} HOURS=${HOURS:-100} # how long it may be on in a calendar month; the machine itself sees to it (machine/startup.sh)
say() { printf '\n\033[1m%s\033[0m\n' "$*"; }

step() { STEP=$((${STEP:-0} + 1)); printf '\n\033[1m[%d/7] %s\033[0m\n' $STEP "$*"; }

# try WHAT COMMAND...: does it, counting the seconds meanwhile, and says how it went. What it printed is then in
# $OUT, and what went wrong in $ERR.
try() {
  local what=$1 t=$SECONDS p line code=0
  shift
  "$@" >/tmp/strata-out 2>/tmp/strata-err &
  p=$!
  trap 'kill $p 2>/dev/null; printf "\nStopped. Paste the same line again to carry on.\n"; exit 130' INT
  while kill -0 $p 2>/dev/null; do
    if [ -t 1 ]; then
      printf -v line '  %d s  %s ...' $((SECONDS - t)) "$what"
      printf '\r%s' "${line:0:$(($(tput cols 2>/dev/null || echo 80) - 1))}" # (a line that wraps would repeat)
    fi
    sleep 0.5
  done
  wait $p || code=$?
  trap - INT
  OUT=$(cat /tmp/strata-out) ERR=$(cat /tmp/strata-err)
  if [ -t 1 ]; then printf '\r\033[K'; fi
  if [ $code = 0 ]; then printf '  \033[32mok\033[0m  %s (%d s)\n' "$what" $((SECONDS - t)); else printf '  \033[31mno\033[0m  %s (%d s)\n' "$what" $((SECONDS - t)); fi
  return $code
}
# The same, but it has to work. What was only just made or turned on can take a moment to be known everywhere,
# so it is tried a few times before it gives up and shows why.
run() {
  local n
  for n in 1 2 3 4 5; do
    try "$@" && return
    [ $n = 5 ] || { echo "      trying again in 10 s"; sleep 10; }
  done
  say "Stopped: that did not work. Show Claude this:"
  shift
  printf '%s\n%s\n' "$*" "$ERR"
  exit 1
}

P=$(gcloud config get-value project 2>/dev/null || true)
[ -n "$P" ] && [ "$P" != "(unset)" ] || { say "Choose a project first: click the project's name at the top of the page, then open Cloud Shell again."; exit 1; }
say "Project: $P. A first run takes a few minutes; it is safe to stop it (Ctrl+C) and run it again."

step "Billing"
run "Turning on the billing service" gcloud services enable cloudbilling.googleapis.com cloudresourcemanager.googleapis.com
run "Looking for a billing account" gcloud billing projects describe "$P" --format='value(billingEnabled,billingAccountName)'
case $OUT in
  True*) BILL=${OUT##*/} ;;
  *) say "This project has no billing account yet. Add one here, then run this again:"; echo "https://console.cloud.google.com/billing/linkedaccount?project=$P"; exit 1 ;;
esac

step "Google's services"
run "Turning on machines, storage and keys (can take some minutes)" gcloud services enable compute.googleapis.com storage.googleapis.com iam.googleapis.com billingbudgets.googleapis.com

step "What this project may have"
run "Asking" gcloud compute project-info describe --format=json
limit() { python3 -c 'import json,sys; print(int(next((q["limit"] for q in json.load(sys.stdin).get("quotas", []) if q["metric"] == sys.argv[1]), int(sys.argv[2]))))' "$@" <<<"$OUT"; }
ask() { # ROW NUMBER WHY
  say "$3 Ask once:"
  echo "1. Open https://console.cloud.google.com/iam-admin/quotas?project=$P"
  echo "2. In the filter box type:  $1   and tick the row for Compute Engine."
  echo "3. Click Edit, type $2, and for the reason: Rendering short 3D animations for a personal art project."
  echo "The answer comes by email, sometimes at once, often in a day or two. Then run this again."
  exit 1
}
if [ "${CARD:-yes}" = no ]; then
  ALL=$(limit CPUS_ALL_REGIONS 9999) # (a project without this limit has only those of each region)
  [ "$ALL" -ge 32 ] || ask "CPUS (all regions)" 32 "Google allows this project $ALL processors, and it needs 32."
  echo "      Enough processors."
else
  ALL=$(limit GPUS_ALL_REGIONS 0) # new projects start with none
  [ "$ALL" -ge 1 ] || ask "GPUs (all regions)" 1 "Google has to allow this project one graphics card."
  echo "      Graphics cards: $ALL."
fi

step "Spending alert" # an email at half, and all, of what those hours come to (it warns; it does not stop anything)
AMOUNT=$((HOURS * CENTS / 100 + 4))
if try "Looking for one" gcloud billing budgets list --billing-account="$BILL" --filter='displayName=strata-render' --format='value(name)' && { [ -n "$OUT" ] ||
  try "Setting one at $AMOUNT a month" gcloud billing budgets create --billing-account="$BILL" --display-name=strata-render --budget-amount=$AMOUNT --filter-projects="projects/$P" --threshold-rule=percent=0.5 --threshold-rule=percent=1.0; }; then :; else
  echo "      Please add one by hand: https://console.cloud.google.com/billing/$BILL/budgets"
fi

step "Private storage for the results"
run "Looking for it" gcloud storage buckets list --filter='labels.for=strata-render' --format='value(name)'
B=$(head -1 <<<"$OUT")
if [ -z "$B" ]; then
  B=strata-render-$(python3 -c 'import secrets; print(secrets.token_hex(6))')
  run "Making it" gcloud storage buckets create "gs://$B" --location=us-central1 --uniform-bucket-level-access
  run "Labelling it" gcloud storage buckets update "gs://$B" --update-labels=for=strata-render
fi
printf '{"rule":[{"action":{"type":"Delete"},"condition":{"age":30}}]}' >/tmp/strata-life.json
run "Having files deleted after 30 days" gcloud storage buckets update "gs://$B" --lifecycle-file=/tmp/strata-life.json

step "The machine"
WHO=$NAME@$P.iam.gserviceaccount.com   # its own identity: it may write to that storage, and nothing else
KEY=strata-switch@$P.iam.gserviceaccount.com # Claude's: on, off, "is it on?", and reading that storage
run "Looking at the project's identities" gcloud iam service-accounts list --format='value(email)'
KNOWN=$OUT
grep -qx "$WHO" <<<"$KNOWN" || run "Making the machine's identity" gcloud iam service-accounts create $NAME --display-name="Strata render machine"
run "Letting it write to the storage" gcloud storage buckets add-iam-policy-binding "gs://$B" --member="serviceAccount:$WHO" --role=roles/storage.objectAdmin
run "Looking for the machine" gcloud compute instances list --filter="name=$NAME" --format='value(zone)'
Z=${OUT##*/}
if [ -n "$Z" ]; then
  echo "      It is there already, in $Z."
  if [ -n "$WANTED" ]; then
    run "Setting it to $WANTED hours a month (from its next start)" gcloud compute instances add-metadata $NAME --zone="$Z" --metadata="strata-hours=$WANTED"
  fi
else
  run "Fetching what it does at every start" curl -fsSL "$RAW/machine/startup.sh" -o /tmp/strata-machine.sh
  # Zones with this kind of machine. One that has none, or none free, just says so.
  for T in $ZONES; do
    if try "Making it in $T" gcloud compute instances create $NAME --zone="$T" --machine-type="$KIND" --maintenance-policy=TERMINATE --no-restart-on-failure \
      --max-run-duration=${LONG}h --instance-termination-action=STOP \
      --image-family=ubuntu-2404-lts-amd64 --image-project=ubuntu-os-cloud --boot-disk-size=30GB --boot-disk-type=pd-balanced \
      --service-account="$WHO" --scopes=https://www.googleapis.com/auth/devstorage.read_write \
      --metadata="strata-hours=$HOURS,strata-long=$LONG,strata-idle=$IDLE,strata-bucket=$B,strata-branch=$BRANCH,strata-repo=$REPO" --metadata-from-file=startup-script=/tmp/strata-machine.sh; then Z=$T; break; fi
    case $ERR in
      *_ALL_REGIONS*) say "Google's yes has not reached everywhere yet. Run this again in a quarter of an hour."; echo "$ERR"; exit 1 ;;
      *"enough resources"* | *"currently unavailable"* | *STOCKOUT* | *EXHAUSTED*) echo "      none free there just now" ;;
      *[Qq]uota*) echo "      this project may not have one there" ;;
      *achine*type*"does not exist"* | *achineType*"not found"*) echo "      there are none there" ;;
      *) break ;;
    esac
  done
  [ -n "$Z" ] || { say "It could not be made. If the reason below says there are not enough resources, run this again later; otherwise show it to Claude."; echo "$ERR"; exit 1; }
fi

step "Claude's key" # for this one machine and that one storage
run "Looking for the switch role" gcloud iam roles list --project="$P" --show-deleted --filter='name~strataSwitch$' --format='value(name,deleted)'
case $OUT in
  "") run "Making it: on, off, and is it on" gcloud iam roles create strataSwitch --project="$P" --title="Strata switch" --permissions=compute.instances.get,compute.instances.start,compute.instances.stop ;;
  *True*) run "Bringing it back" gcloud iam roles undelete strataSwitch --project="$P" ;;
esac
grep -qx "$KEY" <<<"$KNOWN" || run "Making Claude's identity" gcloud iam service-accounts create strata-switch --display-name="Claude: turns strata-render on and off"
run "Letting it turn the machine on and off" gcloud compute instances add-iam-policy-binding $NAME --zone="$Z" --member="serviceAccount:$KEY" --role="projects/$P/roles/strataSwitch"
run "Letting it read the storage" gcloud storage buckets add-iam-policy-binding "gs://$B" --member="serviceAccount:$KEY" --role=roles/storage.objectViewer
run "Looking for a key" gcloud iam service-accounts keys list --iam-account="$KEY" --managed-by=user --format='value(name)'
if [ -z "$OUT" ]; then
  run "Making the key" gcloud iam service-accounts keys create strata-key.json --iam-account="$KEY"
  cloudshell download strata-key.json || true
  say "The key is in strata-key.json (your browser asks to download it). Save it as a network secret, then delete the file."
else
  say "The key was made earlier. (Lost it? Delete the old one at https://console.cloud.google.com/iam-admin/serviceaccounts?project=$P and run this again.)"
fi
say "Done. Tell Claude this line (it is not secret):"
echo "$P $Z $B"

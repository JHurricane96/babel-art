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
KIND=${KIND:-g2-standard-4} # one NVIDIA L4, 4 processors, 16 GB
WANTED=${HOURS:-} HOURS=${HOURS:-100} # how long it may be on in a calendar month; the machine itself sees to it (machine/startup.sh)
say() { printf '\n\033[1m%s\033[0m\n' "$*"; }

# A new identity takes a moment before it can be given anything: try for a while, and stop if it never works.
patiently() { local why; for _ in 1 2 3 4 5 6; do why=$("$@" 2>&1) && return; sleep 5; done; say "This did not work: $*"; echo "$why"; exit 1; }

P=$(gcloud config get-value project 2>/dev/null || true)
[ -n "$P" ] && [ "$P" != "(unset)" ] || { say "Choose a project first: click the project's name at the top of the page, then open Cloud Shell again."; exit 1; }
say "Project: $P"
gcloud services enable cloudbilling.googleapis.com cloudresourcemanager.googleapis.com
[ "$(gcloud billing projects describe "$P" --format='value(billingEnabled)' 2>/dev/null)" = True ] || { say "This project has no billing account yet. Add one here, then run this again:"; echo "https://console.cloud.google.com/billing/linkedaccount?project=$P"; exit 1; }
gcloud services enable compute.googleapis.com storage.googleapis.com iam.googleapis.com billingbudgets.googleapis.com

# A graphics card has to be allowed first: new projects start with none.
limit() { python3 -c 'import json,sys; print(int(next((q["limit"] for q in json.load(sys.stdin).get("quotas", []) if q["metric"] == sys.argv[1]), 0)))' "$1"; }
ALL=$(gcloud compute project-info describe --format=json | limit GPUS_ALL_REGIONS)
if [ "$ALL" -lt 1 ]; then
  say "Google has to allow this project one graphics card. Ask once:"
  echo "1. Open https://console.cloud.google.com/iam-admin/quotas?project=$P"
  echo "2. In the filter box type:  GPUs (all regions)   and tick the row for Compute Engine."
  echo "3. Click Edit, type 1, and for the reason: Rendering short 3D animations for a personal art project."
  echo "The answer comes by email, sometimes at once, often in a day or two. Then run this again."
  exit 1
fi

# An email when spending passes half, and all, of what those hours come to (it warns; it does not stop anything).
BILL=$(gcloud billing projects describe "$P" --format='value(billingAccountName)' | sed 's#.*/##')
if [ -z "$(gcloud billing budgets list --billing-account="$BILL" --filter='displayName=strata-render' --format='value(name)' 2>/dev/null)" ]; then
  gcloud billing budgets create --billing-account="$BILL" --display-name=strata-render --budget-amount=$((HOURS * 71 / 100 + 4)) --filter-projects="projects/$P" --threshold-rule=percent=0.5 --threshold-rule=percent=1.0 >/dev/null 2>&1 ||
    say "Could not set a spending alert. Please add one by hand: https://console.cloud.google.com/billing/$BILL/budgets"
fi

# A private bucket for the results.
B=$(gcloud storage buckets list --filter='labels.for=strata-render' --format='value(name)' 2>/dev/null | head -1)
if [ -z "$B" ]; then
  B=strata-render-$(python3 -c 'import secrets; print(secrets.token_hex(6))')
  gcloud storage buckets create "gs://$B" --location=us-central1 --uniform-bucket-level-access
  gcloud storage buckets update "gs://$B" --update-labels=for=strata-render
fi
printf '{"rule":[{"action":{"type":"Delete"},"condition":{"age":30}}]}' >/tmp/strata-life.json
gcloud storage buckets update "gs://$B" --lifecycle-file=/tmp/strata-life.json

# The machine's own identity: it may write to that bucket, and nothing else.
WHO=$NAME@$P.iam.gserviceaccount.com
gcloud iam service-accounts describe "$WHO" >/dev/null 2>&1 || { gcloud iam service-accounts create $NAME --display-name="Strata drawing machine"; sleep 10; }
patiently gcloud storage buckets add-iam-policy-binding "gs://$B" --member="serviceAccount:$WHO" --role=roles/storage.objectAdmin

if [ -n "$(gcloud compute instances list --filter="name=$NAME" --format='value(name)' 2>/dev/null)" ]; then
  say "The machine is there already."
  if [ -n "$WANTED" ]; then
    Z=$(gcloud compute instances list --filter="name=$NAME" --format='value(zone)' | sed 's#.*/##')
    gcloud compute instances add-metadata $NAME --zone="$Z" --metadata="strata-hours=$WANTED"
    say "From its next start it may be on for $WANTED hours a month."
  fi
else
  curl -fsSL "$RAW/machine/startup.sh" -o /tmp/strata-machine.sh
  made= why=
  for R in us-central1 us-east1 us-west1 us-east4 us-west4 europe-west4 europe-west1; do
    for Z in $(gcloud compute machine-types list --filter="name=$KIND AND zone~^$R" --format='value(zone)'); do
      echo "Trying $Z ..."
      if why=$(gcloud compute instances create $NAME --zone="$Z" --machine-type="$KIND" --maintenance-policy=TERMINATE --no-restart-on-failure \
        --max-run-duration=6h --instance-termination-action=STOP \
        --image-family=ubuntu-2404-lts-amd64 --image-project=ubuntu-os-cloud --boot-disk-size=30GB --boot-disk-type=pd-balanced \
        --service-account="$WHO" --scopes=https://www.googleapis.com/auth/devstorage.read_write \
        --metadata="strata-hours=$HOURS,strata-bucket=$B,strata-branch=$BRANCH,strata-repo=$REPO" --metadata-from-file=startup-script=/tmp/strata-machine.sh 2>&1); then made=$Z; break 2; fi
      case $why in *"does not have enough resources"* | *STOCKOUT* | *[Qq]uota*) ;; *) break 2 ;; esac # full, or not allowed here: the next one
    done
  done
  [ -n "$made" ] || { say "It could not be made. If the reason below says there are not enough resources, run this again later; otherwise show it to Claude."; echo "$why"; exit 1; }
fi
Z=$(gcloud compute instances list --filter="name=$NAME" --format='value(zone)' | sed 's#.*/##')

# Claude's key: on, off and "is it on?" for this one machine, and reading this one bucket.
KEY=strata-switch@$P.iam.gserviceaccount.com
gcloud iam roles describe strataSwitch --project="$P" >/dev/null 2>&1 ||
  gcloud iam roles create strataSwitch --project="$P" --title="Strata switch" --permissions=compute.instances.get,compute.instances.start,compute.instances.stop >/dev/null
gcloud iam service-accounts describe "$KEY" >/dev/null 2>&1 || { gcloud iam service-accounts create strata-switch --display-name="Claude: turns strata-render on and off"; sleep 10; }
patiently gcloud compute instances add-iam-policy-binding $NAME --zone="$Z" --member="serviceAccount:$KEY" --role="projects/$P/roles/strataSwitch"
patiently gcloud storage buckets add-iam-policy-binding "gs://$B" --member="serviceAccount:$KEY" --role=roles/storage.objectViewer
if [ -z "$(gcloud iam service-accounts keys list --iam-account="$KEY" --managed-by=user --format='value(name)')" ]; then
  gcloud iam service-accounts keys create strata-key.json --iam-account="$KEY"
  cloudshell download strata-key.json || true
  say "The key is in strata-key.json (your browser asks to download it). Save it as a network secret, then delete the file."
else
  say "The key was made earlier."
fi
say "Done. Tell Claude this line (it is not secret):"
echo "$P $Z $B"

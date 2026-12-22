#!/usr/bin/env bash
# Makes the drawing machine in your own Google Cloud project (README.md). Run it in Cloud Shell. Safe to
# run again: it carries on from where it stopped. Nothing it makes can touch the rest of the project.
set -euo pipefail
export CLOUDSDK_CORE_DISABLE_PROMPTS=1
BRANCH=${BRANCH:-claude/artwork-review-improvements-bkx0ia}
REPO=${REPO:-https://github.com/JHurricane96/babel-art.git}
RAW=${RAW:-https://raw.githubusercontent.com/JHurricane96/babel-art/$BRANCH/tools/strata-lab/concept/cloud}
NAME=strata-render
KIND=${KIND:-g2-standard-4} # one NVIDIA L4, 4 processors, 16 GB
say() { printf '\n\033[1m%s\033[0m\n' "$*"; }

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

# An email when spending passes half, and all, of 30 a month (it warns; it does not stop anything).
BILL=$(gcloud billing projects describe "$P" --format='value(billingAccountName)' | sed 's#.*/##')
if [ -z "$(gcloud billing budgets list --billing-account="$BILL" --filter='displayName=strata-render' --format='value(name)' 2>/dev/null)" ]; then
  gcloud billing budgets create --billing-account="$BILL" --display-name=strata-render --budget-amount=30 --filter-projects="projects/$P" --threshold-rule=percent=0.5 --threshold-rule=percent=1.0 >/dev/null 2>&1 ||
    say "Could not set a spending alert. Please add one by hand: https://console.cloud.google.com/billing/$BILL/budgets"
fi

# A bucket for the results. Anyone with a file's full address can open it; nobody can list what is there.
B=$(gcloud storage buckets list --filter='labels.for=strata-render' --format='value(name)' 2>/dev/null | head -1)
if [ -z "$B" ]; then
  B=strata-render-$(python3 -c 'import secrets; print(secrets.token_hex(6))')
  gcloud storage buckets create "gs://$B" --location=us-central1 --uniform-bucket-level-access
  gcloud storage buckets update "gs://$B" --update-labels=for=strata-render
fi
printf '{"rule":[{"action":{"type":"Delete"},"condition":{"age":30}}]}' >/tmp/strata-life.json
gcloud storage buckets update "gs://$B" --lifecycle-file=/tmp/strata-life.json
gcloud storage buckets add-iam-policy-binding "gs://$B" --member=allUsers --role=roles/storage.legacyObjectReader >/dev/null

# The machine's own identity: it may write to that bucket, and nothing else.
WHO=$NAME@$P.iam.gserviceaccount.com
gcloud iam service-accounts describe "$WHO" >/dev/null 2>&1 || { gcloud iam service-accounts create $NAME --display-name="Strata drawing machine"; sleep 10; }
for _ in 1 2 3 4 5; do gcloud storage buckets add-iam-policy-binding "gs://$B" --member="serviceAccount:$WHO" --role=roles/storage.objectAdmin >/dev/null 2>&1 && break; sleep 5; done

if [ -n "$(gcloud compute instances list --filter="name=$NAME" --format='value(name)' 2>/dev/null)" ]; then
  say "The machine is there already."
else
  curl -fsSL "$RAW/machine.sh" -o /tmp/strata-machine.sh
  made= why=
  for R in us-central1 us-east1 us-west1 us-east4 us-west4 europe-west4 europe-west1; do
    for Z in $(gcloud compute machine-types list --filter="name=$KIND AND zone~^$R" --format='value(zone)'); do
      echo "Trying $Z ..."
      if why=$(gcloud compute instances create $NAME --zone="$Z" --machine-type="$KIND" --maintenance-policy=TERMINATE --no-restart-on-failure \
        --max-run-duration=6h --instance-termination-action=STOP \
        --image-family=ubuntu-2404-lts-amd64 --image-project=ubuntu-os-cloud --boot-disk-size=30GB --boot-disk-type=pd-balanced \
        --service-account="$WHO" --scopes=https://www.googleapis.com/auth/devstorage.read_write \
        --metadata="strata-bucket=$B,strata-branch=$BRANCH,strata-repo=$REPO" --metadata-from-file=startup-script=/tmp/strata-machine.sh 2>&1); then made=$Z; break 2; fi
      case $why in *"does not have enough resources"* | *STOCKOUT* | *[Qq]uota*) ;; *) break 2 ;; esac # full, or not allowed here: the next one
    done
  done
  [ -n "$made" ] || { say "It could not be made. If the reason below says there are not enough resources, run this again later; otherwise show it to Claude."; echo "$why"; exit 1; }
fi
say "Done. Tell Claude this name:"
echo "$B"
echo
echo "The machine sets itself up (about ten minutes), draws what is asked of it, and turns itself off after half an hour with nothing to do."
echo "To turn it on again: https://console.cloud.google.com/compute/instances?project=$P (tick $NAME, then Start)."

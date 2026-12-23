#!/usr/bin/env bash
# Finds out which graphics cards Google really has free (README.md). Run it in Cloud Shell, in the drawing machine's project.
# It makes one small helper without a card (about 2 cents an hour), which asks for cards once an hour for a day
# (machine/survey.sh), and then deletes itself. In all at most about $5. Claude gets no new rights: it only reads the answers.
#   survey.sh        start it        survey.sh stop    end it early and take everything away
set -euo pipefail
export CLOUDSDK_CORE_DISABLE_PROMPTS=1
RAW=${RAW:-https://raw.githubusercontent.com/JHurricane96/babel-art/claude/strata-render-machine/tools/render-machine}
NAME=strata-survey ZONE=us-central1-a
T=$(mktemp -d)
trap 'rm -rf "$T"' EXIT
n=0
# Google's tool asks once whether it can see who is signed in, and remembers a "no" for ten minutes: asked before the tap on
# Authorize, it stays signed out after it. So that is forgotten here.
forget() { rm -f "${CLOUDSDK_CONFIG:-$HOME/.config/gcloud}/gce"; }
forget
# WHAT COMMAND...: does it, says how it went, and tries again a few times (what was only just made can take a moment to be known).
run() {
  local what=$1 i
  shift
  n=$((n + 1))
  printf '[%d] %s ...' $n "$what"
  for i in 1 2 3 4 5; do
    if OUT=$("$@" 2>"$T/err"); then printf ' ok\n'; return; fi
    [ $i = 5 ] || { printf ' again in 10 s ...'; sleep "${PAUSE:-10}"; }
  done
  printf ' no\n\nStopped. Show Claude this:\n%s\n' "$(cat "$T/err")"
  exit 1
}
P=$(gcloud config get-value project 2>/dev/null || true)
[ -n "$P" ] && [ "$P" != "(unset)" ] || { echo "Choose the drawing machine's project first (its name at the top of the page), then open Cloud Shell again."; exit 1; }
WHO=$NAME@$P.iam.gserviceaccount.com
echo "Project: $P"

if [ "${1:-}" = stop ]; then
  run "Looking for the helper and its tries" gcloud compute instances list --filter="name:($NAME $NAME-probe)" --format='value(name,zone.basename())'
  while read -r i z; do [ -z "$i" ] || run "Deleting $i" gcloud compute instances delete "$i" --zone="$z"; done <<<"$OUT"
  run "Looking for its identity" gcloud iam service-accounts list --filter="email=$WHO" --format='value(email)'
  if [ -n "$OUT" ]; then
    run "Taking away its rights" gcloud projects remove-iam-policy-binding "$P" --member="serviceAccount:$WHO" --role="projects/$P/roles/strataSurvey" --condition=None --format=none
    run "Deleting its identity" gcloud iam service-accounts delete "$WHO"
  fi
  echo "Gone. The answers so far stay in the storage."
  exit
fi

run "Finding the results' storage" gcloud storage buckets list --filter='labels.for=strata-render' --format='value(name)'
B=$(head -1 <<<"$OUT")
[ -n "$B" ] || { echo "The drawing machine's storage is not in this project. Is $P the right one?"; exit 1; }
run "Is it running already?" gcloud compute instances list --filter="name=$NAME" --format='value(name)'
[ -z "$OUT" ] || { echo "It is running already. Nothing more to do."; exit; }
run "Fetching what the helper does" curl -fsSL "$RAW/machine/survey.sh" -o "$T/survey.sh"

# The helper's own identity: it may look, make and delete machines here, and add files to that storage.
run "Looking for its identity" gcloud iam service-accounts list --filter="email=$WHO" --format='value(email)'
[ -n "$OUT" ] || run "Making it" gcloud iam service-accounts create $NAME --display-name="Strata: which cards are free"
MAY=compute.acceleratorTypes.list,compute.machineTypes.list,compute.machineTypes.get,compute.zones.list,compute.zones.get,compute.regions.get,compute.projects.get,compute.zoneOperations.get,compute.instances.create,compute.instances.delete,compute.instances.get,compute.instances.list,compute.instances.setMetadata,compute.disks.create,compute.subnetworks.use,compute.networks.get
run "Looking for its role" gcloud iam roles list --project="$P" --show-deleted --filter='name~strataSurvey$' --format='value(name,deleted)'
case $OUT in
  "") run "Making it" gcloud iam roles create strataSurvey --project="$P" --title="Strata survey" --permissions=$MAY ;;
  *True*) run "Bringing it back" gcloud iam roles undelete strataSurvey --project="$P" ;;&
  *) run "Setting it" gcloud iam roles update strataSurvey --project="$P" --permissions=$MAY ;;
esac
run "Giving it that role" gcloud projects add-iam-policy-binding "$P" --member="serviceAccount:$WHO" --role="projects/$P/roles/strataSurvey" --condition=None --format=none
run "Letting it add files to the storage" gcloud storage buckets add-iam-policy-binding "gs://$B" --member="serviceAccount:$WHO" --role=roles/storage.objectCreator
# (Whatever goes wrong, Google itself deletes the helper after 30 hours, and each try after 5 minutes.)
run "Making the helper" gcloud compute instances create $NAME --zone=$ZONE --machine-type=e2-small --image-family=debian-12 --image-project=debian-cloud \
  --boot-disk-size=10GB --boot-disk-type=pd-standard --max-run-duration=30h --instance-termination-action=DELETE \
  --service-account="$WHO" --scopes=cloud-platform --metadata="strata-bucket=$B" --metadata-from-file=startup-script="$T/survey.sh"
printf '\nDone. It asks for a day by itself, then deletes itself. You can close this, and Claude reads the answers.\n'

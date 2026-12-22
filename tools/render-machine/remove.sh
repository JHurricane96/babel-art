#!/usr/bin/env bash
# Takes away everything setup.sh made: the machine and its disk, the results, the machine's identity, the alert.
set -uo pipefail
export CLOUDSDK_CORE_DISABLE_PROMPTS=1
P=$(gcloud config get-value project 2>/dev/null)
echo "This deletes the machine strata-render, its disk, all its results and Claude's key from the project $P."
read -rp "Type yes to go on: " a
[ "$a" = yes ] || exit 1
Z=$(gcloud compute instances list --filter='name=strata-render' --format='value(zone)')
[ -n "$Z" ] && gcloud compute instances delete strata-render --zone="$Z"
for B in $(gcloud storage buckets list --filter='labels.for=strata-render' --format='value(name)'); do gcloud storage rm -r "gs://$B"; done
gcloud iam service-accounts delete "strata-render@$P.iam.gserviceaccount.com"
gcloud iam service-accounts delete "strata-switch@$P.iam.gserviceaccount.com"
gcloud iam roles delete strataSwitch --project="$P" >/dev/null
BILL=$(gcloud billing projects describe "$P" --format='value(billingAccountName)' | sed 's#.*/##')
for N in $(gcloud billing budgets list --billing-account="$BILL" --filter='displayName=strata-render' --format='value(name)'); do gcloud billing budgets delete "$N"; done
left=$(gcloud compute instances list --filter='name=strata-render' --format='value(name)' && gcloud compute disks list --filter='name=strata-render' --format='value(name)' && gcloud storage buckets list --filter='labels.for=strata-render' --format='value(name)') || left="(could not look)"
if [ -z "$left" ]; then echo "Gone. Nothing is left that costs anything."; else echo "Still there: $left. Run this again, or delete it at https://console.cloud.google.com/compute/instances?project=$P"; fi

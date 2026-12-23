#!/usr/bin/env bash
# What the machine of ../cores.sh does when it starts: installs what filming in software needs, films (cores.mjs), and
# deletes itself. Google deletes it after 70 minutes anyway.
PLAYWRIGHT=1.63.0 # the version these scripts are written with
FILMS=0571de5     # the state of the concept art branch that is filmed: always the same
DIR=/srv/strata
exec > >(tee -a /var/log/strata.log) 2>&1
echo "== start $(date -u +%FT%TZ)"
google() { curl -fs -H 'Metadata-Flavor: Google' "http://metadata.google.internal/computeMetadata/v1/$1"; }
B=$(google instance/attributes/strata-bucket) BRANCH=$(google instance/attributes/strata-branch) REPO=$(google instance/attributes/strata-repo)
token() { google instance/service-accounts/default/token | sed 's/.*"access_token":"\([^"]*\)".*/\1/'; }
end() {
  echo "== end $(date -u +%FT%TZ)"
  sleep 1
  tail -c 60000 /var/log/strata.log | curl -fsS -o /dev/null -X POST -H "Authorization: Bearer $(token)" -H 'Content-Type: text/plain; charset=utf-8' --data-binary @- "https://storage.googleapis.com/upload/storage/v1/b/$B/o?uploadType=media&name=cores%2Fmachine.log"
  for _ in 1 2 3; do
    curl -fsS -o /dev/null -X DELETE -H "Authorization: Bearer $(token)" "https://compute.googleapis.com/compute/v1/projects/$(google project/project-id)/zones/$(google instance/zone | sed 's#.*/##')/instances/$(google instance/name)" && break
    sleep 20
  done
}
trap end EXIT
as() { sudo -H -u strata "$@"; }
export DEBIAN_FRONTEND=noninteractive
(
  set -ex
  apt-get update -q
  apt-get install -yq ffmpeg git curl libegl-mesa0 libegl1 libgl1-mesa-dri
  cd /tmp
  node=$(curl -fsSL https://nodejs.org/dist/latest-v22.x/SHASUMS256.txt | grep linux-x64.tar.gz)
  curl -fsSLO "https://nodejs.org/dist/latest-v22.x/${node##* }"
  echo "$node" | sha256sum -c
  tar -xzf "${node##* }" -C /usr/local --strip-components=1
  id strata || useradd --system --create-home --home-dir $DIR --shell /bin/bash strata
  chmod 755 $DIR
  as git clone -q --branch "$BRANCH" --single-branch "$REPO" $DIR/tools
  as git clone -q --branch claude/strata-concept-art --single-branch "$REPO" $DIR/films
  as git -C $DIR/films checkout -q $FILMS
  cd $DIR/films
  as npm ci --no-audit --no-fund
  npm install -g "playwright@$PLAYWRIGHT"
  playwright install-deps chromium
  as playwright install chromium
  touch $DIR/ready
)
[ -f $DIR/ready ] || { echo "setting up failed"; exit 1; }
echo "== ready $(date -u +%FT%TZ)"
as env NODE_PATH="$(npm root -g)" STAGE_ROOT=$DIR/films STRATA_BUCKET="$B" STRATA_MINUTES=55 node $DIR/tools/tools/render-machine/machine/cores.mjs

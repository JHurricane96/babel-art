#!/usr/bin/env bash
# Runs on the drawing machine at every start (setup.sh gives it to Google). The first time it installs the
# graphics driver and what drawing needs; every time it then runs runner.mjs, which does the work.
# Whatever goes wrong, the machine is off again six hours after it was turned on (or as many as setup.sh was given).
shutdown -h +360 "six hours are up"
PLAYWRIGHT=1.63.0 # the version these scripts are written with
DIR=/srv/strata
exec > >(tee -a /var/log/strata.log) 2>&1
echo "== start $(date -u +%FT%TZ)"
google() { curl -fs -H 'Metadata-Flavor: Google' "http://metadata.google.internal/computeMetadata/v1/instance/$1"; }
B=$(google attributes/strata-bucket) BRANCH=$(google attributes/strata-branch) REPO=$(google attributes/strata-repo)
LONG=$(google attributes/strata-long) IDLE=$(google attributes/strata-idle)
[[ $LONG =~ ^[0-9]+$ ]] && [ "$LONG" -le 24 ] && [ "$LONG" -ne 6 ] && shutdown -c && shutdown -h +$((LONG * 60)) "$LONG hours are up"
[[ $IDLE =~ ^[0-9]+$ ]] || IDLE=30
as() { sudo -H -u strata "$@"; }
# Tell what happened, even when nothing else works yet.
tell() {
  local t
  t=$(google service-accounts/default/token | sed 's/.*"access_token":"\([^"]*\)".*/\1/')
  tail -c 60000 /var/log/strata.log | curl -fsS -o /dev/null -X POST -H "Authorization: Bearer $t" -H 'Content-Type: text/plain; charset=utf-8' -H 'Cache-Control: no-store' --data-binary @- "https://storage.googleapis.com/upload/storage/v1/b/$B/o?uploadType=media&name=machine.log"
}
trap 'sleep 1; tell' EXIT
# The month's allowance: counts the minutes it is on, and turns it off when they are used up. Only this script,
# which the owner gave the machine, can change that: the work itself does not run as root.
cat >/usr/local/sbin/strata-hours <<'COUNT'
#!/usr/bin/env bash
f=/var/lib/strata-minutes
while :; do
  now=$(date -u +%Y-%m) month= n=0
  read -r month n 2>/dev/null <$f
  [ "$month" = "$now" ] || n=0
  echo "$now $((n + 1))" >$f
  [ "$n" -lt $(($1 * 60)) ] || poweroff
  sleep 60
done
COUNT
chmod +x /usr/local/sbin/strata-hours
systemd-run --unit=strata-hours /usr/local/sbin/strata-hours "$(google attributes/strata-hours)"
echo "minutes used this month: $(cat /var/lib/strata-minutes 2>/dev/null)"
CARD=$(grep -l 0x10de /sys/bus/pci/devices/*/vendor 2>/dev/null | head -1) # (NVIDIA's number)
if [ ! -f $DIR/ready ]; then
  export DEBIAN_FRONTEND=noninteractive
  (
    set -ex
    apt-get update -q
    apt-get install -yq ffmpeg git curl
    [ -z "$CARD" ] || apt-get install -yq linux-modules-nvidia-580-server-gcp nvidia-driver-580-server vulkan-tools
    cd /tmp
    node=$(curl -fsSL https://nodejs.org/dist/latest-v22.x/SHASUMS256.txt | grep linux-x64.tar.gz)
    curl -fsSLO "https://nodejs.org/dist/latest-v22.x/${node##* }"
    echo "$node" | sha256sum -c
    tar -xzf "${node##* }" -C /usr/local --strip-components=1
    id strata || useradd --system --create-home --home-dir $DIR --shell /bin/bash --groups video,render strata
    chmod 755 $DIR
    [ -d $DIR/babel-art ] || as git clone -q --branch "$BRANCH" --single-branch "$REPO" $DIR/babel-art
    cd $DIR/babel-art
    as npm ci --no-audit --no-fund
    npm install -g "playwright@$PLAYWRIGHT"
    playwright install-deps chromium
    as playwright install chromium
    touch $DIR/ready
  )
  [ -f $DIR/ready ] || { echo "setting up failed; turning off in ten minutes"; shutdown -h +10; exit 1; }
  # The driver comes with a newer kernel than the one that is running now, as a rule.
  [ -z "$CARD" ] || modprobe nvidia || { echo "starting again, for the driver"; sleep 1; tell; reboot; exit; }
fi
echo "processors: $(nproc); card: ${CARD:-none}"
[ -z "$CARD" ] || { nvidia-smi -pm 1 >/dev/null; nvidia-smi --query-gpu=name,driver_version --format=csv,noheader; vulkaninfo --summary 2>/dev/null | grep -E "deviceName|driverInfo"; }
cat >/etc/systemd/system/strata.service <<UNIT
[Service]
User=strata
WorkingDirectory=$DIR/babel-art
Environment=HOME=$DIR NODE_PATH=$(npm root -g) STRATA_BUCKET=$B STRATA_BRANCH=$BRANCH STRATA_IDLE=$((IDLE * 60000))${CARD:+ VISTA_GL=egl}
ExecStart=/usr/local/bin/node tools/render-machine/machine/runner.mjs
ExecStopPost=+/bin/sh -c 'if [ "\$EXIT_STATUS" = 0 ]; then systemctl poweroff; fi'
Restart=on-failure
RestartSec=20
UNIT
systemctl daemon-reload
systemctl restart strata
echo "== up $(date -u +%FT%TZ)"

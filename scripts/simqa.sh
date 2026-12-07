#!/usr/bin/env bash
# Simulator QA screenshots for 2 Patti (iPhone SE, 6.9" and 6.5"). Not used for store upload.
set -uo pipefail
APP="$1"; OUT="$GITHUB_WORKSPACE/simqa-out"; mkdir -p "$OUT"
BID=com.samayvashsht.twopatti
RT="$(xcrun simctl list runtimes -j | python3 -c "import json,sys;r=[x for x in json.load(sys.stdin)['runtimes'] if x['platform']=='iOS' and x['isAvailable']];print(r[-1]['identifier'])")"
echo "Runtime $RT"; xcrun simctl list devicetypes | grep -i -E "iphone (se|1[1-7])" || true
pick() { for t in "$@"; do if xcrun simctl list devicetypes | grep -q "($t)"; then echo "$t"; return; fi; done; }
SE="$(pick com.apple.CoreSimulator.SimDeviceType.iPhone-SE-3rd-generation com.apple.CoreSimulator.SimDeviceType.iPhone-16e com.apple.CoreSimulator.SimDeviceType.iPhone-17e)"
PM="$(pick com.apple.CoreSimulator.SimDeviceType.iPhone-17-Pro-Max com.apple.CoreSimulator.SimDeviceType.iPhone-16-Pro-Max)"
P65="$(pick com.apple.CoreSimulator.SimDeviceType.iPhone-11-Pro-Max com.apple.CoreSimulator.SimDeviceType.iPhone-XS-Max com.apple.CoreSimulator.SimDeviceType.iPhone-14-Plus)"
ROUTES="age-gate onboarding paywall index table settings stats rules tutorial"
for pair in "se:$SE" "6.9:$PM" "6.5:$P65"; do
  name="${pair%%:*}"; type="${pair#*:}"; [ -z "$type" ] && { echo "no device type for $name"; continue; }
  UDID="$(xcrun simctl create "qa-$name" "$type" "$RT")"; xcrun simctl boot "$UDID"; xcrun simctl bootstatus "$UDID" -b
  xcrun simctl status_bar "$UDID" override --time 9:41 --batteryState charged --batteryLevel 100 --cellularBars 4 --wifiBars 3 || true
  xcrun simctl install "$UDID" "$APP"; mkdir -p "$OUT/$name"
  xcrun simctl launch "$UDID" "$BID"; sleep 12
  xcrun simctl io "$UDID" screenshot "$OUT/$name/00-launch.png"
  i=1; for r in $ROUTES; do
    xcrun simctl openurl "$UDID" "twopatti://$r" || true; sleep 5
    xcrun simctl io "$UDID" screenshot "$OUT/$name/$(printf %02d $i)-$r.png"; i=$((i+1))
  done
  # crash check: app still running
  xcrun simctl spawn "$UDID" launchctl list | grep -i twopatti > "$OUT/$name/process.txt" || echo "APP NOT RUNNING" > "$OUT/$name/process.txt"
  # delete + reinstall (fresh install) then cold launch
  xcrun simctl uninstall "$UDID" "$BID"; xcrun simctl install "$UDID" "$APP"; xcrun simctl launch "$UDID" "$BID"; sleep 10
  xcrun simctl io "$UDID" screenshot "$OUT/$name/90-reinstall-launch.png"
  xcrun simctl shutdown "$UDID"
done
find "$OUT" -name '*.png' -exec sips -g pixelWidth -g pixelHeight {} \; > "$OUT/sizes.txt"
ls -R "$OUT"

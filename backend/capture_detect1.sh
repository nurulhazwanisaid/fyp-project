#!/usr/bin/env bash
# capture_detect.sh (Safe Version)
# Puts adapter in monitor mode, captures Wi-Fi, runs evil twin detector,
# fixes SSIDs (hex -> normal), keeps reasons, and saves all results.

set -euo pipefail

PHY="wlan0"
MON_IF="${PHY}mon"
CAPTURE_SECONDS=60
OUT_DIR="$HOME/backend/dataset"
CSV_OUT="$OUT_DIR/live_capture_ssid.csv"
PCAP_OUT="$OUT_DIR/wifi_capture.pcap"
DETECTOR_PY="$HOME/backend/detect_evil_twin.py"
FIX_SSID_PY="$HOME/backend/fix_ssid_csv.py"
RESULTS_OUT="$OUT_DIR/results_evil_twin.csv"
RESULTS_CLEAN="$OUT_DIR/results_evil_twin.cleaned.csv"
VENV_ACTIVATE="$HOME/backend/venv/bin/activate"

mkdir -p "$OUT_DIR"
sudo chown $USER:$USER "$OUT_DIR" || true
sudo chmod 755 "$OUT_DIR"

echo "Stopping interfering services and starting monitor mode on $PHY..."
sudo airmon-ng check kill || true
sudo airmon-ng start "$PHY"
sleep 1

echo "Confirming monitor interface:"
iwconfig || true
echo "Using monitor interface: $MON_IF"

echo "Starting tshark capture for ${CAPTURE_SECONDS}s..."
sudo timeout "${CAPTURE_SECONDS}s" tshark -i "$MON_IF" -w "$PCAP_OUT"
sudo tshark -r "$PCAP_OUT" -Y "wlan.fc.type_subtype == 8" \
 -T fields -E header=y -E separator=, \
 -e frame.time_epoch -e wlan.bssid -e wlan.ssid -e wlan_radio.signal_dbm \
 > "$CSV_OUT"

echo "Capture finished. CSV saved to: $CSV_OUT"
echo "PCAP saved to: $PCAP_OUT"

echo "Stopping monitor mode and restoring NetworkManager..."
sudo airmon-ng stop "$MON_IF" || true
sudo systemctl restart NetworkManager || true
sleep 1

# Activate venv and run detector
if [ ! -f "$VENV_ACTIVATE" ]; then
  echo "WARNING: venv activate file not found!"
  echo "Please edit script to point VENV_ACTIVATE to your venv."
else
  echo "Activating venv and running evil-twin detector..."
  source "$VENV_ACTIVATE"

  # Run detector
  python3 "$DETECTOR_PY" "$CSV_OUT" "$RESULTS_OUT"
  echo "Detector run complete. Results at: $RESULTS_OUT"

  # Run fix_ssid_csv.py to decode hex & preserve reasons
  python3 "$FIX_SSID_PY" "$RESULTS_OUT" "$RESULTS_CLEAN"
  echo "Cleaned SSID results saved at: $RESULTS_CLEAN"

  deactivate || true
fi

echo "All done ✅"

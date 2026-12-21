#!/usr/bin/env bash
# capture_detect.sh
# Usage: ./capture_detect.sh
# This script:
#  - Puts the adapter into monitor mode
#  - Runs a timed tshark capture that writes a PCAP and CSV with SSID+BSSID
#  - Stops monitor mode and restarts NetworkManager
#  - Activates the venv and runs the evil twin detector python script
# - Runs SSID fixer to decode SSIDs and preserve verdict/reasons
# - Saves cleaned results to ~/backend/results/results_evil_twin.cleaned.csv

set -euo pipefail

# ---------- EDIT THESE ----------
PHY="wlan0"                       # physical wifi interface (e.g., wlan0).
MON_IF="${PHY}mon"                # expected monitor interface name after airmon-ng start
CAPTURE_SECONDS=60                # duration to capture (seconds)
OUT_DIR="$HOME/backend/dataset"   # place to store csv/pcap
CSV_OUT="$OUT_DIR/live_capture_ssid.csv"
PCAP_OUT="/tmp/wifi_capture.pcap" # must store in tmp to avoid permission problem
DETECTOR_PY="$HOME/backend/detect_evil_twin.py"   # path to the detector script
# FIXER_PY="$HOME/backend/fix_ssid_csv.py"           # path to the fixer script
RESULTS_DIR="$HOME/backend/results"
RESULTS_OUT="$RESULTS_DIR/results_evil_twin.csv"
RESULTS_CLEAN="$RESULTS_DIR/results_evil_twin.cleaned.csv"
VENV_ACTIVATE="$HOME/backend/venv/bin/activate"                # venv path 
# ---------------------------------

mkdir -p "$OUT_DIR"
mkdir -p "$RESULTS_DIR"

echo "Stopping interfering services and starting monitor mode on $PHY..."
# kill NetworkManager / wpa_supplicant temporarily (airmon-ng suggests this)
sudo airmon-ng check kill || true

echo "Starting monitor mode..."
sudo airmon-ng start "$PHY"
sleep 1

echo "Confirming monitor interface:"
iwconfig || true
echo "Using monitor interface: $MON_IF"

echo "Starting tshark capture for ${CAPTURE_SECONDS}s..."
# capture management frames (beacons/probe/auth/deauth) and export fields to CSV
sudo timeout "${CAPTURE_SECONDS}s" tshark -i "$MON_IF" -w "$PCAP_OUT"

tshark -r "$PCAP_OUT" -Y "wlan.fc.type_subtype == 8" \
 -T fields -E header=y -E separator=, \
 -e frame.time_epoch -e wlan.bssid -e wlan.ssid -e wlan_radio.signal_dbm \
 > "$CSV_OUT"

 echo "Capture finished. Converting PCAP -> CSV (beacons only)..."
# Convert PCAP -> CSV extracting beacon frames (subtype 8)
tshark -r "$PCAP_OUT" -Y "wlan.fc.type_subtype == 8" \
 -T fields -E header=y -E separator=, \
 -e frame.time_epoch -e wlan.bssid -e wlan.ssid -e wlan_radio.signal_dbm \
 > "$CSV_OUT" || {
   echo "Conversion failed or CSV empty; check $PCAP_OUT"
}

echo "Capture finished. CSV saved to: $CSV_OUT"
echo "PCAP saved to: $PCAP_OUT"

echo "Stopping monitor mode and restoring NetworkManager..."
sudo airmon-ng stop "$MON_IF" || true
sudo systemctl restart NetworkManager || true
sleep 1

# Make sure python venv exists
if [ ! -f "$VENV_ACTIVATE" ]; then
  echo "WARNING: venv activate file not found at $VENV_ACTIVATE"
  echo "Please edit script to point VENV_ACTIVATE to your venv, or run detector manually."
else
  echo "Activating venv and running evil-twin detector..."
  # shellcheck disable=SC1090
  source "$VENV_ACTIVATE"
  # run detector
  python3 "$DETECTOR_PY" "$CSV_OUT" "$RESULTS_OUT"
  # Run fixer to decode SSIDs & keep verdict/reasons -> writes $RESULTS_CLEAN
  if [ -f fix_ssid_csv ]; then
    python3 fix_ssid_csv "$RESULTS_OUT" "$RESULTS_CLEAN"
    echo "Cleaned results written to: $RESULTS_CLEAN"
  else
    echo "Fixer script not found at $FIXER_PY — skipping SSID decode step."
    echo "Raw results at: $RESULTS_OUT"
  fi

  deactivate || true

  echo "Done. Results (clean): $RESULTS_CLEAN"

# live_sniffer.py
# sudo python3 live_sniffer.py
# Requires: pip install scapy

from scapy.all import sniff
from scapy.layers.dot11 import Dot11, Dot11Deauth, Dot11Disas, Dot11Elt
from collections import defaultdict, deque
import time

INTERFACE = "wlan0mon"  # change to your monitor-mode interface
DEAUTH_WINDOW_SECONDS = 10
DEAUTH_THRESHOLD = 5
EVIL_TWIN_SSID_BSSID_THRESHOLD = 2

deauth_timestamps = defaultdict(lambda: deque())
deauth_counts_total = defaultdict(int)
ssid_to_bssids = defaultdict(set)
bssid_to_ssids = defaultdict(set)

def handle_packet(p):
    ts = float(getattr(p, "time", time.time()))
    if not p.haslayer(Dot11):
        return
    dot = p[Dot11]
    src = dot.addr2
    bssid = dot.addr3 or src

    # Deauth / Disassociation
    if p.haslayer(Dot11Deauth) or p.haslayer(Dot11Disas):
        key = src or bssid or "unknown"
        dq = deauth_timestamps[key]
        dq.append(ts)
        deauth_counts_total[key] += 1
        while dq and (ts - dq[0]) > DEAUTH_WINDOW_SECONDS:
            dq.popleft()
        if len(dq) >= DEAUTH_THRESHOLD:
            print(f"[ALERT] Deauth/Disassoc flood detected from {key}: {len(dq)} in last {DEAUTH_WINDOW_SECONDS}s")

    # parse Dot11Elt to get SSID for beacon/probe
    if p.haslayer(Dot11Elt):
        elt = p.getlayer(Dot11Elt)
        while elt:
            try:
                if getattr(elt, "ID", None) == 0:
                    ssid = elt.info.decode(errors='ignore') if elt.info else ""
                    if ssid != "":
                        ssid_to_bssids[ssid].add(bssid)
                        bssid_to_ssids[bssid].add(ssid)
                        # check evil twin condition for this SSID
                        if len(ssid_to_bssids[ssid]) >= EVIL_TWIN_SSID_BSSID_THRESHOLD:
                            print(f"[ALERT] Evil Twin candidate: SSID '{ssid}' seen from BSSIDs {list(ssid_to_bssids[ssid])}")
                elt = elt.payload.getlayer(Dot11Elt)
            except Exception:
                break

def main():
    print(f"Starting live sniff on {INTERFACE} (monitor mode required). Run as root.")
    sniff(iface=INTERFACE, prn=handle_packet, store=0)

if __name__ == "__main__":
    main()

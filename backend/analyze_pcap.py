# analyze_pcap.py
# Usage: python analyze_pcap.py capture.pcap
# pip install scapy

from scapy.all import rdpcap
from scapy.layers.dot11 import Dot11, Dot11Deauth, Dot11Disas, Dot11ProbeReq, Dot11Elt
from collections import defaultdict, deque
import time, json, sys

# Tunables
DEAUTH_WINDOW_SECONDS = 10
DEAUTH_THRESHOLD = 5        # >= deauths in window considered suspicious
EVIL_TWIN_SSID_BSSID_THRESHOLD = 2  # same SSID seen from >= 2 distinct BSSIDs

def analyze_pcap(path):
    pkts = rdpcap(path)
    total_frames = len(pkts)

    # counters and collections
    deauth_timestamps = defaultdict(lambda: deque())  # keyed by source (addr2 or bssid)
    deauth_counts = defaultdict(int)

    ssid_to_bssids = defaultdict(set)  # SSID -> set(BSSID)
    bssid_to_ssids = defaultdict(set)  # BSSID -> set(SSID)
    beacon_counts = defaultdict(int)

    suspicious = []

    for p in pkts:
        ts = float(getattr(p, 'time', time.time()))
        if not p.haslayer(Dot11):
            continue
        dot = p[Dot11]
        src = dot.addr2
        bssid = dot.addr3 or src

        # Deauth or Disassociation frames
        if p.haslayer(Dot11Deauth) or p.haslayer(Dot11Disas):
            key = src or bssid or "unknown"
            dq = deauth_timestamps[key]
            dq.append(ts)
            deauth_counts[key] += 1
            # remove old timestamps
            while dq and (ts - dq[0]) > DEAUTH_WINDOW_SECONDS:
                dq.popleft()
            if len(dq) >= DEAUTH_THRESHOLD:
                suspicious.append({
                    "type": "deauth_flood",
                    "source": key,
                    "count_in_window": len(dq),
                    "window_seconds": DEAUTH_WINDOW_SECONDS,
                    "advice": "Possible deauthentication/disassociation flood."
                })

        # Look for SSID in management elements (Beacon/ProbeResp)
        # Dot11Elt ID 0 = SSID
        if p.haslayer(Dot11Elt):
            # iterate Dot11Elt elements to get SSID (scapy uses Dot11Elt linked list)
            elt = p.getlayer(Dot11Elt)
            while elt:
                try:
                    if getattr(elt, "ID", None) == 0:
                        ssid = elt.info.decode(errors='ignore') if elt.info else ""
                        if ssid != "":
                            ssid_to_bssids[ssid].add(bssid)
                            bssid_to_ssids[bssid].add(ssid)
                    # move to next
                    elt = elt.payload.getlayer(Dot11Elt)
                except Exception:
                    break
            # count beacons for fingerprinting
            if dot.subtype == 8:  # Beacon subtype
                beacon_counts[bssid] += 1

    # EVIL TWIN heuristic: same SSID advertised by multiple distinct BSSIDs
    for ssid, bssids in ssid_to_bssids.items():
        if ssid.strip() == "":
            continue
        if len(bssids) >= EVIL_TWIN_SSID_BSSID_THRESHOLD:
            suspicious.append({
                "type": "evil_twin_candidate",
                "ssid": ssid,
                "bssids": list(bssids),
                "count_bssids": len(bssids),
                "advice": "Same SSID seen from multiple BSSIDs — possible Evil Twin / spoofing. Verify BSSID and location."
            })

    verdict = "dangerous" if suspicious else "safe"
    return {
        "total_frames": total_frames,
        "deauth_counts": dict(deauth_counts),
        "beacon_counts_sample": dict(list(beacon_counts.items())[:50]),
        "ssid_to_bssids_sample": {k: list(v) for k, v in list(ssid_to_bssids.items())[:50]},
        "suspicious": suspicious,
        "verdict": verdict
    }

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python analyze_pcap.py capture.pcap")
        sys.exit(1)
    res = analyze_pcap(sys.argv[1])
    print(json.dumps(res, indent=2))

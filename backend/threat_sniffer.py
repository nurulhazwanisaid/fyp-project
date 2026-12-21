from scapy.all import *
import firebase_admin
from firebase_admin import credentials, firestore
import time
import threading
import hashlib

# ===== Firebase init (service account JSON) =====
cred = credentials.Certificate("D:\DEGREE\SEM 2025-2026-1\PSM2\FIREBASE ADMIN CREDENTIAL\public-wifi-security-scanner-firebase-adminsdk-fbsvc-7f94d3e7f3.json")
firebase_admin.initialize_app(cred)
db = firestore.client()

# ===== Config =====
IFACE = "wlan0mon"  # interface in monitor mode
OBSERVED_SSIDS = {}  # ssid -> set(bssids)

def push_event(event):
    # event: dict
    doc = db.collection("threatLogs").document()
    event['time'] = firestore.SERVER_TIMESTAMP
    doc.set(event)
    print("Pushed event:", event)

def handle_packet(pkt):
    # Deauth detection
    if pkt.haslayer(Dot11):
        dot11 = pkt[Dot11]
        # Deauthentication frame type=0, subtype=12
        if dot11.type == 0 and dot11.subtype == 12:
            event = {
                "attack_type": "deauth",
                "attacker_mac": dot11.addr2,
                "victim_mac": dot11.addr1,
                "bssid": dot11.addr3,
                "ssid": getattr(pkt.getlayer(Dot11Elt, type=0), "info", b"").decode(errors='ignore'),
            }
            push_event(event)
        # Beacon / Probe Response (AP info) -> detect same SSID with different BSSID = possible Evil Twin
        if dot11.type == 0 and dot11.subtype in (8,5):  # 8=Beacon, 5=Probe Response
            ssid_elt = pkt.getlayer(Dot11Elt, type=0)
            if ssid_elt:
                ssid = ssid_elt.info.decode(errors='ignore')
                bssid = dot11.addr2
                if ssid:
                    bssids = OBSERVED_SSIDS.setdefault(ssid, set())
                    if bssid not in bssids and len(bssids) > 0:
                        # same SSID but different BSSID -> possible Evil Twin / Rogue AP
                        event = {
                            "attack_type": "evil_twin_or_rogue_ap",
                            "ssid": ssid,
                            "bssid": bssid,
                            "known_bssids": list(bssids)[:5]
                        }
                        push_event(event)
                    bssids.add(bssid)
        # Optionally detect sudden MAC reuse frequency -> MAC spoofing heuristic
        # (Example: same MAC observed on different radios/locations quickly)
        # Implement advanced heuristics as needed.

def start_sniff():
    print("Starting sniff on", IFACE)
    sniff(iface=IFACE, prn=handle_packet, store=0)

if __name__ == "__main__":
    start_sniff()
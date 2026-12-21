# from pydivert import WinDivert
import firebase_admin
from firebase_admin import credentials, firestore
from firebase_config import db
import time
from datetime import datetime
from firewall import block_ip, block_mac, disconnect_wifi

cred = credentials.Certificate("/firebase/public-wifi-security-scanner-firebase-adminsdk-fbsvc-7f94d3e7f3.json")
if not firebase_admin._apps:
    firebase_admin.initialize_app(cred)
db = firestore.client()
# user = data.get("user")


def save_threat_log(ssid, mac, ip, attack_type, severity, status):
    db.collection("threatLogs").add({
        "ssid": ssid,
        "attacker_mac": mac,
        "attacker_ip": ip,
        "attack_type": attack_type,
        "actionTaken": "Auto mitigation",
        "severity": severity,   # e.g., "high", "medium", "low"
        "status": status,       # e.g., "detected", "disconnected"
        "time": firestore.SERVER_TIMESTAMP
    })
    
    
def save_blocked_device(mac, ip, reason):
    db.collection("blockList").add({
        "mac": mac,
        "ip": ip,
        "status": "Blocked",
        "blockMethod": "iptables",
        "reason": reason,
        "detectedAt": firestore.SERVER_TIMESTAMP
    })
    
def handle_attack(ssid, mac, ip, attack_type):
    try:
        severity = "High"
        
        #Block attacker
        block_ip(ip)
        block_mac(mac)
        
        # Auto disconnect Wi-Fi within 5 seconds
        print("[*] High severity threat detected. Disconnecting WiFi in 5 seconds...")
        time.sleep(5)
        disconnect_wifi()
        status = "Disconnected"

        # Save threat logs and blocked device
        save_threat_log(
            ssid=ssid,
            mac=mac,
            ip=ip,
            attack_type=attack_type,
            severity=severity,
            status=status
        )
        save_blocked_device(mac, ip, attack_type)

        print("[+] Attack handled and logged successfully")

    except Exception as e:
        print("[-] Error handling attack:", e)























# def load_blocklist():
#     docs = db.collection("users").document("user").collection("blockList").stream()
#     ips = set()
#     for d in docs:
#         data = d.to_dict()
#         ips.add(data.get("ip"))
#     return ips

# blocklist = load_blocklist()
# last_reload = time.time()

# with WinDivert("true") as w:
#     for pkt in w:
#         # reload every 30s
#         if time.time() - last_reload > 30:
#             blocklist = load_blocklist()
#             last_reload = time.time()
#         try:
#             if pkt.src_addr in blocklist or pkt.dst_addr in blocklist:
#                 # drop
#                 continue
#             w.send(pkt)
#         except Exception as e:
#             print("err", e)
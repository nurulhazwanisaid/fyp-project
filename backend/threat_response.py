from scapy.all import *
import firebase_admin
from firebase_admin import credentials, firestore, messaging
import time
from datetime import datetime
import os

# --- Configuration ---
CRED_PATH = "/home/kali/project/firebase/public-wifi-security-scanner-firebase-adminsdk-fbsvc-7f94d3e7f3.json"
INTERFACE = "wlan0" 

# --- Firebase Initialization ---
if not firebase_admin._apps:
    cred = credentials.Certificate(CRED_PATH)
    firebase_admin.initialize_app(cred)
db = firestore.client()

# --- Import firewall functions ---
try:
    from firewall import block_ip, block_mac, disconnect_wifi
except ImportError:
    def block_ip(ip): print(f"[Mock] Blocked IP: {ip}")
    def block_mac(mac): print(f"[Mock] Blocked MAC: {mac}")
    def disconnect_wifi(): print("[Mock] Wi-Fi Disconnected")

# --- Global State ---
known_networks = {} # Stores { BSSID: SSID }
processed_threats = set() 

# --- PUSH NOTI SYSTEM ---
def trigger_push_notification(attack_type, ssid):
    """Fetches user tokens and sends push alerts via FCM"""
    try:
        #  Fetch all users who have an FCM token
        users_ref = db.collection("users").where("fcmToken", "!=", "").stream()
        
        for user in users_ref:
            user_data = user.to_dict()
            registration_token = user_data.get("fcmToken")
            
            if registration_token:
                #  Construct the message
                message = messaging.Message(
                    notification=messaging.Notification(
                        title="🚨 Intrusion Alert!",
                        body=f"{attack_type} detected on {ssid}!",
                    ),
                    #  Add data for the PWA to handle redirection
                    data={
                        "click_action": "NOTIFICATION_CLICK", 
                        "status": "danger"
                    },
                    token=registration_token,
                )
                
                # Send
                response = messaging.send(message)
                print(f"[Push] Notification sent to {user.id}: {response}")

    except Exception as e:
        print(f"[Push] Error sending notification: {e}")

# --- RESPONSE SYSTEM ---
def handle_threat_response(bssid, attacker_mac, attacker_ip, attack_type, severity):
    # Try to find the SSID name associated with this BSSID from our memory
    # This ensures the 'ssid' field is never empty in the database
    ssid_name = known_networks.get(bssid, known_networks.get(attacker_mac, "Unknown Network"))

    # Unique ID to prevent spamming the database
    threat_id = f"{attacker_mac}_{attack_type}_{datetime.now().strftime('%Y%m%d%H%M')}"
    
    if threat_id in processed_threats:
        return 
    
    print(f"\n[!!!] ALERT: {attack_type} detected. SSID: {ssid_name}")

    #  IMMEDIATE FIREWALL DEFENSE
    if attacker_mac:
        block_mac(attacker_mac)
    if attacker_ip:
        block_ip(attacker_ip)

    #  DATA PREPARATION
    timestamp = firestore.SERVER_TIMESTAMP
    threat_data = {
        "ssid": ssid_name,
        "attacker_mac": attacker_mac,
        "attacker_ip": attacker_ip or "N/A",
        "attack_type": attack_type,
        "severity": severity,
        "status": "Dangerous", 
        "timestamp": timestamp,      
        "detected_at": timestamp,    
        "action_taken": "Attacker Blocked"
    }

    try:
        # LOG A: User Side
        db.collection("threatLogs").add(threat_data)

        # LOG B: Admin Side (Dashboard Card)
        db.collection("globalThreats").add(threat_data)

        # LOG C: Blocker List (Table in Blocker.jsx)
        db.collection("blockList").add({
            "ssid": ssid_name,
            "mac": attacker_mac,
            "ip": attacker_ip or "N/A",
            "status": "Blocked",
            "reason": attack_type,
            "detectedAt": timestamp
        })
        
        print(f"[+] Logging Success: SSID '{ssid_name}' included in all collections.")
        # --- TRIGGER NOTIFICATION ---
        trigger_push_notification(attack_type, ssid_name)
    except Exception as e:
        print(f"[!] Firestore Sync Error: {e}")

    processed_threats.add(threat_id)

# --- DETECTION SYSTEM ---
def packet_handler(packet):
    #  Update our BSSID -> SSID Map (Crucial for keeping SSID in logs)
    if packet.haslayer(Dot11Beacon):
        try:
            temp_ssid = packet[Dot11Elt].info.decode(errors="ignore")
            temp_bssid = packet[Dot11].addr2
            
            if temp_ssid:
                # Save this to memory so we know which SSID belongs to this MAC
                known_networks[temp_bssid] = temp_ssid

                # Check for Evil Twin
                # If we see an SSID we know, but the BSSID is different from the first one we saw
                if any(s == temp_ssid for b, s in known_networks.items()) and temp_bssid not in known_networks:
                     handle_threat_response(
                        bssid=temp_bssid,
                        attacker_mac=temp_bssid, 
                        attacker_ip=None,
                        attack_type="Evil Twin",
                        severity="High"
                    )
        except:
            pass

    # Check for Deauth/Disassoc Attacks
    elif packet.haslayer(Dot11Deauth) or packet.haslayer(Dot11Disas):
        target_bssid = packet.addr3 # The AP being attacked
        attacker_mac = packet.addr2 # The device sending the attack
        
        handle_threat_response(
            bssid=target_bssid,
            attacker_mac=attacker_mac,
            attacker_ip=None,
            attack_type="Deauth Attack",
            severity="High"
        )

# --- MAIN LOOP ---
def start_security_engine():
    print(f"[*] Security Engine Initializing on {INTERFACE}")
    
    # Critical Fix for Errno 100: Force the interface UP
    os.system(f"sudo ip link set {INTERFACE} up")
    
    print("[*] Monitoring Active. Every block entry will now include the SSID.")
    
    while True:
        try:
            sniff(iface=INTERFACE, prn=packet_handler, timeout=10, store=0)
        except Exception as e:
            print(f"[!] Engine Hiccup: {e}. Restarting interface...")
            os.system(f"sudo ip link set {INTERFACE} up")
            time.sleep(2)

if __name__ == "__main__":
    start_security_engine()
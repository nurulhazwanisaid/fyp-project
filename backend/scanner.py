from scapy.all import *
from threading import Thread
import time
import os

# --- Global State for Evil Twin Detection ---
# Stores { "SSID_NAME": "ORIGINAL_BSSID_MAC" }
known_networks = {} 

# --- HELPER: Channel Hopper (Fixed) ---
def change_channel(interface):
    # Only loop 1 to 11 (Safe for 100% of adapters)
    # If wifi card supports 5GHz, the kernel usually handles it, 
    # or can add specific 5GHz channels later.
    ch = 1
    while True:
        try:
            # use 'iw' instead of 'iwconfig' - it is much more reliable
            os.system(f"iw dev {interface} set channel {ch}")
            
            # Switch every 0.5s
            time.sleep(0.5)
            
            ch = ch + 1
            if ch > 11: # Reset after channel 11
                ch = 1
        except Exception as e:
            # If a channel fails, just keep going
            print(f"[DEBUG] Channel hop failed: {e}")
            continue

# --- HELPER: Encryption Check ---
def get_encryption_type(packet):
    """
    Simple check to see if network is Open or Encrypted based on Capability Info.
    """
    try:
        cap = packet.sprintf("{Dot11Beacon:%Dot11Beacon.cap%}")
        if "privacy" in cap:
            return "Encrypted"
        return "Open"
    except:
        return "Unknown"

# --- HELPER: Security Analysis ---
def analyze_security(ssid, bssid, encryption, attack_packets_count):
    """
    Determines if a network is Safe, Sus, or Dangerous.
    """
    status = "Safe"
    reasons = []

    #  Check for Active Attacks (Deauth/Disassoc)
    if attack_packets_count > 0:
        status = "Dangerous"
        reasons.append(f"Active Attack Detected ({attack_packets_count} deauth frames)")

    #  Check for Evil Twin (BSSID Spoofing/Mismatch)
    if ssid in known_networks:
        first_bssid = known_networks[ssid]
        if first_bssid != bssid:
            status = "Sus"
            reasons.append(f"Possible Evil Twin! (BSSID changed from {first_bssid})")
    else:
        if ssid: 
            known_networks[ssid] = bssid

    #  Check for Insecure Configuration
    if encryption == "Open":
        if status != "Dangerous": status = "Sus"
        reasons.append("Open Network (No Encryption)")

    return status, reasons

# --- MAIN SCAN FUNCTION ---
def wifi_scan(interface="wlan0", timeout=10):
    """
    Scans for 'timeout' seconds and returns a LIST of results.
    Does NOT connect to Firebase.
    """
    scanned_data = {} 
    attack_log = {} 

    # Start Channel Hopping in Background
    print(f"[*] Starting Channel Hopper on {interface}...")
    hopper = Thread(target=change_channel, args=(interface,))
    hopper.daemon = True
    hopper.start()

    def handler(packet):
        # --- 1. Beacon Frames ---
        if packet.haslayer(Dot11Beacon):
            bssid = packet[Dot11].addr2
            try:
                ssid = packet[Dot11Elt].info.decode(errors="ignore")
            except:
                ssid = ""
            
            # Get Signal Strength (RSSI)
            try:
                # Scapy sometimes hides RSSI in 'not_decoded'
                extra = packet.not_decoded
                rssi = -(256 - ord(extra[-4:-3]))
            except:
                # Fallback if specific hardware header missing
                rssi = -100

            encryption = get_encryption_type(packet)

            # Filter out empty SSIDs (Hidden networks)
            if ssid and bssid not in scanned_data:
                scanned_data[bssid] = {
                    "ssid": ssid,
                    "bssid": bssid,
                    "signal": f"{rssi} dBm",
                    "encryption": encryption
                }
                # DEBUG PRINT: Verify we actually see something
                print(f"[DEBUG] Found: {ssid} ({bssid})")

        # --- 2. Attack Frames ---
        elif packet.haslayer(Dot11Deauth) or packet.haslayer(Dot11Disas):
            target_bssid = packet.addr2 
            if target_bssid:
                if target_bssid not in attack_log:
                    attack_log[target_bssid] = 0
                attack_log[target_bssid] += 1

    # Start Sniffing
    print(f"[*] Sniffing {interface} for {timeout}s...")
    sniff(iface=interface, prn=handler, timeout=timeout, store=0)

    # --- Post-Processing ---
    final_results = []
    
    for bssid, data in scanned_data.items():
        attacks = attack_log.get(bssid, 0)
        status, reasons = analyze_security(data["ssid"], bssid, data["encryption"], attacks)

        final_results.append({
            "ssid": data["ssid"],
            "bssid": data["bssid"],
            "signal": data["signal"],
            "encryption": data["encryption"],
            "status": status,
            "alerts": reasons,
            "attack_frames_detected": attacks
        })

    print(f"[+] Scan Complete. Found {len(final_results)} networks.")
    return final_results

# ==========================================
# ONLY RUNS IF YOU RUN THIS FILE DIRECTLY
# ==========================================
if __name__ == "__main__":
    import firebase_admin
    from firebase_admin import firestore, credentials

    # Only initialize Firebase here, so it doesn't conflict with app.py
    CRED_PATH = "/home/kali/project/firebase/public-wifi-security-scanner-firebase-adminsdk-fbsvc-7f94d3e7f3.json"
    cred = credentials.Certificate(CRED_PATH)
    firebase_admin.initialize_app(cred)
    db = firestore.client()

    print("[*] Running Standalone Scanner Mode...")
    
    while True:
        # NOTE: interface is set to 'wlan0' by default in the function definition above
        results = wifi_scan(timeout=10)
        
        if results:
            print(f"[+] Found {len(results)} networks. Updating Global Inventory...")
            
            # Use a Batch write for performance
            batch = db.batch()
            
            for net in results:
                # We use the BSSID (MAC Address) as the unique Document ID
                doc_ref = db.collection("globalWifiList").document(net['bssid'])
                
                # Prepare data
                doc_data = {
                    "ssid": net['ssid'],
                    "bssid": net['bssid'],
                    "signal": net['signal'],
                    "encryption": net['encryption'],
                    "lastSeen": firestore.SERVER_TIMESTAMP # Update time every scan
                }
                
                # 'merge=True' ensures we DON'T delete the 'status' or 'verifiedAt' 
                # fields if the Admin has already verified this network.
                batch.set(doc_ref, doc_data, merge=True)

            try:
                batch.commit()
                print(f"[+] Inventory updated successfully.")
            except Exception as e:
                print(f"[!] Firestore Batch Error: {e}")
















# from scapy.all import *
# import firebase_admin
# from firebase_admin import firestore, initialize_app, credentials
# import time

# cred = credentials.Certificate("/home/kali/project/firebase/public-wifi-security-scanner-firebase-adminsdk-fbsvc-7f94d3e7f3.json")
# firebase_admin.initialize_app(cred)

# db = firestore.client()

# def wifi_scan(interface="wlan0", timeout=8):
#     results = []
#     seen = set()

#     def handler(packet):
#         if packet.haslayer(Dot11Beacon):
#             bssid = packet[Dot11].addr2
#             if bssid in seen:
#                 return
#             seen.add(bssid)

#             ssid = packet[Dot11Elt].info.decode(errors="ignore")
#             signal = getattr(packet, "dBm_AntSignal", None)

#             results.append({
#                 "ssid": ssid,
#                 "bssid": bssid,
#                 "signal": signal
#             })

#     sniff(iface=interface, prn=handler, timeout=timeout, store=0)
#     return results


# if __name__ == "__main__":
#     while True:
#         print("[*] Scanning Wi-Fi...")
#         results = wifi_scan()

#         if results:
#             try:
#                 # Adding a timeout argument to the call
#                 db.collection("globalWifiList").add({
#                     "results": results,
#                     "timestamp": firestore.SERVER_TIMESTAMP
#                 }, timeout=90) # Increase timeout to 30 seconds
#                 print(f"[+] Stored {len(results)} networks")
#             except Exception as e:
#                 print(f"[!] Firestore Error: {e}")
#         else:
#             print("[!] No networks found to upload.")

#         print("[*] Waiting for next scan...")
#         time.sleep(30)


































































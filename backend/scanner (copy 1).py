from scapy.all import *
import firebase_admin
from firebase_admin import firestore, initialize_app, credentials
import time

cred = credentials.Certificate("/home/kali/project/firebase/public-wifi-security-scanner-firebase-adminsdk-fbsvc-7f94d3e7f3.json")
firebase_admin.initialize_app(cred)

db = firestore.client()

def wifi_scan(interface="wlan0mon", timeout=8):
    results = []
    seen = set()

    def handler(packet):
        if packet.haslayer(Dot11Beacon):
            bssid = packet[Dot11].addr2
            if bssid in seen:
                return
            seen.add(bssid)

            ssid = packet[Dot11Elt].info.decode(errors="ignore")
            signal = getattr(packet, "dBm_AntSignal", None)

            results.append({
                "ssid": ssid,
                "bssid": bssid,
                "signal": signal
            })

    sniff(iface=interface, prn=handler, timeout=timeout, store=0)
    return results


if __name__ == "__main__":
    while True:
        print("[*] Scanning Wi-Fi...")
        results = wifi_scan()

        if results:
            try:
                # Adding a timeout argument to the call
                db.collection("globalWifiList").add({
                    "results": results,
                    "timestamp": firestore.SERVER_TIMESTAMP
                }, timeout=90) # Increase timeout to 30 seconds
                print(f"[+] Stored {len(results)} networks")
            except Exception as e:
                print(f"[!] Firestore Error: {e}")
        else:
            print("[!] No networks found to upload.")

        print("[*] Waiting for next scan...")
        time.sleep(30)



































































# from scapy.all import *
# from threading import Thread
# import pandas
# import time
# import os

# # initialize the networks dataframe that will contain all access points nearby
# networks = pandas.DataFrame(columns=["BSSID", "SSID", "dBm_Signal", "Channel", "Crypto"])
# # set the index BSSID (MAC address of the AP)
# networks.set_index("BSSID", inplace=True)

# def callback(packet):
#     if packet.haslayer(Dot11Beacon):
#         # extract the MAC address of the network
#         bssid = packet[Dot11].addr2
#         # get the name of it
#         ssid = packet[Dot11Elt].info.decode()
#         try:
#             dbm_signal = packet.dBm_AntSignal
#         except:
#             dbm_signal = "N/A"
#         # extract network stats
#         stats = packet[Dot11Beacon].network_stats()
#         # get the channel of the AP
#         channel = stats.get("channel")
#         # get the crypto
#         crypto = stats.get("crypto")
#         networks.loc[bssid] = (ssid, dbm_signal, channel, crypto)


# def print_all():
#     while True:
#         os.system("clear")
#         print(networks)
#         time.sleep(0.5)


# def change_channel():
#     ch = 1
#     while True:
#         os.system(f"iwconfig {interface} channel {ch}")
#         # switch channel from 1 to 14 each 0.5s
#         ch = ch % 14 + 1
#         time.sleep(0.5)

# def wifi_scanner(interface):
#     print(f"Scanning for Wi-Fi networks on interface: {interface}...")
#     # Sniff for beacon frames (management frames with subtype 8)
#     sniff(iface=interface, prn=lambda p: process_beacon_frame(p), store=0, timeout=10)

# def process_beacon_frame(packet):
#     if packet.haslayer(Dot11Beacon):
#         bssid = packet[Dot11].addr2
#         ssid = packet[Dot11Elt].info.decode()
#         try:
#             signal = packet.dBm_AntSignal
#         except AttributeError:
#             signal = "N/A"
        
#         print(f"SSID: {ssid}, BSSID: {bssid}, Signal: {signal} dBm")

# # if __name__ == "__main__":

# if __name__ == "__main__":
#     wifi_scanner("wlan0") 
#     # interface name, check using iwconfig
#     interface = "wlan0"
#     # start the thread that prints all the networks
#     printer = Thread(target=print_all)
#     printer.daemon = True
#     printer.start()
#     # start the channel changer
#     channel_changer = Thread(target=change_channel)
#     channel_changer.daemon = True
#     channel_changer.start()
#     # start sniffing
#     sniff(prn=callback, iface=interface)










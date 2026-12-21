import subprocess

# Block an IP address using iptables
def block_ip(ip):
    if not ip or ip == "N/A":
        return
    try:
        print(f"[*] Firewall: Blocking IP {ip}...")
        subprocess.run(
            ["sudo", "iptables", "-A", "INPUT", "-s", ip, "-j", "DROP"],
            check=True
        )
    except subprocess.CalledProcessError as e:
        print(f"[!] Failed to block IP {ip}: {e}")

# Block a MAC address using iptables
def block_mac(mac):
    if not mac:
        return
    try:
        print(f"[*] Firewall: Blocking MAC {mac}...")
        subprocess.run(
            ["sudo", "iptables", "-A", "INPUT", "-m", "mac", "--mac-source", mac, "-j", "DROP"],
            check=True
        )
    except subprocess.CalledProcessError as e:
        print(f"[!] Failed to block MAC {mac}: {e}")
 
# Disconnect from Wi-Fi using nmcli   
def disconnect_wifi(interface="wlan0"):
    try:
        print(f"[*] Firewall: Disconnecting interface {interface}...")
        # We use 'device disconnect' to drop the specific connection
        subprocess.run(
            ["sudo", "nmcli", "device", "disconnect", interface],
            check=True
        )
    except subprocess.CalledProcessError:
        print(f"[!] Could not disconnect {interface}. Trying to kill Wi-Fi radio...")
        # Fallback: If specific disconnect fails, kill the radio safely
        try:
            subprocess.run(["sudo", "nmcli", "radio", "wifi", "off"], check=True)
            subprocess.run(["sudo", "nmcli", "radio", "wifi", "on"], check=True)
        except Exception as e:
            print(f"[!] Critical: Unable to disconnect Wi-Fi. {e}")
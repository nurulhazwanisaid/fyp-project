import sys
import datetime
import subprocess
import os
import signal
from flask import Flask, jsonify, request
from flask_cors import CORS
from firebase_admin import credentials, firestore, initialize_app
import firebase_admin

# --- IMPORT SCANNER ---
try:
    from scanner import wifi_scan
except ImportError:
    print("[!] Warning: scanner.py not found.")
    def wifi_scan(interface, timeout): return [] # Fallback

app = Flask(__name__)
CORS(app, resources={r"/*": {"origins": "http://localhost:3000"}}, supports_credentials=True)

# --- CONFIGURATION ---
# Global variable to store the Threat Monitor Process ID
monitor_process = None

# Firebase Setup
cred = credentials.Certificate("/home/kali/project/firebase/public-wifi-security-scanner-firebase-adminsdk-fbsvc-7f94d3e7f3.json")
if not firebase_admin._apps:
    firebase_admin.initialize_app(cred)
db = firestore.client()

# ==============================================================================
# WI-FI SCANNING ENDPOINT (On-Demand)
# ==============================================================================
@app.route('/scan_wifi', methods=['POST'])
def handle_wifi_scan():
    data = request.json or {}
    user_id = data.get("user")
    
    print(f"[*] Starting 10s Wi-Fi Scan for user: {user_id}")

    try:
        scan_results = wifi_scan(interface="wlan0", timeout=10) #

        # --- User's private history  ---
        if user_id:
            db.collection("users").document(user_id).collection("scans").add({
                "results": scan_results,
                "timestamp": firestore.SERVER_TIMESTAMP
            }) #

        # --- Admin's Global Inventory  ---
        batch = db.batch() 
        for net in scan_results:
            doc_ref = db.collection("globalWifiList").document(net['bssid'])
            
            # merge=True is CRITICAL. 
            # It prevents overwriting 'status' if an admin already verified it.
            batch.set(doc_ref, {
                "ssid": net.get('ssid', 'Unknown'),
                "bssid": net.get('bssid'),
                "signal": net.get('signal'),
                "encryption": net.get('encryption'),
                "lastSeen": firestore.SERVER_TIMESTAMP 
            }, merge=True)
        
        batch.commit() #
        print(f"[+] Global Inventory Updated with {len(scan_results)} items")

        return jsonify({
            "status": "success",
            "count": len(scan_results),
            "results": scan_results
        })

    except Exception as e:
        print(f"[!] Scan Error: {e}")
        return jsonify({"error": str(e)}), 500


# ==============================================================================
# THREAT MONITOR ENDPOINTS (Start/Stop Background Process)
# ==============================================================================
@app.route('/monitor/start', methods=['POST'])
def start_monitor():
    """
    Starts threat_response.py as a background process.
    """
    global monitor_process
    
    # Check if already running
    if monitor_process and monitor_process.poll() is None:
        return jsonify({"status": "running", "message": "Monitor is already active."})

    try:
        # FIX: Use sys.executable to get the path to the 'venv' python
        import sys
        venv_python = sys.executable 
        
        print(f"[*] Launching Threat Response Engine using: {venv_python}")
        
        # We pass the full path to the venv python so it finds the modules
        monitor_process = subprocess.Popen(
            ["sudo", venv_python, "threat_response.py"], 
            preexec_fn=os.setsid 
        )
        
        return jsonify({"status": "started", "pid": monitor_process.pid})
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route('/monitor/stop', methods=['POST'])
def stop_monitor():
    """
    Stops the background threat monitor.
    """
    global monitor_process
    
    if not monitor_process:
        return jsonify({"status": "stopped", "message": "No monitor running."})

    try:
        # Kill the process group
        os.killpg(os.getpgid(monitor_process.pid), signal.SIGTERM)
        monitor_process = None
        print("[*] Threat Response Engine Stopped.")
        return jsonify({"status": "stopped"})
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route('/monitor/status', methods=['GET'])
def get_monitor_status():
    global monitor_process
    if monitor_process and monitor_process.poll() is None:
        return jsonify({"status": "running", "pid": monitor_process.pid})
    return jsonify({"status": "stopped"})

# ==============================================================================
# MANUAL BLOCK ENDPOINTS 
# ==============================================================================
@app.route('/block/manual', methods=['POST'])
def manual_block():
    data = request.json
    mac = data.get('mac')
    ip = data.get('ip')
    
    print(f"[*] Manual Block Request: MAC={mac}, IP={ip}")
    
    try:
        # Call the firewall functions directly from firewall.py
        from firewall import block_mac, block_ip
        
        if mac: block_mac(mac)
        if ip and ip != "N/A": block_ip(ip)
        
        # Save to blockList in Firestore so it shows up in the UI
        db.collection("blockList").add({
            "mac": mac,
            "ip": ip,
            "reason": "Manual Admin Block",
            "blockMethod": "Manual",
            "status": "Blocked",
            "detectedAt": firestore.SERVER_TIMESTAMP
        })
        
        return jsonify({"message": "Target blocked successfully"})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# ==============================================================================
# DISCONNECT WI-FI ENDPOINTS 
# ==============================================================================
@app.route('/disconnect_wifi', methods=['POST'])
def force_disconnect():
    try:
        # Ensure you imported disconnect_wifi from firewall.py
        from firewall import disconnect_wifi
        disconnect_wifi()
        return jsonify({"status": "disconnected"})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# ==============================================================================
# EXISTING UTILS 
# ==============================================================================

@app.route("/")
def index():
    return jsonify({"message": "Security Scanner API Online"})

@app.route('/test-alert', methods=['GET', 'POST'])
def test_alert():
    print("[*] Test Alert Triggered from Frontend")
    return jsonify({
        "status": "success", 
        "message": "Backend received the trigger!",
        "timestamp": datetime.datetime.now().isoformat()
    }), 200

if __name__ == '__main__':
    # Important: host='0.0.0.0' allows external access
    app.run(debug=True, host='0.0.0.0', port=5000)
import datetime
from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS
from firebase_admin import credentials, firestore
from pywebpush import webpush, WebPushException
from vapid_keys import VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_CLAIMS
from firebase_config import db
from scanner import wifi_scan
import pandas as pd
import os, glob
import subprocess
import json
import firebase_admin
import base64
import subprocess
import uuid


# # Firebase admin setup
# cred = credentials.Certificate("/firebase/public-wifi-security-scanner-firebase-adminsdk-fbsvc-7f94d3e7f3.json")
# firebase_admin.initialize_app(cred)
# db = firestore.client()

app = Flask(__name__)
CORS(app, supports_credentials=True, resources={
    r"/*": {
        "origins": "http://localhost:3000"
    }
})


# -------------------------- Threat simulation endpoint ------------------------
@app.route("/simulate/deauth", methods=["POST", "OPTIONS"])
def simulate_deauth():
    # handle CORS preflight OPTIONS
    if request.method == "OPTIONS":
        return jsonify({"status": "ok"}), 200

    # handle actual POST
    try:
        data = request.get_json(force=True)  # force=True supaya ignore content-type
        print("SIMULATE DATA:", data)

        user = data.get("user") if data else None
        if not user:
            return jsonify({"error": "missing user"}), 400

        attacker = {
            "mac": "6A:B3:C8:1D:EF:AF",
            "ip": "192.168.1.146",
            "reason": "Deauthentication flood detected",
            # "severity": "High",
            # "status": "Detected",
            "detectedAt": firestore.SERVER_TIMESTAMP,
            "ssid": data.get("ssid", "DEMO2"),        # dapat dari frontend / scan
            "attacker_ip": data.get("ip", "192.168.1.146"),
            "attacker_mac": data.get("mac", "6A:B3:C8:1D:EF:AF"),
            "attack_type": "Deauthentication Attack",
            "severity": "High",
            "status": "Detected",
            "time": firestore.SERVER_TIMESTAMP,
            "actionType": "None"
            }

        db.collection("users").document(user).collection("threatLogs").add(attacker)

        return jsonify({
            "message": "Deauth attack detected",
            "attacker": attacker
        })

    except Exception as e:
        print("SIMULATE ERROR:", e)
        return jsonify({"error": str(e)}), 500

    
# ---------------------- Threat logs endpoint -----------------------
# @app.route("/attacks", methods=["GET"])
# def get_attacks():
#     docs = db.collection("threatLogs").order_by("detectedAt", direction=firestore.Query.DESCENDING).limit(100).stream()
#     out = []
#     for d in docs:
#         data = d.to_dict()
#         data['id'] = d.id
#         out.append(data)
#     return jsonify(out)

# ---------------------------- Block IP endpoint ---------------------------
# @app.route("/block/ip", methods=["POST"])
# def block_ip():
#     data = request.json
#     print("BLOCK DATA:", data)
#     user = data.get("user")
#     ip = data.get("ip")
#     # logs_id = data.get("logsId")
#     logs_id = data.get("logsId") or str(uuid.uuid4())
#     # timestamp = data.get("timestamp")
    
#     if not user or not ip:
#         return jsonify({"error": "missing"}), 400
    
#     try: 
        # subprocess.run (
        #     ["sudo", "iptables", "-A", "INPUT", "-s", ip, "-j", "DROP"],
        #     check=True
        # )
        # print(f"[*DEMO*] Blocking IP {ip}...")
        
        # Save to blockList in firestore
    #     db.collection("users").document(user).collection("blockList").add({
    #         "ip": ip,
    #         "status": "blocked",
    #         "blockMethod": "demo",
    #         "detectedAt": firestore.SERVER_TIMESTAMP,
    #         "logsId": logs_id
    #     })
    #     print(f"[+] IP {ip} blocked successfully")
    #     return jsonify({"status": "IP blocked", "ip": ip})
    
    # except Exception as e:
        
    #     return jsonify({"error": str(e)}), 500
    
    # # Write to user's blocklist
    # db.collection("users").document(user).collection("blockList").document(ip).set({
    #     "ip": ip,
    #     "added": firestore.SERVER_TIMESTAMP
    # })
    # return ("ok", 200)

# ----------------------- Auto-disconnect endpoint  --------------------
# @app.route("/disconnect_wifi", methods=["POST"])
# def disconnect_wifi():
#     try:
#         # subprocess.run(["sudo", "nmcli", "device", "disconnect", "wlan0"], check=True)
#         return jsonify({"status": "WiFi disconnected"})
#     except Exception as e:
#         return jsonify({"error": str(e)}), 500

#  ------------------------ Scan Wi-fi endpoint -------------------------
@app.route('/scan_wifi', methods=['POST'])
def scan_wifi():
    data = request.json
    user = data.get("user")
    deviceId = data.get("deviceId")

    if not user or not deviceId:
        return jsonify({"error": "missing user or deviceId"}), 400

    try:
        # get latest global scan
        scans = db.collection("globalWifiList") \
                  .order_by("timestamp", direction=firestore.Query.DESCENDING) \
                  .limit(1) \
                  .stream()

        results = []
        for doc in scans:
            results = doc.to_dict().get("results", [])

        # save under user
        db.collection("users") \
          .document(user) \
          .collection("devices") \
          .document(deviceId) \
          .collection("scanResults") \
          .add({
              "results": results,
              "timestamp": firestore.SERVER_TIMESTAMP
          })

        return jsonify({
            "status": "success",
            "count": len(results),
            "results": results
        })

    except Exception as e:
        return jsonify({"error": str(e)}), 500



# ---------------------- Scan evil twin trigger endpoint -----------------------
# @app.route('/scan', methods=['POST'])
# def run_scan():
#     try:
#         # detector path
#         script_path = '/home/kali/backend/detect_evil_twin.py'
#         if not os.path.isfile(script_path):
#             return jsonify({"status": "error", "message": f"Script not found: {script_path}"}), 400

#         # Prefer venv python if it exists
#         venv_python = '/home/kali/backend/venv/bin/python3'
#         python_exec = venv_python if os.path.isfile(venv_python) else 'python3'

#         # log file
#         log_path = '/tmp/scan.log'
        
#         # If the detector needs sudo to access interfaces
#         sudo_cmd = ""
#          # sudo w/o pwd (uncomment if needed)
#         # sudo_cmd = "sudo "
         

        # Build a shell command that starts the detector in background and redirects output
        # Using nohup so process survives after HTTP response.
    #     cmd = f"nohup {sudo_cmd}{python_exec} {script_path} > {log_path} 2>&1 & echo $!"

    #     # Run shell command to spawn background process and capture PID
    #     proc = subprocess.run(cmd, shell=True, check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
    #     pid = proc.stdout.strip()

    #     return jsonify({"status": "success", "message": "Scan started", "pid": pid, "log": log_path})
    # except subprocess.CalledProcessError as e:
    #     return jsonify({"status": "error", "message": f"launch failed: {e.stderr or e}"}), 500
    # except Exception as e:
    #     return jsonify({"status": "error", "message": str(e)}), 500

# ----------------- Endpoint to get the latest scan results ------------------
@app.route('/results', methods=['GET','POST'])  
def get_results():
    # find the latest csv file
    csv_files = glob.glob(os.path.expanduser('/home/kali/backend/results/*.csv'))
    if not csv_files:
        return jsonify({"error: Results file not found"}), 404
    
    latest_csv = max(csv_files, key=os.path.getctime)
    df = pd.read_csv(latest_csv)

    # Clean up missing SSID fields
    df.fillna("Unknown", inplace=True)

    # Convert to JSON
    results = df.to_dict(orient='records')
    return jsonify(results)


# Check for subscriptions file whether it exists
SUBS_FILE = "subscriptions.json"


# Load subscriptions
def load_subs():
    try:
        with open(SUBS_FILE, "r") as f:
            return json.load(f)
    except:
        return []

# Save subscriptions
def save_subs(subs):
    with open(SUBS_FILE, "w") as f:
        json.dump(subs, f, indent=2)


# ----- LOAD VAPID KEYS -----
# with open("vapid_private_key.pem", "rb") as f:
#     vapid_priv_key = f.read()

# with open("vapid_public_key.pem", "rb") as f:
#     vapid_pub_key = f.read()

# Convert public key to BASE64URL (THIS FIXES THE ERROR)
# def get_base64url_key(raw_key_bytes):
#     return base64.urlsafe_b64encode(raw_key_bytes).decode().rstrip("=")

@app.route("/vapid_public_key")
def vapid_public():
    try:
        return jsonify({"publicKey": VAPID_PUBLIC_KEY})
    except Exception as e:
        print("Error serving VAPID key:", str(e))
        return jsonify({"error": str(e)}), 500


# @app.route("/subscribe", methods=["POST"])
# def subscribe():
#     sub = request.json
#     subs = load_subs()

#     # prevent duplicates
#     if sub not in subs:
#         subs.append(sub)
#         save_subs(subs)

#     return jsonify({"status": "subscribed"})


# @app.route("/notify", methods=["POST"])
# def notify():
#     message = request.json.get("message", "Hello from Flask!")
#     subs = load_subs()

#     for sub in subs:
#         try:
#             webpush(
#                 subscription_info=sub,
#                 data=message,
#                 vapid_private_key=VAPID_PRIVATE_KEY,
#                 vapid_claims=VAPID_CLAIMS
#             )
#         except WebPushException as e:
#             print("Error sending notification:", str(e))

#     return jsonify({"status": "notifications sent"})

# ---------------- Static file serving ----------------
# @app.route('/')
# def home():
#     return jsonify(message="Flask backend connected successfully!")


# @app.route("/")
# def serve_index():
#     return send_from_directory(app.static_folder, "index.html")

@app.route("/test-write")
def test_write():
    db.collection("test").add({
        "status": "ok",
        "message": "Firebase connected"
    })
    return "Write success"

@app.route("/test-read")
def test_read():
    docs = db.collection("test").stream()
    data = [doc.to_dict() for doc in docs]
    return jsonify(data)

# @app.route('/service-worker.js')
# def service_worker():
#     return send_from_directory('static', 'service-worker.js')

# @app.route("/<path:path>")
# def serve_static_files(path):
#     return send_from_directory(app.static_folder, path)


if __name__ == '__main__':
    print(app.url_map)
    app.run(debug=True, host='0.0.0.0', port=5000)
    

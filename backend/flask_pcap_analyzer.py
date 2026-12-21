# flask_pcap_analyzer.py
# pip install flask scapy

from flask import Flask, request, jsonify
import os, tempfile
from analyze_pcap import analyze_pcap

app = Flask(__name__)

@app.route("/upload", methods=["POST"])
def upload():
    if 'pcap' not in request.files:
        return jsonify({"error": "no file 'pcap'"}), 400
    f = request.files['pcap']
    if f.filename == '':
        return jsonify({"error": "empty filename"}), 400
    tmpdir = tempfile.mkdtemp()
    path = os.path.join(tmpdir, f.filename)
    f.save(path)
    try:
        res = analyze_pcap(path)
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    finally:
        try:
            os.remove(path)
            os.rmdir(tmpdir)
        except Exception:
            pass
    return jsonify(res)

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)

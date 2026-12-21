#!/usr/bin/env python3
"""
detect_evil_twin.py
Usage:
  python3 detect_evil_twin.py /media/sf_PROJECT/wifi_capture_with_ssid.csv /home/kali/dataset/results_evil_twin.csv

Expects CSV with at least columns:
 - wlan.ssid
 - wlan.bssid
 - wlan_radio.signal_dbm

Outputs CSV with:
 ssid,bssid,count_bssids,avg_rssi,verdict,reasons
"""

import sys, os, pandas as pd
from collections import defaultdict
import numpy as np

def load_capture_csv(path):
    df = pd.read_csv(path, low_memory=False)
    # sometimes tshark outputs empty columns named like "(wlan.ssid)" etc - try to find real names
    # try alternative column names if exact ones missing
    alt_names = { 'wlan.ssid':'wlan.ssid', 'wlan.bssid':'wlan.bssid', 'wlan_radio.signal_dbm':'wlan_radio.signal_dbm' }
    # find actual column names (case sensitive)
    cols = df.columns.tolist()
    mapping = {}
    for key in alt_names:
        if key in cols:
            mapping[key] = key
        else:
            # try case-insensitive match
            for c in cols:
                if c.lower() == key.lower():
                    mapping[key] = c
                    break
    # rename if needed
    df = df.rename(columns={v:k for k,v in mapping.items() if v!=k})
    return df

def analyze(df):
    df['ssid'] = df.get('wlan.ssid','').astype(str).fillna('').str.strip()
    df['bssid'] = df.get('wlan.bssid','').astype(str).fillna('').str.strip()
    df['rssi'] = pd.to_numeric(df.get('wlan_radio.signal_dbm', None), errors='coerce')
    # drop rows without ssid or bssid
    df = df[(df['ssid']!='') & (df['bssid']!='')]
    # build mapping ssid -> set(bssids)
    ssid_map = {}
    for ssid, group in df.groupby('ssid'):
        bssids = set(group['bssid'].unique())
        avg_rssi = float(group['rssi'].dropna().mean()) if not group['rssi'].dropna().empty else None
        ssid_map[ssid] = {'bssids': list(bssids), 'count_bssids': len(bssids), 'avg_rssi': avg_rssi}
    # prepare rows
    rows = []
    for ssid, info in ssid_map.items():
        verdict = 'safe'
        reasons = []
        if info['count_bssids'] >= 2:
            verdict = 'dangerous'
            reasons.append('Evil-Twin Attack: multiple_bssids_same_ssid')
        rows.append({
            'ssid': ssid,
            'count_bssids': info['count_bssids'],
            'bssids_sample': ",".join(info['bssids'][:5]),
            'avg_rssi': info['avg_rssi'],
            'verdict': verdict,
            'reasons': ";".join(reasons)
        })
    res = pd.DataFrame(rows).sort_values(['verdict','count_bssids'], ascending=[False, False])
    return res

def main(input_csv, out_csv):
    df = load_capture_csv(input_csv)
    if df.empty:
        print("Capture CSV is empty or missing columns.")
        sys.exit(1)
    res = analyze(df)
    os.makedirs(os.path.dirname(out_csv) or '.', exist_ok=True)
    res.to_csv(out_csv, index=False)
    print("Wrote", out_csv)
    print(res.head(50).to_string(index=False))

if __name__ == "__main__":
    if len(sys.argv) < 3:
        print("Usage: python3 detect_evil_twin_from_capture.py input_capture.csv out_results.csv")
        sys.exit(1)
    main(sys.argv[1], sys.argv[2])

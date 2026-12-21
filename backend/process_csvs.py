#!/usr/bin/env python3
"""
process_csvs.py
Usage:
  python3 process_csvs.py /media/sf_PROJECT/backend results.csv

This script:
- reads all .csv files in the given folder
- normalizes common column names (ssid, bssid, frame_type, security, rssi, timestamp, addr2)
- computes deauth/disassoc + evil-twin heuristics
- outputs aggregated results per BSSID (results.csv)
"""

import sys, os, glob, json
import pandas as pd
from collections import defaultdict, deque, Counter
import math

# --- TUNABLES ---
DEAUTH_WINDOW_SECONDS = 10      # sliding window size (seconds) for deauth flood detection
DEAUTH_THRESHOLD = 5            # >= this many deauth/disassoc in window -> suspicious
EVIL_TWIN_BSSID_THRESHOLD = 2   # same SSID seen from >= this many BSSIDs -> evil twin
# -----------------

# helper: map likely column names to canonical names
COL_NAME_MAP = {
    'ssid': ['ssid', 'essid', 'network', 'ssid_name'],
    'bssid': ['bssid', 'mac', 'ap_mac', 'addr3'],
    'frame_type': ['frame_type', 'type', 'subtype', 'dot11_type', 'frame'],
    'security': ['security', 'auth', 'capabilities', 'cipher', 'encryption', 'priv'],
    'rssi': ['rssi', 'signal', 'signal_strength', 'dbm', 'power'],
    'timestamp': ['time', 'timestamp', 'ts', 'frame.time_epoch', 'epoch'],
    'addr2': ['addr2', 'src', 'source', 'station']
}

def find_column(df, candidates):
    for c in candidates:
        if c in df.columns:
            return c
    # case-insensitive search
    lowermap = {col.lower(): col for col in df.columns}
    for c in candidates:
        if c.lower() in lowermap:
            return lowermap[c.lower()]
    return None

def normalize_df(df):
    out = df.copy()
    mapping = {}
    for canonical, candidates in COL_NAME_MAP.items():
        col = find_column(df, candidates)
        if col:
            mapping[col] = canonical
    out = out.rename(columns=mapping)
    # ensure columns exist
    for c in ['ssid','bssid','frame_type','security','rssi','timestamp','addr2']:
        if c not in out.columns:
            out[c] = None
    # normalize text columns
    if out['frame_type'].notna().any():
        out['frame_type'] = out['frame_type'].astype(str).str.lower()
    if out['security'].notna().any():
        out['security'] = out['security'].astype(str).str.lower()
    if out['ssid'].notna().any():
        out['ssid'] = out['ssid'].astype(str)
    if out['bssid'].notna().any():
        out['bssid'] = out['bssid'].astype(str)
    # attempt numeric cast for rssi and timestamp
    out['rssi'] = pd.to_numeric(out['rssi'], errors='coerce')
    out['timestamp'] = pd.to_numeric(out['timestamp'], errors='coerce')
    return out

def load_all_csvs(folder):
    files = sorted(glob.glob(os.path.join(folder, '*.csv')))
    if not files:
        raise SystemExit("No CSV files found in folder: " + folder)
    dfs = []
    for f in files:
        try:
            df = pd.read_csv(f, low_memory=False)
            print(f"Loaded {f} rows={len(df)}")
            df = normalize_df(df)
            dfs.append(df)
        except Exception as e:
            print(f"Failed to read {f}: {e}")
    if not dfs:
        raise SystemExit("No readable CSVs.")
    full = pd.concat(dfs, ignore_index=True, sort=False)
    print("Total rows combined:", len(full))
    return full

def sliding_deauth_detector(df):
    """
    If timestamp exists, compute sliding-window deauth counts per source (addr2)
    and per bssid. Return sets of suspicious sources and suspicious bssids with counts.
    If no timestamp, fallback to simple total counts.
    """
    suspicious_sources = {}
    suspicious_bssids = {}
    # identify deauth/disassoc rows using frame_type
    mask = df['frame_type'].fillna('').str.contains('deauth|disassoc', case=False, na=False)
    deauth_df = df[mask].copy()
    if deauth_df.empty:
        return suspicious_sources, suspicious_bssids, deauth_df

    # prefer timestamp if available
    if deauth_df['timestamp'].notna().any():
        # operate per source (addr2) and per bssid
        for key_col, bucket in [('addr2', deauth_df.groupby('addr2')), ('bssid', deauth_df.groupby('bssid'))]:
            for key, group in bucket:
                # sort by timestamp
                g = group.dropna(subset=['timestamp']).sort_values('timestamp')
                times = list(g['timestamp'].astype(float))
                dq = deque()
                max_in_window = 0
                for t in times:
                    dq.append(t)
                    while dq and (t - dq[0]) > DEAUTH_WINDOW_SECONDS:
                        dq.popleft()
                    if len(dq) > max_in_window:
                        max_in_window = len(dq)
                if max_in_window >= DEAUTH_THRESHOLD:
                    target = suspicious_sources if key_col=='addr2' else suspicious_bssids
                    target[key] = int(max_in_window)
    else:
        # fallback: aggregate counts over whole file
        src_counts = deauth_df['addr2'].fillna('unknown').value_counts().to_dict()
        bssid_counts = deauth_df['bssid'].fillna('unknown').value_counts().to_dict()
        for s,c in src_counts.items():
            if c >= DEAUTH_THRESHOLD:
                suspicious_sources[s] = int(c)
        for b,c in bssid_counts.items():
            if c >= DEAUTH_THRESHOLD:
                suspicious_bssids[b] = int(c)

    return suspicious_sources, suspicious_bssids, deauth_df

def detect_evil_twin(df):
    # build mapping ssid -> set(bssid)
    ssid_map = defaultdict(set)
    for _, row in df.iterrows():
        ssid = row['ssid'] if row['ssid'] and str(row['ssid']).strip() != '' else None
        bssid = row['bssid'] if row['bssid'] and str(row['bssid']).strip() != '' else None
        if ssid and bssid:
            ssid_map[ssid].add(bssid)
    evil_ssids = {ssid: list(bss) for ssid,bss in ssid_map.items() if len(bss) >= EVIL_TWIN_BSSID_THRESHOLD}
    return evil_ssids

def aggregate_results(df, suspicious_sources, suspicious_bssids, evil_ssids, deauth_df):
    # group by bssid and compute requested columns
    rows = []
    grouped = df.groupby('bssid', sort=False)
    for bssid, g in grouped:
        if bssid is None or (isinstance(bssid, float) and math.isnan(bssid)):
            continue
        ssid_mode = None
        try:
            ssid_mode = g['ssid'].dropna().mode().iloc[0] if not g['ssid'].dropna().empty else ''
        except Exception:
            ssid_mode = g['ssid'].dropna().iloc[0] if not g['ssid'].dropna().empty else ''
        # security most common
        sec_mode = g['security'].dropna().mode().iloc[0] if not g['security'].dropna().empty else ''
        # average signal
        rssi_vals = g['rssi'].dropna().astype(float)
        avg_rssi = float(rssi_vals.mean()) if not rssi_vals.empty else None
        total_frames = len(g)
        # deauth count for this bssid
        deauth_count = 0
        if not deauth_df.empty:
            deauth_count = int(deauth_df[deauth_df['bssid']==bssid].shape[0])
        reasons = []
        verdict = "safe"
        # check deauth suspicion per-bssid
        if bssid in suspicious_bssids:
            reasons.append(f"deauth_flood_count={suspicious_bssids[bssid]}")
            verdict = "dangerous"
        # check if any source targeting this bssid is suspicious
        # find any addr2 in this group that is suspicious source
        suspicious_srcs_here = []
        for src in g['addr2'].dropna().unique():
            if src in suspicious_sources:
                suspicious_srcs_here.append((src, suspicious_sources[src]))
        if suspicious_srcs_here:
            reasons.append("suspicious_sources=" + ",".join([f"{s}:{c}" for s,c in suspicious_srcs_here]))
            verdict = "dangerous"
        # evil twin check
        if ssid_mode in evil_ssids:
            reasons.append("evil_twin_candidate")
            # if same SSID appears from multiple BSSIDs, mark as dangerous
            verdict = "dangerous"
        # insecure check
        if sec_mode and any(x in sec_mode.lower() for x in ['open','none','wep','unencrypted']):
            # if already dangerous, keep; otherwise suspicious
            if verdict != "dangerous":
                verdict = "suspicious"
                reasons.append("insecure_security")
        # if no reasons, keep safe
        rows.append({
            "bssid": bssid,
            "ssid": ssid_mode,
            "security_type": sec_mode,
            "avg_signal_rssi": avg_rssi,
            "total_frames": int(total_frames),
            "deauth_count": int(deauth_count),
            "verdict": verdict,
            "reasons": ";".join(reasons)
        })
    # Ensure each row has the required columns, even if no attacks were found
    for r in rows:
        if 'verdict' not in r:
            r['verdict'] = 'Safe'          # Default to Safe
        if 'deauth_count' not in r:
            r['deauth_count'] = 0          # Default 0 deauth frames
        if 'ssid' not in r:
            r['ssid'] = ''
        if 'bssid' not in r:
            r['bssid'] = ''
        if 'security_type' not in r:
            r['security_type'] = ''
        if 'signal_strength' not in r:
            r['signal_strength'] = 0
        
    # Create dataframe and sort 
    result_df = pd.DataFrame(rows)
    if not result_df.empty:
        result_df = result_df.sort_values(['verdict','deauth_count'], ascending=[True, False])
    return result_df

def main(folder, outcsv):
    df = load_all_csvs(folder)
    print("Detecting deauth/disassoc events...")
    suspicious_sources, suspicious_bssids, deauth_df = sliding_deauth_detector(df)
    print("Suspicious sources:", suspicious_sources)
    print("Suspicious bssids (deauth):", suspicious_bssids)
    print("Detecting evil twin candidates...")
    evil_ssids = detect_evil_twin(df)
    if evil_ssids:
        print("Evil twin SSIDs found:", list(evil_ssids.keys()))
    else:
        print("No evil twin candidates found.")
    result_df = aggregate_results(df, suspicious_sources, suspicious_bssids, evil_ssids, deauth_df)
    result_df.to_csv(outcsv, index=False)
    print("Wrote results to", outcsv)
    print(result_df.head(30).to_string(index=False))

if __name__ == "__main__":
    if len(sys.argv) < 3:
        print("Usage: python3 process_csvs.py /media/sf_PROJECT/backend results.csv")
        sys.exit(1)
    folder = sys.argv[1]
    outcsv = sys.argv[2]
    main(folder, outcsv)

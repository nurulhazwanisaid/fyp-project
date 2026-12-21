#!/usr/bin/env python3
"""
process_deauth_detail.py
Usage:
  python3 process_deauth_detail.py /home/kali/dataset  /home/kali/dataset/results_deauth.csv

Reads all CSVs in folder, expects columns like:
 - wlan.fc.subtype (numeric)
 - wlan_radio.signal_dbm (RSSI)
 - Label (optional attack label)
 - frame.number (optional)
 - frame.time_epoch (optional)

Detects Deauthentication (subtype 12) and Disassociation (subtype 10),
aggregates counts and average RSSI, and writes results_deauth.csv.
"""

import sys, os, glob
import pandas as pd

DEAUTH_SUBTYPE = 12
DISASSOC_SUBTYPE = 10

def load_csvs(folder):
    files = sorted(glob.glob(os.path.join(folder, '*.csv')))
    if not files:
        raise SystemExit("No CSV files found in folder: " + folder)
    dfs = []
    for f in files:
        print("Loading", f)
        df = pd.read_csv(f, low_memory=False)
        df['_source_file'] = os.path.basename(f)
        dfs.append(df)
    full = pd.concat(dfs, ignore_index=True, sort=False)
    print("Total rows combined:", len(full))
    return full

def analyze(df):
    # prepare columns
    df['subtype_num'] = pd.to_numeric(df.get('wlan.fc.subtype', None), errors='coerce')
    df['rssi'] = pd.to_numeric(df.get('wlan_radio.signal_dbm', None), errors='coerce')
    df['is_deauth'] = df['subtype_num'] == DEAUTH_SUBTYPE
    df['is_disassoc'] = df['subtype_num'] == DISASSOC_SUBTYPE
    df['label_norm'] = df.get('Label', '').astype(str).str.lower().fillna('')

    # global summary
    total_rows = len(df)
    total_deauth = int(df['is_deauth'].sum())
    total_disassoc = int(df['is_disassoc'].sum())

    global_summary = {
        'total_rows': total_rows,
        'total_deauth': total_deauth,
        'total_disassoc': total_disassoc,
        'verdict': 'dangerous' if (total_deauth + total_disassoc) > 0 else 'safe',
        'reasons': ';'.join([f"deauth={total_deauth}" if total_deauth>0 else "",
                             f"disassoc={total_disassoc}" if total_disassoc>0 else ""]).strip(';')
    }

    # per-file aggregation
    by_file = []
    for fname, g in df.groupby('_source_file'):
        rows = int(len(g))
        deauth = int(g['is_deauth'].sum())
        disassoc = int(g['is_disassoc'].sum())
        avg_rssi = float(g['rssi'].dropna().astype(float).mean()) if not g['rssi'].dropna().empty else None
        label_flags = ','.join(sorted(set(g['label_norm'].unique())))
        verdict = 'dangerous' if (deauth + disassoc) > 0 else 'safe'
        reasons = []
        if deauth>0: reasons.append(f"deauth={deauth}")
        if disassoc>0: reasons.append(f"disassoc={disassoc}")
        by_file.append({
            'source_file': fname,
            'total_rows': rows,
            'deauth_count': deauth,
            'disassoc_count': disassoc,
            'avg_rssi': avg_rssi,
            'labels_present': label_flags,
            'verdict': verdict,
            'reasons': ';'.join(reasons)
        })

    # also produce a small per-subtype breakdown (optional)
    subtype_counts = df['subtype_num'].value_counts(dropna=True).to_dict()

    return global_summary, pd.DataFrame(by_file), subtype_counts

def main(folder, outcsv):
    df = load_csvs(folder)
    global_sum, by_file_df, subtype_counts = analyze(df)
    # write outputs
    out_dir = os.path.dirname(outcsv) or '.'
    os.makedirs(out_dir, exist_ok=True)
    by_file_df.to_csv(outcsv, index=False)
    # also write global summary and subtype counts as companion files
    import json
    with open(os.path.join(out_dir, 'results_deauth_summary.json'), 'w') as f:
        json.dump(global_sum, f, indent=2)
    with open(os.path.join(out_dir, 'results_deauth_subtype_counts.json'), 'w') as f:
        json.dump(subtype_counts, f, indent=2)
    print("Wrote", outcsv)
    print("Global summary:", global_sum)
    print("Subtype counts sample (top keys):", list(subtype_counts.keys())[:10])
    print("\nPreview of per-file results:")
    print(by_file_df.head(20).to_string(index=False))

if __name__ == "__main__":
    if len(sys.argv) < 3:
        print("Usage: python3 process_deauth_detailed.py /home/kali/dataset /home/kali/dataset/results_deauth.csv")
        sys.exit(1)
    main(sys.argv[1], sys.argv[2])

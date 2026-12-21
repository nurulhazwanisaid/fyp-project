#!/usr/bin/env python3
# fix_ssid_csv.py
# Usage:
#   python3 fix_ssid_csv.py input.csv output.cleaned.csv

import sys
import pandas as pd
import re

def looks_like_hex(s):
    if not isinstance(s, str) or s == "" or s.strip().upper() == "<MISSING>":
        return False
    s = s.strip()
    # allow hex with optional colon? we only accept pure hex strings
    return bool(re.fullmatch(r'[0-9A-Fa-f]+', s)) and len(s) % 2 == 0

def decode_hex_if_needed(s):
    try:
        s2 = s.strip()
        if s2 == "" or s2.upper() == "<MISSING>":
            return None
        if looks_like_hex(s2):
            # try decode, fall back to original
            try:
                return bytes.fromhex(s2).decode('utf-8', errors='replace')
            except Exception:
                return s
        # sometimes tshark prints escaped ascii like \x55..., but we only handle hex above
        return s
    except Exception:
        return s

def main(inp, outp):
    df = pd.read_csv(inp, low_memory=False)
    # normalize column names to expected
    for col in df.columns:
        if col.lower().startswith('wlan.ssid'):
            ssid_col = col
            break
    else:
        ssid_col = 'wlan.ssid'  # fallback

    # decode hex-y SSIDs and convert <MISSING> to None
    df['__ssid_raw__'] = df[ssid_col].astype(str).fillna('').apply(lambda x: None if x.strip()=='' or x.strip().upper()=='<MISSING>' else x)
    df['__ssid_decoded__'] = df['__ssid_raw__'].apply(lambda x: decode_hex_if_needed(x) if x is not None else None)

    # For each bssid, choose the most common non-null decoded SSID
    bssid_col = None
    for col in df.columns:
        if col.lower().startswith('wlan.bssid'):
            bssid_col = col
            break
    if not bssid_col:
        raise SystemExit("Can't find wlan.bssid column in CSV")

    # build mapping bssid -> chosen ssid
    mapping = {}
    for bssid, group in df.groupby(bssid_col):
        candidates = group['__ssid_decoded__'].dropna().astype(str)
        if not candidates.empty:
            # choose the most frequent decoded value
            chosen = candidates.mode().iloc[0]
            mapping[bssid] = chosen
        else:
            mapping[bssid] = None

    # apply mapping: fill missing with mapping value
    def final_ssid(row):
        raw = row['__ssid_decoded__']
        if raw is not None:
            return raw
        b = row[bssid_col]
        return mapping.get(b, None)

    df['ssid_normalized'] = df.apply(final_ssid, axis=1)

    # Columns to keep
    keep_cols = ['frame.time_epoch', bssid_col, 'ssid_normalized', 'wlan_radio.signal_dbm']
    if 'verdict' in df.columns:
        keep_cols.append('verdict')
    if 'reasons' in df.columns:
        keep_cols.append('reasons')
    keep_cols = [c for c in keep_cols if c in df.columns]

    out = df[keep_cols].copy()

    # rename column to normal one
    if bssid_col in out.columns:
        out = out.rename(columns={bssid_col: 'wlan.bssid'})
    out = out.rename(columns={'ssid_normalized': 'wlan.ssid'})

    #save cleaned csv
    out.to_csv(outp, index=False)
    print("Wrote cleaned CSV with all columns kept:", outp)
    print("Sample:")
    print(out.drop_duplicates(subset=['wlan.bssid']).head(20).to_string(index=False))

if __name__ == "__main__":
    if len(sys.argv) < 3:
        print("Usage: python3 fix_ssid_csv.py input.csv output.cleaned.csv")
        sys.exit(1)
    main(sys.argv[1], sys.argv[2])

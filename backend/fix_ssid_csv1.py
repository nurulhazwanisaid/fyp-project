#!/usr/bin/env python3
import sys
import pandas as pd
import re

def looks_like_hex(s):
    if not isinstance(s, str) or s.strip() == "" or s.strip().upper() == "<MISSING>":
        return False
    s = s.strip()
    return bool(re.fullmatch(r'[0-9A-Fa-f]+', s)) and len(s) % 2 == 0

def decode_hex_if_needed(s):
    if s is None or s.strip() == "" or s.strip().upper() == "<MISSING>":
        return None
    s = s.strip()
    if looks_like_hex(s):
        try:
            return bytes.fromhex(s).decode('utf-8', errors='replace')
        except:
            return s
    return s

def main(inp, outp):
    df = pd.read_csv(inp, low_memory=False)

    # Find SSID column
    ssid_col = next((c for c in df.columns if c.lower().startswith('ssid')), None)
    if ssid_col is None:
        raise SystemExit("No SSID column found")

    # Decode SSID
    df['ssid_decoded'] = df[ssid_col].apply(lambda x: decode_hex_if_needed(str(x) if pd.notna(x) else ""))

    # Replace original column with decoded
    df[ssid_col] = df['ssid_decoded']

    # Drop helper column
    df = df.drop(columns=['ssid_decoded'])

    # Save, keep all original columns (including reasons)
    df.to_csv(outp, index=False)
    print(f"Wrote cleaned CSV: {outp}")
    print("Sample:")
    print(df.head(10).to_string(index=False))

if __name__ == "__main__":
    if len(sys.argv) < 3:
        print("Usage: python3 fix_ssid_csv.py input.csv output.cleaned.csv")
        sys.exit(1)
    main(sys.argv[1], sys.argv[2])

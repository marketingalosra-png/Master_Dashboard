#!/usr/bin/env python3
"""
Generate a single data-bundle.js file that embeds all JSON data
as a global variable. This allows the dashboard to work offline
when opened via file:// protocol (no server needed), since
<script> tags are not subject to the same CORS restrictions as fetch().
"""
import json
import os

DATA_DIR = "/home/z/my-project/public/app/data"
OUT_FILE = os.path.join(DATA_DIR, "data-bundle.js")

FILES = [
    ("summary", "summary.json"),
    ("branches", "branches.json"),
    ("dataQuality", "data-quality.json"),
    ("customers", "customers.json"),
    ("invoices", "invoices.json"),
]

def main():
    parts = ["/* Customer Intelligence Platform — Embedded Data Bundle",
             " * Auto-generated. Do not edit.",
             " * This file allows the dashboard to work offline via file:// protocol.",
             " */",
             "window.__CIP_DATA__ = window.__CIP_DATA__ || {};"]
    for key, fname in FILES:
        path = os.path.join(DATA_DIR, fname)
        with open(path, "r", encoding="utf-8") as f:
            data = json.load(f)
        # Compact JSON for smaller file size
        compact = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
        parts.append(f"window.__CIP_DATA__[{json.dumps(key)}] = {compact};")
        size = len(compact) / 1024
        print(f"  Embedded {fname} → {key} ({size:.0f} KB)")
    with open(OUT_FILE, "w", encoding="utf-8") as f:
        f.write("\n".join(parts))
    total = os.path.getsize(OUT_FILE) / 1024
    print(f"\nWrote {OUT_FILE} ({total:.0f} KB)")

if __name__ == "__main__":
    main()

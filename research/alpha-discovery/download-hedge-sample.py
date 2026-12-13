#!/usr/bin/env python3
"""Fetch three public first-of-month Tardis samples, privately, for ingestion QA only.
No execution, no keys, no assumption that predicted funding equals settled funding.
"""
import argparse
import datetime as dt
import hashlib
import json
import os
from pathlib import Path
import shutil
import tempfile
import urllib.request
import gzip

SOURCES = (("binance", "quotes"), ("binance-futures", "quotes"),
           ("binance-futures", "derivative_ticker"))
MAX_BYTES = 512 * 1024 * 1024

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--date", required=True, type=dt.date.fromisoformat)
    p.add_argument("--output", required=True, type=Path)
    p.add_argument("--confirm-research-rights", action="store_true")
    a = p.parse_args()
    if not a.confirm_research_rights:
        p.error("Review provider terms before downloading and explicitly confirm research rights.")
    if a.date.day != 1 or a.date >= dt.datetime.now(dt.timezone.utc).date():
        p.error("Choose a past first-of-month UTC date.")
    dest = a.output.expanduser().resolve()
    if any((ancestor / ".git").exists() for ancestor in [dest, *dest.parents]):
        p.error("Store vendor data outside git working trees.")
    if dest.exists():
        p.error("Output must not exist.")
    dest.parent.mkdir(parents=True, exist_ok=True)
    manifest = {"schema": 1, "date": a.date.isoformat(), "symbol": "BTCUSDT",
                "purpose": "SAMPLE_INGESTION_ONLY", "files": [],
                "limitations": ["Not continuous market history", "No independent capture completeness proof",
                                "Derivative ticker is not a settled funding ledger"]}
    with tempfile.TemporaryDirectory(dir=dest.parent, prefix="aurora-sample-") as work:
        staging = Path(work) / "data"
        staging.mkdir(mode=0o700)
        for exchange, kind in SOURCES:
            url = f"https://datasets.tardis.dev/v1/{exchange}/{kind}/{a.date:%Y/%m/%d}/BTCUSDT.csv.gz"
            filename = f"{exchange}_{kind}_{a.date}_BTCUSDT.csv.gz"
            path = staging / filename
            h = hashlib.sha256()
            size = 0
            req = urllib.request.Request(url, headers={"User-Agent": "AuroraResearchSample/1.0"})
            with urllib.request.urlopen(req, timeout=60) as response, path.open("xb") as out:
                if response.geturl() != url:
                    raise RuntimeError("Unexpected redirect")
                while block := response.read(1024 * 1024):
                    size += len(block)
                    if size > MAX_BYTES:
                        raise RuntimeError("Compressed file size exceeds safety cap")
                    h.update(block)
                    out.write(block)
            if not size:
                raise RuntimeError("Empty response")
            with gzip.open(path, "rb") as stream:
                header = stream.readline(16384).decode("utf-8").strip().split(",")
                expected = {"exchange", "symbol", "timestamp", "local_timestamp"}
                expected |= ({"ask_price", "bid_price", "ask_amount", "bid_amount"}
                             if kind == "quotes" else {"funding_timestamp", "funding_rate", "mark_price"})
                if not expected.issubset(header):
                    raise RuntimeError(f"Unexpected CSV schema: {filename}")
            manifest["files"].append({"url": url, "file": filename, "bytes": size,
                                      "sha256": h.hexdigest(), "header": header})
        manifest["retrievedAt"] = dt.datetime.now(dt.timezone.utc).isoformat()
        (staging / "manifest.json").write_text(json.dumps(manifest, indent=2)+"\n", encoding="utf-8")
        if dest.exists():
            raise FileExistsError(dest)
        # Same filesystem; publish complete sample set only. Never use an existing output directory.
        os.rename(staging, dest)
    print("Sample set saved privately:", dest)
    print("No market performance computed. Verify checksums, capture coverage and actual settlements.")

if __name__ == "__main__":
    main()

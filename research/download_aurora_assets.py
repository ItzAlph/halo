#!/usr/bin/env python3
"""Download official Aurora assets into a local directory outside the public fork.

Install: python -m pip install huggingface_hub
Run: python research/download_aurora_assets.py
Optional: --include-dataset --include-base (review upstream terms first).
No model code is executed and no files are pushed to GitHub.
"""
import argparse
import json
from datetime import datetime, timezone
from pathlib import Path
from huggingface_hub import HfApi, snapshot_download

BASE_REV = "fcd43a4241eb71e9f56f5f4d4bb125438cc613d9"

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=Path.home() / "aurora-r1-assets")
    parser.add_argument("--include-dataset", action="store_true")
    parser.add_argument("--include-base", action="store_true")
    parser.add_argument("--adapter-revision", default=None)
    parser.add_argument("--dataset-revision", default=None)
    args = parser.parse_args()
    root = args.output.expanduser().resolve()
    repo = Path(__file__).resolve().parents[1]
    if root == repo or repo in root.parents:
        parser.error("Choose an output directory outside the public git working tree.")
    root.mkdir(parents=True, exist_ok=True)
    entries = [("model", "austin-starks/Aurora-R1", "adapter", args.adapter_revision)]
    if args.include_dataset:
        entries.append(("dataset", "austin-starks/nexustrade-aurora-executor-v1", "dataset", args.dataset_revision))
    if args.include_base:
        entries.append(("model", "thinkingmachines/Inkling-2-Mini", "base", BASE_REV))
    api = HfApi()
    manifest = {"created_utc": datetime.now(timezone.utc).isoformat(), "assets": []}
    manifest_path = root / "manifest.json"
    for kind, name, folder, revision in entries:
        info = api.repo_info(repo_id=name, repo_type=kind, revision=revision)
        if not info.sha:
            raise RuntimeError(f"Unable to resolve revision for {name}")
        target = root / folder / info.sha
        print(f"Downloading {kind}: {name}@{info.sha} -> {target}", flush=True)
        snapshot_download(repo_id=name, repo_type=kind, revision=info.sha, local_dir=target)
        manifest["assets"].append({"repo_id": name, "repo_type": kind, "revision": info.sha, "local_path": str(target), "url": "https://huggingface.co/" + ("datasets/" if kind == "dataset" else "") + name})
        temp = manifest_path.with_suffix(".tmp")
        temp.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
        temp.replace(manifest_path)
    print(f"Completed. Source manifest: {manifest_path}")

if __name__ == "__main__":
    main()

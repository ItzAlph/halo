#!/usr/bin/env python3
"""Mirror official Aurora snapshots into an owned PRIVATE GitHub repository.
Run only after checking upstream licenses/terms and GitHub LFS billing.
Requires git, git-lfs, gh (authenticated), and huggingface_hub.
No upstream code or model is executed.
"""
import argparse
import hashlib
import json
import os
import shutil
import subprocess
import tempfile
from pathlib import Path
from huggingface_hub import HfApi, snapshot_download

SOURCES = [
    ("model", "austin-starks/Aurora-R1", "aurora-r1", None),
    ("dataset", "austin-starks/nexustrade-aurora-executor-v1", "dataset", None),
    ("model", "thinkingmachines/Inkling-2-Mini", "inkling-2-mini", "fcd43a4241eb71e9f56f5f4d4bb125438cc613d9"),
]
CHUNK = 1024 * 1024 * 1024
BLOCK = 8 * 1024 * 1024

def run(*args, cwd=None, capture=False):
    return subprocess.run(args, cwd=cwd, check=True, text=True, stdout=subprocess.PIPE if capture else None).stdout

def file_hash(p):
    h = hashlib.sha256()
    with p.open("rb") as f:
        for block in iter(lambda: f.read(BLOCK), b""):
            h.update(block)
    return h.hexdigest()

def archive_file(src, dest, root):
    dest.parent.mkdir(parents=True, exist_ok=True)
    entry = {"path": dest.relative_to(root).as_posix(), "bytes": src.stat().st_size, "sha256": file_hash(src)}
    if entry["bytes"] <= CHUNK:
        shutil.copyfile(src, dest)
        entry["parts"] = [entry["path"]]
    else:
        entry["parts"] = []
        with src.open("rb") as f:
            remaining = entry["bytes"]
            index = 0
            while remaining:
                part = dest.with_name(dest.name + f".part{index:04d}")
                count = min(remaining, CHUNK)
                with part.open("wb") as out:
                    left = count
                    while left:
                        data = f.read(min(left, BLOCK))
                        if not data:
                            raise IOError("Unexpected EOF")
                        out.write(data)
                        left -= len(data)
                entry["parts"].append(part.relative_to(root).as_posix())
                remaining -= count
                index += 1
    return entry

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--repo", default="ItzAlph/aurora-r1-assets")
    p.add_argument("--adapter-only", action="store_true")
    p.add_argument("--confirm-terms-and-billing", action="store_true")
    a = p.parse_args()
    if not a.confirm_terms_and_billing:
        p.error("Review redistribution terms and GitHub LFS quota/billing before passing --confirm-terms-and-billing.")
    for cmd in ("git", "gh"):
        if not shutil.which(cmd):
            p.error(f"Install {cmd} first.")
    run("git", "lfs", "version")
    owner = run("gh", "api", "user", "--jq", ".login", capture=True).strip()
    if a.repo.split("/")[0].lower() != owner.lower():
        p.error("Destination must belong to the authenticated account.")
    # Require a new repo rather than silently changing an existing one.
    exists = subprocess.run(["gh", "repo", "view", a.repo, "--json", "name"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    if exists.returncode == 0:
        p.error("Destination already exists. Choose a new private repository name.")
    with tempfile.TemporaryDirectory(prefix="aurora-mirror-") as tmp:
        work = Path(tmp) / "repo"
        work.mkdir()
        manifest = {"schema": 1, "sources": []}
        api = HfApi()
        for kind, repo, name, rev in SOURCES[:1] if a.adapter_only else SOURCES:
            info = api.repo_info(repo_id=repo, repo_type=kind, revision=rev)
            if not info.sha:
                raise RuntimeError(f"Missing source revision: {repo}")
            src = Path(snapshot_download(repo_id=repo, repo_type=kind, revision=info.sha))
            records = []
            for path in sorted(src.rglob("*")):
                if path.is_file():
                    relative = path.relative_to(src)
                    records.append(archive_file(path, work / "assets" / name / relative, work))
            if not records:
                raise RuntimeError(f"Empty snapshot: {repo}")
            manifest["sources"].append({"repo": repo, "type": kind, "revision": info.sha, "files": records})
        (work / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
        (work / "README.md").write_text("# Aurora-R1 asset archive\n\nOriginal upstream snapshot files, with source revisions and SHA-256 hashes in manifest.json. Large files are divided into ordered 1 GiB pieces; concatenate the listed parts and verify the original SHA-256 before use. Git LFS stores the payloads. Upstream licenses and restrictions apply.\n", encoding="utf-8")
        run("git", "init", "-b", "main", cwd=work)
        run("git", "lfs", "install", "--local", cwd=work)
        # Keep text/license files directly browsable; route payloads above 10 MiB through LFS.
        for file in sorted((work / "assets").rglob("*")):
            if file.is_file() and file.stat().st_size > 10 * 1024 * 1024:
                run("git", "lfs", "track", "--filename", file.relative_to(work).as_posix(), cwd=work)
        run("git", "add", ".", cwd=work)
        run("git", "commit", "-m", "Archive official Aurora model and selected source snapshots", cwd=work)
        run("git", "lfs", "fsck", cwd=work)
        run("gh", "repo", "create", a.repo, "--private", "--source", str(work), "--remote", "origin")
        # gh auth setup-git may be needed if git is not already configured to use gh.
        run("git", "push", "-u", "origin", "main", cwd=work)
        run("git", "ls-remote", "--exit-code", "origin", "refs/heads/main", cwd=work)
        print(f"Push completed: https://github.com/{a.repo}")
        print("For independent verification, clone with LFS and verify every manifest hash.")

if __name__ == "__main__":
    main()

"""Verify the published artifact inventory without running an experiment."""
from __future__ import annotations
import argparse
import hashlib
import json
from pathlib import Path


def verify(root: Path, selected: str | None = None) -> dict:
    root = root.resolve()
    manifest = json.loads((root / "RELEASE_MANIFEST.json").read_text(encoding="utf-8"))
    failures, checked = [], 0
    for row in manifest["files"]:
        if selected and not (row["path"].startswith("experiments/" + selected + "/") or row["path"].startswith("extensions/2026-12-05/" + selected + "/")):
            continue
        path = (root / row["path"]).resolve()
        if not path.is_relative_to(root):
            failures.append({"path": row["path"], "error": "outside release"})
            continue
        if not path.is_file():
            failures.append({"path": row["path"], "error": "missing"})
            continue
        size = path.stat().st_size
        if "sha256" in row:
            with path.open("rb") as stream:
                digest = hashlib.file_digest(stream, "sha256").hexdigest()
            expected = row["sha256"]
        elif "git_blob_sha1" in row:
            # Git object identity: SHA-1 over the blob header followed by exact bytes.
            h = hashlib.sha1(f"blob {size}\0".encode("ascii"))
            with path.open("rb") as stream:
                for block in iter(lambda: stream.read(1024 * 1024), b""):
                    h.update(block)
            digest, expected = h.hexdigest(), row["git_blob_sha1"]
        else:
            failures.append({"path": row["path"], "error": "no supported hash"})
            continue
        if digest != expected or size != row["bytes"]:
            failures.append({"path": row["path"], "error": "content differs"})
        checked += 1
    return {"checked_files": checked, "failures": failures, "ok": checked > 0 and not failures,
            "experiment_executed": False,
            "meaning": "Inventory integrity only; this does not independently reproduce a scientific result."}


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--study", help="Original folder name in experiments/, or post-cutoff ID R024/R025")
    args = parser.parse_args()
    result = verify(Path(__file__).resolve().parents[1], args.study)
    print(json.dumps(result, indent=2))
    raise SystemExit(0 if result["ok"] else 1)


if __name__ == "__main__":
    main()

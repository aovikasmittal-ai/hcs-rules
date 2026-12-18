#!/usr/bin/env python3
"""Generate docs/catalog.json from tracked files in the Git repository."""

import json
import os
import subprocess
from datetime import datetime, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DOCS_DIR = os.path.join(ROOT, "docs")
OUTPUT_PATH = os.path.join(DOCS_DIR, "catalog.json")

IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".gif", ".webp", ".bmp"}
OFFICE_EXTS = {".doc", ".docx", ".xls", ".xlsx", ".ppt", ".pptx"}
HTML_EXTS = {".html", ".htm"}


def detect_magic_ext(abs_path: str) -> str:
    try:
        with open(abs_path, "rb") as fh:
            hdr = fh.read(16)
        if hdr.startswith(b"%PDF"):
            return ".pdf"
        if hdr.startswith(b"\xff\xd8\xff"):
            return ".jpg"
        if hdr.startswith(b"\x89PNG"):
            return ".png"
        if hdr.startswith(b"GIF8"):
            return ".gif"
    except OSError:
        pass
    return ""


def classify_type(ext: str) -> str:
    if ext == ".pdf":
        return "pdf"
    if ext in IMAGE_EXTS:
        return "image"
    if ext in OFFICE_EXTS:
        return "office"
    if ext in HTML_EXTS:
        return "html"
    return "other"


def main() -> None:
    os.makedirs(DOCS_DIR, exist_ok=True)
    raw = subprocess.check_output(
        ["git", "-c", "core.quotepath=false", "ls-files", "-s"],
        cwd=ROOT,
        text=True,
        encoding="utf-8",
    )

    items = []
    blob_counts = {}
    for line in raw.splitlines():
        if not line.strip():
            continue
        meta, path = line.split("\t", 1)
        if path == "docs" or path.startswith("docs/") or path.startswith("scripts/") or path in {"vercel.json", "README.md", ".gitignore", "index.html"}:
            continue
        parts = meta.split()
        blob_sha = parts[1] if len(parts) > 1 else ""
        abs_path = os.path.join(ROOT, path.replace("/", os.sep))
        if not os.path.isfile(abs_path):
            continue

        size = os.path.getsize(abs_path)
        name = os.path.basename(path)
        folder = os.path.dirname(path)
        top_folder = folder.split("/")[0] if folder else "(Root)"
        ext = os.path.splitext(name)[1].lower()
        effective_ext = ext or detect_magic_ext(abs_path)
        kind = classify_type(effective_ext)

        if blob_sha:
            blob_counts[blob_sha] = blob_counts.get(blob_sha, 0) + 1

        items.append(
            {
                "p": path,
                "n": name,
                "f": folder,
                "t": top_folder,
                "e": effective_ext.lstrip(".") or "file",
                "k": kind,
                "s": size,
                "h": blob_sha[:12],
            }
        )

    items.sort(key=lambda x: (x["f"].lower(), x["n"].lower()))

    seen_hashes = set()
    for item in items:
        h = item["h"]
        item["dup"] = h in seen_hashes
        if h:
            seen_hashes.add(h)

    catalog = {
        "repo": "aovikasmittal-ai/hcs-rules",
        "branch": "main",
        "generatedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "totalFiles": len(items),
        "uniqueFiles": len(seen_hashes),
        "totalBytes": sum(x["s"] for x in items),
        "items": items,
    }

    with open(OUTPUT_PATH, "w", encoding="utf-8") as out:
        json.dump(catalog, out, ensure_ascii=False, separators=(",", ":"))

    print(
        f"Generated {OUTPUT_PATH}: {catalog['totalFiles']} files "
        f"({catalog['uniqueFiles']} unique), "
        f"{catalog['totalBytes'] / 1024 / 1024:.2f} MB total, "
        f"JSON size {os.path.getsize(OUTPUT_PATH) / 1024:.1f} KB"
    )


if __name__ == "__main__":
    main()

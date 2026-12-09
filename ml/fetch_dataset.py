"""
fetch_dataset.py — assemble the YOLO detection photo set.

Sources:
  - 20photo/pictures/  — the user's real warehouse photos (chairs + tables).
  - No tents: tent kits are manifest-verified only (per the confirmed design).

This script just validates and lists the local photos — no network fetch
needed since the user already provided the images. It writes a manifest
the detect.py step consumes.
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
PHOTOS = ROOT.parent / "20photo" / "pictures"
OUT = ROOT / "dataset_manifest.json"

VALID_EXT = {".jpg", ".jpeg", ".png", ".webp"}


def main() -> int:
    if not PHOTOS.exists():
        print(f"ERROR: photo directory not found: {PHOTOS}", file=sys.stderr)
        return 1

    entries = []
    for p in sorted(PHOTOS.iterdir()):
        if p.suffix.lower() not in VALID_EXT:
            continue
        entries.append(
            {
                "file": str(p.relative_to(ROOT.parent)),
                "name": p.stem,
                "size_bytes": p.stat().st_size,
            }
        )

    OUT.write_text(json.dumps({"photos": entries, "count": len(entries)}, indent=2))
    print(f"manifest: {len(entries)} photos -> {OUT.relative_to(ROOT.parent)}")
    for e in entries[:5]:
        print(f"  {e['name']:20s} {e['size_bytes']:>10,} bytes")
    if len(entries) > 5:
        print(f"  ... and {len(entries) - 5} more")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

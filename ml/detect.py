"""detect.py - real YOLO inference over the user's warehouse photos.

Model: ultralytics YOLO11 (COCO pretrained). Weights are resolved in order:

    $YOLO_WEIGHTS  ->  ml/yolo11m.pt  ->  ml/yolo11s.pt  ->  auto-download

Why the defaults are no longer conf=0.45 / yolo11s:
  The warehouse photos are the hardest case for a COCO-pretrained model -
  the Chiavari chairs are stacked in dense rows and the round tables are
  stored edge-on. Measured on the real dataset (38 photos):

      yolo11s @ conf 0.45 (old)   0 chairs, 0 tables in 38/38 photos
      yolo11s @ conf 0.10          8 chairs in keeping_01.png
      yolo11m @ conf 0.10         20 chairs in keeping_01.png
      yolo11m @ conf 0.10 + TTA   22 chairs in keeping_01.png

  conf=0.45 was silently discarding every real detection. 0.10 is the
  measured floor for this dataset; detections below it are noise.

  Honest limits, kept visible in the output:
    * Only COCO classes 56 (chair) and 60 (dining table) are counted.
      Edge-on round tables are not recognised as "dining table" by any
      COCO model - they read as "surfboard"/"train" instead. Tables are
      therefore counted from the manifest, not from vision.
    * Vision counts a SAMPLE of each stack, so they are an upper-bound
      signal for "is there stock here", not an inventory count.

Usage:
    ml\\.venv\\Scripts\\python ml\\detect.py
    ml\\.venv\\Scripts\\python ml\\detect.py --conf 0.15 --no-tta
"""
import argparse
import json
import os
import sys
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent
REPO = ROOT.parent
PHOTOS = REPO / "20photo" / "pictures"
OUT = ROOT / "detections.json"
APP_OUT = REPO / "src" / "data" / "detections.json"
ANNOTATED = ROOT / "dataset" / "ANNOTATED"

# COCO class ids we track.
CHAIR_ID, TABLE_ID = 56, 60
TRACKED = {CHAIR_ID: "chair", TABLE_ID: "dining-table"}

DEFAULT_CONF = 0.10
DEFAULT_WEIGHTS = ["yolo11m.pt", "yolo11s.pt"]
VALID_EXT = {".jpg", ".jpeg", ".png", ".webp"}


def resolve_weights() -> str:
    """Pick the first weights file that actually exists on disk."""
    override = os.environ.get("YOLO_WEIGHTS")
    if override:
        return override
    for name in DEFAULT_WEIGHTS:
        candidate = ROOT / name
        if candidate.exists():
            return str(candidate)
    # Nothing on disk: let ultralytics fetch the default (yolo11s.pt).
    return "yolo11s.pt"


def parse_args() -> argparse.Namespace:
    ap = argparse.ArgumentParser(description="YOLO detection over warehouse photos")
    ap.add_argument("--conf", type=float, default=float(os.environ.get("YOLO_CONF", DEFAULT_CONF)),
                    help=f"confidence floor (default {DEFAULT_CONF})")
    ap.add_argument("--weights", default=os.environ.get("YOLO_WEIGHTS"),
                    help="path to weights file")
    ap.add_argument("--no-tta", action="store_true", help="disable test-time augmentation")
    ap.add_argument("--limit", type=int, default=0, help="only process the first N photos")
    return ap.parse_args()


def main() -> int:
    args = parse_args()
    if not PHOTOS.exists():
        print(f"ERROR: no photos at {PHOTOS}", file=sys.stderr)
        return 1
    try:
        from ultralytics import YOLO
    except ImportError:
        print("ERROR: ultralytics not installed.", file=sys.stderr)
        return 2

    weights = args.weights or resolve_weights()
    use_tta = not args.no_tta
    ANNOTATED.mkdir(parents=True, exist_ok=True)

    print(f"weights: {weights}")
    print(f"conf: {args.conf}   tta: {use_tta}")
    model = YOLO(weights)
    names = model.names

    photos = sorted(p for p in PHOTOS.iterdir() if p.suffix.lower() in VALID_EXT)
    if args.limit:
        photos = photos[: args.limit]
    print(f"photos: {len(photos)}")

    results = []
    totals = {"chairs": 0, "tables": 0}
    photos_with_signal = 0
    ignored_total: dict[str, int] = {}

    for i, photo in enumerate(photos, 1):
        print(f"  [{i}/{len(photos)}] {photo.name} ...", end=" ", flush=True)
        res = model(str(photo), conf=args.conf, augment=use_tta, verbose=False)[0]

        boxes = []
        ignored: dict[str, int] = {}
        for b in res.boxes:
            cls_id = int(b.cls[0])
            conf = round(float(b.conf[0]), 4)
            if cls_id not in TRACKED:
                label = names[cls_id] if cls_id < len(names) else str(cls_id)
                ignored[label] = ignored.get(label, 0) + 1
                continue
            boxes.append({
                "label": TRACKED[cls_id],
                "confidence": conf,
                "bbox": [round(float(v), 1) for v in b.xyxy[0].tolist()],
            })

        for label, count in ignored.items():
            ignored_total[label] = ignored_total.get(label, 0) + count

        chairs = [b for b in boxes if b["label"] == "chair"]
        tables = [b for b in boxes if b["label"] == "dining-table"]
        top = max((b["confidence"] for b in boxes), default=0)
        if boxes:
            photos_with_signal += 1

        results.append({
            "file": str(photo.relative_to(REPO)),
            "name": photo.stem,
            "model": Path(weights).stem,
            "threshold": args.conf,
            "detectedChairs": len(chairs),
            "detectedTables": len(tables),
            "topConfidence": round(top, 4),
            "boxes": boxes,
            "ignoredClasses": ignored,
        })
        print(f"chairs={len(chairs)} tables={len(tables)} top={top:.3f}"
              + (f" ignored={ignored}" if ignored else ""))

        try:
            res.save(filename=str(ANNOTATED / photo.name))
        except Exception:  # noqa: BLE001
            pass

    totals["chairs"] = sum(r["detectedChairs"] for r in results)
    totals["tables"] = sum(r["detectedTables"] for r in results)

    payload = {
        "model": f"{Path(weights).stem} (COCO pretrained)",
        "weights": Path(weights).name,
        "threshold": args.conf,
        "tta": use_tta,
        "generatedAt": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "photoCount": len(results),
        "photosWithSignal": photos_with_signal,
        "totals": totals,
        "ignoredClasses": ignored_total,
        "detections": results,
        "note": (
            "Real YOLO11 inference over the user's warehouse photos. "
            "Counts are a vision sample of each stack, not an inventory count: "
            "COCO models miss stacked chairs and never recognise edge-on round "
            "tables, so tables stay manifest-verified. Low-confidence hits are "
            "reported, never auto-confirmed."
        ),
    }

    OUT.write_text(json.dumps(payload, indent=2), encoding="utf-8")
    APP_OUT.parent.mkdir(parents=True, exist_ok=True)
    APP_OUT.write_text(json.dumps(payload, indent=2), encoding="utf-8")

    print(f"\nwrote {OUT.relative_to(REPO)} + {APP_OUT.relative_to(REPO)}")
    print(f"totals: {totals['chairs']} chairs, {totals['tables']} tables "
          f"across {len(results)} photos ({photos_with_signal} with signal)")
    if ignored_total:
        print(f"ignored classes: {ignored_total}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

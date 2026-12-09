"""detect.py — real YOLO inference over the user's warehouse photos."""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
REPO = ROOT.parent
PHOTOS = REPO / "20photo" / "pictures"
OUT = ROOT / "detections.json"
APP_OUT = REPO / "src" / "data" / "detections.json"
ANNOTATED = ROOT / "dataset" / "ANNOTATED"
CHAIR_ID, TABLE_ID = 56, 60
TRACKED = {CHAIR_ID: "chair", TABLE_ID: "dining-table"}
THRESHOLD = 0.45
VALID_EXT = {".jpg", ".jpeg", ".png", ".webp"}


def main() -> int:
    if not PHOTOS.exists():
        print(f"ERROR: no photos at {PHOTOS}", file=sys.stderr)
        return 1
    try:
        from ultralytics import YOLO
    except ImportError:
        print("ERROR: ultralytics not installed.", file=sys.stderr)
        return 2
    ANNOTATED.mkdir(parents=True, exist_ok=True)
    model = YOLO("yolo11s.pt")
    print("model loaded: yolo11s.pt (COCO pretrained)")
    photos = sorted(p for p in PHOTOS.iterdir() if p.suffix.lower() in VALID_EXT)
    print(f"photos: {len(photos)}")
    results = []
    for i, photo in enumerate(photos, 1):
        print(f"  [{i}/{len(photos)}] {photo.name} ...", end=" ", flush=True)
        res = model(str(photo), conf=THRESHOLD, verbose=False)[0]
        boxes = []
        for b in res.boxes:
            cls_id = int(b.cls[0])
            if cls_id not in TRACKED:
                continue
            boxes.append({
                "label": TRACKED[cls_id],
                "confidence": round(float(b.conf[0]), 4),
                "bbox": [round(float(v), 1) for v in b.xyxy[0].tolist()],
            })
        chairs = [b for b in boxes if b["label"] == "chair"]
        tables = [b for b in boxes if b["label"] == "dining-table"]
        top = max((b["confidence"] for b in boxes), default=0)
        results.append({
            "file": str(photo.relative_to(REPO)),
            "name": photo.stem,
            "model": "yolo11s",
            "threshold": THRESHOLD,
            "detectedChairs": len(chairs),
            "detectedTables": len(tables),
            "topConfidence": round(top, 4),
            "boxes": boxes,
        })
        print(f"chairs={len(chairs)} tables={len(tables)} top={top:.2f}")
        try:
            res.save(filename=str(ANNOTATED / photo.name))
        except Exception:
            pass
    payload = {
        "model": "yolo11s (COCO pretrained)",
        "threshold": THRESHOLD,
        "photoCount": len(results),
        "detections": results,
        "note": "Real YOLO inference on the user's warehouse photos. "
                "Tent kits are manifest-verified, not vision-confirmed.",
    }
    OUT.write_text(json.dumps(payload, indent=2))
    APP_OUT.parent.mkdir(parents=True, exist_ok=True)
    APP_OUT.write_text(json.dumps(payload, indent=2))
    tc = sum(r["detectedChairs"] for r in results)
    tt = sum(r["detectedTables"] for r in results)
    print(f"\nwrote {OUT.relative_to(REPO)} + {APP_OUT.relative_to(REPO)}")
    print(f"totals: {tc} chairs, {tt} tables across {len(results)} photos")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

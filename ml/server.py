"""server.py - FastAPI live YOLO inference service for the camera panel.

Endpoints:
  GET  /health            -> {"status":"ok","model":..., "threshold":...}
  POST /detect            -> accepts a base64 image, returns detections JSON
  POST /detect?conf=0.05  -> override the confidence floor per request

Run:  ml/.venv/Scripts/python -m uvicorn ml.server:app --port 8765

Config (env):
  YOLO_WEIGHTS      path to weights (default: ml/yolo11m.pt, else ml/yolo11s.pt)
  YOLO_CONF         default confidence floor (default 0.10 - measured floor
                    for stacked-chair photos; 0.45 discarded every detection)
  YOLO_TTA          "0" disables test-time augmentation (faster, fewer boxes)
  YOLO_ALLOWED_ORIGIN  CORS origin (default "*" - set it in production)

Notes:
  * Only COCO classes 56 (chair) and 60 (dining table) are reported.
  * Classes the model saw but that are not inventory are returned under
    "diagnostics.ignoredClasses" so the UI can explain a low count
    instead of showing a bare zero.
"""
from __future__ import annotations

import base64
import io
import os
from pathlib import Path

from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

ROOT = Path(__file__).resolve().parent

CHAIR_ID, TABLE_ID = 56, 60
TRACKED = {CHAIR_ID: "chair", TABLE_ID: "dining-table"}
DEFAULT_CONF = float(os.environ.get("YOLO_CONF", "0.10"))
USE_TTA = os.environ.get("YOLO_TTA", "1") not in ("0", "false", "False")

app = FastAPI(title="EventLoop YOLO Service")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[os.environ.get("YOLO_ALLOWED_ORIGIN", "*")],
    allow_methods=["*"],
    allow_headers=["*"],
)

_model = None
_names: list[str] = []


def resolve_weights() -> str:
    override = os.environ.get("YOLO_WEIGHTS")
    if override:
        return override
    for name in ("yolo11m.pt", "yolo11s.pt"):
        candidate = ROOT / name
        if candidate.exists():
            return str(candidate)
    return "yolo11s.pt"


def get_model():
    global _model, _names
    if _model is None:
        from ultralytics import YOLO
        weights = resolve_weights()
        _model = YOLO(weights)
        _names = list(_model.names.values())
    return _model


class DetectRequest(BaseModel):
    image: str  # base64-encoded JPEG/PNG


@app.get("/health")
def health():
    return {
        "status": "ok",
        "model": Path(resolve_weights()).stem,
        "threshold": DEFAULT_CONF,
        "tta": USE_TTA,
        "trackedClasses": sorted(TRACKED.values()),
    }


@app.post("/detect")
def detect(req: DetectRequest, conf: float = Query(DEFAULT_CONF, ge=0.01, le=1.0)):
    raw = base64.b64decode(req.image.split(",")[-1])
    from PIL import Image

    img = Image.open(io.BytesIO(raw)).convert("RGB")
    model = get_model()

    res = model(img, conf=conf, augment=USE_TTA, verbose=False)[0]

    boxes = []
    ignored: dict[str, int] = {}
    for b in res.boxes:
        cls_id = int(b.cls[0])
        if cls_id not in TRACKED:
            label = _names[cls_id] if cls_id < len(_names) else str(cls_id)
            ignored[label] = ignored.get(label, 0) + 1
            continue
        boxes.append({
            "label": TRACKED[cls_id],
            "confidence": round(float(b.conf[0]), 4),
            "bbox": [round(float(v), 1) for v in b.xyxy[0].tolist()],
        })

    chairs = sum(1 for b in boxes if b["label"] == "chair")
    tables = sum(1 for b in boxes if b["label"] == "dining-table")
    return {
        "detectedChairs": chairs,
        "detectedTables": tables,
        "topConfidence": max((b["confidence"] for b in boxes), default=0),
        "boxes": boxes,
        "diagnostics": {
            "model": Path(resolve_weights()).stem,
            "threshold": conf,
            "tta": USE_TTA,
            "ignoredClasses": ignored,
        },
    }

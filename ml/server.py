"""server.py — FastAPI live YOLO inference service for the camera panel.

Endpoints:
  GET  /health          -> {"status":"ok","model":"yolo11s"}
  POST /detect           -> accepts a base64 image, returns detections JSON

Run:  ml/.venv/Scripts/python -m uvicorn ml.server:app --port 8765
"""
from __future__ import annotations
import base64
import io

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

app = FastAPI(title="EventLoop YOLO Service")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

CHAIR_ID, TABLE_ID = 56, 60
TRACKED = {CHAIR_ID: "chair", TABLE_ID: "dining-table"}
THRESHOLD = 0.45
_model = None


def get_model():
    global _model
    if _model is None:
        from ultralytics import YOLO
        _model = YOLO("yolo11s.pt")
    return _model


class DetectRequest(BaseModel):
    image: str  # base64-encoded JPEG/PNG


@app.get("/health")
def health():
    return {"status": "ok", "model": "yolo11s", "threshold": THRESHOLD}


@app.post("/detect")
def detect(req: DetectRequest):
    raw = base64.b64decode(req.image.split(",")[-1])
    from PIL import Image
    img = Image.open(io.BytesIO(raw)).convert("RGB")
    model = get_model()
    res = model(img, conf=THRESHOLD, verbose=False)[0]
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
    chairs = sum(1 for b in boxes if b["label"] == "chair")
    tables = sum(1 for b in boxes if b["label"] == "dining-table")
    return {
        "detectedChairs": chairs,
        "detectedTables": tables,
        "topConfidence": max((b["confidence"] for b in boxes), default=0),
        "boxes": boxes,
    }

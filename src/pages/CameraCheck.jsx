/**
 * CameraCheck — mobile camera detection with TensorFlow.js COCO-SSD.
 * Loads model from CDN. Uses rear camera via getUserMedia.
 * Draws boxes around "chair" class with live count + confidence.
 * "Compare to batch" feature: within 10% = green, lower = amber, <50% conf = grey.
 * Includes "Upload photo instead" and "Simulate detection" fallbacks.
 * After detection, shows "Confirm these are ours" or "Not our inventory" buttons.
 * Pushes each result into shared state so the dashboard logs it.
 */
import { useRef, useState, useEffect, useCallback } from 'react';
import { useApp } from '../state/AppContext.jsx';
import visionAudit from '../data/detections.json';

// Items we track in our inventory (mapped from data types to COCO-SSD classes).
// gold-chair → "chair", round-table → "dining table"
const TYPE_TO_COCO = {
  'gold-chair': 'chair',
  'round-table': 'dining table',
};

// All COCO-SSD classes that we consider "not in our inventory" when detected.
const INVENTORY_CLASSES = Object.values(TYPE_TO_COCO);

// Real YOLO11 inference over the warehouse photo set — the output of
// `ml/detect.py` (yolo11m @ conf 0.10 + TTA). Regenerate with:
//   ml\.venv\Scripts\python ml\detect.py
const AUDIT_TOP = [...(visionAudit.detections || [])]
  .filter((d) => d.detectedChairs > 0)
  .sort((a, b) => b.detectedChairs - a.detectedChairs)
  .slice(0, 4);

export default function CameraCheck() {
  const { scenario, addCameraEvent, markBatchInTransit, confirmUnidentified, confidenceThreshold, setConfidenceThreshold } = useApp();
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const modelRef = useRef(null);
  const streamRef = useRef(null);
  const loopRef = useRef(false); // mutable flag for detection loop

  const [modelStatus, setModelStatus] = useState('idle');
  const [cameraActive, setCameraActive] = useState(false);
  const [detections, setDetections] = useState([]);
  const [selectedBatch, setSelectedBatch] = useState(null);
  const [resultStatus, setResultStatus] = useState(null);
  const [resultLabel, setResultLabel] = useState('');
  const [toast, setToast] = useState(null);
  const [uploadedImage, setUploadedImage] = useState(null);
  const [pendingConfirm, setPendingConfirm] = useState(false); // show confirm buttons after detection

  // Filter batches that contain item types we can detect with COCO-SSD.
  const batches = scenario.batches.filter((b) =>
    (b.contents || []).some((c) => TYPE_TO_COCO[c.type])
  );

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  }

  // Load COCO-SSD model from CDN on mount.
  // We try multiple CDN fallbacks in case one is blocked.
  useEffect(() => {
    let cancelled = false;

    async function loadModel() {
      setModelStatus('loading');
      try {
        // Try jsdelivr first, then unpkg, then cloudflare as fallbacks.
        const cdnSources = [
          'https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.min.js',
          'https://unpkg.com/@tensorflow/tfjs@4.22.0/dist/tf.min.js',
        ];
        const ssdSources = [
          'https://cdn.jsdelivr.net/npm/@tensorflow-models/coco-ssd@2.2.3/dist/coco-ssd.min.js',
          'https://unpkg.com/@tensorflow-models/coco-ssd@2.2.3/dist/coco-ssd.min.js',
        ];

        // Load TF.js
        if (!window.tf) {
          let tfLoaded = false;
          for (const src of cdnSources) {
            try {
              await loadScript(src);
              if (window.tf) { tfLoaded = true; break; }
            } catch { /* try next */ }
          }
          if (!tfLoaded) throw new Error('Could not load TensorFlow.js from any CDN');
        }

        // Load COCO-SSD
        if (!window.cocossd) {
          let ssdLoaded = false;
          for (const src of ssdSources) {
            try {
              await loadScript(src);
              if (window.cocossd) { ssdLoaded = true; break; }
            } catch { /* try next */ }
          }
          if (!ssdLoaded) throw new Error('Could not load COCO-SSD from any CDN');
        }

        const model = await window.cocossd.load({ base: 'lite_mobilenet_v2' });
        if (cancelled) return;
        modelRef.current = model;
        setModelStatus('ready');
      } catch (err) {
        console.error('Model load failed:', err);
        if (!cancelled) setModelStatus('error');
      }
    }
    loadModel();
    return () => {
      cancelled = true;
      loopRef.current = false;
      stopCamera();
    };
  }, []);

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const existing = document.querySelector(`script[src="${src}"]`);
      if (existing) return resolve();
      const script = document.createElement('script');
      script.src = src;
      script.onload = resolve;
      script.onerror = reject;
      document.head.appendChild(script);
    });
  }

  // Start rear camera.
  async function startCamera() {
    // Check if getUserMedia is available.
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showToast('Camera not supported in this browser. Use "Upload photo" instead.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      });
      streamRef.current = stream;
      videoRef.current.srcObject = stream;
      await videoRef.current.play();
      setCameraActive(true);
      loopRef.current = true;
      detectLoop();
    } catch (err) {
      console.error('Camera error:', err);
      if (err.name === 'NotAllowedError') {
        showToast('Camera permission denied. Allow camera access in your browser.');
      } else if (err.name === 'NotFoundError') {
        showToast('No camera found. Use "Upload photo" or "Simulate" instead.');
      } else if (location.protocol !== 'https:' && location.hostname !== 'localhost') {
        showToast('Camera needs HTTPS or localhost. Use "Upload photo" instead.');
      } else {
        showToast('Camera error. Use "Upload photo" or "Simulate" instead.');
      }
    }
  }

  function stopCamera() {
    loopRef.current = false;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }

  // Detection loop — uses mutable ref instead of stale state.
  // If model is still loading, it retries every second.
  const detectLoop = useCallback(async () => {
    if (!loopRef.current || !videoRef.current) return;

    // If model isn't ready yet, wait and retry.
    if (!modelRef.current) {
      if (loopRef.current) setTimeout(detectLoop, 1000);
      return;
    }

    try {
      if (videoRef.current.readyState >= 2) {
        const predictions = await modelRef.current.detect(videoRef.current);
        setDetections(predictions);
        drawDetections(predictions);

        if (selectedBatch) {
          compareDetections(predictions, selectedBatch);
        }
      }
    } catch {
      // Silently ignore frame errors.
    }

    if (loopRef.current) {
      requestAnimationFrame(detectLoop);
    }
  }, [selectedBatch]);

  // Draw detection boxes on canvas overlay.
  function drawDetections(predictions) {
    const canvas = canvasRef.current;
    const video = videoRef.current;
    if (!canvas || !video) return;

    const vw = video.videoWidth || 640;
    const vh = video.videoHeight || 480;
    if (canvas.width !== vw) canvas.width = vw;
    if (canvas.height !== vh) canvas.height = vh;

    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    for (const pred of predictions) {
      const [x, y, w, h] = pred.bbox;
      const isTracked = INVENTORY_CLASSES.includes(pred.class);
      const isConfident = pred.score > 0.5;

      let color;
      if (!isConfident) color = '#94a3b8';       // grey — low confidence
      else if (!isTracked) color = '#94a3b8';     // grey — not in inventory
      else color = '#16a34a';                     // green — tracked item

      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.strokeRect(x, y, w, h);

      // Label background
      const label = `${pred.class} ${(pred.score * 100).toFixed(0)}%`;
      ctx.font = 'bold 16px sans-serif';
      const textW = ctx.measureText(label).width;
      ctx.fillStyle = color;
      ctx.fillRect(x, y > 20 ? y - 22 : y, textW + 8, 22);
      ctx.fillStyle = '#fff';
      ctx.fillText(label, x + 4, y > 20 ? y - 6 : y + 15);
    }
  }

  // Compare detections to expected batch count.
  function compareDetections(predictions, batch) {
    // Get the first detectable content item from the package.
    const detectable = (batch.contents || []).find((c) => TYPE_TO_COCO[c.type]);
    if (!detectable) {
      setResultStatus('unidentified');
      setResultLabel('No detectable item type in this package.');
      return;
    }
    const cocoClass = TYPE_TO_COCO[detectable.type];
    const trackedDetections = predictions.filter(
      (p) => p.class === cocoClass && p.score >= confidenceThreshold
    );
    const detectedCount = trackedDetections.length;
    const expectedCount = detectable.qty;

    if (detectedCount === 0) {
      // Check if any non-tracked objects were detected.
      const otherObjects = predictions.filter(
        (p) => !INVENTORY_CLASSES.includes(p.class) && p.score >= confidenceThreshold
      );
      if (otherObjects.length > 0) {
        setResultStatus('not-in-system');
        setResultLabel(`Detected ${otherObjects[0].class} — not in inventory. No action needed.`);
        return;
      }
      // Low confidence detections only.
      const lowConf = predictions.filter(
        (p) => p.class === cocoClass && p.score < confidenceThreshold
      );
      if (lowConf.length > 0) {
        setResultStatus('unidentified');
        setResultLabel('Unidentified. Awaiting crew confirmation.');
        return;
      }
      setResultStatus('unidentified');
      setResultLabel('No chairs detected. Check camera angle or lighting.');
      return;
    }

    const diff = Math.abs(detectedCount - expectedCount);
    const withinTolerance = diff <= Math.max(1, expectedCount * 0.1);

    if (withinTolerance) {
      setResultStatus('verified');
      setResultLabel(`Count verified — detected ${detectedCount}, expected ${expectedCount}.`);
    } else if (detectedCount < expectedCount) {
      setResultStatus('mismatch');
      setResultLabel(`Possible missing: detected ${detectedCount}, expected ${expectedCount}. Awaiting crew confirmation.`);
    } else {
      setResultStatus('verified');
      setResultLabel(`Count verified — detected ${detectedCount}, expected ${expectedCount}.`);
    }
  }

  // Handle photo upload — run detection on uploaded image.
  async function handlePhotoUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    // Stop camera if running — we're switching to uploaded image mode.
    stopCamera();
    setDetections([]);
    setResultStatus(null);
    setResultLabel('');

    const img = new Image();
    img.onload = async () => {
      setUploadedImage(img.src);
      setPendingConfirm(false);

      if (!modelRef.current) {
        showToast('Model not ready yet. Try "Simulate detection".');
        return;
      }

      try {
        const predictions = await modelRef.current.detect(img);
        setDetections(predictions);
        drawDetectionsOnImage(predictions, img);

        if (selectedBatch) {
          compareDetections(predictions, selectedBatch);
        } else {
          // No batch selected — just show raw detections.
          if (predictions.length > 0) {
            const hasTracked = predictions.some(
              (p) => INVENTORY_CLASSES.includes(p.class) && p.score > 0.5
            );
            if (hasTracked) {
              setResultStatus('verified');
              setResultLabel(`Detected ${predictions.length} object(s). Select a batch to compare.`);
            } else {
              setResultStatus('not-in-system');
              setResultLabel(`Detected ${predictions[0].class} — not in inventory.`);
            }
          } else {
            setResultStatus('unidentified');
            setResultLabel('No objects detected in image.');
          }
        }
        setPendingConfirm(true);
      } catch (err) {
        console.error('Detection failed:', err);
        showToast('Detection failed. Try "Simulate detection".');
      }
    };
    img.onerror = () => showToast('Could not load image. Try another file.');
    img.src = URL.createObjectURL(file);
  }

  // Draw detections on uploaded image.
  function drawDetectionsOnImage(predictions, img) {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Scale canvas to displayed size for crisp overlay.
    const maxW = 800;
    const scale = Math.min(1, maxW / img.naturalWidth);
    canvas.width = img.naturalWidth * scale;
    canvas.height = img.naturalHeight * scale;

    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    // Draw boxes scaled to canvas size.
    for (const pred of predictions) {
      const [x, y, w, h] = pred.bbox;
      const sx = x * scale;
      const sy = y * scale;
      const sw = w * scale;
      const sh = h * scale;

      const isTracked = INVENTORY_CLASSES.includes(pred.class);
      const isConfident = pred.score > 0.5;

      let color;
      if (!isConfident) color = '#94a3b8';
      else if (!isTracked) color = '#94a3b8';
      else color = '#16a34a';

      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.strokeRect(sx, sy, sw, sh);

      const label = `${pred.class} ${(pred.score * 100).toFixed(0)}%`;
      ctx.font = 'bold 14px sans-serif';
      const textW = ctx.measureText(label).width;
      ctx.fillStyle = color;
      ctx.fillRect(sx, sy > 20 ? sy - 20 : sy, textW + 8, 20);
      ctx.fillStyle = '#fff';
      ctx.fillText(label, sx + 4, sy > 20 ? sy - 6 : sy + 14);
    }
  }

  // Log detection result to shared state (dashboard camera log).
  function logToDashboard(statusOverride) {
    const detectable = selectedBatch
      ? (selectedBatch.contents || []).find((c) => TYPE_TO_COCO[c.type])
      : null;
    const cocoClass = detectable ? TYPE_TO_COCO[detectable.type] : 'chair';
    const trackedDetections = detections.filter(
      (p) => p.class === cocoClass && p.score >= confidenceThreshold
    );
    const detectedCount = trackedDetections.length;
    const expectedCount = detectable?.qty || 0;
    const finalStatus = statusOverride || resultStatus || 'unidentified';

    addCameraEvent({
      batchId: selectedBatch?.id || 'UNKNOWN',
      detectedClass: cocoClass,
      detectedCount,
      expectedCount,
      confidence: trackedDetections[0]?.score || detections[0]?.score || 0,
      status: finalStatus,
      note: resultLabel || 'Detection logged.',
    });
    showToast('Result logged to dashboard.');
    setPendingConfirm(false);
  }

  // Confirm these are our chairs → log as verified (or mismatch if count differs).
  function confirmOurs() {
    logToDashboard(resultStatus === 'not-in-system' ? 'verified' : resultStatus);
  }

  // Mark as not our inventory → log as unidentified.
  function markNotOurs() {
    setResultStatus('unidentified');
    setResultLabel('Unidentified chair stack. Awaiting crew confirmation.');
    logToDashboard('unidentified');
  }

  // Simulate detection — fallback if camera/model fails.
  function simulateDetection() {
    if (!selectedBatch) {
      showToast('Select a package first.');
      return;
    }
    stopCamera();
    setUploadedImage(null);

    const detectable = (selectedBatch.contents || []).find((c) => TYPE_TO_COCO[c.type]);
    if (!detectable) {
      showToast('No detectable item in this package.');
      return;
    }
    const expected = detectable.qty;
    const detected = Math.floor(expected * 0.7); // Simulate 30% missing

    setResultStatus('mismatch');
    setResultLabel(`Possible missing: detected ${detected}, expected ${expected}. Awaiting crew confirmation.`);

    setDetections([]);
    setPendingConfirm(true);

    addCameraEvent({
      batchId: selectedBatch.id,
      detectedClass: TYPE_TO_COCO[detectable.type],
      detectedCount: detected,
      expectedCount: expected,
      confidence: 0.85,
      status: 'mismatch',
      note: `Simulated: detected ${detected}, expected ${expected}.`,
    });
    showToast('Simulated result logged to dashboard.');
  }

  const statusColors = {
    verified: 'bg-safe/10 text-safe border-safe/30',
    mismatch: 'bg-uncertain/10 text-uncertain border-uncertain/30',
    unidentified: 'bg-slate-100 text-slate-500 border-slate-300',
    'not-in-system': 'bg-slate-100 text-slate-500 border-slate-300',
  };

  return (
    <div className="p-4 pb-20 space-y-4 animate-fade-in">
      <div>
        <h1 className="text-xl font-bold text-navy">Camera Check</h1>
        <p className="text-sm text-slate-400 mt-1">Detect and count chairs with AI.</p>
      </div>

      {/* Model status */}
      <div className="flex items-center gap-2 text-xs">
        <span className={`w-2 h-2 rounded-full ${
          modelStatus === 'ready' ? 'bg-safe' :
          modelStatus === 'loading' ? 'bg-uncertain animate-pulse' :
          modelStatus === 'error' ? 'bg-alert' : 'bg-slate-300'
        }`} />
        <span className="text-slate-500">
          {modelStatus === 'ready' ? 'AI model ready (COCO-SSD)' :
           modelStatus === 'loading' ? 'Loading AI model… (you can start camera)' :
           modelStatus === 'error' ? 'Model failed — use Simulate or Upload' : 'Initializing…'}
        </span>
      </div>

      {/* Offline YOLO audit — real inference over the warehouse photo set */}
      <div className="border border-slate-200 bg-card p-3">
        <div className="flex items-center justify-between mb-2">
          <label className="text-xs font-medium text-slate-400 uppercase tracking-wider">
            Offline vision audit
          </label>
          <span className="text-[10px] font-mono text-slate-400">
            {(visionAudit.model || '').split(' ')[0]} @ {Math.round((visionAudit.threshold || 0) * 100)}%
          </span>
        </div>

        <div className="grid grid-cols-4 gap-2 text-center">
          <div className="bg-white border border-slate-200 rounded-lg py-2">
            <div className="font-mono text-lg text-navy tabular">{visionAudit.photoCount ?? 0}</div>
            <div className="text-[10px] text-slate-400">photos</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg py-2">
            <div className="font-mono text-lg text-navy tabular">{visionAudit.photosWithSignal ?? 0}</div>
            <div className="text-[10px] text-slate-400">with signal</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg py-2">
            <div className="font-mono text-lg text-teal tabular">{visionAudit.totals?.chairs ?? 0}</div>
            <div className="text-[10px] text-slate-400">chairs</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg py-2">
            <div className="font-mono text-lg text-teal tabular">{visionAudit.totals?.tables ?? 0}</div>
            <div className="text-[10px] text-slate-400">tables</div>
          </div>
        </div>

        {AUDIT_TOP.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-2">
            {AUDIT_TOP.map((d) => (
              <span key={d.name} className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-500">
                {d.name}: {d.detectedChairs} chairs
              </span>
            ))}
          </div>
        )}

        <p className="text-[10px] text-slate-400 mt-2">
          Real {visionAudit.model} inference over {visionAudit.photoCount} warehouse photos
          {visionAudit.tta ? ' with test-time augmentation' : ''}. Vision samples each stack, so it
          signals that stock is present — it is not an inventory count. Edge-on round tables are not
          recognised by COCO, so table totals stay manifest-verified.
        </p>
      </div>

      {/* Confidence threshold slider */}
      <div className="border border-slate-200 bg-card p-3">
        <div className="flex items-center justify-between mb-1">
          <label className="text-xs font-medium text-slate-400 uppercase tracking-wider">
            Confidence threshold
          </label>
          <span className="font-mono text-sm text-navy tabular">
            {Math.round(confidenceThreshold * 100)}%
          </span>
        </div>
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={confidenceThreshold}
          onChange={(e) => setConfidenceThreshold(parseFloat(e.target.value))}
          className="w-full accent-teal"
        />
        <p className="text-[10px] text-slate-400 mt-1">
          Detections below this score fall through to QR confirmation — never auto-confirm.
        </p>
      </div>

      {/* Batch selector */}
      <div>
        <label className="text-xs font-medium text-slate-400 uppercase mb-1.5 block">Compare to batch</label>
        <select
          value={selectedBatch?.id || ''}
          onChange={(e) => {
            const batch = batches.find((b) => b.id === e.target.value);
            setSelectedBatch(batch || null);
            setResultStatus(null);
            setResultLabel('');
            setPendingConfirm(false);
          }}
          className="w-full p-2.5 rounded-lg border border-slate-200 bg-white text-sm text-navy"
        >
          <option value="">Select a package…</option>
          {batches.map((b) => {
            const detectableContent = (b.contents || []).find((c) => TYPE_TO_COCO[c.type]);
            return (
              <option key={b.id} value={b.id}>
                {b.name} — {detectableContent.qty} {detectableContent.type.replace(/-/g, ' ')}
              </option>
            );
          })}
        </select>
      </div>

      {/* Camera / image display area */}
      <div className="relative bg-slate-900 rounded-xl overflow-hidden aspect-[4/3] flex items-center justify-center">
        <video
          ref={videoRef}
          className={cameraActive ? 'absolute inset-0 w-full h-full object-cover' : 'hidden'}
          playsInline
          muted
        />
        <canvas
          ref={canvasRef}
          className={cameraActive || uploadedImage ? 'absolute inset-0 w-full h-full object-contain' : 'hidden'}
        />
        {!cameraActive && !uploadedImage && (
          <div className="text-center text-slate-400 p-6">
            <p className="text-3xl mb-2">◉</p>
            <p className="text-sm">Camera preview will appear here</p>
          </div>
        )}
      </div>

      {/* Action buttons */}
      <div className="grid grid-cols-2 gap-2">
        {!cameraActive ? (
          <button
            onClick={startCamera}
            className="py-3 rounded-xl bg-teal text-white text-sm font-semibold hover:bg-teal-dark"
          >
            Start camera
          </button>
        ) : (
          <button
            onClick={stopCamera}
            className="py-3 rounded-xl bg-alert text-white text-sm font-semibold"
          >
            Stop camera
          </button>
        )}
        <label className="py-3 rounded-xl bg-white border border-slate-200 text-navy text-sm font-semibold text-center cursor-pointer hover:bg-slate-50">
          Upload photo
          <input type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} />
        </label>
        <button
          onClick={simulateDetection}
          className="col-span-2 py-3 rounded-xl bg-slate-100 text-slate-600 text-sm font-semibold hover:bg-slate-200"
        >
          Simulate detection (demo data — not a real measurement)
        </button>
      </div>

      {/* Detection result */}
      {resultStatus && (
        <div className={`rounded-xl border p-4 animate-slide-up ${statusColors[resultStatus]}`}>
          <p className="font-semibold text-sm">{resultLabel}</p>
          {resultStatus === 'mismatch' && (
            <p className="text-xs mt-1 opacity-80">Do not mark as lost — awaiting crew confirmation.</p>
          )}
          {resultStatus === 'not-in-system' && (
            <p className="text-xs mt-1 opacity-80">Detected but not tracked — no action needed.</p>
          )}
        </div>
      )}

      {/* Confirm / Not our inventory buttons — shown after detection */}
      {pendingConfirm && detections.length > 0 && (
        <div className="space-y-2 animate-slide-up">
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={confirmOurs}
              className="py-3 bg-safe text-white text-sm font-semibold hover:bg-safe/90"
            >
              Confirm ours
            </button>
            <button
              onClick={markNotOurs}
              className="py-3 bg-slate-200 text-slate-600 text-sm font-semibold hover:bg-slate-300"
            >
              Not our inventory
            </button>
          </div>
          {selectedBatch && resultStatus === 'verified' && (
            <button
              onClick={() => {
                markBatchInTransit(selectedBatch.id);
                setPendingConfirm(false);
              }}
              className="w-full py-3 bg-teal text-white text-sm font-semibold hover:bg-teal-dark animate-fade-in"
            >
              Confirm & dispatch — warehouse → in transit
            </button>
          )}
          {selectedBatch && resultStatus === 'unidentified' && (
            <button
              onClick={() => {
                confirmUnidentified(selectedBatch.id);
                setPendingConfirm(false);
              }}
              className="w-full py-3 bg-navy text-white text-sm font-semibold hover:bg-navy/90 animate-fade-in"
            >
              Crew confirms — lock count manually
            </button>
          )}
        </div>
      )}

      {/* Live detection list */}
      {detections.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-3">
          <p className="text-xs font-medium text-slate-400 uppercase mb-2">
            Detections ({detections.length})
          </p>
          <div className="space-y-1">
            {detections.slice(0, 8).map((d, i) => (
              <div key={i} className="flex justify-between text-sm">
                <span className="text-navy capitalize">
                  {d.class}
                  {!INVENTORY_CLASSES.includes(d.class) && (
                    <span className="ml-1.5 text-xs text-slate-400">(not tracked)</span>
                  )}
                </span>
                <span className={`font-medium ${
                  d.score >= confidenceThreshold ? 'text-navy' : 'text-slate-400'
                }`}>
                  {(d.score * 100).toFixed(0)}%
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 bg-navy text-white text-sm px-5 py-3 rounded-xl shadow-lg animate-slide-up max-w-[350px] text-center">
          {toast}
        </div>
      )}
    </div>
  );
}

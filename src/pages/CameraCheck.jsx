/**
 * CameraCheck — mobile camera detection with TensorFlow.js COCO-SSD.
 * Loads model from CDN. Uses rear camera via getUserMedia.
 * Draws boxes around "chair" class with live count + confidence.
 * "Compare to batch" feature: within 10% = green, lower = amber, <50% conf = grey.
 * Includes "Upload photo instead" and "Simulate detection" fallbacks.
 * Pushes each result into shared state so dashboard logs it.
 */
import { useRef, useState, useEffect } from 'react';
import { useApp } from '../state/AppContext.jsx';

// Items we track in our inventory (mapped from data types to COCO-SSD classes).
// gold-chair → "chair", round-table → "dining table"
const TYPE_TO_COCO = {
  'gold-chair': 'chair',
  'round-table': 'dining table',
};

export default function CameraCheck() {
  const { scenario, addCameraEvent } = useApp();
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const modelRef = useRef(null);
  const streamRef = useRef(null);

  const [modelStatus, setModelStatus] = useState('idle'); // idle | loading | ready | error
  const [cameraActive, setCameraActive] = useState(false);
  const [detections, setDetections] = useState([]);
  const [selectedBatch, setSelectedBatch] = useState(null);
  const [resultStatus, setResultStatus] = useState(null); // null | 'verified' | 'mismatch' | 'unidentified' | 'not-in-system'
  const [resultLabel, setResultLabel] = useState('');
  const [toast, setToast] = useState(null);
  const [uploadedImage, setUploadedImage] = useState(null);

  const batches = scenario.batches.filter((b) => TYPE_TO_COCO[b.itemType]);

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  }

  // Load COCO-SSD model from CDN.
  useEffect(() => {
    async function loadModel() {
      setModelStatus('loading');
      try {
        // Load TensorFlow.js from CDN.
        if (!window.tf) {
          await loadScript('https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.min.js');
        }
        if (!window.cocossd) {
          await loadScript('https://cdn.jsdelivr.net/npm/@tensorflow-models/coco-ssd@2.2.3/dist/coco-ssd.min.js');
        }
        const model = await window.cocossd.load({ base: 'lite_mobilenet_v2' });
        modelRef.current = model;
        setModelStatus('ready');
      } catch (err) {
        console.error('Model load failed:', err);
        setModelStatus('error');
      }
    }
    loadModel();
    // Cleanup camera on unmount.
    return () => stopCamera();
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
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      });
      streamRef.current = stream;
      videoRef.current.srcObject = stream;
      await videoRef.current.play();
      setCameraActive(true);
      detectLoop();
    } catch (err) {
      console.error('Camera error:', err);
      showToast('Camera not available. Use "Upload photo" or "Simulate" instead.');
    }
  }

  function stopCamera() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }

  // Detection loop — runs every 500ms while camera is active.
  async function detectLoop() {
    if (!modelRef.current || !videoRef.current || !cameraActive) return;

    try {
      const predictions = await modelRef.current.detect(videoRef.current);
      // Filter to relevant classes (chair, dining table) + draw all.
      setDetections(predictions);
      drawDetections(predictions);

      // Compare to selected batch.
      if (selectedBatch) {
        compareDetections(predictions, selectedBatch);
      }
    } catch (err) {
      // Silently ignore frame errors.
    }

    if (cameraActive && streamRef.current) {
      setTimeout(detectLoop, 500);
    }
  }

  // Draw detection boxes on canvas overlay.
  function drawDetections(predictions) {
    const canvas = canvasRef.current;
    const video = videoRef.current;
    if (!canvas || !video) return;

    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    for (const pred of predictions) {
      const [x, y, w, h] = pred.bbox;
      const isTracked = Object.values(TYPE_TO_COCO).includes(pred.class);
      const isConfident = pred.score > 0.5;

      let color;
      if (!isConfident) color = '#94a3b8'; // grey
      else if (!isTracked) color = '#94a3b8'; // grey (not in inventory)
      else color = '#16a34a'; // green for tracked items

      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, w, h);

      // Label
      ctx.fillStyle = color;
      ctx.font = '14px sans-serif';
      const label = `${pred.class} ${(pred.score * 100).toFixed(0)}%`;
      ctx.fillText(label, x, y > 20 ? y - 5 : y + 15);
    }
  }

  // Compare detections to expected batch count.
  function compareDetections(predictions, batch) {
    const cocoClass = TYPE_TO_COCO[batch.itemType];
    const chairDetections = predictions.filter(
      (p) => p.class === cocoClass && p.score > 0.5
    );
    const detectedCount = chairDetections.length;
    const expectedCount = batch.quantity;

    // Check for unidentified (confidence under 50%).
    const lowConfidence = predictions.some(
      (p) => p.class === cocoClass && p.score < 0.5
    );

    if (lowConfidence && detectedCount === 0) {
      setResultStatus('unidentified');
      setResultLabel('Unidentified. Awaiting crew confirmation.');
      return;
    }

    if (detectedCount === 0) {
      // Check if non-tracked objects were detected (not in system).
      const otherObjects = predictions.filter(
        (p) => !Object.values(TYPE_TO_COCO).includes(p.class) && p.score > 0.5
      );
      if (otherObjects.length > 0) {
        setResultStatus('not-in-system');
        setResultLabel(`Detected ${otherObjects[0].class} — not in inventory. No action needed.`);
        return;
      }
    }

    const diff = Math.abs(detectedCount - expectedCount);
    const withinTolerance = diff <= expectedCount * 0.1;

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

    const img = new Image();
    img.onload = async () => {
      setUploadedImage(img.src);
      if (modelRef.current) {
        const predictions = await modelRef.current.detect(img);
        setDetections(predictions);
        drawDetectionsOnImage(predictions, img);
        if (selectedBatch) {
          compareDetections(predictions, selectedBatch);
        }
        pushEvent(predictions);
      } else {
        showToast('Model not ready yet. Try "Simulate detection".');
      }
    };
    img.src = URL.createObjectURL(file);
  }

  function drawDetectionsOnImage(predictions, img) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0);
    drawDetections(predictions);
  }

  // Push result to shared state (dashboard camera log).
  function pushEvent(predictions) {
    const cocoClass = selectedBatch ? TYPE_TO_COCO[selectedBatch.itemType] : 'chair';
    const chairDetections = predictions.filter(
      (p) => p.class === cocoClass && p.score > 0.5
    );
    const detectedCount = chairDetections.length;
    const expectedCount = selectedBatch?.quantity || 0;

    let status = 'unidentified';
    if (detectedCount > 0 && expectedCount > 0) {
      const diff = Math.abs(detectedCount - expectedCount);
      status = diff <= expectedCount * 0.1 ? 'verified' : 'mismatch';
    } else if (detectedCount > 0 && expectedCount === 0) {
      status = 'not-in-system';
    }

    addCameraEvent({
      batchId: selectedBatch?.id || 'UNKNOWN',
      detectedClass: cocoClass,
      detectedCount,
      expectedCount,
      confidence: chairDetections[0]?.score || 0,
      status,
      note: resultLabel,
    });
    showToast('Result logged to dashboard.');
  }

  // Simulate detection — fallback if camera/model fails.
  function simulateDetection() {
    if (!selectedBatch) {
      showToast('Select a batch first.');
      return;
    }
    const expected = selectedBatch.quantity;
    const detected = Math.floor(expected * 0.7); // Simulate 30% missing
    const diff = expected - detected;

    setResultStatus('mismatch');
    setResultLabel(`Possible missing: detected ${detected}, expected ${expected}. Awaiting crew confirmation.`);

    setDetections([]);
    setUploadedImage(null);

    addCameraEvent({
      batchId: selectedBatch.id,
      detectedClass: TYPE_TO_COCO[selectedBatch.itemType],
      detectedCount: detected,
      expectedCount: expected,
      confidence: 0.85,
      status: 'mismatch',
      note: `Simulated: detected ${detected}, expected ${expected}.`,
    });
    showToast('Simulated result logged to dashboard.');
  }

  // Render result status colors.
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
           modelStatus === 'loading' ? 'Loading AI model…' :
           modelStatus === 'error' ? 'Model failed — use Simulate' : 'Initializing…'}
        </span>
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
          }}
          className="w-full p-2.5 rounded-lg border border-slate-200 bg-white text-sm text-navy"
        >
          <option value="">Select a batch…</option>
          {batches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.id} — {b.quantity} {b.itemType.replace(/-/g, ' ')}
            </option>
          ))}
        </select>
      </div>

      {/* Camera / image display area */}
      <div className="relative bg-slate-900 rounded-xl overflow-hidden aspect-[4/3] flex items-center justify-center">
        {/* Hidden video for detection */}
        <video
          ref={videoRef}
          className={cameraActive ? 'absolute inset-0 w-full h-full object-cover' : 'hidden'}
          playsInline
          muted
        />
        {/* Canvas overlay for boxes */}
        <canvas
          ref={canvasRef}
          className={cameraActive || uploadedImage ? 'absolute inset-0 w-full h-full object-contain' : 'hidden'}
        />
        {/* Placeholder when not active */}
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
            disabled={modelStatus !== 'ready'}
            className="py-3 rounded-xl bg-teal text-white text-sm font-semibold hover:bg-teal-dark disabled:opacity-40"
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
          Simulate detection (fallback)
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

      {/* Live detection list */}
      {detections.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-3">
          <p className="text-xs font-medium text-slate-400 uppercase mb-2">Detections ({detections.length})</p>
          <div className="space-y-1">
            {detections.slice(0, 5).map((d, i) => (
              <div key={i} className="flex justify-between text-sm">
                <span className="text-navy capitalize">{d.class}</span>
                <span className="text-slate-400">{(d.score * 100).toFixed(0)}%</span>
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

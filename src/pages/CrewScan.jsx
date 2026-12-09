/**
 * CrewScan — mobile QR scan / confirm package batch screen.
 * Crew selects or scans a QR package label and confirms.
 * Includes unreadable-QR state: "Unidentified package. Awaiting crew confirmation."
 * No financial info (no RM costs shown).
 */
import { useState } from 'react';
import { useApp } from '../state/AppContext.jsx';
import QRCodeView from '../components/QRCodeView.jsx';

export default function CrewScan() {
  const { scenario, addCameraEvent, markBatchInTransit, confirmUnidentified } = useApp();
  const [selectedBatch, setSelectedBatch] = useState(null);
  const [confirmed, setConfirmed] = useState(false);
  const [unidentified, setUnidentified] = useState(false);
  const [toast, setToast] = useState(null);

  const batches = scenario.batches;

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  }

  function selectBatch(batch) {
    setSelectedBatch(batch);
    setConfirmed(false);
    setUnidentified(false);
  }

  // Format package contents for display.
  function contentsLabel(batch) {
    return (batch.contents || [])
      .map((c) => `${c.qty} ${c.type.replace(/-/g, ' ')}`)
      .join(', ');
  }

  function confirmBatch() {
    setConfirmed(true);
    showToast(`${selectedBatch.name} confirmed — ${contentsLabel(selectedBatch)} logged.`);
    addCameraEvent({
      batchId: selectedBatch.id,
      detectedClass: selectedBatch.contents?.[0]?.type || 'package',
      detectedCount: selectedBatch.contents?.[0]?.qty || 0,
      expectedCount: selectedBatch.contents?.[0]?.qty || 0,
      status: 'verified',
      note: `Crew confirmed ${selectedBatch.name}`,
    });
  }

  function reportUnidentified() {
    setUnidentified(true);
    setSelectedBatch(null);
    showToast('Marked as unidentified — awaiting crew confirmation.');
    addCameraEvent({
      batchId: 'UNKNOWN',
      detectedClass: 'package',
      detectedCount: null,
      expectedCount: null,
      status: 'unidentified',
      note: 'Unidentified package. Awaiting crew confirmation.',
    });
  }

  return (
    <div className="p-4 pb-20 space-y-4 animate-fade-in">
      <div>
        <h1 className="text-xl font-bold text-navy">Scan Package</h1>
        <p className="text-sm text-slate-400 mt-1">Select or scan a QR package label to confirm.</p>
      </div>

      {/* Batch selection */}
      <div className="space-y-2">
        {batches.map((batch) => (
          <button
            key={batch.id}
            onClick={() => selectBatch(batch)}
            className={`w-full text-left p-4 rounded-xl border transition-colors ${
              selectedBatch?.id === batch.id
                ? 'border-teal bg-teal/5'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold text-navy text-sm">{batch.name}</p>
                <p className="text-xs text-slate-400 mt-0.5">
                  <span className="font-mono">{batch.id}</span> — {contentsLabel(batch)}
                </p>
              </div>
              <span className={`text-xs px-2 py-0.5 rounded-full ${
                batch.status === 'usable'
                  ? 'bg-safe/10 text-safe'
                  : 'bg-uncertain/10 text-uncertain'
              }`}>
                {batch.status === 'usable' ? 'OK' : 'Pending'}
              </span>
            </div>
          </button>
        ))}

        {/* Unreadable QR option */}
        <button
          onClick={reportUnidentified}
          className="w-full text-left p-4 rounded-xl border border-slate-300 border-dashed bg-slate-50 hover:bg-slate-100 transition-colors"
        >
          <div className="flex items-center gap-3">
            <span className="text-xl text-slate-400">⌷</span>
            <div>
              <p className="font-medium text-slate-600 text-sm">QR unreadable?</p>
              <p className="text-xs text-slate-400">Mark as unidentified — awaiting crew confirmation.</p>
            </div>
          </div>
        </button>
      </div>

      {/* Batch detail / confirm */}
      {selectedBatch && !unidentified && (
        <div className="bg-white rounded-xl border border-slate-200 p-4 animate-slide-up">
          <h2 className="font-semibold text-navy mb-3">Package Details</h2>

          {/* Scannable QR label — print this and stick it on the batch for the demo */}
          <div className="flex flex-col items-center mb-4 py-3 bg-slate-50 border border-slate-200">
            <QRCodeView value={selectedBatch.qrPayload || `EL1:${selectedBatch.id}`} size={150} label={selectedBatch.id} />
            <p className="text-[10px] text-slate-400 mt-1 text-center max-w-[200px]">
              Scan with any phone camera to confirm this batch.
            </p>
          </div>

          <div className="space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-slate-400">Package</span><span className="text-navy font-medium">{selectedBatch.name}</span></div>
            <div className="flex justify-between"><span className="text-slate-400">Batch ID</span><span className="font-mono text-navy">{selectedBatch.id}</span></div>
            <div className="flex justify-between"><span className="text-slate-400">Location</span><span className="text-navy">{selectedBatch.location}</span></div>
            <div className="flex justify-between"><span className="text-slate-400">Last scanned by</span><span className="text-navy">{selectedBatch.lastScannedBy}</span></div>
          </div>

          {/* Contents breakdown */}
          <div className="mt-3 pt-3 border-t border-slate-100">
            <p className="text-xs font-medium text-slate-400 uppercase mb-2">Contents</p>
            <div className="space-y-1.5">
              {(selectedBatch.contents || []).map((item, j) => (
                <div key={j} className="flex justify-between text-sm">
                  <span className="text-navy capitalize">{item.type.replace(/-/g, ' ')}</span>
                  <span className="text-navy font-semibold">{item.qty}</span>
                </div>
              ))}
            </div>
          </div>

          <button
            onClick={confirmBatch}
            disabled={confirmed}
            className={`w-full mt-4 py-3 rounded-xl font-semibold text-sm transition-colors ${
              confirmed ? 'bg-safe text-white' : 'bg-teal text-white hover:bg-teal-dark'
            }`}
          >
            {confirmed ? '✓ Confirmed' : 'Confirm package'}
          </button>

          {confirmed && (
            <button
              onClick={() => markBatchInTransit(selectedBatch.id)}
              className="w-full mt-2 py-3 bg-navy text-white font-semibold text-sm rounded-xl hover:bg-navy/90 animate-fade-in"
            >
              Dispatch — warehouse → in transit
            </button>
          )}
        </div>
      )}

      {/* Unidentified state */}
      {unidentified && (
        <div className="bg-slate-100 rounded-xl border border-slate-300 p-5 text-center animate-slide-up">
          <p className="text-slate-700 font-display font-semibold text-base">Unidentified chair stack. Awaiting crew confirmation.</p>
          <p className="text-slate-500 text-sm mt-2">Reported to manager. Do not mark as lost.</p>
          <button
            onClick={() => {
              confirmUnidentified('UNKNOWN');
              setUnidentified(false);
              showToast('Crew confirmed — count locked manually.');
            }}
            className="mt-4 px-5 py-2 bg-navy text-white text-sm font-semibold rounded-xl hover:bg-navy/90"
          >
            Crew confirms count
          </button>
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

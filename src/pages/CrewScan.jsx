/**
 * CrewScan — mobile QR scan / confirm batch screen.
 * Crew selects or scans a QR batch label and confirms.
 * Includes unreadable-QR state: "Unidentified chair stack. Awaiting crew confirmation."
 * No financial info (no RM costs shown).
 */
import { useState } from 'react';
import { useApp } from '../state/AppContext.jsx';

export default function CrewScan() {
  const { scenario, addCameraEvent } = useApp();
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

  function confirmBatch() {
    setConfirmed(true);
    showToast(`Batch ${selectedBatch.id} confirmed — ${selectedBatch.quantity} ${selectedBatch.itemType.replace(/-/g, ' ')} logged.`);
    addCameraEvent({
      batchId: selectedBatch.id,
      detectedClass: selectedBatch.itemType,
      detectedCount: selectedBatch.quantity,
      expectedCount: selectedBatch.quantity,
      status: 'verified',
      note: `Crew confirmed ${selectedBatch.quantity} units`,
    });
  }

  function reportUnidentified() {
    setUnidentified(true);
    setSelectedBatch(null);
    showToast('Marked as unidentified — awaiting crew confirmation.');
    addCameraEvent({
      batchId: 'UNKNOWN',
      detectedClass: 'chair',
      detectedCount: null,
      expectedCount: null,
      status: 'unidentified',
      note: 'Unidentified chair stack. Awaiting crew confirmation.',
    });
  }

  return (
    <div className="p-4 pb-20 space-y-4 animate-fade-in">
      <div>
        <h1 className="text-xl font-bold text-navy">Scan Batch</h1>
        <p className="text-sm text-slate-400 mt-1">Select or scan a QR batch label to confirm.</p>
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
                <p className="font-semibold text-navy text-sm">{batch.id}</p>
                <p className="text-xs text-slate-400 mt-0.5 capitalize">
                  {batch.quantity} {batch.itemType.replace(/-/g, ' ')}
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
          <h2 className="font-semibold text-navy mb-3">Batch Details</h2>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-slate-400">Batch ID</span><span className="font-mono text-navy">{selectedBatch.id}</span></div>
            <div className="flex justify-between"><span className="text-slate-400">Type</span><span className="text-navy capitalize">{selectedBatch.itemType.replace(/-/g, ' ')}</span></div>
            <div className="flex justify-between"><span className="text-slate-400">Quantity</span><span className="text-navy font-semibold">{selectedBatch.quantity}</span></div>
            <div className="flex justify-between"><span className="text-slate-400">Location</span><span className="text-navy">{selectedBatch.location}</span></div>
            <div className="flex justify-between"><span className="text-slate-400">Last scanned by</span><span className="text-navy">{selectedBatch.lastScannedBy}</span></div>
          </div>

          <button
            onClick={confirmBatch}
            disabled={confirmed}
            className={`w-full mt-4 py-3 rounded-xl font-semibold text-sm transition-colors ${
              confirmed ? 'bg-safe text-white' : 'bg-teal text-white hover:bg-teal-dark'
            }`}
          >
            {confirmed ? '✓ Confirmed' : 'Confirm batch'}
          </button>
        </div>
      )}

      {/* Unidentified state */}
      {unidentified && (
        <div className="bg-slate-100 rounded-xl border border-slate-300 p-5 text-center animate-slide-up">
          <p className="text-slate-500 font-medium text-sm">Unidentified chair stack.</p>
          <p className="text-slate-400 text-sm mt-1">Awaiting crew confirmation.</p>
          <p className="text-xs text-slate-400 mt-2">Reported to manager. Do not mark as lost.</p>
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

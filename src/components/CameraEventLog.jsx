/**
 * CameraEventLog — shows camera detection events on the dashboard.
 */
import { useApp } from '../state/AppContext.jsx';

export default function CameraEventLog() {
  const { cameraEvents } = useApp();

  const statusStyle = {
    verified: 'bg-safe/10 text-safe',
    mismatch: 'bg-uncertain/10 text-uncertain',
    unidentified: 'bg-slate-100 text-slate-500',
    'not-in-system': 'bg-slate-100 text-slate-500',
  };

  const statusLabel = {
    verified: 'Count verified',
    mismatch: 'Possible missing',
    unidentified: 'Unidentified',
    'not-in-system': 'Not in inventory',
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5">
      <h3 className="font-semibold text-navy mb-3">Camera Event Log</h3>

      {cameraEvents.length === 0 ? (
        <p className="text-sm text-slate-400">No camera events yet.</p>
      ) : (
        <div className="space-y-2">
          {cameraEvents.map((ev) => (
            <div key={ev.id} className="flex items-center justify-between text-sm border-b border-slate-100 pb-2 last:border-0">
              <div>
                <span className="font-mono text-xs text-slate-500">{ev.batchId || 'Unknown'}</span>
                <p className="text-navy">
                  {ev.detectedClass || ev.detectedCount != null
                    ? `Detected ${ev.detectedCount} ${ev.detectedClass || 'objects'}`
                    : 'Scan recorded'}
                </p>
                <p className="text-xs text-slate-400">
                  {new Date(ev.timestamp).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
                </p>
              </div>
              <span className={`text-xs px-2 py-0.5 rounded-full ${statusStyle[ev.status] || 'bg-slate-100'}`}>
                {statusLabel[ev.status] || ev.status}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

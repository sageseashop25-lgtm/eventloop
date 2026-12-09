/**
 * CameraEventLog — shows camera detection events on the dashboard,
 * including confidence scores and the warehouse -> in transit transition.
 */
import { useApp } from '../state/AppContext.jsx';

const STATUS_STYLE = {
  verified: 'bg-safe/10 text-safe',
  mismatch: 'bg-uncertain/10 text-uncertain',
  unidentified: 'bg-alert/10 text-alert',
  'not-in-system': 'bg-slate-100 text-slate-500',
  'in-transit': 'bg-teal/15 text-teal',
};
const STATUS_LABEL = {
  verified: 'COUNT VERIFIED',
  mismatch: 'POSSIBLE MISSING',
  unidentified: 'UNIDENTIFIED',
  'not-in-system': 'NOT IN INVENTORY',
  'in-transit': 'IN TRANSIT',
};

export default function CameraEventLog() {
  const { detections } = useApp();

  return (
    <div className="bg-card border border-slate-200 p-5">
      <h3 className="font-display font-semibold text-navy mb-3">Camera Event Log</h3>

      {detections.length === 0 ? (
        <p className="text-sm text-slate-400">No camera events yet.</p>
      ) : (
        <div className="space-y-2">
          {detections.slice(0, 8).map((ev) => (
            <div
              key={ev.id}
              className="flex items-center justify-between text-sm border-b border-slate-100 pb-2 last:border-0"
            >
              <div>
                <span className="font-mono text-xs text-slate-500">{ev.batchId || 'Unknown'}</span>
                <p className="text-navy">
                  {ev.detectedClass || ev.detectedCount != null
                    ? `Detected ${ev.detectedCount} ${ev.detectedClass || 'objects'}`
                    : 'Scan recorded'}
                  {ev.confidence != null && (
                    <span className="ml-2 text-xs font-mono text-slate-400">
                      conf {Math.round(ev.confidence * 100)}%
                    </span>
                  )}
                </p>
                <p className="text-xs text-slate-400 font-mono">
                  {new Date(ev.timestamp).toLocaleTimeString('en-US', {
                    hour: 'numeric',
                    minute: '2-digit',
                  })}
                </p>
              </div>
              <span
                className={`text-[10px] px-2 py-0.5 rounded-full ${
                  STATUS_STYLE[ev.status] || 'bg-slate-100'
                }`}
              >
                {STATUS_LABEL[ev.status] || ev.status}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

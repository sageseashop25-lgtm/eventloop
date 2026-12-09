/**
 * NetworkPanel — 5G network status, live latency, offline simulation,
 * and the buffered-events indicator that flushes on reconnect.
 */
import { useState } from 'react';
import { useApp } from '../state/AppContext.jsx';

function StatusDot({ online }) {
  return (
    <span
      className={`inline-block w-2 h-2 rounded-full ${online ? 'bg-safe' : 'bg-alert'} ${
        online ? '' : 'animate-pulse'
      }`}
    />
  );
}

export default function NetworkPanel({ compact = false }) {
  const { network, goOffline, goOnline, flushLog } = useApp();
  const [flushPulse, setFlushPulse] = useState(false);

  if (!network) return null;

  const offline = !network.online;
  const lastFlush = flushLog.current[flushLog.current.length - 1];

  function handleReconnect() {
    goOnline();
    setFlushPulse(true);
    setTimeout(() => setFlushPulse(false), 1200);
  }

  return (
    <div className={`border border-slate-200 bg-card p-4 ${compact ? '' : 'animate-slide-up'}`}>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <StatusDot online={network.online} />
          <span className="text-label-md text-slate-500 uppercase">5G Network</span>
        </div>
        <span
          className={`text-label-lg font-display tabular ${
            offline ? 'text-alert' : 'text-navy'
          }`}
        >
          {offline ? 'OFFLINE' : 'CONNECTED'}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="border border-slate-200 p-2">
          <div className="text-[10px] text-slate-400 uppercase tracking-wider">Latency</div>
          <div className="font-mono text-navy tabular">
            {network.latency != null ? `${network.latency} ms` : '—'}
          </div>
        </div>
        <div className="border border-slate-200 p-2">
          <div className="text-[10px] text-slate-400 uppercase tracking-wider">Slice</div>
          <div className="font-mono text-teal text-[11px] leading-4">{network.slice}</div>
        </div>
        <div className="border border-slate-200 p-2">
          <div className="text-[10px] text-slate-400 uppercase tracking-wider">Buffer</div>
          <div
            className={`font-mono tabular ${
              network.bufferDepth > 0 ? 'text-uncertain' : 'text-slate-400'
            }`}
          >
            {network.bufferDepth}
          </div>
        </div>
      </div>

      <div className="flex gap-2 mt-3">
        <button
          onClick={() => goOffline(8000)}
          disabled={offline}
          className="flex-1 text-label-md border border-slate-300 py-1.5 disabled:opacity-40 hover:bg-slate-100 transition-colors"
        >
          Simulate offline
        </button>
        <button
          onClick={handleReconnect}
          disabled={network.online}
          className="flex-1 text-label-md border border-teal text-teal py-1.5 disabled:opacity-40 hover:bg-teal hover:text-white transition-colors"
        >
          Reconnect now
        </button>
      </div>

      {(network.bufferDepth > 0 || flushPulse) && (
        <div
          className={`mt-3 text-[11px] p-2 border ${
            flushPulse ? 'border-safe text-safe' : 'border-uncertain text-uncertain'
          } animate-fade-in`}
        >
          {flushPulse ? (
            <>
              Synced {lastFlush?.count || 0} buffered event(s) —{' '}
              <span className="font-mono">{lastFlush?.bytes || 0} bytes</span> flushed to the cloud.
            </>
          ) : (
            <>{network.bufferDepth} event(s) buffered locally — will sync on reconnect.</>
          )}
        </div>
      )}
    </div>
  );
}


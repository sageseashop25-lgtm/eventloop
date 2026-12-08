/**
 * NetworkPanel — 5G status indicator.
 * Shows: connected, latency, slice name.
 */
export default function NetworkPanel() {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center justify-between">
      <div className="flex items-center gap-3">
        {/* Signal bars */}
        <div className="flex items-end gap-0.5 h-5">
          {[6, 10, 14, 18].map((h, i) => (
            <div key={i} className="w-1 rounded-sm bg-teal" style={{ height: h }} />
          ))}
        </div>
        <div>
          <p className="text-sm font-semibold text-navy">5G Connected</p>
          <p className="text-xs text-slate-400">18ms · Slice: EventLoop-Priority</p>
        </div>
      </div>
      <span className="text-xs font-semibold bg-safe/10 text-safe px-2.5 py-1 rounded-full">
        ● LIVE
      </span>
    </div>
  );
}

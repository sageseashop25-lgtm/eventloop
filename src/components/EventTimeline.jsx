/**
 * EventTimeline — shows events in chronological order.
 */
export default function EventTimeline({ events }) {
  const sorted = [...events].sort((a, b) => new Date(a.startTime) - new Date(b.startTime));

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5">
      <h3 className="font-semibold text-navy mb-3">Event Timeline</h3>
      <div className="space-y-3">
        {sorted.map((ev) => {
          const time = new Date(ev.startTime);
          return (
            <div key={ev.id} className="flex gap-3">
              {/* Dot + line */}
              <div className="flex flex-col items-center">
                <div className="w-2.5 h-2.5 rounded-full bg-teal mt-1" />
                <div className="w-px flex-1 bg-slate-200" />
              </div>
              {/* Content */}
              <div className="pb-1">
                <p className="text-sm font-medium text-navy">{ev.name}</p>
                <p className="text-xs text-slate-400">
                  {time.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })} ·{' '}
                  {time.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
                </p>
                <div className="mt-1 flex gap-2">
                  {(ev.itemsNeeded || []).map((item, i) => (
                    <span key={i} className="text-xs bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">
                      {item.qty} {item.type.replace(/-/g, ' ')}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

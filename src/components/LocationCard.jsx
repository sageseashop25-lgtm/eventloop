/**
 * LocationCard — shows a location with its item counts.
 */
export default function LocationCard({ location, events }) {
  const locEvents = events.filter((e) => e.venue === location.id);
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4">
      <div className="flex items-center justify-between mb-3">
        <div>
          <h3 className="font-semibold text-navy text-sm">{location.name}</h3>
          <span className="text-xs text-slate-400 capitalize">{location.type}</span>
        </div>
        {locEvents.length > 0 && (
          <span className="text-xs bg-teal/10 text-teal px-2 py-0.5 rounded-full">
            {locEvents.length} event{locEvents.length > 1 ? 's' : ''}
          </span>
        )}
      </div>

      {location.items.length === 0 ? (
        <p className="text-xs text-slate-400">No items on hand.</p>
      ) : (
        <div className="space-y-2">
          {location.items.map((item, i) => (
            <div key={i} className="flex items-center justify-between text-sm">
              <span className="text-navy capitalize">
                {item.type.replace(/-/g, ' ')}
                {item.batchId && (
                  <span className="ml-1.5 text-xs text-slate-400 font-mono">{item.batchId}</span>
                )}
              </span>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-navy">{item.qty}</span>
                <span className={`text-xs px-1.5 py-0.5 rounded ${
                  item.status === 'usable' ? 'bg-safe/10 text-safe' :
                  item.status === 'awaiting-confirmation' ? 'bg-uncertain/10 text-uncertain' :
                  'bg-slate-100 text-slate-500'
                }`}>
                  {item.status === 'usable' ? 'OK' :
                   item.status === 'awaiting-confirmation' ? 'Pending' : item.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {locEvents.length > 0 && (
        <div className="mt-3 pt-3 border-t border-slate-100">
          {locEvents.map((ev) => (
            <div key={ev.id} className="text-xs text-slate-500 mb-1">
              <span className="font-medium text-navy">{ev.name}</span> —{' '}
              {(ev.itemsNeeded || []).map((i, j) => (
                <span key={j}>{j > 0 ? ', ' : ''}{i.qty} {i.type.replace(/-/g, ' ')}</span>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

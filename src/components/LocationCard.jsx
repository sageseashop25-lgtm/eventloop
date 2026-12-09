/**
 * LocationCard — shows a location with its package-based inventory.
 * Each package has a name, batch ID, contents (multiple item types), and status.
 */
export default function LocationCard({ location, events }) {
  const locEvents = events.filter((e) => e.venue === location.id);
  const packages = location.packages || [];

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

      {packages.length === 0 ? (
        <p className="text-xs text-slate-400">No packages on hand.</p>
      ) : (
        <div className="space-y-3">
          {packages.map((pkg, i) => (
            <div key={i} className="border border-slate-100 rounded-lg p-2.5">
              {/* Package header */}
              <div className="flex items-center justify-between mb-1.5">
                <div>
                  <span className="text-sm font-medium text-navy">{pkg.name}</span>
                  <span className="ml-1.5 text-xs text-slate-400 font-mono">{pkg.batchId}</span>
                </div>
                <span className={`text-xs px-1.5 py-0.5 rounded ${
                  pkg.status === 'usable' ? 'bg-safe/10 text-safe' :
                  pkg.status === 'awaiting-confirmation' ? 'bg-uncertain/10 text-uncertain' :
                  'bg-slate-100 text-slate-500'
                }`}>
                  {pkg.status === 'usable' ? 'OK' :
                   pkg.status === 'awaiting-confirmation' ? 'Pending' : pkg.status}
                </span>
              </div>
              {/* Package contents */}
              <div className="flex flex-wrap gap-1.5">
                {(pkg.contents || []).map((item, j) => (
                  <span key={j} className="text-xs bg-slate-50 text-slate-600 px-2 py-0.5 rounded capitalize">
                    {item.qty} {item.type.replace(/-/g, ' ')}
                  </span>
                ))}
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

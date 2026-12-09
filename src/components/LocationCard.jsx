/**
 * LocationCard — shows a location with its package-based inventory.
 * Each package has a name, batch ID, contents (multiple item types), and status.
 * Live batch status (in-transit / delivered) is reflected from AppContext.
 */
const STATUS_TONE = {
  usable: 'bg-safe/10 text-safe',
  'in-transit': 'bg-teal/15 text-teal',
  delivered: 'bg-slate-100 text-slate-400',
  'awaiting-confirmation': 'bg-uncertain/10 text-uncertain',
};
const STATUS_LABEL = {
  usable: 'READY',
  'in-transit': 'IN TRANSIT',
  delivered: 'DELIVERED',
  'awaiting-confirmation': 'PENDING',
};

export default function LocationCard({ location, events, batchStatus }) {
  const locEvents = events.filter((e) => e.venue === location.id);
  const packages = (location.packages || []).filter((p) => p._visibleHere !== false);

  return (
    <div className="bg-card border border-slate-200 p-4">
      <div className="flex items-center justify-between mb-3">
        <div>
          <h3 className="font-display font-semibold text-navy text-sm">{location.name}</h3>
          <span className="text-xs text-slate-400 uppercase tracking-wider">{location.type}</span>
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
          {packages.map((pkg, i) => {
            const status = batchStatus?.[pkg.batchId] || pkg.status;
            const inTransit = status === 'in-transit';
            return (
              <div
                key={i}
                className={`border p-2.5 ${
                  inTransit ? 'border-teal/40 bg-teal/5 animate-status-morph' : 'border-slate-100'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <div>
                    <span className="text-sm font-medium text-navy">{pkg.name}</span>
                    <span className="ml-1.5 text-xs text-slate-400 font-mono">{pkg.batchId}</span>
                  </div>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded ${STATUS_TONE[status] || 'bg-slate-100 text-slate-500'}`}>
                    {STATUS_LABEL[status] || status}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(pkg.contents || []).map((item, j) => {
                    const qty = pkg.confirmedQty != null && item.type === 'gold-chair' ? pkg.confirmedQty : item.qty;
                    return (
                      <span key={j} className="text-xs bg-slate-50 text-slate-600 px-2 py-0.5 rounded capitalize">
                        {qty} {item.type.replace(/-/g, ' ')}
                        {pkg.confirmedQty != null && item.type === 'gold-chair' && pkg.confirmedQty < item.qty && (
                          <span className="text-uncertain"> (confirmed)</span>
                        )}
                      </span>
                    );
                  })}
                </div>
                {inTransit && (
                  <p className="text-[10px] text-teal mt-1.5 font-mono uppercase tracking-wider">
                    → {location.type === 'warehouse' ? 'Dispatched to venue' : 'En route'}
                  </p>
                )}
              </div>
            );
          })}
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

/**
 * RecommendationCard — shows the transfer recommendation.
 * Green when safe, red when blocked. Includes Why, If-no-action, alternative, Approve button.
 */
import { useApp } from '../state/AppContext.jsx';

export default function RecommendationCard({ recommendation }) {
  const { approveTransfer, driverTask } = useApp();
  const { safe, reason, alternative, ifNoAction, donor, shortage, type } = recommendation;

  const approved = driverTask !== null;

  return (
    <div className={`rounded-xl border p-5 ${safe ? 'border-safe/30 bg-safe/5' : 'border-alert/30 bg-alert/5'}`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold text-navy">Recommendation</h3>
        <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
          safe ? 'bg-safe/15 text-safe' : 'bg-alert/15 text-alert'
        }`}>
          {safe ? '✓ Safe to transfer' : '✕ Transfer blocked'}
        </span>
      </div>

      {/* Shortage number */}
      {shortage > 0 && (
        <div className="mb-3">
          <span className="text-2xl font-bold text-navy">{shortage}</span>
          <span className="text-sm text-slate-500 ml-2">{type?.replace(/-/g, ' ')} short</span>
        </div>
      )}

      {/* Why safe / Why blocked */}
      <div className="mb-3">
        <p className="text-xs font-medium text-slate-400 uppercase mb-1">
          {safe ? 'Why safe' : 'Why blocked'}
        </p>
        <p className="text-sm text-navy">{reason}</p>
      </div>

      {/* If no action */}
      {ifNoAction && (
        <div className="mb-3">
          <p className="text-xs font-medium text-slate-400 uppercase mb-1">If no action</p>
          <p className="text-sm text-uncertain">{ifNoAction}</p>
        </div>
      )}

      {/* Alternative (sub-rent) */}
      {alternative && (
        <div className="mb-4 p-3 bg-white/60 rounded-lg border border-slate-200">
          <p className="text-xs font-medium text-slate-400 uppercase mb-1">Alternative</p>
          <p className="text-sm text-navy">{alternative.label}</p>
        </div>
      )}

      {/* Approve button */}
      {safe && donor && (
        <button
          onClick={() =>
            approveTransfer({
              fromName: donor.fromName,
              toName: donor.toName,
              deadline: '5:30 PM',
              reason: `Move ${donor.transferQty} ${type?.replace(/-/g, ' ')} to cover shortage`,
              transferQty: donor.transferQty,
              type,
            })
          }
          disabled={approved}
          className={`w-full py-2.5 rounded-lg font-semibold text-sm transition-colors ${
            approved
              ? 'bg-safe text-white cursor-default'
              : 'bg-teal text-white hover:bg-teal-dark'
          }`}
        >
          {approved ? '✓ Approved — task dispatched' : 'Approve transfer'}
        </button>
      )}

      {!safe && (
        <div className="text-sm text-alert font-medium bg-alert/10 rounded-lg p-3">
          Transfer blocked — sub-rent is the only option.
        </div>
      )}
    </div>
  );
}

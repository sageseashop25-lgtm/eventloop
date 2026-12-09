/**
 * RecommendationCard — shows the transfer recommendation with the exact
 * case-study copy: headline risk, recommended action, why-safe, if-no-action,
 * and the sub-rent alternative. Approve dispatches a driver task + flips the
 * donor batch warehouse -> in transit.
 */
import { useApp } from '../state/AppContext.jsx';

const SEVERITY_TONE = {
  high: { ring: 'border-alert/40 bg-alert/5', chip: 'bg-alert/15 text-alert', label: 'HIGH' },
  medium: { ring: 'border-uncertain/40 bg-uncertain/5', chip: 'bg-uncertain/15 text-uncertain', label: 'MEDIUM' },
  low: { ring: 'border-safe/40 bg-safe/5', chip: 'bg-safe/15 text-safe', label: 'LOW' },
};

export default function RecommendationCard({ recommendation }) {
  const { approveTransfer, driverTask } = useApp();
  const {
    safe,
    reason,
    alternative,
    ifNoAction,
    donor,
    shortage,
    type,
    label,
    severity,
    headline,
    recommendedAction,
  } = recommendation;

  const approved = driverTask !== null;
  const tone = SEVERITY_TONE[severity] || SEVERITY_TONE.medium;

  return (
    <div className={`border p-5 ${tone.ring} animate-slide-up`}>
      {/* Headline risk */}
      <div className="flex items-center justify-between mb-3">
        <div>
          <p className="text-[10px] text-slate-400 uppercase tracking-wider mb-0.5">Risk</p>
          <h3 className="font-display font-bold text-navy text-lg leading-tight">{headline}</h3>
        </div>
        <span className={`text-label-md px-2.5 py-1 rounded-full ${tone.chip}`}>
          {tone.label}
        </span>
      </div>

      {/* Shortage number */}
      {shortage > 0 && (
        <div className="mb-3 flex items-baseline gap-2">
          <span className="text-3xl font-display font-bold text-navy tabular">{shortage}</span>
          <span className="text-sm text-slate-500">{label || (type && type.replace(/-/g, ' '))} short</span>
        </div>
      )}

      {/* Recommended action */}
      {recommendedAction && (
        <div className="mb-3">
          <p className="text-[10px] text-slate-400 uppercase tracking-wider mb-1">Recommended action</p>
          <p className="text-sm text-navy font-medium">{recommendedAction}</p>
        </div>
      )}

      {/* Why safe / Why blocked */}
      <div className="mb-3">
        <p className="text-[10px] text-slate-400 uppercase tracking-wider mb-1">
          {safe ? 'Why safe' : 'Why blocked'}
        </p>
        <p className="text-sm text-navy">{reason}</p>
      </div>

      {/* If no action */}
      {ifNoAction && (
        <div className="mb-3">
          <p className="text-[10px] text-slate-400 uppercase tracking-wider mb-1">If no action</p>
          <p className="text-sm text-uncertain">{ifNoAction}</p>
        </div>
      )}

      {/* Alternative (sub-rent) */}
      {alternative && (
        <div className="mb-4 p-3 bg-slate-50 border border-slate-200">
          <p className="text-[10px] text-slate-400 uppercase tracking-wider mb-1">Alternative</p>
          <p className="text-sm text-navy">{alternative.label}</p>
        </div>
      )}

      {/* Approve button */}
      {safe && donor && (
        <button
          onClick={() =>
            approveTransfer({
              batchId: donor.fromId === 'WH-01' ? null : undefined, // resolved below
              fromId: donor.fromId,
              fromName: donor.fromName,
              toId: donor.toId,
              toName: donor.toName,
              deadline: '5:30 PM',
              reason: recommendedAction || `Move ${donor.transferQty} ${label} to cover shortage`,
              transferQty: donor.transferQty,
              type,
            })
          }
          disabled={approved}
          className={`w-full py-2.5 font-semibold text-sm transition-colors ${
            approved
              ? 'bg-safe text-white cursor-default'
              : 'bg-teal text-white hover:bg-teal-dark'
          }`}
        >
          {approved ? 'Approved — task dispatched to Driver' : 'Approve transfer'}
        </button>
      )}

      {!safe && (
        <div className="text-sm text-alert font-medium bg-alert/10 p-3">
          Transfer blocked — sub-rent is the only safe option.
        </div>
      )}
    </div>
  );
}


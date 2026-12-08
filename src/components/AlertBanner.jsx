/**
 * AlertBanner — severity-coloured alert card.
 * high=red, medium=amber, low=slate
 */
export default function AlertBanner({ severity = 'high', title, message, children }) {
  const styles = {
    high: 'bg-alert/5 border-alert/30 text-alert animate-pulse-glow',
    medium: 'bg-uncertain/5 border-uncertain/30 text-uncertain',
    low: 'bg-slate-50 border-slate-200 text-slate-600',
  };
  const icons = { high: '⚠', medium: '◐', low: 'ℹ' };

  return (
    <div className={`rounded-xl border p-4 ${styles[severity]}`}>
      <div className="flex items-start gap-3">
        <span className="text-lg leading-none">{icons[severity]}</span>
        <div className="flex-1">
          {title && <p className="font-semibold text-sm">{title}</p>}
          {message && <p className="text-sm mt-0.5 opacity-90">{message}</p>}
          {children}
        </div>
      </div>
    </div>
  );
}

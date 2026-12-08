/**
 * DriverTask — mobile driver task card.
 * Before approval: empty state "No tasks yet."
 * After approval: urgent task card with From, To, Deadline, Reason.
 * Buttons: Accept, Report issue → after accepting: Mark complete.
 */
import { useState } from 'react';
import { useApp } from '../state/AppContext.jsx';

export default function DriverTask() {
  const { driverTask, acceptTask, completeTask, reportIssue, scenario } = useApp();
  const [showIssueBox, setShowIssueBox] = useState(false);
  const [issueText, setIssueText] = useState('');

  // Find Driver 2 (or first driver) info.
  const driver = scenario.drivers.find((d) => d.id === 'DRV-2') || scenario.drivers[0];
  const van = scenario.vans.find((v) => v.driverId === driver?.id) || scenario.vans[0];

  // Empty state — no task yet.
  if (!driverTask) {
    return (
      <div className="p-4 pb-20 min-h-[60vh] flex flex-col items-center justify-center text-center animate-fade-in">
        <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center text-3xl text-slate-300 mb-4">
          ▢
        </div>
        <h1 className="text-lg font-semibold text-navy">No tasks yet</h1>
        <p className="text-sm text-slate-400 mt-1">Waiting for manager approval.</p>
        <div className="mt-6 text-xs text-slate-400 space-y-1">
          <p>Driver: {driver?.name || '—'}</p>
          <p>Van: {van?.name || '—'}</p>
        </div>
      </div>
    );
  }

  const statusLabels = {
    pending: { label: 'Pending', color: 'bg-slate-100 text-slate-500' },
    accepted: { label: 'Accepted', color: 'bg-teal/10 text-teal' },
    completed: { label: 'Delivered', color: 'bg-safe/10 text-safe' },
    issue: { label: 'Issue reported', color: 'bg-alert/10 text-alert' },
  };
  const statusInfo = statusLabels[driverTask.status] || statusLabels.pending;

  function handleReportIssue() {
    if (issueText.trim()) {
      reportIssue(issueText.trim());
      setShowIssueBox(false);
      setIssueText('');
    }
  }

  return (
    <div className="p-4 pb-20 space-y-4 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold text-navy">Your Task</h1>
        <p className="text-sm text-slate-400 mt-1">{driver?.name} · {van?.name}</p>
      </div>

      {/* Task card */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
        {/* Status badge */}
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-400 uppercase">Status</span>
          <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${statusInfo.color}`}>
            {statusInfo.label}
          </span>
        </div>

        {/* Route */}
        <div className="text-center py-4">
          <p className="text-sm text-slate-400">From</p>
          <p className="font-semibold text-navy text-lg">{driverTask.fromName}</p>
          <div className="my-2 text-2xl text-teal">↓</div>
          <p className="text-sm text-slate-400">To</p>
          <p className="font-semibold text-navy text-lg">{driverTask.toName}</p>
        </div>

        {/* Details */}
        <div className="space-y-2 text-sm border-t border-slate-100 pt-3">
          <div className="flex justify-between">
            <span className="text-slate-400">Deadline</span>
            <span className="text-navy font-semibold">{driverTask.deadline}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Cargo</span>
            <span className="text-navy capitalize">
              {driverTask.transferQty} {driverTask.type?.replace(/-/g, ' ')}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Reason</span>
            <span className="text-navy text-right text-xs max-w-[200px]">{driverTask.reason}</span>
          </div>
        </div>

        {/* Urgency indicator */}
        {driverTask.status === 'pending' && (
          <div className="bg-alert/5 border border-alert/20 rounded-lg p-2 text-center">
            <p className="text-xs text-alert font-medium">⚡ Urgent — event starts soon</p>
          </div>
        )}
      </div>

      {/* Action buttons — depends on status */}
      {driverTask.status === 'pending' && !showIssueBox && (
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => setShowIssueBox(true)}
            className="py-3 rounded-xl bg-white border border-slate-200 text-slate-600 text-sm font-semibold hover:bg-slate-50"
          >
            Report issue
          </button>
          <button
            onClick={acceptTask}
            className="py-3 rounded-xl bg-teal text-white text-sm font-semibold hover:bg-teal-dark"
          >
            Accept
          </button>
        </div>
      )}

      {/* Issue report box */}
      {showIssueBox && (
        <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3 animate-slide-up">
          <p className="text-sm font-medium text-navy">Report an issue</p>
          <textarea
            value={issueText}
            onChange={(e) => setIssueText(e.target.value)}
            placeholder="e.g. Van won't start, traffic delay, items damaged…"
            className="w-full p-3 rounded-lg border border-slate-200 text-sm text-navy resize-none"
            rows={3}
          />
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => setShowIssueBox(false)}
              className="py-2.5 rounded-lg bg-slate-100 text-slate-600 text-sm font-medium"
            >
              Cancel
            </button>
            <button
              onClick={handleReportIssue}
              disabled={!issueText.trim()}
              className="py-2.5 rounded-lg bg-alert text-white text-sm font-medium disabled:opacity-40"
            >
              Send report
            </button>
          </div>
        </div>
      )}

      {/* Complete button (after accepted) */}
      {driverTask.status === 'accepted' && (
        <button
          onClick={completeTask}
          className="w-full py-3 rounded-xl bg-safe text-white text-sm font-semibold hover:bg-safe/90"
        >
          ✓ Mark complete
        </button>
      )}

      {/* Completed state */}
      {driverTask.status === 'completed' && (
        <div className="bg-safe/10 border border-safe/30 rounded-xl p-5 text-center animate-slide-up">
          <p className="text-safe font-semibold text-lg">✓ Wedding Protected</p>
          <p className="text-sm text-slate-600 mt-1">Delivery confirmed over 5G.</p>
        </div>
      )}

      {/* Issue reported state */}
      {driverTask.status === 'issue' && (
        <div className="bg-alert/10 border border-alert/30 rounded-xl p-4 text-center">
          <p className="text-alert font-medium text-sm">Issue reported to manager.</p>
          <p className="text-xs text-slate-500 mt-1">Awaiting instructions.</p>
        </div>
      )}
    </div>
  );
}

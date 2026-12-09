/**
 * Dashboard — manager view.
 * Scenario tabs, location cards, alerts, recommendation, advisor, 5G panel,
 * camera event log, event timeline, reset demo button.
 */
import { useMemo } from 'react';
import { useApp } from '../state/AppContext.jsx';
import { computeRecommendation } from '../logic/shortage.js';
import LocationCard from '../components/LocationCard.jsx';
import AlertBanner from '../components/AlertBanner.jsx';
import RecommendationCard from '../components/RecommendationCard.jsx';
import AdvisorPanel from '../components/AdvisorPanel.jsx';
import NetworkPanel from '../components/NetworkPanel.jsx';
import CameraEventLog from '../components/CameraEventLog.jsx';
import EventTimeline from '../components/EventTimeline.jsx';

export default function Dashboard() {
  const {
    tagline,
    scenarios,
    scenarioIndex,
    scenario,
    liveScenario,
    liveLocations,
    switchScenario,
    resetDemo,
    driverTask,
    transfers,
    batchStatus,
  } = useApp();

  const recommendation = useMemo(() => computeRecommendation(liveScenario), [liveScenario]);

  const weddingProtected = driverTask?.status === 'completed';

  return (
    <div className="max-w-5xl mx-auto p-4 sm:p-6 space-y-4 animate-fade-in">
      {/* Tagline */}
      <p className="text-center text-sm text-slate-500 italic mb-2">"{tagline}"</p>

      {/* Wedding protected banner */}
      {weddingProtected && (
        <div className="bg-safe/10 border border-safe/30 p-4 text-center animate-slide-up">
          <p className="text-safe font-display font-bold text-lg">Wedding Protected</p>
          <p className="text-sm text-slate-600 mt-1">All items delivered and confirmed.</p>
        </div>
      )}

      {/* Scenario tabs */}
      <div className="flex gap-1 bg-slate-100 p-1">
        {scenarios.map((sc, i) => (
          <button
            key={sc.id}
            onClick={() => switchScenario(i)}
            className={`flex-1 py-2 px-3 text-sm font-medium transition-colors ${
              scenarioIndex === i ? 'bg-card text-navy' : 'text-slate-500 hover:text-navy'
            }`}
          >
            {sc.name}
          </button>
        ))}
      </div>

      <p className="text-sm text-slate-500">{scenario.summary}</p>

      <div className="flex justify-end">
        <button
          onClick={resetDemo}
          className="text-xs text-slate-400 hover:text-navy underline"
        >
          Reset demo
        </button>
      </div>

      {/* 5G panel */}
      <NetworkPanel />

      {/* Live transfer status line */}
      {transfers.length > 0 && (
        <div className="border border-slate-200 bg-card p-3 animate-fade-in">
          <p className="text-[10px] text-slate-400 uppercase tracking-wider mb-1">Active transfer</p>
          {transfers.map((t) => (
            <div key={t.id} className="flex items-center justify-between text-sm">
              <span className="text-navy">
                <span className="font-mono text-[11px] text-slate-400">{t.id}</span>{' '}
                {t.transferQty} {t.type?.replace(/-/g, ' ')} · {t.fromName} → {t.toName}
              </span>
              <span
                className={`text-label-md px-2 py-0.5 rounded-full ${
                  t.status === 'delivered'
                    ? 'bg-safe/15 text-safe'
                    : t.status === 'approved'
                      ? 'bg-teal/15 text-teal'
                      : 'bg-uncertain/15 text-uncertain'
                }`}
              >
                {t.status.toUpperCase()}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Shortage alert */}
      {recommendation.shortage > 0 && (
        <AlertBanner
          severity={recommendation.severity}
          title={recommendation.headline}
          message={recommendation.ifNoAction}
        />
      )}

      {/* Blocked-transfer alert */}
      {!recommendation.safe && recommendation.donor && (
        <AlertBanner severity="high" title="Transfer blocked">
          <p className="text-sm mt-1">{recommendation.reason}</p>
        </AlertBanner>
      )}

      {/* Main grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="space-y-4">
          <div>
            <h2 className="text-sm font-semibold text-navy mb-2">Live asset map</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {liveLocations.map((loc) => (
                <LocationCard key={loc.id} location={loc} events={scenario.events} batchStatus={batchStatus} />
              ))}
            </div>
          </div>

          <EventTimeline events={scenario.events} transfers={transfers} />

          <CameraEventLog />
        </div>

        <div className="space-y-4">
          {recommendation.shortage > 0 || !recommendation.safe ? (
            <RecommendationCard recommendation={recommendation} />
          ) : (
            <div className="bg-safe/5 border border-safe/30 p-5 text-center">
              <p className="text-safe font-semibold">All items available</p>
              <p className="text-sm text-slate-500 mt-1">No transfers needed.</p>
            </div>
          )}

          <AdvisorPanel />
        </div>
      </div>
    </div>
  );
}

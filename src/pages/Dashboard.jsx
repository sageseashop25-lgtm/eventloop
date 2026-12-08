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
    switchScenario,
    resetDemo,
    driverTask,
  } = useApp();

  const recommendation = useMemo(() => computeRecommendation(scenario), [scenario]);

  // Wedding protected banner when driver completes task.
  const weddingProtected = driverTask?.status === 'completed';

  return (
    <div className="max-w-5xl mx-auto p-4 sm:p-6 space-y-4 animate-fade-in">
      {/* Tagline */}
      <p className="text-center text-sm text-slate-500 italic mb-2">
        "{tagline}"
      </p>

      {/* Wedding protected banner */}
      {weddingProtected && (
        <div className="bg-safe/10 border border-safe/30 rounded-xl p-4 text-center animate-slide-up">
          <p className="text-safe font-semibold text-lg">✓ Wedding Protected</p>
          <p className="text-sm text-slate-600 mt-1">All items delivered and confirmed.</p>
        </div>
      )}

      {/* Scenario tabs */}
      <div className="flex gap-1 bg-slate-100 rounded-xl p-1">
        {scenarios.map((sc, i) => (
          <button
            key={sc.id}
            onClick={() => switchScenario(i)}
            className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-colors ${
              scenarioIndex === i
                ? 'bg-white text-navy shadow-sm'
                : 'text-slate-500 hover:text-navy'
            }`}
          >
            {sc.name}
          </button>
        ))}
      </div>

      {/* Scenario summary */}
      <p className="text-sm text-slate-500">{scenario.summary}</p>

      {/* Reset button */}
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

      {/* Alert for shortage */}
      {recommendation.shortage > 0 && (
        <AlertBanner
          severity="high"
          title={`Shortage: ${recommendation.shortage} ${recommendation.type?.replace(/-/g, ' ')}`}
          message={recommendation.ifNoAction}
        />
      )}

      {/* Alert for blocked transfer (scenario 2) */}
      {!recommendation.safe && recommendation.donor && (
        <AlertBanner severity="high" title="Transfer blocked">
          <p className="text-sm mt-1">{recommendation.reason}</p>
        </AlertBanner>
      )}

      {/* Main grid: left column (locations + timeline) + right column (recommendation + advisor) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Left column */}
        <div className="space-y-4">
          {/* Location cards */}
          <div>
            <h2 className="text-sm font-semibold text-navy mb-2">Locations</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {scenario.locations.map((loc) => (
                <LocationCard key={loc.id} location={loc} events={scenario.events} />
              ))}
            </div>
          </div>

          {/* Event timeline */}
          <EventTimeline events={scenario.events} />

          {/* Camera event log */}
          <CameraEventLog />
        </div>

        {/* Right column */}
        <div className="space-y-4">
          {/* Recommendation */}
          {recommendation.shortage > 0 || !recommendation.safe ? (
            <RecommendationCard recommendation={recommendation} />
          ) : (
            <div className="bg-safe/5 border border-safe/30 rounded-xl p-5 text-center">
              <p className="text-safe font-semibold">✓ All items available</p>
              <p className="text-sm text-slate-500 mt-1">No transfers needed.</p>
            </div>
          )}

          {/* Operations Advisor */}
          <AdvisorPanel />
        </div>
      </div>
    </div>
  );
}

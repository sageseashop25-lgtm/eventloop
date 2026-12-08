/**
 * AdvisorPanel — Operations Advisor.
 * Shows findings sorted by severity, one-line summary, Do list (green), Don't list (red).
 * Tries the LLM API first, silently falls back to rule-based.
 */
import { useState, useEffect } from 'react';
import { useApp } from '../state/AppContext.jsx';
import { auditScenario } from '../logic/audit.js';
import { advise } from '../logic/advisor.js';

export default function AdvisorPanel() {
  const { scenario } = useApp();
  const [advisor, setAdvisor] = useState(null);
  const [source, setSource] = useState('rule'); // 'rule' | 'llm'

  const findings = auditScenario(scenario);

  useEffect(() => {
    let cancelled = false;

    async function fetchAdvice() {
      // Try the LLM endpoint (Cloudflare Pages Function).
      try {
        const res = await fetch('/api/advise', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(findings),
        });
        if (!res.ok) throw new Error('API error');
        const data = await res.json();
        if (!cancelled && data?.summary) {
          setAdvisor(data);
          setSource('llm');
          return;
        }
      } catch {
        // Silent fallback — demo never breaks.
      }
      // Fall back to rule-based.
      if (!cancelled) {
        setAdvisor(advise(findings));
        setSource('rule');
      }
    }

    fetchAdvice();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scenario]);

  if (!advisor) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h3 className="font-semibold text-navy mb-2">Operations Advisor</h3>
        <p className="text-sm text-slate-400">Analyzing scenario…</p>
      </div>
    );
  }

  const sevColor = { high: 'text-alert', medium: 'text-uncertain', low: 'text-slate-400' };

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold text-navy">Operations Advisor</h3>
        <span className={`text-xs px-2 py-0.5 rounded-full ${
          source === 'llm' ? 'bg-teal/10 text-teal' : 'bg-slate-100 text-slate-500'
        }`}>
          {source === 'llm' ? 'AI' : 'Rule-based'}
        </span>
      </div>

      {/* Summary */}
      <p className="text-sm text-navy mb-4 font-medium">{advisor.summary}</p>

      {/* Findings list */}
      {findings.length > 0 && (
        <div className="mb-4 space-y-1.5">
          <p className="text-xs font-medium text-slate-400 uppercase">Findings</p>
          {findings.map((f) => (
            <div key={f.id} className="flex items-start gap-2 text-sm">
              <span className={`text-xs font-bold ${sevColor[f.severity]} mt-0.5`}>
                {f.severity.toUpperCase()}
              </span>
              <span className="text-slate-600">{f.message}</span>
            </div>
          ))}
        </div>
      )}

      {/* Do list */}
      {advisor.do.length > 0 && (
        <div className="mb-3">
          <p className="text-xs font-medium text-safe uppercase mb-1.5">✓ Do</p>
          <ul className="space-y-1">
            {advisor.do.map((item, i) => (
              <li key={i} className="text-sm text-navy flex items-start gap-2">
                <span className="text-safe mt-0.5">•</span>
                {item}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Don't list */}
      {advisor.dont.length > 0 && (
        <div>
          <p className="text-xs font-medium text-alert uppercase mb-1.5">✕ Don't</p>
          <ul className="space-y-1">
            {advisor.dont.map((item, i) => (
              <li key={i} className="text-sm text-navy flex items-start gap-2">
                <span className="text-alert mt-0.5">•</span>
                {item}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

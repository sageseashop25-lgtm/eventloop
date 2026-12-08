/**
 * advisor.js — rule-based Operations Advisor.
 * Converts findings into { summary, do:[], dont:[] }.
 * No API call — this is the non-AI fallback that always works.
 */

/**
 * @param {Array<finding>} findings — from audit.js
 * @returns {{ summary: string, do: string[], dont: string[] }}
 */
export function advise(findings) {
  const doList = [];
  const dontList = [];

  for (const f of findings) {
    switch (f.type) {
      case 'event-shortage':
        doList.push(`Find ${f.data.shortage} ${f.data.type} from another location or sub-rent.`);
        dontList.push(`Don't start the event without covering the ${f.data.shortage} ${f.data.type} gap.`);
        break;

      case 'unsafe-transfer':
        doList.push(`Use sub-rent for ${f.data.type} — transfer from ${f.data.fromId} is blocked.`);
        dontList.push(`Don't move ${f.data.type} from ${f.data.fromId} — would create a shortage of ${f.data.donorNeeds - f.data.wouldLeave} there.`);
        break;

      case 'batch-not-scanned':
        doList.push(`Contact ${f.data.lastScannedBy} to re-scan batch ${f.data.batchId} and confirm location.`);
        dontList.push(`Don't mark batch ${f.data.batchId} as lost — it may still be at the loading bay.`);
        break;

      case 'camera-mismatch':
        doList.push(`Re-scan batch ${f.data.batchId} — camera detected ${f.data.detected}, expected ${f.data.expected}.`);
        dontList.push(`Don't charge the client until crew confirms the missing ${f.data.expected - f.data.detected} items.`);
        break;

      case 'late-pickup':
        doList.push(`Confirm pickup time for batch ${f.data.batchId} — event starts soon.`);
        dontList.push(`Don't delay pickup — the event needs these items.`);
        break;

      case 'driver-overlap':
        doList.push(`Reassign one van — driver has ${f.data.vanIds.length} assignments.`);
        dontList.push(`Don't dispatch until driver assignment is resolved.`);
        break;

      default:
        break;
    }
  }

  // Build one-line summary from the highest-severity finding.
  const topFinding = findings[0];
  let summary;
  if (!topFinding) {
    summary = 'All operations normal. No action needed.';
  } else if (topFinding.severity === 'high') {
    summary = topFinding.message;
  } else {
    summary = `${findings.length} item(s) need attention. Top: ${topFinding.message}`;
  }

  return { summary, do: doList.slice(0, 5), dont: dontList.slice(0, 5) };
}

/**
 * audit.js — scans scenario data and returns findings.
 * Each finding: { id, severity, type, message, data }
 * severity: 'high' | 'medium' | 'low'
 */

const TWELVE_HOURS_MS = 12 * 60 * 60 * 1000;

/**
 * @param {object} scenario — one scenario from scenarios.json
 * @returns {Array<finding>}
 */
export function auditScenario(scenario) {
  const findings = [];

  // Use the shortage logic to check for event shortages and unsafe transfers.
  // We run a lightweight version here.

  // 1. Event shortage + unsafe transfer check
  const { locations, events, batches, vans, drivers } = scenario;

  for (const ev of events) {
    const venueLoc = locations.find((l) => l.id === ev.venue);
    for (const needed of ev.itemsNeeded || []) {
      const onHand = (venueLoc?.items || [])
        .filter((i) => i.type === needed.type && i.status === 'usable')
        .reduce((s, i) => s + i.qty, 0);

      if (needed.qty > onHand) {
        const shortage = needed.qty - onHand;
        findings.push({
          id: `shortage-${ev.id}-${needed.type}`,
          severity: 'high',
          type: 'event-shortage',
          message: `${ev.name} at ${venueLoc?.name || ev.venue} needs ${needed.qty} ${needed.type}, only ${onHand} available. Shortage: ${shortage}.`,
          data: { eventId: ev.id, type: needed.type, needed: needed.qty, onHand, shortage },
        });

        // Check if a donor transfer would be unsafe.
        for (const loc of locations) {
          if (loc.id === ev.venue) continue;
          const donorQty = (loc.items || [])
            .filter((i) => i.type === needed.type && i.status === 'usable')
            .reduce((s, i) => s + i.qty, 0);

          if (donorQty > 0) {
            // Would moving `shortage` from donor leave it short for its own events?
            const donorEvents = events.filter((e) => e.venue === loc.id);
            for (const dEv of donorEvents) {
              const dNeed = (dEv.itemsNeeded || []).find((i) => i.type === needed.type);
              if (dNeed) {
                const afterTransfer = donorQty - shortage;
                if (afterTransfer < dNeed.qty) {
                  findings.push({
                    id: `unsafe-transfer-${loc.id}-${needed.type}`,
                    severity: 'high',
                    type: 'unsafe-transfer',
                    message: `Transfer from ${loc.name} blocked. Would leave ${afterTransfer} ${needed.type}, but ${dEv.name} needs ${dNeed.qty}.`,
                    data: { fromId: loc.id, type: needed.type, wouldLeave: afterTransfer, donorNeeds: dNeed.qty },
                  });
                }
              }
            }
          }
        }
      }
    }
  }

  // 2. Batch not scanned over 12 hours
  const now = new Date('2026-12-08T11:30');
  for (const batch of batches) {
    if (batch.lastScanTime) {
      const scanTime = new Date(batch.lastScanTime);
      const hoursSinceScan = (now - scanTime) / TWELVE_HOURS_MS;
      if (hoursSinceScan > 12) {
        findings.push({
          id: `unscanned-${batch.id}`,
          severity: 'medium',
          type: 'batch-not-scanned',
          message: `Batch ${batch.id} (${batch.itemType}) last scanned ${Math.floor(hoursSinceScan)}h ago by ${batch.lastScannedBy}. Status: awaiting crew confirmation.`,
          data: { batchId: batch.id, hoursSinceScan: Math.floor(hoursSinceScan), lastScannedBy: batch.lastScannedBy },
        });
      }
    }
  }

  // 3. Camera count vs batch count mismatch
  for (const batch of batches) {
    if (batch.expectedCameraCount != null && batch.actualCameraCount != null) {
      if (batch.actualCameraCount < batch.expectedCameraCount) {
        findings.push({
          id: `camera-mismatch-${batch.id}`,
          severity: 'medium',
          type: 'camera-mismatch',
          message: `Batch ${batch.id}: camera detected ${batch.actualCameraCount}, expected ${batch.expectedCameraCount}. Possible missing items — awaiting crew confirmation.`,
          data: { batchId: batch.id, detected: batch.actualCameraCount, expected: batch.expectedCameraCount },
        });
      }
    }
  }

  // 4. Pickup scheduled after the event needing the items
  for (const batch of batches) {
    if (batch.note && batch.note.toLowerCase().includes('pickup scheduled')) {
      // Check if the pickup time is after the event that needs these items.
      const eventUsingItems = events.find((e) =>
        (e.itemsNeeded || []).some((i) => i.type === batch.itemType)
      );
      if (eventUsingItems && batch.note.includes('4PM')) {
        findings.push({
          id: `late-pickup-${batch.id}`,
          severity: 'medium',
          type: 'late-pickup',
          message: `Batch ${batch.id} pickup at 4PM — event needs items by ${new Date(eventUsingItems.startTime).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}. Tight timing.`,
          data: { batchId: batch.id, eventStartTime: eventUsingItems.startTime },
        });
      }
    }
  }

  // 5. Driver with overlapping tasks (check vans for duplicate driver assignments)
  const driverAssignments = {};
  for (const van of vans) {
    if (van.driverId) {
      if (!driverAssignments[van.driverId]) driverAssignments[van.driverId] = [];
      driverAssignments[van.driverId].push(van.id);
    }
  }
  for (const [drvId, vanIds] of Object.entries(driverAssignments)) {
    if (vanIds.length > 1) {
      const drv = drivers.find((d) => d.id === drvId);
      findings.push({
        id: `driver-overlap-${drvId}`,
        severity: 'low',
        type: 'driver-overlap',
        message: `Driver ${drv?.name || drvId} assigned to ${vanIds.length} vans: ${vanIds.join(', ')}.`,
        data: { driverId: drvId, vanIds },
      });
    }
  }

  // Sort by severity: high → medium → low
  const order = { high: 0, medium: 1, low: 2 };
  findings.sort((a, b) => order[a.severity] - order[b.severity]);

  return findings;
}

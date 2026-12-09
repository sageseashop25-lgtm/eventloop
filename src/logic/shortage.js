/**
 * shortage.js — shortage + safe-transfer calculation for package-based inventory.
 * Pure functions, no side effects.
 *
 * shortage = needed at destination − usable at destination
 * A donor is safe only if its own next event still has enough after the transfer.
 *
 * Locations hold "packages" (batches with a contents array of multiple item types).
 * We flatten packages to count individual item types when computing availability.
 */

/** Get total usable quantity of an item type at a location (across all packages). */
export function itemsAtLocation(location, type) {
  if (!location?.packages) return 0;
  return location.packages
    .filter((p) => p.status === 'usable')
    .reduce((sum, pkg) => {
      const match = (pkg.contents || []).find((c) => c.type === type);
      return sum + (match?.qty || 0);
    }, 0);
}

/** Sum items needed across all events at a given venue, for a given type. */
export function itemsNeededAtVenue(events, venueId, type) {
  return events
    .filter((e) => e.venue === venueId)
    .reduce((sum, e) => {
      const match = (e.itemsNeeded || []).find((i) => i.type === type);
      return sum + (match?.qty || 0);
    }, 0);
}

/** Get the package name for a batch at a location. */
function packageNameAt(location, batchId) {
  const pkg = (location?.packages || []).find((p) => p.batchId === batchId);
  return pkg?.name || batchId;
}

/**
 * Main recommendation engine.
 * @param {object} scenario — one scenario from scenarios.json
 * @returns {object} recommendation
 *   { shortage, type, donor, safe, reason, alternative, ifNoAction }
 */
export function computeRecommendation(scenario) {
  const { locations, events } = scenario;

  // Find the first event with a shortage at its venue.
  for (const ev of events) {
    for (const needed of ev.itemsNeeded || []) {
      const venueLoc = locations.find((l) => l.id === ev.venue);
      const onHand = itemsAtLocation(venueLoc, needed.type);

      if (needed.qty > onHand) {
        const shortage = needed.qty - onHand;
        const type = needed.type;

        // Find the best donor — a location (other than this venue) that has usable items of this type.
        let bestDonor = null;
        let bestDonorQty = 0;

        for (const loc of locations) {
          if (loc.id === ev.venue) continue;
          const donorQty = itemsAtLocation(loc, type);
          if (donorQty > 0) {
            // Check safety: donor's own events still need enough after transfer.
            let maxSafeToRemove = donorQty;
            const donorEvents = events.filter((e) => e.venue === loc.id);
            for (const dEv of donorEvents) {
              const dNeed = (dEv.itemsNeeded || []).find((i) => i.type === type);
              if (dNeed) {
                const maxRemovable = Math.max(0, donorQty - dNeed.qty);
                maxSafeToRemove = Math.min(maxSafeToRemove, maxRemovable);
              }
            }

            if (maxSafeToRemove > bestDonorQty) {
              bestDonorQty = maxSafeToRemove;
              bestDonor = { location: loc, available: donorQty, safeToRemove: maxSafeToRemove };
            }
          }
        }

        const safe = bestDonor !== null && bestDonor.safeToRemove >= shortage;
        const subRent = (scenario.subRentOptions || []).find(
          (s) => s.type === type && s.qty >= shortage
        );

        // Build human-readable reason.
        let reason;
        if (!bestDonor) {
          reason = 'No donor location with surplus items found.';
        } else if (safe) {
          reason = `Transfer ${shortage} ${type.replace(/-/g, ' ')} from ${bestDonor.location.name}. ` +
            `${bestDonor.location.name} keeps ${bestDonor.available - shortage} — enough for its next event.`;
        } else {
          const wouldLeave = bestDonor.available - shortage;
          const donorNeed = events
            .filter((e) => e.venue === bestDonor.location.id)
            .reduce((s, e) => {
              const m = (e.itemsNeeded || []).find((i) => i.type === type);
              return s + (m?.qty || 0);
            }, 0);
          reason = `Transfer blocked. Moving ${shortage} from ${bestDonor.location.name} ` +
            `would leave ${wouldLeave}, but its next event needs ${donorNeed}. Shortage of ${donorNeed - wouldLeave} there.`;
        }

        return {
          shortage,
          type,
          event: ev,
          donor: bestDonor
            ? {
                fromId: bestDonor.location.id,
                fromName: bestDonor.location.name,
                toId: ev.venue,
                toName: venueLoc?.name || ev.venue,
                available: bestDonor.available,
                safeToRemove: bestDonor.safeToRemove,
                transferQty: Math.min(shortage, bestDonor.safeToRemove),
              }
            : null,
          safe,
          reason,
          alternative: subRent
            ? {
                type: 'sub-rent',
                qty: subRent.qty,
                cost: subRent.cost,
                currency: subRent.currency,
                arrival: subRent.arrival,
                label: `Sub-rent ${subRent.qty} ${type.replace(/-/g, ' ')} — ${subRent.currency}${subRent.cost}, arrives ${subRent.arrival}`,
              }
            : null,
          ifNoAction: `Wedding at ${venueLoc?.name || ev.venue} starts ${formatTime(ev.startTime)} — ${shortage} ${type.replace(/-/g, ' ')} short.`,
        };
      }
    }
  }

  // No shortage found.
  return { shortage: 0, safe: true, reason: 'All events have sufficient items.', alternative: null, donor: null };
}

function formatTime(iso) {
  if (!iso) return 'soon';
  const d = new Date(iso);
  return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

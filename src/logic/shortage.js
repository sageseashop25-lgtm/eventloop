/**
 * shortage.js — shortage + safe-transfer calculation for package-based inventory.
 * Pure functions, no side effects.
 *
 * shortfall = needed at destination − (usable at destination + stock already
 *             allocated to that event from elsewhere)
 *
 * A donor is safe only if, after the transfer, its own next event still has
 * enough stock. Stock already allocated to another event (an `inbound`
 * allocation) is NOT free to give away — this stops the engine from
 * "recommending" the same warehouse chairs twice.
 */

/** Human labels for inventory types, so copy reads like an operator wrote it. */
const ITEM_LABELS = {
  'gold-chair': { one: 'gold chair', many: 'gold chairs' },
  'round-table': { one: 'round table', many: 'round tables' },
  'canopy-tent': { one: 'canopy tent', many: 'canopy tents' },
  linen: { one: 'linen', many: 'linen' },
};

/** Plural label for an item type, e.g. "gold chairs". */
export function itemLabel(type, qty = 2) {
  const l = ITEM_LABELS[type];
  if (!l) return String(type || '').replace(/-/g, ' ');
  return qty === 1 ? l.one : l.many;
}

/** Get total usable quantity of an item type at a location (across all packages). */
export function itemsAtLocation(location, type) {
  if (!location?.packages) return 0;
  return location.packages
    .filter((p) => p.status === 'usable')
    .reduce((sum, pkg) => {
      const match = (pkg.contents || []).find((c) => c.type === type);
      if (!match) return sum;
      // `confirmedQty` overrides the nominal count when a camera scan has
      // verified fewer items than the batch claims — unconfirmed stock is not
      // stock we can promise a client.
      const qty = pkg.confirmedQty != null ? pkg.confirmedQty : match.qty;
      return sum + (qty || 0);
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

/** Stock already allocated to a specific event from another location. */
export function inboundFor(event, type) {
  if (!event?.inbound) return 0;
  return event.inbound
    .filter((a) => a.type === type)
    .reduce((sum, a) => sum + (a.qty || 0), 0);
}

/**
 * Stock allocated away from a location to ANY event — committed stock that
 * is not free to donate.
 */
export function allocatedAway(scenario, locationId, type) {
  return (scenario.events || []).reduce((sum, ev) => {
    if (!ev.inbound) return sum;
    return (
      sum +
      ev.inbound
        .filter((a) => a.from === locationId && a.type === type)
        .reduce((s, a) => s + (a.qty || 0), 0)
    );
  }, 0);
}

/** Free (uncommitted) stock of a type at a location. */
export function freeStockAt(scenario, location, type) {
  return Math.max(0, itemsAtLocation(location, type) - allocatedAway(scenario, location.id, type));
}

/**
 * Identify the specific package at a location that can donate `type` stock
 * without breaking the location's own commitments.
 *
 * A package's stock is claimed in priority order:
 *   1. Stock already allocated away to other events (the `inbound` list) —
 *      this is committed and physically earmarked for a van to collect.
 *   2. Stock this location's own events consume.
 *   Whatever is left over inside a package is what that package can
 *   physically release.
 *
 * @returns {{batchId: string, name: string, free: number}|null}
 */
export function findDonorPackage(scenario, location, type) {
  if (!location?.packages?.length) return null;

  // Stock this location has already promised to other events.
  let committed = allocatedAway(scenario, location.id, type);

  // Stock this location's own events consume.
  let demand = 0;
  for (const ev of scenario.events || []) {
    if (ev.venue !== location.id) continue;
    for (const need of ev.itemsNeeded || []) {
      if (need.type === type) demand += need.qty;
    }
  }

  // Walk packages, claiming their stock against commitments first.
  for (const pkg of location.packages) {
    if (pkg.status !== 'usable') continue;
    const entry = (pkg.contents || []).find((c) => c.type === type);
    if (!entry) continue;
    const qty = pkg.confirmedQty != null ? pkg.confirmedQty : entry.qty;

    const toCommitted = Math.min(qty, committed);
    committed -= toCommitted;
    const toOwn = Math.min(qty - toCommitted, demand);
    demand -= toOwn;

    const free = qty - toCommitted - toOwn;
    if (free > 0) {
      return { batchId: pkg.batchId, name: pkg.name, free };
    }
  }
  return null;
}

/**
 * How risky is this shortage?
 * - high   — the gap is a meaningful share of what the event needs
 * - medium — the gap exists but is a small share
 * - low    — nothing missing
 */
export function severityFor(shortage, needed) {
  if (!shortage || shortage <= 0) return 'low';
  if (!needed || needed <= 0) return 'high';
  const ratio = shortage / needed;
  if (ratio >= 0.15) return 'high';
  if (ratio >= 0.05) return 'medium';
  return 'low';
}

/**
 * Main recommendation engine.
 * @param {object} scenario — one scenario from scenarios.json
 * @returns {object} recommendation
 */
export function computeRecommendation(scenario) {
  const { locations, events } = scenario;

  // Find the first event with a shortage at its venue.
  for (const ev of events) {
    for (const needed of ev.itemsNeeded || []) {
      const venueLoc = locations.find((l) => l.id === ev.venue);
      const onHand = itemsAtLocation(venueLoc, needed.type);
      const inbound = inboundFor(ev, needed.type);
      const available = onHand + inbound;

      if (needed.qty > available) {
        const shortage = needed.qty - available;
        const type = needed.type;
        const label = itemLabel(type, shortage);

        // Best donor — a location (other than this venue) holding FREE usable
        // stock of this type that it can spare without breaking its own event.
        let bestDonor = null;
        let bestDonorQty = 0;

        for (const loc of locations) {
          if (loc.id === ev.venue) continue;
          const donorQty = freeStockAt(scenario, loc, type);
          if (donorQty > 0) {
            let maxSafeToRemove = donorQty;
            const donorEvents = events.filter((e) => e.venue === loc.id);
            for (const dEv of donorEvents) {
              const dNeed = (dEv.itemsNeeded || []).find((i) => i.type === type);
              if (dNeed) {
                maxSafeToRemove = Math.min(
                  maxSafeToRemove,
                  Math.max(0, donorQty - dNeed.qty)
                );
              }
            }

            if (maxSafeToRemove > bestDonorQty) {
              bestDonorQty = maxSafeToRemove;
              const pkg = findDonorPackage(scenario, loc, type);
              bestDonor = {
                location: loc,
                available: donorQty,
                safeToRemove: maxSafeToRemove,
                batchId: pkg?.batchId,
                batchName: pkg?.name,
              };
            }
          }
        }

        const safe = bestDonor !== null && bestDonor.safeToRemove >= shortage;
        const subRent = (scenario.subRentOptions || []).find(
          (s) => s.type === type && s.qty >= shortage
        );

        const donorNeed = bestDonor
          ? events
              .filter((e) => e.venue === bestDonor.location.id)
              .reduce((s, e) => {
                const m = (e.itemsNeeded || []).find((i) => i.type === type);
                return s + (m?.qty || 0);
              }, 0)
          : 0;
        const donorNextEvent = events.find((e) => e.venue === bestDonor?.location.id);
        const venueName = venueLoc?.name || ev.venue;
        const eventName = ev.name || 'Event';

        let reason;
        if (!bestDonor) {
          reason = `No donor location with surplus ${label} found.`;
        } else if (safe) {
          const keeps = bestDonor.available - shortage;
          reason =
            `${bestDonor.location.name} retains ${keeps} ${label} for ` +
            `${donorNextEvent?.name || 'its next event'} — safe to transfer.`;
        } else {
          const wouldLeave = bestDonor.available - shortage;
          reason =
            `Transfer blocked. Moving ${shortage} ${label} from ${bestDonor.location.name} ` +
            `would leave ${wouldLeave}, but ${donorNextEvent?.name || 'its next event'} needs ${donorNeed}. ` +
            `That is a shortage of ${Math.max(0, donorNeed - wouldLeave)} there.`;
        }

        const severity = severityFor(shortage, needed.qty);

        return {
          shortage,
          needed: needed.qty,
          available,
          onHand,
          inbound,
          type,
          label,
          event: ev,
          severity,
          headline: `${eventName} shortage risk: ${severity}`,
          recommendedAction: bestDonor
            ? `Move ${shortage} ${label} from ${bestDonor.location.name} to ${venueName}`
            : `Sub-rent ${shortage} ${label}`,
          donor: bestDonor
            ? {
                fromId: bestDonor.location.id,
                fromName: bestDonor.location.name,
                toId: ev.venue,
                toName: venueName,
                available: bestDonor.available,
                safeToRemove: bestDonor.safeToRemove,
                transferQty: Math.min(shortage, bestDonor.safeToRemove),
                // The specific package that physically moves. This is the
                // batch whose status flips to "in-transit" on approval.
                batchId: bestDonor.batchId,
                batchName: bestDonor.batchName,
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
                label: `Sub-rent ${subRent.qty} ${label} at ${subRent.currency}${subRent.cost} — arrives ${subRent.arrival}`,
              }
            : null,
          ifNoAction: `${eventName} will be ${shortage} ${label} short.`,
        };
      }
    }
  }

  // No shortage found.
  return {
    shortage: 0,
    needed: 0,
    available: 0,
    onHand: 0,
    inbound: 0,
    type: null,
    label: '',
    event: null,
    severity: 'low',
    headline: 'All events have sufficient items',
    recommendedAction: null,
    safe: true,
    reason: 'All events have sufficient items.',
    alternative: null,
    donor: null,
    ifNoAction: null,
  };
}

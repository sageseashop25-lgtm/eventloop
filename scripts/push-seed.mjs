#!/usr/bin/env node
/**
 * push-seed.mjs — push the app's seed data into Supabase over PostgREST.
 *
 * Unlike apply-sql.mjs this only needs the publishable/anon key, because
 * PostgREST does inserts/upserts (no DDL). The schema must already exist —
 * run `node scripts/apply-sql.mjs supabase/001_schema.sql` first.
 *
 * Usage:
 *   node scripts/push-seed.mjs
 *   SUPABASE_ANON_KEY=sb_publishable_xxx node scripts/push-seed.mjs
 */
import { readFile } from 'node:fs/promises';
import process from 'node:process';

const REF = process.env.SUPABASE_REF || 'ltgepszssujmzywqslsk';
const BASE = process.env.SUPABASE_URL || `https://${REF}.supabase.co/rest/v1`;
const KEY = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;

if (!KEY) {
  console.error(
    '[push-seed] no key. Set SUPABASE_ANON_KEY (publishable key) and re-run.'
  );
  process.exit(2);
}

const scenarios = JSON.parse(await readFile('src/data/scenarios.json', 'utf8'));

async function req(table, method, { query = {}, body, prefer } = {}) {
  const url = new URL(`${BASE}/${table}`);
  for (const [k, v] of Object.entries(query)) {
    if (v !== undefined && v !== null) url.searchParams.set(k, String(v));
  }
  const res = await fetch(url, {
    method,
    headers: {
      apikey: KEY,
      Authorization: `Bearer ${KEY}`,
      'Content-Type': 'application/json',
      ...(prefer ? { Prefer: prefer } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${method} ${table} -> ${res.status} ${text.slice(0, 400)}`);
  return text ? JSON.parse(text) : null;
}

const upsert = (table, rows, conflict = 'id') =>
  req(table, 'POST', {
    query: { on_conflict: conflict },
    body: Array.isArray(rows) ? rows : [rows],
    prefer: 'resolution=merge-duplicates,return=minimal',
  });

// Flatten all three scenarios into one set of rows.
const locations = new Map();
const batches = new Map();
const events = new Map();
const vans = new Map();
const drivers = new Map();
const crew = new Map();

for (const sc of scenarios.scenarios) {
  for (const loc of sc.locations || []) {
    locations.set(loc.id, {
      id: loc.id,
      code: loc.id,
      name: loc.name,
      type: loc.type,
    });
  }
  for (const b of sc.batches || []) {
    batches.set(b.id, {
      id: b.id,
      name: b.name,
      contents: b.contents || [],
      location_id: b.location,
      status: b.status || 'usable',
      qr_payload: b.qrPayload || `EL1:${b.id}`,
      last_scan_time: b.lastScanTime || null,
      last_scanned_by: b.lastScannedBy || null,
      note: b.note || null,
    });
  }
  for (const ev of sc.events || []) {
    // Scenario 1 and 3 both define "Saturday Wedding" at different venues;
    // keep them distinct by suffixing the venue.
    const id = events.has(ev.id) ? `${ev.id}-${ev.venue}` : ev.id;
    events.set(id, {
      id,
      name: ev.name,
      venue_id: ev.venue,
      start_time: ev.startTime ? `${ev.startTime}:00+08` : null,
      items_needed: ev.itemsNeeded || [],
      inbound: ev.inbound || [],
      status: 'scheduled',
    });
  }
  for (const v of sc.vans || []) {
    vans.set(v.id, {
      id: v.id,
      name: v.name,
      plate: v.plate,
      capacity: v.capacity,
      driver_id: v.driverId,
    });
  }
  for (const d of sc.drivers || []) {
    drivers.set(d.id, { id: d.id, name: d.name, status: d.status || 'available' });
  }
  for (const c of sc.crew || []) {
    crew.set(c.id, { id: c.id, name: c.name, role: c.role, phone: c.phone });
  }
}

const steps = [
  ['locations', [...locations.values()]],
  ['vans', [...vans.values()]],
  ['drivers', [...drivers.values()]],
  ['crew', [...crew.values()]],
  ['batches', [...batches.values()]],
  ['events', [...events.values()]],
];

for (const [table, rows] of steps) {
  if (!rows.length) continue;
  await upsert(table, rows);
  console.log(`[push-seed] ${table}: ${rows.length} row(s)`);
}

// Camera history from scenario 3.
const camRows = [];
for (const sc of scenarios.scenarios) {
  for (const e of sc.cameraEvents || []) {
    camRows.push({
      id: e.id,
      batch_id: e.batchId,
      detected_class: e.detectedClass,
      detected_count: e.detectedCount,
      expected_count: e.expectedCount,
      confidence: e.confidence,
      status: e.status,
      note: e.note,
      model: 'yolo11s',
      threshold: 0.45,
    });
  }
}
if (camRows.length) {
  await upsert('detections', camRows);
  console.log(`[push-seed] detections: ${camRows.length} row(s)`);
}

console.log('[push-seed] done.');


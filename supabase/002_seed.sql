-- EventLoop seed — mirrors src/data/scenarios.json exactly.
-- Run after 001_schema.sql.

-- ---------- Locations ----------
insert into locations (id, code, name, type, address) values
  ('WH-01', 'WH-01', 'Main Warehouse', 'warehouse', 'Shah Alam, Selangor'),
  ('V-A',   'V-A',   'Venue A - Grand Ballroom', 'venue', 'Kuala Lumpur'),
  ('V-B',   'V-B',   'Venue B - Garden Pavilion', 'venue', 'Kuala Lumpur'),
  ('V-C',   'V-C',   'Venue C - Convention Hall', 'venue', 'Petaling Jaya')
on conflict (id) do update set
  code = excluded.code, name = excluded.name, type = excluded.type, address = excluded.address;

-- ---------- Vehicles & people ----------
insert into vans (id, name, plate, capacity, driver_id) values
  ('VAN-1', 'Van Alpha', 'WQR 4821', 80, 'DRV-1'),
  ('VAN-2', 'Van Bravo', 'WQR 5190', 80, 'DRV-2')
on conflict (id) do update set name = excluded.name, plate = excluded.plate,
  capacity = excluded.capacity, driver_id = excluded.driver_id;

insert into drivers (id, name, status) values
  ('DRV-1', 'Marcus Lin', 'available'),
  ('DRV-2', 'Sara Okafor', 'available')
on conflict (id) do update set name = excluded.name, status = excluded.status;

insert into crew (id, name, role, phone) values
  ('CRW-1', 'Aminah',   'crew-lead', '+6012-555 0142'),
  ('CRW-2', 'Wei Ling', 'loader',     '+6012-555 0177'),
  ('CRW-3', 'Jose',     'loader',     '+6012-555 0193')
on conflict (id) do update set name = excluded.name, role = excluded.role, phone = excluded.phone;

-- ---------- Batches (Scenario 1: Saved Wedding) ----------
insert into batches (id, name, contents, location_id, status, qr_payload,
                     last_scan_time, last_scanned_by, note) values
  ('PKG-WED-A', 'Garden Wedding Set A',
   '[{"type":"gold-chair","qty":80},{"type":"round-table","qty":8},{"type":"canopy-tent","qty":1}]'::jsonb,
   'WH-01', 'usable', 'EL1:PKG-WED-A', '2026-12-08T06:00:00+08', 'Crew 1',
   'Full set in warehouse. Tent is manifest-verified, not vision-confirmed.'),
  ('PKG-CORP-A', 'Corporate Dinner Set A',
   '[{"type":"gold-chair","qty":80}]'::jsonb,
   'V-A', 'usable', 'EL1:PKG-CORP-A', '2026-12-07T20:10:00+08', 'Crew 1',
   'Committed to Sunday Corporate Dinner - not free to donate.'),
  ('PKG-CORP-C', 'Corporate Dinner Set C (partial)',
   '[{"type":"gold-chair","qty":20}]'::jsonb,
   'V-A', 'usable', 'EL1:PKG-CORP-C', '2026-12-07T23:20:00+08', 'Crew 1',
   'Left from Friday dinner, pickup scheduled Saturday 4PM. Surplus - safe to release.'),
  ('PKG-VEN-B', 'Venue B house set',
   '[{"type":"gold-chair","qty":20}]'::jsonb,
   'V-B', 'usable', 'EL1:PKG-VEN-B', '2026-12-08T07:45:00+08', 'Crew 2',
   'Already on site at Venue B.')
on conflict (id) do update set name = excluded.name, contents = excluded.contents,
  location_id = excluded.location_id, status = excluded.status, qr_payload = excluded.qr_payload,
  last_scan_time = excluded.last_scan_time, last_scanned_by = excluded.last_scanned_by, note = excluded.note;

-- ---------- Events (Scenario 1) ----------
insert into events (id, name, venue_id, start_time, items_needed, inbound, status) values
  ('EVT-01', 'Saturday Wedding', 'V-B', '2026-12-08T19:00:00+08',
   '[{"type":"gold-chair","qty":120}]'::jsonb,
   '[{"from":"WH-01","batchId":"PKG-WED-A","type":"gold-chair","qty":80,"eta":"4:30 PM"}]'::jsonb,
   'scheduled'),
  ('EVT-02', 'Sunday Corporate Dinner', 'V-A', '2026-12-09T18:00:00+08',
   '[{"type":"gold-chair","qty":80}]'::jsonb, '[]'::jsonb, 'scheduled')
on conflict (id) do update set name = excluded.name, venue_id = excluded.venue_id,
  start_time = excluded.start_time, items_needed = excluded.items_needed, inbound = excluded.inbound;

-- ---------- Scenario 3 batches (Missing Items) ----------
insert into batches (id, name, contents, location_id, status, qr_payload,
                     last_scan_time, last_scanned_by, note) values
  ('PKG-WED-A-PARTIAL', 'Garden Wedding Set A (partial at venue)',
   '[{"type":"gold-chair","qty":20}]'::jsonb,
   'V-A', 'usable', 'EL1:PKG-WED-A-PARTIAL', '2026-12-08T08:00:00+08', 'Crew 3',
   'Camera counted 14 of an expected 20. 6 chairs unconfirmed - awaiting crew sign-off.'),
  ('PKG-LINEN-L03', 'Linen Crate L03',
   '[{"type":"linen","qty":50}]'::jsonb,
   'V-A', 'awaiting-confirmation', 'EL1:PKG-LINEN-L03', '2026-12-07T23:20:00+08', 'Crew 3',
   'Not returned 12+ hours. Likely still at Venue A loading bay.')
on conflict (id) do update set name = excluded.name, contents = excluded.contents,
  location_id = excluded.location_id, status = excluded.status, qr_payload = excluded.qr_payload,
  last_scan_time = excluded.last_scan_time, last_scanned_by = excluded.last_scanned_by, note = excluded.note;

insert into events (id, name, venue_id, start_time, items_needed, inbound, status) values
  ('EVT-03', 'Saturday Wedding (Venue A)', 'V-A', '2026-12-08T19:00:00+08',
   '[{"type":"gold-chair","qty":120}]'::jsonb,
   '[{"from":"WH-01","batchId":"PKG-WED-A","type":"gold-chair","qty":100,"eta":"5:00 PM"}]'::jsonb,
   'scheduled')
on conflict (id) do update set name = excluded.name, venue_id = excluded.venue_id,
  start_time = excluded.start_time, items_needed = excluded.items_needed, inbound = excluded.inbound;

-- ---------- Detections (Scenario 3 camera history) ----------
insert into detections (id, batch_id, detected_class, detected_count, expected_count,
                        confidence, status, note, model, threshold) values
  ('CAM-001', 'PKG-WED-A-PARTIAL', 'chair', 14, 20, 0.89, 'mismatch',
   'Possible missing chairs: detected 14, expected 20.', 'yolo11s', 0.45),
  ('CAM-002', 'PKG-LINEN-L03', 'unknown', 0, 50, 0.31, 'unidentified',
   'QR unreadable - unidentified crate. Awaiting crew confirmation.', 'yolo11s', 0.45)
on conflict (id) do update set status = excluded.status, note = excluded.note,
  confidence = excluded.confidence;

-- ---------- Alert for the saved wedding ----------
insert into alerts (id, event_id, type, shortage, needed, available, severity, headline, message) values
  ('ALT-001', 'EVT-01', 'shortage', 20, 120, 100, 'high',
   'Saturday Wedding shortage risk: high',
   'Saturday Wedding will be 20 gold chair short.')
on conflict (id) do update set shortage = excluded.shortage, needed = excluded.needed,
  available = excluded.available, severity = excluded.severity, headline = excluded.headline,
  message = excluded.message;


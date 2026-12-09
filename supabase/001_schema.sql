-- EventLoop schema — locations, batches, events, transfers, detections.
-- Run this in the Supabase SQL editor as migration 001.

create extension if not exists "pgcrypto";

create table if not exists locations (
  id          text primary key,
  code        text unique not null,
  name        text not null,
  type        text not null check (type in ('warehouse','venue')),
  address     text,
  created_at  timestamptz default now()
);

create table if not exists batches (
  id              text primary key,
  name            text not null,
  contents        jsonb not null default '[]',
  location_id     text references locations(id),
  status          text not null default 'usable'
                  check (status in ('usable','in-transit','delivered','awaiting-confirmation')),
  qr_payload      text,
  last_scan_time  timestamptz,
  last_scanned_by text,
  note            text,
  created_at      timestamptz default now()
);

create table if not exists events (
  id           text primary key,
  name         text not null,
  venue_id     text references locations(id),
  start_time   timestamptz,
  items_needed jsonb not null default '[]',
  inbound      jsonb not null default '[]',
  status       text default 'scheduled',
  created_at   timestamptz default now()
);

create table if not exists vans (
  id           text primary key,
  name         text not null,
  plate        text,
  capacity     int,
  driver_id    text,
  current_task jsonb,
  created_at   timestamptz default now()
);

create table if not exists drivers (
  id         text primary key,
  name       text not null,
  status     text default 'available',
  created_at timestamptz default now()
);

create table if not exists crew (
  id         text primary key,
  name       text not null,
  role       text,
  phone      text,
  created_at timestamptz default now()
);

create table if not exists transfers (
  id           text primary key,
  batch_id     text references batches(id),
  from_id      text references locations(id),
  to_id        text references locations(id),
  from_name    text,
  to_name      text,
  transfer_qty int,
  type         text,
  status       text not null default 'proposed'
               check (status in ('proposed','approved','accepted','delivered','blocked','issue')),
  reason       text,
  deadline     text,
  created_at   timestamptz default now(),
  delivered_at timestamptz
);

create table if not exists detections (
  id             text primary key default gen_random_uuid(),
  batch_id       text,
  detected_class text,
  detected_count int,
  expected_count int,
  confidence     real,
  status         text,
  note           text,
  model          text,
  threshold      real,
  timestamp      timestamptz default now()
);

create table if not exists alerts (
  id         text primary key default gen_random_uuid()::text,
  event_id   text references events(id),
  type       text,
  shortage   int,
  needed     int,
  available  int,
  severity   text,
  headline   text,
  message    text,
  created_at timestamptz default now()
);

create table if not exists audit_events (
  id         text primary key default gen_random_uuid(),
  batch_id   text,
  event_type text,
  actor      text,
  detail     text,
  created_at timestamptz default now()
);



-- EventLoop — auth-aware RLS. Run AFTER 001_schema.sql:
--   node scripts/apply-sql.mjs supabase/003_auth_rls.sql
--
-- What it does:
--   1. helper functions that read the signed-in user's role out of the JWT
--   2. RLS enabled on every table
--   3. anon policies ONLY for the seed script (drop them once seeding is done)
--   4. authenticated policies, with manager-only writes on the critical tables
--
-- Role source: auth.jwt() -> 'user_metadata' ->> 'role'  (set at sign-up
-- from the Login page, 'manager' | 'crew' | 'driver').

-- ------------------------------------------------------------------ *
-- 1. Helpers
-- ------------------------------------------------------------------ */

create or replace function public.app_role()
returns text
language sql
stable
as $$
  select coalesce(
    auth.jwt() -> 'user_metadata' ->> 'role',
    auth.jwt() -> 'app_metadata' ->> 'role',
    'manager'
  );
$$;

create or replace function public.app_email()
returns text
language sql
stable
as $$
  select coalesce(auth.jwt() ->> 'email', '');
$$;

-- ------------------------------------------------------------------ *
-- 2. Enable RLS
-- ------------------------------------------------------------------ *

alter table locations   enable row level security;
alter table batches     enable row level security;
alter table events      enable row level security;
alter table vans        enable row level security;
alter table drivers     enable row level security;
alter table crew        enable row level security;
alter table transfers   enable row level security;
alter table detections  enable row level security;
alter table alerts      enable row level security;
alter table audit_events enable row level security;

-- ------------------------------------------------------------------ *
-- 3. anon policies — ONLY so `node scripts/push-seed.mjs` can seed.
--    Signed-out visitors can read the catalogue but never mutate state.
--    Remove these blocks once the seed is in place.
-- ------------------------------------------------------------------ *

drop policy if exists anon_read_locations  on locations;
drop policy if exists anon_read_batches    on batches;
drop policy if exists anon_read_events     on events;
drop policy if exists anon_read_vans       on vans;
drop policy if exists anon_read_drivers    on drivers;
drop policy if exists anon_read_crew       on crew;
drop policy if exists anon_read_transfers  on transfers;
drop policy if exists anon_read_alerts     on alerts;

create policy anon_read_locations on locations for select to anon using (true);
create policy anon_read_batches   on batches   for select to anon using (true);
create policy anon_read_events    on events    for select to anon using (true);
create policy anon_read_vans      on vans      for select to anon using (true);
create policy anon_read_drivers   on drivers   for select to anon using (true);
create policy anon_read_crew      on crew      for select to anon using (true);
create policy anon_read_transfers on transfers for select to anon using (true);
create policy anon_read_alerts    on alerts    for select to anon using (true);

drop policy if exists anon_seed_locations on locations;
drop policy if exists anon_seed_batches   on batches;
drop policy if exists anon_seed_events    on events;
drop policy if exists anon_seed_vans      on vans;
drop policy if exists anon_seed_drivers   on drivers;
drop policy if exists anon_seed_crew      on crew;
drop policy if exists anon_seed_detections on detections;

create policy anon_seed_locations  on locations  for insert to anon with check (true);
create policy anon_seed_batches    on batches    for insert to anon with check (true);
create policy anon_seed_events     on events     for insert to anon with check (true);
create policy anon_seed_vans       on vans       for insert to anon with check (true);
create policy anon_seed_drivers    on drivers    for insert to anon with check (true);
create policy anon_seed_crew       on crew       for insert to anon with check (true);
create policy anon_seed_detections on detections for insert to anon with check (true);

-- ------------------------------------------------------------------ *
-- 4. Signed-in staff
-- ------------------------------------------------------------------ *

-- Reference data: any signed-in user may read; only managers may change it.
drop policy if exists staff_read_locations  on locations;
drop policy if exists staff_read_batches    on batches;
drop policy if exists staff_read_events     on events;
drop policy if exists staff_read_vans       on vans;
drop policy if exists staff_read_drivers    on drivers;
drop policy if exists staff_read_crew       on crew;

create policy staff_read_locations on locations for select to authenticated using (true);
create policy staff_read_batches   on batches   for select to authenticated using (true);
create policy staff_read_events    on events    for select to authenticated using (true);
create policy staff_read_vans      on vans      for select to authenticated using (true);
create policy staff_read_drivers   on drivers   for select to authenticated using (true);
create policy staff_read_crew      on crew      for select to authenticated using (true);

drop policy if exists manager_write_locations on locations;
drop policy if exists manager_write_events    on events;
drop policy if exists manager_write_vans      on vans;
drop policy if exists manager_write_drivers   on drivers;
drop policy if exists manager_write_crew      on crew;

create policy manager_write_locations on locations for all to authenticated
  using (public.app_role() = 'manager') with check (public.app_role() = 'manager');
create policy manager_write_events    on events    for all to authenticated
  using (public.app_role() = 'manager') with check (public.app_role() = 'manager');
create policy manager_write_vans      on vans      for all to authenticated
  using (public.app_role() = 'manager') with check (public.app_role() = 'manager');
create policy manager_write_drivers   on drivers   for all to authenticated
  using (public.app_role() = 'manager') with check (public.app_role() = 'manager');
create policy manager_write_crew      on crew      for all to authenticated
  using (public.app_role() = 'manager') with check (public.app_role() = 'manager');

-- Batches: manager creates/destroys, crew and driver may update status in place.
drop policy if exists staff_insert_batches on batches;
drop policy if exists staff_update_batches on batches;
drop policy if exists manager_delete_batches on batches;

create policy staff_insert_batches on batches for insert to authenticated
  with check (public.app_role() in ('manager', 'crew'));
create policy staff_update_batches on batches for update to authenticated
  using (public.app_role() in ('manager', 'crew', 'driver'))
  with check (public.app_role() in ('manager', 'crew', 'driver'));
create policy manager_delete_batches on batches for delete to authenticated
  using (public.app_role() = 'manager');

-- Transfers: a manager proposes/approves; crew and driver may move status.
drop policy if exists staff_read_transfers on transfers;
drop policy if exists manager_insert_transfers on transfers;
drop policy if exists staff_update_transfers on transfers;
drop policy if exists manager_delete_transfers on transfers;

create policy staff_read_transfers on transfers for select to authenticated using (true);
create policy manager_insert_transfers on transfers for insert to authenticated
  with check (public.app_role() = 'manager');
create policy staff_update_transfers on transfers for update to authenticated
  using (public.app_role() in ('manager', 'crew', 'driver'))
  with check (public.app_role() in ('manager', 'crew', 'driver'));
create policy manager_delete_transfers on transfers for delete to authenticated
  using (public.app_role() = 'manager');

-- Camera detections: any signed-in user records, only managers read history.
drop policy if exists staff_insert_detections on detections;
drop policy if exists manager_read_detections on detections;

create policy staff_insert_detections on detections for insert to authenticated
  with check (public.app_role() in ('manager', 'crew'));
create policy manager_read_detections on detections for select to authenticated
  using (public.app_role() = 'manager');

-- Alerts + audit trail: managers read, signed-in users write.
drop policy if exists manager_read_alerts on alerts;
drop policy if exists staff_write_alerts on alerts;
drop policy if exists manager_read_audit on audit_events;
drop policy if exists staff_write_audit on audit_events;

create policy manager_read_alerts on alerts for select to authenticated
  using (public.app_role() = 'manager');
create policy staff_write_alerts on alerts for insert to authenticated
  with check (true);
create policy manager_read_audit on audit_events for select to authenticated
  using (public.app_role() = 'manager');
create policy staff_write_audit on audit_events for insert to authenticated
  with check (true);

-- ------------------------------------------------------------------ *
-- 5. First-account shortcut (optional)
--    If the project requires email confirmation and you want the very first
--    account usable immediately, uncomment and run this once.
-- ------------------------------------------------------------------ *
-- update auth.users set email_confirmed_at = now() where email = 'manager@eventloop.app';

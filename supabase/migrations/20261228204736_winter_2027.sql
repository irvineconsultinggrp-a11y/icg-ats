-- Existing applications retain their position and all associated records.
alter table public.applicants add column if not exists coffee_chat text;
create index if not exists applicants_position_created_idx
  on public.applicants (position, created_at desc);

-- Also enforce the application window for direct applicant writes.
create policy winter_2027_insert on public.applicants as restrictive for insert
  to authenticated with check (
    position = 'junior-associate-winter-2027'
    and now() >= timestamptz '2026-12-28 00:00:00-08'
    and now() < timestamptz '2027-01-07 00:05:00-08'
  );
create policy winter_2027_update on public.applicants as restrictive for update
  to authenticated using (position = 'junior-associate-winter-2027')
  with check (
    position = 'junior-associate-winter-2027'
    and (user_id is distinct from (select auth.uid()) or
      (now() >= timestamptz '2026-12-28 00:00:00-08'
       and now() < timestamptz '2027-01-07 00:05:00-08'))
  );

-- This cycle uses external Calendly events exclusively.
create policy disable_legacy_chat_booking on public.coffee_chat_requests
  as restrictive for insert to authenticated with check (false);

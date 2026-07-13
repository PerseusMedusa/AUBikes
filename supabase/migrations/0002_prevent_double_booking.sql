-- Prevent two accepted/paid bookings on the same bike from overlapping in date range.
-- Enforced at the database level (exclusion constraint) so it holds even under
-- concurrent accepts, unlike an app-level "check then update" which has a race window.

create extension if not exists btree_gist;

alter table bookings
  add column during daterange generated always as (daterange(start_date, end_date, '[]')) stored;

alter table bookings
  add constraint bookings_no_overlap
  exclude using gist (
    bike_id with =,
    during with &&
  ) where (status in ('accepted', 'paid'));

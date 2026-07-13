-- Messages: a simple thread of texts between the renter and owner of a booking
create table messages (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references bookings (id) on delete cascade,
  sender_id uuid not null references profiles (id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

create index messages_booking_id_idx on messages (booking_id);

alter table messages enable row level security;

create policy "booking parties can view messages"
  on messages for select using (
    auth.uid() in (
      select renter_id from bookings where bookings.id = messages.booking_id
      union
      select owner_id from bikes join bookings on bookings.bike_id = bikes.id
        where bookings.id = messages.booking_id
    )
  );

create policy "booking parties can send messages"
  on messages for insert with check (
    auth.uid() = sender_id
    and auth.uid() in (
      select renter_id from bookings where bookings.id = messages.booking_id
      union
      select owner_id from bikes join bookings on bookings.bike_id = bikes.id
        where bookings.id = messages.booking_id
    )
  );

-- Damage reports: report-only record of condition issues on a completed/active rental.
-- No automatic charge — this documents what happened so the two students can settle
-- outside the app, with the platform's cost guide (see /policy) as a fairness reference.
create table damage_reports (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references bookings (id) on delete cascade,
  reported_by uuid not null references profiles (id) on delete cascade,
  description text not null,
  estimated_cost_cents integer,
  photo_url text,
  status text not null default 'reported'
    check (status in ('reported', 'disputed', 'resolved')),
  created_at timestamptz not null default now()
);

create index damage_reports_booking_id_idx on damage_reports (booking_id);

alter table damage_reports enable row level security;

create policy "booking parties can view damage reports"
  on damage_reports for select using (
    auth.uid() in (
      select renter_id from bookings where bookings.id = damage_reports.booking_id
      union
      select owner_id from bikes join bookings on bookings.bike_id = bikes.id
        where bookings.id = damage_reports.booking_id
    )
  );

create policy "bike owner can file a damage report"
  on damage_reports for insert with check (
    auth.uid() = reported_by
    and auth.uid() in (
      select owner_id from bikes join bookings on bookings.bike_id = bikes.id
        where bookings.id = damage_reports.booking_id
    )
  );

create policy "booking parties can update report status"
  on damage_reports for update using (
    auth.uid() in (
      select renter_id from bookings where bookings.id = damage_reports.booking_id
      union
      select owner_id from bikes join bookings on bookings.bike_id = bikes.id
        where bookings.id = damage_reports.booking_id
    )
  );

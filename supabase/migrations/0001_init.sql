-- Profiles: one row per authenticated user
create table profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  stripe_account_id text,          -- Stripe Connect Express account (bike owners)
  stripe_customer_id text,         -- Stripe customer (renters)
  created_at timestamptz not null default now()
);

-- Bikes: listings, owned by a profile
create table bikes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles (id) on delete cascade,
  title text not null,
  description text,
  photo_url text,
  price_per_day_cents integer not null check (price_per_day_cents > 0),
  location text not null,          -- free-text campus location (e.g. "North Dorms")
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Bookings: a renter's request to rent a bike for a date range
create table bookings (
  id uuid primary key default gen_random_uuid(),
  bike_id uuid not null references bikes (id) on delete cascade,
  renter_id uuid not null references profiles (id) on delete cascade,
  start_date date not null,
  end_date date not null,
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'declined', 'paid', 'cancelled', 'completed')),
  total_price_cents integer not null,
  stripe_checkout_session_id text,
  created_at timestamptz not null default now(),
  check (end_date >= start_date)
);

create index bikes_owner_id_idx on bikes (owner_id);
create index bikes_is_active_idx on bikes (is_active);
create index bookings_bike_id_idx on bookings (bike_id);
create index bookings_renter_id_idx on bookings (renter_id);

-- Keep a profile row in sync with auth.users automatically
create function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, new.raw_user_meta_data ->> 'full_name');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Row Level Security
alter table profiles enable row level security;
alter table bikes enable row level security;
alter table bookings enable row level security;

create policy "profiles are viewable by anyone"
  on profiles for select using (true);

create policy "users can update their own profile"
  on profiles for update using (auth.uid() = id);

create policy "active bikes are viewable by anyone"
  on bikes for select using (is_active or owner_id = auth.uid());

create policy "owners can insert their own bikes"
  on bikes for insert with check (auth.uid() = owner_id);

create policy "owners can update their own bikes"
  on bikes for update using (auth.uid() = owner_id);

create policy "owners can delete their own bikes"
  on bikes for delete using (auth.uid() = owner_id);

create policy "bookings are viewable by renter or bike owner"
  on bookings for select using (
    auth.uid() = renter_id
    or auth.uid() in (select owner_id from bikes where bikes.id = bookings.bike_id)
  );

create policy "renters can create bookings"
  on bookings for insert with check (auth.uid() = renter_id);

create policy "renter or owner can update a booking"
  on bookings for update using (
    auth.uid() = renter_id
    or auth.uid() in (select owner_id from bikes where bikes.id = bookings.bike_id)
  );

-- Storage bucket for bike photos
insert into storage.buckets (id, name, public)
values ('bike-photos', 'bike-photos', true)
on conflict (id) do nothing;

create policy "bike photos are publicly readable"
  on storage.objects for select using (bucket_id = 'bike-photos');

create policy "authenticated users can upload bike photos"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'bike-photos');

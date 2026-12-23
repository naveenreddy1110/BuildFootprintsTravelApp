begin;

create table if not exists public.profiles (id uuid primary key references auth.users(id) on delete cascade);
create table if not exists public.places (id uuid primary key default gen_random_uuid());
create table if not exists public.reviews (id uuid primary key default gen_random_uuid());

alter table public.profiles
  add column if not exists id uuid references auth.users(id) on delete cascade,
  add column if not exists name text not null default 'Traveler',
  add column if not exists tastes text[] not null default '{}';
-- Private per-user snapshots: place metadata/photos and review observations
-- are nested under data so offline records and cloud rows share a shape.
alter table public.places
  add column if not exists id uuid default gen_random_uuid(),
  add column if not exists user_id uuid references auth.users(id) on delete cascade,
  add column if not exists data jsonb not null default '{}';
alter table public.reviews
  add column if not exists id uuid default gen_random_uuid(),
  add column if not exists user_id uuid references auth.users(id) on delete cascade,
  add column if not exists data jsonb not null default '{}';
create unique index if not exists footprints_profiles_id on public.profiles(id);
create unique index if not exists footprints_places_id on public.places(id);
create unique index if not exists footprints_reviews_id on public.reviews(id);
create index if not exists footprints_places_user on public.places(user_id);
create index if not exists footprints_reviews_user on public.reviews(user_id);

alter table public.profiles enable row level security;
alter table public.places enable row level security;
alter table public.reviews enable row level security;
revoke all on public.profiles, public.places, public.reviews from anon, public;
grant select, insert, update, delete on public.profiles, public.places, public.reviews to authenticated;

drop policy if exists footprints_profile_owner on public.profiles;
drop policy if exists footprints_profile_boundary on public.profiles;
create policy footprints_profile_owner on public.profiles for all to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
create policy footprints_profile_boundary on public.profiles as restrictive for all to public
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

drop policy if exists footprints_place_owner on public.places;
drop policy if exists footprints_place_boundary on public.places;
create policy footprints_place_owner on public.places for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy footprints_place_boundary on public.places as restrictive for all to public
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists footprints_review_owner on public.reviews;
drop policy if exists footprints_review_boundary on public.reviews;
create policy footprints_review_owner on public.reviews for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy footprints_review_boundary on public.reviews as restrictive for all to public
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create table if not exists public.trip_groups (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(title) between 1 and 80),
  invite_code text not null unique default replace(gen_random_uuid()::text, '-', ''),
  created_at timestamptz not null default now()
);
create table if not exists public.trip_members (
  group_id uuid not null references public.trip_groups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (length(name) between 1 and 100),
  primary key (group_id, user_id)
);
create index if not exists footprints_members_user on public.trip_members(user_id);
create table if not exists public.trip_events (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.trip_groups(id) on delete cascade,
  author_id uuid references auth.users(id) on delete set null,
  kind text not null check (kind in ('pin','photo','expense')),
  data jsonb not null check (jsonb_typeof(data)='object'),
  created_at timestamptz not null default now(),
  check (case kind
    when 'pin' then (data ?& array['name','state','lat','lon'] and jsonb_typeof(data->'name')='string' and jsonb_typeof(data->'state')='string' and jsonb_typeof(data->'lat')='number' and jsonb_typeof(data->'lon')='number' and octet_length(data::text)<4096) is true
    when 'photo' then (data->>'src' like 'data:image/jpeg;base64,%' and octet_length(data::text)<2000000) is true
    when 'expense' then case when jsonb_typeof(data->'cents')='number' then
      (data ?& array['label','cents','payer'] and length(data->>'label') between 1 and 80 and length(data->>'payer')=36 and (data->>'cents')::numeric between 1 and 1000000000 and mod((data->>'cents')::numeric,1)=0) is true
      else false end
    else false end)
);
create index if not exists footprints_events_group on public.trip_events(group_id);

create or replace function public.is_footprints_trip_member(trip_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists(select 1 from public.trip_members m where m.group_id=trip_id and m.user_id=(select auth.uid()));
$$;

create or replace function public.create_footprints_trip(trip_title text, member_name text)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare trip_id uuid;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  insert into public.trip_groups(title) values (btrim(trip_title)) returning id into trip_id;
  insert into public.trip_members(group_id,user_id,name) values (trip_id,auth.uid(),left(btrim(member_name),100));
  return trip_id;
end;
$$;

create or replace function public.join_footprints_trip(code text, member_name text)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare trip_id uuid;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  select id into trip_id from public.trip_groups where invite_code=lower(btrim(code));
  if trip_id is null then raise exception 'Invite code not found'; end if;
  insert into public.trip_members(group_id,user_id,name) values (trip_id,auth.uid(),left(btrim(member_name),100))
  on conflict (group_id,user_id) do nothing;
  return trip_id;
end;
$$;
revoke all on function public.is_footprints_trip_member(uuid), public.create_footprints_trip(text,text), public.join_footprints_trip(text,text) from public, anon;
grant execute on function public.is_footprints_trip_member(uuid), public.create_footprints_trip(text,text), public.join_footprints_trip(text,text) to authenticated;

alter table public.trip_groups enable row level security;
alter table public.trip_members enable row level security;
alter table public.trip_events enable row level security;
revoke all on public.trip_groups,public.trip_members,public.trip_events from public,anon,authenticated;
grant select on public.trip_groups,public.trip_members,public.trip_events to authenticated;
grant insert on public.trip_events to authenticated;
drop policy if exists footprints_group_read on public.trip_groups;
create policy footprints_group_read on public.trip_groups for select to authenticated using (public.is_footprints_trip_member(id));
drop policy if exists footprints_member_read on public.trip_members;
create policy footprints_member_read on public.trip_members for select to authenticated using (public.is_footprints_trip_member(group_id));
drop policy if exists footprints_event_read on public.trip_events;
create policy footprints_event_read on public.trip_events for select to authenticated using (public.is_footprints_trip_member(group_id));
drop policy if exists footprints_event_add on public.trip_events;
create policy footprints_event_add on public.trip_events for insert to authenticated with check (
  public.is_footprints_trip_member(group_id) and author_id=(select auth.uid())
  and (kind <> 'expense' or exists (
    select 1 from public.trip_members m where m.group_id=trip_events.group_id and m.user_id::text=(trip_events.data->>'payer')
  ))
);

commit;

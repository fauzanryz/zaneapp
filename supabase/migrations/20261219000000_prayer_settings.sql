create table public.app_prayer_settings (
  user_id uuid primary key default auth.uid()
    references auth.users (id) on delete cascade,
  latitude numeric(6, 3) not null,
  longitude numeric(6, 3) not null,
  calculation_method text not null default 'indonesia',
  madhab text not null default 'shafi',
  updated_at timestamptz not null default now(),
  constraint app_prayer_settings_latitude_range check (latitude between -90 and 90),
  constraint app_prayer_settings_longitude_range check (longitude between -180 and 180),
  constraint app_prayer_settings_method check (
    calculation_method in ('indonesia', 'mwl', 'egyptian', 'umm_al_qura')
  ),
  constraint app_prayer_settings_madhab check (madhab in ('shafi', 'hanafi'))
);

create trigger app_prayer_settings_set_updated_at
before update on public.app_prayer_settings
for each row execute function public.set_updated_at();

alter table public.app_prayer_settings enable row level security;

revoke all on table public.app_prayer_settings from public, anon, authenticated;
grant select, insert, update, delete on table public.app_prayer_settings to authenticated;

create policy "Users can view their own prayer settings"
on public.app_prayer_settings
for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "Users can create their own prayer settings"
on public.app_prayer_settings
for insert
to authenticated
with check ((select auth.uid()) = user_id);

create policy "Users can update their own prayer settings"
on public.app_prayer_settings
for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "Users can delete their own prayer settings"
on public.app_prayer_settings
for delete
to authenticated
using ((select auth.uid()) = user_id);

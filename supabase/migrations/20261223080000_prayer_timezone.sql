alter table public.app_prayer_settings
  add column time_zone text,
  add constraint app_prayer_settings_time_zone_format
    check (time_zone is null or time_zone ~ '^[A-Za-z]+/[A-Za-z_]+$');

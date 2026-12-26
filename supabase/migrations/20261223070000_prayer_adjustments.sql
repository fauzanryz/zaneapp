alter table public.app_prayer_settings
  add column fajr_adjust smallint not null default 0,
  add column dhuhr_adjust smallint not null default 0,
  add column asr_adjust smallint not null default 0,
  add column maghrib_adjust smallint not null default 0,
  add column isha_adjust smallint not null default 0,
  add constraint app_prayer_settings_adjust_range check (
    fajr_adjust between -60 and 60
    and dhuhr_adjust between -60 and 60
    and asr_adjust between -60 and 60
    and maghrib_adjust between -60 and 60
    and isha_adjust between -60 and 60
  );

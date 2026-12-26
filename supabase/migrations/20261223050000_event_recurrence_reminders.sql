alter table public.app_events
  add column recurrence text not null default 'none',
  add column recurrence_until date,
  add column reminder_minutes_before integer,
  add constraint app_events_recurrence
    check (recurrence in ('none', 'weekly', 'monthly', 'yearly')),
  add constraint app_events_recurrence_until_needs_recurrence
    check (recurrence_until is null or recurrence <> 'none'),
  add constraint app_events_recurrence_until_after_start
    check (recurrence_until is null or recurrence_until >= event_date),
  add constraint app_events_reminder_range
    check (reminder_minutes_before is null or reminder_minutes_before between 0 and 10080);

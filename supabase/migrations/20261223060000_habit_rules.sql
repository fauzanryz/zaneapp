alter table public.app_habits
  add column frequency text not null default 'daily',
  add column target_per_period integer not null default 1,
  add constraint app_habits_frequency check (frequency in ('daily', 'weekly')),
  add constraint app_habits_target_range check (target_per_period between 1 and 20);

alter table public.app_habit_logs
  add column count integer not null default 1,
  add constraint app_habit_logs_count_range check (count between 1 and 20);

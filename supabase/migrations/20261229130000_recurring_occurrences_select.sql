-- Grant read access for user-owned recurring occurrences (needed for account export).

grant select on table public.app_recurring_occurrences to authenticated;

create policy "Users can view their own recurring occurrences"
on public.app_recurring_occurrences
for select
to authenticated
using ((select auth.uid()) = user_id);

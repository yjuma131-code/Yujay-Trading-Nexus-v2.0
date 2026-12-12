create unique index if not exists community_reports_one_per_reporter_target
  on public.community_reports(reporter_id, target_type, target_id);
grant update (status) on public.community_reports to authenticated;
create policy "Moderators update report status" on public.community_reports
  for update to authenticated
  using (exists (
    select 1 from public.community_profiles p
    where p.id = (select auth.uid()) and p.role in ('moderator','admin')
  ))
  with check (exists (
    select 1 from public.community_profiles p
    where p.id = (select auth.uid()) and p.role in ('moderator','admin')
  ));

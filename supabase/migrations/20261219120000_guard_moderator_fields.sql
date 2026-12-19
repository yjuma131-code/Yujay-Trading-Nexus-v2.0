create or replace function public.guard_community_profile_moderation_fields() returns trigger language plpgsql set search_path=public as $$
begin
 if (new.suspended_at is distinct from old.suspended_at or new.suspension_reason is distinct from old.suspension_reason)
 and not exists(select 1 from public.community_profiles actor where actor.id=auth.uid() and actor.role in ('moderator','admin')) then
   raise exception 'Only moderators can change account suspension status.' using errcode='42501';
 end if;
 return new;
end; $$;
drop trigger if exists guard_community_profile_moderation_fields on public.community_profiles;
create trigger guard_community_profile_moderation_fields before update on public.community_profiles
for each row execute function public.guard_community_profile_moderation_fields();
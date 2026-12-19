-- Pulse: text-only social module on top of the existing authenticated community identity.
-- Keep auth.users and community_profiles as the canonical user accounts.
alter table public.community_profiles
  add column if not exists handle text,
  add column if not exists avatar_url text;
update public.community_profiles
set handle = lower(regexp_replace(coalesce(nullif(display_name,''),'trader') || '_' || substr(id::text,1,6), '[^a-zA-Z0-9_]', '', 'g'))
where handle is null;
alter table public.community_profiles alter column handle set not null;
create unique index if not exists community_profiles_handle_lower_uidx on public.community_profiles(lower(handle));

alter table public.community_profiles drop constraint if exists community_profiles_display_name_check;
alter table public.community_profiles add constraint community_profiles_display_name_check
  check (char_length(display_name) between 2 and 32);
alter table public.community_profiles drop constraint if exists community_profiles_bio_check;
alter table public.community_profiles add constraint community_profiles_bio_check
  check (char_length(bio) <= 240);
grant select on public.community_profiles to authenticated;
grant insert (id, handle, display_name, bio, avatar_url) on public.community_profiles to authenticated;
grant update (display_name, bio, avatar_url, updated_at) on public.community_profiles to authenticated;

alter table public.community_posts drop constraint if exists community_posts_body_check;
alter table public.community_posts add constraint community_posts_body_check
  check (char_length(body) between 1 and 500);
grant select, insert on public.community_posts to authenticated;

alter table public.community_comments drop constraint if exists community_comments_body_check;
alter table public.community_comments add constraint community_comments_body_check
  check (char_length(body) between 1 and 300);
grant select, insert, delete on public.community_comments to authenticated;

-- Existing reaction rows represent likes and bookmarks using a type discriminator.
alter table public.community_reactions add column if not exists type text not null default 'like';
alter table public.community_reactions drop constraint if exists community_reactions_type_check;
alter table public.community_reactions add constraint community_reactions_type_check
  check (type in ('like','bookmark'));
alter table public.community_reactions drop constraint if exists community_reactions_pkey;
alter table public.community_reactions add constraint community_reactions_pkey primary key(post_id,user_id,type);
grant select, insert, delete on public.community_reactions to authenticated;

create table if not exists public.community_direct_messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.community_profiles(id) on delete cascade,
  receiver_id uuid not null references public.community_profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now(),
  constraint pulse_dm_no_self_message check (sender_id <> receiver_id)
);
alter table public.community_direct_messages enable row level security;
grant select, insert, delete on public.community_direct_messages to authenticated;
drop policy if exists "Pulse participants read messages" on public.community_direct_messages;
create policy "Pulse participants read messages" on public.community_direct_messages for select to authenticated
  using (sender_id = (select auth.uid()) or receiver_id = (select auth.uid()));
drop policy if exists "Pulse users send their own messages" on public.community_direct_messages;
create policy "Pulse users send their own messages" on public.community_direct_messages for insert to authenticated
  with check (sender_id = (select auth.uid()) and receiver_id <> (select auth.uid()));
drop policy if exists "Pulse users delete their own messages" on public.community_direct_messages;
create policy "Pulse users delete their own messages" on public.community_direct_messages for delete to authenticated
  using (sender_id = (select auth.uid()));

create index if not exists pulse_dm_sender_cursor_idx on public.community_direct_messages(sender_id,created_at desc,id desc);
create index if not exists pulse_dm_receiver_cursor_idx on public.community_direct_messages(receiver_id,created_at desc,id desc);

-- Realtime is enabled for direct messages when the publication exists.
do $$
begin
  if exists(select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='community_direct_messages') then
    alter publication supabase_realtime add table public.community_direct_messages;
  end if;
end $$;

-- Avatars are the only user-uploadable media: one 200x200 WebP per user, <=100 KB.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('avatars','avatars',true,102400,array['image/webp'])
on conflict(id) do update set public=true,file_size_limit=102400,allowed_mime_types=array['image/webp'];
drop policy if exists "Pulse avatar upload own object" on storage.objects;
create policy "Pulse avatar upload own object" on storage.objects for insert to authenticated
with check (bucket_id='avatars' and name=(select auth.uid())::text || '/avatar.webp');
drop policy if exists "Pulse avatar overwrite own object" on storage.objects;
create policy "Pulse avatar overwrite own object" on storage.objects for update to authenticated
using (bucket_id='avatars' and name=(select auth.uid())::text || '/avatar.webp')
with check (bucket_id='avatars' and name=(select auth.uid())::text || '/avatar.webp');
drop policy if exists "Pulse avatar read public" on storage.objects;
create policy "Pulse avatar read public" on storage.objects for select to public
using (bucket_id='avatars');
drop policy if exists "Pulse avatar delete own object" on storage.objects;
create policy "Pulse avatar delete own object" on storage.objects for delete to authenticated
using (bucket_id='avatars' and name=(select auth.uid())::text || '/avatar.webp');

-- Retain legacy media rows/objects for data safety, but disable further post-media uploads.
revoke insert, update, delete on public.post_media from authenticated;
drop policy if exists "Authors attach post media" on public.post_media;
drop policy if exists "Authors remove post media" on public.post_media;
drop policy if exists "Community image upload by owner" on storage.objects;
drop policy if exists "Community image delete by owner" on storage.objects;

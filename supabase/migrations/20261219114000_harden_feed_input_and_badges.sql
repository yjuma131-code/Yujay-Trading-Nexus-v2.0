alter table public.community_profiles drop constraint if exists community_profiles_role_check;
alter table public.community_profiles add constraint community_profiles_role_check check(role in ('member','user','verified_trader','analyst','educator','moderator','admin'));
alter table public.post_media drop constraint if exists post_media_url_check;
alter table public.post_media add constraint post_media_url_check check(url ~ '^https://[a-z0-9]+\.supabase\.co/storage/v1/object/public/community-media/');
create or replace function public.guard_community_post_insert() returns trigger language plpgsql set search_path=public as $$
declare clean_body text;
begin
 if auth.uid() is null or new.author_id<>auth.uid() then raise exception 'You must be signed in to post.' using errcode='42501'; end if;
 new.body:=trim(regexp_replace(regexp_replace(coalesce(new.body,''),'<[^>]*>','','g'),'[[:cntrl:]]','','g'));
 new.title:=trim(regexp_replace(regexp_replace(coalesce(new.title,''),'<[^>]*>','','g'),'[[:cntrl:]]','','g'));
 if char_length(new.body)<1 or char_length(new.body)>500 then raise exception 'Posts must contain between 1 and 500 characters.' using errcode='22023'; end if;
 if exists(select 1 from public.community_profiles where id=new.author_id and suspended_at is not null) then raise exception 'This account is suspended from posting.' using errcode='42501'; end if;
 if (select count(*) from public.community_posts where author_id=new.author_id and created_at>now()-interval '10 minutes')>=5 then raise exception 'Posting limit reached. Try again in a few minutes.' using errcode='P0001'; end if;
 clean_body:=lower(regexp_replace(trim(new.body),'\s+',' ','g'));
 if exists(select 1 from public.community_posts where author_id=new.author_id and lower(regexp_replace(trim(body),'\s+',' ','g'))=clean_body and created_at>now()-interval '90 seconds') then raise exception 'Please wait before repeating the same post.' using errcode='P0001'; end if;
 if clean_body ~ '(t\.me/|telegram\.me/|wa\.me/|whatsapp|join my (vip|premium) group|guaranteed (profit|returns)|100% (win|profit))' then raise exception 'This post was flagged as a possible trading promotion or scam.' using errcode='P0001'; end if;
 return new;
end; $$;
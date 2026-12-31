-- Shop buyers are an account relationship, never an approved player membership.
-- Keep the existing private, derived directory updated atomically with canonical state.
create or replace function public.sync_runtime_directory() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.club_runtime_members where club_id=new.club_id;
  insert into public.club_runtime_members(club_id,user_id)
    select new.club_id,new.state->>'owner'
    union select new.club_id,p->>'id' from jsonb_array_elements(new.state->'people') p
    union select new.club_id,o->>'buyer' from jsonb_array_elements(coalesce(new.state#>'{shop,orders}','[]'::jsonb)) o;
  return new;
end $$;
revoke all on function public.sync_runtime_directory() from public,authenticated;
-- Refresh derived relationships for existing records without changing canonical state/revision.
insert into public.club_runtime_members(club_id,user_id)
select c.club_id,o->>'buyer' from public.club_runtime c,
  lateral jsonb_array_elements(coalesce(c.state#>'{shop,orders}','[]'::jsonb)) o
on conflict do nothing;

-- Supabase Storage is absent from plain-PostgreSQL CI. API/media tests supply a local adapter there.
-- The real project already supplies this schema; only the backend service uploads/downloads objects.
do $$ begin
  if to_regclass('storage.buckets') is not null then
    insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
    values ('club-shop-media','club-shop-media',false,512000,array['image/jpeg'])
    on conflict(id) do nothing;
    if exists(select 1 from storage.buckets where id='club-shop-media' and public=true) then
      raise exception 'club-shop-media must be a private bucket; review configuration before continuing';
    end if;
  end if;
end $$;

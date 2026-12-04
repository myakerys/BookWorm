-- Customers can upload their own finished design for a custom bookmark.
-- Run once in Supabase → SQL Editor. Safe to run again.

-- 1. Where the files are listed on each order
alter table public.orders add column if not exists design_files jsonb not null default '[]'::jsonb;

-- 2. Private storage for the files (only signed-in admins can open them)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('designs', 'designs', false, 15728640, array['image/png','image/jpeg','image/webp','image/heic','image/heif','application/pdf'])
on conflict (id) do nothing;

-- 3. May this upload go into designs/<code>/<token>/ ?  (order link must be right, order still open, max 10 files)
create or replace function public.can_upload_design(p_code text, p_token text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.orders o
    where o.code = p_code and o.token::text = p_token
      and o.status not in ('completed', 'cancelled')
      and o.created_at > now() - interval '60 days')
  and (select count(*) from storage.objects so where so.bucket_id = 'designs' and so.name like p_code || '/%') < 10;
$$;

-- 4. After uploading, the site records the file on the order
create or replace function public.add_design_file(p_code text, p_token uuid, p_path text, p_name text, p_label text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v jsonb;
begin
  if p_path is null or p_path not like (p_code || '/' || p_token::text || '/%') then raise exception 'NOT_FOUND'; end if;
  if not exists (select 1 from storage.objects where bucket_id = 'designs' and name = p_path) then raise exception 'NOT_FOUND'; end if;
  update public.orders
     set design_files = design_files || jsonb_build_array(jsonb_build_object(
           'path', p_path, 'name', left(coalesce(nullif(btrim(p_name), ''), 'design'), 120),
           'label', left(coalesce(p_label, ''), 120), 'at', now()))
   where code = p_code and token = p_token and status not in ('completed', 'cancelled')
     and jsonb_array_length(design_files) < 10
  returning design_files into v;
  if not found then raise exception 'DESIGN_CLOSED'; end if;
  return v;
end $$;

revoke all on function public.can_upload_design(text, text) from public;
revoke all on function public.add_design_file(text, uuid, text, text, text) from public;
grant execute on function public.can_upload_design(text, text) to anon, authenticated;
grant execute on function public.add_design_file(text, uuid, text, text, text) to anon, authenticated;

drop policy if exists "customers upload design" on storage.objects;
drop policy if exists "admins read designs" on storage.objects;
create policy "customers upload design" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'designs' and public.can_upload_design((storage.foldername(name))[1], (storage.foldername(name))[2]));
create policy "admins read designs" on storage.objects for select to authenticated
  using (bucket_id = 'designs' and public.is_admin());

-- 5. The custom bookmark blurb mentions the new option
update public.designs set description = E'Your favourite character, quote or book.\nTell us the idea, or send your own design.' where is_custom;

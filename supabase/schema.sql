-- =====================================================================
--  BOOKWORM — database setup for Supabase
--  Paste this whole file into Supabase → SQL Editor → New query → Run.
--  Safe to run again: it only creates what is missing and never deletes
--  orders. (Seed products are inserted only if they don't exist yet.)
-- =====================================================================

create extension if not exists pg_net;          -- lets the database send notifications
create schema if not exists private;             -- NOT exposed to the website/API

-- ---------------------------------------------------------------------
-- 1. Tables
-- ---------------------------------------------------------------------
create table if not exists public.settings (
  id               int primary key default 1 check (id = 1),
  store_open       boolean not null default true,
  announcement     text not null default '',
  pickup_label     text not null default 'Self pick-up at FIB A UB',
  pickup_detail    text not null default '',
  delivery_enabled boolean not null default true,
  delivery_label   text not null default 'Delivery within the UB area',
  whatsapp         text not null default '',
  instagram        text not null default 'bookwormera_',
  bank_info        text not null default '',
  qris_url         text not null default '',
  about            text not null default '',
  updated_at       timestamptz not null default now()
);

create table if not exists public.categories (
  id    text primary key,                         -- 'clip', 'mag'
  name  text not null,
  price int  not null check (price >= 0),
  blurb text not null default '',
  sort  int  not null default 0
);

create table if not exists public.designs (
  id          text primary key,
  category    text not null references public.categories(id) on update cascade,
  number      int,
  title       text not null,
  author      text not null default '',
  description text not null default '',
  images      text[] not null default '{}',
  thumb       text not null default '',
  available   boolean not null default true,
  is_custom   boolean not null default false,
  sort        int not null default 100,
  created_at  timestamptz not null default now()
);

create table if not exists public.bundles (
  id        text primary key,
  name      text not null,
  slots     text[] not null check (array_length(slots, 1) between 2 and 6),
  price     int not null check (price >= 0),
  blurb     text not null default '',
  available boolean not null default true,
  sort      int not null default 0
);

create sequence if not exists public.order_code_seq;

create table if not exists public.orders (
  id             bigint generated always as identity primary key,
  code           text not null unique default ('BW-' || lpad(nextval('public.order_code_seq')::text, 4, '0')),
  token          uuid not null default gen_random_uuid(),   -- secret for the customer's order link
  created_at     timestamptz not null default now(),
  customer_name  text not null,
  contact        text not null,
  contact_digits text not null,
  instagram      text not null default '',
  fulfillment    text not null check (fulfillment in ('pickup', 'delivery')),
  address        text not null default '',
  notes          text not null default '',
  payment_method text not null check (payment_method in ('transfer', 'cod')),
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid', 'proof_submitted', 'paid', 'rejected', 'refunded')),
  proof_path     text,
  status         text not null default 'pending' check (status in ('pending', 'confirmed', 'processing', 'completed', 'cancelled')),
  items          jsonb not null,
  regular_total  int not null,
  discount       int not null,
  total          int not null,
  admin_note     text not null default '',
  design_files   jsonb not null default '[]'::jsonb   -- customers' own designs for custom bookmarks
);
alter table public.orders add column if not exists design_files jsonb not null default '[]'::jsonb;
create index if not exists orders_created_idx on public.orders (created_at desc);
create index if not exists orders_contact_idx on public.orders (contact_digits, created_at);

create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  added_at timestamptz not null default now()
);

-- Notification secrets live in the private schema (never visible to the site).
create table if not exists private.notify_config (
  id              int primary key default 1 check (id = 1),
  fonnte_token    text,          -- WhatsApp via fonnte.com
  whatsapp_target text,          -- your WhatsApp number, e.g. 081234567890
  resend_api_key  text,          -- email via resend.com
  email_to        text,          -- where order emails go
  email_from      text not null default 'Bookworm Orders <onboarding@resend.dev>'
);
insert into private.notify_config (id) values (1) on conflict do nothing;

-- ---------------------------------------------------------------------
-- 2. Helpers
-- ---------------------------------------------------------------------
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

create or replace function private.rp(n int) returns text
language sql immutable as $$ select 'Rp' || replace(to_char(n, 'FM999,999,999,990'), ',', '.'); $$;

-- ---------------------------------------------------------------------
-- 3. Row-level security: the website (anon key) can only READ the
--    catalog. Orders are created only through place_order() and can be
--    read/changed only by signed-in admins.
-- ---------------------------------------------------------------------
alter table public.settings   enable row level security;
alter table public.categories enable row level security;
alter table public.designs    enable row level security;
alter table public.bundles    enable row level security;
alter table public.orders     enable row level security;
alter table public.admins     enable row level security;

drop policy if exists "public read settings"   on public.settings;
drop policy if exists "public read categories" on public.categories;
drop policy if exists "public read designs"    on public.designs;
drop policy if exists "public read bundles"    on public.bundles;
create policy "public read settings"   on public.settings   for select using (true);
create policy "public read categories" on public.categories for select using (true);
create policy "public read designs"    on public.designs    for select using (true);
create policy "public read bundles"    on public.bundles    for select using (true);

drop policy if exists "admin write settings"   on public.settings;
drop policy if exists "admin write categories" on public.categories;
drop policy if exists "admin write designs"    on public.designs;
drop policy if exists "admin write bundles"    on public.bundles;
create policy "admin write settings"   on public.settings   for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin write categories" on public.categories for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin write designs"    on public.designs    for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin write bundles"    on public.bundles    for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin manage orders" on public.orders;
create policy "admin manage orders" on public.orders for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "see own admin row" on public.admins;
create policy "see own admin row" on public.admins for select to authenticated using (user_id = auth.uid());

grant select on public.settings, public.categories, public.designs, public.bundles to anon, authenticated;
grant insert, update, delete on public.settings, public.categories, public.designs, public.bundles to authenticated;
grant select, update, delete on public.orders to authenticated;
revoke insert on public.orders from anon, authenticated;
revoke all on public.orders from anon;
grant select on public.admins to authenticated;
revoke all on all tables in schema private from anon, authenticated;

-- ---------------------------------------------------------------------
-- 4. place_order(): validates the cart and recalculates every price on
--    the server, so nobody can change prices from their browser.
-- ---------------------------------------------------------------------
create or replace function public.place_order(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  s        public.settings;
  d        public.designs;
  c        public.categories;
  b        public.bundles;
  ln       jsonb;
  st       jsonb;
  pk       jsonb;
  items    jsonb := '[]'::jsonb;
  sets_out jsonb;
  set_out  jsonb;
  reg      int := 0;
  tot      int := 0;
  qty      int;
  line_reg int;
  i        int;
  v_name   text := btrim(coalesce(p #>> '{customer,name}', ''));
  v_contact text := btrim(coalesce(p #>> '{customer,contact}', ''));
  v_digits text := regexp_replace(coalesce(p #>> '{customer,contact}', ''), '\D', '', 'g');
  v_ig     text := left(btrim(coalesce(p #>> '{customer,instagram}', '')), 40);
  v_ful    text := p ->> 'fulfillment';
  v_addr   text := left(btrim(coalesce(p ->> 'address', '')), 300);
  v_pay    text := p ->> 'payment_method';
  v_notes  text := left(btrim(coalesce(p ->> 'notes', '')), 500);
  v_note   text;
  o        public.orders;
begin
  select * into s from public.settings where id = 1;
  if not found or not s.store_open then raise exception 'STORE_CLOSED'; end if;
  if length(v_name) < 2 or length(v_name) > 80 then raise exception 'BAD_NAME'; end if;
  if length(v_digits) < 9 or length(v_digits) > 15 then raise exception 'BAD_CONTACT'; end if;
  if v_ful is null or v_ful not in ('pickup', 'delivery') then raise exception 'BAD_FULFILLMENT'; end if;
  if v_ful = 'delivery' and not s.delivery_enabled then raise exception 'BAD_FULFILLMENT'; end if;
  if v_ful = 'delivery' and length(v_addr) < 5 then raise exception 'BAD_ADDRESS'; end if;
  if v_ful = 'pickup' then v_addr := ''; end if;
  if v_pay is null or v_pay not in ('transfer', 'cod') then raise exception 'BAD_PAYMENT'; end if;
  if jsonb_typeof(p -> 'lines') is distinct from 'array' or jsonb_array_length(p -> 'lines') = 0 then raise exception 'EMPTY_CART'; end if;
  if jsonb_array_length(p -> 'lines') > 60 then raise exception 'BAD_QTY'; end if;
  if (select count(*) from public.orders where contact_digits = v_digits and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'RATE_LIMIT';
  end if;

  for ln in select value from jsonb_array_elements(p -> 'lines') loop
    if ln ->> 'kind' = 'single' then
      begin qty := (ln ->> 'qty')::int; exception when others then raise exception 'BAD_QTY'; end;
      if qty is null or qty < 1 or qty > 200 then raise exception 'BAD_QTY'; end if;
      select * into d from public.designs where id = ln ->> 'design' and available;
      if not found then raise exception 'UNAVAILABLE'; end if;
      select * into c from public.categories where id = d.category;
      v_note := left(btrim(coalesce(ln ->> 'note', '')), 500);
      if d.is_custom and length(v_note) < 3 then raise exception 'CUSTOM_NOTE'; end if;
      line_reg := c.price * qty;
      items := items || jsonb_build_object('kind', 'single', 'design_id', d.id, 'name', d.title, 'category', c.id, 'category_name', c.name,
        'qty', qty, 'unit_price', c.price, 'regular', line_reg, 'total', line_reg, 'note', case when d.is_custom then v_note else '' end);
      reg := reg + line_reg; tot := tot + line_reg;

    elsif ln ->> 'kind' = 'bundle' then
      select * into b from public.bundles where id = ln ->> 'bundle' and available;
      if not found then raise exception 'UNAVAILABLE'; end if;
      if jsonb_typeof(ln -> 'sets') is distinct from 'array' or jsonb_array_length(ln -> 'sets') = 0 or jsonb_array_length(ln -> 'sets') > 100 then
        raise exception 'BAD_QTY';
      end if;
      sets_out := '[]'::jsonb; line_reg := 0;
      for st in select value from jsonb_array_elements(ln -> 'sets') loop
        if jsonb_typeof(st) is distinct from 'array' or jsonb_array_length(st) <> array_length(b.slots, 1) then raise exception 'INCOMPLETE_BUNDLE'; end if;
        set_out := '[]'::jsonb;
        for i in 1 .. array_length(b.slots, 1) loop
          pk := st -> (i - 1);
          select * into d from public.designs where id = pk ->> 'design' and available;
          if not found then raise exception 'INCOMPLETE_BUNDLE'; end if;
          if d.category <> b.slots[i] then raise exception 'INCOMPLETE_BUNDLE'; end if;
          v_note := left(btrim(coalesce(pk ->> 'note', '')), 500);
          if d.is_custom and length(v_note) < 3 then raise exception 'CUSTOM_NOTE'; end if;
          select * into c from public.categories where id = d.category;
          line_reg := line_reg + c.price;
          set_out := set_out || jsonb_build_object('category', c.id, 'category_name', c.name, 'design_id', d.id, 'design', d.title,
            'note', case when d.is_custom then v_note else '' end);
        end loop;
        sets_out := sets_out || jsonb_build_array(set_out);
      end loop;
      qty := jsonb_array_length(ln -> 'sets');
      items := items || jsonb_build_object('kind', 'bundle', 'bundle_id', b.id, 'name', b.name, 'qty', qty, 'unit_price', b.price,
        'regular', line_reg, 'total', b.price * qty, 'sets', sets_out);
      reg := reg + line_reg; tot := tot + b.price * qty;
    else
      raise exception 'BAD_QTY';
    end if;
  end loop;

  insert into public.orders (customer_name, contact, contact_digits, instagram, fulfillment, address, notes, payment_method, items, regular_total, discount, total)
  values (v_name, v_contact, v_digits, regexp_replace(v_ig, '^@', ''), v_ful, v_addr, v_notes, v_pay, items, reg, reg - tot, tot)
  returning * into o;

  return jsonb_build_object('code', o.code, 'token', o.token, 'total', o.total);
end $$;

-- Customer order page (needs the secret token from their link).
create or replace function public.get_order(p_code text, p_token uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select to_jsonb(o) - 'admin_note' - 'contact_digits' - 'proof_path' || jsonb_build_object('has_proof', o.proof_path is not null)
  from public.orders o where o.code = p_code and o.token = p_token;
$$;

-- Used by the storage rule: may this upload go into proofs/<code>/<token>/ ?
create or replace function public.can_upload_proof(p_code text, p_token text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.orders o
    where o.code = p_code and o.token::text = p_token
      and o.payment_status in ('unpaid', 'rejected', 'proof_submitted')
      and o.created_at > now() - interval '60 days');
$$;

create or replace function public.submit_payment_proof(p_code text, p_token uuid, p_path text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if p_path is null or p_path not like (p_code || '/' || p_token::text || '/%') then raise exception 'NOT_FOUND'; end if;
  update public.orders set proof_path = p_path, payment_status = 'proof_submitted'
   where code = p_code and token = p_token and payment_status in ('unpaid', 'rejected', 'proof_submitted');
  if not found then raise exception 'NOT_FOUND'; end if;
  return true;
end $$;

revoke all on function public.place_order(jsonb) from public;
revoke all on function public.get_order(text, uuid) from public;
revoke all on function public.can_upload_proof(text, text) from public;
revoke all on function public.submit_payment_proof(text, uuid, text) from public;
grant execute on function public.place_order(jsonb) to anon, authenticated;
grant execute on function public.get_order(text, uuid) to anon, authenticated;
grant execute on function public.can_upload_proof(text, text) to anon, authenticated;
grant execute on function public.submit_payment_proof(text, uuid, text) to anon, authenticated;
grant execute on function public.is_admin() to anon, authenticated;

-- ---------------------------------------------------------------------
-- 5. Storage: payment proofs (private) and product photos (public)
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('proofs',   'proofs',   false, 10485760, array['image/png','image/jpeg','image/webp','image/heic','image/heif','application/pdf']),
  ('products', 'products', true,  10485760, array['image/png','image/jpeg','image/webp'])
on conflict (id) do nothing;

drop policy if exists "customers upload proof" on storage.objects;
drop policy if exists "admins read proofs" on storage.objects;
drop policy if exists "admins manage product images" on storage.objects;
create policy "customers upload proof" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'proofs' and public.can_upload_proof((storage.foldername(name))[1], (storage.foldername(name))[2]));
create policy "admins read proofs" on storage.objects for select to authenticated
  using (bucket_id = 'proofs' and public.is_admin());
create policy "admins manage product images" on storage.objects for all to authenticated
  using (bucket_id = 'products' and public.is_admin()) with check (bucket_id = 'products' and public.is_admin());

-- Customers' own finished designs for custom bookmarks (private; admins open them with signed links)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('designs', 'designs', false, 15728640, array['image/png','image/jpeg','image/webp','image/heic','image/heif','application/pdf'])
on conflict (id) do nothing;

-- May this upload go into designs/<code>/<token>/ ?  (order link must be right, order still open, max 10 files)
create or replace function public.can_upload_design(p_code text, p_token text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.orders o
    where o.code = p_code and o.token::text = p_token
      and o.status not in ('completed', 'cancelled')
      and o.created_at > now() - interval '60 days')
  and (select count(*) from storage.objects so where so.bucket_id = 'designs' and so.name like p_code || '/%') < 10;
$$;

-- After uploading, the site records the file on the order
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

-- ---------------------------------------------------------------------
-- 6. Notifications (WhatsApp via Fonnte and/or email via Resend).
--    They only run once you fill in private.notify_config (SETUP.md).
--    A failed notification never blocks an order — it's always saved.
-- ---------------------------------------------------------------------
create or replace function private.notify(msg text, subject text) returns void
language plpgsql security definer set search_path = public, private as $$
declare cfg private.notify_config;
begin
  select * into cfg from private.notify_config where id = 1;
  if coalesce(cfg.fonnte_token, '') <> '' and coalesce(cfg.whatsapp_target, '') <> '' then
    perform net.http_get(
      url := 'https://api.fonnte.com/send',
      params := jsonb_build_object('token', cfg.fonnte_token, 'target', cfg.whatsapp_target, 'message', msg));
  end if;
  if coalesce(cfg.resend_api_key, '') <> '' and coalesce(cfg.email_to, '') <> '' then
    perform net.http_post(
      url := 'https://api.resend.com/emails',
      body := jsonb_build_object('from', cfg.email_from, 'to', jsonb_build_array(cfg.email_to), 'subject', subject, 'text', msg),
      headers := jsonb_build_object('Authorization', 'Bearer ' || cfg.resend_api_key, 'Content-Type', 'application/json'));
  end if;
exception when others then
  raise warning 'Bookworm notification failed: %', sqlerrm;
end $$;

create or replace function private.order_message(o public.orders) returns text
language plpgsql stable as $$
declare it jsonb; st jsonb; n int; lines text := ''; picks text;
begin
  for it in select value from jsonb_array_elements(o.items) loop
    if it ->> 'kind' = 'single' then
      lines := lines || '• ' || (it ->> 'qty') || ' × ' || (it ->> 'category_name') || ' — ' || (it ->> 'name') || ' (' || private.rp((it ->> 'total')::int) || ')'
        || case when coalesce(it ->> 'note', '') <> '' then E'\n   custom: ' || (it ->> 'note') else '' end || E'\n';
    else
      lines := lines || '• ' || (it ->> 'qty') || ' × ' || (it ->> 'name') || ' bundle (' || private.rp((it ->> 'total')::int) || E')\n';
      n := 0;
      for st in select value from jsonb_array_elements(it -> 'sets') loop
        n := n + 1;
        select string_agg((x.v ->> 'design') || case when coalesce(x.v ->> 'note', '') <> '' then ' [' || (x.v ->> 'note') || ']' else '' end, ' + ')
          into picks from jsonb_array_elements(st) as x(v);
        lines := lines || '   ' || n || ') ' || picks || E'\n';
      end loop;
    end if;
  end loop;
  return 'NEW ORDER ' || o.code || E'\n\n'
    || 'Customer: ' || o.customer_name || E'\n'
    || 'WhatsApp: ' || o.contact || case when o.instagram <> '' then ' · IG @' || o.instagram else '' end || E'\n'
    || case when o.fulfillment = 'delivery' then 'Delivery: ' || o.address else 'Self pick-up' end || E'\n'
    || 'Payment: ' || case when o.payment_method = 'cod' then 'cash on pick-up/delivery' else 'QRIS/transfer (waiting for proof)' end || E'\n\n'
    || lines || E'\n'
    || case when o.discount > 0 then 'Bundle savings: ' || private.rp(o.discount) || E'\n' else '' end
    || 'TOTAL: ' || private.rp(o.total)
    || case when o.notes <> '' then E'\nNotes: ' || o.notes else '' end;
end $$;

create or replace function private.on_order_change() returns trigger
language plpgsql security definer set search_path = public, private as $$
begin
  if tg_op = 'INSERT' then
    perform private.notify(private.order_message(new), 'New Bookworm order ' || new.code || ' — ' || private.rp(new.total));
  elsif new.proof_path is not null and new.proof_path is distinct from old.proof_path then
    perform private.notify('PAYMENT PROOF uploaded for ' || new.code || ' (' || new.customer_name || ', ' || private.rp(new.total) || E').\nCheck it in the staff dashboard.',
      'Payment proof for ' || new.code);
  end if;
  return new;
exception when others then
  raise warning 'Bookworm trigger failed: %', sqlerrm;
  return new;
end $$;

drop trigger if exists orders_notify on public.orders;
create trigger orders_notify after insert or update of proof_path on public.orders
  for each row execute function private.on_order_change();

-- Live updates in the staff dashboard.
do $$ begin
  alter publication supabase_realtime add table public.orders;
exception when others then null; end $$;

-- ---------------------------------------------------------------------
-- 7. Starting catalog (same as the current website)
-- ---------------------------------------------------------------------
insert into public.settings (id, store_open, announcement, pickup_label, pickup_detail, delivery_enabled, delivery_label, instagram, about)
values (1, true, 'Pre-order open 5–8 Dec 2026 · Pick-up 11 Dec at FIB A UB', 'Self pick-up at FIB A UB', '11 Dec 2026', true,
  'Delivery within the UB area', 'bookwormera_', E'A small bookmark shop from Malang, made by readers for readers.\nEvery design starts from a book we love.')
on conflict (id) do nothing;

insert into public.categories (id, name, price, blurb, sort) values
  ('clip', 'Clip-on', 8000, 'Clips onto your page. Also your tie, tote or lanyard.', 1),
  ('mag', 'Magnetic', 10000, 'Folds over the page and holds with a magnet.', 2)
on conflict (id) do nothing;

insert into public.designs (id, category, number, title, author, description, images, thumb, is_custom, sort) values
  ('the-stranger', 'mag', 1, 'The Stranger', 'Albert Camus', '',
    array['assets/img/products/mag-the-stranger-stand.png?v=3','assets/img/products/mag-the-stranger.png','assets/img/products/mag-the-stranger-a.png','assets/img/products/mag-the-stranger-b.png'], 'assets/img/products/mag-the-stranger-sm.png', false, 1),
  ('part-time-indian', 'clip', 2, 'Part-Time Indian', 'Sherman Alexie', '',
    array['assets/img/products/clip-part-time-indian.png'], 'assets/img/products/clip-part-time-indian-sm.png', false, 2),
  ('anne-of-green-gables', 'mag', 3, 'Anne of Green Gables', 'L. M. Montgomery', '',
    array['assets/img/products/mag-anne-of-green-gables-stand.png?v=3','assets/img/products/mag-anne-of-green-gables.png','assets/img/products/mag-anne-of-green-gables-a.png','assets/img/products/mag-anne-of-green-gables-b.png'], 'assets/img/products/mag-anne-of-green-gables-sm.png', false, 3),
  ('lolita', 'clip', 4, 'Lolita', 'Vladimir Nabokov', '',
    array['assets/img/products/clip-lolita.png'], 'assets/img/products/clip-lolita-sm.png', false, 4),
  ('crime-and-punishment', 'mag', 5, 'Crime and Punishment', 'Fyodor Dostoevsky', '',
    array['assets/img/products/mag-crime-and-punishment-stand.png?v=3','assets/img/products/mag-crime-and-punishment.png','assets/img/products/mag-crime-and-punishment-a.png','assets/img/products/mag-crime-and-punishment-b.png'], 'assets/img/products/mag-crime-and-punishment-sm.png', false, 5),
  ('wuthering-heights', 'clip', 6, 'Wuthering Heights', 'Emily Brontë', '',
    array['assets/img/products/clip-wuthering-heights.png'], 'assets/img/products/clip-wuthering-heights-sm.png', false, 6),
  ('laut-bercerita', 'mag', 7, 'Laut Bercerita', 'Leila S. Chudori', '',
    array['assets/img/products/mag-laut-bercerita-stand.png?v=3','assets/img/products/mag-laut-bercerita.png','assets/img/products/mag-laut-bercerita-a.png'], 'assets/img/products/mag-laut-bercerita-sm.png', false, 7),
  ('alchemist-narcissus', 'clip', 8, 'The Alchemist — Narcissus', 'Paulo Coelho', '',
    array['assets/img/products/clip-alchemist-narcissus.png'], 'assets/img/products/clip-alchemist-narcissus-sm.png', false, 8),
  ('alchemist-sheep', 'clip', 8, 'The Alchemist — Sheep', 'Paulo Coelho', '',
    array['assets/img/products/clip-alchemist-sheep.png'], 'assets/img/products/clip-alchemist-sheep-sm.png', false, 9),
  ('cantik-itu-luka', 'mag', 9, 'Cantik Itu Luka', 'Eka Kurniawan', '',
    array['assets/img/products/mag-cantik-itu-luka-stand.png?v=3','assets/img/products/mag-cantik-itu-luka.png','assets/img/products/mag-cantik-itu-luka-a.png','assets/img/products/mag-cantik-itu-luka-b.png'], 'assets/img/products/mag-cantik-itu-luka-sm.png', false, 10),
  ('custom-clip', 'clip', null, 'Custom Clip-on', '', E'Your favourite character, quote or book.\nTell us the idea, or send your own design.', '{}', '', true, 50),
  ('custom-mag', 'mag', null, 'Custom Magnetic', '', E'Your favourite character, quote or book.\nTell us the idea, or send your own design.', '{}', '', true, 51)
on conflict (id) do nothing;

insert into public.bundles (id, name, slots, price, blurb, sort) values
  ('cm', 'Mix & Match', array['clip','mag'], 15000, 'One of each. The most-picked combo.', 1),
  ('cc', 'Double Clip', array['clip','clip'], 14000, 'Two clip-ons, any designs.', 2),
  ('mm', 'Double Magnet', array['mag','mag'], 17000, 'Two magnetics, any designs.', 3)
on conflict (id) do nothing;


-- =====================================================================
-- Bookworm board: the snakes & ladders reward game.
-- Run once in Supabase → SQL Editor. Safe to run again.
--
-- How it works
--   • Every bookmark in an order gives one dice roll (a bundle of two = two rolls), right when the order is placed.
--   • The board belongs to the customer's WhatsApp number, so all their orders share one board.
--   • Dice are rolled here on the server; the browser can't choose the number.
--   • Reaching square 30 gives a free-bookmark code, and the board starts again.
--   • The code only works once every order that helped reach 30 is marked PAID.
--     If one of those orders is cancelled, the code is void. Rolls from cancelled orders don't count.
--
-- Board (the fun board in assets/js/pages/game.js keeps a copy of these rules):
--   ladders 2→13, 6→17, 19→28
--   Mean Green, one green worm that moves: after every roll he sits 1–6 squares ahead of you (never on a
--   ladder foot, never on 30). Land on him and he chases you back 8 squares. Where he goes is worked out
--   from the board's phone, trip and roll count, so replaying the rolls always gives the same answer.

-- 1. Tables (only reachable through the functions below)
create table if not exists public.game_boards (
  phone      text primary key,                 -- WhatsApp number as 62…
  run        int not null default 1,           -- which trip up the board this is
  updated_at timestamptz not null default now()
);
create table if not exists public.game_rolls (
  id        bigint generated always as identity primary key,
  phone     text not null,
  order_id  bigint not null references public.orders(id) on delete cascade,
  run       int,                               -- null until rolled
  value     int check (value between 1 and 6), -- null until rolled
  rolled_at timestamptz
);
create index if not exists game_rolls_phone_idx on public.game_rolls (phone, id);
create index if not exists game_rolls_order_idx on public.game_rolls (order_id);
create table if not exists public.game_prizes (
  id          bigint generated always as identity primary key,
  phone       text not null,
  run         int not null,
  code        text not null unique,
  order_ids   bigint[] not null,               -- orders whose rolls reached 30
  created_at  timestamptz not null default now(),
  redeemed_at timestamptz
);
alter table public.game_boards enable row level security;
alter table public.game_rolls  enable row level security;
alter table public.game_prizes enable row level security;
revoke all on public.game_boards, public.game_rolls, public.game_prizes from anon, authenticated;

-- 2. Board rules
create or replace function private.norm_phone(t text) returns text language sql immutable as $$
  select case when d like '0%' then '62' || substr(d, 2) when d like '8%' then '62' || d else d end
  from (select regexp_replace(coalesce(t, ''), '\D', '', 'g') as d) x;
$$;
create or replace function private.game_jump(p int) returns int language sql immutable as $$
  select case p when 2 then 13 when 6 then 17 when 19 then 28 else p end;   -- ladders
$$;
create or replace function private.game_jumps() returns jsonb language sql immutable as $$
  select '{"2":13,"6":17,"19":28}'::jsonb;
$$;
-- Mean Green's square for step k of a trip, when the player stands on p_pos (null once nothing is ahead).
create or replace function private.game_worm(p_phone text, p_run int, p_step int, p_pos int) returns int
language sql immutable as $$
  select case when p_pos >= 29 then null
              when c in (2, 6, 19) then c + 1 else c end
  from (select least(p_pos + 1 + ((('x' || substr(md5(p_phone || ':' || p_run || ':' || p_step), 1, 8))::bit(32)::int & 2147483647) % 6), 29) as c) x;
$$;
-- Where a move ends: 30 wins, Mean Green's square sends you back 8 (not onto a ladder), a ladder takes you up.
create or replace function private.game_step(p_land int, p_worm int) returns int language sql immutable as $$
  select case when p_land >= 30 then 30
              when p_land = p_worm then (select case when t in (2, 6, 19) then t - 1 else t end from (select greatest(p_land - 8, 1) as t) x)
              else private.game_jump(p_land) end;
$$;
create or replace function private.order_bookmarks(items jsonb) returns int language sql immutable as $$
  select coalesce(sum(case when it ->> 'kind' = 'single' then (it ->> 'qty')::int
    else (select coalesce(sum(jsonb_array_length(s)), 0) from jsonb_array_elements(it -> 'sets') s) end), 0)::int
  from jsonb_array_elements(items) it;
$$;

-- Where the piece and Mean Green stand: replays this trip's rolls, skipping cancelled orders.
create or replace function private.game_walk(p_phone text, p_run int) returns jsonb
language plpgsql stable set search_path = public as $$
declare pos int := 1; k int := 0; w int; r record;
begin
  w := private.game_worm(p_phone, p_run, 0, 1);
  for r in select g.value from public.game_rolls g join public.orders o on o.id = g.order_id
            where g.phone = p_phone and g.run = p_run and g.value is not null and o.status <> 'cancelled'
            order by g.rolled_at, g.id loop
    pos := private.game_step(least(pos + r.value, 30), w);
    if pos >= 30 then pos := 29; end if;   -- can only happen after a cancelled order changed the path
    k := k + 1;
    w := private.game_worm(p_phone, p_run, k, pos);
  end loop;
  return jsonb_build_object('pos', pos, 'worm', w);
end $$;
create or replace function private.game_position(p_phone text, p_run int) returns int
language sql stable as $$ select (private.game_walk(p_phone, p_run) ->> 'pos')::int; $$;

create or replace function private.game_state(p_phone text) returns jsonb
language sql stable set search_path = public as $$
  select jsonb_build_object(
    'position', (w ->> 'pos')::int,
    'worm', (w ->> 'worm')::int,
    'run', coalesce(b.run, 1),
    'rolls_left', (select count(*) from public.game_rolls g join public.orders o on o.id = g.order_id
                    where g.phone = p_phone and g.value is null and o.status <> 'cancelled'),
    'jumps', private.game_jumps(),
    'prizes', coalesce((select jsonb_agg(jsonb_build_object('code', z.code, 'at', z.created_at,
        'status', case when z.redeemed_at is not null then 'redeemed'
                       when exists (select 1 from public.orders o where o.id = any (z.order_ids) and o.status = 'cancelled') then 'void'
                       when not exists (select 1 from public.orders o where o.id = any (z.order_ids) and o.payment_status <> 'paid') then 'ready'
                       else 'locked' end) order by z.created_at desc)
      from public.game_prizes z where z.phone = p_phone), '[]'::jsonb))
  from (select 1) one left join public.game_boards b on b.phone = p_phone
  cross join lateral (select private.game_walk(p_phone, coalesce(b.run, 1)) as w) gw;
$$;

-- 3. New orders get their rolls (never blocks the order if something goes wrong)
create or replace function private.on_order_game() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.game_rolls (phone, order_id)
  select private.norm_phone(new.contact_digits), new.id from generate_series(1, least(private.order_bookmarks(new.items), 50));
  return new;
exception when others then
  raise warning 'Bookworm game rolls failed: %', sqlerrm;
  return new;
end $$;
drop trigger if exists orders_game on public.orders;
create trigger orders_game after insert on public.orders for each row execute function private.on_order_game();

-- Orders placed before the game existed get their rolls too.
insert into public.game_rolls (phone, order_id)
select private.norm_phone(o.contact_digits), o.id
from public.orders o cross join lateral generate_series(1, least(private.order_bookmarks(o.items), 50))
where not exists (select 1 from public.game_rolls g where g.order_id = o.id);

-- 4. For the customer's order link
create or replace function public.get_game(p_code text, p_token uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare o public.orders;
begin
  select * into o from public.orders where code = p_code and token = p_token;
  if not found then raise exception 'NOT_FOUND'; end if;
  return private.game_state(private.norm_phone(o.contact_digits))
    || jsonb_build_object('order_cancelled', o.status = 'cancelled',
                          'order_rolls', (select count(*) from public.game_rolls where order_id = o.id));
end $$;

create or replace function public.roll_dice(p_code text, p_token uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  o public.orders; b public.game_boards; v_phone text; v_id bigint;
  v_val int; v_from int; v_land int; v_to int; v_code text; v_walk jsonb; v_worm int;
begin
  select * into o from public.orders where code = p_code and token = p_token;
  if not found then raise exception 'NOT_FOUND'; end if;
  if o.status = 'cancelled' then raise exception 'GAME_CLOSED'; end if;
  v_phone := private.norm_phone(o.contact_digits);
  insert into public.game_boards (phone) values (v_phone) on conflict do nothing;
  select * into b from public.game_boards where phone = v_phone for update;   -- one roll at a time per board

  select g.id into v_id from public.game_rolls g join public.orders x on x.id = g.order_id
   where g.phone = v_phone and g.value is null and x.status <> 'cancelled' order by g.id limit 1;
  if v_id is null then raise exception 'NO_ROLLS'; end if;

  v_val  := 1 + floor(random() * 6)::int;
  v_walk := private.game_walk(v_phone, b.run);
  v_from := (v_walk ->> 'pos')::int;
  v_worm := (v_walk ->> 'worm')::int;
  v_land := least(v_from + v_val, 30);
  v_to   := private.game_step(v_land, v_worm);
  update public.game_rolls set value = v_val, run = b.run, rolled_at = clock_timestamp() where id = v_id;

  if v_to >= 30 then
    loop
      v_code := 'FREE-' || upper(substr(md5(gen_random_uuid()::text), 1, 6));
      exit when not exists (select 1 from public.game_prizes where code = v_code);
    end loop;
    insert into public.game_prizes (phone, run, code, order_ids)
    select v_phone, b.run, v_code, array_agg(distinct g.order_id)
      from public.game_rolls g join public.orders x on x.id = g.order_id
     where g.phone = v_phone and g.run = b.run and x.status <> 'cancelled';
    update public.game_boards set run = run + 1, updated_at = now() where phone = v_phone;
  else
    update public.game_boards set updated_at = now() where phone = v_phone;
  end if;

  return jsonb_build_object('roll', v_val, 'from', v_from, 'landed', v_land, 'to', v_to, 'won', v_to >= 30, 'prize', v_code,
                            'worm_was', v_worm, 'caught', v_land < 30 and v_land = v_worm,
                            'state', private.game_state(v_phone));
end $$;

-- 5. For the staff dashboard
create or replace function public.admin_prizes() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'NOT_ALLOWED'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object(
      'id', z.id, 'code', z.code, 'phone', z.phone, 'at', z.created_at, 'redeemed_at', z.redeemed_at,
      'orders', (select jsonb_agg(jsonb_build_object('code', o.code, 'name', o.customer_name,
                   'paid', o.payment_status = 'paid', 'cancelled', o.status = 'cancelled') order by o.id)
                 from public.orders o where o.id = any (z.order_ids)))
    order by z.created_at desc) from public.game_prizes z), '[]'::jsonb);
end $$;

create or replace function public.admin_redeem_prize(p_id bigint, p_redeemed boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'NOT_ALLOWED'; end if;
  update public.game_prizes set redeemed_at = case when p_redeemed then now() else null end where id = p_id;
end $$;

revoke all on function public.get_game(text, uuid) from public;
revoke all on function public.roll_dice(text, uuid) from public;
revoke all on function public.admin_prizes() from public;
revoke all on function public.admin_redeem_prize(bigint, boolean) from public;
grant execute on function public.get_game(text, uuid) to anon, authenticated;
grant execute on function public.roll_dice(text, uuid) to anon, authenticated;
grant execute on function public.admin_prizes() to authenticated;
grant execute on function public.admin_redeem_prize(bigint, boolean) to authenticated;


-- =====================================================================
-- Pre-order countdown, invite-a-friend rolls and simple visit stats.
-- Run once in Supabase → SQL Editor (after schema.sql and game.sql). Safe to run again.

-- =====================================================================
-- 1. Pre-order countdown: when pre-orders close (shown as a countdown on the site; empty = no countdown)
-- =====================================================================
alter table public.settings add column if not exists preorder_ends timestamptz;

-- =====================================================================
-- 2. Invite a friend
--    Every order page has a share link (…/?ref=BW-0004). When a friend orders through it and their
--    order is marked PAID, the person who shared it gets one extra dice roll on their board.
--    • One roll per friend (a friend's second order doesn't add another).
--    • Your own number can't invite itself.
--    • If the friend's order is cancelled later, that roll stops counting (like any cancelled order).
-- =====================================================================
alter table public.orders add column if not exists ref_code text;   -- order code of the friend who shared the link
alter table public.game_rolls add column if not exists source text not null default 'order';   -- 'order' or 'invite'

-- Called by checkout right after place_order(), with the code from the share link.
create or replace function public.set_order_ref(p_code text, p_token uuid, p_ref text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  update public.orders o set ref_code = r.code
    from public.orders r
   where o.code = p_code and o.token = p_token and o.ref_code is null
     and o.created_at > now() - interval '15 minutes'
     and r.code = upper(btrim(coalesce(p_ref, ''))) and r.id <> o.id
     and private.norm_phone(r.contact_digits) <> private.norm_phone(o.contact_digits);
  return found;
end $$;

create or replace function private.on_order_invite() returns trigger
language plpgsql security definer set search_path = public as $$
declare r public.orders; v_friend text; v_ref text;
begin
  if new.ref_code is null or new.payment_status <> 'paid' or new.status = 'cancelled' then return new; end if;
  if exists (select 1 from public.game_rolls where order_id = new.id and source = 'invite') then return new; end if;
  select * into r from public.orders where code = new.ref_code;
  if not found then return new; end if;
  v_friend := private.norm_phone(new.contact_digits);
  v_ref := private.norm_phone(r.contact_digits);
  if v_friend = v_ref then return new; end if;
  if exists (select 1 from public.game_rolls g join public.orders x on x.id = g.order_id
              where g.source = 'invite' and g.phone = v_ref and private.norm_phone(x.contact_digits) = v_friend) then
    return new;   -- this friend already gave a roll
  end if;
  insert into public.game_rolls (phone, order_id, source) values (v_ref, new.id, 'invite');
  return new;
exception when others then
  raise warning 'Bookworm invite roll failed: %', sqlerrm;
  return new;
end $$;
drop trigger if exists orders_invite on public.orders;
create trigger orders_invite after update of payment_status, status, ref_code on public.orders
  for each row execute function private.on_order_invite();

-- get_game(): order_rolls now counts only this order's own rolls (not invite rolls it gave a friend),
-- and it tells the customer how their invites are going.
create or replace function public.get_game(p_code text, p_token uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare o public.orders; v_phone text;
begin
  select * into o from public.orders where code = p_code and token = p_token;
  if not found then raise exception 'NOT_FOUND'; end if;
  v_phone := private.norm_phone(o.contact_digits);
  return private.game_state(v_phone)
    || jsonb_build_object(
      'order_cancelled', o.status = 'cancelled',
      'order_rolls', (select count(*) from public.game_rolls where order_id = o.id and phone = v_phone and source = 'order'),
      'invites_done', (select count(*) from public.game_rolls g join public.orders x on x.id = g.order_id
                        where g.phone = v_phone and g.source = 'invite' and x.status <> 'cancelled'),
      'invites_waiting', (select count(distinct private.norm_phone(x.contact_digits)) from public.orders x
                           where x.ref_code in (select code from public.orders m where private.norm_phone(m.contact_digits) = v_phone)
                             and x.status <> 'cancelled' and x.payment_status <> 'paid'
                             and private.norm_phone(x.contact_digits) <> v_phone
                             and not exists (select 1 from public.game_rolls g join public.orders y on y.id = g.order_id
                                              where g.source = 'invite' and g.phone = v_phone
                                                and private.norm_phone(y.contact_digits) = private.norm_phone(x.contact_digits))));
end $$;

revoke all on function public.set_order_ref(text, uuid, text) from public;
grant execute on function public.set_order_ref(text, uuid, text) to anon, authenticated;

-- =====================================================================
-- 3. Visit stats (no names, numbers or accounts: each device gets a random id)
-- =====================================================================
create table if not exists public.page_events (
  id      bigint generated always as identity primary key,
  at      timestamptz not null default now(),
  visitor text not null,                       -- random id kept on the visitor's device
  kind    text not null check (kind in ('view', 'add', 'order')),
  page    text not null default '',            -- home, shop, product, cart, checkout, …
  item    text not null default '',            -- design or bundle id
  source  text not null default '',            -- first page of a visit: instagram, whatsapp, google, invite, direct, …
  mobile  boolean not null default false
);
create index if not exists page_events_at_idx on public.page_events (at);
alter table public.page_events enable row level security;
revoke all on public.page_events from anon, authenticated;

create or replace function public.track(p jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare v text := coalesce(p ->> 'visitor', '');
begin
  if v !~ '^[a-z0-9]{8,40}$' or coalesce(p ->> 'kind', '') not in ('view', 'add', 'order') then return; end if;
  if (select count(*) from public.page_events where visitor = v and at > now() - interval '1 minute') >= 60 then return; end if;
  insert into public.page_events (visitor, kind, page, item, source, mobile)
  values (v, p ->> 'kind', left(coalesce(p ->> 'page', ''), 30), left(coalesce(p ->> 'item', ''), 60),
          left(coalesce(p ->> 'source', ''), 30), coalesce((p ->> 'mobile')::boolean, false));
exception when others then null;   -- stats must never break the shop
end $$;

create or replace function public.admin_stats(p_days int) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare since timestamptz := now() - make_interval(days => greatest(1, least(coalesce(p_days, 7), 365)));
begin
  if not public.is_admin() then raise exception 'NOT_ALLOWED'; end if;
  return (with ev as (select * from public.page_events where at > since)
    select jsonb_build_object(
      'visitors',  (select count(distinct visitor) from ev),
      'views',     (select count(*) from ev where kind = 'view'),
      'mobile',    (select count(distinct visitor) from ev where mobile),
      'adders',    (select count(distinct visitor) from ev where kind = 'add'),
      'checkouts', (select count(distinct visitor) from ev where kind = 'view' and page = 'checkout'),
      'buyers',    (select count(distinct visitor) from ev where kind = 'order'),
      'days', coalesce((select jsonb_agg(jsonb_build_object('day', d, 'visitors', n) order by d)
                 from (select (at at time zone 'Asia/Jakarta')::date d, count(distinct visitor) n from ev group by 1) x), '[]'::jsonb),
      'items', coalesce((select jsonb_agg(jsonb_build_object('item', item, 'views', v, 'adds', a) order by v desc, a desc)
                 from (select item, count(*) filter (where kind = 'view') v, count(*) filter (where kind = 'add') a
                         from ev where item <> '' group by item order by 2 desc, 3 desc limit 15) x), '[]'::jsonb),
      'sources', coalesce((select jsonb_agg(jsonb_build_object('source', s, 'visitors', n) order by n desc)
                 from (select source s, count(distinct visitor) n from ev where source <> '' group by 1) x), '[]'::jsonb),
      'invites', (select count(*) from public.orders where ref_code is not null and created_at > since)));
end $$;

revoke all on function public.track(jsonb) from public;
revoke all on function public.admin_stats(int) from public;
grant execute on function public.track(jsonb) to anon, authenticated;
grant execute on function public.admin_stats(int) to authenticated;

-- Bookworm: stop taking orders automatically when the pre-order closes.
-- Run once in Supabase → SQL Editor. Safe to run again.
-- (Staff page → Shop settings → "Pre-order closes" sets the time. Clear it, or set a later time, to take orders again.)

create or replace function private.stop_late_orders() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from public.settings where id = 1 and preorder_ends is not null and now() >= preorder_ends) then
    raise exception 'STORE_CLOSED';
  end if;
  return new;
end $$;

create or replace trigger orders_preorder_deadline
  before insert on public.orders
  for each row execute function private.stop_late_orders();


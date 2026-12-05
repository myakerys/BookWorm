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

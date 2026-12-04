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
-- Board (must match assets/js/pages/game.js — the site reads it from here):
--   ladders 2→13, 6→17, 19→28 · green worms 11→4, 24→16, 26→18, 29→21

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
  select case p when 2 then 13 when 6 then 17 when 19 then 28               -- ladders
                when 11 then 4 when 24 then 16 when 26 then 18 when 29 then 21 -- green worms
                else p end;
$$;
create or replace function private.game_jumps() returns jsonb language sql immutable as $$
  select '{"2":13,"6":17,"19":28,"11":4,"24":16,"26":18,"29":21}'::jsonb;
$$;
create or replace function private.order_bookmarks(items jsonb) returns int language sql immutable as $$
  select coalesce(sum(case when it ->> 'kind' = 'single' then (it ->> 'qty')::int
    else (select coalesce(sum(jsonb_array_length(s)), 0) from jsonb_array_elements(it -> 'sets') s) end), 0)::int
  from jsonb_array_elements(items) it;
$$;

-- Where the piece stands: replays this trip's rolls, skipping cancelled orders.
create or replace function private.game_position(p_phone text, p_run int) returns int
language plpgsql stable set search_path = public as $$
declare pos int := 1; r record;
begin
  for r in select g.value from public.game_rolls g join public.orders o on o.id = g.order_id
            where g.phone = p_phone and g.run = p_run and g.value is not null and o.status <> 'cancelled'
            order by g.rolled_at, g.id loop
    pos := private.game_jump(least(pos + r.value, 30));
    if pos >= 30 then pos := 29; end if;   -- can only happen after a cancelled order changed the path
  end loop;
  return pos;
end $$;

create or replace function private.game_state(p_phone text) returns jsonb
language sql stable set search_path = public as $$
  select jsonb_build_object(
    'position', private.game_position(p_phone, coalesce(b.run, 1)),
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
  from (select 1) one left join public.game_boards b on b.phone = p_phone;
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
  v_val int; v_from int; v_land int; v_to int; v_code text;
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
  v_from := private.game_position(v_phone, b.run);
  v_land := least(v_from + v_val, 30);
  v_to   := private.game_jump(v_land);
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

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

-- Atualização: prazo para o cliente cancelar pela página ("Cliente pode cancelar até").
-- Rode uma vez no Supabase (SQL Editor → Run). Quem ainda não rodou o supabase_agenda.sql
-- não precisa deste arquivo: o principal já vem atualizado.

create or replace function public.booking_cancel(p_store_id text, p_id uuid, p_phone text, p_code text)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_n int;
  v_limit int;
  v_starts timestamptz;
begin
  -- Prazo da loja: o cliente só cancela pela página até X minutos antes (0 = até a hora marcada).
  select greatest(coalesce((s.config -> 'booking' ->> 'cancelMinMin')::int, 0), 0)
    into v_limit from public.stores s where s.id = p_store_id;

  select b.starts_at into v_starts
    from public.bookings b
   where b.id = p_id
     and b.store_id = p_store_id
     and b.customer_phone = regexp_replace(coalesce(p_phone, ''), '\D', '', 'g')
     and b.code = trim(coalesce(p_code, ''))
     and b.status in ('pendente','confirmado');
  if v_starts is null then return false; end if;
  if v_starts <= now() + make_interval(mins => coalesce(v_limit, 0)) then
    raise exception 'prazo_cancelamento';
  end if;

  update public.bookings b
     set status = 'cancelado', updated_at = now()
   where b.id = p_id and b.store_id = p_store_id and b.status in ('pendente','confirmado');
  get diagnostics v_n = row_count;
  return v_n > 0;
end;
$$;

revoke all on function public.booking_cancel(text, uuid, text, text) from public;
grant execute on function public.booking_cancel(text, uuid, text, text) to anon, authenticated;

notify pgrst, 'reload schema';

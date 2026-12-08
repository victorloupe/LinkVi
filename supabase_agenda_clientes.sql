-- ============================================================================
-- LinksVi — Agenda: busca de clientes (digitou o telefone, já puxa o nome)
-- ============================================================================
-- Rode este arquivo inteiro no Supabase (SQL Editor → New query → Run), DEPOIS do
-- supabase_agenda.sql. Pode rodar mais de uma vez (idempotente).
--
-- O cadastro de clientes sai dos próprios agendamentos: todo mundo que já marcou
-- (pela página, pelo profissional ou pelo painel) vira cliente da loja, com o nome
-- do último agendamento. Não tem tabela nova para manter.
--
-- Busca: com 4 números ou mais procura pelo telefone; senão, pelo nome.
-- Busca vazia lista todos os clientes (os mais recentes primeiro).
-- ============================================================================

set search_path = public, extensions;

create index if not exists idx_bookings_store_phone on public.bookings (store_id, customer_phone);

drop function if exists public._booking_clients(text, text);
drop function if exists public.booking_staff_clients(text, text, text);
drop function if exists public.booking_admin_clients(text, text, text);

create or replace function public._booking_clients(p_store_id text, p_q text, p_limit int)
returns table(phone text, name text, visits int, last_at timestamptz, next_at timestamptz)
language sql
stable
security definer
set search_path = public, extensions
as $$
  with q as (
    select regexp_replace(coalesce(p_q, ''), '\D', '', 'g') as d,
           lower(trim(coalesce(p_q, ''))) as t
  ), c as (
    select b.customer_phone as phone,
           (array_agg(b.customer_name order by b.created_at desc))[1] as name,
           count(*) filter (where b.status = 'concluido')::int as visits,
           max(b.starts_at) filter (where b.starts_at <= now() and b.status in ('concluido','confirmado')) as last_at,
           min(b.starts_at) filter (where b.starts_at > now() and b.status in ('pendente','confirmado')) as next_at,
           max(b.created_at) as recent
      from public.bookings b
     where b.store_id = p_store_id and b.customer_phone <> ''
     group by b.customer_phone
  )
  select c.phone, c.name, c.visits, c.last_at, c.next_at
    from c, q
   where (length(q.d) >= 4 and (c.phone like '%' || q.d || '%'))
      or (length(q.d) < 4 and length(q.t) >= 2 and lower(c.name) like '%' || q.t || '%')
      or q.t = ''
   order by (c.phone = q.d) desc, c.recent desc
   limit least(greatest(coalesce(p_limit, 8), 1), 500);
$$;
revoke all on function public._booking_clients(text, text, int) from public, anon, authenticated;

create or replace function public.booking_staff_clients(p_store_id text, p_token text, p_q text, p_limit int default 8)
returns table(phone text, name text, visits int, last_at timestamptz, next_at timestamptz)
language plpgsql
stable
security definer
set search_path = public, extensions
as $$
begin
  if public._booking_staff_pro(p_store_id, p_token) is null then raise exception 'sessao_invalida'; end if;
  return query select * from public._booking_clients(p_store_id, p_q, p_limit);
end;
$$;

create or replace function public.booking_admin_clients(p_store_id text, p_password text, p_q text, p_limit int default 8)
returns table(phone text, name text, visits int, last_at timestamptz, next_at timestamptz)
language plpgsql
stable
security definer
set search_path = public, extensions
as $$
begin
  if not public._booking_auth(p_store_id, p_password) then raise exception 'nao_autorizado'; end if;
  return query select * from public._booking_clients(p_store_id, p_q, p_limit);
end;
$$;

revoke all on function public.booking_staff_clients(text, text, text, int) from public;
revoke all on function public.booking_admin_clients(text, text, text, int) from public;
grant execute on function public.booking_staff_clients(text, text, text, int) to anon, authenticated;
grant execute on function public.booking_admin_clients(text, text, text, int) to anon, authenticated;

notify pgrst, 'reload schema';

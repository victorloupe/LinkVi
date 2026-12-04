-- Atualização: "Meus horários" passa a mostrar o primeiro nome de quem agendou.
-- Rode uma vez no Supabase (SQL Editor → Run). Quem ainda não rodou o supabase_agenda.sql
-- não precisa deste arquivo: o principal já vem atualizado.

-- O retorno mudou (ganhou customer_name), então a versão antiga precisa sair antes.
drop function if exists public.booking_mine(text, text);
create or replace function public.booking_mine(p_store_id text, p_phone text)
returns table(id uuid, starts_at timestamptz, ends_at timestamptz, service_name text, pro_name text, status text, customer_name text)
language sql
stable
security definer
set search_path = public, extensions
as $$
  -- Só o primeiro nome: quem sabe o telefone não vê o nome completo.
  select b.id, b.starts_at, b.ends_at, b.service_name, b.pro_name, b.status,
         split_part(btrim(b.customer_name), ' ', 1) as customer_name
    from public.bookings b
   where b.store_id = p_store_id
     and b.customer_phone = regexp_replace(coalesce(p_phone, ''), '\D', '', 'g')
     and length(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g')) >= 10
     and b.starts_at > now() - interval '1 day'
   order by b.starts_at
   limit 20;
$$;

revoke all on function public.booking_mine(text, text) from public;
grant execute on function public.booking_mine(text, text) to anon, authenticated;

notify pgrst, 'reload schema';

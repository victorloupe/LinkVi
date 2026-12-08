-- ============================================================================
-- LinksVi — Agenda: o profissional (e o dono) marcam horário para o cliente
-- ============================================================================
-- Rode este arquivo inteiro no Supabase (SQL Editor → New query → Run), DEPOIS do
-- supabase_agenda.sql. Pode rodar mais de uma vez (idempotente).
--
-- Para quando o cliente pede pelo WhatsApp, por telefone ou chega na hora:
--   • o horário já entra confirmado (não passa por "Aguardando");
--   • vale fora do horário de atendimento e sem a antecedência mínima da página;
--   • pode ser até 7 dias para trás, para anotar quem já foi atendido e receber;
--   • não deixa marcar em cima de outro horário nem de um bloqueio;
--   • telefone do cliente é opcional.
-- ============================================================================

set search_path = public, extensions;

-- Quem marcou: 'cliente' (pela página), 'pro' (Minha agenda) ou 'dono' (painel)
alter table public.bookings add column if not exists created_by text not null default 'cliente';
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'bookings_created_by_check') then
    alter table public.bookings add constraint bookings_created_by_check check (created_by in ('cliente','pro','dono'));
  end if;
end $$;

-- Erros: servico_invalido, profissional_invalido, dados_invalidos, fora_do_prazo,
--        horario_bloqueado, horario_ocupado
create or replace function public._booking_manual(
  p_store_id text, p_pro_id text, p_service_id text, p_starts_at timestamptz,
  p_name text, p_phone text, p_by text
)
returns uuid
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_cfg     jsonb;
  v_svc     jsonb;
  v_pro     jsonb;
  v_minutes int;
  v_end     timestamptz;
  v_phone   text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  v_name    text := left(trim(coalesce(p_name, '')), 80);
  v_price   numeric(10,2);
  v_id      uuid;
begin
  select s.config -> 'booking' into v_cfg from public.stores s where s.id = p_store_id;
  if v_cfg is null then raise exception 'servico_invalido'; end if;

  select e into v_svc from jsonb_array_elements(coalesce(v_cfg -> 'services', '[]'::jsonb)) e
   where e ->> 'id' = p_service_id limit 1;
  if v_svc is null then raise exception 'servico_invalido'; end if;
  v_minutes := greatest(5, coalesce((v_svc ->> 'minutes')::int, 30));
  if coalesce(v_svc ->> 'price', '') ~ '^\d+(\.\d+)?$' then
    v_price := nullif(round((v_svc ->> 'price')::numeric, 2), 0);
  end if;

  select e into v_pro from jsonb_array_elements(coalesce(v_cfg -> 'pros', '[]'::jsonb)) e
   where e ->> 'id' = p_pro_id limit 1;
  if v_pro is null then raise exception 'profissional_invalido'; end if;

  if length(v_name) < 2 or (v_phone <> '' and (length(v_phone) < 10 or length(v_phone) > 13)) then
    raise exception 'dados_invalidos';
  end if;

  if p_starts_at is null or p_starts_at < now() - interval '7 days' or p_starts_at > now() + interval '366 days' then
    raise exception 'fora_do_prazo';
  end if;
  v_end := p_starts_at + make_interval(mins => v_minutes);

  if exists (select 1 from public.booking_blocks k
              where k.store_id = p_store_id
                and (k.pro_id is null or k.pro_id = p_pro_id)
                and k.starts_at < v_end and k.ends_at > p_starts_at) then
    raise exception 'horario_bloqueado';
  end if;

  begin
    insert into public.bookings (store_id, pro_id, pro_name, service_id, service_name, starts_at, ends_at,
                                 customer_name, customer_phone, code, status, price, created_by)
    values (p_store_id, p_pro_id, coalesce(v_pro ->> 'name', p_pro_id), p_service_id,
            coalesce(v_svc ->> 'name', p_service_id), p_starts_at, v_end, v_name, v_phone,
            lpad((floor(random() * 10000))::int::text, 4, '0'), 'confirmado', v_price, p_by)
    returning id into v_id;
  exception when exclusion_violation then
    raise exception 'horario_ocupado';
  end;
  return v_id;
end;
$$;
revoke all on function public._booking_manual(text, text, text, timestamptz, text, text, text) from public, anon, authenticated;

-- Profissional: só na agenda dele
create or replace function public.booking_staff_create(
  p_store_id text, p_token text, p_service_id text, p_starts_at timestamptz, p_name text, p_phone text
)
returns uuid
language plpgsql
security definer
set search_path = public, extensions
as $$
declare v_pro text := public._booking_staff_pro(p_store_id, p_token);
begin
  if v_pro is null then raise exception 'sessao_invalida'; end if;
  return public._booking_manual(p_store_id, v_pro, p_service_id, p_starts_at, p_name, p_phone, 'pro');
end;
$$;

-- Dono: em qualquer profissional
create or replace function public.booking_admin_create(
  p_store_id text, p_password text, p_pro_id text, p_service_id text, p_starts_at timestamptz, p_name text, p_phone text
)
returns uuid
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if not public._booking_auth(p_store_id, p_password) then raise exception 'nao_autorizado'; end if;
  return public._booking_manual(p_store_id, p_pro_id, p_service_id, p_starts_at, p_name, p_phone, 'dono');
end;
$$;

revoke all on function public.booking_staff_create(text, text, text, timestamptz, text, text) from public;
revoke all on function public.booking_admin_create(text, text, text, text, timestamptz, text, text) from public;
grant execute on function public.booking_staff_create(text, text, text, timestamptz, text, text) to anon, authenticated;
grant execute on function public.booking_admin_create(text, text, text, text, timestamptz, text, text) to anon, authenticated;

notify pgrst, 'reload schema';

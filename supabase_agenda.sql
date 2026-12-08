-- ============================================================================
-- LinksVi — Agenda online (agendamento de horários)
-- ============================================================================
-- Execute este script inteiro no SQL Editor do Supabase (Project > SQL Editor > New query).
-- Pode rodar mais de uma vez (idempotente). Depende de supabase_security_hardening.sql
-- (usa verify_store_password / verify_admin_password).
--
-- O QUE CRIA:
--   • Tabela bookings        → os agendamentos (nome e telefone do cliente ficam aqui).
--   • Tabela booking_blocks  → horários bloqueados pela loja (folga, feriado...).
--   • Nenhuma das duas pode ser lida direto pela chave pública: tudo passa pelas
--     funções abaixo, que só devolvem o necessário.
--   • O banco impede dois agendamentos no mesmo horário para o mesmo profissional
--     (restrição de exclusão), mesmo se dois clientes confirmarem ao mesmo tempo.
--
-- A configuração (profissionais, serviços, horário de funcionamento) fica em
-- stores.config -> 'booking' e é salva pelo painel junto com o resto da loja.
-- Fuso: America/Sao_Paulo.
-- ============================================================================

create extension if not exists pgcrypto with schema extensions;
create extension if not exists btree_gist with schema extensions;
set search_path = public, extensions;

-- ---------------------------------------------------------------------------
-- Tabelas
-- ---------------------------------------------------------------------------
create table if not exists public.bookings (
  id             uuid primary key default gen_random_uuid(),
  store_id       text not null references public.stores(id) on delete cascade,
  pro_id         text not null,
  pro_name       text not null,
  service_id     text not null,
  service_name   text not null,
  starts_at      timestamptz not null,
  ends_at        timestamptz not null,
  customer_name  text not null,
  customer_phone text not null,           -- só dígitos
  code           text not null,           -- 4 dígitos, para o cliente cancelar
  status         text not null default 'pendente'
                 check (status in ('pendente','confirmado','recusado','cancelado','faltou','concluido')),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  check (ends_at > starts_at)
);

-- Preço do serviço no momento do pedido (null = sem preço). Fica guardado para o
-- relatório não mudar se o dono trocar o preço depois.
alter table public.bookings add column if not exists price numeric(10,2);

create index if not exists idx_bookings_store_start on public.bookings (store_id, starts_at);
create index if not exists idx_bookings_store_phone on public.bookings (store_id, customer_phone);

-- Dois pedidos ativos (pendente/confirmado) do mesmo profissional não podem se sobrepor
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'bookings_no_overlap') then
    alter table public.bookings add constraint bookings_no_overlap
      exclude using gist (
        store_id with =,
        pro_id with =,
        tstzrange(starts_at, ends_at, '[)') with &&
      ) where (status in ('pendente','confirmado'));
  end if;
end $$;

create table if not exists public.booking_blocks (
  id         uuid primary key default gen_random_uuid(),
  store_id   text not null references public.stores(id) on delete cascade,
  pro_id     text,                         -- null = loja inteira
  starts_at  timestamptz not null,
  ends_at    timestamptz not null,
  reason     text,
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);
create index if not exists idx_booking_blocks_store_start on public.booking_blocks (store_id, starts_at);

alter table public.bookings enable row level security;
alter table public.booking_blocks enable row level security;
revoke all on public.bookings from anon, authenticated;
revoke all on public.booking_blocks from anon, authenticated;

-- ---------------------------------------------------------------------------
-- Funções internas
-- ---------------------------------------------------------------------------
create or replace function public._booking_auth(p_store_id text, p_password text)
returns boolean
language sql
security definer
set search_path = public, extensions
as $$
  select public.verify_store_password(p_store_id, p_password) or public.verify_admin_password(p_password);
$$;
revoke all on function public._booking_auth(text, text) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- PÚBLICO: horários ocupados (sem nenhum dado de cliente)
-- ---------------------------------------------------------------------------
create or replace function public.booking_busy(p_store_id text, p_from timestamptz, p_to timestamptz)
returns table(pro_id text, starts_at timestamptz, ends_at timestamptz)
language sql
stable
security definer
set search_path = public, extensions
as $$
  select b.pro_id, b.starts_at, b.ends_at
    from public.bookings b
   where b.store_id = p_store_id
     and b.status in ('pendente','confirmado')
     and b.starts_at < least(p_to, p_from + interval '45 days')
     and b.ends_at > p_from
  union all
  select coalesce(k.pro_id, '*'), k.starts_at, k.ends_at
    from public.booking_blocks k
   where k.store_id = p_store_id
     and k.starts_at < least(p_to, p_from + interval '45 days')
     and k.ends_at > p_from;
$$;

-- ---------------------------------------------------------------------------
-- PÚBLICO: primeiro nome de quem já agendou com esse telefone
-- ---------------------------------------------------------------------------
create or replace function public.booking_lookup(p_store_id text, p_phone text)
returns text
language sql
stable
security definer
set search_path = public, extensions
as $$
  select split_part(trim(b.customer_name), ' ', 1)
    from public.bookings b
   where b.store_id = p_store_id
     and b.customer_phone = regexp_replace(coalesce(p_phone, ''), '\D', '', 'g')
   order by b.created_at desc
   limit 1;
$$;

-- ---------------------------------------------------------------------------
-- PÚBLICO: pedir um horário
--   Erros (texto da exceção): agenda_desativada, servico_invalido, profissional_invalido,
--   dados_invalidos, fora_do_prazo, fora_do_horario, horario_ocupado, limite_agendamentos
-- ---------------------------------------------------------------------------
create or replace function public.booking_create(
  p_store_id text, p_pro_id text, p_service_id text, p_starts_at timestamptz,
  p_name text, p_phone text
)
returns table(id uuid, code text, status text, starts_at timestamptz, ends_at timestamptz, pro_name text, service_name text)
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_tz      constant text := 'America/Sao_Paulo';
  v_cfg     jsonb;
  v_svc     jsonb;
  v_pro     jsonb;
  v_minutes int;
  v_end     timestamptz;
  v_phone   text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  v_name    text := left(trim(coalesce(p_name, '')), 80);
  v_lstart  timestamp;
  v_lend    timestamp;
  v_ok      boolean := false;
  v_iv      jsonb;
  v_code    text;
  v_prev    text;
  v_price   numeric(10,2);
  v_row     public.bookings%rowtype;
begin
  select s.config -> 'booking' into v_cfg from public.stores s where s.id = p_store_id;
  if v_cfg is null or coalesce((v_cfg ->> 'enabled')::boolean, true) = false then
    raise exception 'agenda_desativada';
  end if;

  select e into v_svc from jsonb_array_elements(coalesce(v_cfg -> 'services', '[]'::jsonb)) e
   where e ->> 'id' = p_service_id limit 1;
  if v_svc is null then raise exception 'servico_invalido'; end if;
  v_minutes := greatest(5, coalesce((v_svc ->> 'minutes')::int, 30));
  if coalesce(v_svc ->> 'price', '') ~ '^\d+(\.\d+)?$' then
    v_price := nullif(round((v_svc ->> 'price')::numeric, 2), 0);
  end if;

  select e into v_pro from jsonb_array_elements(coalesce(v_cfg -> 'pros', '[]'::jsonb)) e
   where e ->> 'id' = p_pro_id
     and coalesce((e ->> 'active')::boolean, true)
     and coalesce(e -> 'services', '[]'::jsonb) ? p_service_id
   limit 1;
  if v_pro is null then raise exception 'profissional_invalido'; end if;

  if length(v_phone) < 10 or length(v_phone) > 13 or length(v_name) < 2 then
    raise exception 'dados_invalidos';
  end if;

  v_end := p_starts_at + make_interval(mins => v_minutes);

  if p_starts_at < now() + make_interval(mins => coalesce((v_cfg ->> 'minNoticeMin')::int, 120))
     or p_starts_at > now() + make_interval(days => 7 * coalesce((v_cfg ->> 'maxWeeks')::int, 4) + 7) then
    raise exception 'fora_do_prazo';
  end if;

  -- Precisa caber inteiro dentro de um dos períodos do dia (horário próprio do
  -- profissional, se ele tiver; senão o horário da loja)
  v_lstart := p_starts_at at time zone v_tz;
  v_lend   := v_end at time zone v_tz;
  if v_lstart::date = v_lend::date or v_lend::time = '00:00' then
    for v_iv in select * from jsonb_array_elements(
                  coalesce(
                    (case when jsonb_typeof(v_pro -> 'hours') = 'object' then v_pro -> 'hours' else v_cfg -> 'hours' end)
                      -> (extract(dow from v_lstart)::int)::text,
                    '[]'::jsonb)) loop
      if (v_iv ->> 0)::time <= v_lstart::time
         and (case when (v_iv ->> 1) in ('24:00', '00:00') then time '23:59:59' else (v_iv ->> 1)::time end)
             >= (case when v_lend::time = '00:00' then time '23:59:59' else v_lend::time end) then
        v_ok := true;
      end if;
    end loop;
  end if;
  if not v_ok then raise exception 'fora_do_horario'; end if;

  if exists (select 1 from public.booking_blocks k
              where k.store_id = p_store_id
                and (k.pro_id is null or k.pro_id = p_pro_id)
                and k.starts_at < v_end and k.ends_at > p_starts_at) then
    raise exception 'horario_ocupado';
  end if;

  -- Evita abuso: no máximo 3 pedidos ativos futuros por telefone
  if (select count(*) from public.bookings b
       where b.store_id = p_store_id and b.customer_phone = v_phone
         and b.status in ('pendente','confirmado') and b.starts_at > now()) >= 3 then
    raise exception 'limite_agendamentos';
  end if;

  -- Cliente que já veio: a tela mostra só o primeiro nome; se ele manteve esse nome,
  -- guardamos o nome completo do último agendamento
  select b.customer_name into v_prev from public.bookings b
   where b.store_id = p_store_id and b.customer_phone = v_phone
   order by b.created_at desc limit 1;
  if v_prev is not null and lower(v_name) = lower(split_part(trim(v_prev), ' ', 1)) then
    v_name := v_prev;
  end if;

  v_code := lpad((floor(random() * 10000))::int::text, 4, '0');

  begin
    insert into public.bookings (store_id, pro_id, pro_name, service_id, service_name,
                                 starts_at, ends_at, customer_name, customer_phone, code, price)
    values (p_store_id, p_pro_id, coalesce(v_pro ->> 'name', p_pro_id), p_service_id,
            coalesce(v_svc ->> 'name', p_service_id), p_starts_at, v_end, v_name, v_phone, v_code, v_price)
    returning * into v_row;
  exception when exclusion_violation then
    raise exception 'horario_ocupado';
  end;

  return query select v_row.id, v_row.code, v_row.status, v_row.starts_at, v_row.ends_at, v_row.pro_name, v_row.service_name;
end;
$$;

-- ---------------------------------------------------------------------------
-- PÚBLICO: "Meus horários" — só dia, hora, serviço, profissional e situação
-- ---------------------------------------------------------------------------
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

-- ---------------------------------------------------------------------------
-- PÚBLICO: cancelar com telefone + código
-- ---------------------------------------------------------------------------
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

-- ---------------------------------------------------------------------------
-- PAINEL (exigem a senha da loja ou do admin)
-- ---------------------------------------------------------------------------
create or replace function public.booking_admin_list(p_store_id text, p_password text, p_from timestamptz, p_to timestamptz)
returns setof public.bookings
language plpgsql
stable
security definer
set search_path = public, extensions
as $$
begin
  if not public._booking_auth(p_store_id, p_password) then raise exception 'nao_autorizado'; end if;
  return query
    select * from public.bookings b
     where b.store_id = p_store_id
       and (
         (b.starts_at < p_to and b.ends_at > p_from)
         or (b.status = 'pendente' and b.starts_at > now())   -- pedidos pendentes sempre aparecem
       )
     order by b.starts_at
     limit 1000;
end;
$$;

create or replace function public.booking_admin_set_status(p_store_id text, p_password text, p_id uuid, p_status text)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare v_n int;
begin
  if not public._booking_auth(p_store_id, p_password) then raise exception 'nao_autorizado'; end if;
  if p_status not in ('pendente','confirmado','recusado','cancelado','faltou','concluido') then
    raise exception 'status_invalido';
  end if;
  begin
    update public.bookings b set status = p_status, updated_at = now()
     where b.id = p_id and b.store_id = p_store_id;
  exception when exclusion_violation then
    raise exception 'horario_ocupado';
  end;
  get diagnostics v_n = row_count;
  return v_n > 0;
end;
$$;

create or replace function public.booking_admin_blocks(p_store_id text, p_password text, p_from timestamptz, p_to timestamptz)
returns setof public.booking_blocks
language plpgsql
stable
security definer
set search_path = public, extensions
as $$
begin
  if not public._booking_auth(p_store_id, p_password) then raise exception 'nao_autorizado'; end if;
  return query
    select * from public.booking_blocks k
     where k.store_id = p_store_id and k.starts_at < p_to and k.ends_at > p_from
     order by k.starts_at;
end;
$$;

create or replace function public.booking_admin_add_block(
  p_store_id text, p_password text, p_pro_id text, p_starts_at timestamptz, p_ends_at timestamptz, p_reason text
)
returns uuid
language plpgsql
security definer
set search_path = public, extensions
as $$
declare v_id uuid;
begin
  if not public._booking_auth(p_store_id, p_password) then raise exception 'nao_autorizado'; end if;
  if p_ends_at <= p_starts_at then raise exception 'dados_invalidos'; end if;
  insert into public.booking_blocks (store_id, pro_id, starts_at, ends_at, reason)
  values (p_store_id, nullif(p_pro_id, ''), p_starts_at, p_ends_at, left(coalesce(p_reason, ''), 120))
  returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.booking_admin_remove_block(p_store_id text, p_password text, p_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare v_n int;
begin
  if not public._booking_auth(p_store_id, p_password) then raise exception 'nao_autorizado'; end if;
  delete from public.booking_blocks k where k.id = p_id and k.store_id = p_store_id;
  get diagnostics v_n = row_count;
  return v_n > 0;
end;
$$;

-- ---------------------------------------------------------------------------
-- Permissões
-- ---------------------------------------------------------------------------
revoke all on function public.booking_busy(text, timestamptz, timestamptz) from public;
revoke all on function public.booking_lookup(text, text) from public;
revoke all on function public.booking_create(text, text, text, timestamptz, text, text) from public;
revoke all on function public.booking_mine(text, text) from public;
revoke all on function public.booking_cancel(text, uuid, text, text) from public;
revoke all on function public.booking_admin_list(text, text, timestamptz, timestamptz) from public;
revoke all on function public.booking_admin_set_status(text, text, uuid, text) from public;
revoke all on function public.booking_admin_blocks(text, text, timestamptz, timestamptz) from public;
revoke all on function public.booking_admin_add_block(text, text, text, timestamptz, timestamptz, text) from public;
revoke all on function public.booking_admin_remove_block(text, text, uuid) from public;

grant execute on function public.booking_busy(text, timestamptz, timestamptz) to anon, authenticated;
grant execute on function public.booking_lookup(text, text) to anon, authenticated;
grant execute on function public.booking_create(text, text, text, timestamptz, text, text) to anon, authenticated;
grant execute on function public.booking_mine(text, text) to anon, authenticated;
grant execute on function public.booking_cancel(text, uuid, text, text) to anon, authenticated;
grant execute on function public.booking_admin_list(text, text, timestamptz, timestamptz) to anon, authenticated;
grant execute on function public.booking_admin_set_status(text, text, uuid, text) to anon, authenticated;
grant execute on function public.booking_admin_blocks(text, text, timestamptz, timestamptz) to anon, authenticated;
grant execute on function public.booking_admin_add_block(text, text, text, timestamptz, timestamptz, text) to anon, authenticated;
grant execute on function public.booking_admin_remove_block(text, text, uuid) to anon, authenticated;

-- ============================================================================
-- ACESSO DOS PROFISSIONAIS ("Minha agenda")
-- ----------------------------------------------------------------------------
-- Cada profissional entra com telefone + PIN (definidos pelo dono no painel) e
-- recebe um token de sessão (30 dias). Ele só vê e altera os agendamentos e
-- bloqueios DELE. O PIN fica guardado com hash Bcrypt; o token, com SHA-256.
-- 5 PINs errados seguidos bloqueiam o acesso por 15 minutos.
-- ============================================================================
create table if not exists public.booking_staff (
  store_id        text not null references public.stores(id) on delete cascade,
  pro_id          text not null,
  phone           text not null,                 -- só dígitos
  pin_hash        text not null,
  active          boolean not null default true,
  failed_attempts int not null default 0,
  locked_until    timestamptz,
  last_login_at   timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  primary key (store_id, pro_id)
);
create unique index if not exists idx_booking_staff_phone on public.booking_staff (store_id, phone);

create table if not exists public.booking_staff_sessions (
  token_hash text primary key,
  store_id   text not null,
  pro_id     text not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create index if not exists idx_booking_staff_sessions_pro on public.booking_staff_sessions (store_id, pro_id);

alter table public.booking_staff enable row level security;
alter table public.booking_staff_sessions enable row level security;
revoke all on public.booking_staff from anon, authenticated;
revoke all on public.booking_staff_sessions from anon, authenticated;

-- Descobre o profissional a partir do token (null = sessão inválida/expirada/acesso removido)
create or replace function public._booking_staff_pro(p_store_id text, p_token text)
returns text
language sql
stable
security definer
set search_path = public, extensions
as $$
  select s.pro_id
    from public.booking_staff_sessions s
    join public.booking_staff st on st.store_id = s.store_id and st.pro_id = s.pro_id and st.active
   where s.store_id = p_store_id
     and s.token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex')
     and s.expires_at > now()
   limit 1;
$$;
revoke all on function public._booking_staff_pro(text, text) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- PAINEL DO DONO: liberar / listar / remover acessos
-- ---------------------------------------------------------------------------
create or replace function public.booking_admin_staff_list(p_store_id text, p_password text)
returns table(pro_id text, phone text, active boolean, last_login_at timestamptz)
language plpgsql
stable
security definer
set search_path = public, extensions
as $$
begin
  if not public._booking_auth(p_store_id, p_password) then raise exception 'nao_autorizado'; end if;
  return query select st.pro_id, st.phone, st.active, st.last_login_at
                 from public.booking_staff st where st.store_id = p_store_id;
end;
$$;

-- p_pin vazio/null = mantém o PIN atual (só troca o telefone)
create or replace function public.booking_admin_set_staff(p_store_id text, p_password text, p_pro_id text, p_phone text, p_pin text)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_phone text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  v_pin   text := coalesce(p_pin, '');
  v_has   boolean;
begin
  if not public._booking_auth(p_store_id, p_password) then raise exception 'nao_autorizado'; end if;
  if length(v_phone) < 10 or length(v_phone) > 13 then raise exception 'telefone_invalido'; end if;
  select true into v_has from public.booking_staff st where st.store_id = p_store_id and st.pro_id = p_pro_id;
  if v_pin <> '' and v_pin !~ '^\d{4,6}$' then raise exception 'pin_invalido'; end if;
  if v_pin = '' and v_has is null then raise exception 'pin_invalido'; end if;
  if exists (select 1 from public.booking_staff st where st.store_id = p_store_id and st.phone = v_phone and st.pro_id <> p_pro_id) then
    raise exception 'telefone_em_uso';
  end if;

  insert into public.booking_staff (store_id, pro_id, phone, pin_hash)
  values (p_store_id, p_pro_id, v_phone, crypt(v_pin, gen_salt('bf', 8)))
  on conflict (store_id, pro_id) do update
     set phone = excluded.phone,
         pin_hash = case when v_pin <> '' then excluded.pin_hash else public.booking_staff.pin_hash end,
         active = true, failed_attempts = 0, locked_until = null, updated_at = now();

  -- trocar o PIN derruba as sessões abertas
  if v_pin <> '' then
    delete from public.booking_staff_sessions ss where ss.store_id = p_store_id and ss.pro_id = p_pro_id;
  end if;
  return true;
end;
$$;

create or replace function public.booking_admin_remove_staff(p_store_id text, p_password text, p_pro_id text)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if not public._booking_auth(p_store_id, p_password) then raise exception 'nao_autorizado'; end if;
  delete from public.booking_staff_sessions ss where ss.store_id = p_store_id and ss.pro_id = p_pro_id;
  delete from public.booking_staff st where st.store_id = p_store_id and st.pro_id = p_pro_id;
  return true;
end;
$$;

-- ---------------------------------------------------------------------------
-- PROFISSIONAL: entrar / sair
--   Não usa exceção nos erros para não desfazer a contagem de tentativas.
--   error: dados_invalidos | acesso_invalido | bloqueado | profissional_invalido
-- ---------------------------------------------------------------------------
create or replace function public.booking_staff_login(p_store_id text, p_phone text, p_pin text)
returns table(token text, pro_id text, pro_name text, error text)
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_phone text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  v_st    public.booking_staff%rowtype;
  v_pro   jsonb;
  v_tok   text;
begin
  if length(v_phone) < 10 or coalesce(p_pin, '') !~ '^\d{4,6}$' then
    return query select null::text, null::text, null::text, 'dados_invalidos'::text; return;
  end if;

  select * into v_st from public.booking_staff st where st.store_id = p_store_id and st.phone = v_phone and st.active;
  if not found then
    return query select null::text, null::text, null::text, 'acesso_invalido'::text; return;
  end if;
  if v_st.locked_until is not null and v_st.locked_until > now() then
    return query select null::text, null::text, null::text, 'bloqueado'::text; return;
  end if;

  if crypt(p_pin, v_st.pin_hash) <> v_st.pin_hash then
    update public.booking_staff st
       set failed_attempts = case when st.failed_attempts + 1 >= 5 then 0 else st.failed_attempts + 1 end,
           locked_until    = case when st.failed_attempts + 1 >= 5 then now() + interval '15 minutes' else st.locked_until end
     where st.store_id = v_st.store_id and st.pro_id = v_st.pro_id;
    return query select null::text, null::text, null::text, 'acesso_invalido'::text; return;
  end if;

  select e into v_pro
    from public.stores s, jsonb_array_elements(coalesce(s.config -> 'booking' -> 'pros', '[]'::jsonb)) e
   where s.id = p_store_id and e ->> 'id' = v_st.pro_id
   limit 1;
  if v_pro is null then
    return query select null::text, null::text, null::text, 'profissional_invalido'::text; return;
  end if;

  v_tok := encode(gen_random_bytes(24), 'hex');
  insert into public.booking_staff_sessions (token_hash, store_id, pro_id, expires_at)
  values (encode(digest(v_tok, 'sha256'), 'hex'), p_store_id, v_st.pro_id, now() + interval '30 days');
  update public.booking_staff st set failed_attempts = 0, locked_until = null, last_login_at = now()
   where st.store_id = v_st.store_id and st.pro_id = v_st.pro_id;
  delete from public.booking_staff_sessions ss where ss.expires_at < now();

  return query select v_tok, v_st.pro_id, coalesce(v_pro ->> 'name', v_st.pro_id), null::text;
end;
$$;

create or replace function public.booking_staff_logout(p_store_id text, p_token text)
returns boolean
language sql
security definer
set search_path = public, extensions
as $$
  delete from public.booking_staff_sessions s
   where s.store_id = p_store_id and s.token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex')
  returning true;
$$;

-- ---------------------------------------------------------------------------
-- PROFISSIONAL: só os dados dele
-- ---------------------------------------------------------------------------
create or replace function public.booking_staff_me(p_store_id text, p_token text)
returns text
language sql
stable
security definer
set search_path = public, extensions
as $$ select public._booking_staff_pro(p_store_id, p_token); $$;

create or replace function public.booking_staff_list(p_store_id text, p_token text, p_from timestamptz, p_to timestamptz)
returns setof public.bookings
language plpgsql
stable
security definer
set search_path = public, extensions
as $$
declare v_pro text := public._booking_staff_pro(p_store_id, p_token);
begin
  if v_pro is null then raise exception 'sessao_invalida'; end if;
  return query
    select * from public.bookings b
     where b.store_id = p_store_id and b.pro_id = v_pro
       and ((b.starts_at < p_to and b.ends_at > p_from) or (b.status = 'pendente' and b.starts_at > now()))
     order by b.starts_at
     limit 500;
end;
$$;

create or replace function public.booking_staff_set_status(p_store_id text, p_token text, p_id uuid, p_status text)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare v_pro text := public._booking_staff_pro(p_store_id, p_token); v_n int;
begin
  if v_pro is null then raise exception 'sessao_invalida'; end if;
  if p_status not in ('confirmado','recusado','cancelado','faltou','concluido') then raise exception 'status_invalido'; end if;
  begin
    update public.bookings b set status = p_status, updated_at = now()
     where b.id = p_id and b.store_id = p_store_id and b.pro_id = v_pro;
  exception when exclusion_violation then
    raise exception 'horario_ocupado';
  end;
  get diagnostics v_n = row_count;
  return v_n > 0;
end;
$$;

create or replace function public.booking_staff_blocks(p_store_id text, p_token text, p_from timestamptz, p_to timestamptz)
returns setof public.booking_blocks
language plpgsql
stable
security definer
set search_path = public, extensions
as $$
declare v_pro text := public._booking_staff_pro(p_store_id, p_token);
begin
  if v_pro is null then raise exception 'sessao_invalida'; end if;
  return query
    select * from public.booking_blocks k
     where k.store_id = p_store_id and (k.pro_id = v_pro or k.pro_id is null)
       and k.starts_at < p_to and k.ends_at > p_from
     order by k.starts_at;
end;
$$;

create or replace function public.booking_staff_add_block(p_store_id text, p_token text, p_starts_at timestamptz, p_ends_at timestamptz, p_reason text)
returns uuid
language plpgsql
security definer
set search_path = public, extensions
as $$
declare v_pro text := public._booking_staff_pro(p_store_id, p_token); v_id uuid;
begin
  if v_pro is null then raise exception 'sessao_invalida'; end if;
  if p_ends_at <= p_starts_at then raise exception 'dados_invalidos'; end if;
  insert into public.booking_blocks (store_id, pro_id, starts_at, ends_at, reason)
  values (p_store_id, v_pro, p_starts_at, p_ends_at, left(coalesce(p_reason, ''), 120))
  returning id into v_id;
  return v_id;
end;
$$;

-- Só remove bloqueios dele (os da loja inteira ficam com o dono)
create or replace function public.booking_staff_remove_block(p_store_id text, p_token text, p_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare v_pro text := public._booking_staff_pro(p_store_id, p_token); v_n int;
begin
  if v_pro is null then raise exception 'sessao_invalida'; end if;
  delete from public.booking_blocks k where k.id = p_id and k.store_id = p_store_id and k.pro_id = v_pro;
  get diagnostics v_n = row_count;
  return v_n > 0;
end;
$$;

revoke all on function public.booking_admin_staff_list(text, text) from public;
revoke all on function public.booking_admin_set_staff(text, text, text, text, text) from public;
revoke all on function public.booking_admin_remove_staff(text, text, text) from public;
revoke all on function public.booking_staff_login(text, text, text) from public;
revoke all on function public.booking_staff_logout(text, text) from public;
revoke all on function public.booking_staff_me(text, text) from public;
revoke all on function public.booking_staff_list(text, text, timestamptz, timestamptz) from public;
revoke all on function public.booking_staff_set_status(text, text, uuid, text) from public;
revoke all on function public.booking_staff_blocks(text, text, timestamptz, timestamptz) from public;
revoke all on function public.booking_staff_add_block(text, text, timestamptz, timestamptz, text) from public;
revoke all on function public.booking_staff_remove_block(text, text, uuid) from public;

grant execute on function public.booking_admin_staff_list(text, text) to anon, authenticated;
grant execute on function public.booking_admin_set_staff(text, text, text, text, text) to anon, authenticated;
grant execute on function public.booking_admin_remove_staff(text, text, text) to anon, authenticated;
grant execute on function public.booking_staff_login(text, text, text) to anon, authenticated;
grant execute on function public.booking_staff_logout(text, text) to anon, authenticated;
grant execute on function public.booking_staff_me(text, text) to anon, authenticated;
grant execute on function public.booking_staff_list(text, text, timestamptz, timestamptz) to anon, authenticated;
grant execute on function public.booking_staff_set_status(text, text, uuid, text) to anon, authenticated;
grant execute on function public.booking_staff_blocks(text, text, timestamptz, timestamptz) to anon, authenticated;
grant execute on function public.booking_staff_add_block(text, text, timestamptz, timestamptz, text) to anon, authenticated;
grant execute on function public.booking_staff_remove_block(text, text, uuid) to anon, authenticated;

-- Recebimentos, chave PIX e comissão de cada profissional: ver supabase_agenda_pagamentos.sql

-- Pede ao PostgREST para recarregar o esquema (as funções novas aparecem na hora)
notify pgrst, 'reload schema';
